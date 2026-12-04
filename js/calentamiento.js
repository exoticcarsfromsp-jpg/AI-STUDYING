// FORJA · Calentamiento a medida del entrenamiento del día.
// Se genera a partir de los grupos musculares de la sesión, el lugar (gimnasio, casa o parque),
// la edad y el último peso registrado en el primer ejercicio principal (series de aproximación).

// Ejercicios de movilidad y activación. s = segundos (temporizador) · q = cantidad · a = animación 3D
const WU_DR = {
  pierna: [
    { n: "Sentadilla profunda con pausa", q: "10 reps", a: "sentadilla" },
    { n: "Zancada con giro de torso", q: "6 por lado", a: "zancada" },
    { n: "Balanceo de pierna frontal y lateral", q: "10 por lado", a: "zancada" },
    { n: "Movilidad de tobillo rodilla a pared", q: "10 por lado", a: "zancada" },
  ],
  gluteo: [
    { n: "Puente de glúteo con pausa arriba", q: "15 reps", a: "hip_thrust" },
    { n: "Patada de burro", q: "10 por lado", a: "patada" },
    { n: "Buenos días sin peso", q: "10 reps", a: "rumano" },
  ],
  empuje: [
    { n: "Círculos de brazos adelante y atrás", s: 30, a: "elevacion_lateral" },
    { n: "Dislocaciones con banda o palo", q: "12 reps", a: "press_militar" },
    { n: "Flexiones escapulares", q: "10 reps", a: "flexion" },
    { n: "Rotación externa con banda", q: "12 por lado", a: "face_pull" },
  ],
  tiron: [
    { n: "Colgarse de la barra relajado", s: 20, a: "dominada", w: ["gym", "park"] },
    { n: "Gato-camello", q: "10 reps", a: "hiperextension", w: ["home"] },
    { n: "Retracciones escapulares", q: "12 reps", a: "remo" },
    { n: "Face pull con banda ligera", q: "15 reps", a: "face_pull" },
    { n: "Rotaciones torácicas a cuatro patas", q: "8 por lado", a: "russian_twist" },
  ],
  brazo: [
    { n: "Círculos de muñeca y codo", s: 30, a: "curl" },
    { n: "Curl con banda ligera", q: "15 reps", a: "curl" },
  ],
  core: [
    { n: "Dead bug lento", q: "10 reps", a: "crunch" },
    { n: "Bird dog", q: "8 por lado", a: "hiperextension" },
    { n: "Plancha activa", s: 25, a: "plancha" },
  ],
  cardio: [
    { n: "Skipping suave", s: 30, a: "correr" },
    { n: "Talones al glúteo", s: 30, a: "correr" },
    { n: "Jumping jacks", s: 30, a: "jacks" },
  ],
};
// Activación general según el lugar y la zona que más trabaja hoy
const WU_GEN = {
  gym: { inf: ["Bicicleta estática suave", "bici"], sup: ["Remo en máquina suave", "remo_sentado"], mix: ["Elíptica suave", "correr"] },
  home: { inf: ["Jumping jacks y rodillas altas", "jacks"], sup: ["Jumping jacks y boxeo al aire", "jacks"], mix: ["Jumping jacks y rodillas altas", "jacks"] },
  park: { inf: ["Trote suave", "correr"], sup: ["Trote suave con círculos de brazos", "correr"], mix: ["Trote suave", "correr"] },
};
const WU_AREA = { pierna: ["pierna", "gluteo"], gemelo: ["pierna"], "glúteo": ["gluteo", "pierna"], pecho: ["empuje"], hombro: ["empuje", "tiron"], espalda: ["tiron"], brazo: ["brazo", "empuje"], core: ["core"], cardio: ["cardio"] };
const WU_TIT = { pierna: "Piernas", gluteo: "Glúteo y cadera", empuje: "Hombro y pecho", tiron: "Espalda y escápulas", brazo: "Codos y muñecas", core: "Core", cardio: "Ritmo cardíaco" };

const WU_Z = { pierna: ["cuadriceps", "isquios", "gemelo"], gluteo: ["gluteo"], empuje: ["pecho", "hombro"], tiron: ["dorsal", "trapecio"], brazo: ["biceps", "antebrazo"], core: ["abdomen", "oblicuos"], cardio: ["cuadriceps", "gemelo"] };
const r25 = (x, st) => Math.max(st, Math.round(x / st) * st);
const kg = (x) => (LANG == "en" ? String(x) : String(x).replace(".", ",")) + " kg";

