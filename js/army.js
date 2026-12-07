/* Forças armadas: postura, tropas, armas, generais e campanhas que cruzam o mapa. */
var SS = globalThis.SS || (globalThis.SS = {});
(() => {
  const { Sim, Planet, UNITS, BEATS, PATH_UNIT, POST, PATHS, GOVS, clamp, personName } = SS, P = Sim.prototype, PP = Planet.prototype, baseStats = P.stats, baseApply = P.applyEff, baseEvents = P.eventsTick, KEYS = Object.keys(UNITS);
  const MIX = { inf: .42, ran: .26, cav: .16, sie: .08, nav: .1, air: .2 };

  Object.assign(P, {
    initArmy() { const S = this.S; S.army ||= { post: S.vals.milit < 28 ? 'paz' : S.vals.milit > 70 ? 'exercito' : 'milicia', kit: {}, xp: .1, gen: null, last: -999, won: 0, lost: 0, fought: 0, share: 0 }; },
    atWar() { return !!this.planet?.partners(this, 'guerra').length; },
    // Quantos braços vão para a tropa. Sem campo de treino, só um punhado.
    troops(N) { const S = this.S, A = S.army, p = POST[A.post]; if (S.people.length < 18) return 0; let s = (this.atWar() ? p.war : p.share) * clamp(.7 + S.vals.milit / 160, .7, 1.15); if (!this.active('camp').length) s = Math.min(s, .035); if (this.hunger > .1) s *= .4; return Math.round(N * s); },
    unitName(k) { const u = UNITS[k], S = this.S, q = PATHS[S.path], r = q.mix ? q.mix[0] : S.path; return (S.path !== 'classico' && u.era >= q.from && PATH_UNIT[r]?.[u.cls]) || u.name; },
    unitsKnown() { const S = this.S; return KEYS.filter(k => { const u = UNITS[k]; return u.era <= S.era && (!u.tech || S.techs[u.tech] != null) && (u.cls !== 'nav' || this.sea > 12) && u.era >= S.era - 5; }); },
    armyTick() {
      const { S, rng } = this, A = S.army, K = A.kit, men = this.n.soldier || 0, sum = () => { let t = 0; for (const k in K) t += K[k]; return t; }; A.share = men / Math.max(8, this.nWork); let t = sum();
      const known = this.unitsKnown(), best = {}; for (const k of known) { const c = UNITS[k].cls; if (!best[c] || UNITS[k].pow > UNITS[best[c]].pow) best[c] = k; }
      const keep = this.atWar() ? 6 : 20 + S.era * 5, buy = k => { const c = UNITS[k].cost; if (!this.spare(c)) return false; for (const r in c) if (S.stock[r] - c[r] < keep) return false; this.pay(UNITS[k].cost); K[k] = (K[k] || 0) + 1; return true; };
      // Arma quem está sem arma; depois troca o que ficou velho
      if (t < men) { const cnt = {}; for (const k in K) cnt[UNITS[k].cls] = (cnt[UNITS[k].cls] || 0) + K[k]; const o = Object.values(best).sort((a, b) => ((cnt[UNITS[a].cls] || 0) / MIX[UNITS[a].cls]) / UNITS[a].pow - ((cnt[UNITS[b].cls] || 0) / MIX[UNITS[b].cls]) / UNITS[b].pow); for (const k of o.slice(0, 3)) if (buy(k)) break; }
      else if (S.month % 4 === 0) { const old = Object.keys(K).filter(k => best[UNITS[k].cls] && UNITS[best[UNITS[k].cls]].pow > UNITS[k].pow * 1.25).sort((a, b) => UNITS[a].pow - UNITS[b].pow)[0]; if (old && buy(best[UNITS[old].cls])) this.scrap(old); }
      if (sum() > men * 1.4 + 2 && S.month % 12 === 0) this.scrap(Object.keys(K).sort((a, b) => UNITS[a].pow - UNITS[b].pow)[0]);
      const train = men ? .18 + .5 * clamp(this.slots('soldier') / men, 0, 1) * (A.post === 'milicia' ? .6 : 1) : 0; A.xp += (Math.max(train, A.xp > train ? A.xp * .9 : 0) - A.xp) * .012;
      if (A.gen && S.month > A.gen.until) { if (S.era > 1) this.log('info', `${A.gen.n} deixa o comando das tropas.`); A.gen = null; } if (!A.gen && men > 1 && rng.chance(.02)) A.gen = { n: this.adult()?.n || personName(rng), s: Math.round(rng.range(-.08, .25) * 100) / 100, until: S.month + rng.int(140, 320) };
      this.learn('guerra', men * .1 + (this.n.guard || 0) * .05 + S.people.length * .0035 * S.vals.milit / 50 + (this.atWar() ? .8 : 0));
      // Generais fortes e governo fraco: o golpe é proposto, não imposto
      if (S.month % 12 === 5 && S.era > 1 && !S.pending && A.gen && A.share > .07 && S.stab < 38 && S.month - (A.coup ?? -999) > 300 && rng.chance(.08)) { const g = ['estratocracia', 'ditadura', 'xogunato', 'rei_guerreiro', 'imperio'].filter(g => g !== S.gov && GOVS[g].min <= S.era && GOVS[g].max >= S.era && !this.govLack(g).length)[0]; if (g) { A.coup = S.month; A.ask = { type: 'gov', era: S.era, ids: [g], by: A.gen.n, src: 'Comanda as tropas e parou diante do palácio com elas. Diz que é só uma conversa.' }; } }
    },
    scrap(k) { const K = this.S.army.kit; if (K[k] && --K[k] <= 0) delete K[k]; },
    armyMods() { const A = this.S.army, m = { ...POST[A.post].mods }, x = Math.max(0, A.share - .05); if (x) m.happy = (m.happy || 0) - x * 60 * (1.3 - this.S.vals.milit / 90); if (this.S.techs.atomica != null && !this.S.flags.noNuke) m.defense = (m.defense || 0) + .2; return m; },
    // Quem luta e com o quê. Caçadores são os primeiros guerreiros de qualquer povo.
    ranks() { const { S } = this, K = S.army.kit, men = this.n?.soldier || 0, o = []; let left = men; for (const k of Object.keys(K).sort((a, b) => UNITS[b].pow - UNITS[a].pow)) { const n = Math.min(left, K[k]); if (n > 0) { o.push({ k, n }); left -= n; } } if (left > 0) o.push({ k: 'clava', n: left, bare: 1 }); const h = Math.round((this.n?.hunter || 0) * .5); if (h && S.era < 4) o.push({ k: S.techs.arco != null ? 'arqueiro' : S.techs.lancas != null ? 'lanceiro' : 'clava', n: h, hunt: 1 }); return o; },
    // vs = tropa inimiga, para as vantagens entre tipos
    force(vs) {
      const A = this.S.army, R = this.ranks(), sh = {}; let tot = 0, f = 0; if (vs) for (const r of vs) { sh[UNITS[r.k].cls] = (sh[UNITS[r.k].cls] || 0) + r.n; tot += r.n; }
      for (const r of R) { const u = UNITS[r.k], b = BEATS[u.cls]; f += r.n * u.pow * (r.bare ? .75 : r.hunt ? .7 : 1) * (tot && b ? 1 + .4 * (sh[b] || 0) / tot : 1); } return f * (.75 + A.xp * .7) * (1 + (A.gen?.s || 0));
    },
    siege() { let s = 0, n = 0; for (const r of this.ranks()) { n += r.n; if (UNITS[r.k].cls === 'sie') s += r.n; else if (UNITS[r.k].cls === 'air') s += r.n * .7; } return n ? clamp(s / n * 4, 0, 1) : 0; },
    stats() { const st = baseStats.call(this), S = this.S; st.force = S.army && this.n ? this.force() : 0; st.forts = this.active('fort').length; st.guard = st.defense; st.defense += (st.force * .5 * this.M.defense / (1 + S.era * .3)) + st.forts * 2.2 * (1 + S.era * .12); return st; },
    // Baixas: some gente e some arma
    fallen(x) { const S = this.S, n0 = S.people.filter(p => p.j === 'soldier' || p.j === 'hunter').length, e = n0 * x, n = Math.min(Math.floor(e) + (this.rng.chance(e % 1) ? 1 : 0), Math.max(0, S.people.length - 6)); let k = 0; for (const j of ['soldier', 'hunter']) for (let i = S.people.length - 1; i >= 0 && k < n; i--) if (S.people[i].j === j) { S.people.splice(i, 1); k++; const ks = Object.keys(S.army.kit); if (j === 'soldier' && ks.length) this.scrap(this.rng.pick(ks)); } if (this.n?.soldier) this.n.soldier = S.people.filter(p => p.j === 'soldier').length; if (this.n?.hunter) this.n.hunter = S.people.filter(p => p.j === 'hunter').length; S.died += this.people(k); return k; },
    applyEff(e, why) { baseApply.call(this, e, why); const S = this.S, A = S.army; if (e.xp) A.xp = clamp(A.xp + e.xp, 0, 1); if (e.post && !(POST[e.post].lock?.(this))) A.post = e.post; if (e.disarm) S.flags.noNuke = 1; },

    /* ---------- conselho de guerra ---------- */
    councilWait() { return Math.max(0, Math.ceil((120 - (this.S.month - this.S.army.last)) / 12)); },
    council() { const S = this.S; if (S.pending || S.over || this.councilWait()) return false; S.army.last = S.month; this.ask({ type: 'mil' }); return true; },
    armyDecision() {
      const S = this.S, A = S.army, en = this.planet?.partners(this, 'guerra') || [], opts = Object.entries(POST).map(([k, p]) => ({ post: k, keep: k === A.post, t: k === A.post ? `Manter: ${p.name}` : p.name, d: p.d, mods: p.mods, l: p.l, lock: k === A.post ? null : p.lock?.(this) || null }));
      return { kind: 'Conselho de guerra', title: en.length ? 'Os tambores já soam' : 'Quantos de nós em armas?', text: en.length ? `Estamos em guerra com ${en.map(o => o.S.name).join(' e ')}. Cada pessoa na tropa é uma a menos na lavoura, e o inverno não espera a vitória.` : 'Quem já viu fumaça no horizonte quer mais lanças. Quem cuida dos celeiros pergunta quem vai plantar.', opts };
    },
    armyChoose(p, o) { const S = this.S; S.army.last = S.month; if (o.keep) { this.mood('stab', 2, 2); return; } S.army.post = o.post; for (const k in o.l) if (Math.abs(o.l[k]) >= .5) this.shift(k, o.l[k] * 2, POST[o.post].name); this.log('gov', `Postura militar: ${POST[o.post].name.toLowerCase()}.`, S.cx, S.cy); },
    eventsTick() {
      const S = this.S, A = S.army; if (A.ask) { const q = A.ask; A.ask = null; this.ask(q); return true; } if (baseEvents.call(this)) return true; if (S.people.length < 22) return false; const gap = S.month - A.last;
      // O conselho se reúne sozinho quando há motivo: a primeira tropa treinada, um vizinho hostil ou uma guerra
      const war = this.atWar(), why = (S.techs.treino != null && A.last < 0) || (war && !A.war && gap > 150); A.war = war; if (why || (this.guest && gap > 200 && this.rng.chance(.02))) { A.last = S.month; this.ask({ type: 'mil' }); return true; } return false;
    },
  });

  /* ---------- guerra entre povos ---------- */
  const basePower = PP.power, baseDrop = PP.drop; Object.assign(PP, {
    // Em casa, contam também guardas, povo e muralhas
    power(s) { return basePower.call(this, s) * .6 + s.force(); },
    sameLand(a, b) { if (!a.land) a.explore(); return !!a.land[this.w.i(b.S.cx, b.S.cy)]; },
    attackPower(s, t) { const d = this.dist(s, t), over = !this.sameLand(s, t), nav = s.ranks().some(r => UNITS[r.k].cls === 'nav'); let p = s.force(t.ranks()) + s.S.people.length * .035 * s.S.vals.milit / 50; for (const o of this.partners(s, 'alianca')) p += o.force() * .25; return p * Math.sqrt(s.M.attack) * clamp(1.12 - d / (110 + s.S.era * 45), .5, 1.05) * (over ? nav ? 1.05 : .6 : 1) * (.6 + s.S.stab / 180); },
    defendPower(s, by) { const away = this.camps.some(c => c.a === s.S.tag && !c.back) ? .45 : 1, st = s.st, fort = 1 + Math.min(4, st.forts) * .16 * (1 - by.siege() * .8); let p = s.force(by.ranks()) * away + (s.n.guard || 0) * .9 * (1 + s.S.era * .25) + s.S.people.length * .035 * (.4 + s.S.vals.milit / 70) * (1 + s.S.era * .1); for (const o of this.partners(s, 'alianca')) p += o.force() * .4; return p * Math.sqrt(s.M.defense) * fort * (.6 + s.S.stab / 180); },
    // Quem parece forte é menos atacado; quem tem arsenal atômico, quase nunca
    deter(by, on) { if (on.S.people.length < 18) return .12; const q = this.power(on) / Math.max(1, this.power(by)); return (on.S.techs.atomica != null && !on.S.flags.noNuke ? .08 : 1) * clamp(1.7 - q * .75, .2, 1.15); },
    // Ninguém marcha sem alguma chance
    canMarch(s, t, r) { const p = POST[s.S.army.post], men = (s.n?.soldier || 0) + (s.S.era < 4 ? (s.n?.hunter || 0) * .5 : 0); return men >= 1 && s.S.people.length > 24 && this.attackPower(s, t) > this.defendPower(t, s) * (s.S.army.post === 'total' || r.war.faith === s.S.tag ? .5 : .68) && (p.go || r.war.goal?.by === s.S.tag || r.war.faith === s.S.tag) && !this.camps.some(c => c.a === s.S.tag); },
    march(s, t) { const m = Math.round(clamp(this.dist(s, t) / 8, 3, 9)), R = s.ranks(), c = { a: s.S.tag, t: t.S.tag, w: this.host.S.week, d: m * 4, era: s.S.era, men: R.reduce((x, r) => x + r.n, 0), k: R[0]?.k || 'clava' }; this.camps.push(c); if (t === this.host || s === this.host) this.host.log(t === this.host ? 'bad' : 'info', t === this.host ? `Tropas de ${s.S.name} marcham contra nós.` : `Nossas tropas marcham contra ${t.S.name}.`, s.S.cx, s.S.cy); return c; },
    // Uma vez por ciclo, enquanto a guerra durar
    warYear(a, b, r) { r.war.y++; const l = [a, b].filter(s => this.canMarch(s, s === a ? b : a, r)); if (l.length) { const s = this.rng.weighted(l, s => this.attackPower(s, s === a ? b : a) * (.3 + s.S.vals.milit / 80)); if (this.rng.chance(.75)) this.march(s, s === a ? b : a); } this.endWar(a, b, r); },
    // Campanhas em andamento, uma vez por mês
    campaigns() {
      const now = this.host.S.week; for (const c of [...this.camps]) {
        const a = this.byTag(c.a), t = this.byTag(c.t), r = a && t && this.get(a, t); if (!a || (c.back && now - c.w >= c.d)) { this.camps = this.camps.filter(q => q !== c); continue; } if (c.back) continue;
        if (!t || r?.st !== 'guerra') { const k = clamp((now - c.w) / c.d, .05, 1); c.back = 1; c.w = now - Math.round(c.d * (1 - k)); continue; } // a paz chegou antes: meia-volta
        if (now - c.w < c.d) continue; c.back = 1; c.w = now; const i = this.sims.indexOf(a) < this.sims.indexOf(t); this.battle(i ? a : t, i ? t : a, r, a);
      }
    },
    battle(a, b, r, at) {
      const rng = this.rng; at ||= rng.chance(this.attackPower(a, b) / Math.max(.1, this.attackPower(a, b) + this.attackPower(b, a))) ? a : b; const df = at === a ? b : a, pa = this.attackPower(at, df) * rng.range(.7, 1.4), pd = this.defendPower(df, at) * rng.range(.7, 1.3), win = pa >= pd ? at : df, los = win === at ? df : at, k = clamp(Math.abs(pa - pd) / Math.max(pa, pd, .1), .05, .7), h = this.host; r.war.s += win === a ? 1 : -1;
      const dead = { w: win.fallen(.05 + (1 - k) * .1), l: los.fallen(.14 + k * .28) }; for (const s of [a, b]) { s.S.army.fought = s.S.month; s.S.army.xp = clamp(s.S.army.xp + (s === win ? .08 : .05), 0, 1); } win.S.army.won++; los.S.army.lost++; if (los.S.army.gen && rng.chance(.12 + k * .3)) { if (los === h || win === h) h.log(los === h ? 'bad' : 'info', `${los.S.army.gen.n}, no comando de ${los.S.name}, cai em combate.`); los.S.army.gen = null; } win.mood('stab', 3, 2);
      if (win === at) {
        const before = { ...los.S.stock }; los.strike('ataque', null, { name: `Ataque de ${win.S.name}`, kind: 'humano', cause: los.st.forts ? 'As muralhas não bastaram' : 'Guerra entre os povos, e nenhuma muralha', k: k * (1 - Math.min(3, los.st.forts) * .12) }); for (const q in before) win.S.stock[q] += Math.max(0, before[q] - los.S.stock[q]) * .55;
        if (r.war.goal && r.war.goal.by === win.S.tag) { const q = r.war.goal.r, g = los.S.stock[q] * .35; los.S.stock[q] -= g; win.S.stock[q] += g; win.S.claims[los.S.tag] = h.S.month + 240; } // venceu: colhe nas terras do outro
        if (win === h) h.log('good', `Vitória em terras de ${los.S.name}.${dead.w ? ` Custou ${h.toll(dead.w)}.` : ''}`, los.S.cx, los.S.cy);
      } else { los.mood('stab', -4, 2); h.emit('quiet', { id: 'batalha', x: df.S.cx, y: df.S.cy, win: df === h }); if (df === h) h.log('good', `O ataque de ${at.S.name} foi detido ${h.st.forts ? 'diante das muralhas' : 'na entrada da cidade'}.${dead.w ? ` Custou ${h.toll(dead.w)}.` : ''}`, h.S.cx, h.S.cy); else if (at === h) h.log('bad', `Nossas tropas foram derrotadas em terras de ${df.S.name}.${dead.l ? ` Perdemos ${h.toll(dead.l)}.` : ''}`, df.S.cx, df.S.cy); }
      const ws = win === a ? r.war.s : -r.war.s; if (los !== h && win === at && los.S.people.length < win.S.people.length * .22 && ws > 2) return this.absorb(win, los); this.endWar(a, b, r);
    },
    endWar(a, b, r) { if (r.st === 'guerra' && r.war.y > 1 && Math.min(a.S.people.length, b.S.people.length) < 14) return this.peace(a, b); /* não há glória contra um punhado de gente */ if (r.st !== 'guerra' || !(Math.abs(r.war.s) >= 4 || r.war.y >= 12 || (r.war.y > 4 && this.rng.chance(.12)))) return; if (a === this.host) { if (!a.S.dip.some(d => d.k === 'paz' && d.w === b.S.tag)) a.S.dip.push({ k: 'paz', w: b.S.tag }); if (r.war.y > 18) this.peace(a, b); } else this.peace(a, b); },
    drop(g) { baseDrop.call(this, g); this.camps = this.camps.filter(c => c.a !== g.S.tag); },
    // Caminho da marcha, só para o desenho. Sem trilha por terra ou mar, segue em linha reta.
    route(c) {
      this.routes ||= new Map(); const key = c.a + '>' + c.t, a = this.byTag(c.a), t = this.byTag(c.t); let q = this.routes.get(key); if (!q || q.week < this.host.S.week - 2000) { if (!a || !t) return q?.p || null; const w = this.w, keep = w.sail; w.sail = a.sail; let p = w.path(a.S.cx, a.S.cy + 2, t.S.cx, t.S.cy + 2, { cap: 14000 }); w.sail = keep; if (!p) { p = []; let dx = t.S.cx - a.S.cx; if (w.wrap && Math.abs(dx) > w.W / 2) dx -= Math.sign(dx) * w.W; const dy = t.S.cy - a.S.cy, n = Math.max(2, Math.round(Math.hypot(dx, dy))); for (let i = 0; i <= n; i++) p.push(w.i(Math.round(a.S.cx + dx * i / n), Math.round(a.S.cy + dy * i / n))); } q = { p, week: this.host.S.week }; this.routes.set(key, q); } return q.p;
    },
  });
})();
