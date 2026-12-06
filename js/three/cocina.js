// FORJA · Cocina 3D cinematográfica: un cocinero detrás de la encimera hace cada paso de la receta
// (meter las patatas en la olla, darle la vuelta al filete, cortar, remover, escurrir...) a escala real,
// con cámara que se acerca a la acción y el estado de los alimentos cambiando con el tiempo.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';
import { Cocinero } from './cocinero.js';
import { crearPieza, huevoCascado } from './comida.js';
import { ESC } from './escenas.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = (k) => k * k * (3 - 2 * k);
const lerp3 = (a, b, k) => a.clone().lerp(b, ease(Math.min(1, Math.max(0, k))));
// recorre una lista de [instante 0..1, punto] y devuelve el punto interpolado
const ruta = (pts, k) => { for (let i = 1; i < pts.length; i++) if (k <= pts[i][0]) return lerp3(pts[i - 1][1], pts[i][1], (k - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0] || 1)); return pts[pts.length - 1][1].clone(); };
const G0 = V(0, .9, -.12); // centro de trabajo sobre la encimera

export class KitchenScene {
  constructor(container) {
    this.container = container;
    const w = container.clientWidth || 600, h = container.clientHeight || 360;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.05;
    container.appendChild(this.renderer.domElement);

    const scene = this.scene = new THREE.Scene();
    scene.environment = new THREE.PMREMGenerator(this.renderer).fromScene(new RoomEnvironment(), .04).texture;
    scene.fog = new THREE.Fog(0x15181d, 4, 9);
    this.camera = new THREE.PerspectiveCamera(38, w / h, .03, 30);
    this.camera.position.set(0, 1.5, 1.2);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 1.1, -.2); this.controls.enableDamping = true;
    this.controls.minDistance = .35; this.controls.maxDistance = 3.5; this.controls.maxPolarAngle = Math.PI * .5;
    this.manual = 0;
    this.controls.addEventListener('start', () => (this.manual = 8));

