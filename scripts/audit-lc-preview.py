"""Exercise the existing teacher interface with a local, non-admitting projection."""
from pathlib import Path
import json, subprocess, sys
from playwright.sync_api import sync_playwright

root = Path(sys.argv[1]).resolve()
source = Path('src/revision-docente.js')
code = """import {previewLC} from './qa/certification/lc-preview.mjs';
import fs from 'node:fs';
process.stdout.write(JSON.stringify(previewLC(JSON.parse(fs.readFileSync(process.argv[1])))));"""
bundle = subprocess.check_output(['node','--input-type=module','-e',code,str(root/'revision-docente-publica.json')])
def serve(route):
    name = route.request.url.split('local.test/')[-1].split('?')[0]
    if name == 'revision-docente-publica.json':
        route.fulfill(body=bundle,content_type='application/json')
    elif name == 'src/revision-docente.js':
        route.fulfill(path=source)
    elif (root/name).resolve().is_relative_to(root) and (root/name).is_file():
        route.fulfill(path=root/name)
    else:
        route.abort()
with sync_playwright() as p:
    browser=p.chromium.launch(**({'executable_path':sys.argv[2]} if len(sys.argv)>2 else {}))
    page=browser.new_page()
    page.route('**/*',serve)
    for width in [1365,390]:
        page.set_viewport_size({'width':width,'height':850})
        page.goto('https://local.test/src/revision-docente.html')
        page.wait_for_selector('#start:enabled',timeout=8000)
        result=page.evaluate("""async ()=>{
        const el=id=>document.getElementById(id);
        const select=(id,value)=>{el(id).value=value;el(id).dispatchEvent(new Event('change'))};
        const rows=(await (await fetch('../revision-docente-publica.json')).json()).rows.filter(x=>x.subtopic==='Lectura crítica');
        select('scope','Lectura crítica');
        let paths=0,deferred=0;
        for(const level of ['basico','intermedio','avanzado'])for(const role of ['estudio','simulacro']){
          select('role',role);select('level',level);select('review-mode','individual');el('start').click();
          const bank=rows.filter(q=>q.role===role&&q.level===level);
          for(const q of bank){
            select('item-id',q.id);
            for(let i=0;i<4;i++){
              el('retry').click();
              const buttons=[...el('answers').children];
              if(buttons.length!==4||buttons.some((b,j)=>!b.textContent.endsWith(q.options[j])))throw Error(q.id);
              buttons[i].click();
              if(el('feedback').textContent!==(i===q.correct?'Correcto. ':'Incorrecto. ')+q.optionExplanations[i]||buttons.some(b=>!b.disabled)||document.documentElement.scrollWidth>innerWidth+2)throw Error('feedback '+q.id);
              paths++;
            }
          }
          if(role==='simulacro'){
            select('review-mode','session');el('start').click();
            for(const q of bank){
              el('answers').children[0].click();
              if(el('feedback').textContent!=='Respuesta registrada. La solución se muestra al finalizar.')throw Error(q.id);
              deferred++;el('next').click();
            }
          }
        }
        return [paths,deferred];
        }""")
        print(width,result,flush=True)
        assert result==[708,27]
    browser.close()
