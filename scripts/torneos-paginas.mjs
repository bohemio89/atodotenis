// Sección de torneos: índice, página por torneo y cuadro interactivo.
// Se llama desde build.mjs con las herramientas que ya usa el resto del sitio.
import fs from 'node:fs';
import path from 'node:path';
import { nombreRonda, nombreCategoria, nombreTorneo, nombreTorneoES, tourBase, slugify, SUPERFICIES, IOC_ISO2, LANG, LOCALE, ROOT } from './lib/util.mjs';

// Archivo de torneos terminados: el cuadro de cada edición se guarda mientras el torneo se juega,
// así la página sigue existiendo (con campeón, final y cuadro) cuando la fuente de datos ya borró los partidos.
const DIR_ARCH = path.join(ROOT, 'data/torneos-archivo');
let JUG = []; try { JUG = Object.values(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/jugadores.json'), 'utf8')).lista || {}); } catch {}
// Campeones cargados a mano (verificados con fuentes oficiales) para ediciones que la fuente no registró
let MANUAL = {}; try { MANUAL = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/campeones-manual.json'), 'utf8')); } catch {}
const normJ = (n) => String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const leerArchivo = (slug) => {
  try {
    const fs0 = fs.readdirSync(DIR_ARCH).filter((f) => f.startsWith(`${slug}-`) && /^\d{4}\.json$/.test(f.slice(slug.length + 1))).sort();
    return fs0.length ? JSON.parse(fs.readFileSync(path.join(DIR_ARCH, fs0.at(-1)), 'utf8')) : null;
  } catch { return null; }
};
// Una misma edición puede venir partida en varias entradas de la fuente ("Colina", "Colina, Chile", "Metz (France) - Qualification").
// Se agrupan por ciudad, circuito y fechas, y la página queda en una sola dirección; las demás redirigen ahí.
const baseNombre = (n) => /finals/i.test(n) ? 'finals' : String(n).replace(/\s*\([^)]*\)/g, '').split(/,| - /)[0].trim().replace(/\s+(indoors?|open|\d+)$/i, '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// Para agrupar se conserva el número: "La Paz" y "La Paz 2" son torneos distintos, en semanas seguidas
const claveNombre = (n) => { const num = String(n).replace(/\s*\([^)]*\)/g, '').split(/,| - /)[0].trim().match(/\s(\d+)$/); return baseNombre(n) + (num ? ` ${num[1]}` : ''); };
// La fuente anota muchos WTA 125 dos veces: como "challenger_women" y como "challenger" (con género femenino). Es el mismo torneo.
const circuitoReal = (t) => tourBase(t.tour) === 'challenger' && !/women/.test(t.tour) && (t.tier === 'wta_125' || t.meta?.genero === 'women') ? { ...t, tour: t.tour.replace('challenger', 'challenger_women'), tourFuente: t.tour } : t;
const slugCon = (t, nombre) => /finals/i.test(t.nombre) ? slugify(nombre) : slugify(`${nombre} ${tourBase(t.tour) === 'challenger' ? (t.tour.includes('women') ? 'wta-125' : 'challenger') : t.tour}`);

const ORDEN = ['R128', 'R64', 'R32', 'R16', 'QF', 'SF', 'F'];
const NOMBRE_RONDA_CORTO = LANG === 'en' ? { R128: '1st round', R64: '2nd round', R32: 'Round of 32', R16: 'Round of 16', QF: 'QF', SF: 'SF', F: 'Final' } : { R128: '1ª ronda', R64: '2ª ronda', R32: 'Ronda de 32', R16: 'Octavos', QF: 'Cuartos', SF: 'Semis', F: 'Final' };
const NIVEL = { grand_slam: 0, atp_finals: 0, wta_finals: 0, masters_1000: 1, atp_1000: 1, wta_1000: 1, davis_cup: 1, bjk_cup: 1, atp_500: 2, wta_500: 2, atp_250: 3, wta_250: 3 };
const regionES = new Intl.DisplayNames([LANG], { type: 'region' });

export function generarTorneos({ torneos, partidos, esc, paisTag, filaPartido, hora, pagina, escribir, cancha, ARG, cabeza, fotoDe = () => '' }) {
  const ahora = Date.now();
  const DIA = 864e5;
  // 1) Agrupar las entradas de la fuente que son la misma edición
  const entradas = Object.values(torneos).filter((t) => tourBase(t.tour) && Number.isFinite(Date.parse(t.primeraVez || ''))).map(circuitoReal)
    .sort((a, b) => Date.parse(a.primeraVez) - Date.parse(b.primeraVez));
  const grupos = [];
  for (const t of entradas) {
    const k = `${claveNombre(t.nombre)}|${t.tour.replace(/_doubles$/, '')}`;
    const ini = Date.parse(t.primeraVez), fin = Date.parse(t.ultimaVez || t.primeraVez);
    const g = grupos.find((x) => x.k === k && ini <= x.fin + 2 * DIA && fin >= x.ini - 2 * DIA);
    if (g) { g.miembros.push(t); g.ini = Math.min(g.ini, ini); g.fin = Math.max(g.fin, fin); } else grupos.push({ k, ini, fin, miembros: [t] });
  }
  // Una entrada suelta de dobles o clasificación, sin partidos de singles ni campeón ("La Paz, Bolivia, Doubles") se suma al torneo de esa ciudad y semana
  const conSingles = new Set(partidos.filter((p) => !p.dobles && !p.clasificacion).map((p) => p.torneoClave));
  for (const g of [...grupos]) {
    if (g.miembros.some((m) => !/doubles|qualification/i.test(m.nombre) || conSingles.has(m.clave) || Object.keys(m.campeones || {}).length)) continue;
    const base = (x) => `${baseNombre(x.miembros[0].nombre)}|${x.k.split('|')[1]}`;
    const otro = grupos.find((x) => x !== g && base(x) === base(g) && g.ini <= x.fin + DIA && g.fin >= x.ini - DIA);
    if (otro) { otro.miembros.push(...g.miembros); otro.ini = Math.min(otro.ini, g.ini); otro.fin = Math.max(otro.fin, g.fin); grupos.splice(grupos.indexOf(g), 1); }
  }
  const partidosDe = (claves, finals, extra = []) => {
    const vistos = new Map();
    for (const p0 of [...partidos, ...extra]) {
      if (!claves.has(p0.torneoClave) || p0.clasificacion) continue;
      const p = !p0.rondaCod && finals ? { ...p0, rondaCod: 'RR' } : p0; // en las Finales, los partidos sin ronda son de la fase de grupos
      // El mismo partido puede venir repetido en dos entradas: se queda el más completo
      const id = `${p.dobles ? 'd' : 's'}|${p.rondaCod}|${[p.j1?.id, p.j2?.id].sort().join('-')}`;
      const otro = vistos.get(id);
      if (!otro || (p.confirmado && !otro.confirmado) || (!!p.confirmado === !!otro.confirmado && String(p.visto || '') > String(otro.visto || ''))) vistos.set(id, p);
    }
    return [...vistos.values()];
  };
  const todos = grupos.map((g) => {
    const finals = g.miembros.some((m) => /finals/i.test(m.nombre));
    const claves = new Set(g.miembros.map((m) => m.clave));
    const vivos = partidosDe(claves, finals);
    const anio = String(new Date(g.ini).getUTCFullYear());
    // Entrada principal: la que tiene el campeón del año, después la de más partidos, después el nombre más limpio
    const cuenta = (m) => vivos.filter((p) => p.torneoClave === m.clave).length;
    const t = [...g.miembros].sort((a, b) => (b.campeones?.[anio]?.singles ? 1 : 0) - (a.campeones?.[anio]?.singles ? 1 : 0) || cuenta(b) - cuenta(a)
      || (/[,(]| - /.test(a.nombre) ? 1 : 0) - (/[,(]| - /.test(b.nombre) ? 1 : 0) || a.nombre.length - b.nombre.length)[0];
    const slug = slugCon(t, nombreTorneoES(t.nombre));
    // Direcciones viejas o repetidas de esta edición (incluida la que usaba la versión en inglés)
    const alias = [...new Set(g.miembros.flatMap((m) => [m, ...(m.tourFuente ? [{ ...m, tour: m.tourFuente }] : [])]).flatMap((m) => [slugCon(m, nombreTorneoES(m.nombre)), slugCon(m, nombreTorneo(m.nombre))]))].filter((x) => x !== slug);
    // Lo guardado completa lo que la fuente ya borró, también si quedó repartido en dos archivos
    const guardados = [slug, ...alias].map(leerArchivo).filter((a) => a && String(a.anio) === anio).flatMap((a) => a.partidos);
    const deAhora = vivos.some((p) => !p.dobles), ms = guardados.length ? partidosDe(claves, finals, guardados) : vivos;
    const singles = ms.filter((p) => !p.dobles), dobles = ms.filter((p) => p.dobles && tourBase(t.tour) !== 'challenger');
    const cat = nombreCategoria(t.tier || (t.meta?.categoria === 'masters_1000' ? 'atp_1000' : t.meta?.categoria), t.tour, t.nombre) || 'Torneo';
    const campeones = Object.assign({}, ...g.miembros.map((m) => m.campeones || {}), t.campeones || {}, ...g.miembros.map((m) => MANUAL[m.clave] || {}));
    // Control: la fuente a veces anota en el Challenger masculino a la campeona del WTA 125 de la misma ciudad (o al revés)
    const circuitoJ = (n) => JUG.find((j) => normJ(j.nombre) === normJ(n))?.tour;
    const deMujeres = /women/.test(t.tour) || tourBase(t.tour) === 'wta';
    const c0 = campeones[anio]?.singles || null;
    const camp = c0 && circuitoJ(c0.campeon) && circuitoJ(c0.campeon) !== (deMujeres ? 'wta' : 'atp') ? null : c0;
    const ultimoCamp = camp ? { anio, ...camp } : null;
    // Un estado "en_vivo" solo es confiable si fue refrescado recientemente.
    // Los partidos programados cuya hora ya pasó no deben mantener vivo un torneo.
    const partidoVivo = (p) => p?.estado === 'en_vivo' && ahora - new Date(p.visto || 0).getTime() <= 90 * 60e3;
    const partidoFuturo = (p) => p?.estado === 'programado' && Number.isFinite(Date.parse(p.horario)) && Date.parse(p.horario) > ahora;
    const dentroDelCalendario = g.ini <= ahora && g.fin >= ahora;
    const enJuego = !camp && g.ini <= ahora && (ms.some((p) => partidoVivo(p) || partidoFuturo(p)) || dentroDelCalendario);
    const reciente = g.ini <= ahora && ahora - g.fin < 10 * DIA;
    const rondaActual = [...ORDEN].reverse().find((r) => singles.some((p) => p.rondaCod === r)) || (singles.some((p) => p.rondaCod === 'RR') ? 'RR' : null);
    // "Blumenau - Qualification" con cuadro hasta la final es el torneo, no la clasificación
    const nombre = singles.some((p) => p.rondaCod === 'SF') ? t.nombre.replace(/\s+-\s+Qualification$/i, '') : t.nombre;
    return { ...t, nombre, campDescartado: c0 && !camp ? c0 : null, deMujeres, campeones, anio, ms, singles, dobles, cat, camp, ultimoCamp, enJuego, reciente, rondaActual, slug, alias, fin: g.fin, ini: g.ini,
      archivo: !deAhora,
      nivel: NIVEL[t.tier] ?? NIVEL[t.meta?.categoria] ?? (tourBase(t.tour) === 'challenger' ? 5 : 4) };
  }).filter((t) => t.ini <= ahora);
  // La campeona (o el campeón) anotada en el torneo equivocado pasa al de su circuito en la misma ciudad y semana
  for (const t of todos) {
    if (!t.campDescartado) continue;
    const otro = todos.find((o) => o !== t && !o.camp && o.deMujeres !== t.deMujeres && baseNombre(o.nombre) === baseNombre(t.nombre) && o.ini <= t.fin + 2 * DIA && o.fin >= t.ini - 2 * DIA);
    if (otro) { otro.camp = t.campDescartado; otro.ultimoCamp = { anio: otro.anio, ...otro.camp }; otro.enJuego = false; }
  }
  // Si dos ediciones comparten dirección (el mismo torneo en otro año), queda la más nueva
  const porSlug = new Map();
  for (const t of todos.sort((a, b) => a.fin - b.fin)) porSlug.set(t.slug, t);
  let paginas = [...porSlug.values()].filter((t) => t.singles.length || t.camp || t.alias.length || t.fin > ahora - 400 * DIA);
  // Ediciones terminadas sin cuadro ni campeón: si en la misma ciudad y semana hubo un torneo del otro circuito con contenido
  // (la fuente a veces anota un WTA 125 como Challenger masculino), la página vacía redirige ahí; si no, queda fuera de Google.
  const vacia = (t) => !t.singles.length && !t.camp && !t.enJuego;
  for (const t of paginas) {
    if (!vacia(t)) continue;
    const otro = paginas.find((o) => o !== t && !vacia(o) && o.deMujeres !== t.deMujeres && baseNombre(o.nombre) === baseNombre(t.nombre) && o.ini <= t.fin + 2 * DIA && o.fin >= t.ini - 2 * DIA);
    if (otro) { otro.alias = [...new Set([...otro.alias, t.slug, ...t.alias])].filter((x) => x !== otro.slug); t.redirige = true; }
    else t.vacia = true;
  }
  paginas = paginas.filter((t) => !t.redirige);
  // Guardar el cuadro de las ediciones que se están jugando (solo en la pasada en español, una vez por actualización)
  if (LANG === 'es') {
    fs.mkdirSync(DIR_ARCH, { recursive: true });
    for (const t of paginas) {
      if (!(t.enJuego || t.reciente) || !t.singles.length || t.archivo) continue;
      const f = path.join(DIR_ARCH, `${t.slug}-${t.anio}.json`);
      const datos = JSON.stringify({ slug: t.slug, anio: t.anio, nombre: t.nombre, tour: t.tour, partidos: t.ms }, null, 0) + '\n';
      let previo = ''; try { previo = fs.readFileSync(f, 'utf8'); } catch {}
      if (previo !== datos) fs.writeFileSync(f, datos);
    }
  }
  const lista = paginas.filter((t) => t.singles.length && (t.enJuego || t.reciente))
    .sort((a, b) => a.nivel - b.nivel || a.nombre.localeCompare(b.nombre));

  const banderaISO = (iso2) => iso2 ? `<img class="bandera" src="/banderas/${iso2.toLowerCase()}.svg" width="20" height="15" alt="${esc(regionES.of(iso2.toUpperCase()))}" loading="lazy">` : '';
  const ciudadPais = (t) => {
    const c = nombreTorneo(t.meta?.ciudad || t.nombre);
    const pais = t.meta?.pais ? regionES.of(t.meta.pais.toUpperCase()) : '';
    return { c, pais, html: `${banderaISO(t.meta?.pais)}<span>${esc(c)}${pais ? `, ${esc(pais)}` : ''}</span>` };
  };
  const sup = (t) => t.meta?.superficie || t.superficie || 'hard';
  const chipSup = (t) => `<span class="chip sup-${esc(sup(t))}">${esc(SUPERFICIES[sup(t)] || sup(t))}${t.meta?.cubierto ? ' · bajo techo' : ''}</span>`;
  const circuito = (t) => tourBase(t.tour) === 'challenger' ? (t.tour.includes('women') ? 'WTA 125' : 'ATP Challenger') : t.tour.toUpperCase();

  // ---------- Cuadro ----------
  function armarCuadro(ms) {
    const porRonda = {};
    for (const p of ms) if (ORDEN.includes(p.rondaCod) && p.estado !== 'cancelado') (porRonda[p.rondaCod] ||= []).push(p);
    const primera = ORDEN.findIndex((r) => porRonda[r]?.length);
    if (primera < 0) return null;
    const rondas = ORDEN.slice(primera);
    const slots = {};
    slots.F = [porRonda.F?.[0] || null];
    const ganadorId = (p) => p && p.confirmado && p.ganador ? (p.ganador === 1 ? p.j1 : p.j2)?.id : null;
    for (let i = rondas.length - 2; i >= 0; i--) {
      const r = rondas[i], padre = rondas[i + 1];
      const libres = [...(porRonda[r] || [])];
      const tomar = (id) => { if (!id) return null; const k = libres.findIndex((m) => m.j1?.id === id || m.j2?.id === id); return k >= 0 ? libres.splice(k, 1)[0] : null; };
      let nuevo = [];
      for (const m of slots[padre]) nuevo.push(tomar(m?.j1?.id), tomar(m?.j2?.id));
      // Partidos sin cruce conocido todavía: se ubican en los lugares vacíos, de a pares
      const sabido = (k) => { const m = slots[padre][k >> 1]; return m && (k % 2 ? m.j2 : m.j1); };
      // La fuente a veces cambia el número o el nombre de pila de una persona entre rondas: se la reconoce por el apellido
      const ape = (j) => normJ(j?.nombre).split(' ').at(-1);
      nuevo = nuevo.map((m, k) => {
        const s = sabido(k); if (m || !s || !ape(s)) return m;
        const cs = libres.filter((x) => ape(x.j1) === ape(s) || ape(x.j2) === ape(s)); if (cs.length !== 1) return m;
        const x = libres.splice(libres.indexOf(cs[0]), 1)[0], q = ape(x.j1) === ape(s) ? 'j1' : 'j2'; return { ...x, [q]: s };
      });
      for (let k = 0; k < nuevo.length && libres.length; k++) if (!nuevo[k] && !sabido(k)) nuevo[k] = libres.shift();
      if (libres.length) console.warn(`Cuadro: ${libres.length} partido(s) de ${r} sin lugar (${libres[0].torneo}): ${libres.slice(0, 3).map((p) => `${p.j1?.nombre} - ${p.j2?.nombre}, ${p.estado}${p.ganador ? ` ganó ${p.ganador}` : ''}`).join('; ')}`);
      // Si la fuente no dice quién ganó pero uno de los dos jugó la ronda siguiente, ganó ese
      nuevo = nuevo.map((m, k) => {
        const s = sabido(k)?.id; if (!m || !s || (m.confirmado && m.ganador)) return m;
        const g = m.j1?.id === s ? 1 : m.j2?.id === s ? 2 : null; return g ? { ...m, ganador: g, confirmado: true } : m;
      });
      slots[r] = nuevo;
    }
    // Rondas posteriores: si el partido todavía no existe, se muestran los clasificados
    return rondas.map((r, i) => ({ r, slots: slots[r].map((m, k) => {
      // Partido ya jugado antes de que el sistema lo registrara (o ronda libre): se muestra quién avanzó
      const padre = i < rondas.length - 1 ? slots[rondas[i + 1]][Math.floor(k / 2)] : null;
      if (!m && padre) { const j = k % 2 === 0 ? padre.j1 : padre.j2; if (j) return { m: null, avanzo: j }; }
      if (m || i === 0) return { m };
      const prev = slots[rondas[i - 1]];
      const a = prev[k * 2], b = prev[k * 2 + 1];
      const wa = a && a.confirmado && a.ganador ? (a.ganador === 1 ? a.j1 : a.j2) : null;
      const wb = b && b.confirmado && b.ganador ? (b.ganador === 1 ? b.j1 : b.j2) : null;
      return { m: null, j1: wa, j2: wb };
    }) }));
  }

  function tarjeta({ m, j1, j2, avanzo }) {
    if (avanzo) return `<div class="cm sin-datos"><button type="button" class="cj gana" data-j="${esc(avanzo.id || avanzo.nombre)}">${paisTag(avanzo)}<span class="n">${esc(avanzo.nombre)}</span><span class="sets"></span></button><div class="cm-pie">Sin datos de este partido</div></div>`;
    if (!m && !j1 && !j2) return '<div class="cm vacio-cm"><div class="cj">Por definir</div><div class="cj">Por definir</div></div>';
    const a = m ? m.j1 : j1, b = m ? m.j2 : j2;
    const sv = m?.score?.games?.length === 2 ? m.score.games[0].map((x, i) => [x, m.score.games[1][i]]).filter(([x, y]) => x != null && y != null) : [];
    const fin = m?.confirmado && m?.ganador;
    const vivo = m?.estado === 'en_vivo' && ahora - new Date(m.visto || 0).getTime() <= 90 * 60e3;
    const fila = (j, k) => {
      if (!j) return '<div class="cj tbd">Por definir</div>';
      const gana = fin && m.ganador === k, pierde = fin && m.ganador !== k;
      const celdas = (vivo || fin) ? sv.map(([x, y]) => { const mio = k === 1 ? x : y, otro = k === 1 ? y : x; return `<i${mio > otro ? ' class="g"' : ''}>${mio}</i>`; }).join('') : '';
      return `<button type="button" class="cj${gana ? ' gana' : ''}${pierde ? ' pierde' : ''}" data-j="${esc(j.id || j.nombre)}">${paisTag(j)}<span class="n">${esc(j.nombre)}</span><span class="sets">${celdas}</span></button>`;
    };
    let pie = '';
    if (vivo) pie = '<div class="cm-pie vivo"><span class="vivo-dot"></span>En vivo</div>';
    else if (m?.estado === 'programado' && m.horario) pie = `<div class="cm-pie">${hora(m.horario, { weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</div>`;
    else if (m && !fin && ['finalizado', 'por_confirmar'].includes(m.estado)) pie = '<div class="cm-pie">Resultado a confirmar</div>';
    else if (m?.resultado && ['retired', 'walkover'].includes(m.resultado)) pie = `<div class="cm-pie">${m.resultado === 'retired' ? 'Retiro' : 'W.O.'}</div>`;
    return `<div class="cm${vivo ? ' en-vivo' : ''}"${vivo ? ` data-visto="${esc(m.visto)}"` : ''}>${fila(a, 1)}${fila(b, 2)}${pie}</div>`;
  }

  // campeon: cómo se nombra a quien gana (Campeón, Campeona, Campeones, Campeonas)
  function htmlCuadro(ms, id, campeon = 'Campeón') {
    const c = armarCuadro(ms);
    if (!c) return '<div class="panel"><div class="vacio" style="border:0">El cuadro se arma a medida que se juegan los partidos.</div></div>';
    const fotos = {}; for (const { slots } of c) for (const { m } of slots) for (const j of [m?.j1, m?.j2]) if (j?.id && !fotos[j.id]) { const f = fotoDe(j.nombre.replace(/\s*\[\d+\]$/, '')); if (f) fotos[j.id] = f; }
    const ult = c.length - 1 - [...c].reverse().findIndex(({ slots }) => slots.some((s) => s.m)), flecha = (d, t, p) => `<button type="button" class="c-f" data-paso="${d}" aria-label="${t}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${p}"/></svg></button>`;
    const corta = (r) => (r === 'R32' && c.some((x) => x.r === 'R128') ? (LANG === 'en' ? '3rd round' : '3ª ronda') : NOMBRE_RONDA_CORTO[r]);
    const chips = c.map(({ r }, i) => `<button type="button" class="ronda-chip" data-ir="${id}-${i}">${corta(r)}</button>`).join('');
    const cols = c.map(({ r, slots }, i) => `<section class="rcol" id="${id}-${i}" aria-label="${esc(nombreRonda(r))}"><h3>${corta(r)}</h3><div class="rslots">${slots.map((s) => `<div class="slot">${tarjeta(s)}</div>`).join('')}</div></section>`).join('');
    return `<div class="cuadro" data-cuadro data-ult="${ult}" data-campeon="${LANG === 'en' ? (/es$|as$/.test(campeon) ? 'Champions' : 'Champion') : campeon}"><script type="application/json" class="c-fotos">${JSON.stringify(fotos).replace(/</g, '\\u003c')}</script>
<div class="cuadro-barra"><div class="c-nav">${flecha(-1, 'Ronda anterior', 'M15 5l-7 7 7 7')}<div class="ronda-chips" role="group" aria-label="Ir a la ronda">${chips}</div>${flecha(1, 'Ronda siguiente', 'M9 5l7 7-7 7')}</div>
<label class="buscar-j"><span class="saltar">Buscar por nombre en el cuadro</span><input type="search" placeholder="Buscar por nombre…" data-buscar></label></div>
<p class="cuadro-ayuda" role="status">Tocá un nombre para ver su camino en el cuadro.</p>
<div class="cuadro-scroll"><div class="cuadro-grid">${cols}</div></div></div>`;
  }

  // ---------- Páginas ----------
  const cardTorneo = (t) => {
    const cp = ciudadPais(t);
    const en = LANG === 'en', estado = t.camp ? `${paisTag({ pais: t.camp.pais })}<span>${esc(t.camp.campeon)}<small>${t.deMujeres && !en ? 'Campeona' : 'Campeón'}</small></span>`
      : t.enJuego ? `<span><span class="vivo-dot"></span>${esc(nombreRonda(t.rondaActual))}<small>En juego</small></span>`
        : '<span><small>Finalizado</small></span>';
    const st = SUPERFICIES[sup(t)] || sup(t);
    return `<li><a class="b-${esc(sup(t))}" href="/torneo/${t.slug}"><h3 class="cond">${esc(nombreTorneo(t.nombre))}</h3><div class="det"><b>${esc(t.cat)}</b>${esc(st[0].toUpperCase() + st.slice(1))}${t.meta?.cubierto ? `, ${en ? 'indoor' : 'bajo techo'}` : ''}${t.meta && cp.pais ? `. ${esc(cp.pais)}` : ''}</div><div class="cam">${estado}</div></a></li>`;
  };

  const enJuego = lista.filter((t) => t.enJuego), terminados = lista.filter((t) => !t.enJuego);
  const grupo = (titulo, ts) => ts.length ? `<section class="tl-g"><h2 class="titulo chico">${titulo}</h2><ul class="tl">${ts.map(cardTorneo).join('')}</ul></section>` : '';
  escribir('torneos.html', pagina({ titulo: 'Torneos', descripcion: 'Cuadros interactivos, campeones y resultados de los torneos ATP, WTA y Challenger.', ruta: '/torneos', activo: 'torneos', cuerpo: `
${cabeza('Torneos', 'Cuadros interactivos, resultados y campeones de cada torneo del circuito.')}<div class="pag">
${grupo('En juego', enJuego)}${grupo('Terminados recientemente', terminados)}
${!lista.length ? '<p class="vacio">No hay torneos en juego en este momento.</p>' : ''}</div>` }));

  const EN = LANG === 'en';
  for (const t of paginas) {
    const cp = ciudadPais(t);
    const nombre = nombreTorneo(t.nombre);
    const supTxt = SUPERFICIES[sup(t)] || sup(t);
    const esFinals = /finals/i.test(t.nombre);
    let desc = esFinals
      ? `Las ${t.cat} cierran la temporada del circuito ${circuito(t)}: se juegan con fase de grupos, semifinales y final, sobre ${supTxt}${t.meta?.cubierto ? ', bajo techo' : ''}${cp.pais ? `, en ${cp.c} (${cp.pais})` : ''}.`
      : `${t.cat === 'Torneo' ? 'Este torneo' : `El ${t.cat} de ${nombre}`} forma parte del circuito ${circuito(t)} y se juega sobre ${supTxt}${t.meta?.cubierto ? ', bajo techo' : ', al aire libre'}${cp.pais ? `, en ${cp.c} (${cp.pais})` : ''}.`;
    if (LANG === 'en') {
      const ind = t.meta?.cubierto ? 'indoor ' : '';
      desc = esFinals
        ? `The ${t.cat} close the ${circuito(t)} season with a group stage, semifinals and final, played on ${ind}${supTxt}${cp.pais ? ` in ${cp.c} (${cp.pais})` : ''}.`
        : `${t.cat === 'Torneo' ? 'This tournament' : `The ${nombre} ${t.cat}`} is part of the ${circuito(t)} tour and is played on ${t.meta?.cubierto ? 'indoor' : 'outdoor'} ${supTxt}${cp.pais ? ` in ${cp.c} (${cp.pais})` : ''}.`;
      if (t.camp) desc += ` The ${t.ultimoCamp.anio} edition ended with ${t.camp.campeon} taking the title, beating ${t.camp.finalista} ${t.camp.marcador} in the final.`;
      else if (t.enJuego && t.rondaActual) desc += ` The current edition has reached the ${nombreRonda(t.rondaActual).toLowerCase()}.`;
    } else if (t.camp) desc += ` La edición ${t.ultimoCamp.anio} terminó con el título de ${t.camp.campeon}, que le ganó la final a ${t.camp.finalista} por ${t.camp.marcador}.`;
    else if (t.enJuego && t.rondaActual) desc += ` La edición en curso ya está en ${nombreRonda(t.rondaActual).toLowerCase()}.`;
    const campeonHTML = t.ultimoCamp ? `<div class="campeon"><div class="campeon-lbl">${t.camp ? (t.deMujeres && !EN ? 'Campeona' : 'Campeón') : (t.deMujeres && !EN ? 'Última campeona registrada' : 'Último campeón registrado')} ${t.ultimoCamp.anio}</div>
<div class="campeon-j">${paisTag({ pais: t.ultimoCamp.pais })}<strong>${esc(t.ultimoCamp.campeon)}</strong></div>
<div class="campeon-f">Final: venció a ${esc(t.ultimoCamp.finalista)} · ${esc(t.ultimoCamp.marcador)}</div></div>`
      : t.enJuego
        ? `<div class="campeon pend"><div class="campeon-lbl">Campeón</div><div class="campeon-f">Se conoce el día de la final${t.rondaActual ? ` · hoy: ${esc(nombreRonda(t.rondaActual).toLowerCase())}` : ''}.</div></div>`
        : `<div class="campeon pend"><div class="campeon-lbl">Edición finalizada</div><div class="campeon-f">El resultado final todavía no pudo confirmarse con la fuente de datos.</div></div>`;
    const hoy = t.ms.filter((p) =>
      (p.estado === 'en_vivo' && ahora - new Date(p.visto || 0).getTime() <= 90 * 60e3) ||
      (p.estado === 'programado' && Number.isFinite(Date.parse(p.horario)) && Date.parse(p.horario) > ahora)
    ).sort((a, b) => String(a.horario).localeCompare(String(b.horario)));
    const tabs = t.dobles.length ? `<div class="tabs cuadro-tabs" role="tablist"><button role="tab" id="t-s" aria-controls="cs" aria-selected="true">Singles</button><button role="tab" id="t-d" aria-controls="cd" aria-selected="false">Dobles</button></div>` : '';
    escribir(`torneo/${t.slug}.html`, pagina({
      titulo: `${nombre} ${t.anio}: ${LANG === 'en' ? 'draw and results' : 'cuadro y resultados'}`, descripcion: desc, ruta: `/torneo/${t.slug}`, activo: 'torneos', extraHead: t.vacia ? '<meta name="robots" content="noindex,follow">' : '',
      cuerpo: `<section class="t-hero">${cancha(sup(t))}<div class="t-hero-in">
<span class="etiqueta">${esc(t.cat)}</span><h1>${esc(nombre)}</h1>
${t.meta && cp.html.replace(/<[^>]+>/g, '').trim() !== esc(nombre) ? `<div class="t-lugar">${cp.html}</div>` : ''}<div class="tc-chips">${chipSup(t)}<span class="chip">${esc(circuito(t))}</span>${t.enJuego ? '<span class="chip vivo"><span class="vivo-dot"></span>En juego</span>' : ''}</div></div>${campeonHTML}</section>
<p class="t-desc">${esc(desc).replace(/\b\d{1,2}-\d{1,2}(?: ?\(\d+\))?(?![\d-])/g, '<span class="marc">$&</span>')}</p>
${t.singles.some((p) => p.rondaCod === 'RR') ? `<section class="sec"><div class="sec-tit"><h2>Fase de grupos</h2></div><div class="panel"><div class="grupo">${t.singles.filter((p) => p.rondaCod === 'RR').sort((a, b) => String(b.horario).localeCompare(String(a.horario))).map(filaPartido).join('')}</div></div></section>` : ''}
${!t.singles.length && !t.enJuego ? `<section class="sec"><div class="sec-tit"><h2>${EN ? 'Draw' : 'Cuadro'}</h2></div><div class="panel"><div class="vacio" style="border:0">${EN ? 'The draw for this edition is not available.' : 'El cuadro de esta edición no está disponible.'}</div></div></section>` : `<section class="sec"><div class="sec-tit"><h2>${t.singles.some((p) => p.rondaCod === 'RR') ? 'Etapa final' : 'Cuadro'}</h2></div>
<div data-tabs>${tabs}<div id="cs" role="tabpanel"${t.dobles.length ? ' aria-labelledby="t-s"' : ''}>${htmlCuadro(t.singles, 'cs', t.deMujeres ? 'Campeona' : 'Campeón')}</div>
${t.dobles.length ? `<div id="cd" role="tabpanel" aria-labelledby="t-d" class="oculto">${htmlCuadro(t.dobles, 'cd', t.deMujeres ? 'Campeonas' : 'Campeones')}</div>` : ''}</div></section>`}
${hoy.length ? `<section class="sec"><div class="sec-tit"><h2>Próximos partidos y en vivo</h2></div><div class="panel"><div class="grupo">${hoy.slice(0, 20).map(filaPartido).join('')}</div></div></section>` : ''}
${t.enJuego ? '' : `<section class="sec"><div class="panel t-sigue"><strong>${EN ? 'The tour goes on' : 'El circuito sigue'}</strong><p>${EN ? `The ${t.anio} edition is over. See when every big tournament of the new season is played.` : `La edición ${t.anio} ya terminó. Mirá cuándo se juega cada torneo grande de la nueva temporada.`}</p><div class="t-sigue-links"><a href="/calendario">${EN ? '2027 calendar →' : 'Calendario 2027 →'}</a><a href="/torneos">${EN ? 'Tournaments being played →' : 'Torneos en juego →'}</a></div></div></section>`}`
    }));
  }
  // Direcciones viejas o repetidas: llevan a la página principal de la edición (Google lo toma como redirección)
  const canon = new Set(paginas.map((t) => t.slug));
  for (const t of paginas) for (const a of t.alias) {
    if (canon.has(a) || !a) continue;
    const destino = `${EN ? '/en' : ''}/torneo/${t.slug}`;
    escribir(`torneo/${a}.html`, `<!doctype html><html lang="${EN ? 'en' : 'es'}"><head><meta charset="utf-8"><title>${esc(nombreTorneo(t.nombre))}</title><link rel="canonical" href="https://atodotenis.vercel.app${destino}"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=${destino}"></head><body><script>location.replace('${destino}')</script></body></html>`);
    canon.add(a);
  }
  return { lista, todos: paginas, cardTorneo, htmlCuadro };
}
