"""Overlay the candidate only in an isolated browser context, never in dist."""
from pathlib import Path
import tempfile
import subprocess
import shutil
import hashlib
import json

def inspect_options(page, count):
    cdp = page.context.new_cdp_session(page)
    visited = set()
    options = page.locator('.question-panel .option')
    while True:
        frame = page.evaluate('() => window.probeStream.next()')
        if frame['done']:
            result = frame['value']
            break
        assert frame['value'] not in visited
        visited.add(frame['value'])
        expected = [''.join(t.split()) for t in options.all_text_contents()]
        nodes = cdp.send('Accessibility.getFullAXTree')['nodes']
        labels = [''.join(n.get('name',{}).get('value','').split()) for n in nodes
                  if not n['ignored'] and n['role']['value']=='button']
        assert len(expected)==4 and all(labels.count(t)==1 for t in expected)
        options.first.focus()
        for i in range(1,4):
            page.keyboard.press('Tab')
            assert options.nth(i).evaluate('e=>e===document.activeElement'), 'Unexpected Tab stop'
    assert len(visited)==count and visited==set(result['snapshots'])
    return result


def audit(browser, base):
    original = Path('src/main.js')
    with tempfile.TemporaryDirectory() as folder:
        target = Path(folder) / original
        target.parent.mkdir()
        shutil.copyfile(original, target)
        patch = Path('qa/certification/adm92-preview.patch').resolve()
        subprocess.run(['git','apply',str(patch)],cwd=folder,check=True)
        candidate = target.read_text()
    # The probe must never silently omit a second change to the application.
    def shell(text):
        return text[text.index('function shell(content)'):text.index('function home()')]
    assert candidate == candidate.splitlines()[0]+'\n'+original.read_text().replace(
        shell(original.read_text()),shell(candidate))
    app = Path('dist/src/main.js').read_text()
    before = shell(original.read_text())
    assert app.count(before)==1
    overlay = candidate.splitlines()[0]+'\n'+app.replace(before,shell(candidate))
    page = browser.new_page(viewport={'width':390,'height':844},has_touch=True)
    errors = []
    page.on('pageerror',lambda error: errors.append(str(error)))
    probe = Path('scripts/probe-adm92.js').read_text()
    reference = browser.new_page(viewport={'width':390,'height':844},has_touch=True)
    reference.on('pageerror',lambda error: errors.append(str(error)))
    reference.route('**/src/main.js*',lambda route:route.fulfill(content_type='text/javascript',body=app+'\n'+probe))
    reference.goto(base)
    baseline = reference.evaluate('async() => (await window.auditCandidate(false).next()).value')
    # New semantic versions share IDs with live rows. Score in a separate pass.
    teacher = json.loads(Path('dist/revision-docente-publica.json').read_text())
    variants = [r for r in teacher['rows'] if r.get('adm92_review_variant') is True]
    assert len(variants)==36 and len({r['id'] for r in variants})==36
    before_variants = reference.evaluate(
        'async rows => (await window.auditCandidate(false,rows).next()).value', variants)
    reference.close()
    page.route('**/src/main.js*', lambda route:route.fulfill(content_type='text/javascript',body=overlay+'\n'+probe))
    page.goto(base)
    page.evaluate('window.probeStream=window.auditCandidate();true')
    result = inspect_options(page, 516)
    print('ADM92_ACCESS',516,'questions',1548,'Tab transitions')
    page.evaluate("document.documentElement.style.zoom='2'")
    buttons = page.locator('.question-panel .option')
    target = buttons.filter(has=page.locator('[data-adm92]')).first
    choice = target.get_attribute('data-choice')
    target.focus()
    page.keyboard.press('Enter')
    page.keyboard.press('Tab')
    assert int(choice)<3 and buttons.nth(int(choice)+1).evaluate('e=>e===document.activeElement')
    target.tap()
    assert page.evaluate('window.choicesSeen') == [choice, choice]
    for button in buttons.all():
        # Chromium separates adjacent text and slotted fractions with spaces.
        tokens = ''.join(button.text_content().split())
        snapshot = ''.join(button.aria_snapshot().split())
        assert snapshot == f'-button"{tokens}"', snapshot
    page.evaluate("document.documentElement.style.zoom='1'")
    page.evaluate('rows=>{window.probeStream=window.auditCandidate(true,rows)}',variants)
    after_variants = inspect_options(page,36)
    assert after_variants==before_variants and after_variants['paths']==144
    assert set(after_variants['snapshots'])=={q['id'] for q in variants}
    assert all(h!=result['snapshots'][key] for key,h in after_variants['snapshots'].items())
    assert not errors, errors
    print('ADM92_VARIANT_BROWSER',36,'questions',144,'paths',108,'Tab transitions')
    observed = json.dumps(result.pop('ids'),ensure_ascii=False,separators=(',',':')).encode()
    assert hashlib.sha256(observed).hexdigest() == 'c57f18aa133d958e5f63979e7522cc9c64cd59c6b9a385e3e34cc6b070b6dced'
    snapshots = result.pop('snapshots')
    assert baseline == {'snapshots':snapshots, 'paths':2064}
    assert len(snapshots) == 516
    # Compare locally via stdin. No item-level report is written or uploaded.
    subprocess.run(['node','scripts/adm92-native.mjs'], check=True,
                   input=json.dumps(sorted(snapshots)).encode())
    print('ADM92_PAA_BROWSER',result)
    page.close()

if __name__ == '__main__':
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        try:
            audit(browser, 'http://127.0.0.1:8766/')
        finally:
            browser.close()
