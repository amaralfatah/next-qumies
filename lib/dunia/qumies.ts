import * as THREE from "three";

// Titik putar, dalam sumbu three.js (Y atas, Z depan). Sama dengan scripts/bentuk-qumies.mjs
export const LEHER = new THREE.Vector3(0, 62, 5);
// Sendi kaki depan kanan: bahu, siku, pergelangan
const BAHU = new THREE.Vector3(-8.4, 40, 1), SIKU = new THREE.Vector3(-8.4, 26, 2.5), PERGELANGAN = new THREE.Vector3(-7.9, 7.5, 8.6);
const titikGl = (v: THREE.Vector3) => `vec3(${v.toArray().map((a) => a.toFixed(2)).join(",")})`;

export type Nama = "qumies" | "milo";
// Yang membedakan keduanya selain bentuk tubuh. Letak dan ukuran bola mata dihitung dari kulit di tepi rongganya, supaya tidak ada celah
const CIRI = {
  qumies: { skala: 1, mata: [5.8, 73.6, 18.3], jariMata: 2.9, pupil: [0.8, 0.9], kelopak: 0.06, iris: [[0.05, 0.056, 0.034], [0.115, 0.12, 0.07]], tepiLid: [0x2e, 0x20, 0x1d], lid: [0x9c, 0x97, 0x93], buluLid: [[172, 169, 166], [174, 171, 168]], kumis: { geser: 0, L: 8, ragam: 5, lebar: 0.085 }, telinga: { dari: 80, sampai: 130, warna: [188, 178, 171] } },
  milo: { skala: 1.2, mata: [6.1, 74.1, 18.35], jariMata: 2.6, pupil: [0.52, 0.8], kelopak: 0.36, iris: [[0.3, 0.16, 0.04], [0.78, 0.48, 0.14]], tepiLid: [0x6a, 0x48, 0x40], lid: [0xba, 0xa4, 0x94], buluLid: [[186, 169, 155], [195, 180, 167]], kumis: { geser: 0.5, L: 13, ragam: 8, lebar: 0.1 }, telinga: { dari: 205, sampai: 256, warna: [236, 220, 204] } },
};

const GERAK = /* glsl */ `
uniform vec3 uKepala; // menoleh, menunduk, memiringkan
uniform vec3 uGeser;
uniform vec4 uTelinga; // kiri: putar, lipat; kanan: putar, lipat
uniform vec3 uEkor; // angkat, ayun, ujung
uniform vec4 uKaki; // tekukan bahu, siku, pergelangan, lalu sapuan ke samping
vec3 asal; // letak titik saat diam, menentukan ruas kaki mana yang menggerakkannya
uniform float uNapas;
mat3 rx(float a){float s=sin(a),c=cos(a);return mat3(1.,0.,0., 0.,c,s, 0.,-s,c);}
mat3 ry(float a){float s=sin(a),c=cos(a);return mat3(c,0.,-s, 0.,1.,0., s,0.,c);}
mat3 rz(float a){float s=sin(a),c=cos(a);return mat3(c,s,0., -s,c,0., 0.,0.,1.);}
vec3 gerak(vec3 p, vec4 w, vec3 n, bool arah){
  float e = (w.y*255.-128.)/127.;
  if(abs(e)>.01){
    float s=sign(e), k=abs(e);
    vec2 t = s>0. ? uTelinga.xy : uTelinga.zw;
    vec3 c=vec3(9.2*s,78.4,4.);
    mat3 r=ry(t.x*k*s)*rz(-t.y*k*s);
    p = arah ? r*p : r*(p-c)+c;
  }
  if(w.w>.004){
    if(w.w>.95){
      vec3 c=${titikGl(PERGELANGAN)}; mat3 r=rx(-uKaki.z*(1.-smoothstep(4.5,9.5,asal.y))); p = arah ? r*p : r*(p-c)+c;
      c=${titikGl(SIKU)}; r=rx(-uKaki.y*(1.-smoothstep(21.,31.,asal.y))); p = arah ? r*p : r*(p-c)+c;
    }
    vec3 c=${titikGl(BAHU)}; mat3 r=ry(uKaki.w*w.w)*rx(-uKaki.x*w.w);
    p = arah ? r*p : r*(p-c)+c;
  }
  if(!arah){
    if(w.z>.004){ float u=w.z*w.z; p += vec3(uEkor.y*u, uEkor.x*u, uEkor.y*.35*u) + vec3(0., uEkor.z*u*w.z*w.z, 0.); }
    p += n*uNapas*(1.-w.x)*smoothstep(12.,30.,p.y)*(1.-w.w)*(1.-step(.004,w.z));
  }
  if(w.x>.004){
    mat3 r=ry(uKepala.x*w.x)*rx(uKepala.y*w.x)*rz(uKepala.z*w.x);
    vec3 c=vec3(${LEHER.x}.,${LEHER.y}.,${LEHER.z}.);
    p = arah ? r*p : r*(p-c)+c+uGeser*w.x;
  }
  return p;
}`;

