// FORJA · Escenas de cocina específicas: cada paso muestra exactamente lo que dice el texto
// (lavar el arroz en el colador bajo el grifo, escurrir el bote de garbanzos, voltear la tortilla con un plato,
// pelar los huevos, prensar el tofu, pesar el yogur en la báscula, echar los toppings...).
// Cada escena recibe la KitchenScene (S) y rellena S.anim (objetos), S.mano (poses del cocinero) y S.toma (cámara).
import * as THREE from 'three';
import { huevoEntero, huevoCascado, mejillon, cascara } from './comida.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a);
const ease = (k) => k * k * (3 - 2 * k);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const fase = (k, a, b) => ease(cl((k - a) / (b - a)));
const lerp = (a, b, k) => a + (b - a) * k;
const lerpV = (a, b, k) => a.clone().lerp(b, cl(k));
const ruta = (pts, k) => { for (let i = 1; i < pts.length; i++) if (k <= pts[i][0]) return lerpV(pts[i - 1][1], pts[i][1], ease(cl((k - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0] || 1)))); return pts[pts.length - 1][1].clone(); };
const UP = V(0, 1, 0);
const mezcla = (cols) => cols.reduce((a, c) => a.add(new THREE.Color(c)), new THREE.Color(0, 0, 0)).multiplyScalar(1 / Math.max(1, cols.length));

// ───────── utilidades ─────────
// muñeca para que el punto de agarre (entre los dedos) caiga en p
const mun = (S, p, lado = 'R') => S.w(p.x + (lado === 'R' ? .03 : -.03), p.y + .045, p.z - .055);
// punto de un objeto en coordenadas del grupo de trabajo
const enG = (S, obj, p) => { obj.updateWorldMatrix(true, false); return obj.localToWorld(p.clone()).sub(S.group.position); };
function chorro(S, col, op = .72, r = .0045) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.35, 1, 10, 1, true), S.m(col, { transparent: true, opacity: op, roughness: .05, depthWrite: false }));
  m.visible = false; S.group.add(m); return m;
}
function tender(m, a, b) {
  const d = b.clone().sub(a), L = d.length(); if (L < 1e-4) { m.visible = false; return; }
  m.visible = true; m.position.copy(a).addScaledVector(d, .5); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(UP, d.normalize());
}
// piezas que caen con gravedad hasta su «suelo» y se quedan ahí
function caida(S, max = 60) {
  const L = [];
  return {
    L,
    add(mesh, pos, vel, suelo) { mesh.position.copy(pos); mesh.userData.v = vel.clone(); mesh.userData.suelo = suelo; mesh.userData.r = V(rnd(-8, 8), rnd(-8, 8), rnd(-8, 8)); mesh.visible = true; S.group.add(mesh); L.push(mesh); if (L.length > max) S.group.remove(L.shift()); },
    step(dt) { for (const p of L) { const u = p.userData; if (p.position.y > u.suelo) { u.v.y -= 9.8 * dt; p.position.addScaledVector(u.v, dt); p.rotation.x += u.r.x * dt; p.rotation.z += u.r.z * dt; if (p.position.y <= u.suelo) { p.position.y = u.suelo; u.v.set(0, 0, 0); } } } },
    clear() { L.forEach((p) => S.group.remove(p)); L.length = 0; },
  };
}
function gotas(S, n, col) {
  const mat = S.m(col, { transparent: true, opacity: .7, roughness: .05 }), L = [];
  for (let i = 0; i < n; i++) { const g = new THREE.Mesh(new THREE.SphereGeometry(rnd(.0018, .0035), 6, 4), mat); g.userData.o = Math.random(); S.group.add(g); L.push(g); }
  return { L, mat, anim(t, desde, hasta, r = .04, vel = 1.4) { L.forEach((g) => { const q = (t * vel + g.userData.o) % 1; g.position.set(desde.x + Math.sin(g.userData.o * 40) * r, lerp(desde.y, hasta, q * q), desde.z + Math.cos(g.userData.o * 30) * r); g.visible = q < .97; }); } };
}

// ───────── utensilios nuevos ─────────
function fregadero(S, sx = 0, bz = -.05) {
  const g = new THREE.Group(), acero = S.m(0xb9bfc7, { metalness: .85, roughness: .3, side: THREE.DoubleSide });
  const W = .42, D = .3, H = .1, t = .006;
  const caja = (w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), acero); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); };
  caja(W, t, D, 0, t / 2, 0); caja(W, H, t, 0, H / 2, -D / 2); caja(W, H, t, 0, H / 2, D / 2); caja(t, H, D, -W / 2, H / 2, 0); caja(t, H, D, W / 2, H / 2, 0);
  const agua = new THREE.Mesh(new THREE.PlaneGeometry(W - .02, D - .02), S.m(0x9cc8e0, { transparent: true, opacity: .35, roughness: .05 })); agua.rotation.x = -Math.PI / 2; agua.position.y = .012; g.add(agua);
  const des = new THREE.Mesh(new THREE.CircleGeometry(.022, 18), S.m(0x2a2a2a, { metalness: .6 })); des.rotation.x = -Math.PI / 2; des.position.y = .0072; g.add(des);
  // grifo de cuello de cisne a la derecha, con el caño sobre sx
  const cromo = S.m(0xeef1f5, { metalness: 1, roughness: .1 }), bx = sx + .2;
  const curva = new THREE.CatmullRomCurve3([V(bx, 0, bz), V(bx, .2, bz), V(bx, .3, bz), V(bx - .04, .345, bz), V(sx + .05, .34, bz), V(sx + .005, .3, bz), V(sx, .275, bz)]);
  const cuello = new THREE.Mesh(new THREE.TubeGeometry(curva, 40, .011, 10), cromo); cuello.castShadow = true; g.add(cuello);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.02, .026, .03, 18), cromo); base.position.set(bx, .015, bz); g.add(base);
  const mando = new THREE.Group(); const pal = new THREE.Mesh(new THREE.BoxGeometry(.01, .01, .06), cromo); pal.position.z = .03; mando.add(pal); mando.position.set(bx, .06, bz); g.add(mando);
  g.userData = { agua, mando, cano: V(sx, .27, bz) };
  return g;
}
function colador(S, r = .075, mango = true, patas = false) {
  const g = new THREE.Group();
  const malla = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), S.m(0xcfd4da, { metalness: .8, roughness: .35, transparent: true, opacity: patas ? .95 : .6, side: THREE.DoubleSide }));
  g.add(malla);
  if (patas) for (let i = 0; i < 40; i++) { const a = rnd(0, 6.28), e = rnd(.25, 1.35); const h = new THREE.Mesh(new THREE.CircleGeometry(.0028, 6), S.m(0x222222)); h.position.set(Math.cos(a) * Math.sin(e) * r * 1.01, -Math.cos(e) * r * 1.01, Math.sin(a) * Math.sin(e) * r * 1.01); h.lookAt(h.position.clone().multiplyScalar(2)); g.add(h); }
  const aro = new THREE.Mesh(new THREE.TorusGeometry(r, .0035, 6, 40), S.m(0xdfe3e8, { metalness: .9, roughness: .2 })); aro.rotation.x = Math.PI / 2; g.add(aro);
  if (mango) { const m = new THREE.Mesh(new THREE.BoxGeometry(.13, .006, .014), S.m(0x2a2a2a)); m.position.set(-r - .065, .004, 0); g.add(m); const gancho = new THREE.Mesh(new THREE.TorusGeometry(.012, .003, 6, 12, Math.PI), S.m(0xdfe3e8, { metalness: .9 })); gancho.position.set(r + .008, 0, 0); gancho.rotation.x = Math.PI / 2; g.add(gancho); }
  if (patas) { const pie = new THREE.Mesh(new THREE.TorusGeometry(r * .45, .004, 6, 24), S.m(0xdfe3e8, { metalness: .9 })); pie.rotation.x = Math.PI / 2; pie.position.y = -r + .004; g.add(pie); for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.TorusGeometry(.016, .004, 6, 12, Math.PI), S.m(0xdfe3e8, { metalness: .9 })); a.position.set(s * (r + .01), -.005, 0); a.rotation.set(0, s > 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI / 2); g.add(a); } }
  g.traverse((o) => (o.castShadow = true));
  g.userData.r = r;
  return g;
}
function cazo(S) {
  const g = new THREE.Group(), mat = S.m(0xc3c8cf, { metalness: .85, roughness: .25, side: THREE.DoubleSide });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.09, .085, .08, 36, 1, true), mat); body.position.y = .04; g.add(body);
  const bot = new THREE.Mesh(new THREE.CircleGeometry(.085, 36), mat); bot.rotation.x = -Math.PI / 2; bot.position.y = .003; g.add(bot);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.09, .0035, 6, 36), mat); rim.rotation.x = Math.PI / 2; rim.position.y = .08; g.add(rim);
  const mango = new THREE.Mesh(new THREE.CylinderGeometry(.009, .012, .17, 12), S.m(0x1b1b1d)); mango.rotation.z = Math.PI / 2 + .18; mango.position.set(-.17, .09, 0); g.add(mango);
  g.traverse((o) => (o.castShadow = true));
  g.userData.mango = V(-.24, .1, 0);
  return g;
}
function tapa(S, r = .13) {
  const g = new THREE.Group(), acero = S.m(0xc9ced5, { metalness: .9, roughness: .2, side: THREE.DoubleSide });
  const d = new THREE.Mesh(new THREE.SphereGeometry(r * 1.6, 36, 8, 0, Math.PI * 2, 0, .66), acero); d.position.y = -r * 1.6 * Math.cos(.66); g.add(d);
  const p = new THREE.Mesh(new THREE.CylinderGeometry(.012, .018, .02, 14), S.m(0x1b1b1d)); p.position.y = r * 1.6 * (1 - Math.cos(.66)) + .008; g.add(p);
  g.traverse((o) => (o.castShadow = true));
  return g;
}
function hervidor(S) {
  const g = new THREE.Group(), acero = S.m(0xdadee3, { metalness: .9, roughness: .22, side: THREE.DoubleSide }), negro = S.m(0x1b1d22, { roughness: .4 });
  const pts = []; for (let i = 0; i <= 10; i++) { const k = i / 10; pts.push(new THREE.Vector2(.068 - .018 * k ** 1.6, k * .16)); }
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 32), acero));
  const fondo = new THREE.Mesh(new THREE.CircleGeometry(.068, 32), acero); fondo.rotation.x = Math.PI / 2; g.add(fondo);
  const tp = new THREE.Mesh(new THREE.SphereGeometry(.05, 24, 8, 0, Math.PI * 2, 0, 1.1), negro); tp.scale.y = .45; tp.position.y = .158; g.add(tp);
  const asa = new THREE.Mesh(new THREE.TorusGeometry(.05, .011, 8, 20, Math.PI), negro); asa.rotation.z = -Math.PI / 2; asa.position.set(.06, .09, 0); g.add(asa);
  const pico = new THREE.Mesh(new THREE.ConeGeometry(.016, .07, 14, 1, true), acero); pico.rotation.z = .85; pico.position.set(-.075, .12, 0); g.add(pico);
  const ventana = new THREE.Mesh(new THREE.BoxGeometry(.012, .1, .004), S.m(0x9fd4ff, { transparent: true, opacity: .7, emissive: 0x2266aa, emissiveIntensity: .2 })); ventana.position.set(-.02, .07, .063); g.add(ventana);
  g.traverse((o) => (o.castShadow = true));
  g.userData = { pico: V(-.105, .145, 0), ventana };
  const base = new THREE.Group();
  const b = new THREE.Mesh(new THREE.CylinderGeometry(.078, .082, .016, 32), negro); b.position.y = .008; base.add(b);
  const led = new THREE.Mesh(new THREE.BoxGeometry(.02, .006, .004), new THREE.MeshBasicMaterial({ color: 0x3aa0ff })); led.position.set(0, .009, .081); base.add(led);
  base.userData.led = led;
  return { k: g, base };
}
function bascula(S) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.BoxGeometry(.18, .022, .18), S.m(0x2b2f36, { roughness: .35 })); b.position.y = .011; b.castShadow = b.receiveShadow = true; g.add(b);
  const top = new THREE.Mesh(new THREE.BoxGeometry(.17, .004, .15), S.m(0xdfe3e8, { metalness: .9, roughness: .15 })); top.position.set(0, .024, -.01); top.receiveShadow = true; g.add(top);
  const c = document.createElement('canvas'); c.width = 160; c.height = 48; const x = c.getContext('2d'); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const pan = new THREE.Mesh(new THREE.PlaneGeometry(.08, .024), new THREE.MeshBasicMaterial({ map: tex })); pan.position.set(0, .012, .0905); g.add(pan);
  let last = -1;
  g.userData.set = (gr) => { gr = Math.max(0, Math.round(gr)); if (gr === last) return; last = gr; x.fillStyle = '#0b1410'; x.fillRect(0, 0, 160, 48); x.fillStyle = '#7dffb0'; x.font = 'bold 34px monospace'; x.textAlign = 'right'; x.fillText(gr + ' g', 150, 37); tex.needsUpdate = true; };
  g.userData.set(0);
  return g;
}
function bote(S, ing, pieza) {
  const g = new THREE.Group();
  const vid = new THREE.Mesh(new THREE.CylinderGeometry(.038, .038, .11, 28, 1, true), S.m(0xe8f4ff, { transparent: true, opacity: .28, roughness: .05, side: THREE.DoubleSide })); vid.position.y = .055; g.add(vid);
  const fondo = new THREE.Mesh(new THREE.CircleGeometry(.038, 28), S.m(0xe8f4ff, { transparent: true, opacity: .3 })); fondo.rotation.x = -Math.PI / 2; fondo.position.y = .002; g.add(fondo);
  const rosca = new THREE.Mesh(new THREE.TorusGeometry(.034, .004, 6, 28), S.m(0xe8f4ff, { transparent: true, opacity: .5 })); rosca.rotation.x = Math.PI / 2; rosca.position.y = .108; g.add(rosca);
  const liq = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .092, 24), S.m(0xd9c79a, { transparent: true, opacity: .5 })); liq.position.y = .048; g.add(liq);
  const masa = new THREE.Mesh(new THREE.CylinderGeometry(.034, .034, .08, 24), S.m(ing.col, { roughness: .7 })); masa.position.y = .042; g.add(masa);
  const eti = new THREE.Mesh(new THREE.CylinderGeometry(.0388, .0388, .045, 28, 1, true), S.m(0xf3efe2, { roughness: .8 })); eti.position.y = .05; g.add(eti);
  const franja = new THREE.Mesh(new THREE.CylinderGeometry(.039, .039, .012, 28, 1, true), S.m(0x3f7a34)); franja.position.y = .05; g.add(franja);
  const dentro = [];
  for (let i = 0; i < 26; i++) { const p = pieza(ing, 1.4); const a = rnd(0, 6.28), r = .03; p.position.set(Math.cos(a) * r, .085 + rnd(0, .006), Math.sin(a) * r * .5); p.rotation.set(rnd(0, 3), rnd(0, 3), 0); g.add(p); dentro.push(p); }
  g.userData = { liq, masa, dentro, boca: V(0, .11, 0) };
  return g;
}
function tenedor(S) {
  const g = new THREE.Group(), ac = S.m(0xdfe3e8, { metalness: .95, roughness: .18 });
  const h = new THREE.Mesh(new THREE.BoxGeometry(.011, .004, .12), ac); h.position.z = .02; g.add(h);
  for (let i = 0; i < 4; i++) { const d = new THREE.Mesh(new THREE.BoxGeometry(.0018, .0018, .045), ac); d.position.set(-.0045 + i * .003, 0, .1); g.add(d); }
  g.traverse((o) => (o.castShadow = true)); S.group.add(g); return g;
}
function pelador(S) {
  const g = new THREE.Group();
  const h = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, .09, 10), S.m(0xff6a1a)); h.rotation.x = Math.PI / 2; h.position.z = .02; g.add(h);
  const marco = new THREE.Mesh(new THREE.TorusGeometry(.018, .002, 6, 16, Math.PI), S.m(0xdfe3e8, { metalness: .9 })); marco.position.z = .075; marco.rotation.x = -Math.PI / 2; g.add(marco);
  const hoja = new THREE.Mesh(new THREE.BoxGeometry(.034, .002, .008), S.m(0xeef1f5, { metalness: 1, roughness: .1 })); hoja.position.z = .085; g.add(hoja);
  S.group.add(g); return g;
}
function minipimer(S) {
  const g = new THREE.Group();
  const cuerpo = new THREE.Mesh(new THREE.CylinderGeometry(.022, .026, .13, 16), S.m(0xf2f2f2, { roughness: .3 })); cuerpo.position.y = .0; g.add(cuerpo);
  const boton = new THREE.Mesh(new THREE.BoxGeometry(.012, .02, .006), S.m(0xff6a1a)); boton.position.set(0, .03, .024); g.add(boton);
  const eje = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .16, 12), S.m(0xdfe3e8, { metalness: .95, roughness: .15 })); eje.position.y = -.145; g.add(eje);
  const campana = new THREE.Mesh(new THREE.CylinderGeometry(.018, .03, .03, 20, 1, true), S.m(0xdfe3e8, { metalness: .95, roughness: .15, side: THREE.DoubleSide })); campana.position.y = -.235; g.add(campana);
  g.traverse((o) => (o.castShadow = true)); S.group.add(g);
  g.userData.punta = V(0, -.245, 0);
  return g;
}
function brik(S, col) {
  const g = new THREE.Group();
  const c = new THREE.Mesh(new THREE.BoxGeometry(.065, .16, .065), S.m(0xf4f4f4, { roughness: .5 })); c.position.y = .08; g.add(c);
  const banda = new THREE.Mesh(new THREE.BoxGeometry(.0655, .05, .0655), S.m(col === '#f7f3ea' ? 0x2f7fd0 : 0x6a8f3a)); banda.position.y = .07; g.add(banda);
  const tapon = new THREE.Mesh(new THREE.CylinderGeometry(.011, .011, .012, 12), S.m(0x2f7fd0)); tapon.position.set(-.018, .166, 0); g.add(tapon);
  g.traverse((o) => (o.castShadow = true)); S.group.add(g);
  g.userData.boca = V(-.018, .17, 0);
  return g;
}
function tarrina(S, col) {
  const g = new THREE.Group();
  const c = new THREE.Mesh(new THREE.CylinderGeometry(.058, .048, .08, 24, 1, true), S.m(0xffffff, { roughness: .4, side: THREE.DoubleSide })); c.position.y = .04; g.add(c);
  const f = new THREE.Mesh(new THREE.CircleGeometry(.048, 24), S.m(0xffffff)); f.rotation.x = -Math.PI / 2; f.position.y = .002; g.add(f);
  const dentro = new THREE.Mesh(new THREE.CircleGeometry(.055, 24), S.m(col, { roughness: .35 })); dentro.rotation.x = -Math.PI / 2; dentro.position.y = .068; g.add(dentro);
  const et = new THREE.Mesh(new THREE.CylinderGeometry(.0585, .052, .04, 24, 1, true), S.m(0x2f6f9f)); et.position.y = .035; g.add(et);
  g.traverse((o) => (o.castShadow = true));
  g.userData.dentro = dentro;
  return g;
}
function botella(S) {
  const g = new THREE.Group();
  const v = new THREE.Mesh(new THREE.CylinderGeometry(.028, .03, .17, 18), S.m(0x7a8f2a, { transparent: true, opacity: .75, roughness: .1 })); v.position.y = .085; g.add(v);
  const cuello = new THREE.Mesh(new THREE.CylinderGeometry(.01, .028, .05, 14), S.m(0x7a8f2a, { transparent: true, opacity: .75 })); cuello.position.y = .195; g.add(cuello);
  const ap = new THREE.Mesh(new THREE.CylinderGeometry(.006, .008, .02, 10), S.m(0xdfe3e8, { metalness: .9 })); ap.position.y = .23; g.add(ap);
  g.traverse((o) => (o.castShadow = true)); S.group.add(g);
  g.userData.boca = V(0, .24, 0);
  return g;
}
const solidos = (S, rec, step) => S.ingDe(rec, step, (i) => !['liquido', 'polvo'].includes(i.forma));
const CREMOSO = /yogur|queso|requesón|hummus|cottage/;

