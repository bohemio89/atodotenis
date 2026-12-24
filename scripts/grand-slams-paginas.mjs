// Sección Grand Slam: cuadros y finales de la temporada, cargados a mano desde fuentes oficiales
// (content/grand-slams.json). Desde 2027 se pueden complementar con los datos automáticos.
import { slugify, SUPERFICIES, LANG, LOCALE } from './lib/util.mjs';
import { tablaTopTen, puntosQueDefienden, RONDA_TXT } from './lib/puntos-gs.mjs';

const RONDAS = ['R128', 'R64', 'R32', 'R16', 'QF', 'SF', 'F'];
const regionES = new Intl.DisplayNames([LANG], { type: 'region' });
const CLASE = { 'Australian Open': 'gs-ao', 'Roland Garros': 'gs-rg', Wimbledon: 'gs-wb', 'US Open': 'gs-uso' };

function aPartido(m, i, cuadro) {
  const sets = String(m.marcador || '').trim().split(/\s+/).map((s) => s.match(/^(\d+)-(\d+)/)).filter(Boolean).map((x) => [+x[1], +x[2]]);
  const jug = (x) => ({ id: slugify(x.nombre), nombre: x.seed ? `${x.nombre} [${x.seed}]` : x.nombre, pais: (x.pais || '').toLowerCase() || null });
  const sg = sets.filter(([a, b]) => a > b).length, sp = sets.length - sg;
  const p = {
    id: `${cuadro}-${i}`, rondaCod: m.ronda, j1: jug(m.ganador), j2: jug(m.perdedor),
    score: { games: [sets.map((s) => s[0]), sets.map((s) => s[1])], sets: [sg, sp] },
    confirmado: true, ganador: 1, estado: 'finalizado', resultado: m.retiro ? 'retired' : m.wo ? 'walkover' : null
  };
  // "segundo": quien ganó ocupa el lugar de abajo en el cuadro oficial
  return m.segundo ? { ...p, j1: p.j2, j2: p.j1, score: { games: [...p.score.games].reverse(), sets: [sp, sg] }, ganador: 2 } : p;
}

