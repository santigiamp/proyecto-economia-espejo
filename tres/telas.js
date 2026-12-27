/* Economía Espejo en 3D · las telas: de cada pared, techo o piso, tres láminas de números (color, relieve, y rugosidad con sombra).
   No usa la placa ni la página, así que también corre aparte: app.js abre este archivo en otros núcleos apenas arranca y se las pide de a una. */
// ───── azar con semilla y ruido que se repite sin costura ─────
export const azar = s => {
  let a = (s * 2654435761) >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const capa = (n, cx, cy, s) => {
  // ruido suave de cx × cy celdas en una lámina de n × n
  const R = azar(s),
    g = new Float32Array(cx * cy).map(() => R()),
    o = new Float32Array(n * n),
    X0 = new Int32Array(n),
    X1 = new Int32Array(n),
    FX = new Float32Array(n);
  for (let x = 0; x < n; x++) {
    const f = (x / n) * cx,
      i = Math.floor(f),
      t = f - i;
    X0[x] = i % cx;
    X1[x] = (i + 1) % cx;
    FX[x] = t * t * (3 - 2 * t);
  }
  for (let y = 0, k = 0; y < n; y++) {
    const f = (y / n) * cy,
      j = Math.floor(f),
      t = f - j,
      fy = t * t * (3 - 2 * t),
      a = (j % cy) * cx,
      b = ((j + 1) % cy) * cx;
    for (let x = 0; x < n; x++, k++) {
      const p = g[a + X0[x]],
        q = g[a + X1[x]],
        r = g[b + X0[x]],
        z = g[b + X1[x]],
        u = p + (q - p) * FX[x],
        v = r + (z - r) * FX[x];
      o[k] = u + (v - u) * fy;
    }
  }
  return o;
};
export const fbm = (n, cx, cy, oct, s) => {
  const o = new Float32Array(n * n);
  let a = 1,
    t = 0;
  for (let i = 0; i < oct; i++) {
    if (cx << i > n || cy << i > n) break;
    const c = capa(n, cx << i, cy << i, s + i * 17);
    for (let k = 0; k < o.length; k++) o[k] += c[k] * a;
    t += a;
    a *= 0.5;
  }
  for (let k = 0; k < o.length; k++) o[k] /= t;
  return o;
};
const borra = (h, n, r) => {
  // desenfoque de caja que da la vuelta por los bordes
  const a = new Float32Array(h.length),
    b = new Float32Array(h.length),
    w = 1 / (2 * r + 1),
    m = n - 1;
  for (let y = 0; y < n; y++) {
    let s = 0;
    const f = y * n;
    for (let x = -r; x <= r; x++) s += h[f + (x & m)];
    for (let x = 0; x < n; x++) {
      a[f + x] = s * w;
      s += h[f + ((x + r + 1) & m)] - h[f + ((x - r) & m)];
    }
  }
  for (let x = 0; x < n; x++) {
    let s = 0;
    for (let y = -r; y <= r; y++) s += a[(y & m) * n + x];
    for (let y = 0; y < n; y++) {
      b[y * n + x] = s * w;
      s += a[((y + r + 1) & m) * n + x] - a[((y - r) & m) * n + x];
    }
  }
  return b;
};
export const acota = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x),
  sua = (a, b, x) => {
    x = acota((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  };
export const dado = (a, b, s = 0) => {
  let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 1, 668265263) ^ Math.imul(s + 1, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

// ───── de una función por punto a tres láminas: color, relieve y rugosidad con sombra de rendijas ─────
export const lamina = (n, S, fn, { som = 1, rad = 0.02 } = {}) => {
  // S: metros que cubre; h, en metros
  const N = n * n,
    m = n - 1,
    A = new Uint8Array(N * 4),
    V = new Uint8Array(N * 4),
    Z = new Uint8Array(N * 4),
    H = new Float32Array(N),
    O = { h: 0, r: 1, g: 1, b: 1, ru: 0.9 };
  for (let y = 0, k = 0; y < n; y++)
    for (let x = 0; x < n; x++, k++) {
      fn(O, k, (x / n) * S, (y / n) * S);
      H[k] = O.h;
      const i = k * 4;
      A[i] = acota(O.r) * 255;
      A[i + 1] = acota(O.g) * 255;
      A[i + 2] = acota(O.b) * 255;
      A[i + 3] = 255;
      Z[i + 1] = acota(O.ru) * 255;
      Z[i + 2] = 255;
      Z[i + 3] = 255;
    }
  const e = n / S / 2,
    B = borra(H, n, Math.max(1, Math.round((rad / S) * n)));
  for (let y = 0, k = 0; y < n; y++)
    for (let x = 0; x < n; x++, k++) {
      const dx = (H[y * n + ((x + 1) & m)] - H[y * n + ((x - 1) & m)]) * e,
        dy = (H[((y + 1) & m) * n + x] - H[((y - 1) & m) * n + x]) * e,
        l = 1 / Math.sqrt(dx * dx + dy * dy + 1),
        i = k * 4;
      V[i] = (-dx * l * 0.5 + 0.5) * 255;
      V[i + 1] = (-dy * l * 0.5 + 0.5) * 255;
      V[i + 2] = (l * 0.5 + 0.5) * 255;
      V[i + 3] = 255;
      Z[i] = acota(1 - ((B[k] - H[k]) / rad) * 3.2 * som, 0.15, 1) * 255;
    }
  return { n, S, A, V, Z };
};

const TELAS = {
  // cada una arma sus tres láminas
  revoque() {
    const n = 1024,
      a = fbm(n, 128, 128, 3, 3),
      b = fbm(n, 5, 7, 4, 5),
      c = fbm(n, 40, 26, 3, 8);
    return lamina(
      n,
      2.5,
      (o, k) => {
        const v = 0.92 + (a[k] - 0.5) * 0.1 + (b[k] - 0.5) * 0.08;
        o.h = a[k] * 0.0019 + c[k] * 0.0024 + b[k] * 0.004;
        o.r = v;
        o.g = v * 0.995;
        o.b = v * 0.985;
        o.ru = 0.86 + (c[k] - 0.5) * 0.16;
      },
      { rad: 0.012 }
    );
  },
  ladrillo() {
    const n = 1024,
      S = 2,
      a = fbm(n, 90, 90, 4, 11),
      b = fbm(n, 24, 24, 3, 12),
      W = 0.25,
      A = S / 24;
    return lamina(
      n,
      S,
      (o, k, x, y) => {
        const f = Math.floor(y / A),
          q = x + ((f % 2) * W) / 2,
          i = Math.floor(q / W) % 8,
          fx = ((q / W) % 1) * W,
          fy = y - f * A,
          m = sua(0, 0.0035, Math.min(fx, W - fx, fy, A - fy) - 0.0052 + (b[k] - 0.5) * 0.006),
          r = dado(i, f),
          gr = a[k] - 0.5;
        o.h = m * (0.0065 + dado(i, f, 2) * 0.0025) + a[k] * 0.0032;
        const L = (0.94 + gr * 0.35) * (0.8 + r * 0.34) * (r > 0.9 ? 0.62 : 1),
          M = 0.62 + gr * 0.3,
          d = dado(i, f, 5);
        o.r = M * (1 - m) + 0.66 * L * m;
        o.g = M * 0.96 * (1 - m) + (0.375 + d * 0.05) * L * m;
        o.b = M * 0.88 * (1 - m) + (0.275 + d * 0.03) * L * m;
        o.ru = 0.9 - m * 0.06;
      },
      { rad: 0.014 }
    );
  },
  bloque() {
    const n = 512,
      S = 2,
      a = fbm(n, 80, 80, 3, 21),
      b = fbm(n, 20, 20, 3, 22),
      W = S / 6,
      A = S / 10;
    return lamina(n, S, (o, k, x, y) => {
      const f = Math.floor(y / A),
        q = x + ((f % 2) * W) / 2,
        i = Math.floor(q / W) % 6,
        fx = ((q / W) % 1) * W,
        fy = y - f * A,
        m = sua(0, 0.006, Math.min(fx, W - fx, fy, A - fy) - 0.007 + (b[k] - 0.5) * 0.014),
        v = (0.88 + (a[k] - 0.5) * 0.3) * (0.86 + dado(i, f) * 0.18);
      o.h = m * (0.006 + Math.max(0, Math.sin((fy / A) * Math.PI * 12)) * 0.0028) + a[k] * 0.004 + (1 - m) * sua(0.5, 0.8, b[k]) * 0.008;
      o.r = m * v + (1 - m) * 0.7;
      o.g = m * v * 0.99 + (1 - m) * 0.72;
      o.b = m * v * 0.97 + (1 - m) * 0.76;
      o.ru = 0.92;
    });
  },
  piedra() {
    // sillares de largo desparejo
    const n = 1024,
      S = 3,
      a = fbm(n, 100, 100, 4, 31),
      b = fbm(n, 12, 12, 5, 32),
      A = S / 8,
      F = Array.from({ length: 8 }, (_, f) => {
        const R = azar(300 + f),
          l = Array.from({ length: 5 + (f % 2) }, () => 0.7 + R() * 0.8),
          s = l.reduce((p, q) => p + q);
        let u = R() * 0.5;
        return l.map(w => {
          const q = [u, (w / s) * S];
          u += q[1];
          return q;
        });
      });
    return lamina(
      n,
      S,
      (o, k, x, y) => {
        const f = Math.floor(y / A) % 8,
          L = F[f],
          X = x < L[0][0] ? x + S : x;
        let i = L.length - 1;
        while (i > 0 && X < L[i][0]) i--;
        const fx = X - L[i][0],
          fy = y - Math.floor(y / A) * A,
          m = sua(0, 0.011, Math.min(fx, L[i][1] - fx, fy, A - fy) - 0.004 + (b[k] - 0.5) * 0.006),
          t = dado(i, f, 9),
          hue = dado(i, f, 4),
          v = (0.86 + t * 0.11 + (a[k] - 0.5) * 0.2 + (b[k] - 0.5) * 0.18) * (0.76 + 0.24 * m);
        o.h = m * (0.01 + t * 0.004) + a[k] * 0.0045 * (0.6 + t) + b[k] * 0.007;
        o.r = v;
        o.g = v * (0.965 - hue * 0.035);
        o.b = v * (0.9 - hue * 0.09);
        o.ru = 0.92 - b[k] * 0.1;
      },
      { rad: 0.022 }
    );
  },
  teja() {
    // colonial: una de tapa y una canal, montadas de a hileras
    const n = 1024,
      S = 2,
      a = fbm(n, 90, 90, 4, 41),
      b = fbm(n, 9, 9, 4, 42),
      W = S / 10,
      A = S / 6;
    return lamina(
      n,
      S,
      (o, k, x, y) => {
        const i = Math.floor(x / W),
          fx = x / W - i,
          f = Math.floor(y / A),
          g = y / A - f + dado(i, f, 1) * 0.09,
          fy = g % 1,
          ff = (g >= 1 ? f + 1 : f) % 6,
          u = (fx - 0.5) / (0.35 - fy * 0.035),
          cu = Math.abs(u) < 1,
          t = dado(i, ff, cu ? 2 : 3),
          e = Math.min(fx, 1 - fx) / 0.15,
          c = dado(i, ff, 7);
        o.h = (cu ? 0.02 + 0.044 * Math.sqrt(1 - u * u) : 0.016 * e * e) + 0.017 * (1 - fy) + a[k] * 0.0028;
        const v = (0.74 + t * 0.3 + (a[k] - 0.5) * 0.26 + (b[k] - 0.5) * 0.22) * (cu ? 1 : 0.66) * (1 - sua(0.1, 0, fy) * 0.12);
        o.r = v;
        o.g = v * (0.93 + c * 0.08);
        o.b = v * (0.88 + c * 0.12);
        o.ru = 0.82 + (a[k] - 0.5) * 0.2;
      },
      { rad: 0.035, som: 0.8 }
    );
  },
  pizarra() {
    const n = 512,
      S = 2,
      a = fbm(n, 70, 70, 3, 51),
      b = fbm(n, 60, 6, 3, 52),
      W = 0.25,
      A = 0.2;
    return lamina(
      n,
      S,
      (o, k, x, y) => {
        const f = Math.floor(y / A),
          q = x + ((f % 2) * W) / 2,
          i = Math.floor(q / W) % 8,
          fx = ((q / W) % 1) * W,
          fy = y - f * A,
          m = sua(0, 0.003, Math.min(fx, W - fx) - 0.0035),
          t = dado(i, f, 1),
          v = (0.74 + t * 0.28 + (a[k] - 0.5) * 0.2 + (b[k] - 0.5) * 0.16) * (0.5 + 0.5 * m);
        o.h = m * 0.004 + 0.011 * (1 - fy / A) + b[k] * 0.003 + a[k] * 0.0015 + t * 0.002;
        o.r = v;
        o.g = v;
        o.b = v * 1.01;
        o.ru = 0.62 + t * 0.2;
      },
      { rad: 0.012 }
    );
  },
  chapa() {
    // acanalada, con solapes, tornillos y algo de óxido
    const n = 512,
      a = fbm(n, 60, 60, 3, 61),
      b = fbm(n, 24, 3, 4, 62),
      c = fbm(n, 8, 8, 4, 63);
    return lamina(
      n,
      2,
      (o, k, x, y) => {
        const fy = y % 1,
          to = Math.hypot((x % 0.2) - 0.075, fy - 0.5),
          so = sua(0.015, 0, fy);
        o.h = Math.sin((x / 0.1) * Math.PI * 2) * 0.0092 + (x % 1 < 0.05 ? 0.0035 : 0) + so * 0.003 + (to < 0.011 ? 0.006 : 0);
        const ox = 0.75 * sua(0.5, 0.8, c[k] * 0.3 + b[k] * 0.3 + sua(0.05, 0, to) * 0.3 + so * 0.14),
          v = 0.86 + (a[k] - 0.5) * 0.08 + (b[k] - 0.5) * 0.12;
        o.r = v * (1 - ox) + ox * 0.6;
        o.g = v * (1 - ox) + ox * 0.4;
        o.b = v * (1 - ox) + ox * 0.29;
        o.ru = 0.5 + ox * 0.4 + (b[k] - 0.5) * 0.2;
      },
      { rad: 0.03, som: 0.7 }
    );
  },
  madera() {
    // tablas a lo largo de v
    const n = 512,
      S = 1.2,
      a = fbm(n, 64, 4, 4, 71),
      b = fbm(n, 128, 128, 2, 72),
      W = 0.12;
    return lamina(
      n,
      S,
      (o, k, x) => {
        const i = Math.floor(x / W) % 10,
          fx = x - Math.floor(x / W) * W,
          m = sua(0.0015, 0.0045, Math.min(fx, W - fx)),
          t = dado(i, 1, 3),
          g = a[(k + i * 37 * n) % (n * n)],
          v = (0.72 + t * 0.2 + (g - 0.5) * 0.5 + (b[k] - 0.5) * 0.06) * (0.4 + 0.6 * m);
        o.h = m * 0.005 + g * 0.0014 + t * 0.0006;
        o.r = v;
        o.g = v * (0.95 + t * 0.03);
        o.b = v * (0.9 + t * 0.04);
        o.ru = 0.66 + (g - 0.5) * 0.3;
      },
      { rad: 0.008 }
    );
  },
  hormigon() {
    const n = 512,
      a = fbm(n, 90, 90, 3, 81),
      b = fbm(n, 4, 4, 5, 82),
      c = capa(n, 170, 170, 83);
    return lamina(n, 3, (o, k, x, y) => {
      const j = sua(0.006, 0, Math.min(x % 1.5, 1.5 - (x % 1.5), y % 1, 1 - (y % 1))),
        p = sua(0.93, 0.99, c[k]),
        v = 0.8 + (a[k] - 0.5) * 0.12 + (b[k] - 0.5) * 0.3 - j * 0.16 - p * 0.15;
      o.h = a[k] * 0.0016 + b[k] * 0.004 - j * 0.004 - p * 0.004;
      o.r = v;
      o.g = v * 0.99;
      o.b = v * 0.965;
      o.ru = 0.88;
    });
  },
  losa() {
    // baldosa de azotea
    const n = 512,
      S = 3,
      a = fbm(n, 90, 90, 3, 91),
      b = fbm(n, 6, 6, 4, 92),
      W = 0.2;
    return lamina(
      n,
      S,
      (o, k, x, y) => {
        const i = Math.floor(x / W + 1e-6),
          f = Math.floor(y / W + 1e-6),
          fx = x - i * W,
          fy = y - f * W,
          m = sua(0, 0.003, Math.min(fx, W - fx, fy, W - fy) - 0.003),
          t = dado(i, f, 2),
          v = (0.8 + t * 0.14 + (a[k] - 0.5) * 0.12 + (b[k] - 0.5) * 0.34) * (0.72 + 0.28 * m);
        o.h = m * 0.003 + a[k] * 0.001 + t * 0.001;
        o.r = v;
        o.g = v * 0.985;
        o.b = v * 0.96;
        o.ru = 0.84;
      },
      { rad: 0.012 }
    );
  },
  metal() {
    const n = 256,
      a = fbm(n, 60, 60, 2, 101),
      b = fbm(n, 5, 5, 4, 102);
    return lamina(n, 1, (o, k) => {
      o.h = a[k] * 0.0004 + b[k] * 0.0003;
      o.r = o.g = o.b = 0.93 + (b[k] - 0.5) * 0.04 + (a[k] - 0.5) * 0.04;
      o.ru = 0.5 + (b[k] - 0.5) * 0.14;
    });
  },
  roca() {
    const n = 512,
      S = 6,
      a = fbm(n, 50, 50, 4, 111),
      b = fbm(n, 6, 14, 5, 112),
      c = fbm(n, 9, 7, 5, 113);
    return lamina(
      n,
      S,
      (o, k, x, y) => {
        const r = 1 - Math.abs(c[k] - 0.5) * 2,
          e = Math.abs((((((y / S) * 7 + (b[k] - 0.5) * 1.4) % 1) + 1) % 1) - 0.5) * 2,
          v = 0.52 + b[k] * 0.5 + (a[k] - 0.5) * 0.3 - Math.pow(r, 9) * 0.28;
        o.h = Math.pow(r, 5) * -0.09 + b[k] * 0.3 + a[k] * 0.05 + sua(0, 0.4, e) * 0.07;
        o.r = v;
        o.g = v * 0.95;
        o.b = v * 0.86;
        o.ru = 0.95;
      },
      { rad: 0.12 }
    );
  },
  asfalto() {
    const n = 512,
      a = capa(n, 256, 256, 121),
      a2 = fbm(n, 128, 128, 2, 122),
      b = fbm(n, 5, 5, 5, 123),
      c = fbm(n, 4, 4, 6, 124);
    return lamina(n, 4, (o, k) => {
      const gr = sua(0.006, 0, Math.abs(c[k] - 0.5)) * sua(0.5, 0.62, b[k]),
        v = 0.3 + (a[k] - 0.5) * 0.16 + (b[k] - 0.5) * 0.16 - gr * 0.14;
      o.h = a[k] * 0.004 + a2[k] * 0.003 - gr * 0.008;
      o.r = o.g = v;
      o.b = v * 1.015;
      o.ru = 0.92 - (b[k] - 0.5) * 0.2;
    });
  },
  vereda() {
    // baldosa de 40 con surcos
    const n = 512,
      W = 0.4,
      a = fbm(n, 100, 100, 3, 131),
      b = fbm(n, 5, 5, 5, 132),
      bor = q => {
        const p = ((q / W) * 3) % 1;
        return (Math.min(p, 1 - p) * W) / 3;
      };
    return lamina(
      n,
      2,
      (o, k, x, y) => {
        const i = Math.floor(x / W + 1e-6),
          f = Math.floor(y / W + 1e-6),
          fx = x - i * W,
          fy = y - f * W,
          m = sua(0, 0.004, Math.min(fx, W - fx, fy, W - fy) - 0.004),
          t = dado(i, f, 2),
          g = sua(0.001, 0.006, Math.min(bor(fx), bor(fy))),
          v = (0.68 + t * 0.09 + (a[k] - 0.5) * 0.14 + (b[k] - 0.5) * 0.28) * (0.66 + 0.34 * m) * (0.92 + 0.08 * g);
        o.h = m * 0.004 + m * g * 0.002 + a[k] * 0.0012 + t * 0.0015;
        o.r = v;
        o.g = v * 0.975;
        o.b = v * 0.93;
        o.ru = 0.9;
      },
      { rad: 0.014 }
    );
  },
  adoquin() {
    const n = 512,
      W = 0.2,
      A = 0.1,
      a = fbm(n, 90, 90, 3, 141),
      b = fbm(n, 6, 6, 4, 142);
    return lamina(
      n,
      2,
      (o, k, x, y) => {
        const f = Math.floor(y / A + 1e-6),
          q = x + ((f % 2) * W) / 2,
          i = Math.floor(q / W) % 10,
          fx = ((q / W) % 1) * W,
          fy = y - f * A,
          d = Math.min(fx, W - fx, fy, A - fy) - 0.004 + (a[k] - 0.5) * 0.004,
          t = dado(i, f, 2),
          v = (0.42 + t * 0.18 + (a[k] - 0.5) * 0.2 + (b[k] - 0.5) * 0.2) * (0.5 + 0.5 * sua(0, 0.006, d));
        o.h = sua(0, 0.018, d) * 0.012 + a[k] * 0.003 + t * 0.003;
        o.r = v;
        o.g = v * 0.97;
        o.b = v * 0.92;
        o.ru = 0.85;
      },
      { rad: 0.018 }
    );
  },
  pasto() {
    const n = 1024,
      a = fbm(n, 256, 170, 3, 151),
      a2 = capa(n, 340, 150, 155),
      b = fbm(n, 7, 7, 5, 152),
      c = fbm(n, 22, 22, 4, 153);
    return lamina(
      n,
      5,
      (o, k) => {
        const h = a[k] * 0.6 + a2[k] * 0.4,
          s = sua(0.5, 0.85, c[k] * 0.5 + b[k] * 0.5),
          v = 0.3 + h * 0.42 + (b[k] - 0.5) * 0.12;
        o.h = h * 0.035 + c[k] * 0.02;
        o.r = v * (0.76 + s * 0.2);
        o.g = v * (0.88 + s * 0.02);
        o.b = v * (0.44 + s * 0.1);
        o.ru = 0.96;
      },
      { rad: 0.03, som: 0.8 }
    );
  },
  tierra() {
    const n = 512,
      a = fbm(n, 128, 128, 3, 161),
      b = fbm(n, 6, 6, 5, 162),
      c = capa(n, 90, 90, 163);
    return lamina(
      n,
      4,
      (o, k) => {
        const p = sua(0.8, 0.95, c[k]),
          v = 0.5 + (a[k] - 0.5) * 0.24 + (b[k] - 0.5) * 0.32 + p * 0.1;
        o.h = a[k] * 0.012 + b[k] * 0.05 + p * 0.012;
        o.r = v * 1.08;
        o.g = v * 0.9;
        o.b = v * 0.7;
        o.ru = 0.96;
      },
      { rad: 0.04 }
    );
  },
  grava() {
    const n = 512,
      S = 1.5,
      G = 44,
      a = fbm(n, 60, 60, 3, 171);
    return lamina(n, S, (o, k, x, y) => {
      const u = (x / S) * G,
        v = (y / S) * G,
        i = Math.floor(u),
        j = Math.floor(v);
      let d1 = 9,
        id = 0;
      for (let e = -1; e < 2; e++)
        for (let f = -1; f < 2; f++) {
          const p = (i + e + G) % G,
            q = (j + f + G) % G,
            dx = i + e + 0.15 + dado(p, q, 1) * 0.7 - u,
            dy = j + f + 0.15 + dado(p, q, 2) * 0.7 - v,
            d = dx * dx + dy * dy;
          if (d < d1) {
            d1 = d;
            id = dado(p, q, 3);
          }
        }
      const m = Math.sqrt(Math.max(0, 1 - d1 * 1.5)),
        w = (0.44 + id * 0.34 + (a[k] - 0.5) * 0.1) * (0.45 + 0.55 * m);
      o.h = m * 0.014 + id * 0.005;
      o.r = w;
      o.g = w * 0.97;
      o.b = w * 0.91;
      o.ru = 0.9;
    });
  },
  arena() {
    const n = 512,
      a = fbm(n, 200, 200, 2, 181),
      b = fbm(n, 9, 9, 5, 182);
    return lamina(
      n,
      3,
      (o, k) => {
        const v = 0.8 + (a[k] - 0.5) * 0.12 + (b[k] - 0.5) * 0.16;
        o.h = a[k] * 0.002 + b[k] * 0.05;
        o.r = v;
        o.g = v * 0.9;
        o.b = v * 0.72;
        o.ru = 0.95;
      },
      { rad: 0.04 }
    );
  },
  tela() {
    const n = 256,
      S = 0.5,
      b = fbm(n, 4, 4, 4, 192);
    return lamina(n, S, (o, k, x, y) => {
      const p = Math.sin((x / S) * 402) * Math.sin((y / S) * 402);
      o.h = p * 0.0002 + b[k] * 0.012;
      o.r = o.g = o.b = 0.92 + p * 0.03 + (b[k] - 0.5) * 0.16;
      o.ru = 0.9;
    });
  },
  onda() {
    const n = 256,
      a = fbm(n, 7, 9, 4, 195),
      b = fbm(n, 19, 14, 3, 196);
    return lamina(n, 4, (o, k) => {
      o.h = a[k] * 0.1 + b[k] * 0.03;
      o.r = o.g = o.b = 0.92 + (a[k] - 0.5) * 0.1;
      o.ru = 0.1;
    });
  },
  // pisos y muebles de adentro de las casas
  parquet() {
    // tablas a lo largo de u, trabadas
    const n = 1024,
      S = 2.4,
      W = 0.12,
      a = fbm(n, 6, 170, 4, 301),
      b = fbm(n, 12, 60, 3, 302),
      c = fbm(n, 9, 9, 3, 303);
    return lamina(
      n,
      S,
      (o, k, x, y) => {
        const f = Math.floor(y / W + 1e-6),
          q = (x + [0, 0.7, 0.25, 0.95][f % 4]) % S,
          i = Math.floor(q / 1.2),
          fx = q - i * 1.2,
          fy = y - f * W,
          m = sua(0, 0.0016, Math.min(fx, 1.2 - fx, fy, W - fy) - 0.0005),
          t = dado(i, f, 3),
          t2 = dado(i, f, 7),
          g = a[(k + (i * 311 + f * 97) * n) % (n * n)],
          h = b[(k + f * 131) % (n * n)],
          v = (0.84 + (t - 0.5) * 0.22 + (g - 0.5) * 0.42 + (h - 0.5) * 0.16) * (0.45 + 0.55 * m);
        o.h = m * 0.0011 + g * 0.00016;
        o.r = v * 1.02;
        o.g = v * (0.965 + t2 * 0.04);
        o.b = v * (0.9 + t2 * 0.07);
        o.ru = 0.36 + (g - 0.5) * 0.22 + (c[k] - 0.5) * 0.18 + (1 - m) * 0.4;
      },
      { rad: 0.004 }
    );
  },
  ceramica() {
    const n = 1024,
      S = 1.8,
      W = 0.45,
      a = fbm(n, 9, 9, 5, 311),
      b = fbm(n, 60, 60, 2, 312);
    return lamina(
      n,
      S,
      (o, k, x, y) => {
        const i = Math.floor(x / W + 1e-6),
          f = Math.floor(y / W + 1e-6),
          fx = x - i * W,
          fy = y - f * W,
          m = sua(0.0012, 0.0036, Math.min(fx, W - fx, fy, W - fy)),
          t = dado(i, f, 2),
          v = 0.92 + (t - 0.5) * 0.05 + (a[(k + i * 77 + f * 131 * n) % (n * n)] - 0.5) * 0.17 + (b[k] - 0.5) * 0.02;
        o.h = m * 0.0018;
        o.r = v * m + 0.62 * (1 - m);
        o.g = v * 0.995 * m + 0.6 * (1 - m);
        o.b = v * 0.985 * m + 0.56 * (1 - m);
        o.ru = m * (0.17 + a[k] * 0.12) + (1 - m) * 0.85;
      },
      { rad: 0.006 }
    );
  },
  cemento() {
    const n = 512,
      a = fbm(n, 5, 5, 5, 321),
      b = fbm(n, 70, 70, 3, 322);
    return lamina(n, 2.6, (o, k) => {
      const v = 0.88 + (a[k] - 0.5) * 0.34 + (b[k] - 0.5) * 0.08;
      o.h = b[k] * 0.0007 + a[k] * 0.002;
      o.r = v;
      o.g = v * 0.985;
      o.b = v * 0.95;
      o.ru = 0.62 + (a[k] - 0.5) * 0.4;
    });
  },
  azulejo() {
    const n = 512,
      S = 0.6,
      W = 0.15,
      A = 0.075,
      a = fbm(n, 8, 8, 3, 331);
    return lamina(
      n,
      S,
      (o, k, x, y) => {
        const f = Math.floor(y / A + 1e-6),
          q = (x + ((f % 2) * W) / 2) % S,
          i = Math.floor(q / W),
          fx = q - i * W,
          fy = y - f * A,
          e = Math.min(fx, W - fx, fy, A - fy),
          m = sua(0.0006, 0.0022, e),
          t = dado(i, f, 4);
        o.h = sua(0.0006, 0.008, e) * 0.002 + a[k] * 0.0006;
        const v = 0.95 + (t - 0.5) * 0.06;
        o.r = v * m + 0.74 * (1 - m);
        o.g = v * m + 0.73 * (1 - m);
        o.b = v * m + 0.7 * (1 - m);
        o.ru = m * 0.1 + (1 - m) * 0.8;
      },
      { rad: 0.004 }
    );
  },
  pared() {
    const n = 512,
      a = fbm(n, 110, 110, 3, 341),
      b = fbm(n, 5, 5, 4, 342);
    return lamina(n, 1.6, (o, k) => {
      const v = 0.965 + (b[k] - 0.5) * 0.05 + (a[k] - 0.5) * 0.02;
      o.h = a[k] * 0.0009 + b[k] * 0.0022;
      o.r = v;
      o.g = v;
      o.b = v * 0.995;
      o.ru = 0.86 + (a[k] - 0.5) * 0.1;
    });
  },
  tablas() {
    const n = 512,
      S = 1.5,
      W = 0.15,
      a = fbm(n, 90, 5, 4, 351),
      b = fbm(n, 6, 6, 4, 352);
    return lamina(
      n,
      S,
      (o, k, x, y) => {
        const i = Math.floor(x / W + 1e-6),
          fx = x - i * W,
          m = sua(0, 0.004, Math.min(fx, W - fx) - 0.001),
          t = dado(i, 1, 3),
          g = a[(k + i * 61 * n) % (n * n)],
          v = (0.84 + (t - 0.5) * 0.22 + (g - 0.5) * 0.4 + (b[k] - 0.5) * 0.16) * (0.38 + 0.62 * m);
        o.h = m * 0.003 + g * 0.0009;
        o.r = v;
        o.g = v * 0.96;
        o.b = v * 0.9;
        o.ru = 0.8;
      },
      { rad: 0.006 }
    );
  },
  mueble() {
    const n = 512,
      S = 1,
      a = fbm(n, 3, 70, 5, 361),
      b = fbm(n, 2, 12, 3, 362),
      c = fbm(n, 20, 150, 2, 363);
    return lamina(
      n,
      S,
      (o, k, x, y) => {
        const g = a[k],
          v = 0.95 + (g - 0.5) * 0.4 + (b[k] - 0.5) * 0.22 - sua(0.72, 0.9, c[k]) * 0.1;
        o.h = g * 0.00018 - sua(0.72, 0.9, c[k]) * 0.00016;
        o.r = v;
        o.g = v * 0.985;
        o.b = v * 0.955;
        o.ru = 0.42 + (g - 0.5) * 0.2;
      },
      { som: 0 }
    );
  },
  pano() {
    const n = 512,
      S = 0.32,
      H = 80,
      b = fbm(n, 4, 4, 4, 371),
      c = fbm(n, 90, 90, 2, 372);
    return lamina(
      n,
      S,
      (o, k, x, y) => {
        const u = (x / S) * H,
          w = (y / S) * H,
          i = Math.floor(u),
          j = Math.floor(w),
          s = (i + j) % 2,
          fu = u - i - 0.5,
          fw = w - j - 0.5,
          h = s ? (1 - fu * fu * 4) * (0.7 + 0.3 * (1 - fw * fw * 4)) : (1 - fw * fw * 4) * (0.7 + 0.3 * (1 - fu * fu * 4));
        o.h = h * 0.0007 + c[k] * 0.0005 + b[k] * 0.003;
        const v = 0.84 + h * 0.12 + (c[k] - 0.5) * 0.16 + (b[k] - 0.5) * 0.08;
        o.r = v;
        o.g = v;
        o.b = v * 0.99;
        o.ru = 0.95;
      },
      { rad: 0.003 }
    );
  },
  pelo() {
    const n = 512,
      S = 0.6,
      a = fbm(n, 150, 150, 2, 381),
      b = fbm(n, 14, 14, 3, 382);
    return lamina(
      n,
      S,
      (o, k) => {
        o.h = a[k] * 0.006 + b[k] * 0.004;
        const v = 0.8 + (a[k] - 0.5) * 0.55 + (b[k] - 0.5) * 0.18;
        o.r = v;
        o.g = v * 0.99;
        o.b = v * 0.97;
        o.ru = 1;
      },
      { rad: 0.006 }
    );
  },
  marmol() {
    const n = 512,
      S = 0.8,
      a = fbm(n, 130, 130, 2, 391),
      b = fbm(n, 6, 6, 5, 392);
    return lamina(
      n,
      S,
      (o, k) => {
        const v = 0.92 + (b[k] - 0.5) * 0.22 - sua(0.62, 0.78, a[k]) * 0.22 + sua(0.3, 0.18, a[k]) * 0.1;
        o.h = 0;
        o.r = v;
        o.g = v * 0.99;
        o.b = v * 0.97;
        o.ru = 0.16 + b[k] * 0.12;
      },
      { som: 0 }
    );
  }
};
export const tela = k => TELAS[k]();
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope)
  onmessage = e => {
    const k = e.data,
      l = tela(k);
    postMessage({ k, l }, [l.A.buffer, l.V.buffer, l.Z.buffer]);
  };
