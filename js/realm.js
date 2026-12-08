/* Decisões que mudam o mapa: obras prometidas, muros de fronteira, terras ganhas e perdidas, e a conta da guerra. */
var SS = globalThis.SS || (globalThis.SS = {});
(() => {
  const { Sim, Planet, BLD, TECHS, DILEMMAS, T, D4, clamp } = SS, P = Sim.prototype, PP = Planet.prototype, D8 = [...D4, [1, 1], [1, -1], [-1, 1], [-1, -1]]; // com as diagonais, o muro fica contínuo

  /* ---------- obras prometidas ----------
     dilema -> opção -> [construção, nome]. O que se decide fundar aparece no mapa. */
  const WORKS = {
    forasteiros: { 0: [['house', 'Casa dos recém-chegados']] }, arvore: { 0: [['temple', 'Altar da árvore']] }, terra: { 0: [['granary', 'Celeiro comum']], 2: [['temple', 'Templo da colheita']] }, curandeira: { 0: [['school', 'Casa das ervas']], 1: [['temple', 'Templo da cura']] }, vencidos: { 0: [['house', 'Bairro dos libertos']] },
    biblioteca: { 0: [['school', 'Grande Biblioteca']], 1: [['school', 'Arquivo secreto']], 2: [['granary', 'Celeiro novo']] }, heresia: { 2: [['school', 'Casa do debate']] }, floresta: { 0: [['park', 'Bosque protegido']] }, criancas: { 0: [['school', 'Escola pública'], ['school', 'Escola pública']] }, corrida: { 1: [['hospital', 'Hospital do povo']] },
    refugiados: { 0: [['house', 'Bairro dos refugiados'], ['house', 'Bairro dos refugiados']] }, sinal: { 2: [['fort', 'Vigília estelar']] }, ladroes: { 0: [['barracks', null]] }, fartos: { 1: [['granary', 'Casa da assistência']] }, profeta: { 2: [['temple', 'Templo do profeta']] }, borda: { 1: [['temple', 'Templo da borda']] }, laicidade: { 0: [['school', 'Escola laica']] }, cisma: { 0: [['temple', 'Templo da outra leitura']] },
    veteranos: { 0: [['house', 'Vila dos veteranos']], 1: [['monument', 'Memorial da guerra']], 2: [['camp', null]] }, mercenarios: { 1: [['camp', null]] }, mata_calada: { 0: [['lodge', 'Casa do guarda-caça']] }, usura: { 1: [['bank', null]] }, desarme: { 0: [['monument', 'Praça da paz']] }, renda: { 0: [['market', 'Casa da renda']] },
  };
  for (const id in WORKS) { const d = DILEMMAS.find(d => d.id === id); if (d) for (const i in WORKS[id]) d.opts[i].eff.works = WORKS[id][i]; }
  DILEMMAS.push({ id: 'fronteira', min: 1, max: 9, title: 'Onde termina o nosso?', text: 'Há pegadas de outro povo na nossa margem do rio. Uns querem estacas. Outros perguntam quem vai erguê-las, e do lado de quem ficam os primos.', when: S => S.nearby > 0 && S.border !== 'muro', repeat: 45, opts: [
    { t: 'Erguer um muro', d: 'Trecho a trecho, ao longo de toda a fronteira. Consome material por muito tempo.', eff: { border: 'muro', happy: -3, stab: 7, ills: { intol: 5 }, mod: 'Fronteira fechada', mods: { defense: .12, trade: -.06 }, years: 30, vals: { liberty: -3 } }, lean: { milit: .8, liberty: -.5 } },
    { t: 'Marcos e postos de vigia', d: 'Pedras para lembrar, gente para olhar.', eff: { border: 'marco', happy: -2, stab: 4, works: [['barracks', 'Posto de fronteira']] }, lean: { work: .3, coop: .2 } },
    { t: 'Deixar a fronteira aberta', d: 'Quem vem traz notícias. E, às vezes, problemas.', eff: { border: 'aberta', happy: 4, ills: { crime: 3 }, mod: 'Fronteira aberta', mods: { trade: .08, know: .04, defense: -.08 }, years: 30, vals: { liberty: 4 } }, lean: { liberty: .8, coop: .4 } }] });

  const baseApply = P.applyEff, baseGod = P.addGod, baseStats = P.stats, baseArmy = P.armyTick, baseAdd = P.addBuilding, baseBreak = P.breakRoads, baseMil = P.armyChoose, baseEco = P.econChoose, baseForce = P.force;
  Object.assign(P, {
    // Mundos antigos abrem com a cidade já no estilo em que estava
    initRealm(loaded) { const S = this.S; S.works ||= []; S.border ||= 'nada'; S.tired ||= 0; S.nearby ||= 0; if (!S.paved) { S.paved = 1; if (loaded) { S.fit0 = 1; for (const b of S.blds) { b.sty ??= S.path; b.gv ??= S.gov; } } } },
    raise(t, nm) { const S = this.S; if (BLD[t] && S.works.length < 6) S.works.push({ t, nm: nm || null, m: S.month }); },
    // Promessas têm prioridade sobre as obras comuns. Passado muito tempo, começam com o material que houver.
    worksTick() {
      const S = this.S; for (const q of [...S.works]) {
        if (q.no > S.month) continue; const c = this.cost(q.t, .7); if (S.month - q.m < 48 && !this.canPay(c)) continue; const p = this.findSpot(q.t); if (!p) { q.no = S.month + 8; if (S.month - q.m > 240) S.works.splice(S.works.indexOf(q), 1); continue; }
        this.pay(c); const b = this.addBuilding(q.t, p.x, p.y); if (q.nm) b.nm = q.nm; S.works.splice(S.works.indexOf(q), 1); this.log('good', `Começa a obra: ${q.nm || this.bname(b).toLowerCase()}.`, p.x, p.y); return;
      }
    },
    applyEff(e, why) { baseApply.call(this, e, why); for (const [t, nm] of e.works || []) this.raise(t, nm); if (e.border) { this.S.border = e.border; this.wallPlan = null; } },
    // Cada divindade adotada ganha o seu templo
    addGod(k, from, quiet) { const g = baseGod.call(this, k, from, quiet); if (g && this.byId && !this.joining && !this.S.blds.some(b => b.nm === `Templo de ${g.n}`)) this.raise('temple', `Templo de ${g.n}`); return g; },
    armyChoose(p, o) { baseMil.call(this, p, o); if (o.keep) return; if (o.post === 'defesa') { this.raise('fort'); if (this.S.nearby && this.S.border === 'nada') this.S.border = 'marco'; } else if ((o.post === 'exercito' || o.post === 'total') && this.count('camp') < 2) this.raise('camp'); },
    econChoose(p, o) { baseEco.call(this, p, o); if (o.keep) return; const t = { comunal: 'granary', livre: 'market', plan: 'workshop', mista: 'hospital', prot: 'workshop' }[o.pol]; if (t && this.unlocked(t)) this.raise(t); },
    addBuilding(t, x, y, done) { const w = this.w, s = BLD[t].size; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) w.wall[w.i(x + i, y + j)] = 0; const b = baseAdd.call(this, t, x, y, done); b.sty = this.S.path; b.gv = this.S.gov; return b; },

    /* ---------- muros ---------- */
    // Tiles de fronteira ainda sem muro, começando pelo lado do vizinho mais próximo. Muro que ficou no meio da cidade vira pedra de novo.
    planWall() {
      const { S, w } = this, R = 64, tag = S.tag || 1, L = [], nb = this.planet?.partners(this).sort((a, b) => this.planet.dist(this, a) - this.planet.dist(this, b))[0], A = nb ? Math.atan2(nb.S.cy - S.cy, nb.S.cx - S.cx) : 0; let built = 0;
      for (let y = Math.max(1, S.cy - R); y <= Math.min(w.H - 2, S.cy + R); y++) for (let x = S.cx - R; x <= S.cx + R; x++) {
        if (!w.inb(x, y)) continue; const i = w.i(x, y); if (w.own[i] !== tag) continue;
        if (!D8.some(([a, b]) => w.inb(x + a, y + b) && w.own[w.i(x + a, y + b)] !== tag)) { if (w.wall[i] && this.rng.chance(.5)) { w.wall[i] = 0; w.mark(i); S.stock.stone += .3; } continue; }
        if (w.wall[i]) { built++; continue; } if (!w.wildOk(i) || w.road[i] || w.res[i] > 1 || (S.border === 'marco' && (x * 3 + y * 5) % 6)) continue; const d = Math.atan2(y - S.cy, x - S.cx) - A; L.push([Math.abs(Math.atan2(Math.sin(d), Math.cos(d))), i]);
      }
      L.sort((a, b) => a[0] - b[0]); this.wallPlan = L.map(x => x[1]); S.walls = built; this.wallNeed = built + L.length;
    },
    wallCov() { const S = this.S; return S.border === 'muro' && this.wallNeed ? clamp((S.walls || 0) / this.wallNeed, 0, 1) : 0; },
    wallTick() {
      const { S, w } = this; if (S.border !== 'muro' && S.border !== 'marco') return; if (!this.wallPlan || S.month % 12 === 3) this.planWall(); const st = S.era < 2 ? 1 : S.era < 7 ? 2 : 3, c = st === 1 ? { wood: .8 } : st === 2 ? { stone: .9 } : { stone: .7, metal: .25 }; let n = (1 + Math.floor(S.people.length / 45)) * (this.atWar() ? 2 : 1);
      while (n-- > 0 && this.wallPlan.length) { for (const r in c) if (S.stock[r] < 22 + S.era * 4) return; const i = this.wallPlan.shift(); if (w.bld[i] || w.road[i] || w.own[i] !== (S.tag || 1)) continue; this.pay(c); w.wall[i] = st; w.tree[i] = 0; w.mark(i); S.walls = (S.walls || 0) + 1; if (!S.flags['wall_' + S.border]) { S.flags['wall_' + S.border] = 1; this.log('good', S.border === 'muro' ? 'O muro da fronteira começa a subir.' : 'O primeiro marco de fronteira é fincado.', i % w.W, i / w.W | 0); } }
    },
    breakRoads(x, y, r, p) { baseBreak.call(this, x, y, r, p); const w = this.w, R = r + 4; for (let j = -R; j <= R; j++) for (let k = -R; k <= R; k++) if (w.inb(x + j, y + k)) { const i = w.i(x + j, y + k); if (w.wall[i] && this.rng.chance(Math.min(.6, p * 2))) { w.wall[i] = 0; w.mark(i); this.wallPlan = null; } } },
    stats() { const st = baseStats.call(this); st.wall = this.wallCov(); st.defense *= 1 + st.wall * .3; return st; },

    /* ---------- a conta da guerra ---------- */
    armyTick() {
      baseArmy.call(this); const S = this.S, A = S.army, E = S.econ, n = this.planet ? this.planet.partners(this, 'guerra').length : 0; A.hungry = 0; if (!n) { S.tired = Math.max(0, S.tired - .8); return; }
      const men = (this.n.soldier || 0) + 1, c = { food: men * .7 * n, wood: men * .18, metal: S.era > 1 ? men * .12 * (1 + S.era * .12) : 0 }; for (const r in c) { if (S.stock[r] < c[r]) A.hungry = 1; const q = Math.min(S.stock[r], c[r]); S.stock[r] -= q; A.spent = (A.spent || 0) + q * E.price[r]; } if (E.st > 1) { const g = E.gdp * .03 * n; E.gold -= g; A.spent = (A.spent || 0) + g; }
      S.tired = clamp(S.tired + .3 + n * .25 + (A.hungry ? .5 : 0) - S.vals.milit / 400, 0, 100);
    },
    force(vs) { return baseForce.call(this, vs) * (this.S.army.hungry ? .75 : 1); },
    realmMods() { const S = this.S, w = this.wallCov(), m = {}; if (w) { m.trade = -.06 * w; m.defense = .15 * w; } if (S.tired > 8) { m.happy = -S.tired * .11; m.stab = -S.tired * .07; m.build = -S.tired * .0015; } return m; },

    /* ---------- o peso do território ----------
       Terra grande não é crise: é conta. Come mais pelo caminho, pede mais manutenção, e cada reforma, saber e virada de era
       precisa chegar mais longe. Escolas, bancos, guardas e meios de comunicação seguram parte do peso. Terra tomada pesa mais. */
    // Quatro coisas que ajudam ou atrapalham governar longe. 1 é neutro; acima, alivia.
    ease4() {
      const S = this.S, w = this.w, R = clamp(10 + Math.sqrt(S.blds.length) * 1.6, 12, 34), g = SS.GOVS[S.gov]; let flat = 0, hard = 0, n = 0; for (let y = -R; y <= R; y += 3) for (let x = -R; x <= R; x += 3) { const X = Math.round(S.cx + x), Y = Math.round(S.cy + y); if (x * x + y * y > R * R || !w.inb(X, Y)) continue; const t = w.terr[w.i(X, Y)]; n++; if (t >= T.SAND && t <= T.GRASS) flat++; else if (t >= T.HILL || t === T.SWAMP) hard++; else if (t <= T.SHALLOW && !S.boats.length) hard += .7; }
      const far = this.planet ? Math.min(90, ...this.planet.sims.filter(s => s !== this).map(s => this.planet.dist(this, s))) : 90, E = this.ease || {}, rich = ((E.wood || 0) + (E.stone || 0) + (E.metal || 0) + (E.farm || 0) + (E.fish || 0) * .5) / 4.5, gov = ['rep_federal', 'confederacao', 'federacao', 'municipalismo', 'feudalismo'].includes(S.gov) ? 1.26 : ['imperio', 'burocracia', 'imperio_estelar', 'califado', 'tecnocracia', 'ia', 'algocracia'].includes(S.gov) ? 1.18 : { Tribal: .84, Libertário: .9, Autoritário: 1.06, Oligarquia: .96 }[g.cat] || 1;
      return { terreno: clamp(.95 + (flat - hard * 1.15) / Math.max(1, n) * .3, .78, 1.24), governo: gov * (.92 + S.stab / 640), recursos: clamp(.66 + rich * .5, .8, 1.14), distancia: clamp(.88 + (far - 22) / 150, .88, 1.28) };
    },
    span() {
      const S = this.S; if (this._sp?.m === S.month && this._sp.n === S.blds.length) return this._sp; if (!this._e4 || S.month - this._e4.m > 11 || this._e4.g !== S.gov) this._e4 = { m: S.month, g: S.gov, ...this.ease4() }; const e4 = this._e4, soft = e4.terreno * e4.governo * e4.recursos * e4.distancia; const k = t => S.techs[t] != null; let n = 0, f = 0, far = 0; for (const b of S.blds) { if (b.gone) continue; const w = b.t === 'farm' ? .35 : 1; n += w; far += Math.hypot(b.x - S.cx, b.y - S.cy) * w; if (b.fk) f += w; } far /= Math.max(1, n);
      let adm = 0; for (const b of S.blds) if (b.p >= 1 && b.hp > 0) adm += b.t === 'school' ? 4 : b.t === 'bank' ? 6 : b.t === 'barracks' ? 3 : 0; const cap = 34 + S.era * 8 + Math.min(90, adm) + (k('roda') ? 5 : 0) + (k('escrita') ? 6 : 0) + (k('imprensa') ? 8 : 0) + (k('vapor') ? 10 : 0) + (k('eletricidade') ? 12 : 0) + (k('computador') ? 16 : 0) + (k('internet') ? 20 : 0), load = (n + f * 1.5) * (.72 + far / 62) / (cap * soft); return this._sp = { m: S.month, n: S.blds.length, size: Math.round(n), far, taken: f, cap, load, soft, e4, h: clamp((load - .72) * 1.15, 0, 1.6) };
    },
    burden() { return this.span().h; },
    // Quanto uma obra encarece por ficar longe do centro
    farCost(b) { const S = this.S, d = Math.hypot(b.x - S.cx, b.y - S.cy); return 1 + Math.max(0, d - 13) / 34 * (.45 + this.burden()); },
    // Manutenção do que passa da conta: pontes, estradas e postos distantes
    spanTick() { const S = this.S, p = this.span(); if (!p.h) { S.upkeep = 0; return; } const q = p.size * p.h * .028, c = S.era < 6 ? { wood: q * .6, stone: q * .8 } : { stone: q * .7, metal: q * .7 }; let v = 0; for (const r in c) { const t = Math.min(S.stock[r] * .06, c[r]); S.stock[r] -= t; v += t * S.econ.price[r]; } if (S.econ.st > 1) { const g = S.econ.gdp * .022 * p.h; S.econ.gold -= g; v += g; } S.upkeep = v; },

    /* ---------- ruas ----------
       Repavimentadas trecho a trecho, quando há material. Cada tile guarda o próprio piso. */
    roadTarget() { const S = this.S, p = SS.PATHS[S.path]; return 1 + (S.path !== 'classico' && S.era >= p.from ? SS.PROAD[p.look || S.path] : S.era >= 9 ? 3 : S.era >= 7 ? 2 : S.era >= 3 ? 1 : 0); },
    roadTick() {
      const { S, w, rng } = this, to = this.roadTarget(), c = SS.ROAD_COST[S.era >= 9 ? 3 : S.era >= 7 ? 2 : S.era >= 3 ? 1 : 0];
      if (S.fit0) { S.fit0 = 0; for (let i = 0; i < w.n; i++) if (w.road[i] && (w.own[i] === (S.tag || 1) || (!this.guest && !w.own[i]))) w.road[i] = to; w.allDirty = true; return; } if (S.era < 1) return; let n = 3 + (S.people.length / 24 | 0);
      for (let t = 0; t < 26 && n > 0; t++) { const b = rng.pick(S.blds), x = b.x + rng.int(-3, 4), y = b.y + rng.int(-3, 4); if (!w.inb(x, y)) continue; for (const [a, d] of [[0, 0], ...D4]) if (w.inb(x + a, y + d)) { const j = w.i(x + a, y + d); if (w.road[j] && w.road[j] !== to && n > 0 && this.canPay(c)) { this.pay(c); w.road[j] = to; w.mark(j); n--; } } }
    },
  });

  /* ---------- guerra: quanto vale, quanto custa e o que muda no mapa ---------- */
  const basePeace = PP.peace, baseMotive = PP.motive, basePair = PP.econPair, baseDefend = PP.defendPower, baseAbsorb = PP.absorb, baseYear = PP.year, baseChoose = PP.choose;
  SS.ECON_WHY.terra = 'terras perdidas em outra guerra';
  Object.assign(PP, {
    winChance(x, y) { const a = this.attackPower(x, y), d = Math.max(.1, this.defendPower(y, x)); return clamp(1 / (1 + (d / Math.max(.05, a)) ** 2.2), .04, .95); },
    // Contas de quem decide: o que se ganha vencendo contra o que se gasta lutando
    warBook(x, y) {
      const p = this.winChance(x, y), E = x.S.econ, F = y.S.econ, men = (x.n.soldier || 0) + 2, land = Math.max(1, Math.round(y.S.blds.length * .15)), trib = F.gdp * 11; let loot = Math.max(0, F.gold) * .4; for (const r in y.S.stock) loot += y.S.stock[r] * .3 * E.price[r];
      const cost = (E.gdp * .07 + men * 2.2) * 36 + E.gdp * 1.5, gain = loot + land * 26 + trib, dead = men * (.5 - p * .35) * 22; return { p, loot, land, trib, cost, gain, v: (p * gain - cost * (1.25 - p * .7) - dead - (1 - p) * E.gdp * 9) / (E.gdp * 10 + 40) };
    },
    worth(x, y) { const { v, p } = this.warBook(x, y); return (v > 0 ? 1 + Math.min(1.6, v * 1.5) : Math.max(.05, 1 + v * 2.2)) * clamp((p - .12) / .4, .08, 1.2); },
    defendPower(s, by) { return baseDefend.call(this, s, by) * (1 + s.wallCov() * .28 * (1 - by.siege() * .7)); },
    // O vencedor leva os bairros e campos do lado dele. A linha da fronteira anda junto.
    annex(win, los, share) {
      const L = los.S.blds.filter(b => !b.gone && b.t !== 'center' && b.t !== 'launch' && b.p >= 1).sort((a, b) => this.far(a.x, a.y, win.S.cx, win.S.cy) - this.far(b.x, b.y, win.S.cx, win.S.cy)), take = []; let n = Math.min(Math.round(los.S.blds.length * share), L.length), houses = los.active('house').length; if (!this.sameLand(win, los)) n = Math.min(n, 5);
      for (const b of L) { if (take.length >= n) break; if (b.t === 'house') { if (houses <= 4) continue; houses--; } take.push(b); } if (!take.length) return { n: 0, p: 0 };
      const ids = new Set(take.map(b => b.id)), go = los.S.people.filter(p => ids.has(p.h)).slice(0, Math.max(0, los.S.people.length - 12)), gs = new Set(go); los.S.blds = los.S.blds.filter(b => !ids.has(b.id)); for (const b of take) { los.byId.delete(b.id); b.up = null; win.S.blds.push(b); win.byId.set(b.id, b); }
      for (const p of los.S.people) { if (ids.has(p.w)) p.w = 0; if (ids.has(p.h)) p.h = 0; } los.S.people = los.S.people.filter(p => !gs.has(p)); const moved = los.people(go.length); for (const p of go.slice(0, Math.round(clamp(go.length * los.S.mult / win.S.mult, go.length ? 1 : 0, go.length)))) { p.w = 0; win.S.people.push(p); }
      this.territory(); for (const s of [win, los]) { s.wallPlan = null; s.homesDirty = true; s.assignHomes(); s.surveySites(); s.S.goal = null; } return { n: take.length, p: moved };
    },
    absorb(w, l) { w.joining = 1; const r = baseAbsorb.call(this, w, l); w.joining = 0; return r; },
    peace(a, b, tribute) {
      const r = this.get(a, b), s = r.war?.s || 0, win = s > 0 ? a : b, los = win === a ? b : a; basePeace.call(this, a, b, tribute); for (const q of [a, b]) q.S.tired *= .6; if (!s) return; const k = Math.min(4, Math.abs(s)), now = this.host.S.month, me = win === this.host || los === this.host, got = this.annex(win, los, .06 + k * .045);
      for (const q in los.S.stock) { const t = los.S.stock[q] * (.15 + k * .06); los.S.stock[q] -= t; win.S.stock[q] += t; } const g = Math.max(0, los.S.econ.gold) * .35; los.S.econ.gold -= g; win.S.econ.gold += g; r.trib = { by: win.S.tag, until: now + 96 + k * 24 }; if (r.lost?.by === win.S.tag) r.lost = null; else if (got.n) r.lost = { by: los.S.tag, m: now };
      win.S.know += win.techCost(win.S.research || 'fogo') * .12 * k; const t = Object.values(TECHS).find(t => t.branch === 'guerra' && los.S.techs[t.id] != null && win.S.techs[t.id] == null && t.era <= win.S.era && !win.techLack(t.id).length); if (t) win.S.techs[t.id] = win.S.month; // aprende com as armas do vencido
      win.S.mods.push({ n: `Vitória sobre ${los.S.name}`, mods: { happy: 3 + k, stab: 3 + k, trade: .05 + k * .015, build: .04 + k * .015 }, until: win.S.month + 144 }); los.S.mods.push({ n: `Derrota para ${win.S.name}`, mods: { happy: -3 - k, stab: -2 - k, trade: -.05 }, until: los.S.month + 96 });
      this.news('gov', got.n ? `A fronteira muda: ${got.n} ${got.n > 1 ? 'construções' : 'construção'}${got.p ? ` e ${SS.fmtPop(got.p)} ${got.p > 1 ? 'pessoas' : 'pessoa'}` : ''} de ${los.S.name} passam a ${win.S.name}, que também recebe tributo.` : `${los.S.name} passa a pagar tributo a ${win.S.name}.`, win, los, me);
    },
    econPair(a, b, r) {
      if (r.trib) { const w = this.byTag(r.trib.by), l = w === a ? b : a; if (!w || r.st === 'guerra' || r.trib.until < this.host.S.month) r.trib = null; else { for (const q in l.S.stock) { const t = l.S.stock[q] * .06; l.S.stock[q] -= t; w.S.stock[q] += t; } if (l.S.econ.st > 1) { const g = l.S.econ.gdp * .75; l.S.econ.gold -= g; w.S.econ.gold += g; } r.v = clamp(r.v - .8, -100, 100); } }
      return basePair.call(this, a, b, r);
    },
    motive(x, y, r) { return x.S.econ.st > 1 && r.lost && r.lost.by === x.S.tag && this.host.S.month - r.lost.m < 720 && r.st !== 'alianca' && !r.debt ? 'terra' : baseMotive.call(this, x, y, r); },
    year() { for (const s of this.sims) s.S.nearby = this.partners(s).filter(o => this.touching(s, o) || this.dist(s, o) < 46).length; baseYear.call(this); },
    // Chance de cada gesto diplomático. null = usa a conta geral.
    dipOdds(p, q, h) {
      const b = this.byTag(p.w), r = b && this.get(h, b); if (!r) return null; const v = r.v, war = r.war, ahead = war ? war.s * (this.sims.indexOf(h) < this.sims.indexOf(b) ? 1 : -1) : 0, tired = (b.S.tired || 0);
      switch (q.do) {
        case 'guerra': case 'santa': case 'gecon': q.book = this.warBook(h, b); q.worth = clamp(this.worth(h, b), .05, 1.8); return q.book.p; case 'presente': case 'observar': case 'quitar': case 'perdoar': case 'reabrir': return .94; case 'comercio': return clamp(.66 + v / 130, .25, .95); case 'alianca': return clamp(.3 + v / 130 + (p.k === 'alianca' ? .3 : 0), .1, .95);
        case 'paz': return war ? clamp(.62 + war.y * .07 + ahead * .09 + tired / 160 + (p.k === 'paz' ? .25 : 0), .2, 1) : .9; case 'tributo': return war ? clamp(.3 + ahead * .14 + tired / 200, .1, .9) : .5; case 'extorquir': return clamp(this.winChance(h, b) * .9, .1, .9); case 'acordo': return clamp(.5 + v / 160 + h.S.vals.coop / 400, .15, .9); default: return null;
      }
    },
    choose(p, o) {
      const h = this.host, b = this.byTag(p.w), r = b && this.get(h, b), ok = h.ok, war = ['guerra', 'santa', 'gecon'].includes(o.do); this.failText = '';
      if (r && ok === false && ['comercio', 'alianca', 'paz', 'tributo', 'extorquir', 'acordo', 'presente'].includes(o.do)) { const N = b.S.name; r.v = clamp(r.v - ({ extorquir: 30, tributo: 8, presente: 0 }[o.do] ?? 5), -100, 100); this.failText = { comercio: `${N} recusa abrir os mercados.`, alianca: `${N} prefere não se comprometer.`, paz: `${N} rasga a proposta de paz.`, tributo: `${N} ri da exigência. A guerra continua.`, extorquir: `${N} não se intimida e reúne tropas.`, acordo: `A conversa com ${N} não leva a nada.`, presente: `Os presentes se perdem no caminho para ${N}.` }[o.do]; if (o.eff) h.applyEff({ ...o.eff, _f: 1 }, N); h.log('bad', this.failText, b.S.cx, b.S.cy); return; }
      h.ok = true; baseChoose.call(this, p, o); h.ok = ok; if (!r) return; if (war && ok === false) h.mood('stab', -5, 3); if (o.do === 'fechar' && h.S.border === 'nada') { h.S.border = 'muro'; this.failText = 'A fronteira será fechada com um muro.'; } if (o.do === 'ameaca' && h.S.border === 'nada') { h.S.border = 'marco'; this.failText = 'Marcos de pedra vão dizer onde a nossa terra termina.'; }
    },
  });
})();
