/* Economía Espejo · las caras. Hay una sola cabeza (modelos/caras.bin) y unos 180 rasgos: cada uno dice cuánto se corre cada punto.
   const R = rostros(T, ruta); await R.listo;
   R.pide(p)      le da una cara a p si todavía no la tiene en la placa. Devuelve el renglón; 0 es la cara promedio.
   R.mezcla(q)    los rasgos de una persona: { nombre: cuánto }. q: { sem, edad, mujer, tono, ancho, padres, rasgos }. La misma persona da siempre lo mismo.
   R.uniforms     lo que lee el sombreado de la gente: tR (desplazamientos), tPiel y tPelo.
   Entran CUPO caras a la vez: las que hace más que no se ven dejan su lugar. */
import { azar } from './gente.js';
const cl = (x, a, b) => Math.max(a, Math.min(b, x)),
  AN = 1600,
  CUPO = 110,
  PELOS = 11,
  PIELES = 8;
// rasgo, cuánto varía entre la gente y si cambia el nombre de cada lado. «a|b»: a para menos, b para más
const VARIA = [
  ['base-down|base-up', 0.5, 'nose'],
  ['curve-concave|curve-convex', 0.55, 'nose'],
  ['flaring-decr|flaring-incr', 0.5, 'nose'],
  ['greek-decr|greek-incr', 0.45, 'nose'],
  ['hump-decr|hump-incr', 0.6, 'nose'],
  ['nostrils-width-decr|nostrils-width-incr', 0.45, 'nose'],
  ['point-down|point-up', 0.55, 'nose'],
  ['point-width-decr|point-width-incr', 0.6, 'nose'],
  ['scale-depth-decr|scale-depth-incr', 0.4, 'nose'],
  ['scale-horiz-decr|scale-horiz-incr', 0.45, 'nose'],
  ['scale-vert-decr|scale-vert-incr', 0.45, 'nose'],
  ['septumangle-decr|septumangle-incr', 0.4, 'nose'],
  ['volume-decr|volume-incr', 0.45, 'nose'],
  ['width1-decr|width1-incr', 0.45, 'nose'],
  ['width2-decr|width2-incr', 0.45, 'nose'],
  ['width3-decr|width3-incr', 0.5, 'nose'],
  ['angles-down|angles-up', 0.25, 'mouth'],
  ['cupidsbow-decr|cupidsbow-incr', 0.5, 'mouth'],
  ['lowerlip-height-decr|lowerlip-height-incr', 0.5, 'mouth'],
  ['lowerlip-volume-decr|lowerlip-volume-incr', 0.5, 'mouth'],
  ['upperlip-height-decr|upperlip-height-incr', 0.5, 'mouth'],
  ['upperlip-volume-decr|upperlip-volume-incr', 0.5, 'mouth'],
  ['philtrum-volume-decr|philtrum-volume-incr', 0.4, 'mouth'],
  ['scale-horiz-decr|scale-horiz-incr', 0.5, 'mouth'],
  ['trans-down|trans-up', 0.35, 'mouth'],
  ['bones-decr|bones-incr', 0.5, 'chin'],
  ['cleft-decr|cleft-incr', 0.4, 'chin'],
  ['height-decr|height-incr', 0.5, 'chin'],
  ['jaw-drop-decr|jaw-drop-incr', 0.4, 'chin'],
  ['prognathism-decr|prognathism-incr', 0.3, 'chin'],
  ['prominent-decr|prominent-incr', 0.45, 'chin'],
  ['width-decr|width-incr', 0.55, 'chin'],
  ['nubian-decr|nubian-incr', 0.25, 'forehead'],
  ['temple-decr|temple-incr', 0.5, 'forehead'],
  ['trans-backward|trans-forward', 0.3, 'forehead'],
  ['scale-vert-decr|scale-vert-incr', 0.4, 'forehead'],
  ['angle-down|angle-up', 0.35, 'eyebrows'],
  ['trans-down|trans-up', 0.45, 'eyebrows'],
  ['trans-backward|trans-forward', 0.35, 'eyebrows'],
  ['eye-bag-decr|eye-bag-incr', 0.4],
  ['eye-corner1-down|eye-corner1-up', 0.45],
  ['eye-corner2-down|eye-corner2-up', 0.5],
  ['eye-epicanthus-in|eye-epicanthus-out', 0.4],
  ['eye-eyefold-angle-down|eye-eyefold-angle-up', 0.5],
  ['eye-eyefold-concave|eye-eyefold-convex', 0.5],
  ['eye-eyefold-down|eye-eyefold-up', 0.5],
  ['eye-height1-decr|eye-height1-incr', 0.35],
  ['eye-height2-decr|eye-height2-incr', 0.35],
  ['eye-height3-decr|eye-height3-incr', 0.35],
  ['eye-push1-in|eye-push1-out', 0.3],
  ['eye-scale-decr|eye-scale-incr', 0.35],
  ['eye-trans-in|eye-trans-out', 0.45],
  ['eye-trans-down|eye-trans-up', 0.3],
  ['cheek-bones-decr|cheek-bones-incr', 0.55],
  ['cheek-inner-decr|cheek-inner-incr', 0.45],
  ['cheek-trans-down|cheek-trans-up', 0.4],
  ['cheek-volume-decr|cheek-volume-incr', 0.5],
  ['ear-lobe-decr|ear-lobe-incr', 0.5],
  ['ear-scale-decr|ear-scale-incr', 0.35],
  ['ear-wing-decr|ear-wing-incr', 0.5],
  ['ear-rot-backward|ear-rot-forward', 0.4]
];
const FORMA = ['head-diamond', 'head-invertedtriangular', 'head-oval', 'head-rectangular', 'head-round', 'head-square', 'head-triangular'];
const ANIMO = {
  'eyebrowsangle-down': 0.22,
  'mouthangles-down': 0.22,
  'eyebrowstrans-down': 0.16,
  'undefinedeye-height2-decr': -0.18,
  'undefinedeye-height3-decr': 0.1
}; // en reposo, el gesto es tranquilo
const nombre = (r, g) => (g ? g + '-' + r : r);
const campana = n => {
  const a = Math.max(1e-6, azar(n)),
    b = azar(n + 77777);
  return cl(Math.sqrt(-2 * Math.log(a)) * Math.cos(6.28318 * b), -2.2, 2.2);
}; // casi todos cerca del medio, pocos en las puntas

