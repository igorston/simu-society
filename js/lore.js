/* Saber que muda de mãos: pela conquista, com sorte, ou pela compra, com muito dinheiro.
   E os povos menores: aldeias que acompanham quem está em volta, guardam segredos e acabam absorvidas por alguém. */
var SS = globalThis.SS || (globalThis.SS = {});
(() => {
  const { Sim, Planet, Rng, TECHS, T, ACTS, clamp } = SS, P = Sim.prototype, PP = Planet.prototype, TAG = 200;

  Object.assign(P, {
    // O que o outro sabe e nós já conseguiríamos entender
    loreGap(o) { const S = this.S, A = o.S.techs; return Object.values(TECHS).filter(t => A[t.id] != null && S.techs[t.id] == null && t.era <= S.era && (!t.path || t.path === S.path) && !this.techLack(t.id).length); },
    gainTech(t, how) { const S = this.S; S.techs[t.id] = S.month; for (const g of SS.IDEAS[t.id] || []) S.ideas[g] = 1; if (S.research === t.id) S.research = null; if (S.br?.[t.branch]?.id === t.id) S.br[t.branch].id = null; this.computeMods(); this.log('tech', `${how}: ${t.name.toLowerCase()}.`, S.cx, S.cy); this.emit('tech', { t }); },
    // Saque de ideias: oficinas tomadas, mestres levados, cadernos lidos. Nunca é certo.
    plunderLore(o, tries, p) { let n = 0; for (let i = 0; i < tries; i++) { const g = this.loreGap(o); if (!g.length) break; if (!this.rng.chance(clamp(p * (.72 + this.S.vals.milit / 170), .02, .9))) continue; const top = Math.max(...g.map(t => t.era)), t = this.rng.weighted(g, t => 1 + (t.era === top ? 1 : 0)); this.gainTech(t, `Aprendido com ${o.S.name}, à força`); n++; } return n; },
    // Comprar sai bem mais caro do que estudar, mas chega pronto
    lorePrice(o) { const S = this.S, E = S.econ, k = (2.2 + S.era * .12) * clamp(1.22 - this.apt('troca') * .62, .6, 1.15) * (1 - clamp((this.planet.get(this, o)?.v || 0) / 420, -.2, .24)); return E.st > 1 ? { gold: Math.round(Math.max(20, E.gdp * k)) } : { part: clamp(.36 * k / 2.2, .24, .55) }; },
    canBuyLore(c) { const S = this.S; return c.gold ? S.econ.gold >= c.gold : S.stock.food + S.stock.wood + S.stock.stone > 110; },
    payLore(c, o) { const S = this.S; if (c.gold) { S.econ.gold -= c.gold; if (o) o.S.econ.gold += c.gold; } else for (const r in S.stock) { const t = S.stock[r] * c.part; S.stock[r] -= t; if (o) o.S.stock[r] += t; } },
  });
  ACTS.saber = {
    name: 'Comprar um saber', d: 'Mestres, desenhos e silêncio, tudo no preço.', cost: 6, good: ['uma descoberta pronta'], loss: ['muito dinheiro ou bens'], can: (x, y, r) => r.st === 'guerra' ? 'a paz' : r.v < -35 ? 'menos desconfiança' : !x.loreGap(y).length ? 'algo que eles saibam e nós não' : x.canBuyLore(x.lorePrice(y)) ? null : x.S.econ.st > 1 ? `tesouro de ${x.money(x.lorePrice(y).gold)}` : 'mais bens guardados', odds: () => .94,
    ok(x, y, r) { const c = x.lorePrice(y), g = x.loreGap(y), top = Math.max(...g.map(t => t.era)), t = x.rng.pick(g.filter(t => t.era === top)); x.payLore(c, y); x.gainTech(t, `Comprado de ${y.S.name}`); SS.bondShift(r, 5, -3); return `${y.S.name} ensina: ${t.name.toLowerCase()}.`; }, bad(x, y) { const c = x.lorePrice(y); if (c.gold) c.gold = Math.round(c.gold * .4); else c.part *= .4; x.payLore(c, y); return `Os desenhos vendidos por ${y.S.name} estavam errados de propósito.`; },
  };

  /* ---------- povos menores ----------
     Não são uma Sim: têm gente, época e uma arte própria. Ocupam um pedaço de terra e seguem, atrasados, os vizinhos grandes. */
  const A = ['Aldeia', 'Tribo', 'Gente', 'Roda', 'Pouso', 'Casa'], B = ['da Anta', 'do Buriti', 'da Cuia', 'do Sapo', 'da Neblina', 'do Cipó', 'da Pedra Furada', 'do Mel', 'da Lagoa', 'do Morro', 'do Tatu', 'da Pena', 'do Barro', 'da Concha', 'do Urubu', 'do Pinhão', 'da Samambaia', 'do Cascalho', 'da Coruja', 'do Musgo', 'da Canoa', 'do Cajado', 'do Fio', 'da Cinza'];
  const ARTS = { ervas: ['das ervas', 'cuidado', { health: 4 }], estrelas: ['das estrelas', 'saber', { know: .04 }], forja: ['da forja', 'obra', { metal: .06 }], rede: ['das redes', 'terra', { food: .04 }], lanca: ['da lança', 'arma', { defense: .06 }], canto: ['do canto', 'cultura', { happy: 2 }], barganha: ['da barganha', 'troca', { trade: .05 }], palavra: ['da palavra', 'ordem', { stab: 2 }] };
  const COL = ['#c9a27a', '#a7b58a', '#b79ab8', '#8fb0b5', '#c4a0a0', '#b5b07f', '#9aa5c0', '#bd9468'];
  const baseYear = PP.year, basePack = PP.pack, baseBattle = PP.battle, basePeace = PP.peace, baseAbsorb = PP.absorb, baseDef = PP.defendPower;
  Object.assign(PP, {
    tribeAt(tag) { return this.tribes.find(t => t.tag === tag); },
    seedTribes() {
      const w = this.w; let land = 0; for (let i = 0; i < w.n; i++) if (w.terr[i] >= T.SAND && w.terr[i] <= T.HILL && w.temp[i] > 30) land++; const n = clamp(Math.round(land / 900), 1, 24), rng = new Rng(SS.hashStr(this.host.S.name + land + w.W)), names = []; this.tribes = [];
      for (let k = 0, t = 0; k < n && t < n * 90; t++) { const x = rng.int(6, w.W - 9), y = rng.int(6, w.H - 9), i = w.i(x, y); if (!w.buildable(i) || w.own[i] || w.temp[i] < 32 || w.res[i] > 1 || this.sims.some(s => this.far(x, y, s.S.cx, s.S.cy) < 17) || this.tribes.some(q => this.far(x, y, q.x, q.y) < 13)) continue; let ok = 1; for (let b = -2; b <= 3 && ok; b++) for (let a = -2; a <= 3; a++) { const j = w.inb(x + a, y + b) ? w.i(x + a, y + b) : -1; if (j < 0 || !w.buildable(j) || w.road[j]) { ok = 0; break; } } if (!ok) continue; let nm; do nm = `${rng.pick(A)} ${rng.pick(B)}`; while (names.includes(nm) && names.length < 100); names.push(nm); this.tribes.push({ tag: TAG + k, n: nm, x, y, pop: rng.int(4, 8), era: Math.max(0, this.host.S.era - 1), c: COL[k % COL.length], art: rng.pick(Object.keys(ARTS)), v: {}, cd: {} }); for (let b = -1; b <= 2; b++) for (let a = -1; a <= 2; a++) { const j = w.i(x + a, y + b); w.tree[j] = 0; w.res[j] = 0; w.mark(j); } k++; }
      this.territory();
    },
    // As aldeias reservam a terra delas antes dos grandes
    claimTribes(nw) { const w = this.w; for (const t of this.tribes || []) for (let b = -4; b <= 5; b++) for (let a = -4; a <= 5; a++) if (a * a + b * b < 23 && w.inb(t.x + a, t.y + b)) { const i = w.i(t.x + a, t.y + b); if (!w.bld[i] && (!w.own[i] || w.own[i] === t.tag)) nw[i] = t.tag; } },
    tribeKnown(s, t) { return s.S.watch || this.far(s.S.cx, s.S.cy, t.x, t.y) < 30 + s.S.era * 8 + Math.sqrt(s.S.blds.length) * 1.4; },
    tribesNear(s) { return this.tribes.filter(t => this.tribeKnown(s, t)).sort((a, b) => this.far(s.S.cx, s.S.cy, a.x, a.y) - this.far(s.S.cx, s.S.cy, b.x, b.y)); },
    tribeLore(s, t) { const f = ARTS[t.art][1], mine = { cuidado: ['cura'], saber: ['ceu'], obra: ['maquina', 'obra'], terra: ['terra'], arma: ['guerra'], cultura: ['arte'], troca: ['mar'], ordem: ['ceu'] }[f], g = Object.values(TECHS).filter(q => s.S.techs[q.id] == null && q.era <= Math.min(s.S.era, t.era + 1) && !q.path && !s.techLack(q.id).length), own = g.filter(q => mine.some(a => (SS.AREAS[a]?.t || []).includes(q.id)) || (f === 'arma' && q.branch === 'guerra')); return (own.length ? own : g)[0] || null; },
    tribeTeach(s, t, how) { const q = this.tribeLore(s, t), a = ARTS[t.art], nm = `Arte ${a[0]}, de ${t.n}`; if (!s.S.mods.some(m => m.n === nm)) { s.S.mods.push({ n: nm, mods: a[2], until: 0, dyn: 1 }); s.computeMods(); if (!q) { s.log('tech', `${how} de ${t.n}: a arte ${a[0]}.`, t.x, t.y); return `A arte ${a[0]} agora também é nossa.`; } } if (q) { s.gainTech(q, `${how} de ${t.n}`); return `${t.n} ensina: ${q.name.toLowerCase()}.`; } s.S.know += 40 * (1 + s.S.era); return `${t.n} conta tudo o que sabe. Não era muito.`; },
    // A aldeia passa a fazer parte de um povo, por convite, por cerco ou à força
    joinTribe(s, t, how) { const force = how === 'forca', n = clamp(Math.round(t.pop * (force ? .65 : 1)), 2, 10); for (let i = 0; i < n; i++) s.addPerson(s.rng.range(3, 42)); s.addFolk(t.n, t.c, n, force ? 74 : how === 'cerco' ? 48 : 24); this.tribes = this.tribes.filter(q => q !== t); if (force) s.S.greed = Math.min(40, (s.S.greed || 0) + 5); const w = this.w; if (!w.bld[w.i(t.x, t.y)]) { s.raise('house', `Bairro de ${t.n}`); } this.territory(); this.news(force ? 'bad' : 'info', force ? `${s.S.name} toma ${t.n} à força.` : how === 'cerco' ? `${t.n} é engolida pelo crescimento de ${s.S.name}.` : `${t.n} aceita viver com ${s.S.name}.`, s, null); if (s === this.host || this.sees(s)) this.gone.push({ n: t.n, d: Math.round(this.host.S.cal), era: t.era }); s.assignHomes(); },
    tribeInfo(s, t, id) {
      const S = s.S, v = t.v[S.tag] ?? 8, w = Math.max(0, Math.ceil(((t.cd[S.tag + id] || 0) - this.host.S.month) / 12)), men = (s.n.soldier || 0) + (S.era < 4 ? (s.n.hunter || 0) * .5 : 0), price = S.econ.st > 1 ? { gold: Math.round(Math.max(10, S.econ.gdp * .8)) } : { part: .17 }, f = (s.force() + S.people.length * .03) / Math.max(1, t.pop * (.5 + t.era * .8) * (t.art === 'lanca' ? 1.6 : 1));
      const o = { presente: { name: 'Presentear', odds: .96, good: ['confiança'], loss: ['comida'], lock: S.stock.food < 50 ? 'comida guardada' : null }, comprar: { name: 'Comprar o segredo', odds: .92, good: ['um saber ou uma arte'], loss: ['dinheiro ou bens'], lock: v < -20 ? 'a confiança deles' : s.canBuyLore(price) ? null : price.gold ? `tesouro de ${s.money(price.gold)}` : 'mais bens guardados' }, convidar: { name: 'Convidar a viver conosco', odds: clamp(v / 90 + (S.happy - 45) / 160, .05, .95), good: ['gente, terra e a arte deles'], loss: ['um povo a mais para acolher'], lock: v < 30 ? 'mais confiança' : null }, tomar: { name: 'Tomar à força', odds: clamp(f / (f + .8), .08, .95), good: ['gente, terra e talvez um saber'], loss: ['mortos, revolta e má fama'], lock: men < 1 ? 'guerreiros' : null } }[id]; if (w && !o.lock) o.lock = `${w} ${w > 1 ? 'ciclos' : 'ciclo'}`; o.price = price; return o;
    },
    tribeAct(s, t, id) {
      const q = this.tribeInfo(s, t, id), S = s.S; if (q.lock || !this.tribes.includes(t)) return null; t.cd[S.tag + id] = this.host.S.month + (id === 'comprar' ? 108 : 60); const ok = !!(s.luck ?? this.rng.chance(q.odds)), up = d => { t.v[S.tag] = clamp((t.v[S.tag] ?? 8) + d, -100, 100); }; let text;
      if (id === 'presente') { S.stock.food -= Math.min(S.stock.food * .2, 30 + S.era * 5); up(ok ? 24 : 2); text = ok ? `${t.n} dança até de manhã.` : `${t.n} aceita e não diz nada.`; } else if (id === 'comprar') { s.payLore(q.price); up(ok ? 7 : -4); text = ok ? this.tribeTeach(s, t, 'Comprado') : `${t.n} ensina um segredo que não funciona.`; } else if (id === 'convidar') { if (ok) { text = `${t.n} acende a fogueira ao lado da nossa.`; this.tribeTeach(s, t, 'Trazido'); this.joinTribe(s, t, 'convite'); } else { up(-6); text = `${t.n} prefere a própria fogueira.`; } } else { const d = s.fallen(ok ? .08 : .3); S.army.fought = S.month; for (const o of this.tribes) if (o !== t && this.far(o.x, o.y, t.x, t.y) < 40) o.v[S.tag] = clamp((o.v[S.tag] ?? 8) - 28, -100, 100); if (ok) { const learn = s.luck ?? s.rng.chance(.34 + S.vals.milit / 260), x = learn ? this.tribeTeach(s, t, 'Tomado') : 'Quem sabia o segredo fugiu com ele.'; this.joinTribe(s, t, 'forca'); text = `${t.n} cai. ${x}`; } else { up(-50); text = `${t.n} resiste no mato.${d ? ` Perdemos ${s.P(d)}.` : ''}`; } }
      if (s === this.host) s.log(ok ? 'good' : 'bad', text, t.x, t.y); return { ok, text };
    },
    tribeGesture(tag, id) { const h = this.host, t = this.tribeAt(tag); if (!t || h.S.watch || h.S.over || h.S.pending || !this.tribeKnown(h, t)) return false; const q = this.tribeAct(h, t, id); if (q) h.emit('result', { ok: q.ok, t: this.tribeNames[id], text: q.text }); return !!q; },
    tribeNames: { presente: 'Presentear', comprar: 'Comprar o segredo', convidar: 'Convidar a viver conosco', tomar: 'Tomar à força' },
    tribesYear() {
      const w = this.w, rng = this.rng; for (const t of [...this.tribes]) {
        let e = 0, n = 0; for (const s of this.sims) { const d = this.far(s.S.cx, s.S.cy, t.x, t.y); if (d < 60) { const k = 1 / (12 + d); e += s.S.era * k; n += k; } } const to = n ? Math.max(0, Math.floor(e / n - .6)) : 0; if (to > t.era && rng.chance(.22)) t.era = Math.min(7, t.era + 1); const cap = 6 + t.era * 2.2; t.pop = clamp(t.pop + (cap - t.pop) * .06 + rng.range(-.3, .4), 2, 24); for (const k in t.v) t.v[k] += (8 - t.v[k]) * .03;
        // Cercada pelo crescimento de um só povo, a aldeia se dissolve nele
        const c = {}; let m = 0; for (let a = 0; a < 28; a++) { const g = a / 28 * 6.283, x = Math.round(t.x + Math.cos(g) * 7), y = Math.round(t.y + Math.sin(g) * 7); if (!w.inb(x, y)) continue; m++; const o = w.own[w.i(x, y)]; if (o && o < TAG) c[o] = (c[o] || 0) + 1; } const k = Object.keys(c).sort((x, y) => c[y] - c[x])[0], s = k && this.byTag(+k); if (s && c[k] > m * .62 && rng.chance(.09)) this.joinTribe(s, t, 'cerco');
      }
      for (const s of this.sims) { if (!s.S.auto || !rng.chance(.012 + s.S.bold * .035)) continue; const L = []; for (const t of this.tribesNear(s).slice(0, 4)) { const v = s.S.vals, k = s.S.amb?.k, W = { presente: v.coop / 60, comprar: (v.work + v.curio) / 70 * (k === 'riqueza' || k === 'saber' ? 2 : 1), convidar: v.coop / 40 * (k === 'uniao' ? 2 : 1), tomar: v.milit / 90 * (k === 'conquista' ? 2.6 : 1) * (.4 + s.S.bold) }; for (const id in W) if (!this.tribeInfo(s, t, id).lock) L.push({ t, id, w: W[id] }); } if (L.length) { const c = rng.weighted(L, q => q.w); this.tribeAct(s, c.t, c.id); } }
    },
    year() { baseYear.call(this); this.tribesYear(); },
    pack() { return { ...basePack.call(this), tribes: this.tribes }; },

    /* ---------- saber pela conquista ---------- */
    battle(a, b, r, at) { const wa = a.S.army.won, n = this.sims.length, df = at && (at === a ? b : a), pay = df ? this.hired(df) : 0; if (pay) df.S.econ.gold -= Math.min(df.S.econ.gold, df.S.econ.gdp * pay); const x = baseBattle.call(this, a, b, r, at), win = a.S.army.won > wa ? a : b, los = win === a ? b : a; if (this.sims.length === n) { win.plunderLore(los, 1, .24); const gap = win.loreGap(los).length; if (gap) win.S.know += win.techCost(win.S.research || 'fogo') * .12 * Math.min(3, gap) * win.yields('attack'); } return x; },
    peace(a, b, t) { const s = this.get(a, b)?.war?.s || 0, win = s > 0 ? a : b, los = win === a ? b : a; basePeace.call(this, a, b, t); if (s) win.plunderLore(los, Math.min(3, Math.abs(s)), .38); },
    // Quem vive da troca paga para ser defendido
    hired(d) { const E = d.S.econ; return E.st > 1 && E.gold > 0 ? clamp(E.gold / Math.max(1, E.gdp * 3), 0, 1) * clamp(d.apt('troca') * 1.3 - .35, 0, .7) : 0; },
    defendPower(d, a) { return baseDef.call(this, d, a) * (1 + this.hired(d)); },
    absorb(w, l) { w.plunderLore(l, 4, .55); return baseAbsorb.call(this, w, l); },
  });
  Object.assign(SS, { ARTS, TRIBE_TAG: TAG });
})();
