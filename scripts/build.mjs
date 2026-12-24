// Generador del sitio estático (carpeta dist/) a partir de data/ y content/.
import fs from 'node:fs';
import path from 'node:path';
import {
  CONFIG, ROOT, leerJSON, tourBase, nombreRonda, nombreCategoria, sets, marcadorTexto, apellido, fechaArg, nombrePais, nombreTorneo, IOC_ISO2, NEUTRALES, LANG, LOCALE
  , conGrafia, nombreTorneoES } from './lib/util.mjs';
import { generarTorneos } from './torneos-paginas.mjs';
import { generarGrandSlams } from './grand-slams-paginas.mjs';
import { traducirHTML } from './lib/i18n.mjs';
import { LINEAS, CLAVE, temporada } from './lib/visual.mjs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const EN = LANG === 'en';
const PRE = EN ? '/en' : '';
const L = (es, en) => EN ? en : es;

const S = { ...CONFIG.sitio, ...(LANG === 'en' ? { descripcion: 'All the tennis: results, rankings and news from the ATP, WTA and Challenger tours, the Davis Cup and the Billie Jean King Cup.' } : {}) };
const DIST = path.join(ROOT, 'dist', EN ? 'en' : '');
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(path.join(DIST, 'nota'), { recursive: true });
if (!EN) fs.cpSync(path.join(ROOT, 'static'), DIST, { recursive: true });
// Vercel gratis guarda cada publicación (10 GB en total): no se suben pruebas, candidatos ni las placas de Instagram
// que ya se publicaron hace más de 3 días. Las fotos de jugadores solo van si alguna nota las usa.
if (!EN) {
  const IG = path.join(DIST, 'ig');
  const borrar = (f) => fs.rmSync(f, { recursive: true, force: true });
  borrar(path.join(IG, 'prueba')); borrar(path.join(IG, 'candidatos'));
  for (const f of fs.existsSync(IG) ? fs.readdirSync(IG) : []) if (/^prueba.*\.html$/.test(f)) borrar(path.join(IG, f));
  let textoNotas = '';
  for (const d of ['content', 'content/notas']) for (const f of fs.existsSync(path.join(ROOT, d)) ? fs.readdirSync(path.join(ROOT, d)) : []) if (f.endsWith('.json')) textoNotas += fs.readFileSync(path.join(ROOT, d, f), 'utf8');
  const dirFotos = path.join(IG, 'fotos');
  for (const f of fs.existsSync(dirFotos) ? fs.readdirSync(dirFotos) : []) if (!textoNotas.includes(`/ig/fotos/${f}`)) borrar(path.join(dirFotos, f));
  let pub = []; try { pub = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/instagram.json'), 'utf8')).publicadas || []; } catch {}
  const viejos = pub.filter((x) => x.slug && Date.now() - Date.parse(x.fecha || 0) > 3 * 864e5).map((x) => x.slug).sort((a, b) => b.length - a.length);
  const recientes = new Set(pub.filter((x) => x.slug && Date.now() - Date.parse(x.fecha || 0) <= 3 * 864e5).map((x) => x.slug));
  const limpiar = (dir) => {
    for (const f of fs.readdirSync(dir)) {
      const ruta = path.join(dir, f);
      if (fs.statSync(ruta).isDirectory()) { if (f !== 'fotos') limpiar(ruta); continue; }
      if (textoNotas.includes(f)) continue;
      const s = viejos.find((v) => f === `${v}.jpg` || f.startsWith(`${v}-`) || f.startsWith(`${v}.`));
      if (s && ![...recientes].some((r) => f.startsWith(r))) borrar(ruta);
    }
  };
  if (fs.existsSync(IG)) limpiar(IG);
}

const partidos = Object.values(leerJSON('data/partidos.json', {}));
const avatares = leerJSON('data/avatares.json', {});
const jugadores = leerJSON('data/jugadores.json', { lista: {} });
const estado = leerJSON('data/estado.json', {});
const torneos = leerJSON('data/torneos.json', {});
const notasES = fs.readdirSync(path.join(ROOT, 'content/notas')).filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(fs.readFileSync(path.join(ROOT, 'content/notas', f), 'utf8'))).filter((n) => n.estado === 'publicada');
const notas = fs.readdirSync(path.join(ROOT, 'content/notas')).filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(fs.readFileSync(path.join(ROOT, 'content/notas', f), 'utf8')))
  .filter((n) => n.estado === 'publicada')
  // Versión en inglés: solo las notas que ya tienen su traducción
  .filter((n) => !EN || (n.en?.titulo && Array.isArray(n.en.cuerpo)))
  .map((n) => EN ? { ...n, titulo: n.en.titulo, bajada: n.en.bajada, cuerpo: n.en.cuerpo, categoria: n.en.categoria || n.categoria, imagen: n.en.imagen && n.imagen ? { ...n.imagen, ...n.en.imagen } : n.imagen } : n)
  .sort((a, b) => b.fecha.localeCompare(a.fecha));

// Hora que el navegador convierte a la zona del visitante (respaldo: hora Argentina)
const hora = (iso, opciones) => `<time datetime="${esc(iso)}" data-local='${JSON.stringify(opciones)}'>${fechaArg(iso, opciones)}</time>`;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ARG = CONFIG.notas.paisDestacado;

// ---------- Piezas ----------
const pelota = (t = 24) => `<svg width="${t}" height="${t}" viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="12" fill="#C6F432"/><path d="M3 7C10 11 10 15 3 19M23 7C16 11 16 15 23 19" fill="none" stroke="#fff" stroke-width="1.8"/></svg>`;
const logo = `<a class="logo" href="/" aria-label="${esc(S.nombre)}, inicio"><span>A Todo Tenis</span><svg viewBox="0 0 130 44" aria-hidden="true" fill="none" stroke="#c6f432" stroke-linecap="round"><path d="M2 40C34 18 70 8 104 12" stroke-width="4"/><path d="M14 42C42 26 72 18 100 20" stroke-width="2.5" opacity=".7"/><circle cx="114" cy="14" r="12" fill="#c6f432" stroke="none"/><path d="M104 8C110 12 110 17 104 21M124 8C118 12 118 17 124 21" stroke="#12161b" stroke-width="1.6" opacity=".55"/></svg></a>`;

