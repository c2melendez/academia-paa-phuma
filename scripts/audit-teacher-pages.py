"""Exercise the actual published static artifact without credentials."""
import json
import os
import re
from playwright.sync_api import sync_playwright, expect

base = 'http://127.0.0.1:8766/'
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(accept_downloads=True)
    errors, requests = [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('request', lambda request: requests.append((request.method, request.url)))
    page.goto(base + 'src/revision-docente.html')
    expect(page.locator('#status')).to_contain_text('492 reactivos disponibles', timeout=20000)
    expect(page.locator('#start')).to_be_enabled()
    expect(page.locator('input[type=file]')).to_have_count(0)
    expect(page.locator('#review-mode')).to_have_value('individual')
    page.locator('#review-mode').select_option('individual')
    all_ids = set()
    for scope in ['Operaciones', 'Célula', 'Proporciones']:
        page.locator('#scope').select_option(scope)
        if scope == 'Proporciones':
            expect(page.locator('#role option[value=simulacro]')).to_be_disabled()
            expect(page.locator('#role')).to_have_value('estudio')
        for role in (['estudio'] if scope == 'Proporciones' else ['estudio', 'simulacro']):
            page.locator('#role').select_option(role)
            for level in ['basico', 'intermedio', 'avanzado']:
                page.locator('#level').select_option(level)
                page.locator('#start').click()
                count = 50 if role == 'estudio' else 8 if scope == 'Operaciones' else 6
                selector = page.locator('#item-id')
                expect(selector.locator('option')).to_have_count(count)
                ids = selector.locator('option').evaluate_all('(options) => options.map(x => x.value)')
                assert len(set(ids)) == count and not all_ids.intersection(ids)
                all_ids.update(ids)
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
    assert len(all_ids) == 492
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
    assert all(method == 'GET' and url.startswith(base) for method, url in requests if not url.startswith('blob:')), 'Unexpected network request'
    # Fail closed if CDN or release marker ever points to a different revision.
    page.route('**/revision-docente.txt', lambda route: route.fulfill(status=200, body='0'*40))
    page.reload()
    expect(page.locator('#status')).to_contain_text('La revisión publicada no coincide')
    expect(page.locator('#start')).to_be_disabled()
    assert not errors, errors
    browser.close()
print('ADM_TEACHER_BROWSER: 492 unique IDs, 15 strata, direct public review, observations, delayed simulator feedback; no semantic PASS')