export function mezcla(q) {
  const o = {},
    a = q.edad,
    M = q.mujer ? 'f' : 'm',
    pon = (n, v) => {
      if (v) o[n] = (o[n] || 0) + v;
    },
    [sa, sb] = q.padres || [],
    gen = (k, s = q.sem) => campana(s * 389 + k * 7 + 13),
    propio = k => (sa !== undefined && sb !== undefined ? (gen(k, sa) + gen(k, sb)) * 0.5 + gen(k) * 0.62 : gen(k));
  // edad: de chico a joven y de joven a viejo
  const vi = a <= 25 ? 0 : cl((a - 25) / 58, 0, 1) ** 1.15,
    ch = a >= 24 ? 0 : a <= 11 ? 1 : 1 - (a - 11) / 13,
    jo = 1 - vi - ch;
  // de dónde vienen sus rasgos: se mezclan tres tipos, más o menos según el tono de piel
  const t = q.tono || 0.5,
    u1 = azar(q.sem * 31 + 5),
    u2 = azar(q.sem * 31 + 6),
    af = cl((0.42 - t) * 2.2, 0, 0.85) + u1 * 0.12,
    as = (1 - af) * (u2 < 0.25 ? 0.25 + u1 * 0.4 : u2 * 0.22),
    T = q.tipos ? { ca: q.tipos[0], as: q.tipos[1], af: q.tipos[2] } : { ca: Math.max(0, 1 - af - as), as, af };
  for (const r in T)
    for (const [e, w] of [
      ['child', ch],
      ['young', jo],
      ['old', vi]
    ])
      pon(`${r}-${M}-${e}`, T[r] * w);
  const k0 = a < 13 ? 0.4 : 0.72;
  VARIA.forEach(([par, s, g], i) => {
    const v = cl(
        cl(propio(i + 1) * s, -0.95, 0.95) * k0 + (ANIMO[g + par.split('|')[0]] || 0),
        par === 'angle-down|angle-up' || par === 'angles-down|angles-up' ? -0.04 : -0.95,
        0.95
      ),
      [m, n] = par.split('|');
    pon(nombre(v < 0 ? m : n, g), Math.abs(v));
  });
  const f = Math.floor(azar(q.sem * 31 + 9) * 7),
    h = Math.floor(azar(q.sem * 31 + 10) * 7);
  pon(FORMA[f], 0.25 + azar(q.sem * 31 + 11) * 0.5);
  if (h !== f) pon(FORMA[h], azar(q.sem * 31 + 12) * 0.35);
  const W = (q.ancho || 1) - 1 + campana(q.sem * 31 + 14) * 0.03;
  if (W > 0) {
    pon('head-fat-incr', cl(W * 3.4, 0, 0.8));
    pon('neck-double-incr', cl(W * 3 + vi * 0.15, 0, 0.8));
  } else pon('head-fat-decr', cl(-W * 5, 0, 0.6));
  if (vi > 0.3) {
    pon('ear-scale-incr', vi * 0.35);
    pon('eye-bag-incr', vi * 0.3);
  }
  if (a < 4) {
    pon('head-round', 0.5);
    pon('cheek-volume-incr', 0.7);
    pon('eye-scale-incr', 0.3);
  }
  if (!q.mujer && a > 16) pon('chin-bones-incr', 0.15);
  pon('@sonrie', cl(0.3 + campana(q.sem * 31 + 15) * 0.12, 0.06, 0.55));
  if (q.rasgos)
    for (const n in q.rasgos) {
      if (n[0] === '=') {
        for (const k in o) if (k.startsWith(n.slice(1))) delete o[k];
      } else o[n] = q.rasgos[n];
    }
  return o;
}

