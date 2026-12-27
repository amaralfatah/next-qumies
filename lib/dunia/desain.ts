// Layar iPad saat mendesain di Canva: poster Qumies disusun sedikit demi sedikit, lalu diulang.
type X = CanvasRenderingContext2D;
const UNGU = "#8b3dff", TINTA = "#0d1216", ABU = "#5b626d", UI = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const HAL = { x: 343, y: 104, w: 304, h: 380 }, CX = HAL.x + HAL.w / 2;
const LAMA = 30, REL = ["Desain", "Elemen", "Teks", "Merek", "Unggahan", "Alat"];
const halus = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const antara = (a: number, b: number, t: number) => a + (b - a) * t;

// Gerak kursor: [detik, x, y]
const JALAN = [
  [0, 480, 300], [1.2, 142, 124], [1.7, 142, 124], [2.6, 96, 190], [2.9, 96, 190], [4.1, CX, 250], [4.6, 540, 295], [5.6, 611, 366],
  [6.6, 104, 282], [6.9, 104, 282], [8.1, CX, 258], [8.6, 525, 288], [9.6, 597, 360], [10.6, 31, 176], [11, 31, 176], [11.7, 142, 128], [12.1, 142, 128], [13, 600, 440],
  [14.8, 600, 440], [15.4, 142, 168], [15.7, 142, 168], [16.5, 620, 462], [18.4, 620, 462], [19.2, 31, 124], [19.6, 31, 124], [20.2, 180, 282], [20.5, 180, 282], [21.7, 386, 146],
  [22.3, 400, 162], [23.6, 606, 440], [24.6, 704, 250], [28, 690, 330], [LAMA, 480, 300],
];
const KLIK = [1.4, 2.8, 4.7, 6.8, 8.7, 10.8, 11.9, 15.5, 19.4, 20.4, 22.3, 24.6];

const kotak = (x: X, a: number, b: number, w: number, h: number, r: number, isi: string) => { x.fillStyle = isi; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };
const tulis = (x: X, s: string, a: number, b: number, font: string, warna: string, rata: CanvasTextAlign = "left") => { x.font = font; x.fillStyle = warna; x.textAlign = rata; x.textBaseline = "middle"; x.fillText(s, a, b); };

function kucing(x: X, a: number, b: number, s: number) {
  x.save(); x.translate(a, b); x.scale(s, s);
  for (const k of [-1, 1]) {
    x.save(); x.scale(k, 1);
    x.fillStyle = "#4a403b"; x.beginPath(); x.moveTo(0.64, 0.06); x.quadraticCurveTo(0.9, -0.5, 0.84, -1); x.quadraticCurveTo(0.44, -0.82, 0.14, -0.34); x.fill();
    x.fillStyle = "#c79a8c"; x.beginPath(); x.moveTo(0.6, -0.08); x.quadraticCurveTo(0.78, -0.5, 0.76, -0.84); x.quadraticCurveTo(0.48, -0.68, 0.28, -0.34); x.fill(); x.restore();
  }
  x.save(); x.beginPath(); x.moveTo(0, -0.42); x.bezierCurveTo(0.46, -0.42, 0.7, -0.12, 0.66, 0.2); x.bezierCurveTo(0.62, 0.5, 0.34, 0.6, 0.24, 0.74); x.quadraticCurveTo(0, 0.9, -0.24, 0.74); x.bezierCurveTo(-0.34, 0.6, -0.62, 0.5, -0.66, 0.2); x.bezierCurveTo(-0.7, -0.12, -0.46, -0.42, 0, -0.42);
  x.fillStyle = "#fbf7ee"; x.fill(); x.clip();
  x.fillStyle = "#2f2926"; for (const k of [-1, 1]) { x.beginPath(); x.moveTo(k * 0.1, -0.5); x.quadraticCurveTo(k * 0.16, -0.2, k * 0.24, -0.12); x.quadraticCurveTo(k * 0.5, -0.16, k * 0.72, k > 0 ? 0.12 : -0.06); x.lineTo(k * 0.8, -0.6); x.fill(); }
  x.fillStyle = "rgba(125,103,80,.4)"; x.beginPath(); x.ellipse(0, 0.6, 0.25, 0.17, 0, 0, 7); x.fill(); x.restore();
  for (const k of [-1, 1]) {
    x.fillStyle = "#17191b"; x.beginPath(); x.ellipse(k * 0.3, 0.13, 0.105, 0.12, 0, 0, 7); x.fill();
    x.fillStyle = "#fff"; x.beginPath(); x.arc(k * 0.3 - 0.035, 0.085, 0.032, 0, 7); x.fill();
    x.strokeStyle = "rgba(255,255,255,.85)"; x.lineWidth = 0.014; for (const j of [-1, 0, 1]) { x.beginPath(); x.moveTo(k * 0.24, 0.52 + j * 0.05); x.quadraticCurveTo(k * 0.6, 0.46 + j * 0.1, k * 0.96, 0.5 + j * 0.16); x.stroke(); }
  }
  x.fillStyle = "#3d2c29"; x.beginPath(); x.ellipse(0, 0.43, 0.085, 0.058, 0, 0, 7); x.fill();
  x.strokeStyle = "#3d2c29"; x.lineWidth = 0.026; x.lineCap = "round"; x.beginPath(); x.moveTo(0, 0.47); x.lineTo(0, 0.56); x.moveTo(-0.14, 0.59); x.quadraticCurveTo(-0.05, 0.65, 0, 0.56); x.quadraticCurveTo(0.05, 0.65, 0.14, 0.59); x.stroke(); x.restore();
}
function kembang(x: X, a: number, b: number, r: number) {
  x.save(); x.translate(a, b); x.fillStyle = "#e6cf9c"; for (let i = 0; i < 6; i++) { x.rotate(Math.PI / 3); x.beginPath(); x.ellipse(0, -r * 0.6, r * 0.32, r * 0.42, 0, 0, 7); x.fill(); }
  x.fillStyle = "#c9713a"; x.beginPath(); x.arc(0, 0, r * 0.26, 0, 7); x.fill(); x.restore();
}
function benang(x: X, a: number, b: number, r: number) {
  x.fillStyle = "#b03147"; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.strokeStyle = "rgba(255,200,205,.6)"; x.lineWidth = 1.5;
  for (const k of [0.35, 0.65, 0.9]) { x.beginPath(); x.ellipse(a, b, r * k, r * 0.94, 0.6, -1.4, 1.4); x.stroke(); }
}

