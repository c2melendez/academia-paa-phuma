import {notation,typeset} from './notation.mjs';

// Called only after the native interaction has decided what can be shown.
export function present(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!node.parentElement.closest('svg, math, textarea, input, select, pre, code, script, style, [data-adm92]')) nodes.push(node);
  }
  for (const node of nodes) {
    const parts = notation(node.data);
    if (!parts.some(p=>p.math)) continue;
    node.replaceWith(...parts.map(({raw,math})=>{
      if (!math) return document.createTextNode(raw);
      const span = document.createElement('span');
      span.dataset.adm92 = '';
      span.textContent = raw;
      typeset(span,math);
      return span;
    }));
  }
}