export const ESC = {};

// ───────── Lavar arroz / quinoa en un colador fino bajo el grifo ─────────
ESC.lavar = (S, step, rec) => {
  const G = S.group, ing = solidos(S, rec, step)[0] || { n: 'arroz', col: '#f7f4ec', forma: 'grano' };
  const fr = fregadero(S, .08); G.add(fr);
  const co = colador(S, .07, true); co.position.set(.08, .14, 0); G.add(co);
  const monte = new THREE.Mesh(new THREE.SphereGeometry(.05, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), S.m(ing.col, { roughness: .8 })); monte.scale.y = .3; monte.position.y = -.066; co.add(monte);
  const granos = [];
  for (let i = 0; i < 70; i++) { const p = S.pieza(ing, 1.2); const a = rnd(0, 6.28), r = Math.sqrt(Math.random()) * .045; p.userData = { a, r, y: -Math.sqrt(Math.max(0, .07 ** 2 - r * r)) + .006 + rnd(0, .012) }; p.rotation.set(rnd(0, 3), rnd(0, 3), 0); co.add(p); granos.push(p); }
  const ch = chorro(S, 0xcfe8ff, .55, .0045), cano = fr.userData.cano.clone();
  const gt = gotas(S, 18, 0xf2eee2);
  S.mano = (t) => ({ R: S.w(.1 + Math.cos(t * 5) * .022, .2 + Math.sin(t * 10) * .006, -.06 + Math.sin(t * 5) * .018), L: S.w(-.17, .17, -.03), lean: 22, look: S.w(.08, .1, 0), cR: .45, cL: .85, palmaL: 'dentro' });
  S.anim = (t, dt) => {
    const k = (t % 14) / 14;
    co.rotation.z = Math.sin(t * 7) * .02;
    granos.forEach((p) => { p.userData.a += dt * (1.6 + p.userData.r * 20) ; p.position.set(Math.cos(p.userData.a) * p.userData.r, p.userData.y + Math.sin(t * 9 + p.userData.a) * .002, Math.sin(p.userData.a) * p.userData.r); });
    tender(ch, cano, V(.08, .115 + Math.sin(t * 30) * .002, 0));

    // el agua sale turbia al principio y cada vez más clara
    const turb = 1 - fase(k, .05, .85);
    gt.mat.color.set(0xa9d2e8).lerp(new THREE.Color(0xf1ede0), turb); gt.mat.opacity = .45 + turb * .4;
    gt.anim(t, V(.08, .07, 0), .015, .03, 1.8);
    fr.userData.agua.material.color.set(0x9cc8e0).lerp(new THREE.Color(0xeae4d4), turb * .9); fr.userData.agua.material.opacity = .3 + turb * .5;
  };
  S.toma = { p: V(.12, .44, .55), o: V(.06, .11, 0) };
};

// ───────── Escurrir un bote de legumbre en el colador y lavarla ─────────
ESC.bote = (S, step, rec) => {
  const G = S.group, ing = solidos(S, rec, step)[0] || { n: 'garbanzos', col: '#e1b96b', forma: 'esfera' };
  const fr = fregadero(S, 0, -.13); G.add(fr);
  const co = colador(S, .08, false, true); co.position.set(0, .09, .0); G.add(co);
  const monte = new THREE.Mesh(new THREE.SphereGeometry(.058, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), S.m(ing.col, { roughness: .7 })); monte.position.set(0, .03, 0); monte.scale.set(.01, .01, .01); G.add(monte);
  const tapaB = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .012, 24), S.m(0xd8d8d8, { metalness: .8, roughness: .3 })); tapaB.position.set(.3, .006, .14); G.add(tapaB);
  const jar = bote(S, ing, (i, s) => S.pieza(i, s)); G.add(jar); S.sujetar('Right', jar, V(-.045, -.03, 0));
  const ch = chorro(S, 0xd8c79e, .5, .006), agua = chorro(S, 0xcfe8ff, .55, .0045);
  const cae = caida(S, 40);
  const C = 10; let ciclo = -1, sp = 0;
  const RPOS = (k) => ruta([[0, V(.3, .06, .1)], [.1, V(.13, .2, .02)], [.5, V(.13, .2, .02)], [.58, V(.3, .06, .12)], [.63, V(.3, .06, .12)], [.68, V(.22, .1, -.04)], [.9, V(.22, .1, -.04)], [1, V(.3, .06, .1)]], k);
  S.mano = (t) => {
    const k = (t % C) / C, R = RPOS(k);
    return { R: mun(S, R), L: S.w(-.16, .13, -.02), lean: 22, look: S.w(.03, .08, 0), cR: .8, cL: .8, palmaR: 'dentro', palmaL: 'dentro' };
  };
  S.anim = (t, dt) => {
    const c = Math.floor(t / C), k = (t % C) / C;
    if (c !== ciclo) { ciclo = c; cae.clear(); jar.userData.dentro.forEach((p) => (p.visible = true)); jar.userData.liq.scale.y = 1; sp = 0; }
    const vac = fase(k, .2, .5);
    jar.userData.masa.scale.y = Math.max(.02, 1 - vac); jar.userData.masa.position.y = .002 + .04 * jar.userData.masa.scale.y;
    monte.scale.set(Math.max(.01, vac), Math.max(.01, vac * .5), Math.max(.01, vac));
    const tilt = fase(k, .1, .22) * 2.1 * (1 - fase(k, .5, .56));
    jar.rotation.z = tilt; jar.visible = true;
    const boca = enG(S, jar, jar.userData.boca);
    const vaciando = k > .2 && k < .5;
    jar.userData.liq.scale.y = Math.max(.02, 1 - fase(k, .18, .32)); jar.userData.liq.position.y = .045 * jar.userData.liq.scale.y;
    if (vaciando && k < .32) tender(ch, boca, V(0, .05, 0)); else ch.visible = false;
    // las legumbres caen al colador
    const quedan = jar.userData.dentro.filter((p) => p.visible);
    if (vaciando && t - sp > .05) { sp = t; const p = quedan[quedan.length - 1] || jar.userData.dentro[0]; if (quedan.length) p.visible = false; const m = p.clone(); m.material = p.material; const a = rnd(0, 6.28), r = rnd(0, .04); cae.add(m, boca, V(Math.cos(a) * r * 2, 0, Math.sin(a) * r * 2), .035 + vac * .026 * (1 - r / .05)); }
    cae.step(dt);
    // grifo abierto: se lavan bajo el agua
    const grifo = k > .68 && k < .92;
    fr.userData.mando.rotation.y = grifo ? -.6 : 0;
    if (grifo) tender(agua, fr.userData.cano, V(0, .06, 0)); else agua.visible = false;
    co.position.x = grifo ? Math.sin(t * 14) * .004 : 0;
    cae.L.forEach((p) => { if (p.userData.v.lengthSq() === 0 && grifo) p.position.y = p.userData.suelo + Math.abs(Math.sin(t * 20 + p.id)) * .002; });
  };
  S.toma = { p: V(.1, .42, .56), o: V(.06, .1, 0) };
};

