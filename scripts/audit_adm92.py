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


def tray_successor(variants):
    """Separate inventory from the requested increment in the private exam."""
    import copy
    q = copy.deepcopy(next(t for t in variants if t['id']=='adm-sim-exam-operaciones-avanzado-05'))
    assert q['prompt'].count('17 bandejas de 28') == 1
    q.pop('hash')
    q['review_status'] = 'PRIVATE_REVIEW'
    q['prompt'] = q['prompt'].replace('17 bandejas de 28','18 bandejas de 28')
    q['options'] = ['140','504','198','266']
    q['correct'] = 3
    q['explanation'] = 'Quedan 14 × (26 − 9) = 238 piezas. La meta es 18 × 28 = 504. Faltan 504 − 238 = 266 piezas.'
    causes = ['Restaste el total inicial, sin descontar las piezas retiradas.',
              'Calculaste el total deseado, sin restar lo disponible.',
              'Usaste la cantidad de bandejas de la meta también para el total actual.', '']
    q['optionExplanations'] = {str(i):(cause+' '+q['explanation']).strip() for i,cause in enumerate(causes)}
    return [q]


def section_successor(variants):
    import copy
    q = copy.deepcopy(next(t for t in variants if t['id']=='adm-simulacro-celula-intermedio-001'))
    q.pop('hash')
    q['review_status'] = 'PRIVATE_REVIEW'
    q['prompt'] = ('En cortes de tres organismos obtenidos al mismo tiempo se observan células en las tres muestras. '
                   'No se hizo seguimiento de descendientes. Se proponen dos conclusiones. '
                   'I. Los tres organismos contienen células. II. Cada célula nueva procede de otra anterior. '
                   '¿Qué conclusión está sustentada directamente por estas observaciones?')
    return [q]


def balanced_cell_exam(rows):
    """Private wording only. Preserve the intent and feedback of each option."""
    import copy
    pool = {q['id'][-3:]: copy.deepcopy(q) for q in rows
            if q['id'].startswith('adm-simulacro-celula-avanzado-')}
    choices = {
        '001': [
            'Medir el tamaño de las partículas obtenidas al final de cada ensayo',
            'Comparar viabilidad e integridad celular antes y durante la medición',
            'Cuantificar el material genético de las partículas inoculadas al inicio',
            'Variar los nutrientes y la temperatura del cultivo tratado'],
        '002': [
            'El ADN permite clasificar la muestra como eucariota',
            'Los ribosomas permiten atribuir a la muestra un origen viral',
            'La tinción negativa confirma una organización procariota',
            'Falta determinar si una envoltura nuclear rodea el genoma'],
        '003': [
            'Se altera la clasificación de la proteína B hacia su destino normal',
            'Se interrumpe la síntesis de las dos proteínas estudiadas',
            'Se detiene el desplazamiento de las vesículas de transporte',
            'Se impide el ingreso de ambas proteínas al retículo'],
        '004': [
            'El ATP total se reduce a cero al disminuir el aporte mitocondrial',
            'La fijación de carbono cesa al caer el aporte mitocondrial',
            'El total baja de 80 a 45 por el descenso del ATP mitocondrial',
            'El total baja de 80 a 45 por el descenso del ATP de otras vías'],
        '005': [
            'A puede recuperar su turgencia y B el flujo selectivo de ese ion',
            'Ambas deben reconstruir la pared antes de recuperar su función',
            'B debe recuperar la firmeza perdida para restablecer el flujo',
            'A recupera la entrada selectiva del ion y B restablece la turgencia'],
        '006': [
            'La hoja reduce la respiración y conserva la fijación de carbono',
            'La hoja fija menos carbono y ambos tejidos pueden mantener la respiración',
            'La raíz aumenta la fijación de carbono para compensar a la hoja',
            'La producción de ATP se detiene en los dos tejidos al faltar luz'],
    }
    assert pool.keys() == choices.keys()
    def longest(q):
        sizes = list(map(len, q['options']))
        return sizes[q['correct']] == max(sizes) and sizes.count(max(sizes)) == 1
    assert all(longest(q) for q in pool.values())
    for key, q in pool.items():
        assert q['role'] == 'simulacro' and q['level'] == 'avanzado'
        assert len(set(choices[key])) == 4
        q['options'] = choices[key]
        q.pop('hash')
        q['review_status'] = 'PRIVATE_REVIEW'
    for suffix, index, reason in [
        ('005', 3, 'Se intercambian los efectos. En A se corrigió el contenido de agua y en B el transporte específico de un ion.'),
        ('006', 0, 'La falta de luz reduce la fijación fotosintética. La respiración de la hoja puede continuar con sustratos y oxígeno.'),
        ('006', 2, 'La raíz no mostró incorporación de carbono bajo luz. El ensayo no aporta evidencia de compensación en la oscuridad.')]:
        q = pool[suffix]
        assert index != q['correct']
        q['optionExplanations'][str(index)] = reason + ' ' + q['explanation']
    assert sum(map(longest, pool.values())) == 2
    # A working transport system with a wrong destination is a sorting error.
    q = pool['003']
    q['optionExplanations']['2'] = ('La proteína A llega normalmente y la carga desviada de B también se desplaza. '
        'Un bloqueo general del transporte no explica esos dos resultados. ' + q['explanation'])
    return list(pool.values())


