// FORJA · Visor 3D profesional de ejercicios.
// Un esqueleto guía invisible calcula la postura de cada ejercicio y un modelo humano riggeado (Xbot, three.js / Mixamo)
// la reproduce hueso a hueso. Los músculos trabajados se colorean sobre la piel del modelo.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { GLTFLoader } from 'three/addons/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';
import { crearAtleta } from './atleta.js';

const D = THREE.MathUtils.degToRad;

// ───────────────────── Patrones de movimiento ─────────────────────
// Ángulos en grados. sh*F = flexión de hombro, sh*A = abducción, el = codo, hip*F/A = cadera, kn = rodilla
// lean = inclinación del torso, twist = giro, rx = cabeceo de todo el cuerpo, y/z = posición raíz
// ground: apoya los pies en el suelo · lockHands: [x,y,z] fija las manos en ese punto
const S = (o) => o; // azúcar sintáctico
const P = {
  sentadilla: { ground: true, props: ['barra:espalda'], a: S({ shA: 70, shF: -15, el: 120 }), b: S({ shA: 70, shF: -15, el: 120, hipF: 100, kn: 118, lean: 42, hipA: 12 }) },
  pesomuerto: { ground: true, props: ['barra:manos'], a: S({ lean: 55, shF: 55, hipF: 72, kn: 78, hipA: 6 }), b: S({ hipA: 6 }), dur: 2.6 },
  rumano: { ground: true, props: ['barra:manos'], a: S({ hipA: 6 }), b: S({ lean: 75, shF: 75, hipF: 8, kn: 20, hipA: 6 }), dur: 3 },
  banca: { rx: -90, y: 0.62, props: ['barra:manos', 'banco:plano'], a: S({ shF: 88, shA: 12, hipF: -30, kn: 75 }), b: S({ shF: 25, shA: 55, el: 100, hipF: -30, kn: 75 }) },
  banca_inclinada: { rx: -55, y: 0.78, props: ['barra:manos', 'banco:inclinado'], a: S({ shF: 122, shA: 12, hipF: 30, kn: 85 }), b: S({ shF: 55, shA: 50, el: 100, hipF: 30, kn: 85 }) },
  press_militar: { ground: true, props: ['barra:manos'], a: S({ shF: 40, shA: 40, el: 140 }), b: S({ shF: 172, shA: 12 }) },
  remo: { ground: true, props: ['barra:manos'], a: S({ lean: 60, shF: 60, hipF: 22, kn: 28 }), b: S({ lean: 60, shF: -5, shA: 12, el: 95, hipF: 22, kn: 28 }) },
  remo_sentado: { rx: 0, y: 0.18, props: ['polea:frente-bajo', 'cuerpo:suelo'], a: S({ lean: 20, shF: 70, hipF: 85, kn: 18 }), b: S({ lean: -8, shF: -12, el: 100, hipF: 85, kn: 18 }) },
  dominada: { lockHands: [0, 2.42, 0], props: ['barra_fija'], a: S({ shF: 172, shA: 22, kn: 35, hipF: 10 }), b: S({ shF: 25, shA: 62, el: 135, kn: 35, hipF: 15, lean: -10 }) },
  jalon: { y: 0.55, props: ['polea:alta', 'asiento'], a: S({ shF: 168, shA: 25, hipF: 90, kn: 90 }), b: S({ shF: 20, shA: 60, el: 130, hipF: 90, kn: 90, lean: -12 }) },
  curl: { ground: true, props: ['peso:manos'], a: S({ shF: 5, el: 5 }), b: S({ shF: 12, el: 140 }), dur: 2.2 },
  extension_triceps: { ground: true, props: ['polea:alta-cerca'], a: S({ lean: 12, shF: 18, el: 110 }), b: S({ lean: 12, shF: 2, el: 2 }) },
  press_frances: { rx: -90, y: 0.62, props: ['barra:manos', 'banco:plano'], a: S({ shF: 100, shA: 6, hipF: -30, kn: 75 }), b: S({ shF: 110, shA: 6, el: 120, hipF: -30, kn: 75 }) },
  elevacion_lateral: { ground: true, props: ['mancuernas'], a: S({ shA: 8, el: 12, lean: 6 }), b: S({ shA: 85, el: 15, lean: 6 }) },
  pajaros: { ground: true, props: ['mancuernas'], a: S({ lean: 75, shF: 75, hipF: 20, kn: 25, el: 15 }), b: S({ lean: 75, shF: 75, shA: 80, el: 15, hipF: 20, kn: 25 }) },
  face_pull: { ground: true, props: ['polea:frente-alto'], a: S({ shF: 85, el: 5 }), b: S({ shF: 85, shA: 70, el: 125 }) },
  aperturas: { rx: -90, y: 0.62, props: ['mancuernas', 'banco:plano'], a: S({ shF: 90, shA: 8, el: 15, hipF: -30, kn: 75 }), b: S({ shF: 90, shA: 82, el: 22, hipF: -30, kn: 75 }) },
  flexion: { props: [], a: S({ rx: 70, shF: 78, shA: 6 }), b: S({ rx: 79, shF: 22, shA: 40, el: 95 }) },
  fondos: { lockHands: [0, 1.25, 0], props: ['paralelas'], a: S({ shF: 0, shA: 12, kn: 70, hipF: 20, lean: 8 }), b: S({ shF: -55, shA: 15, el: 100, kn: 70, hipF: 30, lean: 28 }) },
  plancha: { props: [], a: S({ rx: 77, shF: 88, el: 92 }), b: S({ rx: 76, shF: 90, el: 92, lean: -2 }), dur: 3.2 },
  crunch: { rx: -90, y: 0.12, props: [], a: S({ shF: 150, shA: 40, el: 140, hipF: 55, kn: 105 }), b: S({ lean: 38, shF: 150, shA: 40, el: 140, hipF: 55, kn: 105 }) },
  elevacion_piernas: { lockHands: [0, 2.42, 0], props: ['barra_fija'], a: S({ shF: 172, shA: 22 }), b: S({ shF: 172, shA: 22, hipF: 100, kn: 15 }) },
  prensa: { rx: -50, y: 0.55, props: ['plataforma', 'asiento:reclinado'], a: S({ hipF: 125, kn: 115, shA: 30 }), b: S({ hipF: 70, kn: 8, shA: 30 }) },
  extension_cuadriceps: { y: 0.62, props: ['asiento', 'rodillo:tobillos'], a: S({ hipF: 90, kn: 90, shA: 25 }), b: S({ hipF: 90, kn: 5, shA: 25 }) },
  curl_femoral: { rx: 90, y: 0.72, props: ['banco:plano-prono', 'rodillo:tobillos'], a: S({ shF: 150, el: 70 }), b: S({ shF: 150, el: 70, kn: 115 }) },
  zancada: { ground: true, props: ['mancuernas'], a: S({ hipF: 5, hipF_r: -5 }), b: S({ hipF: 80, kn: 90, hipF_r: -22, kn_r: 100, lean: 8 }) },
  hip_thrust: { ground: true, props: ['barra:cadera', 'banco:respaldo'], a: S({ rx: -55, hipF: 70, kn: 100, shA: 50 }), b: S({ rx: -88, hipF: 4, kn: 90, shA: 50 }) },
  patada: { ground: true, props: ['polea:baja-tras'], a: S({ lean: 30, shF: 40, hipF_r: 10 }), b: S({ lean: 30, shF: 40, hipF_r: -45, kn_r: 15 }) },
  aductores: { y: 0.62, props: ['asiento'], a: S({ hipF: 90, kn: 90, hipA: 40, shA: 25 }), b: S({ hipF: 90, kn: 90, hipA: 6, shA: 25 }) },
  gemelos: { ground: true, props: ['mancuernas'], a: S({ ank: 0 }), b: S({ ank: 30 }), dur: 1.8, toes: true },
  encogimientos: { ground: true, props: ['mancuernas'], a: S({ sy: 0 }), b: S({ sy: 0.07 }), dur: 1.6 },
  hiperextension: { rx: 45, y: 0.74, props: ['banco:romano'], a: S({ lean: 60, shF: 30, shA: 70, el: 130 }), b: S({ lean: 0, shF: 30, shA: 70, el: 130 }) },
  swing: { ground: true, props: ['kettlebell'], a: S({ lean: 60, shF: 50, hipF: 55, kn: 30, hipA: 12 }), b: S({ shF: 90, hipA: 12 }), dur: 1.4 },
  correr: { ground: true, props: ['cinta'], a: S({ hipF: 55, kn: 80, hipF_r: -20, kn_r: 35, shF_l: -35, shF_r: 45, el: 85, lean: 8 }), b: S({ hipF: -20, kn: 35, hipF_r: 55, kn_r: 80, shF_l: 45, shF_r: -35, el: 85, lean: 8 }), dur: .9 },
  bici: { y: 0.86, props: ['bici'], a: S({ lean: 28, shF: 70, el: 25, hipF: 95, kn: 110, hipF_r: 45, kn_r: 50 }), b: S({ lean: 28, shF: 70, el: 25, hipF: 45, kn: 50, hipF_r: 95, kn_r: 110 }), dur: 1.0 },
  jacks: { ground: true, props: [], a: S({ shA: 10, hipA: 3 }), b: S({ shA: 165, hipA: 18, lift: 1 }), dur: 1.0 },
  russian_twist: { y: 0.16, props: ['peso:centro'], a: S({ lean: -38, twist: 40, shF: 42, shA: 18, el: 95, hipF: 72, kn: 85 }), b: S({ lean: -38, twist: -40, shF: 42, shA: 18, el: 95, hipF: 72, kn: 85 }), dur: 1.8 },
};

// Qué malla se ilumina por cada músculo
const MUSC_PARTES = {
  pecho: ['pecs'], hombro: ['deltL', 'deltR'], biceps: ['brazoL', 'brazoR'], triceps: ['brazoL', 'brazoR'], antebrazo: ['antL', 'antR'],
  abdomen: ['abs'], oblicuos: ['abs'], trapecio: ['traps'], dorsal: ['lats'], lumbar: ['lumbar'], gluteo: ['gluteos'],
  cuadriceps: ['musloL', 'musloR'], isquios: ['musloL', 'musloR'], aductores: ['musloL', 'musloR'], gemelo: ['pantL', 'pantR'],
};
const HI = 0xff5a1f, HI2 = 0xffb547, PIEL = 0xc3c9d1, NEUTRO = 0x3a3f47;
// Colores de rango (mismos que la figura de rangos de cuerpo.js)
const RANGO_COL = [0xb8743c, 0x7b828c, 0xa9c9c7, 0xe9c12e, 0xe0394e, 0x8fc9f7, 0x30c26a, 0x8f6cf2, 0x2a5fe0];

