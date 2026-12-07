/* Testes da simulação, sem navegador. Uso:
     node tests/sim.test.js            -> verificações
     node tests/sim.test.js balance    -> relatório de balanceamento por semente e perfil */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
for (const f of ['util', 'data', 'society', 'rules', 'world', 'geo', 'branches', 'sim', 'events', 'planet', 'faith', 'hunt', 'army', 'economy', 'watch']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', 'js', f + '.js'), 'utf8'), { filename: f + '.js' });
const SS = globalThis.SS;

function make(seed, preset = 0, wo = {}, extra = {}) {
  const opts = { ...SS.WORLD_DEFAULTS, seed, ...wo }, w = SS.World.generate(opts), site = w.bestSite();
  assert(site, 'sem local inicial: ' + JSON.stringify(opts));
  return new SS.Sim(w, { seed, site, vals: SS.PRESETS[preset].vals, tend: SS.PRESETS[preset].tend, worldOpts: opts, auto: true, disasters: wo.disasters ?? 50, ...extra });
}
function run(sim, years) { for (let i = 0; i < years * 48 && sim.S.over !== 'extinto' && !sim.S.pending; i++) sim.tick(); return sim; }
function check(sim) {
  const { S, w } = sim, ok = (v, n) => assert(Number.isFinite(v), n + ' inválido: ' + v);
  for (const r in S.stock) { ok(S.stock[r], r); assert(S.stock[r] >= 0, r + ' negativo'); }
  for (const k of ['happy', 'stab', 'health']) { ok(S[k], k); assert(S[k] >= 0 && S[k] <= 100, k); }
  ok(S.climate, 'clima'); ok(S.cal, 'calendário'); for (const k in S.ills) { ok(S.ills[k], k); assert(S.ills[k] >= 0 && S.ills[k] <= 100); } ok(S.know, 'know');
  const seen = new Set(); for (const b of S.blds) for (let y = 0; y < SS.BLD[b.t].size; y++) for (let x = 0; x < SS.BLD[b.t].size; x++) { const i = w.i(b.x + x, b.y + y); assert(!seen.has(i), 'prédios sobrepostos'); seen.add(i); assert.strictEqual(w.bld[i], b.id); }
  for (let i = 0; i < w.n; i++) if (w.bld[i]) assert(sim.byId.has(w.bld[i]), 'prédio fantasma');
}

if (process.argv[2] === 'balance') {
  const years = +process.argv[3] || 400;
  for (let p = 0; p < SS.PRESETS.length; p++) for (const seed of ['a1', 'b2', 'c3']) {
    const t = Date.now(), s = run(make(seed, p), years), S = s.S;
    console.log(`${SS.PRESETS[p].name.padEnd(18)} ${seed} ciclo ${String(s.year).padStart(3)} ${s.date.padStart(12)} [${S.path}] era ${S.era} pop ${String(S.people.length).padStart(3)} (pico ${S.peak}) alegria ${S.happy | 0} estab ${S.stab | 0} saúde ${S.health | 0} pol ${s.st.poll.toFixed(0)} desmat ${(s.st.deforest * 100).toFixed(0)}% clima ${S.climate.toFixed(1)} | eras ${S.eraStart.map(m => SS.fmtYear(s.dateOf(m))).join(', ')} | nave ${S.flags.launched ? SS.fmtYear(s.dateOf(S.flags.launchMonth)) + ' (ciclo ' + Math.round(S.flags.launchMonth / 12) + ')' : (S.ship * 100).toFixed(0) + '%'} | ${Object.values(S.disCount).reduce((a, b) => a + b, 0)} desastres, ${S.lost || 0} perdas | mazelas ${Object.values(S.ills).map(x => Math.round(x)).join('/')} q ${S.q.toFixed(2)}${S.alien ? ' ALIEN' : ''} | ${S.govHist.map(g => g.g).join('>')} | ${Date.now() - t}ms`);
  }
} else {
  let n = 0; const test = (name, f) => { f(); n++; console.log('ok  ' + name); };
  test('a mesma semente gera o mesmo mundo e a mesma história', () => {
    const a = run(make('igual'), 60), b = run(make('igual'), 60); assert.deepStrictEqual([...a.w.terr], [...b.w.terr]); assert.strictEqual(JSON.stringify(a.S), JSON.stringify(b.S));
  });
  test('todos os formatos e extremos de mapa têm lugar para começar', () => {
    for (const shape of ['continente', 'continentes', 'arquipelago', 'pangeia', 'lagos', 'costa']) for (const size of ['pequeno', 'grande']) for (const o of [{}, { water: 70 }, { temp: 0, rain: 0 }, { temp: 100, rain: 100, mount: 100 }, { trees: 0, res: 5 }]) { const w = SS.World.generate({ seed: shape + size, shape, size, ...o }); assert(w.bestSite(), shape + size + JSON.stringify(o)); }
  });
  test('o estado continua válido ao longo de 250 anos', () => { for (let p = 0; p < SS.PRESETS.length; p++) { const s = make('inv' + p, p); for (let k = 0; k < 10; k++) { run(s, 25); check(s); } } });
  test('salvar e carregar continua a mesma história', () => {
    const a = run(make('salva'), 80), b = SS.Sim.load(a.serialize()); check(b); run(b, 40); check(b); assert(b.year > 100);
    const c = make('salva2', 2); run(c, 150); assert(c.S.era >= 6); const d = SS.Sim.load(c.serialize()); assert(Number.isFinite(d.energy.ratio)); d.risks(); d.stats(); run(d, 5); check(d);
    assert.throws(() => SS.Sim.load('{"v":99}'));
  });
  test('o jogo pausa na decisão e retoma após a escolha', () => {
    const s = make('dec', 0, {}, { auto: false }); run(s, 10); assert(s.S.pending); const d = s.decision(); assert(d.opts.filter(o => !o.more).length >= 4); assert(Math.abs(d.opts.reduce((a, o) => a + o.lean, 0) - 1) < 1e-9);
    assert.strictEqual(s.tick(), false); const g = d.opts[1].gov; s.choose(1); assert.strictEqual(s.S.gov, g); assert.strictEqual(s.tick(), true);
  });
  test('todos os dilemas e opções aplicam sem erro', () => { for (const d of [...SS.DILEMMAS, null]) for (let i = 0; i < (d || SS.DESTINY).opts.length; i++) { const s = make('dil', 0, { size: 'pequeno' }, { auto: false }); s.S.pending = d ? { type: 'dil', id: d.id } : { type: 'destiny' }; s.choose(i); run(s, 1); check(s); } });
  test('todos os desastres e poderes aplicam sem erro', () => {
    for (const id of [...Object.keys(SS.DIS_NAME), 'chuva', 'fartura', 'floresta', 'inspirar', 'visitantes']) { const s = run(make('dis'), 60); s.risks(); s.S.free = true; if (id === 'nuclear') { const p = s.findSpot('nuclear'); s.addBuilding('nuclear', p.x, p.y, true); } s.power(id, s.S.cx + 3, s.S.cy + 3); check(s); run(s, 3); check(s); }
  });
  test('desmatar aumenta o risco de deslizamento, enchente e desertificação', () => {
    const s = run(make('mata'), 5), p = id => s.risks().find(r => r.id === id)?.p || 0, a = ['enchente', 'deserto'].map(p); s.w.tree.fill(0); s.treeNow = 0; s.stats(); const b = ['enchente', 'deserto'].map(p); a.forEach((v, i) => assert(b[i] > v));
  });
  test('desastres desligados não acontecem', () => { const s = run(make('calmo', 0, { disasters: 0 }), 150); assert.deepStrictEqual(s.S.disCount, {}); });
  test('todos os governos e caminhos funcionam', () => {
    for (const g of Object.values(SS.GOVS)) { const s = make('gov', 0, { size: 'pequeno' }, { auto: false }); s.S.era = g.min; s.S.gov = 'bando'; if (g.id === 'bando') continue; s.ask({ type: 'gov', era: g.min }); const o = s.decision().opts.find(o => o.gov === g.id); assert(o, g.id + ' não aparece'); if (o.lock) { s.choose(o.i); assert.notStrictEqual(s.S.gov, g.id, 'governo travado foi aceito'); s.S.pending = null; s.S.gov = g.id; s.computeMods(); } else { s.choose(o.i); assert.strictEqual(s.S.gov, g.id); } run(s, 1); check(s); }
    for (const p of Object.values(SS.PATHS)) { const s = run(make('cam', 2), 30); s.S.era = Math.max(4, p.from); s.S.path = p.id; s.S.pending = null; run(s, 4); check(s); assert(s.eraName()); }
  });
  test('o calendário só anda para a frente e respeita a história', () => {
    const s = make('cal'); s.S.visit = { rel: 'partida', m: 0 }; /* sem visitantes, que aceleram a história */ let c = s.S.cal; for (let i = 0; i < 48 * 150; i++) { s.tick(); assert(s.S.cal >= c); c = s.S.cal; } for (let e = 1; e < s.S.eraStart.length; e++) assert(s.dateOf(s.S.eraStart[e]) > SS.HIST[e] - (e < 4 ? 1500 : 2500), 'era ' + e + ' cedo demais');
  });
  test('a destruição respeita o teto e o material', () => {
    const s = run(make('des'), 110); for (const id of ['terremoto', 'tempestade', 'enchente', 'meteoro', 'tsunami', 'vulcao', 'motim']) { s.S.loss = 0; s.fire.clear(); const cap = s.wreckCap(id), b = s.S.lost || 0; s.risks(); s.strike(id, { x: s.S.cx, y: s.S.cy }, {}); assert((s.S.lost || 0) - b <= cap, id); check(s); }
    assert(s.wreckChance({ t: 'house', lv: 0 }, 'tempestade') > s.wreckChance({ t: 'house', lv: 7 }, 'tempestade') * 3); assert(s.count('house') >= 2);
  });
  test('mundos salvos na versão 1 ainda abrem', () => {
    const a = run(make('velho'), 70), o = JSON.parse(a.serialize()); o.v = 1; for (const k of ['path', 'ills', 'tend', 'q', 'cal', 'cal0', 'scale', 'cals', 'alien', 'loss', 'lastReform', 'pendPath']) delete o.S[k]; const b = SS.Sim.load(JSON.stringify(o)); run(b, 20); check(b);
  });
  test('um povo equilibrado num bom lugar raramente se extingue cedo', () => { let x = 0; for (let k = 0; k < 60; k++) if (run(make('b2', 0, {}, { seed: 'b2' + k }), 40).S.over) x++; assert(x <= 2, x + ' de 60 extintos'); });
  test('planeta esférico e Terra plana geram mundos jogáveis em todos os tamanhos', () => {
    for (const form of ['esfera', 'plana']) for (const size of ['pequeno', 'medio', 'grande']) for (const shape of ['continente', 'arquipelago', 'pangeia', 'lagos', 'costa']) { const w = SS.World.generate({ seed: form + shape, form, size, shape }); assert.strictEqual(w.W, { pequeno: 64, medio: 96, grande: 128 }[size]); assert(w.bestSite(), form + size + shape); if (form === 'plana') assert.strictEqual(w.terr[0], SS.T.VOID); }
    for (const form of ['esfera', 'plana']) for (const size of ['pequeno', 'grande']) { const s = make('pl' + size, 0, { form, size }); for (let k = 0; k < 5; k++) { run(s, 40); check(s); } const b = SS.Sim.load(s.serialize()); assert.strictEqual(b.w.form, form); run(b, 5); check(b); b.S.free = true; for (const id of Object.keys(SS.DIS_NAME)) { b.risks(); b.power(id, 2, 2); b.power(id, b.S.cx + 4, b.S.cy); run(b, 1); check(b); } if (form === 'plana') assert.strictEqual(b.w.terr[0], SS.T.VOID); }
  });
  test('no planeta esférico dá para atravessar a emenda do mapa, e as bordas combinam', () => {
    const w = SS.World.generate({ seed: 'volta', form: 'esfera' }); w.terr.fill(SS.T.GRASS); w.tree.fill(0); const p = w.path(2, 40, w.W - 3, 40); assert(p && p.length <= 6, 'caminho de ' + p?.length); w.form = 'regional'; w.wrap = false; assert(w.path(2, 40, w.W - 3, 40, { cap: 99999 }).length > 60);
    let seam = 0, mid = 0; for (let k = 0; k < 12; k++) { const g = SS.World.generate({ seed: 'em' + k, form: 'esfera' }); for (let y = 8; y < g.H - 8; y++) { const q = (a, b) => g.terr[y * g.W + a] <= 1 !== g.terr[y * g.W + b] <= 1; seam += q(0, g.W - 1); for (let x = 1; x < g.W; x++) mid += q(x, x - 1) / (g.W - 1); } } assert(seam < mid * 2.5 + 12, 'emenda ' + seam + ' vs ' + mid);
  });
  test('descobertas, eras, barcos, estradas e consertos gastam materiais', () => {
    const s = make('custo', 0, {}, { auto: true }); run(s, 1); for (const id in SS.TECHS) assert(Object.keys(s.techMat(id)).length, id + ' é de graça');
    s.S.research = 'ferramentas'; s.S.know = 999; s.S.stock.stone = 0; s.researchTick(); assert(s.S.techs.ferramentas == null, 'descobriu sem pedra'); s.S.stock.stone = 50; s.researchTick(); assert(s.S.techs.ferramentas != null); assert(s.S.stock.stone < 50);
    run(s, 60); const b = s.active('house')[0]; b.hp = 40; for (const r in s.S.stock) s.S.stock[r] = 0; s.n.builder = 9; s.construct(); assert.strictEqual(b.hp, 40, 'consertou sem material');
  });
  test('nada é descoberto ou escolhido sem os pré-requisitos', () => {
    for (let p = 0; p < 6; p++) { const s = make('req' + p, p); s.on((t, e) => { if (t === 'tech') for (const r of e.t.req || []) assert(s.S.techs[r] != null, e.t.id + ' sem ' + r); }); run(s, 160); }
    const s = make('req', 0, {}, { auto: false }); s.S.era = 6; s.S.gov = 'anciaos'; s.S.vals.coop = 10; s.ask({ type: 'gov', era: 6 }); const o = s.decision().opts.find(o => o.gov === 'anarquia'); assert(o.lock); s.choose(o.i); assert(s.S.pending, 'aceitou opção travada');
    s.S.stock.wood = 0; s.S.pending = { type: 'dil', id: 'redondo' }; assert(s.decision().opts[0].lock); for (const d of SS.DILEMMAS) { s.S.pending = { type: 'dil', id: d.id }; assert(s.decision().opts.some(o => !o.lock), d.id + ' sem saída'); }
  });
  test('água funda só com barcos', () => {
    const s = make('mar', 0, { shape: 'continentes' }), w = s.w; s.S.boats = []; s.explore(); let deep = 0; for (let i = 0; i < w.n; i++) if (w.terr[i] === SS.T.DEEP) { assert(!s.reach[i]); assert.strictEqual(w.stepCost(i), -1); deep++; } assert(deep);
    const a = s.reach.reduce((x, y) => x + y, 0); s.S.boats = [{ k: 3, m: s.S.month }]; s.explore(); assert(s.reach.reduce((x, y) => x + y, 0) > a); const i = w.sail.indexOf(1); assert(w.stepCost(i) > 0); assert.strictEqual(w.stepCost(i, true), -1, 'estrada no mar fundo');
  });
  test('o povo segue o recurso fácil sem abandonar os outros', () => {
    const mk = (wood, stone) => { const s = make('facil', 0, { size: 'pequeno' }); s.w.tree.fill(0); for (let i = 0; i < s.w.n; i++) if (s.w.res[i] === 2) s.w.res[i] = 0; for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) { const i = s.w.i(s.S.cx + x, s.S.cy + y); if (s.w.terr[i] < 2 || s.w.bld[i]) continue; if (wood && x < 0) s.w.tree[i] = 3; if (stone && x > 3) { s.w.res[i] = 2; s.w.amt[i] = 200; } if (!wood && x === -7) s.w.tree[i] = 1; if (!stone && x === 7 && y % 3 === 0) { s.w.res[i] = 2; s.w.amt[i] = 60; } } for (let i = 0; i < 30; i++) s.addPerson(25); s.S.stock = { food: 900, wood: 10, stone: 10, metal: 0 }; s.S.trees0 = s.localTrees() || 1; s.surveySites(); s.assignJobs(); return s; };
    const a = mk(1, 0), b = mk(0, 1); assert(a.pull.wood > b.pull.wood); assert(b.pull.stone > a.pull.stone); assert(a.n.lumber / (a.n.mason || 1) > b.n.lumber / (b.n.mason || 1)); assert(a.n.mason > 0 && b.n.lumber > 0, 'abandonou um recurso');
  });
  test('escolhas e modo de vida mudam os números do povo', () => {
    const s = make('vida', 0, {}, { auto: false }), v = { ...s.S.vals }; s.S.pending = { type: 'dil', id: 'arvore' }; s.choose(0); assert(s.S.vals.eco > v.eco); assert(s.S.vlog.some(l => l.k === 'eco' && l.r)); s.S.auto = true; run(s, 120); assert(Object.keys(v).some(k => Math.abs(s.S.vals[k] - v[k]) > 5)); assert(s.whyVal.coop.length);
  });
  test('vários continentes e mapa gigante', () => {
    for (const form of ['regional', 'esfera', 'plana']) for (let k = 0; k < 3; k++) { const w = SS.World.generate({ seed: 'cont' + k, shape: 'continentes', form, size: 'grande' }), seen = new Uint8Array(w.n); let big = 0; for (let i = 0; i < w.n; i++) if (!seen[i] && w.terr[i] > 1 && w.terr[i] < 10) { const q = [i]; seen[i] = 1; for (let h = 0; h < q.length; h++) { const c = q[h]; for (const [dx, dy] of SS.D4) if (w.inb(c % w.W + dx, (c / w.W | 0) + dy)) { const j = w.i(c % w.W + dx, (c / w.W | 0) + dy); if (!seen[j] && w.terr[j] > 1 && w.terr[j] !== 11) { seen[j] = 1; q.push(j); } } } if (q.length > 350) big++; } assert(big >= 2, form + k + ': ' + big + ' continentes'); }
    const s = make('gig', 0, { size: 'gigante', shape: 'continentes' }); assert.strictEqual(s.w.W, 256); run(s, 60); check(s); const str = s.serialize(); assert(str.length < 4.2e6, 'save de ' + str.length); check(SS.Sim.load(str));
  });
  test('toda semente segue regras geográficas', () => {
    const sig = new Set(); let shadow = 0, pairs = 0, oreM = 0, oreN = 0;
    for (const form of ['regional', 'esfera', 'plana']) for (let k = 0; k < 8; k++) {
      const o = { seed: 'geo' + k, form, size: 'grande', shape: ['continente', 'continentes', 'pangeia', 'costa'][k % 4] }, w = SS.World.generate(o), b = SS.World.generate(o); assert.deepStrictEqual(w.terr, b.terr); sig.add(form + w.terr.slice(3000, 9000).join(''));
      // rios: seguindo a correnteza, todo rio chega ao mar
      for (const r of w.riverTiles) { let c = r, n = 0; while (w.flowTo[c] >= 0 && n++ < w.n) c = w.flowTo[c]; assert(w.terr[c] <= 1, 'rio sem foz'); }
      // clima: perto do equador é mais quente que nos polos
      let hot = 0, hn = 0, cold = 0, cn = 0; for (let i = 0; i < w.n; i++) { if (w.terr[i] === 11) continue; const la = form === 'regional' ? (i / w.W | 0) / w.H : w.place(i % w.W, i / w.W | 0).lat; if (la > .8) { hot += w.temp[i]; hn++; } if (la < .2) { cold += w.temp[i]; cn++; } } assert(hot / hn > cold / cn + 60, form + ' sem clima');
      let wat = 0, tot = 0; for (let i = 0; i < w.n; i++) if (w.terr[i] !== 11) { tot++; if (w.terr[i] <= 1) wat++; } assert(wat / tot > .3 && wat / tot < .68, form + ' água ' + wat / tot);
      // mar fundo não encosta na terra firme
      let bad = 0; for (let i = 0; i < w.n; i++) if (w.terr[i] === 0) for (const [a, c] of SS.D4) if (w.inb(i % w.W + a, (i / w.W | 0) + c)) { const t = w.terr[w.i(i % w.W + a, (i / w.W | 0) + c)]; if (t > 1 && t < 7) bad++; } assert(bad < w.W * .6, 'costa abrupta ' + bad);
    }
    assert.strictEqual(sig.size, 24, 'sementes repetiram mapas');
  });
  test('poderes e escolhas sem requisito só existem no Sandbox', () => {
    { const o = JSON.parse(make('velhoS', 0, { size: 'pequeno' }, { free: true }).serialize()); assert.strictEqual(SS.Sim.load(JSON.stringify(o)).S.free, true, 'Sandbox perdeu os poderes'); delete o.S.free; assert.strictEqual(SS.Sim.load(JSON.stringify(o)).S.free, false, 'mundo antigo abriu com poderes'); o.S.free = true; assert.strictEqual(SS.Sim.load(JSON.stringify(o)).S.free, false, 'mundo antigo já convertido abriu com poderes'); }
    const h = run(make('modo'), 20); const f = h.S.stock.food; assert.strictEqual(h.power('fartura', h.S.cx, h.S.cy), false); assert.strictEqual(h.S.stock.food, f); assert.strictEqual(h.visitNow('ovni'), false); assert.strictEqual(h.power('meteoro', h.S.cx, h.S.cy), false);
    const s = make('modo', 0, {}, { auto: false, free: true }); s.S.era = 6; s.ask({ type: 'gov', era: 6 }); const o = s.decision().opts.find(o => o.note); assert(o && !o.lock); s.choose(o.i); assert.strictEqual(s.S.gov, o.gov); assert.strictEqual(s.power('fartura', s.S.cx, s.S.cy), true);
  });
  test('vulcões existem no mapa, e só eles entram em erupção', () => {
    let v = 0; for (let k = 0; k < 10; k++) { const w = SS.World.generate({ seed: 'vu' + k }); v += w.volc.length; for (const i of w.volc) assert.strictEqual(w.terr[i], SS.T.PEAK); } assert(v > 6, 'só ' + v + ' vulcões');
    const s = run(make('vu1'), 20); s.w.volc = []; s.geo = null; assert(!s.risks().some(r => r.id === 'vulcao')); assert.strictEqual(s.strike('vulcao', null, {}), false); let X, Y; for (let r = 4; r < 20 && !X; r++) { const i = s.w.i(s.S.cx + r, s.S.cy); if (s.w.terr[i] > 1 && s.w.terr[i] < 10 && !s.w.bld[i]) { X = s.S.cx + r; Y = s.S.cy; } } assert(s.strike('vulcao', { x: X, y: Y }, {})); assert(s.w.volc.includes(s.w.i(X, Y))); s.geo = null; assert(s.risks().some(r => r.id === 'vulcao')); const b = SS.Sim.load(s.serialize()); assert.deepStrictEqual(b.w.volc, s.w.volc);
  });
  test('sem ciência, um fenômeno vira mito e pode virar crença', () => {
    const s = run(make('mito'), 12); s.S.beliefs = {}; s.S.rel.gods = []; s.S.auto = false; s.S.pending = null; delete s.S.techs.metodo; let k = 0; while (!s.S.pendMyth && k++ < 30) s.strike('terremoto', { x: s.S.cx, y: s.S.cy }, {}); assert(s.S.pendMyth); s.S.pending = { type: 'dil', id: 'mito_terremoto' }; const f = s.S.vals.faith; s.choose(0); assert(s.S.beliefs.terremoto); assert(s.S.vals.faith > f); assert(s.S.mods.some(m => m.n === SS.MYTHS.terremoto[0]));
    s.S.pendMyth = null; s.S.beliefs = {}; s.S.techs.metodo = 1; for (let i = 0; i < 12; i++) s.strike('terremoto', { x: s.S.cx, y: s.S.cy }, {}); assert(!s.S.pendMyth, 'mito depois da ciência');
  });
  test('gênios impulsionam a própria área e deixam legado', () => {
    for (const a of Object.keys(SS.AREAS)) { const s = run(make('ge' + a), 30), f = s.genius(false, a); assert(f); const q = Object.keys(SS.AREAS[a].now)[0]; assert(s.S.mods.some(m => m.fig === f.pid && m.mods[q] > 0)); s.farewell(f); assert(s.S.mods.some(m => m.n === 'Legado de ' + f.n)); assert(!s.S.mods.some(m => m.fig === f.pid)); check(s); } const s = run(make('poli'), 40); assert.strictEqual(s.genius(true).areas.length, 3);
  });
  test('figuras só surgem quando a sociedade caminha para elas', () => {
    const s = run(make('fig'), 40); s.S.era = 7; Object.assign(s.S.vals, { liberty: 80, milit: 15, coop: 70 }); for (const k in s.S.ills) s.S.ills[k] = 10; s.S.happy = 80; let w = s.figWeights(); assert(!w.odio && !w.ferro && !w.conquistador, JSON.stringify(w)); Object.assign(s.S.vals, { liberty: 25, milit: 75 }); s.S.ills.intol = 70; s.S.happy = 35; s.S.stab = 35; w = s.figWeights(); assert(w.odio > 1 && w.conquistador > 1 && !w.pacifista);
    for (const id of Object.keys(SS.FIG)) for (const i of [0, 1, 2]) { const q = run(make('fg', 0, { size: 'pequeno' }), 25); q.S.auto = false; q.S.era = Math.max(q.S.era, SS.FIG[id].min); q.S.pending = { type: 'fig', id, n: 'Ana', pid: q.S.people[3].id }; const d = q.decision(); if (d.opts[i].lock) continue; q.choose(i); assert(!q.S.pending); q.S.auto = true; run(q, 4); check(q); }
  });
  test('o rumo do contato depende da reação e da pontuação', () => {
    const tally = (good, react) => { const o = {}; for (let k = 0; k < 60; k++) { const s = make('al' + k, 0, { size: 'pequeno' }); run(s, 1); if (good) { s.S.happy = s.S.stab = s.S.health = 90; for (const i in s.S.ills) s.S.ills[i] = 5; } else { s.S.happy = s.S.stab = s.S.health = 22; for (const i in s.S.ills) s.S.ills[i] = 60; } s.S.auto = false; s.S.pending = { type: 'alien' }; const q = s.decision().opts.find(x => x.react === react); s.choose(q.i); o[s.S.visit.rel] = (o[s.S.visit.rel] || 0) + 1; check(s); } return o; };
    const a = tally(true, 'acolher'), b = tally(false, 'acolher'), c = tally(true, 'atacar'), d = tally(false, 'adorar'); assert((a.simbiose || 0) > (b.simbiose || 0) * 3 + 10, JSON.stringify([a, b])); assert((b.parasita || 0) > (a.parasita || 0)); assert((c.vitoria || 0) + (c.derrota || 0) > 30); assert(d.deuses > 15);
    let v = 0; for (let k = 0; k < 20; k++) if (run(make('raro' + k, 0, { size: 'pequeno' }), 250).S.visit) v++; assert(v <= 6, 'visitas demais: ' + v);
  });
  const world = (seed, wo = {}, ex = {}) => { const s = make(seed, 0, wo, ex), p = SS.Planet.populate(s); return p; }, go = (p, years) => { for (let i = 0; i < years * 48 && p.tick(); i++); return p; };
  const all = p => { const { w } = p, ids = new Map(); for (const s of p.sims) { for (const k of ['happy', 'stab', 'health']) assert(Number.isFinite(s.S[k]), k); for (const r in s.S.stock) assert(s.S.stock[r] >= 0 && Number.isFinite(s.S.stock[r]), r); for (const b of s.S.blds) { assert(!ids.has(b.id), 'id repetido'); ids.set(b.id, s); for (let y = 0; y < SS.BLD[b.t].size; y++) for (let x = 0; x < SS.BLD[b.t].size; x++) assert.strictEqual(w.bld[w.i(b.x + x, b.y + y)], b.id, 'prédios de povos diferentes se sobrepõem'); } } for (let i = 0; i < w.n; i++) if (w.bld[i]) assert(ids.has(w.bld[i]), 'prédio sem dono'); };
  test('a quantidade de povos acompanha o tamanho do mapa', () => { const c = {}; for (const size of ['pequeno', 'medio', 'grande', 'gigante']) { const p = world('qt', { size, shape: 'continentes' }); c[size] = p.sims.length; all(p); for (const a of p.sims) for (const b of p.sims) if (a !== b) assert(p.dist(a, b) > 15); } assert(c.pequeno >= 2 && c.pequeno <= c.medio && c.medio < c.grande && c.grande < c.gigante, JSON.stringify(c)); });
  test('vários povos dividem o mundo sem invadir o território alheio', () => {
    for (const form of ['regional', 'esfera', 'plana']) { const p = world('div' + form, { size: 'grande', form }); for (let k = 0; k < 6; k++) { go(p, 25); all(p); } assert(p.sims.length >= 2); assert(Object.keys(p.rel).length, 'ninguém se encontrou'); for (const s of p.sims) for (const b of s.S.blds) { const o = p.w.own[p.w.i(b.x, b.y)]; assert(!o || p.byTag(o), 'dono inexistente'); } const c = p.sims.map(s => s.S.cal); assert(c.every(x => Math.abs(x - c[0]) < 1e-6), 'calendários diferentes'); }
  });
  test('salvar e carregar guarda todos os povos e relações', () => { const p = go(world('sv', { size: 'grande' }), 70), q = SS.Sim.load(p.host.serialize()).planet; assert.strictEqual(q.sims.length, p.sims.length); assert.deepStrictEqual(q.rel, p.rel); go(q, 30); all(q); const g = go(world('svg', { size: 'gigante', shape: 'continentes' }), 60), str = g.host.serialize(); assert(str.length < 4.6e6, 'save de ' + str.length); });
  test('comércio, aliança, guerra, paz e absorção funcionam', () => {
    const p = go(world('gu', { size: 'grande' }, { auto: true }), 60), h = p.host, b = p.guests[0]; p.meet(h, b); p.set(h, b, 'comercio'); assert(p.mods(h).trade > 0); b.S.techs.vapor = 1; assert(p.learned(h, 'vapor') > 0); p.set(h, b, 'alianca'); assert(p.mods(h).defense > 0); p.declare(h, b, h, b); assert.strictEqual(p.get(h, b).st, 'guerra'); for (let i = 0; i < 3; i++) p.battle(h, b, p.get(h, b)); all(p); if (p.sims.includes(b)) { p.peace(h, b); assert.strictEqual(p.get(h, b).st, 'contato'); const n = h.S.blds.length; p.absorb(h, b); assert(!p.sims.includes(b)); assert(h.S.blds.length > n); } all(p); go(p, 10); all(p);
    const q = go(world('dp', { size: 'medio' }), 40), H = q.host; H.S.auto = false; H.S.pending = null; const B = q.guests[0]; for (const k of ['contato', 'comercio', 'alianca', 'paz', 'embaixada']) for (let i = 0; i < 5; i++) { q.meet(H, B); if (k === 'paz') q.declare(H, B, H, B); H.S.pending = { type: 'dip', k, w: B.S.tag }; const d = H.decision(); assert(d.opts.length); assert(d.opts.some(o => !o.lock), k + ' sem saída'); { const st = { ...H.S.stock }, vl = { ...H.S.vals }; for (const r in st) H.S.stock[r] = 0; for (const q of [0, 100]) { for (const x in vl) H.S.vals[x] = q; assert(H.decision().opts.some(o => !o.lock), k + ' sem saída num caso extremo'); } H.S.stock = st; H.S.vals = vl; } const o = d.opts[i]; if (!o || o.lock) { H.S.pending = null; continue; } H.choose(i); assert(!H.S.pending); all(q); }
  });
  test('vulcões distantes mudam a paisagem sem avisar', () => {
    const p = world('vd', { size: 'gigante', shape: 'continentes' }), w = p.w, h = p.host; p.sims = [h]; const i = w.volc.find(i => p.sims.every(s => p.far(i % w.W, i / w.W | 0, s.S.cx, s.S.cy) > 36)); assert(i != null, 'sem vulcão distante'); w.volc = [i]; const before = w.terr.slice(), n = h.S.log.length; let quiet = 0, loud = 0; h.on(t => { if (t === 'quiet') quiet++; if (t === 'fx' || t === 'log') loud++; }); p.rng.chance = () => true; p.volcanoes(); assert.strictEqual(quiet, 1); assert.strictEqual(loud, 0); assert.strictEqual(h.S.log.length, n); let d = 0; for (let q = 0; q < w.n; q++) if (w.terr[q] !== before[q]) { d++; assert(p.far(q % w.W, q / w.W | 0, i % w.W, i / w.W | 0) < 13); } assert(d > 8, 'nada mudou');
  });
  test('povo cercado não fica sem madeira para sempre', () => { const s = run(make('cerco', 1, { size: 'medio' }), 40), w = s.w; s.S.tag = 1; for (let i = 0; i < w.n; i++) if (Math.hypot(i % w.W - s.S.cx, (i / w.W | 0) - s.S.cy) > 22) w.own[i] = 2; s.S.trees0 = s.localTrees() * 5; s.S.stock.wood = 0; s.surveySites(); assert(s.sites.lumber.length > 0); run(s, 4); assert(s.S.stock.wood > 5, 'madeira ' + s.S.stock.wood); });
  test('cada caminho tem marcos próprios e só é interrompido por fusões que combinam', () => {
    for (const p of Object.values(SS.PATHS)) if (p.id !== 'classico') for (let e = p.from; e <= 9; e++) assert(SS.TECHS[p.id + '_' + e], p.id + ' sem marco na era ' + e);
    const s = run(make('cam2', 2), 60); s.S.auto = false; s.S.pending = null; s.S.era = 8; s.S.path = 'solar'; Object.assign(s.S.vals, { eco: 90, curio: 30, faith: 20, coop: 80 }); for (const i in s.S.ills) s.S.ills[i] = 10; assert.deepStrictEqual(s.pathOffers(), []); s.S.vals.curio = 80; s.S.health = 80; assert.deepStrictEqual(s.pathOffers(), ['jardim']); s.ask({ type: 'path' }); const d = s.decision(); assert.deepStrictEqual(d.opts.map(o => o.path), ['solar', 'jardim']); s.choose(1); assert.strictEqual(s.S.path, 'jardim'); assert.deepStrictEqual(s.pathOffers(), []); assert(s.eraNeeds); assert(s.techOptions().every(t => !t.path || t.path === 'jardim'));
    let asks = 0, games = 0; for (let k = 0; k < 18; k++) { const q = make('cm' + k, k % 6), f = q.ask; q.ask = function (p) { if (p.type === 'path' && !p.apoc) asks++; return f.call(this, p); }; run(q, 260); games++; check(q); } assert(asks <= games * 2.4, asks + ' propostas em ' + games + ' partidas');
  });
  test('escassez leva a negociar, lutar, partir ou definhar', () => {
    for (const act of ['trocar', 'lutar', 'partir', 'ficar']) { const p = go(world('fal', { size: 'grande' }), 60), h = p.host, b = p.guests[0]; h.S.auto = false; h.S.pending = null; h.S.dip = []; p.rel = {}; p.meet(h, b); p.get(h, b).v = 10; b.ease.wood = .9; b.S.stock.wood = 200; h.S.stock.wood = 0; h.S.pending = { type: 'falta', r: 'wood' }; const o = h.decision().opts.find(o => o.falta === act); assert(o); if (o.lock) { assert(act === 'partir'); continue; } const cx = h.S.cx, n = h.S.people.length; h.choose(o.i); assert(!h.S.pending); if (act === 'trocar') assert(h.S.stock.wood > 20 && !h.foreign(p.w.own.indexOf(b.S.tag))); if (act === 'lutar') assert.strictEqual(p.get(h, b).war.goal.r, 'wood'); if (act === 'partir') { assert(h.S.cx !== cx); assert(h.S.people.length < n); assert.strictEqual(h.active('center').length, 1); } all(p); h.S.auto = true; go(p, 25); all(p); }
    const s = run(make('seco', 0, { size: 'pequeno' }, { auto: true }), 30); s.w.tree.fill(0); s.w.res.fill(0); s.w.fert.fill(0); s.newHome = () => null; s.S.disasters = 0; const n = s.S.people.length; for (let i = 0; i < 48 * 60 && !s.S.over; i++) { if (i % 4 === 0) { s.w.tree.fill(0); s.S.fish = .03; } s.tick(); } assert(s.S.over || s.S.people.length < n * .7, 'não sentiu a escassez: ' + n + ' -> ' + s.S.people.length);
  });
  test('cada desastre estraga o que faz sentido', () => {
    const s = run(make('mat'), 5), c = (t, lv, id) => s.wreckChance({ t, lv }, id); assert(c('farm', 4, 'enchente') > .7); for (const [t, lv] of [['temple', 4], ['barracks', 5], ['monument', 3], ['house', 6], ['house', 7]]) assert.strictEqual(c(t, lv, 'enchente'), 0, t + lv + ' caiu com enchente'); assert(c('house', 1, 'enchente') > .3); assert.strictEqual(c('farm', 4, 'terremoto'), 0); assert(c('house', 2, 'terremoto') > c('house', 4, 'terremoto') * 2); assert(c('house', 0, 'tempestade') > c('temple', 4, 'tempestade') * 8); assert(c('house', 4, 'incendio') > c('temple', 4, 'incendio') * 5); assert.strictEqual(c('house', 3, 'seca'), 0); assert(c('farm', 3, 'praga') > 0);
    const q = run(make('mat2', 0, { size: 'medio' }), 110); for (const b of q.S.blds) b.lv = 5; q.S.loss = 0; const st = q.S.blds.filter(b => ['temple', 'barracks', 'monument', 'school', 'workshop'].includes(b.t)).map(b => [b, b.hp]); for (let i = 0; i < 6; i++) q.strike('enchente', { x: q.S.cx, y: q.S.cy }, {}); for (const [b, hp] of st) assert(b.hp > hp - 12 && !b.gone, 'enchente derrubou ' + b.t); check(q);
  });
  test('a população cresce em escala real', () => {
    const s = make('esc', 2); assert.strictEqual(s.people(), s.S.people.length); run(s, 170); assert(s.S.era >= 6); assert(s.people() > 50000, s.P()); assert(s.S.people.length < 600); assert(/mil|milh/.test(SS.fmtPop(3.2e6))); let p = 0; for (const h of s.S.hist) { assert(h[1] >= 0 && Number.isFinite(h[1])); p = Math.max(p, h[1]); } assert(p <= s.S.peak * 1.001); const o = JSON.parse(s.serialize()); delete o.S.mult; const b = SS.Sim.load(JSON.stringify(o)); assert(b.people() > 50000);
  });
  test('deuses formam panteões, fé única, Estado laico e tensões entre povos', () => {
    const s = run(make('fe'), 20), r = s.S.rel; r.gods = []; r.one = null; s.S.gov = 'anciaos'; s.S.era = 4; s.addGod('vulcao'); assert.strictEqual(s.faithForm(), 'Culto a uma divindade'); s.addGod('seca'); assert.strictEqual(s.faithForm(), 'Politeísmo'); s.applyEff({ one: 1 }); assert.strictEqual(s.faithForm(), 'Monoteísmo'); assert.strictEqual(r.gods.length, 1); s.applyEff({ many: 1 }); assert.strictEqual(s.faithForm(), 'Politeísmo');
    r.dev = 50; s.S.vals.faith = 90; s.S.techs.ritual = 1; assert(!s.faithLack('teocracia').length); s.applyEff({ state: 'laico' }); assert(s.laic()); assert(s.faithLack('teocracia').length, 'Estado laico aceitou teocracia fácil'); assert(s.faithFit('teocracia') < -.4); r.dev = 90; assert(!s.faithLack('teocracia').length);
    const p = go(world('fep', { size: 'grande' }), 30), a = p.host, b = p.guests[0]; for (const x of [a, b]) { x.S.rel = { gods: [], one: null, dev: 80, state: 'oficial', past: [] }; x.S.ills.fanat = 60; } a.addGod('vulcao'); b.addGod('seca'); a.S.rel.one = a.S.rel.gods[0].n; b.S.rel.one = b.S.rel.gods[0].n; const war = p.faithBond(a, b); assert(war < -.6); a.S.rel.one = b.S.rel.one = null; a.addGod('cometa'); b.addGod('aurora'); const poly = p.faithBond(a, b); assert(poly > war && poly < 0); b.addGod('x', a.S.rel.gods[0]); assert(p.faithBond(a, b) > 0);
    a.S.auto = false; a.S.pending = null; p.meet(a, b); for (const k of ['santa', 'sinc', 'embaixada']) for (let i = 0; i < 8; i++) { p.meet(a, b); a.S.pending = { type: 'dip', k, w: b.S.tag, g: { k: 'seca', n: 'Ubi' + i, by: b.S.name, m: 0 } }; const d = a.decision(); assert(d.opts.some(o => !o.lock)); if (!d.opts[i] || d.opts[i].lock) { a.S.pending = null; continue; } a.choose(i); all(p); } p.rel[p.key(a, b)] = { v: -50, st: 'contato', m: 0 }; p.declare(a, b, a, b); p.holyWar(a, b, a); p.get(a, b).war.s = 4; const n = b.S.rel.gods.length; p.peace(a, b); assert(b.S.rel.gods.length >= 1); a.S.auto = true; go(p, 20); all(p);
  });
  test('governo só muda por ideia conhecida, defensor, revolta, figura ou reforma', () => {
    const s = make('gv', 0, {}, { auto: true }), log = []; const f = s.ask; s.ask = function (p) { if (p.type === 'gov') log.push(p); return f.call(this, p); }; run(s, 230); assert(log.length >= 1 && log.length < 12, log.length + ' assembleias'); for (const p of log.slice(1)) assert(p.by || p.revolt || p.reform, 'assembleia sem motivo'); for (const p of log) if (p.by) assert(p.src && p.ids.length === 1);
    const q = run(make('gv2', 0, {}, { auto: false }), 2); q.S.pending = null; q.S.era = 3; q.S.techs = {}; q.S.ideas = {}; q.S.vals.liberty = 90; assert(!q.knowsGov('democracia_direta')); assert(q.govLack('democracia_direta')[0].includes('conhecer')); q.S.techs.filosofia = 1; assert(q.knowsGov('democracia_direta'));
  });
  test('dá para escolher quantos povos, até o limite do mapa', () => { const s = make('qp', 0, { size: 'grande' }), m = SS.Planet.count(s.w); assert(m > 3); assert.strictEqual(SS.Planet.populate(s, 1).sims.length, 1); assert.strictEqual(SS.Planet.populate(make('qp', 0, { size: 'grande' }), 3).sims.length, 3); assert(SS.Planet.populate(make('qp', 0, { size: 'grande' }), 99).sims.length <= m); });
  test('rio transborda, mar não: enchente e tsunami têm águas diferentes', () => {
    for (const form of ['regional', 'esfera', 'plana']) for (let k = 0; k < 4; k++) { const w = SS.World.generate({ seed: 'ag' + k, form, size: 'grande' }); let r = 0, s = 0; for (let i = 0; i < w.n; i++) { if (w.isRiver(i)) r++; if (w.isSea(i)) s++; assert(!(w.fresh[i] && w.terr[i] > 1)); } assert(s > r, 'sem mar'); for (const i of w.riverTiles) assert(w.isRiver(i)); const big = [...w.fresh]; w.fresh.fill(0); w.sortWater(true); let ok = 0; for (const i of w.riverTiles) if (w.fresh[i]) ok++; assert(!w.riverTiles.length || ok > w.riverTiles.length * .6, 'reconheceu ' + ok + ' de ' + w.riverTiles.length); }
    const mk = sea => { const s = run(make('cst', 0, { size: 'medio' }), 60), w = s.w; for (let i = 0; i < w.n; i++) if (w.terr[i] <= 1) { if (!w.road[i] && !w.bld[i]) w.terr[i] = 1; w.fresh[i] = sea ? 0 : 1; } s.surveySites(); return s; };
    const a = mk(true); assert.strictEqual(a.river, 0); assert(!a.risks().some(r => r.id === 'enchente'), 'risco de enchente só com mar'); assert.strictEqual(a.strike('enchente', null, {}), false); assert.strictEqual(a.strike('enchente', { x: a.S.cx, y: a.S.cy }, {}), false);
    const b = mk(false); assert(b.river > 5); assert(b.risks().some(r => r.id === 'enchente')); assert.strictEqual(b.strike('tsunami', null, {}), false); assert(b.strike('enchente', null, {})); check(b);
    const o = JSON.parse(b.serialize()); assert.deepStrictEqual(SS.Sim.load(JSON.stringify(o)).w.fresh, b.w.fresh); delete o.w.fresh; check(SS.Sim.load(JSON.stringify(o)));
  });
  test('manadas vivem no mapa, minguam com a caça e voltam com cuidado', () => {
    for (const form of ['regional', 'esfera', 'plana']) { const w = SS.World.generate({ ...SS.WORLD_DEFAULTS, seed: 'fa', form, size: 'grande' }); assert(w.herds.length > 20, form); for (const h of w.herds) assert(w.wildOk(w.i(h.x, h.y))); const q = SS.World.deserialize(JSON.parse(JSON.stringify(w.serialize()))); assert.strictEqual(q.herds.length, w.herds.length); for (let k = 0; k < 240; k++) w.faunaTick(new SS.Rng(k), {}); for (const h of w.herds) { assert(h.n > 0 && h.n <= SS.FAUNA[h.k].cap * 1.02); assert(w.inb(h.x, h.y)); } }
    let hunt = 0, food = 0; for (const k of [0, 1, 2, 3]) { const s = run(make('cz' + k, k), 4); hunt += s.S.hunt.got; food += s.eat; } assert(hunt > food * .2, 'caça sem peso na Pré-história: ' + hunt / food);
    const s = run(make('cz', 0), 6); s.S.auto = false; s.S.pending = null; s.surveyGame(); assert(s.herdsNear.length); const sum = () => s.herdsNear.reduce((a, x) => a + x.h.n, 0), a = sum(); s.huntTick(30, 6, 0); assert(sum() < a, 'caçar não gasta a manada'); s.applyEff({ hunt: 'sagrada' }); assert.strictEqual(s.game, 0); assert.strictEqual(s.huntYield(9, 4), 0); s.applyEff({ hunt: 'livre' }); assert(s.game > 0);
    for (const h of s.w.herds) h.n = 1; const n = s.w.herds.length; s.w.faunaTick(new SS.Rng(1), {}); assert(s.w.herds.length < n, 'manada vazia não some');
  });
  test('caça e guerra têm saberes próprios, que não travam as eras', () => {
    const br = Object.values(SS.TECHS).filter(t => t.branch); assert(br.length > 28); for (const t of br) { for (const r of t.req) { assert(SS.TECHS[r], t.id + ' pede ' + r); assert(SS.TECHS[r].era <= t.era, t.id + ' antes de ' + r); } } for (const u of Object.values(SS.UNITS)) { assert(!u.tech || SS.TECHS[u.tech].era <= u.era); assert(Object.keys(u.cost).length); }
    const s = run(make('ramo', 3), 130); assert(!s.eraSet().ts.some(t => t.branch)); assert(!s.techOptions().some(t => t.branch)); assert(br.filter(t => s.S.techs[t.id] != null).length >= 5, 'ninguém aprendeu a caçar ou lutar'); check(s); const o = JSON.parse(s.serialize()); delete o.S.hunt; delete o.S.br; delete o.S.army; delete o.w.herds; const q = SS.Sim.load(JSON.stringify(o)); run(q, 10); check(q);
  });
  test('tropas dependem da postura, das armas e das muralhas', () => {
    const p = go(world('ex', { size: 'grande' }), 90), h = p.host, b = p.guests.sort((x, y) => y.S.people.length - x.S.people.length)[0]; h.S.auto = false; h.S.pending = null; h.n.soldier = 10; h.S.army.kit = { clava: 10 }; const f0 = h.force(); h.S.army.kit = { fuzil: 10 }; assert(h.force() > f0 * 4); h.S.army.kit = { cavaleiro: 10 }; assert(h.force([{ k: 'besteiro', n: 5 }]) > h.force([{ k: 'falange', n: 5 }]));
    h.st.forts = 0; const d0 = p.defendPower(h, b); h.st.forts = 4; assert(p.defendPower(h, b) > d0 * 1.1); h.S.army.post = 'paz'; delete p.rel[p.key(h, b)]; for (const o of p.partners(h)) p.set(h, o, 'contato'); assert.strictEqual(h.troops(100), 0); h.S.army.post = 'exercito'; assert(h.troops(100) > 0); const x = p.deter(b, h); h.S.techs.atomica = 1; assert(p.deter(b, h) < x * .2);
    for (const k in SS.POST) { h.S.pending = { type: 'mil' }; const o = h.decision().opts.find(o => o.post === k); if (o.lock) continue; h.choose(o.i); assert.strictEqual(h.S.army.post, k); } h.S.army.last = h.S.month; assert.strictEqual(h.council(), false);
  });
  test('campanhas marcham, lutam, voltam e sobrevivem ao salvamento', () => {
    const p = go(world('cp', { size: 'grande' }, { auto: true }), 80), h = p.host, b = p.guests[0], i = () => p.camps.find(c => c.a === h.S.tag); p.camps = []; p.meet(h, b); p.declare(h, b, h, b); const c = p.march(h, b), r = p.route(c); assert(r.length > 4); const q = SS.Sim.load(h.serialize()).planet; assert.deepStrictEqual(q.camps, JSON.parse(JSON.stringify(p.camps))); let hit = 0; const B = p.battle; p.battle = function (...a) { if (a[3] === h) hit++; return B.apply(this, a); }; for (let k = 0; k < 48 * 4 && p.camps.includes(c); k++) p.tick(); assert(hit >= 1, 'a campanha não chegou'); assert(!p.camps.includes(c), 'a tropa não voltou'); all(p);
    if (p.sims.includes(b)) { if (p.get(h, b).st !== 'guerra') p.declare(h, b, h, b); const d = p.march(h, b); p.peace(h, b); p.campaigns(); assert(d.back, 'marchou depois da paz'); } go(p, 20); all(p);
  });
  test('a guerra mata, destrói, expulsa e deixa marcas', () => {
    const p = go(world('gm', { size: 'grande' }, { auto: true }), 90), h = p.host, b = p.guests.slice().sort((x, y) => y.S.people.length - x.S.people.length)[0]; if (p.get(h, b)?.st === 'guerra') p.peace(h, b); if (!p.get(h, b)) p.meet(h, b); p.declare(h, b, h, b); const r = p.get(h, b); h.n.soldier = 0; for (const q of h.S.people.filter(q => q.a > 200 && q.a < 700).slice(0, 14)) { q.j = 'soldier'; h.n.soldier++; } h.S.army.kit = { drone: 14 }; const n = b.S.people.length, d = b.S.died, f = b.S.blds.filter(q => !q.gone).length; p.absorb = () => {}; p.endWar = () => {}; p.battle(h, b, r, h); assert(r.war.s > 0, 'drones perderam'); assert(b.S.people.length < n * .97, 'ninguém morreu: ' + n + ' -> ' + b.S.people.length); assert(b.S.died - d >= b.S.mult, 'mortes fora de escala'); assert(b.S.blds.filter(q => !q.gone).length < f, 'nada destruído'); assert(b.S.mods.some(m => m.n === 'Terra arrasada')); assert(r.war.toll[b.S.tag][0] > 0 && r.war.toll[b.S.tag][1] > 0); assert(p.graves.length > 0);
    const l = h.S.log.length; p.peace(h, b); assert(h.S.log.slice(l).some(e => /O que a guerra custou/.test(e.t))); assert.strictEqual(p.deter(h, b), 0, 'sem trégua'); all(p); b.strike('bomba', null, { name: 'Bomba atômica' }); go(p, 6); all(p); assert.deepStrictEqual(SS.Sim.load(h.serialize()).planet.graves, p.graves);
  });
  test('a economia nasce por etapas, com moeda, preços e crises', () => {
    const s = make('ec', 4); assert.strictEqual(s.S.econ.st, 0); let last = 0; for (let k = 0; k < 14; k++) { run(s, 15); assert(s.S.econ.st >= last, 'voltou atrás'); last = s.S.econ.st; for (const v of [s.S.econ.gold, s.S.econ.gdp, s.S.econ.infl, ...Object.values(s.S.econ.price)]) assert(Number.isFinite(v)); check(s); } assert(last >= 3, 'parou na etapa ' + last); assert.strictEqual(s.S.econ.since.length, last + 1);
    const q = run(make('ec2', 0), 70); q.S.stock.wood = 400; q.S.stock.stone = 1; for (let k = 0; k < 30; k++) { q.S.stock.wood = 400; q.S.stock.stone = 1; q.econTick(); } assert(q.S.econ.price.stone / SS.ECON_BASE.stone > q.S.econ.price.wood / SS.ECON_BASE.wood * 2, 'escassez não encarece'); q.S.econ.st = 5; q.S.econ.until = 0; const t = q.M.trade; assert(q.econCrash()); q.computeMods(); assert(q.M.trade < t + .2); assert(q.S.econ.until > q.S.month);
    q.S.auto = false; for (const k in SS.POLICY) { q.S.econ.st = 8; q.S.pending = { type: 'eco' }; const o = q.decision().opts.find(o => o.pol === k); if (!o || o.lock) continue; q.choose(o.i); assert.strictEqual(q.S.econ.pol, k); } const o = JSON.parse(q.serialize()); delete o.S.econ; const z = SS.Sim.load(JSON.stringify(o)); run(z, 3); check(z);
  });
  test('comércio move mercadorias, e dinheiro vira motivo de guerra', () => {
    const p = go(world('cm', { size: 'grande' }, { auto: true }), 70), h = p.host, b = p.guests[0]; if (p.get(h, b)?.st === 'guerra') p.peace(h, b); p.meet(h, b); p.set(h, b, 'comercio'); const r = p.get(h, b); for (const s of [h, b]) { s.S.econ.st = 4; s.S.econ.gold = 100; s.S.econ.price = { ...SS.ECON_BASE }; s.S.econ.pol = 'costume'; } h.S.stock.wood = 120; b.S.stock.wood = 2; h.S.econ.price.wood = .5; b.S.econ.price.wood = 4; const w = h.S.stock.wood; p.exchange(h, b, r); assert(h.S.stock.wood < w && b.S.stock.wood > 2); assert(h.S.econ.gold > 100, 'não recebeu'); assert(r.tr > 0);
    r.debt = { by: b.S.tag, v: 1e4, m: -999 }; assert.strictEqual(p.motive(h, b, r), 'divida'); r.debt = null; p.embargo(b, h, r); assert.strictEqual(p.motive(h, b, r), 'tarifa'); p.econWar(h, b, 'tarifa'); assert.strictEqual(r.st, 'guerra'); r.war.s = 3; p.peace(h, b); assert(r.open && r.open.by === h.S.tag); assert.strictEqual(r.st, 'comercio');
    h.S.auto = false; for (const why in SS.ECON_WHY) for (let i = 0; i < 4; i++) { if (r.st === 'guerra') p.peace(h, b); h.S.pending = { type: 'dip', k: 'econ', w: b.S.tag, why }; const d = h.decision(); if (d.opts[i].lock) continue; h.choose(i); assert(!h.S.pending); } h.S.auto = true; if (r.st === 'guerra') p.peace(h, b); go(p, 15); all(p); let eco = 0; for (let k = 0; k < 4; k++) { const q = world('we' + k, { size: 'grande' }, { watch: true }), f = q.econWar; q.econWar = function (...a) { eco++; return f.apply(this, a); }; go(q, 170); all(q); } assert(eco > 1 && eco < 90, 'guerras por dinheiro: ' + eco);
  });
  test('observar: tudo é automático e o mundo sobrevive ao primeiro povo', () => {
    const p = world('ob', { size: 'grande' }, { watch: true, free: true }), h = p.host; assert(p.sims.every(s => s.S.watch && s.S.auto && !s.S.free)); go(p, 70); assert(!h.S.pending); assert.strictEqual(h.reform(), false); assert.strictEqual(h.council(), false); assert.strictEqual(h.econCouncil(), false); assert.strictEqual(p.embassy(p.guests[0].S.tag), false); assert.strictEqual(h.power('fartura', h.S.cx, h.S.cy), false); assert(p.sees(p.guests[0]));
    const n = p.sims.length; let to = null; h.on((t, d) => { if (t === 'host') to = d.to; }); h.S.people = []; go(p, 3); assert(to && p.host === to && p.sims[0] === to, 'ninguém assumiu'); assert.strictEqual(p.sims.length, n - 1); const m = to.S.month; go(p, 20); assert(to.S.month > m + 200, 'o mundo parou'); all(p); const q = SS.Sim.load(to.serialize()); assert(q.S.watch && q.planet.sims.every(s => s.S.auto)); go(q.planet, 10); all(q.planet);
  });
  console.log(`\n${n} testes passaram.`);
}
