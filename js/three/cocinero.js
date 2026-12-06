// FORJA · Cocinero 3D: el mismo cuerpo de atleta (esqueleto del Xbot) vestido de cocinero,
// detrás de la encimera. Las manos se mueven con IK de dos huesos hacia los puntos que marca
// cada escena (coger patatas, echarlas a la olla, dar la vuelta al filete, cortar...).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/GLTFLoader.js';
import { crearAtleta } from './atleta.js';

const D = THREE.MathUtils.degToRad;

// Pesos de piel del vértice del cuerpo más cercano (rejilla espacial en el espacio de enlace)
function pesosCercanos(A, filtro) {
  const P = A.cuerpo.geometry.attributes.position, SI = A.cuerpo.geometry.attributes.skinIndex, SW = A.cuerpo.geometry.attributes.skinWeight, celda = .03, H = new Map();
  const key = (x, y, z) => Math.floor(x / celda) + ',' + Math.floor(y / celda) + ',' + Math.floor(z / celda);
  for (let i = 0; i < P.count; i++) { if (filtro && !filtro(i)) continue; const k = key(P.getX(i), P.getY(i), P.getZ(i)); (H.get(k) || H.set(k, []).get(k)).push(i); }
  return (x, y, z) => {
    let best = -1, bd = 1e9;
    for (let r = 1; r <= 4 && best < 0; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) for (let dz = -r; dz <= r; dz++) {
      const L = H.get(Math.floor(x / celda + dx) + ',' + Math.floor(y / celda + dy) + ',' + Math.floor(z / celda + dz)); if (!L) continue;
      for (const i of L) { const d = (P.getX(i) - x) ** 2 + (P.getY(i) - y) ** 2 + (P.getZ(i) - z) ** 2; if (d < bd) { bd = d; best = i; } }
    }
    return [[0, 1, 2, 3].map((k) => SI.getComponent(Math.max(0, best), k)), [0, 1, 2, 3].map((k) => SW.getComponent(Math.max(0, best), k))];
  };
}
function skinned(A, geo) {
  const mesh = new THREE.SkinnedMesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide }));
  const cu = A.cuerpo; cu.parent.add(mesh);
  mesh.position.copy(cu.position); mesh.quaternion.copy(cu.quaternion); mesh.scale.copy(cu.scale); mesh.updateMatrixWorld(true);
  mesh.bind(cu.skeleton, cu.bindMatrix); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  return mesh;
}
// Delantal paramétrico: sigue el contorno delantero del torso, suavizado, y cae recto desde la cintura
function delantal(A) {
  const P = A.cuerpo.geometry.attributes.position, zn = (i) => A.zonas[A.zona[i]] || '';
  const torso = (i) => !['cabeza', 'antebrazo', 'biceps', 'triceps', 'gemelo'].includes(zn(i)) && Math.abs(P.getX(i)) < .22;
  // altura del frente del cuerpo por celdas (x, y)
  const cx = .02, front = new Map();
  for (let i = 0; i < P.count; i++) { if (!torso(i) || P.getZ(i) < 0) continue; const k = Math.round(P.getX(i) / cx) + ',' + Math.round(P.getY(i) / cx); front.set(k, Math.max(front.get(k) ?? -1, P.getZ(i))); }
  const zf = (x, y) => { let m = -1; for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) m = Math.max(m, front.get(Math.round(x / cx + dx) + ',' + Math.round(y / cx + dy)) ?? -1); return m; };
  const NX = 26, NY = 34, y0 = .74, y1 = 1.43;
  const ancho = (y) => (y < 1.17 ? .178 : y < 1.25 ? .178 - (y - 1.17) / .08 * .07 : .108);
  const Z = [];
  for (let j = 0; j <= NY; j++) { const y = y0 + (y1 - y0) * j / NY, row = []; for (let i = 0; i <= NX; i++) { const u = i / NX * 2 - 1, x = u * ancho(y); let z = zf(x, Math.max(y, 1.02)); if (z < 0) z = .09; row.push(z); } Z.push(row); }
  for (let it = 0; it < 6; it++) for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { let s = 0, n = 0; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const r = Z[j + b]; if (r && r[i + a] !== undefined) { s += r[i + a]; n++; } } Z[j][i] = Math.max(Z[j][i], s / n); }
  const pos = [], col = [], idx = [], c = new THREE.Color();
  for (let j = 0; j <= NY; j++) { const y = y0 + (y1 - y0) * j / NY; for (let i = 0; i <= NX; i++) { const u = i / NX * 2 - 1, x = u * ancho(y); pos.push(x, y, Z[j][i] + .024 - u ** 4 * .025); c.set(y > 1.12 && y < 1.21 && x > .015 && x < .1 ? 0xe05a17 : Math.abs(y - 1.215) < .006 && x > .015 && x < .1 ? 0xb84a12 : 0xff6a1a); col.push(c.r, c.g, c.b); } }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, d = a + NX + 1, e = d + 1; idx.push(a, b, d, b, e, d); }
  // tirantes al cuello y cinta a la cintura
  const tira = (pts, r, n) => { const base = pos.length / 3, cur = new THREE.CatmullRomCurve3(pts), T = new THREE.TubeGeometry(cur, n, r, 6), TP = T.attributes.position; for (let i = 0; i < TP.count; i++) { pos.push(TP.getX(i), TP.getY(i), TP.getZ(i)); col.push(...new THREE.Color(0xff6a1a).toArray()); } const ti = T.index.array; for (let i = 0; i < ti.length; i++) idx.push(base + ti[i]); };
  for (const s of [-1, 1]) {
    tira([new THREE.Vector3(s * .1, 1.42, Z[NY][s > 0 ? NX - 2 : 2] + .024), new THREE.Vector3(s * .085, 1.5, .09), new THREE.Vector3(s * .07, 1.565, .03), new THREE.Vector3(s * .05, 1.585, -.04), new THREE.Vector3(0, 1.58, -.07)], .006, 16);
    tira([new THREE.Vector3(s * .175, 1.13, Z[Math.round((1.13 - y0) / (y1 - y0) * NY)][s > 0 ? NX : 0] + .012), new THREE.Vector3(s * .19, 1.12, .0), new THREE.Vector3(s * .15, 1.12, -.1), new THREE.Vector3(s * .02, 1.12, -.135)], .006, 12);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const W = pesosCercanos(A, (i) => !['cabeza', 'antebrazo', 'biceps', 'triceps'].includes(zn(i)) && P.getY(i) > .95), si = [], sw = [];
  for (let i = 0; i < pos.length / 3; i++) { const [a, b] = W(pos[i * 3], Math.max(.97, pos[i * 3 + 1]), pos[i * 3 + 2]); si.push(...a); sw.push(...b); }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  return skinned(A, geo);
}

