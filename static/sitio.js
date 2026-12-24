// Comportamiento del sitio: menú, portada, buscador, noticias, pestañas, cuadros, video y gráficos de las notas.
(() => {
const EN = document.documentElement.lang === 'en', PRE = EN ? '/en' : '', L = (es, en) => EN ? en : es;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Gráficos de las notas: línea de cancha y pelota, dibujados sobre la página (sin cajas) ----------
const G = (() => {
  const q = (e, s) => e.querySelector(s), qa = (e, s) => [...e.querySelectorAll(s)], tt = e => e ? e.textContent.replace(/\s+/g, " ").trim() : "", E = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const PEL = "#c6f432", GR = "#7f9bb5", TX = "#f3f6f8", SU = "#a9b8c6";
  const pelota = (x, y, r, llena = 1) => llena ? `<circle cx="${x}" cy="${y}" r="${r}" fill="${PEL}"/>` : `<circle cx="${x}" cy="${y}" r="${r - 1}" fill="#0a1119" stroke="${GR}" stroke-width="2"/>`;
  const valor = s => { const h = s.match(/(\d+) h(?: (\d+))?/); if (h) return +h[1] * 60 + +(h[2] || 0); const m = s.replace(/\.(?=\d{3})/g, "").match(/\d+(?:,\d+)?/); return m ? +m[0].replace(",", ".") : null; };
  const vivo = (caja, dibujar) => { let w0 = 0; const f = () => { const w = Math.round(caja.clientWidth); if (w && Math.abs(w - w0) > 1) { w0 = w; caja.innerHTML = dibujar(w); } }; new ResizeObserver(f).observe(caja); f(); };

  /* Tanteo: el tamano de cada numero son los games ganados */
  const tanteo = (a, b, sets, cl = "") => { const mx = Math.max(4, ...sets.flat()); const fila = (n, k) => `<div class="tf"><span class="tn">${n}</span>${sets.map(s => `<b class="${s[k] > s[1 - k] ? (k ? "gb" : "ga") : "pe"}" style="--k:${s[k] / mx}">${s[k]}</b>`).join("")}</div>`; return `<div class="tan ${cl}" style="--n:${sets.length}" role="img" aria-label="${E(a.replace(/<[^>]+>/g, "") + L(" y ", " and ") + b.replace(/<[^>]+>/g, "") + ": " + sets.map(s => s.join("-")).join(", "))}">${fila(a, 0)}${fila(b, 1)}</div>`; };
  const leer = t => { const m = t.match(/^(?:(?:A|[Bb]eat|[Dd]ef\.) ([^:]+): )?((?:\d{1,2}-\d{1,2}(?: \(\d+\))?(?:, | y | and |,)?)+)(.*)$/); if (!m) return null; let r = m[3].trim(), op = m[1]; if (!op) { const o = r.match(/^a ([A-ZÁÉÍÓÚÑ][\wÀ-ÿ.'-]+(?: [A-ZÁÉÍÓÚÑ][\wÀ-ÿ.'-]+)*)(.*)$/); if (o) { op = o[1]; r = o[2].trim(); } } return { op, s: [...m[2].matchAll(/(\d{1,2})-(\d{1,2})/g)].map(x => [+x[1], +x[2]]), r: r.replace(/^[,.]\s*/, "") }; };

  /* Pelotas contadas, cuando el numero se puede contar */
  const contar = (n, d) => { let si, no; let m;
    if ((m = n.match(/^(\d+)\/(\d+)$/))) { si = +m[1]; no = m[2] - si; }
    else if ((m = n.match(/^(\d+)-(\d+)$/)) && /triunfos|derrotas|porcentaje|récord de|partidos|wins|losses|record|percentage/i.test(d)) { si = +m[1]; no = +m[2]; }
    else if ((m = d.match(/^(?:de l[oa]s|of the)(?: top)? (\d+)/)) && /^\d+$/.test(n)) { si = +n; no = m[1] - si; }
    else if (/^\d+$/.test(n) && /seguid[oa]s|en fila|invicto|straight|in a row|consecutive/i.test(d) && !/semanas|weeks/.test(d)) { si = +n; no = 0; }
    return si + no > 3 && si + no <= 130 ? `<span class="pels" aria-hidden="true">${"<i></i>".repeat(si)}${'<i class="v"></i>'.repeat(no)}</span>` : ""; };
  const datos = (e, i) => { const ds = qa(e, ".bq-dato").map(d => [tt(q(d, "strong")), tt(q(d, "span"))]); let k = ds.findIndex(d => contar(...d)); if (k < 0) k = 0; const p = ds.splice(k, 1)[0];
    return `<div class="dt ${i % 2 ? "inv" : ""}"><p class="dt1"><b class="${p[0].length > 4 ? "la" : ""}">${E(p[0])}</b><span>${E(p[1])}</span></p>${contar(...p)}<div class="dt2">${ds.map(d => `<p><b>${E(d[0])}</b> ${E(d[1])}</p>${contar(...d)}`).join("")}</div></div>`; };

  /* Frente a frente: la red al medio y tiros hacia cada lado */
  const versus = e => { const j = qa(e, ".vs-jug").map(x => [tt(q(x, "strong")), tt(q(x, "span"))]); const f = qa(e, ".vs-fila").map(x => { const v = qa(x, ".vs-v"); return { a: tt(v[0]), b: tt(v[1]), d: tt(q(x, ".vs-dato")), ga: v[0].classList.contains("dest"), gb: v[1].classList.contains("dest") }; });
    const lado = (v, mx, g, c, liso) => `<div class="vl ${c} ${g ? "g" : ""}"><b${v.length > 7 ? " class=\"lg\"" : ""}>${E(v)}</b>${liso || v.length > 7 ? "" : `<i style="--l:${mx ? (valor(v) || 0) / mx : 0}"></i>`}</div>`;
    return `<div class="vx"><div class="vh"><p><strong>${E(j[0][0])}</strong>${E(j[0][1])}</p><p><strong>${E(j[1][0])}</strong>${E(j[1][1])}</p></div>${f.map(r => { const liso = /preclasif|ranking/i.test(r.d) || /^\d+-\d+$/.test(r.a) || r.a.length > 7 || r.b.length > 7, mx = Math.max(valor(r.a) || 0, valor(r.b) || 0); return `<div class="vr"><span class="vd">${E(r.d)}</span>${lado(r.a, mx, r.ga, "iz", liso)}${lado(r.b, mx, r.gb, "de", liso)}</div>`; }).join("")}</div>`; };

  /* Partido: la linea se inclina hacia quien va ganando. Cronologia: la pelota pica de fecha en fecha */
  const linea = (e, nombres) => { const f = qa(e, "li").map(l => ({ g: l.classList.contains("gano") ? 1 : l.classList.contains("perdio") ? -1 : 0, c: tt(q(l, ".bq-cuando")), t: tt(q(l, ".bq-que")) })); const juego = f.every(x => /set/i.test(x.c)) && f.some(x => x.g < 0);
    let ant = ""; const o = document.createElement("div"); o.className = "ln " + (juego ? "ju" : "cr");
    o.innerHTML = `${juego && nombres ? `<p class="lh"><span>${E(nombres[1])}</span><span>${E(nombres[0])}</span></p>` : ""}<ol>${f.map(x => { const c = x.c === ant ? "" : x.c; ant = x.c; return `<li class="${x.g < 0 ? "no" : ""}"><b>${E(c)}</b><span>${E(x.t)}</span></li>`; }).join("")}</ol><div class="lz" aria-hidden="true"></div>`;
    const pinta = () => { const z = q(o, ".lz"), W = z.clientWidth, H = o.clientHeight, y0 = o.getBoundingClientRect().top; if (!W || !H) return; const ys = qa(o, "li").map(l => l.getBoundingClientRect().top - y0 + 13); let s = "";
      if (juego) { const c = W / 2, paso = W / 2 - 14; let ac = 0; const mx = Math.max(...f.map(x => Math.abs(ac += x.g))); ac = 0; const pts = f.map((x, i) => [c + (ac += x.g) / mx * paso, ys[i]]); const ini = ys[0] - 34; s = `<path d="M${c} ${ini}V${ys.at(-1) + 14}" stroke="#35495d" stroke-width="2"/><path class="traz" pathLength="1" d="M${c} ${ini}${pts.map(p => `L${p[0]} ${p[1]}`).join("")}" fill="none" stroke="${PEL}" stroke-width="3" stroke-linejoin="round"/>${pts.map((p, i) => pelota(p[0], p[1], i === pts.length - 1 ? 11 : 7, f[i].g > 0)).join("")}`; }
      else { const x = W - 12; s = ys.slice(1).map((y, i) => { const d = y - ys[i], b = Math.min(W - 16, d * .62); return `<path class="traz" pathLength="1" d="M${x} ${ys[i]}C${x - b * 1.25} ${ys[i] + d * .22} ${x - b * 1.25} ${y - d * .22} ${x} ${y}" fill="none" stroke="#5d7890" stroke-width="2"/>`; }).join("") + ys.map((y, i) => pelota(x, y, i === ys.length - 1 ? 9 : 6, f[i].g >= 0)).join(""); }
      z.innerHTML = `<svg width="${W}" height="${H}">${s}</svg>`; };
    new ResizeObserver(pinta).observe(o); return o; };

  /* Comparar cantidades: todos sacan del mismo punto y gana el que llega mas lejos */
  const tiros = (it, w) => { const mar = Math.min(w * .6, Math.max(w < 480 ? 120 : 190, ...it.map(d => d.n.length * 7.9 + d.t.length * 9 + 34))), mx = Math.max(...it.map(d => d.v)), X = v => 10 + v / mx * (w - mar - 20), al = X(mx) * .3, by = al + 22, s = [...it].sort((a, b) => b.v - a.v), H = by + 30 + s.length * 29;
    return `<svg width="${w}" height="${H}" role="img" aria-label="${E(it.map(d => d.n + ": " + d.t).join("; "))}"><path d="M0 ${by}H${w}" stroke="#5d7890" stroke-width="2"/>${[...s].reverse().map((d, i, a) => { const x = X(d.v), h = al * 2 * (d.v / mx), p = i === a.length - 1; return `<path class="traz" pathLength="1" d="M10 ${by}Q${10 + (x - 10) * .52} ${by - h} ${x} ${by}" fill="none" stroke="${p ? PEL : "#6d879f"}" stroke-width="${p ? 3 : 2}"/>`; }).join("")}${s.map((d, i) => { const x = X(d.v), y = by + 30 + i * 29; return `<path d="M${x} ${by}V${y - 5}H${x + 9}" fill="none" stroke="#41586d"/>${pelota(x, by, i ? 6 : 9, !i)}<text x="${x + 15}" y="${y}" fill="${i ? SU : TX}" font-size="16"><tspan class="gn" fill="${TX}">${E(d.t)}</tspan><tspan dx="7">${E(d.n)}</tspan></text>`; }).join("")}</svg>`; };
  const curva = (it, w) => { const H = 250, vs = it.map(d => d.v), a = Math.min(...vs) - 8, b = Math.max(...vs) + 6, X = i => 26 + i * (w - 52) / (it.length - 1), Y = v => 44 + (b - v) / (b - a) * (H - 100), m = vs.indexOf(Math.min(...vs));
    return `<svg width="${w}" height="${H}" role="img" aria-label="${E(it.map(d => d.n + ": " + d.t).join("; "))}"><path class="traz" pathLength="1" d="${it.map((d, i) => (i ? "L" : "M") + X(i) + " " + Y(d.v)).join("")}" fill="none" stroke="#6d879f" stroke-width="3" stroke-linejoin="round"/>${it.map((d, i) => `${pelota(X(i), Y(d.v), i === m ? 11 : 6, i === m)}<text class="gn" text-anchor="middle" x="${X(i)}" y="${Y(d.v) - 18}" font-size="${i === m ? 34 : 22}" fill="${i === m ? PEL : TX}">${E(d.t)}</text><text text-anchor="middle" x="${X(i)}" y="${H - 8}" font-size="15" fill="${SU}">${E(d.n)}</text>`).join("")}</svg>`; };
  const barras = e => { const it = qa(e, ".bq-fila").map(f => ({ n: tt(q(f, ".bq-nom")).replace(/^\d+\. /, ""), t: tt(q(f, ".bq-val")), v: valor(tt(q(f, ".bq-val"))) || 0 })); const o = document.createElement("div"); o.className = "gsvg"; setTimeout(() => vivo(o, w => it.every(d => /^Set \d/.test(d.n)) ? curva(it, w) : tiros(it, w))); return o; };

  /* Subidas en el ranking */
  const subida = e => { let it = qa(e, ".asc-fila").map(f => ({ n: tt(q(f, ".asc-nom")), a: +tt(q(f, ".asc-d")), b: +(tt(q(f, ".asc-h")) || tt(q(f, ".asc-pos"))) })); if (!it.length) it = qa(e, ".ps-et").map(f => { const m = tt(q(f, "small")).match(/(\d+)\D+(\d+)/); return { n: tt(q(f, "b")), a: +m[1], b: +m[2] }; });
    const o = document.createElement("div"); o.className = "gsvg"; const sep = (ys, m) => { const r = ys.map((y, i) => [y, i]).sort((a, b) => a[0] - b[0]); for (let i = 1; i < r.length; i++) if (r[i][0] - r[i - 1][0] < m) r[i][0] = r[i - 1][0] + m; const s = []; r.forEach(([y, i]) => s[i] = y); return s; };
    setTimeout(() => vivo(o, w => { const H = 440, l = 52, d = w < 480 ? 132 : 190, vs = it.flatMap(x => [x.a, x.b]), mn = Math.log(Math.min(...vs)), mx = Math.log(Math.max(...vs)), Y = v => 50 + (Math.log(v) - mn) / (mx - mn) * (H - 96), ya = sep(it.map(x => Y(x.a)), 22), yb = sep(it.map(x => Y(x.b)), 25);
      return `<svg width="${w}" height="${H + 14}" role="img" aria-label="${E(it.map(x => `${x.n}: ${x.a} → ${x.b}`).join("; "))}"><text x="0" y="16" font-size="15" fill="${SU}">${L("Enero", "January")}</text><text x="${w - d + 14}" y="16" font-size="15" fill="${SU}">${L("Noviembre", "November")}</text>${it.map((x, i) => i).reverse().map(i => { const x = it[i], p = !i; return `<path class="traz" pathLength="1" d="M${l} ${Y(x.a)}C${l + (w - d - l) * .55} ${Y(x.a)} ${l + (w - d - l) * .5} ${Y(x.b)} ${w - d} ${Y(x.b)}" fill="none" stroke="${p ? PEL : "#6d879f"}" stroke-width="${p ? 4 : 2}"/>${pelota(w - d, Y(x.b), p ? 10 : 6, p)}<text class="gn" x="${l - 12}" y="${ya[i] + 6}" text-anchor="end" font-size="18" fill="${p ? TX : SU}">${x.a}</text><text class="gn" x="${w - d + 18}" y="${yb[i] + (p ? 10 : 6)}" font-size="${p ? 34 : 22}" fill="${p ? PEL : TX}">${x.b}<tspan dx="8" font-size="${p ? 25 : 19}" fill="${TX}">${E(x.n)}</tspan></text>`; }).join("")}</svg>`; })); return o; };

  /* Listas de nombres */
  const nombres = e => { const it = qa(e, ".bq-tarj").map(c => { const im = q(c, ".tj-foto img"); return { s: tt(q(c, ".bq-sup")).replace(/^\d+ · /, "").replace(" · ", ", "), n: tt(q(c, "strong")), p: tt(q(c, ".tj-pie")), f: im ? im.getAttribute("src") : "" }; }); const ps = it.map(x => leer(x.p));
    if (ps.filter(Boolean).length >= Math.max(2, it.length * .6)) return `<div class="tl2">${it.map((x, i) => { const r = ps[i]; return `<div class="tj2"><p class="ts">${E(x.s)}</p>${r ? tanteo(E(x.n), r.op ? E(r.op) : L("Rival", "Opponent"), r.s, "med") + (r.r ? `<p class="tr">${E(r.r[0].toUpperCase() + r.r.slice(1))}</p>` : "") : `<p class="nn">${E(x.n)}</p><p class="tr">${E(x.p)}</p>`}</div>`; }).join("")}</div>`;
    const g = {}; it.forEach(x => (g[x.n] ??= []).push(x)); const ks = Object.keys(g);
    if (it.length > 4 && ks.length < it.length) { const mx = Math.max(...ks.map(k => g[k].length)); return `<div class="rep">${ks.sort((a, b) => g[b].length - g[a].length).map(k => `<p style="--r:${g[k].length / mx}"><b>${E(k)}</b><span>${g[k].map(x => E(x.s)).join(", ")}</span></p>`).join("")}</div>`; }
    return `<div class="elen ${it.some(x => x.f) ? "cf" : ""}">${it.map(x => `<p>${x.f ? `<img src="${E(x.f)}" alt="" loading="lazy">` : ""}<span><b>${E(x.n)}</b> <em>${E(x.s)}</em>${x.p && !/^(Clasificado|Qualified)$/.test(x.p) ? `<small>${E(x.p)}</small>` : ""}</span></p>`).join("")}</div>`; };

  const serie = e => `<div class="tl2">${qa(e, ".sr-par").map(p => { const j = qa(p, ".sr-jug").map(x => ({ n: tt(q(x, ".sr-nom")), s: qa(x, ".sr-sets b").map(b => { const c = b.cloneNode(true); qa(c, "sup").forEach(u => u.remove()); return parseInt(tt(c), 10) || 0; }) })), t = tt(q(p, ".sr-tipo")).replace(" · ", ", "); return `<div class="tj2"><p class="ts">${E(t)}</p>${j.length === 2 && j[0].s.length ? tanteo(E(j[0].n), E(j[1].n), j[0].s.map((v, i) => [v, j[1].s[i] ?? 0]), "med") : `<p class="nn">${E(tt(q(p, ".sr-pend")))}</p>`}${q(p, ".sr-nota") ? `<p class="tr">${E(tt(q(p, ".sr-nota")))}</p>` : ""}</div>`; }).join("")}</div>`;
  const planilla = e => `<div class="pl" tabindex="0">${qa(e, ".cd-col").map(c => `<section><h4>${E(tt(q(c, "h4")))}</h4><div>${qa(c, ".cd-cruce").map(x => `<div class="pc">${qa(x, ".cd-eq").map(t => `<p class="${t.classList.contains("gana") ? "g" : ""}"><span>${E(tt(q(t, "span")))}</span><b>${E(tt(q(t, "b")))}</b></p>`).join("")}${q(x, "small") ? `<small>${E(tt(q(x, "small")))}</small>` : ""}</div>`).join("")}</div></section>`).join("")}</div>`;
  const horario = e => { const f = qa(e, ".hr-fila"); return `<p class="hs"><b>${E(tt(q(f[0], "strong")))}</b> ${L("en", "in")} ${E(tt(q(f[0], ".hr-et")))}.${f[1] ? ` ${L("En tu horario", "Your time")}, <b class="hr-local" data-utc="${E(q(f[1], ".hr-local").dataset.utc)}"></b>.` : ""}</p>`; };

  const camino = e => `<div class="tl2">${qa(e, ".cm-paso").map(p => { const n = tt(q(p, "strong")), m = leer(tt(q(p, ".cm-score"))); return `<div class="tj2"><p class="ts">${E(tt(q(p, ".cm-ronda")))}</p><p class="nn">${E(n)}</p><p class="tr">${E(tt(q(p, ".cm-score")))}</p></div>`; }).join("")}</div>`;

  const T = { camino, datos, versus, barras, tarjetas: nombres, serie, cuadro: planilla, ascenso: subida, pisos: subida, horario };
  return { tanteo, redibujar(raiz, nom) { let nd = 0; const vs = q(raiz, ".bq-versus"), par = vs ? qa(vs, ".vs-jug strong").map(tt) : nom; const ap = n => n && n.replace("Juan Martín ", "").replace(/^(Roger|Rafael|Daniil|Carlos|Alexander) /, "");
      qa(raiz, "section.bq").forEach(e => { const k = [...e.classList].map(c => c.replace("bq-", "")).find(c => T[c] || c === "linea"); if (!k) return; const f = document.createElement("figure"); f.className = "gfx g-" + k; const h = tt(q(e, ".bq-tit")), fu = tt(q(e, ".bq-fuente"));
        let c; try { c = k === "linea" ? linea(e, par && par.map(ap)) : T[k](e, k === "datos" ? nd++ : 0); } catch (err) { console.error("grafico", k, err); return; }
        f.innerHTML = `<h3>${E(h)}</h3>`; if (typeof c === "string") f.insertAdjacentHTML("beforeend", c); else f.append(c); if (fu) f.insertAdjacentHTML("beforeend", `<figcaption>${E(fu)}</figcaption>`); e.replaceWith(f); });
      if (!quieto) { const ob = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add("ya"); ob.unobserve(x.target); } }), { threshold: .25 }); qa(raiz, ".gfx").forEach(f => { f.classList.add("mov"); ob.observe(f); }); } } };
})();
$$('[data-sets]').forEach((e) => { const [a, b] = JSON.parse(e.dataset.nombres); e.innerHTML = G.tanteo(a, b, JSON.parse(e.dataset.sets)); });
const rica = $('.rica');
if (rica) {
  const dt = $('.ficha [data-sets]');
  G.redibujar(rica, dt && JSON.parse(dt.dataset.nombres));
  $$('.hr-local', rica).forEach((e) => { const d = new Date(e.dataset.utc), l = EN ? 'en' : 'es', w = d.toLocaleDateString(l, { weekday: 'long' }); e.textContent = `${w[0].toUpperCase()}${w.slice(1)} ${d.getDate()}, ${d.toLocaleTimeString(l, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}`; });
}

// ---------- Video: el reproductor (sin cookies) se carga recién al tocarlo ----------
$$('.yt').forEach((b) => b.addEventListener('click', () => {
  const f = document.createElement('iframe'); f.className = 'yt-frame'; f.title = b.getAttribute('aria-label'); f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
  f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.id}?autoplay=1&rel=0`; b.replaceWith(f);
}));

// ---------- Cabecera ----------
const cab = $('#cab'), abrir = $('.abrir');
if (cab) {
  const menu = (v) => { cab.classList.toggle('menu', v); abrir.setAttribute('aria-expanded', v); };
  abrir.addEventListener('click', () => menu(!cab.classList.contains('menu')));
  addEventListener('keydown', (e) => e.key === 'Escape' && menu(false));
  const fija = () => cab.classList.toggle('fija', scrollY > 120); addEventListener('scroll', fija, { passive: true }); fija();
}

// ---------- Portada: el mouse o el teclado eligen la historia; en el celular, el primer toque la muestra y el segundo la abre ----------
const riel = $('#riel');
if (riel) {
  const hs = JSON.parse($('#historias').textContent), bs = $$('a', riel), tomas = $$('.toma'); let cual = 0;
  const ver = (i) => { if (i === cual) return; cual = i; const h = hs[i]; $('#h-tit').textContent = h.t; $('#h-baj').textContent = h.b; $('#h-fec').textContent = h.f; $('#h-cred').textContent = h.k; $('#h-link').href = $('#h-leer').href = bs[i].href; tomas.forEach((t, j) => t.classList.toggle('on', j === i)); bs.forEach((b, j) => b.classList.toggle('on', j === i)); };
  bs.forEach((b, i) => { b.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && ver(i)); b.addEventListener('focus', () => b.matches(':focus-visible') && ver(i)); b.addEventListener('click', (e) => { if (i !== cual) { e.preventDefault(); ver(i); } }); });
}

// ---------- Ranking: fotos que se abren ----------
$$('.top').forEach((t) => { const js = $$('.jug', t), ab = (j) => js.forEach((x) => x.setAttribute('aria-expanded', x === j)); js.forEach((j) => { j.addEventListener('click', () => ab(j)); j.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && innerWidth > 680 && ab(j)); }); });
const llano = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// Buscador del ranking: los 100 primeros ya están en la página; el resto se descarga la primera vez que se busca
const rkI = $('[data-filtra]');
if (rkI) {
  const bus = $('#rk-bus'), nota = $('#rk-nota'), texto = nota.textContent, otros = $$('.rk-l:not(.rk-bus)').map((l) => l.parentElement); let mas = null, pedido;
  const N = (x) => Number(x).toLocaleString(EN ? 'en-US' : 'es-AR'), tope = 20;
  const base = $$('.rk-l:not(.rk-bus) li').map((li) => ({ li, t: li.closest('[role=tabpanel]').id.endsWith('-a') ? 'ATP' : 'WTA', n: llano(li.children[2].firstChild.textContent) }));
  const cargar = () => pedido ||= fetch(`${PRE}/ranking-mas.json`).then((r) => r.json()).then((d) => { mas = ['atp', 'wta'].flatMap((t) => d[t].map((j) => ({ j, t: t.toUpperCase(), n: llano(j[1]) }))); }).catch(() => { pedido = null; });
  const buscar = () => {
    const v = llano(rkI.value.trim()), hay = v.length > 1; bus.hidden = !hay; otros.forEach((o) => { o.style.display = hay ? 'none' : ''; }); bus.replaceChildren();
    if (!hay) { nota.textContent = texto; return; }
    const r = [...base, ...(mas || [])].filter((x) => v.split(/\s+/).every((p) => x.n.includes(p)));
    for (const x of r.slice(0, tope)) {
      let li; if (x.li) { li = x.li.cloneNode(true); li.hidden = false; } else { li = document.createElement('li'); li.style.setProperty('--p', 0); const b = document.createElement('b'), f = document.createElement(x.j[2] ? 'img' : 'span'), s = document.createElement('span'), p = document.createElement('span'); b.textContent = x.j[0]; f.className = 'bandera'; if (x.j[2]) { f.src = `/banderas/${x.j[2]}.svg`; f.alt = ''; } s.textContent = x.j[1]; p.textContent = N(x.j[3]); li.append(b, f, s, p); }
      const c = document.createElement('small'); c.className = 'rk-c'; c.textContent = x.t; li.children[2].append(c); bus.append(li);
    }
    nota.textContent = !r.length ? (mas ? L(`No encontramos a “${rkI.value.trim()}” en el ranking.`, `We could not find “${rkI.value.trim()}” in the rankings.`) : L('Buscando…', 'Searching…')) : r.length > tope ? L(`${r.length} coincidencias. Se muestran las primeras ${tope}.`, `${r.length} matches. Showing the first ${tope}.`) : r.length === 1 ? L('1 coincidencia', '1 match') : L(`${r.length} coincidencias`, `${r.length} matches`);
  };
  rkI.addEventListener('focus', cargar, { once: true });
  rkI.addEventListener('input', () => { buscar(); if (!mas) cargar().then(buscar); });
  const q0 = new URLSearchParams(location.search).get('q'); if (q0) { rkI.value = q0; buscar(); cargar().then(buscar); $('.rk-b').scrollIntoView({ block: 'center' }); }
}

// ---------- Pestañas ----------
$$('[data-tabs]').forEach((box) => { const bs = $$('[role=tab]', box).filter((b) => b.closest('[data-tabs]') === box); bs.forEach((b) => b.addEventListener('click', () => bs.forEach((x) => { x.setAttribute('aria-selected', x === b); $$(`[id="${x.getAttribute('aria-controls')}"],[data-con="${x.getAttribute('aria-controls')}"]`).forEach((c) => c.classList.toggle('oculto', x !== b)); }))); });

// ---------- Noticias: filtros, buscador y «ver más» ----------
const nl = $('#nl');
if (nl) {
  const ns = $$('.nota', nl), mas = $('#masn'), fs = $$('.filtros button'), PASO = 6; let cat = '', cuantas = PASO + 1;
  const q = new URLSearchParams(location.search).get('q') || ''; const guardado = !q && JSON.parse(sessionStorage.getItem('att-noticias') || 'null'); if (guardado) [cat, cuantas] = guardado;
  const pinta = () => { const v = ns.filter((n) => q ? llano(n.textContent).includes(llano(q)) : !cat || n.dataset.c.split(' ').includes(cat)); ns.forEach((n) => { const k = v.indexOf(n); n.hidden = k < 0 || k >= cuantas; n.classList.toggle('gr', k === 0); }); const f = v.length - cuantas; mas.hidden = f <= 0; mas.textContent = L(`Ver ${Math.min(PASO, f)} más`, `Show ${Math.min(PASO, f)} more`); fs.forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === cat)); if (!q) try { sessionStorage.setItem('att-noticias', JSON.stringify([cat, cuantas])); } catch {} return v; };
  fs.forEach((b) => b.addEventListener('click', () => { cat = b.dataset.v; cuantas = PASO + 1; pinta(); }));
  mas.addEventListener('click', () => { const k = cuantas; cuantas += PASO; const v = pinta(); $('a', v[k])?.focus({ preventScroll: true }); });
  const v = pinta(); if (q) { const i = $('#busqueda-info'); i.hidden = false; i.textContent = v.length ? L(`Resultados para “${q}”: ${v.length}`, `Results for “${q}”: ${v.length}`) : L(`No hay notas que coincidan con “${q}”.`, `No stories match “${q}”.`); $('.filtros').hidden = true; }
}

// ---------- Resultados: elegir torneo ----------
$$('.rt').forEach((rt) => { const bs = $$('button', rt); bs.forEach((b) => b.addEventListener('click', () => bs.forEach((x) => { x.setAttribute('aria-pressed', x === b); document.getElementById(x.dataset.v).classList.toggle('oculto', x !== b); }))); });

// ---------- Cuadro interactivo: una ventana de rondas que se mueve, y el camino completo de quien elijas ----------
$$('[data-cuadro]').forEach((c) => {
  const sc = $('.cuadro-scroll', c), cols = $$('.rcol', c), R = cols.length, chips = $$('.ronda-chip', c), [ant, sig] = $$('.c-f', c), ayuda = $('.cuadro-ayuda', c), bus = $('[data-buscar]', c);
  if (!R || !ant) return;
  if (R === 1) { c.classList.add('solo'); return; } // solo la final: no hay rondas que recorrer
  const slots = cols.map((x) => $$('.slot', x)), js = $$('.cj[data-j]', c), regular = slots.every((s, k) => s.length === 2 ** (R - 1 - k));
  const fotos = JSON.parse($('.c-fotos', c)?.textContent || '{}'), nomR = chips.map((x) => x.textContent), txt = (e) => (e ? e.textContent.trim() : ''), ayuda0 = ayuda.textContent;
  const ult = Number(c.dataset.ult), campeon = $('.cj.gana', cols[R - 1])?.dataset.j; let i = 0, n = 0, parte = 0, tocado = false, sel = null;
  c.classList.add('js'); sc.tabIndex = 0; sc.setAttribute('role', 'group'); sc.setAttribute('aria-label', L('Cuadro. Con las flechas izquierda y derecha cambiás de ronda.', 'Draw. Use the left and right arrows to change round.'));

  // Cuando la primera ronda a la vista es larga, se puede ver por partes: cada una lleva a una semifinal
  const partes = document.createElement('div'); partes.className = 'c-partes'; partes.setAttribute('role', 'group'); partes.setAttribute('aria-label', L('Parte del cuadro', 'Section of the draw'));
  if (regular && R >= 5) [0, 1, 2, 3, 4].forEach((q) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = q ? L(`Parte ${q}`, `Section ${q}`) : L('Todo el cuadro', 'Full draw'); const g = q && $('.cj.gana .n', slots[R - 3][q - 1]); if (g) { const s = document.createElement('small'); s.textContent = txt(g).replace(/\s*\[[^\]]*\]/g, '').split(' ').slice(-1)[0]; b.append(s); } b.addEventListener('click', () => { parte = q; pintar(); }); partes.append(b); });
  sc.before(partes);
  const enParte = (k, s) => { const m = slots[k].length; return !parte || m === 1 || (m === 2 ? s === (parte - 1) >> 1 : Math.floor(s / (m / 4)) === parte - 1); };

  const pintar = (dir = 0) => {
    i = Math.max(0, Math.min(i, R - n)); const conPartes = regular && R >= 5 && slots[i].length >= 16; if (!conPartes) parte = 0; partes.hidden = !conPartes;
    cols.forEach((x, k) => { x.hidden = k < i || k >= i + n; x.classList.toggle('ultima', k === i + n - 1 && k < R - 1); slots[k].forEach((s, z) => { s.hidden = !enParte(k, z); }); });
    chips.forEach((x, k) => { const v = k >= i && k < i + n; x.classList.toggle('on', v); x.setAttribute('aria-pressed', v); }); $$('button', partes).forEach((b, q) => b.setAttribute('aria-pressed', q === parte));
    ant.disabled = i === 0; sig.disabled = i >= R - n;
    const caja = chips[i].parentElement; caja.scrollTo({ left: chips[i].offsetLeft - caja.offsetLeft - 40 });
    const paso = $(`.c-cam [data-k="${i}"]`, c); if (paso && tocado) { const li = paso.parentElement; li.parentElement.scrollTo({ left: li.offsetLeft - li.parentElement.offsetLeft }); }
    if (dir && !quieto) $('.cuadro-grid', c).animate([{ transform: `translateX(${dir * 46}px)`, opacity: .35 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
  };
  const ir = (k) => { const v = Math.max(0, Math.min(k, R - n)), d = Math.sign(v - i); tocado = true; i = v; pintar(d); };
  const ancho = $$(".cj", c).some((x) => $$(".sets i", x).length > 3) ? 285 : 228; // a cinco sets hace falta más lugar para el nombre
  const medir = () => { const w = sc.clientWidth; if (!w) return; const m = Math.min(R, innerWidth <= 680 ? 1 : Math.max(2, Math.floor(w / ancho))); if (m === n) return; n = m; if (!tocado) i = ult === R - 1 ? (n === 1 ? Math.max(0, R - 3) : R - n) : ult; pintar(); };
  [ant, sig].forEach((b) => b.addEventListener('click', () => ir(i + Number(b.dataset.paso))));
  chips.forEach((b, k) => b.addEventListener('click', () => ir(k)));
  sc.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); ir(i + d); } });
  let x0, y0; sc.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  sc.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.6) ir(i - Math.sign(dx)); }, { passive: true });

  // El camino: todos los partidos de una persona en una línea, aunque su ronda no esté a la vista
  const cam = document.createElement('section'); cam.className = 'c-cam'; cam.hidden = true; sc.before(cam);
  const E = (s) => String(s).replace(/[&<>"]/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[z]);
  const camino = (id) => cols.map((col, k) => { const b = $$('.cj[data-j]', col).find((x) => x.dataset.j === id); if (!b) return null; const o = $$('.cj', b.parentElement).find((x) => x !== b), s = $$('.sets i', b).map(txt), t = o ? $$('.sets i', o).map(txt) : []; return { k, b, o, s, t, g: b.classList.contains('gana'), p: b.classList.contains('pierde'), pie: txt($('.cm-pie', b.parentElement)), z: slots[k].indexOf(b.closest('.slot')) }; }).filter(Boolean);
  const mostrar = (id, propio) => {
    const ps = id ? camino(id) : []; js.forEach((x) => x.classList.toggle('sel', !!id && x.dataset.j === id)); c.classList.toggle('foco', !!id && propio); cam.hidden = !ps.length; cam.classList.toggle('fijo', !!propio); if (!ps.length) return ps;
    const f = ps[ps.length - 1], b = f.b, sg = ps.reduce((a, x) => a + x.s.filter((v, h) => +v > +x.t[h]).length, 0), sp = ps.reduce((a, x) => a + x.s.filter((v, h) => +v < +x.t[h]).length, 0), foto = fotos[id];
    const est = f.p ? L(`Llegó hasta: ${nomR[f.k]}`, `Reached: ${nomR[f.k]}`) : f.g && f.k === R - 1 ? c.dataset.campeon : L(`En carrera: ${nomR[f.k]}`, `Still in: ${nomR[f.k]}`);
    cam.innerHTML = `<div class="cam-q">${foto ? `<img class="cam-f" src="${E(foto[0])}" alt="" style="object-position:${E(foto[1])}" onerror="this.remove()">` : ''}<div><strong class="cond">${E(txt($('.n', b)))}</strong><span>${$('.bandera,.banderas2', b)?.outerHTML || ''}<b>${E(est)}</b>${sg + sp ? `<i>${L(`${sg} ${sg === 1 ? 'set ganado' : 'sets ganados'}, ${sp} ${sp === 1 ? 'perdido' : 'perdidos'}`, `${sg} ${sg === 1 ? 'set' : 'sets'} won, ${sp} lost`)}</i>` : ''}</span></div>${propio ? `<button type="button" class="cam-x">${L('Quitar', 'Clear')}</button>` : ''}</div>
<ol>${ps.map((x) => `<li class="${x.g ? 'g' : x.p ? 'p' : ''}"><button type="button" data-k="${x.k}" data-z="${x.z}"><span class="cam-r">${E(nomR[x.k])}</span><span class="cam-v">${x.o && $('.n', x.o) ? E(txt($('.n', x.o))) : x.o ? L('Rival por definir', 'Opponent TBD') : L('Sin datos', 'No data')}</span><span class="cam-s">${x.s.length ? x.s.map((v, h) => `<i${+v > +x.t[h] ? ' class="g"' : ''}>${E(v)}-${E(x.t[h])}</i>`).join('') + (x.pie ? ` ${E(x.pie)}` : '') : x.o ? E(x.pie) : ''}</span></button></li>`).join('')}</ol>`;
    $$('ol button', cam).forEach((q) => q.addEventListener('click', () => { if (parte) parte = Math.floor(+q.dataset.z / (slots[+q.dataset.k].length / 4)) + 1 || parte; ir(+q.dataset.k); }));
    $('.cam-x', cam)?.addEventListener('click', () => elegir(null)); return ps;
  };
  const elegir = (id) => { sel = id; ayuda.textContent = ayuda0; if (id) return mostrar(id, true); if (bus) bus.value = ''; return mostrar(campeon, false); };
  js.forEach((x) => { x.addEventListener('click', () => elegir(sel === x.dataset.j ? null : x.dataset.j)); x.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && js.forEach((y) => y.classList.toggle('pasa', y.dataset.j === x.dataset.j))); x.addEventListener('pointerleave', () => js.forEach((y) => y.classList.remove('pasa'))); });
  bus?.addEventListener('input', () => {
    const v = llano(bus.value.trim()); if (v.length < 2) { if (sel) { const t = bus.value; elegir(null); bus.value = t; } ayuda.textContent = ayuda0; return; }
    const h = js.find((x) => llano(txt($('.n', x))).split(/\s+/).some((p) => p.startsWith(v))) || js.find((x) => llano(txt($('.n', x))).includes(v));
    if (!h) { ayuda.textContent = L(`No hay nadie con “${bus.value.trim()}” en este cuadro.`, `Nobody called “${bus.value.trim()}” in this draw.`); return; }
    const ps = elegir(h.dataset.j), f = ps[ps.length - 1]; if (f) { parte = 0; ir(f.k - n + 1); }
  });
  mostrar(campeon, false); new ResizeObserver(medir).observe(sc); medir();
});

// ---------- La temporada: la pelota recorre el año una vez, al aparecer ----------
$$('.vuelo svg').forEach((svg) => {
  const t = $('.tray', svg), bola = $('.bola', svg); if (!t || quieto) return; const largo = t.getTotalLength();
  const poner = (v) => { const p = t.getPointAtLength(largo * v); bola.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${v * 900})`); t.style.strokeDasharray = `${largo * v} ${largo}`; };
  new IntersectionObserver((e, ob) => { if (!e[0].isIntersecting) return; ob.disconnect(); const i = performance.now(); requestAnimationFrame(function paso(n) { const v = Math.max(0, Math.min(1, (n - i) / 2600)); poner(v); if (v < 1) requestAnimationFrame(paso); }); }, { threshold: .55 }).observe(svg);
});

