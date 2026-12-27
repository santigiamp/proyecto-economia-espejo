/* Economía Espejo en 3D · Los muebles, por dentro.
   Las medidas son las de la planta que arma `Interior`: x a la derecha, y hacia el frente, z para arriba, en metros. Cada pieza se suma a una malla por material.
   Lo que no tiene acá su propio modelo se arma con las mismas cajas con que lo dibuja el plano (`respaldo`), así ningún mueble queda sin ver. */
import * as T from 'three';
import { Malla, acota, lin } from './util.js';

const PI = Math.PI,
  S = Math.sin,
  C = Math.cos;
const h01 = (a, b = 0) => {
  const x = S(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const tono = (c, f) => {
  const q = typeof c === 'string' ? lin(c) : c;
  return [q[0] * f, q[1] * f, q[2] * f];
};
const col = c => (typeof c === 'string' ? lin(c) : c || [1, 1, 1]);

export function taller() {
  // las herramientas para armar muebles
  const J = {},
    b = m => J[m] || (J[m] = new Malla()),
    v3 = (x, y, z) => [x, z, y];
  // caja con los cantos apenas redondeados: el brillo del filo es lo que la hace ver de verdad
  function bo(m, x, y, z, w, d, h, c, r = 0.006, g) {
    // g: gira sobre el eje vertical, alrededor de su centro
    const M = b(m),
      K = col(c),
      H = [w / 2, h / 2, d / 2],
      R = Math.min(r, H[0] * 0.9, H[1] * 0.9, H[2] * 0.9),
      ce = [x + w / 2, z + h / 2, y + d / 2],
      L = w >= h && w >= d ? 0 : h >= d ? 1 : 2,
      of = h01(x * 3.1 + z, y * 1.7 + h),
      id = {},
      co = g ? C(g) : 1,
      si = g ? S(g) : 0;
    const k = (a, s, t) => {
      const q = [0, 0, 0];
      for (let i = 0; i < 3; i++) q[i] = (i === a ? H[i] : H[i] - R) * s[i];
      const n = [0, 0, 0];
      n[a] = s[a];
      const t1 = a === 0 ? 1 : 0,
        t2 = a === 2 ? 1 : 2,
        u = L === t2 ? t2 : t1,
        v = u === t1 ? t2 : t1;
      return M.v(
        ce[0] + q[0] * co + q[2] * si,
        ce[1] + q[1],
        ce[2] - q[0] * si + q[2] * co,
        n[0] * co + n[2] * si,
        n[1],
        -n[0] * si + n[2] * co,
        q[u] + of * 3,
        q[v] + of * 7,
        K
      );
    };
    const ss = [-1, 1];
    for (const i of ss) for (const j of ss) for (const l of ss) id[[i, j, l]] = [0, 1, 2].map(a => k(a, [i, j, l]));
    const tri = (p, q, o, n) => {
        const P = M.p,
          f = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]],
          A = f(p),
          B = f(q),
          D = f(o),
          e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]],
          u = [D[0] - A[0], D[1] - A[1], D[2] - A[2]],
          X = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]],
          g = [(A[0] + B[0] + D[0]) / 3 - ce[0], (A[1] + B[1] + D[1]) / 3 - ce[1], (A[2] + B[2] + D[2]) / 3 - ce[2]];
        X[0] * g[0] + X[1] * g[1] + X[2] * g[2] > 0 ? M.i.push(p, q, o) : M.i.push(p, o, q);
      },
      qu = (p, q, o, u) => {
        tri(p, q, o);
        tri(p, o, u);
      };
    for (let a = 0; a < 3; a++)
      for (const s of ss) {
        const p = (i, j) => {
          const q = [0, 0, 0];
          q[a] = s;
          q[(a + 1) % 3] = i;
          q[(a + 2) % 3] = j;
          return id[q][a];
        };
        qu(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1));
      }
    for (let e = 0; e < 3; e++) {
      const a = (e + 1) % 3,
        c2 = (e + 2) % 3;
      for (const s of ss)
        for (const t of ss) {
          const p = l => {
            const q = [0, 0, 0];
            q[e] = l;
            q[a] = s;
            q[c2] = t;
            return id[q];
          };
          qu(p(-1)[a], p(1)[a], p(1)[c2], p(-1)[c2]);
        }
    }
    for (const q in id) tri(...id[q]);
  }
  function co(m, x, y, z, w, d, h, c, r = 0.06, puf = 0.03, n = 7) {
    // almohadón: bordes bien redondos y la panza inflada
    const M = b(m),
      K = col(c),
      H = [w / 2, h / 2, d / 2],
      ce = [x + w / 2, z + h / 2, y + d / 2],
      R = Math.min(r, ...H.map(v => v * 0.98));
    for (let a = 0; a < 3; a++)
      for (const s of [-1, 1]) {
        const u = (a + 1) % 3,
          v = (a + 2) % 3,
          k0 = M.p.length / 3;
        for (let j = 0; j <= n; j++)
          for (let i = 0; i <= n; i++) {
            const e = q => S((q / n - 0.5) * PI) * 0.5 + (q / n - 0.5),
              q = [0, 0, 0];
            q[a] = s * H[a];
            q[u] = e(i) * H[u];
            q[v] = e(j) * H[v];
            const o = q.map((t, l) => acota(t, -(H[l] - R), H[l] - R)),
              N = q.map((t, l) => t - o[l]),
              l = Math.hypot(...N) || 1,
              p = o.map((t, l2) => t + (N[l2] / l) * R),
              f = (1 - (q[u] / H[u]) ** 2) * (1 - (q[v] / H[v]) ** 2);
            p[a] += s * puf * f * Math.min(1, (H[u] * H[v]) / (H[a] * H[a] * 1.5 + 0.001));
            const nn = N.map(t => t / l);
            nn[u] += (q[u] / H[u]) * puf * 1.6;
            nn[v] += (q[v] / H[v]) * puf * 1.6;
            const z1 = Math.hypot(...nn);
            M.v(
              ce[0] + p[0],
              ce[1] + p[1],
              ce[2] + p[2],
              nn[0] / z1,
              nn[1] / z1,
              nn[2] / z1,
              p[a === 0 ? 2 : 0] + x,
              p[a === 1 ? 2 : 1] + y,
              K
            );
          }
        for (let j = 0; j < n; j++)
          for (let i = 0; i < n; i++) {
            const p = k0 + j * (n + 1) + i;
            s > 0 ? M.i.push(p, p + 1, p + n + 2, p, p + n + 2, p + n + 1) : M.i.push(p, p + n + 2, p + 1, p, p + n + 1, p + n + 2);
          }
      }
  }
  function to(m, x, y, z, P, c, n = 20, ex = 1, ey = 1) {
    // torneado: P es el perfil [radio, alto], de abajo hacia arriba
    const M = b(m),
      K = col(c),
      k0 = M.p.length / 3;
    let l = 0;
    P.forEach((p, i) => {
      const a = P[Math.max(0, i - 1)],
        q = P[Math.min(P.length - 1, i + 1)],
        dr = q[0] - a[0],
        dz = q[1] - a[1],
        g = Math.hypot(dr, dz) || 1;
      if (i) l += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]);
      for (let j = 0; j <= n; j++) {
        const t = (j / n) * 2 * PI,
          u = C(t),
          v = S(t);
        M.v(x + u * p[0] * ex, z + p[1], y + v * p[0] * ey, (u * dz) / g, -dr / g, (v * dz) / g, (j / n) * p[0] * 6.28, l, K);
      }
    });
    for (let i = 0; i < P.length - 1; i++)
      for (let j = 0; j < n; j++) {
        const p = k0 + i * (n + 1) + j;
        M.i.push(p, p + n + 1, p + 1, p + 1, p + n + 1, p + n + 2);
      }
  }
  const ci = (m, x, y, z0, z1, r0, r1, c, n = 14) =>
    to(
      m,
      x,
      y,
      0,
      [
        [0.0001, z0],
        [r0 * 0.92, z0],
        [r0, z0 + Math.min(0.004, (z1 - z0) * 0.2)],
        [r1, z1 - Math.min(0.004, (z1 - z0) * 0.2)],
        [r1 * 0.92, z1],
        [0.0001, z1]
      ],
      c,
      n
    );
  const pal = (m, a, q, r, c, r1 = r, n = 8) => b(m).tubo(v3(...a), v3(...q), r, r1, n, col(c)); // un palo de un punto a otro
  const ca = (m, P, r, c, n = 7, pa = 5) => {
    const g = new T.TubeGeometry(
      new T.CatmullRomCurve3(
        P.map(p => new T.Vector3(p[0], p[2], p[1])),
        false,
        'centripetal'
      ),
      (P.length - 1) * pa,
      r,
      n
    );
    b(m).suma(g, new T.Matrix4(), col(c));
    g.dispose();
  }; // caño curvo
  const po = (m, P, c, uv) => {
    const q = P.map(p => v3(...p)),
      M = b(m);
    for (let i = 1; i < q.length - 1; i += 2) M.cara(q[0], q[i], q[i + 1], q[Math.min(i + 2, q.length - 1)], col(c), uv);
  }; // chapa plana
  const fx = (m, X, y, z, d, h, c) =>
      po(
        m,
        [
          [X, y + d, z],
          [X, y, z],
          [X, y, z + h],
          [X, y + d, z + h]
        ],
        c
      ),
    fy = (m, Y, x, z, w, h, c) =>
      po(
        m,
        [
          [x, Y, z],
          [x + w, Y, z],
          [x + w, Y, z + h],
          [x, Y, z + h]
        ],
        c
      );
  return { J, b, bo, co, to, ci, pal, ca, po, fx, fy };
}

const LIBRO = ['#8f3a32', '#35607a', '#b7974c', '#4f6e47', '#cfc6b2', '#69507a', '#24344a', '#a86a3c', '#6d2f3f', '#8a8d86'],
  PRO = ['#d9a45b', '#efe7d2', '#c9442f', '#e8c24c', '#5f9a45', '#4f8fc4', '#e0862e', '#f4f6f8', '#8a5aa0', '#b8433a'];
const patas = (k, x, y, w, d, h, c, r = 0.016, e = 0.03) => {
  for (const [a, b] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1]
  ])
    k.pal(
      'mueble',
      [x + e + a * (w - 2 * e), y + e + b * (d - 2 * e), h],
      [x + e * 0.55 + a * (w - 1.1 * e), y + e * 0.55 + b * (d - 1.1 * e), 0],
      r,
      c,
      r * 0.68
    );
};

