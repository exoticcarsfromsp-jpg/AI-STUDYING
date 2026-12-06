// FORJA · Formas 3D de los alimentos a tamaño real: cada ingrediente tiene su forma reconocible
// (penne, gamba en «C», ramillete de brócoli, filete de salmón con vetas, lámina de aguacate, hoja...)
// Las piezas de dos o más colores usan colores por vértice en una sola malla (rápido y sencillo de animar).
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';

const C = (c) => new THREE.Color(c);
const cache = new Map();

// Pinta una geometría de un color (o con una función por vértice) y la deja lista para juntar
function pinta(geo, col) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g.attributes.uv) g.deleteAttribute('uv');
  if (g.attributes.uv1) g.deleteAttribute('uv1');
  const P = g.attributes.position, Nn = g.attributes.normal, a = new Float32Array(P.count * 3), c = new THREE.Color(), base = typeof col === 'function' ? null : C(col);
  for (let i = 0; i < P.count; i++) {
    if (base) c.copy(base); else c.copy(C(col(P.getX(i), P.getY(i), P.getZ(i), Nn ? Nn.getY(i) : 0, i)));
    a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
const junta = (partes) => mergeGeometries(partes.map(([g, col]) => pinta(g, col)));
const T = (g, x = 0, y = 0, z = 0) => g.translate(x, y, z);
const mezcla = (a, b, k) => C(a).lerp(C(b), k);

// Perfil de huevo (algo más estrecho por arriba)
function perfilHuevo(r) {
  const pts = [];
  for (let i = 0; i <= 16; i++) { const t = i / 16 * Math.PI, y = -Math.cos(t), w = Math.sin(t) * (1 - .14 * y); pts.push(new THREE.Vector2(Math.max(.0001, w * r), y * r * 1.32)); }
  return pts;
}
function hojaGeo(L, W, curva = .35) {
  const s = new THREE.Shape(); s.moveTo(-L / 2, 0); s.quadraticCurveTo(0, W, L / 2, 0); s.quadraticCurveTo(0, -W, -L / 2, 0);
  const g = new THREE.ShapeGeometry(s, 6); g.rotateX(-Math.PI / 2);
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setY(i, (x / L) ** 2 * L * curva + Math.sin(x * 140) * .0012 + Math.abs(z) * .25); }
  g.computeVertexNormals(); return g;
}
function lonchaGeo(w, d, amp) {
  const g = new THREE.BoxGeometry(w, .0025, d, 14, 1, 3), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setY(i, P.getY(i) + Math.sin(x / w * Math.PI * 2.2) * amp + Math.sin(z * 60) * .0012); }
  g.computeVertexNormals(); return g;
}
function filetePescado(w, h, d, carne, piel, vetas = true) {
  const g = new THREE.BoxGeometry(w, h, d, 16, 2, 6), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), u = x / (w / 2);
    const grosor = 1 - .45 * Math.max(0, u) ** 2;                    // la cola se estrecha
    P.setY(i, y * grosor + (y > 0 ? (1 - (z / (d / 2)) ** 2) * h * .25 : 0));
    P.setZ(i, z * (1 - .3 * Math.max(0, u) ** 1.5));
  }
  g.computeVertexNormals();
  const fat = mezcla(carne, '#ffffff', .55);
  return pinta(g, (x, y, z, ny) => (y < -h * .3 && ny < -.5 ? piel : vetas && Math.sin((x * 1.1 + z * .6) * 230) > .82 ? fat : carne));
}

// ───────── pieza: devuelve una malla con la forma del ingrediente ─────────
export function crearPieza(ing, s = 1) {
  const n = ing.n || '', f = ing.forma || 'cubo', col = ing.col || '#cccccc';
  const key = n + '|' + f + '|' + col + '|' + s;
  let ent = cache.get(key);
  if (!ent) { ent = geometria(n, f, col, s); cache.set(key, ent); }
  const [geo, vc] = ent;
  const mat = new THREE.MeshStandardMaterial({ color: vc ? 0xffffff : col, vertexColors: vc, roughness: /aceite|miel|salsa|leche|kéfir|yogur/.test(n) ? .2 : .55, side: THREE.DoubleSide });
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.userData.base = C(vc ? 0xffffff : col); m.userData.vc = vc;
  return m;
}