const linear = new Float32Array(256).map((_, i) => new THREE.Color().setRGB(i / 255, 0, 0, THREE.SRGBColorSpace).r);

export type Sikap = {
  toleh: number; tunduk: number; miring: number;
  geser: THREE.Vector3;
  telinga: [number, number, number, number];
  ekor: [number, number, number];
  /** Tekukan bahu, siku, pergelangan, lalu sapuan ke samping (radian) */
  kaki: [number, number, number, number];
  napas: number;
  pejam: number; pupil: number;
  lirik: [number, number];
};

export async function muatKucing(nama: Nama, jumlahBulu: number) {
  const ciri = CIRI[nama], MATA = new THREE.Vector3(...ciri.mata), JARI_MATA = ciri.jariMata;
  const res = await fetch(`/model/${nama}.bin`);
  if (!res.ok) throw new Error(`Model tidak termuat (${res.status})`);
  const b = await res.arrayBuffer();
  const [nv, ni] = new Uint32Array(b, 0, 2);
  let o = 8;
  const ambil = <T,>(C: new (b: ArrayBuffer, o: number, n: number) => T, n: number, ukuran: number) => { const a = new C(b, o, n); o += n * ukuran; return a; };
  const pos = ambil(Float32Array, nv * 3, 4), nor = ambil(Int8Array, nv * 4, 1), flow = ambil(Int8Array, nv * 4, 1);
  const col = ambil(Uint8Array, nv * 4, 1), w = ambil(Uint8Array, nv * 4, 1), fur = ambil(Uint8Array, nv * 4, 1), idx = ambil(Uint32Array, ni, 4);

  const uniforms = {
    uKepala: { value: new THREE.Vector3() }, uGeser: { value: new THREE.Vector3() }, uTelinga: { value: new THREE.Vector4() },
    uEkor: { value: new THREE.Vector3() }, uKaki: { value: new THREE.Vector4() }, uSiku: { value: SIKU.clone() }, uTapak: { value: PERGELANGAN.clone() }, uNapas: { value: 0 },
    uElus: { value: new THREE.Vector3(0, -999, 0) }, uArahElus: { value: new THREE.Vector3() }, uKuatElus: { value: 0 }, uWaktu: { value: 0 },
  };
  const grup = new THREE.Group();
  grup.scale.setScalar(ciri.skala);

  // ---- kulit
  const kulitWarna = new Float32Array(nv * 3);
  const pink = [0xc8, 0xa0, 0x92];
  for (let i = 0; i < nv; i++) {
    const L = fur[i * 4] / 255, t = L > 0.02 ? 0.12 + 0.12 * (1 - L) : 0, ao = 1 - (col[i * 4 + 3] / 255) * 0.6;
    for (let k = 0; k < 3; k++) kulitWarna[i * 3 + k] = linear[Math.round(col[i * 4 + k] * (1 - t) + pink[k] * t)] * ao * (L > 0.3 ? 0.97 : 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 4, true));
  g.setAttribute("aW", new THREE.BufferAttribute(w, 4, true));
  g.setAttribute("aWarna", new THREE.BufferAttribute(kulitWarna, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  const kulit = new THREE.MeshStandardMaterial({ roughness: 0.72 });
  kulit.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nattribute vec4 aW; attribute vec3 aWarna; varying vec3 vWarna, vAsal;${GERAK}`)
      .replace("#include <beginnormal_vertex>", "asal = position; vec3 objectNormal = gerak(normal, aW, normal, true); vWarna = aWarna; vAsal = position;")
      .replace("#include <begin_vertex>", "vec3 transformed = gerak(position, aW, normal, false);");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWarna, vAsal;")
      .replace("#include <color_fragment>", "diffuseColor.rgb *= vWarna;")
      // Pori dan kerut halus kulit; hidung sedikit lembap
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(roughness, .3, smoothstep(1.9,1.2,distance(vAsal,vec3(0.,68.4,24.3))));")
      .replace("#include <normal_fragment_maps>", `vec3 pr = vAsal*4.6; vec3 riak = vec3(cos(pr.x+2.*sin(pr.y*.7))*sin(pr.z*1.3), sin(pr.y*1.2+1.7*cos(pr.z*.8))*cos(pr.x), cos(pr.z+1.4*sin(pr.x*.9))*sin(pr.y*1.1));
normal = normalize(normal + riak*.13*smoothstep(.6,.1,fwidth(pr.x)+fwidth(pr.y)));`);
  };
  const badan = new THREE.Mesh(g, kulit);
  badan.castShadow = true;
  badan.frustumCulled = false;
  const dalam = new THREE.MeshDepthMaterial();
  dalam.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nattribute vec4 aW;${GERAK}`)
      .replace("#include <begin_vertex>", "asal = position; vec3 transformed = gerak(position, aW, vec3(0.), false);");
  };
  badan.customDepthMaterial = dalam;
  grup.add(badan);

  // ---- helai bulu
  let benih = 7;
  const acak = () => { benih = (benih * 1664525 + 1013904223) >>> 0; return benih / 4294967296; };
  const luas = new Float64Array(ni / 3);
  let total = 0;
  for (let t = 0; t < ni / 3; t++) {
    const [a, b2, c] = [idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]];
    const ux = pos[b2 * 3] - pos[a * 3], uy = pos[b2 * 3 + 1] - pos[a * 3 + 1], uz = pos[b2 * 3 + 2] - pos[a * 3 + 2];
    const vx = pos[c * 3] - pos[a * 3], vy = pos[c * 3 + 1] - pos[a * 3 + 1], vz = pos[c * 3 + 2] - pos[a * 3 + 2];
    const A = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
    const L = (fur[a * 4] / 255) * 8;
    total += L > 0.2 ? A * (fur[a * 4 + 1] / 255) * (L < 3 ? 2.1 : 1) : 0;
    luas[t] = total;
  }
  const khusus: { p: number[]; n: number[]; d: number[]; L: number; lebar: number; warna: number[]; w: number[]; angkat: number }[] = [];
  // Kumis dan alis
  for (const s of [1, -1]) {
    for (let k = 0; k < 9; k++) {
      const r = Math.floor(k / 3), c = k % 3;
      khusus.push({ p: [s * (2.5 + ciri.kumis.geser + c * 0.9), 66.7 - r * 0.95, 24.6 - c * 1.1], n: [s * 0.75, 0, 0.66], d: [s * 0.95, 0.02 - r * 0.22 + acak() * 0.12, 0.1 - c * 0.18], L: ciri.kumis.L + acak() * ciri.kumis.ragam, lebar: ciri.kumis.lebar, warna: [235, 230, 220], w: [255, 128, 0, 0], angkat: 0.35 });
    }
    for (let k = 0; k < 3; k++) khusus.push({ p: [s * (5.4 + k * 0.9), 78.3, 15.2 - k * 0.5], n: [s * 0.2, 0.6, 0.75], d: [s * (0.2 + k * 0.25), 0.95, 0], L: 5 + acak() * 2.5, lebar: 0.07, warna: [230, 224, 212], w: [255, 128, 0, 0], angkat: 0.45 });
  }
  // Rambut halus yang jarang di dalam telinga
  for (let i = 0; i < nv; i++) {
    const e = (w[i * 4 + 1] - 128) / 127;
    if (Math.abs(e) > 0.02 && Math.abs(e) < 0.75 && fur[i * 4] === 0 && col[i * 4] > ciri.telinga.dari && col[i * 4] < ciri.telinga.sampai && nor[i * 4 + 2] > 20 && acak() < 0.22) {
      const s = Math.sign(e);
      khusus.push({ p: [...pos.subarray(i * 3, i * 3 + 3)], n: [nor[i * 4] / 127, nor[i * 4 + 1] / 127, nor[i * 4 + 2] / 127], d: [s * (0.35 + acak() * 0.6), 0.35 + acak() * 0.65, 0.15 + acak() * 0.25], L: 2 + acak() * 4.5, lebar: 0.085, warna: ciri.telinga.warna, w: [...w.subarray(i * 4, i * 4 + 4)], angkat: 0.4 });
    }
  }
  const N = jumlahBulu + khusus.length;
  const iPos = new Float32Array(N * 3), iNor = new Float32Array(N * 3), iArah = new Float32Array(N * 4), iWarna = new Float32Array(N * 3), iW = new Uint8Array(N * 4), iLain = new Float32Array(N * 2);
  khusus.forEach((h, j) => {
    iPos.set(h.p, j * 3); iNor.set(h.n, j * 3); iArah.set([...h.d.map((v) => v * h.L), h.lebar], j * 4);
    iWarna.set(h.warna.map((v) => linear[v]), j * 3); iW.set(h.w, j * 4); iLain.set([h.angkat * h.L, acak()], j * 2);
  });
  const gumpal = (x: number, y: number, z: number, f: number) => Math.sin(x * f + 1.7 * Math.sin(y * f * 0.7)) * Math.cos(z * f + 1.3 * Math.sin(x * f * 0.9 + y * f * 0.4));
  for (let j = khusus.length; j < N; j++) {
    const r = acak() * total;
    let lo = 0, hi = luas.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (luas[m] < r) lo = m + 1; else hi = m; }
    let u = acak(), v = acak(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const v3 = [idx[lo * 3], idx[lo * 3 + 1], idx[lo * 3 + 2]], bw = [1 - u - v, u, v];
    const p = [0, 0, 0], n = [0, 0, 0], d = [0, 0, 0], c = [0, 0, 0];
    let L = 0, ao = 0;
    for (let q = 0; q < 3; q++) {
      const i = v3[q], k = bw[q];
      for (let a = 0; a < 3; a++) { p[a] += pos[i * 3 + a] * k; n[a] += nor[i * 4 + a] * k / 127; d[a] += flow[i * 4 + a] * k / 127; c[a] += col[i * 4 + a] * k; }
      L += (fur[i * 4] / 255) * 8 * k; ao += (col[i * 4 + 3] / 255) * k;
    }
    L *= 0.7 + acak() * 0.55;
    const g1 = gumpal(p[0], p[1], p[2], 0.95), g2 = gumpal(p[2] + 5, p[0], p[1] + 9, 1.1), kacau = L > 3 ? 0.3 : 0.16;
    d[0] += (g1 * 0.8 + (acak() - 0.5)) * kacau; d[1] += (acak() - 0.5) * kacau * 0.6; d[2] += (g2 * 0.8 + (acak() - 0.5)) * kacau;
    const terang = (0.93 + acak() * 0.12) * (1 - ao * 0.5);
    iPos.set(p, j * 3); iNor.set(n, j * 3); iArah.set([d[0] * L, d[1] * L, d[2] * L, 0.13 + Math.min(L, 6) * 0.036], j * 4);
    iWarna.set(c.map((x) => linear[Math.round(x)] * terang), j * 3);
    const tengah = v3[0]; iW.set(w.subarray(tengah * 4, tengah * 4 + 4), j * 4);
    iLain.set([L * (0.19 + acak() * 0.17 + g2 * 0.06), acak()], j * 2);
  }
  const bayang = { tBayang: { value: null as THREE.Texture | null }, uMatriks: { value: new THREE.Matrix4() } };
  const h = new THREE.InstancedBufferGeometry();
  h.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -0.9, 0.35, 0, 0.9, 0.35, 0, -0.62, 0.7, 0, 0.62, 0.7, 0, 0, 1, 0], 3));
  h.setAttribute("normal", new THREE.Float32BufferAttribute(new Float32Array(21).fill(1), 3));
  h.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6]);
  h.setAttribute("iPos", new THREE.InstancedBufferAttribute(iPos, 3));
  h.setAttribute("iNor", new THREE.InstancedBufferAttribute(iNor, 3));
  h.setAttribute("iArah", new THREE.InstancedBufferAttribute(iArah, 4));
  h.setAttribute("iWarna", new THREE.InstancedBufferAttribute(iWarna, 3));
  h.setAttribute("aW", new THREE.InstancedBufferAttribute(iW, 4, true));
  h.setAttribute("iLain", new THREE.InstancedBufferAttribute(iLain, 2));
  h.instanceCount = N;
  const bahanBulu = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  bahanBulu.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms, bayang);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
