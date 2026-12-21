// Generador del sitio estático (carpeta dist/) a partir de data/ y content/.
import fs from 'node:fs';
import path from 'node:path';
import {
  CONFIG, ROOT, leerJSON, tourBase, nombreRonda, nombreCategoria, sets, marcadorTexto, apellido, fechaArg, nombrePais, nombreTorneo, IOC_ISO2, NEUTRALES, LANG, LOCALE
  , conGrafia, nombreTorneoES } from './lib/util.mjs';
import { generarTorneos } from './torneos-paginas.mjs';
import { generarGrandSlams } from './grand-slams-paginas.mjs';
import { traducirHTML } from './lib/i18n.mjs';
import { execFileSync } from 'node:child_process';
const EN = LANG === 'en';
const PRE = EN ? '/en' : '';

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
const logo = `<a class="logo" href="/" aria-label="${esc(S.nombre)}, inicio"><span class="logo-txt"><span class="l-a">A</span><span class="l-todo">Todo</span><span class="l-tenis">Tenis</span></span><svg class="logo-sw" viewBox="0 0 130 44" aria-hidden="true"><path d="M2 40C34 18 70 8 104 12" fill="none" stroke="#C6F432" stroke-width="4" stroke-linecap="round"/><path d="M14 42C42 26 72 18 100 20" fill="none" stroke="#C6F432" stroke-width="2.5" stroke-linecap="round" opacity=".7"/><path d="M30 43C52 33 76 27 98 28" fill="none" stroke="#C6F432" stroke-width="1.6" stroke-linecap="round" opacity=".45"/><circle cx="114" cy="14" r="12" fill="#C6F432"/><path d="M104 8C110 12 110 17 104 21M124 8C118 12 118 17 124 21" fill="none" stroke="#12161B" stroke-width="1.6" opacity=".55"/></svg></a>`;

