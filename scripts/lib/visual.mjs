// Piezas visuales compartidas por las páginas: líneas de cancha, colores por superficie y la temporada dibujada.
import { LANG } from './util.mjs';
const EN = LANG === 'en';

export const LINEAS = '<svg class="lineas" viewBox="0 0 900 520" fill="none" stroke="#fff" stroke-width="5" aria-hidden="true"><path d="M290 40H650L880 500H40ZM335 40 145 500M605 40 775 500M262 190H700M470 190V345M192 345H774"/></svg>';
export const CLAVE = `<div class="clave"><span><i class="c-hard"></i>${EN ? 'Hard court' : 'Cemento'}</span><span><i class="c-clay"></i>${EN ? 'Clay' : 'Polvo de ladrillo'}</span><span><i class="c-grass"></i>${EN ? 'Grass' : 'Césped'}</span></div>`;

// La temporada como una pelota que pica en cada Grand Slam. Todo sale de content/calendario-2027.json.
export function temporada(atp, esc, largo) {
  const ev = [...atp].filter((x) => x.fecha && x.sup).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const gs = ev.filter((x) => x.categoria === 'Grand Slam'), final = ev.find((x) => x.categoria === 'Finals');
  if (gs.length < 2 || !final) return '';
  const cero = Date.parse(`${ev[0].fecha.slice(0, 4)}-01-01`), dia = (f) => (Date.parse(f) - cero) / 864e5, y = 330;
  const tope = Math.max(dia(ev.at(-1).fecha), dia(final.fecha) + 15), x = (n) => +(10 + n / tope * 1240).toFixed(1);
  // Suelo: cada tramo cambia de color a mitad de camino entre dos torneos de distinta superficie
  const tramos = []; let desde = 0;
  ev.forEach((e, i) => { const s = ev[i + 1]; if (!s || s.sup !== e.sup) { const hasta = s ? (dia(e.fecha) + dia(s.fecha)) / 2 + 3 : tope; tramos.push([desde, hasta, e.sup]); desde = hasta; } });
  const suelo = tramos.map(([a, b, s]) => `<rect class="f-${esc(s)}" x="${x(a)}" y="${y}" width="${(x(b) - x(a)).toFixed(1)}" height="6"/><rect class="f-${esc(s)}" x="${x(a)}" y="${y + 6}" width="${(x(b) - x(a)).toFixed(1)}" height="58" opacity=".2"/>`).join('');
  const otros = ev.filter((e) => !gs.includes(e) && e !== final && !/equipos|Davis/i.test(e.categoria)).map((e) => `<g transform="translate(${x(dia(e.fecha))} ${y + 26})"><circle r="3.5" fill="#fff"/><text transform="rotate(38) translate(9 5)" font-size="15" opacity=".88">${esc(e.sede)}</text></g>`).join('');
  const pts = [...gs, final].map((e) => x(dia(e.fecha))); let d = `M${x(0)} 170Q${(x(0) + pts[0]) / 2} 175 ${pts[0]} ${y}`;
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], alto = Math.min(410, 130 + (b - a) * .72), fy = i === pts.length - 2 ? 215 : y; d += `C${(a + (b - a) * .28).toFixed(1)} ${(y - alto).toFixed(1)} ${(a + (b - a) * .72).toFixed(1)} ${(y - alto).toFixed(1)} ${b} ${fy}`; }
  const fin = pts.at(-1);
  const piques = gs.map((e, i) => { const cx = pts[i], cerca = i < gs.length - 1 && pts[i + 1] - cx < 200, trasCerca = i > 0 && cx - pts[i - 1] < 200, an = cerca ? 'end' : trasCerca || !i ? 'start' : 'middle', dx = cerca ? 8 : an === 'start' ? -8 : 0; return `<ellipse cx="${cx}" cy="${y + 2}" rx="19" ry="5" fill="#fff"/><path d="M${cx} ${y + 8}V${y + 92}" stroke="#fff" stroke-opacity=".45"/><text class="gn" x="${cx + dx}" y="${y + 118}" text-anchor="${an}" font-size="31">${esc(e.torneo)}</text><text x="${cx + dx}" y="${y + 138}" text-anchor="${an}" font-size="16" opacity=".85">${esc(largo(e.fecha))}</text>`; }).join('');
  const [p1, ...p2] = String(final.torneo).split(' ');
  return `<div class="vuelo" tabindex="0" role="img" aria-label="${esc(gs.map((e) => `${e.torneo}: ${largo(e.fecha)}`).join('; '))}"><svg viewBox="0 0 1300 480">${suelo}${otros}${piques}<path class="tray" d="${d}" fill="none" stroke="#c6f432" stroke-width="4" stroke-linecap="round"/><g class="bola" transform="translate(${fin} 215)"><circle r="14" fill="#c6f432"/><path d="M-11-8Q-3 0-11 8M11-8Q3 0 11 8" fill="none" stroke="#12161b" stroke-width="1.7" opacity=".6"/></g><text class="gn" x="${fin + 24}" y="205" font-size="25">${esc(p1)}</text><text class="gn" x="${fin + 24}" y="229" font-size="25">${esc(p2.join(' '))}</text></svg></div>`;
}
