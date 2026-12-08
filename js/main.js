/* Fluxo do jogo: título, criação do mundo, partida, entrada do jogador e salvamento. */
var SS = globalThis.SS || (globalThis.SS = {});
(() => {
  const { clamp, World, Sim, Renderer, Sound, Sprites, UI, VALUES, PRESETS, PEOPLES, T, R, esc, TS } = SS, { $, ic } = UI;
  const view = $('#view'), rd = new Renderer(view), snd = new Sound(), KEY = 'simusociety.save';
  const G = { mode: 'title', speed: 1, prev: 1, sim: null, world: null, acc: 0, panel: null, aim: null, hover: null, setup: null, dirty: false };
  if (document.fonts) document.fonts.load('16px Jersey');

  /* ---------- avisos ---------- */
  function toast(k, title, sub = '', ms = 5200) { const d = document.createElement('div'); d.className = 'toast ' + k; d.innerHTML = `${title ? `<b>${title}</b>` : ''}${sub}`; $('#toasts').append(d); while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove(); setTimeout(() => d.remove(), ms); }
  function chron(e) { const quick = G.speed >= 8, c = $('#chron'), d = document.createElement('div'); d.className = e.k; d.innerHTML = `<small>${SS.fmtYear(eye().dateOf(e.m))}</small>${esc(e.t)}`; c.append(d); while (c.children.length > (quick ? 3 : 5)) c.firstChild.remove(); setTimeout(() => d.remove(), quick ? 4500 : 14000); }
  let lastFocus = null;
  const eye = () => G.eye && (G.eye === G.sim || G.sim?.planet?.sims.includes(G.eye)) ? G.eye : G.sim; // o povo que está na tela
  function modal(html) { lastFocus = document.activeElement; const m = $('#modal'); m.innerHTML = html; m.hidden = false; m.scrollTop = 0; m.querySelector('.dlg').tabIndex = -1; m.querySelector('.dlg').focus({ preventScroll: true }); }
  function closeModal() { $('#modal').hidden = true; $('#modal').innerHTML = ''; if (lastFocus?.isConnected) lastFocus.focus({ preventScroll: true }); }
  let confirmYes = null;
  function confirmBox(title, text, yes, f) { confirmYes = f; modal(`<div class="win dlg nar" role="dialog" aria-modal="true"><header><h1>${title}</h1></header><div class="in"><p>${text}</p><div class="row"><button class="btn pri" data-act="yes">${yes}</button><button class="btn" data-act="no">Cancelar</button></div></div></div>`); }

  /* ---------- salvar ---------- */
  const store = { get() { try { return localStorage.getItem(KEY); } catch { return null; } }, set(v) { try { localStorage.setItem(KEY, v); return true; } catch { return false; } } };
  function save(loud) { if (G.mode !== 'play' || !G.sim) return; const ok = store.set(G.sim.serialize()); if (loud || !ok) toast(ok ? 'good' : 'bad', '', ok ? 'Mundo salvo neste navegador.' : 'Não consegui salvar neste navegador. Use “Baixar este mundo” no menu.'); }
  function download(name, text) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  const slug = s => s.normalize('NFD').replace(/[^\w]+/g, '-').toLowerCase();
  let fileMode = 'save';
  $('#file').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { const t = await f.text(); if (fileMode === 'map') { const o = JSON.parse(t); if (!o.map) throw new Error('Este arquivo não é um mapa do Simu Society.'); G.setup.opts = { ...SS.WORLD_DEFAULTS, ...o.opts }; setWorld(World.deserialize(o.map)); G.setup.edited = true; drawSetup(); } else play(Sim.load(t)); }
    catch (err) { toast('bad', 'Não deu para abrir', esc(err instanceof SyntaxError ? 'O arquivo não é um JSON válido.' : err.message)); }
  };

  /* ---------- título ---------- */
  function title() {
    G.mode = 'title'; rd.orbit = false; shiftView(false); G.setup = null; G.aim = null; closeModal(); for (const i of ['#hud', '#setup', '#aim']) $(i).hidden = true; $('#toasts').innerHTML = '';
    const seed = 'demo' + Math.floor(Math.random() * 1e6), w = World.generate({ ...SS.WORLD_DEFAULTS, seed, size: 'pequeno', water: 35 }), sim = new Sim(w, { seed, site: w.bestSite(), auto: true, disasters: 0, vals: PRESETS[0].vals });
    for (let i = 0; i < 48 * (25 + Math.random() * 110); i++) sim.tick(); G.sim = sim; G.world = w; rd.setWorld(w, sim); rd.hour = 8; rd.cam.z = Math.max(2, Math.round(view.width / 560)); rd.cam.x = sim.S.cx * TS + 16; rd.cam.y = sim.S.cy * TS + 16; G.speed = 1;
    $('#title').innerHTML = `<h1 class="logo">Simu<br>Society</h1><p class="tag">Crie um mundo, escolha um povo e observe a história acontecer, da primeira fogueira até as estrelas.</p><div class="menu">${store.get() ? '<button class="btn pri" data-act="continue">Continuar</button>' : ''}<button class="btn ${store.get() ? '' : 'pri'}" data-act="new">Novo mundo</button><button class="btn" data-act="import">Abrir arquivo</button></div>`;
    $('#title').hidden = false;
  }

  /* ---------- criação ---------- */
  const BR = [['Mar', 'terr', T.DEEP, '#3070b0'], ['Água rasa', 'terr', T.SHALLOW, '#4ea6d4'], ['Areia', 'terr', T.SAND, '#ecd298'], ['Campo seco', 'terr', T.MEADOW, '#ccc064'], ['Campina', 'terr', T.GRASS, '#70b656'], ['Pântano', 'terr', T.SWAMP, '#5c8c60'], ['Tundra', 'terr', T.TUNDRA, '#dce8dc'], ['Colina', 'terr', T.HILL, '#9cac60'], ['Montanha', 'terr', T.MOUNTAIN, '#948898'], ['Pico', 'terr', T.PEAK, '#ffffff'], ['Floresta', 'tree', 3, '#2f7a40'], ['Limpar', 'clear', 0, '#fff3d8'], ['Frutas', 'res', R.BERRY, '#d83c5c'], ['Rochas', 'res', R.STONE, '#a09ca8'], ['Metal', 'res', R.ORE, '#f0a048'], ['Carvão', 'res', R.COAL, '#3c3848']];
  const SEEDS = ['ipê', 'jabuti', 'maré', 'vento', 'cacau', 'sabiá', 'orvalho', 'pedra', 'lua', 'caju', 'trovão', 'brisa', 'igarapé', 'tucano'], rs = a => a[Math.floor(Math.random() * a.length)], newSeed = () => `${rs(SEEDS)}-${rs(SEEDS)}-${Math.floor(Math.random() * 90 + 10)}`;
  function setWorld(w) { G.world = w; G.sim = null; rd.setWorld(w, null); if (G.setup) G.setup.site = null; }
  function chooseMode() {
    modal(`<div class="win dlg" role="dialog" aria-modal="true" aria-labelledby="dt"><header><h1 id="dt">Como você quer jogar?</h1></header><div class="in"><div class="opts n3"><button class="opt" data-mode="historia"><span class="row">${ic('book')}<h3>História</h3></span><p>Você cria o mundo e o povo, e participa só das grandes decisões. Cada caminho pede que a sociedade tenha vivido certas coisas. Nenhuma partida se repete.</p></button><button class="opt" data-mode="sandbox"><span class="row">${ic('hand')}<h3>Sandbox</h3></span><p>Brinque de deus: pinte o mapa, use poderes e desastres, mude os números do povo e imponha qualquer caminho.</p></button><button class="opt" data-mode="observar"><span class="row">${ic('eye')}<h3>Observar</h3></span><p>Crie o mundo e só assista. Todos os povos decidem sozinhos, e você acompanha quem quiser ou deixa a câmera seguir a história.</p></button></div><button class="btn" data-act="no">Voltar</button></div></div>`);
  }
  function setup(free = G.setup?.free ?? false, watch = false) {
    G.mode = 'setup'; rd.orbit = false; G.sim = null; closeModal(); $('#title').hidden = true; $('#hud').hidden = true; $('#toasts').innerHTML = '';
    G.setup = { free, watch, povos: null, step: 0, opts: { ...SS.WORLD_DEFAULTS, seed: newSeed() }, name: rs(PEOPLES), vals: { ...PRESETS[0].vals }, tend: { ...PRESETS[0].tend }, preset: 0, pop: 12, auto: false, brush: null, size: 2, undo: [], site: null, edited: false };
    setWorld(World.generate(G.setup.opts)); rd.hour = 10; fit(); $('#setup').hidden = false; drawSetup();
  }
  function fit() { rd.fitMap(); shiftView(true); }
  // Na criação, o centro da vista foge do painel
  function shiftView(on) { const wide = view.clientWidth > 820; rd.shiftX = on && wide ? -205 * rd.dpr : 0; rd.shiftY = on && !wide ? -view.clientHeight * .27 * rd.dpr : 0; }
  const snap = () => { const w = G.world; return { W: w.W, form: w.form, l: ['terr', 'tree', 'fert', 'res', 'amt', 'temp', 'fresh'].map(k => w[k].slice()), opts: { ...G.setup.opts } }; };
  function pushUndo() { const u = G.setup.undo; u.push(snap()); if (u.length > 15) u.shift(); }
  function undo() { const s = G.setup.undo.pop(); if (!s) return; const w = new World(s.W, s.W, s.form); ['terr', 'tree', 'fert', 'res', 'amt', 'temp', 'fresh'].forEach((k, i) => w[k].set(s.l[i])); const same = G.world.W === s.W && G.world.form === s.form; G.setup.opts = s.opts; setWorld(w); if (!same) fit(); drawSetup(); }
  let genT; function regen() { clearTimeout(genT); genT = setTimeout(() => { if (G.mode !== 'setup') return; const s = G.setup, W0 = G.world.W, F0 = G.world.form; if (s.edited) { pushUndo(); s.edited = false; toast('', '', 'Mapa refeito. “Desfazer” traz suas edições de volta.'); } setWorld(World.generate(s.opts)); if (G.world.W !== W0 || G.world.form !== F0) fit(); const u = $('[data-act=undo]'); if (u) u.disabled = !s.undo.length; const q = $('[data-sl=povos]'); if (q) { const m = SS.Planet.count(G.world), v = Math.min(s.povos ?? m, m); q.max = m; q.value = v; q.style.setProperty('--v', (m > 1 ? (v - 1) / (m - 1) * 100 : 100) + '%'); $('[data-out=povos]').textContent = v; $('[data-max]').textContent = `Máximo deste mapa: ${m}`; } }, 130); }
  function drawSetup() {
    const s = G.setup, o = s.opts, seg = (k, list) => `<div class="seg">${list.map(([v, t]) => `<button class="btn sm" data-seg="${k}" data-v="${v}" aria-pressed="${o[k] === v}">${t}</button>`).join('')}</div>`, sl = (k, n, a, b) => UI.slider('w.' + k, n, o[k], a, b); let h;
    const sc = $('#setup .body')?.scrollTop || 0, same = $('#setup').dataset.step === String(s.step), open = $('#setup details')?.open;
    if (s.step === 0) h = `<div class="col"><label>Semente<div class="row"><input type="text" id="seed" value="${esc(o.seed)}" maxlength="40" spellcheck="false"><button class="btn" data-act="dice">Sortear</button></div></label><div>Formato do mundo${seg('form', [['regional', 'Mapa aberto'], ['esfera', 'Planeta esférico'], ['plana', 'Terra plana']])}</div><p class="hint">${{ regional: 'Uma região com bordas, fria ao norte e quente ao sul.', esfera: 'Andar sempre para leste traz você de volta. Polos gelados, equador quente e estações trocadas em cada hemisfério.', plana: 'Um disco com o polo no centro e uma muralha de gelo na borda. Depois dela, o mar cai no vazio.' }[o.form || 'regional']}</p>${(o.form || 'regional') !== 'regional' ? `<button class="btn sm" data-act="space">${rd.orbit ? 'Voltar ao mapa' : 'Ver do espaço'}</button>` : ''}${seg('shape', [['continente', 'Um continente'], ['continentes', 'Vários continentes'], ['arquipelago', 'Arquipélago'], ['pangeia', 'Pangeia'], ['lagos', 'Lagos'], ['costa', 'Costa']])}${seg('size', [['pequeno', 'Pequeno'], ['medio', 'Médio'], ['grande', 'Grande'], ['gigante', 'Gigante']])}${(m => `<label class="sl"><span class="row sp"><span>Povos neste mundo</span><b class="num" data-out="povos">${Math.min(s.povos ?? m, m)}</b></span><input type="range" min="1" max="${m}" value="${Math.min(s.povos ?? m, m)}" data-sl="povos" style="--v:${m > 1 ? (Math.min(s.povos ?? m, m) - 1) / (m - 1) * 100 : 100}%"><span class="row sp"><small>Só o seu</small><small data-max>Máximo deste mapa: ${m}</small></span></label>`)(SS.Planet.count(G.world))}${sl('water', 'Água', 'Continente seco', 'Quase só mar')}${sl('res', 'Recursos', 'Escassos', 'Abundantes')}${sl('trees', 'Florestas', 'Raras', 'Densas')}${sl('mount', 'Relevo', 'Plano', 'Montanhoso')}${sl('temp', 'Temperatura', 'Gelado', 'Tropical')}${sl('rain', 'Chuva', 'Árido', 'Úmido')}${sl('disasters', 'Desastres', 'Nenhum', 'Caos')}<details ${s.free ? '' : 'hidden'} ${open || s.brush != null ? 'open' : ''}><summary>Desenhar o mapa à mão</summary><div class="col"><div class="brushes">${BR.map((b, i) => `<button class="btn" data-br="${i}" aria-pressed="${s.brush === i}"><span class="sw" style="background:${b[3]}"></span>${b[0]}</button>`).join('')}</div><div class="row wrap"><span>Pincel</span>${[0, 1, 2, 4, 7].map((v, i) => `<button class="btn sm" data-bs="${v}" aria-pressed="${s.size === v}" aria-label="Tamanho ${i + 1}">${i + 1}</button>`).join('')}<button class="btn sm" data-act="undo" ${s.undo.length ? '' : 'disabled'}>Desfazer</button></div><p class="hint">Escolha um pincel e pinte no mapa. Clique no pincel de novo para voltar a mover.</p><div class="row"><button class="btn sm grow" data-act="mapsave">Baixar mapa</button><button class="btn sm grow" data-act="mapopen">Abrir mapa</button></div></div></details></div>`;
    else if (s.step === 1) h = `<div class="col"><label>Nome do povo<input type="text" id="pname" value="${esc(s.name)}" maxlength="28"></label><div class="seg">${PRESETS.map((p, i) => `<button class="btn sm" data-preset="${i}" aria-pressed="${s.preset === i}">${p.name}</button>`).join('')}</div><label class="sl"><span class="row sp"><span>Pessoas no começo</span><b class="num" data-out="pop">${s.pop}</b></span><input type="range" min="6" max="30" value="${s.pop}" data-sl="pop" style="--v:${(s.pop - 6) / 24 * 100}%"></label>${Object.entries(VALUES).map(([k, v]) => UI.slider('v.' + k, v.name, s.vals[k], v.lo, v.hi, `title="${v.desc}"`)).join('')}<details ${open ? 'open' : ''}><summary>Sombras do povo</summary><div class="col"><p class="mut">A tendência inicial para cada mazela. Nenhuma sociedade é feita só de virtudes.</p>${Object.entries(SS.ILLS).map(([k, i]) => UI.slider('t.' + k, i.name, s.tend[k], 'Rara', 'Enraizada', `title="${i.desc}"`)).join('')}</div></details><label class="chk"><input type="checkbox" data-act="sauto" ${s.auto ? 'checked' : ''}> Deixar o povo decidir tudo sozinho</label></div>`;
    else { const v = s.site && G.world.survey(s.site.x, s.site.y), q = (n, i, x) => `<div class="row">${ic(i)}<span style="width:84px">${n}</span>${UI.bar(x * 100)}</div>`; h = `<div class="col"><p>Clique no mapa para escolher onde acender a primeira fogueira.</p><p class="mut">${(n => n < 2 ? 'Seu povo estará sozinho neste mundo.' : `Este mundo terá até ${n} povos. ${n > 2 ? `Outros ${n - 1} vão` : 'Outro vai'} nascer em algum lugar dele.`)(Math.min(s.povos ?? 99, SS.Planet.count(G.world)))}</p>${v ? `<div class="col box">${q('Comida', 'food', v.food)}${q('Água', 'drop', v.water)}${q('Madeira', 'wood', v.wood)}${q('Pedra', 'stone', v.stone)}${q('Metal', 'metal', v.metal)}${q('Espaço', 'home', v.space)}</div>${v.ok ? `<p class="hint">${v.food < .3 ? 'Pouca comida por perto. Os primeiros anos serão duros.' : v.stone < .1 || v.metal < .06 ? 'Faltam minérios. A sociedade vai depender do comércio mais tarde.' : v.wood < .12 ? 'Quase não há madeira. Crescer será lento.' : v.space < .5 ? 'Pouco espaço para crescer.' : 'Um bom lugar para começar.'}</p>` : '<p class="hint">Aqui não há terra firme suficiente.</p>'}` : '<p class="hint">O círculo mostra o que o povo alcança nos primeiros anos.</p>'}<button class="btn" data-act="best">Escolher por mim</button></div>`; }
    const can = s.site && G.world.survey(s.site.x, s.site.y).ok;
    $('#setup').innerHTML = `<div class="steps" role="tablist">${(s.watch ? ['O mundo a observar'] : ['1. Mundo', '2. Povo', '3. Lugar']).map((t, i) => `<button role="tab" data-step="${i}" aria-selected="${s.step === i}">${t}</button>`).join('')}</div><div class="body">${h}</div><div class="foot"><button class="btn" data-act="back">${s.step ? 'Voltar' : 'Sair'}</button><button class="btn pri" data-act="next" ${s.step === 2 && !can ? 'disabled' : ''}>${s.watch ? 'Observar' : s.step === 2 ? 'Começar' : 'Avançar'}</button></div>`;
    $('#setup').dataset.step = s.step; if (same) $('#setup .body').scrollTop = sc; view.classList.toggle('paint', s.step === 2 || (s.step === 0 && s.brush != null));
  }
  function paint(x, y) {
    const s = G.setup, w = G.world, [, kind, v] = BR[s.brush], r = s.size; s.edited = true;
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      if (i * i + j * j > r * r + 1 || !w.inb(x + i, y + j)) continue; const q = w.i(x + i, y + j); if (w.terr[q] === T.VOID) continue; const land = w.terr[q] > T.SHALLOW && w.terr[q] < T.MOUNTAIN;
      if (kind === 'terr') { w.setTerr(q, v); if (v === T.TUNDRA) w.temp[q] = Math.min(w.temp[q], 40); } else if (kind === 'tree') { if (land && !w.res[q] && Math.random() < .85) w.tree[q] = 2 + (Math.random() * 2 | 0); } else if (kind === 'clear') { w.tree[q] = 0; w.res[q] = 0; } else if (w.terr[q] > T.SHALLOW && w.terr[q] < T.PEAK && (r === 0 || Math.random() < .25)) { w.res[q] = v; w.amt[q] = 170; w.tree[q] = 0; }
    }
  }
  function startGame() { const s = G.setup, w = G.world; clearTimeout(genT); if (s.watch) { const p = rs(PRESETS); s.site = w.bestSite(new SS.Rng(Math.random() * 1e9)); if (!s.site) return toast('bad', '', 'Não há terra firme suficiente neste mapa.'); s.vals = { ...p.vals }; s.tend = { ...p.tend }; } if (s.edited) w.sortWater(true); if (s.edited || !w.herds) w.spawnHerds(s.opts.seed); rd.sel = null; G.last = { map: w.serialize(), s }; // A semente define o mapa. A história tem um sorteio próprio, e no modo História o povo nasce com pequenas diferenças.
    const vary = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, s.free ? v : clamp(Math.round(v + (Math.random() - .5) * 10), 0, 100)]));
    const sim = new Sim(w, { name: s.name.trim() || 'Povo sem nome', free: s.free, watch: s.watch, seed: s.opts.seed + s.name + Math.random(), site: s.site, vals: vary(s.vals), tend: vary(s.tend), pop: s.pop, auto: s.auto, disasters: s.opts.disasters, worldOpts: { ...s.opts } }); SS.Planet.populate(sim, s.povos ?? undefined); play(sim); save(); }

  function toggleOrbit() { if (rd.orbit) { rd.leaveOrbit(); if (G.mode === 'setup') fit(); } else if (!rd.enterOrbit()) toast('', '', 'Este mundo é um mapa aberto. Crie um planeta esférico ou uma Terra plana para ver do espaço.'); else if (rd.sel) rd.sel.follow = false; if (G.mode === 'setup') drawSetup(); }

  /* ---------- partida ---------- */
  function play(sim) {
    G.mode = 'play'; G.sim = G.eye = sim; G.tour = !!sim.S.watch; G.tourT = 0; G.world = sim.w; G.setup = null; G.speed = 1; G.acc = 0; G.panel = null; G.aim = null; closeModal(); $('#title').hidden = $('#setup').hidden = true; $('#hud').hidden = false; $('#panel').hidden = $('#inspect').hidden = $('#aim').hidden = true; $('#chron').innerHTML = ''; view.classList.remove('paint', 'aim');
    rd.orbit = false; shiftView(false); rd.setWorld(sim.w, sim); rd.hour = 8; rd.cam.z = view.clientWidth > 820 ? Math.max(2, Math.round(view.width / 640)) : 2 * Math.ceil(rd.dpr / 1.5); rd.cam.x = sim.S.cx * TS + 16; rd.cam.y = sim.S.cy * TS + 16;
    if (sim.S.watch) for (const s of sim.planet ? sim.planet.sims : [sim]) s.on((t, d) => onWatch(s, t, d)); else sim.on(onSim); for (const e of sim.S.log.slice(-2)) chron(e); snd.era = sim.S.era; snd.path = rd.look;
    drawTools(); G.dirty = true;
    if (sim.S.pending) ask(); else if (sim.S.over === 'extinto') modal(UI.ending(sim, false));
  }
  // A economia só ganha um painel quando passa a existir
  function drawTools() { const S = eye().S, key = `${S.free}${S.econ.st > 0}`; if ($('#tools').dataset.key === key && $('#tools').firstChild) return; $('#tools').dataset.key = key; $('#tools').innerHTML = Object.keys(UI.PNAME).filter(k => (k !== 'powers' || S.free) && (k !== 'econ' || S.econ.st > 0)).map(k => `<button class="btn" data-open="${k}" aria-label="${UI.PNAME[k]}">${ic(UI.PICON[k])}<span>${UI.PNAME[k]}</span></button>`).join(''); for (const b of document.querySelectorAll('#tools .btn')) b.setAttribute('aria-pressed', b.dataset.open === G.panel); }
  /* ---------- observar ---------- */
  function setEye(s, go = true) { if (!s || !s.S.people.length) return; G.eye = s; rd.sim = s; G.dirty = true; if (rd.sel) rd.sel = null; snd.era = s.S.era; snd.path = rd.look; drawTools(); if (G.panel === 'econ' && !s.S.econ.st) G.panel = null; drawPanel(true); drawInspect(); if (go) rd.focus(s.S.cx, s.S.cy); }
  function stepEye(k) { const l = G.sim.planet?.sims || [G.sim]; setEye(l[(l.indexOf(eye()) + k + l.length) % l.length]); G.tourT = 0; }
  // Cada povo fala; a tela mostra o que se acompanha e as notícias do mundo
  function onWatch(s, t, d) {
    if (G.mode !== 'play') return; if (t === 'host') { G.sim = d.to; if (!G.eye || G.eye === s) setEye(d.to, false); toast('bad', '', `${esc(s.S.name)} não existe mais. A história segue com os outros.`, 6000); return; } if (t === 'decision') return; const host = s === G.sim, me = s === eye(), lone = !(G.sim.planet?.guests.length);
    if (t === 'year') { if (host && s.S.month % 60 === 0) save(); return; } if (t === 'over') { if (host && lone) onSim(t, d); return; } if (t === 'quiet') { if (!d.src || d.src !== eye().S.tag) rd.event(t, d); return; } if (t === 'launch') { rd.event(t, d); toast('era', `${esc(s.S.name)} parte para as estrelas`, 'Da fogueira ao céu. Os outros olham para cima.', 9000); return; }
    if (G.tour && G.tourT > 10 && (t === 'fx' || t === 'era' || t === 'path' || t === 'econ') && s.S.people.length && s !== eye()) { G.tourT = 0; setEye(s, false); rd.focus(d.x ?? s.S.cx, d.y ?? s.S.cy); onSim(t, d); return; }
    if (me) { if (t === 'log' || t !== 'dip' || host) onSim(t, d); } else if (host && t === 'log' && d.w) chron(d); else if (host && t === 'dip') onSim(t, d); else if (host && t === 'fx') rd.event('quiet', d);
  }
  function onSim(type, d) {
    const sim = eye(), fast = G.speed >= 8, mid = G.speed >= 3; if (G.mode !== 'play') return; if (type === 'fx' && fast && d.id !== 'ovni') { rd.event('quiet', d); G.dirty = true; return; } /* rápido: o desastre fica só no mapa e na crônica */ rd.event(type, d); G.dirty = true;
    if (type === 'log') chron(d);
    else if (type === 'fx') { if (d.id === 'ovni') { snd.play('tech'); if (sim.S.watch && !G.tour) return; if (rd.sel) rd.sel.follow = false; rd.focus(d.x, d.y - 1); } else if (d.good) snd.play('good'); else if (mid) { $('#toasts').querySelectorAll('.mini').forEach(q => q.remove()); toast((d.win ? 'good' : 'bad') + ' mini', '', `${esc(d.win ? 'Saqueadores rechaçados' : d.name)}<button class="see" data-go="${d.x},${d.y}">Ver</button>`, 2600); } else { snd.play(d.win ? 'good' : 'bad'); toast(d.win ? 'good' : 'bad', d.win ? 'Saqueadores rechaçados' : d.name, (d.win ? 'A cidade comemora nas ruas.' : esc(d.text.slice(d.name.length + 2))) + (d.cause && d.kind !== 'divino' && !d.win ? `<small>Por quê: ${esc(d.cause.toLowerCase())}.</small>` : '') + `<button class="see" data-go="${d.x},${d.y}">Ver no mapa</button>`, 7500); } }
    else if (type === 'era') { snd.era = d.era; snd.play('era'); snd.path = rd.look; toast('era', sim.eraName(), SS.ERAS[d.era].intro, 8000); }
    else if (type === 'path') { snd.path = rd.look; snd.play('era'); toast('era', SS.PATHS[d.path].name, d.path === 'classico' ? 'A cidade volta a se parecer com os livros de história.' : 'A cidade vai se transformar a cada reforma.', 8000); }
    else if (type === 'figure') { if (d.txt) { snd.play('era'); toast('era', d.f.poly ? 'Um gênio de muitos saberes' : 'Um gênio entre nós', esc(d.txt), 8000); } }
    else if (type === 'result') { if (!sim.S.auto) { snd.play(d.ok ? 'good' : 'bad'); toast(d.ok ? 'good' : 'bad', esc(d.t), esc(d.text), 5200); } }
    else if (type === 'econ') { drawTools(); if (!fast) { snd.play(d.bad ? 'bad' : 'era'); toast(d.bad ? 'bad' : 'era', d.name, esc(d.text), 7000); } }
    else if (type === 'dip') { snd.play(d.k === 'bad' ? 'bad' : 'era'); toast(d.k === 'bad' ? 'bad' : d.k === 'good' ? 'good' : 'era', '', esc(d.t), 7000); }
    else if (type === 'moved') { rd.actors.clear(); rd.focus(d.x, d.y); snd.play('era'); toast('era', 'Uma nova terra', 'O povo deixou as casas antigas e acendeu outra fogueira.', 7000); }
    else if (type === 'contact') { if (d.rel !== 'guerra') { snd.play(d.rel === 'parasita' ? 'bad' : 'era'); toast(d.rel === 'simbiose' ? 'good' : d.rel === 'parasita' ? 'bad' : 'era', d.name || 'Eles se foram', d.text, 9000); } }
    else if (type === 'tech') snd.play('tech'); else if (type === 'built') { if (G.speed < 8 && !d.up) snd.play('build'); }
    else if (type === 'decision') ask(); else if (type === 'over') { snd.play('end'); modal(UI.ending(sim, false)); save(); }
    else if (type === 'launch') { snd.play('launch'); G.speed = Math.min(G.speed || 1, 1); setTimeout(() => { if (G.sim === sim && G.mode === 'play') whenFree(() => modal(UI.ending(sim, true))); }, 12500); }
    else if (type === 'year') { if (sim.S.month % 60 === 0) save(); }
  }
  function whenFree(f) { if ($('#modal').hidden) f(); else setTimeout(() => whenFree(f), 600); }
  function ask() { const show = () => { if (!G.sim?.S.pending || G.mode !== 'play') return; snd.play('ask'); modal(UI.decision(G.sim.decision())); }; if (G.sim.S.pending?.type === 'alien') setTimeout(() => whenFree(show), 3400); else whenFree(show); }
  function setSpeed(v) { if (v === 0 && G.speed) G.prev = G.speed; G.speed = v; G.dirty = true; }
  function openPanel(k) { G.panel = G.panel === k ? null : k; drawPanel(true); }
  function drawPanel(force) {
    const el = $('#panel'), k = G.panel; for (const b of document.querySelectorAll('#tools .btn')) b.setAttribute('aria-pressed', b.dataset.open === k); if (!k) { el.hidden = true; el.dataset.k = ''; return; }
    if (!force && (k === 'powers' || k === 'menu' || (k === 'values' && eye().S.free))) return; if (!force && el.matches(':hover') && k === 'history') return;
    const same = el.dataset.k === k, sc = same ? el.querySelector('.pbody')?.scrollTop || 0 : 0, open = same ? [...el.querySelectorAll('details[open]')].map(d => d.dataset.k) : [], fk = same && el.contains(document.activeElement) ? document.activeElement.closest('details')?.dataset.k : null, body = UI.P[k](eye(), { sound: snd.on, night: rd.daynight });
    if (!same) el.innerHTML = `<div class="phead"><h2>${UI.PNAME[k]}</h2><button class="x" data-act="px" aria-label="Fechar">✕</button></div><div class="pbody"></div>`; el.querySelector('.pbody').innerHTML = body; el.hidden = false; el.dataset.k = k; for (const o of open) { const d = el.querySelector(`details[data-k="${o}"]`); if (d) d.open = true; } el.querySelector('.pbody').scrollTop = sc; if (fk) el.querySelector(`details[data-k="${fk}"] summary`)?.focus();
  }
  function drawInspect() { const el = $('#inspect'), own = rd.sel && (rd.sel.type === 'b' ? rd.who(rd.sel.id) : rd.sel.type === 'p' ? rd.actors.get(rd.sel.id)?.sm || rd.sims.find(s => s.S.people.some(p => p.id === rd.sel.id)) : eye()), r = own && UI.inspect(own, rd.sel, rd); if (!r) { el.hidden = true; el._h = ''; return; } const h = `<div class="phead"><h2>${r.t}</h2><button class="x" data-act="ix" aria-label="Fechar">✕</button></div><div class="pbody">${r.h}</div>`; if (h !== el._h) { const act = el.contains(document.activeElement) ? document.activeElement.dataset.act : null; el.innerHTML = el._h = h; if (act) el.querySelector(`[data-act=${act}]`)?.focus(); } el.hidden = false; }
  const INSTANT = ['motim', 'fartura', 'inspirar', 'visitantes', 'seca', 'inverno', 'epidemia', 'saque', 'enchente'];
  function power(id) { if (['ovni', 'genio', 'figura'].includes(id)) { if (G.sim.S.pending) return; if (!G.sim.visitNow(id)) toast('', '', id === 'figura' ? 'Esta sociedade ainda não gera ninguém assim.' : 'Ninguém respondeu ao chamado.'); G.dirty = true; return; } if (INSTANT.includes(id)) { if (!G.sim.power(id, G.sim.S.cx, G.sim.S.cy)) toast('', '', 'Não teve efeito aqui.'); G.dirty = true; return; } G.aim = id; $('#aim').innerHTML = `<span>Clique no mapa para usar: ${({ chuva: 'chuva mansa', floresta: 'semear mata' }[id] || SS.DIS_NAME[id].toLowerCase())}</span><button class="btn sm" data-act="unaim" style="color:var(--ink)">Pronto</button>`; $('#aim').hidden = false; view.classList.add('aim'); if (view.clientWidth < 820) { G.panel = null; drawPanel(); } }
  function unaim() { G.aim = null; $('#aim').hidden = true; view.classList.remove('aim'); }
  function pick(wx, wy) {
    let best = null, bd = 13; for (const a of rd.actors.values()) if (!a.inside && Math.abs(a.y - wy) < 40) { const d = Math.hypot(a.x - wx, a.y - 8 - wy); if (d < bd) { bd = d; best = a; } } if (best) return { type: 'p', id: best.p.id };
    const x = Math.floor(wx / TS), y = Math.floor(wy / TS), w = G.world; if (!w.inb(x, y) || w.terr[w.i(x, y)] === T.VOID) return null; for (let k = 0; k < 2; k++) if (w.inb(x, y + k) && w.bld[w.i(x, y + k)] && (!k || !w.soft[w.i(x, y + k)])) return { type: 'b', id: w.bld[w.i(x, y + k)] }; return { type: 't', x, y };
  }

  /* ---------- entrada ---------- */
  document.addEventListener('click', e => {
    const b = e.target.closest('button,[data-act]'); if (!b) return; const d = b.dataset, s = G.setup; snd.start();
    if (b.tagName === 'BUTTON') snd.play('click');
    if (d.mode) return setup(d.mode === 'sandbox', d.mode === 'observar'); if (d.eye) { if (d.eye === 'prev' || d.eye === 'next') stepEye(d.eye === 'next' ? 1 : -1); else setEye(G.sim.planet?.byTag(+d.eye)); return; }
    if (d.step) { s.step = +d.step; s.brush = null; return drawSetup(); }
    if (d.seg === 'form') { s.opts.form = d.v; if (d.v === 'regional') rd.orbit = false; s.brush = null; regen(); return drawSetup(); }
    if (d.seg) { s.opts[d.seg] = d.v; for (const q of document.querySelectorAll(`[data-seg=${d.seg}]`)) q.setAttribute('aria-pressed', q === b); return regen(); }
    if (d.br) { s.brush = s.brush === +d.br ? null : +d.br; return drawSetup(); } if (d.bs) { s.size = +d.bs; return drawSetup(); }
    if (d.preset) { s.preset = +d.preset; s.vals = { ...PRESETS[s.preset].vals }; s.tend = { ...PRESETS[s.preset].tend }; return drawSetup(); }
    if (d.sp) return setSpeed(+d.sp); if (d.open) return openPanel(d.open); if (d.pw) return power(d.pw); if (d.emb) { G.sim.planet.embassy(+d.emb); return; } if (d.go) { const [x, y] = d.go.split(',').map(Number); if (rd.sel) rd.sel.follow = false; return rd.focus(x, y); }
    if (d.opt) { const sim = G.sim; let i = d.opt; if (!sim.S.pending) return closeModal(); if (i === 'auto') i = sim.rng.weighted(sim.decision().opts, o => o.lean).i; closeModal(); snd.play('ok'); sim.choose(+i); G.dirty = true; drawPanel(true); return; }
    switch (d.act) {
      case 'new': if (G.mode === 'play') save(); chooseMode(); break;
      case 'continue': try { play(Sim.load(store.get())); } catch { toast('bad', 'O mundo salvo não abriu', 'O arquivo parece danificado.'); } break;
      case 'import': fileMode = 'save'; $('#file').click(); break; case 'mapopen': fileMode = 'map'; $('#file').click(); break;
      case 'mapsave': download(`mapa-${slug(s.opts.seed)}.json`, JSON.stringify({ map: G.world.serialize(), opts: s.opts })); break;
      case 'dice': s.opts.seed = newSeed(); $('#seed').value = s.opts.seed; regen(); break; case 'undo': undo(); break;
      case 'back': if (s.step) { s.step--; s.brush = null; drawSetup(); } else title(); break; case 'next': if (s.watch || s.step === 2) startGame(); else { s.step++; s.brush = null; drawSetup(); } break;
      case 'best': { const p = G.world.bestSite(new SS.Rng(Math.random() * 1e9)); if (p) { s.site = p; if (rd.orbit || rd.cam.z > 1 || G.world.wrap) rd.focus(p.x, p.y); } else toast('bad', '', 'Não há terra firme suficiente neste mapa.'); drawSetup(); break; }
      case 'home': if (rd.sel) rd.sel.follow = false; if (rd.orbit) rd.leaveOrbit(); else rd.focus(eye().S.cx, eye().S.cy); break; case 'space': toggleOrbit(); break; case 'save': save(true); break; case 'export': download(`${slug(G.sim.S.name)}-${slug(G.sim.date)}.json`, G.sim.serialize()); break;
      case 'quit': save(); title(); break; case 'px': openPanel(G.panel); break; case 'ix': rd.sel = null; drawInspect(); break; case 'follow': rd.sel.follow = !rd.sel.follow; drawInspect(); break; case 'unaim': unaim(); break; case 'reform': G.sim.reform(); break; case 'council': G.sim.council(); break; case 'econ': G.sim.econCouncil(); break; case 'speech': G.sim.speech(); break; case 'tour': G.tour = !G.tour; G.tourT = 0; G.dirty = true; break;
      case 'close': closeModal(); break; case 'yes': { const f = confirmYes; closeModal(); f?.(); break; } case 'no': closeModal(); break;
      case 'again': { const l = G.last; const fr = G.sim.S.free, wt = G.sim.S.watch; if (!l) { const o = G.sim.S.worldOpts; setup(fr, wt); G.setup.opts = { ...SS.WORLD_DEFAULTS, ...o }; setWorld(World.generate(G.setup.opts)); } else { setup(fr, wt); G.setup = { ...l.s, step: wt ? 0 : 1, site: null, brush: null }; setWorld(World.deserialize(l.map)); } fit(); drawSetup(); break; }
    }
  });
  document.addEventListener('change', e => { const a = e.target.dataset.act, c = e.target.checked; if (a === 'auto') G.sim.S.auto = c; if (a === 'sauto') G.setup.auto = c; if (a === 'sound' && c !== snd.on) snd.toggle(); if (a === 'night') rd.daynight = c; });
  // Ajuste manual: o povo deixa de ser um dos tipos prontos
  function unPreset() { G.setup.preset = -1; for (const b of document.querySelectorAll('[data-preset]')) b.setAttribute('aria-pressed', false); }
  document.addEventListener('input', e => {
    const t = e.target, k = t.dataset.sl; if (t.id === 'seed') { G.setup.opts.seed = t.value || 'mundo'; return regen(); } if (t.id === 'pname') { G.setup.name = t.value; return; } if (!k) return; const v = +t.value; t.style.setProperty('--v', (v - t.min) / (t.max - t.min) * 100 + '%'); const o = t.closest('label').querySelector('[data-out]'); if (o) o.textContent = v;
    if (k.startsWith('w.')) { G.setup.opts[k.slice(2)] = v; if (k !== 'w.disasters') regen(); } else if (k.startsWith('v.')) { G.setup.vals[k.slice(2)] = v; unPreset(); } else if (k.startsWith('t.')) { G.setup.tend[k.slice(2)] = v; unPreset(); } else if (k.startsWith('tend.')) G.sim.S.tend[k.slice(5)] = v; else if (k === 'povos') G.setup.povos = v === +t.max ? null : v; else if (k === 'pop') G.setup.pop = v; else if (k.startsWith('val.')) G.sim.S.vals[k.slice(4)] = G.sim.S.vals0[k.slice(4)] = v; else if (k === 'dis') G.sim.S.disasters = v;
  });
  $('#panel').addEventListener('pointermove', e => { const c = e.target.closest('.ch'); if (c) UI.chartHover(c, e, eye()); }); $('#panel').addEventListener('pointerout', e => { const c = e.target.closest('.ch'); if (c && !c.contains(e.relatedTarget)) { c.querySelector('.tip')?.remove(); c.querySelector('.cur').setAttribute('visibility', 'hidden'); } });

  const ptr = new Map(); let drag = null, pinch = 0;
  const tileAt = e => { const p = rd.toWorld(e.clientX, e.clientY), L = (G.world?.W || 1) * TS; if (G.world?.wrap) p.x = Math.abs(p.x - rd.cam.x) > L / 2 ? -1e6 : ((p.x % L) + L) % L; return { x: Math.floor(p.x / TS), y: Math.floor(p.y / TS), wx: p.x, wy: p.y }; };
  const painting = () => !rd.orbit && G.mode === 'setup' && G.setup.step === 0 && G.setup.brush != null;
  view.addEventListener('contextmenu', e => e.preventDefault());
  view.addEventListener('pointerdown', e => { snd.start(); if (G.mode === 'title') return; view.setPointerCapture(e.pointerId); ptr.set(e.pointerId, e); if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); drag = null; return; } const t = tileAt(e); drag = { x: e.clientX, y: e.clientY, cx: rd.cam.x, cy: rd.cam.y, ang: rd.discAng, moved: false, paint: painting() && e.button === 0 }; if (drag.paint) { pushUndo(); paint(t.x, t.y); drag.lt = t; } });
  view.addEventListener('pointermove', e => {
    G.hover = tileAt(e); if (!ptr.has(e.pointerId)) return; ptr.set(e.pointerId, e);
    if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (Math.abs(d - pinch) > 46) { rd.zoomAt((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2, Math.sign(d - pinch)); pinch = d; } return; } if (!drag) return;
    if (drag.paint) { const t = G.hover, l = drag.lt; if (t.x < 0) return; if (G.world.wrap && Math.abs(t.x - l.x) > G.world.W / 2) { paint(t.x, t.y); drag.lt = t; return; } const n = Math.max(1, Math.abs(t.x - l.x), Math.abs(t.y - l.y)); for (let i = 1; i <= n; i++) paint(Math.round(l.x + (t.x - l.x) * i / n), Math.round(l.y + (t.y - l.y) * i / n)); drag.lt = t; return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.moved && Math.hypot(dx, dy) < 6) return; if (!drag.moved) { drag.moved = true; rd.goto = null; if (G.tour) { G.tour = false; G.dirty = true; } if (rd.sel) rd.sel.follow = false; view.classList.add('drag'); } if (rd.orbit) { rd.dragging = true; rd.orbitDrag(drag, dx); return; } rd.cam.x = drag.cx - dx * rd.dpr / rd.cam.z; rd.cam.y = drag.cy - dy * rd.dpr / rd.cam.z; rd.clampCam();
  });
  const up = e => { rd.dragging = false; ptr.delete(e.pointerId); view.classList.remove('drag'); const d = drag; drag = null; if (!d || e.type === 'pointercancel') return; if (d.paint) { const u = $('[data-act=undo]'); if (u) u.disabled = false; return; } if (d.moved || e.button) return; if (rd.orbit) { if (rd.leaveOrbit(e.clientX, e.clientY)) { if (G.mode === 'setup') drawSetup(); } return; } const t = tileAt(e); if (t.x < 0 || !G.world?.inb(t.x, t.y)) return; if (G.mode === 'setup') { if (G.setup.step === 2) { G.setup.site = { x: t.x, y: t.y }; drawSetup(); } } else if (G.mode === 'play') { if (G.aim) { if (!G.sim.power(G.aim, t.x, t.y)) toast('', '', 'Não teve efeito aqui.'); G.dirty = true; } else { rd.sel = pick(t.wx, t.wy); drawInspect(); } } };
  view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up); view.addEventListener('pointerleave', () => { if (!drag) G.hover = null; });
  let wheelAcc = 0; view.addEventListener('wheel', e => { e.preventDefault(); if (G.mode === 'title') return; wheelAcc += e.deltaMode ? e.deltaY * 33 : e.deltaY; if (Math.abs(wheelAcc) >= 50) { rd.zoomAt(e.clientX, e.clientY, -Math.sign(wheelAcc)); wheelAcc = 0; } }, { passive: false });
  const mm = $('#minimap'), mgo = e => { const r = mm.getBoundingClientRect(); rd.goto = null; rd.orbit = false; if (rd.sel) rd.sel.follow = false; rd.cam.x = (e.clientX - r.left) / r.width * G.world.W * TS; rd.cam.y = (e.clientY - r.top) / r.height * G.world.H * TS; }; mm.addEventListener('pointerdown', e => { mm.setPointerCapture(e.pointerId); mgo(e); }); mm.addEventListener('pointermove', e => { if (e.buttons) mgo(e); });
  const keys = new Set();
  document.addEventListener('keydown', e => {
    if (e.target.matches('input[type=text]') || e.ctrlKey || e.metaKey || e.altKey) { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && G.mode === 'setup' && G.setup.free && !e.target.matches('input')) { e.preventDefault(); undo(); } return; }
    if (!$('#modal').hidden) { if (e.key === 'Tab') { const f = [...$('#modal').querySelectorAll('button:not(:disabled),summary')].filter(q => q.offsetParent); if (!f.length) return; const i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } } return; }
    const k = e.key.toLowerCase(), onCtl = e.target.matches('button,input,summary'); if (k.startsWith('arrow') ? !e.target.matches('input') : 'wasd'.includes(k)) { keys.add(k); if (k.startsWith('arrow')) e.preventDefault(); }
    if (k === '+' || k === '=') rd.zoomAt(view.clientWidth / 2, view.clientHeight / 2, 1); if (k === '-') rd.zoomAt(view.clientWidth / 2, view.clientHeight / 2, -1);
    if (G.mode !== 'play') return; if (k === 'h') rd.orbit ? rd.leaveOrbit() : rd.focus(eye().S.cx, eye().S.cy); if (k === 'o') toggleOrbit(); if (k === ' ' && !onCtl) { e.preventDefault(); setSpeed(G.speed ? 0 : G.prev || 1); } if ('1234'.includes(k)) setSpeed([1, 3, 8, 20][+k - 1]); if (k === 'escape') { if (rd.orbit) rd.leaveOrbit(); else if (G.aim) unaim(); else if (rd.sel) { rd.sel = null; drawInspect(); } else if (G.panel) openPanel(G.panel); }
  });
  document.addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); window.addEventListener('blur', () => keys.clear()); window.addEventListener('resize', () => { rd.resize(); shiftView(G.mode === 'setup'); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); }); window.addEventListener('pagehide', () => save());

  /* ---------- laço principal ---------- */
  let last = performance.now(), hudT = 0, miniT = 0, topH = '';
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(.25, (now - last) / 1000); last = now; const sim = G.sim, busy = !$('#modal').hidden; let sp = busy ? 0 : G.speed;
    if (sim && sp) { G.acc += dt * sp * 2; const t0 = performance.now(); while (G.acc >= 1) { G.acc--; if (!(sim.planet || sim).tick()) { G.acc = 0; break; } if (performance.now() - t0 > 9) { G.acc = Math.min(G.acc, 2); break; } } } rd.weekFrac = Math.min(1, G.acc);
    const pan = 420 * dt / Math.max(1, rd.cam.z) * rd.dpr; if (keys.size) { G.tour = false; rd.goto = null; if (rd.sel) rd.sel.follow = false; } for (const k of keys) { if (k === 'a' || k === 'arrowleft') rd.cam.x -= pan; if (k === 'd' || k === 'arrowright') rd.cam.x += pan; if (k === 'w' || k === 'arrowup') rd.cam.y -= pan; if (k === 's' || k === 'arrowdown') rd.cam.y += pan; } if (keys.size) rd.clampCam();
    let ui = null; if (G.mode === 'setup') { const s = G.setup; ui = { hover: G.hover }; if (painting()) { ui.brush = s.size || .1; ui.brush = s.size; if (!s.size) ui.tile = 1; ui.color = BR[s.brush][3] + '88'; } if (s.step === 2) { ui.tile = 2; ui.ok = !!(G.hover && G.world.inb(G.hover.x, G.hover.y) && G.world.buildable(G.world.i(G.hover.x, G.hover.y))); } if (s.site && s.step === 2) ui.site = s.site; } else if (G.aim) ui = { hover: G.hover, tile: 1 };
    if (G.mode === 'play' && G.tour && sp) { G.tourT += dt; if (G.tourT > 32) stepEye(1); }
    rd.frame(dt, sp, ui);
    if (G.mode === 'play') { hudT += dt; miniT += dt; if (hudT > .3 || G.dirty) { const h = UI.top(eye(), G.speed, G.tour); if (h !== topH || !$('#top').firstChild) { const a = document.activeElement, q = $('#top').contains(a) ? (a.dataset.sp ? `[data-sp="${a.dataset.sp}"]` : null) : null; $('#top').innerHTML = topH = h; if (q) $('#top').querySelector(q)?.focus(); } snd.mood = eye().S.happy; if (eye() !== rd.sim) setEye(eye(), false); if (hudT > .3) { drawPanel(); drawInspect(); } hudT = 0; G.dirty = false; } if (miniT > .5) { miniT = 0; if (mm.width !== sim.w.W) { mm.width = sim.w.W; mm.height = sim.w.H; } rd.minimap(mm.getContext('2d'), eye().S); } }
  }
  SS.G = G; SS.rd = rd; title(); requestAnimationFrame(loop);
})();