    scene.add(new THREE.HemisphereLight(0xfff4e6, 0x2c2622, .9));
    const key = new THREE.DirectionalLight(0xfff1dc, 2.3); key.position.set(1.6, 3.2, 2.2); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .02;
    Object.assign(key.shadow.camera, { left: -1.5, right: 1.5, top: 2.2, bottom: -.5, near: .5, far: 8 });
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xbcd4ff, .6); fill.position.set(-2.5, 2, 1); scene.add(fill);
    this.glow = new THREE.PointLight(0xff7a2a, 0, 1.2); this.glow.position.copy(G0).add(V(0, .004, 0)); // a ras del fuego: ilumina la sartén y el entorno sin quemar el color de la comida scene.add(this.glow);
    this.cocina();

    this.group = new THREE.Group(); this.group.position.copy(G0); scene.add(this.group);
    this.anim = () => {}; this.mano = null; this.toma = null;
    this.clock = new THREE.Clock(); this.tt = 0;
    this._ro = new ResizeObserver(() => { const W = container.clientWidth, H = container.clientHeight; if (!W || !H) return; this.camera.aspect = W / H; this.camera.updateProjectionMatrix(); this.renderer.setSize(W, H); });
    this._ro.observe(container);
    this.ready = Cocinero.crear(scene, V(0, 0, -.55)).then((c) => { this.cook = c; }).catch((e) => console.warn('sin cocinero', e));
    const loop = () => {
      this._raf = requestAnimationFrame(loop);
      const dt = Math.min(this.clock.getDelta(), .05); this.tt += dt;
      const t = this.tt - (this.t0 || 0);
      this.anim(t, dt);
      if (this.cook) {
        const p = this.mano ? this.mano(t) : this.reposo(t);
        this.cook.update(dt, p);
        if (this.enMano) for (const [S, o, off] of this.enMano) { if (!o.visible) continue; o.position.copy(this.cook.agarre(S)).add(off || V(0, 0, 0)).sub(o.parent.position); }
      }
      this.camara(t, dt);
      this.controls.update();
      this.renderer.render(scene, this.camera);
    };
    loop();
  }
  // Cocina: encimera tipo isla, muebles, pared con azulejos, campana, estante y ventana
  cocina() {
    const s = this.scene, M = (c, r = .6, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...x });
    const top = new THREE.Mesh(new THREE.BoxGeometry(3.2, .05, .8), M(0xd9d4cb, .35)); top.position.set(0, .875, 0); top.receiveShadow = top.castShadow = true; s.add(top);
    const mueble = new THREE.Mesh(new THREE.BoxGeometry(3.1, .85, .74), M(0x2a3038, .55)); mueble.position.set(0, .425, .02); s.add(mueble);
    for (let i = -2; i <= 2; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(.58, .78, .01), M(0x323a44, .45)); p.position.set(i * .6, .43, .39); s.add(p); const t = new THREE.Mesh(new THREE.BoxGeometry(.3, .012, .012), M(0xb9bec6, .2, { metalness: .9 })); t.position.set(i * .6, .74, .4); s.add(t); }
    const suelo = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), M(0x3a3430, .8)); suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; s.add(suelo);
    const pared = new THREE.Mesh(new THREE.PlaneGeometry(8, 4), M(0x2d3138)); pared.position.set(0, 2, -1.3); s.add(pared);
    const az = M(0xe8e3d8, .25);
    for (let x = -9; x <= 9; x++) for (let y = 0; y < 6; y++) { const t = new THREE.Mesh(new THREE.BoxGeometry(.19, .09, .015), az); t.position.set(x * .2 + (y % 2) * .1, .98 + y * .1, -1.29); s.add(t); }
    const encB = new THREE.Mesh(new THREE.BoxGeometry(3.2, .05, .6), M(0xd9d4cb, .35)); encB.position.set(0, .9, -1); s.add(encB);
    const mueB = new THREE.Mesh(new THREE.BoxGeometry(3.1, .88, .58), M(0x2a3038)); mueB.position.set(0, .44, -1); s.add(mueB);
    const est = new THREE.Mesh(new THREE.BoxGeometry(1.4, .03, .22), M(0x8a5a3b, .7)); est.position.set(-.9, 1.75, -1.18); s.add(est);
    const tarro = (x, c, h) => { const g = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, h, 16), M(c, .3, { transparent: true, opacity: .85 })); g.position.set(x, 1.765 + h / 2, -1.18); s.add(g); };
    tarro(-1.4, 0xf3efe2, .16); tarro(-1.25, 0xd9b77c, .2); tarro(-1.1, 0x7a5230, .14); tarro(-.95, 0xe1b96b, .18); tarro(-.8, 0xc8281f, .12);
    for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.13 - i * .02, .13 - i * .02, .012, 24), M([0xf2f2f2, 0x2f6f7f, 0xe86a3a][i], .3)); p.rotation.x = Math.PI / 2; p.position.set(-.45 + i * .02, 1.92, -1.2); s.add(p); }
    const ven = new THREE.Mesh(new THREE.PlaneGeometry(1, .8), new THREE.MeshBasicMaterial({ color: 0xffe9c4 })); ven.position.set(1.1, 1.75, -1.28); s.add(ven);
    const marco = new THREE.Mesh(new THREE.BoxGeometry(1.06, .04, .03), M(0x1c1f24)); marco.position.set(1.1, 1.75, -1.27); s.add(marco);
    const marco2 = new THREE.Mesh(new THREE.BoxGeometry(.04, .84, .03), M(0x1c1f24)); marco2.position.set(1.1, 1.75, -1.27); s.add(marco2);
    const sol = new THREE.PointLight(0xffd9a0, 1.2, 3); sol.position.set(1.1, 1.75, -.9); s.add(sol);
    // utensilios fijos de ambiente
    const tabla = new THREE.Mesh(new THREE.BoxGeometry(.32, .02, .2), M(0xb88a58, .7)); tabla.position.set(-.85, .91, .1); tabla.rotation.y = .3; tabla.castShadow = true; s.add(tabla);
    const frut = new THREE.Mesh(new THREE.SphereGeometry(.1, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M(0xece6da, .4, { side: THREE.DoubleSide })); frut.position.set(.95, 1.0, -.05); frut.rotation.x = Math.PI; s.add(frut);
    [[0xd8392b, .93, -.02], [0xf3d04a, 1.0, -.08], [0x7fb547, .9, -.1]].forEach(([c, x, z]) => { const f = new THREE.Mesh(new THREE.SphereGeometry(.035, 16, 12), M(c, .4)); f.position.set(x, .97, z); f.castShadow = true; s.add(f); });
  }

  clear() {
    this.group.traverse((o) => { o.geometry?.dispose?.(); });
    this.scene.remove(this.group);
    this.group = new THREE.Group(); this.group.position.copy(G0); this.scene.add(this.group);
    this.glow.intensity = 0; this.anim = () => {}; this.mano = null; this.enMano = []; this.toma = null;
  }
  m(color, extra = {}) { return new THREE.MeshStandardMaterial({ color, roughness: .5, ...extra }); }
  w(x, y, z) { return V(x, y, z).add(G0); }
  reposo(t) { return { R: this.w(.2, .05 + Math.sin(t) * .004, -.2), L: this.w(-.2, .05, -.2), lean: 8, look: this.w(0, .05, 0), cR: .3, cL: .3 }; }

  // ───────── alimentos (tamaño real) ─────────
  pieza(ing, s = 1) { return crearPieza(ing, s); }
  // ───────── utensilios ─────────
  olla() {
    const g = new THREE.Group(), mat = this.m(0xc3c8cf, { metalness: .85, roughness: .22, side: THREE.DoubleSide });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(.13, .12, .14, 40, 1, true), mat); body.position.y = .07; g.add(body);
    const bot = new THREE.Mesh(new THREE.CircleGeometry(.12, 40), mat); bot.rotation.x = -Math.PI / 2; bot.position.y = .003; g.add(bot);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.13, .004, 8, 40), mat); rim.rotation.x = Math.PI / 2; rim.position.y = .14; g.add(rim);
    for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(.022, .006, 8, 16, Math.PI), this.m(0x1d1d1f)); h.position.set(s * .135, .115, 0); h.rotation.set(0, s > 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI / 2); g.add(h); }
    g.traverse((o) => (o.castShadow = true));
    return g;
  }
  sarten() {
    const g = new THREE.Group(), mat = this.m(0x2a2a2d, { metalness: .5, roughness: .35, side: THREE.DoubleSide });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(.13, .11, .04, 40, 1, true), mat); base.position.y = .02; g.add(base);
    const bot = new THREE.Mesh(new THREE.CircleGeometry(.11, 40), mat); bot.rotation.x = -Math.PI / 2; bot.position.y = .004; g.add(bot);
    const mango = new THREE.Mesh(new THREE.CylinderGeometry(.011, .014, .2, 12), this.m(0x151515)); mango.rotation.z = Math.PI / 2 - .12; mango.position.set(.22, .04, 0); g.add(mango);
    g.rotation.y = .6; // mango girado hacia el cocinero (así lo coge sin estirarse)
    g.userData.mango = V(.25, .05, -.17);
    g.traverse((o) => (o.castShadow = true));
    return g;
  }
  bol(color = 0xf1ece2, r = .09) {
    const pts = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI / 2; pts.push(new THREE.Vector2(Math.sin(a) * r + .001, (1 - Math.cos(a)) * r * .75)); }
    const b = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), this.m(color, { side: THREE.DoubleSide, roughness: .3 })); b.castShadow = true; b.receiveShadow = true;
    return b;
  }
  plato() {
    const pts = [new THREE.Vector2(0, 0), new THREE.Vector2(.1, 0), new THREE.Vector2(.13, .01), new THREE.Vector2(.165, .022), new THREE.Vector2(.17, .025)];
    const p = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), this.m(0xffffff, { roughness: .18, side: THREE.DoubleSide }));
    p.receiveShadow = p.castShadow = true; return p;
  }
  tabla() { const b = new THREE.Mesh(new THREE.BoxGeometry(.38, .018, .25), this.m(0xc89b64, { roughness: .75 })); b.position.y = .009; b.castShadow = b.receiveShadow = true; return b; }
  fuego(r = .1) {
    const g = new THREE.Group();
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .012, 40), this.m(0x0d0d0f, { roughness: .2 })); plate.position.y = .006; g.add(plate);
    const llamas = [];
    for (let i = 0; i < 20; i++) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(.007, .025, 6), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x3a8dff : 0x9fd0ff, transparent: true, opacity: .85 }));
      const a = i / 20 * Math.PI * 2; f.position.set(Math.cos(a) * r * .75, .022, Math.sin(a) * r * .75); g.add(f); llamas.push(f);
    }
    const mando = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .015, 16), this.m(0x1a1a1a)); mando.rotation.x = Math.PI / 2; mando.position.set(.12, .015, .2); g.add(mando);
    g.userData = { llamas, mando };
    return g;
  }
  llamas(f, t, nivel = 2) { f.userData.llamas.forEach((l, i) => { l.scale.y = (.4 + nivel * .3) * (.8 + Math.sin(t * 22 + i * 1.7) * .3); l.visible = nivel > 0; }); }
  vapor(n = 14, y0 = .14, r = .1) {
    const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .2, depthWrite: false });
    for (let i = 0; i < n; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(rnd(.015, .035), 8, 6), mat.clone()); s.userData = { off: Math.random(), x: rnd(-r, r), z: rnd(-r, r) }; g.add(s); }
    g.userData.y0 = y0; return g;
  }
  animVapor(g, t, f = 1) {
    g.children.forEach((s) => { const k = (t * .3 + s.userData.off) % 1; s.position.set(s.userData.x + Math.sin(t + s.userData.off * 6) * .03, g.userData.y0 + k * .4, s.userData.z); s.material.opacity = .25 * (1 - k) * f; s.scale.setScalar(1 + k * 2); });
  }
  herramienta(tipo) {
    const g = new THREE.Group(), madera = this.m(0xa0703c, { roughness: .7 }), acero = this.m(0xdfe3e8, { metalness: .95, roughness: .15 }), negro = this.m(0x161616);
    if (tipo === 'cuchillo') { const h = new THREE.Mesh(new THREE.BoxGeometry(.02, .025, .11), negro); g.add(h); const b = new THREE.Mesh(new THREE.BoxGeometry(.003, .04, .18), acero); b.position.set(0, -.006, .14); g.add(b); }
    else if (tipo === 'cuchara') { const h = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .26, 8), madera); h.position.y = -.1; g.add(h); const c = new THREE.Mesh(new THREE.SphereGeometry(.022, 12, 8), madera); c.scale.set(1, .35, 1.4); c.position.y = -.23; g.add(c); }
    else if (tipo === 'espumadera') { const h = new THREE.Mesh(new THREE.CylinderGeometry(.005, .005, .25, 8), acero); h.position.y = -.1; g.add(h); const c = new THREE.Mesh(new THREE.CylinderGeometry(.045, .04, .008, 24), acero); c.position.y = -.23; g.add(c); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; const hole = new THREE.Mesh(new THREE.CylinderGeometry(.005, .005, .01, 6), negro); hole.position.set(Math.cos(a) * .022, -.226, Math.sin(a) * .022); g.add(hole); } }
    else if (tipo === 'pinzas') { for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.012, .004, .2), acero); b.position.set(s * .008, 0, .09); b.rotation.y = s * .04; g.add(b); } }
    else if (tipo === 'espatula') { const h = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .2, 8), negro); h.rotation.x = Math.PI / 2; h.position.z = .06; g.add(h); const c = new THREE.Mesh(new THREE.BoxGeometry(.06, .003, .07), this.m(0x333333)); c.position.set(0, -.02, .19); c.rotation.x = .3; g.add(c); }
    else if (tipo === 'varillas') { const h = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .12, 8), negro); h.position.y = -.04; g.add(h); for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(.025, .0015, 4, 20, Math.PI), acero); r.rotation.y = i * Math.PI / 4; r.scale.y = 2.2; r.position.y = -.1; r.rotation.z = Math.PI; g.add(r); } }
    else if (tipo === 'jarra') { const j = new THREE.Mesh(new THREE.CylinderGeometry(.045, .05, .14, 20, 1, true), this.m(0xdfe8ee, { transparent: true, opacity: .45, side: THREE.DoubleSide })); g.add(j); }
    else if (tipo === 'salero') { const j = new THREE.Mesh(new THREE.CylinderGeometry(.016, .018, .06, 14), this.m(0xf6f6f6, { roughness: .2 })); g.add(j); const c = new THREE.Mesh(new THREE.SphereGeometry(.016, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), acero); c.position.y = .03; g.add(c); }
    g.traverse((o) => (o.castShadow = true));
    this.group.add(g);
    return g;
  }
  sujetar(S, obj, off) { this.enMano.push([S, obj, off]); }
  ingDe(rec, step, filtro) {
    let l = rec.ing.filter((i) => (!step.ing || step.ing.includes(i.n)) && (!filtro || filtro(i)));
    if (!l.length) l = rec.ing.filter((i) => !filtro || filtro(i));
    if (!l.length) l = rec.ing;
    return l;
  }
  // Toma de cámara: posición y objetivo (relativos al centro de trabajo), con deriva suave
  camara(t, dt) {
    if (this.manual > 0) { this.manual -= dt; return; }
    const ancho = { p: V(.12, .6, 1.25), o: V(0, .3, -.2) };
    // cada paso empieza con plano general (se ve al cocinero) y se acerca a las manos
    const T = t < 2.2 || !this.toma ? ancho : this.toma;
    const drift = V(Math.sin(t * .23) * .1, Math.sin(t * .17) * .03, -Math.min(1, t / 10) * .08);
    const o = T.o.clone().add(G0), p = T.p.clone().sub(T.o).multiplyScalar(1.45).add(o).add(V(0, .06, 0)).add(drift);
    const k = 1 - Math.exp(-dt * (t < 2.2 ? 2.5 : 1.1));
    this.camera.position.lerp(p, k); this.controls.target.lerp(o, k);
  }

  // ───────── escenas ─────────
  setStep(step, rec, idx) {
    this.clear(); this.t0 = this.tt;
    // escena específica para lo que dice el paso (lavar, voltear la tortilla, pelar huevos...)
    const vis = step.v || (step.a === 'cortar' ? 'cortar' : null);
    if (vis && ESC[vis]) { try { ESC[vis](this, step, rec); return; } catch (e) { console.warn('escena', vis, e); this.clear(); this.t0 = this.tt; } }
    const G = this.group, a = step.a, f = step.f || '';
    const sol = this.ingDe(rec, step, (i) => !['liquido', 'polvo'].includes(i.forma));
    const pick = (l, k) => l[k % l.length];
    const pmap = rec.punto || {}, PCOL = { poco: '#b8323a', punto: '#d4606a', hecha: '#c79486', muy: '#9a7d70', jugoso: '#ecc0b4', hecho: '#dcc8bb' };

    if (a === 'hervir') {
      const fu = this.fuego(); G.add(fu);
      const pot = this.olla(); pot.position.y = .012; G.add(pot);
      const lleno = f === 'agua' ? .4 : 1;
      const water = new THREE.Mesh(new THREE.CircleGeometry(.122, 40), this.m(/avena/.test(sol[0]?.n || '') ? '#e9dcc0' : /pasta|arroz|fideos/.test(sol[0]?.n || '') ? '#d8e4e4' : '#8cc4e0', { transparent: true, opacity: .55, roughness: .05, metalness: .1, depthWrite: false }));
      water.rotation.x = -Math.PI / 2; water.position.y = .11; G.add(water);
      const nivel = f === 'vapor' ? 0 : 1;
      const dentro = [], fuera = [];
      const vaporera = f === 'vapor';
      if (vaporera) { const cesta = new THREE.Mesh(new THREE.CylinderGeometry(.12, .1, .05, 30, 1, true), this.m(0xc8ccd2, { metalness: .8, roughness: .3, side: THREE.DoubleSide, wireframe: false })); cesta.position.y = .13; G.add(cesta); }
      const nDentro = f === 'meter' ? 0 : f === 'agua' ? 0 : 12;
      for (let i = 0; i < nDentro; i++) { const ing = pick(sol, i), p = this.pieza(ing); const r = rnd(0, .08), an = rnd(0, 6.3), hondo = ['huevo', 'patata', 'boniato'].includes(ing.n) || ing.forma === 'huevo'; p.userData = { x: Math.cos(an) * r, z: Math.sin(an) * r, o: rnd(0, 6), y: vaporera ? .14 : hondo ? rnd(.03, .05) : rnd(.04, .1) }; if (ing.forma === 'huevo') p.rotation.z = Math.PI / 2; p.position.set(p.userData.x, p.userData.y, p.userData.z); G.add(p); dentro.push(p); }
      const burbujas = [], bm = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .55 });
      for (let i = 0; i < 30; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(rnd(.003, .008), 8, 6), bm); b.userData = { x: rnd(-.1, .1), z: rnd(-.1, .1), o: Math.random() }; G.add(b); burbujas.push(b); }
      const v = this.vapor(16, .13, .09); G.add(v);
      this.glow.intensity = 1.3;
      this.toma = { p: V(.05, .42, .62), o: V(0, .1, -.02) };
      // escena: mano que coge del bol y echa a la olla
      if (f === 'meter') {
        const bol = this.bol(0x2f6f7f); bol.position.set(.3, 0, .06); G.add(bol);
        const enBol = [];
        for (let i = 0; i < 8; i++) { const p = this.pieza(pick(sol, i)); p.position.set(.3 + rnd(-.04, .04), .025 + rnd(0, .02), .06 + rnd(-.04, .04)); p.rotation.set(rnd(0, 3), rnd(0, 3), 0); G.add(p); enBol.push(p); }
        const mano = this.pieza(pick(sol, 0)); mano.visible = false; G.add(mano); this.sujetar('Right', mano, V(0, -.035, 0));
        const caen = [];
        let ciclo = -1;
        const C = 2.8;
        this.mano = (t) => {
          const k = (t % C) / C;
          const R = ruta([[0, this.w(.3, .2, .02)], [.22, this.w(.3, .085, .04)], [.32, this.w(.3, .085, .04)], [.55, this.w(.05, .3, -.02)], [.68, this.w(0, .25, -.02)], [.8, this.w(.1, .28, -.06)], [1, this.w(.3, .2, .02)]], k);
          return { R, L: this.w(-.15, .13, -.02), lean: 18, look: k < .35 ? this.w(.3, 0, .06) : this.w(0, .1, 0), cR: k > .25 && k < .66 ? .85 : .25, cL: .7, palmaL: 'dentro' };
        };
        this.anim = (t, dt) => {
          const c = Math.floor(t / C), k = (t % C) / C;
          if (c !== ciclo) { ciclo = c; const src = enBol[c % enBol.length]; mano.material = src.material; mano.geometry = src.geometry; }
          const lleva = k > .3 && k < .66; mano.visible = lleva;
          enBol[ciclo % enBol.length].visible = !(k > .26 && k < 1) || c >= enBol.length * 3;
          if (k > .66 && !caen.find((x) => x.userData.c === c)) { const p = mano.clone(); p.position.copy(mano.position); p.userData = { c, vy: 0, x: rnd(-.06, .06), z: rnd(-.06, .06), r: rnd(1, 4), fondo: rnd(.03, .07) }; p.visible = true; G.add(p); caen.push(p); if (caen.length > 14) G.remove(caen.shift()); }
          for (const p of caen) {
            // cae, entra en el agua y se hunde despacio hasta el fondo
            const u = p.userData;
            if (p.position.y > .11) { u.vy -= 9.8 * dt; p.position.y += u.vy * dt; p.position.x += (u.x - p.position.x) * .1; p.position.z += (u.z - p.position.z) * .1; p.rotation.x += u.r * dt; }
            else if (p.position.y > u.fondo) { u.vy = Math.max(u.vy * .9, -.08); p.position.y = Math.max(u.fondo, p.position.y + u.vy * dt); }
            else p.position.y = u.fondo + Math.sin(t * 3 + u.r) * .002;
          }
          burbujas.forEach((b) => { const q = (t * 1.2 + b.userData.o) % 1; b.position.set(b.userData.x, .02 + q * .09, b.userData.z); b.scale.setScalar(.5 + q); b.visible = q < .95; });
          this.llamas(fu, t, step.fuego || 3); this.animVapor(v, t, .6);
        };
      } else if (f === 'sacar') {
        const destino = new THREE.Group(); destino.position.set(.32, 0, .04); G.add(destino);
        const col = new THREE.Mesh(new THREE.SphereGeometry(.09, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), this.m(0xe5e7ea, { metalness: .7, roughness: .3, side: THREE.DoubleSide })); col.rotation.x = Math.PI; col.position.y = .09; destino.add(col);
        const esp = this.herramienta('espumadera'); this.sujetar('Right', esp, V(0, 0, 0));
        const enEsp = this.pieza(pick(sol, 0)); G.add(enEsp);
        const fueraP = [];
        const C = 3.2; let ciclo = -1;
        this.mano = (t) => {
          const k = (t % C) / C;
          const R = ruta([[0, this.w(.12, .32, -.04)], [.25, this.w(0, .3, -.03)], [.4, this.w(0, .38, -.03)], [.6, this.w(.25, .4, .0)], [.75, this.w(.32, .34, .02)], [1, this.w(.12, .32, -.04)]], k);
          return { R, L: this.w(-.15, .13, -.02), lean: 16, look: this.w(k < .5 ? 0 : .3, .05, 0), cR: .9, cL: .7, palmaR: 'dentro', palmaL: 'dentro' };
        };
        this.anim = (t, dt) => {
          const c = Math.floor(t / C), k = (t % C) / C;
          esp.rotation.set(0, 0, k > .62 && k < .8 ? -.9 : 0);
          const cuchara = esp.localToWorld(V(0, -.225, 0)).sub(G0);
          if (c !== ciclo) { ciclo = c; if (dentro.length > 2) { const d = dentro.pop(); G.remove(d); enEsp.material = d.material; enEsp.geometry = d.geometry; } }
          enEsp.visible = k > .25 && k < .72; enEsp.position.copy(cuchara).add(V(0, .015, 0));
          if (k > .72 && !fueraP.find((x) => x.userData.c === c)) { const p = enEsp.clone(); p.userData = { c }; p.position.set(.32 + rnd(-.04, .04), .02 + Math.min(fueraP.length, 6) * .006, .04 + rnd(-.04, .04)); p.visible = true; G.add(p); fueraP.push(p); }
          dentro.forEach((p) => (p.position.y = .1 + Math.sin(t * 3 + p.userData.o) * .003));
          this.llamas(fu, t, 0); this.animVapor(v, t, .5);
        };
        this.toma = { p: V(.2, .4, .65), o: V(.14, .1, 0) };
      } else {
        // agua calentándose o cocción: remover de vez en cuando con la cuchara; la tapa a medias
        const cuch = this.herramienta('cuchara'); this.sujetar('Right', cuch, V(0, 0, 0));
        const remueve = f === 'cocer' && !vaporera;
        if (vaporera || step.tapa) { const tapa = new THREE.Mesh(new THREE.SphereGeometry(.2, 30, 10, 0, Math.PI * 2, 0, .7), this.m(0xc3c8cf, { metalness: .85, roughness: .25, side: THREE.DoubleSide })); tapa.position.set(step.tapa && !vaporera ? .045 : 0, .14 - .2 * Math.cos(.7) + (vaporera ? .05 : 0), 0); tapa.rotation.z = step.tapa && !vaporera ? -.12 : 0; const pomo = new THREE.Mesh(new THREE.CylinderGeometry(.012, .018, .02, 14), this.m(0x1b1b1d)); pomo.position.y = .2 + .008; tapa.add(pomo); G.add(tapa); }
        this.mano = (t) => {
          const k = (t % 6) / 6;
          if (f === 'agua') return { R: this.w(.12 + Math.sin(t * 2) * .01, .05, .2), L: this.w(-.15, .13, -.02), lean: 20, look: this.w(0, .1, 0), cR: .75, cL: .7, palmaL: 'dentro', palmaR: 'dentro' };
          const R = remueve && k < .55 && !step.tapa ? this.w(Math.cos(t * 4) * .05, .32, Math.sin(t * 4) * .05) : this.w(.2, .06, -.18);
          return { R, L: this.w(-.15, .13, -.02), lean: 14, look: this.w(0, .1, 0), cR: .85, cL: .7, palmaR: 'dentro', palmaL: 'dentro' };
        };
        this.anim = (t) => {
          cuch.visible = remueve && !step.tapa; cuch.rotation.set(0, 0, 0);
          const hierve = f === 'agua' ? Math.min(1, t / 8) : 1;
          burbujas.forEach((b) => { const q = (t * (.5 + hierve) + b.userData.o) % 1; b.position.set(b.userData.x, .02 + q * .09, b.userData.z); b.scale.setScalar(.5 + q); b.visible = q < hierve; });
          water.position.y = f === 'agua' ? .04 + lleno * .07 + Math.min(1, t / 3) * .0 : .11 + Math.sin(t * 9) * .001;
          dentro.forEach((p, i) => { p.position.x = p.userData.x + Math.sin(t * 1.5 + i) * .004; p.position.y = p.userData.y + Math.sin(t * 3 + p.userData.o) * .004; p.rotation.y += .004; });
          this.llamas(fu, t, step.fuego ?? 2); this.animVapor(v, t, hierve);
          fu.userData.mando.rotation.y = f === 'agua' ? Math.sin(t * 2) * .3 : 0;
        };
      }
    }

    else if (a === 'plancha' || a === 'saltear') {
      const fu = this.fuego(); G.add(fu);
      const pan = this.sarten(); pan.position.y = .012; G.add(pan);
      const grill = a === 'plancha' && f !== 'pan';
      if (grill) for (let i = -3; i <= 3; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(.2, .004, .006), this.m(0x161616)); r.position.set(0, .007, i * .028); pan.add(r); }
      const v = this.vapor(10, .06, .08); G.add(v);
      const chisp = [];
      for (let i = 0; i < 16; i++) { const c = new THREE.Mesh(new THREE.SphereGeometry(.002, 4, 3), new THREE.MeshBasicMaterial({ color: 0xfff1a8 })); c.userData = { o: Math.random(), x: rnd(-.09, .09), z: rnd(-.08, .08) }; G.add(c); chisp.push(c); }
      this.toma = { p: V(.12, .38, .55), o: V(0, .05, -.02) };
      if (f === 'preparar') {
        // sobre la tabla: secar y salar la pieza
        G.remove(pan); G.remove(fu); G.remove(v);
        const tb = this.tabla(); G.add(tb);
        const ing = sol.find((i) => i.forma === 'filete') || sol[0];
        const pz = this.pieza(ing.forma === 'filete' ? ing : { ...ing, forma: 'filete' }); pz.position.y = .03; G.add(pz);
        const sal = this.herramienta('salero'); this.sujetar('Right', sal, V(0, -.02, 0));
        const granos = []; for (let i = 0; i < 20; i++) { const g = new THREE.Mesh(new THREE.SphereGeometry(.0018, 4, 3), this.m(0xffffff)); g.userData = { o: Math.random(), x: rnd(-.05, .05), z: rnd(-.03, .03) }; G.add(g); granos.push(g); }
        this.mano = (t) => ({ R: this.w(Math.sin(t * .8) * .04, .2 + Math.abs(Math.sin(t * 9)) * .015, 0), L: this.w(-.14, .05, .0), lean: 18, look: this.w(0, .03, 0), cR: .85, cL: .2 });
        this.anim = (t) => { sal.rotation.set(Math.PI, 0, 0); const sx = sal.position.x - G0.x; granos.forEach((g) => { const q = (t * 1.6 + g.userData.o) % 1; g.position.set(sx + g.userData.x * q, .16 - q * .13, g.userData.z * q); g.visible = q < .95; }); };
        this.toma = { p: V(0, .38, .5), o: V(0, .03, 0) };
      } else if (f === 'calentar') {
        const gota = new THREE.Mesh(new THREE.CircleGeometry(.03, 20), this.m(0xc9b13a, { roughness: .05, transparent: true, opacity: .7 })); gota.rotation.x = -Math.PI / 2; gota.position.y = .007; pan.add(gota);
        this.glow.intensity = 1;
        this.mano = (t) => ({ R: this.w(.02, .13 + Math.sin(t * 1.3) * .01, -.02), L: this.w(.23, .09, -.19), lean: 16, look: this.w(0, .02, 0), cR: .1, cL: .8, palmaL: 'dentro' });
        this.anim = (t) => { gota.scale.setScalar(1 + Math.min(1, t / 5) * 1.5); gota.material.opacity = .7 - Math.min(.4, t / 10); this.llamas(fu, t, step.fuego || 3); this.animVapor(v, t, Math.min(1, t / 6) * .5); };
      } else if (grill) {
        const ing = sol.find((i) => i.forma === 'filete') || sol[0];
        const base = new THREE.Color(ing.col), dorado = new THREE.Color(0x4a2812);
        const n = ing.forma === 'filete' ? 1 : ing.forma === 'huevo' ? 1 : 3;
        const piezas = [];
        for (let i = 0; i < n; i++) {
          const pz = this.pieza(ing.forma === 'huevo' ? { col: '#f6d872', forma: 'pan' } : ing.forma === 'filete' ? ing : { ...ing, forma: ing.forma === 'grano' ? 'pan' : ing.forma }, ing.forma === 'filete' ? 1 : 1.2);
          const mats = [pz.material.clone(), pz.material.clone()]; pz.userData = { ...pz.userData, mats, x: (i - (n - 1) / 2) * .07 };
          pz.material = mats[0]; pz.position.set(pz.userData.x, .022, 0); pan.add(pz); piezas.push(pz);
        }
        const pinz = this.herramienta('pinzas'); this.sujetar('Right', pinz, V(0, 0, 0));
        const voltea = f === 'lado2';
        this.mano = (t) => {
          const k = (t % 5) / 5;
          const R = voltea ? ruta([[0, this.w(.12, .14, .1)], [.3, this.w(.02, .06, .08)], [.5, this.w(.0, .16, .06)], [.62, this.w(-.02, .07, .05)], [1, this.w(.12, .14, .1)]], k) : this.w(.14 + Math.sin(t) * .01, .12, .12);
          return { R, L: this.w(.23, .09, -.19), lean: 16, look: this.w(0, .02, 0), cR: .7, cL: .85, palmaR: 'dentro', palmaL: 'dentro' };
        };
        this.anim = (t, dt) => {
          const k = (t % 5) / 5;
          piezas.forEach((p) => {
            // la cara de abajo se dora con el tiempo
            const tostado = Math.min(.75, t / (step.seg || 180) * 1.2 + .1);
            p.material.color.copy(p.userData.base || base).lerp(dorado, (voltea ? .75 : tostado) * (p.userData.vc ? .8 : 1));
            if (voltea && k > .45 && k < .62) { const q = (k - .45) / .17; p.rotation.x = q * Math.PI; p.position.y = .022 + Math.sin(q * Math.PI) * .07; }
            else if (voltea) { p.rotation.x = k >= .62 ? Math.PI : 0; p.position.y = .022; }
            else p.position.y = .022 + Math.sin(t * 30) * .0008;
          });
          pinz.rotation.set(-.6, -.5, 0);
          chisp.forEach((c) => { const q = (t * 1.4 + c.userData.o) % 1; c.position.set(c.userData.x, .03 + q * .12, c.userData.z); c.visible = q < .5; });
          this.llamas(fu, t, step.fuego || 2); this.animVapor(v, t, .6);
        };
        this.glow.intensity = 1.2;
      } else {
        // saltear: remover con la espátula y saltar la sartén
        const piezas = [];
        for (let i = 0; i < 26; i++) { const p = this.pieza(pick(sol, i), .9); p.userData = { x: rnd(-.08, .08), z: rnd(-.07, .07), o: Math.random() }; p.position.set(p.userData.x, .02, p.userData.z); pan.add(p); piezas.push(p); }
        const esp = this.herramienta('espatula'); this.sujetar('Right', esp, V(0, 0, 0));
        this.mano = (t) => {
          const c = (t * .5) % 1, salto = c < .2 ? Math.sin(c / .2 * Math.PI) : 0;
          return { R: this.w(Math.cos(t * 3) * .05 - .02, .21, -.13 + Math.sin(t * 3) * .03), L: this.w(.23 - salto * .03, .09 + salto * .05, -.19), lean: 16, look: this.w(0, .02, 0), cR: .85, cL: .9, palmaR: 'dentro', palmaL: 'dentro' };
        };
        this.anim = (t) => {
          const c = (t * .5) % 1, salto = c < .2 ? Math.sin(c / .2 * Math.PI) : 0;
          pan.rotation.z = salto * .15; pan.position.y = .012 + salto * .03;
          esp.rotation.set(1.0, 0, 0);
          piezas.forEach((p) => { const s = c < .3 ? Math.max(0, Math.sin((c + p.userData.o * .05) / .3 * Math.PI)) : 0; p.position.set(p.userData.x + Math.sin(t * 3) * .006, .02 + s * .09, p.userData.z); p.rotation.x += s * .2; p.material.color.lerp(new THREE.Color(0x7a4a22), .0004); });
          chisp.forEach((ch) => { const q = (t * 1.4 + ch.userData.o) % 1; ch.position.set(ch.userData.x, .03 + q * .12, ch.userData.z); ch.visible = q < .5; });
          this.llamas(fu, t, step.fuego || 3); this.animVapor(v, t, .7);
        };
        this.glow.intensity = 1.2;
      }
    }

    else if (a === 'cortar') {
      const tb = this.tabla(); G.add(tb);
      const ing = pick(sol, 0);
      const entero = this.pieza({ ...ing, forma: ['grano', 'tira', 'hoja', 'polvo', 'liquido'].includes(ing.forma) ? 'esfera' : ing.forma === 'filete' ? 'filete' : 'esfera' }, ing.forma === 'filete' ? 1 : 3.4);
      entero.position.set(.04, .05, 0); G.add(entero);
      const cuchillo = this.herramienta('cuchillo'); this.sujetar('Right', cuchillo, V(0, 0, 0));
      const cortes = [];
      for (let i = 0; i < 14; i++) { const p = this.pieza(ing.forma === 'filete' ? { ...ing, forma: 'cubo' } : ing); p.visible = false; p.position.set(-.04 - (i % 4) * .03 + rnd(-.006, .006), .028, -.05 + Math.floor(i / 4) * .033); p.rotation.y = rnd(0, 3); G.add(p); cortes.push(p); }
      this.mano = (t) => {
        const ciclo = t * 2.2, golpe = Math.abs(Math.sin(ciclo * Math.PI)), avance = (Math.floor(ciclo) % 6) * .008;
        return { R: this.w(.02 - avance, .1 + golpe * .06, .1), L: this.w(.09, .07, -.03), lean: 22, look: this.w(.02, .02, 0), cR: .9, cL: .55, palmaR: 'dentro' };
      };
      this.anim = (t) => {
        const ciclo = t * 2.2, n = Math.floor(ciclo) % 18;
        cuchillo.rotation.set(-.15, -Math.PI / 2 + .25, 0);
        cortes.forEach((c, i) => (c.visible = i < n));
        entero.scale.setScalar(Math.max(.35, 1 - n / 18));
      };
      this.toma = { p: V(-.05, .36, .45), o: V(.0, .03, 0) };
    }

    else if (a === 'batir' && f !== 'bol') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(.075, .085, .1, 24), this.m(0x2b2f36, { roughness: .3 })); base.position.y = .05; G.add(base);
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .01, 16), this.m(0xff6a1a, { emissive: 0xff6a1a, emissiveIntensity: .9 })); btn.rotation.x = Math.PI / 2; btn.position.set(0, .06, .082); G.add(btn);
      const jar = new THREE.Mesh(new THREE.CylinderGeometry(.075, .06, .22, 28, 1, true), this.m(0xdff3ff, { transparent: true, opacity: .28, side: THREE.DoubleSide, roughness: .05 })); jar.position.y = .21; G.add(jar);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(.078, .078, .02, 28), this.m(0x1b1b1b)); lid.position.y = .33; G.add(lid);
      const ingL = this.ingDe(rec, step), cols = ingL.map((i) => new THREE.Color(i.col)), mix = cols.reduce((acc, c) => acc.add(c), new THREE.Color(0, 0, 0)).multiplyScalar(1 / cols.length);
      const liquid = new THREE.Mesh(new THREE.CylinderGeometry(.066, .057, .13, 28), this.m(mix, { roughness: .3 })); liquid.position.y = .165; G.add(liquid);
      const trozos = []; for (let i = 0; i < 16; i++) { const p = this.pieza(pick(ingL, i)); p.userData = { r: rnd(.01, .045), y: rnd(.12, .24), o: rnd(0, 6) }; G.add(p); trozos.push(p); }
      this.mano = (t) => ({ R: this.w(0, .37, .0), L: this.w(-.02, .2, .07), lean: 12, look: this.w(0, .2, 0), cR: .5, cL: .7, palmaL: 'dentro' });
      this.anim = (t) => {
        G.position.x = G0.x + Math.sin(t * 70) * .0008;
        const k = Math.min(1, (t % 6) / 4);
        trozos.forEach((p) => { p.position.set(Math.cos(t * 9 + p.userData.o) * p.userData.r, p.userData.y + Math.sin(t * 6 + p.userData.o) * .03, Math.sin(t * 9 + p.userData.o) * p.userData.r); p.scale.setScalar(Math.max(.05, 1 - k)); });
        liquid.scale.y = .85 + Math.sin(t * 14) * .03 + k * .25;
      };
      this.toma = { p: V(.05, .42, .55), o: V(0, .18, 0) };
    }

    else if (a === 'mezclar' || a === 'verter' || a === 'batir' || a === 'reposar') {
      const carne = a === 'reposar' && f === 'carne';
      if (carne) {
        // corte de la carne: se ve el punto por dentro
        const tb = this.tabla(); G.add(tb);
        const ing = sol.find((i) => i.forma === 'filete') || sol[0];
        const pk = Object.keys(pmap).find((k) => k === 'carne' || k === 'cerdo');
        const interior = new THREE.Color(PCOL[pmap.carne] || PCOL[pmap.cerdo] || (step.punto === 'carne' ? '#d4606a' : step.punto === 'cerdo' ? '#ecc0b4' : '#f3eee4'));
        // costra según la carne: ternera tostada oscura, cerdo dorado rojizo, pollo/pavo dorado claro
        const costra = step.punto === 'carne' || pmap.carne ? 0x6b3b1e : step.punto === 'cerdo' || pmap.cerdo ? 0x9a5a32 : 0xc68a4c;
        const lonchas = [];
        for (let i = 0; i < 6; i++) {
          const gm = new THREE.Group();
          const fuera = new THREE.Mesh(new THREE.BoxGeometry(.022, .024, .085), this.m(costra, { roughness: .6 })); gm.add(fuera);
          const dentroM = new THREE.Mesh(new THREE.BoxGeometry(.0222, .016, .07), this.m(interior, { roughness: .45 })); gm.add(dentroM);
          gm.position.set(-.06 + i * .026, .03, 0); gm.userData = { i }; G.add(gm); lonchas.push(gm);
        }
        const cuchillo = this.herramienta('cuchillo'); this.sujetar('Right', cuchillo, V(0, 0, 0));
        const tenedor = new THREE.Mesh(new THREE.BoxGeometry(.008, .004, .16), this.m(0xdfe3e8, { metalness: .9, roughness: .2 })); G.add(tenedor); this.sujetar('Left', tenedor, V(0, -.01, .04));
        // 1) reposa entera (cubiertos en la tabla, reloj de arena y vapor) · 2) se corta y se ve el punto
        const cuchT = this.herramienta('cuchillo'); G.add(cuchT); cuchT.position.set(.12, .02, .02); cuchT.rotation.set(0, -.25, Math.PI / 2);
        const tenT = tenedor.clone(); G.add(tenT); tenT.position.set(.155, .014, .0); tenT.rotation.set(0, -.2, 0);
        const glass = this.m(0xbfe3ff, { transparent: true, opacity: .35 }), reloj = new THREE.Group();
        const r1 = new THREE.Mesh(new THREE.ConeGeometry(.022, .036, 18), glass); r1.position.y = .018; r1.rotation.x = Math.PI; reloj.add(r1);
        const r2 = new THREE.Mesh(new THREE.ConeGeometry(.022, .036, 18), glass); r2.position.y = .054; reloj.add(r2);
        const arA = new THREE.Mesh(new THREE.ConeGeometry(.016, .022, 18), this.m(0xffb347)); arA.position.y = .045; reloj.add(arA);
        const arB = new THREE.Mesh(new THREE.ConeGeometry(.016, .022, 18), this.m(0xffb347)); arB.position.y = .011; reloj.add(arB);
        reloj.position.set(-.13, .012, .05); reloj.scale.setScalar(1.3); G.add(reloj);
        const entero = new THREE.Mesh(new THREE.BoxGeometry(.158, .025, .086), this.m(costra, { roughness: .6 })); entero.position.set(.005, .03, 0); G.add(entero);
        const vap = []; for (let i = 0; i < 5; i++) { const v = new THREE.Mesh(new THREE.SphereGeometry(.012, 8, 6), this.m(0xffffff, { transparent: true, opacity: .25, depthWrite: false })); G.add(v); vap.push(v); }
        const T1 = 5.5, CIC = 10;
        this.mano = (t) => {
          const c = t % CIC;
          if (c < T1) return { ...this.reposo(t), look: this.w(0, .03, 0) };
          return { R: this.w(.1, .08 + Math.abs(Math.sin(t * 4)) * .02, .07), L: this.w(-.08, .07, .03), lean: 20, look: this.w(0, .03, 0), cR: .9, cL: .9, palmaR: 'dentro', palmaL: 'dentro' };
        };
        this.anim = (t) => {
          const c = t % CIC, corta = c >= T1, k = Math.min(1, c / T1);
          cuchillo.visible = tenedor.visible = corta; cuchT.visible = tenT.visible = entero.visible = !corta; lonchas.forEach((l) => (l.visible = corta));
          cuchillo.rotation.set(-.2, -Math.PI / 2 + .2, 0); tenedor.rotation.set(.8, .3, 0);
          arA.scale.setScalar(Math.max(.05, 1 - k)); arB.scale.setScalar(Math.max(.05, k));
          vap.forEach((v, i) => { const u = (c * .35 + i / 5) % 1; v.visible = !corta; v.position.set(Math.sin(u * 6 + i) * .02 + (i - 2) * .018, .05 + u * .16, Math.cos(u * 5 + i) * .01); v.scale.setScalar(.6 + u * 1.4); v.material.opacity = .28 * (1 - u); });
          lonchas.forEach((l, i) => { const ab = corta ? Math.min(1, Math.max(0, (c - T1) / 1.6 - i * .25)) : 0; l.position.x = -.06 + i * .026 + ab * i * .012; l.rotation.z = -ab * .5; });
        };
        this.toma = { p: V(.08, .26, .36), o: V(0, .03, 0) };
      } else {
        const bol = this.bol(0x2f6f7f, .1); G.add(bol);
        const ingL = this.ingDe(rec, step);
        const liq = ingL.find((i) => i.forma === 'liquido');
        const relleno = new THREE.Mesh(new THREE.CircleGeometry(.08, 32), this.m((liq || ingL[0]).col, { roughness: .3 })); relleno.rotation.x = -Math.PI / 2; relleno.position.y = .045; G.add(relleno);
        const piezas = []; for (let i = 0; i < 18; i++) { const p = this.pieza(pick(ingL, i), .9); p.userData = { r: rnd(.01, .07), a: rnd(0, 6.28) }; G.add(p); piezas.push(p); }
        let herr;
        if (a === 'mezclar') { herr = this.herramienta('cuchara'); this.sujetar('Right', herr, V(0, 0, 0)); }
        else if (a === 'batir') { herr = this.herramienta('varillas'); this.sujetar('Right', herr, V(0, 0, 0)); }
        else if (a === 'verter') {
          herr = this.herramienta('jarra'); this.sujetar('Right', herr, V(0, -.04, 0));
          const ll = new THREE.Mesh(new THREE.CylinderGeometry(.04, .045, .08, 20), this.m((liq || ingL[0]).col)); ll.position.y = -.03; herr.add(ll);
          const chorro = new THREE.Mesh(new THREE.CylinderGeometry(.004, .007, .2, 10), this.m((liq || ingL[0]).col, { transparent: true, opacity: .9 })); G.add(chorro); herr.userData.chorro = chorro;
        } else {
          const reloj = new THREE.Group(), glass = this.m(0xbfe3ff, { transparent: true, opacity: .35 });
          const t1 = new THREE.Mesh(new THREE.ConeGeometry(.03, .05, 20), glass); t1.position.y = .025; t1.rotation.x = Math.PI; reloj.add(t1);
          const t2 = new THREE.Mesh(new THREE.ConeGeometry(.03, .05, 20), glass); t2.position.y = .075; reloj.add(t2);
          const arena = new THREE.Mesh(new THREE.ConeGeometry(.022, .03, 20), this.m(0xffb347)); arena.position.y = .015; arena.rotation.x = Math.PI; reloj.add(arena);
          reloj.position.set(.22, .0, .06); G.add(reloj); herr = reloj;
          const tapa = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .006, 30), this.m(0xffffff, { transparent: true, opacity: .5 })); tapa.position.y = .078; G.add(tapa);
        }
        const rapido = a === 'batir' ? 9 : a === 'mezclar' ? 3.2 : 0;
        this.mano = (t) => {
          if (a === 'verter') { const k = (t % 4) / 4; return { R: this.w(.12, .22, .0), L: this.w(-.11, .06, .02), lean: 12, look: this.w(0, .05, 0), cR: .85, cL: .75, palmaR: 'dentro', palmaL: 'dentro' }; }
          if (a === 'reposar') return this.reposo(t);
          return { R: this.w(Math.cos(t * rapido) * .035, .22, Math.sin(t * rapido) * .035), L: this.w(-.11, .06, .02), lean: 16, look: this.w(0, .04, 0), cR: .85, cL: .75, palmaR: 'dentro', palmaL: 'dentro' };
        };
        this.anim = (t) => {
          const vel = rapido || .2;
          piezas.forEach((p) => { p.userData.a += .002 * vel; p.position.set(Math.cos(p.userData.a + t * vel * .25) * p.userData.r, .05 + Math.sin(t * 2 + p.userData.r * 30) * .002, Math.sin(p.userData.a + t * vel * .25) * p.userData.r); });
          if (a === 'mezclar' || a === 'batir') herr.rotation.set(.25, 0, 0);
          if (a === 'reposar') herr.rotation.z = Math.floor(t / 3) % 2 ? Math.PI : 0;
          if (a === 'verter') {
            const k = (t % 4) / 4; herr.rotation.z = Math.min(1, k * 3) * 1.6;
            const ch = herr.userData.chorro, boca = herr.localToWorld(V(-.045, .07, 0)).sub(G0);
            ch.visible = k > .3 && k < .92; ch.position.set(boca.x - .005, (boca.y + .05) / 2, boca.z); ch.scale.y = Math.max(.1, (boca.y - .05) / .2);
            relleno.position.y = .02 + Math.min(1, k * 1.2) * .03; relleno.scale.setScalar(.6 + Math.min(1, k) * .4);
          }
        };
        this.toma = { p: V(.03, .36, .48), o: V(0, .05, 0) };
      }
    }

    else if (a === 'horno') {
      const om = this.m(0x2a2e35, { metalness: .6, roughness: .3 }), oven = new THREE.Group();
      const caja = (w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), om); b.position.set(x, y, z); b.castShadow = true; oven.add(b); };
      caja(.46, .02, .34, 0, 0, 0); caja(.46, .02, .34, 0, .28, 0); caja(.02, .28, .34, -.22, .14, 0); caja(.02, .28, .34, .22, .14, 0); caja(.46, .28, .02, 0, .14, -.16);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(.1, .28, .02), this.m(0x1c1f24)); panel.position.set(.28, .14, .16); oven.add(panel);
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .02, 16), this.m(0xd8d8d8, { metalness: .8 })); knob.rotation.x = Math.PI / 2; knob.position.set(.28, .2, .175); oven.add(knob);
      const door = new THREE.Mesh(new THREE.BoxGeometry(.42, .25, .01), this.m(0xff9a3d, { transparent: true, opacity: .25, emissive: 0xff7a1a, emissiveIntensity: .35 }));
      const puerta = new THREE.Group(); puerta.position.set(0, .015, .165); door.position.y = .125; puerta.add(door); oven.add(puerta);
      const res = new THREE.Mesh(new THREE.BoxGeometry(.38, .006, .006), new THREE.MeshBasicMaterial({ color: 0xff4400 })); res.position.set(0, .26, 0); oven.add(res);
      const bandeja = new THREE.Group(); const tray = new THREE.Mesh(new THREE.BoxGeometry(.34, .01, .24), this.m(0x9a9a9a, { metalness: .8 })); bandeja.add(tray);
      const ingL = this.ingDe(rec, step), base = ingL.map((i) => new THREE.Color(i.col)), piezas = [];
      const nH = ingL.some((i) => i.forma === 'filete') ? 2 : 14;
      if (step.v === 'cazuela') {
        // cazuela de barro con la salsa y los huevos cascados encima
        const pts = [new THREE.Vector2(0, 0), new THREE.Vector2(.11, 0), new THREE.Vector2(.125, .04), new THREE.Vector2(.13, .045)];
        const caz = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), this.m(0xa0522d, { roughness: .7, side: THREE.DoubleSide })); caz.position.y = .006; bandeja.add(caz);
        const salsa = new THREE.Mesh(new THREE.CircleGeometry(.115, 36), this.m(0xb8261c, { roughness: .35 })); salsa.rotation.x = -Math.PI / 2; salsa.position.y = .036; bandeja.add(salsa);
        for (let i = 0; i < 2; i++) { const h = huevoCascado(); h.position.set(i ? .04 : -.04, .038, i ? .02 : -.02); h.rotation.y = i * 2; bandeja.add(h); piezas.push(h); }
        tray.visible = false;
      } else for (let i = 0; i < nH; i++) { const ing = pick(ingL, i), p = this.pieza(ing, nH === 2 ? 1 : 1.1); p.position.set(nH === 2 ? (i - .5) * .14 : rnd(-.14, .14), .015, nH === 2 ? 0 : rnd(-.09, .09)); p.rotation.y = nH === 2 ? 0 : rnd(0, 3); p.userData.c = p.userData.base || base[i % base.length]; bandeja.add(p); piezas.push(p); }
      if (nH === 2 && step.v !== 'cazuela') for (let i = 0; i < 4; i++) { const l = this.pieza({ n: 'limón', col: '#f2e05a', forma: 'rodaja' }); l.position.set(rnd(-.12, .12), .03, rnd(-.07, .07)); bandeja.add(l); }
      bandeja.position.set(0, .08, f === 'meter' ? .3 : 0); oven.add(bandeja);
      oven.position.set(0, 0, -.02); G.add(oven);
      const luz = new THREE.PointLight(0xff7a1a, f === 'meter' ? 0 : 1.6, .6); luz.position.set(0, .18, 0); oven.add(luz);
      this.toma = { p: V(.06, .36, .7), o: V(0, .13, 0) };
      this.mano = (t) => {
        if (f === 'precalentar') return { R: this.w(.28, .2 + Math.sin(t * 3) * .002, .2), L: this.w(-.18, .06, -.12), lean: 18, look: this.w(.28, .2, .2), cR: .7, cL: .3, palmaR: 'dentro' };
        if (f === 'meter') { const k = Math.min(1, (t % 5) / 3); return { R: this.w(.17, .1, .28 - k * .26), L: this.w(-.17, .1, .28 - k * .26), lean: 24, look: this.w(0, .1, 0), cR: .8, cL: .8, palmaR: 'dentro', palmaL: 'dentro' }; }
        return this.reposo(t);
      };
      this.anim = (t) => {
        if (f === 'meter') { const k = Math.min(1, (t % 5) / 3); bandeja.position.z = .3 - k * .3; puerta.rotation.x = k < .95 ? 1.4 : 1.4 * (1 - (k - .95) / .05); }
        else puerta.rotation.x = 0;
        if (f === 'precalentar') knob.rotation.y = Math.min(1.8, t * 1.2);
        luz.intensity = f === 'meter' ? 0 : 1.4 + Math.sin(t * 3) * .3;
        res.material.color.setHSL(.03, 1, .4 + Math.min(1, t / 4) * .1 + Math.sin(t * 3) * .05);
        if (f === 'cocer') piezas.forEach((p) => { if (p.userData.clara) { const k = Math.min(1, t / 10); p.userData.clara.material.opacity = .55 + k * .45; return; } p.material.color.copy(p.userData.c).lerp(new THREE.Color(0x8a4b1c), Math.min(.55, t / 40)); });
      };
    }

    else if (a === 'tostar') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(.22, .14, .13), this.m(0xd8394b, { metalness: .4, roughness: .3 })); body.position.y = .07; body.castShadow = true; G.add(body);
      const lever = new THREE.Mesh(new THREE.BoxGeometry(.03, .012, .02), this.m(0x111111)); lever.position.set(.115, .1, 0); G.add(lever);
      const panIng = rec.ing.find((i) => i.forma === 'pan') || { col: '#c48a46', forma: 'pan' }, panes = [];
      for (const x of [-.04, .04]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.015, .11, .1), this.m(panIng.col)); p.position.set(x, .11, 0); G.add(p); panes.push(p); }
      this.mano = (t) => { const k = (t * .3) % 1; return { R: this.w(.13, k < .1 ? .1 - k * .5 : .13, .02), L: this.w(-.18, .06, -.1), lean: 12, look: this.w(0, .12, 0), cR: .4, cL: .3 }; };
      this.anim = (t) => { const k = (t * .3) % 1, up = k > .85 ? Math.sin((k - .85) / .15 * Math.PI) : 0; panes.forEach((p) => { p.position.y = .09 + up * .08; p.material.color.lerp(new THREE.Color(0x7a4a1f), k < .85 ? .003 : 0); }); lever.position.y = k < .85 ? .05 : .1; this.glow.intensity = k < .85 ? .8 : 0; };
      this.toma = { p: V(.05, .32, .5), o: V(0, .1, 0) };
    }

    else { // emplatar
      if (rec.recipiente === 'vaso') {
        const vaso = new THREE.Mesh(new THREE.CylinderGeometry(.04, .034, .13, 24, 1, true), this.m(0xffffff, { transparent: true, opacity: .25, side: THREE.DoubleSide })); vaso.position.y = .065; G.add(vaso);
        const cols = rec.ing.map((i) => new THREE.Color(i.col)), mix = cols.reduce((acc, c) => acc.add(c), new THREE.Color(0, 0, 0)).multiplyScalar(1 / cols.length);
        const liq = new THREE.Mesh(new THREE.CylinderGeometry(.038, .033, .12, 24), this.m(mix)); G.add(liq);
        const jarra = this.herramienta('jarra'); this.sujetar('Right', jarra, V(0, -.04, 0));
        this.mano = (t) => ({ R: this.w(.1, .22, 0), L: this.w(-.06, .06, .02), lean: 10, look: this.w(0, .06, 0), cR: .85, cL: .7, palmaR: 'dentro', palmaL: 'dentro' });
        this.anim = (t) => { const k = Math.min(1, (t % 5) / 2.5); liq.scale.y = Math.max(.01, k); liq.position.y = .06 * k + .004; jarra.rotation.z = 1.5; };
        this.toma = { p: V(.05, .3, .45), o: V(0, .07, 0) };
      } else {
        const plato = rec.recipiente === 'bol' ? this.bol(0x1f4e5f, .1) : this.plato(); G.add(plato);
        const piezas = [];
        rec.ing.forEach((ing, i) => {
          const n = ['filete', 'pan', 'huevo'].includes(ing.forma) ? 1 + (ing.forma === 'huevo') : ing.forma === 'polvo' ? 10 : ing.forma === 'grano' ? 30 : ing.forma === 'liquido' ? 0 : 9;
          const ang = i / rec.ing.length * Math.PI * 2;
          // los granos (arroz, cuscús, quinoa, lentejas...) forman un montoncito
          if (ing.forma === 'grano' || ing.forma === 'liquido') { const mo = new THREE.Mesh(new THREE.SphereGeometry(ing.forma === 'grano' ? .05 : .035, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), this.m(ing.col, { roughness: ing.forma === 'grano' ? .85 : .2 })); mo.scale.y = ing.forma === 'grano' ? .45 : .12; const r0 = i === 0 ? 0 : .055; mo.userData = { x: Math.cos(ang) * r0, z: Math.sin(ang) * r0, d: i * .7, monte: 1 }; G.add(mo); piezas.push(mo); }
          for (let k = 0; k < n; k++) {
            const p = this.pieza(ing);
            const r = i === 0 ? rnd(0, .025) : rnd(.03, .08);
            const rr = ing.forma === 'grano' ? (i === 0 ? rnd(0, .035) : .055 + rnd(-.03, .03)) : r;
            p.userData = { x: Math.cos(ang) * rr + rnd(-.015, .015) * (ing.forma === 'grano' ? 0 : 1), z: Math.sin(ang) * rr + rnd(-.015, .015) * (ing.forma === 'grano' ? 0 : 1), d: i * .7 + k * .05, sobre: ing.forma === 'grano' };
            p.rotation.y = rnd(0, 6); G.add(p); piezas.push(p);
          }
        });
        const T = rec.ing.length * .7 + 3;
        this.mano = (t) => { const tt = t % T, i = Math.min(rec.ing.length - 1, Math.floor(tt / .7)), ang = i / rec.ing.length * Math.PI * 2; return { R: this.w(Math.cos(ang) * .06, .12 + Math.abs(Math.sin(tt * Math.PI / .7)) * .05, Math.sin(ang) * .06), L: this.w(-.18, .05, -.05), lean: 16, look: this.w(0, .02, 0), cR: .6, cL: .3 }; };
        this.anim = (t) => {
          const tt = t % T;
          piezas.forEach((p) => { const k = Math.min(1, Math.max(0, (tt - p.userData.d) / .4)), e = 1 - Math.pow(1 - k, 3); p.visible = k > 0; if (p.userData.monte) { p.position.set(p.userData.x, rec.recipiente === 'bol' ? .025 : .012, p.userData.z); p.scale.x = p.scale.z = Math.max(.01, e); return; } p.position.set(p.userData.x, (rec.recipiente === 'bol' ? .03 : .015) + (1 - e) * .12 + (p.userData.sobre ? .018 : 0), p.userData.z); });
        };
        this.toma = { p: V(.04, .34, .42), o: V(0, .02, 0) };
      }
    }
  }

  dispose() {
    cancelAnimationFrame(this._raf); this._ro.disconnect(); this.controls.dispose();
    this.scene.traverse((o) => { o.geometry?.dispose?.(); if (o.material) [].concat(o.material).forEach((m) => m.dispose()); });
    this.renderer.dispose(); this.renderer.domElement.remove();
  }
}
