/* Caça: manadas vivem no mapa, andam, se reproduzem, fogem das cidades e podem sumir. São as mesmas para todos os povos. */
var SS = globalThis.SS || (globalThis.SS = {});
(() => {
  const { Sim, World, FAUNA, TECHS, T, Rng, clamp, hashStr } = SS, P = Sim.prototype, WP = World.prototype, baseApply = P.applyEff, KEYS = Object.keys(FAUNA);

  /* ---------- fauna do mundo ---------- */
  Object.assign(WP, {
    wildOk(i) { const t = this.terr[i]; return t >= T.SAND && t <= T.HILL && !this.bld[i]; },
    // Uma manada para cada tanto de terra, cada espécie no seu ambiente
    spawnHerds(seed) {
      const rng = new Rng(hashStr('fauna' + seed)), land = []; for (let i = 0; i < this.n; i++) if (this.wildOk(i)) land.push(i); this.herds = []; const n = Math.round(land.length / 78);
      for (let k = 0, t = 0; k < n && t < n * 8; t++) { const i = rng.pick(land), o = this.suits(i); if (!o.length || this.herds.some(h => Math.abs(h.x - i % this.W) + Math.abs(h.y - (i / this.W | 0)) < 5)) continue; this.addHerd(rng.weighted(o, q => FAUNA[q].w), i, rng.range(.7, 1)); k++; }
      this.herd0 = this.herds.length;
    },
    suits(i) { return KEYS.filter(k => FAUNA[k].ok(this.terr[i], this.temp[i], this.tree[i])); },
    addHerd(k, i, f) { const x = i % this.W, y = i / this.W | 0, h = { k, x, y, hx: x, hy: y, n: Math.round(FAUNA[k].cap * f) }; this.herds.push(h); return h; },
    // Quanto o entorno sustenta: mata e campo ajudam, casas e estradas atrapalham
    habitat(h) { let g = 0, n = 0, v = 0; for (let y = -4; y <= 4; y += 2) for (let x = -4; x <= 4; x += 2) { if (!this.inb(h.x + x, h.y + y)) continue; const i = this.i(h.x + x, h.y + y); n++; if (this.tree[i] || this.fert[i] > 15) v++; if (this.wildOk(i) && !this.road[i]) g += this.poll[i] > 30 ? .4 : 1; } return n ? g / n * Math.min(1, v / n * 2) - (v ? 0 : .17) : 0; }, // sem pasto não há manada
    // Uma vez por mês
    faunaTick(rng, { cal = -12000, care = 0, season = 0 } = {}) {
      const gone = [], warm = clamp((cal + 10500) / 5000, 0, 1); if (!this.herds) return gone;
      for (const h of this.herds) {
        const F = FAUNA[h.k], K = F.cap * (.15 + .85 * this.habitat(h)) * (h.k === 'mamute' ? 1 - warm * .72 : 1); // o fim da Era do Gelo encolhe o mundo dos mamutes
        h.n += Math.max(-.08 * h.n, F.r * (1 + care * .6) * h.n * (1 - h.n / K)); if (h.n < F.cap * .055) { gone.push(h); continue; }
        // Anda em volta de casa e migra com as estações
        const ty = h.hy + (season === 3 ? 3 : season === 1 ? -3 : 0), dx = Math.sign(h.hx - h.x) * (rng.chance(Math.abs(h.hx - h.x) / 9) ? 1 : 0) + rng.int(-1, 1), dy = Math.sign(ty - h.y) * (rng.chance(Math.abs(ty - h.y) / 7) ? 1 : 0) + rng.int(-1, 1), x = h.x + dx, y = h.y + dy;
        if (this.inb(x, y)) { const i = this.i(x, y); if (this.wildOk(i) && !this.road[i]) { h.x = i % this.W; h.y = y; } }
        const here = this.i(h.x, h.y); if (this.own[here] || !this.wildOk(here)) { for (let t = 0; t < 6; t++) { const a = h.x + rng.int(-5, 5), b = h.y + rng.int(-5, 5); if (!this.inb(a, b)) continue; const i = this.i(a, b); if (this.wildOk(i) && (!this.own[i] || !this.wildOk(here))) { h.x = i % this.W; h.y = b; if (rng.chance(.3)) { h.hx = h.x; h.hy = b; } break; } } }
      }
      if (gone.length) this.herds = this.herds.filter(h => !gone.includes(h));
      // Manadas fartas se dividem e ocupam de volta a terra vazia
      if (this.herds.length < this.herd0 && this.herds.length && rng.chance(.12 + care * .25)) { const m = rng.pick(this.herds), F = FAUNA[m.k]; if (m.n > F.cap * .72) { const x = m.x + rng.int(-14, 14), y = m.y + rng.int(-14, 14); if (this.inb(x, y)) { const i = this.i(x, y); if (this.wildOk(i) && !this.own[i] && this.suits(i).includes(m.k)) { m.n *= .7; this.addHerd(m.k, i, .3); } } } }
      return gone;
    },
  });
  const gen = World.generate; World.generate = function (o) { const w = gen.call(World, o); w.spawnHerds(o.seed); return w; };
  const ser = WP.serialize; WP.serialize = function () { const o = ser.call(this); if (this.herds) { o.herds = this.herds.map(h => [h.k, h.x, h.y, h.hx, h.hy, Math.round(h.n)]); o.herd0 = this.herd0; } return o; };
  const des = World.deserialize; World.deserialize = function (o) { const w = des.call(World, o); if (o.herds) { w.herds = o.herds.map(([k, x, y, hx, hy, n]) => ({ k, x, y, hx, hy, n })); w.herd0 = o.herd0; } else w.spawnHerds(o.W + 'x' + w.terr.reduce((a, b) => a + b, 0)); return w; };
  const rec = WP.recenter; WP.recenter = function (x) { const to = rec.call(this, x); if (this.wrap && this.herds) for (const h of this.herds) for (const k of ['x', 'hx']) h[k] = (((h[k] + to - x) % this.W) + this.W) % this.W; return to; };

  /* ---------- caça de cada povo ---------- */
  Object.assign(P, {
    // Quem chega de um mundo salvo já conhece o que as eras passadas ensinaram
    initHunt(loaded) { const S = this.S; S.hunt ||= { rule: 'livre', pelts: 0, got: 0, full: 1, big: '', lost: [] }; if (!S.br) { S.br = { caca: { id: null, p: 0 }, guerra: { id: null, p: 0 } }; if (loaded) for (const t of Object.values(TECHS)) if (t.branch && t.era < S.era) S.techs[t.id] ??= S.month; } if (!this.w.herds) this.w.spawnHerds(S.name); if (!loaded) this.baitHerds(); },
    // Ninguém acende a primeira fogueira longe da caça: garante manadas por perto
    baitHerds() { const { S, w, rng } = this; let n = w.herds.filter(h => Math.hypot(h.x - S.cx, h.y - S.cy) < 16).length; for (let t = 0; t < 90 && n < 5; t++) { const x = S.cx + rng.int(-14, 14), y = S.cy + rng.int(-14, 14), d = Math.hypot(x - S.cx, y - S.cy); if (d < 8 || !w.inb(x, y)) continue; const i = w.i(x, y), o = w.wildOk(i) ? w.suits(i) : []; if (o.length) { w.addHerd(rng.weighted(o, q => SS.FAUNA[q].w), i, rng.range(.75, 1)); w.herd0++; n++; } } },
    huntRange() { const K = this.S.techs; return 17 + (K.caes != null ? 3 : 0) + (K.montada != null ? 4 : 0) + Math.min(4, this.S.era); },
    huntAccess(h) { const F = FAUNA[h.k], K = this.S.techs; return F.need && K[F.need] == null ? .18 : h.k === 'lebre' && K.armadilhas == null ? .6 : 1; },
    // Manadas ao alcance, com quanto dá para tirar de cada uma
    surveyGame() {
      const { S, w } = this, R = this.huntRange(), L = []; let game = 0, full = 0, big = ''; for (const h of w.herds || []) {
        let dx = h.x - S.cx; if (w.wrap) dx = ((dx + w.W * 1.5) % w.W) - w.W / 2; const d = Math.hypot(dx, h.y - S.cy), i = w.i(h.x, h.y); if (d > R || !this.reach?.[i] || this.foreign(i)) continue; const f = h.n / FAUNA[h.k].cap, min = S.hunt.rule === 'cota' ? .5 : 0, q = Math.max(0, h.n - min * FAUNA[h.k].cap) * this.huntAccess(h) * clamp(1.25 - d / R * .6, .4, 1.1);
        L.push({ h, q, d }); game += q; full += f; if (FAUNA[h.k].risk >= .45 && f > .5) big = h.k;
      }
      L.sort((a, b) => b.q - a.q); this.herdsNear = L; this.game = S.hunt.rule === 'sagrada' ? 0 : game; S.hunt.full = L.length ? Math.round(full / L.length * 100) / 100 : 0; S.hunt.big = big; this.sites.hunter = this.game ? L.filter(x => x.q > 5).slice(0, 8).map(x => w.i(x.h.x, x.h.y)) : []; return this.game;
    },
    huntCap() { return (this.game || 0) / 40; },
    // Comida que k caçadores trazem num mês. Muitos para pouca caça rendem menos.
    huntYield(k, rate) { const c = this.huntCap(); return c > .05 ? rate * k * c / (c + k) : 0; },
    huntTick(k, rate, season) {
      const { S, rng } = this, H = S.hunt, inB = Math.min(k, this.slots('hunter')), food = this.huntYield(k, rate) * (1 + .22 * inB / Math.max(1, k)) * [1, 1.05, 1.2, .85][season]; let left = food * (S.techs.curtume != null ? .85 : 1), risk = 0;
      const tot = this.herdsNear?.reduce((a, x) => a + x.q, 0) || 0; if (food && tot) for (const x of this.herdsNear) { const t = Math.min(x.h.n, left * x.q / tot); x.h.n -= t; risk += FAUNA[x.h.k].risk * x.q / tot; }
      H.got += (food - H.got) * .1; const want = clamp(food / Math.max(3, S.people.length * .16), 0, 1) * (S.techs.curtume != null ? 1 : .55); H.pelts += (want - H.pelts) * .05;
      // Bicho grande também se defende
      if (k && risk && rng.chance(k * risk * .0016 * (S.techs.arco != null ? .6 : 1) * (S.techs.caes != null ? .7 : 1) * (S.techs.espingarda != null ? .3 : 1))) { const i = S.people.findIndex(p => p.j === 'hunter'), big = this.herdsNear.filter(x => FAUNA[x.h.k].risk > .1).sort((a, b) => FAUNA[b.h.k].risk * b.q - FAUNA[a.h.k].risk * a.q)[0]; if (i >= 0 && big && S.people.length > 8) { const p = S.people.splice(i, 1)[0]; S.died += S.mult; if (S.era < 4) this.log('bad', `${p.n} não volta da caçada. Os ${FAUNA[big.h.k].name.toLowerCase()} eram muitos.`, big.h.x, big.h.y); } }
      this.learn('caca', k * .085 + .12 + (S.era > 5 ? S.vals.eco / 80 : 0)); return food;
    },
    // Aprende-se fazendo: cada ramo junta pontos próprios e gasta material para virar prática
    branchOptions(b) { const S = this.S; return Object.values(TECHS).filter(t => t.branch === b && t.era <= S.era && S.techs[t.id] == null && !this.techLack(t.id).length); },
    /* saber antigo custa menos */ branchCost(id) { return Math.round(TECHS[id].cost * Math.max(.2, .6 ** Math.max(0, this.S.era - TECHS[id].era)) * (this.planet ? 1 - this.planet.learned(this, id) : 1)); },
    learn(b, p) {
      const S = this.S, B = S.br[b]; if (!B.id || S.techs[B.id] != null) { const o = this.branchOptions(b); B.id = o.length ? this.rng.weighted(o, t => (t.era < S.era ? 1.6 : 1) * (t.id === 'atomica' ? Math.max(.05, (S.vals.milit - 45) / 25) : 1)).id : null; } if (!B.id) return; const c = this.branchCost(B.id); B.p = Math.min(c * 1.2, B.p + p * (.7 + S.vals.curio / 160));
      if (B.p < c) return; const m = this.techMat(B.id); if (!this.spare(m)) return; this.pay(m); const t = TECHS[B.id]; B.p -= c; B.id = null; S.techs[t.id] = S.month; if (t.id === 'refauna') this.w.refauna = true; this.computeMods(); this.log('tech', `${b === 'caca' ? 'Caça' : 'Guerra'}: ${t.name}.`, S.cx, S.cy); this.emit('tech', { t });
    },
    applyEff(e, why) {
      baseApply.call(this, e, why); const S = this.S; if (e.hunt) S.hunt.rule = e.hunt; if (e.game) for (const x of this.herdsNear || []) x.h.n = clamp(x.h.n * (1 + e.game), 1, FAUNA[x.h.k].cap); if (e.hunt || e.game) this.surveyGame();
    },
    // Só o povo anfitrião move a fauna, que é uma para todos
    faunaMonth() {
      const { S, w, rng } = this, care = Math.max(...(this.planet ? this.planet.sims : [this]).map(s => s.S.techs.manejo != null ? 1 : 0)), gone = w.faunaTick(rng, { cal: S.cal, care, season: this.season });
      for (const h of gone) if (!w.herds.some(q => q.k === h.k) && !S.hunt.lost.includes(h.k)) { S.hunt.lost.push(h.k); this.log('bad', `${FAUNA[h.k].name}: ninguém mais os viu. A espécie sumiu deste mundo.`, h.x, h.y); }
      if (w.refauna && rng.chance(.03)) for (const k of [...S.hunt.lost]) { const i = rng.int(0, w.n - 1); if (w.wildOk(i) && !w.own[i] && FAUNA[k].ok(w.terr[i], w.temp[i], w.tree[i])) { w.addHerd(k, i, .4); S.hunt.lost = S.hunt.lost.filter(q => q !== k); this.log('good', `${FAUNA[k].name} voltam a andar por este mundo.`, i % w.W, i / w.W | 0); } }
    },
  });
})();