function cancha(sup) {
  // Ilustración de cancha (no es una foto): color según superficie
  return `<div class="fondo sup-${esc(sup || 'hard')}"><svg class="cancha" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="400" height="110" fill="#000" opacity=".18"/><g fill="none" stroke="#fff" stroke-width="3" opacity=".38"><path d="M40 300 120 150h160l80 150"/><path d="M75 235h250M200 235v-85M95 190h210"/></g><circle cx="300" cy="95" r="10" fill="#C6F432" opacity=".9"/></svg></div>`;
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

function placa(n) {
  const r = resultadoNota(n);
  if (!r?.ganador?.nombre) return '';
  const cara = (j) => {
    const a = avatares[j.nombre];
    const ini = String(j.nombre).split(/\s+/).map((x) => x[0]).slice(0, 2).join('');
    return a?.url ? `<span class="pl-cara"><img src="${esc(a.url)}" alt="" loading="lazy"></span>` : `<span class="pl-cara pl-ini">${esc(ini)}</span>`;
  };
  const fila = (j, gana) => `<div class="pl-fila${gana ? ' gana' : ''}">${cara(j)}<span class="pl-nom">${paisTag(j)}<span class="pl-n"><span class="pl-full">${esc(j.nombre)}</span><span class="pl-ape">${esc(String(j.nombre).trim().split(/\s+/).pop())}</span></span>${j.ranking ? `<small>N° ${j.ranking}</small>` : ''}</span>
<span class="pl-sets">${r.sets.map(([a, b]) => `<b class="${(gana ? a > b : b > a) ? 'g' : ''}">${gana ? a : b}</b>`).join('')}</span></div>`;
  const ronda = RONDA_PLACA[r.ronda] || '';
  const extra = r.resultado === 'retiro' ? (EN ? ' · retirement' : ' · por retiro') : '';
  return `<div class="fondo placa sup-${esc(n.superficie || 'hard')}" role="img" aria-label="${esc(`${r.ganador.nombre} ${EN ? 'beat' : 'venció a'} ${r.perdedor.nombre}`)}">
<svg class="cancha" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="#fff" stroke-width="3" opacity=".16"><path d="M40 300 120 150h160l80 150"/><path d="M75 235h250M200 235v-85M95 190h210"/></g></svg>
<div class="pl-in"><div class="pl-torneo">${esc([n.categoria, n.torneo].filter(Boolean).join(' · '))}${ronda ? ` <span>${esc(ronda)}${extra}</span>` : ''}</div>
${fila(r.ganador, true)}${fila(r.perdedor, false)}<div class="pl-marca">A Todo Tenis</div></div></div>`;
}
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
    return `<section class="bq bq-horario">${tit}<div class="hr-fila"><span class="hr-et">${esc(tx(b.lugar))}</span><strong>${esc(tx(b.texto))}</strong></div><div class="hr-fila"><span class="hr-et">${EN ? 'Your time' : 'En tu horario'}</span><strong class="hr-local" data-utc="${esc(b.utc)}">—</strong></div>${pie}<script>document.querySelectorAll('.hr-local').forEach(function(e){try{var d=new Date(e.dataset.utc),l=document.documentElement.lang||undefined,w=d.toLocaleDateString(l,{weekday:'long'}),h=d.toLocaleTimeString(l,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});e.textContent=w.charAt(0).toUpperCase()+w.slice(1)+' '+d.getDate()+', '+h;}catch(x){}});</script></section>`;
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
<p class="meta">Video: ${esc(n.video.canal || 'YouTube')} en YouTube</p>
<script>document.querySelectorAll('.yt').forEach(function(b){b.addEventListener('click',function(){var f=document.createElement('iframe');f.src='https://www.youtube-nocookie.com/embed/'+b.dataset.id+'?autoplay=1&rel=0';f.title='${EN ? 'Match highlights' : 'Highlights del partido'}';f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.allowFullscreen=true;f.className='yt-frame';b.replaceWith(f);});});</script></section>`;
}
function imagenNota(n, conCredito = true, enHero = false) {
  const respaldo = placa(n) || cancha(n.superficie);
  // Foto de Getty (embed oficial): la misma foto de la nota en tarjetas y portada. Cubre todo el recuadro;
  // la barra gris de Getty queda debajo, fuera de la vista (dentro de la nota se ve completa).
  if (gettySrc(n.getty) && n.getty.w && n.getty.h && !n.imagen?.portada) {
    const { w, h } = n.getty;
    return `<div class="fondo" style="background:#0B0E12;container-type:size;overflow:hidden"><iframe src="${esc(gettySrc(n.getty))}" title="Foto de Getty Images" loading="lazy" scrolling="no" frameborder="0" tabindex="-1" aria-hidden="true" style="position:absolute;left:50%;top:calc((100cqh - max(100cqw, calc(100cqh * ${w} / ${h})) * ${h} / ${w}) * 0.3);transform:translateX(-50%);border:0;pointer-events:none;width:max(100cqw, calc(100cqh * ${w} / ${h}));height:calc(max(100cqw, calc(100cqh * ${w} / ${h})) * ${h} / ${w} + 70px)"></iframe></div>`;
  }
  if (n.imagen?.url) {
    // Si falla el thumbnail de Wikimedia, probar el archivo original en upload.wikimedia.org.
    const alternativa = n.imagen.url.replace(/^https:\/\/thumb\.wikimedia\.org\/wikipedia\/commons\/thumb\/(.+)\/[^/]+(?:\?.*)?$/, 'https://upload.wikimedia.org/wikipedia/commons/$1');
    const fallback = n.imagen.urlFallback || (alternativa !== n.imagen.url ? alternativa : '');
    // urlMovil: versión armada para el recuadro alto del celular (la foto entera arriba, sin recortar a los jugadores)
    // urlHero: recorte propio para la portada del inicio en el celular (caras arriba, el título abajo); tiene prioridad sobre urlMovil allí
    const urlM = (enHero && n.imagen.urlHero) || n.imagen.urlMovil;
    const movil = urlM ? `<source media="(max-width:600px)" srcset="${esc(urlM)}">` : '';
    return `<div class="fondo"><picture style="display:contents">${movil}<img src="${esc(n.imagen.url)}"${srcsetCommons(n.imagen.url)} data-fallback="${esc(fallback)}" onerror="if(this.dataset.fallback){var f=this.dataset.fallback;this.dataset.fallback='';this.removeAttribute('srcset');this.src=f;}else{this.hidden=true;var p=this.nextElementSibling;if(p)p.hidden=false;}" alt="${esc(EN ? n.titulo : n.imagen.alt || '')}" loading="lazy" style="width:100%;height:100%;object-fit:${esc(n.imagen.ajustePortada || 'cover')};object-position:center center;background:#0B0E12"></picture><div class="imagen-respaldo" hidden>${respaldo}</div>${conCredito && !n.imagen.propia ? `<span class="credito-mini">Foto: ${esc(creditoCorto(n))}</span>` : ''}</div>`;
  }
  return respaldo;
}

function pagina({ titulo, descripcion, ruta, activo, cuerpo, extraHead = '', imagen = '' }) {
  const ogImg = imagen ? (imagen.startsWith('/') ? S.url + imagen : imagen) : `${S.url}/og-default.png`;
  const t = titulo ? `${titulo} | ${S.nombre}` : `${S.nombre} | Todo el tenis`;
  const item = (href, txt, clave) => `<a href="${href}"${activo === clave ? ' class="activo" aria-current="page"' : ''}>${txt}</a>`;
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
<meta name="theme-color" content="#12161B">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(pelota(26).replace(' aria-hidden="true"', ' xmlns="http://www.w3.org/2000/svg"'))}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,700;0,800;0,900;1,900&family=Inter:wght@400;500;600;700&family=Roboto+Condensed:ital,wght@0,400;0,500;0,600;0,700;1,800;1,900&display=swap" rel="stylesheet">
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
<header class="cabecera"><div class="contenedor">
<div class="cab-lado izq">
<a class="icono-btn" href="https://www.instagram.com/atodotenis_web/" target="_blank" rel="noopener" aria-label="Instagram de A Todo Tenis"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/></svg></a><a class="icono-btn" href="https://www.tiktok.com/@atodotenis.web" target="_blank" rel="noopener" aria-label="TikTok de A Todo Tenis"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.7a5.8 5.8 0 0 0-.8-.1 5.7 5.7 0 1 0 5.7 5.7V9a7.4 7.4 0 0 0 4.3 1.4V7.3a4.3 4.3 0 0 1-3.2-1.5z"/></svg></a><a class="icono-btn" href="https://www.facebook.com/people/A-Todo-Tenis/61596793589235/" target="_blank" rel="noopener" aria-label="Facebook de A Todo Tenis"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8.1v3h2.5V21h2.9z"/></svg></a></div>
${logo}
<div class="cab-lado der"><nav class="idioma" aria-label="Idioma / Language"><a data-lang href="${ruta === '/404' ? '/' : ruta}" hreflang="es" lang="es"${EN ? '' : ' aria-current="true" class="on"'}>ES</a><a data-lang href="/en${ruta === '/' || ruta === '/404' ? '' : ruta}" hreflang="en" lang="en"${EN ? ' aria-current="true" class="on"' : ''}>EN</a></nav><a class="pill" href="/noticias">Noticias</a></div>
</div></header>
<nav class="menu" aria-label="Principal"><div class="contenedor">
${item('/', 'Inicio', 'inicio')}${item('/noticias', 'Noticias', 'noticias')}${item('/resultados', 'Resultados', 'resultados')}${item('/torneos', 'Torneos', 'torneos')}${item('/grand-slams', 'Grand Slam', 'grand-slam')}${item('/ranking', 'Ranking', 'ranking')}${item('/calendario', 'Calendario', 'calendario')}
<form class="buscador" action="/noticias" method="get" role="search"><label for="q" class="saltar">Buscar en el sitio</label><input id="q" name="q" type="search" placeholder="Buscador" autocomplete="off"><button type="submit" aria-label="Buscar"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg></button></form>
</div></nav>
<main id="contenido" class="contenedor">
${cuerpo}
</main>
<footer class="pie"><div class="contenedor">
<div>${logo}<p style="color:#C9D1D9;font-size:14px;max-width:380px">Resultados, ranking y noticias de todo el circuito.</p></div>
<nav aria-label="Pie">${['/noticias|Noticias', '/resultados|Resultados', '/torneos|Torneos', '/grand-slams|Grand Slam', '/ranking|Ranking', '/calendario|Calendario', '/acerca|Acerca del sitio', '/creditos|Créditos de imágenes', '/privacidad|Privacidad y cookies'].map((x) => { const [h, t] = x.split('|'); return `<a href="${h}">${t}</a>`; }).join('')}</nav>
</div><div class="legal">© ${new Date().getFullYear()} ${esc(S.nombre)}</div></footer>
<script>
try{var fl={};document.querySelectorAll('time[data-local]').forEach(function(t){var o=JSON.parse(t.getAttribute('data-local'));var k=t.getAttribute('data-local');fl[k]=fl[k]||new Intl.DateTimeFormat('${LOCALE}',o);t.textContent=fl[k].format(new Date(t.getAttribute('datetime')));});}catch(e){}
document.querySelectorAll('[data-hero]').forEach(function(h){var f=h.querySelector('.hs-fila');h.querySelectorAll('[data-hs]').forEach(function(b){b.addEventListener('click',function(){if(+b.getAttribute('data-hs')>0)f.appendChild(f.firstElementChild);else f.insertBefore(f.lastElementChild,f.firstElementChild)})})});
(function(){var q=new URLSearchParams(location.search).get('q');var box=document.querySelector('[data-buscar-notas]');if(!q||!box)return;var v=q.toLowerCase(),n=0;box.querySelectorAll('.card').forEach(function(c){var ok=c.textContent.toLowerCase().indexOf(v)>=0;c.style.display=ok?'':'none';if(ok)n++});var t=document.getElementById('busqueda-info');if(t){t.textContent=n?('${EN ? 'Results for' : 'Resultados para'} "'+q+'": '+n):('${EN ? 'No stories match' : 'No hay notas que coincidan con'} "'+q+'".');t.hidden=false}var i=document.getElementById('q');if(i)i.value=q})();
document.querySelectorAll('[data-carrusel]').forEach(function(c){var t=c.querySelector('.car-track'),d=c.querySelectorAll('.car-dots span');
c.querySelectorAll('.car-btn').forEach(function(b){b.addEventListener('click',function(){t.scrollBy({left:+b.getAttribute('data-dir')*t.clientWidth*0.9,behavior:'smooth'})})});
t.addEventListener('scroll',function(){var w=t.firstElementChild?t.firstElementChild.getBoundingClientRect().width+14:1;var i=Math.round(t.scrollLeft/w);d.forEach(function(x,k){x.classList.toggle('on',k===i)})},{passive:true});});
document.querySelectorAll('[data-cuadro]').forEach(function(c){
var sc=c.querySelector('.cuadro-scroll');
c.querySelectorAll('[data-ir]').forEach(function(b){b.addEventListener('click',function(){var col=document.getElementById(b.getAttribute('data-ir'));sc.scrollTo({left:col.offsetLeft-sc.offsetLeft-8,behavior:'smooth'});c.querySelectorAll('.ronda-chip').forEach(function(x){x.classList.toggle('on',x===b)})})});
function marcar(id){c.classList.toggle('foco',!!id);c.querySelectorAll('.cj[data-j]').forEach(function(x){x.classList.toggle('sel',!!id&&x.getAttribute('data-j')===id)});c.querySelectorAll('.cm').forEach(function(m){m.classList.toggle('camino',!!id&&!!m.querySelector('.cj.sel'))})}
var actual=null;c.querySelectorAll('.cj[data-j]').forEach(function(x){x.addEventListener('click',function(){var id=x.getAttribute('data-j');actual=actual===id?null:id;marcar(actual)})});
var q=c.querySelector('[data-buscar]');if(q)q.addEventListener('input',function(){var v=q.value.trim().toLowerCase();if(!v){actual=null;marcar(null);return}var h=[].find.call(c.querySelectorAll('.cj[data-j]'),function(x){return x.textContent.toLowerCase().indexOf(v)>=0});if(h){actual=h.getAttribute('data-j');marcar(actual);var col=h.closest('.rcol');sc.scrollTo({left:col.offsetLeft-sc.offsetLeft-8,behavior:'smooth'})}});
});
document.querySelectorAll('[data-tabs]').forEach(function(box){var bs=box.querySelectorAll('[role=tab]');bs.forEach(function(b){b.addEventListener('click',function(){bs.forEach(function(x){x.setAttribute('aria-selected',x===b);document.getElementById(x.getAttribute('aria-controls')).classList.toggle('oculto',x!==b)})})})});
</script>
${scriptVivo()}
<div id="aviso-cookies" hidden role="dialog" aria-live="polite" aria-label="${EN ? 'Cookie notice' : 'Aviso de cookies'}" style="position:fixed;left:12px;right:12px;bottom:12px;z-index:50;max-width:620px;margin:0 auto;background:#1a2028;border:1px solid #2b3540;border-radius:12px;padding:16px 18px;box-shadow:0 10px 30px rgba(0,0,0,.45);font-size:14px;line-height:1.45;color:#E6EBF0">
<p style="margin:0 0 12px">${EN ? 'We use Google Analytics cookies to count visits and improve the site. No personal details are requested.' : 'Usamos cookies de Google Analytics para contar las visitas y mejorar el sitio. No pedimos datos personales.'} <a href="${PRE}/privacidad" style="color:#C6F432;text-decoration:underline">${EN ? 'Learn more' : 'Más información'}</a></p>
<div style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" data-cookies="si" style="background:#C6F432;color:#12161B;border:0;border-radius:8px;padding:9px 16px;font:800 14px Montserrat,sans-serif;cursor:pointer">${EN ? 'Accept' : 'Aceptar'}</button><button type="button" data-cookies="no" style="background:transparent;color:#E6EBF0;border:1px solid #4a5563;border-radius:8px;padding:9px 16px;font:700 14px Montserrat,sans-serif;cursor:pointer">${EN ? 'Reject' : 'Rechazar'}</button></div></div>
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

function filaPartido(p) {
  const sv = sets(p.score);
  const vivo = p.estado === 'en_vivo' && p.score?.stale !== true;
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
  else if (!fin && ['finalizado', 'por_confirmar'].includes(p.estado)) info += ' · Finalizado (resultado a confirmar)';
  if (p.resultado && p.resultado !== 'completed') info += ` · ${{ retired: 'Retiro', walkover: 'W.O.' }[p.resultado] || p.resultado}`;
  // Partidos de las Finals sin resultado final: el navegador lee el marcador en vivo (rama "vivo") y lo actualiza solo
  const seguir = !fin && !p.dobles && /finals/i.test(`${p.tier || ''} ${p.torneo || ''}`) && !/next ?gen/i.test(p.torneo || '') && ['en_vivo', 'programado', 'por_confirmar', 'finalizado'].includes(p.estado);
  return `<div class="partido"${seguir ? ` data-vivo="${esc(String(p.id))}" data-ronda="${esc(nombreRonda(p.rondaCod, p.ronda))}"` : ''}><div class="ronda">${info}</div>${fila(p.j1, 1)}${fila(p.j2, 2)}</div>`;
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
if(!b){b=document.createElement('section');b.id='vivo-finals';b.style.cssText='margin:18px 0;padding:16px 18px;border:1px solid #2b3540;border-radius:10px;background:#1a2028';m.insertBefore(b,m.firstChild)}
b.innerHTML=ids.map(function(k){var x=d.partidos[k],v=x.estado==='en_vivo';return '<div style="font:800 12px Montserrat,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:'+(v?'#ff4d4f':'#9aa5b1')+';margin-bottom:8px">'+(v?'● '+(EN?'Live':'En vivo'):(EN?'Final':'Finalizado'))+' · '+e(x.torneo)+'</div>'+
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
    return `<div class="grupo"><div class="grupo-tit">${esc(nombreTorneo(p.torneo))}<span>${esc(nombreCategoria(p.tier, p.tour, p.torneo))}</span></div>${vis.map(filaPartido).join('')}</div>`;
  }).join('');
}

// Los dobles de Challenger no se muestran (decisión editorial)
const visibles = partidos.filter((p) => !p.clasificacion && tourBase(p.tour) && !(p.dobles && tourBase(p.tour) === 'challenger'));
const enVivo = visibles.filter((p) => p.estado === 'en_vivo' && p.score?.stale !== true);
const terminados = visibles.filter((p) => p.confirmado && p.ganador).sort((a, b) => String(b.horario).localeCompare(String(a.horario)));
const proximos = visibles.filter((p) => p.estado === 'programado' && p.horario && new Date(p.horario).getTime() >= Date.now()).sort((a, b) => String(a.horario).localeCompare(String(b.horario)));
const conArg = (p) => [p.j1, p.j2].some((j) => j?.pais === ARG);

function panelResultados(id, max) {
  const tab = (k, t, sel) => `<button role="tab" id="${id}-t-${k}" aria-controls="${id}-${k}" aria-selected="${sel}">${t}</button>`;
  const cont = (k, lista, vacio, sel) => `<div id="${id}-${k}" role="tabpanel" aria-labelledby="${id}-t-${k}"${sel ? '' : ' class="oculto"'}>${lista.length ? porTorneo(lista, max, k === 'r') : `<div class="vacio">${vacio}</div>`}</div>`;
  const hayVivo = enVivo.length > 0;
  return `<div class="panel" data-tabs><div class="tabs" role="tablist">${tab('v', 'En vivo', hayVivo)}${tab('r', 'Resultados', !hayVivo)}${tab('p', 'Próximos', false)}</div>
${cont('v', enVivo, 'No hay partidos en juego en este momento.', hayVivo)}${cont('r', terminados, 'Todavía no hay resultados confirmados.', !hayVivo)}${cont('p', proximos, 'No hay partidos programados.', false)}</div>`;
}

// ---------- Ranking ----------
function avatar(j) {
  const a = avatares[j.nombre];
  const ini = esc(j.nombre.split(' ').map((x) => x[0]).slice(0, 2).join(''));
  const foto = a?.url ? `<img src="${esc(a.url)}" alt="" loading="lazy" style="object-position:${esc(a.foco || 'center 20%')}">` : `<span class="av-ini">${ini}</span>`;
  return `<span class="av">${foto}<span class="av-flag">${paisTag(j)}</span></span>`;
}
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
function tablaRanking(tour, max, fotos = true) {
  const filas = rankingDe(tour).slice(0, max).map((j) => `<div class="rk"><span class="pos">${j.ranking}</span><span class="jug">${fotos ? avatar(j) : `<span class="rk-flag">${paisTag(j)}</span>`}<span class="n">${esc(j.nombre)}</span>${movimiento(j)}</span><span class="pts">${(j.puntos ?? '').toLocaleString(LOCALE)}</span></div>`).join('');
  return `<div class="rk-cab"><span>#</span><span>Jugador${tour === 'wta' ? 'a' : ''}</span><span style="text-align:right">Puntos</span></div>${filas || '<div class="vacio">Ranking no disponible todavía.</div>'}`;
}
function panelRanking(id, max, fotos = true) {
  return `<div class="panel" data-tabs><div class="tabs" role="tablist"><button role="tab" id="${id}-ta" aria-controls="${id}-a" aria-selected="true">ATP</button><button role="tab" id="${id}-tw" aria-controls="${id}-w" aria-selected="false">WTA</button></div>
<div id="${id}-a" role="tabpanel" aria-labelledby="${id}-ta">${tablaRanking('atp', max, fotos)}</div><div id="${id}-w" role="tabpanel" aria-labelledby="${id}-tw" class="oculto">${tablaRanking('wta', max, fotos)}</div></div>`;
}

