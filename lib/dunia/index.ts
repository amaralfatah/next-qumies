import * as THREE from "three";
import { muatKucing, type Nama } from "./qumies";
import { buatKucing, type Kucing, type Suasana } from "./perilaku";
import { buatRuang, buatLayar, MEJA, TABLET } from "./ruang";
import { buatSuara } from "./suara";
import { cahayaRuangan, pabrikBahan } from "./bahan";
import { buatLensa } from "./lensa";

export type { Nama };
export type Kabar = { mendengkur?: Nama[]; menepuk?: Nama; foto?: number; intip?: number; tos?: { tahap: "siap" | "kena" | "selesai"; siapa: Nama[] } };
const { clamp, damp } = THREE.MathUtils;
// Tempat duduk kucing yang sendirian, dan tempat Milo saat duduk di samping Qumies
const PIJAK = new THREE.Vector3(12, 0, -6), HADAP = -0.3, SAMPING = new THREE.Vector3(70, 0, -26), HADAP_SAMPING = -0.36, R_BOLA = 6.4;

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
  const lensa = buatLensa(renderer, ruang.lampu, kecil);
  const layar = buatLayar(ruang.layar, ruang.kanvasLayar.width, ruang.kanvasLayar.height);

  const tampung = new THREE.Vector3();
  const bola = { p: new THREE.Vector3(58, R_BOLA, 62), v: new THREE.Vector3(), tuju: new THREE.Vector3(), pegang: false };
  const jari = { pakai: "" as "" | "elus" | "bola" | "putar" | "cubit", x: 0, y: 0, awalX: 0, awalY: 0, waktu: -99, titik: new THREE.Vector3(0, 60, 260) };
  // ---- kucing: dimuat saat pertama kali dipilih, lalu tinggal ditampilkan atau disembunyikan
  const d: Suasana = { jam: 0, bolaMenarik: -99, tenang: tenang.matches, kamera, tablet: ruang.tablet, pusatLayar: layar.pusat, jari, bola, hadir: [] };
  const semua = new Map<Nama, Kucing>(), nama = (k: Kucing[]) => k.map((x) => x.q.nama);
  const siapkan = async (n: Nama) => {
    if (semua.has(n)) return;
    const q = await muatKucing(n, kecil ? 62000 : 125000);
    q.grup.visible = false; scene.add(q.grup); semua.set(n, buatKucing(q, d, () => { suara.ketuk(0.7); kabari({ menepuk: n }); }));
  };
  const hadirkan = (pilihan: Nama[]) => {
    d.hadir = pilihan.map((n) => semua.get(n)!);
    for (const k of semua.values()) { const ada = d.hadir.includes(k); if (!ada) k.diam(); k.q.grup.visible = ada; }
    d.hadir.forEach((k, i) => (i ? k.taruh(SAMPING.x, SAMPING.z, HADAP_SAMPING) : k.taruh(PIJAK.x, PIJAK.z, HADAP)));
    lensa.segar();
  };
  try { await siapkan("qumies"); } catch (e) { renderer.dispose(); throw e; }
  hadirkan(["qumies"]);
  // ---- kamera: seret latar untuk melihat dari sisi lain
  let putar = 0, putarT = 0, naik = 0, naikT = 0, dekat = 1, dekatT = 1;
  // Setelah layar iPad diganti, kamera melirik ke iPad sebentar supaya seluruh layarnya terlihat
  const LAMA_INTIP = 7; let intip = 0, intipSampai = -99, geserIntip = 0, sisaLalu = 0;
  const pusat = new THREE.Vector3(), aturKamera = () => {
    const a = kamera.aspect, tegak = a < 1, dua = d.hadir.length > 1, jarak = (tegak ? clamp(262 / a, 330, 520) * (dua ? 1.12 : 0.92) : clamp(395 / Math.max(a, 1), 268, 395) * (dua ? 1.08 : 1)) * dekat;
    pusat.set(tegak ? (dua ? 40 : -4) : dua ? 0 : -30, tegak ? 38 : 45, 4);
    pusat.lerp(tampung.set(dua ? 40 : PIJAK.x - 4, 60, 4), clamp((1 - dekat) * 2, 0, 1));
    geserIntip = Math.min(0, TABLET.x - 50 + jarak * 0.268 * a - pusat.x); pusat.x += geserIntip * intip;
    const y = 0.1 + putar, p = 0.2 + naik;
    kamera.position.set(pusat.x + Math.sin(y) * Math.cos(p) * jarak, pusat.y + Math.sin(p) * jarak, pusat.z + Math.cos(y) * Math.cos(p) * jarak); kamera.lookAt(pusat);
  };
  let rinci = 1, tertutup = 0;
  const ukur = () => { const r = kanvas.getBoundingClientRect(); renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(2.9e6 / Math.max(1, r.width * r.height))) * rinci); renderer.setSize(r.width, r.height, false); lensa.ukuran(kanvas.width, kanvas.height); kamera.aspect = r.width / Math.max(1, r.height); kamera.clearViewOffset(); kamera.updateProjectionMatrix(); const pose = [putar, naik, dekat, intip]; putar = naik = intip = 0; dekat = 1; aturKamera();
    // Kalau tombol menutupi kaki kucingnya, geser gambarnya naik secukupnya
    kamera.updateMatrixWorld(); const kaki = 0.5 - tampung.set(PIJAK.x, 0, PIJAK.z + 10).project(kamera).y / 2, naikkan = clamp(kaki + 0.01 - (1 - tertutup / Math.max(1, r.height)), 0, 0.2);
    if (naikkan > 0) kamera.setViewOffset(r.width, r.height, 0, naikkan * r.height, r.width, r.height);
    [putar, naik, dekat, intip] = pose; aturKamera();
  };
  const ro = new ResizeObserver(ukur); ro.observe(kanvas); ukur();

  // ---- sentuhan
  const ray = new THREE.Raycaster(), nd = new THREE.Vector2(), datar = new THREE.Plane(new THREE.Vector3(0, 1, 0), -R_BOLA);
  const bidik = (e: PointerEvent) => { const r = kanvas.getBoundingClientRect(); nd.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); ray.setFromCamera(nd, kamera); };
  // Bagian tubuh kucing yang sedang ditunjuk, dan kucingnya
  const sentuh = () => { const kena = ray.intersectObjects(d.hadir.flatMap((k) => k.q.sentuh), false)[0]; return kena && { kena, kucing: d.hadir.find((k) => k.q.sentuh.includes(kena.object as THREE.Mesh))! }; };
  // Dua jari di layar sentuh: cubit untuk mendekat atau menjauh
  const jemari = new Map<number, [number, number]>(), rentang = () => { const [a, b] = [...jemari.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  const turun = (e: PointerEvent) => {
    if (jemari.size > 1) return;
    jemari.set(e.pointerId, [e.clientX, e.clientY]);
    if (jemari.size > 1) { kanvas.setPointerCapture(e.pointerId); bola.pegang = false; jari.pakai = "cubit"; return; }
    suara.siap(); bidik(e); jari.x = jari.awalX = e.clientX; jari.y = jari.awalY = e.clientY; kanvas.setPointerCapture(e.pointerId);
    const t = telapak(); if (t) { sambutTos([t]); return; }
    const kena = sentuh(), kb = ray.intersectObject(ruang.bola)[0];
    const dekatBola = tampung.copy(ruang.bola.position).project(kamera).distanceTo(new THREE.Vector3(nd.x, nd.y, tampung.z)) < (e.pointerType === "touch" ? 0.09 : 0.035);
    if (kb || (dekatBola && !kena)) { jari.pakai = "bola"; bola.pegang = true; }
    else if (kena) { jari.pakai = "elus"; kena.kucing.mulaiUsap(kena.kena); }
    else jari.pakai = "putar";
  };
  const gerak = (e: PointerEvent) => {
    if (jari.pakai === "cubit") {
      if (jemari.size < 2 || !jemari.has(e.pointerId)) return;
      const awal = rentang(); jemari.set(e.pointerId, [e.clientX, e.clientY]); dekatT = clamp(dekatT * awal / Math.max(1, rentang()), 0.52, 1.15); return;
    }
    if (jemari.size && !jemari.has(e.pointerId)) return;
    if (jemari.size) jemari.set(e.pointerId, [e.clientX, e.clientY]);
    bidik(e); const dx = e.clientX - jari.x, dy = e.clientY - jari.y; jari.x = e.clientX; jari.y = e.clientY; jari.waktu = d.jam;
    ray.ray.at(kamera.position.distanceTo(PIJAK) * 0.72, jari.titik);
    if (jari.pakai === "elus") { const k = sentuh(); if (k) k.kucing.usap(k.kena, Math.hypot(dx, dy)); }
    else if (jari.pakai === "putar") { putarT = clamp(putarT - dx * 0.004, -0.8, 0.7); naikT = clamp(naikT + dy * 0.003, -0.14, 0.55); }
    else if (jari.pakai === "bola") { if (ray.ray.intersectPlane(datar, tampung)) { bola.tuju.copy(tampung); batasi(bola.tuju); } }
    else kanvas.style.cursor = telapak() ? "pointer" : ray.intersectObject(ruang.bola)[0] || sentuh() ? "grab" : ray.intersectObject(ruang.muka)[0] ? "pointer" : "";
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
  const batasi = (p: THREE.Vector3) => { p.x = clamp(p.x, MEJA.x - MEJA.w / 2 + 12, MEJA.x + MEJA.w / 2 - 12); p.z = clamp(p.z, MEJA.z - MEJA.d / 2 + 12, MEJA.z + MEJA.d / 2 - 12); };
  // Benda yang memantulkan bola: badan kucing, iPad, papan ketik, kartu
  const kotak = [[TABLET.x, TABLET.z, 50, 9, TABLET.putar], [-88, 66, 48, 19.5, 0.2], [98, 26, 18, 26.5, -0.42]] as const;
  const sumbu = new THREE.Vector3(), qPutar = new THREE.Quaternion();
  const pantul = (nx: number, nz: number, dalam: number) => { bola.p.x += nx * dalam; bola.p.z += nz * dalam; const k = bola.v.x * nx + bola.v.z * nz; if (k < 0) { bola.v.x -= 1.55 * k * nx; bola.v.z -= 1.55 * k * nz; suara.ketuk(-k / 260); } };
  const jalanBola = (dt: number) => {
    const { p, v } = bola, sx = p.x, sz = p.z;
    if (bola.pegang) { v.set((bola.tuju.x - p.x) * 11, 0, (bola.tuju.z - p.z) * 11).clampLength(0, 420); if (!bola.tuju.lengthSq()) v.set(0, 0, 0); }
    else { const g = Math.exp(-dt * (p.y > R_BOLA + 0.1 ? 0.1 : 0.85)); v.x *= g; v.z *= g; v.y -= 620 * dt; const l = Math.hypot(v.x, v.z); if (l < 3 && p.y < R_BOLA + 0.2) v.x = v.z = 0; }
    p.addScaledVector(v, dt);
    if (p.y < R_BOLA) { p.y = R_BOLA; if (v.y < -40) { suara.ketuk(-v.y / 420); v.y *= -0.45; } else v.y = 0; }
    for (const { badan, jariBadan } of d.hadir) { const db = Math.hypot(p.x - badan.x, p.z - badan.z), rb = jariBadan + R_BOLA; if (db < rb) pantul((p.x - badan.x) / db, (p.z - badan.z) / db, rb - db); }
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
  let tosJalan = false;
  const sambutTos = (k: Kucing[]) => { for (const x of k) x.sambutTos(); suara.ketuk(1.5, 0.3); kabari({ tos: { tahap: "kena", siapa: nama(k) } }); };
  const telapak = () => { const r = kanvas.getBoundingClientRect(); return d.hadir.find((k) => k.menungguTos() && k.jarakTelapak(nd, r) < Math.max(26, r.height * 0.045)); };
  const gantiLayar = () => { kabari({ foto: layar.ganti(nama(d.hadir)) }); intipSampai = d.jam + LAMA_INTIP; for (const k of d.hadir) k.lihatLayar(); };

  // ---- satu langkah waktu
  let dulu = "";
  const gambar = () => {
    for (const { q } of d.hadir) { q.bayang.tBayang.value = ruang.lampu.shadow.map?.depthTexture ?? null; q.bayang.uMatriks.value = ruang.lampu.shadow.matrix; }
    scene.updateMatrixWorld(); const { q, kaki } = d.hadir[0];
    lensa.gambar(scene, kamera, { bola: ruang.bola, jariBola: R_BOLA, kepala: q.kepala, grup: q.grup, kaki, siku: q.kaki.siku, ujung: q.kaki.telapak }, d.jam, d.tenang ? 0 : 0.55);
  };
  const langkah = (dt: number) => {
    d.jam += dt; d.tenang = tenang.matches;
    if (layar.gambar(dt * (d.tenang ? 0.35 : 1))) ruang.tl.needsUpdate = true;
    jalanBola(dt);
    if (bola.pegang || Math.hypot(bola.v.x, bola.v.z) > 14) d.bolaMenarik = d.jam;
    for (const k of d.hadir) k.langkah(dt);
    suara.dengkur(Math.max(...d.hadir.map((k) => k.dengkur)));
    const mendengkur = nama(d.hadir.filter((k) => k.dengkur > 0.35)); if (mendengkur.join() !== dulu) { dulu = mendengkur.join(); kabari({ mendengkur }); }
    if (tosJalan && !d.hadir.some((k) => k.tosAktif)) { tosJalan = false; if (!d.hadir.some((k) => k.sudahTos())) kabari({ tos: { tahap: "selesai", siapa: nama(d.hadir) } }); }
    putar = damp(putar, putarT, 7, dt); naik = damp(naik, naikT, 7, dt); dekat = damp(dekat, dekatT, 7, dt); intip = d.tenang ? +(d.jam < intipSampai) : damp(intip, +(d.jam < intipSampai), 3.5, dt); aturKamera();
    // Hitung mundur hanya kalau kameranya memang berpindah; di layar lebar iPad sudah terlihat
    const sisa = geserIntip < -20 ? Math.max(0, intipSampai - d.jam) : 0; if (sisa > 0 || sisaLalu > 0) kabari({ intip: sisa / LAMA_INTIP }); sisaLalu = sisa;
  };

  // ---- putaran gambar; bulu dan ketajaman dikurangi kalau perangkatnya berat, lalu dikembalikan kalau sudah lancar
  const MUTU = [[1, 1], [0.8, 1], [0.65, 0.92], [0.6, 0.8], [0.48, 0.7], [0.36, 0.6]];
  let mutu = 0, batasMutu = 0, naikMutu = false, berat = 0, ringan = 0;
  // Saat berdua, bulu tiap kucing dikurangi supaya jumlah helainya tidak berlipat dua
  const aturMutu = (n: number) => { mutu = n; berat = ringan = 0; for (const { q } of d.hadir) q.bulu.geometry.instanceCount = Math.floor(q.penuh * MUTU[n][0] * (d.hadir.length > 1 ? 0.7 : 1)); if (rinci !== MUTU[n][1]) { rinci = MUTU[n][1]; ukur(); gambar(); } };
  let hidup = true, id = 0, lalu = performance.now(), bingkai = 0, awalUkur = lalu;
  const putaran = (t: number) => {
    if (!hidup) return; id = requestAnimationFrame(putaran);
    const dt = clamp((t - lalu) / 1000, 0, 0.05); lalu = t; langkah(dt); gambar();
    if (++bingkai < 50) return;
    const fps = 50000 / (t - awalUkur); bingkai = 0; awalUkur = t;
    if (document.hidden || fps < 6 || d.jam < 4) return;
    berat = fps < 40 ? berat + 1 : 0; ringan = fps > 56 ? ringan + 1 : 0;
    if (berat >= 2 && mutu < MUTU.length - 1) { aturMutu(mutu + 1); if (naikMutu) batasMutu = mutu; }
    else if (ringan >= 6 && mutu > batasMutu) { naikMutu = true; aturMutu(mutu - 1); }
  };
  const tampak = () => { cancelAnimationFrame(id); if (document.hidden) suara.dengkur(0); else { lalu = awalUkur = performance.now(); bingkai = 0; id = requestAnimationFrame(putaran); } };
  document.addEventListener("visibilitychange", tampak);
  langkah(0.016); gambar(); id = requestAnimationFrame(putaran);

  return {
    elus() { suara.siap(); intipSampai = -99; for (const k of d.hadir) k.elusSebentar(); },
    lempar() { suara.siap(); intipSampai = -99; bola.pegang = false; bola.p.set(74, 34, 88); const t = 0.85, { cakar } = d.hadir[Math.floor(Math.random() * d.hadir.length)]; bola.v.set((cakar.x - 74) / t * 1.35 + (Math.random() - 0.5) * 16, 40, (cakar.z + 4 - 88) / t * 1.35 + (Math.random() - 0.5) * 10); d.bolaMenarik = d.jam; jari.waktu = -99; },
    tos() {
      suara.siap(); intipSampai = -99; const menunggu = d.hadir.filter((k) => k.menungguTos());
      if (menunggu.length) sambutTos(menunggu);
      else if (!d.hadir.some((k) => k.tosAktif)) { d.hadir.forEach((k, i) => k.angkatKaki(i * 0.18)); tosJalan = true; kabari({ tos: { tahap: "siap", siapa: nama(d.hadir) } }); }
    },
    /** Memuat kucing yang belum pernah tampil */
    async siapkan(pilihan: Nama[]) { for (const n of pilihan) await siapkan(n); },
    /** Menampilkan kucing yang sudah disiapkan */
    pilih(pilihan: Nama[]) {
      if (!hidup) return;
      tosJalan = false; intipSampai = -99; intip = 0; hadirkan(pilihan); aturMutu(mutu); ukur(); langkah(0.016); gambar(); lalu = awalUkur = performance.now(); bingkai = 0;
    },
    ganti: () => gantiLayar(),
    /** Tinggi bagian bawah layar yang tertutup tombol, dalam piksel CSS */
    sisakan(tinggi: number) { if (tinggi === tertutup) return; tertutup = tinggi; ukur(); gambar(); },
    // Untuk pemeriksaan: menjalankan waktu tanpa menunggu layar
    uji: { langkah, gambar, kucing: semua, hadir: () => d.hadir, bola, kamera: (y: number, p: number, d: number) => { putar = putarT = y; naik = naikT = p; dekat = dekatT = d; aturKamera(); }, lampu: ruang.lampu, lensa, scene, renderer, info: () => ({ mutu, helai: d.hadir.map((k) => k.q.bulu.geometry.instanceCount), dengkur: d.hadir.map((k) => k.dengkur), jam: d.jam, segitiga: renderer.info.render.triangles }) },
    berhenti() {
      hidup = false; cancelAnimationFrame(id); ro.disconnect(); suara.tutup(); document.removeEventListener("visibilitychange", tampak);
      kanvas.removeEventListener("pointerdown", turun); kanvas.removeEventListener("pointermove", gerak); kanvas.removeEventListener("pointerup", lepas); kanvas.removeEventListener("pointercancel", lepas); kanvas.removeEventListener("wheel", roda);
      scene.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); for (const m of [o.material].flat()) { (m as THREE.MeshStandardMaterial).map?.dispose(); m.dispose(); } } }); lensa.buang(); pabrik.buang(); cahaya.dispose(); renderer.dispose();
    },
  };
}
export type Dunia = Awaited<ReturnType<typeof mulai>>;
