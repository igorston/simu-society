/* O que não se planeja: mitos, gênios, figuras que mudam o rumo de um povo e visitantes do céu.
   Nomes de pessoas são sempre inventados. As figuras são arquétipos, e só surgem quando a sociedade caminha para elas. */
var SS = globalThis.SS || (globalThis.SS = {});
(() => {
  const { Sim, TECHS, GOVS, DILEMMAS, VALUES, clamp, personName, SCIENCE = 'metodo' } = SS;

  /* ---------- mitos ----------
     Antes do método científico, um fenômeno é um recado. A leitura que o povo faz dele vira crença e muda o caminho. */
  const MYTHS = {
    vulcao: ['O Senhor da Montanha', 'A montanha acordou', 'O chão rugiu e o céu choveu cinza. Ninguém sabe o que é um vulcão. Todos concordam que alguém lá dentro está furioso.'],
    terremoto: ['A Serpente do Fundo', 'O chão se mexeu', 'A terra tremeu como um bicho que vira no sono. Que bicho seria esse?'],
    meteoro: ['O Ferreiro do Céu', 'Uma estrela caiu', 'Uma luz cortou a noite e abriu um buraco no mundo. No fundo há metal quente.'],
    seca: ['A Mãe das Águas', 'A chuva não vem', 'Os rios encolhem. Os mais velhos lembram de alguém que falava com as nuvens.'],
    tempestade: ['O Cavaleiro dos Ventos', 'O dedo do céu', 'Um dedo de nuvem desceu e levou casas inteiras, poupando outras. Por que aquelas?'],
    enchente: ['O Rio Faminto', 'O rio entrou em casa', 'A água subiu, comeu a colheita e deixou lama preta. Na estação seguinte, tudo cresceu em dobro.'],
    tsunami: ['O Avô do Mar', 'O mar recuou e voltou', 'O mar foi embora por um instante, como quem toma fôlego. Depois veio inteiro.'],
    epidemia: ['O Sopro Ruim', 'A febre escolhe', 'Uns adoecem, outros não. Ninguém vê o que entra nas casas à noite.'],
    eclipse: ['O Lobo do Sol', 'O dia virou noite', 'No meio da manhã, algo mordeu o sol até ele sumir. Os pássaros se calaram.'],
    cometa: ['A Noiva de Cabelos Longos', 'Uma estrela com cauda', 'Há noites uma estrela nova atravessa o céu arrastando um véu. Ela parece procurar alguém.'],
    aurora: ['Os Ancestrais Dançantes', 'O céu dançou', 'Cortinas verdes ondularam sobre as montanhas. Os avós juram reconhecer os passos.'],
  };
  const unknown = S => S.techs[SCIENCE] == null;
  for (const [k, [god, title, text]] of Object.entries(MYTHS)) {
    const sky = ['eclipse', 'cometa', 'aurora'].includes(k);
    DILEMMAS.push({ id: 'mito_' + k, myth: k, min: 0, max: 6, title, text, when: S => sky && unknown(S) && !S.beliefs[k], opts: [
      { t: `Cultuar: ${god}`, d: 'O medo ganha nome, festa e altar.', eff: { belief: k, stab: 6, ills: { fanat: 4 }, mod: god, mods: { stab: 4, know: -.03 }, vals: { faith: 8 } }, lean: { faith: 1 } },
      { t: 'Oferecer o que há de melhor', d: 'Comida e bens, entregues para acalmar o que não se entende.', eff: { belief: k, foodPct: -.25, wood: -10, stab: 10, happy: 4, ills: { fanat: 8 }, mod: god, mods: { stab: 6, know: -.06 }, vals: { faith: 12, liberty: -4 } }, lean: { faith: .8, coop: .3, liberty: -.3 } },
      { t: 'Observar e guardar na memória', d: 'Quando foi, quanto durou, o que veio antes. Talvez se repita.', eff: { know: 40, mod: 'Registros do mundo', mods: { know: .05 }, vals: { curio: 7 } }, lean: { curio: 1 } },
      { t: 'Procurar um culpado', d: 'Alguém irritou os céus. Alguém sempre irrita.', eff: { pop: -2, stab: 5, happy: -5, ills: { intol: 12, fanat: 5 }, vals: { liberty: -5 } }, lean: { liberty: -.7, coop: -.4, milit: .3 } }] });
  }
  DILEMMAS.push({ id: 'razao', min: 5, max: 9, title: 'Os deuses explicados', text: 'Pela primeira vez alguém mostra, com contas e instrumentos, por que a terra treme e o céu escurece. Nos templos, o silêncio é pesado.', first: true, when: S => !unknown(S) && Object.keys(S.beliefs).length > 0, opts: [
    { t: 'Deixar os mitos virarem histórias', d: 'Lindas, queridas e só histórias.', eff: { unbelieve: 1, knowPct: .4, stab: -6, ills: { fanat: -15 }, vals: { curio: 8, faith: -8 } }, lean: { curio: 1, faith: -.5 } },
    { t: 'As duas verdades convivem', d: 'O instrumento mede. O ritual consola.', eff: { stab: 4, happy: 5, ills: { fanat: -5 } }, lean: { coop: .5, liberty: .5 } },
    { t: 'Queimar os instrumentos', d: 'O céu não se mede.', eff: { knowPct: -.3, stab: 8, ills: { fanat: 18 }, mod: 'Ciência proibida', mods: { know: -.2 }, years: 40, vals: { curio: -10, faith: 8 } }, lean: { faith: 1, curio: -.8 } }] });

  /* ---------- gênios ---------- */
  const AREAS = {
    terra: { name: 'da terra e das colheitas', t: ['agricultura', 'domesticacao', 'rotacao', 'fertilizantes', 'genetica'], now: { food: .25 }, legacy: { food: .05 }, aff: v => v.work + v.eco }, obra: { name: 'das construções', t: ['roda', 'aqueduto', 'monumental', 'moinho', 'guildas', 'siderurgia'], now: { build: .35, stone: .15 }, legacy: { build: .06 }, aff: v => v.work + v.curio },
    cura: { name: 'da cura', t: ['fogo', 'medicina', 'antibioticos', 'habitats'], now: { health: 12 }, legacy: { health: 3 }, aff: v => v.coop + v.curio }, maquina: { name: 'das máquinas', t: ['ferramentas', 'metalurgia', 'ferro', 'vapor', 'eletricidade', 'computador', 'automacao', 'propulsao'], now: { metal: .3, build: .15 }, legacy: { metal: .06 }, aff: v => v.curio + v.work },
    ceu: { name: 'dos números e do céu', t: ['escrita', 'filosofia', 'universidade', 'metodo', 'nuclear', 'fusao', 'internet'], now: { know: .4 }, legacy: { know: .06 }, aff: v => v.curio * 2 }, mar: { name: 'do mar', t: ['pesca', 'canoa', 'vela', 'navegacao'], now: { trade: .4, food: .1 }, legacy: { trade: .08 }, aff: (v, s) => s.sea > 28 ? v.curio + v.liberty : 0 },
    arte: { name: 'das artes', t: ['ritual', 'ceramica', 'artes', 'imprensa'], now: { happy: 10, stab: 3 }, legacy: { happy: 2 }, aff: v => v.liberty + v.faith }, guerra: { name: 'da estratégia', t: ['muralhas', 'ferro'], now: { defense: .7, stab: 4 }, legacy: { defense: .1 }, aff: v => v.milit * 2 },
  };

  /* ---------- figuras ----------
     w = força com que a sociedade de hoje gera esta figura (0 = impossível); pull/ills = influência por ciclo; gov = governo que pode instaurar */
  const pos = x => Math.max(0, x), FIG = {
    pacifista: { name: 'a voz da paz', icon: 'tree', title: 'Sem levantar a mão', text: 'senta no chão diante dos guardas e não reage. No dia seguinte, sentam-se cem. Depois, mil.', min: 1, w: (v, I) => pos(60 - v.milit) / 20 * pos(I.intol + I.inequal - 45) / 30 * pos(v.coop - 35) / 25, pull: { milit: -1.1, coop: .9, liberty: .6 }, ills: { intol: -1, crime: -.5 }, mods: { happy: 5, stab: 3, defense: -.15 }, lean: { coop: 1, milit: -.8 } },
    conquistador: { name: 'quem une os clãs pela força', icon: 'sword', title: 'Todas as tendas, um só estandarte', text: 'venceu dez rivais e perdoou nove. Agora aponta para o horizonte, e os jovens afiam as lanças.', min: 1, max: 7, w: v => pos(v.milit - 52) / 12 * pos(65 - v.liberty) / 25, pull: { milit: 1.2, work: .5, liberty: -.5 }, ills: { intol: .4, inequal: .5 }, mods: { defense: .8, metal: .15, trade: .15, happy: -3 }, loot: 1, gov: ['guerreiro', 'rei_guerreiro', 'imperio', 'estratocracia'], lean: { milit: 1 } },
    ferro: { name: 'o punho de ferro', icon: 'eye', title: 'O plano não admite atrasos', text: 'promete fábricas em vez de fome. Fala baixo, anota nomes, e quem discorda muda de cidade durante a noite.', min: 6, w: (v, I, S) => pos(50 - v.liberty) / 15 * pos(v.coop + v.work - 100) / 25 * pos(62 - S.stab) / 18, pull: { liberty: -1.4, work: 1 }, ills: { corrup: .4, crime: -.6, intol: .6 }, mods: { build: .25, metal: .25, happy: -14, stab: 6 }, toll: .012, gov: ['comunismo', 'totalitario', 'unipartidario'], lean: { liberty: -1, work: .5 } },
    odio: { name: 'quem grita nas praças', icon: 'fist', title: 'O dedo que aponta', text: 'não traz soluções, traz culpados. A multidão ferida gosta de ter em quem bater, e a cada comício há mais uniformes.', min: 6, w: (v, I, S) => pos(I.intol - 38) / 12 * pos(60 - S.happy) / 14 * pos(62 - v.liberty) / 25, pull: { milit: 1.2, liberty: -1.4, coop: -.4 }, ills: { intol: 2.2, fanat: 1.4 }, mods: { defense: .4, build: .1, know: -.2, happy: -8 }, toll: .022, gov: ['fascismo', 'segregacao', 'autocracia'], lean: { milit: .7, liberty: -1 } },
    libertadora: { name: 'quem quebra correntes', icon: 'star', title: 'Nenhuma pessoa é coisa', text: 'nasceu sem direito ao próprio nome. Hoje ensina os outros a escrever o deles.', min: 2, w: (v, I) => pos(I.inequal - 32) / 14 * pos(v.liberty - 32) / 22, pull: { liberty: 1.1, coop: .7 }, ills: { inequal: -1.8, intol: -1 }, mods: { happy: 5, stab: -4 }, gov: ['democracia_direta', 'republica', 'comuna', 'socialdemocracia', 'conselhos'], lean: { liberty: 1, coop: .6 } },
    profeta: { name: 'quem ouve o que ninguém ouve', icon: 'moon', title: 'A voz no deserto', text: 'voltou do deserto com um livro que cabe em uma frase. Gente de longe vem só para ouvi-la.', min: 0, max: 8, w: (v, I) => pos(v.faith - 48) / 14 * (1 + I.fanat / 60), pull: { faith: .8, coop: .5, curio: -.25 }, ills: { fanat: .4, vice: -.8, crime: -.5 }, mods: { stab: 9, happy: 3, know: -.06 }, gov: ['xama', 'rei_sacerdote', 'teocracia', 'califado'], lean: { faith: 1 } },
    reformadora: { name: 'quem arruma a casa', icon: 'scale', title: 'As contas na parede', text: 'pintou os gastos do governo no muro da praça, com letras grandes. Ninguém mais conseguiu apagar.', min: 2, w: (v, I) => pos(I.corrup - 32) / 12 * pos(v.curio + v.coop - 75) / 35, pull: { curio: .5, coop: .5 }, ills: { corrup: -2, crime: -.5 }, mods: { build: .1, trade: .1, stab: 2 }, lean: { curio: .5, coop: .6 } },
    magnata: { name: 'quem compra o amanhã', icon: 'coins', title: 'Tudo tem um preço', text: 'começou com uma barraca. Hoje é dona da barraca, da rua, da ponte e do pedágio da ponte.', min: 3, w: (v, I) => pos(52 - v.coop) / 14 * pos(v.work - 40) / 22, pull: { work: .9, coop: -1 }, ills: { inequal: 1.5, corrup: .7 }, mods: { trade: .35, build: .15, happy: -3 }, gov: ['plutocracia', 'mercante', 'corporatocracia'], lean: { coop: -1, work: .7 } },
    guardia: { name: 'quem fala pelos rios', icon: 'tree', title: 'Abraçada à última árvore', text: 'amarrou-se ao tronco quando os machados chegaram. No terceiro dia, um lenhador trouxe água e ficou.', min: 1, w: (v, I, S, st) => pos(v.eco - 38) / 20 * (pos(st.deforest - .22) * 5 + pos(st.poll - 7) / 5), pull: { eco: 1.5, coop: .3 }, ills: {}, mods: { poll: -.25, happy: 3, wood: -.12 }, plant: 6, lean: { eco: 1 } },
  };

  /* ---------- visitantes ---------- */
  const REACT = [
    { id: 'adorar', t: 'Ajoelhar-se', d: 'São deuses. Que outra palavra existe para isso?', lean: { faith: 1 }, w: { deuses: 5, parasita: 2.2, partida: 1 } }, { id: 'acolher', t: 'Oferecer comida e conversa', d: 'Todo viajante tem fome de alguma coisa.', lean: { coop: 1, liberty: .4 }, w: { simbiose: 4, parasita: 1.6, partida: 1, deuses: .5 } },
    { id: 'estudar', t: 'Observar, medir e perguntar', d: 'Eles também parecem estar anotando.', lean: { curio: 1 }, w: { simbiose: 3, partida: 2.5, parasita: .8, guerra: .6 } }, { id: 'negociar', t: 'Propor uma troca', d: 'O que brilha para nós pode ser comum para eles.', lean: { work: .7, coop: -.4 }, w: { simbiose: 2, parasita: 3, partida: 1.4, guerra: .5 } },
    { id: 'atacar', t: 'Pegar em armas', d: 'Quem chega sem avisar não vem em paz.', lean: { milit: 1, coop: -.4 }, w: { guerra: 6, partida: 1.6 } }, { id: 'esconder', t: 'Esconder-se', d: 'Apagar as luzes e esperar.', lean: { milit: -.5, curio: -.8 }, w: { partida: 5, parasita: 1.3 } }];
  const REL = {
    simbiose: { name: 'Simbiose estelar', t: 'Os visitantes ficam, aprendem e ensinam. Dois povos passam a precisar um do outro.', mods: { know: .6, health: 8, happy: 5 }, years: 70 }, deuses: { name: 'Deuses do céu', t: 'O povo ergue altares. Os visitantes não entendem bem as oferendas, mas voltam sempre.', mods: { stab: 12, know: -.12, happy: 4 }, years: 80 },
    parasita: { name: 'Hóspedes do céu', t: 'Eles sorriem, pedem um pouco e depois mais. Ninguém lembra quando deixaram de ser visita.', mods: { food: -.14, metal: -.14, health: -7, happy: -5, know: .08 }, years: 90 }, partida: { name: '', t: 'A nave sobe sem barulho. Fica uma marca no chão e uma pergunta que vai durar gerações.' }, guerra: { name: '', t: 'A luz que era bonita agora queima.' },
  };
  DILEMMAS.push({ id: 'hospedes', min: 0, max: 9, title: 'A conta dos hóspedes', text: 'Os visitantes do céu agora escolhem quem come primeiro. Nas casas, fala-se baixo.', when: S => S.visit?.rel === 'parasita' && S.month - S.visit.m > 96, opts: [
    { t: 'Expulsá-los', d: 'Vai haver luta.', eff: { alienWar: 1, vals: { milit: 6, liberty: 5 } }, lean: { milit: .7, liberty: .6 } }, { t: 'Renegociar com firmeza', d: 'Nem servos, nem inimigos.', eff: { alienTalk: 1, stab: 4 }, lean: { curio: .6, coop: .5 } }, { t: 'Aceitar a nova ordem', d: 'Há quem chame isso de paz.', eff: { stab: 8, happy: -10, ills: { corrup: 10, vice: 6 }, vals: { liberty: -10 } }, lean: { liberty: -1 } }] });

  const P = Sim.prototype, baseApply = P.applyEff;
  Object.assign(P, {
    initEvents() { const S = this.S; S.figures ||= []; S.beliefs ||= {}; S.visit ||= null; S.lastFig ??= S.month; S.seen ||= {}; S.short ||= {}; S.claims ||= {}; S.lastShort ??= -999; },
    // Pontuação da sociedade aos olhos de fora: de 0 (cruel e doente) a 1 (exemplar)
    score() { const S = this.S, a = Object.values(S.ills).reduce((x, y) => x + y, 0) / 6; return clamp((S.happy + S.stab + S.health) / 300 * .9 + .28 - a / 85, 0, 1); },
    adult() { const l = this.S.people.filter(p => p.a > 216 && p.a < 600 && !this.S.figures.some(f => f.pid === p.id)); return l.length ? this.rng.pick(l) : null; },
    // Uma vez por mês. Devolve true quando abre uma decisão.
    eventsTick() {
      const S = this.S, rng = this.rng, v = S.vals; if (this.scarcityTick()) return true; if (S.people.length < 8) return false;
      for (const f of S.figures.filter(f => f.until <= S.month || (f.pid && !S.people.some(p => p.id === f.pid) && S.month - f.m > 60))) this.farewell(f);
      if (S.pendMyth && S.month >= S.pendMyth.at) { const k = S.pendMyth.k; S.pendMyth = null; if (unknown(S) && !S.beliefs[k]) { this.ask({ type: 'dil', id: 'mito_' + k }); return true; } }
      // Gênios: mais prováveis onde há curiosidade, escolas e gente
      const pg = .00034 * (.4 + v.curio / 70) * (1 + this.st.cov.school) * (1 + Math.min(1, S.people.length / 250)) * (S.ills.fanat > 45 ? .5 : 1); if (S.figures.filter(f => f.genius).length < 2 && rng.chance(pg)) this.genius(rng.chance(.04 + v.curio / 1800));
      if (S.month > 72 && S.month - S.lastFig > 260 && rng.chance(.01)) { const id = this.drawFigure(); S.lastFig = S.month - 90; if (id) { S.lastFig = S.month; S.seen[id] = (S.seen[id] || 0) + 1; const p = this.adult(); this.ask({ type: 'fig', id, n: p?.n || personName(rng), pid: p?.id || 0 }); return true; } }
      // Visitantes do céu: raríssimos, para qualquer sociedade
      if (S.month > 60 && !S.visit && !this.guest && rng.chance(.00003)) { this.ask({ type: 'alien' }); return true; }
      return false;
    },
    /* ---------- escassez ----------
       Faltar por muito tempo, sem ter de onde tirar, empurra o povo: brigar, partir ou definhar. */
    scarcityTick() {
      const S = this.S, cap = this.cap(), need = { food: this.hunger > .08, wood: S.stock.wood < Math.min(14, cap.mat * .08) && this.ease.wood < .09, stone: S.era > 1 && S.stock.stone < 8 && this.ease.stone < .05 && this.ease.wood < .5, metal: S.era > 3 && S.stock.metal < 6 && this.ease.metal < .05 };
      for (const r in need) S.short[r] = clamp((S.short[r] || 0) + (need[r] ? 1 : -2), 0, 240); const r = Object.keys(S.short).sort((a, b) => S.short[b] - S.short[a])[0], m = S.short[r]; this.lacks = m >= 12 ? r : null; if (!this.lacks) return false;
      if (S.month % 12 === 0 && m >= 60 && (r === 'food' || r === 'wood')) { const n = this.lose(Math.max(1, S.people.length * .05)); this.log('bad', r === 'food' ? `Sem comida há anos, ${this.P(n)} não resistem ou partem.` : `Sem lenha há anos, ${this.P(n)} não resistem ao frio ou partem.`); this.mood('happy', -4, 2); }
      if (m < 20 || S.month - S.lastShort < 120 || S.pending) return false; S.lastShort = S.month; this.ask({ type: 'falta', r }); return true;
    },
    // Vizinho conhecido que tem de sobra o que nos falta
    richNeighbor(r) { const pl = this.planet; if (!pl) return null; const k = r === 'food' ? 'farm' : r; return pl.partners(this).filter(o => pl.get(this, o).st !== 'guerra' && o.ease?.[k] > .2 && (r !== 'food' || o.st.foodMonths > 3)).sort((a, b) => pl.dist(this, a) - pl.dist(this, b))[0] || null; },
    newHome(r) {
      const { S, w, rng } = this; if (!this.reach) this.explore(); const R = 45 + S.era * 10 + Math.min(120, this.boatRange()), key = { food: 'food', wood: 'wood', stone: 'stone', metal: 'metal' }[r]; let best = null, bs = 0;
      for (let t = 0; t < 700; t++) { const a = rng.range(0, 6.283), d = rng.range(20, R), x = Math.round(S.cx + Math.cos(a) * d), y = Math.round(S.cy + Math.sin(a) * d); if (x < 12 || y < 8 || x > w.W - 14 || y > w.H - 10) continue; const i = w.i(x, y); if (!this.reach[i] || w.own[i] || !w.buildable(i) || w.temp[i] < 30) continue; const q = w.survey(x, y); if (!q.ok || q[key] < .25 || q.space < .4) continue; const v = q[key] * 2 + q.food * 1.3 + q.wood + q.stone * .7 + q.water * .4 + q.space - d / R * .6; if (v > bs) { bs = v; best = { x, y }; } } return best;
    },
    migrate(to) {
      const { S, w } = this, ox = S.cx, oy = S.cy, pop = S.people.length; for (const b of [...S.blds]) { if (b.t === 'farm' || b.t === 'park' || b.p < 1) this.removeBuilding(b); else if (!b.gone) { b.hp = 0; b.gone = S.month + this.rng.int(40, 160); } }
      const c = this.addBuilding('center', to.x, to.y, true); S.center = c.id; S.cx = to.x; S.cy = to.y; this.lose(pop * .1); for (const r in S.stock) S.stock[r] *= .6; S.stock.food = Math.max(S.stock.food, pop * 5); S.stock.wood = Math.max(S.stock.wood, 20); this.reach = null; this.geo = null; S.trees0 = Math.max(60, this.localTrees()); this.surveySites(); this.treeNow = this.localTrees();
      for (let k = 0, n = clamp(Math.ceil(pop * .6 / SS.ERAS[S.era].cap), 2, 12); k < n; k++) { const q = this.findSpot('house'); if (q) this.addBuilding('house', q.x, q.y, true); } for (const p of S.people) p.h = p.w = 0; S.short = {}; S.goal = null; S.moves = (S.moves || 0) + 1; this.planet?.territory(); this.assignHomes(); this.mood('happy', 5, 4); this.shift('coop', 3, 'A grande travessia'); this.shift('curio', 2, 'A grande travessia'); this.log('era', `${S.name} deixa a terra antiga e recomeça em outro lugar.`, to.x, to.y); this.emit('moved', { x: to.x, y: to.y, ox, oy });
    },
    genius(poly, area) {
      const S = this.S, rng = this.rng, ks = Object.keys(AREAS).filter(k => AREAS[k].aff(S.vals, this) > 0), pick = () => rng.weighted(ks, k => AREAS[k].aff(S.vals, this) ** 1.5), p = this.adult(); if (!p) return null; const a = area ? [area] : [pick()]; if (poly) while (a.length < 3) { const k = pick(); if (!a.includes(k)) a.push(k); }
      const f = { genius: 1, poly: !!poly, n: p.n, pid: p.id, areas: a, m: S.month, until: S.month + rng.int(10, 18) * 12, t: poly ? 'Gênio de muitos saberes' : `Gênio ${AREAS[a[0]].name}` }, mods = {}; for (const k of a) for (const q in AREAS[k].now) mods[q] = (mods[q] || 0) + AREAS[k].now[q] * (poly ? .6 : .45);
      f.mods = mods; S.mods.push({ n: `${f.n}, ${f.t.toLowerCase()}`, mods, until: f.until, fig: p.id }); S.figures.push(f); p.j = 'scholar';
      // O grande salto vem do projeto que o povo decidir bancar (minds.js). Só quem domina muitos saberes já chega com uma descoberta.
      const done = []; for (const k of poly ? a.slice(0, 1) : []) { const t = AREAS[k].t.find(t => S.techs[t] == null && TECHS[t].era <= S.era && !this.techLack(t).length && this.canPay(this.techMat(t))); if (t) { this.pay(this.techMat(t)); S.techs[t] = S.month; if (S.research === t) S.research = null; done.push(TECHS[t].name.toLowerCase()); } } if (!done.length) S.know += this.techCost(S.research || 'fogo') * .2;
      this.shift('curio', poly ? 5 : 2.5, f.n); this.mood('happy', poly ? 8 : 4, 4); this.computeMods(); const txt = `${f.n}: ${poly ? 'uma mente que pinta, calcula e constrói' : `nasce um gênio ${AREAS[a[0]].name}`}${done.length ? `. Descobertas: ${done.join(', ')}` : ''}.`; this.log('tech', txt, S.cx, S.cy); this.emit('figure', { f, txt }); return f;
    },
    figWeights() { const S = this.S, o = {}; for (const k in FIG) { const g = FIG[k]; if (S.era < g.min || S.era > (g.max ?? 9)) continue; const w = g.w(S.vals, S.ills, S, this.st) * .4 ** (S.seen[k] || 0); if (w > .12) o[k] = w; } return o; },
    drawFigure() { const o = this.figWeights(), ks = Object.keys(o).filter(k => !this.S.figures.some(f => f.id === k)); let s = 0; for (const k of ks) s += o[k]; return ks.length && this.rng.chance(clamp(s / 1.6, .1, 1)) ? this.rng.weighted(ks, k => o[k]) : null; },
    farewell(f) {
      const S = this.S; S.figures = S.figures.filter(q => q !== f); S.mods = S.mods.filter(m => m.fig !== (f.pid || f.n));
      if (f.genius) { const L = {}; for (const k of f.areas) for (const q in AREAS[k].legacy) L[q] = (L[q] || 0) + AREAS[k].legacy[q]; S.mods.push({ n: `Legado de ${f.n}`, mods: L, until: S.month + 60 * 12 }); this.log('info', `Morre ${f.n}. Os aprendizes guardam seus cadernos.`); } else this.log('info', `O tempo de ${f.n} acabou. As ideias ficam no ar por mais uma geração.`); this.computeMods();
    },
    // Influência das figuras vivas, uma vez por ciclo
    figuresYear() {
      const S = this.S; for (const f of S.figures) { const g = FIG[f.id]; if (!g) continue; for (const k in g.pull) { S.vals[k] = clamp(S.vals[k] + g.pull[k] * f.s, 0, 100); S.vals0[k] = clamp(S.vals0[k] + g.pull[k] * f.s * .6, 0, 100); } for (const k in g.ills) S.ills[k] = clamp(S.ills[k] + g.ills[k] * f.s, 0, 100); if (g.toll && f.s > 1) { const n = this.lose(S.people.length * g.toll); if (n) this.log('bad', `${this.P(n)} ${n * S.mult > 1 ? 'pessoas desaparecem' : 'pessoa desaparece'} sob ${f.n}. Ninguém pergunta em voz alta.`); } if (g.plant) for (let i = 0; i < g.plant * f.s; i++) this.plantOne(); if (g.loot && this.rng.chance(.3 * f.s)) { const ok = this.rng.chance(clamp(this.st.defense / (20 + S.people.length * .3), .2, .85)); if (ok) { S.stock.metal += 20 + S.era * 6; S.stock.food += 30; this.log('info', `A campanha de ${f.n} volta com bens e cativos.`); } else { const n = this.lose(S.people.length * .03); this.log('bad', `A campanha de ${f.n} fracassa. ${this.P(n)} não voltam.`); } } }
    },
    visitNow(k) { const S = this.S; if (!S.free || S.pending || S.over) return false; if (k === 'genio') return !!this.genius(this.rng.chance(.3)); if (k === 'figura') { const o = this.figWeights(), ks = Object.keys(o), id = ks.length ? this.rng.weighted(ks, q => o[q]) : null; if (!id) return false; const p = this.adult(); this.ask({ type: 'fig', id, n: p?.n || personName(this.rng), pid: p?.id || 0 }); return true; } this.ask({ type: 'alien' }); return true; },

    /* ---------- decisões destes eventos ---------- */
    eventDecision(p) {
      const S = this.S; if (p.type === 'falta') {
        const R = { food: 'comida', wood: 'madeira', stone: 'pedra', metal: 'metal' }[p.r], nb = this.richNeighbor(p.r), pl = this.planet, rel = nb && pl.get(this, nb), home = this.home = (p.home ??= this.newHome(p.r) || 0) || null, /* sorteado uma vez só: o que se vê é o que se escolhe */ N = nb?.S.name;
        return { kind: 'Escassez', title: `Não há mais ${R}`, text: `Faz tempo que falta ${R}, e não há de onde tirar por perto. ${nb ? `${N} tem de sobra, e todos sabem disso.` : 'Não conhecemos ninguém que tenha.'}`, opts: [
          { falta: 'trocar', t: nb ? `Negociar com ${N}` : 'Negociar com um vizinho', d: 'Vai custar caro, mas ninguém morre.', mods: {}, l: { coop: .6, milit: -.4 }, lock: !nb ? 'um povo conhecido que tenha o recurso' : rel.v < -15 ? `relação de −15 (hoje ${Math.round(rel.v)})` : null }, { falta: 'lutar', t: nb ? `Tomar de ${N}` : 'Tomar à força', d: 'A fome não pede licença.', mods: {}, l: { milit: 1, coop: -.5 }, lock: !nb ? 'um povo conhecido que tenha o recurso' : null },
          { falta: 'partir', t: 'Partir para outra terra', d: 'Deixar as casas, levar o fogo.', mods: {}, l: { liberty: .4, curio: .5, work: -.2 }, lock: home ? null : 'um lugar livre e ao alcance' }, { falta: 'ficar', t: 'Apertar os cintos e ficar', d: 'Aqui estão os nossos mortos.', eff: { stab: 4, happy: -6 }, l: { faith: .5, curio: -.3 } }] };
      }
      if (p.type === 'fig') {
        const g = FIG[p.id], gov = (g.gov || []).find(k => !this.faithLack(k).length && k !== S.gov && GOVS[k].min <= S.era && GOVS[k].max >= S.era), neg = {}; for (const k in g.lean) neg[k] = -g.lean[k];
        return { kind: 'Uma figura se levanta', title: g.title, text: `${p.n}, ${g.name}, ${g.text}`, opts: [
          { f: 1.7, t: `Seguir ${p.n}`, d: gov ? `O povo entrega o comando. Começa: ${GOVS[gov].name}.` : 'A cidade inteira muda de passo.', setGov: gov, mods: g.mods, l: g.lean }, { f: .7, t: 'Deixar falar', d: 'As ideias se espalham no próprio ritmo.', mods: {}, l: { liberty: .6 } },
          { f: 0, t: 'Calar', d: 'A praça fica em silêncio. Há silêncios que crescem.', eff: { stab: 3, happy: -5, ills: { intol: 3 }, vals: { liberty: -5 } }, l: { ...neg, liberty: -.5 } }] };
      }
      const era = S.era, text = era < 3 ? 'Uma luz desceu do céu e pousou na clareira. Dela saíram vultos altos e calados. Não há palavra para isso em nenhuma língua.' : era < 7 ? 'Uma nave prateada pousou no campo, diante de todos. Sacerdotes, sábios e soldados chegaram ao mesmo tempo e discordam de tudo.' : 'Os radares viram primeiro. A nave parou sobre a cidade, e todos os aparelhos tocaram a mesma nota.';
      return { kind: 'Contato', title: 'Luzes sobre a praça', text: `${text} O que eles farão depende de quem somos e de como os recebemos.`, opts: REACT.map(r => ({ react: r.id, t: r.t, d: r.d, l: r.lean, mods: {}, lock: this.fit(r.lean) < -.5 ? 'um povo mais aberto a essa ideia' : null })) };
    },
    eventChoose(p, o) {
      const S = this.S; if (p.type === 'falta') {
        const nb = this.richNeighbor(p.r), pl = this.planet; if (o.falta === 'trocar' && nb) { for (const q in S.stock) if (q !== p.r) { const t = S.stock[q] * .2; S.stock[q] -= t; nb.S.stock[q] += t; } const g = Math.min(nb.S.stock[p.r] * .4, 60 + S.people.length); nb.S.stock[p.r] -= g; S.stock[p.r] += g; S.claims[nb.S.tag] = S.month + 180; pl.get(this, nb).v += 4; this.log('gov', `${nb.S.name} nos deixa colher em suas terras por um tempo.`, nb.S.cx, nb.S.cy); this.surveySites(); }
        else if (o.falta === 'lutar' && nb) { pl.declare(this, nb, pl.sims.indexOf(this) < pl.sims.indexOf(nb) ? this : nb, pl.sims.indexOf(this) < pl.sims.indexOf(nb) ? nb : this); pl.get(this, nb).war.goal = { by: S.tag, r: p.r }; pl.news('bad', `O motivo da guerra entre ${S.name} e ${nb.S.name}: ${{ food: 'comida', wood: 'madeira', stone: 'pedra', metal: 'metal' }[p.r]}.`, this, nb); } else if (o.falta === 'partir' && (this.home ||= this.newHome(p.r))) this.migrate(this.home); else if (o.eff) baseApply.call(this, o.eff, 'Escassez'); this.home = null; return;
      }
      if (p.type === 'fig') {
        const g = FIG[p.id]; if (o.f) { const f = { id: p.id, n: p.n, pid: p.pid, m: S.month, until: S.month + this.rng.int(9, 16) * 12, s: o.f, t: g.name }; S.figures.push(f); const m = {}; for (const k in g.mods) m[k] = g.mods[k] * (o.f > 1 ? 1 : .35); S.mods.push({ n: `${p.n}, ${g.name}`, mods: m, until: f.until, fig: p.pid || p.n }); if (o.setGov) { S.gov = o.setGov; S.ideas[o.setGov] = 1; S.govHist.push({ m: S.month, g: o.setGov }); this.log('gov', `${p.n} toma o comando. Novo governo: ${GOVS[o.setGov].name}.`, S.cx, S.cy); } else this.log('gov', `${p.n}, ${g.name}, ganha ouvidos.`, S.cx, S.cy); this.emit('figure', { f, txt: '' }); } else { baseApply.call(this, o.eff, p.n); S.people = S.people.filter(q => q.id !== p.pid); this.log('gov', `A voz de ${p.n} foi calada à força.`); if (this.rng.chance(.4)) { const k = Object.keys(g.pull).sort((a, b) => Math.abs(g.pull[b]) - Math.abs(g.pull[a]))[0]; this.shift(k, g.pull[k] * 7, `Martírio de ${p.n}`); this.log('info', `Nos muros, aparece o nome de ${p.n}.`); } }
      } else this.contact(REACT.find(r => r.id === o.react));
    },
    // O rumo do contato: a reação abre possibilidades, e a pontuação da sociedade pesa cada uma
    contact(r) {
      const s = this.score(), W = { ...r.w }; if (W.simbiose) W.simbiose *= .15 + s * s * 3; if (W.parasita) W.parasita *= 1.9 - s * 1.6; W.guerra = (W.guerra || 0) * (1.5 - s) + pos(.35 - s) * 3; if (W.deuses) W.deuses *= unknown(this.S) ? 1.6 : .5; this.relate(this.rng.weighted(Object.keys(W), k => W[k]));
    },
    relate(k) {
      const S = this.S, R = REL[k]; S.visit = { rel: k, m: S.month }; S.mods = S.mods.filter(m => !m.alien); S.alien = k === 'simbiose' ? 1 : 0; if (R.mods) S.mods.push({ n: R.name, mods: R.mods, until: S.month + R.years * 12, alien: 1 });
      if (k === 'simbiose') { S.know += this.techCost(S.research || 'fogo'); this.shift('curio', 8, 'Contato'); this.shift('coop', 5, 'Contato'); } if (k === 'deuses') { S.beliefs.ceu = 1; S.ills.fanat = clamp(S.ills.fanat + 18, 0, 100); this.shift('faith', 14, 'Contato'); } if (k === 'partida') { this.shift('curio', 5, 'Contato'); S.know += 60; } this.log(k === 'simbiose' ? 'good' : k === 'parasita' || k === 'guerra' ? 'bad' : 'era', R.t, S.cx, S.cy); this.computeMods(); this.emit('contact', { rel: k, text: R.t, name: R.name }); if (k === 'guerra') this.alienWar();
    },
    alienWar() {
      const S = this.S, f = (14 + S.people.length * .3) * this.rng.range(.8, 1.9), win = this.st.defense >= f; S.mods = S.mods.filter(m => !m.alien); S.alien = 0; S.visit = { rel: win ? 'vitoria' : 'derrota', m: S.month };
      this.strike('invasao', null, { name: 'Guerra com os visitantes', kind: 'humano', cause: win ? 'O povo resistiu e venceu' : 'A defesa não bastou' });
      if (win) { S.stock.metal += 60; S.know += this.techCost(S.research || 'fogo') * .8; this.mood('stab', 16, 8); this.shift('milit', 8, 'Guerra com os visitantes'); this.log('good', 'A nave caiu. Nos destroços há metais e ideias que ninguém tinha imaginado.', S.cx, S.cy); } else { this.lose(S.people.length * .12); for (const r in S.stock) S.stock[r] *= .6; this.mood('happy', -14, 6); this.log('bad', 'Eles levaram o que quiseram e foram embora. As crianças ainda olham para cima com medo.', S.cx, S.cy); } this.computeMods();
    },
    applyEff(e, why) { const S = this.S; baseApply.call(this, e, why); if (e.belief) S.beliefs[e.belief] = 1; if (e.unbelieve) { const g = Object.keys(S.beliefs).map(k => MYTHS[k]?.[0]); S.mods = S.mods.filter(m => !g.includes(m.n)); S.beliefs = {}; } if (e.alienWar) this.alienWar(); if (e.alienTalk) this.relate(this.rng.chance(.25 + this.score() * .7) ? 'simbiose' : 'partida'); },
  });
  Object.assign(SS, { MYTHS, AREAS, FIG, REL });
})();