// ---------- Notas ----------
const fechaCorta = (iso) => fechaArg(iso, { day: 'numeric', month: 'short', year: 'numeric' });
function carrusel(lista) {
  return `<div class="carrusel" data-carrusel><div class="car-track" tabindex="0" aria-label="Últimas noticias">${lista.map(cardNota).join('')}</div>
<div class="car-ctrl"><button type="button" class="car-btn" data-dir="-1" aria-label="Noticias anteriores"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg></button><div class="car-dots" aria-hidden="true">${lista.map((_, i) => `<span${i ? '' : ' class="on"'}></span>`).join('')}</div><button type="button" class="car-btn" data-dir="1" aria-label="Más noticias"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg></button></div></div>`;
}
const cardNota = (n) => `<a class="card" href="/nota/${n.slug}"><div class="img">${imagenNota(n)}</div><div class="txt"><span class="cat">${esc(n.categoria)}</span><h3>${esc(n.titulo)}</h3><span class="meta">${fechaCorta(n.fecha)}</span></div></a>`;


// ---------- Finals de fin de temporada y calendario 2027 (portada) ----------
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
function proximosTorneos(max = 6) {
  const hoy = new Date().toISOString().slice(0, 10);
  const todos = [...CAL2027.atp.map((x) => ({ ...x, tour: 'ATP' })), ...CAL2027.wta.map((x) => ({ ...x, tour: 'WTA' }))].filter((x) => x.fecha >= hoy).sort((a, b) => a.fecha.localeCompare(b.fecha));
  return `<div class="panel">${todos.slice(0, max).map((x) => `<div class="cal-fila"><span class="cal-f">${fechaC(x.fecha)}</span><span class="cal-t"><b>${esc(x.torneo)}</b><small>${x.tour} · ${esc(x.categoria)}</small></span></div>`).join('')}</div>`;
}
function calendario2027() {
  const hoy = new Date().toISOString().slice(0, 10);
  const lista = (arr, wta) => {
    const prox = arr.find((x) => x.fecha >= hoy);
    return `<div class="cal-grid">${arr.map((x) => `<div class="cal-item sup-${esc(x.sup)}${x === prox ? ' prox' : ''}"><span class="cal-fecha">${wta || x.semana ? (EN ? 'Week of ' : 'Semana del ') : ''}${fechaC(x.fecha)}</span><span class="cal-nom">${esc(x.torneo)}</span><span class="cal-meta">${esc(x.sede)} · ${esc(x.categoria)}</span></div>`).join('')}</div>`;
  };
  // Grand Slam arriba: fecha de inicio del calendario ATP (cuadro principal) y cuánto falta
  const MES_L = EN ? ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] : ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const largo = (iso) => { const [, m, d] = iso.split('-').map(Number); return EN ? `${MES_L[m - 1]} ${d}` : `${d} de ${MES_L[m - 1]}`; };
  const faltan = (iso) => Math.ceil((Date.parse(iso) - Date.parse(hoy)) / 864e5);
  const gs = CAL2027.atp.filter((x) => x.categoria === 'Grand Slam');
  const gsHtml = gs.map((x) => { const f = faltan(x.fecha); return `<div class="cal-gs sup-${esc(x.sup)}"><span class="cal-gs-nom">${esc(x.torneo)}</span><span class="cal-gs-f">${EN ? 'Starts' : 'Empieza el'} ${largo(x.fecha)}</span><span class="cal-meta">${esc(x.sede)}${f > 0 ? ` · ${EN ? `${f} days to go` : `faltan ${f} días`}` : ''}</span></div>`; }).join('');
  const busca = (re) => CAL2027.atp.find((x) => re.test(x.torneo));
  const preg = [
    [EN ? 'When does the 2027 tennis season start?' : '¿Cuándo empieza la temporada de tenis 2027?', CAL2027.atp[0] && (EN ? `With the ${CAL2027.atp[0].torneo}, from ${largo(CAL2027.atp[0].fecha)} in ${CAL2027.atp[0].sede}.` : `Con la ${CAL2027.atp[0].torneo}, desde el ${largo(CAL2027.atp[0].fecha)} en ${CAL2027.atp[0].sede}.`)],
    [EN ? 'When are the 2027 Grand Slams?' : '¿Cuándo son los Grand Slam 2027?', gs.length && (EN ? gs.map((x) => `${x.torneo}: ${largo(x.fecha)}`).join('; ') + '.' : gs.map((x) => `${x.torneo}: ${largo(x.fecha)}`).join('; ') + '.')],
    [EN ? 'When is the 2027 Argentina Open?' : '¿Cuándo se juega el Argentina Open 2027?', busca(/Argentina Open/) && (EN ? `From ${largo(busca(/Argentina Open/).fecha)}, in Buenos Aires.` : `Desde el ${largo(busca(/Argentina Open/).fecha)}, en Buenos Aires.`)],
    [EN ? 'When are the 2027 ATP Finals?' : '¿Cuándo son las ATP Finals 2027?', busca(/ATP Finals/) && (EN ? `From ${largo(busca(/ATP Finals/).fecha)}, in Italy.` : `Desde el ${largo(busca(/ATP Finals/).fecha)}, en Italia.`)],
  ].filter((x) => x[1]);
  return `<section class="sec"><div class="sec-tit"><h1>${EN ? '2027 tennis calendar' : 'Calendario de tenis 2027'}</h1></div>
<p class="cal-intro">${EN ? 'All the key dates of the 2027 season: when each Grand Slam starts, plus the Masters 1000, WTA 1000, the Finals and the team events.' : 'Todas las fechas clave de la temporada 2027: cuándo empieza cada Grand Slam, los Masters 1000, los WTA 1000, las Finals y las competencias por equipos.'}</p>
<h2 class="cal-h2">${EN ? '2027 Grand Slam dates' : 'Fechas de los Grand Slam 2027'}</h2>
<div class="cal-gs-grid">${gsHtml}</div>
<h2 class="cal-h2">${EN ? 'Full calendar' : 'Calendario completo'}</h2>
<div class="panel" data-tabs><div class="tabs" role="tablist"><button role="tab" id="cal-ta" aria-controls="cal-a" aria-selected="true">ATP</button><button role="tab" id="cal-tw" aria-controls="cal-w" aria-selected="false">WTA</button></div>
<div id="cal-a" role="tabpanel" aria-labelledby="cal-ta">${lista(CAL2027.atp, false)}</div><div id="cal-w" role="tabpanel" aria-labelledby="cal-tw" class="oculto">${lista(CAL2027.wta, true)}</div>
<p class="meta" style="margin:10px 4px 2px">${EN ? 'ATP: start date of each event. WTA: week in which it is played. Source: official ATP and WTA calendars. Subject to change.' : 'ATP: fecha de inicio de cada torneo. WTA: semana en que se juega. Fuente: calendarios oficiales de la ATP y la WTA. Sujeto a cambios.'}</p></div>
<h2 class="cal-h2">${EN ? 'Frequently asked questions' : 'Preguntas frecuentes'}</h2>
<div class="panel cal-faq">${preg.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}</div></section>`;
}

