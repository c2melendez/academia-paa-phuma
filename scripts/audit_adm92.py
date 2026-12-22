"""Overlay the candidate only in an isolated browser context, never in dist."""
from pathlib import Path
import tempfile
import subprocess
import shutil
import hashlib
import json

def reviewed_alternatives(variants):
    """Private projection only. The original 36 are still checked by the native gate."""
    import copy
    import re
    by_id = {r['id']: r for r in variants}
    selected = []
    for suffix in (1, 3, 4):
        q = copy.deepcopy(by_id[f'adm-study-op-c09-avanzado-op-03-{suffix}'])
        extra, rate_a, removed, rate_b, added = map(int, re.findall(r'\d+', q['prompt']))
        solutions = [n for n in range(added + 1)
                     if (n + extra) * rate_a - removed == n * rate_b + added]
        assert len(solutions) == 1 and rate_a > rate_b
        common, = solutions
        assert q['options'][q['correct']] == str(common)
        i, = [j for j, opt in enumerate(q['options']) if '/' in opt]
        # Counting the first warehouse's full inventory instead of the common part.
        q['options'][i] = str(common + extra)
        q['optionExplanations'][str(i)] = (
            'Contaste todas las cajas de la primera bodega. Hay que separar las adicionales. '
            + q['explanation'])
        assert len(set(q['options'])) == 4
        assert all(t.isdecimal() and int(t) > 0 for t in q['options'])
        selected.append(q)

    def cell(suffix, prompt, choices, answer, explanations):
        q = copy.deepcopy(by_id['adm-estudio-celula-avanzado-' + suffix])
        assert q['correct'] == answer and len(set(choices)) == len(explanations) == 4
        q.update(prompt=prompt, options=choices, explanation=explanations[answer],
                 optionExplanations={str(i): e for i, e in enumerate(explanations)})
        selected.append(q)

    cell('012',
         'Dos cultivos contienen células en crecimiento con ADN y ribosomas. En A, una técnica validada localiza el cromosoma en contacto directo con el citoplasma, sin envoltura nuclear. En B, el marcador de envoltura no da señal y tampoco funciona en el control positivo. ¿Qué conclusión permiten los datos?',
         ['Ambas poblaciones son procariotas', 'A es eucariota y B es procariota',
          'Ninguna población puede clasificarse', 'A es procariota y B queda sin clasificar'], 3,
         ['En B también falló el control positivo. La falta de señal no demuestra ausencia de envoltura.',
          'La posición del cromosoma en A indica organización procariota. El ensayo de B no es concluyente.',
          'La prueba válida de A sí permite distinguir su organización. Solo en B falló el control.',
          'En A se comprobó que el cromosoma carece de envoltura nuclear. En B el fallo del control impide interpretar la falta de señal.'])
    cell('032',
         'Tras retirar parte de la celulosa, las células de un tejido vegetal se deforman más bajo la misma carga. La presión de turgencia y el transporte selectivo permanecen constantes. ¿Qué cambio explica directamente la deformación?',
         ['Pérdida de selectividad de la membrana', 'Menor resistencia mecánica de la pared',
          'Pérdida de la envoltura nuclear', 'Disminución de la presión de turgencia'], 1,
         ['El transporte selectivo se mantiene. El cambio observado afecta al soporte mecánico externo.',
          'La celulosa refuerza la pared. Al retirarla, la pared resiste menos la misma carga aunque se conserve la turgencia.',
          'La envoltura nuclear delimita el núcleo. La intervención afecta a la celulosa de la pared.',
          'Una menor turgencia podría reducir la firmeza, pero la medición descarta esa explicación.'])
    for q in selected:
        assert q['role'] == 'estudio'
        assert q['optionExplanations'][str(q['correct'])] == q['explanation']
        # A changed stimulus cannot carry its predecessor's content hash.
        q.pop('hash')
        q['review_status'] = 'PRIVATE_REVIEW'
    return selected


def inspect_options(page, count, check_input=frozenset()):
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
        if frame['value'] in check_input:
            # Intercept before persistence. This measures button activation, not scoring.
            options.first.evaluate("""el => {
                window.inputEvents = [];
                el.closest('.question-panel').addEventListener('click', e => {
                    e.stopPropagation();
                    e.preventDefault();
                    window.inputEvents.push(e.target.closest('.option') === el);
                }, true);
            }""")
            options.first.focus()
            page.keyboard.press('Enter')
            page.keyboard.press('Space')
            options.first.tap()
            assert page.evaluate('window.inputEvents') == [True, True, True]
        options.first.focus()
        for i in range(1,4):
            page.keyboard.press('Tab')
            assert options.nth(i).evaluate('e=>e===document.activeElement'), 'Unexpected Tab stop'
    assert len(visited)==count and visited==set(result['snapshots'])
    return result