// ───────── Cazo al fuego removiendo sin parar (gachas, legumbre caliente) ─────────
ESC.cazo = (S, step, rec) => {
  const G = S.group, ingL = S.ingDe(rec, step), avena = ingL.some((i) => i.n === 'avena');
  const todos = rec.ing.filter((i) => step.ing?.includes(i.n) || (avena && /leche|bebida/.test(i.n)));
  const fu = S.fuego(.08); G.add(fu);
  const cz = cazo(S); cz.position.y = .012; G.add(cz);
  const col = avena ? mezcla(todos.map((i) => i.col).concat(['#e8d8b4'])) : new THREE.Color(ingL[0]?.col || '#7a5230').lerp(new THREE.Color('#6b4a2a'), .3);
  const sup = new THREE.Mesh(new THREE.CircleGeometry(.084, 36), S.m(col, { roughness: avena ? .5 : .25 })); sup.rotation.x = -Math.PI / 2; sup.position.y = .06; G.add(sup);
  const pz = [];
  for (let i = 0; i < (avena ? 46 : 34); i++) { const p = S.pieza(ingL[i % ingL.length] || { col: '#d9b77c', forma: 'grano' }, 1.1); p.userData = { a: rnd(0, 6.28), r: Math.sqrt(Math.random()) * .072, o: rnd(0, 6) }; G.add(p); pz.push(p); }
  const plops = []; for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.01, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), S.m(col, { roughness: .3 })); b.userData = { o: Math.random(), x: rnd(-.05, .05), z: rnd(-.05, .05) }; G.add(b); plops.push(b); }
  const cuch = S.herramienta('cuchara'); S.sujetar('Right', cuch, V(0, 0, 0));
  const v = S.vapor(10, .09, .06); G.add(v);
  S.glow.intensity = 1;
  S.mano = (t) => ({ R: S.w(Math.cos(t * 2.4) * .04, .3, Math.sin(t * 2.4) * .035 - .01), L: S.w(-.3, .13, -.02), lean: 16, look: S.w(0, .06, 0), cR: .85, cL: .9, palmaL: 'dentro', palmaR: 'dentro' });
  S.anim = (t, dt) => {
    cuch.rotation.set(.2, 0, -.15);
    const espesa = avena ? Math.min(1, t / 12) : 0;
    sup.position.y = .058 + espesa * .006;
    pz.forEach((p) => { p.userData.a += dt * 2.4 * (1.1 - p.userData.r * 6); p.position.set(Math.cos(p.userData.a) * p.userData.r, sup.position.y + .002 + Math.sin(t * 3 + p.userData.o) * .0015, Math.sin(p.userData.a) * p.userData.r); p.rotation.y = p.userData.a; });
    plops.forEach((b) => { const q = (t * (avena ? .5 : .9) + b.userData.o) % 1; b.position.set(b.userData.x, sup.position.y, b.userData.z); b.scale.setScalar(q < .8 ? q * 1.2 : 0); b.scale.y = q < .8 ? q * .9 : 0; });
    S.llamas(fu, t, step.fuego || 2); S.animVapor(v, t, .7);
  };
  S.toma = { p: V(-.02, .4, .5), o: V(-.04, .06, 0) };
};

// ───────── Hervir agua en el hervidor ─────────
ESC.hervidor = (S, step, rec) => {
  const G = S.group, { k: ket, base } = hervidor(S);
  G.add(base); ket.position.y = .016; G.add(ket);
  const v = S.vapor(14, 0, .015); G.add(v);
  const bol = S.bol(0xf1ece2, .09); bol.position.set(-.28, 0, .06); G.add(bol);
  const seco = new THREE.Mesh(new THREE.CircleGeometry(.055, 24), S.m(rec.ing.find((i) => i.n === 'cuscús')?.col || '#ead49a', { roughness: .8 })); seco.rotation.x = -Math.PI / 2; seco.position.set(-.28, .03, .06); G.add(seco);
  const ingC = rec.ing.find((i) => i.n === 'cuscús'); if (ingC) for (let i = 0; i < 30; i++) { const p = S.pieza(ingC, 1.2); const a = rnd(0, 6.28), r = rnd(0, .05); p.position.set(-.28 + Math.cos(a) * r, .032, .06 + Math.sin(a) * r); G.add(p); }
  const burb = []; for (let i = 0; i < 10; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.002, 6, 4), S.m(0xffffff, { transparent: true, opacity: .8 })); b.userData.o = Math.random(); ket.add(b); burb.push(b); }
  const C = 14;
  S.mano = (t) => { const k = (t % C) / C; return { R: k < .12 ? S.w(.16, .08 + (k > .05 && k < .09 ? -.025 : 0), .04) : S.w(.22, .05, -.16), L: S.w(-.2, .05, -.14), lean: 12, look: S.w(0, .12, 0), cR: k < .12 ? .3 : .3, cL: .3 }; };
  S.anim = (t) => {
    const k = (t % C) / C, on = k > .08 && k < .85, h = fase(k, .1, .7);
    base.userData.led.material.color.set(on ? 0x3aa0ff : 0x222222);
    ket.userData.ventana.material.emissiveIntensity = on ? 1.2 : .1;
    burb.forEach((b) => { const q = (t * (.6 + h * 2) + b.userData.o) % 1; b.position.set(-.02 + Math.sin(b.userData.o * 20) * .004, .025 + q * .1, .066); b.visible = on && h > .1; });
    const pico = enG(S, ket, ket.userData.pico); v.position.set(pico.x, pico.y, pico.z);
    S.animVapor(v, t, h * (k < .9 ? 1 : .5));
  };
  S.toma = { p: V(-.05, .38, .55), o: V(-.08, .1, 0) };
};

// ───────── Cuscús: verter el agua hirviendo, tapar con un plato, esperar y soltar con el tenedor ─────────
ESC.cuscus = (S, step, rec) => {
  const G = S.group, ing = rec.ing.find((i) => i.n === 'cuscús') || { n: 'cuscús', col: '#ead49a', forma: 'grano' };
  const bol = S.bol(0x1f4e5f, .1); G.add(bol);
  const masa = new THREE.Mesh(new THREE.CircleGeometry(.07, 30), S.m(ing.col, { roughness: .85 })); masa.rotation.x = -Math.PI / 2; masa.position.y = .03; G.add(masa);
  const granos = []; for (let i = 0; i < 60; i++) { const p = S.pieza(ing, 1.3); const a = rnd(0, 6.28), r = Math.sqrt(Math.random()) * .065; p.userData = { a, r }; p.position.set(Math.cos(a) * r, .032, Math.sin(a) * r); G.add(p); granos.push(p); }
  const agua = new THREE.Mesh(new THREE.CircleGeometry(.074, 30), S.m(0xbfe0f0, { transparent: true, opacity: .55, roughness: .05 })); agua.rotation.x = -Math.PI / 2; agua.position.y = .03; G.add(agua);
  const { k: ket } = hervidor(S); G.add(ket); S.sujetar('Right', ket, V(-.07, -.075, 0));
  const ch = chorro(S, 0xcfe8ff, .6, .0045);
  const platoMano = S.plato(); platoMano.rotation.x = Math.PI; G.add(platoMano); S.sujetar('Left', platoMano, V(.15, -.03, 0));
  const platoBol = S.plato(); platoBol.rotation.x = Math.PI; platoBol.position.y = .1; G.add(platoBol);
  const ten = tenedor(S); S.sujetar('Right', ten, V(0, 0, 0));
  const v = S.vapor(10, .03, .07); G.add(v);
  const C = 14;
  S.mano = (t) => {
    const k = (t % C) / C;
    const R = k < .36 ? ruta([[0, V(.32, .08, .1)], [.08, V(.18, .26, 0)], [.3, V(.18, .26, 0)], [.36, V(.32, .08, .12)]], k) : k < .84 ? V(.25, .05, -.12) : V(Math.cos(t * 6) * .03, .17 + Math.abs(Math.sin(t * 9)) * .02, Math.sin(t * 6) * .025 - .04);
    const L = ruta([[0, V(-.3, .05, .05)], [.36, V(-.3, .05, .05)], [.46, V(-.15, .12, 0)], [.5, V(-.15, .12, 0)], [.82, V(-.2, .04, -.12)], [.84, V(-.15, .12, 0)], [.9, V(-.32, .08, .06)], [1, V(-.3, .05, .05)]], k);
    return { R: mun(S, R), L: mun(S, L, 'L'), lean: 18, look: S.w(0, .06, 0), cR: .75, cL: .7, palmaR: k < .36 ? 'dentro' : undefined, palmaL: 'abajo' };
  };
  S.anim = (t, dt) => {
    const k = (t % C) / C;
    ket.visible = k < .37; ten.visible = k > .84;
    ket.rotation.z = fase(k, .07, .12) * 1.15 * (1 - fase(k, .3, .35));
    const vierte = k > .1 && k < .3;
    if (vierte) tender(ch, enG(S, ket, ket.userData.pico), V(0, .035, 0)); else ch.visible = false;
    agua.visible = k > .1 && k < .62; agua.position.y = .03 + fase(k, .1, .3) * .02 - fase(k, .45, .62) * .02; agua.material.opacity = .55 * (1 - fase(k, .45, .62));
    const hincha = fase(k, .45, .8);
    masa.position.y = .03 + hincha * .02; masa.material.color.set(ing.col).lerp(new THREE.Color(0xf6e7b8), hincha);
    platoMano.visible = (k > .36 && k < .5) || (k > .82 && k < .9);
    platoBol.visible = k >= .5 && k <= .82;
    ten.rotation.set(1.2, 0, 0);
    granos.forEach((p) => { const salta = k > .84 ? Math.abs(Math.sin(t * 12 + p.userData.a * 5)) * .006 : 0; p.position.y = masa.position.y + .002 + salta; });
    S.animVapor(v, t, k > .1 && k < .5 ? .8 : k > .82 ? .6 : k > .5 ? .25 : 0);
  };
  S.toma = { p: V(.05, .42, .52), o: V(0, .06, 0) };
};

// ───────── Tortilla: cuajar, voltear con un plato y deslizar de nuevo a la sartén ─────────
ESC.tortilla = (S, step, rec) => {
  const G = S.group;
  const fu = S.fuego(); G.add(fu);
  const piv = new THREE.Group(); G.add(piv);
  const pan = S.sarten(); pan.position.y = -.02; piv.add(pan);
  const huevo = new THREE.Group(); piv.add(huevo); huevo.position.y = -.004;
  const arriba = new THREE.Mesh(new THREE.CircleGeometry(.104, 40), S.m(0xf7c93a, { roughness: .12 })); arriba.rotation.x = -Math.PI / 2; arriba.position.y = .0035; huevo.add(arriba);
  const borde = new THREE.Mesh(new THREE.RingGeometry(.085, .105, 40), S.m(0xf7c93a, { roughness: .2 })); borde.rotation.x = -Math.PI / 2; borde.position.y = .0037; huevo.add(borde);
  const abajo = new THREE.Mesh(new THREE.CircleGeometry(.104, 40), S.m(0xd49a3c, { roughness: .6 })); abajo.rotation.x = Math.PI / 2; abajo.position.y = -.0035; huevo.add(abajo);
  const canto = new THREE.Mesh(new THREE.CylinderGeometry(.104, .104, .007, 40, 1, true), S.m(0xf2d77a)); huevo.add(canto);
  const verdes = rec.ing.filter((i) => i.forma === 'hoja' || ['tomate', 'champiñón', 'pimiento', 'cebolla'].includes(i.n));
  for (let i = 0; i < (verdes.length ? 14 : 0); i++) { const p = S.pieza(verdes[i % verdes.length], .7); p.position.set(rnd(-.07, .07), .005, rnd(-.07, .07)); p.scale.y = .4; huevo.add(p); }
  const plato = S.plato(); plato.rotation.x = Math.PI; plato.position.y = .04; plato.visible = false; piv.add(plato);
  const pan2 = S.sarten(); pan2.visible = false; G.add(pan2);
  const v = S.vapor(8, .04, .07); G.add(v);
  S.glow.intensity = 1.1;
  const C = 13, P0 = V(0, .032, 0), Plado = V(-.26, .034, .04);
  let manoR = V(.3, .07, 0), manoL = V(-.25, .05, -.1);
  S.anim = (t, dt) => {
    const k = (t % C) / C;
    const cuaja = fase(k, 0, .38);
    arriba.material.color.set(0xf7c93a).lerp(new THREE.Color(0xf4dc86), cuaja); arriba.material.roughness = .12 + cuaja * .5;
    borde.material.color.set(0xf7c93a).lerp(new THREE.Color(0xf6e3a0), fase(k, 0, .2));
    // 1) cuaja · 2) el plato tapa la sartén · 3) se voltea todo · 4) la sartén vuelve al fuego · 5) la tortilla se desliza
    const tapa = fase(k, .38, .48), gira = fase(k, .5, .64), vuelve = fase(k, .66, .74), desliza = fase(k, .74, .86);
    plato.visible = k > .36 && k < .97;
    plato.position.set(lerp(-.3, 0, tapa), lerp(.09, .042, tapa), 0);
    piv.rotation.z = gira * Math.PI + (k > .74 && k < .86 ? -Math.sin(desliza * Math.PI) * .35 : 0);
    const arco = Math.sin(gira * Math.PI) * .12;
    piv.position.copy(P0).lerp(Plado, gira).add(V(0, arco, 0));
    if (k > .97) piv.position.copy(Plado);
    pan.visible = k < .66; pan2.visible = k >= .66;
    pan2.position.copy(ruta([[0, V(-.26, .056, .04)], [.35, V(-.2, .17, .02)], [1, V(0, .012, 0)]], vuelve)); pan2.rotation.z = Math.PI * (1 - fase(vuelve, .15, .85));
    huevo.visible = k < .74 || k > .97;
    if (k >= .74 && k <= .97) {
      // la tortilla se desliza del plato a la sartén (con el lado dorado arriba)
      if (!huevo.userData.copia) { const c = huevo.clone(); c.rotation.z = Math.PI; G.add(c); huevo.userData.copia = c; }
      const c = huevo.userData.copia; c.visible = true; c.position.copy(V(-.26, .06, .04).lerp(V(0, .022, 0), desliza)); c.position.y += Math.sin(desliza * Math.PI) * .03;
    } else if (huevo.userData.copia) huevo.userData.copia.visible = false;
    if (k > .97 || k < .01) { piv.rotation.z = 0; }
    pan.position.x = k > .2 && k < .36 ? Math.sin(t * 9) * .006 : 0;
    // manos: derecha en el mango; izquierda con el plato
    const mangoP = enG(S, k < .66 ? pan : pan2, V(.27, .05, 0)), platoP = enG(S, plato, V(-.15, 0, 0));
    manoR = k < .74 || k > .86 ? mangoP : enG(S, pan2, V(.27, .05, 0));
    manoL = k > .36 && k < .97 ? platoP : V(-.25, .05, -.1);
    S.llamas(fu, t, k > .5 && k < .74 ? 0 : step.fuego || 2); S.animVapor(v, t, .5);
  };
  S.mano = () => ({ R: mun(S, manoR), L: mun(S, manoL, 'L'), lean: 16, look: S.w(-.08, .04, 0), cR: .9, cL: .8, palmaR: 'dentro', palmaL: 'dentro' });
  S.toma = { p: V(-.05, .42, .62), o: V(-.1, .06, 0) };
};

