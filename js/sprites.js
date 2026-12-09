/* Pixel art gerada por código: nenhuma imagem externa. Tudo é desenhado uma vez e guardado em cache. */
var SS = globalThis.SS || (globalThis.SS = {});
(() => {
  const { hash2, GOVS, BLD, PATHS } = SS;
  const INK = '#2b1d33';
  const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const hex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return hex(p.map((v, i) => v + (q[i] - v) * t)); };
  // Sombra puxa para o roxo e luz para o creme: é isso que dá o ar de 16-bits.
  const dk = (c, t = .3) => mix(c, '#2d1b45', t), lt = (c, t = .3) => mix(c, '#fff2c4', t);

  class P {
    constructor(w, h, ox = 0, oy = 0) { this.c = document.createElement('canvas'); this.c.width = w; this.c.height = h; this.x = this.c.getContext('2d', { willReadFrequently: true }); this.x.translate(ox, oy); this.ox = ox; this.oy = oy; this.lights = []; this.smoke = []; }
    r(x, y, w, h, c) { if (w > 0 && h > 0) { this.x.fillStyle = c; this.x.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); } return this; }
    d(x, y, c) { return this.r(x, y, 1, 1, c); }
    ell(cx, cy, rx, ry, f) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const u = (x + .5 - cx) / rx, v = (y + .5 - cy) / ry; if (u * u + v * v <= 1) { const c = typeof f === 'string' ? f : f(u, v, x, y); if (c) this.d(x, y, c); } } return this; }
    line(x0, y0, x1, y1, c, w = 1) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) this.r(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), w, 1, c); return this; }
    outline(col = INK) {
      const { width: w, height: h } = this.c, im = this.x.getImageData(0, 0, w, h), a = im.data, o = new Uint8Array(w * h), [r, g, b] = rgb(col);
      for (let i = 0; i < w * h; i++) o[i] = a[i * 4 + 3] > 120 ? 1 : 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (o[i]) continue; if ((x && o[i - 1]) || (x < w - 1 && o[i + 1]) || (y && o[i - w]) || (y < h - 1 && o[i + w])) { a[i * 4] = r; a[i * 4 + 1] = g; a[i * 4 + 2] = b; a[i * 4 + 3] = 255; } }
      this.x.putImageData(im, 0, 0); return this;
    }
    /* peças de construção */
    wall(x, y, w, h, c, tex) {
      this.r(x, y, w, h, c).r(x, y, 1, h, lt(c, .3)).r(x + w - 2, y, 2, h, dk(c, .22)).r(x, y + h - 2, w, 2, dk(c, .25));
      if (tex === 'brick') for (let j = 0; j < h - 2; j += 3) { for (let i = (j / 3 % 2) * 3; i < w; i += 6) this.r(x + i, y + j, Math.min(3, w - i), 1, dk(c, .14)); }
      if (tex === 'plank') for (let i = 3; i < w; i += 4) this.r(x + i, y, 1, h, dk(c, .18));
      if (tex === 'log') for (let j = 2; j < h; j += 3) this.r(x, y + j, w, 1, dk(c, .25));
      if (tex === 'stone') for (let k = 0; k < w * h / 14; k++) { const a = Math.floor(hash2(k, x, 3) * (w - 4)) + 1, b = Math.floor(hash2(k, y, 5) * (h - 4)) + 1; this.r(x + a, y + b, 3, 1, hash2(k, 1) > .5 ? lt(c, .25) : dk(c, .16)); }
      if (tex === 'spot') for (let k = 0; k < w * h / 22; k++) this.r(x + 1 + Math.floor(hash2(k, x, 3) * (w - 4)), y + 1 + Math.floor(hash2(k, y, 5) * (h - 4)), 2, 1, dk(c, .1));
      return this;
    }
    roof(x, y, w, h, c, inset = 4, tex = 'tile') {
      for (let j = 0; j < h; j++) {
        const k = Math.round(inset * (1 - j / Math.max(1, h - 1))), l = w - 2 * k, base = j < 2 ? lt(c, .35) : j % 3 === 2 ? dk(c, .2) : j > h * .6 ? dk(c, .08) : c;
        this.r(x + k, y + j, l, 1, base).r(x + k, y + j, 1, 1, lt(c, .3)).r(x + k + l - 2, y + j, 2, 1, dk(c, .3));
        if (tex === 'tile' && j % 3 !== 2) for (let i = (Math.floor(j / 3) % 2) * 2 + 1; i < l - 2; i += 4) this.d(x + k + i, y + j, dk(c, .16));
        if (tex === 'thatch') for (let i = 0; i < l; i++) if (hash2(x + i, j, 9) > .72) this.d(x + k + i, y + j, hash2(i, j, 2) > .5 ? lt(c, .3) : dk(c, .2));
      }
      return this.r(x, y + h - 1, w, 1, dk(c, .45));
    }
    tri(cx, y, hw, h, c, lite) { for (let j = 0; j < h; j++) { const k = Math.round(hw * (j + 1) / h); this.r(cx - k, y + j, k * 2, 1, c).r(cx - k, y + j, Math.min(2, k), 1, lite || lt(c, .3)).r(cx + k - 2, y + j, 2, 1, dk(c, .3)); } return this; }
    win(x, y, w = 4, h = 5, frame = '#6b4a3a') { this.r(x - 1, y - 1, w + 2, h + 2, frame).r(x, y, w, h, '#5b8fb0').r(x, y, w, 1, '#a8d8e8').r(x, y, 1, h, '#86bcd4'); this.lights.push([x, y, w, h]); return this; }
    door(x, y, w, h, c = '#6b3f2a') { this.r(x - 1, y - 1, w + 2, h + 1, dk(c, .5)).r(x, y, w, h, c).r(x, y, 1, h, lt(c, .25)).d(x + w - 2, y + (h >> 1), '#f0d060'); return this; }
    flag(x, y, c, h = 12) { this.r(x, y, 1, h, '#5a4034').r(x + 1, y, 7, 5, c).r(x + 1, y, 7, 1, lt(c, .35)).r(x + 6, y + 4, 2, 1, dk(c, .3)).r(x + 5, y + 2, 3, 1, dk(c, .15)); return this; }
    columns(x, y, w, h, n, c = '#f2e8d4') { const g = (w - 3) / (n - 1); for (let i = 0; i < n; i++) { const a = Math.round(x + i * g); this.r(a, y, 3, h, c).r(a, y, 1, h, '#fffaf0').r(a + 2, y, 1, h, dk(c, .28)).r(a - 1, y, 5, 1, c).r(a - 1, y + h - 1, 5, 1, dk(c, .2)); } return this; }
    stack(x, y, w, h, c) { this.r(x, y, w, h, c).r(x, y, 1, h, lt(c, .3)).r(x + w - 1, y, 1, h, dk(c, .35)).r(x - 1, y, w + 2, 2, dk(c, .25)); this.smoke.push([x + w / 2, y]); return this; }
  }

  /* ---------- vegetação ---------- */
  const LEAF = {
    oak: [['#2f6b3a', '#4a9444', '#78bb4e', '#b4dc6c'], ['#285f38', '#3d8440', '#5fa648', '#90c858'], ['#8a3c28', '#c0602c', '#e29038', '#f6c456'], ['#8494a8', '#b8c8d8', '#e4eef4', '#ffffff'], ['#5c4a44', '#7c665a', '#a08a78', '#c0ac98']],
    pine: [['#1f5048', '#2f7054', '#4a9060', '#7cb46c'], ['#1c4a44', '#2a6850', '#428658', '#6ca866'], ['#22504a', '#34705a', '#508c60', '#86a866'], ['#2c5860', '#5c8890', '#c0d8e0', '#ffffff'], ['#22504a', '#386c5c', '#5c8c74', '#9cb8a0']],
    swamp: [['#34583c', '#4f7a48', '#74985a', '#9cb870'], ['#2c5038', '#446e42', '#648a50', '#8caa64'], ['#5c5030', '#86703c', '#ac9048', '#ccb864'], ['#6c7c84', '#98a8ac', '#c8d4d8', '#eef4f4'], ['#54504a', '#706a5e', '#8c8676', '#aca694']],
  };
  function blob(p, cs, pal, seed) {
    const { width: w, height: h } = p.c;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let L = -9; for (const [cx, cy, r] of cs) { const u = (x + .5 - cx) / r, v = (y + .5 - cy) / r, q = u * u + v * v, rr = 1 + (hash2(x >> 1, y >> 1, seed) - .5) * .28; if (q < rr) L = Math.max(L, -(u * .5 + v * .85) + (1 - q) * .25); }
      if (L > -9) { L += (hash2(x >> 1, y >> 1, seed + 3) - .5) * .62; p.d(x, y, pal[L > .68 ? 3 : L > .12 ? 2 : L > -.42 ? 1 : 0]); }
    }
  }
  function drawTree(kind, size, season, v) {
    const p = new P(24, 34), s = size, gx = 12, by = 32, trunk = (w, h, c = '#7a4e34') => p.r(gx - (w >> 1), by - h, w, h, c).r(gx - (w >> 1), by - h, 1, h, lt(c, .25)).r(gx - (w >> 1) + w - 1, by - h, 1, h, dk(c, .35));
    if (kind === 'oak' || kind === 'swamp') {
      const pal = LEAF[kind][season]; trunk(s === 1 ? 2 : 4, s === 1 ? 5 : 8);
      blob(p, s === 1 ? [[12, 24, 5]] : s === 2 ? [[12, 18, 7], [9, 21, 5], [15.5, 21, 5]] : v ? [[12, 12, 8], [7.5, 17.5, 6], [16.5, 17.5, 6], [12, 19, 6.5]] : [[10, 12, 7.5], [15, 14, 7], [7.5, 18, 6], [16, 19, 5.5], [12, 20, 5.5]], pal, 7 + v * 13 + s);
      if (season === 0 && s > 1 && v) for (let k = 0; k < 7; k++) p.r(6 + hash2(k, 1, 4) * 12, 10 + hash2(k, 2, 4) * 12, 2, 1, '#ffc4d4');
      if (season === 1 && s > 2 && !v) for (let k = 0; k < 5; k++) p.r(6 + hash2(k, 3, 4) * 12, 11 + hash2(k, 5, 4) * 11, 2, 2, '#e8503c');
      p.outline(season === 3 ? '#4a5470' : season === 2 ? '#552436' : '#1f3a38');
    } else if (kind === 'pine') {
      const pal = LEAF.pine[season], H = s === 1 ? 13 : s === 2 ? 21 : 27, top = by - 3 - H; trunk(3, 5);
      for (let j = 0; j < H; j++) { const tier = H / 3, q = (j % tier) / tier, hw = Math.round((.28 + Math.floor(j / tier) * .25 + q * .36) * (s === 1 ? 5 : s === 2 ? 7.5 : 9) * .95) + 1; for (let x = -hw; x < hw; x++) { const l = -x / hw * .5 - q * .9 + .35 + (hash2(x, j, v + 5) - .5) * .6; p.d(gx + x, top + j, pal[l > .5 ? 3 : l > .05 ? 2 : l > -.45 ? 1 : 0]); } }
      p.outline(season === 3 ? '#34465c' : '#152e36');
    } else if (kind === 'palm') {
      const h = s === 1 ? 8 : s === 2 ? 14 : 20, c = '#a8784a', tx = gx + (v ? 2 : -2); for (let j = 0; j < h; j++) { const x = gx + (tx - gx) * (j / h) ** 2; p.r(x - 1, by - j - 1, 3, 1, j % 3 ? c : dk(c, .25)).d(x - 1, by - j - 1, lt(c, .3)); }
      const ty = by - h, L = s === 1 ? 5 : 8; for (const [dx, dy] of [[-1, .1], [1, .1], [-.85, -.45], [.85, -.45], [-.6, .55], [.65, .55], [0, -.7]]) for (let t = 0; t < L; t++) { const x = tx + dx * t, y = ty + dy * t * .8 + t * t * .07; p.r(x, y, 2, 2, t < L * .5 ? '#4a9a48' : '#347a44').d(x, y, '#94cc5c'); }
      if (s > 2) p.r(tx - 1, ty + 1, 2, 2, '#8a4a2c').r(tx + 2, ty + 1, 2, 2, '#8a4a2c'); p.outline('#1f3a38');
    } else { // cacto
      const h = s * 4 + 4, c = '#5a9a58'; const bar = (x, y, w, hh) => p.r(x, y, w, hh, c).r(x, y, 1, hh, lt(c, .35)).r(x + w - 1, y, 1, hh, dk(c, .3)); bar(gx - 2, by - h, 4, h); if (s > 1) { bar(gx - 6, by - h + 4, 3, 5); p.r(gx - 4, by - h + 7, 3, 2, c); bar(gx + 3, by - h + 2, 3, 6); p.r(gx + 1, by - h + 6, 3, 2, c); } if (season === 0) p.r(gx - 1, by - h - 1, 2, 2, '#f088a8'); p.outline('#1f3a38');
    }
    return p.c;
  }
  function drawRes(type, v, season) {
    const p = new P(20, 20);
    if (type === 1) { blob(p, [[10, 13, 5.5], [6.5, 14, 3.5], [13.5, 14, 3.5]], LEAF.oak[season === 3 ? 3 : season === 2 ? 2 : 1], 31 + v); if (season !== 3) for (let k = 0; k < 6; k++) p.r(5 + hash2(k, v, 8) * 9, 10 + hash2(k, v, 6) * 6, 2, 2, '#d83c5c').d(5 + hash2(k, v, 8) * 9, 10 + hash2(k, v, 6) * 6, '#ff98a8'); return p.outline('#1f3a38').c; }
    const c = type === 2 ? '#a09ca8' : type === 3 ? '#8c7c84' : '#55505f', gem = type === 3 ? ['#f0a048', '#ffdc90'] : type === 4 ? ['#26222e', '#6c6880'] : null;
    const rock = (x, y, w, h) => { for (let j = 0; j < h; j++) { const k = j === 0 ? 2 : j === 1 ? 1 : 0; p.r(x + k, y + j, w - 2 * k, 1, j < h * .4 ? lt(c, .28) : j < h * .75 ? c : dk(c, .28)).r(x + w - k - 2, y + j, 2, 1, dk(c, .25)); } };
    if (v) { rock(3, 8, 9, 8); rock(10, 11, 7, 6); } else { rock(7, 6, 10, 9); rock(2, 11, 8, 6); }
    if (gem) for (let k = 0; k < 6; k++) { const x = 5 + Math.floor(hash2(k, v, 12) * 10), y = 9 + Math.floor(hash2(k, v, 14) * 6); p.r(x, y, 2, 2, gem[0]).d(x, y, gem[1]); }
    if (season === 3) p.r(v ? 5 : 9, v ? 8 : 6, 6, 2, '#fff');
    return p.outline().c;
  }

  /* ---------- construções ---------- */
  // Cada função desenha em coordenadas 0..32 (ou 0..48) na largura, com o chão em y = 0 e a altura negativa.
  const HOUSE = [
    (p, g) => { const c = '#c89a6c'; p.line(13, -33, 18, -26, '#5a4034').line(19, -33, 14, -26, '#5a4034'); p.tri(16, -29, 13, 26, c); for (let k = 0; k < 4; k++) p.r(8 + k * 5, -9 - (k % 2) * 4, 3, 2, dk(c, .22)); p.r(6, -8, 20, 2, g).tri(16, -15, 4, 12, '#3a2430', '#4a3038'); p.r(16, -14, 1, 11, '#5a3a30'); p.lights.push([14, -7, 4, 4]); },
    (p, g) => { p.wall(6, -15, 20, 12, '#c48a5c', 'spot'); p.ell(16, -15, 14, 14, (u, v, x, y) => v > .12 ? null : (y % 3 === 0 ? '#a87c3c' : hash2(x, y, 4) > .75 ? '#eccb78' : u < -.35 ? '#e2bc64' : u > .5 ? '#a87c3c' : '#cfa44e')); p.r(3, -14, 26, 1, '#7c5630').r(14, -30, 4, 3, '#a87c3c'); p.door(13, -12, 6, 9, '#5c3426'); p.r(8, -10, 2, 2, g).r(22, -10, 2, 2, g); },
    (p, g) => { const c = '#dcae78'; p.wall(3, -20, 26, 17, c, 'spot').r(3, -25, 26, 6, lt(c, .35)).r(5, -24, 22, 4, dk(c, .08)); p.wall(15, -32, 12, 10, c, 'spot').r(15, -34, 12, 3, lt(c, .4)); for (let i = 0; i < 5; i++) p.r(5 + i * 5, -18, 2, 1, '#7a5034'); p.door(7, -13, 5, 10); p.win(19, -14, 4, 4); p.win(19, -29, 4, 4); p.r(5, -16, 9, 2, g).r(5, -14, 9, 1, dk(g, .3)); },
    (p, g) => { p.wall(3, -17, 26, 14, '#f0e4cc'); p.roof(0, -29, 32, 13, g === '#4a4a60' ? g : mix(g, '#c86444', .45), 5); p.columns(4, -16, 24, 12, 4); p.door(13, -12, 6, 9); p.r(2, -3, 28, 2, '#d8c8ac'); p.lights.push([8, -11, 3, 4], [21, -11, 3, 4]); },
    (p, g) => { const c = '#f0dcb4', t = '#6b4430'; p.stack(22, -38, 4, 10, '#8c7c84'); p.wall(4, -18, 24, 15, c); p.r(4, -18, 24, 2, t).r(4, -18, 2, 15, t).r(26, -18, 2, 15, t).r(4, -10, 24, 1, t).r(11, -18, 1, 15, t).r(20, -18, 1, 15, t).line(5, -11, 10, -16, t); p.roof(1, -35, 30, 18, mix(g, '#a05a38', .3), 6); p.door(13, -12, 6, 9); p.win(6, -8, 3, 4, t); p.win(22, -8, 3, 4, t); },
    (p, g) => { const c = '#f2cf9c'; p.stack(5, -42, 4, 9, '#a86450'); p.wall(4, -25, 24, 22, c); p.r(3, -15, 26, 1, dk(c, .3)); p.roof(2, -38, 28, 14, mix(g, '#b85c3c', .25), 5); for (const x of [7, 14, 21]) { p.win(x, -23, 4, 5, '#fff4dc'); p.r(x - 2, -23, 1, 5, g).r(x + 5, -23, 1, 5, g); } p.win(7, -12, 4, 5, '#fff4dc'); p.win(21, -12, 4, 5, '#fff4dc'); p.door(14, -12, 5, 9); p.r(6, -6, 6, 1, '#4a9444').r(7, -7, 1, 1, '#f07890').r(10, -7, 1, 1, '#f8d060'); },
    (p, g) => { const c = '#b4624c'; p.stack(5, -45, 4, 12, '#8a4a3c'); p.stack(23, -43, 4, 10, '#8a4a3c'); p.wall(3, -30, 26, 27, c, 'brick'); p.roof(1, -40, 30, 11, mix(g, '#4c4a60', .5), 4); for (const y of [-27, -18]) for (const x of [6, 14, 22]) p.win(x, y, 4, 5, '#f0e0cc'); p.win(6, -10, 4, 5, '#f0e0cc'); p.win(22, -10, 4, 5, '#f0e0cc'); p.door(14, -11, 5, 8, dk(g, .1)); },
    (p, g) => { const c = '#d8cfc4'; p.r(19, -58, 7, 6, '#a88468').r(19, -58, 7, 1, '#caa888'); p.wall(3, -52, 26, 49, c).r(3, -55, 26, 4, lt(c, .5)); for (let y = -48; y < -12; y += 9) { for (const x of [6, 13, 22]) p.win(x, y, x === 13 ? 6 : 4, 5, '#9c9490'); p.r(12, y + 6, 8, 2, g); } p.r(9, -11, 14, 2, g); p.door(13, -9, 6, 6, '#4c6880'); },
    (p, g) => { const c = '#7cb8c8'; p.wall(5, -58, 22, 55, c); for (let y = -55; y < -8; y += 7) { p.r(5, y, 22, 4, '#3c7c9c').r(5, y, 22, 1, '#c4f0f4').r(9, y + 1, 2, 3, '#8cd4e0').r(18, y + 1, 2, 3, '#8cd4e0'); p.lights.push([7, y + 1, 4, 3], [15, y + 1, 3, 3], [21, y + 1, 4, 3]); const s = (y / 7 | 0) % 2 ? 3 : 20; p.r(s, y + 4, 9, 2, '#f0f4ec').r(s, y + 2, 9, 2, '#4ca850').r(s + 2, y + 1, 2, 1, '#8cd464').r(s + 6, y + 1, 2, 1, '#8cd464'); } p.r(6, -62, 20, 4, '#4ca850').r(9, -64, 5, 2, '#78c858').r(18, -65, 5, 3, '#78c858').r(5, -59, 22, 2, g); p.door(13, -9, 6, 6, '#c8f0f4'); },
    (p, g) => { const c = '#e8ecf4'; p.ell(16, -14, 15, 19, (u, v, x, y) => v > .25 ? null : (u + v < -1.05 ? '#f0ffff' : x % 7 === 2 || y % 7 === 3 ? '#b8e4ec' : u < -.2 ? '#8cd4e4' : u > .5 ? '#4c94b4' : '#6cbcd4')); p.r(9, -18, 6, 6, '#58b060').r(17, -20, 5, 8, '#48a054').r(18, -22, 3, 2, '#88d068'); p.wall(0, -11, 32, 8, c); p.r(0, -8, 32, 2, g).r(0, -8, 32, 1, lt(g, .5)); p.door(13, -9, 6, 6, '#a0ecf4'); p.r(15, -38, 2, 5, c).r(14, -39, 4, 2, g); p.lights.push([4, -8, 24, 1], [8, -22, 4, 4], [20, -24, 4, 4], [14, -39, 4, 2]); },
  ];
  const CENTER = [
    p => { for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; p.r(16 + Math.cos(a) * 10 - 2, -13 + Math.sin(a) * 7, 4, 3, k % 2 ? '#a8a0ac' : '#8c8494').r(16 + Math.cos(a) * 10 - 2, -13 + Math.sin(a) * 7, 4, 1, '#ccc4d0'); } p.ell(16, -12, 7, 4, '#4a3038'); p.line(10, -11, 22, -15, '#8a5434', 3).line(11, -16, 21, -10, '#a0643c', 3); p.r(1, -7, 8, 3, '#8a5434').r(1, -7, 2, 3, '#d4a070').r(24, -22, 7, 3, '#8a5434').r(24, -22, 2, 3, '#d4a070'); },
    (p, g) => { CENTER[0](p); p.wall(13, -46, 7, 26, '#a0643c'); p.r(9, -46, 15, 4, g).r(9, -46, 15, 1, lt(g, .4)).r(14, -43, 2, 2, '#fff').r(17, -43, 2, 2, '#fff').r(14, -38, 5, 2, '#d8483c').r(13, -34, 7, 2, g).r(14, -31, 2, 2, '#f0d060').r(17, -31, 2, 2, '#f0d060').r(14, -27, 5, 1, INK).r(15, -50, 3, 4, '#f0d060'); },
    (p, g) => { const c = '#d8a870'; p.wall(0, -20, 32, 18, c, 'spot').r(0, -23, 32, 4, lt(c, .35)); p.wall(5, -34, 22, 13, c, 'spot').r(5, -37, 22, 4, lt(c, .35)); for (let i = 0; i < 6; i++) p.r(11, -2 - i * 3, 10, 2, i % 2 ? '#f0d4a0' : '#c89c64'); p.door(13, -31, 6, 10); p.win(7, -31, 3, 4); p.win(22, -31, 3, 4); p.r(2, -17, 5, 8, g).r(25, -17, 5, 8, g); p.flag(15, -50, g, 14); },
    (p, g) => { for (let i = 0; i < 3; i++) p.r(i, -3 - i * 2, 32 - 2 * i, 2, i % 2 ? '#fff6e4' : '#d4c4a8'); p.r(4, -26, 24, 18, '#b8a894').columns(3, -26, 26, 18, 6); p.tri(16, -38, 16, 9, '#f0e4cc').r(0, -29, 32, 3, '#fff6e4').r(0, -27, 32, 1, g); p.ell(16, -32, 3, 2.5, g); p.flag(15, -50, g, 13); p.lights.push([10, -20, 3, 8], [19, -20, 3, 8]); },
    (p, g) => { const c = '#a8a4b4'; for (const x of [0, 24]) { p.wall(x, -38, 8, 36, c, 'stone'); for (let i = 0; i < 3; i++) p.r(x + i * 3, -41, 2, 3, c); p.win(x + 3, -32, 2, 5); p.tri(x + 4, -50, 5, 9, g); } p.wall(7, -28, 18, 26, c, 'stone'); for (let i = 0; i < 5; i++) p.r(8 + i * 4, -31, 2, 3, c); p.wall(11, -40, 10, 12, c, 'stone'); p.win(14, -37, 4, 5); p.door(12, -14, 8, 12, '#5c3c2c'); p.flag(16, -54, g, 13); },
    (p, g) => { const c = '#f4e0b8'; p.wall(0, -28, 32, 26, c); p.roof(0, -38, 32, 11, g, 3); for (const y of [-25, -14]) for (const x of [3, 9, 20, 26]) p.win(x, y, 3, 6, '#fff8e8'); p.columns(12, -22, 9, 19, 3); p.tri(16, -32, 7, 8, '#fff0d0'); p.door(14, -11, 4, 8); p.ell(16, -41, 5, 6, (u, v) => v > .3 ? null : u < 0 ? lt(g, .3) : g); p.r(15, -51, 2, 5, '#f0d060'); },
    (p, g) => { const c = '#c88058'; p.wall(0, -26, 32, 24, c, 'brick'); p.roof(0, -33, 32, 8, '#54607c', 3); p.wall(11, -50, 10, 46, lt(c, .12), 'brick'); p.ell(16, -42, 4, 4, '#fff8e0').r(16, -45, 1, 4, INK).r(16, -42, 3, 1, INK); p.tri(16, -61, 7, 11, g); for (const x of [3, 25]) for (const y of [-22, -13]) p.win(x, y, 4, 6, '#f8ecd8'); p.door(13, -12, 6, 10, dk(g, .2)); p.lights.push([13, -45, 6, 6]); },
    (p, g) => { const c = '#dcd8dc'; p.wall(8, -60, 16, 58, c); for (let y = -56; y < -16; y += 6) { p.r(9, y, 13, 3, '#4c7898').r(9, y, 13, 1, '#a0d0e4'); p.lights.push([10, y, 4, 3], [17, y, 3, 3]); } p.wall(0, -16, 32, 14, lt(c, .3)); p.r(0, -17, 32, 2, g); for (let x = 3; x < 30; x += 6) p.win(x, -12, 3, 6, '#b0acb0'); p.r(8, -62, 16, 3, g); p.flag(16, -74, g, 12); },
    (p, g) => { p.ell(16, -30, 11, 29, (u, v, x, y) => y % 6 === 0 ? '#e8f8fc' : (x + y) % 9 === 0 ? '#b0ecf4' : u < -.4 ? '#8cd4e4' : u > .45 ? '#2c6488' : '#4c98b8'); p.r(3, -8, 26, 6, '#f0f4f8').r(3, -8, 26, 2, g); p.r(6, -24, 20, 3, '#4ca850').r(8, -44, 16, 2, '#4ca850'); p.door(13, -8, 6, 6, '#b8f4f8'); p.r(15, -66, 2, 8, '#f0f4f8'); for (let y = -50; y < -12; y += 6) p.lights.push([11, y, 3, 3], [18, y, 3, 3]); },
    (p, g) => { for (let j = 0; j < 72; j++) { const w = 3 + (j / 72) ** 2 * 12; p.r(16 - w, -74 + j, w * 2, 1, '#e8ecf8').r(16 - w, -74 + j, 2, 1, '#fff').r(16 + w - 3, -74 + j, 3, 1, '#a8a8cc').r(15, -74 + j, 2, 1, j % 8 < 5 ? lt(g, .4) : g); } for (const [y, w] of [[-54, 11], [-36, 14]]) p.ell(16, y, w, 3, (u, v) => v < -.2 ? lt(g, .6) : g); p.ell(16, -78, 4, 4, u => u < 0 ? '#f4ffff' : '#8ce8f4'); p.r(1, -5, 30, 3, '#c4c8dc'); p.lights.push([14, -80, 4, 4], [15, -70, 2, 60], [6, -54, 20, 2], [3, -36, 26, 2]); },
  ];
  const TYPE = {
    // Plantação e jardim prontos são chão; estas versões servem às obras e ao entulho
    farm(p, lv, g) { p.x.drawImage(groundBld('farm', lv, 1, g), 0, -32); },
    park(p, lv, g) { p.x.drawImage(groundBld('park', lv, 1, g), 0, -32); },
    temple(p, lv, g) {
      if (lv < 2) { for (const [x, y, h] of [[4, -18, 12], [11, -23, 14], [20, -23, 13], [26, -17, 13], [6, -5, 9], [23, -4, 9]]) p.wall(x, y - h + 4, 5, h, '#a8a4b4', 'stone'); p.r(10, -34, 16, 4, '#b8b4c4').r(10, -34, 16, 1, '#dcd8e4'); p.r(13, -11, 7, 4, '#8c8898').r(14, -13, 5, 2, g); p.lights.push([14, -13, 5, 2]); }
      else if (lv === 2) { const c = '#d4a468'; for (let i = 0; i < 4; i++) p.wall(i * 4, -11 - i * 8, 32 - i * 8, 9, c, 'spot').r(i * 4, -12 - i * 8, 32 - i * 8, 2, lt(c, .4)); for (let i = 0; i < 11; i++) p.r(13, -3 - i * 3, 6, 2, i % 2 ? '#f0d4a0' : '#b88850'); p.r(13, -40, 6, 4, g); p.lights.push([14, -39, 4, 3]); }
      else if (lv === 3) { p.r(0, -4, 32, 2, '#fff6e4').r(1, -6, 30, 2, '#d4c4a8').r(4, -24, 24, 18, g).r(4, -24, 24, 18, dk(g, .45)).columns(2, -24, 28, 18, 5).r(0, -27, 32, 3, '#fff6e4').tri(16, -36, 16, 9, '#f4e8d0').ell(16, -30, 2.5, 2.5, '#f0c84c'); p.lights.push([14, -16, 4, 8]); }
      else if (lv < 7) { const c = lv === 4 ? '#b4b0bc' : lv === 5 ? '#e8dcc8' : '#d0c0b4'; p.wall(3, -22, 26, 20, c, 'stone'); p.roof(1, -34, 30, 13, mix(g, '#54607c', .35), 4); p.wall(11, -44, 10, 42, lt(c, .15), 'stone'); p.tri(16, -60, 7, 17, mix(g, '#54607c', .2)); p.r(15, -66, 2, 7, '#f0c84c').r(13, -64, 6, 2, '#f0c84c'); p.ell(16, -33, 3, 3, '#f090a8').ell(16, -33, 1.5, 1.5, '#8cd4e8'); p.lights.push([14, -35, 4, 4]); p.win(5, -17, 3, 8, '#8c8494'); p.win(24, -17, 3, 8, '#8c8494'); p.door(13, -13, 6, 11); }
      else if (lv < 9) { for (let k = 0; k < 4; k++) p.ell(6 + k * 7, -4, 8, 34 - Math.abs(1.5 - k) * 8, (u, v) => v > 0 ? null : u < -.3 ? '#fff' : u > .4 ? '#b4b8cc' : '#e4e8f0'); p.r(0, -6, 32, 4, '#c8ccd8').r(0, -7, 32, 1, g); p.door(12, -11, 8, 8, '#f8dc90'); p.lights.push([12, -11, 8, 8]); }
      else { // santuário de luz: três cristais num pedestal. À noite brilha só o miolo, dentro do contorno
        const cr = (x, h, w) => { for (let j = 0; j < h; j++) { const W = Math.max(1, Math.min(w, Math.ceil((j + 1) * w / (w * 1.8)), w - Math.floor(Math.max(0, j - h * .45) / (h * .55) * 1.5))), y = -8 - h + j; p.r(x - W, y, W, 1, lt(g, .7)).r(x, y, W, 1, lt(g, .22)); if (W > 2) p.d(x - W, y, lt(g, .45)).d(x + W - 1, y, dk(g, .12)); } p.r(x - 1, -8 - h + 3, 1, h - 3, '#fff'); p.lights.push([x - 1, -8 - h + 4, 2, h - 7]); };
        cr(7, 24, 4); cr(25, 28, 4); cr(16, 50, 6); p.r(3, -9, 26, 3, '#eef0fa').r(1, -6, 30, 4, '#d8dcec').r(1, -3, 30, 1, '#a8aec8').r(3, -7, 26, 1, g); p.lights.push([5, -5, 4, 1], [14, -5, 4, 1], [23, -5, 4, 1]); }
    },
    school(p, lv, g) {
      if (lv < 3) { HOUSE[2](p, g); p.r(4, -11, 1, 1, g); p.r(9, -34, 8, 5, '#f8ecc8').r(8, -34, 2, 5, '#d4b47c').r(16, -34, 2, 5, '#d4b47c').r(11, -32, 4, 1, '#6c5040'); }
      else if (lv === 3) { p.wall(2, -22, 28, 20, '#ecdcc0'); p.columns(3, -20, 26, 17, 5); p.roof(0, -30, 32, 9, '#4c7cb0', 4); p.ell(16, -33, 5, 5, '#f0e4cc').r(15, -36, 2, 5, '#4c7cb0'); p.lights.push([10, -14, 4, 6], [19, -14, 4, 6]); }
      else if (lv < 7) { const c = lv < 6 ? '#dcc8a4' : '#b8705c'; p.wall(1, -24, 30, 22, c, lv < 6 ? 'stone' : 'brick'); p.roof(0, -34, 32, 11, '#446894', 5); p.wall(12, -42, 8, 38, lt(c, .15)); p.ell(16, -42, 6, 7, (u, v) => v > .2 ? null : u < 0 ? '#7cacd4' : '#446894'); for (const x of [3, 8, 22, 27]) p.win(x - (x > 20 ? 1 : 0), -19, 3, 7, '#fff4dc'); p.win(14, -31, 4, 5, '#fff4dc'); p.door(13, -11, 6, 9, '#4c3428'); p.r(5, -8, 6, 4, g).r(21, -8, 6, 4, g); }
      else if (lv < 9) { const c = '#e4e8ec'; p.wall(0, -24, 32, 22, c); p.r(0, -20, 32, 6, '#3c6c94').r(0, -20, 32, 1, '#a0d4ec').r(0, -11, 32, 1, g).r(0, -26, 32, 3, '#b8c0cc'); p.r(22, -34, 2, 8, '#9098a8').ell(22, -37, 7, 5, (u, v) => u + v < -.2 ? '#fff' : '#b8c0cc').d(20, -38, '#e84c4c'); p.r(4, -31, 8, 5, '#98a0b0'); p.door(13, -10, 6, 8, '#78c4dc'); for (let x = 2; x < 30; x += 6) p.lights.push([x, -19, 4, 4]); }
      else { p.wall(3, -16, 26, 14, '#dce0ec'); p.r(3, -12, 26, 2, g); p.ell(16, -18, 13, 16, (u, v, x) => v > .1 ? null : x > 16 && x < 21 ? '#1c2444' : u < -.3 ? '#fff' : u > .5 ? '#a4a8c4' : '#d4d8e8'); p.line(18, -30, 25, -40, '#8c94b0', 3); p.door(13, -9, 6, 7, '#a0ecf4'); p.lights.push([4, -12, 24, 2], [17, -32, 3, 12]); }
    },
    barracks(p, lv, g) {
      if (lv < 4) { const c = '#9c6840'; for (let i = 0; i < 8; i++) p.r(i * 4, -13, 3, 11, i % 2 ? c : dk(c, .12)).r(i * 4 + 1, -15, 1, 2, lt(c, .2)); p.r(0, -9, 32, 1, dk(c, .4)); p.r(9, -32, 2, 30, dk(c, .2)).r(21, -32, 2, 30, dk(c, .2)).line(10, -14, 21, -26, dk(c, .3)); p.wall(6, -36, 20, 8, c, 'plank'); p.roof(4, -45, 24, 8, mix(g, '#a87c3c', .3), 6, 'thatch'); p.flag(16, -56, g, 12); p.lights.push([14, -35, 3, 3]); }
      else if (lv < 7) { const c = '#a09cac'; p.wall(0, -16, 32, 14, c, 'stone'); for (let i = 0; i < 8; i++) p.r(i * 4, -19, 3, 3, c); p.wall(9, -44, 14, 42, lt(c, .08), 'stone'); for (let i = 0; i < 4; i++) p.r(8 + i * 4.5, -48, 3, 4, c); p.win(14, -38, 4, 6); p.win(14, -26, 4, 5); p.door(12, -13, 8, 11, '#5c3c2c'); p.r(10, -22, 3, 7, g).r(19, -22, 3, 7, g); p.flag(16, -60, g, 13); }
      else { const c = lv < 9 ? '#7c8464' : '#9ca4c0'; p.wall(0, -18, 32, 16, c); p.r(0, -20, 32, 3, lt(c, .25)).r(3, -14, 26, 3, '#2c3440'); for (let i = 0; i < 5; i++) p.r(2 + i * 6, -7, 3, 5, i % 2 ? '#e8c040' : INK); p.r(15, -30, 2, 10, '#8c8c98').ell(16, -33, 8, 5, (u, v) => u + v < -.2 ? '#f0f0f4' : '#a8acb8'); p.r(25, -28, 3, 9, g); p.lights.push([4, -14, 4, 3], [14, -14, 4, 3], [24, -14, 4, 3]); if (lv === 9) p.ell(16, -33, 4, 4, lt(g, .5)); }
    },
    lodge(p, lv, g) {
      const c = lv < 4 ? '#a06c40' : '#8c5c3c', horn = (x, y) => p.r(x - 4, y - 3, 1, 4, '#f0e4c8').r(x + 4, y - 3, 1, 4, '#f0e4c8').r(x - 4, y, 9, 1, '#f0e4c8').r(x - 6, y - 4, 2, 1, '#f0e4c8').r(x + 5, y - 4, 2, 1, '#f0e4c8').r(x - 1, y, 3, 3, '#a87848');
      if (lv < 2) { p.tri(12, -27, 11, 24, '#b88458'); p.tri(12, -14, 4, 11, '#3a2430', '#4a3038'); p.r(5, -8, 14, 2, g); p.r(23, -20, 1, 18, '#7c5434').r(31, -20, 1, 18, '#7c5434').r(22, -20, 10, 1, '#7c5434'); p.r(24, -18, 6, 10, '#d8a878').r(25, -17, 4, 8, '#c08c5c').r(24, -8, 2, 2, '#d8a878').r(28, -8, 2, 2, '#d8a878'); horn(12, -27); p.lights.push([10, -9, 4, 4]); }
      else if (lv < 7) { p.wall(3, -17, 24, 15, c, 'plank'); p.roof(0, -32, 30, 16, mix(g, '#6c4c30', .6), 6, lv < 4 ? 'thatch' : undefined); p.door(11, -12, 7, 10, '#4c3024'); p.win(5, -12, 4, 4); p.win(21, -12, 4, 4); horn(14, -19); p.r(28, -14, 4, 11, '#d8a878').r(27, -15, 6, 1, '#7c5434'); }
      else { p.wall(2, -18, 28, 16, '#8ca878'); p.r(0, -21, 32, 4, '#5c7c50').r(0, -21, 32, 1, '#a0c488'); p.r(4, -15, 9, 5, '#a8dce8').r(19, -15, 9, 5, '#a8dce8'); p.door(13, -12, 6, 10, '#4c6048'); p.r(24, -36, 2, 15, '#8c8c98').ell(25, -38, 4, 3, '#e8ecf0'); horn(10, -24); p.lights.push([5, -14, 7, 3], [20, -14, 7, 3]); }
    },
    camp(p, lv, g) {
      const tent = (x, y, c) => { p.tri(x, y - 15, 9, 14, c); p.tri(x, y - 8, 3, 7, '#3a2430', '#4a3038'); }, dummy = x => p.r(x, -13, 2, 11, '#8a5c38').r(x - 3, -10, 8, 2, '#8a5c38').ell(x + 1, -15, 2.5, 2.5, '#e0c078');
      if (lv < 4) { p.r(0, -24, 32, 22, '#c8a070').r(1, -23, 30, 1, '#dcb888'); tent(9, -12, lv < 2 ? '#b88458' : mix(g, '#f0e0c0', .45)); tent(23, -14, '#d8b080'); dummy(6); dummy(25); p.r(13, -10, 6, 1, '#7c5434'); for (const x of [13, 15, 17]) p.r(x, -17, 1, 14, '#a88458').d(x, -18, '#d8dce8'); p.flag(16, -42, g, 12); }
      else if (lv < 7) { const c = lv < 6 ? '#b0a090' : '#a85c48'; p.wall(0, -20, 32, 18, c, lv < 6 ? 'stone' : 'brick'); p.roof(0, -29, 32, 10, '#54506c', 4); p.door(12, -14, 8, 12, '#4c3428'); for (const x of [3, 24]) p.win(x, -15, 4, 6); p.r(8, -18, 3, 9, g).r(21, -18, 3, 9, g); p.flag(16, -46, g, 13); p.r(2, -4, 8, 2, '#3c3844').r(1, -5, 4, 3, '#54505c').ell(8, -2, 2, 2, '#7c5434'); }
      else { const c = lv < 9 ? '#788060' : '#98a0bc'; p.ell(16, -6, 16, 18, (u, v) => v > 0 ? null : u < -.4 ? lt(c, .3) : u > .5 ? dk(c, .25) : c); p.r(0, -7, 32, 5, dk(c, .2)).r(8, -15, 16, 13, '#2c3440'); p.r(10, -8, 12, 4, '#8c9470').r(13, -11, 6, 3, '#a0a884').r(18, -10, 8, 1, '#a0a884').r(10, -5, 12, 2, INK); p.r(27, -36, 1, 30, '#9098a8').d(27, -37, '#f04040'); p.flag(4, -32, g, 12); p.lights.push([9, -15, 14, 2], [27, -37, 1, 1]); }
    },
    fort(p, lv, g) {
      if (lv < 2) { const c = '#a87444'; for (let i = 0; i < 8; i++) { const h = 17 + (i * 5 % 4); p.r(i * 4, -h, 3, h - 2, i % 2 ? c : dk(c, .15)).r(i * 4, -h, 1, h - 2, lt(c, .25)).d(i * 4 + 1, -h - 1, lt(c, .3)); } p.r(0, -12, 32, 2, dk(c, .4)).r(0, -6, 32, 2, dk(c, .4)); p.flag(16, -34, g, 10); }
      else if (lv < 7) { const c = lv === 2 ? '#d0a070' : lv < 5 ? '#a8a4b0' : '#c0a890', t = lv === 2 ? 'spot' : 'stone'; p.wall(0, -20, 32, 18, c, t); for (let i = 0; i < 6; i++) p.r(i * 6, -23, 4, 3, c).r(i * 6, -23, 4, 1, lt(c, .35)); const h = lv < 4 ? 32 : 44; p.wall(10, -h, 12, h - 2, lt(c, .1), t); for (let i = 0; i < 3; i++) p.r(9 + i * 5, -h - 4, 3, 4, c); p.win(14, -h + 6, 3, 6); if (lv === 4) p.tri(16, -h - 14, 8, 11, g); if (lv > 4) p.r(1, -14, 8, 3, '#3c3844').r(23, -14, 8, 3, '#3c3844'); p.r(13, -15, 6, 8, g); p.flag(16, -h - (lv === 4 ? 24 : 16), g, 10); p.lights.push([14, -h + 6, 3, 5]); }
      else if (lv < 9) { const c = '#98988c'; p.ell(16, -4, 16, 14, (u, v) => v > 0 ? null : v < -.6 ? lt(c, .3) : u > .4 ? dk(c, .2) : c); p.r(0, -5, 32, 3, dk(c, .25)).r(5, -10, 22, 2, '#24202c'); p.line(17, -17, 27, -31, '#4c5060', 3).line(12, -17, 20, -31, '#5c6070', 2); p.r(10, -20, 10, 5, '#6c7080'); p.r(2, -8, 2, 4, g).r(28, -8, 2, 4, g); if (lv === 8) p.lights.push([6, -10, 20, 1]); }
      else { p.r(5, -6, 22, 4, '#c8ccdc').r(12, -26, 8, 21, '#dce0f0').r(18, -26, 2, 21, '#a0a4c0'); p.ell(16, -32, 9, 9, (u, v) => u * u + v * v > .62 ? lt(g, .4) : u + v < -.5 ? '#f0ffff' : '#90e0f4'); p.lights.push([12, -37, 8, 10], [11, -35, 10, 6], [13, -20, 6, 2]); }
    },
    bank(p, lv, g) {
      const coin = (x, y, r = 4) => p.ell(x, y, r, r, (u, v) => u + v < -.5 ? '#fff0a0' : u + v > .6 ? '#b88020' : '#f0c03c').r(x - .5, y - r / 2, 1, r, '#a06c18');
      if (lv < 6) { const c = lv < 4 ? '#e8d4a8' : '#d8ccc0'; p.wall(2, -22, 28, 20, c, 'stone'); p.columns(4, -20, 24, 16, 4); p.r(0, -25, 32, 4, lt(c, .3)).tri(16, -35, 15, 10, lt(c, .15)); coin(16, -29); p.door(13, -13, 6, 11, '#5c3c2c'); p.r(1, -4, 30, 2, dk(c, .12)); p.flag(16, -47, g, 12); p.lights.push([7, -14, 3, 5], [22, -14, 3, 5]); }
      else if (lv < 8) { const c = '#c8c0b8'; p.wall(1, -38, 30, 36, c, 'stone'); for (let y = -34; y < -14; y += 8) for (const x of [4, 11, 18, 25]) p.win(x, y, 3, 5, '#8c8488'); p.r(0, -41, 32, 4, lt(c, .4)); p.columns(6, -14, 20, 12, 4); coin(16, -46, 5); p.r(0, -15, 32, 2, g); }
      else { p.wall(8, -62, 16, 60, '#5cb0c0'); for (let y = -59; y < -8; y += 5) { p.r(8, y, 16, 2, y % 2 ? '#3c7c9c' : '#f0c850'); p.lights.push([10, y, 4, 2], [18, y, 3, 2]); } p.wall(1, -16, 30, 14, '#dce4ec'); p.r(1, -12, 30, 3, '#1c2444').r(3, -11, 5, 1, '#78f090').r(10, -11, 7, 1, '#f07878').r(20, -11, 8, 1, '#78f090'); coin(16, -67, 5); p.lights.push([3, -11, 26, 1]); }
    },
    market(p, lv, g) {
      const aw = (x, y, w, c) => { for (let i = 0; i < w; i += 4) p.r(x + i, y, Math.min(4, w - i), 6, i / 4 % 2 ? '#fff4dc' : c).r(x + i, y + 5, Math.min(4, w - i), 2, i / 4 % 2 ? '#d8c8ac' : dk(c, .25)); p.r(x, y, w, 1, lt(c, .4)); };
      if (lv < 6) { for (const [x, y, c] of [[0, -32, g], [15, -26, '#e0a03c'], [2, -14, '#5c9c5c']]) { p.r(x + 1, y + 6, 1, 10, '#6b4430').r(x + 14, y + 6, 1, 10, '#6b4430').r(x + 2, y + 10, 12, 5, '#a87448').r(x + 2, y + 10, 12, 1, '#d4a470'); for (let k = 0; k < 4; k++) p.r(x + 3 + k * 3, y + 8, 2, 2, ['#e8503c', '#f0c040', '#78b848', '#c070c0'][k]); aw(x, y, 16, c); } p.r(22, -7, 6, 5, '#a87448').r(22, -7, 6, 1, '#e8503c'); p.lights.push([4, -24, 8, 2], [19, -18, 8, 2]); }
      else { const c = lv < 8 ? '#e8d0ac' : '#d8e4f0'; p.wall(0, -27, 32, 25, c, lv < 7 ? 'brick' : ''); p.r(0, -30, 32, 4, lt(c, .4)); p.r(4, -37, 24, 8, g).r(4, -37, 24, 1, lt(g, .4)); for (let i = 0; i < 5; i++) p.r(6 + i * 4.4, -34, 3, 3, '#fff4c4'); aw(0, -16, 32, g); p.win(3, -8, 8, 5); p.win(21, -8, 8, 5); p.door(13, -9, 6, 7, '#5c88a0'); for (const x of [3, 10, 18, 25]) p.win(x, -24, 4, 5); p.lights.push([5, -35, 22, 5]); }
    },
    granary(p, lv, g) {
      if (lv < 6) { const c = '#c89058'; p.r(5, -6, 3, 4, '#6b4430').r(24, -6, 3, 4, '#6b4430').r(14, -6, 3, 4, '#6b4430'); p.wall(3, -22, 26, 17, c, 'log'); p.roof(0, -36, 32, 15, lv < 3 ? '#d4ac54' : mix(g, '#b86c3c', .5), 8, lv < 3 ? 'thatch' : 'tile'); p.door(13, -17, 6, 10, '#7a4a30'); p.ell(26, -5, 4, 4, '#e8cc8c').r(25, -9, 2, 1, '#8a5c38').ell(5, -4, 3, 3, '#e8cc8c'); }
      else { for (const [x, h] of [[2, 40], [17, 34]]) { p.wall(x, -h, 13, h - 2, '#c4ccd8'); for (let y = -h + 4; y < -4; y += 5) p.r(x, y, 13, 1, '#98a0b0'); p.ell(x + 6.5, -h, 6.5, 5, (u, v) => v > 0 ? null : u < 0 ? '#f0f4f8' : '#a8b0c0'); p.r(x, -h + 8, 13, 3, g); } p.r(13, -30, 6, 2, '#8c94a4'); }
    },
    lumber(p, lv, g) { const c = '#a87048'; p.wall(12, -18, 19, 16, c, 'plank'); p.roof(9, -30, 23, 13, mix(g, '#7c5434', .5), 4); p.r(16, -14, 11, 12, '#4a3038'); p.ell(21, -8, 5, 5, (u, v) => u * u + v * v < .12 ? '#6c6878' : '#dce0e8'); for (const [x, y] of [[0, -6], [4, -6], [2, -10], [8, -6]]) p.ell(x + 2.5, y + 2, 2.6, 2.6, '#d8a468').d(x + 2, y + 2, '#a06c3c').r(x, y + 4, 5, 1, '#7a4a30'); if (lv > 5) p.stack(27, -38, 3, 9, '#8c8494'); },
    quarry(p, lv, g) { p.ell(16, -13, 16, 12, '#8c8494').ell(16, -13, 13, 9, '#6c6478').ell(16, -11, 9, 6, '#544c60'); for (const [x, y] of [[3, -9], [9, -5], [23, -7]]) p.r(x, y, 7, 5, '#c0bccc').r(x, y, 7, 2, '#e4e0ec').r(x + 5, y + 2, 2, 3, '#908ca0'); p.line(22, -34, 22, -14, '#7a4e34', 2).line(10, -32, 23, -34, '#7a4e34', 2).r(10, -31, 1, 12, '#d4b47c').r(8, -19, 6, 4, '#c0bccc').r(8, -19, 6, 1, '#e4e0ec'); p.r(23, -36, 5, 3, g); },
    mine(p, lv, g) { p.ell(16, -9, 16, 25, (u, v, x, y) => v > .28 ? null : (hash2(x >> 2, y >> 1, 6) > .7 ? '#b09c94' : u + v < -.5 ? '#a89088' : u > .45 ? '#64545c' : '#88747c')); p.r(9, -18, 14, 16, '#1c1424').r(8, -20, 3, 18, '#8a5c38').r(21, -20, 3, 18, '#8a5c38').r(7, -22, 18, 4, '#a87448').r(7, -22, 18, 1, '#d4a470'); p.r(13, -2, 1, 2, '#8c8c98').r(18, -2, 1, 2, '#8c8c98').r(12, -10, 8, 5, '#6c7080').r(12, -12, 8, 2, '#f0a048').r(13, -5, 2, 2, INK).r(17, -5, 2, 2, INK); p.r(14, -25, 4, 3, g); p.lights.push([10, -16, 1, 2], [20, -16, 1, 2]); if (lv > 5) { p.line(25, -40, 28, -8, '#8c8c98', 2).line(25, -40, 21, -20, '#8c8c98').ell(25, -40, 4, 4, '#54586c'); } },
    monument(p, lv, g) { p.r(4, -5, 24, 3, '#b8b4c4').r(7, -8, 18, 3, '#d4d0dc'); if (lv < 5) { for (let j = 0; j < 34; j++) { const w = 3 + j / 34 * 2.5; p.r(16 - w, -42 + j, w * 2, 1, '#e8dcc0').r(16 - w, -42 + j, 2, 1, '#fff6e0').r(16 + w - 2, -42 + j, 2, 1, '#b4a484'); } p.tri(16, -47, 3, 5, '#f0c84c'); p.r(14, -24, 4, 1, g).r(14, -20, 4, 1, g).r(14, -16, 4, 1, g); } else if (lv < 9) { p.r(10, -16, 12, 8, '#b8b4c4').r(10, -16, 12, 1, '#e4e0ec').r(13, -13, 6, 3, '#f0c84c'); const c = lv < 7 ? '#5c9c88' : '#c88c48'; p.r(13, -26, 7, 10, c).r(13, -26, 2, 10, lt(c, .35)).ell(16.5, -30, 3, 3.5, c).r(20, -36, 2, 12, c).r(19, -40, 4, 4, '#f8d860').r(10, -25, 3, 6, dk(c, .2)); p.lights.push([19, -40, 4, 4]); } else { for (const [r, y] of [[12, -22], [8, -34], [4, -44]]) p.ell(16, y, r, 3.5, (u, v) => u * u + v * v > .5 ? (v < 0 ? lt(g, .6) : g) : null); p.ell(16, -30, 3, 3, '#fff'); p.lights.push([10, -20, 12, 1], [12, -32, 8, 1], [13, -33, 6, 6]); } },
    workshop(p, lv, g) {
      if (lv < 6) { p.stack(4, -40, 5, 14, '#9c6450'); p.wall(2, -20, 28, 18, '#c89870', 'stone'); p.roof(0, -32, 32, 13, mix(g, '#8c5c40', .4), 5); p.r(5, -13, 12, 11, '#3c2830').r(6, -6, 9, 4, '#e87c34').r(8, -7, 4, 2, '#f8d060'); p.win(21, -14, 5, 5); p.lights.push([6, -9, 9, 6]); p.ell(24, -5, 3.5, 2, '#6c6878').r(22, -6, 5, 1, '#a8a4b4'); }
      else { const c = lv < 8 ? '#a85c4c' : '#b8c4d4'; p.stack(3, -54, 5, 34, lv < 8 ? '#94504a' : '#8c98ac'); p.stack(11, -48, 5, 28, lv < 8 ? '#94504a' : '#8c98ac'); p.wall(0, -22, 32, 20, c, lv < 8 ? 'brick' : ''); for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) p.r(i * 8 + 8 - j - 1, -30 + j, j + 1, 1, j < 2 ? '#c0c8d4' : '#68748c').r(i * 8 + 7, -30 + j, 1, 1, '#a8dcec'); p.r(0, -22, 32, 2, g); for (const x of [3, 10, 25]) p.win(x, -17, 4, 6, '#d8ccc4'); p.r(16, -13, 7, 11, '#4c5468'); for (let y = -11; y < -3; y += 3) p.r(16, y, 7, 1, '#7c8498'); }
    },
    hospital(p, lv, g) { const c = '#f4f4f0'; p.wall(0, -24, 32, 22, c); p.wall(9, -38, 14, 36, '#fff'); p.r(0, -26, 32, 3, '#a8d0c8').r(9, -40, 14, 3, '#a8d0c8'); p.r(14, -36, 4, 10, '#3cac7c').r(11, -33, 10, 4, '#3cac7c'); for (const x of [2, 25]) for (const y of [-21, -12]) p.win(x, y, 4, 5, '#b8c8c8'); p.door(12, -12, 8, 10, '#7cbccc'); p.r(10, -15, 12, 2, g); p.lights.push([13, -35, 6, 8]); },
    coal(p, lv, g) { p.stack(3, -58, 7, 44, '#b4a8a8'); p.stack(13, -50, 7, 36, '#a49898'); p.r(3, -52, 7, 3, '#d8503c').r(13, -44, 7, 3, '#d8503c'); p.wall(0, -20, 26, 18, '#8c8890'); p.r(0, -22, 26, 3, '#b4b0b8').r(0, -14, 26, 2, g); for (const x of [3, 10, 17]) p.win(x, -10, 4, 5, '#5c5864'); p.ell(27, -3, 6, 7, (u, v, x, y) => v > .3 ? null : hash2(x, y, 3) > .7 ? '#6c6880' : '#2c2834'); },
    wind(p) { p.r(11, -5, 10, 3, '#a8acb8'); for (let j = 0; j < 46; j++) { const w = 1 + j / 46 * 1.6; p.r(16 - w, -50 + j, w * 2, 1, '#f0f4f8').r(16 + w - 1, -50 + j, 1, 1, '#b0b8c8'); } p.ell(16, -51, 3, 3, '#e0e4ec'); p.lights.push([15, -54, 2, 1]); p.rotor = [16, -51]; },
    nuclear(p, lv, g) { for (const x of [8, 23]) { for (let j = 0; j < 38; j++) { const q = (j - 10) / 28, w = 6 + q * q * 3.2; p.r(x - w, -40 + j, w * 2, 1, '#dcd8d8').r(x - w, -40 + j, 3, 1, '#f8f4f0').r(x + w - 3, -40 + j, 3, 1, '#a8a0ac'); } p.ell(x, -40, 7.4, 2, '#8c8494'); p.smoke.push([x, -41, 1]); } p.wall(8, -14, 16, 12, '#c8ccd4'); p.ell(16, -14, 7, 6, (u, v) => v > .1 ? null : u < 0 ? '#f0f0f4' : '#b4b8c4'); p.r(8, -9, 16, 2, g).r(14, -13, 4, 3, '#f0d040'); p.lights.push([10, -6, 3, 2], [19, -6, 3, 2]); },
    ranger(p, lv, g) { p.x.drawImage(Sprites.tree('pine', 3, 1, 0), -5, -36); p.x.drawImage(Sprites.tree('pine', 2, 1, 1), 15, -32); p.wall(8, -15, 17, 13, '#a06c44', 'log'); p.roof(5, -25, 23, 11, mix(g, '#4c7c50', .6), 5); p.door(14, -11, 5, 9); p.win(21, -11, 3, 4); },
    solar(p) { for (const y of [-26, -15, -4]) { p.r(3, y, 1, 3, '#78808c').r(27, y, 1, 3, '#78808c'); for (let j = 0; j < 8; j++) p.r(1 + (7 - j) * .5, y - 8 + j, 27, 1, j ? '#2c4c8c' : '#a8ccf0'); for (let x = 4; x < 28; x += 5) p.r(x, y - 8, 1, 8, '#7ca0d0'); p.r(1, y - 4, 29, 1, '#7ca0d0').line(8, y - 2, 13, y - 7, '#8cc0f0'); } },
    fusion(p, lv, g) { p.r(0, -6, 32, 4, '#b8c0d4').r(0, -6, 32, 1, '#f0f4fc'); p.ell(16, -18, 16, 11, (u, v) => { const q = u * u + v * v; return q < .16 ? null : v < -.3 ? '#f4f8ff' : v > .4 ? '#8c98b8' : '#c4cce0'; }); p.ell(16, -18, 6, 4, (u, v) => u * u + v * v < .4 ? '#ffffff' : '#8cf0ff'); for (const x of [2, 9, 21, 28]) p.r(x, -26 + Math.abs(x - 15) * .3, 3, 13, g); p.lights.push([11, -21, 10, 6]); },
    dock(p, lv, g) { const c = '#b07c50'; for (let x = 0; x < 32; x += 4) p.r(x, -22, 3, 18, c).r(x, -22, 3, 1, lt(c, .35)).r(x, -5, 3, 2, dk(c, .4)); p.wall(3, -28, 14, 14, lv > 5 ? '#a8bcc8' : '#c89468', 'plank'); p.roof(1, -37, 18, 10, mix(g, '#4c7c9c', .4), 3); p.door(8, -23, 5, 9); p.r(21, -30, 1, 14, '#6b4430').r(28, -30, 1, 14, '#6b4430').line(21, -29, 28, -27, '#d4c49c'); for (let k = 0; k < 3; k++) p.r(22 + k * 2, -27, 1, 4, '#8cb4d0'); p.ell(24, -9, 4, 3, '#a87448').r(21, -11, 7, 2, '#9cc8e0'); p.lights.push([4, -24, 2, 2]); },
    launch(p, lv, g) { p.ell(24, -14, 24, 12, '#8c90a4').ell(24, -15, 22, 10, '#b4b8cc').ell(24, -15, 13, 6, '#6c7088').ell(24, -15, 11, 4.6, '#484c60'); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; p.r(24 + Math.cos(a) * 19 - 1, -15 + Math.sin(a) * 8.5, 3, 2, k % 2 ? '#f0c840' : g); } p.r(36, -74, 2, 58, '#c85c44').r(42, -74, 2, 58, '#c85c44'); for (let y = -74; y < -18; y += 7) p.r(36, y, 8, 1, '#e88c6c').line(37, y + 6, 42, y + 1, '#a04434'); p.r(30, -54, 7, 2, '#e88c6c').r(30, -38, 7, 2, '#e88c6c'); p.wall(0, -12, 12, 10, '#e0e4ec'); p.r(0, -9, 12, 3, '#3c6c94').r(0, -13, 12, 2, g); p.lights.push([1, -9, 10, 3], [36, -75, 2, 2], [42, -75, 2, 2]); },
  };
  function groundBld(t, lv, season, g) { // plantações e jardins: ficam no chão
    const p = new P(32, 32);
    if (t === 'farm') {
      const soil = season === 3 ? '#9a8478' : '#8a5a3c'; p.r(1, 1, 30, 30, dk(soil, .3)).r(2, 2, 28, 28, soil);
      if (lv >= 8) { p.r(2, 4, 28, 24, '#b4dce0'); for (let x = 2; x < 30; x += 7) p.r(x, 4, 1, 24, '#f4ffff'); for (let y = 8; y < 26; y += 5) for (let x = 4; x < 28; x += 3) p.r(x, y, 2, 3, '#4ca850').d(x, y, season === 2 ? '#f0c040' : '#9cdc70'); p.r(2, 4, 28, 2, '#f4ffff').r(2, 26, 28, 2, '#7ca0a8'); return p.c; }
      for (let y = 4; y < 30; y += 5) { p.r(2, y + 3, 28, 1, dk(soil, .25)).r(2, y, 28, 1, lt(soil, .15)); for (let x = 4; x < 29; x += 3) { const j = hash2(x, y, 3) > .5 ? 1 : 0; if (season === 5) { if (hash2(x, y, 6) > .55) p.r(x, y + 1, 1, 2, '#c8a86c'); } else if (season === 0) p.r(x, y + 1, 1, 2, '#78c050'); else if (season === 1) p.r(x, y - 1 + j, 2, 4, '#4c9c44').d(x, y - 2 + j, '#94d45c'); else if (season === 2) p.r(x, y - 2 + j, 2, 5, '#d4a03c').d(x, y - 3 + j, '#f8dc78').d(x + 1, y - 2 + j, '#f8dc78'); else if (hash2(x, y, 5) > .4) p.r(x, y, 3, 1, '#f0f4f8'); } }
    } else {
      const gr = season === 3 ? '#e0e8f0' : season === 2 ? '#b8a850' : season === 5 ? '#a0ac84' : '#7cc058'; p.r(0, 0, 32, 32, gr); p.r(14, 0, 4, 32, '#e4cc9c').r(0, 14, 32, 4, '#e4cc9c'); p.ell(16, 16, 8, 7, '#e4cc9c').ell(16, 16, 6, 5, '#b4b0c0').ell(16, 16, 4.6, 3.6, '#5cacd8').ell(16, 15, 2, 1.5, '#c8f0fc');
      for (const [x, y] of [[4, 4], [24, 4], [4, 23], [24, 23]]) for (let k = 0; k < 6; k++) { const a = x + k % 3 * 2 - 1, b = y + (k / 3 | 0) * 3; if (season === 5) p.r(a, b, 2, 2, '#8c7c5c'); else if (season !== 3) p.r(a, b, 2, 2, ['#f07890', '#f8d860', '#d084e0', g][(k + x) % 4]).d(a, b + 2, '#3c8440'); else p.r(a, b, 2, 2, '#fff'); }
    }
    return p.c;
  }

  /* ---------- sociedades alternativas: o mesmo prédio, outra história ---------- */
  const TINT = { arcano: ['#8464d0', .2], relogio: ['#d09c44', .2], vapor: ['#a86430', .3], diesel: ['#4c4c44', .42], atomo: ['#78d8cc', .24], cyber: ['#1c1848', .64], solar: ['#f0f4c8', .16], bio: ['#6c9c38', .3], apoc: ['#8c5834', .42] };
  const root = p => PATHS[p]?.look || p;
  function restyle(p, path, t, lv, w) {
    if (PATHS[path].mix) { for (const q of PATHS[path].mix) restyle(p, q, t, lv, w); return; } // a fusão veste os dois estilos
    const [tc, ta] = TINT[path], x = p.x; x.globalCompositeOperation = 'source-atop'; x.globalAlpha = ta; x.fillStyle = tc; x.fillRect(-20, -120, 120, 160); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    const im = x.getImageData(0, 0, p.c.width, p.c.height).data, W = p.c.width, H = p.c.height, top = X => { const c = Math.round(X + p.ox); if (c < 0 || c >= W) return null; for (let y = 0; y < H; y++) if (im[(y * W + c) * 4 + 3] > 100) return y - p.oy; return null; };
    const T = X => top(X) ?? -10, gear = (cx, cy, r, c) => { for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; p.r(cx + Math.cos(a) * (r + .8) - 1, cy + Math.sin(a) * (r + .8) - 1, 2, 2, dk(c, .3)); } p.ell(cx, cy, r, r, (u, v) => u * u + v * v < .22 ? INK : u + v < -.2 ? lt(c, .4) : c); }, lamp = (a, b, c, d, col) => { p.r(a, b, c, d, col); p.lights.push([a, b, c, d, col]); }, flat = ['solar', 'quarry', 'launch', 'wind'].includes(t);
    if (path === 'vapor') { const br = '#d08c40'; if (!flat) { const q = T(w - 7); p.stack(w - 9, q - 9, 4, 11, '#9c5c38'); p.r(w - 9, q - 5, 4, 1, '#f0c060'); } p.r(1, -24, 2, 20, br).r(1, -24, 1, 20, lt(br, .4)).r(1, -24, 6, 2, br).r(0, -14, 4, 2, dk(br, .3)); gear(w - 6, -9, 4, br); gear(w - 12, -6, 2.6, '#b87038'); }
    else if (path === 'relogio') { const b = '#e0b050', q = T(w / 2); gear(6, -10, 5, b); gear(12, -5, 3, '#b87c3c'); gear(w - 6, -16, 3.6, '#c89040'); if (!flat) { p.ell(w / 2, q + 5, 4, 4, '#fff4d8').ell(w / 2, q + 5, 4, 4, (u, v) => u * u + v * v > .55 ? b : null).r(w / 2, q + 2, 1, 4, INK).r(w / 2, q + 5, 3, 1, INK); } }
    else if (path === 'diesel') { for (let i = 1; i < w; i += 4) p.r(i, -4, 2, 2, i % 8 < 4 ? '#d8a830' : '#2c2a28'); for (let i = 3; i < w; i += 5) p.d(i, -18, '#b8b4a4').d(i, -26, '#b8b4a4'); if (!flat) { const q = T(7); p.stack(5, q - 12, 5, 14, '#54504c'); const z = T(w - 6); p.r(w - 6, z - 10, 1, 11, '#8c8880'); lamp(w - 7, z - 12, 3, 2, '#ff5040'); } }
    else if (path === 'atomo') { p.r(0, -7, w, 2, '#f08878').r(0, -5, w, 1, '#fff'); if (!flat) { const X = w - 8, q = T(X); p.r(X, q - 9, 1, 10, '#e8ecf0'); for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4], [3, 3], [-3, 3], [3, -3], [-3, -3]]) p.line(X, q - 12, X + a, q - 12 + b, '#f8d050'); lamp(X - 1, q - 13, 3, 3, '#fff8c0'); } }
    else if (path === 'cyber') { const m = '#ff48c8', c = '#40f0ff', y = '#f8f050'; lamp(0, -5, w, 1, c); const h = Math.min(30, Math.max(12, -T(w - 4) - 14)); p.r(w - 5, -h - 9, 6, h, '#140f30'); for (let k = 0; k < h - 4; k += 5) lamp(w - 4, -h - 7 + k, 4, 3, k % 10 ? c : m); if (!flat) { for (let X = 4; X < w - 6; X++) { const q = top(X); if (q != null && q < -12) lamp(X, q + 1, 1, 1, m); } const q = T(8); p.r(8, q - 10, 1, 10, '#5c5880'); lamp(7, q - 11, 3, 1, '#ff3050'); } lamp(5, -16, 7, 4, (lv + t.length) % 2 ? y : m); }
    else if (path === 'solar') { const G1 = ['#3c9448', '#5cb850', '#94d860']; if (!flat) for (let X = 1; X < w - 1; X++) { const q = top(X); if (q == null || q > -10 || hash2(X, lv, 3) < .25) continue; const n = 2 + (hash2(X >> 1, 4, t.length) * 4 | 0); for (let j = 0; j < n; j++) p.d(X, q + j - 1, G1[(hash2(X, j, 6) * 3) | 0]); if (hash2(X, 8, t.length) > .9) p.r(X, q - 2, 2, 2, ['#f8d860', '#f890b0', '#fff'][X % 3]); } for (let k = 0; k < 9; k++) p.r(1 + (k % 2), -26 + k * 2.6, 2, 2, G1[k % 3]); p.r(w - 9, -14, 8, 5, '#2c5494').r(w - 9, -14, 8, 1, '#a8d0f0').r(w - 6, -14, 1, 5, '#7ca8d8'); }
    else if (path === 'bio') { const pod = (a, b, r) => { p.ell(a, b, r, r * 1.1, (u, v) => u + v < -.4 ? '#e8ffa0' : u + v > .5 ? '#588820' : '#a8e040'); p.lights.push([a - r * .6, b - r * .6, r * 1.2, r * 1.2, '#d0ff70']); }; pod(5, -9, 4); pod(w - 5, -17, 3); if (!flat) { pod(w / 2 - 5, T(w / 2 - 5) + 2, 4); pod(w / 2 + 6, T(w / 2 + 6) + 1, 3); } for (let k = 0; k < 3; k++) for (let j = 0; j < 18; j++) p.d(4 + k * (w - 10) / 2 + Math.sin(j * .5 + k) * 2, -3 - j, k % 2 ? '#8c4c98' : '#487820'); }
    else if (path === 'arcano') { const cr = (a, b, h) => { for (let j = 0; j < h; j++) { const q = 1 - Math.abs(j / (h - 1) * 2 - 1), k = Math.round(q * h * .3) + 1; p.r(a - k, b + j, k, 1, '#f0d8ff').r(a, b + j, k, 1, '#b070f0'); } p.lights.push([a - 2, b + h * .3, 4, h * .4, '#f0c8ff']); }; if (!flat) cr(w / 2, T(w / 2) - 15, 12); for (const [a, b] of [[4, -10], [4, -16], [w - 6, -10], [w - 6, -16]]) lamp(a, b, 2, 3, '#80f0ff'); cr(w - 3, -14, 9); }
    else if (path === 'apoc') { for (let k = 0; k < 6; k++) { const a = 2 + hash2(k, lv, t.length) * (w - 10), b = -5 - hash2(k, 3, t.length) * 24; if ((top(a + 3) ?? 0) < b) p.r(a, b, 6, 4, ['#b06838', '#7c8488', '#986040'][k % 3]).d(a, b, '#d8d4c8').d(a + 5, b + 3, '#d8d4c8'); } p.line(5, -15, 12, -8, '#8a6444', 2).line(12, -15, 5, -8, '#8a6444', 2); x.globalCompositeOperation = 'destination-out'; if (!flat) for (let k = 0; k < 5; k++) { const a = hash2(k, 9, t.length) * (w - 5), q = top(a); if (q != null && q < -16) x.fillRect(a | 0, q - 1, 3 + k % 3, 2 + (hash2(k, 2, lv) * 4 | 0)); } x.globalCompositeOperation = 'source-over'; p.r(w - 4, -24, 1, 22, '#6c5040').r(w - 10, -24, 6, 5, '#a83c30').r(w - 9, -20, 2, 2, '#a83c30'); }
  }
  const styled = (lv, path) => path && path !== 'classico' && lv >= PATHS[path].from ? path : '';

  const cache = new Map(), memo = (k, f) => { let v = cache.get(k); if (!v) cache.set(k, v = f()); return v; };
  const PAD = 6, HMAX = 92;
  function building(t, lv, govId, path) {
    const st = styled(lv, path);
    return memo(`b${t}${lv}${govId}${st}`, () => {
      const g = GOVS[govId].color, w = BLD[t].size * 16, p = new P(w + PAD * 2, HMAX, PAD, HMAX - 3);
      if (t === 'house') HOUSE[lv](p, g); else if (t === 'center') CENTER[lv](p, g); else TYPE[t](p, lv, g);
      if (st) restyle(p, st, t, lv, w);
      p.outline(); return { c: p.c, lights: p.lights, smoke: p.smoke, rotor: p.rotor, w };
    });
  }
  // Versões "em obra" e "em ruínas"
  function staged(t, lv, gov, stage, path) {
    return memo(`s${t}${lv}${gov}${stage}${styled(lv, path)}`, () => {
      const b = building(t, lv, gov, path), p = new P(b.c.width, HMAX, PAD, HMAX - 3), w = b.w;
      if (stage === 'gone') { const pal = lv < 2 ? ['#a87c4c', '#7c5838', '#c8a068'] : lv < 5 ? ['#b8a888', '#8c7c6c', '#8a5c3c'] : ['#a09ca8', '#706878', '#a86450']; p.ell(w / 2, -9, w / 2 - 1, 8, 'rgba(70,52,60,.55)'); for (let k = 0; k < w; k++) { const a = hash2(k, lv, 2) * (w - 7) + 1, u = Math.abs(a / w - .45), h = (1 - u * 1.8) * 13 * hash2(k, 5, lv); p.r(a, -5 - h, 3 + (k % 3), 2 + (k % 2), pal[k % 3]).r(a, -5 - h, 3, 1, lt(pal[k % 3], .25)); } p.line(6, -4, 13, -14, '#5c4030', 2).line(w - 8, -3, w - 14, -12, '#5c4030', 2); }
      else if (stage === 'ruin') {
        const h = 16; p.x.save(); p.x.beginPath(); for (let x = -PAD; x < w + PAD; x += 3) p.x.rect(x, -h - Math.floor(hash2(x, 4) * 9), 3, 60); p.x.clip(); p.x.drawImage(b.c, -PAD, -(HMAX - 3)); p.x.restore();
        p.x.globalCompositeOperation = 'source-atop'; p.x.fillStyle = 'rgba(50,34,50,.5)'; p.x.fillRect(-PAD, -HMAX, 99, 120); p.x.globalCompositeOperation = 'source-over'; for (let k = 0; k < 14; k++) p.r(hash2(k, 1, 2) * (w - 4), -2 - hash2(k, 2, 2) * 9, 4, 3, k % 2 ? '#8c8494' : '#6c5c60');
      } else if (typeof stage === 'string') { // de pé, mas marcado: fogo, racha, lama, vento ou tiro, em três graus
        const kind = stage.slice(0, -1), n = +stage.at(-1), x = p.x, H = HMAX - 3, im = b.c.getContext('2d').getImageData(0, 0, b.c.width, b.c.height).data, top = c => { const X = Math.round(c) + PAD; for (let y = 0; y < b.c.height; y++) if (im[(y * b.c.width + X) * 4 + 3] > 60) return y - H; return 0; }, r = (a, q = 0) => hash2(a, lv + q, t.length + n), cut = f => { x.globalCompositeOperation = 'destination-out'; f(); x.globalCompositeOperation = 'source-atop'; };
        x.drawImage(b.c, -PAD, -H); x.globalCompositeOperation = 'source-atop';
        if (kind === 'fogo') { cut(() => { for (let k = 0; k < n * 2 - 1; k++) { const a = r(k, 1) * (w - 8) + 1, y = top(a + 3); x.fillRect(a | 0, y - 1, 5 + r(k, 2) * 6 | 0, 2 + n * 2 + r(k, 3) * 4 | 0); } }); for (let k = 0; k < n * 9; k++) { const a = r(k, 4) * w, y = top(a), v = y * r(k, 5); x.fillStyle = k % 5 ? 'rgba(30,18,28,.55)' : '#f08838'; x.fillRect(a - 3 | 0, v | 0, k % 5 ? 6 + k % 4 : 2, k % 5 ? 4 + k % 5 : 2); } }
        else if (kind === 'racha') { cut(() => { if (n > 1) { const L = r(1, 1) < .5, d = n * 5; for (let k = 0; k < d; k++) { const a = L ? k : w - 1 - k; x.fillRect(a, top(a) - 1, 1, (d - k) * 1.5 | 0); } } }); for (let k = 0; k < n * 2; k++) { let a = 3 + r(k, 2) * (w - 6), y = top(a) * (.95 - r(k, 3) * .2); const e = y * (.5 - n * .15); for (let j = 0; j < 30 && y < e; j++) { x.fillStyle = '#2b1d33'; x.fillRect(a | 0, y | 0, n > 2 ? 2 : 1, 3); x.fillStyle = 'rgba(255,240,220,.4)'; x.fillRect((a | 0) + (n > 2 ? 2 : 1), y | 0, 1, 2); a += (r(j, k + 5) - .5) * 5; y += 2.4; } } }
        else if (kind === 'lama') { const h = 5 + n * 5; for (let a = -2; a < w + 2; a++) { const q = h + Math.sin(a * .8) * 1.5 + r(a, 2) * 2; x.fillStyle = 'rgba(104,72,44,.78)'; x.fillRect(a, -q | 0, 1, 60); x.fillStyle = 'rgba(176,136,90,.9)'; x.fillRect(a, -q | 0, 1, 1); } for (let k = 0; k < n * 4; k++) { x.fillStyle = k % 2 ? '#7c5838' : '#4c7838'; x.fillRect(r(k, 3) * w | 0, -r(k, 4) * h | 0, 4, 2); } }
        else if (kind === 'vento') { cut(() => { for (let a = 1; a < w - 1; a++) { const q = Math.sin(a * .45 + lv) + r(a >> 2, 2) * 1.6; if (q > 1.5 - n * .6) x.fillRect(a, top(a) - 1, 1, 2 + n * 3 * r(a >> 1, 3) | 0); } }); for (let k = 0; k < n * 4; k++) { const a = r(k, 4) * (w - 6); x.fillStyle = k % 2 ? '#5c4030' : 'rgba(43,29,51,.7)'; x.fillRect(a | 0, top(a + 2) * (.9 - r(k, 5) * .6) | 0, k % 2 ? 7 : 3, k % 2 ? 1 : 4); } }
        else for (let k = 0; k < n * 3; k++) { const a = 3 + r(k, 2) * (w - 8), y = top(a) * (.85 - r(k, 3) * .7), s = 2 + (r(k, 4) * n | 0); x.fillStyle = 'rgba(255,236,208,.5)'; x.fillRect((a | 0) - 1, (y | 0) - 1, s + 2, s + 2); x.fillStyle = '#241826'; x.fillRect(a | 0, y | 0, s, s); }
        x.globalCompositeOperation = 'source-over';
      } else {
        const h = stage * 13; p.r(1, -w + 8, w - 2, w - 10, '#b48c60').r(3, -w + 10, w - 6, w - 14, '#9c7450'); p.x.save(); p.x.beginPath(); p.x.rect(-PAD, -h - 4, w + PAD * 2, h + 8); p.x.clip(); p.x.drawImage(b.c, -PAD, -(HMAX - 3)); p.x.restore();
        for (const x of [1, w / 2 - 1, w - 3]) p.r(x, -h - 12, 2, h + 10, '#c89858').r(x, -h - 12, 1, h + 10, '#f0cc8c'); for (let y = -8; y > -h - 10; y -= 9) p.r(0, y, w, 2, '#a87844'); p.r(w - 9, -5, 7, 3, '#d4a468').r(w - 8, -7, 5, 2, '#e8c08c');
      }
      return { c: p.outline().c, lights: [], smoke: [], w };
    });
  }

  /* ---------- gente e bichos ---------- */
  const SKIN = ['#f8d0a4', '#e8b484', '#c88c5c', '#a86c44', '#84502f', '#6b3e28'], HAIR = ['#3a2430', '#5c3828', '#8c5830', '#c88c3c', '#b04c2c', '#2c2838'];
  function person(o) { // o: sk, hr, s, job, era, age, dir(0 baixo,1 cima,2 lado), f(0..3), carry
    return memo(`p${o.sk}${o.hr}${o.s}${o.job}${o.era}${o.age}${o.dir}${o.f}${styled(o.era, o.path)}${o.ax || ''}`, () => {
      const p = new P(14, 18), kid = o.age === 'c', ps = root(styled(o.era, o.path)), sk = o.ax === 'zed' ? ['#8ca86c', '#7c9c70', '#94a884'][o.sk % 3] : o.ax === 'auto' && !kid ? '#d8a44c' : o.ax === 'robo' && !kid ? '#e4ecf0' : SKIN[o.sk], hr = o.ax === 'auto' && !kid ? '#8c5c28' : o.ax === 'robo' && !kid ? '#58b8b0' : o.age === 'e' ? '#dcd8e0' : ps === 'cyber' && o.hr % 2 ? ['#ff48c8', '#40f0ff', '#b8f040'][o.hr >> 1] : HAIR[o.hr], jc = ps ? mix(SS.JOBS[o.job].c, { arcano: '#7c54c0', relogio: '#a8783c', vapor: '#8c5434', diesel: '#54544c', atomo: '#f0a8a0', cyber: '#241c48', solar: '#f0e8a8', bio: '#88b048', apoc: '#8c6848' }[ps], .55) : SS.JOBS[o.job].c;
      const cl = o.era === 0 ? mix(jc, '#a87448', .55) : o.era === 9 ? mix(jc, '#ffffff', .45) : jc, leg = o.era === 0 ? sk : o.era < 5 ? '#7a5840' : o.era === 9 ? '#c8ccdc' : '#4c5478', y0 = kid ? 5 : 2, bh = kid ? 3 : 5, st = o.f === 1 ? 1 : o.f === 3 ? -1 : 0;
      const ly = y0 + 6 + bh, lh = kid ? 2 : 3;
      if (o.dir === 2) { p.r(6 + st, ly, 2, lh, dk(leg, .25)).r(6 - st, ly, 2, lh, leg); } else { p.r(5, ly, 2, lh - (st > 0 ? 1 : 0), leg).r(8, ly, 2, lh - (st < 0 ? 1 : 0), leg); }
      p.r(4, y0 + 6, 7, bh, cl).r(4, y0 + 6, 1, bh, lt(cl, .3)).r(10, y0 + 6, 1, bh, dk(cl, .3)).r(4, y0 + 5 + bh, 7, 1, o.era > 5 ? leg : dk(cl, .35));
      if (o.s && o.era > 0 && o.era < 7) p.r(4, ly, 7, 1, cl).r(3, ly, 1, 1, dk(cl, .2));
      if (o.dir === 2) p.r(6 + st, y0 + 7, 2, bh - 1, dk(cl, .2)).r(6 + st, y0 + 5 + bh, 2, 1, sk); else p.r(3, y0 + 7, 1, bh - 1 + (st > 0 ? 0 : -1), sk).r(11, y0 + 7, 1, bh - 1 + (st < 0 ? 0 : -1), sk);
      p.r(4, y0, 7, 6, sk); p.r(4, y0 - 1, 7, 2, hr).r(3, y0, 1, 3, hr).r(11, y0, 1, 3, hr);
      if (o.dir === 1) p.r(4, y0, 7, 5, hr); else if (o.dir === 0) p.d(5, y0 + 3, INK).d(9, y0 + 3, INK).d(6, y0 + 4, mix(sk, '#f07070', .35)).d(8, y0 + 4, mix(sk, '#f07070', .35)); else p.d(5, y0 + 3, INK).r(8, y0, 3, 4, hr);
      if (o.s) p.r(3, y0 + 2, 1, 4, hr).r(11, y0 + 2, 1, 4, hr);
      const hat = { farmer: '#f0d078', builder: o.era > 5 ? '#f8c83c' : null, miner: '#c8a03c', guard: o.era > 1 ? '#a8acc0' : null, soldier: o.era < 2 ? null : o.era === 2 ? '#d89848' : o.era < 5 ? '#b8bccc' : o.era < 7 ? '#3c3c5c' : '#5c6848', hunter: o.era > 3 ? '#7c5c38' : null, engineer: '#f8e05c', doctor: '#ffffff', ranger: '#5c8c4c', priest: lt(jc, .3) }[o.job]; if (hat) { p.r(4, y0 - 2, 7, 2, hat); if (o.job === 'farmer' || o.job === 'ranger') p.r(2, y0, 11, 1, dk(hat, .15)); }
      if (ps && !kid && !hat) { if ((ps === 'vapor' || ps === 'relogio') && o.hr % 2) p.r(3, y0 - 1, 9, 1, '#4c3028').r(5, y0 - 2, 5, 1, '#c88c3c').r(5, Math.max(0, y0 - 4), 5, 2, '#5c3c30'); else if (ps === 'arcano') p.r(4, y0 - 2, 7, 2, '#6c44b0').r(3, y0, 1, 5, '#6c44b0').r(11, y0, 1, 5, '#6c44b0'); else if (ps === 'apoc' && o.dir !== 1) p.r(4, y0 + 2, 7, 2, '#3c3430').r(5, y0 + 2, 2, 1, '#f0a848').r(8, y0 + 2, 2, 1, '#f0a848'); else if (ps === 'diesel') p.r(4, y0 - 2, 7, 2, '#44443c').r(3, y0, 4, 1, '#2c2c28'); } if (ps === 'cyber' && o.dir !== 1 && o.sk % 2) p.r(4, y0 + 2, o.dir ? 4 : 7, 2, '#40f0ff');
      if (!kid && (o.job === 'soldier' || o.job === 'hunter')) { const hx = o.dir === 2 ? 3 : 12; if (o.era < 5) { p.r(hx, 1, 1, 13, '#8a5c38').d(hx, 0, o.era < 2 ? '#d8d4dc' : '#f0c060'); if (o.job === 'soldier' && o.era > 0 && o.dir !== 1) p.r(1, y0 + 7, 3, 4, jc).d(2, y0 + 8, '#f0d060'); } else p.r(hx, y0 + 3, 1, 8, '#34303c').r(hx, y0 + 8, 1, 3, '#7c5034'); }
      // Corpos que a sociedade inventou, e os que ela preferia esquecer
      if (o.ax && !kid) {
        const fr = o.dir !== 1, ax = o.ax;
        if (ax === 'borg') { p.r(o.dir === 2 ? 6 : 10, y0 + 6, 2, bh, '#b4bccc').d(o.dir === 2 ? 6 : 11, y0 + 8, '#40f0ff').r(8, y0 - 1, 3, 2, '#98a0b4'); if (fr) p.d(o.dir ? 5 : 9, y0 + 3, '#ff3050'); }
        else if (ax === 'mage') { p.r(12, 3, 1, 12, '#7c5430').r(11, 1, 3, 3, '#80f0ff').d(12, 1, '#ffffff').r(5, Math.max(0, y0 - 3), 5, 2, '#5434a0').d(7, Math.max(0, y0 - 4), '#f8e060'); }
        else if (ax === 'auto') { p.r(5, y0 + 7, 5, 1, '#f8dc80').d(7, y0 + 9, '#5c3c20'); if (fr) p.d(5, y0 + 3, '#fff8c0').d(9, y0 + 3, o.dir ? '#d8a44c' : '#fff8c0'); p.r(7, Math.max(0, y0 - 3), 1, 2, '#f0c860'); }
        else if (ax === 'exo') p.r(3, y0 + 5, 9, 2, '#8c8c84').r(2, y0 + 6, 2, bh, '#6c6c64').r(11, y0 + 6, 2, bh, '#6c6c64').d(3, y0 + 5, '#ffb030').d(11, y0 + 5, '#ffb030');
        else if (ax === 'robo') { p.r(6, y0 + 7, 3, 2, '#f08878').r(7, Math.max(0, y0 - 3), 1, 2, '#c0c8d0').d(7, Math.max(0, y0 - 3), '#ff6050'); if (fr) p.r(5, y0 + 2, o.dir ? 2 : 5, 2, '#204858').d(5, y0 + 2, '#90ffe8'); }
        else if (ax === 'bio') p.r(4, y0 - 2, 7, 2, '#58a038').d(5, Math.max(0, y0 - 3), '#f890c0').d(9, Math.max(0, y0 - 3), '#f8e060').d(5, y0 + 7, '#d0ff70').d(9, y0 + 8, '#d0ff70');
        else if (ax === 'zed') { p.r(5, y0 + 8, 2, 2, '#6c3030').r(o.dir === 2 ? 1 : 2, y0 + 6, 3, 2, sk); if (fr) p.d(5, y0 + 3, '#f0f0c0').d(9, y0 + 3, o.dir ? sk : '#f0f0c0').d(7, y0 + 5, '#5c2020'); }
      }
      if (o.job === 'astro') p.r(3, y0 - 1, 9, 1, '#fff').r(3, y0, 1, 5, '#fff').r(11, y0, 1, 5, '#fff');
      return p.outline().c;
    });
  }
  function animal(kind, f) {
    return memo(`a${kind}${f}`, () => {
      const big = kind === 'mamute', p = new P(big ? 30 : kind === 'bisao' ? 22 : 18, big ? 25 : 16), a = f ? 1 : 0;
      const quad = (c, w, h, x, y, leg) => { p.r(x + 1 + a, y + h, 1, leg, dk(c, .3)).r(x + w - 2 - a, y + h, 1, leg, dk(c, .3)).r(x + 3 - a, y + h, 1, leg, c).r(x + w - 4 + a, y + h, 1, leg, c); p.r(x, y, w, h, c).r(x, y, w, 1, lt(c, .3)).r(x, y + h - 1, w, 1, dk(c, .2)); };
      if (kind === 'deer') { quad('#b87c4c', 9, 4, 5, 7, 4); p.r(3, 3, 3, 5, '#b87c4c').r(2, 4, 2, 2, '#c89060').d(3, 4, INK).r(3, 1, 1, 2, '#e8d4ac').r(6, 1, 1, 2, '#e8d4ac').r(13, 7, 2, 2, '#fff').d(8, 8, '#f0d4ac').d(10, 8, '#f0d4ac'); }
      else if (kind === 'rena') { quad('#8c7c74', 9, 4, 5, 7, 4); p.r(3, 4, 3, 5, '#d8d0c8').r(2, 5, 2, 2, '#b8aca4').d(3, 5, INK).r(3, 1, 1, 3, '#f0e4cc').r(1, 1, 2, 1, '#f0e4cc').r(6, 0, 1, 4, '#f0e4cc').r(7, 1, 2, 1, '#f0e4cc').r(13, 7, 2, 2, '#fff'); }
      else if (kind === 'cabra') { quad('#d8d4d0', 8, 4, 5, 7, 4); p.r(3, 5, 3, 4, '#d8d4d0').d(3, 6, INK).r(4, 2, 1, 3, '#7c6c5c').r(5, 1, 2, 1, '#7c6c5c').r(7, 2, 1, 2, '#7c6c5c').r(3, 9, 1, 2, '#a8a098'); }
      else if (kind === 'bisao') { const c = '#6c4834'; p.r(7 + a, 11, 2, 3, dk(c, .3)).r(16 - a, 11, 2, 3, dk(c, .3)).r(10, 11, 2, 3, c).r(13, 11, 2, 3, c); p.ell(9, 7, 6, 5.5, (u, v) => v < -.4 ? lt(c, .2) : c).r(10, 5, 9, 6, '#845c40').r(10, 5, 9, 1, lt(c, .3)); p.r(2, 7, 5, 5, dk(c, .25)).d(3, 8, '#fff').r(2, 5, 1, 2, '#f0e4cc').r(6, 5, 1, 2, '#f0e4cc').r(3, 12, 2, 1, dk(c, .4)); }
      else if (kind === 'mamute') { const c = '#8a5438'; for (const x of [9 + a, 14 - a, 19 + a, 23 - a]) p.r(x, 17, 3, 6, dk(c, .3)).r(x, 22, 3, 1, '#d8c0a0'); p.ell(17, 12, 10, 8, (u, v, x, y) => v > .55 && x % 2 ? null : u + v < -.6 ? lt(c, .3) : v > .35 ? dk(c, .2) : c); p.ell(8, 9, 5.5, 6.5, (u, v) => v < -.5 ? lt(c, .25) : dk(c, .08)); p.r(6, 1, 5, 3, dk(c, .2)); p.r(3, 13, 3, 7, dk(c, .1)).r(2 + a, 19, 3, 2, dk(c, .1)); p.d(6, 9, INK).r(10, 8, 3, 5, dk(c, .25)); p.r(5, 14, 2, 3, '#fff4dc').r(3, 17, 3, 1, '#fff4dc').r(1, 14, 2, 3, '#f0dcb8').r(26, 10, 2, 6, dk(c, .3)); }
      else if (kind === 'sheep') { p.r(6 + a, 11, 1, 3, INK).r(12 - a, 11, 1, 3, INK); p.ell(10, 8.5, 5.5, 4, (u, v) => v > .4 ? '#c8c4d0' : u + v < -.4 ? '#fff' : '#ece8ec'); p.r(3, 6, 3, 4, '#5c4c54').d(3, 7, '#fff'); }
      else if (kind === 'rabbit') { p.ell(9, 11, 3.5, 2.6, '#d8c4a8').r(5, 8 - a, 3, 3, '#d8c4a8').r(5, 5 - a, 1, 3, '#ecdcc4').r(7, 5 - a, 1, 3, '#ecdcc4').d(5, 9 - a, INK).r(12, 10, 2, 2, '#fff'); }
      else if (kind === 'camel') { quad('#d8a860', 9, 4, 5, 7, 5); p.ell(9, 6, 2.5, 2.5, '#d8a860').r(3, 4, 2, 5, '#d8a860').r(1, 3, 4, 2, '#e4bc78').d(3, 3, INK); }
      else if (kind === 'boar') { quad('#6c5050', 9, 5, 5, 7, 3); p.r(2, 8, 4, 4, '#7c5c58').d(3, 9, INK).d(2, 11, '#fff'); }
      else if (kind === 'penguin') { p.r(7, 5, 5, 8, '#343048').r(8, 7, 3, 6, '#fff').d(8, 6, '#fff').d(10, 6, '#fff').d(9, 7, '#f0a03c').r(7 + a, 13, 2, 1, '#f0a03c').r(10, 13, 2, 1, '#f0a03c'); }
      return p.outline().c;
    });
  }
  const car = (v, c) => memo(`car${v}${c}`, () => { const p = new P(20, 16); if (v === 'h') p.r(2, 6, 16, 6, c).r(2, 6, 16, 1, lt(c, .4)).r(5, 2, 9, 5, c).r(6, 3, 3, 3, '#a8dcec').r(10, 3, 3, 3, '#a8dcec').ell(5.5, 12, 2, 2, INK).ell(14.5, 12, 2, 2, INK).r(2, 8, 1, 2, '#fff4b0'); else p.r(5, 2, 10, 12, c).r(5, 2, 10, 1, lt(c, .4)).r(6, 4, 8, 3, '#a8dcec').r(6, 10, 8, 2, '#78acc4').r(5, 13, 2, 1, '#ff6050').r(13, 13, 2, 1, '#ff6050'); return p.outline().c; });
  const boat = (lv, c) => memo(`boat${lv > 2}${lv > 5}${c}`, () => { const p = new P(28, 30), w = '#9c6440'; if (lv > 5) { p.r(4, 18, 20, 6, '#e8ecf0').r(4, 22, 20, 2, c).r(9, 12, 9, 6, '#fff').r(10, 13, 2, 3, '#5c9cc0').r(14, 13, 2, 3, '#5c9cc0').r(19, 9, 3, 9, c); } else { for (let j = 0; j < 5; j++) p.r(4 + j, 19 + j, 20 - j * 2, 1, j ? w : lt(w, .4)); if (lv > 2) { p.r(14, 3, 1, 16, '#5a4034'); for (let j = 0; j < 12; j++) p.r(15, 4 + j, 2 + j * .6, 1, '#fff4dc').r(13 - j * .5, 5 + j, j * .5, 1, c); } else p.r(12, 14, 3, 5, '#e8b484').r(12, 13, 3, 2, '#3a2430'); } return p.outline().c; });
  function rocket(prog, g) { // a nave cresce conforme o projeto avança
    const k = Math.round(prog * 12); return memo(`rk${k}${g}`, () => { const p = new P(28, 74), H = 60, shown = Math.round(H * k / 12), y0 = 8; p.x.save(); p.x.beginPath(); p.x.rect(0, y0 + H - shown, 28, 99); p.x.clip(); for (let j = 0; j < H; j++) { const w = j < 18 ? 1 + Math.sqrt(j / 18) * 6 : 7; p.r(14 - w, y0 + j, w * 2, 1, '#f0f2f8').r(14 - w, y0 + j, 2, 1, '#fff').r(14 + w - 3, y0 + j, 3, 1, '#b4b8d0'); } p.r(7, y0 + 24, 14, 3, g).r(7, y0 + 48, 14, 2, g).ell(14, y0 + 18, 3, 3, '#4c94c0').d(13, y0 + 17, '#d0f4ff').r(13, y0 + 32, 2, 12, g); for (let j = 0; j < 14; j++) p.r(7 - j * .4, y0 + 46 + j, j * .4 + 1, 1, g).r(20, y0 + 46 + j, j * .4 + 1, 1, dk(g, .25)); p.x.restore(); return p.outline().c; });
  }
  // Tráfego aéreo das sociedades alternativas
  const flyer = (k, c) => memo('fly' + k + c, () => {
    const p = new P(66, 46);
    if (k === 'airship') { p.ell(33, 17, 30, 12, (u, v, x) => v < -.55 ? lt(c, .5) : v > .5 ? dk(c, .35) : x % 9 === 0 ? dk(c, .2) : v < -.1 ? lt(c, .2) : c); p.r(2, 10, 6, 5, dk(c, .2)).r(2, 20, 6, 5, dk(c, .3)).r(20, 15, 22, 2, '#f0c060'); p.r(24, 31, 18, 6, '#7a4c34').r(24, 31, 18, 1, '#c88c54'); for (let i = 0; i < 4; i++) p.r(26 + i * 4, 33, 2, 2, '#ffe090'); p.line(22, 27, 25, 31, '#4c3430').line(44, 27, 41, 31, '#4c3430').r(19, 33, 4, 1, '#c8c0b0').r(21, 30, 1, 7, '#e8e0d0'); }
    else if (k === 'balloon') { p.ell(33, 15, 13, 14, (u, v, x) => (x >> 2) % 2 ? lt(c, u < 0 ? .5 : .15) : u < 0 ? '#fffaf0' : '#e0d8c0'); p.line(24, 25, 30, 35, '#6c5040').line(42, 25, 36, 35, '#6c5040').r(29, 35, 8, 6, '#b07c48').r(29, 35, 8, 1, '#e0b070'); }
    else if (k === 'hover') { p.r(20, 20, 24, 5, c).r(20, 20, 24, 1, lt(c, .5)).r(26, 16, 11, 5, '#1c1848').r(27, 17, 9, 2, '#40f0ff').r(22, 25, 20, 1, '#ff48c8').r(42, 21, 3, 2, '#fff4a0').r(18, 22, 3, 2, '#ff3050'); }
    else if (k === 'jet') { p.r(18, 20, 28, 5, '#f0f4f4').r(18, 20, 28, 1, '#fff').r(44, 21, 5, 3, c).r(16, 15, 5, 6, c).r(27, 25, 9, 5, c).r(36, 21, 6, 2, '#58b8d0'); }
    else { for (let j = 0; j < 22; j++) { const q = 1 - Math.abs(j / 21 * 2 - 1), n = Math.round(q * 6) + 1; p.r(33 - n, 10 + j, n, 1, lt(c, .55)).r(33, 10 + j, n, 1, c); } }
    return p.outline().c;
  });
  // Nave-mãe: escura, calma e grande demais
  const mother = () => memo('mother', () => { const p = new P(236, 78); p.ell(118, 40, 116, 24, (u, v) => { const r = Math.hypot(u, v), g = Math.abs(Math.sin(Math.atan2(v, u) * 12)) < .12; return v > .25 ? (g ? '#1c1630' : '#2c2444') : r > .86 ? '#8478ac' : g ? '#383058' : v < -.45 ? '#6c6094' : '#4c4270'; }); p.ell(118, 28, 52, 20, (u, v) => v > .55 ? null : u + v * 1.4 < -.9 ? '#b0a4d8' : u > .55 ? '#3c3260' : '#645890'); p.ell(118, 18, 20, 12, (u, v) => v > .5 ? null : u + v < -.5 ? '#e0fff4' : '#70e8c8'); for (let k = -7; k <= 7; k++) { const x = 118 + k * 14, y = 44 + Math.round(Math.sqrt(Math.max(0, 1 - (k / 8.2) ** 2)) * 12); p.r(x - 2, y, 4, 2, k % 3 ? '#70f0d0' : '#ff5c8c'); } p.ell(118, 62, 26, 6, (u, v) => u * u + v * v < .4 ? '#d0fff0' : '#58c8ac'); return p.outline().c; });
  const ufo = () => memo('ufo', () => { const p = new P(64, 34); p.ell(32, 13, 12, 11, (u, v) => v > .3 ? null : u + v < -.6 ? '#fff' : '#90e8e0'); p.ell(32, 12, 3, 4, '#70b860').d(31, 11, INK).d(33, 11, INK); p.ell(32, 19, 29, 8, (u, v) => v < -.3 ? '#f4f6ff' : v < .2 ? '#c0c4dc' : '#8488a8'); for (let k = 0; k < 7; k++) p.r(9 + k * 7, 20, 3, 2, ['#f8e060', '#ff80b0', '#80f0a0'][k % 3]); return p.outline().c; });
  const volcano = hot => memo('volc' + hot, () => { const p = new P(60, 52); for (let j = 0; j < 40; j++) { const w = 7 + (j / 40) ** 1.35 * 20; for (let x = -Math.round(w); x < w; x++) { const l = -x / w * .5 + (hash2(x >> 1, j >> 1, 8) - .5) * .7, c = j < 9 && l > -.2 && !hot ? '#d8d4dc' : l > .35 ? '#a08c90' : l > -.1 ? '#806c74' : l > -.45 ? '#64525e' : '#4c3e4c'; p.d(30 + x, 9 + j, c); } } p.ell(30, 10, 8, 3, '#3c2c38').ell(30, 10, 6, 2, hot ? '#ffd050' : '#e0582c'); for (const [x, n] of [[27, hot ? 30 : 12], [33, hot ? 24 : 8], [30, hot ? 36 : 5]]) for (let j = 0; j < n; j++) p.r(x + Math.sin(j * .4 + x) * 2 + (x - 30) * j * .05, 11 + j, 2, 1, j % 4 ? '#f07830' : '#ffc850'); return p.outline().c; });
  const flame = f => memo('fl' + f, () => { const p = new P(16, 20), s = [0, 1.5, -1, .5][f]; for (let j = 0; j < 16; j++) { const w = j < 11 ? .6 + (j / 11) ** 1.3 * 5.2 : 5.8 - (j - 11) * .8, x = 8 + Math.sin(j * .5 + f * 1.6) * (1 - j / 16) * 2.4 + s * .2; p.r(x - w, 3 + j, w * 2, 1, '#e8502c'); if (j > 4) p.r(x - w * .65, 3 + j, w * 1.3, 1, '#f89434'); if (j > 8) p.r(x - w * .35, 3 + j, w * .8, 1, '#ffe078'); } return p.c; });

  /* ---------- ícones da interface ---------- */
  const IP = { k: INK, w: '#ffffff', c: '#fff2d0', r: '#e0483c', R: '#9c2838', o: '#f09038', y: '#f8d050', Y: '#c8942c', g: '#6cb84c', G: '#38803c', b: '#4c9ce0', B: '#2c5ca0', l: '#a0dcf4', n: '#a86c40', N: '#6c4028', s: '#b8b4c8', S: '#787488', p: '#b470d8', P: '#70409c', t: '#f4bc90' };
  const IC = {
    food: ['.......G..', '....rkGG..', '..rrrrrr..', '.rrwrrrrR.', '.rwrrrrrR.', '.rrrrrrrR.', '.rrrrrrRR.', '..rrrrRR..', '...rR.R...'],
    wood: ['..........', '..nnnnnnn.', '.ttnnnnnnN', '.tNtnnnnnN', '.ttnNNNNN.', 'nnnnnnnn..', 'ttnnnnnnN.', 'tNtnnnnnN.', 'ttNNNNNN..'],
    stone: ['..........', '...wsss...', '..wssssS..', '.wsssssSS.', '.ssssSsSS.', 'wsssssSSSS', 'sssSssSSSS', 'sssssSSSS.', '.SSSSSSS..'],
    metal: ['..........', '...yyyyy..', '..ywyyyyY.', '..yyyyyYY.', '.yyyyyyYY.', 'cyyycyyyyY', 'yyyYyyyyYY', 'yyyYyyyyY.', '.YYY.YYY..'],
    know: ['..........', 'bbbb.bbbb.', 'bcccbcccb.', 'bcSccSScb.', 'bcccbcccb.', 'bcSSbSScb.', 'bcccbcccb.', 'bbbbBbbbb.', '....B.....'],
    energy: ['.....yy...', '....yy....', '...yy.....', '..yyyyy...', '.....yy...', '....yy....', '...yy.....', '..yY......', '..Y.......'],
    pop: ['..........', '..NN..NN..', '.NttNNttN.', '.tttttttt.', '..tt..tt..', '.bbbbrrrr.', 'bbbbbrrrrr', 'bbbbbrrrrr', '.b..b.r..r'],
    happy: ['..yyyyyy..', '.yywyyyyy.', 'yywyyyyyyY', 'yykyyykyyY', 'yykyyykyyY', 'yyyyyyyyyY', 'ykyyyyykyY', '.ykkkkkyY.', '..yyyyYY..'],
    stab: ['ssssssssss', '.S.S..S.S.', 'ssssssssss', '..s.ss.s..', '..s.ss.s..', '..s.ss.s..', '..s.ss.s..', 'ssssssssss', 'SSSSSSSSSS'],
    health: ['.rr...rr..', 'rwrr.rrrR.', 'rwrrrrrrR.', 'rrrrrrrrR.', '.rrrrrrR..', '..rrrrR...', '...rrR....', '....R.....', '..........'],
    poll: ['..........', '...sss....', '..sssss...', '.sssssSss.', 'sssssssssS', 'ssSsssSssS', '.SSSSSSSS.', '..S..S..S.', '.S..S..S..'],
    play: ['.cc.......', '.cccc.....', '.cccccc...', '.cccccccc.', '.ccccccccc', '.cccccccc.', '.cccccc...', '.cccc.....', '.cc.......'],
    pause: ['..........', '.ccc..ccc.', '.ccc..ccc.', '.ccc..ccc.', '.ccc..ccc.', '.ccc..ccc.', '.ccc..ccc.', '.ccc..ccc.', '..........'],
    sliders: ['..........', '..yy......', 'ccyyccccc.', '..yy......', '......yy..', 'ccccccyyc.', '......yy..', '...yy.....', 'cccyycccc.'],
    tree: ['...ggg....', '..gcggg...', '.gcggggG..', '.ggggggG..', 'ggggGggGG.', '.gGgggGG..', '...nN.....', '...nN.....', '..nnNN....'],
    chart: ['c.........', 'c......yy.', 'c.....yy..', 'c..y.yy...', 'c.yyyy....', 'cyy.y.....', 'cy........', 'c.........', 'cccccccccc'],
    crown: ['..........', 'y...yy...y', 'yy..yy..yy', 'yyyyyyyyyy', 'ywyyyyyyyY', 'yrryybbyyY', 'yyyyyyyyyY', 'YYYYYYYYYY', '..........'],
    hand: ['....yy....', '.y..yy..y.', '..y....y..', '....cc....', 'y..cccc..y', 'y..cccc..y', '....cc....', '..y....y..', '.y..yy..y.'],
    book: ['..........', '.rrrrrrrr.', '.rcccccrr.', '.rrrrrrrr.', '.rryyyrrr.', '.rryyyrrr.', '.rrrrrrrr.', '.rccccccc.', '.RRRRRRRR.'],
    menu: ['..........', 'ccccccccc.', 'ccccccccc.', '..........', 'ccccccccc.', 'ccccccccc.', '..........', 'ccccccccc.', 'ccccccccc.'],
    sound: ['....c...c.', '...cc.c..c', 'cccccc.c.c', 'cccccc.c.c', 'cccccc.c.c', 'cccccc.c.c', '...cc.c..c', '....c...c.', '..........'],
    mute: ['....c.....', '...cc.....', 'cccccc....', 'ccccccr..r', 'cccccc.rr.', 'cccccc.rr.', '...ccr..r.', '....c.....', '..........'],
    alert: ['....yy....', '....yy....', '...yyyy...', '...ykky...', '..yykkyy..', '..yykkyy..', '.yyyyyyyy.', '.yyykkyyy.', 'YYYYYYYYYY'],
    sun: ['....yy....', '.y..yy..y.', '..yyyyyy..', '..ywyyyy..', 'yyyyyyyYyy', '..yyyyYY..', '..yyyYYY..', '.y..yy..y.', '....yy....'],
    moon: ['...ccc....', '..ccc.....', '.ccc......', '.ccc......', '.ccc......', '.cccc...c.', '..cccccc..', '...cccc...', '..........'],
    paw: ['..........', '..nn..nn..', '..nn..nn..', 'nn..nn..nn', 'nn.nnnn.nn', '..nnnnnn..', '.nnnnnnnn.', '.nnnNNnnn.', '..nn..nn..'],
    sword: ['........ww', '.......wws', '......wws.', '.....wws..', '.y..wws...', '..ywws....', '..yyy.....', '.nn..y....', 'nn........'],
    star: ['....yy....', '....yy....', '...yyyy...', 'yyyyyyyyyy', '.yywyyyyY.', '..yyyyyY..', '..yyyyYY..', '.yyY..YYY.', '.Y......Y.'],
    circle: ['..cccccc..', '.cc....cc.', 'cc......cc', 'c........c', 'c...yy...c', 'c...yy...c', 'cc......cc', '.cc....cc.', '..cccccc..'],
    shield: ['bbbbbwwwww', 'bbbbbwwwww', 'bbbbbwwwww', 'wwwwwbbbbb', 'wwwwwbbbbb', '.wwwwbbbb.', '.wwwwbbbb.', '..wwwbbb..', '...wwbb...'],
    gear: ['...yy.yy..', '.yyyyyyyy.', '.yyy..yyy.', 'yyy....yyy', '.yy....yy.', 'yyy....yyy', '.yyy..yyy.', '.yyyyyyyy.', '...yy.yy..'],
    eye: ['..........', '..cccccc..', '.cwwbbwwc.', 'cwwbkkbwwc', 'cwwbkkbwwc', '.cwwbbwwc.', '..cccccc..', '..........', '..........'],
    drop: ['....l.....', '....bl....', '...bbb....', '..bbbbb...', '.blbbbbb..', '.lbbbbbB..', '.bbbbbbB..', '..bbbBB...', '..........'],
    flame: ['....r.....', '...rr..r..', '..rror.r..', '.rroorrr..', '.rooyoorr.', 'rooyyyoor.', 'royyyyyor.', '.royycyor.', '..rrrrrr..'],
    meteor: ['.......yyr', '.....yyorr', '...yyoorr.', '..SSoorr..', '.sSSSor...', 'ssSSSS....', 'sSsSSS....', 'sSSSSS....', '.SSSS.....'],
    quake: ['..........', 'nnnn.nnnnn', 'nnnk.knnnn', 'nnnnk.knnn', 'nnnk.knnnn', 'nnk.knnnnn', 'nnnk.knnnn', 'NNNNk.kNNN', 'NNNNN.NNNN'],
    wind: ['..........', 'ssssssssss', '.ssssssss.', '..ssssss..', '...sssss..', '...ssss...', '....sss...', '....ss....', '.....s....'],
    skull: ['..cccccc..', '.cccccccc.', '.ckkcckkc.', '.ckkcckkc.', '.cccccccc.', '..cckkcc..', '..cccccc..', '..c.cc.c..', '..........'],
    coins: ['..........', '....yyyy..', '...ywyyyY.', '...yyyyyY.', '.yyyyYYY..', 'ywyyyY....', 'yyyyyYyyy.', '.YYYYywyyY', '.....YYYY.'],
    scale: ['....yy....', 'yyyyyyyyyy', '.y..yy..y.', 'y.y.yy....', 'ccc.yy.y..', '.c..yy.y.y', '....yy.ccc', '...yyyy.c.', '..YYYYYY..'],
    fist: ['..........', '..tt.tt...', '.tttttttt.', '.tttttttt.', '.ntttttttn', '.tnnnttttn', '..ttttttn.', '...tttnn..', '...rrrr...'],
    cup: ['..w.w.w...', '.wwwwwww..', '.oyooooycc', '.oyooooy.c', '.oyooooy.c', '.oyooooycc', '.oyooooy..', '.oooooYY..', '..........'],
    ufo: ['..........', '....ll....', '...lwll...', '..llllll..', '.ssssssss.', 'sysrsgsysS', '.SSSSSSSS.', '...y..y...', '..y....y..'],
    flag: ['n.........', 'nrrrrrrr..', 'nrrrrrr...', 'nrrrrr....', 'nrrrrrr...', 'nrrrrrrr..', 'n.........', 'n.........', 'n.........'],
    path: ['nn......nn', '.nn....nn.', '..nn..nn..', '...nnnn...', '....nn....', '....nn....', '....nn....', '....nn....', '....nn....'],
    home: ['....rr....', '...rrrr...', '..rrrrrr..', '.rrrrrrrr.', 'rrrrrrrrrr', '.cccccccc.', '.clcnnclc.', '.cccnnccc.', '.cccnnccc.'],
    rocket: ['....ww....', '...wwws...', '...wbbs...', '...wwws...', '...wwws...', '..rwwwsr..', '.rrwwwsrr.', '.r..oo..r.', '....yy....'],
    brush: ['........nn', '.......nn.', '......nn..', '.....nn...', '...ssn....', '..ggs.....', '.gggg.....', 'ggGG......', 'gG........'],
  };
  function icon(name) { return memo('ic' + name, () => { const g = IC[name] || IC.circle, p = new P(12, 12); g.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] !== '.') p.d(x + 1, y + 1, IP[row[x]]); }); return p.outline().c; }); }
  const iconURL = name => memo('iu' + name, () => icon(name).toDataURL());

  // Caravanas de comércio e covas de guerra
  function cart(era, c) { return memo(`ct${era > 6 ? 2 : era > 2 ? 1 : 0}${c}`, () => { const p = new P(28, 20); if (era > 6) p.r(2, 7, 16, 9, c).r(2, 7, 16, 1, lt(c, .4)).r(19, 9, 7, 7, '#e8ecf0').r(22, 10, 3, 3, '#7cc4e0').ell(7, 16, 2.5, 2.5, INK).ell(21, 16, 2.5, 2.5, INK); else { const h = '#a8845c', ox = era > 2 ? 15 : 8; p.r(ox + 2, 13, 1, 4, dk(h, .3)).r(ox + 8, 13, 1, 4, dk(h, .3)).r(ox, 9, 10, 4, h).r(ox, 9, 10, 1, lt(h, .3)).r(ox + 9, 6, 3, 4, h).r(ox + 10, 4, 1, 2, dk(h, .2)).d(ox + 11, 7, INK); if (era > 2) p.r(1, 6, 12, 6, '#f0e4c8').r(1, 6, 12, 1, '#fff').r(0, 12, 14, 2, '#8a5c38').ell(4, 15, 3, 3, '#7c5434').ell(4, 15, 1, 1, '#d8b080').r(1, 10, 12, 1, c); else p.r(ox + 1, 5, 4, 5, c).r(ox + 5, 6, 3, 4, '#d8a860'); } return p.outline().c; }); }
  function graves(era, big) { return memo(`gv${era > 5}${big}`, () => { const p = new P(34, 24); for (let i = 0; i < 4 + big * 3; i++) { const x = 3 + (i * 11) % 27, y = 6 + (i * 7) % 13; p.ell(x + 2, y + 4, 3.5, 1.5, '#7c5c40'); if (era > 5) p.r(x + 1, y - 3, 1, 7, '#f4f0e8').r(x - 1, y - 1, 5, 1, '#f4f0e8'); else if (i % 3) p.r(x + 1, y - 4, 1, 8, '#b8bccc').r(x, y - 1, 3, 1, '#8a5c38').d(x + 1, y - 5, '#8a5c38'); else p.ell(x + 1.5, y + 1, 2.5, 3, '#a8a0ac'); } return p.outline().c; }); }
  // Veículos de campanha: o que anda à frente da coluna
  function engine(cls, era, c) { return memo(`en${cls}${era}${c}`, () => { const p = new P(28, 20);
    if (cls === 'sie' && era < 5) { p.ell(7, 16, 3, 3, '#7c5434').ell(20, 16, 3, 3, '#7c5434').r(4, 12, 19, 2, '#a87848').line(9, 12, 14, 4, '#8a5c38', 2).line(8, 3, 20, 9, '#a87848', 2).r(6, 2, 4, 3, '#8c8898'); }
    else if (cls === 'sie') p.ell(12, 14, 4, 4, '#6c4830').ell(12, 14, 2, 2, '#a87848').line(2, 8, 17, 12, '#3c3844', 4).r(16, 14, 8, 2, '#7c5434');
    else if (cls === 'air') { if (era > 8) p.ell(14, 9, 12, 4, (u, v) => v < 0 ? '#e8f0ff' : '#98a4c8').r(3, 9, 22, 1, c).ell(14, 6, 4, 4, '#90e8f8'); else if (era > 7) p.r(6, 8, 16, 2, '#4c5464').ell(6, 6, 4, 1.5, '#a0a8b8').ell(22, 6, 4, 1.5, '#a0a8b8').r(11, 7, 6, 5, '#5c6474').d(13, 10, '#f04848'); else p.r(3, 8, 20, 4, '#8c9470').r(9, 4, 4, 12, '#a0a884').r(21, 5, 3, 5, '#8c9470').r(6, 7, 3, 2, '#a0dcf0').r(2, 6, 1, 8, '#3c3844').ell(14, 10, 1.5, 1.5, c); }
    else if (era > 6) p.r(4, 10, 20, 5, '#74805c').r(4, 10, 20, 1, '#a0ac80').r(9, 6, 10, 4, '#849068').r(0, 7, 10, 2, '#5c6848').r(3, 14, 22, 4, '#34303c').r(5, 15, 2, 2, '#8c8898').r(11, 15, 2, 2, '#8c8898').r(17, 15, 2, 2, '#8c8898').r(21, 15, 2, 2, '#8c8898').r(13, 7, 3, 2, c);
    else { const h = '#9c6c48'; p.r(7, 13, 2, 5, dk(h, .3)).r(16, 13, 2, 5, dk(h, .3)).r(6, 8, 13, 5, h).r(6, 8, 13, 1, lt(h, .3)).r(3, 4, 5, 4, h).r(1, 5, 3, 3, h).d(3, 5, INK).r(19, 8, 2, 5, dk(h, .4)).r(10, 2, 5, 6, era < 4 ? '#d89848' : '#b8bccc').r(10, 7, 5, 4, c).r(11, 0, 3, 3, '#e8b484').line(1, 2, 12, 5, '#8a5c38'); if (era < 4) p.ell(23, 14, 3.5, 3.5, '#a87848').ell(23, 14, 1.5, 1.5, '#5c3c2c'); } return p.outline().c; }); }

  // Telhados brancos: a neve pousa no primeiro pixel de cada coluna
  function snowy(c) { if (c._s) return c._s; const n = document.createElement('canvas'); n.width = c.width; n.height = c.height; const x = n.getContext('2d'); x.drawImage(c, 0, 0); const d = x.getImageData(0, 0, n.width, n.height).data; for (let i = 0; i < n.width; i++) for (let j = 0; j < n.height - 8; j++) if (d[(j * n.width + i) * 4 + 3] > 120) { if (j > 2) { x.fillStyle = '#ffffff'; x.fillRect(i, j + 1, 1, 2 + (hash2(i >> 1, 5, 9) * 2 | 0)); x.fillStyle = '#c4d8ec'; x.fillRect(i, j + 4, 1, 1); } break; } return c._s = n; }
  const Sprites = {
    tree: (k, s, se, v) => memo(`t${k}${s}${se}${v}`, () => drawTree(k, s, se, v)), res: (t, v, se) => memo(`r${t}${v}${se}`, () => drawRes(t, v, se)),
    building, staged, ground: (t, lv, se, gov) => memo(`g${t}${lv >= 8}${se}${gov}`, () => groundBld(t, lv, se, GOVS[gov].color)), person, animal, engine, cart, graves, snowy, car, boat, flyer, ufo, mother, volcano, rocket, flame, icon, iconURL, PAD, HMAX,
  };
  Object.assign(SS, { Sprites, mixHex: mix, dk, lt, rgb });
})();
