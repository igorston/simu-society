/* Regras de causa e consequência: pré-requisitos, custo em recursos de cada avanço e o que muda o caráter de um povo. */
var SS = globalThis.SS || (globalThis.SS = {});
(() => {
  const { TECHS, GOVS, BLD, VALUES, ILLS, ERAS } = SS;

  /* ---------- descobertas ----------
     req: o que precisa ser descoberto antes; b: construção que precisa existir; water: só com água por perto;
     mat: do que é feita (proporção de madeira, pedra e metal) */
  TECHS.canoa = { id: 'canoa', name: 'Canoas', era: 0, cost: 30, desc: 'Um tronco escavado. Com barcos, a água funda deixa de ser o fim do mundo.' };
  TECHS.vela = { id: 'vela', name: 'Barcos à vela', era: 3, cost: 280, aff: { curio: .4 }, mods: { trade: .08 }, desc: 'O vento rema por nós. Os barcos vão muito mais longe.' };
  const T = {
    fogo: { mat: { wood: 1 } }, ferramentas: { mat: { stone: 1 } }, pesca: { mat: { wood: 1 }, water: 1 }, canoa: { req: ['ferramentas'], mat: { wood: 1.6 }, water: 1 }, ritual: { req: ['fogo'], mat: { stone: .7, wood: .3 } },
    agricultura: { req: ['ferramentas'], mat: { wood: .7, stone: .3 } }, ceramica: { req: ['fogo'], mat: { wood: .7, stone: .3 } }, machado: { req: ['ferramentas'], mat: { stone: .6, wood: .4 } }, domesticacao: { req: ['fogo'], mat: { wood: 1 } },
    metalurgia: { req: ['ceramica'], mat: { wood: .5, stone: .5 } }, escrita: { req: ['ceramica'], mat: { stone: 1 } }, roda: { req: ['machado'], mat: { wood: 1 } }, muralhas: { req: ['machado'], mat: { stone: .7, wood: .3 } },
    ferro: { req: ['metalurgia'], mat: { metal: .5, wood: .5 } }, filosofia: { req: ['escrita'], mat: { stone: .5, wood: .2 } }, moeda: { req: ['metalurgia'], mat: { metal: .7 } }, aqueduto: { req: ['roda'], mat: { stone: 1.3 } }, monumental: { req: ['roda'], mat: { stone: 1.4 } }, vela: { req: ['canoa'], mat: { wood: 1.4 }, water: 1 },
    rotacao: { req: ['agricultura'], mat: { wood: .7 } }, moinho: { req: ['roda'], mat: { wood: .7, stone: .5 } }, guildas: { req: ['moeda'], mat: { wood: .5, metal: .3 } }, universidade: { req: ['filosofia'], b: 'school', mat: { stone: .8, wood: .3 } },
    imprensa: { req: ['escrita', 'moinho'], mat: { wood: .6, metal: .5 } }, navegacao: { req: ['vela'], mat: { wood: 1.4, metal: .2 }, water: 1 }, metodo: { req: ['filosofia'], b: 'school', mat: { wood: .4, metal: .4 } }, artes: { req: ['filosofia'], mat: { stone: .8 } },
    vapor: { req: ['ferro', 'moinho'], b: 'workshop', mat: { metal: 1, stone: .3 } }, siderurgia: { req: ['ferro'], mat: { metal: 1, stone: .4 } }, medicina: { req: ['metodo'], mat: { stone: .5, metal: .4 } }, eletricidade: { req: ['metodo'], mat: { metal: 1 } },
    fertilizantes: { req: ['rotacao', 'metodo'], mat: { stone: .5, metal: .4 } }, antibioticos: { req: ['medicina'], mat: { metal: .6 } }, ecologia: { req: ['metodo'], mat: { wood: .6 } }, nuclear: { req: ['eletricidade'], mat: { metal: 1, stone: .6 } }, computador: { req: ['eletricidade'], mat: { metal: 1 } },
    internet: { req: ['computador'], mat: { metal: 1 } }, solar: { req: ['eletricidade'], mat: { metal: .8, stone: .3 } }, automacao: { req: ['computador'], mat: { metal: 1.1 } }, genetica: { req: ['antibioticos'], mat: { metal: .7 } }, reciclagem: { req: ['ecologia'], mat: { wood: .4, metal: .3 } },
    propulsao: { req: ['siderurgia', 'computador'], mat: { metal: 1.4 } }, fusao: { req: ['nuclear'], mat: { metal: 1.2, stone: .5 } }, terraforma: { req: ['ecologia'], mat: { wood: .6, stone: .4 } }, habitats: { req: ['antibioticos', 'computador'], mat: { metal: .8, stone: .4 } },
  };
  for (const k in T) Object.assign(TECHS[k], T[k]);
  /* ---------- marcos próprios de cada caminho ----------
     Cada sociedade alternativa evolui com as próprias descobertas: uma por era, obrigatória para seguir em frente. */
  const MARCOS = {
    arcano: { 4: ['Cristais cantantes', 'Pedras que guardam calor e memória.', { know: .06 }], 5: ['Grimórios vivos', 'Livros que corrigem o leitor.', { know: .1 }], 6: ['Golens de barro', 'Trabalham sem cansar e sem reclamar.', { build: .18, stone: .1 }], 7: ['Portais estáveis', 'O mercado do outro lado do mundo fica na esquina.', { trade: .25 }], 8: ['Trama viva', 'A magia aprende com quem a usa.', { know: .15, health: 6 }], 9: ['Navegação astral', 'Viaja primeiro o espírito, depois a nave.', { know: .12, stab: 6 }] },
    relogio: { 5: ['Escapamento perfeito', 'Uma mola que não atrasa.', { build: .1 }], 6: ['Autômatos', 'Figuras de madeira que tecem e moem.', { food: .08, build: .12 }], 7: ['O Grande Mecanismo', 'Um eixo só move a cidade inteira.', { metal: .15, build: .12 }], 8: ['Máquina de diferenças', 'Calcula marés, colheitas e impostos.', { know: .18 }], 9: ['Planetário navegável', 'Um modelo do céu tão exato que dá para partir dele.', { know: .12 }] },
    vapor: { 6: ['Caldeira de alta pressão', 'O dobro da força na metade do tamanho.', { metal: .12, build: .08 }], 7: ['Dirigíveis', 'O céu vira estrada.', { trade: .25, defense: .15 }], 8: ['Motor analítico', 'Pensa a vapor e apita quando termina.', { know: .2 }], 9: ['Navegação no éter', 'Cascos de latão para o espaço.', { build: .12, happy: 6 }] },
    diesel: { 7: ['Motores em série', 'Uma linha de montagem que não para.', { metal: .15, build: .1 }], 8: ['Megatorres', 'Bairros empilhados até as nuvens.', { build: .15, birth: .1 }], 9: ['Couraça orbital', 'Aço bastante para cruzar o vazio.', { metal: .2, defense: .3 }] },
    atomo: { 7: ['Reator de bairro', 'Cabe no porão e zumbe baixinho.', { build: .1, know: .05 }], 8: ['Cidade do amanhã', 'Esteiras nas calçadas e otimismo nos muros.', { happy: 8, trade: .1 }], 9: ['Foguetes de prata', 'Pousam de pé, como nas revistas.', { build: .18 }] },
    cyber: { 8: ['Implantes neurais', 'O mapa aparece dentro dos olhos.', { know: .18, work: 0 }], 9: ['Mentes copiadas', 'A tripulação ideal não respira.', { know: .18, build: .1 }] },
    solar: { 8: ['Bairros-jardim', 'Cada telhado dá sombra, energia e tomate.', { food: .1, happy: 6 }], 9: ['Sementes estelares', 'Florestas dobradas do tamanho de um punho.', { health: 8, happy: 5 }] },
    bio: { 8: ['Casas cultivadas', 'Plante, regue e more.', { build: .15, food: .08 }], 9: ['Naves vivas', 'Elas também querem conhecer o céu.', { build: .15, health: 6 }] },
    apoc: { 6: ['Oficinas de sucata', 'Nada se perde, nem parafuso.', { metal: .15 }], 7: ['Rádio entre ruínas', 'Alguém respondeu.', { trade: .12, stab: 5 }], 8: ['Arquivo dos antigos', 'O que eles sabiam antes de cair.', { know: .2 }], 9: ['O último foguete', 'Estava no fundo de um silo, quase pronto.', { build: .2 }] },
    relovapor: { 6: ['Autômato a vapor', 'Força de caldeira, gesto de relojoeiro.', { build: .12 }], 7: ['Cidade mecânica', 'As ruas giram conforme a hora.', { trade: .15, happy: 4 }], 8: ['Cérebro de latão', 'Mil engrenagens por ideia.', { know: .2 }], 9: ['Órbita de corda', 'Dê corda e parta.', { build: .18 }] },
    gaslamp: { 6: ['Lampiões encantados', 'Iluminam também o que se esconde.', { stab: 5 }], 7: ['Contrato com espíritos', 'Leia tudo antes de assinar.', { metal: .15, build: .1 }], 8: ['Éter pensante', 'O ar da cidade tem opinião.', { know: .2 }], 9: ['Travessia astral', 'Caldeiras acesas com luz de estrela.', { build: .16 }] },
    vapodiesel: { 7: ['Frota aérea', 'Encouraçados que flutuam.', { defense: .25, trade: .12 }], 8: ['Cidade voante', 'O porto agora é o céu inteiro.', { trade: .2, happy: 5 }], 9: ['Couraçado do éter', 'A frota não cabe mais neste céu.', { build: .2 }] },
    cassete: { 8: ['Fita de memória', 'Rebobine antes de devolver.', { know: .16 }], 9: ['Colônia alugada', 'O contrato dura cem anos.', { trade: .2, build: .1 }] }, nano: { 8: ['Sangue programável', 'Febre agora é erro de versão.', { health: 12 }], 9: ['Espécie nova', 'Pronta para qualquer mundo.', { health: 8, know: .12 }] },
    jardim: { 8: ['Cidade que respira', 'De manhã ela boceja.', { health: 8, food: .08 }], 9: ['Floresta estelar', 'Uma mata que sabe voar.', { happy: 6, build: .12 }] }, lunar: { 8: ['Luz de cogumelo', 'A noite ficou boa para plantar.', { food: .1, happy: 5 }], 9: ['Jardins da lua', 'Plantados em silêncio, colhidos em canto.', { happy: 6, know: .1 }] },
    tecnomagia: { 8: ['Feitiço compilado', 'Roda em qualquer caldeirão.', { know: .18 }], 9: ['Portal de silício', 'A porta abre com senha e sangue.', { know: .12, build: .12 }] }, recomeco: { 8: ['Ruínas floridas', 'A raiz entra onde o muro caiu.', { food: .12, happy: 6 }], 9: ['Segunda chance', 'Desta vez, com cuidado.', { stab: 8, build: .12 }] },
  };
  const BASE = { 4: 480, 5: 820, 6: 1400, 7: 2400, 8: 4000, 9: 6200 };
  for (const p in MARCOS) for (const e in MARCOS[p]) { const [name, desc, mods] = MARCOS[p][e], m = { ...mods }; delete m.work; TECHS[p + '_' + e] = { id: p + '_' + e, path: p, name, era: +e, cost: BASE[e], desc, mods: m, aff: { curio: .5 }, mat: ['solar', 'bio', 'jardim', 'lunar', 'recomeco'].includes(p) ? { wood: .7, stone: .4 } : ['arcano', 'gaslamp', 'tecnomagia'].includes(p) ? { stone: .9, metal: .3 } : { metal: .9, wood: .3 } }; }
  /* ---------- escala da população ----------
     A simulação trabalha com algumas centenas de famílias por povo. Cada uma representa cada vez mais gente conforme a sociedade se adensa,
     como nos jogos de cidade: a conta é estatística, e os bonecos na tela são só uma amostra. */
  const MULT = [1, 4, 18, 70, 140, 320, 1800, 9000, 22000, 40000];
  const fmtPop = n => { n = Math.round(n); if (n < 1000) return String(n); if (n < 1e5) { const k = n < 1e4 ? 10 : 100; return (Math.round(n / k) * k).toLocaleString('pt-BR'); } if (n < 1e6) return Math.round(n / 1e3) + ' mil'; return (n / 1e6).toFixed(n < 1e7 ? 1 : 0).replace('.', ',') + (n < 1.95e6 ? ' milhão' : ' milhões'); };

  /* ---------- ideias de governo ----------
     Ninguém adota o que não conhece. Uma forma de governo chega pelo estudo, por um povo conhecido que viva assim ou por alguém que a defenda. */
  const IDEAS = {
    ritual: ['rei_sacerdote', 'teocracia'], agricultura: ['hereditaria', 'confederacao'], muralhas: ['rei_guerreiro', 'imperio', 'feudalismo', 'estratocracia'], escrita: ['kritarquia', 'burocracia', 'republica', 'eletiva', 'diarquia', 'aristocracia'], filosofia: ['democracia_direta', 'demarquia', 'noocracia', 'timocracia', 'tirania', 'oligarquia'], moeda: ['plutocracia', 'mercante', 'cidade_estado'], monumental: ['absoluta', 'califado'], guildas: ['comuna'], universidade: ['meritocracia', 'esclarecido'],
    imprensa: ['constitucional', 'liberal', 'presidencial', 'parlamentar', 'rep_federal'], artes: ['anarquia', 'minarquia'], vapor: ['socialismo', 'sindicalismo', 'comunismo', 'conselhos'], medicina: ['socialdemocracia'], eletricidade: ['unipartidario', 'ditadura', 'autocracia', 'fascismo'], ecologia: ['ecodemocracia', 'municipalismo'], computador: ['tecnocracia', 'algocracia', 'ia', 'totalitario', 'policial', 'semipresidencial'], internet: ['liquida', 'tecnofeudal', 'corporatocracia', 'anarcocap'], propulsao: ['federacao', 'imperio_estelar'], habitats: ['nomades', 'mente'],
  }, IDEA_FROM = {}; for (const t in IDEAS) for (const g of IDEAS[t]) IDEA_FROM[g] = t;
  const TECH_UNITS = [7, 18, 30, 42, 54, 68, 84, 100, 118, 140]; // materiais gastos numa descoberta de cada era
  // Reformar a cidade para entrar na era seguinte também custa
  const ERA_COST = [{ wood: 18, stone: 6 }, { wood: 34, stone: 16 }, { wood: 44, stone: 40 }, { wood: 50, stone: 64, metal: 10 }, { wood: 70, stone: 70, metal: 24 }, { wood: 80, stone: 90, metal: 40 }, { wood: 60, stone: 110, metal: 80 }, { wood: 50, stone: 130, metal: 120 }, { wood: 40, stone: 140, metal: 170 }];

  /* ---------- barcos ---------- */
  const BOATS = [
    { tech: 'canoa', name: 'Canoa', cost: { wood: 10 }, range: 7, life: 14 }, { tech: 'vela', name: 'Barco à vela', cost: { wood: 34 }, range: 22, life: 22 },
    { tech: 'navegacao', name: 'Navio', cost: { wood: 80, metal: 12 }, range: 60, life: 30 }, { tech: 'siderurgia', name: 'Navio de aço', cost: { wood: 10, metal: 70 }, range: 400, life: 40 },
  ];
  const PROAD = { relogio: 4, vapor: 4, diesel: 2, atomo: 5, cyber: 6, solar: 7, bio: 8, arcano: 9, apoc: 10 }; // piso de cada sociedade alternativa
  const ROAD_COST = [{ wood: .25 }, { stone: .4 }, { stone: .7 }, { stone: .5, metal: .4 }], BRIDGE_COST = { wood: 3 };

  /* ---------- governos ----------
     v/x = valor mínimo/máximo; ill = mazela mínima; t = descoberta; b = construção; after = já ter vivido um governo desta categoria; stabMax/stab = estabilidade */
  const G = {
    xama: { v: { faith: 45 } }, guerreiro: { v: { milit: 35 } }, anciaos: { v: { coop: 40 } }, iguais: { v: { coop: 45, liberty: 45 } }, matriarcado: { v: { coop: 45 }, x: { milit: 65 } }, patriarcado: { x: { liberty: 60 } }, cacicado: { x: { liberty: 70 } },
    rei_sacerdote: { v: { faith: 50 }, b: 'temple' }, rei_guerreiro: { v: { milit: 45 } }, hereditaria: { x: { liberty: 62 }, after: ['Tribal', 'Monarquia'] }, eletiva: { after: ['Tribal', 'Monarquia'] }, diarquia: { v: { coop: 45 } }, imperio: { v: { milit: 50 }, x: { liberty: 55 }, b: 'barracks' },
    feudalismo: { x: { liberty: 58 }, b: 'barracks' }, xogunato: { v: { milit: 60 }, b: 'barracks' }, absoluta: { x: { liberty: 50 }, after: ['Monarquia'] }, esclarecido: { v: { curio: 55 }, after: ['Monarquia'], t: 'filosofia' }, constitucional: { v: { liberty: 40 }, after: ['Monarquia'], t: 'escrita' },
    aristocracia: { x: { coop: 62 } }, oligarquia: { x: { coop: 50 } }, plutocracia: { x: { coop: 42 }, t: 'moeda', b: 'market' }, timocracia: { v: { milit: 40, work: 45 } }, mercante: { v: { liberty: 45 }, t: 'moeda', b: 'market' }, burocracia: { t: 'escrita', b: 'school' }, cleptocracia: { ill: { corrup: 42 } },
    teocracia: { v: { faith: 58 }, b: 'temple' }, califado: { v: { faith: 55 }, b: 'temple' }, rep_religiosa: { v: { faith: 58 }, b: 'temple', after: ['Teocracia', 'República'] },
    confederacao: { v: { coop: 48 } }, cidade_estado: { v: { work: 40 } }, democracia_direta: { v: { liberty: 52 }, t: 'filosofia' }, republica: { v: { liberty: 42 }, t: 'escrita' }, comuna: { v: { liberty: 48, coop: 42 } }, demarquia: { v: { liberty: 48, coop: 48 }, t: 'filosofia' }, oclocracia: { stabMax: 48 },
    liberal: { v: { liberty: 55 }, t: 'imprensa' }, presidencial: { v: { liberty: 42 }, t: 'imprensa' }, parlamentar: { v: { liberty: 48 }, t: 'imprensa' }, semipresidencial: { v: { liberty: 44 }, after: ['República', 'Democracia'] }, rep_federal: { v: { liberty: 45, coop: 40 }, t: 'imprensa' }, socialdemocracia: { v: { coop: 55, liberty: 48 }, b: 'workshop' }, liquida: { v: { liberty: 60, curio: 50 }, t: 'internet' },
    tirania: { x: { liberty: 48 } }, estratocracia: { v: { milit: 60 }, b: 'barracks' }, ditadura: { v: { milit: 45 }, x: { liberty: 45 }, b: 'barracks' }, autocracia: { x: { liberty: 45 } }, fascismo: { v: { milit: 55 }, x: { liberty: 40 }, ill: { intol: 42 } }, totalitario: { x: { liberty: 35 }, after: ['Autoritário'] }, policial: { x: { liberty: 48 }, ill: { crime: 30 }, b: 'barracks' }, unipartidario: { x: { liberty: 50 } }, segregacao: { ill: { intol: 45 }, x: { coop: 50 } }, fantoche: { stabMax: 50 },
    socialismo: { v: { coop: 55 }, b: 'workshop' }, comunismo: { v: { coop: 58 }, x: { liberty: 52 }, b: 'workshop' }, conselhos: { v: { coop: 58, liberty: 48 }, b: 'workshop' }, sindicalismo: { v: { coop: 50, work: 50 }, b: 'workshop' },
    anarquia: { v: { liberty: 62, coop: 55 } }, municipalismo: { v: { liberty: 55, coop: 52, eco: 45 } }, minarquia: { v: { liberty: 58 }, x: { coop: 48 }, b: 'market' }, anarcocap: { v: { liberty: 62 }, x: { coop: 35 }, b: 'market' },
    kritarquia: { v: { coop: 42 } }, meritocracia: { v: { work: 48, curio: 48 }, t: 'escrita', b: 'school' }, noocracia: { v: { curio: 58 }, t: 'filosofia', b: 'school' }, tecnocracia: { v: { curio: 58 }, t: 'computador', b: 'school' }, ecodemocracia: { v: { eco: 58, liberty: 42 }, t: 'ecologia' }, provisorio: { stabMax: 60 },
    corporatocracia: { x: { coop: 42 }, b: 'market' }, tecnofeudal: { x: { coop: 42 }, t: 'internet' }, algocracia: { x: { liberty: 52 }, t: 'computador' }, ia: { v: { curio: 52 }, t: 'computador' }, federacao: { v: { liberty: 48, coop: 48 } }, mente: { v: { coop: 68 }, x: { liberty: 50 } }, imperio_estelar: { v: { milit: 55 } }, nomades: { v: { liberty: 60 } },
  };
  for (const k in G) GOVS[k].need = G[k];
  const bname = (b, era) => { const n = BLD[b].name; return (Array.isArray(n) ? n[Math.max(era, 2)] : n).toLowerCase(); };
  // Devolve a lista do que falta (vazia = liberado)
  function lacking(need, sim) {
    const o = [], S = sim.S; if (!need) return o;
    for (const k in need.v) if (S.vals[k] < need.v[k]) o.push(`${VALUES[k].name.toLowerCase()} ${need.v[k]} (hoje ${Math.round(S.vals[k])})`);
    for (const k in need.x) if (S.vals[k] > need.x[k]) o.push(`${VALUES[k].name.toLowerCase()} até ${need.x[k]} (hoje ${Math.round(S.vals[k])})`);
    for (const k in need.ill) if (S.ills[k] < need.ill[k]) o.push(`${ILLS[k].name.toLowerCase()} ${need.ill[k]} (hoje ${Math.round(S.ills[k])})`);
    if (need.t && S.techs[need.t] == null) o.push(`descobrir ${TECHS[need.t].name.toLowerCase()}`);
    if (need.b && !sim.active(need.b).length) o.push(`ter ${bname(need.b, S.era)}`);
    if (need.after && !need.after.some(c => S.govHist.some(g => GOVS[g.g].cat === c))) o.push(`já ter vivido ${need.after.join(' ou ').toLowerCase()}`);
    if (need.stabMax && S.stab > need.stabMax) o.push(`uma crise (estabilidade até ${need.stabMax})`);
    return o;
  }

  /* ---------- o que muda o caráter de um povo ----------
     Cada valor caminha devagar para um alvo: o caráter do povo somado ao jeito como ele vive hoje. */
  function influences(sim) {
    const { S, st, n, nWork } = sim, c = st.cov, I = S.ills, N = Math.max(8, nWork), g = sim.govBlend('lean'), sh = j => (n[j] || 0) / N, L = {}; for (const k in VALUES) L[k] = [['Governo atual', (g[k] || 0) * 12]];
    const a = (k, r, v) => L[k].push([r, v]);
    a('coop', 'Desigualdade', -(Math.max(0, I.inequal - 25)) * .35); a('coop', 'Passar fome juntos', S.eff.drought || S.eff.winter ? 10 : 0); a('coop', 'Comércio', -sh('trader') * 70);
    a('liberty', 'Escolas', c.school * 10); a('liberty', 'Vigilância dos guardas', -c.guard * 9); a('liberty', 'Intolerância', -Math.max(0, I.intol - 25) * .25);
    a('curio', 'Estudiosos', Math.min(16, sh('scholar') * 90)); a('curio', 'Viagens de barco', Math.min(8, S.boats.length * 1.6)); a('curio', 'Fanatismo', -Math.max(0, I.fanat - 25) * .3);
    a('faith', 'Templos', c.temple * 8); a('faith', 'Escolas', -c.school * 11); a('faith', 'Desastres recentes', S.month - S.lastDis < 60 ? 5 : 0);
    a('milit', 'Guardas', c.guard * 9); a('milit', 'Caçadas', Math.min(4, sh('hunter') * 18)); a('milit', 'Tropas', Math.min(6, sh('soldier') * 50)); a('milit', 'Cansaço da guerra', S.month - S.army.fought < 180 && S.army.fought ? -Math.min(16, 4 + S.army.lost * 1.5) : 0); a('milit', 'Ataques sofridos', Math.min(14, (S.disCount.saque || 0) * 3)); a('milit', 'Anos de paz', S.era > 5 ? -8 : 0);
    a('eco', 'Viver da mata', Math.min(12, sh('forager') * 26)); a('eco', 'Mata sem bichos', S.hunt.full && S.hunt.full < .35 ? 5 : 0); a('eco', 'Cortar madeira', -Math.min(10, sh('lumber') * 45)); a('eco', 'Minas e fábricas', -Math.min(14, (sh('miner') + sh('artisan')) * 45)); a('eco', 'Ver a mata sumir', st.deforest > .4 ? (st.deforest - .4) * 30 : 0); a('eco', 'Poluição', Math.min(14, Math.max(0, st.poll - 8) * 1.2));
    a('work', 'Lavoura', Math.min(10, sh('farmer') * 22)); a('work', 'Oficinas', Math.min(10, sh('artisan') * 50)); a('work', 'Fartura', st.foodMonths > 7 ? -7 : 0); a('work', 'Jardins e festas', -c.park * 6);
    a('birth', 'Espaço para crescer', st.pop / st.house < .8 ? 6 : -4); a('birth', 'Vida urbana', S.era > 5 ? -(S.era - 5) * 4 : 0);
    return L;
  }
  Object.assign(SS, { MULT, fmtPop, IDEAS, IDEA_FROM, TECH_UNITS, ERA_COST, BOATS, PROAD, ROAD_COST, BRIDGE_COST, lacking, influences });
})();