function geometria(n, f, col, s) {
  const S = (x) => x * s;
  // por nombre de ingrediente (lo más reconocible)
  switch (n) {
    case 'gambas': {
      const cuerpo = new THREE.TorusGeometry(S(.013), S(.0062), 8, 16, Math.PI * 1.25); cuerpo.rotateZ(-.3);
      const cola = new THREE.ConeGeometry(S(.006), S(.012), 6); cola.rotateZ(Math.PI / 2 + .9); T(cola, S(-.012), S(-.012), 0);
      const g = junta([[cuerpo, (x, y, z) => (Math.sin(Math.atan2(y, x) * 9) > .6 ? '#f7b79a' : col)], [cola, '#d9502e']]); g.rotateX(Math.PI / 2); return [g, true];
    }
    case 'brócoli': case 'coliflor': {
      const flor = n === 'brócoli' ? '#2c7a33' : '#f1ead6', tallo = n === 'brócoli' ? '#8cc06a' : '#e7e2c8';
      const P = [[new THREE.CylinderGeometry(S(.005), S(.007), S(.022), 8), tallo]];
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, r = i ? S(.008) : 0; const b = new THREE.IcosahedronGeometry(S(.0085), 1); T(b, Math.cos(a) * r, S(.014) + (i ? 0 : S(.004)), Math.sin(a) * r); P.push([b, (x, y, z) => mezcla(flor, '#000', Math.random() * .25)]); }
      return [junta(P), true];
    }
    case 'champiñón': {
      const sh = new THREE.Shape(); sh.moveTo(-S(.006), 0); sh.lineTo(-S(.006), S(.014)); sh.lineTo(-S(.018), S(.016)); sh.quadraticCurveTo(-S(.016), S(.032), 0, S(.033)); sh.quadraticCurveTo(S(.016), S(.032), S(.018), S(.016)); sh.lineTo(S(.006), S(.014)); sh.lineTo(S(.006), 0); sh.lineTo(-S(.006), 0);
      const g = new THREE.ExtrudeGeometry(sh, { depth: S(.004), bevelEnabled: false }); g.rotateX(-Math.PI / 2);
      return [pinta(g, (x, y, z, ny) => (Math.abs(ny) > .5 ? '#eadfcb' : '#b8946a')), true];
    }
    case 'espárragos': {
      const tallo = new THREE.CylinderGeometry(S(.0045), S(.005), S(.085), 10); const punta = new THREE.ConeGeometry(S(.0055), S(.016), 10); T(punta, 0, S(.05), 0);
      const g = junta([[tallo, (x, y) => mezcla(col, '#e9efc0', Math.max(0, -y / S(.04)) * .5)], [punta, '#3f7a34']]); g.rotateZ(Math.PI / 2); return [g, true];
    }
    case 'judías verdes': { const g = new THREE.CapsuleGeometry(S(.0042), S(.055), 4, 8); g.rotateZ(Math.PI / 2); return [g, false]; }
    case 'pasta integral': case 'pasta de legumbres': {
      const g = new THREE.CylinderGeometry(S(.0058), S(.0058), S(.03), 12, 1, true); const P = g.attributes.position;
      for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) + P.getX(i) * .55); // corte en diagonal del penne
      g.computeVertexNormals(); g.rotateZ(Math.PI / 2);
      return [pinta(g, (x, y, z) => (Math.sin(Math.atan2(z, y) * 10) > .3 ? col : mezcla(col, '#000', .12))), true];
    }
    case 'fideos de arroz': { const cur = new THREE.CatmullRomCurve3([...Array(7)].map((_, i) => new THREE.Vector3(i * S(.014) - S(.042), Math.sin(i * 1.7) * S(.004), Math.cos(i * 1.3) * S(.008)))); return [new THREE.TubeGeometry(cur, 24, S(.0016), 5), false]; }
    case 'pimiento': { const g = new THREE.CylinderGeometry(S(.03), S(.03), S(.01), 8, 1, true, 0, .55); T(g, 0, 0, -S(.03)); g.rotateX(Math.PI / 2); return [pinta(g, (x, y, z, ny) => col), false]; }
    case 'cebolla': { const g = new THREE.TorusGeometry(S(.016), S(.0022), 5, 12, 2.2); g.rotateX(Math.PI / 2); return [g, false]; }
    case 'calabacín': case 'pepino': {
      const g = new THREE.CylinderGeometry(S(.018), S(.018), S(.008), 18, 1, false, 0, n === 'calabacín' ? Math.PI : Math.PI * 2);
      return [pinta(g, (x, y, z) => (Math.hypot(x, z) > S(.0155) ? (n === 'calabacín' ? '#2f5a1f' : '#3f7f2d') : Math.hypot(x, z) < S(.006) && n === 'pepino' ? '#dfe9b8' : '#e8efc4')), true];
    }
    case 'zanahoria': { const g = new THREE.CylinderGeometry(S(.012), S(.012), S(.005), 16); return [pinta(g, (x, y, z) => (Math.hypot(x, z) < S(.005) ? '#f6a352' : col)), true]; }
    case 'tomate': { const g = new THREE.CylinderGeometry(S(.024), S(.024), S(.008), 20); return [pinta(g, (x, y, z) => { const r = Math.hypot(x, z) / S(.024); return r > .86 ? '#d41f1a' : r < .3 ? '#f07a64' : Math.sin(Math.atan2(z, x) * 3) > .4 && r > .4 && r < .75 ? '#f6c25a' : '#e8473a'; }), true]; }
    case 'plátano': { const g = new THREE.CylinderGeometry(S(.014), S(.014), S(.007), 16); return [pinta(g, (x, y, z) => (Math.hypot(x, z) < S(.003) ? '#d9c487' : '#f5e9b8')), true]; }
    case 'aguacate': {
      const sh = new THREE.Shape(); sh.absarc(0, 0, S(.032), Math.PI * .1, Math.PI * .9, false); sh.absarc(0, S(.012), S(.024), Math.PI * .88, Math.PI * .12, true);
      const g = new THREE.ExtrudeGeometry(sh, { depth: S(.005), bevelEnabled: false, curveSegments: 14 }); g.rotateX(-Math.PI / 2); g.center();
      return [pinta(g, (x, y, z, ny) => (Math.abs(ny) < .5 ? '#2f4a1c' : mezcla('#d9e37a', '#86b23f', Math.min(1, Math.hypot(x, z) / S(.03))))), true];
    }
    case 'fresas': { const g = new THREE.SphereGeometry(S(.011), 12, 10); g.scale(1, 1.25, .55); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i); P.setX(i, P.getX(i) * (1 - Math.max(0, -y / S(.014)) * .55)); } g.computeVertexNormals(); return [pinta(g, (x, y, z) => (Math.abs(z) < S(.004) && Math.hypot(x, y) < S(.007) ? '#f6a3a8' : col)), true]; }
    case 'arándanos': { const g = new THREE.SphereGeometry(S(.0062), 10, 8); g.scale(1, .85, 1); return [pinta(g, (x, y) => (y > S(.0045) ? '#25295a' : col)), true]; }
    case 'manzana': { const g = new THREE.BoxGeometry(S(.018), S(.016), S(.018)); return [pinta(g, (x, y, z) => (z > S(.0085) ? '#c9271f' : '#f4ecd0')), true]; }
    case 'nueces': { const P = []; for (let i = 0; i < 4; i++) { const b = new THREE.SphereGeometry(S(.006), 8, 6); b.scale(1, .6, 1.3); T(b, (i % 2 - .5) * S(.008), 0, (i > 1 ? .5 : -.5) * S(.009)); P.push([b, (x, y, z) => mezcla(col, '#3a2412', Math.random() * .3)]); } return [junta(P), true]; }
    case 'almendras': { const g = new THREE.SphereGeometry(S(.0065), 10, 8); g.scale(1.55, .55, 1); return [g, false]; }
    case 'garbanzos': { const a = new THREE.SphereGeometry(S(.0065), 10, 8), b = new THREE.SphereGeometry(S(.0025), 6, 4); T(b, S(.005), S(.003), 0); return [mergeGeometries([pinta(a, col), pinta(b, col)]), false]; }
    case 'judías blancas': { const g = new THREE.SphereGeometry(S(.006), 10, 8); g.scale(1.5, .8, .9); return [g, false]; }
    case 'lentejas': { const g = new THREE.SphereGeometry(S(.0042), 8, 5); g.scale(1, .42, 1); return [g, false]; }
    case 'avena': { const g = new THREE.SphereGeometry(S(.0055), 7, 5); g.scale(1, .25, .8); return [g, false]; }
    case 'quinoa': case 'cuscús': case 'chía': case 'semillas de calabaza': { const r = n === 'chía' ? .002 : n === 'semillas de calabaza' ? .004 : .0026; const g = new THREE.SphereGeometry(S(r), 6, 4); if (n === 'semillas de calabaza') g.scale(1.6, .45, 1); return [g, false]; }
    case 'arroz': { const g = new THREE.CapsuleGeometry(S(.0022), S(.006), 2, 6); g.rotateZ(Math.PI / 2); return [g, false]; }
    case 'granola': case 'atún': case 'ternera picada': case 'pavo picado': case 'queso cottage': {
      const g = new THREE.DodecahedronGeometry(S(n === 'granola' ? .0065 : .006), 0); g.scale(1, n === 'atún' ? .5 : .75, 1);
      return [pinta(g, (x, y, z) => mezcla(col, '#000', Math.random() * .18)), true];
    }
    case 'maíz': { const g = new THREE.BoxGeometry(S(.006), S(.005), S(.005)); return [g, false]; }
    case 'guisantes': case 'edamame': { const g = new THREE.SphereGeometry(S(n === 'edamame' ? .0062 : .0055), 10, 8); if (n === 'edamame') g.scale(1.2, .9, .9); return [g, false]; }
    case 'aceitunas': case 'dátiles': { const g = new THREE.SphereGeometry(S(.0075), 12, 8); g.scale(n === 'dátiles' ? 1.8 : 1.3, .9, .9); return [pinta(g, (x, y, z) => mezcla(col, '#000', Math.sin(x * 900) * .08 + .06)), true]; }
    case 'mejillones': { const g = new THREE.SphereGeometry(S(.015), 14, 10); g.scale(1.8, .55, 1); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i); P.setZ(i, P.getZ(i) * (1 - Math.max(0, x / S(.027)) * .55)); } g.computeVertexNormals(); return [pinta(g, (x, y, z) => mezcla('#1d2030', '#3a4a6a', Math.max(0, Math.sin(Math.hypot(x, z) * 900)) * .35)), true]; }
    case 'salmón': return [filetePescado(S(.13), S(.024), S(.07), col, '#8b8f97'), true];
    case 'merluza': case 'bacalao': case 'lubina': case 'dorada': case 'caballa': case 'sardinas':
      return [filetePescado(S(n === 'sardinas' ? .08 : .12), S(.018), S(n === 'sardinas' ? .03 : .06), n === 'caballa' || n === 'sardinas' ? '#e9d6c6' : '#f6f1e8', n === 'caballa' ? '#3e5a6e' : n === 'sardinas' ? '#9aa9b8' : '#9fa5ab', false), true];
    case 'pollo': case 'pavo': case 'ternera': case 'cerdo magro': if (f === 'filete') {
      const roja = n === 'ternera';
      const g = new THREE.SphereGeometry(S(.06), 24, 10); g.scale(1.25, roja ? .22 : .2, .8);
      const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (y < 0) P.setY(i, y * .35); }
      g.computeVertexNormals();
      return [pinta(g, (x, y, z, ny) => (roja && Math.abs(ny) < .35 && x > S(.03) ? '#efe2cf' : mezcla(col, '#000', Math.max(0, Math.sin(x * 400 + z * 200)) * (roja ? .12 : .05)))), true];
    } break;
    case 'pan integral': case 'pan de centeno': {
      const sh = new THREE.Shape(); sh.moveTo(-S(.045), -S(.04)); sh.lineTo(S(.045), -S(.04)); sh.lineTo(S(.045), S(.02)); sh.bezierCurveTo(S(.06), S(.055), S(.02), S(.06), 0, S(.05)); sh.bezierCurveTo(-S(.02), S(.06), -S(.06), S(.055), -S(.045), S(.02)); sh.lineTo(-S(.045), -S(.04));
      const g = new THREE.ExtrudeGeometry(sh, { depth: S(.013), bevelEnabled: true, bevelSize: S(.002), bevelThickness: S(.002), bevelSegments: 1, curveSegments: 10 }); g.rotateX(-Math.PI / 2); g.center();
      return [pinta(g, (x, y, z, ny) => (Math.abs(ny) < .6 ? mezcla(col, '#000', .45) : mezcla(col, '#fff', .28 + Math.random() * .08))), true];
    }
    case 'wrap': case 'tortilla de maíz': { const g = new THREE.CylinderGeometry(S(.1), S(.1), S(.0025), 36); return [pinta(g, (x, z, y) => mezcla(col, '#7a4a1f', Math.max(0, Math.sin(x * 210) * Math.sin(y * 180) - .75) * 2.2)), true]; }
    case 'tofu': case 'tempeh': case 'queso fresco': case 'requesón': case 'patata': case 'boniato': case 'calabaza': {
      const g = new THREE.BoxGeometry(S(.02), S(.019), S(.02), 2, 2, 2), P = g.attributes.position;
      for (let i = 0; i < P.count; i++) { const v = new THREE.Vector3(P.getX(i), P.getY(i), P.getZ(i)); const l = v.length(); v.multiplyScalar(1 - .08 * (l / S(.017))); P.setXYZ(i, v.x, v.y, v.z); }
      g.computeVertexNormals();
      return [pinta(g, (x, y, z) => (n === 'tempeh' ? mezcla(col, '#6a4a22', Math.random() * .4) : mezcla(col, '#fff', Math.random() * .06))), true];
    }
    case 'espinacas': case 'ensalada': { const g = hojaGeo(S(n === 'espinacas' ? .045 : .055), S(.025)); return [pinta(g, (x, y, z) => (Math.abs(z) < S(.0015) ? mezcla(col, '#e8f2c8', .5) : mezcla(col, '#000', Math.random() * .12))), true]; }
    case 'jamón serrano': case 'pavo': { if (f !== 'loncha') break; const g = lonchaGeo(S(.075), S(.05), S(.004)); return [pinta(g, (x, y, z) => (n === 'jamón serrano' && z > S(.017) ? '#f4e6dc' : mezcla(col, '#fff', Math.max(0, Math.sin(x * 300)) * .08))), true]; }
    case 'mozzarella light': { const g = new THREE.CylinderGeometry(S(.022), S(.022), S(.007), 18); return [g, false]; }
    case 'huevo': { const g = new THREE.LatheGeometry(perfilHuevo(S(.02)), 18); return [pinta(g, (x, y, z) => mezcla('#ecd5b0', '#d8b98e', Math.random() * .25)), true]; }
  }
  // por forma genérica
  switch (f) {
    case 'grano': { const g = new THREE.CapsuleGeometry(S(.003), S(.006), 2, 6); g.rotateZ(Math.PI / 2); return [g, false]; }
    case 'hoja': return [hojaGeo(S(.05), S(.024)), false];
    case 'loncha': return [lonchaGeo(S(.07), S(.05), S(.004)), false];
    case 'esfera': return [new THREE.SphereGeometry(S(.014), 12, 10), false];
    case 'filete': { const g = new THREE.SphereGeometry(S(.06), 22, 10); g.scale(1.2, .2, .8); return [g, false]; }
    case 'rodaja': return [new THREE.CylinderGeometry(S(.022), S(.022), S(.007), 16), false];
    case 'tira': return [new THREE.BoxGeometry(S(.06), S(.008), S(.01)), false];
    case 'polvo': return [new THREE.SphereGeometry(S(.004), 6, 4), false];
    case 'huevo': return [new THREE.LatheGeometry(perfilHuevo(S(.02)), 18), false];
    case 'pan': return [new THREE.BoxGeometry(S(.1), S(.015), S(.09)), false];
    case 'liquido': { const g = new THREE.SphereGeometry(S(.01), 10, 8); g.scale(1, .6, 1); return [g, false]; }
  }
  return [new THREE.BoxGeometry(S(.022), S(.02), S(.022)), false];
}