// ───────────── Motor de movimiento ─────────────
// Tempo real: la fase excéntrica (bajar, estirar) es más lenta que la concéntrica (subir, contraer).
// En estos patrones el paso a→b es la excéntrica; en los cíclicos el movimiento es continuo.
const ECC = new Set(['sentadilla', 'rumano', 'banca', 'banca_inclinada', 'aperturas', 'press_frances', 'flexion', 'fondos', 'zancada']);
const CICL = new Set(['correr', 'bici', 'jacks', 'russian_twist', 'swing', 'plancha']);
// Pies que no se despegan del suelo (IK de piernas) y manos que agarran algo (dedos cerrados)
const PIES_FIJOS = new Set(['sentadilla', 'pesomuerto', 'rumano', 'press_militar', 'remo', 'curl', 'extension_triceps', 'elevacion_lateral', 'pajaros', 'face_pull', 'zancada', 'hip_thrust', 'encogimientos', 'swing', 'flexion', 'plancha']);
// Apoyos medidos con la malla: qué zona descansa sobre el banco, el asiento o el suelo (z), pies plantados en el suelo
// (pies), asiento colocado bajo los glúteos reales (asiento) y holgura opcional (pies colgando sobre el suelo)
const APOYO = {
  banca: { z: ['esp'], pies: 1 }, press_frances: { z: ['esp'], pies: 1 }, aperturas: { z: ['esp'], pies: 1 },
  banca_inclinada: { z: ['esp', 'cad'], pies: 1 }, curl_femoral: { z: ['cad', 'esp'] },
  crunch: { z: ['esp', 'cad'], pies: 1 }, russian_twist: { z: ['cad'] }, remo_sentado: { z: ['cad'] },
  jalon: { z: ['pie'], asiento: 1 }, aductores: { z: ['pie'], asiento: 1 }, extension_cuadriceps: { z: ['pie'], holgura: .06, asiento: 1 },
  prensa: { asiento: 1 }, hip_thrust: { respaldo: 1 },
};
const REPS_SERIE = 8, DESCANSO = 2.6;
// Rigidez de cada grupo de articulaciones: lo proximal guía y lo distal le sigue con un pequeño retraso
const RIGIDEZ = { rx: 13, y: 13, z: 13, lean: 12, twist: 12, hipF: 15, hipF_r: 15, kn: 15, kn_r: 15, hipA: 15, ank: 17, shF: 11, shF_l: 11, shF_r: 11, shA: 11, el: 9, sy: 10 };
const minJerk = (x) => x * x * x * (10 + x * (-15 + 6 * x)); // perfil de velocidad de un movimiento humano
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion();

export class ExerciseViewer {
  constructor(container, ej) {
    this.container = container;
    this.ej = ej;
    this.pat = P[ej.pat] || P.curl;
    this.ej.pri = ej.pri || [];
    this.ej.sec = ej.sec || [];
    this.speed = 1;
    this.playing = true;
    this.t = 0;
    this.pat = { ...this.pat, nombre: ej.pat };
    const d = CICL.has(ej.pat) ? (this.pat.dur || 2.4) : (this.pat.dur || 2.6) * 1.3;
    this.tempo = CICL.has(ej.pat) ? { ab: d / 2, hb: 0, ba: d / 2, ha: 0, cicl: true }
      : ECC.has(ej.pat) ? { ab: d * .52, hb: d * .08, ba: d * .32, ha: d * .08, ecc: 'ab' }
      : { ab: d * .32, hb: d * .1, ba: d * .5, ha: d * .08, ecc: 'ba' };
    this.ps = {}; // estado de los muelles de cada articulación
    this.init();
  }

