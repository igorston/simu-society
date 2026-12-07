/* Trilha chiptune generativa e efeitos, tudo em Web Audio. A música muda com a era e com o humor do povo. */
var SS = globalThis.SS || (globalThis.SS = {});
(() => {
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  // Por grupo de eras: escala, acordes (graus), andamento e timbre
  const STYLE = [
    { sc: [0, 3, 5, 7, 10], root: 57, ch: [0, 0, 3, 2], bpm: 66, w: 'triangle', dens: .42 },
    { sc: [0, 2, 4, 7, 9], root: 60, ch: [0, 3, 4, 2], bpm: 76, w: 'triangle', dens: .5 },
    { sc: [0, 2, 3, 5, 7, 9, 10], root: 57, ch: [0, 3, 4, 0], bpm: 84, w: 'square', dens: .55 },
    { sc: [0, 2, 4, 5, 7, 9, 11], root: 60, ch: [0, 5, 3, 4], bpm: 92, w: 'square', dens: .55 },
    { sc: [0, 2, 4, 6, 7, 9, 11], root: 62, ch: [0, 1, 5, 4], bpm: 80, w: 'sawtooth', dens: .5 },
  ];
  const ALT = {
    cyber: { sc: [0, 2, 3, 5, 7, 8, 10], root: 52, ch: [0, 5, 3, 4], bpm: 88, w: 'sawtooth', dens: .5 }, vapor: { sc: [0, 2, 3, 5, 7, 8, 11], root: 57, ch: [0, 3, 4, 0], bpm: 96, w: 'square', dens: .6 }, diesel: { sc: [0, 2, 3, 5, 7, 8, 11], root: 50, ch: [0, 0, 5, 4], bpm: 104, w: 'square', dens: .5 },
    solar: { sc: [0, 2, 4, 7, 9], root: 62, ch: [0, 3, 1, 4], bpm: 84, w: 'triangle', dens: .6 }, arcano: { sc: [0, 2, 4, 6, 7, 9, 11], root: 57, ch: [0, 1, 0, 5], bpm: 70, w: 'triangle', dens: .55 }, apoc: { sc: [0, 3, 5, 6, 7, 10], root: 50, ch: [0, 0, 2, 1], bpm: 62, w: 'triangle', dens: .35 }, atomo: { sc: [0, 2, 4, 5, 7, 9, 10], root: 60, ch: [0, 3, 0, 4], bpm: 112, w: 'triangle', dens: .62 },
  };
  const group = e => (e < 2 ? 0 : e < 4 ? 1 : e < 6 ? 2 : e < 9 ? 3 : 4);
  class Sound {
    constructor() { this.on = true; try { this.on = localStorage.getItem('simusociety.mute') !== '1'; } catch { } this.era = 0; this.step = 0; this.mood = 60; this.last = 4; }
    start() {
      if (this.ac) { if (this.ac.state === 'suspended' && this.on) this.ac.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const a = this.ac = new AC();
      this.master = a.createGain(); this.master.gain.value = this.on ? .5 : 0; this.master.connect(a.destination);
      this.mus = a.createGain(); this.mus.gain.value = .34; const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2300; this.mus.connect(lp); lp.connect(this.master);
      const dl = a.createDelay(1), fb = a.createGain(); dl.delayTime.value = .34; fb.gain.value = .32; lp.connect(dl); dl.connect(fb); fb.connect(dl); fb.connect(this.master);
      this.noise = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.next = a.currentTime + .2; setInterval(() => this.sched(), 120);
    }
    toggle() { this.on = !this.on; try { localStorage.setItem('simusociety.mute', this.on ? '0' : '1'); } catch { } this.start(); if (this.ac) { this.master.gain.setTargetAtTime(this.on ? .5 : 0, this.ac.currentTime, .05); if (this.on) this.ac.resume(); } return this.on; }
    tone(m, t, len, type, v, out = this.mus, to) { const a = this.ac, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(hz(m), t); if (to) o.frequency.exponentialRampToValueAtTime(hz(to), t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .015); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .02); }
    hiss(t, len, v, f, type = 'bandpass', out = this.master) { const a = this.ac, s = a.createBufferSource(), b = a.createBiquadFilter(), g = a.createGain(); s.buffer = this.noise; s.loop = true; b.type = type; b.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(b); b.connect(g); g.connect(out); s.start(t); s.stop(t + len); }
    sched() {
      if (!this.on || this.ac.state !== 'running' || document.hidden) { this.next = this.ac.currentTime + .2; return; }
      const S = ALT[this.path] || STYLE[group(this.era)], q = 30 / S.bpm; if (this.next < this.ac.currentTime) this.next = this.ac.currentTime + .05;
      while (this.next < this.ac.currentTime + .4) {
        const k = this.step % 64, bar = k >> 3, beat = k & 7, deg = S.ch[(bar >> 1) % 4], n = S.sc.length, note = d => S.root + S.sc[((d % n) + n) % n] + 12 * Math.floor(d / n), t = this.next, rest = (this.step >> 6) % 4 === 3;
        if (beat === 0) { this.tone(note(deg) - 24, t, q * 7, 'triangle', .34); for (const x of [0, 2, 4]) this.tone(note(deg + x) - 12, t + x * .02, q * 7.5, 'sine', .1); }
        if (beat === 4) this.tone(note(deg + 4) - 24, t, q * 3, 'triangle', .2);
        if (!rest && Math.random() < S.dens * (beat % 2 ? .55 : 1)) { const tgt = deg + [0, 2, 4, 7][Math.random() * 4 | 0]; this.last += Math.sign(tgt - this.last) * (1 + (Math.random() * 2 | 0)); this.last = SS.clamp(this.last, -1, n + 4); this.tone(note(this.last) + (this.mood < 35 ? -12 : 0), t, q * (Math.random() < .3 ? 3.4 : 1.7), S.w, S.w === 'triangle' ? .24 : .075); }
        if (this.era > 1 && this.mood > 30) { if (beat === 4) this.hiss(t, .07, .035, 2600, 'bandpass', this.mus); if (this.era > 5 && beat % 2 === 0) this.hiss(t, .03, .02, 7000, 'highpass', this.mus); } else if (beat === 0 || beat === 3) this.tone(36, t, .16, 'sine', .25, this.mus, 28);
        this.step++; this.next += q;
      }
    }
    play(id) {
      if (!this.ac || !this.on || this.ac.state !== 'running') return; const t = this.ac.currentTime, seq = (ns, d, w = 'square', v = .06) => ns.forEach((n, i) => this.tone(n, t + i * d, d * 2.2, w, v, this.master));
      if (id === 'click') this.tone(76, t, .05, 'square', .03, this.master); else if (id === 'ok') seq([67, 72, 76], .06); else if (id === 'build') seq([60, 67], .05, 'triangle', .07); else if (id === 'tech') seq([72, 76, 79, 84], .07, 'triangle', .12); else if (id === 'ask') seq([64, 67, 71, 74], .11, 'triangle', .14);
      else if (id === 'era') seq([60, 64, 67, 72, 67, 72, 76, 79, 84], .1, 'square', .07); else if (id === 'good') seq([72, 79, 84], .07, 'triangle', .1);
      else if (id === 'bad') { this.hiss(t, 1.5, .25, 160, 'lowpass'); seq([55, 54, 50], .16, 'sawtooth', .05); } else if (id === 'launch') { this.hiss(t, 8, .4, 260, 'lowpass'); seq([48, 55, 60, 64, 67, 72, 76, 79, 84, 88], .5, 'triangle', .12); } else if (id === 'end') seq([60, 57, 53, 48], .4, 'triangle', .14);
    }
  }
  SS.Sound = Sound;
})();
