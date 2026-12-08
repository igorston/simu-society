/* Religião: deuses nascem de fenômenos, viajam com os povos, unem, dividem e às vezes cedem lugar ao Estado laico. */
var SS = globalThis.SS || (globalThis.SS = {});
(() => {
  const { Sim, Planet, GOVS, MYTHS, DILEMMAS, clamp, personName } = SS, P = Sim.prototype, baseApply = P.applyEff, PP = Planet.prototype;
  const SACRED = new Set(['xama', 'rei_sacerdote', 'teocracia', 'califado', 'rep_religiosa']); // governos em que a fé comanda
  const DOMAIN = { vulcao: 'do fogo da montanha', terremoto: 'do fundo da terra', meteoro: 'do ferro que cai', seca: 'das chuvas', tempestade: 'dos ventos', enchente: 'do rio', tsunami: 'do mar', epidemia: 'da febre e da cura', eclipse: 'do sol engolido', cometa: 'das estrelas com cauda', aurora: 'dos ancestrais', ceu: 'que veio do céu', um: 'de todas as coisas' };
  const pos = x => Math.max(0, x);

  Object.assign(P, {
    initFaith() { const S = this.S; S.rel ||= { gods: [], one: null, dev: 22 + S.vals.faith * .5, state: 'livre', past: [] }; for (const k in S.beliefs) if (!S.rel.gods.some(g => g.k === k)) this.addGod(k, null, true); },
    addGod(k, from, quiet) { const S = this.S, r = S.rel; if (r.one) { r.dev = clamp(r.dev + 2, 0, 100); return null; } /* quem crê em uma só lê tudo como sinal dela */ if (from ? r.gods.some(g => g.n === from.n) : r.gods.some(g => g.k === k && g.by === S.name)) return null; const g = from ? { ...from, m: S.month } : { k, n: personName(this.rng), by: S.name, m: S.month }; r.gods.push(g); if (r.state === 'livre' && r.gods.length) r.state = 'oficial'; r.dev = clamp(r.dev + 6, 0, 100); if (r.gods.length === 2 && !r.one && !quiet) this.log('gov', `${S.name} agora cultua mais de uma divindade. Nasce um panteão.`, S.cx, S.cy); return g; },
    godName(g) { return `${g.n}, divindade ${DOMAIN[g.k] || 'antiga'}`; },
    faithForm() { const r = this.S.rel; return r.one ? 'Monoteísmo' : r.gods.length > 1 ? 'Politeísmo' : r.gods.length ? 'Culto a uma divindade' : r.dev > 24 ? 'Animismo' : 'Sem religião organizada'; },
    faithState() { const r = this.S.rel; return SACRED.has(this.S.gov) ? 'A fé governa' : r.state === 'laico' ? 'Estado laico' : r.state === 'oficial' ? 'Religião oficial' : 'Sem religião oficial'; },
    laic() { return this.S.rel.state === 'laico' && !SACRED.has(this.S.gov); },
    // Efeito da religião na vida comum, conforme a devoção
    faithMods() { const r = this.S.rel, d = r.dev / 100, m = {}; if (r.one) { m.stab = 9 * d; m.know = -.05 * d; } else if (r.gods.length) { m.stab = Math.min(6, 1.5 + r.gods.length) * d; m.happy = Math.min(4, r.gods.length) * d; } else { m.stab = 2 * d; m.happy = 1.5 * d; } if (this.laic()) { m.know = (m.know || 0) + .06; m.stab *= .5; } return m; },
    faithIlls() { const r = this.S.rel, d = r.dev / 100; return this.laic() ? { fanat: -9, intol: -5 } : r.one ? { fanat: 9 * d, intol: 8 * d } : r.gods.length > 1 ? { fanat: 2 * d, intol: -5 * d } : { fanat: 3 * d, intol: 0 }; },
    // Uma sociedade laica resiste a um governo religioso
    faithLack(id) { const r = this.S.rel; if (!SACRED.has(id)) return []; const o = []; if (this.laic() && r.dev < 72) o.push(`devoção 72 para um Estado laico aceitar (hoje ${Math.round(r.dev)})`); else if (this.S.era > 0 && r.dev < 42) o.push(`devoção 42 (hoje ${Math.round(r.dev)})`); return o; },
    faithFit(id) { const r = this.S.rel; return SACRED.has(id) ? (r.dev - 55) / 170 - (this.laic() ? .55 : 0) : 0; },
    faithYear() {
      const S = this.S, r = S.rel, c = this.st.cov, t = 10 + S.vals.faith * .46 + c.temple * 13 + (r.one ? 6 : Math.min(5, r.gods.length * 1.5)) - c.school * 12 - (S.techs.metodo != null ? 7 : 0) - S.era * .8 - (S.vals.curio - 50) * .16 + (SACRED.has(S.gov) ? 7 : this.laic() ? -4 : 0) + (S.month - S.lastDis < 24 ? 4 : 0); r.dev = clamp(r.dev + (clamp(t, 6, 94) - r.dev) * .07, 0, 100);
      if (!r.one && !r.gods.length && r.state !== 'laico') r.state = 'livre';
    },
    applyEff(e, why) {
      const S = this.S; baseApply.call(this, e, why); if (e.belief) this.addGod(e.belief); if (e.unbelieve) { S.rel.past.push(...S.rel.gods); S.rel.gods = []; S.rel.one = null; S.rel.dev *= .6; }
      if (e.dev) S.rel.dev = clamp(S.rel.dev + e.dev, 0, 100); if (e.state) S.rel.state = e.state; if (e.one) this.unify();
    },
    // De muitos deuses a um só
    unify(g) { const S = this.S, r = S.rel, main = g || r.gods[0] || { k: 'um', n: personName(this.rng), by: S.name, m: S.month }; r.past.push(...r.gods.filter(q => q.n !== main.n)); r.gods = [main]; r.one = main.n; r.state = r.state === 'laico' ? 'laico' : 'oficial'; r.dev = clamp(r.dev + 10, 0, 100); this.log('gov', `${S.name} passa a crer em uma divindade só: ${main.n}.`, S.cx, S.cy); },
  });

  DILEMMAS.push(
    { id: 'uma_voz', min: 1, max: 7, title: 'Uma só voz', text: 'Entre tantos altares, cresce um grupo que diz: todos esses nomes são de uma divindade só. E as outras são erro.', when: S => !S.rel.one && S.rel.gods.length >= 2 && S.rel.dev > 50 && S.rel.state !== 'laico', opts: [
      { t: 'Unir a fé em uma divindade', d: 'Um povo, um altar, uma lei.', eff: { one: 1, stab: 10, ills: { intol: 8, fanat: 6 }, vals: { faith: 6, liberty: -5 } }, lean: { faith: .8, liberty: -.5 } }, { t: 'Que cada um tenha seu altar', d: 'O panteão sempre teve lugar para mais um.', eff: { happy: 5, ills: { intol: -8 }, vals: { liberty: 4 } }, lean: { liberty: .8, coop: .4 } }, { t: 'Proibir a nova pregação', d: 'Eles vão pregar baixinho.', eff: { stab: 3, ills: { intol: 6, fanat: 4 }, vals: { liberty: -4 } }, lean: { liberty: -.6, milit: .3 } }] },
    { id: 'laicidade', min: 3, max: 9, title: 'O altar e a lei', text: 'Uma pergunta corre nas escolas e nas praças: quem faz as leis precisa falar em nome dos deuses?', when: S => S.rel.state !== 'laico' && S.rel.gods.length > 0 && S.techs.filosofia != null && S.vals.liberty + S.vals.curio > 96, repeat: 70, opts: [
      { t: 'Separar a fé do governo', d: 'Os templos ficam abertos. As leis, também.', eff: { state: 'laico', dev: -5, stab: -5, knowPct: .25, ills: { fanat: -10, intol: -6 }, vals: { liberty: 6 } }, lean: { liberty: .8, curio: .7, faith: -.6 } }, { t: 'Manter a religião oficial', d: 'Sempre foi assim, e funcionou.', eff: { state: 'oficial', stab: 5, vals: { faith: 3 } }, lean: { faith: .7, curio: -.3 } }, { t: 'Punir quem pergunta', d: 'A dúvida é a primeira rachadura.', eff: { state: 'oficial', dev: 6, stab: 6, happy: -6, ills: { intol: 10, fanat: 8 }, vals: { liberty: -8, curio: -5 } }, lean: { faith: .9, liberty: -.9 } }] },
    { id: 'crise_fe', min: 1, max: 9, title: 'Quando tudo treme, reza-se', text: 'A cidade está dividida e cansada. Os templos oferecem o que o governo não consegue dar: um motivo para ficar junto.', when: (S, st) => st.stab < 47 && S.rel.dev > 34 && S.rel.gods.length > 0, repeat: 28, opts: [
      { t: 'Convocar uma grande cerimônia', d: 'Por um dia, ninguém lembra de que lado estava.', eff: { stab: 14, happy: 6, foodPct: -.15, dev: 7, ills: { fanat: 4 } }, lean: { faith: .8, coop: .3 } }, { t: 'Pedir que os templos alimentem os pobres', d: 'A fé serve melhor com a mão na massa.', eff: { stab: 7, ills: { inequal: -9, crime: -4 }, dev: 3, vals: { coop: 3 } }, lean: { coop: 1 } }, { t: 'Resolver sem os deuses', d: 'Conversas longas e poucas velas.', eff: { stab: 2, know: 30, dev: -3 }, lean: { curio: .7, faith: -.6 } }] },
    { id: 'cisma', min: 3, max: 8, title: 'O cisma', text: 'Dois sacerdotes leem a mesma frase e veem mundos diferentes. Metade da cidade já não entra no mesmo templo.', when: S => S.rel.one && S.rel.dev > 45, repeat: 60, opts: [
      { t: 'Aceitar as duas leituras', d: 'Há espaço para dois templos.', eff: { stab: -5, ills: { intol: -6 }, dev: -4, vals: { liberty: 5 } }, lean: { liberty: .9 } }, { t: 'Impor a leitura antiga', d: 'Alguns partem, outros se calam.', eff: { pop: -5, stab: 6, ills: { intol: 10, fanat: 7 } }, lean: { faith: .7, liberty: -.7 } }, { t: 'Voltar aos muitos deuses', d: 'O panteão perdoa quem volta.', eff: { many: 1, happy: 5, stab: -3, ills: { fanat: -6 } }, lean: { faith: .3, liberty: .5, coop: .3 } }] });
  const withMany = P.applyEff; P.applyEff = function (e, why) { withMany.call(this, e, why); if (e.many) { const r = this.S.rel; r.one = null; const back = r.past.splice(-3); for (const g of back) this.addGod(g.k, g, true); if (r.gods.length < 2) this.addGod('aurora', null, true); } };

  /* ---------- fé entre os povos ---------- */
  Object.assign(PP, {
    shared(a, b) { return a.S.rel.gods.filter(g => b.S.rel.gods.some(q => q.n === g.n)); },
    // De -1 (heresia) a +1 (mesma fé). Panteões se toleram; divindades únicas e rivais, não.
    faithBond(a, b) { const A = a.S.rel, B = b.S.rel; if (!A.gods.length || !B.gods.length) return 0; const s = this.shared(a, b).length, d = Math.sqrt(A.dev * B.dev) / 100; if (s) return d * clamp(.35 + s * .25, 0, 1); const soft = x => x.laic() ? .25 : 1; return -d * (A.one && B.one ? 1 : A.one || B.one ? .6 : .18) * soft(a) * soft(b) * (.6 + (a.S.ills.fanat + b.S.ills.fanat) / 130); },
    // Uma vez por ciclo: cultos viajam com o comércio e a tensão religiosa pode virar guerra
    faithPair(a, b, r) {
      const f = this.faithBond(a, b), rng = this.rng, h = this.host; r.v = clamp(r.v + f * 1.9, -100, 100); r.f = Math.round(f * 100) / 100; if (r.st === 'guerra') return false;
      if ((r.st === 'comercio' || r.st === 'alianca') && rng.chance(.035)) { const [x, y] = a.S.rel.dev * a.S.rel.gods.length >= b.S.rel.dev * b.S.rel.gods.length ? [a, b] : [b, a], g = x.S.rel.gods.find(g => !y.S.rel.gods.some(q => q.n === g.n) && !y.S.rel.past.some(q => q.n === g.n)); if (g && y.S.rel.gods.length < 7) { if (y === h) { if (!h.S.dip.some(d => d.k === 'sinc')) h.S.dip.push({ k: 'sinc', w: x.S.tag, g }); } else if (!y.S.rel.one && !y.laic() && rng.chance(.6)) { y.addGod(g.k, g, true); this.news('info', `${y.S.name} adota ${g.n}, divindade de ${g.by}.`, y, x); } } }
      const holy = s => !s.laic() && s.S.rel.dev > 55 && (s.S.ills.fanat > 40 || (s.S.rel.one && s.S.rel.dev > 68)); if (f < -.28 && !((r.truce || 0) > h.S.month) && r.st !== 'alianca' && r.v < 8 && this.canMeet(a, b) && h.S.month - r.m > 48) { const z = holy(a) ? a : holy(b) ? b : null; if (z && rng.chance(.022 * Math.max(.25, Math.min(1.4, this.worth(z, z === a ? b : a))))) { if (z === h) { if (h.S.month - (h.S.lastHoly ?? -999) > 420 && !h.S.dip.some(d => d.k === 'santa')) { h.S.lastHoly = h.S.month; h.S.dip.push({ k: 'santa', w: b.S.tag }); } } else { this.declare(z, z === a ? b : a, a, b); this.holyWar(a, b, z); return true; } } } return false;
    },
    holyWar(a, b, by) { const r = this.get(a, b); if (!r?.war) return; r.war.faith = by.S.tag; by.S.mods.push({ n: 'Guerra santa', mods: { defense: .3, stab: 6 }, until: by.S.month + 96 }); by.S.ills.fanat = clamp(by.S.ills.fanat + 6, 0, 100); this.news('bad', `${by.S.name} chama de guerra santa a luta contra ${(by === a ? b : a).S.name}.`, a, b); },
    // Quem perde uma guerra santa passa a cultuar também o deus do vencedor
    convert(win, los) { const g = win.S.rel.gods[0]; if (!g) return; if (win.S.rel.one && los !== this.host && this.rng.chance(.5)) { los.S.rel.past.push(...los.S.rel.gods); los.S.rel.gods = []; los.S.rel.one = null; los.addGod(g.k, g, true); los.S.rel.one = g.n; } else los.addGod(g.k, g, true); los.S.rel.dev *= .8; this.news('gov', `${los.S.name} é levado a cultuar ${g.n}.`, los, win); },
    faithOptions(h, b, r, O) { const s = this.shared(h, b), f = this.faithBond(h, b), o = []; if (r.st !== 'guerra') { o.push(O('Falar em nome da fé comum', s.length ? `${s[0].n} também é lembrada lá.` : 'Os mesmos deuses, a mesma mesa.', 'mediar', { faith: .6, coop: .4 }, {}, s.length ? null : 'uma divindade em comum')); o.push(O('Pregar uma guerra santa', h.laic() ? 'O Estado é laico. O discurso, nem tanto.' : 'Os deuses deles são falsos, dizem os templos.', 'santa', { faith: .7, milit: .7, coop: -.5 }, {}, f > -.1 ? 'crenças rivais' : h.S.rel.dev < 40 ? `devoção 40 (hoje ${Math.round(h.S.rel.dev)})` : null)); } else if (s.length) o.push(O('Trégua sagrada', `Nos dias de ${s[0].n}, ninguém luta.`, 'paz', { faith: .7 })); return o; },
    faithChoose(p, o, h, b, r) {
      switch (o.do) {
        case 'mediar': r.v = clamp(r.v + 24, -100, 100); h.S.rel.dev = clamp(h.S.rel.dev + 2, 0, 100); break; case 'santa': if (h.laic()) { h.mood('happy', -6, 4); h.S.ills.fanat = clamp(h.S.ills.fanat + 5, 0, 100); } this.declare(h, b, h, b); this.holyWar(h, b, h); break;
        case 'sinc': h.addGod(p.g.k, p.g); r.v = clamp(r.v + 12, -100, 100); h.shift('liberty', 2, `Culto a ${p.g.n}`); break; case 'sinc_troca': { h.addGod(p.g.k, p.g); const m = h.S.rel.gods.find(g => g.by === h.S.name); if (m) b.addGod(m.k, m, true); r.v = clamp(r.v + 20, -100, 100); break; } case 'expulsar': r.v = clamp(r.v - 16, -100, 100); h.S.ills.intol = clamp(h.S.ills.intol + 6, 0, 100); h.S.rel.dev = clamp(h.S.rel.dev + 4, 0, 100); break; case 'santa_nao': h.S.rel.dev = clamp(h.S.rel.dev - 4, 0, 100); h.mood('stab', -4, 3); break;
        default: return false;
      } return true;
    },
    faithDecisions(p, h, b, O) {
      const N = b.S.name, g = p.g; return { sinc: g && { title: `${g.n} chegou com os mercadores`, text: `Nas barracas de ${N} há um pequeno altar a ${g.n}, divindade ${DOMAIN[g.k] || 'antiga'}. Algumas pessoas daqui já deixam flores.`, opts: [O('Acolher no nosso panteão', 'Onde cabe um altar, cabem dois.', 'sinc', { liberty: .5, faith: .3 }, {}, h.S.rel.one ? 'não crer em uma divindade única' : null), O('Trocar deuses', 'O de vocês aqui, o nosso aí.', 'sinc_troca', { coop: .8, liberty: .4 }, {}, h.S.rel.one ? 'não crer em uma divindade única' : h.S.rel.gods.some(q => q.by === h.S.name) ? null : 'ter uma divindade própria'), O('Deixar cada um com sua fé', 'O governo não se mete.', 'nada', { liberty: .5 }), O('Derrubar o altar', 'Não na nossa praça.', 'expulsar', { faith: .6, liberty: -.8 })] },
        santa: { title: 'Os templos pedem guerra', text: `Os sacerdotes chamam ${N} de povo de deuses falsos. As praças repetem. Falta só uma palavra do governo.`, opts: [O('Abençoar a guerra', 'Marchamos com os deuses.', 'santa', { faith: .8, milit: .7 }), O('Enviar pregadores, não lanças', 'Convencer dá mais trabalho.', 'mediar', { faith: .4, coop: .5, milit: -.4 }), O('Negar', 'Os deuses que resolvam entre si.', 'santa_nao', { liberty: .4, milit: -.5 })] } };
    },
  });
  Object.assign(SS, { SACRED, DOMAIN });
})();
