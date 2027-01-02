"""Exercise the actual published static artifact without credentials."""
import json
import os
import re
from playwright.sync_api import sync_playwright, expect

def verify_formula_text(locator, expected, exact=False):
    # A piercing text locator concatenates the accessible source and decorative MathML.
    # Check each representation separately on the same rendered node.
    actual = locator.text_content()
    assert actual == expected if exact else expected in actual, (expected, actual)
    assert locator.is_visible()
    for span in locator.locator('[data-adm92]').all():
        assert span.evaluate("""el => {
            const tree = el.shadowRoot;
            const visual = tree?.querySelector('[aria-hidden=true][inert]');
            const math = visual?.querySelector('math');
            return !!tree?.querySelector('slot') && !!math && !math.querySelector('merror') &&
                math.getBoundingClientRect().width > 0 && math.getBoundingClientRect().height > 0;
        }"""), span.text_content()


def audit_cell_study(page, base):
    with open('qa/certification/evidence/ADM-NATURALES-01-c09-adjudication.json', encoding='utf-8') as source:
        receipt = json.load(source)
    ids = [row['id'] for row in receipt['published']]
    ids.extend(row['id'] for row in receipt['decisions'] if row['bank_role'] == 'estudio')
    expected = {level: {item for item in ids if f'-{level}-' in item}
                for level in ('basico', 'intermedio', 'avanzado')}
    assert all(len(items) == 50 for items in expected.values())
    page.goto(base)
    public = page.evaluate("""async () => {
        const {CELL_STUDY_PUBLISHED: study} = await import('./data/cellStudyPublished.js');
        const {BANK, generateExam} = await import('./data/questionBank.js');
        const {EXCLUSIVE_BANK} = await import('./data/contractualPublished.js');
        return {study, reserved: EXCLUSIVE_BANK.filter(q => q.id.startsWith("adm-simulacro-celula-")).map(q => q.id),
            in_other_banks: study.some(q =>
            [...BANK, ...EXCLUSIVE_BANK, ...generateExam(q.level).questions].some(x => x.id === q.id))};
    }""")
    assert not public['in_other_banks']
    assert len(set(public['reserved'])) == 18
    reserved = {row['id'] for row in receipt['decisions'] if row['bank_role'] == 'simulacro'}
    assert reserved.issubset(public['reserved'])
    study = {q['prompt']: q for q in public['study']}
    assert set(q['id'] for q in study.values()) == set.union(*expected.values())
    page.locator('button[data-action=study]').first.click()
    page.locator('#s-area').select_option('naturales')
    page.locator('#s-topic').select_option('Biología')
    page.locator('#s-subtopic').select_option('Célula')
    start = page.locator('button[data-action=start-study]')
    for level, ids in expected.items():
        page.locator('#s-level').select_option(level)
        expect(page.get_by_text(f'{len(ids)} preguntas inéditas de Célula', exact=False)).to_be_visible()
        start.click()
        seen = set()
        for _ in ids:
            item = study[page.locator('.question-panel h2').text_content()]
            assert item['id'] in ids and item['id'] not in seen
            seen.add(item['id'])
            expect(page.locator('#study-feedback')).to_have_count(0)
            options = page.locator('.question-panel button[data-action=answer]')
            expect(options).to_have_count(4)
            options.nth(item['correct']).press('Enter')
            feedback = page.locator('#study-feedback')
            expect(feedback).to_contain_text('¡Correcto!')
            expect(feedback).to_be_focused()
            page.locator('button[data-action=next-study]').click()
        assert seen == ids
        expect(start).to_be_disabled()
        expect(page.get_by_text('No hay más preguntas inéditas de Célula disponibles en este nivel.')).to_be_visible()
    return sum(map(len, expected.values()))



