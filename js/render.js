/* Renderizador: desenha o mundo em pixels de jogo numa tela pequena e depois amplia por um número inteiro. */
var SS = globalThis.SS || (globalThis.SS = {});
(() => {
  const { T, R, D4, hash2, vnoise, clamp, lerp, rgb, Sprites, GOVS, BLD, PATHS } = SS;
  const TS = 16, CT = 16, CP = CT * TS, PADC = 10;
  const pal = a => a.map(rgb);
  // [escuro, médio, claro, detalhe] por estação: primavera, verão, outono, inverno
  const PAL = {
    [T.DEEP]: Array(4).fill(pal(['#2a62a4', '#3070b0', '#3478b8', '#5c9cd0'])),
    [T.SHALLOW]: Array(4).fill(pal(['#4496c8', '#4ea6d4', '#62b8dc', '#a0e0ec'])),
    [T.SAND]: Array(4).fill(pal(['#e0c084', '#ecd298', '#f6e2ae', '#cca468'])),
    [T.DIRT]: Array(4).fill(pal(['#a07c5c', '#b08c68', '#c09c78', '#80604c'])),
    [T.MEADOW]: [pal(['#b0c05c', '#bccc68', '#ccd87c', '#8ca04c']), pal(['#c0b458', '#ccc064', '#dcd07c', '#9c9048']), pal(['#c4a050', '#d0ac5c', '#e0c074', '#a07c40']), pal(['#ccd4dc', '#dce4ea', '#eef4f8', '#aab4c4'])],
    [T.GRASS]: [pal(['#78b850', '#88c85c', '#9cd66c', '#5c9c48']), pal(['#62a84c', '#70b656', '#84c464', '#488c44']), pal(['#a09c48', '#b0aa54', '#c4ba64', '#847c3c']), pal(['#d0dce8', '#e0eaf2', '#f2f8fc', '#acbccc'])],
    [T.SWAMP]: [pal(['#5c8c58', '#689860', '#78a86c', '#446c50']), pal(['#50805a', '#5c8c60', '#6c9c6c', '#3c6450']), pal(['#7c7c4c', '#888854', '#989860', '#5c6044']), pal(['#b4c4cc', '#c4d4da', '#d8e4e8', '#90a4b4'])],
    [T.TUNDRA]: [pal(['#b0c4b4', '#c4d4c4', '#dce8dc', '#8ca89c']), pal(['#a4b89c', '#b4c8a8', '#ccdcbc', '#80987c']), pal(['#b4b098', '#c8c4ac', '#dcd8c4', '#948c7c']), pal(['#dce6f0', '#eaf2f8', '#fafcff', '#b4c4d8'])],
    [T.HILL]: [pal(['#98ac5c', '#a8bc68', '#bccc7c', '#748848']), pal(['#8c9c54', '#9cac60', '#b0bc74', '#6c7c44']), pal(['#a8924c', '#b8a258', '#ccb66c', '#806c3c']), pal(['#c8d0dc', '#d8e0ea', '#ecf2f8', '#a0acbc'])],
    [T.MOUNTAIN]: [pal(['#84788c', '#948898', '#a89ca8', '#6c6074']), pal(['#84788c', '#948898', '#a89ca8', '#6c6074']), pal(['#887888', '#988894', '#ac9ca4', '#706070']), pal(['#a8a8bc', '#bcbccc', '#d8d8e4', '#8c8ca4'])],
    [T.PEAK]: Array(4).fill(pal(['#d4dcec', '#e8eef8', '#ffffff', '#b4c0d8'])),
  };
  PAL[T.VOID] = Array(4).fill(pal(['#0e0a26', '#0e0a26', '#130e30', '#1c1640']));
  // Quinta paleta: a seca dos trópicos. E a água rasa ganha gelo no inverno.
  PAL[T.MEADOW].push(pal(['#c8a854', '#d8b860', '#e6ca78', '#a88440'])); PAL[T.GRASS].push(pal(['#a8a24c', '#b8b058', '#ccc26c', '#8a8440'])); PAL[T.SWAMP].push(pal(['#808450', '#8c9058', '#9ca068', '#60683f'])); PAL[T.HILL].push(pal(['#b49a54', '#c4aa60', '#d4bc74', '#8c7444'])); PAL[T.TUNDRA].push(PAL[T.TUNDRA][1]); PAL[T.MOUNTAIN].push(PAL[T.MOUNTAIN][1]); for (const k of [T.DEEP, T.SHALLOW, T.SAND, T.DIRT, T.PEAK, T.VOID]) PAL[k][4] = PAL[k][1];
  // Sexta: o inverno sem neve, de capim queimado pela geada
  PAL[T.MEADOW].push(pal(['#aaa07c', '#b8ae88', '#cac29e', '#8c8466'])); PAL[T.GRASS].push(pal(['#8c9c78', '#9aaa84', '#b0bc98', '#748462'])); PAL[T.SWAMP].push(pal(['#74806c', '#808c78', '#94a08a', '#5c6858'])); PAL[T.HILL].push(pal(['#98947c', '#a8a48a', '#bcb8a0', '#78745e'])); PAL[T.TUNDRA].push(PAL[T.TUNDRA][2]); PAL[T.MOUNTAIN].push(PAL[T.MOUNTAIN][1]); for (const k of [T.DEEP, T.SHALLOW, T.SAND, T.DIRT, T.PEAK, T.VOID]) PAL[k][5] = PAL[k][1];
  PAL[T.SHALLOW][3] = pal(['#b4d4e8', '#c4e0f0', '#dcf0fa', '#94bcd8']);
  const SUMMER = 8; // estação "parada": verão no mundo todo, usada na criação e nas velocidades altas
  const CLIFF = { soil: pal(['#b88c5c', '#8c6444', '#6c4838']), hill: pal(['#a08058', '#806048', '#5c4440']), rock: pal(['#78687c', '#5c5068', '#443c54']), foam: rgb('#d8f4f8'), wet: rgb('#3c88bc') };
  const ROAD = [['#d0a878', '#b48c60', '#e0bc90'], ['#c4bcb8', '#9c9498', '#dcd6d0'], ['#686878', '#50505f', '#e8d070'], ['#a8b0cc', '#7880a4', '#8cf0ff'],
    ['#b08c64', '#846040', '#d8b070'], ['#f0dcc8', '#70c0b8', '#f08878'], ['#28244c', '#141030', '#ff48c8'], ['#dce0b0', '#94b870', '#f4f8d8'], ['#8c9c60', '#587040', '#c8e080'], ['#b8a8d8', '#7c68b0', '#80f0ff'], ['#a88868', '#785c48', '#c8ac88']];
  const LINED = new Set([3, 5, 6, 9]);

  const KIND = { cervo: 'deer', lebre: 'rabbit', javali: 'boar', camelo: 'camel' };
  class Renderer {
    constructor(canvas) {
      this.cv = canvas; this.cx = canvas.getContext('2d'); this.buf = document.createElement('canvas'); this.b = this.buf.getContext('2d');
      this.nc = document.createElement('canvas'); this.n = this.nc.getContext('2d');
      this.cam = { x: 0, y: 0, z: 3 }; this.polit = 1; this.names = false; this.shiftX = this.shiftY = 0; this.orbit = false; this.discAng = 0; this.t = 0; this.hour = 9; this.daynight = true; this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.chunks = new Map(); this.actors = new Map(); this.parts = []; this.fx = []; this.shake = 0; this.animals = []; this.boats = []; this.birds = []; this.rain = 0; this.nextRain = 60;
      this.clouds = Array.from({ length: 7 }, (_, i) => ({ x: hash2(i, 1) * 2400, y: hash2(i, 2) * 2400, s: 60 + hash2(i, 3) * 70, k: i }));
      this.glow = this.makeGlow(); this.resize();
    }
    makeGlow() { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); for (const [r, a] of [[46, .22], [36, .25], [26, .3], [17, .4]]) { x.fillStyle = `rgba(255,255,255,${a})`; for (let j = -r; j < r; j += 2) { const w = Math.floor(Math.sqrt(r * r - j * j) / 2) * 2; x.fillRect(48 - w, 48 + j, w * 2, 2); } } return c; }
    setWorld(w, sim) { this.w = w; this.sim = sim; this.chunks.clear(); (this.scenes ||= new Map()).clear(); this.sig = new Int32Array(w.n).fill(-1); this.actors.clear(); this.fx = []; this.parts = []; this.sel = null; this.tagC = null; this.spawnAnimals(); this.boats = []; w.allDirty = true; if (w.form === 'regional') this.orbit = false;
      // Hemisfério oposto ao da cidade: lá as estações são trocadas
      this.flip = null; if (w.form !== 'regional' && sim) { const s0 = w.place(sim.S.cx, sim.S.cy).south; this.flip = new Uint8Array(w.n); for (let i = 0; i < w.n; i++) this.flip[i] = w.place(i % w.W, i / w.W | 0).south !== s0 ? 1 : 0; }
    }
    // Num planeta esférico, a cópia de x mais próxima da câmera
    near(x) { if (this.still) return x; const L = this.w.W * TS; return this.w.wrap ? x + L * Math.round((this.cam.x - x) / L) : x; }
    resize() { const d = Math.min(3, window.devicePixelRatio || 1), r = this.cv.getBoundingClientRect(); this.dpr = d; this.cv.width = Math.max(1, Math.round(r.width * d)); this.cv.height = Math.max(1, Math.round(r.height * d)); }
    get sims() { return this.sim?.planet ? this.sim.planet.sims : this.sim ? [this.sim] : []; }
    // Executa algo com outro povo no lugar do jogador (cores, era, frota)
    as(sm, f) { const s = this.sim; this.sim = sm; this.w.sail = sm.sail; try { return f(); } finally { this.sim = s; this.w.sail = s.sail; } }
    who(id) { return this.sims.find(s => s.byId.has(id)); }
    get look() { const p = this.path; return PATHS[p].look || p; }
    get path() { const S = this.sim?.S; return S && S.path !== 'classico' && S.era >= PATHS[S.path].from ? S.path : 'classico'; }
    get minZ() { const f = Math.min(this.cv.width, this.cv.height) / (this.w ? this.w.H * TS : 1500); return f < .36 ? .25 : f < .75 ? .5 : 1; }
    fitMap() { this.cam.z = this.minZ; this.cam.x = this.w.W * 8; this.cam.y = this.w.H * 8; }
    toWorld(px, py) { const s = this.dpr / this.cam.z; return { x: this.cam.x + (px * this.dpr - this.cv.width / 2 - this.shiftX) / this.cam.z, y: this.cam.y + (py * this.dpr - this.cv.height / 2 - this.shiftY) / this.cam.z, s }; }
    toScreen(wx, wy) { return { x: ((wx - this.cam.x) * this.cam.z + this.cv.width / 2 + this.shiftX) / this.dpr, y: ((wy - this.cam.y) * this.cam.z + this.cv.height / 2 + this.shiftY) / this.dpr }; }
    zoomAt(px, py, dir) {
      if (this.orbit) { if (dir > 0 && !this.leaveOrbit(px, py)) this.leaveOrbit(); return; }
      const Z = [.25, .5, 1, 2, 3, 4, 5, 6, 8].filter(z => z >= this.minZ); if (dir < 0 && this.cam.z <= Z[0] && this.enterOrbit()) return;
      const i = clamp(Z.indexOf(this.cam.z) + dir, 0, Z.length - 1), a = this.toWorld(px, py); this.cam.z = Z[i] ?? 2; const b = this.toWorld(px, py); this.cam.x += a.x - b.x; this.cam.y += a.y - b.y; this.clampCam(); }
    clampCam() { if (!this.w) return; const L = this.w.W * TS; this.cam.x = this.w.wrap ? ((this.cam.x % L) + L) % L : clamp(this.cam.x, 0, L); this.cam.y = clamp(this.cam.y, 0, this.w.H * TS); }
    focus(tx, ty, z) { this.orbit = false; if (z) this.cam.z = z; this.goto = { x: tx * TS + 8, y: ty * TS + 8 }; }

    /* ---------- terreno ---------- */
    // Aparência da estação num tile. s vai de 0 a 7 (duas metades por estação); do outro lado do mundo, é a oposta.
    season(i, s) { return SS.climLook(this.w.temp[i] + (hash2(i, 7, 3) - .5) * 16, s !== SUMMER && this.flip && this.flip[i] ? (s + 4) % 8 : s); }
    tileSig(i) { const w = this.w; return w.terr[i] | ((Math.min(90, w.poll[i]) / 14 | 0) << 7) | (w.road[i] << 10) | (w.wall[i] << 14); }
    flushDirty() {
      const w = this.w; if (w.allDirty) { w.allDirty = false; w.dirty.clear(); for (const c of this.chunks.values()) c.stale = true; for (const c of this.scenes.values()) { c.stale = true; c.t -= 9; } for (let i = 0; i < w.n; i++) this.sig[i] = this.tileSig(i); return; }
      if (!w.dirty.size) return;
      for (const i of w.dirty) { if (this.scenes.size) this.touchScene(i); const s = this.tileSig(i); if (s === this.sig[i]) continue; this.sig[i] = s; const x = i % w.W, y = i / w.W | 0; for (const cx of new Set([this.ccx((x - 1) >> 4), x >> 4, this.ccx((x + 1) >> 4)])) for (const cy of new Set([(y - 1) >> 4, y >> 4, (y + 1) >> 4])) for (let s = 0; s < 9; s++) { const c = this.chunks.get(cx + 8 + (cy + 8) * 64 + s * 4096); if (c) c.stale = true; } }
      w.dirty.clear();
    }
    sceneKey(cx, cy) { return this.ccx(cx) + 8 + (cy + 8) * 64; }
    touchScene(i) { const x = (i % this.w.W) >> 4, y = (i / this.w.W | 0) >> 4; for (const q of [y, y - 1]) { const s = this.scenes.get(this.sceneKey(x, q)); if (s) s.stale = true; } }
    scene(cx, cy, sea) {
      const k = this.sceneKey(cx, cy), now = this.t; let s = this.scenes.get(k); if (s) s.used = now; const old = s && (s.sea !== sea || (s.stale && now - s.t > 2.4) || now - s.t > 25); if (s && !old) return s.c;
      if (performance.now() - this.t0 > (s ? 5 : 11)) return s ? s.c : null; // sem tempo neste quadro: usa o que houver
      if (!s) { if (this.scenes.size > 330) { let a = null; for (const [q, v] of this.scenes) if (!a || v.used < a[1].used) a = [q, v]; this.scenes.delete(a[0]); } s = { c: document.createElement('canvas'), used: now }; s.c.width = s.c.height = CP; s.x = s.c.getContext('2d'); this.scenes.set(k, s); }
      s.stale = false; s.sea = sea; s.t = now + Math.random() * 4; this.paintScene(s.x, this.ccx(cx), cy, sea); return s.c;
    }
    // Aldeias dos povos menores: três casas, uma bandeira e gente em volta
    drawTribes(put, x0, x1, y0, y1, live) {
      for (const t of this.sim?.planet?.tribes || []) {
        const nx = this.near(t.x * TS) / TS; if (nx + 5 < x0 || nx - 4 > x1 || t.y + 4 < y0 || t.y - 4 > y1) continue; [[-1, -1, 0], [1, -1, 1], [0, 1, 2]].forEach(([a, b, k]) => { const bd = { t: 'house', id: t.tag * 10 + k, x: t.x + a, y: t.y + b, lv: t.era, p: 1, hp: 100, sty: 'classico', gv: 'bando' }; if (k < 2 || t.pop > 5) put(bd.y + 1, { y: (bd.y + 2) * TS - 1, f: () => this.drawBld(bd, 'bando', 0) }); });
        put(t.y + 2, { y: (t.y + 2) * TS + 13, f: () => { const b = this.b, X = Math.round(this.near(t.x * TS)) - 10 - this.ox, Y = (t.y + 3) * TS - 34 - this.oy; b.fillStyle = '#2b1d33'; b.fillRect(X - 1, Y - 1, 3, 32); b.fillRect(X + 1, Y - 1, 13, 10); b.fillStyle = t.c; b.fillRect(X + 1, Y, 11, 7); } });
        if (live) for (let k = 0; k < Math.min(4, t.pop >> 1); k++) { const g = this.t * .25 + k * 1.7 + t.tag, X = t.x * TS + 16 + Math.cos(g) * (34 + k * 5), Y = t.y * TS + 22 + Math.sin(g * 1.3) * 30, i = this.w.i(clamp(X / TS | 0, 0, this.w.W - 1), clamp(Y / TS | 0, 0, this.w.H - 1)); if (this.w.isWater(i) || this.w.bld[i]) continue; put(clamp(Y >> 4, 0, this.w.H - 1), { y: Y, f: () => { const c = Sprites.person({ sk: (t.tag + k) % 6, hr: (k * 5 + t.tag) % 6, s: k % 2, job: 'forager', era: t.era, age: 'a', dir: 2, f: (this.t * 5 + k | 0) % 4, path: 'classico' }); this.b.drawImage(this.flipIf(c, Math.sin(g) > 0), Math.round(this.near(X)) - 7 - this.ox, Math.round(Y) - 15 - this.oy); } }); }
      }
    }
    paintScene(x, cx, cy, sea) {
      const { w } = this, b0 = this.b, ox0 = this.ox, oy0 = this.oy, ox = cx * CP, oy = cy * CP, bud = this.budget; this.budget = 1; x.drawImage(this.chunk(cx, cy, sea), 0, 0); this.budget = bud; this.b = x; this.ox = ox; this.oy = oy; this.still = true;
      const img = (c, X, Y) => x.drawImage(c, Math.round(X) - ox, Math.round(Y) - oy), rows = new Map(), put = (y, f) => { let a = rows.get(y); if (!a) rows.set(y, a = []); a.push(f); }, tx0 = cx * CT - 2, tx1 = cx * CT + CT + 1, ty0 = cy * CT - 2, ty1 = cy * CT + CT + 6, sh = this.shadow();
      for (const sm of this.sims) for (const bd of sm.S.blds) { const s = BLD[bd.t].size; if (bd.x + s < tx0 || bd.x > tx1 || bd.y + s < ty0 || bd.y > ty1) continue; const gov = sm.S.gov; if (w.soft[w.i(bd.x, bd.y)] && bd.p >= 1) { img(Sprites.ground(bd.t, bd.lv, (q => q === 4 ? 2 : q)(this.season(w.i(bd.x, bd.y), sea)), gov), bd.x * TS, bd.y * TS); continue; } put(bd.y + s - 1, { y: (bd.y + s) * TS - 1, f: () => this.as(sm, () => this.drawBld(bd, gov, 0)) }); } this.drawTribes(put, tx0, tx1, ty0, ty1, false);
      for (const i of w.volc) if (w.terr[i] === T.PEAK) { const X = i % w.W, Y = i / w.W | 0; if (X > tx0 - 2 && X < tx1 + 2 && Y >= ty0 && Y <= ty1) put(Y, { y: Y * TS + 16, f: () => img(Sprites.volcano(0), X * TS - 22, Y * TS - 28) }); }
      for (let y = Math.max(0, ty0); y <= Math.min(w.H - 1, ty1); y++) { const list = rows.get(y) || []; for (let X = tx0; X <= tx1; X++) if (w.inb(X, y)) this.treeAt(X, y, sea, list, img, sh, X); list.sort((a, c) => a.y - c.y); for (const o of list) o.f(); }
      this.b = b0; this.ox = ox0; this.oy = oy0; this.still = false;
    }
    // Árvore ou recurso de um tile, na lista de desenho da linha (X = coluna de desenho, que pode passar da emenda)
    treeAt(x0, y, sea, list, img, shadow, X) {
      const w = this.w, i = w.i(x0, y), x = i % w.W, tr = w.tree[i], rs = w.res[i]; if ((!tr && !rs) || w.bld[i]) return; const h = hash2(x, y, 5), se0 = this.season(i, sea), se = se0 === 4 ? (tr && w.terr[i] === T.SWAMP ? 2 : 1) : se0 === 5 ? (tr ? 4 : 2) : se0, jx = (h * 7 | 0) - 3, jy = (hash2(x, y, 6) * 6 | 0) - 3;
      if (tr) { const tp = w.temp[i], k = w.terr[i] === T.SWAMP ? 'swamp' : w.terr[i] === T.SAND ? (h < .5 && tp > 150 ? 'cactus' : 'palm') : tp < 92 + h * 34 ? 'pine' : 'oak'; list.push({ y: y * TS + 14 + jy, f: () => { if (tr > 1) img(shadow, X * TS - 2 + jx, y * TS + 10 + jy); img(Sprites.tree(k, tr, se, h > .5 ? 1 : 0), X * TS - 4 + jx, y * TS - 18 + jy); } }); } else list.push({ y: y * TS + 12, f: () => img(Sprites.res(rs, h > .5 ? 1 : 0, se), X * TS - 2, y * TS - 3) });
    }
    shadow() { return Sprites.shadow ||= (() => { const c = document.createElement('canvas'); c.width = 20; c.height = 8; const x = c.getContext('2d'); x.fillStyle = 'rgba(40,24,56,.25)'; x.fillRect(4, 1, 12, 6); x.fillRect(2, 2, 16, 4); return c; })(); }
    ccx(cx) { const n = this.w.W / CT; return this.w.wrap ? ((cx % n) + n) % n : cx; }
    // Pinta aos poucos os blocos visíveis da próxima estação e só então troca todos juntos
    seaReady(want, ox, oy, vw, vh) {
      const now = this.seaNow, key = this.w; if (now == null || now === want || now === SUMMER || this.seaW !== key) { this.seaW = key; this.seaT = 0; return want; } this.seaT ||= this.t; if (this.t - this.seaT > 3) { this.seaT = 0; return want; }
      let left = 2, ok = true; for (let cy = Math.max(0, Math.floor(oy / CP)); cy <= (oy + vh) / CP && cy * CT < this.w.H; cy++) for (let cx = Math.floor(ox / CP); cx <= (ox + vw) / CP; cx++) { if (!this.w.wrap && (cx < 0 || cx * CT >= this.w.W)) continue; if (this.chunks.has(this.ccx(cx) + 8 + (cy + 8) * 64 + want * 4096)) continue; if (left-- > 0) { const b = this.budget; this.budget = 1; this.chunk(cx, cy, want); this.budget = b - 1; } else ok = false; }
      if (ok) { this.seaT = 0; return want; } return now;
    }
    chunk(cx, cy, s) {
      cx = this.ccx(cx);
      const k = cx + 8 + (cy + 8) * 64 + s * 4096; let c = this.chunks.get(k);
      if (c) c.used = this.t; if (c && !c.stale) return c.c; if (c && (this.t - (c.t || 0) < 2.4 || performance.now() - this.t0 > 5)) return c.c;
      if (this.budget <= 0) { if (c) return c.c; for (let q = 0; q < 9; q++) { const o = this.chunks.get(cx + 8 + (cy + 8) * 64 + q * 4096); if (o) return o.c; } if (this.budget < -6) return null; }
      this.budget--; if (this.chunks.size > 460) { let a = null; for (const [q, v] of this.chunks) if (!a || (v.used || 0) < (a[1].used || 0)) a = [q, v]; this.chunks.delete(a[0]); } if (!c) { c = { c: document.createElement('canvas') }; c.c.width = c.c.height = CP; this.chunks.set(k, c); }
      c.stale = false; c.t = c.used = this.t; this.paintChunk(c.c, cx, cy, s); return c.c;
    }
    paintChunk(cv, cx, cy, season) {
      const { w } = this, W = w.W, H = w.H, N = CP + PADC * 2, cls = (this.cls ||= new Uint8Array(N * N)), x0 = cx * CP, y0 = cy * CP, terr = w.terr, ctx = cv.getContext('2d'), im = ctx.createImageData(CP, CP), d = im.data;
      const wr = w.wrap, flat = w.form === 'plana', cxl = x => wr ? ((x % W) + W) % W : clamp(x, 0, W - 1), at = flat ? (x, y) => x < 0 || y < 0 || x >= W || y >= H ? T.VOID : terr[y * W + x] : (x, y) => terr[clamp(y, 0, H - 1) * W + cxl(x)];
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const px = x0 + i - PADC, py = y0 + j - PADC, fx = px / TS - .5, fy = py / TS - .5, xi = Math.floor(fx), yi = Math.floor(fy), a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), e = at(xi + 1, yi + 1);
        let k = a;
        if (a !== b || a !== c || a !== e) {
          const u = fx - xi, v = fy - yi, wa = (1 - u) * (1 - v), wb = u * (1 - v), wc = (1 - u) * v, we = u * v, th = .5 + (vnoise(px * .21, py * .21, 5) - .5) * .42; let hi = 99; k = 0;
          for (;;) { let m = -1; if (a < hi) m = a; if (b < hi && b > m) m = b; if (c < hi && c > m) m = c; if (e < hi && e > m) m = e; if (m < 0) break; k = m; if ((a >= m ? wa : 0) + (b >= m ? wb : 0) + (c >= m ? wc : 0) + (e >= m ? we : 0) >= th) break; hi = m; }
        }
        cls[j * N + i] = k;
      }
      for (let j = 0; j < CP; j++) for (let i = 0; i < CP; i++) {
        const q = (j + PADC) * N + i + PADC, k = cls[q], px = x0 + i, py = y0 + j, ti = clamp(py >> 4, 0, H - 1) * W + cxl(px >> 4);
        if (k === T.VOID) { // a borda do mundo: cachoeiras, gelo e depois só estrelas
          let f = 0; for (let s = 1; s <= 9; s++) if (cls[q - s * N] !== T.VOID) { f = s; break; } let c = PAL[T.VOID][0][vnoise(px * .03, py * .03, 60) > .6 ? 2 : 0]; const st = hash2(px, py, 61); if (st > .9965) c = st > .999 ? [255, 236, 170] : [190, 200, 255];
          if (f) { const src = cls[q - f * N], z = hash2(px >> 1, f > 5 ? py : 0, 62); if (f < 7 || z > .5) c = src <= T.SHALLOW ? (z > .72 ? [255, 255, 255] : z > .38 ? [140, 208, 240] : [84, 156, 214]) : z > .5 ? [150, 168, 206] : [112, 128, 176]; }
          const o = (j * CP + i) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; continue;
        }
        // A neve começa nos lugares frios e altos e avança em manchas; rios e lagos rasos congelam só no frio de verdade
        const ph = season !== SUMMER && this.flip && this.flip[ti] ? (season + 4) % 8 : season, t = w.temp[ti] + (vnoise(px * .05, py * .05, 8) - .5) * 30 + (hash2(px >> 2, py >> 2, 9) - .5) * 12 - (k >= T.HILL ? 10 : 0), se = k <= T.SHALLOW ? (k === T.SHALLOW && t < (ph === SUMMER ? 6 : SS.SNOW[ph] - 40) ? 3 : 0) : SS.climLook(t, ph);
        const P = PAL[k][se], nn = vnoise(px * .04, py * .04, 21) + (hash2(px >> 1, py >> 1, 3) - .5) * .13; let col = P[nn > .64 ? 2 : nn < .36 ? 0 : 1];
        const gx = px >> 3, gy = py >> 3, h = hash2(gx, gy, 40 + k), lx = px & 7, ly = py & 7;
        if (k >= T.MEADOW && k <= T.HILL) { if (h < .26) { if ((ly === 3 && (lx === 2 || lx === 5)) || (ly === 4 && (lx === 2 || lx === 3 || lx === 5)) || (ly === 5 && (lx === 3 || lx === 4))) col = P[3]; else if (ly === 2 && (lx === 2 || lx === 5)) col = P[2]; } else if (h > .955 && se === 0 && k !== T.SWAMP) { if (lx > 2 && lx < 6 && ly > 2 && ly < 6) { const m = (lx === 4) + (ly === 4); if (m === 2) col = [248, 216, 88]; else if (m === 1) col = h > .985 ? [240, 130, 160] : h > .97 ? [255, 255, 255] : [190, 140, 232]; } } else if (k === T.SWAMP && h > .7 && ly > 2 && ly < 6 && lx > 0 && lx < 7) col = ly === 3 ? [110, 160, 170] : [70, 120, 130]; }
        else if (k === T.SAND) { if (h < .16 && ly === 3 + ((lx >> 1) & 1) && lx > 0 && lx < 7) col = P[3]; else if (h > .95 && lx > 3 && lx < 6 && ly === 4) col = [255, 244, 220]; }
        else if (k === T.DIRT) { if (h < .3 && (lx === ly || (lx === 4 && ly > 4))) col = P[3]; }
        else if (k === T.MOUNTAIN) { const r = (px + (vnoise(px * .12, py * .12, 4) * 14 | 0)) % 11, rr = (py + (hash2(px / 11 | 0, 4) * 13 | 0)) % 13; col = r + rr < 5 ? P[2] : r > 8 || rr > 10 ? P[3] : P[1]; }
        else if (k === T.SHALLOW) { if (h < .1 && ly === 4 && lx > 1 && lx < 6) col = P[3]; } else if (k === T.DEEP) { if (h < .06 && ly === 4 && lx > 1 && lx < 6) col = P[3]; }
        // Relevo: barrancos voltados para o sul, espuma na costa e sombra ao pé das encostas
        const up = cls[q - N], dn = cls[q + N], lf = cls[q - 1], rt = cls[q + 1];
        if (k <= T.SHALLOW) {
          if (cls[q - N] > T.SHALLOW || cls[q - 2 * N] > T.SHALLOW) col = CLIFF.wet; else if (cls[q - 3 * N] > T.SHALLOW || lf > T.SHALLOW || rt > T.SHALLOW || dn > T.SHALLOW) col = CLIFF.foam;
          else if (k === T.DEEP && (up > k || lf > k || rt > k || dn > k)) col = PAL[T.SHALLOW][0][0];
        } else {
          let face = 0, lim = k >= T.MOUNTAIN ? 8 : k === T.HILL ? 5 : 3; const floor = k >= T.MOUNTAIN ? T.MOUNTAIN : k === T.HILL ? T.HILL : T.SAND;
          for (let s = 1; s <= lim; s++) if (cls[q + s * N] < floor) { face = s; break; }
          if (face) { const C = k >= T.MOUNTAIN ? CLIFF.rock : k === T.HILL ? CLIFF.hill : CLIFF.soil; col = face === lim ? P[2] : C[face <= 1 ? 2 : (hash2(px >> 1, 0, k) > .6 ? 2 : face > lim * .6 ? 0 : 1)]; }
          else if (k < T.HILL && (cls[q - N] >= T.HILL || cls[q - 2 * N] >= T.HILL)) col = [col[0] * .72, col[1] * .72, col[2] * .82];
          else if ((lf < k || rt < k || up < k) && k >= T.HILL) col = up < k ? P[2] : P[3]; else if (lf < k || rt < k || up < k || dn < k) col = P[0];
        }
        const po = (this.sig[ti] >> 7) & 7; let r = col[0], g = col[1], b = col[2]; if (po) { const m = Math.min(.55, po * .1); r = lerp(r, 118, m); g = lerp(g, 104, m); b = lerp(b, 80, m); }
        const o = (j * CP + i) * 4; d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
      }
      ctx.putImageData(im, 0, 0);
      // Caminhos e pontes
      const road = (x, y) => w.inb(x, y) && w.road[w.i(x, y)];
      for (let ty = Math.max(0, cy * CT); ty < Math.min(H, cy * CT + CT); ty++) for (let tx = Math.max(0, cx * CT); tx < Math.min(W, cx * CT + CT); tx++) {
        if (!road(tx, ty)) continue; const st = w.road[ty * W + tx] - 1, [rc, rd, rl] = ROAD[st], X = tx * TS - x0, Y = ty * TS - y0, L = road(tx - 1, ty), Rr = road(tx + 1, ty), U = road(tx, ty - 1), D = road(tx, ty + 1), wat = terr[ty * W + tx] <= T.SHALLOW, r = (x, y, ww, hh, c) => { ctx.fillStyle = c; ctx.fillRect(X + x, Y + y, ww, hh); };
        if (wat) { this.paintBridge(r, tx, ty, road); continue; }
        const a = st ? 2 : 3, s = 16 - 2 * a, body = (c, e) => { r(a + e, a + e, s - 2 * e, s - 2 * e, c); if (L) r(0, a + e, a + e, s - 2 * e, c); if (Rr) r(16 - a - e, a + e, a + e, s - 2 * e, c); if (U) r(a + e, 0, s - 2 * e, a + e, c); if (D) r(a + e, 16 - a - e, s - 2 * e, a + e, c); };
        body(rd, 0); body(rc, 1);
        if (st !== 2 && !LINED.has(st)) for (let k = 0; k < (st ? 7 : 4); k++) { const u = a + 1 + Math.floor(hash2(tx * 9 + k, ty, 2) * (s - 4)), v = a + 1 + Math.floor(hash2(tx, ty * 9 + k, 3) * (s - 3)); r(u, v, st ? 3 : 2, 1, k % 2 ? rl : rd); }
        else if (st === 2) { if ((L || Rr) && !U && !D) r(5, 7, 6, 1, rl); else if ((U || D) && !L && !Rr) r(7, 5, 1, 6, rl); } else { if (L || Rr) r(L ? 0 : 7, 7, L && Rr ? 16 : 9, 1, rl); if (U || D) r(7, U ? 0 : 7, 1, U && D ? 16 : 9, rl); }
      }
      this.paintWalls(ctx, cx, cy);
    }

    /* Ponte: um tablado que se liga aos vizinhos de verdade. Reta, curva, junção, cruzamento e ponta têm forma própria,
       e pontes lado a lado viram uma só, larga, sem corrimão no meio. */
    paintBridge(r, x, y, road) {
      const w = this.w, B = (a, b) => road(a, b) && w.terr[w.i(a, b)] <= T.SHALLOW, L = !!road(x - 1, y), R = !!road(x + 1, y), U = !!road(x, y - 1), D = !!road(x, y + 1), up = (a, b) => B(a, b) && road(a, b - 1) && road(a, b + 1), side = (a, b) => B(a, b) && road(a - 1, b) && road(a + 1, b);
      // Sentido das tábuas: atravessadas ao caminho. Vizinha paralela segue o mesmo sentido; curva e cruzamento têm um patamar no meio.
      const V = U && D, H = L && R, axis = V && H ? (up(x - 1, y) && up(x + 1, y) && !(side(x, y - 1) && side(x, y + 1)) ? 'v' : side(x, y - 1) && side(x, y + 1) && !(up(x - 1, y) && up(x + 1, y)) ? 'h' : '') : V ? (!(L || R) || (L && up(x - 1, y)) || (R && up(x + 1, y)) ? 'v' : '') : H ? (!(U || D) || (U && side(x, y - 1)) || (D && side(x, y + 1)) ? 'h' : '') : L || R ? (U || D ? '' : 'h') : 'v';
      const E = '#8a5c3c', P = '#c09060', Q = '#d4a874', K = '#5a3628', M = '#7a4e34', planks = (a, b, c, d, v) => { r(a, b, c, d, E); if (v) { for (let i = b - (b % 4); i < b + d; i += 4) { const s = Math.max(i, b), e = Math.min(i + 3, b + d); if (e > s) { r(a, s, c, e - s, P); r(a, s, c, 1, Q); } } } else for (let i = a - (a % 4); i < a + c; i += 4) { const s = Math.max(i, a), e = Math.min(i + 3, a + c); if (e > s) { r(s, b, e - s, d, P); r(s, b, 1, d, Q); } } };
      const alone = !L && !R && !U && !D, v = axis === 'v', h = axis === 'h'; r(L ? 0 : 3, 13, (R ? 16 : 13) - (L ? 0 : 3), 3, 'rgba(24,48,96,.28)'); // sombra na água
      if (L) planks(0, 3, 3, 10, v); if (R) planks(13, 3, 3, 10, v); if (U) planks(3, 0, 10, 3, !h); if (D) planks(3, 13, 10, 3, !h); planks(3, 3, 10, 10, v || alone); if (!axis) { r(3, 3, 10, 10, E); r(4, 4, 8, 8, P); r(4, 4, 8, 1, Q); r(4, 4, 1, 8, Q); r(4, 8, 8, 1, E); r(8, 4, 1, 8, E); }
      // Cantos preenchidos onde quatro pontes se encontram, e corrimão só do lado que dá para a água
      const C = [[L && U && B(x - 1, y - 1), 0, 0], [R && U && B(x + 1, y - 1), 13, 0], [L && D && B(x - 1, y + 1), 0, 13], [R && D && B(x + 1, y + 1), 13, 13]]; for (const [f, a, b] of C) if (f) planks(a, b, 3, 3, v || !h); const [nw, ne, sw, se] = C.map(c => c[0]);
      if (!U) r(3, 2, 10, 2, M); if (!D) r(3, 12, 10, 3, K); if (!L) r(2, 3, 2, 10, M); if (!R) r(12, 3, 2, 10, K);
      if (L) { if (!nw) r(0, 2, 4, 2, M); if (!sw) r(0, 12, 4, 3, K); } if (R) { if (!ne) r(12, 2, 4, 2, M); if (!se) r(12, 12, 4, 3, K); } if (U) { if (!nw) r(2, 0, 2, 4, M); if (!ne) r(12, 0, 2, 4, K); } if (D) { if (!sw) r(2, 12, 2, 4, M); if (!se) r(12, 12, 2, 4, K); }
      const post = (a, b) => { r(a, b, 3, 3, K); r(a, b, 2, 1, Q); }; if (!(axis && !alone && (v ? !L && !R : !U && !D))) { if (!nw) post(1, 1); if (!ne) post(12, 1); if (!sw) post(1, 12); if (!se) post(12, 12); } // postes nas quinas
    }
    // Muro de fronteira: estacas, pedra ou concreto, conforme a época em que cada trecho subiu
    paintWalls(ctx, cx, cy) {
      const { w } = this, x0 = cx * CP, y0 = cy * CP, on = (x, y) => w.inb(x, y) && w.wall[w.i(x, y)]; for (let ty = Math.max(0, cy * CT); ty < Math.min(w.H, cy * CT + CT); ty++) for (let tx = Math.max(0, cx * CT); tx < Math.min(w.W, cx * CT + CT); tx++) {
        const s = on(tx, ty); if (!s) continue; const X = tx * TS - x0, Y = ty * TS - y0, r = (x, y, a, b, c) => { ctx.fillStyle = c; ctx.fillRect(X + x, Y + y, a, b); }, L = on(tx - 1, ty), R = on(tx + 1, ty), U = on(tx, ty - 1), D = on(tx, ty + 1), C = s === 1 ? ['#c89058', '#9c6840', '#6c4430'] : s === 2 ? ['#d0ccd8', '#a09cac', '#6c6478'] : ['#dcdcd4', '#acacA4', '#74746c'], x1 = L ? 0 : 3, x2 = R ? 16 : 13;
        r(1, 13, 15, 2, 'rgba(40,24,56,.25)'); if (U) { r(4, 0, 8, 8, C[1]); r(4, 0, 2, 8, C[0]); r(10, 0, 2, 8, C[2]); } if (D) { r(4, 8, 8, 8, C[1]); r(4, 8, 2, 8, C[0]); r(10, 8, 2, 8, C[2]); }
        if (L || R || !(U || D)) { r(x1, 2, x2 - x1, 12, C[1]); r(x1, 2, x2 - x1, 3, C[0]); r(x1, 12, x2 - x1, 2, C[2]); if (s === 1) for (let k = x1; k < x2; k += 4) { r(k, 0, 3, 13, C[1]); r(k, 0, 1, 12, C[0]); r(k + 3, 2, 1, 11, C[2]); } else if (s === 2) { for (let k = x1; k < x2; k += 5) r(k, 0, 3, 3, C[0]); r(x1 + 2, 7, 4, 1, C[2]); r(x1 + 8, 10, 3, 1, C[2]); } else { r(x1, 0, x2 - x1, 1, '#54505c'); for (let k = x1; k < x2; k += 4) r(k, 0, 1, 2, '#54505c'); r(x1 + 5, 5, 1, 8, C[2]); } }
      }
    }

    /* ---------- vida no mapa ---------- */
    spawnAnimals() { this.animals = []; this.packs = new Map(); this.nextPack = 0; }
    // Os bichos na tela são as manadas do mundo: quanto mais cheia, mais animais. Só existem perto da câmera.
    syncHerds() {
      const { w, cam } = this, vx = this.cv.width / cam.z / 2 + 140, vy = this.cv.height / cam.z / 2 + 140, on = new Set(); if (!this.orbit && cam.z >= 1) for (const h of w.herds || []) {
        const X = h.x * TS + 8, Y = h.y * TS + 8; if (Math.abs(this.near(X) - cam.x) > vx || Math.abs(Y - cam.y) > vy) continue; on.add(h); const F = SS.FAUNA[h.k], want = 1 + Math.round(h.n / F.cap * (h.k === 'mamute' ? 4 : 6)); let l = this.packs.get(h); if (!l) this.packs.set(h, l = []); while (l.length > want) l.pop();
        for (let t = 0; l.length < want && t < 12; t++) { const x = X + (Math.random() - .5) * 90, y = Y + (Math.random() - .5) * 70; if (this.wildAt(x, y)) l.push({ kind: KIND[h.k] || h.k, h, x, y, tx: x, ty: y, wait: Math.random() * 5, dir: Math.random() < .5 ? 1 : -1 }); }
      }
      for (const h of this.packs.keys()) if (!on.has(h)) this.packs.delete(h); this.animals = [...this.packs.values()].flat();
    }
    wildAt(x, y) { const w = this.w, X = Math.floor(x / TS), Y = Math.floor(y / TS); return w.inb(X, Y) && w.wildOk(w.i(X, Y)); }
    updateAnimals(dt, still) {
      if ((this.nextPack -= dt) <= 0) { this.nextPack = .6; this.syncHerds(); }
      if (!still) for (const a of this.animals) {
        if (a.wait > 0) { a.wait -= dt; if (a.wait <= 0) { a.tx = this.near(a.h.x * TS + 8) + (Math.random() - .5) * 84; a.ty = a.h.y * TS + 8 + (Math.random() - .5) * 64; a.x = this.near(a.x); } continue; }
        const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy); if (d < 2) { a.wait = 1 + Math.random() * 6; continue; } const v = (d > 90 ? 34 : a.kind === 'mamute' ? 9 : 14) * dt, nx = a.x + dx / d * v, ny = a.y + dy / d * v; a.dir = dx > 0 ? -1 : 1;
        if (!this.wildAt(nx, ny)) { if (this.wildAt(a.x, a.y)) { a.wait = .5; continue; } } a.x = nx; a.y = ny;
      }
    }
    /* ---------- comércio e campanhas ---------- */
    // Caravanas, caminhões e navios nas rotas que têm negócio de verdade
    drawTrade(add, img, shadow) {
      const pl = this.sim?.planet, w = this.w, t = this.t; if (!pl) return; for (const key in pl.rel) {
        const r = pl.rel[key]; if (!(r.tr > 2) || r.emb > 0 || (r.st !== 'comercio' && r.st !== 'alianca')) continue; const [x, y] = key.split('-').map(Number), a = pl.byTag(x), b = pl.byTag(y); if (!a || !b) continue;
        const R = this.cv.width / this.cam.z / 2 / TS + 30, ax = this.near(a.S.cx * TS) / TS, bx = this.near(b.S.cx * TS) / TS, px = clamp(this.cam.x / TS, Math.min(ax, bx) - R, Math.max(ax, bx) + R), cy = this.cam.y / TS; if (px !== this.cam.x / TS || cy < Math.min(a.S.cy, b.S.cy) - R || cy > Math.max(a.S.cy, b.S.cy) + R) continue;
        if (!pl.routes?.has(key.replace('-', '>'))) { if (t - (this.lastRoute || 0) < 1.2) continue; this.lastRoute = t; } const p = pl.route({ a: x, t: y }); if (!p || p.length < 6) continue; const n = p.length - 1, N = clamp(Math.round(r.tr / 14), 1, 3);
        for (let k = 0; k < N; k++) { const era = Math.max(a.S.era, b.S.era), q = (t * (era > 6 ? 2.6 : 1.3) + k * n * 2 / N + x * 17) % (n * 2), fw = q < n, u = fw ? q : n * 2 - q, i = Math.min(n - 1, Math.floor(u)), f = u - i, X0 = p[i] % w.W * TS + 8; let X1 = p[i + 1] % w.W * TS + 8; if (w.wrap && Math.abs(X1 - X0) > w.W * TS / 2) X1 += X1 < X0 ? w.W * TS : -w.W * TS; const Y0 = (p[i] / w.W | 0) * TS + 8, Y1 = (p[i + 1] / w.W | 0) * TS + 8, X = X0 + (X1 - X0) * f, Y = Y0 + (Y1 - Y0) * f + 3, right = (X1 - X0) * (fw ? 1 : -1) > 0, c = (fw ? a : b).S.color;
          if (w.terr[p[i]] === T.DEEP) add(X, Y, () => img(this.flipIf(Sprites.boat(era < 3 ? 0 : era < 6 ? 3 : 6, c), !right), X - 14, Y - 22 + Math.sin(t * 3 + k))); else add(X, Y, () => { img(shadow, X - 10, Y - 4); img(this.flipIf(Sprites.cart(era, c), !right), X - 14, Y - 17); }); }
      }
    }
    // Cerco: duas linhas se enfrentam à beira da cidade
    drawFight(c, s, d, add, img, shadow) {
      if (!d) return; const t = this.t, dx = Math.sign(s.S.cx - d.S.cx) || 1, A = Math.atan2(s.S.cy - d.S.cy, s.S.cx - d.S.cx), R = (6 + Math.sqrt(d.S.blds.length) * .8) * TS, cx = d.S.cx * TS + 16 + Math.cos(A) * R, cy = d.S.cy * TS + 16 + Math.sin(A) * R, n = clamp(Math.round(4 + c.men * .7), 5, 12), u = SS.UNITS[c.k] || SS.UNITS.clava;
      const line = (z, k, era, tag, path, col) => { for (let i = 0; i < n; i++) { const off = (i - n / 2) * 11, push = Math.sin(t * 3 + i * 1.7) * 5 + k * (15 + (i % 2) * 11), X = cx + Math.cos(A) * push - Math.sin(A) * off, Y = cy + Math.sin(A) * push + Math.cos(A) * off; if (this.w.isWater(this.w.i(clamp(Math.floor(X / TS), 0, this.w.W - 1), clamp(Math.floor(Y / TS), 0, this.w.H - 1)))) continue; if (k > 0 && i % 4 === 2 && u.cls !== 'inf' && u.cls !== 'ran' && u.cls !== 'nav') { add(X, Y, () => img(this.flipIf(Sprites.engine(u.cls, c.era, col), dx < 0), X - 14, Y - 18 - (u.cls === 'air' ? 24 : 0))); continue; } add(X, Y, () => { img(shadow, X - 10, Y - 4); img(this.flipIf(Sprites.person({ sk: (tag + i * 3) % 6, hr: (i * 5 + tag) % 6, s: i % 3 ? 0 : 1, job: 'soldier', era, age: 'a', dir: 2, f: (t * 8 + i | 0) % 4, path }), k > 0 ? dx < 0 : dx > 0), X - 7, Y - 15); if (i === 0) { const b = this.b, bx = Math.round(this.near(X)) - this.ox, by = Math.round(Y) - 32 - this.oy; b.fillStyle = SS_INK; b.fillRect(bx - 1, by - 1, 3, 20); b.fillRect(bx + 1, by - 1, 11, 9); b.fillStyle = col; b.fillRect(bx + 1, by, 9, 7); } }); } };
      line(s, 1, c.era, c.a, s.S.path, s.S.color); line(d, -1, d.S.era, c.t, d.S.path, d.S.color); if (Math.random() < .35) { const X = cx + (Math.random() - .5) * 110, Y = cy + (Math.random() - .5) * 90; this.part(X, Y, { vy: -14, vx: 5, l: 2.2, c: '#6c6068', s: 4, type: 'smoke' }); if (c.era > 4 && Math.random() < .5) this.burst(X, Y, 8, ['#fff0a0', '#f8a040', '#d04828'], 46); else this.part(X, Y - 8, { vy: -20, vx: (Math.random() - .5) * 40, g: 70, l: .5, c: '#fff8c0', s: 2 }); }
    }
    /* ---------- campanhas militares ---------- */
    // Posição da coluna ao longo da rota. back = distância, em tiles, atrás de quem vai na frente.
    campAt(c, back) { const pl = this.sim.planet, p = pl.route(c); if (!p || p.length < 2) return null; let k = clamp((pl.host.S.week + (this.weekFrac || 0) - c.w) / c.d, 0, 1); if (c.back) k = 1 - k; const n = p.length - 1, q = clamp(k * n + (c.back ? back : -back), 0, n), i = Math.min(n - 1, Math.floor(q)), f = q - i, w = this.w, ax = p[i] % w.W * TS + 8; let bx = p[i + 1] % w.W * TS + 8; if (w.wrap && Math.abs(bx - ax) > w.W * TS / 2) bx += bx < ax ? w.W * TS : -w.W * TS; const ay = (p[i] / w.W | 0) * TS + 8, by = (p[i + 1] / w.W | 0) * TS + 8; return { x: ax + (bx - ax) * f, y: ay + (by - ay) * f, dx: (bx - ax) * (c.back ? -1 : 1), dy: (by - ay) * (c.back ? -1 : 1), t: p[i] }; }
    drawCamps(add, img, shadow) {
      const pl = this.sim?.planet, w = this.w, t = this.t; if (!pl) return; for (const c of pl.camps) {
        const s = pl.byTag(c.a), hd = s && this.campAt(c, 0); if (!hd) continue; if (Math.abs(this.near(hd.x) - this.cam.x) > this.cv.width / this.cam.z / 2 + 220 || Math.abs(hd.y - this.cam.y) > this.cv.height / this.cam.z / 2 + 220) continue;
        if (c.fight) { this.drawFight(c, s, pl.byTag(c.t), add, img, shadow); continue; } const u = SS.UNITS[c.k] || SS.UNITS.clava, gc = s.S.color, n = clamp(Math.round(2 + c.men * .9), 3, 12); let boat = -9;
        for (let i = 0; i < n; i++) { const back = Math.floor(i / 2) * .8 + (i ? .9 : 0), p = this.campAt(c, back); if (!p) continue; const side = p.dx ? [0, i % 2 ? 4 : -3] : [i % 2 ? 5 : -5, 0], X = p.x + side[0], Y = p.y + side[1], flip = p.dx > 0;
          if (w.terr[p.t] === T.DEEP) { if (back - boat < 2.2) continue; boat = back; add(p.x, p.y, () => img(this.flipIf(Sprites.boat(c.era < 3 ? 0 : c.era < 6 ? 3 : 6, gc), !flip), p.x - 14, p.y - 22 + Math.sin(t * 3 + i))); continue; }
          if (i && i % 4 === 0 && (u.cls === 'cav' || u.cls === 'sie' || u.cls === 'air')) { const up = u.cls === 'air' ? 26 : 0; add(X, Y, () => { img(shadow, X - 10, Y - 4); img(this.flipIf(Sprites.engine(u.cls, c.era, gc), flip), X - 14, Y - 18 - up + (up ? Math.sin(t * 2 + i) * 2 : 0)); }); continue; }
          add(X, Y, () => { img(shadow, X - 10, Y - 4); img(this.flipIf(Sprites.person({ sk: (c.a + i * 3) % 6, hr: (i * 5 + c.a) % 6, s: i % 3 === 0 ? 1 : 0, job: 'soldier', era: c.era, age: 'a', dir: p.dx ? 2 : p.dy > 0 ? 0 : 1, f: (t * 7 + i | 0) % 4, path: s.S.path }), p.dx > 0), X - 7, Y - 15); if (!i) { const b = this.b, bx = Math.round(this.near(X)) + 7 - this.ox, by = Math.round(Y) - 32 - this.oy, wv = Math.sin(t * 5) > 0 ? 1 : 0; b.fillStyle = SS_INK; b.fillRect(bx - 1, by - 1, 3, 30); b.fillRect(bx + 1, by - 1, 12, 10); b.fillStyle = '#d8b080'; b.fillRect(bx, by, 1, 28); b.fillStyle = gc; b.fillRect(bx + 1, by, 10, 7 + wv); b.fillStyle = '#fff8e0'; b.fillRect(bx + 4, by + 2, 4, 3); } }); }
      }
    }
    goal(p, a) {
      const { sim, w } = this, S = sim.S, rnd = Math.random, door = b => ({ x: b.x + (rnd() < .5 ? 0 : 1), y: b.y + BLD[b.t].size, inside: b.id, wait: 2 + rnd() * 5 }), night = this.hour < 5.5 || this.hour > 21, home = sim.byId.get(p.h);
      if (night && (p.id % 11 || p.j === 'child')) return home && home.hp > 0 ? { ...door(home), wait: 4 + rnd() * 6 } : { x: S.cx + Math.floor(rnd() * 5) - 1, y: S.cy + 2 + Math.floor(rnd() * 2), wait: 5 };
      a.turn = (a.turn || 0) + 1; if (a.turn % 3 === 0 && home && home.hp > 0) return door(home);
      const job = p.w && sim.byId.get(p.w), tile = (i, wt, act) => ({ x: i % w.W, y: i / w.W | 0, wait: wt, act });
      if (p.j === 'farmer' && job) return { x: job.x + (rnd() * 2 | 0), y: job.y + (rnd() * 2 | 0), wait: 4 + rnd() * 5, act: 'farm' };
      const l = sim.sites[p.j]; if (l && l.length && (a.turn % 2 || !job)) { const i = l[Math.floor(rnd() * Math.min(l.length, 10))]; return tile(i, 4 + rnd() * 4, p.j); }
      if (p.j === 'builder') { const b = S.blds.filter(b => !b.gone && (b.p < 1 || b.hp < 100)); if (b.length) { const q = b[p.id % b.length]; return { x: q.x + (rnd() * 2 | 0), y: q.y + BLD[q.t].size, wait: 5 + rnd() * 4, act: 'build' }; } }
      if (job) return door(job);
      const soc = S.blds.filter(b => ['center', 'park', 'temple', 'market', 'monument'].includes(b.t) && b.p >= 1 && b.hp > 0), q = soc[Math.floor(rnd() * soc.length)] || S.blds[0]; return { x: q.x - 1 + Math.floor(rnd() * 4), y: q.y + BLD[q.t].size + (rnd() < .4 ? 1 : 0), wait: 2 + rnd() * 5, act: rnd() < .5 ? 'chat' : 0 };
    }
    updateActors(dt, speed, seen) {
      const { sim, w } = this, S = sim.S, LX = w.W * TS, v = 24 * Math.min(2.4, Math.max(1, Math.sqrt(speed || 1))) * dt; let plans = 10;
      // Só uma amostra anda na tela. Cada boneco representa muita gente, e ninguém precisa ver todos.
      const step = Math.max(1, Math.ceil(S.people.length / this.crowd)), sel = this.sel?.type === 'p' ? this.sel.id : 0;
      for (const p of S.people) {
        if (p.id % step && p.id !== sel && !(S.figures.length && S.figures.some(f => f.pid === p.id))) continue;
        seen.add(p.id); let a = this.actors.get(p.id);
        if (!a) { const h = sim.byId.get(p.h), b = h || sim.byId.get(S.center); a = { x: (b.x + .5) * TS + 8, y: (b.y + 2) * TS + 6, path: null, wait: Math.random() * 4, inside: h ? h.id : 0, dir: 0, ox: (p.id * 7 % 13) - 6, oy: (p.id * 5 % 11) - 4 }; this.actors.set(p.id, a); }
        a.p = p; a.sm = sim; if (!speed) continue; if (w.wrap && !a.path && (a.x < 0 || a.x >= LX)) a.x = ((a.x % LX) + LX) % LX;
        if (a.path) {
          a.car = S.era >= 7 && p.id % 4 === 0 && p.a > 216 && w.road[w.i(w.wrap ? a.x >> 4 : clamp(a.x >> 4, 0, w.W - 1), clamp(a.y >> 4, 0, w.H - 1))];
          const gt = w.i(w.wrap ? a.x >> 4 : clamp(a.x >> 4, 0, w.W - 1), clamp(a.y >> 4, 0, w.H - 1)); let m = v * (w.road[gt] ? 1.15 : w.terr[gt] === T.SHALLOW ? .55 : w.terr[gt] === T.DEEP ? 1.5 : 1) * (a.car ? 2.1 : p.a < 168 ? 1.15 : p.a > 720 ? .7 : 1);
          while (m > 0 && a.path) { const i = a.path[a.k], tx = (i % w.W) * TS + 8 + a.ox, ty = (i / w.W | 0) * TS + 8 + a.oy, L = w.W * TS; if (w.wrap && Math.abs(tx - a.x) > L / 2) a.x += tx > a.x ? L : -L; const dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy); if (Math.abs(dx) > Math.abs(dy)) { a.dir = 2; a.flip = dx > 0; } else if (d > .1) a.dir = dy > 0 ? 0 : 1; if (d <= m) { a.x = tx; a.y = ty; m -= d; if (++a.k >= a.path.length) { a.path = null; a.wait = a.g.wait; a.inside = a.g.inside || 0; a.act = a.g.act; if (a.act) a.dir = a.act === 'chat' ? 2 : a.dir; } } else { a.x += dx / d * m; a.y += dy / d * m; m = 0; } }
        } else if ((a.wait -= dt * Math.min(3, speed)) <= 0 && plans > 0) {
          plans--; const g = this.goal(p, a); g.x = clamp(g.x, 0, w.W - 1); g.y = clamp(g.y, 0, w.H - 1); a.path = w.path(clamp(a.x >> 4, 0, w.W - 1), clamp(a.y >> 4, 0, w.H - 1), g.x, g.y, { cap: 900 }); a.k = 0; a.g = g; a.act = 0; if (a.path) a.inside = 0; else a.wait = 1.5;
        }
      }
    }
    cleanActors(seen, views) {
      for (const id of this.actors.keys()) if (!seen.has(id)) { const a = this.actors.get(id); if (views.includes(a.sm) && !a.inside && a.sm.S.month) this.part(a.x, a.y - 10, { vy: -12, l: 2, c: '#ffffff', s: 2, type: 'soul' }); this.actors.delete(id); }
    }
    // Água por onde um barco passa: rasa ou funda ao alcance, sem ponte por cima. A frota não vira a proa contra a margem.
    sails(x, y) { const w = this.w; if (!w.inb(x, y)) return false; const i = w.i(x, y); return !w.road[i] && !w.bld[i] && (w.terr[i] === T.SHALLOW || (w.terr[i] === T.DEEP && !!w.sail && !!w.sail[i])); }
    // Cada barco anda de tile em tile, sempre por água ligada. Em rio estreito segue o leito; em mar aberto, passeia perto do cais.
    updateBoats(dt) {
      const { w, sim } = this, S = sim.S, fleet = S.boats, L = w.W * TS, mod = x => w.wrap ? ((x % w.W) + w.W) % w.W : x, room = (x, y) => { let n = 0; for (const [a, b] of D4) if (this.sails(x + a, y + b)) n++; return n; };
      if (this.boats.length < Math.min(10, fleet.length)) { const docks = S.blds.filter(b => b.t === 'dock' && b.p >= 1 && b.hp > 0), o = []; for (const b of docks.length ? docks : [{ x: S.cx, y: S.cy, far: 1 }]) { const R = b.far ? 16 : 5; for (let y = -R; y <= R + 1; y++) for (let x = -R; x <= R + 1; x++) if (this.sails(b.x + x, b.y + y) && room(b.x + x, b.y + y)) o.push([b.x + x, b.y + y]); } while (o.length && this.boats.length < Math.min(10, fleet.length)) { const c = o.splice(Math.floor(Math.random() * o.length), 1)[0]; this.boats.push({ tx: c[0], ty: c[1], x: c[0] * TS + 8, y: c[1] * TS + 8, hx: c[0], hy: c[1], dx: 0, dy: 0, right: Math.random() < .5, wait: Math.random() * 3 }); } }
      while (this.boats.length > Math.min(10, fleet.length)) this.boats.pop(); const bad = this.boats.filter(b => b.tx == null || !this.sails(b.tx, b.ty)); if (bad.length) { this.boats = sim.vb = this.boats.filter(b => !bad.includes(b)); }
      this.boats.forEach((b, i) => b.k = fleet[i].k);
      for (const b of this.boats) {
        const gx = b.tx * TS + 8, gy = b.ty * TS + 8, ex = gx - b.x, ey = gy - b.y, d = Math.hypot(ex, ey), step = [9, 11, 13, 16][b.k || 0] * dt; if (d > step) { b.x += ex / d * step; b.y += ey / d * step; if (Math.abs(ex) > 1) b.right = ex > 0; continue; } b.x = gx; b.y = gy; if (b.wait > 0) { b.wait -= dt; continue; }
        // Próximo tile: de preferência em frente, nunca de ré se houver outra saída, e puxado de volta quando longe de casa
        let best = null, bv = -9; const away = Math.hypot(b.tx - b.hx, b.ty - b.hy); for (const [a, c] of D4) { const x = b.tx + a, y = b.ty + c; if (!this.sails(x, y)) continue; const back = a === -b.dx && c === -b.dy && (b.dx || b.dy), home = away > 13 ? away - Math.hypot(x - b.hx, y - b.hy) : 0, busy = this.boats.some(q => q !== b && mod(q.tx) === mod(x) && q.ty === y); const q = (a === b.dx && c === b.dy ? 1.1 : 0) - (back ? 3 : 0) + home * 2.4 + Math.random() * 1.3 + room(x, y) * .12 - (busy ? 2.2 : 0); if (q > bv) { bv = q; best = [a, c, busy]; } }
        if (!best || (best[2] && Math.random() < .7)) { b.wait = 1 + Math.random() * 2; b.dx = b.dy = 0; continue; } b.dx = best[0]; b.dy = best[1]; b.tx += b.dx; b.ty += b.dy; if (Math.random() < .05) b.wait = 1 + Math.random() * 3; if (w.wrap) { if (b.tx < 0) { b.tx += w.W; b.hx += w.W; b.x += L; } else if (b.tx >= w.W) { b.tx -= w.W; b.hx -= w.W; b.x -= L; } } // pausa de pesca
      }
    }
    // Em leito estreito, um barco grande ficaria em cima da margem: ali se vê uma canoa
    hull(b) { const n = (this.sails(b.tx - 1, b.ty) ? 1 : 0) + (this.sails(b.tx + 1, b.ty) ? 1 : 0), m = (this.sails(b.tx, b.ty - 1) ? 1 : 0) + (this.sails(b.tx, b.ty + 1) ? 1 : 0); return n === 2 || (n && m) ? [0, 3, 3, 6][b.k || 0] : 0; }
    part(x, y, o) { if (this.parts.length < 700) this.parts.push({ x, y, vx: 0, vy: 0, l: 1, t: 0, c: '#fff', s: 1, ...o }); }
    burst(x, y, n, cs, sp = 40, o = {}) { for (let k = 0; k < n; k++) { const a = Math.random() * 6.28, v = Math.random() * sp; this.part(x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v * .7 - sp * .3, l: .6 + Math.random(), c: cs[k % cs.length], s: 1 + (Math.random() * 3 | 0), g: 60, ...o }); } }

    event(type, d) {
      if (type === 'quiet') { const r = this.shake, red = this.reduced; this.reduced = true; this.event('fx', d); this.reduced = red; this.shake = r; return; }
      if (type === 'fx') {
        const X = d.x * TS + 8, Y = d.y * TS + 8, fast = this.spd > 6, q = s => { if (!this.reduced && !fast) this.shake = Math.max(this.shake, s); }, add = (t, l, o) => this.fx.push({ type: t, t: 0, l: t === 'flood' && fast ? l * .5 : l, x: X, y: Y, r: d.r, ...o });
        if (d.id === 'ovni') { add('ufo', 9); return; }
        if (d.id === 'luzes') { const l = this.sim.S.blds.filter(q => q.t === 'house' && !q.gone); add('beams', 9, { l0: l.sort(() => Math.random() - .5).slice(0, 16).map(q => [q.x * TS + 16, q.y * TS + 24]) }); return; } if (d.id === 'estrelas') { add('shower', 12); return; } if (d.id === 'circulos') { add('crop', 30); return; } if (d.id === 'dragao') { add('dragon', 11); return; }
        if (d.good) { this.burst(X, Y, 40, ['#ffe890', '#fff', '#a0f0a0'], 60, { g: -20 }); if (d.id === 'chuva') this.rain = 9; return; }
        switch (d.id) {
          case 'terremoto': q(2.6); for (let k = 0; k < 60; k++) this.part(X + (Math.random() - .5) * 360, Y + (Math.random() - .5) * 300, { vy: -14, l: 1 + Math.random() * 1.5, c: '#c8a888', s: 3, type: 'smoke' }); break;
          case 'deslizamento': q(1.2); this.burst(X, Y, 70, ['#8a6448', '#a88060', '#6c4c3c'], 70); break;
          case 'atentado': q(1.4); add('flash', .5); this.burst(X, Y, 80, ['#f8d060', '#f08030', '#5c5464'], 110); for (let k = 0; k < 20; k++) this.part(X + (Math.random() - .5) * 30, Y, { vy: -20, l: 3, c: '#4c4450', s: 5, type: 'smoke' }); break;
          case 'invasao': add('ufo', 7); q(1.5); for (let k = 0; k < 14; k++) this.burst(X + (Math.random() - .5) * 300, Y + (Math.random() - .5) * 240, 8, ['#90fff0', '#f8d060', '#fff'], 70); break;
          case 'motim': for (let k = 0; k < 16; k++) { const px = X + (Math.random() - .5) * 260, py = Y + (Math.random() - .5) * 200; this.part(px, py, { vy: -8, l: 3, type: 'mark', c: '#f08838' }); for (let j = 0; j < 4; j++) this.part(px, py, { vy: -16, vx: 5, l: 2 + j, c: '#4c4450', s: 4, type: 'smoke' }); } break;
          case 'astro': add('giant', 2.6); break; case 'meteoro': add('meteor', .9); break; case 'vulcao': q(2.5); add('volcano', 9); break; case 'tempestade': add('tornado', 6); break;
          case 'enchente': case 'tsunami': case 'mar': add('flood', 7, { sea: d.id !== 'enchente' }); if (d.id === 'tsunami') q(1); this.rain = d.id === 'enchente' ? 9 : this.rain; break;
          case 'bomba': q(3); if (!this.fx.some(f => f.type === 'flash')) add('flash', 2); for (let k = 0; k < 90; k++) { const a = Math.random() * 6.28, r = k < 45 ? 20 + Math.random() * 46 : Math.random() * 12; this.part(X + Math.cos(a) * r, Y - (k < 45 ? 110 : Math.random() * 100) + Math.sin(a) * r * .4, { vy: -7, l: 5 + Math.random() * 3, c: ['#f8d070', '#f09040', '#a05848', '#6c5c64'][k % 4], s: 7, type: 'smoke' }); } this.burst(X, Y, 120, ['#fff8d0', '#f8c050', '#e06030'], 170); break;
          case 'nuclear': q(2); add('flash', 1.2); this.burst(X, Y, 90, ['#b8f060', '#f0f0a0', '#808080'], 80); break;
          case 'batalha': for (let k = 0; k < 10; k++) { const px = X + (Math.random() - .5) * 150, py = Y + 60 + (Math.random() - .5) * 80; this.part(px, py, { vy: -8, l: 2.5, type: 'mark', c: d.win ? '#78d060' : '#f0a838' }); this.part(px, py, { vy: -14, vx: 4, l: 2, c: '#a89c98', s: 3, type: 'smoke' }); } break;
          case 'ataque': q(1); for (let k = 0; k < 26; k++) { const px = X + (Math.random() - .5) * 220, py = Y + (Math.random() - .5) * 180; this.burst(px, py, 5, ['#f8d060', '#f08030', '#5c4450'], 50); for (let j = 0; j < 3; j++) this.part(px, py, { vy: -15, vx: 5, l: 3 + j, c: '#4c4450', s: 5, type: 'smoke' }); } /* segue com as marcas */ case 'saque': for (let k = 0; k < 12; k++) this.part(X + (Math.random() - .5) * 240, Y + (Math.random() - .5) * 200, { vy: -8, l: 2.5, type: 'mark', c: d.win ? '#78d060' : '#e84838' }); break;
          case 'deserto': this.burst(X, Y, 60, ['#e8cc94', '#d0b07c'], 60); break; case 'praga': for (let k = 0; k < 50; k++) this.part(X + (Math.random() - .5) * 260, Y + (Math.random() - .5) * 200, { vx: 30 + Math.random() * 40, vy: Math.random() * 20 - 10, l: 3, c: '#5c6c30', s: 2 }); break;
        }
      } else if (type === 'built') { const s = BLD[d.b.t].size; this.burst((d.b.x + s / 2) * TS, (d.b.y + s) * TS - 8, 12, ['#fff4c0', '#f8d870'], 30); }
      else if (type === 'era' || type === 'ascend') { const S = this.sim.S; this.burst(S.cx * TS + 16, S.cy * TS, 120, ['#f8d860', '#f07890', '#78d8f0', '#a0f090', '#fff'], 130); }
      else if (type === 'launch' && d.b) { this.fx.push({ type: 'liftoff', t: 0, l: 14, x: (d.b.x + 1.5) * TS, y: (d.b.y + 3) * TS }); if (!this.reduced) this.shake = 4; this.focus(d.b.x + 1, d.b.y); }
      else if (type === 'born' && Math.random() < .5) { const h = this.sim.byId.get(d.p.h); if (h) this.part(h.x * TS + 16, h.y * TS, { vy: -10, l: 1.8, type: 'heart' }); }
    }

    /* ---------- quadro ---------- */
    frame(dt, speed, ui) {
      this.t0 = performance.now();
      const { w, cam, sim } = this; if (!w) return; dt = Math.min(.1, dt); this.t += dt; const S = sim?.S, t = this.t;
      if (this.goto) { const k = 1 - Math.pow(.003, dt), gx = this.near(this.goto.x); cam.x += (gx - cam.x) * k; cam.y += (this.goto.y - cam.y) * k; if (Math.hypot(gx - cam.x, this.goto.y - cam.y) < 1.5) this.goto = null; this.clampCam(); }
      this.spd = speed; if (speed) this.hour = (this.hour + dt * .16) % 24; if (w.allDirty || w.dirty.size) this.farStale = true; this.flushDirty(); this.budget = 3;
      let views = []; if (sim) { const seen = new Set(), rx = this.cv.width / cam.z / 2 + 52 * TS, ry = this.cv.height / cam.z / 2 + 52 * TS, far = this.orbit || cam.z < 1; views = far ? [] : this.sims.filter(s => Math.abs(this.near(s.S.cx * TS) - cam.x) < rx && Math.abs(s.S.cy * TS - cam.y) < ry); this.crowd = Math.max(26, Math.round((cam.z >= 3 ? 110 : cam.z >= 2 ? 150 : 170) / Math.max(1, views.length))); for (const s of views) this.as(s, () => { this.boats = s.vb ||= []; this.updateActors(dt, speed, seen); if (speed) this.updateBoats(dt); }); if (!far) this.cleanActors(seen, views); } this.updateAnimals(dt, sim && !speed);
      if (this.orbit) { for (const f of this.fx) f.t += dt; this.fx = this.fx.filter(f => f.t < f.l); this.parts = []; return this.frameOrbit(dt, speed || !sim); }
      this.localHour(); if (cam.z < .5) return this.frameFar(ui);
      const z = cam.z, pre = z <= 1, mini = z < 1, vw = Math.ceil(this.cv.width / z) + 2, vh = Math.ceil(this.cv.height / z) + 2, b = this.b; if (this.buf.width !== vw || this.buf.height !== vh) { this.buf.width = this.nc.width = vw; this.buf.height = this.nc.height = vh; }
      let cxp = cam.x - (this.cv.width / 2 + this.shiftX) / z, cyp = cam.y - (this.cv.height / 2 + this.shiftY) / z; if (this.shake > 0) { this.shake -= dt; cxp += (Math.random() - .5) * 5 * Math.min(1, this.shake); cyp += (Math.random() - .5) * 5 * Math.min(1, this.shake); }
      const ox = Math.floor(cxp), oy = Math.floor(cyp); this.ox = ox; this.oy = oy; b.fillStyle = w.form === 'regional' ? '#24508c' : '#0e0a26'; b.fillRect(0, 0, vw, vh);
      // Em velocidades altas as estações piscariam, então o cenário fica no verão.
      // Em velocidades altas, de perto, as estações seguem um ritmo próprio e mais lento; de longe, ficam no verão.
      const want = !sim || (pre && speed > 6) ? SUMMER : S.eff.winter && speed <= 6 ? 7 : speed > 6 ? Math.floor(t / 4.5) % 8 : pre ? sim.phase | 1 : sim.phase, sea = this.seaNow = pre ? want : this.seaReady(want, ox, oy, vw, vh), gov = S ? S.gov : 'bando', img = (c, x, y) => b.drawImage(c, Math.round(this.near(x)) - ox, Math.round(y) - oy);
      // Planeta esférico: mostra uma volta inteira, centrada na câmera
      const L = w.W * TS, wl = w.wrap ? Math.round(cam.x - L / 2) : -1e9, wr = w.wrap ? wl + L : 1e9; if (w.wrap) { b.save(); b.beginPath(); b.rect(wl - ox, 0, L, vh); b.clip(); }
      for (let cy = Math.max(-8, Math.floor(oy / CP)); cy <= Math.min(20, (oy + vh) / CP | 0); cy++) for (let cx = Math.max(-8, Math.floor(Math.max(ox, wl) / CP)); cx <= Math.min(40, Math.floor(Math.min(ox + vw, wr) / CP)); cx++) { const map = cy >= 0 && cy * CT < w.H && (w.wrap || (cx >= 0 && cx * CT < w.W)), c = (pre && map && this.scene(cx, cy, sea)) || (pre && map && performance.now() - this.t0 > 11 ? null : this.chunk(cx, cy, sea)); if (c) b.drawImage(c, cx * CP - ox, cy * CP - oy); else if (map) { this.farTexture(); b.drawImage(this.farCv, this.ccx(cx) * CT * 4, cy * CT * 4, CT * 4, CT * 4, cx * CP - ox, cy * CP - oy, CP, CP); } }
      // Além da borda: o mundo continua na penumbra
      if (w.wrap) b.restore();
      if (w.form !== 'plana') { const X0 = w.wrap ? wl - ox : -ox, Y0 = -oy, X1 = w.wrap ? wr - ox : w.W * TS - ox, Y1 = w.H * TS - oy; b.fillStyle = 'rgba(30,24,70,.5)'; if (Y0 > 0) b.fillRect(0, 0, vw, Y0); if (Y1 < vh) b.fillRect(0, Y1, vw, vh - Y1); const a = Math.max(0, Y0), h = Math.min(vh, Y1) - a; if (X0 > 0) b.fillRect(0, a, X0, h); if (X1 < vw) b.fillRect(X1, a, vw - X1, h); }
      const tx0 = Math.max(w.wrap ? Math.ceil(wl / TS) : 0, (ox >> 4) - 1), tx1 = Math.min(w.wrap ? Math.ceil(wl / TS) + w.W - 1 : w.W - 1, (ox + vw >> 4) + 1), wx = x => w.wrap ? ((x % w.W) + w.W) % w.W : x, ty0 = Math.max(0, (oy >> 4) - 1), ty1 = Math.min(w.H - 1, (oy + vh >> 4) + 5);
      // Brilhos na água
      b.fillStyle = 'rgba(220,246,255,.75)'; if (!mini) for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) { const i = y * w.W + wx(x); if (w.terr[i] > T.SHALLOW) continue; const h = hash2(x, y, 9), ph = (t * .35 + h * 7) % 3; if (h < .34 && ph < 1) { const l = ph < .5 ? ph * 10 : (1 - ph) * 10; b.fillRect(x * TS + (h * 40 | 0) - l / 2 - ox | 0, y * TS + 5 + (h * 20 | 0) - oy, l | 0, 1); } }
      this.drawPolit(b, ox, oy, 1); this.drawFloods(b, ox, oy, pre);
      for (const sm of views) for (const bt of sm.vb || []) this.as(sm, () => img(this.flipIf(Sprites.boat(this.hull(bt), GOVS[sm.S.gov].color), !bt.right), bt.x - 14, bt.y - 24 + Math.sin(t * 2 + bt.hx)));
      // Camada do chão: plantações e jardins
      const rows = new Map(), put = (y, f) => { let a = rows.get(y); if (!a) rows.set(y, a = []); a.push(f); };
      if (!pre) for (const sm of views) for (const bd of sm.S.blds) {
        const gov = sm.S.gov, s = BLD[bd.t].size, BX = this.near(bd.x * TS), bx = BX / TS; if (bx + s < tx0 || bx > tx1 || bd.y + s < ty0 || bd.y > ty1 + 4) continue;
        if (w.soft[w.i(bd.x, bd.y)] && bd.p >= 1) { const q = this.season(w.i(bd.x, bd.y), sea); img(Sprites.ground(bd.t, bd.lv, q === 4 ? 2 : q, gov), bd.x * TS, bd.y * TS); continue; }
        b.fillStyle = 'rgba(40,24,56,.22)'; if (bd.p >= 1) b.fillRect(BX + 3 - ox, (bd.y + s) * TS - 5 - oy, s * TS + 2, 5);
        put(bd.y + s - 1, { y: (bd.y + s) * TS - 1, f: () => this.as(sm, () => this.drawBld(bd, gov, speed)) });
      }
      if (!pre) this.drawTribes(put, tx0, tx1, ty0, ty1 + 4, true);
      const shadow = this.shadow(), fate = sim?.planet?.fate;
      const addActor = (x, y, f) => { const ty = clamp(y >> 4, 0, w.H - 1); x = this.near(x); if (x > ox - 40 && x < ox + vw + 40 && ty >= ty0 && ty <= ty1) put(ty, { y, f }); };
      if (!mini) for (const a of this.animals) addActor(a.x, a.y, () => { img(shadow, a.x - 9, a.y - 5); const c = Sprites.animal(a.kind, a.wait > 0 ? 0 : (t * 6 | 0) % 2); img(this.flipIf(c, a.dir < 0), a.x - (c.width >> 1), a.y - c.height + 2); }); if (!mini) { for (const g of sim?.planet?.graves || []) if (w.wildOk(w.i(g.x, g.y))) { const X = g.x * TS + 8, Y = g.y * TS + 14; addActor(X, Y, () => img(Sprites.graves(g.e, g.n > 500 ? 1 : 0), X - 17, Y - 18)); } this.drawTrade(addActor, img, shadow); this.drawCamps(addActor, img, shadow); }
      for (const a of this.actors.values()) if (!a.inside && views.includes(a.sm)) addActor(a.x, a.y, () => this.as(a.sm, () => this.drawActor(a, img, shadow, a.sm.S, a.sm.S.gov)));
      if (!mini && fate?.doom?.k === 'mortos') for (const sm of views) if (sm.S.zed > 0) this.drawDead(sm, addActor, img, shadow);
      for (const i of w.volc) { if (w.terr[i] !== T.PEAK) continue; const vx = i % w.W * TS + 8, vy = (i / w.W | 0) * TS + 16, hot = this.fx.some(f => f.type === 'volcano' && Math.abs(f.x - vx) < 20); if (!pre || hot) addActor(vx, vy, () => img(Sprites.volcano(hot ? 1 : 0), vx - 30, vy - 44)); if (Math.random() < .035) this.part(vx, vy - 38, { vy: -9, vx: 5, l: 4, c: '#8c8490', s: 4, type: 'smoke' }); }
      // Árvores, recursos, prédios e gente, linha por linha, de trás para a frente
      for (let y = ty0; y <= ty1; y++) {
        const list = rows.get(y) || [];
        if (!pre) for (let x0 = tx0; x0 <= tx1; x0++) this.treeAt(x0, y, sea, list, img, shadow, x0);
        if (list.length) { list.sort((a, c) => a.y - c.y); for (const o of list) o.f(); }
      }
      if (sim) for (const i of sim.fire.keys()) { const x = this.near(i % w.W * TS) / TS, y = i / w.W | 0; if (x < tx0 || x > tx1 || y < ty0 || y > ty1) continue; img(Sprites.flame((t * 9 + x + y | 0) % 4), x * TS, y * TS - 6); if (speed && Math.random() < dt * 3) this.part(x * TS + 8, y * TS, { vy: -18, vx: 6, l: 1.8, c: '#5c5464', s: 3, type: 'smoke' }); }
      this.drawFx(dt, b, img, ox, oy); this.drawParts(dt, b, ox, oy); this.drawSky(dt, b, vw, vh, ox, oy, speed, sea); this.drawNight(b, vw, vh, ox, oy, S, gov);
      if (ui) this.drawUi(b, ox, oy, ui); if (this.sel) this.drawSel(b, ox, oy);
      const c = this.cx; c.imageSmoothingEnabled = z < 1; c.drawImage(this.buf, 0, 0, vw, vh, -Math.round((cxp - ox) * z), -Math.round((cyp - oy) * z), vw * z, vh * z); this.drawNames(cxp, cyp, z);
    }
    // Visão distante, para mapas gigantes: 4 pixels por tile, refeita só quando o mundo muda
    farTexture() {
      const { w } = this, W = w.W, H = w.H, cv = this.farCv ||= document.createElement('canvas');
      if (this.farW !== w || (this.farStale && this.t - this.farT > (this.sims.length > 4 ? 2.5 : 1))) {
        this.farW = w; this.farT = this.t; this.farStale = false; if (cv.width !== W * 4) { cv.width = W * 4; cv.height = H * 4; } const x = cv.getContext('2d'), im = x.createImageData(W * 4, H * 4), d = im.data;
        for (let i = 0; i < w.n; i++) { const X = i % W, Y = i / W | 0, t = w.terr[i], a = this.tileRGB(i), tree = w.tree[i] && !w.bld[i] && !w.road[i], h = hash2(X, Y, 3), up = Y ? w.terr[i - W] : t, dn = Y < H - 1 ? w.terr[i + W] : t, cold = w.temp[i] < 92;
          for (let q = 0; q < 4; q++) for (let p = 0; p < 4; p++) { let s = (h - .5) * 9, r = a[0], g = a[1], b = a[2]; if (tree) { const l = p > 0 && q < 3 ? (p + q < 3 ? 26 : 0) : -22; r = (cold ? 44 : 60) + l; g = (cold ? 112 : 136) + l; b = (cold ? 88 : 66) + l; } else if (t === T.MOUNTAIN) s = p + q < 3 ? 26 : p > 1 && q > 1 ? -26 : 0; else if (t <= T.SHALLOW && up > T.SHALLOW && q === 0) s = -34; else if (t > T.SHALLOW && t < T.VOID && dn <= T.SHALLOW && q === 3) s = -46; else if (t >= T.HILL && t < T.VOID && dn < T.HILL && q === 3) s = -40; const o = ((Y * 4 + q) * W * 4 + X * 4 + p) * 4; d[o] = r + s; d[o + 1] = g + s; d[o + 2] = b + s; d[o + 3] = 255; } }
        x.putImageData(im, 0, 0);
      }
    }
    frameFar(ui) {
      const { w, cam } = this, W = w.W, H = w.H, z = cam.z, c = this.cx, L = W * TS, cv = this.farCv ||= document.createElement('canvas');
      this.farTexture();
      const ox = this.cv.width / 2 + this.shiftX - cam.x * z, oy = this.cv.height / 2 + this.shiftY - cam.y * z; c.fillStyle = w.form === 'regional' ? '#1c3c70' : '#0e0a26'; c.fillRect(0, 0, this.cv.width, this.cv.height); c.imageSmoothingEnabled = false; c.save();
      if (w.wrap) { c.beginPath(); c.rect(Math.round(this.cv.width / 2 + this.shiftX - L * z / 2), 0, L * z, this.cv.height); c.clip(); } for (const k of w.wrap ? [-1, 0, 1] : [0]) c.drawImage(cv, Math.round(ox + k * L * z), Math.round(oy), L * z, H * TS * z); this.drawPolit(c, -ox / z, -oy / z, z); const n = this.darkness() * .34; if (n > .01) { c.fillStyle = `rgba(26,28,84,${n})`; c.fillRect(0, 0, this.cv.width, this.cv.height); } c.restore();
      if (ui) { c.save(); c.translate(ox, oy); c.scale(z, z); this.drawUi(c, 0, 0, ui); c.restore(); }
      const S = this.sim?.S, s = Math.max(2, Math.round(this.dpr * 2 * (SS.Screen?.u || 1))); this.marks = this.sims.map(m => [m, (ox + this.near(m.S.cx * TS + 16) * z) / s, (oy + (m.S.cy * TS + 16) * z) / s]); this.orbitLabel(c, { s });
      const st = ui && ui.site; if (st) { const X = ox + this.near(st.x * TS + 16) * z, Y = oy + (st.y * TS + 16) * z; c.fillStyle = '#2b1d33'; c.fillRect(X - s, Y - 15 * s, 3 * s, 16 * s); c.fillRect(X, Y - 15 * s, 11 * s, 8 * s); c.fillStyle = '#f8d050'; c.fillRect(X + s, Y - 14 * s, 9 * s, 6 * s); c.fillStyle = '#fff3d8'; c.fillRect(X, Y - 14 * s, s, 14 * s); }
    }
    flipIf(c, f) { if (!f) return c; if (!c._f) { const n = document.createElement('canvas'); n.width = c.width; n.height = c.height; const x = n.getContext('2d'); x.scale(-1, 1); x.drawImage(c, -c.width, 0); c._f = n; } return c._f; }
    drawBld(bd, gov, speed) {
      const { b, ox, oy, t } = this, s = BLD[bd.t].size, pt = bd.sty || this.path, g0 = gov, snow = this.still !== undefined && this.seaNow != null && this.season(this.w.i(bd.x, bd.y), this.seaNow) === 3; gov = bd.gv || gov; const sp = bd.gone ? Sprites.staged(bd.t, bd.lv, gov, 'gone', pt) : bd.hp <= 5 ? Sprites.staged(bd.t, bd.lv, gov, 'ruin', pt) : bd.p < 1 ? Sprites.staged(bd.t, bd.lv, gov, Math.min(3, Math.floor(bd.p * 4)), pt) : bd.hp < 88 && bd.wd && !this.w.soft[this.w.i(bd.x, bd.y)] ? { ...Sprites.building(bd.t, bd.lv, gov, pt), c: Sprites.staged(bd.t, bd.lv, gov, bd.wd + (bd.hp < 35 ? 3 : bd.hp < 62 ? 2 : 1), pt).c } : Sprites.building(bd.t, bd.lv, gov, pt), X = this.near(bd.x * TS) - ox, Y = (bd.y + s) * TS - oy;
      b.drawImage(snow ? Sprites.snowy(sp.c) : sp.c, X - Sprites.PAD, Y - Sprites.HMAX + 3); if (bd.p < 1 || bd.hp <= 5) return;
      if (bd.up) { const nx = Sprites.building(bd.t, bd.up.lv, g0, bd.up.sty), H = Math.round(8 + bd.up.p * 70); b.drawImage(nx.c, 0, nx.c.height - H, nx.c.width, H, X - Sprites.PAD, Y + 3 - H, nx.c.width, H); const W = s * TS; b.fillStyle = '#b88850'; for (const x of [0, W / 2 - 1, W - 2]) b.fillRect(X + x, Y - H - 6, 2, H + 4); b.fillStyle = '#e0b478'; for (let y = 7; y < H + 4; y += 9) b.fillRect(X - 1, Y - y, W + 2, 2); } /* andaimes: o novo sobe por cima do antigo */
      if (bd.t === 'center' && bd.lv < 2) b.drawImage(Sprites.flame((t * 8 | 0) % 4), X + 8, Y - 32);
      if (sp.rotor) { const a = t * 2 + bd.id, rx = X + sp.rotor[0], ry = Y + sp.rotor[1] - 0; for (let k = 0; k < 3; k++) for (let j = 2; j < 17; j++) { const q = a + k * 2.094; b.fillStyle = j > 13 ? '#e85c4c' : '#ffffff'; b.fillRect(Math.round(rx + Math.cos(q) * j) - 1, Math.round(ry + Math.sin(q) * j), 2, 2); } }
      if (bd.t === 'launch') { const S = this.sim.S; if (!S.flags.launched && S.ship > .04) { const r = Sprites.rocket(S.ship, GOVS[gov].color); b.drawImage(r, X + 10, Y - 84); } }
      if (bd.hp < 60) { b.fillStyle = 'rgba(36,20,36,.34)'; for (let k = 0; k < 7; k++) b.fillRect(X + (hash2(bd.id, k, 3) * (s * TS - 7) | 0), Y - 6 - (hash2(bd.id, k, 4) * 24 | 0), 4 + k % 4, 3 + k % 3); } /* fuligem */ if (bd.hp < 60 && Math.random() < .03 && speed) this.part(bd.x * TS + 16, bd.y * TS, { vy: -12, l: 2, c: '#6c6474', s: 3, type: 'smoke' });
      if (speed && sp.smoke.length) for (const k of sp.smoke) { const ind = ['coal', 'workshop', 'nuclear'].includes(bd.t) && bd.lv > 5; if (Math.random() < (ind ? .09 : .012) && (bd.wk || !BLD[bd.t].slots)) this.part(bd.x * TS + k[0], (bd.y + s) * TS + k[1] - 2, { vy: -9 - Math.random() * 5, vx: 4 + Math.random() * 3, l: ind ? 4 : 2.6, c: k[2] ? '#f4f6fa' : ind ? '#6c6470' : '#d4ccd4', s: ind ? 4 : 2, type: 'smoke' }); }
    }
    // A moda também muda aos poucos: cada um troca de roupa no seu tempo
    fash(p, S) { return S.era && S.month - S.eraStart[S.era] < hash2(p.id, 3, 7) * 170 ? S.era - 1 : S.era; }
    drawActor(a, img, shadow, S, gov) {
      const p = a.p, t = this.t, mv = !!a.path, age = p.a < 168 ? 'c' : p.a > 720 ? 'e' : 'a', bd = a.sm?.body?.(), ax = bd && hash2(p.id, 11, 5) < bd.p ? bd.k : undefined;
      if (a.car && mv) { const c = ['#e85c4c', '#4c94d8', '#f0c84c', '#f0f0f4', '#58b070'][p.id % 5]; img(this.flipIf(Sprites.car(a.dir === 2 ? 'h' : 'v', c), a.dir === 2 && a.flip), a.x - 10, a.y - 11); return; }
      const w = this.w, ti = w.i(w.wrap ? a.x >> 4 : clamp(a.x >> 4, 0, w.W - 1), clamp(a.y >> 4, 0, w.H - 1)), wt = w.road[ti] ? 9 : w.terr[ti];
      if (wt === T.DEEP) { img(this.flipIf(Sprites.boat([0, 3, 3, 6][this.sim.boatKind()] || 0, GOVS[gov].color), a.dir === 2 && !a.flip), a.x - 14, a.y - 22 + Math.sin(t * 3 + p.id)); return; }
      const f = mv ? (t * 7 + p.id | 0) % 4 : a.act && a.act !== 'chat' ? (t * 4 + p.id | 0) % 2 : 0, bob = !mv && a.act && a.act !== 'chat' ? f : 0;
      if (wt === T.SHALLOW) { const c = this.flipIf(Sprites.person({ sk: p.sk, hr: p.hr, s: p.s, job: p.j, era: this.fash(p, S), age, dir: a.dir, f: 0, path: this.path, ax }), a.dir === 2 && a.flip), X = Math.round(this.near(a.x)) - 7 - this.ox, Y = Math.round(a.y) - 11 - this.oy; this.b.drawImage(c, 0, 0, 14, 11, X, Y, 14, 11); this.b.fillStyle = 'rgba(216,244,248,.85)'; this.b.fillRect(X + 1, Y + 11, 12, 1); return; }
      img(shadow, a.x - 10, a.y - 4); img(this.flipIf(Sprites.person({ sk: p.sk, hr: p.hr, s: p.s, job: p.j, era: this.fash(p, S), age, dir: a.dir, f: mv ? f : 0, path: this.path, ax }), a.dir === 2 && a.flip), a.x - 7, a.y - 15 + bob); if (ax === 'mage' && Math.random() < .02) this.part(a.x + 5, a.y - 14, { vy: -12, vx: (Math.random() - .5) * 14, l: 1.2, c: ['#c0f8ff', '#e0b0ff', '#fff4a0'][Math.random() * 3 | 0], s: 1 });
      if (S.figures.length) { const fg = S.figures.find(q => q.pid === p.id); if (fg) img(Sprites.icon(fg.genius ? 'star' : SS.FIG[fg.id].icon), a.x - 6, a.y - 29 + Math.round(Math.sin(t * 3))); }
      if (a.act === 'chat' && !mv && (t * .6 + p.id * .7) % 5 < 1.6) { const b = this.b, X = Math.round(this.near(a.x) - this.ox) + 2, Y = Math.round(a.y - this.oy) - 25; b.fillStyle = SS_INK; b.fillRect(X - 1, Y, 13, 9); b.fillRect(X, Y - 1, 11, 11); b.fillStyle = '#fff'; b.fillRect(X, Y, 11, 9); b.fillRect(X + 1, Y + 9, 2, 2); const k = S.happy > 62 ? 'h' : S.happy > 40 ? 'd' : 's'; b.fillStyle = k === 'h' ? '#e85070' : '#6c6880'; if (k === 'h') { b.fillRect(X + 3, Y + 2, 2, 2); b.fillRect(X + 6, Y + 2, 2, 2); b.fillRect(X + 3, Y + 4, 5, 1); b.fillRect(X + 4, Y + 5, 3, 1); b.fillRect(X + 5, Y + 6, 1, 1); } else if (k === 'd') for (let i = 0; i < 3; i++) b.fillRect(X + 2 + i * 3, Y + 4, 1, 1); else { b.fillRect(X + 3, Y + 2, 1, 2); b.fillRect(X + 7, Y + 2, 1, 2); b.fillRect(X + 4, Y + 5, 3, 1); b.fillRect(X + 3, Y + 6, 1, 1); b.fillRect(X + 7, Y + 6, 1, 1); } }
      if (a.act && !mv && a.act !== 'chat' && Math.random() < .02) this.part(a.x + 4, a.y - 5, { vx: 10 * Math.random(), vy: -16, g: 60, l: .6, c: { lumber: '#d8a468', mason: '#c0bccc', miner: '#f0a048', farm: '#8a5a3c', build: '#f8d870', forager: '#e84c5c', hunter: '#c8502c' }[a.act] || '#fff', s: 2 });
      if (S.eff.plague && (p.id * 13 % 10) < 4 && Math.random() < .015) this.part(a.x, a.y - 14, { vy: -7, l: 1.4, c: '#94c848', s: 2 });
    }
    // Os que andam sem motivo: rodeiam a cidade devagar e nunca entram em fila
    drawDead(sm, add, img, shadow) {
      const S = sm.S, w = this.w, n = Math.min(30, Math.ceil(S.zed * .7) + 3), R = 4 + Math.sqrt(S.blds.length) * 1.5; for (let k = 0; k < n; k++) { const a = hash2(k, S.tag, 41) * 6.283 + this.t * (.012 + hash2(k, 2, 41) * .02) * (k % 2 ? 1 : -1), r = (hash2(k, 3, 41) * .8 + .25) * R * TS, lurch = Math.sin(this.t * 1.6 + k * 2), X = S.cx * TS + 16 + Math.cos(a) * r + lurch * 5, Y = S.cy * TS + 16 + Math.sin(a) * r * .9 + Math.sin(this.t * .7 + k) * 4, x = Math.floor(X / TS), y = Math.floor(Y / TS); if (!w.inb(x, y)) continue; const i = w.i(x, y); if (w.isWater(i) || (w.bld[i] && !w.soft[i])) continue; add(X, Y, () => { img(shadow, X - 10, Y - 4); img(this.flipIf(Sprites.person({ sk: k % 6, hr: (k * 5) % 6, s: k % 2, job: 'idle', era: S.era, age: k % 9 ? 'a' : 'e', dir: 2, f: (this.t * 2.4 + k | 0) % 4, path: 'classico', ax: 'zed' }), Math.sin(a) * (k % 2 ? 1 : -1) < 0), X - 7 + (lurch > .6 ? 1 : 0), Y - 15); }); }
    }
    // O céu quando o mundo ameaça acabar
    drawOmen(b, vw, vh, ox, oy, S) {
      const d = this.sim?.planet?.fate?.doom, t = this.t; if (!d || this.sim.S.over) return; if (d.k === 'astro') { if (d.fall) return; const q = clamp(1 - (d.hit - this.sim.planet.now) / 48, 0, 1), s = Math.round(3 + q * q * 26), X = Math.round(vw * .78), Y = Math.round(vh * .2); b.fillStyle = `rgba(200,50,30,${.03 + q * .1})`; b.fillRect(0, 0, vw, vh); for (let k = 5; k > 0; k--) { b.fillStyle = `rgba(255,${120 + k * 14},60,.12)`; const r = s + k * (3 + q * 5); b.fillRect(X - r, Y - (r >> 1), r * 2, r); b.fillRect(X - (r >> 1), Y - r, r, r * 2); } for (let j = 12; j > 0; j--) { b.fillStyle = `rgba(255,${200 - j * 10},90,${.05 + (12 - j) * .025})`; const r = s * (1 - j / 15); b.fillRect(X + j * s * .34 - r | 0, Y - j * s * .3 - r | 0, r * 2 | 0, r * 2 | 0); } for (let y = -s; y <= s; y += 2) for (let x = -s; x <= s; x += 2) { const r2 = (x * x + y * y) / (s * s); if (r2 > 1 - hash2(x, y, 71) * .16) continue; const lt = (y - x) / s, n = hash2(x >> 2, y >> 2, 72); b.fillStyle = r2 > .72 && lt > .3 ? '#ffdc80' : n > .8 ? '#3c2830' : lt > .5 ? '#d07038' : lt > -.3 ? '#8c5040' : '#5c3c40'; b.fillRect(X + x, Y + y, 2, 2); } }
      else if (d.k === 'colheita') { b.fillStyle = 'rgba(60,30,90,.16)'; b.fillRect(0, 0, vw, vh); const u = Sprites.mother(), W = u.width, H = u.height; for (const s of this.sims) { const X = Math.round(this.near(s.S.cx * TS + 16) - ox - W / 2 + Math.sin(t * .3 + s.S.tag) * 18), Y = Math.round(s.S.cy * TS - oy - 210 + Math.sin(t * .7 + s.S.tag) * 5); if (X < -W || Y < -H || X > vw || Y > vh + 220) continue; b.fillStyle = 'rgba(20,10,40,.2)'; for (let j = -20; j <= 20; j += 2) { const l = Math.sqrt(1 - j * j / 484) * W * .46; b.fillRect(X + W / 2 - l | 0, Y + 216 + j, l * 2 | 0, 2); } if (Math.sin(t * .8 + s.S.tag) > .4) { b.fillStyle = 'rgba(170,255,220,.13)'; for (let j = 0; j < 110; j += 3) b.fillRect(X + W / 2 - 14 - j * .3 | 0, Y + H - 12 + j, 28 + j * .6, 3); } b.drawImage(u, X, Y); } }
      else if (d.k === 'luzes') { b.fillStyle = 'rgba(255,244,200,.1)'; b.fillRect(0, 0, vw, vh); }
    }
    // Água no chão, por baixo das casas. De longe, onde o cenário já vem pronto, contorna o que está de pé.
    drawFloods(b, ox, oy, pre) {
      const w = this.w, up = (x, y) => { for (let k = 0; k < 3; k++) if (w.inb(x, y + k)) { const i = w.i(x, y + k); if ((w.bld[i] && !w.soft[i]) || (k < 2 && w.tree[i] > 1)) return true; } return false; };
      for (const f of this.fx) { if (f.type !== 'flood') continue; const q = Math.sin(Math.PI * Math.min(1, f.t / f.l)), R = q * 3.3, al = Math.min(1, q * 1.6); for (const [x, y, cs] of f.wet ||= this.floodCells(f)) { const X = Math.round(this.near(x * TS)) - ox, Y = y * TS - oy; if (X < -TS || Y < -TS || X > this.buf.width || Y > this.buf.height || (pre && up(x, y))) continue; for (let k = 0; k < 16; k++) { const d = R - cs[k]; if (d <= 0) continue; b.fillStyle = d < .22 ? `rgba(214,240,250,${al * .7})` : d < .9 ? `rgba(104,180,220,${al * .62})` : `rgba(70,142,200,${al * .72})`; b.fillRect(X + (k & 3) * 4, Y + (k >> 2) * 4, 4, 4); } } }
    }
    // Distância até a água em cada quarto de tile, com um pouco de ruído, para a margem não sair quadrada
    floodCells(f) { const w = this.w, L = this.floodTiles(f), M = new Map(L.map(q => [w.i(q[0], q[1]), q[2]])), at = (x, y) => { if (!w.inb(x, y)) return 3.6; const i = w.i(x, y); return M.get(i) ?? (w.terr[i] <= T.SHALLOW ? .3 : 3.6); }; return L.map(([x, y]) => { const cs = []; for (let k = 0; k < 16; k++) { const u = ((k & 3) + .5) / 4 - .5, v = ((k >> 2) + .5) / 4 - .5, sx = Math.sign(u), sy = Math.sign(v), p = Math.abs(u), q = Math.abs(v); cs.push((at(x, y) * (1 - p) + at(x + sx, y) * p) * (1 - q) + (at(x, y + sy) * (1 - p) + at(x + sx, y + sy) * p) * q + (hash2(x * 4 + (k & 3), y * 4 + (k >> 2), 5) - .5) * .5); } return [x, y, cs]; }); }
    // Só a terra junto do trecho que transbordou, com a distância até a água. Calculada uma vez por enchente.
    floodTiles(f) { const w = this.w, cx = Math.floor(f.x / TS), cy = Math.floor(f.y / TS), R = Math.ceil((f.r || 11) + 3), o = [], A = w.reachWater(cx, cy, f.r || 11, f.sea); for (let y = Math.max(0, cy - R); y <= Math.min(w.H - 1, cy + R); y++) for (let x = cx - R; x <= cx + R; x++) { if (!w.inb(x, y)) continue; const q = w.i(x, y); if (w.terr[q] <= T.SHALLOW || w.terr[q] >= T.HILL) continue; let d = 9; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (w.inb(x + i, y + j)) { const k = w.i(x + i, y + j); if (A.has(k)) d = Math.min(d, Math.hypot(i, j)); } if (d < 3.3) o.push([q % w.W, y, d]); } return o; }
    drawFx(dt, b, img, ox, oy) {
      const w = this.w;
      for (const f of this.fx) {
        f.t += dt; const k = f.t / f.l, X = Math.round(this.near(f.x) - ox), Y = Math.round(f.y - oy);
        if (f.type === 'meteor') { const q = 1 - k, x = X + q * 260, y = Y - q * 420; for (let j = 9; j >= 0; j--) { b.fillStyle = ['#fff4b0', '#f8c850', '#f08830', '#d04828'][Math.min(3, j >> 1)]; const s = 14 - j; b.fillRect(x + j * 7 - s / 2 | 0, y - j * 11 - s / 2 | 0, s, s); } b.fillStyle = '#5c4450'; b.fillRect(x - 5 | 0, y - 5 | 0, 11, 11); if (k >= 1) { this.burst(f.x, f.y, 120, ['#f8d060', '#f08030', '#5c4450', '#fff'], 150); if (!this.reduced) this.shake = 1.8; this.fx.push({ type: 'flash', t: 0, l: .5, x: f.x, y: f.y }); } }
        else if (f.type === 'ufo') { const e = k < .25 ? (1 - k / .25) ** 2 : k > .85 ? ((k - .85) / .15) ** 2 : 0, y = Y - 74 - e * 420 + Math.sin(this.t * 2) * 4; if (!e) { b.fillStyle = 'rgba(190,255,240,.2)'; for (let j = 0; j < 72; j += 2) b.fillRect(X + 8 - 8 - j * .35 | 0, y + 26 + j | 0, 16 + j * .7, 2); } b.drawImage(Sprites.ufo(), X + 8 - 32, y | 0); if (!e && Math.random() < .5) this.part(f.x + 8 + (Math.random() - .5) * 50, f.y, { vy: -26, l: 1.6, c: ['#c0fff0', '#fff8a0'][Math.random() * 2 | 0], s: 2 }); }
        else if (f.type === 'giant') { const q = clamp(1 - f.t / 1.2, 0, 1); if (q > 0) { const x = X + q * 420, y = Y - q * 640; for (let j = 14; j >= 0; j--) { const s = 62 - j * 3; b.fillStyle = ['#fff4b0', '#f8c850', '#f08830', '#d04828', '#8c3030'][Math.min(4, j / 3 | 0)]; b.fillRect(x + j * 13 - s / 2 | 0, y - j * 20 - s / 2 | 0, s, s); } b.fillStyle = '#5c4450'; b.fillRect(x - 26 | 0, y - 26 | 0, 52, 52); b.fillStyle = '#3c2c3c'; b.fillRect(x - 14 | 0, y - 8 | 0, 16, 12); b.fillRect(x + 8 | 0, y + 8 | 0, 10, 10); } else { if (!f.hit) { f.hit = 1; for (let k = 0; k < 3; k++) this.burst(f.x, f.y, 90, ['#f8d060', '#f08030', '#5c4450', '#fff'], 240 - k * 60); if (!this.reduced && this.spd <= 6) this.shake = 4; } const r = (f.t - 1.2) * 360, a = clamp(1 - (f.t - 1.2) / 1.4, 0, 1); b.fillStyle = `rgba(255,236,190,${a * .55})`; for (let k = 0; k < 90; k++) { const g = k / 90 * 6.283; b.fillRect(X + Math.cos(g) * r - 5 | 0, Y + Math.sin(g) * r * .7 - 4 | 0, 11, 8); } b.fillStyle = `rgba(255,244,214,${a * (this.reduced ? .25 : .6)})`; b.fillRect(0, 0, this.buf.width, this.buf.height); } }
        else if (f.type === 'beams') { const e = Math.min(1, k * 5, (1 - k) * 4); for (const [gx, gy] of f.l0 || []) { const x = Math.round(this.near(gx) - ox), y = Math.round(gy - oy); b.fillStyle = `rgba(255,246,200,${.2 * e})`; b.fillRect(x - 9, 0, 18, Math.max(0, y)); b.fillStyle = `rgba(255,255,236,${.3 * e})`; b.fillRect(x - 4, 0, 8, Math.max(0, y)); const u = (f.t * .22 + gx * .013) % 1; b.globalAlpha = e * (1 - u); b.drawImage(Sprites.person({ sk: gx % 6 | 0, hr: gy % 6 | 0, s: gx % 2 | 0, job: 'idle', era: this.sim.S.era, age: 'a', dir: 0, f: 0, path: 'classico' }), x - 7, y - 16 - u * 190 | 0); b.globalAlpha = 1; } }
        else if (f.type === 'shower') { b.fillStyle = '#fff6d0'; for (let j = 0; j < 26; j++) { const u = (f.t * (.35 + hash2(j, 1, 61) * .4) + hash2(j, 2, 61)) % 1, x = hash2(j, 3, 61) * this.buf.width * 1.3 - u * 190, y = hash2(j, 4, 61) * this.buf.height * .9 + u * 120 - 60; for (let q = 0; q < 7; q++) { b.globalAlpha = (1 - u) * (1 - q / 7); b.fillRect(x + q * 4 | 0, y - q * 3 | 0, 2, 2); } } b.globalAlpha = 1; }
        else if (f.type === 'crop') { const e = Math.min(1, (1 - k) * 6); for (const [cx, cy, r] of [[8, 8, 13], [8, 8, 6], [24, 2, 5], [-9, 15, 4]]) for (let j = 0; j < 40; j++) { const g = j / 40 * 6.283; b.fillStyle = `rgba(120,92,40,${.75 * e})`; b.fillRect(X + cx + Math.cos(g) * r | 0, Y + cy + Math.sin(g) * r * .8 | 0, 2, 2); } }
        else if (f.type === 'dragon') { const x = X - 420 + k * 840, y = Y - 40 + Math.sin(k * 5) * 46, w2 = Math.sin(this.t * 4.4), c = 'rgba(24,14,40,.5)'; b.fillStyle = c; for (let j = -26; j < 26; j++) { const h = j > 18 ? 5 : Math.max(2, 8 - Math.abs(j) * .25); b.fillRect(x + j * 2 | 0, y - h / 2 + Math.sin(j * .22 + this.t * 3) * 3 | 0, 2, h); } for (let j = 0; j < 30; j++) { const l = 30 - j; b.fillRect(x - 10 - j * .5 | 0, y - 4 - j * (1.1 + w2 * .5) | 0, l, 2); b.fillRect(x - 10 - j * .5 | 0, y + 4 + j * (1.1 + w2 * .5) | 0, l, 2); } }
        else if (f.type === 'flash') { b.fillStyle = `rgba(255,250,220,${(1 - k) * (this.reduced ? .25 : .7)})`; b.fillRect(0, 0, this.buf.width, this.buf.height); }
        else if (f.type === 'tornado') { const d = (k - .5) * 24 * TS, x = X + Math.cos(f.r) * d, y = Y + Math.sin(f.r) * d; for (let j = 0; j < 44; j++) { const s = 4 + j * .55, wob = Math.sin(this.t * 9 + j * .35) * (3 + j * .08); b.fillStyle = j % 4 < 2 ? 'rgba(150,146,170,.75)' : 'rgba(196,194,212,.75)'; b.fillRect(x - s + wob | 0, y - j * 1.6 | 0, s * 2, 2); } if (Math.random() < .5) this.burst(x + ox, y + oy, 3, ['#8a6448', '#6cb04c', '#d0b080'], 70); }
        else if (f.type === 'flood') { /* desenhada no chão, em drawFloods */ }
        else if (f.type === 'volcano') { if (Math.random() < .8) for (let j = 0; j < 4; j++) this.part(f.x, f.y - 8, { vx: (Math.random() - .5) * 80, vy: -70 - Math.random() * 60, g: 110, l: 1.6, c: ['#f8d050', '#f07028', '#d03820'][j % 3], s: 3 }); if (Math.random() < .4) this.part(f.x, f.y - 14, { vy: -26, vx: 8, l: 4, c: '#54485c', s: 6, type: 'smoke' }); }
        else if (f.type === 'liftoff') { const h = Math.pow(Math.max(0, f.t - 2), 2.2) * 5, r = Sprites.rocket(1, GOVS[this.sim.S.gov].color); b.drawImage(r, X - 14, Y - 84 - h | 0); if (f.t < 11) for (let j = 0; j < 5; j++) this.part(f.x + (Math.random() - .5) * 8, f.y - 14 - h, { vx: (Math.random() - .5) * (f.t < 3 ? 90 : 20), vy: 30 + Math.random() * 30, l: 1.5 + Math.random() * 2, c: j < 2 ? '#f8c850' : j < 3 ? '#f08830' : '#e8e4ec', s: 3 + j, type: j > 2 ? 'smoke' : 0 }); }
      }
      this.fx = this.fx.filter(f => f.t < f.l);
    }
    drawParts(dt, b, ox, oy) {
      for (const p of this.parts) {
        p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.g) p.vy += p.g * dt; const X = Math.round(this.near(p.x) - ox), Y = Math.round(p.y - oy), k = p.t / p.l; if (X < -20 || Y < -20 || X > this.buf.width + 20 || Y > this.buf.height + 20) continue;
        if (p.type === 'smoke') { const s = Math.round(p.s * (1 + k * 1.4)); b.globalAlpha = k < .5 ? .75 : (1 - k) * 1.5; b.fillStyle = p.c; b.fillRect(X - (s >> 1), Y - (s >> 1) + 1, s, Math.max(1, s - 2)); b.fillRect(X - (s >> 1) + 1, Y - (s >> 1), Math.max(1, s - 2), s); b.globalAlpha = 1; }
        else if (p.type === 'heart') b.drawImage(Sprites.icon('health'), X - 6, Y - 6); else if (p.type === 'soul') { b.globalAlpha = 1 - k; b.fillStyle = '#fff'; b.fillRect(X - 2, Y - 3, 4, 5); b.fillRect(X - 1, Y - 4, 2, 7); b.globalAlpha = 1; }
        else if (p.type === 'mark') { b.fillStyle = SS_INK; b.fillRect(X - 2, Y - 7, 5, 13); b.fillStyle = p.c; b.fillRect(X - 1, Y - 6, 3, 7); b.fillRect(X - 1, Y + 2, 3, 3); } else { b.fillStyle = p.c; b.fillRect(X, Y, p.s, p.s); }
      }
      this.parts = this.parts.filter(p => p.t < p.l);
    }
    drawSky(dt, b, vw, vh, ox, oy, speed, sea) {
      const S = this.sim?.S, e = S ? S.eff : {}, t = this.t, MW = this.w.W * TS + 600;
      // Sombras de nuvem
      b.fillStyle = 'rgba(30,30,80,.09)'; for (const c of this.clouds) { c.x = (c.x + dt * 7) % MW; const X = this.near(c.x - 300) - ox, Y = c.y % (this.w.H * TS) - oy; if (X < -260 || Y < -120 || X > vw + 200 || Y > vh + 120) continue; for (let j = -5; j <= 5; j++) { const l = Math.sqrt(25 - j * j) / 5 * c.s * (.75 + hash2(j, c.k) * .5); b.fillRect(X - l | 0, Y + j * 6 | 0, l * 2 | 0, 6); } }
      // Pássaros
      if (this.birds.length < 2 && Math.random() < dt * .06) this.birds.push({ x: ox - 30, y: oy + Math.random() * vh, v: 30 + Math.random() * 16, n: 3 + (Math.random() * 4 | 0) }); for (const q of this.birds) { q.x += q.v * dt; for (let k = 0; k < q.n; k++) { const X = q.x - ox - k * 11 | 0, Y = q.y - oy + (k % 2 ? k * 4 : -k * 4) | 0, f = Math.sin(t * 9 + k) > 0; b.fillStyle = '#fffaf0'; b.fillRect(X, Y, 3, 1); b.fillRect(X - 2, Y + (f ? -1 : 1), 2, 1); b.fillRect(X + 3, Y + (f ? -1 : 1), 2, 1); } } this.birds = this.birds.filter(q => q.x < ox + vw + 90);
      const pt = this.look, FL = { vapor: 'airship', diesel: 'airship', relogio: 'balloon', solar: 'balloon', atomo: 'jet', cyber: 'hover', arcano: 'crystal' }[pt];
      if (FL) { const n = pt === 'cyber' ? 12 : pt === 'arcano' ? 8 : 7, MH = this.w.H * TS, c = pt === 'diesel' ? '#6c7068' : pt === 'arcano' ? '#a060e8' : GOVS[S.gov].color; for (let k = 0; k < n; k++) { const v = { hover: 60, jet: 46, airship: 13, balloon: 8, crystal: 4 }[FL] * (.7 + hash2(k, 1, 5) * .6), cx0 = this.near(S.cx * TS), X = cx0 - 620 + ((hash2(k, 2, 5) * 1240 + t * v) % 1240) - ox, Y = S.cy * TS - 300 + hash2(k, 3, 5) * 560 + Math.sin(t * .8 + k * 2) * 5 - oy; if (X < -70 || Y < -60 || X > vw + 10 || Y > vh + 10 || oy > MH) continue; b.fillStyle = 'rgba(30,20,60,.16)'; if (FL !== 'hover') b.fillRect(X + 18 | 0, Y + 74 | 0, 30, 6); b.drawImage(Sprites.flyer(FL, FL === 'hover' ? ['#584c9c', '#8c3c84', '#2c5c8c'][k % 3] : c), X | 0, Y | 0); } }
      if (pt === 'apoc') { b.fillStyle = 'rgba(196,130,70,.13)'; b.fillRect(0, 0, vw, vh); } else if (pt === 'vapor') { b.fillStyle = 'rgba(200,140,70,.06)'; b.fillRect(0, 0, vw, vh); } else if (pt === 'bio') { b.fillStyle = '#d0ff70'; for (let k = 0; k < 40; k++) b.fillRect(((hash2(k, 31) * vw + Math.sin(t * .4 + k) * 22 - ox) % vw + vw) % vw | 0, ((hash2(k, 32) * vh - t * 7 - oy) % vh + vh) % vh | 0, 1 + k % 2, 1 + k % 2); }
      const tint = c => { b.fillStyle = c; b.fillRect(0, 0, vw, vh); }; const K = this.sky ||= { drought: 0, heat: 0, plague: 0, smog: 0, dark: 0 }, fast = speed > 6; for (const k in K) { const to = e[k] ? (fast ? .6 : 1) : 0; K[k] += clamp(to - K[k], -dt * (fast ? .25 : .7), dt * (fast ? .25 : .7)); } if (K.drought > .02) tint(`rgba(240,170,70,${.13 * K.drought})`); if (K.dark > .02) { tint(`rgba(44,40,58,${.42 * K.dark})`); b.fillStyle = `rgba(190,186,196,${.55 * K.dark})`; for (let k = 0, n = vw * vh / 3600; k < n; k++) b.fillRect((((hash2(k, 51) * vw + Math.sin(t * .5 + k) * 14 - ox) % vw) + vw) % vw | 0, (((hash2(k, 52) * vh + t * (7 + k % 5) - oy) % vh) + vh) % vh | 0, 1 + k % 2, 1); } this.drawOmen(b, vw, vh, ox, oy, S); if (K.heat > .02) tint(`rgba(255,110,40,${.1 * K.heat})`); if (K.plague > .02) tint(`rgba(130,170,60,${.1 * K.plague})`); this.drawWeather(dt, b, vw, vh, ox, oy, speed, sea, fast ? {} : e, tint, pt); /* a 8× ou mais, inverno rigoroso e chuva ácida duram um piscar e só fariam a tela piscar */
      const sm = S ? Math.max(.34 * K.smog, clamp((this.sim.st.poll - 10) * .009, 0, .2)) : 0; if (sm > .01) { tint(`rgba(140,124,96,${sm * .6})`); b.fillStyle = `rgba(150,134,108,${sm * .5})`; for (let k = 0; k < 12; k++) { const X = ((hash2(k, 8) * (vw + 300) + t * 6 - ox) % (vw + 300) + vw + 300) % (vw + 300) - 150; b.fillRect(X | 0, (hash2(k, 9) * vh) | 0, 170 + hash2(k, 4) * 120, 14 + hash2(k, 3) * 20); } }
    }
    // O tempo do lugar que a câmera olha: chuva, neve, poeira, folhas e pétalas, conforme a região e a estação
    drawWeather(dt, b, vw, vh, ox, oy, speed, sea, e, tint, pt) {
      const w = this.w, t = this.t, X0 = clamp(Math.floor(this.cam.x / TS), 0, w.W - 1), Y0 = clamp(Math.floor(this.cam.y / TS), 0, w.H - 1), ci = w.i(X0, Y0); if (w.terr[ci] === T.VOID) return; if (!this.wz || t - this.wz.t > 1) { let a = 0, n = 0, q = 0; for (let y = -8; y <= 8; y += 4) for (let x = -8; x <= 8; x += 4) if (w.inb(X0 + x, Y0 + y)) { const i = w.i(X0 + x, Y0 + y); if (w.isWater(i) || w.terr[i] === T.VOID) continue; n++; q += w.temp[i]; if (SS.dryTile(w, i)) a++; } const tp = n ? q / n : w.temp[ci]; this.wz = { t, tp, z: SS.zoneAt(tp, n ? a / n : 0) }; }
      const { tp, z } = this.wz, Z = SS.ZONES[z], ph = sea === SUMMER ? 8 : this.flip && this.flip[ci] ? (sea + 4) % 8 : sea, s4 = ph === 8 ? 1 : ph >> 1, look = SS.climLook(tp, ph), p = e.drought ? 0 : Math.min(.95, Z.rain[s4] * (pt === 'cyber' ? 2 : 1)), shift = { polar: [0, -3, 0, 3.2], frio: [0, -1.4, .3, 1.8], temperado: [0, -.9, .2, 1.2], tropical: [0, 0, 0, 0], arido: [0, -.5, 0, .5] }[z][s4]; this.dayShift = (this.dayShift || 0) + (shift - (this.dayShift || 0)) * Math.min(1, dt);
      if (speed) { this.nextRain -= dt; if (this.nextRain < 0) { const on = Math.random() < p; this.nextRain = 8 + Math.random() * 12; this.rain = on ? this.nextRain : 0; this.dust = !on && z === 'arido' && Math.random() < .3 ? this.nextRain : 0; } if (p < .05 && this.rain > 2 && !e.acid) this.rain = 2; } if (this.rain > 0) this.rain -= dt; if (this.dust > 0) this.dust -= dt;
      const C = { 1: tp > 120 ? 'rgba(255,224,130,.055)' : '', 2: 'rgba(240,146,56,.06)', 3: 'rgba(160,196,255,.085)', 5: 'rgba(170,190,230,.07)', 4: 'rgba(244,190,84,.09)' }[look]; if (C) tint(C); const fall = (n, f) => { for (let k = 0; k < n; k++) f(k, hash2(k, 2, 11), hash2(k, 3, 11)); }, wrap = (v, m) => ((v % m) + m) % m, snow = look === 3 && (this.rain > 0 || e.winter), wet = !snow && (this.rain > 0 || e.acid), heavy = z === 'tropical' || (z === 'temperado' && s4 === 1);
      if (snow) { b.fillStyle = '#fff'; fall(vw * vh / (e.winter ? 420 : 900), (k, u, v) => { const X = wrap(u * vw + Math.sin(t + k) * 9 + t * (e.winter ? 70 : 10) - ox, vw), Y = wrap(v * vh + t * (16 + hash2(k, 1) * 22) - oy, vh), q = k % 4 ? 1 : 2; b.fillRect(X | 0, Y | 0, q, q); }); tint(e.winter ? 'rgba(210,226,250,.22)' : 'rgba(200,216,244,.08)'); }
      else if (wet) { tint(e.acid ? 'rgba(130,170,60,.14)' : heavy ? 'rgba(34,48,100,.2)' : 'rgba(50,70,130,.12)'); b.fillStyle = e.acid ? 'rgba(196,232,90,.7)' : 'rgba(190,226,250,.6)'; fall(vw * vh / (heavy ? 700 : 1500), (k, u, v) => b.fillRect(wrap(u * vw - t * (heavy ? 120 : 60) - ox, vw) | 0, wrap(v * vh + t * (270 + hash2(k, 7) * 100) - oy, vh) | 0, 1, heavy ? 7 : 5)); b.fillStyle = 'rgba(220,244,255,.5)'; fall(vw * vh / 9000, (k, u, v) => { const q = (t * 2 + u * 7) % 1; b.fillRect(wrap(u * vw + Math.floor(t * 2 + u * 7) * 37 - ox, vw) - q * 2 | 0, wrap(v * vh + Math.floor(t * 2 + u * 7) * 53 - oy, vh) | 0, 1 + q * 4 | 0, 1); }); if (heavy && !this.reduced && Math.random() < dt * .1) this.bolt = .22; }
      else if (this.dust > 0) { tint('rgba(222,170,96,.2)'); b.fillStyle = 'rgba(244,212,150,.55)'; fall(vw * vh / 1600, (k, u, v) => b.fillRect(wrap(u * vw + t * (150 + k % 60) - ox, vw) | 0, wrap(v * vh + Math.sin(t * 2 + k) * 6 - oy, vh) | 0, 5 + k % 7, 1)); }
      else if (look === 0 && tp > 70) { fall(vw * vh / 9000, (k, u, v) => { b.fillStyle = k % 3 ? '#ffc8dc' : '#fff4fa'; b.fillRect(wrap(u * vw + t * 14 + Math.sin(t * 1.3 + k) * 12 - ox, vw) | 0, wrap(v * vh + t * 11 - oy, vh) | 0, 2, 1); }); }
      else if (look === 2) { fall(vw * vh / 7000, (k, u, v) => { b.fillStyle = ['#e08830', '#c85c28', '#f0c050'][k % 3]; b.fillRect(wrap(u * vw + t * 18 + Math.sin(t * 1.8 + k) * 16 - ox, vw) | 0, wrap(v * vh + t * 20 - oy, vh) | 0, 2, Math.sin(t * 4 + k) > 0 ? 2 : 1); }); }
      else if (look === 4 || z === 'arido') { b.fillStyle = 'rgba(255,236,190,.35)'; fall(vw * vh / 15000, (k, u, v) => b.fillRect(wrap(u * vw + t * 22 - ox, vw) | 0, wrap(v * vh + Math.sin(t + k) * 5 - oy, vh) | 0, 3, 1)); }
      if (this.bolt > 0) { this.bolt -= dt; tint(`rgba(236,240,255,${this.bolt * 1.6})`); }
    }
    // Hora no lugar que a câmera olha: o sol nasce em momentos diferentes em cada ponto do mundo
    localHour() {
      const w = this.w, S = this.sim?.S; let h = this.hour; if (S && w.wrap) h += (this.near(S.cx * TS) - this.cam.x) / (w.W * TS) * -24;
      else if (S && w.form === 'plana') { const c = w.W / 2, a = Math.atan2(this.cam.y / TS - c, this.cam.x / TS - c), b = Math.atan2(S.cy - c, S.cx - c), d = Math.hypot(this.cam.x / TS - c, this.cam.y / TS - c) / c; let q = a - b; q = Math.atan2(Math.sin(q), Math.cos(q)); h -= q / (Math.PI * 2) * 24 * Math.min(1, d * 2.5); }
      return this.lh = ((h % 24) + 24) % 24;
    }
    darkness() { if (!this.daynight) return 0; let h = this.lh ?? this.hour; const D = this.dayShift || 0; h = h < 12 ? h - D : h + D; const d = this.dark0(h); return this.look === 'cyber' ? Math.max(.62, d) : d; }
    dark0(h) { return h < 5 || h > 21 ? 1 : h < 7 ? (7 - h) / 2 : h > 18.5 ? (h - 18.5) / 2.5 : 0; }
    drawNight(b, vw, vh, ox, oy, S, gov) {
      const d = this.darkness(); if (d <= .01) return; const n = this.n, dusk = d < 1; n.globalCompositeOperation = 'source-over'; n.clearRect(0, 0, vw, vh); n.fillStyle = dusk && this.lh > 12 ? `rgba(${lerp(150, 26, d) | 0},${lerp(60, 28, d) | 0},${lerp(80, 84, d) | 0},${.56 * d})` : `rgba(26,28,84,${.56 * d})`; n.fillRect(0, 0, vw, vh); n.globalCompositeOperation = 'destination-out';
      const lit = [], gl = (x, y, s, a) => { n.globalAlpha = a; n.drawImage(this.glow, x - s / 2 | 0, y - s / 2 | 0, s, s); };
      for (const sm of this.sims) for (const bd of sm.S.blds) { const S = sm.S, gov = S.gov; if (bd.p < 1 || bd.hp <= 0 || this.w.soft[this.w.i(bd.x, bd.y)]) continue; const X = this.near(bd.x * TS) - ox, Y = (bd.y + BLD[bd.t].size) * TS - oy; if (X < -90 || Y < -60 || X > vw + 90 || Y > vh + 110) continue; const sp = Sprites.building(bd.t, bd.lv, bd.gv || gov, bd.sty || this.as(sm, () => this.path)), fire = bd.t === 'center' && bd.lv < 2; if (S.era >= 6 && sm.energy.ratio < .5 && bd.lv > 5 && bd.id % 2) continue; if (fire) gl(X + 16, Y - 18, 190 + Math.sin(this.t * 7) * 6, 1); else if (sp.lights.length) { gl(X + BLD[bd.t].size * 8, Y - 14, 70 + bd.lv * 4, .85); lit.push([sp, X, Y, bd]); } }
      if (this.sim) for (const i of this.sim.fire.keys()) gl(this.near(i % this.w.W * TS) + 8 - ox, (i / this.w.W | 0) * TS + 4 - oy, 90, 1);
      n.globalAlpha = 1; b.drawImage(this.nc, 0, 0); for (const [sp, X, Y, bd] of lit) for (let k = 0; k < sp.lights.length; k++) { const [x, y, w, h, col] = sp.lights[k]; if (d < .4 || (!col && hash2(bd.id, k, this.hour > 12 ? 1 : 2) < .28)) continue; b.fillStyle = col || (this.look === 'cyber' ? ['#ffb0e8', '#a0f8ff', '#ffe890'][(bd.id + k) % 3] : bd.lv >= 8 ? '#d0fcff' : '#ffdf80'); b.fillRect(X + x | 0, Y + y | 0, w, h); }
      if (S && S.era < 6) { b.fillStyle = '#f4ff9c'; for (let k = 0; k < 26; k++) { const X = ((hash2(k, 21) * vw + Math.sin(this.t * .7 + k) * 18 - ox) % vw + vw) % vw, Y = ((hash2(k, 22) * vh + Math.cos(this.t * .5 + k * 2) * 14 - oy) % vh + vh) % vh; if (Math.sin(this.t * 2 + k * 3) > .2) b.fillRect(X | 0, Y | 0, 1, 1); } }
    }
    bracket(b, x, y, w, h, c) { const p = (this.t * 3 | 0) % 2; x -= 1 + p; y -= 1 + p; w += 2 + 2 * p; h += 2 + 2 * p; for (const [o, col] of [[1, SS_INK], [0, c]]) { b.fillStyle = col; for (const [u, v, s, q] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { b.fillRect(s > 0 ? u : u - 6, (q > 0 ? v : v - 2) + o, 6, 2); b.fillRect(s > 0 ? u : u - 2, (q > 0 ? v : v - 6) + o, 2, 6); } } }
    drawSel(b, ox, oy) { const s = this.sel; if (s.type === 'b') { const d = this.who(s.id)?.byId.get(s.id); if (!d) { this.sel = null; return; } const z = BLD[d.t].size * TS; this.bracket(b, this.near(d.x * TS) - ox, d.y * TS - oy, z, z, '#fff'); } else if (s.type === 'p') { const a = this.actors.get(s.id); if (!a) { this.sel = null; return; } const h = a.inside && a.sm.byId.get(a.inside); if (h) this.bracket(b, this.near(h.x * TS) - ox, h.y * TS - oy, 32, 32, '#f8d860'); else this.bracket(b, Math.round(this.near(a.x)) - 8 - ox, Math.round(a.y) - 16 - oy, 16, 18, '#f8d860'); if (s.follow) { this.cam.x += (this.near(a.x) - this.cam.x) * .08; this.cam.y += (a.y - this.cam.y) * .08; this.clampCam(); } } else this.bracket(b, this.near(s.x * TS) - ox, s.y * TS - oy, TS, TS, '#fff'); }
    drawUi(b, ox, oy, u) {
      if (u.brush && u.hover) { const r = u.brush; b.fillStyle = u.color || 'rgba(255,255,255,.35)'; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + 1) b.fillRect(this.near((u.hover.x + x) * TS) - ox, (u.hover.y + y) * TS - oy, TS, TS); }
      if (u.tile && u.hover) this.bracket(b, this.near(u.hover.x * TS) - ox, u.hover.y * TS - oy, TS * (u.tile || 1), TS * (u.tile || 1), u.ok === false ? '#f06050' : '#fff');
      if (u.site) { const X = this.near(u.site.x * TS) - ox, Y = u.site.y * TS - oy; b.strokeStyle = 'rgba(255,244,200,.8)'; b.lineWidth = 2; b.setLineDash([6, 6]); b.lineDashOffset = -this.t * 8; b.beginPath(); b.arc(X + 16, Y + 16, 11 * TS, 0, 7); b.stroke(); b.setLineDash([]); this.bracket(b, X, Y, 32, 32, '#f8d860'); b.drawImage(Sprites.building('center', 0, 'bando').c, X - Sprites.PAD, Y + 32 - Sprites.HMAX + 3); b.drawImage(Sprites.flame((this.t * 8 | 0) % 4), X + 8, Y); }
    }
    tagRGB(t) { if (t >= SS.TRIBE_TAG) { const q = this.sim?.planet?.tribeAt(t); return q ? rgb(q.c) : [180, 170, 150]; } const c = this.tagC ||= new Map(), k = c.get(t); if (k && k.s.S.color === k.c) return k.v; const s = this.sims.find(s => s.S.tag === t); if (s) { const v = rgb(s.S.color || '#e85446'); c.set(t, { s, c: s.S.color, v }); return v; } return s ? (s.rgb ||= rgb(s.S.color || '#e85446')) : [232, 84, 70]; }
    // Marcos de fronteira entre povos
    // Camada política: 4 pixels por tile, com a cor de cada povo por dentro e uma linha forte na fronteira. Refeita só quando o território muda.
    politLayer() {
      const w = this.w, W = w.W, H = w.H, p = this.pol ||= { cv: document.createElement('canvas'), t: -9 }; if (p.own === w.own && p.n === this.sims.length) return p.cv; if (p.w === w && this.t - p.t < 1.6) return p.cv; p.own = w.own; p.w = w; p.t = this.t; p.n = this.sims.length; if (p.cv.width !== W * 4 || p.cv.height !== H * 4) { p.cv.width = W * 4; p.cv.height = H * 4; }
      const x = p.cv.getContext('2d'), im = x.createImageData(W * 4, H * 4), d = new Uint32Array(im.data.buffer), col = {}, at = (X, Y) => w.inb(X, Y) ? w.own[w.i(X, Y)] : 0, C = t => col[t] ||= (c => ({ f: (62 << 24) | (c[2] << 16) | (c[1] << 8) | c[0], g: (118 << 24) | (c[2] << 16) | (c[1] << 8) | c[0], l: (255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0] }))(this.tagRGB(t)), INK = (235 << 24) | (0x33 << 16) | (0x1d << 8) | 0x2b;
      for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) { const o = w.own[y * W + X]; if (!o) continue; const c = C(o), L = at(X - 1, y) !== o, R = at(X + 1, y) !== o, U = at(X, y - 1) !== o, D = at(X, y + 1) !== o, edge = L || R || U || D, q = (y * 4) * W * 4 + X * 4; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const e0 = (L && i === 0) || (R && i === 3) || (U && j === 0) || (D && j === 3), e1 = (L && i === 1) || (R && i === 2) || (U && j === 1) || (D && j === 2); d[q + j * W * 4 + i] = e0 ? INK : e1 ? c.l : edge ? c.g : c.f; } }
      x.putImageData(im, 0, 0); return p.cv;
    }
    // polit: 0 sem cores, 1 suave, 2 mapa político
    drawPolit(c, ox, oy, z) {
      if (!this.polit || !this.sims.length) return; const cv = this.politLayer(), w = this.w, L = w.W * TS, VW = c.canvas.width / z, VH = c.canvas.height / z, y0 = Math.max(0, Math.floor(oy / TS)), y1 = Math.min(w.H, Math.ceil((oy + VH) / TS)), lo = w.wrap ? Math.round(this.cam.x - L / 2) : 0, hi = lo + L; if (y1 <= y0) return; c.save(); c.imageSmoothingEnabled = false; c.globalAlpha = this.polit > 1 ? 1 : .62;
      for (const k of w.wrap ? [-1, 0, 1] : [0]) { const x0 = Math.floor(Math.max(ox, lo, k * L) / TS), x1 = Math.ceil(Math.min(ox + VW, hi, (k + 1) * L) / TS); if (x1 <= x0) continue; const n = x1 - x0, m = y1 - y0; for (let t = 0; t < (this.polit > 1 ? 2 : 1); t++) c.drawImage(cv, (x0 - k * w.W) * 4, y0 * 4, n * 4, m * 4, (x0 * TS - ox) * z, (y0 * TS - oy) * z, n * TS * z, m * TS * z); } c.restore();
    }
    // Nome e bandeira sobre cada cidade que aparece na tela
    drawNames(cxp, cyp, z) { if (!this.names || !this.sim || !this.polit) return; const c = this.cx, s = Math.max(2, Math.round(this.dpr * 2 * (SS.Screen?.u || 1))); this.marks = this.sims.map(m => [m, (this.near(m.S.cx * TS + 16) - cxp) * z / s, ((m.S.cy * TS - (z >= 2 ? 34 : 14)) - cyp) * z / s]).filter(q => q[1] * s > -120 && q[1] * s < this.cv.width + 40 && q[2] * s > 0 && q[2] * s < this.cv.height + 60); this.orbitLabel(c, { s }); }
    tileRGB(i) { const w = this.w; let c = PAL[w.terr[i]][w.temp[i] < 40 && w.form !== 'regional' ? 3 : 1][1]; if (w.tree[i]) c = [60, 130, 66]; if (w.road[i]) c = [222, 190, 140]; if (w.wall[i]) c = [120, 112, 132]; if (w.bld[i]) c = w.soft[i] ? [226, 190, 90] : this.tagRGB(w.own[i]); if (w.volc.length && w.terr[i] === T.PEAK && w.volc.includes(i)) c = [255, 96, 32]; if (this.sim?.fire.has(i)) c = [255, 160, 40]; const o = w.own[i]; if (o && this.polit && !w.bld[i]) { const t = this.tagRGB(o), W = w.W, x = i % W, O = w.own, e = (x < W - 1 && O[i + 1] !== o) || (x > 0 && O[i - 1] !== o) || (i + W < w.n && O[i + W] !== o) || (i >= W && O[i - W] !== o), k = e ? .92 : this.polit > 1 ? .68 : .42; c = [lerp(c[0], t[0], k), lerp(c[1], t[1], k), lerp(c[2], t[2], k)]; } const p = Math.min(.6, w.poll[i] / 90); return p ? [lerp(c[0], 100, p), lerp(c[1], 84, p), lerp(c[2], 70, p)] : c; }
    minimap(ctx, S, bare) { // 1 pixel por tile; bare = sem a moldura da câmera
      const w = this.w, im = ctx.createImageData(w.W, w.H), d = im.data, troops = () => { for (const c of this.sim?.planet?.camps || []) { const s = this.sim.planet.byTag(c.a), p = s && this.campAt(c, 0); if (p && (s === this.sim || c.t === this.sim.S.tag || this.sim.S.watch || this.sim.planet.known(this.sim, s))) { const x = Math.round(p.x / TS), y = Math.round(p.y / TS); ctx.fillStyle = '#2b1d33'; ctx.fillRect(x - 2, y - 2, 5, 5); ctx.fillStyle = s.S.color; ctx.fillRect(x - 1, y - 1, 3, 3); } } }; for (let i = 0; i < w.n; i++) { const c = this.tileRGB(i), o = i * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; } ctx.putImageData(im, 0, 0); troops();
      const vw = this.cv.width / this.cam.z / TS, vh = this.cv.height / this.cam.z / TS; if (this.orbit || bare) return; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; for (const o of w.wrap ? [-w.W, 0, w.W] : [0]) ctx.strokeRect(Math.round(this.cam.x / TS - vw / 2) + o + .5, Math.round(this.cam.y / TS - vh / 2) + .5, Math.round(vw), Math.round(vh));
    }
  }
  const SS_INK = '#2b1d33';
  Object.assign(SS, { Renderer, TS });
})();
