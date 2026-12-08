/* Economia: nasce aos poucos, da dádiva à moeda, do banco à bolsa. Traz preços, tesouro, dívidas e crises, e também motivos para a guerra. */
var SS = globalThis.SS || (globalThis.SS = {});
(() => {
  const { Sim, Planet, TECHS, DILEMMAS, BLD, MNAME, clamp } = SS, P = Sim.prototype, PP = Planet.prototype, GOODS = ['food', 'wood', 'stone', 'metal'], BASE = { food: 1, wood: 1.2, stone: 1.4, metal: 2.4 };
  const has = (s, t) => s.S.techs[t] != null, T = (s, ...l) => l.filter(t => !has(s, t)).map(t => TECHS[t].name.toLowerCase()), era = (s, e) => s.S.era < e ? [`chegar à ${SS.ERAS[e].name}`] : [], bld = (s, t, n) => s.active(t).length ? [] : [n], pop = (s, n) => s.S.people.length < n ? [`população de ${s.P(n)}`] : [];

  /* ---------- etapas ----------
     need devolve o que falta. Ninguém salta etapas: cada uma se apoia na anterior. */
  const STAGES = [
    { name: 'Dádiva', d: 'Não há preço nem troco. Quem tem reparte, e todos lembram quem repartiu.', mods: {}, need: () => [] },
    { name: 'Escambo', d: 'Um cesto de grãos por uma pele. Cada troca é uma conversa.', mods: { trade: .04 }, need: s => [...(['ceramica', 'domesticacao', 'agricultura'].some(t => has(s, t)) ? [] : ['cerâmica, domesticação ou agricultura']), ...pop(s, 22)] },
    { name: 'Moeda de mercadoria', d: 'Todos aceitam a mesma coisa em troca de qualquer coisa. Nasce o tesouro, e com ele o imposto.', mods: { trade: .08 }, need: s => [...era(s, 2), ...(has(s, 'escrita') || has(s, 'metalurgia') ? [] : ['escrita ou metalurgia']), ...pop(s, 36)] },
    { name: 'Moeda cunhada', d: 'Um disco de metal com um rosto. Vale porque o governo diz que vale.', mods: { trade: .14, build: .02 }, need: s => [...T(s, 'moeda'), ...bld(s, 'market', 'um mercado')] },
    { name: 'Bancos e crédito', d: 'Dinheiro que ainda não existe constrói coisas que ainda não existem.', mods: { trade: .18, build: .06 }, need: s => [...era(s, 4), ...T(s, 'guildas'), ...bld(s, 'bank', 'uma casa bancária')] },
    { name: 'Capital industrial', d: 'Fábricas têm donos que nunca as viram. A bolsa sobe, e sobe, e sobe.', mods: { trade: .22, build: .1, metal: .05 }, need: s => [...era(s, 6), ...T(s, 'vapor'), ...bld(s, 'workshop', 'uma fábrica')] },
    { name: 'Moeda nacional', d: 'Um banco central regula o dinheiro, agora de papel e confiança.', mods: { trade: .24, build: .12 }, need: s => [...era(s, 7), ...T(s, 'eletricidade'), ...bld(s, 'school', 'uma universidade')] },
    { name: 'Economia digital', d: 'Fortunas cruzam o planeta em um piscar. Ninguém as carrega.', mods: { trade: .32, know: .04, build: .12 }, need: s => [...T(s, 'internet')] },
    { name: 'Abundância', d: 'Máquinas e estrelas fazem quase tudo. O preço virou lembrança de museu.', mods: { trade: .3, happy: 5, build: .15 }, need: s => [...T(s, 'automacao', 'fusao')] },
  ];
  /* tax = parte da produção que vira tesouro; risk = quanto favorece crises; ineq/corr = efeito nas mazelas */
  const POLICY = {
    costume: { name: 'Costume', d: 'Cada um negocia como aprendeu em casa.', tax: .07, risk: 1, l: { curio: -.4 }, mods: {}, min: 0 },
    comunal: { name: 'Celeiro comum', d: 'O excedente é de todos. Pouco luxo, pouca fome.', tax: .1, risk: .6, ineq: -8, l: { coop: 1 }, mods: { happy: 2, stab: 2, trade: -.1 }, min: 1, v: ['coop', 45] },
    livre: { name: 'Mercado livre', d: 'Impostos baixos, portas abertas. Uns sobem muito depressa.', tax: .06, risk: 1.5, ineq: 8, l: { liberty: .8, coop: -.6, work: .3 }, mods: { trade: .15, build: .05 }, min: 2, v: ['liberty', 42] },
    prot: { name: 'Protecionismo', d: 'Taxar o que vem de fora e vender o que é nosso. Os vizinhos não gostam.', tax: .11, risk: .9, ineq: 3, l: { milit: .5, liberty: -.4, work: .3 }, mods: { metal: .06, build: .05, trade: -.08 }, min: 3 },
    mista: { name: 'Economia mista', d: 'O mercado produz, o governo ampara.', tax: .14, risk: .8, ineq: -5, l: { coop: .5, liberty: .4 }, mods: { health: 3, stab: 2 }, min: 4 },
    plan: { name: 'Economia planejada', d: 'Um plano para cada fábrica e cada parafuso.', tax: .2, risk: .35, ineq: -12, corr: 5, l: { coop: .8, liberty: -.8 }, mods: { build: .1, metal: .06, trade: -.25, happy: -2 }, min: 5, v: ['coop', 50] },
  };
  const COIN = [['lua', 'luas'], ['florim', 'florins'], ['tostão', 'tostões'], ['dobra', 'dobras'], ['escama', 'escamas'], ['tari', 'taris'], ['vintém', 'vinténs'], ['coroa', 'coroas'], ['sol', 'sóis'], ['cruzeta', 'cruzetas']];
  const CRASH = { 2: 'Ninguém mais aceita a moeda', 3: 'A moeda perdeu o metal', 4: 'Corrida aos bancos', 5: 'A bolsa quebrou', 6: 'Grande recessão', 7: 'Pane nos mercados', 8: 'Pane nos mercados' };
  const WHY = { divida: 'uma dívida nunca paga', tarifa: 'portos fechados e tarifas', mercado: 'novos mercados', riqueza: 'a riqueza do vizinho', caravana: 'caravanas saqueadas e calotes' };

  TECHS.guildas.unlock = ['bank']; TECHS.guildas.desc += ' Libera casas bancárias.';
  BLD.bank = { id: 'bank', size: 2, name: ['Casa de trocas', 'Casa de trocas', 'Casa de trocas', 'Casa da moeda', 'Casa bancária', 'Casa bancária', 'Bolsa de valores', 'Banco central', 'Centro financeiro', 'Núcleo de trocas'], cost: { wood: 16, stone: 34, metal: 10 }, work: 12, slots: 3, job: 'trader', desc: 'Guarda o tesouro, empresta e faz o dinheiro circular.' };

  /* ---------- economia de cada povo ---------- */
  const baseApply = P.applyEff, baseEvents = P.eventsTick;
  Object.assign(P, {
    initEcon(loaded) {
      const S = this.S; if (S.econ) return; S.econ = { st: 0, since: [0], pol: 'costume', gold: 0, infl: 0, boom: 0, gdp: 0, net: 0, price: { ...BASE }, coin: null, crisis: 0, until: 0, last: -999, call: 0, crash: 0 };
      if (loaded) { while (S.econ.st < 8 && !STAGES[S.econ.st + 1].need(this).length) { S.econ.st++; S.econ.since.push(S.month); } if (S.econ.st > 1) S.econ.gold = S.people.length; }
    },
    money(v) { const n = Math.abs(v) * this.S.mult; return (v < 0 ? '−' : '') + SS.fmtPop(n); },
    coinName() { const S = this.S, E = S.econ; if (E.st < 3) return this.sea > 40 ? 'conchas' : S.hunt.pelts > .3 ? 'peles' : S.focus === 'farm' ? 'medidas de grão' : S.focus === 'metal' ? 'barras de cobre' : 'blocos de sal'; return (E.coin ||= COIN[SS.hashStr(S.name + S.cx) % COIN.length])[1]; },
    econMods() { const E = this.S.econ, m = { ...STAGES[E.st].mods }, add = o => { for (const k in o) m[k] = (m[k] || 0) + o[k]; }; add(POLICY[E.pol].mods); if (E.boom) { add({ build: E.boom * .08, happy: E.boom * 3 }); } if (E.infl > .04) add({ happy: -Math.min(9, E.infl * 28), stab: -Math.min(7, E.infl * 22), trade: -Math.min(.2, E.infl * .5) }); if (E.until > this.S.month) add({ build: -.1, trade: -.2, happy: -6, stab: -3 }); if (E.gold < 0) add({ stab: -Math.min(6, -E.gold / Math.max(20, E.gdp) * 2) }); return m; },
    econIll(k) { const E = this.S.econ, p = POLICY[E.pol]; return E.st < 2 ? (k === 'inequal' ? (p.ineq || 0) * .5 : 0) : k === 'inequal' ? Math.min(6, E.st * .8) + (p.ineq || 0) + (E.until > this.S.month ? 5 : 0) : k === 'corrup' ? (p.corr || 0) + 1 : k === 'crime' ? (E.until > this.S.month ? 5 : 0) : 0; },
    // O comércio pressiona por certas descobertas: quem já conta em conchas logo quer moedas
    econPull(id) { return { 2: 'moeda', 3: 'guildas', 4: 'vapor', 5: 'eletricidade', 6: 'internet' }[this.S.econ.st] === id ? 4 : 1; },
    econNext() { const E = this.S.econ; return E.st < 8 ? STAGES[E.st + 1].need(this) : []; },
    // Uma vez por mês, depois da produção
    econTick() {
      const { S, rng, n } = this, E = S.econ, f = this.flow, cap = this.cap(), eat = this.eat || 1; if (E.st < 8 && S.month % 3 === 0 && !this.econNext().length && rng.chance(.12)) this.econStage();
      // Preço: o que falta encarece, o que sobra barateia
      const want = { food: eat * 5, wood: cap.mat * .3, stone: cap.mat * .28, metal: S.era < 2 ? 0 : cap.mat * .25 }, g = this.goalCost(); for (const r of GOODS) { const t = clamp(((want[r] + (g[r] || 0)) / Math.max(4, S.stock[r])) ** .6, .35, 3.6) * BASE[r] * (1 + E.infl); E.price[r] += (t - E.price[r]) * .1; }
      // Valor do que se produz e do trabalho de quem não mexe com matéria
      let v = Math.max(0, f.food + eat) * E.price.food; for (const r of ['wood', 'stone', 'metal']) v += Math.max(0, f[r]) * E.price[r]; v += (n.trader || 0) * 2.4 * this.M.trade + (n.artisan || 0) * 2.2 + ((n.scholar || 0) + (n.doctor || 0) + (n.engineer || 0)) * 1.1 + (n.builder || 0) * .8; v *= 1 + E.st * .05 + E.boom * .08; E.gdp += (v - E.gdp) * .06;
      if (E.st < 2) return; const pl = POLICY[E.pol], tax = E.gdp * pl.tax * (1 - .45 * this.ill('corrup')) * (this.taxCut > S.month ? .6 : 1), out = (n.soldier || 0) * .55 + (n.guard || 0) * .35 + (n.scholar || 0) * .16 + (n.doctor || 0) * .25 + (n.priest || 0) * .08 + S.blds.length * .03 + E.gdp * (.018 + E.st * .0035 + (this.atWar() ? .045 : 0)) + Math.max(0, E.gold - E.gdp * 4) * .025 /* tesouro gordo se gasta em palácio, festa e obra */, net = tax - out; E.net += (net - E.net) * .08; E.gold += net;
      // Falta material para a obra: o tesouro compra do estoque alheio, se houver quem venda
      if (E.gold > 12 && S.goal && this.planet) { for (const r in g) { const lack = g[r] - S.stock[r]; if (lack > 0 && E.gold > lack * E.price[r] * 1.3) { const o = this.planet.seller(this, r); if (o) { const q = Math.min(lack, 4 + (n.trader || 0), o.S.stock[r] * .1), c = q * (E.price[r] + o.S.econ.price[r]) / 2; S.stock[r] += q; o.S.stock[r] -= q; E.gold -= c; o.S.econ.gold += c; } } } }
      // Sem dinheiro, o governo cunha mais: a conta chega nos preços
      if (E.gold < 0 && E.st > 2) { const x = Math.min(-E.gold, E.gdp * .05); E.gold += x; E.infl += x / Math.max(20, E.gdp) * .09; } if (E.st > 2) E.infl += Math.max(0, E.boom) * .0016 + (this.atWar() ? .0016 : 0) + .0003; E.infl = clamp(E.infl * (E.st > 5 ? .975 : .985), 0, 1.5); E.gold = clamp(E.gold, E.st < 3 ? 0 : -E.gdp * 3 - 20, E.gdp * 40 + 200);
      // Fartura no tesouro vira obra pública
      if (S.month % 12 === 7 && E.gold > E.gdp * 4 + 60 && !S.mods.some(m => m.n === 'Obras públicas')) { E.gold *= .6; S.mods.push({ n: 'Obras públicas', mods: { build: .1, know: .04, happy: 2 }, until: S.month + 72 }); }
      // Ciclo: otimismo alimenta otimismo até estourar
      E.boom = clamp(E.boom * .985 + rng.range(-.04, .043) * (.4 + E.st * .14), -1, 1); const p = (E.st > 4 ? .0011 : E.st > 2 ? .0006 : .0003) * pl.risk * (1 + Math.max(0, E.boom) * 2.5) * (1 + S.ills.inequal / 70) * (1 + E.infl * 3) * (E.gold < 0 ? 1.6 : 1) * (1 + this.burden() * .8) * (E.st === 8 ? .2 : 1); if (S.month > E.until + 180 && rng.chance(p)) this.econCrash();
    },
    econStage() { const S = this.S, E = S.econ, q = STAGES[++E.st]; E.since.push(S.month); if (E.st === 2) E.gold += 10 + S.people.length * .2; if ([2, 4, 5].includes(E.st)) E.call = 1; this.computeMods(); this.log('era', `Economia: ${q.name.toLowerCase()}.${E.st === 2 ? ` O povo passa a contar em ${this.coinName()}.` : E.st === 3 ? ` As primeiras moedas se chamam ${this.coinName()}.` : ''}`, S.cx, S.cy); this.emit('econ', { name: q.name, text: q.d }); },
    econCrash(from) { const { S, rng } = this, E = S.econ; if (E.st < 2 || E.until > S.month) return false; E.until = S.month + rng.int(26, 60); E.crisis = S.month; E.crash++; E.gold = E.gold > 0 ? E.gold * .5 : E.gold - E.gdp; E.boom = -.8; this.shift('coop', 1, CRASH[E.st]); this.log('bad', `${CRASH[E.st]}.${from ? ` A crise veio de ${from.S.name}.` : ''} Lojas fecham e filas se formam.`, S.cx, S.cy); this.emit('econ', { bad: 1, name: CRASH[E.st], text: from ? `A crise veio de ${from.S.name}.` : 'Lojas fecham e filas se formam.' }); if (this.planet && E.st > 3) for (const o of this.planet.partners(this)) { const r = this.planet.get(this, o); if ((r.st === 'comercio' || r.st === 'alianca') && o.S.econ.st > 3 && !o.S.over && rng.chance(.22)) o.econCrash(this); } return true; },
    applyEff(e, why) { baseApply.call(this, e, why); const S = this.S, E = S.econ; if (e.gold) E.gold += e.gold * (12 + E.gdp); if (e.infl) E.infl = clamp(E.infl + e.infl, 0, 1.5); if (e.relief) E.until = Math.max(S.month, E.until - e.relief * 12); if (e.pol && E.st >= POLICY[e.pol].min) E.pol = e.pol; if (e.blame && this.planet) for (const o of this.planet.partners(this)) { const r = this.planet.get(this, o); r.v = clamp(r.v - e.blame, -100, 100); } },

    /* ---------- conselho econômico ---------- */
    econWait() { return Math.max(0, Math.ceil((120 - (this.S.month - this.S.econ.last)) / 12)); },
    econCouncil() { const S = this.S; if (S.watch || S.pending || S.over || S.econ.st < 1 || this.econWait()) return false; S.econ.last = S.month; this.ask({ type: 'eco' }); return true; },
    econDecision() {
      const S = this.S, E = S.econ, lock = k => { const p = POLICY[k]; return E.st < p.min ? `chegar a ${STAGES[p.min].name.toLowerCase()}` : p.v && S.vals[p.v[0]] < p.v[1] ? `${SS.VALUES[p.v[0]].name.toLowerCase()} ${p.v[1]} (hoje ${Math.round(S.vals[p.v[0]])})` : null; };
      return { kind: 'Economia', title: E.until > S.month ? 'Quem vai pagar por isto?' : E.st > 4 ? 'De quem são as chaminés?' : 'Quem fica com o quê?', text: E.until > S.month ? 'As lojas estão fechadas e as ruas, cheias. Cada um tem certeza de que o outro fez a conta errada.' : 'A cidade produz mais do que come. Alguém precisa decidir o que fazer com a sobra, e quem decide nunca agrada a todos.', opts: Object.entries(POLICY).filter(([k]) => k !== 'costume' || E.pol === k).map(([k, p]) => ({ pol: k, keep: k === E.pol, t: k === E.pol ? `Manter: ${p.name}` : p.name, sub: `imposto de ${Math.round(p.tax * 100)}%`, d: p.d, mods: p.mods, ills: Object.fromEntries([['inequal', p.ineq], ['corrup', p.corr]].filter(x => x[1])), l: p.l, lock: k === E.pol ? null : lock(k) })) };
    },
    econChoose(p, o) { const S = this.S; S.econ.last = S.month; if (o.keep) { this.mood('stab', 2, 2); return; } S.econ.pol = o.pol; for (const k in o.l) if (Math.abs(o.l[k]) >= .5) this.shift(k, o.l[k] * 2.5, POLICY[o.pol].name); this.mood('stab', -3, 2); this.log('gov', `Rumo da economia: ${POLICY[o.pol].name.toLowerCase()}.`, S.cx, S.cy); },
    eventsTick() { if (baseEvents.call(this)) return true; const S = this.S, E = S.econ; if (S.people.length < 20) return false; if (E.call || (this.guest || S.watch) && E.st > 1 && S.month - E.last > 300 && this.rng.chance(.015)) { E.call = 0; E.last = S.month; this.ask({ type: 'eco' }); return true; } return false; },
  });

  /* ---------- comércio, dívida e motivos de guerra ---------- */
  const basePeace = PP.peace, baseAbsorb = PP.absorb, open = r => (r.st === 'comercio' || r.st === 'alianca') && !(r.emb > 0);
  Object.assign(PP, {
    seller(s, r) { return this.partners(s).filter(o => open(this.get(s, o)) && o.S.econ.st > 1 && o.S.stock[r] > 30 && o.S.econ.price[r] < s.S.econ.price[r] * .95).sort((a, b) => a.S.econ.price[r] - b.S.econ.price[r])[0] || null; },
    tradeVol(a, b) { const tr = s => (s.n.trader || 0) * .8 + Math.min(4, s.S.boats.length * .4) + 1.5, tar = s => s.S.econ.pol === 'prot' ? .6 : s.S.econ.pol === 'plan' ? .5 : 1; return Math.min(50, (tr(a) + tr(b)) * 2.2) * Math.sqrt(a.M.trade * b.M.trade) * tar(a) * tar(b); },
    // Uma vez por ciclo. Mercadorias mudam de mãos de verdade: saem do estoque de um e entram no do outro.
    exchange(a, b, r) {
      const vol = this.tradeVol(a, b); let tot = 0, bal = 0; const sell = (x, y) => { let q = null, best = 1.08; for (const g of GOODS) { if (g === 'metal' && Math.min(x.S.era, y.S.era) < 2) continue; const k = y.S.econ.price[g] / x.S.econ.price[g]; if (k > best && x.S.stock[g] > 25) { best = k; q = g; } } if (!q) return 0; const c = y.cap(), n = Math.min(vol, x.S.stock[q] * .22, Math.max(0, (q === 'food' ? c.food : c.mat) - y.S.stock[q])); if (n < .5) return 0; const p = (x.S.econ.price[q] + y.S.econ.price[q]) / 2; x.S.stock[q] -= n; y.S.stock[q] += n; r.g = q; return n * p; };
      const ab = sell(a, b), ba = sell(b, a); tot = ab + ba; bal = ab - ba; // a vendeu mais: b deve a diferença
      if (bal) { const [cr, de, v] = bal > 0 ? [a, b, bal] : [b, a, -bal]; if (Math.min(a.S.econ.st, b.S.econ.st) >= 2) { const pay = Math.min(v, Math.max(0, de.S.econ.gold * .5)); de.S.econ.gold -= pay; cr.S.econ.gold += pay; if (v - pay > 1 && Math.min(a.S.econ.st, b.S.econ.st) >= 3 && (r.debt?.by !== de.S.tag || r.debt.v < de.S.econ.gdp * 3)) this.owe(r, de, v - pay); } else { const g = GOODS.slice(0, 3).sort((p, q) => de.S.stock[q] - de.S.stock[p])[0], n = Math.min(de.S.stock[g] * .15, v / de.S.econ.price[g]); de.S.stock[g] -= n; cr.S.stock[g] += n; } } r.tr = Math.round(((r.tr || 0) * .7 + tot * .3) * 10) / 10; r.v = clamp(r.v + Math.min(1.3, tot / 45), -100, 100);
    },
    owe(r, who, v) { const d = r.debt; if (!d) r.debt = { by: who.S.tag, v, m: this.host.S.month }; else if (d.by === who.S.tag) d.v += v; else { d.v -= v; if (d.v < 0) r.debt = { by: who.S.tag, v: -d.v, m: this.host.S.month }; } if (r.debt && r.debt.v < 1) r.debt = null; },
    // O que x ganharia, em dinheiro, lutando contra y
    motive(x, y, r) {
      const E = x.S.econ, F = y.S.econ, now = this.host.S.month; if (E.st < 2) return null; if (r.debt && r.debt.by === y.S.tag && r.debt.v > 25 + F.gdp * 1.5 && now - r.debt.m > 96) return 'divida'; if (r.raid && r.raid.by === y.S.tag && now - r.raid.m < 60) return 'caravana'; if (E.st >= 3 && (r.emb > 0 && r.embBy === y.S.tag || F.pol === 'prot' && r.v < 5)) return 'tarifa';
      if (E.st >= 5 && F.st <= E.st - 2 && E.pol !== 'plan' && this.power(y) < this.power(x) * .7) return 'mercado'; if (F.gold > E.gold * 2.5 + 60 && F.gdp > E.gdp * .6 && x.S.vals.milit > 48 && r.st === 'contato') return 'riqueza'; return null;
    },
    econPair(a, b, r) {
      const rng = this.rng, h = this.host, now = h.S.month; if (r.emb > 0) { r.emb--; r.v = clamp(r.v - 1.2, -100, 100); } if (r.st === 'guerra') { r.tr = 0; return false; } if (a.S.econ.st && b.S.econ.st && open(r)) this.exchange(a, b, r); else r.tr = Math.round((r.tr || 0) * .6 * 10) / 10;
      if (r.debt) { const d = this.byTag(r.debt.by), c = d === a ? b : a; if (!d) r.debt = null; else { r.debt.v *= 1.03; const pay = Math.min(r.debt.v, Math.max(0, d.S.econ.gold * .22)); d.S.econ.gold -= pay; c.S.econ.gold += pay; r.debt.v -= pay; if (r.debt.v < 1) r.debt = null; else if (r.debt.v > d.S.econ.gdp * 5 + 60) { r.debt = null; r.v = clamp(r.v - 26, -100, 100); r.raid = { by: d.S.tag, m: now }; this.news('bad', `${d.S.name} anuncia que não vai pagar o que deve a ${c.S.name}.`, d, c); if (rng.chance(.4)) c.econCrash(d); } else if (now - r.debt.m > 96) r.v = clamp(r.v - .9, -100, 100); } }
      if (r.open) { const w = this.byTag(r.open.by), l = w === a ? b : a; if (!w || r.open.until < now) r.open = null; else { const v = l.S.econ.gdp * .5; l.S.econ.gold -= v; w.S.econ.gold += v; r.v = clamp(r.v - 1, -100, 100); if (l === h && now % 60 === 0) h.log('bad', `O tratado imposto por ${w.S.name} continua drenando o nosso tesouro.`); } }
      // Caravanas são tentação para quem já não gosta de nós
      if (open(r) && r.tr > 4 && r.v < 30 && rng.chance(.02)) { const z = a.S.ills.crime + a.S.vals.milit > b.S.ills.crime + b.S.vals.milit ? a : b, o = z === a ? b : a; if (z !== h || h.S.auto) { r.raid = { by: z.S.tag, m: now }; r.v = clamp(r.v - 10, -100, 100); z.S.econ.gold += r.tr * .5; this.news('bad', `Uma caravana de ${o.S.name} é saqueada em terras de ${z.S.name}.`, o, z); } }
      // Retaliação: quem é taxado ou saqueado pode fechar os portos antes de pegar em armas
      const bond = clamp((r.tr || 0) / 50, 0, .8); for (const x of rng.chance(.5) ? [a, b] : [b, a]) {
        const y = x === a ? b : a, why = this.motive(x, y, r); if (!why || r.st === 'alianca' || now - r.m < 60 || !this.canMeet(a, b)) continue; if (x !== h && why !== 'mercado' && why !== 'riqueza' && why !== 'terra' && !r.emb && x.S.econ.st > 2 && rng.chance(.05)) { this.embargo(x, y, r); return false; }
        const heat = { divida: 1.5, tarifa: .9, mercado: 1.1, riqueza: .8, caravana: 2, terra: 1.2 }[why], p = .02 * heat * (.2 + x.S.vals.milit / 60) * (r.v < -20 ? 1.6 : r.v > 25 ? .35 : 1) * (1 - bond) * this.deter(x, y) * this.worth(x, y) * (x.S.econ.until > now ? 1.6 : 1); if (!rng.chance(x === h ? p * 2.5 : p)) continue;
        if (x === h && !h.S.auto) { if (now - (h.S.lastEcon ?? -999) > 200 && !h.S.dip.some(d => d.k === 'econ')) { h.S.lastEcon = now; h.S.dip.push({ k: 'econ', w: y.S.tag, why }); } continue; } if (SS.POST[x.S.army.post].share < .02) continue; this.econWar(x, y, why); return true;
      } return false;
    },
    embargo(x, y, r) { r.emb = 8; r.embBy = x.S.tag; r.v = clamp(r.v - 9, -100, 100); this.news('bad', `${x.S.name} fecha seus mercados a ${y.S.name}.`, x, y); },
    econWar(x, y, why) { const i = this.sims.indexOf(x) < this.sims.indexOf(y), a = i ? x : y, b = i ? y : x; this.declare(x, y, a, b); this.get(a, b).war.eco = { by: x.S.tag, why }; this.news('bad', `O motivo: ${WHY[why]}.`, x, y); },
    // Fim de uma guerra por dinheiro: o vencedor cobra, o perdedor paga
    peace(a, b, tribute) {
      const r = this.get(a, b), w = r.war, eco = w?.eco, s = w?.s || 0, win = s > 0 ? a : b, los = win === a ? b : a; basePeace.call(this, a, b, tribute); if (s && (eco || tribute)) { const g = Math.max(0, los.S.econ.gold) * .4; los.S.econ.gold -= g; win.S.econ.gold += g; } if (!eco || !s) return; const now = this.host.S.month;
      if (eco.by !== win.S.tag) { if (eco.why === 'divida') { r.debt = null; this.news('good', `${win.S.name} venceu e não deve mais nada a ${los.S.name}.`, win, los); } return; } if (eco.why === 'divida' && r.debt) { const v = Math.min(r.debt.v, los.S.econ.gdp * 3); los.S.econ.gold -= v; win.S.econ.gold += v; r.debt = null; this.news('info', `${los.S.name} entrega o que devia a ${win.S.name}.`, win, los); }
      else if (eco.why === 'tarifa' || eco.why === 'mercado') { r.emb = 0; r.open = { by: win.S.tag, until: now + 240 }; this.set(a, b, 'comercio'); if (los.S.econ.pol === 'prot') los.S.econ.pol = 'costume'; this.news('gov', `${los.S.name} é obrigado a abrir seus portos a ${win.S.name}.`, los, win); } r.raid = null;
    },
    absorb(w, l) { w.S.econ.gold += Math.max(0, l.S.econ.gold) * .7; return baseAbsorb.call(this, w, l); },
    // Opções do jogador
    econOptions(h, b, r, O) {
      const o = [], E = h.S.econ; if (r.st === 'guerra' || E.st < 2) return o; if (r.debt) { const we = r.debt.by === h.S.tag; o.push(we ? O('Quitar a dívida', `Devemos ${h.money(r.debt.v)} ${h.coinName()}.`, 'quitar', { work: .5, coop: .4 }, {}, E.gold < r.debt.v ? `tesouro de ${h.money(r.debt.v)} (hoje ${h.money(E.gold)})` : null) : O('Perdoar a dívida', `Nos devem ${h.money(r.debt.v)} ${h.coinName()}. Gratidão também rende.`, 'perdoar', { coop: 1 })); }
      if (r.st !== 'contato' || r.emb > 0) o.push(r.emb > 0 && r.embBy === h.S.tag ? O('Reabrir os mercados', 'As caravanas voltam.', 'reabrir', { liberty: .5, coop: .4 }) : O('Decretar embargo', 'Nada entra, nada sai.', 'embargo', { milit: .4, liberty: -.5 }, {}, r.st === 'alianca' ? 'não ser aliado' : r.emb > 0 ? 'o fim do embargo deles' : null)); const why = this.motive(h, b, r); if (why) o.push(O('Guerra por interesse', `O motivo: ${WHY[why]}.`, 'gecon', { milit: .8, coop: -.6 }, {}, r.st === 'alianca' ? 'não ser aliado' : null)); return o;
    },
    econDecisions(p, h, b, O) {
      if (p.k !== 'econ') return {}; const N = b.S.name, r = this.get(h, b), txt = { divida: `${N} nos deve ${h.money(r.debt?.v || 0)} ${h.coinName()} há muito tempo. Os credores perderam a paciência.`, tarifa: `${N} fechou as portas aos nossos produtos. Os armazéns estão cheios, e os donos dos armazéns, furiosos.`, mercado: `Produzimos mais do que conseguimos vender. ${N} tem gente, terras e nenhuma fábrica.`, riqueza: `O tesouro de ${N} brilha daqui. Nas tavernas, já se fala em quantos dias de marcha são.`, caravana: `Uma caravana nossa foi saqueada em terras de ${N}. Voltaram os camelos. Só os camelos.`, terra: `Do outro lado da fronteira nova ainda se fala a nossa língua. ${N} chama aquelas ruas de suas.` }[p.why];
      return { econ: { title: { divida: 'A conta venceu', tarifa: 'Portas fechadas', mercado: 'Sobra aqui, falta lá', riqueza: 'O brilho do vizinho', caravana: 'A caravana que não chegou', terra: 'A terra que era nossa' }[p.why], text: txt, opts: [{ ...O('Ir à guerra', 'O lucro virá depois. Os mortos, antes.', 'gecon', { milit: .9, coop: -.6 }), why: p.why }, O('Decretar embargo', 'Que sintam falta de nós.', 'embargo', { liberty: -.4, milit: .2, work: .2 }, {}, r.emb > 0 ? 'o fim do embargo atual' : null), O('Negociar', 'Uma mesa comprida e muita paciência.', 'acordo', { coop: .7, curio: .3 }), O('Deixar para lá', 'Nem toda conta vale uma guerra.', 'nada', { milit: -.6 })] } };
    },
    econChoose(p, o, h, b, r) {
      const v = x => { r.v = clamp(r.v + x, -100, 100); }; switch (o.do) {
        case 'gecon': this.econWar(h, b, o.why || this.motive(h, b, r) || 'riqueza'); h.shift('milit', 3, 'Guerra por interesse'); return true; case 'embargo': this.embargo(h, b, r); return true; case 'reabrir': r.emb = 0; v(8); return true; case 'quitar': h.S.econ.gold -= r.debt.v; b.S.econ.gold += r.debt.v; r.debt = null; v(14); return true; case 'perdoar': r.debt = null; v(24); h.shift('coop', 2, `Perdão a ${b.S.name}`); return true;
        case 'acordo': if (r.debt && r.debt.by === b.S.tag) r.debt.v *= .6; r.emb = 0; r.raid = null; v(10); return true;
      } return false;
    },
  });

  /* ---------- dilemas ----------
     gold = múltiplos da produção de um mês; infl = inflação; relief = encurta a crise; pol = rumo; blame = piora as relações */
  const crisis = S => S.econ.until > S.month && S.month - S.econ.crisis < 24;
  DILEMMAS.push(
    { id: 'crise', min: 2, max: 9, urgent: true, title: 'Filas na porta do banco', text: 'O dinheiro que ontem comprava um boi hoje compra uma promessa. A cidade inteira quer saber o que o governo vai fazer.', when: crisis, repeat: 12, opts: [
      { t: 'Contratar quem perdeu tudo', d: 'Pontes e estradas, pagas com o que resta.', eff: { gold: -2.5, relief: 2, stab: 5, ills: { crime: -4 } }, lean: { coop: .9 } }, { t: 'Apertar os cintos', d: 'As contas fecham. As lojas também.', eff: { gold: 1.5, happy: -8, relief: 1, ills: { inequal: 5 } }, lean: { coop: -.6, work: .5 } }, { t: 'Fabricar mais dinheiro', d: 'Amanhã a gente vê.', eff: { gold: 4, infl: .28, happy: 3 }, lean: { work: -.5, curio: -.2 } }, { t: 'Culpar os estrangeiros', d: 'Um inimigo custa menos que um pão.', eff: { blame: 16, stab: 7, vals: { milit: 5 }, ills: { intol: 8 } }, lean: { milit: .9, liberty: -.4 } }] },
    { id: 'divida_pobre', min: 2, max: 5, title: 'Trabalhar pelo que se deve', text: 'Uma família perdeu a colheita e pediu emprestado. Agora os filhos trabalham para o credor, e os netos vão trabalhar também.', when: S => S.econ.st > 1 && S.ills.inequal > 26, opts: [
      { t: 'Apagar todas as dívidas', d: 'As tábuas são quebradas na praça.', eff: { happy: 8, gold: -1.5, ills: { inequal: -12 }, vals: { coop: 5 } }, lean: { coop: 1 } }, { t: 'Limitar os juros', d: 'Dever, sim. Para sempre, não.', eff: { stab: 4, ills: { inequal: -5 } }, lean: { coop: .4, liberty: .3 } }, { t: 'Contrato é contrato', d: 'Os credores agradecem com jantares.', eff: { gold: 2, ills: { inequal: 9, corrup: 4 } }, lean: { coop: -.9 } }] },
    { id: 'usura', min: 3, max: 6, title: 'O pecado dos juros', text: 'Os templos dizem que o tempo pertence aos deuses, e que cobrar por ele é roubo. Os banqueiros rezam na primeira fila.', when: S => S.econ.st > 2 && S.rel.dev > 40, opts: [
      { t: 'Proibir os juros', d: 'Empresta-se por amizade, ou não se empresta.', eff: { dev: 6, mod: 'Juros proibidos', mods: { trade: -.12, stab: 4 }, years: 30, ills: { inequal: -6 } }, lean: { faith: 1 } }, { t: 'Permitir e taxar', d: 'Uma parte para o tesouro, outra para o altar.', eff: { gold: 2.5, dev: -3 }, lean: { work: .5, faith: -.2 } }, { t: 'Deixar os bancos em paz', d: 'O céu não paga salários.', eff: { dev: -8, mod: 'Crédito fácil', mods: { trade: .12, build: .06 }, years: 25, ills: { inequal: 5 } }, lean: { liberty: .6, faith: -.8 } }] },
    { id: 'monopolio', min: 5, max: 9, title: 'Um dono para tudo', text: 'A mesma família é dona do trigo, do moinho, da estrada e do jornal que explica por que isso é bom.', when: S => S.econ.st > 3 && S.ills.inequal > 24 && S.econ.pol !== 'plan', repeat: 50, opts: [
      { t: 'Dividir a empresa', d: 'Doze pedaços, doze concorrentes.', eff: { ills: { inequal: -9, corrup: -5 }, vals: { liberty: 3 } }, lean: { liberty: .7, coop: .4 } }, { t: 'Passar tudo ao governo', d: 'O dono agora é todo mundo. Ou ninguém.', eff: { gold: 3, pol: 'plan', ills: { inequal: -7, corrup: 5 } }, lean: { coop: .8, liberty: -.5 } }, { t: 'Aceitar a doação deles', d: 'O palácio ganhou um teto novo.', eff: { gold: 4, ills: { inequal: 8, corrup: 10 } }, lean: { coop: -.9 } }] },
    { id: 'renda', min: 8, max: 9, title: 'E se ninguém precisasse?', text: 'As máquinas trabalham, e a conta do mercado continua chegando. Alguém propõe pagar a todos, só por existirem.', when: S => S.econ.st > 6, opts: [
      { t: 'Renda para todos', d: 'Um piso embaixo de cada vida.', eff: { gold: -3, happy: 10, mod: 'Renda para todos', mods: { happy: 4, health: 3 }, ills: { inequal: -14, crime: -6 } }, lean: { coop: 1, liberty: .3 } }, { t: 'Taxar as máquinas', d: 'Elas não reclamam.', eff: { gold: 4, mod: 'Imposto das máquinas', mods: { build: -.05 }, years: 30, ills: { inequal: -6 } }, lean: { coop: .5 } }, { t: 'Quem quiser, que se reinvente', d: 'Há cursos. Pagos.', eff: { ills: { inequal: 10, vice: 6 }, vals: { work: 4 } }, lean: { work: .8, coop: -.7 } }] });

  Object.assign(SS, { ECON: STAGES, POLICY, ECON_BASE: BASE, ECON_WHY: WHY });
})();