// Las 5 notas más importantes: primero la jornada más reciente, ordenadas por importancia; si faltan, la jornada anterior
function destacadas(max = 5) {
  const jornada = (n) => new Date(new Date(n.fechaPartido || n.fecha).getTime() - 3 * 3600e3).toISOString().slice(0, 10);
  // Primero la jornada más reciente (notas propias y automáticas por igual), dentro de ella la más nueva
  return [...notas].sort((a, b) => jornada(b).localeCompare(jornada(a)) || String(b.fecha).localeCompare(String(a.fecha))).slice(0, max);
}
function hero() {
  const item = (href, fondo, cat, titulo, bajada) => `<a class="hs" href="${href}">${fondo}${cat ? `<span class="etiqueta">${esc(cat)}</span>` : ''}<h2>${esc(titulo)}</h2>${bajada ? `<p>${esc(bajada)}</p>` : ''}</a>`;
  const items = destacadas().map((n) => item(`/nota/${n.slug}`, imagenNota(n, true, true), n.categoria, n.titulo, n.bajada));
  // Si todavía hay pocas notas, se completa con resultados destacados
  const conNota = new Set(notas.map((n) => n.partidoId));
  for (const p of terminados.filter((x) => x.importante && !conNota.has(x.id))) {
    if (items.length >= 5) break;
    const g = p.ganador === 1 ? p.j1 : p.j2, pe = p.ganador === 1 ? p.j2 : p.j1;
    // En inglés, si la nota todavía no está traducida, se usa igual su foto
    const ne = EN && notasES.find((x) => x.partidoId === p.id && x.imagen?.url);
    items.push(item('/resultados', ne ? imagenNota({ ...ne, titulo: `${g.nombre} - ${pe.nombre}` }) : cancha(p.superficie), nombreCategoria(p.tier, p.tour, p.torneo), `${apellido(g.nombre)} ${EN ? 'def.' : 'venció a'} ${apellido(pe.nombre)} ${marcadorTexto(p.score, p.ganador)}`, nombreTorneo(p.torneo)));
  }
  if (!items.length) items.push(item('/resultados', cancha('clay'), '', 'Todo el tenis, en un solo lugar', 'Resultados, ranking y noticias del circuito ATP, WTA, Challenger, Copa Davis y Billie Jean King Cup.'));
  const relleno = [['hard', 'Todos los resultados del circuito', '/resultados'], ['clay', 'Cuadros de cada torneo', '/torneos'], ['grass', 'Los cuatro Grand Slam', '/grand-slams'], ['hard', 'Ranking ATP y WTA', '/ranking']];
  for (let k = 0; items.length < 5; k++) { const [sup, t, h] = relleno[k % relleno.length]; items.push(item(h, cancha(sup), '', t, '')); }
  // La nota más reciente va primero, a la izquierda y en grande
  const orden = items;
  const flecha = (dir, txt, d) => `<button type="button" class="hs-flecha ${dir}" data-hs="${dir === 'izq' ? -1 : 1}" aria-label="${txt}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="${d}"/></svg></button>`;
  return `<section class="hero2" aria-label="Destacadas" data-hero><div class="hs-fila">${orden.join('')}</div>${flecha('izq', 'Anterior', 'M15 18l-6-6 6-6')}${flecha('der', 'Siguiente', 'M9 18l6-6-6-6')}</section>`;
}