function wuPlan(d) {
  const p = U.p || {}, where = p.where || "gym", ex = (d && d.ex) || [], dia = Math.max(0, U.routine.indexOf(d));
  const gs = ex.map(eg), cnt = {};
  for (const g of gs) for (const a of WU_AREA[g] || []) cnt[a] = (cnt[a] || 0) + 1;
  // áreas por orden de importancia en la sesión (máx. 3) para no alargarlo
  const areas = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, 3);
  if (!areas.length) areas.push("cardio");
  const inf = (cnt.pierna || 0) + (cnt.gluteo || 0), sup = (cnt.empuje || 0) + (cnt.tiron || 0) + (cnt.brazo || 0);
  const kind = inf > sup * 1.4 ? "inf" : sup > inf * 1.4 ? "sup" : "mix";
  const mayor = +p.age >= 40, soloCardio = gs.length && gs.every((g) => g == "cardio");
  const gmin = soloCardio ? 3 : mayor ? 6 : 4;
  const [gn, ga] = WU_GEN[where]?.[kind] || WU_GEN.gym.mix;
  const pasos = [{ n: gn, s: gmin * 60, a: ga, t: "General", z: [] }];
  for (const ar of areas) {
    const lst = WU_DR[ar].filter((x) => !x.w || x.w.includes(where)), k = areas.length > 2 ? 2 : 3;
    // el primero es el más importante para esa zona; el resto rota según el día para no repetir siempre lo mismo
    const resto = lst.slice(1), o = resto.length ? (dia * (k - 1)) % resto.length : 0;
    const sel = [lst[0], ...resto.slice(o), ...resto.slice(0, o)].slice(0, k);
    for (const x of sel) pasos.push({ ...x, t: WU_TIT[ar], z: WU_Z[ar] });
  }
  // Series de aproximación del primer ejercicio con carga
  const prin = ex.find((e) => eg(e) != "cardio" && eg(e) != "core" && wtt(e) != "bw");
  let aprox = null;
  if (prin) {
    const L = (U.logs[prin.n] || []).slice(-1)[0], w = L && L.w;
    const st = wtt(prin) == "bar" ? 2.5 : wtt(prin) == "cab" ? 5 : 1;
    const esq = w >= 40 ? [[.4, 8], [.6, 5], [.8, 3]] : [[.5, 10], [.75, 5]];
    aprox = { n: prin.n, w, sets: w ? esq.map(([f, r]) => ({ w: r25(w * f, st), r })) : null };
  }
  const min = Math.round(gmin + (pasos.length - 1) * .75 + (aprox ? 3 : 0));
  return { areas, pasos, aprox, min, where };
}

function wuCard() {
  const d = U.routine[D] || U.routine[0];
  if (!d || !d.ex.length) return "";
  const P = wuPlan(d), hecho = U.wu && U.wu[today()] && U.wu[today()].includes(D);
  const nombres = [...new Set(P.pasos.slice(1).map((x) => x.t))];
  return `<div class="card wu ${hecho ? "ok" : ""}"><div class=row><div><b class=wut>🔥 Calentamiento</b><br><small>${nombres.map((x) => `<span>${x}</span>`).join(" · ")}</small></div><span class=wumin><b>${P.min}</b><small>min</small></span></div>
<ol class=wul>${P.pasos.map((x, i) => `<li><i>${i + 1}</i><span><b>${x.n}</b><small>${x.s ? (x.s >= 60 ? Math.round(x.s / 60) + " min" : x.s + " s") : x.q}</small></span></li>`).join("")}</ol>
${P.aprox ? `<div class=wuap><small class=mut>Series de aproximación</small><b>${esc(P.aprox.n)}</b>${P.aprox.sets ? `<div class=wuset>${P.aprox.sets.map((s) => `<span><b>${kg(s.w)}</b><small>× ${s.r}</small></span>`).join("")}<span class=wutop><b>${kg(P.aprox.w)}</b><small>series efectivas</small></span></div>` : `<small>2 series ligeras de 10-12 con un peso cómodo antes de las series efectivas</small>`}</div>` : ""}
<small class="mut wutip">Deja los estiramientos estáticos largos para el final: antes de levantar, mejor movilidad dinámica.</small>
<button class=btn onclick="wuGo()">${hecho ? "✓ Hecho hoy · repetir" : "▶ Empezar calentamiento guiado"}</button></div>`;
}