attribute vec3 iPos, iNor, iWarna; attribute vec4 iArah, aW; attribute vec2 iLain; varying vec3 vWarna, vUrat; varying vec2 vSinar;
precision highp sampler2DShadow; uniform sampler2DShadow tBayang; uniform mat4 uMatriks;
uniform vec3 uSiku, uTapak, uElus, uArahElus; uniform float uKuatElus, uWaktu;${GERAK}`)
      .replace("#include <beginnormal_vertex>", `
float t = position.y;
asal = iPos;
vec3 akar = gerak(iPos, aW, iNor, false);
vec3 nn = normalize(gerak(iNor, aW, iNor, true));
vec3 ar = gerak(iArah.xyz, aW, iNor, true);
float panjang = length(ar);
float dekat = exp(-dot(akar-uElus, akar-uElus)/90.)*uKuatElus;
float angkat = iLain.x*(1.-.75*dekat);
ar = mix(ar, uArahElus*panjang, dekat*.75);
// Bulu dada dan bahu tersibak oleh lengan yang terangkat
if(uKaki.y>.02 && aW.w<.95 && aW.x<.5){
  vec3 ruas=uTapak-uSiku, pj=akar+ar*.5-uSiku; pj-=ruas*clamp(dot(pj,ruas)/dot(ruas,ruas),0.,1.);
  float tekan=(1.-smoothstep(3.5,9.,length(pj)))*min(1.,uKaki.y*1.4); pj-=nn*dot(pj,nn);
  ar=mix(ar,normalize(pj+ar*.25+vec3(0.,1e-4,0.))*panjang,tekan*.7); angkat*=1.-.55*tekan;
}
ar += vec3(sin(uWaktu*1.1+iPos.y*.12+iLain.y*3.), 0., cos(uWaktu*.9+iPos.x*.15))*panjang*.018;
vec3 titik = akar + nn*angkat*(t*1.5-.5*t*t) + ar*(.55*t+.45*t*t);
vec3 singgung = normalize(nn*angkat*(1.5-t) + ar*(.55+.9*t));
vec3 mata = normalize((inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz - titik);
vec3 sisi = normalize(cross(singgung, mata));
titik += sisi*position.x*iArah.w*(1.-t*.55)*.5;
vec3 objectNormal = normalize(nn + mata*.15);
vWarna = iWarna*mix(.66,1.12,t); vUrat = normalize(normalMatrix*singgung);
// Bayangan dibaca sekali per helai, sedikit di luar kulit, supaya helai tidak saling menggelapkan
vec3 bs = (uMatriks*modelMatrix*vec4(akar + nn*3.2, 1.)).xyz; float sinar = 0.;
for(int i=0;i<4;i++) sinar += texture(tBayang, vec3(bs.xy + (vec2(i&1, i>>1)-.5)*.0032, bs.z-.0016));
vSinar = vec2(sinar*.25, t);`)
      .replace("#include <begin_vertex>", "vec3 transformed = titik;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWarna, vUrat; varying vec2 vSinar;")
      .replace("#include <envmap_fragment>", "")
      .replace("#include <color_fragment>", "diffuseColor.rgb *= vWarna;")
      .replace("#include <normal_fragment_maps>", "normal = normalize(vNormal);")
      // Kilau helai rambut: dua pantulan memanjang, hanya di bagian yang terkena matahari
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{ vec3 V = normalize(vViewPosition), H = normalize(directionalLights[0].direction + V), U = normalize(vUrat);
  float kena = vSinar.x*clamp(reflectedLight.directDiffuse.g/max(diffuseColor.g*directionalLights[0].color.g*.3183, 1e-4), 0., 1.), a = dot(U + normal*.12, H), b = dot(U - normal*.16, H);
  float lu = dot(U, directionalLights[0].direction); reflectedLight.directDiffuse *= vSinar.x*(.5 + .5*sqrt(max(0., 1.-lu*lu)))*mix(.36, 1.02, vSinar.y);
  reflectedLight.directDiffuse += directionalLights[0].color*kena*(.005*pow(sqrt(max(0.,1.-a*a)), 90.) + vWarna*.028*pow(sqrt(max(0.,1.-b*b)), 26.)); }
#endif`);
  };
  const bulu = new THREE.Mesh(h, bahanBulu);
  bulu.frustumCulled = false;
  grup.add(bulu);

  // ---- mata dan kelopak, ikut kepala
  const kepala = new THREE.Group();
  kepala.rotation.order = "YXZ";
  grup.add(kepala);
  const uPupil = { value: 0.5 }, uIris = { value: ciri.iris.map((v) => new THREE.Vector3(...v)) };
  const bahanMata = new THREE.MeshPhysicalMaterial({ roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04 });
  bahanMata.onBeforeCompile = (s) => {
    s.uniforms.uPupil = uPupil; s.uniforms.uIris = uIris;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = normalize(position);");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vP; uniform float uPupil; uniform vec3 uIris[2];")
      .replace("#include <color_fragment>", `
float a = acos(clamp(vP.z,-1.,1.)); float pu = length(vec2(vP.x*1.22, vP.y)); float sudut = atan(vP.y, vP.x);
float serat = .5+.5*sin(sudut*46.+sin(sudut*13.)*2.);
vec3 iris = mix(uIris[0], uIris[1], smoothstep(uPupil,.9,pu))*(.8+.35*serat);
vec3 c = mix(vec3(.004), iris, smoothstep(uPupil-.05, uPupil+.05, pu));
c = mix(c, vec3(.03,.02,.018), smoothstep(.98,1.2,a));
diffuseColor.rgb = c;`)
      .replace("#include <opaque_fragment>", `
vec3 nk = normalize(vNormal);
outgoingLight = outgoingLight*.45 + vec3(1.,.97,.92)*(.35*smoothstep(.978,.988,dot(nk,normalize(vec3(-.34,.42,.84)))) + .08*smoothstep(.985,.995,dot(nk,normalize(vec3(.36,-.28,.89)))));
#include <opaque_fragment>`);
  };
  const bolaG = new THREE.SphereGeometry(JARI_MATA, 40, 28);
  const lidG = new THREE.SphereGeometry(JARI_MATA + 0.07, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  const lidC = new Float32Array(lidG.attributes.position.count * 3);
  for (let i = 0; i < lidG.attributes.position.count; i++) {
    const t = THREE.MathUtils.smoothstep(lidG.attributes.position.getY(i) / JARI_MATA, 0.13, 0.3);
    const a = ciri.tepiLid, z = ciri.lid;
    for (let k = 0; k < 3; k++) lidC[i * 3 + k] = linear[Math.round(a[k] + (z[k] - a[k]) * t)];
  }
  lidG.setAttribute("color", new THREE.BufferAttribute(lidC, 3));
  const bahanLid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
  // Bulu pendek di kelopak, rebah dari pangkal ke tepi
  const buluLid = (warna: number[]) => {
    const n = 1500, a = [new Float32Array(n * 3), new Float32Array(n * 3), new Float32Array(n * 4), new Float32Array(n * 3), new Uint8Array(n * 4), new Float32Array(n * 2)], R = JARI_MATA + 0.07;
    for (let j = 0; j < n; j++) {
      const y = 0.42 + acak() * 0.58, f = acak() * Math.PI * 2, r2 = Math.sqrt(1 - y * y), L = 0.45 + acak() * 0.4, t = 0.86 + acak() * 0.14;
      a[0].set([Math.cos(f) * r2 * R, y * R, Math.sin(f) * r2 * R], j * 3); a[1].set([Math.cos(f) * r2, y, Math.sin(f) * r2], j * 3);
      a[2].set([Math.cos(f) * y * L, -r2 * L, Math.sin(f) * y * L, 0.2], j * 4); a[3].set(warna.map((v) => linear[v] * t), j * 3); a[4].set([0, 128, 0, 0], j * 4); a[5].set([L * 0.2, acak()], j * 2);
    }
    const G = new THREE.InstancedBufferGeometry(); G.setIndex(h.index); G.setAttribute("position", h.attributes.position); G.setAttribute("normal", h.attributes.normal);
    (["iPos", "iNor", "iArah", "iWarna", "aW", "iLain"] as const).forEach((nama, i) => G.setAttribute(nama, new THREE.InstancedBufferAttribute(a[i], [3, 3, 4, 3, 4, 2][i], i === 4)));
    G.instanceCount = n; const m = new THREE.Mesh(G, bahanBulu); m.frustumCulled = false; return m;
  };
  const mata = [1, -1].map((s) => {
    const m = new THREE.Group();
    m.position.set(MATA.x * s, MATA.y, MATA.z).sub(LEHER);
    m.rotation.set(0, s * 0.3, s * 0.2);
    const bola = new THREE.Mesh(bolaG, bahanMata), atas = new THREE.Mesh(lidG, bahanLid), bawah = new THREE.Mesh(lidG, bahanLid);
    const putar = new THREE.Group(); putar.rotation.z = Math.PI; putar.add(bawah);
    atas.add(buluLid(ciri.buluLid[0])); bawah.add(buluLid(ciri.buluLid[1]));
    m.add(bola, atas, putar); kepala.add(m);
    return { grup: m, bola, atas, bawah, s };
  });

  // ---- bentuk kasar untuk sentuhan
  const taktampak = new THREE.MeshBasicMaterial({ visible: false });
  const sentuh: THREE.Mesh[] = [];
  const kasar = (r: number, x: number, y: number, z: number, ke: THREE.Object3D, bagian: string, sy = 1) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), taktampak); m.position.set(x, y, z); m.scale.y = sy; m.userData.bagian = bagian; ke.add(m); sentuh.push(m);
  };
  kasar(15.5, 0, 12, 4, kepala, "kepala"); kasar(8, 14, 27, -1, kepala, "kepala", 1.3); kasar(8, -14, 27, -1, kepala, "kepala", 1.3);
  kasar(16, 0, 46, 0, grup, "badan", 1.1); kasar(21, 0, 25, -13, grup, "badan", 1.1); kasar(11, 13, 8, 0, grup, "badan"); kasar(11, -13, 8, 0, grup, "badan");

  // Letak telapak kanan setelah semua sendinya menekuk, dalam sumbu tubuh
  const kaki = { matriks: new THREE.Matrix4(), siku: uniforms.uSiku.value, pergelangan: uniforms.uTapak.value, telapak: new THREE.Vector3() }, mR = new THREE.Matrix4(), eR = new THREE.Euler(0, 0, 0, "YXZ");
  const sendi = (c: THREE.Vector3, x: number, y = 0) => { mR.makeRotationFromEuler(eR.set(-x, y, 0)); kaki.matriks.multiply(mT.makeTranslation(c)).multiply(mR).multiply(mT.makeTranslation(-c.x, -c.y, -c.z)); }, mT = new THREE.Matrix4();
  const aturKaki = ([b, s, p, a]: Sikap["kaki"]) => {
    uniforms.uKaki.value.set(b, s, p, a); kaki.matriks.identity();
    sendi(BAHU, b, a); kaki.siku.copy(SIKU).applyMatrix4(kaki.matriks);
    sendi(SIKU, s); kaki.pergelangan.copy(PERGELANGAN).applyMatrix4(kaki.matriks);
    sendi(PERGELANGAN, p); kaki.telapak.set(-7.8, 0.4, 11.4).applyMatrix4(kaki.matriks);
  };

  return {
    nama, skala: ciri.skala, pupil: ciri.pupil, kelopak: ciri.kelopak, kaki, bayang, grup, kepala, sentuh, bulu, penuh: N, uniforms,
    atur(s: Sikap) {
      uniforms.uKepala.value.set(s.toleh, s.tunduk, s.miring); uniforms.uGeser.value.copy(s.geser);
      uniforms.uTelinga.value.set(...s.telinga); uniforms.uEkor.value.set(...s.ekor); aturKaki(s.kaki); uniforms.uNapas.value = s.napas;
      kepala.position.copy(LEHER).add(s.geser); kepala.rotation.set(s.tunduk, s.toleh, s.miring);
      uPupil.value = s.pupil;
      for (const m of mata) {
        m.bola.rotation.set(s.lirik[1], s.lirik[0] - m.s * 0.2, 0);
        m.grup.scale.z = 1 - 0.2 * s.pejam; // kelopak yang menutup rata dengan wajah
        m.atas.rotation.x = THREE.MathUtils.lerp(-1.3, 0.24, s.pejam);
        m.bawah.rotation.x = THREE.MathUtils.lerp(-1.1, -0.28, s.pejam);
      }
    },
  };
}
export type Model = Awaited<ReturnType<typeof muatKucing>>;
