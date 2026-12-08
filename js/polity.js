/* Governar: toda decisão tem ganho, custo e risco; mudar de rumo leva tempo; e, da Era Moderna em diante, o povo avalia quem manda. */
var SS = globalThis.SS || (globalThis.SS = {});
(() => {
  const { Sim, GOVS, DILEMMAS, SACRED, ERA_CYCLES, clamp } = SS, P = Sim.prototype, baseApply = P.applyEff, baseDecision = P.decision, baseChoose = P.choose, baseCost = P.techCost;
  const DEMO = new Set(['República', 'Democracia', 'Libertário']), POSITIVE = ['happy', 'stab', 'food', 'wood', 'stone', 'metal', 'know', 'knowPct', 'foodPct', 'pop', 'gold', 'xp', 'relief', 'trees', 'polldrop', 'serv'], NEGATIVE = ['climate', 'infl', 'blame'];

  /* ---------- aprovação: a conversa com o povo ---------- */
  DILEMMAS.push({ id: 'contrato', min: 7, max: 9, title: 'O que vocês fazem por nós?', text: 'A pergunta saiu de uma fila de hospital, passou por uma escola sem professores e chegou à praça. Agora espera uma resposta.', when: S => S.appr.v < 44, repeat: 14, opts: [
    { t: 'Investir em saúde, ensino e segurança', d: 'Caro, lento e difícil de inaugurar sem terminar.', eff: { gold: -3, serv: 1, happy: 3, vals: { coop: 2 } }, lean: { coop: .9 } },
    { t: 'Prestar contas em público', d: 'Cada gasto na parede. Cada erro também.', eff: { stab: -5, happy: 4, ills: { corrup: -9 }, vals: { liberty: 4 } }, lean: { liberty: .8, curio: .3 } },
    { t: 'Propaganda e censura', d: 'Quem não sabe, não cobra.', eff: { ctrl: .3, stab: 7, gold: -1, ills: { intol: 5, corrup: 4 }, vals: { liberty: -6 } }, lean: { liberty: -1 } },
    { t: 'Levar a política ao altar', d: 'Reclamar do governo passa a soar como pecado.', eff: { ctrl: .28, dev: 8, stab: 5, knowPct: -.15, ills: { fanat: 6 }, vals: { faith: 5 } }, lean: { faith: 1, curio: -.3 } },
    { t: 'Ensinar só o necessário', d: 'Contas e obediência. História, não.', eff: { ctrl: .25, gold: 2, mod: 'Escolas vigiadas', mods: { know: -.15, stab: 4 }, years: 20, vals: { curio: -7 } }, lean: { curio: -.9, liberty: -.5 } }] });

  /* ---------- ganhos e perdas de uma escolha ---------- */
  const KW = { happy: 1, stab: 1, food: .08, wood: .08, stone: .08, metal: .1, know: .04, knowPct: 14, foodPct: 20, pop: 1.2, gold: 2, xp: 20, relief: 4, trees: 60, polldrop: 20, climate: -60, infl: -20, blame: -.5, serv: 8, game: 12, sev: -.5, folk: -.2, rift: -.25 };
  function weigh(e) {
    let g = 0, l = 0; const put = v => { if (v > 0) g += v; else l -= v; };
    for (const k in e || {}) { const v = e[k]; if (k === 'mods') for (const m in v) put(SS.ABS[m] ? v[m] : v[m] * 40 * (m === 'poll' ? -1 : 1)); else if (k === 'ills') for (const m in v) put(-v[m] * .6); else if (k === 'works') put(v.length * 5); else if (KW[k] && typeof v === 'number') put(v * KW[k]); }
    return { g, l };
  }
  // Nenhuma opção é só ganho ou só perda: o que falta é completado conforme o que ela exige do povo
  const PRICE = { liberty: [{ stab: -3 }, { happy: -3 }], work: [{ happy: -3 }, { knowPct: -.06 }], coop: [{ foodPct: -.06 }, { stab: -3 }], faith: [{ knowPct: -.06 }, { stab: -3 }], curio: [{ stab: -3 }, { happy: -3 }], eco: [{ foodPct: -.06 }, { trees: -.02 }], milit: [{ happy: -3 }, { stab: -2 }], birth: [{ foodPct: -.06 }, { happy: -2 }] };
  for (const d of DILEMMAS) for (const o of d.opts) {
    const w = weigh(o.eff), k = Object.keys(o.lean || {}).sort((a, b) => Math.abs(o.lean[b]) - Math.abs(o.lean[a]))[0] || 'coop';
    if (w.l < 1) for (const [q, v] of Object.entries(PRICE[k][(o.lean?.[k] ?? 1) >= 0 ? 0 : 1])) { if (o.eff[q] == null) o.eff[q] = v; else if (o.eff[q] < 0) o.eff[q] += v; else { const z = ['happy', 'stab', 'foodPct', 'knowPct'].find(z => o.eff[z] == null); o.eff[z] = z.endsWith('Pct') ? -.08 : -3; } }
    if (w.g < 1) { const q = (k === 'liberty' || k === 'coop' ? ['stab', 'happy', 'foodPct'] : ['happy', 'stab', 'foodPct']).find(q => o.eff[q] == null) || 'know'; o.eff[q] = q === 'foodPct' ? .15 : q === 'know' ? (o.eff.know || 0) + 60 : 4; } // nunca no mesmo efeito: um anularia o outro
  }
  /* Quando dá errado, a ideia não sai do papel: o custo é pago, o tempo passa e nada do prometido acontece.
     Crença, lei, postura e obra só valem quando dão certo. */
  function failEff(e) {
    const o = {}; for (const k in e) {
      const v = e[k]; if (k === 'works' || k === 'mod' || k === 'years') continue;
      if (k === 'mods') { const m = {}; for (const q in v) if (q === 'poll' ? v[q] > 0 : v[q] < 0) m[q] = v[q]; if (Object.keys(m).length) { o.mod = `${e.mod}: deu errado`; o.mods = m; o.years = Math.min(12, e.years || 12); } }
      else if (k === 'ills') { o.ills ||= {}; for (const q in v) if (v[q] > 0) o.ills[q] = v[q]; } else if (k === 'sev') o.sev = 7; else if (k === 'rift') o.rift = 10;
      else if (POSITIVE.includes(k)) { if (v < 0) o[k] = k === 'pop' ? v : Math.round(v * 115) / 100; } else if (NEGATIVE.includes(k) && v > 0) o[k] = v;
    }
    o.stab = (o.stab || 0) - 4; o.happy = (o.happy || 0) - 3; return o;
  }

  // O que torna um povo capaz de cumprir cada tipo de promessa
  const CAP = { milit: s => clamp(s.st.cov.guard * .5 + s.S.army.xp * .5, 0, 1), faith: s => clamp(s.S.rel.dev / 100 * .6 + s.st.cov.temple * .4, 0, 1), curio: s => clamp(s.st.cov.school * .6 + s.S.vals.curio / 250, 0, 1), coop: s => s.S.happy / 100, work: s => clamp(s.S.health / 200 + s.S.tool + s.S.vals.work / 300, 0, 1), eco: s => 1 - s.st.deforest, liberty: s => 1 - s.S.ills.intol / 100, birth: s => s.S.health / 100 };
  Object.assign(P, {
    initPolity() { const S = this.S; S.appr ||= { v: 60, ctrl: 0, aware: 0, eye: 0, last: -999 }; S.gvNow ||= S.gov; S.trans ??= null; },
    /* ---------- chance de dar certo ----------
       Pesa a capacidade do povo naquilo, o apoio, a ordem, a honestidade de quem executa e o tamanho da promessa. */
    odds(p, q) {
      const S = this.S, pl = this.planet; if (q.sure) return null; if (q.keep) return .95; if (p.type === 'alien') return null; if (p.type === 'dip') { if (!q.do || q.do === 'nada') return null; const o = pl.dipOdds(p, q, this); if (o != null) return o; }
      if (p.type === 'falta' && q.falta === 'lutar') { const nb = this.richNeighbor(p.r); if (!nb) return .5; q.book = pl.warBook(this, nb); q.worth = clamp(pl.worth(this, nb), .1, 1.8); return q.book.p; }
      const l = q.l || {}, fit = q.gov ? clamp(this.govFit(q.gov), -1, 1) : this.fit(l), w = q.eff ? weigh(q.eff) : { g: 8, l: 4 }; let c = 0, n = 0; for (const k in l) { const a = Math.abs(l[k]); c += (l[k] > 0 ? CAP[k](this) : .5) * a; n += a; }
      return clamp(.62 + fit * .2 + ((n ? c / n : .5) - .45) * .3 + (S.stab - 50) / 260 - this.ill('corrup') * .16 - this.hunger * .2 + (S.era >= 7 ? (S.appr.v - 50) / 400 : 0) - Math.min(.16, Math.max(0, w.g - 8) * .006) + (q.end ? .25 : 0), .12, .95);
    },
    // Quem decide sozinho também pesa o risco, não só a vontade
    decision() {
      const o = baseDecision.call(this), p = this.S.pending; if (!o) return o; let s = 0; for (const q of o.opts) { q.odds = this.odds(p, q); if (q.eff && q.odds != null && Object.keys(q.eff).length) q.fail = failEff(q.eff); if (q.odds != null) q.lean *= .45 + q.odds * .8; if (q.worth != null) q.lean *= q.worth; s += q.lean; }
      if (s > 0) for (const q of o.opts) q.lean /= s; return o;
    },
    choose(i) {
      const S = this.S, p = S.pending, o = this.decision()?.opts[i]; if (!o || o.lock) return; const ok = o.odds == null ? true : !!(this.luck ?? this.rng.chance(o.odds)), tell = (t, log) => { if (log) this.log('bad', t, S.cx, S.cy); this.emit('result', { ok, t: o.t, text: t }); };
      if (!ok && p.type === 'destiny') { S.pending = null; S.ship = .72; S.stock.metal *= .5; this.mood('happy', -10, 3); return tell('A nave explode na plataforma. Ninguém desiste, mas será preciso reconstruir parte dela.', 1); }
      if (!ok && this.stall(p, o, tell)) return; if (!ok && p.type === 'falta' && o.falta === 'trocar') { S.pending = null; const nb = this.richNeighbor(p.r); if (nb) this.planet.get(this, nb).v -= 6; this.mood('happy', -4, 2); return tell(`${nb?.S.name || 'O vizinho'} não aceita a troca. Continuamos sem o que falta.`, 1); }
      this.ok = ok; const pop = S.people.length; baseChoose.call(this, i); this.ok = null; if (o.odds == null || o.keep) return; const war = o.falta === 'lutar' || ['guerra', 'santa', 'gecon'].includes(o.do);
      if (war) return tell('A guerra começou. O resultado se decide em campo.'); if (p.type === 'dip') return tell(this.planet.failText || (ok ? 'Deu certo.' : 'A proposta foi recusada.')); if (ok) return tell('Deu certo.');
      if (p.type === 'fig') return tell(o.f > 1 ? `A praça não segue ${p.n}. Nada mudou.` : 'O resultado ficou longe do prometido.'); if (p.type === 'cri') return tell('A resposta não saiu do papel, e a crise cresceu.', 1); if (p.type === 'dil') { const d = DILEMMAS.find(d => d.id === p.id); (S.retry ||= {})[p.id] = S.month + 72; if (d?.urgent) S.retry[p.id] = S.month + 12; }
      if (o.falta === 'partir') { this.lose(pop * .08); tell('A travessia foi dura, e muitos ficaram pelo caminho.', 1); } else tell(`${o.t}: não saiu do papel. O custo ficou, e o tempo passou.`, 1);
    },
    // Mudanças de rumo que falham não acontecem: paga-se o preço, e é preciso tentar de novo mais tarde
    stall(p, o, tell) {
      const S = this.S, pay = x => { for (const r of ['food', 'wood', 'stone']) S.stock[r] *= 1 - x; if (S.econ.st > 1) S.econ.gold -= S.econ.gdp * x * 4; }; if (!['gov', 'path', 'mil', 'eco'].includes(p.type) || o.keep) return false; S.pending = null; pay(.1); this.mood('happy', -4, 3);
      if (p.type === 'gov') { this.mood('stab', p.revolt ? -4 : -9, 4); S.govWait = S.month + (S.gov === 'bando' ? 10 : 24); if (p.revolt) { const n = this.lose(S.people.length * .03); S.lowStab = 10; S.revoltAt = S.month + 14; tell(`A praça se divide e o novo governo não nasce. ${n ? this.toll(n) + ' nas ruas.' : ''}`, 1); } else { S.lastReform = S.month - 60; tell(`${GOVS[o.gov].name}: a mudança não passou. Continua ${GOVS[S.gov].name.toLowerCase()}, e vai ser preciso tentar de novo.`, 1); } } else if (p.type === 'path') { const n = (p.again || 0) + 1; if (n < 3) S.pendPath = { at: S.month + 72, apoc: p.apoc, again: n }; else S.pathNo = S.era; /* na terceira recusa dos fatos, o assunto esfria */ tell(`${SS.PATHS[o.path].name}: os primeiros inventos falharam. O povo segue como estava e pode tentar de novo.`, 1); } else if (p.type === 'mil') { S.army.last = S.month - 72; tell('A ordem não foi cumprida. A postura militar continua a mesma.', 1); } else { S.econ.last = S.month - 72; tell('As novas regras não pegaram. A economia segue como era.', 1); } this.computeMods(); this.emit('chosen', { o }); return true;
    },
    applyEff(e, why) { if (this.ok === false && !e._f) e = { ...failEff(e), _f: 1 }; baseApply.call(this, e, why); const S = this.S; if (e.ctrl) S.appr.ctrl = clamp(S.appr.ctrl + e.ctrl, 0, .6); if (e.serv > .5) for (const t of this.weakServices().slice(0, 2)) this.raise(t); },

    /* ---------- mudança de rumo ----------
       O governo novo assume aos poucos: em cerca de cinco ciclos as leis são outras, e em dez o povo também é. */
    govTick() {
      const S = this.S; if (S.gvNow !== S.gov) { S.trans = { from: S.gvNow, m: S.month, d: Math.round((S.gvNow === 'bando' ? 18 : 54) * (S.hard ? 1.7 : 1)) }; S.hard = 0; S.gvNow = S.gov; } const t = S.trans; if (t && S.hard) { t.d = Math.round(t.d * 1.7); S.hard = 0; } if (t && S.month - t.m > t.d * 2.2) S.trans = null;
      for (const b of S.blds) if (b.gv !== S.gov && this.rng.chance(b.gv ? .05 : 1)) { b.gv = S.gov; this.w.mark(this.w.i(b.x, b.y)); } // bandeiras e cores mudam casa a casa
    },
    transK() { const t = this.S.trans; return t ? clamp((this.S.month - t.m) / t.d, 0, 1) : 1; },
    govBlend(f) { const S = this.S, k = this.transK(), a = GOVS[S.gov][f]; if (k >= 1) return a; const b = GOVS[S.trans.from][f], o = {}; for (const q of new Set([...Object.keys(a), ...Object.keys(b)])) o[q] = (a[q] || 0) * k + (b[q] || 0) * (1 - k); return o; },
    // Uma vez por ciclo, depois de uma mudança: o povo aprende a viver sob as novas ideias
    transYear() { const S = this.S; if (!S.trans) return; const l = GOVS[S.gov].lean; for (const k in l) { const v = l[k] * 2.6 * Math.min(1, (l[k] > 0 ? 100 - S.vals0[k] : S.vals0[k]) / 60); S.vals0[k] = clamp(S.vals0[k] + v, 0, 100); S.vals[k] = clamp(S.vals[k] + v, 0, 100); } },
    // Quem demora demais numa era aprende com o que já viu: nenhum povo fica preso para sempre
    lag() { const S = this.S, n = ERA_CYCLES[S.era], c = (S.month - (S.eraStart[S.era] || 0)) / 12; return clamp(1 - Math.max(0, c - n * .7) / n, .18, 1); },
    techCost(id) { return Math.max(1, Math.round(baseCost.call(this, id) * this.lag() * (1 + this.burden() * .35))); },

    /* ---------- aprovação ----------
       Da Era Moderna em diante, o povo julga saúde, ensino e segurança. Mas só cobra quem sabe que pode cobrar:
       a ignorância, a censura e o púlpito baixam a exigência. */
    triad() { const { S, st } = this, c = st.cov; return { saude: clamp(S.health * .65 + c.hospital * 38, 0, 100), ensino: clamp(c.school * 78 + S.vals.curio * .22, 0, 100), seguranca: clamp(88 - S.ills.crime * 1.05 + c.guard * 24 - (this.atWar() ? 12 : 0), 0, 100) }; },
    weakServices() { const t = this.triad(); return [['hospital', t.saude], ['school', t.ensino], ['barracks', t.seguranca]].sort((a, b) => a[1] - b[1]).map(x => x[0]); },
    aware() { const S = this.S; return clamp(.08 + this.st.cov.school * .62 + (S.vals.curio - 30) / 260 + (S.techs.internet != null ? .12 : 0) - this.ill('fanat') * .15, .05, 1); },
    control() { const S = this.S, g = GOVS[S.gov], r = S.rel; return clamp((g.cat === 'Autoritário' ? .38 : (g.lean.liberty || 0) <= -.6 ? .2 : 0) + (SACRED.has(S.gov) ? .3 : this.laic() ? 0 : r.state === 'oficial' ? r.dev / 100 * .22 : 0) + S.appr.ctrl, 0, .9); },
    apprTick() {
      const { S, rng } = this, A = S.appr; A.ctrl = Math.max(0, A.ctrl - .0018); if (S.era < 7) { A.v = 60; return; }
      const t = this.triad(), aw = this.aware(), ct = this.control(), eye = aw * (1 - ct * .85), judged = clamp((t.saude + t.ensino + t.seguranca) / 3 * .8 + S.happy * .2 - this.ill('corrup') * 24, 0, 100), calm = 52 + ct * 22; A.v += (clamp(calm * (1 - eye) + judged * eye, 0, 100) - A.v) * .06; A.aware = aw; A.eye = eye;
      if (S.over || S.pending || A.v >= 42 || S.month % 6) return;
      if (DEMO.has(GOVS[S.gov].cat)) { if (S.month - (A.vote ?? -999) > 60) { A.vote = S.month; const w = this.weakServices()[0]; this.mood('stab', -4, 2); this.mood('happy', 5, 3); A.v = 54; this.raise(w); this.log('gov', `O governo perde nas urnas. Quem entra promete ${{ hospital: 'hospitais', school: 'escolas', barracks: 'ruas seguras' }[w]}.`, S.cx, S.cy); } }
      else if (A.v < 34 && eye > .25 && rng.chance(.12)) { this.mood('stab', -9, 3); S.lowStab += 8; this.log('bad', 'Multidões tomam as ruas e pedem médicos, professores e paz nas esquinas.', S.cx, S.cy); }
    },
    speechWait() { return Math.max(0, Math.ceil((96 - (this.S.month - (this.S.appr.last ?? -999))) / 12)); },
    speech() { const S = this.S; if (S.watch || S.pending || S.over || S.era < 7 || this.speechWait()) return false; S.appr.last = S.month; this.ask({ type: 'dil', id: 'contrato' }); return true; },
  });
  Object.assign(SS, { failEff, weigh });
})();
