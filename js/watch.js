/* Modo Observar: todos os povos decidem sozinhos e o mundo não depende de nenhum deles para continuar. */
var SS = globalThis.SS || (globalThis.SS = {});
(() => {
  const { Planet, Sim } = SS, PP = Planet.prototype, tick = PP.tick, drop = PP.drop;
  Object.assign(PP, {
    tick() { const h = this.host; if (h.S.watch && h.S.over === 'extinto' && this.guests.length) this.fall(h); return tick.call(this); },
    drop(g) { if (g === this.host && this.guests.length) this.promote(this.guests.reduce((a, b) => b.S.people.length > a.S.people.length ? b : a)); drop.call(this, g); },
    // Outro povo passa a marcar o relógio do mundo
    promote(n) {
      const o = this.host, i = this.sims.indexOf(n); for (const s of this.sims.slice(0, i)) { const r = this.get(s, n); if (r?.war) r.war.s *= -1; } // o placar da guerra é contado a partir de quem vem antes na lista
      this.sims = [n, ...this.sims.filter(s => s !== n)]; this.host = n; n.guest = false; n.hadPoll = true; n.S.dip ||= []; n.S.watch = true; n.S.auto = true; n.S.worldOpts = o.S.worldOpts; n.S.disasters = o.S.disasters; n.S.climate = o.S.climate; n.S.week = o.S.week; n.S.hunt.lost = [...new Set([...n.S.hunt.lost, ...o.S.hunt.lost])]; o.emit('host', { to: n });
    },
  });
  const load = Sim.load; Sim.load = function (s) { const h = load.call(Sim, s); if (h.S.watch) for (const q of h.planet ? h.planet.sims : [h]) { q.S.auto = true; q.S.watch = true; } return h; };
})();