function escribir(rel, html) { if (EN && rel.endsWith('.html')) html = traducirHTML(html); if (rel.endsWith('.html') || rel.endsWith('.xml')) html = conGrafia(html); const p = path.join(DIST, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, html); }

// ---------- Páginas ----------
const T = generarTorneos({ torneos, partidos: visibles, esc, paisTag, filaPartido, hora, pagina, escribir: (rel, html) => escribir(rel, html), cancha, ARG });
const GS = generarGrandSlams({ datos: leerJSON('content/grand-slams.json', { torneos: [] }), rankingDe, partidos, esc, paisTag, pagina, escribir: (rel, html) => escribir(rel, html), cancha, htmlCuadro: T.htmlCuadro });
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
  return `<div class="efem panel" id="efem" hidden><div class="efem-tit">Un día como hoy</div><p class="efem-txt"></p></div>
<script type="application/json" id="efem-datos">${JSON.stringify(items).replace(/</g, '\\u003c')}</script>
<script>(function(){try{var d=JSON.parse(document.getElementById('efem-datos').textContent),h=new Date(),hoy=new Date(h.getFullYear(),h.getMonth(),h.getDate()),el=document.getElementById('efem');
var md=function(f){return f.slice(5)},clave=function(x){return String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')},pas=function(e){return +e.fecha.slice(0,4)<hoy.getFullYear()};
var cand=d.filter(function(e){return md(e.fecha)===clave(hoy)&&pas(e)});
if(!cand.length)return;var nDia=Math.floor((hoy-new Date(hoy.getFullYear(),0,0))/864e5),e=cand[nDia%cand.length],p=e.fecha.split('-'),f=new Date(+p[0],+p[1]-1,+p[2]),txt=${EN ? `f.toLocaleDateString('en-US',{month:'long',day:'numeric'})+', '+p[0]` : `f.toLocaleDateString('es-AR',{day:'numeric',month:'long'})+' de '+p[0]`};
el.querySelector('.efem-tit').textContent='${EN ? 'On this day' : 'Un día como hoy'}';
el.querySelector('.efem-txt').textContent=${EN ? `'On '+txt+': '+e.texto` : `'Un día como hoy, '+txt+', '+e.texto`};
el.hidden=false;}catch(_){}})();</script>`;
}

