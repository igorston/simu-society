/* Como as sociedades se organizam: formas de governo, mazelas, caminhos alternativos e calendário histórico. */
var SS = globalThis.SS || (globalThis.SS = {});
(() => {
  /* ---------- calendário ----------
     HIST[e] = ano em que a era e costuma começar. Cada ciclo de quatro estações vale muitos anos no começo e só um no fim. */
  const HIST = [-12000, -9000, -3300, -800, 476, 1400, 1760, 1914, 1990, 2060];
  // Quantos ciclos de jogo uma era costuma durar; serve para o ritmo mínimo do calendário.
  const ERA_CYCLES = [16, 22, 25, 25, 26, 26, 28, 38, 55, 60];
  const fmtYear = y => { y = Math.floor(y); if (y <= 0) y = -Math.max(1, -y); const a = Math.abs(y), r = a >= 5000 ? Math.round(a / 100) * 100 : a >= 1000 && y < 0 ? Math.round(a / 10) * 10 : a; return `${r >= 10000 ? r.toLocaleString('pt-BR') : r} ${y < 0 ? 'a.C.' : 'd.C.'}`; };

  /* ---------- mazelas ---------- */
  const ILLS = {
    crime: { name: 'Criminalidade', icon: 'skull', desc: 'Some parte dos estoques e o medo toma as ruas.', fix: 'Guardas, alegria e menos desigualdade.' },
    corrup: { name: 'Corrupção', icon: 'coins', desc: 'Obras lentas, comércio viciado e manutenção descuidada.', fix: 'Liberdade, escolas e troca de governo.' },
    inequal: { name: 'Desigualdade', icon: 'scale', desc: 'Poucos com muito. Alimenta o crime e a revolta.', fix: 'Cooperação e governos que redistribuem.' },
    intol: { name: 'Intolerância', icon: 'fist', desc: 'Afasta viajantes e ideias novas.', fix: 'Liberdade, curiosidade e escolas.' },
    fanat: { name: 'Fanatismo', icon: 'flame', desc: 'Trava a pesquisa e inflama conflitos.', fix: 'Escolas, curiosidade e estabilidade.' },
    vice: { name: 'Vícios', icon: 'cup', desc: 'Menos saúde e menos trabalho.', fix: 'Alegria, jardins e hospitais.' },
  };
  const TEND0 = { crime: 30, corrup: 30, inequal: 30, intol: 30, fanat: 30, vice: 30 };

  /* ---------- governos ----------
     [id, categoria, era mínima, era máxima, nome, cor, emblema, traçado, afinidade com valores, efeitos, mazelas, obras preferidas, descrição, atração por mazelas] */
  const G = [
    ['bando', 'Tribal', 0, 0, 'Bando sem líder', '#b98a5a', 'sun', 'organic', {}, {}, {}, {}, 'Cada um segue a fogueira mais próxima.'],
    ['xama', 'Tribal', 0, 2, 'Tribo do xamã', '#8e6bb8', 'moon', 'organic', { faith: 1, eco: .5 }, { stab: 8, health: 5, know: .05, defense: -.1 }, { fanat: 6 }, { temple: 1.6 }, 'Quem escuta os espíritos guia o povo.'],
    ['guerreiro', 'Tribal', 0, 2, 'Tribo do melhor guerreiro', '#c8473f', 'sword', 'fort', { milit: 1, liberty: -.4 }, { food: .1, defense: .5, happy: -3, birth: .05 }, { intol: 6, crime: -4 }, { barracks: 1.7 }, 'Lidera quem vence. Há caça farta e pouco sossego.'],
    ['anciaos', 'Tribal', 0, 2, 'Conselho de anciãos (gerontocracia)', '#5c8f86', 'tree', 'organic', { coop: .6, curio: -.2, eco: .3 }, { stab: 5, know: .1, build: -.05 }, { corrup: -3 }, { granary: 1.3 }, 'A memória decide, devagar e com cuidado.'],
    ['iguais', 'Tribal', 0, 2, 'Roda dos iguais (acefalia)', '#d99a3d', 'circle', 'scattered', { coop: .8, liberty: .8 }, { happy: 8, stab: -3, build: -.05 }, { inequal: -14, corrup: -6 }, { park: 1.3 }, 'Não há chefe. Tudo é conversado em roda.'],
    ['matriarcado', 'Tribal', 0, 2, 'Matriarcado', '#d0708c', 'moon', 'organic', { coop: .7, milit: -.4, birth: .3 }, { health: 5, birth: .1, stab: 4, defense: -.1 }, { crime: -5 }, { house: 1.2 }, 'As mães dos clãs guardam a terra, os nomes e as decisões.'],
    ['patriarcado', 'Tribal', 0, 3, 'Patriarcado de clãs', '#9c6c40', 'shield', 'fort', { liberty: -.6, milit: .4, work: .3 }, { build: .06, defense: .2, happy: -3 }, { inequal: 8, intol: 5 }, { house: 1.2 }, 'Cada chefe de família responde pelos seus.'],
    ['cacicado', 'Tribal', 0, 3, 'Chefia hereditária (cacicado)', '#c07830', 'sun', 'organic', { liberty: -.3, faith: .3, coop: .2 }, { stab: 5, food: .05 }, { inequal: 6 }, { granary: 1.4 }, 'A liderança passa de geração em geração, junto com as histórias.'],

    ['rei_sacerdote', 'Monarquia', 1, 4, 'Reino do templo (monarquia sagrada)', '#b86fc4', 'moon', 'planned', { faith: 1, liberty: -.5 }, { stab: 12, build: .1, know: -.05 }, { fanat: 12, inequal: 8 }, { temple: 2, monument: 1.6 }, 'O trono e o altar são o mesmo lugar.'],
    ['rei_guerreiro', 'Monarquia', 1, 4, 'Realeza guerreira', '#c03a3a', 'sword', 'fort', { milit: 1, liberty: -.6, work: .2 }, { metal: .15, defense: .6, happy: -5, stab: 4 }, { inequal: 8, intol: 6 }, { barracks: 2, mine: 1.3 }, 'A coroa é forjada com o mesmo bronze das lanças.'],
    ['hereditaria', 'Monarquia', 2, 6, 'Monarquia hereditária', '#5870b8', 'crown', 'planned', { liberty: -.5, faith: .2, curio: -.2 }, { stab: 8, build: .05 }, { inequal: 9, corrup: 4 }, { monument: 1.4 }, 'O rei morreu. Viva o filho do rei.'],
    ['eletiva', 'Monarquia', 2, 6, 'Monarquia eletiva', '#7488c8', 'crown', 'organic', { liberty: .1, coop: .2, milit: .2 }, { stab: 2, trade: .05, defense: .1 }, { corrup: 7 }, {}, 'Os nobres escolhem o rei e cobram depois.'],
    ['diarquia', 'Monarquia', 2, 7, 'Diarquia (dois governantes)', '#6898a8', 'scale', 'planned', { coop: .3, liberty: .1, curio: .1 }, { stab: 4, build: -.05, know: .04 }, { corrup: -5 }, {}, 'Dois tronos, para que um vigie o outro.'],
    ['imperio', 'Monarquia', 2, 7, 'Império', '#8c2f5c', 'sword', 'planned', { milit: .9, liberty: -.8, work: .4 }, { build: .2, defense: .5, stone: .15, happy: -8, stab: 5 }, { inequal: 12, corrup: 8, intol: 6 }, { barracks: 1.6, monument: 2 }, 'Uma vontade só, do palácio à fronteira.'],
    ['feudalismo', 'Monarquia', 3, 5, 'Feudalismo', '#46689c', 'shield', 'fort', { liberty: -.7, milit: .5, faith: .3 }, { food: .15, defense: .3, know: -.1, happy: -4 }, { inequal: 16, crime: 4 }, { farm: 1.4, barracks: 1.5 }, 'Terra em troca de lealdade, colheita em troca de muralhas.'],
    ['xogunato', 'Monarquia', 4, 6, 'Xogunato', '#a83c48', 'sun', 'fort', { milit: .9, liberty: -.6, curio: -.3 }, { defense: .5, stab: 9, trade: -.15, build: .08 }, { crime: -10, intol: 10 }, { barracks: 1.7, park: 1.4 }, 'O imperador reina em silêncio. O comandante militar governa.'],
    ['absoluta', 'Monarquia', 4, 6, 'Monarquia absoluta', '#3d4fa8', 'sun', 'planned', { liberty: -.8, work: .3, milit: .3 }, { build: .18, stab: 6, happy: -6 }, { inequal: 14, corrup: 10 }, { monument: 2, park: 1.3 }, 'Jardins simétricos e nenhuma opinião contrária.'],
    ['esclarecido', 'Monarquia', 5, 6, 'Despotismo esclarecido', '#4c88a8', 'know', 'planned', { curio: .8, liberty: -.5 }, { know: .15, build: .08, stab: 3, happy: -2 }, { inequal: 8, fanat: -8 }, { school: 1.7 }, 'Tudo para o povo, nada pelo povo.'],
    ['constitucional', 'Monarquia', 5, 9, 'Monarquia constitucional', '#7a4fa0', 'shield', 'planned', { liberty: .4, coop: .2, faith: .1 }, { stab: 8, know: .08, happy: 2 }, { corrup: -4, inequal: 4 }, { school: 1.4 }, 'A coroa reina, o papel governa.'],

    ['aristocracia', 'Oligarquia', 2, 6, 'Aristocracia', '#907cb0', 'crown', 'planned', { coop: -.4, liberty: -.3, curio: .3 }, { know: .06, stab: 4, happy: -3 }, { inequal: 15 }, { monument: 1.6, park: 1.3 }, 'Governam “os melhores”, segundo eles mesmos.'],
    ['oligarquia', 'Oligarquia', 2, 9, 'Oligarquia', '#8c7850', 'circle', 'planned', { coop: -.6, liberty: -.4, work: .2 }, { trade: .1, stab: 4, happy: -5 }, { inequal: 16, corrup: 12 }, { market: 1.4 }, 'Meia dúzia de famílias e uma porta fechada.', { inequal: .8 }],
    ['plutocracia', 'Oligarquia', 3, 9, 'Plutocracia', '#c8a038', 'coins', 'planned', { coop: -.9, work: .6 }, { trade: .25, build: .08, happy: -6 }, { inequal: 20, corrup: 10 }, { market: 1.8, workshop: 1.3 }, 'Cada moeda é um voto.', { inequal: .7 }],
    ['timocracia', 'Oligarquia', 3, 5, 'Timocracia', '#a87060', 'shield', 'fort', { milit: .5, work: .5, coop: -.2 }, { defense: .25, build: .06, stab: 3 }, { inequal: 8, corrup: -6 }, { barracks: 1.3 }, 'Manda quem tem terra e honra a defender.'],
    ['mercante', 'Oligarquia', 4, 6, 'República mercante', '#2f8f94', 'star', 'organic', { coop: -.6, liberty: .6, work: .5 }, { trade: .35, metal: .08, stab: -2 }, { inequal: 10, corrup: 5, intol: -6 }, { market: 2, dock: 1.5 }, 'Quem tem navios tem voto.'],
    ['burocracia', 'Oligarquia', 3, 9, 'Mandarinato (burocracia)', '#7c8c74', 'book', 'planned', { work: .5, liberty: -.4, curio: .2 }, { stab: 9, build: .05, know: .03, trade: -.08, happy: -3 }, { corrup: 6, crime: -5 }, { school: 1.4, granary: 1.3 }, 'Concursos difíceis, carimbos infinitos.'],
    ['cleptocracia', 'Oligarquia', 4, 9, 'Cleptocracia', '#5c4c38', 'coins', 'organic', { coop: -1, liberty: -.4 }, { trade: .05, build: -.12, happy: -10, stab: -6 }, { corrup: 35, crime: 14, inequal: 18 }, { monument: 1.5 }, 'O governo existe para roubar, e rouba bem.', { corrup: 1.6 }],

    ['teocracia', 'Teocracia', 2, 9, 'Teocracia', '#c9a53c', 'sun', 'planned', { faith: 1, curio: -.4, liberty: -.5 }, { stab: 14, health: 3, know: -.12 }, { fanat: 18, intol: 10 }, { temple: 2.2, monument: 1.4 }, 'A lei vem do alto, e os sacerdotes a explicam.', { fanat: .6 }],
    ['califado', 'Teocracia', 4, 7, 'Califado ou papado', '#3c8c60', 'moon', 'planned', { faith: 1, work: .2, curio: .2 }, { stab: 10, trade: .12, know: .05 }, { fanat: 12, intol: 8 }, { temple: 1.8, school: 1.4 }, 'O líder da fé governa também os reinos.'],
    ['rep_religiosa', 'Teocracia', 7, 9, 'República teocrática', '#6c8c48', 'star', 'planned', { faith: .9, liberty: -.5, coop: .2 }, { stab: 9, know: -.06, happy: -4 }, { fanat: 15, intol: 14 }, { temple: 1.8 }, 'Há eleições, desde que os clérigos aprovem os candidatos.', { fanat: .6 }],

    ['confederacao', 'República', 1, 9, 'Confederação', '#4f9a5b', 'circle', 'scattered', { coop: .7, liberty: .6, milit: -.2 }, { happy: 6, food: .08, trade: .1, stab: -2 }, { corrup: -4 }, { market: 1.3, granary: 1.2 }, 'Cada aldeia manda em si. Juntas, defendem todas.'],
    ['cidade_estado', 'República', 2, 6, 'Cidade-Estado', '#4890a0', 'stab', 'fort', { liberty: .3, work: .3, curio: .2 }, { trade: .12, know: .06, defense: .15, birth: -.05 }, { intol: 4 }, { market: 1.4, barracks: 1.3 }, 'Uma muralha, uma lei, um orgulho enorme.'],
    ['democracia_direta', 'Democracia', 3, 9, 'Democracia direta', '#3f83c4', 'circle', 'organic', { liberty: 1, curio: .4, coop: .2 }, { happy: 7, know: .12, stab: -4 }, { corrup: -10, inequal: -5 }, { school: 1.4, market: 1.2 }, 'Toda lei nasce em voz alta, na praça.'],
    ['republica', 'República', 3, 6, 'República do senado', '#b04848', 'star', 'planned', { liberty: .4, work: .4, coop: -.1 }, { build: .12, trade: .12, stab: 4 }, { inequal: 8, corrup: 4 }, { market: 1.4, monument: 1.2 }, 'Representantes, leis escritas e muitos discursos.'],
    ['comuna', 'República', 4, 6, 'Comuna livre', '#d0813a', 'gear', 'organic', { liberty: .7, coop: .5, work: .3 }, { build: .1, happy: 5, trade: .12 }, { inequal: -5 }, { market: 1.4, workshop: 1.4 }, 'O ar da cidade liberta. As guildas mandam.'],
    ['demarquia', 'Democracia', 3, 9, 'Demarquia (sorteio)', '#58a0b8', 'star', 'organic', { liberty: .6, coop: .6 }, { happy: 4, stab: -1, build: -.06 }, { corrup: -20, inequal: -5 }, {}, 'O cargo é sorteado. Amanhã pode ser você.'],
    ['oclocracia', 'Democracia', 3, 9, 'Oclocracia (governo da multidão)', '#b06048', 'fist', 'organic', { liberty: .8, curio: -.6, milit: .4 }, { happy: 2, stab: -12, know: -.1 }, { crime: 15, intol: 12, fanat: 8 }, {}, 'Quem grita mais alto hoje faz a lei de amanhã.', { intol: .7, crime: .6 }],
    ['liberal', 'Democracia', 6, 9, 'Democracia liberal', '#3c78c8', 'star', 'organic', { liberty: .9, coop: -.3, curio: .3 }, { know: .12, trade: .2, happy: 4, poll: .1 }, { inequal: 8, corrup: -4, intol: -8 }, { market: 1.5, school: 1.3 }, 'Voto, imprensa e iniciativa privada.'],
    ['presidencial', 'República', 6, 9, 'República presidencialista', '#4468b0', 'star', 'planned', { liberty: .5, work: .3 }, { build: .08, trade: .1, stab: 1 }, { corrup: 4 }, { monument: 1.2 }, 'Um voto, um rosto, um palácio e muitas promessas.'],
    ['parlamentar', 'República', 6, 9, 'República parlamentarista', '#5c90c8', 'shield', 'planned', { liberty: .6, coop: .3 }, { happy: 4, know: .05, build: -.04, stab: 3 }, { corrup: -6, intol: -4 }, { school: 1.3 }, 'O governo dura enquanto tiver maioria.'],
    ['semipresidencial', 'República', 7, 9, 'República semipresidencialista', '#6c80c0', 'scale', 'planned', { liberty: .5, coop: .1, work: .1 }, { stab: 5, build: .04, trade: .05 }, { corrup: -2 }, {}, 'Presidente e primeiro-ministro dividem a mesa e as culpas.'],
    ['rep_federal', 'República', 6, 9, 'República federativa', '#3c9088', 'circle', 'scattered', { liberty: .5, coop: .3, work: .1 }, { trade: .12, happy: 3, defense: .1, stab: 1 }, { corrup: 3, intol: -4 }, { market: 1.3 }, 'Muitos estados, sotaques e impostos.'],
    ['socialdemocracia', 'Democracia', 6, 9, 'Social-democracia', '#d86c7c', 'health', 'organic', { coop: .7, liberty: .5 }, { health: 8, happy: 6, stab: 5, build: -.05, trade: .03 }, { inequal: -14, crime: -6 }, { hospital: 1.7, school: 1.5, park: 1.3 }, 'Mercado livre, impostos altos e creche para todos.'],
    ['liquida', 'Democracia', 8, 9, 'Democracia líquida', '#38a8c8', 'drop', 'organic', { liberty: .9, curio: .7 }, { know: .12, happy: 6, stab: -5 }, { corrup: -12 }, { school: 1.3 }, 'Seu voto pode ser delegado, retomado e redelegado pelo telefone.'],

    ['tirania', 'Autoritário', 3, 5, 'Tirania', '#883838', 'fist', 'fort', { liberty: -.9, milit: .5 }, { build: .12, defense: .25, happy: -9, stab: 2 }, { corrup: 10, crime: -5 }, { barracks: 1.5, monument: 1.4 }, 'Subiu nos ombros do povo e não desceu mais.'],
    ['estratocracia', 'Autoritário', 3, 9, 'Estratocracia', '#788048', 'sword', 'fort', { milit: 1, work: .3, liberty: -.4 }, { defense: .8, stab: 6, build: .06, know: -.08, happy: -5 }, { crime: -12, intol: 8 }, { barracks: 2.2 }, 'O exército não apoia o Estado. Ele é o Estado.'],
    ['ditadura', 'Autoritário', 6, 9, 'Ditadura militar', '#6a7040', 'sword', 'fort', { liberty: -1, milit: 1 }, { defense: .7, metal: .2, build: .12, happy: -14, know: -.08, stab: 6 }, { corrup: 12, intol: 12, crime: -8 }, { barracks: 2.4, park: .5 }, 'Ordem nas ruas, silêncio nas casas.'],
    ['autocracia', 'Autoritário', 5, 9, 'Ditadura pessoal (autocracia)', '#704858', 'eye', 'planned', { liberty: -1, faith: .2 }, { build: .12, stab: 4, happy: -10 }, { corrup: 16, inequal: 8 }, { monument: 2.4 }, 'O retrato dele está em toda parede. A estátua, em toda praça.'],
    ['fascismo', 'Autoritário', 6, 8, 'Regime fascista', '#4c4038', 'fist', 'fort', { liberty: -1, milit: .9, coop: -.2, curio: -.3 }, { defense: .6, metal: .15, build: .1, happy: -14, know: -.15, stab: 2 }, { intol: 35, fanat: 20, corrup: 10 }, { barracks: 2.2, monument: 1.8 }, 'Culto à força, caça aos diferentes. Sempre termina mal.', { intol: 1.2, fanat: .6 }],
    ['totalitario', 'Autoritário', 7, 9, 'Totalitarismo', '#383c48', 'eye', 'planned', { liberty: -1, work: .4 }, { stab: 12, build: .15, happy: -18, know: -.1 }, { crime: -18, intol: 18, corrup: 12, fanat: 10 }, { barracks: 1.8 }, 'O Estado sabe o que você sonhou ontem.', { intol: .5 }],
    ['policial', 'Autoritário', 7, 9, 'Estado policial', '#485870', 'shield', 'planned', { liberty: -.9, milit: .5 }, { stab: 8, happy: -11, defense: .3 }, { crime: -25, corrup: 10, intol: 8 }, { barracks: 2 }, 'As ruas estão seguras. As pessoas, nem tanto.', { crime: 1.2 }],
    ['unipartidario', 'Autoritário', 6, 9, 'Estado de partido único', '#a04840', 'star', 'planned', { liberty: -.7, coop: .4, work: .3 }, { build: .15, stab: 8, happy: -6 }, { corrup: 10, inequal: -3 }, { workshop: 1.4 }, 'A eleição tem um candidato. Ele costuma ganhar.'],
    ['segregacao', 'Autoritário', 5, 8, 'Etnocracia (regime segregacionista)', '#685850', 'scale', 'planned', { coop: -.6, liberty: -.7, curio: -.3 }, { trade: .05, happy: -14, stab: -6, know: -.06 }, { intol: 38, inequal: 25, crime: 8 }, { barracks: 1.6 }, 'Um grupo fica com tudo, e a lei diz que é natural.', { intol: 1.1 }],
    ['fantoche', 'Autoritário', 5, 9, 'Colônia ou Estado fantoche', '#8c8070', 'hand', 'organic', { liberty: -.5, milit: -.5, work: .2 }, { trade: .2, defense: .3, happy: -8, stone: -.1, metal: -.1 }, { corrup: 16, inequal: 10 }, { dock: 1.5, mine: 1.4 }, 'As decisões chegam prontas, de outro lugar.', { corrup: .5 }],

    ['socialismo', 'Socialista', 6, 9, 'Sociedade socialista', '#d03c3c', 'gear', 'planned', { coop: 1, work: .3, liberty: -.1 }, { food: .1, health: 8, stab: 5, build: .08, trade: -.2 }, { inequal: -20, corrup: 4 }, { hospital: 1.8, school: 1.4, house: 1.3 }, 'Fábricas, campos e escolas pertencem a todos.'],
    ['comunismo', 'Socialista', 6, 9, 'Estado comunista', '#b82c38', 'star', 'planned', { coop: .9, liberty: -.7, work: .6 }, { build: .18, metal: .15, health: 5, trade: -.35, happy: -6, stab: 6 }, { inequal: -22, corrup: 10, intol: 6 }, { workshop: 1.7, house: 1.4 }, 'Planos quinquenais, com meta para tudo.'],
    ['conselhos', 'Socialista', 6, 9, 'República de conselhos', '#e05c48', 'circle', 'organic', { coop: .9, liberty: .5 }, { happy: 6, build: .05, stab: -3, trade: -.1 }, { inequal: -20, corrup: -8 }, { workshop: 1.3, school: 1.2 }, 'Cada fábrica e cada bairro elege o seu conselho.'],
    ['sindicalismo', 'Socialista', 6, 9, 'Sindicalismo', '#c86030', 'gear', 'organic', { coop: .7, work: .6, liberty: .3 }, { metal: .12, build: .1, happy: 4, trade: -.1 }, { inequal: -14 }, { workshop: 1.7 }, 'Quem faz o trabalho faz as regras.'],

    ['anarquia', 'Libertário', 6, 9, 'Sociedade anarquista', '#4a4a60', 'circle', 'scattered', { liberty: 1, coop: .8, milit: -.5 }, { happy: 12, stab: -6, poll: -.15, defense: -.2, build: -.08 }, { inequal: -20, corrup: -20, crime: 5 }, { park: 1.8, barracks: .2 }, 'Sem Estado. Assembleias, mutirões e acordos livres.'],
    ['municipalismo', 'Libertário', 7, 9, 'Municipalismo libertário', '#6c9c50', 'tree', 'scattered', { liberty: .8, coop: .7, eco: .6 }, { happy: 7, poll: -.15, trade: -.05, stab: -2 }, { inequal: -14, corrup: -12 }, { park: 1.6, school: 1.2 }, 'Bairros autônomos, unidos por assembleias.'],
    ['minarquia', 'Libertário', 6, 9, 'Minarquia (Estado mínimo)', '#d8b048', 'shield', 'organic', { liberty: .8, coop: -.6, work: .4 }, { trade: .25, build: .08, health: -4, stab: -2 }, { corrup: -10, inequal: 12 }, { market: 1.5 }, 'O Estado cuida das leis e da fronteira. Do resto, cuide você.'],
    ['anarcocap', 'Libertário', 7, 9, 'Anarcocapitalismo', '#e0a020', 'coins', 'scattered', { liberty: .9, coop: -1, work: .5 }, { trade: .4, build: .12, health: -8, stab: -10, poll: .15 }, { inequal: 24, crime: 14, corrup: -8 }, { market: 1.9 }, 'Tudo tem preço, inclusive a polícia.'],

    ['kritarquia', 'Especialistas', 1, 9, 'Kritarquia (governo de juízes)', '#7c7090', 'scale', 'planned', { coop: .3, faith: .2, curio: .2 }, { stab: 6, build: -.04, happy: 1 }, { crime: -12, corrup: -8 }, {}, 'Não há rei em Israel nem presidente. Há sentenças.'],
    ['meritocracia', 'Especialistas', 3, 9, 'Meritocracia', '#50a0a0', 'know', 'planned', { work: .6, curio: .6, coop: -.2 }, { know: .12, build: .08, happy: -2 }, { corrup: -10, inequal: 8 }, { school: 1.6 }, 'Os mais capazes sobem. A prova é amanhã.'],
    ['noocracia', 'Especialistas', 3, 9, 'Noocracia (governo dos sábios)', '#6858b0', 'eye', 'organic', { curio: 1, liberty: .1, milit: -.3 }, { know: .18, stab: 2, build: -.06, defense: -.1 }, { fanat: -12, inequal: 4 }, { school: 1.8 }, 'Filósofos no poder, filas para debater.'],
    ['tecnocracia', 'Especialistas', 7, 9, 'Tecnocracia', '#2a9ab8', 'gear', 'planned', { curio: 1, work: .3, faith: -.5 }, { know: .24, build: .1, happy: -3 }, { corrup: -6, fanat: -8, inequal: 4 }, { school: 2 }, 'Dados primeiro. Opiniões, se houver tempo.'],
    ['ecodemocracia', 'Democracia', 7, 9, 'Ecodemocracia', '#4ca84c', 'tree', 'scattered', { eco: 1, liberty: .4, coop: .4 }, { poll: -.45, happy: 5, health: 5, metal: -.1 }, { inequal: -8 }, { park: 2, ranger: 2, solar: 1.8, wind: 1.8 }, 'Rios e florestas também têm cadeira no parlamento.'],
    ['provisorio', 'Especialistas', 5, 9, 'Governo provisório', '#989890', 'sliders', 'organic', { coop: .2 }, { stab: 2, build: -.05 }, { corrup: -4 }, {}, 'Só até as coisas se acalmarem. Prometemos.'],

    ['corporatocracia', 'Futuro', 7, 9, 'Corporatocracia', '#c44c9c', 'star', 'planned', { coop: -1, work: .8, eco: -.4 }, { trade: .4, build: .2, metal: .2, poll: .3, happy: -8 }, { inequal: 24, corrup: 14 }, { workshop: 1.8, market: 1.8 }, 'Cidadania premium, com os primeiros trinta dias grátis.', { inequal: .8 }],
    ['tecnofeudal', 'Futuro', 8, 9, 'Tecnofeudalismo', '#a458c0', 'crown', 'fort', { coop: -.8, curio: .3, liberty: -.4 }, { know: .12, trade: .25, happy: -9, stab: 2 }, { inequal: 26, vice: 10 }, { market: 1.6, school: 1.3 }, 'Os castelos agora são servidores. Você ainda paga aluguel.', { inequal: .9 }],
    ['algocracia', 'Futuro', 8, 9, 'Algocracia', '#48b0a0', 'sliders', 'planned', { curio: .5, work: .5, liberty: -.6 }, { stab: 8, build: .12, trade: .1, happy: -7 }, { crime: -14, corrup: -12, inequal: 6 }, {}, 'O algoritmo decide. Recursos são analisados pelo algoritmo.'],
    ['ia', 'Futuro', 8, 9, 'Governo da IA', '#7a6cf0', 'eye', 'planned', { curio: .6, liberty: -.5, faith: -.2 }, { food: .15, know: .2, stab: 10, happy: -6 }, { corrup: -25, crime: -8 }, { school: 1.4 }, 'Uma mente paciente organiza tudo, inclusive os semáforos.'],
    ['federacao', 'Futuro', 9, 9, 'Federação estelar', '#3c88e0', 'star', 'planned', { liberty: .6, coop: .6, curio: .4 }, { know: .18, happy: 6, stab: 6, trade: .1 }, { intol: -15, inequal: -8 }, {}, 'Muitos mundos, uma carta de direitos.'],
    ['mente', 'Futuro', 9, 9, 'Mente coletiva', '#b05ce0', 'eye', 'planned', { coop: 1, liberty: -.8, faith: .2 }, { know: .25, stab: 25, build: .15, birth: -.2 }, { crime: -30, corrup: -30, inequal: -30, vice: -10 }, {}, 'Pensamos, logo somos. No plural.'],
    ['imperio_estelar', 'Futuro', 9, 9, 'Império das estrelas', '#d8483c', 'sword', 'fort', { milit: 1, liberty: -.6, work: .4 }, { metal: .25, build: .25, defense: .6, happy: -8 }, { inequal: 14, intol: 14, corrup: 8 }, {}, 'O horizonte sempre foi uma fronteira a tomar.'],
    ['nomades', 'Futuro', 9, 9, 'Nômades do cosmo', '#e0a03c', 'sun', 'scattered', { liberty: 1, eco: .5, curio: .5 }, { happy: 12, poll: -.3, know: .05, stab: -3 }, { inequal: -12, corrup: -10 }, {}, 'Voltar a vagar, agora entre sóis.'],
  ];
  const GOVS = {}; for (const [id, cat, min, max, name, color, emblem, layout, lean, mods, ills, bias, desc, pull] of G) GOVS[id] = { id, cat, min, max, name, color, emblem, layout, lean, mods, ills, bias, desc, pull: pull || {} };
  GOVS.kritarquia.desc = 'Não há rei nem presidente. Há sentenças.';

  // Texto da assembleia que acontece ao entrar em cada era.
  const ERA_CHOICES = {
    0: { title: 'Quem guia o povo?', text: 'O inverno passado foi difícil e as discussões ao redor da fogueira ficam mais longas. O grupo quer saber quem deve tomar as decisões.' },
    1: { title: 'Da trilha à aldeia', text: 'O povo fincou raízes. Dividir terra, água e sementes pede regras novas.' },
    2: { title: 'O bronze e a coroa', text: 'Há excedentes, ferramentas de metal e mais gente do que cabe numa roda. É preciso organizar a cidade que nasce.' },
    3: { title: 'O que é uma cidade?', text: 'Filósofos discutem na praça enquanto generais olham mapas. O povo pede uma nova forma de governar.' },
    4: { title: 'Terras, guildas e altares', text: 'Senhores de terra, artesãos e templos disputam a influência sobre a cidade.' },
    5: { title: 'Novas ideias, velhos tronos', text: 'Livros circulam e navios voltam carregados. Quem deve ter a última palavra?' },
    6: { title: 'A questão das fábricas', text: 'As chaminés enriqueceram alguns e cansaram muitos. As praças se enchem de bandeiras diferentes.' },
    7: { title: 'Um século com pressa', text: 'Rádios, motores e multidões. Cada corrente promete o futuro e culpa as outras pelo passado.' },
    8: { title: 'Quem programa o futuro?', text: 'As redes sabem de tudo e o clima cobra a conta do passado. A sociedade pede um novo modelo.' },
    9: { title: 'Que povo chegará às estrelas?', text: 'Os primeiros projetos de nave estão prontos. Antes de partir, é preciso decidir quem seremos lá fora.' },
  };

  /* ---------- sociedades alternativas ----------
     from = era em que o caminho se abre; req/reqText = o que a sociedade precisa ter vivido; look = aparência (ver sprites.js e render.js) */
  const C = 'classico', PATHS = {
    classico: { name: 'Rumo histórico', from: 0, desc: 'Seguir pelo caminho que conhecemos dos livros.', eras: {}, lean: {}, mods: {}, ills: {}, bias: {}, icon: 'book', color: '#b08858' },
    arcano: { name: 'Sociedade arcana', style: 'Magia e alquimia', from: 4, desc: 'Alquimistas encontram cristais que cantam. A magia vira ofício, e o ofício vira lei.', eras: { 4: 'Era dos Alquimistas', 5: 'Era dos Grimórios', 6: 'Era dos Cristais', 7: 'Era dos Portais', 8: 'Era da Trama Viva', 9: 'Era Astral' }, req: s => s.S.vals.faith >= 55 && s.S.vals.curio >= 45, reqText: 'Espiritualidade 55 e curiosidade 45', lean: { faith: .7, curio: .6 }, mods: { know: .08, health: 6, stab: 4, metal: -.1, poll: -.2 }, ills: { fanat: 8 }, bias: { temple: 1.5, school: 1.3 }, icon: 'moon', color: '#9c6ce0' },
    relogio: { name: 'Clockpunk', style: 'Engrenagens e corda', from: 5, desc: 'Cadernos de inventor viram cidade. Tudo funciona com molas, pesos e paciência.', eras: { 5: 'Era dos Relojoeiros', 6: 'Era dos Autômatos', 7: 'Era do Grande Mecanismo', 8: 'Era das Máquinas de Calcular', 9: 'Era do Planetário' }, req: s => s.S.vals.curio >= 55, reqText: 'Curiosidade 55', lean: { curio: 1, work: .3 }, mods: { build: .14, know: .06, poll: -.15 }, ills: { vice: -4 }, bias: { workshop: 1.5 }, icon: 'gear', color: '#c89a48' },
    vapor: { name: 'Steampunk', style: 'Vapor, latão e dirigíveis', from: 6, desc: 'Por que trocar o vapor por outra coisa? Caldeiras maiores, dirigíveis e cartolas.', eras: { 6: 'Era do Vapor', 7: 'Era dos Dirigíveis', 8: 'Era dos Motores Analíticos', 9: 'Era do Éter' }, req: s => s.S.vals.work >= 45 && s.count('workshop') > 0, reqText: 'Diligência 45 e uma oficina', lean: { work: .7, curio: .5 }, mods: { metal: .2, build: .15, trade: .1, poll: .2, happy: 3 }, ills: { inequal: 6 }, bias: { workshop: 1.6, coal: 1.8 }, icon: 'gear', color: '#c07838' },
    diesel: { name: 'Dieselpunk', style: 'Aço, rebites e motores', from: 7, desc: 'Torres de aço, holofotes e motores que nunca dormem. Grandioso e pesado.', eras: { 7: 'Era dos Motores', 8: 'Era das Megatorres', 9: 'Era dos Couraçados Estelares' }, req: s => s.S.vals.milit >= 50 || s.S.vals.work >= 65, reqText: 'Combatividade 50 ou diligência 65', lean: { milit: .8, work: .7, eco: -.4 }, mods: { metal: .25, defense: .3, build: .1, poll: .25, happy: -4 }, ills: { intol: 6 }, bias: { workshop: 1.5, barracks: 1.4, coal: 1.5 }, icon: 'shield', color: '#7c7860' },
    atomo: { name: 'Atompunk', style: 'Otimismo atômico', from: 7, desc: 'Cores pastel, carros com asas e um reator em cada bairro. Nada pode dar errado.', eras: { 7: 'Era Atômica', 8: 'Era do Amanhã', 9: 'Era dos Foguetes de Prata' }, req: s => s.S.vals.curio >= 55 && s.S.stab >= 50, reqText: 'Curiosidade 55 e estabilidade 50', lean: { curio: .8, eco: -.3 }, mods: { know: .1, happy: 6, build: .08, health: -3 }, ills: { vice: 4 }, bias: { nuclear: 3, market: 1.3 }, flag: 'pref_nuclear', icon: 'star', color: '#48b0a8' },
    cyber: { name: 'Cyberpunk', style: 'Neon, chuva e megacorporações', from: 8, desc: 'Alta tecnologia, baixa qualidade de vida. A cidade brilha mais à noite, e sempre é noite.', eras: { 8: 'Era do Neon', 9: 'Era dos Implantes' }, req: s => s.S.ills.inequal >= 34 || s.S.ills.corrup >= 34, reqText: 'Desigualdade ou corrupção em 34', lean: { coop: -.8, curio: .6, eco: -.3 }, mods: { know: .18, trade: .25, happy: -7, poll: .1 }, ills: { crime: 12, inequal: 12, vice: 10, corrup: 8 }, bias: { market: 1.6, school: 1.3 }, icon: 'energy', color: '#e040b0' },
    solar: { name: 'Solarpunk', style: 'Jardins e energia limpa', from: 8, desc: 'Hortas nas varandas, telhados solares e tempo para conversar. Uma utopia que dá trabalho.', eras: { 8: 'Era dos Jardins', 9: 'Era das Sementes Estelares' }, req: s => s.S.vals.eco >= 60 && s.st.poll < 9, reqText: 'Harmonia natural 60 e poluição abaixo de 9', lean: { eco: 1, coop: .6 }, mods: { poll: -.4, happy: 8, health: 8, food: .1, metal: -.12, build: -.05 }, ills: { inequal: -12, crime: -8, vice: -6 }, bias: { park: 2, solar: 2.5, wind: 1.8, ranger: 1.8 }, flag: 'pref_clean', icon: 'tree', color: '#58b048' },
    bio: { name: 'Biopunk', style: 'Genes, esporos e casas vivas', from: 8, desc: 'Casas que crescem, lâmpadas que respiram. O corpo é o novo laboratório.', eras: { 8: 'Era dos Genes', 9: 'Era da Carne Estelar' }, req: s => s.S.vals.curio >= 60 && s.S.health >= 45, reqText: 'Curiosidade 60 e saúde 45', lean: { curio: 1, eco: .3, faith: -.4 }, mods: { food: .2, health: 10, know: .08, stab: -4, poll: -.2 }, ills: { vice: 5, inequal: 6 }, bias: { hospital: 2, farm: 1.2 }, icon: 'drop', color: '#78b038' },
    apoc: { name: 'Pós-apocalíptica', style: 'Sucata e recomeço', from: 6, special: true, desc: 'O velho mundo caiu. Sobraram ferrugem, histórias e gente teimosa.', eras: { 6: 'Era das Cinzas', 7: 'Era da Sucata', 8: 'Era dos Ecos', 9: 'Era do Último Foguete' }, req: () => false, reqText: 'Sobreviver a um colapso a partir da Era Industrial', lean: { coop: .2, milit: .4 }, mods: { stone: .25, metal: .25, defense: .3, know: -.12, happy: -3, birth: .12 }, ills: { crime: 10, corrup: -15, inequal: -15 }, bias: { barracks: 1.4, farm: 1.3 }, icon: 'skull', color: '#a87048' },
  };
  for (const k in PATHS) PATHS[k].id = k;
  const eraName = (era, path = C) => PATHS[path]?.eras[era] || SS.ERAS[era].name;

  /* ---------- dilemas ligados às mazelas e à visita ---------- */
  const avg = S => Object.values(S.ills).reduce((a, b) => a + b, 0) / 6;
  SS.DILEMMAS.push(
    { id: 'ladroes', min: 1, max: 9, title: 'Portas trancadas', text: 'Faz pouco tempo ninguém trancava nada. Agora somem grãos, ferramentas e o sono.', when: S => S.ills.crime > 38, repeat: 30, opts: [
      { t: 'Mais guardas nas ruas', d: 'Funciona, e todos se sentem vigiados.', eff: { ills: { crime: -14 }, happy: -3, vals: { liberty: -6, milit: 5 } }, lean: { milit: 1, liberty: -.5 } },
      { t: 'Trabalho e comida para quem rouba', d: 'Leva tempo, mas vai à raiz.', eff: { foodPct: -.2, ills: { crime: -10, inequal: -8 }, vals: { coop: 5 } }, lean: { coop: 1 } },
      { t: 'Cada um que se proteja', d: 'Os muros crescem.', eff: { ills: { crime: 6, inequal: 6 }, vals: { coop: -6 } }, lean: { coop: -1 } }] },
    { id: 'propina', min: 2, max: 9, title: 'O cofre some devagar', text: 'Uma escriba conferiu as contas três vezes. Falta muito, e os nomes na lista são importantes.', when: S => S.ills.corrup > 36, repeat: 30, opts: [
      { t: 'Investigar todos, doa a quem doer', d: 'O governo treme.', eff: { ills: { corrup: -18 }, stab: -9, happy: 5 }, lean: { liberty: .7, curio: .5 } },
      { t: 'Punir um e esquecer o resto', d: 'Calma na superfície.', eff: { ills: { corrup: -3 }, stab: 5 }, lean: { liberty: -.5 } },
      { t: 'Calar a escriba', d: 'O recado é entendido.', eff: { ills: { corrup: 12, intol: 4 }, happy: -5, vals: { liberty: -8 } }, lean: { liberty: -1, coop: -.5 } }] },
    { id: 'fartos', min: 3, max: 9, title: 'Duas cidades numa só', text: 'De um lado do caminho, banquetes. Do outro, sopa rala. As crianças já perceberam.', when: S => S.ills.inequal > 42, repeat: 30, opts: [
      { t: 'Repartir terras e fortunas', d: 'Os ricos não vão gostar.', eff: { ills: { inequal: -20 }, stab: -8, happy: 7, vals: { coop: 8 } }, lean: { coop: 1 } },
      { t: 'Imposto e assistência', d: 'Um alívio constante.', eff: { ills: { inequal: -9 }, mod: 'Assistência aos pobres', mods: { health: 4, trade: -.08 } }, lean: { coop: .5, liberty: .3 } },
      { t: 'Quem quer, consegue', d: 'Dizem os que já conseguiram.', eff: { ills: { inequal: 8, crime: 5 }, mod: 'Mercado sem freios', mods: { trade: .12 }, years: 25, vals: { coop: -6, work: 4 } }, lean: { coop: -1, work: .5 } }] },
    { id: 'bruxas', min: 2, max: 9, title: 'Alguém tem de ser culpado', text: 'Uma colheita ruim, um boato, uma família diferente. A multidão já escolheu a quem culpar.', when: S => S.ills.intol > 38, repeat: 35, opts: [
      { t: 'Proteger a família', d: 'É preciso coragem para ficar na porta.', eff: { ills: { intol: -14 }, stab: -4, vals: { liberty: 6 } }, lean: { liberty: 1, coop: .5 } },
      { t: 'Julgamento público e justo', d: 'Os fatos esfriam os ânimos.', eff: { ills: { intol: -8, fanat: -4 }, know: 30 }, lean: { curio: 1 } },
      { t: 'Deixar acontecer', d: 'No dia seguinte, ninguém se olha nos olhos.', eff: { pop: -4, happy: -8, stab: 6, ills: { intol: 12, fanat: 6 } }, lean: { liberty: -.7, faith: .3 } }] },
    { id: 'profeta', min: 1, max: 9, title: 'O profeta do fim', text: 'Ele prevê a data exata do fim do mundo, e cada dia mais gente larga as ferramentas para ouvi-lo.', when: S => S.ills.fanat > 36, repeat: 35, opts: [
      { t: 'Debater com ele na praça', d: 'A data passa. O mundo continua.', eff: { ills: { fanat: -14 }, know: 40, vals: { curio: 4 } }, lean: { curio: 1 } },
      { t: 'Bani-lo', d: 'Alguns vão junto.', eff: { pop: -5, ills: { fanat: -8, intol: 5 }, stab: 3 }, lean: { milit: .6, liberty: -.4 } },
      { t: 'Fazê-lo conselheiro', d: 'Fé e ordem de mãos dadas.', eff: { stab: 9, ills: { fanat: 15 }, vals: { faith: 8, curio: -6 } }, lean: { faith: 1 } }] },
    { id: 'taverna', min: 2, max: 9, title: 'A última rodada', text: 'As tavernas nunca estiveram tão cheias, nem as oficinas tão vazias pela manhã.', when: S => S.ills.vice > 36, repeat: 35, opts: [
      { t: 'Proibir', d: 'Os porões agradecem.', eff: { ills: { vice: -8, crime: 10 }, happy: -5, vals: { liberty: -4 } }, lean: { faith: .6, liberty: -.7 } },
      { t: 'Cuidar de quem precisa', d: 'Menos julgamento, mais ajuda.', eff: { ills: { vice: -13 }, foodPct: -.1, vals: { coop: 4 } }, lean: { coop: 1 } },
      { t: 'Cobrar imposto de cada copo', d: 'O tesouro sorri.', eff: { ills: { vice: 5 }, mod: 'Imposto das tavernas', mods: { trade: .1 } }, lean: { work: .4, coop: -.5 } }] },
    { id: 'alien', min: 1, max: 8, alien: true, title: 'Luzes sobre a praça', text: 'Uma nave prateada pousou sem amassar uma flor. Os visitantes observaram o povo por muito tempo e gostaram do que viram. Querem ajudar.', when: (S, st) => S.q > .5 && avg(S) < 27 && st.stab > 62, opts: [
      { t: 'Aceitar os mentores', d: 'O conhecimento de outros céus. A história vai correr.', eff: { knowPct: 1, happy: 10, alien: 1, mod: 'Mentores estelares', mods: { know: .7, health: 8 }, years: 60, vals: { curio: 8 } }, lean: { curio: 1, liberty: .3 } },
      { t: 'Aprender a amizade, não a técnica', d: 'Eles ensinam a conversar melhor.', eff: { happy: 14, stab: 14, ills: { intol: -15, crime: -8, fanat: -8 }, mod: 'Amizade estelar', mods: { happy: 5, stab: 5 }, vals: { coop: 6 } }, lean: { coop: 1 } },
      { t: 'Adorá-los como deuses', d: 'Eles ficam constrangidos.', eff: { stab: 12, ills: { fanat: 18 }, vals: { faith: 14, curio: -4 } }, lean: { faith: 1 } },
      { t: 'Pedir que partam', d: 'Nossa história é nossa.', eff: { stab: 6, happy: -3, vals: { milit: 4, work: 5 } }, lean: { milit: .8, curio: -.6 } }] },
  );
  SS.DILEMMAS.push(
    { id: 'redondo', min: 3, max: 6, form: 'esfera', title: 'A sombra na lua', text: 'Uma navegadora notou que a sombra do mundo na lua é sempre redonda. Ela quer partir para o oeste e voltar pelo leste.', opts: [
      { t: 'Dar-lhe um navio', d: 'Se ela estiver certa, o mundo fecha.', eff: { wood: -50, knowPct: .4, happy: 6, mod: 'Volta ao mundo', mods: { trade: .12 }, vals: { curio: 7 } }, lean: { curio: 1 } },
      { t: 'Pedir mais medições', d: 'Dois poços, duas sombras, muita conta.', eff: { know: 90, vals: { curio: 3 } }, lean: { curio: .5, work: .4 } },
      { t: 'Proibir a viagem', d: 'Há coisas que é melhor não contornar.', eff: { stab: 6, ills: { fanat: 5 }, vals: { faith: 5, curio: -6 } }, lean: { faith: 1, curio: -.5 } }] },
    { id: 'borda', min: 3, max: 6, form: 'plana', title: 'A expedição da borda', text: 'Exploradores voltaram do fim do mundo. Há uma muralha de gelo e, depois dela, o mar cai para sempre. Um astrônomo insiste que isso é impossível.', opts: [
      { t: 'Medir a queda d’água', d: 'Ninguém acha o fundo. A pesquisa continua.', eff: { knowPct: .4, vals: { curio: 7 } }, lean: { curio: 1 } },
      { t: 'Erguer um templo na borda', d: 'Peregrinos choram diante do vazio.', eff: { stone: -30, stab: 9, happy: 5, ills: { fanat: 4 }, vals: { faith: 7 } }, lean: { faith: 1 } },
      { t: 'Vender passeios', d: 'Traga um casaco e não se debruce.', eff: { happy: 8, mod: 'Turismo da borda', mods: { trade: .14 }, vals: { work: 3, coop: -2 } }, lean: { work: .6, coop: -.4 } }] },
  );
  Object.assign(SS, { HIST, ERA_CYCLES, fmtYear, ILLS, TEND0, GOVS, ERA_CHOICES, PATHS, eraName });
})();
