/** SVG renderer for original data-driven educational diagrams. No external assets. */
const esc=x=>String(x??'').replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
const txt=(x,y,value,extra='')=>`<text x="${x}" y="${y}" ${extra}>${esc(value)}</text>`;
const line=(x1,y1,x2,y2,extra='')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${extra}/>`;
const colors=['#247fa7','#e5a34c','#3eaa87','#9c6fc3'];
function axes(max,unit=''){const high=Math.ceil(max/5)*5||5;let out=line(68,225,486,225,'stroke="#3d4b60" stroke-width="2"')+line(68,225,68,36,'stroke="#3d4b60" stroke-width="2"');for(let i=0;i<=4;i++){let y=225-180*i/4;out+=line(68,y,486,y,'stroke="#dbe3ee" stroke-width="1" stroke-dasharray="3 3"')+txt(60,y+4,Math.round(high*i/4),'text-anchor="end" class="plot-tick"')}return {out,high};}
function bar(v){const max=Math.max(...v.values,1),{out,high}=axes(max);let s=out;v.values.forEach((n,i)=>{const x=94+i*100,y=225-n/high*180;s+=`<rect x="${x}" y="${y}" width="53" height="${225-y}" rx="3" fill="${colors[i%4]}"/>`+txt(x+26,y-8,n,'class="plot-value" text-anchor="middle"')+txt(x+26,245,v.labels[i],'class="plot-tick" text-anchor="middle"')});return s+txt(68,20,v.unit||'','class="plot-tick"');}
function chartLine(v){const {out,high}=axes(Math.max(...v.values));const pts=v.values.map((n,i)=>[100+i*116,225-n/high*180]);let s=out+`<polyline fill="none" stroke="#247fa7" stroke-width="3" points="${pts.map(p=>p.join(',')).join(' ')}"/>`;pts.forEach(([x,y],i)=>{s+=`<circle cx="${x}" cy="${y}" r="5" fill="#247fa7"/>`+txt(x,y-13,v.values[i],'class="plot-value" text-anchor="middle"')+txt(x,246,v.labels[i],'class="plot-tick" text-anchor="middle"')});return s+txt(68,20,v.unit||'','class="plot-tick"');}
function pie(v){const total=v.values.reduce((a,b)=>a+b,0);let start=-Math.PI/2,s='';v.values.forEach((n,i)=>{let end=start+2*Math.PI*n/total; if(n>0){let a=[260+88*Math.cos(start),140+88*Math.sin(start)],b=[260+88*Math.cos(end),140+88*Math.sin(end)];s+=`<path d="M260 140 L${a[0].toFixed(2)} ${a[1].toFixed(2)} A88 88 0 ${end-start>Math.PI?1:0} 1 ${b[0].toFixed(2)} ${b[1].toFixed(2)} Z" fill="${colors[i%4]}" stroke="white" stroke-width="2"/>`;let mid=(start+end)/2;s+=txt((260+55*Math.cos(mid)).toFixed(1),(144+55*Math.sin(mid)).toFixed(1),`${Math.round(n/total*100)}%`,'text-anchor="middle" class="plot-pie-label"')}start=end;});v.labels.forEach((lbl,i)=>{let y=225+i*15;s+=`<rect x="${65+i*108}" y="${y}" width="10" height="10" fill="${colors[i%4]}"/>`+txt(79+i*108,y+9,lbl,'class="plot-tick"')});return s;}
function triangle(v){return `<path d="M124 216 L408 216 L124 48 Z" fill="#d8effa" stroke="#17658a" stroke-width="3"/>`+`<path d="M124 196 H144 V216" fill="none" stroke="#17658a" stroke-width="2"/>`+txt(266,242,`${v.b} ${v.unit||''}`,'text-anchor="middle" class="plot-label"')+txt(101,135,`${v.a} ${v.unit||''}`,'text-anchor="end" class="plot-label"')+txt(288,115,'x','class="plot-label"')+txt(139,210,'90°','class="plot-tick"');}
function parallels(v){let angle=v.angle*Math.PI/180,shift=85/Math.tan(angle);const x=210;return line(65,90,465,90,'stroke="#17658a" stroke-width="3"')+line(65,175,465,175,'stroke="#17658a" stroke-width="3"')+line(x-75/Math.tan(angle),15,x+155/Math.tan(angle),245,'stroke="#d47a38" stroke-width="3"')+txt(468,88,'L₁','class="plot-label"')+txt(468,174,'L₂','class="plot-label"')+txt(x+28,114,`${v.angle}°`,'class="plot-label"')+txt(x+shift+27,198,'x','class="plot-label"')+txt(85,258,'L₁ ∥ L₂','class="plot-tick"');}
function pictogram(v){let s='';v.values.forEach((n,i)=>{const y=55+i*47;s+=txt(24,y+11,v.labels[i],'class="plot-label"');for(let k=0;k<n;k++)s+=`<rect x="${118+k*25}" y="${y-4}" width="18" height="18" rx="3" fill="#247fa7"/>`;});return s+txt(26,261,`Cada ■ representa ${v.scale} ${v.unit||''}`,'class="plot-tick"');}
function scatter(v){const maxX=Math.max(...v.points.map(p=>p[0]),1),maxY=Math.max(...v.points.map(p=>p[1]),1), sx=x=>90+x/maxX*360,sy=y=>220-y/maxY*170;let s=line(74,220,475,220,'stroke="#536477" stroke-width="2"')+line(90,233,90,34,'stroke="#536477" stroke-width="2"')+txt(477,238,'x','class="plot-tick"')+txt(74,30,'y','class="plot-tick"');v.points.forEach(([x,y])=>{s+=line(sx(x),220,sx(x),sy(y),'stroke="#dae2ec" stroke-dasharray="3 3"')+`<circle cx="${sx(x)}" cy="${sy(y)}" r="6" fill="#247fa7"/>`+txt(sx(x),240,x,'class="plot-tick" text-anchor="middle"')+txt(sx(x)+7,sy(y)-7,y,'class="plot-value"')});return s;}
function velocity(v){const {out,high}=axes(v.speed+2,'Velocidad (m/s)');let x=68+300,s=out+`<rect x="68" y="${225-v.speed/high*180}" width="300" height="${v.speed/high*180}" fill="#b9e2eb" stroke="#247fa7" stroke-width="3"/>`+txt(372,245,`${v.duration} s`,'class="plot-label"')+txt(82,40,`${v.speed} m/s`,'class="plot-value"')+txt(70,265,'Tiempo (s)','class="plot-tick"');return s;}
export function renderVisual(visual) {
  if (!visual) return '';
  const renderers = {bar, pictogram, triangle, parallels, line: chartLine, pie, scatter, velocity};
  const content = renderers[visual.type]?.(visual);
  if (!content) return '';

  const titles = {
    triangle: 'Triángulo rectángulo',
    parallels: 'Rectas paralelas y transversal',
    velocity: 'Gráfica velocidad-tiempo',
  };
  const title = visual.title || titles[visual.type] || 'Figura';
  const descriptions = {
    triangle: () => `Catetos ${visual.a} y ${visual.b}`,
    parallels: () => `Ángulo marcado ${visual.angle} grados`,
    velocity: () => `Velocidad ${visual.speed} metros por segundo durante ${visual.duration} segundos`,
  };

  let description;
  if (visual.type === 'pictogram') {
    const counts = visual.labels.map((label, index) => {
      const count = visual.values[index];
      return `${label}: ${count} ${count === 1 ? 'símbolo' : 'símbolos'}`;
    });
    const legend = `Cada símbolo representa ${visual.scale} ${visual.unit || ''}`.trim();
    description = `${legend}. ${counts.join(', ')}`;
  } else if (visual.labels) {
    description = visual.labels.map((label, index) => `${label}: ${visual.values[index]}`).join(', ');
  } else {
    description = descriptions[visual.type]?.() || 'Puntos en el plano cartesiano';
  }
  const name = esc(`${title}. ${description}`);
  return `<figure class="question-figure"><figcaption>${esc(title)} · Ilustración original para práctica</figcaption><svg viewBox="0 0 520 285" role="img" aria-label="${name}" xmlns="http://www.w3.org/2000/svg"><g class="plot">${content}</g></svg></figure>`;
}