function cancha(sup) {
  // Líneas de cancha (no es una foto) con el color de la superficie
  return `<div class="fondo tono-${esc(sup || 'hard')}">${LINEAS}</div>`;
}
// Getty: solo se acepta su código oficial para incrustar (embed.gettyimages.com, con et y sig)
function gettySrc(g) {
  const v = typeof g === 'object' && g ? g.src : g;
  const m = String(v || '').replace(/&amp;/g, '&').match(/^https:\/\/embed\.gettyimages\.com\/embed\/\d+\?[^"'\s<>]*/);
  return m && /[?&]et=/.test(m[0]) && /[?&]sig=/.test(m[0]) ? m[0] : null;
}
const gettyRatio = (g) => (g && g.w && g.h ? `${g.w}/${g.h + 70}` : '3/2');
const creditoCorto = (n) => n.imagen?.credito ? n.imagen.credito.replace(/, vía Wikimedia Commons$/, '') : '';
// Tamaños intermedios de Commons para que el celular no baje la foto de 1920 px
const srcsetCommons = (url) => /\/1920px-/.test(url)
  ? ` srcset="${[960, 1280, 1920].map((w) => `${esc(url.replace('/1920px-', `/${w}px-`))} ${w}w`).join(', ')}" sizes="(max-width: 700px) 100vw, (max-width: 1200px) 66vw, 1200px"`
  : '';

// Placa gráfica del resultado (cuando no hay una foto buena): no es una foto, es un gráfico con datos reales
const RONDA_PLACA = EN ? { R128: '1st round', R64: '2nd round', R32: '3rd round', R16: 'Round of 16', QF: 'Quarterfinal', SF: 'Semifinal', F: 'Final' } : { R128: '1° ronda', R64: '2° ronda', R32: '3° ronda', R16: 'Octavos de final', QF: 'Cuartos de final', SF: 'Semifinal', F: 'Final' };
const partidosPorId = Object.fromEntries(partidos.map((p) => [String(p.id), p]));
function resultadoNota(n) {
  if (n.resultado && typeof n.resultado === 'object') return n.resultado;
  const p = partidosPorId[String(n.partidoId)];
  if (!p?.ganador || !p.score) return null;
  const g = p.ganador === 1 ? p.j1 : p.j2, pe = p.ganador === 1 ? p.j2 : p.j1;
  const gs = p.score.games || [[], []];
  return { ganador: g, perdedor: pe, ronda: p.rondaCod, resultado: p.resultado,
    sets: (gs[0] || []).map((x, i) => p.ganador === 1 ? [x, gs[1][i]] : [gs[1][i], x]).filter(([a, b]) => a != null && b != null) };
}
function normalizarMarcadorNota(n) {
  const r = resultadoNota(n);
  if (!r?.sets?.length || !Array.isArray(n.cuerpo) || !n.cuerpo.length) return n;
  const textoOriginal = n.cuerpo.join(' ');
  const tbEncontrados = [...textoOriginal.matchAll(/7-6\s*\((\d+)\)/g)].map((m) => Number(m[1]));
  const tb = r.tieBreaks ?? r.tiebreaks ?? r.tie_breaks ?? [];
  const setsFormateados = r.sets.map(([a, b], i) => {
    let puntos = Array.isArray(tb) ? tb[i] : (tb && typeof tb === 'object' ? (tb[i] ?? tb[String(i + 1)]) : null);
    // Entre paréntesis van los puntos de quien perdió el tie-break (el menor de los dos), no los del ganador
    if (puntos && typeof puntos === 'object') { const v = [puntos.p1 ?? puntos.player1 ?? puntos[0], puntos.p2 ?? puntos.player2 ?? puntos[1]].map(Number).filter(Number.isFinite); puntos = v.length === 2 ? Math.min(...v) : v[0]; }
    if (!Number.isFinite(Number(puntos)) || Number(puntos) <= 0) puntos = (a === 7 && b === 6) ? tbEncontrados.shift() : null;
    return `${a}-${b}${a === 7 && b === 6 && Number.isFinite(Number(puntos)) ? ` (${Number(puntos)})` : ''}`;
  });
  const marcador = setsFormateados.length < 2 ? setsFormateados.join('') : `${setsFormateados.slice(0, -1).join(', ')} y ${setsFormateados.at(-1)}`;
  const cuerpo = n.cuerpo.map((parrafo, i) => {
    let t = String(parrafo).replace(/(7-6)\s*\((\d+)\)/g, '$1 ($2)');
    t = t.replace(/(7-6(?:\s*\(\d+\))?)\s+(?:en el )?(?:tie-break|tiebreak)/gi, '$1');
    if (i === 0) t = t.replace(/\b(por|by)\s+(?:un doble\s+)?(?:\d{1,2}-\d{1,2}(?:\s*\(\d+\))?)(?:(?:\s*,\s*|\s+y\s+)\d{1,2}-\d{1,2}(?:\s*\(\d+\))?)*/i, (_m, prep) => `${prep} ${marcador}`);
    return t;
  });
  return { ...n, cuerpo };
}
notas.forEach((n, i) => { notas[i] = normalizarMarcadorNota(n); });

// Sin foto: el resultado sobre las líneas de la cancha
function placa(n) {
  const r = resultadoNota(n);
  if (!r?.ganador?.nombre || !r.sets?.length) return `<div class="placa tono-${supNota(n)}">${LINEAS}</div>`;
  const fila = (j, k) => `<p${k ? '' : ' class="g"'}>${paisTag(j)}<span>${esc(j.nombre)}</span><span class="num">${r.sets.map((s) => s[k]).join(' ')}</span></p>`;
  return `<div class="placa tono-${supNota(n)}">${LINEAS}<div>${fila(r.ganador, 0)}${fila(r.perdedor, 1)}</div></div>`;
}
const supNota = (n) => /roland garros|polvo de ladrillo|1-5 ante el número 1/i.test(`${n.es || n.titulo} ${n.esb || n.bajada}`) ? 'clay' : /wimbledon/i.test(n.es || n.titulo) ? 'grass' : ['clay', 'grass'].includes(n.superficie) ? n.superficie : 'hard';
// Declaración textual tomada de una fuente oficial, traducida y con su atribución
function declaracionNota(n) {
  const d = n.declaracion;
  if (!d?.texto || !d.jugador) return '';
  if (EN) return d.original ? `<blockquote class="decl"><p>“${esc(d.original)}”</p><footer>${esc(d.jugador)}, as published by ${d.url ? `<a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.fuente)}</a>` : esc(d.fuente)}</footer></blockquote>` : '';
  return `<blockquote class="decl"><p>«${esc(d.texto)}»</p><footer>${esc(d.jugador)}, en declaraciones publicadas por ${d.url ? `<a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.fuente)}</a>` : esc(d.fuente)}</footer></blockquote>`;
}
// Highlights oficiales de YouTube: miniatura + botón; el reproductor (sin cookies) carga solo al tocar
// ---------- Bloques visuales dentro de la nota (gráficos con datos, fotos extra, posteos) ----------
// n.bloques = [{ despuesDe: <índice de párrafo>, tipo: 'datos'|'barras'|'linea'|'tarjetas'|'getty'|'instagram', ... }]
// Los textos pueden ser { es, en } para que la versión en inglés muestre lo mismo traducido.
const tx = (v) => (v && typeof v === 'object' && !Array.isArray(v)) ? (EN ? (v.en ?? v.es) : (v.es ?? v.en)) : (v ?? '');
function bloqueNota(b) {
  const tit = b.titulo ? `<h3 class="bq-tit">${esc(tx(b.titulo))}</h3>` : '';
  const pie = b.fuente ? `<p class="bq-fuente">${EN ? 'Source' : 'Fuente'}: ${esc(tx(b.fuente))}</p>` : '';
  if (b.tipo === 'datos') return `<section class="bq bq-datos">${tit}<div class="bq-grid">${b.items.map((x) => `<div class="bq-dato"><strong${String(tx(x.valor)).length > 8 ? ' class="xl"' : String(tx(x.valor)).length > 5 ? ' class="l"' : ''}>${esc(tx(x.valor))}</strong><span>${esc(tx(x.texto))}</span></div>`).join('')}</div>${pie}</section>`;
  if (b.tipo === 'barras') {
    const max = Math.max(...b.items.map((x) => +x.valor || 0)) || 1;
    return `<section class="bq bq-barras">${tit}${b.items.map((x) => `<div class="bq-fila${x.destacado ? ' dest' : ''}"><span class="bq-nom">${esc(tx(x.nombre))}</span><span class="bq-barra"><i style="width:${Math.max(4, Math.round((+x.valor || 0) / max * 100))}%"></i></span><span class="bq-val">${esc(tx(x.etiqueta ?? Number(x.valor).toLocaleString(EN ? 'en-US' : 'es-AR')))}</span></div>`).join('')}${pie}</section>`;
  }
  if (b.tipo === 'ascenso') {
    // Placa de ascenso en el ranking: el protagonista en grande y, debajo, una pista por jugador (de enero a noviembre)
    // con el largo de la flecha proporcional a los puestos ganados.
    const items = b.items.map((x) => ({ ...x, sube: x.desde - x.hasta }));
    const max = Math.max(...items.map((x) => x.sube)) || 1;
    const prota = items.find((x) => x.destacado);
    const sinTilde = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '');
    const foto = (n) => { const a = avatares[n] || avatares[sinTilde(n)]; return a?.url ? `<span class="asc-foto"><img src="${esc(a.url)}" alt="" loading="lazy" style="object-position:${esc(a.foco || 'center 20%')}"></span>` : ''; };
    const hero = prota ? `<div class="asc-hero"><div class="asc-hero-txt"><span class="asc-kicker">${EN ? 'The big climb' : 'El gran ascenso'}</span>
      <strong class="asc-hero-nom">${esc(tx(prota.completo || prota.nombre))} ${banderaDe(prota.pais)}</strong>
      <span class="asc-hero-num">▲ +${prota.sube}</span><span class="asc-hero-de">${prota.desde} <i>→</i> <b>${prota.hasta}</b></span></div>${foto(tx(prota.completo || prota.nombre))}</div>` : '';
    const fila = (x) => `<div class="asc-fila${x.destacado ? ' dest' : ''}"><span class="asc-pos">${x.hasta}</span>
      <div class="asc-medio"><span class="asc-nom">${esc(tx(x.nombre))} ${banderaDe(x.pais)}</span>
        <div class="asc-pista"><span class="asc-riel"><i style="width:${Math.max(26, Math.round(x.sube / max * 100))}%"><b class="asc-d">${x.desde}</b><b class="asc-h">${x.hasta}</b></i></span></div></div>
      <span class="asc-sube">▲ +${x.sube}</span></div>`;
    return `<section class="bq bq-ascenso">${tit}${hero}<div class="asc-lista">${items.sort((a, c) => a.hasta - c.hasta).map(fila).join('')}</div>${pie}</section>`;
  }
  if (b.tipo === 'serie') {
    // Marcador de una serie por equipos (Copa Davis): países con bandera, resultado grande y cada partido con su marcador.
    // b = { local:{pais,nombre}, visita:{pais,nombre}, resultado:[2,1], fecha:{es,en}, estado:{es,en}?, partidos:[{tipo:{es,en}, a, b, gana:'a'|'b'|null, sets:[[6,3],[3,6],[6,2]], tb:[null,6,null], nota:{es,en}}] }
    const eq = (e, lado, gano) => `<div class="sr-eq ${lado}${gano ? ' gana' : ''}">${banderaDe(e.pais).replace('class="bandera"', 'class="bandera sr-band"')}<span>${esc(tx(e.nombre))}</span></div>`;
    const [ra, rb] = b.resultado || [0, 0], fin = !b.estado;
    const filas = (b.partidos || []).map((m) => {
      const set = (i, quien) => { const [x, y] = m.sets[i]; const v = quien === 'a' ? x : y, o = quien === 'a' ? y : x; const t = m.tb?.[i]; return `<b class="${v > o ? 'gs' : ''}">${v}${t != null && v < o ? `<sup>${t}</sup>` : ''}</b>`; };
      const lado = (q) => `<div class="sr-jug${m.gana === q ? ' gana' : ''}"><span class="sr-nom">${esc(tx(m[q]))}</span><span class="sr-sets">${(m.sets || []).map((_, i) => set(i, q)).join('')}</span></div>`;
      return `<div class="sr-par"><span class="sr-tipo">${esc(tx(m.tipo))}</span>${m.sets?.length ? lado('a') + lado('b') : `<div class="sr-pend">${esc(tx(m.a))} <i>vs</i> ${esc(tx(m.b))}</div>`}${m.nota ? `<span class="sr-nota">${esc(tx(m.nota))}</span>` : ''}</div>`;
    }).join('');
    return `<section class="bq bq-serie">${tit}<div class="sr-cab">${eq(b.local, 'izq', fin && ra > rb)}<div class="sr-res"><strong>${ra}<i>-</i>${rb}</strong><small>${esc(tx(b.estado) || tx(b.fecha) || '')}</small></div>${eq(b.visita, 'der', fin && rb > ra)}</div><div class="sr-lista">${filas}</div>${pie}</section>`;
  }
  if (b.tipo === 'cuadro') {
    // Cuadro de eliminación: rondas en columnas; cada cruce con dos equipos, ganador resaltado y fecha.
    const eqc = (e, g) => `<div class="cd-eq${g ? ' gana' : ''}">${banderaDe(e.pais)}<span>${esc(tx(e.nombre))}</span>${e.r != null ? `<b>${e.r}</b>` : ''}</div>`;
    const cols = (b.rondas || []).map((r) => `<div class="cd-col"><h4>${esc(tx(r.nombre))}</h4>${r.cruces.map((c) => `<div class="cd-cruce${c.dest ? ' dest' : ''}">${eqc(c.a, c.gana === 'a')}${eqc(c.b, c.gana === 'b')}${c.cuando ? `<small>${esc(tx(c.cuando))}</small>` : ''}</div>`).join('')}</div>`).join('');
    return `<section class="bq bq-cuadro">${tit}<div class="cd-grid" style="--n:${(b.rondas || []).length}">${cols}</div>${pie}</section>`;
  }
  if (b.tipo === 'pisos') {
    // Tablero por pisos del ranking (top 10, top 30, top 50, top 100, más allá): una flecha por jugador desde su puesto de
    // enero hasta el de noviembre. Cada piso ocupa la misma altura; dentro del piso, la posición es proporcional.
    const pisosR = [[1, 10, 'Top 10'], [11, 30, 'Top 30'], [31, 50, 'Top 50'], [51, 100, 'Top 100'], [101, 400, '+100']];
    const alto = 100 / pisosR.length;
    const yPct = (r) => { const k = pisosR.findIndex(([lo, hi]) => r <= hi); const [lo, hi] = pisosR[Math.max(0, k)]; return (Math.max(0, k) + Math.min(1, (r - lo) / (hi - lo + 1))) * alto; };
    const n = b.items.length;
    const cols = b.items.map((x, i) => {
      const y1 = yPct(x.hasta), y0 = Math.min(98, yPct(x.desde)), left = ((i + 0.5) / n) * 100; // dentro de .ps-zona, a la derecha de las etiquetas de piso
      return `<div class="ps-col${x.destacado ? ' dest' : ''}" style="left:${left.toFixed(2)}%">
        <span class="ps-flecha" style="top:${y1.toFixed(2)}%;height:${(y0 - y1).toFixed(2)}%"></span>
        <span class="ps-et${i % 2 ? ' abajo' : ''}" style="top:${(i % 2 ? y0 : y1).toFixed(2)}%"><b>${esc(tx(x.nombre))} ${banderaDe(x.pais)}</b><small>${x.desde} → <i>${x.hasta}</i></small></span></div>`;
    }).join('');
    return `<section class="bq bq-pisos">${tit}<div class="ps-tablero">${pisosR.map(([, , et], k) => `<div class="ps-piso${k === 0 ? ' oro' : ''}" style="top:${(k * alto).toFixed(2)}%;height:${alto.toFixed(2)}%"><span>${esc(et)}</span></div>`).join('')}<div class="ps-zona">${cols}</div></div>${pie}</section>`;
  }
  if (b.tipo === 'pendiente') {
    // Gráfico de pendiente: puesto al principio (izquierda) y al final (derecha). Escala logarítmica para que se lean los saltos;
    // los puntos se separan lo justo para que ningún número se pise. Dos versiones: computadora y celular (letra más grande).
    const dibujo = (W, xL, xR, k, clase) => {
      const top = 70 * k, gap = Math.max(34 * k, 27);
      const H = Math.round(top + Math.max(330 * k, gap * (b.items.length + 1) * 1.6) + 40 * k);
      const bot = H - 40 * k;
      const todos = b.items.flatMap((x) => [x.desde, x.hasta]);
      const lmin = Math.log(Math.max(1, Math.min(...todos)) * 0.9), lmax = Math.log(Math.max(...todos) * 1.08);
      const esc0 = (r) => top + (Math.log(r) - lmin) / (lmax - lmin) * (bot - top);
      const separar = (campo) => {
        const o = b.items.map((x, i) => ({ i, y: esc0(x[campo]) })).sort((p1, p2) => p1.y - p2.y);
        for (let q = 1; q < o.length; q++) if (o[q].y - o[q - 1].y < gap) o[q].y = o[q - 1].y + gap;
        const exceso = o[o.length - 1].y - bot;
        if (exceso > 0) for (let q = o.length - 1; q >= 0; q--) { o[q].y -= exceso; if (q && o[q].y - o[q - 1].y >= gap) break; }
        return Object.fromEntries(o.map((d) => [d.i, d.y]));
      };
      const yI = separar('desde'), yD = separar('hasta');
      const lineas = b.items.map((x, i) => ({ x, i })).sort((p1, p2) => (p1.x.destacado ? 1 : 0) - (p2.x.destacado ? 1 : 0));
      return `<svg class="${clase}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(tx(b.titulo))}">
        <text x="${xL}" y="${30 * k}" text-anchor="middle" class="pd-col">${esc(tx(b.desde) || '')}</text><text x="${xR}" y="${30 * k}" text-anchor="middle" class="pd-col">${esc(tx(b.hasta) || '')}</text>
        <line x1="${xL}" y1="${top - 22 * k}" x2="${xL}" y2="${bot + 16 * k}" class="pd-eje"/><line x1="${xR}" y1="${top - 22 * k}" x2="${xR}" y2="${bot + 16 * k}" class="pd-eje"/>
        ${lineas.map(({ x, i }) => {
          const y0 = yI[i].toFixed(1), y1 = yD[i].toFixed(1), m = (xR - xL) * 0.45;
          return `<g class="pd-l${x.destacado ? ' dest' : ''}"><path d="M${xL} ${y0} C ${xL + m} ${y0}, ${xR - m} ${y1}, ${xR} ${y1}"/>
          <circle cx="${xL}" cy="${y0}" r="${6 * k}"/><circle cx="${xR}" cy="${y1}" r="${8 * k}"/>
          <text x="${xL - 16 * k}" y="${(+y0 + 6 * k).toFixed(1)}" text-anchor="end" class="pd-n0">${x.desde}</text>
          <text x="${xR + 18 * k}" y="${(+y1 + 8 * k).toFixed(1)}" class="pd-n1">${x.hasta}</text>
          <text x="${xR + 74 * k}" y="${(+y1 + 8 * k).toFixed(1)}" class="pd-nom">${esc(tx(x.nombre))}<tspan class="pd-sube" dx="${8 * k}">▲${x.desde - x.hasta}</tspan></text></g>`;
        }).join('')}</svg>`;
    };
    return `<section class="bq bq-pendiente">${tit}${dibujo(720, 90, 400, 1, 'pd-grande')}${dibujo(380, 46, 168, 0.62, 'pd-chico')}${pie}</section>`;
  }
  if (b.tipo === 'linea') return `<section class="bq bq-linea">${tit}<ol>${b.items.map((x) => `<li class="${x.estado || ''}"><span class="bq-cuando">${esc(tx(x.cuando))}</span><span class="bq-que">${esc(tx(x.que))}</span></li>`).join('')}</ol>${pie}</section>`;
  if (b.tipo === 'horario') {
    // Hora oficial del lugar y, debajo, la hora local de cada visitante (la calcula su navegador).
    return `<section class="bq bq-horario">${tit}<div class="hr-fila"><span class="hr-et">${esc(tx(b.lugar))}</span><strong>${esc(tx(b.texto))}</strong></div><div class="hr-fila"><span class="hr-et">${EN ? 'Your time' : 'En tu horario'}</span><strong class="hr-local" data-utc="${esc(b.utc)}">—</strong></div>${pie}</section>`;
  }
  if (b.tipo === 'versus') {
    const lado = (j) => `<div class="vs-jug">${j.pais ? banderaDe(j.pais) : ''}<strong>${esc(tx(j.nombre))}</strong>${j.sub ? `<span>${esc(tx(j.sub))}</span>` : ''}</div>`;
    return `<section class="bq bq-versus">${tit}<div class="vs-cab">${lado(b.j1)}<span class="vs-x">vs</span>${lado(b.j2)}</div>${b.filas.map((x) => `<div class="vs-fila"><span class="vs-v${x.mejor === 1 ? ' dest' : ''}">${esc(tx(x.v1))}</span><span class="vs-dato">${esc(tx(x.dato))}</span><span class="vs-v${x.mejor === 2 ? ' dest' : ''}">${esc(tx(x.v2))}</span></div>`).join('')}${pie}</section>`;
  }
  if (b.tipo === 'imagen' && b.url) return `<figure class="bq-foto bq-img"><img src="${esc(tx(b.url))}" alt="${esc(tx(b.alt))}" loading="lazy" style="display:block;width:100%;height:auto;border-radius:12px">${b.epigrafe ? `<figcaption>${esc(tx(b.epigrafe))}</figcaption>` : ''}</figure>`;
  if (b.tipo === 'cita') {
    // Declaración destacada en recuadro.
    return `<figure class="bq bq-cita"><blockquote>${esc(tx(b.texto))}</blockquote><figcaption><strong>${esc(tx(b.autor))}</strong>${b.contexto ? ` · ${esc(tx(b.contexto))}` : ''}</figcaption></figure>`;
  }
  if (b.tipo === 'camino') {
    // Camino al título: rivales vencidos en orden (foto de Commons si hay) y el trofeo al final.
    const sinTilde = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '');
    const foto = (nom) => avatares[nom] || avatares[sinTilde(nom)];
    const creditos = [];
    const paso = (x) => {
      const a = foto(x.nombre);
      if (a?.url && a.autor) creditos.push(`${x.nombre}: ${a.autor} (${a.licencia || 'CC'})`);
      const ini = esc(String(x.nombre).split(' ').map((w) => w[0]).slice(0, 2).join(''));
      const img = a?.url ? `<img src="${esc(a.url)}" alt="" loading="lazy" style="object-position:${esc(a.foco || 'center 20%')}">` : `<span class="av-ini">${ini}</span>`;
      return `<li class="cm-paso"><span class="cm-ronda">${esc(tx(x.ronda))}</span><span class="cm-foto">${img}</span>${x.pais ? banderaDe(x.pais) : ''}<strong>${esc(x.nombre)}</strong><span class="cm-score">${esc(tx(x.marcador))}</span></li>`;
    };
    const trofeo = `<li class="cm-paso cm-trofeo"><span class="cm-ronda">${esc(tx(b.final || (EN ? 'Champion' : 'Campeón')))}</span><span class="cm-foto cm-copa"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M20 8h24v14a12 12 0 0 1-24 0z" fill="currentColor"/><path d="M20 12h-8a8 8 0 0 0 8 12M44 12h8a8 8 0 0 1-8 12" fill="none" stroke="currentColor" stroke-width="3"/><path d="M29 34h6v10h-6z" fill="currentColor"/><path d="M22 46h20v6H22z" fill="currentColor"/></svg></span><strong>${esc(tx(b.campeon || ''))}</strong><span class="cm-score">${esc(tx(b.torneo || ''))}</span></li>`;
    const pasos = b.items.map(paso).join('');
    const cred = creditos.length ? `<p class="bq-fuente">${EN ? 'Photos' : 'Fotos'}: Wikimedia Commons · ${esc(creditos.join(' · '))}</p>` : '';
    return `<section class="bq bq-camino">${tit}<ol class="cm-lista">${pasos}${trofeo}</ol>${pie}${cred}</section>`;
  }
  if (b.tipo === 'tarjetas') {
    // Tarjetas en columnas parejas (sin una tarjeta sola en la última fila) y, si el título es un jugador con foto, su cara.
    const n = b.items.length, cols = n <= 3 ? n : (n === 4 ? 2 : 3);
    const sinTilde = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const creditos = new Set();
    const fotoDe = (x) => { const nom = tx(x.titulo); return x.foto === false ? null : (avatares[nom] || avatares[sinTilde(nom)]); };
    const conCaras = b.items.some((x) => fotoDe(x)?.url);   // si hay al menos una foto, todas llevan círculo (foto o iniciales)
    const tarj = (x) => {
      const nom = tx(x.titulo), a = fotoDe(x);
      if (a?.url && a.autor) creditos.add(`${nom}: ${a.autor} (${a.licencia || 'CC'})`);
      const ini = esc(String(nom).split(' ').filter(Boolean).map((w) => w[0]).slice(0, 2).join(''));
      const cara = !conCaras ? '' : a?.url ? `<span class="tj-foto"><img src="${esc(a.url)}" alt="" loading="lazy" style="object-position:${esc(a.foco || 'center 20%')}"></span>` : `<span class="tj-foto tj-ini">${ini}</span>`;
      return `<div class="bq-tarj${cara ? ' con-foto' : ''}">${cara}<div class="tj-txt"><span class="bq-sup">${esc(tx(x.arriba))}</span><strong>${esc(nom)}</strong><span class="tj-pie">${esc(tx(x.texto))}</span></div></div>`;
    };
    const cred = creditos.size ? `<p class="bq-fuente">${EN ? 'Photos' : 'Fotos'}: Wikimedia Commons · ${esc([...creditos].join(' · '))}</p>` : '';
    return `<section class="bq bq-tarjetas">${tit}<div class="tj-grid" style="--cols:${cols}">${b.items.map(tarj).join('')}</div>${pie}${cred}</section>`;
  }
  if (b.tipo === 'getty' && gettySrc(b)) { const w = b.w || 594, h = b.h || 396; return `<figure class="getty bq-foto"><div><iframe src="${esc(gettySrc(b))}" title="${EN ? 'Getty Images photo' : 'Foto de Getty Images'}" loading="lazy" scrolling="no" frameborder="0" allowfullscreen style="width:min(100%, ${w}px);aspect-ratio:${w}/${h + Math.round(w * 40 / 594)};display:block;margin:0 auto;border:0;background:transparent"></iframe></div>${b.epigrafe ? `<figcaption>${esc(tx(b.epigrafe))}</figcaption>` : ''}</figure>`; }
  if (b.tipo === 'instagram') {
    const cod = String(b.url || '').match(/instagram\.com\/(?:[\w.]+\/)?(?:p|reel)\/([\w-]+)/)?.[1];
    if (!cod) return '';
    return `<figure class="bq-ig"><iframe src="https://www.instagram.com/p/${esc(cod)}/embed/captioned/" title="${EN ? 'Instagram post' : 'Posteo de Instagram'}" loading="lazy" scrolling="no" frameborder="0" allowtransparency="true"></iframe>${b.epigrafe ? `<figcaption>${esc(tx(b.epigrafe))}</figcaption>` : ''}</figure>`;
  }
  return '';
}

