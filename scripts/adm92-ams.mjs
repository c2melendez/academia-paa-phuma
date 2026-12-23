// Pages successor of the pinned M4 grammar. Only closed tokens generate TeX.
// A number in prose (including a bare alternative) needs no decoration.
import temml from '../src/vendor/temml.mjs';

const number = String.raw`\d{1,9}(?:[.,]\d{1,6})?`;
const word = 'operarios × horas|recursos × tiempo|tasa × máquinas × horas|total − aporte conocido|Precio por entrada × \\d+ \\+ cargo fijo|\\(Precio \\+ cargo fijo\\) × \\d+|0 ÷ a = 0|a ≠ 0';
const symbol = String.raw`(?:${number}[xng]?|[xng□]|L +${number}|entrada)`;
const token = String.raw`(?:${symbol}(?![\p{L}\d_])|[()\[\]√²³%]|[+−×÷≥=/]|-|\^\d{1,2})`;
// Only accept ? as the numerator of the second fraction in an equality.
// A capacity suffix is distinct from the currency prefix in "L 25".
const missingNumerator = String.raw`(\d{1,9})/(\d{1,9}) *= *\?/(\d{1,9})`;
const capacitySum = String.raw`\((\d{1,9})/(\d{1,9}) +L *\+ *(\d{1,9})/(\d{1,9}) +L\)`;
const equality = new RegExp('^'+missingNumerator+'$');
const litres = new RegExp('^'+capacitySum+'$');
const atoms = new RegExp(String.raw`(?<![\p{L}\p{N}_/^\\])(?:${missingNumerator}|${capacitySum}|NAD⁺|CO[₂2]|H[₂2]O|O₂|(?:cm|mm|m)[²³]|${word}|a\/\(a\+b\)|b\/a|a\+b|a:b|1:n|\d{1,9}:\d{1,9}|${token}(?: *${token}){0,80})(?![\p{L}\p{N}_/^²³]|[.,]\d)`,'gu');
const ratio = /(?:razón(?: entre dos cantidades es| concentrado:agua)?|escala(?: es)?|plano|reparto)\s*$/iu;

