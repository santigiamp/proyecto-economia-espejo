/* Economía Espejo · materiales del pueblo en 3D.
   Todas las texturas se calculan acá, con su relieve y su rugosidad, y se repiten: el uv de las piezas está en metros.
   El color de cada pieza va en sus vértices y multiplica a la textura, así una sola textura sirve para muchos colores. */
import * as T from 'three';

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
const fbm = (n, cx, cy, oct, s) => { const o = new Float32Array(n * n); let a = 1, t = 0; for (let i = 0; i < oct; i++) { if (cx << i > n || cy << i > n) break; const c = capa(n, cx << i, cy << i, s + i * 17); for (let k = 0; k < o.length; k++) o[k] += c[k] * a; t += a; a *= .5; } for (let k = 0; k < o.length; k++) o[k] /= t; return o; };
const borra = (h, n, r) => { // desenfoque de caja que da la vuelta por los bordes
  const a = new Float32Array(h.length), b = new Float32Array(h.length), w = 1 / (2 * r + 1), m = n - 1;
  for (let y = 0; y < n; y++) { let s = 0; const f = y * n; for (let x = -r; x <= r; x++) s += h[f + (x & m)]; for (let x = 0; x < n; x++) { a[f + x] = s * w; s += h[f + (x + r + 1 & m)] - h[f + (x - r & m)]; } }
  for (let x = 0; x < n; x++) { let s = 0; for (let y = -r; y <= r; y++) s += a[(y & m) * n + x]; for (let y = 0; y < n; y++) { b[y * n + x] = s * w; s += a[(y + r + 1 & m) * n + x] - a[(y - r & m) * n + x]; } }
  return b;
};
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, sua = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const dado = (a, b, s = 0) => { let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 1, 668265263) ^ Math.imul(s + 1, 2246822519); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };

// ───── de una función por punto a tres láminas: color, relieve y rugosidad con sombra de rendijas ─────
const lamina = (n, S, fn, { som = 1, rad = .02 } = {}) => { // S: metros que cubre; h, en metros
  const N = n * n, m = n - 1, A = new Uint8Array(N * 4), V = new Uint8Array(N * 4), Z = new Uint8Array(N * 4), H = new Float32Array(N), O = { h: 0, r: 1, g: 1, b: 1, ru: .9 };
  for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++, k++) { fn(O, k, x / n * S, y / n * S); H[k] = O.h; const i = k * 4; A[i] = cl(O.r) * 255; A[i + 1] = cl(O.g) * 255; A[i + 2] = cl(O.b) * 255; A[i + 3] = 255; Z[i + 1] = cl(O.ru) * 255; Z[i + 2] = 255; Z[i + 3] = 255; }
  const e = n / S / 2, B = borra(H, n, Math.max(1, Math.round(rad / S * n)));
  for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++, k++) {
    const dx = (H[y * n + (x + 1 & m)] - H[y * n + (x - 1 & m)]) * e, dy = (H[(y + 1 & m) * n + x] - H[(y - 1 & m) * n + x]) * e, l = 1 / Math.sqrt(dx * dx + dy * dy + 1), i = k * 4;
    V[i] = (-dx * l * .5 + .5) * 255; V[i + 1] = (-dy * l * .5 + .5) * 255; V[i + 2] = (l * .5 + .5) * 255; V[i + 3] = 255; Z[i] = cl(1 - (B[k] - H[k]) / rad * 3.2 * som, .15, 1) * 255;
  }
  const t = (d, c) => { const q = new T.DataTexture(d, n, n, T.RGBAFormat); q.wrapS = q.wrapT = T.RepeatWrapping; q.magFilter = T.LinearFilter; q.minFilter = T.LinearMipmapLinearFilter; q.generateMipmaps = true; if (c) q.colorSpace = T.SRGBColorSpace; q.repeat.set(1 / S, 1 / S); q.needsUpdate = true; return q; };
  return { map: t(A, 1), normalMap: t(V), roughnessMap: t(Z) };
};

