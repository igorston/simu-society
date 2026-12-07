/* Utilitários: aleatoriedade com semente, ruído e helpers. */
var SS = globalThis.SS || (globalThis.SS = {});
(() => {
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * (3 - 2 * t);

  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  // Hash inteiro 2D -> [0,1)
  function hash2(x, y, s = 0) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  // Gerador serializável (mulberry32): o estado vai junto no save.
  class Rng {
    constructor(seed) { this.s = seed >>> 0; }
    next() {
      let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    range(a, b) { return a + (b - a) * this.next(); }
    int(a, b) { return Math.floor(this.range(a, b + 1)); }
    chance(p) { return this.next() < p; }
    pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
    weighted(items, w) {
      let sum = 0;
      for (const i of items) sum += Math.max(0, w(i));
      let r = this.next() * sum;
      for (const i of items) { r -= Math.max(0, w(i)); if (r <= 0) return i; }
      return items[items.length - 1];
    }
  }
  // per = período em x (0 = infinito), para ruídos que dão a volta no planeta
  function vnoise(x, y, s, per = 0) {
    const xi = Math.floor(x), yi = Math.floor(y), u = smooth(x - xi), v = smooth(y - yi), a = per ? ((xi % per) + per) % per : xi, b = per ? (a + 1) % per : xi + 1;
    return lerp(lerp(hash2(a, yi, s), hash2(b, yi, s), u),
      lerp(hash2(a, yi + 1, s), hash2(b, yi + 1, s), u), v);
  }
  function fbm(x, y, s, oct = 4, per = 0) {
    let a = 0.5, f = 1, r = 0, n = 0;
    for (let i = 0; i < oct; i++) { r += a * vnoise(x * f, y * f, s + i * 17, per * f); n += a; a *= 0.5; f *= 2; }
    return r / n;
  }
  const b64 = {
    enc(u8) { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); },
    dec(str) { const s = atob(str), a = new Uint8Array(s.length); for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i); return a; },
  };
  const fmt = n => {
    const a = Math.abs(n);
    if (a >= 1e6) return (n / 1e6).toFixed(1).replace('.', ',') + 'M';
    if (a >= 1e4) return (n / 1e3).toFixed(1).replace('.', ',') + 'k';
    return String(Math.round(n));
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  Object.assign(SS, { clamp, lerp, smooth, hashStr, hash2, Rng, vnoise, fbm, b64, fmt, esc });
})();