function expression(raw) {
  const eq=equality.exec(raw);
  if (eq) return '\\dfrac{'+eq[1]+'}{'+eq[2]+'}=\\dfrac{?}{'+eq[3]+'}';
  const sumL=litres.exec(raw);
  if (sumL) {
    const volume=(n,d)=>'\\dfrac{'+n+'}{'+d+'}\\,\\mathrm{L}';
    return '('+volume(sumL[1],sumL[2])+'+'+volume(sumL[3],sumL[4])+')';
  }
  if (raw.includes(':')) return raw.replace(':','\\mathbin{:}');
  if (raw === 'a/(a+b)') return '\\dfrac{a}{(a+b)}';
  if (raw === 'b/a') return '\\dfrac{b}{a}';
  if (raw==='0 ÷ a = 0') return '0\\div a=0';
  if (raw==='a ≠ 0') return 'a\\ne 0';
  if (raw==='total − aporte conocido') return '\\text{total}-\\text{aporte conocido}';
  if (raw.startsWith('Precio por entrada ×')) return '\\text{Precio por entrada}\\times '+raw.match(/\d+/)[0]+'+\\text{cargo fijo}';
  if (raw.startsWith('(Precio +')) return '(\\text{Precio}+\\text{cargo fijo})\\times '+raw.match(/\d+/)[0];
  if (raw === 'a+b') return raw;
  if (/^(operarios|recursos|tasa) /.test(raw))
    return raw.split(' × ').map(w=>'\\text{'+w+'}').join(' \\times ');
  if (/^CO[₂2]$/.test(raw)) return '\\mathrm{CO}_{2}';
  if (/^H[₂2]O$/.test(raw)) return '\\mathrm{H}_{2}\\mathrm{O}';
  if (raw === 'NAD⁺') return '\\mathrm{NAD}^{+}';
  if (raw === 'O₂') return '\\mathrm{O}_{2}';
  if (/^(cm|mm|m)[²³]$/.test(raw)) return '\\mathrm{'+raw.slice(0,-1)+'}^{'+(raw.endsWith('²')?'2':'3')+'}';
  if (!/[+−×÷≥=/√²³^%□-]|\d[xng]/.test(raw) || !/[\d□x]/.test(raw)) return;

  // Keep parentheses and brackets as written. Slash binds just its two
  // operands. Never extend a radical across an ungrouped fraction.
  const tokens = raw.match(/L +\d+(?:[.,]\d+)?|\d+(?:[.,]\d+)?[xng]?|entrada|\^\d+|[^ ]/gu);
  let i=0;
  const operators = {'+':'+','−':'-', '-':'-', '×':'\\times ', '÷':'\\div ', '=':'=', '≥':'≥'};
  function primary() {
    const t=tokens[i++];
    if (t==='(' || t==='[') {
      const close=t==='('?')':']';
      const inner=sum();
      if (tokens[i++]!==close) throw Error('group');
      return t+inner+close;
    }
    if (t==='√') {
      const grouped=tokens[i]==='(';
      const arg=primary();
      if (!grouped && tokens[i]==='/') throw Error('scope');
      return '\\sqrt{'+arg+'}';
    }
    if (t==='□') return '\\square ';
    if (t==='entrada') return '\\text{entrada}';
    if (!t || !/^(?:[xng]|(?:L +)?\d+(?:[.,]\d+)?[xng]?)$/.test(t)) throw Error('atom');
    return t.replace(',','{,}').replace(/^L +/,'\\mathrm{L}\\,');
  }
  function factor() {
    let term=primary();
    const exp=tokens[i];
    if (exp && /^[²³^]/.test(exp)) {
      term+='^{'+(exp==='²'?'2':exp==='³'?'3':exp.slice(1))+'}';
      i++;
    }
    if (tokens[i]==='%') { term+='\\,\\%'; i++; }
    return term;
  }
  function sum() {
    let out='';
    if (i===0 && ['=','×','÷'].includes(tokens[i])) out=operators[tokens[i++]];
    do {
      if (['−','-','+'].includes(tokens[i])) out+=operators[tokens[i++]];
      let term=factor();
      if (tokens[i]==='/') { i++; term='\\dfrac{'+term+'}{'+factor()+'}'; }
      out+=term;
      if (tokens[i]==='(' || tokens[i]==='□') continue;
      if (!Object.hasOwn(operators,tokens[i])) break;
      out+=operators[tokens[i++]];
    } while (true);
    return out;
  }
  const result=sum();
  if (i===tokens.length) return result;
}

// Break only before outer operators. A sign stays with its operand and
// all grouped fractions and radicals stay intact. Keep original whitespace.
function lines(raw) {
  if (equality.test(raw) || litres.test(raw)) return [raw];
  if (raw.length<=14 || /[a-zá]{2}/i.test(raw)) return [raw];
  let depth=0, start=0;
  const chunks=[];
  for(let i=0;i<raw.length;i++){
    const c=raw[i];
    if (c==='(' || c==='[') depth++;
    if (c===')' || c===']') depth--;
    if (depth || i===start || !/[=+−×÷]/.test(c)) continue;
    const left=raw.slice(start,i).trimEnd();
    if (!/[0-9□xgn²³%)\]]$/.test(left)) continue;
    if (c!=='=' && left.length<6) continue;
    chunks.push(left);
    if (raw[i-1]===' ') chunks.push(raw.slice(start+left.length,i));
    start=i;
  }
  chunks.push(raw.slice(start));
  return chunks;
}

export function notation(text, render = temml.renderToString) {
  const parts=[];
  let cursor=0;
  for (const {0:raw,index} of text.matchAll(atoms)) {
    const before=text.slice(0,index);
    if (/(?:\d[.,]|√|[\\/])$/.test(before) ||
        (raw.includes('/') && /(?:fecha|día|código)\s*:?\s*$/iu.test(before)) ||
        (raw.includes(':') && !ratio.test(before))) continue;
    try {
      if (!expression(raw)) continue;
      const pieces=lines(raw).map(raw=>{
        const tex=expression(raw);
        if (!tex) return {raw};
        const math=render(tex,{throwOnError:true,trust:false,displayMode:false});
        if (!math.startsWith('<math')) throw Error('render');
        return {raw,math,tex};
      });
      if (cursor<index) parts.push({raw:text.slice(cursor,index)});
      parts.push(...pieces);
      cursor=index+raw.length;
    } catch { /* malformed or unavailable: preserve the entire source */ }
  }
  if (cursor<text.length) parts.push({raw:text.slice(cursor)});
  return parts;
}