/* Una silla, con el respaldo hacia +y. Se arma una vez por color y se repite. */
export function silla(k, x, y, c, tipo = 0) {
  const w = 0.4;
  if (tipo === 1) {
    // de oficina
    const X = x + 0.21,
      Y = y + 0.21;
    for (let i = 0; i < 5; i++) {
      const a = i * PI * 0.4 + 0.3;
      k.pal('negro', [X, Y, 0.1], [X + C(a) * 0.25, Y + S(a) * 0.25, 0.065], 0.02, '#26292c', 0.014);
      k.ci('negro', X + C(a) * 0.25, Y + S(a) * 0.25, 0, 0.055, 0.026, 0.026, '#17191b', 10);
    }
    k.pal('metal', [X, Y, 0.09], [X, Y, 0.4], 0.024, '#b9bec0');
    k.co('pano', X - 0.23, Y - 0.22, 0.4, 0.46, 0.44, 0.085, c, 0.035, 0.012);
    k.pal('negro', [X, Y + 0.18, 0.42], [X, Y + 0.245, 0.62], 0.018, '#26292c');
    k.co('pano', X - 0.21, Y + 0.205, 0.55, 0.42, 0.075, 0.44, c, 0.035, 0.01);
    for (const s of [-1, 1]) {
      k.ca(
        'negro',
        [
          [X + s * 0.2, Y + 0.05, 0.43],
          [X + s * 0.27, Y + 0.05, 0.47],
          [X + s * 0.27, Y + 0.04, 0.62]
        ],
        0.012,
        '#26292c'
      );
      k.bo('negro', X + s * 0.27 - 0.025, Y - 0.1, 0.62, 0.05, 0.24, 0.025, '#26292c', 0.01);
    }
    return;
  }
  const os = tono(c, 0.82),
    al = 0.445;
  for (const u of [0, 1]) {
    k.pal('mueble', [x + 0.035 + u * (w - 0.07), y + 0.035, al - 0.02], [x + 0.02 + u * (w - 0.04), y + 0.012, 0], 0.017, os, 0.012);
    k.ca(
      'mueble',
      [
        [x + 0.02 + u * (w - 0.04), y + w - 0.005, 0],
        [x + 0.03 + u * (w - 0.06), y + w - 0.04, al * 0.55],
        [x + 0.03 + u * (w - 0.06), y + w - 0.032, al + 0.02],
        [x + 0.035 + u * (w - 0.07), y + w + 0.035, 0.9]
      ],
      0.0155,
      os,
      8
    );
    k.pal('mueble', [x + 0.03 + u * (w - 0.06), y + 0.03, 0.2], [x + 0.03 + u * (w - 0.06), y + w - 0.04, 0.22], 0.009, os);
  }
  k.pal('mueble', [x + 0.03, y + 0.2, 0.21], [x + w - 0.03, y + 0.2, 0.21], 0.009, os);
  if (tipo === 2) k.co('pano', x, y, al - 0.035, w, w, 0.07, c, 0.03, 0.012);
  else k.bo('mueble', x - 0.005, y - 0.005, al - 0.025, w + 0.01, w + 0.005, 0.028, c, 0.011);
  for (let i = 1; i < 5; i++)
    k.pal(
      'mueble',
      [x + 0.035 + ((w - 0.07) * i) / 5, y + w - 0.028, al + 0.01],
      [x + 0.04 + ((w - 0.08) * i) / 5, y + w + 0.025, 0.83],
      0.0075,
      os
    );
  k.bo('mueble', x + 0.012, y + w + 0.012, 0.825, w - 0.024, 0.024, 0.1, c, 0.01);
  k.bo('mueble', x + 0.025, y + w - 0.035, al - 0.07, w - 0.05, 0.02, 0.05, os, 0.005);
}
const cajon = (k, X, y, z, d, h, c, tir = '#c9c2b0', eje = 'x') => {
  if (eje === 'x') {
    k.bo('mueble', X - 0.006, y, z, 0.022, d, h, c, 0.005);
    k.pal(
      'metal',
      [X + 0.036, y + d / 2 - Math.min(0.06, d * 0.25), z + h - 0.06],
      [X + 0.036, y + d / 2 + Math.min(0.06, d * 0.25), z + h - 0.06],
      0.0055,
      tir
    );
    for (const s of [-1, 1])
      k.pal(
        'metal',
        [X + 0.012, y + d / 2 + s * Math.min(0.05, d * 0.2), z + h - 0.06],
        [X + 0.036, y + d / 2 + s * Math.min(0.05, d * 0.2), z + h - 0.06],
        0.004,
        tir
      );
  } else {
    k.bo('mueble', y, X - 0.006, z, d, 0.022, h, c, 0.005);
    k.pal(
      'metal',
      [y + d / 2 - Math.min(0.06, d * 0.25), X + 0.036, z + h - 0.06],
      [y + d / 2 + Math.min(0.06, d * 0.25), X + 0.036, z + h - 0.06],
      0.0055,
      tir
    );
  }
};
export function monitor(k, x, y, z, w = 0.62, h = 0.37) {
  k.bo('negro', x, y, z + 0.1, w, 0.025, h, '#16181a', 0.008);
  k.bo('negro', x + w * 0.25, y + 0.02, z + 0.18, w * 0.5, 0.03, h * 0.55, '#1d2022', 0.012);
  k.pal('negro', [x + w / 2, y + 0.05, z + 0.01], [x + w / 2, y + 0.045, z + 0.24], 0.016, '#1d2022');
  k.bo('negro', x + w / 2 - 0.11, y - 0.02, z, 0.22, 0.16, 0.012, '#1d2022', 0.005);
  return { x: x + 0.012, y: y - 0.0015, z: z + 0.118, w: w - 0.024, h: h - 0.032 };
}

