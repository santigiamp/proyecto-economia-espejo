/* Economía Espejo en 3D · Todo lo que se mueve: lee dónde está cada uno en `Pueblo` y se lo pasa a gente.js y vehiculos.js en metros. */
import * as T from 'three';
import { METROS, acota } from './util.js';
import { AGUA } from './suelo.js';

const PI = Math.PI,
  gira = (a, b, k) => {
    const q = b - a;
    return a + Math.atan2(Math.sin(q), Math.cos(q)) * k;
  };
export async function andantes(ren, esc, D0, S) {
  let D = D0,
    prev = new Map(),
    GL = new Map(),
    toca = [],
    faros = [],
    autos = new Map(),
    v0 = null;
  const nada = () => ({ grupo: new T.Group(), pon() {}, cuadro() {} });
  const [mg, mv] = await Promise.all([
    import('./gente.js').catch(e => (console.warn('gente', e.message), null)),
    import('./vehiculos.js').catch(e => (console.warn('vehiculos', e.message), null))
  ]);
  const G = mg ? await mg.gente(T, { max: 260, ren }) : nada(),
    V = mv ? await mv.vehiculos(T, { max: 170, ren }) : nada();
  esc.add(G.grupo, V.grupo);
  const asf = r => D.desde(r, D.corte(r).as),
    piso = (x, y) => {
      if (x > D.PZR[0] && x < D.PZR[2] && y > D.PZR[1] && y < D.PZR[3]) return 0.14;
      const R = D.red(),
        u = R.XL.find(q => Math.abs(q - x) < 0.5),
        w = R.YL.find(q => Math.abs(q - y) < 0.5),
        a = u !== undefined && y > R.rx[u][0] - 0.5 && y < R.rx[u][1],
        b = w !== undefined && x > R.ry[w][0] - 0.5 && x < Math.max(R.ry[w][1], w === 9 ? 1e3 : 0),
        c = Math.abs(y - D.CAL);
      if ((a && Math.abs(u - x) < asf(u)) || (w !== undefined && (b || w === 9) && Math.abs(w - y) < asf(w))) return 0.02;
      return a || b || (c < 0.5 && x > 24 && x < 20.8 + D.QX) ? 0.14 : 0.03;
    };
  // rumbo y velocidad salen de lo que se movió de verdad; el giro va suave
  const anda = (k, x, y, z, dt, r0, tau = 7) => {
    let p = prev.get(k);
    if (!p || Math.hypot(p.x - x, p.z - z) > 14) {
      p = { x, y, z, r: r0 === undefined ? (p ? p.r : 0) : r0, v: 0, g: 0 };
      prev.set(k, p);
      p.n = nc;
      return p;
    }
    const dx = x - p.x,
      dz = z - p.z,
      d = Math.hypot(dx, dz),
      v = dt > 0 ? d / dt : 0,
      q = Math.min(1, dt * tau),
      rv = p.r;
    if (d > 0.004 && v > 0.12) p.r = gira(p.r, Math.atan2(dx, dz), q);
    else if (r0 !== undefined && v < 0.05) p.r = gira(p.r, r0, q * 0.5);
    p.g = dt > 0 ? p.g + (acota(Math.atan2(Math.sin(p.r - rv), Math.cos(p.r - rv)) / dt, -2, 2) - p.g) * Math.min(1, dt * 6) : 0;
    p.v += (v - p.v) * Math.min(1, dt * 6);
    p.x = x;
    p.y += (y - p.y) * Math.min(1, dt * 9);
    p.z = z;
    p.n = nc;
    return p;
  };
  let nc = 0,
    aspN = new Map(),
    mesA = -1;
  const asp = p => {
    const m = D.month();
    if (m !== mesA) {
      mesA = m;
      aspN.clear();
    }
    const k = p.id + '|' + p.age + '|' + p.t;
    let a = aspN.get(k);
    if (!a) {
      a = window.Figuras.aspecto(p, m);
      aspN.set(k, a);
    }
    return a;
  };
  const rueda = (k, o, dt) => {
    const r = PI / 2 - o.r,
      z = prev.get(k),
      p = z || { r, v: 0, g: 0 };
    if (!z) prev.set(k, p);
    if (dt > 0) {
      p.g += (acota(Math.atan2(Math.sin(r - p.r), Math.cos(r - p.r)) / dt, -2, 2) - p.g) * Math.min(1, dt * 6);
      p.v += ((o.sp || 0) - p.v) * Math.min(1, dt * 6);
    }
    p.r = r;
    p.n = nc;
    return p;
  }; // los vehículos ya vienen con su lugar y su giro: acá no se suaviza nada, así lo que se ve es lo que se mide
  return {
    G,
    V,
    lugar: id => {
      const o = v0 && v0.walkers.find(o => o.id === id);
      return o ? (D.PLACES[o.at] ? o.at : o.p.h) : null;
    },
    donde: id => GL.get(id),
    auto: h => autos.get(h),
    tocables: () => toca,
    faros: (x, z) => faros.sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z)),
    cuadro(dt, v, cam, noche, dentro) {
      D = window.Pueblo.datos3();
      v0 = v;
      nc++;
      const W = v.W,
        lg = [],
        lv = [];
      toca = [];
      GL = new Map();
      autos = new Map();
      const mete = (id, o, r, alto) => toca.push({ id, o, x: r.x, y: r.y, z: r.z, alto });
      const pers = (o, k) => {
        const [x, y] = o.pos,
          m = o.X === undefined ? S.m3(x, y) : [o.X, 0, o.Y],
          mov = !!o.path && !o.hold,
          p = anda(k, m[0], piso(x, y), m[2], dt),
          i = o.id;
        const r = {
          id: k,
          x: p.x,
          y: p.y,
          z: p.z,
          rumbo: p.r,
          v: mov ? p.v : 0,
          pose: mov && p.v > 0.1 ? 'camina' : o.at === 'igl' || (o.at === 'plaza' && i % 3 === 0) ? 'charla' : 'parado',
          oficio:
            o.p.job && W.a[o.p.job]
              ? `${window.Figuras.oficio ? window.Figuras.oficio(o.p) || '' : ''} ${o.p.puesto || ''} ${W.a[o.p.job].n}`
              : '',
          mochila: o.p.t === 'menor' && o.p.age > 5 && o.to === 'esc',
          casa: o.p.h,
          bolsa: !!o.bag,
          valija: !!o.val,
          asp: asp(o.p),
          edad: o.p.age,
          fade: o.fade
        };
        lg.push(r);
        return r;
      };
      for (const o of v.walkers) {
        if (!D.headOf(o) || (o.fade !== undefined && o.fade < 0.3)) continue;
        if (o.car && o.path) {
          const p = rueda('a' + o.p.h, o, dt),
            r = {
              id: 'a' + o.p.h,
              tipo: 'auto',
              color: D.KOL(o.p.h),
              semilla: +o.p.h.slice(1),
              x: o.X,
              y: 0.02,
              z: o.Y,
              rumbo: p.r,
              v: p.v,
              giro: p.g,
              luces: noche > 0.25
            };
          lv.push(r);
          mete('auto_' + o.p.h, o, r, 1.6);
          autos.set(o.p.h, r);
          GL.set(o.id, { ...r, auto: 1 });
        } else {
          const r = pers(o, o.id);
          if (dentro && [o.at, o.to].some(id => id && id !== 'plaza' && dentro(id, r.x, r.z))) {
            lg.pop();
            continue;
          }
          mete('p' + o.id, o, r, 1.8);
          GL.set(o.id, r);
        }
      }
      for (const o of v.foras) if (D.headOf(o)) pers(o, 'f' + o.id);
      for (const h in W.a)
        if (D.PLACES[h] && W.a[h].dur && W.a[h].dur.auto && !autos.has(h)) {
          const g = D.parked(h);
          if (!g) continue;
          const r = {
            id: 'a' + h,
            tipo: 'auto',
            color: D.KOL(h),
            semilla: +h.slice(1),
            x: g.x,
            y: 0.02,
            z: g.y,
            rumbo: PI / 2 - g.r,
            v: 0,
            giro: 0,
            luces: false
          };
          lv.push(r);
          mete('auto_' + h, null, r, 1.6);
          autos.set(h, r);
        }
      v.trucks.forEach(o => {
        if (!o.path || o.hold || o.fade < 0.3) return;
        if (!o.k3) o.k3 = 't' + ++sn;
        const p = rueda(o.k3, o, dt),
          r = {
            id: o.k3,
            tipo: D.tipoDe(o),
            carga: o.carga,
            color: o.bus ? '#c9a23a' : o.c || '#7a8a8c',
            semilla: +o.k3.slice(1),
            x: o.X,
            y: 0.02,
            z: o.Y,
            rumbo: p.r,
            v: p.v,
            giro: p.g,
            luces: noche > 0.25
          };
        lv.push(r);
        mete(o.own, null, r, 3);
      });
      for (const o of v.rides)
        if (o.t === 'barco') {
          const [x, y] = D.RUTA(o.u),
            [x1, y1] = D.RUTA(Math.min(1, o.u + 0.004)),
            a = S.m3(x, y),
            b = S.m3(x1, y1),
            ang = D.RUTA(o.u)[2],
            q = S.m3(x + Math.cos(ang), y + Math.sin(ang));
          lv.push({
            id: 'barco',
            tipo: 'barco',
            x: a[0],
            y: AGUA,
            z: a[2],
            rumbo: Math.atan2(q[0] - a[0], q[2] - a[2]),
            v: Math.hypot(b[0] - a[0], b[2] - a[2]),
            giro: 0,
            luces: noche > 0.25
          });
          mete('puerto', null, { x: a[0], y: 0, z: a[2] }, 8);
        }
      const R = D.RIG.aero;
      v.aviones.forEach((o, i) => {
        if (o.f === 'cola') return;
        const a = S.enR('aero', o.x, o.y),
          q = S.enR('aero', o.x + Math.cos(o.a), o.y + Math.sin(o.a));
        lv.push({
          id: 'v' + o.s,
          tipo: 'avion',
          x: a[0],
          y: 0.05 + o.z * 5,
          z: a[2],
          rumbo: Math.atan2(q[0] - a[0], q[2] - a[2]),
          cabeceo: o.inc || 0,
          v: o.f === 'pie' ? 0 : 6,
          vuela: o.z > 0.05,
          luces: noche > 0.1 || o.f !== 'pie'
        });
      });
      for (const [x, y, lk, i] of v.cows) {
        const p = anda('c' + i, ...S.m3(x, y, 0), dt, i * 1.7, 2),
          r = { id: 'c' + i, tipo: 'vaca', semilla: i, x: p.x, y: 0, z: p.z, rumbo: p.r, v: p.v, pose: p.v > 0.15 ? 'camina' : 'pasta' };
        lv.push(r);
        mete('vaca' + lk + '_' + i, null, r, 1.6);
      }
      for (const o of v.fallen) {
        const q = S.m3(o.x, o.y);
        lv.push({
          id: 'c' + o.i,
          tipo: 'vaca',
          semilla: o.i,
          x: q[0],
          y: 0.34 * Math.min(1, (o.u || 0) * 1.4) - Math.max(0, (o.u || 0) - 8) * 1.4,
          z: q[2],
          rumbo: o.i,
          v: 0,
          pose: 'parada',
          alabeo: 1.5 * Math.min(1, (o.u || 0) * 1.4) ** 2
        });
      }
      faros = lv.filter(r => r.luces && r.tipo !== 'avion' && r.tipo !== 'barco').map(r => [r.x, r.z, r.rumbo]);
      G.pon(lg.map(r => ({ ...r, rumbo: PI / 2 - r.rumbo })));
      V.pon(lv.map(r => ({ ...r, rumbo: PI / 2 - r.rumbo })));
      if (V.noche) V.noche(noche);
      G.cuadro(v.still ? 0 : dt, cam, noche);
      V.cuadro(v.still ? 0 : dt, cam, noche);
      if (nc % 600 === 0) for (const [k, p] of prev) if (nc - p.n > 500) prev.delete(k);
    }
  };
}
let sn = 0;