function videoNota(n) {
  const id = n.video?.youtube;
  if (!id || !/^[\w-]{6,20}$/.test(id)) return '';
  return `<section class="video-nota"><h2>${esc(tx(n.video.encabezado) || (EN ? 'Match highlights' : 'Lo mejor del partido'))}</h2>
<button class="yt" type="button" data-id="${esc(id)}" aria-label="Reproducir: ${esc(n.video.titulo || 'highlights')}">
<img src="https://i.ytimg.com/vi/${esc(id)}/hqdefault.jpg" alt="" loading="lazy"><span class="yt-play" aria-hidden="true"></span></button>
<p class="meta">Video: ${esc(n.video.canal || 'YouTube')} en YouTube</p></section>`;
}
// La misma foto en la portada, en los listados y dentro de la nota.
const fotoNota = (n) => n.imagen?.urlNota || n.imagen?.url || '';
// Las placas propias y las imágenes con texto van enmarcadas; las fotos con crédito, a todo el ancho.
const fotoLlena = (n) => !gettySrc(n.getty) && !!fotoNota(n) && !!n.imagen.credito && !n.imagen.propia && !n.imagen.urlNota;
function imagenNota(n, dentro = false) {
  if (gettySrc(n.getty)) { const w = n.getty.w || 594, h = n.getty.h || 396; return `<div class="foto ge" style="--r:${w}/${h + Math.round(w * 40 / 594)}"><iframe src="${esc(gettySrc(n.getty))}" title="Foto de Getty Images" loading="${dentro ? 'eager' : 'lazy'}" scrolling="no" frameborder="0"${dentro ? ' allowfullscreen' : ' tabindex="-1"'}></iframe></div>`; }
  const url = fotoNota(n); if (!url) return placa(n);
  // Si falla el thumbnail de Wikimedia, probar el archivo original en upload.wikimedia.org.
  const alternativa = url.replace(/^https:\/\/thumb\.wikimedia\.org\/wikipedia\/commons\/thumb\/(.+)\/[^/]+(?:\?.*)?$/, 'https://upload.wikimedia.org/wikipedia/commons/$1');
  const fallback = n.imagen.urlFallback || (alternativa !== url ? alternativa : '');
  return `<div class="foto${fotoLlena(n) ? '' : ' marco'}"><img src="${esc(url)}"${srcsetCommons(url)}${fallback ? ` data-fallback="${esc(fallback)}" onerror="var f=this.dataset.fallback;if(f){this.dataset.fallback='';this.removeAttribute('srcset');this.src=f}"` : ''} alt="${esc(EN ? n.titulo : n.imagen.alt || '')}" loading="${dentro ? 'eager' : 'lazy'}"${n.imagen.foco || n.imagen.alto > n.imagen.ancho ? ` style="object-position:${esc(n.imagen.foco || '50% 12%')}"` : ''}></div>`;
}

function pagina({ titulo, descripcion, ruta, activo, cuerpo, extraHead = '', imagen = '' }) {
  const ogImg = imagen ? (imagen.startsWith('/') ? S.url + imagen : imagen) : `${S.url}/og-default.png`;
  const t = titulo ? `${titulo} | ${S.nombre}` : `${S.nombre} | Todo el tenis`;
  const item = (href, txt, clave) => `<a href="${href}"${activo === clave ? ' aria-current="page"' : ''}>${txt}</a>`;
  return `<!doctype html>
<html lang="${EN ? 'en' : 'es-AR'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(t)}</title>
<meta name="description" content="${esc(descripcion || S.descripcion)}">
<link rel="canonical" href="${S.url}${PRE}${ruta === '/' && EN ? '' : ruta}">
<link rel="alternate" hreflang="es" href="${S.url}${ruta}"><link rel="alternate" hreflang="en" href="${S.url}/en${ruta === '/' ? '' : ruta}"><link rel="alternate" hreflang="x-default" href="${S.url}${ruta}">
<meta property="og:title" content="${esc(titulo || S.nombre)}">
<meta property="og:description" content="${esc(descripcion || S.descripcion)}">
<meta property="og:url" content="${S.url}${PRE}${ruta === '/' && EN ? '' : ruta}"><meta property="og:locale" content="${EN ? 'en_US' : 'es_AR'}">
<meta property="og:site_name" content="${esc(S.nombre)}">
<meta property="og:image" content="${esc(ogImg)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${esc(ogImg)}">
<meta name="theme-color" content="#0a1119">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(pelota(26).replace(' aria-hidden="true"', ' xmlns="http://www.w3.org/2000/svg"'))}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:ital,wdth,wght@0,62..125,400..900;1,62..125,400..900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/estilos.css">
<script>window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };</script>
<script defer src="/_vercel/insights/script.js"></script>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-LSMVZJ9WBF"></script>
<script>window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);}
gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500,region:['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IS','IE','IT','LV','LI','LT','LU','MT','NL','NO','PL','PT','RO','SK','SI','ES','SE','GB','CH']});
gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'granted'});
try{var cc=localStorage.getItem('att-cookies');if(cc)gtag('consent','update',{analytics_storage:cc==='si'?'granted':'denied'})}catch(e){}
gtag('js', new Date()); gtag('config', 'G-LSMVZJ9WBF');</script>
<link rel="alternate" type="application/rss+xml" title="${esc(S.nombre)}" href="/rss.xml">
${extraHead}
</head>
<body>
<a class="saltar" href="#contenido">Saltar al contenido</a>
${tira()}
<header class="cab" id="cab">${logo}
<nav id="menu" class="menu-p" aria-label="Principal">${item('/noticias', 'Noticias', 'noticias')}${item('/resultados', 'Resultados', 'resultados')}${item('/torneos', 'Torneos', 'torneos')}${item('/grand-slams', 'Grand Slam', 'grand-slam')}${item('/ranking', 'Ranking', 'ranking')}${item('/calendario', 'Calendario', 'calendario')}</nav>
<div class="util"><a class="icono" data-lang href="${EN ? (ruta === '/404' ? '/' : ruta) : `/en${ruta === '/' || ruta === '/404' ? '' : ruta}`}" hreflang="${EN ? 'es' : 'en'}" lang="${EN ? 'es' : 'en'}" aria-label="${EN ? 'Español' : 'English'}">${EN ? 'ES' : 'EN'}</a><a class="icono" id="abrir-buscar" href="/noticias" aria-label="Buscar"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg></a><button class="icono abrir" type="button" aria-label="${L('Menú', 'Menu')}" aria-expanded="false" aria-controls="menu"><svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M3 7h18M7 12h14M11 17h10"/></svg></button></div></header>
<main id="contenido">
${cuerpo}
</main>
<footer class="pie-s"><img src="/notas/next-gen-atp-finals-2026.jpg" alt="" loading="lazy">
<p class="titulo" aria-hidden="true">A Todo Tenis</p>
<div class="pie-cols"><nav aria-label="Pie"><a href="/acerca">${L('Quién hace este sitio', 'About this site')}</a><a href="/anuncia">${L('Anunciá con nosotros', 'Advertise with us')}</a><a href="/creditos">Créditos de imágenes</a><a href="/privacidad">${L('Privacidad', 'Privacy')}</a></nav>
<nav aria-label="${L('Redes', 'Social media')}"><a href="https://www.instagram.com/atodotenis_web/" target="_blank" rel="noopener">Instagram</a><a href="https://www.tiktok.com/@atodotenis.web" target="_blank" rel="noopener">TikTok</a><a href="https://www.facebook.com/people/A-Todo-Tenis/61596793589235/" target="_blank" rel="noopener">Facebook</a></nav></div>
<p class="pie">© ${new Date().getFullYear()} ${esc(S.nombre)}</p></footer>
<dialog id="buscar" aria-label="${L('Buscador', 'Search')}"><form class="b-c" action="/noticias" method="get" role="search"><input id="q" name="q" type="search" placeholder="${L('Jugador, torneo o noticia', 'Player, tournament or story')}" aria-label="Buscar en el sitio" autocomplete="off"><button class="icono" type="button" data-cerrar aria-label="${L('Cerrar', 'Close')}"><svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19"/></svg></button></form><div class="b-r" id="br"></div></dialog>
<script>
try{var fl={};document.querySelectorAll('time[data-local]').forEach(function(t){var o=JSON.parse(t.getAttribute('data-local'));var k=t.getAttribute('data-local');fl[k]=fl[k]||new Intl.DateTimeFormat('${LOCALE}',o);t.textContent=fl[k].format(new Date(t.getAttribute('datetime')));});}catch(e){}
</script>
<script src="/sitio.js"></script>
${scriptVivo()}
<div id="aviso-cookies" hidden role="dialog" aria-live="polite" aria-label="${EN ? 'Cookie notice' : 'Aviso de cookies'}" style="position:fixed;left:12px;right:12px;bottom:12px;z-index:50;max-width:620px;margin:0 auto;background:#16222f;border-radius:4px;padding:16px 18px;box-shadow:0 10px 30px rgba(0,0,0,.45);font-size:14px;line-height:1.45;color:#E6EBF0">
<p style="margin:0 0 12px">${EN ? 'We use Google Analytics cookies to count visits and improve the site. No personal details are requested.' : 'Usamos cookies de Google Analytics para contar las visitas y mejorar el sitio. No pedimos datos personales.'} <a href="${PRE}/privacidad" style="color:#C6F432;text-decoration:underline">${EN ? 'Learn more' : 'Más información'}</a></p>
<div style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" data-cookies="si" style="background:#C6F432;color:#12161B;border:0;border-radius:2px;padding:9px 16px;font:800 14px Archivo,sans-serif;cursor:pointer">${EN ? 'Accept' : 'Aceptar'}</button><button type="button" data-cookies="no" style="background:transparent;color:#E6EBF0;border:1px solid #7f93a6;border-radius:2px;padding:9px 16px;font:700 14px Archivo,sans-serif;cursor:pointer">${EN ? 'Reject' : 'Rechazar'}</button></div></div>
<script>(function(){var a=document.getElementById('aviso-cookies');if(!a)return;var k='att-cookies';
function guardar(v){try{localStorage.setItem(k,v)}catch(e){}if(window.gtag)gtag('consent','update',{analytics_storage:v==='si'?'granted':'denied'});a.hidden=true}
a.querySelectorAll('[data-cookies]').forEach(function(b){b.addEventListener('click',function(){guardar(b.getAttribute('data-cookies'))})});
document.querySelectorAll('[data-cookies-abrir]').forEach(function(b){b.addEventListener('click',function(e){e.preventDefault();a.hidden=false})});
var elegido=null;try{elegido=localStorage.getItem(k)}catch(e){}
if(!elegido)a.hidden=false})()</script>
</body>
</html>`;
}

