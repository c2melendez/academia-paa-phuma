// Only generated TeX reaches Temml. Neither bank text nor student input is executable.
import temml from './vendor/temml.mjs';

const atoms = /(?<![\p{L}\p{N}_/^])(?:\d{1,8}:\d{1,8}|operarios × horas|\d{1,6}\(x \+ \d{1,6}\) − \d{1,6} = \d{1,6}x \+ \d{1,6}|\d{0,6}x = \d{1,8}|CO[₂2]|H[₂2]O|O₂|cm[²³]|mm[²³]|m[²³]|\d{1,8}\/\d{1,8}|√\(\d{1,8}\/\d{1,8}\)|√\d{1,8}|\d{1,8}(?:\^\d{1,2}|[²³])|\d{1,8}(?:[.,]\d{1,6})?(?:[ ]*[×÷+−][ ]*\d{1,8}(?:[.,]\d{1,6})?){1,5})(?![\p{L}\p{N}_/^²³]|[.,]\d)/gu;

function toTex(raw) {
  if (raw.includes(':')) return raw.replace(':','\\mathbin{:}');
  if (raw === 'operarios × horas') return '\\text{operarios} \\times \\text{horas}';
  if (raw === 'CO₂' || raw === 'CO2') return '\\mathrm{CO}_{2}';
  if (raw === 'H₂O' || raw === 'H2O') return '\\mathrm{H}_{2}\\mathrm{O}';
  if (raw === 'O₂') return '\\mathrm{O}_{2}';
  // Only the explicit parentheses establish that the fraction is inside the root.
  const radical = raw.match(/^√\((\d+)\/(\d+)\)$/);
  if (radical) return '\\sqrt{(\\frac{'+radical[1]+'}{'+radical[2]+'})}';
  if (raw.startsWith('√')) return '\\sqrt{'+raw.slice(1)+'}';
  if (raw.includes('/')) {
    const [n,d] = raw.split('/');
    return '\\frac{'+n+'}{'+d+'}';
  }
  const power = raw.match(/^(\d+|cm|mm|m)(?:\^(\d+)|([²³]))$/);
  if (power) {
    const base = power[1].endsWith('m') ? '\\mathrm{'+power[1]+'}' : power[1];
    return base+'^{'+(power[2] ?? (power[3]==='²'?'2':'3'))+'}';
  }
  return raw.replaceAll('×','\\times ').replaceAll('÷','\\div ').replaceAll('−','-').replaceAll(',','{,}');
}

export function notation(text, render = temml.renderToString) {
  const parts = [];
  let cursor = 0;
  for (const {0:raw,index} of text.matchAll(atoms)) {
    // Never split a decimal or a path into a fraction, or infer the scope of a radical.
    if (/(?:\d[.,]|√|[\\/])$/.test(text.slice(0,index)) ||
        (raw.includes('/') && /(?:fecha|día|código)\s*:?\s*$/iu.test(text.slice(0,index)))) continue;
    // A colon can be a time. Admit only an explicitly named ratio or scale.
    if (raw.includes(':') && !/(?:razón(?: entre dos cantidades es)?|escala)\s*$/iu.test(text.slice(0,index))) continue;
    const tex = toTex(raw);
    let math;
    try {
      math = render(tex, {throwOnError:true,trust:false,displayMode:false});
      if (!math.startsWith('<math')) continue;
    } catch { continue; }
    if (cursor < index) parts.push({raw:text.slice(cursor,index)});
    parts.push({raw,math,tex});
    cursor = index + raw.length;
  }
  if (cursor < text.length) parts.push({raw:text.slice(cursor)});
  return parts;
}

// Keep the source in the light DOM for assistive technology, copy and native
// identity checks. The decorative shadow tree has no interactive descendants.
export function typeset(span, tex) {
  if (!span?.attachShadow || !globalThis.MathMLElement) return;
  const source = document.createElement('span');
  source.style.cssText='position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap';
  source.append(document.createElement('slot'));
  const visual = document.createElement('span');
  visual.setAttribute('aria-hidden','true');
  // Scrollable MathML must never add a Tab stop inside an answer button.
  visual.setAttribute('inert','');
  visual.style.cssText='display:inline-block;max-width:100%;vertical-align:middle;overflow-x:auto;padding-block:0.1em';
  try {
    temml.render(tex,visual,{throwOnError:true,trust:false,displayMode:false});
  } catch {
    span.shadowRoot?.replaceChildren(document.createElement('slot'));
    return;
  }
  const root = span.shadowRoot ?? span.attachShadow({mode:'open'});
  root.replaceChildren(source,visual);
}