/* cada función recibe las herramientas, el mueble y { pan: pantallas que se prenden, lum: suma una pantalla de lámpara, niv } */
export const MUEBLES = {
  cama(k, o) {
    const m = o.mad,
      y0 = o.y;
    for (const s of [0, 1]) k.bo('mueble', o.x + s * (o.w - 0.035), y0 + 0.04, 0.13, 0.035, o.d - 0.08, 0.17, m, 0.006);
    k.bo('mueble', o.x, y0 + o.d - 0.04, 0.13, o.w, 0.035, 0.2, m, 0.008);
    for (const [a, b] of [
      [0, 0.1],
      [1, 0.1],
      [0, 1],
      [1, 1]
    ])
      k.bo('mueble', o.x + 0.012 + a * (o.w - 0.07), y0 + 0.02 + b * (o.d - 0.09), 0, 0.046, 0.046, 0.14, tono(m, 0.8), 0.006);
    k.co('pano', o.x + 0.02, y0 + 0.03, 0.22, o.w - 0.04, o.d - 0.08, 0.2, '#efece4', 0.055, 0.008, 9);
    const n = o.doble ? 2 : 1;
    for (let i = 0; i < n; i++)
      k.co('pano', o.x + 0.07 + (i * (o.w - 0.1)) / n, y0 + 0.07, 0.4, (o.w - 0.14) / n - 0.03, 0.36, 0.11, '#fbfaf6', 0.05, 0.03);
  },
  resp(k, o) {
    const m = o.col,
      n = o.w > 1.2 ? 2 : 1,
      w = o.w - 0.1;
    for (const s of [0, 1]) k.bo('mueble', o.x + s * (o.w - 0.05), o.y, 0, 0.05, 0.05, o.h + 0.02, m, 0.01);
    k.bo('mueble', o.x + 0.04, o.y + 0.006, 0.3, o.w - 0.08, 0.028, o.h - 0.33, tono(m, 0.92), 0.004);
    k.bo('mueble', o.x + 0.03, o.y, o.h - 0.07, o.w - 0.06, 0.045, 0.07, m, 0.012);
    for (let i = 0; i < n; i++)
      k.bo('mueble', o.x + 0.05 + 0.05 + (i * w) / n, o.y + 0.03, 0.42, w / n - 0.1, 0.016, o.h - 0.56, tono(m, 1.08), 0.008);
  },
  mesita(k, o, e) {
    k.bo('mueble', o.x + 0.015, o.y, 0.12, o.w - 0.03, o.d - 0.02, o.h - 0.14, o.col, 0.006);
    k.bo('mueble', o.x, o.y, o.h - 0.022, o.w, o.d, 0.024, o.col, 0.008);
    patas(k, o.x, o.y, o.w, o.d, 0.13, tono(o.col, 0.8), 0.014);
    for (const z of [0.14, 0.31]) cajon(k, o.y + o.d - 0.02, o.x + 0.03, z, o.w - 0.06, 0.155, tono(o.col, 1.1), '#cbb98a', 'y');
    const x = o.x + 0.2,
      y = o.y + 0.19,
      h = o.h;
    k.to(
      'brillo',
      x,
      y,
      h,
      [
        [0.0001, 0],
        [0.055, 0],
        [0.058, 0.008],
        [0.035, 0.02],
        [0.045, 0.06],
        [0.052, 0.1],
        [0.034, 0.15],
        [0.012, 0.18],
        [0.01, 0.22],
        [0.0001, 0.22]
      ],
      '#c7bda6',
      18
    );
    e.lum(o.r, x, y, h + 0.19, [
      [0.115, 0],
      [0.078, 0.17]
    ]);
    k.bo('pano', o.x + 0.24, o.y + 0.24, h, 0.11, 0.15, 0.022, '#7a4b41', 0.003, 0.3);
  },
  cuna(k, o) {
    const c = '#efe6d2',
      z = o.h;
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1]
    ]) {
      k.bo('mueble', o.x + a * (o.w - 0.04), o.y + b * (o.d - 0.04), 0, 0.04, 0.04, z + 0.03, c, 0.008);
    }
    for (const s of [0, 1]) {
      k.bo('mueble', o.x + s * (o.w - 0.025), o.y, z - 0.04, 0.025, o.d, 0.035, c, 0.008);
      k.bo('mueble', o.x + s * (o.w - 0.025), o.y, 0.17, 0.025, o.d, 0.035, c, 0.006);
      for (let i = 1; i < 13; i++)
        k.pal(
          'mueble',
          [o.x + 0.012 + s * (o.w - 0.025), o.y + (o.d * i) / 13, 0.19],
          [o.x + 0.012 + s * (o.w - 0.025), o.y + (o.d * i) / 13, z - 0.03],
          0.007,
          c,
          0.007,
          6
        );
      k.bo('mueble', o.x, o.y + s * (o.d - 0.025), 0.17, o.w, 0.025, z - 0.1 + (s ? 0 : 0.12), c, 0.008);
    }
    k.co('pano', o.x + 0.03, o.y + 0.03, 0.2, o.w - 0.06, o.d - 0.06, 0.12, '#f6f3ea', 0.04, 0.006);
    k.co('pano', o.x + 0.13, o.y + 0.06, 0.3, o.w - 0.26, 0.2, 0.05, '#ffffff', 0.024, 0.01);
    k.co('pano', o.x + 0.035, o.y + 0.42, 0.3, o.w - 0.07, o.d - 0.47, 0.035, '#cfdde2', 0.016, 0.004);
  },
  ropero(k, o) {
    const c = o.col,
      Y = o.y + o.d,
      n = o.w > 0.8 ? 2 : 1;
    k.bo('mueble', o.x, o.y, 0.06, o.w, o.d - 0.02, o.h - 0.1, tono(c, 0.9), 0.006);
    k.bo('mueble', o.x - 0.02, o.y, o.h - 0.045, o.w + 0.04, o.d + 0.02, 0.045, c, 0.012);
    k.bo('mueble', o.x + 0.02, o.y, 0, o.w - 0.04, o.d - 0.06, 0.07, tono(c, 0.7), 0.004);
    for (let i = 0; i < n; i++) {
      const w = o.w / n - 0.012,
        x = o.x + 0.006 + (i * o.w) / n;
      k.bo('mueble', x, Y - 0.024, 0.075, w, 0.022, o.h - 0.135, c, 0.005);
      for (const [z, h] of [
        [0.15, 0.74],
        [0.98, o.h - 1.16]
      ]) {
        k.bo('mueble', x + 0.07, Y - 0.008, z, w - 0.14, 0.012, h, tono(c, 1.1), 0.006);
      }
      k.pal(
        'metal',
        [n > 1 && !i ? x + w - 0.035 : x + 0.035, Y + 0.022, 0.93],
        [n > 1 && !i ? x + w - 0.035 : x + 0.035, Y + 0.022, 1.11],
        0.007,
        '#cbb98a'
      );
    }
  },
  pileta(k, o) {
    const c = '#cdbfa6',
      X = o.x + o.w / 2,
      Y = o.y + 0.24,
      z = o.h;
    k.bo('mueble', o.x + 0.02, o.y, 0.1, o.w - 0.04, o.d - 0.03, z - 0.13, c, 0.006);
    k.bo('liso', o.x + 0.05, o.y, 0, o.w - 0.1, o.d - 0.08, 0.1, '#6d6457', 0.003);
    for (let i = 0; i < 2; i++)
      cajon(k, o.y + o.d - 0.03, o.x + 0.03 + (i * (o.w - 0.05)) / 2, 0.12, (o.w - 0.07) / 2, z - 0.2, tono(c, 1.08), '#b9bec0', 'y');
    k.bo('brillo', o.x - 0.02, o.y, z - 0.03, o.w + 0.04, o.d + 0.02, 0.055, '#f7f7f4', 0.018);
    k.to(
      'brillo',
      X,
      Y + 0.02,
      z + 0.026,
      [
        [0.215, 0],
        [0.2, 0.012],
        [0.185, 0.004],
        [0.12, -0.018],
        [0.0001, -0.022]
      ],
      '#e9efef',
      26,
      1,
      0.72
    );
    k.ci('metal', X, Y + 0.02, z + 0.004, z + 0.009, 0.02, 0.02, '#8f9698');
    k.ca(
      'metal',
      [
        [X, o.y + 0.05, z + 0.02],
        [X, o.y + 0.05, z + 0.15],
        [X, o.y + 0.09, z + 0.185],
        [X, o.y + 0.165, z + 0.165]
      ],
      0.011,
      '#dfe3e4'
    );
    for (const s of [-1, 1]) k.ci('metal', X + s * 0.09, o.y + 0.05, z + 0.02, z + 0.065, 0.016, 0.013, '#dfe3e4');
    if (o.esp) {
      k.bo('mueble', o.x + 0.0, 0.004, 1.16, o.w, 0.022, 0.78, '#8a6142', 0.008);
      k.fy('espejo', 0.0275, o.x + 0.045, 1.205, o.w - 0.09, 0.69, '#e8eef0');
    }
    k.ci('brillo', o.x + 0.07, o.y + 0.1, z + 0.026, z + 0.12, 0.032, 0.034, '#8fb3b8');
    k.pal('liso', [o.x + 0.065, o.y + 0.1, z + 0.06], [o.x + 0.04, o.y + 0.09, z + 0.22], 0.005, '#d2574a');
    k.pal('liso', [o.x + 0.075, o.y + 0.1, z + 0.06], [o.x + 0.1, o.y + 0.11, z + 0.22], 0.005, '#3f7fb5');
  },
  inodoro(k, o) {
    const X = o.x + o.w / 2,
      y = o.y,
      c = '#f6f6f3';
    k.bo('brillo', o.x + 0.015, y, 0.4, o.w - 0.03, 0.17, 0.36, c, 0.03);
    k.bo('brillo', o.x + 0.005, y - 0.002, 0.755, o.w - 0.01, 0.185, 0.03, c, 0.012);
    k.ci('metal', X, y + 0.09, 0.78, 0.795, 0.022, 0.022, '#cfd4d5');
    k.to(
      'brillo',
      X,
      y + 0.36,
      0,
      [
        [0.0001, 0],
        [0.115, 0],
        [0.112, 0.03],
        [0.095, 0.12],
        [0.11, 0.22],
        [0.165, 0.33],
        [0.182, 0.385],
        [0.18, 0.4],
        [0.0001, 0.4]
      ],
      c,
      26,
      1,
      1.32
    );
    k.to(
      'liso',
      X,
      y + 0.37,
      0.4,
      [
        [0.12, 0.002],
        [0.125, 0.018],
        [0.155, 0.026],
        [0.185, 0.018],
        [0.188, 0.002]
      ],
      '#fbfbf9',
      26,
      1,
      1.28
    );
    k.to(
      'brillo',
      X,
      y + 0.37,
      0.4,
      [
        [0.122, 0.006],
        [0.05, 0.004],
        [0.0001, 0.003]
      ],
      '#aebfc4',
      20,
      1,
      1.28
    );
    k.co('liso', X - 0.175, y + 0.155, 0.42, 0.35, 0.045, 0.4, '#fbfbf9', 0.02, 0.004);
  },
  ducha(k, o) {
    const c = '#f1f3f2',
      z = 1.98;
    k.bo('brillo', o.x, o.y, 0, o.w, o.d, 0.055, c, 0.015);
    k.bo('brillo', o.x + 0.05, o.y + 0.05, 0.05, o.w - 0.1, o.d - 0.1, 0.008, '#dfe5e5', 0.003);
    k.ci('metal', o.x + 0.2, o.y + 0.2, 0.056, 0.062, 0.035, 0.035, '#aab0b2');
    k.pal('metal', [o.x + 0.03, o.y + 0.48, 0.95], [o.x + 0.03, o.y + 0.48, z], 0.01, '#dfe3e4');
    k.ca(
      'metal',
      [
        [o.x + 0.03, o.y + 0.48, z - 0.01],
        [o.x + 0.06, o.y + 0.48, z + 0.06],
        [o.x + 0.28, o.y + 0.48, z + 0.06],
        [o.x + 0.3, o.y + 0.48, z + 0.02]
      ],
      0.01,
      '#dfe3e4'
    );
    k.to(
      'metal',
      o.x + 0.3,
      o.y + 0.48,
      z - 0.015,
      [
        [0.0001, 0],
        [0.075, 0],
        [0.078, 0.008],
        [0.02, 0.03],
        [0.0001, 0.036]
      ],
      '#dfe3e4'
    );
    for (const s of [-1, 1])
      k.pal('metal', [o.x + 0.02, o.y + 0.48 + s * 0.09, 1.02], [o.x + 0.075, o.y + 0.48 + s * 0.09, 1.02], 0.02, '#dfe3e4', 0.016);
    if (!o.vid) return;
    for (const [a, b, w, d] of [
      [o.x, o.y + o.d - 0.012, o.w, 0.008],
      [o.x + o.w - 0.012, o.y, 0.008, o.d * 0.45]
    ]) {
      k.bo('vidrio', a, b, 0.06, w, d, o.h - 0.06, '#cfe6ea', 0.002);
      k.bo('metal', a, b - 0.004, o.h - 0.01, w + 0.004, d + 0.008, 0.02, '#d5dadb', 0.003);
      k.bo('metal', a, b - 0.004, 0.055, w + 0.004, d + 0.008, 0.015, '#d5dadb', 0.003);
    }
    k.pal('metal', [o.x + o.w - 0.008, o.y + o.d - 0.008, 0.055], [o.x + o.w - 0.008, o.y + o.d - 0.008, o.h], 0.011, '#d5dadb');
  },
  heladera(k, o) {
    const c = o.col,
      X = o.x + o.w - 0.05,
      m = /^#c4/.test(c) ? 'metal' : 'brillo',
      q = m === 'metal' ? '#a9aeb0' : c;
    k.bo('liso', o.x, o.y, 0.03, o.w - 0.06, o.d, o.h - 0.03, tono(c, 0.92), 0.015);
    for (const [z, h] of [
      [0.05, 1.07],
      [1.135, o.h - 1.14]
    ])
      k.bo(m, X - 0.008, o.y + 0.002, z, 0.055, o.d - 0.004, h, q, 0.02);
    for (const [z, h] of [
      [0.72, 0.34],
      [1.18, 0.28]
    ]) {
      k.ca(
        'metal',
        [
          [X + 0.045, o.y + 0.07, z],
          [X + 0.078, o.y + 0.07, z + 0.02],
          [X + 0.078, o.y + 0.07, z + h - 0.02],
          [X + 0.045, o.y + 0.07, z + h]
        ],
        0.009,
        '#c8cdcf'
      );
    }
    k.bo('negro', o.x + 0.02, o.y + 0.03, 0, o.w - 0.08, o.d - 0.06, 0.04, '#25282a', 0.004);
    const F = X + 0.0485;
    k.bo('papel', F, o.y + 0.33, 1.36, 0.002, 0.13, 0.17, '#f3ead0', 0.001);
    k.bo('liso', F, o.y + 0.385, 1.51, 0.008, 0.022, 0.022, '#c94b3a', 0.004);
    k.bo('papel', F, o.y + 0.5, 1.25, 0.002, 0.11, 0.12, '#a9cbdc', 0.001);
    k.bo('liso', F, o.y + 0.545, 1.352, 0.008, 0.022, 0.022, '#e2b13c', 0.004);
  },
  bacha(k, o) {
    const c = o.mad,
      z = o.h,
      X = o.x + o.w,
      w = o.d / 2,
      p = tono(o.col, 1);
    k.bo('mueble', o.x, o.y, 0.09, o.w - 0.035, o.d, z - 0.13, tono(c, 0.85), 0.003);
    k.bo('liso', o.x, o.y, 0, o.w - 0.09, o.d, 0.09, '#3a342e', 0.003);
    for (let i = 0; i < 2; i++) cajon(k, X - 0.035, o.y + 0.006 + i * w, 0.1, w - 0.012, z - 0.15, c);
    const s = [o.x + 0.1, o.y + 0.2, 0.38, 0.5],
      t = z - 0.035;
    k.bo('piedra', o.x, o.y, t, s[0] - o.x, o.d, 0.036, p, 0.003);
    k.bo('piedra', s[0] + s[2], o.y, t, X + 0.012 - s[0] - s[2], o.d, 0.036, p, 0.006);
    k.bo('piedra', s[0], o.y, t, s[2], s[1] - o.y, 0.036, p, 0.002);
    k.bo('piedra', s[0], s[1] + s[3], t, s[2], o.y + o.d - s[1] - s[3], 0.036, p, 0.002);
    const f = z - 0.16,
      M = 'metal',
      g = '#b4babc';
    k.po(
      M,
      [
        [s[0], s[1], f],
        [s[0] + s[2], s[1], f],
        [s[0] + s[2], s[1] + s[3], f],
        [s[0], s[1] + s[3], f]
      ].reverse(),
      g
    );
    k.fx(M, s[0], s[1], f, s[3], 0.16, g);
    k.fy(M, s[1], s[0], f, s[2], 0.16, g);
    k.po(
      M,
      [
        [s[0] + s[2], s[1], f],
        [s[0] + s[2], s[1] + s[3], f],
        [s[0] + s[2], s[1] + s[3], z],
        [s[0] + s[2], s[1], z]
      ],
      g
    );
    k.po(
      M,
      [
        [s[0] + s[2], s[1] + s[3], f],
        [s[0], s[1] + s[3], f],
        [s[0], s[1] + s[3], z],
        [s[0] + s[2], s[1] + s[3], z]
      ],
      g
    );
    k.ci(M, s[0] + s[2] / 2, s[1] + s[3] / 2, f, f + 0.006, 0.03, 0.03, '#7c8385');
    const Y = o.y + 0.45;
    k.ca(
      M,
      [
        [o.x + 0.05, Y, z],
        [o.x + 0.05, Y, z + 0.22],
        [o.x + 0.11, Y, z + 0.3],
        [o.x + 0.21, Y, z + 0.28],
        [o.x + 0.23, Y, z + 0.21]
      ],
      0.012,
      '#dfe3e4'
    );
    k.pal(M, [o.x + 0.05, Y + 0.08, z], [o.x + 0.05, Y + 0.08, z + 0.05], 0.014, '#dfe3e4');
    k.pal(M, [o.x + 0.05, Y + 0.08, z + 0.05], [o.x + 0.1, Y + 0.08, z + 0.07], 0.006, '#dfe3e4');
    k.bo('pano', o.x + 0.52, o.y + 0.78, z, 0.07, 0.1, 0.026, '#d9b53f', 0.008);
    k.ci('brillo', o.x + 0.06, o.y + 0.09, z, z + 0.17, 0.03, 0.026, '#7fae6a');
    k.ci('liso', o.x + 0.06, o.y + 0.09, z + 0.17, z + 0.21, 0.01, 0.008, '#f1efe8');
    k.pal('pano', [X + 0.004, o.y + 0.25, z - 0.11], [X + 0.004, o.y + 0.25, z - 0.11], 0.001, '#ffffff');
    k.co('pano', X - 0.002, o.y + 0.56, z - 0.46, 0.014, 0.26, 0.34, '#b9674f', 0.006, 0.004, 4);
  },
  horno(k, o) {
    const c = o.col,
      X = o.x + o.w,
      z = o.h,
      m = /^#5d/.test(c) ? 'metal' : 'brillo',
      q = m === 'metal' ? '#9aa1a4' : c;
    k.bo('liso', o.x, o.y + 0.004, 0.05, o.w - 0.03, o.d - 0.008, z - 0.09, tono(c, 0.85), 0.004);
    k.bo(m, X - 0.038, o.y + 0.006, 0.13, 0.04, o.d - 0.012, 0.55, q, 0.01);
    k.bo('negro', X - 0.001, o.y + 0.07, 0.22, 0.006, o.d - 0.14, 0.33, '#15181a', 0.003);
    k.pal('metal', [X + 0.04, o.y + 0.07, 0.625], [X + 0.04, o.y + o.d - 0.07, 0.625], 0.01, '#c8cdcf');
    for (const s of [0.09, o.d - 0.09]) k.pal('metal', [X, o.y + s, 0.625], [X + 0.04, o.y + s, 0.625], 0.006, '#c8cdcf');
    k.bo(m, X - 0.038, o.y + 0.006, 0.7, 0.036, o.d - 0.012, 0.13, q, 0.006);
    for (let i = 0; i < 5; i++) {
      k.pal(
        'negro',
        [X - 0.004, o.y + 0.09 + (i * (o.d - 0.18)) / 4, 0.765],
        [X + 0.024, o.y + 0.09 + (i * (o.d - 0.18)) / 4, 0.765],
        0.018,
        '#1d2022',
        0.015,
        12
      );
    }
    k.bo('liso', o.x + 0.03, o.y + 0.02, 0, o.w - 0.1, o.d - 0.04, 0.05, '#2b2d2f', 0.003);
    k.bo('metal', o.x, o.y, z - 0.045, o.w, o.d, 0.04, '#a4abad', 0.008);
    for (const [u, v] of [
      [0.16, 0.16],
      [0.42, 0.16],
      [0.16, 0.45],
      [0.42, 0.45]
    ]) {
      const x = o.x + u,
        y = o.y + v;
      k.ci('negro', x, y, z - 0.006, z + 0.012, 0.042, 0.036, '#24272a');
      for (let i = 0; i < 4; i++) {
        const a = (i * PI) / 2 + PI / 4;
        k.pal(
          'negro',
          [x + C(a) * 0.03, y + S(a) * 0.03, z + 0.022],
          [x + C(a) * 0.11, y + S(a) * 0.11, z + 0.022],
          0.005,
          '#1b1d1f',
          0.005,
          5
        );
        k.pal(
          'negro',
          [x + C(a) * 0.105, y + S(a) * 0.105, z - 0.004],
          [x + C(a) * 0.105, y + S(a) * 0.105, z + 0.022],
          0.005,
          '#1b1d1f',
          0.005,
          5
        );
      }
    }
    const x = o.x + 0.16,
      y = o.y + 0.45,
      p = z + 0.028;
    k.to(
      'metal',
      x,
      y,
      p,
      [
        [0.0001, 0],
        [0.098, 0],
        [0.105, 0.008],
        [0.106, 0.135],
        [0.11, 0.142],
        [0.103, 0.146],
        [0.099, 0.138],
        [0.097, 0.1],
        [0.0001, 0.1]
      ],
      '#c3c8ca',
      26
    );
    k.to(
      'brillo',
      x,
      y,
      p,
      [
        [0.096, 0.112],
        [0.05, 0.116],
        [0.0001, 0.114]
      ],
      '#a5512b',
      20
    );
    for (const s of [-1, 1])
      k.ca(
        'negro',
        [
          [x + s * 0.104, y - 0.03, p + 0.105],
          [x + s * 0.138, y - 0.025, p + 0.11],
          [x + s * 0.138, y + 0.025, p + 0.11],
          [x + s * 0.104, y + 0.03, p + 0.105]
        ],
        0.007,
        '#1d2022'
      );
    k.pal('mueble', [x + 0.02, y + 0.03, p + 0.1], [x + 0.09, y + 0.1, p + 0.27], 0.007, '#b98a55');
    const e = [o.x + 0.42, o.y + 0.16, z + 0.028];
    k.to(
      'negro',
      e[0],
      e[1],
      e[2],
      [
        [0.0001, 0],
        [0.085, 0],
        [0.112, 0.035],
        [0.114, 0.038],
        [0.106, 0.036],
        [0.082, 0.006],
        [0.0001, 0.005]
      ],
      '#232628',
      24
    );
    k.pal('negro', [e[0] + 0.09, e[1] + 0.04, e[2] + 0.035], [e[0] + 0.24, e[1] + 0.1, e[2] + 0.06], 0.01, '#1b1d1f');
  },
  garrafa(k, o) {
    const x = o.x + 0.16,
      y = o.y + 0.16;
    k.to(
      'liso',
      x,
      y,
      0,
      [
        [0.0001, 0.01],
        [0.13, 0.01],
        [0.135, 0],
        [0.14, 0.02],
        [0.152, 0.06],
        [0.155, 0.12],
        [0.155, 0.4],
        [0.135, 0.48],
        [0.07, 0.53],
        [0.03, 0.545],
        [0.0001, 0.545]
      ],
      '#d9a827',
      24
    );
    k.to(
      'liso',
      x,
      y,
      0.535,
      [
        [0.075, 0],
        [0.075, 0.1],
        [0.07, 0.1],
        [0.07, 0]
      ],
      '#c2951f',
      20
    );
    k.ci('metal', x, y, 0.54, 0.62, 0.018, 0.014, '#b28d3c');
    k.ca(
      'liso',
      [
        [x, y, 0.61],
        [x - 0.1, y - 0.02, 0.66],
        [x - 0.16, y - 0.12, 0.52],
        [x - 0.19, y - 0.2, 0.4]
      ],
      0.009,
      '#c4622d'
    );
  },
  alacena(k, o) {
    const c = o.col,
      x = o.x,
      y = o.y;
    for (const s of [0, 1]) k.bo('mueble', x, y + s * (o.d - 0.03), 0, o.w, 0.03, o.h, c, 0.005);
    k.bo('mueble', x, y + 0.02, 0.03, 0.014, o.d - 0.04, o.h - 0.04, tono(c, 0.78), 0.002);
    for (let f = 0; f <= 5; f++)
      k.bo(
        'mueble',
        x + 0.004,
        y + 0.02,
        f === 5 ? o.h - 0.02 : 0.035 + f * 0.335,
        o.w - 0.006,
        o.d - 0.04,
        0.024,
        f === 5 ? c : tono(c, 1.05),
        0.004
      );
    k.bo('mueble', x - 0.005, y - 0.012, o.h, o.w + 0.02, o.d + 0.024, 0.028, c, 0.01);
  },
  asiento(k, o) {
    const c = o.col,
      n = Math.max(1, Math.floor(o.w / 0.62));
    k.co('pano', o.x - 0.01, o.y + 0.02, 0.09, o.w + 0.02, o.d - 0.14, 0.2, tono(c, 0.82), 0.03, 0.002, 5);
    for (let i = 0; i < n; i++)
      k.co('pano', o.x + (o.w * i) / n + 0.004, o.y + 0.16, 0.27, o.w / n - 0.008, o.d - 0.25, 0.165, c, 0.055, 0.022, 9);
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1]
    ])
      k.pal(
        'mueble',
        [o.x + 0.02 + a * (o.w - 0.04), o.y + 0.08 + b * (o.d - 0.26), 0.11],
        [o.x - 0.01 + a * (o.w + 0.02), o.y + 0.06 + b * (o.d - 0.22), 0],
        0.02,
        '#5b3f2b',
        0.013
      );
  },
  respaldo(k, o) {
    const c = o.col,
      n = Math.max(1, Math.floor(o.w / 0.62));
    k.co('pano', o.x - 0.01, o.y, 0.12, o.w + 0.02, 0.17, o.h - 0.16, tono(c, 0.88), 0.05, 0.004, 6);
    for (let i = 0; i < n; i++)
      k.co('pano', o.x + (o.w * i) / n + 0.006, o.y + 0.1, 0.42, o.w / n - 0.012, 0.19, 0.44, tono(c, 1.03), 0.075, 0.035, 9);
    if (o.w > 1)
      k.co(
        'pano',
        o.x + 0.03,
        o.y + 0.24,
        0.45,
        0.36,
        0.14,
        0.34,
        tono(c, 1).map((v, i) => [0.42, 0.16, 0.1][i] * 0.6 + v * 0.4),
        0.06,
        0.03,
        7
      );
  },
  brazo(k, o) {
    k.co('pano', o.x, o.y + 0.01, 0.1, o.w, o.d - 0.08, o.h - 0.1, tono(o.col, 0.95), 0.065, 0.006, 7);
  },
  mesatv(k, o) {
    const c = o.col,
      X = o.x + o.w,
      w = o.d / 2;
    k.bo('mueble', o.x, o.y, o.h - 0.03, o.w + 0.01, o.d, 0.03, c, 0.008);
    k.bo('mueble', o.x + 0.005, o.y + 0.01, 0.12, o.w - 0.03, o.d - 0.02, o.h - 0.15, tono(c, 0.85), 0.004);
    for (let i = 0; i < 2; i++) cajon(k, X - 0.02, o.y + 0.015 + i * (w - 0.005), 0.13, w - 0.025, o.h - 0.17, tono(c, 1.08));
    patas(k, o.x, o.y, o.w, o.d, 0.13, tono(c, 0.7), 0.017, 0.05);
    k.bo('negro', o.x + 0.22, o.y + 0.06, o.h, 0.12, 0.2, 0.035, '#1b1e20', 0.006);
  },
  parlante(k, o) {
    k.bo('negro', o.x, o.y, 0, o.w, o.d, o.h, '#24282b', 0.014);
    const X = o.x + o.w;
    for (const [z, r] of [
      [0.17, 0.085],
      [0.37, 0.055]
    ]) {
      k.pal('liso', [X - 0.002, o.y + o.d / 2, z], [X + 0.008, o.y + o.d / 2, z], r, '#4a5054', r, 22);
      k.pal('negro', [X + 0.006, o.y + o.d / 2, z], [X + 0.013, o.y + o.d / 2, z], r * 0.45, '#15181a', r * 0.3, 18);
    }
    k.bo('metal', X - 0.004, o.y + 0.05, 0.455, 0.01, o.d - 0.1, 0.022, '#9fa8ab', 0.003);
  },
  tele(k, o, e) {
    k.bo('negro', o.x + 0.012, o.y, o.z + 0.015, 0.035, o.d, o.h, '#101214', 0.008);
    k.bo('negro', o.x - 0.02, o.y + 0.2, o.z + 0.15, 0.04, o.d - 0.4, 0.3, '#17191b', 0.012);
    for (const s of [0.18, o.d - 0.18]) k.bo('negro', o.x - 0.05, o.y + s - 0.012, 0.45, 0.18, 0.024, 0.075, '#17191b', 0.006);
    e.tele({ x: o.x + 0.0485, y: o.y + 0.012, z: o.z + 0.03, d: o.d - 0.024, h: o.h - 0.03 });
  },
  alfombra(k, o) {
    const c = o.col;
    k.bo('pelo', o.x, o.y, 0.001, o.w, o.d, 0.013, tono(c, 0.75), 0.005);
    k.bo('pelo', o.x + 0.07, o.y + 0.07, 0.004, o.w - 0.14, o.d - 0.14, 0.0125, tono(c, 1.12), 0.003);
    k.bo('pelo', o.x + 0.13, o.y + 0.13, 0.006, o.w - 0.26, o.d - 0.26, 0.012, tono(c, 0.86), 0.003);
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 4; j++)
        if ((i + j) % 2)
          k.bo(
            'pelo',
            o.x + 0.22 + (i * (o.w - 0.44)) / 5,
            o.y + 0.2 + (j * (o.d - 0.4)) / 4,
            0.008,
            (o.w - 0.5) / 5,
            (o.d - 0.46) / 4,
            0.0112,
            tono(c, 1.15),
            0.002
          );
    for (const s of [0, 1])
      for (let i = 0; i < 26; i++)
        k.bo('pelo', o.x + (s ? o.w : -0.035), o.y + 0.012 + (i * (o.d - 0.02)) / 26, 0.001, 0.036, 0.012, 0.006, '#d8d0bd', 0.002);
  },
  mesa(k, o) {
    const c = o.col;
    k.bo('mueble', o.x - 0.01, o.y - 0.01, o.z + 0.012, o.w + 0.02, o.d + 0.02, 0.036, c, 0.011);
    for (const s of [0, 1]) {
      k.bo('mueble', o.x + 0.08, o.y + 0.07 + s * (o.d - 0.16), o.z - 0.075, o.w - 0.16, 0.02, 0.09, tono(c, 0.88), 0.004);
      k.bo('mueble', o.x + 0.07 + s * (o.w - 0.16), o.y + 0.08, o.z - 0.075, 0.02, o.d - 0.16, 0.09, tono(c, 0.88), 0.004);
    }
  },
  pata(k, o) {
    const c = tono(o.col, 0.9),
      x = o.x + 0.03,
      y = o.y + 0.03;
    k.b('mueble').tubo([x, o.h + 0.01, y], [x, 0, y], 0.042, 0.026, 4, col(c));
  },
  escri(k, o, e) {
    const c = o.col,
      z = o.h;
    k.bo('mueble', o.x - 0.01, o.y - 0.01, z - 0.032, o.w + 0.02, o.d + 0.02, 0.034, c, 0.009);
    k.bo('mueble', o.x, o.y + 0.03, 0, 0.028, o.d - 0.05, z - 0.03, tono(c, 0.88), 0.004);
    k.bo('mueble', o.x + o.w - 0.36, o.y + 0.05, 0.05, 0.345, o.d - 0.08, z - 0.08, tono(c, 0.88), 0.004);
    for (let i = 0; i < 3; i++) {
      k.bo('mueble', o.x + o.w - 0.35, o.y + 0.038, 0.065 + i * 0.205, 0.325, 0.018, 0.195, tono(c, 1.07), 0.005);
      k.pal(
        'metal',
        [o.x + o.w - 0.23, o.y + 0.024, 0.19 + i * 0.205],
        [o.x + o.w - 0.15, o.y + 0.024, 0.19 + i * 0.205],
        0.005,
        '#c9c2b0'
      );
    }
    k.bo('mueble', o.x + 0.02, o.y + o.d - 0.06, 0.3, o.w - 0.38, 0.018, 0.4, tono(c, 0.85), 0.003);
    if (o.libre) {
      for (let i = 0; i < 4; i++)
        k.bo(
          'papel',
          o.x + 0.2 + h01(i, 3) * 0.02,
          o.y + 0.14,
          z + 0.002 + i * 0.02,
          0.24,
          0.17,
          0.019,
          LIBRO[(i * 3) % 10],
          0.002,
          (h01(i) - 0.5) * 0.2
        );
      k.bo('papel', o.x + 0.62, o.y + 0.14, z + 0.002, 0.21, 0.29, 0.004, '#fbf9f1', 0.001, 0.15);
      return;
    }
    e.pan(o, monitor(k, o.x + 0.28, o.y + 0.33, z));
    k.bo('liso', o.x + 0.36, o.y + 0.08, z + 0.002, 0.42, 0.13, 0.014, '#26292c', 0.005);
    for (let f = 0; f < 4; f++) k.bo('liso', o.x + 0.372, o.y + 0.09 + f * 0.029, z + 0.013, 0.396, 0.022, 0.007, '#3a3e42', 0.003);
    k.co('liso', o.x + 0.84, o.y + 0.1, z + 0.002, 0.055, 0.095, 0.03, '#26292c', 0.014, 0.004, 5);
    k.to(
      'brillo',
      o.x + 0.16,
      o.y + 0.2,
      z + 0.002,
      [
        [0.0001, 0],
        [0.034, 0],
        [0.038, 0.01],
        [0.038, 0.085],
        [0.034, 0.085],
        [0.034, 0.02],
        [0.0001, 0.02]
      ],
      PRO[Math.floor(o.x * 3 + o.y * 5) % 10],
      16
    );
    k.bo('papel', o.x + 0.93, o.y + 0.18, z + 0.002, 0.21, 0.28, 0.006 + h01(o.x, o.y) * 0.03, '#f7f4ea', 0.001, -0.12);
  },
  planta(k, o) {
    const x = o.x + o.w / 2,
      y = o.y + o.d / 2,
      r = Math.min(0.17, o.w * 0.44),
      z = 0.3;
    k.to(
      'liso',
      x,
      y,
      0,
      [
        [0.0001, 0],
        [r * 0.7, 0],
        [r * 0.74, 0.02],
        [r * 0.96, z - 0.05],
        [r * 1.06, z - 0.05],
        [r * 1.08, z],
        [r * 0.95, z],
        [r * 0.93, z - 0.04],
        [0.0001, z - 0.035]
      ],
      o.col,
      24
    );
    k.to(
      'pelo',
      x,
      y,
      z - 0.04,
      [
        [r * 0.94, 0],
        [r * 0.5, 0.012],
        [0.0001, 0.016]
      ],
      '#3a2a1d',
      14
    );
    const M = k.b('hoja');
    for (let i = 0; i < 17; i++) {
      const a = i * 2.4 + h01(i, x) * 0.6,
        l = 0.42 + h01(i, 3) * 0.42,
        ab = 0.35 + h01(i, 5) * 0.75,
        c = lin(['#3c6b35', '#4d8242', '#2f5a2f', '#5d9150'][i % 4]),
        P = [];
      const N = 7;
      for (let j = 0; j <= N; j++) {
        const t = j / N,
          R = l * (S(ab * t) / ab) * 1.0 + 0.02,
          h = z - 0.03 + l * 1.25 * t - l * ab * 0.62 * t * t,
          w = 0.052 * S(PI * Math.min(1, t * 0.94 + 0.06)) ** 0.7 * (1 + h01(i, 8) * 0.4);
        P.push([x + C(a) * R, y + S(a) * R, h, w]);
      }
      const nx = -S(a),
        ny = C(a);
      for (let j = 0; j < N; j++) {
        const p = P[j],
          q = P[j + 1];
        for (const s of [-1, 1]) {
          const L = (e, u, dz) => [e[0] + nx * e[3] * u * s, e[2] + dz * e[3], e[1] + ny * e[3] * u * s],
            A = [L(p, 0, 0), L(p, 1, 0.35), L(q, 1, 0.35), L(q, 0, 0)],
            cc = c.map(v => v * (s > 0 ? 1.08 : 0.92) * (0.75 + (0.35 * j) / N));
          M.cara(...A, cc);
        }
      }
    }
  },
  biblio(k, o) {
    const c = o.col,
      X = o.x + o.w;
    for (const s of [0, 1]) k.bo('mueble', o.x, o.y + s * (o.d - 0.028), 0, o.w, 0.028, o.h, c, 0.005);
    k.bo('mueble', o.x, o.y + 0.02, 0.02, 0.012, o.d - 0.04, o.h - 0.03, tono(c, 0.7), 0.002);
    const n = Math.round((o.h - 0.1) / 0.345);
    for (let f = 0; f <= n; f++)
      k.bo('mueble', o.x + 0.003, o.y + 0.02, 0.05 + (f * (o.h - 0.08)) / n, o.w - 0.005, o.d - 0.04, 0.024, c, 0.004);
    for (let f = 0; f < n; f++) {
      const z = 0.075 + (f * (o.h - 0.08)) / n;
      let y = o.y + 0.034,
        i = 0;
      while (y < o.y + o.d - 0.08) {
        const g = 0.02 + h01(i, f + o.x) * 0.024,
          h = 0.19 + h01(i, f + 5) * 0.085,
          p = 0.15 + h01(i, f + 9) * 0.05;
        if (h01(i, f + 21) > 0.93 && y < o.y + o.d - 0.26) {
          k.to(
            'brillo',
            X - 0.13,
            y + 0.07,
            z,
            [
              [0.0001, 0],
              [0.035, 0],
              [0.058, 0.05],
              [0.04, 0.11],
              [0.028, 0.14],
              [0.0001, 0.14]
            ],
            PRO[(i + f) % 10],
            14
          );
          y += 0.15;
          i++;
          continue;
        }
        k.bo(
          'papel',
          X - 0.05 - p + h01(i, f) * 0.02,
          y,
          z,
          p,
          g - 0.001,
          h,
          LIBRO[(i * 5 + f * 3 + Math.floor(h01(i, f) * 4)) % 10],
          0.0025
        );
        if (g > 0.03)
          k.bo('papel', X - 0.05 + h01(i, f) * 0.02 - 0.0005, y + 0.004, z + h * 0.62, 0.0012, g - 0.009, h * 0.16, '#e6d9b2', 0.0003);
        y += g;
        i++;
      }
    }
  }
};
export function bien(k, i, x, y, z, c, r = 0.5) {
  // una unidad de cada cosa, con su forma; el frente mira hacia +x
  const B = (w, d, h, q = c, e) => {
      k.bo('papel', x - w / 2, y - d / 2, z, w, d, h, q, 0.006, (r - 0.5) * 0.16);
      if (e) k.bo('papel', x - w / 2 + 0.001, y - d / 2 + 0.008, z + h * 0.32, w + 0.001, d - 0.016, h * 0.36, e, 0.002, (r - 0.5) * 0.16);
    },
    bolsa = (q, e) => {
      k.co('papel', x - 0.05, y - 0.055, z, 0.1, 0.11, 0.17, q, 0.025, 0.012, 5);
      k.bo('papel', x + 0.044, y - 0.035, z + 0.05, 0.01, 0.07, 0.07, e, 0.002);
      k.bo('papel', x - 0.008, y - 0.05, z + 0.155, 0.016, 0.1, 0.03, q, 0.003);
    };
  if (i === 0) k.co('pelo', x - 0.06, y - 0.045, z, 0.13, 0.09, 0.085, '#b9783a', 0.035, 0.014, 6);
  else if ([1, 2, 3, 16, 17].includes(i))
    bolsa(
      i === 17 ? '#3f7a45' : i === 3 ? '#d9b648' : i === 16 ? '#eef0f2' : '#efe7d2',
      i === 17 ? '#efe6b8' : i === 16 ? '#4d79a8' : i === 3 ? '#b8432f' : '#b98a4a'
    );
  else if ([4, 5, 6, 8].includes(i))
    for (let q = 0; q < 4; q++)
      k.to(
        i === 6 || i === 8 ? 'brillo' : 'liso',
        x + ((q % 2) - 0.5) * 0.07 + (q === 3 ? 0.01 : 0),
        y + ((q >> 1) - 0.5) * 0.065,
        z,
        [
          [0.0001, 0],
          [0.02, 0.003],
          [0.034, 0.02],
          [0.037, 0.035],
          [0.03, 0.055],
          [0.012, 0.066],
          [0.0001, 0.066]
        ],
        c,
        12
      );
  else if (i === 7)
    k.to(
      'hoja',
      x,
      y,
      z,
      [
        [0.0001, 0],
        [0.05, 0.01],
        [0.07, 0.045],
        [0.075, 0.08],
        [0.05, 0.105],
        [0.02, 0.11],
        [0.0001, 0.1]
      ],
      '#6f9f49',
      11
    );
  else if (i === 9) {
    B(0.07, 0.07, 0.19, '#f3f1ea', '#3f78a8');
    k.bo('papel', x - 0.035, y - 0.006, z + 0.19, 0.07, 0.012, 0.02, '#f3f1ea', 0.002);
  } else if (i === 11) {
    B(0.11, 0.1, 0.055, '#b9ad98');
  } else if (i === 12 || i === 13) {
    B(0.12, 0.1, 0.02, '#f4f4f0');
    k.co('brillo', x - 0.05, y - 0.04, z + 0.015, 0.1, 0.08, 0.035, i === 12 ? '#9c3a35' : '#e2b78f', 0.016, 0.006, 5);
  } else if (i === 14) {
    k.ci('metal', x, y, z, z + 0.105, 0.036, 0.036, '#c9ced0');
    k.ci('papel', x, y, z + 0.012, z + 0.093, 0.0368, 0.0368, '#4e8a45');
  } else if (i === 15) {
    k.to(
      'brillo',
      x,
      y,
      z,
      [
        [0.0001, 0],
        [0.034, 0],
        [0.037, 0.01],
        [0.037, 0.13],
        [0.03, 0.165],
        [0.013, 0.19],
        [0.013, 0.215],
        [0.0001, 0.215]
      ],
      '#d9a93a',
      14
    );
    k.ci('liso', x, y, z + 0.21, z + 0.232, 0.016, 0.016, '#c23b2c');
    k.ci('papel', x, y, z + 0.045, z + 0.11, 0.0376, 0.0376, '#f3ead0');
  } else if (i === 18) B(0.06, 0.09, 0.035, '#e9c9d2', '#4f8fc4');
  else if (i === 19) {
    k.ci('papel', x, y, z, z + 0.1, 0.052, 0.052, '#f6f6f2');
    k.ci('papel', x, y, z + 0.0985, z + 0.101, 0.02, 0.02, '#a08a6c');
  } else B(0.1, 0.09, 0.07, c);
}
/* Lo que hay en la despensa: cada cosa con su forma, y tantas como días alcanza. */
export function despensa(k, o, a, M, COSA) {
  const X = o.x,
    F = (i, x, y, z) => bien(k, i, x, y, z, COSA[i], h01(i, y * 9));
  for (let f = 0; f < 5; f++)
    for (let q = 0; q < 4; q++) {
      const i = f * 4 + q;
      if (!M.GOODS[i] || !a.al) continue;
      const d = a.rit && a.rit[i] > 1e-6 ? M.diasDe(a, i) : 0,
        n = d < 0.3 ? 0 : Math.min(4, Math.ceil(d / 2)),
        y = o.y + 0.1 + q * 0.285;
      for (let j = 0; j < n; j++) F(i, X + 0.3 - (j >> 1) * 0.15, y + (j % 2) * 0.125, 0.0605 + f * 0.335);
    }
}
export const firmaDespensa = (a, M) => {
  let s = '';
  for (let i = 0; i < 20; i++) {
    const d = a.rit && a.rit[i] > 1e-6 && a.al ? M.diasDe(a, i) : 0;
    s += d < 0.3 ? 0 : Math.min(4, Math.ceil(d / 2));
  }
  return s;
};