escribir('index.html', pagina({ ruta: '/', activo: 'inicio', cuerpo: `
${hero()}
<div class="tres sec">
${eventoActivo().length ? `<section><div class="sec-tit"><h2>Finals ${new Date().getFullYear()}</h2></div>${bloqueFinales()}</section>` : `<section><div class="sec-tit"><h2>Próximos torneos</h2></div>${proximosTorneos()}<a class="ver-mas panel" href="/calendario" style="margin-top:8px">Calendario 2027 →</a></section>`}
<section><div class="sec-tit"><h2>Torneos y resultados</h2></div>${panelResultados('home', 10)}<a class="ver-mas panel" href="/resultados" style="margin-top:8px">Ver todos los resultados →</a></section>
<section><div class="sec-tit"><h2>Ranking A Todo Tenis</h2></div>${panelRanking('rk', 10)}<a class="ver-mas panel" href="/ranking" style="margin-top:8px">Ranking completo →</a>${recuadroEfemeride()}</section>
</div>
${torneosEnJuego.length ? `<section class="sec"><div class="sec-tit"><h2>Torneos en juego</h2><a href="/torneos">Ver todos</a></div><div class="tgrid fila-scroll">${torneosEnJuego.map(T.cardTorneo).join('')}</div></section>` : ''}
<section class="sec"><div class="sec-tit"><h2>Próximos partidos</h2><a href="/resultados">Ver todos</a></div>
<div class="panel">${porTorneo(proximos.filter((p) => !p.dobles), 12) || '<div class="vacio" style="border:0">No hay partidos programados por ahora.</div>'}</div></section>
<section class="franja" aria-label="Espacios publicitarios">${[1, 2, 3, 4, 5].map(() => '<div>Tu marca acá</div>').join('')}</section>
` }));

escribir('noticias.html', pagina({ titulo: 'Noticias', ruta: '/noticias', activo: 'noticias', cuerpo: `
<div class="sec"><div class="sec-tit"><h1>Noticias</h1></div>
<p id="busqueda-info" class="meta" hidden></p>${notas.length ? `<div class="lista-notas" data-buscar-notas>${notas.map(cardNota).join('')}</div>` : '<div class="panel"><div class="vacio" style="border:0">Todavía no hay notas publicadas.</div></div>'}</div>` }));

escribir('resultados.html', pagina({ titulo: 'Resultados y partidos en vivo', descripcion: 'Resultados del día, partidos en vivo y próximos partidos del circuito ATP, WTA y Challenger.', ruta: '/resultados', activo: 'resultados', cuerpo: `
<div class="sec"><div class="sec-tit"><h1>Resultados</h1></div>${panelResultados('res', 999)}
</div>` }));

escribir('calendario.html', pagina({ titulo: EN ? '2027 tennis calendar: ATP and WTA dates' : 'Calendario de tenis 2027: fechas ATP y WTA', descripcion: EN ? 'The 2027 tennis calendar: when the Australian Open, Roland Garros, Wimbledon and the US Open start, plus Masters 1000, WTA 1000 and the Finals.' : 'Calendario de tenis 2027: cuándo empiezan el Abierto de Australia, Roland Garros, Wimbledon y el US Open, más Masters 1000, WTA 1000 y las Finals.', ruta: '/calendario', activo: 'calendario', cuerpo: calendario2027() }));
escribir('ranking.html', pagina({ titulo: 'Ranking ATP y WTA', descripcion: 'Ranking ATP y WTA actualizado.', ruta: '/ranking', activo: 'ranking', cuerpo: `
<div class="sec"><div class="sec-tit"><h1>Ranking</h1></div>${panelRanking('rkc', 200, false)}
<p class="meta" style="margin-top:10px">Fotos de los jugadores: Wikimedia Commons, con licencia libre (<a href="/creditos" style="text-decoration:underline">ver créditos</a>).</p></div>` }));

const argRank = (tour) => rankingDe(tour).filter((j) => j.pais === ARG).slice(0, 30);
// Bandeja de videos para TikTok (página interna, sin indexar y fuera del menú y del sitemap)
if (!EN) {
  const tt = leerJSON('data/tiktok.json', { videos: [] }).videos || [];
  const items = tt.map((v, i) => `<section style="border-top:1px solid #2a323c;padding:18px 0">
<p style="margin:0 0 8px;color:#9AA5B1;font-size:14px">${esc(new Date(v.fecha).toLocaleString('es-AR', { timeZone: 'Asia/Jerusalem', dateStyle: 'medium', timeStyle: 'short' }))} (hora de Israel)</p>
${(v.imagenes || (v.imagen ? [v.imagen] : [])).map((img, j) => `<div style="display:inline-block;vertical-align:top;margin:0 10px 12px 0"><img src="/${esc(img)}" alt="Diapositiva ${j + 1} del carrusel de A Todo Tenis para TikTok" loading="lazy" style="display:block;width:100%;max-width:300px;aspect-ratio:9/16;object-fit:cover;border-radius:12px;background:#000"><p><a href="/${esc(img)}" download style="display:inline-block;background:#C6F432;color:#12161B;font-weight:800;padding:10px 16px;border-radius:10px;text-decoration:none">Descargar diapositiva ${j + 1}</a></p></div>`).join('')}
<video src="/${esc(v.video)}" controls playsinline preload="metadata" style="width:100%;max-width:360px;border-radius:12px;background:#000"></video>
<p><a href="/${esc(v.video)}" download style="display:inline-block;background:#087BFF;color:#fff;font-weight:800;padding:10px 16px;border-radius:10px;text-decoration:none">Descargar video</a></p>
<textarea id="t${i}" readonly rows="5" style="width:100%;max-width:520px;font:15px Inter,sans-serif;padding:10px;border-radius:10px">${esc(v.texto)}</textarea>
<p><button type="button" data-copiar="t${i}" style="font-weight:700;padding:8px 14px;border-radius:10px">Copiar texto</button></p></section>`).join('');
  fs.mkdirSync(DIST, { recursive: true });
  fs.writeFileSync(path.join(DIST, 'tiktok.html'), `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Videos para TikTok · A Todo Tenis</title></head>
<body style="margin:0;background:#12161B;color:#F2F4F5;font-family:Inter,system-ui,sans-serif"><main style="max-width:640px;margin:0 auto;padding:20px">
<h1 style="font-size:24px">Contenido para TikTok · A Todo Tenis</h1><p style="color:#9AA5B1">Descargá las diapositivas del carrusel o el video corto, copiá el texto y publicalo manualmente en TikTok. ATP y WTA tienen identidades visuales distintas. Los archivos se borran a los 10 días.</p>
${items || '<p>Todavía no hay videos nuevos.</p>'}</main>
<script>document.querySelectorAll('[data-copiar]').forEach(function(b){b.addEventListener('click',function(){var t=document.getElementById(b.getAttribute('data-copiar'));t.select();navigator.clipboard?navigator.clipboard.writeText(t.value):document.execCommand('copy');b.textContent='Copiado'})})</script></body></html>`);
}

