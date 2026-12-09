/* Simulação da sociedade. Não conhece a tela: recebe um World, avança em semanas e emite eventos. */
var SS = globalThis.SS || (globalThis.SS = {});
(() => {
  const { clamp, Rng, T, R, RES_UNIT, World, D4, ERAS, GOVS, ERA_CHOICES, PATHS, ILLS, HIST, ERA_CYCLES, TECHS, BLD, DILEMMAS, DESTINY, ABS, TECH_UNITS, ERA_COST, BOATS, ROAD_COST, BRIDGE_COST, lacking, influences } = SS;
  const HOUSE_COST = [{ wood: 8 }, { wood: 12 }, { wood: 12, stone: 8 }, { wood: 14, stone: 14 }, { wood: 22, stone: 12 }, { wood: 20, stone: 20 }, { wood: 14, stone: 28, metal: 6 }, { wood: 8, stone: 26, metal: 14 }, { wood: 8, stone: 24, metal: 22 }, { stone: 20, metal: 30 }];
  const KEY_TECH = { 1: ['agricultura'], 2: ['escrita', 'metalurgia'], 6: ['vapor'], 9: ['propulsao'] };
  const SEASONS = ['Primavera', 'Verão', 'Outono', 'Inverno'];
  const MAT = ['wood', 'stone', 'metal'];
  const TECH_LIST = Object.values(TECHS), BLD_LIST = Object.values(BLD);
  const SAVE_VERSION = 2;
  /* Destruição por material. Cada linha diz a chance de perda definitiva em:
     [campo, palha, barro, adobe, madeira, pedra, tijolo, concreto, vidro, composto]. Quase zero = só suja ou arranha.
     cap = teto da cidade perdido num evento (plantações têm teto próprio, bem maior: rebrotam logo) */
  const MATS = ['campo', 'palha', 'barro', 'adobe', 'madeira', 'pedra', 'tijolo', 'concreto', 'vidro', 'composto'];
  const MATN = { campo: 'plantações', palha: 'tendas e palha', barro: 'casas de barro', adobe: 'adobe', madeira: 'madeira', pedra: 'pedra', tijolo: 'tijolo', concreto: 'concreto', vidro: 'vidro', composto: 'materiais novos' };
  const WRECK = {
    enchente: { p: [.85, .5, .45, .3, .1, 0, 0, 0, 0, 0], cap: .08 }, tsunami: { p: [1, .95, .9, .8, .7, .18, .25, .08, .15, .03], cap: .2 }, terremoto: { p: [0, .02, .14, .5, .12, .3, .42, .14, .16, .03], cap: .14 }, deslizamento: { p: [.8, .8, .7, .65, .55, .35, .4, .25, .3, .1], cap: .05 },
    tempestade: { p: [.45, .85, .5, .3, .4, .05, .1, .02, .12, .01], cap: .1 }, incendio: { p: [.6, .9, .25, .12, .75, .08, .15, .04, .06, .02], cap: .12 }, vulcao: { p: [1, 1, .95, .9, .9, .7, .75, .6, .7, .4], cap: .22 }, meteoro: { p: [1, 1, 1, 1, 1, .85, .9, .75, .8, .5], cap: .15 }, nuclear: { p: [1, .8, .7, .7, .7, .5, .55, .4, .5, .25], cap: .1 },
    seca: { p: [.16, 0, 0, 0, 0, 0, 0, 0, 0, 0], cap: .01 }, calor: { p: [.1, 0, 0, 0, 0, 0, 0, 0, 0, 0], cap: .01 }, inverno: { p: [.12, .14, .04, 0, 0, 0, 0, 0, 0, 0], cap: .04 }, praga: { p: [.3, 0, 0, 0, 0, 0, 0, 0, 0, 0], cap: .01 }, acida: { p: [.07, 0, 0, 0, 0, 0, 0, 0, 0, 0], cap: .01 },
    saque: { p: [.2, .4, .3, .2, .3, .05, .08, .03, .05, .02], cap: .07 }, ataque: { p: [.95, .95, .85, .8, .8, .55, .62, .52, .62, .45], cap: .32 }, bomba: { p: [1, 1, 1, 1, 1, .95, .95, .85, 1, .7], cap: .6 }, invasao: { p: [.4, .7, .6, .55, .55, .4, .42, .35, .4, .2], cap: .16 }, motim: { p: [0, .3, .25, .2, .35, .06, .12, .05, .2, .03], cap: .06 }, atentado: { p: [0, .5, .5, .5, .5, .35, .4, .3, .4, .15], cap: .03 }, mar: { p: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], cap: .08 },
  };
  const HOUSE_MAT = [1, 2, 3, 5, 4, 6, 6, 7, 8, 9];
  // De que é feita uma construção, pelo tipo e pela época
  const matOf = b => { const t = b.t, l = b.lv; if (t === 'farm' || t === 'park') return l >= 8 && t === 'farm' ? 8 : 0; if (t === 'monument' || t === 'mine' || t === 'quarry') return 5; if (t === 'temple') return l < 7 ? 5 : l < 9 ? 7 : 9; if (t === 'barracks' || t === 'camp') return l < 4 ? 4 : l < 7 ? 5 : 7; if (t === 'fort') return l < 2 ? 4 : l < 7 ? 5 : 7; if (['granary', 'lumber', 'dock', 'ranger', 'lodge'].includes(t)) return l < 6 ? 4 : 7; if (t === 'market') return l < 6 ? 4 : HOUSE_MAT[l]; if (t === 'bank') return l < 6 ? 5 : HOUSE_MAT[l]; if (t === 'workshop') return l < 6 ? 5 : l < 8 ? 6 : 7; if (t === 'center') return l < 2 ? 4 : l < 3 ? 3 : l < 6 ? 5 : HOUSE_MAT[l]; if (t === 'school') return l < 3 ? 3 : l < 6 ? 5 : HOUSE_MAT[l]; if (t === 'solar') return 8; if (t === 'wind' || t === 'fusion' || t === 'launch') return 9; if (t === 'coal' || t === 'nuclear' || t === 'hospital') return 7; return HOUSE_MAT[l]; };
  // Recurso -> descobertas, construções e traços que combinam com ele
  const RES = {
    wood: { name: 'Madeira', job: 'lumber', tech: ['machado', 'moinho'], trait: v => 1.15 - v.eco / 200 }, stone: { name: 'Pedra', job: 'mason', tech: ['roda', 'aqueduto', 'monumental'], trait: v => .72 + v.work / 180 }, metal: { name: 'Metal', job: 'miner', tech: ['metalurgia', 'ferro', 'siderurgia'], trait: v => .68 + (v.milit + v.work) / 340 },
    fish: { name: 'Pesca', job: 'fisher', tech: ['pesca', 'canoa', 'vela', 'navegacao'], trait: v => .8 + v.curio / 250 }, wild: { name: 'Coleta', job: 'forager', tech: ['domesticacao', 'ritual'], trait: v => .68 + v.eco / 160 }, game: { name: 'Caça', job: 'hunter', tech: [], trait: v => .7 + v.milit / 200 + (50 - v.eco) / 500 }, farm: { name: 'Lavoura', job: 'farmer', tech: ['agricultura', 'rotacao', 'ceramica'], trait: v => .62 + v.work / 130 },
  };
  const MNAME = { wood: 'madeira', stone: 'pedra', metal: 'metal', food: 'comida' };
  // A marca que cada catástrofe deixa no que fica de pé
  const MARK = { meteoro: 'fogo', vulcao: 'fogo', incendio: 'fogo', bomba: 'fogo', nuclear: 'fogo', invasao: 'fogo', motim: 'fogo', atentado: 'tiro', ataque: 'tiro', saque: 'tiro', terremoto: 'racha', deslizamento: 'racha', enchente: 'lama', tsunami: 'lama', mar: 'lama', tempestade: 'vento', inverno: 'vento' };
  const LOCAL = new Set(['meteoro', 'terremoto', 'vulcao', 'tempestade', 'incendio', 'enchente', 'tsunami', 'bomba']);
  const STURDY = { barracks: .6, nuclear: .5, fusion: .5, monument: .7, granary: .9, farm: 1.2, dock: 1.2, launch: .6 };

  class Sim {
    constructor(world, o = {}) {
      this.w = world; this.listeners = []; this.fire = new Map(); this.guest = !!o.guest;
      if (o.load) { this.S = o.load; this.rng = new Rng(this.S.rng); }
      else {
        this.rng = new Rng(SS.hashStr(String(o.seed ?? 'x')) ^ 0x5bd1e995);
        this.S = {
          v: SAVE_VERSION, name: o.name || 'Povo do Vale', worldOpts: o.worldOpts || {}, disasters: o.disasters ?? 50,
          auto: !!o.auto || !!o.watch, free: !!o.free && !o.watch, watch: !!o.watch, boats: [], path: 'classico', ills: {}, tend: { ...SS.TEND0, ...(o.tend || {}) }, q: 0, cal: HIST[0], cal0: HIST[0], scale: 180, cals: [HIST[0]], alien: 0, loss: 0, lastReform: -999, week: 0, month: 0, era: 0, eraStart: [0], vals: { ...SS.PRESETS[0].vals, ...(o.vals || {}) },
          gov: 'bando', govHist: [], techs: {}, research: null, know: 0,
          stock: { food: 70, wood: 24, stone: 8, metal: 0 }, happy: 60, stab: 58, health: 60,
          moods: [], mods: [], eff: {}, fish: 1, climate: 0, trees0: 1,
          blds: [], people: [], nextId: o.guest ? o.tag * 1e6 + 1 : 1, goal: null, log: [], hist: [], lowStab: 0, lastDis: -99,
          nextDil: 70, dil: {}, flags: {}, pending: null, pendEra: null, ship: 0, born: 0, died: 0, peak: 0, disCount: {}, tool: 0, over: null, yearPop: [],
        };
        for (const k in ILLS) this.S.ills[k] = this.S.tend[k] * .6;
        // No planeta esférico, a cidade fica no meio do mapa para crescer para os dois lados
        const y = o.site.y, x = o.guest ? o.site.x : world.recenter(o.site.x), c = this.addBuilding('center', x, y, true);
        this.S.cx = x; this.S.cy = y; this.S.center = c.id; this.S.trees0 = Math.max(60, this.localTrees());
        const n = o.pop || 12;
        for (let i = 0; i < n; i++) this.addPerson(i < n * .25 ? this.rng.range(1, 13) : this.rng.range(15, 38), i % 2);
        for (let i = 0; i < 2; i++) { const p = this.findSpot('house'); if (p) this.addBuilding('house', p.x, p.y, true); }
        this.log('era', `${this.S.name} acende sua primeira fogueira.`, x, y);
      }
      const S0 = this.S; // Só é Sandbox quem nasceu Sandbox. Mundos de antes dos modos não têm a marca de origem (ou a ganharam depois, no fim do objeto) e seguem como História.
      if (o.load) { const K = Object.keys(S0); if (!K.includes('free') || K.indexOf('free') > K.indexOf('week')) S0.free = false; }
       S0.vals0 ||= { ...S0.vals }; S0.vlog ||= []; S0.valsStart ||= { ...S0.vals0 }; S0.wait ||= 0; if (!S0.mult) { S0.mult = SS.MULT[S0.era]; for (const h of S0.hist) { let e = 0; while (e + 1 < S0.eraStart.length && S0.eraStart[e + 1] <= h[0] * 12) e++; h[1] = Math.round(h[1] * SS.MULT[e]); } S0.peak *= S0.mult; S0.born *= S0.mult; S0.died *= S0.mult; } if (o.load && !S0.ideas) { S0.ideas = {}; for (const t in S0.techs) for (const g of SS.IDEAS[t] || []) S0.ideas[g] = 1; } S0.ideas ||= {}; this.initEvents(); this.initFaith(); this.initHunt(!!o.load); this.initArmy(); this.initEcon(!!o.load); this.initRealm(!!o.load); this.initPolity(); this.initWater(); this.initBonds(); this.initCrisis(); this.initMinds(); this.initSpirit(); this.initRift(); this.initAscent(); this.initFate();
      if (!S0.boats) { const d = S0.blds.filter(b => b.t === 'dock').length; S0.boats = Array.from({ length: d }, () => ({ k: S0.era >= 6 ? 3 : S0.era >= 3 ? 1 : 0, m: S0.month })); if (S0.techs.pesca != null) S0.techs.canoa ??= S0.techs.pesca; if (S0.era > 3) S0.techs.vela ??= S0.month; }
      if (!o.guest) { world.bld.fill(0); world.soft.fill(0); }
      for (const b of this.S.blds) this.stamp(b, b.id);
      this.byId = new Map(this.S.blds.map(b => [b.id, b]));
      this.sites = {}; this.reach = null; this.energy = { sup: 0, dem: 0, ratio: 1 }; this.fossil = 0; this.hunger = 0;
      this.computeMods(); this.surveySites(); this.assignHomes(); this.assignJobs(); this.stats(); this.S.goal ||= this.chooseGoal();
    }
    on(f) { this.listeners.push(f); }
    emit(type, d = {}) { for (const f of this.listeners) f(type, d); }
    get year() { return Math.floor(this.S.month / 12) + 1; }
    get date() { return SS.fmtYear(this.S.cal); }
    // Data do calendário para um mês de jogo
    dateOf(m) { const c = this.S.cals, i = Math.floor(m / 12), a = c[Math.min(i, c.length - 1)], b = i + 1 < c.length ? c[i + 1] : this.S.cal; return i >= c.length ? this.S.cal : a + (b - a) * (m % 12 / 12); }
    eraName(e = this.S.era) { return SS.eraName(e, this.S.path); }
    get season() { return Math.floor(this.S.month % 12 / 3); }
    log(k, t, x, y, w) {
      const e = { m: this.S.month, k, t, x, y }; if (w) e.w = 1; /* notícia do mundo */ this.S.log.push(e);
      if (this.S.log.length > 500) this.S.log.splice(0, 100);
      this.emit('log', e);
    }

    /* ---------- pessoas e prédios ---------- */
    addPerson(age, sex = this.rng.chance(.5) ? 1 : 0, home = 0) {
      const p = { id: this.S.nextId++, n: SS.personName(this.rng), s: sex, a: Math.round(age * 12), j: 'idle', h: home, w: 0, sk: this.rng.int(0, 5), hr: this.rng.int(0, 5) };
      this.S.people.push(p); return p;
    }
    stamp(b, v) {
      const s = BLD[b.t].size, soft = b.t === 'farm' || b.t === 'park' ? 1 : 0;
      for (let y = b.y; y < b.y + s; y++) for (let x = b.x; x < b.x + s; x++) { const i = this.w.i(x, y); this.w.bld[i] = v; this.w.soft[i] = v ? soft : 0; this.w.mark(i); }
    }
    addBuilding(t, x, y, done = false) {
      const S = this.S, b = { id: S.nextId++, t, x, y, lv: S.era, p: done ? 1 : 0, hp: 100, m: S.month, wk: 0 }, s = BLD[t].size;
      for (let yy = y; yy < y + s; yy++) for (let xx = x; xx < x + s; xx++) {
        const i = this.w.i(xx, yy), old = this.w.bld[i] && this.byId?.get(this.w.bld[i]); if (old) this.removeBuilding(old); S.stock.wood += this.w.tree[i] * 2; this.w.tree[i] = 0; this.w.road[i] = 0; this.w.res[i] = 0;
      }
      S.blds.push(b); this.byId?.set(b.id, b); this.stamp(b, b.id);
      return b;
    }
    removeBuilding(b) { this.stamp(b, 0); this.S.blds.splice(this.S.blds.indexOf(b), 1); this.byId.delete(b.id); for (const p of this.S.people) { if (p.h === b.id) p.h = 0; if (p.w === b.id) p.w = 0; } }
    bname(b) { if (b.nm) return b.nm; const n = BLD[b.t].name; return Array.isArray(n) ? n[b.lv] : n; }
    active(t) { return this.S.blds.filter(b => b.t === t && b.p >= 1 && b.hp > 0); }
    count(t) { let n = 0; for (const b of this.S.blds) if (b.t === t && !b.gone) n++; return n; }

    unlocked(t) {
      if (t === 'house') return true; if (t === 'center') return false;
      return TECH_LIST.some(k => k.unlock && k.unlock.includes(t) && this.S.techs[k.id]);
    }
    cost(t, frac = 1) {
      const base = t === 'house' ? HOUSE_COST[this.S.era] : BLD[t].cost, k = (t === 'house' ? 1 : 1 + this.S.era * .06) * frac, o = {};
      for (const r in base) o[r] = Math.ceil(base[r] * k);
      // Casas usam mais do material que está à mão
      if (t === 'house' && this.S.era < 7 && this.pull) { const tot = (o.wood || 0) + (o.stone || 0), sh = clamp((o.wood || 0) / tot + clamp((this.pull.wood - this.pull.stone) * .55, -.45, .45), .12, 1); o.wood = Math.round(tot * sh); o.stone = tot - o.wood; if (!o.stone) delete o.stone; }
      return o;
    }
    canPay(c) { for (const r in c) if (this.S.stock[r] < c[r]) return false; return true; }
    // Pessoas de verdade: unidades da simulação vezes a densidade da época
    people(n = this.S.people.length) { return Math.round(n * this.S.mult); }
    P(n) { return SS.fmtPop(this.people(n)); }
    folk(n) { const t = this.P(n); return `${t}${/milh/.test(t) ? ' de' : ''} ${this.people(n) === 1 ? 'pessoa' : 'pessoas'}`; }
    toll(n) { const q = this.people(n); return `${SS.fmtPop(q)}${q >= 1e6 ? ' de' : ''} ${q > 1 ? 'mortes' : 'morte'}`; }
    pay(c) { for (const r in c) this.S.stock[r] = Math.max(0, this.S.stock[r] - c[r]); }
    short(c) { const o = []; for (const r in c) if (this.S.stock[r] < c[r]) o.push(`${Math.ceil(c[r] - this.S.stock[r])} de ${MNAME[r]}`); return o; }
    techMat(id) { const t = TECHS[id], o = {}; for (const r in t.mat) if (r !== 'metal' || t.era > 2) o[r] = Math.max(1, Math.round(TECH_UNITS[t.era] * t.mat[r])); return o; }
    eraCost() { const c = ERA_COST[this.S.era] || {}, h = this.burden(); if (!h) return c; const o = {}; for (const r in c) o[r] = Math.round(c[r] * (1 + h * .7)); return o; }
    // Materiais prometidos a uma descoberta ou à virada de era
    promised() { const S = this.S, o = {}, add = c => { for (const r in c) o[r] = (o[r] || 0) + c[r]; }; if (S.research && S.know >= this.techCost(S.research) * .7) add(this.techMat(S.research)); if (S.era < 9 && !this.eraNeeds(true).length) add(this.eraCost()); return o; }
    // Obras comuns não podem gastar o que está prometido há tempo demais
    spare(c, urgent) { if (!this.canPay(c)) return false; if (urgent || this.S.wait < 5) return true; const p = this.promised(); for (const r in c) if (p[r] && this.S.stock[r] - c[r] < p[r]) return false; return true; }
    // Muda um valor do povo e guarda o motivo. Parte da mudança vira caráter.
    shift(k, v, why) { const S = this.S; if (!v) return; S.vals[k] = clamp(S.vals[k] + v, 0, 100); S.vals0[k] = clamp(S.vals0[k] + v * .6, 0, 100); S.vlog.push({ m: S.month, k, v: Math.round(v * 10) / 10, r: why }); if (S.vlog.length > 160) S.vlog.splice(0, 40); }
    boatRange() { let r = 0; for (const b of this.S.boats) r = Math.max(r, BOATS[b.k].range); return r; }
    boatKind() { let k = -1; BOATS.forEach((b, i) => { if (this.S.techs[b.tech] != null) k = i; }); return k; }
    explore() { const w = this.w, c = w.i(this.S.cx, this.S.cy); this.land = w.reach(c); this.seaRange = this.boatRange(); this.reach = w.explore(c, this.seaRange); this.sail = w.sail; return this.reach; }
    foreign(i) { const o = this.w.own[i]; return o && o !== this.S.tag && !(this.S.claims && this.S.claims[o] > this.S.month); } // terra de outro povo
    ownerOf(id) { return this.byId.has(id) ? this : this.planet?.sims.find(s => s.byId.has(id)); }

    // Escolhe o lugar de um prédio. O governo influencia o traçado da cidade.
    findSpot(t) {
      const { w, S, rng } = this, size = BLD[t].size, cx = S.cx, cy = S.cy, lay = GOVS[S.gov].layout;
      if (!this.reach) this.explore();
      const rad = clamp(7 + Math.sqrt(S.blds.length) * 3.2, 8, 46), farm = t === 'farm';
      let best = null, bs = -1e9;
      const x0 = Math.max(1, Math.floor(cx - rad)), x1 = Math.min(w.W - size - 2, Math.ceil(cx + rad)), y0 = Math.max(2, Math.floor(cy - rad)), y1 = Math.min(w.H - size - 2, Math.ceil(cy + rad));
      for (let y = y0; y <= y1; y++) next: for (let x = x0; x <= x1; x++) {
        const d = Math.hypot(x - cx, y - cy); if (d > rad) continue;
        let fert = 0, trees = 0, hill = 0, water = 0, near = 0, pol = 0;
        for (let yy = y - 1; yy <= y + size; yy++) for (let xx = x - 1; xx <= x + size; xx++) {
          const i = yy * w.W + xx, inside = xx >= x && xx < x + size && yy >= y && yy < y + size, b = w.bld[i];
          if (inside) {
            const over = t === 'launch' && w.soft[i] && this.byId.has(b) /* só por cima das nossas plantações */; if (over) { near += 3; continue; }
            if (b || (w.road[i] && t !== 'launch') || !w.buildable(i) || !this.reach[i] || this.fire.has(i)) continue next;
            if (w.res[i] > R.BERRY || this.foreign(i)) continue next;
            fert += w.fert[i]; trees += w.tree[i]; if (w.terr[i] === T.HILL) hill++; if (w.terr[i] === T.SWAMP) hill += .5; pol += w.poll[i];
          } else {
            if (b) { if (!((farm || t === 'launch') && w.soft[i])) continue next; near++; }
            if (w.isWater(i)) water++; if (w.road[i]) near += .4;
          }
        }
        const A = size * size; let sc = -d * (lay === 'scattered' ? .55 : lay === 'fort' ? 1.5 : 1) + rng.next() * (lay === 'organic' ? 2.5 : lay === 'scattered' ? 5 : 1);
        if (lay === 'planned' && !farm) { if ((x - cx + 300) % 3 || (y - cy + 300) % 3) sc -= 7; }
        sc -= trees * (.1 + S.vals.eco / 160) + hill * .6; if (!this.land[w.i(x, y)]) sc -= 9; // do outro lado do mar só quando falta espaço
        if (t === 'farm') sc += fert / A * .05 + near * 1.1 - hill * 3 - Math.max(0, 7 - d) * 2.5;
        else if (t === 'dock') { if (water < 3) continue; sc += water * 1.2; }
        else if (t === 'house') sc += -fert / A * .008 - pol / A * .2 + (water ? -1 : 0);
        else if (t === 'mine' || t === 'quarry' || t === 'coal') { const st = this.sites[t === 'quarry' ? 'mason' : t === 'mine' ? 'miner' : 'coal']; if (st && st.length) { const s0 = st[0]; sc = -Math.hypot(x - s0 % w.W, y - (s0 / w.W | 0)) - d * .25; } else sc += hill * 2 - Math.max(0, 9 - d); }
        else if (t === 'lumber' || t === 'lodge') sc += Math.min(d, 9) * 1.2 + trees * .2;
        else if (t === 'fort') { let o = 9; for (const b of S.blds) if (b.t === 'fort') o = Math.min(o, Math.hypot(b.x - x, b.y - y)); sc += Math.min(d, 6 + Math.sqrt(S.blds.length)) * 1.9 + o * .8 + hill * .8; }
        else if (t === 'ranger') sc += Math.min(d, 13) * 1.4;
        else if (t === 'nuclear' || t === 'fusion' || t === 'launch') sc += Math.min(d, 16) * 1.7;
        else if (t === 'workshop' || t === 'solar' || t === 'wind') sc += Math.min(d, 9) * 1.1 + (t === 'wind' ? hill * 2 : 0);
        else if (t === 'barracks' || t === 'camp') sc += lay === 'fort' ? Math.min(d, 8) * 1.9 : Math.min(d, 8);
        else sc += 2 - water * .2;
        if (sc > bs) { bs = sc; best = { x, y }; }
      }
      return best;
    }
    pave(b) {
      if (this.S.era < 1 || b.t === 'farm' || b.t === 'center') return;
      const { w, S } = this, s = BLD[b.t].size, p = w.path(b.x, b.y + s, S.cx, S.cy + 2, { road: true, cap: 5000 });
      if (!p) return; const rc = ROAD_COST[S.era >= 9 ? 3 : S.era >= 7 ? 2 : S.era >= 3 ? 1 : 0];
      for (const i of p) if (!w.bld[i] && !w.road[i]) { const c = w.terr[i] === T.SHALLOW ? BRIDGE_COST : rc; if (!this.canPay(c)) return; this.pay(c); w.road[i] = this.roadTarget(); w.wall[i] = 0; w.tree[i] = 0; if (w.res[i] === R.BERRY) w.res[i] = 0; w.mark(i); for (const [dx, dy] of D4) { const x = i % w.W + dx, y = (i / w.W | 0) + dy; if (w.inb(x, y)) w.mark(w.i(x, y)); } }
    }

    /* ---------- modificadores ---------- */
    computeMods() {
      const S = this.S, M = {}; for (const k in SS.MOD_LABEL) M[k] = ABS[k] ? 0 : 1;
      const add = m => { for (const k in m) M[k] += m[k]; };
      add(this.govBlend('mods')); add(PATHS[S.path].mods); if (this.planet) add(this.planet.mods(this)); add(this.faithMods()); add(this.armyMods()); add(this.econMods()); add(this.realmMods()); add(this.crisisMods()); add(this.folkMods()); add(this.ascMods()); for (const id in S.techs) if (TECHS[id]?.mods) add(TECHS[id].mods); for (const m of S.mods) add(this.modNow(m));
      const e = this.ill; M.build -= .28 * e('corrup'); M.trade -= .3 * e('corrup') + .1 * e('crime'); M.know -= .22 * e('intol') + .32 * e('fanat'); M.defense -= .2 * e('corrup');
      const old = this.govAge(); if (old > 0) { M.stab -= old * 4; M.know -= old * .05; }
      for (const k in M) if (!ABS[k]) M[k] = Math.max(k === 'poll' ? .12 : .2, M[k]);
      this.M = M;
    }
    // Peso de uma mazela: até 25 a sociedade convive bem com ela
    ill = k => Math.max(0, (this.S.ills[k] - 25) / 75);
    // Quantas eras este governo está "fora do seu tempo"
    govAge() { return this.S.gov === 'bando' ? 0 : Math.max(0, this.S.era - GOVS[this.S.gov].max); }
    fit(lean, vals = this.S.vals) { let s = 0, n = 0; for (const k in lean) { s += lean[k] * (vals[k] - 50) / 50; n += Math.abs(lean[k]); } return n ? s / n : 0; }
    mood(k, v, years = 5) { this.S.moods.push({ k, v, l: years * 12, t: years * 12 }); }
    moodSum(k) { let s = 0; for (const m of this.S.moods) if (m.k === k) s += m.v * m.l / m.t; return clamp(s, -32, 32); }

    /* ---------- recursos do entorno ---------- */
    surveySites() {
      const { w, S } = this, r = Math.round(clamp(14 + Math.sqrt(S.blds.length) * 2.2 + S.era * 1.8, 14, 52));
      if (!this.reach || this.seaRange !== this.boatRange()) this.explore();
      const L = { lumber: [], mason: [], miner: [], coal: [], forager: [] }, eco = S.vals.eco > 62 ? 2 : 1;
      let wild = 0, water = 0, river = 0; const close = [];
      // Quem valoriza a natureza poupa a mata vizinha e vai buscar madeira mais longe
      const spare = 1 - this.localTrees() / S.trees0 > .95 - S.vals.eco / 125;
      for (let y = Math.max(0, S.cy - r); y <= Math.min(w.H - 1, S.cy + r); y++) for (let x = Math.max(0, S.cx - r); x <= Math.min(w.W - 1, S.cx + r); x++) {
        const d = Math.hypot(x - S.cx, y - S.cy); if (d > r) continue; const i = w.i(x, y);
        if (d < 18) { if (w.isWater(i)) { water++; if (w.fresh[i]) river++; } else if (!w.bld[i]) wild += w.tree[i] * .011 + (w.terr[i] >= T.MEADOW && w.terr[i] <= T.SWAMP ? .006 : 0) + (w.res[i] === R.BERRY ? .32 : 0); }
        if (!this.reach[i] || this.foreign(i)) continue;
        if (spare && d <= 26 && w.tree[i] >= 2) close.push([d, i]);
        if (w.tree[i] >= eco && !(spare && d <= 26)) L.lumber.push([d - w.tree[i] * .4 + (S.vals.eco > 40 && d < 5 ? 5 : 0), i]);
        if (w.res[i] === R.BERRY) L.forager.push([d, i]); else if (w.tree[i] > 1 && d < 16 && (x * 7 + y * 13) % 9 === 0) L.forager.push([d + 4, i]);
        if (w.res[i] === R.STONE) L.mason.push([d, i]); if (w.res[i] === R.ORE) L.miner.push([d, i]); if (w.res[i] === R.COAL) L.coal.push([d, i]);
      }
      // Sem mata livre longe (vizinhos, mar), corta só as árvores adultas de perto
      if (L.lumber.length < 12) L.lumber.push(...close);
      // Facilidade de cada recurso: quanto há e a que distância
      const E = { wood: 0, stone: 0, metal: 0 }, D = {}, put = (r, l, f, k) => { for (const [d, i] of l) E[r] += Math.exp(-Math.max(0, d) / 10) * f(i); E[r] = 1 - Math.exp(-E[r] / k); l.sort((a, b) => a[0] - b[0]); const m = l.slice(0, 8); D[r] = m.length ? m.reduce((a, x) => a + Math.max(0, x[0]), 0) / m.length : 60; };
      put('wood', L.lumber, i => w.tree[i] / 3, 9); put('stone', L.mason, i => w.amt[i] / 170, 1.5); put('metal', L.miner, i => w.amt[i] / 170, 1.2);
      let fer = 0, fn = 1; for (let y = -12; y <= 12; y += 2) for (let x = -12; x <= 12; x += 2) if (w.inb(S.cx + x, S.cy + y)) { const i = w.i(S.cx + x, S.cy + y); if (w.terr[i] > T.SHALLOW) { fer += w.fert[i]; fn++; } }
      E.fish = clamp(water / 110, 0, 1) * S.fish; E.wild = clamp(wild / 18, 0, 1); E.farm = clamp(fer / fn / 190, 0, 1); E.game = clamp(this.surveyGame() / 800, 0, 1); this.ease = E; this.dist = D; this.pull = {}; for (const k in RES) this.pull[k] = E[k] * RES[k].trait(S.vals); S.focus = Object.keys(RES).sort((a, b) => this.pull[b] - this.pull[a])[0];
      for (const k in L) this.sites[k] = L[k].sort((a, b) => a[0] - b[0]).slice(0, 60).map(a => a[1]);
      this.wild = wild; this.sea = water; this.river = river;
    }
    harvestTrees(amount) {
      const { w, sites } = this, min = this.S.vals.eco > 62 ? 2 : 1; let got = 0; const per = 11;
      let guard = 0;
      while (got < amount && guard++ < 60) {
        const l = sites.lumber; if (!l.length) break;
        const k = Math.min(l.length - 1, Math.floor(this.rng.next() * 6)), i = l[k];
        if (w.tree[i] < min || w.bld[i]) { l.splice(k, 1); continue; }
        this.cut = (this.cut || 0) + per; w.tree[i]--; w.mark(i); got += per;
        if (w.tree[i] < min) l.splice(k, 1);
      }
      return got;
    }
    mineNode(key, amount) {
      const { w, sites } = this; let got = 0;
      while (got < amount) {
        const l = sites[key]; if (!l.length) break; const i = l[0];
        if (!w.res[i] || !w.amt[i]) { w.res[i] = 0; w.mark(i); l.shift(); continue; }
        w.amt[i]--; got += RES_UNIT;
      }
      return got;
    }

    /* ---------- trabalho ---------- */
    workEff() {
      const S = this.S, v = S.vals;
      let e = (1 - .16 * this.ill('vice')) * (.75 + v.work / 200) * (.7 + S.health / 250) * (.8 + S.happy / 250) * (1 + S.tool);
      if (S.era >= 6 && this.energy) e *= .72 + .28 * clamp(this.energy.ratio, 0, 1);
      return e;
    }
    slots(job) { let n = 0; for (const b of this.S.blds) if (BLD[b.t].job === job && b.p >= 1 && b.hp > 0) n += BLD[b.t].slots; return n; }
    rates() {
      const e = this.workEff(), M = this.M, S = this.S; let f = 0, n = 0;
      for (const b of S.blds) if (b.t === 'farm' && b.p >= 1 && b.hp > 0) { f += (this.w.fert[this.w.i(b.x, b.y)] + this.w.fert[this.w.i(b.x + 1, b.y + 1)]) / 2; n++; }
      const far = r => clamp(1.28 - this.dist[r] / 50, .6, 1.25); // buscar longe rende menos
      const heat = 1 - clamp(S.climate - .6, 0, 1.5) * .16;
      return { farm: 3.3 * e * M.food * (n ? .35 + f / n / 290 : 1) * (S.eff.pest ? .5 : 1) * heat, fish: 3.5 * e * Math.sqrt(M.food) * S.fish * clamp(this.sea / 60, .3, 1) * (S.eff.nofish ? .05 : 1) * (.55 + .45 * clamp(S.boats.length / Math.max(1, this.count('dock')), 0, 1.2)), wild: (S.era ? 2.8 : 2.5) * e * Math.sqrt(M.food), hunt: 4.1 * e * Math.sqrt(M.food) * M.hunt * (S.era > 5 ? .45 : 1), wood: far('wood') * 2.3 * e * M.wood * (1.12 - S.vals.eco / 400), stone: far('stone') * 1.7 * e * M.stone * (1.08 - S.vals.eco / 600), metal: far('metal') * 1.25 * e * M.metal * (1.08 - S.vals.eco / 600) };
    }
    assignJobs() {
      const S = this.S, v = S.vals, rt = this.rates(), workers = [], n = {};
      for (const p of S.people) { const a = p.a / 12; if (a < 14) { p.j = 'child'; p.w = 0; } else if (a > 66) { p.j = 'elder'; p.w = 0; } else workers.push(p); }
      const N = workers.length, cons = this.consumption(), months = S.stock.food / Math.max(1, cons);
      let need = cons * (months < 2 ? 1.6 : months < 4 ? 1.35 : months < 7 ? 1.12 : months < 12 ? .95 : .7), left = N;
      const slot = {}; for (const b of S.blds) { const j = BLD[b.t].job; if (j && b.p >= 1 && b.hp > 0) slot[j] = (slot[j] || 0) + BLD[b.t].slots; }
      const foodMax = Math.floor(N * .86);
      // Comida: cada pessoa vai para onde rende mais, pesado pelos traços do povo. Encher demais um lugar o torna menos atraente.
      { const wc = this.wild * 1.6 + 2, src = [['fisher', 'fish', k => k < (slot.fisher || 0) ? rt.fish : 0, k => 1 - .3 * k / Math.max(1, slot.fisher || 1)], ['farmer', 'farm', k => k < (slot.farmer || 0) ? rt.farm : 0, k => 1 - .25 * k / Math.max(1, slot.farmer || 1)], ['forager', 'wild', k => rt.wild * wc * wc / ((wc + k) * (wc + k + 1)), () => 1], ['hunter', 'game', k => this.huntYield(k + 1, rt.hunt) - this.huntYield(k, rt.hunt), () => 1]]; for (const s of src) n[s[0]] = 0;
        for (let k = 0; k < foodMax && need > 0; k++) { let b = null, bv = .05; for (const s of src) { const y = s[2](n[s[0]]), u = y * s[3](n[s[0]]) * (.6 + .4 * RES[s[1]].trait(v)); if (u > bv) { bv = u; b = s; } } if (!b) break; need -= b[2](n[b[0]]); n[b[0]]++; left--; } }
      n.soldier = Math.min(left, this.troops(N)); left -= n.soldier;
      const jobs = [], add = (j, w, cap) => { if (cap > 0 && w > 0) jobs.push({ j, w, cap, n: 0 }); };
      const g = S.goal ? { ...this.goalCost() } : {}, cap = this.cap(), pr = this.promised(); for (const r in pr) g[r] = (g[r] || 0) + pr[r];
      // O povo pende para o material mais fácil, mas nunca abandona os outros
      const lean = r => .5 + this.pull[r] * .95, keep = r => .6 + this.ease[r] * .8;
      const lack = (r, reserve) => { const t = Math.min(cap.mat, (g[r] || 0) * 1.3 + reserve); return clamp((t - S.stock[r]) / Math.max(1, t), S.stock[r] >= cap.mat ? 0 : .04, 1) * ((g[r] || 0) > S.stock[r] ? 2 : 1); };
      add('lumber', 2.2 * lack('wood', (25 + S.era * 8) * keep('wood')) * lean('wood'), this.sites.lumber.length ? 99 : Math.ceil(N * .06));
      add('mason', 1.9 * lack('stone', (15 + S.era * 14) * keep('stone')) * lean('stone'), S.era || this.sites.mason.length ? 99 : 0);
      if (slot.miner) add('miner', 1.9 * lack('metal', (15 + S.era * 16) * keep('metal')) * lean('metal'), slot.miner * 2);
      const building = S.blds.some(b => !b.gone && (b.p < 1 || b.hp < 100)); if (building) add('builder', 2.2, Math.ceil(N * .25) + 1);
      add('scholar', .6 + v.curio / 45, slot.scholar); add('priest', .2 + v.faith / 90, slot.priest);
      add('guard', .1 + v.milit / 50, slot.guard); add('trader', .8, slot.trader); add('artisan', .7 + v.work / 100, slot.artisan);
      add('doctor', 1.1, slot.doctor); add('ranger', .3 + v.eco / 70, slot.ranger); add('engineer', 4, slot.engineer); add('astro', 3, slot.astro);
      for (const [j, r, base] of [['lumber', 'wood', 25 + S.era * 8], ['mason', 'stone', 15 + S.era * 14], ['miner', 'metal', 15 + S.era * 16]]) { const q = jobs.find(x => x.j === j); if (q) q.cap = Math.min(q.cap, Math.max(2, Math.ceil((Math.min(cap.mat, (g[r] || 0) * 1.3 + base * 2.2 * keep(r)) - S.stock[r]) / (rt[r] * 3)))); }
      let avail = Math.max(0, Math.round(left * (1 - Math.max(0, 55 - v.work) / 220)));
      for (const [j, r] of [['lumber', 'wood'], ['mason', 'stone'], ['miner', 'metal']]) { const q = jobs.find(x => x.j === j); if (q && avail > 3 && S.stock[r] < cap.mat * .6) { q.n = 1; avail--; } }
      while (avail > 0) { // reparte os braços um a um, pelo posto mais carente
        let b = null, bv = 0; for (const j of jobs) if (j.n < j.cap) { const u = j.w / (j.n + 1); if (u > bv) { bv = u; b = j; } }
        if (!b) break; b.n++; avail--;
      }
      for (const j of jobs) n[j.j] = j.n;
      const quota = { ...n }, free = [];
      for (const p of workers) if (quota[p.j] > 0) quota[p.j]--; else free.push(p);
      let fi = 0; for (const j in quota) while (quota[j] > 0 && fi < free.length) { free[fi].j = j; free[fi++].w = 0; quota[j]--; }
      for (; fi < free.length; fi++) { free[fi].j = 'idle'; free[fi].w = 0; }
      // Distribui trabalhadores pelos prédios
      const posts = {}; for (const b of S.blds) { b.wk = 0; const j = BLD[b.t].job; if (j && b.p >= 1 && b.hp > 0) (posts[j] ||= []).push(b); }
      for (const p of workers) { const b = this.byId.get(p.w); if (b && BLD[b.t].job === p.j && b.p >= 1 && b.hp > 0 && b.wk < BLD[b.t].slots) b.wk++; else p.w = 0; }
      for (const p of workers) if (!p.w && posts[p.j]) { const b = posts[p.j].find(b => b.wk < BLD[b.t].slots); if (b) { p.w = b.id; b.wk++; } }
      this.n = n; this.nWork = N;
    }
    consumption() { let c = 0; for (const p of this.S.people) c += p.a < 168 ? .6 : p.j === 'soldier' ? 1.3 : 1; return c * (1 + this.burden() * .2); } /* o que viaja longe se perde no caminho */
    cap() { const g = this.active('granary').length; return { food: 130 + g * 190 + this.S.people.length * 2, mat: 130 + g * 90 + this.S.era * 45 }; }
    housing() { let c = 0; for (const b of this.S.blds) if (b.t === 'house' && b.p >= 1 && b.hp > 0) c += ERAS[b.lv].cap; return c + 4; }

    /* ---------- passagem do tempo ---------- */
    tick() {
      if (this.S.over === 'extinto' || this.S.pending) return false;
      this.S.week++; if (this.fire.size && !this.guest) this.fireStep();
      if ((this.S.week + (this.S.tag || 1)) % 4 === 1) this.monthTick();
      return true;
    }
    monthTick() {
      const S = this.S, rng = this.rng; S.month++;
      for (const m of S.moods) m.l--; S.moods = S.moods.filter(m => m.l > 0);
      const ended = S.mods.filter(m => m.until && m.until <= S.month); if (ended.length) S.mods = S.mods.filter(m => !ended.includes(m));
      for (const k in S.eff) if (--S.eff[k] <= 0) { delete S.eff[k]; if (k === 'drought') this.log('good', 'A chuva voltou.'); if (k === 'plague') this.log('good', 'A epidemia acabou.'); }
      this.computeMods(); if ((S.month + (S.tag || 1)) % 6 === 1 || (this.sites.lumber.length < 6 && S.month % 2)) this.surveySites();
      this.powerTick(); this.assignJobs(); this.produce(); this.construct(); this.researchTick(); this.calendarTick(); this.econTick(); this.armyTick(); this.govTick(); this.apprTick(); this.waterTick(); this.bondTick(); this.demography(); this.environment();
      this.assignHomes(); this.stats(); this.illsTick(); this.wellbeing(); this.disasters(); this.mindsTick(); this.crisisTick(); this.riftTick(); this.ascTick(); this.politics();
      if (S.month % 12 === 0) this.yearly();
      S.mult = Math.exp(Math.log(S.mult) + (Math.log(SS.MULT[S.era]) - Math.log(S.mult)) * .0065); S.peak = Math.max(S.peak, this.people()); S.rng = rng.s;
      this.emit('month');
      if (!S.people.length && S.over !== 'extinto' && !(S.fim && this.planet)) { S.over = 'extinto'; this.log('bad', `${S.name} não existe mais. O vento apaga a última fogueira.`); this.emit('over'); }
    }
    powerTick() {
      const S = this.S; let sup = 0, dem = 0, em = 0;
      if (S.era >= 6 && (S.techs.vapor != null || S.techs.eletricidade != null)) {
        dem = S.people.length * .13 * (S.era - 5);
        for (const b of S.blds) {
          if (b.p < 1 || b.hp <= 0) continue; const d = BLD[b.t]; dem += d.use || 0;
          if (!d.power) continue; let p = d.power * clamp(.4 + .6 * b.wk / d.slots, 0, 1) * (S.eff.drought && b.t === 'nuclear' ? .8 : 1);
          if (b.t === 'coal') { const burn = this.mineNode('coal', RES_UNIT * .6); if (!burn) p *= .3; em += d.poll; }
          sup += p;
        }
      }
      this.energy = { sup, dem, ratio: dem ? sup / dem : 1 }; this.fossil = em;
    }
    produce() {
      const S = this.S, n = this.n, rt = this.rates(), se = this.lseason, Z = this.zone(), st = S.stock, cap = this.cap(), flow = { food: 0, wood: 0, stone: 0, metal: 0, know: 0 };
      const dr = S.eff.drought ? .5 : 1, cold = S.eff.winter ? .25 : 1;
      flow.food += (n.farmer || 0) * rt.farm * Z.farm[se] * dr * cold;
      const fished = (n.fisher || 0) * rt.fish; flow.food += fished;
      if (S.fish < 1 || fished) S.fish = clamp(S.fish + .035 * S.fish * (1 - S.fish) * 4 + .002 - fished / Math.max(120, this.sea * 8) * .08, .03, 1);
      const wc = this.wild * 1.6 + 2, k = n.forager || 0; flow.food += rt.wild * k * wc / (wc + k) * Z.wild[se] * (S.eff.drought ? .75 : 1) * (cold < 1 ? .5 : 1);
      flow.food += this.huntTick(n.hunter || 0, rt.hunt, se) * (cold < 1 ? .6 : 1);
      const mk = (job, rate, t) => { const a = n[job] || 0, inB = Math.min(a, this.slots(job)); return rate * (a + inB * .5) * t; };
      const wantW = st.wood < cap.mat ? mk('lumber', rt.wood, 1) : 0; this.debt = (this.debt || 0) + wantW;
      if (this.debt > 0) { const got = this.harvestTrees(this.debt); this.debt -= got || this.debt; }
      flow.wood += this.sites.lumber.length ? wantW : wantW * .3;
      const dig = (key, want, building) => { if (!want) return 0; this.dug ||= {}; this.dug[key] = (this.dug[key] || 0) + want; if (this.dug[key] >= RES_UNIT) { const g = this.mineNode(key, this.dug[key]); if (!g) { this.dug[key] = 0; } else this.dug[key] -= g; } return this.sites[key].length ? want : want * (building ? .4 : .12); };
      flow.stone += dig('mason', st.stone < cap.mat ? mk('mason', rt.stone, 1) : 0, this.count('quarry'));
      flow.metal += dig('miner', st.metal < cap.mat ? mk('miner', rt.metal, .7) : 0, true);
      // Comércio: troca o que sobra pelo que falta
      const tr = (n.trader || 0) * 1.5 * this.M.trade;
      if (tr) {
        const fr = { food: st.food / cap.food, wood: st.wood / cap.mat, stone: st.stone / cap.mat }; if (S.era >= 2) fr.metal = st.metal / cap.mat;
        const ks = Object.keys(fr).sort((a, b) => fr[a] - fr[b]), lo = ks[0], hi = ks[ks.length - 1];
        if (fr[hi] - fr[lo] > .15) { const q = Math.min(tr, st[hi] * .2); flow[hi] -= q; flow[lo] += q * .9; }
        if (S.era >= 3) flow.know += tr * .06;
      }
      const toolT = clamp((n.artisan || 0) / Math.max(10, this.nWork) * 2.6, 0, .4); S.tool += (toolT - S.tool) * .08;
      const eat = this.consumption(); this.eat = eat;
      const ration = 1 - (S.vals.coop - 50) / 500;
      flow.wood -= Math.min(st.wood, eat * (S.era < 7 ? .035 : .015) * Z.wood[se] * (S.eff.winter ? 2 : 1) * (1 - S.hunt.pelts * .35)); /* peles poupam lenha */
      const prev = { ...st }; for (const r of ['food', 'wood', 'stone', 'metal']) st[r] = Math.max(0, st[r] + flow[r]);
      let hunger = 0, eatR = st.food < eat * 2 ? eat * ration * .92 : eat;
      if (st.food >= eatR) st.food -= eatR; else { hunger = 1 - st.food / eatR; st.food = 0; }
      st.food = Math.min(st.food, cap.food); for (const r of MAT) st[r] = Math.max(Math.min(st[r], cap.mat), Math.min(st[r], prev[r]));
      this.hunger = hunger; flow.food -= eatR; this.flow = flow; this.avgFlow ||= { ...flow };
      for (const r in flow) this.avgFlow[r] += (flow[r] - this.avgFlow[r]) * .12;
    }

    /* ---------- obras ---------- */
    goalCost() { const g = this.S.goal; return !g ? {} : g.boat != null ? BOATS[g.boat].cost : g.up ? this.cost(g.t === 'center' ? 'temple' : g.t, (g.t === 'center' ? .9 : g.re ? .25 : .45) * (this.byId.has(g.up) ? this.farCost(this.byId.get(g.up)) : 1)) : this.cost(g.t); }
    bias() { const o = { ...GOVS[this.S.gov].bias }, p = PATHS[this.S.path].bias; for (const k in p) o[k] = (o[k] || 1) * p[k]; return o; }
    chooseGoal() {
      const S = this.S, v = S.vals, pop = S.people.length, bias = this.bias(), cons = this.consumption(), opt = [], rt = this.rates();
      const blocked = t => (this.noSpot?.[t] || 0) > S.month;
      const want = (t, desired, u) => {
        if (!this.unlocked(t) || blocked(t)) return;
        desired *= Math.sqrt(bias[t] || 1); const c = this.count(t); if (c >= desired) return;
        opt.push({ t, u: u * (bias[t] || 1) * clamp((desired - c) / Math.max(1, desired) + .35, 0, 1.2) });
      };
      const h = this.housing(), crowd = pop / h; if (!blocked('house') && (crowd > .84 || h - pop < 4)) opt.push({ t: 'house', u: (1 + (crowd - .84) * 7) * (bias.house || 1) });
      const pot = (this.count('farm') * 3) * rt.farm + this.slots('fisher') * rt.fish * .8, months = S.stock.food / cons;
      if (pot < cons * 1.25) { want('farm', 999, pot < cons * .9 || months < 2 ? 1.9 : 1.15); if (S.fish > .45 && this.sea > 28) want('dock', 1 + pop / 45, 1 + this.pull.fish * .8); }
      const bk = this.boatKind(), nb = S.boats.filter(b => b.k === bk).length; if (bk >= 0 && this.sea > 12 && nb < 1 + this.count('dock') + pop / 90) opt.push({ boat: bk, u: (S.boats.length ? .6 : 1) + this.pull.fish * .5 });
      want('granary', cons * 9 / 190, .95); const P = this.pull; want('lumber', .9 + pop / 110 * (.6 + P.wood * .7), .6 + P.wood * .4); want('quarry', .9 + pop / 100 * (.6 + P.stone * .7), .6 + P.stone * .4); want('mine', .95 + pop / 75 * (.6 + P.metal * .7), .95 + P.metal * .35);
      want('temple', pop / 60 * (.35 + v.faith / 65), .75); want('school', .5 + pop / 42 * (.35 + v.curio / 70), 1); want('barracks', pop / 75 * (.15 + v.milit / 55), .7);
      if (S.era < 8 && S.hunt.rule !== 'sagrada' && this.game) want('lodge', (n => n ? .6 + n / 5 : 0)(this.n?.hunter || 0), .62 + P.game * .35); { const A = SS.POST[S.army.post], war = this.atWar(); if (pop > 24) want('camp', Math.ceil((war ? A.war : A.share) * pop * .6 / 8 - .12), war ? 1.1 : .7); if (pop > 20) want('fort', Math.min(5, pop / 70 * ({ paz: .1, milicia: .6, defesa: 2, exercito: 1, total: 1 }[S.army.post]) + (war ? 1 : 0)), war ? 1.05 : .55); }
      want('market', pop / 80, .8); want('monument', pop / 120, .4); want('bank', pop / 130 + .3, S.econ.st === 3 ? .95 : .55); want('workshop', pop / 50 * (.5 + v.work / 110), .8);
      want('park', pop / 80 * (.4 + v.liberty / 130 + v.eco / 130), .55); want('hospital', pop / 80, .95); want('ranger', pop / 110 * (v.eco / 50) + (this.st?.deforest > .3 ? 1 : 0), .8);
      if (S.era >= 6 && this.energy.sup < this.energy.dem * 1.08 && !S.blds.some(b => BLD[b.t].power && b.p < 1)) {
        const F = S.flags, e = v.eco / 100, ws = { coal: (1.15 - e) * (F.pref_coal ? 2.2 : F.pref_clean ? .25 : 1) * (this.sites.coal.length ? 1 : .05) / (1 + S.climate), wind: (.2 + e) * (F.pref_clean ? 2 : 1), nuclear: (.5 + v.curio / 160) * (1.1 - e * .7) * (F.pref_nuclear ? 2.5 : 1), solar: (.5 + e * 1.4) * (F.pref_clean ? 2 : 1), fusion: 6 };
        const c = Object.keys(ws).filter(t => this.unlocked(t) && !blocked(t)); if (c.length) { const t = this.rng.weighted(c, k => ws[k] * (bias[k] || 1)); opt.push({ t, u: this.crisis('energia') ? 2.4 : 1.45 }); }
      }
      if (this.unlocked('launch') && !blocked('launch') && !this.count('launch')) opt.push({ t: 'launch', u: 1.7 });
      // A cidade se renova do centro para fora, uma construção por vez e uma época por vez
      const from = PATHS[S.path].from ?? 99, old = S.blds.filter(b => b.p >= 1 && b.hp >= 100 && !b.up && !b.gone && b.t !== 'farm' && b.t !== 'park' && (b.lv < S.era || (b.sty !== S.path && (b.lv >= from || (PATHS[b.sty]?.from ?? 99) <= b.lv))));
      if (old.length) { const far = b => Math.hypot(b.x - S.cx, b.y - S.cy), rank = b => b.lv + far(b) / 11, b = old.reduce((a, c) => rank(c) < rank(a) ? c : a); /* o centro anda na frente, e a periferia fica eras atrás */ opt.push({ t: b.t, up: b.id, re: b.lv >= S.era, u: .62 + Math.min(.4, old.length / S.blds.length * .4) + (b.t === 'house' && crowd > .84 ? .9 : 0) }); }
      opt.sort((a, b) => b.u - a.u); return opt[0] || null;
    }
    construct() {
      const S = this.S, blds = S.blds; let pw = (this.n.builder || 0) * .75 * this.M.build * this.workEff() + .3;
      for (const b of [...blds]) if (b.gone && S.month >= b.gone) this.removeBuilding(b); // o entulho some com o tempo
      // Consertos vêm primeiro
      for (const b of blds) if (b.hp < 100 && b.p >= 1 && !b.gone && pw > 0) {
        const was = b.hp, d = Math.min(100 - b.hp, pw * 12), c = this.cost(b.t === 'center' ? 'house' : b.t, .45 * d / 100); if (!this.canPay(c)) continue; this.pay(c); b.hp += d; pw -= d / 12; if (b.hp >= 100) delete b.wd; if (b.hp >= 100 && was < 100) this.w.mark(this.w.i(b.x, b.y));
      }
      for (const b of blds) if (b.p < 1 && pw > 0) {
        const W = BLD[b.t].work * (1 + S.era * .05), d = Math.min((1 - b.p) * W, pw); b.p += d / W; pw -= d;
        if (b.p > .999) { b.p = 1; this.pave(b); if (b.t === 'house') this.homesDirty = true; this.emit('built', { b }); if (b.t !== 'house' && b.t !== 'farm' && !S.flags['first_' + b.t]) { S.flags['first_' + b.t] = 1; this.log('good', `Primeira construção do tipo: ${this.bname(b)}.`, b.x, b.y); } }
      }
      // Reformas: a construção segue em uso, entre andaimes, até ficar pronta
      for (const b of blds) if (b.up && pw > 0) { if (b.hp <= 0 || b.gone) { b.up = null; continue; } const W = BLD[b.t].work * (b.up.lv > b.lv ? .55 : .3) * (1 + S.era * .05) * this.farCost(b), d = Math.min((1 - b.up.p) * W, pw); b.up.p += d / W; pw -= d; if (b.up.p > .999) { b.lv = b.up.lv; b.sty = b.up.sty; b.gv = S.gov; b.up = null; if (b.t === 'house') this.homesDirty = true; this.w.mark(this.w.i(b.x, b.y)); this.emit('built', { b, up: true }); } }
      this.worksTick(); this.wallTick(); this.roadTick(); this.spanTick();
      S.boats = S.boats.filter(b => S.month - b.m < BOATS[b.k].life * 12); // barcos velhos apodrecem
      const open = Math.floor(blds.reduce((n, b) => n + (b.p < 1 ? 1 : b.up ? .5 : 0), 0)), max = 1 + Math.floor(S.people.length / 55);
      if (!S.goal || S.month % 5 === 0) S.goal = this.chooseGoal();
      for (let k = open; k < max && S.goal; k++) {
        const c = this.goalCost(); if (!this.spare(c, S.goal.u > 1.5)) break;
        if (S.goal.boat != null) { this.pay(c); const b = BOATS[S.goal.boat]; S.boats.push({ k: S.goal.boat, m: S.month }); if (!S.flags['boat' + S.goal.boat]) { S.flags['boat' + S.goal.boat] = 1; this.log('good', `${b.name}: o primeiro toca a água.`, S.cx, S.cy); } if (this.seaRange !== this.boatRange()) this.explore(); }
        else if (S.goal.up) { const b = this.byId.get(S.goal.up); if (b && !b.up) { this.pay(c); b.up = { lv: Math.min(S.era, b.lv + (S.era - b.lv > 2 ? 2 : 1)), sty: S.path, p: 0 }; this.w.mark(this.w.i(b.x, b.y)); } }
        else {
          const p = this.findSpot(S.goal.t);
          if (!p) { this.noSpot ||= {}; this.noSpot[S.goal.t] = S.month + 36; S.goal = this.chooseGoal(); continue; }
          this.pay(c); this.addBuilding(S.goal.t, p.x, p.y);
        }
        S.goal = this.chooseGoal();
      }
    }

    /* ---------- conhecimento e eras ---------- */
    techCost(id) { const t = TECHS[id]; return Math.round(t.cost * (1.65 + t.era * .13) * (this.planet ? 1 - this.planet.learned(this, id) : 1)); }
    // O que impede uma descoberta (lista vazia = pode ser pesquisada)
    techLack(id) { const t = TECHS[id], S = this.S, o = (t.req || []).filter(r => S.techs[r] == null).map(r => TECHS[r].name.toLowerCase()); if (t.b && !this.active(t.b).length) o.push('ter ' + (Array.isArray(BLD[t.b].name) ? BLD[t.b].name[Math.max(2, S.era)] : BLD[t.b].name).toLowerCase()); if (t.water && this.sea <= 12) o.push('água por perto'); return o; }
    techOptions() { return TECH_LIST.filter(t => !t.branch && (!t.path || t.path === this.S.path) && t.era <= this.S.era && this.S.techs[t.id] == null && !this.techLack(t.id).length); }
    // Descobertas que contam para a era: as de água não contam em terras secas
    eraSet() { const S = this.S, all = TECH_LIST.filter(t => !t.branch && t.era === S.era && (!t.path || t.path === S.path)), ts = all.filter(t => !t.water || this.sea > 12 || S.techs[t.id] != null); return { ts, have: ts.filter(t => S.techs[t.id] != null).length, need: Math.min(ts.length, all.length - 1) }; }
    researchTick() {
      const S = this.S, v = S.vals, n = this.n, pop = S.people.length;
      let k = pop * .034 * (.5 + v.curio / 100) + (n.idle || 0) * .05 + (n.priest || 0) * (.08 + v.faith / 900) + pop * .011 * Math.max(v.eco, v.faith) / 100 + (n.scholar || 0) * .42 * (.75 + v.curio / 200) * (S.era >= 6 ? .6 + .4 * clamp(this.energy.ratio, 0, 1) : 1);
      k *= this.M.know * (.75 + S.happy / 240) * (.95 + v.liberty / 1000) * (this.hunger > .2 ? .4 : 1);
      this.flow.know = k; this.avgFlow.know = (this.avgFlow.know || k) * .9 + k * .1; S.know += k;
      if (!S.research) {
        const o = this.techOptions();
        if (o.length) S.research = this.rng.weighted(o, t => { let s = 1; for (const a in t.aff || {}) s += t.aff[a] * (v[a] - 40) / 35; for (const r in RES) if (RES[r].tech.includes(t.id)) s += this.pull[r] * 1.3; return Math.max(.12, s) * (t.era < S.era ? 1.5 : 1) * ((KEY_TECH[t.era] || []).includes(t.id) || t.path ? 3 : 1) * this.econPull(t.id); }).id;
      }
      const ready = S.research && S.know >= this.techCost(S.research), mat = ready ? this.techMat(S.research) : null, eraReady = S.era < 9 && !this.eraNeeds(true).length; S.wait = (ready && !this.canPay(mat)) || (eraReady && !this.canPay(this.eraCost())) ? S.wait + 1 : 0;
      if (ready && !this.canPay(mat)) S.know = Math.min(S.know, this.techCost(S.research) * 1.4);
      if (ready && this.canPay(mat)) {
        this.pay(mat); const t = TECHS[S.research]; S.know -= this.techCost(t.id); S.techs[t.id] = S.month; for (const g of SS.IDEAS[t.id] || []) S.ideas[g] = 1; S.research = null; this.computeMods();
        this.log('tech', `Descoberta: ${t.name}.`, S.cx, S.cy); this.emit('tech', { t });
      }
      if (S.know > 4000 && !S.research) S.know = 4000;
      if (!this.eraNeeds().length) this.advanceEra();
    }
    // Que encruzilhadas fazem sentido agora? Quem segue a história vê os caminhos que se abrem nesta era.
    // Quem já escolheu um caminho só é chamado quando há uma fusão possível com ele.
    pathOffers() {
      const S = this.S, P = Object.values(PATHS), no = S.noFuse || []; if (S.path === 'classico') return S.era - (S.pathNo ?? -9) < 2 ? [] : P.filter(p => p.id !== 'classico' && !p.special && !p.mix && S.era >= p.from && S.era <= p.from + 1 && p.req(this)).map(p => p.id); if (PATHS[S.path].mix || S.era - (S.fuseNo ?? -9) < 3) return []; /* quem recusou uma fusão não é chamado de novo tão cedo */
      return P.filter(p => p.mix && !no.includes(p.id) && p.mix.includes(S.path) && p.from <= S.era && (() => { const o = PATHS[p.mix.find(q => q !== S.path)]; return o.from <= S.era && (o.req(this) || (PATHS[S.path].up || []).includes(p.id)); })()).map(p => p.id);
    }
    // O que falta para a próxima era (lista vazia = pronto)
    eraNeeds(noMat) {
      const S = this.S, o = []; if (S.era >= 9) return ['última era'];
      const { have, need } = this.eraSet();
      if (have < need) o.push(`mais ${need - have} ${need - have > 1 ? 'descobertas' : 'descoberta'}`);
      const own = S.path + '_' + S.era; if (TECHS[own] && S.techs[own] == null) o.push(TECHS[own].name);
      for (const k of KEY_TECH[S.era] || []) if (!S.techs[k]) o.push(TECHS[k].name);
      if (S.people.length < ERAS[S.era].pop) o.push(`população de ${this.P(ERAS[S.era].pop)}`);
      if (S.stab < 30) o.push('mais estabilidade'); if (!noMat) o.push(...this.short(this.eraCost()));
      return o;
    }
    advanceEra() {
      const S = this.S; this.pay(this.eraCost()); S.cal0 = Math.max(S.cal, S.cal0 + this.eraYears()); S.era++; S.eraStart.push(S.month);
      this.w.mark(this.w.i(S.cx, S.cy)); this.mood('happy', 8, 4); this.mood('stab', 5, 4); this.surveySites();
      this.log('era', `${this.eraName()}: ${ERAS[S.era].intro}`, S.cx, S.cy);
      if (S.era === 1) for (const b of S.blds) this.pave(b);
      this.w.roadsDirty = true;
      if (!S.pendPath && this.pathOffers().length) S.pendPath = { at: S.month + 14 }; /* uma tentativa já marcada não vira outra proposta */
      this.emit('era', { era: S.era });
    }

    /* ---------- calendário ----------
       O ano avança com o progresso: a Pré-história leva milênios, a Era Digital leva décadas. Sociedades exemplares encurtam
       um pouco a história; as paradas no tempo veem os séculos passarem. */
    eraProgress() { const S = this.S; if (S.era >= 9) return 1; const q = this.eraSet(), n = q.need + 1; let h = q.have; const r = S.research; if (r && TECHS[r].era === S.era) h += clamp(S.know / this.techCost(r), 0, 1); return clamp(h / (n - 1), 0, 1); }
    eraYears() { const S = this.S, e = S.era; if (e >= 9) return 0; const d = HIST[e + 1] - HIST[e], late = S.cal0 - HIST[e] > d * .3 ? .75 : 1; return d * (1 - (e < 3 ? .012 : .12) * Math.max(0, S.q - .5) * 2) * late * (S.alien ? .3 : 1); }
    calendarTick() {
      const S = this.S, e = S.era, base = e >= 9 ? 1 / 12 : (HIST[e + 1] - HIST[e]) / ERA_CYCLES[e] / 12, goal = S.cal0 + this.eraYears() * this.eraProgress();
      const r = Math.max(e >= 9 ? base : base * (S.alien ? .12 : .3), Math.min(base * 5, (goal - S.cal) * .22)); S.cal += r; S.scale += (r * 12 - S.scale) * .1;
      const avg = Object.values(S.ills).reduce((a, b) => a + b, 0) / 6, q = clamp((Math.min(S.happy, S.stab) - 58) / 22, 0, 1) * clamp(1 - (avg - 18) / 22, 0, 1); S.q += (q - S.q) * .02;
    }

    /* ---------- gente ---------- */
    demography() {
      const S = this.S, rng = this.rng, v = S.vals, pop = S.people.length, house = this.housing(), fm = S.stock.food / Math.max(1, this.eat);
      const room = clamp((house * 1.12 - pop) / (house * .12 + 1), .06, 1), food = this.hunger > 0 ? .05 : clamp(.45 + fm * .2, 0, 1.1);
      const br = .0112 * (.4 + v.birth / 83) * room * food * (Math.max(pop < 45 && fm > 4 ? .86 : 0, .55 + S.happy / 130)) * this.M.birth * (S.era >= 7 ? .8 : 1) * (pop > 420 ? .15 : pop > 340 ? .5 : 1) * (pop < 30 ? 1.25 : 1) * (pop < 70 && fm > 4 && this.hunger <= 0 ? 1 + (70 - pop) / 70 * .9 : 1); /* terra vazia e celeiro cheio: as famílias crescem */
      const life = 36 + S.health * .52 + (this.boon('long') ? 16 : 0), born = [], dead = []; const plague = S.eff.plague ? .011 * (1.5 - S.health / 100) / (1 + (this.n.doctor || 0) / Math.max(1, pop) * 30) : 0;
      for (const p of S.people) {
        p.a++; const a = p.a / 12;
        let d = .00035 * (1.6 - S.health / 100) + (a < 2 ? .0025 * (1.4 - S.health / 100) : 0) + Math.exp((a - life) / 6.5) * .006 + plague * (a < 5 || a > 55 ? 1.7 : 1);
        if (this.hunger > .05) d += this.hunger * .03 * (a < 6 || a > 55 ? 1.8 : 1) * (1.3 - v.coop / 160);
        if (S.eff.winter && S.stock.wood < 5) d += .004 * (1 - S.hunt.pelts * .7);
        if (rng.chance(d)) dead.push(p); else if (p.s && a > 16 && a < 43 && rng.chance(br)) born.push(p);
      }
      if (dead.length) { const k = new Set(dead); S.people = S.people.filter(p => !k.has(p)); S.died += this.people(dead.length); if (this.hunger > .3 && dead.length > 1 && S.month - (this.lastHunger || -99) > 12) { this.lastHunger = S.month; this.log('bad', 'A fome leva os mais frágeis.'); this.mood('happy', -8, 3); } }
      for (const m of born) { this.addPerson(0, undefined, m.h); S.born += S.mult; }
      if (born.length) this.emit('born', { p: born[0] });
      if (S.month % 12 === 6) {
        if (S.happy > 62 && house - pop > 3 && fm > 3 && rng.chance(.5 - .45 * this.ill('intol'))) { const n = rng.int(2, 3 + Math.floor(S.era / 2)); for (let i = 0; i < n; i++) this.addPerson(rng.range(16, 35)); this.log('info', `${this.P(n)} viajantes gostaram do lugar e ficaram.`); }
        else if (pop > 2 && pop < 18 && fm > 2 && S.era && rng.chance(.5)) { const n = rng.int(2, 4); for (let i = 0; i < n; i++) this.addPerson(rng.range(16, 34)); this.log('info', `Parentes que tinham partido voltam para casa: ${this.P(n)}.`); }
        else if (S.happy < 30 && pop > 26) { const n = Math.ceil(pop * .05); this.lose(n, false); this.log('bad', `${this.P(n)} pessoas foram embora em busca de uma vida melhor.`); }
      }
    }
    lose(n, die = true) { n = Math.min(Math.round(n), this.S.people.length); for (let i = 0; i < n; i++) this.S.people.splice(Math.floor(this.rng.next() * this.S.people.length), 1); if (die) this.S.died += this.people(n); return n; }
    assignHomes() {
      const S = this.S, occ = new Map(), hs = S.blds.filter(b => b.t === 'house' && b.p >= 1 && b.hp > 0); for (const b of hs) occ.set(b.id, 0);
      for (const p of S.people) { if (occ.has(p.h) && occ.get(p.h) < ERAS[this.byId.get(p.h).lv].cap + 1) occ.set(p.h, occ.get(p.h) + 1); else p.h = 0; }
      let k = 0; for (const p of S.people) if (!p.h) { while (k < hs.length && occ.get(hs[k].id) >= ERAS[hs[k].lv].cap) k++; if (k >= hs.length) break; p.h = hs[k].id; occ.set(p.h, occ.get(p.h) + 1); }
      this.occ = occ;
    }

    /* ---------- ambiente ---------- */
    environment() {
      const { S, w, rng } = this, M = this.M, v = S.vals, k = M.poll * (1.2 - v.eco / 250); let emit = 0;
      for (const b of S.blds) {
        if (b.p < 1 || b.hp <= 0) continue; const d = BLD[b.t]; let p = d.poll || 0;
        if (b.t === 'workshop') p *= S.era >= 6 ? .4 + .6 * b.wk / d.slots : .06;
        if (b.t === 'house') p = S.era >= 6 && b.lv >= 5 ? .09 : 0; if (!p) continue;
        if (p > 0) { p *= k; emit += p; }
        const i = w.i(b.x, b.y); w.poll[i] = clamp(w.poll[i] + p * 70, 0, 140);
      }
      this.emis = emit; if (emit > 0) w.smoky = true; const warm = this.fossil * k * .00018 + emit * .00002;
      if (this.guest) { const H = this.planet?.host; if (H) { H.S.climate = clamp(H.S.climate + warm * .45, 0, 3); S.climate = H.S.climate; } this.plantTick(); return; }
      if (w.smoky || this.hadPoll) { w.smoky = false; // espalha, dissipa e é absorvida pelas árvores
        const P = w.poll, Q = (this.buf && this.buf.length === P.length ? this.buf : (this.buf = new Float32Array(P.length))), W = w.W, H = w.H; let any = 0;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const i = y * W + x, c = P[i], a = x ? P[i - 1] : w.wrap ? P[i + W - 1] : 0, b = x < W - 1 ? P[i + 1] : w.wrap ? P[i - W + 1] : 0, u = y ? P[i - W] : 0, d = y < H - 1 ? P[i + W] : 0;
          let q = c + (a + b + u + d - 4 * c) * .17; q *= .95 - w.tree[i] * .014; if (q < .02) q = 0; any += q; Q[i] = q;
          if ((q / 14 | 0) !== (c / 14 | 0)) w.mark(i);
        }
        w.poll = Q; this.buf = P; this.hadPoll = any > 1;
      }
      this.faunaMonth();
      S.climate = clamp(S.climate + warm - .00045 - (S.techs.terraforma ? .0015 : 0), 0, 3);
      // Florestas crescem e se espalham
      const n = Math.ceil(w.n / 100), dr = S.eff.drought ? .2 : 1;
      for (let j = 0; j < n; j++) {
        const i = Math.floor(rng.next() * w.n), t = w.terr[i]; if (t < T.SAND || t > T.HILL || w.bld[i] || w.road[i] || w.poll[i] > 45) continue;
        if (w.tree[i] && w.tree[i] < 3) { if (rng.chance(.16 * dr)) { w.tree[i]++; } }
        else if (!w.tree[i] && !w.res[i] && w.fert[i] > 45) { const x = i % w.W, y = i / w.W | 0; let s = 0; for (const [dx, dy] of D4) if (w.inb(x + dx, y + dy) && w.tree[w.i(x + dx, y + dy)] > 1) s++; if (rng.chance((.002 + .04 * s) * dr)) w.tree[i] = 1; }
        if (t === T.DIRT && rng.chance(.03)) { w.setTerr(i, T.MEADOW); }
      }
      this.plantTick();
    }
    plantTick() {
      const { S, rng } = this, v = S.vals; let plant = (this.n.ranger || 0) * .9 + (v.eco > 65 ? (v.eco - 65) / 35 * S.people.length * .02 : 0) + (S.era && this.ease.wood < .15 && S.stock.wood < 90 ? Math.min(4, .4 + S.people.length * .045) : 0); /* sem lenha por perto, até quem despreza a mata replanta */ while (plant > 0) { if (plant < 1 && !rng.chance(plant)) break; plant--; this.plantOne(); }
    }
    plantOne() { const { S, w, rng } = this; for (let t = 0; t < 12; t++) { const r = rng.range(6, 24), a = rng.range(0, 6.283), x = Math.round(S.cx + Math.cos(a) * r), y = Math.round(S.cy + Math.sin(a) * r); if (!w.inb(x, y)) continue; const i = w.i(x, y); if (w.terr[i] >= T.SAND && w.terr[i] <= T.HILL && !w.bld[i] && !w.road[i] && w.res[i] === 0 && w.tree[i] < 3) { w.tree[i]++; if (w.terr[i] === T.DIRT) w.setTerr(i, T.MEADOW); return true; } } return false; }
    ignite(i) { const w = this.w; if (this.fire.has(i) || w.isWater(i)) return; if (!w.tree[i] && !w.bld[i]) return; this.fire.set(i, 5 + this.rng.int(0, 4)); }
    fireStep() {
      const { w, rng, S } = this, fight = 1 / (1 + (this.n.ranger || 0) * .12 + (this.n.guard || 0) * .04 + S.era * .05), burnt = this.burnt || (this.burnt = new Set());
      for (const [i, t] of [...this.fire]) {
        const x = i % w.W, y = i / w.W | 0;
        if (w.tree[i] && rng.chance(.4)) { w.tree[i]--; w.mark(i); }
        const o = w.bld[i] && this.ownerOf(w.bld[i]), b = o && o.byId.get(w.bld[i]); if (b && !b.gone) { if (o === this) burnt.add(b.id); if (o.damage(b, 12, 'incendio') && o.byId.has(b.id) && rng.chance(o.wreckChance(b, 'incendio')) && (o.burnLost || 0) < o.wreckCap('incendio')) { o.burnLost = (o.burnLost || 0) + 1; o.destroy(b); } }
        if (t <= 1 || (!w.tree[i] && !b)) { this.fire.delete(i); continue; } this.fire.set(i, t - 1);
        for (const [dx, dy] of D4) if (w.inb(x + dx, y + dy)) { const j = w.i(x + dx, y + dy), f = w.tree[j] ? .105 + w.tree[j] * .02 : w.bld[j] && !w.soft[j] ? .05 : 0; if (f && rng.chance(f * fight * (S.eff.drought ? 1.5 : 1) * (this.season === 3 ? .5 : 1))) this.ignite(j); }
      }
      if (!this.fire.size) { if (burnt.size) { const n = this.burnLost || 0, m = burnt.size - n; this.log('bad', `O fogo ${[n && `destruiu ${n}`, m && `danificou ${m}`].filter(Boolean).join(' e ')} ${burnt.size > 1 ? 'construções' : 'construção'}.`); } this.burnt = null; for (const q of this.planet ? this.planet.sims : [this]) q.burnLost = 0; this.emit('fireout'); }
    }
    damage(b, v, id) { const was = b.hp; b.hp = Math.max(b.t === 'center' ? (v >= 90 ? 3 : 20) : 0, b.hp - v); if (MARK[id]) b.wd = MARK[id]; this.w.mark(this.w.i(b.x, b.y)); if (was > 0 && b.hp <= 0) { if (b.t === 'farm') this.removeBuilding(b); return true; } return false; }

    // Chance de uma construção ser perdida de vez, conforme o desastre, a época e o tipo
    wreckChance(b, id) { const k = WRECK[id]; return k ? clamp(k.p[matOf(b)] * (this.S.techs.siderurgia != null && b.lv > 5 ? .85 : 1) * (1 + .25 * this.ill('corrup')), 0, 1) : 0; }
    matName(b) { return MATN[MATS[matOf(b)]]; }
    // Teto de perdas por evento. Cai quando a cidade já perdeu muito há pouco tempo ou ainda é pequena.
    wreckCap(id) { const n = this.S.blds.length, tired = clamp(1 - this.S.loss / (n * .25 + 1), id === 'ataque' || id === 'bomba' ? .65 : .3, 1); return this.S.people.length < 20 ? 1 : Math.max(1, Math.round(n * WRECK[id].cap * tired)); }
    destroy(b) {
      const S = this.S; if (b.t === 'center') return false; if (b.t === 'house' && this.active('house').length <= 2) return false;
      if (b.t === 'farm' || b.t === 'park') { S.loss += .1; this.removeBuilding(b); return true; } S.loss++; S.lost = (S.lost || 0) + 1;
      b.hp = 0; b.gone = S.month + 30; this.w.mark(this.w.i(b.x, b.y)); return true;
    }
    // Para o painel de riscos: o que um desastre pode fazer com a cidade de hoje
    exposure(id) { const k = WRECK[id]; if (!k) return null; const by = {}; let s = 0, n = 0; for (const b of this.S.blds) if (b.t !== 'center' && !b.gone) { const c = this.wreckChance(b, id), m = this.matName(b); s += c; n++; if (c > .09) by[m] = (by[m] || 0) + c; } return { cap: this.wreckCap(id), chance: n ? s / n : 0, weak: Object.keys(by).sort((a, b) => by[b] - by[a]).slice(0, 3) }; }

    localTrees() { const { S, w } = this; let s = 0; for (let y = Math.max(0, S.cy - 26); y <= Math.min(w.H - 1, S.cy + 26); y++) for (let x = Math.max(0, S.cx - 26); x <= Math.min(w.W - 1, S.cx + 26); x++) if ((x - S.cx) ** 2 + (y - S.cy) ** 2 <= 676) s += w.tree[w.i(x, y)]; return s; }

    /* ---------- estatísticas e bem-estar ---------- */
    stats() {
      const { S, w } = this, pop = S.people.length; let pol = 0, n = 0;
      for (const b of S.blds) { pol += w.poll[w.i(b.x, b.y)]; n++; }
      if (S.month % 6 === 0 || this.treeNow == null) this.treeNow = this.localTrees();
      const cov = (t, per) => { let k = 0; for (const b of S.blds) if (b.t === t && b.p >= 1 && b.hp > 0) k += BLD[t].slots ? .3 + .7 * b.wk / BLD[t].slots : 1; return clamp(k * per / Math.max(12, pop), 0, 1); };
      this.st = { pop, happy: S.happy, stab: S.stab, health: S.health, foodMonths: S.stock.food / Math.max(1, this.eat || this.consumption()), poll: n ? pol / n : 0, deforest: clamp(1 - this.treeNow / S.trees0, 0, 1), house: this.housing(), cov: { temple: cov('temple', 60), park: cov('park', 80), market: cov('market', 80), monument: cov('monument', 130), hospital: cov('hospital', 80), guard: cov('barracks', 75), school: cov('school', 50) }, fit: this.fit(GOVS[S.gov].lean) };
      this.st.defense = ((this.n?.guard || 0) * 2.2 + pop * .12 * (.3 + S.vals.milit / 70)) * this.M.defense * (1 + S.era * .12);
      return this.st;
    }
    /* ---------- mazelas ---------- */
    illsTick() {
      const { S, st } = this, v = S.vals, c = st.cov, I = S.ills, g = this.govBlend('ills'), p = PATHS[S.path].ills, ten = clamp((S.month - (S.govHist.at(-1)?.m || 0)) / 12 / 6, 0, 10), W = {};
      const FI = this.faithIlls(), sad = 52 - S.happy, set = (k, list) => { W[k] = [['Propensão do povo', S.tend[k] * .62], ['Governo', g[k] || 0], ['Religião', FI[k] || 0], ['Economia', this.econIll(k)], ['Caminho da sociedade', p[k] || 0], ...list]; const t = clamp(W[k].reduce((a, x) => a + x[1], 0), 2 + S.tend[k] * .13, 100); I[k] += (t - I[k]) * .045; };
      set('crime', [['Desigualdade', I.inequal * .22], ['Vícios', I.vice * .12], ['Corrupção', I.corrup * .1], ['Humor do povo', sad * .3], ['Fome', this.hunger * 22], ['Tamanho da cidade', st.pop / 40], ['Guardas', -c.guard * 13], ['Cooperação', -(v.coop - 50) * .1]]);
      set('corrup', [['Tempo no poder', ten], ['Desigualdade', I.inequal * .12], ['Tamanho do governo', st.pop / 34], ['Liberdade', -(v.liberty - 50) * .13], ['Escolas', -c.school * 7], ['Cooperação', -(v.coop - 50) * .08]]);
      set('inequal', [['Cooperação', -(v.coop - 50) * .36], ['Mercados', c.market * 7], ['Corrupção', I.corrup * .16], ['Vida urbana', S.era * 1.1], ['Escolas e hospitais', -(c.school + c.hospital) * 4]]);
      set('intol', [['Liberdade', -(v.liberty - 50) * .22], ['Curiosidade', -(v.curio - 50) * .12], ['Fanatismo', I.fanat * .15], ['Medo do crime', I.crime * .1], ['Epidemia', S.eff.plague ? 10 : 0], ['Combatividade', (v.milit - 40) * .1], ['Escolas', -c.school * 8]]);
      set('fanat', [['Espiritualidade', (v.faith - 50) * .26], ['Curiosidade', -(v.curio - 50) * .15], ['Intolerância', I.intol * .15], ['Instabilidade', (50 - S.stab) * .18], ['Escolas', -c.school * 9]]);
      set('vice', [['Humor do povo', sad * .3], ['Ritmo de trabalho', (v.work - 50) * .12], ['Desigualdade', I.inequal * .12], ['Vida urbana', S.era * .8], ['Jardins e templos', -(c.park + c.temple) * 5], ['Hospitais', -c.hospital * 6]]);
      const leak = .012 * this.ill('crime') + .016 * this.ill('corrup'); if (leak) for (const r in S.stock) S.stock[r] *= 1 - leak; this.leak = leak; this.whyIll = W; S.loss *= .985;
    }
    wellbeing() {
      const { S, st, M } = this, v = S.vals, c = st.cov, crowd = Math.max(0, st.pop / st.house - 1), just = clamp(.42 + v.coop / 86, .5, 1.12), hard = clamp(1.28 - v.milit / 150, .62, 1.05), H = [], K = [], Q = [], starve = this.hunger;
      const h = (n, x) => H.push([n, x]), k = (n, x) => K.push([n, x]), q = (n, x) => Q.push([n, x]);
      h('Base', 46); if (S.era) h('Expectativas da época', -S.era * 2.7); h('Governo e saberes', M.happy); h('Comida', starve > 0 ? -30 * starve - 8 : st.foodMonths > 3 ? 7 : st.foodMonths > 1 ? 2 : -5); h('Moradia', crowd ? -crowd * 45 : 4);
      h('Cultura e praças', c.temple * 4 * (.4 + v.faith / 80) + c.park * 6 + c.market * 4 + c.monument * 4); h('Poluição', -st.poll * .4); h('Ritmo de trabalho', -(v.work - 50) * .17); h('Liberdade', (v.liberty - 50) * .07); h('Afinidade com o governo', st.fit * 11);
      h('Acontecimentos', this.moodSum('happy')); if (S.era >= 6) h('Energia', this.energy.ratio < .95 ? -(1 - this.energy.ratio) * 14 : 2); h('Saúde', (S.health - 55) * .1); const I = this.ill; h('Criminalidade', -15 * I('crime') * hard); h('Desigualdade', -13 * I('inequal') * just); /* cada povo sente a vida conforme o que valoriza */ if (v.milit > 52) h('Honra das armas', (v.milit - 52) / 48 * (6 + c.guard * 5 + (S.month - S.army.fought < 120 && S.army.won > S.army.lost ? 5 : 0))); if (v.work > 55) h('Gosto pelo ofício', (v.work - 55) / 45 * (5 + c.market * 6 * (1.3 - v.coop / 100))); h('Intolerância', -7 * I('intol')); h('Corrupção', -6 * I('corrup'));
      k('Base', 48); if (S.era) k('Vida mais complexa', -S.era * 1.9); k('Governo e saberes', M.stab); k('Alegria do povo', (S.happy - 50) * .5); k('Cooperação', (v.coop - 50) * .12); k('Fé comum', c.temple * 7 * (.3 + v.faith / 75)); k('Guardas', c.guard * 5); k('Afinidade com o governo', st.fit * 13); k('Espírito livre', -(v.liberty - 50) * .08); k('Tamanho da sociedade', -st.pop / 38); k('Acontecimentos', this.moodSum('stab')); if (c.monument) k('Monumentos', c.monument * 4); if (S.era >= 7) k('Aprovação do governo', (S.appr.v - 52) * .18); k('Corrupção', -14 * I('corrup')); k('Criminalidade', -9 * I('crime') * hard); k('Desigualdade', -11 * I('inequal') * just); if (v.milit > 52) k('Disciplina', (v.milit - 52) / 48 * 7); if (v.work > 55) k('Contratos e palavra dada', (v.work - 55) / 45 * (3 + c.market * 4)); k('Fanatismo', -9 * I('fanat'));
      q('Base', 50); if (S.era) q('Doenças da época', -S.era * 3.4); q('Saberes e governo', M.health); q('Alimentação', starve > 0 ? -32 * starve - 6 : 5); q('Poluição', -st.poll * .6); q('Hospitais', c.hospital * 13); q('Densidade', -Math.min(16, st.pop / 22) - crowd * 18); q('Ritmo de trabalho', -(v.work - 50) * .11); if (S.climate > .5) q('Clima alterado', -(S.climate - .5) * 8); q('Vícios', -13 * I('vice')); q('Violência', -5 * I('crime'));
      const sum = a => { const t = a.reduce((s, x) => s + x[1], 0); return clamp(t > 68 ? 68 + (t - 68) * .5 : t, 0, 100); };
      S.happy += (sum(H) - S.happy) * .1; S.stab += (sum(K) - S.stab) * .09; S.health += (sum(Q) - S.health) * .08;
      this.why = { happy: H, stab: K, health: Q };
    }
    // Os valores caminham devagar para o jeito como o povo vive
    drift() { const S = this.S, L = influences(this); this.whyVal = L; for (const k in L) { const t = clamp(S.vals0[k] + L[k].reduce((a, x) => a + x[1], 0), 0, 100); S.vals[k] = clamp(S.vals[k] + clamp((t - S.vals[k]) * (S.trans ? .1 : .035), S.trans ? -2.4 : -.8, S.trans ? 2.4 : .8), 0, 100); } }
    yearly() {
      const S = this.S, st = this.st; S.hist.push([this.year - 1, this.people(), Math.round(S.happy), Math.round(S.stab), Math.round(st.poll * 10) / 10, Math.round((1 - st.deforest) * 100), Math.round(this.avgFlow.know * 10) / 10, Math.round(S.climate * 100) / 100]);
      if (S.hist.length > 1200) S.hist = S.hist.filter((_, i) => i % 2);
      S.hist.at(-1).push(...Object.keys(ILLS).map(k => Math.round(S.ills[k])), Math.round(S.econ.gdp * S.mult)); S.cals.push(Math.round(S.cal)); if (S.era) for (let k = 0; k < 3; k++) this.pave(this.rng.pick(S.blds.filter(b => b.p >= 1 && b.hp > 0))); this.transYear(); this.drift(); this.figuresYear(); this.faithYear();
      S.yearPop.push(st.pop); if (S.yearPop.length > 10) S.yearPop.shift();
      const mx = Math.max(...S.yearPop); if (mx > 30 && st.pop < mx * .5 && !S.mods.some(m => m.n === 'Idade das trevas')) { S.mods.push({ n: 'Idade das trevas', mods: { know: -.4, build: -.15 }, until: S.month + 180 }); this.log('bad', 'Tanta gente se foi que saberes inteiros se perderam. Começa uma idade das trevas.'); S.know *= .3; if (S.era >= 6 && S.path !== 'apoc') S.pendPath = { at: S.month + 6, apoc: true }; }
      this.emit('year');
    }

    /* ---------- desastres ---------- */
    // Riscos atuais: p = chance por ano. "cause" explica o porquê ao jogador.
    risks() {
      const { S, w, st } = this, d = st.deforest, o = [], era = S.era, k = S.disasters / 50, pc = x => Math.round(x * 100) + '%';
      const add = (id, name, kind, p, cause) => { p = clamp(p * k, 0, .9); if (p > .0015) o.push({ id, name, kind, p, cause }); };
      if (!this.geo || this.geo.v !== w.version) { let hill = 0, peak = -1, sea = 0; for (let y = -16; y <= 16; y++) for (let x = -16; x <= 16; x++) { const X = S.cx + x, Y = S.cy + y; if (!w.inb(X, Y)) continue; const t = w.terr[w.i(X, Y)]; if (t >= T.HILL && t !== T.VOID) hill++; if (t === T.DEEP) sea++; } let bd = 34; for (const i of w.volc) { const d = Math.hypot(i % w.W - S.cx, (i / w.W | 0) - S.cy); if (w.terr[i] === T.PEAK && d < bd) { bd = d; peak = i; } } this.geo = { v: w.version, hill, peak, sea }; }
      const g = this.geo, farms = this.count('farm'), pop = st.pop, C = S.climate;
      add('seca', 'Seca', 'natural', .035 + d * .03 + C * .04, C > .4 ? 'O clima mais quente espanta a chuva' : d > .3 ? 'Menos floresta, menos chuva' : 'Ciclo natural das chuvas');
      { const f = this.floodRisk(); if (f.p) add('enchente', 'Enchente', 'natural', f.p, f.why); }
      const ft = this.faults(); add('terremoto', 'Terremoto', 'natural', .002 + ft.land / 255 * .045, ft.land > 90 ? 'A cidade fica perto da divisa entre duas placas' : 'Longe das divisas de placas, raro');
      if (g.peak >= 0) add('vulcao', 'Erupção vulcânica', 'natural', .012, `Há um vulcão a ${Math.round(Math.hypot(g.peak % w.W - S.cx, (g.peak / w.W | 0) - S.cy))} passos da cidade`);
      add('tempestade', 'Tornado', 'natural', .022 + C * .035, C > .4 ? 'Ar quente alimenta tempestades' : 'Estação dos ventos');
      add('incendio', 'Incêndio florestal', 'natural', .025 + (S.eff.drought ? .12 : 0) + C * .04, S.eff.drought ? 'A mata está seca' : 'Raios e descuidos');
      if (pop > 22) add('epidemia', 'Epidemia', 'natural', (.012 + pop / 9000 + (70 - S.health) / 900) * (1 + this.burden() * .6), S.health < 50 ? 'Saúde fraca e muita gente junta' : 'Muita gente junta');
      add('inverno', 'Inverno rigoroso', 'natural', .035 * (1.6 - w.temp[w.i(S.cx, S.cy)] / 160), 'Ventos do norte');
      add('meteoro', 'Queda de meteoro', 'natural', .0024, 'Acaso cósmico');
      if (ft.sea && g.sea > 20) add('tsunami', 'Tsunami', 'natural', ft.sea.f / 255 * .012, `Há uma falha no fundo do mar a ${Math.round(Math.hypot(ft.sea.x - S.cx, ft.sea.y - S.cy))} passos`);
      if (era >= 1 && era <= 5) add('saque', 'Ataque de saqueadores', 'humano', (this.planet ? .028 : .05) * clamp(1.5 - st.defense / (14 + pop * .35), .15, 1.5), st.defense < 10 + pop * .25 ? 'Defesa fraca e celeiros cheios' : 'Fronteiras inquietas');
      if (farms > 5) add('praga', 'Praga nas plantações', 'consequencia', (farms / 260 + d * .05) * (S.techs.rotacao ? .6 : 1) * (S.techs.genetica ? .5 : 1), 'Muitas plantações iguais e pouca mata em volta');
      if (d > .2 && g.hill > 6) add('deslizamento', 'Deslizamento de terra', 'consequencia', (d - .2) * .16, `Encostas sem raízes (${pc(d)} da mata se foi)`);
      if (d > .28) add('deserto', 'Desertificação', 'consequencia', (d - .28) * .22, `Solo exposto (${pc(d)} da mata se foi)`);
      if (S.fish < .3 && this.count('dock')) add('peixe', 'Colapso da pesca', 'consequencia', (.3 - S.fish) * .9, 'Pescamos mais do que o mar repõe');
      if (st.poll > 9) add('smog', 'Nevoeiro tóxico', 'consequencia', (st.poll - 9) * .011, `Poluição do ar em ${Math.round(st.poll)}`);
      if (st.poll > 7) add('acida', 'Chuva ácida', 'consequencia', (st.poll - 7) * .009, `Poluição do ar em ${Math.round(st.poll)}`);
      if (C > .35) add('calor', 'Onda de calor', 'consequencia', (C - .35) * .13, `Planeta ${C.toFixed(1).replace('.', ',')} °C mais quente`);
      if (C > .8) add('mar', 'Avanço do mar', 'consequencia', (C - .8) * .05, `Planeta ${C.toFixed(1).replace('.', ',')} °C mais quente`);
      const I = S.ills, rage = (I.crime + I.inequal) / 2; if (era >= 2 && rage > 36) add('motim', 'Motim', 'consequencia', (rage - 36) * .005 + (S.stab < 40 ? .05 : 0), `Crime em ${Math.round(I.crime)} e desigualdade em ${Math.round(I.inequal)}`);
      if (era >= 4 && I.fanat > 42) add('atentado', 'Atentado', 'consequencia', (I.fanat - 42) * .004, `Fanatismo em ${Math.round(I.fanat)}`);
      const nk = this.active('nuclear'); if (nk.length) { const staff = nk.reduce((s, b) => s + b.wk / BLD.nuclear.slots, 0) / nk.length; add('nuclear', 'Acidente nuclear', 'consequencia', nk.length * .0035 * (1 + 1.5 * this.ill('corrup')) * clamp(2.1 - S.stab / 45, .3, 2) * (2 - staff), staff < .7 ? 'Usinas sem equipe completa' : S.stab < 45 ? 'Instabilidade descuida da manutenção' : 'Usinas em operação'); }
      return o.sort((a, b) => b.p - a.p);
    }
    disasters() {
      const S = this.S; if (S.month < 40 || !S.disasters || S.month - S.lastDis < 34) return;
      for (const r of this.risks()) if (!(r.id === 'enchente' && S.soak < SS.SOAK_FULL) && this.rng.chance(r.p / 12)) { if (this.strike(r.id, null, r)) return; }
    }
    // Erupção: mata o que cobre, cria terra nova onde alcança a água e aduba o entorno
    lava(x, y) {
      const { w, rng } = this; for (let j = -8; j <= 8; j++) for (let k = -8; k <= 8; k++) { if (!w.inb(x + j, y + k)) continue; const i = w.i(x + j, y + k), q = Math.hypot(j, k) + rng.next() * 2.5; if (w.terr[i] === T.SHALLOW && !w.road[i]) { if (q < 4.2 && rng.chance(.7)) w.setTerr(i, T.DIRT); continue; } if (w.isWater(i)) continue; if (q < 5) { w.tree[i] = 0; w.res[i] = 0; if (q < 2.2 && w.terr[i] !== T.PEAK && !w.bld[i]) w.setTerr(i, T.MOUNTAIN); else if (w.terr[i] < T.HILL) w.setTerr(i, T.DIRT); w.mark(i); } else if (q < 7) this.ignite(i); if (q < 9 && w.terr[i] < T.MOUNTAIN) w.fert[i] = Math.min(255, w.fert[i] + 70); }
      for (const s of this.planet ? this.planet.sims : [this]) s.reach = null;
    }
    near(r, f) { const { S, w } = this, o = []; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const X = S.cx + x, Y = S.cy + y; if (w.inb(X, Y) && x * x + y * y <= r * r) { const i = w.i(X, Y); if (f(i)) o.push(i); } } return o; }
    // O estrago segue o material: o que não é frágil ao desastre quase não sofre
    hitBuildings(id, list, dmg, killP) {
      let hit = 0, lost = 0, dead = 0, crop = 0; const cap = this.wreckCap(id), all = list.filter(b => !b.gone), what = {}, fields = all.filter(b => b.t === 'farm' || b.t === 'park').length, cropCap = Math.ceil(fields * .75); for (let i = all.length - 1; i > 0; i--) { const j = this.rng.int(0, i); [all[i], all[j]] = [all[j], all[i]]; }
      for (const b of all) {
        const soft = b.t === 'farm' || b.t === 'park', c = this.wreckChance(b, id), occ = b.t === 'house' ? this.occ?.get(b.id) || 0 : 0, name = this.matName(b);
        if ((soft ? crop < cropCap : lost < cap) && this.rng.chance(c) && this.destroy(b)) { if (soft) crop++; else { lost++; what[name] = (what[name] || 0) + 1; } dead += occ * Math.min(.6, killP * 1.4); continue; }
        if (soft) continue; const f = clamp(c * 2.2 + .04, 0, 1); if (b.p < 1) { b.p = Math.max(0, b.p - .5 * f); continue; } const v = this.rng.range(dmg * .5, dmg * 1.3) * f; if (v < 5) continue; hit++; this.damage(b, v, id); dead += occ * killP * v / 100;
      }
      return { hit, lost, crop, what, dead: this.lose(dead) };
    }
    /* Catástrofe com lugar: atinge tudo o que está ali, de qualquer povo. force(b) diz a força em cada construção, de 0 a 1.
       Em 1 nada fica de pé, seja de palha ou de aço. Abaixo disso, o material decide entre cair, rachar ou só sujar.
       Com free (lugar escolhido por quem joga), não há teto de perdas. */
    zoneHit(id, force, killP, free) {
      const o = { hit: 0, lost: 0, crop: 0, what: {}, dead: 0, others: [] }; for (const s of this.planet ? this.planet.sims : [this]) {
        const cap = free ? 1e9 : s.wreckCap(id), ward = s.boon('ward') ? .55 : 1, q = { hit: 0, lost: 0, crop: 0 }; let dead = 0; const l = s.S.blds.filter(b => !b.gone).map(b => [b, force(b)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]); if (!l.length) continue;
        for (const [b, k0] of l) {
          const sure = k0 >= 1, k = sure ? 1 : k0 * ward, c = s.wreckChance(b, id), occ = b.t === 'house' ? s.occ?.get(b.id) || 0 : 0; if (b.t === 'farm' || b.t === 'park') { if ((sure || this.rng.chance(clamp(c * k * 1.5, 0, .95))) && s.destroy(b)) q.crop++; continue; }
          if ((sure || (q.lost < cap && this.rng.chance(clamp(c * k * 1.35, 0, .95)))) && s.destroy(b)) { b.wd = MARK[id]; q.lost++; if (s === this) { const n = s.matName(b); o.what[n] = (o.what[n] || 0) + 1; } dead += occ * clamp(killP * 1.5, 0, .85); continue; }
          if (b.p < 1) { b.p = Math.max(0, b.p - k * .7); continue; } const v = sure ? 100 : 100 * k * Math.min(1, c * 2.2 + .06) * this.rng.range(.7, 1.2); /* o que o material aguenta, só suja */ if (v < 5) continue; q.hit++; s.damage(b, v, id); dead += occ * killP * v / 100;
        }
        const n = s.lose(dead); if (s === this) Object.assign(o, q, { dead: n }); else if (q.hit + q.lost + q.crop) { o.others.push(s.S.name); s.mood('happy', -6, 2.5); s.assignHomes(); s.log('bad', `${DIS_NAME[id]}: ${q.lost + q.crop} ${q.lost + q.crop === 1 ? 'construção perdida' : 'construções perdidas'}, ${q.hit} ${q.hit === 1 ? 'danificada' : 'danificadas'}${n ? ` e ${s.toll(n)}` : ''}.`, l[0][0].x, l[0][0].y); }
      } return o;
    }
    fields(x) { return this.S.blds.filter(b => b.t === 'farm' && this.rng.chance(x)); }
    breakRoads(x, y, r, p) { const w = this.w; for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) if (w.inb(x + j, y + k) && Math.hypot(j, k) <= r) { const i = w.i(x + j, y + k); if (w.road[i] && this.rng.chance(p)) { w.road[i] = 0; for (const [a, b] of D4) if (w.inb(x + j + a, y + k + b)) w.mark(w.i(x + j + a, y + k + b)); w.mark(i); } } }
    touching(b, f, r = 2) { const s = BLD[b.t].size, w = this.w; for (let y = b.y - r; y < b.y + s + r; y++) for (let x = b.x - r; x < b.x + s + r; x++) if (w.inb(x, y) && f(w.i(x, y))) return true; return false; }
    // Aplica um desastre. at = {x,y} quando o jogador escolhe o lugar.
    strike(id, at, info) {
      const { S, w, rng, st } = this, W = w.W, say = []; let x = at?.x ?? S.cx, y = at?.y ?? S.cy, name = info?.name, r = 0;
      const tell = h => { if (h.crop) say.push(`${h.crop} ${h.crop > 1 ? 'plantações perdidas' : 'plantação perdida'}`); if (h.lost) { const w0 = Object.keys(h.what).sort((a, b) => h.what[b] - h.what[a])[0]; say.push(`${h.lost} ${h.lost > 1 ? 'construções destruídas' : 'construção destruída'}${h.lost > 1 && w0 ? `, sobretudo ${w0}` : ''}`); } if (h.hit) say.push(h.lost ? `${h.hit} ${h.hit > 1 ? 'danificadas' : 'danificada'}` : `${h.hit} ${h.hit > 1 ? 'construções danificadas' : 'construção danificada'}`); if (h.dead) say.push(this.toll(h.dead)); if (h.others?.length) say.push(`atinge também ${h.others.join(' e ')}`); }, far = b => Math.hypot(b.x + BLD[b.t].size / 2 - .5 - x, b.y + BLD[b.t].size / 2 - .5 - y), aim = !!at;
      const around = (R0) => S.blds.filter(b => Math.hypot(b.x + .5 - x, b.y + .5 - y) <= R0);
      switch (id) {
        case 'seca': S.eff.drought = rng.int(8, 16); tell(this.hitBuildings(id, this.fields(1), 0, 0)); say.push('as colheitas vão render metade'); break;
        case 'enchente': { /* só o trecho de rio encharcado transborda, não a bacia toda */ if (!at) { const c = S.blds.filter(b => !b.gone && this.touching(b, i => w.isRiver(i), 2)); if (!c.length) return false; const b = rng.pick(c); x = b.x; y = b.y; } r = 6 + S.soak / 16; const A = w.reachWater(x, y, r, false); if (!A.size) return false; const l = S.blds.filter(b => Math.hypot(b.x - x, b.y - y) < r + 4 && this.touching(b, i => A.has(i), b.t === 'farm' ? 4 : 2)); if (!l.length) return false; S.soak = 24; tell(this.zoneHit(id, b => far(b) < r + 4 && this.touching(b, i => A.has(i), b.t === 'farm' ? 4 : 2) ? (this.touching(b, i => A.has(i), 1) ? .85 : .55) : 0, .12, aim)); S.stock.food *= .85; for (const b of l) if (b.t === 'farm') for (const i of [w.i(b.x, b.y), w.i(b.x + 1, b.y + 1)]) w.fert[i] = Math.min(255, w.fert[i] + 25); say.push('o lodo deixou o solo mais fértil'); break; }
        case 'terremoto': if (!at) { x += rng.int(-8, 8); y += rng.int(-8, 8); } r = 13; tell(this.zoneHit(id, b => { const d = far(b); return d > r || (!aim && rng.chance(.4)) ? 0 : clamp((1 - d / (r + 3)) * (aim ? 1.05 : .75), 0, .97); }, .2, aim)); this.breakRoads(x, y, r, aim ? .2 : .08); break;
        case 'vulcao': { let p; if (at) { p = w.i(x, y); if (w.isWater(p)) return false; if (w.bld[p]) { const s = this.ownerOf(w.bld[p]), b = s?.byId.get(w.bld[p]); if (!b) return false; if (b.t === 'center') { for (let t = 0; t < 60 && w.bld[p]; t++) { const a = t * .7, d = 2.4 + t * .08, X = Math.round(x + Math.cos(a) * d), Y = Math.round(y + Math.sin(a) * d); if (w.inb(X, Y) && !w.isWater(w.i(X, Y)) && this.ownerOf(w.bld[w.i(X, Y)])?.byId.get(w.bld[w.i(X, Y)])?.t !== 'center') { p = w.i(X, Y); const z = w.bld[p] && this.ownerOf(w.bld[p]); if (z) z.removeBuilding(z.byId.get(w.bld[p])); } } if (w.bld[p]) return false; } else s.removeBuilding(b); } w.road[p] = 0; if (!w.volc.includes(p)) { w.volc.push(p); w.setTerr(p, T.PEAK); w.tree[p] = 0; w.res[p] = 0; } } else { p = this.geo.peak; if (p < 0) return false; } x = p % W; y = p / W | 0; r = 6; this.lava(x, y); tell(this.zoneHit(id, b => { const d = far(b); return d < 4.6 ? 1 : d < 9 ? clamp(1.25 - d / 8, .1, .9) : 0; }, .4, aim)); this.mood('happy', -4, 2); say.push('as cinzas vão adubar a terra'); break; }
        case 'tempestade': { if (!at) { x = S.cx + rng.int(-9, 9); y = S.cy + rng.int(-9, 9); } const a = rng.range(0, 6.28), t0 = 0; for (let t = -12; t < 12; t += .6) { const i0 = Math.round(x + Math.cos(a) * t), j0 = Math.round(y + Math.sin(a) * t); if (w.inb(i0, j0)) { const i = w.i(i0, j0); if (w.tree[i]) { w.tree[i]--; w.mark(i); } } } tell(this.zoneHit(id, b => { const dx = b.x + .5 - x, dy = b.y + .5 - y, s = Math.abs(dx * Math.sin(a) - dy * Math.cos(a)); return Math.hypot(dx, dy) < 13 && s < 3.4 ? clamp(1.1 - s * .26, 0, aim ? .97 : .8) : 0; }, .14, aim)); r = a; break; }
        case 'incendio': { let i; if (at) i = w.i(x, y); else { const c = this.near(17, i => w.tree[i] > 1); if (!c.length) return false; i = rng.pick(c); } x = i % W; y = i / W | 0; this.ignite(i); for (const [dx, dy] of D4) if (w.inb(x + dx, y + dy)) this.ignite(w.i(x + dx, y + dy)); if (aim) { for (let j = -3; j <= 3; j++) for (let k = -3; k <= 3; k++) if (w.inb(x + k, y + j) && Math.hypot(j, k) < 3.4) this.ignite(w.i(x + k, y + j)); const h = this.zoneHit(id, b => { const d = far(b); return d < 4 ? .8 - d * .12 : 0; }, .08, true); tell(h); } if (!this.fire.size) return false; say.push('as chamas correm com o vento'); break; }
        case 'epidemia': S.eff.plague = rng.int(5, 10); say.push(this.count('hospital') ? 'os hospitais abrem todos os leitos' : 'ninguém sabe bem o que fazer'); break;
        case 'inverno': S.eff.winter = rng.int(4, 7); tell(this.hitBuildings(id, S.blds.filter(() => rng.chance(.6)), 20, .05)); say.push(S.stock.wood < 20 ? 'falta lenha para todos' : 'a lenha guardada ajuda'); break;
        case 'meteoro': { if (!at) { x = clamp(S.cx + rng.int(-22, 22), 5, W - 6); y = clamp(S.cy + rng.int(-22, 22), 5, w.H - 6); } if (w.terr[w.i(x, y)] === T.VOID) return false; r = 4; for (let j = -5; j <= 5; j++) for (let k = -5; k <= 5; k++) { if (!w.inb(x + j, y + k)) continue; const i = w.i(x + j, y + k), q = Math.hypot(j, k); if (w.isWater(i)) continue; if (q < 3.4) { w.tree[i] = 0; w.road[i] = 0; w.setTerr(i, T.DIRT); w.mark(i); if (q < 1.6 && !w.bld[i]) { w.res[i] = R.ORE; w.amt[i] = 240; } } else this.ignite(i); } tell(this.zoneHit(id, b => { const d = far(b); return d < 4.3 ? 1 : d < 9 ? clamp(1.35 - d / 8, .15, .8) : 0; }, .5, aim)); this.breakRoads(x, y, 5, .5); say.push('há metal raro na cratera'); break; }
        case 'tsunami': { /* nasce numa falha e atinge o trecho de costa virado para ela */ if (!at) { const f = this.faults().sea, c = f && S.blds.filter(b => !b.gone && this.touching(b, i => w.isSea(i), 4)).sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0]; if (!c) return false; x = c.x; y = c.y; } r = 13; const A = w.reachWater(x, y, r, true); if (!A.size) return false; const l = S.blds.filter(b => Math.hypot(b.x - x, b.y - y) < r + 3 && this.touching(b, i => A.has(i), 4)); if (!l.length) return false; tell(this.zoneHit(id, b => far(b) < r + 3 && this.touching(b, i => A.has(i), 4) ? (this.touching(b, i => A.has(i), 2) ? .97 : .7) : 0, .25, aim)); for (const i of this.near(40, i => w.tree[i] > 0 && Math.hypot(i % W - x, (i / W | 0) - y) < r && rng.chance(.5) && D4.some(([a, b]) => w.inb(i % W + a, (i / W | 0) + b) && A.has(w.i(i % W + a, (i / W | 0) + b))))) { w.tree[i] = 0; w.mark(i); } break; }
        case 'saque': { const f = (6 + st.pop * .28) * rng.range(.5, 1.5); if (st.defense >= f) { this.mood('stab', 7, 4); this.log('good', 'Saqueadores atacaram e foram rechaçados. A cidade comemora.', x, y); this.emit('fx', { id, x, y, name, win: true }); S.lastDis = S.month; return true; } const k = clamp((f - st.defense) / f, .15, .7); S.stock.food *= 1 - k * .7; for (const q of MAT) S.stock[q] *= 1 - k * .5; tell(this.hitBuildings(id, S.blds.filter(b => b.t !== 'farm' && rng.chance(k * .25)), 50, .15)); say.push('levaram parte dos estoques'); this.shift('milit', 4, 'Ataque de saqueadores'); break; }
        case 'praga': S.eff.pest = rng.int(6, 12); tell(this.hitBuildings(id, this.fields(1), 0, 0)); S.stock.food *= .7; say.push('parte dos celeiros se perdeu'); break;
        case 'deslizamento': { const l = S.blds.filter(b => this.touching(b, i => w.terr[i] >= T.HILL && !w.tree[i])); if (!l.length) return false; const b = rng.pick(l); x = b.x; y = b.y; r = 4; tell(this.zoneHit(id, b => far(b) < 4.5 ? .95 - far(b) * .12 : 0, .3, aim)); break; }
        case 'deserto': { const c = this.near(20, i => w.terr[i] >= T.MEADOW && w.terr[i] <= T.GRASS && !w.tree[i]); if (c.length < 5) return false; const s = rng.pick(c); x = s % W; y = s / W | 0; let n = 0; for (const i of c) if (Math.hypot(i % W - x, (i / W | 0) - y) < 5 + rng.next() * 2) { w.setTerr(i, w.terr[i] === T.GRASS ? T.MEADOW : T.DIRT); w.fert[i] *= .6; n++; } say.push('o solo ficou mais pobre'); break; }
        case 'peixe': S.eff.nofish = 48; say.push('as redes voltam vazias por anos'); break;
        case 'smog': S.eff.smog = 8; S.health = Math.max(5, S.health - 12); this.mood('happy', -9, 3); { const n = this.lose(st.pop * .012); if (n) say.push(this.toll(n)); } say.push('mal se vê o outro lado da rua'); break;
        case 'acida': { S.eff.acid = 5; let n = 0; for (const i of this.near(26, i => w.tree[i] > 0)) if (rng.chance(.16)) { w.tree[i]--; w.mark(i); n++; } for (const b of S.blds) if (b.t === 'farm') { w.fert[w.i(b.x, b.y)] *= .85; w.fert[w.i(b.x + 1, b.y + 1)] *= .85; } tell(this.hitBuildings(id, this.fields(1), 0, 0)); let c = 0; for (const b of S.blds) if (['monument', 'temple', 'center'].includes(b.t) && matOf(b) === 5 && b.hp > 40) { this.damage(b, 22); c++; } if (c) say.push('a pedra dos templos e monumentos se desfaz aos poucos'); say.push(`${n} árvores queimadas pela chuva`); break; }
        case 'calor': S.eff.heat = 6; tell(this.hitBuildings(id, this.fields(1), 0, 0)); S.eff.drought = Math.max(S.eff.drought || 0, 7); { const o = S.people.filter(p => p.a > 60 * 12 && rng.chance(.12)); S.people = S.people.filter(p => !o.includes(p)); S.died += this.people(o.length); if (o.length) say.push(`${this.toll(o.length)} entre os mais velhos`); } say.push('os rios baixam'); break;
        case 'mar': { const c = []; for (let i = 0; i < w.n; i++) if (w.terr[i] >= T.SAND && w.terr[i] <= T.SWAMP) { const X = i % W, Y = i / W | 0; if (D4.some(([a, b]) => w.inb(X + a, Y + b) && w.isSea(w.i(X + a, Y + b))) && (w.terr[i] === T.SAND ? rng.chance(.4) : rng.chance(.1))) c.push(i); } let n = 0; const cap = this.wreckCap('mar'); for (const i of c) { if (w.bld[i] && !this.byId.has(w.bld[i])) continue; const b = w.bld[i] && this.byId.get(w.bld[i]); if (b) { if (b.t === 'center' || n >= cap) continue; this.removeBuilding(b); S.loss++; S.lost = (S.lost || 0) + 1; n++; } w.road[i] = 0; w.setTerr(i, T.SHALLOW); } this.reach = null; if (n) say.push(`${n} ${n > 1 ? 'construções submersas' : 'construção submersa'}`); say.push('a linha da costa mudou'); break; }
        case 'nuclear': { const l = this.active('nuclear'); if (!l.length) return false; const b = rng.pick(l); x = b.x; y = b.y; r = 6; for (let j = -6; j <= 6; j++) for (let k = -6; k <= 6; k++) if (w.inb(x + j, y + k) && Math.hypot(j, k) < 6) { const i = w.i(x + j, y + k); w.poll[i] = 140; if (w.tree[i]) w.tree[i]--; w.fert[i] *= .5; w.mark(i); } this.hadPoll = true; tell(this.zoneHit(id, q => q === b ? 0 : far(q) < 2.6 ? 1 : far(q) < 7 ? .95 - far(q) * .1 : 0, .25, aim)); if (this.byId.has(b.id)) this.removeBuilding(b); this.mood('stab', -14, 6); this.shift('eco', 10, 'Acidente nuclear'); break; }
        case 'motim': tell(this.hitBuildings(id, S.blds.filter(b => ['market', 'center', 'barracks', 'workshop', 'granary', 'monument'].includes(b.t) ? rng.chance(.5) : b.t !== 'farm' && rng.chance(.06)), 55, .06)); for (const r in S.stock) S.stock[r] *= .88; this.mood('stab', -8, 3); S.ills.inequal = Math.max(0, S.ills.inequal - 6); say.push('a cidade amanhece em silêncio'); break;
        case 'ataque': { // quem vem de um lado queima primeiro os bairros daquele lado
          const k = info?.k ?? .3, F = info?.from, side = b => F ? ((b.x - S.cx) * (F.x - S.cx) + (b.y - S.cy) * (F.y - S.cy) > 0 ? 1.4 : .6) : 1; S.stock.food *= 1 - k * .6; for (const q of MAT) S.stock[q] *= 1 - k * .5; const l = S.blds.filter(b => rng.chance((b.t === 'farm' ? .3 + k * .6 : .16 + k * .5) * side(b)));
          if (l.length && !at) { x = Math.round(l.reduce((a, b) => a + b.x, 0) / l.length); y = Math.round(l.reduce((a, b) => a + b.y, 0) / l.length); } const h = this.hitBuildings(id, l, 150, .2), n = this.lose(st.pop * (.012 + k * .085) * (1 + S.era * .05)); h.dead += n; const d = h.dead; h.dead = 0; tell(h); if (d) say.push(`${this.toll(d)} entre civis`); say.push('levaram parte dos estoques'); if (info) { info.civ = d; info.razed = h.lost + h.crop; }
          const q = S.blds.filter(b => b.t !== 'farm' && b.t !== 'center' && b.p >= 1 && b.hp > 0 && !b.gone); for (let i = 0; i < Math.ceil(k * 4) && q.length; i++) { const b = rng.pick(q); this.ignite(w.i(b.x, b.y)); } this.breakRoads(x, y, 9, .08 + k * .2); S.mods = S.mods.filter(m => m.n !== 'Terra arrasada'); S.mods.push({ n: 'Terra arrasada', mods: { food: -.06 - k * .15, build: -.05, happy: -Math.round(4 + k * 8), health: -Math.round(2 + k * 7), birth: -.1 }, until: S.month + Math.round(30 + k * 60) }); break; }
        case 'bomba': { if (!at) { x += rng.int(-4, 4); y += rng.int(-4, 4); } r = 8; for (let j = -9; j <= 9; j++) for (let k = -9; k <= 9; k++) if (w.inb(x + j, y + k) && Math.hypot(j, k) < 9) { const i = w.i(x + j, y + k), q = Math.hypot(j, k); w.poll[i] = Math.max(w.poll[i], 140 - q * 8); w.tree[i] = q < 6 ? 0 : Math.max(0, w.tree[i] - 1); w.fert[i] *= .4; if (q < 3 && !w.isWater(i) && !w.bld[i] && w.terr[i] < T.MOUNTAIN) w.setTerr(i, T.DIRT); w.mark(i); } this.hadPoll = true; w.smoky = true; tell(this.zoneHit(id, b => { const d = far(b); return d < 5.5 ? 1 : d < 13 ? clamp(1.3 - d / 12, .2, .95) : 0; }, .55, true)); for (let k = 0; k < 14; k++) { const X = x + rng.int(-9, 9), Y = y + rng.int(-9, 9); if (w.inb(X, Y)) this.ignite(w.i(X, Y)); } { const n = this.lose(st.pop * .16); if (n) say.push(`mais ${this.toll(n)} nos dias seguintes`); } S.mods.push({ n: 'Depois do clarão', mods: { food: -.2, health: -14, happy: -12, birth: -.2 }, until: S.month + 120 }); this.mood('stab', -14, 6); this.shift('milit', -8, 'O clarão'); this.shift('eco', 6, 'O clarão'); break; }
        case 'invasao': tell(this.hitBuildings(id, S.blds.filter(b => b.t !== 'farm' && rng.chance(.35)), 75, .12)); break;
        case 'atentado': { const l = S.blds.filter(b => ['temple', 'school', 'market', 'center', 'monument'].includes(b.t) && b.p >= 1 && b.hp > 0); if (!l.length) return false; const b = rng.pick(l); x = b.x; y = b.y; r = 3; tell(this.zoneHit(id, b => far(b) < 3.5 ? .97 - far(b) * .16 : 0, .25, aim)); this.mood('stab', -6, 3); S.ills.intol = clamp(S.ills.intol + 4, 0, 100); break; }
        default: return false;
      }
      name ||= DIS_NAME[id]; S.lastDis = S.month; S.disCount[id] = (S.disCount[id] || 0) + 1; this.mood('happy', -6, 2.5); this.mood('stab', st.stab > 55 ? 2 : -5, 2);
      this.reach = id === 'meteoro' || id === 'vulcao' ? null : this.reach; if (info?.kind === 'consequencia' && S.vals.eco < 80) this.shift('eco', 2, name);
      const sum = say.join(', ') || 'por sorte, pouco se perdeu', text = `${name}! ${sum[0].toUpperCase()}${sum.slice(1)}.`; this.log('bad', text, x, y);
      if (SS.MYTHS[id] && S.techs.metodo == null && !S.beliefs[id] && rng.chance(.75)) S.pendMyth = { k: id, at: S.month + 2 };
      this.emit('fx', { id, x, y, r, name, text, cause: info?.cause, kind: info?.kind || 'divino' }); return true;
    }

    /* ---------- decisões ---------- */
    politics() {
      const S = this.S, rng = this.rng; if (S.pending || S.over === 'extinto' || S.people.length < 4) return;
      S.lowStab = S.stab < 33 ? S.lowStab + 1 : Math.max(0, S.lowStab - 2);
      if (S.revoltAt && S.month >= S.revoltAt) { S.revoltAt = 0; return this.ask({ type: 'gov', era: S.era, revolt: true }); }
      if (S.month >= 30 && S.gov === 'bando' && S.month >= (S.govWait || 0)) return this.ask({ type: 'gov', era: S.era });
      if (S.ship >= 1 && !S.flags.launched) return this.ask({ type: 'destiny' });
      const pr = this.proposal(); if (pr) return this.ask(pr);
      if (S.pendPath && S.month >= S.pendPath.at) { const a = S.pendPath.apoc, again = S.pendPath.again; S.pendPath = null; if (a || this.pathOffers().length) return this.ask({ type: 'path', apoc: a, again }); }
      if (S.lowStab > 30 && S.gov !== 'bando' && rng.chance(.12)) { S.lowStab = 0; this.log('bad', `O povo se levanta contra: ${GOVS[S.gov].name}.`, S.cx, S.cy); return this.ask({ type: 'gov', era: S.era, revolt: true }); }
      if (this.planet && this.planet.host === this && this.planet.next()) return;
      if (this.eventsTick()) return;
      const l = this.active('launch'); if (l.length && !S.flags.launched && S.stock.metal > 4) { const k = this.n.astro || 0; S.stock.metal -= Math.min(3, k * .3); S.ship = Math.min(1, S.ship + k * .0013 * (2 - this.lag()) * (.5 + .5 * clamp(this.energy.ratio, 0, 1)) * this.M.build ** .5); }
      const urgent = DILEMMAS.find(d => d.urgent && this.dilOk(d)); if (urgent && rng.chance(.25)) return this.ask({ type: 'dil', id: urgent.id });
      if (S.month >= S.nextDil) { const o = DILEMMAS.filter(d => !d.urgent && this.dilOk(d)); S.nextDil = S.month + rng.int(80, 150); if (o.length) return this.ask({ type: 'dil', id: rng.weighted(o, d => d.first ? 4 : 1).id }); }
    }
    dilOk(d) { const S = this.S, last = S.dil[d.id]; if (S.era < d.min || S.era > d.max || (d.form && d.form !== this.w.form)) return false; if (S.retry?.[d.id]) { if (S.month < S.retry[d.id]) return false; return !d.when || !!d.when(S, this.st); } /* falhou antes: pode voltar à mesa */ if (last != null && (!d.repeat || S.month - last < d.repeat * 12)) return false; return !d.when || !!d.when(S, this.st); }
    govFit(id) { const g = GOVS[id]; let f = this.fit(g.lean); for (const k in g.pull) f += g.pull[k] * (this.S.ills[k] - 34) / 60; return f + this.faithFit(id); }
    // O povo conhece esta forma de governo? Pelo estudo, por vizinhos ou por ser tão antiga quanto a fogueira
    knowsGov(id) { const S = this.S; return !SS.IDEA_FROM[id] || !!S.ideas[id] || S.techs[SS.IDEA_FROM[id]] != null || !!this.planet?.partners(this).some(o => o.S.gov === id); }
    /* O governo só muda por um motivo: uma ideia nova defendida por alguém influente, quando o atual já não serve tão bem.
       (As outras portas são a reforma proposta pelo jogador, a revolta e as grandes figuras.) */
    proposal() {
      const S = this.S, rng = this.rng, last = S.govHist.at(-1)?.m ?? 0; if (S.gov === 'bando' || S.month - last < 200 || S.month - (S.lastProp ?? -999) < 170 || rng.next() > .02) return null;
      const cur = this.govFit(S.gov) - this.govAge() * .16 - Math.max(0, 52 - S.stab) / 110 - this.ill('corrup') * .3, l = this.govPool().filter(g => !this.govLack(g).length && (this.govAge() || GOVS[g].cat !== GOVS[S.gov].cat) && !(SS.SACRED.has(g) && SS.SACRED.has(S.gov) && !this.govAge())).map(g => [g, this.govFit(g)]).filter(x => x[1] > cur + .2).sort((a, b) => b[1] - a[1]); if (!l.length || !rng.chance(clamp((l[0][1] - cur) * 1.3, .1, .9))) return null; S.lastProp = S.month;
      const g = rng.weighted(l.slice(0, 4), x => Math.exp(x[1] * 5))[0], nb = this.planet?.partners(this).find(o => o.S.gov === g), p = this.adult(); return { type: 'gov', era: S.era, ids: [g], by: p?.n || SS.personName(rng), src: nb ? `Viveu entre ${nb.S.name} e voltou com a certeza de que aquele governo serviria aqui.` : SS.IDEA_FROM[g] ? `Estudou ${TECHS[SS.IDEA_FROM[g]].name.toLowerCase()} e escreveu, ponto por ponto, como seria.` : 'Lembrou como os antigos se organizavam.' };
    }
    govPool() { const S = this.S; return Object.values(GOVS).filter(g => g.id !== 'bando' && g.id !== S.gov && g.min <= S.era && g.max >= S.era).map(g => g.id); }
    govLack(id) { const o = [...lacking(GOVS[id].need, this), ...this.faithLack(id)]; if (!this.knowsGov(id)) o.unshift(`conhecer a ideia (${TECHS[SS.IDEA_FROM[id]].name.toLowerCase()} ou um povo que viva assim)`); return o; }
    // As correntes com mais força na assembleia; as demais existem, mas quase sem apoio
    currents() { const ids = [], cat = {}; const all = this.govPool(); let pool = all.filter(g => !this.govLack(g).length); if (pool.length < 2) pool = all.sort((a, b) => this.govLack(a).length - this.govLack(b).length || this.govFit(b) - this.govFit(a)).slice(0, 3); while (ids.length < 5 && pool.length) { const g = this.rng.weighted(pool, k => Math.exp(this.govFit(k) * 5)); ids.push(g); cat[GOVS[g].cat] = (cat[GOVS[g].cat] || 0) + 1; pool = pool.filter(k => k !== g && (this.S.era < 1 || (cat[GOVS[k].cat] || 0) < 2)); } return ids; }
    // O jogador pode propor uma reforma fora das viradas de era
    reformWait() { return Math.max(0, Math.ceil((132 - (this.S.month - this.S.lastReform)) / 12)); }
    reform() { const S = this.S; if (S.watch || S.pending || S.over || S.gov === 'bando' || this.reformWait()) return false; S.lastReform = S.month; this.mood('stab', -7, 3); this.ask({ type: 'gov', era: S.era, reform: true }); return true; }
    ask(p) { if (p.type === 'gov') p.ids ||= this.currents(); if (p.type === 'alien') this.emit('fx', { id: 'ovni', x: this.S.cx, y: this.S.cy, good: true }); this.S.pending = p; if (this.S.auto) { const v = this.decision(); this.choose(this.pick(v.opts).i); return; } this.emit('decision'); }
    // Uma opção pede recursos em estoque e um povo que aceite a ideia
    optLack(q) {
      const c = {}; for (const r in MNAME) if (q.eff[r] < 0) c[r] = -q.eff[r]; const o = this.short(c), v = this.S.vals;
      if (this.fit(q.lean) < -.4) { const k = Object.keys(q.lean).sort((a, b) => q.lean[a] * (v[a] - 50) - q.lean[b] * (v[b] - 50))[0]; o.push(`${q.lean[k] > 0 ? 'mais' : 'menos'} ${SS.VALUES[k].name.toLowerCase()} (hoje ${Math.round(v[k])})`); } return o.join('; ') || null;
    }
    // Monta a decisão pendente para a interface, com a tendência do povo para cada opção.
    decision() {
      const S = this.S, p = S.pending; if (!p) return null; let o;
      if (p.type === 'gov') {
        const c = ERA_CHOICES[p.era], ids = p.ids ||= this.currents(), mk = g => ({ gov: g, t: GOVS[g].name, d: GOVS[g].desc, mods: GOVS[g].mods, ills: GOVS[g].ills, l: GOVS[g].lean }), opts = ids.map(mk);
        if (S.gov !== 'bando' && !p.revolt) opts.push({ keep: true, ills: GOVS[S.gov].ills, gov: S.gov, t: `Manter: ${GOVS[S.gov].name}`, d: this.govAge() ? 'Este governo já passou do seu tempo: −4 de estabilidade por era de atraso.' : 'O povo conhece, e o que se conhece assusta menos.', mods: GOVS[S.gov].mods, l: GOVS[S.gov].lean });
        if (!p.by) for (const g of this.govPool()) if (!ids.includes(g)) opts.push({ ...mk(g), more: true, lock: this.govLack(g).join('; ') || null });
        o = p.by ? { kind: 'Uma proposta', title: `${p.by} pede a palavra`, text: `${p.src} Na assembleia, defende que chegou a hora de mudar: ${GOVS[ids[0]].name}.`, opts } : { kind: p.revolt ? 'Revolta' : p.reform ? 'Reforma' : 'Decisão do povo', title: p.revolt ? 'O povo tomou as ruas' : p.reform ? 'Hora de mudar?' : c.title, text: p.revolt ? `${GOVS[S.gov].name} perdeu a confiança de todos. Algo novo precisa nascer hoje.` : p.reform ? 'Uma proposta de reforma chegou à assembleia. Todos têm uma opinião e quase ninguém tem pressa.' : c.text, opts };
      } else if (p.type === 'path') {
        const P = PATHS[S.path], opts = [{ path: S.path, keep: true, t: S.path === 'classico' ? 'Seguir o rumo histórico' : `Continuar: ${P.name}`, d: P.desc, mods: P.mods, ills: P.ills, l: P.lean }];
        const add = (q, lock) => opts.push({ path: q.id, t: q.name, sub: q.style, d: q.desc, mods: q.mods, ills: q.ills, l: q.lean, lock }), offers = p.apoc ? ['apoc'] : this.pathOffers(); for (const id of offers) add(PATHS[id], null);
        // Só no Sandbox dá para saltar para qualquer caminho
        if (S.free && !p.apoc) for (const q of Object.values(PATHS)) if (q.id !== S.path && q.id !== 'apoc' && !offers.includes(q.id) && q.from <= S.era) add(q, q.reqText || (q.mix ? `vir de ${q.mix.map(k => PATHS[k].name).join(' ou ')}` : 'mudar de rumo'));
        const fuse = S.path !== 'classico' && !p.apoc;
        o = { kind: 'Encruzilhada', title: p.apoc ? 'Das cinzas, o quê?' : fuse ? 'Dois caminhos se tocam' : 'Que futuro é este?', text: p.apoc ? 'Metade da cidade se foi. Os que ficaram olham para as ruínas e decidem o que reconstruir.' : fuse ? 'O nosso jeito de viver encontrou outro que combina com ele. Dá para seguir como sempre ou deixar que os dois virem um.' : 'A história não tem um caminho só. Inventores, sonhadores e oportunistas mostram outros mundos possíveis.', opts };
      } else if (p.type === 'dip') o = this.planet.decision(p);
      else if (p.type === 'fig' || p.type === 'alien' || p.type === 'falta') o = this.eventDecision(p); else if (p.type === 'mil') o = this.armyDecision(p); else if (p.type === 'eco') o = this.econDecision(p); else if (SS.ASK[p.type]) o = SS.ASK[p.type].decide(this, p);
      else { const d = p.type === 'destiny' ? DESTINY : DILEMMAS.find(d => d.id === p.id); o = { kind: p.type === 'destiny' ? 'Destino' : 'Dilema', title: d.title, text: d.text, opts: d.opts.map(q => ({ t: q.t, d: q.d, eff: q.eff, l: q.lean, end: q.end, lock: this.optLack(q) })) }; if (o.opts.every(q => q.lock)) o.opts.reduce((a, b) => this.fit(b.l) > this.fit(a.l) ? b : a).lock = null; }
      if (S.free) for (const q of o.opts) if (q.lock) { q.note = q.lock; q.lock = null; }
      if (o.opts.every(q => q.lock)) o.opts.reduce((a, b) => this.fit(b.l) > this.fit(a.l) ? b : a).lock = null; // sempre há uma saída
      let s = 0; for (const q of o.opts) { q.lean = q.more || q.lock || q.note ? 0 : Math.exp((q.gov ? this.govFit(q.gov) : this.fit(q.l)) * 2.8) * (q.path && q.keep && !p.apoc ? 2.2 - this.S.vals.curio / 70 : 1) * (q.keep && q.gov ? (.45 + S.stab / 130) / (1 + this.govAge()) : 1); s += q.lean; } o.opts.forEach((q, i) => { q.lean /= s; q.i = i; });
      return o;
    }
    choose(i) {
      const S = this.S, p = S.pending, v = this.decision(), o = v?.opts[i]; if (!o || o.lock) return; S.pending = null;
      if (['fig', 'alien', 'dip', 'falta', 'mil', 'eco'].includes(p.type) || SS.ASK[p.type]) { if (p.type === 'dip') this.planet.choose(p, o); else if (p.type === 'mil') this.armyChoose(p, o); else if (p.type === 'eco') this.econChoose(p, o); else if (SS.ASK[p.type]) SS.ASK[p.type].choose(this, p, o); else this.eventChoose(p, o); this.computeMods(); this.stats(); this.emit('chosen', { o }); return; }
      if (p.type === 'path') {
        if (o.keep) { if (S.path === 'classico') S.pathNo = S.era; else { S.fuseNo = S.era; (S.noFuse ||= []).push(...v.opts.filter(q => PATHS[q.path]?.mix).map(q => q.path)); } } // recusou: não insiste
        if (!o.keep) { const q = PATHS[o.path]; S.path = o.path; (S.pathHist ||= []).push({ m: S.month, p: o.path }); if (q.flag) S.flags[q.flag] = 1; for (const k in o.l) this.shift(k, o.l[k] * 5, q.name); this.mood('happy', 6, 3); this.log('era', o.path === 'classico' ? 'O povo volta ao rumo histórico.' : `${q.name}: começa a ${this.eraName()}.`, S.cx, S.cy); this.w.allDirty = true; this.emit('path', { path: o.path }); }
        this.computeMods(); this.stats(); this.emit('chosen', { o }); return;
      }
      if (p.type === 'gov') {
        const fit = this.govFit(o.gov); if (o.more) this.mood('stab', -9, 4);
        if (o.keep) { this.mood('stab', 5, 4); this.log('gov', `O povo decide manter: ${GOVS[S.gov].name}.`, S.cx, S.cy); }
        else {
          S.gov = o.gov; S.govHist.push({ m: S.month, g: o.gov }); for (const k in o.l) this.shift(k, o.l[k] * 5, GOVS[o.gov].name);
          this.mood('happy', fit > 0 ? 6 + fit * 8 : fit * 12, 4); this.mood('stab', p.revolt ? 22 : fit > 0 ? 6 : fit * 12, 5); if (p.revolt) { for (const r in S.stock) S.stock[r] *= .8; }
          this.log('gov', `Novo governo: ${GOVS[o.gov].name}.`, S.cx, S.cy);
        }
      } else {
        if (p.type === 'dil') { S.dil[p.id] = S.month; if (S.retry) delete S.retry[p.id]; } this.applyEff(o.eff, v.title); this.log('gov', `${v.title}: ${o.t.toLowerCase().replace(/!$/, '')}.`);
        if (o.end) { S.flags.launched = o.end; S.flags.launchMonth = S.month; this.log('era', 'A nave parte. Da fogueira às estrelas.', S.cx, S.cy); const l = this.active('launch')[0]; this.emit('launch', { end: o.end, b: l }); }
      }
      this.computeMods(); this.stats(); this.emit('chosen', { o });
    }
    applyEff(e, why = 'Decisão') {
      const { S, w, rng } = this;
      for (const k in e) {
        const v = e[k];
        if (k === 'happy' || k === 'stab') this.mood(k, v); else if (k === 'know') S.know += v * (1 + S.era * .15); else if (k === 'knowPct') S.know += (S.research ? this.techCost(S.research) : 100) * v;
        else if (k === 'foodPct') S.stock.food *= 1 + v; else if (k in S.stock) S.stock[k] = Math.max(0, S.stock[k] + v * (v > 0 ? 1 + S.era * .12 : 1));
        else if (k === 'pop') { if (v > 0) for (let i = 0; i < v; i++) this.addPerson(rng.range(4, 38)); else this.lose(Math.min(-v, S.people.length * .2), false); }
        else if (k === 'vals') for (const a in v) this.shift(a, v[a], why);
        else if (k === 'mods') { S.mods = S.mods.filter(m => m.n !== e.mod); S.mods.push({ n: e.mod, mods: v, until: e.years ? S.month + e.years * 12 : 0 }); }
        else if (k === 'ills') for (const a in v) { S.ills[a] = clamp(S.ills[a] + v[a], 0, 100); S.tend[a] = clamp(S.tend[a] + v[a] * .35, 0, 100); }
        else if (k === 'alien') S.alien = 1; else if (k === 'flag') S.flags[v] = 1; else if (k === 'climate') S.climate += v; else if (k === 'polldrop') { for (let i = 0; i < w.n; i++) w.poll[i] *= 1 - v; w.allDirty = true; }
        else if (k === 'trees') { if (v < 0) { for (const i of this.near(24, i => w.tree[i] > 0)) if (rng.chance(-v * 2.5)) { w.tree[i]--; w.mark(i); } } else for (let i = 0; i < S.trees0 * v; i++) this.plantOne(); }
      }
      this.treeNow = this.localTrees(); this.assignHomes();
    }

    /* ---------- poderes do jogador ---------- */
    power(id, x, y) {
      const { S, w, rng } = this; if (!S.free) return false; // poderes só no Sandbox
      if (w.terr[w.i(x, y)] === T.VOID) return false;
      const brush = (r, f) => { for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) if (w.inb(x + j, y + k) && j * j + k * k <= r * r + 1) f(w.i(x + j, y + k)); };
      switch (id) {
        case 'chuva': delete S.eff.drought; delete S.eff.heat; brush(7, i => { this.fire.delete(i); if (!w.isWater(i)) w.fert[i] = Math.min(255, w.fert[i] + 12); w.poll[i] *= .6; w.mark(i); }); this.emit('fx', { id, x, y, good: true }); this.log('good', 'Uma chuva mansa cai sobre a região.', x, y); return true;
        case 'fartura': S.stock.food = Math.min(this.cap().food, S.stock.food + 80 + S.people.length); this.mood('happy', 4, 2); this.emit('fx', { id, x, y, good: true }); this.log('good', 'A despensa amanheceu cheia. Ninguém sabe explicar.'); return true;
        case 'floresta': brush(3, i => { if (w.terr[i] >= T.SAND && w.terr[i] <= T.HILL && !w.bld[i] && !w.road[i] && !w.res[i]) { w.tree[i] = Math.min(3, w.tree[i] + 1 + rng.int(0, 1)); if (w.terr[i] === T.DIRT) w.setTerr(i, T.GRASS); } }); this.treeNow = this.localTrees(); this.emit('fx', { id, x, y, good: true }); return true;
        case 'inspirar': S.know += S.research ? this.techCost(S.research) * .35 : 60; this.emit('fx', { id, x, y, good: true }); this.log('good', 'Alguém acordou com uma ideia brilhante.'); return true;
        case 'visitantes': { for (let i = 0; i < 5; i++) this.addPerson(rng.range(6, 32)); this.assignHomes(); this.emit('fx', { id, x, y, good: true }); this.log('good', 'Cinco viajantes chegaram seguindo uma estrela.'); return true; }
        default: { // quem mora ali é quem sofre, mesmo que seja um vizinho
          const o = this.planet?.byTag(w.own[w.i(x, y)]), s = o && o.S.over !== 'extinto' && LOCAL.has(id) ? o : this, n = s.S.log.length, ok = s.strike(id, { x, y }, { name: DIS_NAME[id], kind: 'divino', cause: 'A sua vontade' }); if (ok && s !== this) { const e = s.S.log.slice(n).reverse().find(e => e.k === 'bad'); this.log('bad', `${s.S.name}: ${e ? e.t : DIS_NAME[id]}`, x, y, 1); } return ok; }
      }
    }

    serialize() { this.S.rng = this.rng.s; return JSON.stringify({ v: SAVE_VERSION, S: this.S, w: this.w.serialize(), fire: [...this.fire], planet: this.planet?.pack(), at: Date.now() }); }
    static load(str) {
      const o = JSON.parse(str); if (!o || !(o.v >= 1 && o.v <= SAVE_VERSION) || !o.S || !o.w) throw new Error('Este arquivo não é um mundo do Tiny Globe.'); if (o.v < 2) migrate(o.S);
      const s = new Sim(World.deserialize(o.w), { load: o.S }); s.fire = new Map(o.fire || []); s.hadPoll = true; if (o.planet && SS.Planet) new SS.Planet(s, o.planet); return s;
    }
  }
  // Mundos salvos antes do calendário histórico: reconstrói as datas a partir das eras vividas.
  function migrate(S) {
    const n = Math.floor(S.month / 12); S.v = 2; S.path = 'classico'; S.tend = { ...SS.TEND0 }; S.ills = {}; for (const k in ILLS) S.ills[k] = 22; S.q = 0; S.alien = 0; S.loss = 0; S.lastReform = -999; S.cals = [];
    for (let y = 0; y <= n; y++) { let e = 0; while (e + 1 < S.eraStart.length && S.eraStart[e + 1] <= y * 12) e++; const a = S.eraStart[e] / 12, b = e + 1 < S.eraStart.length ? S.eraStart[e + 1] / 12 : a + Math.max(ERA_CYCLES[e], y - a), end = HIST[e + 1] ?? HIST[e] + ERA_CYCLES[e]; S.cals.push(Math.round(HIST[e] + (end - HIST[e]) * clamp((y - a) / Math.max(1, b - a), 0, 1))); }
    S.cal = S.cals[n]; S.cal0 = HIST[S.era]; S.scale = S.era >= 9 ? 1 : (HIST[S.era + 1] - HIST[S.era]) / ERA_CYCLES[S.era]; for (const h of S.hist) while (h.length < 14) h.push(22); if (S.pending?.type === 'gov') S.pending.era = S.era;
  }
  const DIS_NAME = { seca: 'Seca', enchente: 'Enchente', terremoto: 'Terremoto', vulcao: 'Erupção vulcânica', tempestade: 'Tornado', incendio: 'Incêndio florestal', epidemia: 'Epidemia', inverno: 'Inverno rigoroso', meteoro: 'Queda de meteoro', tsunami: 'Tsunami', saque: 'Ataque de saqueadores', praga: 'Praga nas plantações', deslizamento: 'Deslizamento de terra', deserto: 'Desertificação', peixe: 'Colapso da pesca', smog: 'Nevoeiro tóxico', acida: 'Chuva ácida', calor: 'Onda de calor', mar: 'Avanço do mar', nuclear: 'Acidente nuclear', motim: 'Motim', atentado: 'Atentado', ataque: 'Ataque inimigo', bomba: 'Bomba atômica', invasao: 'Guerra com os visitantes' };
  Object.assign(SS, { RES, MNAME, Sim, SEASONS, DIS_NAME });
})();
