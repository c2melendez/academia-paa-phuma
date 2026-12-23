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
    expect(page.locator('#status')).to_contain_text('840 reactivos disponibles', timeout=20000)
    expect(page.locator('#start')).to_be_enabled()
    expect(page.locator('input[type=file]')).to_have_count(0)
    expect(page.locator('#review-mode')).to_have_value('individual')
    page.locator('#review-mode').select_option('individual')
    all_ids = set()
    for scope in ['Operaciones', 'Célula', 'Proporciones', 'Fracciones', 'Porcentajes']:
        page.locator('#scope').select_option(scope)
        if scope == 'Porcentajes':
            expect(page.locator('#role option[value=simulacro]')).to_have_js_property("disabled", True)
            expect(page.locator('#role')).to_have_value('estudio')
        for role in (['estudio'] if scope == 'Porcentajes' else ['estudio', 'simulacro']):
            page.locator('#role').select_option(role)
            for level in ['basico', 'intermedio', 'avanzado']:
                page.locator('#level').select_option(level)
                page.locator('#start').click()
                count = 50 if role == 'estudio' else 8 if scope in ('Operaciones', 'Proporciones', 'Fracciones') else 6
                selector = page.locator('#item-id')
                expect(selector.locator('option')).to_have_count(count)
                ids = selector.locator('option').evaluate_all('(options) => options.map(x => x.value)')
                assert len(set(ids)) == count and not all_ids.intersection(ids)
                all_ids.update(ids)
                # H/E per-ID in the actual review artifact: reuse the existing browser,
                # render all candidate choices, compare exact feedback and disabled state.
                # This is a review surface, not the certified student Study selector.
                if scope in ('Fracciones', 'Porcentajes') or (scope == 'Proporciones' and role == 'simulacro'):
                    result = page.evaluate("""async ids => {
                      const b=await fetch('../revision-docente-publica.json').then(r=>r.json());
                      const rows=new Map(b.rows.map(q=>[q.id,q]));
                      const select=document.getElementById('item-id'), retry=document.getElementById('retry');
                      let paths=0;
                      for(const id of ids){
                        const q=rows.get(id); if(!q || (q.role==='estudio' ? !q.candidate_only : q.candidate_only)) throw Error('candidate state '+id);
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
    assert len(all_ids) == 840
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
    # Arithmetic Study successors are teacher-review candidates until Proporciones E1 is current.
    selected = page.evaluate("""async () => {
      const marker=await fetch('../adm92.json',{cache:'no-store'}).then(r=>r.json());
      const {FRACTIONS_STUDY: fractions}=await import('../data/fractionsStudyPublished.js');
      const {PERCENTAGES_STUDY: percentages}=await import('../data/percentagesStudyPublished.js');
      const {BANK}=await import('../data/questionBank.js');
      const {EXCLUSIVE_BANK}=await import('../data/contractualPublished.js');
      const bundle=await fetch('../revision-docente-publica.json',{cache:'no-store'}).then(r=>r.json());
      const active=new Set([...BANK,...EXCLUSIVE_BANK].map(q=>q.id));
      const candidateIds=[...fractions,...percentages].map(q=>q.id);
      const bundleIds=new Set(bundle.rows.map(q=>q.id));
      const heldStatuses=['HELD_REVALIDATION_PENDING','HELD_CANDIDATE_REVIEW','BLOCKED_CANDIDATE_EVIDENCE'];
      if(heldStatuses.includes(marker.study_successors_status)){
        if(marker.study_successors_status==='HELD_REVALIDATION_PENDING'&&marker.revalidation_pending!==3) throw Error('Proporciones E1 hold drift');
        if(marker.study_successors_status!=='HELD_REVALIDATION_PENDING'&&
          (marker.revalidation_pending!==0||marker.candidate_review_pending!==300||marker.candidate_new_pass!==0)) throw Error('candidate approval hold drift');
        if(fractions.length!==150||percentages.length!==150) throw Error('held candidate cohort');
        if(candidateIds.some(id=>active.has(id))) throw Error('held successor exposed in student bank');
        if(candidateIds.some(id=>!bundleIds.has(id))) throw Error('held successor missing from teacher review');
        return {held:true,status:marker.study_successors_status,revalidation_pending:marker.revalidation_pending,
          candidate_review_pending:marker.candidate_review_pending,fractions:fractions.length,percentages:percentages.length,candidate_ids:candidateIds};
      }
      if(marker.study_successors_status!=='PUBLISHED') throw Error('unknown Study successor state');
      const {nextStudy,fractionStudyAvailability}=await import('../data/questionBank.js');
      const excluded=new Set([...BANK,...EXCLUSIVE_BANK].map(q=>q.id));
      const result=[];
      for (const level of ['basico','intermedio','avanzado']){
        const scope={area:'matematicas',topic:'Aritmética',subtopic:'Fracciones',level},history=[];
        for(let i=0;i<50;i++){
          if(fractionStudyAvailability(scope,history).length!==50-i) throw Error('availability');
          const {question:q}=nextStudy({...scope,history});
          if(!fractions.includes(q)||q.level!==level||excluded.has(q.id)||history.includes(q.id)) throw Error('selection');
          history.push(q.id);
        }
        if(!nextStudy({...scope,history}).exhausted) throw Error('history');
        result.push(...history);
      }
      return {held:false,selected:result,candidate_ids:candidateIds};
    }""")
    if selected.get('held'):
        candidate_ids = selected['candidate_ids']
        assert selected['fractions'] == selected['percentages'] == 150
        assert len(candidate_ids) == len(set(candidate_ids)) == 300
        assert set(candidate_ids) <= all_ids
        print(f"ADM_STUDY_SUCCESSORS_HELD 150 Fracciones + 150 Porcentajes; status={selected['status']}; Proporciones revalidation pending={selected['revalidation_pending']}; candidate review pending={selected['candidate_review_pending']}")
    else:
        chosen = selected['selected']
        assert len(chosen) == len(set(chosen)) == 150 and set(chosen) <= all_ids
        print('R208_PAGES_SELECTOR', len(chosen))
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
    assert observed['paths'] == 2160 and len(observed['snapshots']) == 540
    assert all(observed['snapshots'][key] == value for key, value in expected.items())
    print('ADM92_FINAL_PAGES 540 IDs, 2160 paths, 41 exact replacements, 200%')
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
print(f'ADM_TEACHER_BROWSER: 840 unique IDs, 27 strata, direct public review, observations, delayed simulator feedback and {cell_study_paths} separate Cell Study paths; no semantic PASS')