// Página para el link de la bio de Instagram: las últimas notas en el mismo orden que los posteos, más accesos rápidos.
// No se indexa (es una lista de enlaces); sus visitas en Analytics son los toques en el link de la bio.
escribir('ig.html', pagina({ titulo: EN ? 'Latest from A Todo Tenis' : 'Lo último de A Todo Tenis', descripcion: EN ? 'The latest tennis stories, results, rankings and the 2027 calendar.' : 'Las últimas notas de tenis, resultados, ranking y el calendario 2027.', ruta: '/ig', extraHead: '<meta name="robots" content="noindex,follow">', cuerpo: `<section class="sec ig-bio">
<div class="sec-tit"><h1>${EN ? 'Latest stories' : 'Lo último'}</h1></div>
<p class="ig-intro">${EN ? 'The stories behind our Instagram posts, newest first.' : 'Las notas de los posteos de Instagram, de la más nueva a la más vieja.'}</p>
<div class="ig-lista">${notas.slice(0, 12).map((n) => `<a class="ig-fila" href="/nota/${n.slug}"><div class="img ig-img">${imagenNota(n, false)}</div><div class="ig-txt"><span class="cat">${esc(n.categoria)}</span><strong>${esc(n.titulo)}</strong><span class="meta">${fechaCorta(n.fecha)}</span></div></a>`).join('')}</div>
<div class="ig-accesos"><a href="/resultados">${EN ? 'Live scores and results' : 'Resultados en vivo'}</a><a href="/ranking">${EN ? 'ATP and WTA rankings' : 'Ranking ATP y WTA'}</a><a href="/calendario">${EN ? '2027 calendar' : 'Calendario 2027'}</a><a href="/noticias">${EN ? 'All the news' : 'Todas las noticias'}</a></div>
</section>` }));

escribir('acerca.html', pagina({ titulo: 'Acerca del sitio', ruta: '/acerca', cuerpo: `
<article class="nota"><h1>Acerca de A Todo Tenis</h1><div class="cuerpo">${EN ? `
<p>A Todo Tenis is a new site about world tennis. It follows the ATP, WTA and Challenger tours, the Davis Cup and the Billie Jean King Cup in real time.</p>
<p>Results, calendar and rankings come from Live Tennis API and update automatically. Stories are always based on verified results, with no invented quotes.</p>
<p>Images that accompany the stories are published with their credit. When a story has no photo, a graphic with the match result is shown instead.</p>
<p>The site is available in Spanish and English.</p>` : `
<p>A Todo Tenis es un sitio nuevo dedicado al tenis de todo el mundo. Sigue en tiempo real el circuito ATP, WTA, Challenger, la Copa Davis y la Billie Jean King Cup.</p>
<p>Los resultados, el calendario y el ranking provienen de Live Tennis API y se actualizan automáticamente. Las notas se escriben siempre a partir de resultados verificados y sin declaraciones inventadas.</p>
<p>Las imágenes que acompañan las notas se publican con su crédito correspondiente. Cuando una nota no tiene foto, se muestra una placa con el resultado del partido.</p>`}
</div></article>` }));

escribir('privacidad.html', pagina({ titulo: EN ? 'Privacy and cookies' : 'Privacidad y cookies', ruta: '/privacidad', descripcion: EN ? 'How A Todo Tenis measures visits with Google Analytics and how to opt out.' : 'Cómo A Todo Tenis mide las visitas con Google Analytics y cómo desactivarlo.', cuerpo: `
<article class="nota"><h1>${EN ? 'Privacy and cookies' : 'Privacidad y cookies'}</h1><div class="cuerpo">${EN ? `
<p>A Todo Tenis does not ask for your name, email or any other personal details. You can read the whole site without signing up.</p>
<h2>Google Analytics</h2>
<p>We use Google Analytics, a service provided by Google, to understand how the site is used: how many people visit, which pages they read, which country and type of device they come from, and how they found us (for example, from Instagram or a search engine). We use this information only to improve the site and its content.</p>
<p>To do this, Google Analytics stores small files called cookies in your browser and collects data such as the pages you view, the approximate location derived from your connection and information about your device and browser. The data is processed by Google; you can read how Google uses information from sites that use its services at <a href="https://policies.google.com/technologies/partner-sites" rel="noopener">policies.google.com/technologies/partner-sites</a>.</p>
<p>We do not use advertising cookies and we do not use this data for personalised ads.</p>
<h2>Your choice</h2>
<p>On your first visit, a notice lets you accept or reject these cookies. If you reject them, we do not measure your visit. Visitors from the European Economic Area, the United Kingdom and Switzerland are only measured after they accept. You can change your choice at any time: <a href="#" data-cookies-abrir style="color:#C6F432;text-decoration:underline">cookie settings</a>.</p>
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
<p>En tu primera visita, un aviso te permite aceptar o rechazar estas cookies. Si las rechazás, no medimos tu visita. A quienes visitan el sitio desde el Espacio Económico Europeo, el Reino Unido y Suiza solo los medimos después de que aceptan. Podés cambiar tu elección cuando quieras: <a href="#" data-cookies-abrir style="color:#C6F432;text-decoration:underline">configurar cookies</a>.</p>
<p>También podés bloquear las cookies desde la configuración de tu navegador o instalar el complemento de Google para no ser medido: <a href="https://tools.google.com/dlpage/gaoptout?hl=es" rel="noopener">tools.google.com/dlpage/gaoptout</a>.</p>
<h2>Otros servicios del sitio</h2>
<p>Vercel, la empresa donde está alojado el sitio, mide las visitas sin usar cookies. Algunas notas incluyen contenido insertado de Getty Images, YouTube o Instagram; esos servicios pueden usar sus propias cookies, según sus políticas de privacidad.</p>
<h2>Contacto</h2>
<p>Si tenés alguna consulta, escribinos por Instagram: <a href="https://www.instagram.com/atodotenis_web/" rel="noopener">@atodotenis_web</a>.</p>`}
</div></article>` }));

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
  const ficha = p && p.score ? `<div class="ficha"><div class="grupo-tit">${esc(n.torneo)}<span>${esc(nombreCategoria(p.tier, p.tour, p.torneo))}</span></div>${filaPartido(p)}</div>` : '';
  const relacionadas = notas.filter((x) => x.slug !== n.slug).slice(0, 3);
  const ld = { '@context': 'https://schema.org', '@type': 'NewsArticle', headline: n.titulo, description: n.bajada, datePublished: n.fecha, author: { '@type': 'Organization', name: S.nombre }, publisher: { '@type': 'Organization', name: S.nombre } };
  escribir(`nota/${n.slug}.html`, pagina({
    titulo: n.titulo, descripcion: n.bajada, ruta: `/nota/${n.slug}`, activo: 'noticias',
    imagen: n.imagen?.url || '',
    extraHead: `<meta property="og:type" content="article"><script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`,
    cuerpo: `<article class="nota"><span class="etiqueta">${esc(n.categoria)}</span>
<h1>${esc(n.titulo)}</h1><p class="bajada">${esc(n.bajada)}</p>
<div class="firma"><time datetime="${esc(n.fecha)}">${fechaArg(n.fecha, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</time></div>
${gettySrc(n.getty) ? `<figure class="getty"><div><iframe src="${esc(gettySrc(n.getty))}" title="Foto de Getty Images" loading="lazy" scrolling="no" frameborder="0" allowfullscreen style="${(() => { const w = n.getty?.w || 594, h = n.getty?.h || 396; return `width:min(100%, ${w}px);aspect-ratio:${w}/${h + Math.round(w * 40 / 594)};display:block;margin:0 auto;border:0;background:transparent`; })()}"></iframe></div><figcaption>Crédito de la imagen: Getty Images</figcaption></figure>`
  : `<figure>${n.imagen?.urlNota ? `<img class="img-completa" src="${esc(n.imagen.urlNota)}" alt="${esc(EN ? n.titulo : n.imagen.alt || '')}" style="display:block;width:100%;max-width:${n.imagen.anchoNota || 9999}px;height:auto;margin:0 auto;border-radius:6px">` : `<div class="img">${imagenNota(n, false)}</div>`}${n.imagen?.credito ? `<figcaption>Crédito de la imagen: <a href="${esc(n.imagen.enlace)}" rel="noopener">${esc(n.imagen.credito)}</a>${n.imagen.fechaFoto ? ` · ${EN ? 'photo from' : 'foto del'} ${esc(fechaArg(n.imagen.fechaFoto, { day: 'numeric', month: 'long', year: 'numeric' }))}` : ''}${n.imagen.licenciaUrl ? ` · <a href="${esc(n.imagen.licenciaUrl)}" rel="noopener license">licencia</a>` : ''}</figcaption>` : ''}</figure>`}
<div class="cuerpo">${n.cuerpo.map((x, i) => `<p>${esc(x)}</p>${i === 1 ? declaracionNota(n) : ''}${(n.bloques || []).filter((b) => b.despuesDe === i).map(bloqueNota).join('')}${n.video?.despuesDe === i ? videoNota(n) : ''}${(n.galeria || []).filter((g) => g.despuesDe === i).map((g) => `<figure style="margin:26px auto;max-width:560px"><img src="${esc(tx(g.url))}" alt="${esc(tx(g.alt) || '')}" loading="lazy" style="width:100%;height:auto;border-radius:8px">${g.epigrafe ? `<figcaption>${esc(g.epigrafe)}</figcaption>` : ''}</figure>`).join('')}`).join('')}</div>${n.video?.despuesDe == null ? videoNota(n) : ''}${ficha}
${sigue}
${relacionadas.length ? `<div class="sec-tit sec"><h2>Más noticias</h2></div><div class="lista-notas">${relacionadas.map(cardNota).join('')}</div>` : ''}
</article>`
  }));
}

