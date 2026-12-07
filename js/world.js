/* Mundo: geração procedural, camadas do mapa, edição e caminhos. */
var SS = globalThis.SS || (globalThis.SS = {});
(() => {
  const { clamp, fbm, hash2, Rng, b64 } = SS;
  // A ordem também é a "altura visual": números maiores são desenhados por cima.
  const T = { DEEP: 0, SHALLOW: 1, SAND: 2, DIRT: 3, MEADOW: 4, GRASS: 5, SWAMP: 6, TUNDRA: 7, HILL: 8, MOUNTAIN: 9, PEAK: 10, VOID: 11 };
  const TNAME = ['Mar profundo', 'Água rasa', 'Areia', 'Terra exposta', 'Campo seco', 'Campina', 'Pântano', 'Tundra', 'Colina', 'Montanha', 'Pico nevado', 'Vazio'];
  const TFERT = [0, 0, 40, 25, 130, 200, 170, 70, 80, 10, 0, 0];
  const R = { NONE: 0, BERRY: 1, STONE: 2, ORE: 3, COAL: 4 };
  const RNAME = ['', 'Arbusto de frutas', 'Rochas', 'Veio de metal', 'Veio de carvão'];
  const RES_UNIT = 4; // cada ponto de "amt" rende 4 unidades

  const SIZES = { pequeno: 64, medio: 96, grande: 128 };
  const DEFAULTS = { seed: 'ipê-amarelo', size: 'medio', form: 'regional', shape: 'continente', water: 45, temp: 50, rain: 50, mount: 45, trees: 55, res: 50, disasters: 50 };

  class World {
    /* form: 'regional' (mapa aberto), 'esfera' (dá a volta de leste a oeste) ou 'plana' (disco cercado de vazio) */
    constructor(W, H, form = 'regional') {
      this.form = form; this.wrap = form === 'esfera';
      const n = W * H;
      this.W = W; this.H = H; this.n = n;
      this.terr = new Uint8Array(n); this.tree = new Uint8Array(n); this.temp = new Uint8Array(n);
      this.fert = new Uint8Array(n); this.res = new Uint8Array(n); this.amt = new Uint8Array(n);
      this.road = new Uint8Array(n); this.poll = new Float32Array(n); this.bld = new Int32Array(n); this.soft = new Uint8Array(n);
      this.dirty = new Set(); this.allDirty = true;
      this.version = 0;
    }
    i(x, y) { return y * this.W + (this.wrap ? ((x % this.W) + this.W) % this.W : x); }
    inb(x, y) { return y >= 0 && y < this.H && (this.wrap || (x >= 0 && x < this.W)); }
    // Posição no mundo: lat de 0 (polo) a 1 (equador); south = hemisfério com as estações trocadas
    place(x, y) {
      if (this.form === 'plana') { const r = Math.hypot(x - (this.W - 1) / 2, y - (this.H - 1) / 2) / (this.W / 2 - .5); return { lat: 1 - Math.min(1, Math.abs(r - .5) * 2), south: r > .5, r }; }
      const v = y / (this.H - 1); return { lat: 1 - Math.abs(v - .5) * 2, south: v > .5, r: 0 };
    }
    // Gira o planeta para que a coluna x fique no meio do mapa
    recenter(x) {
      if (!this.wrap) return x; const W = this.W, to = W >> 1, d = to - x;
      for (const k of ['terr', 'tree', 'temp', 'fert', 'res', 'amt', 'road', 'poll']) { const a = this[k], b = a.slice(); for (let y = 0; y < this.H; y++) for (let c = 0; c < W; c++) a[y * W + (((c + d) % W) + W) % W] = b[y * W + c]; }
      this.allDirty = true; this.version++; return to;
    }
    mark(i) { this.dirty.add(i); }
    isWater(i) { return this.terr[i] <= T.SHALLOW; }
    buildable(i) { const t = this.terr[i]; return t >= T.SAND && t <= T.HILL && !this.bld[i]; }
    setTerr(i, t) {
      if (this.terr[i] === t || this.terr[i] === T.VOID) return;
      this.terr[i] = t; this.fert[i] = TFERT[t];
      if (t <= T.SHALLOW || t >= T.MOUNTAIN) this.tree[i] = 0;
      if (t <= T.SHALLOW) this.res[i] = 0;
      this.version++; this.mark(i);
    }
    countTrees() { let s = 0; for (let i = 0; i < this.n; i++) s += this.tree[i]; return s; }

    static generate(o) {
      const opt = { ...DEFAULTS, ...o }, W = SIZES[opt.size] || 96, H = W, w = new World(W, H, opt.form), ball = w.wrap, flat = opt.form === 'plana';
      const seed = SS.hashStr(String(opt.seed)) % 1e6, rng = new Rng(seed + 11);
      // No planeta esférico o ruído precisa fechar a volta, então a frequência é ajustada para caber um número inteiro de vezes
      const fr = f => ball ? Math.max(2, Math.round(W * f)) / W : f, noise = (x, y, f, s, oct) => { const g = fr(f); return fbm(x * g, y * g, s, oct, ball ? Math.round(W * g) : 0); };
      const elev = new Float32Array(w.n), sc = fr(5.2 / 96), sp = ball ? Math.round(W * sc) : 0;
      const isles = Array.from({ length: 9 }, () => [rng.range(.12, .88), rng.range(.12, .88), rng.range(.1, .2)]);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const u = x / (W - 1), v = y / (H - 1);
        const wx = (noise(x, y, 5.2 / 96 * .8, seed + 90, 3) - .5) * 2.2, wy = (noise(x, y, 5.2 / 96 * .8, seed + 140, 3) - .5) * 2.2;
        let e = fbm(x * sc + wx, y * sc + wy, seed, 5, sp);
        const d = Math.hypot(u - .5, v - .5) * 2, edge = Math.max(Math.abs(u - .5), Math.abs(v - .5)) * 2;
        if (opt.shape === 'continente') e += .2 - d * d * .42;
        else if (opt.shape === 'arquipelago') { let b = -.2; for (const [ix, iy, r] of isles) b = Math.max(b, .2 - Math.hypot(u - ix, v - iy) / r * .22); e += b; }
        else if (opt.shape === 'pangeia') e += .17 - Math.pow(edge, 7) * .5;
        else if (opt.shape === 'lagos') { e = .42 + Math.abs(e - .5) * 1.5 - .02; }
        else if (opt.shape === 'costa') e += ball ? (.25 - Math.abs(u - .5)) * .9 : (u - .42) * .75;
        elev[y * W + x] = e;
      }
      const sorted = (flat ? elev.filter((_, i) => w.place(i % W, i / W | 0).r < .9) : Float32Array.from(elev)).sort();
      // O nível do mar é um percentil: "água 45" cobre mais ou menos 45% do mapa.
      const sea = sorted[Math.floor(clamp(opt.water / 100, .03, .85) * (sorted.length - 1))], top = sorted[Math.floor(sorted.length * .995)];
      const mLine = 1.02 - opt.mount / 100 * .55;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x, e = elev[i];
        const h = (e - sea) / Math.max(.02, top - sea);
        const pl = w.place(x, y), lat = ball || flat ? pl.lat * 1.5 - .32 : y / H; // mapa aberto: norte frio, sul quente; planetas: polos frios
        const t = clamp(.12 + lat * .55 + (opt.temp - 50) / 100 * .9 + (noise(x, y, .06, seed + 300, 3) - .5) * (ball || flat ? .28 : .5) - Math.max(0, h) * .18 + .12, 0, 1);
        const m = clamp(noise(x, y, .055, seed + 500, 4) * 1.5 - .25 + (opt.rain - 50) / 100 * .9, 0, 1);
        w.temp[i] = t * 255;
        let k;
        if (h < -.16) k = T.DEEP; else if (h < 0) k = T.SHALLOW;
        else if (h > mLine + .16) k = T.PEAK; else if (h > mLine) k = T.MOUNTAIN; else if (h > mLine - .17) k = T.HILL;
        else if (h < .035 && t > .2) k = T.SAND;
        else if (t < .2) k = T.TUNDRA;
        else if (t > .62 && m < .26) k = T.SAND;
        else if (m < .36) k = T.MEADOW;
        else if (m > .78 && h < .2) k = T.SWAMP;
        else k = T.GRASS;
        w.terr[i] = k;
        w.fert[i] = clamp(TFERT[k] * (.7 + m * .5), 0, 255);
        // Florestas em manchas
        if (k >= T.SAND && k <= T.HILL) {
          const f = noise(x, y, .11, seed + 700, 4), den = opt.trees / 100;
          const want = f + (m - .5) * .35 + (den - .5) * .62 - (k === T.SAND ? .3 : k === T.HILL ? .06 : k === T.TUNDRA ? .05 : 0);
          if (want > .56 && hash2(x, y, seed) < .93) w.tree[i] = want > .68 ? 3 : want > .61 ? 2 : 1;
          else if (hash2(x, y, seed + 1) < .025 * den * 2) w.tree[i] = 1 + (hash2(x, y, seed + 2) * 3 | 0);
        }
      }
      if (ball || flat) w.shapePlanet(seed);
      w.carveRivers(elev, sea, rng, 2 + Math.round(opt.rain / 22), Math.round(W / 96 * 3));
      w.scatter(opt, rng);
      return w;
    }

    // Calotas polares e, na Terra plana, a muralha de gelo e o vazio
    shapePlanet(seed) {
      const { W, H, terr } = this, set = (i, t) => { terr[i] = t; this.fert[i] = TFERT[t]; this.tree[i] = 0; };
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x, n = SS.vnoise(x * .25, y * .25, seed + 900, this.wrap ? W / 4 : 0);
        if (this.wrap) { const e = Math.min(y, H - 1 - y); if (terr[i] <= T.SHALLOW && e < H * .035 + n * H * .045) { set(i, T.TUNDRA); this.temp[i] = 10; } continue; }
        const p = this.place(x, y), out = (1 - p.r) * W / 2, a = Math.atan2(y - H / 2, x - W / 2), gap = SS.vnoise((a + 4) * 5, 3, seed + 950);
        if (out < 0) { set(i, T.VOID); this.temp[i] = 0; } else if (out < 2.3) { set(i, gap > .34 ? T.PEAK : T.DEEP); this.temp[i] = 8; } else if (out < 3.4 + n * 2.4 && gap > .38) { set(i, T.TUNDRA); this.temp[i] = 10; } else if (p.r < .05 + n * .05 && terr[i] <= T.SHALLOW) { set(i, T.TUNDRA); this.temp[i] = 10; }
      }
    }

    carveRivers(elev, sea, rng, count, minLen) {
      const { W, H, terr } = this;
      const starts = [];
      for (let i = 0; i < this.n; i++) if (terr[i] >= T.HILL && terr[i] !== T.VOID && (this.form !== 'plana' || this.place(i % W, i / W | 0).r < .85)) starts.push(i);
      if (!starts.length) return;
      for (let r = 0; r < count; r++) {
        // Caminho de menor custo até a água (subir custa caro), para sempre chegar ao mar.
        const s = rng.pick(starts), prev = new Int32Array(this.n).fill(-1), dist = new Float32Array(this.n).fill(1e9), heap = new Heap();
        dist[s] = 0; heap.push(s, 0); let end = -1;
        while (heap.size) {
          const c = heap.pop(); if (terr[c] <= T.SHALLOW) { end = c; break; }
          const cx = c % W, cy = (c / W) | 0;
          for (const [dx, dy] of D4) {
            const x = cx + dx, y = cy + dy; if (!this.inb(x, y)) continue;
            const ni = this.i(x, y); if (terr[ni] === T.VOID) continue; const climb = Math.max(0, elev[ni] - elev[c]);
            const nd = dist[c] + .3 + climb * 160 + SS.vnoise(x * .33, y * .33, 77 + r) ** 2 * 9;
            if (nd < dist[ni]) { dist[ni] = nd; prev[ni] = c; heap.push(ni, nd); }
          }
        }
        const path = []; for (let c = end; c >= 0; c = prev[c]) path.push(c);
        if (path.length < minLen) continue;
        for (const c of path) if (terr[c] > T.SHALLOW) {
          terr[c] = T.SHALLOW; this.tree[c] = 0; this.fert[c] = 0;
          for (const [dx, dy] of D4) { const x = c % W + dx, y = (c / W | 0) + dy; if (this.inb(x, y)) { const ni = this.i(x, y); if (terr[ni] > T.SHALLOW) { this.fert[ni] = Math.min(255, this.fert[ni] + 35); if (terr[ni] === T.SAND || terr[ni] === T.MEADOW) terr[ni] = T.GRASS; } } }
        }
      }
    }

    scatter(opt, rng) {
      const k = opt.res / 50, W = this.W, land = [];
      for (let i = 0; i < this.n; i++) if (this.terr[i] > T.SHALLOW && this.terr[i] !== T.VOID) land.push(i);
      if (!land.length) return;
      const put = (type, count, filter, spread) => {
        for (let c = 0, tries = 0; c < count && tries < count * 60; tries++) {
          const i = rng.pick(land); if (!filter(this.terr[i]) || this.res[i]) continue;
          const cx = i % W, cy = (i / W) | 0, n = rng.int(2, spread);
          for (let j = 0; j < n; j++) {
            const x = cx + rng.int(-1, 1) * (j ? 1 : 0), y = cy + rng.int(-1, 1) * (j ? 1 : 0);
            if (!this.inb(x, y)) continue; const q = this.i(x, y);
            if (this.terr[q] <= T.SHALLOW || this.terr[q] >= T.PEAK || this.res[q]) continue;
            if (type === R.BERRY && this.form !== 'regional' && this.temp[q] < 40) continue;
            this.res[q] = type; this.amt[q] = clamp(rng.range(90, 170) * Math.sqrt(k), 25, 255); this.tree[q] = 0;
          }
          c++;
        }
      };
      const a = land.length / 5000, flat = t => t >= T.MEADOW && t <= T.TUNDRA, rocky = t => t >= T.HILL && t < T.PEAK;
      const hasHills = land.some(i => rocky(this.terr[i])), anyLand = t => t > T.SHALLOW && t < T.PEAK;
      put(R.BERRY, 55 * a * k, flat, 4);
      put(R.STONE, 30 * a * k, hasHills ? rocky : anyLand, 5); put(R.STONE, 26 * a * k, anyLand, 3);
      put(R.ORE, 22 * a * k, hasHills ? rocky : anyLand, 4); put(R.ORE, 9 * a * k, anyLand, 3);
      put(R.COAL, 16 * a * k, hasHills ? rocky : anyLand, 4); put(R.COAL, 9 * a * k, anyLand, 3);
    }

    // Quão bom é este lugar para começar? Devolve notas de 0 a 1.
    survey(cx, cy, r = 11) {
      const s = { water: 0, food: 0, wood: 0, stone: 0, metal: 0, space: 0 }, i0 = this.inb(cx, cy) ? this.i(cx, cy) : -1;
      for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
        if (!this.inb(x, y) || Math.hypot(x - cx, y - cy) > r) continue;
        const i = this.i(x, y), t = this.terr[i];
        if (t <= T.SHALLOW) s.water++;
        else { if (t <= T.HILL) { s.space++; s.food += this.fert[i] / 255 * .5; } s.wood += this.tree[i]; }
        if (this.res[i] === R.BERRY) s.food += 7; if (this.res[i] === R.STONE) s.stone += this.amt[i]; if (this.res[i] === R.ORE) s.metal += this.amt[i];
      }
      const ok = i0 >= 0 && s.space > 70 && [0, 1].every(a => [0, 1].every(b => this.inb(cx + a, cy + b) && this.buildable(this.i(cx + a, cy + b))));
      return { ok, water: clamp(s.water / 90, 0, 1), food: clamp(s.food / 170, 0, 1), wood: clamp(s.wood / 400, 0, 1), stone: clamp(s.stone / 1800, 0, 1), metal: clamp(s.metal / 1200, 0, 1), space: clamp(s.space / 260, 0, 1) };
    }
    bestSite(rng = new Rng(5)) {
      let best = null, bs = -1;
      for (let k = 0; k < 500; k++) {
        const x = rng.int(8, this.W - 10), y = rng.int(8, this.H - 10), i = this.i(x, y);
        if (!this.buildable(i)) continue;
        const s = this.survey(x, y); if (!s.ok) continue;
        const v = s.water * .8 + s.food * 1.3 + s.wood + s.stone + s.metal * .6 + s.space * 1.6;
        if (v > bs) { bs = v; best = { x, y }; }
      }
      return best;
    }

    // Tudo que se alcança a pé (mar profundo e picos bloqueiam).
    reach(from) {
      const out = new Uint8Array(this.n), q = [from]; out[from] = 1;
      for (let h = 0; h < q.length; h++) {
        const c = q[h], cx = c % this.W, cy = (c / this.W) | 0;
        for (const [dx, dy] of D4) { const x = cx + dx, y = cy + dy; if (!this.inb(x, y)) continue; const i = this.i(x, y), t = this.terr[i]; if (out[i] || t === T.DEEP || t >= T.PEAK) continue; out[i] = 1; q.push(i); }
      }
      return out;
    }
    stepCost(i, forRoad) {
      const t = this.terr[i];
      if (t === T.DEEP || t >= T.PEAK) return -1;
      if (this.road[i]) return forRoad ? .25 : .6;
      if (t === T.SHALLOW) return 7;
      return t === T.MOUNTAIN ? 6 : t === T.HILL ? 1.8 : t === T.SWAMP ? 2 : this.tree[i] ? 1.5 : 1;
    }
    // A* de tile a tile. Prédios bloqueiam, exceto origem e destino.
    path(sx, sy, gx, gy, { road = false, cap = 1500 } = {}) {
      const W = this.W, s = this.i(sx, sy), g = this.i(gx, gy); if (s === g) return [g];
      const gb = this.bld[g], sb = this.bld[s], dist = new Map([[s, 0]]), prev = new Map(), heap = new Heap(), done = new Set();
      const hh = road ? .25 : .6, far = (a, b) => { const d = Math.abs(a - b); return this.wrap ? Math.min(d, W - d) : d; }; heap.push(s, 0); let n = 0;
      while (heap.size && n++ < cap) {
        const c = heap.pop(); if (done.has(c)) continue; done.add(c);
        if (c === g) { const p = []; for (let k = g; k !== undefined; k = prev.get(k)) p.push(k); return p.reverse(); }
        const cx = c % W, cy = (c / W) | 0, d0 = dist.get(c);
        for (const [dx, dy] of D4) {
          const x = cx + dx, y = cy + dy; if (!this.inb(x, y)) continue;
          const i = this.i(x, y), b = this.bld[i]; if (b && !this.soft[i] && b !== gb && b !== sb) continue;
          const k = this.stepCost(i, road); if (k < 0) continue;
          const nd = d0 + k;
          if (nd < (dist.get(i) ?? 1e9)) { dist.set(i, nd); prev.set(i, c); heap.push(i, nd + (far(i % W, gx) + Math.abs(y - gy)) * hh * (road ? 1 : 1.2)); }
        }
      }
      return null;
    }

    serialize() {
      const p8 = new Uint8Array(this.n); for (let i = 0; i < this.n; i++) p8[i] = clamp(this.poll[i] * 2.55, 0, 255);
      const o = { W: this.W, H: this.H, form: this.form, poll: b64.enc(p8) };
      for (const k of ['terr', 'tree', 'temp', 'fert', 'res', 'amt', 'road']) o[k] = b64.enc(this[k]);
      return o;
    }
    static deserialize(o) {
      const w = new World(o.W, o.H, o.form);
      for (const k of ['terr', 'tree', 'temp', 'fert', 'res', 'amt', 'road']) { const a = b64.dec(o[k]); if (a.length !== w.n) throw new Error('Mapa corrompido'); w[k].set(a); }
      const p = b64.dec(o.poll); for (let i = 0; i < w.n; i++) w.poll[i] = p[i] / 2.55;
      return w;
    }
  }

  const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  class Heap {
    constructor() { this.v = []; this.p = []; }
    get size() { return this.v.length; }
    push(v, p) {
      let i = this.v.length; this.v.push(v); this.p.push(p);
      while (i > 0) { const q = (i - 1) >> 1; if (this.p[q] <= p) break; this.v[i] = this.v[q]; this.p[i] = this.p[q]; i = q; }
      this.v[i] = v; this.p[i] = p;
    }
    pop() {
      const r = this.v[0], v = this.v.pop(), p = this.p.pop(), n = this.v.length;
      if (n) {
        let i = 0;
        for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && this.p[c + 1] < this.p[c]) c++; if (this.p[c] >= p) break; this.v[i] = this.v[c]; this.p[i] = this.p[c]; i = c; }
        this.v[i] = v; this.p[i] = p;
      }
      return r;
    }
  }
  Object.assign(SS, { T, TNAME, TFERT, R, RNAME, RES_UNIT, World, WORLD_DEFAULTS: DEFAULTS, D4 });
})();
