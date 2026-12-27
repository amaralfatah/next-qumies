import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { buatDesain } from "./desain";
import { FOTO, buatFoto } from "./foto";
import type { Nama } from "./qumies";
import type { Pabrik } from "./bahan";
import { FASE } from "./lensa";

const kanvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")!] as const; };
const tekstur = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const bunga = (x: CanvasRenderingContext2D, px: number, py: number, r: number, warna: string, inti: string, n = 5, putar = 0) => {
  x.save(); x.translate(px, py); x.rotate(putar); x.fillStyle = warna;
  for (let i = 0; i < n; i++) { x.rotate((Math.PI * 2) / n); x.beginPath(); x.ellipse(0, -r * 0.62, r * 0.34, r * 0.5, 0, 0, 7); x.fill(); }
  x.fillStyle = inti; x.beginPath(); x.arc(0, 0, r * 0.24, 0, 7); x.fill(); x.restore();
};
const smooth = (v: number) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };
export const MEJA = { x: -14, z: 12, w: 322, d: 200 };
export const TABLET = { x: -96, z: -14, putar: 0.42, w: 97, h: 70 };

// Lampu kamar yang lembut dari atas, agak di depan kanan, seperti di foto-foto Qumies
const ARAH_SURYA = new THREE.Vector3(170, 400, 300).normalize(), TUJU_SURYA = new THREE.Vector3(-8, 24, 4);
const JENDELA = { x: 420, z: 186, y: 292, w: 150, h: 196 };

