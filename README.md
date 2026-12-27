# Qumies

Halaman kenangan yang bisa dimainkan: Qumies duduk di meja lantai di samping iPad. Dia bisa dielus sampai mendengkur, menoleh mengikuti kursor atau jari, menepuk bola, dan diajak tos.

Next.js 16 dan three.js. Tidak memakai database atau variabel lingkungan.

```bash
npm install
npm run dev
```

| Berkas | Isi |
|---|---|
| `scripts/bentuk-qumies.mjs` | Bentuk tubuh, warna, bercak, dan arah bulu. Jalankan `npm run bentuk` setelah mengubahnya. |
| `public/model/qumies.bin` | Hasil skrip di atas |
| `lib/dunia/qumies.ts` | Bulu, mata, dan gerak tubuh |
| `lib/dunia/index.ts` | Kamera, sentuhan, bola, dan perilaku |
| `lib/dunia/ruang.ts` | Meja, iPad, selimut, tirai, jendela, dan lampu kamar |
| `lib/dunia/bahan.ts` | Tekstur PBR yang dihitung di GPU, dan cahaya ruangan |
| `lib/dunia/lensa.ts` | Hamburan cahaya di udara, kabur gerak, dan rona warna foto |
| `lib/dunia/debu.ts` | Partikel debu yang dihitung di GPU |
| `lib/dunia/desain.ts` | Layar iPad saat mendesain di Canva |
| `lib/dunia/foto.ts` | Foto Qumies di layar iPad beserta judulnya. Berkas fotonya ada di `public/foto` |
| `lib/dunia/suara.ts` | Dengkuran dan bunyi bola |

## Deploy ke Vercel

Unggah repo ini ke GitHub, lalu impor di Vercel. Pengaturan bawaannya sudah cukup.
