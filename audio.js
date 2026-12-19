// Audio: microphone capture, trimming, playback and sound comparison.
// Recordings are kept as mono Float32 PCM at 16 kHz.
'use strict';

const SR = 16000;

const Audio16 = (() => {
  let ctx = null;
  let stream = null;

  function context() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    // iPhone also has an 'interrupted' state (e.g. when the microphone is switched on)
    if (ctx.state !== 'running') { try { ctx.resume(); } catch (e) {} }
    return ctx;
  }

  async function mic() {
    // iPhone mutes an older stream when the page asks for the microphone again: only reuse a working one
    if (stream && stream.getAudioTracks().some(t => t.readyState === 'live' && !t.muted && t.enabled)) return stream;
    releaseMic();
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
    });
    return stream;
  }

  // Throw away the audio engine and the microphone, to start clean.
  function reset() {
    releaseMic();
    if (ctx) { try { ctx.close(); } catch (e) {} }
    ctx = null;
  }

  function releaseMic() {
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null;
  }

  function downsample(buf, from) {
    if (from === SR) return buf;
    const ratio = from / SR;
    const out = new Float32Array(Math.floor(buf.length / ratio));
    for (let i = 0; i < out.length; i++) {
      const s = Math.floor(i * ratio), e = Math.min(buf.length, Math.floor((i + 1) * ratio));
      let sum = 0;
      for (let j = s; j < e; j++) sum += buf[j];
      out[i] = sum / Math.max(1, e - s);
    }
    return out;
  }

  // Record until the speaker stops (silence after speech), or until stop() / maxMs.
  // onLevel(0..1) is called while recording, for a level meter.
  function record({ maxMs = 6000, silenceMs = 1100, onLevel } = {}) {
    let stopFn, cancelled = false;
    stopFn = () => { cancelled = true; };
    context(); // resume inside the tap
    // iPhone can leave the audio engine stuck after speech recognition or a phone-style audio
    // session: if no sound arrives, start over once with a new audio engine and microphone.
    const done = once(false).catch(e => {
      if (e.message !== 'no-audio' || cancelled) throw e;
      reset();
      return once(true);
    });
    async function once(retry) {
      await mic();
      let ac = context(); // and again once the microphone is on (iPhone pauses audio then)
      if (ac.state !== 'running') await Promise.race([ac.resume().catch(() => {}), new Promise(r => setTimeout(r, 800))]);
      if (ac.state !== 'running' && !retry) { reset(); await mic(); ac = context(); await Promise.race([ac.resume().catch(() => {}), new Promise(r => setTimeout(r, 800))]); }
      const src = ac.createMediaStreamSource(await mic());
      const proc = ac.createScriptProcessor(4096, 1, 1);
      live.add(proc); // Safari stops calling a processor that is garbage-collected
      const chunks = [];
      const t0 = performance.now();
      let noise = null, heard = false, lastLoud = 0, finished = false;
      return await new Promise((resolve, reject) => {
        let got = 0;
        // a clock of its own, in case the audio stops arriving
        const wall = setTimeout(() => finish(), maxMs + 1000);
        const check = setTimeout(() => { if (!got && !finished) { finished = true; clearTimeout(wall); cleanup(); reject(new Error('no-audio')); } }, 2500);
        const cleanup = () => { try { proc.disconnect(); src.disconnect(); } catch (e) {} live.delete(proc); };
        const finish = () => {
          if (finished) return;
          finished = true;
          clearTimeout(wall); clearTimeout(check);
          cleanup();
          let len = 0; chunks.forEach(c => len += c.length);
          const all = new Float32Array(len); let o = 0;
          chunks.forEach(c => { all.set(c, o); o += c.length; });
          resolve(downsample(all, ac.sampleRate));
        };
        stopFn = finish;
        if (cancelled) return finish();
        proc.onaudioprocess = e => {
          if (finished) return;
          got++;
          const d = e.inputBuffer.getChannelData(0);
          chunks.push(new Float32Array(d));
          let sum = 0; for (let i = 0; i < d.length; i++) sum += d[i] * d[i];
          const rms = Math.sqrt(sum / d.length);
          const now = performance.now() - t0;
          if (noise === null) noise = rms;
          else if (!heard) noise = Math.min(noise * 0.9 + rms * 0.1, rms < noise ? rms : noise * 1.02);
          const loud = rms > Math.max(0.012, noise * 3);
          if (loud) { heard = true; lastLoud = now; }
          if (onLevel) onLevel(Math.min(1, rms * 8));
          if ((heard && now - lastLoud > silenceMs) || now > maxMs) finish();
        };
        src.connect(proc);
        proc.connect(ac.destination);
      });
    }
    return { done, stop: () => stopFn && stopFn() };
  }

  // Cut silence at both ends and normalise loudness. Returns null when nothing was said.
  function trim(pcm) {
    const fl = 320; // 20 ms
    const n = Math.floor(pcm.length / fl);
    if (n < 3) return null;
    const e = new Float32Array(n);
    let peak = 0;
    for (let i = 0; i < n; i++) {
      let s = 0; for (let j = 0; j < fl; j++) { const v = pcm[i * fl + j]; s += v * v; }
      e[i] = Math.sqrt(s / fl); if (e[i] > peak) peak = e[i];
    }
    const sorted = Array.from(e).sort((a, b) => a - b);
    const floor = sorted[Math.floor(n * 0.1)];
    const th = Math.max(floor * 2.5, peak * 0.12, 0.006);
    let a = 0, b = n - 1;
    while (a < n && e[a] < th) a++;
    while (b > a && e[b] < th) b--;
    if (b - a < 4) return null; // under ~0.1 s of sound
    a = Math.max(0, a - 2); b = Math.min(n - 1, b + 2);
    const out = pcm.slice(a * fl, (b + 1) * fl);
    let m = 0; for (let i = 0; i < out.length; i++) m = Math.max(m, Math.abs(out[i]));
    if (m > 0) for (let i = 0; i < out.length; i++) out[i] = out[i] / m * 0.9;
    return out;
  }

  const live = new Set();
  let playing = null;
  function play(pcm) {
    const ac = context();
    if (playing) try { playing.stop(); } catch (e) {}
    const buf = ac.createBuffer(1, pcm.length, SR);
    buf.copyToChannel ? buf.copyToChannel(pcm, 0) : buf.getChannelData(0).set(pcm);
    const src = ac.createBufferSource();
    src.buffer = buf; src.connect(ac.destination); src.start();
    playing = src;
    return new Promise(r => { src.onended = r; });
  }

  // ---------- Features: MFCC with a vocal-tract warp, compared by DTW ----------
  const NFFT = 512, FRAME = 400, HOP = 160, NMEL = 26, NCEP = 13;

  function fft(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
      for (let i = 0; i < n; i += len) {
        let cr = 1, ci = 0;
        for (let j = 0; j < len / 2; j++) {
          const ar = re[i + j], ai = im[i + j];
          const br = re[i + j + len / 2] * cr - im[i + j + len / 2] * ci;
          const bi = re[i + j + len / 2] * ci + im[i + j + len / 2] * cr;
          re[i + j] = ar + br; im[i + j] = ai + bi;
          re[i + j + len / 2] = ar - br; im[i + j + len / 2] = ai - bi;
          const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
        }
      }
    }
  }

  const mel = f => 2595 * Math.log10(1 + f / 700);
  const imel = m => 700 * (Math.pow(10, m / 2595) - 1);
  const banks = {};
  function filterbank(warp) {
    if (banks[warp]) return banks[warp];
    const lo = mel(100), hi = mel(7000);
    const pts = [];
    for (let i = 0; i < NMEL + 2; i++) pts.push(imel(lo + (hi - lo) * i / (NMEL + 1)) * warp);
    const bins = pts.map(f => Math.min(NFFT / 2, Math.floor((NFFT + 1) * f / SR)));
    const fb = [];
    for (let m = 1; m <= NMEL; m++) {
      const w = new Float32Array(NFFT / 2 + 1);
      for (let k = bins[m - 1]; k < bins[m]; k++) w[k] = (k - bins[m - 1]) / Math.max(1, bins[m] - bins[m - 1]);
      for (let k = bins[m]; k <= bins[m + 1]; k++) w[k] = (bins[m + 1] - k) / Math.max(1, bins[m + 1] - bins[m]);
      fb.push(w);
    }
    return (banks[warp] = fb);
  }

  function mfcc(pcm, warp = 1) {
    const fb = filterbank(warp);
    const win = new Float32Array(FRAME);
    for (let i = 0; i < FRAME; i++) win[i] = 0.54 - 0.46 * Math.cos(2 * Math.PI * i / (FRAME - 1));
    const frames = [];
    for (let s = 0; s + FRAME <= pcm.length; s += HOP) {
      const re = new Float32Array(NFFT), im = new Float32Array(NFFT);
      for (let i = 0; i < FRAME; i++) re[i] = (pcm[s + i] - 0.97 * (pcm[s + i - 1] || 0)) * win[i];
      fft(re, im);
      const pw = new Float32Array(NFFT / 2 + 1);
      for (let k = 0; k <= NFFT / 2; k++) pw[k] = re[k] * re[k] + im[k] * im[k];
      const le = fb.map(w => { let v = 0; for (let k = 0; k < w.length; k++) v += w[k] * pw[k]; return Math.log(v + 1e-8); });
      const c = new Float32Array(NCEP - 1);
      for (let n = 1; n < NCEP; n++) {
        let v = 0;
        for (let m = 0; m < NMEL; m++) v += le[m] * Math.cos(Math.PI * n * (m + 0.5) / NMEL);
        c[n - 1] = v;
      }
      frames.push(c);
    }
    // cepstral mean and variance normalisation, so microphone and voice matter less
    const d = NCEP - 1, mean = new Float32Array(d), sd = new Float32Array(d);
    frames.forEach(f => f.forEach((v, i) => mean[i] += v / frames.length));
    frames.forEach(f => f.forEach((v, i) => sd[i] += (v - mean[i]) ** 2 / frames.length));
    frames.forEach(f => f.forEach((v, i) => f[i] = (v - mean[i]) / (Math.sqrt(sd[i]) + 1e-6)));
    return frames;
  }

  function dtw(a, b) {
    const n = a.length, m = b.length;
    if (!n || !m) return Infinity;
    const band = Math.max(Math.abs(n - m) + 2, Math.ceil(Math.max(n, m) * 0.4));
    let prev = new Float32Array(m + 1).fill(Infinity), cur = new Float32Array(m + 1);
    prev[0] = 0;
    for (let i = 1; i <= n; i++) {
      cur.fill(Infinity);
      const c = Math.round(i * m / n);
      for (let j = Math.max(1, c - band); j <= Math.min(m, c + band); j++) {
        let d = 0; const x = a[i - 1], y = b[j - 1];
        for (let k = 0; k < x.length; k++) d += (x[k] - y[k]) ** 2;
        cur[j] = Math.sqrt(d) + Math.min(prev[j], cur[j - 1], prev[j - 1]);
      }
      [prev, cur] = [cur, prev];
    }
    return prev[m] / (n + m);
  }

  // Child voices sit higher than an adult's, so try several warps and keep the closest.
  const WARPS = [0.82, 0.9, 1, 1.1];
  function variants(pcm) { return WARPS.map(w => mfcc(pcm, w)); }
  function distance(childVariants, refFeat) {
    return Math.min(...childVariants.map(v => dtw(v, refFeat)));
  }

  // Is the attempt closest to the target among all the sheet's recorded sounds?
  // refs: [{key, feat, same}] where `same` marks recordings that count as the target.
  function judge(attempt, refs) {
    const t = trim(attempt);
    if (!t) return { heard: false };
    const v = variants(t);
    const scored = refs.map(r => ({ ...r, d: distance(v, r.feat) })).sort((x, y) => x.d - y.d);
    const best = scored[0];
    const target = scored.find(r => r.same);
    const other = scored.find(r => !r.same);
    const ok = !!target && (best.same || (other && target.d <= other.d * 1.04));
    return { heard: true, ok, target: target && target.d, other: other && other.d };
  }

  // A short bright chime for a success; `big` plays a longer fanfare at the end of a stage.
  function chime(big) {
    try {
      const ac = context(), t0 = ac.currentTime + 0.02;
      const notes = big ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [783.99, 1046.5, 1318.5];
      const step = big ? 0.13 : 0.09;
      notes.forEach((f, i) => {
        const t = t0 + i * step;
        [1, 2].forEach((h, k) => {
          const o = ac.createOscillator(), g = ac.createGain();
          o.type = k ? 'sine' : 'triangle'; o.frequency.value = f * h;
          g.gain.setValueAtTime(0, t);
          g.gain.linearRampToValueAtTime(k ? 0.05 : 0.22, t + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, t + (big && i === notes.length - 1 ? 0.9 : 0.35));
          o.connect(g); g.connect(ac.destination);
          o.start(t); o.stop(t + 1);
        });
      });
      return new Promise(r => setTimeout(r, (notes.length * step + 0.25) * 1000));
    } catch (e) { return Promise.resolve(); }
  }

  return { record, trim, play, mfcc, judge, releaseMic, reset, context, chime, SR };
})();