// ---------- Partidos ----------
function banderaDe(c) {
  c = (c || '').toLowerCase();
  if (!c || c === 'sin') return '<span class="bandera vacia" aria-hidden="true"></span>';
  if (NEUTRALES.has(c)) return '<span class="bandera neutral" title="Atleta neutral" role="img" aria-label="Atleta neutral">N</span>';
  const iso = IOC_ISO2[c], nombre = esc(nombrePais(c));
  return iso ? `<img class="bandera" src="/banderas/${iso}.svg" width="20" height="15" alt="${nombre}" title="${nombre}" loading="lazy">` : `<span class="pais" title="${nombre}">${esc(c.toUpperCase())}</span>`;
}
// Países de las jugadoras neutrales (o sin dato) según el ranking oficial de la WTA
const PAISES_WTA = leerJSON('data/paises-wta.json', { jugadoras: {} }).jugadoras || {};
const normP = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
// Coincidencia exacta o, si no, por apellido + inicial del nombre (grafías distintas entre fuentes)
const PAISES_WTA_AP = {};
for (const [k, v] of Object.entries(PAISES_WTA)) { const ps = k.split(' '); const clave = `${ps[0][0]} ${ps.at(-1)}`; PAISES_WTA_AP[clave] = PAISES_WTA_AP[clave] && PAISES_WTA_AP[clave] !== v ? 'X' : v; }
function paisWTA(nombre) {
  const k = normP(nombre); if (PAISES_WTA[k]) return PAISES_WTA[k];
  const ps = k.split(' '); const v = PAISES_WTA_AP[`${ps[0]?.[0]} ${ps.at(-1)}`];
  return v && v !== 'X' ? v : null;
}
function paisTag(j) {
  if (j && !Array.isArray(j.paises) && (!j.pais || NEUTRALES.has(String(j.pais).toLowerCase()))) { const c = paisWTA(j.nombre); if (c) j = { ...j, pais: c }; }
  if (Array.isArray(j?.paises)) return j.paises.some(Boolean) ? `<span class="banderas2">${j.paises.map((c) => c ? banderaDe(c) : '<span class="bandera vacia2"></span>').join('')}</span>` : '<span class="bandera vacia" aria-hidden="true"></span>';
  const c = (j?.pais || '').toLowerCase();
  if (c === 'sin') return '<span class="bandera vacia" aria-hidden="true"></span>';
  if (!c) return '<span class="bandera vacia" aria-hidden="true"></span>';
  if (NEUTRALES.has(c)) return '<span class="bandera neutral" title="Atleta neutral" role="img" aria-label="Atleta neutral">N</span>';
  const iso = IOC_ISO2[c];
  const nombre = esc(nombrePais(c));
  if (!iso) return `<span class="pais" title="${nombre}">${esc(c.toUpperCase())}</span>`;
  return `<img class="bandera" src="/banderas/${iso}.svg" width="20" height="15" alt="${nombre}" title="${nombre}" loading="lazy">`;
}
const nombreCorto = (j) => esc(j?.nombre || 'A confirmar');

// Un partido figura "En vivo" solo si el dato es reciente (90 minutos). La página lo vuelve a controlar en el navegador (sitio.js).
const VIVO_MAX = 90 * 60e3;
const estaEnVivo = (p) => p.estado === 'en_vivo' && p.score?.stale !== true && Date.now() - Date.parse(p.visto || 0) <= VIVO_MAX;
function filaPartido(p) {
  const sv = sets(p.score);
  const vivo = estaEnVivo(p);
  const fin = p.confirmado && p.ganador;
  const fila = (j, k) => {
    const gana = fin && p.ganador === k;
    const celdas = sv.map(([a, b]) => { const mio = k === 1 ? a : b, otro = k === 1 ? b : a; return `<i class="${mio > otro ? 'g' : ''}">${mio}</i>`; }).join('');
    return `<div class="fila${gana ? ' gana' : ''}">${paisTag(j)}<span class="n">${nombreCorto(j)}</span><span class="sets">${(vivo || fin) ? celdas : ''}</span></div>`;
  };
  let info = nombreRonda(p.rondaCod, p.ronda);
  if (vivo) info = `<span class="vivo-dot"></span>En vivo · ${info}`;
  else if (p.estado === 'programado' && p.horario) info += ` · ${hora(p.horario, { weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`;
  else if (p.estado === 'cancelado') info += ' · Cancelado';
  else if (!fin && ['finalizado', 'por_confirmar', 'en_vivo'].includes(p.estado)) info += ' · Finalizado (resultado a confirmar)';
  if (p.resultado && p.resultado !== 'completed') info += ` · ${{ retired: 'Retiro', walkover: 'W.O.' }[p.resultado] || p.resultado}`;
  // Partidos de las Finals sin resultado final: el navegador lee el marcador en vivo (rama "vivo") y lo actualiza solo
  const seguir = !fin && !p.dobles && /finals/i.test(`${p.tier || ''} ${p.torneo || ''}`) && !/next ?gen/i.test(p.torneo || '') && ['en_vivo', 'programado', 'por_confirmar', 'finalizado'].includes(p.estado);
  const control = vivo ? ` data-visto="${esc(p.visto)}"` : p.estado === 'programado' && p.horario ? ` data-hora="${esc(p.horario)}"` : '';
  return `<div class="partido"${control}${seguir ? ` data-vivo="${esc(String(p.id))}" data-ronda="${esc(nombreRonda(p.rondaCod, p.ronda))}"` : ''}><div class="ronda">${info}</div>${fila(p.j1, 1)}${fila(p.j2, 2)}</div>`;
}
const scriptVivo = () => `<script>(function(){var ps=document.querySelectorAll('.partido[data-vivo]');if(!ps.length)return;var EN=${EN ? 1 : 0};
function c(s,k){return s.map(function(x){var m=k?x[1]:x[0],o=k?x[0]:x[1];return '<i class="'+(m>o?'g':'')+'">'+m+'</i>'}).join('')}
function t(){if(document.hidden)return;(window.__vivoT&&Date.now()-window.__vivoT<20000?window.__vivoP:(window.__vivoT=Date.now(),window.__vivoP=fetch('https://api.github.com/repos/bohemio89/atodotenis/contents/vivo.json?ref=vivo',{headers:{Accept:'application/vnd.github.raw+json'},cache:'no-store'}).then(function(r){return r.ok?r.json():null}))).then(function(d){
if(!d||Date.now()-Date.parse(d.actualizado)>20*60e3)return;ps.forEach(function(e){var x=d.partidos[e.getAttribute('data-vivo')];if(!x||!x.sets)return;var f=e.querySelectorAll('.fila'),r=e.querySelector('.ronda'),n=e.getAttribute('data-ronda');
f[0].querySelector('.sets').innerHTML=c(x.sets,0);f[1].querySelector('.sets').innerHTML=c(x.sets,1);
if(x.estado==='en_vivo')r.innerHTML='<span class="vivo-dot"></span>'+(EN?'Live':'En vivo')+' · '+n;
else if(x.estado==='terminado'){r.textContent=n+' · '+(EN?'Final':'Finalizado');if(x.ganador)f[x.ganador-1].classList.add('gana')}})}).catch(function(){})}
t();setInterval(t,75000)})()</script>
<script>(function(){var m=document.getElementById('contenido');if(!m||['/','/en','/en/','/index.html','/en/index.html'].indexOf(location.pathname)<0)return;var EN=${EN ? 1 : 0};
function c(s,k){return s.map(function(x){var a=k?x[1]:x[0],o=k?x[0]:x[1];return '<i style="display:inline-block;min-width:22px;text-align:center;font-style:normal;'+(a>o?'color:#C6F432;font-weight:800':'')+'">'+a+'</i>'}).join('')}
function e(t){return String(t||'').replace(/[&<>]/g,function(x){return{'&':'&amp;','<':'&lt;','>':'&gt;'}[x]})}
function t(){if(document.hidden)return;(window.__vivoT&&Date.now()-window.__vivoT<20000?window.__vivoP:(window.__vivoT=Date.now(),window.__vivoP=fetch('https://api.github.com/repos/bohemio89/atodotenis/contents/vivo.json?ref=vivo',{headers:{Accept:'application/vnd.github.raw+json'},cache:'no-store'}).then(function(r){return r.ok?r.json():null}))).then(function(d){
var b=document.getElementById('vivo-finals');if(!d||Date.now()-Date.parse(d.actualizado)>40*60e3){if(b)b.remove();return}
var ids=Object.keys(d.partidos).filter(function(k){var x=d.partidos[k];return x.sets&&x.j1&&(x.estado==='en_vivo'||x.estado==='terminado')});if(!ids.length){if(b)b.remove();return}
if(!b){b=document.createElement('section');b.id='vivo-finals';m.insertBefore(b,m.firstChild)}
b.innerHTML=ids.map(function(k){var x=d.partidos[k],v=x.estado==='en_vivo';return '<div style="font:800 12px Archivo,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:'+(v?'#ff4d4f':'#9aa5b1')+';margin-bottom:8px">'+(v?'● '+(EN?'Live':'En vivo'):(EN?'Final':'Finalizado'))+' · '+e(x.torneo)+'</div>'+
[[x.j1,0],[x.j2,1]].map(function(j){return '<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;font-size:16px'+(x.ganador===j[1]+1?';font-weight:800':'')+'"><span>'+e(j[0])+(v&&x.saca===j[1]+1?' <span style="color:#C6F432">●</span>':'')+'</span><span>'+c(x.sets,j[1])+(v&&x.puntos?'<i style="display:inline-block;min-width:34px;text-align:right;font-style:normal;color:#9aa5b1">'+e(x.puntos[j[1]])+'</i>':'')+'</span></div>'}).join('')}).join('<hr style="border:0;border-top:1px solid #2b3540;margin:10px 0">')+
'<div style="font-size:12px;color:#9aa5b1;margin-top:8px">'+(EN?'Updated every few minutes':'Se actualiza cada pocos minutos')+'</div>'}).catch(function(){})}
t();setInterval(t,75000)})()</script>`;

function porTorneo(lista, max = 999, ordenarPorFecha = false) {
  const grupos = new Map();
  for (const p of lista) {
    const k = p.torneo || 'Otros';
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push(p);
  }
  const NIVEL = { grand_slam: 0, atp_finals: 0, wta_finals: 0, davis_cup: 1, bjk_cup: 1, atp_1000: 2, wta_1000: 2, atp_500: 3, wta_500: 3, atp_250: 4, wta_250: 4 };
  const orden = (ps) => { const p = ps[0]; const n = NIVEL[p.tier] ?? (['atp', 'wta'].includes(tourBase(p.tour)) ? 5 : 8); return n * 10 + (ps.every((x) => x.dobles) ? 5 : 0); };
  let total = 0;
  const fechaMasReciente = (ps) => ps.reduce((maxFecha, p) => Math.max(maxFecha, Date.parse(p.horario || '') || 0), 0);
  return [...grupos.values()].sort((a, b) => ordenarPorFecha
    ? fechaMasReciente(b) - fechaMasReciente(a)
    : orden(a) - orden(b)).map((ps) => {
    if (total >= max) return '';
    const vis = ps.slice(0, Math.max(0, max - total)); total += vis.length;
    const p = ps[0];
    return `<div class="grupo"><div class="grupo-tit">${esc(nombreTorneo(p.torneo))}<span>${esc(nombreCategoria(p.tier, p.tour, p.torneo))}</span></div><div class="rgrid">${vis.map(filaPartido).join('')}</div></div>`;
  }).join('');
}

