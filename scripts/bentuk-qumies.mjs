// Membentuk permukaan tubuh Qumies atau Milo dan menulisnya ke public/model/<nama>.bin.
// Satuan mm. Sumbu di sini: +X kiri Qumies, -Y depan, +Z atas. Berkas hasil memakai sumbu three.js.
// Jalankan: npm run bentuk (keduanya), atau node scripts/bentuk-qumies.mjs milo
import { writeFileSync } from "node:fs";

const STEP = 0.7;
const MILO = process.argv[2] === "milo";
// Milo sudah besar: pipi, moncong, dan lehernya lebih lebar, ujung telinganya lebih bulat
const B = MILO
  ? { kepala: [13, 13, 11], pipi: [[7, -3.2, -4], [6.3, 7.2, 6.2]], moncong: [[15.4, 12.6, 12.4], [10.4, 7.4, 7.6]], batang: [8.6, 6.6, 5], kumis: [[2.65, -13.9, -8], [3.1, 2.7, 2.25]], dagu: [2.7, 2.4, 1.9], hidung: 1, mata: 2.2, miring: 40, bulu: 0.7,
      telinga: [[16.5, 9.6, 7], [15.4, 7.8, 6], [11.4, 5, 4.4], [5.6, 2.6, 3.2]], rongga: [[12.8, 8.4, 5], [13, 8, 5], [9.4, 4.8, 3.4], [3.4, 2, 2]],
      badan: [[37, 38, 35], [31, 34, 32], [24, 25, 25], [19.5, 18.5, 20]], bahu: [[9, 15.5, 15], [9, 12, 12]], lengan: [9.8, 8, 7.8], lenganLepas: [[8.2, 9.8, 10], 9.6, 8.1, 7.8], paha: [[14.4, 25.5, 28.5], [12.8, 22.5, 24.5], [10.6, 13.6, 15.4]], ekor: [10.4, 9.6, 9, 8.6, 7.8, 6.2, 3] }
  : { kepala: [12.4, 13, 11], pipi: [[6.4, -3.4, -3.4], [5.4, 7, 5.4]], moncong: [[14, 12, 11.6], [8.6, 6.8, 6.6]], batang: [7.4, 5, 4], kumis: [[2.25, -13.9, -8], [2.7, 2.6, 2]], dagu: [2.1, 2.3, 1.65], hidung: 1, mata: 2.5, miring: 33, bulu: 1,
      telinga: [[15.5, 9.6, 7], [13.8, 7.6, 6], [8.8, 4.6, 4], [2.4, 2, 2]], rongga: [[11.8, 8.4, 5], [11.4, 7.8, 5], [6.8, 4.4, 3], [1.2, 1.6, 1]],
      badan: [[34, 36, 33], [26, 31, 29], [18.5, 20.5, 22], [14.6, 14, 18]], bahu: [[7.6, 14, 14], [7.6, 10.5, 11]], lengan: [8.6, 6.6, 6.6], lenganLepas: [[7.2, 8.6, 9], 8.4, 6.7, 6.6], paha: [[13, 24, 27], [11.4, 21, 23], [9.4, 12.5, 14.5]], ekor: [9, 8, 7.4, 7, 6.2, 4.6, 2] };
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z);

function ell(p, c, r) {
  const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2];
  const k0 = len(x / r[0], y / r[1], z / r[2]);
  if (k0 < 1e-6) return -Math.min(...r);
  return (k0 * (k0 - 1)) / len(x / r[0] ** 2, y / r[1] ** 2, z / r[2] ** 2);
}
const spline = (P, u) => {
  const n = P.length - 1, i = Math.min(Math.floor(u * n), n - 1), t = u * n - i;
  const g = (k) => P[clamp(k, 0, n)];
  const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
  return b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * t ** 3));
};
// Rangkaian elipsoid di sepanjang lengkungan; ukuran ditulis sebagai diameter
function limb(P, D, n = 14) {
  const R = D.map((d) => (Array.isArray(d) ? d : [d, d, d]).map((v) => v / 2));
  const S = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, k = u * (R.length - 1), a = Math.min(Math.floor(k), R.length - 2);
    S.push([spline(P, u), R[a].map((v, j) => mix(v, R[a + 1][j], k - a))]);
  }
  return (p) => { let d = 1e9; for (const [c, r] of S) d = Math.min(d, ell(p, c, r)); return d; };
}