const HECHAS = { // cada una arma sus tres láminas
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
  onda() { const n = 256, a = fbm(n, 7, 9, 4, 195), b = fbm(n, 19, 14, 3, 196); return lamina(n, 4, (o, k) => { o.h = a[k] * .1 + b[k] * .03; o.r = o.g = o.b = .92 + (a[k] - .5) * .1; o.ru = .1; }); }
};
const vitral = () => { // vidrio emplomado: rombos de color, sin figuras
  const n = 512, P = [[.16, .24, .55], [.55, .13, .14], [.70, .50, .16], [.14, .40, .34], [.42, .22, .46], [.62, .60, .48], [.20, .38, .60]], a = fbm(n, 30, 30, 3, 201);
  return lamina(n, 1.6, (o, k, x, y) => { const p = (x + y) / .2, q = (x - y) / .2 + 16, i = Math.floor(p), j = Math.floor(q), fp = p - i, fq = q - j, m = sua(.05, .09, Math.min(fp, 1 - fp, fq, 1 - fq)), c = P[Math.floor(dado(i % 8, j % 8, 5) * 7)], w = (.75 + (a[k] - .5) * .7) * m, l = .05 * (1 - m); o.h = (1 - m) * .006 + a[k] * .003; o.r = c[0] * w + l; o.g = c[1] * w + l; o.b = c[2] * w + l; o.ru = .25 + (1 - m) * .5; });
};

