/* Clima: cada região tem as suas estações. A neve avança e recua com a temperatura, os trópicos alternam chuva e seca, o deserto quase não muda. */
var SS = globalThis.SS || (globalThis.SS = {});
(() => {
  const { Sim, T } = SS, P = Sim.prototype;
  /* farm/wild/wood = colheita, coleta e lenha por estação local (primavera, verão, outono, inverno). rain = chance de chuva ou neve. */
  const ZONES = {
    polar: { name: 'Polar', seas: ['Degelo', 'Verão curto', 'Primeiras neves', 'Noite longa'], farm: [.35, 1.6, 1, .05], wild: [.9, 1.35, .9, .35], wood: [1.5, 1, 1.8, 3.2], rain: [.3, .15, .4, .45] },
    frio: { name: 'Frio', seas: ['Primavera tardia', 'Verão', 'Outono', 'Inverno longo'], farm: [.6, 1.4, 1.75, .12], wild: [1, 1.35, 1.15, .4], wood: [1.2, .8, 1.3, 2.6], rain: [.3, .22, .32, .4] },
    temperado: { name: 'Temperado', seas: ['Primavera', 'Verão', 'Outono', 'Inverno'], farm: [.8, 1.15, 1.75, .3], wild: [1.1, 1.25, 1.1, .5], wood: [1, 1, 1, 2], rain: [.36, .18, .32, .34] },
    tropical: { name: 'Tropical', seas: ['Primeiras chuvas', 'Estação das chuvas', 'Fim das chuvas', 'Estação seca'], farm: [.85, 1.2, 1.35, .75], wild: [1.1, 1.2, 1.05, .75], wood: [.7, .7, .7, .7], rain: [.42, .72, .4, .04] },
    arido: { name: 'Árido', seas: ['Ventos de poeira', 'Calor extremo', 'Noites frias', 'Frio seco'], farm: [1.05, .75, 1.25, .85], wild: [1.1, .75, 1, .95], wood: [.8, .6, .9, 1.4], rain: [.07, .01, .05, .06] },
  };
  // Até que temperatura há neve, em cada metade de estação: primavera, verão, outono e inverno
  const SNOW = [82, 50, 37, 34, 40, 64, 98, 126];
  // Aparência local: 0 primavera, 1 verão, 2 outono, 3 neve, 4 seca dos trópicos, 5 inverno sem neve (geada, campo em pousio, galhos nus). ph vai de 0 a 7; 8 = verão parado
  function look(t, ph) {
    if (ph === 8) return t < 36 ? 3 : 1; if (t < SNOW[ph]) return 3; if (t > 150) return ph === 7 || ph === 0 ? 4 : ph === 6 && t < 190 ? 4 : 1; if (ph > 5) return 5; if (ph < 2) return 0; if (ph === 2) return t < 74 ? 0 : 1; if (ph === 3) return 1; if (ph === 4) return t < 104 ? 2 : 1; return 2;
  }
  const dry = (w, i) => w.terr[i] === T.SAND || w.terr[i] === T.DIRT || w.terr[i] === T.MEADOW;
  const zoneAt = (t, arid) => t < 42 ? 'polar' : t < 88 ? 'frio' : t > 112 && arid > .55 ? 'arido' : t <= 150 ? 'temperado' : 'tropical';
  Object.assign(P, {
    zone() { const { S, w } = this, key = `${S.cx},${S.cy}`; if (this._z?.key === key) return this._z.z; let t = 0, a = 0, n = 0; for (let y = -12; y <= 12; y += 3) for (let x = -12; x <= 12; x += 3) if (w.inb(S.cx + x, S.cy + y)) { const i = w.i(S.cx + x, S.cy + y); if (w.isWater(i) || w.terr[i] >= T.MOUNTAIN) continue; n++; t += w.temp[i]; if (dry(w, i)) a++; } const id = zoneAt(n ? t / n : 120, n ? a / n : 0); this._z = { key, id, z: ZONES[id] }; return this._z.z; },
    seasonName() { return this.zone().seas[this.lseason]; },
  });
  // Estação local: no outro hemisfério, o calendário é o mesmo e o tempo, o contrário. (Object.assign copiaria o valor dos getters, daí o defineProperties.)
  Object.defineProperties(P, {
    lseason: { configurable: true, get() { const w = this.w, h = this.planet?.host; if (!h || h === this || w.form === 'regional') return this.season; return w.place(this.S.cx, this.S.cy).south === w.place(h.S.cx, h.S.cy).south ? this.season : (this.season + 2) % 4; } },
    phase: { configurable: true, get() { return this.season * 2 + (this.S.month % 3 ? 1 : 0); } },
  });
  Object.assign(SS, { ZONES, SNOW, climLook: look, zoneAt, dryTile: dry });
})();
