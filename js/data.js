/* Conteúdo do jogo: eras, valores, tecnologias, construções e dilemas.
   Quase tudo aqui é dado puro, então dá para balancear ou acrescentar sem mexer na simulação. */
var SS = globalThis.SS || (globalThis.SS = {});
(() => {
  // pop = população mínima para avançar PARA a próxima era
  const ERAS = [
    { name: 'Pré-história', pop: 16, house: 'Tenda de peles', cap: 5, intro: 'Um pequeno grupo acende a primeira fogueira.' },
    { name: 'Neolítico', pop: 30, house: 'Cabana de barro', cap: 6, intro: 'As mãos aprendem a conversar com a terra. O povo para de vagar.' },
    { name: 'Idade do Bronze', pop: 45, house: 'Casa de adobe', cap: 7, intro: 'O metal canta no fogo e as primeiras marcas viram escrita.' },
    { name: 'Era Clássica', pop: 65, house: 'Casa de pátio', cap: 8, intro: 'Praças, filósofos e leis. A aldeia virou cidade.' },
    { name: 'Era Medieval', pop: 85, house: 'Casa de enxaimel', cap: 9, intro: 'Moinhos giram e sinos marcam as horas.' },
    { name: 'Renascimento', pop: 110, house: 'Sobrado', cap: 11, intro: 'A curiosidade volta às ruas. Tudo merece ser desenhado e medido.' },
    { name: 'Era Industrial', pop: 145, house: 'Casa de tijolos', cap: 14, intro: 'O vapor move as máquinas. O céu já não é tão claro.' },
    { name: 'Era Moderna', pop: 185, house: 'Prédio de apartamentos', cap: 18, intro: 'Motores, antibióticos e o átomo. Tudo acelera.' },
    { name: 'Era Digital', pop: 220, house: 'Torre verde', cap: 22, intro: 'Cada janela brilha. Todos estão conectados.' },
    { name: 'Era Espacial', pop: 9999, house: 'Domo habitacional', cap: 26, intro: 'O povo da fogueira agora olha as estrelas como destino.' },
  ];

  const VALUES = {
    coop: { name: 'Cooperação', lo: 'Individualista', hi: 'Coletivista', desc: 'Dividir o que se tem. Melhora a coesão e protege em tempos de fome.' },
    liberty: { name: 'Liberdade', lo: 'Ordem', hi: 'Liberdade', desc: 'Traz alegria e pesquisa, mas a estabilidade fica mais frágil.' },
    curio: { name: 'Curiosidade', lo: 'Tradição', hi: 'Curiosidade', desc: 'Mais pessoas dedicadas ao conhecimento.' },
    faith: { name: 'Espiritualidade', lo: 'Cética', hi: 'Devota', desc: 'Mais rituais e templos. Aumenta a estabilidade.' },
    milit: { name: 'Combatividade', lo: 'Pacífica', hi: 'Guerreira', desc: 'Mais guardas e melhor defesa, com menos braços para o resto.' },
    eco: { name: 'Harmonia natural', lo: 'Exploradora', hi: 'Protetora', desc: 'Replanta árvores e polui menos, mas extrai mais devagar.' },
    work: { name: 'Diligência', lo: 'Lazer', hi: 'Trabalho', desc: 'Produz mais, ao custo de alegria e saúde.' },
    birth: { name: 'Natalidade', lo: 'Poucos filhos', hi: 'Muitos filhos', desc: 'Velocidade de crescimento da população.' },
  };

  // Tipos de povo para o fim da Era do Gelo. vals = valores; tend = sombras (propensão a cada mazela)
  const PRESETS = [
    { name: 'Coletores', vals: { coop: 50, liberty: 50, curio: 50, faith: 50, milit: 35, eco: 50, work: 50, birth: 50 }, tend: { crime: 30, corrup: 30, inequal: 30, intol: 30, fanat: 30, vice: 30 } },
    { name: 'Guardiões da mata', vals: { coop: 70, liberty: 55, curio: 45, faith: 70, milit: 20, eco: 90, work: 40, birth: 40 }, tend: { crime: 18, corrup: 18, inequal: 15, intol: 35, fanat: 42, vice: 25 } },
    { name: 'Lascadores de pedra', vals: { coop: 45, liberty: 75, curio: 90, faith: 20, milit: 25, eco: 40, work: 60, birth: 45 }, tend: { crime: 25, corrup: 28, inequal: 38, intol: 15, fanat: 10, vice: 42 } },
    { name: 'Clã guerreiro', vals: { coop: 55, liberty: 20, curio: 35, faith: 55, milit: 90, eco: 30, work: 65, birth: 65 }, tend: { crime: 32, corrup: 22, inequal: 24, intol: 24, fanat: 28, vice: 32 } },
    { name: 'Trocadores de conchas', vals: { coop: 20, liberty: 75, curio: 60, faith: 30, milit: 35, eco: 20, work: 80, birth: 50 }, tend: { crime: 28, corrup: 36, inequal: 22, intol: 18, fanat: 15, vice: 32 } },
    { name: 'Nômades', vals: { coop: 75, liberty: 60, curio: 50, faith: 80, milit: 30, eco: 65, work: 45, birth: 45 }, tend: { crime: 32, corrup: 15, inequal: 12, intol: 28, fanat: 40, vice: 28 } },
  ];
  /* Convenção usada em todo o conteúdo:
     mods: food, wood, stone, metal, know, build, trade, birth, defense, poll -> fração (+0.1 = +10%); happy, stab, health -> pontos
     lean: com quais valores algo combina (-1..1). Governos, mazelas e sociedades alternativas ficam em society.js. */
  // aff: quais valores puxam a pesquisa para cá
  const TECHS = {
    fogo: { name: 'Domínio do fogo', era: 0, cost: 18, mods: { health: 4, happy: 2 }, desc: 'Comida cozida, noites quentes e histórias.' },
    ferramentas: { name: 'Pedra lascada', era: 0, cost: 26, aff: { work: 1 }, mods: { wood: .15, stone: .15, food: .05 }, desc: 'Lâminas afiadas para todo serviço.' },
    pesca: { name: 'Pesca', era: 0, cost: 30, unlock: ['dock'], desc: 'Libera cais de pesca junto à água.' },
    ritual: { name: 'Rituais', era: 0, cost: 30, aff: { faith: 1 }, mods: { stab: 4 }, unlock: ['temple'], desc: 'Libera lugares sagrados.' },

    agricultura: { name: 'Agricultura', era: 1, cost: 50, aff: { work: 2 }, unlock: ['farm'], desc: 'Libera plantações. O começo de tudo.' },
    ceramica: { name: 'Cerâmica', era: 1, cost: 70, unlock: ['granary'], desc: 'Libera celeiros para guardar a colheita.' },
    machado: { name: 'Machado polido', era: 1, cost: 70, aff: { work: 1 }, mods: { wood: .2 }, unlock: ['lumber'], desc: 'Libera serrarias.' },
    domesticacao: { name: 'Domesticação', era: 1, cost: 90, aff: { eco: .4 }, mods: { food: .12, happy: 2 }, desc: 'Cães, cabras e ovelhas entram na família.' },

    metalurgia: { name: 'Metalurgia', era: 2, cost: 150, aff: { milit: .6, work: .4 }, unlock: ['mine'], desc: 'Libera minas de metal.' },
    escrita: { name: 'Escrita', era: 2, cost: 150, aff: { curio: 1 }, mods: { know: .1 }, unlock: ['school'], desc: 'Libera casas do saber.' },
    roda: { name: 'Roda', era: 2, cost: 140, mods: { build: .12, stone: .1 }, unlock: ['quarry'], desc: 'Libera pedreiras e acelera obras.' },
    muralhas: { name: 'Fortificações', era: 2, cost: 150, aff: { milit: 1 }, mods: { defense: .2 }, unlock: ['barracks'], desc: 'Libera postos de guarda.' },

    ferro: { name: 'Trabalho em ferro', era: 3, cost: 280, aff: { work: .7, milit: .4 }, mods: { metal: .2, food: .08 }, desc: 'Arados e ferramentas melhores.' },
    filosofia: { name: 'Filosofia', era: 3, cost: 280, aff: { curio: .8, liberty: .5 }, mods: { know: .15, happy: 2 }, desc: 'Perguntar também é um ofício.' },
    moeda: { name: 'Moeda', era: 3, cost: 270, aff: { coop: -.5 }, unlock: ['market'], desc: 'Libera mercados, que trocam sobras pelo que falta.' },
    aqueduto: { name: 'Aquedutos', era: 3, cost: 300, mods: { health: 7, food: .05 }, desc: 'Água limpa em cada praça.' },
    monumental: { name: 'Arquitetura monumental', era: 3, cost: 320, aff: { faith: .6 }, unlock: ['monument'], desc: 'Libera monumentos.' },

    rotacao: { name: 'Rotação de culturas', era: 4, cost: 480, aff: { eco: .5 }, mods: { food: .18 }, desc: 'A terra também precisa descansar.' },
    moinho: { name: 'Moinhos', era: 4, cost: 480, aff: { work: .6 }, mods: { food: .08, wood: .12 }, unlock: ['workshop'], desc: 'Libera oficinas.' },
    guildas: { name: 'Guildas', era: 4, cost: 500, aff: { coop: .6 }, mods: { build: .15, trade: .1 }, desc: 'Mestres, aprendizes e segredos de ofício.' },
    universidade: { name: 'Universidades', era: 4, cost: 560, aff: { curio: 1 }, mods: { know: .2 }, desc: 'As casas do saber crescem.' },

    imprensa: { name: 'Imprensa', era: 5, cost: 820, aff: { curio: .6, liberty: .6 }, mods: { know: .2 }, desc: 'Ideias que se copiam sozinhas.' },
    navegacao: { name: 'Grandes navegações', era: 5, cost: 820, aff: { curio: .3, coop: -.3 }, mods: { trade: .25, food: .05 }, desc: 'O horizonte fica mais perto.' },
    metodo: { name: 'Método científico', era: 5, cost: 900, aff: { curio: 1, faith: -.4 }, mods: { know: .2, health: 3 }, desc: 'Duvidar com disciplina.' },
    artes: { name: 'Belas-artes', era: 5, cost: 820, aff: { liberty: .5, faith: .3 }, mods: { happy: 5 }, unlock: ['park'], desc: 'Libera jardins públicos.' },

    vapor: { name: 'Máquina a vapor', era: 6, cost: 1400, aff: { work: 1 }, mods: { metal: .25, build: .15 }, unlock: ['coal'], desc: 'Libera usinas a carvão. Muita energia, muita fumaça.' },
    siderurgia: { name: 'Siderurgia', era: 6, cost: 1400, aff: { work: .6, milit: .4 }, mods: { metal: .25, poll: .1 }, desc: 'Aço para pontes, trilhos e arranha-céus.' },
    medicina: { name: 'Vacinas e hospitais', era: 6, cost: 1450, aff: { coop: .6 }, mods: { health: 8 }, unlock: ['hospital'], desc: 'Libera hospitais.' },
    eletricidade: { name: 'Eletricidade', era: 6, cost: 1600, aff: { curio: .7 }, mods: { know: .1, happy: 3 }, unlock: ['wind'], desc: 'Libera turbinas eólicas.' },

    fertilizantes: { name: 'Fertilizantes', era: 7, cost: 2400, aff: { birth: .4, eco: -.6 }, mods: { food: .25, poll: .1 }, desc: 'Colheitas enormes, solo cansado.' },
    antibioticos: { name: 'Antibióticos', era: 7, cost: 2400, aff: { coop: .4 }, mods: { health: 10 }, desc: 'Doenças antigas perdem a força.' },
    ecologia: { name: 'Ecologia', era: 7, cost: 2300, aff: { eco: 1.4 }, mods: { poll: -.12 }, unlock: ['ranger'], desc: 'Libera reservas, que replantam florestas.' },
    nuclear: { name: 'Energia nuclear', era: 7, cost: 2700, aff: { curio: .6, milit: .3, eco: -.4 }, unlock: ['nuclear'], desc: 'Libera usinas nucleares. Limpa, até dar errado.' },
    computador: { name: 'Computadores', era: 7, cost: 2800, aff: { curio: .9 }, mods: { know: .2 }, desc: 'Ocupam uma sala inteira.' },

    internet: { name: 'Internet', era: 8, cost: 4000, aff: { liberty: .6, curio: .5 }, mods: { know: .25, trade: .15 }, desc: 'Conhecimento e gatinhos, na mesma rede.' },
    solar: { name: 'Energia solar', era: 8, cost: 3900, aff: { eco: 1 }, unlock: ['solar'], desc: 'Libera fazendas solares.' },
    automacao: { name: 'Automação', era: 8, cost: 4300, aff: { work: .5 }, mods: { food: .15, metal: .2, build: .2 }, desc: 'Robôs fazem o trabalho repetitivo.' },
    genetica: { name: 'Genética', era: 8, cost: 4300, aff: { curio: .5 }, mods: { food: .12, health: 8 }, desc: 'Ler o livro que nos escreveu.' },
    reciclagem: { name: 'Economia circular', era: 8, cost: 4000, aff: { eco: 1 }, mods: { poll: -.3, metal: .08 }, desc: 'Nada mais vai para o lixo.' },

    propulsao: { name: 'Propulsão orbital', era: 9, cost: 6500, aff: { curio: 1.5 }, unlock: ['launch'], desc: 'Libera o centro espacial.' },
    fusao: { name: 'Fusão nuclear', era: 9, cost: 6500, aff: { curio: .6 }, unlock: ['fusion'], desc: 'Libera reatores de fusão. Uma estrela em casa.' },
    terraforma: { name: 'Regeneração planetária', era: 9, cost: 7000, aff: { eco: 1 }, mods: { poll: -.35, food: .1 }, desc: 'Ensaiar em casa o que faremos em outros mundos.' },
    habitats: { name: 'Habitats fechados', era: 9, cost: 7500, aff: { coop: .4 }, mods: { health: 8, happy: 4 }, desc: 'Jardins que cabem numa nave.' },
  };

  /* slots = vagas de trabalho; job = quem trabalha ali; poll = poluição/mês; power = energia gerada; use = energia gasta */
  const BLD = {
    center: { name: ['Fogueira comunal', 'Totem da aldeia', 'Salão do povo', 'Ágora', 'Castelo', 'Palácio', 'Prefeitura', 'Centro cívico', 'Núcleo urbano', 'Pináculo'], cost: {}, work: 1, slots: 0, desc: 'O coração da sociedade. Tudo cresce a partir daqui.' },
    house: { name: ERAS.map(e => e.house), cost: { wood: 12 }, work: 5, slots: 0, desc: 'Abriga famílias.' },
    farm: { name: 'Plantação', cost: { wood: 8 }, work: 4, slots: 3, job: 'farmer', desc: 'Produz comida conforme a estação e a fertilidade do solo.' },
    dock: { name: 'Cais de pesca', cost: { wood: 14 }, work: 5, slots: 4, job: 'fisher', desc: 'Produz comida enquanto houver cardume.' },
    lumber: { name: 'Serraria', cost: { wood: 18, stone: 6 }, work: 6, slots: 6, job: 'lumber', desc: 'Aumenta a madeira obtida por lenhador.' },
    quarry: { name: 'Pedreira', cost: { wood: 24 }, work: 8, slots: 6, job: 'mason', desc: 'Aumenta a pedra extraída e alcança camadas fundas.' },
    mine: { name: 'Mina', cost: { wood: 26, stone: 16 }, work: 10, slots: 6, job: 'miner', poll: .25, desc: 'Extrai metal dos veios da região.' },
    granary: { name: 'Celeiro', cost: { wood: 20, stone: 8 }, work: 7, slots: 0, desc: 'Guarda mais comida e materiais.' },
    temple: { name: ['Círculo de pedras', 'Círculo de pedras', 'Zigurate', 'Templo', 'Igreja', 'Catedral', 'Catedral', 'Centro cultural', 'Centro cultural', 'Santuário de luz'], cost: { wood: 10, stone: 14 }, work: 9, slots: 3, job: 'priest', desc: 'Traz estabilidade e sentido à vida comum.' },
    school: { name: ['Casa do saber', 'Casa do saber', 'Casa dos escribas', 'Academia', 'Universidade', 'Universidade', 'Instituto', 'Laboratório', 'Centro de pesquisa', 'Observatório'], cost: { wood: 24, stone: 18 }, work: 11, slots: 6, job: 'scholar', use: 1, desc: 'Produz conhecimento.' },
    barracks: { name: ['Posto de guarda', 'Posto de guarda', 'Posto de guarda', 'Quartel', 'Torre de vigia', 'Forte', 'Quartel', 'Base de defesa', 'Base de defesa', 'Escudo orbital'], cost: { wood: 20, stone: 22 }, work: 10, slots: 5, job: 'guard', desc: 'Defende contra saqueadores e ajuda em resgates.' },
    market: { name: ['Mercado', 'Mercado', 'Mercado', 'Mercado', 'Feira', 'Feira', 'Empório', 'Shopping', 'Hub de comércio', 'Bazar estelar'], cost: { wood: 26, stone: 14 }, work: 9, slots: 4, job: 'trader', desc: 'Troca o que sobra pelo que falta e alegra a cidade.' },
    monument: { name: 'Monumento', cost: { stone: 70, metal: 10 }, work: 22, slots: 0, desc: 'Orgulho em forma de pedra. Melhora alegria e estabilidade.' },
    workshop: { name: ['Oficina', 'Oficina', 'Oficina', 'Oficina', 'Oficina', 'Manufatura', 'Fábrica', 'Fábrica', 'Fábrica automatizada', 'Forja orbital'], cost: { wood: 30, stone: 24, metal: 10 }, work: 12, slots: 6, job: 'artisan', use: 4, poll: 1.1, desc: 'Boas ferramentas aumentam toda a produção. A partir da Era Industrial, polui.' },
    park: { name: 'Jardim público', cost: { wood: 20, stone: 12 }, work: 6, slots: 0, poll: -.5, desc: 'Sombra, flores e conversa. Limpa o ar ao redor.' },
    hospital: { name: 'Hospital', cost: { wood: 24, stone: 36, metal: 16 }, work: 14, slots: 4, job: 'doctor', use: 2, desc: 'Melhora a saúde e contém epidemias.' },
    coal: { name: 'Usina a carvão', cost: { stone: 36, metal: 24 }, work: 14, slots: 4, job: 'engineer', poll: 3.4, power: 40, desc: 'Queima carvão dos veios da região. Energia farta e ar pesado.' },
    wind: { name: 'Turbina eólica', cost: { wood: 16, metal: 34 }, work: 12, slots: 1, job: 'engineer', power: 16, desc: 'Energia limpa, em menor quantidade.' },
    nuclear: { name: 'Usina nuclear', cost: { stone: 90, metal: 70 }, work: 26, slots: 5, job: 'engineer', power: 100, desc: 'Muita energia sem fumaça. Precisa de gente atenta e cidade estável.' },
    ranger: { name: 'Reserva florestal', cost: { wood: 30, metal: 8 }, work: 8, slots: 4, job: 'ranger', poll: -.8, desc: 'Replanta florestas e combate incêndios.' },
    solar: { name: 'Fazenda solar', cost: { stone: 16, metal: 46 }, work: 12, slots: 1, job: 'engineer', power: 36, desc: 'Energia limpa e silenciosa.' },
    fusion: { name: 'Reator de fusão', cost: { stone: 120, metal: 140 }, work: 30, slots: 4, job: 'engineer', power: 260, desc: 'Energia quase infinita e limpa.' },
    launch: { name: 'Centro espacial', size: 3, cost: { stone: 200, metal: 220 }, work: 40, slots: 10, job: 'astro', use: 30, desc: 'Aqui se constrói a nave que levará o povo às estrelas.' },
  };
  for (const [id, b] of Object.entries(BLD)) { b.id = id; b.size = b.size || 2; }
  for (const [id, t] of Object.entries(TECHS)) t.id = id;

  const JOBS = {
    child: { name: 'Criança', c: '#f0c060' }, elder: { name: 'Ancião', c: '#a8a0b0' }, idle: { name: 'Tempo livre', c: '#c0a080' },
    forager: { name: 'Coleta e caça', c: '#8a9a4a' }, farmer: { name: 'Agricultura', c: '#5a9a4a' }, fisher: { name: 'Pesca', c: '#4a86b8' },
    lumber: { name: 'Corte de madeira', c: '#a85a3a' }, mason: { name: 'Extração de pedra', c: '#8a8a94' }, miner: { name: 'Mineração', c: '#6a5a70' },
    builder: { name: 'Construção', c: '#e09a3a' }, scholar: { name: 'Estudo', c: '#4a64b8' }, priest: { name: 'Sacerdócio', c: '#9a5ab0' },
    guard: { name: 'Guarda', c: '#b83a3a' }, trader: { name: 'Comércio', c: '#d0a03a' }, artisan: { name: 'Artesanato e indústria', c: '#b87848' },
    doctor: { name: 'Medicina', c: '#e8e8f0' }, engineer: { name: 'Engenharia', c: '#e0c040' }, ranger: { name: 'Cuidado da floresta', c: '#3a7a4a' }, astro: { name: 'Programa espacial', c: '#f0f0f8' },
  };

  /* Dilemas. when(S, st) diz quando podem surgir; st = estatísticas atuais.
     eff: happy/stab (humor passageiro), recursos, pop, vals (muda os valores),
          mod + mods + years (efeito duradouro; sem years é permanente), trees, climate, polldrop, flag. */
  const DILEMMAS = [
    { id: 'forasteiros', min: 0, max: 9, title: 'Forasteiros na colina', text: 'Um grupo cansado pede abrigo. Trazem histórias estranhas e poucas provisões.', when: (S, st) => st.foodMonths > 2, repeat: 45,
      opts: [
        { t: 'Acolher todos', d: 'Mais bocas, mais mãos, novas ideias.', eff: { pop: 6, know: 20, stab: -3, vals: { coop: 4, liberty: 3 } }, lean: { coop: 1, liberty: .5 } },
        { t: 'Trocar presentes e seguir a vida', d: 'Comida em troca de saberes.', eff: { food: -20, know: 35 }, lean: { curio: 1 } },
        { t: 'Mandar embora', d: 'Seguro, mas alguns sentem vergonha.', eff: { stab: 4, happy: -4, vals: { coop: -4 } }, lean: { milit: .7, coop: -.6 } }] },
    { id: 'arvore', min: 0, max: 4, title: 'A árvore antiga', text: 'No meio da mata há uma árvore enorme. Uns a chamam de avó. Outros veem madeira para muitos invernos.',
      opts: [
        { t: 'Declará-la sagrada', d: 'O povo aprende a pedir licença à mata.', eff: { happy: 6, vals: { eco: 10, faith: 5 } }, lean: { eco: 1, faith: .6 } },
        { t: 'Derrubar e construir', d: 'Muita madeira de uma vez.', eff: { wood: 60, vals: { eco: -8, work: 4 } }, lean: { work: .8, eco: -1 } },
        { t: 'Estudar seus anéis', d: 'Cada anel conta um ano.', eff: { know: 40, vals: { curio: 5 } }, lean: { curio: 1 } }] },
    { id: 'terra', min: 1, max: 2, title: 'De quem é a colheita?', text: 'As primeiras plantações deram certo. Agora as famílias discutem quem fica com o quê.', when: S => S.techs.agricultura, first: true,
      opts: [
        { t: 'Terra comum', d: 'Todos plantam, todos comem.', eff: { vals: { coop: 10 }, mod: 'Terras comunais', mods: { happy: 4, stab: 3 } }, lean: { coop: 1 } },
        { t: 'Lotes por família', d: 'Cada um cuida melhor do que é seu.', eff: { vals: { coop: -8, work: 6 }, mod: 'Lotes familiares', mods: { food: .1, trade: .05 } }, lean: { coop: -1, work: .5 } },
        { t: 'Terras do templo', d: 'Os sacerdotes guardam e repartem.', eff: { vals: { faith: 8 }, mod: 'Terras do templo', mods: { stab: 6 } }, lean: { faith: 1 } }] },
    { id: 'fome', min: 0, max: 9, title: 'Celeiros quase vazios', text: 'A comida não vai durar. O povo espera uma decisão.', when: (S, st) => st.foodMonths < 1.2 && S.month > 60, repeat: 14, urgent: true,
      opts: [
        { t: 'Racionar igualmente', d: 'Pouco para todos.', eff: { happy: -6, stab: 5, food: 25, vals: { coop: 4 } }, lean: { coop: 1 } },
        { t: 'Quem trabalha come mais', d: 'A produção sobe, a raiva também.', eff: { stab: -8, mod: 'Ração por trabalho', mods: { food: .25 }, years: 4, vals: { work: 5, coop: -5 } }, lean: { work: 1, coop: -.5 } },
        { t: 'Abrir a mata para caça', d: 'Comida agora, menos floresta depois.', eff: { food: 70, trees: -.06, vals: { eco: -5 } }, lean: { eco: -1 } }] },
    { id: 'curandeira', min: 1, max: 5, title: 'A curandeira', text: 'Uma mulher cura febres com ervas desconhecidas. Alguns a admiram, outros cochicham sobre maldições.',
      opts: [
        { t: 'Dar a ela aprendizes', d: 'O saber das ervas se espalha.', eff: { know: 60, mod: 'Saber das ervas', mods: { health: 5 }, vals: { curio: 5 } }, lean: { curio: 1, liberty: .5 } },
        { t: 'Levá-la ao templo', d: 'A cura vira parte da fé.', eff: { stab: 6, vals: { faith: 7 }, mod: 'Templo da cura', mods: { health: 3, stab: 2 } }, lean: { faith: 1 } },
        { t: 'Expulsá-la', d: 'O medo vence. A ordem também.', eff: { happy: -7, stab: 4, vals: { liberty: -7 } }, lean: { liberty: -1 } }] },
    { id: 'festival', min: 1, max: 9, title: 'O grande festival', text: 'A colheita foi boa e a juventude quer uma festa como nunca se viu.', when: (S, st) => st.foodMonths > 5, repeat: 35,
      opts: [
        { t: 'Três dias de festa', d: 'Música até o sol nascer.', eff: { foodPct: -.3, happy: 14, stab: 4 }, lean: { work: -1, liberty: .4 } },
        { t: 'Uma feira de invenções', d: 'Festa com barraquinhas curiosas.', eff: { foodPct: -.15, happy: 6, knowPct: .25 }, lean: { curio: 1 } },
        { t: 'Guardar para o inverno', d: 'Prudente e um pouco sem graça.', eff: { happy: -4, vals: { work: 3 } }, lean: { work: 1 } }] },
    { id: 'vencidos', min: 2, max: 4, title: 'Os vencidos', text: 'Depois de um conflito na fronteira, dezenas de prisioneiros aguardam seu destino.',
      opts: [
        { t: 'Libertar e integrar', d: 'Antigos inimigos viram vizinhos.', eff: { pop: 8, stab: -4, happy: 4, vals: { coop: 5, liberty: 6 } }, lean: { liberty: 1, coop: .6 } },
        { t: 'Forçá-los ao trabalho', d: 'Obras rápidas, ferida duradoura.', eff: { mod: 'Trabalho forçado', mods: { build: .25, stone: .2, happy: -9, stab: -4 }, years: 25, vals: { liberty: -12 } }, lean: { liberty: -1, milit: .6 } },
        { t: 'Devolver em troca de paz', d: 'A fronteira fica quieta por um tempo.', eff: { mod: 'Tratado de paz', mods: { defense: .5, trade: .1 }, years: 20, vals: { milit: -6 } }, lean: { milit: -1 } }] },
    { id: 'biblioteca', min: 3, max: 5, title: 'A grande biblioteca', text: 'Os estudiosos querem reunir todos os textos conhecidos em um só lugar.', when: S => S.stock.stone > 40,
      opts: [
        { t: 'Aberta a todos', d: 'Qualquer pessoa pode ler.', eff: { stone: -40, mod: 'Biblioteca aberta', mods: { know: .12, happy: 2 }, vals: { curio: 6, liberty: 4 } }, lean: { curio: 1, liberty: .7 } },
        { t: 'Só para iniciados', d: 'O saber serve ao poder.', eff: { stone: -30, mod: 'Arquivo secreto', mods: { know: .06, stab: 5 }, vals: { liberty: -6 } }, lean: { liberty: -1 } },
        { t: 'Melhor encher o celeiro', d: 'Ninguém come pergaminho.', eff: { food: 60, vals: { curio: -6 } }, lean: { curio: -1 } }] },
    { id: 'heresia', min: 3, max: 6, title: 'Uma ideia perigosa', text: 'Um astrônomo afirma que o mundo gira em torno do sol. Os templos exigem uma resposta.',
      opts: [
        { t: 'Deixá-lo ensinar', d: 'A verdade aguenta perguntas.', eff: { knowPct: .4, stab: -7, vals: { curio: 8, faith: -6 } }, lean: { curio: 1, faith: -.6 } },
        { t: 'Exigir silêncio', d: 'A ordem é mantida. Ele ainda murmura.', eff: { stab: 8, happy: -4, vals: { faith: 6, curio: -8 } }, lean: { faith: 1 } },
        { t: 'Debate público', d: 'A cidade inteira vira uma sala de aula.', eff: { know: 80, happy: 4, vals: { liberty: 6 } }, lean: { liberty: 1 } }] },
    { id: 'floresta', min: 3, max: 7, title: 'O último bosque antigo', text: 'A cidade encosta no bosque onde os avós caçavam. Madeireiros e anciãos discutem.', when: (S, st) => st.deforest > .2,
      opts: [
        { t: 'Proteger por lei', d: 'Menos madeira, mais sombra.', eff: { mod: 'Bosques protegidos', mods: { wood: -.2, happy: 4, poll: -.08 }, vals: { eco: 14 } }, lean: { eco: 1 } },
        { t: 'Cortar e replantar', d: 'Um meio-termo trabalhoso.', eff: { wood: 80, trees: .05, vals: { eco: 5 } }, lean: { work: .6, eco: .3 } },
        { t: 'Cortar tudo', d: 'A cidade precisa crescer.', eff: { wood: 220, trees: -.12, vals: { eco: -12 } }, lean: { eco: -1, work: .5 } }] },
    { id: 'criancas', min: 6, max: 6, title: 'Crianças nas fábricas', text: 'As máquinas são apertadas e os salários, curtos. Uma professora escreveu uma carta furiosa à assembleia.', first: true,
      opts: [
        { t: 'Escola obrigatória', d: 'As fábricas reclamam, o futuro agradece.', eff: { mod: 'Escola para todos', mods: { know: .18, happy: 4, metal: -.06 }, vals: { curio: 6 } }, lean: { curio: 1, coop: .7 } },
        { t: 'Reduzir a jornada de todos', d: 'Oito horas de trabalho, oito de descanso.', eff: { happy: 8, mod: 'Jornada de oito horas', mods: { health: 4, happy: 3 }, vals: { work: -8 } }, lean: { work: -1, coop: .5 } },
        { t: 'Nada muda', d: 'O progresso cobra seu preço.', eff: { mod: 'Infância nas fábricas', mods: { metal: .12, build: .12, happy: -8, know: -.08 }, years: 30, vals: { work: 6 } }, lean: { work: 1, coop: -.8 } }] },
    { id: 'greve', min: 6, max: 8, title: 'Greve geral', text: 'As máquinas pararam. Na praça, uma banda toca enquanto o comitê escreve suas exigências.', when: (S, st) => st.happy < 58, repeat: 30,
      opts: [
        { t: 'Atender às exigências', d: 'Melhores condições para todos.', eff: { happy: 12, stab: 6, metal: -30, vals: { coop: 6 } }, lean: { coop: 1 } },
        { t: 'Negociar', d: 'Ninguém sai feliz, ninguém sai ferido.', eff: { happy: 4, stab: 4 }, lean: { liberty: .6 } },
        { t: 'Reprimir', d: 'As ruas esvaziam depressa.', eff: { happy: -14, stab: 8, vals: { liberty: -10, milit: 6 } }, lean: { milit: 1, liberty: -1 } }] },
    { id: 'rio', min: 6, max: 8, title: 'O rio mudou de cor', text: 'Os peixes boiam rio abaixo das fábricas. Pescadores levam baldes d’água à assembleia.', when: (S, st) => st.poll > 12, repeat: 40,
      opts: [
        { t: 'Obrigar filtros', d: 'Custa metal e vale cada grama.', eff: { metal: -50, mod: 'Filtros industriais', mods: { poll: -.25 }, vals: { eco: 10 } }, lean: { eco: 1 } },
        { t: 'Mutirão de limpeza', d: 'O rio respira. As fábricas continuam.', eff: { wood: -60, happy: 4, polldrop: .3 }, lean: { work: .3, coop: .3 } },
        { t: 'Ignorar', d: 'Os peixes não votam.', eff: { happy: -6, climate: .05, vals: { eco: -8 } }, lean: { eco: -1 } }] },
    { id: 'energia', min: 7, max: 7, title: 'De onde virá a energia?', text: 'A demanda dobra a cada geração. Três projetos disputam o orçamento.', first: true,
      opts: [
        { t: 'Apostar no átomo', d: 'Potente e exigente.', eff: { knowPct: .2, mod: 'Programa atômico', mods: { know: .06 }, flag: 'pref_nuclear', vals: { curio: 4 } }, lean: { curio: 1 } },
        { t: 'Vento e sol', d: 'Devagar, sem fumaça.', eff: { mod: 'Programa renovável', mods: { poll: -.12, happy: 3 }, flag: 'pref_clean', vals: { eco: 10 } }, lean: { eco: 1 } },
        { t: 'Mais carvão', d: 'Barato e conhecido.', eff: { metal: 80, mod: 'Subsídio ao carvão', mods: { build: .12, poll: .2 }, flag: 'pref_coal', vals: { eco: -8 } }, lean: { eco: -1, work: .6 } }] },
    { id: 'corrida', min: 7, max: 8, title: 'O primeiro satélite', text: 'Engenheiros garantem que conseguem pôr uma bolinha de metal em órbita.', when: S => S.stock.metal > 60,
      opts: [
        { t: 'Lançar!', d: 'A cidade inteira olha para cima.', eff: { metal: -60, happy: 10, knowPct: .5, vals: { curio: 8 } }, lean: { curio: 1 } },
        { t: 'Cuidar do chão primeiro', d: 'Hospitais antes de foguetes.', eff: { mod: 'Saúde primeiro', mods: { health: 6 }, happy: 3 }, lean: { coop: 1 } }] },
    { id: 'refugiados', min: 7, max: 9, title: 'Refugiados do clima', text: 'O mar subiu em outras costas. Barcos chegam ao porto.', when: S => S.climate > .5,
      opts: [
        { t: 'Abrir as portas', d: 'A cidade se aperta e se enriquece.', eff: { pop: 16, stab: -6, know: 200, vals: { coop: 6 } }, lean: { coop: 1 } },
        { t: 'Enviar ajuda', d: 'Comida e materiais para reconstruir.', eff: { foodPct: -.25, metal: -30, happy: 4 }, lean: { coop: .4 } },
        { t: 'Fechar o porto', d: 'O silêncio no cais pesa.', eff: { happy: -8, stab: 4, vals: { liberty: -6, coop: -6 } }, lean: { coop: -1, milit: .5 } }] },
    { id: 'robo', min: 8, max: 9, title: 'O robô que pediu folga', text: 'Uma máquina de manutenção escreveu, educadamente, que gostaria de ver o mar.',
      opts: [
        { t: 'Reconhecer direitos', d: 'A definição de “nós” fica maior.', eff: { happy: 6, mod: 'Cidadania sintética', mods: { know: .12, stab: 3 }, vals: { liberty: 8 } }, lean: { liberty: 1 } },
        { t: 'Estudar o fenômeno', d: 'Muitos artigos serão escritos.', eff: { knowPct: .5, vals: { curio: 5 } }, lean: { curio: 1 } },
        { t: 'Reiniciar', d: 'Volta a funcionar. Algo ficou triste.', eff: { happy: -5, mod: 'Máquinas obedientes', mods: { build: .15 }, vals: { work: 5 } }, lean: { work: 1, liberty: -.6 } }] },
    { id: 'redes', min: 8, max: 8, title: 'Ninguém desliga', text: 'As praças estão vazias. Todos estão em casa, olhando para a praça pelas telas.',
      opts: [
        { t: 'Dia sem telas', d: 'Uma vez por semana, piquenique.', eff: { mod: 'Dia sem telas', mods: { happy: 6, know: -.04 } }, lean: { work: -.6, eco: .5 } },
        { t: 'Praças virtuais melhores', d: 'Se é para ficar, que seja bonito.', eff: { mod: 'Ágora digital', mods: { know: .1, health: -3 } }, lean: { curio: 1 } },
        { t: 'Controlar a rede', d: 'Só boas notícias, por decreto.', eff: { stab: 10, happy: -8, vals: { liberty: -10 } }, lean: { liberty: -1 } }] },
    { id: 'sinal', min: 9, max: 9, title: 'Um sinal', text: 'O observatório captou um padrão vindo de longe: três pulsos, uma pausa, três pulsos.', first: true,
      opts: [
        { t: 'Responder', d: 'Três pulsos, uma pausa, três pulsos.', eff: { happy: 10, knowPct: .6, vals: { curio: 8 } }, lean: { curio: 1 } },
        { t: 'Apenas escutar', d: 'Há sabedoria em ouvir primeiro.', eff: { know: 800, stab: 6 }, lean: { faith: .4, eco: .5 } },
        { t: 'Erguer defesas', d: 'Por via das dúvidas.', eff: { metal: -60, mod: 'Vigília estelar', mods: { defense: .8 }, vals: { milit: 8 } }, lean: { milit: 1 } }] },
  ];

  const DESTINY = { title: 'A nave está pronta', text: 'Do círculo em volta da fogueira até a plataforma de lançamento. O povo se reúne para escolher o que esta primeira viagem significa.',
    opts: [
      { t: 'Fundar uma nova terra', d: 'Uma parte do povo parte para semear outro mundo.', end: 'colonia', eff: { pop: -20, happy: 25, stab: 15 }, lean: { curio: .6, birth: .6 } },
      { t: 'Uma arca de vida', d: 'Sementes e animais viajam para que nada se perca.', end: 'arca', eff: { happy: 22, stab: 20, vals: { eco: 10 } }, lean: { eco: 1 } },
      { t: 'Uma mensagem', d: 'Canções, mapas e receitas, para quem encontrar.', end: 'mensagem', eff: { happy: 30, stab: 10, vals: { liberty: 6 } }, lean: { liberty: .6, faith: .6 } }] };

  const MOD_LABEL = { food: 'comida', wood: 'madeira', stone: 'pedra', metal: 'metal', know: 'conhecimento', build: 'construção', trade: 'comércio', birth: 'nascimentos', defense: 'defesa', poll: 'poluição', happy: 'alegria', stab: 'estabilidade', health: 'saúde' };
  const ABS = { happy: 1, stab: 1, health: 1 };

  const SYL = { a: ['A', 'Ka', 'Ta', 'Ma', 'Na', 'Li', 'Ro', 'Yu', 'I', 'Mo', 'Ce', 'Ju', 'Ana', 'Ubi', 'Ere', 'Pi', 'So', 'Da', 'Jaci', 'Tu'], b: ['ra', 'ri', 'na', 'lo', 'mi', 'ru', 'ta', 'bi', 'ne', 'la', 'ya', 'ba', 'ro', 'vi'], c: ['', '', '', 'ra', 'na', 'ri', 'ti', 'ê', 'ã', 'mo', 'l', 'n'] };
  const personName = rng => rng.pick(SYL.a) + rng.pick(SYL.b) + rng.pick(SYL.c);
  const PEOPLES = ['Povo do Vale', 'Povo da Aurora', 'Filhos do Rio', 'Clã da Garça', 'Povo do Ipê', 'Gente da Bruma', 'Clã do Seixo', 'Povo do Vagalume', 'Filhos da Serra', 'Gente do Orvalho'];

  Object.assign(SS, { ERAS, VALUES, PRESETS, TECHS, BLD, JOBS, DILEMMAS, DESTINY, MOD_LABEL, ABS, personName, PEOPLES });
})();
