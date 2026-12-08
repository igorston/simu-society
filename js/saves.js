/* Espaços de salvamento: três mundos guardados no navegador. O mundo fica no IndexedDB, que tem espaço de sobra;
   o resumo de cada um fica no localStorage, para a lista abrir na hora. Sem IndexedDB, tudo vai para o localStorage.
   As chaves mantêm o nome antigo do jogo de propósito: trocá-las perderia os mundos de quem já joga. */
var SS = globalThis.SS || (globalThis.SS = {});
(() => {
  const N = 3, OLD = 'simusociety.save', META = 'simusociety.slots', ls = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } }, del(k) { try { localStorage.removeItem(k); } catch { } } };
  let metas; try { metas = JSON.parse(ls.get(META)) || []; } catch { metas = []; } metas = Array.from({ length: N }, (_, i) => metas[i] || null);
  const keep = () => ls.set(META, JSON.stringify(metas));

  let opening = null;
  const db = () => opening ||= new Promise(ok => { try { const r = indexedDB.open('tinyglobe', 1); r.onupgradeneeded = () => r.result.createObjectStore('worlds'); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => ok(null); } catch { ok(null); } });
  const run = async (mode, f) => { const d = await db(); if (!d) return undefined; return new Promise(ok => { try { const t = d.transaction('worlds', mode), q = f(t.objectStore('worlds')); t.oncomplete = () => ok({ v: q.result }); t.onerror = t.onabort = () => ok(undefined); } catch { ok(undefined); } }); };

  // Resumo de um mundo, para o cartão
  const brief = (sim, thumb) => { const S = sim.S; return { name: S.name, era: sim.eraName(), date: sim.date, pop: sim.P(), mode: S.watch ? 'Observar' : S.free ? 'Sandbox' : 'História', povos: sim.planet ? sim.planet.sims.length : 1, over: S.over === 'extinto' ? 1 : 0, color: S.color || '#ffd23f', thumb: thumb || '', at: Date.now() }; };

  const Saves = {
    N, brief, list: () => metas, has: () => metas.some(Boolean), free: () => metas.findIndex(m => !m), last() { let b = -1; metas.forEach((m, i) => { if (m && (b < 0 || m.at > metas[b].at)) b = i; }); return b; },
    async get(i) { const r = await run('readonly', s => s.get(i)); return r?.v ?? ls.get(`${OLD}.${i}`); },
    async put(i, text, meta) { const r = await run('readwrite', s => s.put(text, i)); let ok = !!r; if (ok) ls.del(`${OLD}.${i}`); else ok = ls.set(`${OLD}.${i}`, text); if (ok) { metas[i] = meta; keep(); } return ok; },
    async del(i) { await run('readwrite', s => s.delete(i)); ls.del(`${OLD}.${i}`); metas[i] = null; keep(); },
    // O salvamento único de antes vira o primeiro espaço livre. O original só some depois de copiado.
    async migrate() { const t = ls.get(OLD); if (!t) return false; const i = Saves.free(); if (i < 0) return false; let m; try { const sim = SS.Sim.load(t); m = brief(sim); m.at = JSON.parse(t).at || Date.now(); } catch { return false; } if (await Saves.put(i, t, m)) { ls.del(OLD); return true; } return false; },
  };
  SS.Saves = Saves;
})();