def assistive_sample(page, teacher, alternatives):
    import re, time
    log = Path('/tmp/adm92-orca.log')
    def clean(text):
        return ''.join(re.findall(r'[a-z0-9áéíóúñ]+', text.lower()))
    sample = [next(r for r in teacher['rows'] if r['subtopic']==t and r['role']==role
                   and not r.get('adm92_review_variant') and not r.get('candidate_only')
                   and len(clean(r['options'][0]))>=2)
              for t in ['Proporciones','Operaciones','Célula'] for role in ['estudio','simulacro']]
    sample.extend(next(r for r in teacher['rows'] if r['id']==key) for key in (
        'adm-study-op-c09-basico-op-04-1', 'adm-r169-proporciones-basico-2-0'))
    sample.extend(alternatives)
    page.bring_to_front()
    from datetime import datetime
    def clock():
        return datetime.now().strftime('%H:%M:%S.%f')
    windows=[]
    def control():
        page.evaluate("""() => {
            const b=document.createElement('button');
            b.id='audio-check';
            b.textContent='Prueba sonora 305';
            document.body.append(b); b.focus();
        }""")
        page.wait_for_timeout(850)
        page.evaluate("document.getElementById('audio-check').remove()")
    start=clock()
    control()
    windows.append(('control', 'Prueba sonora 305',start,clock()))
    page.evaluate('rs=>{window.readerStream=window.auditCandidate(true,rs)}',sample)
    for row in sample:
        frame = page.evaluate('()=>window.readerStream.next()')
        assert frame['value']==row['id']
        button = page.locator('.question-panel .option').first
        page.locator('.question-panel .option').nth(1).focus()
        page.wait_for_timeout(620)
        start=clock()
        page.keyboard.press('Shift+Tab')
        assert button.evaluate('el=>el===document.activeElement')
        page.wait_for_timeout(900)
        windows.append((row['id'],row['options'][0],start,clock()))
    # Debug output can be buffered. Attribute by Orca's event time on this host.
    for _ in range(4):
        control()
    speech = []
    for line in log.read_text(errors='replace').splitlines():
        match=re.search(r"(\d\d:\d\d:\d\d\.\d+) - SPEECH OUTPUT: '(.*?)' \{", line)
        if match:
            speech.append(match.groups())
    matched=0
    for key,expected,start,end in windows:
        events=[msg for ts,msg in speech if (start<=ts<=end if start<=end else ts>=start or ts<=end)]
        found=any(clean(expected) in clean(msg) for msg in events)
        print('ADM92_ORCA',key,'events',len(events),'matched',found,'lengths',[len(m) for m in events][:8])
        matched+=found
    print('ADM92_ORCA_OBSERVED',matched,len(windows))
    assert matched==len(windows)


def audit(browser, base, reader=False):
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
    if reader:
        teacher = json.loads(Path('dist/revision-docente-publica.json').read_text())
        variants = [r for r in teacher['rows'] if r.get('adm92_review_variant') is True]
        page.route('**/src/main.js*', lambda route:route.fulfill(content_type='text/javascript',body=overlay+'\n'+probe))
        page.goto(base)
        page.wait_for_timeout(1500)
        assistive_sample(page, teacher, reviewed_alternatives(variants))
        assert not errors, errors
        page.close()
        return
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
    alternatives = reviewed_alternatives(variants)
    before_repairs = reference.evaluate(
        'async rows => (await window.auditCandidate(false,rows).next()).value', alternatives)
    reference.close()
    page.route('**/src/main.js*', lambda route:route.fulfill(content_type='text/javascript',body=overlay+'\n'+probe))
    page.goto(base)
    page.evaluate('window.probeStream=window.auditCandidate();true')
    proportions = {r['id'] for r in teacher['rows'] if r['subtopic'] == 'Proporciones'}
    assert len(proportions) == 174
    result = inspect_options(page, 516, proportions)
    assert proportions <= result['snapshots'].keys()
    print('ADM92_PR_INPUT', len(proportions), 'Enter Space tap', 'Chromium emulation')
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
    page.evaluate('rows=>{window.probeStream=window.auditCandidate(true,rows)}', alternatives)
    repairs = inspect_options(page, 5, {r['id'] for r in alternatives})
    assert repairs == before_repairs and repairs['paths'] == 20
    assert set(repairs['snapshots']) == {r['id'] for r in alternatives}
    assert all(h != after_variants['snapshots'][k] for k,h in repairs['snapshots'].items())
    print('ADM92_PRIVATE_GH', len(alternatives), 'repairs', repairs['paths'], 'paths',
          hashlib.sha256(json.dumps(repairs['snapshots'],sort_keys=True).encode()).hexdigest(),
          'new_pass=0')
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
        import sys
        reader = sys.argv[1:] == ['--orca']
        browser = pw.chromium.launch(headless=not reader,args=['--force-renderer-accessibility'] if reader else [])
        try:
            audit(browser, 'http://127.0.0.1:8766/', reader)
        finally:
            browser.close()