// "Juan Pablo Ficovich" -> "J. P. Ficovich"; "Alejandro Davidovich Fokina" -> "A. Davidovich Fokina"
const SEGUNDOS = /^(pablo|carlos|luis|manuel|mart[ií]n|ignacio|emanuel|sebasti[aá]n|antonio|jos[eé]|cruz|andr[eé]s|agust[ií]n|eduardo|alejandro|mar[ií]a|victor|v[ií]ctor|hugo|david|joaqu[ií]n|andrea|pierre|jan|nadine)$/i;
const corto = (j) => { const n = String(j?.nombre || '').trim(), w = n.split(/\s+/); if (n.includes('/') || w.length < 2) return n; return w.length > 2 && SEGUNDOS.test(w[1]) ? `${w[0][0]}. ${w[1][0]}. ${w[2]}` : `${w[0][0]}. ${w.slice(1).join(' ')}`; };
// Tira de arriba: partidos en vivo o, si no hay, el torneo que terminó último (primero la final)
function tira() {
  const vivos = enVivo.filter((p) => !p.dobles), base = vivos.length ? vivos : terminados.filter((p) => !p.dobles); if (!base.length) return '';
  const ORD = ['F', 'SF', 'QF', 'R16', 'R32', 'R64', 'R128'], pos = (p) => (ORD.indexOf(p.rondaCod) + 99) % 99;
  const tor = base[0].torneo, ps = (vivos.length ? vivos : base.filter((p) => p.torneo === tor).sort((a, b) => pos(a) - pos(b))).slice(0, 8);
  const fila = (p, k) => { const j = k === 1 ? p.j1 : p.j2; return `<p${p.ganador === k ? ' class="g"' : ''}>${paisTag(j)}<span class="tn1">${esc(corto(j))}</span><span class="num">${sets(p.score).map((s) => s[k - 1]).join('')}</span></p>`; };
  return `<section class="tira"${vivos.length ? ` data-visto="${esc(vivos.map((p) => p.visto).sort().pop())}"` : ''} aria-label="${vivos.length ? L('Partidos en vivo', 'Live matches') : L('Últimos resultados', 'Latest results')}"><a class="tira-tor" href="/resultados"><strong>${vivos.length ? `<span class="vivo-dot"></span>${L('En vivo', 'Live')}` : esc(nombreTorneo(tor))}</strong><span>${vivos.length ? `${vivos.length} ${vivos.length === 1 ? L('partido', 'match') : L('partidos', 'matches')}` : esc(nombreCategoria(base[0].tier, base[0].tour, tor))}</span></a><button type="button" class="tira-f" data-ir="-1" aria-label="${L('Resultados anteriores', 'Previous results')}" hidden><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><ul>${ps.map((p) => `<li>${p.ganador === 2 ? fila(p, 2) + fila(p, 1) : fila(p, 1) + fila(p, 2)}</li>`).join('')}</ul><button type="button" class="tira-f" data-ir="1" aria-label="${L('Más resultados', 'More results')}" hidden><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></section>`;
}
// Los dobles de Challenger no se muestran (decisión editorial)
const visibles = partidos.filter((p) => !p.clasificacion && tourBase(p.tour) && !(p.dobles && tourBase(p.tour) === 'challenger'));
const enVivo = visibles.filter(estaEnVivo);
const terminados = visibles.filter((p) => p.confirmado && p.ganador).sort((a, b) => String(b.horario).localeCompare(String(a.horario)));
const proximos = visibles.filter((p) => p.estado === 'programado' && p.horario && new Date(p.horario).getTime() >= Date.now()).sort((a, b) => String(a.horario).localeCompare(String(b.horario)));
const conArg = (p) => [p.j1, p.j2].some((j) => j?.pais === ARG);

const RONDAS_O = ['F', 'SF', 'QF', 'RR', 'R16', 'R32', 'R64', 'R128'];
function gruposResultados(lista) {
  const g = new Map(); for (const p of lista) { const k = `${p.torneo}|${p.tier}|${tourBase(p.tour)}`; if (!g.has(k)) g.set(k, []); g.get(k).push(p); }
  const ult = (ps) => Math.max(...ps.map((p) => Date.parse(p.horario || '') || 0));
  return [...g.values()].sort((a, b) => ult(b) - ult(a));
}
const torneoDe = (ps) => T.todos.find((x) => x.ms.some((m) => ps.some((y) => y.id === m.id)));
// Sin partidos (por ejemplo, entre temporadas): se dice y se muestra qué viene y qué fue lo último
function sinPartidos(cual) {
  const hoy = new Date().toISOString().slice(0, 10), lista = (['atp', 'wta'].flatMap((c) => CAL2027[c].map((x) => ({ ...x, c: c.toUpperCase() }))).filter((x) => x.fecha >= hoy).sort((a, b) => a.fecha.localeCompare(b.fecha)));
  const g = []; for (const x of lista) { const y = g.find((z) => z.torneo === x.torneo && Math.abs(Date.parse(z.fecha) - Date.parse(x.fecha)) < 5 * 864e5); if (y) y.c = 'ATP y WTA'; else g.push(x); }
  const prox = `<ul class="prox">${g.slice(0, cual === 'v' ? 3 : 8).map((x) => `<li class="b-${esc(x.sup)}"><b class="cond">${esc(x.torneo)}</b><span>${esc(x.sede)}<small>${esc(x.categoria)}, ${EN ? x.c.replace(' y ', ' and ') : x.c}</small></span><time datetime="${x.fecha}">${largo(x.fecha)}</time></li>`).join('')}</ul>`;
  const vis = new Set(), fins = terminados.filter((p) => p.rondaCod === 'F' && !p.dobles && !vis.has(p.torneo) && vis.add(p.torneo)).slice(0, 3);
  return `<div class="sinp"><h2 class="cond">${cual === 'v' ? L('Ahora no hay partidos en juego', 'No matches in play right now') : L('Todavía no hay partidos programados', 'No matches scheduled yet')}</h2><p>${cual === 'v' ? L('Cuando empiece alguno, el marcador aparece acá.', 'When one starts, the score will show up here.') : L('Los horarios aparecen acá cuando se confirman. Mientras tanto, esto es lo que viene.', 'Times appear here once they are confirmed. In the meantime, here is what is coming up.')}</p>
<h3 class="rn">${L('Próximas fechas grandes', 'Big dates ahead')}</h3>${prox}<a class="mas" href="/calendario">${L('Calendario completo', 'Full calendar')}</a>${cual === 'v' && fins.length ? `<h3 class="rn">${L('Las últimas finales', 'Latest finals')}</h3><div class="rgrid">${fins.map((p) => filaPartido(p).replace(/<div class="ronda">[^<]*/, `<div class="ronda">${esc(nombreTorneo(torneoDe([p])?.nombre || p.torneo))}`)).join('')}</div>` : ''}</div>`;
}
function resultadosPorTorneo(lista) {
  const gs = gruposResultados(lista);
  const panel = (ps, i) => {
    const p = ps[0], t = torneoDe(ps), enCuadro = (x) => !x.dobles && RONDAS_O.includes(x.rondaCod) && x.rondaCod !== 'RR';
    const conCuadro = !!t && t.singles.filter(enCuadro).length > 3, resto = ps.filter((x) => !conCuadro || !enCuadro(x)), rs = [...new Set(resto.map((x) => x.rondaCod))].sort((a, b) => (RONDAS_O.indexOf(a) + 99) % 99 - (RONDAS_O.indexOf(b) + 99) % 99);
    return `<div id="rt-${i}"${i ? ' class="oculto"' : ''}><div class="rh"><h2 class="cond">${esc(nombreTorneo(t?.nombre || p.torneo))}</h2><span>${esc(nombreCategoria(p.tier, p.tour, p.torneo))}</span>${t ? `<a class="mas" href="/torneo/${t.slug}">${L('Ver el torneo', 'Tournament page')}</a>` : ''}</div>${conCuadro ? T.htmlCuadro(t.singles.filter(enCuadro), `rq${i}`, t.deMujeres ? 'Campeona' : 'Campeón') : ''}${rs.map((r) => { const xs = resto.filter((x) => x.rondaCod === r); return `<h3 class="rn">${esc(nombreRonda(r, xs[0].ronda))}</h3><div class="rgrid">${xs.map((x) => { const nr = nombreRonda(x.rondaCod, x.ronda); return filaPartido(x).replace(`<div class="ronda">${nr}</div>`, '').replace(`<div class="ronda">${nr} · `, '<div class="ronda">'); }).join('')}</div>`; }).join('')}</div>`;
  };
  return `<div class="rcols"><div class="rt" role="group" aria-label="Torneo">${gs.map((ps, i) => `<button type="button" data-v="rt-${i}" aria-pressed="${!i}">${esc(nombreTorneo(torneoDe(ps)?.nombre || ps[0].torneo))}<small>${esc(nombreCategoria(ps[0].tier, ps[0].tour, ps[0].torneo))}</small></button>`).join('')}</div><div class="rds">${gs.map(panel).join('')}</div></div>`;
}
function panelResultados() {
  const vivo = enVivo.length > 0, tab = (k, t, sel) => `<button role="tab" id="res-t-${k}" aria-controls="res-${k}" aria-selected="${sel}">${t}</button>`;
  const cont = (k, html, vacio, sel) => `<div id="res-${k}" role="tabpanel" aria-labelledby="res-t-${k}"${sel ? '' : ' class="oculto"'}>${html || `<p class="vacio">${vacio}</p>`}</div>`;
  return `<div data-tabs><div class="filtros" role="tablist">${tab('v', 'En vivo', vivo)}${tab('r', 'Resultados', !vivo)}${tab('p', 'Próximos', false)}</div>${cont('v', enVivo.length ? porTorneo(enVivo) : sinPartidos('v'), '', vivo)}${cont('r', terminados.length ? resultadosPorTorneo(terminados) : '', 'Todavía no hay resultados confirmados.', !vivo)}${cont('p', proximos.length ? porTorneo(proximos) : sinPartidos('p'), '', false)}</div>`;
}

// ---------- Ranking ----------
const avatarDe = (nombre) => avatares[nombre] || avatares[String(nombre).normalize('NFD').replace(/[\u0300-\u036f]/g, '')];
const grande = (url, w = 500) => String(url).replace(/\/\d+px-/, `/${w}px-`);
const retrato = (nombre, w) => { const a = avatarDe(nombre); return a?.url ? `<img src="${esc(grande(a.url, w))}" alt="" loading="lazy" style="object-position:${esc(a.foco || 'center 20%')}" data-fallback="${esc(a.url)}" onerror="var f=this.dataset.fallback;if(f){this.dataset.fallback='';this.src=f}else this.remove()">` : ''; };
const credRetratos = (ns) => { const c = [...new Set(ns.map(avatarDe).filter((a) => a?.url && a.autor).map((a) => `${a.autor} (${a.licencia || 'CC'})`))]; return c.length ? `<p class="pie">${L('Fotos', 'Photos')}: ${esc(c.join(', '))}, vía Wikimedia Commons</p>` : ''; };
const rankingDe = (tour) => Object.values(jugadores.lista)
  .filter((j) => j.tour === tour && Number.isInteger(Number(j.ranking)) && Number(j.ranking) > 0)
  .sort((a, b) => Number(a.ranking) - Number(b.ranking));
// Flecha y puestos que subió o bajó (si coincide con la dirección que informa la API)
function movimiento(j) {
  const c = Number(j.cambio) || 0;
  const dir = c > 0 ? 'up' : c < 0 ? 'down' : j.mov === 'up' ? 'up' : j.mov === 'down' ? 'down' : '';
  if (!dir) return '<span class="mov" aria-label="sin cambios"></span>';
  const n = c && ((c > 0) === (dir === 'up')) ? Math.abs(c) : null;
  const txt = dir === 'up' ? 'subió' : 'bajó';
  return `<span class="mov ${dir}" aria-label="${txt}${n ? ` ${n} ${n === 1 ? 'puesto' : 'puestos'}` : ''}">${dir === 'up' ? '▲' : '▼'}${n ? `<small>${n}</small>` : ''}</span>`;
}
const pts = (j) => (j.puntos ?? '').toLocaleString(LOCALE);
function topRanking(tour) {
  return `<div class="top">${rankingDe(tour).slice(0, 5).map((j, i) => `<button type="button" class="jug" aria-expanded="${!i}">${retrato(j.nombre)}<span class="pos">${j.ranking}</span><span class="dat"><strong>${esc(j.nombre)}</strong><span>${paisTag(j)}${pts(j)} ${L('puntos', 'points')}</span></span></button>`).join('')}</div>`;
}
const filaRk = (j, mx, top) => `<li${top ? ' data-top hidden' : ''} style="--p:${((j.puntos || 0) / mx).toFixed(4)}"><b>${j.ranking}</b>${paisTag(j)}<span>${esc(j.nombre)}${movimiento(j)}</span><span>${pts(j)}</span></li>`;
const tabsTour = (id) => `<div class="sel" role="tablist"><button role="tab" id="${id}-ta" aria-controls="${id}-a" aria-selected="true">ATP</button><button role="tab" id="${id}-tw" aria-controls="${id}-w" aria-selected="false">WTA</button></div>`;
const porTour = (id, f) => `<div id="${id}-a" role="tabpanel" aria-labelledby="${id}-ta">${f('atp')}</div><div id="${id}-w" role="tabpanel" aria-labelledby="${id}-tw" class="oculto">${f('wta')}</div>`;
const VACIO_RK = '<p class="vacio">Ranking no disponible todavía.</p>';

