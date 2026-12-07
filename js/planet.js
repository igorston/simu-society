/* O mundo com vários povos. Cada povo é uma Sim completa; todos dividem o mesmo World.
   O primeiro da lista é o povo do jogador, e o relógio do mundo anda com ele. */
var SS = globalThis.SS || (globalThis.SS = {});
(() => {
  const { Sim, Rng, T, BLD, GOVS, VALUES, ERAS, PRESETS, PEOPLES, clamp, HIST } = SS;
  const COLORS = ['#f8d050', '#e8584c', '#4c9cf0', '#b06ce0', '#48c088', '#f08cc0', '#f09840', '#58d0d8', '#a8c83c', '#8c7cf0', '#d8a880', '#c83c78', '#7c9cb8', '#e8e0c8', '#5c8c48', '#986c48'];
  const NAMES = [...PEOPLES, 'Povo da Maré', 'Clã do Corvo', 'Gente do Junco', 'Povo da Duna', 'Filhos do Gelo', 'Clã da Onça', 'Povo do Âmbar', 'Gente da Ponte', 'Filhos do Trovão', 'Povo da Argila'];
  const ID = 1e6, STATE = { contato: 'Conhecidos', comercio: 'Comércio', alianca: 'Aliança', guerra: 'Guerra' };

  class Planet {
    constructor(host, data) {
      this.host = host; this.w = host.w; this.sims = [host]; this.rel = data?.rel || {}; this.gone = data?.gone || []; host.planet = this; host.S.tag ??= 1; host.S.color ??= COLORS[0]; host.S.dip ||= []; this.rng = new Rng(data?.rng ?? SS.hashStr(host.S.name + host.S.cx) ^ host.rng.s);
      for (const S of data?.others || []) this.join(new Sim(this.w, { load: S, guest: true })); this.territory();
    }
    // O que acontece com os outros aparece no mapa, mas não vira aviso
    join(g) { g.on((t, d) => { if (t === 'fx' && !d.good) this.host.emit('quiet', d); else if (t === 'era' && this.known(this.host, g)) this.host.log('info', `${g.S.name} entra na ${g.eraName()}.`, g.S.cx, g.S.cy); else if (t === 'launch' && this.known(this.host, g)) this.news('era', `${g.S.name} parte para as estrelas.`, g, null, true); }); g.planet = this; g.fire = this.host.fire; g.S.auto = true; g.S.free = false; this.sims.push(g); }
    get guests() { return this.sims.slice(1); }
    byTag(t) { return this.sims.find(s => s.S.tag === t); }
    owner(id) { return this.sims.find(s => s.byId.has(id)) || this.sims.find(s => s.S.tag === (id < ID ? this.host.S.tag : Math.floor(id / ID))); }

    /* ---------- povoamento ---------- */
    // Um povo para cada tanto de terra habitável; o do jogador já conta
    static count(w) { let n = 0; for (let i = 0; i < w.n; i++) if (w.terr[i] >= T.SAND && w.terr[i] <= T.HILL && w.temp[i] > 30) n++; return clamp(Math.round(n / 1250), 2, 16); }
    static populate(host, total = Planet.count(host.w)) { total = clamp(Math.round(total), 1, Planet.count(host.w));
      const p = new Planet(host), w = host.w, rng = p.rng, names = NAMES.filter(n => n !== host.S.name), gap0 = Math.max(17, w.W * .55 / Math.sqrt(total));
      for (let k = 1; k < total; k++) {
        let best = null, bs = -1; for (let gap = gap0; !best && gap >= 16; gap *= .84) for (let t = 0; t < 320; t++) { const x = rng.int(6, w.W - 9), y = rng.int(6, w.H - 9); if (!w.buildable(w.i(x, y)) || w.temp[w.i(x, y)] < 34) continue; const d = Math.min(...p.sims.map(s => p.far(x, y, s.S.cx, s.S.cy))); if (d < gap) continue; const q = w.survey(x, y); if (!q.ok) continue; const v = q.food * 1.3 + q.wood + q.stone + q.water * .7 + q.space * 1.5 + q.metal * .5 + Math.min(1, d / (gap * 2)) * .8; if (v > bs) { bs = v; best = { x, y }; } }
        if (!best) continue; const pre = rng.pick(PRESETS), vary = o => Object.fromEntries(Object.entries(o).map(([a, v]) => [a, clamp(Math.round(v + rng.range(-9, 9)), 0, 100)])), name = names.splice(Math.floor(rng.next() * names.length), 1)[0] || 'Povo distante';
        const g = new Sim(w, { guest: true, tag: k + 1, name, seed: name + rng.next(), site: best, vals: vary(pre.vals), tend: vary(pre.tend), pop: rng.int(9, 15), auto: true, disasters: host.S.disasters }); g.S.tag = k + 1; g.S.color = COLORS[k % COLORS.length]; g.S.kind = pre.name; p.join(g);
      }
      p.territory(); return p;
    }
    far(ax, ay, bx, by) { let d = Math.abs(ax - bx); if (this.w.wrap) d = Math.min(d, this.w.W - d); return Math.hypot(d, ay - by); }
    dist(a, b) { return this.far(a.S.cx, a.S.cy, b.S.cx, b.S.cy); }

    /* ---------- relógio ---------- */
    tick() {
      const h = this.host, m = h.S.month; if (!h.tick()) return false;
      for (const g of this.guests) if (g.S.over !== 'extinto') g.tick();
      if (h.S.month !== m) this.month(); return true;
    }
    month() {
      // O calendário é um só: quem está mais adiantado marca o ano do mundo
      const lead = this.sims.reduce((a, b) => b.S.era + b.eraProgress() > a.S.era + a.eraProgress() ? b : a); for (const s of this.sims) if (s !== lead) { s.S.cal = lead.S.cal; s.S.scale = lead.S.scale; }
      for (const g of this.guests) if (g.S.over === 'extinto' || !g.S.people.length) this.fall(g);
      this.volcanoes(); if (this.host.S.month % 12 === 0) { this.territory(); this.year(); }
    }
    // Vulcões longe de qualquer cidade também acordam. Ninguém avisa: só a paisagem muda.
    volcanoes() { const h = this.host, w = this.w; if (!h.S.disasters) return; for (const i of w.volc) { if (w.terr[i] !== T.PEAK || !this.rng.chance(.001 * h.S.disasters / 50)) continue; const x = i % w.W, y = i / w.W | 0; if (this.sims.some(s => this.far(x, y, s.S.cx, s.S.cy) < 34)) continue; h.lava(x, y); h.emit('quiet', { id: 'vulcao', x, y }); } }
    // Cada construção reivindica a terra em volta. Quem chegou primeiro fica.
    territory() {
      const { w } = this, old = w.own, nw = new Uint8Array(w.n); for (const s of this.sims) { const tag = s.S.tag; for (const b of s.S.blds) { if (b.gone) continue; const r = b.t === 'center' ? 9 + Math.floor(s.S.era / 2) : 5; for (let y = b.y - r; y <= b.y + r; y++) for (let x = b.x - r; x <= b.x + r; x++) { if (!w.inb(x, y) || (x - b.x) ** 2 + (y - b.y) ** 2 > r * r) continue; const i = w.i(x, y); if (!nw[i] || (old[i] === tag && nw[i] !== old[i])) nw[i] = tag; } } }
      for (let i = 0; i < w.n; i++) if (nw[i] !== old[i] && w.road[i]) w.mark(i); w.own = nw;
    }

    /* ---------- relações ---------- */
    key(a, b) { const x = a.S.tag, y = b.S.tag; return x < y ? `${x}-${y}` : `${y}-${x}`; }
    get(a, b) { return this.rel[this.key(a, b)]; }
    known(a, b) { return !!this.get(a, b); }
    partners(s, st) { return this.sims.filter(o => o !== s && this.get(s, o) && (!st || this.get(s, o).st === st)); }
    // Valores parecidos aproximam; intolerância e combatividade afastam
    affinity(a, b) { let d = 0, n = 0; for (const k of ['coop', 'liberty', 'curio', 'faith', 'eco']) { d += Math.abs(a.S.vals[k] - b.S.vals[k]); n++; } return clamp(.62 - d / n / 42 - (a.S.ills.intol + b.S.ills.intol - 40) / 190 - (a.S.vals.milit + b.S.vals.milit - 80) / 260, -1, 1); }
    canMeet(a, b) { const r = s => 17 + s.S.era * 9 + Math.min(120, s.boatRange() * 1.6), d = this.dist(a, b); if (d > Math.max(r(a), r(b))) return false; return !!(a.reach?.[this.w.i(b.S.cx, b.S.cy)] || b.reach?.[this.w.i(a.S.cx, a.S.cy)]) || Math.max(a.S.era, b.S.era) >= 7; }
    touching(a, b) { return this.dist(a, b) < 26 + Math.sqrt(a.S.blds.length + b.S.blds.length) * 1.5; }
    news(k, t, a, b, loud) { const h = this.host; if (a === h || b === h || (a && this.known(h, a)) || (b && this.known(h, b))) { const s = a === h ? b : a; h.log(k, t, s?.S.cx, s?.S.cy); if (loud) h.emit('dip', { k, t }); } }
    set(a, b, st) { const r = this.get(a, b); r.st = st; r.m = this.host.S.month; r.war = st === 'guerra' ? { s: 0, y: 0 } : null; for (const s of [a, b]) s.computeMods(); }
    meet(a, b) { const v = Math.round(clamp(this.affinity(a, b) * 34 + this.rng.range(-8, 10), -45, 45)); this.rel[this.key(a, b)] = { v, st: 'contato', m: this.host.S.month }; }
    year() {
      const l = [...this.sims], rng = this.rng, h = this.host;
      for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
        const a = l[i], b = l[j]; if (!this.sims.includes(a) || !this.sims.includes(b)) continue; const pl = a === h; let r = this.get(a, b);
        if (!r) { if (this.canMeet(a, b) && rng.chance(.35)) { this.meet(a, b); if (pl) h.S.dip.push({ k: 'contato', w: b.S.tag }); else this.news('info', `${a.S.name} e ${b.S.name} se encontraram.`, a, b); } continue; }
        const af = this.affinity(a, b), near = this.touching(a, b); r.v = clamp(r.v + af * 2.2 + (r.st === 'comercio' ? .9 : r.st === 'alianca' ? 1.1 : 0) - (near ? .5 + (a.S.vals.milit + b.S.vals.milit) / 130 : 0) - (a.lacks && b.ease?.[a.lacks === 'food' ? 'farm' : a.lacks] > .2 ? 2.5 : 0) - (b.lacks && a.ease?.[b.lacks === 'food' ? 'farm' : b.lacks] > .2 ? 2.5 : 0) - r.v * .015 + rng.range(-2.2, 2.2), -100, 100);
        if (this.faithPair(a, b, r)) continue; if (r.st === 'guerra') { this.battle(a, b, r); continue; }
        const mil = (a.S.vals.milit + b.S.vals.milit) / 200, queued = k => h.S.dip.some(d => d.k === k && d.w === b.S.tag), wait = h.S.month - r.m > 60;
        if (r.st === 'contato' && r.v > 14 && wait && rng.chance(.2)) { if (pl) { if (!queued('comercio')) h.S.dip.push({ k: 'comercio', w: b.S.tag }); } else { this.set(a, b, 'comercio'); } }
        else if (r.st === 'comercio' && r.v > 55 && wait && rng.chance(.1)) { if (pl) { if (!queued('alianca')) h.S.dip.push({ k: 'alianca', w: b.S.tag }); } else { this.set(a, b, 'alianca'); this.news('good', `${a.S.name} e ${b.S.name} firmam uma aliança.`, a, b); } }
        else if (r.st === 'alianca' && r.v < 25) { this.set(a, b, 'comercio'); this.news('info', `Acabou a aliança entre ${a.S.name} e ${b.S.name}.`, a, b); }
        else if (r.st === 'comercio' && r.v < -12) { this.set(a, b, 'contato'); this.news('info', `${a.S.name} e ${b.S.name} fecham os mercados um ao outro.`, a, b); }
        else if (r.st !== 'alianca' && r.v < -38 && wait && this.canMeet(a, b)) { const agg = pl ? (b.S.vals.milit / 100) * .12 : mil * .14; if (rng.chance(agg)) this.declare(pl ? b : rng.chance(a.S.vals.milit / Math.max(1, a.S.vals.milit + b.S.vals.milit)) ? a : b, pl ? a : null, a, b); }
      }
    }
    declare(by, on, a, b) { a ??= by; b ??= on; const t = by === a ? b : a; this.set(a, b, 'guerra'); this.get(a, b).v = Math.min(this.get(a, b).v, -50); this.news('bad', `${by.S.name} declara guerra a ${t.S.name}.`, by === this.host ? by : t === this.host ? t : by, by === this.host ? t : by, by === this.host || t === this.host); }
    power(s) { let p = s.st.defense * (1 + s.S.era * .1) + s.S.people.length * .1; for (const o of this.partners(s, 'alianca')) p += o.st.defense * .3; return p * (.6 + s.S.stab / 180); }
    battle(a, b, r) {
      const rng = this.rng, pa = this.power(a) * rng.range(.6, 1.4), pb = this.power(b) * rng.range(.6, 1.4), win = pa >= pb ? a : b, los = win === a ? b : a, k = clamp(Math.abs(pa - pb) / Math.max(pa, pb), .05, .7); r.war.y++; r.war.s += win === a ? 1 : -1;
      const before = { ...los.S.stock }; los.strike('ataque', null, { name: `Ataque de ${win.S.name}`, kind: 'humano', cause: 'Guerra entre os povos', k }); for (const q in before) win.S.stock[q] += Math.max(0, before[q] - los.S.stock[q]) * .55; win.lose(win.S.people.length * .008); win.mood('stab', 3, 2); if (r.war.goal && r.war.goal.by === win.S.tag) { const q = r.war.goal.r, g = los.S.stock[q] * .35; los.S.stock[q] -= g; win.S.stock[q] += g; win.S.claims[los.S.tag] = this.host.S.month + 240; } // venceu: colhe nas terras do outro
      if (win === this.host) { this.host.log('good', `Vitória em terras de ${los.S.name}.`, los.S.cx, los.S.cy); }
      const ws = win === a ? r.war.s : -r.war.s; if (los !== this.host && los.S.people.length < win.S.people.length * .22 && ws > 2) return this.absorb(win, los);
      if (Math.abs(r.war.s) >= 4 || r.war.y >= 12 || (r.war.y > 4 && rng.chance(.15))) { if (a === this.host) { if (!a.S.dip.some(d => d.k === 'paz' && d.w === b.S.tag)) a.S.dip.push({ k: 'paz', w: b.S.tag }); if (r.war.y > 18) this.peace(a, b); } else this.peace(a, b); }
    }
    peace(a, b, tribute) { { const r = this.get(a, b); if (r.war?.faith && r.war.s) { const win = r.war.s > 0 ? a : b; if (win.S.tag === r.war.faith) this.convert(win, win === a ? b : a); } } const r = this.get(a, b), w = r.war?.s > 0 ? a : b, l = w === a ? b : a; if (tribute || Math.abs(r.war?.s || 0) >= 4) for (const q in l.S.stock) { const t = l.S.stock[q] * .3; l.S.stock[q] -= t; w.S.stock[q] += t; } this.set(a, b, 'contato'); r.v = -22; this.news('good', `${a.S.name} e ${b.S.name} fazem as pazes.`, a, b, a === this.host || b === this.host); }
    // Um povo vencido e esvaziado passa a fazer parte do vencedor
    absorb(w, l) {
      this.news('bad', `${l.S.name} foi absorvido por ${w.S.name}.`, l, w, w === this.host); const c = l.byId.get(l.S.center); if (c) { c.t = 'monument'; c.p = 1; }
      for (const b of l.S.blds) { if (b.gone) { l.stamp(b, 0); continue; } w.S.blds.push(b); w.byId.set(b.id, b); } const keep = clamp(l.people() / w.S.mult, Math.min(3, l.S.people.length), l.S.people.length); for (const p of l.S.people.slice(0, Math.round(keep))) { p.h = p.w = 0; w.S.people.push(p); } for (const g of l.S.rel.gods) if (!w.S.rel.one && w.S.rel.gods.length < 7) w.addGod(g.k, g, true); w.S.ills.intol = clamp(w.S.ills.intol + 6, 0, 100); w.shift('milit', 3, `Conquista de ${l.S.name}`); this.drop(l); w.assignHomes(); w.surveySites();
    }
    fall(g) { this.news('bad', `${g.S.name} desapareceu. O mato cobre as casas.`, g); for (const b of g.S.blds) g.stamp(b, 0); this.drop(g); }
    drop(g) { this.sims = this.sims.filter(s => s !== g); this.gone.push({ n: g.S.name, d: Math.round(this.host.S.cal), era: g.S.era }); const t = g.S.tag; for (const k in this.rel) if (k.split('-').map(Number).includes(t)) delete this.rel[k]; this.host.S.dip = this.host.S.dip.filter(d => d.w !== t); this.territory(); }
    // Efeito das relações no dia a dia
    mods(s) { const m = {}, add = (o, n) => { for (const k in o) m[k] = (m[k] || 0) + o[k] * n; }; let tr = 0, al = 0, wa = 0; for (const o of this.partners(s)) { const st = this.get(s, o).st; if (st === 'comercio') tr++; else if (st === 'alianca') al++; else if (st === 'guerra') wa++; } add({ trade: .08, know: .03, happy: .8 }, Math.min(4, tr + al)); add({ defense: .12, stab: 1.5 }, Math.min(3, al)); add({ happy: -4, stab: -2, build: -.05 }, Math.min(2, wa)); return m; }
    // Ideias viajam: o que os conhecidos já sabem custa menos para descobrir
    learned(s, id) { let n = 0; for (const o of this.partners(s)) if (o.S.techs[id] != null && this.get(s, o).st !== 'guerra') n++; return Math.min(.42, n * .14); }

    /* ---------- diplomacia do jogador ---------- */
    wait() { const S = this.host.S; return Math.max(0, Math.ceil((84 - (S.month - (S.lastEmb ?? -999))) / 12)); }
    embassy(tag) { const h = this.host, b = this.byTag(tag); if (!b || h.S.pending || h.S.over || this.wait() || !this.known(h, b)) return false; h.S.lastEmb = h.S.month; h.ask({ type: 'dip', k: 'embaixada', w: tag }); return true; }
    next() { const h = this.host, q = h.S.dip; while (q.length) { const d = q.shift(), b = this.byTag(d.w), r = b && this.get(h, b); if (!r || (d.k === 'paz' && r.st !== 'guerra') || (d.k !== 'paz' && r.st === 'guerra')) continue; h.ask({ type: 'dip', ...d }); return true; } return false; }
    decision(p) {
      const h = this.host, b = this.byTag(p.w), N = b?.S.name || 'Um povo', r = b ? this.get(h, b) : null; if (!r) return { kind: 'Diplomacia', title: 'A embaixada voltou', text: 'Não havia mais ninguém lá para receber a mensagem.', opts: [{ t: 'Que pena', d: 'O caminho fica aberto.', do: '', l: {}, mods: {} }] };
      const lv = r.v, gift = { food: -18 - h.S.era * 6, wood: -8 - h.S.era * 4 }, stronger = this.power(h) > this.power(b) * 1.35, O = (t, d, act, l, eff = {}, need = null) => ({ t, d, do: act, l, eff, lock: [h.optLack({ eff, lean: l }), need].filter(Boolean).join('; ') || null }), rel = `relação de ${Math.round(lv)}`;
      const who = `${N} vive na ${b.eraName()}, com ${b.P()} pessoas, sob ${GOVS[b.S.gov].name.toLowerCase()}.`;
      const war = O('Declarar guerra', 'Não há volta fácil.', 'guerra', { milit: 1, coop: -.5 }, {}, h.S.vals.milit < 45 && lv > -30 ? 'combatividade 45 ou uma relação abaixo de −30' : null);
      const o = {
        contato: { title: 'Fumaça no horizonte', text: `Não estamos sozinhos. ${who} Eles também nos viram.`, opts: [O('Levar presentes', 'Comida e madeira, de mãos abertas.', 'presente', { coop: 1 }, gift), O('Observar e aprender', 'Como fazem fogo? O que plantam?', 'observar', { curio: 1 }, { know: 25 }), O('Mostrar as lanças', 'Para que saibam onde termina a nossa terra.', 'ameaca', { milit: 1 }), O('Evitar contato', 'Cada um no seu lado da colina.', 'fechar', { liberty: -.6, curio: -.6 })] },
        comercio: { title: `${N} quer trocar`, text: `Uma caravana parou na entrada da cidade com mercadorias que nunca vimos. ${who}`, opts: [O('Abrir o mercado', 'Coisas e ideias circulam.', 'comercio', { liberty: .6, work: .4 }), O('Cobrar pela passagem', 'Um ganho agora, uma mágoa depois.', 'pedagio', { coop: -.8, work: .4 }), O('Recusar', 'O que é nosso nos basta.', 'recusar', { liberty: -.5, coop: -.2 })] },
        alianca: { title: `${N} propõe aliança`, text: `Anos de boas trocas viraram confiança. Se um for atacado, o outro vem. ${who}`, opts: [O('Selar a aliança', 'Dois povos, uma palavra.', 'alianca', { coop: 1 }), O('Seguir só como parceiros', 'Amizade sem juramento.', 'nada', { liberty: .4 })] },
        paz: { title: 'Bandeira branca', text: `A guerra contra ${N} cansou os dois lados. ${r.war && r.war.s > 0 ? 'Estamos em vantagem.' : r.war && r.war.s < 0 ? 'Eles estão em vantagem.' : 'Ninguém está vencendo.'}`, opts: [O('Fazer as pazes', 'Cada um enterra os seus.', 'paz', { milit: -.6, coop: .5 }), O('Exigir tributo', 'Paz, mas com preço.', 'tributo', { milit: .6, coop: -.6 }, {}, r.war && r.war.s > 0 ? null : 'estar vencendo a guerra'), O('Lutar até o fim', 'Ainda não acabou.', 'nada', { milit: 1 })] },
        embaixada: { title: `Embaixada: ${N}`, text: `${who} Hoje: ${STATE[r.st].toLowerCase()}, ${rel}.`, opts: r.st === 'guerra' ? [O('Propor paz', 'Alguém precisa começar.', 'paz', { milit: -.6, coop: .4 }, {}, r.war.y < 2 ? 'mais tempo de guerra' : null), O('Nada a dizer', 'A embaixada volta calada.', 'nada', {})] : [O('Enviar presentes', 'Quem recebe lembra.', 'presente', { coop: 1 }, gift), ...(r.st === 'contato' ? [O('Propor comércio', 'Abrir rotas entre as cidades.', 'comercio', { liberty: .5, work: .4 }, {}, lv < 5 ? `relação de 5 (hoje ${Math.round(lv)})` : null)] : []), ...(r.st !== 'alianca' ? [O('Propor aliança', 'Um juramento entre povos.', 'alianca', { coop: 1 }, {}, r.st !== 'comercio' ? 'comércio entre os povos' : lv < 45 ? `relação de 45 (hoje ${Math.round(lv)})` : null)] : []), O('Exigir tributo', 'Com o exército logo atrás.', 'extorquir', { milit: .8, coop: -.7 }, {}, stronger ? null : 'ser bem mais forte que eles'), war] },
        ...this.faithDecisions(p, h, b, O),
      }[p.k];
      if (p.k === 'embaixada') o.opts.push(...this.faithOptions(h, b, r, O));
      if (!o.opts.some(q => q.do === 'nada')) o.opts.push(O('Esperar um momento melhor', 'Nem tudo se decide hoje.', 'nada', {})); return { kind: 'Entre povos', ...o };
    }
    choose(p, o) {
      const h = this.host, b = this.byTag(p.w), r = b && this.get(h, b); if (!r || !o.do) return; const v = x => { r.v = clamp(r.v + x, -100, 100); }, N = b.S.name; if (Object.keys(o.eff || {}).length) h.applyEff(o.eff, `Contato com ${N}`);
      if (!this.faithChoose(p, o, h, b, r)) switch (o.do) {
        case 'presente': v(20); b.S.stock.food += 20; h.shift('coop', 1.5, `Presentes a ${N}`); break; case 'observar': v(3); h.shift('curio', 2, `Conhecer ${N}`); break; case 'ameaca': v(-18); h.mood('stab', 4, 3); h.shift('milit', 2, `Encontro com ${N}`); break; case 'fechar': v(-6); h.shift('liberty', -2, `Encontro com ${N}`); break; case 'comercio': v(8); this.set(h, b, 'comercio'); break;
        case 'pedagio': v(-14); h.S.stock.metal += 8 + h.S.era * 4; h.S.stock.stone += 15; break; case 'recusar': v(-7); break; case 'alianca': v(10); this.set(h, b, 'alianca'); break; case 'paz': this.peace(h, b); break; case 'tributo': this.peace(h, b, true); v(-12); break; case 'extorquir': for (const q in b.S.stock) { const t = b.S.stock[q] * .25; b.S.stock[q] -= t; h.S.stock[q] += t; } v(-38); h.S.ills.intol = clamp(h.S.ills.intol + 3, 0, 100); if (r.st !== 'contato') this.set(h, b, 'contato'); break; case 'guerra': this.declare(h, b, h, b); break;
      }
      if (!['paz', 'tributo', 'guerra', 'santa'].includes(o.do)) h.log('gov', `${N}: ${o.t.toLowerCase()}.`, b.S.cx, b.S.cy);
    }

    pack() { for (const g of this.guests) { g.S.rng = g.rng.s; if (g.S.log.length > 30) g.S.log.splice(0, g.S.log.length - 30); if (g.S.hist.length > 3) g.S.hist.splice(0, g.S.hist.length - 3); } return { others: this.guests.map(g => g.S), rel: this.rel, gone: this.gone, rng: this.rng.s }; }
  }
  Object.assign(SS, { Planet, REL_STATE: STATE });
})();