export function buatRuang(scene: THREE.Scene, pabrik: Pabrik, kecil: boolean) {
  // Meja lantai: garis biru kelabu dengan tepi putih
  const bentuk = (w: number, d: number, r: number) => { const s = new THREE.Shape(); s.moveTo(-w / 2 + r, -d / 2); s.lineTo(w / 2 - r, -d / 2); s.absarc(w / 2 - r, -d / 2 + r, r, -Math.PI / 2, 0); s.lineTo(w / 2, d / 2 - r); s.absarc(w / 2 - r, d / 2 - r, r, 0, Math.PI / 2); s.lineTo(-w / 2 + r, d / 2); s.absarc(-w / 2 + r, d / 2 - r, r, Math.PI / 2, Math.PI); s.lineTo(-w / 2, -d / 2 + r); s.absarc(-w / 2 + r, -d / 2 + r, r, Math.PI, Math.PI * 1.5); return s; };
  const atasG = new THREE.ShapeGeometry(bentuk(MEJA.w - 7, MEJA.d - 7, 26), 24);
  const uv = atasG.attributes.uv, ps = atasG.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) / MEJA.w + 0.5, ps.getY(i) / MEJA.d + 0.5);
  const atas = new THREE.Mesh(atasG, new THREE.MeshStandardMaterial({ ...pabrik.buat("meja", MEJA.w, MEJA.d), normalScale: new THREE.Vector2(0.55, 0.55) }));
  atas.rotation.x = -Math.PI / 2; atas.position.set(MEJA.x, 0, MEJA.z); atas.receiveShadow = true;
  const tepi = new THREE.Mesh(new THREE.ExtrudeGeometry(bentuk(MEJA.w - 3, MEJA.d - 3, 28), { depth: 4, bevelSize: 1.5, bevelThickness: 1.2, bevelSegments: 4, curveSegments: 24 }), new THREE.MeshStandardMaterial({ color: "#e4e1da", roughness: 0.5 }));
  tepi.rotation.x = -Math.PI / 2; tepi.position.set(MEJA.x, -5.45, MEJA.z); tepi.castShadow = tepi.receiveShadow = true;
  scene.add(atas, tepi);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 74, 16), new THREE.MeshStandardMaterial({ color: "#d8d6d2", roughness: 0.4 })); k.position.set(MEJA.x + x * 125, -42, MEJA.z + z * 68); k.castShadow = true; scene.add(k); }

  // Karpet merah bermotif bunga
  const [ck, k] = kanvas(1024, 1024);
  k.fillStyle = "#7d1220"; k.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 26000; i++) { k.fillStyle = Math.random() < 0.5 ? "rgba(40,2,10,.22)" : "rgba(180,50,60,.13)"; k.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 3); }
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const px = x * 256 + (y % 2) * 128 + 64, py = y * 256 + 100;
    k.strokeStyle = "#c9a56a"; k.lineWidth = 7; k.beginPath(); k.moveTo(px - 90, py + 60); k.bezierCurveTo(px - 40, py - 40, px + 40, py + 100, px + 100, py - 10); k.stroke();
    bunga(k, px, py, 56, "#c9713a", "#f0dcae", 6, x); bunga(k, px + 92, py - 20, 30, "#e6cf9c", "#a2432c", 5, y); bunga(k, px - 88, py + 62, 26, "#d58f4a", "#f0dcae", 5, x + y);
  }
  const tk = tekstur(ck); tk.wrapS = tk.wrapT = THREE.RepeatWrapping; tk.repeat.set(3.4, 2.6);
  const karpet = new THREE.Mesh(new THREE.PlaneGeometry(1100, 800), new THREE.MeshStandardMaterial({ ...pabrik.buat("karpet", 1100, 800), map: tk }));
  karpet.rotation.x = -Math.PI / 2; karpet.position.set(0, -79, 60); karpet.receiveShadow = true; scene.add(karpet);

  // Dinding belakang dan dinding kanan berjendela
  const tembok = new THREE.MeshStandardMaterial({ ...pabrik.buat("tembok", 1, 1) });
  for (const t of [tembok.map, tembok.normalMap, tembok.roughnessMap]) t!.repeat.set(1 / 180, 1 / 180);
  const belakang = new THREE.Mesh(new THREE.PlaneGeometry(2400, 900), tembok); belakang.position.set(0, 370, -214); belakang.receiveShadow = true;
  const uvB = belakang.geometry.attributes.uv; for (let i = 0; i < uvB.count; i++) uvB.setXY(i, uvB.getX(i) * 2400, uvB.getY(i) * 900);
  const J = JENDELA, dindingS = new THREE.Shape([[-1100, -80], [214, -80], [214, 820], [-1100, 820]].map(([a, c]) => new THREE.Vector2(a, c)));
  dindingS.holes.push(new THREE.Path([[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([a, c]) => new THREE.Vector2(-J.z + (a * J.w) / 2, J.y + (c * J.h) / 2))));
  const kanan = new THREE.Mesh(new THREE.ExtrudeGeometry(dindingS, { depth: 22, bevelEnabled: false }), tembok); kanan.rotation.y = Math.PI / 2; kanan.position.x = J.x; kanan.castShadow = kanan.receiveShadow = true;
  scene.add(belakang, kanan);
  const kusen = new THREE.MeshStandardMaterial({ color: "#f1ece2", roughness: 0.45 }), bilah = (w: number, h: number, z: number, y: number) => { const b = new THREE.Mesh(new RoundedBoxGeometry(12, h, w, 2, 1.5), kusen); b.position.set(J.x + 8, y, z); b.castShadow = true; scene.add(b); };
  for (const k of [-1, 0, 1]) bilah(k ? 12 : 13, J.h + 12, J.z + (k * J.w) / 2, J.y);
  for (const k of [-1, -1 / 3, 1 / 3, 1]) bilah(J.w + 12, 12, J.z, J.y + (k * J.h) / 2);
  // Langit di luar jendela, dihitung dari hamburan Rayleigh dan Mie
  const langit = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.ShaderMaterial({ uniforms: { uArah: { value: ARAH_SURYA } }, toneMapped: false, vertexShader: "varying vec3 vP; void main(){ vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }",
    fragmentShader: `varying vec3 vP; uniform vec3 uArah; ${FASE} void main(){ vec3 r=normalize(vP-cameraPosition); float c=dot(r,uArah), m=1./(max(r.y,0.)+.12); vec3 bR=vec3(.058,.135,.331), bM=vec3(.05), tau=(bR+bM)*m, sinar=exp(-(bR+bM)*1.8)*22.; gl_FragColor=vec4(sinar*(bR*fRay(c)+bM*fMie(c,.76))/(bR+bM)*(1.-exp(-tau))+vec3(.35,.4,.45),1.); }` }));
  langit.rotation.y = -Math.PI / 2; langit.position.set(J.x + 160, 330, J.z); scene.add(langit);

  // Selimut biru berjahit: gembung di tiap kotak jahitan, dengan lipatan kain yang jatuh
  const [cs, sl] = kanvas(1024, 1024); sl.fillStyle = "#164466"; sl.fillRect(0, 0, 1024, 1024);
  const daun = (px: number, py: number, r: number, a: number, w: string) => { sl.save(); sl.translate(px, py); sl.rotate(a); sl.scale(r, r); sl.fillStyle = w; sl.beginPath(); sl.moveTo(0, 0); sl.bezierCurveTo(0.5, -0.55, 1.1, -0.35, 1.25, 0.1); sl.bezierCurveTo(1, -0.05, 0.6, 0.35, 0, 0); sl.fill(); sl.strokeStyle = "rgba(160,215,225,.35)"; sl.lineWidth = 0.035; sl.beginPath(); sl.moveTo(0.05, 0); sl.quadraticCurveTo(0.6, -0.25, 1.1, 0); sl.stroke(); sl.restore(); };
  for (let i = 0; i < 26; i++) {
    const px = ((i * 397) % 1024) + Math.random() * 40, py = ((i * 613) % 1024) + Math.random() * 40, a = Math.random() * 6.3, k = 70 + Math.random() * 50, tua = i % 3 === 0;
    sl.strokeStyle = tua ? "#1f5a7a" : "#2a7290"; sl.lineWidth = 7; sl.beginPath(); for (let t = 0; t < 1; t += 0.04) { const b = a + t * 4.4, r = k * (1.25 - t); sl.lineTo(px + Math.cos(b) * r, py + Math.sin(b) * r); } sl.stroke();
    for (let j = 0; j < 6; j++) { const b = a + j * 0.75, r = k * (1.25 - j * 0.17); daun(px + Math.cos(b) * r, py + Math.sin(b) * r, k * (0.62 - j * 0.05), b + 0.5, tua ? "#1f5677" : j % 2 ? "#2b7690" : "#256883"); }
    bunga(sl, px, py, k * 0.42, tua ? "#28678a" : "#3a879c", "#7db4be", 7, a);
  }
  const SW = 900, SH = 620, gs = new THREE.PlaneGeometry(SW, SH, 180, 124), pS = gs.attributes.position, nS = gs.attributes.normal, vS = new THREE.Vector3();
  const lipatan = (x: number, y: number) => Math.sin(x * 0.017 + Math.sin(y * 0.006) * 1.4) * 9 + Math.sin(x * 0.043 + y * 0.008) * 3.4;
  for (let i = 0; i < pS.count; i++) { const a = pS.getX(i), c = pS.getY(i); pS.setZ(i, lipatan(a, c)); vS.set(lipatan(a - 1, c) - lipatan(a + 1, c), lipatan(a, c - 1) - lipatan(a, c + 1), 2).normalize(); nS.setXYZ(i, vS.x, vS.y, vS.z); }
  const ts = tekstur(cs); ts.wrapS = ts.wrapT = THREE.MirroredRepeatWrapping; ts.repeat.set(SW / 200, SH / 200);
  const satin = new THREE.MeshStandardMaterial({ ...pabrik.buat("satin", SW, SH), map: ts, normalScale: new THREE.Vector2(0.5, 0.5) });
  // Gembung di antara jahitan dihitung per piksel supaya garis jahitnya halus dari dekat
  satin.onBeforeCompile = (h) => {
    h.vertexShader = h.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vKain;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvKain = position.xy;");
    h.fragmentShader = h.fragmentShader.replace("#include <common>", `#include <common>
varying vec2 vKain; uniform mat3 normalMatrix;
float jahit(vec2 p){ float c=p.y+sin(p.x*.021)*5., k=.04829; float g=sqrt(abs(sin((p.x+c)*k)*sin((p.x-c)*k))+.006); return g + .035*sin(p.x*.23+2.*sin(p.y*.17))*sin(p.y*.19)*(1.-g); }`)
      .replace("#include <color_fragment>", "#include <color_fragment>\nfloat gembung = jahit(vKain); diffuseColor.rgb *= mix(.3, 1.06, smoothstep(.06, .8, gembung));")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
vec2 lereng = (vec2(jahit(vKain+vec2(.9,0.)), jahit(vKain+vec2(0.,.9)))-gembung)/.9*13.;
normal = normalize(normal - normalMatrix*vec3(lereng, 0.));`);
  };
  const selimut = new THREE.Mesh(gs, satin); selimut.position.set(-10 - SW / 2, 230, -192); selimut.receiveShadow = true; scene.add(selimut);

  // Tirai putih bermotif kecil
  const [ct, d] = kanvas(512, 512); d.fillStyle = "#efeae2"; d.fillRect(0, 0, 512, 512); d.fillStyle = "#8b8d95";
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const a = x * 64 + (y % 2) * 32 + 8, c = y * 64 + 16; d.beginPath(); d.moveTo(a, c); d.lineTo(a + 22, c); d.lineTo(a + 11, c + 19); d.fill(); }
  const TW = 236, TH = 620, gt = new THREE.PlaneGeometry(TW, TH, kecil ? 130 : 220, 40), pT = gt.attributes.position, wT = new Float32Array(pT.count * 3);
  for (let i = 0; i < pT.count; i++) { const a = pT.getX(i), c = pT.getY(i), f = (a * Math.PI * 2) / 33 + Math.sin(c * 0.007) * 0.7 + Math.sin(a * 0.05) * 0.9, v = Math.sin(f); pT.setXYZ(i, a + Math.cos(f) * 2.6, c, v * (10 + Math.sin(a * 0.09) * 3) + Math.sin(f * 0.5) * 4); const g = 0.5 + 0.5 * smooth(v * 0.5 + 0.5); wT.set([g, g * 0.985, g * 0.96], i * 3); }
  gt.setAttribute("color", new THREE.BufferAttribute(wT, 3)); gt.computeVertexNormals();
  const tt = tekstur(ct); tt.wrapS = tt.wrapT = THREE.RepeatWrapping; tt.repeat.set((TW * 1.5) / 118, TH / 118);
  const tirai = new THREE.Mesh(gt, new THREE.MeshStandardMaterial({ ...pabrik.buat("kain", TW * 1.5, TH), map: tt, vertexColors: true, side: THREE.DoubleSide })); tirai.position.set(296, 230, -186); tirai.receiveShadow = true; scene.add(tirai);

  // iPad dengan penyangga
  const tablet = new THREE.Group();
  const [cl, layar] = kanvas(768, 552);
  const tl = tekstur(cl); tl.generateMipmaps = false; tl.minFilter = THREE.LinearFilter;
  const casing = new THREE.Mesh(new RoundedBoxGeometry(TABLET.w, TABLET.h, 3, 4, 1.4), new THREE.MeshStandardMaterial({ color: "#1b1d21", roughness: 0.32, metalness: 0.55 })); casing.castShadow = true;
  const muka = new THREE.Mesh(new THREE.PlaneGeometry(TABLET.w - 5, TABLET.h - 5), new THREE.MeshBasicMaterial({ map: tl, color: new THREE.Color().setScalar(0.84) })); muka.position.z = 1.56;
  // Kaca di atas layar: hanya menambah pantulan ruangan
  const kaca = new THREE.Mesh(new THREE.PlaneGeometry(TABLET.w - 2.6, TABLET.h - 2.6), new THREE.MeshPhysicalMaterial({ color: 0, roughness: 0.09, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: 0.8 })); (kaca.material as THREE.Material).onBeforeCompile = (h) => { h.fragmentShader = h.fragmentShader.replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.directSpecular = vec3(0.);"); }; kaca.position.z = 1.7;
  tablet.add(casing, muka, kaca); tablet.position.set(TABLET.x, TABLET.h / 2 - 1.2, TABLET.z); tablet.rotation.set(-0.24, TABLET.putar, 0, "YXZ");
  const sangga = new THREE.Mesh(new RoundedBoxGeometry(60, 44, 1.6, 2, 0.7), new THREE.MeshStandardMaterial({ color: "#8f949b", roughness: 0.6 })); sangga.position.set(0, -14, -11); sangga.rotation.x = 0.52; sangga.castShadow = true; tablet.add(sangga);
  scene.add(tablet);
  const cahayaLayar = new THREE.PointLight("#c9deea", 900, 170, 1.7); cahayaLayar.position.set(-68, 42, 26); scene.add(cahayaLayar);

  // Papan ketik merah muda pucat
  const ketik = new THREE.Group(), plastik = pabrik.buat("plastik", 14, 14);
  const alas = new THREE.Mesh(new RoundedBoxGeometry(94, 3, 37, 4, 1.4), new THREE.MeshStandardMaterial({ ...plastik, color: "#e6e2e6" })); alas.castShadow = alas.receiveShadow = true; ketik.add(alas);
  const baris = [13, 13, 12, 11], tuts = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 1.5, 6, 2, 0.35), new THREE.MeshStandardMaterial({ ...plastik, color: "#e9c3cd" }), 49 + 5), M = new THREE.Matrix4(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), V = new THREE.Vector3();
  let i = 0; const taruh = (x: number, z: number, w: number) => tuts.setMatrixAt(i++, M.compose(V.set(x, 2, z), Q, S.set(w, 1, 1)));
  baris.forEach((n, r) => { const w = 88 / n; for (let c = 0; c < n; c++) taruh(-44 + w * (c + 0.5), -13 + r * 6.8, w - 0.9); });
  [[-37, 13], [-24, 11], [0, 33], [24, 11], [37, 13]].forEach(([x, w]) => taruh(x, 14.2, w)); tuts.castShadow = true; tuts.receiveShadow = true; ketik.add(tuts);
  const [ch, hf] = kanvas(1504, 592), HURUF = ["`1234567890-=", "⇥QWERTYUIOP[]", "⇪ASDFGHJKL;'", "⇧ZXCVBNM,./"]; hf.fillStyle = "#6d5a62"; hf.font = "600 30px system-ui, sans-serif"; hf.textBaseline = "middle";
  HURUF.forEach((b, r) => [...b].forEach((h, c) => { const w = 88 / b.length; hf.fillText(h, (47 - 44 + w * c + 1.7) * 16, (18.5 - 13 + r * 6.8 - 0.9) * 16); }));
  const cetak = new THREE.Mesh(new THREE.PlaneGeometry(94, 37), new THREE.MeshStandardMaterial({ map: tekstur(ch), transparent: true, depthWrite: false, roughness: 0.6 })); cetak.rotation.x = -Math.PI / 2; cetak.position.y = 2.79; ketik.add(cetak);
  ketik.position.set(-88, 1.6, 66); ketik.rotation.y = 0.2; scene.add(ketik);

  // Kartu catatan
  const [cc, c] = kanvas(256, 384); c.fillStyle = "#f3efe2"; c.fillRect(0, 0, 256, 384); c.strokeStyle = "#77736a"; c.lineWidth = 2;
  for (let y = 34; y < 370; y += 34) { c.strokeRect(20, y - 14, 16, 16); c.beginPath(); c.moveTo(50, y + 2); c.lineTo(234, y + 2); c.stroke(); }
  const sisi = new THREE.MeshStandardMaterial({ color: "#e6e0cf", roughness: 0.9 }), kartu = new THREE.Mesh(new THREE.BoxGeometry(34, 3.4, 51), [sisi, sisi, new THREE.MeshStandardMaterial({ map: tekstur(cc), roughness: 0.9 }), sisi, sisi, sisi]);
  kartu.position.set(98, 1.7, 26); kartu.rotation.y = -0.42; kartu.castShadow = kartu.receiveShadow = true; scene.add(kartu);

  // Bola benang
  class Lilitan extends THREE.Curve<THREE.Vector3> {
    getPoint(t: number, o = new THREE.Vector3()) { // Tiap gulungan: beberapa putaran sejajar, lalu arah lilitnya berganti
      const g = Math.min(8, Math.floor(t * 9)), u = t * 9 - g, a = u * Math.PI * 2 * 9, z = (u - 0.5) * 8.4 + Math.sin(a * 0.5) * 0.12, r = Math.sqrt(Math.max(1, 5.55 ** 2 - z * z)) + g * 0.055 + 0.05 * Math.sin(a * 1.7);
      return o.set(Math.cos(a) * r, Math.sin(a) * r, z).applyEuler(putarBenang.set(g * 1.23, g * 2.05 + 0.4, 0));
    }
  }
  const putarBenang = new THREE.Euler(), lilitan = new Lilitan(); lilitan.arcLengthDivisions = 6000;
  const wol = new THREE.MeshStandardMaterial(pabrik.buat("wol", 2150, 2.6));
  const bola = new THREE.Mesh(new THREE.TubeGeometry(lilitan, kecil ? 2600 : 4200, 0.5, 7), wol); bola.castShadow = bola.receiveShadow = true;
  const isi = new THREE.Mesh(new THREE.SphereGeometry(5.5, 32, 24), new THREE.MeshStandardMaterial({ color: "#5c1220", roughness: 1 })); isi.castShadow = true; bola.add(isi); scene.add(bola);

  // Cahaya
  const lampu = new THREE.DirectionalLight("#fff5ec", 1.75); lampu.target.position.copy(TUJU_SURYA); lampu.position.copy(TUJU_SURYA).addScaledVector(ARAH_SURYA, 760); lampu.castShadow = true;
  lampu.shadow.mapSize.setScalar(kecil ? 2048 : 4096); Object.assign(lampu.shadow.camera, { left: -330, right: 330, top: 300, bottom: -260, near: 20, far: 1500 }); lampu.shadow.bias = -0.0004; lampu.shadow.normalBias = 0.7; lampu.shadow.radius = kecil ? 5 : 10;
  scene.add(lampu, lampu.target);
  return { lampu, tablet, muka, bola, layar, tl, kanvasLayar: cl };
}

// ---- layar iPad: desain di Canva, lalu foto kucing yang sedang tampil satu per satu
export function buatLayar(x: CanvasRenderingContext2D, W: number, H: number) {
  const pusat = { x: 0.5, y: 0.5 }, desain = buatDesain(x, W, H, pusat), foto = buatFoto(x, W, H); let ke = -1;
  return {
    pusat,
    /** Pindah ke layar berikutnya. Mengembalikan nomor fotonya, atau -1 untuk Canva */
    ganti(hadir: Nama[]) { do ke++; while (ke < FOTO.length && !FOTO[ke].siapa.some((n) => hadir.includes(n))); if (ke >= FOTO.length) ke = -1; if (ke >= 0) { foto.buka(ke); pusat.x = 0.68; pusat.y = 0.5; } return ke; },
    gambar(dt: number) { if (ke >= 0) return foto.gambar(dt); desain(dt); return true; },
  };
}
