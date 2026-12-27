/* Economía Espejo en 3D · Pone cada edificio en su terreno. Junta por material todo lo de una misma zona, así se dibuja rápido, y rehace solo la zona que cambió. */
import * as T from 'three';
import { METROS, acota, lin, suave } from './util.js';
import { materiales } from './materiales.js';
import { edificio } from './edificios.js';

const NO = ['plaza', 'ext'],
  ZON = 62;
export async function casas(ren, esc, D0, S) {
  let D = D0;
  const mats = await materiales(ren);
  for (const k in mats) if (mats[k] && mats[k].isMaterial && mats[k].alphaTest > 0) mats[k].alphaToCoverage = true;
  const mSom = new T.MeshBasicMaterial(),
    gr = new T.Group(),
    Z = new Map(),
    E = {};
  esc.add(gr);
  const m4 = new T.Matrix4(),
    v3 = new T.Vector3(),
    n3 = new T.Vector3();
  const matriz = (id, b) => {
    const r = D.RIG[id],
      [x, , z] = S.enR(id, b.x + b.w / 2, b.y + b.d / 2);
    return new T.Matrix4().set(r.c, 0, -r.s, x, 0, 1, 0, 0, r.s, 0, r.c, z, 0, 0, 0, 1);
  };
  const firma = (id, W) => {
      const a = W.a[id];
      if (NO.includes(D.PLACES[id].t)) return null;
      if (D.away(id)) return null;
      const o = a && a.obr,
        lc = D.PLACES[id].lc ? D.local(id) : null;
      return [
        a && a.lot === 1 && !o ? 'libre' : '',
        o ? Math.min(4, Math.floor(avance(o) * 5)) : '',
        a && a.dc > 20 ? 'sol' : '',
        lc ? lc.f : '',
        lc && lc.cer ? 1 : ''
      ].join();
    },
    avance = o => acota(1 - (o.left || 0) / 14, 0, 1);
  const corta = id => {
    const b = D.PLACES[id];
    if (b.t !== 'casa' || b.k === 'villa' || b.vx) return b;
    const f = b.y + b.d,
      h = Math.min(...D.RY.filter(q => q > f).map(q => q - 0.52 - f), 9);
    return h < 0.22 ? { ...b, d: b.d - (0.22 - h) } : b;
  }; // que el umbral y los canteros no pisen la calle
  const pone = id => {
    const b = corta(id);
    if (NO.includes(b.t)) return;
    const M = matriz(id, b),
      p = v3.setFromMatrixPosition(M),
      k = Math.floor(p.x / ZON) + '|' + Math.floor(p.z / ZON);
    E[id] = { id, b, M, I: M.clone().invert(), x: p.x, z: p.z, k, w: (b.w * METROS) / 2, d: (b.d * METROS) / 2, alto: b.h * 2.6 };
    if (!Z.has(k)) Z.set(k, { ids: [], g: [null, null], c: null });
    Z.get(k).ids.push(id);
  };
  for (const id in D.PLACES) pone(id);
  const centra = z => {
    const c = z.ids.map(i => E[i]);
    z.c = [c.reduce((s, e) => s + e.x, 0) / c.length, c.reduce((s, e) => s + e.z, 0) / c.length];
  };
  for (const z of Z.values()) centra(z);
  let lot = D.loteo(); // lot: dónde está el loteo, que cambia de lugar con el tamaño del pueblo
  function junta(z, det) {
    // todas las piezas de la zona, una malla por material
    const P = new Map();
    for (const id of z.ids) {
      const e = E[id];
      if (e.f === null || e.f === undefined) continue;
      const [lib, ob, , rub, cer] = e.f.split(',');
      const r = edificio(id, e.b, {
        obra: ob !== '' ? (+ob + 0.5) / 5 : undefined,
        lote: lib || undefined,
        rubro: rub || undefined,
        cerrado: !!cer,
        semilla: +id.replace(/\D/g, '') || id.length * 31 + id.charCodeAt(0),
        detalle: det
      });
      if (det) {
        e.alto = r.alto || e.alto;
        e.puerta = r.puerta;
        const j = (e.caja = [-e.w, e.w, -e.d, e.d]),
          T1 = 2.4;
        for (const q of r.piezas) {
          if (!q.geo || !q.geo.attributes.position) continue;
          q.geo.computeBoundingBox();
          const { min: a, max: b } = q.geo.boundingBox;
          j[0] = Math.min(j[0], Math.max(a.x, -e.w - T1));
          j[1] = Math.max(j[1], Math.min(b.x, e.w + T1));
          j[2] = Math.min(j[2], Math.max(a.z, -e.d - T1));
          j[3] = Math.max(j[3], Math.min(b.z, e.d + T1));
        }
      }
      for (const q of r.piezas) {
        if (!q.geo || !q.geo.attributes.position) continue;
        if (!P.has(q.mat)) P.set(q.mat, []);
        P.get(q.mat).push([q.geo, e]);
      }
    }
    const g = new T.Group(),
      som = [];
    g.userData.luz = [];
    for (const [k, l] of P) {
      const mat = typeof k === 'string' ? mats[k] : k;
      if (!mat) {
        console.warn('sin material', k);
        continue;
      }
      let n = 0,
        ni = 0;
      const at = new Map();
      for (const [q] of l) {
        n += q.attributes.position.count;
        ni += q.index ? q.index.count : q.attributes.position.count;
        for (const a in q.attributes) at.set(a, q.attributes[a].itemSize);
      }
      const G = new T.BufferGeometry(),
        B = {};
      for (const [a, s] of at) B[a] = new Float32Array(n * s).fill(a === 'color' ? 1 : 0);
      const ix = new (n > 65535 ? Uint32Array : Uint16Array)(ni);
      let o = 0,
        oi = 0;
      for (const [q, e] of l) {
        const c = q.attributes.position.count,
          nm = e.M;
        for (const [a, s] of at) {
          const f = q.attributes[a];
          if (!f) continue;
          if (a === 'position' || a === 'normal')
            for (let i = 0; i < c; i++) {
              v3.fromBufferAttribute(f, i);
              if (a === 'position') v3.applyMatrix4(nm);
              else v3.transformDirection(nm);
              v3.toArray(B[a], (o + i) * 3);
            }
          else if (f.isInterleavedBufferAttribute || f.normalized)
            for (let i = 0; i < c; i++) for (let j = 0; j < s; j++) B[a][(o + i) * s + j] = f.getComponent(i, j);
          else B[a].set(f.array.subarray(0, c * s), o * s);
        }
        if (at.has('aLuz')) g.userData.luz.push([e.id, G, o, c]);
        if (q.index) for (let i = 0; i < q.index.count; i++) ix[oi++] = q.index.array[i] + o;
        else for (let i = 0; i < c; i++) ix[oi++] = o + i;
        o += c;
      }
      for (const [a, s] of at) G.setAttribute(a, new T.BufferAttribute(B[a], s));
      G.setIndex(new T.BufferAttribute(ix, 1));
      if (B.aLuz) G.userData.aLuz = B.aLuz.slice();
      const M = new T.Mesh(G, mat);
      M.receiveShadow = true;
      g.add(M);
      if (!(mat.transparent || mat.alphaTest > 0 || mat.userData.sinSombra)) som.push([B.position, ix]);
      else if (!mat.userData.sinSombra && !mat.transparent) M.castShadow = true;
    }
    if (som.length) {
      const G = new T.BufferGeometry(),
        n = som.reduce((s, q) => s + q[0].length, 0),
        ni = som.reduce((s, q) => s + q[1].length, 0),
        p = new Float32Array(n),
        ix = new Uint32Array(ni);
      let o = 0,
        oi = 0;
      for (const [a, b] of som) {
        p.set(a, o);
        const k = o / 3;
        for (let i = 0; i < b.length; i++) ix[oi++] = b[i] + k;
        o += a.length;
      }
      G.setAttribute('position', new T.BufferAttribute(p, 3));
      G.setIndex(new T.BufferAttribute(ix, 1));
      const M = new T.Mesh(G, mSom);
      M.castShadow = true;
      M.onBeforeShadow = () => {
        G.drawRange.count = Infinity;
      };
      M.onBeforeRender = () => {
        G.drawRange.count = 0;
      };
      g.add(M);
    } // la sombra de toda la zona es un solo bulto, que no se ve
    return g;
  }
  const saca = g => {
    if (!g) return;
    gr.remove(g);
    g.children.forEach(m => m.geometry.dispose());
  };
  let on = {},
    cola = [];
  const pinta = (g, id) => {
    for (const [i, G, o, c] of g.userData.luz) {
      if (id && i !== id) continue;
      const a = G.attributes.aLuz;
      for (let j = o; j < o + c; j++) a.array[j] = on[i] ? G.userData.aLuz[j] : 1;
      a.needsUpdate = true;
    }
  };
  const yo = {
    mats,
    E,
    grupo: gr,
    falta: () => cola.length,
    revisa(W, D1, noche) {
      D = D1;
      if (D.loteo() !== lot) {
        lot = D.loteo();
        for (const id of window.Motor.BARRIO) {
          const k = E[id].k,
            z = Z.get(k);
          z.ids.splice(z.ids.indexOf(id), 1);
          if (!cola.includes(k)) cola.push(k);
          pone(id);
          centra(Z.get(E[id].k));
        }
      }
      const primera = !Object.values(E).some(e => e.f !== undefined),
        sucias = new Set();
      for (const id in E) {
        const f = firma(id, W);
        if (f !== E[id].f) {
          E[id].f = f;
          sucias.add(E[id].k);
        }
      }
      for (const k of sucias) {
        const z = Z.get(k);
        if (primera) {
          z.g.forEach((g, i) => {
            saca(g);
            z.g[i] = junta(z, i);
            gr.add(z.g[i]);
            z.g[i].visible = false;
          });
        } else if (!cola.includes(k)) cola.push(k);
      }
      if (cola.length) {
        const z = Z.get(cola.shift());
        z.g.forEach((g, i) => {
          const n = junta(z, i);
          n.visible = g ? g.visible : false;
          saca(g);
          z.g[i] = n;
          gr.add(n);
          for (const id of z.ids) pinta(n, id);
        });
      }
      if (noche > 0.01)
        for (const id in E) {
          const p = !!D.prende(id);
          if (p !== on[id]) {
            on[id] = p;
            for (const g of Z.get(E[id].k).g) pinta(g, id);
          }
        }
    },
    noche(n) {
      if (mats.noche) mats.noche(n);
    },
    cuadro(dt, cam, t) {
      const R = cam.position.y > 120 ? 0 : 135;
      for (const z of Z.values()) {
        const d = Math.hypot(z.c[0] - cam.position.x, z.c[1] - cam.position.z, cam.position.y * 0.8),
          c = d < R ? 1 : 0;
        if (z.g[0]) {
          z.g[0].visible = !c;
          z.g[1].visible = !!c;
        }
      }
      if (mats.cuadro) mats.cuadro(dt, t);
    },
    choca([x, y, z]) {
      for (const id in E) {
        const e = E[id];
        if (e.f === null || Math.abs(x - e.x) + Math.abs(z - e.z) > 45 || y > e.alto + 0.6) continue;
        v3.set(x, 0, z).applyMatrix4(e.I);
        if (Math.abs(v3.x) < e.w + 0.5 && Math.abs(v3.z) < e.d + 0.5) return true;
      }
      return false;
    },
    adentro(id, x, z) {
      const e = E[id];
      if (!e || e.f === null) return false;
      v3.set(x, 0, z).applyMatrix4(e.I);
      return Math.abs(v3.x) < e.w - 0.1 && Math.abs(v3.z) < e.d - 0.1;
    },
    rayo(ra) {
      let b = null;
      for (const id in E) {
        const e = E[id];
        if (e.f === null) continue;
        const o = v3.copy(ra.origin).applyMatrix4(e.I),
          d = n3.copy(ra.direction).transformDirection(e.I);
        let a = 0,
          c = 1e9;
        for (const [k, l, h] of [
          ['x', -e.w, e.w],
          ['y', 0, id === 'igl' ? 9 : Math.max(e.alto, 1.5)],
          ['z', -e.d, e.d]
        ]) {
          if (Math.abs(d[k]) < 1e-9) {
            if (o[k] < l || o[k] > h) c = -1;
            continue;
          }
          let p = (l - o[k]) / d[k],
            q = (h - o[k]) / d[k];
          if (p > q) [p, q] = [q, p];
          a = Math.max(a, p);
          c = Math.min(c, q);
        }
        if (c > a && (!b || a < b.d)) b = { id, d: a };
      }
      return b;
    },
    puertas() {
      return Object.values(E)
        .filter(e => e.f !== null)
        .map(e => {
          const p = v3.set(e.puerta ? e.puerta[0] : 0, 0, (e.puerta ? e.puerta[1] : e.d) + 0.8).applyMatrix4(e.M);
          return [p.x, p.z, on[e.id] ? 1 : 0, e.b.t === 'casa' ? 6 : 9];
        });
    },
    donde(id) {
      if (id === 'plaza') {
        const q = S.m3((D.PZR[0] + D.PZR[2]) / 2, (D.PZR[1] + D.PZR[3]) / 2);
        return { x: q[0], y: 0, z: q[2], alto: 4 };
      }
      if (id === 'ext') id = 'puerto';
      const e = E[id];
      return e && { x: e.x, y: 0, z: e.z, alto: e.alto, e };
    }
  };
  return yo;
}
