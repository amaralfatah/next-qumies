"use client";

import { useEffect, useRef, useState } from "react";
import type { Dunia, Nama } from "@/lib/dunia";
import { FOTO } from "@/lib/dunia/foto";

const NAMA: Record<Nama, string> = { qumies: "Qumies", milo: "Milo" };
const KENALAN = { qumies: "Kucing tersayang yang sering menemani.", milo: "Teman Qumies di meja lantai.", berdua: "Berdua di meja lantai." };
const RUPA: Record<Nama, string> = { qumies: "Qumies, kucing putih berbercak hitam", milo: "Milo, kucing krem bermata kuning" };
const sebut = (siapa: Nama[]) => siapa.map((n) => NAMA[n]).join(" dan ");
const ajakan = (siapa: Nama[]) => (siapa.length > 1 ? "Elus Qumies dan Milo, lempar bola, atau ajak mereka tos." : `Elus ${sebut(siapa)}, lempar bola, atau ajak dia tos.`);
const TOS = {
  siap: (s: Nama[]) => `${sebut(s)} mengangkat kakinya. Sentuh telapaknya.`,
  kena: (s: Nama[]) => `Tos! ${sebut(s)} senang bersamamu.`,
  selesai: (s: Nama[]) => `${sebut(s)} menurunkan kakinya.`,
};

export default function Panggung() {
  const kanvas = useRef<HTMLCanvasElement>(null);
  const dunia = useRef<Dunia | null>(null);
  const tombol = useRef<HTMLDivElement>(null);
  const garis = useRef<HTMLDivElement>(null);
  const [keadaan, setKeadaan] = useState<"memuat" | "siap" | "gagal">("memuat");
  const [pesan, setPesan] = useState(ajakan(["qumies"]));
  const [tampil, setTampil] = useState<Nama[]>(["qumies"]);
  const [berganti, setBerganti] = useState(false);

  useEffect(() => {
    let batal = false;
    import("@/lib/dunia")
      .then(({ mulai }) => {
        if (batal || !kanvas.current) return;
        return mulai(kanvas.current, (k) => {
          if (k.mendengkur !== undefined) setPesan((p) => (k.mendengkur!.length ? `${sebut(k.mendengkur!)} mendengkur.` : p.endsWith(" mendengkur.") ? "" : p));
          if (k.menepuk) setPesan(`${NAMA[k.menepuk]} menepuk bolanya.`);
          if (k.tos) setPesan(TOS[k.tos.tahap](k.tos.siapa));
          if (k.intip !== undefined) garis.current?.style.setProperty("scale", `${k.intip} 1`);
          if (k.foto !== undefined) setPesan(k.foto < 0 ? "iPad menampilkan desainmu di Canva." : FOTO[k.foto].judul);
        });
      })
      .then((d) => {
        if (!d) return;
        if (batal) return d.berhenti();
        dunia.current = d;
        if (process.env.NODE_ENV === "development") (window as unknown as { qumies: Dunia }).qumies = d;
        setKeadaan("siap");
      })
      .catch((e) => { console.error(e); if (!batal) setKeadaan("gagal"); });
    return () => { batal = true; dunia.current?.berhenti(); dunia.current = null; };
  }, []);

  useEffect(() => {
    const el = tombol.current;
    if (keadaan !== "siap" || !el) return;
    const ukur = () => dunia.current?.sisakan(Math.round(kanvas.current!.getBoundingClientRect().bottom - el.getBoundingClientRect().top + 52));
    const ro = new ResizeObserver(ukur);
    ro.observe(el); ro.observe(document.documentElement);
    return () => ro.disconnect();
  }, [keadaan]);

  // Menyalakan atau mematikan satu kucing. Gambarnya diredupkan sebentar selama kucingnya berpindah tempat
  const pilih = async (n: Nama) => {
    if (berganti || !dunia.current) return;
    const baru = (["qumies", "milo"] as const).filter((x) => (x === n) !== tampil.includes(x));
    if (!baru.length) { setPesan(`Pilih ${NAMA[n === "milo" ? "qumies" : "milo"]} dulu, baru ${NAMA[n]} bisa disembunyikan.`); return; }
    setBerganti(true);
    try {
      await Promise.all([dunia.current.siapkan(baru), new Promise((r) => setTimeout(r, 240))]);
      dunia.current?.pilih(baru); setTampil(baru); setPesan(ajakan(baru));
    } catch (e) { console.error(e); setPesan(`${NAMA[n]} belum bisa datang. Periksa internetmu, lalu tekan namanya lagi.`); }
    setBerganti(false);
  };

  return (
    <>
      <canvas ref={kanvas} className={`kanvas${keadaan === "siap" ? " tampak" : ""}${berganti ? " redup" : ""}`} role="img" aria-label={`${tampil.map((n) => RUPA[n]).join(", dan ")}, duduk di meja lantai di samping iPad.`} />
      <header className="judul">
        <h1 className={tampil.length > 1 ? "berdua" : undefined}>{tampil.map((n) => NAMA[n]).join(" & ")}</h1>
        <p>{tampil.length > 1 ? KENALAN.berdua : KENALAN[tampil[0]]}</p>
        {keadaan === "siap" && (
          <div className="siapa" role="group" aria-label="Pilih kucing yang tampil">
            {(["qumies", "milo"] as const).map((n) => <button key={n} type="button" aria-pressed={tampil.includes(n)} onClick={() => pilih(n)}>{NAMA[n]}</button>)}
          </div>
        )}
      </header>
      {keadaan === "memuat" && <p className="tengah" role="status">Memanggil Qumies…</p>}
      {keadaan === "gagal" && <p className="tengah" role="alert">Qumies belum bisa tampil di browser ini. Coba muat ulang halaman, atau buka lewat Chrome atau Safari versi terbaru.</p>}
      {keadaan === "siap" && (
        <div className="bawah">
          <div className="pesan">
            <p role="status">{pesan}</p>
            <div className="garis" ref={garis} />
          </div>
          <div className="tombol" ref={tombol}>
            <button type="button" onClick={() => dunia.current?.elus()}>{tampil.length > 1 ? "Elus keduanya" : `Elus ${sebut(tampil)}`}</button>
            <button type="button" onClick={() => dunia.current?.lempar()}>Lempar bola</button>
            <button type="button" onClick={() => dunia.current?.tos()}>Ajak tos</button>
            <button type="button" onClick={() => dunia.current?.ganti()}>Ganti layar iPad</button>
          </div>
        </div>
      )}
    </>
  );
}
