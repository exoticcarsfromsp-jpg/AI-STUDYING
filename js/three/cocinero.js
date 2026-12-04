// FORJA · Cocinero 3D: el mismo cuerpo de atleta (esqueleto del Xbot) vestido de cocinero,
// detrás de la encimera. Las manos se mueven con IK de dos huesos hacia los puntos que marca
// cada escena (coger patatas, echarlas a la olla, dar la vuelta al filete, cortar...).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/GLTFLoader.js';
import { crearAtleta } from './atleta.js';

const D = THREE.MathUtils.degToRad;
const PIEL = 0xd7a27e, CHAQ = 0xf4f2ec, PANT = 0x262a31;

export class Cocinero {
  static async crear(scene, pos = new THREE.Vector3(0, 0, -.56)) {
    const g = await new GLTFLoader().loadAsync('assets/3d/Xbot.glb');
    const c = new Cocinero(); await c.init(scene, g.scene, pos); return c;
  }
  async init(scene, model, pos) {
    this.scene = scene; this.model = model;
    model.position.copy(pos); scene.add(model); model.updateMatrixWorld(true);
    const B = {}; model.traverse((o) => { if (o.isBone) B[o.name.replace('mixamorig', '')] = o; });
    this.B = B; this.rest = new Map();
    for (const n in B) { const q = new THREE.Quaternion(); B[n].getWorldQuaternion(q); this.rest.set(n, { local: B[n].quaternion.clone(), world: q, pos: B[n].getWorldPosition(new THREE.Vector3()) }); }
    let A = null;
    try { A = await crearAtleta(model); } catch (e) { console.warn('cocinero sin atleta', e); }
    if (A) {
      // Ropa por zonas: chaquetilla blanca, antebrazos remangados, pantalón oscuro
      const geo = A.cuerpo.geometry, P = geo.attributes.position, n = A.zona.length, col = new Float32Array(n * 3);
      const cp = new THREE.Color(PIEL), cc = new THREE.Color(CHAQ), ct = new THREE.Color(PANT), tmp = new THREE.Color();
      for (let i = 0; i < n; i++) {
        const z = A.zonas[A.zona[i]] || '', y = P.getY(i), x = Math.abs(P.getX(i));
        const piel = z === 'cabeza' || y > 1.53 || (z === 'antebrazo' && x > .36) || x > .55;
        const c = piel ? cp : y < .99 ? ct : cc;
        const s = piel ? 1 : .86 + .14 * (A.borde[i] / 255);
        tmp.copy(c).multiplyScalar(s); col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      A.cuerpo.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 });
      const mp = new THREE.MeshStandardMaterial({ color: PIEL, roughness: .6 });
      for (const m of A.manos) { m.material = mp; m.castShadow = true; m.frustumCulled = false; }
      A.cuerpo.castShadow = true;
    } else model.traverse((o) => { if (o.isSkinnedMesh) { o.material = new THREE.MeshStandardMaterial({ color: CHAQ }); o.frustumCulled = false; } });
    // Accesorios que siguen a un hueso: gorro, ojos, cejas, delantal y botones
    this.extras = [];
    const pegar = (bone, obj, world) => { scene.add(obj); this.extras.push({ bone, obj, off: world.clone().add(pos).sub(this.rest.get(bone).pos), q0: obj.quaternion.clone() }); };
    const H = this.rest.get('Head').pos, mat = (c, r = .6) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
    const gorro = new THREE.Group();
    const banda = new THREE.Mesh(new THREE.CylinderGeometry(.088, .09, .07, 28), mat(0xffffff, .8)); gorro.add(banda);
    const copa = new THREE.Mesh(new THREE.SphereGeometry(.11, 24, 16), mat(0xffffff, .85)); copa.scale.set(1, .75, 1); copa.position.y = .09; gorro.add(copa);
    for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.06, 12, 8), mat(0xfafafa, .85)); const a = i / 6 * Math.PI * 2; b.position.set(Math.cos(a) * .065, .11, Math.sin(a) * .065); gorro.add(b); }
    gorro.traverse((o) => (o.castShadow = true));
    pegar('Head', gorro, new THREE.Vector3(0, 1.79, -.015));
    for (const s of [-1, 1]) {
      const ojo = new THREE.Group();
      const bl = new THREE.Mesh(new THREE.SphereGeometry(.0115, 12, 10), mat(0xf6f3ee, .3)); ojo.add(bl);
      const ir = new THREE.Mesh(new THREE.SphereGeometry(.0072, 12, 10), mat(0x3a2a1e, .2)); ir.position.z = .0068; ojo.add(ir);
      pegar('Head', ojo, new THREE.Vector3(s * .031, 1.682, .083));
      const ceja = new THREE.Mesh(new THREE.CapsuleGeometry(.0042, .024, 4, 8), mat(0x3b2a20)); ceja.rotation.z = Math.PI / 2 + s * .12;
      pegar('Head', ceja, new THREE.Vector3(s * .032, 1.703, .088));
    }
    const boca = new THREE.Mesh(new THREE.CapsuleGeometry(.0035, .022, 4, 8), mat(0x9a4a42)); boca.rotation.z = Math.PI / 2;
    pegar('Head', boca, new THREE.Vector3(0, 1.618, .088));
    const del = new THREE.Mesh(new THREE.BoxGeometry(.33, .52, .012), mat(0xff6a1a, .7)); del.castShadow = true;
    pegar('Spine', del, new THREE.Vector3(0, 1.0, .135));
    const cinta = new THREE.Mesh(new THREE.TorusGeometry(.16, .007, 6, 30), mat(0xff6a1a)); cinta.rotation.x = Math.PI / 2; cinta.scale.set(1.05, .78, 1);
    pegar('Spine', cinta, new THREE.Vector3(0, 1.2, -.005));
    for (const [x, y] of [[-.05, 1.42], [-.05, 1.34], [-.05, 1.26], [.05, 1.42], [.05, 1.34], [.05, 1.26]]) {
      const bt = new THREE.Mesh(new THREE.SphereGeometry(.007, 8, 6), mat(0x222222, .3)); pegar('Spine2', bt, new THREE.Vector3(x, y, .135));
    }
    this.dedos = [];
    for (const [S, s] of [['Left', 1], ['Right', -1]]) for (const f of ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']) for (const k of [1, 2, 3]) {
      const b = B[S + 'Hand' + f + k]; if (!b) continue;
      const pul = f === 'Thumb', ax = pul ? new THREE.Vector3(.35 * s, .25, -.9 * s).normalize() : new THREE.Vector3(0, 0, -s);
      const local = ax.clone().applyQuaternion(this.rest.get(S + 'Hand' + f + k).world.clone().invert());
      const max = pul ? [0, 38, 42, 30][k] : [0, 80, 92, 64][k];
      this.dedos.push({ b, S, local, max: D(max), rest: this.rest.get(S + 'Hand' + f + k).local });
    }
    this.cur = { R: new THREE.Vector3(.2, .97, -.3), L: new THREE.Vector3(-.2, .97, -.3), lean: 8, look: new THREE.Vector3(0, .95, 0), cR: .3, cL: .3 };
    this.t = 0;
  }
  setWorld(n, wq) { const b = this.B[n]; const q = new THREE.Quaternion(); b.parent.getWorldQuaternion(q); b.quaternion.copy(q.invert().multiply(wq)); b.updateMatrixWorld(true); }
  aimAt(n, from, to) {
    const o = this.B[n].getWorldPosition(new THREE.Vector3()), a = from.clone().sub(o).normalize(), b = to.clone().sub(o).normalize();
    const q = new THREE.Quaternion(); this.B[n].getWorldQuaternion(q);
    this.setWorld(n, new THREE.Quaternion().setFromUnitVectors(a, b).multiply(q));
  }
  ik(S, t, pole) {
    const B = this.B, a = B[S + 'Arm'].getWorldPosition(new THREE.Vector3()), b = B[S + 'ForeArm'].getWorldPosition(new THREE.Vector3()), c = B[S + 'Hand'].getWorldPosition(new THREE.Vector3());
    const l1 = a.distanceTo(b), l2 = b.distanceTo(c), at = t.clone().sub(a), d = THREE.MathUtils.clamp(at.length(), Math.abs(l1 - l2) + 1e-3, (l1 + l2) * .999);
    const dir = at.normalize(), x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const p = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
    this.aimAt(S + 'Arm', b, a.clone().addScaledVector(dir, x).addScaledVector(p, h));
    this.aimAt(S + 'ForeArm', B[S + 'Hand'].getWorldPosition(new THREE.Vector3()), a.clone().addScaledVector(dir, d));
  }
  // pose: { R, L: objetivos de muñeca (mundo) · lean: inclinación del torso (°) · look: punto al que mira
  //         palmaR/palmaL: 'abajo' | 'dentro' · cR/cL: cierre de dedos 0..1 }
  update(dt, pose) {
    this.t += dt;
    const k = 1 - Math.exp(-dt * 9), c = this.cur;
    for (const s of ['R', 'L']) if (pose[s]) c[s].lerp(pose[s], k);
    c.lean += ((pose.lean ?? 10) - c.lean) * k;
    if (pose.look) c.look.lerp(pose.look, k * .6);
    c.cR += ((pose.cR ?? .35) - c.cR) * k; c.cL += ((pose.cL ?? .35) - c.cL) * k;
    const B = this.B, rest = this.rest;
    for (const n in B) B[n].quaternion.copy(rest.get(n).local);
    this.model.updateMatrixWorld(true);
    // respiración y ligero balanceo para que nunca esté rígido
    const br = Math.sin(this.t * 1.6) * .012, sway = Math.sin(this.t * .7) * .02;
    const lean = new THREE.Quaternion().setFromEuler(new THREE.Euler(D(c.lean) + br, sway, 0));
    for (const [n, f] of [['Spine', .35], ['Spine1', .65], ['Spine2', 1]]) this.setWorld(n, new THREE.Quaternion().slerp(lean, f).multiply(rest.get(n).world));
    // cabeza: mira a lo que hace
    const hp = B.Head.getWorldPosition(new THREE.Vector3()), dir = c.look.clone().sub(hp).normalize();
    const yaw = Math.atan2(dir.x, dir.z), pitch = Math.asin(THREE.MathUtils.clamp(-dir.y, -1, 1));
    const hq = new THREE.Quaternion().setFromEuler(new THREE.Euler(THREE.MathUtils.clamp(pitch, -.2, .95) * .8, THREE.MathUtils.clamp(yaw, -.9, .9) * .7, 0, 'YXZ'));
    this.setWorld('Neck', new THREE.Quaternion().slerp(hq, .4).multiply(rest.get('Neck').world));
    this.setWorld('Head', hq.clone().multiply(rest.get('Head').world));
    // brazos con IK (codos hacia fuera y abajo)
    this.ik('Right', c.R, new THREE.Vector3(-.7, -.6, -.4));
    this.ik('Left', c.L, new THREE.Vector3(.7, -.6, -.4));
    // orientación de la mano: dedos hacia delante y palma abajo, o canto de la mano (agarrar mangos)
    for (const [S, s, pk] of [['Right', -1, 'palmaR'], ['Left', 1, 'palmaL']]) {
      const fa = new THREE.Vector3(), w = new THREE.Vector3();
      B[S + 'ForeArm'].getWorldPosition(fa); B[S + 'Hand'].getWorldPosition(w);
      const fwd = w.clone().sub(fa).normalize();
      const yawH = Math.atan2(fwd.x, fwd.z);
      let q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yawH).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), s > 0 ? -Math.PI / 2 : Math.PI / 2));
      const pitchH = Math.asin(THREE.MathUtils.clamp(-fwd.y, -1, 1)) * .95 + .12;
      q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(Math.cos(yawH), 0, -Math.sin(yawH)), pitchH).multiply(q);
      if (pose[pk] === 'dentro') q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(Math.sin(yawH), 0, Math.cos(yawH)), s * Math.PI / 2).multiply(q);
      this.setWorld(S + 'Hand', q.multiply(rest.get(S + 'Hand').world));
    }
    for (const f of this.dedos) {
      const cierre = f.S === 'Right' ? c.cR : c.cL;
      f.b.quaternion.copy(f.rest).multiply(new THREE.Quaternion().setFromAxisAngle(f.local, f.max * cierre));
    }
    this.model.updateMatrixWorld(true);
    const q = new THREE.Quaternion(), r = new THREE.Quaternion();
    for (const e of this.extras) {
      const b = B[e.bone]; b.getWorldQuaternion(q); r.copy(q).multiply(rest.get(e.bone).world.clone().invert());
      b.getWorldPosition(e.obj.position).add(e.off.clone().applyQuaternion(r));
      e.obj.quaternion.copy(r).multiply(e.q0);
    }
  }
  // punto de agarre real (entre los dedos) para colocar el utensilio que sostiene
  agarre(S) {
    const B = this.B, h = B[S + 'Hand'].getWorldPosition(new THREE.Vector3()), m = B[S + 'HandMiddle1'] ? B[S + 'HandMiddle1'].getWorldPosition(new THREE.Vector3()) : h;
    return h.clone().lerp(m, 1.15);
  }
  dispose() { this.scene.remove(this.model); for (const e of this.extras) this.scene.remove(e.obj); }
}
