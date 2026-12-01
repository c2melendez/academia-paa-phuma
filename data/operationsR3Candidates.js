// P1 isolated candidates; never import into BANK before bilateral G review,
// individual A–H adjudication and exam-capacity regression. Original stimuli.
const rows=[
 ["op03-distribution-negative","OP-03","intermedio","distribuir factor negativo","¿Qué expresión es equivalente a −6 × (11 − 4) sin resolver el paréntesis?",
 ["−66 + 24","−66 − 24","66 − 24","−6 + 77"],0,
 ["El factor −6 multiplica ambos términos: −66 + 24.","El segundo término es positivo porque (−6) × (−4) = 24.","El primer producto es negativo: (−6) × 11 = −66.","No se puede sumar el factor a los términos: debe multiplicar ambos."],6],
 ["op03-cancellation-condition","OP-03","avanzado","identificar cancelación no válida","Al simplificar 14 × 9 − 14 × 8 + 5 × 8, ¿qué expresión conserva exactamente el valor?",
 ["5 × 8","14 + 5 × 8","14 × 9 + 5","14 − 5 × 8"],1,
 ["Los dos primeros productos no son iguales: su diferencia es 14.","14 × (9 − 8) = 14; queda 14 + 5 × 8.","14 × 9 + 5 = 131 elimina el producto −14 × 8 y sustituye 5 × 8 por 5; ambas operaciones cambian el valor.","14 − 5 × 8 = −26 invierte el signo del último producto, que debe sumarse."],6],
 ["op03-factor-reconstruction","OP-03","intermedio","inferir equivalencia por factor común","Si 23 × 16 + 23 × 9 = 23 × k, ¿cuál es el valor de k?",
 ["144","7","25","23"],2,
 ["144 es 16 × 9, pero los productos se suman, no se multiplican.","7 es 16 − 9; el signo entre los productos es suma.","23 × (16 + 9) = 23 × k; como 23 no es cero, k = 25.","23 es el factor común que se cancela; k es la suma 16 + 9."],6],
 ["op04-root-fraction","OP-04","intermedio","combinar raíz racional y resta fraccionaria","¿Cuál es el valor exacto de √(49/64) − 3/4 + 1/16?",
 ["−3/16","5/64","1/8","3/16"],3,
 ["−3/16 invierte el signo del resultado; 14 − 12 + 1 = 3.","5/64 resulta de usar 49/64 sin extraer su raíz: 49/64 − 48/64 + 4/64.","1/8 resulta de omitir el último sumando: 7/8 − 3/4 = 1/8.","La raíz principal es 7/8; 14/16 − 12/16 + 1/16 = 3/16."],57],
 ["op04-negative-radical","OP-04","basico","distinguir raíz de opuesto y dominio","En los números reales, ¿cuál de estas expresiones no está definida?",
 ["√(−36)","−√36","√0","√(36/9)"],0,
 ["Ningún número real al cuadrado da −36.","El signo menos está fuera de la raíz: −√36 = −6.","Cero tiene raíz cuadrada real, igual a cero.","36/9 = 4; su raíz principal es 2."],57],
 ["op04-order-rational","OP-04","avanzado","dividir racionales y aplicar signo exterior","¿Cuánto vale 1/3 − (−5/6 ÷ 5/2) × √16?",
 ["−1","5/3","2/3","−5/3"],1,
 ["−1 resulta de tratar el cociente negativo como positivo: 1/3 − 4/3.","−5/6 × 2/5 = −1/3; al multiplicar por 4 queda −4/3; 1/3 − (−4/3) = 5/3.","2/3 omite multiplicar el cociente por la raíz 4.","−5/3 invierte el signo de la diferencia, que suma dos cantidades positivas."],60],
 ["op04-power-exterior-sign","OP-04","intermedio","distinguir signo exterior y potencia","¿Cuánto vale (−3)^2 − [−(3^2)]?",
 ["0","−18","15","18"],3,
 ["0 trata ambas expresiones como si fueran la misma; el signo exterior cambia el segundo término.","−18 invierte el orden de la resta: 9 − (−9) suma, no resta.","15 resulta de calcular correctamente el primer cuadrado (9), pero sustituir el segundo 3² por 3×2=6: 9−(−6)=15.","(−3)^2 = 9 y −(3^2) = −9; por tanto 9 − (−9) = 18."],60],
 ["op04-fraction-power-sign","OP-04","intermedio","aplicar signo exterior a potencias fraccionarias","¿Cuál es el valor de −(2/3)^2 + (−2/3)^2?",
 ["0","−4/9","4/9","−8/9"],0,
 ["La potencia de base negativa con exponente par es positiva: (−2/3)^2 = 4/9. El signo exterior de −(2/3)^2 da −4/9; ambos sumandos son opuestos y se cancelan.","−4/9 omite el segundo término, que vale 4/9.","4/9 omite el primer término, que vale −4/9.","−8/9 conserva indebidamente el signo negativo de la base al elevarla al cuadrado; el producto de dos negativos es positivo."],60],
 ["op04-exponent-scope-statement","OP-04","basico","reconocer alcance del exponente y signo exterior","¿Cuál afirmación sobre signos y potencias es correcta?",
 ["−2^4 = 16.","(−2)^4 = −16.","−(2^4) = −16.","−(−2)^3 = −8."],2,
 ["Sin paréntesis, la potencia se calcula primero: −2^4 = −(2^4) = −16.","El exponente par hace positivo el resultado: (−2)^4 = 16.","La potencia es 2^4 = 16 y el signo exterior produce −16.","(−2)^3 = −8; el signo exterior cambia ese resultado a 8."],60]
];
export const operationsR3Candidates=rows.map(([slug,objective,level,decision,prompt,options,correct,feedback,page])=>({
 id:"adm-mat-arit-01-r3-"+slug,area:"matematicas",topic:"Aritmética",subtopic:"Operaciones",objective,level,decision,prompt,options,correct,
 explanation:feedback[correct],wrongExplanation:feedback[correct],
 optionExplanations:Object.fromEntries(feedback.map((s,i)=>[i,i===correct?s:s+" "+feedback[correct]])),
 source:"Original; Guía PRE-U UNAH 2026, p. impresa "+page+"; ancla cualitativa.",
 anchorPrintedPage:page,familyId:slug,bankVersion:3,reviewStatus:"REVIEW",candidateOnly:true,
 reasoningDepth:level==="avanzado"?"multi-step":level==="basico"?"recognition":"applied"
}));