// ───────── Batir huevos en un bol con las varillas: líquido amarillo que hace espuma ─────────
ESC.batirh = (S, step, rec) => {
  const G = S.group, bol = S.bol(0xf1ece2, .1); G.add(bol);
  const hayClaras = rec.ing.some((i) => i.n === 'claras'), hayYema = rec.ing.some((i) => i.n === 'huevo');
  const col = new THREE.Color(hayYema ? (hayClaras ? 0xf2b830 : 0xf0a818) : 0xf4efd6);
  const geo = new THREE.CircleGeometry(.082, 40), liq = new THREE.Mesh(geo, S.m(col, { roughness: .15 })); liq.rotation.x = -Math.PI / 2; liq.position.y = .045; G.add(liq);
  const P = geo.attributes.position, base = Float32Array.from(P.array);
  const espuma = []; for (let i = 0; i < 40; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(rnd(.002, .005), 8, 6), S.m(0xfff6d8, { roughness: .2, transparent: true, opacity: .9 })); b.userData = { a: rnd(0, 6.28), r: rnd(.01, .07) }; G.add(b); espuma.push(b); }
  const avena = rec.ing.find((i) => i.n === 'avena' && step.ing?.includes('avena') === false ? false : i.n === 'avena');
  const copos = []; if (avena && /avena|oat|civada|avoine|aveia/i.test(step.t)) for (let i = 0; i < 26; i++) { const p = S.pieza(avena, 1); p.userData = { a: rnd(0, 6.28), r: rnd(.01, .07) }; G.add(p); copos.push(p); }
  const vari = S.herramienta('varillas'); S.sujetar('Right', vari, V(0, 0, 0));
  S.mano = (t) => ({ R: S.w(Math.cos(t * 9) * .03, .22 + Math.sin(t * 18) * .006, Math.sin(t * 9) * .025 - .02), L: S.w(-.115, .06, .02), lean: 16, look: S.w(0, .04, 0), cR: .85, cL: .8, palmaR: 'dentro', palmaL: 'dentro' });
  S.anim = (t, dt) => {
    vari.rotation.set(.3, t * 9, 0);
    const pt = enG(S, vari, V(0, -.12, 0)), k = Math.min(1, t / 6);
    for (let i = 0; i < P.count; i++) { const x = base[i * 3], y = base[i * 3 + 1]; const dx = x - pt.x, dy = -y - pt.z; P.setZ(i, -.006 * Math.exp(-(dx * dx + dy * dy) / .0009) + Math.sin(t * 25 + x * 120 + y * 90) * .0009); }
    P.needsUpdate = true; geo.computeVertexNormals();
    liq.material.color.copy(col).lerp(new THREE.Color(0xf6d36a), k * .35);
    espuma.forEach((b, i) => { b.userData.a += dt * 6 * (1 - b.userData.r * 8); b.position.set(Math.cos(b.userData.a) * b.userData.r, .046, Math.sin(b.userData.a) * b.userData.r); b.visible = i < 40 * k; });
    copos.forEach((p) => { p.userData.a += dt * 5; p.position.set(Math.cos(p.userData.a) * p.userData.r, .047, Math.sin(p.userData.a) * p.userData.r); });
  };
  S.toma = { p: V(.03, .36, .46), o: V(0, .05, 0) };
};

// ───────── Revuelto: el huevo cuaja en grumos cremosos mientras la espátula lo arrastra ─────────
ESC.revuelto = (S, step, rec) => {
  const G = S.group, fu = S.fuego(); G.add(fu);
  const pan = S.sarten(); pan.position.y = .012; G.add(pan);
  const liq = new THREE.Mesh(new THREE.CircleGeometry(.1, 36), S.m(0xf0a818, { roughness: .1 })); liq.rotation.x = -Math.PI / 2; liq.position.y = .018; G.add(liq);
  const otros = rec.ing.filter((i) => (step.con || []).includes(i.n));
  const extra = []; for (let i = 0; i < (otros.length ? 14 : 0); i++) { const p = S.pieza(otros[i % otros.length], .8); p.position.set(rnd(-.07, .07), .022, rnd(-.07, .07)); p.rotation.y = rnd(0, 6); G.add(p); extra.push(p); }
  const grumos = [];
  for (let i = 0; i < 30; i++) {
    const g = new THREE.Mesh(new THREE.IcosahedronGeometry(.012, 1), S.m(0xf2b51c, { roughness: .45 })); g.scale.set(rnd(1, 1.8), rnd(.45, .7), rnd(.9, 1.4)); g.userData = { t0: rnd(0, 6), x: rnd(-.075, .075), z: rnd(-.07, .07), s: g.scale.clone() }; g.castShadow = true; G.add(g); grumos.push(g);
  }
  const esp = S.herramienta('espatula'); S.sujetar('Right', esp, V(0, 0, 0));
  S.glow.intensity = .7;
  const C = 10;
  const barre = (t) => { const q = (t * .6) % 1; return V(Math.sin(t * .9) * .06, .0, lerp(-.08, .07, ease(q))); };
  S.mano = (t) => { const b = barre(t); return { R: S.w(b.x + .02, .2, b.z - .12), L: S.w(.23, .09, -.19), lean: 18, look: S.w(0, .02, 0), cR: .85, cL: .9, palmaR: 'dentro', palmaL: 'dentro' }; };
  S.anim = (t) => {
    const tt = t % C, b = barre(t);
    esp.rotation.set(1.05, 0, 0);
    liq.material.opacity = 1; liq.scale.setScalar(Math.max(.15, 1 - tt / 7)); liq.material.color.set(0xf0a818).lerp(new THREE.Color(0xf3c23a), tt / 8);
    grumos.forEach((g) => {
      const u = g.userData, k = cl((tt - u.t0) / 1.2);
      g.visible = k > 0; g.scale.copy(u.s).multiplyScalar(.2 + .8 * k);
      // la espátula empuja los grumos que pilla por delante
      const dx = g.position.x - b.x, dz = g.position.z - b.z;
      if (Math.abs(dx) < .035 && dz > 0 && dz < .03) u.z = Math.min(.075, u.z + .002);
      u.z += (rnd(-.07, .07) - u.z) * .0015;
      g.position.set(u.x, .02 + u.s.y * .006, u.z);
      g.material.color.set(0xf2b51c).lerp(new THREE.Color(0xf4c947), cl((tt - u.t0) / 4));
    });
    S.llamas(fu, t, 1);
  };
  S.toma = { p: V(.05, .4, .52), o: V(0, .03, 0) };
};

// ───────── Meter los huevos con cuidado usando una espumadera ─────────
ESC.cuchara = (S, step, rec) => {
  const G = S.group, fu = S.fuego(); G.add(fu);
  const pot = S.olla(); pot.position.y = .012; G.add(pot);
  const water = new THREE.Mesh(new THREE.CircleGeometry(.122, 40), S.m(0x8cc4e0, { transparent: true, opacity: .55, roughness: .05 })); water.rotation.x = -Math.PI / 2; water.position.y = .11; G.add(water);
  const hv = rec.ing.find((i) => i.n === "huevo"), n = Math.max(1, Math.min(4, Math.round((hv?.g || 120) / 60)));
  const bol = S.bol(0xf1ece2, .085); bol.position.set(.3, 0, .06); G.add(bol);
  const huevos = []; for (let i = 0; i < Math.max(2, n); i++) { const h = huevoEntero(); h.userData.casa = V(.3 + (i - .5) * .035, .03, .06 + (i % 2) * .02); h.position.copy(h.userData.casa); h.rotation.z = Math.PI / 2; G.add(h); huevos.push(h); }
  const esp = S.herramienta('espumadera'); S.sujetar('Right', esp, V(0, 0, 0));
  const burb = []; for (let i = 0; i < 24; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(rnd(.003, .007), 8, 6), S.m(0xffffff, { transparent: true, opacity: .55 })); b.userData = { x: rnd(-.1, .1), z: rnd(-.1, .1), o: Math.random() }; G.add(b); burb.push(b); }
  const v = S.vapor(14, .13, .09); G.add(v); S.glow.intensity = 1.2;
  const C = 4.5;
  const RP = (k) => ruta([[0, V(.12, .34, .02)], [.2, V(.3, .27, .08)], [.3, V(.3, .25, .08)], [.5, V(.04, .4, 0)], [.8, V(.02, .27, 0)], [.88, V(.02, .26, 0)], [1, V(.12, .34, .02)]], k);
  S.mano = (t) => { const k = (t % C) / C, p = RP(k); return { R: S.w(p.x + .02, p.y, p.z - .06), L: S.w(-.16, .13, -.02), lean: 18, look: S.w(k < .35 ? .3 : 0, .06, 0), cR: .9, cL: .7, palmaR: 'dentro', palmaL: 'dentro' }; };
  S.anim = (t) => {
    const c = Math.floor(t / C) % (huevos.length + 1), k = (t % C) / C;
    esp.rotation.set(0, 0, 0);
    const disco = enG(S, esp, V(0, -.215, 0));
    huevos.forEach((h, i) => {
      if (i < c || (i === c && k > .86)) { h.position.set(-.04 + i * .05, .045, (i % 2) * .04 - .02); h.rotation.z = Math.PI / 2; }
      else if (i === c && k > .27) { h.position.copy(disco).add(V(0, .016, 0)); h.rotation.z = Math.PI / 2; }
      else h.position.copy(h.userData.casa);
    });
    burb.forEach((b) => { const q = (t * 1.3 + b.userData.o) % 1; b.position.set(b.userData.x, .02 + q * .09, b.userData.z); b.scale.setScalar(.5 + q); b.visible = q < .95; });
    S.llamas(fu, t, 2); S.animVapor(v, t, .6);
  };
  S.toma = { p: V(.12, .44, .62), o: V(.1, .1, 0) };
};

