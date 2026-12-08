/* O espírito de cada povo: no que ele é bom, o quanto arrisca e o que persegue.
   A mesma escolha rende pouco numa sociedade e muito em outra, e o que foi plantado cresce se o povo mudar. */
var SS = globalThis.SS || (globalThis.SS = {});
(() => {
  const { Sim, Planet, clamp } = SS, P = Sim.prototype, PP = Planet.prototype, n01 = x => clamp(x, 0, 1);

  /* ---------- aptidões ----------
     De 0 a 1. Um povo comum fica perto de .5, e aí o ganho é o previsto. */
  const FIELD = { know: 'saber', knowPct: 'saber', food: 'terra', foodPct: 'terra', hunt: 'terra', wood: 'obra', stone: 'obra', metal: 'obra', build: 'obra', trade: 'troca', gold: 'troca', defense: 'arma', attack: 'arma', xp: 'arma', happy: 'cultura', stab: 'ordem', health: 'cuidado', birth: 'cuidado', poll: 'mata', polldrop: 'mata', trees: 'mata' };
  const APT = {
    saber: (v, s) => v.curio * .0062 + s.st.cov.school * .34 - v.milit * .0016 - s.ill('fanat') * .2 + .03, cultura: (v, s) => (v.liberty + v.curio) * .0032 + v.faith * .0016 - v.milit * .0032 + s.st.cov.temple * .1 + s.st.cov.park * .1 + .18, ordem: v => (100 - v.liberty) * .0036 + v.coop * .0032 + v.milit * .0016 + .06, arma: (v, s) => v.milit * .0072 + s.S.army.xp * .22 - v.eco * .0008 + .04,
    troca: (v, s) => v.work * .0045 + (100 - v.coop) * .0024 + s.st.cov.market * .24 + v.liberty * .0012, terra: v => v.work * .0044 + v.eco * .0028 + .13, obra: (v, s) => v.work * .0056 + v.coop * .0012 + s.S.tool * .3 + .12, cuidado: (v, s) => v.coop * .0056 + s.st.cov.hospital * .18 + v.eco * .001 + .14, mata: v => v.eco * .0078 + .1,
  };

  /* ---------- ambições ----------
     O que um povo persegue por uma geração ou duas. Puxa escolhas, gestos e guerras. */
  const AMBITIONS = {
    conquista: { name: 'Conquistar', l: { milit: 1, coop: -.4 }, acts: { agitar: 2, espiar: 1.5, embargo: 1.6, fechar: 1.4, pacto: .3 }, w: v => v.milit / 34 }, saber: { name: 'Saber de tudo', l: { curio: 1, faith: -.3 }, acts: { saber: 3, cultura: 2, espiar: 2 }, w: v => v.curio / 38 }, fe: { name: 'Converter o mundo', l: { faith: 1, liberty: -.3 }, acts: { cultura: 2.4, fechar: 1.3, agitar: 1.3 }, w: v => v.faith / 44 }, riqueza: { name: 'Enriquecer', l: { work: .8, coop: -.5 }, acts: { comercio: 3, saber: 2, suspender: 2, pacto: 1.4 }, w: v => (v.work + 100 - v.coop) / 88 },
    natureza: { name: 'Viver com a mata', l: { eco: 1, work: -.2 }, acts: { ajuda: 1.6, fechar: 1.5 }, w: v => v.eco / 52 }, liberdade: { name: 'Quebrar correntes', l: { liberty: 1 }, acts: { abrir: 2, agitar: 1.5, mediar: 2 }, w: v => v.liberty / 50 }, ordem: { name: 'Pôr o mundo em ordem', l: { liberty: -1, milit: .3 }, acts: { fechar: 2, embargo: 1.6, pacto: 1.3 }, w: v => (100 - v.liberty) / 52 }, uniao: { name: 'Unir os povos', l: { coop: 1, milit: -.3 }, acts: { alianca: 3, mediar: 3, ajuda: 2, presente: 2 }, w: v => v.coop / 46 }, gloria: { name: 'Deixar um nome eterno', l: { work: .5, curio: .4, faith: .3 }, acts: { cultura: 1.8, alianca: 1.3 }, w: () => .9 },
  };

  const baseApply = P.applyEff;
  Object.assign(P, {
    initSpirit() { const S = this.S; if (S.bold == null) S.bold = clamp(this.rng.range(.12, .95) + (S.vals.milit - 45) / 400 + (S.vals.liberty - 50) / 600, .08, 1); S.amb ||= null; },
    apt(f) { const g = APT[f]; if (!g || !this.st) return .5; const c = this._ap?.m === this.S.month ? this._ap : (this._ap = { m: this.S.month }); return c[f] ??= n01(g(this.S.vals, this)); },
    // Quanto um ganho desta área rende aqui: de um terço do previsto a quase o dobro
    yields(k) { const f = FIELD[k]; return f ? .34 + this.apt(f) * 1.32 : 1; },
    // Efeito de uma herança hoje. Cresce ou murcha conforme o povo se aproxima ou se afasta dela.
    modNow(m) { if (!m.dyn) return m.mods; const o = {}; for (const k in m.mods) { const v = m.mods[k], good = k === 'poll' ? v < 0 : v > 0, y = this.yields(k); o[k] = v * (good ? y : 1.25 - y * .25); } return o; },
    // O mesmo efeito, visto por este povo: serve para a dica nos cartões e para aplicar
    tuned(e, luck = 1) { const o = { ...e }; for (const k of ['happy', 'stab', 'know', 'knowPct', 'food', 'wood', 'stone', 'metal', 'gold', 'xp', 'trees', 'polldrop']) if (e[k] > 0) o[k] = e[k] * this.yields(k) * luck; if (e.foodPct > 0) o.foodPct = e.foodPct * this.yields('foodPct') * luck; if (e.vals) { o.vals = {}; for (const k in e.vals) { const v = this.S.vals[k], d = e.vals[k]; const x = (d > 0 ? v : 100 - v) / 100; o.vals[k] = d * (x < .62 ? .6 + x * .8 : Math.max(.2, 1.1 - (x - .62) * 2.4)); } } return o; }, // quem pende para um lado vai mais longe nele, até certo ponto: ninguém vira caricatura
    applyEff(e, why) { if (e._t || !this.st) return baseApply.call(this, e, why); const t = this.tuned(e, this.rng.range(.78, 1.26)); t._t = 1; baseApply.call(this, t, why); if (e.mods && e.mod) { const m = this.S.mods.find(q => q.n === e.mod); if (m) m.dyn = 1; } },

    /* ---------- quem decide sozinho ----------
       Cada povo arrisca à sua maneira. Os ousados trocam o certo pelo grande. */
    ambition() { const S = this.S; if (!S.amb || S.month > S.amb.until) { const was = S.amb?.k, ks = Object.keys(AMBITIONS).filter(k => k !== was), k = this.rng.weighted(ks, k => AMBITIONS[k].w(S.vals) ** 2); S.amb = { k, until: S.month + this.rng.int(240, 620) }; if (was && this.planet?.sees(this) && S.month > 60) this.planet.news('info', `${S.name} muda de sonho: ${AMBITIONS[k].name.toLowerCase()}.`, this); } return AMBITIONS[S.amb.k]; },
    pick(opts) {
      const S = this.S, b = S.bold * (S.pending?.type === 'crisis' || S.pending?.type === 'cri' || S.people.length < 30 ? .3 : 1), a = this.ambition(), w = q => { if (!(q.lean > 0)) return 0; const l = q.l || {}; let d = 0, n = .3; for (const k in a.l) { d += a.l[k] * (l[k] || 0); n += Math.abs(a.l[k]); } const g = q.eff ? SS.weigh(q.eff).g : q.book ? 22 : 9, o = q.odds; return q.lean ** (1 - b * .5) * Math.exp(d / n * (.9 + b * 1.6)) * (o == null ? 1 : clamp(o, .08, 1) ** (1.1 - b * 1.5) * (1 + (1 - o) * g * .05 * b)) * (q.keep || q.wait || q.do === 'nada' || q.idea === '' ? 1 - b * .72 : 1); }; return this.rng.weighted(opts, w);
    },
  });

  const baseWorth = PP.worth, baseCan = PP.canMarch;
  Object.assign(PP, {
    // O mesmo balanço de guerra pesa diferente para quem sonha em conquistar
    worth(x, y) { const w = baseWorth.call(this, x, y); return x.S.auto ? w * (.5 + x.S.bold * .8) * (x.S.amb?.k === 'conquista' ? 1.5 : x.S.amb?.k === 'uniao' ? .4 : 1) : w; },
    canMarch(s, t, r) { return baseCan.call(this, s, t, r) || (s.S.auto && s.S.bold > .7 && (s.n?.soldier || 0) >= 2 && s.S.people.length > 34 && SS.POST[s.S.army.post].go && !this.camps.some(c => c.a === s.S.tag) && this.attackPower(s, t) > this.defendPower(t, s) * .6); },
  });
  Object.assign(SS, { AMBITIONS, APT_FIELD: FIELD });
})();
