import * as THREE from "three";
import type { Model, Sikap } from "./qumies";

const { clamp, damp, lerp, smoothstep } = THREE.MathUtils;
const TUNGGU_TOS = 6, ATAS = new THREE.Vector3(0, 1, 0);

/** Keadaan ruangan yang dilihat semua kucing */
export type Suasana = {
  jam: number; bolaMenarik: number; tenang: boolean;
  kamera: THREE.Camera; tablet: THREE.Object3D; pusatLayar: { x: number; y: number };
  jari: { waktu: number; titik: THREE.Vector3 };
  bola: { p: THREE.Vector3; v: THREE.Vector3; pegang: boolean };
  hadir: Kucing[];
};

/** Tingkah satu kucing: memperhatikan, dielus, menepuk bola, dan tos */
export function buatKucing(q: Model, d: Suasana, padaTepuk: () => void) {
  const badan = new THREE.Vector3(), cakar = new THREE.Vector3(), telapak = new THREE.Vector3(), tampung = new THREE.Vector3(), mKaki = new THREE.Matrix4();
  let hadap = 0;
  let elus = 0, elusOtomatis = 0, bagian = "kepala", sisiElus = 0, wEl = -99, dengkur = 0;
  const titikElus = new THREE.Vector3(0, -999, 0), arahElus = new THREE.Vector3(), lama = new THREE.Vector3();
  let tepuk = -9, sudahKena = true, jedaTepuk = 0, tos = -99, tosKena = -99, tosAktif = false;
  let perhatian: "layar" | "kamu" | "jauh" | "teman" = "kamu", gantiPerhatian = d.jam + 3.5, kedip = -9, kedipLagi = d.jam + 2, kedipLambat = false, telingaLagi = d.jam + 3, telingaKe = 0, telingaT = -9;
  const s: Sikap = { toleh: 0, tunduk: 0, miring: 0, geser: new THREE.Vector3(), telinga: [0, 0, 0, 0], ekor: [0, 0, 0], kaki: [0, 0, 0, 0], napas: 0, pejam: 0, pupil: 0.5, lirik: [0, 0] };
  const incar = new THREE.Vector3(), incarHalus = new THREE.Vector3(0, 60, 200), l = new THREE.Vector3();
  // Tiap kucing punya irama sendiri, supaya geraknya tidak serempak
  const irama = q.nama === "milo" ? 2.1 : 0;

  const kucing = {
    q, s, badan, cakar, jariBadan: 31 * q.skala,
    get dengkur() { return dengkur; }, get elus() { return elus; }, get tosAktif() { return tosAktif; },
    /** Letak kaki depan kanan di dunia, untuk kabur geraknya */
    get kaki() { return mKaki.multiplyMatrices(q.grup.matrixWorld, q.kaki.matriks); },
    taruh(x: number, z: number, arah: number) {
      hadap = arah; q.grup.position.set(x, 0, z); q.grup.rotation.y = arah; q.grup.updateMatrixWorld(true);
      badan.set(0, 0, -9 * q.skala).applyAxisAngle(ATAS, arah).add(q.grup.position); cakar.set(-9, 0, 27).multiplyScalar(q.skala).applyAxisAngle(ATAS, arah).add(q.grup.position);
    },
    diam() { elus = dengkur = 0; elusOtomatis = tos = tosKena = tepuk = wEl = -99; tosAktif = false; s.kaki = [0, 0, 0, 0]; },
    mulaiUsap(kena: THREE.Intersection) { lama.copy(q.grup.worldToLocal(kena.point.clone())); kucing.usap(kena, 6); },
    usap(kena: THREE.Intersection, gerak: number) {
      q.grup.worldToLocal(l.copy(kena.point)); arahElus.lerp(tampung.copy(l).sub(lama).normalize(), 0.35); lama.copy(l); titikElus.copy(l);
      bagian = kena.object.userData.bagian as string; sisiElus = clamp(l.x / 14, -1, 1); elus = Math.min(1, elus + 0.02 + gerak * 0.004); wEl = d.jam;
    },
    lihatLayar() { perhatian = "layar"; gantiPerhatian = d.jam + 5; },
    elusSebentar() { elusOtomatis = d.jam + 4; },
    // ---- tos: kaki terangkat dan menunggu disentuh
    angkatKaki(tunda: number) { tos = d.jam + tunda; tosAktif = true; tepuk = elusOtomatis = -99; elus = Math.min(elus, 0.2); },
    menungguTos: () => tosAktif && tosKena < tos && d.jam - tos > 0.3 && d.jam - tos < TUNGGU_TOS,
    sudahTos: () => tosKena > tos,
    sambutTos() { tosKena = d.jam; },
    /** Jarak telapak dari penunjuk, dalam piksel */
    jarakTelapak(nd: THREE.Vector2, r: DOMRect) { q.grup.localToWorld(telapak.copy(q.kaki.telapak)).project(d.kamera); return Math.hypot((telapak.x - nd.x) * r.width, (telapak.y - nd.y) * r.height) / 2; },

    langkah(dt: number) {
      const { jam, bola, kamera } = d, pelan = d.tenang ? 0.35 : 1, teman = d.hadir.find((k) => k !== kucing), ritme = jam + irama;
      if (jam < elusOtomatis) { const a = ritme * 3.4; titikElus.set(Math.sin(a) * 7, 85, 6 + Math.cos(a) * 5); arahElus.set(Math.cos(a), 0.1, -Math.sin(a)).normalize(); bagian = "kepala"; sisiElus = Math.sin(a * 0.4) * 0.6; elus = Math.min(1, elus + dt * 1.4); wEl = jam; }
      if (jam - wEl > 0.5) elus = Math.max(0, elus - dt * 0.4);
      dengkur = damp(dengkur, smoothstep(elus, 0.12, 0.7), 2.4, dt);

      // Memilih apa yang diperhatikan
      const tertarik = jam - d.bolaMenarik;
      if (jam > gantiPerhatian) { const r = Math.random(); perhatian = teman && r < 0.2 ? "teman" : r < 0.6 ? "layar" : r < 0.88 ? "kamu" : "jauh"; gantiPerhatian = jam + (perhatian === "layar" ? 5 + Math.random() * 6 : 2.5 + Math.random() * 3); }
      if (tosAktif) incar.copy(kamera.position).setY(80);
      else if (elus > 0.25) incar.copy(kamera.position).setY(70);
      else if (tertarik < 2.2) incar.copy(bola.p);
      else if (jam - d.jari.waktu < 2.4) incar.copy(d.jari.titik);
      else if (perhatian === "layar") { incar.set((d.pusatLayar.x - 0.5) * 80, (0.5 - d.pusatLayar.y) * 56, 0); d.tablet.localToWorld(incar); }
      else if (perhatian === "teman" && teman) teman.q.grup.localToWorld(incar.set(0, 74, 14));
      else if (perhatian === "kamu") incar.copy(kamera.position);
      else incar.set(150, 90, 60);
      incarHalus.lerp(incar, 1 - Math.exp(-dt * 5));
      q.grup.worldToLocal(l.copy(incarHalus)); l.y -= 75; l.z -= 14;
      const yaw = clamp(Math.atan2(l.x, Math.max(l.z, 1)), -1.35, 1.35), pit = clamp(-Math.atan2(l.y, Math.hypot(l.x, l.z)), -0.6, 0.85);
      const e = smoothstep(elus, 0.05, 0.8), diKepala = bagian === "kepala" ? 1 : 0.35, tolehT = lerp(yaw * 0.78, sisiElus * 0.22, e * 0.7), tundukT = lerp(pit * 0.7, -0.16 * diKepala, e);
      s.toleh = damp(s.toleh, tolehT, 5.5, dt); s.tunduk = damp(s.tunduk, tundukT, 5.5, dt); s.miring = damp(s.miring, -sisiElus * 0.24 * e * diKepala + Math.sin(ritme * 0.37) * 0.025 * pelan - yaw * 0.06 + (tosAktif ? 0.13 : 0), 4, dt);
      s.geser.set(damp(s.geser.x, sisiElus * 1.6 * e * diKepala, 4, dt), damp(s.geser.y, e * 1.1 * diKepala, 4, dt), damp(s.geser.z, e * 0.6, 4, dt));
      s.lirik[0] = damp(s.lirik[0], clamp(yaw - s.toleh, -0.42, 0.42), 11, dt); s.lirik[1] = damp(s.lirik[1], clamp(pit - s.tunduk, -0.3, 0.34), 11, dt);

      if (jam > kedipLagi) { kedip = jam; kedipLambat = Math.random() < 0.3; kedipLagi = jam + 2.4 + Math.random() * 4.5; }
      const lamaKedip = kedipLambat ? 0.95 : 0.2, tk = (jam - kedip) / lamaKedip, kd = tk > 0 && tk < 1 ? Math.sin(Math.PI * tk) ** 0.7 : 0;
      s.pejam = Math.max(kd, damp(s.pejam, e * 0.97, 5, dt)); if (kd === 0 && e < 0.02) s.pejam = damp(s.pejam, q.kelopak, 14, dt);
      s.pupil = damp(s.pupil, tertarik < 1.6 ? q.pupil[1] : q.pupil[0], 3, dt);

      if (jam > telingaLagi) { telingaT = jam; telingaKe = Math.random() < 0.5 ? 0 : 1; telingaLagi = jam + 3 + Math.random() * 6; }
      const tt = jam - telingaT, sentak = tt < 0.42 ? Math.sin(tt * 30) * Math.exp(-tt * 7) * 0.34 * pelan : 0, rebah = e * 0.22 * diKepala, buru = tertarik < 1.6 ? -0.16 : 0;
      s.telinga = [(telingaKe === 0 ? sentak : 0) + rebah * 0.8 + buru, rebah + (telingaKe === 0 ? sentak * 0.5 : 0), (telingaKe === 1 ? sentak : 0) + rebah * 0.8 + buru, rebah + (telingaKe === 1 ? sentak * 0.5 : 0)];
      const giat = tertarik < 2 ? 1 : 0.35;
      s.ekor = [Math.max(0, Math.sin(ritme * 0.8) * 1.6 * pelan), Math.sin(ritme * (1.1 + giat)) * 3 * giat * pelan, Math.max(0, Math.sin(ritme * (1.7 + giat * 2.2))) * (3 + giat * 7) * pelan];
      s.napas = (Math.sin(ritme * 1.9) * 0.3 + (dengkur > 0.05 ? Math.sin(jam * 150) * 0.035 * dengkur : 0)) * (d.tenang ? 0.5 : 1);

      // Menepuk bola yang lewat di depan kaki
      const kx = bola.p.x - cakar.x, kz = bola.p.z - cakar.z, kj = Math.hypot(kx, kz), laju = Math.hypot(bola.v.x, bola.v.z);
      if (!tosAktif && !bola.pegang && kj < 24 && bola.p.y < 16 && jam > jedaTepuk && elus < 0.3 && laju < 230) { tepuk = jam; sudahKena = false; jedaTepuk = jam + 1.15; }
      const tp = (jam - tepuk) / 0.62, turunTos = tosKena > tos ? tosKena + 0.55 : tos + TUNGGU_TOS;
      if (tosAktif) {
        const n = smoothstep(jam, tos, tos + 0.45) * (1 - smoothstep(jam, turunTos, turunTos + 0.45)), td = (jam - tosKena) / 0.3;
        q.grup.worldToLocal(l.copy(kamera.position));
        const dorong = td < 1 ? Math.sin(Math.PI * td) : 0;
        // Siku tetap di dekat dada, lengan bawah naik, pergelangan menekuk supaya telapaknya menghadapmu
        s.kaki = [n * (0.5 + dorong * 0.12), n * (1.7 - dorong * 0.3 + Math.sin(jam * 2.3) * 0.02 * pelan), n * (dorong * 0.18 - 0.5), n * clamp(Math.atan2(l.x + 9, l.z) * 0.6, -0.5, 0.35)];
        if (jam > turunTos + 0.45) tosAktif = false;
      } else if (tp < 1) {
        const naikKaki = tp < 0.38 ? smoothstep(tp, 0, 0.38) : 1 - smoothstep(tp, 0.5, 1);
        s.kaki = [naikKaki * 0.5, naikKaki * 0.6, naikKaki * -0.25, clamp(kx * 0.02, -0.4, 0.4) * naikKaki + (tp > 0.34 ? Math.sin((tp - 0.34) * 4.7) * 0.3 : 0) * naikKaki];
        if (!sudahKena && tp > 0.4) { sudahKena = true; if (kj < 34) { const a = Math.atan2(kx, kz) * 0.5 + hadap * 0.5 + (Math.random() - 0.4) * 1.1, k = 105 + Math.random() * 75; bola.v.set(Math.sin(a) * k, 34, Math.cos(a) * k); padaTepuk(); } }
      } else s.kaki = s.kaki.map((v) => damp(v, 0, 12, dt)) as Sikap["kaki"];

      const u = q.uniforms; u.uElus.value.copy(titikElus); u.uArahElus.value.copy(arahElus); u.uKuatElus.value = damp(u.uKuatElus.value, jam - wEl < 0.35 ? 1 : 0, 7, dt); u.uWaktu.value = jam * pelan;
      q.atur(s);
    },
  };
  return kucing;
}
export type Kucing = {
  q: Model; s: Sikap; badan: THREE.Vector3; cakar: THREE.Vector3; jariBadan: number;
  readonly dengkur: number; readonly elus: number; readonly tosAktif: boolean; readonly kaki: THREE.Matrix4;
  taruh(x: number, z: number, arah: number): void; diam(): void;
  mulaiUsap(kena: THREE.Intersection): void; usap(kena: THREE.Intersection, gerak: number): void; lihatLayar(): void; elusSebentar(): void;
  angkatKaki(tunda: number): void; menungguTos(): boolean; sudahTos(): boolean; sambutTos(): void; jarakTelapak(nd: THREE.Vector2, r: DOMRect): number;
  langkah(dt: number): void;
};