// ───────── Enfriar en agua con hielo y pelar los huevos ─────────
ESC.pelar = (S, step, rec) => {
  const G = S.group;
  const tb = S.tabla(); tb.position.set(-.02, 0, .04); G.add(tb);
  const bol = S.bol(0xdfe8ee, .1); bol.position.set(.27, 0, .04); G.add(bol);
  const agua = new THREE.Mesh(new THREE.CircleGeometry(.09, 30), S.m(0xbfe3f5, { transparent: true, opacity: .5, roughness: .05 })); agua.rotation.x = -Math.PI / 2; agua.position.set(.27, .055, .04); G.add(agua);
  const hielos = []; for (let i = 0; i < 9; i++) { const h = new THREE.Mesh(new THREE.BoxGeometry(.022, .018, .022), S.m(0xeaf6ff, { transparent: true, opacity: .55, roughness: .05 })); h.userData = { a: rnd(0, 6.28), r: rnd(.02, .065) }; G.add(h); hielos.push(h); }
  const plato = S.plato(); plato.scale.setScalar(.7); plato.position.set(-.27, 0, .06); G.add(plato);
  const N = 3, huevos = [];
  for (let i = 0; i < N; i++) { const h = huevoEntero(); h.userData.casa = V(.27 + (i - 1) * .035, .06, .04 + (i % 2 ? .025 : -.02)); G.add(h); huevos.push(h); }
  const cae = caida(S, 60);
  const C = 8; let ciclo = -1, sp = 0;
  const RP = (k) => ruta([[0, V(.2, .14, 0)], [.1, V(.27, .08, .04)], [.16, V(.27, .08, .04)], [.26, V(.03, .15, .03)], [.3, V(.03, .15, .03)]], k);
  S.mano = (t) => {
    const k = (t % C) / C;
    let R;
    if (k < .3) R = RP(k);
    else if (k < .8) { const q = (t * 1.7) % 1; R = V(-.02 + .045 * Math.sin(q * Math.PI), .15 + .02 * Math.cos(q * Math.PI * 2), .045 + .02 * q); }
    else R = V(.18, .08, -.06);
    const L = k < .26 ? V(-.12, .06, -.05) : k < .82 ? V(-.04, .14, .04) : ruta([[.82, V(-.04, .14, .04)], [.92, V(-.27, .06, .06)], [1, V(-.14, .06, -.05)]], k);
    return { R: mun(S, R), L: mun(S, L, 'L'), lean: 22, look: S.w(k < .2 ? .27 : -.02, .1, .03), cR: .8, cL: .85, palmaL: 'dentro' };
  };
  S.anim = (t, dt) => {
    const c = Math.floor(t / C), k = (t % C) / C, i = c % N;
    if (c !== ciclo) { ciclo = c; if (i === 0) { cae.clear(); huevos.forEach((h) => { h.material.color.set(0xecd5b0); h.material.roughness = .45; h.position.copy(h.userData.casa); h.userData.hecho = false; }); } }
    hielos.forEach((h, j) => { h.userData.a += dt * .3; h.position.set(.27 + Math.cos(h.userData.a) * h.userData.r, .058 + Math.sin(t * 2 + j) * .003, .04 + Math.sin(h.userData.a) * h.userData.r); h.rotation.y = h.userData.a * 2; });
    huevos.forEach((h, j) => { if (j > i && !h.userData.hecho) h.position.copy(h.userData.casa).add(V(0, Math.sin(t * 2 + j) * .003, 0)); });
    const h = huevos[i], mR = S.cook.agarre('Right').sub(S.group.position), mL = S.cook.agarre('Left').sub(S.group.position);
    if (k > .1 && k < .26) h.position.copy(mR);
    else if (k >= .26 && k < .9) { h.position.copy(mL).add(V(.015, .01, 0)); h.rotation.set(.4, t * 1.5, Math.PI / 2); }
    else if (k >= .9) { h.position.set(-.27 + (i - 1) * .04, .035, .06); h.rotation.set(0, 0, Math.PI / 2); h.userData.hecho = true; }
    // la cáscara sale a trozos y el huevo queda blanco y brillante
    const pel = fase(k, .3, .8);
    if (k >= .26) { h.material.color.set(0xecd5b0).lerp(new THREE.Color(0xfbfaf3), pel); h.material.roughness = .45 - pel * .3; }
    if (k > .32 && k < .8 && t - sp > .35) { sp = t; const s = cascara(); cae.add(s, h.position.clone().add(V(rnd(-.01, .02), 0, .01)), V(rnd(-.1, .2), .2, rnd(0, .1)), .02); }
    cae.step(dt);
  };
  S.toma = { p: V(.02, .38, .5), o: V(0, .08, .03) };
};

// ───────── Triturar la crema con la batidora de mano ─────────
ESC.minipimer = (S, step, rec) => {
  const G = S.group, fu = S.fuego(); G.add(fu);
  const pot = S.olla(); pot.position.y = .012; G.add(pot);
  const ingL = S.ingDe(rec, step, (i) => i.forma !== 'liquido'), col = mezcla(ingL.map((i) => i.col)).lerp(new THREE.Color(0xf6e2b0), .15);
  const geo = new THREE.CircleGeometry(.12, 48, 0, Math.PI * 2); const sup = new THREE.Mesh(geo, S.m(col, { roughness: .35 })); sup.rotation.x = -Math.PI / 2; sup.position.y = .1; G.add(sup);
  const P = geo.attributes.position, base = Float32Array.from(P.array);
  const trozos = []; for (let i = 0; i < 22; i++) { const p = S.pieza(ingL[i % ingL.length] || { col: '#f08a24', forma: 'cubo' }, 1.1); p.userData = { a: rnd(0, 6.28), r: rnd(.02, .1) }; G.add(p); trozos.push(p); }
  const mp = minipimer(S); S.sujetar('Right', mp, V(0, .02, 0));
  const salp = gotas(S, 10, col.getHex());
  S.mano = (t) => ({ R: S.w(.02 + Math.cos(t * 1.2) * .035, .34 + Math.sin(t * 5) * .012, -.03 + Math.sin(t * 1.2) * .03), L: S.w(-.22, .14, -.01), lean: 16, look: S.w(0, .1, 0), cR: .9, cL: .85, palmaL: 'dentro', palmaR: 'dentro' });
  S.anim = (t, dt) => {
    mp.rotation.set(.1, 0, -.12);
    const pt = enG(S, mp, mp.userData.punta), lisa = Math.min(1, (t % 14) / 9);
    // remolino donde está la batidora
    for (let i = 0; i < P.count; i++) { const x = base[i * 3], y = base[i * 3 + 1]; const dx = x - pt.x, dy = -y - pt.z, d2 = dx * dx + dy * dy; P.setZ(i, -.014 * Math.exp(-d2 / .0012) + Math.sin(t * 20 + x * 90) * .0007); }
    P.needsUpdate = true; geo.computeVertexNormals();
    trozos.forEach((p) => { p.userData.a += dt * 3; p.position.set(Math.cos(p.userData.a) * p.userData.r, .1 + .004, Math.sin(p.userData.a) * p.userData.r); p.scale.setScalar(Math.max(.01, 1 - lisa)); p.visible = lisa < .98; });
    salp.anim(t * 2, V(pt.x, .1, pt.z), .14, .02, 2);
    S.llamas(fu, t, 0);
  };
  S.toma = { p: V(.05, .42, .52), o: V(0, .1, 0) };
};

// ───────── Preparar la vaporera sobre la olla ─────────
ESC.vaporera = (S, step, rec) => {
  const G = S.group, fu = S.fuego(); G.add(fu);
  const pot = S.olla(); pot.position.y = .012; G.add(pot);
  const water = new THREE.Mesh(new THREE.CircleGeometry(.122, 40), S.m(0x8cc4e0, { transparent: true, opacity: .6, roughness: .05 })); water.rotation.x = -Math.PI / 2; water.position.y = .055; G.add(water);
  const cesta = new THREE.Group();
  const cb = new THREE.Mesh(new THREE.CylinderGeometry(.125, .11, .06, 36, 1, true), S.m(0xc8ccd2, { metalness: .85, roughness: .3, side: THREE.DoubleSide })); cesta.add(cb);
  const fondo = new THREE.Mesh(new THREE.CircleGeometry(.11, 36), S.m(0xb9bec6, { metalness: .8, roughness: .35, side: THREE.DoubleSide })); fondo.rotation.x = -Math.PI / 2; fondo.position.y = -.029; cesta.add(fondo);
  for (let i = 0; i < 30; i++) { const a = rnd(0, 6.28), r = rnd(0, .1); const h = new THREE.Mesh(new THREE.CircleGeometry(.004, 6), S.m(0x222222)); h.rotation.x = -Math.PI / 2; h.position.set(Math.cos(a) * r, -.028, Math.sin(a) * r); cesta.add(h); }
  for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.TorusGeometry(.02, .005, 6, 12, Math.PI), S.m(0x1d1d1f)); a.position.set(s * .13, .02, 0); a.rotation.set(0, s > 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI / 2); cesta.add(a); }
  cesta.traverse((o) => (o.castShadow = true)); G.add(cesta);
  const tp = tapa(S, .125); G.add(tp);
  const burb = []; for (let i = 0; i < 26; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(rnd(.003, .007), 8, 6), S.m(0xffffff, { transparent: true, opacity: .55 })); b.userData = { x: rnd(-.1, .1), z: rnd(-.1, .1), o: Math.random() }; G.add(b); burb.push(b); }
  const v = S.vapor(16, .2, .1); G.add(v); S.glow.intensity = 1.3;
  const C = 12;
  const pos = (k) => ruta([[0, V(.32, .2, .1)], [.25, V(0, .2, 0)], [.35, V(0, .17, 0)], [1, V(0, .17, 0)]], k);
  S.mano = (t) => { const k = (t % C) / C, p = pos(k); return k < .4 ? { R: S.w(p.x + .17, p.y + .04, p.z - .04), L: S.w(p.x - .17, p.y + .04, p.z - .04), lean: 18, look: S.w(p.x, .1, 0), cR: .85, cL: .85, palmaR: 'dentro', palmaL: 'dentro' } : k < .55 ? { R: S.w(.06, .3, -.04), L: S.w(-.17, .12, -.05), lean: 14, look: S.w(0, .2, 0), cR: .8, cL: .4, palmaR: 'dentro' } : S.reposo(t); };
  S.anim = (t) => {
    const k = (t % C) / C, p = pos(k);
    cesta.position.copy(p);
    const tapaK = fase(k, .4, .52);
    tp.position.copy(V(.2, .3, 0).lerp(V(0, .2, 0), tapaK)); tp.visible = k > .4;
    const hierve = fase(k, .3, .8);
    burb.forEach((b) => { const q = (t * (.5 + hierve) + b.userData.o) % 1; b.position.set(b.userData.x, .015 + q * .04, b.userData.z); b.visible = q < hierve; });
    S.llamas(fu, t, 3); S.animVapor(v, t, hierve);
  };
  S.toma = { p: V(.08, .46, .62), o: V(0, .12, 0) };
};

// ───────── Mejillones: a la olla, tapar, sacudir y ver cómo se abren ─────────
ESC.mejillones = (S, step, rec) => {
  const G = S.group, fu = S.fuego(); G.add(fu);
  const pot = S.olla(); pot.position.y = .012; G.add(pot);
  const water = new THREE.Mesh(new THREE.CircleGeometry(.12, 40), S.m(0x8cc4e0, { transparent: true, opacity: .55 })); water.rotation.x = -Math.PI / 2; water.position.y = .03; pot.add(water);
  const bol = S.bol(0x2f6f7f, .1); bol.position.set(.32, 0, .06); G.add(bol);
  const ms = []; for (let i = 0; i < 12; i++) { const m = mejillon(); m.userData.bol = V(.32 + rnd(-.04, .04), .035 + (i % 3) * .01, .06 + rnd(-.04, .04)); m.userData.olla = V(rnd(-.08, .08), .025 + (i % 3) * .016, rnd(-.07, .07)); m.userData.r = rnd(0, 6); m.userData.d = i * .012; G.add(m); ms.push(m); }
  const tp = tapa(S, .132); G.add(tp);
  const v = S.vapor(18, .15, .1); G.add(v); S.glow.intensity = 1.2;
  const C = 15;
  S.mano = (t) => {
    const k = (t % C) / C;
    if (k < .3) { const p = ruta([[0, V(.32, .1, .05)], [.08, V(.32, .1, .05)], [.18, V(.16, .25, 0)], [.3, V(.3, .1, .06)]], k / .3 * .3); return { R: mun(S, p), L: S.w(-.17, .13, -.02), lean: 18, look: S.w(.1, .1, 0), cR: .8, cL: .7, palmaR: 'dentro', palmaL: 'dentro' }; }
    if (k < .42) { const p = V(-.25, .28, 0).lerp(V(0, .2, -.02), fase(k, .3, .4)); return { R: S.w(.2, .06, -.15), L: mun(S, p, 'L'), lean: 16, look: S.w(0, .14, 0), cR: .3, cL: .8 }; }
    if (k < .78) return { R: S.w(.2, .14, -.02), L: S.w(-.2, .14, -.02), lean: 16, look: S.w(0, .14, 0), cR: .9, cL: .9, palmaR: 'dentro', palmaL: 'dentro' };
    const p = V(0, .2, -.02).lerp(V(-.28, .3, .02), fase(k, .78, .86)); return { R: S.w(.2, .06, -.15), L: mun(S, p, 'L'), lean: 14, look: S.w(0, .1, 0), cR: .3, cL: .8 };
  };
  S.anim = (t) => {
    const k = (t % C) / C;
    const echa = fase(k, .1, .24), sacude = k > .45 && k < .76 ? Math.sin(t * 14) * .006 * (Math.sin(t * 1.3) > 0 ? 1 : 0) : 0;
    pot.position.x = sacude;
    bol.position.copy(k < .3 ? V(.32, 0, .06).lerp(V(.17, .16, 0), fase(k, .06, .16) * (1 - fase(k, .22, .3))) : V(.32, 0, .06));
    bol.rotation.z = fase(k, .12, .2) * 1.6 * (1 - fase(k, .22, .28));
    const abre = fase(k, .86, .97);
    ms.forEach((m) => {
      const q = cl((echa - m.userData.d) * 1.6);
      if (q <= 0) m.position.copy(m.userData.bol);
      else { m.position.copy(V(.17, .17, 0).lerp(m.userData.olla, q)); m.position.y += Math.sin(q * Math.PI) * .04; m.position.x += sacude; }
      m.rotation.y = m.userData.r; m.abrir(k > .3 ? abre * (.7 + (m.userData.r % 1) * .3) : 0);
    });
    tp.visible = k > .3;
    if (k < .42) tp.position.copy(S.cook.agarre('Left').sub(S.group.position).add(V(.12, -.02, 0)));
    else if (k < .78) tp.position.set(sacude, .155 + (k > .45 ? Math.abs(Math.sin(t * 14)) * .003 : 0), 0);
    else tp.position.copy(S.cook.agarre('Left').sub(S.group.position).add(V(.12, -.02, 0)));
    tp.rotation.z = k > .78 ? -.5 : 0;
    S.llamas(fu, t, 3); S.animVapor(v, t, k > .42 && k < .8 ? .35 : k > .8 ? 1 : .2);
  };
  S.toma = { p: V(.1, .48, .6), o: V(.06, .1, 0) };
};