def audit_pr07_successors(browser, base):
    # Current live Study pool only, never the private exam or review surface.
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('dialog', lambda dialog: dialog.accept())
    try:
        page.goto(base)
        rows = page.evaluate("""async () => {
          const {PROPORTIONS_STUDY, APPROVED_PROPORTIONS}=await import('./data/approvedProportions.js');
          const {distinctOptionFeedback}=await import('./src/feedback.js');
          const previous=new Set(APPROVED_PROPORTIONS.map(q=>q.id));
          return PROPORTIONS_STUDY.filter(q=>!previous.has(q.id)).map(q=>({
            q, history:PROPORTIONS_STUDY.filter(x=>x.level===q.level&&x.id!==q.id).map(x=>x.id),
            details:q.options.map((_,i)=>distinctOptionFeedback(q,i))
          }));
        }""")
        assert len(rows) == 3 and len({row['q']['level'] for row in rows}) == 3
        for row in rows:
            q = row['q']
            assert len(row['history']) == 49
            for i in range(4):
                page.goto(base)
                page.evaluate("ids=>localStorage.setItem('academia-paa-phuma-v1',JSON.stringify({studySeen:ids}))", row['history'])
                page.reload()
                page.locator('button[data-action=study]').first.click()
                page.locator('#s-area').select_option('matematicas')
                page.locator('#s-topic').select_option('Aritmética')
                page.locator('#s-subtopic').select_option('Proporciones')
                page.locator('#s-level').select_option(q['level'])
                start = page.locator('button[data-action=start-study]')
                expect(page.get_by_text('1 pregunta inédita de Proporciones disponible.', exact=False)).to_be_visible()
                expect(start).to_be_enabled()
                start.click()
                verify_formula_text(page.locator('.question-panel h2'), q['prompt'], exact=True)
                expect(page.locator('#study-feedback')).to_have_count(0)
                options = page.locator('.question-panel button[data-action=answer]')
                expect(options).to_have_count(4)
                options.nth(i).press('Enter')
                feedback = page.locator('#study-feedback')
                expect(feedback).to_be_focused()
                expect(feedback).to_contain_text('¡Correcto!' if i == q['correct'] else 'Revisa tu respuesta')
                verify_formula_text(feedback, q['explanation'])
                if i != q['correct']:
                    assert row['details'][i], q['id']
                    verify_formula_text(feedback, row['details'][i])
                assert all(options.nth(k).is_disabled() for k in range(4))
                page.locator('button[data-action=next-study]').click()
                expect(page.locator('.question-panel h2')).to_have_count(0)
                expect(page.get_by_text('No hay más preguntas inéditas de Proporciones disponibles en este nivel.', exact=True)).to_be_visible()
                expect(start).to_be_disabled()
                seen = page.evaluate("JSON.parse(localStorage.getItem('academia-paa-phuma-v1')).studySeen")
                assert len(seen) == 50 and q['id'] in seen and set(row['history']).issubset(seen)
            page.evaluate("localStorage.removeItem('academia-paa-phuma-v1')")
            page.reload()
            page.locator('button[data-action=study]').first.click()
            page.locator('#s-area').select_option('matematicas')
            page.locator('#s-topic').select_option('Aritmética')
            page.locator('#s-subtopic').select_option('Proporciones')
            page.locator('#s-level').select_option(q['level'])
            expect(page.get_by_text('50 preguntas inéditas de Proporciones disponibles.', exact=False)).to_be_visible()
            expect(page.locator('button[data-action=start-study]')).to_be_enabled()
            print('ADM_PR07_STUDY_H ' + json.dumps({'id': q['id'], 'level': q['level'], 'paths': 4, 'availability': [50, 1, 0], 'semantic_pass': 0}))
        assert not errors, errors
        return len(rows) * 4
    finally:
        page.close()


