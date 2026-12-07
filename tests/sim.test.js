/* Testes da simulação, sem navegador. Uso:
     node tests/sim.test.js            -> verificações
     node tests/sim.test.js balance    -> relatório de balanceamento por semente e perfil */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
for (const f of ['util', 'data', 'society', 'world', 'sim']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', 'js', f + '.js'), 'utf8'), { filename: f + '.js' });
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
    for (const shape of ['continente', 'arquipelago', 'pangeia', 'lagos', 'costa']) for (const size of ['pequeno', 'grande']) for (const o of [{}, { water: 70 }, { temp: 0, rain: 0 }, { temp: 100, rain: 100, mount: 100 }, { trees: 0, res: 5 }]) { const w = SS.World.generate({ seed: shape + size, shape, size, ...o }); assert(w.bestSite(), shape + size + JSON.stringify(o)); }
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
    for (const id of [...Object.keys(SS.DIS_NAME), 'chuva', 'fartura', 'floresta', 'inspirar', 'visitantes']) { const s = run(make('dis'), 60); s.risks(); if (id === 'nuclear') { const p = s.findSpot('nuclear'); s.addBuilding('nuclear', p.x, p.y, true); } s.power(id, s.S.cx + 3, s.S.cy + 3); check(s); run(s, 3); check(s); }
  });
  test('desmatar aumenta o risco de deslizamento, enchente e desertificação', () => {
    const s = run(make('mata'), 5), p = id => s.risks().find(r => r.id === id)?.p || 0, a = ['enchente', 'deserto'].map(p); s.w.tree.fill(0); s.treeNow = 0; s.stats(); const b = ['enchente', 'deserto'].map(p); a.forEach((v, i) => assert(b[i] > v));
  });
  test('desastres desligados não acontecem', () => { const s = run(make('calmo', 0, { disasters: 0 }), 150); assert.deepStrictEqual(s.S.disCount, {}); });
  test('todos os governos e caminhos funcionam', () => {
    for (const g of Object.values(SS.GOVS)) { const s = make('gov', 0, { size: 'pequeno' }, { auto: false }); s.S.era = g.min; s.S.gov = 'bando'; if (g.id === 'bando') continue; s.ask({ type: 'gov', era: g.min }); const o = s.decision().opts.find(o => o.gov === g.id); assert(o, g.id + ' não aparece'); s.choose(o.i); assert.strictEqual(s.S.gov, g.id); run(s, 1); check(s); }
    for (const p of Object.values(SS.PATHS)) { const s = run(make('cam', 2), 30); s.S.era = Math.max(4, p.from); s.S.path = p.id; s.S.pending = null; run(s, 4); check(s); assert(s.eraName()); }
  });
  test('o calendário só anda para a frente e respeita a história', () => {
    const s = make('cal'); let c = s.S.cal; for (let i = 0; i < 48 * 150; i++) { s.tick(); assert(s.S.cal >= c); c = s.S.cal; } for (let e = 1; e < s.S.eraStart.length; e++) assert(s.dateOf(s.S.eraStart[e]) > SS.HIST[e] - (e < 4 ? 1500 : 2500), 'era ' + e + ' cedo demais');
  });
  test('a destruição respeita o teto e o material', () => {
    const s = run(make('des'), 110); for (const id of ['terremoto', 'tempestade', 'enchente', 'meteoro', 'tsunami', 'vulcao', 'motim']) { s.S.loss = 0; s.fire.clear(); const cap = s.wreckCap(id), b = s.S.lost || 0; s.risks(); s.strike(id, { x: s.S.cx, y: s.S.cy }, {}); assert((s.S.lost || 0) - b <= cap, id); check(s); }
    assert(s.wreckChance({ t: 'house', lv: 0 }, 'tempestade') > s.wreckChance({ t: 'house', lv: 7 }, 'tempestade') * 3); assert(s.active('house').length >= 2);
  });
  test('mundos salvos na versão 1 ainda abrem', () => {
    const a = run(make('velho'), 70), o = JSON.parse(a.serialize()); o.v = 1; for (const k of ['path', 'ills', 'tend', 'q', 'cal', 'cal0', 'scale', 'cals', 'alien', 'loss', 'lastReform', 'pendPath']) delete o.S[k]; const b = SS.Sim.load(JSON.stringify(o)); run(b, 20); check(b);
  });
  test('um povo equilibrado num bom lugar raramente se extingue cedo', () => { let x = 0; for (let k = 0; k < 60; k++) if (run(make('b2', 0, {}, { seed: 'b2' + k }), 40).S.over) x++; assert(x <= 2, x + ' de 60 extintos'); });
  test('planeta esférico e Terra plana geram mundos jogáveis em todos os tamanhos', () => {
    for (const form of ['esfera', 'plana']) for (const size of ['pequeno', 'medio', 'grande']) for (const shape of ['continente', 'arquipelago', 'pangeia', 'lagos', 'costa']) { const w = SS.World.generate({ seed: form + shape, form, size, shape }); assert.strictEqual(w.W, { pequeno: 64, medio: 96, grande: 128 }[size]); assert(w.bestSite(), form + size + shape); if (form === 'plana') assert.strictEqual(w.terr[0], SS.T.VOID); }
    for (const form of ['esfera', 'plana']) for (const size of ['pequeno', 'grande']) { const s = make('pl' + size, 0, { form, size }); for (let k = 0; k < 5; k++) { run(s, 40); check(s); } const b = SS.Sim.load(s.serialize()); assert.strictEqual(b.w.form, form); run(b, 5); check(b); for (const id of Object.keys(SS.DIS_NAME)) { b.risks(); b.power(id, 2, 2); b.power(id, b.S.cx + 4, b.S.cy); run(b, 1); check(b); } if (form === 'plana') assert.strictEqual(b.w.terr[0], SS.T.VOID); }
  });
  test('no planeta esférico dá para atravessar a emenda do mapa, e as bordas combinam', () => {
    const w = SS.World.generate({ seed: 'volta', form: 'esfera' }); w.terr.fill(SS.T.GRASS); w.tree.fill(0); const p = w.path(2, 40, w.W - 3, 40); assert(p && p.length <= 6, 'caminho de ' + p?.length); w.form = 'regional'; w.wrap = false; assert(w.path(2, 40, w.W - 3, 40, { cap: 99999 }).length > 60);
    let seam = 0, mid = 0; for (let k = 0; k < 12; k++) { const g = SS.World.generate({ seed: 'em' + k, form: 'esfera' }); for (let y = 8; y < g.H - 8; y++) { const q = (a, b) => g.terr[y * g.W + a] <= 1 !== g.terr[y * g.W + b] <= 1; seam += q(0, g.W - 1); for (let x = 1; x < g.W; x++) mid += q(x, x - 1) / (g.W - 1); } } assert(seam < mid * 2.5 + 12, 'emenda ' + seam + ' vs ' + mid);
  });
  console.log(`\n${n} testes passaram.`);
}