// ───────── Tofu: envolver, prensar con peso y cortar en dados ─────────
ESC.prensar = (S, step, rec) => {
  const G = S.group, ing = solidos(S, rec, step)[0] || { n: 'tofu', col: '#f4ecd2', forma: 'cubo' };
  const tb = S.tabla(); G.add(tb);
  const blq = new THREE.Group(); blq.position.y = .018; G.add(blq);
  const dados = [];
  for (let x = 0; x < 6; x++) for (let z = 0; z < 4; z++) for (let y = 0; y < 2; y++) { const d = new THREE.Mesh(new THREE.BoxGeometry(.02, .02, .02), S.m(ing.col, { roughness: .7 })); d.userData = { x: (x - 2.5) * .02, y: .01 + y * .02, z: (z - 1.5) * .02, ix: x, iz: z }; d.position.set(d.userData.x, d.userData.y, d.userData.z); d.castShadow = true; blq.add(d); dados.push(d); }
  const papel = new THREE.Mesh(new THREE.BoxGeometry(.13, .046, .088), S.m(0xf6f6f2, { roughness: .95, transparent: true, opacity: .93 })); papel.position.y = .02; blq.add(papel);
  const peso = new THREE.Group();
  const tabla2 = new THREE.Mesh(new THREE.BoxGeometry(.15, .012, .1), S.m(0xc89b64, { roughness: .75 })); peso.add(tabla2);
  for (const x of [-.036, .036]) { const lata = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .1, 20), S.m(0xb6bcc4, { metalness: .8, roughness: .3 })); lata.position.set(x, .056, 0); peso.add(lata); const et = new THREE.Mesh(new THREE.CylinderGeometry(.0355, .0355, .06, 20, 1, true), S.m(x < 0 ? 0xc8281f : 0x2f6f9f)); et.position.set(x, .056, 0); peso.add(et); }
  peso.traverse((o) => (o.castShadow = true)); G.add(peso);
  const charco = new THREE.Mesh(new THREE.RingGeometry(.07, .1, 32), S.m(0x9cc8e0, { transparent: true, opacity: .0, roughness: .05 })); charco.rotation.x = -Math.PI / 2; charco.position.y = .019; charco.scale.set(1, .75, 1); G.add(charco);
  const cuchillo = S.herramienta('cuchillo'); S.sujetar('Right', cuchillo, V(0, 0, 0));
  const C = 13;
  S.mano = (t) => {
    const k = (t % C) / C;
    if (k < .18) { const p = V(.3, .12, .06).lerp(V(0, .14, 0), fase(k, 0, .14)); return { R: mun(S, V(p.x + .08, p.y, p.z)), L: mun(S, V(p.x - .08, p.y, p.z), 'L'), lean: 18, look: S.w(0, .05, 0), cR: .8, cL: .8, palmaR: 'dentro', palmaL: 'dentro' }; }
    if (k < .5) return { R: S.w(.06, .2 - Math.abs(Math.sin(t * 2)) * .01, -.03), L: S.w(-.06, .2 - Math.abs(Math.sin(t * 2)) * .01, -.03), lean: 26, look: S.w(0, .05, 0), cR: .2, cL: .2 };
    if (k < .6) { const p = V(0, .14, 0).lerp(V(.32, .12, .06), fase(k, .5, .58)); return { R: mun(S, V(p.x + .08, p.y, p.z)), L: mun(S, V(p.x - .08, p.y, p.z), 'L'), lean: 18, look: S.w(0, .05, 0), cR: .8, cL: .8, palmaR: 'dentro', palmaL: 'dentro' }; }
    const q = (k - .6) / .4, n = Math.floor(q * 9), golpe = Math.abs(Math.sin(t * 7));
    const x = n < 5 ? -.04 + n * .02 : 0, z = n < 5 ? 0 : -.02 + (n - 5) * .02;
    return { R: S.w(x + .04, .1 + golpe * .04, z + .06), L: S.w(-.11, .07, -.02), lean: 22, look: S.w(0, .02, 0), cR: .9, cL: .55, palmaR: 'dentro' };
  };
  S.anim = (t) => {
    const k = (t % C) / C;
    peso.visible = k < .6;
    if (k < .18) peso.position.copy(V(.3, .1, .06).lerp(V(0, .068, 0), fase(k, 0, .14)));
    else if (k < .5) peso.position.set(0, .068 - fase(k, .18, .3) * .005, 0);
    else peso.position.copy(V(0, .066, 0).lerp(V(.32, .1, .06), fase(k, .5, .58)));
    const prensa = fase(k, .16, .4) * (k < .55 ? 1 : 0);
    blq.scale.y = 1 - prensa * .1;
    papel.visible = k < .55; papel.material.color.set(0xf6f6f2).lerp(new THREE.Color(0xcfcac0), prensa);
    charco.material.opacity = prensa * .5 * (k < .6 ? 1 : 1 - fase(k, .6, .7));
    // cortes: primero a lo largo y luego a lo ancho; los dados se separan
    const q = cl((k - .6) / .4), cx = Math.min(5, Math.floor(q * 9)), cz = Math.max(0, Math.floor(q * 9) - 5);
    cuchillo.visible = k > .6; cuchillo.rotation.set(-.15, -Math.PI / 2 + .25, 0);
    dados.forEach((d) => { const u = d.userData, sx = k > .6 && u.ix < cx ? 1 : 0, sz = k > .6 && u.iz < cz ? 1 : 0; d.position.set(u.x + (u.ix - 2.5) * .004 * sx, u.y, u.z + (u.iz - 1.5) * .006 * sz); });
  };
  S.toma = { p: V(.05, .36, .5), o: V(0, .04, 0) };
};

// ───────── Lonchas de pavo/jamón colocadas en el plato una a una ─────────
ESC.lonchas = (S, step, rec) => {
  const G = S.group, ing = solidos(S, rec, step).find((i) => i.forma === 'loncha') || solidos(S, rec, step)[0] || { n: 'pavo', col: '#f0c9b0', forma: 'loncha' };
  const plato = S.plato(); plato.position.set(-.02, 0, .03); G.add(plato);
  const band = new THREE.Mesh(new THREE.BoxGeometry(.14, .02, .1), S.m(0xffffff, { transparent: true, opacity: .35, roughness: .1 })); band.position.set(.3, .01, .06); G.add(band);
  const N = 6, L = [];
  for (let i = 0; i < N; i++) { const l = S.pieza({ ...ing, forma: 'loncha' }, 1.3); l.userData.pila = V(.3, .012 + (N - i) * .003, .06); l.userData.fin = V(-.02 + Math.cos(i * 1.05) * .05, .018 + i * .003, .03 + Math.sin(i * 1.05) * .045); l.userData.rf = i * 1.05; G.add(l); L.push(l); }
  const C = 2.2;
  S.mano = (t) => { const c = Math.floor(t / C) % (N + 2), k = (t % C) / C; if (c >= N) return S.reposo(t); const l = L[c]; const p = ruta([[0, l.userData.pila.clone().add(V(0, .06, 0))], [.2, l.userData.pila], [.3, l.userData.pila], [.75, l.userData.fin.clone().add(V(0, .04, 0))], [.85, l.userData.fin], [1, l.userData.fin.clone().add(V(.08, .08, 0))]], k); return { R: mun(S, p), L: S.w(-.2, .05, -.08), lean: 16, look: S.w(.1, .02, .03), cR: k > .25 && k < .85 ? .85 : .4, cL: .3 }; };
  S.anim = (t) => {
    const c = Math.floor(t / C) % (N + 2), k = (t % C) / C;
    L.forEach((l, i) => {
      if (i < c) { l.position.copy(l.userData.fin); l.rotation.set(0, l.userData.rf, .15); }
      else if (i === c && k > .25 && k < .85) { l.position.copy(S.cook.agarre('Right').sub(S.group.position)).add(V(-.02, -.025, 0)); l.rotation.set(0, l.userData.rf * fase(k, .3, .8), .9 - .75 * fase(k, .3, .8)); }
      else if (i === c && k >= .85) { l.position.copy(l.userData.fin); l.rotation.set(0, l.userData.rf, .15); }
      else { l.position.copy(l.userData.pila); l.rotation.set(0, 0, 0); }
    });
  };
  S.toma = { p: V(.08, .38, .48), o: V(.08, .02, .04) };
};

// ───────── Calentar el wrap en la sartén sin aceite y darle la vuelta ─────────
ESC.wrap = (S, step, rec) => {
  const G = S.group, ing = rec.ing.find((i) => i.n === 'wrap' || i.n === 'tortilla de maíz') || { n: 'wrap', col: '#e9d3a3', forma: 'pan' };
  const fu = S.fuego(); G.add(fu);
  const pan = S.sarten(); pan.rotation.y = Math.PI - .6; pan.position.y = .012; G.add(pan);
  const w = new THREE.Group(); G.add(w);
  const disco = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .0025, 40), S.m(ing.col, { roughness: .8 })); w.add(disco);
  const manchas = [[], []];
  for (const cara of [0, 1]) for (let i = 0; i < 16; i++) { const a = rnd(0, 6.28), r = Math.sqrt(Math.random()) * .085; const m = new THREE.Mesh(new THREE.CircleGeometry(rnd(.004, .009), 10), S.m(0x7a4a1f, { transparent: true, opacity: 0 })); m.rotation.x = cara ? Math.PI / 2 : -Math.PI / 2; m.position.set(Math.cos(a) * r, cara ? -.0014 : .0014, Math.sin(a) * r); w.add(m); manchas[cara].push(m); }
  const tost = [0, 0]; let abajo = 1, ultimo = -1;
  S.glow.intensity = .9;
  const C = 5;
  S.anim = (t, dt) => {
    const c = Math.floor(t / C), k = (t % C) / C, gira = fase(k, .62, .78);
    if (c !== ultimo) { ultimo = c; if (c > 0) abajo = 1 - abajo; }
    tost[abajo] = Math.min(1, tost[abajo] + dt * .18);
    manchas.forEach((L, cara) => L.forEach((m) => (m.material.opacity = tost[cara] * .8)));
    w.rotation.x = (abajo === 1 ? 0 : Math.PI) + gira * Math.PI;
    w.position.set(0, .018 + Math.sin(gira * Math.PI) * .07, gira > 0 && gira < 1 ? .02 : 0);
    S.llamas(fu, t, step.fuego || 2);
  };
  S.mano = (t) => { const k = (t % C) / C, gira = fase(k, .62, .78); const R = k > .55 && k < .82 ? V(.06, .05 + Math.sin(gira * Math.PI) * .08, .09 - gira * .04) : V(.2, .05, -.12); return { R: mun(S, R), L: S.w(-.24, .09, -.19), lean: 16, look: S.w(0, .02, 0), cR: k > .55 && k < .82 ? .75 : .3, cL: .9, palmaL: 'dentro' }; };
  S.toma = { p: V(-.02, .4, .5), o: V(-.04, .02, 0) };
};

// ───────── Pesar y servir en la báscula (yogur, queso, leche...) ─────────
ESC.servir = (S, step, rec) => {
  const G = S.group, pesos = (step.pesos || []).length ? step.pesos : (step.ing || []).map((n) => [n, 100]);
  const bas = bascula(S); bas.position.set(0, 0, .02); G.add(bas);
  const bol = S.bol(0x1f4e5f, .085); bol.position.set(0, .026, .01); G.add(bol);
  const cont = new THREE.Mesh(new THREE.CircleGeometry(.07, 32), S.m(0xffffff, { roughness: .35 })); cont.rotation.x = -Math.PI / 2; G.add(cont);
  const colDe = (n) => rec.ing.find((i) => i.n === n)?.col || '#f4f4f0';
  const items = pesos.map(([n, g]) => ({ n, g, col: colDe(n), liq: !CREMOSO.test(n) }));
  const D = 4.6, total = items.reduce((a, x) => a + x.g, 0);
  const tarr = items.map((it) => { if (it.liq) return null; const tt = tarrina(S, it.col); tt.position.set(.3, 0, .07); tt.visible = false; G.add(tt); return tt; });
  const briks = items.map((it) => (it.liq ? brik(S, it.col) : null)); briks.forEach((b) => b && (b.visible = false));
  const cuch = S.herramienta('cuchara'); S.sujetar('Right', cuch, V(0, 0, 0));
  briks.forEach((b) => b && S.sujetar('Right', b, V(-.03, -.07, 0)));
  const ch = chorro(S, 0xffffff, .9, .0055);
  const cae = caida(S, 30); let sp = 0, ciclo = -1;
  S.mano = (t) => {
    const T = items.length * D + 2, tt = t % T, i = Math.min(items.length - 1, Math.floor(tt / D)), k = cl((tt - i * D) / D);
    if (tt >= items.length * D) return S.reposo(t);
    if (items[i].liq) { const p = ruta([[0, V(.3, .1, .08)], [.15, V(.12, .25, 0)], [.85, V(.12, .25, 0)], [1, V(.3, .1, .08)]], k); return { R: mun(S, p), L: S.w(-.16, .06, -.04), lean: 14, look: S.w(0, .06, .01), cR: .85, cL: .4, palmaR: 'dentro' }; }
    const q = (k * 3.2) % 1; const p = ruta([[0, V(.3, .3, .07)], [.3, V(.3, .26, .07)], [.6, V(.04, .32, .0)], [.85, V(.02, .3, 0)], [1, V(.3, .3, .07)]], q);
    return { R: S.w(p.x + .02, p.y, p.z - .05), L: S.w(-.16, .06, -.04), lean: 14, look: S.w(.1, .05, .03), cR: .85, cL: .4, palmaR: 'dentro' };
  };
  S.anim = (t, dt) => {
    const T = items.length * D + 2, tt = t % T, i = Math.min(items.length - 1, Math.floor(tt / D)), k = cl((tt - i * D) / D), c = Math.floor(t / T);
    if (c !== ciclo) { ciclo = c; cae.clear(); }
    const hecho = items.slice(0, i).reduce((a, x) => a + x.g, 0) + (tt >= items.length * D ? items[i].g : items[i].g * fase(k, .15, .85));
    bas.userData.set(hecho);
    const lleno = cl(hecho / Math.max(150, total));
    cont.visible = hecho > 1; cont.position.set(0, .03 + lleno * .045, .01); cont.scale.setScalar(.55 + lleno * .45);
    cont.material.color.set(mezcla(items.filter((x, j) => j <= i).map((x) => x.col)));
    tarr.forEach((tt2, j) => tt2 && (tt2.visible = j === i && tt < items.length * D));
    briks.forEach((b, j) => b && (b.visible = j === i && tt < items.length * D));
    cuch.visible = !items[i].liq && tt < items.length * D;
    cuch.rotation.set(.3, 0, 0);
    if (items[i].liq && tt < items.length * D) { const b = briks[i]; b.rotation.z = fase(k, .12, .22) * 1.9 * (1 - fase(k, .85, .95)); const boca = enG(S, b, b.userData.boca); if (k > .2 && k < .86) { ch.material.color.set(items[i].col); tender(ch, boca, V(0, cont.position.y, .01)); } else ch.visible = false; }
    else {
      ch.visible = false;
      const q = (k * 3.2) % 1, punta = enG(S, cuch, V(0, -.23, 0));
      if (q > .8 && t - sp > .6 && k < .95) { sp = t; const d = new THREE.Mesh(new THREE.SphereGeometry(.018, 12, 8), S.m(items[i].col, { roughness: .35 })); d.scale.y = .6; cae.add(d, punta, V(0, 0, 0), cont.position.y + .004); }
    }
    cae.step(dt);
    cae.L.forEach((d) => { if (d.userData.v.lengthSq() === 0) { d.scale.y = Math.max(.15, d.scale.y - dt * .4); d.position.y = cont.position.y + .003; } });
  };
  S.toma = { p: V(.08, .36, .5), o: V(.06, .05, .03) };
};