// ---- derau halus
const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t), a = f(x - X), b = f(y - Y), c = f(z - Z);
  const g = (i, j, k) => hash(X + i, Y + j, Z + k);
  return mix(mix(mix(g(0, 0, 0), g(1, 0, 0), a), mix(g(0, 1, 0), g(1, 1, 0), a), b), mix(mix(g(0, 0, 1), g(1, 0, 1), a), mix(g(0, 1, 1), g(1, 1, 1), a), b), c) * 2 - 1;
}

// ---- kepala (sumbu lokal, pusat di HEAD)
const HEAD = [0, -8, 74];
const EYE = [6.3, -9.5, 0.2], EYE_R = B.mata;
const rad = Math.PI / 180;
const [ax, ay, az] = [13 * rad, B.miring * rad, 26 * rad];
const earLocal = (q) => {
  let x = Math.abs(q[0]) - 9.2, y = q[1] - 4, z = q[2] - 4.4;
  [x, y] = [x * Math.cos(az) + y * Math.sin(az), -x * Math.sin(az) + y * Math.cos(az)];
  [x, z] = [x * Math.cos(ay) - z * Math.sin(ay), x * Math.sin(ay) + z * Math.cos(ay)];
  [y, z] = [y * Math.cos(ax) + z * Math.sin(ax), -y * Math.sin(ax) + z * Math.cos(ax)];
  return [x, y, z];
};
const earOut = limb([[0, 0, -2], [0.6, 0.6, 7], [0.6, 1.4, 14.6], [0, 1.8, 21]], B.telinga, 26);
const earIn = limb([[0, -3.4, -0.6], [0.6, -2.7, 7], [0.6, -1, 14], [0, 0.3, 19.4]], B.rongga, 26);
// Wajah mengerucut dari pipi ke moncong yang kecil
const muzzle = limb([[0, -6, -5], [0, -12.4, -6.9]], B.moncong, 8);
const bridge = limb([[0, -8, 4], [0, -12, -0.8], [0, -14.6, -5]], B.batang, 10);
// Tulang rahang bawah: dari dagu, menerus ke belakang sampai sudut rahang di bawah telinga
const jaw = limb([[0.5, -12.4, -10.9], [2.7, -7.8, -10.4], [5.5, -2, -9.1], [7.2, 2.5, -7]], [[3.2, 4.2, 3.6], [4.6, 5.6, 4.8], [6, 7, 6], [6.4, 7.4, 7.4]], 14);
// 1 di seluruh kepala termasuk dagu, turun ke 0 di leher
const headness = (q) => q[2] - (q[1] + 4) * (q[1] < -4 ? 0.9 : 0.25);
// Hidung segitiga: lebar di atas, meruncing ke garis mulut
const hidung = (q) => smin(ell([Math.abs(q[0]), q[1], q[2]], [0.95 * B.hidung, -15.9, -5.1], [1.45 * B.hidung, 1.15, 0.85 * B.hidung]), ell(q, [0, -16.1, -5.9], [1.05 * B.hidung, 1.05, 1.35]), 1);
// Profil samping: dahi landai ke belakang, moncong maju. Bentuk dan corak wajah ditulis sebelum digeser
const profil = (q) => [q[0], q[1] - mix(-1.5, 3, smooth(-6, 11, q[2])) * smooth(5, -6, q[1]), q[2]];
function sdHead(asal) {
  const q = profil(asal);
  const m = [Math.abs(q[0]), q[1], q[2]];
  let d = ell(q, [0, 0, 0], B.kepala);
  d = smin(d, ell(m, ...B.pipi), 4);
  d = smin(d, muzzle(q), 3.4);
  d = smin(d, bridge(q), 3);
  // Pipi mengisi antara mata dan moncong, supaya mukanya tidak runcing
  d = smin(d, ell(m, [4.4, -8.6, -5.2], [4, 4.6, 3.8]), 2.5);
  // Bantalan kumis: dua gundukan kecil di kiri dan kanan garis bibir
  d = smin(d, ell(m, ...B.kumis), 0.8);
  d = smin(d, jaw(m), 2);
  d = smin(d, ell(q, [0, -5, -9.4], [4, 7.5, 3.4]), 2.4);
  d = smin(d, ell(q, [0, -12.3, -11.4], B.dagu), 0.7);
  d = smax(d, -ell(m, [EYE[0], EYE[1] - 1.2, EYE[2]], [EYE_R + 0.05, EYE_R + 0.6, EYE_R - 0.35]), 0.5);
  if (q[2] > -4) {
    const e = earLocal(q);
    d = smin(d, smax(earOut(e), -earIn(e), 0.6), 2.6);
  }
  return smin(d, hidung(q), 0.4);
}