// ───── carteles: letras y señales en una sola lámina. Las palabras son genéricas; con * van en letra de edificio público ─────
const FILAS = 16, COLS = 4, PALABRAS = ['SUPERMERCADO', 'DISTRIBUIDORA', 'PELUQUERÍA', 'ESTUDIO CONTABLE', 'LIMPIEZA', 'SEGUROS', 'ROPA', 'COMISARÍA', '*CENSO', 'FARMACIA', 'INMOBILIARIA', 'INTERNET', 'CLÍNICA', 'HOSPITAL', 'GUARDIA', 'ELECTRO Y AUTOS', 'BAR', 'HOTEL', 'TERMINAL', 'TALLER', 'ACEITERA', 'COOPERATIVA', 'ESTANCIA', 'CORRALÓN', 'CONSTRUCTORA', '*BANCO NORTE', '*BANCO SUR', '*BANCO CENTRAL', '*BOLSA DE COMERCIO', '*INSTITUTO', '*ESCUELA', 'AEROPUERTO', 'METALÚRGICA', 'CENTRAL ELÉCTRICA', 'AGUA POTABLE', 'GAS', 'INFLAMABLE', 'LIBRE', 'ABIERTO', '*CASA DE GOBIERNO', '*CONGRESO', 'SE ALQUILA', 'OBRA', 'PASAJES', '1', '2', '3', '4'];
const DIBUJOS = {
  cruz(g, w, h) { const s = h * .8, k = s * .3; g.fillRect((w - k) / 2, (h - s) / 2, k, s); g.fillRect((w - s) / 2, (h - k) / 2, s, k); },
  flecha(g, w, h) { g.lineWidth = h * .13; g.beginPath(); g.moveTo(w * .2, h / 2); g.lineTo(w * .76, h / 2); g.moveTo(w * .62, h * .16); g.lineTo(w * .78, h / 2); g.lineTo(w * .62, h * .84); g.stroke(); },
  reloj(g, w, h) {
    const r = h * .47, circ = (q, l) => { g.lineWidth = l; g.beginPath(); g.arc(0, 0, q, 0, 7); g.stroke(); }, raya = (a, b, c, l) => { g.lineWidth = l; g.beginPath(); g.moveTo(Math.cos(a) * r * b, Math.sin(a) * r * b); g.lineTo(Math.cos(a) * r * c, Math.sin(a) * r * c); g.stroke(); };
    g.translate(w / 2, h / 2); g.fillStyle = '#f3efe2'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.strokeStyle = '#1d2226'; circ(r * .93, 3); circ(r * .7, 1.2); for (let i = 0; i < 60; i++) raya(i * Math.PI / 30, i % 5 ? .88 : .73, .91, i % 5 ? .8 : 4); raya(-.45, -.16, .82, 3.4); raya(2.5, -.14, .55, 5); g.fillStyle = '#1d2226'; g.beginPath(); g.arc(0, 0, 4.5, 0, 7); g.fill();
  },
  rayas(g, w, h) { for (let i = -2; i < 10; i++) { g.beginPath(); g.moveTo(i * 64, h); g.lineTo(i * 64 + 32, h); g.lineTo(i * 64 + 32 + h, 0); g.lineTo(i * 64 + h, 0); g.fill(); } },
  sol(g, w, h) { g.translate(w / 2, h / 2); for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.beginPath(); g.moveTo(-5, 22); g.lineTo(0, 56); g.lineTo(5, 22); g.fill(); } g.beginPath(); g.arc(0, 0, 26, 0, 7); g.fill(); },
  menu(g, w, h) { g.fillStyle = '#23302b'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8e4d4'; for (let i = 0; i < 7; i++) { g.fillRect(20, 14 + i * 15, 60 + dado(i, 3) * 190, 4); g.fillRect(420 - dado(i, 5) * 20, 14 + i * 15, 60, 4); } },
  afiches(g) { const C = ['#c8b48a', '#7f9a9c', '#b8705a', '#d9d2c0', '#8a9a6c', '#6b7f9a']; for (let i = 0; i < 6; i++) { g.fillStyle = C[i]; g.fillRect(i * 85 + 4, 6, 76, 116); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(i * 85 + 10, 12, 64, 44); g.fillStyle = 'rgba(40,40,40,.6)'; for (let j = 0; j < 5; j++) g.fillRect(i * 85 + 12, 64 + j * 11, 30 + dado(i, j) * 30, 4); } }
};
const NOMBRES = [...PALABRAS.map(p => p.replace('*', '')), ...Object.keys(DIBUJOS)];
export const cartelUV = p => { const i = NOMBRES.indexOf(p), c = i % COLS, f = Math.floor(i / COLS); return i < 0 ? null : [c / COLS + .002, 1 - (f + 1) / FILAS + .002, (c + 1) / COLS - .002, 1 - f / FILAS - .002]; }; // cada celda es cuatro veces más ancha que alta
const letras = () => {
  const c = document.createElement('canvas'), W = 512, H = 128; c.width = W * COLS; c.height = H * FILAS; const g = c.getContext('2d');
  NOMBRES.forEach((p, i) => {
    const x = (i % COLS) * W, y = Math.floor(i / COLS) * H; g.save(); g.beginPath(); g.rect(x + 2, y + 2, W - 4, H - 4); g.clip(); g.translate(x, y); g.fillStyle = g.strokeStyle = '#fff';
    if (DIBUJOS[p]) DIBUJOS[p](g, W, H); else { g.font = PALABRAS[i][0] === '*' ? '600 100px "Liberation Serif","Times New Roman",serif' : '700 104px "Liberation Sans",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const k = Math.min(1, (W - 28) / g.measureText(p).width); g.translate(W / 2, H / 2 + 6); g.scale(k, Math.min(1, k * 1.7)); g.fillText(p, 0, 0); }
    g.restore();
  });
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
};
const follaje = () => {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), R = azar(5);
  for (let i = 0; i < 190; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * n * .41, l = 8 + R() * 9, v = 120 + R() * 135 | 0; g.save(); g.translate(n / 2 + Math.cos(a) * r, n / 2 + Math.sin(a) * r); g.rotate(R() * 6.283); g.fillStyle = `rgb(${v},${v},${v * .9 | 0})`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -l * .6, l, 0); g.quadraticCurveTo(0, l * .6, -l, 0); g.fill(); g.restore(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
};

// ───── el paso del tiempo: manchas grandes, barro al pie, chorreados y verdín. Sale de la posición en el mundo, así nada se repite ─────
const VMUNDO = 'varying vec3 vMundo;varying vec3 vNMundo;\n', PMUNDO = `
vec4 pMu=vec4(transformed,1.);vec3 nMu=objectNormal;
#ifdef USE_INSTANCING
pMu=instanceMatrix*pMu;nMu=mat3(instanceMatrix)*nMu;
#endif
vMundo=(modelMatrix*pMu).xyz;vNMundo=normalize(mat3(modelMatrix)*nMu);`;
const tras = (s, nombre, mas) => s.replace(`#include <${nombre}>`, `#include <${nombre}>\n${mas}`);
export { lamina, fbm, dado, sua };
const gasta = (m, U, { macro = .16, base = .5, chorro = .25, musgo = 0, oxido = 0 } = {}) => {
  const f = v => v.toFixed(3);
  m.onBeforeCompile = s => {
    s.uniforms.uRuido = U.uRuido; s.vertexShader = VMUNDO + tras(s.vertexShader, 'project_vertex', PMUNDO);
    s.fragmentShader = VMUNDO + 'uniform sampler2D uRuido;\n' + tras(s.fragmentShader, 'color_fragment', `
      float pared=smoothstep(.62,.35,abs(vNMundo.y)),largo=dot(vMundo.xz,normalize(vec2(-vNMundo.z,vNMundo.x)+1e-4));vec2 pu=mix(vMundo.xz,vec2(largo,vMundo.y),pared);
      float g1=texture2D(uRuido,pu*.023).r,g2=texture2D(uRuido,pu*.13+.37).g;diffuseColor.rgb*=mix(${f(1 - macro)},${f(1 + macro * .55)},g1*.55+g2*.45);
      ${base ? `diffuseColor.rgb*=mix(vec3(1.),vec3(.58,.52,.43),pared*smoothstep(1.15,0.,vMundo.y+(g2-.5)*1.5)*${f(base)});` : ''}
      ${chorro ? `float ch=texture2D(uRuido,vec2(largo*.42,vMundo.y*.022+.2)).b*.7+g1*.3;diffuseColor.rgb*=mix(vec3(1.),vec3(.64,.62,.57),pared*smoothstep(.50,.80,ch)*${f(chorro)});` : ''}
      ${musgo ? `diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.50,.52,.42)+vec3(.010,.013,.004),(1.-pared*.8)*smoothstep(.50,.74,g2*.6+g1*.4)*${f(musgo)});` : ''}
      ${oxido ? `float ox=smoothstep(.60,.86,g2*.5+texture2D(uRuido,pu*.31).b*.32+g1*.25);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.085,.04),ox*${f(oxido)});` : ''}`);
  };
  m.customProgramCacheKey = () => 'gasta' + [macro, base, chorro, musgo, oxido]; return m;
};