base = 'http://127.0.0.1:8766/'
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("ADM_CHROMIUM_EXECUTABLE"))
    page = browser.new_page(accept_downloads=True)
    errors, requests = [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('request', lambda request: requests.append((request.method, request.url)))
    page.goto(base + 'src/revision-docente.html')
    quotas = page.evaluate('''async () => {
      const {teacherQuotas,validateTeacherBundle}=await import('../src/revision-docente.js');
      const bundle=validateTeacherBundle(await fetch('../revision-docente-publica.json').then(r=>r.json()));
      const {CONTRACT}=await import('../data/contractualPublished.js');
      const quotas=teacherQuotas(bundle);
      for(const [name,roles] of Object.entries(quotas)){
        const q=CONTRACT.areas.flatMap(a=>a.subtopics).find(s=>s.subtopic===name);
        if(!q || (roles.simulacro && roles.simulacro!==q.per_level))throw Error('quota '+name);
      }
      return quotas;
    }''')
    total = sum(sum(roles.values()) for roles in quotas.values()) * 3
    assert total >= 864 and quotas['Porcentajes']==dict(estudio=50,simulacro=8)
    expect(page.locator('#status')).to_contain_text(f'{total} reactivos disponibles', timeout=20000)
    expect(page.locator('#start')).to_be_enabled()
    expect(page.locator('input[type=file]')).to_have_count(0)
    expect(page.locator('#review-mode')).to_have_value('individual')
    page.locator('#review-mode').select_option('individual')
    all_ids = set()
    for scope, roles in quotas.items():
        page.locator('#scope').select_option(scope)
        for role, count in roles.items():
            page.locator('#role').select_option(role)
            for level in ['basico', 'intermedio', 'avanzado']:
                page.locator('#level').select_option(level)
                page.locator('#start').click()
                selector = page.locator('#item-id')
                expect(selector.locator('option')).to_have_count(count)
                ids = selector.locator('option').evaluate_all('(options) => options.map(x => x.value)')
                assert len(set(ids)) == count and not all_ids.intersection(ids)
                all_ids.update(ids)
                # H/E per-ID in the actual review artifact: reuse the existing browser,
                # render all candidate choices, compare exact feedback and disabled state.
                # This is a review surface, not the certified student Study selector.
                if scope in ('Fracciones', 'Porcentajes', 'Idea principal', 'Vocabulario en contexto', 'Inferencias', 'Lectura crítica', 'Genética', 'Independencia','Conectores','Corrección','Biomoléculas','Promedios','Probabilidad','Dispersión de datos','Tablas y gráficas','Potencias','MCD y MCM','Organización textual','Elisión y adición','Generalización e integración','Lenguaje figurado','Lectura comparada','Análisis de textos','Categorías gramaticales','Sinónimos y antónimos','Cohesión y coherencia','Morfosintaxis','Homonimia y polisemia','Hiperonimia','Adecuación y referente') or (scope not in ('Operaciones','Célula') and role == 'simulacro'):
                    result = page.evaluate("""async ids => {
                      const b=await fetch('../revision-docente-publica.json').then(r=>r.json());
                      const rows=new Map(b.rows.map(q=>[q.id,q]));
                      const select=document.getElementById('item-id'), retry=document.getElementById('retry');
                      let paths=0;
                      for(const id of ids){
                        const q=rows.get(id); if(!q || (q.role==='estudio' && !['Idea principal','Vocabulario en contexto','Inferencias','Lectura crítica','Genética','Independencia','Conectores','Corrección','Biomoléculas','Promedios','Probabilidad','Dispersión de datos','Tablas y gráficas','Potencias','MCD y MCM','Organización textual','Elisión y adición','Generalización e integración','Lenguaje figurado','Lectura comparada','Análisis de textos','Categorías gramaticales','Sinónimos y antónimos','Cohesión y coherencia','Morfosintaxis','Homonimia y polisemia','Hiperonimia','Adecuación y referente'].includes(q.subtopic) ? !q.candidate_only : q.candidate_only)) throw Error('candidate state '+id);
                        select.value=id; select.dispatchEvent(new Event('change'));
                        for(let i=0;i<4;i++){
                          retry.click();
                          const buttons=[...document.querySelectorAll('#answers button')];
                          if(buttons.length!==4||buttons.some((b,j)=>b.textContent!==String.fromCharCode(65+j)+'. '+q.options[j]))throw Error('options '+id);
                          buttons[i].click();
                          const expected=(i===q.correct?'Correcto. ':'Incorrecto. ')+q.optionExplanations[i];
                          if(document.getElementById('feedback').textContent!==expected||!buttons.every(b=>b.disabled)||buttons[i].getAttribute('aria-pressed')!=='true')throw Error('feedback '+id+' '+i);
                          paths++;
                        }
                      }
                      return {ids:ids.length,paths};
                    }""", ids)
                    assert result == {'ids': count, 'paths': count*4}
                    print('ADM_ARITHMETIC_REVIEW_H ' + json.dumps({'scope':scope,'level':level,**result,'semantic_pass':0}, ensure_ascii=False))
                selector.select_option(ids[-1])
                expect(page.locator('#identity')).to_contain_text(f'{count} de {count} · {ids[-1]}')
                expect(page.locator('#answers button')).to_have_count(4)
                page.locator('#answers button').first.click()
                expect(page.locator('#feedback')).to_have_text(re.compile(r'^(Correcto|Incorrecto)\. '))
                expect(page.locator('#next')).to_be_disabled()
                page.locator('#retry').click()
                expect(page.locator('#feedback')).to_be_empty()
                page.locator('#previous').click()
                expect(selector).to_have_value(ids[-2])
                selector.select_option(ids[0])
                expect(page.locator('#previous')).to_be_disabled()
    assert len(all_ids) == total
    # Validate the exact dedicated Study pool on the actual Pages artifact.
    projection = page.evaluate("""async () => {
      const {PROPORTIONS_STUDY,APPROVED_PROPORTIONS}=await import('../data/approvedProportions.js');
      const {BANK,nextStudy,generateExam}=await import('../data/questionBank.js');
      const {EXCLUSIVE_BANK}=await import('../data/contractualPublished.js');
      const ids=new Set(APPROVED_PROPORTIONS.map(q=>q.id));
      const successors=PROPORTIONS_STUDY.filter(q=>!ids.has(q.id));
      const forbidden=new Set(successors.map(q=>q.id));
      const levels=['basico','intermedio','avanzado'];
      return {ids:PROPORTIONS_STUDY.length,successors:successors.map(q=>q.id),
        isolated:[...BANK,...EXCLUSIVE_BANK,...levels.flatMap(l=>generateExam(l).questions)].every(q=>!forbidden.has(q.id)),
        history:levels.every(level=>{const scope={area:'matematicas',topic:'Aritmética',subtopic:'Proporciones',level};const history=APPROVED_PROPORTIONS.filter(q=>q.level===level).map(q=>q.id);const n=nextStudy({...scope,history});return forbidden.has(n.question?.id)&&nextStudy({...scope,history:[...history,n.question.id]}).exhausted;})};
    }""")
    assert projection['ids'] == 150 and len(projection['successors']) == 3 and projection['isolated'] and projection['history']
    assert all(item in all_ids for item in projection['successors'])
    # R208 selector on final assets
    selected = page.evaluate("""async () => {
      const {FRACTIONS_STUDY: rows}=await import('../data/fractionsStudyPublished.js');
      const {BANK,nextStudy,fractionStudyAvailability}=await import('../data/questionBank.js');
      const {EXCLUSIVE_BANK}=await import('../data/contractualPublished.js');
      const excluded=new Set([...BANK,...EXCLUSIVE_BANK].map(q=>q.id));
      const result=[];
      for (const level of ['basico','intermedio','avanzado']){
        const scope={area:'matematicas',topic:'Aritmética',subtopic:'Fracciones',level},history=[];
        for(let i=0;i<50;i++){
          if(fractionStudyAvailability(scope,history).length!==50-i) throw Error('availability');
          const {question:q}=nextStudy({...scope,history});
          if(!rows.includes(q)||q.level!==level||excluded.has(q.id)||history.includes(q.id)) throw Error('selection');
          history.push(q.id);
        }
        if(!nextStudy({...scope,history}).exhausted) throw Error('history');
        result.push(...history);
      }
      return result;
    }""")
    assert len(selected) == len(set(selected)) == 150 and set(selected) <= all_ids
    print('R208_PAGES_SELECTOR', len(selected))
    # Observations contain only the current ID, hash, comment and release identity.
    page.locator('#note').fill('Observación de prueba local')
    page.locator('#save').click()
    with page.expect_download() as download_info:
        page.locator('#download').click()
    with open(download_info.value.path(), encoding='utf-8') as f:
        output = json.load(f)
    assert output['checkout'] == os.environ['RELEASE_SHA']
    assert len(output['observations']) == 1
    assert output['observations'][0]['id'] in all_ids
    assert re.fullmatch('[a-f0-9]{64}', output['observations'][0]['hash'])
    # Sequential simulator retains delayed feedback; individual mode is not an exam.
    page.locator('#scope').select_option('Célula')
    page.locator('#role').select_option('simulacro')
    page.locator('#level').select_option('avanzado')
    page.locator('#review-mode').select_option('session')
    page.locator('#start').click()
    expect(page.locator('#individual-nav')).to_be_hidden()
    expect(page.locator('#save')).to_be_disabled()
    for i in range(6):
        page.locator('#answers button').first.click()
        expect(page.locator('#feedback')).to_have_text('Respuesta registrada. La solución se muestra al finalizar.')
        page.locator('#next').click()
    expect(page.locator('#prompt')).to_have_text('Sesión finalizada')
    expect(page.locator('#answers section')).to_have_count(6)
    # Exercise the actual final assets. Append the readout only in this
    # isolated context. No candidate rows or replacement styles are supplied.
    from pathlib import Path
    import hashlib
    built = Path('dist/src/main.js').read_bytes()
    receipt = json.loads(Path('dist/adm92.json').read_text())
    assert receipt['checkout'] == os.environ['RELEASE_SHA']
    assert receipt['main'] == hashlib.sha256(built).hexdigest()
    assert receipt['style'] == hashlib.sha256(Path('dist/src/style.css').read_bytes()).hexdigest()
    expected = {}
    for role in ['estudio', 'simulacro']:
        segment = Path('qa/certification/evidence/ADM-PRESENTACION-92-REV1-' + role + '-native-admissions.json')
        for row in json.loads(segment.read_text())['records']:
            assert row['id'] not in expected
            expected[row['id']] = row['observation']['view']
    assert len(expected) == 41
    measured = browser.new_page(viewport={'width': 780, 'height': 844})
    measured.on('pageerror', lambda error: errors.append(str(error)))
    def attach_probe(route):
        response = route.fetch()
        assert response.body() == built
        # Decode only the display style produced by AMS fractions in Pages.
        probe = Path('scripts/probe-adm92.js').read_bytes()
        assert probe.count(b"case 'math':") == 1
        # Encode the source charge exactly as the independent msup decoder.
        assert probe.count(b'normalize(host.textContent)') == 1
        probe = probe.replace(b'normalize(host.textContent)', "normalize(host.textContent).replaceAll('⁺','^+')".encode())
        assert probe.count(b'verifyMath(host,q.id);') == 1
        probe = probe.replace(b'verifyMath(host,q.id);', b"""verifyMath(host,q.id);
       const visual=host.shadowRoot.querySelector('[inert]');
       test(visual.scrollWidth<=visual.clientWidth+1,'overflow inside math '+host.textContent);""")
        anchor = b'const admitted=[...c,...o,...p,...b];'
        assert probe.count(anchor) == 1
        probe = probe.replace(anchor, b"const {VC_STUDY}=await import('../data/vocabularyStudyPublished.js');const {IN_STUDY}=await import('../data/inferenceStudyPublished.js');const {LC_STUDY}=await import('../data/criticalStudyPublished.js');const {GE_STUDY}=await import('../data/geneticsStudyPublished.js');const {IH_STUDY}=await import('../data/independenceStudyPublished.js');const {CN_STUDY}=await import('../data/connectorsStudyPublished.js');const {CO_STUDY}=await import('../data/correctionStudyPublished.js');const {BM_STUDY}=await import('../data/biomoleculesStudyPublished.js');const {AV_STUDY}=await import('../data/averagesStudyPublished.js');const {PB_STUDY}=await import('../data/probabilityStudyPublished.js');const {DD_STUDY}=await import('../data/dispersionStudyPublished.js');const {TG_STUDY}=await import('../data/tablesStudyPublished.js');const {PT_STUDY}=await import('../data/powersStudyPublished.js');const {MC_STUDY}=await import('../data/factorsStudyPublished.js');const {OT_STUDY}=await import('../data/organizationStudyPublished.js');const {EA_STUDY}=await import('../data/elisionStudyPublished.js');const {GI_STUDY}=await import('../data/generalizationStudyPublished.js');const {LF_STUDY}=await import('../data/figurativeStudyPublished.js');const {CM_STUDY}=await import('../data/comparativeStudyPublished.js');const {AX_STUDY}=await import('../data/textanalysisStudyPublished.js');const {CG_STUDY}=await import('../data/categoriesStudyPublished.js');const {SY_STUDY}=await import('../data/synonymsStudyPublished.js');const {CH_STUDY}=await import('../data/cohesionStudyPublished.js');const {MF_STUDY}=await import('../data/morphosyntaxStudyPublished.js');const {HP_STUDY}=await import('../data/homonymyStudyPublished.js');const {HY_STUDY}=await import('../data/hypernymyStudyPublished.js');const {AR_STUDY}=await import('../data/adequacyStudyPublished.js');const admitted=[...c,...o,...p,...b,...VC_STUDY,...IN_STUDY,...LC_STUDY,...GE_STUDY,...IH_STUDY,...CN_STUDY,...CO_STUDY,...BM_STUDY,...AV_STUDY,...PB_STUDY,...DD_STUDY,...TG_STUDY,...PT_STUDY,...MC_STUDY,...OT_STUDY,...EA_STUDY,...GI_STUDY,...LF_STUDY,...CM_STUDY,...AX_STUDY,...CG_STUDY,...SY_STUDY,...CH_STUDY,...MF_STUDY,...HP_STUDY,...HY_STUDY,...AR_STUDY];")
        display = b'''case 'mstyle':
       if(node.getAttribute('displaystyle')==='true' && children.length===1 &&
          node.firstElementChild.localName==='mfrac')return children[0];
       throw Error(id+' unexpected AMS style');
     '''
        route.fulfill(response=response, body=built + b'\n' + probe.replace(b"case 'math':", display + b"case 'math':"))
    measured.route('**/src/main.js*', attach_probe)
    measured.goto(base)
    # AMS extension. Preserve every existing R3 assertion below.
    assert receipt['ams'] == hashlib.sha256(Path('dist/src/notation.mjs').read_bytes()).hexdigest()
    assert measured.evaluate('''async () => {
      const {present} = await import('./src/format.mjs');
      const node = document.createElement('p');
      node.textContent = 'Razón concentrado:agua 2:5, razón a:b, a/(a+b), √(4/25), CO₂ y NAD⁺.';
      const source = node.textContent;
      present(node);
      present(node);
      const hosts = [...node.querySelectorAll('[data-adm92]')];
      return node.textContent === source && hosts.length === 6 &&
        ['mo','mo','mfrac','msqrt mfrac','msub','msup'].every((tag,i) =>
          hosts[i].shadowRoot?.querySelector('[aria-hidden=true][inert] math '+tag));
    }''')
    observed = measured.evaluate("""async () => {
      document.documentElement.style.zoom = '2';
      return (await window.auditCandidate(true,null,true).next()).value;
    }""")
    # The public review bundle and the reserved bank are different sets.
    # Verify every additional ID before expanding the existing zoom audit.
    ip = measured.evaluate('''async () => {
      const {EXCLUSIVE_BANK,CONTRACT}=await import('./data/contractualPublished.js');
      const {ideaStudyAvailability}=await import('./data/questionBank.js');
      const plan=CONTRACT.areas.flatMap(a=>a.subtopics).find(s=>s.subtopic==='Idea principal');
      const pins=await fetch('./idea-principal-huellas.json').then(r=>r.json());
      const ordered=x=>Array.isArray(x)?x.map(ordered):x&&typeof x==='object'
        ?Object.fromEntries(Object.keys(x).sort().map(k=>[k,ordered(x[k])])):x;
      const extra=EXCLUSIVE_BANK.filter(q=>q.subtopic==='Idea principal');
      const study=[];
      for(const level of ['basico','intermedio','avanzado']){
        const scope={area:'espanol',topic:'Comprensión lectora',subtopic:'Idea principal',level};
        const rows=ideaStudyAvailability(scope,[]);
        if(rows.length!==50||extra.filter(q=>q.level===level&&q.bankRole==='simulacro').length!==9||
           ideaStudyAvailability(scope,rows.map(q=>q.id)).length)throw Error('IP coverage '+level);
        study.push(...rows);
      }
      const all=[...study,...extra];
      if(plan.total!==27||plan.per_level!==9||pins.length!==177||new Set(all.map(q=>q.id)).size!==177)
        throw Error('IP contract or duplicate');
      const bundle=await fetch('./revision-docente-publica.json').then(r=>r.json());
      const teacher=new Map(bundle.rows.map(r=>[r.id,r]));
      for(const q of all){
        const row=teacher.get(q.id);
        if(row.role!==q.bankRole||row.level!==q.level||row.correct!==q.correct||
           row.prompt!==[q.passageTitle,q.passage,q.prompt].filter(Boolean).join(' ')||
           JSON.stringify(row.options)!==JSON.stringify(q.options)||row.explanation!==q.explanation||
           row.objective!==q.objective||JSON.stringify(row.optionExplanations)!==JSON.stringify(q.optionExplanations))
          throw Error('IP teacher '+q.id);
        const data=new TextEncoder().encode(JSON.stringify(ordered(q)));
        const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),
          b=>b.toString(16).padStart(2,'0')).join('');
        if(row.hash!==hash||!pins.some(p=>p.id===q.id&&p.hash===hash))throw Error('IP identity '+q.id);
      }
      return extra.map(q=>q.id);
    }''')
    assert len(set(ip)) == 27 and set(ip).issubset(observed['snapshots'])
    assert quotas['Idea principal'] == dict(estudio=50,simulacro=9)
    assert quotas['Vocabulario en contexto'] == dict(estudio=50,simulacro=6)
    vc = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Vocabulario en contexto']
    assert len(vc)==168 and all(r['id'] in observed['snapshots'] for r in vc)
    print('VC_PAGES_H 168 IDs 672 paths per surface',receipt['vc'])
    assert quotas['Inferencias'] == dict(estudio=50,simulacro=9)
    inf = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Inferencias']
    assert len(inf)==177 and all(r['id'] in observed['snapshots'] for r in inf)
    print('IN_PAGES_H 177 IDs 708 paths per surface',receipt['in'])
    assert quotas['Lectura crítica'] == dict(estudio=50, simulacro=9)
    lc = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Lectura crítica']
    assert len(lc)==177 and len(set(r['id'] for r in lc))==177 and all(r['id'] in observed['snapshots'] for r in lc)
    print('LC_PAGES_H 177 IDs 708 paths per surface',receipt['lc'])
    assert quotas['Genética'] == dict(estudio=50, simulacro=6)
    ge = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Genética']
    assert len(ge)==168 and len(set(r['id'] for r in ge))==168 and all(r['id'] in observed['snapshots'] for r in ge)
    print('GE_PAGES_H 168 IDs 672 paths per surface',receipt['ge'])
    assert quotas['Independencia'] == dict(estudio=50, simulacro=4)
    ih = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Independencia']
    assert len(ih)==162 and len(set(r['id'] for r in ih))==162 and all(r['id'] in observed['snapshots'] for r in ih)
    print('IH_PAGES_H 162 IDs 648 paths per surface',receipt['ih'])
    assert quotas['Conectores'] == dict(estudio=50, simulacro=6)
    cn = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Conectores']
    assert len(cn)==168 and len(set(r['id'] for r in cn))==168 and all(r['id'] in observed['snapshots'] for r in cn)
    print('CN_PAGES_H 168 IDs 672 paths per surface',receipt['cn'])
    assert quotas['Corrección'] == dict(estudio=50, simulacro=9)
    co = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Corrección']
    assert len(co)==177 and len(set(r['id'] for r in co))==177 and all(r['id'] in observed['snapshots'] for r in co)
    print('CO_PAGES_H 177 IDs 708 paths per surface',receipt['co'])
    assert quotas['Biomoléculas'] == dict(estudio=50, simulacro=6)
    bm = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Biomoléculas']
    assert len(bm)==168 and len(set(r['id'] for r in bm))==168 and all(r['id'] in observed['snapshots'] for r in bm)
    print('BM_PAGES_H 168 IDs 672 paths per surface',receipt['bm'])
    assert quotas['Promedios'] == dict(estudio=50, simulacro=4)
    av = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Promedios']
    assert len(av)==162 and len(set(r['id'] for r in av))==162 and all(r['id'] in observed['snapshots'] for r in av)
    print('AV_PAGES_H 162 IDs 648 paths per surface',receipt['av'])
    assert quotas['Probabilidad'] == dict(estudio=50, simulacro=5)
    pb = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Probabilidad']
    assert len(pb)==165 and len(set(r['id'] for r in pb))==165 and all(r['id'] in observed['snapshots'] for r in pb)
    print('PB_PAGES_H 165 IDs 660 paths per surface',receipt['pb'])
    assert quotas['Dispersión de datos'] == dict(estudio=50, simulacro=8)
    dd = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Dispersión de datos']
    assert len(dd)==174 and len(set(r['id'] for r in dd))==174 and all(r['id'] in observed['snapshots'] for r in dd)
    print('DD_PAGES_H 174 IDs 696 paths per surface',receipt['dd'])
    assert quotas['Tablas y gráficas'] == dict(estudio=50, simulacro=7)
    tg = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Tablas y gráficas']
    assert len(tg)==171 and len(set(r['id'] for r in tg))==171 and all(r['id'] in observed['snapshots'] for r in tg)
    print('TG_PAGES_H 171 IDs 684 paths per surface',receipt['tg'])
    assert quotas['Potencias'] == dict(estudio=50, simulacro=5)
    pt = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Potencias']
    assert len(pt)==165 and len(set(r['id'] for r in pt))==165 and all(r['id'] in observed['snapshots'] for r in pt)
    print('PT_PAGES_H 165 IDs 660 paths per surface',receipt['pt'])
    assert quotas['MCD y MCM'] == dict(estudio=50, simulacro=5)
    mc = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='MCD y MCM']
    assert len(mc)==165 and len(set(r['id'] for r in mc))==165 and all(r['id'] in observed['snapshots'] for r in mc)
    print('MC_PAGES_H 165 IDs 660 paths per surface',receipt['mc'])
    assert quotas['Organización textual'] == dict(estudio=50, simulacro=9)
    ot = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Organización textual']
    assert len(ot)==177 and len(set(r['id'] for r in ot))==177 and all(r['id'] in observed['snapshots'] for r in ot)
    print('OT_PAGES_H 177 IDs 708 paths per surface',receipt['ot'])
    assert quotas['Elisión y adición'] == dict(estudio=50, simulacro=6)
    ea = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Elisión y adición']
    assert len(ea)==168 and len(set(r['id'] for r in ea))==168 and all(r['id'] in observed['snapshots'] for r in ea)
    print('EA_PAGES_H 168 IDs 672 paths per surface',receipt['ea'])
    assert quotas['Generalización e integración'] == dict(estudio=50, simulacro=9)
    gi = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Generalización e integración']
    assert len(gi)==177 and len(set(r['id'] for r in gi))==177 and all(r['id'] in observed['snapshots'] for r in gi)
    print('GI_PAGES_H 177 IDs 708 paths per surface',receipt['gi'])
    assert quotas['Lenguaje figurado'] == dict(estudio=50, simulacro=6)
    lf = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Lenguaje figurado']
    assert len(lf)==168 and len(set(r['id'] for r in lf))==168 and all(r['id'] in observed['snapshots'] for r in lf)
    print('LF_PAGES_H 168 IDs 672 paths per surface',receipt['lf'])
    assert quotas['Lectura comparada'] == dict(estudio=50, simulacro=9)
    cm = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Lectura comparada']
    assert len(cm)==177 and len(set(r['id'] for r in cm))==177 and all(r['id'] in observed['snapshots'] for r in cm)
    print('CM_PAGES_H 177 IDs 708 paths per surface',receipt['cm'])
    assert quotas['Análisis de textos'] == dict(estudio=50, simulacro=9)
    ax = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Análisis de textos']
    assert len(ax)==177 and len(set(r['id'] for r in ax))==177 and all(r['id'] in observed['snapshots'] for r in ax)
    print('AX_PAGES_H 177 IDs 708 paths per surface',receipt['ax'])
    assert quotas['Categorías gramaticales'] == dict(estudio=50, simulacro=6)
    cg = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Categorías gramaticales']
    assert len(cg)==168 and len(set(r['id'] for r in cg))==168 and all(r['id'] in observed['snapshots'] for r in cg)
    print('CG_PAGES_H 168 IDs 672 paths per surface',receipt['cg'])
    assert quotas['Sinónimos y antónimos'] == dict(estudio=50, simulacro=4)
    sy = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Sinónimos y antónimos']
    assert len(sy)==162 and len(set(r['id'] for r in sy))==162 and all(r['id'] in observed['snapshots'] for r in sy)
    print('SY_PAGES_H 162 IDs 648 paths per surface',receipt['sy'])
    assert quotas['Cohesión y coherencia'] == dict(estudio=50, simulacro=9)
    ch = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Cohesión y coherencia']
    assert len(ch)==177 and len(set(r['id'] for r in ch))==177 and all(r['id'] in observed['snapshots'] for r in ch)
    print('CH_PAGES_H 177 IDs 708 paths per surface',receipt['ch'])
    assert quotas['Morfosintaxis'] == dict(estudio=50, simulacro=9)
    mf = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Morfosintaxis']
    assert len(mf)==177 and len(set(r['id'] for r in mf))==177 and all(r['id'] in observed['snapshots'] for r in mf)
    print('MF_PAGES_H 177 IDs 708 paths per surface',receipt['mf'])
    assert quotas['Homonimia y polisemia'] == dict(estudio=50, simulacro=6)
    hp = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Homonimia y polisemia']
    assert len(hp)==168 and len(set(r['id'] for r in hp))==168 and all(r['id'] in observed['snapshots'] for r in hp)
    print('HP_PAGES_H 168 IDs 672 paths per surface',receipt['hp'])
    assert quotas['Hiperonimia'] == dict(estudio=50, simulacro=4)
    hy = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Hiperonimia']
    assert len(hy)==162 and len(set(r['id'] for r in hy))==162 and all(r['id'] in observed['snapshots'] for r in hy)
    print('HY_PAGES_H 162 IDs 648 paths per surface',receipt['hy'])
    assert quotas['Adecuación y referente'] == dict(estudio=50, simulacro=6)
    ar = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Adecuación y referente']
    assert len(ar)==168 and len(set(r['id'] for r in ar))==168 and all(r['id'] in observed['snapshots'] for r in ar)
    print('AR_PAGES_H 168 IDs 672 paths per surface',receipt['ar'])
    cohort = total - 3*sum(quotas[q]['estudio'] for q in ('Fracciones','Porcentajes','Idea principal'))
    print('IP_PAGES_VERIFIED 150 study + 27 reserved, all hashes verified')
    assert observed['paths'] == 4*cohort and len(observed['snapshots']) == cohort
    assert all(observed['snapshots'][key] == value for key, value in expected.items())
    print(f'ADM92_FINAL_PAGES {cohort} IDs, {4*cohort} paths, 41 exact replacements, 200%')
    measured.close()
    pr07_paths = audit_pr07_successors(browser, base)
    assert pr07_paths == 12
    cell_study_paths = audit_cell_study(page, base)
    page.goto(base + 'src/revision-docente.html')
    assert all(method == 'GET' and url.startswith(base) for method, url in requests if not url.startswith('blob:')), 'Unexpected network request'
    # Fail closed if CDN or release marker ever points to a different revision.
    page.route('**/revision-docente.txt', lambda route: route.fulfill(status=200, body='0'*40))
    page.reload()
    expect(page.locator('#status')).to_contain_text('La revisión publicada no coincide')
    expect(page.locator('#start')).to_be_disabled()
    assert not errors, errors
    browser.close()
print(f'ADM_TEACHER_BROWSER: {total} unique IDs, {3*sum(len(r) for r in quotas.values())} strata, direct public review, observations, delayed simulator feedback and {cell_study_paths} separate Cell Study paths; no semantic PASS')