// ---------- Notas ----------
const fechaCorta = (iso) => fechaArg(iso, { day: 'numeric', month: 'short', year: 'numeric' });
const ORIG = Object.fromEntries(notasES.map((n) => [n.slug, n]));
for (const n of notas) { n.es = ORIG[n.slug]?.titulo; n.esb = ORIG[n.slug]?.bajada; n.cat0 = ORIG[n.slug]?.categoria || n.categoria; }
const fechaLarga = (iso) => fechaArg(iso, { day: 'numeric', month: 'long', year: 'numeric' });
const fechaHora = (iso) => fechaArg(iso, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
// Temas del filtro de Noticias (se leen de la categoría en español)
const TEMAS = [['slam', 'Grand Slam', /Grand Slam|Australia|Roland|Wimbledon|US Open|Estados Unidos/i], ['atp', 'ATP', /^ATP( \d+)?$|Ranking|Masters/i], ['wta', 'WTA', /WTA/i], ['finals', 'Finals', /Finals/i], ['davis', L('Copa Davis', 'Davis Cup'), /Davis|Billie/i], ['historia', L('Historia', 'History'), /Historia/i]];
const temasDe = (n) => TEMAS.filter(([, , re]) => re.test(n.cat0 || '')).map(([k]) => k).join(' ');
const tarjeta = (n, cl = '', extra = '') => `<article class="nota ${cl}"${extra}><a href="/nota/${n.slug}">${imagenNota(n)}<div><h3 class="cond">${esc(n.titulo)}</h3><p class="baj">${esc(n.bajada)}</p><span class="pie">${fechaLarga(n.fecha)}</span></div></a></article>`;
const solo = (n) => `<article class="nota solo"><a href="/nota/${n.slug}"><h3 class="cond">${esc(n.titulo)}</h3><span class="pie">${fechaLarga(n.fecha)}</span></a></article>`;
const cabeza = (t, p = '', img = '', pos = '50% 40%') => `<header class="phead">${img ? `<img src="${img}" alt="" style="object-position:${pos}">` : ''}<h1 class="titulo">${t}</h1>${p ? `<p>${p}</p>` : ''}</header>`;

// ---------- Finals de fin de temporada y calendario 2027 ----------
const FINALES = leerJSON('content/finales.json', { eventos: [] }).eventos || [];
const CAL2027 = leerJSON('content/calendario-2027.json', { atp: [], wta: [] });
const MESES_C = EN ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] : ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const fechaC = (iso) => { const [, m, d] = iso.split('-').map(Number); return EN ? `${MESES_C[m - 1]} ${d}` : `${d} ${MESES_C[m - 1]}`; };
const enX = (o, k) => (EN && o[`${k}_en`]) || o[k];
const normN = (x) => String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const mismoJugador = (a, b) => { a = normN(a); b = normN(b); return a === b || (a.split(' ').pop() === b.split(' ').pop() && a[0] === b[0]); };
const datosJugador = (nombre) => Object.values(jugadores.lista || {}).find((j) => mismoJugador(j.nombre, nombre)) || { nombre };
function eventoActivo(hoy = new Date()) {
  const d = hoy.toISOString().slice(0, 10);
  const menos = (iso, dias) => new Date(new Date(iso).getTime() - dias * 864e5).toISOString().slice(0, 10);
  return FINALES.filter((e) => d >= menos(e.desde, 10) && d <= e.hasta);
}
function partidosDeEvento(e) {
  const re = new RegExp(e.regexTorneo || 'finals', 'i');
  return partidos.filter((p) => !p.dobles && re.test(p.torneo || '') && (p.tour || '').replace(/_doubles$/, '') === e.tour);
}
function gruposDeEvento(e) {
  if (e.grupos?.length) return e.grupos;
  // Sin sorteo cargado: se deducen de los cruces de la fase de grupos (quienes se enfrentan están en el mismo grupo)
  const lista = e.clasificados || [];
  const id = new Map(lista.map((n, k) => [n, k]));
  for (const p of partidosDeEvento(e)) {
    if (p.rondaCod && p.rondaCod !== 'RR') continue;
    const a = lista.find((n) => mismoJugador(n, p.j1?.nombre)), b = lista.find((n) => mismoJugador(n, p.j2?.nombre));
    if (!a || !b || id.get(a) === id.get(b)) continue;
    const viejo = id.get(b), nuevo = id.get(a);
    for (const [n, v] of id) if (v === viejo) id.set(n, nuevo);
  }
  const comp = {};
  for (const n of lista) (comp[id.get(n)] ||= []).push(n);
  const gs = Object.values(comp).filter((g) => g.length === 4);
  return gs.length === 2 ? gs.map((jug, i) => ({ nombre: `Grupo ${i + 1}`, jugadores: jug })) : [];
}
function bloqueFinales() {
  const evs = eventoActivo();
  if (!evs.length) return '';
  return evs.map((e) => {
    const ps = partidosDeEvento(e).filter((p) => p.estado === 'finalizado' && p.ganador);
    const fila = (nombre) => {
      const j = datosJugador(nombre);
      let g = 0, pe = 0;
      for (const p of ps) {
        if (p.rondaCod && p.rondaCod !== 'RR') continue;
        const lado = mismoJugador(p.j1?.nombre, nombre) ? 1 : mismoJugador(p.j2?.nombre, nombre) ? 2 : 0;
        if (!lado) continue;
        if (p.ganador === lado) g++; else pe++;
      }
      return { j, g, pe };
    };
    const grupos = gruposDeEvento(e);
    const tabla = (gr) => {
      const filas = gr.jugadores.map(fila).sort((a, b) => (gr.suplentes?.includes(a.j.nombre) ? 1 : 0) - (gr.suplentes?.includes(b.j.nombre) ? 1 : 0) || b.g - a.g || a.pe - b.pe);
      return `<div class="fin-grupo"><h4>${esc(gr.nombre)}</h4>${filas.map((f) => `<div class="fin-fila"><span class="fin-j">${paisTag(f.j)}${esc(f.j.nombre)}</span><span class="fin-r">${f.g}-${f.pe}</span></div>`).join('')}</div>`;
    };
    const cuerpo = grupos.length
      ? `<div class="fin-grupos">${grupos.map(tabla).join('')}</div><p class="meta fin-ayuda">Partidos ganados y perdidos en la fase de grupos. Avanzan las dos primeras de cada grupo.</p>`
      : `<div class="fin-grupo"><h4>Clasificados</h4>${(e.clasificados || []).map((n) => `<div class="fin-fila"><span class="fin-j">${paisTag(datosJugador(n))}${esc(n)}</span></div>`).join('')}</div>${e.sorteo ? `<p class="meta fin-ayuda">${esc(enX(e, 'sorteo'))}</p>` : ''}`;
    const [, , d1] = e.desde.split('-').map(Number), [, m2, d2] = e.hasta.split('-').map(Number);
    return `<div class="panel fin"><div class="fin-cab"><span class="etq">${e.tour.toUpperCase()}</span><h3>${esc(e.nombre)}</h3><span class="meta">${esc(enX(e, 'sede'))} · ${EN ? `${['January','February','March','April','May','June','July','August','September','October','November','December'][m2 - 1]} ${d1}–${d2}` : `del ${d1} al ${d2} de ${['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'][m2 - 1]}`}</span></div>
${e.nota ? `<p class="fin-nota">${esc(enX(e, 'nota'))}</p>` : ''}${cuerpo}</div>`;
  }).join('');
}
const MES_L = EN ? ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] : ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const largo = (iso) => { const [, m, d] = iso.split('-').map(Number); return EN ? `${MES_L[m - 1]} ${d}` : `${d} de ${MES_L[m - 1]}`; };
function calendario2027() {
  const hoy = new Date().toISOString().slice(0, 10);
  const lista = (arr) => {
    const g = {}; for (const x of arr) (g[x.fecha.slice(0, 7)] ??= []).push(x);
    return Object.entries(g).map(([m, xs]) => `<section class="mes"><h3 class="cond">${((s) => s[0].toUpperCase() + s.slice(1))(MES_L[+m.slice(5) - 1])}</h3><ul>${xs.map((x) => `<li class="b-${esc(x.sup)}${x.categoria === 'Grand Slam' ? ' grande' : ''}"><b class="dd cond">${+x.fecha.slice(8)}</b><strong>${esc(x.torneo)}</strong><span>${esc(x.sede)}, ${esc(x.categoria)}</span></li>`).join('')}</ul></section>`).join('');
  };
  // Grand Slam arriba: fecha de inicio del calendario ATP (cuadro principal) y cuánto falta
  const faltan = (iso) => Math.ceil((Date.parse(iso) - Date.parse(hoy)) / 864e5);
  const gs = CAL2027.atp.filter((x) => x.categoria === 'Grand Slam');
  const prox = gs.find((x) => faltan(x.fecha) > 0);
  const busca = (re) => CAL2027.atp.find((x) => re.test(x.torneo));
  const preg = [
    [EN ? 'When does the 2027 tennis season start?' : '¿Cuándo empieza la temporada de tenis 2027?', CAL2027.atp[0] && (EN ? `With the ${CAL2027.atp[0].torneo}, from ${largo(CAL2027.atp[0].fecha)} in ${CAL2027.atp[0].sede}.` : `Con la ${CAL2027.atp[0].torneo}, desde el ${largo(CAL2027.atp[0].fecha)} en ${CAL2027.atp[0].sede}.`)],
    [EN ? 'When are the 2027 Grand Slams?' : '¿Cuándo son los Grand Slam 2027?', gs.length && (EN ? gs.map((x) => `${x.torneo}: ${largo(x.fecha)}`).join('; ') + '.' : gs.map((x) => `${x.torneo}: ${largo(x.fecha)}`).join('; ') + '.')],
    [EN ? 'When is the 2027 Argentina Open?' : '¿Cuándo se juega el Argentina Open 2027?', busca(/Argentina Open/) && (EN ? `From ${largo(busca(/Argentina Open/).fecha)}, in Buenos Aires.` : `Desde el ${largo(busca(/Argentina Open/).fecha)}, en Buenos Aires.`)],
    [EN ? 'When are the 2027 ATP Finals?' : '¿Cuándo son las ATP Finals 2027?', busca(/ATP Finals/) && (EN ? `From ${largo(busca(/ATP Finals/).fecha)}, in Italy.` : `Desde el ${largo(busca(/ATP Finals/).fecha)}, en Italia.`)],
  ].filter((x) => x[1]);
  return `${cabeza(EN ? '2027 tennis calendar' : 'Calendario de tenis 2027', prox ? (EN ? `${esc(prox.torneo)} starts on ${largo(prox.fecha)}: ${faltan(prox.fecha)} days to go.` : `Para el ${esc(prox.torneo)} faltan ${faltan(prox.fecha)} días. Empieza el ${largo(prox.fecha)}.`) : '')}
<div class="pag">${CLAVE}${temporada(CAL2027.atp, esc, largo)}
<div data-tabs><div class="filtros" role="tablist"><button role="tab" id="cal-ta" aria-controls="cal-a" aria-selected="true">ATP</button><button role="tab" id="cal-tw" aria-controls="cal-w" aria-selected="false">WTA</button></div>
<div id="cal-a" role="tabpanel" aria-labelledby="cal-ta">${lista(CAL2027.atp)}</div><div id="cal-w" role="tabpanel" aria-labelledby="cal-tw" class="oculto">${lista(CAL2027.wta)}</div></div>
<p class="pie">${EN ? 'ATP: start date of each event. WTA: week in which it is played. Source: official ATP and WTA calendars. Subject to change.' : 'ATP: fecha de inicio de cada torneo. WTA: semana en que se juega. Fuente: calendarios oficiales de la ATP y la WTA. Sujeto a cambios.'}</p>
<section class="preg"><h2 class="titulo chico">${EN ? 'Frequently asked questions' : 'Preguntas frecuentes'}</h2>${preg.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}</section></div>`;
}

// Portada: las cinco notas más nuevas para elegir y, debajo, las cinco siguientes. Siempre por fecha.
function hero() {
  const hs = notas.slice(0, 5); if (!hs.length) return cabeza(L('Todo el tenis, en un solo lugar', 'All the tennis, in one place'));
  const cred = (n) => n.imagen?.credito && !gettySrc(n.getty) ? `${L('Foto', 'Photo')}: ${creditoCorto(n)}` : '';
  // Las fotos con el protagonista a la derecha entran completas; el resto se corre para dejar lugar al título
  const toma = (n, i) => `<div class="toma ${fotoLlena(n) ? ({ derecha: '', centro: 'amp' }[n.imagen.posicion] ?? 'der') : `gt tono-${supNota(n)}`}${i ? '' : ' on'}">${fotoLlena(n) ? imagenNota(n, !i) : LINEAS + imagenNota(n, !i)}</div>`;
  const mini = (n) => gettySrc(n.getty) ? `<span class="mini"><iframe src="${esc(gettySrc(n.getty))}" title="" tabindex="-1" loading="lazy" scrolling="no"></iframe></span>` : fotoNota(n) ? `<img src="${esc(fotoNota(n))}" alt="" loading="lazy">` : `<span class="mini tono-${supNota(n)}">${LINEAS}</span>`;
  const datos = hs.map((n) => ({ t: conGrafia(n.titulo), b: conGrafia(n.bajada), f: fechaHora(n.fecha), k: cred(n).replace(', vía Wikimedia Commons', L(', vía Wikimedia Commons', ', via Wikimedia Commons')) }));
  return `<section class="hero" aria-label="Destacadas"><div id="tomas">${hs.map(toma).join('')}</div>
<div class="hero-txt"><a id="h-link" href="/nota/${hs[0].slug}"><h1 class="cond" id="h-tit">${esc(hs[0].titulo)}</h1></a><p id="h-baj">${esc(hs[0].bajada)}</p><p class="fec" id="h-fec">${fechaHora(hs[0].fecha)}</p><a class="leer" id="h-leer" href="/nota/${hs[0].slug}">${L('Leer la nota', 'Read the story')}</a></div>
<p class="cred pie" id="h-cred">${esc(cred(hs[0]))}</p>
<div class="riel" id="riel">${hs.map((n, i) => `<a href="/nota/${n.slug}"${i ? '' : ' class="on"'}>${mini(n)}<span class="rt3">${esc(n.titulo)}</span></a>`).join('')}</div><script type="application/json" id="historias">${JSON.stringify(datos).replace(/</g, '\\u003c')}</script></section>`;
}
function masNoticias() {
  const r = notas.slice(5, 10); if (!r.length) return '';
  return `<section class="sec" id="noticias"><div class="cabsec"><h2 class="titulo">Más noticias</h2><a class="mas" href="/noticias">${L('Todas las noticias', 'All news')}</a></div><div class="notas">${tarjeta(r[0], 'n1')}<div class="lado">${r.slice(1, 3).map((n) => tarjeta(n, 'nh')).join('')}${r.slice(3).map(solo).join('')}</div></div></section>`;
}

function escribir(rel, html) { if (EN && rel.endsWith('.html')) html = traducirHTML(html); if (rel.endsWith('.html') || rel.endsWith('.xml')) html = conGrafia(html); const p = path.join(DIST, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, html); }

// ---------- Páginas ----------
const T = generarTorneos({ torneos, partidos: visibles, esc, paisTag, filaPartido, hora, pagina, escribir: (rel, html) => escribir(rel, html), cancha, ARG, cabeza, LINEAS, fotoDe: (n) => { const a = avatarDe(n); return a?.url ? [a.url, a.foco || 'center 20%'] : ''; } });
const GS = generarGrandSlams({ datos: leerJSON('content/grand-slams.json', { torneos: [] }), rankingDe, partidos, esc, paisTag, pagina, escribir: (rel, html) => escribir(rel, html), cancha, htmlCuadro: T.htmlCuadro, cabeza, retrato, credRetratos, LINEAS });
const torneosEnJuego = T.lista.filter((t) => t.enJuego).slice(0, 8);

