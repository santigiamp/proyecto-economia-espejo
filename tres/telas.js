/* Economía Espejo en 3D · las telas: de cada pared, techo o piso, tres láminas de números (color, relieve, y rugosidad con sombra).
   No usa la placa ni la página, así que también corre aparte: app.js abre este archivo en otros núcleos apenas arranca y se las pide de a una. */
// ───── azar con semilla y ruido que se repite sin costura ─────
export const azar = s => { let a = (s * 2654435761 >>> 0) || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const capa = (n, cx, cy, s) => { // ruido suave de cx × cy celdas en una lámina de n × n
  const R = azar(s), g = new Float32Array(cx * cy).map(() => R()), o = new Float32Array(n * n), X0 = new Int32Array(n), X1 = new Int32Array(n), FX = new Float32Array(n);
  for (let x = 0; x < n; x++) { const f = x / n * cx, i = Math.floor(f), t = f - i; X0[x] = i % cx; X1[x] = (i + 1) % cx; FX[x] = t * t * (3 - 2 * t); }
  for (let y = 0, k = 0; y < n; y++) {
    const f = y / n * cy, j = Math.floor(f), t = f - j, fy = t * t * (3 - 2 * t), a = (j % cy) * cx, b = ((j + 1) % cy) * cx;
    for (let x = 0; x < n; x++, k++) { const p = g[a + X0[x]], q = g[a + X1[x]], r = g[b + X0[x]], z = g[b + X1[x]], u = p + (q - p) * FX[x], v = r + (z - r) * FX[x]; o[k] = u + (v - u) * fy; }
  }
  return o;
};
export const fbm = (n, cx, cy, oct, s) => { const o = new Float32Array(n * n); let a = 1, t = 0; for (let i = 0; i < oct; i++) { if (cx << i > n || cy << i > n) break; const c = capa(n, cx << i, cy << i, s + i * 17); for (let k = 0; k < o.length; k++) o[k] += c[k] * a; t += a; a *= .5; } for (let k = 0; k < o.length; k++) o[k] /= t; return o; };
const borra = (h, n, r) => { // desenfoque de caja que da la vuelta por los bordes
  const a = new Float32Array(h.length), b = new Float32Array(h.length), w = 1 / (2 * r + 1), m = n - 1;
  for (let y = 0; y < n; y++) { let s = 0; const f = y * n; for (let x = -r; x <= r; x++) s += h[f + (x & m)]; for (let x = 0; x < n; x++) { a[f + x] = s * w; s += h[f + (x + r + 1 & m)] - h[f + (x - r & m)]; } }
  for (let x = 0; x < n; x++) { let s = 0; for (let y = -r; y <= r; y++) s += a[(y & m) * n + x]; for (let y = 0; y < n; y++) { b[y * n + x] = s * w; s += a[(y + r + 1 & m) * n + x] - a[(y - r & m) * n + x]; } }
  return b;
};
export const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, sua = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const dado = (a, b, s = 0) => { let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 1, 668265263) ^ Math.imul(s + 1, 2246822519); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };

// ───── de una función por punto a tres láminas: color, relieve y rugosidad con sombra de rendijas ─────
export const lamina = (n, S, fn, { som = 1, rad = .02 } = {}) => { // S: metros que cubre; h, en metros
  const N = n * n, m = n - 1, A = new Uint8Array(N * 4), V = new Uint8Array(N * 4), Z = new Uint8Array(N * 4), H = new Float32Array(N), O = { h: 0, r: 1, g: 1, b: 1, ru: .9 };
  for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++, k++) { fn(O, k, x / n * S, y / n * S); H[k] = O.h; const i = k * 4; A[i] = cl(O.r) * 255; A[i + 1] = cl(O.g) * 255; A[i + 2] = cl(O.b) * 255; A[i + 3] = 255; Z[i + 1] = cl(O.ru) * 255; Z[i + 2] = 255; Z[i + 3] = 255; }
  const e = n / S / 2, B = borra(H, n, Math.max(1, Math.round(rad / S * n)));
  for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++, k++) {
    const dx = (H[y * n + (x + 1 & m)] - H[y * n + (x - 1 & m)]) * e, dy = (H[(y + 1 & m) * n + x] - H[(y - 1 & m) * n + x]) * e, l = 1 / Math.sqrt(dx * dx + dy * dy + 1), i = k * 4;
    V[i] = (-dx * l * .5 + .5) * 255; V[i + 1] = (-dy * l * .5 + .5) * 255; V[i + 2] = (l * .5 + .5) * 255; V[i + 3] = 255; Z[i] = cl(1 - (B[k] - H[k]) / rad * 3.2 * som, .15, 1) * 255;
  }
  return { n, S, A, V, Z };
};

