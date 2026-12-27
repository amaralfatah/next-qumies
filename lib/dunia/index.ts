import * as THREE from "three";
import { muatQumies, type Sikap } from "./qumies";
import { buatRuang, buatLayar, MEJA, TABLET } from "./ruang";
import { buatSuara } from "./suara";
import { cahayaRuangan, pabrikBahan } from "./bahan";
import { buatLensa } from "./lensa";
import { buatDebu } from "./debu";

export type Kabar = { mendengkur?: boolean; menepuk?: boolean; foto?: number; intip?: number; tos?: "siap" | "kena" | "selesai" };
const { clamp, damp, lerp, smoothstep } = THREE.MathUtils;
const PIJAK = new THREE.Vector3(12, 0, -6), HADAP = -0.3, R_BOLA = 6.4;

export async function mulai(kanvas: HTMLCanvasElement, kabari: (k: Kabar) => void) {
  const kecil = matchMedia("(pointer: coarse)").matches || innerWidth < 700;
  const tenang = matchMedia("(prefers-reduced-motion: reduce)");
  const renderer = new THREE.WebGLRenderer({ canvas: kanvas, antialias: false, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 0.84;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#cfc7bd");
  const kamera = new THREE.PerspectiveCamera(30, 1, 10, 1500);
  const pabrik = pabrikBahan(renderer, kecil ? 512 : 1024), cahaya = cahayaRuangan(renderer); scene.environment = cahaya.texture; scene.environmentIntensity = 1.45;
  const ruang = buatRuang(scene, pabrik, kecil), suara = buatSuara();
  const lensa = buatLensa(renderer, ruang.lampu, kecil), debu = buatDebu(renderer, ruang.lampu, kecil ? 36 : 56, kecil); scene.add(debu.titik);
  let q: Awaited<ReturnType<typeof muatQumies>>;
  try { q = await muatQumies(kecil ? 62000 : 125000); } catch (e) { renderer.dispose(); throw e; }
  q.grup.position.copy(PIJAK); q.grup.rotation.y = HADAP; scene.add(q.grup); q.grup.updateMatrixWorld(true);
  const layar = buatLayar(ruang.layar, ruang.kanvasLayar.width, ruang.kanvasLayar.height);

  const tampung = new THREE.Vector3();
  // ---- kamera: seret latar untuk melihat dari sisi lain
  let putar = 0, putarT = 0, naik = 0, naikT = 0, dekat = 1, dekatT = 1;
  // Setelah layar iPad diganti, kamera melirik ke iPad sebentar supaya seluruh layarnya terlihat
  const LAMA_INTIP = 7; let intip = 0, intipSampai = -99, geserIntip = 0, sisaLalu = 0;
  const pusat = new THREE.Vector3(), aturKamera = () => {
    const a = kamera.aspect, tegak = a < 1, jarak = (tegak ? clamp(262 / a, 330, 520) * 0.92 : clamp(395 / Math.max(a, 1), 268, 395)) * dekat;
    pusat.set(tegak ? -4 : -30, tegak ? 38 : 45, 4);
    pusat.lerp(tampung.set(PIJAK.x - 4, 60, 4), clamp((1 - dekat) * 2, 0, 1));
    geserIntip = Math.min(0, TABLET.x - 50 + jarak * 0.268 * a - pusat.x); pusat.x += geserIntip * intip;
    const y = 0.1 + putar, p = 0.2 + naik;
    kamera.position.set(pusat.x + Math.sin(y) * Math.cos(p) * jarak, pusat.y + Math.sin(p) * jarak, pusat.z + Math.cos(y) * Math.cos(p) * jarak); kamera.lookAt(pusat);
  };
  let rinci = 1, tertutup = 0;
  const ukur = () => { const r = kanvas.getBoundingClientRect(); renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(2.9e6 / Math.max(1, r.width * r.height))) * rinci); renderer.setSize(r.width, r.height, false); lensa.ukuran(kanvas.width, kanvas.height); debu.tinggi(kanvas.height); kamera.aspect = r.width / Math.max(1, r.height); kamera.clearViewOffset(); kamera.updateProjectionMatrix(); const pose = [putar, naik, dekat, intip]; putar = naik = intip = 0; dekat = 1; aturKamera();
    // Kalau tombol menutupi kaki Qumies, geser gambarnya naik secukupnya
    kamera.updateMatrixWorld(); const kaki = 0.5 - tampung.set(PIJAK.x, 0, PIJAK.z + 10).project(kamera).y / 2, naikkan = clamp(kaki + 0.01 - (1 - tertutup / Math.max(1, r.height)), 0, 0.2);
    if (naikkan > 0) kamera.setViewOffset(r.width, r.height, 0, naikkan * r.height, r.width, r.height);
    [putar, naik, dekat, intip] = pose; aturKamera();
  };
  const ro = new ResizeObserver(ukur); ro.observe(kanvas); ukur();

  // ---- sentuhan
  const ray = new THREE.Raycaster(), nd = new THREE.Vector2(), datar = new THREE.Plane(new THREE.Vector3(0, 1, 0), -R_BOLA);
  const jari = { pakai: "" as "" | "elus" | "bola" | "putar" | "cubit", x: 0, y: 0, awalX: 0, awalY: 0, waktu: -99, titik: new THREE.Vector3(0, 60, 260) };
  const bidik = (e: PointerEvent) => { const r = kanvas.getBoundingClientRect(); nd.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); ray.setFromCamera(nd, kamera); };
  let elus = 0, elusOtomatis = 0, bagian = "kepala", sisiElus = 0, wEl = -99;
  const titikElus = new THREE.Vector3(0, -999, 0), arahElus = new THREE.Vector3(), lama = new THREE.Vector3();
  const kenaQumies = () => ray.intersectObjects(q.sentuh, false)[0];
  const usap = (kena: THREE.Intersection, gerak: number) => {
    const l = q.grup.worldToLocal(kena.point.clone()); arahElus.lerp(tampung.copy(l).sub(lama).normalize(), 0.35); lama.copy(l); titikElus.copy(l);
    bagian = kena.object.userData.bagian as string; sisiElus = clamp(l.x / 14, -1, 1); elus = Math.min(1, elus + 0.02 + gerak * 0.004); wEl = jam;
  };
  // Dua jari di layar sentuh: cubit untuk mendekat atau menjauh
  const jemari = new Map<number, [number, number]>(), rentang = () => { const [a, b] = [...jemari.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  const turun = (e: PointerEvent) => {
    if (jemari.size > 1) return;
    jemari.set(e.pointerId, [e.clientX, e.clientY]);
    if (jemari.size > 1) { kanvas.setPointerCapture(e.pointerId); bola.pegang = false; jari.pakai = "cubit"; return; }
    suara.siap(); bidik(e); jari.x = jari.awalX = e.clientX; jari.y = jari.awalY = e.clientY; kanvas.setPointerCapture(e.pointerId);
    if (kenaTelapak()) { sambutTos(); return; }
    const kena = kenaQumies(), kb = ray.intersectObject(ruang.bola)[0];
    const dekatBola = tampung.copy(ruang.bola.position).project(kamera).distanceTo(new THREE.Vector3(nd.x, nd.y, tampung.z)) < (e.pointerType === "touch" ? 0.09 : 0.035);
    if (kb || (dekatBola && !kena)) { jari.pakai = "bola"; bola.pegang = true; }
    else if (kena) { jari.pakai = "elus"; lama.copy(q.grup.worldToLocal(kena.point.clone())); usap(kena, 6); }
    else jari.pakai = "putar";
  };
  const gerak = (e: PointerEvent) => {
    if (jari.pakai === "cubit") {
      if (jemari.size < 2 || !jemari.has(e.pointerId)) return;
      const awal = rentang(); jemari.set(e.pointerId, [e.clientX, e.clientY]); dekatT = clamp(dekatT * awal / Math.max(1, rentang()), 0.52, 1.15); return;
    }
    if (jemari.size && !jemari.has(e.pointerId)) return;
    if (jemari.size) jemari.set(e.pointerId, [e.clientX, e.clientY]);
    bidik(e); const dx = e.clientX - jari.x, dy = e.clientY - jari.y; jari.x = e.clientX; jari.y = e.clientY; jari.waktu = jam;
    ray.ray.at(kamera.position.distanceTo(q.grup.position) * 0.72, jari.titik);
    if (jari.pakai === "elus") { const k = kenaQumies(); if (k) usap(k, Math.hypot(dx, dy)); }
    else if (jari.pakai === "putar") { putarT = clamp(putarT - dx * 0.004, -0.8, 0.7); naikT = clamp(naikT + dy * 0.003, -0.14, 0.55); }
    else if (jari.pakai === "bola") { if (ray.ray.intersectPlane(datar, tampung)) { bola.tuju.copy(tampung); batasi(bola.tuju); } }
    else kanvas.style.cursor = kenaTelapak() ? "pointer" : ray.intersectObject(ruang.bola)[0] || kenaQumies() ? "grab" : ray.intersectObject(ruang.muka)[0] ? "pointer" : "";
  };
  const lepas = (e: PointerEvent) => {
    suara.siap(); // iPhone dan iPad baru mengizinkan suara saat jari diangkat
    if (!jemari.delete(e.pointerId) || (jari.pakai === "cubit" && jemari.size)) return;
    if (jari.pakai === "bola") bola.pegang = false;
    if (jari.pakai === "putar" && Math.hypot(e.clientX - jari.awalX, e.clientY - jari.awalY) < 6) { bidik(e); if (ray.intersectObject(ruang.muka)[0]) gantiLayar(); }
    jari.pakai = "";
  };
  const roda = (e: WheelEvent) => { e.preventDefault(); dekatT = clamp(dekatT * Math.exp(e.deltaY * 0.001), 0.52, 1.15); };
  kanvas.addEventListener("pointerdown", turun); kanvas.addEventListener("pointermove", gerak); kanvas.addEventListener("pointerup", lepas); kanvas.addEventListener("pointercancel", lepas); kanvas.addEventListener("wheel", roda, { passive: false });

  // ---- bola
  const bola = { p: new THREE.Vector3(58, R_BOLA, 62), v: new THREE.Vector3(), tuju: new THREE.Vector3(), pegang: false };
  const batasi = (p: THREE.Vector3) => { p.x = clamp(p.x, MEJA.x - MEJA.w / 2 + 12, MEJA.x + MEJA.w / 2 - 12); p.z = clamp(p.z, MEJA.z - MEJA.d / 2 + 12, MEJA.z + MEJA.d / 2 - 12); };
  // Benda yang memantulkan bola: badan Qumies, iPad, papan ketik, kartu
  const kotak = [[TABLET.x, TABLET.z, 50, 9, TABLET.putar], [-88, 66, 48, 19.5, 0.2], [98, 26, 18, 26.5, -0.42]] as const;
  const badan = new THREE.Vector3(0, 0, -9).applyAxisAngle(new THREE.Vector3(0, 1, 0), HADAP).add(PIJAK), cakar = new THREE.Vector3(-9, 0, 27).applyAxisAngle(new THREE.Vector3(0, 1, 0), HADAP).add(PIJAK);
  const sumbu = new THREE.Vector3(), qPutar = new THREE.Quaternion();
  const pantul = (nx: number, nz: number, dalam: number) => { bola.p.x += nx * dalam; bola.p.z += nz * dalam; const k = bola.v.x * nx + bola.v.z * nz; if (k < 0) { bola.v.x -= 1.55 * k * nx; bola.v.z -= 1.55 * k * nz; suara.ketuk(-k / 260); } };
  let tepuk = -9, sudahKena = true, jedaTepuk = 0;
  const jalanBola = (dt: number) => {
    const { p, v } = bola, sx = p.x, sz = p.z;
    if (bola.pegang) { v.set((bola.tuju.x - p.x) * 11, 0, (bola.tuju.z - p.z) * 11).clampLength(0, 420); if (!bola.tuju.lengthSq()) v.set(0, 0, 0); }
    else { const g = Math.exp(-dt * (p.y > R_BOLA + 0.1 ? 0.1 : 0.85)); v.x *= g; v.z *= g; v.y -= 620 * dt; const l = Math.hypot(v.x, v.z); if (l < 3 && p.y < R_BOLA + 0.2) v.x = v.z = 0; }
    p.addScaledVector(v, dt);
    if (p.y < R_BOLA) { p.y = R_BOLA; if (v.y < -40) { suara.ketuk(-v.y / 420); v.y *= -0.45; } else v.y = 0; }
    const db = Math.hypot(p.x - badan.x, p.z - badan.z), rb = 31 + R_BOLA; if (db < rb) pantul((p.x - badan.x) / db, (p.z - badan.z) / db, rb - db);
    for (const [bx, bz, w, d, r] of kotak) {
      const c = Math.cos(r), s = Math.sin(r), dx = p.x - bx, dz = p.z - bz, lx = dx * c - dz * s, lz = dx * s + dz * c, kx = clamp(lx, -w, w), kz = clamp(lz, -d, d), ex = lx - kx, ez = lz - kz, e = Math.hypot(ex, ez);
      if (e < R_BOLA && e > 0.001) { const nx = ex / e, nz = ez / e; pantul(nx * c + nz * s, -nx * s + nz * c, R_BOLA - e); }
      else if (e <= 0.001) { const kel = d - Math.abs(lz), n = Math.sign(lz) || 1; pantul(n * s, n * c, kel + R_BOLA); }
    }
    const tx = p.x, tz = p.z; batasi(p); if (tx !== p.x) pantul(Math.sign(p.x - tx), 0, 0); if (tz !== p.z) pantul(0, Math.sign(p.z - tz), 0);
    const mx = p.x - sx, mz = p.z - sz, j = Math.hypot(mx, mz); if (j > 1e-4) ruang.bola.quaternion.premultiply(qPutar.setFromAxisAngle(sumbu.set(mz / j, 0, -mx / j), j / R_BOLA));
    ruang.bola.position.copy(p);
  };
  // ---- tos: kaki terangkat dan menunggu disentuh
  const TUNGGU_TOS = 6, telapak = new THREE.Vector3();
  let tos = -99, tosKena = -99, tosAktif = false;
  const menungguTos = () => tosAktif && tosKena < tos && jam - tos > 0.3 && jam - tos < TUNGGU_TOS;
  const sambutTos = () => { tosKena = jam; suara.ketuk(0.9); kabari({ tos: "kena" }); };
  const kenaTelapak = () => {
    if (!menungguTos()) return false;
    q.grup.localToWorld(telapak.copy(q.kaki.telapak)).project(kamera);
    const r = kanvas.getBoundingClientRect(); return Math.hypot((telapak.x - nd.x) * r.width, (telapak.y - nd.y) * r.height) / 2 < Math.max(26, r.height * 0.045);
  };
  const gantiLayar = () => { kabari({ foto: layar.ganti() }); intipSampai = jam + LAMA_INTIP; perhatian = "layar"; gantiPerhatian = jam + 5; };

  // ---- perilaku
  let jam = 0, perhatian: "layar" | "kamu" | "jauh" = "kamu", gantiPerhatian = 3.5, kedip = -9, kedipLagi = 2, kedipLambat = false, telingaLagi = 3, telingaKe = 0, telingaT = -9, dengkur = 0, dulu = false, bolaMenarik = -99;
  const s: Sikap = { toleh: 0, tunduk: 0, miring: 0, geser: new THREE.Vector3(), telinga: [0, 0, 0, 0], ekor: [0, 0, 0], kaki: [0, 0, 0, 0], napas: 0, pejam: 0, pupil: 0.5, lirik: [0, 0] };
  const incar = new THREE.Vector3(), incarHalus = new THREE.Vector3(0, 60, 200), l = new THREE.Vector3();
  // Yang menggerakkan debu: bola yang melaju, atau tanganmu
  const tiup = new THREE.Vector3(0, -999, 0), tiupV = new THREE.Vector3(), jariLama = new THREE.Vector3();
  const hembus = (dt: number) => {
    if (Math.hypot(bola.v.x, bola.v.z) > 20) { tiup.copy(bola.p); tiupV.copy(bola.v).multiplyScalar(0.5); }
    else if (jam - jari.waktu < 0.3 && dt > 0) { tiup.copy(jari.titik); tiupV.copy(jari.titik).sub(jariLama).divideScalar(dt).multiplyScalar(0.25).clampLength(0, 70); }
    else tiupV.set(0, 0, 0);
    jariLama.copy(jari.titik); debu.jalan(dt, jam, tiup, tiupV);
  };
  // Letak kaki depan kanan di dunia, untuk kabur geraknya
  const mKaki = new THREE.Matrix4();
  const gambar = () => {
    q.bayang.tBayang.value = ruang.lampu.shadow.map?.depthTexture ?? null; q.bayang.uMatriks.value = ruang.lampu.shadow.matrix;
    scene.updateMatrixWorld(); mKaki.multiplyMatrices(q.grup.matrixWorld, q.kaki.matriks);
    lensa.gambar(scene, kamera, { bola: ruang.bola, jariBola: R_BOLA, kepala: q.kepala, grup: q.grup, kaki: mKaki, siku: q.kaki.siku, ujung: q.kaki.telapak }, jam, tenang.matches ? 0 : 0.55);
  };
  const langkah = (dt: number) => {
    jam += dt; const pelan = tenang.matches ? 0.35 : 1;
    if (layar.gambar(dt * pelan)) ruang.tl.needsUpdate = true;
    jalanBola(dt); hembus(dt * pelan);
    if (jam < elusOtomatis) { const a = jam * 3.4; titikElus.set(Math.sin(a) * 7, 85, 6 + Math.cos(a) * 5); arahElus.set(Math.cos(a), 0.1, -Math.sin(a)).normalize(); bagian = "kepala"; sisiElus = Math.sin(a * 0.4) * 0.6; elus = Math.min(1, elus + dt * 1.4); wEl = jam; }
    if (jam - wEl > 0.5) elus = Math.max(0, elus - dt * 0.4);
    dengkur = damp(dengkur, smoothstep(elus, 0.12, 0.7), 2.4, dt); suara.dengkur(dengkur);
    if (dengkur > 0.35 !== dulu) { dulu = dengkur > 0.35; kabari({ mendengkur: dulu }); }

    // Memilih apa yang diperhatikan
    const laju = Math.hypot(bola.v.x, bola.v.z); if (laju > 14 || bola.pegang) bolaMenarik = jam;
    if (jam > gantiPerhatian) { const r = Math.random(); perhatian = r < 0.6 ? "layar" : r < 0.88 ? "kamu" : "jauh"; gantiPerhatian = jam + (perhatian === "layar" ? 5 + Math.random() * 6 : 2.5 + Math.random() * 3); }
    if (tosAktif) incar.copy(kamera.position).setY(80);
    else if (elus > 0.25) incar.copy(kamera.position).setY(70);
    else if (jam - bolaMenarik < 2.2) incar.copy(bola.p);
    else if (jam - jari.waktu < 2.4) incar.copy(jari.titik);
    else if (perhatian === "layar") { incar.set((layar.pusat.x - 0.5) * 80, (0.5 - layar.pusat.y) * 56, 0); ruang.tablet.localToWorld(incar); }
    else if (perhatian === "kamu") incar.copy(kamera.position);
    else incar.set(150, 90, 60);
    incarHalus.lerp(incar, 1 - Math.exp(-dt * 5));
    q.grup.worldToLocal(l.copy(incarHalus)); l.y -= 75; l.z -= 14;
    const yaw = clamp(Math.atan2(l.x, Math.max(l.z, 1)), -1.35, 1.35), pit = clamp(-Math.atan2(l.y, Math.hypot(l.x, l.z)), -0.6, 0.85);
    const e = smoothstep(elus, 0.05, 0.8), diKepala = bagian === "kepala" ? 1 : 0.35, tolehT = lerp(yaw * 0.78, sisiElus * 0.22, e * 0.7), tundukT = lerp(pit * 0.7, -0.16 * diKepala, e);
    s.toleh = damp(s.toleh, tolehT, 5.5, dt); s.tunduk = damp(s.tunduk, tundukT, 5.5, dt); s.miring = damp(s.miring, -sisiElus * 0.24 * e * diKepala + Math.sin(jam * 0.37) * 0.025 * pelan - yaw * 0.06 + (tosAktif ? 0.13 : 0), 4, dt);
    s.geser.set(damp(s.geser.x, sisiElus * 1.6 * e * diKepala, 4, dt), damp(s.geser.y, e * 1.1 * diKepala, 4, dt), damp(s.geser.z, e * 0.6, 4, dt));
    s.lirik[0] = damp(s.lirik[0], clamp(yaw - s.toleh, -0.42, 0.42), 11, dt); s.lirik[1] = damp(s.lirik[1], clamp(pit - s.tunduk, -0.3, 0.34), 11, dt);

    if (jam > kedipLagi) { kedip = jam; kedipLambat = Math.random() < 0.3; kedipLagi = jam + 2.4 + Math.random() * 4.5; }
    const lamaKedip = kedipLambat ? 0.95 : 0.2, tk = (jam - kedip) / lamaKedip, kd = tk > 0 && tk < 1 ? Math.sin(Math.PI * tk) ** 0.7 : 0;
    s.pejam = Math.max(kd, damp(s.pejam, e * 0.97, 5, dt)); if (kd === 0 && e < 0.02) s.pejam = damp(s.pejam, 0.06, 14, dt);
    s.pupil = damp(s.pupil, jam - bolaMenarik < 1.6 ? 0.9 : 0.8, 3, dt);

    if (jam > telingaLagi) { telingaT = jam; telingaKe = Math.random() < 0.5 ? 0 : 1; telingaLagi = jam + 3 + Math.random() * 6; }
    const tt = jam - telingaT, sentak = tt < 0.42 ? Math.sin(tt * 30) * Math.exp(-tt * 7) * 0.34 * pelan : 0, rebah = e * 0.22 * diKepala, buru = jam - bolaMenarik < 1.6 ? -0.16 : 0;
    s.telinga = [(telingaKe === 0 ? sentak : 0) + rebah * 0.8 + buru, rebah + (telingaKe === 0 ? sentak * 0.5 : 0), (telingaKe === 1 ? sentak : 0) + rebah * 0.8 + buru, rebah + (telingaKe === 1 ? sentak * 0.5 : 0)];
    const giat = jam - bolaMenarik < 2 ? 1 : 0.35;
    s.ekor = [Math.max(0, Math.sin(jam * 0.8) * 1.6 * pelan), Math.sin(jam * (1.1 + giat)) * 3 * giat * pelan, Math.max(0, Math.sin(jam * (1.7 + giat * 2.2))) * (3 + giat * 7) * pelan];
    s.napas = (Math.sin(jam * 1.9) * 0.3 + (dengkur > 0.05 ? Math.sin(jam * 150) * 0.035 * dengkur : 0)) * (tenang.matches ? 0.5 : 1);

    // Menepuk bola yang lewat di depan kaki
    const kx = bola.p.x - cakar.x, kz = bola.p.z - cakar.z, kj = Math.hypot(kx, kz);
    if (!tosAktif && !bola.pegang && kj < 24 && bola.p.y < 16 && jam > jedaTepuk && elus < 0.3 && laju < 230) { tepuk = jam; sudahKena = false; jedaTepuk = jam + 1.15; }
    const tp = (jam - tepuk) / 0.62, turunTos = tosKena > tos ? tosKena + 0.55 : tos + TUNGGU_TOS;
    if (tosAktif) {
      const n = smoothstep(jam, tos, tos + 0.45) * (1 - smoothstep(jam, turunTos, turunTos + 0.45)), td = (jam - tosKena) / 0.3;
      q.grup.worldToLocal(l.copy(kamera.position));
      const dorong = td < 1 ? Math.sin(Math.PI * td) : 0;
      // Siku tetap di dekat dada, lengan bawah naik, pergelangan menekuk supaya telapaknya menghadapmu
      s.kaki = [n * (0.5 + dorong * 0.12), n * (1.7 - dorong * 0.3 + Math.sin(jam * 2.3) * 0.02 * pelan), n * (dorong * 0.18 - 0.5), n * clamp(Math.atan2(l.x + 9, l.z) * 0.6, -0.5, 0.35)];
      if (jam > turunTos + 0.45) { tosAktif = false; if (tosKena < tos) kabari({ tos: "selesai" }); }
    } else if (tp < 1) {
      const naikKaki = tp < 0.38 ? smoothstep(tp, 0, 0.38) : 1 - smoothstep(tp, 0.5, 1);
      s.kaki = [naikKaki * 0.5, naikKaki * 0.6, naikKaki * -0.25, clamp(kx * 0.02, -0.4, 0.4) * naikKaki + (tp > 0.34 ? Math.sin((tp - 0.34) * 4.7) * 0.3 : 0) * naikKaki];
      if (!sudahKena && tp > 0.4) { sudahKena = true; if (kj < 34) { const a = Math.atan2(kx, kz) * 0.5 + HADAP * 0.5 + (Math.random() - 0.4) * 1.1, k = 105 + Math.random() * 75; bola.v.set(Math.sin(a) * k, 34, Math.cos(a) * k); suara.ketuk(0.7); kabari({ menepuk: true }); } }
    } else s.kaki = s.kaki.map((v) => damp(v, 0, 12, dt)) as Sikap["kaki"];

    const u = q.uniforms; u.uElus.value.copy(titikElus); u.uArahElus.value.copy(arahElus); u.uKuatElus.value = damp(u.uKuatElus.value, jam - wEl < 0.35 ? 1 : 0, 7, dt); u.uWaktu.value = jam * pelan;
    q.atur(s);
    putar = damp(putar, putarT, 7, dt); naik = damp(naik, naikT, 7, dt); dekat = damp(dekat, dekatT, 7, dt); intip = tenang.matches ? +(jam < intipSampai) : damp(intip, +(jam < intipSampai), 3.5, dt); aturKamera();
    // Hitung mundur hanya kalau kameranya memang berpindah; di layar lebar iPad sudah terlihat
    const sisa = geserIntip < -20 ? Math.max(0, intipSampai - jam) : 0; if (sisa > 0 || sisaLalu > 0) kabari({ intip: sisa / LAMA_INTIP }); sisaLalu = sisa;
  };

  // ---- putaran gambar; bulu dan ketajaman dikurangi kalau perangkatnya berat, lalu dikembalikan kalau sudah lancar
  const MUTU = [[1, 1], [0.8, 1], [0.65, 0.92], [0.6, 0.8], [0.48, 0.7], [0.36, 0.6]];
  let mutu = 0, batasMutu = 0, naikMutu = false, berat = 0, ringan = 0;
  const aturMutu = (n: number) => { mutu = n; berat = ringan = 0; q.bulu.geometry.instanceCount = Math.floor(q.penuh * MUTU[n][0]); if (rinci !== MUTU[n][1]) { rinci = MUTU[n][1]; ukur(); gambar(); } };
  let hidup = true, id = 0, lalu = performance.now(), bingkai = 0, awalUkur = lalu;
  const putaran = (t: number) => {
    if (!hidup) return; id = requestAnimationFrame(putaran);
    const dt = clamp((t - lalu) / 1000, 0, 0.05); lalu = t; langkah(dt); gambar();
    if (++bingkai < 50) return;
    const fps = 50000 / (t - awalUkur); bingkai = 0; awalUkur = t;
    if (document.hidden || fps < 6 || jam < 4) return;
    berat = fps < 40 ? berat + 1 : 0; ringan = fps > 56 ? ringan + 1 : 0;
    if (berat >= 2 && mutu < MUTU.length - 1) { aturMutu(mutu + 1); if (naikMutu) batasMutu = mutu; }
    else if (ringan >= 6 && mutu > batasMutu) { naikMutu = true; aturMutu(mutu - 1); }
  };
  const tampak = () => { cancelAnimationFrame(id); if (document.hidden) suara.dengkur(0); else { lalu = awalUkur = performance.now(); bingkai = 0; id = requestAnimationFrame(putaran); } };
  document.addEventListener("visibilitychange", tampak);
  langkah(0.016); gambar(); id = requestAnimationFrame(putaran);

  return {
    elus() { suara.siap(); intipSampai = -99; elusOtomatis = jam + 4; },
    lempar() { suara.siap(); intipSampai = -99; bola.pegang = false; bola.p.set(74, 34, 88); const t = 0.85; bola.v.set((cakar.x - 74) / t * 1.35 + (Math.random() - 0.5) * 16, 40, (cakar.z + 4 - 88) / t * 1.35 + (Math.random() - 0.5) * 10); bolaMenarik = jam; jari.waktu = -99; },
    tos() { suara.siap(); intipSampai = -99; if (menungguTos()) sambutTos(); else if (!tosAktif) { tos = jam; tosAktif = true; tepuk = elusOtomatis = -99; elus = Math.min(elus, 0.2); kabari({ tos: "siap" }); } },
    ganti: () => gantiLayar(),
    /** Tinggi bagian bawah layar yang tertutup tombol, dalam piksel CSS */
    sisakan(tinggi: number) { if (tinggi === tertutup) return; tertutup = tinggi; ukur(); gambar(); },
    // Untuk pemeriksaan: menjalankan waktu tanpa menunggu layar
    uji: { langkah, gambar, sikap: s, pose: () => q.atur(s), bola, kamera: (y: number, p: number, d: number) => { putar = putarT = y; naik = naikT = p; dekat = dekatT = d; aturKamera(); }, lampu: ruang.lampu, lensa, scene, renderer, info: () => ({ mutu, helai: q.bulu.geometry.instanceCount, dengkur, elus, jam, segitiga: renderer.info.render.triangles }) },
    berhenti() {
      hidup = false; cancelAnimationFrame(id); ro.disconnect(); suara.tutup(); document.removeEventListener("visibilitychange", tampak);
      kanvas.removeEventListener("pointerdown", turun); kanvas.removeEventListener("pointermove", gerak); kanvas.removeEventListener("pointerup", lepas); kanvas.removeEventListener("pointercancel", lepas); kanvas.removeEventListener("wheel", roda);
      scene.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); for (const m of [o.material].flat()) { (m as THREE.MeshStandardMaterial).map?.dispose(); m.dispose(); } } }); lensa.buang(); debu.buang(); pabrik.buang(); cahaya.dispose(); renderer.dispose();
    },
  };
}
export type Dunia = Awaited<ReturnType<typeof mulai>>;