// ───────── piezas especiales para escenas ─────────
// Huevo entero (cáscara) con perfil real
export function huevoEntero(color = '#ecd5b0') {
  const m = new THREE.Mesh(new THREE.LatheGeometry(perfilHuevo(.021), 22), new THREE.MeshStandardMaterial({ color, roughness: .45 }));
  m.castShadow = true; return m;
}
// Huevo «frito» o cascado sobre salsa: clara + yema
export function huevoCascado() {
  const g = new THREE.Group();
  const clara = new THREE.Mesh(new THREE.CircleGeometry(.04, 24), new THREE.MeshStandardMaterial({ color: 0xfafaf5, roughness: .25, transparent: true, opacity: .55 }));
  const P = clara.geometry.attributes.position; for (let i = 1; i < P.count; i++) { const a = Math.atan2(P.getY(i), P.getX(i)); const k = 1 + Math.sin(a * 3) * .12 + Math.sin(a * 5 + 1) * .07; P.setXY(i, P.getX(i) * k, P.getY(i) * k); }
  clara.rotation.x = -Math.PI / 2; g.add(clara);
  const yema = new THREE.Mesh(new THREE.SphereGeometry(.014, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf5a91c, roughness: .15 }));
  yema.scale.y = .7; yema.position.set(.004, .001, -.003); g.add(yema);
  g.userData = { clara, yema };
  return g;
}
// Mejillón que se abre: dos valvas negras con la carne naranja dentro
export function mejillon() {
  const g = new THREE.Group(), conc = new THREE.MeshStandardMaterial({ color: 0x1c1f2c, roughness: .3, metalness: .2, side: THREE.DoubleSide });
  const valva = () => { const s = new THREE.Mesh(new THREE.SphereGeometry(.016, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), conc); s.scale.set(1.8, .45, 1); const P = s.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i); P.setZ(i, P.getZ(i) * (1 - Math.max(0, x / .016) * .5)); } s.geometry.computeVertexNormals(); return s; };
  const a = new THREE.Group(), b = new THREE.Group();
  const va = valva(); va.position.x = .026; a.add(va);
  const vb = valva(); vb.rotation.x = Math.PI; vb.position.x = .026; b.add(vb);
  a.position.x = b.position.x = -.026;
  const carne = new THREE.Mesh(new THREE.SphereGeometry(.012, 12, 8), new THREE.MeshStandardMaterial({ color: 0xf08a3a, roughness: .5 })); carne.scale.set(1.9, .35, .8); carne.position.x = .0; carne.visible = false;
  g.add(a, b, carne); g.userData = { a, b, carne };
  g.traverse((o) => (o.castShadow = true));
  g.abrir = (k) => { a.rotation.z = k * .9; b.rotation.z = -k * .15; carne.visible = k > .15; carne.position.y = k * .006; };
  return g;
}
// Fragmento curvo de cáscara de huevo
export function cascara() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(.02, 5, 3, Math.random() * 6, .7, 1, .6), new THREE.MeshStandardMaterial({ color: 0xead2ad, roughness: .5, side: THREE.DoubleSide }));
  m.castShadow = true; return m;
}
