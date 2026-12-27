/* Economía Espejo · edificios del pueblo en 3D.
   edificio(id, b, o) arma un lugar de PLACES y devuelve sus piezas, una por material: { piezas: [{ geo, mat }], alto, puerta: [x, z] }.
   mat es el nombre de un material de materiales.js. Todo en metros, con el origen en el centro de la planta y el frente hacia +z
   (la iglesia mira a la plaza: su frente y su puerta dan a +x). Con o.vacia, la casa queda con todo cerrado y sin luces.
   Cada edificio se escribe una sola vez: con detalle 0, el mismo dibujo se queda solo con los volúmenes. */
import * as T from 'three';
import { azar, cartelUV } from './materiales.js';
export const METROS = 6;
const { PI, sin, cos, abs, min, max, floor, round, hypot, sqrt } = Math;

// ───── color ─────
const LIN = new Map(),
  C = new T.Color();
const lin = c => {
  if (c === undefined) return [1, 1, 1];
  if (Array.isArray(c)) return c;
  let v = LIN.get(c);
  if (!v) {
    C.set(c);
    LIN.set(c, (v = [C.r, C.g, C.b]));
  }
  return v;
};
const tono = (c, f) => lin(c).map(v => v * f);
const natural = (c, s = 0.55, l = 1) => {
  const k = 'n' + c + s + l;
  if (!LIN.has(k)) {
    C.set(c);
    const q = {};
    C.getHSL(q, T.SRGBColorSpace);
    C.setHSL(q.h, q.s * s, min(0.93, q.l * l), T.SRGBColorSpace);
    LIN.set(k, [C.r, C.g, C.b]);
  }
  return LIN.get(k);
}; // los colores del mapa 2D, menos saturados
const BLANCO = '#e6e2d8',
  HUESO = '#d9d2c2',
  GRIS = '#8d9092',
  OSCURO = '#33383b',
  HIERRO = '#2b2f31',
  PIEDRA = '#d8cdb8',
  TEJA = ['#a65b3f', '#94503a', '#b0694a', '#87493a', '#9d5f47'],
  BRONCE = '#8a6a3c';

// ───── contornos de abertura: de abajo a la izquierda, por arriba, hasta abajo a la derecha ─────
const contorno = (w, h, arco, n = 6) => {
  const a = w / 2,
    L = [[-a, 0]];
  if (!arco) {
    L.push([-a, h], [a, h]);
  } else if (arco === 'medio') {
    for (let i = 0; i <= n; i++) L.push([-a * cos((PI * i) / n), h - a + a * sin((PI * i) / n)]);
  } else if (arco === 'ojiva') {
    const e = h - w * 0.866,
      m = n / 2;
    for (let i = 0; i <= m; i++) L.push([a - w * cos(((PI / 3) * i) / m), e + w * sin(((PI / 3) * i) / m)]);
    for (let i = m - 1; i >= 0; i--) L.push([-a + w * cos(((PI / 3) * i) / m), e + w * sin(((PI / 3) * i) / m)]);
  } else {
    const r = w * 0.16;
    for (let i = 0; i <= n; i++) {
      const q = -1 + (2 * i) / n;
      L.push([a * q, h - r * q * q]);
    }
  }
  L.push([a, 0]);
  return L;
};

// ───── taller: junta caras por material ─────
class Taller {
  constructor(d, sem) {
    this.d = d;
    this.R = azar(sem);
    this.B = {};
    this.M = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
    this.alto = 0;
    this.puerta = null;
    this.du = floor(this.R() * 30) * 0.2;
    this.oscuras = false;
  }
  entre(a, b) {
    return a + (b - a) * this.R();
  }
  uno(l) {
    return l[floor(this.R() * l.length)];
  }
  en(x, y, z, ry, fn, rx = 0, rz = 0) {
    // dibuja fn en un marco corrido y girado
    const K = this.M,
      cy = cos(ry),
      sy = sin(ry),
      cx = cos(rx),
      sx = sin(rx),
      cz = cos(rz),
      sz = sin(rz),
      r = [
        cy * cz + sy * sx * sz,
        -cy * sz + sy * sx * cz,
        sy * cx,
        x,
        cx * sz,
        cx * cz,
        -sx,
        y,
        -sy * cz + cy * sx * sz,
        sy * sz + cy * sx * cz,
        cy * cx,
        z
      ],
      q = [];
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 4; j++)
        q.push(K[i * 4] * r[j] + K[i * 4 + 1] * r[4 + j] + K[i * 4 + 2] * r[8 + j] + (j === 3 ? K[i * 4 + 3] : 0));
    this.M = q;
    fn();
    this.M = K;
  }
  lado(k, w, d, fn, y = 0, x = 0, z = 0) {
    const [a, b, g] = { s: [0, d / 2, 0], e: [w / 2, 0, PI / 2], n: [0, -d / 2, PI], o: [-w / 2, 0, -PI / 2] }[k];
    this.en(x + a, y, z + b, g, fn);
  } // marco apoyado en una pared: x a la derecha mirándola de afuera, z hacia afuera
  bolsa(m) {
    return this.B[m] || (this.B[m] = { p: [], n: [], u: [], c: [], i: [], l: [], h: [] });
  }
  vert(b, p, n, u, v, c, f = 1) {
    const M = this.M,
      y = M[4] * p[0] + M[5] * p[1] + M[6] * p[2] + M[7];
    b.p.push(M[0] * p[0] + M[1] * p[1] + M[2] * p[2] + M[3], y, M[8] * p[0] + M[9] * p[1] + M[10] * p[2] + M[11]);
    if (y > this.alto) this.alto = y;
    b.n.push(M[0] * n[0] + M[1] * n[1] + M[2] * n[2], M[4] * n[0] + M[5] * n[1] + M[6] * n[2], M[8] * n[0] + M[9] * n[1] + M[10] * n[2]);
    b.u.push(u, v);
    b.c.push(c[0] * f, c[1] * f, c[2] * f);
    return b.p.length / 3 - 1;
  }
  poli(m, P, o = {}) {
    // cara plana y convexa, en sentido antihorario vista de afuera. El uv sale solo: u a lo largo, v hacia arriba, en metros
    const b = this.bolsa(m),
      c = lin(o.col);
    let n = o.n;
    if (!n) {
      let x = 0,
        y = 0,
        z = 0;
      for (let i = 0; i < P.length; i++) {
        const p = P[i],
          q = P[(i + 1) % P.length];
        x += (p[1] - q[1]) * (p[2] + q[2]);
        y += (p[2] - q[2]) * (p[0] + q[0]);
        z += (p[0] - q[0]) * (p[1] + q[1]);
      }
      const l = hypot(x, y, z);
      if (l < 1e-7) return;
      n = [x / l, y / l, z / l];
    }
    let ux = n[2],
      uz = -n[0];
    const l = hypot(ux, uz);
    let U;
    if (l < 0.02) U = p => [p[0], -p[2] * (n[1] > 0 ? 1 : -1)];
    else {
      ux /= l;
      uz /= l;
      const vx = n[1] * uz,
        vy = n[2] * ux - n[0] * uz,
        vz = -n[1] * ux;
      U = p => [p[0] * ux + p[2] * uz, p[0] * vx + p[1] * vy + p[2] * vz];
    }
    const k0 = b.p.length / 3;
    P.forEach((p, i) => {
      let [u, v] = o.uv ? o.uv[i] : U(p);
      if (!o.uv) {
        if (o.giro) [u, v] = [v, u];
        u += this.du;
      }
      this.vert(b, p, n, u, v, c, o.f === undefined ? 1 : o.f.length ? o.f[i] : o.f);
      if (m === 'vidrio') {
        b.l.push(o.luz);
        b.h.push(...o.hoja);
      }
    });
    for (let i = 1; i + 1 < P.length; i++) b.i.push(k0, k0 + i, k0 + i + 1);
  }
  caja(m, x, y, z, sx, sy, sz, o = {}) {
    // apoyada en y, centrada en x, z. sin: caras que no se ven (s n e o t); piso: 1 dibuja la de abajo
    if (!this.d && !o.fijo) {
      const l = [sx, sy, sz].sort((a, b) => b - a);
      if (l[0] * l[1] < 1.3 || l[1] < 0.28) return;
    }
    const a = sx / 2,
      c = sz / 2,
      Y = y + sy,
      no = o.sin || '',
      mad = m === 'madera' || o.veta,
      lx = mad && sx >= sy && sx >= sz,
      lz = mad && !lx && sz >= sy,
      q = { col: o.col, f: o.f },
      g = v => ({ ...q, giro: o.giro ? !v : v });
    if (!no.includes('s'))
      this.poli(
        m,
        [
          [x - a, y, z + c],
          [x + a, y, z + c],
          [x + a, Y, z + c],
          [x - a, Y, z + c]
        ],
        g(lx)
      );
    if (!no.includes('n'))
      this.poli(
        m,
        [
          [x + a, y, z - c],
          [x - a, y, z - c],
          [x - a, Y, z - c],
          [x + a, Y, z - c]
        ],
        g(lx)
      );
    if (!no.includes('e'))
      this.poli(
        m,
        [
          [x + a, y, z + c],
          [x + a, y, z - c],
          [x + a, Y, z - c],
          [x + a, Y, z + c]
        ],
        g(lz)
      );
    if (!no.includes('o'))
      this.poli(
        m,
        [
          [x - a, y, z - c],
          [x - a, y, z + c],
          [x - a, Y, z + c],
          [x - a, Y, z - c]
        ],
        g(lz)
      );
    if (!no.includes('t'))
      this.poli(
        m,
        [
          [x - a, Y, z + c],
          [x + a, Y, z + c],
          [x + a, Y, z - c],
          [x - a, Y, z - c]
        ],
        g(lx)
      );
    if (o.piso && this.d)
      this.poli(
        m,
        [
          [x - a, y, z - c],
          [x + a, y, z - c],
          [x + a, y, z + c],
          [x - a, y, z + c]
        ],
        { ...g(lx), f: 0.6 }
      );
  }
  torno(m, x, y, z, P, n = 12, o = {}) {
    // perfil [radio, altura] girado alrededor de un eje vertical; de abajo hacia arriba
    if (!this.d) {
      const r = max(...P.map(p => p[0])),
        h = abs(P[P.length - 1][1] - P[0][1]);
      if (r * h < 0.5 && !o.fijo) return;
      n = max(6, round(n * 0.45));
      if (P.length > 4) {
        const e = o.fijo && (o.suave || o.perfil) ? max(1, floor((P.length - 1) / 5)) : 3;
        P = P.filter((_, i) => i % e === 0 || i === P.length - 1);
      }
    }
    const b = this.bolsa(m),
      c = lin(o.col),
      a0 = o.a0 || 0,
      a1 = o.a1 === undefined ? 2 * PI : o.a1;
    let v = 0;
    for (let j = 0; j + 1 < P.length; j++) {
      const [r0, y0] = P[j],
        [r1, y1] = P[j + 1],
        L = hypot(r1 - r0, y1 - y0);
      if (L < 1e-6) continue;
      const nr = (y1 - y0) / L,
        ny = (r0 - r1) / L,
        k0 = b.p.length / 3;
      const nor = q => {
          if (!o.suave) return [nr, ny];
          const A = P[max(0, q - 1)],
            B = P[min(P.length - 1, q + 1)],
            l = hypot(B[0] - A[0], B[1] - A[1]) || 1;
          return [(B[1] - A[1]) / l, (A[0] - B[0]) / l];
        },
        N0 = nor(j),
        N1 = nor(j + 1);
      for (let i = 0; i <= n; i++) {
        const a = a0 + ((a1 - a0) * i) / n,
          s = sin(a),
          k = cos(a),
          u = o.giro ? 0 : (a - a0) * max(r0, r1, 0.05);
        for (const [r, yy, N, vv, f] of [
          [r0, y0, N0, v, o.f ? o.f[j] : 1],
          [r1, y1, N1, v + L, o.f ? o.f[j + 1] : 1]
        ]) {
          const U = o.giro ? [vv, (a - a0) * max(r0, r1)] : [u, vv];
          this.vert(b, [x + s * r, y + yy, z + k * r], [s * N[0], N[1], k * N[0]], U[0], U[1], c, f);
        }
      }
      for (let i = 0; i < n; i++) {
        const q = k0 + i * 2;
        if (r0 > 1e-4) b.i.push(q, q + 2, q + 3);
        if (r1 > 1e-4) b.i.push(q, q + 3, q + 1);
      }
      v += L;
    }
  }
  cil(m, x, y, z, r, h, n = 10, o = {}) {
    const r1 = o.r1 === undefined ? r : o.r1;
    this.torno(
      m,
      x,
      y,
      z,
      o.tapa === 0
        ? [
            [r, 0],
            [r1, h]
          ]
        : [
            [r, 0],
            [r1, h],
            [0, h]
          ],
      n,
      o
    );
  }
  tubo(m, P, r, n = 6, o = {}) {
    // caño que pasa por varios puntos
    if (!this.d) {
      if (r < 0.12) return;
      n = 5;
    }
    const b = this.bolsa(m),
      c = lin(o.col);
    for (let j = 0; j + 1 < P.length; j++) {
      const A = P[j],
        B = P[j + 1],
        d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]],
        L = hypot(...d);
      if (L < 1e-5) continue;
      d[0] /= L;
      d[1] /= L;
      d[2] /= L;
      const h = abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      let e = [d[1] * h[2] - d[2] * h[1], d[2] * h[0] - d[0] * h[2], d[0] * h[1] - d[1] * h[0]];
      const le = hypot(...e);
      e = e.map(v => v / le);
      const f = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]],
        k0 = b.p.length / 3,
        x = j ? r * 0.4 : 0;
      for (let i = 0; i <= n; i++) {
        const a = (2 * PI * i) / n,
          s = sin(a),
          k = cos(a),
          N = [e[0] * k + f[0] * s, e[1] * k + f[1] * s, e[2] * k + f[2] * s];
        this.vert(b, [A[0] + N[0] * r - d[0] * x, A[1] + N[1] * r - d[1] * x, A[2] + N[2] * r - d[2] * x], N, a * r, 0, c);
        this.vert(b, [B[0] + N[0] * r, B[1] + N[1] * r, B[2] + N[2] * r], N, a * r, L, c);
      }
      for (let i = 0; i < n; i++) {
        const q = k0 + i * 2;
        b.i.push(q, q + 2, q + 3, q, q + 3, q + 1);
      }
    }
  }
  viga(m, A, B, w, h, o = {}) {
    // barra de sección rectangular entre dos puntos
    const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]],
      L = hypot(...d);
    if (!this.d && !o.fijo && L * max(w, h) < 1.2) return;
    const ry = Math.atan2(d[0], d[2]),
      rx = -Math.asin(d[1] / L),
      q = o.col,
      a = w / 2,
      c = h / 2,
      g = { col: q, giro: 1 };
    this.en(
      A[0],
      A[1],
      A[2],
      ry,
      () => {
        this.poli(
          m,
          [
            [a, -c, 0],
            [a, -c, L],
            [a, c, L],
            [a, c, 0]
          ].reverse(),
          g
        );
        this.poli(
          m,
          [
            [-a, -c, 0],
            [-a, -c, L],
            [-a, c, L],
            [-a, c, 0]
          ],
          g
        );
        this.poli(
          m,
          [
            [-a, c, 0],
            [-a, c, L],
            [a, c, L],
            [a, c, 0]
          ],
          { col: q }
        );
        this.poli(
          m,
          [
            [a, -c, 0],
            [a, -c, L],
            [-a, -c, L],
            [-a, -c, 0]
          ],
          { col: q }
        );
        if (o.puntas) {
          this.poli(
            m,
            [
              [-a, -c, L],
              [a, -c, L],
              [a, c, L],
              [-a, c, L]
            ],
            g
          );
          this.poli(
            m,
            [
              [a, -c, 0],
              [-a, -c, 0],
              [-a, c, 0],
              [a, c, 0]
            ],
            g
          );
        }
      },
      rx
    );
  }
  cornisa(w, d, y, P, o = {}) {
    // moldura que da la vuelta al edificio. Perfil [sale, sube], de abajo hacia arriba
    const x = o.x || 0,
      z = o.z || 0,
      m = o.mat || 'liso',
      c = { col: o.col || BLANCO };
    if (!this.d) {
      const s = max(...P.map(p => p[0])),
        a = P[0][1],
        b = P[P.length - 1][1];
      P = [
        [s, a],
        [s, b],
        [0, b]
      ];
    }
    for (let j = 0; j + 1 < P.length; j++) {
      const [a, p] = P[j],
        [b, q] = P[j + 1],
        A = w / 2 + a,
        B = w / 2 + b,
        E = d / 2 + a,
        F = d / 2 + b,
        Y = y + p,
        Z = y + q,
        k = { ...c, f: b > a && q - p < 0.02 ? 0.6 : 1 };
      if (o.lados === undefined || o.lados.includes('s'))
        this.poli(
          m,
          [
            [x - A, Y, z + E],
            [x + A, Y, z + E],
            [x + B, Z, z + F],
            [x - B, Z, z + F]
          ],
          k
        );
      if (o.lados === undefined || o.lados.includes('e'))
        this.poli(
          m,
          [
            [x + A, Y, z + E],
            [x + A, Y, z - E],
            [x + B, Z, z - F],
            [x + B, Z, z + F]
          ],
          k
        );
      if (o.lados === undefined || o.lados.includes('n'))
        this.poli(
          m,
          [
            [x + A, Y, z - E],
            [x - A, Y, z - E],
            [x - B, Z, z - F],
            [x + B, Z, z - F]
          ],
          k
        );
      if (o.lados === undefined || o.lados.includes('o'))
        this.poli(
          m,
          [
            [x - A, Y, z - E],
            [x - A, Y, z + E],
            [x - B, Z, z + F],
            [x - B, Z, z - F]
          ],
          k
        );
    }
  }
  banda(m, A, B, z0, z1, o = {}) {
    // aro entre dos contornos con los mismos puntos: A el de afuera, B el de adentro
    const c = { col: o.col };
    for (let i = 0; i + 1 < A.length; i++) {
      const a = A[i],
        b = A[i + 1],
        p = B[i],
        q = B[i + 1];
      this.poli(
        m,
        [
          [p[0], p[1], z1],
          [q[0], q[1], z1],
          [b[0], b[1], z1],
          [a[0], a[1], z1]
        ],
        c
      );
      if (z0 < z1) {
        if (o.dentro !== 0)
          this.poli(
            m,
            [
              [p[0], p[1], z1],
              [p[0], p[1], z0],
              [q[0], q[1], z0],
              [q[0], q[1], z1]
            ],
            { ...c, f: 0.85 }
          );
        if (o.fuera)
          this.poli(
            m,
            [
              [a[0], a[1], z0],
              [a[0], a[1], z1],
              [b[0], b[1], z1],
              [b[0], b[1], z0]
            ],
            c
          );
      }
    }
  }
  muro(w, h, H, o = {}) {
    // pared en el marco de su cara, con aberturas de verdad: H = [{ x, y, w, h, arco, prof }]
    const m = o.mat || 'revoque',
      col = o.col || BLANCO,
      y0 = o.y0 || 0,
      zo = o.zoc,
      pie = o.pie === undefined ? 0.8 : o.pie,
      tope = o.tope === undefined ? 0.8 : o.tope,
      tr = o.x || 0;
    if (!this.d) {
      const q = (a, b, M, k) =>
        this.poli(
          M,
          [
            [tr - w / 2, a, 0],
            [tr + w / 2, a, 0],
            [tr + w / 2, b, 0],
            [tr - w / 2, b, 0]
          ],
          { col: k, giro: o.giro }
        );
      if (zo && zo.h > 0.8) {
        q(y0, y0 + zo.h, zo.mat || m, zo.col || col);
        q(y0 + zo.h, y0 + h, m, col);
      } else q(y0, y0 + h, m, col);
      return;
    }
    const uni = l => l.sort((a, b) => a - b).filter((v, i, q) => !i || v - q[i - 1] > 0.004),
      X = uni([tr - w / 2, tr + w / 2, ...H.flatMap(q => [q.x - q.w / 2, q.x + q.w / 2])]).filter(
        v => v >= tr - w / 2 - 0.001 && v <= tr + w / 2 + 0.001
      ),
      Y = uni([
        y0,
        y0 + h,
        ...(pie < 1 ? [y0 + 0.3] : []),
        ...(tope < 1 && h > 1.4 ? [y0 + h - 0.4] : []),
        ...(zo ? [y0 + zo.h] : []),
        ...H.flatMap(q => [q.y, q.y + q.h])
      ]).filter(v => v >= y0 - 0.001 && v <= y0 + h + 0.001);
    const F = y => min(1, pie + (1 - pie) * min(1, (y - y0) / 0.3), h > 1.4 ? tope + (1 - tope) * min(1, (y0 + h - y) / 0.4) : 1);
    for (let j = 0; j + 1 < Y.length; j++) {
      const a = Y[j],
        b = Y[j + 1],
        my = (a + b) / 2,
        z = zo && my < y0 + zo.h,
        M = (z && zo.mat) || m,
        k = (z && zo.col) || col,
        fa = F(a),
        fb = F(b);
      for (let i = 0; i + 1 < X.length; i++) {
        const p = X[i],
          q = X[i + 1],
          mx = (p + q) / 2;
        if (H.some(u => abs(mx - u.x) < u.w / 2 && my > u.y && my < u.y + u.h)) continue;
        this.poli(
          M,
          [
            [p, a, 0],
            [q, a, 0],
            [q, b, 0],
            [p, b, 0]
          ],
          { col: k, f: [fa, fa, fb, fb], giro: o.giro }
        );
      }
    }
    for (const q of H) {
      const L = contorno(q.w, q.h, q.arco, q.n).map(p => [p[0] + q.x, p[1] + q.y]),
        pr = q.prof === undefined ? 0.17 : q.prof,
        T0 = q.y + q.h;
      if (q.arco)
        for (let i = 1; i + 2 < L.length; i++) {
          const a = L[i],
            b = L[i + 1];
          if (b[0] - a[0] > 1e-4)
            this.poli(
              m,
              [
                [a[0], a[1], 0],
                [b[0], b[1], 0],
                [b[0], T0, 0],
                [a[0], T0, 0]
              ],
              { col, giro: o.giro }
            );
        }
      L.push(L[0]);
      for (let i = 0; i + 1 < L.length; i++) {
        const a = L[i],
          b = L[i + 1];
        if (i === L.length - 2 && q.y <= y0 + 0.02) continue;
        this.poli(
          q.jamba || m,
          [
            [a[0], a[1], 0],
            [a[0], a[1], -pr],
            [b[0], b[1], -pr],
            [b[0], b[1], 0]
          ],
          { col: q.cjamba || col, f: [0.95, 0.6, 0.6, 0.95] }
        );
      }
    }
  }
  cristal(x, y, w, h, z, o = {}) {
    const L = contorno(w, h, o.arco, o.n).reverse(),
      tipo = this.oscuras && !(o.tipo > 0) ? 4 : o.tipo || 0;
    this.poli(
      o.mat || 'vidrio',
      L.map(p => [p[0] + x, p[1] + y, z]),
      {
        uv: L.map(p => [p[0] + w / 2, p[1]]),
        luz: o.luz === undefined ? this.R() : o.luz,
        hoja: [w, h, tipo + (this.d ? 0 : 10), this.R()],
        col: o.cv
      }
    );
  }
  ventana(q) {
    // marco, hojas, vidrio, alféizar y lo que lleve: guarda, postigos, reja, cantero
    const { x, y, w, h } = q,
      pr = q.prof === undefined ? 0.17 : q.prof,
      mc = q.marco || BLANCO,
      mm = q.mmat || 'liso';
    if (!this.d) return this.cristal(x, y, w, h, 0.035, { ...q, n: 4 });
    const g = q.g || 0.055,
      z = -pr + 0.07,
      mv = L => L.map(p => [p[0] + x, p[1] + y]);
    this.cristal(x, y, w, h, -pr + 0.025, q);
    if (!q.sinMarco)
      this.banda(
        mm,
        mv([...contorno(w, h, q.arco, q.n), [-w / 2, 0]]),
        mv([...contorno(w - 2 * g, h - 2 * g, q.arco, q.n).map(p => [p[0], p[1] + g]), [-w / 2 + g, g]]),
        q.arco ? z : z - 0.05,
        z,
        { col: mc }
      );
    const n = q.hojas === undefined ? (w > 0.75 ? max(2, round(w / 0.85)) : 1) : q.hojas;
    for (let i = 1; i < n; i++) {
      const u = x - w / 2 + (w * i) / n,
        a = q.gm || 0.045,
        t = q.arco
          ? y + h - (q.arco === 'ojiva' ? w * 0.866 * abs((2 * i) / n - 1) : w * 0.5 * (1 - sqrt(max(0, 1 - ((2 * i) / n - 1) ** 2)))) - g
          : y + h - g;
      this.caja(mm, u, y + g, z - 0.03, a, t - y - g, 0.05, { col: mc, sin: 'nt' });
    }
    for (const t of q.trav || []) this.caja(mm, x, y + h * t - 0.022, z - 0.032, w - 2 * g, 0.045, 0.045, { col: mc, sin: 'neo' });
    if (q.alf !== 0)
      this.caja(q.amat || 'liso', x, y - 0.06, 0.02 - pr / 2, w + 0.16, 0.06, pr + 0.14, { col: q.alf || HUESO, sin: 'n', piso: 1 });
    if (q.guarda) {
      const e = q.eg || 0.12;
      this.banda(q.gmat || 'liso', mv(contorno(w + 2 * e, h + e, q.arco, q.n)), mv(contorno(w, h, q.arco, q.n)), 0, 0.045, {
        col: q.guarda,
        fuera: 1,
        dentro: 0
      });
      if (q.clave) this.caja(q.gmat || 'liso', x, y + h - 0.05, 0.05, 0.2, e + 0.16, 0.09, { col: q.guarda, sin: 'n' });
    }
    if (q.dintel) {
      this.caja('liso', x, y + h + 0.16, 0.07, w + 0.5, 0.07, 0.2, { col: q.dintel, sin: 'n', piso: 1 });
      this.caja('liso', x, y + h + 0.08, 0.04, w + 0.34, 0.08, 0.1, { col: q.dintel, sin: 'nt' });
    }
    if (q.postigos)
      for (const s of [-1, 1]) {
        const a = w / 2 + w / 4 + 0.03;
        this.caja('madera', x + s * a, y - 0.02, 0.035, w / 2, h + 0.04, 0.045, { col: q.postigos, sin: 'n' });
        for (const v of [0.8])
          this.caja('madera', x + s * a, y + h * v, 0.068, w / 2 - 0.05, 0.08, 0.025, { col: tono(q.postigos, 0.85), sin: 'n' });
      }
    if (q.reja) {
      const k = max(3, round(w / 0.16));
      for (let i = 0; i <= k; i++)
        this.tubo(
          'metal',
          [
            [x - w / 2 + (w * i) / k, y - 0.02, 0.05],
            [x - w / 2 + (w * i) / k, y + h + 0.02, 0.05]
          ],
          0.011,
          3,
          { col: q.reja }
        );
      for (const v of [0.06, 0.5, 0.94]) this.caja('metal', x, y + h * v, 0.05, w + 0.06, 0.03, 0.012, { col: q.reja, sin: 'eon' });
    }
    if (q.cantero) {
      this.caja('madera', x, y - 0.3, 0.2, w * 0.95, 0.2, 0.24, { col: '#7a5236', piso: 1 });
      this.mata(x, y - 0.12, 0.2, w * 0.42, 0.34, this.uno(['#b4584c', '#c99a3e', '#a85a7c', '#5f7f43']), 5, 0.13);
    }
  }
  hoja(q) {
    // puerta con su marco: tablero, chapa, vidrio, portón de cochera o cortina de enrollar
    const { x, w, h } = q,
      y = q.y || 0,
      pr = q.prof === undefined ? 0.17 : q.prof,
      col = q.col || '#5d4230',
      z = -pr + 0.05,
      m = q.mat || 'madera',
      t = q.tipo || 'tablero';
    if (!this.d) {
      if (t === 'vidrio') return this.cristal(x, y, w, h, 0.035, { tipo: q.piso || 1, arco: q.arco, n: 4 });
      return this.poli(
        m === 'chapa' ? 'metal' : m,
        contorno(w, h, q.arco, 4)
          .reverse()
          .map(p => [p[0] + x, p[1] + y, 0.03]),
        { col }
      );
    }
    const mv = L => L.map(p => [p[0] + x, p[1] + y]),
      g = q.gp || 0.07;
    this.banda(q.mm || 'liso', mv(contorno(w, h, q.arco, q.n)), mv(contorno(w - 2 * g, h - g, q.arco, q.n)), -pr, z + 0.04, {
      col: q.marco || BLANCO
    });
    const W = w - 2 * g,
      H = h - g;
    if (t === 'vidrio') {
      this.cristal(x, y, W, H, z - 0.03, { tipo: q.piso === undefined ? 1 : q.piso, arco: q.arco, n: q.n, luz: q.luz });
      const n = q.hojas || 2;
      for (let i = 0; i <= n; i++)
        this.caja('metal', x - W / 2 + (W * i) / n, y, z, 0.06, q.arco ? H - W * 0.3 : H, 0.05, { col: q.marco || OSCURO, sin: 'nt' });
      for (const v of [0, 0.02, q.arco ? 0.7 : 0.97])
        this.caja('metal', x, y + H * v, z, W, v ? 0.06 : 0.12, 0.045, { col: q.marco || OSCURO, sin: 'neo' });
      for (const s of n > 1 ? [-1, 1] : [1])
        this.tubo(
          'metal',
          [
            [x + s * 0.1, y + 0.9, z + 0.08],
            [x + s * 0.1, y + 1.45, z + 0.08]
          ],
          0.016,
          5,
          { col: '#b9bcbc' }
        );
      return;
    }
    if (t === 'porton') {
      this.poli(
        m,
        [
          [x - W / 2, y, z],
          [x + W / 2, y, z],
          [x + W / 2, y + H, z],
          [x - W / 2, y + H, z]
        ],
        { col, giro: q.giro === undefined ? 1 : q.giro }
      );
      const n = q.filas || 5,
        c = q.cols || 1,
        k = tono(col, 0.94);
      for (let i = 0; i < n; i++)
        for (let j = 0; j < c; j++)
          this.tablero(m, x - W / 2 + (W * (j + 0.5)) / c, y + (H * i) / n + 0.05, W / c - 0.12, H / n - 0.1, z, k, 0.02);
      this.caja('metal', x, y + H * 0.42, z + 0.03, 0.16, 0.03, 0.03, { col: '#a9acad' });
      return;
    }
    if (t === 'enrollar') {
      this.poli(
        'chapa',
        [
          [x - W / 2, y, z],
          [x + W / 2, y, z],
          [x + W / 2, y + H, z],
          [x - W / 2, y + H, z]
        ],
        { col, giro: 1 }
      );
      this.caja('metal', x, y, z + 0.02, W, 0.1, 0.05, { col: tono(col, 0.7), sin: 'neo' });
      return;
    }
    this.poli(
      m,
      contorno(W, H, q.arco, q.n)
        .reverse()
        .map(p => [p[0] + x, p[1] + y, z]),
      { col }
    );
    const n = q.hojas || 1,
      a = q.arco ? H - W * 0.52 : H,
      F = q.filas || 3;
    for (let j = 0; j < n; j++) {
      const u = x - W / 2 + (W * (j + 0.5)) / n;
      for (let i = 0; i < F; i++)
        this.tablero(m, u, y + 0.12 + ((a - 0.16) * i) / F, W / n - 0.16, (a - 0.16) / F - 0.1, z, tono(col, 0.92), 0.025);
      this.cil('metal', u + (n > 1 && !j ? 1 : n > 1 ? -1 : 1) * (W / n / 2 - 0.09), y + 1.0, z + 0.05, 0.03, 0.035, 6, { col: '#b08d4c' });
    }
    for (let j = 1; j < n; j++) this.caja(m, x - W / 2 + (W * j) / n, y, z, 0.05, a, 0.03, { col: tono(col, 0.7), sin: 'nt' });
  }
  tablero(m, x, y, w, h, z, col, e) {
    const a = w / 2,
      k = 0.035,
      Z = z + e;
    this.poli(
      m,
      [
        [x - a + k, y + k, Z],
        [x + a - k, y + k, Z],
        [x + a - k, y + h - k, Z],
        [x - a + k, y + h - k, Z]
      ],
      { col }
    );
    for (const [p, q, r, s] of [
      [
        [-a, 0],
        [a, 0],
        [a - k, k],
        [-a + k, k]
      ],
      [
        [a, 0],
        [a, h],
        [a - k, h - k],
        [a - k, k]
      ],
      [
        [a, h],
        [-a, h],
        [-a + k, h - k],
        [a - k, h - k]
      ],
      [
        [-a, h],
        [-a, 0],
        [-a + k, k],
        [-a + k, h - k]
      ]
    ])
      this.poli(
        m,
        [
          [x + p[0], y + p[1], z],
          [x + q[0], y + q[1], z],
          [x + r[0], y + r[1], Z],
          [x + s[0], y + s[1], Z]
        ],
        { col, f: 0.8 }
      );
  }
  letras(p, x, y, z, h, col, o = {}) {
    const q = cartelUV(p);
    if (!q || (!this.d && h < 0.5)) return;
    const w = o.w || h * 4;
    this.poli(
      'cartel',
      [
        [x - w / 2, y, z],
        [x + w / 2, y, z],
        [x + w / 2, y + h, z],
        [x - w / 2, y + h, z]
      ],
      {
        col: col || '#ffffff',
        uv: [
          [q[0], q[1]],
          [q[2], q[1]],
          [q[2], q[3]],
          [q[0], q[3]]
        ]
      }
    );
  }
  dibujo(p, x, y, z, s, col) {
    const q = cartelUV(p),
      m = (q[0] + q[2]) / 2,
      k = (q[2] - q[0]) / 8,
      a = s / 2;
    if (!this.d && s < 0.9) return;
    this.poli(
      'cartel',
      [
        [x - a, y - a, z],
        [x + a, y - a, z],
        [x + a, y + a, z],
        [x - a, y + a, z]
      ],
      {
        col: col || '#ffffff',
        uv: [
          [m - k, q[1]],
          [m + k, q[1]],
          [m + k, q[3]],
          [m - k, q[3]]
        ]
      }
    );
  } // la parte cuadrada del medio de una celda
  mata(x, y, z, r, h, col, n = 9, fondo = r) {
    // arbusto o flores: hojas cruzadas, con la luz como si fuera un bulto redondo
    if (!this.d) n = 2;
    const b = this.bolsa('hoja'),
      c = lin(col);
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + this.R(),
        q = i ? 0.55 : 0,
        cx = x + cos(a) * r * q,
        cz = z + sin(a) * fondo * q,
        s = (i ? 0.62 : 1) * this.entre(0.85, 1.15),
        e = this.R() * PI,
        u = cos(e) * r * s,
        v = sin(e) * fondo * s,
        y0 = y - 0.04 + (i ? h * 0.22 * this.R() : 0),
        y1 = y0 + h * (i ? 0.8 : 1),
        k = b.p.length / 3,
        f = this.entre(1.5, 2.2);
      for (const [p, t] of [
        [-1, 0],
        [1, 0],
        [1, 1],
        [-1, 1]
      ]) {
        const X = cx + u * p,
          Z = cz + v * p,
          nx = (X - x) / (r + 0.01),
          nz = (Z - z) / (fondo + 0.01),
          l = hypot(nx, 0.9, nz);
        this.vert(b, [X, t ? y1 : y0, Z], [nx / l, 0.9 / l, nz / l], (p + 1) / 2, t, c, f * (t ? 1.05 : 0.55));
      }
      b.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
  }
  salida() {
    const F = T.Float32BufferAttribute;
    return Object.entries(this.B)
      .filter(([, b]) => b.i.length)
      .map(([mat, b]) => {
        const g = new T.BufferGeometry();
        g.setAttribute('position', new F(b.p, 3));
        g.setAttribute('normal', new F(b.n, 3));
        g.setAttribute('uv', new F(b.u, 2));
        g.setAttribute('color', new F(b.c, 3));
        if (mat === 'vidrio') {
          g.setAttribute('aLuz', new F(b.l, 1));
          g.setAttribute('aHoja', new F(b.h, 4));
        }
        g.setIndex(b.i);
        return { geo: g, mat };
      });
  }
}

// ───── techos ─────
const puntas = (t, x0, x1, y, z, col) => {
  if (!t.d) return;
  const n = floor((x1 - x0) / 0.4),
    a = (x0 + x1) / 2 - n * 0.2 + 0.2;
  for (let i = 0; i < n; i++) {
    const x = a + i * 0.4;
    t.poli(
      'liso',
      [
        [x - 0.16, y - 0.03, z],
        [x + 0.16, y - 0.03, z],
        [x + 0.12, y + 0.055, z],
        [x - 0.12, y + 0.055, z]
      ],
      { col: tono(col, t.entre(0.55, 0.85)) }
    );
  }
}; // las bocas de las tejas, en el borde del alero
const canaleta = (t, x0, x1, y, z, col = '#b9b4a8') => {
  if (!t.d) return;
  const r = 0.075,
    Q = [
      [-r, 0],
      [-r * 0.5, -r * 0.87],
      [r * 0.5, -r * 0.87],
      [r, 0]
    ];
  for (let i = 0; i < 3; i++) {
    const a = Q[i],
      b = Q[i + 1];
    t.poli(
      'metal',
      [
        [x0, y + a[1], z + a[0]],
        [x1, y + a[1], z + a[0]],
        [x1, y + b[1], z + b[0]],
        [x0, y + b[1], z + b[0]]
      ],
      { col }
    );
  }
  t.poli(
    'metal',
    [
      [x0, y - 0.015, z + r],
      [x1, y - 0.015, z + r],
      [x1, y - 0.015, z - r],
      [x0, y - 0.015, z - r]
    ],
    { col: tono(col, 0.35) }
  );
  for (const [x, s] of [
    [x0, -1],
    [x1, 1]
  ])
    t.poli(
      'metal',
      (s < 0 ? Q : [...Q].reverse()).map(q => [x, y + q[1], z + q[0]]),
      { col }
    );
};
const bajada = (t, x, z, y1, saca, col = '#b9b4a8') =>
  t.tubo(
    'metal',
    [
      [x, y1, z + saca],
      [x, y1 - 0.25, z + saca * 0.9],
      [x, y1 - 0.6, z + 0.07],
      [x, 0.25, z + 0.07],
      [x, 0.1, z + 0.2]
    ],
    0.042,
    5,
    { col }
  );
const dosAguas = (t, w, d, y, h, o = {}) => {
  // cumbrera a lo largo de x
  const al = o.al === undefined ? 0.5 : o.al,
    av = o.av === undefined ? 0.35 : o.av,
    g = 0.13,
    mt = o.mat || 'teja',
    col = lin(o.col || TEJA[0]),
    m = h / (d / 2),
    E = d / 2 + al,
    ye = y - m * al,
    L = w / 2 + av,
    bo = o.borde || '#8b6a4c';
  for (const s of [0, PI])
    t.en(0, 0, 0, s, () => {
      t.poli(
        mt,
        [
          [-L, ye + g, E],
          [L, ye + g, E],
          [L, y + h + g, 0],
          [-L, y + h + g, 0]
        ],
        { col }
      );
      t.poli(
        'liso',
        [
          [-L, ye, E],
          [L, ye, E],
          [L, ye + g, E],
          [-L, ye + g, E]
        ],
        { col: bo }
      );
      if (t.d) {
        t.poli(
          'madera',
          [
            [-L, y + h, 0],
            [L, y + h, 0],
            [L, ye, E],
            [-L, ye, E]
          ],
          { col: o.cielo || '#c9b698', f: [0.7, 0.7, 0.62, 0.62] }
        );
        if (mt === 'teja') puntas(t, -L, L, ye + g, E + 0.012, col);
        if (o.canaleta !== 0) {
          canaleta(t, -L - 0.02, L + 0.02, ye + g - 0.03, E + 0.085, o.zinc);
          if (!s || !o.unaBajada) bajada(t, (s ? -1 : 1) * (w / 2 - 0.12), d / 2, ye + 0.05, al + 0.06, o.zinc);
        }
      }
    });
  for (const s of [1, -1]) {
    const q = [
        [s * L, ye, E],
        [s * L, y + h, 0],
        [s * L, y + h + g, 0],
        [s * L, ye + g, E]
      ],
      r = [
        [s * L, y + h, 0],
        [s * L, ye, -E],
        [s * L, ye + g, -E],
        [s * L, y + h + g, 0]
      ];
    for (const k of [q, r]) t.poli('liso', s > 0 ? k : k.reverse(), { col: bo });
  }
  if (t.d) {
    t.tubo(
      mt === 'teja' ? 'revoque' : 'metal',
      [
        [-L - 0.03, y + h + g - 0.015, 0],
        [L + 0.03, y + h + g - 0.015, 0]
      ],
      mt === 'teja' ? 0.1 : 0.07,
      6,
      { col: tono(col, mt === 'teja' ? 0.8 : 0.9) }
    );
    if (mt === 'teja')
      for (const s of [1, -1])
        for (const k of [1, -1])
          t.viga('revoque', [s * (L - 0.04), ye + g + 0.03, k * E], [s * (L - 0.04), y + h + g + 0.03, 0], 0.16, 0.08, {
            col: tono(col, 0.8)
          });
  }
  if (o.muro !== 0)
    for (const k of ['e', 'o'])
      t.lado(
        k,
        w,
        d,
        () => {
          const M = o.muro || {};
          t.poli(
            M.mat || 'revoque',
            [
              [-d / 2, 0, 0],
              [d / 2, 0, 0],
              [0, h, 0]
            ],
            { col: M.col || BLANCO, f: [0.85, 0.85, 0.7], giro: M.giro }
          );
          if (t.d && o.ojo !== 0) {
            t.caja('liso', 0, h * 0.32, 0.02, 0.5, 0.4, 0.05, { col: BLANCO });
            for (let i = 0; i < 4; i++)
              t.caja('liso', 0, h * 0.32 + 0.05 + i * 0.08, 0.05, 0.4, 0.035, 0.03, { col: '#8d8576', sin: 'neo' });
          }
        },
        y
      );
};
const cuatroAguas = (t, w, d, y, h, o = {}) => {
  const al = o.al === undefined ? 0.5 : o.al,
    g = 0.13,
    mt = o.mat || 'teja',
    col = lin(o.col || TEJA[0]),
    m = h / (d / 2),
    A = w / 2 + al,
    E = d / 2 + al,
    ye = y - m * al,
    r = max(0, (w - d) / 2),
    Y = y + h + g,
    bo = o.borde || '#8b6a4c';
  for (const [s, a, e, q] of [
    [0, A, E, r],
    [PI / 2, E, A, 0],
    [PI, A, E, r],
    [-PI / 2, E, A, 0]
  ])
    t.en(0, 0, 0, s, () => {
      const z = q || a === A ? 0 : r;
      t.poli(
        mt,
        q
          ? [
              [-a, ye + g, e],
              [a, ye + g, e],
              [q, Y, z],
              [-q, Y, z]
            ]
          : [
              [-a, ye + g, e],
              [a, ye + g, e],
              [0, Y, z]
            ],
        { col }
      );
      t.poli(
        'liso',
        [
          [-a, ye, e],
          [a, ye, e],
          [a, ye + g, e],
          [-a, ye + g, e]
        ],
        { col: bo }
      );
      if (t.d) {
        t.poli(
          'madera',
          [
            [-a + al, ye, e - al],
            [a - al, ye, e - al],
            [a, ye, e],
            [-a, ye, e]
          ],
          { col: o.cielo || '#c9b698', f: 0.62 }
        );
        if (mt === 'teja') puntas(t, -a, a, ye + g, e + 0.012, col);
        if (o.canaleta !== 0) {
          canaleta(t, -a - 0.1, a + 0.1, ye + g - 0.03, e + 0.085);
          if (a === A) bajada(t, (s ? -1 : 1) * (w / 2 - 0.12), d / 2, ye + 0.05, al + 0.06);
        }
      }
    });
  if (t.d) {
    const k = mt === 'teja' ? 'revoque' : 'metal',
      c = tono(col, 0.8);
    if (r)
      t.tubo(
        k,
        [
          [-r, Y - 0.01, 0],
          [r, Y - 0.01, 0]
        ],
        0.1,
        6,
        { col: c }
      );
    for (const s of [1, -1])
      for (const q of [1, -1])
        t.tubo(
          k,
          [
            [s * A, ye + g, q * E],
            [s * r, Y, 0]
          ],
          0.09,
          5,
          { col: c }
        );
  }
};
const unAgua = (t, w, d, y, h, o = {}) => {
  // más alto atrás; h: cuánto sube
  const al = o.al === undefined ? 0.3 : o.al,
    g = o.g || 0.07,
    m = h / d,
    L = w / 2 + (o.av === undefined ? 0.25 : o.av),
    y0 = y - m * al,
    y1 = y + h + m * al,
    z0 = d / 2 + al,
    z1 = -d / 2 - al,
    col = o.col || '#9aa0a0',
    bo = o.borde || tono(col, 0.6);
  t.poli(
    o.mat || 'chapa',
    [
      [-L, y0 + g, z0],
      [L, y0 + g, z0],
      [L, y1 + g, z1],
      [-L, y1 + g, z1]
    ],
    { col }
  );
  t.poli(
    'metal',
    [
      [-L, y0, z0],
      [L, y0, z0],
      [L, y0 + g, z0],
      [-L, y0 + g, z0]
    ],
    { col: bo }
  );
  t.poli(
    'metal',
    [
      [L, y1, z1],
      [-L, y1, z1],
      [-L, y1 + g, z1],
      [L, y1 + g, z1]
    ],
    { col: bo }
  );
  t.poli(
    'metal',
    [
      [L, y0, z0],
      [L, y1, z1],
      [L, y1 + g, z1],
      [L, y0 + g, z0]
    ],
    { col: bo }
  );
  t.poli(
    'metal',
    [
      [-L, y1, z1],
      [-L, y0, z0],
      [-L, y0 + g, z0],
      [-L, y1 + g, z1]
    ],
    { col: bo }
  );
  if (t.d)
    t.poli(
      'chapa',
      [
        [-L, y1, z1],
        [L, y1, z1],
        [L, y0, z0],
        [-L, y0, z0]
      ],
      { col: tono(col, 0.5) }
    );
  if (o.muro !== 0) {
    const M = o.muro || {},
      k = { col: M.col || BLANCO },
      mt = M.mat || 'revoque',
      a = w / 2,
      e = d / 2;
    t.poli(
      mt,
      [
        [a, y, e],
        [a, y, -e],
        [a, y + h, -e]
      ],
      k
    );
    t.poli(
      mt,
      [
        [-a, y, -e],
        [-a, y, e],
        [-a, y + h, -e]
      ],
      k
    );
    t.poli(
      mt,
      [
        [a, y, -e],
        [-a, y, -e],
        [-a, y + h, -e],
        [a, y + h, -e]
      ],
      k
    );
  }
};
const azotea = (t, w, d, y, o = {}) => {
  // techo plano con su pretil, su babeta y su desagüe
  const p = o.p === undefined ? 0.6 : o.p,
    e = 0.2,
    x = o.x || 0,
    z = o.z || 0,
    m = o.mat || 'revoque',
    col = o.col || BLANCO,
    cp = o.cop || HUESO;
  t.poli(
    o.piso || 'losa',
    [
      [x - w / 2, y + 0.04, z + d / 2],
      [x + w / 2, y + 0.04, z + d / 2],
      [x + w / 2, y + 0.04, z - d / 2],
      [x - w / 2, y + 0.04, z - d / 2]
    ],
    { col: o.cpiso || '#a39a8d' }
  );
  if (!p) return;
  for (const [k, a, b] of [
    ['s', w, d],
    ['e', d, w],
    ['n', w, d],
    ['o', d, w]
  ])
    t.lado(
      k,
      w,
      d,
      () => {
        t.poli(
          m,
          [
            [-a / 2, 0, 0],
            [a / 2, 0, 0],
            [a / 2, p, 0],
            [-a / 2, p, 0]
          ],
          { col }
        );
        t.poli(
          m,
          [
            [a / 2 - e, 0.04, -e],
            [-a / 2 + e, 0.04, -e],
            [-a / 2 + e, p, -e],
            [a / 2 - e, p, -e]
          ],
          { col, f: [0.6, 0.6, 0.9, 0.9] }
        );
        t.poli(
          'hormigon',
          [
            [-a / 2 - 0.04, p + 0.06, 0.04],
            [a / 2 + 0.04, p + 0.06, 0.04],
            [a / 2 - e - 0.04, p + 0.06, -e - 0.04],
            [-a / 2 + e + 0.04, p + 0.06, -e - 0.04]
          ],
          { col: cp }
        );
        if (t.d) {
          t.poli(
            'hormigon',
            [
              [-a / 2 - 0.04, p - 0.02, 0],
              [a / 2 + 0.04, p - 0.02, 0],
              [a / 2 + 0.04, p + 0.06, 0.04],
              [-a / 2 - 0.04, p + 0.06, 0.04]
            ],
            { col: cp }
          );
          t.poli(
            'hormigon',
            [
              [a / 2 - e - 0.04, p, -e - 0.04],
              [-a / 2 + e + 0.04, p, -e - 0.04],
              [-a / 2 + e + 0.04, p + 0.06, -e - 0.04],
              [a / 2 - e - 0.04, p + 0.06, -e - 0.04]
            ],
            { col: cp }
          );
        }
      },
      y,
      x,
      z
    );
};

// ───── cosas sueltas que hacen creíble un edificio ─────
const chimenea = (t, x, y, z, h, o = {}) => {
  const s = o.s || 0.62;
  t.caja(o.mat || 'ladrillo', x, y, z, s, h, s, { col: o.col, fijo: 1 });
  t.caja('hormigon', x, y + h, z, s + 0.16, 0.09, s + 0.16, { col: '#b5aea2', piso: 1 });
  for (const k of [-1, 1]) t.cil('revoque', x + k * s * 0.22, y + h + 0.09, z, 0.1, 0.28, 7, { r1: 0.08, col: '#9b5b42' });
};
const tanque = (t, x, y, z, r = 0.55, col = '#3c4a55') => {
  t.caja('hormigon', x, y, z, r * 2.1, 0.16, r * 2.1, { col: '#a8a49a' });
  t.torno(
    'liso',
    x,
    y + 0.16,
    z,
    [
      [r * 0.94, 0],
      [r, 0.06],
      [r, 0.4],
      [r * 0.96, 0.44],
      [r, 0.48],
      [r, 0.9],
      [r * 0.96, 0.94],
      [r, 0.98],
      [r * 0.97, 1.2],
      [r * 0.6, 1.38],
      [r * 0.3, 1.42],
      [r * 0.3, 1.5],
      [0, 1.5]
    ],
    12,
    { col }
  );
  t.tubo(
    'metal',
    [
      [x + r * 0.7, y + 0.3, z + r * 0.8],
      [x + r * 0.7, y - 0.3, z + r * 0.8]
    ],
    0.03,
    5,
    { col: '#7d8486' }
  );
};
const aire = (t, x, y, z = 0.02) => {
  if (!t.d) return;
  t.caja('liso', x, y, z + 0.19, 0.8, 0.55, 0.3, { col: '#dedcd4', piso: 1, sin: 'n' });
  t.poli(
    'liso',
    Array.from({ length: 10 }, (_, i) => [x - 0.12 + cos((i * PI) / 5) * 0.21, y + 0.275 + sin((i * PI) / 5) * 0.21, z + 0.345]),
    { col: '#3a3f42' }
  );
  for (const s of [-0.11, 0, 0.11]) t.caja('liso', x - 0.12, y + 0.27 + s, z + 0.35, 0.42, 0.014, 0.01, { col: '#c9c7bf', sin: 'neotb' });
  for (const s of [-0.3, 0.3]) t.caja('metal', x + s, y - 0.05, z + 0.16, 0.04, 0.05, 0.32, { col: GRIS });
  t.tubo(
    'liso',
    [
      [x + 0.42, y + 0.15, z + 0.12],
      [x + 0.5, y + 0.15, z + 0.05],
      [x + 0.5, y + 1.1, z + 0.05]
    ],
    0.025,
    4,
    { col: '#d8d6cf' }
  );
}; // en el marco de una pared
const equipo = (t, x, y, z, sx, sy, sz, n = 1) => {
  t.caja('metal', x, y + 0.15, z, sx, sy, sz, { col: '#b4b8b6', fijo: 1 });
  if (!t.d) return;
  for (const s of [-1, 1]) t.caja('metal', x + s * sx * 0.38, y, z, 0.12, 0.15, sz, { col: '#6a6f70' });
  for (let i = 0; i < 5; i++)
    t.caja('metal', x, y + 0.3 + (i * (sy - 0.3)) / 5, z + sz / 2 + 0.012, sx * 0.86, 0.05, 0.03, { col: '#7c8283', sin: 'neo' });
  for (let i = 0; i < n; i++) {
    const u = x - sx / 2 + (sx * (i + 0.5)) / n,
      r = min(sz, sx / n) * 0.36;
    t.torno(
      'metal',
      u,
      y + sy + 0.15,
      z,
      [
        [r, 0],
        [r, 0.12],
        [r - 0.05, 0.12],
        [r - 0.05, 0.03],
        [0, 0.03]
      ],
      10,
      { col: '#5a6062' }
    );
    t.caja('metal', u, y + sy + 0.24, z, r * 1.9, 0.02, 0.05, { col: '#c5c8c6' });
    t.caja('metal', u, y + sy + 0.24, z, 0.05, 0.02, r * 1.9, { col: '#c5c8c6' });
  }
};
const eolico = (t, x, y, z) => {
  t.cil('metal', x, y, z, 0.16, 0.35, 8, { col: '#b9bdbb' });
  t.torno(
    'metal',
    x,
    y + 0.35,
    z,
    [
      [0.16, 0],
      [0.3, 0.1],
      [0.33, 0.22],
      [0.26, 0.36],
      [0.1, 0.44],
      [0, 0.45]
    ],
    10,
    { col: '#cdd0ce' }
  );
};
const antena = (t, x, y, z, h = 1.8) => {
  if (!t.d) return;
  t.tubo(
    'metal',
    [
      [x, y, z],
      [x, y + h, z]
    ],
    0.02,
    4,
    { col: '#8f9698' }
  );
  t.viga('metal', [x - 0.5, y + h - 0.1, z], [x + 0.5, y + h - 0.1, z], 0.02, 0.02, { col: '#a9afb0' });
  for (let i = 0; i < 5; i++)
    t.viga(
      'metal',
      [x - 0.42 + i * 0.2, y + h - 0.1, z - 0.3 + i * 0.03],
      [x - 0.42 + i * 0.2, y + h - 0.1, z + 0.3 - i * 0.03],
      0.012,
      0.012,
      { col: '#a9afb0' }
    );
};
const solar = (t, x, y, z, w = 1.7, d = 1, rx = 0.4) =>
  t.en(
    x,
    y,
    z,
    0,
    () => {
      t.caja('metal', 0, 0, 0, w, 0.045, d, { col: '#b9bdbe', fijo: 1 });
      t.poli(
        'vidrio',
        [
          [-w / 2 + 0.03, 0.05, d / 2 - 0.03],
          [w / 2 - 0.03, 0.05, d / 2 - 0.03],
          [w / 2 - 0.03, 0.05, -d / 2 + 0.03],
          [-w / 2 + 0.03, 0.05, -d / 2 + 0.03]
        ],
        {
          uv: [
            [0, 0],
            [0, 0],
            [0, 0],
            [0, 0]
          ],
          luz: 1,
          hoja: [0.01, 0.01, 3, 0.2]
        }
      );
      if (t.d)
        for (let i = 1; i < 4; i++) t.caja('liso', -w / 2 + (w * i) / 4, 0.05, 0, 0.012, 0.004, d - 0.06, { col: '#8f9aa3', sin: 'nseo' });
    },
    rx
  );
const bandera = (t, x, y, z, h = 6, s = 1) => {
  if (!t.d) t.viga('metal', [x, y, z], [x, y + h, z], 0.08, 0.08, { col: '#c4c6c2', fijo: 1 });
  t.tubo(
    'metal',
    [
      [x, y, z],
      [x, y + h, z]
    ],
    0.035,
    6,
    { col: '#c4c6c2' }
  );
  t.torno(
    'metal',
    x,
    y + h,
    z,
    [
      [0, -0.05],
      [0.07, 0],
      [0.07, 0.05],
      [0, 0.12]
    ],
    6,
    { col: BRONCE }
  );
  const W = 1.8 * s,
    H = 1.1 * s,
    n = t.d ? 9 : 2,
    K = ['#3b6b4c', '#d8b04a', '#3b6b4c'],
    F = u => [x + 0.04 + W * u * 0.96, 0.13 * sin(u * 8 + 0.5) * u + 0.05 * u];
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < n; i++) {
      const [a, p] = F(i / n),
        [b, q] = F((i + 1) / n),
        Y = y + h - 0.12 - H + (H * j) / 3,
        e = v => -0.1 * v * v;
      t.poli(
        'tela',
        [
          [a, Y + e(i / n), z + p],
          [b, Y + e((i + 1) / n), z + q],
          [b, Y + H / 3 + e((i + 1) / n), z + q],
          [a, Y + H / 3 + e(i / n), z + p]
        ],
        { col: K[j] }
      );
    }
};
const farol = (t, x, y, z = 0) => {
  if (!t.d) return;
  t.caja('metal', x, y - 0.06, z + 0.02, 0.09, 0.26, 0.04, { col: HIERRO });
  t.tubo(
    'metal',
    [
      [x, y + 0.1, z + 0.03],
      [x, y + 0.16, z + 0.18]
    ],
    0.014,
    4,
    { col: HIERRO }
  );
  t.torno(
    'lampara',
    x,
    y - 0.12,
    z + 0.18,
    [
      [0.045, 0],
      [0.075, 0.2]
    ],
    6,
    { col: '#f0e6cc' }
  );
  t.torno(
    'metal',
    x,
    y + 0.08,
    z + 0.18,
    [
      [0.1, 0],
      [0.03, 0.09],
      [0, 0.12]
    ],
    6,
    { col: HIERRO }
  );
}; // de pared
const globo = (t, x, y, z, h = 3) => {
  t.torno(
    'metal',
    x,
    y,
    z,
    [
      [0.16, 0],
      [0.16, 0.12],
      [0.08, 0.3],
      [0.05, 0.5],
      [0.045, h]
    ],
    8,
    { col: HIERRO }
  );
  t.torno(
    'lampara',
    x,
    y + h,
    z,
    [
      [0.05, 0],
      [0.17, 0.1],
      [0.2, 0.22],
      [0.15, 0.36],
      [0, 0.42]
    ],
    10,
    { col: '#f4eedd', suave: 1 }
  );
};
const maceta = (t, x, y, z, r = 0.28, col = '#a5623f', planta = '#5c7a42') => {
  t.torno(
    'revoque',
    x,
    y,
    z,
    [
      [r * 0.7, 0],
      [r, r * 1.5],
      [r * 1.08, r * 1.5],
      [r * 1.08, r * 1.75],
      [r * 0.9, r * 1.75],
      [r * 0.9, r * 1.6],
      [0, r * 1.6]
    ],
    9,
    { col }
  );
  t.mata(x, y + r * 1.7, z, r * 1.25, r * 3, planta, 7);
};
const cantero = (t, x, y, z, w, d, col, plantas, h = 0.3) => {
  t.caja('hormigon', x, y, z, w, h, d, { col: col || '#b9b3a6' });
  const n = max(1, round(w / 0.55));
  for (let i = 0; i < n; i++)
    t.mata(
      x - w / 2 + (w * (i + 0.5)) / n,
      y + h,
      z,
      (w / n) * 0.7,
      t.entre(0.4, 0.7),
      t.uno(plantas || ['#5d7a43', '#6d8a4a', '#4f6d3d']),
      t.d ? 5 : 2,
      d * 0.5
    );
};
const banco = (t, x, y, z, ry = 0) =>
  t.en(x, y, z, ry, () => {
    for (let i = 0; i < 4; i++) t.caja('madera', 0, 0.43, -0.18 + i * 0.12, 1.7, 0.035, 0.1, { col: '#8a5f3c', piso: 1 });
    for (let i = 0; i < 3; i++) t.caja('madera', 0, 0.56 + i * 0.13, -0.27 - i * 0.03, 1.7, 0.1, 0.03, { col: '#8a5f3c' });
    for (const s of [-0.7, 0.7]) {
      t.caja('metal', s, 0, 0, 0.05, 0.43, 0.4, { col: HIERRO });
      t.caja('metal', s, 0.43, -0.27, 0.05, 0.5, 0.04, { col: HIERRO });
    }
  });
const columna = (t, x, y, z, r, h, o = {}) => {
  const c = { col: o.col || PIEDRA },
    m = o.mat || 'liso',
    n = o.n || 12,
    e = r * 1.45;
  t.caja(m, x, y, z, e * 2, r * 0.4, e * 2, c);
  if (t.d)
    t.torno(
      m,
      x,
      y + r * 0.4,
      z,
      [
        [e, 0],
        [e, r * 0.3],
        [r * 1.1, r * 0.6]
      ],
      n,
      c
    );
  t.torno(
    m,
    x,
    y + r,
    z,
    [
      [r, 0],
      [r * 0.99, (h - 2.6 * r) * 0.4],
      [r * 0.85, h - 2.6 * r]
    ],
    n,
    { ...c, suave: 1, f: [0.85, 1, 0.85], fijo: 1 }
  );
  if (t.d)
    t.torno(
      m,
      x,
      y + h - 1.6 * r,
      z,
      [
        [r * 0.85, 0],
        [r * 0.95, r * 0.15],
        [r * 0.85, r * 0.3],
        [r * 1.05, r * 0.7],
        [r * 1.4, r * 1.15]
      ],
      n,
      c
    );
  t.caja(m, x, y + h - r * 0.45, z, e * 2, r * 0.45, e * 2, { ...c, piso: 1 });
};
const balaustrada = (t, x0, x1, y, z, o = {}) => {
  const h = o.h || 0.8,
    c = { col: o.col || BLANCO },
    L = x1 - x0,
    n = max(2, round(L / (o.paso || 0.36))),
    m = (x0 + x1) / 2;
  t.caja('liso', m, y, z, L, 0.12, 0.24, { ...c, fijo: 1, sin: 'eo' });
  t.caja('liso', m, y + h - 0.12, z, L, 0.12, 0.26, { ...c, fijo: 1, piso: 1, sin: 'eo' });
  if (!t.d) return;
  for (let i = 0; i < n; i++) {
    const x = x0 + (L * (i + 0.5)) / n;
    t.torno(
      'liso',
      x,
      y + 0.12,
      z,
      [
        [0.055, 0],
        [0.095, (h - 0.24) * 0.32],
        [0.045, h - 0.24]
      ],
      4,
      c
    );
  }
  for (const x of o.pilares === 0 ? [] : [x0, x1]) t.caja('liso', x, y, z, 0.3, h + 0.06, 0.3, c);
};
const baranda = (t, x0, x1, y, z, o = {}) => {
  if (!t.d) return;
  const h = o.h || 1,
    c = { col: o.col || HIERRO },
    n = round((x1 - x0) / (o.paso || 0.19));
  t.caja('metal', (x0 + x1) / 2, y + h - 0.04, z, x1 - x0, 0.04, 0.05, { ...c, piso: 1 });
  t.caja('metal', (x0 + x1) / 2, y + 0.06, z, x1 - x0, 0.03, 0.03, c);
  for (let i = 0; i <= n; i++)
    t.tubo(
      'metal',
      [
        [x0 + ((x1 - x0) * i) / n, y + 0.06, z],
        [x0 + ((x1 - x0) * i) / n, y + h - 0.04, z]
      ],
      0.011,
      3,
      c
    );
};
const toldo = (t, x, y, w, o = {}) => {
  // de lona a rayas, con su faldón y sus brazos
  const s = o.s || 1.3,
    c = o.c || 0.55,
    n = o.liso ? 1 : max(2, round(w / 0.42)),
    a = lin(o.col || '#8f3d33'),
    b = lin(o.col2 || '#ddd6c6');
  if (!t.d) {
    t.poli(
      'tela',
      [
        [x - w / 2, y - c, s],
        [x + w / 2, y - c, s],
        [x + w / 2, y, 0.02],
        [x - w / 2, y, 0.02]
      ],
      { col: a.map((v, i) => (o.liso ? v : (v + b[i]) / 2)) }
    );
    return;
  }
  for (let i = 0; i < n; i++) {
    const p = x - w / 2 + (w * i) / n,
      q = p + w / n,
      k = i % 2 ? b : a,
      m = (p + q) / 2;
    t.poli(
      'tela',
      [
        [p, y - c, s],
        [q, y - c, s],
        [q, y - c * 0.42, s * 0.5],
        [p, y - c * 0.42, s * 0.5]
      ],
      { col: k }
    );
    t.poli(
      'tela',
      [
        [p, y - c * 0.42, s * 0.5],
        [q, y - c * 0.42, s * 0.5],
        [q, y, 0.02],
        [p, y, 0.02]
      ],
      { col: k }
    );
    t.poli(
      'tela',
      [
        [p, y - c - 0.18, s + 0.01],
        [m, y - c - 0.24, s + 0.02],
        [q, y - c - 0.18, s + 0.01],
        [q, y - c, s],
        [p, y - c, s]
      ],
      { col: k, f: 0.92 }
    );
  }
  for (const k of [-1, 1]) {
    const u = x + (k * w) / 2;
    t.poli(
      'tela',
      [
        [u, y, 0.02],
        [u, y - c, 0.02],
        [u, y - c, s],
        [u, y - c * 0.42, s * 0.5]
      ],
      { col: a, f: 0.8 }
    );
    t.tubo(
      'metal',
      [
        [u - k * 0.1, y - c - 0.5, 0.02],
        [u - k * 0.1, y - c + 0.02, s - 0.05]
      ],
      0.018,
      4,
      { col: '#d0cec6' }
    );
  }
  t.tubo(
    'metal',
    [
      [x - w / 2, y - c, s],
      [x + w / 2, y - c, s]
    ],
    0.02,
    4,
    { col: '#d0cec6' }
  );
};
const escalones = (t, x, z, w, n, h, p, o = {}) => {
  for (let i = 0; i < n; i++)
    t.caja(o.mat || 'hormigon', x, i * h, z - (i * p) / 2, w, h, p * (n - i), { col: o.col || '#bdb6a8', fijo: n > 3 && !i });
}; // z: el medio del escalón de abajo
const conteiner = (t, x, y, z, col, ry = 0, L = 6.05) =>
  t.en(x, y, z, ry, () => {
    const k = { col };
    t.caja('chapa', 0, 0.06, 0, L - 0.1, 2.44, 2.34, { ...k, fijo: 1, sin: 'eo' });
    t.poli(
      'chapa',
      [
        [L / 2 - 0.05, 0.06, 1.17],
        [L / 2 - 0.05, 0.06, -1.17],
        [L / 2 - 0.05, 2.5, -1.17],
        [L / 2 - 0.05, 2.5, 1.17]
      ],
      { ...k, f: 0.95 }
    );
    t.poli(
      'metal',
      [
        [-L / 2 + 0.05, 0.06, -1.17],
        [-L / 2 + 0.05, 0.06, 1.17],
        [-L / 2 + 0.05, 2.5, 1.17],
        [-L / 2 + 0.05, 2.5, -1.17]
      ],
      k
    );
    if (!t.d) return;
    const q = { col: tono(col, 0.82) };
    for (const a of [-1, 1]) {
      for (const b of [-1, 1]) t.caja('metal', a * (L / 2 - 0.07), 0, b * 1.15, 0.15, 2.59, 0.15, q);
      for (const v of [0, 2.47]) t.caja('metal', 0, v, a * 1.17, L - 0.25, 0.12, 0.1, q);
    }
    for (const s of [-0.75, -0.3, 0.3, 0.75])
      t.tubo(
        'metal',
        [
          [-L / 2 + 0.02, 0.15, s],
          [-L / 2 + 0.02, 2.4, s]
        ],
        0.02,
        4,
        { col: '#c0c2be' }
      );
  });
const silo = (t, x, z, r, h, o = {}) => {
  // de chapa acanalada, con techo cónico, escalera y boca
  const y = o.y || 0,
    col = o.col || '#c3c7c5';
  t.cil('hormigon', x, 0, z, r + 0.2, 0.25 + y, t.d ? 18 : 6, { col: '#a9a59b' });
  t.torno(
    'chapa',
    x,
    y + 0.25,
    z,
    [
      [r, 0],
      [r, h]
    ],
    20,
    { col, giro: 1, fijo: 1 }
  );
  for (let i = 1; i < h / 1.2 && t.d; i++)
    t.torno(
      'metal',
      x,
      y + 0.25 + i * 1.2,
      z,
      [
        [r + 0.03, 0],
        [r + 0.03, 0.05]
      ],
      16,
      { col: tono(col, 0.8) }
    );
  t.torno(
    'metal',
    x,
    y + 0.25 + h,
    z,
    [
      [r + 0.12, -0.06],
      [r + 0.12, 0],
      [r * 0.22, r * 0.5],
      [r * 0.22, r * 0.5 + 0.25],
      [r * 0.28, r * 0.5 + 0.25],
      [0, r * 0.5 + 0.45]
    ],
    18,
    { col: tono(col, 0.95), fijo: 1 }
  );
  if (t.d) {
    for (const s of [-0.2, 0.2])
      t.tubo(
        'metal',
        [
          [x + s, 0.4, z + r + 0.1],
          [x + s, y + h + 0.3, z + r + 0.1]
        ],
        0.02,
        4,
        { col: '#8a9092' }
      );
    for (let i = 0; i < h / 0.45; i++) t.caja('metal', x, 0.6 + i * 0.45, z + r + 0.1, 0.4, 0.025, 0.025, { col: '#8a9092', sin: 'eo' });
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4 + 0.2;
      t.caja('metal', x + sin(a) * (r + 0.03), y + 0.25, z + cos(a) * (r + 0.03), 0.07, h, 0.07, { col: tono(col, 0.85), sin: 't' });
    }
  }
};
const cisterna = (t, x, z, r, h, o = {}) => {
  const col = o.col || '#dcdad2',
    n = 24;
  t.cil('hormigon', x, 0, z, r + 0.3, 0.2, 16, { col: '#a9a59b' });
  t.torno(
    'metal',
    x,
    0.2,
    z,
    [
      [r, 0],
      [r, h],
      [r * 0.5, h + r * 0.12],
      [0, h + r * 0.16]
    ],
    n,
    { col, fijo: 1 }
  );
  if (!t.d) return;
  for (const k of [0.33, 0.66, 1])
    t.torno(
      'metal',
      x,
      0.2 + h * k,
      z,
      [
        [r + 0.02, -0.06],
        [r + 0.04, -0.03],
        [r + 0.02, 0]
      ],
      n,
      { col: tono(col, 0.85) }
    );
  if (o.faja)
    t.torno(
      'liso',
      x,
      0.2 + h * 0.74,
      z,
      [
        [r + 0.012, 0],
        [r + 0.012, 0.55]
      ],
      n,
      { col: o.faja }
    );
  const P = [];
  for (let i = 0; i <= 14; i++) {
    const a = -0.5 + i * 0.17;
    P.push([x + sin(a) * (r + 0.35), 0.3 + (h * i) / 14, z + cos(a) * (r + 0.35)]);
  }
  for (let i = 0; i < 14; i++) t.viga('metal', P[i], P[i + 1], 0.5, 0.05, { col: '#7f8688' });
  t.tubo(
    'metal',
    P.map(p => [p[0], p[1] + 1, p[2]]),
    0.02,
    4,
    { col: '#c9a23c' }
  );
  t.torno(
    'metal',
    x,
    0.2 + h + 0.9,
    z,
    [
      [r, 0],
      [r, 0.04]
    ],
    n,
    { col: '#c9a23c' }
  );
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6;
    t.tubo(
      'metal',
      [
        [x + sin(a) * r, h + 0.2, z + cos(a) * r],
        [x + sin(a) * r, h + 1.1, z + cos(a) * r]
      ],
      0.015,
      3,
      { col: '#c9a23c' }
    );
  }
};
const montana = (t, m, x, z, r, h, col, n = 11) => {
  const R = Array.from({ length: n }, () => t.entre(0.85, 1.15)),
    b = t.bolsa(m),
    c = lin(col),
    A = t.d ? 4 : 2,
    k = b.p.length / 3;
  for (let j = 0; j <= A; j++)
    for (let i = 0; i <= n; i++) {
      const f = j / A,
        a = (i / n) * 2 * PI,
        q = r * (1 - f * 0.96) * (1 + (R[i % n] - 1) * (1 - f * 0.6)),
        H = h * (1 - (1 - f) ** 1.25);
      t.vert(
        b,
        [x + sin(a) * q, H, z + cos(a) * q],
        [sin(a) * 0.55, 0.83, cos(a) * 0.55],
        x + sin(a) * q,
        z + cos(a) * q,
        c,
        0.75 + 0.25 * f
      );
    }
  for (let j = 0; j < A; j++)
    for (let i = 0; i < n; i++) {
      const q = k + j * (n + 1) + i;
      b.i.push(q, q + 1, q + n + 2, q, q + n + 2, q + n + 1);
    }
}; // pila de arena, piedra o tierra
const pallet = (t, x, y, z, w, h, d, mat, col, ry = 0) =>
  t.en(x, y, z, ry, () => {
    for (const s of [-1, 0, 1]) t.caja('madera', s * w * 0.42, 0, 0, 0.1, 0.1, d, { col: '#a98556' });
    t.caja('madera', 0, 0.1, 0, w, 0.03, d, { col: '#a98556' });
    t.caja(mat, 0, 0.13, 0, w * 0.96, h, d * 0.96, { col });
  });
const cerco = (t, P, h = 2, o = {}) => {
  for (let j = 0; j + 1 < P.length; j++) {
    const [ax, az] = P[j],
      [bx, bz] = P[j + 1],
      L = hypot(bx - ax, bz - az);
    t.en((ax + bx) / 2, 0, (az + bz) / 2, -Math.atan2(bz - az, bx - ax), () => {
      const n = max(1, round(L / 2.4));
      for (let i = 0; i <= n; i++) t.caja(o.mat || 'hormigon', -L / 2 + (L * i) / n, 0, 0, 0.1, h, 0.1, { col: o.col || '#a9a59b' });
      if (o.tablas) t.caja('madera', 0, 0.1, 0, L, h - 0.2, 0.04, { col: o.tablas, giro: 1 });
      else
        for (const f of [0.2, 0.5, 0.8, 0.97])
          t.tubo(
            'metal',
            [
              [-L / 2, h * f, 0],
              [L / 2, h * f, 0]
            ],
            0.012,
            3,
            { col: '#8a9092' }
          );
    });
  }
};
const reticula = (t, A, B, a, b, n, col, r = 0.05) => {
  // viga o torre de caños cruzados entre dos puntos; a, b: medio ancho al empezar y al terminar
  const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]],
    L = hypot(...d),
    v = abs(d[1]) / L > 0.7,
    U = v ? [1, 0, 0] : [0, 1, 0],
    V = v ? [0, 0, 1] : hypot(d[0]) > hypot(d[2]) ? [0, 0, 1] : [1, 0, 0],
    p = (f, i) => {
      const s = a + (b - a) * f,
        x = i === 0 || i === 3 ? -s : s,
        y = i < 2 ? -s : s;
      return [0, 1, 2].map(k => A[k] + d[k] * f + U[k] * x + V[k] * y);
    };
  if (!t.d) {
    for (let i = 0; i < 4; i += 2) t.viga('metal', p(0, i), p(1, i), r * 3, r * 3, { col, fijo: 1 });
    return;
  }
  for (let i = 0; i < 4; i++) t.viga('metal', p(0, i), p(1, i), r * 1.6, r * 1.6, { col });
  for (let j = 0; j < n; j++)
    for (let i = 0; i < 4; i++) t.viga('metal', p((j + ((i + j) % 2)) / n, i), p((j + 1 - ((i + j) % 2)) / n, (i + 1) % 4), r, r, { col });
};
const excavadora = (t, x, z, ry, col = '#c98f2b') =>
  t.en(x, 0, z, ry, () => {
    // mira hacia +x
    for (const s of [-1, 1]) {
      t.caja('metal', 0, 0.12, s * 0.95, 2.9, 0.6, 0.5, { col: '#2c2e2f', fijo: 1 });
      for (const e of [-1, 1])
        t.en(e * 1.45, 0.42, s * 0.95, 0, () => t.cil('metal', 0, -0.25, 0, 0.3, 0.5, 10, { col: '#3a3c3d' }), PI / 2);
      for (let i = 0; i < 8; i++) t.caja('metal', -1.25 + i * 0.36, 0.72, s * 0.95, 0.16, 0.04, 0.54, { col: '#1f2122' });
    }
    t.caja('metal', 0, 0.6, 0, 1.4, 0.3, 1.2, { col: '#2c2e2f' });
    t.caja('metal', -0.35, 0.9, 0, 2.6, 0.95, 2.3, { col, fijo: 1 });
    t.caja('metal', -1.45, 0.85, 0, 0.6, 1.15, 2.2, { col: tono(col, 0.8) });
    t.caja('metal', 0.45, 1.85, 0.62, 1.3, 1.15, 0.95, { col: '#2f3335', fijo: 1 });
    for (const [k, w] of [
      ['s', 1.1],
      ['e', 0.75],
      ['n', 1.1]
    ])
      t.lado(k, 1.3, 0.95, () => t.cristal(0, 0, w, 0.85, 0.015, { tipo: 3, luz: 1 }), 2, 0.45, 0.62);
    t.cil('metal', -1.2, 1.85, -0.6, 0.06, 0.5, 6, { col: '#2c2e2f' });
    const a = [0.7, 1.3, -0.2],
      b = [2.9, 3.5, -0.2],
      c = [4.6, 2.2, -0.2],
      e = [4.2, 0.9, -0.2];
    t.viga('metal', a, b, 0.36, 0.5, { col, puntas: 1 });
    t.viga('metal', b, c, 0.3, 0.4, { col, puntas: 1 });
    t.viga('metal', c, e, 0.2, 0.22, { col: '#2f3335' });
    t.tubo(
      'metal',
      [
        [1.1, 1.2, 0.1],
        [2.3, 2.5, 0.1]
      ],
      0.07,
      6,
      { col: '#c8caca' }
    );
    t.tubo(
      'metal',
      [
        [2.6, 3.7, -0.2],
        [4.3, 2.8, -0.2]
      ],
      0.06,
      6,
      { col: '#c8caca' }
    );
    t.caja('metal', 4.05, 0.15, -0.2, 0.8, 0.7, 1.1, { col: '#4a4d4e' });
  });
const vigia = (t, x, y, z, col = '#a8402f') => {
  t.torno(
    'lampara',
    x,
    y,
    z,
    [
      [0.09, 0],
      [0.12, 0.12],
      [0.06, 0.26],
      [0, 0.28]
    ],
    6,
    { col }
  );
}; // luz de altura

// ───── un cuerpo de cuatro paredes con sus aberturas ─────
const V = (x, y, w, h, o = {}) => ({ k: 'ventana', x, y, w, h, ...o }),
  D = (x, w, h, o = {}) => ({ k: 'hoja', x, y: o.y || 0, w, h, ...o });
const cuerpo = (t, o) => {
  const { w, d, h } = o,
    y = o.y || 0;
  for (const k of 'seno') {
    if (o.sin && o.sin.includes(k)) continue;
    const L = o[k] || [],
      a = k === 's' || k === 'n' ? w : d;
    t.lado(
      k,
      w,
      d,
      () => {
        t.muro(
          a,
          h,
          L.filter(q => !q.sobre),
          { ...o, ...(o['m' + k] || {}), x: 0 }
        );
        for (const q of L) t[q.k](q);
      },
      y,
      o.x || 0,
      o.z || 0
    );
  }
};
const fila = (n, x0, x1, fn) =>
  Array.from({ length: n }, (_, i) => fn(x0 + (x1 - x0) * (n > 1 ? i / (n - 1) : 0.5), i))
    .flat()
    .filter(Boolean);

// ───── casas ─────
const PUERTAS = ['#5a3d2b', '#39524d', '#6b3129', '#3b4d61', '#4a3a2c', '#54603f'],
  MUROS = ['#dccfb4', '#d9c1a8', '#e2dccf', '#c9cfcb', '#e4dcc9', '#cfc9b2', '#d8c6b6', '#d2c7ae'];
const medidas = b => {
  const w = b.w * METROS,
    d = b.d * METROS;
  return { w, d, i: b.i || 0, px: (b.w * 0.42 + 0.15 - b.w / 2) * METROS, gx: (b.w / 2 - 0.33) * METROS };
};
const pileta = (t, x, z, w, d) => {
  const c = { col: '#d3c9b6' };
  t.poli(
    'vereda',
    [
      [x - w / 2 - 1.1, 0.05, z + d / 2 + 1],
      [x + w / 2 + 1.1, 0.05, z + d / 2 + 1],
      [x + w / 2 + 1.1, 0.05, z - d / 2 - 1],
      [x - w / 2 - 1.1, 0.05, z - d / 2 - 1]
    ],
    c
  );
  t.poli(
    'agua',
    [
      [x - w / 2, 0.07, z + d / 2],
      [x + w / 2, 0.07, z + d / 2],
      [x + w / 2, 0.07, z - d / 2],
      [x - w / 2, 0.07, z - d / 2]
    ],
    { col: '#3f8fa3' }
  );
  if (!t.d) return;
  for (const s of [-1, 1]) {
    t.caja('hormigon', x + s * (w / 2 + 0.15), 0.03, z, 0.34, 0.11, d + 0.6, { col: '#e0d9ca' });
    t.caja('hormigon', x, 0.03, z + s * (d / 2 + 0.15), w, 0.11, 0.34, { col: '#e0d9ca' });
  }
  for (const s of [-0.22, 0.22])
    t.tubo(
      'metal',
      [
        [x - w / 2 + 0.5, 0.1, z - d / 2 - 0.3 + 0],
        [x - w / 2 + 0.5 + s, 0.75, z - d / 2 - 0.2],
        [x - w / 2 + 0.5 + s, 0.8, z - d / 2 + 0.15],
        [x - w / 2 + 0.5 + s, 0.05, z - d / 2 + 0.3]
      ],
      0.02,
      5,
      { col: '#c9cdcc' }
    );
  for (const s of [0, 1.5]) {
    t.caja('madera', x + w / 2 + 0.75, 0.2, z - 0.6 + s, 0.6, 0.07, 1.7, { col: '#b89468', piso: 1 });
    t.caja('tela', x + w / 2 + 0.75, 0.27, z - 0.6 + s, 0.55, 0.05, 1.6, { col: '#dfd9c9' });
  }
};
const galeria = (t, x, z, w, s, y, o = {}) => {
  // alero sobre la puerta, con postes
  const col = o.col || TEJA[0],
    E = s + 0.1,
    a = w / 2 + 0.15,
    mt = o.mat || 'teja',
    c = o.c || 0.45;
  t.poli(
    mt,
    [
      [x - a, y - c + 0.1, z + E],
      [x + a, y - c + 0.1, z + E],
      [x + a, y + 0.1, z],
      [x - a, y + 0.1, z]
    ],
    { col }
  );
  t.poli(
    'liso',
    [
      [x - a, y - c, z + E],
      [x + a, y - c, z + E],
      [x + a, y - c + 0.1, z + E],
      [x - a, y - c + 0.1, z + E]
    ],
    { col: '#8b6a4c' }
  );
  if (!t.d) return;
  t.poli(
    'madera',
    [
      [x - a, y, z],
      [x + a, y, z],
      [x + a, y - c, z + E],
      [x - a, y - c, z + E]
    ],
    { col: '#b99f7b', f: 0.65 }
  );
  for (const k of [1, -1]) {
    const q = [
      [x + k * a, y - c, z + E],
      [x + k * a, y, z],
      [x + k * a, y + 0.1, z],
      [x + k * a, y - c + 0.1, z + E]
    ];
    t.poli('liso', k > 0 ? q : q.reverse(), { col: '#8b6a4c' });
  }
  if (mt === 'teja') puntas(t, x - a, x + a, y - c + 0.1, z + E + 0.01, col);
  const n = o.n || 2;
  for (let i = 0; i < n; i++) {
    const u = x - w / 2 + 0.1 + ((w - 0.2) * i) / (n - 1),
      h = y - c * 0.9 - 0.16;
    if (o.poste === 'ladrillo') {
      t.caja('ladrillo', u, 0, z + s - 0.1, 0.36, 1, 0.36);
      t.caja('hormigon', u, 1, z + s - 0.1, 0.44, 0.06, 0.44, { col: HUESO, piso: 1 });
      t.caja('madera', u, 1.06, z + s - 0.1, 0.16, h - 1.06, 0.16, { col: '#6e4d33' });
    } else if (o.poste === 'columna') columna(t, u, 0, z + s - 0.1, 0.12, h, { col: BLANCO, n: 9 });
    else t.caja('madera', u, 0, z + s - 0.1, 0.15, h, 0.15, { col: o.cposte || '#6e4d33' });
  }
  t.caja('madera', x, y - c * 0.9 - 0.17, z + s - 0.1, w, 0.16, 0.14, { col: o.cposte || '#6e4d33', piso: 1 });
};
const patioCasa = (t, w, d, h, o) => {
  // lo que toda casa tiene afuera: medidor, luces, aire, plantas, umbral
  if (!t.d) return;
  const { px, gx } = o;
  t.lado('s', w, d, () => {
    farol(t, px + 0.85, 2.05);
    t.caja('metal', gx + 1.72, 1.2, 0.06, 0.26, 0.42, 0.12, { col: '#9aa09f' });
  });
  t.caja('vereda', px, 0, d / 2 + 0.7, 1.7, 0.1, 1.3, { col: '#cfc3b0' });
  t.caja('hormigon', gx, 0, d / 2 + 0.35, 3, 0.04, 0.8, { col: '#aaa59a' });
  const F = ['#5d7a43', '#6f8c4c', '#a55f68', '#c2934a', '#56743f', '#8c6a94'];
  for (let x = -w / 2 + 0.5; x < px - 1.1; x += 0.8)
    if (t.R() < 0.85) t.mata(x, 0, d / 2 + 0.5, 0.42, t.entre(0.45, 0.95), t.uno(F), 6, 0.3);
  if (gx - 1.7 - (px + 1.1) > 0.5) t.mata((gx + px - 0.6) / 2, 0, d / 2 + 0.45, 0.3, 0.7, t.uno(F), 6);
  t.lado('e', w, d, () => {
    aire(t, t.entre(-1.5, 1.5), 0.5);
    for (let i = 0; i < 3; i++) t.mata(-d / 2 + 0.8 + i * 0.9, 0, 0.35, 0.4, t.entre(0.4, 0.9), t.uno(F), 5, 0.28);
  });
  t.lado('n', w, d, () => {
    aire(t, -w * 0.3, 0.4);
    t.caja('metal', w * 0.12, 0, 0.3, 0.5, 1.05, 0.45, { col: '#d9d7cf' });
  });
};
const casaMedia = (t, b, o) => {
  const { w, d, i, px, gx } = medidas(b),
    h = 3,
    e = (i * 7 + ((i / 3) | 0)) % 6,
    base = o.color ? lin(o.color) : lin(MUROS[(i * 3 + 1) % 8]),
    rojo = natural(b.roof || '#a7552f', 0.62, 0.92),
    rh = t.entre(1.9, 2.4),
    vm = i % 3 ? BLANCO : '#5a4636',
    pc = PUERTAS[i % 6],
    gc = ['#d8d2c4', '#6a4c36', '#8e9494', '#c9bda6'][i % 4],
    post = i % 2 ? undefined : PUERTAS[(i * 5 + 2) % 6];
  const W = (x, y, a, c, q = {}) => V(x, y, a, c, { marco: vm, ...q }),
    puerta = D(px, 1.02, 2.2, { col: pc, marco: vm }),
    por = D(gx, 2.9, 2.35, {
      tipo: 'porton',
      col: gc,
      mat: i % 4 === 1 ? 'madera' : 'liso',
      filas: 4,
      cols: i % 4 === 1 ? 1 : 4,
      marco: vm
    }),
    vx = (-w / 2 + px - 0.6) / 2 - 0.1,
    col = base;
  t.puerta = [px, d / 2 + 0.15];
  const zoc = [
      { h: 0.9, mat: 'ladrillo', col: '#ffffff' },
      { h: 0.55, mat: 'piedra', col: '#b8ab98' },
      { h: 0.35, col: tono(col, 0.62) }
    ][i % 3],
    lat = {
      s: [W(vx, 0.95, 1.7, 1.25, { postigos: post, cantero: i % 4 === 1, guarda: i % 3 === 0 && !post ? BLANCO : 0 }), puerta, por],
      e: [W(d * 0.22, 1.0, 1.1, 1.1, { reja: i % 5 === 0 ? HIERRO : 0 }), W(-d * 0.2, 1.0, 1.1, 1.1)],
      o: [W(-d * 0.24, 0.95, 1.4, 1.2, { postigos: post }), W(d * 0.2, 1.45, 0.7, 0.6)],
      n: [W(-w * 0.3, 0.95, 1.4, 1.2), D(w * 0.02, 0.9, 2.1, { col: '#8a8f8c', mat: 'liso', filas: 2 }), W(w * 0.3, 1.35, 0.9, 0.7)]
    };
  const mur = e === 3 ? { mat: 'ladrillo', col: '#ffffff' } : { col },
    M = { muro: mur, col: rojo };
  cuerpo(t, { w, d, h, zoc: e === 3 ? { h: 0.3, mat: 'hormigon', col: '#a8a297' } : zoc, ...mur, ...lat });
  if (e === 0) {
    dosAguas(t, w, d, h, rh, M);
    galeria(t, px, d / 2, 2.5, 1.15, 2.95, { col: rojo, poste: 'ladrillo' });
  } else if (e === 1) {
    // hastial al frente sobre la cochera
    dosAguas(t, w, d, h, rh, M);
    const a = 3.9,
      q = d / 2 + 0.5,
      rr = rh * 0.72;
    t.en(gx, 0, q - 1.2, PI / 2, () => dosAguas(t, 2.6, a, h - 0.05, rr, { ...M, al: 0.3, av: 0.32, canaleta: 0, ojo: 0 }));
    t.lado('s', w, d, () => {
      if (t.d) {
        t.torno(
          'liso',
          gx,
          h + rr * 0.36,
          0.15,
          [
            [0, 0],
            [0, 0]
          ],
          3
        );
      }
    });
    for (const s of [-1, 1]) t.caja(mur.mat || 'revoque', gx + s * 1.85, 0, d / 2 + 0.3, 0.3, h - 0.1, 0.6, { col: mur.col, sin: 'n' });
    t.caja('madera', gx, 2.5, d / 2 + 0.3, 3.5, 0.42, 0.5, { col: '#6e4d33', piso: 1 });
    galeria(t, px - 0.35, d / 2, 2.0, 1.0, 2.9, { col: rojo, mat: 'teja' });
  } else if (e === 2) {
    cuatroAguas(t, w, d, h, rh, { col: rojo });
    galeria(t, px, d / 2, 2.4, 1.15, 2.95, { col: rojo, poste: 'columna' });
  } else if (e === 3) {
    dosAguas(t, w, d, h, rh, { ...M, mat: 'pizarra', col: natural(b.roof || '#5d6f86', 0.35, 0.95), zinc: '#6d7476' });
    t.caja('hormigon', px, 2.55, d / 2 + 0.6, 2.6, 0.14, 1.2, { col: '#c8c2b5', piso: 1, fijo: 1 });
    t.tubo(
      'metal',
      [
        [px + 1.1, 0.1, d / 2 + 1.05],
        [px + 1.1, 2.55, d / 2 + 1.05]
      ],
      0.05,
      8,
      { col: OSCURO }
    );
    t.tubo(
      'metal',
      [
        [px + 0.9, 0.1, d / 2 + 1.05],
        [px + 0.9, 2.55, d / 2 + 1.05]
      ],
      0.05,
      8,
      { col: OSCURO }
    );
  } else if (e === 4) {
    // casa vieja de pueblo: frente alto con cornisa y techo de chapa atrás
    const H = h + 0.95;
    t.lado('s', w, d, () => {
      t.muro(w, H - h, [], { col, y0: h, pie: 1, tope: 1 });
      t.muro(w, H - h, [], { col, y0: h, pie: 1, tope: 1 });
    });
    t.poli(
      'revoque',
      [
        [w / 2, h, d / 2 - 0.28],
        [-w / 2, h, d / 2 - 0.28],
        [-w / 2, H, d / 2 - 0.28],
        [w / 2, H, d / 2 - 0.28]
      ],
      { col }
    );
    t.caja('hormigon', 0, H, d / 2 - 0.1, w + 0.1, 0.08, 0.5, { col: HUESO, piso: 1, fijo: 1 });
    for (const s of [1, -1])
      t.poli(
        'revoque',
        [
          [(s * w) / 2, h, d / 2 - (s > 0 ? 0 : 0.28)],
          [(s * w) / 2, h, d / 2 - (s > 0 ? 0.28 : 0)],
          [(s * w) / 2, H, d / 2 - (s > 0 ? 0.28 : 0)],
          [(s * w) / 2, H, d / 2 - (s > 0 ? 0 : 0.28)]
        ],
        { col }
      );
    const z = d / 2;
    t.cornisa(
      w,
      0.01,
      h + 0.15,
      [
        [0, 0],
        [0.05, 0.02],
        [0.08, 0.1],
        [0.2, 0.16],
        [0.24, 0.24],
        [0.24, 0.3],
        [0, 0.34]
      ],
      { z: z - 0.005, col: BLANCO, lados: 's' }
    );
    t.cornisa(
      w,
      0.01,
      0.0,
      [
        [0.05, 0],
        [0.05, 0.5],
        [0, 0.55]
      ],
      { z: z - 0.005, col: tono(col, 0.62), lados: 'x' }
    );
    if (t.d)
      for (const x of [-w / 2 + 0.2, px - 0.95, px + 0.95, w / 2 - 0.2])
        t.caja('liso', x, 0, z + 0.03, 0.32, h + 0.15, 0.1, { col: BLANCO, sin: 'n' });
    t.en(0, 0, -0.15, 0, () => unAgua(t, w - 0.1, d - 0.3, h - 0.05, 0.7, { al: 0, av: 0, col: '#9b9f9d', muro: { col } }));
  } else {
    // dos faldones a distinta altura, con ventiluces
    t.en(0, 0, -d * 0.14, 0, () => unAgua(t, w, d * 0.72, h, 1.15, { col: '#7d8584', al: 0.5, muro: mur }));
    t.en(0, 0, d * 0.36, PI, () => unAgua(t, w, d * 0.28, h, 0.75, { col: '#7d8584', al: 0.1, av: 0.25, muro: { ...mur } }));
    t.caja('madera', px, 2.55, d / 2 + 0.55, 2.8, 0.16, 1.1, { col: '#7a5839', piso: 1, fijo: 1 });
    for (const s of [-1.2, 1.2]) t.caja('madera', px + s, 0, d / 2 + 0.95, 0.14, 2.55, 0.14, { col: '#7a5839' });
  }
  if (e < 4) {
    chimenea(t, -w * 0.3, h + 0.5, -d * 0.2, rh + 0.55);
    if (i % 2) t.en(w * 0.22, h + rh * 0.42 + 0.16, d * 0.29, 0, () => solar(t, 0, 0.12, 0, 1.9, 1.1, 0), Math.atan2(rh, d / 2));
  }
  if (i % 3 !== 1)
    tanque(t, w * 0.28, h + (e === 4 ? 0.9 : e < 4 ? rh * 0.35 : 1.0), -d * 0.3, 0.5, ['#33506b', '#4a4f52', '#b9b3a4'][i % 3]);
  antena(t, -w * 0.1, h + (e < 4 ? rh : 1.2), -0.2, 1.7);
  patioCasa(t, w, d, h, { px, gx });
  if (b.pil) pileta(t, w / 2 + 2.6, -0.3, 2.9, 6);
};

const casaAlta = (t, b, o) => {
  // dos plantas
  const { w, d, i, px, gx } = medidas(b),
    h = 5.9,
    col = o.color ? lin(o.color) : lin(MUROS[(i * 3 + 1) % 8]),
    rojo = natural(b.roof || '#8c4a34', 0.62, 0.92),
    k = i % 3,
    mc = k === 1 ? '#5a4636' : BLANCO,
    alta = k === 1 ? { mat: 'ladrillo', col: '#ffffff' } : { col },
    m2 = { marco: mc, guarda: k === 1 ? 0 : BLANCO, postigos: k === 2 ? PUERTAS[i % 6] : 0 };
  t.puerta = [px, d / 2 + 0.15];
  cuerpo(t, {
    w,
    d,
    h: 3,
    ...(k === 1 ? { col } : alta),
    zoc: { h: 0.5, mat: 'piedra', col: '#b8ab98' },
    tope: 1,
    s: [
      V(-4.6, 0.8, 2, 1.5, { marco: mc, reja: k === 0 ? HIERRO : 0 }),
      V(-2.1, 0.8, 1.1, 1.5, { marco: mc }),
      D(px, 1.2, 2.35, { col: PUERTAS[(i + 2) % 6], marco: mc }),
      V(1.9, 0.8, 1.1, 1.5, { marco: mc }),
      D(gx, 2.9, 2.35, { tipo: 'porton', col: '#6f5138', filas: 5, marco: mc })
    ],
    e: [V(-2.6, 0.9, 1.4, 1.3, m2), V(2.4, 0.9, 1.4, 1.3, m2)],
    o: [V(-2.4, 0.9, 1.4, 1.3, m2), V(2.2, 1.4, 0.8, 0.7, { marco: mc })],
    n: [D(-3.6, 2.6, 2.2, { tipo: 'vidrio', piso: 0, marco: mc }), V(1.4, 1.1, 1.4, 1.1, m2), V(4.6, 1.1, 1, 1.1, m2)]
  });
  cuerpo(t, {
    w,
    d,
    h: h - 3,
    y: 3,
    ...alta,
    pie: 1,
    s: [
      V(-4.6, 0.75, 1.5, 1.4, m2),
      D(-0.95 + 0.0, 2.4, 2.15, { tipo: 'vidrio', piso: 0, marco: mc }),
      V(2.2, 0.75, 0.9, 1.4, m2),
      V(4.7, 0.75, 1.5, 1.4, m2)
    ],
    e: [V(-2.4, 0.8, 1.3, 1.3, m2), V(2.2, 0.8, 1.3, 1.3, m2)],
    o: [V(-2.4, 0.8, 1.3, 1.3, m2), V(2.2, 1.2, 0.8, 0.8, { marco: mc })],
    n: [V(-4.4, 0.8, 1.4, 1.3, m2), V(0, 1.2, 0.8, 0.8, { marco: mc }), V(4.4, 0.8, 1.4, 1.3, m2)]
  });
  t.cornisa(
    w,
    d,
    2.95,
    [
      [0, 0],
      [0.07, 0.04],
      [0.07, 0.18],
      [0, 0.24]
    ],
    { col: BLANCO }
  );
  t.caja('hormigon', -0.95, 2.82, d / 2 + 0.65, 3.6, 0.18, 1.3, { col: '#cfc8ba', piso: 1, fijo: 1 });
  t.en(0, 3, d / 2 + 1.24, 0, () => baranda(t, -2.7, 0.8, 0, 0));
  for (const s of [-2.72, 0.82]) t.en(s, 3, d / 2 + 0.62, PI / 2, () => baranda(t, -0.62, 0.62, 0, 0));
  for (const s of [-2.6, 0.7])
    t.caja(k === 1 ? 'madera' : 'liso', s, 0, d / 2 + 1.15, 0.2, 2.82, 0.2, { col: k === 1 ? '#6e4d33' : BLANCO });
  if (k === 2) cuatroAguas(t, w, d, h, 2.2, { col: rojo, al: 0.6 });
  else dosAguas(t, w, d, h, 2.5, { col: rojo, muro: alta, al: 0.6 });
  if (k === 0)
    t.en(3.6, 0, d / 2 - 0.3, PI / 2, () => {
      dosAguas(t, 1.6, 3.6, h - 0.1, 1.35, { col: rojo, muro: alta, al: 0.3, av: 0.25, canaleta: 0, ojo: 0 });
    });
  chimenea(t, -w * 0.32, h + 0.4, -d * 0.2, 2.7, { mat: k === 2 ? 'revoque' : 'ladrillo', col: k === 2 ? col : undefined, s: 0.75 });
  tanque(t, w * 0.24, h + 0.75, -d * 0.3, 0.55, '#b9b3a4');
  antena(t, 0.6, h + 2.2, -0.3, 1.6);
  patioCasa(t, w, d, h, { px, gx });
  if (i % 2)
    t.en(
      -1.4,
      h + 1.12,
      d * 0.27,
      0,
      () => {
        for (const s of [0, 1.8]) solar(t, s, 0.1, 0, 1.7, 1.1, 0);
      },
      Math.atan2(k === 2 ? 2.2 : 2.5, d / 2)
    );
  if (b.pil) pileta(t, w / 2 + 2.6, -0.3, 2.9, 6);
};
const casaBaja = (t, b, o) => {
  // de material sin terminar: bloque a la vista a los costados, frente revocado a medias, chapa y hierros en espera
  const { w, d, i, px, gx } = medidas(b),
    h = 2.75,
    col = o.color ? lin(o.color) : natural(b.wall || '#d5c0a6', 0.8),
    lad = { mat: 'bloque', col: i % 2 ? '#c08463' : '#b5b2aa' },
    mc = i % 2 ? '#8b8f8e' : BLANCO,
    rj = i % 3 === 0 ? '#e0ddd2' : HIERRO;
  t.puerta = [px, d / 2 + 0.15];
  cuerpo(t, {
    w,
    d,
    h,
    ...lad,
    ms: i % 3 === 1 ? {} : { mat: 'revoque', col, zoc: { h: 0.4, col: tono(col, 0.6) } },
    s: [
      V(-w * 0.29, 0.95, 1.4, 1.15, { marco: mc, reja: rj }),
      D(px, 0.95, 2.1, { col: ['#6d7a78', '#5b4632', '#7b3a30'][i % 3], mat: i % 3 === 1 ? 'madera' : 'liso', marco: mc }),
      D(gx, 2.8, 2.3, { tipo: 'enrollar', col: '#8f999a', marco: '#7b8283' })
    ],
    e: [V(1.8, 1, 1.1, 1, { marco: mc, reja: rj })],
    o: [V(-1.6, 1, 1.1, 1, { marco: mc }), V(1.6, 1.4, 0.6, 0.5, { marco: mc })],
    n: [V(-2.4, 1, 1.2, 1, { marco: mc }), D(1.4, 0.85, 2, { col: '#7d8583', mat: 'liso' })]
  });
  t.cornisa(
    w,
    d,
    h - 0.28,
    [
      [0, 0],
      [0.025, 0],
      [0.025, 0.28],
      [0, 0.28]
    ],
    { mat: 'hormigon', col: '#aaa69c' }
  );
  if (i % 2) {
    azotea(t, w, d, h, { p: 0.35, mat: 'bloque', col: lad.col, piso: 'hormigon', cpiso: '#a5a197' });
    for (const [x, z] of [
      [-w / 2 + 0.2, d / 2 - 0.2],
      [w / 2 - 0.2, d / 2 - 0.2],
      [0.3, d / 2 - 0.2],
      [-w / 2 + 0.2, -d / 2 + 0.2],
      [w / 2 - 0.2, -d / 2 + 0.2]
    ]) {
      t.caja('hormigon', x, h + 0.3, z, 0.26, 0.35, 0.26, { col: '#a5a197' });
      for (const a of [-0.07, 0.07])
        for (const e of [-0.07, 0.07])
          t.tubo(
            'metal',
            [
              [x + a, h + 0.6, z + e],
              [x + a * 1.2, h + 1.25, z + e]
            ],
            0.009,
            3,
            { col: '#7a4a35' }
          );
    }
    t.caja('bloque', -w * 0.2, h + 0.05, -d * 0.22, 2.6, 1.0, 2, { col: lad.col, fijo: 1 });
    t.caja('hormigon', -w * 0.2, h + 1.05, -d * 0.22, 2.8, 0.12, 2.2, { col: '#a5a197', piso: 1 });
    tanque(t, -w * 0.2, h + 1.17, -d * 0.22, 0.6, '#33506b');
    if (t.d) {
      const z = 1.2,
        K = ['#b9c4cc', '#a5564a', '#d9cda8', '#6d8597'];
      for (const x of [0.8, 3.8])
        t.tubo(
          'metal',
          [
            [x, h, z],
            [x, h + 1.7, z]
          ],
          0.02,
          4,
          { col: GRIS }
        );
      t.tubo(
        'metal',
        [
          [0.8, h + 1.65, z],
          [3.8, h + 1.65, z]
        ],
        0.008,
        3,
        { col: '#d9d6cc' }
      );
      for (let j = 0; j < 4; j++)
        t.poli(
          'tela',
          [
            [1.05 + j * 0.66, h + 0.85, z + 0.03],
            [1.55 + j * 0.66, h + 0.85, z + 0.05],
            [1.55 + j * 0.66, h + 1.64, z],
            [1.05 + j * 0.66, h + 1.64, z]
          ],
          { col: K[j] }
        );
    }
  } else {
    unAgua(t, w, d, h, 0.85, { col: '#a3a7a4', muro: lad });
    if (t.d)
      for (let j = 0; j < 6; j++)
        t.caja(j % 2 ? 'ladrillo' : 'bloque', t.entre(-3.5, 3.5), h + 0.5 + 0.05 * j, t.entre(-1.5, 0), 0.3, 0.12, 0.2, { col: '#b9a898' });
    t.caja('hormigon', w * 0.28, h, -d * 0.36, 1.4, 1.35, 1.2, { col: '#aaa69c', fijo: 1 });
    tanque(t, w * 0.28, h + 1.35, -d * 0.36, 0.52, '#33506b');
  }
  t.caja('chapa', px, 2.3, d / 2 + 0.5, 1.7, 0.05, 1, { col: '#9aa0a0', piso: 1 });
  antena(t, 1.4, h + 0.6, 0, 1.6);
  patioCasa(t, w, d, h, { px, gx });
};
const casaCampo = (t, b, o) => {
  // casa de campo: techo de chapa a cuatro aguas y galería a todo el frente
  const { w, d, i, px, gx } = medidas(b),
    h = 3.2,
    col = o.color ? lin(o.color) : lin(['#e0d6c0', '#d8b9a4', '#dcd9cc'][i % 3]),
    tc = ['#7d3f34', '#6f7a78', '#8a8f8c'][i % 3],
    verde = ['#3f5a4a', '#5a3d2b', '#3b4d61'][i % 3],
    v = { marco: BLANCO, postigos: verde };
  t.puerta = [px, d / 2 + 0.15];
  cuerpo(t, {
    w,
    d,
    h,
    col,
    zoc: { h: 0.7, col: tono(col, 0.66) },
    s: [
      V(-3.2, 0.7, 1.1, 1.75, v),
      D(px, 1.1, 2.45, { col: verde, marco: BLANCO, hojas: 2 }),
      D(gx, 2.9, 2.4, { tipo: 'porton', col: '#7a5b3f', filas: 1, cols: 3, giro: 0 })
    ],
    e: [V(-2, 0.7, 1.1, 1.6, v), V(2, 0.7, 1.1, 1.6, v)],
    o: [V(-2, 0.7, 1.1, 1.6, v), V(2, 0.7, 1.1, 1.6, v)],
    n: [V(-3, 0.7, 1.1, 1.6, v), D(0.4, 1, 2.3, { col: verde }), V(3.2, 0.7, 1.1, 1.6, v)]
  });
  cuatroAguas(t, w, d, h, 1.7, { mat: 'chapa', col: tc, al: 0.35 });
  const s = 1.15,
    x0 = -w / 2,
    x1 = gx - 1.6;
  galeria(t, (x0 + x1) / 2, d / 2 + 0.02, x1 - x0, s, 3.05, { mat: 'chapa', col: tc, n: 4, c: 0.35, cposte: BLANCO });
  t.caja('losa', (x0 + x1) / 2, 0, d / 2 + 0.6, x1 - x0, 0.13, 1.2, { col: '#a65e45' });
  chimenea(t, -w * 0.28, h + 0.5, -0.6, 1.9);
  maceta(t, -1.4, 0.13, d / 2 + 0.7, 0.22);
  maceta(t, 1.35, 0.13, d / 2 + 0.8, 0.2);
  {
    const x = w / 2 + 1.2,
      z = -d / 2 + 0.6;
    for (const a of [-0.55, 0.55])
      for (const e of [-0.55, 0.55]) t.viga('metal', [x + a * 1.2, 0, z + e * 1.2], [x + a, 3.9, z + e], 0.08, 0.08, { col: '#7f8688' });
    t.caja('madera', x, 3.9, z, 1.5, 0.08, 1.5, { col: '#8a6a4a', piso: 1 });
    tanque(t, x, 3.98, z, 0.62, '#b9b3a4');
    t.tubo(
      'metal',
      [
        [x, 0, z],
        [x, 4, z]
      ],
      0.04,
      5,
      { col: '#8a9092' }
    );
  }
  if (t.d) {
    t.lado('o', w, d, () => {
      for (let j = 0; j < 5; j++)
        for (let k = 0; k < 9 - j; k++)
          t.tubo(
            'madera',
            [
              [-1.2 + k * 0.16 + j * 0.08, 0.08 + j * 0.14, 0.1],
              [-1.2 + k * 0.16 + j * 0.08, 0.08 + j * 0.14, 0.6]
            ],
            0.075,
            5,
            { col: '#a5825c' }
          );
    });
    patioCasa(t, w, d, h, { px, gx });
  }
};
const casaQuinta = (t, b, o) => {
  // de barrio cerrado: dos volúmenes blancos corridos, madera, ventanales, pérgola y pileta
  const { w, d, i, px, gx } = medidas(b),
    h = 3.1,
    wh = o.color ? lin(o.color) : lin(['#e8e5dd', '#e0dbcf', '#e6e4df', '#dcd6c9'][i % 4]),
    md = ['#9a6f49', '#7f5f45', '#a77f57', '#74604e'][i % 4],
    neg = '#33383b',
    mm = { marco: neg, mmat: 'metal', g: 0.05 };
  t.puerta = [px, d / 2 + 0.15];
  cuerpo(t, {
    w,
    d,
    h,
    col: wh,
    pie: 0.9,
    s: [
      V(-w / 2 + 3, 0.08, 4.6, 2.65, { ...mm, hojas: 4, alf: 0 }),
      D(px, 1.3, 2.6, { col: md, marco: neg, filas: 1 }),
      V(px + 1.35, 0.1, 0.5, 2.6, { ...mm, hojas: 1, alf: 0 }),
      V(3.6, 1.7, 2, 0.8, { ...mm, hojas: 2 }),
      D(gx, 2.9, 2.5, { tipo: 'porton', col: '#4c5457', mat: 'liso', filas: 5, marco: neg })
    ],
    e: [V(2.6, 0.1, 3.4, 2.6, { ...mm, hojas: 3, alf: 0 }), V(-2.4, 0.1, 3, 2.6, { ...mm, hojas: 3, alf: 0 })],
    o: [V(-2, 0.9, 1.6, 1.4, mm), V(2.4, 0.9, 1.6, 1.4, mm)],
    n: [V(-4.6, 0.1, 4.8, 2.5, { ...mm, hojas: 4, alf: 0 }), V(2.8, 1, 2.4, 1.3, mm)]
  });
  azotea(t, w + 0.7, d + 0.5, h, { p: 0.28, mat: 'revoque', col: wh, piso: 'grava', cpiso: '#cfc9bc', cop: '#5d6467' });
  t.poli(
    'hormigon',
    [
      [-w / 2 - 0.35, h, -d / 2 - 0.25],
      [w / 2 + 0.35, h, -d / 2 - 0.25],
      [w / 2 + 0.35, h, d / 2 + 0.25],
      [-w / 2 - 0.35, h, d / 2 + 0.25]
    ],
    { col: '#c9c4b8', f: 0.7 }
  );
  const W = w * 0.6,
    E = d - 2.2,
    X = -w / 2 + W / 2 + 0.9,
    Z = -0.3,
    y = h + 0.04;
  cuerpo(t, {
    w: W,
    d: E,
    h: 2.95,
    y,
    x: X,
    z: Z,
    mat: 'madera',
    col: md,
    pie: 0.9,
    giro: 0,
    s: [
      V(-2.9, 0.25, 3.4, 2.3, { ...mm, hojas: 3, alf: 0 }),
      V(1.6, 0.25, 2.4, 2.3, { ...mm, hojas: 2, alf: 0 }),
      V(4.2, 0.25, 0.7, 2.3, { ...mm, hojas: 1, alf: 0 })
    ],
    e: [V(0, 0.5, 3.4, 1.9, { ...mm, hojas: 3 })],
    o: [V(1, 0.6, 2, 1.6, mm)],
    n: [V(-3, 0.9, 1.8, 1.2, mm), V(2.4, 0.9, 1.8, 1.2, mm)]
  });
  azotea(t, W + 0.8, E + 1, y + 2.95, { x: X, z: Z + 0.1, p: 0.24, col: wh, piso: 'grava', cpiso: '#cfc9bc', cop: '#5d6467' });
  t.poli(
    'madera',
    [
      [X - W / 2 - 0.4, y + 2.95, Z - E / 2 - 0.4],
      [X + W / 2 + 0.4, y + 2.95, Z - E / 2 - 0.4],
      [X + W / 2 + 0.4, y + 2.95, Z + E / 2 + 0.6],
      [X - W / 2 - 0.4, y + 2.95, Z + E / 2 + 0.6]
    ],
    { col: '#a98560', f: 0.65 }
  );
  t.en(0, y + 0.28, d / 2 + 0.12, 0, () => baranda(t, X - W / 2, X + W / 2, 0, 0, { h: 0.8, paso: 0.3 }));
  t.caja('hormigon', px + 0.4, 2.75, d / 2 + 0.75, 4, 0.16, 1.3, { col: '#5d6467', piso: 1, fijo: 1 });
  t.caja('metal', px + 2.25, 0, d / 2 + 1.25, 0.1, 2.75, 0.1, { col: neg });
  t.caja('piedra', -0.0 + px - 1.15, 0, d / 2 + 0.2, 0.5, 3.4, 0.5, { col: '#b3a793', fijo: 1 });
  for (let j = 0; j < 6; j++)
    t.en(w * 0.36 + ((j % 3) - 1) * 1.75, h + 0.32, -2.6 + floor(j / 3) * 2.6, 0, () => solar(t, 0, 0, 0, 1.65, 1.9, 0.28));
  equipo(t, w * 0.4, h + 0.05, -d / 2 + 1, 1.1, 0.8, 0.8);
  if (t.d) {
    cantero(t, -w / 2 + 3, 0, d / 2 + 0.55, 5, 0.7, '#6b7072', ['#5f7a45', '#7b9355', '#8a6f8e', '#6d8a4a']);
    t.caja('hormigon', px, 0, d / 2 + 0.8, 2, 0.08, 1.5, { col: '#c4beb1' });
    t.caja('hormigon', gx, 0, d / 2 + 0.4, 3.1, 0.05, 0.8, { col: '#b1aca1' });
    t.lado('s', w, d, () => {
      for (const x of [px + 0.85, gx - 1.7]) {
        t.caja('metal', x, 1.8, 0.06, 0.09, 0.3, 0.1, { col: neg });
        t.caja('lampara', x, 1.77, 0.06, 0.07, 0.03, 0.08, { col: '#f4eedd', piso: 1 });
      }
    });
  }
  pileta(t, w / 2 + 3.5, 0.1 - 0.7, 3.2, 7.2);
};
const casaVilla = (t, b, o) => {
  // casilla: ladrillo sin revocar, madera o bloque, chapa con piedras encima. Con o.urbanizada queda revocada y pintada
  const { w, d, i } = medidas(b),
    h = 2.35,
    ok = o.urbanizada,
    k = i % 3,
    sur = b.y < 22.98,
    mu = ok
      ? { mat: 'revoque', col: natural(['#f1d9a8', '#cfe0df', '#f0cfc0', '#dfe3c4', '#e9dcc8', '#d5dcea'][i % 6], 0.8) }
      : [
          { mat: 'bloque', col: '#bd7a58' },
          { mat: 'madera', col: '#8f7354' },
          { mat: 'bloque', col: '#b0aea6' }
        ][k],
    mc = ok ? BLANCO : ['#6b5138', '#7d8485', '#6b5138'][k],
    pc = ['#58705c', '#66503a', '#4d6a80'][k],
    px = (0.45 - 0.5) * w,
    rj = i % 2 ? '#d8d4c8' : 0;
  const P = q => D(q, 0.85, 1.95, { col: pc, mat: k === 1 ? 'madera' : 'liso', marco: mc, filas: 2 }),
    v = (x, a = 1, c = 0.9) => V(x, 1, a, c, { marco: mc, reja: rj, g: 0.05, alf: ok ? HUESO : '#8d8576' });
  t.puerta = sur ? [px, d / 2 + 0.3] : [w / 2 + 0.35, 0];
  cuerpo(t, {
    w,
    d,
    h,
    ...mu,
    s: sur ? [v(-w * 0.35), P(px), v(w * 0.3)] : [v(-w * 0.3), v(w * 0.06, 0.9), v(w * 0.35)],
    e: sur ? [v(-0.6)] : [P(0), v(2, 0.7)],
    o: [v(0.8, 0.8)],
    n: [v(-1.5, 0.7, 0.6)]
  });
  if (!ok && k !== 1)
    for (const s of [-1, 1])
      for (const z of [-1, 1]) t.caja('hormigon', s * (w / 2 - 0.08), 0, z * (d / 2 - 0.08), 0.22, h, 0.22, { col: '#a19d93', sin: 't' });
  if (!ok && k === 0)
    t.lado('s', w, d, () =>
      t.poli(
        'revoque',
        [
          [px + 0.5, 0, 0.012],
          [w / 2 - 0.2, 0, 0.012],
          [w / 2 - 0.5, 1.2, 0.012],
          [w * 0.2, 1.7, 0.012],
          [px + 0.6, 1.5, 0.012]
        ],
        { col: '#b5aea0' }
      )
    );
  const tc = ok ? '#8b9699' : ['#8f9490', '#93705a', '#858d8e'][i % 3];
  unAgua(t, w, d, h, 0.55, { col: tc, muro: mu, av: 0.3, al: 0.45, g: 0.04 });
  const Y = z => h + (0.55 * (d / 2 - z)) / d + 0.05,
    rx = Math.atan2(0.55, d);
  if (!ok) {
    const u = -w / 2 + 0.9 + k * 1.5;
    t.en(u + 1, Y(-0.6), -0.6, 0, () => t.caja('chapa', 0, 0, 0, 2.4, 0.03, 2.6, { col: ['#6d8b96', '#a5835a', '#b9b4a6'][k] }), rx);
    if (t.d) {
      for (const [x, z] of [
        [-2.4, 1.6],
        [0.8, -0.6],
        [2.6, 1.4],
        [-1, 2.2],
        [3, -2]
      ])
        t.caja('ladrillo', x, Y(z), z, 0.3, 0.14, 0.22, { col: '#c9b8a8' });
      t.en(
        -2.6,
        Y(-1.4),
        -1.4,
        0,
        () =>
          t.torno(
            'liso',
            0,
            0,
            0,
            [
              [0.2, 0],
              [0.33, 0.03],
              [0.33, 0.14],
              [0.2, 0.18],
              [0.19, 0.02]
            ],
            12,
            { col: '#26282a' }
          ),
        rx
      );
    }
  }
  tanque(t, w / 2 - 1.4, Y(-d / 2 + 1.1) - 0.1, -d / 2 + 1.1, 0.48, ok ? '#cfcabd' : '#33506b');
  if (!t.d) return;
  const x = -w / 2 - 0.7;
  for (const z of [d / 2 + 0.8, -d / 2 + 0.5])
    t.tubo(
      'madera',
      [
        [x, 0, z],
        [x + 0.05, 2.1, z]
      ],
      0.045,
      5,
      { col: '#7d6952' }
    );
  t.tubo(
    'liso',
    [
      [x + 0.05, 2, d / 2 + 0.8],
      [x + 0.05, 1.85, 0],
      [x + 0.05, 2, -d / 2 + 0.5]
    ],
    0.008,
    3,
    { col: '#d8d4c8' }
  );
  for (let j = 0; j < 6; j++) {
    const z = d / 2 + 0.2 - j * 0.85,
      c = t.uno(['#a84a3c', '#d9d4c4', '#4a6f96', '#c79a45', '#7d5a70', '#5f7d66']),
      a = t.entre(0.45, 0.75),
      y = 1.93 - 0.08 * sin((j / 5) * PI);
    t.poli(
      'tela',
      [
        [x + 0.04, y - a, z],
        [x + 0.1, y - a, z - 0.5],
        [x + 0.05, y, z - 0.5],
        [x + 0.05, y, z]
      ],
      { col: c }
    );
  }
  t.caja('madera', w * 0.1, 0, d / 2 + 0.5, 0.9, 0.4, 0.4, { col: '#9b7c58' });
  maceta(t, w * 0.1 + 0.7, 0, d / 2 + 0.45, 0.16, '#cfcabd');
  if (!ok && t.d) {
    t.caja('bloque', w / 2 + 0.5, 0, -1.6, 0.8, 0.75, 1.2, { col: '#bd7a58' });
    t.tubo(
      'metal',
      [
        [w / 2 - 0.2, 0, -d / 2 - 0.1],
        [w / 2 - 0.2, h + 1.4, -d / 2 - 0.1]
      ],
      0.03,
      5,
      { col: '#8a9092' }
    );
  }
  antena(t, -w * 0.2, h + 0.4, -0.4, 1.4);
  t.cil('chapa', -w / 2 + 0.5, 0, d / 2 + 0.6, 0.29, 0.85, 12, { col: '#46708a' });
};

// ───── casa en obra: sube a medida que se paga. f va de 0 a 1 ─────
const obraCasa = (t, b, f) => {
  const { w, d, i, px, gx } = medidas(b),
    h = b.k === 'villa' ? 2.35 : 3,
    dos = b.k === 'alto' || b.k === 'country',
    H = dos ? 5.9 : h,
    R = (a, c) => max(0, min(1, (f - a) / (c - a))),
    lad = { mat: b.k === 'country' ? 'bloque' : 'ladrillo', col: b.k === 'country' ? '#b5b2aa' : '#ffffff' },
    HO = '#b1ada3',
    MA = '#b08a5a';
  t.puerta = [px, d / 2 + 0.3];
  t.poli(
    'tierra',
    [
      [-w / 2 - 1, 0.03, d / 2 + 1.6],
      [w / 2 + 1, 0.03, d / 2 + 1.6],
      [w / 2 + 1, 0.03, -d / 2 - 0.8],
      [-w / 2 - 1, 0.03, -d / 2 - 0.8]
    ],
    { col: '#b9a486' }
  );
  if (f < 0.1) {
    for (const z of [-d / 2, d / 2, 0]) t.caja('tierra', 0, 0, z, w + 0.6, 0.28, 0.5, { col: '#8a7458', fijo: 1 });
    for (const x of [-w / 2, w / 2, 0.5]) t.caja('tierra', x, 0, 0, 0.5, 0.28, d + 0.6, { col: '#8a7458', fijo: 1 });
  } else t.caja('hormigon', 0, 0, 0, w + 0.2, 0.18, d + 0.2, { col: HO, fijo: 1 });
  const alt = (H + 0.4) * R(0.1, 0.62),
    xs = [-w / 2 + 0.13, -w / 6, w / 6 + 0.4, w / 2 - 0.13],
    zs = [-d / 2 + 0.13, d / 2 - 0.13],
    hc = R(0.08, 0.3) * H;
  if (f >= 0.1)
    for (const x of xs)
      for (const z of zs) {
        t.caja('hormigon', x, 0.18, z, 0.26, max(0.4, hc), 0.26, { col: HO, fijo: 1 });
        if (f < 0.62)
          for (const a of [-0.07, 0.07])
            for (const e of [-0.07, 0.07])
              t.tubo(
                'metal',
                [
                  [x + a, hc, z + e],
                  [x + a, hc + 0.75, z + e]
                ],
                0.008,
                3,
                { col: '#7a4a35' }
              );
      }
  const rev = R(0.88, 1) > 0.4 ? { mat: 'revoque', col: '#bdb7a9' } : lad,
    piso = (y, hh, S, E, O, N) => {
      if (hh < 0.15) return;
      const corta = L => L.filter(q => q[1] < hh - 0.1).map(q => ({ x: q[0], y: q[1], w: q[2], h: min(q[3], hh - q[1]), prof: 0.2 })),
        muro = (k, L) =>
          t.lado(
            k,
            w,
            d,
            () => {
              t.muro(k === 's' || k === 'n' ? w : d, hh, corta(L), { ...(k === 's' ? rev : lad), pie: 0.9, tope: 1 });
              if (t.d)
                for (const q of L)
                  if (hh > q[1] + q[3] + 0.2) t.caja('hormigon', q[0], q[1] + q[3], 0.01, q[2] + 0.5, 0.18, 0.04, { col: HO });
            },
            y + 0.18
          );
      muro('s', S);
      muro('e', E);
      muro('o', O);
      muro('n', N);
      for (const k of ['s', 'n', 'e', 'o']) {
        const L = k === 's' || k === 'n' ? w : d;
        t.lado(
          k,
          w,
          d,
          () => {
            t.poli(
              'ladrillo',
              [
                [-L / 2, hh, 0],
                [L / 2, hh, 0],
                [L / 2, hh, -0.2],
                [-L / 2, hh, -0.2]
              ],
              { col: '#d8cfc4' }
            );
            t.en(0, 0, -0.2, PI, () =>
              t.muro(
                L - 0.4,
                hh,
                corta({ s: S, e: E, o: O, n: N }[k]).map(q => ({ ...q, x: -q.x, prof: 0 })),
                { ...lad, pie: 0.85, tope: 1 }
              )
            );
          },
          y + 0.18
        );
      }
    };
  const vs = [
      [(-w / 2 + px) / 2 - 0.2, 0.95, 1.6, 1.25],
      [px, 0, 1, 2.2],
      [gx, 0, 2.9, 2.35]
    ],
    lat = [
      [-d * 0.22, 1, 1.2, 1.2],
      [d * 0.22, 1, 1.2, 1.2]
    ];
  piso(0, min(alt, h - 0.2), vs, lat, lat, [
    [-w * 0.28, 1, 1.4, 1.2],
    [w * 0.2, 0, 0.9, 2.1]
  ]);
  if (dos && alt > 3) {
    t.caja('hormigon', 0, 2.95, 0, w + 0.1, 0.2, d + 0.1, { col: HO, fijo: 1, piso: 1 });
    piso(
      2.97,
      min(alt - 3, 2.6),
      [
        [-w * 0.33, 0.8, 1.5, 1.4],
        [0, 0.8, 1.5, 1.4],
        [w * 0.33, 0.8, 1.5, 1.4]
      ],
      lat,
      lat,
      lat
    );
  }
  if (f > 0.62) {
    if (b.k === 'country' || b.k === 'villa' || b.k === 'bajo') {
      t.caja('hormigon', 0, H, 0, w + 0.5, 0.2, d + 0.5, { col: HO, fijo: 1, piso: 1 });
    } else {
      const rh = 2.1,
        m = rh / (d / 2),
        E = d / 2 + 0.45;
      t.cornisa(
        w,
        d,
        H - 0.1,
        [
          [0, 0],
          [0.03, 0],
          [0.03, 0.28],
          [0, 0.28]
        ],
        { mat: 'hormigon', col: HO }
      );
      const n = round(w / 0.8);
      if (f < 0.97)
        for (let j = 0; j <= n; j++)
          for (const s of [-1, 1]) {
            const x = -w / 2 + (w * j) / n;
            t.viga('madera', [x, H - m * 0.45 + 0.15, s * E], [x, H + rh + 0.1, 0], 0.07, 0.15, { col: MA });
          }
      t.viga('madera', [-w / 2 - 0.3, H + rh + 0.1, 0], [w / 2 + 0.3, H + rh + 0.1, 0], 0.08, 0.18, { col: MA, fijo: 1 });
      const q = R(0.72, 0.95),
        L = (w + 0.6) * q;
      if (q > 0.02)
        for (const s of [0, PI])
          t.en(0, 0, 0, s, () => {
            const a = s ? w / 2 + 0.3 - L : -w / 2 - 0.3;
            t.poli(
              'teja',
              [
                [a, H - m * 0.45 + 0.28, E],
                [a + L, H - m * 0.45 + 0.28, E],
                [a + L, H + rh + 0.24, 0],
                [a, H + rh + 0.24, 0]
              ],
              { col: natural(b.roof || TEJA[0], 0.62, 0.92) }
            );
            t.poli(
              'madera',
              [
                [a, H + rh + 0.2, 0],
                [a + L, H + rh + 0.2, 0],
                [a + L, H - m * 0.45 + 0.24, E],
                [a, H - m * 0.45 + 0.24, E]
              ],
              { col: MA, f: 0.6 }
            );
            puntas(t, a, a + L, H - m * 0.45 + 0.28, E + 0.01, natural(b.roof || TEJA[0], 0.62, 0.92));
          });
      for (const k of ['e', 'o'])
        t.lado(
          k,
          w,
          d,
          () =>
            t.poli(
              lad.mat,
              [
                [(-d / 2) * 0.96, 0, -0.02],
                [(d / 2) * 0.96, 0, -0.02],
                [0, rh * 0.96, -0.02]
              ],
              { col: lad.col }
            ),
          H + 0.1
        );
    }
  }
  if (f > 0.2 && f < 0.97 && t.d) {
    const z0 = d / 2 + 0.35,
      z1 = d / 2 + 1.2,
      n = 4,
      tope = min(H + 1, max(2.2, alt + 1.2));
    for (let j = 0; j <= n; j++)
      for (const z of [z0, z1])
        t.tubo(
          'metal',
          [
            [-w / 2 + (w * j) / n, 0, z],
            [-w / 2 + (w * j) / n, tope, z]
          ],
          0.025,
          5,
          { col: '#b08a35' }
        );
    for (let y = 1.7; y < tope; y += 1.9) {
      for (const z of [z0, z1])
        t.tubo(
          'metal',
          [
            [-w / 2, y, z],
            [w / 2, y, z]
          ],
          0.022,
          4,
          { col: '#b08a35' }
        );
      for (const e of [0, 0.28, 0.56]) t.caja('madera', 0, y + 0.03, z0 + 0.14 + e, w + 0.3, 0.04, 0.26, { col: MA, piso: 1 });
      t.tubo(
        'metal',
        [
          [-w / 2, y + 0.95, z1],
          [w / 2, y + 0.95, z1]
        ],
        0.02,
        4,
        { col: '#b08a35' }
      );
    }
    for (const j of [0, 2])
      t.tubo(
        'metal',
        [
          [-w / 2 + (w * j) / n, 0.1, z1],
          [-w / 2 + (w * (j + 1)) / n, tope - 0.3, z1]
        ],
        0.02,
        4,
        { col: '#b08a35' }
      );
  }
  montana(t, 'arena', w / 2 + 1.3, d / 2 - 0.4, 1.15, 0.95, '#e6d9bd');
  montana(t, 'grava', w / 2 + 1.3, d / 2 - 3, 1, 0.8, '#cfccc4');
  if (f < 0.9) {
    pallet(t, -w / 2 - 0.9, 0, d / 2 - 0.5, 1.1, 1.0 * (1 - f * 0.6), 1.1, 'ladrillo', '#ffffff', 0.1);
    pallet(t, -w / 2 - 0.9, 0, d / 2 - 2.2, 1, 0.55, 0.8, 'hormigon', '#cfccc4', -0.1);
  }
  if (t.d) {
    t.en(w / 2 + 0.9, 0, d / 2 + 1.1, 0.5, () => {
      t.en(
        0,
        0.85,
        0,
        0,
        () =>
          t.torno(
            'metal',
            0,
            0,
            0,
            [
              [0.16, -0.35],
              [0.38, -0.1],
              [0.38, 0.15],
              [0.2, 0.5],
              [0.22, 0.52],
              [0.17, 0.3]
            ],
            12,
            { col: '#b5552f' }
          ),
        0,
        0.5
      );
      for (const s of [-0.35, 0.35]) {
        t.viga('metal', [-0.35, 0, s], [0, 0.8, s], 0.05, 0.05, { col: '#3b4042' });
        t.viga('metal', [0.35, 0, s], [0, 0.8, s], 0.05, 0.05, { col: '#3b4042' });
      }
    });
    for (let j = 0; j < 7; j++) t.caja('madera', -w * 0.2, 0.05 + j * 0.05, d / 2 + 1.7 + (j % 3) * 0.04, 3, 0.045, 0.2, { col: MA });
    t.lado('s', w, d, () => {
      t.caja('madera', -w / 2 + 1, 0.6, 1.75, 1.7, 0.9, 0.04, { col: '#d9d2bf' });
      t.letras('OBRA', -w / 2 + 1, 0.85, 1.775, 0.38, '#8a3b2e');
      for (const s of [-0.7, 0.7]) t.caja('madera', -w / 2 + 1 + s, 0, 1.72, 0.07, 1.5, 0.05, { col: MA });
    });
  }
};
const loteLibre = (t, b) => {
  const w = b.w * METROS,
    d = b.d * METROS,
    P = [
      [-w / 2, -d / 2],
      [w / 2, -d / 2],
      [w / 2, d / 2],
      [-w / 2, d / 2]
    ];
  t.poli(
    'pasto',
    [
      [-w / 2, 0.03, d / 2],
      [w / 2, 0.03, d / 2],
      [w / 2, 0.03, -d / 2],
      [-w / 2, 0.03, -d / 2]
    ],
    { col: '#d8d2a8' }
  );
  for (const [x, z] of P) {
    t.caja('madera', x, 0, z, 0.07, 1, 0.07, { col: '#b08a5a' });
    t.caja('liso', x, 0.92, z, 0.08, 0.12, 0.08, { col: '#a5463a' });
  }
  for (let i = 0; i < 4; i++) {
    const a = P[i],
      c = P[(i + 1) % 4];
    t.tubo(
      'liso',
      [
        [a[0], 0.7, a[1]],
        [c[0], 0.7, c[1]]
      ],
      0.008,
      3,
      { col: '#e6e2d8' }
    );
  }
  for (let i = 0; i < 14; i++)
    t.mata(
      t.entre(-w / 2 + 0.5, w / 2 - 0.5),
      0,
      t.entre(-d / 2 + 0.5, d / 2 - 0.5),
      t.entre(0.2, 0.5),
      t.entre(0.3, 0.8),
      t.uno(['#8a9a52', '#a19a58', '#6f8a48']),
      4
    );
  t.lado('s', w, d, () => {
    const x = w * 0.1;
    for (const s of [-0.75, 0.75]) t.caja('madera', x + s, 0, -0.6, 0.08, 1.7, 0.08, { col: '#8a6a4a' });
    t.caja('liso', x, 0.95, -0.55, 1.9, 0.75, 0.04, { col: '#e8e5da', fijo: 1 });
    t.letras('LIBRE', x, 1.12, -0.52, 0.42, '#2d5f44');
  });
  t.puerta = [0, d / 2];
};

// ───── edificios públicos ─────
const TIPO = {};
const circulo = (r, n = 20) => Array.from({ length: n + 1 }, (_, i) => [-r * cos((i / n) * 2 * PI), r * sin((i / n) * 2 * PI)]);
const roseton = (t, x, y, z, r, o = {}) => {
  const n = t.d ? 20 : 8,
    mv = L => L.map(p => [p[0] + x, p[1] + y]),
    C1 = circulo(r * 1.22, n),
    C2 = circulo(r, n),
    pc = { col: o.col || PIEDRA };
  t.poli(
    'vitral',
    C2.slice(0, -1)
      .reverse()
      .map(p => [p[0] + x, p[1] + y, z + 0.02])
  );
  if (!t.d) return;
  t.banda('liso', mv(C1), mv(C2), z, z + 0.14, { ...pc, fuera: 1 });
  t.banda('liso', mv(circulo(r * 0.32, 12)), mv(circulo(r * 0.2, 12)), z + 0.02, z + 0.09, { ...pc, fuera: 1 });
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4;
    t.viga('liso', [x + cos(a) * r * 0.3, y + sin(a) * r * 0.3, z + 0.05], [x + cos(a) * r, y + sin(a) * r, z + 0.05], r * 0.07, 0.07, pc);
    const c = [cos(a + PI / 8) * r * 0.78 + x, sin(a + PI / 8) * r * 0.78 + y];
    t.banda(
      'liso',
      circulo(r * 0.2, 8).map(p => [p[0] + c[0], p[1] + c[1]]),
      circulo(r * 0.14, 8).map(p => [p[0] + c[0], p[1] + c[1]]),
      z + 0.02,
      z + 0.07,
      pc
    );
  }
};
const piramide = (t, m, x, y, z, a, h, col, n = 4) => {
  for (let i = 0; i < n; i++) {
    const p = PI / n + (i * 2 * PI) / n,
      q = p + (2 * PI) / n,
      r = a / cos(PI / n);
    t.poli(
      m,
      [
        [x + sin(p) * r, y, z + cos(p) * r],
        [x + sin(q) * r, y, z + cos(q) * r],
        [x, y + h, z]
      ],
      { col }
    );
  }
};
const fronton = (t, x0, x1, y, z, h, fondo, o = {}) => {
  // triángulo clásico con su moldura, sobre un pórtico
  const c = { col: o.col || BLANCO },
    m = (x0 + x1) / 2,
    L = (x1 - x0) / 2,
    e = 0.22;
  t.poli(
    'liso',
    [
      [x0 + e, y, z],
      [x1 - e, y, z],
      [m, y + h - e * 0.6, z]
    ],
    { col: o.timpano || tono(c.col, 0.86), f: 0.85 }
  );
  t.poli(
    'chapa',
    [
      [x1 + 0.15, y - 0.02, z + 0.3],
      [x1 + 0.15, y - 0.02, z - fondo],
      [m, y + h + 0.12, z - fondo],
      [m, y + h + 0.12, z + 0.3]
    ],
    { col: o.techo || '#8b908c' }
  );
  t.poli(
    'chapa',
    [
      [x0 - 0.15, y - 0.02, z - fondo],
      [x0 - 0.15, y - 0.02, z + 0.3],
      [m, y + h + 0.12, z + 0.3],
      [m, y + h + 0.12, z - fondo]
    ],
    { col: o.techo || '#8b908c' }
  );
  for (const s of [-1, 1]) {
    const P = [
      [m + s * (L + 0.15), y - 0.02],
      [m, y + h + 0.12],
      [m, y + h - e],
      [m + s * (L - e * 1.6), y]
    ];
    t.poli(
      'liso',
      (s < 0 ? P : P)
        .slice()
        [s < 0 ? 'reverse' : 'slice']()
        .map(p => [p[0], p[1], z + 0.3]),
      c
    );
    t.poli(
      'liso',
      [
        [P[2][0], P[2][1], z + 0.3],
        [P[3][0], P[3][1], z + 0.3],
        [P[3][0], P[3][1], z],
        [P[2][0], P[2][1], z]
      ][s < 0 ? 'slice' : 'reverse'](),
      { ...c, f: 0.6 }
    );
  }
  if (t.d) {
    const n = round((L * 2) / 0.45);
    for (let i = 1; i < n; i++) t.caja('liso', x0 + ((x1 - x0) * i) / n, y - 0.13, z + 0.16, 0.15, 0.13, 0.2, { ...c, piso: 1 });
  }
};
const pisoVereda = (t, w, d, col = '#cfc7b6', y = 0.06, m = 'vereda') => t.caja(m, 0, 0, 0, w, y, d, { col, fijo: 1 });
const mansarda = (t, x, y, z, w, d, h, o = {}) => {
  // pizarra empinada con óculo y crestería
  t.en(x, y, z, 0, () => {
    t.cornisa(
      w,
      d,
      0,
      [
        [0, 0],
        [0.1, 0.05],
        [0.22, 0.2],
        [0.22, 0.32],
        [0, 0.36]
      ],
      { col: o.col || BLANCO }
    );
    const e = min(w, d) * 0.2,
      P = [
        [0, 0],
        [e * 0.55, h * 0.5],
        [e, h]
      ];
    for (const [k, a, b] of [
      ['s', w, d],
      ['e', d, w],
      ['n', w, d],
      ['o', d, w]
    ])
      t.lado(
        k,
        w,
        d,
        () => {
          for (let j = 0; j < 2; j++) {
            const [p, q] = P[j],
              [r, s] = P[j + 1];
            t.poli(
              'pizarra',
              [
                [-a / 2 + p, q, -p],
                [a / 2 - p, q, -p],
                [a / 2 - r, s, -r],
                [-a / 2 + r, s, -r]
              ],
              { col: o.pz || '#6d757c' }
            );
          }
          if (o.oculo !== 0 && (k === 's' || a > 2.4)) {
            t.caja('liso', 0, 0.15, -0.32, 1.05, h * 0.68, 0.5, { col: o.col || BLANCO, fijo: 1 });
            t.cristal(0, 0.35, 0.62, h * 0.42, -0.05, { arco: 'medio' });
            if (t.d) t.caja('liso', 0, 0.15 + h * 0.68, -0.26, 1.25, 0.1, 0.7, { col: o.col || BLANCO, piso: 1 });
          }
        },
        0.36
      );
    t.poli(
      'metal',
      [
        [-w / 2 + e, h + 0.36, d / 2 - e],
        [w / 2 - e, h + 0.36, d / 2 - e],
        [w / 2 - e, h + 0.36, -d / 2 + e],
        [-w / 2 + e, h + 0.36, -d / 2 + e]
      ],
      { col: '#7d8588' }
    );
    if (t.d) {
      t.cornisa(
        w - 2 * e,
        d - 2 * e,
        h + 0.34,
        [
          [0, 0],
          [0.07, 0.02],
          [0.07, 0.12],
          [0, 0.14]
        ],
        { col: '#5c6468' }
      );
      for (const sx of [-1, 1])
        for (const sz of [-1, 1])
          t.torno(
            'metal',
            sx * (w / 2 - e),
            h + 0.45,
            sz * (d / 2 - e),
            [
              [0.09, 0],
              [0.05, 0.2],
              [0.1, 0.32],
              [0.03, 0.45],
              [0, 0.85]
            ],
            6,
            { col: '#5c6468' }
          );
    }
  });
};
const palmera = (t, x, y, z, h, s = 1) => {
  t.torno(
    'hormigon',
    x,
    y,
    z,
    [
      [0.24 * s, 0],
      [0.17 * s, h * 0.3],
      [0.15 * s, h]
    ],
    7,
    { col: '#8a765c' }
  );
  const b = t.bolsa('hoja'),
    n = t.d ? 13 : 5,
    c = lin('#5d7a44');
  for (let i = 0; i < n; i++) {
    const a = i * 2.4,
      e = (i % 3) * 0.35,
      sa = sin(a),
      ca = cos(a);
    let k = -1;
    for (let j = 0; j <= 3; j++) {
      const f = j / 3,
        r = f * 1.9 * s,
        Y = y + h + (0.75 - e) * r - f * f * 1.35 * s,
        wd = 0.34 * s * (1 - f * 0.5);
      for (const q of [-1, 1])
        t.vert(
          b,
          [x + sa * r + ca * wd * q, Y - 0.12, z + ca * r - sa * wd * q],
          [sa * 0.3, 0.9, ca * 0.3],
          0.3 + 0.2 * q,
          0.5 + (f - 0.5) * 0.4,
          c,
          1.6 - f * 0.3
        );
      const m = b.p.length / 3 - 2;
      if (k >= 0) b.i.push(k, k + 1, m + 1, k, m + 1, m);
      k = m;
    }
  }
};

TIPO.gob = (t, b) => {
  // de revoque rosado, con arco central, galerías, pabellones con mansarda y dos patios
  const w = b.w * METROS,
    d = b.d * METROS,
    RO = '#cf9a8c',
    RC = '#b98275',
    BL = '#e6ddcd',
    h1 = 4.3,
    H = 8.5,
    z0 = d / 2 - 1.4;
  pisoVereda(t, w + 1, d + 1.6);
  t.puerta = [0, d / 2 + 0.9];
  const va = (x, g = BL) => V(x, 0.9, 1.15, 2.5, { arco: 'medio', guarda: g, tipo: 2, clave: 1 }),
    vr = (x, y = 5.3) => V(x, y, 1.05, 2.0, { guarda: BL, tipo: 2, dintel: BL }),
    zoc = { h: h1 - 0.2, mat: 'hormigon', col: RC };
  cuerpo(t, {
    w,
    d: d - 1.4,
    z: -0.7,
    h: H,
    col: RO,
    zoc,
    tope: 0.7,
    s: [...fila(3, -7.1, -3.4, x => va(x)), ...fila(3, 3.4, 7.1, x => va(x))],
    e: fila(4, -3.4, 3.4, x => [va(x), vr(x)]),
    o: fila(4, -3.4, 3.4, x => [va(x), vr(x)]),
    n: fila(7, -8.4, 8.4, (x, i) => [i === 3 ? D(x, 1.6, 3, { hojas: 2, marco: BL }) : va(x), vr(x)])
  });
  for (const s of [-1, 1]) {
    const x0 = s > 0 ? 2.5 : -8,
      x1 = s > 0 ? 8 : -2.5,
      m = (x0 + x1) / 2;
    for (const x of fila(3, m - 1.85, m + 1.85, x => x)) {
      t.en(0, 0, z0, 0, () => {
        t.cristal(x, 4.75, 1.1, 2.5, 0.03, { arco: 'medio', tipo: 2 });
        if (t.d)
          t.banda(
            'liso',
            contorno(1.4, 2.65, 'medio').map(p => [p[0] + x, p[1] + 4.75]),
            contorno(1.1, 2.5, 'medio').map(p => [p[0] + x, p[1] + 4.75]),
            0,
            0.1,
            { col: BL, fuera: 1 }
          );
      });
    } // galería alta con columnas
    t.caja('hormigon', m, h1, z0 + 0.55, x1 - x0, 0.22, 1.3, { col: BL, piso: 1, fijo: 1 });
    t.en(0, h1 + 0.22, z0 + 1.05, 0, () => balaustrada(t, x0 + 0.1, x1 - 0.1, 0, 0, { col: BL, paso: 0.34, pilares: 0 }));
    for (let i = 0; i <= 3; i++) columna(t, x0 + 0.25 + ((x1 - x0 - 0.5) * i) / 3, h1 + 0.2, z0 + 0.98, 0.16, 3.15, { col: BL, n: 9 });
    t.caja('revoque', m, 7.55, z0 + 0.55, x1 - x0, 0.95, 1.1, { col: RO, piso: 1, fijo: 1 });
    for (let i = 0; i <= 3 && t.d; i++) t.caja('hormigon', x0 + 0.25 + ((x1 - x0 - 0.5) * i) / 3, 0, z0 + 1, 0.5, h1, 0.4, { col: RC });
  }
  t.cornisa(
    w,
    d - 1.4,
    H - 0.1,
    [
      [0, 0],
      [0.12, 0.06],
      [0.12, 0.2],
      [0.35, 0.36],
      [0.42, 0.5],
      [0.42, 0.62],
      [0, 0.7]
    ],
    { z: -0.7, col: BL }
  );
  t.cornisa(
    w,
    d - 1.4,
    h1 - 0.15,
    [
      [0, 0],
      [0.12, 0.06],
      [0.12, 0.2],
      [0, 0.28]
    ],
    { z: -0.7, col: BL }
  );
  t.poli(
    'losa',
    [
      [-w / 2, H + 0.3, z0],
      [w / 2, H + 0.3, z0],
      [w / 2, H + 0.3, -d / 2],
      [-w / 2, H + 0.3, -d / 2]
    ],
    { col: '#a08f80' }
  );
  for (const [k, a, z] of [
    ['s', w, -0.7],
    ['n', w, -0.7],
    ['e', d - 1.4, -0.7],
    ['o', d - 1.4, -0.7]
  ])
    t.lado(
      k,
      w,
      d - 1.4,
      () =>
        k === 'n'
          ? t.caja('liso', 0, 0, -0.1, a, 0.85, 0.24, { col: BL, fijo: 1 })
          : balaustrada(t, -a / 2, a / 2, 0, -0.1, { col: BL, paso: 0.8, h: 0.85 }),
      H + 0.6,
      0,
      z
    );
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 1.75),
      P = 3.7,
      pd = 3.6,
      z = d / 2 - pd / 2 + 0.3;
    cuerpo(t, {
      w: P,
      d: pd,
      x,
      z,
      h: H + 0.5,
      col: RO,
      zoc,
      tope: 0.7,
      s: [
        V(0, 0.9, 1.4, 2.7, { arco: 'medio', guarda: BL, tipo: 2, clave: 1 }),
        D(0, 1.3, 2.7, { y: 4.7, tipo: 'vidrio', piso: 2, marco: BL, arco: 'medio' })
      ],
      [s > 0 ? 'e' : 'o']: [va(0), vr(0)]
    });
    t.lado(
      's',
      P,
      pd,
      () => {
        for (const u of [-1.6, 1.6]) t.caja('liso', u, h1, 0.05, 0.4, 4.2, 0.14, { col: BL, sin: 'nt' });
        fronton(t, -1, 1, 7.6, 0.06, 0.5, 0.1, { col: BL });
        t.caja('liso', 0, 4.52, 0.4, 2, 0.16, 0.9, { col: BL, piso: 1 });
        t.en(0, 4.68, 0.72, 0, () => balaustrada(t, -0.95, 0.95, 0, 0, { col: BL, h: 0.75, paso: 0.3 }));
      },
      0,
      x,
      z
    );
    t.cornisa(
      P,
      pd,
      h1 - 0.15,
      [
        [0, 0],
        [0.12, 0.06],
        [0.12, 0.2],
        [0, 0.28]
      ],
      { x, z, col: BL }
    );
    mansarda(t, x, H + 0.5, z, P, pd, 2.6, { col: BL });
  }
  {
    const P = 5,
      z = d / 2 - 1.6 + 0.5,
      T = 10.6;
    cuerpo(t, {
      w: P,
      d: 3.2,
      z,
      h: T,
      col: RO,
      zoc: { h: h1 - 0.2, mat: 'hormigon', col: RC },
      tope: 0.75,
      n: [],
      s: [
        {
          k: 'hoja',
          x: 0,
          y: 0,
          w: 2.9,
          h: 6.7,
          arco: 'medio',
          prof: 1.1,
          tipo: 'vidrio',
          piso: 2,
          hojas: 4,
          marco: '#4a332a',
          gp: 0.12,
          n: 14
        },
        ...fila(3, -1.2, 1.2, x => V(x, 7.6, 0.8, 1.9, { arco: 'medio', guarda: BL, tipo: 2 }))
      ],
      e: [V(0, 7.6, 0.8, 1.9, { arco: 'medio', guarda: BL, tipo: 2 })],
      o: [V(0, 7.6, 0.8, 1.9, { arco: 'medio', guarda: BL, tipo: 2 })]
    });
    t.lado(
      's',
      P,
      3.2,
      () => {
        if (t.d) {
          t.banda('liso', contorno(3.7, 7.1, 'medio', 14), contorno(2.9, 6.7, 'medio', 14), 0, 0.14, { col: BL, fuera: 1 });
          t.caja('liso', 0, 6.55, 0.1, 0.5, 0.95, 0.3, { col: BL, sin: 'n' });
        }
        for (const u of [-2.2, 2.2]) t.caja('liso', u, 0, 0.05, 0.5, T, 0.18, { col: BL, sin: 'nt', fijo: 1 });
        t.caja('liso', 0, 7.28, 0.35, P - 0.2, 0.16, 0.8, { col: BL, piso: 1 });
        t.en(0, 7.44, 0.65, 0, () => balaustrada(t, -2.3, 2.3, 0, 0, { col: BL, h: 0.75 }));
      },
      0,
      0,
      z
    );
    t.cornisa(
      P,
      3.2,
      T - 0.1,
      [
        [0, 0],
        [0.12, 0.06],
        [0.35, 0.36],
        [0.42, 0.5],
        [0.42, 0.62],
        [0, 0.7]
      ],
      { z, col: BL }
    );
    t.en(0, T + 0.55, z + 1.6, 0, () => {
      fronton(t, -2.6, 2.6, 0, 0.05, 1.5, 3.2, { col: BL, timpano: RO, techo: '#6d757c' });
      t.banda(
        'metal',
        circulo(0.42, t.d ? 16 : 8).map(p => [p[0], p[1] + 0.55]),
        circulo(0.3, t.d ? 16 : 8).map(p => [p[0], p[1] + 0.55]),
        0.06,
        0.14,
        { col: BRONCE, fuera: 1 }
      );
    });
    bandera(t, 0, T + 2, z, 4.6, 1.2);
    escalones(t, 0, d / 2 + 1.0, 4.4, 3, 0.13, 0.36, { col: '#cbbfae' });
  }
  for (const x of [-4.6, 4.6]) {
    t.caja('revoque', x, H + 0.3, -1.7, 4, 0.55, 3.2, { col: BL, fijo: 1 });
    t.poli(
      'pasto',
      [
        [x - 1.75, H + 0.87, -0.35],
        [x + 1.75, H + 0.87, -0.35],
        [x + 1.75, H + 0.87, -3.05],
        [x - 1.75, H + 0.87, -3.05]
      ],
      { col: '#c9cfae' }
    );
    palmera(t, x - 0.7, H + 0.5, -1.5, 2.2, 0.9);
    palmera(t, x + 0.8, H + 0.5, -2.1, 1.7, 0.8);
  }
  {
    t.caja('revoque', 0, H + 0.3, -1.8, 2.8, 0.7, 2.6, { col: BL, fijo: 1 });
    for (const s of [0, PI])
      t.en(0, H + 1, -1.8, s, () => {
        t.poli(
          'vidrio',
          [
            [-1.3, 0, 1.2],
            [1.3, 0, 1.2],
            [1.3, 1, 0],
            [-1.3, 1, 0]
          ],
          {
            uv: [
              [0, 0],
              [2.6, 0],
              [2.6, 1.5],
              [0, 1.5]
            ],
            luz: 0.3,
            hoja: [2.6, 1.5, 12, 0.3]
          }
        );
      });
  }
  if (t.d) {
    for (const x of [-9.6, -6.6, -4.2, 4.2, 6.6, 9.6]) t.mata(x, 0, d / 2 + 0.6, 0.55, 0.8, '#4f7040', 8);
    for (const x of [-3, 3]) globo(t, x, 0, d / 2 + 0.8, 2.9);
  }
};

TIPO.cong = (t, b) => {
  // escalinata, pórtico con frontón, alas simétricas y gran cúpula de cobre
  const w = b.w * METROS,
    d = b.d * METROS,
    ST = '#cfc6b3',
    TR = '#e2dac8',
    BA = '#b5ab98',
    CO = '#6f9a8d',
    H = 8.6,
    z0 = d / 2 - 1.5,
    D0 = d - 1.5;
  pisoVereda(t, w + 0.8, d + 1.2);
  t.puerta = [0, d / 2 + 2.2];
  const zoc = { h: 2.6, col: BA, mat: 'piedra' },
    va = x => V(x, 3.7, 1.05, 2.5, { arco: 'medio', guarda: TR, tipo: 2, clave: 1 }),
    vb = x => V(x, 0.9, 0.95, 1.3, { tipo: 2, guarda: TR }),
    vc = x => V(x, 6.75, 0.85, 0.95, { tipo: 2, guarda: TR }),
    tres = x => [va(x), vb(x), vc(x)];
  cuerpo(t, {
    w,
    d: D0,
    z: -0.75,
    h: H,
    mat: 'piedra',
    col: ST,
    zoc,
    s: [...fila(2, -7, -5, tres), ...fila(2, 5, 7, tres)],
    e: fila(4, -3.3, 3.3, tres),
    o: fila(4, -3.3, 3.3, tres),
    n: fila(6, -8.6, 8.6, tres)
  });
  const COR = [
    [0, 0],
    [0.12, 0.06],
    [0.12, 0.2],
    [0.36, 0.36],
    [0.44, 0.5],
    [0.44, 0.62],
    [0, 0.7]
  ];
  t.cornisa(w, D0, H - 0.1, COR, { z: -0.75, col: TR });
  t.cornisa(
    w,
    D0,
    2.5,
    [
      [0, 0],
      [0.12, 0.04],
      [0.12, 0.2],
      [0, 0.28]
    ],
    { z: -0.75, col: TR }
  );
  t.poli(
    'losa',
    [
      [-w / 2, H + 0.4, z0],
      [w / 2, H + 0.4, z0],
      [w / 2, H + 0.4, -d / 2],
      [-w / 2, H + 0.4, -d / 2]
    ],
    { col: '#aaa191' }
  );
  for (const [k, a] of [
    ['s', w],
    ['n', w],
    ['e', D0],
    ['o', D0]
  ])
    t.lado(
      k,
      w,
      D0,
      () =>
        k === 'n'
          ? t.caja('liso', 0, 0, -0.1, a, 0.85, 0.24, { col: TR, fijo: 1 })
          : balaustrada(t, -a / 2, a / 2, 0, -0.1, { col: TR, paso: 0.8, h: 0.85 }),
      H + 0.6,
      0,
      -0.75
    );
  if (t.d)
    for (const [k, L] of [
      ['s', [-8, -6, -4, 4, 6, 8]],
      ['e', [-4.3, -2.2, 0, 2.2, 4.3]],
      ['o', [-4.3, -2.2, 0, 2.2, 4.3]]
    ])
      t.lado(
        k,
        w,
        D0,
        () => {
          for (const x of L) t.caja('liso', x, 2.8, 0.04, 0.42, 5.7, 0.12, { col: TR, sin: 'nt' });
        },
        0,
        0,
        -0.75
      );
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 1.5),
      P = 3.3,
      z = d / 2 - 1.6;
    cuerpo(t, {
      w: P,
      d: 3.2,
      x,
      z,
      h: H + 0.8,
      mat: 'piedra',
      col: ST,
      zoc,
      s: [V(0, 3.7, 1.35, 2.9, { arco: 'medio', guarda: TR, tipo: 2, clave: 1 }), vb(0), V(0, 7.3, 1, 1, { tipo: 2, guarda: TR })],
      [s > 0 ? 'e' : 'o']: tres(0)
    });
    t.lado(
      's',
      P,
      3.2,
      () => {
        for (const u of [-1.35, 1.35]) t.caja('liso', u, 2.8, 0.04, 0.45, 6.3, 0.16, { col: TR, sin: 'nt' });
      },
      0,
      x,
      z
    );
    t.cornisa(
      P,
      3.2,
      2.5,
      [
        [0, 0],
        [0.12, 0.04],
        [0.12, 0.2],
        [0, 0.28]
      ],
      { x, z, col: TR }
    );
    t.cornisa(P, 3.2, H + 0.7, COR, { x, z, col: TR });
    t.caja('piedra', x, H + 1.3, z, P - 0.4, 0.8, 2.8, { col: ST, fijo: 1 });
    if (t.d)
      for (const u of [-1.2, 1.2])
        t.torno(
          'metal',
          x + u,
          H + 1.3,
          z + 1.4,
          [
            [0.24, 0],
            [0.24, 0.3],
            [0.12, 0.4],
            [0.3, 0.8],
            [0.26, 1],
            [0.1, 1.15],
            [0.1, 1.35],
            [0, 1.5]
          ],
          9,
          { col: '#5d7f76', suave: 1 }
        );
  }
  {
    const P = 9.4,
      z = d / 2 - 1.9,
      T = 9.8,
      yp = 2.4,
      hc = 5.9,
      zf = d / 2 + 0.1;
    cuerpo(t, {
      w: P,
      d: 3.8,
      z: z + 0.1,
      h: T,
      mat: 'piedra',
      col: ST,
      zoc,
      s: fila(5, -3.2, 3.2, (x, i) => [
        i % 2
          ? V(x, yp + 0.6, 1.05, 3, { arco: 'medio', guarda: TR, tipo: 2 })
          : D(x, 1.3, 3.7, { y: yp, arco: 'medio', hojas: 2, col: '#5a4030', marco: TR }),
        V(x, 6.7, 0.8, 0.8, { tipo: 2, guarda: TR })
      ])
    });
    t.cornisa(P, 3.8, T - 0.1, COR, { z: z + 0.1, col: TR });
    t.caja('piedra', 0, T + 0.5, z, 4.4, 1, 2.6, { col: ST, fijo: 1 });
    t.caja('piedra', 0, 0, zf + 0.7, P, yp, 1.6, { col: BA, fijo: 1 });
    const zc = zf + 1.15;
    for (let i = 0; i < 6; i++) columna(t, -4.1 + (8.2 * i) / 5, yp, zc, 0.36, hc, { col: TR, n: 14 });
    t.caja('liso', 0, yp + hc, zf + 0.6, P, 0.95, 1.8, { col: TR, piso: 1, fijo: 1 });
    if (t.d) {
      t.en(0, yp + hc + 0.28, zf + 1.505, 0, () => {
        t.letras('CONGRESO', 0, 0, 0.01, 0.5, '#6b5a3c');
      });
    }
    t.en(0, yp + hc + 0.95, zf + 1.5, 0, () => {
      t.caja('liso', 0, 0, -0.6, P + 0.5, 0.16, 2, { col: TR, piso: 1, fijo: 1 });
      fronton(t, -P / 2 - 0.1, P / 2 + 0.1, 0.18, 0.05, 1.9, 3.6, { col: TR, timpano: '#bfb49c', techo: '#8f9893' });
      if (t.d)
        for (let i = -4; i <= 4; i++) {
          const q = 1 - abs(i) / 5.6;
          t.torno(
            'liso',
            i * 0.62,
            0.2,
            0.12,
            [
              [0.17, 0],
              [0.13, q * 0.6],
              [0.17, q * 0.85],
              [0.07, q * 1.0],
              [0.1, q * 1.12],
              [0, q * 1.28]
            ],
            6,
            { col: TR, suave: 1 }
          );
        }
    });
    const zs = zf + 1.5;
    for (let i = 0; i < 9; i++)
      t.caja('piedra', 0, (i * yp) / 9, zs + ((9 - i) * 0.28) / 2, P - 1.2, yp / 9, (9 - i) * 0.28, {
        col: i % 2 ? '#c5bcaa' : '#cdc4b2',
        fijo: i === 0 || i === 4 || i === 8,
        sin: 'n'
      });
    if (!t.d)
      t.poli(
        'piedra',
        [
          [-4.1, 0, zs + 2.5],
          [4.1, 0, zs + 2.5],
          [4.1, yp, zs],
          [-4.1, yp, zs]
        ],
        { col: '#c5bcaa' }
      );
    for (const s of [-1, 1]) {
      t.caja('piedra', s * (P / 2 - 0.3), 0, zs + 1, 0.7, 1.7, 2.1, { col: BA, fijo: 1 });
      globo(t, s * (P / 2 - 0.3), 1.7, zs + 1.5, 2.2);
    }
    bandera(t, 0, yp + hc + 2.9, zf + 0.5, 3.4, 1.1);
  }
  {
    const z = -0.9,
      y = H + 0.4;
    t.caja('piedra', 0, y, z, 7.6, 1.9, 7.6, { col: ST, fijo: 1 });
    t.cornisa(
      7.6,
      7.6,
      y + 1.7,
      [
        [0, 0],
        [0.14, 0.05],
        [0.3, 0.22],
        [0.3, 0.36],
        [0, 0.42]
      ],
      { z, col: TR }
    );
    if (t.d)
      for (const a of [-1, 1])
        for (const c of [-1, 1]) {
          t.cil('piedra', a * 3.2, y + 2.1, z + c * 3.2, 0.55, 0.9, 10, { col: ST });
          t.torno(
            'metal',
            a * 3.2,
            y + 3,
            z + c * 3.2,
            [
              [0.68, 0],
              [0.66, 0.3],
              [0.5, 0.65],
              [0.2, 0.9],
              [0.06, 1],
              [0.04, 1.4],
              [0, 1.5]
            ],
            10,
            { col: CO, suave: 1 }
          );
        }
    const y1 = y + 2.1,
      n = t.d ? 24 : 12,
      r = 2.75;
    t.torno(
      'piedra',
      0,
      y1,
      z,
      [
        [r + 0.75, 0],
        [r + 0.75, 0.5],
        [r + 0.05, 0.5],
        [r + 0.05, 3.6]
      ],
      n,
      { col: ST, fijo: 1 }
    );
    const nc = t.d ? 16 : 0;
    for (let i = 0; i < 16; i++)
      t.en(0, y1 + 0.5, z, (i * PI) / 8 + PI / 16, () => {
        if (t.d) {
          t.cristal(0, 0.5, 0.62, 2.1, r + 0.09, { arco: 'medio', tipo: 2, n: 6 });
          t.banda(
            'liso',
            contorno(0.86, 2.22, 'medio', 6).map(p => [p[0], p[1] + 0.5]),
            contorno(0.62, 2.1, 'medio', 6).map(p => [p[0], p[1] + 0.5]),
            r,
            r + 0.14,
            { col: TR }
          );
        } else if (i % 2) t.cristal(0, 0.5, 0.9, 2.1, r + 0.12, { tipo: 2 });
      });
    for (let i = 0; i < nc; i++) {
      const a = (i * PI) / 8;
      t.torno(
        'liso',
        sin(a) * (r + 0.5),
        y1 + 0.5,
        z + cos(a) * (r + 0.5),
        [
          [0.22, 0],
          [0.15, 0.16],
          [0.13, 2.8],
          [0.23, 3.1]
        ],
        7,
        { col: TR }
      );
    }
    t.torno(
      'liso',
      0,
      y1 + 3.6,
      z,
      [
        [r, 0],
        [r + 0.72, 0],
        [r + 0.72, 0.18],
        [r + 0.88, 0.34],
        [r + 0.88, 0.5],
        [r + 0.1, 0.55]
      ],
      n,
      { col: TR, fijo: 1 }
    );
    t.torno(
      'piedra',
      0,
      y1 + 4.1,
      z,
      [
        [r + 0.1, 0],
        [r + 0.1, 0.95],
        [r + 0.3, 1.05],
        [r + 0.3, 1.2],
        [r, 1.25]
      ],
      n,
      { col: ST }
    );
    const y2 = y1 + 5.3,
      hd = 4.3,
      per = Array.from({ length: 11 }, (_, i) => {
        const s = (i / 10) * 1.4;
        return [(r + 0.02) * cos(s) ** 0.92, (hd * sin(s)) / sin(1.4)];
      });
    t.torno('metal', 0, y2, z, per, n, { col: CO, suave: 1, fijo: 1 });
    if (t.d) {
      for (let i = 0; i < 16; i++) {
        const a = (i * PI) / 8;
        for (let j = 0; j < 10; j += 2) {
          const [p, q] = per[j],
            [e, g] = per[j + 2] || per[10];
          t.viga('metal', [sin(a) * p, y2 + q, z + cos(a) * p], [sin(a) * e, y2 + g, z + cos(a) * e], 0.11, 0.1, { col: tono(CO, 1.25) });
        }
      }
      for (let i = 0; i < 8; i++)
        t.en(0, y2 + 1.15, z, (i * PI) / 4 + PI / 8, () => {
          t.caja('liso', 0, -0.1, r - 0.3, 0.62, 0.85, 0.5, { col: TR });
          t.cristal(0, 0.02, 0.36, 0.6, r - 0.03, { arco: 'medio', tipo: 2, n: 6 });
        });
    }
    const y3 = y2 + hd;
    t.torno(
      'liso',
      0,
      y3 - 0.05,
      z,
      [
        [0.95, 0],
        [0.95, 0.3],
        [0.6, 0.34],
        [0.6, 0.5]
      ],
      14,
      { col: TR, fijo: 1 }
    );
    t.torno(
      'lampara',
      0,
      y3 + 0.4,
      z,
      [
        [0.42, 0],
        [0.42, 1.5]
      ],
      10,
      { col: '#c9c4ae', fijo: 1 }
    );
    for (let i = 0; i < 8 && t.d; i++)
      t.cil('liso', sin((i * PI) / 4) * 0.6, y3 + 0.4, z + cos((i * PI) / 4) * 0.6, 0.07, 1.5, 5, { col: TR });
    t.torno(
      'metal',
      0,
      y3 + 1.9,
      z,
      [
        [0.82, 0],
        [0.82, 0.16],
        [0.66, 0.22],
        [0.6, 0.5],
        [0.35, 0.85],
        [0.12, 1.05],
        [0.07, 1.3],
        [0.13, 1.42],
        [0.05, 1.55],
        [0.025, 2.9],
        [0, 2.95]
      ],
      12,
      { col: CO, fijo: 1, suave: 1 }
    );
  }
};

TIPO.bc = (t, b) => {
  // templo de la moneda: gran columnata, bloque ático y cúpula rebajada
  const w = b.w * METROS,
    d = b.d * METROS - 1.6,
    ST = '#d2c8b2',
    TR = '#e3dbc8',
    H = 8.6;
  pisoVereda(t, w + 1, d + 3, '#c5bdac', 0.08);
  t.caja('piedra', 0, 0, 0, w + 0.5, 0.7, d + 0.3, { col: '#b3a993', fijo: 1 });
  t.puerta = [0, d / 2 + 2.6];
  cuerpo(t, {
    w: w - 0.4,
    d,
    y: 0.7,
    z: -0.4,
    h: H,
    mat: 'piedra',
    col: ST,
    s: [
      D(0, 2.2, 4.6, { hojas: 2, filas: 4, col: BRONCE, mat: 'metal', marco: TR }),
      ...[-3.9, -2.4, 2.4, 3.9].map(x => V(x, 1.3, 0.9, 3.6, { tipo: 2, marco: BRONCE, trav: [0.33, 0.66] }))
    ],
    e: fila(3, -3.1, 3.1, x => V(x, 1.4, 1.5, 4.6, { tipo: 2, marco: BRONCE, guarda: TR, trav: [0.25, 0.5, 0.75], reja: HIERRO })),
    o: fila(3, -3.1, 3.1, x => V(x, 1.4, 1.5, 4.6, { tipo: 2, marco: BRONCE, guarda: TR, trav: [0.25, 0.5, 0.75] })),
    n: fila(3, -3.5, 3.5, x => V(x, 2.4, 1.1, 2.6, { tipo: 2, guarda: TR, reja: HIERRO }))
  });
  const zc = d / 2 + 0.75;
  t.caja('piedra', 0, 0, d / 2 + 0.6, w + 0.5, 0.7, 2, { col: '#b3a993', fijo: 1 });
  for (let i = 0; i < 6; i++) columna(t, -w / 2 + 0.75 + ((w - 1.5) * i) / 5, 0.7, zc, 0.46, 6.7, { col: TR, n: 16 });
  t.caja('liso', 0, 7.4, d / 2 + 0.25, w + 0.1, 1.9, 2.1, { col: TR, piso: 1, fijo: 1 });
  t.letras('BANCO CENTRAL', 0, 7.85, d / 2 + 1.33, 0.85, '#5c4c32', { w: 6.4 });
  t.cornisa(
    w + 0.1,
    d + 1.4,
    9.2,
    [
      [0, 0],
      [0.12, 0.05],
      [0.2, 0.25],
      [0.5, 0.42],
      [0.58, 0.6],
      [0.58, 0.74],
      [0, 0.85]
    ],
    { z: 0.3 - 0.05 + 0.0, col: TR }
  );
  if (t.d) {
    const n = 26;
    for (let i = 0; i < n; i++) t.caja('liso', -w / 2 + ((i + 0.5) * w) / n, 9.32, d / 2 + 1.42, 0.2, 0.16, 0.26, { col: TR, piso: 1 });
  }
  t.caja('piedra', 0, 10, -0.1, w - 0.8, 1.3, d - 0.2, { col: ST, fijo: 1 });
  t.cornisa(
    w - 0.8,
    d - 0.2,
    11.2,
    [
      [0, 0],
      [0.12, 0.06],
      [0.18, 0.2],
      [0, 0.26]
    ],
    { z: -0.1, col: TR }
  );
  t.torno(
    'piedra',
    0,
    11.35,
    -0.1,
    [
      [3.4, 0],
      [3.4, 0.9],
      [3.55, 1],
      [3.55, 1.15],
      [3.3, 1.2]
    ],
    28,
    { col: ST, fijo: 1 }
  );
  t.torno(
    'metal',
    0,
    12.5,
    -0.1,
    Array.from({ length: 8 }, (_, i) => [3.3 * cos((((i / 7) * PI) / 2) * 0.97), 1.7 * sin(((i / 7) * PI) / 2)]),
    28,
    { col: '#a88a4e', suave: 1, fijo: 1 }
  );
  t.torno(
    'lampara',
    0,
    14.15,
    -0.1,
    [
      [0.55, 0],
      [0.55, 0.5],
      [0, 0.8]
    ],
    10,
    { col: '#cdbd92' }
  );
  for (let i = 0; i < 4; i++)
    t.caja('piedra', 0, i * 0.17, d / 2 + 1.6 + (4 - i) * 0.17, w - 2, 0.17, (4 - i) * 0.34, { col: '#c5bcaa', fijo: !i, sin: 'n' });
  for (const s of [-1, 1]) globo(t, s * (w / 2 - 0.5), 0.7, d / 2 + 1.5, 2.4);
  if (t.d) for (const s of [-1, 1]) cantero(t, s * (w / 2 - 0.1), 0, d / 2 + 2.3, 1.6, 0.8, '#b3a993', ['#4f7040']);
};
TIPO.banco = (t, b) => {
  // sucursal moderna: norte, vidrio y panel azulado; sur, piedra rojiza y parasoles
  const w = b.w * METROS,
    d = b.d * METROS,
    norte = b.s === '#1c6b74',
    cs = norte ? '#2b5d66' : '#8a4636',
    H = 9.6,
    mt = norte ? 'liso' : 'piedra',
    col = norte ? '#b9c4c6' : '#c9ad97',
    mc = { marco: norte ? '#c3c8c8' : '#4a4240', mmat: 'metal' };
  pisoVereda(t, w + 0.8, d + 1.6);
  t.puerta = [w * 0.27, d / 2 + 0.4];
  const tx = norte ? 'BANCO NORTE' : 'BANCO SUR';
  const alt = y => ({
    s: V(0, y, w - 1.1, 1.75, { ...mc, tipo: 2, hojas: 6, alf: 0 }),
    l: V(0, y, d - 1.5, 1.75, { ...mc, tipo: 2, hojas: 6, alf: 0 })
  });
  cuerpo(t, {
    w,
    d,
    h: H,
    mat: mt,
    col,
    tope: 1,
    zoc: { h: 0.5, mat: 'piedra', col: '#6d6a66' },
    s: [
      V(-w * 0.17, 0.5, w * 0.52, 2.7, { ...mc, tipo: 2, hojas: 3, alf: 0 }),
      D(w * 0.27, 2, 3.1, { tipo: 'vidrio', piso: 2, marco: '#4a5254' }),
      alt(4.6).s,
      alt(7.2).s
    ],
    e: [V(-1, 0.5, 4.4, 2.7, { ...mc, tipo: 2, hojas: 3, alf: 0 }), alt(4.6).l, alt(7.2).l],
    o: [alt(4.6).l, alt(7.2).l],
    n: [D(1.5, 1, 2.2, { col: '#5a6164', mat: 'liso' }), alt(4.6).s, alt(7.2).s]
  });
  t.caja('metal', 0, 3.45, 0.1, w + 0.5, 0.85, d + 0.6, { col: cs, piso: 1, fijo: 1 });
  t.letras(tx, -0.0, 3.6, d / 2 + 0.41, 0.55, '#f0ede2', { w: 3.6 });
  t.lado('e', w, d, () => t.letras(tx, 0, 3.6, 0.27, 0.55, '#f0ede2', { w: 3.6 }));
  if (!norte) {
    for (const y of [6.45, 9.05])
      for (const k of ['s', 'e'])
        t.lado(k, w, d, () => t.caja('hormigon', 0, y, 0.4, w - 0.4, 0.1, 0.8, { col: '#bfa593', piso: 1, fijo: 1 }));
    if (t.d)
      for (let i = 0; i < 7; i++)
        t.lado('s', w, d, () => t.caja('liso', -w / 2 + 0.55 + (i * (w - 1.1)) / 6, 4.5, 0.35, 0.08, 4.6, 0.6, { col: '#8a4636' }));
  } else if (t.d) {
    for (const k of ['s', 'e', 'o'])
      t.lado(k, w, d, () => {
        for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) t.caja('metal', x, 4.3, 0.03, 0.3, 5.3, 0.08, { col: cs, sin: 'n' });
        t.caja('metal', 0, 6.62, 0.03, w - 0.6, 0.3, 0.06, { col: '#8fa3a6', sin: 'n' });
      });
  }
  azotea(t, w, d, H, { p: 0.7, mat: mt, col, cop: cs, piso: 'hormigon', cpiso: '#a9a69e' });
  t.caja('liso', -1.2, H, -0.8, 3.1, 2.2, 2.8, { col: cs, fijo: 1 });
  t.caja('metal', -1.2, H + 2.2, -0.8, 3.3, 0.1, 3, { col: '#8d9392', piso: 1 });
  equipo(t, 2.2, H + 0.05, -1.6, 1.5, 1, 1.1);
  equipo(t, 2.2, H + 0.05, 0.6, 1.5, 1, 1.1);
  if (t.d) {
    t.caja('metal', -w * 0.43, 1.1, d / 2 + 0.05, 0.75, 1.1, 0.22, { col: '#3c4345' });
    t.caja('lampara', -w * 0.43, 1.65, d / 2 + 0.17, 0.5, 0.36, 0.01, { col: '#7fa3ad' });
    for (const x of [-3, -1.6, -0.2]) t.cil('metal', x, 0.06, d / 2 + 0.7, 0.06, 0.85, 8, { col: '#b9bdbb' });
    maceta(t, w * 0.43, 0.06, d / 2 + 0.5, 0.3, '#5b6062');
  }
};
TIPO.bolsa = (t, b) => {
  // esquina con ochava, tres plantas y cúpula sobre el ángulo
  const w = b.w * METROS,
    d = b.d * METROS,
    ST = '#d6cab0',
    TR = '#e6dec9',
    H = 11.2,
    zoc = { h: 0.9, mat: 'piedra', col: '#a89d86' };
  pisoVereda(t, w + 0.8, d + 1.2);
  t.puerta = [w / 2 - 0.5, d / 2 - 0.1];
  const oc = 1.9,
    A = w / 2,
    E = d / 2,
    mu = { mat: 'piedra', col: ST, zoc },
    ar = x => V(x, 0.9, 1.35, 3, { arco: 'medio', guarda: TR, tipo: 2, clave: 1, marco: '#4a3a2c' }),
    al = (x, y) => [V(x, y, 1.05, 2.1, { guarda: TR, dintel: TR, tipo: 2, marco: '#4a3a2c' })];
  const cara = (L, x, z, ry, H0) =>
    t.en(x, 0, z, ry, () => {
      t.muro(L, H, H0, mu);
      for (const q of H0) t[q.k](q);
      if (t.d)
        for (const y of [5, 8.2])
          for (const q of H0)
            if (q.y > 4.9 && abs(q.y - y - 0.0) < 0.9) {
              t.caja('liso', q.x, y - 0.02, 0.3, 1.7, 0.12, 0.6, { col: TR, piso: 1 });
              t.en(q.x, y + 0.1, 0.55, 0, () => baranda(t, -0.8, 0.8, 0, 0, { h: 0.75, paso: 0.2 }));
            }
    });
  cara(w - oc, -oc / 2, E, 0, [...[-2.1, 0, 2.1].map(x => ar(x)), ...[-2.1, 0, 2.1].flatMap(x => [...al(x, 5), ...al(x, 8.2)])]);
  cara(d - oc, A, -oc / 2, PI / 2, [
    ...[-3.1, -1, 1.1, 3.2].map(x => ar(-x)),
    ...[-3.1, -1, 1.1, 3.2].flatMap(x => [...al(-x, 5), ...al(-x, 8.2)])
  ]);
  cara(
    w,
    0,
    -E,
    PI,
    fila(3, -2.6, 2.6, x => [ar(x), ...al(x, 5), ...al(x, 8.2)])
  );
  cara(
    d,
    -A,
    0,
    -PI / 2,
    fila(4, -3.8, 3.8, x => [ar(x), ...al(x, 5), ...al(x, 8.2)])
  );
  cara(oc * 1.414, A - oc / 2, E - oc / 2, PI / 4, [
    D(0, 1.7, 3.9, { arco: 'medio', hojas: 2, col: '#4f3626', marco: TR }),
    ...al(0, 5),
    ...al(0, 8.2)
  ]);
  const anillo = (y, P, col = TR) => {
    const R = [
        [-A, E],
        [A - oc, E],
        [A, E - oc],
        [A, -E],
        [-A, -E]
      ],
      n = R.length,
      N = R.map((p, i) => {
        const a = R[(i + n - 1) % n],
          c = R[(i + 1) % n],
          u = [p[0] - a[0], p[1] - a[1]],
          v = [c[0] - p[0], c[1] - p[1]],
          lu = hypot(...u),
          lv = hypot(...v),
          n1 = [-u[1] / lu, u[0] / lu],
          n2 = [-v[1] / lv, v[0] / lv],
          k = 1 + n1[0] * n2[0] + n1[1] * n2[1];
        return [(n1[0] + n2[0]) / k, (n1[1] + n2[1]) / k];
      });
    const Q = t.d
      ? P
      : [
          [P.reduce((m, p) => max(m, p[0]), 0), P[0][1]],
          [P.reduce((m, p) => max(m, p[0]), 0), P[P.length - 1][1]],
          [0, P[P.length - 1][1]]
        ];
    for (let j = 0; j + 1 < Q.length; j++)
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n,
          f = (q, s) => [R[q][0] + N[q][0] * Q[s][0], y + Q[s][1], R[q][1] + N[q][1] * Q[s][0]];
        t.poli('liso', [f(i, j), f(k, j), f(k, j + 1), f(i, j + 1)], {
          col,
          f: Q[j + 1][0] > Q[j][0] && Q[j + 1][1] - Q[j][1] < 0.03 ? 0.6 : 1
        });
      }
  };
  anillo(4.35, [
    [0, 0],
    [0.1, 0.05],
    [0.26, 0.2],
    [0.26, 0.34],
    [0, 0.4]
  ]);
  anillo(7.75, [
    [0, 0],
    [0.1, 0.04],
    [0.1, 0.16],
    [0, 0.2]
  ]);
  anillo(H - 0.35, [
    [0, 0],
    [0.12, 0.05],
    [0.18, 0.3],
    [0.55, 0.5],
    [0.62, 0.7],
    [0.62, 0.85],
    [0, 0.95]
  ]);
  t.poli(
    'losa',
    [
      [-A, H + 0.5, E],
      [A - oc, H + 0.5, E],
      [A, H + 0.5, E - oc],
      [A, H + 0.5, -E],
      [-A, H + 0.5, -E]
    ],
    { col: '#a89d8c' }
  );
  for (const [L, x, z, ry] of [
    [w - oc, -oc / 2, E, 0],
    [d - oc, A, -oc / 2, PI / 2],
    [w, 0, -E, PI],
    [d, -A, 0, -PI / 2]
  ])
    t.en(x, H + 0.6, z, ry, () => balaustrada(t, -L / 2, L / 2, 0, -0.1, { col: TR, paso: 0.8 }));
  t.en(A - oc / 2, 4.0, E - oc / 2, PI / 4, () => {
    t.letras('BOLSA DE COMERCIO', 0, 0.04, 0.05, 0.28, '#5c4c32', { w: 2.4 });
  });
  const cx = A - 2,
    cz = E - 2;
  t.torno(
    'piedra',
    cx,
    H + 0.5,
    cz,
    [
      [2, 0],
      [2, 2.6],
      [2.25, 2.75],
      [2.25, 3],
      [1.95, 3.05]
    ],
    16,
    { col: ST, fijo: 1 }
  );
  for (let i = 0; i < 8; i++)
    t.en(cx, H + 0.5, cz, (i * PI) / 4, () => {
      t.cristal(0, 0.7, 0.8, 1.6, 2.04, { arco: 'medio', tipo: 2, n: 6 });
      if (t.d)
        t.banda(
          'liso',
          contorno(1.06, 1.72, 'medio', 6).map(p => [p[0], p[1] + 0.7]),
          contorno(0.8, 1.6, 'medio', 6).map(p => [p[0], p[1] + 0.7]),
          1.95,
          2.1,
          { col: TR }
        );
    });
  const P = Array.from({ length: 9 }, (_, i) => {
    const s = (i / 8) * 1.42;
    return [2.0 * cos(s) ** 0.85, 2.9 * sin(s)];
  });
  t.torno('metal', cx, H + 3.5, cz, P, 16, { col: '#5f8a80', suave: 1, fijo: 1 });
  if (t.d)
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 7; j++) {
        const a = (i * PI) / 4 + PI / 8;
        t.viga(
          'metal',
          [cx + sin(a) * P[j][0], H + 3.5 + P[j][1], cz + cos(a) * P[j][0]],
          [cx + sin(a) * P[j + 1][0], H + 3.5 + P[j + 1][1], cz + cos(a) * P[j + 1][0]],
          0.1,
          0.1,
          { col: '#7ea59b' }
        );
      }
  t.torno(
    'metal',
    cx,
    H + 6.3,
    cz,
    [
      [0.4, 0],
      [0.4, 0.2],
      [0.22, 0.3],
      [0.22, 0.9],
      [0.36, 1],
      [0.1, 1.4],
      [0.03, 1.6],
      [0.02, 2.9],
      [0, 2.95]
    ],
    8,
    { col: BRONCE }
  );
  equipo(t, -1.8, H + 0.55, -2.5, 1.5, 1, 1.1);
};

TIPO.igl = (t, b) => {
  // de piedra: torre única al frente con arcada, rosetón, campanario, reloj y aguja; nave alta con arbotantes, naves laterales y crucero. El frente mira al este (+x)
  const k = b.esc || 1,
    L = (b.w * METROS) / k,
    A = (b.d * METROS) / k,
    ST = '#d6cab2',
    TR = '#e3d9c4',
    SL = '#8b949b',
    AG = '#b4bec3',
    z1 = L / 2,
    nw = 6.2,
    nh = 9.2,
    nr = 4.6,
    ah = 4.4,
    aw = (A - nw) / 2,
    xa = nw / 2 + aw,
    zc = -L / 2 + 5.2,
    tz = z1 - 1.75,
    ts = 3.9,
    lan = (x, y, w, h, o = {}) =>
      V(x, y, w, h, {
        arco: 'ojiva',
        mat: 'vitral',
        marco: TR,
        guarda: TR,
        eg: 0.16,
        hojas: w > 0.9 ? 2 : 1,
        prof: 0.3,
        alf: TR,
        amat: 'liso',
        n: 8,
        ...o
      });
  t.puerta = [(L / 2 + 1.6) * k, 0];
  t.M = t.M.map((v, i) => (i % 4 === 3 ? v : v * k)); /* b.esc: el templo entero, más grande, con las mismas proporciones */
  const cruz = (x, y, z, s, col = '#8a6238') => {
      t.caja('metal', x, y, z, s * 0.1, s, s * 0.1, { col, fijo: 1 });
      t.caja('metal', x, y + s * 0.6, z, s * 0.62, s * 0.1, s * 0.1, { col, fijo: 1, piso: 1 });
    },
    techoG = (w, y, h, za, zb, al = 0.3) => {
      const m = h / (w / 2),
        E = w / 2 + al,
        ye = y - m * al;
      for (const s of [-1, 1]) {
        const P = [
          [s * E, ye + 0.15, za],
          [s * E, ye + 0.15, zb],
          [0, y + h + 0.15, zb],
          [0, y + h + 0.15, za]
        ];
        t.poli('pizarra', s > 0 ? P : P.reverse(), { col: SL });
        if (t.d)
          t.poli(
            'liso',
            s > 0
              ? [
                  [E, ye, za],
                  [E, ye, zb],
                  [E, ye + 0.15, zb],
                  [E, ye + 0.15, za]
                ]
              : [
                  [-E, ye, zb],
                  [-E, ye, za],
                  [-E, ye + 0.15, za],
                  [-E, ye + 0.15, zb]
                ],
            { col: '#7a8186' }
          );
      }
      if (t.d) {
        t.tubo(
          'metal',
          [
            [0, y + h + 0.16, za],
            [0, y + h + 0.16, zb]
          ],
          0.09,
          6,
          { col: '#767e84' }
        );
        for (let z = zb + 0.5; z < za; z += 0.55)
          t.torno(
            'metal',
            0,
            y + h + 0.2,
            z,
            [
              [0.05, 0],
              [0.09, 0.12],
              [0, 0.32]
            ],
            4,
            { col: '#767e84' }
          );
      }
    },
    copete = (w, y, h, z, o = {}) => {
      for (const s of [-1, 1]) t.viga('piedra', [s * (w / 2 + 0.15), y - 0.25, z], [0, y + h + 0.25, z], 0.5, 0.32, { col: TR, fijo: 1 });
      if (t.d && !o.liso)
        for (const s of [-1, 1])
          for (let i = 1; i < 6; i++) {
            const f = i / 6;
            t.torno(
              'liso',
              s * (w / 2 + 0.1) * (1 - f),
              y + (h + 0.3) * f + 0.1,
              z,
              [
                [0.1, 0],
                [0.17, 0.12],
                [0.06, 0.24],
                [0, 0.3]
              ],
              5,
              { col: TR }
            );
          }
    };
  t.en(0, 0, 0, PI / 2, () => {
    pisoVereda(t, A + 0.8, L + 1.6, '#c9bfab', 0.08);
    t.caja('piedra', 0, 0, 0, A + 0.3, 0.45, L + 0.2, { col: '#b5a98f', fijo: 1 });
    // nave central
    const zn = tz,
      zf = -L / 2 + 0.2,
      cn = (zn + zf) / 2,
      ln = zn - zf,
      vz = fila(6, zc + 4.2, tz - 3.1, z => z);
    for (const s of [1, -1])
      t.lado(
        s > 0 ? 'e' : 'o',
        nw,
        ln,
        () => {
          const H = vz.flatMap(z => {
            const u = s > 0 ? -(z - cn) : z - cn;
            return [lan(u - 0.42, 6.2, 0.62, 2.3, { eg: 0.1 }), lan(u + 0.42, 6.2, 0.62, 2.3, { eg: 0.1 })];
          });
          t.muro(ln, nh, H, { mat: 'piedra', col: ST });
          for (const q of H) t.ventana(q);
        },
        0,
        0,
        cn
      );
    t.lado(
      'n',
      nw,
      ln,
      () => {
        const H = [lan(0, 3.4, 2.4, 5.2, { hojas: 3 })];
        t.muro(nw, nh, H, { mat: 'piedra', col: ST });
        t.ventana(H[0]);
        t.poli(
          'piedra',
          [
            [-nw / 2, nh, 0],
            [nw / 2, nh, 0],
            [0, nh + nr, 0]
          ],
          { col: ST }
        );
      },
      0,
      0,
      cn
    );
    t.lado(
      's',
      nw,
      ln,
      () =>
        t.poli(
          'piedra',
          [
            [-nw / 2, 0, 0],
            [nw / 2, 0, 0],
            [nw / 2, nh, 0],
            [0, nh + nr, 0],
            [-nw / 2, nh, 0]
          ],
          { col: ST }
        ),
      0,
      0,
      cn
    );
    techoG(nw, nh, nr, zn, zf - 0.1);
    t.en(0, 0, zn + 0.1, 0, () => copete(nw, nh, nr, 0));
    t.en(0, 0, zf - 0.1, 0, () => copete(nw, nh, nr, 0));
    // naves laterales con contrafuertes y arbotantes
    const za = zc + 2.6,
      zb = tz + 0.3,
      ca = (za + zb) / 2,
      la = zb - za;
    for (const s of [1, -1]) {
      t.lado(
        s > 0 ? 'e' : 'o',
        2 * xa,
        la,
        () => {
          const H = vz.filter(z => z < zb - 1).map(z => lan(s > 0 ? -(z - ca) : z - ca, 1.3, 1.05, 2.6));
          t.muro(la, ah, H, { mat: 'piedra', col: ST });
          for (const q of H) t.ventana(q);
          t.caja('piedra', 0, ah - 0.2, 0.1, la, 0.3, 0.3, { col: TR, sin: 'n', piso: 1, fijo: 1 });
        },
        0,
        0,
        ca
      );
      const y1 = ah + 0.1,
        y2 = ah + 1.75,
        P = [
          [s * (xa + 0.2), y1, za],
          [s * (xa + 0.2), y1, zb],
          [(s * nw) / 2, y2, zb],
          [(s * nw) / 2, y2, za]
        ];
      t.poli('pizarra', s < 0 ? P : P.reverse(), { col: SL });
      t.en(s * (nw / 2 + aw / 2), 0, zb, 0, () => {
        const q = { k: 'hoja', x: 0, y: 0.45, w: 1.35, h: 2.7, arco: 'ojiva', hojas: 2, col: '#5d4330', marco: TR, prof: 0.35 };
        t.muro(aw, ah, [q], { mat: 'piedra', col: ST });
        t.hoja(q);
        t.banda(
          'liso',
          contorno(1.9, 3.05, 'ojiva').map(p => [p[0], p[1] + 0.45]),
          contorno(1.35, 2.7, 'ojiva').map(p => [p[0], p[1] + 0.45]),
          0,
          0.16,
          { col: TR, fuera: 1 }
        );
        const e = (s * aw) / 2;
        t.poli(
          'piedra',
          s > 0
            ? [
                [-e, ah, 0],
                [e, ah, 0],
                [-e, y2, 0]
              ]
            : [
                [e, ah, 0],
                [-e, ah, 0],
                [-e, y2, 0]
              ],
          { col: ST }
        );
        roseton(t, -s * 0.25, 4.15, 0.02, 0.42, { col: TR });
        t.viga('piedra', [e + s * 0.15, ah + 0.05, 0.1], [-e, y2 + 0.25, 0.1], 0.45, 0.26, { col: TR, fijo: 1 });
      });
      for (const z of [za + 0.3, ...vz.slice(1).map((v, i) => (v + vz[i]) / 2), zb - 0.35]) {
        t.caja('piedra', s * (xa + 0.35), 0, z, 0.95, 3.3, 0.7, { col: ST, fijo: 1 });
        t.caja('piedra', s * (xa + 0.2), 3.3, z, 0.65, 2.6, 0.62, { col: ST, fijo: 1 });
        if (t.d) {
          t.poli(
            'piedra',
            s > 0
              ? [
                  [xa + 0.82, 3.3, z + 0.35],
                  [xa + 0.82, 3.3, z - 0.35],
                  [xa + 0.4, 3.95, z - 0.35],
                  [xa + 0.4, 3.95, z + 0.35]
                ]
              : [
                  [-xa - 0.82, 3.3, z - 0.35],
                  [-xa - 0.82, 3.3, z + 0.35],
                  [-xa - 0.4, 3.95, z + 0.35],
                  [-xa - 0.4, 3.95, z - 0.35]
                ],
            { col: TR }
          );
        }
        piramide(t, 'piedra', s * (xa + 0.2), 5.9, z, 0.38, 1.5, TR);
        if (t.d) {
          t.torno(
            'liso',
            s * (xa + 0.2),
            7.3,
            z,
            [
              [0.05, 0],
              [0.13, 0.12],
              [0.05, 0.22],
              [0, 0.34]
            ],
            5,
            { col: TR }
          );
          let p = [s * xa, 5.35, z];
          for (let i = 1; i <= 4; i++) {
            const f = i / 4,
              q = [s * (xa - (xa - nw / 2) * f), 5.35 + 2.75 * sin((f * PI) / 2) ** 0.9, z];
            t.viga('piedra', p, q, 0.34, 0.46, { col: TR });
            p = q;
          }
        } else t.viga('piedra', [s * xa, 5.4, z], [(s * nw) / 2, 8, z], 0.34, 0.46, { col: TR, fijo: 1 });
      }
    }
    // crucero con sus dos rosetones
    const cw = 5.4,
      W = A + 0.9;
    for (const s of [1, -1]) {
      t.lado(
        s > 0 ? 'e' : 'o',
        W,
        cw,
        () => {
          const H = [...[-1.4, 0, 1.4].map(x => lan(x, 1.4, 0.85, 2.9))];
          t.muro(cw, nh, H, { mat: 'piedra', col: ST });
          for (const q of H) t.ventana(q);
          t.poli(
            'piedra',
            [
              [-cw / 2, nh, 0],
              [cw / 2, nh, 0],
              [0, nh + 3.9, 0]
            ],
            { col: ST }
          );
          roseton(t, 0, 7.4, 0.02, 1.35, { col: TR });
          t.caja('piedra', 0, 5, 0.08, cw, 0.22, 0.2, { col: TR, sin: 'n', piso: 1 });
          copete(cw, nh, 3.9, 0.05);
          for (const u of [-1, 1]) {
            t.caja('piedra', u * (cw / 2 - 0.1), 0, 0.3, 0.75, nh - 0.6, 0.8, { col: ST, fijo: 1 });
            piramide(t, 'piedra', u * (cw / 2 - 0.1), nh - 0.6, 0.3, 0.42, 2.1, TR);
          }
        },
        0,
        0,
        zc
      );
    }
    for (const [k, z] of [
      ['n', zc - cw / 2],
      ['s', zc + cw / 2]
    ])
      t.en(0, 0, z, k === 's' ? 0 : PI, () => {
        for (const s of [-1, 1])
          t.poli(
            'piedra',
            [
              [s > 0 ? nw / 2 : -W / 2, 0, 0],
              [s > 0 ? W / 2 : -nw / 2, 0, 0],
              [s > 0 ? W / 2 : -nw / 2, nh, 0],
              [s > 0 ? nw / 2 : -W / 2, nh, 0]
            ],
            { col: ST }
          );
      });
    t.en(0, 0, zc, PI / 2, () => techoG(cw, nh, 3.9, W / 2, -W / 2));
    t.caja('metal', 0, nh + nr - 0.3, zc, 0.9, 1.2, 0.9, { col: AG, fijo: 1 });
    piramide(t, 'metal', 0, nh + nr + 0.9, zc, 0.6, 4.2, AG, 8);
    t.en(0, 0, zc, 0, () => cruz(0, nh + nr + 5, 0, 0.9));
    // torre
    const T1 = 17,
      arc = y =>
        fila(4, -1.05, 1.05, x => ({
          k: 'ventana',
          x,
          y,
          w: 0.44,
          h: 1.5,
          arco: 'ojiva',
          prof: 0.35,
          marco: '#3a3029',
          guarda: TR,
          eg: 0.07,
          alf: 0,
          hojas: 1,
          tipo: 3,
          luz: 1
        })),
      cam = [-0.78, 0.78].map(x => ({ k: 'louver', x, y: 11.2, w: 1.0, h: 4.3, arco: 'ojiva', prof: 0.45, n: 8 }));
    t.louver = q => {
      t.poli(
        'liso',
        contorno(q.w, q.h, 'ojiva', t.d ? 8 : 4)
          .reverse()
          .map(p => [p[0] + q.x, p[1] + q.y, t.d ? -0.42 : 0.03]),
        { col: '#2a2521' }
      );
      if (!t.d) return;
      for (let i = 0; i < 9; i++)
        t.caja('madera', q.x, q.y + 0.15 + i * 0.42, -0.26, q.w - 0.02, 0.05, 0.3, { col: '#6f6457', piso: 1, sin: 'neo' });
      t.banda(
        'liso',
        contorno(q.w + 0.3, q.h + 0.2, 'ojiva', 8).map(p => [p[0] + q.x, p[1] + q.y]),
        contorno(q.w, q.h, 'ojiva', 8).map(p => [p[0] + q.x, p[1] + q.y]),
        0,
        0.12,
        { col: TR, fuera: 1 }
      );
    };
    const prt = {
      k: 'hoja',
      x: 0,
      y: 0.45,
      w: 1.9,
      h: 3.9,
      arco: 'ojiva',
      hojas: 2,
      filas: 4,
      col: '#5d4330',
      marco: '#4a3527',
      prof: 0.75,
      n: 8
    };
    cuerpo(t, {
      w: ts,
      d: ts,
      z: tz,
      h: T1,
      mat: 'piedra',
      col: ST,
      tope: 1,
      sin: 'n',
      s: [prt, ...arc(5.3), ...cam],
      e: [...arc(5.3), ...cam],
      o: [...arc(5.3), ...cam]
    });
    t.lado(
      'n',
      ts,
      ts,
      () => {
        t.muro(ts, T1 - 9, cam, { mat: 'piedra', col: ST, y0: 9, tope: 1, pie: 1 });
        for (const q of cam) t.louver(q);
      },
      0,
      0,
      tz
    );
    t.lado(
      's',
      ts,
      ts,
      () => {
        for (let i = 0; i < (t.d ? 3 : 0); i++)
          t.banda(
            'liso',
            contorno(2.5 + i * 0.42, 4.25 + i * 0.32, 'ojiva', 8).map(p => [p[0], p[1] + 0.45]),
            contorno(2.05 + i * 0.42, 3.95 + i * 0.32, 'ojiva', 8).map(p => [p[0], p[1] + 0.45]),
            0,
            0.34 - i * 0.1,
            { col: i % 2 ? '#c4b698' : TR, fuera: 1 }
          );
        if (t.d) {
          for (const s of [-1, 1]) {
            t.viga('liso', [s * 1.85, 3.7, 0.2], [0, 6.0 - 0.55, 0.2], 0.3, 0.18, { col: TR });
            for (const u of [1.15, 1.42])
              t.tubo(
                'liso',
                [
                  [s * u, 0.45, 0.16],
                  [s * u, 2.7, 0.16]
                ],
                0.07,
                6,
                { col: TR }
              );
          }
          cruz(0, 5.3, 0.22, 0.55, TR);
        }
      },
      0,
      0,
      tz
    );
    for (const k of ['s', 'e', 'o', 'n'])
      t.lado(
        k,
        ts,
        ts,
        () => {
          if (k !== 'n') roseton(t, 0, 8.9, 0.02, 0.92, { col: TR });
          t.en(0, 18.55, 0.03, 0, () => {
            t.poli(
              'liso',
              [
                [-1.2, -1.05, 0.02],
                [1.2, -1.05, 0.02],
                [1.35, 0.2, 0.02],
                [0, 2.9, 0.02],
                [-1.35, 0.2, 0.02]
              ],
              { col: TR }
            );
            if (t.d) {
              t.poli(
                'liso',
                [
                  [1.35, 0.2, 0.02],
                  [1.35, 0.2, -0.9],
                  [0, 2.9, -0.9],
                  [0, 2.9, 0.02]
                ],
                { col: TR }
              );
              t.poli(
                'liso',
                [
                  [-1.35, 0.2, -0.9],
                  [-1.35, 0.2, 0.02],
                  [0, 2.9, 0.02],
                  [0, 2.9, -0.9]
                ],
                { col: TR }
              );
              t.torno(
                'liso',
                0,
                2.85,
                -0.1,
                [
                  [0.06, 0],
                  [0.16, 0.14],
                  [0.05, 0.3],
                  [0, 0.46]
                ],
                5,
                { col: TR }
              );
            }
            const C = circulo(1.02, t.d ? 24 : 8),
              c = circulo(0.86, t.d ? 24 : 8);
            if (t.d)
              t.banda(
                'liso',
                C.map(p => [p[0], p[1] + 0.2]),
                c.map(p => [p[0], p[1] + 0.2]),
                0.02,
                0.16,
                { col: '#5d676d', fuera: 1 }
              );
            t.dibujo('reloj', 0, 0.2, t.d ? 0.07 : 0.05, 1.78);
          });
        },
        0,
        0,
        tz
      );
    for (const y of [4.95 + 0.0, 7.35, 10.45])
      t.cornisa(
        ts,
        ts,
        y,
        [
          [0, 0],
          [0.1, 0.05],
          [0.16, 0.14],
          [0.1, 0.24],
          [0, 0.3]
        ],
        { z: tz, mat: 'liso', col: TR }
      );
    t.cornisa(
      ts,
      ts,
      T1 - 0.15,
      [
        [0, 0],
        [0.16, 0.08],
        [0.4, 0.3],
        [0.4, 0.5],
        [0.1, 0.6],
        [0, 0.62]
      ],
      { z: tz, col: TR }
    );
    t.caja('piedra', 0, T1, tz, ts - 0.1, 1.75, ts - 0.1, { col: ST, fijo: 1 });
    for (const a of [-1, 1])
      for (const c of [-1, 1]) {
        const x = a * (ts / 2 - 0.08),
          z = tz + c * (ts / 2 - 0.08);
        t.caja('piedra', x, 0, z, 0.92, 10.4, 0.92, { col: ST, fijo: 1 });
        t.caja('piedra', x, 10.4, z, 0.72, 6.5, 0.72, { col: ST, fijo: 1 });
        t.caja('piedra', x, T1 + 0.4, z, 0.74, 1.9, 0.74, { col: TR, fijo: 1 });
        piramide(t, 'piedra', x, T1 + 2.3, z, 0.42, 2.5, AG, t.d ? 8 : 4);
        if (t.d) {
          t.torno(
            'liso',
            x,
            T1 + 4.65,
            z,
            [
              [0.05, 0],
              [0.14, 0.12],
              [0.05, 0.26],
              [0, 0.42]
            ],
            5,
            { col: AG }
          );
          for (const [u, v] of [
            [0, 0.38],
            [0.38, 0],
            [0, -0.38],
            [-0.38, 0]
          ])
            t.poli(
              'liso',
              [
                [-0.34, 0],
                [0.34, 0],
                [0, 0.75]
              ].map(p => (u ? [x + u, T1 + 2.0 + p[1], z - p[0] * Math.sign(u)] : [x + p[0] * Math.sign(v), T1 + 2.0 + p[1], z + v])),
              { col: TR }
            );
        }
      }
    const ys = T1 + 1.6,
      hs = 9.2,
      rs = 1.62;
    piramide(t, 'pizarra', 0, ys, tz, rs, hs, AG, t.d ? 8 : 4);
    if (t.d)
      for (let i = 0; i < 8; i++) {
        const a = PI / 8 + (i * PI) / 4,
          R0 = rs / cos(PI / 8);
        t.viga('liso', [sin(a) * R0, ys, tz + cos(a) * R0], [0, ys + hs, tz], 0.1, 0.1, { col: '#ccd3d5' });
        for (let j = 1; j < 9; j++) {
          const f = j / 10,
            r = R0 * (1 - f) + 0.06;
          t.torno(
            'liso',
            sin(a) * r,
            ys + hs * f,
            tz + cos(a) * r,
            [
              [0.03, -0.08],
              [0.13, 0.06],
              [0, 0.2]
            ],
            3,
            { col: '#ccd3d5' }
          );
        }
      }
    t.torno(
      'metal',
      0,
      ys + hs - 0.35,
      tz,
      [
        [0.1, 0],
        [0.2, 0.15],
        [0.1, 0.32],
        [0.06, 0.4],
        [0, 0.42]
      ],
      8,
      { col: BRONCE }
    );
    t.en(0, 0, tz, 0, () => cruz(0, ys + hs, 0, 1.3));
    for (let i = 0; i < 3; i++)
      t.caja('piedra', 0, i * 0.15, z1 + 0.2 + (3 - i) * 0.19 + 0.0, 5.4 - i * 0.3, 0.15, (3 - i) * 0.38, {
        col: i % 2 ? '#c4b99f' : '#cdc2aa',
        fijo: !i
      });
    for (const s of [-1, 1]) {
      farol(t, s * 1.45, 3.1, z1 + 0.42);
      for (let i = 0; i < 2; i++)
        t.caja('piedra', s * (nw / 2 + aw / 2), i * 0.22, zb + 0.5 - i * 0.15, 2.2, 0.22, 0.9 - i * 0.3, { col: '#c4b99f' });
    }
  });
};

// ───── comercios ─────
const comercio = (t, b, q) => {
  // vidriera a la izquierda, puerta a la derecha; cambia el remate, el revestimiento y la seña del oficio
  const w = b.w * METROS,
    d = b.d * METROS,
    p2 = q.pisos === 2,
    h1 = 4.1,
    H = p2 ? 7.4 : h1 + 0.1,
    col = lin(q.col),
    sc = lin(q.sc),
    mc = q.marco || OSCURO,
    px = w * 0.31,
    vw = w * 0.5,
    vx = -w * 0.19;
  t.puerta = [px, d / 2 + 0.3];
  pisoVereda(t, w + 0.3, d + 1.2);
  const S = [
    V(vx, q.antepecho || 0.45, vw, 2.9 - (q.antepecho || 0.45), {
      tipo: q.tv === undefined ? 1 : q.tv,
      hojas: q.hojas || 3,
      marco: mc,
      mmat: 'metal',
      alf: '#8f8a80',
      arco: q.arcoV
    }),
    D(px, 1.25, 2.75, { tipo: q.puerta || 'vidrio', piso: q.tv === undefined ? 1 : q.tv, hojas: 1, marco: mc, col: q.cp, arco: q.arcoP })
  ];
  if (p2)
    S.push(
      ...fila(q.altas || 3, -w * 0.32, w * 0.32, x =>
        V(x, h1 + 1, q.wa || 1.35, q.ha || 1.65, { tipo: 2, guarda: q.guarda, marco: mc, ...q.va })
      )
    );
  const lat = p2
    ? [
        V(-d * 0.22, h1 + 1, 1.2, 1.5, { tipo: 2, guarda: q.guarda, marco: mc }),
        V(d * 0.22, h1 + 1, 1.2, 1.5, { tipo: 2, guarda: q.guarda, marco: mc })
      ]
    : [];
  cuerpo(t, {
    w,
    d,
    h: H,
    col,
    mat: q.mat,
    zoc: q.zoc || { h: 0.45, mat: 'piedra', col: '#8f887c' },
    tope: 1,
    s: S,
    e: [V(-d * 0.1, 1.1, d * 0.42, 1.5, { tipo: q.tv === undefined ? 1 : q.tv, marco: mc, hojas: 2 }), ...lat],
    o: lat,
    n: [
      D(-w * 0.25, 1, 2.2, { col: '#6b7072', mat: 'liso' }),
      V(w * 0.2, 1.7, 1.2, 0.8, { marco: mc, reja: HIERRO }),
      ...(p2 ? [V(-w * 0.2, h1 + 1.2, 1, 1.2, { marco: mc }), V(w * 0.2, h1 + 1.2, 1, 1.2, { marco: mc })] : [])
    ]
  });
  azotea(t, w, d, H, { p: q.p === undefined ? 0.75 : q.p, col, mat: q.mat, cop: q.cop || HUESO });
  if (q.cornisa)
    t.cornisa(
      w,
      d,
      H + 0.1,
      [
        [0, 0],
        [0.08, 0.04],
        [0.12, 0.16],
        [0.3, 0.28],
        [0.34, 0.38],
        [0.34, 0.48],
        [0, 0.52]
      ],
      { col: q.cornisa }
    );
  if (q.faja !== 0) {
    t.caja(q.mfaja || 'metal', 0, 3.12, d / 2 + 0.06, w * 0.96, 0.72, 0.14, { col: sc, sin: 'n', piso: 1, fijo: 1 });
    t.letras(q.tx, q.lx || 0, 3.2, d / 2 + 0.14, 0.56, q.ct || '#efeadc', { w: q.lw || min(4.4, w * 0.6) });
    if (t.d)
      for (const x of [-w * 0.3, w * 0.3]) {
        t.tubo(
          'metal',
          [
            [x, 3.95, d / 2 + 0.05],
            [x, 4.02, d / 2 + 0.5]
          ],
          0.015,
          4,
          { col: HIERRO }
        );
        t.caja('lampara', x, 3.96, d / 2 + 0.5, 0.2, 0.05, 0.1, { col: '#f0e8d2', piso: 1 });
      }
  }
  if (q.toldo) t.lado('s', w, d, () => toldo(t, vx, 3.08, vw + 0.3, { col: sc, liso: q.toldo === 2, s: 1.2, c: 0.5 }));
  if (p2 && q.franja !== 0)
    t.cornisa(
      w,
      d,
      h1 - 0.02,
      [
        [0, 0],
        [0.08, 0.04],
        [0.08, 0.18],
        [0, 0.22]
      ],
      { col: q.guarda || HUESO }
    );
  equipo(t, w * 0.18, H + 0.05, -d * 0.22, 1.3, 0.8, 0.9);
  tanque(t, -w * 0.3, H + 0.05, -d * 0.28, 0.5, '#b9b3a4');
  if (t.d) {
    t.lado('o', w, d, () => {
      aire(t, -d * 0.2, 2.6);
      t.caja('metal', d * 0.3, 1, 0.06, 0.4, 0.55, 0.12, { col: '#9aa09f' });
    });
    t.lado('n', w, d, () => aire(t, w * 0.38, 2.4));
    bajada(t, w / 2 - 0.15, -d / 2 - 0.02 + 0.0, H, -0.02 + 0.1);
  }
};
const LOCAL = {
  pelu(t, b, w, d) {
    comercio(t, b, { col: '#d9bcbc', sc: '#7d3a55', tx: 'PELUQUERÍA', toldo: 1, cornisa: HUESO, p: 0.5, marco: '#e6e2d8' });
    if (t.d)
      t.en(w / 2 - 0.3, 1.5, d / 2 + 0.28, 0, () => {
        t.cil('metal', 0, -0.08, 0, 0.13, 0.1, 12, { col: '#c4c8c8' });
        t.cil('metal', 0, 1.0, 0, 0.13, 0.1, 12, { col: '#c4c8c8' });
        t.cil('liso', 0, 0, 0, 0.1, 1, 12, { col: '#ece8de', tapa: 0 });
        const P = k => Array.from({ length: 13 }, (_, i) => [sin(i * 0.75 + k) * 0.1, i / 12, cos(i * 0.75 + k) * 0.1]);
        t.tubo('liso', P(0), 0.022, 4, { col: '#a43a34' });
        t.tubo('liso', P(PI), 0.022, 4, { col: '#33507e' });
      });
  },
  estu(t, b, w, d) {
    comercio(t, b, {
      pisos: 2,
      mat: 'ladrillo',
      col: '#ffffff',
      sc: '#3c5140',
      tx: 'ESTUDIO CONTABLE',
      tv: 2,
      antepecho: 0.8,
      guarda: HUESO,
      puerta: 'tablero',
      cp: '#33473a',
      cornisa: HUESO,
      marco: BLANCO,
      lw: 4.2,
      va: { dintel: HUESO }
    });
    if (t.d) {
      t.lado('s', w, d, () => {
        t.caja('metal', w * 0.46, 1.4, 0.03, 0.42, 0.55, 0.04, { col: BRONCE });
        farol(t, w * 0.19, 2.3);
      });
      maceta(t, w * 0.46, 0.06, d / 2 + 0.4, 0.25, '#5b6062', '#46653a');
    }
  },
  limp(t, b, w, d) {
    comercio(t, b, {
      col: '#c5d6d6',
      sc: '#2f6577',
      tx: 'LIMPIEZA',
      toldo: 2,
      p: 1.1,
      cop: '#2f6577',
      marco: BLANCO,
      zoc: { h: 1, mat: 'losa', col: '#8fb0b8' }
    });
    if (t.d)
      for (let i = 0; i < 4; i++) {
        const K = ['#3f7f94', '#a8b84e', '#c9c4b4', '#b45a48'][i];
        t.torno(
          'liso',
          -w * 0.42 + i * 0.42,
          0.06,
          d / 2 + 0.35,
          [
            [0.13, 0],
            [0.17, 0.3],
            [0.15, 0.32],
            [0, 0.32]
          ],
          9,
          { col: K }
        );
      }
  },
  aseg(t, b, w, d) {
    comercio(t, b, {
      pisos: 2,
      col: '#d2d6da',
      sc: '#2c4a72',
      tx: 'SEGUROS',
      tv: 2,
      hojas: 4,
      altas: 1,
      wa: w - 1,
      ha: 1.9,
      va: { hojas: 6 },
      marco: '#3a4650',
      p: 0.9,
      cop: '#2c4a72',
      franja: 0
    });
    t.lado('s', w, d, () => {
      t.caja('metal', -w / 2 + 0.2, 0, 0.15, 0.4, 8.3, 0.7, { col: '#2c4a72', fijo: 1 });
      t.caja('metal', w * 0.31, 2.95, 0.55, 1.9, 0.1, 1.1, { col: '#aeb5b9', piso: 1 });
    });
  },
  ropa(t, b, w, d) {
    comercio(t, b, { col: '#dcc096', sc: '#96502f', tx: 'ROPA', toldo: 1, cornisa: '#e6dcc6', p: 0.3, hojas: 2, lw: 2.4 });
    t.lado('s', w, d, () => {
      t.caja('revoque', 0, 4.6, -0.1, w * 0.5, 1.05, 0.22, { col: '#dcc096', fijo: 1 });
      t.caja('liso', 0, 5.65, -0.1, w * 0.55, 0.14, 0.34, { col: '#e6dcc6', piso: 1 });
      for (const s of [-1, 1])
        t.torno(
          'liso',
          s * w * 0.32,
          4.72,
          -0.1,
          [
            [0.2, 0],
            [0.12, 0.15],
            [0.24, 0.45],
            [0.1, 0.7],
            [0, 0.85]
          ],
          8,
          { col: '#e6dcc6' }
        );
    });
    if (t.d) {
      const x = w * 0.02;
      t.tubo(
        'metal',
        [
          [x - 0.5, 0.06, d / 2 + 0.75],
          [x - 0.5, 1.5, d / 2 + 0.75],
          [x + 0.5, 1.5, d / 2 + 0.75],
          [x + 0.5, 0.06, d / 2 + 0.75]
        ],
        0.02,
        5,
        { col: '#8d9294' }
      );
      for (let i = 0; i < 6; i++)
        t.caja('tela', x - 0.4 + i * 0.16, 0.72, d / 2 + 0.75, 0.05, 0.74, 0.42, {
          col: ['#7f3f3a', '#d3c7ae', '#43596b', '#a9803f', '#5f6f52', '#8c6b7a'][i]
        });
    }
  },
  comi(t, b, w, d) {
    comercio(t, b, {
      pisos: 2,
      col: '#cdd2d4',
      sc: '#2a3f66',
      tx: 'COMISARÍA',
      tv: 2,
      antepecho: 1,
      hojas: 3,
      puerta: 'tablero',
      cp: '#2a3f66',
      guarda: '#e3e1d8',
      va: { reja: HIERRO },
      marco: BLANCO,
      p: 0.8,
      cop: '#2a3f66'
    });
    if (t.d) {
      reticula(t, [w * 0.3, 7.4, -d * 0.3], [w * 0.3, 12.5, -d * 0.3], 0.25, 0.12, 7, '#a9afb0', 0.035);
      vigia(t, w * 0.3, 12.5, -d * 0.3);
      for (const s of [-1, 1]) {
        t.caja('metal', w * 0.31 + s * 0.95, 2.2, d / 2 + 0.15, 0.22, 0.4, 0.22, { col: '#33507e' });
        t.caja('lampara', w * 0.31 + s * 0.95, 2.25, d / 2 + 0.15, 0.24, 0.28, 0.24, { col: '#5f7fb4' });
      }
    } else t.viga('metal', [w * 0.3, 7.4, -d * 0.3], [w * 0.3, 12.5, -d * 0.3], 0.3, 0.3, { col: '#a9afb0', fijo: 1 });
    bandera(t, -w * 0.44, 0.06, d / 2 + 0.7, 6.2, 0.9);
  },
  censo(t, b, w, d) {
    const c = '#d9ccaa',
      T = '#e6dfcc';
    pisoVereda(t, w + 0.3, d + 1.2);
    t.puerta = [0, d / 2 + 0.8];
    cuerpo(t, {
      w,
      d,
      h: 5,
      col: c,
      zoc: { h: 0.8, mat: 'piedra', col: '#a2977f' },
      s: [
        V(-2.7, 1.2, 1.2, 2.6, { arco: 'medio', guarda: T, tipo: 2, clave: 1 }),
        D(0, 1.5, 3.3, { y: 0.3, hojas: 2, col: '#54456b', marco: T }),
        V(2.7, 1.2, 1.2, 2.6, { arco: 'medio', guarda: T, tipo: 2, clave: 1 })
      ],
      e: fila(3, -1.9, 1.9, x => V(x, 1.2, 1, 2.4, { arco: 'medio', guarda: T, tipo: 2 })),
      o: fila(3, -1.9, 1.9, x => V(x, 1.2, 1, 2.4, { arco: 'medio', guarda: T, tipo: 2 })),
      n: fila(2, -2, 2, x => V(x, 1.6, 1, 1.6, { tipo: 2 }))
    });
    t.cornisa(
      w,
      d,
      4.9,
      [
        [0, 0],
        [0.1, 0.05],
        [0.14, 0.2],
        [0.38, 0.34],
        [0.42, 0.46],
        [0.42, 0.58],
        [0, 0.64]
      ],
      { col: T }
    );
    azotea(t, w, d, 5.5, { p: 0.7, col: c, cop: T });
    t.lado('s', w, d, () => {
      for (const x of [-3.9, -1.35, 1.35, 3.9]) t.caja('liso', x, 0.8, 0.05, 0.42, 4.1, 0.13, { col: T, sin: 'n' });
      t.caja('liso', 0, 6.15, -0.02, 3.4, 0.75, 0.3, { col: T, fijo: 1 });
      t.letras('CENSO', 0, 6.27, 0.14, 0.5, '#54456b');
      fronton(t, -1.9, 1.9, 6.9, 0.0, 0.8, 0.4, { col: T });
    });
    for (let i = 0; i < 2; i++)
      t.caja('piedra', 0, 0.06 + i * 0.13, d / 2 + 0.55 - i * 0.17, 2.6, 0.13, 0.7 - i * 0.34, { col: '#b5aa94' });
    if (t.d)
      for (const s of [-1, 1]) {
        globo(t, s * 1.6, 0.06, d / 2 + 0.7, 2.2);
      }
    equipo(t, 2, 5.55, -1.2, 1.3, 0.8, 0.9);
  }
};
const DE_BARRIO = {
  // los locales que se abren en los barrios cuando el pueblo crece: el mismo oficio que el del centro, a la escala de la cuadra
  super: { col: '#e3d9bd', sc: '#3f6b3a', tx: 'ALMACÉN', toldo: 1 },
  bar: { col: '#cfa37c', sc: '#6e2f25', tx: 'BAR', toldo: 2, cornisa: HUESO, p: 0.4 },
  tall: { col: '#c9c6bd', sc: '#3c4a55', tx: 'TALLER', tv: 2, hojas: 2, p: 0.9 },
  clin: { col: '#e4e8ea', sc: '#3d6f8e', tx: 'CONSULTORIO', tv: 2, antepecho: 0.9, puerta: 'tablero', cp: '#3d6f8e', marco: BLANCO },
  tecno: { col: '#d5d9de', sc: '#2d4f7c', tx: 'ELECTRO', hojas: 4, p: 0.9 },
  esc: { col: '#ead9b0', sc: '#8a3f2c', tx: 'ESCUELA', tv: 2, antepecho: 0.9, hojas: 2, cornisa: HUESO, p: 0.5 },
  hosp: { col: '#eef0ee', sc: '#2f7d4f', tx: 'SALITA', tv: 2, antepecho: 0.9, puerta: 'tablero', cp: '#2f7d4f', marco: BLANCO }
}; // la escuela y la salita del barrio son del Estado: no venden nada
TIPO.local = (t, b, o = {}) => {
  const k = o.rubro,
    f = LOCAL[k || t.id];
  if (o.cerrado) comercio(t, b, { col: natural('#bdb8ac', 0.5), sc: '#77736a', tx: 'CERRADO', tv: 2, p: 0.6 });
  else if (f) f(t, b, b.w * METROS, b.d * METROS);
  else if (k === 'farm') TIPO.farm(t, b);
  else if (DE_BARRIO[k]) comercio(t, b, { ...DE_BARRIO[k], col: natural(DE_BARRIO[k].col, 0.6) });
  else
    comercio(t, b, {
      col: natural(b.c || '#d9d3c2', 0.6),
      sc: natural(b.s || '#3d5a3c', 0.7),
      tx: 'ABIERTO',
      toldo: 1,
      pisos: b.h > 1.25 ? 2 : 1
    });
};
TIPO.farm = (t, b) => {
  const w = b.w * METROS,
    d = b.d * METROS;
  comercio(t, b, { col: '#dfe3d8', sc: '#2f6b48', tx: 'FARMACIA', toldo: 1, p: 0.9, cop: '#2f6b48', marco: '#d9dcd6' });
  t.en(w / 2 - 0.3, 0, d / 2 + 0.1, 0, () => {
    t.caja('metal', 0.0, 3.15, 0.35, 0.1, 0.1, 0.9, { col: HIERRO, piso: 1 });
    for (const s of [1, -1])
      t.en(0.0, 3.75, 0.75, (s * PI) / 2, () => {
        t.caja('lampara', 0, -0.5, 0.02, 0.34, 1, 0.1, { col: '#3f9a62', fijo: 1 });
        t.caja('lampara', 0, -0.17, 0.02, 1, 0.34, 0.1, { col: '#3f9a62', fijo: 1 });
      });
  });
  t.tubo(
    'metal',
    [
      [-1, 4.2, 0],
      [-1, 6.2, 0]
    ],
    0.06,
    6,
    { col: GRIS }
  );
  t.caja('liso', -1, 6.2, 0, 1.9, 1.9, 0.28, { col: '#e8e6dc', fijo: 1, piso: 1 });
  for (const s of [0, PI]) t.en(-1, 7.15, 0, s, () => t.dibujo('cruz', 0, 0, 0.15, 1.9, '#2f7d4f'));
};
TIPO.inmo = (t, b) => {
  const w = b.w * METROS,
    d = b.d * METROS;
  comercio(t, b, {
    col: '#d0a857',
    sc: '#2f4a50',
    tx: 'INMOBILIARIA',
    tv: 2,
    hojas: 3,
    puerta: 'tablero',
    cp: '#5b4029',
    p: 0.2,
    marco: '#4a382a'
  });
  t.en(0, 0, 0, 0, () =>
    dosAguas(t, w - 0.1, d - 0.1, 4.4, 1.7, { mat: 'pizarra', col: '#6d5a50', muro: { col: '#d0a857' }, al: 0.45, av: 0.3 })
  );
  t.lado('s', w, d, () => {
    if (t.d) for (const y of [1.1, 1.85]) t.letras('afiches', -w * 0.19, y, -0.13, 0.62, '#ffffff', { w: 3 });
    t.caja('madera', w * 0.47, 0, 0.9, 0.1, 2.1, 0.1, { col: '#6e4d33' });
    t.caja('madera', w * 0.47 - 0.5, 1.75, 0.9, 1.1, 0.08, 0.08, { col: '#6e4d33' });
    t.caja('liso', w * 0.47 - 0.55, 1.1, 0.9, 0.85, 0.6, 0.04, { col: '#e8e4d8' });
    t.letras('SE ALQUILA', w * 0.47 - 0.55, 1.3, 0.925, 0.2, '#8a3b2e');
  });
};
TIPO.tele = (t, b) => {
  const w = b.w * METROS,
    d = b.d * METROS;
  comercio(t, b, {
    pisos: 2,
    col: '#d3cedb',
    sc: '#4d3f78',
    tx: 'INTERNET',
    tv: 2,
    altas: 2,
    wa: 2.4,
    ha: 1.7,
    guarda: 0,
    marco: '#3a3a48',
    p: 0.6,
    cop: '#4d3f78'
  });
  const x = -w * 0.05,
    z = -d * 0.12;
  reticula(t, [x, 7.5, z], [x, 21, z], 1.0, 0.28, 12, '#b9bdbd', 0.06);
  if (t.d) {
    for (const [y, a, r] of [
      [15, 0.5, 0.75],
      [17.5, 2.6, 0.6],
      [13, 4.1, 0.6]
    ])
      t.en(x + sin(a) * 0.7, y, z + cos(a) * 0.7, a, () =>
        t.en(
          0,
          0,
          0,
          0,
          () =>
            t.torno(
              'liso',
              0,
              0,
              0,
              [
                [0, 0],
                [r * 0.5, 0.05],
                [r * 0.85, 0.16],
                [r, 0.3],
                [r * 0.97, 0.3],
                [r * 0.5, 0.1],
                [0, 0.06]
              ],
              14,
              { col: '#dedfd9', suave: 0 }
            ),
          PI / 2
        )
      );
    for (let i = 0; i < 3; i++)
      t.en(x, 19.2, z, i * 2.09, () => {
        t.caja('liso', 0, 0, 0.62, 0.28, 1.5, 0.12, { col: '#dcdcd6' });
        t.viga('metal', [0, 0.7, 0.2], [0, 0.7, 0.6], 0.06, 0.06, { col: GRIS });
      });
  } else t.caja('liso', x, 14.6, z + 0.7, 1.4, 1.4, 0.3, { col: '#dedfd9' });
  vigia(t, x, 21, z);
};
TIPO.clin = (t, b) => {
  const w = b.w * METROS,
    d = b.d * METROS,
    c = '#cfdcd9',
    v = '#2f6d66',
    H = 10,
    alt = (y, L) => V(0, y, L, 1.6, { tipo: 2, hojas: round(L / 1.1), marco: BLANCO, mmat: 'metal', alf: 0 });
  pisoVereda(t, w + 0.5, d + 1.3);
  t.puerta = [0, d / 2 + 0.4];
  cuerpo(t, {
    w,
    d,
    h: H,
    col: c,
    tope: 1,
    zoc: { h: 0.5, mat: 'piedra', col: '#7f8a88' },
    s: [
      V(-2.7, 0.6, 2.3, 2.2, { tipo: 2, marco: BLANCO }),
      D(0, 2, 2.8, { tipo: 'vidrio', piso: 2, marco: v }),
      V(2.7, 0.6, 2.3, 2.2, { tipo: 2, marco: BLANCO }),
      alt(4.4, w - 1),
      alt(7.4, w - 1)
    ],
    e: [alt(1.2, d - 2), alt(4.4, d - 1.2), alt(7.4, d - 1.2)],
    o: [alt(4.4, d - 1.2), alt(7.4, d - 1.2)],
    n: [D(2, 1, 2.2, { col: '#8a9492', mat: 'liso' }), alt(4.4, w - 2), alt(7.4, w - 2)]
  });
  for (const y of [3.45, 6.45, 9.4])
    t.cornisa(
      w,
      d,
      y,
      [
        [0, 0],
        [0.12, 0],
        [0.12, 0.5],
        [0, 0.5]
      ],
      { col: y > 9 ? v : '#e3e8e4' }
    );
  t.caja('metal', 0, 3.0, d / 2 + 0.8, 3.6, 0.22, 1.6, { col: v, piso: 1, fijo: 1 });
  for (const s of [-1.6, 1.6])
    t.tubo(
      'metal',
      [
        [s, 0.06, d / 2 + 1.45],
        [s, 3, d / 2 + 1.45]
      ],
      0.06,
      7,
      { col: '#d5d9d6' }
    );
  t.lado('s', w, d, () => {
    t.letras('CLÍNICA', -0.6, 3.48, 0.14, 0.44, v);
    t.caja('liso', w / 2 - 0.85, 6.9, 0.2, 0.95, 2.6, 0.3, { col: v, fijo: 1 });
    t.dibujo('cruz', w / 2 - 0.85, 8.6, 0.36, 0.9, '#eef0ea');
  });
  azotea(t, w, d, H, { p: 0.6, col: c, cop: '#e3e8e4', piso: 'hormigon', cpiso: '#b0aea6' });
  equipo(t, -1.6, H + 0.05, -1.2, 2.2, 1.2, 1.3, 2);
  t.caja('revoque', 2.2, H, -1.4, 2.4, 2, 2.4, { col: c, fijo: 1 });
  if (t.d) {
    maceta(t, -1.4, 0.06, d / 2 + 0.5, 0.25, '#6b7774');
    maceta(t, 1.4, 0.06, d / 2 + 0.5, 0.25, '#6b7774');
    banco(t, -2.9, 0.06, d / 2 + 0.5);
  }
};
TIPO.hosp = (t, b) => {
  // cuatro plantas, rampa con alero para la ambulancia, cruz y sala de máquinas
  const w = b.w * METROS,
    d = b.d * METROS,
    c = '#dcdfdb',
    rj = '#a33a32',
    H = 13.2,
    vv = (n, a, y) => fila(n, -a, a, x => V(x, y, 1.45, 1.5, { tipo: 2, marco: '#e8e8e2', mmat: 'metal', alf: '#c5c9c6' }));
  pisoVereda(t, w + 0.6, d + 2.6);
  t.puerta = [0, d / 2 + 0.5];
  cuerpo(t, {
    w,
    d,
    h: H,
    col: c,
    tope: 1,
    zoc: { h: 3.4, mat: 'piedra', col: '#b9b6ad' },
    s: [
      V(-3.6, 0.9, 2, 1.9, { tipo: 2, marco: '#e8e8e2' }),
      D(0, 3.2, 2.9, { tipo: 'vidrio', piso: 2, hojas: 4, marco: '#5a6467' }),
      V(3.6, 0.9, 2, 1.9, { tipo: 2, marco: '#e8e8e2' }),
      ...[4.4, 7.6, 10.8].flatMap(y => vv(4, 3.9, y))
    ],
    e: [V(-2, 1.2, 1.45, 1.5, { tipo: 2 }), V(2, 1.2, 1.45, 1.5, { tipo: 2 }), ...[4.4, 7.6, 10.8].flatMap(y => vv(3, 3, y))],
    o: [4.4, 7.6, 10.8].flatMap(y => vv(3, 3, y)),
    n: [D(-3, 1.6, 2.4, { col: '#8a9492', mat: 'liso', hojas: 2 }), ...[4.4, 7.6, 10.8].flatMap(y => vv(4, 3.9, y))]
  });
  for (const y of [3.4, 6.6, 9.8])
    t.cornisa(
      w,
      d,
      y,
      [
        [0, 0],
        [0.1, 0.02],
        [0.1, 0.22],
        [0, 0.24]
      ],
      { col: '#eceae3' }
    );
  azotea(t, w, d, H, { p: 0.8, col: c, cop: '#eceae3', piso: 'hormigon', cpiso: '#b3b1a9' });
  t.caja('metal', 0, 3.1, d / 2 + 1.0, 5.6, 0.45, 2.0, { col: rj, piso: 1, fijo: 1 });
  t.letras('GUARDIA', 0, 3.13, d / 2 + 2.01, 0.38, '#efeadf');
  for (const s of [-2.6, 2.6]) t.cil('metal', s, 0.06, d / 2 + 1.75, 0.11, 3.05, 10, { col: '#d9dbd6' });
  t.lado('s', w, d, () => {
    t.letras('HOSPITAL', 0, 12.72, 0.02, 0.62, rj, { w: 3.6 });
  });
  t.caja('revoque', -1.6, H, -1.2, 4.2, 2.7, 3.4, { col: '#e8e8e2', fijo: 1 });
  t.caja('hormigon', -1.6, H + 2.7, -1.2, 4.5, 0.14, 3.7, { col: '#c9c7bf', piso: 1 });
  for (const k of ['s', 'e', 'o']) t.lado(k, 4.2, 3.4, () => t.dibujo('cruz', 0, 1.45, 0.02, 2.1, rj), H, -1.6, -1.2);
  equipo(t, 2.9, H + 0.05, -2.2, 2, 1.3, 1.4, 2);
  equipo(t, 2.9, H + 0.05, 0.6, 1.6, 1, 1.2);
  eolico(t, 4.4, H + 0.05, 2.6);
  tanque(t, 4.2, H + 0.05, -3.8, 0.6, '#dcdad2');
  if (t.d) {
    t.poli(
      'cartel',
      [
        [-2.6, 0.075, d / 2 + 2.2],
        [2.6, 0.075, d / 2 + 2.2],
        [2.6, 0.075, d / 2 + 1.5],
        [-2.6, 0.075, d / 2 + 1.5]
      ],
      {
        col: '#cdb04e',
        uv: (q => [
          [q[0], q[1]],
          [q[2], q[1]],
          [q[2], q[3]],
          [q[0], q[3]]
        ])(cartelUV('rayas'))
      }
    );
    for (const s of [-1, 1]) cantero(t, s * 4, 0.06, d / 2 + 0.7, 2, 0.7, '#c9c7bf');
  }
};
TIPO.esc = (t, b) => {
  // una planta larga con techo de tejas, cuerpo central con frontón y campana, y patio al frente
  const w = b.w * METROS,
    d = b.d * METROS,
    c = '#ddd3b8',
    z = '#4f7a80',
    T = '#e8e2d2',
    va = x => V(x, 1.2, 1.5, 2.1, { marco: T, guarda: T, trav: [0.65], hojas: 2, tipo: 2 });
  pisoVereda(t, w + 0.4, d + 1.2);
  t.puerta = [0, d / 2 + 1];
  cuerpo(t, {
    w,
    d: d - 0.8,
    z: -0.4,
    h: 4.2,
    col: c,
    zoc: { h: 1.0, col: z },
    s: [...fila(3, -6.3, -2.9, va), ...fila(3, 2.9, 6.3, va)],
    e: fila(2, -1.7, 1.7, va),
    o: fila(2, -1.7, 1.7, va),
    n: fila(6, -6.2, 6.2, va)
  });
  t.en(0, 0, -0.4, 0, () => cuatroAguas(t, w, d - 0.8, 4.2, 2.1, { col: '#96543e', al: 0.55 }));
  const P = 3.9;
  cuerpo(t, {
    w: P,
    d: d - 0.6,
    h: 6,
    col: c,
    zoc: { h: 1.0, col: z },
    sin: 'n',
    s: [
      D(0, 1.8, 3.1, { y: 0.25, arco: 'medio', hojas: 2, col: '#3f6268', marco: T }),
      V(0, 4.3, 1.1, 1.2, { marco: T, guarda: T, tipo: 2 })
    ]
  });
  t.en(0, 0, 0, PI / 2, () => dosAguas(t, d - 0.6, P, 6, 1.5, { col: '#96543e', muro: { col: c }, al: 0.3, av: 0.3, canaleta: 0, ojo: 0 }));
  t.lado('s', P, d - 0.6, () => {
    for (const x of [-1.7, 1.7]) t.caja('liso', x, 1, 0.05, 0.36, 5, 0.12, { col: T, sin: 'n' });
    t.caja('liso', 0, 3.52, 0.08, 3.4, 0.6, 0.1, { col: T, sin: 'n', piso: 1 });
    t.letras('ESCUELA', 0, 3.57, 0.14, 0.5, '#3f6268', { w: 2.3 });
    if (t.d) t.dibujo('reloj', 0, 6.65, 0.05, 0.85);
  });
  {
    const y = 7.55;
    t.caja('liso', 0, y, d / 2 - 1.4, 1.1, 0.3, 1.1, { col: T, fijo: 1 });
    for (const a of [-0.42, 0.42]) for (const e of [-0.42, 0.42]) t.caja('liso', a, y + 0.3, d / 2 - 1.4 + e, 0.16, 1, 0.16, { col: T });
    piramide(t, 'pizarra', 0, y + 1.3, d / 2 - 1.4, 0.75, 0.95, '#7a6a62');
    t.torno(
      'metal',
      0,
      y + 0.5,
      d / 2 - 1.4,
      [
        [0.3, 0],
        [0.2, 0.18],
        [0.16, 0.42],
        [0, 0.5]
      ],
      10,
      { col: BRONCE }
    );
  }
  for (let i = 0; i < 2; i++) t.caja('hormigon', 0, 0.06 + i * 0.1, d / 2 + 0.3 - i * 0.1, 2.8, 0.1, 0.9 - i * 0.3, { col: '#c2bbac' });
  bandera(t, -w / 2 + 0.9, 0.06, d / 2 + 0.7, 7, 1);
  if (t.d) {
    for (let i = 0; i < 3; i++)
      t.tubo(
        'metal',
        [
          [w * 0.2 + i * 0.5, 0.06, d / 2 + 0.35],
          [w * 0.2 + i * 0.5, 0.75, d / 2 + 0.4],
          [w * 0.2 + i * 0.5 + 0.25, 0.75, d / 2 + 0.6],
          [w * 0.2 + i * 0.5 + 0.25, 0.06, d / 2 + 0.65]
        ],
        0.025,
        5,
        { col: '#8d9294' }
      );
    cantero(t, -4.4, 0.06, d / 2 + 0.25, 4, 0.5, '#b5a998', ['#5d7a43', '#a55f68', '#c2934a']);
    banco(t, 5.6, 0.06, d / 2 + 0.3);
  }
};
TIPO.super = (t, b) => {
  // caja grande con frente vidriado, alero, cajones de fruta y changos
  const w = b.w * METROS,
    d = b.d * METROS,
    c = '#d9d4c6',
    rj = '#a5402f',
    H = 5.6;
  pisoVereda(t, w + 0.4, d + 3.8);
  t.puerta = [w * 0.22, d / 2 + 0.5];
  cuerpo(t, {
    w,
    d,
    h: H,
    col: c,
    tope: 1,
    zoc: { h: 0.5, mat: 'hormigon', col: '#8f8b82' },
    s: [
      V(-w * 0.17, 0.4, w * 0.54, 3, { tipo: 1, hojas: 6, marco: '#d5d8d5', mmat: 'metal', alf: 0 }),
      D(w * 0.22, 2.6, 3, { tipo: 'vidrio', hojas: 4, marco: '#d5d8d5' }),
      V(w * 0.4, 0.4, 2.2, 3, { tipo: 1, hojas: 2, marco: '#d5d8d5', mmat: 'metal', alf: 0 })
    ],
    e: [V(3, 0.4, 3.6, 3, { tipo: 1, hojas: 3, marco: '#d5d8d5', alf: 0 }), V(-3, 3.2, 4, 0.9, { tipo: 3, hojas: 4 })],
    o: [D(-2, 3.2, 3.4, { tipo: 'enrollar', col: '#a7adab' }), V(3, 3.2, 4, 0.9, { tipo: 3, hojas: 4 })],
    n: [D(-4, 3.2, 3.4, { tipo: 'enrollar', col: '#a7adab' }), D(1, 1, 2.2, { col: '#6b7072', mat: 'liso' })]
  });
  t.caja('metal', 0, 3.55, d / 2 + 0.75, w + 0.3, 0.4, 1.7, { col: rj, piso: 1, fijo: 1 });
  t.caja('metal', -w * 0.1, 4.1, d / 2 + 0.12, w * 0.62, 1.7, 0.22, { col: rj, fijo: 1, piso: 1 });
  t.letras('SUPERMERCADO', -w * 0.1, 4.4, d / 2 + 0.24, 1.15, '#f0ebdd', { w: 8.6 });
  azotea(t, w, d, H, { p: 0.8, col: c, cop: rj, piso: 'hormigon', cpiso: '#a9a79f' });
  equipo(t, -4.5, H + 0.05, -1.5, 3, 1.5, 1.8, 2);
  equipo(t, 1.5, H + 0.05, -2.8, 3, 1.5, 1.8, 2);
  equipo(t, 5.4, H + 0.05, 1, 1.6, 1, 1.2);
  for (const x of [-6, 0, 4]) eolico(t, x, H + 0.05, 2.6);
  if (t.d)
    t.tubo(
      'metal',
      [
        [-3, H + 0.5, -1.5],
        [0, H + 0.5, -1.5],
        [0, H + 0.5, -2.8]
      ],
      0.12,
      6,
      { col: '#b4b8b6' }
    );
  for (const x of [-7, -2.4, 2, 7])
    if (t.d)
      t.tubo(
        'metal',
        [
          [x, 0.06, d / 2 + 1.5],
          [x, 3.55, d / 2 + 1.5]
        ],
        0.06,
        7,
        { col: '#c5c9c6' }
      );
  if (t.d) {
    const K = ['#b8502f', '#c99a3a', '#6d8f42', '#a33a30', '#cbbf8a', '#7a4a6a', '#c57a35'];
    for (let i = 0; i < 7; i++)
      for (let j = 0; j < 2; j++)
        t.en(
          -w * 0.43 + i * 0.98,
          0.5 + j * 0.32,
          d / 2 + 1.25 - j * 0.55,
          0,
          () => {
            t.caja('madera', 0, -0.24, 0, 0.92, 0.28, 0.5, { col: '#b8935f' });
            const c0 = K[(i + j * 3) % 7];
            for (let a = 0; a < 5; a++)
              for (let e = 0; e < 3; e++)
                t.torno(
                  'liso',
                  -0.34 + a * 0.17,
                  0.02,
                  -0.15 + e * 0.15,
                  [
                    [0.085, 0],
                    [0.06, 0.06],
                    [0, 0.08]
                  ],
                  5,
                  { col: tono(c0, t.entre(0.8, 1.15)), suave: 1 }
                );
          },
          0.3
        );
    for (let i = 0; i < 7; i++) {
      t.caja('madera', -w * 0.43 + i * 0.98, 0.06, d / 2 + 1.2, 0.08, 0.4, 0.6, { col: '#8a6a45' });
    }
    for (let i = 0; i < 6; i++)
      t.en(w * 0.36 + i * 0.26, 0.06, d / 2 + 0.9, PI / 2, () => {
        t.tubo(
          'metal',
          [
            [-0.45, 0.15, 0.25],
            [-0.45, 0.95, 0.25],
            [-0.45, 0.95, -0.25],
            [-0.45, 0.15, -0.25]
          ],
          0.015,
          3,
          { col: '#a9afb0' }
        );
        for (const y of [0.45, 0.62, 0.8])
          t.tubo(
            'metal',
            [
              [-0.4, y, 0.25],
              [0.4, y + 0.05, 0.2],
              [0.4, y + 0.05, -0.2],
              [-0.4, y, -0.25]
            ],
            0.01,
            3,
            { col: '#a9afb0' }
          );
      });
  }
};
TIPO.dist = (t, b) => {
  // depósito de chapa con tres dársenas en alto
  const w = b.w * METROS,
    d = b.d * METROS,
    c = '#9aa9aa',
    v = '#35575c',
    H = 7;
  pisoVereda(t, w + 1, d + 3, '#b4b0a6', 0.05, 'hormigon');
  t.puerta = [w / 2 - 1.2, d / 2 + 0.4];
  cuerpo(t, {
    w,
    d,
    h: H,
    mat: 'chapa',
    col: c,
    tope: 1,
    zoc: { h: 1.2, mat: 'hormigon', col: '#a5a198' },
    s: [
      ...[-6, -2, 2].map(x => D(x, 2.9, 3.1, { y: 1.2, tipo: 'enrollar', col: '#d5d8d5', marco: '#c9a93f' })),
      D(w / 2 - 1.2, 1.1, 2.3, { col: v, mat: 'liso' }),
      V(w / 2 - 2.9, 1.6, 1.4, 1.2, { tipo: 2 })
    ],
    e: fila(4, -4.5, 4.5, x => V(x, 5, 1.8, 0.9, { tipo: 3, trav: [0.5] })),
    o: fila(4, -4.5, 4.5, x => V(x, 5, 1.8, 0.9, { tipo: 3, trav: [0.5] })),
    n: [D(0, 4, 4.4, { tipo: 'enrollar', col: '#b9bdbb' })]
  });
  dosAguas(t, w, d, H, 1.5, { mat: 'chapa', col: '#b3bbba', muro: { mat: 'chapa', col: c }, al: 0.3, av: 0.15, borde: v, zinc: '#8d9798' });
  t.caja('metal', -2, 4.7, d / 2 + 0.9, 12.4, 0.14, 1.9, { col: v, piso: 1, fijo: 1 });
  if (t.d)
    for (const x of [-8, -4, 0, 4])
      t.tubo(
        'metal',
        [
          [x, 6.1, d / 2 + 0.05],
          [x, 4.85, d / 2 + 1.7]
        ],
        0.03,
        5,
        { col: '#8d9798' }
      );
  for (const x of [-6, -2, 2]) {
    for (const s of [-1.15, 1.15]) t.caja('liso', x + s, 0.55, d / 2 + 0.12, 0.3, 0.6, 0.24, { col: '#26282a' });
    t.caja('metal', x, 1.1, d / 2 + 0.25, 2, 0.1, 0.5, { col: '#8d9294' });
    if (t.d)
      for (const s of [-1.65, 1.65]) {
        t.cil('metal', x + s, 0.05, d / 2 + 0.9, 0.09, 1, 8, { col: '#c9a93f' });
      }
  }
  t.lado('s', w, d, () => {
    t.caja('metal', -1, 5.5, 0.08, 9, 1.1, 0.1, { col: v, fijo: 1 });
    t.letras('DISTRIBUIDORA', -1, 5.62, 0.135, 0.85, '#e8e6dc', { w: 6.6 });
    for (const [i, x] of [
      [1, -6],
      [2, -2],
      [3, 2]
    ])
      t.letras(String(i), x, 4.35, 0.02, 0.34, '#2f4a4e');
  });
  if (t.d) {
    for (const [x, z, h] of [
      [w / 2 - 0.9, d / 2 + 1.3, 1.2],
      [w / 2 - 2.3, d / 2 + 1.5, 0.7]
    ])
      pallet(t, x, 0.05, z, 1.1, h, 1, 'madera', '#b48f63', t.R() * 0.3);
    pallet(t, w / 2 - 0.9, 1.43, d / 2 + 1.3, 1, 0.5, 0.9, 'madera', '#a98a62');
    for (const x of [-6, 0, 6]) eolico(t, x, H + 1.45, 0);
  }
};

TIPO.inst = (t, b) => {
  // laboratorio con cúpula de observatorio, paneles e invernadero
  const w = b.w * METROS,
    d = b.d * METROS,
    c = '#d8dcd6',
    v = '#3c7f7a',
    H = 7.6,
    W = 10,
    X = -w / 2 + W / 2,
    mm = { marco: '#5a6467', mmat: 'metal', tipo: 2, alf: 0 };
  pisoVereda(t, w + 0.4, d + 1.2);
  t.puerta = [X + 1.4, d / 2 + 0.4];
  cuerpo(t, {
    w: W,
    d,
    h: H,
    x: X,
    col: c,
    zoc: { h: 0.5, mat: 'piedra', col: '#7f8a88' },
    tope: 1,
    s: [
      V(-2.4, 0.7, 4, 2.2, { ...mm, hojas: 4 }),
      D(1.4, 1.9, 2.8, { tipo: 'vidrio', piso: 2, marco: v }),
      V(3.7, 0.7, 1.6, 2.2, { ...mm }),
      V(0, 4.6, 8.8, 1.9, { ...mm, hojas: 8 })
    ],
    e: [V(-1.6, 4.6, 3, 1.9, { ...mm, hojas: 3 })],
    o: [V(0, 0.9, 5.4, 1.9, { ...mm, hojas: 5 }), V(0, 4.6, 5.4, 1.9, { ...mm, hojas: 5 })],
    n: [V(0, 4.6, 8, 1.6, { ...mm, hojas: 7 }), D(-3, 1.1, 2.2, { col: '#6b7072', mat: 'liso' })]
  });
  t.cornisa(
    W,
    d,
    3.55,
    [
      [0, 0],
      [0.14, 0],
      [0.14, 0.62],
      [0, 0.62]
    ],
    { x: X, col: v, mat: 'metal' }
  );
  t.letras('INSTITUTO', X - 1.6, 3.62, d / 2 + 0.15, 0.5, '#eef0ea');
  t.caja('metal', X + 1.4, 3.05, d / 2 + 0.7, 2.8, 0.16, 1.4, { col: v, piso: 1, fijo: 1 });
  azotea(t, W, d, H, { x: X, p: 0.6, col: c, cop: v });
  {
    const cx = X - 2.9,
      cz = -1.6,
      n = t.d ? 24 : 10;
    t.cil('revoque', cx, H, cz, 1.95, 1.3, n, { col: c });
    t.torno(
      'metal',
      cx,
      H + 1.3,
      cz,
      [
        [2.08, 0],
        [2.08, 0.2],
        ...Array.from({ length: 7 }, (_, i) => [1.98 * cos((((i / 6) * PI) / 2) * 0.995), 0.2 + 1.98 * sin(((i / 6) * PI) / 2)])
      ],
      n,
      { col: '#c9cfcf', suave: 1, fijo: 1 }
    );
    t.en(cx, H + 1.5, cz, 0.5, () => {
      let p = null;
      for (let i = 0; i <= 6; i++) {
        const a = (i / 6) * 1.75,
          q = [0, sin(a) * 2.02, cos(a) * 2.02];
        if (p) {
          t.viga('metal', p, q, 0.62, 0.05, { col: '#23282b', fijo: 1 });
          if (t.d) for (const s of [-0.4, 0.4]) t.viga('metal', [s, p[1], p[2]], [s, q[1], q[2]], 0.1, 0.16, { col: '#aeb5b5' });
        }
        p = q;
      }
      t.en(0, 0.5, 0.9, 0, () => t.cil('metal', 0, 0, 0, 0.22, 1.5, 10, { col: '#e3e4de' }), 0.9);
    });
  }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) solar(t, X - 0.1 + i * 1.3, H + 0.25, 2.3 - j * 1.7, 1.2, 1.05, 0.45);
  equipo(t, X + 3.4, H + 0.05, -2.8, 1.6, 1, 1.1);
  eolico(t, X + 1, H + 0.05, -2.8);
  {
    const gw = 4.4,
      gx = w / 2 - gw / 2,
      gd = d - 1.2,
      y = 2.5,
      hh = 1.4,
      fe = { col: '#dfe3df' };
    t.caja('ladrillo', gx, 0, 0, gw, 0.6, gd, { fijo: 1 });
    t.poli('tierra', [
      [gx - 2, 0.62, gd / 2 - 0.2],
      [gx + 2, 0.62, gd / 2 - 0.2],
      [gx + 2, 0.62, -gd / 2 + 0.2],
      [gx - 2, 0.62, -gd / 2 + 0.2]
    ]);
    for (const [k, a] of [
      ['s', gw],
      ['n', gw],
      ['e', gd],
      ['o', gd]
    ])
      t.lado(
        k,
        gw,
        gd,
        () => {
          const n = round(a / 1.1);
          if (t.d) for (let i = 0; i <= n; i++) t.caja('metal', -a / 2 + (a * i) / n, 0.6, 0, 0.06, y - 0.6, 0.06, fe);
          t.caja('metal', 0, y - 0.05, 0, a, 0.08, 0.08, { ...fe, fijo: 1 });
        },
        0,
        gx,
        0
      );
    for (const s of [-1, 1])
      for (let i = 0; i <= 6; i++) {
        const z = -gd / 2 + (gd * i) / 6;
        if (t.d || !(i % 6)) t.viga('metal', [gx + (s * gw) / 2, y, z], [gx, y + hh, z], 0.06, 0.06, { ...fe, fijo: 1 });
      }
    t.viga('metal', [gx, y + hh, -gd / 2], [gx, y + hh, gd / 2], 0.1, 0.1, { ...fe, fijo: 1 });
    for (const s of [-1, 1]) {
      const P = [
        [gx + (s * gw) / 2, y + 0.02, gd / 2],
        [gx + (s * gw) / 2, y + 0.02, -gd / 2],
        [gx, y + hh, -gd / 2],
        [gx, y + hh, gd / 2]
      ];
      t.poli('tela', s > 0 ? P : P.reverse(), { col: '#dfe8e0' });
    }
    for (let i = 0; i < 8; i++)
      for (const s of [-1.2, 0, 1.2])
        t.mata(
          gx + s,
          0.62,
          -gd / 2 + 0.6 + (i * (gd - 1.2)) / 7,
          0.5,
          t.entre(0.5, 1.1),
          t.uno(['#5d7a43', '#6d8f42', '#4f7040', '#8aa04e']),
          t.d ? 6 : 2
        );
  }
};
TIPO.tecno = (t, b) => {
  // caja oscura con gran vidriera, artefactos y un auto en exposición
  const w = b.w * METROS,
    d = b.d * METROS,
    c = '#4c5459',
    v = '#3f8f8a',
    H = 6.4,
    mm = { marco: '#23282b', mmat: 'metal', tipo: 1, alf: 0 };
  pisoVereda(t, w + 0.3, d + 1.6);
  t.puerta = [w * 0.3, d / 2 + 0.4];
  cuerpo(t, {
    w,
    d,
    h: H,
    col: c,
    mat: 'metal',
    tope: 1,
    pie: 0.8,
    s: [
      V(-w * 0.17, 0.25, w * 0.58, 4.2, { ...mm, hojas: 4, trav: [0.68] }),
      D(w * 0.3, 2.2, 3, { tipo: 'vidrio', marco: '#23282b' }),
      V(w * 0.3, 3.2, 2.2, 1.25, { ...mm })
    ],
    e: [V(-1.2, 0.25, 5, 4.2, { ...mm, hojas: 3, trav: [0.68] })],
    o: [V(1.2, 0.25, 5, 4.2, { ...mm, hojas: 3, trav: [0.68] })],
    n: [D(-3, 3, 3, { tipo: 'enrollar', col: '#a7adab' }), D(2, 1, 2.2, { col: '#6b7072', mat: 'liso' })]
  });
  t.cornisa(
    w,
    d,
    4.75,
    [
      [0, 0],
      [0.16, 0],
      [0.16, 0.28],
      [0, 0.28]
    ],
    { col: v, mat: 'metal' }
  );
  t.letras('ELECTRO Y AUTOS', 0, 5.2, d / 2 + 0.03, 0.85, '#e8ebe6', { w: 6.4 });
  t.lado('e', w, d, () => t.letras('ELECTRO Y AUTOS', 0, 5.2, 0.03, 0.8, '#e8ebe6', { w: 5.4 }));
  azotea(t, w, d, H, { p: 0.5, col: c, mat: 'metal', cop: v, piso: 'hormigon', cpiso: '#8f8f8a' });
  for (let i = 0; i < 5; i++) solar(t, -w * 0.36 + i * 2, H + 0.2, 1, 1.8, 1.6, 0.4);
  equipo(t, 3, H + 0.05, -2.6, 2, 1.2, 1.3, 2);
  t.caja('metal', w * 0.3, 3.02, d / 2 + 0.6, 2.8, 0.14, 1.2, { col: v, piso: 1, fijo: 1 });
  if (t.d) {
    for (const [i, x] of [-5.6, -4.7, -3.8].entries()) {
      t.caja('liso', x, 0.06, d / 2 + 0.5, 0.7, [1.75, 0.9, 0.9][i], 0.65, { col: ['#c8ccca', '#e4e4de', '#d9dbd6'][i] });
      if (i) {
        t.en(x, 0.5, d / 2 + 0.83, 0, () =>
          t.poli(
            'metal',
            Array.from({ length: 12 }, (_, k) => [cos((k * PI) / 6) * 0.22, sin((k * PI) / 6) * 0.22, 0.01]),
            { col: '#3a4045' }
          )
        );
      } else t.caja('metal', x + 0.27, 0.8, d / 2 + 0.84, 0.03, 0.7, 0.03, { col: '#7f8688' });
    }
    maceta(t, w * 0.46, 0.06, d / 2 + 0.5, 0.28, '#33383b');
  }
};
TIPO.bar = (t, b) => {
  // hotel arriba, bar en la esquina con mesas en la vereda
  const w = b.w * METROS,
    d = b.d * METROS,
    c = '#c98a5a',
    T = '#e8decb',
    H = 10.6,
    vd = '#2f5a44',
    ve = (x, y) => V(x, y, 1.1, 2.1, { guarda: T, dintel: T, tipo: 0, marco: '#4a3a2c', luz: undefined });
  pisoVereda(t, w + 0.3, d + 4.6);
  t.puerta = [0, d / 2 + 0.4];
  const alt = (L, xs) => [4.6, 7.7].flatMap(y => xs.map(x => ve(x, y)));
  cuerpo(t, {
    w,
    d,
    h: H,
    col: c,
    tope: 1,
    zoc: { h: 0.8, mat: 'losa', col: vd },
    s: [
      V(-3.6, 0.8, 3.4, 2.3, { tipo: 1, hojas: 4, marco: vd, trav: [0.75] }),
      D(0, 1.6, 3.1, { tipo: 'vidrio', marco: vd, trav: 1 }),
      V(3.6, 0.8, 3.4, 2.3, { tipo: 1, hojas: 4, marco: vd, trav: [0.75] }),
      ...alt(w, [-4, 0, 4])
    ],
    e: [
      V(-1.6, 0.8, 3.4, 2.3, { tipo: 1, hojas: 4, marco: vd, trav: [0.75] }),
      D(2.6, 1.1, 2.6, { col: '#4a3a2c' }),
      ...alt(d, [-2.4, 0, 2.4])
    ],
    o: alt(d, [-2.4, 0, 2.4]),
    n: [D(3, 1, 2.2, { col: '#6b7072', mat: 'liso' }), ...alt(w, [-3.6, 0, 3.6])]
  });
  t.lado('s', w, d, () => {
    t.caja('madera', 0, 3.4, 0.08, w - 0.3, 0.72, 0.14, { col: vd, sin: 'n', piso: 1, fijo: 1 });
    t.letras('BAR', 0, 3.45, 0.16, 0.62, '#e9d9a8', { w: 2 });
    for (const x of [-3.6, 3.6]) toldo(t, x, 3.4, 3.9, { col: vd, s: 1.7, c: 0.6 });
    for (const y of [4.45, 7.55])
      for (const x of [-4, 0, 4]) {
        t.caja('liso', x, y, 0.42, 1.9, 0.13, 0.84, { col: T, piso: 1, fijo: 1 });
        t.en(x, y + 0.13, 0.8, 0, () => baranda(t, -0.93, 0.93, 0, 0, { h: 0.85, paso: 0.17 }));
        if (t.d)
          for (const s of [-1, 1])
            t.viga('metal', [x + s * 0.93, y + 0.95, 0.02], [x + s * 0.93, y + 0.95, 0.82], 0.04, 0.04, { col: HIERRO });
        if (t.d && t.R() < 0.5) t.mata(x + t.entre(-0.5, 0.5), y + 0.12, 0.62, 0.28, 0.4, '#5d7a43', 6);
      }
  });
  t.cornisa(
    w,
    d,
    4.2,
    [
      [0, 0],
      [0.1, 0.04],
      [0.1, 0.2],
      [0, 0.24]
    ],
    { col: T }
  );
  t.cornisa(
    w,
    d,
    H - 0.1,
    [
      [0, 0],
      [0.1, 0.05],
      [0.14, 0.2],
      [0.4, 0.36],
      [0.44, 0.5],
      [0.44, 0.62],
      [0, 0.68]
    ],
    { col: T }
  );
  azotea(t, w, d, H + 0.5, { p: 0.6, col: c, cop: T });
  tanque(t, -3, H + 0.55, -2, 0.7, '#b9b3a4');
  chimenea(t, 3.6, H + 0.5, -2.4, 2, { mat: 'metal', col: '#a9afb0', s: 0.5 });
  equipo(t, 0.6, H + 0.55, -1.8, 1.6, 1, 1.1);
  t.en(w / 2 + 0.1, 6, d / 2 - 0.4, 0, () => {
    t.caja('metal', 0.5, 0, 0, 0.85, 3.4, 0.24, { col: vd, fijo: 1, piso: 1 });
    for (const s of [0, PI])
      t.en(0.5, 1.7, 0, s, () => t.en(0, 0, 0.13, 0, () => t.letras('HOTEL', 0, -0.34, 0, 0.68, '#e9d9a8', { w: 2.9 }), 0, PI / 2));
    for (const y of [0.4, 3]) t.viga('metal', [-0.15, y, 0], [0.1, y, 0], 0.06, 0.06, { col: HIERRO });
  });
  if (t.d)
    for (const [x, z] of [
      [-4.6, 1.1],
      [-2.5, 1.7],
      [2.6, 1.7],
      [4.7, 1.1]
    ])
      t.en(x, 0.06, d / 2 + z, t.R(), () => {
        t.cil('metal', 0, 0, 0, 0.22, 0.03, 10, { col: HIERRO });
        t.cil('metal', 0, 0, 0, 0.035, 0.72, 6, { col: HIERRO });
        t.cil('madera', 0, 0.72, 0, 0.4, 0.035, 14, { col: '#8a5f3c' });
        for (let i = 0; i < 3; i++)
          t.en(0, 0, 0, i * 2.09, () => {
            t.caja('madera', 0, 0.42, 0.72, 0.4, 0.04, 0.4, { col: '#6e4a30', piso: 1 });
            t.caja('madera', 0, 0.62, 0.91, 0.4, 0.26, 0.03, { col: '#6e4a30' });
            for (const a of [-0.17, 0.17])
              for (const e of [0.55, 0.9])
                t.tubo(
                  'metal',
                  [
                    [a, 0, e],
                    [a, e > 0.8 ? 0.86 : 0.42, e]
                  ],
                  0.014,
                  3,
                  { col: HIERRO }
                );
          });
      });
  for (const s of [-1, 1]) cantero(t, s * (w / 2 - 0.4), 0.06, d / 2 + 2, 0.5, 0.5, '#5b6062', ['#4f7040']);
};
TIPO.trans = (t, b) => {
  // terminal: cuerpo vidriado con reloj y un gran alero sobre las plataformas
  const w = b.w * METROS,
    d = b.d * METROS,
    c = '#d6d0c2',
    v = '#3f5f8a',
    H = 5.4,
    D1 = 4.6,
    z = -d / 2 + D1 / 2,
    mm = { marco: '#4a5254', mmat: 'metal', tipo: 2, alf: 0 };
  pisoVereda(t, w + 0.6, d + 1, '#c3bdb0', 0.08);
  t.puerta = [0, z + D1 / 2 + 0.3];
  cuerpo(t, {
    w,
    d: D1,
    z,
    h: H,
    col: c,
    tope: 1,
    zoc: { h: 0.6, mat: 'piedra', col: '#8f887c' },
    s: [
      V(-5.2, 0.6, 4.4, 2.9, { ...mm, hojas: 5 }),
      D(0, 2.8, 3.1, { tipo: 'vidrio', piso: 2, hojas: 4, marco: v }),
      V(5.2, 0.6, 4.4, 2.9, { ...mm, hojas: 5 })
    ],
    e: [V(0, 0.8, 2.8, 2.4, { ...mm, hojas: 3 })],
    o: [V(0, 0.8, 2.8, 2.4, { ...mm, hojas: 3 })],
    n: fila(5, -6, 6, x => V(x, 1.6, 1.8, 1.2, { ...mm }))
  });
  azotea(t, w, D1, H, { z, p: 0.5, col: c, cop: v });
  equipo(t, -5, H + 0.05, z, 2, 1.1, 1.2, 2);
  equipo(t, 5, H + 0.05, z, 2, 1.1, 1.2, 2);
  t.caja('revoque', 0, 0, z + 0.1, 2.6, 10.5, 1.9, { col: '#e3ddcf', fijo: 1, sin: '' });
  t.caja('metal', 0, 10.5, z + 0.1, 2.9, 0.18, 2.2, { col: v, piso: 1, fijo: 1 });
  for (const k of ['s', 'n']) t.lado(k, 2.6, 1.9, () => t.dibujo('reloj', 0, 9.2, 0.03, 1.7), 0, 0, z + 0.1);
  for (const k of ['e', 'o']) t.lado(k, 2.6, 1.9, () => t.dibujo('reloj', 0, 9.2, 0.03, 1.5), 0, 0, z + 0.1);
  {
    const y = 4.1,
      z0 = z + D1 / 2 + 0.1,
      z1 = d / 2 + 0.2;
    t.poli(
      'chapa',
      [
        [-w / 2, y + 0.5, z1],
        [w / 2, y + 0.5, z1],
        [w / 2, y + 0.12, z0],
        [-w / 2, y + 0.12, z0]
      ],
      { col: '#c3c8c6' }
    );
    t.poli(
      'chapa',
      [
        [-w / 2, y - 0.02, z0],
        [w / 2, y - 0.02, z0],
        [w / 2, y + 0.34, z1],
        [-w / 2, y + 0.34, z1]
      ],
      { col: '#8f9694', f: 0.7 }
    );
    t.caja('metal', 0, y + 0.2, z1, w, 0.5, 0.1, { col: v, piso: 1, fijo: 1 });
    for (const s of [-1, 1])
      t.poli(
        'metal',
        s > 0
          ? [
              [w / 2, y - 0.02, z0],
              [w / 2, y + 0.3, z1],
              [w / 2, y + 0.5, z1],
              [w / 2, y + 0.12, z0]
            ].reverse()
          : [
              [-w / 2, y - 0.02, z0],
              [-w / 2, y + 0.3, z1],
              [-w / 2, y + 0.5, z1],
              [-w / 2, y + 0.12, z0]
            ],
        { col: v }
      );
    t.letras('TERMINAL', 0, y + 0.22, z1 + 0.06, 0.46, '#eef0ea', { w: 2.6 });
    for (let i = 0; i < 5; i++) {
      const x = -w / 2 + 0.8 + (i * (w - 1.6)) / 4;
      t.cil('metal', x, 0.08, z1 - 1, 0.12, y + 0.25, 9, { col: '#d9dbd6' });
      if (t.d) t.viga('metal', [x, y - 0.2, z1 - 1], [x, y + 0.3, z1 - 0.1], 0.08, 0.1, { col: '#d9dbd6' });
      if (i < 4) {
        const m = x + (w - 1.6) / 8;
        t.caja('hormigon', m, 0.08, z1 - 0.35, 2.6, 0.16, 1.1, { col: '#cbb35a', fijo: 1 });
        if (t.d) {
          t.letras(String(i + 1), m, 3.35, z1 - 0.98, 0.5, '#eef0ea', { w: 2 });
          t.caja('metal', m, 3.3, z1 - 1.05, 0.7, 0.6, 0.1, { col: v, piso: 1 });
          t.tubo(
            'metal',
            [
              [m, 3.9, z1 - 1.05],
              [m, 4.35, z1 - 1.05]
            ],
            0.03,
            4,
            { col: '#d9dbd6' }
          );
          if (i % 3) banco(t, m, 0.08, z0 + 0.9);
        }
      }
    }
  }
  t.lado(
    's',
    w,
    D1,
    () => {
      t.letras('PASAJES', -5.2, 3.62, 0.03, 0.42, v);
    },
    0,
    0,
    z
  );
};
TIPO.fab = (t, b) => {
  // nave de ladrillo con techo en diente de sierra y chimenea
  const w = b.w * METROS,
    d = b.d * METROS,
    H = 5.6,
    n = 4,
    sw = w / n,
    hs = 2.3,
    lad = { mat: 'ladrillo', col: '#ffffff' },
    vf = { tipo: 3, hojas: 4, trav: [0.33, 0.66], marco: '#4a5a54', arco: 'rebajado', dintel: 0 };
  pisoVereda(t, w + 0.8, d + 1.4, '#b4b0a6', 0.05, 'hormigon');
  t.puerta = [6.07, d / 2 + 0.4];
  cuerpo(t, {
    w,
    d,
    h: H,
    ...lad,
    tope: 1,
    zoc: { h: 0.8, mat: 'hormigon', col: '#a09a8e' },
    s: [
      ...[-6.07, -2.02, 2.02].map(x => V(x, 1.4, 2.3, 2.7, vf)),
      D(6.07, 3.2, 3.9, { tipo: 'porton', col: '#46605a', filas: 2, cols: 4 })
    ],
    e: fila(3, -2.8, 2.8, x => V(x, 1.4, 1.9, 2.7, vf)),
    o: fila(3, -2.8, 2.8, x => V(x, 1.4, 1.9, 2.7, vf)),
    n: fila(5, -6.4, 6.4, x => V(x, 1.4, 2, 2.7, vf))
  });
  t.cornisa(
    w,
    d,
    H - 0.3,
    [
      [0, 0],
      [0.1, 0.05],
      [0.1, 0.2],
      [0.18, 0.25],
      [0.18, 0.4],
      [0, 0.42]
    ],
    { col: '#c9bfa9' }
  );
  if (t.d)
    for (const k of ['s', 'n'])
      t.lado(k, w, d, () => {
        for (let i = 0; i <= n; i++)
          t.caja('ladrillo', -w / 2 + i * sw + (i ? (i === n ? -0.2 : 0) : 0.2), 0, 0.08, 0.42, H - 0.3, 0.18, { sin: 'n' });
      });
  for (let i = 0; i < n; i++) {
    const x0 = -w / 2 + i * sw,
      x1 = x0 + sw,
      e = d / 2;
    for (const s of [1, -1])
      t.poli(
        'ladrillo',
        s > 0
          ? [
              [x0, H, e],
              [x1, H, e],
              [x0, H + hs, e]
            ]
          : [
              [x1, H, -e],
              [x0, H, -e],
              [x0, H + hs, -e]
            ],
        {}
      );
    t.poli(
      'chapa',
      [
        [x0 - 0.12, H + hs + 0.14, e + 0.15],
        [x1, H + 0.08, e + 0.15],
        [x1, H + 0.08, -e - 0.15],
        [x0 - 0.12, H + hs + 0.14, -e - 0.15]
      ],
      { col: '#a8a9a4', giro: 1 }
    );
    for (const s of [1, -1])
      t.viga('metal', [x0 - 0.12, H + hs + 0.06, s * (e + 0.13)], [x1, H, s * (e + 0.13)], 0.06, 0.16, { col: '#6f6a60', fijo: 1 });
    t.en(x0, H, 0, -PI / 2, () => {
      t.poli(
        'metal',
        [
          [-e, 0, 0.02],
          [e, 0, 0.02],
          [e, hs, 0.02],
          [-e, hs, 0.02]
        ],
        { col: '#4a5a54' }
      );
      for (let j = 0; j < (t.d ? 4 : 1); j++) {
        const L = d / (t.d ? 4 : 1);
        t.cristal(-e + L * (j + 0.5), 0.35, L - 0.25, hs - 0.6, 0.05, { tipo: 3 });
        if (t.d)
          for (let k = 1; k < 4; k++)
            t.caja('metal', -e + L * j + (L * k) / 4, 0.35, 0.06, 0.05, hs - 0.6, 0.05, { col: '#4a5a54', sin: 'nt' });
      }
    });
  }
  {
    const x = -w / 2 + 1.6,
      z = -d / 2 - 1.4;
    t.caja('ladrillo', x, 0, z, 2.2, 2.6, 2.2, { fijo: 1 });
    t.torno(
      'hormigon',
      x,
      2.6,
      z,
      [
        [1.1, 0],
        [1, 0.2],
        [0.95, 0.2]
      ],
      14,
      { col: '#b5aea2' }
    );
    t.torno(
      'ladrillo',
      x,
      2.7,
      z,
      [
        [0.92, 0],
        [0.62, 13],
        [0.78, 13.3],
        [0.78, 13.9],
        [0.6, 14],
        [0.45, 13.7]
      ],
      t.d ? 16 : 7,
      { fijo: 1 }
    );
    if (t.d)
      for (const y of [4, 7, 10, 13])
        t.torno(
          'metal',
          x,
          2.7 + y,
          z,
          [
            [0.95 - y * 0.023, 0],
            [0.95 - y * 0.023, 0.1]
          ],
          14,
          { col: '#5a4a40' }
        );
    vigia(t, x, 16.8, z);
  }
  t.caja('metal', -2.02, 4.3, d / 2 + 0.22, 6.4, 0.9, 0.08, { col: '#33433f', fijo: 1, piso: 1 });
  t.letras('METALÚRGICA', -2.02, 4.36, d / 2 + 0.27, 0.78, '#e8dfc8', { w: 5.4 });
  if (t.d) {
    pallet(t, -w * 0.42, 0.05, d / 2 + 0.9, 1.2, 0.8, 1, 'metal', '#8d8f8c');
    for (let i = 0; i < 5; i++)
      t.en(-w * 0.28, 0.2 + floor(i / 3) * 0.2, d / 2 + 0.6 + (i % 3) * 0.2 + (i > 2 ? 0.1 : 0), 0, () =>
        t.tubo(
          'metal',
          [
            [-1.4, 0, 0],
            [1.4, 0, 0]
          ],
          0.09,
          7,
          { col: '#8a7a6c' }
        )
      );
    farol(t, 6.07, 4.5, d / 2);
  }
};
const ladrillos = (t, x, z, n = 2, col = '#ffffff', mat = 'ladrillo') => {
  for (let i = 0; i < n; i++)
    pallet(t, x + (i % 3) * 1.35, 0, z + floor(i / 3) * 1.3, 1.1, t.entre(0.75, 1.05), 1.05, mat, col, t.entre(-0.05, 0.05));
};
TIPO.obra = (t, b) => {
  // oficina de la constructora con grúa torre y acopio
  const w = b.w * METROS,
    d = b.d * METROS,
    or = '#c0672f',
    W = 5,
    E = 4.2,
    X = -w / 2 + W / 2,
    Z = -d / 2 + E / 2 + 0.3;
  t.poli(
    'tierra',
    [
      [-w / 2, 0.03, d / 2],
      [w / 2, 0.03, d / 2],
      [w / 2, 0.03, -d / 2],
      [-w / 2, 0.03, -d / 2]
    ],
    { col: '#d9cdb8' }
  );
  t.puerta = [X + 1.4, Z + E / 2 + 0.3];
  cuerpo(t, {
    w: W,
    d: E,
    x: X,
    z: Z,
    h: 5.6,
    mat: 'chapa',
    col: or,
    tope: 1,
    zoc: { h: 0.3, mat: 'hormigon', col: '#a5a198' },
    s: [
      V(-1.1, 1, 1.9, 1.2, { tipo: 2 }),
      D(1.4, 1, 2.15, { col: '#e3ddcf', mat: 'liso' }),
      V(-1.1, 3.7, 1.9, 1.2, { tipo: 2 }),
      V(1.3, 3.7, 1.4, 1.2, { tipo: 2 })
    ],
    e: [V(0, 3.7, 1.6, 1.2, { tipo: 2 })],
    o: [V(0, 1, 1.6, 1.2, { tipo: 2 })]
  });
  t.cornisa(
    W,
    E,
    2.7,
    [
      [0, 0],
      [0.06, 0],
      [0.06, 0.3],
      [0, 0.3]
    ],
    { x: X, z: Z, col: '#e3ddcf', mat: 'metal' }
  );
  azotea(t, W, E, 5.6, { x: X, z: Z, p: 0.25, mat: 'metal', col: or, cop: '#e3ddcf' });
  t.letras('CONSTRUCTORA', X, 2.98, Z + E / 2 + 0.03, 0.55, '#f0ebdd', { w: 3.8 });
  equipo(t, X - 1, 5.65, Z, 1.2, 0.8, 0.9);
  {
    const x = w / 2 - 1.3,
      z = -d / 2 + 1.6,
      a = '#cda035',
      h = 19;
    t.caja('hormigon', x, 0, z, 2.6, 0.5, 2.6, { col: '#b3afa6', fijo: 1 });
    reticula(t, [x, 0.5, z], [x, h, z], 0.62, 0.62, 15, a, 0.055);
    t.caja('metal', x, h, z, 1.7, 0.35, 1.7, { col: '#8a7a35', fijo: 1 });
    t.caja('metal', x, h + 0.35, z + 1.15, 1.1, 1.7, 1.1, { col: '#e3ddcf', fijo: 1, piso: 1 });
    for (const k of ['s', 'e', 'o']) t.lado(k, 1.1, 1.1, () => t.cristal(0, 0.1, 0.9, 1, 0.02, { tipo: 3, luz: 1 }), h + 0.85, x, z + 1.15);
    reticula(t, [x, h + 0.3, z], [x, h + 4.4, z], 0.5, 0.1, 4, a, 0.05);
    t.en(x, h + 1.0, z, 0.55, () => {
      reticula(t, [-0.5, 0, 0], [-15.5, 0, 0], 0.42, 0.3, 16, a, 0.045);
      reticula(t, [0.5, 0, 0], [5.4, 0, 0], 0.42, 0.4, 5, a, 0.05);
      t.caja('hormigon', 4.6, -1.5, 0, 1.4, 1.7, 0.9, { col: '#a5a198', fijo: 1, piso: 1 });
      for (const q of [-13, -7, 5])
        t.tubo(
          'metal',
          [
            [0, 3.3, 0],
            [q, 0.35, 0]
          ],
          0.03,
          4,
          { col: '#5a5f60' }
        );
      t.caja('metal', -10.5, -0.75, 0, 0.8, 0.3, 0.7, { col: '#5a5f60', piso: 1 });
      t.tubo(
        'metal',
        [
          [-10.5, -0.7, 0],
          [-10.5, -8.5, 0]
        ],
        0.02,
        3,
        { col: '#3a3f42' }
      );
      t.caja('metal', -10.5, -9, 0, 0.3, 0.5, 0.2, { col: '#b0402f' });
    });
    vigia(t, x, h + 4.5, z);
  }
  ladrillos(t, 0.9, d / 2 - 2.6, t.d ? 5 : 2);
  montana(t, 'arena', -w / 2 + 1.6, d / 2 - 1.1, 1.3, 1, '#e6d9bd');
  if (t.d) {
    for (let i = 0; i < 6; i++)
      t.tubo(
        'metal',
        [
          [-1.4 + i * 0.1, 0.1, d / 2 - 0.4],
          [-1.4 + i * 0.1, 0.1, d / 2 - 3.6]
        ],
        0.025,
        4,
        { col: '#8a5a42' }
      );
    cerco(
      t,
      [
        [-w / 2, d / 2],
        [-w / 2, -d / 2],
        [w / 2, -d / 2],
        [w / 2, d / 2]
      ],
      1.9
    );
  }
};
TIPO.obr2 = (t, b) => {
  // la otra constructora: galpón azul, excavadora y acopio
  const w = b.w * METROS,
    d = b.d * METROS,
    az = '#3f6284',
    W = 5.6,
    E = 5,
    X = -w / 2 + W / 2,
    Z = -d / 2 + E / 2 + 0.3;
  t.poli(
    'tierra',
    [
      [-w / 2, 0.03, d / 2],
      [w / 2, 0.03, d / 2],
      [w / 2, 0.03, -d / 2],
      [-w / 2, 0.03, -d / 2]
    ],
    { col: '#d9cdb8' }
  );
  t.puerta = [X - 1.9, Z + E / 2 + 0.3];
  cuerpo(t, {
    w: W,
    d: E,
    x: X,
    z: Z,
    h: 4.4,
    mat: 'chapa',
    col: az,
    tope: 1,
    zoc: { h: 0.5, mat: 'hormigon', col: '#a5a198' },
    s: [D(-1.9, 1, 2.15, { col: '#e3ddcf', mat: 'liso' }), D(0.9, 3, 3, { tipo: 'enrollar', col: '#c9ccc8' })],
    e: [V(0, 2.4, 2, 0.9, { tipo: 3 })],
    o: [V(0, 1.4, 1.8, 1.2, { tipo: 2 })]
  });
  t.en(X, 0, Z, 0, () =>
    dosAguas(t, W, E, 4.4, 1.1, {
      mat: 'chapa',
      col: '#b3bbba',
      muro: { mat: 'chapa', col: az },
      al: 0.25,
      av: 0.15,
      borde: '#e3ddcf',
      zinc: '#8d9798'
    })
  );
  t.letras('CONSTRUCTORA', X, 3.62, Z + E / 2 + 0.03, 0.62, '#f0ebdd', { w: 3.6 });
  excavadora(t, 1.2, d / 2 - 1.6, -0.25);
  ladrillos(t, w / 2 - 2.6, -d / 2 + 1, t.d ? 4 : 2, '#d5d2ca', 'bloque');
  montana(t, 'grava', w / 2 - 1.3, -0.3, 1.2, 1, '#cfccc4');
  if (t.d)
    cerco(
      t,
      [
        [-w / 2, d / 2],
        [-w / 2, -d / 2],
        [w / 2, -d / 2],
        [w / 2, d / 2]
      ],
      1.9
    );
};
const rueda = (t, x, y, z, r = 0.33, e = 0.22) => {
  t.torno(
    'liso',
    x,
    y,
    z,
    [
      [r * 0.6, 0],
      [r, 0.03],
      [r, e - 0.03],
      [r * 0.6, e],
      [r * 0.55, e * 0.4],
      [0, e * 0.4]
    ],
    t.d ? 12 : 6,
    { col: '#2b2c2d' }
  );
};
TIPO.tall = (t, b) => {
  // taller mecánico: dos portones, uno abierto con la fosa a la vista, y cubiertas apiladas
  const w = b.w * METROS,
    d = b.d * METROS,
    c = '#c7bfae',
    v = '#8f3b2c',
    H = 5;
  pisoVereda(t, w + 0.4, d + 1.4, '#a9a59b', 0.05, 'hormigon');
  t.puerta = [w / 2 - 1.3, d / 2 + 0.3];
  cuerpo(t, {
    w,
    d,
    h: H,
    col: c,
    tope: 1,
    zoc: { h: 1.1, col: v },
    s: [
      D(-3.2, 3.2, 3.2, { tipo: 'enrollar', col: '#b4b8b6' }),
      D(0.4, 3.2, 3.2, { tipo: 'vidrio', piso: 3, hojas: 1, marco: '#33383b' }),
      D(w / 2 - 1.3, 1, 2.15, { col: v, mat: 'liso' }),
      V(w / 2 - 1.3, 2.6, 1, 0.6, { tipo: 3 })
    ],
    e: [V(0, 2.2, 3, 1.3, { tipo: 3, hojas: 4, trav: [0.5] })],
    o: [V(0, 2.2, 3, 1.3, { tipo: 3, hojas: 4, trav: [0.5] })],
    n: [V(-2.4, 2.2, 2, 1.1, { tipo: 3, hojas: 3 }), V(2.4, 2.2, 2, 1.1, { tipo: 3, hojas: 3 })]
  });
  unAgua(t, w - 0.2, d - 0.3, H - 0.1, 0.8, { al: 0, av: 0, col: '#a9aeac', muro: { col: c } });
  t.lado('s', w, d, () => {
    t.caja('revoque', 0, H - 0.1, -0.1, w, 1, 0.22, { col: c, fijo: 1 });
    t.caja('metal', -1.2, 3.75, 0.06, 6.6, 0.95, 0.1, { col: v, fijo: 1 });
    t.letras('TALLER', -1.2, 3.82, 0.125, 0.8, '#efe6cf', { w: 3.2 });
  });
  eolico(t, -2, H + 0.5, 0);
  eolico(t, 2, H + 0.5, 0);
  for (const [x, n] of [
    [-w / 2 + 0.5, 5],
    [-w / 2 + 1.0, 0],
    [-1.4, 4],
    [2.35, 3]
  ])
    for (let i = 0; i < (t.d ? n : min(n, 2)); i++) rueda(t, x + t.entre(-0.03, 0.03), 0.05 + i * 0.22, d / 2 + 0.42);
  if (t.d) {
    t.cil('metal', 2.95, 0.05, d / 2 + 0.4, 0.29, 0.88, 12, { col: '#3f6284' });
    t.cil('metal', w / 2 - 0.4, 0.05, d / 2 + 0.4, 0.29, 0.88, 12, { col: '#8a5a35' });
    t.poli(
      'asfalto',
      [
        [-1.6, 0.058, d / 2 + 0.65],
        [0.9, 0.058, d / 2 + 0.65],
        [1.2, 0.058, d / 2 + 0.1],
        [-1.2, 0.058, d / 2 + 0.1]
      ],
      { col: '#8a8580' }
    );
    farol(t, 0, 4.9, d / 2);
  }
};
TIPO.acei = (t, b) => {
  // planta alta, batería de silos, noria con cinta y chimenea
  const w = b.w * METROS,
    d = b.d * METROS,
    c = '#b9beb8',
    v = '#a8872f',
    W = 8.4,
    X = -w / 2 + W / 2,
    E = 7,
    Z = -d / 2 + E / 2;
  t.poli(
    'hormigon',
    [
      [-w / 2, 0.04, d / 2],
      [w / 2, 0.04, d / 2],
      [w / 2, 0.04, -d / 2],
      [-w / 2, 0.04, -d / 2]
    ],
    { col: '#b4b0a6' }
  );
  t.puerta = [X + 3, Z + E / 2 + 0.3];
  cuerpo(t, {
    w: W,
    d: E,
    x: X,
    z: Z,
    h: 8,
    mat: 'chapa',
    col: c,
    tope: 1,
    zoc: { h: 1.4, mat: 'hormigon', col: '#a5a198' },
    s: [
      D(-1.6, 3.6, 3.9, { tipo: 'enrollar', col: '#d5d8d5' }),
      D(3, 1, 2.15, { col: '#46605a', mat: 'liso' }),
      ...fila(3, -2.8, 2.8, x => V(x, 6, 1.8, 1, { tipo: 3, trav: [0.5] }))
    ],
    o: fila(3, -2.2, 2.2, x => V(x, 6, 1.5, 1, { tipo: 3, trav: [0.5] })),
    e: [V(0, 6, 3, 1, { tipo: 3, hojas: 4 })]
  });
  t.en(X, 0, Z, 0, () =>
    dosAguas(t, W, E, 8, 1.3, {
      mat: 'chapa',
      col: '#a9b0ae',
      muro: { mat: 'chapa', col: c },
      al: 0.25,
      av: 0.15,
      borde: v,
      zinc: '#8d9798'
    })
  );
  t.caja('chapa', X + 2.3, 0, Z - 0.6, 3, 13, 3, { col: tono(lin(c), 0.92), fijo: 1 });
  t.caja('metal', X + 2.3, 13, Z - 0.6, 3.3, 0.18, 3.3, { col: v, piso: 1, fijo: 1 });
  for (const k of ['s', 'e'])
    t.lado(
      k,
      3,
      3,
      () => {
        for (const y of [9.6, 11.4]) t.cristal(0, y, 1.6, 0.8, 0.03, { tipo: 3 });
      },
      0,
      X + 2.3,
      Z - 0.6
    );
  t.letras('ACEITERA', X - 0.4, 4.45, Z + E / 2 + 0.04, 1.1, '#6d5520', { w: 5 });
  const xs = [0, 1, 2].map(i => X + W / 2 + 3 + i * 4.6),
    top = 9.6;
  for (const x of xs) for (const z of [-2.4, 2.4]) silo(t, x, z, 2.05, 8, { col: '#c6cac7' });
  {
    const y = top + 1.6;
    for (const z of [0]) {
      reticula(t, [X + 3.6, y + 0.2, z], [xs[2] + 2, y + 0.2, z], 0.55, 0.55, 12, '#8d9798', 0.05);
      t.caja('metal', (X + 3.6 + xs[2] + 2) / 2, y, z, xs[2] + 2 - X - 3.6, 0.25, 0.7, { col: v, fijo: 1, piso: 1 });
    }
    for (const x of xs) {
      for (const z of [-2.4, 2.4])
        t.tubo(
          'metal',
          [
            [x, y, 0],
            [x, top - 0.05, z]
          ],
          0.14,
          6,
          { col: '#9aa3a1' }
        );
      reticula(t, [x + 2.3, 0, 0], [x + 2.3, y, 0], 0.3, 0.3, 9, '#8d9798', 0.04);
    }
  }
  {
    const x = X - 2.4,
      z = Z - 2;
    t.torno(
      'metal',
      x,
      4,
      z,
      [
        [0.75, 0],
        [0.7, 0.4],
        [0.5, 1],
        [0.46, 14],
        [0.55, 14.1],
        [0.5, 14.4],
        [0.35, 14.2]
      ],
      t.d ? 14 : 6,
      { col: '#b4b8b6', fijo: 1 }
    );
    for (const y of [15.8, 17])
      t.torno(
        'liso',
        x,
        y,
        z,
        [
          [0.48, 0],
          [0.48, 0.5]
        ],
        12,
        { col: '#a83c2f' }
      );
    vigia(t, x, 18.4, z);
  }
  cisterna(t, X + 1.3, d / 2 - 1.5, 1.15, 2.6, { col: '#d9cda0' });
  t.tubo(
    'metal',
    [
      [X + 1.3, 1, d / 2 - 2.6],
      [X + 1.3, 1, Z + E / 2]
    ],
    0.1,
    7,
    { col: '#9aa3a1' }
  );
};
TIPO.hidro = (t, b) => {
  // yacimiento: torre de perforación, balancín, tanques y galpón
  const w = b.w * METROS,
    d = b.d * METROS,
    ro = '#9c4a34';
  t.poli(
    'grava',
    [
      [-w / 2, 0.04, d / 2],
      [w / 2, 0.04, d / 2],
      [w / 2, 0.04, -d / 2],
      [-w / 2, 0.04, -d / 2]
    ],
    { col: '#d5c9b4' }
  );
  t.puerta = [w / 2 - 3.4, d / 2 - 0.6];
  cisterna(t, -w / 2 + 4, -d / 2 + 4.2, 3, 5, { faja: ro });
  cisterna(t, -w / 2 + 11, -d / 2 + 4.2, 3, 5, { faja: ro });
  t.tubo(
    'metal',
    [
      [-w / 2 + 7, 0.7, -d / 2 + 4.2],
      [-w / 2 + 8, 0.7, -d / 2 + 4.2]
    ],
    0.16,
    8,
    { col: '#9aa3a1' }
  );
  if (t.d)
    for (const [x, z] of [[-w / 2 + 7.5, -d / 2 + 4.2]]) {
      t.tubo(
        'metal',
        [
          [x, 0.7, z],
          [x, 0.7, z + 4.6],
          [x + 9, 0.7, z + 4.6]
        ],
        0.13,
        8,
        { col: '#9aa3a1' }
      );
      t.torno(
        'metal',
        x,
        0.7,
        z + 2.4,
        [
          [0.05, 0],
          [0.05, 0.5],
          [0.28, 0.5],
          [0.28, 0.56],
          [0, 0.56]
        ],
        10,
        { col: ro }
      );
      for (const q of [2, 5, 8]) t.caja('hormigon', x + q, 0, z + 4.6, 0.3, 0.57, 0.4, { col: '#a9a59b' });
    }
  {
    const x = w / 2 - 4.6,
      z = -d / 2 + 4.2,
      h = 18;
    t.caja('hormigon', x, 0, z, 5.4, 0.3, 5.4, { col: '#aaa69c', fijo: 1 });
    t.caja('metal', x, 2.4, z, 5, 0.3, 5, { col: '#7f7a70', piso: 1, fijo: 1 });
    for (const a of [-2.2, 2.2]) for (const c of [-2.2, 2.2]) t.caja('metal', x + a, 0.3, z + c, 0.28, 2.1, 0.28, { col: ro, fijo: 1 });
    reticula(t, [x, 2.7, z], [x, h, z], 1.9, 0.45, 10, ro, 0.075);
    t.caja('metal', x, h, z, 1.6, 0.3, 1.6, { col: '#7f7a70', piso: 1, fijo: 1 });
    t.tubo(
      'metal',
      [
        [x, h, z],
        [x, 0.3, z]
      ],
      0.08,
      6,
      { col: '#4a4d4e' }
    );
    t.caja('metal', x, 8, z, 0.5, 1.1, 0.4, { col: '#c9a23c' });
    for (const s of [-1, 1]) t.en(x, 2.7, z + s * 2.45, 0, () => baranda(t, -2.4, 2.4, 0, 0, { paso: 0.8, col: '#c9a23c' }));
    t.caja('metal', x - 1.4, 2.7, z - 1.4, 1.5, 1.2, 1.2, { col: '#4f6a72' });
    for (let i = 0; i < 9 && t.d; i++)
      t.caja('metal', x + 2.6 + (9 - i) * 0.22, i * 0.3, z + 1.4, 0.26, 0.05, 1, { col: '#7f7a70', piso: 1 });
    vigia(t, x, h + 0.3, z);
  }
  t.en(-w / 2 + 6.4, 0, d / 2 - 3, 0, () => {
    const n = '#2f3436',
      am = '#c9a23c';
    t.caja('hormigon', 0.3, 0, 0, 7.4, 0.3, 1.8, { col: '#b3afa6', fijo: 1 });
    for (const s of [-0.6, 0.6]) {
      t.viga('metal', [-1.1, 0.3, s], [0.1, 3.7, s * 0.3], 0.2, 0.2, { col: n, fijo: 1 });
      t.viga('metal', [1.3, 0.3, s], [0.1, 3.7, s * 0.3], 0.2, 0.2, { col: n, fijo: 1 });
    }
    t.viga('metal', [-3.4, 4.25, 0], [3, 3.35, 0], 0.34, 0.5, { col: am, puntas: 1, fijo: 1 });
    let p = null;
    for (let i = 0; i <= 5; i++) {
      const a = -0.75 + i * 0.3,
        q = [-3.4 - cos(a) * 0.75 + 0.3, 4.0 + sin(a) * 1.5, 0];
      if (p) t.viga('metal', p, q, 0.5, 0.3, { col: am, puntas: 1 });
      p = q;
    }
    t.tubo(
      'metal',
      [
        [-3.8, 3.2, 0],
        [-3.8, 0.3, 0]
      ],
      0.04,
      5,
      { col: '#c8caca' }
    );
    t.cil('metal', -3.8, 0, 0, 0.22, 1.1, 8, { col: ro });
    for (const s of [-0.42, 0.42]) {
      t.viga('metal', [2.9, 3.35, s], [2.6, 1.3, s], 0.12, 0.14, { col: n });
      t.caja('metal', 2.4, 0.7, s * 1.5, 1.5, 1.1, 0.22, { col: am, fijo: 1 });
    }
    t.caja('metal', 2.5, 0.3, 0, 1.3, 1, 0.7, { col: n, fijo: 1 });
    t.caja('metal', 3.6, 0.3, 0, 0.8, 0.8, 0.8, { col: '#4f6a72' });
  });
  {
    const W = 5.6,
      E = 4,
      x = w / 2 - W / 2 - 0.6,
      z = d / 2 - E / 2 - 1;
    cuerpo(t, {
      w: W,
      d: E,
      x,
      z,
      h: 3.6,
      mat: 'chapa',
      col: '#b9beb8',
      tope: 1,
      zoc: { h: 0.3, mat: 'hormigon', col: '#a5a198' },
      s: [D(0, 1, 2.1, { col: ro, mat: 'liso' }), V(-1.8, 1.1, 1.3, 1.1, { tipo: 2 }), V(1.8, 1.1, 1.3, 1.1, { tipo: 2 })],
      o: [V(0, 1.1, 1.6, 1.1, { tipo: 2 })]
    });
    t.en(x, 0, z, 0, () =>
      dosAguas(t, W, E, 3.6, 0.8, {
        mat: 'chapa',
        col: '#a55a44',
        muro: { mat: 'chapa', col: '#b9beb8' },
        al: 0.25,
        av: 0.15,
        borde: '#6b5a4c',
        zinc: '#8d9798'
      })
    );
    t.caja('liso', -w / 2 + 4, 2.3, -d / 2 + 7.3, 2.2, 0.7, 0.05, { col: '#e8e4d8', piso: 1, fijo: 1 });
    t.letras('INFLAMABLE', -w / 2 + 4, 2.4, -d / 2 + 7.335, 0.5, ro);
  }
  if (t.d)
    cerco(
      t,
      [
        [-w / 2, d / 2],
        [-w / 2, -d / 2],
        [w / 2, -d / 2],
        [w / 2, d / 2 - 3.2]
      ],
      2
    );
};
TIPO.cant = (t, b) => {
  // cantera: frente de roca escalonado, horno de ladrillos, excavadora y pilas
  const w = b.w * METROS,
    d = b.d * METROS;
  t.poli(
    'tierra',
    [
      [-w / 2, 0.04, d / 2],
      [w / 2, 0.04, d / 2],
      [w / 2, 0.04, -d / 2],
      [-w / 2, 0.04, -d / 2]
    ],
    { col: '#e0cfb0' }
  );
  t.puerta = [w / 2 - 4, d / 2 - 0.6];
  const nx = t.d ? 26 : 10,
    G = [
      [0, 0],
      [0.25, 2.1],
      [2.0, 2.3],
      [2.3, 4.3],
      [4.1, 4.5],
      [4.4, 6.3],
      [5.0, 6.4],
      [9.1, 0]
    ],
    C = [lin('#cdb896'), lin('#bfa684'), lin('#d3c3a4'), lin('#b89f7e')],
    pt = (i, j) => {
      const u = i / nx,
        x = -w / 2 + 1 + u * (w - 9),
        bor = min(1, min(u, 1 - u) * 5),
        se = Math.sin(i * 12.9 + j * 7.3) * 0.5 + Math.sin(i * 3.1 + j * 1.7) * 0.5;
      return [
        x,
        j === 0 || j === 7 ? 0 : G[j][1] * (0.45 + 0.55 * bor ** 0.5) + se * 0.22,
        1.8 - G[j][0] - (1 - bor) * 2.2 * (1 - j / 7) + (j === 7 ? 0 : se * 0.35)
      ];
    };
  const zMin = -d / 2 + 0.1;
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < 7; j++) {
      const q = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)].map(p => [p[0], p[1], max(zMin, p[2])]),
        c = tono(C[(j + (i % 5 === 0 ? 1 : 0)) % 4], t.entre(0.9, 1.06));
      const m = j > 4 ? 'pasto' : j % 2 ? 'arena' : 'roca';
      if (j > 4) c.splice(0, 3, 0.95, 0.9, 0.72);
      t.poli(m, [q[0], q[1], q[2]], { col: c });
      t.poli(m, [q[0], q[2], q[3]], { col: c });
    }
  for (const e of [0, nx]) {
    const P = Array.from({ length: 8 }, (_, j) => pt(e, j)).map(p => [p[0], p[1], max(zMin, p[2])]);
    for (let j = 1; j < 7; j++) {
      const T0 = [P[0], P[j], P[j + 1]];
      t.poli('roca', e ? T0 : T0.reverse(), { col: '#bfa684' });
    }
  }
  for (let i = 0; i < (t.d ? 22 : 5); i++) {
    const x = t.entre(-w / 2 + 2, w / 2 - 9),
      z = 2.2 + t.R() * 1.6,
      r = t.entre(0.15, 0.5);
    t.torno(
      'roca',
      x,
      -0.05,
      z,
      [
        [r * 0.9, 0],
        [r, r * 0.5],
        [r * 0.55, r * 1.0],
        [0, r * 1.1]
      ],
      5,
      { col: t.uno(C), a0: 0 }
    );
  }
  excavadora(t, -3.5, 5, 2.6);
  montana(t, 'grava', -w / 2 + 2.6, 5.2, 2, 1.7, '#cdbfa6');
  montana(t, 'grava', -w / 2 + 6, 5.9, 1.5, 1.2, '#b9b2a4');
  {
    const x = w / 2 - 3.6,
      z = -d / 2 + 3.4;
    t.caja('ladrillo', x, 0, z, 5.4, 2.7, 4.2, { fijo: 1 });
    t.en(
      x,
      2.7,
      z,
      0,
      () => {
        const n = t.d ? 8 : 4;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * PI,
            e = ((i + 1) / n) * PI,
            p = q => [cos(q) * 2.7, sin(q) * 1.1];
          const [A, B] = p(a),
            [Ce, De] = p(e);
          t.poli(
            'ladrillo',
            [
              [A, B, 2.1],
              [A, B, -2.1],
              [Ce, De, -2.1],
              [Ce, De, 2.1]
            ],
            { col: '#e8ddd0' }
          );
        }
      },
      0,
      0
    );
    for (const s of [1, -1])
      t.poli(
        'ladrillo',
        Array.from({ length: 9 }, (_, i) => {
          const a = (i / 8) * PI;
          return [x + cos(a) * 2.7 * s, 2.7 + sin(a) * 1.1, z + s * 2.1];
        }),
        {}
      );
    t.en(x, 0, z + 2.1, 0, () => {
      t.poli(
        'liso',
        contorno(1.5, 1.9, 'medio')
          .reverse()
          .map(p => [p[0], p[1], 0.02]),
        { col: '#1d1816' }
      );
      t.banda('ladrillo', contorno(2.1, 2.2, 'medio'), contorno(1.5, 1.9, 'medio'), 0, 0.14, { col: '#d9c8b8' });
    });
    t.torno(
      'ladrillo',
      x + 1.3,
      3,
      z - 0.8,
      [
        [0.62, 0],
        [0.45, 5.4],
        [0.56, 5.6],
        [0.56, 5.9],
        [0.35, 5.9]
      ],
      10,
      { fijo: 1 }
    );
  }
  for (let i = 0; i < (t.d ? 6 : 2); i++) {
    const x = w / 2 - 6.6 + (i % 3) * 2.3,
      z = 1.6 + floor(i / 3) * 1.7;
    t.caja('ladrillo', x, 0, z, 1.9, t.entre(0.9, 1.5), 1, { fijo: 1 });
  }
  {
    const x = w / 2 - 2,
      z = 5.6;
    cuerpo(t, {
      w: 2.8,
      d: 2.2,
      x,
      z,
      h: 2.5,
      mat: 'madera',
      col: '#a98a66',
      s: [D(0.6, 0.9, 2, { col: '#6b4b32' }), V(-0.7, 1, 0.8, 0.8, { tipo: 2 })]
    });
    t.en(x, 0, z, 0, () => unAgua(t, 2.8, 2.2, 2.5, 0.4, { muro: { mat: 'madera', col: '#a98a66' } }));
  }
};
TIPO.corr = (t, b) => {
  // tinglado de materiales: acopio de ladrillo, bloque, tirantes, arena y piedra
  const w = b.w * METROS,
    d = b.d * METROS,
    ro = '#a3473a',
    W = 9,
    E = 5.4,
    X = -w / 2 + W / 2 + 0.3,
    Z = -d / 2 + E / 2 + 0.3,
    H = 5;
  t.poli(
    'grava',
    [
      [-w / 2, 0.04, d / 2],
      [w / 2, 0.04, d / 2],
      [w / 2, 0.04, -d / 2],
      [-w / 2, 0.04, -d / 2]
    ],
    { col: '#d5cfc2' }
  );
  t.puerta = [X, Z + E / 2 + 0.4];
  for (const x of [-W / 2 + 0.15, 0, W / 2 - 0.15])
    for (const z of [-E / 2 + 0.15, E / 2 - 0.15]) t.caja('metal', X + x, 0, Z + z, 0.24, H, 0.24, { col: '#5f6668', fijo: 1 });
  if (t.d)
    for (const x of [-W / 2 + 0.15, 0, W / 2 - 0.15])
      t.viga('metal', [X + x, H - 0.15, Z - E / 2], [X + x, H - 0.15, Z + E / 2], 0.14, 0.3, { col: '#5f6668' });
  t.en(X, 0, Z, 0, () =>
    dosAguas(t, W, E, H, 1.3, {
      mat: 'chapa',
      col: ro,
      muro: { mat: 'chapa', col: ro },
      al: 0.5,
      av: 0.3,
      borde: '#7a3228',
      cielo: '#9a8f82',
      zinc: '#8d9798'
    })
  );
  t.lado('n', W, E, () => t.muro(W, H, [], { mat: 'bloque', col: '#cfccc4' }), 0, X, Z);
  t.caja('bloque', X, 0, Z - E / 2 + 0.1, W, H - 0.3, 0.2, { col: '#cfccc4', fijo: 1 });
  t.caja('metal', X, H - 1.35, Z + E / 2 + 0.1, 6.4, 0.95, 0.1, { col: '#e3ddcf', piso: 1, fijo: 1 });
  t.letras('CORRALÓN', X, H - 1.28, Z + E / 2 + 0.16, 0.8, ro, { w: 4 });
  ladrillos(t, X - 3.6, Z - 1.2, t.d ? 6 : 3);
  ladrillos(t, X + 1, Z - 1.2, t.d ? 5 : 2, '#d5d2ca', 'bloque');
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < (t.d ? 6 : 1); i++)
      t.caja('madera', w / 2 - 2.6, 0.1 + j * 0.16, -d / 2 + 1 + (t.d ? i * 0.24 : 0.6), 4, 0.14, t.d ? 0.2 : 1.4, {
        col: t.uno(['#c9a06a', '#b98f5c', '#d3ad78'])
      });
  [
    ['arena', '#e8dbbf'],
    ['grava', '#c9c6be'],
    ['arena', '#d8b98a']
  ].forEach(([m, c], i) => {
    const x = w / 2 - 1.8 - i * 3.1,
      z = d / 2 - 1.7;
    montana(t, m, x, z, 1.3, 1.25, c);
    t.caja('bloque', x, 0, z - 1.4, 3, 1.1, 0.2, { col: '#c4c1b8', fijo: 1 });
    t.caja('bloque', x - 1.5, 0, z, 0.2, 1.1, 2.8, { col: '#c4c1b8', fijo: 1 });
    if (!i) t.caja('bloque', x + 1.5, 0, z, 0.2, 1.1, 2.8, { col: '#c4c1b8', fijo: 1 });
  });
  {
    const x = w / 2 - 1.7,
      z = -0.6;
    cuerpo(t, {
      w: 2.8,
      d: 2.2,
      x,
      z,
      h: 2.6,
      col: '#e0d8c5',
      o: [D(0.4, 0.9, 2, { col: ro, mat: 'liso' })],
      s: [V(0, 1, 1.5, 1, { tipo: 2 })]
    });
    t.caja('hormigon', x, 2.6, z, 3.1, 0.14, 2.5, { col: '#b9b4a8', piso: 1, fijo: 1 });
  }
};
const galponRojo = (t, X, Z, W, E, H, col, o = {}) => {
  // granero de tablas con techo quebrado; el frente es la punta
  const h1 = 2.2,
    h2 = 1.3,
    e1 = W * 0.2,
    L = E,
    T = '#e3ddcf',
    P = [
      [-W / 2, H],
      [-W / 2 + e1, H + h1],
      [0, H + h1 + h2],
      [W / 2 - e1, H + h1],
      [W / 2, H]
    ];
  cuerpo(t, {
    w: W,
    d: E,
    x: X,
    z: Z,
    h: H,
    mat: 'madera',
    col,
    giro: 1,
    zoc: { h: 0.5, mat: 'piedra', col: '#9c9484' },
    s: [D(0, 3, 3.1, { tipo: 'porton', col, mat: 'madera', filas: 1, cols: 2, marco: T })],
    e: fila(3, -E * 0.3, E * 0.3, x => V(x, 1.4, 0.9, 0.9, { marco: T, guarda: T, trav: [0.5] })),
    o: fila(3, -E * 0.3, E * 0.3, x => V(x, 1.4, 0.9, 0.9, { marco: T, guarda: T, trav: [0.5] })),
    n: [V(0, 1.4, 1, 1, { marco: T })]
  });
  for (const k of ['s', 'n'])
    t.lado(
      k,
      W,
      E,
      () => {
        t.poli(
          'madera',
          [...P].reverse().map(p => [p[0], p[1], 0]),
          { col, giro: 1 }
        );
        if (t.d) {
          for (let i = 0; i < 4; i++)
            t.viga('liso', [P[i][0], P[i][1] - 0.1, 0.06], [P[i + 1][0], P[i + 1][1] - 0.1, 0.06], 0.1, 0.22, { col: T });
          t.caja('liso', 0, H + 0.5, 0.05, 1.3, 1.5, 0.08, { col: T, piso: 1 });
          t.caja('madera', 0, H + 0.62, 0.1, 1.06, 1.26, 0.03, { col: tono(lin(col), 0.8) });
          if (k === 's') {
            for (const s of [-1, 1]) {
              t.viga('liso', [s * 0.1, 0.4, 0.1], [s * 1.4, 2.9, 0.1], 0.05, 0.14, { col: T });
              t.viga('liso', [s * 1.4, 0.4, 0.1], [s * 0.1, 2.9, 0.1], 0.05, 0.14, { col: T });
            }
            t.viga('madera', [0, H + h1 + 0.6, 0.02], [0, H + h1 + 0.6, 1.2], 0.16, 0.18, { col: '#6b4b32' });
          }
        }
      },
      0,
      X,
      Z
    );
  for (let i = 0; i < 4; i++) {
    const a = P[i],
      c = P[i + 1],
      sx = i === 0 ? -0.35 : 0,
      ex = i === 3 ? 0.35 : 0,
      sy = i === 0 ? (-0.35 * h1) / e1 : 0,
      ey = i === 3 ? (-0.35 * h1) / e1 : 0,
      z0 = Z + L / 2 + 0.4,
      z1 = Z - L / 2 - 0.4,
      p = [X + a[0] + sx, a[1] + sy + 0.1],
      q = [X + c[0] + ex, c[1] + ey + 0.1];
    t.poli(
      'chapa',
      [
        [p[0], p[1], z1],
        [p[0], p[1], z0],
        [q[0], q[1], z0],
        [q[0], q[1], z1]
      ],
      { col: o.techo || '#9a9f9d' }
    );
    if (t.d)
      t.poli(
        'madera',
        [
          [q[0], q[1] - 0.08, z1],
          [q[0], q[1] - 0.08, z0],
          [p[0], p[1] - 0.08, z0],
          [p[0], p[1] - 0.08, z1]
        ],
        { col: '#8a765c' }
      );
  }
  if (t.d)
    t.tubo(
      'metal',
      [
        [X, H + h1 + h2 + 0.12, Z + L / 2 + 0.4],
        [X, H + h1 + h2 + 0.12, Z - L / 2 - 0.4]
      ],
      0.1,
      6,
      { col: '#7f8583' }
    );
};
const fardos = (t, x, z, n) => {
  for (let i = 0; i < n; i++)
    t.en(
      x + (i % 3) * 1.3,
      0.6,
      z + floor(i / 3) * 1.4,
      0,
      () => t.cil('tierra', 0, -0.55, 0, 0.6, 1.1, t.d ? 14 : 6, { col: '#e8cf8a' }),
      PI / 2
    );
};
TIPO.coop = (t, b) => {
  const w = b.w * METROS,
    d = b.d * METROS;
  t.poli(
    'tierra',
    [
      [-w / 2, 0.03, d / 2],
      [w / 2, 0.03, d / 2],
      [w / 2, 0.03, -d / 2],
      [-w / 2, 0.03, -d / 2]
    ],
    { col: '#dccfae' }
  );
  t.puerta = [-w / 2 + 3.9, d / 2 + 0.2];
  galponRojo(t, -w / 2 + 3.9, -0.2, 6.8, d - 0.8, 3.8, '#9c4636');
  t.letras('COOPERATIVA', -w / 2 + 3.9, 3.42, d / 2 - 0.52, 0.6, '#efe6cf', { w: 4 });
  silo(t, w / 2 - 2.3, -1.6, 1.9, 8.4);
  silo(t, w / 2 - 5.2, -2.6, 1.0, 5.4, { col: '#b9bfbd' });
  t.tubo(
    'metal',
    [
      [w / 2 - 5.2, 6.4, -2.6],
      [w / 2 - 5.2, 10.4, -2.6],
      [w / 2 - 2.3, 9.9, -1.6]
    ],
    0.13,
    6,
    { col: '#9aa3a1' }
  );
  fardos(t, w / 2 - 4.8, d / 2 - 2.2, t.d ? 5 : 2);
  if (t.d)
    cerco(
      t,
      [
        [w / 2, d / 2],
        [w / 2, -d / 2],
        [-w / 2, -d / 2]
      ],
      1.3,
      { mat: 'madera', col: '#8a6a45' }
    );
};
TIPO.estan = (t, b) => {
  const w = b.w * METROS,
    d = b.d * METROS;
  t.poli(
    'tierra',
    [
      [-w / 2, 0.03, d / 2],
      [w / 2, 0.03, d / 2],
      [w / 2, 0.03, -d / 2],
      [-w / 2, 0.03, -d / 2]
    ],
    { col: '#dccfae' }
  );
  t.puerta = [-w / 2 + 3.5, d / 2 + 0.2];
  galponRojo(t, -w / 2 + 3.5, -0.2, 6, d - 0.8, 3.6, '#7a6248', { techo: '#8f5a48' });
  t.letras('ESTANCIA', -w / 2 + 3.5, 3.18, d / 2 - 0.52, 0.58, '#efe6cf', { w: 3 });
  {
    const x = w / 2 - 2.6,
      z = -1.8,
      h = 10,
      g = '#b4b8b6';
    reticula(t, [x, 0, z], [x, h, z], 1.0, 0.16, 9, g, 0.05);
    t.caja('madera', x, h - 1.2, z, 1.1, 0.06, 1.1, { col: '#8a6a45', piso: 1 });
    t.en(x, h + 0.3, z, 0.5, () => {
      t.caja('metal', 0, -0.2, 0, 0.3, 0.4, 0.8, { col: '#7f8688' });
      const n = t.d ? 16 : 8;
      for (let i = 0; i < n; i++) {
        const a = (i * 2 * PI) / n,
          e = (0.13 * 16) / n,
          p = (r, q, z0) => [sin(a + q) * r, cos(a + q) * r, 0.55 + z0];
        t.poli('tela', [p(0.45, -e * 0.6, 0.06), p(1.6, -e, 0.12), p(1.6, e, -0.06), p(0.45, e * 0.6, -0.03)].reverse(), {
          col: i % 2 ? '#cfd2cf' : '#bfc4c1'
        });
      }
      for (const r of [0.45, 1.55])
        t.tubo(
          'metal',
          Array.from({ length: 17 }, (_, i) => [sin((i * PI) / 8) * r, cos((i * PI) / 8) * r, 0.53]),
          0.02,
          3,
          { col: g }
        );
      t.viga('metal', [0, 0, -0.3], [0, 0, -2], 0.06, 0.06, { col: g });
      t.poli(
        'tela',
        [
          [0, -0.15, -1.3],
          [0, -0.5, -2.6],
          [0, 0.6, -2.6],
          [0, 0.25, -1.3]
        ],
        { col: '#a3473a' }
      );
    });
    t.tubo(
      'metal',
      [
        [x, h, z],
        [x, 0.2, z]
      ],
      0.03,
      4,
      { col: '#8a9092' }
    );
    t.torno(
      'chapa',
      x + 0.1,
      0,
      z + 2.9,
      [
        [1.25, 0],
        [1.25, 0.75],
        [1.17, 0.75],
        [1.17, 0.6]
      ],
      t.d ? 20 : 8,
      { col: '#b9bfbd', giro: 1, fijo: 1 }
    );
    t.poli(
      'agua',
      Array.from({ length: 16 }, (_, i) => [x + 0.1 + sin((i * PI) / 8) * 1.18, 0.62, z + 2.9 + cos((i * PI) / 8) * 1.18]),
      {}
    );
  }
  fardos(t, -w / 2 + 7.6, -d / 2 + 1.2, t.d ? 4 : 2);
  cerco(
    t,
    [
      [w / 2 - 5.6, d / 2],
      [w / 2, d / 2],
      [w / 2, -d / 2],
      [-w / 2, -d / 2]
    ],
    1.3,
    { mat: 'madera', col: '#8a6a45' }
  );
};
TIPO.luz = (t, b) => {
  // casa de máquinas de la represa: tres ventanales altos, transformadores y torre de salida
  const w = b.w * METROS,
    d = b.d * METROS,
    c = '#c9c5b8',
    E = d - 3,
    Z = d / 2 - E / 2,
    H = 7.6;
  pisoVereda(t, w + 0.4, d + 0.4, '#b4b0a6', 0.06, 'hormigon');
  t.puerta = [w / 2 - 1.2, d / 2 + 0.3];
  cuerpo(t, {
    w,
    d: E,
    z: Z,
    h: H,
    mat: 'hormigon',
    col: c,
    tope: 1,
    zoc: { h: 1.2, mat: 'piedra', col: '#8f8b82' },
    s: [
      ...[-4.8, -1.6, 1.6].map(x =>
        V(x, 1.6, 2, 4.4, { arco: 'medio', tipo: 3, hojas: 3, trav: [0.25, 0.5, 0.75], guarda: '#dedacd', marco: '#4a5a54' })
      ),
      D(w / 2 - 1.4, 1.5, 3, { col: '#46605a', mat: 'liso', hojas: 2 }),
      V(w / 2 - 1.4, 4.2, 1.3, 1.4, { tipo: 3 })
    ],
    e: fila(2, -1.2, 1.2, x => V(x, 1.8, 1.3, 3.6, { arco: 'medio', tipo: 3, trav: [0.33, 0.66], guarda: '#dedacd' })),
    o: fila(2, -1.2, 1.2, x => V(x, 1.8, 1.3, 3.6, { arco: 'medio', tipo: 3, trav: [0.33, 0.66], guarda: '#dedacd' }))
  });
  t.cornisa(
    w,
    E,
    H - 0.1,
    [
      [0, 0],
      [0.1, 0.05],
      [0.14, 0.2],
      [0.32, 0.34],
      [0.36, 0.5],
      [0, 0.56]
    ],
    { z: Z, col: '#dedacd' }
  );
  azotea(t, w, E, H + 0.4, { z: Z, p: 0.6, mat: 'hormigon', col: c });
  for (const x of [-4.8, -1.6, 1.6]) (t.cil('metal', x, H + 0.4, Z, 0.45, 0.7, 12, { col: '#8d9798' }), eolico(t, x, H + 1.1, Z));
  if (t.d)
    t.lado(
      's',
      w,
      E,
      () => {
        for (const x of [-6.5, -3.2, 0, 3.4]) t.caja('hormigon', x, 0, 0.1, 0.5, H - 0.1, 0.22, { col: '#d3cfc2', sin: 'n' });
      },
      0,
      0,
      Z
    );
  t.caja('metal', -1.6, 6.45, d / 2 + 0.24, 7, 0.8, 0.08, { col: '#46605a', fijo: 1, piso: 1 });
  t.letras('CENTRAL ELÉCTRICA', -1.6, 6.5, d / 2 + 0.29, 0.7, '#eceade', { w: 6 });
  for (const x of [-4.8, -1.4, 2]) {
    const z = -d / 2 + 1.3;
    t.caja('metal', x, 0.3, z, 1.7, 1.7, 1.2, { col: '#7f8b8a', fijo: 1 });
    if (t.d) {
      for (let i = 0; i < 6; i++) t.caja('metal', x - 0.7 + i * 0.28, 0.5, z + 0.7, 0.06, 1.2, 0.25, { col: '#6b7776' });
      for (const s of [-0.5, 0, 0.5]) {
        t.torno(
          'liso',
          x + s,
          2,
          z,
          [
            [0.06, 0],
            [0.13, 0.08],
            [0.06, 0.16],
            [0.13, 0.24],
            [0.06, 0.32],
            [0.13, 0.4],
            [0.04, 0.5],
            [0, 0.62]
          ],
          7,
          { col: '#8a5a42' }
        );
        t.tubo(
          'metal',
          [
            [x + s, 2.6, z],
            [x + s, 5, z + 1]
          ],
          0.012,
          3,
          { col: '#2b2f31' }
        );
      }
      t.en(x + 0.9, 2, z, 0, () => t.cil('metal', 0, 0, 0, 0.22, 0.5, 8, { col: '#7f8b8a' }));
    }
  }
  {
    const x = w / 2 - 1.3,
      z = -d / 2 + 1.2,
      g = '#a9afb0';
    reticula(t, [x, 0, z], [x, 13.5, z], 0.85, 0.2, 10, g, 0.05);
    for (const [y, L] of [
      [9.4, 2.1],
      [11, 1.7],
      [12.6, 1.3]
    ]) {
      t.viga('metal', [x - L, y, z], [x + L, y, z], 0.14, 0.14, { col: g, fijo: 1 });
      for (const s of [-1, 1])
        t.torno(
          'liso',
          x + s * L * 0.92,
          y - 0.75,
          z,
          [
            [0.05, 0],
            [0.11, 0.1],
            [0.05, 0.2],
            [0.11, 0.3],
            [0.05, 0.4],
            [0.11, 0.5],
            [0.03, 0.7]
          ],
          6,
          { col: '#7a5a48' }
        );
    }
    vigia(t, x, 13.5, z);
  }
};
TIPO.agua = (t, b) => {
  // planta potabilizadora: piletas, edificio de filtros y tanque elevado
  const w = b.w * METROS,
    d = b.d * METROS,
    c = '#cdd6d4',
    v = '#3c6f86';
  pisoVereda(t, w, d, '#bdb9ae', 0.06, 'hormigon');
  t.puerta = [-w / 2 + 2.6, d / 2 + 0.2];
  {
    const W = 5.2,
      E = d - 1.4,
      X = -w / 2 + W / 2 + 0.2;
    cuerpo(t, {
      w: W,
      d: E,
      x: X,
      h: 4.8,
      col: c,
      tope: 1,
      zoc: { h: 0.8, mat: 'losa', col: v },
      s: [
        D(0, 1.5, 2.6, { col: v, mat: 'liso', hojas: 2 }),
        V(-1.8, 1.2, 1, 1.9, { tipo: 3, trav: [0.5] }),
        V(1.8, 1.2, 1, 1.9, { tipo: 3, trav: [0.5] })
      ],
      e: fila(3, -2.4, 2.4, x => V(x, 1.2, 1.4, 1.9, { tipo: 3, trav: [0.5] })),
      o: fila(3, -2.4, 2.4, x => V(x, 1.2, 1.4, 1.9, { tipo: 3, trav: [0.5] }))
    });
    azotea(t, W, E, 4.8, { x: X, p: 0.5, col: c, cop: v });
    t.letras('AGUA POTABLE', X, 3.7, E / 2 + 0.03, 0.7, v, { w: 4 });
  }
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++) {
      const x = -w / 2 + 7.8 + i * 3.9,
        z = j ? 2.1 : -2.1,
        r = 1.7,
        P = Array.from({ length: t.d ? 24 : 8 }, (_, k, n = t.d ? 12 : 4) => [
          x + sin((k * PI) / n) * (r - 0.05),
          0.62,
          z + cos((k * PI) / n) * (r - 0.05)
        ]);
      t.torno(
        'hormigon',
        x,
        0.06,
        z,
        [
          [r + 0.2, 0],
          [r + 0.2, 0.85],
          [r, 0.85],
          [r, 0.4]
        ],
        t.d ? 24 : 8,
        { col: '#c9c6bd', fijo: 1 }
      );
      t.poli('agua', P, {});
      if (t.d) {
        t.caja('metal', x, 0.98, z, r * 2 + 0.4, 0.07, 0.5, { col: '#8d9798', piso: 1 });
        t.cil('metal', x, 0.5, z, 0.16, 0.9, 8, { col: v });
        for (const s of [-0.25, 0.25]) {
          t.tubo(
            'metal',
            [
              [x - r, 1.85, z + s],
              [x + r, 1.85, z + s]
            ],
            0.02,
            4,
            { col: '#c9a23c' }
          );
          for (const q of [-1, 0, 1])
            t.tubo(
              'metal',
              [
                [x + q * r * 0.95, 1.03, z + s],
                [x + q * r * 0.95, 1.85, z + s]
              ],
              0.02,
              3,
              { col: '#c9a23c' }
            );
        }
      }
    }
  if (t.d)
    t.tubo(
      'metal',
      [
        [-w / 2 + 5.4, 0.3, 0],
        [w / 2 - 4, 0.3, 0]
      ],
      0.16,
      8,
      { col: v }
    );
  {
    const x = w / 2 - 2.3,
      z = 0,
      h = 11;
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3,
        p = [x + sin(a) * 1.9, 0.06, z + cos(a) * 1.9],
        q = [x + sin(a) * 1.55, h, z + cos(a) * 1.55],
        e = a + PI / 3;
      t.viga('hormigon', p, q, 0.32, 0.32, { col: '#c4c0b4', fijo: 1 });
      if (t.d)
        for (const y of [0.35, 0.68]) {
          const r = 1.9 - 0.35 * y;
          t.viga('hormigon', [x + sin(a) * r, h * y, z + cos(a) * r], [x + sin(e) * r, h * y, z + cos(e) * r], 0.2, 0.26, {
            col: '#c4c0b4'
          });
        }
    }
    t.tubo(
      'metal',
      [
        [x, 0.1, z],
        [x, h, z]
      ],
      0.16,
      8,
      { col: v }
    );
    t.torno(
      'hormigon',
      x,
      h - 0.1,
      z,
      [
        [0.5, -0.5],
        [1.7, 0],
        [2.25, 0.7],
        [2.3, 1],
        [2.3, 3.4],
        [2.42, 3.45],
        [2.42, 3.6],
        [1.6, 4.2],
        [0.4, 4.5],
        [0, 4.55]
      ],
      t.d ? 24 : 14,
      { col: '#dcdad0', fijo: 1, perfil: 1 }
    );
    t.torno(
      'liso',
      x,
      h + 1.7,
      z,
      [
        [2.32, 0],
        [2.32, 0.8]
      ],
      t.d ? 24 : 9,
      { col: v }
    );
    if (t.d)
      for (const s of [-0.2, 0.2])
        t.tubo(
          'metal',
          [
            [x + s, 0.3, z + 2.45],
            [x + s, h + 3.4, z + 2.45]
          ],
          0.02,
          4,
          { col: '#8a9092' }
        );
    vigia(t, x, h + 4.4, z);
  }
};
TIPO.gas = (t, b) => {
  // dos esferas sobre patas, tubos horizontales y casilla
  const w = b.w * METROS,
    d = b.d * METROS,
    ro = '#a83c2f';
  t.poli(
    'grava',
    [
      [-w / 2, 0.04, d / 2],
      [w / 2, 0.04, d / 2],
      [w / 2, 0.04, -d / 2],
      [-w / 2, 0.04, -d / 2]
    ],
    { col: '#d3cfc4' }
  );
  t.puerta = [w / 2 - 2, d / 2 - 0.3];
  for (const x of [-w / 2 + 3.2, -w / 2 + 9]) {
    const r = 2.35,
      y = 3.7,
      z = -0.9,
      n = t.d ? 26 : 18,
      S = Array.from({ length: t.d ? 15 : 7 }, (_, i, a) => {
        const q = -PI / 2 + (PI * i) / (t.d ? 14 : 6);
        return [max(0, r * cos(q)), y + r * sin(q)];
      });
    t.cil('hormigon', x, 0, z, r + 0.5, 0.15, 18, { col: '#b3afa6' });
    t.torno('metal', x, 0, z, S, n, { col: '#e3e1d8', suave: 1, fijo: 1 });
    t.torno(
      'liso',
      x,
      y - 0.3,
      z,
      [
        [r + 0.012, 0],
        [r + 0.03, 0.3],
        [r + 0.012, 0.6]
      ],
      n,
      { col: ro, fijo: 1 }
    );
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4,
        p = [x + sin(a) * r * 0.97, y, z + cos(a) * r * 0.97];
      t.viga('metal', [p[0], 0.1, p[2]], p, 0.2, 0.2, { col: '#d5d3ca', fijo: i % 2 === 0 });
      if (t.d) {
        const e = a + PI / 4;
        t.tubo(
          'metal',
          [
            [p[0], 0.5, p[2]],
            [x + sin(e) * r * 0.97, 2.7, z + cos(e) * r * 0.97]
          ],
          0.03,
          4,
          { col: '#a9afb0' }
        );
      }
    }
    t.torno(
      'metal',
      x,
      y + r - 0.05,
      z,
      [
        [0.5, 0],
        [0.5, 0.1],
        [0.12, 0.1],
        [0.12, 0.6],
        [0.22, 0.6],
        [0, 0.75]
      ],
      10,
      { col: '#9aa3a1' }
    );
    if (t.d) {
      const P = [];
      for (let i = 0; i <= 12; i++) {
        const a = 0.3 + i * 0.16;
        const Y = 0.3 + i * 0.485,
          R = Y < y ? r + 0.5 : max(0.35, sqrt(max(0, r * r - (Y - y) ** 2))) + 0.45 * (1 - ((Y - y) / r) * 0.4);
        P.push([x + sin(a) * R, Y, z + cos(a) * R]);
      }
      for (let i = 0; i < 12; i++) t.viga('metal', P[i], P[i + 1], 0.5, 0.05, { col: '#7f8688' });
      t.tubo(
        'metal',
        P.slice(0, 8).map(p => [p[0], p[1] + 0.95, p[2]]),
        0.02,
        4,
        { col: '#c9a23c' }
      );
    }
    t.letras('GAS', x, y - 0.24, z + r + 0.04, 0.5, '#f0ebdd', { w: 1.5 });
  }
  for (const z of [-d / 2 + 1.3, -d / 2 + 3.2]) {
    const x = w / 2 - 2.6;
    t.en(
      x,
      1.5,
      z,
      0,
      () =>
        t.torno(
          'metal',
          0,
          -2,
          0,
          [
            [0, -0.35],
            [0.5, -0.2],
            [0.75, 0.1],
            [0.75, 3.9],
            [0.5, 4.2],
            [0, 4.35]
          ],
          t.d ? 16 : 7,
          { col: '#e3e1d8', suave: 1, fijo: 1 }
        ),
      0,
      PI / 2
    );
    for (const q of [-1.2, 1.2]) t.caja('hormigon', x + q, 0, z, 0.35, 0.95, 1.2, { col: '#b3afa6', fijo: 1 });
  }
  {
    const x = w / 2 - 2,
      z = d / 2 - 1.8;
    cuerpo(t, {
      w: 3,
      d: 2.4,
      x,
      z,
      h: 2.8,
      col: '#d9d4c6',
      zoc: { h: 0.8, col: ro },
      s: [D(0.7, 0.95, 2.05, { col: ro, mat: 'liso' }), V(-0.7, 1, 1, 1, { tipo: 2 })]
    });
    t.caja('hormigon', x, 2.8, z, 3.4, 0.16, 2.8, { col: '#b9b4a8', piso: 1, fijo: 1 });
  }
  if (t.d) {
    t.tubo(
      'metal',
      [
        [-w / 2 + 3.2, 0.5, 1.7],
        [-w / 2 + 3.2, 0.5, 2.6],
        [w / 2 - 4.4, 0.5, 2.6],
        [w / 2 - 4.4, 0.5, -d / 2 + 1.3]
      ],
      0.1,
      7,
      { col: '#c9a23c' }
    );
    for (const x of [-2, 1.4])
      t.torno(
        'metal',
        x,
        0.5,
        2.6,
        [
          [0.05, 0],
          [0.05, 0.45],
          [0.24, 0.45],
          [0.24, 0.5],
          [0, 0.5]
        ],
        9,
        { col: ro }
      );
  }
  cerco(
    t,
    [
      [w / 2 - 4, d / 2],
      [-w / 2, d / 2],
      [-w / 2, -d / 2],
      [w / 2, -d / 2],
      [w / 2, d / 2]
    ],
    2.1
  );
  t.caja('liso', -w / 2 + 6, 1, d / 2 + 0.06, 2.6, 0.8, 0.04, { col: '#e8e4d8', fijo: 1, piso: 1 });
  t.letras('INFLAMABLE', -w / 2 + 6, 1.12, d / 2 + 0.09, 0.56, ro, { w: 2.4 });
};
TIPO.aero = (t, b) => {
  // terminal vidriada con techo curvo y torre de control
  const w = b.w * METROS,
    d = b.d * METROS,
    W = w - 4,
    X = -w / 2 + W / 2,
    c = '#d9dbd6',
    v = '#3f6284',
    H = 5,
    mm = { marco: '#d5d9d6', mmat: 'metal', tipo: 2, alf: 0, trav: [0.7] };
  pisoVereda(t, w + 0.4, d + 1.4, '#b9b5ab', 0.06, 'hormigon');
  t.puerta = [X, d / 2 + 0.4];
  cuerpo(t, {
    w: W,
    d,
    x: X,
    h: H,
    col: c,
    tope: 1,
    s: [
      V(-6.5, 0.3, 2.7, 4.2, { ...mm, hojas: 2 }),
      V(-3.3, 0.3, 3.2, 4.2, { ...mm, hojas: 3 }),
      D(0, 2.6, 3, { tipo: 'vidrio', piso: 2, hojas: 4, marco: v }),
      V(0, 3.15, 2.6, 1.35, { ...mm, trav: 0 }),
      V(3.3, 0.3, 3.2, 4.2, { ...mm, hojas: 3 }),
      V(6.5, 0.3, 2.7, 4.2, { ...mm, hojas: 2 })
    ],
    n: [V(0, 0.3, 14.6, 4.2, { ...mm, hojas: 12 })],
    o: [V(0, 0.3, 7.6, 4.2, { ...mm, hojas: 6 })],
    e: [V(-1.4, 1, 2.4, 2, { ...mm, trav: 0 })]
  });
  {
    const n = t.d ? 12 : 5,
      z0 = d / 2 + 1.6,
      z1 = -d / 2 - 1.2,
      f = u => [H + 0.05 + 1.75 * sin(PI * (0.12 + u * 0.8)), z0 + (z1 - z0) * u];
    for (let i = 0; i < n; i++) {
      const [a, p] = f(i / n),
        [e, q] = f((i + 1) / n),
        L = W / 2 + 0.7;
      t.poli(
        'chapa',
        [
          [X - L, a + 0.22, p],
          [X + L, a + 0.22, p],
          [X + L, e + 0.22, q],
          [X - L, e + 0.22, q]
        ],
        { col: '#c9cfce' }
      );
      t.poli(
        'metal',
        [
          [X - L, e, q],
          [X + L, e, q],
          [X + L, a, p],
          [X - L, a, p]
        ],
        { col: '#dfe1dc', f: 0.75 }
      );
      for (const s of [1, -1]) {
        const Q = [
          [X + s * L, a, p],
          [X + s * L, e, q],
          [X + s * L, e + 0.22, q],
          [X + s * L, a + 0.22, p]
        ];
        t.poli('metal', s > 0 ? Q : Q.reverse(), { col: v });
        const x = X + (s * W) / 2;
        if (min(p, d / 2) > max(q, -d / 2)) {
          const Pz = min(p, d / 2),
            Qz = max(q, -d / 2),
            R = [
              [x, H, Pz],
              [x, H, Qz],
              [x, e, Qz],
              [x, a, Pz]
            ];
          t.poli('revoque', s > 0 ? R : R.reverse(), { col: c });
        }
      }
    }
    const [a, p] = f(0),
      [e, q] = f(1);
    t.poli(
      'metal',
      [
        [X - W / 2 - 0.7, a, p],
        [X + W / 2 + 0.7, a, p],
        [X + W / 2 + 0.7, a + 0.22, p],
        [X - W / 2 - 0.7, a + 0.22, p]
      ],
      { col: v }
    );
    t.letras('AEROPUERTO', X, a + 0.2, p + 0.04, 1.15, v, { w: 6.2 });
    t.caja('metal', X, a + 0.22, p, 6, 0.05, 0.06, { col: v, fijo: 1 });
    t.poli(
      'metal',
      [
        [X + W / 2 + 0.7, e, q],
        [X - W / 2 - 0.7, e, q],
        [X - W / 2 - 0.7, e + 0.22, q],
        [X + W / 2 + 0.7, e + 0.22, q]
      ],
      { col: v }
    );
    for (const [k, u] of [
      ['s', 0.19],
      ['n', 0.85]
    ])
      t.lado(
        k,
        W,
        d,
        () => {
          t.caja('revoque', 0, H, -0.1, W, k === 's' ? 1.1 : 0.7, 0.2, { col: c, fijo: 1 });
        },
        0,
        X
      );
    if (t.d)
      for (const x of [-7.8, -4.9, -1.6, 1.6, 4.9, 7.8])
        t.tubo(
          'metal',
          [
            [X + x, 0.06, d / 2 + 1.3],
            [X + x, H + 0.75, d / 2 + 1.35]
          ],
          0.08,
          8,
          { col: '#d9dbd6' }
        );
  }
  {
    const x = w / 2 - 2,
      z = -0.4,
      h = 11;
    t.torno(
      'hormigon',
      x,
      0,
      z,
      [
        [1.55, 0],
        [1.2, 1.2],
        [1.15, h - 1.2],
        [2.0, h]
      ],
      t.d ? 16 : 8,
      { col: '#d3d0c5', fijo: 1 }
    );
    t.torno(
      'metal',
      x,
      h,
      z,
      [
        [2.0, 0],
        [2.3, 0.1],
        [2.3, 0.5],
        [2.05, 0.55]
      ],
      8,
      { col: v, fijo: 1 }
    );
    for (let i = 0; i < 8; i++)
      t.en(x, h + 0.55, z, (i * PI) / 4 + PI / 8, () => {
        const r0 = 1.8,
          r1 = 2.15,
          a = r0 * Math.tan(PI / 8),
          e = r1 * Math.tan(PI / 8);
        t.poli(
          'vidrio',
          [
            [-a, 0, r0],
            [a, 0, r0],
            [e, 1.8, r1],
            [-e, 1.8, r1]
          ],
          {
            uv: [
              [0.1, 0],
              [1.6, 0],
              [1.7, 1.8],
              [0, 1.8]
            ],
            luz: 0.2,
            hoja: [1.7, 1.8, 2, 0.3]
          }
        );
        t.viga('metal', [a, 0, r0], [e, 1.8, r1], 0.08, 0.08, { col: '#e3e4de' });
      });
    t.torno(
      'metal',
      x,
      h + 2.35,
      z,
      [
        [2.0, 0],
        [2.6, 0.05],
        [2.6, 0.3],
        [1.6, 0.55],
        [0, 0.65]
      ],
      8,
      { col: '#e3e4de', fijo: 1 }
    );
    t.tubo(
      'metal',
      [
        [x, h + 3, z],
        [x, h + 5.4, z]
      ],
      0.04,
      5,
      { col: '#a9afb0' }
    );
    if (t.d) {
      t.en(x + 0.7, h + 3, z, 0.6, () => {
        t.caja('metal', 0, 0.5, 0, 1.7, 0.3, 0.16, { col: '#a3473a', piso: 1 });
        t.cil('metal', 0, 0, 0, 0.08, 0.5, 6, { col: '#a9afb0' });
      });
      t.en(x, 0, z, 0, () => {
        for (const y of [3, 5.5, 8]) t.cristal(0, y, 0.5, 1, 1.22, { tipo: 3 });
      });
    }
    vigia(t, x, h + 5.4, z);
    t.lado('s', 2, 2, () => t.hoja(D(0, 0.95, 2.1, { col: v, mat: 'liso', prof: 0 })), 0, x, z + 0.62);
  }
};
TIPO.puerto = (t, b) => {
  // muelle con contenedores y grúa pórtico
  const w = b.w * METROS,
    d = b.d * METROS,
    ro = '#a8402f';
  t.caja('hormigon', 0, -1.2, 0, w, 1.35, d, { col: '#bdb9ae', fijo: 1 });
  t.puerta = [-w / 2 + 2, -d / 2 + 0.5];
  if (t.d) {
    for (const [k, a] of [
      ['s', w],
      ['e', d],
      ['o', d]
    ])
      t.lado(k, w, d, () => {
        for (let i = 0; i < a / 2.4 - 1; i++) {
          t.torno(
            'liso',
            -a / 2 + 1.2 + i * 2.4,
            -0.75,
            0.14,
            [
              [0.1, 0],
              [0.28, 0.06],
              [0.28, 0.3],
              [0.1, 0.36]
            ],
            8,
            { col: '#26282a' }
          );
        }
        t.caja('hormigon', 0, 0.15, -0.15, a, 0.16, 0.3, { col: '#cbb35a' });
      });
    for (const x of [-7, -2.4, 2.4, 7])
      t.torno(
        'metal',
        x,
        0.15,
        d / 2 - 0.7,
        [
          [0.24, 0],
          [0.16, 0.1],
          [0.16, 0.34],
          [0.3, 0.42],
          [0.24, 0.52],
          [0, 0.55]
        ],
        10,
        { col: '#2b2f31' }
      );
    for (const z of [-1.5, 3.2]) for (const q of [-0.06, 0.06]) t.caja('metal', 0, 0.15, z + q, w - 1, 0.05, 0.05, { col: '#6f6a60' });
  }
  const K = ['#a3473a', '#3f6284', '#5a7a5c', '#b98a35', '#7f8688', '#8a5a42'];
  let n = 0;
  for (const [x, z, h] of [
    [-5.9, -3.2, 3],
    [-5.9, 0.85, 2],
    [0.6, -3.2, 2],
    [0.6, 0.85, 1],
    [6.4, -3.2, 1]
  ])
    for (let i = 0; i < h; i++) conteiner(t, x, 0.15 + i * 2.56, z, K[n++ % 6]);
  {
    const x0 = 1.4,
      x1 = 7.8,
      zs = [-1.5, 3.2],
      h = 13;
    for (const x of [x0, x1])
      for (const z of zs) {
        t.viga('metal', [x, 0.7, z], [x + (x < 4 ? 0.7 : -0.7), h, z], 0.5, 0.5, { col: ro, fijo: 1 });
        t.caja('metal', x, 0.2, z, 1.5, 0.55, 0.5, { col: '#33383b', fijo: 1 });
      }
    for (const z of zs) {
      t.viga('metal', [x0 + 0.6, h, z], [x1 - 0.6, h, z], 0.5, 0.6, { col: ro, fijo: 1 });
      t.viga('metal', [x0 + 0.3, 6, z], [x1 - 0.3, 6, z], 0.3, 0.35, { col: ro, fijo: 1 });
      if (t.d) {
        t.viga('metal', [x0 + 0.3, 6, z], [x1 - 0.7, h, z], 0.18, 0.18, { col: ro });
      }
    }
    for (const x of [x0 + 0.7, x1 - 0.7]) {
      t.viga('metal', [x, h, zs[0]], [x, h, zs[1]], 0.4, 0.5, { col: ro, fijo: 1 });
      reticula(t, [x, h + 0.9, -d / 2], [x, h + 0.9, d / 2 + 8.5], 0.4, 0.3, 14, ro, 0.06);
      t.viga('metal', [x, h, zs[0]], [x + (x < 4 ? 1.6 : -1.6), h + 6, 1], 0.3, 0.3, { col: ro, fijo: 1 });
      t.viga('metal', [x, h, zs[1]], [x + (x < 4 ? 1.6 : -1.6), h + 6, 1], 0.3, 0.3, { col: ro, fijo: 1 });
      t.tubo(
        'metal',
        [
          [x + (x < 4 ? 1.6 : -1.6), h + 6, 1],
          [x, h + 1.2, d / 2 + 7.8]
        ],
        0.06,
        4,
        { col: '#5a5f60' }
      );
      t.tubo(
        'metal',
        [
          [x + (x < 4 ? 1.6 : -1.6), h + 6, 1],
          [x, h + 1.2, -d / 2 + 0.3]
        ],
        0.06,
        4,
        { col: '#5a5f60' }
      );
    }
    t.viga('metal', [x0 + 2.2, h + 6, 1], [x1 - 2.2, h + 6, 1], 0.4, 0.4, { col: ro, fijo: 1 });
    const zc = d / 2 + 4;
    t.caja('metal', 4.6, h + 0.3, zc, 5, 0.5, 1.6, { col: '#33383b', piso: 1, fijo: 1 });
    t.caja('metal', 4.6, h - 1.9, zc + 1.6, 1.4, 1.7, 1.4, { col: '#e3ddcf', piso: 1, fijo: 1 });
    t.lado('s', 1.4, 1.4, () => t.cristal(0, 0.4, 1.2, 1, 0.02, { tipo: 3, luz: 1 }), h - 1.9, 4.6, zc + 1.6);
    for (const a of [-2, 2])
      for (const e of [-0.5, 0.5])
        t.tubo(
          'metal',
          [
            [4.6 + a * 0.8, h + 0.3, zc + e],
            [4.6 + a, 7.1, zc + e]
          ],
          0.025,
          3,
          { col: '#2b2f31' }
        );
    t.caja('metal', 4.6, 6.85, zc, 5.8, 0.3, 1.4, { col: '#c9a23c', piso: 1, fijo: 1 });
    conteiner(t, 4.6, 4.2, zc, K[3]);
    vigia(t, 4.6, h + 6.3, 1);
  }
};
TIPO.ext = (t, b) => {
  // cartel de ruta sobre pórtico, atravesado al camino que sale del pueblo
  const L = b.d * METROS;
  t.puerta = [0, 0];
  for (const s of [-1, 1]) {
    t.caja('hormigon', 0, 0, (s * L) / 2, 0.8, 0.4, 0.8, { col: '#b3afa6', fijo: 1 });
    t.caja('metal', 0, 0.4, (s * L) / 2, 0.3, 6.7, 0.3, { col: '#a9afb0', fijo: 1 });
  }
  reticula(t, [0, 6.6, -L / 2], [0, 6.6, L / 2], 0.32, 0.32, 12, '#a9afb0', 0.05);
  for (const s of [1, -1])
    t.en(s * 0.42, 5.4, 0, (s * PI) / 2, () => {
      t.caja('metal', 0, 0, 0, L * 0.72, 2.3, 0.1, { col: '#2f6349', fijo: 1, piso: 1 });
      if (t.d)
        for (const [y, h, x, w] of [
          [0.08, 0.06, 0, L * 0.72 - 0.2],
          [2.16, 0.06, 0, L * 0.72 - 0.2],
          [0.08, 2.14, L * 0.36 - 0.13, 0.06],
          [0.08, 2.14, -L * 0.36 + 0.13, 0.06]
        ])
          t.caja('liso', x, y, 0.055, w, h, 0.01, { col: '#eef0ea' });
      t.dibujo('flecha', 0, 1.15, 0.07, 1.9, '#eef0ea');
    });
};
TIPO.plaza = (t, b) => {
  // caminos en cruz, fuente de tres platos, bancos y faroles. Los árboles los pone el terreno
  const w = b.w * METROS,
    d = b.d * METROS,
    y = 0.1,
    pg = [[2.2, w / 2 - 1.2, 2.2, d / 2 - 1.2]];
  t.puerta = [0, 5.4];
  t.caja('hormigon', 0, 0, 0, w, 0.1, d, { col: '#c4beb0', fijo: 1, sin: 't' });
  t.poli(
    'adoquin',
    [
      [-w / 2, y, d / 2],
      [w / 2, y, d / 2],
      [w / 2, y, -d / 2],
      [-w / 2, y, -d / 2]
    ],
    { col: '#ffffff' }
  );
  const n = t.d ? 10 : 4;
  for (const [a, x0, x1, z0, z1] of pg.map(p => [0, ...p]))
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const R = 5.6,
          Q = [];
        for (let i = 0; i <= n; i++) {
          const q0 = Math.asin(z0 / R),
            q1 = PI / 2 - Math.asin(x0 / R),
            q = q0 + ((q1 - q0) * i) / n;
          Q.push([cos(q) * R, sin(q) * R]);
        }
        const P = [[x1, z0], [x1, z1], [x0, z1], ...Q.slice().reverse()],
          cw = sx * sz < 0,
          M3 = L => (cw ? L.slice().reverse() : L.slice()).map(p => [sx * p[0], p[2] === undefined ? y + 0.1 : p[2], sz * p[1]]).reverse();
        const k = [x1, z1];
        for (let i = 0; i < P.length; i++) {
          const p = P[i],
            q = P[(i + 1) % P.length];
          if (p !== P[1] && q !== P[1]) t.poli('pasto', M3([k, p, q]), { col: '#ffffff' });
          const L = hypot(q[0] - p[0], q[1] - p[1]);
          if (L > 0.01)
            t.viga('hormigon', [sx * p[0], y + 0.07, sz * p[1]], [sx * q[0], y + 0.07, sz * q[1]], 0.16, 0.2, { col: '#cfc8b8', fijo: 1 });
        }
        for (const [x, z] of [
          [4.2, 5.2],
          [6.6, 3.0]
        ])
          cantero(t, sx * x, y + 0.05, sz * z, 1.4, 0.8, '#b9b3a6', ['#a55f68', '#c2934a', '#b8a0c0', '#5d7a43'], 0.22);
        if (t.d) t.mata(sx * (x1 - 1.2), y + 0.1, sz * (z1 - 1.2), 0.9, 1, '#4f7040', 10);
      }
  {
    const pc = { col: '#d3cab8' },
      m = t.d ? 32 : 10;
    t.torno(
      'piedra',
      0,
      y,
      0,
      [
        [3.3, 0],
        [3.3, 0.15],
        [3.0, 0.15],
        [3.0, 0.5],
        [3.15, 0.55],
        [3.15, 0.68],
        [2.7, 0.68],
        [2.7, 0.2]
      ],
      m,
      { ...pc, fijo: 1 }
    );
    const ag = (r, h) =>
      t.poli(
        'agua',
        Array.from({ length: m }, (_, i) => [sin((i * 2 * PI) / m) * r, y + h, cos((i * 2 * PI) / m) * r]),
        {}
      );
    ag(2.72, 0.52);
    t.torno(
      'liso',
      0,
      y + 0.2,
      0,
      [
        [0.7, 0],
        [0.7, 0.35],
        [0.4, 0.5],
        [0.28, 0.8],
        [0.34, 1.2],
        [0.55, 1.35],
        [1.5, 1.6],
        [1.62, 1.72],
        [1.62, 1.8],
        [1.45, 1.72],
        [0.3, 1.6]
      ],
      m,
      { ...pc, fijo: 1, suave: 1 }
    );
    ag(1.45, 1.96);
    t.torno(
      'liso',
      0,
      y + 1.8,
      0,
      [
        [0.3, 0],
        [0.2, 0.3],
        [0.24, 0.7],
        [0.7, 0.95],
        [0.78, 1.02],
        [0.7, 1.04],
        [0.16, 0.95],
        [0.12, 1.3],
        [0.22, 1.5],
        [0.1, 1.75],
        [0, 1.85]
      ],
      m,
      { ...pc, fijo: 1, suave: 1 }
    );
    if (t.d)
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4;
        t.tubo(
          'agua',
          [
            [sin(a) * 1.55, y + 1.98, cos(a) * 1.55],
            [sin(a) * 1.85, y + 1.75, cos(a) * 1.85],
            [sin(a) * 2.05, y + 1.2, cos(a) * 2.05],
            [sin(a) * 2.1, y + 0.5, cos(a) * 2.1]
          ],
          0.035,
          4,
          { col: '#ffffff' }
        );
      }
  }
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2 + PI / 4;
    banco(t, sin(a) * 4.9, y, cos(a) * 4.9, a + PI);
  }
  for (const s of [-1, 1])
    for (const e of [-1, 1]) {
      banco(t, s * 8, y, e * 1.75, e > 0 ? PI : 0);
      globo(t, s * 6.4, y, e * 1.9, 3.3);
      globo(t, s * 1.9, y, e * 6.6, 3.3);
      if (t.d) {
        const x = s * 9.4,
          z = e * 1.8;
        t.torno(
          'metal',
          x,
          y,
          z,
          [
            [0.18, 0],
            [0.24, 0.75],
            [0.26, 0.75],
            [0.26, 0.8],
            [0.2, 0.8],
            [0.2, 0.6]
          ],
          9,
          { col: '#3f5a48' }
        );
      }
    }
};
// el terreno de la casa: medianeras a los costados y al fondo, patio de baldosas atrás y lo que hay en un fondo (galponcito, parrilla, huerta, soga de la ropa o pileta, según la casa)
const fondoCasa = (t, b, pelado) => {
  const w = b.w * METROS,
    d = b.d * METROS,
    [iz, de, fo] = b.lt,
    x0 = -iz + 0.09,
    x1 = de - 0.09,
    z0 = -fo + 0.09,
    zf = d / 2 - 0.8,
    i = b.i,
    lad = i % 3 === 0,
    col = lad ? '#ffffff' : ['#c9c1b0', '#b7b0a3', '#d2c3ac', '#bdb5a2'][i % 4],
    mat = lad ? 'ladrillo' : 'revoque',
    h = b.k === 'bajo' ? 1.6 : 1.9,
    zb = -d / 2,
    hondo = zb - z0,
    an = x1 - x0;
  for (const [ax, az, bx, bz] of [
    [x0, zf, x0, z0],
    [x1, zf, x1, z0],
    [x0, z0, x1, z0]
  ])
    t.caja(mat, (ax + bx) / 2, 0, (az + bz) / 2, ax === bx ? 0.16 : bx - ax + 0.16, h, ax === bx ? az - bz : 0.16, { col, fijo: 1 });
  if (pelado || !t.d || hondo < 3.2 || an < 6) return;
  const pa = min(2.8, hondo - 1),
    piso = (xa, za, xb, zc, m, c, y = 0.04) =>
      t.poli(
        m,
        [
          [xa, y, za],
          [xb, y, za],
          [xb, y, zc],
          [xa, y, zc]
        ],
        { col: c }
      );
  piso(-w / 2 + 0.4, zb, w / 2 - 0.4, zb - pa, 'vereda', '#cfc6b4');
  if (hondo < 6) {
    t.mata(x0 + 0.8, 0, z0 + 0.8, 0.7, 1.1, '#4f7040', 8);
    return;
  }
  const k = b.k === 'alto' && hondo > 9 ? 4 : i % 4,
    gx = i % 2 ? x1 - 1.7 : x0 + 1.7,
    gz = z0 + 1.6;
  if (k === 4) {
    pileta(t, 0, zb - pa - 4.2, min(3.2, an - 5), 5.5);
    t.mata(x0 + 0.9, 0, z0 + 0.9, 0.8, 1.3, '#4f7040', 9);
    t.mata(x1 - 0.9, 0, z0 + 0.9, 0.8, 1.2, '#55784a', 9);
    return;
  }
  if (k === 0 || k === 3) {
    t.caja(i % 5 ? 'bloque' : 'chapa', gx, 0, gz, 2.8, 2.3, 2.6, { col: i % 5 ? '#ffffff' : '#9aa0a0', fijo: 1 });
    t.caja('chapa', gx, 2.3, gz, 3.1, 0.08, 2.9, { col: ['#8a9092', '#7d6a5a', '#a05a48'][i % 3], piso: 1 });
    t.caja('madera', gx, 0, gz + 1.31, 0.85, 1.95, 0.05, { col: '#6b4c35' });
  }
  if (k === 1) {
    const px = -gx * 0.55,
      pz = z0 + 0.55;
    t.caja('ladrillo', px, 0, pz, 1.5, 0.95, 0.8, { col: '#ffffff', fijo: 1 });
    t.caja('ladrillo', px, 0.95, pz - 0.15, 0.55, 1.5, 0.45, { col: '#ffffff', fijo: 1 });
    t.caja('madera', px, 0.72, pz + 2, 1.9, 0.06, 0.85, { col: '#8a6a45', piso: 1 });
    for (const s of [-0.8, 0.8]) t.caja('madera', px + s, 0, pz + 2, 0.08, 0.72, 0.7, { col: '#6f5335' });
  }
  if (k === 2 || k === 3) {
    const hx = -gx * 0.5,
      n = min(4, floor((hondo - pa - 2.2) / 0.8));
    for (let j = 0; j < n; j++) {
      const z = z0 + 1 + j * 0.8;
      t.caja('tierra', hx, 0, z, min(4.2, an * 0.4), 0.12, 0.5, { col: '#6a4a30' });
      for (let u = -1; u <= 1; u++) t.mata(hx + u * min(1.4, an * 0.13), 0.1, z, 0.3, 0.4, j % 2 ? '#6f9f49' : '#4f8a3f', 5);
    }
  }
  if (k === 1 || k === 2) {
    const sx = gx,
      za = zb - pa - 0.8,
      zc = max(z0 + 1.2, za - 3.6);
    for (const z of [za, zc]) {
      t.caja('metal', sx, 0, z, 0.06, 1.9, 0.06, { col: '#8a9092' });
      t.caja('metal', sx, 1.85, z, 1.3, 0.05, 0.05, { col: '#8a9092' });
    }
    for (const u of [-0.5, 0, 0.5])
      t.tubo(
        'metal',
        [
          [sx + u, 1.86, za],
          [sx + u, 1.86, zc]
        ],
        0.008,
        3,
        { col: '#d9d9d2' }
      );
  }
  t.mata(i % 2 ? x0 + 0.8 : x1 - 0.8, 0, zb - pa - 1.2, 0.75, 1.2, '#4f7040', 8);
};
// ───── entrada ─────
const CASA = { medio: casaMedia, alto: casaAlta, bajo: casaBaja, campo: casaCampo, country: casaQuinta, villa: casaVilla };
export function edificio(id, b, o = {}) {
  let s = o.semilla || 0;
  if (!s) for (const c of id) s = (s * 31 + c.charCodeAt(0)) | 0;
  const t = new Taller(o.detalle === 0 ? 0 : 1, abs(s) + 7);
  t.id = id;
  t.oscuras = !!o.vacia;
  t.puerta = [0, (b.d * METROS) / 2 + 0.2];
  if (b.t === 'casa' && o.lote === 'libre') loteLibre(t, b);
  else if (b.t === 'casa' && o.obra !== undefined && o.obra < 1) {
    obraCasa(t, b, max(0, o.obra));
    if (b.lt && o.obra > 0.3) fondoCasa(t, b, 1);
  } else if (b.t === 'casa') {
    (CASA[b.k] || casaMedia)(t, b, o);
    if (b.lt) fondoCasa(t, b);
  } else if (TIPO[b.t]) TIPO[b.t](t, b, o);
  return { piezas: t.salida(), alto: t.alto, puerta: t.puerta };
}
