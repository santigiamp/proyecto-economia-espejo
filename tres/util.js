/* Economía Espejo en 3D · Herramientas comunes: azar con semilla, texturas dibujadas por código y mallas que se juntan por material. */
import * as T from 'three';
export const METROS = 6; // metros que mide cada casilla del mapa
export const acota = (x, a, b) => Math.max(a, Math.min(b, x)),
  suave = (a, b, x) => {
    x = acota((x - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  },
  mezcla = (a, b, t) => a + (b - a) * t;
export const azar =
  (s = 7) =>
  () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
const C = new T.Color();
export const lin = c => {
  C.set(c);
  return [C.r, C.g, C.b];
};
export function lienzo(n, m, f) {
  const c = document.createElement('canvas');
  c.width = n;
  c.height = m;
  f(c.getContext('2d'), n, m);
  return c;
}
export function textura(n, f, o = {}) {
  // o.k: metros que cubre una repetición; o.dato: no es un color
  const t = new T.CanvasTexture(lienzo(n, n, f));
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 8;
  if (!o.dato) t.colorSpace = T.SRGBColorSpace;
  if (o.k) t.repeat.set(1 / o.k, 1 / o.k);
  return t;
}
export function relieve(tex, fuerza = 2) {
  // el mapa de normales sale de la claridad de la textura
  const c = tex.image,
    n = c.width,
    a = c.getContext('2d').getImageData(0, 0, n, n).data,
    g = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) g[i] = (a[i * 4] * 0.5 + a[i * 4 + 1] * 0.4 + a[i * 4 + 2] * 0.1) / 255;
  const t = textura(
    n,
    x => {
      const d = x.createImageData(n, n),
        q = (i, j) => g[((j + n) % n) * n + ((i + n) % n)];
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const u = (q(i - 1, j) - q(i + 1, j)) * fuerza,
            v = (q(i, j - 1) - q(i, j + 1)) * fuerza,
            l = Math.hypot(u, v, 1),
            k = (j * n + i) * 4;
          d.data[k] = ((u / l) * 0.5 + 0.5) * 255;
          d.data[k + 1] = ((-v / l) * 0.5 + 0.5) * 255;
          d.data[k + 2] = ((1 / l) * 0.5 + 0.5) * 255;
          d.data[k + 3] = 255;
        }
      x.putImageData(d, 0, 0);
    },
    { dato: 1 }
  );
  t.repeat.copy(tex.repeat);
  return t;
}
export class Malla {
  // junta caras de a poco y termina en una sola geometría
  constructor() {
    this.p = [];
    this.n = [];
    this.u = [];
    this.c = [];
    this.i = [];
  }
  v(x, y, z, nx, ny, nz, u, v, c) {
    this.p.push(x, y, z);
    this.n.push(nx, ny, nz);
    this.u.push(u, v);
    this.c.push(c[0], c[1], c[2]);
    return this.p.length / 3 - 1;
  }
  cara(a, b, c, d, col = [1, 1, 1], uv) {
    // cuatro puntos en sentido antihorario mirados de afuera
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      uz = b[2] - a[2],
      k0 = d[0] === a[0] && d[1] === a[1] && d[2] === a[2] ? c : d,
      wx = k0[0] - a[0],
      wy = k0[1] - a[1],
      wz = k0[2] - a[2];
    let n = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx];
    const l = Math.hypot(...n) || 1;
    n = n.map(q => q / l);
    const L = Math.hypot(ux, uy, uz),
      H = Math.hypot(wx, wy, wz),
      pl = Math.abs(n[1]) > 0.6,
      q =
        uv ||
        (pl
          ? [a, b, c, d].map(z => [z[0], -z[2]])
          : [
              [0, 0],
              [L, 0],
              [L, H],
              [0, H]
            ]),
      k = [a, b, c, d].map((z, i) => this.v(z[0], z[1], z[2], n[0], n[1], n[2], q[i][0], q[i][1], col));
    this.i.push(k[0], k[1], k[2], k[0], k[2], k[3]);
  }
  caja(cx, y0, cz, w, h, d, col = [1, 1, 1], ry = 0, sinPiso = 1) {
    // apoyada en y0
    const co = Math.cos(ry),
      si = Math.sin(ry),
      P = (x, y, z) => [cx + x * co + z * si, y0 + y, cz - x * si + z * co],
      x = w / 2,
      z = d / 2;
    this.cara(P(-x, 0, z), P(x, 0, z), P(x, h, z), P(-x, h, z), col);
    this.cara(P(x, 0, -z), P(-x, 0, -z), P(-x, h, -z), P(x, h, -z), col);
    this.cara(P(x, 0, z), P(x, 0, -z), P(x, h, -z), P(x, h, z), col);
    this.cara(P(-x, 0, -z), P(-x, 0, z), P(-x, h, z), P(-x, h, -z), col);
    this.cara(P(-x, h, z), P(x, h, z), P(x, h, -z), P(-x, h, -z), col);
    if (!sinPiso) this.cara(P(-x, 0, -z), P(x, 0, -z), P(x, 0, z), P(-x, 0, z), col);
  }
  tubo(a, b, r0, r1, n, col = [1, 1, 1], tapa = 1) {
    // de un punto a otro
    const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      L = d.length() || 1;
    d.divideScalar(L);
    const u = Math.abs(d.y) > 0.9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0),
      e = u.clone().cross(d).normalize(),
      f = d.clone().cross(e),
      k0 = this.p.length / 3;
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * Math.PI * 2,
        x = Math.cos(t),
        y = Math.sin(t),
        N = [e.x * x + f.x * y, e.y * x + f.y * y, e.z * x + f.z * y];
      this.v(a[0] + N[0] * r0, a[1] + N[1] * r0, a[2] + N[2] * r0, ...N, (i / n) * r0 * 6.28, 0, col);
      this.v(b[0] + N[0] * r1, b[1] + N[1] * r1, b[2] + N[2] * r1, ...N, (i / n) * r0 * 6.28, L, col);
    }
    for (let i = 0; i < n; i++) {
      const q = k0 + i * 2;
      this.i.push(q, q + 2, q + 1, q + 1, q + 2, q + 3);
    }
    if (tapa && r1 > 0.001) {
      const c = this.v(...b, d.x, d.y, d.z, 0, 0, col),
        s = this.p.length / 3;
      for (let i = 0; i <= n; i++) {
        const t = (i / n) * Math.PI * 2,
          x = Math.cos(t),
          y = Math.sin(t);
        this.v(
          b[0] + (e.x * x + f.x * y) * r1,
          b[1] + (e.y * x + f.y * y) * r1,
          b[2] + (e.z * x + f.z * y) * r1,
          d.x,
          d.y,
          d.z,
          x * r1,
          y * r1,
          col
        );
      }
      for (let i = 0; i < n; i++) this.i.push(c, s + i, s + i + 1);
    }
  }
  suma(geo, m, tinte) {
    // agrega otra geometría ya ubicada
    const k = this.p.length / 3,
      P = geo.attributes.position,
      N = geo.attributes.normal,
      U = geo.attributes.uv,
      K = geo.attributes.color,
      a = new T.Vector3(),
      nm = new T.Matrix3().getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) {
      a.fromBufferAttribute(P, i).applyMatrix4(m);
      this.p.push(a.x, a.y, a.z);
      a.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
      this.n.push(a.x, a.y, a.z);
      this.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
      const t = tinte || [1, 1, 1];
      this.c.push((K ? K.getX(i) : 1) * t[0], (K ? K.getY(i) : 1) * t[1], (K ? K.getZ(i) : 1) * t[2]);
    }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) this.i.push(k + geo.index.getX(i));
    else for (let i = 0; i < P.count; i++) this.i.push(k + i);
  }
  geo() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    return g;
  }
}
export function manchas(n = 256) {
  // ruido suave que se repite sin que se note la costura: en rojo manchas grandes, en verde finas
  const r = azar(77),
    g = (q, k) => {
      const t = Array.from({ length: q * q }, r),
        s = new Float32Array(n * n);
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const x = (i / n) * q,
            y = (j / n) * q,
            a = x | 0,
            b = y | 0,
            u = x - a,
            v = y - b,
            f = u * u * (3 - 2 * u),
            h = v * v * (3 - 2 * v),
            c = (p, o) => t[((b + o) % q) * q + ((a + p) % q)];
          s[j * n + i] = k * ((c(0, 0) * (1 - f) + c(1, 0) * f) * (1 - h) + (c(0, 1) * (1 - f) + c(1, 1) * f) * h);
        }
      return s;
    },
    A = [g(8, 0.5), g(17, 0.27), g(34, 0.15), g(67, 0.08)],
    B = [g(23, 0.5), g(46, 0.3), g(91, 0.2)],
    d = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    d[i * 4] = A.reduce((s, q) => s + q[i], 0) * 255;
    d[i * 4 + 1] = B.reduce((s, q) => s + q[i], 0) * 255;
    d[i * 4 + 3] = 255;
  }
  const t = new T.DataTexture(d, n, n);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
export const RUIDO =
  'float hh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return nn(p)*.5+nn(p*2.03+7.1)*.27+nn(p*4.1+3.7)*.15+nn(p*8.3)*.08;}\n';
