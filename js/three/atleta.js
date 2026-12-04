// FORJA · Cuerpo de atleta: malla continua esculpida músculo a músculo (assets/3d/atleta.bin),
// enganchada al esqueleto del Xbot. Del Xbot solo se reutilizan manos y pies, que tienen dedos articulados.
import * as THREE from 'three';

export async function crearAtleta(model, url = 'assets/3d/atleta.bin') {
  const buf = await (await fetch(url)).arrayBuffer();
  const dv = new DataView(buf);
  if (String.fromCharCode(...new Uint8Array(buf, 0, 4)) !== 'FRJ1') throw new Error('atleta.bin no válido');
  const ml = dv.getUint32(4, true), nv = dv.getUint32(8, true), nt = dv.getUint32(12, true);
  const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 16, ml)));
  let o = 16 + ml;
  const pos = new Int16Array(buf.slice(o, o + nv * 6)); o += nv * 6;
  const big = nv >= 65536, idx = big ? new Uint32Array(buf.slice(o, o + nt * 12)) : new Uint16Array(buf.slice(o, o + nt * 6));
  o += nt * 3 * (big ? 4 : 2); if (!big && (nt * 3) % 2) o += 2;
  const si = new Uint8Array(buf, o, nv * 4); o += nv * 4;
  const sw = new Uint8Array(buf, o, nv * 4); o += nv * 4;
  const zona = new Uint8Array(buf, o, nv).slice(); o += nv;
  const borde = o + nv <= buf.byteLength ? new Uint8Array(buf, o, nv).slice() : new Uint8Array(nv).fill(255);

  let surface = null, joints = null;
  model.traverse((m) => { if (m.isSkinnedMesh) { if (/Surface/.test(m.name)) surface = m; else if (/Joints/.test(m.name)) joints = m; } });
  const skel = surface.skeleton, nombres = skel.bones.map((b) => b.name.replace('mixamorig', ''));
  const mapa = meta.bones.map((n) => Math.max(0, nombres.indexOf(n)));

  const geo = new THREE.BufferGeometry();
  const P = new Float32Array(nv * 3); for (let i = 0; i < nv * 3; i++) P[i] = pos[i] * .001; // mm → m (espacio de enlace del Xbot)
  const SI = new Uint16Array(nv * 4), SW = new Float32Array(nv * 4);
  for (let i = 0; i < nv; i++) {
    let s = 0;
    for (let k = 0; k < 4; k++) { SI[i * 4 + k] = mapa[si[i * 4 + k]]; SW[i * 4 + k] = sw[i * 4 + k] / 255; s += SW[i * 4 + k]; }
    for (let k = 0; k < 4; k++) SW[i * 4 + k] /= s || 1;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4));
  geo.computeVertexNormals();
  const cuerpo = new THREE.SkinnedMesh(geo, new THREE.MeshStandardMaterial());
  cuerpo.name = 'Atleta';
  surface.parent.add(cuerpo);
  cuerpo.position.copy(surface.position); cuerpo.quaternion.copy(surface.quaternion); cuerpo.scale.copy(surface.scale);
  cuerpo.updateMatrixWorld(true);
  cuerpo.bind(skel, surface.bindMatrix);
  cuerpo.castShadow = true; cuerpo.receiveShadow = true; cuerpo.frustumCulled = false;

  // Manos y pies del Xbot: solo los triángulos que dependen de huesos de mano, dedos, pie o puntera
  for (const m of [surface, joints]) {
    if (!m) continue;
    const g = m.geometry, ix = g.index.array, sI = g.attributes.skinIndex, sW = g.attributes.skinWeight;
    const bn = m.skeleton.bones.map((b) => b.name.replace('mixamorig', ''));
    const extremo = (v) => {
      let bi = 0, bw = -1;
      for (let k = 0; k < 4; k++) { const w = sW.getComponent(v, k); if (w > bw) { bw = w; bi = sI.getComponent(v, k); } }
      const n = bn[bi] || '';
      return /Hand|Foot|Toe/.test(n);
    };
    const keep = [];
    for (let t = 0; t < ix.length; t += 3) if (extremo(ix[t]) && extremo(ix[t + 1]) && extremo(ix[t + 2])) keep.push(ix[t], ix[t + 1], ix[t + 2]);
    g.setIndex(keep);
  }
  return { cuerpo, zona, borde, zonas: meta.zones, manos: [surface, joints].filter(Boolean) };
}