def cell_reasoning(variants):
    """Replace ambiguous evidence in the private projection only."""
    import copy
    by_id = {r['id']: r for r in variants}
    out = []
    def revise(suffix, prompt, causes):
        q = copy.deepcopy(by_id['adm-estudio-celula-intermedio-' + suffix])
        assert q['role'] == 'estudio' and len(causes) == len(set(causes)) == 4
        q.pop('hash')
        q.update(review_status='PRIVATE_REVIEW', prompt=prompt,
                 explanation=causes[q['correct']],
                 optionExplanations={str(i): cause for i,cause in enumerate(causes)})
        out.append(q)
    revise('023',
        'Una proteína llega al Golgi. Allí se incorpora a una vesícula dirigida a otro destino. La vesícula se desplaza y entrega su contenido donde indica su etiqueta. ¿Qué etapa falló primero?',
        ['La vesícula entrega la carga según su etiqueta. El error ocurrió al asignarle una ruta en el Golgi.',
         'La proteína se incorporó a la ruta equivocada en el Golgi. El transporte posterior siguió la ruta asignada.',
         'Ya hay una proteína formada que llegó al Golgi. El problema está en la ruta asignada después de la síntesis.',
         'Al llegar la proteína al Golgi ya pasó por el compartimento inicial. El desvío ocurre al separarla para el envío.'])
    revise('031',
        'En una célula de raíz se identifica un organelo de doble membrana con crestas internas. Al interrumpir el suministro de oxígeno disminuye su producción de ATP. ¿Qué función del organelo se investiga?',
        ['La coexistencia de procesos en una planta no identifica el que ocurre en las crestas del organelo observado.',
         'Las crestas identifican la mitocondria. La caída del aporte de ATP al retirar el oxígeno concuerda con la respiración aerobia.',
         'La medición de ATP por sí sola sería insuficiente. Las crestas y la dependencia del oxígeno permiten identificar la función.',
         'La fotosíntesis capta luz en cloroplastos. Aquí se observa la relación entre oxígeno y ATP en un organelo con crestas.'])
    revise('032',
        'En los cloroplastos de una hoja se sigue el carbono del CO₂. Bajo luz, el carbono marcado aparece en azúcares y se libera oxígeno. ¿Qué proceso explica el conjunto de observaciones?',
        ['Se conoce el compartimento y se observan tanto la incorporación de carbono como la liberación de oxígeno bajo luz.',
         'Los dos procesos pueden coexistir, pero se pregunta cuál explica la formación de azúcares y la liberación de oxígeno.',
         'La respiración aerobia consume oxígeno al obtener energía de nutrientes. Aquí se libera oxígeno y se incorpora carbono.',
         'En el cloroplasto la fotosíntesis incorpora carbono del CO₂ a compuestos orgánicos y libera oxígeno al utilizar la luz.'])
    revise('042',
        'Se observan células de una hoja y de músculo animal. En ambas se identifican organelos con crestas internas donde ocurre respiración aerobia. ¿Qué conclusión se apoya directamente en la comparación?',
        ['No se compararon distintos tejidos vegetales para determinar dónde hay cloroplastos.',
         'Las crestas y la respiración aerobia identifican mitocondrias en ambas muestras, una vegetal y otra animal.',
         'La comparación examinó organelos respiratorios. No se midieron propiedades de la pared ni de la membrana celular.',
         'El núcleo no fue el objeto de la comparación. La evidencia común procede de los organelos respiratorios.'])
    # All four alternatives answer the same question. Keep one diagnosis per option.
    for q in out:
        suffix = q['id'][-3:]
        if suffix not in ('031','032'):
            continue
        if suffix == '031':
            q['options'] = ['Fermentación láctica', 'Respiración aerobia',
                            'Glucólisis', 'Fotosíntesis']
            causes = [
                'La fermentación láctica permite regenerar NAD⁺ sin emplear oxígeno. No explica la actividad de las crestas.',
                'Las crestas corresponden a la membrana interna mitocondrial. La disminución del ATP al retirar oxígeno concuerda con la respiración aerobia.',
                'La glucólisis ocurre en el citosol y no utiliza oxígeno directamente. Aquí se examina un organelo con crestas.',
                'La fotosíntesis ocurre en cloroplastos. El ensayo muestra que el aporte de ATP en un organelo con crestas disminuye al retirar oxígeno.']
        else:
            q['options'] = ['Fermentación alcohólica', 'Glucólisis',
                            'Respiración aerobia', 'Fotosíntesis']
            causes = [
                'La fermentación alcohólica libera dióxido de carbono. El ensayo muestra que su carbono se incorpora a azúcares.',
                'La glucólisis degrada glucosa en el citosol. El trazador permite seguir la formación de azúcares en el cloroplasto.',
                'La respiración aerobia consume oxígeno al degradar nutrientes. La muestra libera oxígeno bajo iluminación.',
                'La fotosíntesis incorpora carbono del CO₂ a compuestos orgánicos y libera oxígeno durante las reacciones dependientes de la luz.']
        q.update(explanation=causes[q['correct']],optionExplanations={str(i):v for i,v in enumerate(causes)})
    # Reconstruct the cause from paired observations instead of repeating
    # the prediction already rehearsed in CE-R2-APP-6 and CE-R2-APP-3.
    revise('028',
        'En un tallo que permanece en el mismo medio, las células pasan de una presión interna baja a una presión alta y el tallo recupera su firmeza. La pared conserva su espesor y composición. ¿Qué cambio explica mejor la recuperación?',
        ['La salida de agua reduce el volumen vacuolar y disminuye la presión contra la pared.',
         'La entrada de agua aumenta el volumen vacuolar y la presión contra la pared. Así se recupera la turgencia.',
         'La pared mantiene su espesor y composición. La recuperación observada se asocia al aumento de presión interna.',
         'La pérdida de solutos por sí sola reduce la tendencia a captar agua en el mismo medio. No explica la recuperación de presión.'])
    out[-1]['options'] = ['Salida de agua desde la vacuola', 'Entrada de agua en la vacuola',
                          'Depósito de celulosa en la pared', 'Pérdida de solutos de la vacuola']
    revise('049',
        'Con las mismas concentraciones externas se mide la entrada de dos sustancias en células intactas. Tras un tratamiento, la entrada de X baja de 80 a 20 unidades por minuto y la de Y se mantiene en 60. Al retirar el tratamiento, X vuelve a 80. ¿Qué interpretación respaldan los datos?',
        ['Un bloqueo de toda la entrada impediría también el ingreso de Y, que permanece en 60.',
         'La entrada de Y se mantiene en 60. No hay un aumento que compense la caída de X.',
         'Solo cambia la entrada de X y se recupera al retirar el tratamiento. El efecto es selectivo y reversible.',
         'La entrada de X recupera su valor inicial. Una pérdida permanente de esa vía no explicaría el retorno a 80.'])
    out[-1]['options'] = ['El bloqueo del transporte afecta a ambas sustancias',
                          'Aumenta la entrada de Y para compensar la de X',
                          'El efecto sobre el transporte es selectivo y reversible',
                          'Se pierde de forma permanente el paso de X']
    return out