export function buatDesain(x: X, W: number, H: number, pusat: { x: number; y: number }) {
  const huruf = getComputedStyle(document.documentElement).getPropertyValue("--font-besley").trim() || "Georgia, serif";
  // Mulai di tengah pengerjaan supaya layarnya langsung berisi
  let T = 7.6;
  const kursor = () => { let i = 0; while (i < JALAN.length - 2 && T > JALAN[i + 1][0]) i++; const [a, b] = [JALAN[i], JALAN[i + 1]], t = halus(a[0], b[0], T); return [antara(a[1], b[1], t), antara(a[2], b[2], t)]; };
  const pilih = (a: number, b: number, w: number, h: number) => {
    x.strokeStyle = UNGU; x.lineWidth = 2; x.strokeRect(a, b, w, h); x.fillStyle = "#fff"; x.lineWidth = 1.2;
    for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { x.beginPath(); x.arc(a + i * w, b + j * h, 5, 0, 7); x.fill(); x.stroke(); }
  };
  const lambang = (i: number, a: number, b: number) => {
    x.lineWidth = 1.7; x.lineJoin = x.lineCap = "round"; x.beginPath();
    if (i === 0) { x.roundRect(a - 8, b - 8, 16, 16, 3); x.moveTo(a - 8, b - 2); x.lineTo(a + 8, b - 2); x.moveTo(a - 1, b - 2); x.lineTo(a - 1, b + 8); }
    else if (i === 1) { x.arc(a - 4, b - 4, 4.4, 0, 7); x.roundRect(a + 1, b + 1, 8, 8, 1.5); x.moveTo(a + 5, b - 9); x.lineTo(a + 9.5, b - 1.5); x.lineTo(a + 0.5, b - 1.5); x.closePath(); }
    else if (i === 2) { x.moveTo(a - 7, b - 5); x.lineTo(a - 7, b - 8); x.lineTo(a + 7, b - 8); x.lineTo(a + 7, b - 5); x.moveTo(a, b - 8); x.lineTo(a, b + 8); x.moveTo(a - 3, b + 8); x.lineTo(a + 3, b + 8); }
    else if (i === 3) { x.moveTo(a - 8, b + 5); x.lineTo(a - 9, b - 5); x.lineTo(a - 4, b - 1); x.lineTo(a, b - 8); x.lineTo(a + 4, b - 1); x.lineTo(a + 9, b - 5); x.lineTo(a + 8, b + 5); x.closePath(); }
    else if (i === 4) { x.moveTo(a, b + 4); x.lineTo(a, b - 8); x.moveTo(a - 5, b - 3); x.lineTo(a, b - 8); x.lineTo(a + 5, b - 3); x.moveTo(a - 8, b + 3); x.lineTo(a - 8, b + 8); x.lineTo(a + 8, b + 8); x.lineTo(a + 8, b + 3); }
    else for (const [c, d] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) { x.moveTo(a + c + 2.6, b + d); x.arc(a + c, b + d, 2.6, 0, 7); }
    x.stroke();
  };

  return (dt: number) => {
    T = (T + dt) % LAMA;
    const [kx, ky] = kursor(), teks = T > 10.8 && T < 19.4, pudar = 1 - halus(28.8, 29.7, T);
    pusat.x = kx / W; pusat.y = ky / H;
    x.save(); x.fillStyle = "#eef0f4"; x.fillRect(0, 0, W, H);

    // Halaman desain
    x.save(); x.shadowColor = "rgba(20,24,40,.18)"; x.shadowBlur = 14; x.shadowOffsetY = 3; x.fillStyle = "#fff"; x.fillRect(HAL.x, HAL.y, HAL.w, HAL.h); x.restore();
    let sorot: [number, number, number, number] | null = null;
    x.save(); x.beginPath(); x.rect(HAL.x, HAL.y, HAL.w, HAL.h); x.clip(); x.globalAlpha = pudar;
    if (T > 1.4) { x.save(); x.globalAlpha = pudar * halus(1.4, 1.7, T); x.fillStyle = "#1d4f63"; x.fillRect(HAL.x, HAL.y, HAL.w, HAL.h); x.restore(); }
    if (T > 4.1) { const r = antara(45, 116, halus(4.6, 5.6, T)); x.fillStyle = "#e8a5ad"; x.beginPath(); x.arc(CX, 250, r, 0, 7); x.fill(); if (T < 6.8) sorot = [CX - r, 250 - r, r * 2, r * 2]; }
    if (T > 8.1) { const r = antara(30, 102, halus(8.6, 9.6, T)); kucing(x, CX, 258, r); if (T < 10.8) sorot = [CX - r, 258 - r, r * 2, r * 2]; }
    const ketikan = (s: string, mulai: number, akhir: number, y: number, font: string, warna: string, t: number) => {
      if (T < mulai) return;
      const isi = s.slice(0, Math.floor(antara(0, s.length + 0.99, Math.min(1, Math.max(0, (T - mulai - 0.4) / (akhir - mulai - 0.8)))))); tulis(x, isi, CX, y, font, warna, "center");
      const w = Math.max(24, x.measureText(isi).width);
      if (T < akhir) { sorot = [CX - w / 2 - 10, y - t / 2, w + 20, t]; if (Math.sin(T * 9) > -0.3) { x.fillStyle = warna; x.fillRect(CX + w / 2 + 2, y - t * 0.32, 2, t * 0.64); } }
    };
    ketikan("Qumies", 11.9, 15.4, 412, `800 50px ${huruf}`, "#f6f2e8", 56);
    ketikan("Kucing tersayang", 15.5, 19.3, 453, `500 19px ${huruf}`, "#f3d9dc", 28);
    if (T > 21.7) { kembang(x, 386, 146, 27); if (T < 22.3) sorot = [357, 117, 58, 58]; }
    if (T > 22.3) { const u = halus(22.3, 23.6, T), a = antara(400, 606, u), b = antara(162, 440, u); kembang(x, a, b, 27); if (T < 24.6) sorot = [a - 29, b - 29, 58, 58]; }
    x.restore();
    if (sorot) pilih(...(sorot as [number, number, number, number]));

    // Bilah samping dan panel
    x.fillStyle = "#fff"; x.fillRect(0, 44, 222, H - 44); x.fillStyle = "#e4e6eb"; x.fillRect(62, 44, 1, H); x.fillRect(221, 44, 1, H);
    REL.forEach((n, i) => { const aktif = i === (teks ? 2 : 1), b = 70 + i * 54; if (aktif) kotak(x, 14, b - 16, 34, 32, 8, "#efe5ff"); x.strokeStyle = aktif ? UNGU : ABU; lambang(i, 31, b); tulis(x, n, 31, b + 25, `${aktif ? 600 : 500} 10.5px ${UI}`, aktif ? UNGU : ABU, "center"); });
    if (teks) {
      kotak(x, 74, 58, 136, 34, 8, UNGU); tulis(x, "Tambah kotak teks", 142, 75, `600 12px ${UI}`, "#fff", "center");
      kotak(x, 74, 106, 136, 44, 8, "#f1f2f6"); tulis(x, "Tambah judul", 142, 128, `700 17px ${UI}`, TINTA, "center");
      kotak(x, 74, 156, 136, 34, 8, "#f1f2f6"); tulis(x, "Tambah subjudul", 142, 173, `600 13px ${UI}`, TINTA, "center");
      kotak(x, 74, 196, 136, 28, 8, "#f1f2f6"); tulis(x, "Tambah teks isi", 142, 210, `400 11px ${UI}`, TINTA, "center");
      tulis(x, "Kombinasi font", 74, 246, `600 12px ${UI}`, TINTA);
      [["#fbe9e4", "Halo", "#a2432c"], ["#e2eef0", "Meong", "#1d4f63"], ["#f3ecd9", "Teman", "#7a5a1e"], ["#efe5ff", "Rumah", "#5a26b0"]].forEach(([l, s, w], i) => { const a = 74 + (i % 2) * 71, b = 260 + Math.floor(i / 2) * 71; kotak(x, a, b, 65, 65, 8, l); tulis(x, s, a + 32.5, b + 33, `700 15px ${i % 2 ? huruf : UI}`, w, "center"); });
    } else {
      x.strokeStyle = "#c9cdd6"; x.lineWidth = 1.2; x.beginPath(); x.roundRect(74, 56, 136, 30, 8); x.stroke(); tulis(x, "Cari elemen", 100, 71, `400 12px ${UI}`, ABU); x.strokeStyle = ABU; x.lineWidth = 1.6; x.beginPath(); x.arc(86, 70, 4.5, 0, 7); x.moveTo(89.5, 73.5); x.lineTo(93, 77); x.stroke();
      tulis(x, "Warna latar", 74, 101, `600 11px ${UI}`, TINTA);
      ["#f6f2e8", "#e8a5ad", "#1d4f63", "#c9713a", "#22262b"].forEach((w, i) => { x.fillStyle = w; x.beginPath(); x.arc(86 + i * 28, 124, 11, 0, 7); x.fill(); x.strokeStyle = i === 2 && T > 1.4 ? UNGU : "rgba(0,0,0,.14)"; x.lineWidth = i === 2 && T > 1.4 ? 2.4 : 1; x.stroke(); });
      tulis(x, "Bentuk", 74, 154, `600 12px ${UI}`, TINTA);
      for (let i = 0; i < 3; i++) kotak(x, 74 + i * 47, 168, 42, 42, 8, "#f1f2f6");
      x.fillStyle = "#e8a5ad"; x.beginPath(); x.arc(95, 189, 14, 0, 7); x.fill(); kotak(x, 129, 176, 26, 26, 3, "#7fb0ba"); x.fillStyle = "#e6b95c"; x.beginPath(); x.moveTo(189, 174); x.lineTo(204, 202); x.lineTo(174, 202); x.fill();
      tulis(x, "Grafis", 74, 230, `600 12px ${UI}`, TINTA);
      for (let i = 0; i < 4; i++) kotak(x, 74 + (i % 2) * 71, 246 + Math.floor(i / 2) * 71, 65, 65, 8, i % 2 ? "#dfe9ec" : "#f3d9dc");
      kucing(x, 106.5, 281, 25); kembang(x, 177.5, 278.5, 24); benang(x, 106.5, 349.5, 20);
      x.strokeStyle = "#4e8f62"; x.lineWidth = 3; x.beginPath(); x.moveTo(177, 374); x.quadraticCurveTo(175, 350, 180, 326); x.stroke(); x.fillStyle = "#4e8f62"; for (const [a, b, r] of [[167, 342, -0.6], [188, 338, 0.6], [166, 358, -0.6], [188, 354, 0.6]]) { x.beginPath(); x.ellipse(a, b, 11, 5.5, r + Math.PI * (r < 0 ? 1.33 : -0.33), 0, 7); x.fill(); }
    }

    // Bilah alat di atas halaman
    x.save(); x.shadowColor = "rgba(20,24,40,.16)"; x.shadowBlur = 8; x.shadowOffsetY = 1; kotak(x, 362, 54, 266, 34, 9, "#fff"); x.restore();
    if (teks && T > 11.9) { tulis(x, "Besley", 376, 71, `500 13px ${UI}`, TINTA); tulis(x, T < 15.5 ? "−   50   +" : "−   19   +", 476, 71, `500 13px ${UI}`, TINTA, "center"); tulis(x, "B", 534, 71, `800 14px ${UI}`, TINTA, "center"); tulis(x, "I", 560, 71, `italic 500 14px Georgia, serif`, TINTA, "center"); tulis(x, "U", 584, 71, `500 13px ${UI}`, TINTA, "center"); x.fillStyle = TINTA; x.fillRect(579, 79, 10, 1.4); }
    else { ["#1d4f63", "#e8a5ad", "#fbf7ee"].forEach((w, i) => { x.fillStyle = w; x.beginPath(); x.arc(382 + i * 24, 71, 8.5, 0, 7); x.fill(); x.strokeStyle = "rgba(0,0,0,.16)"; x.lineWidth = 1; x.stroke(); }); tulis(x, "Edit", 464, 71, `500 12.5px ${UI}`, TINTA); tulis(x, "Animasi", 504, 71, `500 12.5px ${UI}`, TINTA); tulis(x, "Posisi", 570, 71, `500 12.5px ${UI}`, TINTA); }

    // Bilah atas dan bawah
    const g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, "#00b8c8"); g.addColorStop(0.55, "#5a55e0"); g.addColorStop(1, "#7d2ae8"); x.fillStyle = g; x.fillRect(0, 0, W, 44);
    x.strokeStyle = "#fff"; x.lineWidth = 2; x.beginPath(); for (const b of [16, 22, 28]) { x.moveTo(18, b); x.lineTo(34, b); } x.stroke();
    tulis(x, "File", 52, 22, `600 13px ${UI}`, "#fff"); tulis(x, "Ubah ukuran", 92, 22, `600 13px ${UI}`, "#fff"); tulis(x, "Poster Qumies", 468, 22, `500 13px ${UI}`, "#fff", "right");
    x.fillStyle = "#f3d9dc"; x.beginPath(); x.arc(640, 22, 13, 0, 7); x.fill(); benang(x, 640, 22, 8); kotak(x, 666, 7, 88, 30, 8, "#fff"); tulis(x, "Bagikan", 710, 22, `600 13px ${UI}`, TINTA, "center");
    x.fillStyle = "#fff"; x.fillRect(222, H - 34, W - 222, 34); tulis(x, "Catatan", 238, H - 17, `500 11.5px ${UI}`, ABU); kotak(x, 560, H - 18.5, 96, 3, 1.5, "#d3d7df"); kotak(x, 560, H - 18.5, 42, 3, 1.5, UNGU); x.fillStyle = UNGU; x.beginPath(); x.arc(602, H - 17, 6, 0, 7); x.fill(); tulis(x, "48%", 672, H - 17, `500 11.5px ${UI}`, ABU); tulis(x, "1 / 1", 718, H - 17, `500 11.5px ${UI}`, ABU);

    // Benda yang sedang diseret dari panel, lalu kursornya
    if (T > 2.8 && T <= 4.1) { x.fillStyle = "#e8a5ad"; x.beginPath(); x.arc(kx, ky, antara(14, 45, halus(2.9, 4.1, T)), 0, 7); x.fill(); }
    if (T > 6.8 && T <= 8.1) kucing(x, kx, ky, antara(25, 30, halus(6.9, 8.1, T)));
    if (T > 20.4 && T <= 21.7) kembang(x, kx, ky, 26);
    for (const k of KLIK) if (T >= k && T < k + 0.4) { const u = (T - k) / 0.4; x.strokeStyle = `rgba(139,61,255,${0.7 * (1 - u)})`; x.lineWidth = 3; x.beginPath(); x.arc(kx, ky, 6 + u * 16, 0, 7); x.stroke(); }
    x.translate(kx, ky); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, 21); x.lineTo(5, 16.5); x.lineTo(8.6, 24.5); x.lineTo(12.4, 22.8); x.lineTo(8.9, 15); x.lineTo(15.5, 14.6); x.closePath(); x.fillStyle = "#14171c"; x.fill(); x.strokeStyle = "#fff"; x.lineWidth = 1.6; x.stroke();
    x.restore();
  };
}
