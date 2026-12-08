/* Tela: escolhe o arranjo, cresce a interface em monitores grandes e guarda as preferências de leitura e movimento.
   Classes no <html>: compact (celular ou janela estreita), low (celular deitado), tiny, mid, slim, tight, touch e still (menos movimento). */
var SS = globalThis.SS || (globalThis.SS = {});
(() => {
  const KEY = 'simusociety.ui', root = document.documentElement, { clamp } = SS, SIZES = { .85: 'Menor', 1: 'Normal', 1.2: 'Grande', 1.45: 'Enorme' }, calm = matchMedia('(prefers-reduced-motion: reduce)'), coarse = matchMedia('(pointer: coarse)');
  let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { }
  const S = {
    SIZES, size: SIZES[saved.size] ? saved.size : 1, still: saved.still ?? null, u: 1, compact: false, low: false, after: null,
    get reduced() { return this.still ?? calm.matches; },
    set(k, v) { this[k] = v; try { localStorage.setItem(KEY, JSON.stringify({ size: this.size, still: this.still })); } catch { } this.fit(); },
    fit() {
      const w = innerWidth, h = innerHeight; root.style.fontSize = '100%'; const base = parseFloat(getComputedStyle(root).fontSize) / 16 || 1, auto = clamp(Math.min(w / 1760, h / 960), 1, 2.6), u = Math.max(1, Math.min(auto * this.size, w / base / 320, h / base / 320)) * (this.size < 1 && auto * this.size < 1 ? this.size : 1); /* nunca tão grande que falte espaço */ root.style.fontSize = u * 100 + '%'; this.u = u * base;
      const W = w / this.u, H = h / this.u; this.low = H < 560 && W > H; this.compact = W < 900 || this.low; const on = { compact: this.compact, tiny: W < 350, low: this.low, mid: !this.compact && W < 1180, slim: W < 1800, tight: H < 940, touch: coarse.matches, still: this.reduced }; for (const k in on) root.classList.toggle(k, on[k]); this.after?.();
    },
  };
  addEventListener('resize', () => S.fit()); calm.addEventListener?.('change', () => S.fit()); coarse.addEventListener?.('change', () => S.fit());
  // Quem está no topo e na lateral diz ao CSS quanto espaço ocupa, para nada ficar por cima
  const ro = new ResizeObserver(() => { const t = document.querySelector('#top'), n = document.querySelector('#tools'); if (t?.offsetHeight) root.style.setProperty('--top', t.offsetTop + t.offsetHeight + 'px'); if (n?.offsetWidth) root.style.setProperty('--tw', n.offsetWidth + 'px'); }); for (const q of ['#top', '#tools']) ro.observe(document.querySelector(q));
  S.fit(); SS.Screen = S;
})();