def inspect_options(page, count, check_input=None):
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
        prompt = ''.join(page.locator('.question-panel h2').text_content().split())
        headings = [''.join(n.get('name', {}).get('value', '').split()) for n in nodes
                    if not n['ignored'] and n['role']['value'] == 'heading']
        assert prompt and headings.count(prompt) == 1, (frame['value'], 'heading')
        # Capture before persistence. Each option must receive its own three events.
        options.first.evaluate("""el => {
            window.inputEvents = [];
            window.observeOnly = new AbortController();
            const panel = el.closest('.question-panel');
            const buttons = [...panel.querySelectorAll('.option')];
            panel.addEventListener('click', e => {
                e.stopPropagation();
                e.preventDefault();
                window.inputEvents.push(buttons.indexOf(e.target.closest('.option')));
            }, {capture:true,signal:window.observeOnly.signal});
        }""")
        options.first.focus()
        for i in range(4):
            if i:
                page.keyboard.press('Tab')
            button = options.nth(i)
            assert button.evaluate('e=>e===document.activeElement'), 'Unexpected Tab stop'
            page.keyboard.press('Enter')
            page.keyboard.press('Space')
            button.tap()
            assert button.evaluate('e=>e===document.activeElement'), 'Lost focus'
        assert page.evaluate('window.inputEvents') == [i for i in range(4) for _ in range(3)]
        for i in (2, 1, 0):
            page.keyboard.press('Shift+Tab')
            assert options.nth(i).evaluate('e=>e===document.activeElement'), 'Reverse Tab stop'
        # Release the interceptor and drive the delegated production handler.
        page.evaluate('window.observeOnly.abort()')
        sim = options.first.get_attribute('data-action') == 'exam-answer'
        if len(visited) % 3 == 0:
            options.first.tap()
        else:
            page.keyboard.press('Enter' if len(visited) % 3 == 1 else 'Space')
        if sim:
            assert options.first.evaluate("e=>e===document.activeElement && e.getAttribute('aria-pressed')==='true'")
            page.keyboard.press('Tab')
            assert options.nth(1).evaluate('e=>e===document.activeElement')
            page.keyboard.press('Space')
    print('ADM92_H_MODE_RETURN',count,'versions, selection and feedback isolated')
    print('ADM92_H_HANDLER', count, 'versions, focus and persisted choice verified, emulation only')
    recovery = page.evaluate('window.admRecovery')
    assert recovery['versions'] == count
    assert 0 <= recovery['textOnly'] <= recovery['withNotation'] <= count
    if count == 516:
        assert recovery['withNotation'] == 291 and recovery['textOnly'] > 0
    print('ADM92_RECOVERY', recovery, 'new_pass=0')
    cdp.detach()
    assert check_input is None or check_input <= visited
    print('ADM92_H_AX_INPUT', count, 'headings', count*12, 'activations',
          count*3, 'reverse Tab', 'Chromium emulation only')
    assert len(visited)==count and visited==set(result['snapshots'])
    return result