// ───── edificios: piezas redondas, y el resto con las mismas cajas del plano ─────
const HECHAS = new Map(); // lo que se repite se arma una sola vez
function repite(k, clave, x, y, z, g, arma) {
  let q = HECHAS.get(clave);
  if (!q) {
    const t = taller();
    arma(t);
    q = Object.entries(t.J).map(([n, m]) => [n, m.geo()]);
    HECHAS.set(clave, q);
  }
  const m = new T.Matrix4().makeRotationY(g).setPosition(x, z, y);
  for (const [n, G] of q) k.b(n).suma(G, m);
}

const GEN3 = {
    farm: ['#8fd0b0', '#6fb0d8', '#f0d070', '#e58f8f'],
    ropa: ['#b0567a', '#4f7fa8', '#d9b060', '#6f8f5a', '#d8d2c8', '#39424e'],
    tecno: ['#2b3236', '#5a666c', '#e8ecee']
  },
  VID = ['#2c5a34', '#6b3d1a', '#c9b98a', '#3a1420', '#dfe9ea', '#8a5a1e'];
const llena = (W, M, i) => Math.min(1, (W.a.super.st[i] || 0) / Math.max(0.01, (W.dem[i] || 1) * 9)); // cuánto queda en la góndola, según el depósito del súper
export const firmaSuper = (W, M) => W.a.super.st.map((q, i) => Math.round(llena(W, M, i) * 11)).join();
const botella = (t, c, f) => {
  t.to(
    f % 3 ? 'brillo' : 'vidrio',
    0,
    0,
    0,
    f % 2
      ? [
          [0.0001, 0],
          [0.036, 0],
          [0.039, 0.008],
          [0.039, 0.15],
          [0.03, 0.19],
          [0.013, 0.22],
          [0.013, 0.29],
          [0.0001, 0.29]
        ]
      : [
          [0.0001, 0],
          [0.042, 0],
          [0.045, 0.01],
          [0.045, 0.12],
          [0.04, 0.16],
          [0.014, 0.19],
          [0.014, 0.25],
          [0.0001, 0.25]
        ],
    c,
    14
  );
  t.ci('metal', 0, 0, f % 2 ? 0.28 : 0.24, f % 2 ? 0.305 : 0.265, 0.016, 0.016, ['#c9a24a', '#b8433a', '#22272a'][f % 3], 10);
  t.ci('papel', 0, 0, 0.045, 0.11, f % 2 ? 0.0396 : 0.0456, f % 2 ? 0.0396 : 0.0456, '#efe6cf', 14);
};
function estante(k, o, eje, e) {
  // eje 0: el frente mira hacia +y; 1: hacia +x
  const Lg = eje ? o.d : o.w,
    fo = eje ? o.w : o.d,
    nv = Math.floor((o.h - 0.1) / 0.42),
    c = o.col,
    bar = o.gen === 'bar',
    m = bar || o.caja ? 'mueble' : 'liso',
    q = (a, p, z, w, d, h, co, r = 0.004) =>
      eje ? k.bo(m, o.x + p, o.y + a, z, d, w, h, co, r) : k.bo(m, o.x + a, o.y + p, z, w, d, h, co, r),
    pon = (cl2, a, p, z, arma, g = 0) => repite(k, cl2, eje ? o.x + p : o.x + a, eje ? o.y + a : o.y + p, z, (eje ? 0 : -PI / 2) + g, arma);
  q(0, 0, 0, Lg, fo, 0.11, tono(c, 0.72));
  q(0, 0, 0.1, Lg, 0.03, o.h - 0.1, tono(c, 0.9));
  for (const a of [0, Lg - 0.03]) q(a, 0, 0.05, 0.03, fo * (o.st ? 0.55 : 1), o.h - 0.05, tono(c, 0.85), 0.006);
  q(-0.005, 0, o.h - 0.02, Lg + 0.01, o.st ? 0.12 : fo, 0.03, c, 0.006);
  for (let f = 0; f < nv; f++) {
    const z = 0.11 + f * 0.42;
    if (f) {
      q(0.02, 0.02, z - 0.022, Lg - 0.04, fo - 0.03, 0.022, c);
      if (!bar && !o.caja) q(0.02, fo - 0.016, z - 0.03, Lg - 0.04, 0.01, 0.034, o.st ? '#e3b23a' : '#f4f4f0', 0.002);
    }
    if (o.caja) {
      let a = 0.06,
        i = 0;
      while (a < Lg - 0.42) {
        const w = 0.3 + h01(i, f) * 0.22,
          h = 0.17 + h01(i, f + 3) * 0.17,
          t = ['#c69a62', '#b98a55', '#d4ab74'][(i + f) % 3],
          d = fo - 0.16;
        if (h01(i, f + 8) > 0.12 && a + w < Lg - 0.04)
          pon('cj' + w.toFixed(1) + h.toFixed(1) + ((i + f) % 3), a + w / 2, 0.08 + d / 2, z, u => {
            const W2 = +w.toFixed(1) - 0.02,
              H2 = +h.toFixed(1) + 0.04;
            u.bo('papel', -0.22, -W2 / 2, 0, 0.44, W2, H2, t, 0.006);
            u.bo('papel', -0.222, -0.025, 0.02, 0.444, 0.05, H2 - 0.018, '#dcc79a', 0.002);
            u.bo('papel', 0.219, -W2 / 2 + 0.04, H2 * 0.5, 0.003, 0.09, 0.06, '#f6f4ec', 0.001);
          });
        a += w + 0.05;
        i++;
      }
      continue;
    }
    if (o.st) {
      const N = e.M.GOODS.length;
      for (let j = 0; j < Math.floor((Lg - 0.1) / 0.145); j++) {
        const i = (o.f * 7 + f * 3 + Math.floor(j / 5)) % N;
        if (((j * 7) % 11) / 11 > llena(e.W, e.M, i)) continue;
        for (const p of [0.28, 0.46])
          pon('bien' + i + '.' + ((j + (p > 0.3)) % 3), 0.12 + j * 0.145, p, z, u =>
            bien(u, i, 0, 0, 0, e.COSA[i], ((j + (p > 0.3)) % 3) / 2)
          );
      }
      continue;
    }
    const G = GEN3[o.gen] || GEN3.farm;
    if (bar) {
      for (let j = 0; j < Math.floor((Lg - 0.1) / 0.115); j++) {
        const v = (j * 5 + f * 3) % 6,
          s = (j + f) % 2;
        if (f === 0 && j % 7 > 3) continue;
        pon('bot' + v + s, 0.1 + j * 0.115, 0.2 + (j % 2) * 0.06, z, u => botella(u, VID[v], s + v * 2));
      }
    } else if (o.gen === 'ropa') {
      for (let j = 0; j < Math.floor((Lg - 0.1) / 0.36); j++) {
        const n = 2 + ((j * 3 + f) % 4);
        for (let l = 0; l < n; l++)
          pon('rop' + ((j * 2 + l + f) % 6), 0.22 + j * 0.36, 0.26, z + l * 0.052, u => {
            u.co('pano', -0.15, -0.14, 0, 0.3, 0.28, 0.05, G[(j * 2 + l + f) % 6], 0.022, 0.006, 5);
          });
      }
    } else if (o.gen === 'tecno') {
      for (let j = 0; j < Math.floor((Lg - 0.1) / 0.42); j++) {
        const v = (j + f) % 3;
        pon('tec' + v, 0.25 + j * 0.42, 0.24, z, u => {
          if (v === 0) {
            monitor2(u);
          } else if (v === 1) {
            u.bo('negro', -0.11, -0.09, 0, 0.22, 0.18, 0.26, '#1d2125', 0.015);
            u.pal('metal', [0.108, 0, 0.09], [0.114, 0, 0.09], 0.062, '#5c6468', 0.062, 20);
            u.pal('metal', [0.108, 0, 0.2], [0.114, 0, 0.2], 0.028, '#5c6468', 0.028, 16);
          } else {
            u.bo('papel', -0.1, -0.15, 0, 0.2, 0.3, 0.22, '#e8ecee', 0.005);
            u.bo('papel', 0.099, -0.12, 0.05, 0.003, 0.24, 0.12, '#3b6ea5', 0.001);
          }
        });
      }
    } else
      for (let j = 0; j < Math.floor((Lg - 0.1) / 0.105); j++) {
        if (h01(j, f + 2) > 0.9) continue;
        const v = (Math.floor(j / 3) + f) % 4,
          h = 0.08 + v * 0.03,
          n = v % 2 ? 2 : 1;
        for (const p of [0.18, 0.32])
          for (let l = 0; l < n; l++)
            pon('rem' + v, 0.09 + j * 0.105, p, z + l * h, u => {
              if (v === 2) {
                u.ci('liso', 0, 0, 0, 0.1, 0.034, 0.034, '#f4f4f0', 14);
                u.ci('liso', 0, 0, 0.1, 0.128, 0.028, 0.028, G[v], 14);
                u.ci('papel', 0, 0, 0.02, 0.075, 0.0345, 0.0345, G[1], 14);
              } else {
                u.bo('papel', -0.045, -0.043, 0, 0.09, 0.086, h - 0.004, '#fbfbf8', 0.003);
                u.bo('papel', 0.0445, -0.043, h * 0.18, 0.0015, 0.086, h * 0.34, G[v], 0.0005);
              }
            });
      }
  }
}
const monitor2 = u => {
  u.bo('negro', 0.0, -0.17, 0.07, 0.02, 0.34, 0.23, '#121416', 0.006);
  u.pal('negro', [-0.01, 0, 0.01], [0, 0, 0.12], 0.014, '#1d2022');
  u.bo('negro', -0.07, -0.09, 0, 0.14, 0.18, 0.012, '#1d2022', 0.004);
  u.bo('pinta', 0.0205, -0.16, 0.08, 0.0012, 0.32, 0.21, '#3f78b5', 0.0003);
};
export const RED = {
  mesab(k, o) {
    const x = o.x + o.w / 2,
      y = o.y + o.d / 2,
      r = o.w * 0.52;
    k.to(
      'mueble',
      x,
      y,
      o.h - 0.03,
      [
        [0.0001, 0],
        [r - 0.012, 0],
        [r, 0.012],
        [r, 0.022],
        [r - 0.01, 0.032],
        [0.0001, 0.032]
      ],
      o.col,
      30
    );
    k.pal('negro', [x, y, 0.02], [x, y, o.h - 0.03], 0.028, '#24272a');
    k.to(
      'negro',
      x,
      y,
      0,
      [
        [0.0001, 0],
        [0.21, 0],
        [0.21, 0.012],
        [0.05, 0.035],
        [0.0001, 0.035]
      ],
      '#24272a',
      24
    );
    k.ci('metal', x, y, o.h, o.h + 0.09, 0.032, 0.032, '#c7ccce');
  },
  turbina(k, o) {
    const x = o.x + o.w / 2,
      y = o.y + o.d / 2;
    k.bo('cemento', o.x, o.y, 0, o.w, o.d, 0.35, '#9da3a4', 0.02);
    k.to(
      'liso',
      x,
      y,
      0.35,
      [
        [0.62, 0],
        [0.66, 0.05],
        [0.6, 0.09],
        [0.6, 0.6],
        [0.64, 0.64],
        [0.64, 0.7],
        [0.42, 0.78],
        [0.0001, 0.8]
      ],
      o.col,
      32
    );
    for (let i = 0; i < 12; i++)
      k.ci('metal', x + C((i * PI) / 6) * 0.625, y + S((i * PI) / 6) * 0.625, 0.4, 0.44, 0.02, 0.02, '#c9ced0', 8);
    k.pal('metal', [x, y, 1.1], [x, y, 1.45], 0.05, '#c9ced0');
    k.to(
      'metal',
      x,
      y,
      1.36,
      [
        [0.05, 0],
        [0.16, 0],
        [0.16, 0.05],
        [0.05, 0.05]
      ],
      '#aab1b3',
      24
    );
    k.ca(
      'liso',
      [
        [x + 0.55, y, 0.55],
        [x + 0.9, y, 0.55],
        [x + 0.95, y, 0.2],
        [x + 0.95, y, 0]
      ],
      0.09,
      '#7b8588',
      12
    );
  },
  tanque(k, o) {
    const x = o.x + o.w / 2,
      y = o.y + o.d / 2,
      r = 0.62,
      h = o.h;
    for (let i = 0; i < 4; i++)
      k.pal(
        'metal',
        [x + C((i * PI) / 2 + 0.78) * r * 0.85, y + S((i * PI) / 2 + 0.78) * r * 0.85, 0],
        [x + C((i * PI) / 2 + 0.78) * r * 0.85, y + S((i * PI) / 2 + 0.78) * r * 0.85, 0.35],
        0.035,
        '#8b9296'
      );
    k.to(
      'liso',
      x,
      y,
      0,
      [
        [0.0001, 0.22],
        [r * 0.6, 0.24],
        [r * 0.95, 0.32],
        [r, 0.42],
        [r, h - 0.2],
        [r * 0.92, h - 0.08],
        [r * 0.5, h],
        [0.0001, h + 0.02]
      ],
      o.col,
      36
    );
    for (const z of [0.45, h - 0.22])
      k.to(
        'metal',
        x,
        y,
        z,
        [
          [r, 0],
          [r + 0.012, 0.005],
          [r + 0.012, 0.03],
          [r, 0.035]
        ],
        '#b9bfc1',
        36
      );
    k.ci('metal', x, y, h, h + 0.12, 0.07, 0.07, '#aab1b3');
    const Y = y + r;
    k.pal('metal', [x - 0.2, Y - 0.02, h * 0.55], [x - 0.2, Y + 0.05, h * 0.55], 0.085, '#c9ced0', 0.085, 20);
    k.pal('papel', [x - 0.2, Y + 0.05, h * 0.55], [x - 0.2, Y + 0.053, h * 0.55], 0.074, '#f6f6f2', 0.074, 20);
    k.ca(
      'metal',
      [
        [x + 0.3, Y - 0.1, 0.3],
        [x + 0.3, Y + 0.12, 0.3],
        [x + 0.3, Y + 0.14, 0.12],
        [x + 0.3, Y + 0.14, 0]
      ],
      0.045,
      '#8b9296',
      10
    );
  },
  mastil(k, o) {
    const x = o.x + 0.06,
      y = o.y + 0.06,
      z = o.z,
      h = o.h,
      f = o.s < 0 ? -1 : 1;
    k.to(
      'mueble',
      x,
      y,
      z,
      [
        [0.0001, 0],
        [0.17, 0],
        [0.17, 0.02],
        [0.09, 0.05],
        [0.03, 0.07],
        [0.0001, 0.07]
      ],
      '#4a3a28',
      20
    );
    k.pal('metal', [x, y, z], [x, y, z + h], 0.017, '#c9a24a');
    k.to(
      'metal',
      x,
      y,
      z + h,
      [
        [0.0001, 0],
        [0.03, 0.02],
        [0.036, 0.05],
        [0.02, 0.08],
        [0.0001, 0.1]
      ],
      '#d8b458',
      14
    );
    const M = k.b('cortina'),
      N = 9,
      P = (i, j) => {
        const u = i / N,
          v = j / 6;
        return [
          x + f * (0.02 + u * 0.34 * (1 - v * 0.45)),
          z + h - 0.08 - v * (h * 0.66) - u * 0.26 * (1 - v * 0.5),
          y + S(u * 11 + v * 1.2) * 0.035 * (0.4 + v)
        ];
      };
    for (let i = 0; i < N; i++)
      for (let j = 0; j < 6; j++) {
        const c = lin(i < 3 || i > 5 ? '#1f6f54' : '#e8bd3f');
        M.cara(P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j), c);
      }
  },
  electro(k, o) {
    k.bo('brillo', o.x, o.y, 0.02, 0.66, 0.66, 1.58, '#eef0ef', 0.02);
    k.bo('brillo', o.x + 0.005, o.y + 0.655, 0.05, 0.65, 0.03, 0.98, '#f4f5f4', 0.012);
    k.bo('brillo', o.x + 0.005, o.y + 0.655, 1.05, 0.65, 0.03, 0.54, '#f4f5f4', 0.012);
    for (const [z, h] of [
      [0.7, 0.3],
      [1.1, 0.25]
    ])
      k.pal('metal', [o.x + 0.06, o.y + 0.7, z], [o.x + 0.06, o.y + 0.7, z + h], 0.009, '#aab0b3');
    const x = o.x + 1.11,
      y = o.y + 0.62;
    k.bo('brillo', o.x + 0.8, o.y, 0.02, 0.62, 0.6, 0.84, '#e3e7e8', 0.02);
    const M = new T.TorusGeometry(0.17, 0.022, 10, 30);
    k.b('metal').suma(M, new T.Matrix4().makeTranslation(x, 0.44, y - 0.012), lin('#b9bfc1'));
    M.dispose();
    k.pal('negro', [x, y - 0.02, 0.44], [x, y + 0.004, 0.44], 0.155, '#1c2226', 0.155, 26);
    k.fy('negro', y - 0.018, o.x + 0.84, 0.74, 0.3, 0.07, '#2b3236');
  },
  pila(k, o, e) {
    if (!o.tubo) return false;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) MUEBLES.garrafa(k, { x: o.x + 0.04 + i * 0.35, y: o.y + 0.04 + j * 0.33 });
  },
  silla(k, o, e) {
    const s = e.lugar(o.x + 0.2, o.y + 0.2),
      g = s ? s.th : PI / 2,
      tipo = /^#3a4246/.test(o.col) ? 1 : e.blanda ? 2 : 0;
    repite(k, 'silla' + o.col + tipo, o.x + o.w / 2, o.y + o.d / 2, 0, -g - PI / 2, t => silla(t, -0.2, -0.2, o.col, tipo));
  },
  butaca(k, o) {
    repite(k, 'butaca' + o.col, o.X, o.Y, 0, PI / 2 - o.a, t => {
      t.pal('negro', [0, 0, 0], [0, 0, 0.3], 0.045, '#2a211c');
      t.to(
        'negro',
        0,
        0,
        0,
        [
          [0.0001, 0],
          [0.16, 0],
          [0.16, 0.01],
          [0.05, 0.03],
          [0.0001, 0.03]
        ],
        '#2a211c',
        18
      );
      t.co('pano', -0.27, -0.23, 0.3, 0.54, 0.46, 0.15, o.col, 0.05, 0.02, 7);
      t.co('pano', -0.27, 0.17, 0.34, 0.54, 0.12, 0.62, o.col, 0.05, 0.02, 7);
      t.bo('mueble', -0.285, 0.27, 0.33, 0.57, 0.025, 0.65, '#6b442b', 0.01);
      for (const s of [-1, 1]) t.bo('mueble', s * 0.285 - 0.025, -0.18, 0.58, 0.05, 0.4, 0.035, '#6b442b', 0.012);
    });
  },
  espal() {},
  pupC(k, o) {
    const w = o.w1;
    repite(k, 'pup' + w.toFixed(3) + o.k, o.X, o.Y, 0, PI / 2 - o.a, t => {
      t.bo('mueble', -w / 2, -0.17, 0, w, 0.05, 0.7, '#7b4f33', 0.006);
      t.bo('mueble', -w / 2 - 0.005, -0.19, 0.7, w + 0.01, 0.4, 0.035, '#9a6a45', 0.01);
      t.bo('papel', -0.1 + o.k * 0.03, -0.06, 0.737, 0.2, 0.15, 0.006, '#fdfbf3', 0.001, 0.1);
      t.ca(
        'metal',
        [
          [0.18, -0.1, 0.735],
          [0.18, -0.1, 0.86],
          [0.17, -0.04, 0.94]
        ],
        0.006,
        '#8b9296'
      );
      t.ci('negro', 0.17, -0.04, 0.93, 0.965, 0.013, 0.013, '#1d2022', 8);
    });
  },
  gond(k, o, e) {
    estante(k, o, 0, e);
  },
  estX(k, o, e) {
    estante(k, o, 1, e);
  },
  helad(k, o, e) {
    const c = '#e9edee',
      n = 5,
      w = o.w / n,
      F = o.y + o.d;
    k.bo('liso', o.x, o.y, 0, o.w, 0.05, o.h, c, 0.006);
    for (let i = 0; i <= n; i++) k.bo('liso', o.x + i * w - (i ? (i < n ? 0.015 : 0.03) : 0), o.y, 0, 0.03, o.d - 0.03, o.h, c, 0.006);
    k.bo('liso', o.x, o.y, 0, o.w, o.d - 0.02, 0.14, '#5a666c', 0.006);
    k.bo('liso', o.x, o.y, o.h - 0.16, o.w, o.d + 0.01, 0.16, '#3f78a8', 0.012);
    for (let i = 0; i < n; i++) {
      const g = o.gn[i],
        l = llena(e.W, e.M, g),
        x = o.x + i * w;
      k.bo('llama', x + 0.035, F - 0.07, 0.2, 0.012, 0.012, 1.45, [0.55, 0.62, 0.66], 0.003);
      for (let f = 0; f < 4; f++) {
        const z = 0.15 + f * 0.39;
        if (f) k.bo('metal', x + 0.02, o.y + 0.05, z - 0.014, w - 0.04, o.d - 0.16, 0.012, '#c5cbcd', 0.002);
        for (let j = 0; j < 6; j++)
          if (j / 6 < l)
            for (const p of [0.42, 0.59])
              repite(k, 'bien' + g + '.' + ((j + f) % 3), x + 0.13 + (j * (w - 0.2)) / 6, o.y + p, z, -PI / 2, u =>
                bien(u, g, 0, 0, 0, e.COSA[g], ((j + f) % 3) / 2)
              );
      }
      k.bo('vidrio', x + 0.04, F - 0.035, 0.17, w - 0.08, 0.01, o.h - 0.36, '#d6ecf2', 0.002);
      for (const [a, b] of [
        [x + 0.02, 0.03],
        [x + w - 0.05, 0.03]
      ])
        k.bo('metal', a, F - 0.045, 0.15, b, 0.03, o.h - 0.32, '#aab1b4', 0.004);
      k.pal('metal', [x + w - 0.075, F + 0.012, 0.75], [x + w - 0.075, F + 0.012, 1.2], 0.011, '#5a6266');
    }
  },
  coche(k, o, e) {
    for (const [x, y] of [
      [0.3, 0.75],
      [o.w - 0.3, 0.75],
      [0.3, o.d - 0.75],
      [o.w - 0.3, o.d - 0.75]
    ]) {
      k.ci('metal', o.x + x, o.y + y, 0, 0.62, 0.035, 0.03, '#8b9296', 12);
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1]
      ])
        k.pal('liso', [o.x + x, o.y + y, 0.38], [o.x + x + a * 0.17, o.y + y + b * 0.17, 0.01], 0.017, '#e0b030');
      k.bo('negro', o.x + x - 0.06, o.y + y - 0.06, 0.61, 0.12, 0.12, 0.03, '#24292b', 0.008);
    }
    e.auto(o);
  },
  dorso() {},
  resp(k, o) {
    MUEBLES.resp(k, o);
  },
  cama(k, o) {
    MUEBLES.cama(k, o);
  },
  sagrario(k, o) {
    // donde se guarda la Eucaristía: detrás del altar, con la lámpara siempre encendida
    const X = o.x + o.w / 2,
      Y = o.y + 0.19,
      z = o.z,
      oro = '#d3a13a',
      cl = '#f0cd78',
      os = '#8f6a22';
    k.bo('piedra', X - 0.3, o.y + 0.03, z, 0.6, 0.32, 0.06, '#d9d0bd', 0.008);
    k.bo('piedra', X - 0.25, o.y + 0.05, z + 0.06, 0.5, 0.28, 0.8, '#e9e3d5', 0.012);
    k.bo('piedra', X - 0.33, o.y + 0.01, z + 0.86, 0.66, 0.36, 0.05, '#e2dac8', 0.012);
    k.co('pano', X - 0.27, o.y + 0.0, z + 0.905, 0.54, 0.385, 0.012, '#faf7ef', 0.006, 0.002, 4);
    const b = z + 0.92,
      f = Y + 0.145;
    k.bo('metal', X - 0.25, Y - 0.15, b, 0.5, 0.3, 0.035, oro, 0.006);
    k.bo('metal', X - 0.215, Y - 0.13, b + 0.035, 0.43, 0.262, 0.4, oro, 0.008);
    k.bo('metal', X - 0.25, Y - 0.15, b + 0.435, 0.5, 0.3, 0.03, cl, 0.006);
    for (const s of [-1, 1]) {
      k.ci('metal', X + s * 0.212, f - 0.012, b + 0.035, b + 0.435, 0.016, 0.016, cl, 12);
      for (const h of [0.05, 0.42]) k.ci('metal', X + s * 0.212, f - 0.012, b + h - 0.012, b + h + 0.012, 0.024, 0.024, cl, 12);
      k.bo('metal', X + s * 0.083 - 0.078, f - 0.016, b + 0.06, 0.156, 0.014, 0.35, cl, 0.004);
      k.bo('metal', X + s * 0.083 - 0.062, f - 0.004, b + 0.078, 0.124, 0.006, 0.314, oro, 0.003);
    }
    k.bo('metal', X - 0.002, f - 0.001, b + 0.06, 0.004, 0.004, 0.35, os, 0.001);
    k.bo('metal', X - 0.009, f + 0.001, b + 0.13, 0.018, 0.01, 0.22, cl, 0.002);
    k.bo('metal', X - 0.06, f + 0.001, b + 0.265, 0.12, 0.01, 0.018, cl, 0.002); // las dos puertas y la cruz
    k.to(
      'metal',
      X,
      Y,
      b + 0.465,
      [
        [0.0001, 0],
        [0.2, 0],
        [0.195, 0.02],
        [0.17, 0.06],
        [0.12, 0.105],
        [0.06, 0.135],
        [0.022, 0.15],
        [0.022, 0.165],
        [0.032, 0.175],
        [0.0001, 0.19]
      ],
      oro,
      28
    );
    k.bo('metal', X - 0.008, Y - 0.006, b + 0.645, 0.016, 0.012, 0.15, cl, 0.002);
    k.bo('metal', X - 0.042, Y - 0.006, b + 0.72, 0.084, 0.012, 0.016, cl, 0.002);
    for (const s of [-1, 1]) {
      k.to(
        'metal',
        X + s * 0.285,
        Y + 0.02,
        z + 0.915,
        [
          [0.0001, 0],
          [0.03, 0],
          [0.03, 0.008],
          [0.009, 0.022],
          [0.009, 0.07],
          [0.02, 0.082],
          [0.0001, 0.083]
        ],
        cl,
        12
      );
      k.ci('liso', X + s * 0.285, Y + 0.02, z + 0.995, z + 1.13, 0.01, 0.01, '#f7f1de', 10);
      e_llama(k, X + s * 0.285, Y + 0.02, z + 1.13);
    }
    const lx = X + 0.6,
      ly = o.y + 0.16,
      lz = z + 1.2;
    k.bo('metal', lx - 0.02, o.y - 0.03, lz - 0.06, 0.04, 0.02, 0.12, oro, 0.004);
    k.bo('metal', lx - 0.008, o.y - 0.03, lz - 0.02, 0.016, 0.19, 0.016, oro, 0.003);
    k.to(
      'metal',
      lx,
      ly,
      lz - 0.02,
      [
        [0.0001, 0],
        [0.02, 0.005],
        [0.048, 0.03],
        [0.052, 0.045],
        [0.0001, 0.046]
      ],
      oro,
      20
    );
    k.to(
      'llama',
      lx,
      ly,
      lz + 0.026,
      [
        [0.0001, 0],
        [0.04, 0.004],
        [0.05, 0.05],
        [0.046, 0.11],
        [0.0001, 0.112]
      ],
      [0.42, 0.004, 0.002],
      20
    );
    k.to(
      'metal',
      lx,
      ly,
      lz + 0.136,
      [
        [0.05, 0],
        [0.05, 0.01],
        [0.044, 0.01]
      ],
      cl,
      20
    );
  },
  altar(k, o) {
    k.bo('mueble', o.x, o.y, o.z, o.w, o.d, o.h - 0.05, '#8f6b45', 0.01);
    k.bo('piedra', o.x - 0.05, o.y - 0.04, o.z + o.h - 0.06, o.w + 0.1, o.d + 0.08, 0.05, '#e6dfcf', 0.01);
    k.co('pano', o.x + 0.3, o.y + o.d + 0.0, o.z + 0.22, o.w - 0.6, 0.05, o.h - 0.25, '#f7f4ec', 0.01, 0.002, 4);
    k.co('pano', o.x + 0.28, o.y - 0.03, o.z + o.h - 0.022, o.w - 0.56, o.d + 0.085, 0.022, '#f7f4ec', 0.008, 0.002, 4);
    for (const x of [0.2, o.w - 0.2]) {
      k.to(
        'metal',
        o.x + x,
        o.y + 0.3,
        o.z + o.h - 0.01,
        [
          [0.0001, 0],
          [0.05, 0],
          [0.05, 0.01],
          [0.015, 0.03],
          [0.015, 0.08],
          [0.032, 0.1],
          [0.0001, 0.1]
        ],
        '#c9a24a',
        14
      );
      k.ci('liso', o.x + x, o.y + 0.3, o.z + o.h + 0.085, o.z + o.h + 0.3, 0.016, 0.016, '#f7f1de', 12);
      e_llama(k, o.x + x, o.y + 0.3, o.z + o.h + 0.3);
    }
  },
  banca(k, o) {
    const c = o.col;
    for (const s of [0, 1]) {
      const x = o.x + s * (o.w - 0.045);
      k.bo('mueble', x, o.y - 0.02, 0, 0.045, o.d + 0.05, 0.09, tono(c, 0.85), 0.01);
      k.bo('mueble', x, o.y + 0.02, 0.08, 0.045, o.d - 0.04, 0.34, tono(c, 0.92), 0.008);
      k.bo('mueble', x, o.y + o.d - 0.1, 0.4, 0.045, 0.075, 0.46, tono(c, 0.92), 0.012);
    }
    k.bo('mueble', o.x + 0.01, o.y - 0.01, o.h - 0.035, o.w - 0.02, o.d - 0.02, 0.035, c, 0.012);
    k.bo('mueble', o.x + 0.02, o.y + o.d - 0.075, 0.5, o.w - 0.04, 0.026, 0.3, c, 0.008);
    k.bo('mueble', o.x, o.y + o.d - 0.1, 0.84, o.w, 0.075, 0.03, tono(c, 1.08), 0.012);
  },
  reclina(k, o) {
    // el reclinatorio: tabla con patas y arriba un acolchado para las rodillas
    const m = '#7b5836';
    for (const u of [0.1, o.w / 2 - 0.025, o.w - 0.15])
      k.bo('mueble', o.x + u, o.y + 0.03, 0, 0.05, o.d - 0.06, 0.075, tono(m, 0.85), 0.006);
    k.bo('mueble', o.x - 0.01, o.y - 0.005, 0.065, o.w + 0.02, o.d + 0.01, 0.025, m, 0.006);
    k.co('pano', o.x, o.y, 0.088, o.w, o.d, 0.07, o.col, 0.03, 0.012, 8);
  },
  frente(k, o) {
    const c = o.col;
    k.bo('mueble', o.x, o.y + 0.015, 0.06, o.w, 0.035, o.h - 0.08, c, 0.006);
    for (const u of [0, 1 / 3, 2 / 3, 1]) k.bo('mueble', o.x + u * (o.w - 0.06), o.y, 0, 0.06, 0.07, o.h - 0.02, tono(c, 0.88), 0.008);
    k.bo('mueble', o.x, o.y, 0.04, o.w, 0.07, 0.07, tono(c, 0.88), 0.006);
    k.bo('mueble', o.x - 0.02, o.y - 0.06, o.h - 0.02, o.w + 0.04, 0.19, 0.035, tono(c, 1.08), 0.012);
  },
  recli(k, o) {
    // reclinatorio suelto, para una persona
    const c = o.col,
      r = '#7a2f35';
    for (const s of [0, 1]) {
      const x = o.x + s * (o.w - 0.05);
      k.bo('mueble', x, o.y, 0, 0.05, 0.07, o.h - 0.02, tono(c, 0.9), 0.01);
      k.bo('mueble', x, o.y + 0.02, 0.02, 0.05, o.d - 0.04, 0.06, tono(c, 0.9), 0.01);
    }
    k.bo('mueble', o.x + 0.04, o.y + 0.02, 0.25, o.w - 0.08, 0.025, o.h - 0.32, c, 0.006);
    k.bo('mueble', o.x - 0.02, o.y - 0.06, o.h - 0.03, o.w + 0.04, 0.23, 0.03, tono(c, 1.06), 0.012);
    k.co('pano', o.x, o.y - 0.04, o.h - 0.005, o.w, 0.19, 0.04, r, 0.018, 0.008, 6);
    k.bo('mueble', o.x + 0.02, o.y + 0.37, 0.065, o.w - 0.04, 0.23, 0.025, c, 0.006);
    k.co('pano', o.x + 0.03, o.y + 0.375, 0.088, o.w - 0.06, 0.22, 0.07, r, 0.03, 0.012, 8);
  },
  custodia(k, o) {
    // el Santísimo expuesto: la custodia con la hostia a la vista, y las velas
    const X = o.x + o.w / 2,
      Y = o.y + o.d / 2,
      z = o.z,
      oro = '#d3a13a',
      cl = '#f2d080',
      cz = z + 0.46;
    k.co('pano', X - 0.24, Y - 0.19, z, 0.48, 0.38, 0.008, '#fbf9f2', 0.003, 0.001, 4);
    k.to(
      'metal',
      X,
      Y,
      z + 0.007,
      [
        [0.0001, 0],
        [0.112, 0],
        [0.114, 0.012],
        [0.1, 0.022],
        [0.062, 0.036],
        [0.03, 0.064],
        [0.018, 0.105],
        [0.017, 0.135],
        [0.034, 0.152],
        [0.041, 0.172],
        [0.034, 0.192],
        [0.017, 0.209],
        [0.015, 0.26],
        [0.024, 0.285],
        [0.024, 0.33],
        [0.0001, 0.345]
      ],
      oro,
      32
    );
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * 2 * PI,
        L = i % 2 ? 0.165 : 0.215,
        c = C(a),
        s = S(a);
      k.pal('metal', [X + c * 0.085, Y, cz + s * 0.085], [X + c * L, Y, cz + s * L], 0.0085, i % 2 ? oro : cl, 0.0022, 6);
    }
    const aro = (r, g, c) =>
      k.ca(
        'metal',
        Array.from({ length: 25 }, (_, i) => [X + C((i / 24) * 2 * PI) * r, Y, cz + S((i / 24) * 2 * PI) * r]),
        g,
        c,
        8,
        2
      );
    aro(0.092, 0.013, cl);
    aro(0.074, 0.007, oro);
    for (const s of [-1, 1])
      for (let i = 0; i < 30; i++) {
        const a = (i / 30) * 2 * PI * s,
          b = ((i + 1) / 30) * 2 * PI * s,
          r = 0.07,
          w = [0.3, 0.285, 0.25];
        k.po(
          'llama',
          [
            [X, Y - s * 0.004, cz],
            [X + C(a) * r, Y - s * 0.004, cz + S(a) * r],
            [X + C(b) * r, Y - s * 0.004, cz + S(b) * r]
          ],
          w
        );
      }
    k.bo('metal', X - 0.008, Y - 0.006, cz + 0.205, 0.016, 0.012, 0.11, cl, 0.002);
    k.bo('metal', X - 0.034, Y - 0.006, cz + 0.262, 0.068, 0.012, 0.016, cl, 0.002);
    for (const s of [-1, 1])
      [0.36, 0.56].forEach((d, i) => {
        const x = X + s * d,
          h = i ? 0.26 : 0.2;
        k.to(
          'metal',
          x,
          Y,
          z,
          [
            [0.0001, 0],
            [0.048, 0],
            [0.048, 0.01],
            [0.014, 0.028],
            [0.013, 0.085],
            [0.03, 0.1],
            [0.0001, 0.105]
          ],
          oro,
          16
        );
        k.ci('liso', x, Y, z + 0.1, z + 0.1 + h, 0.015, 0.015, '#f7f1de', 12);
        e_llama(k, x, Y, z + 0.1 + h);
      });
  }
};
const e_llama = (k, x, y, z) =>
  k.to(
    'llama',
    x,
    y,
    z,
    [
      [0.0001, 0],
      [0.009, 0.008],
      [0.011, 0.02],
      [0.006, 0.042],
      [0.0001, 0.058]
    ],
    [1, 0.62, 0.22],
    10
  );

