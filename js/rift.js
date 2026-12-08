/* Cisão: um povo pode nascer de outro. Quando a insatisfação vence a vontade de ficar junto, uma parte vai embora, em paz ou não. */
var SS = globalThis.SS || (globalThis.SS = {});
(() => {
  const { Sim, Planet, clamp } = SS, P = Sim.prototype, PP = Planet.prototype, ASK = SS.ASK ||= {}, baseApply = P.applyEff, baseEvents = P.eventsTick;

  ASK.rift = {
    decide(s, p) { const S = s.S, why = { fome: 'Dizem que aqui só se divide a falta.', lei: 'Dizem que as leis daqui não foram feitas para eles.', rico: 'Dizem que trabalham para encher o celeiro dos outros.', longe: 'Dizem que o governo só aparece para cobrar.', fe: 'Dizem que os altares daqui já não ouvem.', sonho: 'Dizem que há lugar melhor, e que o mapa tem espaço.' }[p.why]; return { kind: 'Cisão', title: 'Os da margem querem partir', text: `${p.n} fala pelos bairros mais distantes. ${why} Já escolheram até o nome do povo novo.`, opts: [
      { t: 'Ceder ao que pedem', d: 'Custa caro, e os outros bairros estão olhando.', eff: { rift: -48, foodPct: -.18, gold: -1.6, happy: 4, vals: { liberty: 3, coop: 2 } }, l: { coop: .8, liberty: .3 } }, { t: 'Proibir a partida', d: 'Guardas nos caminhos. Ninguém sai.', eff: { rift: -24, stab: 4, happy: -8, pop: -2, ills: { intol: 6 }, vals: { liberty: -5 } }, l: { liberty: -.9, milit: .6 } },
      { t: 'Deixar partir', d: 'Um abraço duro e um vizinho novo.', eff: { leave: 1, stab: 5, happy: -3 }, l: { liberty: .8, milit: -.3 }, sure: 1 }, { t: 'Ajudar a fundar', d: 'Sementes, ferramentas e uma promessa.', eff: { leave: 2, happy: 4, foodPct: -.2, wood: -30, vals: { coop: 3 } }, l: { coop: .7, curio: .6 }, sure: 1 }] }; },
    choose(s, p, o) { s.applyEff(o.eff, 'Cisão'); s.S.riftAt = s.S.month; s.log('gov', `Os da margem querem partir: ${o.t.toLowerCase()}.`, s.S.cx, s.S.cy); },
  };

  Object.assign(P, {
    initRift() { const S = this.S; S.rift ??= 0; S.riftAt ??= -999; },
    // O que empurra para fora, do mais forte para o mais fraco
    riftWhy() { const S = this.S, v = S.vals; return [['fome', this.hunger * 2.4 + Math.max(0, 1.2 - this.st.foodMonths) * .4], ['lei', Math.max(0, 46 - S.stab) * .028 + Math.max(0, 48 - S.happy) * .03 + Math.max(0, v.liberty - 55) * (this.control() > .35 ? .02 : 0)], ['rico', Math.max(0, S.ills.inequal - 38) * .016], ['longe', this.burden() * .55], ['fe', S.rel.one && S.ills.fanat > 45 ? (S.ills.fanat - 45) * .012 : 0], ['sonho', S.people.length > this.st.house * 1.02 ? .22 + v.curio / 420 : 0]].sort((a, b) => b[1] - a[1]); },
    riftTick() { const S = this.S; if (!this.planet || S.people.length < 42 || S.blds.length < 30 || S.over) { S.rift = Math.max(0, S.rift - 1); return; } const w = this.riftWhy(), d = w.reduce((a, x) => a + x[1], 0) - .16 - S.vals.coop / 340 - (S.month - S.riftAt < 60 ? .5 : 0); S.rift = clamp(S.rift + clamp(d, -1.2, 2.4), 0, 100); if (S.rift >= 100 && S.month - S.riftAt > 12) { S.riftAt = S.month; if (this.planet.divide(this, 0, w[0][0])) this.log('bad', 'Uma noite, os bairros da margem trocam a bandeira. De manhã, há uma fronteira nova.', S.cx, S.cy); else { S.rift = 30; S.riftAt = S.month; } } },
    eventsTick() { const S = this.S; if (S.rift > 46 && S.month - S.riftAt > 72 && this.planet?.fringe(this)) { S.riftAt = S.month; this.ask({ type: 'rift', why: this.riftWhy()[0][0], n: this.adult()?.n || SS.personName(this.rng) }); return true; } return baseEvents.call(this); },
    applyEff(e, why) { baseApply.call(this, e, why); if (e.rift) this.S.rift = clamp(this.S.rift + e.rift, 0, 100); if (e.leave && this.planet) this.planet.divide(this, e.leave, 'sonho'); },
  });

  Object.assign(PP, {
    // Bairros da margem: os mais próximos do ponto mais distante do centro
    fringe(s) { const S = s.S, L = S.blds.filter(b => !b.gone && b.p >= 1 && b.hp > 0 && b.t !== 'center' && b.t !== 'launch' && b.t !== 'nuclear'); if (L.length < 26 || this.sims.length >= 20) return null; const d = b => Math.hypot(b.x - S.cx, b.y - S.cy), far = L.filter(b => b.t === 'house').sort((a, b) => d(b) - d(a))[0]; if (!far || d(far) < 9) return null; const g = L.sort((a, b) => Math.hypot(a.x - far.x, a.y - far.y) - Math.hypot(b.x - far.x, b.y - far.y)).slice(0, Math.round(L.length * .2)); return g.filter(b => b.t === 'house').length >= 2 && s.active('house').length - g.filter(b => b.t === 'house').length >= 3 ? g : null; },
    // kind: 0 à força, 1 em paz, 2 com ajuda
    divide(s, kind, why) {
      const g = this.fringe(s), S = s.S; if (!g) return false; const used = new Set([...this.sims.map(q => q.S.name), ...this.gone.map(q => q.n)]), n = this.rng.pick(SS.PEOPLE_NAMES.filter(n => !used.has(n)).concat([`Novos ${S.name.replace(/^\S+ /, '')}`])), cs = SS.PEOPLE_COLORS.filter(c => !this.sims.some(q => q.S.color === c)), v = { ...S.vals }, turn = { lei: { liberty: 26, milit: 6 }, rico: { coop: 26, work: -6 }, fe: { faith: -24, curio: 14 }, longe: { liberty: 16, coop: 10 }, fome: { work: 14, coop: 12 }, sonho: { curio: 22, liberty: 10 } }[why] || {}; for (const k in v) v[k] = clamp(v[k] + (turn[k] || 0) + this.rng.range(-9, 9), 0, 100);
      const q = this.found(s, { name: n, color: cs.length ? this.rng.pick(cs) : '#9aa0a8', blds: g, pop: clamp(Math.round(S.people.length * .2), 8, 60), vals: v, share: kind === 2 ? .3 : kind ? .16 : .22, v: [-42, 14, 52][kind], ten: [72, 30, 12][kind] }); if (!q) return false; S.rift = 0; s.mood('stab', kind ? 4 : -9, 4); if (kind === 2) this.set(...(this.sims.indexOf(s) < this.sims.indexOf(q) ? [s, q] : [q, s]), 'comercio'); this.news('era', kind ? `De ${S.name} nasce um povo novo: ${n}.` : `${n} rompe com ${S.name} e vira um povo à parte.`, s, q, s === this.host || this.host.S.watch); return true;
    },
  });
})();