// ───── vidrio: detrás de cada ventana hay un cuarto con paredes, muebles, cortinas o persiana, y de noche una luz a su hora ─────
/* Atributos propios: aLuz (0 a 1, en qué momento de la noche se prende; más de .68, no se prende) y aHoja (ancho, alto, tipo, semilla).
   Tipo: 0 casa, 1 local, 2 oficina, 3 galpón, 4 cerrada; con 10 más dibuja también el marco, para la versión de lejos. uv en metros desde abajo a la izquierda. */
const vidriera = (m, U) => {
  m.onBeforeCompile = s => {
    s.uniforms.uNoche = U.uNoche; s.uniforms.uTarde = U.uTarde;
    s.vertexShader = VMUNDO + 'attribute float aLuz;attribute vec4 aHoja;varying float vLuz;varying vec4 vHoja;varying vec2 vPos;varying vec3 vMira;\n' + tras(s.vertexShader, 'project_vertex', PMUNDO + `
      vLuz=aLuz;vHoja=aHoja;vPos=uv;vec3 cM=vMundo-cameraPosition,tM=normalize(abs(vNMundo.y)>.95?vec3(1.,0.,0.):vec3(vNMundo.z,0.,-vNMundo.x)),bM=cross(vNMundo,tM);vMira=vec3(dot(cM,tM),dot(cM,bM),-dot(cM,vNMundo));`);
    s.fragmentShader = VMUNDO + `uniform float uNoche,uTarde;varying float vLuz;varying vec4 vHoja;varying vec2 vPos;varying vec3 vMira;
      float hz(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      vec3 cosas(vec2 k,float s){float a=hz(floor(k)+s);return mix(vec3(.30+.5*a),vec3(.30+.5*hz(floor(k)+s+3.1),.28+.4*a,.24+.4*hz(floor(k)+s+7.7)),.45)*(.55+.45*step(fract(k.y),.55+.4*a));}
      vec3 cuarto(vec2 p,vec3 d,float tipo,float se,float W,float H,out float dist){
        bool casa=tipo<.5,local=!casa&&tipo<1.5;float lado=casa?1.+se:.35,A=casa?H+.45:H+.5,B=casa?-.95:-.25,F=casa?3.2+se*1.4:(local?5.:6.5);d.z=max(d.z,.02);
        float tx=(d.x>0.?W+lado-p.x:-lado-p.x)/(abs(d.x)<1e-4?1e-4:d.x),ty=(d.y>0.?A-p.y:B-p.y)/(abs(d.y)<1e-4?1e-4:d.y),tz=F/d.z,t=min(tx,min(ty,tz));vec3 q=vec3(p,0.)+d*t,c;dist=q.z/F;
        vec3 pa=casa?mix(vec3(.80,.74,.62),vec3(.62,.70,.70),step(.5,fract(se*7.3))):vec3(.80,.80,.76);
        if(t==ty){c=d.y>0.?vec3(.86):mix(vec3(.42,.28,.17),vec3(.50,.47,.42),step(.6,fract(se*3.7)));if(d.y>0.&&!casa)c+=1.6*step(.8,fract(q.z*.55))*step(.35,abs(fract(q.x*.42)-.5));}
        else if(t==tz){c=pa*.9;
          if(casa){c=mix(c,vec3(.24,.16,.11),step(abs(q.x-W*.5-(se-.5)*1.6),.75)*step(q.y,.55));c=mix(c,vec3(.35,.40,.42)*(.6+se),step(abs(q.x-W*.5+(se-.5)*1.5),.38)*step(abs(q.y-1.05),.27));}
          else if(local){vec2 k=vec2(q.x*4.6,q.y*2.4);c=mix(vec3(.45,.40,.34),cosas(k,se),step(.10,fract(k.y))*step(.12,fract(k.x))*step(q.y,2.1));}
          else c=mix(c,vec3(.30,.33,.36),step(q.y,.8)*step(.2,fract(q.x*.5)));}
        else{c=pa*.72;if(local){vec2 k=vec2(q.z*4.6,q.y*2.4);c=mix(vec3(.4,.36,.3),cosas(k,se*3.),step(.10,fract(k.y))*step(.12,fract(k.x))*step(q.y,2.1));}}
        return c;}
      ` + tras(tras(tras(tras(tras(s.fragmentShader, 'color_fragment', `
      float lejos=step(9.5,vHoja.z),tipo=vHoja.z-10.*lejos,se=vHoja.w,W=vHoja.x,H=vHoja.y,opaco=0.,cort=0.,ples=0.,marco=0.,dist;vec3 dentro=cuarto(vPos,normalize(vMira),tipo,se,W,H,dist),tapa=vec3(0.);
      float cerrada=step(3.5,tipo),lama=fract(vPos.y*21.);lama=.55+.45*smoothstep(0.,.35,lama)*smoothstep(1.,.8,lama);
      float prende=(1.-cerrada)*smoothstep(vLuz*.82,vLuz*.82+.12,uNoche)*step(vLuz,.68)*step(uTarde*.9,1.0005-fract(vLuz*17.31)*.999);if(tipo>.5&&tipo<2.5)prende=max(prende,smoothstep(.35,.6,uNoche)*step(vLuz,.8)*step(uTarde,.5));
      if(tipo<.5){float k=fract(se*5.17),ab=k<.25?.5:(k<.8?.10+.22*fract(se*11.3):0.),u=min(vPos.x,W-vPos.x)/W;ples=.5+.5*sin(vPos.x*44.+sin(vPos.y*2.+se*9.)*1.1);cort=smoothstep(ab+.012,ab-.004,u)*step(.001,ab)*(k<.25?.86:1.);
        float pe=fract(se*29.7),ba=pe<.42?0.:(pe<.88?.12+.5*fract(se*41.9):1.);if(vPos.y>H*(1.-ba)){opaco=1.;cort=0.;tapa=mix(vec3(.70,.67,.60),mix(vec3(.42,.35,.27),vec3(.62,.62,.60),fract(se*3.3)),step(.45,fract(se*13.1)))*lama;}}
      else if(tipo>1.5&&tipo<2.5){float pe=fract(se*19.7);if(pe>.45&&vPos.y>H*(1.-pe*.7)){cort=.9*smoothstep(.12,.3,fract(vPos.y*28.));ples=.6;}}
      if(cerrada>.5){opaco=1.;tapa=vec3(.46,.42,.36)*lama;}
      if(lejos>.5){float n=max(2.,floor(W/.95+.5)),c=abs(fract(vPos.x/W*n)-.5)*W/n;marco=max(step(min(min(vPos.x,W-vPos.x),min(vPos.y,H-vPos.y)),.07),step(.5*W/n-c,.035));}
      vec3 cCor=mix(vec3(.80,.77,.70),vec3(.66,.60,.52),fract(se*8.9))*(.62+.38*ples);dentro=mix(dentro*mix(1.,.30,dist),cCor*1.25,cort);
      float sucio=tipo>2.5&&cerrada<.5?.35:.03,tapado=max(opaco,marco);diffuseColor.rgb=mix(mix(mix(vec3(.004)+vec3(.30,.29,.25)*sucio,cCor*.42,cort),tapa,opaco),vec3(.74,.73,.69),marco);
      vec3 calida=tipo>.5?vec3(1.,.90,.74):mix(vec3(1.,.66,.34),vec3(1.,.80,.56),fract(se*6.1)),brillo=dentro*((tipo>.5&&tipo<2.5?.40:.19)*(1.-uNoche)+calida*prende*(tipo>.5?.95:1.15))*(1.-tapado)*mix(1.,.55,sucio);`),
      'roughnessmap_fragment', 'roughnessFactor=mix(mix(.045,.35,sucio),.75,tapado);'),
      'normal_fragment_maps', 'normal=normalize(normal+(1.-tapado)*((vec3(hz(vec2(se,1.)),hz(vec2(se,2.)),.5)-.5)*.035+.006*vec3(sin(vPos.y*3.1+se*20.),sin(vPos.x*2.7+se*30.),0.)));'), // cada paño, apenas torcido
      'emissivemap_fragment', 'totalEmissiveRadiance+=brillo;'),
      'lights_physical_fragment', 'material.specularColor=mix(vec3(.10),vec3(.03),tapado);');
  };
  m.customProgramCacheKey = () => 'vidriera'; return m;
};

