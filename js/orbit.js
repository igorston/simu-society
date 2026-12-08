/* Vista do espaço: o globo do planeta esférico e o disco da Terra plana (com tartaruga, como manda a tradição). */
var SS = globalThis.SS || (globalThis.SS = {});
(() => {
  const { T, hash2, fbm, clamp, GOVS, BLD, Sprites, TS } = SS, TAU = Math.PI * 2, mod = (a, n) => ((a % n) + n) % n;
  const TILT = .3, Orbit = {
    // Medidas da cena em pixels grandes: s = pixels de tela por pixel da cena
    orbitGeo() {
      const s = Math.max(2, Math.floor(Math.min(this.cv.width, this.cv.height) / 270)), W = Math.ceil(this.cv.width / s), H = Math.ceil(this.cv.height / s), cx = Math.round((this.cv.width / 2 + this.shiftX) / s), cy = Math.round((this.cv.height / 2 + this.shiftY) / s);
      const R = Math.round(Math.min(H * .37, (W - Math.abs(this.shiftX / s) * 2) * .42, 130)); return { s, W, H, cx, cy, R, rx: Math.round(R * 1.35), ry: Math.round(R * .56) };
    },
    canOrbit() { return !!this.w && this.w.form !== 'regional'; },
    enterOrbit() { if (!this.canOrbit()) return false; this.orbit = true; this.goto = null; return true; },
    // Sai da órbita mirando o ponto sob o cursor (ou a cidade, se o clique foi no espaço)
    leaveOrbit(px, py) {
      const p = px == null ? null : this.orbitPick(px, py), S = this.sim?.S; if (px != null && !p) return false; this.orbit = false;
      const t = p || (S ? { x: S.cx, y: S.cy } : { x: this.w.W / 2, y: this.w.H / 2 }); this.cam.x = t.x * TS + 8; this.cam.y = t.y * TS + 8; this.cam.z = this.sim ? Math.max(2, Math.round(this.cv.width / 700)) : Math.max(1, this.minZ); this.clampCam(); return true;
    },
    orbitDrag(d, dx) { const g = this.orbitGeo(), k = dx * this.dpr / g.s / g.R; if (this.w.wrap) { this.cam.x = d.cx - k / TAU * this.w.W * TS; this.clampCam(); } else this.discAng = d.ang + k * .8; },
    orbitPick(px, py) {
      const g = this.orbitGeo(), w = this.w, X = px * this.dpr / g.s - g.cx, Y = py * this.dpr / g.s - g.cy;
      if (w.wrap) { let a = X / g.R, b = Y / g.R; if (a * a + b * b > 1) return null; const c = Math.cos(TILT), q = Math.sin(TILT), nx = a * c + b * q, ny = -a * q + b * c, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)); return { x: mod(Math.floor(this.cam.x / TS + Math.atan2(nx, nz) / TAU * w.W), w.W), y: clamp(Math.floor((Math.asin(ny) / Math.PI + .5) * w.H), 0, w.H - 1) }; }
      const a = X / g.rx, b = Y / g.ry; if (a * a + b * b > 1) return null; const t = this.discAng || 0, c = Math.cos(t), q = Math.sin(t), x = Math.floor(((a * c + b * q) * .5 + .5) * w.W), y = Math.floor(((-a * q + b * c) * .5 + .5) * w.H); return w.inb(x, y) && w.terr[w.i(x, y)] !== T.VOID ? { x, y } : null;
    },
    orbitColors() { // uma cor por tile, atualizada duas vezes por segundo
      const w = this.w; if (this.orbW !== w || this.t - (this.orbT || 0) > .5) { this.orbW = w; this.orbT = this.t; const n = w.n, c = this.orbC?.length === n * 3 ? this.orbC : (this.orbC = new Uint8Array(n * 3)); for (let i = 0; i < n; i++) { const a = this.tileRGB(i); c[i * 3] = a[0]; c[i * 3 + 1] = a[1]; c[i * 3 + 2] = a[2]; } } return this.orbC;
    },
    frameOrbit(dt, moving) {
      const g = this.orbitGeo(), cv = this.orbCv ||= document.createElement('canvas'); if (cv.width !== g.W || cv.height !== g.H) { cv.width = g.W; cv.height = g.H; } const x = cv.getContext('2d'), t = this.t;
      x.fillStyle = '#0e0a26'; x.fillRect(0, 0, g.W, g.H); for (let k = 0; k < g.W * g.H / 420; k++) { const h = hash2(k, 5), X = hash2(k, 1) * g.W | 0, Y = hash2(k, 2) * g.H | 0; if (Math.sin(t * (1 + h * 2) + k) < -.75) continue; x.fillStyle = h > .9 ? '#ffe8a8' : h > .7 ? '#a8c8ff' : h > .4 ? '#ffffff' : '#7c78b0'; x.fillRect(X, Y, h > .96 ? 2 : 1, h > .96 ? 2 : 1); }
      x.fillStyle = 'rgba(92,60,150,.14)'; for (let k = 0; k < 26; k++) { const a = hash2(k, 7) * g.W, y = g.H * .2 + a * .3 + hash2(k, 8) * 46 - 20; x.fillRect(a - 30 | 0, y | 0, 60 + hash2(k, 9) * 50, 5 + hash2(k, 3) * 9); }
      if (this.w.wrap) { if (moving && !this.reduced && !this.dragging) { this.cam.x += dt * this.w.W * TS / 110; this.clampCam(); } this.drawGlobe(x, g); } else { if (moving && !this.reduced && !this.dragging) this.discAng = (this.discAng || 0) + dt * .035; this.drawDisc(x, g); }
      const c = this.cx; c.imageSmoothingEnabled = false; c.drawImage(cv, 0, 0, g.W * g.s, g.H * g.s); this.orbitLabel(c, g);
    },
    cityGeo() { const S = this.sim?.S; return S ? { f: S.cx / this.w.W, x: (S.cx + .5) / this.w.W * 2 - 1, y: (S.cy + .5) / this.w.H * 2 - 1 } : { f: .5, x: .5, y: 0 }; },
    drawGlobe(x, g) {
      const w = this.w, R = g.R, D = R * 2 + 1, C = this.orbitColors(), W = w.W, H = w.H; let m = this.globeMap;
      if (!m || m.R !== R || m.H !== H) { // para cada pixel do disco: linha, longitude e latitude
        m = this.globeMap = { R, H, row: new Int16Array(D * D).fill(-1), lon: new Float32Array(D * D), cos: new Float32Array(D * D), im: x.createImageData(D, D) }; const c = Math.cos(TILT), q = Math.sin(TILT);
        for (let j = 0; j < D; j++) for (let i = 0; i < D; i++) { const a = (i - R) / R, b = (j - R) / R; if (a * a + b * b > 1) continue; const nx = a * c + b * q, ny = -a * q + b * c, k = j * D + i; m.row[k] = clamp(Math.floor((Math.asin(ny) / Math.PI + .5) * H), 0, H - 1); m.lon[k] = Math.atan2(nx, Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny))) / TAU; m.cos[k] = Math.sqrt(1 - ny * ny); }
      }
      const K = this.cloudMap ||= (() => { const a = new Uint8Array(128 * 64); for (let y = 0; y < 64; y++) for (let X = 0; X < 128; X++) a[y * 128 + X] = fbm(X / 16, y / 7, 77, 4, 8) > .635 ? 1 : 0; return a; })();
      const d = m.im.data, rot = this.cam.x / (W * TS), city = this.cityGeo().f, night = this.daynight; d.fill(0);
      for (let k = 0; k < D * D; k++) {
        const r = m.row[k]; if (r < 0) continue; const f = rot + m.lon[k], tx = mod(Math.floor(f * W), W), i = (r * W + tx) * 3, o = k * 4, px = k % D, py = k / D | 0; let a = C[i], b = C[i + 1], c = C[i + 2];
        if (K[(r / H * 64 | 0) * 128 + mod(Math.floor((f + this.t * .004) * 128), 128)]) { a = a * .35 + 160; b = b * .35 + 162; c = c * .35 + 166; }
        const L = night ? Math.cos((this.hour + (f - city) * 24 - 12) / 24 * TAU) * m.cos[k] : .6, v = L * 2.2 + .55 + (hash2(px, py, 3) - .5) * .22, s = v > .9 ? 1 : v > .55 ? .78 : v > .25 ? .55 : .36, rim = ((px - R) ** 2 + (py - R) ** 2) / (R * R);
        a *= s; b *= s; c *= s < .5 ? s * 1.5 : s; if (s < .5 && w.bld[r * W + tx] && !w.soft[r * W + tx]) { a = 255; b = 216; c = 112; } if (rim > .93) { a = a * .6 + 50; b = b * .6 + 78; c = c * .6 + 100; } d[o] = a; d[o + 1] = b; d[o + 2] = c; d[o + 3] = 255;
      }
      const p = this.globeCv ||= document.createElement('canvas'); if (p.width !== D) p.width = p.height = D; p.getContext('2d').putImageData(m.im, 0, 0);
      const ball = (cx, cy, r, f) => { for (let j = -r; j <= r; j++) { const l = Math.sqrt(r * r - j * j); x.fillStyle = f; x.fillRect(cx - l | 0, cy + j | 0, l * 2 | 0, 1); } };
      const ma = this.t * .09, mx = g.cx + Math.cos(ma) * R * 1.45, my = g.cy + Math.sin(ma) * R * .36 - 8, moon = () => { ball(mx, my, 9, '#c8c8dc'); ball(mx + 2, my + 1, 7, '#a8a8c4'); ball(mx - 2, my - 2, 2, '#e8e8f4'); };
      if (Math.sin(ma) < 0) moon(); ball(g.cx, g.cy, R + 4, 'rgba(96,170,255,.16)'); ball(g.cx, g.cy, R + 2, 'rgba(130,200,255,.32)'); x.drawImage(p, g.cx - R, g.cy - R); if (Math.sin(ma) >= 0) moon();
      this.marks = []; for (const m of this.sims) { const S = m.S, l = mod(S.cx / W - rot + .5, 1) - .5; if (Math.abs(l) < .24) { const la = ((S.cy + .5) / H - .5) * Math.PI, nx = Math.cos(la) * Math.sin(l * TAU), ny = Math.sin(la), c = Math.cos(TILT), q = Math.sin(TILT); this.marks.push([m, g.cx + (nx * c - ny * q) * R, g.cy + (nx * q + ny * c) * R]); } }
    },
    drawDisc(x, g) {
      const w = this.w, W = w.W, C = this.orbitColors(), { rx, ry, cx, cy } = g, t = this.t, A = this.discAng || 0, ca = Math.cos(A), sa = Math.sin(A);
      const el = (X, Y, a, b, f) => { for (let j = Math.ceil(-b); j <= b; j++) { const l = a * Math.sqrt(Math.max(0, 1 - j * j / (b * b))); x.fillStyle = typeof f === 'string' ? f : f(j / b); x.fillRect(Math.round(X - l), Math.round(Y + j), Math.round(l * 2), 1); } };
      // A tartaruga nada devagar no escuro
      const sw = Math.sin(t * .7) * 4, ty = cy + ry * 1.22 + Math.sin(t * .5) * 2, u = rx / 150; el(cx - rx * .62, ty + 8 * u - sw, 34 * u, 10 * u, '#3c7058'); el(cx + rx * .62, ty + 8 * u + sw, 34 * u, 10 * u, '#34644f'); el(cx + rx * .86, ty - 4 * u, 24 * u, 15 * u, v => v < -.3 ? '#78b080' : '#54906c'); el(cx + rx * .93, ty - 8 * u, 3 * u, 3 * u, '#fff8d0'); el(cx + rx * .935, ty - 8 * u, 1.5, 2, '#1c1430'); el(cx - rx * .84, ty + 2 * u, 14 * u, 5 * u, '#34644f');
      el(cx, ty, rx * .74, 34 * u, v => v < -.5 ? '#8c9c58' : v < .1 ? '#6c7c48' : '#4c5c3c'); x.fillStyle = '#3c4834'; for (let k = -3; k <= 3; k++) x.fillRect(Math.round(cx + k * rx * .2), Math.round(ty - 6 * u), 2, Math.round(30 * u * (1 - Math.abs(k) * .16)));
      const rock = ['#8c6c5c', '#745848', '#5c4640', '#483838', '#382c34'];
      for (let X = -rx; X <= rx; X++) { // barranco e cachoeiras na frente do disco
        const a = X / rx, edge = Math.sqrt(1 - a * a), y0 = Math.round(cy + ry * edge), h = Math.round((edge ** .8) * 30 * u + hash2(X >> 2, 3) * 6 * edge), rr = .972, q = a * rr, b = edge * rr, tx = Math.floor(((q * ca + b * sa) * .5 + .5) * W), tyy = Math.floor(((-q * sa + b * ca) * .5 + .5) * W), wet = w.inb(tx, tyy) && w.terr[w.i(tx, tyy)] <= T.SHALLOW;
        for (let j = -2; j < h; j++) { x.fillStyle = rock[clamp(Math.floor((j + hash2(X >> 1, j >> 1, 4) * 5) / (h + 4) * 5), 0, 4)]; x.fillRect(cx + X, y0 + j, 1, 1); }
        if (wet) { const L = h + 16 * u; for (let j = -3; j < L; j++) { const k = hash2(X, Math.floor(j - t * 34), 6); if (j > h && k < (j - h) / (16 * u)) continue; x.fillStyle = k > .7 ? '#ffffff' : k > .35 ? '#9cd8f4' : '#5ca4dc'; x.fillRect(cx + X, y0 + j, 1, 1); } }
      }
      // Sol e lua giram sobre o disco
      const ct = this.cityGeo(), base = Math.atan2(ct.y, ct.x), sun = base + (this.hour - 12) / 24 * TAU, sx = Math.cos(sun) * .5, sy = Math.sin(sun) * .5, D = this.discIm?.width === rx * 2 + 1 && this.discIm.height === ry * 2 + 1 ? this.discIm : (this.discIm = x.createImageData(rx * 2 + 1, ry * 2 + 1)), d = D.data; d.fill(0);
      for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) {
        const a = i / rx, b = j / ry; if (a * a + b * b > 1) continue; const U = a * ca + b * sa, V = -a * sa + b * ca, X = Math.floor((U * .5 + .5) * W), Y = Math.floor((V * .5 + .5) * W); if (!w.inb(X, Y)) continue; const n = w.i(X, Y); if (w.terr[n] === T.VOID) continue;
        const v = this.daynight ? 1.35 - Math.hypot(U - sx, V - sy) * 1.05 + (hash2(i, j, 3) - .5) * .16 : 1, s = v > .85 ? 1 : v > .6 ? .78 : v > .35 ? .56 : .38, o = ((j + ry) * D.width + i + rx) * 4; let r = C[n * 3] * s, gg = C[n * 3 + 1] * s, bb = C[n * 3 + 2] * (s < .5 ? s * 1.5 : s); if (s < .5 && w.bld[n] && !w.soft[n]) { r = 255; gg = 216; bb = 112; } d[o] = r; d[o + 1] = gg; d[o + 2] = bb; d[o + 3] = 255;
      }
      const p = this.discCv ||= document.createElement('canvas'); if (p.width !== D.width || p.height !== D.height) { p.width = D.width; p.height = D.height; } p.getContext('2d').putImageData(D, 0, 0); x.drawImage(p, cx - rx, cy - ry);
      const at = (U, V) => [cx + (U * ca - V * sa) * rx, cy + (U * sa + V * ca) * ry]; const lum = (U, V, r, c1, c2) => { const [X, Y] = at(U, V); el(X, Y - 44 * u, r + 3, r + 3, 'rgba(255,240,170,.16)'); el(X, Y - 44 * u, r, r, c1); el(X - r * .25, Y - 44 * u - r * .25, r * .55, r * .55, c2); }; lum(-sx, -sy, 6 * u + 1, '#c4c8dc', '#f0f2fa'); lum(sx, sy, 9 * u + 1, '#f8c848', '#fff4b0');
      this.marks = this.sims.map(m => [m, ...at((m.S.cx + .5) / w.W * 2 - 1, (m.S.cy + .5) / w.H * 2 - 1)]);
    },
    orbitLabel(c, g) {
      const h = this.sim; if (!h) return; const pl = h.planet, s = g.s, D = this.dpr * Math.max(1, SS.Screen?.u || 1); c.textBaseline = 'middle'; c.font = `${Math.round(21 * D)}px Jersey`;
      for (const [m, x, y] of [...this.marks].reverse()) { const me = m === h, X = x * s, Y = y * s, know = me || h.S.watch || pl?.known(h, m), k = me ? s : s * .8, name = know ? m.S.name : 'Povo desconhecido'; c.fillStyle = '#2b1d33'; c.fillRect(X - k, Y - 15 * k, 3 * k, 16 * k); c.fillRect(X, Y - 15 * k, 11 * k, 8 * k); c.fillStyle = '#fff3d8'; c.fillRect(X, Y - 14 * k, k, 14 * k); c.fillStyle = m.S.color || GOVS[m.S.gov].color; c.fillRect(X + k, Y - 14 * k, 9 * k, 6 * k); const tw = c.measureText(name).width, b = (me ? 28 : 24) * D; c.fillStyle = me ? 'rgba(43,29,51,.92)' : 'rgba(43,29,51,.7)'; c.fillRect(X + 13 * k, Y - 11 * k - b / 2, tw + 14 * D, b); c.fillStyle = know ? '#fff3d8' : '#b8a8b8'; c.fillText(name, X + 13 * k + 7 * D, Y - 11 * k); }
    },
  };
  Object.assign(SS.Renderer.prototype, Orbit);
})();