// "Un día como hoy": efemérides verificadas (content/efemerides.json) + campeones que registra el sitio.
// Se elige en el navegador según la fecha local de cada visitante.
function recuadroEfemeride() {
  const base = leerJSON('content/efemerides.json', { items: [] }).items || [];
  const coma = (m) => { const s = String(m || '').split(' ').filter(Boolean); return s.length > 1 ? `${s.slice(0, -1).join(', ')} y ${s.at(-1)}` : s[0] || ''; };
  const auto = [];
  for (const t of Object.values(torneos)) {
    if (!/^(atp|wta)$/.test(t.tour)) continue;
    // Solo títulos significativos: Grand Slam, Finals y Masters/WTA 1000
    if (!/^(grand_slam|atp_1000|wta_1000|atp_finals|wta_finals|finals)$/.test(t.meta?.categoria || '') && !/finals/i.test(t.nombre)) continue;
    for (const [anio, c] of Object.entries(t.campeones || {})) {
      const s = c.singles; if (!s?.fecha || !s.campeon) continue;
      if (EN) { auto.push({ fecha: s.fecha.slice(0, 10), texto: `${s.campeon} won the ${nombreTorneo(t.nombre)} title${s.finalista ? `, beating ${s.finalista} in the final` : ''}${s.marcador ? ` ${String(s.marcador).split(' ').filter(Boolean).join(', ')}` : ''}.` }); continue; }
      auto.push({ fecha: s.fecha.slice(0, 10), texto: `${s.campeon} se quedaba con el título en ${nombreTorneo(t.nombre)}${s.finalista ? ` tras vencer en la final a ${s.finalista}` : ''}${s.marcador ? ` por ${coma(s.marcador)}` : ''}.`, fuente: 'Resultados de A Todo Tenis' });
    }
  }
  const items = [...base.map((x) => EN ? { fecha: x.fecha, texto: x.texto_en } : x), ...auto].filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x.fecha) && x.texto);
  if (!items.length) return '';
  return `<section class="efem" id="efem" hidden><h2 class="efem-tit">Un día como hoy</h2><p class="efem-txt"></p></section>
<script type="application/json" id="efem-datos">${JSON.stringify(items).replace(/</g, '\\u003c')}</script>
<script>(function(){try{var d=JSON.parse(document.getElementById('efem-datos').textContent),h=new Date(),hoy=new Date(h.getFullYear(),h.getMonth(),h.getDate()),el=document.getElementById('efem');
var md=function(f){return f.slice(5)},clave=function(x){return String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')},pas=function(e){return +e.fecha.slice(0,4)<hoy.getFullYear()};
var cand=d.filter(function(e){return md(e.fecha)===clave(hoy)&&pas(e)});
if(!cand.length)return;var nDia=Math.floor((hoy-new Date(hoy.getFullYear(),0,0))/864e5),e=cand[nDia%cand.length],p=e.fecha.split('-'),f=new Date(+p[0],+p[1]-1,+p[2]),txt=${EN ? `f.toLocaleDateString('en-US',{month:'long',day:'numeric'})+', '+p[0]` : `f.toLocaleDateString('es-AR',{day:'numeric',month:'long'})+' de '+p[0]`};
el.querySelector('.efem-tit').textContent='${EN ? 'On this day' : 'Un día como hoy'}';
el.querySelector('.efem-txt').textContent=${EN ? `'On '+txt+': '+e.texto` : `'Un día como hoy, '+txt+', '+e.texto`};
el.hidden=false;}catch(_){}})();</script>`;
}

const nombresTop = (tour) => rankingDe(tour).slice(0, 5).map((j) => j.nombre);
escribir('index.html', pagina({ ruta: '/', activo: 'inicio', cuerpo: `${hero()}
<section id="vivo-finals" class="vivo-f"></section>
${eventoActivo().length ? `<section class="sec"><div class="cabsec"><h2 class="titulo">Finals ${new Date().getFullYear()}</h2></div>${bloqueFinales()}</section>` : ''}
${masNoticias()}
${torneosEnJuego.length ? `<section class="sec"><div class="cabsec"><h2 class="titulo">Torneos en juego</h2><a class="mas" href="/torneos">Ver todos</a></div><ul class="tl">${torneosEnJuego.slice(0, 5).map(T.cardTorneo).join('')}</ul></section>` : ''}
${proximos.some((p) => !p.dobles) ? `<section class="sec"><div class="cabsec"><h2 class="titulo">Próximos partidos</h2><a class="mas" href="/resultados">Ver todos</a></div>${porTorneo(proximos.filter((p) => !p.dobles), 9)}</section>` : ''}
<section class="sec" id="ranking" data-tabs><div class="cabsec"><h2 class="titulo">${L('<span data-con="rk-a">Los que mandan</span><span data-con="rk-w" class="oculto">Las que mandan</span>', 'The ones on top')}</h2>${tabsTour('rk')}</div>
${porTour('rk', (t) => rankingDe(t).length ? `${topRanking(t)}<ol class="resto" start="6">${rankingDe(t).slice(5, 10).map((j) => `<li><b>${j.ranking}</b><span>${esc(j.nombre)}</span><span>${pts(j)}</span></li>`).join('')}</ol>${credRetratos(nombresTop(t))}` : VACIO_RK)}
<a class="mas suelto" href="/ranking">${L('Ranking completo', 'Full rankings')}</a></section>
<section class="sec" id="temporada"><div class="cabsec"><h2 class="titulo">${L('Cuatro piques hasta noviembre', 'Four bounces to November')}</h2><a class="mas" href="/calendario">${L('Calendario completo', 'Full calendar')}</a></div>${CLAVE}${temporada(CAL2027.atp, esc, largo)}</section>
${recuadroEfemeride()}` }));

escribir('noticias.html', pagina({ titulo: 'Noticias', ruta: '/noticias', activo: 'noticias', cuerpo: `${cabeza('Noticias')}<div class="pag">
<p id="busqueda-info" class="binfo" role="status" hidden></p>
<div class="filtros" role="group" aria-label="${L('Filtrar por tema', 'Filter by topic')}"><button type="button" data-v="" aria-pressed="true">${L('Todas', 'All')}</button>${TEMAS.filter(([k]) => notas.some((n) => temasDe(n).split(' ').includes(k))).map(([k, t]) => `<button type="button" data-v="${k}" aria-pressed="false">${t}</button>`).join('')}</div>
${notas.length ? `<div class="nl" id="nl">${notas.map((n, i) => tarjeta(n, i ? '' : 'gr', ` data-c="${temasDe(n)}"${i > 6 ? ' hidden' : ''}`)).join('')}</div><noscript><style>.nl .nota[hidden]{display:block!important}</style></noscript><p class="mas-n"><button type="button" id="masn"></button></p>` : '<p class="vacio">Todavía no hay notas publicadas.</p>'}</div>` }));

escribir('resultados.html', pagina({ titulo: 'Resultados y partidos en vivo', descripcion: 'Resultados del día, partidos en vivo y próximos partidos del circuito ATP, WTA y Challenger.', ruta: '/resultados', activo: 'resultados', cuerpo: `${cabeza('Resultados', '', '/notas/next-gen-atp-finals-2026.jpg', '50% 75%')}<div class="pag">${panelResultados()}</div>` }));

escribir('calendario.html', pagina({ titulo: EN ? '2027 tennis calendar: ATP and WTA dates' : 'Calendario de tenis 2027: fechas ATP y WTA', descripcion: EN ? 'The 2027 tennis calendar: when the Australian Open, Roland Garros, Wimbledon and the US Open start, plus Masters 1000, WTA 1000 and the Finals.' : 'Calendario de tenis 2027: cuándo empiezan el Abierto de Australia, Roland Garros, Wimbledon y el US Open, más Masters 1000, WTA 1000 y las Finals.', ruta: '/calendario', activo: 'calendario', cuerpo: calendario2027() }));
escribir('ranking.html', pagina({ titulo: 'Ranking ATP y WTA', descripcion: 'Ranking ATP y WTA actualizado.', ruta: '/ranking', activo: 'ranking', cuerpo: `${cabeza('Ranking')}<div class="pag" data-tabs>${tabsTour('rkc').replace('class="sel"', 'class="filtros"')}
${['atp', 'wta'].map((t, i) => `<div data-con="rkc-${t[0]}"${i ? ' class="oculto"' : ''}>${topRanking(t)}${credRetratos(nombresTop(t))}</div>`).join('')}
<div class="rk-b"><input class="campo" type="search" data-filtra placeholder="${L('Buscar un jugador o jugadora', 'Find a player')}" aria-label="${L('Buscar en el ranking', 'Search the rankings')}"><p class="pie" id="rk-nota" role="status">${L('Se muestran los 100 primeros. Con el buscador encontrás a cualquiera, también más abajo.', 'Showing the top 100. Use the search to find anyone, further down too.')}</p></div><ol class="rk-l rk-bus" id="rk-bus" hidden></ol>
${porTour('rkc', (t) => { const r = rankingDe(t).slice(0, 100), mx = Number(r[0]?.puntos) || 1; return r.length ? `<ol class="rk-l">${r.map((j, i) => filaRk(j, mx, i < 5)).join('')}</ol>` : VACIO_RK; })}</div>` }));

const argRank = (tour) => rankingDe(tour).filter((j) => j.pais === ARG).slice(0, 30);

// Página para el link de la bio de Instagram: las últimas notas en el mismo orden que los posteos, más accesos rápidos.
// No se indexa (es una lista de enlaces); sus visitas en Analytics son los toques en el link de la bio.
escribir('ig.html', pagina({ titulo: EN ? 'Latest from A Todo Tenis' : 'Lo último de A Todo Tenis', descripcion: EN ? 'The latest tennis stories, results, rankings and the 2027 calendar.' : 'Las últimas notas de tenis, resultados, ranking y el calendario 2027.', ruta: '/ig', extraHead: '<meta name="robots" content="noindex,follow">', cuerpo: `${cabeza(EN ? 'Latest stories' : 'Lo último', EN ? 'The stories behind our Instagram posts, newest first.' : 'Las notas de los posteos de Instagram, de la más nueva a la más vieja.')}<section class="pag ig-bio">
<div class="ig-lista">${notas.slice(0, 12).map((n) => `<a class="ig-fila" href="/nota/${n.slug}">${imagenNota(n)}<div><strong class="cond">${esc(n.titulo)}</strong><span class="pie">${fechaLarga(n.fecha)}</span></div></a>`).join('')}</div>
<div class="ig-accesos"><a href="/resultados">${EN ? 'Live scores and results' : 'Resultados en vivo'}</a><a href="/ranking">${EN ? 'ATP and WTA rankings' : 'Ranking ATP y WTA'}</a><a href="/calendario">${EN ? '2027 calendar' : 'Calendario 2027'}</a><a href="/noticias">${EN ? 'All the news' : 'Todas las noticias'}</a></div>
</section>` }));

escribir('acerca.html', pagina({ titulo: L('Quién hace este sitio', 'About this site'), ruta: '/acerca', cuerpo: `
${cabeza(L('Quién hace este sitio', 'About this site'), '', '/notas/copa-davis-2016-argentina.jpg', '50% 25%')}<div class="pag"><div class="prosa texto">${EN ? `
<p>A Todo Tenis is a new site about world tennis. It follows the ATP, WTA and Challenger tours, the Davis Cup and the Billie Jean King Cup in real time.</p>
<p>Results, calendar and rankings come from Live Tennis API and update automatically. Stories are always based on verified results, with no invented quotes.</p>
<p>Images that accompany the stories are published with their credit. When a story has no photo, a graphic with the match result is shown instead.</p>
<p>The site is available in Spanish and English.</p>` : `
<p>A Todo Tenis es un sitio nuevo dedicado al tenis de todo el mundo. Sigue en tiempo real el circuito ATP, WTA, Challenger, la Copa Davis y la Billie Jean King Cup.</p>
<p>Los resultados, el calendario y el ranking provienen de Live Tennis API y se actualizan automáticamente. Las notas se escriben siempre a partir de resultados verificados y sin declaraciones inventadas.</p>
<p>Las imágenes que acompañan las notas se publican con su crédito correspondiente. Cuando una nota no tiene foto, se muestra una placa con el resultado del partido.</p>`}
</div></div>` }));

// Página para marcas: solo datos del propio sitio y el mismo canal de contacto que usa Privacidad
escribir('anuncia.html', pagina({ titulo: L('Anunciá con nosotros', 'Advertise with us'), ruta: '/anuncia', descripcion: L('Espacios para marcas en A Todo Tenis, el sitio de resultados, ranking y noticias de todo el circuito.', 'Advertising on A Todo Tenis, the site for results, rankings and news from across the tour.'), cuerpo: `
${cabeza(L('Tu marca acá', 'Your brand here'), '', '/notas/next-gen-atp-finals-2026.jpg', '50% 60%')}<div class="pag"><div class="prosa texto">${EN ? `
<p>A Todo Tenis covers the ATP, WTA and Challenger tours, the Davis Cup and the Billie Jean King Cup: live matches, results, rankings, the season calendar and daily stories. It is published in Spanish and English.</p>
<h2>Where your brand can appear</h2>
<p>We have advertising spaces available on the site. Tell us what you want to promote and we will work out the best option together.</p>
<p>We do not use advertising cookies or personalised ads.</p>
<h2>Contact</h2>
<p>Write to us on Instagram: <a href="https://www.instagram.com/atodotenis_web/" rel="noopener">@atodotenis_web</a>. You can also find us on <a href="https://www.tiktok.com/@atodotenis.web" rel="noopener">TikTok</a> and <a href="https://www.facebook.com/people/A-Todo-Tenis/61596793589235/" rel="noopener">Facebook</a>.</p>` : `
<p>A Todo Tenis sigue el circuito ATP, WTA y Challenger, la Copa Davis y la Billie Jean King Cup: partidos en vivo, resultados, ranking, calendario de la temporada y notas. Se publica en español y en inglés.</p>
<h2>Dónde puede aparecer tu marca</h2>
<p>Tenemos espacios publicitarios disponibles en el sitio. Contanos qué querés promocionar y vemos juntos la mejor opción.</p>
<p>No usamos cookies de publicidad ni anuncios personalizados.</p>
<h2>Contacto</h2>
<p>Escribinos por Instagram: <a href="https://www.instagram.com/atodotenis_web/" rel="noopener">@atodotenis_web</a>. También estamos en <a href="https://www.tiktok.com/@atodotenis.web" rel="noopener">TikTok</a> y <a href="https://www.facebook.com/people/A-Todo-Tenis/61596793589235/" rel="noopener">Facebook</a>.</p>`}
</div></div>` }));

