import type { Nama } from "./qumies";

// Album foto di layar iPad. Untuk menambah foto, taruh berkasnya di public/foto lalu tulis judul dan siapa yang ada di fotonya di sini.
export const FOTO: { berkas: string; judul: string; siapa: Nama[] }[] = [
  { berkas: "depan-ipad", judul: "Menemani di depan iPad", siapa: ["qumies"] },
  { berkas: "memandang-jauh", judul: "Memandang jauh", siapa: ["qumies"] },
  { berkas: "tepi-meja", judul: "Di tepi meja lantai", siapa: ["qumies"] },
  { berkas: "berdua-di-jendela", judul: "Berdua di jendela", siapa: ["qumies"] },
  { berkas: "di-pangkuan", judul: "Rebahan di pangkuan", siapa: ["qumies"] },
  { berkas: "menatapmu", judul: "Menatapmu", siapa: ["qumies"] },
  { berkas: "duduk-manis", judul: "Duduk manis", siapa: ["qumies"] },
  { berkas: "menoleh-sebentar", judul: "Menoleh sebentar", siapa: ["qumies"] },
  { berkas: "berdua-depan-ipad", judul: "Berdua di depan iPad", siapa: ["qumies", "milo"] },
  { berkas: "tidur-berdampingan", judul: "Tidur berdampingan", siapa: ["qumies", "milo"] },
  { berkas: "di-dalam-kardus", judul: "Di dalam kardus", siapa: ["milo"] },
  { berkas: "di-atas-kotak", judul: "Duduk di atas kotak", siapa: ["milo"] },
  { berkas: "menengadah", judul: "Menengadah", siapa: ["milo"] },
];

export function buatFoto(x: CanvasRenderingContext2D, W: number, H: number) {
  const huruf = getComputedStyle(document.documentElement).getPropertyValue("--font-besley").trim() || "Georgia, serif";
  const muat = FOTO.map(() => null as HTMLImageElement | null);
  const ambil = (i: number) => { if (i < FOTO.length && !muat[i]) { const g = new Image(); g.src = `/foto/${FOTO[i].berkas}.jpg`; muat[i] = g; } };
  let tampil = -1, lama = 0, selesai = false;
  ambil(0);
  return {
    buka(i: number) { tampil = i; lama = 0; selesai = false; ambil(i); ambil(i + 1); },
    /** Mengembalikan true kalau gambarnya berubah */
    gambar(dt: number) {
      if (selesai) return false;
      const g = muat[tampil]!, siap = g.complete && g.naturalWidth > 0;
      if (siap) lama += dt;
      const k = Math.min(1, lama / 0.35), tepi = 26, kiri = 34;
      x.fillStyle = "#f4f1e8"; x.fillRect(0, 0, W, H);
      const skala = siap ? Math.min((H - tepi * 2) / g.naturalHeight, (W * 0.6) / g.naturalWidth) : 0, w = siap ? g.naturalWidth * skala : W * 0.5, h = siap ? g.naturalHeight * skala : H - tepi * 2;
      const fx = W - tepi - w, fy = (H - h) / 2;
      x.fillStyle = "#ddd6c6"; x.beginPath(); x.roundRect(fx, fy, w, h, 10); x.fill();
      if (siap) { x.save(); x.clip(); x.globalAlpha = k; x.drawImage(g, fx, fy, w, h); x.restore(); }
      // Judul di kiri, dipecah per kata mengikuti ruang yang tersisa
      x.textAlign = "left"; x.textBaseline = "alphabetic"; x.fillStyle = "#1d1c20"; x.font = `900 40px ${huruf}`;
      const baris: string[] = [];
      for (const kata of FOTO[tampil].judul.split(" ")) { const b = baris.at(-1); if (b && x.measureText(`${b} ${kata}`).width < fx - kiri - 18) baris[baris.length - 1] = `${b} ${kata}`; else baris.push(kata); }
      const y = H / 2 - (baris.length * 46) / 2 + 36; baris.forEach((b, i) => x.fillText(b, kiri, y + i * 46));
      selesai = k === 1;
      return true;
    },
  };
}