  init() {
    const w = this.container.clientWidth || 600, h = this.container.clientHeight || 400;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.appendChild(renderer.domElement);
    this.renderer = renderer;

    const scene = new THREE.Scene();
    this.scene = scene;
    const cam = new THREE.PerspectiveCamera(38, w / h, 0.1, 50);
    cam.position.set(2.6, 1.7, 3.2);
    this.camera = cam;
    const controls = new OrbitControls(cam, renderer.domElement);
    controls.target.set(0, 0.9, 0);
    controls.enableDamping = true;
    controls.minDistance = 1.5; controls.maxDistance = 8;
    controls.maxPolarAngle = Math.PI * 0.53;
    controls.autoRotate = false; controls.autoRotateSpeed = 1.2;
    this.controls = controls;

    scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x20242c, 1.1));
    const sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(3, 6, 4); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .025;
    Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 });
    scene.add(sun);
    const rim = new THREE.DirectionalLight(0xff8a3d, 1.2); rim.position.set(-4, 3, -3); scene.add(rim);

    this.buildGym(scene);

    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
    this.buildBody();
    this.buildProps();
    this.highlight();
    this.ready = this.loadPro(this.ej.model || 'assets/3d/Xbot.glb').catch((e) => console.warn('Modelo 3D no disponible', e)).then(() => { if (this._disposed) return; if (this.xbot && !this.mixer) this.anclar(); this.frame(); });
    if (this.props.respaldo) {
      this.pose(this.pat.b);
      const v = new THREE.Vector3(); this.torsoBarMount.getWorldPosition(v);
      this.props.respaldo.position.set(0, Math.max(.2, v.y - .32), v.z + .05);
    }

    this._resize = () => {
      const W = this.container.clientWidth, H = this.container.clientHeight;
      if (!W || !H) return;
      cam.aspect = W / H; cam.updateProjectionMatrix(); renderer.setSize(W, H);
    };
    this._ro = new ResizeObserver(this._resize); this._ro.observe(this.container);

    this.clock = new THREE.Clock();
    const loop = () => {
      this._raf = requestAnimationFrame(loop);
      const dt = Math.min(this.clock.getDelta(), 0.05);
      if (this.playing) this.t += dt * this.speed;
      this.update(this.playing ? dt * this.speed : 0);
      controls.update();
      renderer.render(scene, cam);
    };
    loop();
  }

  mat(color) { return new THREE.MeshStandardMaterial({ color, roughness: .55, metalness: .05 }); }

  buildBody() {
    const skin = 0x8d96a3, dark = 0x3b414c;
    this.parts = {};
    const cap = (r, len, color, name) => {
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 14), this.mat(color));
      m.castShadow = true; if (name) this.parts[name] = m; return m;
    };
    const root = new THREE.Group(); this.root = root; this.scene.add(root);

    const pelvis = new THREE.Mesh(new THREE.SphereGeometry(.15, 20, 14), this.mat(dark));
    pelvis.scale.set(1.15, .7, .8); pelvis.castShadow = true; root.add(pelvis);
    const glutes = new THREE.Group(); this.parts.gluteos = glutes;
    for (const s of [-1, 1]) { const g = new THREE.Mesh(new THREE.SphereGeometry(.085, 16, 12), this.mat(skin)); g.position.set(s * .07, -.02, -.08); g.castShadow = true; glutes.add(g); }
    root.add(glutes);

    const torso = new THREE.Group(); torso.position.y = .06; root.add(torso); this.torso = torso;
    const abs = cap(.12, .14, skin, 'abs'); abs.scale.set(1.15, 1, .8); abs.position.y = .1; torso.add(abs);
    const lumbar = new THREE.Mesh(new THREE.BoxGeometry(.18, .16, .04), this.mat(skin)); lumbar.position.set(0, .1, -.09); torso.add(lumbar); this.parts.lumbar = lumbar;
    const chest = cap(.15, .14, dark); chest.scale.set(1.3, 1, .78); chest.position.y = .25; torso.add(chest);
    const pecs = new THREE.Group(); this.parts.pecs = pecs;
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.SphereGeometry(.09, 16, 12), this.mat(skin)); p.scale.set(1.05, .75, .5); p.position.set(s * .075, .29, .08); pecs.add(p); }
    torso.add(pecs);
    const lats = new THREE.Group(); this.parts.lats = lats;
    for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.SphereGeometry(.1, 16, 12), this.mat(skin)); l.scale.set(.7, 1.4, .45); l.position.set(s * .11, .24, -.075); lats.add(l); }
    torso.add(lats);
    const traps = new THREE.Mesh(new THREE.SphereGeometry(.1, 16, 12), this.mat(skin)); traps.scale.set(1.5, .55, .7); traps.position.set(0, .37, -.03); torso.add(traps); this.parts.traps = traps;
    const neck = cap(.05, .06, dark); neck.position.y = .43; torso.add(neck);
    const head = new THREE.Mesh(new THREE.SphereGeometry(.11, 24, 18), this.mat(dark)); head.scale.set(.9, 1.1, 1); head.position.y = .56; head.castShadow = true; torso.add(head);
    const visor = new THREE.Mesh(new THREE.SphereGeometry(.112, 20, 10, -0.9, 1.8, 1.2, .5), new THREE.MeshStandardMaterial({ color: 0xff6a1a, emissive: 0xff6a1a, emissiveIntensity: .6 }));
    visor.position.copy(head.position); visor.scale.copy(head.scale); torso.add(visor);
    this.torsoBarMount = new THREE.Object3D(); this.torsoBarMount.position.set(0, .41, -.1); torso.add(this.torsoBarMount);

    this.sh = {}; this.el = {}; this.hand = {}; this.hip = {}; this.kn = {}; this.ank = {}; this.toe = {};
    for (const [side, s] of [['L', 1], ['R', -1]]) {
      const sh = new THREE.Group(); sh.position.set(s * .15, .34, 0); torso.add(sh); this.sh[side] = sh;
      const delt = new THREE.Mesh(new THREE.SphereGeometry(.068, 16, 12), this.mat(skin)); delt.castShadow = true; sh.add(delt); this.parts['delt' + side] = delt;
      const up = cap(.05, .18, skin, 'brazo' + side); up.position.y = -.14; sh.add(up);
      const el = new THREE.Group(); el.position.y = -.28; sh.add(el); this.el[side] = el;
      const fa = cap(.042, .2, skin, 'ant' + side); fa.position.y = -.13; el.add(fa);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(.045, 12, 10), this.mat(dark)); hand.position.y = -.28; el.add(hand); this.hand[side] = hand;

      const hip = new THREE.Group(); hip.position.set(s * .08, -.07, 0); root.add(hip); this.hip[side] = hip;
      const th = cap(.075, .3, skin, 'muslo' + side); th.position.y = -.22; hip.add(th);
      const kn = new THREE.Group(); kn.position.y = -.44; hip.add(kn); this.kn[side] = kn;
      const shin = cap(.055, .3, skin, 'pant' + side); shin.position.y = -.21; kn.add(shin);
      const ank = new THREE.Group(); ank.position.y = -.45; kn.add(ank); this.ank[side] = ank;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(.09, .06, .24), this.mat(0xff6a1a)); foot.position.set(0, -.03, .06); foot.castShadow = true; ank.add(foot);
      const heel = new THREE.Object3D(); heel.position.set(0, -.06, -.05); ank.add(heel);
      const toe = new THREE.Object3D(); toe.position.set(0, -.06, .17); ank.add(toe); this.toe[side] = { heel, toe };
    }
  }

  buildProps() {
    this.props = {};
    const metal = new THREE.MeshStandardMaterial({ color: 0xc8ccd2, metalness: .9, roughness: .3 });
    const plateMat = new THREE.MeshStandardMaterial({ color: 0x1d1f24, roughness: .6 });
    const red = new THREE.MeshStandardMaterial({ color: 0xd8394b, roughness: .5 });
    const pad = new THREE.MeshStandardMaterial({ color: 0x2a2f38, roughness: .8 });
    const frame = new THREE.MeshStandardMaterial({ color: 0x55606e, metalness: .6, roughness: .4 });
    const addShadow = (o) => { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };

    const barbell = () => {
      const g = new THREE.Group();
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, 1.9, 10), metal); bar.rotation.z = Math.PI / 2; g.add(bar);
      for (const s of [-1, 1]) {
        const p1 = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .05, 28), red); p1.rotation.z = Math.PI / 2; p1.position.x = s * .7; g.add(p1);
        const p2 = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, .04, 24), plateMat); p2.rotation.z = Math.PI / 2; p2.position.x = s * .75; g.add(p2);
        const col = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .05, 12), metal); col.rotation.z = Math.PI / 2; col.position.x = s * .79; g.add(col);
      }
      return addShadow(g);
    };
    const dumbbell = () => {
      const g = new THREE.Group();
      const h = new THREE.Mesh(new THREE.CylinderGeometry(.016, .016, .22, 8), metal); h.rotation.z = Math.PI / 2; g.add(h);
      for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.065, .065, .06, 6), plateMat); p.rotation.z = Math.PI / 2; p.position.x = s * .1; g.add(p); }
      return addShadow(g);
    };

    const eq = this.ej.equip;
    const lista = this.pat.props.flatMap((sp) => {
      if (eq === 'db' && /^barra:(manos|espalda)/.test(sp)) return ['mancuernas'];
      if (eq === 'bw' && /^(barra:|mancuernas|kettlebell|peso:)/.test(sp)) return [];
      if (eq === 'bar' && sp === 'mancuernas' && /curl|banca|press_militar/.test(this.ej.pat)) return ['barra:manos'];
      return [sp];
    });
    for (const spec of lista) {
      const [tipo, modo] = spec.split(':');
      if (tipo === 'barra') { const b = barbell(); this.scene.add(b); this.props.barra = { obj: b, modo }; }
      if (tipo === 'mancuernas' || tipo === 'peso') {
        if (modo === 'centro') { const d = dumbbell(); this.scene.add(d); this.props.centro = d; }
        else { this.props.db = {}; for (const side of ['L', 'R']) { const d = dumbbell(); this.scene.add(d); this.props.db[side] = d; } }
      }
      if (tipo === 'kettlebell') {
        const g = new THREE.Group();
        const body = new THREE.Mesh(new THREE.SphereGeometry(.11, 20, 16), plateMat); body.position.y = -.14; g.add(body);
        const handle = new THREE.Mesh(new THREE.TorusGeometry(.06, .013, 8, 20, Math.PI), metal); handle.position.y = -.04; g.add(handle);
        this.scene.add(addShadow(g)); this.props.kb = g;
      }
      if (tipo === 'banco') {
        const g = new THREE.Group();
        if (modo === 'plano' || modo === 'plano-prono') {
          const zc = modo === 'plano' ? -.4 : .2;
          const top = new THREE.Mesh(new THREE.BoxGeometry(.3, .08, 1.2), pad); top.position.set(0, .44, zc); top.userData.apoyo = 1; g.add(top);
          for (const z of [zc - .45, zc + .45]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(.06, .42, .06), frame); leg.position.set(0, .2, z); g.add(leg); }
          if (modo === 'plano') { const rack = new THREE.Group(); for (const s of [-1, 1]) { const up = new THREE.Mesh(new THREE.BoxGeometry(.05, 1.1, .05), frame); up.position.set(s * .55, .55, -.55); rack.add(up); } g.add(rack); }
        } else if (modo === 'inclinado') {
          const seat = new THREE.Mesh(new THREE.BoxGeometry(.3, .08, .4), pad); seat.position.set(0, .62, .08); seat.userData.apoyo = 1; g.add(seat);
          const back = new THREE.Mesh(new THREE.BoxGeometry(.3, .08, .95), pad); back.position.set(0, .86, -.36); back.rotation.x = D(35); back.userData.apoyo = 1; g.add(back);
          const leg = new THREE.Mesh(new THREE.BoxGeometry(.06, .42, .06), frame); leg.position.set(0, .2, .1); g.add(leg);
        } else if (modo === 'respaldo') {
          const top = new THREE.Mesh(new THREE.BoxGeometry(1.0, .4, .3), pad); g.add(top); this.props.respaldo = top;
        } else if (modo === 'romano') {
          const p = new THREE.Mesh(new THREE.BoxGeometry(.4, .1, .3), pad); p.position.set(0, .62, .14); p.rotation.x = D(45); p.userData.apoyo = 1; g.add(p);
          const f = new THREE.Mesh(new THREE.BoxGeometry(.06, .6, .06), frame); f.position.set(0, .3, .2); g.add(f);
          const r = new THREE.Mesh(new THREE.BoxGeometry(.06, .06, .9), frame); r.position.set(0, .04, -.2); g.add(r);
        }
        this.scene.add(addShadow(g));
      }
      if (tipo === 'barra_fija' || tipo === 'paralelas') {
        const g = new THREE.Group();
        if (tipo === 'barra_fija') {
          const bar = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 1.6, 10), metal); bar.rotation.z = Math.PI / 2; bar.position.set(0, 2.45, 0); g.add(bar);
          for (const s of [-1, 1]) { const up = new THREE.Mesh(new THREE.BoxGeometry(.07, 2.6, .07), frame); up.position.set(s * .8, 1.3, 0); g.add(up); }
        } else {
          for (const s of [-1, 1]) {
            const bar = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 1.0, 10), metal); bar.rotation.x = Math.PI / 2; bar.position.set(s * .27, 1.2, 0); g.add(bar);
            for (const z of [-.45, .45]) { const up = new THREE.Mesh(new THREE.BoxGeometry(.05, 1.2, .05), frame); up.position.set(s * .27, .6, z); g.add(up); }
          }
        }
        this.scene.add(addShadow(g));
      }
      if (tipo === 'polea') {
        const anchors = { 'alta': [0, 2.3, -.1], 'alta-cerca': [0, 2.2, .45], 'frente-bajo': [0, .35, 1.6], 'frente-alto': [0, 1.6, 1.4], 'baja-tras': [0, .1, -1.1] };
        const a = new THREE.Vector3(...anchors[modo]);
        const g = new THREE.Group();
        const col = new THREE.Mesh(new THREE.BoxGeometry(.18, 2.4, .18), frame);
        col.position.set(a.x, 1.2, a.z + Math.sign(a.z || -1) * .12); g.add(col);
        const pul = new THREE.Mesh(new THREE.TorusGeometry(.05, .015, 8, 16), metal); pul.position.copy(a); g.add(pul);
        this.scene.add(addShadow(g));
        const geo = new THREE.BufferGeometry().setFromPoints([a, a.clone()]);
        const cable = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0x111111 }));
        this.scene.add(cable);
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, modo.startsWith('alta') && this.ej.pat === 'jalon' ? 1.0 : .3, 8), metal);
        handle.rotation.z = Math.PI / 2; this.scene.add(handle);
        this.props.polea = { anchor: a, cable, handle, pie: modo === 'baja-tras' };
      }
      if (tipo === 'asiento') {
        const g = new THREE.Group();
        const seat = new THREE.Mesh(new THREE.BoxGeometry(.45, .1, .45), pad); g.add(seat);
        const leg = new THREE.Mesh(new THREE.BoxGeometry(.08, .5, .08), frame); leg.position.y = -.3; g.add(leg);
        let back = null; if (modo === 'reclinado') { back = new THREE.Mesh(new THREE.BoxGeometry(.45, .1, .9), pad); back.position.set(0, .3, -.45); back.rotation.x = D(-50) + Math.PI / 2 - D(40); g.add(back); }
        this.scene.add(addShadow(g)); this.props.asiento = { obj: g, modo, back };
      }
      if (tipo === 'rodillo') {
        const r = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .4, 14), pad); r.rotation.z = Math.PI / 2; this.scene.add(addShadow(r)); this.props.rodillo = r;
      }
      if (tipo === 'plataforma') {
        const p = new THREE.Mesh(new THREE.BoxGeometry(.7, .7, .06), frame); this.scene.add(addShadow(p)); this.props.plataforma = p;
      }
      if (tipo === 'cuerpo') { /* sentado en el suelo */ }
      if (tipo === 'cinta') {
        // Cinta de correr: base, banda con listones, barandillas y consola
        const g = new THREE.Group(), belt = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: .95 });
        const base = new THREE.Mesh(new THREE.BoxGeometry(.8, .12, 2.0), frame); base.position.set(0, .07, 0); g.add(base);
        const band = new THREE.Mesh(new THREE.BoxGeometry(.56, .02, 1.9), belt); band.position.set(0, .14, 0); g.add(band);
        for (const s of [-1, 1]) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(.1, .035, 1.95), pad); rail.position.set(s * .33, .145, 0); g.add(rail);
          const up = new THREE.Mesh(new THREE.BoxGeometry(.05, 1.15, .05), frame); up.position.set(s * .36, .7, .88); up.rotation.x = -.12; g.add(up);
          const hand = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .5, 10), metal); hand.rotation.x = Math.PI / 2; hand.position.set(s * .36, 1.12, .7); g.add(hand);
        }
        const con = new THREE.Mesh(new THREE.BoxGeometry(.72, .3, .08), pad); con.position.set(0, 1.3, .95); con.rotation.x = -.5; g.add(con);
        const scr = new THREE.Mesh(new THREE.PlaneGeometry(.4, .16), new THREE.MeshStandardMaterial({ color: 0x0b1a24, emissive: 0x4fd1ff, emissiveIntensity: .35 }));
        scr.position.set(0, 1.315, .905); scr.rotation.x = -.5 + Math.PI; scr.rotation.y = Math.PI; g.add(scr);
        // listones de la banda que se desplazan al correr
        const lis = new THREE.Group();
        for (let i = 0; i < 14; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(.54, .004, .03), new THREE.MeshStandardMaterial({ color: 0x23272e })); l.position.set(0, .152, -.9 + i * .135); lis.add(l); }
        g.add(lis); this.props.cinta = lis;
        this.scene.add(addShadow(g));
      }
      if (tipo === 'bici') {
        const g = new THREE.Group();
        const base = new THREE.Mesh(new THREE.BoxGeometry(.2, .06, 1.0), frame); base.position.set(0, .03, .1); g.add(base);
        const post = new THREE.Mesh(new THREE.BoxGeometry(.07, .7, .07), frame); post.position.set(0, .4, -.05); post.rotation.x = -.25; g.add(post);
        const saddle = new THREE.Mesh(new THREE.BoxGeometry(.18, .05, .26), pad); saddle.position.set(0, .78, -.12); g.add(saddle);
        const fr = new THREE.Mesh(new THREE.BoxGeometry(.07, .95, .07), frame); fr.position.set(0, .5, .48); fr.rotation.x = .3; g.add(fr);
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .45, 10), metal); bar.rotation.z = Math.PI / 2; bar.position.set(0, 1.0, .58); g.add(bar);
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .06, 28), red); wheel.rotation.z = Math.PI / 2; wheel.position.set(0, .3, .45); g.add(wheel);
        this.scene.add(addShadow(g));
      }
    }
  }

  highlight() {
    const color = (names, c, e) => names.forEach(n => {
      const o = this.parts[n]; if (!o) return;
      o.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.set(c); m.material.emissive = new THREE.Color(c); m.material.emissiveIntensity = e; } });
    });
    for (const m of this.ej.sec) color(MUSC_PARTES[m] || [], HI2, .12);
    for (const m of this.ej.pri) color(MUSC_PARTES[m] || [], HI, .35);
  }

  // ───────── Modelo profesional (Xbot) ─────────
  async loadPro(url) {
    const g = await new GLTFLoader().loadAsync(url);
    if (this._disposed) return;
    const model = g.scene;
    this.scene.add(model);
    model.updateMatrixWorld(true);
    const B = {};
    model.traverse((o) => { if (o.isBone) B[o.name.replace('mixamorig', '')] = o; });
    this.B = B;
    this.rest = new Map();
    for (const n in B) { const q = new THREE.Quaternion(); B[n].getWorldQuaternion(q); this.rest.set(n, { local: B[n].quaternion.clone(), world: q }); }
    // Cuerpo de atleta esculpido músculo a músculo (mismo mapa de zonas que la figura de rangos).
    // Si no carga, se usa la piel del Xbot pintada por zonas aproximadas.
    this.musc = [];
    let A = null;
    try { A = await crearAtleta(model); } catch (e) { console.warn('Atleta no disponible, uso Xbot', e); }
    if (this._disposed) return;
    if (A) {
      this.atleta = A;
      const geo = A.cuerpo.geometry, n = A.zona.length;
      geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      A.cuerpo.material = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .5, metalness: .05, clearcoat: .25, clearcoatRoughness: .55, sheen: .3, sheenRoughness: .8, sheenColor: new THREE.Color(0x8a96a8) });
      // Músculo que se hincha al contraerse: desplaza los vértices del músculo trabajado según su normal
      geo.setAttribute('aflex', new THREE.BufferAttribute(new Float32Array(n), 1));
      this.uFlex = { value: 0 };
      A.cuerpo.material.onBeforeCompile = (sh) => {
        sh.uniforms.uFlex = this.uFlex;
        sh.vertexShader = 'attribute float aflex;\nuniform float uFlex;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normal * aflex * uFlex;');
      };
      const piel = new THREE.MeshPhysicalMaterial({ color: 0x40474f, roughness: .55, metalness: .05, clearcoat: .2 });
      for (const m of A.manos) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.material = piel; }
      this.pintar();
    } else model.traverse((o) => {
      if (!o.isSkinnedMesh) return;
      o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
      if (/Joints/.test(o.name)) { o.material = new THREE.MeshStandardMaterial({ color: 0x23272e, metalness: .6, roughness: .35 }); return; }
      const geo = o.geometry, pos = geo.attributes.position, nor = geo.attributes.normal, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
      const bones = o.skeleton.bones.map((b) => b.name.replace('mixamorig', ''));
      const cols = new Float32Array(pos.count * 3), v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
      const pri = new Set(this.ej.pri), sec = new Set(this.ej.sec), iPri = [], iSec = [];
      const base = new THREE.Color(PIEL), c1 = new THREE.Color(HI), c2 = new THREE.Color(HI2);
      for (let i = 0; i < pos.count; i++) {
        let bi = 0, bw = -1;
        for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; bi = si.getComponent(i, k); } }
        v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
        const z = zonaXbot(bones[bi] || '', v, n);
        const c = pri.has(z) ? c1 : sec.has(z) ? c2 : base;
        cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
        if (pri.has(z)) iPri.push(i); else if (sec.has(z)) iSec.push(i);
      }
      geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      this.musc.push({ attr: geo.attributes.color, iPri, iSec, base: new THREE.Color(PIEL) });
      o.material = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .15, roughness: .45 });
    });
    // El esqueleto guía deja de verse
    this.root.traverse((o) => { if (o.isMesh) o.visible = false; });
    this.xbot = model;
    this.armature = model.getObjectByName('Armature') || model.children[0];
    // Carrera: captura de movimiento real (Mixamo) en lugar de la pose calculada
    const run = this.pat.nombre === 'correr' && g.animations.find((a) => a.name === 'run');
    if (run) {
      this.mixer = new THREE.AnimationMixer(model);
      this.mixer.clipAction(run).play();
      this.clipDur = run.duration;
    }
    // Dedos: 3 falanges × 5 dedos por mano. Cierran el puño al agarrar barra, mancuerna o polea.
    const pr = this.props, agarra = pr.barra || pr.db || pr.kb || pr.centro || (pr.polea && !pr.polea.pie) || /barra_fija|paralelas/.test(this.pat.props.join());
    this.cierre = this.pat.nombre === 'flexion' || this.pat.nombre === 'plancha' ? .08 : agarra ? 1 : .3;
    this.dedos = [];
    for (const [S, s] of [['Left', 1], ['Right', -1]]) for (const f of ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']) for (const k of [1, 2, 3]) {
      const b = B[S + 'Hand' + f + k]; if (!b) continue;
      const pulgar = f === 'Thumb';
      // eje de flexión en el espacio del mundo en pose T (palma hacia abajo); el pulgar se cierra hacia la palma
      const ax = pulgar ? new THREE.Vector3(.35 * s, .25, -.9 * s).normalize() : new THREE.Vector3(0, 0, -s);
      const W = this.rest.get(S + 'Hand' + f + k).world;
      const local = ax.clone().applyQuaternion(W.clone().invert()); // eje en el espacio local del hueso
      const max = pulgar ? [0, 38, 42, 30][k] : f === 'Index' ? [0, 72, 88, 62][k] : [0, 80, 92, 64][k];
      this.dedos.push({ b, local, max: D(max), rest: this.rest.get(S + 'Hand' + f + k).local });
    }
  }

  // Copia la postura del esqueleto guía al modelo (51 articulaciones) y corrige con IK
  setWorld(name, wq) {
    const b = this.B[name]; b.parent.getWorldQuaternion(_q2);
    b.quaternion.copy(_q2.invert().multiply(wq)); b.updateMatrixWorld(true);
  }
  rotWorld(name, axis, ang) {
    if (!ang) return;
    this.B[name].getWorldQuaternion(_q1);
    this.setWorld(name, new THREE.Quaternion().setFromAxisAngle(axis, ang).multiply(_q1));
  }
  // Gira un hueso para que el punto «from» (que cuelga de él) apunte hacia «to»
  aimAt(name, from, to) {
    const o = this.B[name].getWorldPosition(new THREE.Vector3());
    const a = from.clone().sub(o).normalize(), b = to.clone().sub(o).normalize();
    if (a.lengthSq() < 1e-8 || b.lengthSq() < 1e-8) return;
    this.B[name].getWorldQuaternion(_q1);
    this.setWorld(name, new THREE.Quaternion().setFromUnitVectors(a, b).multiply(_q1));
  }
  // IK analítica de dos huesos (hombro-codo-mano o cadera-rodilla-tobillo) con vector polar
  ik2(up, lo, end, t, pole) {
    const B = this.B, a = B[up].getWorldPosition(new THREE.Vector3()), b = B[lo].getWorldPosition(new THREE.Vector3()), c = end();
    const l1 = a.distanceTo(b), l2 = b.distanceTo(c);
    const at = t.clone().sub(a), d = THREE.MathUtils.clamp(at.length(), Math.abs(l1 - l2) + 1e-3, (l1 + l2) * .9995);
    const dir = at.normalize();
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const p = pole.clone().addScaledVector(dir, -pole.dot(dir));
    if (p.lengthSq() < 1e-8) p.set(0, 0, 1).addScaledVector(dir, -dir.z);
    p.normalize();
    const elbow = a.clone().addScaledVector(dir, x).addScaledVector(p, h);
    this.aimAt(up, b, elbow);
    this.aimAt(lo, end(), a.clone().addScaledVector(dir, d));
  }
  retarget(p = {}) {
    const B = this.B, rest = this.rest, g = (k, d = 0) => p[k] ?? d;
    const rootQ = new THREE.Quaternion(); this.root.getWorldQuaternion(rootQ);
    const torsoQ = this.torso.quaternion.clone();
    const I = new THREE.Quaternion();
    for (const n in B) B[n].quaternion.copy(rest.get(n).local);
    // tumbado o sentado: la cadera del modelo va donde la del guía (más la corrección medida con la malla)
    if (!this.pat.ground) { const w = this.root.getWorldPosition(new THREE.Vector3()); w.y += this.dy || 0; B.Hips.position.copy(B.Hips.parent.worldToLocal(w)); }
    this.setWorld('Hips', rootQ.clone().multiply(rest.get('Hips').world));
    // Columna repartida en tres vértebras (lumbar 30 %, dorsal baja 35 %, dorsal alta 35 %)
    for (const [n, k] of [['Spine', .3], ['Spine1', .65], ['Spine2', 1]]) this.setWorld(n, rootQ.clone().multiply(I.clone().slerp(torsoQ, k)).multiply(rest.get(n).world));
    const tq = rootQ.clone().multiply(torsoQ);
    const X = new THREE.Vector3(1, 0, 0).applyQuaternion(tq), Y = new THREE.Vector3(0, 1, 0).applyQuaternion(tq), Z = new THREE.Vector3(0, 0, 1).applyQuaternion(tq);
    // Respiración: el pecho se expande y las clavículas suben un poco
    const br = this.breath || 0;
    this.rotWorld('Spine2', X, -D(1.6) * br);
    for (const n of ['Neck', 'Head', 'LeftShoulder', 'RightShoulder']) this.setWorld(n, tq.clone().multiply(rest.get(n).world));
    // Cabeza: la mirada se mantiene al frente aunque el torso se incline
    const rx = g('rx', this.pat.rx || 0), lean = g('lean');
    const comp = Math.abs(rx) < 40 ? THREE.MathUtils.clamp(lean + rx, -25, 70) * .55 : rx > 40 ? -14 : 6;
    this.rotWorld('Neck', X, -D(comp * .4));
    this.rotWorld('Head', X, -D(comp * .6));
    this.rotWorld('Head', Y, D(1.6) * Math.sin(this.t * .55) * (this.descanso ? 3 : 1));
    // Cintura escapular: las clavículas acompañan al brazo (ritmo escapulohumeral), se encogen y se retraen al remar
    for (const [S, s] of [['Left', 1], ['Right', -1]]) {
      const sf = g('shF_' + (s > 0 ? 'l' : 'r'), g('shF')), sa = g('shA');
      const elev = THREE.MathUtils.clamp((Math.max(sf, sa) - 75) / 95, 0, 1) * 16 + g('sy') / .07 * 26 + br * 1.4;
      const retr = g('el') > 60 && sf < 25 && sa < 75 ? 11 : sf > 70 && sf < 120 && this.pat.rx < -40 ? -6 : 0;
      this.rotWorld(S + 'Shoulder', Z, s * D(elev));
      this.rotWorld(S + 'Shoulder', Y, s * D(retr));
    }
    // Extremidades: cada hueso apunta hacia la articulación del guía
    const aim = (bone, child, from, to) => {
      const a = new THREE.Vector3(), b = new THREE.Vector3(), f = new THREE.Vector3(), t = new THREE.Vector3();
      B[bone].getWorldPosition(a); B[child].getWorldPosition(b); from.getWorldPosition(f); to.getWorldPosition(t);
      const cur = b.sub(a).normalize(), want = t.sub(f).normalize();
      if (cur.lengthSq() < 1e-8 || want.lengthSq() < 1e-8) return;
      B[bone].getWorldQuaternion(_q1);
      this.setWorld(bone, new THREE.Quaternion().setFromUnitVectors(cur, want).multiply(_q1));
    };
    for (const [S, s] of [['Left', 'L'], ['Right', 'R']]) {
      aim(S + 'Arm', S + 'ForeArm', this.sh[s], this.el[s]);
      aim(S + 'ForeArm', S + 'Hand', this.el[s], this.hand[s]);
      aim(S + 'UpLeg', S + 'Leg', this.hip[s], this.kn[s]);
      aim(S + 'Leg', S + 'Foot', this.kn[s], this.ank[s]);
      aim(S + 'Foot', S + 'ToeBase', this.ank[s], this.toe[s].toe);
    }
    // Dedos: cierre progresivo, falange a falange
    if (this.dedos) for (const f of this.dedos) f.b.quaternion.copy(f.rest).multiply(_q1.setFromAxisAngle(f.local, f.max * this.cierre));
    const v = new THREE.Vector3();
    // Apoyo: pies en el suelo, puntas fijas o manos en la barra
    if (this.pat.ground) {
      let minY = Infinity;
      for (const S of ['Left', 'Right']) for (const n of (this.pat.toes ? ['ToeBase', 'Toe_End'] : ['Foot', 'ToeBase', 'Toe_End'])) { B[S + n].getWorldPosition(v); minY = Math.min(minY, v.y - (n === 'Foot' ? .075 : .02)); }
      this.shift(new THREE.Vector3(0, -minY, 0));
      // el centro de masas se reparte sobre los pies anclados (sin desplazar el cuerpo en vertical)
      if (this.anc?.pies) {
        const m = B.LeftFoot.getWorldPosition(new THREE.Vector3()).add(B.RightFoot.getWorldPosition(v)).multiplyScalar(.5);
        const a = this.anc.pies.Left.pos.clone().add(this.anc.pies.Right.pos).multiplyScalar(.5);
        this.shift(a.sub(m).setY(0));
      }
    }
    if (this.anc?.puntas) {
      const m = B.LeftToe_End.getWorldPosition(new THREE.Vector3()).add(B.RightToe_End.getWorldPosition(v)).multiplyScalar(.5);
      this.shift(this.anc.puntas.clone().sub(m));
    }
    if (this.pat.lockHands) this.shift(new THREE.Vector3(...this.pat.lockHands).sub(this.gripMid()));
    if (!this.anc) return;
    // IK de piernas: los pies no patinan
    if (this.anc.pies) for (const [S, s] of [['Left', 1], ['Right', -1]]) {
      const f = this.anc.pies[S]; if (!f) continue;
      const knee = B[S + 'Leg'].getWorldPosition(new THREE.Vector3()).sub(B[S + 'UpLeg'].getWorldPosition(v));
      this.ik2(S + 'UpLeg', S + 'Leg', () => B[S + 'Foot'].getWorldPosition(new THREE.Vector3()), f.pos, knee.add(Z.clone().multiplyScalar(.15)));
      this.setWorld(S + 'Foot', f.q);
    }
    // IK de brazos: las manos agarran la barra o se apoyan en el suelo
    const manos = this.manos?.(); if (manos) for (const [S, s] of [['Left', 1], ['Right', -1]]) {
      const m = manos[S]; if (!m) continue;
      this.ik2(S + 'Arm', S + 'ForeArm', () => this.grip(S === 'Left' ? 'L' : 'R'), m.pos, m.pole(s, { X, Y, Z }));
      if (m.q) this.setWorld(S + 'Hand', m.q);
    }
  }
  // Muestra de vértices de la malla por zona: pie, cad (pelvis y muslo alto) y esp (tronco)
  muestras() {
    if (this._vs) return this._vs;
    const zona = (n) => (/Foot|Toe/.test(n) ? 'pie' : /^Hips$|UpLeg/.test(n) ? 'cad' : /Spine|Shoulder/.test(n) ? 'esp' : null), vs = [];
    this.xbot.traverse((m) => {
      if (!m.isSkinnedMesh) return;
      const sw = m.geometry.attributes.skinWeight, si = m.geometry.attributes.skinIndex, n = m.geometry.attributes.position.count, st = Math.max(1, Math.floor(n / 3000));
      for (let i = 0; i < n; i += st) {
        let bi = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; bi = si.getComponent(i, k); } }
        const nm = m.skeleton.bones[bi].name.replace('mixamorig', ''), z = zona(nm);
        if (z) vs.push({ m, i, z, nm, lado: /Left/.test(nm) ? 'Left' : /Right/.test(nm) ? 'Right' : '' });
      }
    });
    return (this._vs = vs);
  }
  puntos(zonas) {
    const out = [];
    for (const s of this.muestras()) if (zonas.includes(s.z)) { const p = s.m.getVertexPosition(s.i, new THREE.Vector3()); s.m.localToWorld(p); p.lado = s.lado; p.nm = s.nm; out.push(p); }
    return out;
  }
  // altura de lo que hay debajo de un punto: banco o suelo
  apoyoBajo(p) {
    const rc = this._rc || (this._rc = new THREE.Raycaster());
    rc.set(new THREE.Vector3(p.x, 3, p.z), new THREE.Vector3(0, -1, 0)); rc.far = 4;
    const h = this.apoyos.length ? rc.intersectObjects(this.apoyos, false)[0] : null;
    return h ? h.point.y : 0;
  }
  // Coloca el cuerpo real (no el esqueleto guía) sobre su apoyo: sin levitar ni atravesar el banco o el suelo
  calibrar() {
    const C = APOYO[this.pat.nombre]; this.dy = 0; this.asOff = null; this.piesSuelo = null;
    if (!C || !this.xbot) return;
    this.apoyos = []; this.scene.traverse((o) => o.userData.apoyo && this.apoyos.push(o)); this.scene.updateMatrixWorld(true);
    const en = (p) => { this.pose(p); this.retarget(p); this.xbot.updateMatrixWorld(true); }, A = this.pat.a;
    if (C.z) {
      const pie = C.z[0] === 'pie', meta = pie ? C.holgura || 0 : -.008; // el acolchado cede un poco
      for (let it = 0; it < 5; it++) {
        en(A);
        let d = Infinity; for (const p of this.puntos(C.z)) d = Math.min(d, p.y - (pie ? 0 : this.apoyoBajo(p)));
        if (!isFinite(d) || Math.abs(d - meta) < .003) break;
        this.dy -= d - meta;
      }
    }
    en(A);
    if (C.pies) {
      // pies planos en el suelo, donde caen en la postura inicial
      this.piesSuelo = {};
      for (const S of ['Left', 'Right']) {
        const f = this.B[S + 'Foot'].getWorldPosition(new THREE.Vector3());
        this.piesSuelo[S] = { pos: f.setY(.085), q: this.rest.get(S + 'Foot').world.clone() };
      }
    }
    const r0 = this.root.getWorldPosition(new THREE.Vector3());
    if (C.asiento) {
      // el asiento justo bajo los glúteos reales
      const P = this.puntos(['cad']), mn = Math.min(...P.map((p) => p.y)), bajo = P.filter((p) => p.y < mn + .04), c = new THREE.Vector3();
      bajo.forEach((p) => c.add(p)); c.multiplyScalar(1 / bajo.length);
      this.asOff = new THREE.Vector3(c.x - r0.x, mn - .045 - r0.y, c.z - r0.z);
      const bk = this.props.asiento?.back;
      if (bk) {
        // respaldo reclinado paralelo a la espalda real y pegado a ella
        const h = this.B.Hips.getWorldPosition(new THREE.Vector3()), k = this.B.Neck.getWorldPosition(new THREE.Vector3());
        const u = new THREE.Vector3(0, k.y - h.y, k.z - h.z).normalize();
        let n = new THREE.Vector3(0, -u.z, u.y); if (n.y > 0) n.negate(); // normal hacia la espalda (abajo)
        const E = this.puntos(['esp']), m = new THREE.Vector3(); E.forEach((p) => m.add(p)); m.multiplyScalar(1 / E.length); m.x = r0.x;
        const ext = Math.max(...E.map((p) => p.clone().sub(m).dot(n)));
        const w = m.addScaledVector(n, ext + .05), g0 = r0.clone().add(this.asOff);
        bk.position.copy(w.sub(g0)); bk.rotation.set(Math.atan2(-u.y, u.z), 0, 0);
      }
    }
    if (C.respaldo && this.props.respaldo) {
      // banco del hip thrust bajo las escápulas en la posición alta
      en(this.pat.b);
      const P = this.puntos(['esp']).filter((p) => /Spine1|Spine2/.test(p.nm)), mn = Math.min(...P.map((p) => p.y));
      const ab = P.filter((p) => p.y < mn + .03), z = ab.reduce((s, p) => s + p.z, 0) / ab.length, hz = this.B.Hips.getWorldPosition(new THREE.Vector3()).z, dir = Math.sign(z - hz) || -1;
      this.props.respaldo.position.set(0, Math.max(.2, mn - .2 + .006), z + dir * .1);
      en(A);
    }
  }
  // Puntos de apoyo fijos medidos en la posición inicial del ejercicio
  anclar() {
    const pat = this.pat, n = pat.nombre, B = this.B;
    this.anc = null; this.calibrar(); this.pose(pat.a); this.retarget(pat.a);
    const anc = {};
    if (this.piesSuelo) anc.pies = this.piesSuelo;
    if (n === 'flexion' || n === 'plancha') anc.puntas = B.LeftToe_End.getWorldPosition(new THREE.Vector3()).add(B.RightToe_End.getWorldPosition(new THREE.Vector3())).multiplyScalar(.5).setY(.012);
    if (PIES_FIJOS.has(n) && n !== 'flexion' && n !== 'plancha') {
      anc.pies = {};
      for (const S of ['Left', 'Right']) anc.pies[S] = { pos: B[S + 'Foot'].getWorldPosition(new THREE.Vector3()), q: B[S + 'Foot'].getWorldQuaternion(new THREE.Quaternion()) };
    }
    const rW = (S) => this.rest.get(S + 'Hand').world;
    const Ry = (a) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), D(a)), Rz = (a) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), D(a));
    if (n === 'flexion') {
      // manos planas en el suelo, dedos hacia delante y un poco hacia fuera
      const hm = {};
      for (const [S, s] of [['Left', 1], ['Right', -1]]) {
        const pos = this.grip(S === 'Left' ? 'L' : 'R').setY(.035); pos.x = s * .3;
        hm[S] = { pos, q: Ry(-s * 75).multiply(rW(S)), pole: (s, { Y }) => Y.clone().negate().add(new THREE.Vector3(s * .7, 0, 0)) };
      }
      this.manos = () => hm;
    }
    const barX = (S, s, w, y, z) => new THREE.Vector3(s * w, y, z);
    if (pat.lockHands) {
      const [x, y, z] = pat.lockHands, w = n === 'fondos' ? .27 : .36;
      const colgado = y > 2;
      this.manos = () => {
        const o = {};
        for (const [S, s] of [['Left', 1], ['Right', -1]]) o[S] = {
          pos: barX(S, s, w, y, z),
          q: colgado ? Ry(-s * 90).multiply(Rz(s * 90)).multiply(rW(S)) : null,
          pole: colgado ? (s) => new THREE.Vector3(s, -.25, .25) : (s, { Z, Y }) => Z.clone().negate().addScaledVector(Y, -.4).add(new THREE.Vector3(s * .25, 0, 0)),
        };
        return o;
      };
    }
    if (pat.props.includes('barra:espalda') && this.props.barra?.modo === 'espalda') {
      this.manos = () => {
        const c = this.barraEspalda(new THREE.Vector3()), o = {};
        for (const [S, s] of [['Left', 1], ['Right', -1]]) o[S] = { pos: c.clone().add(new THREE.Vector3(s * .43, .01, .01)), pole: (s, { Y, Z }) => Y.clone().negate().addScaledVector(Z, -.45).add(new THREE.Vector3(s * .2, 0, 0)) };
        return o;
      };
    }
    if (pat.props.includes('barra:cadera') && this.props.barra) {
      this.manos = () => {
        const c = B.Hips.getWorldPosition(new THREE.Vector3()); c.y += .14; const o = {};
        for (const [S, s] of [['Left', 1], ['Right', -1]]) o[S] = { pos: c.clone().add(new THREE.Vector3(s * .36, .02, 0)), pole: (s) => new THREE.Vector3(s, -.6, 0) };
        return o;
      };
    }
    this.anc = anc;
  }
  barraEspalda(out) {
    this.B.Neck.getWorldPosition(out);
    this.B.Spine2.getWorldQuaternion(_q1);
    return out.add(new THREE.Vector3(0, -.02, -.1).applyQuaternion(_q1));
  }
  shift(d) {
    const B = this.B, w = new THREE.Vector3(); B.Hips.getWorldPosition(w); w.add(d);
    B.Hips.position.copy(B.Hips.parent.worldToLocal(w)); B.Hips.updateMatrixWorld(true);
  }
  grip(side, out = new THREE.Vector3()) {
    if (!this.xbot) return this.hand[side === 'R' ? 'R' : 'L'].getWorldPosition(out);
    const S = side === 'R' ? 'Right' : 'Left', a = new THREE.Vector3(), b = new THREE.Vector3();
    this.B[S + 'Hand'].getWorldPosition(a); this.B[S + 'HandMiddle1'].getWorldPosition(b);
    return out.copy(a).lerp(b, .7);
  }
  gripMid() { const a = this.grip('L'), b = this.grip('R'); return a.add(b).multiplyScalar(.5); }

  pose(p) {
    const g = (k, d = 0) => (p[k] ?? d);
    const root = this.root;
    root.rotation.set(D(g('rx', this.pat.rx || 0)), 0, 0);
    root.position.set(0, g('y', this.pat.y ?? 0.96), g('z', 0));
    this.torso.rotation.set(D(g('lean')), D(g('twist')), 0);
    for (const [side, s] of [['L', 1], ['R', -1]]) {
      const sf = g('shF_' + side.toLowerCase(), g('shF')), sa = g('shA');
      this.sh[side].rotation.set(-D(sf), 0, s * D(sa), 'XYZ');
      this.sh[side].position.y = .34 + g('sy');
      this.el[side].rotation.set(-D(g('el')), 0, 0);
      const hf = side === 'R' ? g('hipF_r', g('hipF')) : g('hipF');
      const kn = side === 'R' ? g('kn_r', g('kn')) : g('kn');
      this.hip[side].rotation.set(-D(hf), 0, s * D(g('hipA')));
      this.kn[side].rotation.set(D(kn), 0, 0);
      // tobillo: si se apoya en el suelo, mantener el pie plano (suma de cabeceos = 0)
      const ank = g('ank', null);
      const rx = g('rx', this.pat.rx || 0);
      this.ank[side].rotation.x = ank !== null ? D(ank) : this.pat.ground ? D(hf - kn - rx) : 0;
    }
    root.updateMatrixWorld(true);

    const v = new THREE.Vector3();
    if (this.pat.ground) {
      // apoyar los pies: bajar/subir la raíz y centrar los pies en z = 0
      let minY = Infinity; const zs = [];
      for (const side of ['L', 'R']) {
        for (const o of [this.toe[side].heel, this.toe[side].toe]) {
          o.getWorldPosition(v);
          minY = Math.min(minY, this.pat.toes && o === this.toe[side].heel ? Infinity : v.y);
        }
        this.toe[side].heel.getWorldPosition(v); zs.push(v.z);
      }
      root.position.y -= minY;
      root.position.z -= (zs[0] + zs[1]) / 2 + 0.05;
      root.updateMatrixWorld(true);
    }
    if (this.pat.lockHands) {
      const a = new THREE.Vector3(), b = new THREE.Vector3();
      this.hand.L.getWorldPosition(a); this.hand.R.getWorldPosition(b);
      const mid = a.add(b).multiplyScalar(.5);
      const [tx, ty, tz] = this.pat.lockHands;
      root.position.x += tx - mid.x; root.position.y += ty - mid.y; root.position.z += tz - mid.z;
      root.updateMatrixWorld(true);
    }
  }

  // Duración de cada repetición: las últimas de la serie salen más lentas por la fatiga
  repLen(r = 1) {
    const T = this.tempo, f = 1 + .07 * Math.max(0, r - 5);
    return T.ab * (T.ecc === 'ba' ? f : 1) + T.hb + T.ba * (T.ecc === 'ab' ? f : 1) + T.ha;
  }
  cycle() {
    if (this.tempo.cicl) return this.tempo.ab + this.tempo.ba;
    let s = DESCANSO; for (let r = 1; r <= REPS_SERIE; r++) s += this.repLen(r); return s;
  }
  // Dónde estamos en la serie: k = 0 (posición a) … 1 (posición b), fase y repetición
  timeline(t) {
    const T = this.tempo;
    if (this.mixer) { const c = this.clipDur; return { k: 0, rep: Math.floor(t / c) + 1, fase: 'ciclo', serie: 1 }; }
    if (T.cicl) {
      const c = T.ab + T.ba, ph = (t % c) / c;
      return { k: (1 - Math.cos(ph * Math.PI * 2)) / 2, rep: Math.floor(t / c) + 1, fase: 'ciclo', serie: 1 };
    }
    const set = this.cycle(), serie = Math.floor(t / set) + 1;
    let x = t % set;
    for (let r = 1; r <= REPS_SERIE; r++) {
      const f = 1 + .07 * Math.max(0, r - 5), ab = T.ab * (T.ecc === 'ba' ? f : 1), ba = T.ba * (T.ecc === 'ab' ? f : 1);
      const L = ab + T.hb + ba + T.ha;
      if (x >= L) { x -= L; continue; }
      if (x < ab) return { k: minJerk(x / ab), rep: r, fase: T.ecc === 'ab' ? 'ecc' : 'con', serie };
      x -= ab; if (x < T.hb) return { k: 1, rep: r, fase: 'pausa', serie };
      x -= T.hb; if (x < ba) return { k: 1 - minJerk(x / ba), rep: r, fase: T.ecc === 'ba' ? 'ecc' : 'con', serie };
      return { k: 0, rep: r, fase: 'pausa', serie };
    }
    return { k: 0, rep: REPS_SERIE, fase: 'descanso', serie };
  }
  // Postura intermedia entre a (k = 0) y b (k = 1); lo que no se indica vale su valor neutro
  poseAt(k) {
    const A = this.pat.a, Bp = this.pat.b, p = {};
    for (const key of new Set([...Object.keys(A), ...Object.keys(Bp)])) {
      const def = key === 'rx' ? (this.pat.rx || 0) : key === 'y' ? (this.pat.y ?? 0.96) : 0;
      p[key] = (A[key] ?? def) + ((Bp[key] ?? def) - (A[key] ?? def)) * k;
    }
    return p;
  }
  update(dt = 0) {
    const tl = this.timeline(this.t);
    this.descanso = tl.fase === 'descanso';
    // Respiración: espira al hacer fuerza, más profunda en el descanso
    this.breath = Math.sin(this.t * (this.descanso ? 3.4 : 1.9)) * (this.descanso ? 1 : .45);
    if (this.mixer) {
      this.mixer.setTime(this.t % this.clipDur);
      this.xbot.position.y = this.props.cinta ? .155 : 0;
      this.xbot.updateMatrixWorld(true);
      if (this.props.cinta) this.props.cinta.children.forEach((l, i) => { l.position.z = ((-.9 + i * .135 - this.t * 2.6) % 1.89 + 1.89) % 1.89 - .945; });
    } else {
      const p = this.poseAt(tl.k);
      // Balanceo mínimo de pie (nadie está perfectamente quieto)
      if (this.pat.ground) p.twist = (p.twist || 0) + Math.sin(this.t * .7) * .8;
      // Muelles críticamente amortiguados por articulación: movimiento fluido, sin saltos
      let q = p;
      if (!this._snap) {
        q = {};
        const n = Math.ceil(dt / .008), h = dt / n;
        for (const key in p) {
          const s = this.ps[key] || (this.ps[key] = { x: p[key], v: 0 }), w = RIGIDEZ[key] || 12;
          for (let i = 0; i < n; i++) { s.v += (w * w * (p[key] - s.x) - 2 * w * s.v) * h; s.x += s.v * h; }
          q[key] = s.x;
        }
      }
      this.pose(q);
      if (this.xbot) this.retarget(q);
    }
    if (this.repEl) {
      const key = tl.rep + tl.fase + tl.serie;
      if (key !== this._rep) {
        this._rep = key;
        const tr = window.tr || ((s) => s);
        const fase = { ecc: '▼ ' + tr('Excéntrica'), con: '▲ ' + tr('Concéntrica'), pausa: tr('Pausa'), descanso: tr('Descanso'), ciclo: tr('rep') }[tl.fase];
        this.repEl.innerHTML = `<b>${tl.rep}</b><span>${fase}</span>${this.tempo.cicl || this.mixer ? '' : `<i>${tr('Serie')} ${tl.serie}</i>`}`;
        this.repEl.dataset.f = tl.fase;
      }
    }
    this.updateProps();
    this.updateTrail();
    this.pulso(tl);
    this.phase = tl.k;
  }
  // Pinta el atleta: grafito oscuro con surcos entre músculos; principal y secundario resaltados.
  // Con «rangos» cada grupo muscular toma el color del rango que el usuario tiene en él.
  pintar() {
    const A = this.atleta; if (!A) return;
    const attr = A.cuerpo.geometry.attributes.color, n = A.zona.length;
    const pri = new Set(this.ej.pri), sec = new Set(this.ej.sec), rg = this.rangos;
    const musculo = new THREE.Color(0x56606d), tendon = new THREE.Color(0x40474f), cab = new THREE.Color(0x4a525d);
    const hi = new THREE.Color(HI), hi2 = new THREE.Color(HI2), tmp = new THREE.Color();
    const rc = rg ? Object.fromEntries(Object.entries(rg).map(([k, v]) => [k, new THREE.Color(RANGO_COL[v] || NEUTRO)])) : null;
    // dos coloreados: reposo (músculo apenas teñido) y activo (encendido); el pulso interpola entre ambos
    const rep = new Float32Array(n * 3), act = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const z = A.zonas[A.zona[i]] || '';
      const base = rc && rc[z] ? tmp.copy(rc[z]).lerp(musculo, .15) : !z ? tendon : z === 'cabeza' ? cab : musculo;
      // surco entre músculos: oscurece el borde como el dibujo de la figura de rangos
      const s = z && z !== 'cabeza' ? .36 + .64 * Math.pow(A.borde[i] / 255, .85) : 1;
      const h = pri.has(z) ? hi : sec.has(z) ? hi2 : null;
      const r0 = h ? (pri.has(z) ? .35 : .3) : 0, r1 = h ? (pri.has(z) ? 1 : .75) : 0;
      for (const [arr, r] of [[rep, r0], [act, r1]]) {
        const c = h ? tmp.copy(base).lerp(h, r) : base;
        arr[i * 3] = c.r * s; arr[i * 3 + 1] = c.g * s; arr[i * 3 + 2] = c.b * s;
      }
    }
    // fundido entre zonas vecinas: bordes de color limpios, sin dientes de sierra
    const E = this._aristas || (this._aristas = aristas(A.cuerpo.geometry.index.array, n));
    for (const arr of [rep, act]) suavizar(arr, E, n, 2);
    const vivos = [];
    for (let i = 0; i < n * 3; i += 3) if (Math.abs(rep[i] - act[i]) + Math.abs(rep[i + 1] - act[i + 1]) + Math.abs(rep[i + 2] - act[i + 2]) > .004) vivos.push(i);
    attr.array.set(rep); attr.needsUpdate = true;
    this.musc = [{ attr, rep, act, vivos }];
    // peso del hinchado: vientre del músculo principal (máximo) y secundario (menos), nada en los bordes
    const fa = A.cuerpo.geometry.attributes.aflex;
    if (fa) {
      const f3 = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const z = A.zonas[A.zona[i]] || ''; const w = pri.has(z) ? 1 : sec.has(z) ? .5 : 0; f3[i * 3] = w * Math.pow(A.borde[i] / 255, 1.4); }
      suavizar(f3, E, n, 3);
      for (let i = 0; i < n; i++) fa.array[i] = f3[i * 3];
      fa.needsUpdate = true;
    }
    this._actPintado = null;
  }
  setRangos(r) { this.rangos = r || null; this.pintar(); return !!this.rangos; }
  // El músculo principal se enciende al contraerse (concéntrica) y baja al estirarse
  pulso(tl) {
    if (!this.musc?.length) return;
    const obj = tl.fase === 'con' ? 1 : tl.fase === 'ecc' ? .72 : tl.fase === 'pausa' ? .82 : tl.fase === 'ciclo' ? .7 + .3 * tl.k : .45;
    this._act = this._act == null ? obj : this._act + (obj - this._act) * .12;
    const e = this._act;
    // hinchado: 3 mm en reposo, hasta ~1,4 cm en la contracción máxima (con la posición de la repetición)
    if (this.uFlex) this.uFlex.value = .003 + .011 * Math.max(0, (e - .45) / .55) * (tl.fase === 'ciclo' ? 1 : .55 + .45 * tl.k);
    if (this._actPintado != null && Math.abs(e - this._actPintado) < .015) return;
    this._actPintado = e;
    for (const m of this.musc) {
      if (m.act) {
        const a = m.attr.array, r = m.rep, c = m.act, k = Math.max(0, (e - .45) / .55);
        for (const i of m.vivos) { a[i] = r[i] + (c[i] - r[i]) * k; a[i + 1] = r[i + 1] + (c[i + 1] - r[i + 1]) * k; a[i + 2] = r[i + 2] + (c[i + 2] - r[i + 2]) * k; }
        m.attr.needsUpdate = true; continue;
      }
      const a = m.attr.array, sh = m.sh, c1 = m.base.clone().lerp(new THREE.Color(HI), .35 + .65 * e), c2 = m.base.clone().lerp(new THREE.Color(HI2), .3 + .45 * e);
      for (const i of m.iPri) { const s = sh ? sh[i] : 1; a[i * 3] = c1.r * s; a[i * 3 + 1] = c1.g * s; a[i * 3 + 2] = c1.b * s; }
      for (const i of m.iSec) { const s = sh ? sh[i] : 1; a[i * 3] = c2.r * s; a[i * 3 + 1] = c2.g * s; a[i * 3 + 2] = c2.b * s; }
      m.attr.needsUpdate = true;
    }
  }
  // Trayectoria del agarre (como el seguimiento de la barra de un entrenador)
  updateTrail() {
    if (!this.trail) return;
    const T = this.trail, m = this.gripMid();
    T.pts.push(m.x, m.y, m.z); if (T.pts.length > 3 * 160) T.pts.splice(0, 3);
    const a = T.line.geometry.attributes.position;
    for (let i = 0; i < 160; i++) { const j = Math.min(i, T.pts.length / 3 - 1) * 3; a.setXYZ(i, T.pts[j], T.pts[j + 1], T.pts[j + 2]); }
    a.needsUpdate = true; T.line.geometry.computeBoundingSphere();
  }
  setTrail(on) {
    if (on && !this.trail) {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(160 * 3), 3));
      const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0x4fd1ff, transparent: true, opacity: .9, depthTest: false }));
      line.renderOrder = 10; this.scene.add(line); this.trail = { line, pts: [] };
    } else if (!on && this.trail) { this.scene.remove(this.trail.line); this.trail.line.geometry.dispose(); this.trail = null; }
    return !!this.trail;
  }

  updateProps() {
    const mid = this.gripMid();
    const bar = this.props.barra;
    if (bar) {
      if (bar.modo === 'manos') bar.obj.position.copy(mid);
      if (bar.modo === 'espalda') { if (this.xbot) { this.B.Neck.getWorldPosition(bar.obj.position); const q = new THREE.Quaternion(); this.B.Spine2.getWorldQuaternion(q); bar.obj.position.add(new THREE.Vector3(0, -.02, -.1).applyQuaternion(q)); } else this.torsoBarMount.getWorldPosition(bar.obj.position); }
      if (bar.modo === 'cadera') { (this.xbot ? this.B.Hips : this.root).getWorldPosition(bar.obj.position); bar.obj.position.y += .14; }
    }
    if (this.props.db) for (const side of ['L', 'R']) {
      const d = this.props.db[side]; this.grip(side, d.position);
      const fq = new THREE.Quaternion();
      if (this.xbot) this.B[(side === 'R' ? 'Right' : 'Left') + 'Hand'].getWorldQuaternion(fq); else this.hand[side].getWorldQuaternion(fq);
      d.quaternion.copy(fq); if (!this.xbot) d.rotateY(Math.PI / 2); else d.rotateZ(Math.PI / 2);
    }
    if (this.props.kb) this.props.kb.position.copy(mid);
    if (this.props.centro) this.props.centro.position.copy(mid);
    if (this.props.polea) {
      const pl = this.props.polea;
      let end = mid;
      if (pl.pie) { (this.xbot ? this.B.RightFoot : this.toe.R.heel).getWorldPosition(end = new THREE.Vector3()); }
      pl.handle.position.copy(end);
      const pos = pl.cable.geometry.attributes.position;
      pos.setXYZ(0, pl.anchor.x, pl.anchor.y, pl.anchor.z); pos.setXYZ(1, end.x, end.y, end.z); pos.needsUpdate = true;
    }
    if (this.props.asiento) {
      const s = this.props.asiento;
      this.root.getWorldPosition(s.obj.position);
      if (this.asOff) s.obj.position.add(this.asOff); else s.obj.position.y -= .14;
      if (!s._placed) { s._placed = true; }
    }
    if (this.props.rodillo) {
      const v = new THREE.Vector3(), w = new THREE.Vector3(); (this.xbot ? this.B.LeftFoot : this.ank.L).getWorldPosition(v); (this.xbot ? this.B.RightFoot : this.ank.R).getWorldPosition(w);
      this.props.rodillo.position.copy(v.add(w).multiplyScalar(.5));
      this.props.rodillo.position.z += this.ej.pat === 'curl_femoral' ? -.06 : .07;
    }
    if (this.props.plataforma) {
      const v = new THREE.Vector3(), w = new THREE.Vector3(); (this.xbot ? this.B.LeftFoot : this.ank.L).getWorldPosition(v); (this.xbot ? this.B.RightFoot : this.ank.R).getWorldPosition(w);
      const m = v.add(w).multiplyScalar(.5);
      this.props.plataforma.position.copy(m);
      this.props.plataforma.rotation.x = D(-40);
    }
  }

  setSpeed(s) { this.speed = s; }
  toggle() { this.playing = !this.playing; return this.playing; }
  autoRotate(on) { this.controls.autoRotate = on; }
  view(nombre) {
    const t = this.controls.target, d = this.dist || 4.2;
    const v = { frente: [0, .25, 1], lado: [1, .25, 0], diagonal: [.62, .33, .76], arriba: [.01, 1, .12] }[nombre];
    if (!v) return;
    const dir = new THREE.Vector3(...v).normalize();
    this.camera.position.copy(t).addScaledVector(dir, d);
  }
  // Encuadre automático: caja que ocupa el cuerpo en las dos posiciones del ejercicio
  frame() {
    const box = new THREE.Box3(), tmp = new THREE.Box3();
    for (const k of [0, .5, 1]) {
      const q = this.poseAt(k); this.pose(q); if (this.xbot && !this.mixer) this.retarget(q); else if (this.mixer) this.update();
      if (this.xbot) { tmp.makeEmpty(); const v = new THREE.Vector3(); for (const n in this.B) tmp.expandByPoint(this.B[n].getWorldPosition(v)); tmp.expandByScalar(.12); }
      else tmp.setFromObject(this.root);
      box.union(tmp);
    }
    for (const o of Object.values(this.props)) if (o && o.isObject3D) box.expandByObject(o);
    if (this.pat.lockHands) box.max.y += .35;
    const c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
    this.controls.target.set(0, Math.max(.45, c.y), c.z * .6);
    const fov = this.camera.fov * Math.PI / 180, need = Math.max(sz.y, sz.z * .8, sz.x * .7) * 1.25 + .4;
    this.dist = Math.min(6, Math.max(2.3, need / (2 * Math.tan(fov / 2))));
    const lying = Math.abs(this.pat.rx || 0) > 40 || this.pat.lockHands && this.pat.lockHands[1] < .5;
    this.view(lying ? 'lado' : 'diagonal');
    if (lying) this.camera.position.add(new THREE.Vector3(0, .25, this.dist * .45));
    this.controls.update();
  }
  buildGym(scene) {
    // Suelo de caucho con losetas
    const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
    x.fillStyle = '#16191f'; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9000; i++) { x.fillStyle = Math.random() < .5 ? '#1c2028' : '#121418'; x.fillRect(Math.random() * 512, Math.random() * 512, 2, 2); }
    x.strokeStyle = '#0a0b0e'; x.lineWidth = 6; x.strokeRect(0, 0, 512, 512);
    const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(8, 8); tex.colorSpace = THREE.SRGBColorSpace;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ map: tex, roughness: .92 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    // Plataforma de levantamiento
    const plat = new THREE.Mesh(new THREE.BoxGeometry(2.4, .03, 2.4), new THREE.MeshStandardMaterial({ color: 0x23272f, roughness: .8 }));
    plat.position.y = .015; plat.receiveShadow = true; scene.add(plat);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(2.44, .031, .05), new THREE.MeshStandardMaterial({ color: 0xff5a1f, emissive: 0xff5a1f, emissiveIntensity: .4 }));
    for (const z of [-1.2, 1.2]) { const e = edge.clone(); e.position.set(0, .016, z); scene.add(e); }
    // Pared con espejo y logo
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), new THREE.MeshStandardMaterial({ color: 0x1a1d24, roughness: .95 }));
    wall.position.set(0, 3, -3.2); scene.add(wall);
    const mirror = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.9), new THREE.MeshStandardMaterial({ color: 0x9aa7b8, metalness: 1, roughness: .08 }));
    mirror.position.set(0, 1.35, -3.18); scene.add(mirror);
    const lc = document.createElement('canvas'); lc.width = 512; lc.height = 128; const l = lc.getContext('2d');
    l.font = 'bold 92px Anton, Impact, sans-serif'; l.textAlign = 'center'; l.textBaseline = 'middle'; l.fillStyle = '#eef2f7'; l.fillText('FORJA', 236, 68); l.fillStyle = '#ff5a1f'; l.fillText('.', 372, 68);
    const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace;
    const logo = new THREE.Mesh(new THREE.PlaneGeometry(1.6, .4), new THREE.MeshBasicMaterial({ map: lt, transparent: true }));
    logo.position.set(0, 2.75, -3.17); scene.add(logo);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(6.2, .04, .04), new THREE.MeshBasicMaterial({ color: 0xff5a1f }));
    strip.position.set(0, 2.42, -3.15); scene.add(strip);
    // Rack de mancuernas decorativo
    const rackM = new THREE.MeshStandardMaterial({ color: 0x2c313a, metalness: .6, roughness: .4 }), dbM = new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: .5 }), chrome = new THREE.MeshStandardMaterial({ color: 0xc8ccd2, metalness: .9, roughness: .25 });
    const rack = new THREE.Group();
    for (const y of [.45, .8]) { const sh = new THREE.Mesh(new THREE.BoxGeometry(2.2, .04, .35), rackM); sh.position.set(0, y, 0); sh.rotation.x = -.18; rack.add(sh); }
    for (const xx of [-1.05, 1.05]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(.06, .9, .3), rackM); leg.position.set(xx, .45, 0); rack.add(leg); }
    for (let i = 0; i < 7; i++) for (const y of [.5, .85]) {
      const d = new THREE.Group(), sz = .055 + i * .006;
      const h = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .16, 8), chrome); h.rotation.z = Math.PI / 2; d.add(h);
      for (const sx of [-1, 1]) { const hb = new THREE.Mesh(new THREE.CylinderGeometry(sz, sz, .06, 6), dbM); hb.rotation.z = Math.PI / 2; hb.position.x = sx * .1; d.add(hb); }
      d.position.set(-.9 + i * .3, y + sz, 0); rack.add(d);
    }
    rack.position.set(-2.4, 0, -2.6); rack.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(rack);
    // Contador de repeticiones
    this.repEl = document.createElement('div'); this.repEl.className = 'v3rep'; this.container.appendChild(this.repEl);
  }
  dispose() {
    this._disposed = true;
    cancelAnimationFrame(this._raf);
    this._ro?.disconnect();
    this.controls.dispose();
    this.scene.traverse(o => { o.geometry?.dispose?.(); if (o.material) [].concat(o.material).forEach(m => m.dispose()); });
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}

