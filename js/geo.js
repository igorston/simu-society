/* Geografia procedural. A mesma semente sempre gera o mesmo mundo, e todo mundo segue as mesmas regras:
   placas -> relevo -> nível do mar -> temperatura -> ventos e chuva -> biomas -> rios e lagos -> minérios. */
var SS = globalThis.SS || (globalThis.SS = {});
(() => {
  const { clamp, lerp, fbm, vnoise, hash2, Rng, World, T, R, TFERT, D4 } = SS;

  /* Corpos de terra: continente é massa grande, ilha é o resto. A régua é relativa: pelo menos 1,6% do mapa e um quarto do maior corpo.
     land(i) diz o que é terra. Rios e lagos fazem parte do corpo em que correm; gelo sobre o mar não é terra. */
  function split(w, land) {
    const { W, n, wrap } = w, id = new Int32Array(n).fill(-1), all = []; for (let i = 0; i < n; i++) { if (id[i] >= 0 || !land(i)) continue; const q = [i], k = all.length; id[i] = k; for (let h = 0; h < q.length; h++) { const c = q[h], x = c % W; for (let a = 0; a < 4; a++) { const j = a === 0 ? (x < W - 1 ? c + 1 : wrap ? c - W + 1 : -1) : a === 1 ? (x ? c - 1 : wrap ? c + W - 1 : -1) : a === 2 ? c + W : c - W; if (j >= 0 && j < n && id[j] < 0 && land(j)) { id[j] = k; q.push(j); } } } all.push({ k, n: q.length }); }
    const top = all.reduce((a, b) => Math.max(a, b.n), 0), min = Math.max(n * .016, top * .25), big = new Set(all.filter(b => b.n >= min).map(b => b.k)); return { id, big, edge: all.filter(b => b.n > min * .78 && b.n < min * 1.3).length, conts: all.filter(b => big.has(b.k)).sort((a, b) => b.n - a.n), isles: all.filter(b => !big.has(b.k) && b.n > 2) };
  }
  const iced = (w, i) => w.form !== 'regional' && ((w.terr[i] === T.TUNDRA && w.temp[i] === 10) || (w.terr[i] === T.PEAK && w.temp[i] === 8)); // calota e muralha de gelo
  World.prototype.lands = function () { if (this._ld?.v !== this.version) this._ld = { v: this.version, ...split(this, i => this.terr[i] <= T.SHALLOW ? this.fresh[i] === 1 : this.terr[i] !== T.VOID && !iced(this, i)) }; return this._ld; };
  World.prototype.landName = function (i) { const L = this.lands(), k = L.id[i]; return k < 0 ? (iced(this, i) ? 'gelo sobre o mar' : '') : L.big.has(k) ? 'continente' : 'ilha'; };
  // Quantos continentes cabem em cada tamanho de mapa
  const MAXC = { 64: 4, 96: 5, 128: 6, 256: 8 }, TRIES = 14;
  const make = function (o) {
    const opt = { ...SS.WORLD_DEFAULTS, ...o }, W = SS.WORLD_SIZES[opt.size] || 96, H = W, w = new World(W, H, opt.form), n = w.n, ball = w.wrap, flat = opt.form === 'plana', shape = opt.shape;
    const seed = SS.hashStr(String(opt.seed)) % 1e6, tr = o._tr || 0, rng = new Rng(seed * 7 + 11 + tr * 7919), want = shape === 'continentes' && +opt.conts ? clamp(Math.round(+opt.conts), 2, MAXC[W] || 5) : 0;
    // No planeta esférico o ruído fecha a volta: a frequência cabe um número inteiro de vezes na largura
    const noise = (x, y, f, s, oct) => { if (!ball) return fbm(x * f, y * f, s, oct); const p = Math.max(2, Math.round(W * f)), g = p / W; return fbm(x * g, y * g, s, oct, p); };
    const inside = new Uint8Array(n).fill(1), R0 = W / 2 - 4; if (flat) for (let i = 0; i < n; i++) if (Math.hypot(i % W - (W - 1) / 2, (i / W | 0) - (H - 1) / 2) > R0) inside[i] = 0;

    /* 1. Placas tectônicas: centro, tipo (continental ou oceânica) e direção do movimento */
    const count = Math.round({ 64: 7, 96: 9, 128: 12, 256: 20 }[W] || 9), plates = [], dx = (a, b) => { let d = a - b; if (ball) { if (d > .5) d -= 1; if (d < -.5) d += 1; } return d; };
    for (let t = 0, gap = .75 / Math.sqrt(count); plates.length < count; t++) { if (t % 40 === 39) gap *= .93; const p = { u: rng.next(), v: rng.next(), a: rng.range(0, 6.283), s: rng.range(.4, 1) }; if (plates.every(q => Math.hypot(dx(p.u, q.u), p.v - q.v) > gap)) plates.push(p); }
    for (const p of plates) { p.vx = Math.cos(p.a) * p.s; p.vy = Math.sin(p.a) * p.s; p.c = Math.hypot(p.u - .5, p.v - .5); p.land = 0; }
    let cores = null; const byC = [...plates].sort((a, b) => a.c - b.c), pick = (l, k) => l.slice(0, k).forEach(p => p.land = 1);
    if (shape === 'continente') pick(byC, Math.ceil(count * .4)); else if (shape === 'pangeia') pick(byC, Math.ceil(count * .72)); else if (shape === 'lagos') pick(byC, count);
    else if (shape === 'costa') pick([...plates].sort((a, b) => b.u - a.u), Math.ceil(count * .5)); else if (shape === 'arquipelago') plates.forEach((p, i) => p.land = i % 4 === 0 ? .55 : .25);
    else { // vários continentes: placas de terra longe umas das outras
      const k = want || (W >= 256 ? 7 : W >= 128 ? 4 : 3), l0 = flat ? plates.filter(p => p.c < .4) : ball ? plates.filter(p => Math.abs(p.v - .5) < .4) : plates.filter(p => Math.abs(p.u - .5) < .42 && Math.abs(p.v - .5) < .42), l = l0.length >= k ? l0 : [...plates].sort((a, b) => a.c - b.c).slice(0, k + 1), got = [l[Math.floor(rng.next() * l.length)] || plates[0]];
      while (got.length < Math.min(k, l.length)) { let b = null, bd = -1; for (const p of l) if (!got.includes(p)) { const d = Math.min(...got.map(q => Math.hypot(dx(p.u, q.u), p.v - q.v))); if (d > bd) { bd = d; b = p; } } got.push(b); } got.forEach(p => p.land = 1); cores = got;
    }

    /* 2. Relevo: continentes altos, fundos oceânicos baixos e o que acontece nas divisas */
    const elev = new Float32Array(n), conv = new Float32Array(n), /* força da divisa entre placas, colidindo ou se afastando */ soft = shape === 'continentes' ? .05 : .075;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, u = (x + .5) / W + (noise(x, y, .045, seed + 90, 4) - .5) * .3, v = (y + .5) / H + (noise(x, y, .045, seed + 140, 4) - .5) * .3;
      let A = null, B = null, a = 9, b = 9, sw = 0, sl = 0; for (const p of plates) { const d = Math.hypot(dx(u, p.u), v - p.v); if (d < a) { B = A; b = a; A = p; a = d; } else if (d < b) { B = p; b = d; } }
      for (const p of plates) { const k = Math.exp(-(Math.hypot(dx(u, p.u), v - p.v) - a) / soft); sw += k; sl += k * p.land; }
      const land = sl / sw, edge = Math.exp(-(((b - a) / .055) ** 2)); let nx = dx(B.u, A.u), ny = B.v - A.v; const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
      const c = (A.vx - B.vx) * nx + (A.vy - B.vy) * ny; // > 0: as placas colidem; < 0: se afastam
      const rough = noise(x, y, .075, seed, 5) - .5, ridge = 1 - Math.abs(noise(x, y, .09, seed + 40, 4) - .5) * 4; let e = land * .62 + rough * (shape === 'arquipelago' ? .95 : .55);
      if (c > 0) e += edge * c * (A.land > .5 && B.land > .5 ? .5 : A.land > .5 ? .42 : B.land > .5 ? -.1 : .3) * (.65 + ridge * .5); // cordilheira, cadeia costeira, fossa ou arco de ilhas
      else e += edge * c * (A.land > .5 ? .22 : -.07); // vale de rifte ou dorsal submersa
      if (shape === 'lagos') e = (noise(x, y, .05, seed + 60, 3) - .5) * 1.3 + rough * .25 + Math.max(0, c) * edge * .35; // bacias espalhadas
      if (shape === 'arquipelago') e = (noise(x, y, .12, seed + 60, 4) - .5) * 1.15 + land * .2 + Math.max(0, c) * edge * .4; // arcos de ilhas
      if (cores) { let p = 9, q = 9; for (const k of cores) { const d = Math.hypot(dx(u, k.u), v - k.v); if (d < p) { q = p; p = d; } else if (d < q) q = d; } e = e * .75 + Math.min(.42, (q - p) * 2.4) - p * .55 - Math.max(0, 1 - (q - p) / .06) * .9; } // mar aberto entre os continentes
      if (!ball && !flat && shape !== 'lagos' && shape !== 'costa') { const q = Math.max(Math.abs((x + .5) / W - .5), Math.abs((y + .5) / H - .5)) * 2; e -= Math.max(0, q - .74) * 2; }
      if (ball) { const q = Math.abs((y + .5) / H - .5) * 2; e -= Math.max(0, q - .78) * 1.8; } if (flat) { const q = Math.hypot(x - W / 2, y - H / 2) / (W / 2); e -= Math.max(0, q - .72) * 2; }
      elev[i] = e; conv[i] = Math.max(0, c) * edge; w.fault[i] = clamp(Math.abs(c) * edge * 210, 0, 255);
    }

    /* 3. Nível do mar e faixas de altura, por proporção: "água 45" cobre mais ou menos 45% */
    const cells = []; for (let i = 0; i < n; i++) if (inside[i]) cells.push(elev[i]); cells.sort((a, b) => a - b);
    const sea = cells[Math.floor(clamp(opt.water / 100 * (shape === 'arquipelago' ? 1.5 : cores ? 1.2 : 1), .03, .85) * (cells.length - 1))], land = cells.filter(e => e > sea), at = q => land[Math.floor(clamp(1 - q, 0, 1) * (land.length - 1))], m = opt.mount / 100, hPeak = at(m * .045), hMount = at(m * .22), hHill = at(m * .5 + .02), low = cells[Math.floor(cells.findIndex(e => e > sea) * .62)] ?? sea, top = land[land.length - 1] || sea + 1;
    // Pediu-se um número de continentes: confere antes de seguir. Ilha não conta. Se não deu, as placas são sorteadas de novo.
    if (want && !o._end) { const q = split(w, i => inside[i] && elev[i] > sea), miss = Math.abs(q.conts.length - want) + q.edge * .4 /* corpo no limite entre ilha e continente: melhor sortear de novo */, best = o._best && o._best.miss <= miss ? o._best : { miss, tr }; if (miss && tr < TRIES) return make({ ...o, _tr: tr + 1, _best: best }); if (miss) return make({ ...o, _tr: best.tr, _end: 1 }); }
    const alt = i => clamp((elev[i] - sea) / Math.max(.01, top - sea), 0, 1);

    /* 4. Temperatura: latitude e altitude */
    const planet = ball || flat, temp = new Float32Array(n), absLat = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i % W, y = i / W | 0, la = planet ? 1 - w.place(x, y).lat : .92 - y / H * .86; absLat[i] = la; temp[i] = clamp(.98 - la * .98 + (opt.temp - 50) / 100 * .9 + (noise(x, y, .06, seed + 300, 3) - .5) * .22 - alt(i) * .34, 0, 1); }

    /* 5. Ventos e chuva: o ar recolhe umidade no mar e a perde em terra, sobretudo ao subir montanhas.
          Alísios sopram para oeste nos trópicos, ventos de oeste nas zonas temperadas, polares para oeste. */
    let wet = new Float32Array(n); const turns = ball ? 2 : 1;
    for (let y = 0; y < H; y++) { const la = absLat[y * W + (W >> 1)], dir = la < .36 ? -1 : la < .7 ? 1 : -1; let air = .55; for (let k = 0; k < W * turns; k++) { const x = dir > 0 ? k % W : W - 1 - (k % W), i = y * W + x, j = w.i(clamp(x - dir, ball ? -1 : 0, ball ? W : W - 1), y); if (elev[i] <= sea) { air = Math.min(1, air + .075 * (.45 + temp[i])); wet[i] = air; } else { const up = Math.max(0, alt(i) - alt(j)), rain = air * (.017 * 96 / W + up * 1.7); air = Math.max(.05, air - rain + .009 * 96 / W); wet[i] = clamp(air * .8 + rain * 3.5, 0, 1); } } }
    for (let t = 0; t < 4; t++) { const q = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i % W, y = i / W | 0; let s = wet[i] * 2, c = 2; for (const [a, b] of D4) if (w.inb(x + a, y + b)) { s += wet[w.i(x + a, y + b)]; c++; } q[i] = s / c; } wet = q; }
    // Equador chuvoso e faixas secas ao redor dos trópicos
    for (let i = 0; i < n; i++) { const la = absLat[i], x = i % W, y = i / W | 0; wet[i] = clamp(wet[i] * 1.05 + .16 * Math.exp(-((la / .14) ** 2)) - .2 * Math.exp(-(((la - .34) / .1) ** 2)) + (noise(x, y, .07, seed + 500, 3) - .5) * .4 + (opt.rain - 50) / 100 * .8, 0, 1); }

    /* 6. Biomas */
    for (let i = 0; i < n; i++) {
      const e = elev[i], t = temp[i], r = wet[i]; let k;
      if (e <= sea) k = e <= low ? T.DEEP : T.SHALLOW; else if (e > hPeak && m > .02) k = T.PEAK; else if (e > hMount && m > .02) k = T.MOUNTAIN; else if (e > hHill) k = T.HILL; else if (t < .17) k = T.TUNDRA; else if (t > .55 && r < .25) k = T.SAND; else if (r < .36) k = T.MEADOW; else if (r > .8 && alt(i) < .16) k = T.SWAMP; else k = T.GRASS;
      w.terr[i] = k; w.temp[i] = t * 255;
    }
    // Plataforma continental: a água rasa acompanha a costa, e há praias onde a terra é baixa
    const near = (i, f) => D4.some(([a, b]) => w.inb(i % W + a, (i / W | 0) + b) && f(w.terr[w.i(i % W + a, (i / W | 0) + b)])), t0 = w.terr.slice();
    for (let i = 0; i < n; i++) if (t0[i] === T.DEEP && near(i, t => t > T.SHALLOW)) w.terr[i] = T.SHALLOW;
    for (let i = 0; i < n; i++) if (t0[i] >= T.MEADOW && t0[i] <= T.SWAMP && alt(i) < .2 && w.temp[i] > 55 && near(i, t => t <= T.SHALLOW) && hash2(i % W >> 1, i / W >> 1, seed) < .72) w.terr[i] = T.SAND;
    if (planet) w.shapePlanet(seed);

    /* 7. Rios e lagos: a água de cada tile desce até o mar; onde muita água se junta, há um rio */
    rivers(w, elev, wet, sea, opt);

    /* 8. Solo, florestas e recursos conforme a geologia */
    const den = opt.trees / 100;
    for (let i = 0; i < n; i++) {
      const k = w.terr[i], x = i % W, y = i / W | 0; w.fert[i] = clamp(TFERT[k] * (.6 + wet[i] * .6) + (k > T.SHALLOW && k < T.MOUNTAIN ? conv[i] * 60 : 0), 0, 255); if (k > T.SHALLOW && k < T.HILL && near(i, t => t === T.SHALLOW)) w.fert[i] = Math.min(255, w.fert[i] + 25);
      if (k < T.SAND || k > T.HILL) continue; const f = noise(x, y, .11, seed + 700, 4), want = f + (wet[i] - .42) * .5 + (den - .5) * .62 + .035 - (k === T.SAND ? .22 : k === T.MEADOW ? .05 : k === T.HILL ? .04 : 0) - (k === T.TUNDRA ? .12 : 0); if (w.temp[i] < 30) continue; // no gelo nada cresce
      
      if (want > .56 && hash2(x, y, seed) < .93) w.tree[i] = want > .68 ? 3 : want > .61 ? 2 : 1; else if (hash2(x, y, seed + 1) < .05 * den) w.tree[i] = 1 + (hash2(x, y, seed + 2) * 3 | 0);
    }
    w.scatter(opt, rng, { conv, wet, alt });
    // Vulcões nascem onde as placas colidem, de preferência perto do mar, e longe uns dos outros
    const cand = []; for (let i = 0; i < n; i++) if (conv[i] > .25 && w.terr[i] >= T.HILL && w.terr[i] <= T.PEAK && i % W > 1 && i % W < W - 2 && (i / W | 0) > 2 && (i / W | 0) < H - 3 && (!flat || w.place(i % W, i / W | 0).r < .85)) cand.push([conv[i] + (1 - alt(i)) * .3 + hash2(i % W, i / W | 0, seed + 7) * .5, i]);
    cand.sort((a, b) => b[0] - a[0]); const max = { 64: 2, 96: 3, 128: 4, 256: 10 }[W] || 3; for (const [, i] of cand) { if (w.volc.length >= max) break; if (w.volc.every(j => Math.hypot(i % W - j % W, (i / W | 0) - (j / W | 0)) > W * .13 + 6)) { w.volc.push(i); w.terr[i] = T.PEAK; w.tree[i] = 0; w.res[i] = 0; } }
    return w;
  };
  World.generate = o => make(o); World.maxConts = size => MAXC[SS.WORLD_SIZES[size] || 96] || 5;

  // Inunda a partir do mar (da cota mais baixa para a mais alta): cada tile aprende para onde escorre. Assim nenhum rio sobe nem morre no meio da terra.
  function rivers(w, elev, wet, sea, opt) {
    const { W, n, terr } = w, to = new Int32Array(n).fill(-1), fill = Float32Array.from(elev), seen = new Uint8Array(n), heap = new SS.Heap(), order = [];
    for (let i = 0; i < n; i++) if (terr[i] <= T.SHALLOW || terr[i] === T.VOID) { seen[i] = 1; if (terr[i] !== T.VOID) heap.push(i, elev[i]); }
    while (heap.size) { const c = heap.pop(); if (terr[c] > T.SHALLOW) order.push(c); const cx = c % W, cy = c / W | 0; for (const [a, b] of D4) { if (!w.inb(cx + a, cy + b)) continue; const i = w.i(cx + a, cy + b); if (seen[i]) continue; seen[i] = 1; to[i] = c; fill[i] = Math.max(elev[i], fill[c] + 1e-5); heap.push(i, fill[i] + hash2(cx + a, cy + b, 9) * .012); } }
    const flow = new Float32Array(n); for (let k = order.length - 1; k >= 0; k--) { const i = order[k]; flow[i] += wet[i] ** 1.5 + (terr[i] >= T.MOUNTAIN ? .35 : 0); if (to[i] >= 0) flow[to[i]] += flow[i]; }
    const sum = order.length, min = lerp(46, 13, opt.rain / 100) * clamp(Math.sqrt(sum / 4500), .55, 1.7), ice = i => w.temp[i] < 26, wetTile = [];
    for (const i of order) { if (ice(i)) continue; if (flow[i] > min) wetTile.push(i); else if (fill[i] - elev[i] > .045 && wet[i] > .3) wetTile.push(i); }
    for (const i of wetTile) terr[i] = T.SHALLOW;
    for (const i of wetTile) for (const [a, b] of D4) { const x = i % W + a, y = (i / W | 0) + b; if (!w.inb(x, y)) continue; const j = w.i(x, y); if ((terr[j] === T.SAND || terr[j] === T.MEADOW) && elev[j] > sea && w.temp[j] > 45) terr[j] = T.GRASS; }
    for (const i of wetTile) w.fresh[i] = 1; w.sortWater();
    w.flowTo = to; w.riverTiles = wetTile; // usados pelos testes
  }
})();
