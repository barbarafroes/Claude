// quando ela digita, clica e mexe na cadeira. A animação e os sons leem daqui, por isso ficam sincronizados.
import PADRAO from './eventos.json';
export function eventos(sit) {
  if (sit.eventos) return { teclas: [], cliques: [], cadeira: [], ...sit.eventos };
  const D = sit.duracao || 12; if (D === 12 && !sit.olhar) return PADRAO;
  const olhar = sit.olhar || [[5.2, 7]], livre = t => !olhar.some(([a, b]) => t > a - .5 && t < b + .5); let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647, teclas = [], cliques = [];
  for (let t = .25; t < D - .5;) { if (livre(t)) { const k = Math.floor(r() * 4); if (!teclas.length || teclas[teclas.length - 1][1] !== k) teclas.push([+t.toFixed(2), k, r() > .9 ? 1 : 0]); if (r() > .94) { cliques.push(+(t + .45).toFixed(2)); t += .9; } } t += .11 + r() * .13; }
  return { teclas, cliques, cadeira: olhar.flat() };
}
