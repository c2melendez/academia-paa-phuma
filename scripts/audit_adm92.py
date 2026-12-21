"""Overlay the candidate only in an isolated browser context, never in dist."""
from pathlib import Path
import tempfile
import subprocess
import shutil
import hashlib
import json

def audit(browser, base):
    original = Path('src/main.js')
    with tempfile.TemporaryDirectory() as folder:
        target = Path(folder) / original
        target.parent.mkdir()
        shutil.copyfile(original, target)
        patch = Path('qa/certification/adm92-preview.patch').resolve()
        subprocess.run(['git','apply',str(patch)],cwd=folder,check=True)
        candidate = target.read_text()
    def shell(text):
        return text[text.index('function shell(content)'):text.index('function home()')]
    app = Path('dist/src/main.js').read_text()
    before = shell(original.read_text())
    assert app.count(before)==1
    overlay = candidate.splitlines()[0]+'\n'+app.replace(before,shell(candidate))
    page = browser.new_page(viewport={'width':390,'height':844},has_touch=True)
    errors = []
    page.on('pageerror',lambda error: errors.append(str(error)))
    probe = Path('scripts/probe-adm92.js').read_text()
    page.route('**/src/main.js*', lambda route:route.fulfill(content_type='text/javascript',body=overlay+'\n'+probe))
    page.goto(base)
    result = page.evaluate('() => window.auditCandidate()')
    page.evaluate("document.documentElement.style.zoom='2'")
    buttons = page.locator('.question-panel .option')
    target = buttons.filter(has=page.locator('[data-adm92]')).first
    choice = target.get_attribute('data-choice')
    target.focus()
    page.keyboard.press('Enter')
    page.keyboard.press('Tab')
    assert not target.evaluate('e=>e===document.activeElement')
    target.tap()
    assert page.evaluate('window.choicesSeen') == [choice, choice]
    for button in buttons.all():
        # Chromium separates adjacent text and slotted fractions with spaces.
        tokens = ''.join(button.text_content().split())
        snapshot = ''.join(button.aria_snapshot().split())
        assert snapshot == f'-button"{tokens}"', snapshot
    assert not errors, errors
    observed = json.dumps(result.pop('ids'),ensure_ascii=False,separators=(',',':')).encode()
    assert hashlib.sha256(observed).hexdigest() == 'c57f18aa133d958e5f63979e7522cc9c64cd59c6b9a385e3e34cc6b070b6dced'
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