// Modo guiado: un paso cada vez, con temporizador, animación 3D y avance automático
let WU = null;
function wuGo() {
  const d = U.routine[D] || U.routine[0], P = wuPlan(d);
  WU = { P, i: 0, left: P.pasos[0].s || 0, run: false, tm: null };
  $("#xm").innerHTML = `<div class="sheet exs wug"><div class=row><b style="font-size:19px">🔥 Calentamiento</b><button class=lnk onclick="wuFin(0)">✕</button></div>
<div class=wubar><i id=wubar></i></div><div class=v3d id=v3d><span class=vload>Cargando modelo 3D…</span></div><div id=wust></div></div>`;
  $("#xm").classList.add("open");
  wuPaso();
}
function wuPaso() {
  if (!WU) return;
  const { P, i } = WU, x = P.pasos[i];
  clearInterval(WU.tm); WU.run = false; WU.left = x.s || 0;
  $("#wubar").style.width = (i / P.pasos.length) * 100 + "%";
  const sig = P.pasos[i + 1];
  $("#wust").innerHTML = `<small class=mut><span>Paso</span> ${i + 1}/${P.pasos.length} · <span>${x.t}</span></small><h2 style="margin:4px 0 2px">${x.n}</h2>
${x.s ? `<div class=wuclk id=wuclk>${fmtS(x.s)}</div><div class=g2><button class=btn id=wuply onclick="wuPlay()">▶ Iniciar</button><button class=btn style="background:var(--card2);color:var(--fg)" onclick="wuNext()">Saltar ›</button></div>` : `<div class=wuclk>${x.q}</div><button class=btn onclick="wuNext()">✓ Hecho · siguiente</button>`}
${sig ? `<small class=mut style="display:block;margin-top:10px"><span>Siguiente</span>: <span>${sig.n}</span></small>` : P.aprox ? `<small class=mut style="display:block;margin-top:10px"><span>Después</span>: <span>Series de aproximación</span></small>` : ""}`;
  wu3d(x.a, x.z);
}
const fmtS = (s) => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
function wuPlay() {
  if (!WU) return;
  WU.run = !WU.run;
  const b = $("#wuply"); if (b) b.textContent = tr(WU.run ? "⏸ Pausa" : "▶ Seguir");
  clearInterval(WU.tm);
  if (!WU.run) return;
  WU.tm = setInterval(() => {
    if (!WU || !$("#wuclk")) return clearInterval(WU && WU.tm);
    WU.left--;
    $("#wuclk").textContent = fmtS(Math.max(0, WU.left));
    if (WU.left == 3) try { navigator.vibrate && navigator.vibrate(80); } catch (e) {}
    if (WU.left <= 0) { clearInterval(WU.tm); try { navigator.vibrate && navigator.vibrate([120, 60, 120]); } catch (e) {} wuNext(); }
  }, 1000);
}
function wuNext() {
  if (!WU || WU.i >= WU.P.pasos.length) return;
  WU.i++;
  if (WU.i < WU.P.pasos.length) return wuPaso();
  clearInterval(WU.tm);
  const A = WU.P.aprox;
  $("#wubar").style.width = "100%";
  if (V3) { V3.dispose(); V3 = null; }
  $("#v3d")?.remove();
  $("#wust").innerHTML = `<div class=wudone>✓</div><h2 style="text-align:center;margin:6px 0">Cuerpo listo</h2>
${A ? `<p class=mut style="text-align:center;margin:0 0 10px">Ahora las series de aproximación de <b>${esc(A.n)}</b>:</p>${A.sets ? `<div class=wuset>${A.sets.map((s) => `<span><b>${kg(s.w)}</b><small>× ${s.r}</small></span>`).join("")}</div><small class=mut style="display:block;text-align:center;margin-top:6px">Descansa 60-90 s entre ellas. No cuentan como series de trabajo.</small>` : `<p style="text-align:center">2 series ligeras de 10-12 con un peso cómodo antes de las series efectivas</p>`}` : ""}
<button class=btn style="margin-top:14px" onclick="wuFin(1)">A entrenar 💪</button>`;
}
function wuFin(ok) {
  if (WU) clearInterval(WU.tm);
  if (ok) {
    U.wu = U.wu || {};
    const k = today();
    for (const x in U.wu) if (x != k) delete U.wu[x];
    (U.wu[k] = U.wu[k] || []).includes(D) || U.wu[k].push(D);
    sv(); toast("Calentamiento completado 🔥");
  }
  WU = null; cm();
  if (ok) app();
}
async function wu3d(a, z) {
  const el = $("#v3d"); if (!el) return;
  if (V3) { V3.dispose(); V3 = null; }
  el.classList.remove("ok");
  try {
    const { ExerciseViewer } = await import("./three/humano.js");
    if (!document.body.contains(el) || !WU) return;
    V3 = new ExerciseViewer(el, { pat: a || "jacks", equip: "bw", pri: z || [], sec: [] });
    V3.ready.then(() => el.classList.add("ok"));
  } catch (x) { el.innerHTML = "<small style='padding:16px;display:block'>Tu navegador no puede mostrar el modelo 3D.</small>"; }
}