// ---- badan
const torso = limb([[0, 17, 17], [0, 11, 33], [0, 0.8, 49], [0, -2.6, 63]], B.badan, 26);
const shoulder = limb([[7.8, -2, 43], [8.8, 0, 30]], B.bahu);
const legF = limb([[8.6, -2, 30], [8.1, -8, 16], [7.8, -10, 5]], B.lengan);
const thigh = limb([[14, 20, 17], [15.5, 8, 17], [15.5, 1, 12]], B.paha);
const shin = limb([[15.5, 14, 3.6], [16, 0, 3.4]], [7.5, 7.6]);
const JARI = [[-3, -4, 2.6, 2.8], [-1.05, -5.2, 2.8, 2.9], [1.05, -5.2, 2.8, 2.9], [3, -4, 2.6, 2.8]];
function paw(x, y, z) {
  const q = [x, y, z];
  let d = ell(q, [0, 0, 3.8], [4.3, 5.5, 3.4]);
  for (const [tx, ty, tz, ry] of JARI) d = smin(d, ell(q, [tx, ty, tz], [1.6, ry, 2.2]), 0.6);
  return smin(d, pads(q), 0.25);
}
// Bantalan telapak: satu bantalan besar berlekuk tiga, dan satu bantalan lonjong di tiap jari
function pads(q) {
  let d = smin(ell(q, [0, 0.2, 0.75], [1.7, 1.7, 0.95]), ell([Math.abs(q[0]), q[1], q[2]], [1.45, 1.3, 0.8], [1.15, 1.25, 0.9]), 0.5);
  for (const [tx, ty] of JARI) d = Math.min(d, ell(q, [tx * 1.04, ty - 0.5, 0.85], [0.92, 1.3, 0.95]));
  return d;
}
const pawF = (m) => paw(m[0] - 7.8, m[1] + 11.6, m[2]);
const pawH = (m) => paw(m[0] - 16.4, m[1] + 3, m[2]);
const sdLegF = (m) => smin(legF(m), pawF(m), 1.5);
const sdHaunch = (m) => smin(smin(thigh(m), shin(m), 3), pawH(m), 1.5);
function sdBody(p) {
  const m = [Math.abs(p[0]), p[1], p[2]];
  let d = torso(p);
  d = smin(d, ell(p, [0, -7.5, 46], [7.4, 6, 11]), 6);
  d = smin(d, shoulder(m), 6);
  // Kaki kanan depan dibuat terpisah (sdPaw) supaya bisa terangkat tanpa menarik kulit di dekatnya
  if (p[0] > 0) d = smin(d, sdLegF(m), 3);
  d = smin(d, sdHaunch(m), 4);
  d = smin(d, sdHead([p[0] - HEAD[0], p[1] - HEAD[1], p[2] - HEAD[2]]), 3);
  return smax(d, -p[2], 0.4);
}
const legLoose = limb([[8.4, -1.5, 34], [8.4, -3.4, 27], [8.1, -8, 16], [7.8, -10, 5]], B.lenganLepas, 24);
const sdPaw = (p) => { const m = [-p[0], p[1], p[2]]; return smax(smin(legLoose(m), pawF(m), 1.5), -p[2], 0.4); };
const TAIL = [[0, 29, 9], [11, 34, 5.4], [21.5, 28.5, 4.4], [27.6, 11, 4.2], [27.4, -5, 3.9], [21.5, -18, 3.2], [15.5, -23.5, 2.6]];
const tail = limb(TAIL, B.ekor, 48);
const tailAt = (p) => { let b = 1e9, u = 0; for (let i = 0; i <= 80; i++) { const c = spline(TAIL, i / 80), d = len(p[0] - c[0], p[1] - c[1], p[2] - c[2]); if (d < b) { b = d; u = i / 80; } } return u; };