export function rostros(T, ruta) {
  let n = 0,
    AL = 1,
    P = null,
    N0 = null,
    tri = null,
    D = {},
    capas = new Array(CUPO).fill(null),
    reloj = 0;
  const tR = new T.DataArrayTexture(new Uint16Array(4), 1, 1, 1),
    fijas = [CUPO, CUPO + 1, CUPO + 2],
    blanco = (w, h, l, f, F) => {
      const t = new T.DataArrayTexture(new Uint8Array(w * h * l * f).fill(170), w, h, l);
      t.format = F;
      t.type = T.UnsignedByteType;
      t.minFilter = T.LinearMipmapLinearFilter;
      t.magFilter = T.LinearFilter;
      t.generateMipmaps = true;
      t.anisotropy = 8;
      t.unpackAlignment = 1;
      t.needsUpdate = true;
      return t;
    };
  tR.format = T.RGBAFormat;
  tR.type = T.HalfFloatType;
  tR.minFilter = tR.magFilter = T.NearestFilter;
  const tPiel = blanco(640, 1216, PIELES, 4, T.RGBAFormat),
    tPelo = blanco(1024, 1024, PELOS, 2, T.RGFormat),
    uniforms = { tR: { value: tR }, tPiel: { value: tPiel }, tPelo: { value: tPelo } };
  const normales = X => {
    const o = new Float32Array(n * 3);
    for (let i = 0; i < tri.length; i += 3) {
      const a = tri[i] * 3,
        b = tri[i + 1] * 3,
        c = tri[i + 2] * 3,
        ux = X[b] - X[a],
        uy = X[b + 1] - X[a + 1],
        uz = X[b + 2] - X[a + 2],
        vx = X[c] - X[a],
        vy = X[c + 1] - X[a + 1],
        vz = X[c + 2] - X[a + 2],
        x = uy * vz - uz * vy,
        y = uz * vx - ux * vz,
        z = ux * vy - uy * vx;
      for (const k of [a, b, c]) {
        o[k] += x;
        o[k + 1] += y;
        o[k + 2] += z;
      }
    }
    for (let i = 0; i < o.length; i += 3) {
      const l = Math.hypot(o[i], o[i + 1], o[i + 2]) || 1;
      o[i] /= l;
      o[i + 1] /= l;
      o[i + 2] /= l;
    }
    return o;
  };
  const mueve = (o, X) => {
    for (const r in o) {
      const d = D[r],
        v = o[r];
      if (!d || !v) continue;
      const e = (d.e / 32767) * v,
        I = d.i,
        Q = d.d;
      for (let k = 0; k < I.length; k++) {
        const j = I[k] * 3;
        X[j] += Q[k * 3] * e;
        X[j + 1] += Q[k * 3 + 1] * e;
        X[j + 2] += Q[k * 3 + 2] * e;
      }
    }
    return X;
  };
  const H = v => T.DataUtils.toHalfFloat(v),
    sube = (o, capa) => {
      const X = mueve(o, P.slice()),
        N = normales(X),
        A = tR.image.data,
        b0 = capa * AN * AL * 2 * 4,
        b1 = b0 + AN * AL * 4;
      for (let i = 0; i < n; i++)
        for (let k = 0; k < 3; k++) {
          A[b0 + i * 4 + k] = H(X[i * 3 + k] - P[i * 3 + k]);
          A[b1 + i * 4 + k] = H(N[i * 3 + k] - N0[i * 3 + k]);
        }
      tR.addLayerUpdate(capa);
      tR.needsUpdate = true;
    };
  const trae = async (f, w, h, pone) => {
    const b = await createImageBitmap(await (await fetch(new URL(f, ruta))).blob(), {
        colorSpaceConversion: 'none',
        premultiplyAlpha: 'none'
      }),
      c = new OffscreenCanvas(w, h),
      g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(b, 0, 0);
    b.close();
    pone(g.getImageData(0, 0, w, h).data);
  };
  const imagenes = async () => {
    await Promise.all(
      Array.from({ length: PIELES }, (_, l) =>
        trae(`piel${l}.webp`, 640, 1216, d => {
          const A = tPiel.image.data,
            w = 640 * 4;
          for (let y = 0; y < 1216; y++) A.set(d.subarray(y * w, y * w + w), (l * 1216 + 1215 - y) * w);
        })
      )
    );
    tPiel.needsUpdate = true;
    for (let l = 0; l < PELOS; l++)
      await trae(`pelo${l}.webp`, 2048, 1024, d => {
        const A = tPelo.image.data;
        for (let y = 0; y < 1024; y++)
          for (let x = 0, k = (l * 1024 + 1023 - y) * 2048, i = y * 8192; x < 1024; x++, k += 2, i += 4) {
            A[k] = d[i];
            A[k + 1] = d[i + 4096];
          }
      });
    tPelo.needsUpdate = true;
  };
  const listo = fetch(new URL('caras.bin', ruta))
    .then(r => r.arrayBuffer())
    .then(b => {
      const l = new DataView(b).getUint32(0, true),
        h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, l))),
        o = 4 + l;
      n = h.n;
      for (const [k, m, e, p] of h.l) {
        if (k === '@P') P = new Float32Array(b.slice(o + p, o + p + n * 12));
        else if (k === '@T') tri = new Uint16Array(b.slice(o + p, o + p + m * 6));
        else if (k !== '@O') D[k] = { e, i: new Uint16Array(b, o + p, m), d: new Int16Array(b, o + p + m * 2, m * 3) };
      }
      AL = Math.ceil(n / AN);
      tR.image = { data: new Uint16Array(AN * AL * 2 * 4 * (CUPO + 3)), width: AN, height: AL * 2, depth: CUPO + 3 };
      N0 = normales(P);
      fijas.forEach((c, i) => sube([{ '@cierra': 1 }, { '@abre': 1 }, { '@sonrie': 1, 'eye-height3-decr': 0.25 }][i], c));
      tR.clearLayerUpdates();
      tR.needsUpdate = true;
      api.AL = AL;
      api.listas = true;
      imagenes();
      return api;
    });
  let hechas = 0;
  const api = {
    uniforms,
    listo,
    AN,
    CUPO,
    mezcla,
    listas: false,
    turno() {
      reloj++;
      hechas = 0;
    },
    suelta(p) {
      if (p.capa) {
        capas[p.capa] = null;
        p.capa = 0;
      }
    },
    pide(p, apuro) {
      if (!api.listas) return 0;
      if (p.capa && capas[p.capa] === p) {
        p.capaT = reloj;
        return p.capa;
      }
      if (hechas >= (apuro ? 12 : 4)) return 0;
      let c = 0,
        viejo = reloj - 2;
      for (let i = 1; i < CUPO; i++) {
        if (!capas[i]) {
          c = i;
          break;
        }
        if (capas[i].capaT < viejo) {
          viejo = capas[i].capaT;
          c = i;
        }
      }
      if (!c) return 0;
      if (capas[c]) capas[c].capa = 0;
      hechas++;
      capas[c] = p;
      p.capa = c;
      p.capaT = reloj;
      sube(p.rostro || (p.rostro = mezcla(p.genes)), c);
      return c;
    }
  };
  return api;
}
