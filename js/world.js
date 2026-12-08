/* Mundo: camadas do mapa, edição e caminhos. */
var SS = globalThis.SS || (globalThis.SS = {});
(() => {
  const { clamp, Rng, b64 } = SS;
  // A ordem também é a "altura visual": números maiores são desenhados por cima.
  const T = { DEEP: 0, SHALLOW: 1, SAND: 2, DIRT: 3, MEADOW: 4, GRASS: 5, SWAMP: 6, TUNDRA: 7, HILL: 8, MOUNTAIN: 9, PEAK: 10, VOID: 11 };
  const TNAME = ['Mar profundo', 'Água rasa', 'Areia', 'Terra exposta', 'Campo seco', 'Campina', 'Pântano', 'Tundra', 'Colina', 'Montanha', 'Pico nevado', 'Vazio'];
  const TFERT = [0, 0, 40, 25, 130, 200, 170, 70, 80, 10, 0, 0];
  const R = { NONE: 0, BERRY: 1, STONE: 2, ORE: 3, COAL: 4 };
  const RNAME = ['', 'Arbusto de frutas', 'Rochas', 'Veio de metal', 'Veio de carvão'];
  const RES_UNIT = 4; // cada ponto de "amt" rende 4 unidades

  const SIZES = { pequeno: 64, medio: 96, grande: 128, gigante: 256 };
  const DEFAULTS = { seed: 'ipê-amarelo', size: 'medio', form: 'regional', shape: 'continente', conts: 0, water: 45, temp: 50, rain: 50, mount: 45, trees: 55, res: 50, disasters: 50 };

  class World {
    /* form: 'regional' (mapa aberto), 'esfera' (dá a volta de leste a oeste) ou 'plana' (disco cercado de vazio) */
    constructor(W, H, form = 'regional') {
      this.form = form; this.wrap = form === 'esfera';
      const n = W * H;
      this.W = W; this.H = H; this.n = n;
      this.terr = new Uint8Array(n); this.tree = new Uint8Array(n); this.temp = new Uint8Array(n);
      this.fert = new Uint8Array(n); this.res = new Uint8Array(n); this.amt = new Uint8Array(n);
      this.road = new Uint8Array(n); this.poll = new Float32Array(n); this.bld = new Int32Array(n); this.soft = new Uint8Array(n);
      this.fresh = new Uint8Array(n); // 1 = rio ou lago; água sem a marca é mar
      this.wall = new Uint8Array(n); // muro de fronteira: 1 paliçada, 2 pedra, 3 concreto
      this.fault = new Uint8Array(n); // força da falha tectônica (0 = longe das divisas de placas)
      this.volc = []; // tiles dos vulcões
      this.own = new Uint8Array(n); // povo dono de cada tile (0 = ninguém)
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
      for (const k of ['terr', 'tree', 'temp', 'fert', 'res', 'amt', 'road', 'poll', 'fresh', 'wall', 'fault']) { const a = this[k], b = a.slice(); for (let y = 0; y < this.H; y++) for (let c = 0; c < W; c++) a[y * W + (((c + d) % W) + W) % W] = b[y * W + c]; }
      this.volc = this.volc.map(i => (i / W | 0) * W + (((i % W + d) % W) + W) % W); this.allDirty = true; this.version++; return to;
    }
    mark(i) { this.dirty.add(i); }
    isRiver(i) { return this.terr[i] <= T.SHALLOW && this.fresh[i] === 1; }
    isSea(i) { return this.terr[i] <= T.SHALLOW && !this.fresh[i]; }
    // Separa água doce de mar. Lagos são águas cercadas e pequenas; com guess, também reconhece rios pelo formato estreito (mapas pintados e mundos antigos).
    sortWater(guess) {
      const { W, n, terr, fresh } = this, seen = new Uint8Array(n); for (let i = 0; i < n; i++) if (terr[i] > T.SHALLOW) fresh[i] = 0;
      for (let i = 0; i < n; i++) { if (seen[i] || terr[i] > T.SHALLOW) continue; const q = [i]; seen[i] = 1; let edge = false; for (let h = 0; h < q.length; h++) { const x = q[h] % W, y = q[h] / W | 0; if (y === 0 || y === this.H - 1 || (!this.wrap && (x === 0 || x === W - 1))) edge = true; for (const [a, b] of D4) if (this.inb(x + a, y + b)) { const j = this.i(x + a, y + b); if (terr[j] === T.VOID) edge = true; if (!seen[j] && terr[j] <= T.SHALLOW) { seen[j] = 1; q.push(j); } } } if (!edge && q.length < n * .03) for (const j of q) fresh[j] = 1; }
      if (!guess) return; const land = (x, y) => this.inb(x, y) && terr[this.i(x, y)] > T.SHALLOW;
      for (let i = 0; i < n; i++) { if (terr[i] !== T.SHALLOW || fresh[i]) continue; const x = i % W, y = i / W | 0; let deep = false; for (let a = -3; a <= 3 && !deep; a++) for (let b = -3; b <= 3; b++) if (this.inb(x + a, y + b) && terr[this.i(x + a, y + b)] === T.DEEP) { deep = true; break; } if (deep) continue; const w = (dx, dy) => { let k = 1; while (k < 4 && !land(x + dx * k, y + dy * k)) k++; let m = 1; while (m < 4 && !land(x - dx * m, y - dy * m)) m++; return k + m - 1; }; if (Math.min(w(1, 0), w(0, 1)) <= 3) fresh[i] = 1; }
    }
    isWater(i) { return this.terr[i] <= T.SHALLOW; }
    buildable(i) { const t = this.terr[i]; return t >= T.SAND && t <= T.HILL && !this.bld[i]; }
    setTerr(i, t) {
      if (this.terr[i] === t || this.terr[i] === T.VOID) return;
      this.terr[i] = t; this.fert[i] = TFERT[t];
      if (t <= T.SHALLOW || t >= T.MOUNTAIN) this.tree[i] = 0;
      if (t <= T.SHALLOW) this.res[i] = 0; this.fresh[i] = 0;
      this.version++; this.mark(i);
    }
    countTrees() { let s = 0; for (let i = 0; i < this.n; i++) s += this.tree[i]; return s; }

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

    // geo.conv = força da colisão de placas; geo.wet = umidade; geo.alt = altitude
    scatter(opt, rng, geo) {
      const k = opt.res / 50, W = this.W, land = [];
      for (let i = 0; i < this.n; i++) if (this.terr[i] > T.SHALLOW && this.terr[i] !== T.VOID) land.push(i);
      if (!land.length) return;
      const put = (type, count, filter, spread, taste) => {
        for (let c = 0, tries = 0; c < count && tries < count * 60; tries++) {
          const i = rng.pick(land); if (!filter(this.terr[i]) || this.res[i]) continue; if (taste && tries < count * 45 && rng.next() > taste(i)) continue;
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
      const ore = i => .12 + geo.conv[i] * 1.6, old = i => .15 + geo.wet[i] * .5 + (1 - geo.alt(i)) * .25 - geo.conv[i]; // metal nas cordilheiras, carvão nas bacias antigas e úmidas
      put(R.BERRY, 55 * a * k, flat, 4, i => .2 + geo.wet[i]);
      put(R.STONE, 30 * a * k, hasHills ? rocky : anyLand, 5); put(R.STONE, 26 * a * k, anyLand, 3);
      put(R.ORE, 22 * a * k, hasHills ? rocky : anyLand, 4, ore); put(R.ORE, 9 * a * k, anyLand, 3, ore);
      put(R.COAL, 14 * a * k, anyLand, 4, old); put(R.COAL, 11 * a * k, t => t <= T.SWAMP && t > T.SHALLOW, 4, old);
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
    // Como reach, mas com barcos: cruza até "range" tiles seguidos de água funda. Marca em sail as rotas navegáveis.
    explore(from, range) {
      const { W, H, n, terr, wrap } = this, out = new Uint8Array(n), dd = new Uint16Array(n).fill(65535), sail = new Uint8Array(n), q = [from]; out[from] = 1; dd[from] = 0; // contas de vizinho feitas à mão: roda em mapas de 65 mil tiles
      for (let h = 0; h < q.length; h++) {
        const c = q[h], x = c % W, d0 = dd[c]; for (let k = 0; k < 4; k++) {
          let i; if (k === 0) { if (x === W - 1) { if (!wrap) continue; i = c - W + 1; } else i = c + 1; } else if (k === 1) { if (x === 0) { if (!wrap) continue; i = c + W - 1; } else i = c - 1; } else if (k === 2) { i = c + W; if (i >= W * H) continue; } else { i = c - W; if (i < 0) continue; }
          const t = terr[i]; if (t >= T.PEAK) continue; const nd = t === T.DEEP ? d0 + 1 : 0; if (nd > range || nd >= dd[i]) continue; dd[i] = nd; out[i] = 1; if (t === T.DEEP) sail[i] = 1; q.push(i);
        }
      }
      this.sail = range ? sail : null; return out;
    }
    stepCost(i, forRoad) {
      const t = this.terr[i]; if (t === T.DEEP && !forRoad && this.sail && this.sail[i]) return 1.4;
      if (t === T.DEEP || t >= T.PEAK) return -1;
      if (this.road[i]) return forRoad ? .25 : .6; if (this.wall[i]) return 8;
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
      const o = { W: this.W, H: this.H, form: this.form, volc: this.volc, poll: b64.enc(p8) };
      for (const k of ['terr', 'tree', 'temp', 'fert', 'res', 'amt', 'road', 'fresh', 'wall', 'fault']) o[k] = b64.enc(this[k]);
      return o;
    }
    static deserialize(o) {
      const w = new World(o.W, o.H, o.form); w.volc = o.volc || [];
      for (const k of ['terr', 'tree', 'temp', 'fert', 'res', 'amt', 'road']) { const a = b64.dec(o[k]); if (a.length !== w.n) throw new Error('Mapa corrompido'); w[k].set(a); }
      if (o.wall) w.wall.set(b64.dec(o.wall)); if (o.fault) w.fault.set(b64.dec(o.fault)); else w.guessFaults(); if (o.fresh) w.fresh.set(b64.dec(o.fresh)); else w.sortWater(true);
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
  Object.assign(SS, { T, TNAME, TFERT, R, RNAME, RES_UNIT, World, Heap, WORLD_SIZES: SIZES, WORLD_DEFAULTS: DEFAULTS, D4 });
})();
