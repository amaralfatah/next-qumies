// Dengkuran dibuat dari derau: denyut sekitar 25 kali per detik yang ikut tarikan napas.
export function buatSuara() {
  let ctx: AudioContext | null = null, gDengkur: GainNode | null = null;
  const siap = () => {
    if (ctx) { if (ctx.state === "suspended") void ctx.resume(); return ctx; }
    ctx = new AudioContext();
    const sr = ctx.sampleRate, n = Math.floor(sr * 3.6), buf = ctx.createBuffer(1, n, sr), d = buf.getChannelData(0);
    let f = 0, lp = 0, lp2 = 0;
    for (let i = 0; i < n; i++) {
      const t = i / n, tarik = t < 0.45, k = tarik ? t / 0.45 : (t - 0.45) / 0.55;
      f = (f + (tarik ? 27.5 : 23.5) / sr) % 1;
      const napas = Math.pow(Math.sin(Math.PI * k), 0.6) * (tarik ? 0.8 : 1), denyut = Math.exp(-f * 5.5);
      lp += ((Math.random() * 2 - 1) - lp) * (tarik ? 0.075 : 0.05); lp2 += (lp - lp2) * 0.12;
      d[i] = (lp2 * 5 * denyut + Math.sin(f * Math.PI * 2 * 3) * 0.12 * denyut) * napas;
    }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    gDengkur = ctx.createGain(); gDengkur.gain.value = 0;
    src.connect(gDengkur).connect(ctx.destination); src.start();
    return ctx;
  };
  return {
    siap,
    dengkur(k: number) { if (ctx && gDengkur) gDengkur.gain.setTargetAtTime(k * 0.9, ctx.currentTime, 0.25); },
    ketuk(kuat: number, batas = 0.16) {
      if (!ctx || kuat < 0.03) return;
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
      o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(85, t + 0.09);
      g.gain.setValueAtTime(Math.min(batas, kuat * 0.2), t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.15);
    },
    tutup() { void ctx?.close(); },
  };
}
