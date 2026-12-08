/* Ascensão: o que cada sociedade precisa ter feito para existir e até onde ela pode chegar.
   Nada aqui olha a pontuação de um traço. Conta o que o povo construiu, descobriu, viveu e sustentou por anos. */
var SS = globalThis.SS || (globalThis.SS = {});
(() => {
  const { Sim, PATHS, TECHS, CRISES, clamp } = SS, P = Sim.prototype;

  /* ---------- feitos ----------
     t = como se lê; ok = já aconteceu?; now = quanto falta, quando dá para contar */
  const N = (t, ok, now) => ({ t, ok, now }), plural = { house: 'casas', temple: 'templos', school: 'escolas', workshop: 'oficinas', hospital: 'hospitais', market: 'mercados', barracks: 'quartéis', monument: 'monumentos', park: 'jardins', mine: 'minas', bank: 'bancos', dock: 'cais', farm: 'plantações', fort: 'fortes', coal: 'usinas a carvão' };
  const single = { temple: 'um templo', school: 'uma escola', workshop: 'uma oficina', hospital: 'um hospital', market: 'um mercado', barracks: 'um quartel', monument: 'um monumento', park: 'um jardim', mine: 'uma mina', bank: 'um banco', dock: 'um cais', coal: 'uma usina a carvão', nuclear: 'uma usina nuclear', ranger: 'um posto florestal', fort: 'um forte', launch: 'um centro espacial' };
  const know = id => N(`descobrir ${TECHS[id].name.toLowerCase()}`, s => s.S.techs[id] != null);
  const own = (t, n = 1) => N(n > 1 ? `${n} ${plural[t]} em uso` : `${single[t]} em uso`, s => s.active(t).length >= n, s => n > 1 ? `${Math.min(n, s.active(t).length)} de ${n}` : null);
  const HELD = { calm: 'sem nenhuma crise', peace: 'sem guerra', clean: 'com luz para todos e nenhum carvão', fed: 'sem faltar comida', lit: 'com energia de sobra', green: 'com metade da mata de pé', learn: 'com escola para quase todos', care: 'com hospital para quase todos', trade: 'de comércio com outro povo' };
  const held = (k, y) => N(`${y} ciclos ${HELD[k]}`, s => (s.S.deed[k] || 0) >= y * 12, s => `${Math.min(y, Math.floor((s.S.deed[k] || 0) / 12))} de ${y}`);
  const clean = s => s.active('solar').length + s.active('wind').length + s.active('fusion').length;

  const lore = s => Object.keys(s.S.beliefs).length + s.S.rel.gods.length + s.S.rel.past.length;
  const DEEDS = {
    arcano: [N('explicar três fenômenos com mitos ou divindades', s => lore(s) > 2, s => `${Math.min(3, lore(s))} de 3`), own('temple', 4), know('universidade'), N('a fé e o governo ainda de mãos dadas', s => !s.laic())],
    relogio: [know('guildas'), own('workshop', 3), N('ver nascer um gênio', s => s.S.deed.gen > 0), held('peace', 10)],
    vapor: [know('vapor'), own('workshop', 4), own('coal', 2), held('trade', 15)],
    diesel: [know('siderurgia'), N('ter enfrentado uma guerra ou saqueadores', s => s.S.army.won + s.S.army.lost > 0 || s.S.disCount.saque > 0), N('quartel ou forte guardando a cidade', s => s.active('barracks').length + s.active('fort').length > 0), own('coal')],
    atomo: [know('nuclear'), own('nuclear'), held('calm', 8)],
    cyber: [know('internet'), N('três mercados ou bancos', s => s.active('market').length + s.active('bank').length > 2), N('ter vivido uma crise econômica ou um motim', s => s.S.econ.crash > 0 || s.S.disCount.motim > 0 || s.S.cnt.fim_economia != null)],
    solar: [know('ecologia'), N('três usinas solares ou de vento', s => clean(s) > 2, s => `${Math.min(3, clean(s))} de 3`), held('green', 12)],
    bio: [know('genetica'), own('hospital', 2), N('ter sobrevivido a uma epidemia', s => s.S.disCount.epidemia > 0 || s.S.cnt.fim_peste != null)],
  };
  for (const k in DEEDS) { const p = PATHS[k]; p.deeds = DEEDS[k]; p.req = s => p.deeds.every(d => d.ok(s)); p.reqText = p.deeds.map(d => d.t).join(', '); }

  /* ---------- graus ----------
     Cada sociedade evolui em três saltos, um depois do outro. boon = o que muda nas regras:
     ward: desastres destroem menos · fed: a fome acaba · immune: as epidemias acabam · mend: as casas se consertam sozinhas · cool: o clima se cura · long: vive-se mais */
  const G = (id, era, name, text, needs, mods, boon) => ({ id, era, name, text, needs, mods, boon });
  const STAGES = {
    classico: [
      G('cla1', 6, 'Escola para todos', 'Pela primeira vez, uma avó pede ao neto que lhe ensine a ler, e ele sabe.', [know('imprensa'), own('school', 2), held('learn', 10)], { know: .1, trade: .04 }),
      G('cla2', 7, 'Fim da miséria', 'O último abrigo noturno fecha por falta de quem durma nele.', [own('hospital', 2), held('fed', 18), held('calm', 10)], { health: 6, happy: 5, stab: 4 }, 'fed'),
      G('cla3', 9, 'Civilização planetária', 'As fronteiras continuam no mapa. As pessoas, já não muito.', [know('internet'), held('peace', 20), held('lit', 10)], { know: .15, trade: .15, happy: 5, stab: 5 }, 'cool')],
    arcano: [
      G('arc1', 4, 'Primeiros feitiços', 'Uma aprendiz acende a lareira sem sair da cama. No dia seguinte, a fila na escola dá a volta na praça.', [know('arcano_4'), own('temple', 2), own('school')], { know: .06, health: 4 }),
      G('arc2', 6, 'Círculo dos magos', 'Doze pessoas de mãos dadas param uma tempestade no meio do caminho.', [know('arcano_6'), own('school', 3), own('monument'), held('calm', 6)], { build: .1, defense: .15, stab: 4 }, 'ward'),
      G('arc3', 8, 'Alta magia', 'Já não se pergunta se é possível. Pergunta-se a que horas.', [know('arcano_8'), own('temple', 4), held('learn', 12)], { know: .2, health: 10, food: .12, happy: 5 }, 'mend')],
    relogio: [
      G('rel1', 6, 'Autômatos domésticos', 'Varrem, servem o chá e dão corda uns nos outros.', [know('relogio_6'), own('workshop', 3)], { build: .08, happy: 4 }),
      G('rel2', 7, 'Cidade sincronizada', 'Todos os sinos batem juntos. Ninguém nunca mais se atrasou, nem quis.', [know('relogio_7'), own('workshop', 4), held('calm', 8)], { build: .12, trade: .08, stab: 5 }, 'mend'),
      G('rel3', 8, 'O relógio do mundo', 'Ele marca a hora da chuva, do tremor e da colheita. Acerta quase sempre.', [know('relogio_8'), own('monument', 2), held('learn', 12)], { know: .14, food: .1 }, 'ward')],
    vapor: [
      G('vap1', 7, 'Frota de dirigíveis', 'O correio passa a chegar pela janela do sótão.', [know('vapor_7'), own('workshop', 4), own('market', 2)], { trade: .12, happy: 3 }),
      G('vap2', 8, 'Ruas movidas a vapor', 'As calçadas andam, as pontes se abrem e as casas mudam de vista aos domingos.', [know('vapor_8'), held('lit', 8)], { build: .15, metal: .1 }, 'mend'),
      G('vap3', 9, 'Cidade nas nuvens', 'O primeiro bairro solta as amarras. Leva a padaria junto.', [know('vapor_9'), own('monument', 2), held('trade', 12)], { trade: .15, happy: 8, defense: .1 }, 'ward')],
    diesel: [
      G('die1', 7, 'Colossos de aço', 'Operários vestem máquinas do tamanho de um celeiro para trabalhar.', [know('diesel_7'), own('workshop', 4), own('barracks')], { build: .12, defense: .15 }),
      G('die2', 8, 'Cidade blindada', 'Quando toca a sirene, os bairros descem para o subsolo com os moradores dentro.', [know('diesel_8'), held('lit', 8), N('dois fortes ou quartéis', s => s.active('fort').length + s.active('barracks').length > 1)], { defense: .25, stab: 5 }, 'ward'),
      G('die3', 9, 'Paz armada', 'Ninguém ataca quem nunca dorme. Os motores, enfim, puxam arados.', [know('diesel_9'), held('peace', 15)], { food: .12, build: .12, happy: 7 }, 'fed')],
    atomo: [
      G('ato1', 7, 'Átomo na cozinha', 'O jantar fica pronto antes de alguém ter fome.', [know('atomo_7'), own('nuclear'), held('lit', 5)], { happy: 5, build: .06 }),
      G('ato2', 8, 'Robôs de companhia', 'Jogam damas, levam o cachorro para passear e perdem de propósito.', [know('atomo_8'), know('automacao'), own('workshop', 3)], { build: .14, happy: 4, food: .06 }, 'mend'),
      G('ato3', 9, 'Clima com botão', 'Há uma votação por semana para escolher o tempo de sábado.', [know('atomo_9'), held('calm', 12), held('lit', 15)], { food: .15, happy: 6 }, 'cool')],
    cyber: [
      G('cyb1', 8, 'Primeiros ciborgues', 'O braço novo aperta mais forte que o antigo. A garantia é de dois anos.', [know('cyber_8'), own('hospital', 2), own('workshop', 2)], { build: .12, defense: .1, health: 4 }),
      G('cyb2', 8, 'Maioria aumentada', 'Na escola, pedem que desliguem os olhos durante a prova.', [know('automacao'), own('hospital', 3), held('lit', 10)], { build: .12, know: .12, metal: .08 }, 'immune'),
      G('cyb3', 9, 'Consciência em rede', 'Alguém morre numa terça-feira e, na quarta, atende o telefone.', [know('cyber_9'), held('lit', 18), held('learn', 12)], { know: .25, stab: 6 }, 'long')],
    solar: [
      G('sol1', 8, 'Energia de todos', 'A conta de luz chega com o valor zero e um bilhete: “bom dia”.', [know('solar_8'), held('clean', 6)], { happy: 5, build: .06, poll: -.2 }),
      G('sol2', 8, 'Erradicação da fome', 'A palavra sai do dicionário infantil. As crianças não entendiam o exemplo.', [know('genetica'), own('farm', 8), held('fed', 14)], { food: .2, health: 6, happy: 6 }, 'fed'),
      G('sol3', 9, 'Planeta curado', 'Um rio que só existia em mapas antigos volta a fazer barulho.', [know('solar_9'), held('clean', 15), held('green', 20)], { happy: 8, health: 8, poll: -.4 }, 'cool')],
    bio: [
      G('bio1', 8, 'Corpos editados', 'As guelras são opcionais e saem no verão.', [know('bio_8'), own('hospital', 2)], { health: 8, food: .05 }, 'immune'),
      G('bio2', 8, 'Cidade viva', 'A casa espirra quando há pó. De noite, fecha as próprias feridas.', [own('hospital', 3), own('park', 2), held('care', 10)], { build: .1, health: 5, poll: -.2 }, 'mend'),
      G('bio3', 9, 'Vida longa', 'A festa de duzentos anos da bisavó dura três dias. Ela dança em todos.', [know('bio_9'), held('care', 18), held('fed', 12)], { health: 10, know: .14, happy: 5 }, 'long')],
    apoc: [
      G('apo1', 6, 'Comboios da poeira', 'Onde havia estrada, há caravana. Onde há caravana, há notícia.', [own('market'), held('fed', 4)], { trade: .12, stone: .08, metal: .08 }),
      G('apo2', 7, 'O pacto das ruínas', 'Ninguém saqueia quem planta. Está escrito no capô de um carro.', [know('apoc_7'), own('farm', 5), held('calm', 6)], { stab: 8, food: .1, happy: 4 }, 'ward'),
      G('apo3', 8, 'Mundo renascido', 'Uma criança pergunta o que eram as ruínas. Demora a acreditar.', [know('apoc_8'), own('school', 2), own('hospital'), held('fed', 14)], { know: .25, health: 8, happy: 6 }, 'mend')],
  };
  // Nas fusões, o começo vem dos dois caminhos e o topo é só delas
  const TOP = {
    relovapor: G('f_rv', 8, 'Cidade de um só mecanismo', 'Dá-se corda numa ponta, e a outra ferve o café.', [own('workshop', 4), held('calm', 10)], { build: .25, know: .08 }, 'mend'), gaslamp: G('f_gl', 8, 'Assembleia dos espíritos', 'Os mortos votam. Costumam votar melhor.', [own('temple', 3), held('calm', 10)], { stab: 10, know: .14 }, 'ward'),
    vapodiesel: G('f_vd', 8, 'Pátria voadora', 'A capital muda de lugar conforme o vento.', [own('workshop', 4), held('lit', 10)], { trade: .18, defense: .25 }, 'ward'), cassete: G('f_cs', 9, 'O arquivo das pessoas', 'Cada morador tem um lado B.', [know('internet'), held('lit', 12)], { know: .25, happy: 5 }, 'long'),
    nano: G('f_na', 9, 'Corpos sem defeito', 'Ninguém adoece. Alguns sentem falta.', [own('hospital', 3), held('care', 12)], { health: 16, build: .12 }, 'immune'), jardim: G('f_jd', 9, 'Floresta que pensa', 'Pergunta-se às árvores, e elas respondem na primavera.', [own('park', 3), held('green', 20)], { food: .2, happy: 10, know: .08 }, 'cool'),
    lunar: G('f_lu', 9, 'Maré de luz', 'Nas noites sem lua, a cidade empresta a dela.', [own('temple', 3), held('clean', 10)], { happy: 10, health: 8, food: .1 }, 'mend'), tecnomagia: G('f_tm', 9, 'Feitiço universal', 'Roda em qualquer realidade compatível.', [own('school', 4), held('lit', 12)], { know: .3, build: .1 }, 'ward'),
    recomeco: G('f_rc', 9, 'Jardim do fim do mundo', 'O que sobrou do velho mundo agora dá flor.', [own('farm', 8), held('green', 12)], { food: .2, happy: 10, stab: 6 }, 'fed'),
  };
  const ladder = p => STAGES[p] || (PATHS[p]?.mix ? [...PATHS[p].mix.map(q => STAGES[q][0]), TOP[p]] : []);
  // Que corpo a sociedade passa a ter: muda o desenho de quem anda na rua
  const BODY = { cyber: 'borg', nano: 'borg', cassete: 'borg', arcano: 'mage', gaslamp: 'mage', lunar: 'mage', tecnomagia: 'mage', relogio: 'auto', relovapor: 'auto', vapor: 'auto', diesel: 'exo', vapodiesel: 'exo', atomo: 'robo', bio: 'bio', jardim: 'bio' };

  const baseGenius = P.genius, baseCap = P.wreckCap, baseRisks = P.risks, baseStart = CRISES.fome.start, basePest = CRISES.peste.start;
  Object.assign(P, {
    initAscent() { const S = this.S; S.asc ||= {}; S.deed ||= {}; S.ascP ||= 0; },
    genius(poly, area) { const f = baseGenius.call(this, poly, area); if (f) this.S.deed.gen = (this.S.deed.gen || 0) + 1; return f; },
    // Os graus que valem hoje: os do caminho atual e, nas fusões, os que vieram dos dois
    ranks3() { const S = this.S, p = S.path, ids = [...(PATHS[p].mix || [p])].flatMap(q => STAGES[q] || []).concat(TOP[p] || []); return ids.filter(g => S.asc[g.id] != null); },
    nextRank() { return ladder(this.S.path).find(g => this.S.asc[g.id] == null) || null; },
    boon(k) { const S = this.S, c = this._bn; if (c && c.m === S.month && c.p === S.path) return c.l.includes(k); this._bn = { m: S.month, p: S.path, l: this.ranks3().map(g => g.boon).filter(Boolean) }; return this._bn.l.includes(k); },
    ascMods() { const o = {}; for (const g of this.ranks3()) for (const k in g.mods) o[k] = (o[k] || 0) + g.mods[k]; return o; },
    body() { const S = this.S, c = this._bd; if (c && c.m === S.month && c.q === S.path) return c.v; const k = BODY[S.path], n = k ? this.ranks3().length : 0; return (this._bd = { m: S.month, q: S.path, v: n ? { k, p: [0, .24, .58, .9][Math.min(3, n)] } : null }).v; },

    // O que se sustenta com o tempo. Um mês ruim desfaz meio ano de trabalho.
    deedTick() {
      const { S, st } = this, D = S.deed, c = st.cov, set = (k, ok) => { D[k] = clamp((D[k] || 0) + (ok ? 1 : -6), 0, 2400); }, pw = S.era > 5 && this.energy.dem > 0;
      set('calm', !S.crises.length); set('peace', !this.atWar()); set('fed', this.hunger <= 0 && st.foodMonths > 1.5); set('green', st.deforest < .5); set('lit', pw && this.energy.ratio >= .9); set('clean', pw && this.energy.ratio >= .7 && !this.fossil); set('learn', c.school > .6); set('care', c.hospital > .6); set('trade', !this.planet || this.planet.sims.length < 2 || this.planet.partners(this).some(o => ['comercio', 'alianca'].includes(this.planet.get(this, o).st)));
    },
    ascTick() {
      const S = this.S; if (S.over || !this.st) return; this.deedTick(); this.boonTick();
      if (S.month % 12 === 5 && S.path === 'classico' && !S.pendPath && !S.pending && S.era > 3 && this.pathOffers().length) S.pendPath = { at: S.month + 8 }; // o feito pode vir no meio da era
      if (S.month % 3) return; const g = this.nextRank(); if (!g || S.era < g.era || !g.needs.every(n => n.ok(this))) { S.ascP = Math.max(0, S.ascP - 1); return; } if ((S.ascP += 3) < 24) return; S.ascP = 0; this.ascend(g);
    },
    ascend(g) {
      const S = this.S; S.asc[g.id] = S.month; this._bn = null; this.mood('happy', 10, 4); this.mood('stab', 6, 4); this.computeMods(); this.w.allDirty = true; this.log('era', `${g.name}. ${g.text}`, S.cx, S.cy); this.emit('ascend', { g });
      if (this.planet && this !== this.planet.host) this.planet.news('era', `${S.name} chega a um novo patamar: ${g.name.toLowerCase()}.`, this);
    },
    boonTick() {
      const S = this.S; if (this.boon('fed') && !S.eff.dark) S.stock.food = Math.max(S.stock.food, (this.eat || this.consumption()) * 1.7); if (this.boon('immune')) delete S.eff.plague; if (this.boon('cool')) S.climate = Math.max(0, S.climate * .992 - .0012); if (this.boon('mend')) for (const b of S.blds) if (b.p >= 1 && b.hp > 0 && b.hp < 100) { b.hp = Math.min(100, b.hp + 5); if (b.hp >= 60 && b.hp < 65) this.w.mark(this.w.i(b.x, b.y)); }
    },
    wreckCap(id) { const n = baseCap.call(this, id); return this.boon('ward') ? Math.max(1, Math.round(n * .5)) : n; },
    risks() { const l = baseRisks.call(this); return this.boon('immune') ? l.filter(r => r.id !== 'epidemia') : l; },
  });
  CRISES.fome.start = s => !(s.boon('fed') && !s.S.eff.dark) && baseStart(s); CRISES.peste.start = s => !s.boon('immune') && basePest(s);
  Object.assign(SS, { STAGES, RANK_TOP: TOP, ladder });
})();