export function generarGrandSlams({ datos, rankingDe, partidos, esc, paisTag, pagina, escribir, cancha, htmlCuadro, cabeza, retrato, credRetratos }) {
  const torneos = (datos?.torneos || []).slice().sort((a, b) => b.anio - a.anio);
  const finalDe = (t, c) => (t.cuadros?.[c]?.partidos || []).find((p) => p.ronda === 'F');
  const bandera = (iso2) => iso2 ? `<img class="bandera" src="/banderas/${iso2.toLowerCase()}.svg" width="20" height="15" alt="${esc(regionES.of(iso2))}">` : '';
  const seedTxt = (j) => (j?.seed ? ` <span class="seed">[${j.seed}]</span>` : '');

  const campeonCard = (t, c, titulo) => {
    const f = finalDe(t, c);
    if (!f) return `<div class="gs-camp"><div class="gs-camp-lbl">${titulo}</div><div class="gs-camp-f">Sin datos todavía</div></div>`;
    return `<div class="gs-camp"><div class="gs-camp-lbl">${titulo}</div>
<div class="gs-camp-j">${paisTag({ pais: f.ganador.pais })}<strong>${esc(f.ganador.nombre)}</strong>${seedTxt(f.ganador)}</div>
<div class="gs-camp-f">Final: venció a ${paisTag({ pais: f.perdedor.pais })} ${esc(f.perdedor.nombre)}${seedTxt(f.perdedor)} · <span class="marc">${esc(f.marcador)}</span></div></div>`;
  };

  // Cada Grand Slam: su superficie de fondo y los dos campeones de la edición
  const TITULO = LANG === 'en' ? {} : { 'Australian Open': 'Abierto de Australia' };
  const figura = (t, c, titulo) => { const f = finalDe(t, c); return f ? `<figure>${retrato(f.ganador.nombre, 960)}<figcaption><strong class="cond">${esc(f.ganador.nombre)}</strong>${titulo} ${t.anio}<b>${esc(String(f.marcador).replace(/\((\d+)\)/g, ' ($1)'))}</b>${LANG === 'en' ? 'in the final against' : 'en la final ante'} ${esc(f.perdedor.nombre)}</figcaption></figure>` : ''; };
  const card = (t) => { const s = SUPERFICIES[t.superficie] || t.superficie; return `<section class="gs tono-${esc(t.superficie)}"><div class="gs-t"><h2 class="titulo">${esc(TITULO[t.nombre] || t.nombre)}</h2><p>${esc(t.ciudad)}, ${esc(s)}.<br>${esc(t.fechas || '')}.</p><a class="mas" href="/grand-slam/${t.slug}">${LANG === 'en' ? 'Full draws' : 'Ver los cuadros completos'}</a></div><div class="gs-j">${figura(t, 'masculino', 'Campeón')}${figura(t, 'femenino', 'Campeona')}</div></section>`; };

  const anios = [...new Set(torneos.map((t) => t.anio))];
  const num = (n) => n == null ? '<span class="sd">s/d</span>' : Number(n).toLocaleString(LOCALE);
  // Puntos en juego: una línea por jugador, a escala, con la pelota en lo que ganó en la edición anterior
  const tablaPuntos = (tour) => {
    const T = puntosQueDefienden({ partidos: partidos || [], grandSlams: datos, tour }), P = T.puntosRonda, x = (n) => (n / P.W * 100).toFixed(2), en = LANG === 'en';
    if (!T.filas.length) return '';
    const R = en ? { W: 'Champion', F: 'Final', SF: 'Semifinals', QF: 'Quarterfinals' } : { W: tour === 'atp' ? 'Campeón' : 'Campeona', F: 'Final', SF: 'Semis', QF: 'Cuartos' };
    const escala = ['QF', 'SF', 'F', 'W'].map((r) => `<span style="left:${x(P[r])}%"><b>${num(P[r])}</b>${r === 'W' ? (en ? 'Title' : 'Título') : en && r !== 'F' ? r : R[r]}</span>`).join('');
    const marcas = ['QF', 'SF', 'F', 'W'].map((r) => `<i class="pm" style="left:${x(P[r])}%"></i>`).join('');
    const vivo = (f) => f.enVivo ? `. ${en ? 'Now' : 'Hoy'}: ${esc(RONDA_TXT[f.enVivo.ronda])}${f.enVivo.vivo ? '' : en ? ' (out)' : tour === 'atp' ? ' (eliminado)' : ' (eliminada)'}` : '';
    const fila = (f) => `<li><span class="no">${paisTag(f)}${esc(f.nombre)}</span><span class="bp">${marcas}<i class="t1" style="width:${x(f.defiende)}%"></i></span><span class="va"><b>${num(f.defiende)}</b><span>${R[f.ronda]}${vivo(f)}</span></span></li>`;
    const menores = [['R16', 'Octavos', 'Round of 16'], ['R32', '3ª ronda', '3rd round'], ['R64', '2ª ronda', '2nd round'], ['R128', '1ª ronda', '1st round']].map(([r, a, b]) => `${en ? b : a} ${num(P[r])}`).join(', ');
    return `<div class="def2"><div class="pe" aria-hidden="true"><div>${escala}</div></div><ol>${T.filas.map(fila).join('')}</ol><p class="pie">${en ? 'Earlier rounds are also worth points' : 'Las rondas anteriores también suman'}: ${menores}.</p>${T.completo ? '' : `<p class="pie">${en ? 'Only the final of the previous edition is loaded so far.' : 'Por ahora solo está cargada la final de la edición anterior.'}</p>`}</div>`;
  };
  // Matriz "cuántos puntos tendría según hasta dónde llegue" (formato clásico de A Todo Tenis, versión visual)
  const FILAS_M = ['W', 'F', 'SF', 'QF', 'R16', 'R32', 'R64', 'R128'];
  const ETQ_M = { W: 'Título', F: 'Final', SF: 'Semifinal', QF: 'Cuartos', R16: 'Octavos', R32: '3° ronda', R64: '2° ronda', R128: '1° ronda' };
  const matriz = (tour, titulo) => {
    const T = tablaTopTen({ ranking: rankingDe ? rankingDe(tour) : [], partidos: partidos || [], grandSlams: datos, tour });
    const F = T.filas.filter((f) => f.defiende != null);
    if (F.length < T.filas.length || !F.length) return '';
    const P = T.puntosRonda;
    const ape = (n) => { const w = String(n).trim().split(/\s+/); return w.length > 2 && /^(de|del|van|da)$/i.test(w[w.length - 2]) ? w.slice(-2).join(' ') : w[w.length - 1]; };
    const cab = F.map((f) => `<th><span class="mx-pos">${f.ranking}</span>${f.pais === 'blr' ? '<span style="display:block;height:15px;margin:4px auto 5px"></span>' : paisTag(f)}<span class="mx-ape">${esc(ape(f.nombre))}</span></th>`).join('');
    const base = F.map((f) => `<td>${num(f.puntos - f.defiende)}</td>`).join('');
    const filas = FILAS_M.map((r) => `<tr><th scope="row">${esc(ETQ_M[r])}</th>${F.map((f) => {
      const tot = f.puntos - f.defiende + P[r], dif = tot - f.puntos;
      const cls = f.rondaDefendida === r ? 'mx-def' : dif > 0 ? 'mx-mas' : 'mx-menos';
      const a = Math.min(1, Math.abs(dif) / 1600);
      return `<td class="${cls}" style="--a:${a.toFixed(2)}"><b>${num(tot)}</b><small>${dif === 0 ? '=' : (dif > 0 ? '+' : '−') + num(Math.abs(dif))}</small></td>`;
    }).join('')}</tr>`).join('');
    const defi = F.map((f) => `<td class="mx-qd">${esc(f.rondaDefendida && ETQ_M[f.rondaDefendida] ? ETQ_M[f.rondaDefendida] : (f.rondaDefendida === 'no jugó' ? 'No jugó' : '—'))}</td>`).join('');
    return `<div class="mx-bloque"><h3>${titulo}</h3><div class="mx-scroll"><table class="mx">
<thead><tr><th class="mx-esq">Si llega a…</th>${cab}</tr></thead>
<tbody><tr class="mx-base"><th scope="row">Sin los puntos de ${T.anterior?.anio ?? ''}</th>${base}</tr>${filas}<tr class="mx-pie"><th scope="row">¿Qué defiende?</th>${defi}</tr></tbody></table></div></div>`;
  };
  const T0 = tablaTopTen({ ranking: [], partidos: [], grandSlams: datos, tour: 'atp' });
  const seccionPuntos = rankingDe ? `<section class="sec pts" data-tabs><div class="cabsec"><h2 class="titulo">${LANG === 'en' ? `What is at stake at the ${esc(T0.slam.nombre)} ${T0.slam.anio}` : `Lo que se juegan en ${esc(({ 'Australian Open': 'Australia', 'US Open': 'Nueva York' })[T0.slam.nombre] || T0.slam.nombre)} ${T0.slam.anio}`}</h2><div class="sel" role="tablist"><button role="tab" id="df-ta" aria-controls="df-a" aria-selected="true">ATP</button><button role="tab" id="df-tw" aria-controls="df-w" aria-selected="false">WTA</button></div></div>
<p class="expl">${LANG === 'en' ? `Points won in ${T0.anterior?.anio ?? 'the previous edition'} expire when this edition ends. To avoid losing ground, players need to go at least as far again. These are the ones with the most to defend.` : `Los puntos ganados en ${T0.anterior?.anio ?? 'la edición anterior'} vencen al terminar esta edición: para no perder terreno hay que llegar, por lo menos, igual de lejos. <span data-con="df-a">Estos son los que</span><span data-con="df-w" class="oculto">Estas son las que</span> más defienden.`}</p>
<div id="df-a" role="tabpanel" aria-labelledby="df-ta">${tablaPuntos('atp')}</div><div id="df-w" role="tabpanel" aria-labelledby="df-tw" class="oculto">${tablaPuntos('wta')}</div>
${datos.matrizPuntos ? `<div class="sec-tit" style="margin-top:28px"><h2>Cuántos puntos tendrían según hasta dónde lleguen</h2></div>
<p class="meta" style="margin:-6px 0 12px">Puntos de ranking al terminar el torneo: lo que tiene hoy, menos lo que defiende de la edición anterior, más lo que sume en esta. El recuadro marca la instancia que defiende: si llega más lejos suma (verde), si se queda antes resta (rojo).</p>
${matriz('atp', 'ATP')}${matriz('wta', 'WTA')}` : ''}
<p class="pie">${LANG === 'en' ? 'Points per round: ATP (2025 Media Guide) and WTA (2026 points table).' : 'Puntos por ronda: ATP (Media Guide 2025) y WTA (tabla de puntos 2026).'}</p></section>` : '';
  escribir('grand-slams.html', pagina({
    titulo: 'Grand Slam', descripcion: 'Los cuatro Grand Slam de la temporada: campeones, finales y cuadros completos.', ruta: '/grand-slams', activo: 'grand-slam',
    cuerpo: `${cabeza('Grand Slam', LANG === 'en' ? 'Who won the four big ones and how they did it.' : 'Quiénes ganaron los cuatro grandes y cómo lo hicieron.')}
${anios.map((a) => `${anios.length > 1 ? `<section class="sec"><h2 class="titulo chico">Temporada ${a}</h2></section>` : ''}${torneos.filter((t) => t.anio === a).map(card).join('')}`).join('')}
<div class="pag">${credRetratos(torneos.flatMap((t) => ['masculino', 'femenino'].map((c) => finalDe(t, c)?.ganador.nombre).filter(Boolean)))}</div>
${seccionPuntos}`
  }));

  for (const t of torneos) {
    const cuadros = ['masculino', 'femenino', 'dobles-masculino', 'dobles-femenino'].filter((c) => t.cuadros?.[c]?.partidos?.length);
    const nombres = { masculino: 'Singles masculino', femenino: 'Singles femenino', 'dobles-masculino': 'Dobles masculino', 'dobles-femenino': 'Dobles femenino' };
    const completo = (c) => { const ps = t.cuadros[c].partidos; return RONDAS.filter((r) => ps.some((p) => p.ronda === r)).length; };
    const tabs = `<div class="tabs cuadro-tabs gs-tabs" role="tablist">${cuadros.map((c, i) => `<button role="tab" id="gt-${c}" aria-controls="gc-${c}" aria-selected="${i === 0}">${nombres[c]}</button>`).join('')}</div>`;
    const paneles = cuadros.map((c, i) => {
      const ps = t.cuadros[c].partidos.map((m, k) => aPartido(m, k, c));
      const aviso = completo(c) < 5 ? '<p class="cuadro-ayuda" style="margin:0 0 10px">El cuadro completo de esta edición se publica próximamente. Por ahora se muestra la final.</p>' : '';
      return `<div id="gc-${c}" role="tabpanel" aria-labelledby="gt-${c}"${i ? ' class="oculto"' : ''}>${aviso}${htmlCuadro(ps, `g${i}`, { masculino: 'Campeón', femenino: 'Campeona', 'dobles-masculino': 'Campeones', 'dobles-femenino': 'Campeonas' }[c])}</div>`;
    }).join('');
    escribir(`grand-slam/${t.slug}.html`, pagina({
      titulo: `${t.nombre} ${t.anio}: campeones, finales y cuadro`, descripcion: `${t.nombre} ${t.anio} (${t.ciudad}): campeones, resultados de las finales y cuadro completo.`,
      ruta: `/grand-slam/${t.slug}`, activo: 'grand-slam',
      cuerpo: `<section class="t-hero">${cancha(t.superficie)}<div class="t-hero-in">
<span class="etiqueta">Grand Slam ${t.anio}</span><h1>${esc(t.nombre)}</h1>
<div class="t-lugar">${bandera(t.pais)}<span>${esc(t.ciudad)}, ${esc(regionES.of(t.pais))}</span></div>
<div class="tc-chips"><span class="chip sup-${esc(t.superficie)}">${esc(SUPERFICIES[t.superficie] || t.superficie)}</span><span class="chip">${esc(t.fechas || '')}</span></div></div></section>
<div class="gs-camps">${campeonCard(t, 'masculino', 'Campeón')}${campeonCard(t, 'femenino', 'Campeona')}</div>
<section class="sec"><div class="sec-tit"><h2>Cuadros</h2></div><div data-tabs class="gs-cuadro">${cuadros.length > 1 ? tabs : ''}${paneles}</div></section>
<p class="pie sec">Fuentes: sitios oficiales de ATP, WTA y del torneo.</p>`
    }));
  }
  return { torneos };
}