// ---------- Buscador general ----------
const dlg = $('#buscar');
if (dlg) {
  const bq = $('#q'), br = $('#br'), E = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]); let D;
  const fila = (href, t, d = '') => `<a href="${PRE}${href}"><span>${E(t)}</span><span>${E(d)}</span></a>`;
  const buscar = () => { if (!D) return; const q = llano(bq.value.trim());
    if (q.length < 2) { br.innerHTML = `<h3>${L('Lo último', 'Latest')}</h3>${D.n.slice(0, 5).map((n) => fila(`/nota/${n[0]}`, n[1])).join('')}`; return; }
    const v = (xs, k, m) => xs.filter((x) => llano(x[k]).includes(q)).slice(0, m), ns = v(D.n, 1, 7), js = v(D.j, 0, 5), ts = v(D.t, 1, 5);
    br.innerHTML = (js.length ? `<h3>${L('Jugadores', 'Players')}</h3>${js.map((j) => fila(`/ranking?q=${encodeURIComponent(j[0])}`, j[0], `${L('N.º', 'No.')} ${j[1]} ${j[2].toUpperCase()}`)).join('')}` : '') + (ts.length ? `<h3>${L('Torneos', 'Tournaments')}</h3>${ts.map((t) => fila(`/torneo/${t[0]}`, t[1], t[2])).join('')}` : '') + (ns.length ? `<h3>${L('Noticias', 'News')}</h3>${ns.map((n) => fila(`/nota/${n[0]}`, n[1])).join('')}` : '') || `<h3>${L('No encontramos nada con', 'Nothing found for')} “${E(bq.value.trim())}”. ${L('Probá con un apellido o una ciudad.', 'Try a last name or a city.')}</h3>`; };
  $('#abrir-buscar').addEventListener('click', async (e) => { e.preventDefault(); bq.value = ''; dlg.showModal(); bq.focus(); if (!D) try { D = await (await fetch(`${PRE}/buscar.json`)).json(); } catch {} buscar(); });
  bq.addEventListener('input', buscar); dlg.addEventListener('click', (e) => (e.target === dlg || e.target.closest('[data-cerrar]')) && dlg.close());
}
})();