/* respaldo(k, dibujo, W, e): corre el dibujo del plano y convierte cada caja y cada frente en volumen */
export function respaldo(k, W, osc) {
  const ctx = new Proxy(
      { globalAlpha: 1 },
      {
        get: (o, p) => (p in o ? o[p] : () => ctx),
        set: (o, p, v) => {
          o[p] = v;
          return true;
        }
      }
    ),
    P = (x, y, z = 0) => Object.assign([0, 0], { q: [x, y, z] });
  let nom = '',
    pared = null;
  const que = (c, bl, z) => {
    if (ctx.globalAlpha < 0.5) return 'vidrio';
    if (bl) return /pila|coche/.test(nom) ? 'liso' : 'pano';
    const [r, g, b] = lin(c),
      m = Math.max(r, g, b),
      n = Math.min(r, g, b);
    return r === m && b === n && (m - n) / (m + 0.001) > 0.45 && m < 0.55 && g > r * 0.28 ? 'mueble' : 'liso';
  };
  const cs = c => (typeof c === 'string' && !/NaN/.test(c) ? c : '#b0aca4'),
    K = () => pared || k;
  const u = {
    ctx,
    P,
    osc,
    lz: c => c,
    gr: (c, a, b, x) => x,
    s: () => 1,
    T: () => 0,
    W: () => W,
    anda: () => false,
    caja: (c, x, y, z, w, d, h, co, bl) => {
      if (w > 0 && d > 0 && h > 0)
        bl
          ? k.co(que(cs(co), 1), x, y, z, w, d, h, cs(co), Math.min(0.05, h * 0.4), 0.006, 5)
          : k.bo(que(cs(co), 0), x, y, z, w, d, h, cs(co), Math.min(0.012, h * 0.3, w * 0.3, d * 0.3));
    },
    frenteX: (c, X, y, z, d, h, co) => {
      (X < 0.1 ? u.kx || k : k).fx(ctx.globalAlpha < 0.5 ? 'vidrio' : 'pinta', X, y, z, d, h, cs(co));
    },
    frenteY: (c, Y, x, z, w, h, co) => {
      (Y < 0.1 ? u.ky || k : k).fy(ctx.globalAlpha < 0.5 ? 'vidrio' : 'pinta', Y, x, z, w, h, cs(co));
    },
    cara: (c, co, p) => {
      if (!p.every(v => v.q)) return;
      const q = p.map(v => v.q),
        e = q.every(v => v[0] < 0.1) ? u.kx || k : q.every(v => v[1] < 0.1) ? u.ky || k : k,
        alto = q.every(v => Math.abs(v[2] - q[0][2]) < 0.001) ? 0.003 : 0;
      e.po(
        alto && q[0][2] < 0.02 ? 'pelo' : ctx.globalAlpha < 0.5 ? 'vidrio' : que(cs(co), 0) === 'mueble' ? 'mueble' : 'pinta',
        alto ? q.map(v => [v[0], v[1], v[2] + (u.piso = (u.piso || 0) + 0.0004)]).reverse() : q,
        cs(co)
      );
    }
  };
  return {
    u,
    dibuja: (mu, o) => {
      nom = o.n;
      ctx.globalAlpha = 1;
      if (mu[o.n]) mu[o.n](ctx, o);
    }
  };
}
