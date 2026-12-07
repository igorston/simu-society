/* Dados dos dois ramos de prática: caça e guerra. Ninguém os estuda na escola: aprende-se fazendo.
   Por isso têm pontos próprios e não contam para a virada de era. */
var SS = globalThis.SS || (globalThis.SS = {});
(() => {
  const { TECHS, BLD, JOBS, MOD_LABEL, DILEMMAS } = SS;
  MOD_LABEL.hunt = 'caça'; MOD_LABEL.attack = 'ataque';

  /* ---------- descobertas ---------- */
  const COST = [24, 60, 110, 170, 240, 320, 420, 520, 640, 780];
  const add = (branch, l) => { for (const [id, name, era, req, mat, mods, desc, o] of l) TECHS[id] = { id, name, era, branch, req, mat, mods, desc, cost: COST[era], ...o }; };
  add('caca', [
    ['armadilhas', 'Armadilhas', 0, [], { wood: 1 }, { hunt: .1 }, 'Laços e covas trabalham enquanto o grupo dorme.', { unlock: ['lodge'] }],
    ['lancas', 'Lanças de arremesso', 0, ['ferramentas'], { wood: .6, stone: .5 }, { hunt: .15 }, 'De longe, até um mamute é possível. Serve também contra gente.'],
    ['arco', 'Arco e flecha', 1, ['lancas'], { wood: 1 }, { hunt: .2 }, 'Silencioso e certeiro, na mata e na guerra.'],
    ['curtume', 'Curtume', 1, ['armadilhas'], { wood: .7, stone: .3 }, { health: 2 }, 'Peles bem tratadas: o inverno pesa menos e gasta menos lenha.'],
    ['caes', 'Cães de caça', 2, ['domesticacao', 'arco'], { wood: 1 }, { hunt: .15 }, 'Farejam mais longe e avisam do perigo.'],
    ['montada', 'Caça a cavalo', 3, ['caes'], { wood: .8 }, { hunt: .15 }, 'Quem cavalga acompanha a manada.'],
    ['falcoaria', 'Falcoaria', 4, ['montada'], { wood: .6 }, { hunt: .1, happy: 2 }, 'Arte de paciência, prestígio e luvas grossas.'],
    ['espingarda', 'Armas de caça', 5, ['polvora'], { metal: .7, wood: .3 }, { hunt: .4 }, 'A caça rende muito. As manadas sentem.'],
    ['manejo', 'Manejo da fauna', 7, ['ecologia'], { wood: .6 }, { hunt: .1, happy: 2 }, 'Contar, proteger e só então caçar. As manadas se recuperam mais depressa.'],
    ['refauna', 'Retorno dos bichos', 8, ['manejo', 'genetica'], { wood: .4, metal: .4 }, { happy: 4 }, 'Espécies que sumiram voltam a ser soltas na mata.'],
  ]);
  add('guerra', [
    ['emboscada', 'Emboscadas', 0, ['lancas'], { wood: 1 }, { attack: .1 }, 'O que se aprendeu com a manada vale contra o rival.'],
    ['palicada', 'Paliçadas', 1, ['machado'], { wood: 1.2 }, { defense: .1 }, 'Estacas afiadas em volta da aldeia.', { unlock: ['fort'] }],
    ['treino', 'Treino de guerreiros', 1, ['emboscada'], { wood: .8, stone: .3 }, { attack: .05, defense: .05 }, 'Lutar vira ofício, com lugar e hora.', { unlock: ['camp'] }],
    ['bronze', 'Armas de bronze', 2, ['metalurgia', 'treino'], { wood: .5, stone: .5 }, {}, 'A espada nasce: a primeira ferramenta que só serve para isso.'],
    ['carros', 'Carros de guerra', 2, ['roda', 'domesticacao', 'treino'], { wood: 1.2 }, { attack: .05 }, 'Duas rodas, dois cavalos e um arqueiro firme.'],
    ['falange', 'Formações', 3, ['bronze', 'ferro'], { metal: .7, wood: .3 }, { defense: .1 }, 'Um escudo protege quem está ao lado.'],
    ['engenhos', 'Engenhos de cerco', 3, ['roda', 'treino'], { wood: 1.2, stone: .4 }, { attack: .1 }, 'Muralhas deixam de ser resposta para tudo.'],
    ['galeras', 'Galeras', 3, ['vela', 'treino'], { wood: 1.5 }, {}, 'A guerra também aprende a remar.', { water: 1 }],
    ['estribo', 'Cavalaria pesada', 4, ['montada', 'ferro'], { metal: 1 }, { attack: .1 }, 'O estribo faz de cavalo e cavaleiro uma coisa só.'],
    ['castelos', 'Castelos', 4, ['palicada', 'monumental'], { stone: 1.6 }, { defense: .2 }, 'Torres, fossos e despensas fundas.'],
    ['besta', 'Bestas e arcos longos', 4, ['arco', 'ferro'], { wood: .8, metal: .3 }, {}, 'Um mês de treino derruba dez anos de cavalaria.'],
    ['polvora', 'Pólvora', 5, ['universidade'], { stone: .6, metal: .6 }, { attack: .1 }, 'Era para ser um remédio.'],
    ['canhoes', 'Canhões', 5, ['polvora', 'engenhos'], { metal: 1.4 }, { attack: .08 }, 'As muralhas altas ficam antigas em uma tarde.'],
    ['linha', 'Esquadras de linha', 5, ['navegacao', 'canhoes'], { wood: 1.4, metal: .5 }, { trade: .05 }, 'Quem manda no mar manda no mercado.', { water: 1 }],
    ['fuzis', 'Fuzis e conscrição', 6, ['polvora', 'siderurgia'], { metal: 1 }, { defense: .1 }, 'O exército agora é o povo inteiro, por sorteio.'],
    ['couracados', 'Couraçados', 6, ['siderurgia', 'linha'], { metal: 1.6 }, {}, 'Ilhas de aço com chaminé.', { water: 1 }],
    ['blindados', 'Blindados', 7, ['fuzis', 'vapor'], { metal: 1.5 }, { attack: .1 }, 'A trincheira encontra seu fim.'],
    ['aviacao', 'Aviação militar', 7, ['fuzis', 'eletricidade'], { metal: 1.2, wood: .3 }, { attack: .1, defense: .1 }, 'Não há mais retaguarda.'],
    ['atomica', 'Arsenal atômico', 7, ['nuclear', 'aviacao'], { metal: 1.6, stone: .6 }, { happy: -4, stab: -2 }, 'Ninguém ousa atacar quem a tem. Ninguém dorme bem, também.'],
    ['drones', 'Enxames de drones', 8, ['computador', 'aviacao'], { metal: 1.3 }, { defense: .1 }, 'A guerra cabe numa mochila.'],
    ['exo', 'Exoarmaduras', 8, ['automacao', 'blindados'], { metal: 1.4 }, {}, 'Um batalhão dentro de cada traje.'],
    ['orbital', 'Defesa orbital', 9, ['propulsao', 'drones'], { metal: 1.7 }, { defense: .25 }, 'O alto da colina agora fica a trezentos quilômetros.'],
  ]);
  TECHS.espingarda.req.push('arco');

  /* ---------- construções e ofícios ---------- */
  Object.assign(BLD, {
    lodge: { name: ['Acampamento de caça', 'Acampamento de caça', 'Casa dos caçadores', 'Casa dos caçadores', 'Pavilhão de caça', 'Pavilhão de caça', 'Clube de caça', 'Posto de fauna', 'Posto de fauna', 'Centro de fauna'], cost: { wood: 14 }, work: 5, slots: 4, job: 'hunter', desc: 'Organiza as caçadas, guarda armadilhas e aproveita melhor cada animal.' },
    camp: { name: ['Campo de treino', 'Campo de treino', 'Campo de treino', 'Acampamento militar', 'Pátio de armas', 'Arsenal', 'Academia militar', 'Base militar', 'Base militar', 'Comando orbital'], cost: { wood: 24, stone: 14 }, work: 10, slots: 8, job: 'soldier', desc: 'Permite manter tropas maiores e as treina em tempo de paz.' },
    fort: { name: ['Paliçada', 'Paliçada', 'Muralha de barro', 'Muralha', 'Castelo', 'Bastião', 'Forte', 'Casamata', 'Bateria antiaérea', 'Escudo de energia'], cost: { wood: 16, stone: 26 }, work: 14, slots: 0, desc: 'Multiplica a força de quem defende. Engenhos de cerco e canhões diminuem o efeito.' },
  });
  for (const k of ['lodge', 'camp', 'fort']) { BLD[k].id = k; BLD[k].size = 2; }
  Object.assign(JOBS, { hunter: { name: 'Caça', c: '#9c6a34' }, soldier: { name: 'Exército', c: '#8c3048' } }); JOBS.forager.name = 'Coleta';

  /* ---------- fauna ----------
     cap = carne de uma manada cheia; r = reprodução ao mês; risk = perigo para quem caça; ok = onde vive; need = sem isto, quase não se caça */
  const t = SS.T || { SAND: 2, DIRT: 3, MEADOW: 4, GRASS: 5, SWAMP: 6, TUNDRA: 7, HILL: 8 };
  const FAUNA = {
    mamute: { name: 'Mamutes', cap: 420, r: .013, risk: 1, need: 'lancas', w: 1.1, ok: (T, c) => c < 88 && T >= t.MEADOW },
    rena: { name: 'Renas', cap: 240, r: .038, risk: .15, w: 1.2, ok: (T, c) => c < 80 },
    bisao: { name: 'Bisões', cap: 320, r: .03, risk: .45, need: 'lancas', w: 1, ok: (T, c, f) => (T === t.MEADOW || T === t.GRASS) && c >= 60 && c < 165 && f < 2 },
    cervo: { name: 'Cervos', cap: 220, r: .045, risk: .1, w: 1.3, ok: (T, c, f) => c >= 60 && f > 0 && T <= t.HILL },
    javali: { name: 'Javalis', cap: 170, r: .06, risk: .3, w: .8, ok: (T, c, f) => c >= 70 && (T === t.SWAMP || f > 1) },
    cabra: { name: 'Cabras-montesas', cap: 150, r: .042, risk: .2, w: 2.2, ok: T => T === t.HILL },
    camelo: { name: 'Camelos', cap: 190, r: .035, risk: .1, w: 1.4, ok: (T, c) => c > 145 && (T === t.SAND || T === t.DIRT || T === t.MEADOW) },
    lebre: { name: 'Lebres', cap: 110, r: .1, risk: 0, w: .7, ok: (T, c) => c >= 40 },
  };
  const HUNT_RULE = { livre: ['Caça livre', 'Cada um caça o que encontra.'], cota: ['Caça com limite', 'Só se caça manada farta. Rende menos e dura mais.'], sagrada: ['Bichos sagrados', 'Ninguém caça. A mata fica cheia de olhos.'] };

  /* ---------- tropas ----------
     Infantaria segura cavalaria, cavalaria alcança atiradores, atiradores desgastam infantaria. Cerco anula muralhas. */
  const CLS = { inf: 'Infantaria', ran: 'Atiradores', cav: 'Cavalaria', sie: 'Cerco', nav: 'Marinha', air: 'Aviação' }, BEATS = { inf: 'cav', cav: 'ran', ran: 'inf' };
  const U = (name, cls, era, tech, pow, cost) => ({ name, cls, era, tech, pow, cost });
  const UNITS = {
    clava: U('Guerreiros de clava', 'inf', 0, null, 1.1, { wood: 2 }), lanceiro: U('Lanceiros', 'inf', 0, 'lancas', 1.5, { wood: 3, stone: 1 }), arqueiro: U('Arqueiros', 'ran', 1, 'arco', 1.7, { wood: 4 }),
    espada: U('Espadas de bronze', 'inf', 2, 'bronze', 2.3, { wood: 2, metal: 3 }), carro: U('Carros de guerra', 'cav', 2, 'carros', 2.7, { wood: 10 }),
    falange: U('Infantaria de formação', 'inf', 3, 'falange', 3.2, { wood: 2, metal: 5 }), catapulta: U('Catapultas', 'sie', 3, 'engenhos', 2.8, { wood: 14, stone: 4 }), galera: U('Galeras', 'nav', 3, 'galeras', 3.2, { wood: 18 }),
    cavaleiro: U('Cavaleiros', 'cav', 4, 'estribo', 4.8, { wood: 3, metal: 10 }), besteiro: U('Besteiros', 'ran', 4, 'besta', 3.9, { wood: 6, metal: 3 }),
    mosquete: U('Mosqueteiros', 'ran', 5, 'polvora', 5.6, { wood: 4, metal: 7 }), canhao: U('Canhões', 'sie', 5, 'canhoes', 5.4, { metal: 16 }), nau: U('Naus de linha', 'nav', 5, 'linha', 6.4, { wood: 28, metal: 8 }),
    fuzil: U('Fuzileiros', 'inf', 6, 'fuzis', 8, { wood: 3, metal: 9 }), couracado: U('Couraçados', 'nav', 6, 'couracados', 10, { metal: 32 }),
    blindado: U('Blindados', 'cav', 7, 'blindados', 13, { metal: 24 }), aviao: U('Aviões', 'air', 7, 'aviacao', 14, { wood: 4, metal: 22 }),
    drone: U('Drones', 'air', 8, 'drones', 18, { metal: 18 }), exo: U('Exoarmaduras', 'inf', 8, 'exo', 18, { metal: 24 }), plataforma: U('Plataformas orbitais', 'air', 9, 'orbital', 27, { metal: 40 }),
  };
  // Sociedades alternativas lutam com as próprias invenções
  const PATH_UNIT = {
    arcano: { inf: 'Guarda rúnica', ran: 'Evocadores', cav: 'Montaria espectral', sie: 'Golens de cerco', air: 'Magos alados' }, relogio: { inf: 'Soldados de corda', cav: 'Cavalaria mecânica', sie: 'Aríete de engrenagens', air: 'Ornitópteros' }, vapor: { inf: 'Guarda de caldeira', cav: 'Andarilhos a vapor', sie: 'Canhões de pressão', air: 'Dirigíveis armados' },
    diesel: { inf: 'Tropas de choque', cav: 'Fortalezas de lagartas', air: 'Bombardeiros' }, atomo: { inf: 'Patrulha atômica', cav: 'Blindados a reator', air: 'Jatos de prata' }, cyber: { inf: 'Agentes implantados', cav: 'Motos de assalto', air: 'Enxame autônomo' }, solar: { inf: 'Guarda-jardins', cav: 'Planadores rasantes', air: 'Pipas solares' }, bio: { inf: 'Guardas cultivados', cav: 'Feras de carapaça', air: 'Vespas-guia' }, apoc: { inf: 'Catadores armados', cav: 'Comboio de sucata', air: 'Asas remendadas' },
  };
  // share = parte dos braços no exército; war = até onde vai em guerra; go = lança campanhas
  const POST = {
    paz: { name: 'Sem exército', d: 'Nenhuma tropa. Sobram braços, falta quem defenda.', share: 0, war: .03, l: { milit: -1, coop: .5 }, mods: { happy: 3 }, lock: s => s.S.vals.milit > 45 ? `combatividade até 45 (hoje ${Math.round(s.S.vals.milit)})` : null },
    milicia: { name: 'Milícia', d: 'Gente comum que treina de vez em quando e larga o arado se preciso.', share: .03, war: .08, go: 1, l: { liberty: .5, coop: .3 }, mods: {} },
    defesa: { name: 'Só defesa', d: 'Muralhas e vigias. Nunca marchar para longe.', share: .05, war: .1, l: { coop: .5, milit: .1, curio: -.1 }, mods: { defense: .2, attack: -.3 } },
    exercito: { name: 'Exército permanente', d: 'Tropa paga, armada e treinada o tempo todo.', share: .08, war: .13, go: 1, l: { milit: .8, liberty: -.3 }, mods: { attack: .1, happy: -2 }, lock: s => !s.active('camp').length ? 'um campo de treino' : s.S.vals.milit < 38 ? `combatividade 38 (hoje ${Math.round(s.S.vals.milit)})` : null },
    total: { name: 'Povo em armas', d: 'Tudo serve à guerra. A mesa fica mais vazia.', share: .13, war: .2, go: 1, l: { milit: 1, liberty: -.8, coop: .2 }, mods: { attack: .2, defense: .1, happy: -6, know: -.06 }, lock: s => !s.active('camp').length ? 'um campo de treino' : s.S.vals.milit < 58 && !s.atWar() ? `combatividade 58 ou uma guerra (hoje ${Math.round(s.S.vals.milit)})` : null },
  };

  /* ---------- dilemas ----------
     hunt = regra de caça; game = muda as manadas por perto; post = postura militar; xp = experiência da tropa */
  DILEMMAS.push(
    { id: 'grande_cacada', min: 0, max: 2, title: 'O chão treme de leve', text: 'Uma manada enorme atravessa o vale. É carne para muitas luas, e cada animal pesa mais que todos nós juntos.', when: S => !!S.hunt.big && S.hunt.rule !== 'sagrada', repeat: 30, opts: [
      { t: 'Cercar a manada inteira', d: 'Fogo de um lado, penhasco do outro.', eff: { food: 75, game: -.35, pop: -1, vals: { milit: 3, eco: -3 } }, lean: { milit: .9, eco: -.5 } }, { t: 'Seguir e abater os mais fracos', d: 'Como fazem os lobos.', eff: { food: 34, game: -.1, vals: { curio: 2 } }, lean: { curio: .6, eco: .4 } }, { t: 'Deixar passar e pintar na pedra', d: 'Alguém vai ver isto um dia.', eff: { happy: 7, vals: { faith: 3, eco: 3 } }, lean: { faith: .7, eco: .6 } }] },
    { id: 'mata_calada', min: 0, max: 7, title: 'A mata calada', text: 'Os caçadores voltam com as mãos vazias. Os mais velhos lembram de quando era preciso espantar os bichos da porta.', when: S => S.hunt.rule === 'livre' && S.hunt.full < .42 && S.hunt.full > 0, repeat: 35, opts: [
      { t: 'Combinar limites', d: 'Nada de filhotes, nada na época das crias.', eff: { hunt: 'cota', stab: 3, vals: { eco: 5, coop: 2 } }, lean: { eco: .8, coop: .5 } }, { t: 'Declarar os bichos sagrados', d: 'Quem caça ofende quem nos olha da mata.', eff: { hunt: 'sagrada', happy: -3, vals: { eco: 8, faith: 4 } }, lean: { eco: .8, faith: .9 } }, { t: 'Continuar caçando', d: 'Sempre houve bicho. Sempre vai haver.', eff: { food: 20, game: -.2, vals: { eco: -4 } }, lean: { eco: -.8, work: .3 } }] },
    { id: 'volta_caca', min: 0, max: 8, title: 'Trilhas cheias outra vez', text: 'As manadas voltaram. Cruzam as roças, deitam nas estradas e olham sem medo. Há quem afie as pontas.', when: S => S.hunt.rule === 'sagrada' && S.hunt.full > .85, repeat: 45, opts: [
      { t: 'Permitir caça com limite', d: 'Um pouco, com respeito.', eff: { hunt: 'cota', food: 20 }, lean: { work: .3, coop: .4 } }, { t: 'Manter a proibição', d: 'Palavra dada à mata não se desfaz.', eff: { happy: 4, vals: { eco: 3 } }, lean: { eco: .9, faith: .5 } }, { t: 'Liberar a caça', d: 'A fome também é sagrada.', eff: { hunt: 'livre', food: 45, vals: { eco: -5 } }, lean: { eco: -.8 } }] },
    { id: 'peles', min: 3, max: 6, title: 'O preço das peles', text: 'Do outro lado do mundo, uma gola de pele vale mais que uma casa. Os mercadores querem todas que houver.', when: S => S.hunt.full > .45 && S.hunt.rule !== 'sagrada' && S.techs.curtume != null, repeat: 50, opts: [
      { t: 'Vender quanto quiserem', d: 'Moedas entram, trilhas esvaziam.', eff: { metal: 45, game: -.4, ills: { inequal: 4 }, vals: { eco: -4 } }, lean: { coop: -.5, eco: -.7 } }, { t: 'Vender pouco e caro', d: 'O raro vale mais.', eff: { metal: 18, game: -.1 }, lean: { work: .5, curio: .3 } }, { t: 'Recusar', d: 'Golas deviam nascer em carneiros.', eff: { happy: 3, vals: { eco: 4 } }, lean: { eco: .9 } }] },
    { id: 'caca_esporte', min: 6, max: 8, title: 'Caçar por quê?', text: 'Ninguém mais precisa caçar para comer. Mesmo assim, no domingo, ouvem-se tiros na mata.', when: S => S.hunt.rule === 'livre', opts: [
      { t: 'Licenças e temporadas', d: 'O dinheiro das licenças cuida da mata.', eff: { hunt: 'cota', metal: 12, stab: 2 }, lean: { coop: .4, eco: .3 } }, { t: 'Proibir', d: 'Deixem os bichos em paz.', eff: { hunt: 'sagrada', game: .3, stab: -3, vals: { eco: 5 } }, lean: { eco: 1, milit: -.3 } }, { t: 'Deixar como está', d: 'É tradição de família.', eff: { happy: 3, game: -.2 }, lean: { liberty: .6, eco: -.5 } }] },
    { id: 'mercenarios', min: 2, max: 5, title: 'Espadas de aluguel', text: 'Um bando bem armado acampou na estrada. Oferece proteção. Pela conversa, é melhor que aceitem.', when: (S, st) => st.force < 10 + st.pop * .06, repeat: 50, opts: [
      { t: 'Contratar', d: 'Lutam bem enquanto o pagamento é bom.', eff: { metal: -22, food: -25, mod: 'Mercenários', mods: { defense: .35, attack: .25, stab: -2 }, years: 14 }, lean: { coop: -.4, milit: .4 } }, { t: 'Pedir que treinem os nossos', d: 'Mais lento, mais barato, mais nosso.', eff: { food: -20, xp: .2, vals: { milit: 3 } }, lean: { milit: .6, work: .4 } }, { t: 'Mandar embora', d: 'Com os arcos à vista.', eff: { stab: 3, happy: -2 }, lean: { liberty: .5 } }] },
    { id: 'veteranos', min: 2, max: 8, title: 'Quem voltou da guerra', text: 'Voltaram menos do que partiram. Alguns não dormem, alguns não param, e nenhum sabe mais arar.', when: S => S.army.fought && S.month - S.army.fought < 120, repeat: 30, opts: [
      { t: 'Dar terra e sustento', d: 'Quem defendeu a casa merece uma.', eff: { food: -30, wood: -20, stab: 8, ills: { inequal: -4, crime: -4 }, vals: { coop: 3 } }, lean: { coop: 1 } }, { t: 'Erguer um memorial', d: 'Nomes na pedra, um por um.', eff: { stone: -25, happy: 5, stab: 4, vals: { milit: 2, faith: 2 } }, lean: { faith: .5, milit: .5 } }, { t: 'Manter todos na tropa', d: 'É o que sabem fazer.', eff: { xp: .18, post: 'exercito', vals: { milit: 4 } }, lean: { milit: 1 } }, { t: 'Esquecer', d: 'A guerra acabou.', eff: { ills: { crime: 8, vice: 8 } }, lean: { coop: -.9 } }] },
    { id: 'desertores', min: 2, max: 8, title: 'Camas vazias no quartel', text: 'De madrugada, mais uma fileira sumiu. Deixaram os escudos bem arrumados, como quem pede desculpas.', when: S => S.army.share > .065 && (S.happy < 48 || S.vals.milit < 45), repeat: 35, opts: [
      { t: 'Encurtar o serviço', d: 'Dois verões e de volta para casa.', eff: { post: 'milicia', happy: 6, vals: { liberty: 3 } }, lean: { liberty: .7, coop: .4 } }, { t: 'Pagar melhor', d: 'Com carne e metal, a saudade aperta menos.', eff: { food: -30, metal: -12, stab: 5 }, lean: { work: .4 } }, { t: 'Punir para dar exemplo', d: 'Ninguém mais foge. Ninguém mais canta.', eff: { pop: -2, stab: 4, happy: -7, ills: { intol: 4 }, vals: { liberty: -4, milit: 3 } }, lean: { liberty: -1, milit: .6 } }] },
    { id: 'armeiros', min: 5, max: 9, title: 'As oficinas que não dormem', text: 'Os fabricantes de armas dão jantares ótimos. Entre a sopa e o peixe, explicam por que a paz é arriscada.', when: (S, st) => st.force > 25, repeat: 45, opts: [
      { t: 'Fazer grandes encomendas', d: 'Emprego, aço e amizades caras.', eff: { metal: -35, xp: .05, mod: 'Indústria de armas', mods: { attack: .2, defense: .15, metal: .05 }, years: 30, ills: { corrup: 8 } }, lean: { milit: .9, coop: -.2 } }, { t: 'Passar as fábricas ao Estado', d: 'Sem lucro, sem pressa.', eff: { stab: 3, mod: 'Arsenais públicos', mods: { defense: .12 }, years: 30, ills: { corrup: -3 } }, lean: { coop: .7, liberty: -.2 } }, { t: 'Converter para arados e trens', d: 'O mesmo aço, outra conversa.', eff: { mod: 'Aço para a paz', mods: { food: .08, build: .08, attack: -.1 }, years: 30, vals: { milit: -5 } }, lean: { milit: -1, eco: .3 } }] },
    { id: 'desarme', min: 7, max: 9, title: 'O botão e a chave', text: 'Duas pessoas, duas chaves, uma sala sem janelas. Na rua, uma multidão pede que a sala seja fechada.', when: S => S.techs.atomica != null && !S.flags.noNuke, repeat: 40, opts: [
      { t: 'Desmontar o arsenal', d: 'Alguém precisa ir primeiro.', eff: { disarm: 1, happy: 12, vals: { milit: -8, coop: 5 } }, lean: { milit: -.9, coop: .6 } }, { t: 'Guardar o mínimo', d: 'Só para nunca usar.', eff: { stab: 4 }, lean: { curio: .2 } }, { t: 'Ampliar', d: 'Medo também é muralha.', eff: { metal: -40, mod: 'Corrida armamentista', mods: { defense: .3, happy: -5 }, years: 24, vals: { milit: 5 } }, lean: { milit: 1 } }] });

  Object.assign(SS, { FAUNA, HUNT_RULE, UNITS, UNIT_CLS: CLS, BEATS, PATH_UNIT, POST, BRANCH: { caca: 'Saberes da caça', guerra: 'Saberes da guerra' } });
})();