// ───────── Toppings: espolvorear cada ingrediente por encima y mezclar ─────────
ESC.toppings = (S, step, rec) => {
  const G = S.group, tops = rec.ing.filter((i) => step.ing?.includes(i.n));
  const baseIng = rec.ing.filter((i) => !step.ing?.includes(i.n));
  const bol = S.bol(0x1f4e5f, .1); G.add(bol);
  const base = new THREE.Mesh(new THREE.CircleGeometry(.082, 32), S.m(baseIng.length ? mezcla(baseIng.slice(0, 2).map((i) => i.col)) : 0xf4f1e8, { roughness: .4 })); base.rotation.x = -Math.PI / 2; base.position.y = .062; G.add(base);
  const D = 2.4, T = tops.length * D + 3;
  const grupos = tops.map((ing, j) => {
    const L = [], ang = j / Math.max(1, tops.length) * Math.PI * 2, liquido = ing.forma === 'liquido', n = ing.forma === 'polvo' || ing.forma === 'grano' ? 26 : liquido ? 18 : 9;
    for (let i = 0; i < n; i++) {
      const p = liquido ? new THREE.Mesh(new THREE.SphereGeometry(.006, 8, 6), S.m(ing.col, { roughness: .1 })) : S.pieza(ing, ing.forma === 'polvo' ? 1.6 : 1);
      if (liquido) p.scale.y = .35;
      const r = liquido ? .02 + i / n * .045 : rnd(.012, .05), a = liquido ? ang + i * .7 : ang + rnd(-.6, .6);
      p.userData = { fin: V(Math.cos(a) * r, .066 + rnd(0, .006), Math.sin(a) * r), t0: j * D + .3 + i / n * 1.4, rot: rnd(0, 6) };
      p.visible = false; G.add(p); L.push(p);
    }
    return { ing, L, ang };
  });
  const cuch = S.herramienta('cuchara'); S.sujetar('Right', cuch, V(0, 0, 0));
  S.mano = (t) => {
    const tt = t % T, j = Math.floor(tt / D);
    if (j < tops.length) { const a = grupos[j].ang, sacude = Math.sin(t * 16) * .01; return { R: S.w(Math.cos(a) * .035 + .02 + sacude, .3, Math.sin(a) * .03 - .04), L: S.w(-.16, .06, -.04), lean: 16, look: S.w(0, .06, 0), cR: .7, cL: .4, palmaR: 'dentro' }; }
    return { R: S.w(Math.cos(t * 3) * .035, .31, Math.sin(t * 3) * .03 - .02), L: S.w(-.14, .06, .02), lean: 16, look: S.w(0, .06, 0), cR: .85, cL: .7, palmaR: 'dentro', palmaL: 'dentro' };
  };
  S.anim = (t) => {
    const tt = t % T, mezclando = tt > tops.length * D;
    cuch.rotation.set(.35, 0, 0);
    const desde = enG(S, cuch, V(0, -.23, 0));
    grupos.forEach((g) => g.L.forEach((p) => {
      const k = cl((tt - p.userData.t0) / .45); p.visible = k > 0;
      if (!p.visible) return;
      const e = k * k;
      p.position.copy(desde.clone().lerp(p.userData.fin, e)); p.position.y = lerp(desde.y, p.userData.fin.y, e);
      if (mezclando) { const a = Math.atan2(p.userData.fin.z, p.userData.fin.x) + (tt - tops.length * D) * 1.2 * (1 - Math.hypot(p.userData.fin.x, p.userData.fin.z) * 6); const r = Math.hypot(p.userData.fin.x, p.userData.fin.z); p.position.set(Math.cos(a) * r, p.userData.fin.y, Math.sin(a) * r); }
      p.rotation.y = p.userData.rot;
    }));
  };
  S.toma = { p: V(.03, .38, .46), o: V(0, .06, 0) };
};

// ───────── Bandeja de horno: aceite, especias y repartir sin amontonar ─────────
ESC.bandeja = (S, step, rec) => {
  const G = S.group, ingL = solidos(S, rec, step);
  const tray = new THREE.Mesh(new THREE.BoxGeometry(.36, .012, .26), S.m(0x9a9a9a, { metalness: .8, roughness: .35 })); tray.position.y = .006; tray.castShadow = tray.receiveShadow = true; G.add(tray);
  const papel = new THREE.Mesh(new THREE.PlaneGeometry(.34, .24), S.m(0xf3ede0, { roughness: .9 })); papel.rotation.x = -Math.PI / 2; papel.position.y = .0125; G.add(papel);
  const pz = [];
  for (let i = 0; i < 28; i++) { const p = S.pieza(ingL[i % ingL.length] || { col: '#e57a2e', forma: 'cubo' }, 1.2); const gx = i % 7, gz = Math.floor(i / 7); p.userData = { mont: V(rnd(-.04, .04), .025 + rnd(0, .03), rnd(-.035, .035)), fin: V((gx - 3) * .045, .024, (gz - 1.5) * .05), r: rnd(0, 6) }; p.rotation.y = p.userData.r; G.add(p); pz.push(p); }
  const bot = botella(S); S.sujetar('Right', bot, V(-.02, -.09, 0));
  const ch = chorro(S, 0xc9b13a, .85, .0025);
  const motas = []; for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(.0015, 4, 3), S.m(0xb3261e)); m.userData = { x: rnd(-.06, .06), z: rnd(-.05, .05), o: Math.random() }; m.visible = false; G.add(m); motas.push(m); }
  const C = 11;
  S.mano = (t) => {
    const k = (t % C) / C;
    if (k < .32) return { R: mun(S, V(Math.sin(t * 2.5) * .06 + .08, .28, 0)), L: S.w(-.2, .05, -.06), lean: 16, look: S.w(0, .03, 0), cR: .85, cL: .4, palmaR: 'dentro' };
    if (k < .45) return { R: S.w(.03 + Math.sin(t * 15) * .01, .3, -.04), L: S.w(-.2, .05, -.06), lean: 16, look: S.w(0, .03, 0), cR: .8, cL: .4 };
    const q = (t * 1.4) % 1;
    return { R: S.w(.04 + q * .12, .09, -.04 + Math.sin(t * 2) * .06), L: S.w(-.04 - q * .12, .09, -.04 + Math.cos(t * 2) * .06), lean: 24, look: S.w(0, .02, 0), cR: .3, cL: .3 };
  };
  S.anim = (t) => {
    const k = (t % C) / C;
    bot.visible = k < .33; bot.rotation.z = fase(k, .02, .08) * 2.1 * (1 - fase(k, .28, .33));
    if (k > .07 && k < .29) tender(ch, enG(S, bot, bot.userData.boca), V(Math.sin(t * 2.5) * .06 - .02, .04, 0)); else ch.visible = false;
    const brillo = fase(k, .1, .3);
    motas.forEach((m) => { const q = (t * 1.5 + m.userData.o) % 1; const cae = k > .33 && k < .45; m.visible = k > .33; m.position.set(m.userData.x + (cae ? 0 : 0), cae ? .25 - q * .2 : .05, m.userData.z); if (!cae && k > .45) { const p = pz[(m.id) % pz.length]; m.position.copy(p.position).add(V(.003, .012, .002)); } });
    const rep = fase(k, .45, .9);
    pz.forEach((p, i) => { const d = cl(rep * 1.4 - (i / pz.length) * .4); p.position.copy(p.userData.mont.clone().lerp(p.userData.fin, ease(d))); p.material.roughness = .55 - brillo * .35; });
  };
  S.toma = { p: V(.04, .4, .5), o: V(0, .03, 0) };
};

// ───────── Reposar tapado fuera del fuego y soltar el grano con un tenedor ─────────
ESC.olla = (S, step, rec) => {
  const G = S.group, ing = solidos(S, rec, step)[0] || { n: 'quinoa', col: '#e8d9a8', forma: 'grano' };
  const fu = S.fuego(); G.add(fu);
  const pot = S.olla(); pot.position.y = .012; G.add(pot);
  const masa = new THREE.Mesh(new THREE.CircleGeometry(.12, 36), S.m(ing.col, { roughness: .85 })); masa.rotation.x = -Math.PI / 2; masa.position.y = .07; G.add(masa);
  const gr = []; for (let i = 0; i < 70; i++) { const p = S.pieza(ing, 1.3); const a = rnd(0, 6.28), r = Math.sqrt(Math.random()) * .11; p.userData = { a, r }; p.position.set(Math.cos(a) * r, .072, Math.sin(a) * r); G.add(p); gr.push(p); }
  const tp = tapa(S, .132); G.add(tp);
  const ten = tenedor(S); S.sujetar('Right', ten, V(0, 0, 0));
  const v = S.vapor(10, .16, .12); G.add(v);
  const C = 11;
  S.mano = (t) => {
    const k = (t % C) / C;
    if (k < .55) return S.reposo(t);
    if (k < .65) { const p = V(0, .19, -.01).lerp(V(-.3, .22, .04), fase(k, .57, .65)); return { R: S.w(.2, .05, -.16), L: mun(S, p, 'L'), lean: 16, look: S.w(0, .08, 0), cR: .3, cL: .85 }; }
    return { R: S.w(Math.cos(t * 5) * .05, .22 + Math.abs(Math.sin(t * 8)) * .02, Math.sin(t * 5) * .04 - .06), L: S.w(-.3, .16, .02), lean: 18, look: S.w(0, .08, 0), cR: .8, cL: .85 };
  };
  S.anim = (t) => {
    const k = (t % C) / C;
    if (k < .55) tp.position.set(0, .155, 0);
    else tp.position.copy(S.cook.agarre('Left').sub(S.group.position).add(V(.12, -.03, 0)));
    tp.rotation.z = k > .57 ? -.45 : 0;
    ten.visible = k > .65; ten.rotation.set(1.2, 0, 0);
    gr.forEach((p) => { p.position.y = .072 + (k > .65 ? Math.abs(Math.sin(t * 10 + p.userData.a * 7)) * .008 : 0); });
    masa.position.y = .07 + fase(k, .65, 1) * .006;
    S.llamas(fu, t, 0); S.animVapor(v, t, k < .55 ? .15 : .7);
  };
  S.toma = { p: V(.04, .44, .56), o: V(0, .1, 0) };
};