const TELAS = { // cada una arma sus tres láminas
  revoque() {
    const n = 1024, a = fbm(n, 128, 128, 3, 3), b = fbm(n, 5, 7, 4, 5), c = fbm(n, 40, 26, 3, 8);
    return lamina(n, 2.5, (o, k) => { const v = .92 + (a[k] - .5) * .1 + (b[k] - .5) * .08; o.h = a[k] * .0019 + c[k] * .0024 + b[k] * .004; o.r = v; o.g = v * .995; o.b = v * .985; o.ru = .86 + (c[k] - .5) * .16; }, { rad: .012 });
  },
  ladrillo() {
    const n = 1024, S = 2, a = fbm(n, 90, 90, 4, 11), b = fbm(n, 24, 24, 3, 12), W = .25, A = S / 24;
    return lamina(n, S, (o, k, x, y) => {
      const f = Math.floor(y / A), q = x + (f % 2) * W / 2, i = Math.floor(q / W) % 8, fx = (q / W % 1) * W, fy = y - f * A, m = sua(0, .0035, Math.min(fx, W - fx, fy, A - fy) - .0052 + (b[k] - .5) * .006), r = dado(i, f), gr = a[k] - .5;
      o.h = m * (.0065 + dado(i, f, 2) * .0025) + a[k] * .0032; const L = (.94 + gr * .35) * (.8 + r * .34) * (r > .9 ? .62 : 1), M = .62 + gr * .3, d = dado(i, f, 5);
      o.r = M * (1 - m) + .66 * L * m; o.g = M * .96 * (1 - m) + (.375 + d * .05) * L * m; o.b = M * .88 * (1 - m) + (.275 + d * .03) * L * m; o.ru = .9 - m * .06;
    }, { rad: .014 });
  },
  bloque() {
    const n = 512, S = 2, a = fbm(n, 80, 80, 3, 21), b = fbm(n, 20, 20, 3, 22), W = S / 6, A = S / 10;
    return lamina(n, S, (o, k, x, y) => {
      const f = Math.floor(y / A), q = x + (f % 2) * W / 2, i = Math.floor(q / W) % 6, fx = (q / W % 1) * W, fy = y - f * A, m = sua(0, .006, Math.min(fx, W - fx, fy, A - fy) - .007 + (b[k] - .5) * .014), v = (.88 + (a[k] - .5) * .3) * (.86 + dado(i, f) * .18);
      o.h = m * (.006 + Math.max(0, Math.sin(fy / A * Math.PI * 12)) * .0028) + a[k] * .004 + (1 - m) * sua(.5, .8, b[k]) * .008; o.r = m * v + (1 - m) * .7; o.g = m * v * .99 + (1 - m) * .72; o.b = m * v * .97 + (1 - m) * .76; o.ru = .92;
    });
  },
  piedra() { // sillares de largo desparejo
    const n = 1024, S = 3, a = fbm(n, 100, 100, 4, 31), b = fbm(n, 12, 12, 5, 32), A = S / 8, F = Array.from({ length: 8 }, (_, f) => { const R = azar(300 + f), l = Array.from({ length: 5 + f % 2 }, () => .7 + R() * .8), s = l.reduce((p, q) => p + q); let u = R() * .5; return l.map(w => { const q = [u, w / s * S]; u += q[1]; return q; }); });
    return lamina(n, S, (o, k, x, y) => {
      const f = Math.floor(y / A) % 8, L = F[f], X = x < L[0][0] ? x + S : x; let i = L.length - 1; while (i > 0 && X < L[i][0]) i--;
      const fx = X - L[i][0], fy = y - Math.floor(y / A) * A, m = sua(0, .011, Math.min(fx, L[i][1] - fx, fy, A - fy) - .004 + (b[k] - .5) * .006), t = dado(i, f, 9), hue = dado(i, f, 4), v = (.86 + t * .11 + (a[k] - .5) * .2 + (b[k] - .5) * .18) * (.76 + .24 * m);
      o.h = m * (.01 + t * .004) + a[k] * .0045 * (.6 + t) + b[k] * .007; o.r = v; o.g = v * (.965 - hue * .035); o.b = v * (.9 - hue * .09); o.ru = .92 - b[k] * .1;
    }, { rad: .022 });
  },
  teja() { // colonial: una de tapa y una canal, montadas de a hileras
    const n = 1024, S = 2, a = fbm(n, 90, 90, 4, 41), b = fbm(n, 9, 9, 4, 42), W = S / 10, A = S / 6;
    return lamina(n, S, (o, k, x, y) => {
      const i = Math.floor(x / W), fx = x / W - i, f = Math.floor(y / A), g = y / A - f + dado(i, f, 1) * .09, fy = g % 1, ff = (g >= 1 ? f + 1 : f) % 6, u = (fx - .5) / (.35 - fy * .035), cu = Math.abs(u) < 1, t = dado(i, ff, cu ? 2 : 3), e = Math.min(fx, 1 - fx) / .15, c = dado(i, ff, 7);
      o.h = (cu ? .02 + .044 * Math.sqrt(1 - u * u) : .016 * e * e) + .017 * (1 - fy) + a[k] * .0028; const v = (.74 + t * .3 + (a[k] - .5) * .26 + (b[k] - .5) * .22) * (cu ? 1 : .66) * (1 - sua(.1, 0, fy) * .12);
      o.r = v; o.g = v * (.93 + c * .08); o.b = v * (.88 + c * .12); o.ru = .82 + (a[k] - .5) * .2;
    }, { rad: .035, som: .8 });
  },
  pizarra() {
    const n = 512, S = 2, a = fbm(n, 70, 70, 3, 51), b = fbm(n, 60, 6, 3, 52), W = .25, A = .2;
    return lamina(n, S, (o, k, x, y) => { const f = Math.floor(y / A), q = x + (f % 2) * W / 2, i = Math.floor(q / W) % 8, fx = (q / W % 1) * W, fy = y - f * A, m = sua(0, .003, Math.min(fx, W - fx) - .0035), t = dado(i, f, 1), v = (.74 + t * .28 + (a[k] - .5) * .2 + (b[k] - .5) * .16) * (.5 + .5 * m); o.h = m * .004 + .011 * (1 - fy / A) + b[k] * .003 + a[k] * .0015 + t * .002; o.r = v; o.g = v; o.b = v * 1.01; o.ru = .62 + t * .2; }, { rad: .012 });
  },
  chapa() { // acanalada, con solapes, tornillos y algo de óxido
    const n = 512, a = fbm(n, 60, 60, 3, 61), b = fbm(n, 24, 3, 4, 62), c = fbm(n, 8, 8, 4, 63);
    return lamina(n, 2, (o, k, x, y) => {
      const fy = y % 1, to = Math.hypot(x % .2 - .075, fy - .5), so = sua(.015, 0, fy); o.h = Math.sin(x / .1 * Math.PI * 2) * .0092 + (x % 1 < .05 ? .0035 : 0) + so * .003 + (to < .011 ? .006 : 0);
      const ox = .75 * sua(.5, .8, c[k] * .3 + b[k] * .3 + sua(.05, 0, to) * .3 + so * .14), v = .86 + (a[k] - .5) * .08 + (b[k] - .5) * .12; o.r = v * (1 - ox) + ox * .6; o.g = v * (1 - ox) + ox * .4; o.b = v * (1 - ox) + ox * .29; o.ru = .5 + ox * .4 + (b[k] - .5) * .2;
    }, { rad: .03, som: .7 });
  },
  madera() { // tablas a lo largo de v
    const n = 512, S = 1.2, a = fbm(n, 64, 4, 4, 71), b = fbm(n, 128, 128, 2, 72), W = .12;
    return lamina(n, S, (o, k, x) => { const i = Math.floor(x / W) % 10, fx = x - Math.floor(x / W) * W, m = sua(.0015, .0045, Math.min(fx, W - fx)), t = dado(i, 1, 3), g = a[(k + i * 37 * n) % (n * n)], v = (.72 + t * .2 + (g - .5) * .5 + (b[k] - .5) * .06) * (.4 + .6 * m); o.h = m * .005 + g * .0014 + t * .0006; o.r = v; o.g = v * (.95 + t * .03); o.b = v * (.9 + t * .04); o.ru = .66 + (g - .5) * .3; }, { rad: .008 });
  },
  hormigon() {
    const n = 512, a = fbm(n, 90, 90, 3, 81), b = fbm(n, 4, 4, 5, 82), c = capa(n, 170, 170, 83);
    return lamina(n, 3, (o, k, x, y) => { const j = sua(.006, 0, Math.min(x % 1.5, 1.5 - x % 1.5, y % 1, 1 - y % 1)), p = sua(.93, .99, c[k]), v = .8 + (a[k] - .5) * .12 + (b[k] - .5) * .3 - j * .16 - p * .15; o.h = a[k] * .0016 + b[k] * .004 - j * .004 - p * .004; o.r = v; o.g = v * .99; o.b = v * .965; o.ru = .88; });
  },
  losa() { // baldosa de azotea
    const n = 512, S = 3, a = fbm(n, 90, 90, 3, 91), b = fbm(n, 6, 6, 4, 92), W = .2;
    return lamina(n, S, (o, k, x, y) => { const i = Math.floor(x / W + 1e-6), f = Math.floor(y / W + 1e-6), fx = x - i * W, fy = y - f * W, m = sua(0, .003, Math.min(fx, W - fx, fy, W - fy) - .003), t = dado(i, f, 2), v = (.8 + t * .14 + (a[k] - .5) * .12 + (b[k] - .5) * .34) * (.72 + .28 * m); o.h = m * .003 + a[k] * .001 + t * .001; o.r = v; o.g = v * .985; o.b = v * .96; o.ru = .84; }, { rad: .012 });
  },
  metal() { const n = 256, a = fbm(n, 60, 60, 2, 101), b = fbm(n, 5, 5, 4, 102); return lamina(n, 1, (o, k) => { o.h = a[k] * .0004 + b[k] * .0003; o.r = o.g = o.b = .93 + (b[k] - .5) * .04 + (a[k] - .5) * .04; o.ru = .5 + (b[k] - .5) * .14; }); },
  roca() {
    const n = 512, S = 6, a = fbm(n, 50, 50, 4, 111), b = fbm(n, 6, 14, 5, 112), c = fbm(n, 9, 7, 5, 113);
    return lamina(n, S, (o, k, x, y) => { const r = 1 - Math.abs(c[k] - .5) * 2, e = Math.abs(((y / S * 7 + (b[k] - .5) * 1.4) % 1 + 1) % 1 - .5) * 2, v = .52 + b[k] * .5 + (a[k] - .5) * .3 - Math.pow(r, 9) * .28; o.h = Math.pow(r, 5) * -.09 + b[k] * .3 + a[k] * .05 + sua(0, .4, e) * .07; o.r = v; o.g = v * .95; o.b = v * .86; o.ru = .95; }, { rad: .12 });
  },
  asfalto() {
    const n = 512, a = capa(n, 256, 256, 121), a2 = fbm(n, 128, 128, 2, 122), b = fbm(n, 5, 5, 5, 123), c = fbm(n, 4, 4, 6, 124);
    return lamina(n, 4, (o, k) => { const gr = sua(.006, 0, Math.abs(c[k] - .5)) * sua(.5, .62, b[k]), v = .3 + (a[k] - .5) * .16 + (b[k] - .5) * .16 - gr * .14; o.h = a[k] * .004 + a2[k] * .003 - gr * .008; o.r = o.g = v; o.b = v * 1.015; o.ru = .92 - (b[k] - .5) * .2; });
  },
  vereda() { // baldosa de 40 con surcos
    const n = 512, W = .4, a = fbm(n, 100, 100, 3, 131), b = fbm(n, 5, 5, 5, 132), bor = q => { const p = q / W * 3 % 1; return Math.min(p, 1 - p) * W / 3; };
    return lamina(n, 2, (o, k, x, y) => { const i = Math.floor(x / W + 1e-6), f = Math.floor(y / W + 1e-6), fx = x - i * W, fy = y - f * W, m = sua(0, .004, Math.min(fx, W - fx, fy, W - fy) - .004), t = dado(i, f, 2), g = sua(.001, .006, Math.min(bor(fx), bor(fy))), v = (.68 + t * .09 + (a[k] - .5) * .14 + (b[k] - .5) * .28) * (.66 + .34 * m) * (.92 + .08 * g); o.h = m * .004 + m * g * .002 + a[k] * .0012 + t * .0015; o.r = v; o.g = v * .975; o.b = v * .93; o.ru = .9; }, { rad: .014 });
  },
  adoquin() {
    const n = 512, W = .2, A = .1, a = fbm(n, 90, 90, 3, 141), b = fbm(n, 6, 6, 4, 142);
    return lamina(n, 2, (o, k, x, y) => { const f = Math.floor(y / A + 1e-6), q = x + (f % 2) * W / 2, i = Math.floor(q / W) % 10, fx = (q / W % 1) * W, fy = y - f * A, d = Math.min(fx, W - fx, fy, A - fy) - .004 + (a[k] - .5) * .004, t = dado(i, f, 2), v = (.42 + t * .18 + (a[k] - .5) * .2 + (b[k] - .5) * .2) * (.5 + .5 * sua(0, .006, d)); o.h = sua(0, .018, d) * .012 + a[k] * .003 + t * .003; o.r = v; o.g = v * .97; o.b = v * .92; o.ru = .85; }, { rad: .018 });
  },
  pasto() {
    const n = 1024, a = fbm(n, 256, 170, 3, 151), a2 = capa(n, 340, 150, 155), b = fbm(n, 7, 7, 5, 152), c = fbm(n, 22, 22, 4, 153);
    return lamina(n, 5, (o, k) => { const h = a[k] * .6 + a2[k] * .4, s = sua(.5, .85, c[k] * .5 + b[k] * .5), v = .3 + h * .42 + (b[k] - .5) * .12; o.h = h * .035 + c[k] * .02; o.r = v * (.76 + s * .2); o.g = v * (.88 + s * .02); o.b = v * (.44 + s * .1); o.ru = .96; }, { rad: .03, som: .8 });
  },
  tierra() { const n = 512, a = fbm(n, 128, 128, 3, 161), b = fbm(n, 6, 6, 5, 162), c = capa(n, 90, 90, 163); return lamina(n, 4, (o, k) => { const p = sua(.8, .95, c[k]), v = .5 + (a[k] - .5) * .24 + (b[k] - .5) * .32 + p * .1; o.h = a[k] * .012 + b[k] * .05 + p * .012; o.r = v * 1.08; o.g = v * .9; o.b = v * .7; o.ru = .96; }, { rad: .04 }); },
  grava() {
    const n = 512, S = 1.5, G = 44, a = fbm(n, 60, 60, 3, 171);
    return lamina(n, S, (o, k, x, y) => {
      const u = x / S * G, v = y / S * G, i = Math.floor(u), j = Math.floor(v); let d1 = 9, id = 0; for (let e = -1; e < 2; e++) for (let f = -1; f < 2; f++) { const p = (i + e + G) % G, q = (j + f + G) % G, dx = i + e + .15 + dado(p, q, 1) * .7 - u, dy = j + f + .15 + dado(p, q, 2) * .7 - v, d = dx * dx + dy * dy; if (d < d1) { d1 = d; id = dado(p, q, 3); } }
      const m = Math.sqrt(Math.max(0, 1 - d1 * 1.5)), w = (.44 + id * .34 + (a[k] - .5) * .1) * (.45 + .55 * m); o.h = m * .014 + id * .005; o.r = w; o.g = w * .97; o.b = w * .91; o.ru = .9;
    });
  },
  arena() { const n = 512, a = fbm(n, 200, 200, 2, 181), b = fbm(n, 9, 9, 5, 182); return lamina(n, 3, (o, k) => { const v = .8 + (a[k] - .5) * .12 + (b[k] - .5) * .16; o.h = a[k] * .002 + b[k] * .05; o.r = v; o.g = v * .9; o.b = v * .72; o.ru = .95; }, { rad: .04 }); },
  tela() { const n = 256, S = .5, b = fbm(n, 4, 4, 4, 192); return lamina(n, S, (o, k, x, y) => { const p = Math.sin(x / S * 402) * Math.sin(y / S * 402); o.h = p * .0002 + b[k] * .012; o.r = o.g = o.b = .92 + p * .03 + (b[k] - .5) * .16; o.ru = .9; }); },
  onda() { const n = 256, a = fbm(n, 7, 9, 4, 195), b = fbm(n, 19, 14, 3, 196); return lamina(n, 4, (o, k) => { o.h = a[k] * .1 + b[k] * .03; o.r = o.g = o.b = .92 + (a[k] - .5) * .1; o.ru = .1; }); },
  // pisos y muebles de adentro de las casas
  parquet() { // tablas a lo largo de u, trabadas
    const n = 1024, S = 2.4, W = .12, a = fbm(n, 6, 170, 4, 301), b = fbm(n, 12, 60, 3, 302), c = fbm(n, 9, 9, 3, 303);
    return lamina(n, S, (o, k, x, y) => { const f = Math.floor(y / W + 1e-6), q = (x + [0, .7, .25, .95][f % 4]) % S, i = Math.floor(q / 1.2), fx = q - i * 1.2, fy = y - f * W, m = sua(0, .0016, Math.min(fx, 1.2 - fx, fy, W - fy) - .0005), t = dado(i, f, 3), t2 = dado(i, f, 7), g = a[(k + (i * 311 + f * 97) * n) % (n * n)], h = b[(k + f * 131) % (n * n)], v = (.84 + (t - .5) * .22 + (g - .5) * .42 + (h - .5) * .16) * (.45 + .55 * m); o.h = m * .0011 + g * .00016; o.r = v * 1.02; o.g = v * (.965 + t2 * .04); o.b = v * (.90 + t2 * .07); o.ru = .36 + (g - .5) * .22 + (c[k] - .5) * .18 + (1 - m) * .4; }, { rad: .004 });
  },
  ceramica() { const n = 1024, S = 1.8, W = .45, a = fbm(n, 9, 9, 5, 311), b = fbm(n, 60, 60, 2, 312); return lamina(n, S, (o, k, x, y) => { const i = Math.floor(x / W + 1e-6), f = Math.floor(y / W + 1e-6), fx = x - i * W, fy = y - f * W, m = sua(.0012, .0036, Math.min(fx, W - fx, fy, W - fy)), t = dado(i, f, 2), v = .92 + (t - .5) * .05 + (a[(k + i * 77 + f * 131 * n) % (n * n)] - .5) * .17 + (b[k] - .5) * .02; o.h = m * .0018; o.r = v * m + .62 * (1 - m); o.g = v * .995 * m + .60 * (1 - m); o.b = v * .985 * m + .56 * (1 - m); o.ru = m * (.17 + a[k] * .12) + (1 - m) * .85; }, { rad: .006 }); },
  cemento() { const n = 512, a = fbm(n, 5, 5, 5, 321), b = fbm(n, 70, 70, 3, 322); return lamina(n, 2.6, (o, k) => { const v = .88 + (a[k] - .5) * .34 + (b[k] - .5) * .08; o.h = b[k] * .0007 + a[k] * .002; o.r = v; o.g = v * .985; o.b = v * .95; o.ru = .62 + (a[k] - .5) * .4; }); },
  azulejo() { const n = 512, S = .6, W = .15, A = .075, a = fbm(n, 8, 8, 3, 331); return lamina(n, S, (o, k, x, y) => { const f = Math.floor(y / A + 1e-6), q = (x + (f % 2) * W / 2) % S, i = Math.floor(q / W), fx = q - i * W, fy = y - f * A, e = Math.min(fx, W - fx, fy, A - fy), m = sua(.0006, .0022, e), t = dado(i, f, 4); o.h = sua(.0006, .008, e) * .0020 + a[k] * .0006; const v = .95 + (t - .5) * .06; o.r = v * m + .74 * (1 - m); o.g = v * m + .73 * (1 - m); o.b = v * m + .70 * (1 - m); o.ru = m * .10 + (1 - m) * .8; }, { rad: .004 }); },
  pared() { const n = 512, a = fbm(n, 110, 110, 3, 341), b = fbm(n, 5, 5, 4, 342); return lamina(n, 1.6, (o, k) => { const v = .965 + (b[k] - .5) * .05 + (a[k] - .5) * .02; o.h = a[k] * .0009 + b[k] * .0022; o.r = v; o.g = v; o.b = v * .995; o.ru = .86 + (a[k] - .5) * .1; }); },
  tablas() { const n = 512, S = 1.5, W = .15, a = fbm(n, 90, 5, 4, 351), b = fbm(n, 6, 6, 4, 352); return lamina(n, S, (o, k, x, y) => { const i = Math.floor(x / W + 1e-6), fx = x - i * W, m = sua(0, .004, Math.min(fx, W - fx) - .001), t = dado(i, 1, 3), g = a[(k + i * 61 * n) % (n * n)], v = (.84 + (t - .5) * .22 + (g - .5) * .40 + (b[k] - .5) * .16) * (.38 + .62 * m); o.h = m * .003 + g * .0009; o.r = v; o.g = v * .96; o.b = v * .9; o.ru = .8; }, { rad: .006 }); },
  mueble() { const n = 512, S = 1, a = fbm(n, 3, 70, 5, 361), b = fbm(n, 2, 12, 3, 362), c = fbm(n, 20, 150, 2, 363); return lamina(n, S, (o, k, x, y) => { const g = a[k], v = .95 + (g - .5) * .40 + (b[k] - .5) * .22 - sua(.72, .9, c[k]) * .10; o.h = g * .00018 - sua(.72, .9, c[k]) * .00016; o.r = v; o.g = v * .985; o.b = v * .955; o.ru = .42 + (g - .5) * .20; }, { som: 0 }); },
  pano() { const n = 512, S = .32, H = 80, b = fbm(n, 4, 4, 4, 371), c = fbm(n, 90, 90, 2, 372); return lamina(n, S, (o, k, x, y) => { const u = x / S * H, w = y / S * H, i = Math.floor(u), j = Math.floor(w), s = (i + j) % 2, fu = u - i - .5, fw = w - j - .5, h = s ? (1 - fu * fu * 4) * (.7 + .3 * (1 - fw * fw * 4)) : (1 - fw * fw * 4) * (.7 + .3 * (1 - fu * fu * 4)); o.h = h * .0007 + c[k] * .0005 + b[k] * .003; const v = .84 + h * .12 + (c[k] - .5) * .16 + (b[k] - .5) * .08; o.r = v; o.g = v; o.b = v * .99; o.ru = .95; }, { rad: .003 }); },
  pelo() { const n = 512, S = .6, a = fbm(n, 150, 150, 2, 381), b = fbm(n, 14, 14, 3, 382); return lamina(n, S, (o, k) => { o.h = a[k] * .006 + b[k] * .004; const v = .80 + (a[k] - .5) * .55 + (b[k] - .5) * .18; o.r = v; o.g = v * .99; o.b = v * .97; o.ru = 1; }, { rad: .006 }); },
  marmol() { const n = 512, S = .8, a = fbm(n, 130, 130, 2, 391), b = fbm(n, 6, 6, 5, 392); return lamina(n, S, (o, k) => { const v = .92 + (b[k] - .5) * .22 - sua(.62, .78, a[k]) * .22 + sua(.30, .18, a[k]) * .10; o.h = 0; o.r = v; o.g = v * .99; o.b = v * .97; o.ru = .16 + b[k] * .12; }, { som: 0 }); }
};
export const tela = k => TELAS[k]();
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) onmessage = e => { const k = e.data, l = tela(k); postMessage({ k, l }, [l.A.buffer, l.V.buffer, l.Z.buffer]); };