// ---- warna, diambil dari foto
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const C = { putih: hex("#fbf9f5"), gelap: hex("#363230"), tipis: hex("#6b635e"), kulit: hex("#bd978a"), luka: hex("#7f584d"), kerak: hex("#a98a6c"), krem: hex("#eaddca"), hidung: hex("#442f2c"), dalam: hex("#7b5a55"), ujung: hex("#564039"), kelabu: hex("#8f8079"), kusam: hex("#7d6750"), batang: hex("#a48785") };
// Warna Milo dihitung dari fotonya bersama Qumies, dengan bulu putih Qumies sebagai acuan
if (MILO) Object.assign(C, { putih: hex("#fff2e2"), krem: hex("#fde5d0"), tipis: hex("#b99a86"), kulit: hex("#dcaea2"), luka: hex("#8b5f55"), kerak: hex("#5f4a43"), kelabu: hex("#a08e84"), hidung: hex("#dc9c92"), dalam: hex("#f2c0b8"), ujung: hex("#dc9f9a") });
const ORANYE = hex("#f5c5a4"), BELANG = hex("#dca37e");
const cmix = (a, b, t) => a.map((v, i) => mix(v, b[i], clamp(t)));
const blaze = limb([[-0.8, -13, 3], [-0.8, -10.6, 7]], [8, 5], 8);
// Bintik pangkal kumis, berderet di kedua sisi moncong
const BINTIK = [0, 1, 2].flatMap((r) => [0, 1, 2, 3].map((c) => [2.1 + c * 1 + r * 0.2, -6.9 - r * 0.95 + c * 0.25]));
const patches = [
  limb([[-0.4, 11, 56], [-1.6, 15, 51], [-3.4, 18, 46]], [8, 12, 7]),
  limb([[-12.2, 1, 49], [-14, 4, 43], [-15.4, 6, 36]], [9, 12, 9]),
  limb([[-9, 24, 42], [-14, 28, 35]], [7, 8]),
  limb([[-12, 36, 5], [2, 38, 8], [16, 33, 15]], [11, 14, 16]),
];
const RIM = [[0.2, 1.2, 21], [2.6, 0.6, 16.6], [5, 0, 11.6], [6.8, -0.4, 6], [7.2, -1.2, 1.4], [6, -2.6, -2]];
const rim = limb(RIM, [2.4, 2.4, 2.7, 3.1, 3.4, 3.2], 30);
const rimR = limb([[6.8, -0.6, 3], [6, -2.6, -2]], [2, 2.4]);