// Zona muscular de un vértice del Xbot (pose T, mirando a +Z, izquierda = +X)
// Aristas únicas de una malla indexada (para suavizar colores por vecindad)
function aristas(ix, n) {
  const set = new Set(), out = [];
  for (let t = 0; t < ix.length; t += 3) for (const [a, b] of [[ix[t], ix[t + 1]], [ix[t + 1], ix[t + 2]], [ix[t + 2], ix[t]]]) {
    const k = a < b ? a * n + b : b * n + a; if (!set.has(k)) { set.add(k); out.push(a, b); }
  }
  return new Uint32Array(out);
}
function suavizar(c, E, n, it) {
  const S = new Float32Array(n * 3), d = new Float32Array(n);
  for (let k = 0; k < it; k++) {
    S.set(c); d.fill(1);
    for (let e = 0; e < E.length; e += 2) {
      const a = E[e] * 3, b = E[e + 1] * 3;
      S[a] += c[b]; S[a + 1] += c[b + 1]; S[a + 2] += c[b + 2]; S[b] += c[a]; S[b + 1] += c[a + 1]; S[b + 2] += c[a + 2];
      d[E[e]]++; d[E[e + 1]]++;
    }
    for (let i = 0; i < n; i++) { c[i * 3] = S[i * 3] / d[i]; c[i * 3 + 1] = S[i * 3 + 1] / d[i]; c[i * 3 + 2] = S[i * 3 + 2] / d[i]; }
  }
}
function zonaXbot(b, v, n) {
  const side = Math.sign(v.x) || 1, inner = n.x * side < -0.45, front = n.z > 0.3, back = n.z < -0.3;
  if (/Hand|Toe|Eye|HeadTop/.test(b)) return '';
  if (/Head/.test(b)) return '';
  if (/Neck/.test(b)) return back ? 'trapecio' : '';
  if (/Shoulder/.test(b)) return back || n.y > .5 ? 'trapecio' : Math.abs(v.x) > .1 ? 'hombro' : 'pecho';
  if (/ForeArm/.test(b)) return 'antebrazo';
  if (/Arm/.test(b)) return Math.abs(v.x) < .26 ? 'hombro' : n.z >= 0 ? 'biceps' : 'triceps';
  if (/UpLeg/.test(b)) return back ? (v.y > .84 ? 'gluteo' : 'isquios') : inner ? 'aductores' : 'cuadriceps';
  if (/Leg/.test(b)) return back || Math.abs(n.x) > .6 ? 'gemelo' : '';
  if (/Foot/.test(b)) return '';
  if (/Spine2/.test(b)) return front ? (v.y > 1.28 ? 'pecho' : 'abdomen') : back ? (Math.abs(v.x) < .06 && v.y > 1.36 ? 'trapecio' : 'dorsal') : v.y > 1.33 ? 'dorsal' : 'oblicuos';
  if (/Spine1/.test(b)) return front ? 'abdomen' : back ? (Math.abs(v.x) > .06 ? 'dorsal' : 'lumbar') : 'oblicuos';
  if (/Spine/.test(b)) return front ? 'abdomen' : back ? 'lumbar' : 'oblicuos';
  if (/Hips/.test(b)) return back && v.y < 1.02 ? 'gluteo' : front && v.y > .95 ? 'abdomen' : '';
  return '';
}
