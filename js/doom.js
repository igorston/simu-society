/* O fim do mundo, em cinco versões. São raros, atingem todos os povos e podem ser enfrentados, mas nunca apagam a última pessoa.
   Também moram aqui as pequenas estranhezas: coisas que acontecem uma vez só e ninguém explica. */
var SS = globalThis.SS || (globalThis.SS = {});
(() => {
  const { Sim, Planet, T, R, clamp } = SS, P = Sim.prototype, PP = Planet.prototype, ASK = SS.ASK ||= {}, FATE = SS.FATE ||= {};
  const GAP = 1440, KEEP = 12, armed = s => s.S.techs.atomica != null && !s.S.flags.noNuke;
  const O = (act, t, d, l, eff = {}, x = {}) => ({ act, t, d, l, eff, ...x });

  /* ---------- os cinco fins ----------
     era = época mínima do povo mais adiantado; start devolve o estado inicial ou null; month roda uma vez por mês */
  const DOOMS = {
    astro: {
      name: 'Meteoro gigante', icon: 'meteor', era: 3, bad: 'Uma luz que não pisca e cresce a cada noite.',
      start(pl) { const w = pl.w, rng = pl.rng; let best = null, bv = -1e9; for (let t = 0; t < 260; t++) { const x = rng.int(10, w.W - 11), y = rng.int(10, w.H - 11), i = w.i(x, y); if (w.terr[i] < T.SAND || w.terr[i] > T.HILL) continue; const near = Math.min(...pl.sims.map(s => pl.far(x, y, s.S.cx, s.S.cy))), v = -Math.abs(near - 24) + rng.range(0, 14); if (near > 13 && v > bv) { bv = v; best = { x, y }; } } return best && { ...best, hit: pl.now + 48, div: 0 }; },
      open(pl, d) { const wise = pl.sims.some(s => s.S.techs.metodo != null || s.S.techs.universidade != null); pl.cry('bad', 'Meteoro gigante', wise ? 'As contas foram refeitas em três línguas. A pedra tem o tamanho de uma montanha e chega em quatro ciclos.' : 'Há uma estrela nova no céu. Cresce toda noite e não pisca. Os velhos param de contar histórias.', d); pl.askAll({ k: 'astro' }); },
      month(pl, d) {
        if (pl.now < d.hit) return; const rng = pl.rng; if (pl.fate.shield || rng.chance(clamp(d.div / 100, 0, .97))) { pl.fate.shield = 0; for (const s of pl.sims) { s.mood('happy', 18, 6); s.mood('stab', 10, 5); s.S.stock.metal += 40; } pl.warm(14, -14); pl.host.emit('fx', { id: 'estrelas', x: pl.host.S.cx, y: pl.host.S.cy, good: true }); return pl.close(d, 'good', 'O céu ficou no lugar', 'A pedra se parte longe daqui. Por três noites chovem riscos de luz, e ninguém dorme.'); }
        pl.crater(d.x, d.y, 7); pl.host.emit('fx', { id: 'astro', x: d.x, y: d.y, r: 9, name: 'Meteoro gigante', text: 'Meteoro gigante! O chão virou onda, e o céu, cinza.', kind: 'natural', cause: 'Acaso cósmico' });
        const L = pl.w.W * .42; for (const s of pl.sims) { const k = clamp(1 - pl.far(d.x, d.y, s.S.cx, s.S.cy) / L, 0, 1), h = s.S.hide ? .42 : 1, n = s.cull((.05 + k * k * .46) * h); s.hitBuildings('terremoto', s.S.blds, 40 + 100 * k, 0); s.darken(Math.round((26 + k * 30) * (s.S.hide ? .7 : 1)), .34 * (s.S.hide ? .6 : 1), 'Inverno do impacto'); s.mood('happy', -16, 6); s.log('bad', `O impacto nos custa ${s.toll(n)}. O sol some atrás da poeira.`, d.x, d.y); s.S.hide = 0; }
        pl.close(d, 'bad', 'O dia do impacto', 'Onde havia campo há uma cratera, e no fundo dela, metal de outro mundo. O inverno vai durar anos.');
      },
      ask(s) {
        const S = s.S, can = S.techs.propulsao != null ? ['Foguetes contra a pedra', 'Empurrar uma montanha, com calma e de longe.', 58] : armed(s) ? ['Explodir a pedra no céu', 'Enfim, um uso decente para elas.', 46] : s.boon('ward') ? ['Segurar o céu com as mãos', 'Todos os mestres, um só gesto.', 46] : null;
        return { kind: 'Fim do mundo', title: 'A pedra no céu', text: 'Faltam poucos ciclos. Dá para fazer uma coisa só, e fazer bem.', opts: [O('desvio', can ? can[0] : 'Desviar a pedra', can ? can[1] : 'Com o quê?', { curio: .8, coop: .5 }, { metal: -40, gold: -2, happy: 6 }, { lock: can ? null : 'foguetes, arsenal atômico ou magos de verdade', pw: can?.[2] || 0 }), O('abrigo', 'Cavar abrigos', 'Grãos, água e velas. Cabem quase todos.', { work: .8, coop: .5 }, { stone: -50, wood: -30, foodPct: -.1, stab: 5 }), O('festa', 'Viver o que resta', 'Se for para acabar, que acabe dançando.', { liberty: .6, work: -.4 }, { happy: 16, foodPct: -.25 }, { sure: 1 }), O('altar', 'Pedir que desvie', 'Alguém lá em cima há de ouvir.', { faith: 1 }, { stab: 12, dev: 10, knowPct: -.2, ills: { fanat: 6 } }, { sure: 1 })] };
      },
      act(s, p, o) { const d = s.planet.fate.doom; if (o.act === 'desvio') { const n = s.planet.unionOf?.(s)?.tags.length || 1; d.div += o.pw + (n - 1) * 5; s.planet.news('good', `${s.S.name} tenta desviar a pedra.`, s); } else if (o.act === 'abrigo') s.S.hide = 1; },
    },

    mortos: {
      name: 'Apocalipse zumbi', icon: 'skull', era: 4, bad: 'Eles não correm. Não precisam.',
      start(pl) { const l = pl.sims.filter(s => s.S.people.length > 50); if (!l.length) return null; const s = pl.rng.weighted(l, s => s.S.people.length / (.4 + s.st.cov.guard)); s.S.zed = Math.max(8, Math.round(s.S.people.length * .06)); return { x: s.S.cx, y: s.S.cy, src: s.S.tag, cure: 0, vir: 1 }; },
      open(pl, d) { const s = pl.byTag(d.src); pl.cry('bad', 'Os mortos se levantam', `Em ${s.S.name}, um enterro foi interrompido pelo enterrado. No dia seguinte eram quarenta.`, d); pl.askAll({ k: 'mortos' }); },
      month(pl, d) {
        const age = pl.now - d.m, rng = pl.rng; if (age > 66) d.vir *= .93; if (age === 30) pl.askAll({ k: 'mortos' }); let all = 0, lab = 0;
        for (const s of pl.sims) {
          const S = s.S, m = S.zact, pop = S.people.length, c = s.st.cov; if (m === 'cura') lab += .35 + c.hospital * .9 + c.school * .7 + S.era * .08 + (s.boon('immune') ? 2 : 0); if (!(S.zed > 0)) continue;
          const bite = Math.min(Math.max(0, pop - KEEP), S.zed * .52 * d.vir * (pop / (pop + 55)) * (m === 'muro' ? .55 : m === 'campo' ? .7 : 1) * (1 - c.guard * .2) * (s.boon('immune') ? .3 : 1)), hunt = Math.min(S.zed, S.zed * (.1 + c.guard * .07 + S.vals.milit / 900) * (m === 'caca' ? 1.7 : 1) + Math.min(S.zed * .16, ((s.n.guard || 0) + (s.n.soldier || 0)) * .05) + (d.vir < .3 ? S.zed * .25 : 0)) * Math.min(1, .4 + age / 26), n = Math.floor(bite) + (rng.chance(bite % 1) ? 1 : 0);
          if (n) { s.lose(n); S.zdead = (S.zdead || 0) + s.people(n); } S.zed = Math.max(0, S.zed + n * .8 - hunt); if (S.zed < .4) { S.zed = 0; s.log('good', 'O último deles para de andar. Ninguém comemora em voz alta.', S.cx, S.cy); } all += S.zed; if (S.month % 6 === 0 && S.zed > 6) { s.mood('happy', -6, 2); s.mood('stab', -4, 2); }
          if (S.zed > 3) for (const o of pl.sims) if (o !== s && !o.S.zed && pl.far(S.cx, S.cy, o.S.cx, o.S.cy) < 60 && !SS.borderShut(pl.get(s, o) || {}) && rng.chance(.03 * d.vir * (o.S.zact === 'muro' ? .25 : 1))) { o.S.zed = 3; all += 3; o.log('bad', `Vultos lentos chegam pela estrada de ${S.name}.`, o.S.cx, o.S.cy); }
        }
        d.cure = Math.min(100, d.cure + Math.min(4, lab)); if (d.cure >= 100 && !d.done) { d.done = 1; d.vir = .05; pl.cry('good', 'A cura', 'Arde, tem gosto de ferrugem e funciona.', d); }
        if (all <= 0) { let t = 0; for (const s of pl.sims) { t += s.S.zdead || 0; s.S.zed = s.S.zdead = 0; s.S.zact = null; s.mood('happy', 10, 5); } pl.close(d, 'good', 'A noite acabou', `Os mortos voltam a ficar quietos. ${t ? `Foram ${SS.fmtPop(t)} pessoas.` : ''} Há quem ainda durma de sapatos.`); }
      },
      ask(s) { const S = s.S, z = Math.round(S.zed || 0); return { kind: 'Fim do mundo', title: z ? 'Eles estão nas ruas' : 'Eles estão a caminho', text: z ? 'Não correm, não falam e não param. Cada um que cai se levanta do outro lado.' : 'Os viajantes contam a mesma história, e cada vez há menos viajantes.', opts: [O('muro', 'Fechar tudo', 'Tábuas nas janelas, ninguém na rua.', { liberty: -.6, coop: .5 }, { wood: -40, happy: -8, stab: 6, mod: 'Portas trancadas', mods: { trade: -.25 }, years: 4 }), O('caca', 'Caçar casa por casa', 'Fogo, machado e gente sem sono.', { milit: 1 }, { pop: -3, wood: -20, stab: 5, xp: .15 }), O('cura', 'Procurar a cura', 'É preciso um deles. Vivo, por assim dizer.', { curio: 1 }, { gold: -1.5, knowPct: -.1, happy: 3 }), O('campo', 'Espalhar o povo', 'Sem multidão, não há horda.', { liberty: .7 }, { stab: -8, foodPct: -.15, happy: 3 })] }; },
      act(s, p, o) { s.S.zact = o.act; },
    },

    luzes: {
      name: 'Arrebatamento', icon: 'sun', era: 2, bad: 'Alguém cantou o nosso nome.',
      start: pl => ({ x: pl.host.S.cx, y: pl.host.S.cy, at: pl.now + 3 }),
      open(pl, d) { pl.cry('era', 'Um som sem dono', 'Por três estações, todos ouvem a mesma nota, muito longe. Os cães olham para cima e abanam o rabo.', d); },
      month(pl, d) {
        if (pl.now < d.at) return; let t = 0; for (const s of pl.sims) { const S = s.S, n = s.cull(.06 + s.score() * .2 + (S.rel.dev > 60 ? .04 : 0)); t += s.people(n); for (const f of [...S.figures]) if (f.pid && !S.people.some(q => q.id === f.pid)) s.farewell(f); s.mood('stab', -12, 5); s.mood('happy', -9, 4); s.log('bad', `${s.P(n)} ${s.people(n) > 1 ? 'pessoas sobem' : 'pessoa sobe'} com a luz. As roupas ficam dobradas.`, S.cx, S.cy); s.emit('fx', { id: 'luzes', x: S.cx, y: S.cy, good: true }); } pl.askAll({ k: 'luzes' });
        pl.close(d, 'era', 'Arrebatamento', `Ao meio-dia, ${SS.fmtPop(t)} pessoas sobem em silêncio. Há mesas postas e panelas no fogo. Ninguém sabe qual foi o critério.`);
      },
      ask() { return { kind: 'Depois da luz', title: 'E nós?', text: 'Cada casa tem uma cadeira vazia. Na praça, todos olham para cima, e depois uns para os outros.', opts: [O('', 'Eram os melhores', 'Seremos como eles, para a próxima vez.', { faith: 1 }, { dev: 18, stab: 10, knowPct: -.2, vals: { faith: 9 }, ills: { fanat: 9, crime: -10 } }), O('', 'Há uma explicação', 'E ela cabe num caderno.', { curio: 1 }, { know: 200, stab: -5, happy: -3, vals: { curio: 8, faith: -4 } }), O('', 'Cuidar de quem ficou', 'Órfãos, viúvos e cachorros.', { coop: 1 }, { happy: 9, stab: 7, foodPct: -.2, vals: { coop: 8 } }), O('', 'As casas estão vazias', 'Alguém precisa ficar com elas.', { work: .5, coop: -.8 }, { wood: 60, stone: 60, metal: 30, happy: -7, ills: { inequal: 8, crime: 5 } })] }; },
      act() {},
    },

    colheita: {
      name: 'Invasão alienígena', icon: 'ufo', era: 6, bad: 'Não vieram conversar.',
      start: pl => ({ x: pl.host.S.cx, y: pl.host.S.cy, find: 0, flu: pl.rng.chance(.1) ? 1 : 0 }),
      open(pl, d) { pl.cry('bad', 'As naves param o sol', 'São do tamanho de cidades e não fazem barulho. Uma voz em todas as cabeças diz só uma palavra: “colheita”.', d); for (const s of pl.sims) s.mood('stab', -10, 4); pl.askAll({ k: 'colheita' }); },
      month(pl, d) {
        const age = pl.now - d.m, rng = pl.rng, L = pl.sims, join = L.filter(s => s.S.ufo === 'unir').length; for (const s of L) { const S = s.S, c = s.st.cov, m = S.ufo; d.find += (m === 'estudar' ? .5 + c.school * .9 + S.era * .06 : m === 'unir' ? .3 + c.school * .3 + join * .07 : m === 'lutar' ? .28 + Math.min(.7, s.st.defense / 160) : 0) * 1.7 / Math.sqrt(L.length); if (m === 'render' && age % 8 === 4) { for (const r in S.stock) S.stock[r] *= .72; const n = s.cull(.012); if (n) s.log('bad', `A nave leva a parte dela: ${s.P(n)} pessoas e um terço dos celeiros.`, S.cx, S.cy); } }
        if (age % 5 === 3) { const l = L.filter(s => s.S.ufo !== 'render' && s.S.people.length > KEEP); if (l.length) { const s = rng.weighted(l, s => s.S.ufo === 'lutar' ? 3 : s.S.ufo === 'unir' ? 1.6 : 1); s.strike('invasao', null, { name: 'Ataque das naves', kind: 'humano', cause: 'A colheita' }); s.cull(clamp(.12 - s.st.defense / 5000, .05, .12)); } }
        if (age === 34) pl.askAll({ k: 'colheita' }); const flu = d.flu && age === 27, won = d.find >= 100 || flu, end = age >= 78; if (!won && !end) return;
        for (const s of L) { const S = s.S; if (won) { s.mood('happy', 20, 7); s.mood('stab', 14, 6); S.stock.metal += 90; S.know += s.techCost(S.research || 'fogo') * 1.6; S.mods.push({ n: 'Destroços das naves', mods: { know: .18, metal: .12 }, until: S.month + 300 }); } else { s.cull(S.ufo === 'render' ? .03 : .11); for (const r in S.stock) S.stock[r] *= .5; S.mods.push({ n: 'Depois da colheita', mods: { happy: -9, food: -.12, birth: -.1 }, until: S.month + 110 }); } S.ufo = null; } if (won) pl.warm(16, -18);
        pl.close(d, won ? 'good' : 'bad', flu ? 'Um espirro' : won ? 'As naves caem' : 'Eles foram embora', flu ? 'Cruzaram a galáxia, venceram exércitos e pegaram um resfriado. As naves descem devagar, espirrando.' : won ? 'O ponto fraco cabia numa página. Agora as crianças brincam nos destroços, e os sábios também.' : 'Levaram o que queriam e partiram sem se despedir. O céu nunca mais pareceu tão longe.');
      },
      ask(s) { return { kind: 'Fim do mundo', title: 'A colheita', text: 'As armas deles não deixam cinza. Ainda assim, alguém precisa responder alguma coisa.', opts: [O('lutar', 'Lutar', 'Nenhuma nave é grande demais para uma pedrada.', { milit: 1 }, { metal: -40, stab: 8, happy: -4, vals: { milit: 4 } }), O('estudar', 'Estudar a fraqueza', 'Tudo que voa já caiu alguma vez.', { curio: 1 }, { gold: -1.5, know: 60, happy: -4 }), O('unir', 'Chamar todos os povos', 'Pela primeira vez, há um “eles” maior que nós.', { coop: 1, liberty: .2 }, { foodPct: -.15, gold: -1, stab: 6 }, { lock: s.planet.sims.length > 1 ? null : 'outros povos' }), O('render', 'Entregar o que pedem', 'Eles prometeram deixar sementes.', { milit: -.8, liberty: -.5 }, { stab: 5, happy: -14 }, { sure: 1 })] }; },
      act(s, p, o) { s.S.ufo = o.act; if (o.act === 'unir') s.planet.truce(s); },
    },

    clarao: {
      name: 'Guerra nuclear', icon: 'energy', era: 7, bad: 'Duas chaves viraram ao mesmo tempo.',
      start(pl, o) { return { x: pl.host.S.cx, y: pl.host.S.cy, by: o?.by, on: o?.on, shots: o?.by ? 1 : 0, end: pl.now + 8 }; },
      open(pl, d) { pl.cry('bad', 'As chaves giram', 'Um clarão pede outro. Em salas sem janelas, gente com sono olha para um botão.', d); pl.askAll({ k: 'clarao' }); },
      month(pl, d) {
        if (pl.now < d.end) return; const n = d.shots; for (const s of pl.sims) { s.S.hide2 ||= 0; const h = s.S.hide2 ? .6 : 1; if (n > 1) { s.darken(Math.round(Math.min(74, 14 + n * 10) * h), Math.min(.44, .1 + n * .06) * h, 'Inverno nuclear'); s.cull(Math.min(.14, .02 + n * .015) * h); } s.S.hide2 = 0; } if (n > 1) pl.w.smoky = true; const was = pl.sims.filter(armed); if (n > 1) for (const s of was) if (s.S.vals.milit < 78 || pl.rng.chance(.5)) s.S.flags.noNuke = 1;
        pl.close(d, n > 1 ? 'bad' : 'good', n > 1 ? 'O inverno nuclear' : 'Ninguém respondeu', n > 1 ? `Foram ${n} clarões em poucos meses. Cai uma neve cinza que não derrete. Os que sobraram desmontam as chaves.` : 'Um clarão, e depois o silêncio de quem podia responder e não quis.'); if (n <= 1) pl.warm(8, -12);
      },
      ask(s) { const arm = armed(s), foe = arm && s.planet.foe(s); return { kind: 'Fim do mundo', title: arm ? 'O botão' : 'O céu vai cair', text: arm ? `O telefone toca, e do outro lado só há respiração.${foe ? ` O alvo seria ${foe.S.name}.` : ''}` : 'Não temos a arma. Temos o endereço de quem tem, e eles têm o nosso.', opts: arm ? [O('revidar', 'Apertar', 'Se for para cair, que caiam todos.', { milit: 1, coop: -.6 }, { stab: 8, happy: -12 }, { lock: foe ? null : 'um inimigo', sure: 1 }), O('segurar', 'Não apertar', 'Alguém precisa ser o último a não fazer isso.', { coop: .8, milit: -.6 }, { happy: 6, stab: -8 }, { sure: 1 }), O('abrigo', 'Descer aos abrigos', 'Latas, rádio e baralho.', { work: .5 }, { stone: -40, foodPct: -.1, stab: 4 })] : [O('abrigo', 'Abrir os abrigos', 'Latas, rádio e baralho.', { work: .7, coop: .3 }, { stone: -40, foodPct: -.1, stab: 4 }), O('segurar', 'Ligar para todos', 'Uma voz calma, em todas as línguas.', { coop: 1 }, { gold: -1, happy: 4 }), O('nada', 'Abraçar os filhos', 'Há dias em que é só isso.', { liberty: .3 }, { happy: 6, stab: -4 }, { sure: 1 })] }; },
      act(s, p, o) { const pl = s.planet, d = pl.fate.doom; if (o.act === 'revidar') { const f = pl.foe(s); if (f) { d.shots++; pl.bomb(s, f, pl.get(s, f)); } } else if (o.act === 'abrigo') s.S.hide2 = 1; else if (o.act === 'segurar') for (const q of pl.partners(s)) SS.bondShift(pl.get(s, q), 4, -8); },
    },
  };
  for (const k in DOOMS) FATE[k] = { name: DOOMS[k].name, ok: pl => pl.fate.doom?.k === k || k === 'luzes', ask: DOOMS[k].ask, act: DOOMS[k].act };

  // O alarme que quase acabou com tudo
  FATE.alarme = { name: 'Alarme falso', ok: () => true, ask: () => ({ kind: 'Três da manhã', title: 'Cinco pontos na tela', text: 'O radar jura que são foguetes. Quem está de plantão jura que o radar bebeu. Há quatro minutos para decidir.', opts: [O('esperar', 'Esperar', 'Quem começaria o fim do mundo com só cinco?', { curio: .8, milit: -.3 }, { stab: -3, happy: 2 }, { sure: 1 }), O('atirar', 'Responder', 'O manual não fala em dúvida.', { milit: 1, liberty: -.4 }, { stab: 4, happy: -8 }, { sure: 1 })] }), act(s, p, o) { const pl = s.planet, f = pl.foe(s); if (o.act === 'atirar' && f && armed(s)) return pl.bomb(s, f, pl.get(s, f)); s.log('good', 'Eram gansos. Cinco gansos. Quem estava de plantão ganhou uma folga e nenhum monumento.', s.S.cx, s.S.cy); s.emit('egg', { t: 'Eram gansos', text: 'Cinco gansos, voando em formação. O mundo quase acabou e foi dormir sem saber.' }); } };

  /* ---------- estranhezas ----------
     Uma vez por mundo, sem aviso e sem explicação */
  const EGGS = [
    { id: 'circulos', e: [1, 9], ok: s => s.count('farm') > 3, t: 'Círculos na plantação', d: 'O trigo amanheceu deitado em círculos perfeitos. No meio, um bilhete: “desculpem, era só para manobrar”.', eff: { know: 40, happy: 3 }, fx: 'circulos' },
    { id: 'monolito', e: [0, 1], t: 'Uma pedra lisa demais', d: 'Preta, reta e mais alta que todos. Ninguém a viu chegar. Quem encostou nela passou a tarde batendo um osso no outro, pensativo.', eff: { knowPct: .5 } },
    { id: 'gato', e: [6, 9], t: 'O gato prefeito', d: 'Um erro na cédula elegeu um gato. Ele dorme em todas as reuniões, e nunca se resolveu tanta coisa.', eff: { happy: 9, ills: { corrup: -6 } } },
    { id: 'tempo', e: [3, 8], t: 'Em que ano estamos?', d: 'Alguém de roupas estranhas fez essa pergunta na praça, ouviu a resposta, disse “ufa, ainda dá tempo” e sumiu na esquina.', eff: { know: 30, stab: -2 } },
    { id: 'baleia', e: [0, 9], ok: s => s.sea > 12, t: 'A baleia que canta', d: 'Ela passa uma vez por geração e canta quatro notas. Desta vez, o porto inteiro respondeu com as outras três.', eff: { happy: 7, vals: { eco: 3 } } },
    { id: 'patos', e: [3, 9], t: 'O desfile dos patos', d: 'Uma pata e onze filhotes atravessaram a avenida. Dois exércitos, uma procissão e um cobrador de impostos esperaram a vez.', eff: { happy: 6 } },
    { id: 'torradeira', e: [8, 9], t: 'A torradeira profeta', d: 'Ela queima no pão o tempo de amanhã. Acerta mais que o instituto, que agora a consulta em segredo.', eff: { know: 80, happy: 4 } },
    { id: 'jogo', e: [8, 9], t: 'Um povo muito pequeno', d: 'Uma estudante criou no computador um mundinho com gente minúscula, que cresce sozinha. À noite ela olhou para o teto e acenou, por via das dúvidas.', eff: { know: 120, vals: { curio: 4 } } },
    { id: 'dragao', e: [3, 5], t: 'Uma sombra com asas', d: 'Passou sobre os telhados ao entardecer. Havia duzentas testemunhas e duzentas versões. Só concordam no tamanho.', eff: { happy: 4, dev: 4 }, fx: 'dragao' },
    { id: 'danca', e: [4, 5], t: 'A dança que não parava', d: 'Uma mulher começou a dançar na rua. No fim da semana eram quatrocentas pessoas. O governo contratou músicos, e não ajudou.', eff: { happy: 5, foodPct: -.08 } },
  ];

  ASK.fate = {
    decide(s, p) { const o = FATE[p.k].ask(s, p); for (const q of o.opts) { q.lock = q.lock || (q.sure ? null : s.optLack({ eff: q.eff, lean: q.l })); } return o; },
    choose(s, p, o) { s.applyEff(o.eff, FATE[p.k].name); s.log('gov', `${FATE[p.k].name}: ${o.t.toLowerCase()}.`, s.S.cx, s.S.cy); if (s.ok !== false && FATE[p.k].ok(s.planet, s, p)) FATE[p.k].act(s, p, o); },
  };
  const baseEvents = P.eventsTick;
  Object.assign(P, {
    initFate() { const S = this.S; S.fateAsk ||= []; S.zed ||= 0; if (S.pending?.type === 'fate' && !FATE[S.pending.k]) S.pending = null; },
    // Perdas do fim do mundo: sempre sobra gente para contar
    cull(f) { const n = this.S.people.length; return this.lose(Math.max(0, Math.min(n * f, n - KEEP))); },
    darken(m, k, why) { const S = this.S; S.eff.dark = Math.max(S.eff.dark || 0, m); S.mods = S.mods.filter(q => q.n !== why); S.mods.push({ n: why, mods: { food: -Math.round(k * 100) / 100, health: -Math.round(k * 24), happy: -Math.round(k * 20), birth: -.2 }, until: S.month + m }); },
    eventsTick() { const q = this.S.fateAsk; while (q.length && this.planet) { const p = q.shift(); if (!FATE[p.k]?.ok(this.planet, this, p)) continue; this.ask({ type: 'fate', ...p }); return true; } return baseEvents.call(this); },
  });

  Object.defineProperty(PP, 'now', { get() { return this.host.S.month; } });
  const baseMonth = PP.month, basePack = PP.pack, baseBomb = PP.bomb;
  Object.assign(PP, {
    initFate(f) { this.fate = { last: -9999, seen: {}, eggs: {}, doom: null, ...(f || {}) }; },
    pack() { return { ...basePack.call(this), fate: this.fate }; },
    askAll(p, who = this.sims) { for (const s of who) if (!s.S.fateAsk.some(q => q.k === p.k)) s.S.fateAsk.push({ ...p }); },
    // Notícia que todos ouvem, conheçam ou não quem a conta
    cry(k, t, text, d) { const h = this.host; h.log(k, `${t}. ${text}`, d?.x, d?.y, 1); h.emit('doom', { k, t, text, x: d?.x, y: d?.y }); },
    warm(v, ten) { for (const k in this.rel) { const r = this.rel[k]; if (r.st !== 'guerra') SS.bondShift(r, v, ten); } },
    truce(s) { for (const o of this.partners(s)) { const r = this.get(s, o), i = this.sims.indexOf(s) < this.sims.indexOf(o); if (r.st === 'guerra') { if (r.war) r.war.s = 0; this.peace(i ? s : o, i ? o : s); } SS.bondShift(this.get(s, o), 8, -12); } },
    // Contra quem um povo armado apontaria: um inimigo armado, se houver, ou quem mais o ameaça
    foe(s) { return this.partners(s).map(o => [o, this.get(s, o)]).filter(([o, r]) => o.S.people.length > KEEP && r.st !== 'alianca' && !this.sameUnion?.(s, o) && (r.st === 'guerra' || r.v < 10)).sort((a, b) => (b[1].st === 'guerra' ? 60 : 0) + (armed(b[0]) ? 30 : 0) - b[1].v - ((a[1].st === 'guerra' ? 60 : 0) + (armed(a[0]) ? 30 : 0) - a[1].v))[0]?.[0] || null; },
    crater(x, y, r) {
      const { w, rng, host } = this; for (let j = -r - 4; j <= r + 4; j++) for (let k = -r - 4; k <= r + 4; k++) { if (!w.inb(x + k, y + j)) continue; const i = w.i(x + k, y + j), q = Math.hypot(j, k) + rng.range(-.6, .6); if (w.terr[i] === T.VOID || w.isWater(i)) continue; if (q > r) { if (q < r + 3.5) host.ignite(i); continue; } const id = w.bld[i], s = id && this.sims.find(s => s.byId.has(id)), b = s && s.byId.get(id); if (b && b.t !== 'center') { s.removeBuilding(b); s.S.lost = (s.S.lost || 0) + 1; } if (w.bld[i]) continue; w.tree[i] = 0; w.road[i] = 0; w.res[i] = 0; w.setTerr(i, q > r * .76 ? T.HILL : T.DIRT); if (q < 2.4) { w.res[i] = R.ORE; w.amt[i] = 255; } w.mark(i); }
      const n = this.tribes.length; this.tribes = this.tribes.filter(t => this.far(x, y, t.x, t.y) > r + 2); if (this.tribes.length !== n) this.territory(); for (const s of this.sims) s.reach = null;
    },
    begin(k, o) { const D = DOOMS[k], f = this.fate; if (!D || f.doom) return false; const d = D.start(this, o); if (!d) return false; f.doom = { k, m: this.now, ...d }; f.seen[k] = (f.seen[k] || 0) + 1; f.last = this.now; for (const s of this.sims) { s.S.zact = s.S.ufo = null; s.S.hide = s.S.hide2 = 0; } D.open(this, f.doom); this.host.emit('fate'); return true; },
    close(d, k, t, text) { this.fate.doom = null; this.fate.last = this.now; this.fate.hope = this.now; this.cry(k, t, text, d); for (const s of this.sims) { s.computeMods(); s.stats(); s.assignHomes(); } this.host.emit('fate'); },
    month() { baseMonth.call(this); this.fateMonth(); },
    fateMonth() {
      const f = this.fate, d = f.doom, h = this.host; if (d) DOOMS[d.k].month(this, d); if (this.now % 12 !== 7) return; const lead = this.lead(), rng = this.rng;
      if (h.S.disasters && !f.doom && this.now > 840 && this.now - f.last > GAP && this.sims.some(s => s.S.people.length > 60)) { const p = .0003 * h.S.disasters / 50, l = ['astro', 'mortos', 'luzes', 'colheita'].filter(k => lead >= DOOMS[k].era && !f.seen[k]); if (l.length && rng.chance(p * l.length)) this.begin(rng.pick(l)); }
      if (!f.doom && !f.alarm) { const l = this.sims.filter(s => armed(s) && this.partners(s).some(o => armed(o) && this.get(s, o).ten > 62)); if (l.length > 1 && rng.chance(.02)) { f.alarm = 1; this.askAll({ k: 'alarme' }, [l.includes(h) ? h : rng.pick(l)]); } }
      if (rng.chance(.011)) { const e = rng.pick(EGGS); if (!f.eggs[e.id] && h.S.era >= e.e[0] && h.S.era <= e.e[1] && h.S.people.length > 10 && (!e.ok || e.ok(h))) this.egg(e); }
    },
    lead() { return Math.max(...this.sims.map(s => s.S.era)); },
    egg(e) { const h = this.host; this.fate.eggs[e.id] = this.now; const ok = h.ok; h.ok = null; h.applyEff({ ...e.eff }, e.t); h.ok = ok; let x = h.S.cx, y = h.S.cy; if (e.fx === 'circulos') { const b = h.S.blds.find(b => b.t === 'farm' && !b.gone); if (b) { x = b.x; y = b.y; } } h.log('info', `${e.t}. ${e.d}`, x, y); h.emit('egg', { t: e.t, text: e.d, x, y }); if (e.fx) h.emit('fx', { id: e.fx, x, y, good: true }); },
    // Uma bomba, quando há mais de um arsenal, raramente fica sozinha
    bomb(by, on, r) { baseBomb.call(this, by, on, r); const d = this.fate.doom; if (!d && this.sims.filter(armed).length > 1 && this.rng.chance(.6)) this.begin('clarao', { by: by.S.tag, on: on.S.tag }); },
    // Só no Sandbox: chamar o fim, ou uma estranheza
    unleash(k) {
      const h = this.host; if (!h.S.free || h.S.over || h.S.pending || this.fate.doom) return false; if (k === 'estranho') { const l = EGGS.filter(e => h.S.era >= e.e[0] && h.S.era <= e.e[1] && (!e.ok || e.ok(h))), n = l.filter(e => !this.fate.eggs[e.id]); if (!l.length) return false; this.egg(this.rng.pick(n.length ? n : l)); return true; }
      if (k !== 'clarao') return this.begin(k); const l = this.sims.filter(s => s.S.era >= 7).sort((a, b) => b.S.era - a.S.era), a = l[0], b = a && (this.foe(a) || this.partners(a)[0]); if (!b) return false; for (const s of [a, b]) if (s.S.era >= 7) { s.S.techs.atomica ??= s.S.month; s.S.flags.noNuke = 0; } const x = this.get(a, b); x.v = Math.min(x.v, -60); if (!this.begin('clarao', { by: a.S.tag, on: b.S.tag })) return false; this.bomb(a, b, x); return true;
    },
  });
  Object.assign(SS, { DOOMS, EGGS });
})();