escribir('creditos.html', pagina({ titulo: 'Créditos de imágenes', ruta: '/creditos', cuerpo: `<article class="nota"><h1>Créditos de imágenes</h1><div class="cuerpo">
<p>Las fotos de los jugadores provienen de Wikimedia Commons y se publican bajo las licencias libres indicadas, con el crédito de su autor.</p></div>
<div class="panel">${Object.entries(avatares).filter(([, a]) => a?.url && a.autor).sort((x, y) => x[0].localeCompare(y[0])).map(([nombre, a]) => `<div class="grupo" style="display:flex;gap:12px;align-items:center"><span class="av"><img src="${esc(a.url)}" alt="" loading="lazy" style="object-position:${esc(a.foco || 'center 20%')}"></span><span><strong>${esc(nombre)}</strong><br><span class="meta">Foto: ${esc(a.autor)} · <a href="${esc(a.pagina)}" rel="noopener" style="text-decoration:underline">${esc(a.licencia)}</a>, vía Wikimedia Commons</span></span></div>`).join('') || '<div class="vacio" style="border:0">Todavía no hay fotos cargadas.</div>'}</div></article>` }));
escribir('404.html', pagina({ titulo: 'Página no encontrada', ruta: '/404', cuerpo: '<article class="nota"><h1>Esta pelota se fue afuera</h1><p class="bajada">La página que buscás no existe. <a href="/" style="color:#C6F432">Volver al inicio</a>.</p></article>' }));

// SEO: sitemap, RSS, robots
const urls = ['/', '/noticias', '/resultados', '/torneos', '/grand-slams', ...GS.torneos.map((t) => `/grand-slam/${t.slug}`), '/ranking', '/calendario', '/acerca', '/privacidad', ...T.todos.filter((t) => !t.vacia).map((t) => `/torneo/${t.slug}`), ...notas.map((n) => `/nota/${n.slug}`)];
if (EN) {
  fs.writeFileSync(path.join(DIST, '.urls.json'), JSON.stringify(urls));
  console.log(`Versión en inglés: ${urls.length} páginas, ${notas.length} notas.`);
  process.exit(0);
}
// Versión en inglés en dist/en (mismo generador, otro idioma)
execFileSync(process.execPath, [new URL(import.meta.url).pathname], { env: { ...process.env, SITIO_LANG: 'en' }, stdio: 'inherit' });
const urlsEN = JSON.parse(fs.readFileSync(path.join(DIST, 'en/.urls.json'), 'utf8')); fs.rmSync(path.join(DIST, 'en/.urls.json'));
const enSet = new Set(urlsEN);
const alt = (u) => `<xhtml:link rel="alternate" hreflang="es" href="${S.url}${u}"/>${enSet.has(u) ? `<xhtml:link rel="alternate" hreflang="en" href="${S.url}/en${u === '/' ? '' : u}"/>` : ''}`;
escribir('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.map((u) => `<url><loc>${S.url}${u}</loc>${alt(u)}</url>`).join('')}${urlsEN.map((u) => `<url><loc>${S.url}/en${u === '/' ? '' : u}</loc>${alt(u)}</url>`).join('')}</urlset>\n`);
if (false) escribir('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${S.url}${u}</loc></url>`).join('')}</urlset>\n`);
escribir('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${S.url}/sitemap.xml\n`);
escribir('rss.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${esc(S.nombre)}</title><link>${S.url}</link><description>${esc(S.descripcion)}</description><language>es-ar</language>${notas.slice(0, 30).map((n) => `<item><title>${esc(n.titulo)}</title><link>${S.url}/nota/${n.slug}</link><guid>${S.url}/nota/${n.slug}</guid><pubDate>${new Date(n.fecha).toUTCString()}</pubDate><description>${esc(n.bajada)}</description></item>`).join('')}</channel></rss>\n`);

console.log(`Sitio generado: ${urls.length} páginas, ${notas.length} notas, ${partidos.length} partidos.`);