// ───────── Escurrir la olla en el colador del fregadero ─────────
ESC.escurrir = (S, step, rec) => {
  const G = S.group, ing = solidos(S, rec, step)[0] || { n: 'pasta integral', col: '#d6a85a', forma: 'tira' };
  const fr = fregadero(S, .1); fr.position.x = .06; G.add(fr);
  const co = colador(S, .085, false, true); co.position.set(.16, .09, 0); G.add(co);
  const fu = S.fuego(); fu.position.x = -.34; G.add(fu);
  const pot = S.olla(); G.add(pot);
  const agua = new THREE.Mesh(new THREE.CircleGeometry(.122, 36), S.m(0xe6e2d6, { transparent: true, opacity: .75, roughness: .05 })); agua.rotation.x = -Math.PI / 2; agua.position.y = .1; pot.add(agua);
  const dentro = []; for (let i = 0; i < 26; i++) { const p = S.pieza(ing, 1.1); p.position.set(rnd(-.08, .08), .1, rnd(-.08, .08)); p.rotation.y = rnd(0, 6); pot.add(p); dentro.push(p); }
  const ch = chorro(S, 0xeae6da, .6, .012);
  const cae = caida(S, 40);
  const v = S.vapor(22, .1, .07); G.add(v);
  const C = 9; let ciclo = -1, sp = 0;
  const Ppot = (k) => ruta([[0, V(-.34, .012, 0)], [.18, V(-.02, .2, 0)], [.62, V(-.02, .2, 0)], [.8, V(-.34, .012, 0)], [1, V(-.34, .012, 0)]], k);
  let mR = V(), mL = V();
  S.anim = (t, dt) => {
    const c = Math.floor(t / C), k = (t % C) / C;
    if (c !== ciclo) { ciclo = c; cae.clear(); dentro.forEach((p) => (p.visible = true)); agua.scale.setScalar(1); }
    pot.position.copy(Ppot(k));
    const tilt = fase(k, .2, .34) * (1 - fase(k, .58, .66));
    pot.rotation.z = -tilt * 1.5;
    const borde = enG(S, pot, V(.13, .14, 0));
    agua.visible = k < .45 || k > .7; agua.scale.setScalar(k > .7 ? 0 : 1); agua.material.opacity = .75;
    if (tilt > .6 && k < .5) tender(ch, borde, V(.16, .06, 0)); else ch.visible = false;
    const quedan = dentro.filter((p) => p.visible);
    if (tilt > .7 && quedan.length && t - sp > .06) { sp = t; const p = quedan[0]; p.visible = false; const m = p.clone(); m.material = p.material; const a = rnd(0, 6.28), r = rnd(0, .05); cae.add(m, borde.clone(), V(Math.cos(a) * r * 3, -.2, Math.sin(a) * r * 3), .025 + (.05 - r) * .35 + cae.L.length * .0006); }
    cae.L.forEach((p) => { if (p.userData.v.lengthSq() > 0) { p.position.x += (.16 - p.position.x) * .08; } });
    cae.step(dt);
    co.position.x = .16 + (k > .8 ? Math.sin(t * 14) * .005 : 0);
    v.position.set(.16 - .0, 0, 0); S.animVapor(v, t, k > .3 && k < .8 ? 1 : .35);
    mR = enG(S, pot, V(.15, .115, 0)); mL = enG(S, pot, V(-.15, .115, 0));
    S.llamas(fu, t, 0);
  };
  S.mano = () => ({ R: mun(S, mR), L: mun(S, mL, 'L'), lean: 16, look: S.w(.08, .1, 0), cR: .9, cL: .9, palmaR: 'dentro', palmaL: 'dentro' });
  S.toma = { p: V(-.02, .46, .66), o: V(-.04, .1, 0) };
};

// ───────── Lavar y centrifugar las hojas de ensalada ─────────
ESC.centrifugar = (S, step, rec) => {
  const G = S.group, ing = solidos(S, rec, step)[0] || { n: 'ensalada', col: '#7fc25a', forma: 'hoja' };
  const bol = new THREE.Mesh(new THREE.CylinderGeometry(.12, .1, .12, 36, 1, true), S.m(0xeaf4fa, { transparent: true, opacity: .45, roughness: .1, side: THREE.DoubleSide })); bol.position.y = .06; G.add(bol);
  const fondo = new THREE.Mesh(new THREE.CircleGeometry(.1, 36), S.m(0xeaf4fa, { transparent: true, opacity: .5 })); fondo.rotation.x = -Math.PI / 2; fondo.position.y = .002; G.add(fondo);
  const cesta = new THREE.Group(); cesta.position.y = .012; G.add(cesta);
  const cb = new THREE.Mesh(new THREE.CylinderGeometry(.105, .085, .1, 24, 1, true), S.m(0x7fd16a, { transparent: true, opacity: .55, wireframe: true })); cb.position.y = .05; cesta.add(cb);
  for (let i = 0; i < 22; i++) { const h = S.pieza(ing, 1.3); const a = rnd(0, 6.28), r = rnd(.01, .07); h.position.set(Math.cos(a) * r, .02 + rnd(0, .07), Math.sin(a) * r); h.rotation.set(rnd(-.8, .8), rnd(0, 6), rnd(-.8, .8)); cesta.add(h); }
  const tp = new THREE.Group(); const disco = new THREE.Mesh(new THREE.CylinderGeometry(.124, .124, .012, 36), S.m(0xf4f4f4, { roughness: .4 })); tp.add(disco);
  const manivela = new THREE.Group(); const brazo = new THREE.Mesh(new THREE.BoxGeometry(.06, .008, .014), S.m(0x2f6f9f)); brazo.position.x = .03; manivela.add(brazo); const pomo = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, .03, 12), S.m(0x2f6f9f)); pomo.position.set(.06, .018, 0); manivela.add(pomo); manivela.position.y = .01; tp.add(manivela);
  tp.traverse((o) => (o.castShadow = true)); G.add(tp);
  const agua = new THREE.Mesh(new THREE.CircleGeometry(.098, 30), S.m(0x9cc8e0, { transparent: true, opacity: .5 })); agua.rotation.x = -Math.PI / 2; agua.position.y = .005; G.add(agua);
  const gt = []; for (let i = 0; i < 14; i++) { const g = new THREE.Mesh(new THREE.SphereGeometry(.003, 6, 4), S.m(0xbfe3f5, { transparent: true, opacity: .8 })); g.userData = { a: rnd(0, 6.28), o: Math.random() }; G.add(g); gt.push(g); }
  const C = 9; let ang = 0;
  S.mano = (t) => {
    const k = (t % C) / C;
    if (k < .2) { const p = V(.25, .2, .05).lerp(V(0, .135, 0), fase(k, 0, .18)); return { R: mun(S, V(p.x + .1, p.y, p.z)), L: mun(S, V(p.x - .1, p.y, p.z), 'L'), lean: 16, look: S.w(0, .08, 0), cR: .8, cL: .8, palmaR: 'dentro', palmaL: 'dentro' }; }
    if (k > .9) return S.reposo(t);
    const a = ang; return { R: S.w(Math.cos(a) * .06 + .02, .2, -Math.sin(a) * .06 - .05), L: S.w(-.16, .1, -.02), lean: 18, look: S.w(0, .1, 0), cR: .85, cL: .8, palmaL: 'dentro' };
  };
  S.anim = (t, dt) => {
    const k = (t % C) / C, gira = k > .2 && k < .9;
    const vel = gira ? 9 * fase(k, .2, .3) * (1 - fase(k, .82, .9)) : 0; ang += vel * dt;
    cesta.rotation.y += vel * 1.8 * dt; manivela.rotation.y = ang;
    tp.position.copy(k < .2 ? V(.25, .2, .05).lerp(V(0, .126, 0), fase(k, 0, .18)) : V(0, .126, 0)); tp.visible = k < .92;
    gt.forEach((g) => { const q = (t * 2 + g.userData.o) % 1; g.userData.a += dt * 3; const r = .07 + q * .045; g.position.set(Math.cos(g.userData.a) * r, .06 - q * .05, Math.sin(g.userData.a) * r); g.visible = vel > 2; });
    agua.position.y = .004 + fase(k, .25, .85) * .012;
  };
  S.toma = { p: V(.04, .4, .5), o: V(0, .07, 0) };
};

// ───────── Cortar: pelar si hace falta y trocear la pieza entera ─────────
const ENTERO = {
  patata: ['#b98a52', 1.25, .9, 1], boniato: ['#9a4a35', 1.6, .8, .8], cebolla: ['#c99a5a', 1, .95, 1], pimiento: [null, 1, 1.05, 1], calabacín: [null, 3.4, .55, .55], pepino: [null, 3.2, .5, .5],
  berenjena: [null, 2.6, .75, .75], zanahoria: [null, 3.2, .35, .35], tomate: [null, 1, .9, 1], champiñón: ['#e9dcc6', 1, .7, 1], calabaza: ['#e07a22', 1.4, 1, 1], aguacate: ['#3a4a22', 1.35, .9, .9],
  plátano: ['#f3d04a', 3, .5, .5], manzana: [null, 1, .95, 1], remolacha: [null, 1, .95, 1], fresas: [null, .6, .7, .6], fruta: [null, 1, 1, 1],
};
ESC.cortar = (S, step, rec) => {
  const G = S.group, ing = solidos(S, rec, step)[0] || rec.ing[0];
  const tb = S.tabla(); G.add(tb);
  const E = ENTERO[ing.n], filete = ing.forma === 'filete', hojas = ing.forma === 'hoja', flor = ing.n === 'brócoli' || ing.n === 'coliflor';
  let entero;
  if (filete) entero = S.pieza(ing, 1.1);
  else if (hojas || flor) { entero = new THREE.Group(); for (let i = 0; i < (flor ? 8 : 10); i++) { const p = S.pieza(ing, flor ? 1.6 : 1.4); p.position.set(rnd(-.03, .03), flor ? .0 : i * .004, rnd(-.03, .03)); p.rotation.y = rnd(0, 6); entero.add(p); } }
  else {
    const g = new THREE.SphereGeometry(.04, 24, 16); entero = new THREE.Mesh(g, S.m(E?.[0] || ing.col, { roughness: .55 }));
    if (E) entero.scale.set(E[1], E[2], E[3]);
    if (ing.n === 'zanahoria') { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i); const f = 1 - Math.max(0, x / .04) * .6; P.setY(i, P.getY(i) * f); P.setZ(i, P.getZ(i) * f); } g.computeVertexNormals(); }
    if (ing.n === 'plátano') { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i); P.setY(i, P.getY(i) + (x / .04) ** 2 * .017); } g.computeVertexNormals(); }
    if (ing.n === 'pimiento') { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), a = Math.atan2(z, x); const f = 1 + Math.cos(a * 4) * .07; P.setX(i, x * f); P.setZ(i, z * f); } g.computeVertexNormals(); const rabo = new THREE.Mesh(new THREE.CylinderGeometry(.004, .005, .02, 8), S.m(0x3f7a2a)); rabo.position.y = .042; entero.add(rabo); }
    if (ing.n === 'tomate' || ing.n === 'fresas') { const est = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .003, 5), S.m(0x3f7a2a)); est.position.y = .038; entero.add(est); }
    entero.castShadow = true;
  }
  entero.position.set(.05, filete ? .03 : .055, 0); G.add(entero);
  const pela = !!step.pela;
  const piel = new THREE.Color(E?.[0] || ing.col), carne = new THREE.Color(ing.col);
  const cuchillo = S.herramienta('cuchillo'); S.sujetar('Right', cuchillo, V(0, 0, 0));
  const pel = pela ? pelador(S) : null; if (pel) S.sujetar('Right', pel, V(0, 0, 0));
  const cortes = []; for (let i = 0; i < 16; i++) { const p = S.pieza(ing, ing.forma === 'filete' ? .55 : 1); p.visible = false; p.position.set(-.05 - (i % 4) * .028 + rnd(-.005, .005), .03, -.05 + Math.floor(i / 4) * .03 + rnd(-.005, .005)); p.rotation.y = rnd(0, 3); G.add(p); cortes.push(p); }
  const cae = caida(S, 30); let sp = 0;
  const C = pela ? 12 : 7.5, P1 = pela ? .42 : 0;
  S.mano = (t) => {
    const k = (t % C) / C;
    if (k < P1) { const q = (t * 1.6) % 1; return { R: S.w(.1 + q * .02, .21 - q * .07, .07), L: S.w(-.02, .14, .02), lean: 20, look: S.w(.05, .14, .05), cR: .85, cL: .8, palmaR: 'dentro', palmaL: 'dentro' }; }
    const ciclo = t * 2.4, golpe = Math.abs(Math.sin(ciclo * Math.PI)), q = cl((k - P1) / (1 - P1)), largo = .04 * (E ? E[1] : 1.2);
    const x = .05 + largo * (1 - q * 1.6);
    return { R: S.w(x + .01, .13 + golpe * .05, -.09), L: S.w(.05 - largo - .06, .07, -.04), lean: 22, look: S.w(.03, .02, 0), cR: .9, cL: .55, palmaR: 'dentro' };
  };
  S.anim = (t, dt) => {
    const k = (t % C) / C;
    cuchillo.visible = k >= P1; if (pel) pel.visible = k < P1;
    cuchillo.rotation.set(.35, 0, 0);
    if (k < P1) {
      // pelando en el aire: la mano izquierda gira la pieza y caen las tiras de piel
      entero.position.copy(S.cook.agarre('Left').sub(S.group.position)).add(V(.04, 0, .02)); entero.rotation.set(0, t * 1.3, .3);
      if (entero.material) entero.material.color.copy(piel).lerp(carne, fase(k, .05, P1 * .95));
      if (pel) pel.rotation.set(1.1, -.4, 0);
      if (t - sp > .45) { sp = t; const tira = new THREE.Mesh(new THREE.TorusGeometry(.012, .0025, 4, 10, 2.4), S.m(piel.getHex(), { roughness: .7 })); cae.add(tira, entero.position.clone().add(V(.02, -.01, .02)), V(rnd(0, .1), .05, rnd(0, .08)), .02); }
    } else {
      entero.position.set(.05, filete ? .03 : .018 + .04 * (E ? E[2] : 1), 0); entero.rotation.set(0, 0, 0);
      if (entero.material) entero.material.color.copy(pela ? carne : piel);
      const q = (k - P1) / (1 - P1), n = Math.floor(q * 16);
      cortes.forEach((c, i) => (c.visible = i < n));
      entero.scale.x = (E ? E[1] : 1) * Math.max(.25, 1 - q * .85); entero.position.x = .05 + (1 - entero.scale.x / (E ? E[1] : 1)) * .03;
    }
    cae.step(dt);
  };
  S.toma = { p: V(0, .36, .46), o: V(.0, .05, 0) };
};