// Mengembalikan warna, panjang bulu, arah rebah, dan kerapatan di satu titik
function paint(p, n, kakiLepas) {
  const m = [Math.abs(p[0]), p[1], p[2]], q = profil([p[0], p[1] - HEAD[1], p[2] - HEAD[2]]);
  const n1 = noise(p[0] * 0.55, p[1] * 0.55, p[2] * 0.3), n2 = noise(p[0] * 1.5, p[1] * 1.5, p[2] * 1.5), n3 = noise(p[0] * 2.6 + 9, p[1] * 2.6, p[2] * 2.6);
  const inHead = smooth(-15, -8, headness(q));
  let col = C.putih, L, flow = [p[0] * 0.012, 0.42, -0.9], dens = 1;
  const legs = Math.min(sdLegF(m), pawH(m)), body = Math.min(torso(p), thigh(m));
  const legish = smooth(2.5, -1, legs - body) * smooth(33, 22, p[2]) * (p[0] < 0 && !kakiLepas && pawH(m) > 6 ? 0.25 : 1);
  L = mix(4.9, 1.4, legish);
  if (m[0] < 9 && p[1] < -4 && p[2] > 34) L = 5.6;
  L = mix(L, 3.4, smooth(26, 12, p[2]) * (1 - legish));
  // Bulu lebih panjang ke arah siku, supaya kulitnya tetap tertutup saat kaki menekuk
  if (legish > 0.3) { flow = [0, 0.15, -1]; L = Math.max(L, mix(1.4, 3, smooth(10, 23, p[2]) * (0.55 + 0.45 * smooth(-0.4, 0.5, n[1])))); }
  // Perut depan dan sela kaki
  const foot = Math.min(pawF(m), pawH(m));
  if (foot < 1.2) { L = mix(0.75, L, smooth(-0.4, 1.2, foot)); flow = [0, -0.8, -0.5]; col = cmix(C.krem, C.putih, Math.max(0.5, smooth(1, 7, p[2]))); if (n[2] < -0.3) { const bantalan = Math.min(pads([m[0] - 7.8, m[1] + 11.6, m[2]]), pads([m[0] - 16.4, m[1] + 3, m[2]])); L = 0.9; flow = [0, -1, -0.1]; if (bantalan < 0.22) { col = C.kulit; L = 0; } } }
  let dark = 1e9;
  if (MILO) {
    // Punggung dan sisi badan oranye pucat dengan belang samar; dada, perut, dan kakinya krem
    const punggung = smooth(-9, 7, p[1] + m[0] * 0.35 + n1 * 1.5) * (1 - legish) * smooth(3, 12, p[2]);
    const belang = smooth(0.1, 0.9, Math.sin(p[2] * 0.62 + p[1] * 0.22 + noise(p[0] * 0.12, p[1] * 0.12, p[2] * 0.12) * 2.4));
    col = cmix(col, cmix(ORANYE, BELANG, belang * 0.5 + n2 * 0.12), punggung * 0.92);
    col = cmix(col, C.krem, 0.7 * legish * smooth(5, 16, p[2]));
  } else for (const s of patches) dark = Math.min(dark, s(p));
  col = cmix(col, C.gelap, smooth(0.7, -0.5, dark + n1 * 1.5 + n2 * 0.5));

  if (inHead > 0) {
    let hc = C.putih, hl, hf;
    const e = earLocal(q), left = p[0] > 0, qm = [Math.abs(q[0]), q[1], q[2]];
    const fromNose = len(q[0], q[1] + 16, q[2] + 5);
    hl = mix(0.55, 2.7, smooth(3, 17, fromNose));
    if (q[2] < -3 && fromNose > 12) hl = 3.2;
    hf = [q[0] * 1.1, q[1] + 16, (q[2] + 5) * 0.9];
    if (MILO) {
      // Ubun-ubun oranye pucat bergaris samar, pipi luar lebih hangat, moncong dan sekitar mata krem
      const atas = smooth(1, 10, q[2] + Math.max(0, q[1]) * 0.6), samping = smooth(6, 12.5, qm[0]) * smooth(-13, -3, q[1]);
      const garis = smooth(0.25, 1, Math.sin(qm[0] * 1.7 + 0.8 + n1 * 0.5)) * smooth(3, 8, q[2]) * smooth(9, -2, q[1]);
      hc = cmix(hc, ORANYE, 0.75 * Math.max(atas * 0.75, samping, smooth(-2, 9, q[1])) + n1 * 0.06);
      hc = cmix(hc, BELANG, 0.42 * garis);
      // Bercak kelabu di batang hidung
      const br = smooth(1, -1.2, ell(q, [0, -13.6, -1.6], [2.5, 4.2, 3.6]) + n2 * 0.9);
      hc = cmix(hc, C.kelabu, br * clamp(0.36 + n3 * 0.75)); hl *= mix(1, 0.7, br);
    } else {
    // Topi gelap di ubun-ubun; tepinya naik di tengah dahi dan turun ke pangkal telinga kiri
    let hd = Math.min(ell(q, [0, 6, 6], [15, 12.5, 12]), ell(q, [0.6, -3, 9], [11, 9, 7]));
    const bz = blaze(q);
    hd = Math.max(hd, 5.1 + 2.2 * Math.exp(-(((q[0] + 1.4) / 2.8) ** 2)) - 2.2 * smooth(3, 9, q[0]) - q[2] - Math.max(0, q[1] + 3) * 1.5);
    // Dua bintik kecil di atas mata kanan
    hd = Math.min(hd, ell(q, [-4.1, -11, 4.1], [0.75, 3, 1.35]) + 0.3, ell(q, [-2.7, -11.6, 3.6], [0.5, 3, 0.7]) + 0.5);
    hc = cmix(hc, cmix(C.gelap, C.tipis, clamp(n3 * 0.6 + n2 * 0.25)), smooth(0.6, -0.5, hd + n1 * 1.1 + n2 * 0.5));
    // Pelipis kiri dan sisi kanan: bulu tipis kelabu
    const tp = Math.min(ell(q, [10.6, -1.4, 6], [6, 7.8, 6]), ell(q, [-12, 1.6, 6.6], [4.5, 5, 4.2]));
    const thin = smooth(2.4, -1.8, tp + n1 * 1.2 + n2 * 0.7);
    hc = cmix(hc, cmix(C.tipis, C.gelap, 0.25 + n3 * 0.3), thin); hl = mix(hl, 2.2, thin); dens = mix(dens, 0.9, thin);
    // Dahi krem, batang hidung kemerahan, moncong kusam berbintik
    hc = cmix(hc, C.krem, 0.6 * smooth(1.2, -1, bz) * smooth(0.5, 1.5, hd));
    const br = smooth(0.9, -0.9, ell(q, [0, -14, -1.8], [2.7, 4.5, 4.2]) + n2 * 0.5); hc = cmix(hc, cmix(C.batang, n3 > 0.15 ? C.tipis : C.krem, clamp(Math.abs(n3) * 0.9)), 0.85 * br); hl *= mix(1, 0.7, br);
    }
    const mz = ell(q, [0, -15, -8.2], [5, 4.6, 4]);
    const speck = smooth(0.8, -0.8, mz);
    hc = cmix(hc, C.krem, 0.45 * speck); hc = cmix(hc, C.kelabu, speck * clamp(MILO ? n3 * 0.12 : 0.04 + n3 * 0.3));
    if (q[1] < -8) { let bt = 9; for (const [bx, bz2] of BINTIK) bt = Math.min(bt, Math.hypot(qm[0] - bx, q[2] - bz2)); hc = cmix(hc, C.tipis, (MILO ? 0.4 : 0.85) * smooth(0.52, 0.2, bt)); }
    // Sekitar mata: kulit lebih terbuka
    const de = q[1] < -6 ? Math.hypot(qm[0] - EYE[0], (q[2] - EYE[2]) * 1.19) : 99;
    const lid = smooth(EYE_R + 2, EYE_R + 0.5, de); hc = cmix(hc, C.kulit, 0.1 * lid); hl *= mix(1, 0.6, smooth(EYE_R + 1.8, EYE_R + 0.5, de));
    if (de < EYE_R + 0.3) { const atas = smooth(0.2, 1.4, q[2]); hc = cmix(MILO ? [138, 98, 88] : cmix(C.kulit, C.hidung, 0.88), hc, atas); hl = 0.7 * atas; }
    // Telinga; bulu di pangkal bawahnya pendek supaya tidak mencuat
    hl *= mix(1, 0.4, smooth(2, 0, earOut(e)) * smooth(-7, -3, e[2]));
    if (e[2] > -1 && smax(earOut(e), -earIn(e), 0.6) < 0.7) {
      const up = smooth(-1, 4, e[2]), inner = earIn(e) < 0.5;
      const s = left ? 1 : -1, tilt = B.miring * rad;
      hf = [s * Math.sin(tilt), 0.15, Math.cos(tilt)];
      if (inner) { hc = cmix(C.dalam, C.ujung, clamp(0.1 + n2 * 0.25 + smooth(4, 18, e[2]) * 0.7)); hl = 0; }
      else { hc = cmix(hc, MILO ? cmix(ORANYE, C.kulit, 0.3 + n2 * 0.15) : cmix(C.tipis, C.gelap, 0.35 + n2 * 0.2), up); hl = mix(hl, 1.15, up); dens = mix(dens, 0.55, up); }
      // Tepi telinga Milo gelap dan berbintik di sepanjang bibirnya
      const r = MILO ? Math.max(Math.abs(earOut(e)), Math.abs(earIn(e))) - 1 : left ? rim(e) : rimR(e);
      const sore = smooth(0.5, -0.4, r + n2 * 0.7) * (MILO ? 0.9 * smooth(1, 6, e[2]) : left ? 1 : 0.7);
      hc = cmix(hc, cmix(cmix(C.luka, C.ujung, smooth(1, 9, e[2])), C.kerak, clamp(0.12 + n3 * 0.8)), sore); if (sore > 0.4) hl = 0;
    }
    if (!MILO) {
    // Kulit terbuka di belakang telinga kiri dan kemerahan di sisi mata kiri
    const bare = smooth(0.7, -0.7, ell(q, [12.6, 8.6, -0.4], [4, 2.8, 3.5]) + n2 * 0.6);
    hc = cmix(hc, C.kulit, bare); hl = mix(hl, 0.5, bare);
    const red = smooth(0.7, -0.5, Math.min(ell(q, [11.2, -7.8, -0.6], [1.7, 1.7, 1.2]), ell(q, [11.8, -6.4, 0.6], [1.2, 1, 0.8])) + n3 * 0.5);
    hc = cmix(hc, C.luka, 0.35 * red); hl = mix(hl, 0.45, red);
    }
    // Hidung dan garis mulut
    if (hidung(q) < 0.22) { hc = cmix(C.hidung, MILO ? [92, 48, 44] : [12, 8, 8], 0.8 * smooth(0.2, -0.2, ell(qm, [1.75, -16.6, -5.35], [0.55, 0.9, 0.35]))); hl = 0; }
// Dari hidung turun satu garis, lalu bercabang mengikuti lengkung bawah kedua bantalan kumis
    const bibir = -9.5 - 0.75 * Math.sin(Math.min(1, qm[0] / 3.6) * Math.PI) + 0.5 * smooth(2.4, 4, qm[0]);
    const mouth = q[2] > -9.5 ? qm[0] * 1.3 : Math.abs(q[2] - bibir);
    if (q[1] < -10 && q[2] < -6.8 && q[2] > -10.9) hc = cmix(hc, MILO ? [176, 122, 112] : C.hidung, 0.8 * smooth(0.55, 0.1, Math.min(mouth, Math.abs(q[2] - bibir))) * smooth(4, 2.8, qm[0]));
    col = cmix(col, hc, inHead); L = mix(L, hl, inHead); flow = flow.map((v, i) => mix(v, hf[i] / (len(...hf) || 1), inHead));
  }
  return { col, L: L * B.bulu, flow, dens };
}