def check_mode_focus(page):
    # Test real keyboard events in Chromium independently of item selection.
    for action, key in [('study','Enter'),('exam','Space'),('study','Enter'),('home','Space')]:
        button = page.locator(f'.nav [data-action="{action}"]')
        button.focus()
        page.keyboard.press(key)
        assert button.evaluate("e=>e===document.activeElement && e.classList.contains('active')"), action
        assert page.locator('.question-panel').count() == 0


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
    alternatives = reviewed_alternatives(variants)
    before_repairs = reference.evaluate(
        'async rows => (await window.auditCandidate(false,rows).next()).value', alternatives)
    revised = balanced_cell_exam(teacher['rows'])
    before_cell = reference.evaluate(
        'async rows => (await window.auditCandidate(false,rows).next()).value', revised)
    reasoning = cell_reasoning(variants)
    before_reasoning = reference.evaluate(
        'async rows => (await window.auditCandidate(false,rows).next()).value', reasoning)
    tray = tray_successor(variants)
    before_tray = reference.evaluate(
        'async rows => (await window.auditCandidate(false,rows).next()).value', tray)
    section = section_successor(variants)
    before_section = reference.evaluate(
        'async rows => (await window.auditCandidate(false,rows).next()).value', section)
    reference.close()
    # CSS magnification at a 390 CSS-pixel equivalent width, before and after
    # each choice. Keep this separate from the 390px input/focus run.
    enlarged = browser.new_page(viewport={'width':780,'height':844})
    enlarged.on('pageerror',lambda error: errors.append(str(error)))
    enlarged.route('**/src/main.js*', lambda route:route.fulfill(content_type='text/javascript',body=overlay+'\n'+probe))
    enlarged.goto(base)
    enlarged.evaluate("document.documentElement.style.zoom='2'")
    for cohort, expected in [(None,baseline),(variants,before_variants),(alternatives,before_repairs),
                             (revised,before_cell),(reasoning,before_reasoning),(tray,before_tray),(section,before_section)]:
        zoomed = enlarged.evaluate('async rows => (await window.auditCandidate(true,rows,true).next()).value',cohort)
        assert zoomed == expected
        print('ADM92_H_ZOOM',len(zoomed['snapshots']),zoomed['paths'],'CSS 200%')
    enlarged.close()
    page.route('**/src/main.js*', lambda route:route.fulfill(content_type='text/javascript',body=overlay+'\n'+probe))
    page.goto(base)
    check_mode_focus(page)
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
    page.evaluate('rows=>{window.probeStream=window.auditCandidate(true,rows)}', revised)
    cell = inspect_options(page, 6, {r['id'] for r in revised})
    assert cell == before_cell and cell['paths'] == 24
    for key, value in cell['snapshots'].items():
        assert value != result['snapshots'][key]
        assert value != after_variants['snapshots'].get(key)
    print('ADM92_CELL_PRIVATE', '6 replacements', '24 paths', 'unique longest 6 -> 2',
          hashlib.sha256(json.dumps(cell['snapshots'],sort_keys=True).encode()).hexdigest(),
          'new_pass=0')
    page.evaluate('rows=>{window.probeStream=window.auditCandidate(true,rows)}', reasoning)
    compared = inspect_options(page, 6, {r['id'] for r in reasoning})
    assert compared == before_reasoning and compared['paths'] == 24
    assert all(h != after_variants['snapshots'][k] and h != result['snapshots'][k]
               for k,h in compared['snapshots'].items())
    print('ADM92_CELL_REASONING', len(reasoning), 'private versions', compared['paths'], 'paths')
    page.evaluate('rows=>{window.probeStream=window.auditCandidate(true,rows)}', tray)
    adjusted = inspect_options(page, 1, {tray[0]['id']})
    assert adjusted == before_tray and adjusted['paths'] == 4
    page.evaluate('rows=>{window.probeStream=window.auditCandidate(true,rows)}', section)
    sections = inspect_options(page, 1, {section[0]['id']})
    assert sections == before_section and sections['paths'] == 4
    assert not errors, errors
    print('ADM92_VARIANT_BROWSER',36,'questions',144,'paths',108,'Tab transitions')
    observed = json.dumps(result.pop('ids'),ensure_ascii=False,separators=(',',':')).encode()
    assert hashlib.sha256(observed).hexdigest() == 'c57f18aa133d958e5f63979e7522cc9c64cd59c6b9a385e3e34cc6b070b6dced'
    snapshots = result.pop('snapshots')
    assert baseline == {'snapshots':snapshots, 'paths':2064}
    assert len(snapshots) == 516
    # Compare locally via stdin. No item-level report is written or uploaded.
    subprocess.run(['node','scripts/adm92-native.mjs'], check=True,
                   input=json.dumps({'views': snapshots, 'variants': after_variants['snapshots'],
                                     'study': repairs['snapshots'], 'exam': cell['snapshots'],
                                     'reasoning': compared['snapshots'],
                                     'section': sections['snapshots'], 'tray': adjusted['snapshots'], 'browserVersion': browser.version,
                                     'privateRows': {'section': section, 'tray': tray, 'study': alternatives, 'exam': revised, 'reasoning': reasoning}}).encode())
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