/* materiales(ren) → objeto con cada MeshStandardMaterial por su nombre (sin acentos; «hormigón» y «adoquín» también andan) y noche(k, tarde).
   k: 0 de día, 1 de noche. tarde (opcional, 0 a 1): a medida que se hace tarde se apagan las ventanas. */
export function materiales(ren) {
  const ani = Math.min(8, ren ? ren.capabilities.getMaxAnisotropy() : 8), U = { uNoche: { value: 0 }, uTarde: { value: 0 }, uRuido: { value: null } }, M = {};
  { const n = 256, C = [fbm(n, 6, 6, 5, 1), fbm(n, 9, 9, 5, 2), fbm(n, 24, 24, 3, 3)], d = new Uint8Array(n * n * 4).fill(255); C.forEach((c, j) => { for (let i = 0; i < n * n; i++) d[i * 4 + j] = cl((c[i] - .5) * 1.7 + .5) * 255; }); const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; U.uRuido.value = t; }
  const std = o => new T.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 1, ...o });
  const de = (nombre, g, { nor = 1, ...r } = {}, t = nombre) => { const L = HECHAS[t](); for (const k in L) L[k].anisotropy = ani; M[nombre] = gasta(std({ ...L, aoMap: L.roughnessMap, normalScale: new T.Vector2(nor, nor), ...r }), U, g); };
  de('revoque', { macro: .12, base: .45, chorro: .22 }); de('ladrillo', { macro: .16, base: .4, chorro: .28 }); de('bloque', { macro: .2, base: .5, chorro: .3 }); de('piedra', { macro: .2, base: .45, chorro: .5 });
  de('teja', { macro: .24, base: 0, chorro: 0, musgo: .55 }, { nor: 1.1 }); de('pizarra', { macro: .2, base: 0, chorro: .1, musgo: .35 }); de('chapa', { macro: .2, base: .2, chorro: .3, musgo: .1, oxido: .8 }, { metalness: .35 }); de('madera', { macro: .14, base: .3, chorro: .15 });
  de('hormigon', { macro: .2, base: .3, chorro: .55, musgo: .22 }); de('losa', { macro: .2, base: 0, chorro: 0, musgo: .4 }); de('metal', { macro: .1, base: .22, chorro: .16 }, { metalness: .3 }); de('roca', { macro: .25, base: .1, chorro: .3, musgo: .25 }, { nor: 1.2 });
  de('asfalto', { macro: .2, base: 0, chorro: 0 }); de('vereda', { macro: .16, base: 0, chorro: 0, musgo: .18 }); de('adoquin', { macro: .18, base: 0, chorro: 0, musgo: .2 }); de('pasto', { macro: .34, base: 0, chorro: 0 }); de('tierra', { macro: .26, base: 0, chorro: 0 }); de('grava', { macro: .2, base: 0, chorro: 0 }); de('arena', { macro: .16, base: 0, chorro: 0 });
  de('tela', { macro: .1, base: 0, chorro: .15 }, { side: T.DoubleSide }); de('agua', { macro: .05, base: 0, chorro: 0 }, { roughness: .5, nor: .35 }, 'onda');
  M.agua.color.set(0x6a8a90); M.agua.envMapIntensity = .7;
  M.liso = gasta(std({ map: M.revoque.map, normalMap: M.revoque.normalMap, normalScale: new T.Vector2(.4, .4), roughness: .7 }), U, { macro: .1, base: .3, chorro: .3 }); // pintura: marcos, molduras y piezas chicas
  M.vidrio = vidriera(std({ roughness: .05 }), U);
  { const L = vitral(); M.vitral = std({ ...L, emissive: 0xffb070, emissiveMap: L.map, emissiveIntensity: .05 }); }
  { const t = letras(); M.cartel = std({ map: t, alphaTest: .42, roughness: .55, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); M.cartel.onBeforeCompile = s => { s.fragmentShader = tras(s.fragmentShader, 'emissivemap_fragment', 'totalEmissiveRadiance*=vColor;'); }; M.cartel.customProgramCacheKey = () => 'cartel'; }
  M.hoja = std({ map: follaje(), alphaTest: .35, side: T.DoubleSide, roughness: .8 }); M.hoja.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal),nonPerturbedNormal=normal;float faceDirection=1.;'); }; M.hoja.customProgramCacheKey = () => 'hoja'; M.lampara = std({ roughness: .35, emissive: 0xffd9a0, emissiveIntensity: 0 }); M.lampara.onBeforeCompile = s => { s.fragmentShader = tras(s.fragmentShader, 'emissivemap_fragment', 'totalEmissiveRadiance*=vColor*vColor;'); }; M.lampara.customProgramCacheKey = () => 'lampara';
  for (const k in M) M[k].name = k;
  const noche = (k, tarde = 0) => { U.uNoche.value = k; U.uTarde.value = tarde; M.vitral.emissiveIntensity = .05 + k * 1.5; M.cartel.emissiveIntensity = k * .75; M.lampara.emissiveIntensity = k * 3.2; };
  Object.defineProperties(M, { noche: { value: noche }, 'hormigón': { value: M.hormigon }, 'adoquín': { value: M.adoquin } }); return M; // estos no salen al recorrer los materiales
}