// Tira de resultados: flechas para avanzar y retroceder; solo aparecen si hay más de lo que entra
(() => {
  const ul = document.querySelector('.tira ul'), fs = [...document.querySelectorAll('.tira-f')];
  if (!ul || fs.length !== 2) return;
  const [ant, sig] = fs; let meta = null, fin; // meta: adónde va la tira, para que varios clics seguidos se sumen
  const pintar = () => {
    const max = ul.scrollWidth - ul.clientWidth;
    ant.disabled = ul.scrollLeft < 4; sig.disabled = ul.scrollLeft > max - 4;
  };
  const medir = () => { fs.forEach((b) => { b.hidden = true; }); const hay = ul.scrollWidth > ul.clientWidth + 4; fs.forEach((b) => { b.hidden = !hay; }); pintar(); };
  fs.forEach((b) => b.addEventListener('click', () => {
    const w = ul.firstElementChild.getBoundingClientRect().width, n = Math.max(1, Math.floor(ul.clientWidth / w));
    const max = ul.scrollWidth - ul.clientWidth, desde = meta ?? ul.scrollLeft;
    meta = Math.max(0, Math.min(max, (Math.round(desde / w) + Number(b.dataset.ir) * n) * w));
    ul.scrollTo({ left: meta, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }));
  ul.addEventListener('scroll', () => { pintar(); clearTimeout(fin); fin = setTimeout(() => { meta = null; }, 200); }, { passive: true });
  addEventListener('resize', medir); medir();
})();

// ---------- "En vivo" solo con datos recientes ----------
// Si el último dato de un partido tiene más de 90 minutos, deja de decir "En vivo", aunque el sitio no se haya vuelto a publicar.
(() => {
  const MAX = 90 * 60e3, abierta = Date.now();
  const L = (es, en) => document.documentElement.lang === 'en' ? en : es;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  if (!$('[data-visto],[data-hora]')) return;
  const revisar = () => {
    const ahora = Date.now();
    $$('[data-visto]').forEach((e) => {
      if (ahora - Date.parse(e.dataset.visto) <= MAX) return;
      e.removeAttribute('data-visto');
      if (e.matches('.tira')) { e.setAttribute('aria-label', L('Resultados a confirmar', 'Results to be confirmed')); $('.tira-tor strong', e).textContent = L('A confirmar', 'Unconfirmed'); return; }
      const punto = $('.vivo-dot', e), txt = punto && punto.nextSibling; if (!punto) return;
      e.classList.remove('en-vivo'); punto.parentNode.classList.remove('vivo');
      if (txt) txt.textContent = txt.textContent.replace(/En vivo|Live/, L('Resultado a confirmar', 'Result to be confirmed'));
      punto.remove();
    });
    $$('[data-hora]').forEach((e) => {
      if (ahora - Date.parse(e.dataset.hora) < 10 * 60e3) return;
      e.removeAttribute('data-hora'); const r = $('.ronda', e); if (r) r.textContent += L(' · Por empezar o en juego', ' · About to start or in play');
    });
    const v = $('#res-v'), tab = $('#res-t-v'), r = $('#res-t-r');
    if (v && r && tab.getAttribute('aria-selected') === 'true' && $('.partido', v) && !$('[data-visto]', v) && !v.dataset.listo) { v.dataset.listo = 1; r.click(); }
  };
  revisar(); setInterval(revisar, 60e3);
  // Al volver a una pestaña que quedó abierta, se trae la versión más nueva
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (Date.now() - abierta > 10 * 60e3) location.reload(); else revisar(); });
})();
