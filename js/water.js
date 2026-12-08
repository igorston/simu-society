/* Água e placas: o rio só transborda onde choveu mais do que o chão escoa, e o mar só se levanta perto de uma falha. */
var SS = globalThis.SS || (globalThis.SS = {});
(() => {
  const { Sim, World, T, clamp } = SS, P = Sim.prototype, WP = World.prototype, FULL = 62; // solo encharcado: a partir daqui, o rio sai do leito
  const D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  // Mundos de antes das placas guardadas: as falhas ficam em volta dos vulcões
  WP.guessFaults = function () { for (const v of this.volc) for (let y = -15; y <= 15; y++) for (let x = -15; x <= 15; x++) { const X = v % this.W + x, Y = (v / this.W | 0) + y; if (!this.inb(X, Y)) continue; const i = this.i(X, Y); this.fault[i] = Math.max(this.fault[i], clamp(230 - Math.hypot(x, y) * 14, 0, 255)); } };
  // Trecho de água ligado ao ponto mais próximo, sem sair do raio. É só ele que transborda.
  WP.reachWater = function (x, y, r, sea) {
    const ok = i => sea ? this.isSea(i) : this.isRiver(i), R = Math.ceil(r), set = new Set(); let s = null, sd = r + 1; for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const d = Math.hypot(a, b); if (d < sd && this.inb(x + a, y + b) && ok(this.i(x + a, y + b))) { sd = d; s = [x + a, y + b]; } } if (!s) return set;
    const q = [s]; set.add(this.i(s[0], s[1])); for (let h = 0; h < q.length; h++) for (const [a, b] of D8) { const X = q[h][0] + a, Y = q[h][1] + b; if (!this.inb(X, Y) || Math.hypot(X - x, Y - y) > r) continue; const i = this.i(X, Y); if (!set.has(i) && ok(i)) { set.add(i); q.push([X, Y]); } } return set;
  };
  Object.assign(P, {
    initWater() { const S = this.S; S.soak ??= 20; S.wetY ??= 1; },
    // Quanto a região escoa por mês: mata, solo e obras
    drain() { const S = this.S; return .17 + .2 * (1 - (this.st?.deforest || 0)) + (S.techs.aqueduto != null ? .03 : 0) + (S.era >= 6 ? .04 : 0) + (S.flags.canal ? .09 : 0); },
    waterTick() { const { S, rng } = this; if (S.month % 12 === 1) S.wetY = rng.range(.5, 1.6); const rain = S.eff.drought ? 0 : this.zone().rain[this.lseason] * S.wetY * (1 + S.climate * .18) * rng.range(.7, 1.3); S.rainNow = rain; S.soak = clamp(S.soak + (rain - this.drain()) * 30, 0, 100); },
    // Chance por ciclo e motivo. Zero onde o chão dá conta da chuva.
    floodRisk() { const S = this.S, d = this.drain(), top = Math.max(...this.zone().rain) * 1.3 * (1 + S.climate * .18), x = top - d; if (!(this.river > 5) || x <= 0) return { p: 0, why: '' }; const now = S.soak >= FULL; return { p: clamp(x * .14, .004, .1) * (now ? 5 : 1), now, why: now ? 'O solo está encharcado e o rio não dá conta da chuva' : this.st.deforest > .25 ? `Sem mata, o chão escoa menos do que chove (${Math.round(this.st.deforest * 100)}% se foi)` : 'Nos ciclos mais molhados, chove mais do que o chão escoa' }; },
    // Falha mais forte no mar ao alcance e tremor mais provável em terra
    faults() { const { S, w } = this, key = `${S.cx},${S.cy},${S.month / 60 | 0}`; if (this._f?.key === key) return this._f; let sea = null, land = 0; for (let y = -36; y <= 36; y++) for (let x = -36; x <= 36; x++) { const d = Math.hypot(x, y); if (d > 36 || !w.inb(S.cx + x, S.cy + y)) continue; const i = w.i(S.cx + x, S.cy + y), f = w.fault[i]; if (d < 16) land = Math.max(land, f); if (w.isSea(i) && f > 90 && (!sea || f - d * 2 > sea.k)) sea = { x: S.cx + x, y: S.cy + y, f, k: f - d * 2 }; } return this._f = { key, sea, land }; },
  });
  Object.assign(SS, { SOAK_FULL: FULL });
})();