escribir('privacidad.html', pagina({ titulo: EN ? 'Privacy and cookies' : 'Privacidad y cookies', ruta: '/privacidad', descripcion: EN ? 'How A Todo Tenis measures visits with Google Analytics and how to opt out.' : 'Cómo A Todo Tenis mide las visitas con Google Analytics y cómo desactivarlo.', cuerpo: `
${cabeza(L('Privacidad y cookies', 'Privacy and cookies'))}<div class="pag"><div class="prosa texto">${EN ? `
<p>A Todo Tenis does not ask for your name, email or any other personal details. You can read the whole site without signing up.</p>
<h2>Google Analytics</h2>
<p>We use Google Analytics, a service provided by Google, to understand how the site is used: how many people visit, which pages they read, which country and type of device they come from, and how they found us (for example, from Instagram or a search engine). We use this information only to improve the site and its content.</p>
<p>To do this, Google Analytics stores small files called cookies in your browser and collects data such as the pages you view, the approximate location derived from your connection and information about your device and browser. The data is processed by Google; you can read how Google uses information from sites that use its services at <a href="https://policies.google.com/technologies/partner-sites" rel="noopener">policies.google.com/technologies/partner-sites</a>.</p>
<p>We do not use advertising cookies and we do not use this data for personalised ads.</p>
<h2>Your choice</h2>
<p>On your first visit, a notice lets you accept or reject these cookies. If you reject them, we do not measure your visit. Visitors from the European Economic Area, the United Kingdom and Switzerland are only measured after they accept. You can change your choice at any time: <a href="#" data-cookies-abrir>cookie settings</a>.</p>
<p>You can also block cookies in your browser settings or install the Google Analytics opt-out add-on: <a href="https://tools.google.com/dlpage/gaoptout" rel="noopener">tools.google.com/dlpage/gaoptout</a>.</p>
<h2>Other services on the site</h2>
<p>Vercel, the company that hosts the site, measures visits without cookies. Some stories include embedded content from Getty Images, YouTube or Instagram; those services may set their own cookies under their own privacy policies.</p>
<h2>Contact</h2>
<p>If you have any questions, write to us on Instagram: <a href="https://www.instagram.com/atodotenis_web/" rel="noopener">@atodotenis_web</a>.</p>` : `
<p>A Todo Tenis no te pide tu nombre, tu email ni ningún otro dato personal. Podés leer todo el sitio sin registrarte.</p>
<h2>Google Analytics</h2>
<p>Usamos Google Analytics, un servicio de Google, para entender cómo se usa el sitio: cuántas personas lo visitan, qué páginas leen, desde qué país y con qué tipo de dispositivo, y cómo llegaron (por ejemplo, desde Instagram o desde un buscador). Usamos esa información solo para mejorar el sitio y su contenido.</p>
<p>Para eso, Google Analytics guarda en tu navegador unos archivos pequeños llamados cookies y recoge datos como las páginas que visitás, la ubicación aproximada según tu conexión y datos de tu dispositivo y navegador. Esos datos los procesa Google; podés leer cómo usa Google la información de los sitios que usan sus servicios en <a href="https://policies.google.com/technologies/partner-sites?hl=es" rel="noopener">policies.google.com/technologies/partner-sites</a>.</p>
<p>No usamos cookies de publicidad ni usamos estos datos para anuncios personalizados.</p>
<h2>Tu elección</h2>
<p>En tu primera visita, un aviso te permite aceptar o rechazar estas cookies. Si las rechazás, no medimos tu visita. A quienes visitan el sitio desde el Espacio Económico Europeo, el Reino Unido y Suiza solo los medimos después de que aceptan. Podés cambiar tu elección cuando quieras: <a href="#" data-cookies-abrir>configurar cookies</a>.</p>
<p>También podés bloquear las cookies desde la configuración de tu navegador o instalar el complemento de Google para no ser medido: <a href="https://tools.google.com/dlpage/gaoptout?hl=es" rel="noopener">tools.google.com/dlpage/gaoptout</a>.</p>
<h2>Otros servicios del sitio</h2>
<p>Vercel, la empresa donde está alojado el sitio, mide las visitas sin usar cookies. Algunas notas incluyen contenido insertado de Getty Images, YouTube o Instagram; esos servicios pueden usar sus propias cookies, según sus políticas de privacidad.</p>
<h2>Contacto</h2>
<p>Si tenés alguna consulta, escribinos por Instagram: <a href="https://www.instagram.com/atodotenis_web/" rel="noopener">@atodotenis_web</a>.</p>`}
</div></div>` }));

// La página del torneo de cada nota (mismo nombre y fechas cercanas), para enlazarla al final
const normT = (x) => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
function torneoDeNota(n, p) {
  if (!n.torneo) return null;
  const d = Date.parse(n.fechaPartido || n.fecha);
  const cand = T.todos.filter((t) => normT(nombreTorneoES(t.nombre)) === normT(n.torneo) && Math.abs(d - t.ini) < 21 * 864e5);
  const tb = p?.tour ? tourBase(p.tour) : null, muj = p?.genero === 'women' || /wta/.test(p?.tour || '');
  return cand.sort((a, b) => ((tb && tourBase(a.tour) === tb && /women/.test(a.tour) === muj) ? 0 : 1) - ((tb && tourBase(b.tour) === tb && /women/.test(b.tour) === muj) ? 0 : 1))[0] || null;
}
for (const n of notas) {
  const p = partidos.find((x) => x.id === n.partidoId);
  const tn = torneoDeNota(n, p);
  const sigue = `<aside class="nota-sigue"><strong>${EN ? 'Keep reading' : 'Seguí en A Todo Tenis'}</strong><div>${tn ? `<a href="/torneo/${tn.slug}">${EN ? `${esc(n.torneo)} ${tn.anio}: draw and results →` : `${esc(n.torneo)} ${tn.anio}: cuadro y resultados →`}</a>` : ''}<a href="/calendario">${EN ? '2027 tennis calendar →' : 'Calendario de tenis 2027 →'}</a><a href="/ranking">${EN ? 'ATP and WTA rankings →' : 'Ranking ATP y WTA →'}</a></div></aside>`;
  // Tanteo al costado: el resultado del partido o, en las notas de archivo, el campo "tanteo" de la nota
  const r = resultadoNota(n), tt = n.tanteo || (r?.ganador?.nombre && r.sets?.length ? { a: apellido(r.ganador.nombre), b: apellido(r.perdedor.nombre), sets: r.sets } : null);
  const ficha = tt ? `<aside class="ficha"><h2>${n.tanteo ? esc(tx(n.tanteo.titulo)) : `${esc(RONDA_PLACA[r.ronda] || L('El partido', 'The match'))}, ${L('set por set', 'set by set')}`}</h2>${!n.tanteo && n.torneo ? `<p class="pie">${esc(n.torneo)}</p>` : ''}<div data-nombres="${esc(JSON.stringify([tt.a, tt.b]))}" data-sets="${esc(JSON.stringify(tt.sets))}"><p>${esc(tt.a)} - ${esc(tt.b)}: ${tt.sets.map((s) => s.join('-')).join(', ')}</p></div></aside>` : '';
  const otras = notas.filter((x) => x.slug !== n.slug), relacionadas = [...otras.filter((x) => x.cat0 === n.cat0), ...otras.filter((x) => x.cat0 !== n.cat0)].slice(0, 3);
  const ld = { '@context': 'https://schema.org', '@type': 'NewsArticle', headline: n.titulo, description: n.bajada, datePublished: n.fecha, author: { '@type': 'Organization', name: S.nombre }, publisher: { '@type': 'Organization', name: S.nombre } };
  escribir(`nota/${n.slug}.html`, pagina({
    titulo: n.titulo, descripcion: n.bajada, ruta: `/nota/${n.slug}`, activo: 'noticias',
    imagen: n.imagen?.url || '',
    extraHead: `<meta property="og:type" content="article"><script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`,
    cuerpo: `<article>${(() => {
      const txt = `<h1 class="cond${n.titulo.length > 62 || !fotoLlena(n) ? ' largo' : ''}">${esc(n.titulo)}</h1><p>${esc(n.bajada)}</p><time datetime="${esc(n.fecha)}">${fechaHora(n.fecha)}</time>`;
      const im = n.imagen, cr = !gettySrc(n.getty) && im?.credito ? `<p class="pie cr">${L('Foto', 'Photo')}: ${im.enlace ? `<a href="${esc(im.enlace)}" rel="noopener">${esc(im.credito)}</a>` : esc(im.credito)}${im.fechaFoto ? `, ${EN ? 'photo from' : 'foto del'} ${esc(fechaLarga(im.fechaFoto))}` : ''}${im.licenciaUrl ? `. <a href="${esc(im.licenciaUrl)}" rel="noopener license">${L('Licencia', 'License')}</a>` : ''}</p>` : '';
      return fotoLlena(n) ? `<header class="nhero">${imagenNota(n, true)}<div class="nt">${txt}</div>${cr}</header>` : `<header class="nhero sf tono-${supNota(n)}">${LINEAS}<div class="dos"><div class="nt">${txt}</div><figure>${imagenNota(n, true)}${cr}</figure></div></header>`;
    })()}
<div class="cuerpo${ficha ? '' : ' solo-t'}"><div class="prosa rica">${n.cuerpo.map((x, i) => `<p>${esc(x)}</p>${i === 1 ? declaracionNota(n) : ''}${(n.bloques || []).filter((b) => b.despuesDe === i).map(bloqueNota).join('')}${n.video?.despuesDe === i ? videoNota(n) : ''}${(n.galeria || []).filter((g) => g.despuesDe === i).map((g) => `<figure class="bq-foto"><img src="${esc(tx(g.url))}" alt="${esc(tx(g.alt) || '')}" loading="lazy">${g.epigrafe ? `<figcaption>${esc(tx(g.epigrafe))}</figcaption>` : ''}</figure>`).join('')}`).join('')}${n.video?.despuesDe == null ? videoNota(n) : ''}</div>${ficha}</div>
${sigue}
${relacionadas.length ? `<section class="sec"><div class="cabsec"><h2 class="titulo">${L('Más noticias', 'More news')}</h2><a class="mas" href="/noticias">${L('Todas las noticias', 'All news')}</a></div><div class="nl">${relacionadas.map((x) => tarjeta(x)).join('')}</div></section>` : ''}
</article>`
  }));
}

escribir('creditos.html', pagina({ titulo: 'Créditos de imágenes', ruta: '/creditos', cuerpo: `${cabeza('Créditos de imágenes', 'Las fotos de los jugadores provienen de Wikimedia Commons y se publican bajo las licencias libres indicadas, con el crédito de su autor.')}<div class="pag"><p class="cred-n">${L('Las fotos de las notas llevan su crédito en cada una.', 'Photos in the stories are credited on each one.')}</p>
<ul class="cred-l">${Object.entries(avatares).filter(([, a]) => a?.url && a.autor).sort((x, y) => x[0].localeCompare(y[0])).map(([nombre, a]) => `<li><img src="${esc(a.url)}" alt="" loading="lazy" style="object-position:${esc(a.foco || 'center 20%')}"><span><strong>${esc(nombre)}</strong>${L('Foto', 'Photo')}: ${esc(a.autor)}, <a href="${esc(a.pagina)}" rel="noopener">${esc(a.licencia)}</a></span></li>`).join('')}</ul></div>` }));
escribir('404.html', pagina({ titulo: 'Página no encontrada', ruta: '/404', cuerpo: `${cabeza('Esta pelota se fue afuera')}<div class="pag"><div class="prosa texto"><p>La página que buscás no existe. <a href="/">Volver al inicio</a>.</p></div></div>` }));

// Ranking del puesto 101 en adelante: se descarga recién al buscar
escribir('ranking-mas.json', conGrafia(JSON.stringify(Object.fromEntries(['atp', 'wta'].map((t) => [t, rankingDe(t).slice(100).map((j) => [j.ranking, j.nombre, (paisTag(j).match(/banderas\/([a-z]+)/) || [])[1] || '', j.puntos || 0])])))));

// Índice del buscador (se descarga recién al abrirlo)
escribir('buscar.json', conGrafia(JSON.stringify({
  n: notas.map((n) => [n.slug, n.titulo]),
  j: ['atp', 'wta'].flatMap((t) => rankingDe(t).map((j) => [j.nombre, j.ranking, t])),
  t: T.todos.filter((t) => !t.vacia).sort((a, b) => b.fin - a.fin).map((t) => [t.slug, nombreTorneo(t.nombre), t.anio])
})));

// SEO: sitemap, RSS, robots
const urls = ['/', '/noticias', '/resultados', '/torneos', '/grand-slams', ...GS.torneos.map((t) => `/grand-slam/${t.slug}`), '/ranking', '/calendario', '/acerca', '/anuncia', '/creditos', '/privacidad', ...T.todos.filter((t) => !t.vacia).map((t) => `/torneo/${t.slug}`), ...notas.map((n) => `/nota/${n.slug}`)];
if (EN) {
  fs.writeFileSync(path.join(DIST, '.urls.json'), JSON.stringify(urls));
  console.log(`Versión en inglés: ${urls.length} páginas, ${notas.length} notas.`);
  process.exit(0);
}
// Versión en inglés en dist/en (mismo generador, otro idioma)
execFileSync(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, SITIO_LANG: 'en' }, stdio: 'inherit' });
const urlsEN = JSON.parse(fs.readFileSync(path.join(DIST, 'en/.urls.json'), 'utf8')); fs.rmSync(path.join(DIST, 'en/.urls.json'));
const enSet = new Set(urlsEN);
const alt = (u) => `<xhtml:link rel="alternate" hreflang="es" href="${S.url}${u}"/>${enSet.has(u) ? `<xhtml:link rel="alternate" hreflang="en" href="${S.url}/en${u === '/' ? '' : u}"/>` : ''}`;
escribir('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.map((u) => `<url><loc>${S.url}${u}</loc>${alt(u)}</url>`).join('')}${urlsEN.map((u) => `<url><loc>${S.url}/en${u === '/' ? '' : u}</loc>${alt(u)}</url>`).join('')}</urlset>\n`);
if (false) escribir('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${S.url}${u}</loc></url>`).join('')}</urlset>\n`);
escribir('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${S.url}/sitemap.xml\n`);
escribir('rss.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${esc(S.nombre)}</title><link>${S.url}</link><description>${esc(S.descripcion)}</description><language>es-ar</language>${notas.slice(0, 30).map((n) => `<item><title>${esc(n.titulo)}</title><link>${S.url}/nota/${n.slug}</link><guid>${S.url}/nota/${n.slug}</guid><pubDate>${new Date(n.fecha).toUTCString()}</pubDate><description>${esc(n.bajada)}</description></item>`).join('')}</channel></rss>\n`);

console.log(`Sitio generado: ${urls.length} páginas, ${notas.length} notas, ${partidos.length} partidos.`);