// ---- permukaan: naive surface nets
function surface(sd, lo, hi, step) {
  const N = lo.map((v, i) => Math.ceil((hi[i] - v) / step) + 1), [nx, ny, nz] = N;
  const F = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k);
  const K = 4, pos = (i, j, k) => [lo[0] + i * step, lo[1] + j * step, lo[2] + k * step];
  // Petak kasar dulu, supaya daerah yang jauh dari permukaan dilewati
  for (let k = 0; k < nz; k += K) for (let j = 0; j < ny; j += K) for (let i = 0; i < nx; i += K) {
    const c = pos(i + K / 2, j + K / 2, k + K / 2), d = sd(c), far = Math.abs(d) > step * K * 1.6 + 1;
    for (let c2 = k; c2 < Math.min(nz, k + K); c2++) for (let b = j; b < Math.min(ny, j + K); b++) for (let a = i; a < Math.min(nx, i + K); a++) F[at(a, b, c2)] = far ? d : sd(pos(a, b, c2));
  }
  const V = [], id = new Int32Array(nx * ny * nz).fill(-1), T = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let s = [0, 0, 0], c = 0;
    const f = []; for (let b = 0; b < 8; b++) f.push(F[at(i + (b & 1), j + ((b >> 1) & 1), k + (b >> 2))]);
    for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) if (!(a & bit)) { const b = a | bit; if (f[a] < 0 !== f[b] < 0) { const t = f[a] / (f[a] - f[b]); s[0] += (a & 1) + (bit === 1 ? t : 0); s[1] += ((a >> 1) & 1) + (bit === 2 ? t : 0); s[2] += (a >> 2) + (bit === 4 ? t : 0); c++; } }
    if (c) { id[at(i, j, k)] = V.length; V.push([lo[0] + (i + s[0] / c) * step, lo[1] + (j + s[1] / c) * step, lo[2] + (k + s[2] / c) * step]); }
  }
  const quad = (a, b, c, d, flip) => flip ? T.push(a, c, b, a, d, c) : T.push(a, b, c, a, c, d);
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const f = F[at(i, j, k)] < 0;
    if (f !== F[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !f);
    if (f !== F[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !f);
    if (f !== F[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !f);
  }
  const grad = (p, h = 0.25) => { const g = [0, 1, 2].map((a) => { const u = [...p], v = [...p]; u[a] += h; v[a] -= h; return sd(u) - sd(v); }), l = len(...g) || 1; return g.map((x) => x / l); };
  for (const v of V) { const g = grad(v), d = sd(v); for (let a = 0; a < 3; a++) v[a] -= g[a] * d * 0.9; }
  return { V, T, G: V.map((v) => grad(v)) };
}

console.time("bentuk");
const A = surface(sdBody, [-32, -30, -1.4], [32, 42, 101], STEP);
const E = surface((p) => smax(tail(p), -p[2] + 0.1, 0.3), [-8, -28, -1], [34, 41, 16], STEP);
const D = surface(sdPaw, [-15, -21, -1.4], [-2, 6, 41], 0.42);
const nv = A.V.length + D.V.length + E.V.length, awalKaki = A.V.length, awalEkor = awalKaki + D.V.length;
const idx = Uint32Array.from([...A.T, ...D.T.map((i) => i + awalKaki), ...E.T.map((i) => i + awalEkor)]);
const sdAll = (p) => Math.min(sdBody(p), sdPaw(p), tail(p), p[2] + 0.2);
const sdTanpaKaki = (p) => Math.min(sdBody(p), tail(p), p[2] + 0.2);
const buf = { pos: new Float32Array(nv * 3), nor: new Int8Array(nv * 4), flow: new Int8Array(nv * 4), col: new Uint8Array(nv * 4), w: new Uint8Array(nv * 4), fur: new Uint8Array(nv * 4) };
const toThree = ([x, y, z]) => [x, z, -y];
[...A.V, ...D.V, ...E.V].forEach((p, i) => {
  const isTail = i >= awalEkor, isPaw = !isTail && i >= awalKaki, n = isTail ? E.G[i - awalEkor] : isPaw ? D.G[i - awalKaki] : A.G[i];
  let r = isTail ? null : paint(p, n, isPaw), u = 0;
  if (isTail) {
    u = tailAt(p); const a = spline(TAIL, Math.max(0, u - 0.02)), b = spline(TAIL, Math.min(1, u + 0.02));
    r = { col: MILO ? cmix(cmix(C.krem, ORANYE, 0.55), BELANG, 0.75 * smooth(-0.1, 0.7, Math.sin(u * 62 + noise(...p.map((v) => v * 0.5))))) : cmix(C.gelap, C.tipis, 0.12 + 0.15 * noise(...p.map((v) => v * 0.8))), L: mix(3.6, 2.6, u), flow: b.map((v, k) => v - a[k]), dens: 1 };
  }
  let ao = 0; for (const h of [1, 2.2, 4, 7, 11]) ao += clamp((h - (isPaw || isTail ? sdAll : sdTanpaKaki)(p.map((v, k) => v + n[k] * h))) / h) / 5;
  if (isPaw) ao *= mix(1, 0.4, smooth(9, 24, p[2]));
  const dn = r.flow[0] * n[0] + r.flow[1] * n[1] + r.flow[2] * n[2]; let f = r.flow.map((v, k) => v - n[k] * dn); const fl = len(...f) || 1; f = f.map((v) => v / fl);
  const q = [p[0], p[1] - HEAD[1], p[2] - HEAD[2]], e = earLocal(q);
  const wHead = isTail ? 0 : smooth(-20, -8, headness(q));
  const wEar = !isTail && q[2] > 0 && earOut(e) < 1 ? smooth(0, 8, e[2]) : 0;
  // Kulit dan bulu di sekitar bahu kanan ikut tertarik saat lengannya terangkat
  const tb = clamp((40 - p[2]) / 14), wLeg = isPaw ? 1 : isTail ? 0 : 0.85 * smooth(11, 4, len(p[0] + 8.4, p[1] + 1 + tb * 1.5, p[2] - 40 + tb * 14)) * smooth(-1, -5, p[0]) * smooth(20, 27, p[2]);
  buf.pos.set(toThree(p), i * 3);
  buf.nor.set([...toThree(n).map((v) => Math.round(v * 127)), 0], i * 4);
  buf.flow.set([...toThree(f).map((v) => Math.round(v * 127)), 0], i * 4);
  buf.col.set([...r.col.map(Math.round), Math.round(255 * (1 - ao))], i * 4);
  // kepala, telinga (128 = tidak ada; >128 kiri; <128 kanan), ekor, kaki kanan depan
  buf.w.set([wHead * 255, 128 + Math.round(127 * wEar) * (p[0] > 0 ? 1 : -1), u * 255, wLeg * 255].map(Math.round), i * 4);
  buf.fur.set([Math.round(clamp(r.L / 8) * 255), Math.round(clamp(r.dens) * 255), 0, 0], i * 4);
});
writeFileSync(new URL(`../public/model/${MILO ? "milo" : "qumies"}.bin`, import.meta.url), Buffer.concat([Buffer.from(Uint32Array.of(nv, idx.length).buffer), ...[buf.pos, buf.nor, buf.flow, buf.col, buf.w, buf.fur, idx].map((a) => Buffer.from(a.buffer))]));
console.timeEnd("bentuk");
console.log({ nama: MILO ? "milo" : "qumies", titik: nv, segitiga: idx.length / 3 });