// Prenda: copia de la zona del cuerpo seleccionada, suavizada (la tela no marca músculos), inflada
// hacia fuera y enganchada al mismo esqueleto. Debajo se ocultan los triángulos del cuerpo que tapa.
function prenda(A, sel, inflar, color, pasos = 6, plano = false) {
  const g0 = A.cuerpo.geometry, P = g0.attributes.position, ix = g0.index.array, n = P.count;
  const ok = new Uint8Array(n); for (let i = 0; i < n; i++) ok[i] = sel(i) ? 1 : 0;
  const tris = [], resto = [], borde = new Uint8Array(n);
  for (let t = 0; t < ix.length; t += 3) { const a = ix[t], b = ix[t + 1], c = ix[t + 2], k = ok[a] + ok[b] + ok[c]; if (k === 3) tris.push(a, b, c); else { resto.push(a, b, c); if (k) { borde[a] = borde[b] = borde[c] = 1; } } }
  if (tris.length < 30) return null;
  const nuevo = new Int32Array(n).fill(-1), mapa = [];
  for (const v of tris) if (nuevo[v] < 0) { nuevo[v] = mapa.length; mapa.push(v); }
  const m = mapa.length, pos = new Float32Array(m * 3), si = new Uint16Array(m * 4), sw = new Float32Array(m * 4), fijo = new Uint8Array(m);
  const SI = g0.attributes.skinIndex, SW = g0.attributes.skinWeight;
  mapa.forEach((v, i) => { pos[i * 3] = P.getX(v); pos[i * 3 + 1] = P.getY(v); pos[i * 3 + 2] = P.getZ(v); fijo[i] = borde[v]; for (let k = 0; k < 4; k++) { si[i * 4 + k] = SI.getComponent(v, k); sw[i * 4 + k] = SW.getComponent(v, k); } });
  const idx = tris.map((v) => nuevo[v]);
  const vec = Array.from({ length: m }, () => new Set());
  for (let t = 0; t < idx.length; t += 3) { const a = idx[t], b = idx[t + 1], c = idx[t + 2]; vec[a].add(b).add(c); vec[b].add(a).add(c); vec[c].add(a).add(b); }
  // suavizado de Taubin (no encoge): pasos alternos λ / μ
  const tmp = new Float32Array(m * 3);
  for (let it = 0; it < pasos * 2; it++) {
    const f = it % 2 ? -.53 : .5;
    for (let i = 0; i < m; i++) {
      if (fijo[i]) { tmp[i * 3] = pos[i * 3]; tmp[i * 3 + 1] = pos[i * 3 + 1]; tmp[i * 3 + 2] = pos[i * 3 + 2]; continue; }
      let x = 0, y = 0, z = 0; for (const j of vec[i]) { x += pos[j * 3]; y += pos[j * 3 + 1]; z += pos[j * 3 + 2]; }
      const k = vec[i].size || 1;
      tmp[i * 3] = pos[i * 3] + f * (x / k - pos[i * 3]); tmp[i * 3 + 1] = pos[i * 3 + 1] + f * (y / k - pos[i * 3 + 1]); tmp[i * 3 + 2] = pos[i * 3 + 2] + f * (z / k - pos[i * 3 + 2]);
    }
    pos.set(tmp);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const Nn = geo.attributes.normal, cols = new Float32Array(m * 3), c = new THREE.Color();
  for (let i = 0; i < m; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], d = inflar(x, y, z, i);
    if (plano) pos[i * 3 + 2] = z + d; else { pos[i * 3] += Nn.getX(i) * d; pos[i * 3 + 1] += Nn.getY(i) * d; pos[i * 3 + 2] += Nn.getZ(i) * d; }
    c.set(color(x, y, z, i)); cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  const mesh = new THREE.SkinnedMesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: THREE.DoubleSide }));
  const cu = A.cuerpo; cu.parent.add(mesh);
  mesh.position.copy(cu.position); mesh.quaternion.copy(cu.quaternion); mesh.scale.copy(cu.scale); mesh.updateMatrixWorld(true);
  mesh.bind(cu.skeleton, cu.bindMatrix);
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  if (!plano) g0.setIndex(resto); // lo que tapa la chaqueta no se dibuja (evita que asome)
  return mesh;
}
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
      // Cuerpo: piel (cabeza, antebrazos) y pantalón oscuro; el torso queda tapado por la chaqueta
      const geo = A.cuerpo.geometry, P = geo.attributes.position, n = A.zona.length, col = new Float32Array(n * 3);
      const cp = new THREE.Color(PIEL), ct = new THREE.Color(PANT), tmp = new THREE.Color();
      for (let i = 0; i < n; i++) {
        const z = A.zonas[A.zona[i]] || '', y = P.getY(i), x = Math.abs(P.getX(i));
        const piel = z === 'cabeza' || y > 1.53 || x > .36;
        tmp.copy(piel ? cp : ct).multiplyScalar(piel ? 1 : .86 + .14 * (A.borde[i] / 255));
        col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      A.cuerpo.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 });
      const zn = (i) => A.zonas[A.zona[i]] || '';
      // Delantal: panel liso que cuelga de la cintura (no marca músculos), con peto, bolsillo y tirantes
      const del = delantal(A);
      // Chaqueta de cocinero: cuello alto, cruzada, mangas remangadas a mitad del antebrazo
      const enChaq = (i) => { const y = P.getY(i), x = Math.abs(P.getX(i)); return zn(i) !== 'cabeza' && y > .86 && y < 1.585 && x < .5; };
      const chaq = prenda(A, enChaq, (x, y, z, i) => (Math.abs(x) > .45 ? .02 : Math.abs(x) > .25 ? .011 : .013), (x, y, z) => {
        if (y > 1.5 && z > .035 && Math.abs(x) < .06) return 0xd7322b;          // pañuelo rojo al cuello
        if (Math.abs(x) > .455) return 0xe9e6de;                               // vuelta de la manga
        if (z > .07 && y > 1.14 && y < 1.5 && Math.abs(x - .045 * Math.sign(x || 1)) < .004 && Math.abs(x) < .06) return 0xe4e1d8; // costura cruzada
        return CHAQ;
      }, 7);
      for (const [m, rough] of [[chaq, .88], [del, .8]]) if (m) { m.material.roughness = rough; }
      const mp = new THREE.MeshStandardMaterial({ color: PIEL, roughness: .6 });
      for (const m of A.manos) { m.material = mp; m.castShadow = true; m.frustumCulled = false; }
      A.cuerpo.castShadow = true;
      this.prendas = [chaq, del].filter(Boolean);
    } else model.traverse((o) => { if (o.isSkinnedMesh) { o.material = new THREE.MeshStandardMaterial({ color: CHAQ }); o.frustumCulled = false; } });
    // Manos algo más pequeñas (las del Xbot son grandes para la escala de la cocina)
    for (const S of ['Left', 'Right']) B[S + 'Hand']?.scale.setScalar(.8);
    // Accesorios que siguen a un hueso: gorro, cara y botones
    this.extras = [];
    const pegar = (bone, obj, world) => { scene.add(obj); this.extras.push({ bone, obj, off: world.clone().add(pos).sub(this.rest.get(bone).pos), q0: obj.quaternion.clone() }); };
    const mat = (c, r = .6) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
    const blanco = mat(0xffffff, .85);
    const gorro = new THREE.Group();
    const banda = new THREE.Mesh(new THREE.CylinderGeometry(.09, .092, .05, 32), blanco); gorro.add(banda);
    const pl = new THREE.CylinderGeometry(.118, .094, .13, 48, 4, true), PP = pl.attributes.position;
    for (let i = 0; i < PP.count; i++) { const x = PP.getX(i), z = PP.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z), k = 1 + Math.cos(a * 18) * .045; PP.setX(i, Math.cos(a) * r * k); PP.setZ(i, Math.sin(a) * r * k); }
    pl.computeVertexNormals();
    const cuerpoG = new THREE.Mesh(pl, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .85, side: THREE.DoubleSide })); cuerpoG.position.y = .09; gorro.add(cuerpoG);
    const copa = new THREE.Mesh(new THREE.SphereGeometry(.125, 32, 14), blanco); copa.scale.set(1, .42, 1); copa.position.y = .155; gorro.add(copa);
    gorro.traverse((o) => (o.castShadow = true));
    pegar('Head', gorro, new THREE.Vector3(0, 1.8, -.015));
    for (const s of [-1, 1]) {
      const ojo = new THREE.Group();
      const bl = new THREE.Mesh(new THREE.SphereGeometry(.0105, 14, 10), mat(0xf6f3ee, .3)); bl.scale.z = .55; ojo.add(bl);
      const ir = new THREE.Mesh(new THREE.SphereGeometry(.0062, 12, 10), mat(0x4a3322, .2)); ir.scale.z = .5; ir.position.z = .0045; ojo.add(ir);
      const br = new THREE.Mesh(new THREE.SphereGeometry(.0018, 6, 4), mat(0xffffff, .1)); br.position.set(.002, .002, .008); ojo.add(br);
      const par = new THREE.Mesh(new THREE.SphereGeometry(.0112, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.3), mat(PIEL, .6)); par.scale.z = .6; par.rotation.x = -.35; ojo.add(par);
      pegar('Head', ojo, new THREE.Vector3(s * .03, 1.683, .087));
      const ceja = new THREE.Mesh(new THREE.CapsuleGeometry(.0036, .02, 4, 8), mat(0x3b2a20)); ceja.rotation.z = Math.PI / 2 + s * .18;
      pegar('Head', ceja, new THREE.Vector3(s * .031, 1.7, .091));
      const oreja = new THREE.Mesh(new THREE.SphereGeometry(.014, 10, 8), mat(PIEL)); oreja.scale.set(.45, 1, .8);
      pegar('Head', oreja, new THREE.Vector3(s * .079, 1.672, .0));
    }
    const nariz = new THREE.Mesh(new THREE.SphereGeometry(.011, 14, 10), mat(0xc98d6a, .55)); nariz.scale.set(.9, 1.15, 1.2);
    pegar('Head', nariz, new THREE.Vector3(0, 1.657, .098));
    for (const s of [-1, 1]) { const bi = new THREE.Mesh(new THREE.CapsuleGeometry(.0048, .02, 4, 8), mat(0x3b2a20, .9)); bi.rotation.z = Math.PI / 2 + s * .35; pegar('Head', bi, new THREE.Vector3(s * .014, 1.638, .099)); }
    const boca = new THREE.Mesh(new THREE.TorusGeometry(.011, .0022, 6, 16, Math.PI), mat(0x8a3f38)); boca.rotation.z = Math.PI;
    pegar('Head', boca, new THREE.Vector3(0, 1.627, .094));
    for (const [x, y] of [[-.052, 1.43], [-.052, 1.35], [-.052, 1.27], [.052, 1.43], [.052, 1.35], [.052, 1.27]]) {
      const bt = new THREE.Mesh(new THREE.CylinderGeometry(.0065, .0065, .004, 12), mat(0x222222, .3)); bt.rotation.x = Math.PI / 2; pegar('Spine2', bt, new THREE.Vector3(x, y, .142));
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
