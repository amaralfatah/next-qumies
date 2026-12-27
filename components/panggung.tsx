"use client";

import { useEffect, useRef, useState } from "react";
import type { Dunia } from "@/lib/dunia";
import { FOTO } from "@/lib/dunia/foto";

const TOS = { siap: "Qumies mengangkat kakinya. Sentuh telapaknya.", kena: "Tos! Qumies senang bersamamu.", selesai: "Qumies menurunkan kakinya." };

export default function Panggung() {
  const kanvas = useRef<HTMLCanvasElement>(null);
  const dunia = useRef<Dunia | null>(null);
  const tombol = useRef<HTMLDivElement>(null);
  const garis = useRef<HTMLDivElement>(null);
  const [keadaan, setKeadaan] = useState<"memuat" | "siap" | "gagal">("memuat");
  const [pesan, setPesan] = useState("Elus Qumies, lempar bola, atau ajak dia tos.");

  useEffect(() => {
    let batal = false;
    import("@/lib/dunia")
      .then(({ mulai }) => {
        if (batal || !kanvas.current) return;
        return mulai(kanvas.current, (k) => {
          if (k.mendengkur !== undefined) setPesan((p) => (k.mendengkur ? "Qumies mendengkur." : p === "Qumies mendengkur." ? "" : p));
          if (k.menepuk) setPesan("Qumies menepuk bolanya.");
          if (k.tos) setPesan(TOS[k.tos]);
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

  return (
    <>
      <canvas ref={kanvas} className={keadaan === "siap" ? "kanvas tampak" : "kanvas"} role="img" aria-label="Qumies, kucing putih berbercak hitam, duduk di meja lantai di samping iPad." />
      {keadaan === "memuat" && <p className="tengah" role="status">Memanggil Qumies…</p>}
      {keadaan === "gagal" && <p className="tengah" role="alert">Qumies belum bisa tampil di browser ini. Coba muat ulang halaman, atau buka lewat Chrome atau Safari versi terbaru.</p>}
      {keadaan === "siap" && (
        <div className="bawah">
          <div className="pesan">
            <p role="status">{pesan}</p>
            <div className="garis" ref={garis} />
          </div>
          <div className="tombol" ref={tombol}>
            <button type="button" onClick={() => dunia.current?.elus()}>Elus Qumies</button>
            <button type="button" onClick={() => dunia.current?.lempar()}>Lempar bola</button>
            <button type="button" onClick={() => dunia.current?.tos()}>Ajak tos</button>
            <button type="button" onClick={() => dunia.current?.ganti()}>Ganti layar iPad</button>
          </div>
        </div>
      )}
    </>
  );
}
