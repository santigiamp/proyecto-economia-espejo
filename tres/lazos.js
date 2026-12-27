/* Economía Espejo en 3D · Lo que se señala: el lugar o la persona elegida, y lo que cada uno paga o cobra. */
import * as T from 'three';
import { METROS, acota } from './util.js';
export function lazos(esc, D, S, sobre) {
  const c = sobre.getContext('2d'),
    FONT = '"Nunito Sans", system-ui, sans-serif';
  const topo = (id, K) => {
    const p = K.donde(D.real(id));
    return p && [p.x, p.alto + 1.2, p.z];
  };
  // el aro de lo señalado va apoyado en el suelo: lo que está delante lo tapa, como a cualquier cosa del pueblo
  const NA = 4 * 14,
    FRANJAS = [
      [0, 0],
      [0.12, 0.95],
      [0.5, 0.95],
      [0.62, 0.4],
      [1, 0]
    ],
    aro = col => {
      const nf = FRANJAS.length,
        n = (NA + 1) * nf,
        g = new T.BufferGeometry(),
        pos = new Float32Array(n * 3),
        co = new Float32Array(n * 4),
        ix = [],
        a = new T.Color(col),
        b = new T.Color('#0a191e');
      for (let k = 0; k <= NA; k++)
        for (let f = 0; f < nf; f++) {
          const o = (k * nf + f) * 4,
            q = f < 3 ? a : b;
          co[o] = q.r;
          co[o + 1] = q.g;
          co[o + 2] = q.b;
          co[o + 3] = FRANJAS[f][1];
          if (k < NA && f < nf - 1) {
            const u = k * nf + f,
              v = u + nf;
            ix.push(u, u + 1, v, v, u + 1, v + 1);
          }
        }
      g.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage));
      g.setAttribute('color', new T.BufferAttribute(co, 4));
      g.setIndex(ix);
      const m = new T.Mesh(
        g,
        new T.MeshBasicMaterial({
          vertexColors: true,
          transparent: true,
          depthWrite: false,
          side: T.DoubleSide,
          toneMapped: false,
          fog: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2
        })
      );
      m.frustumCulled = false;
      m.visible = false;
      m.renderOrder = 3;
      esc.add(m);
      return { m, k: '' };
    },
    AROS = [aro('#ffffff'), aro('#ff5a3a')],
    v3 = new T.Vector3();
  const marca = (r, id, K, cam) => {
    r.m.visible = false;
    if (!id || /^p\d|^auto|^calle/.test(id)) return;
    const l = /^(lote|vaca)/.test(id) ? D.LOTS[+/\d+/.exec(id)[0]] : null,
      rid = D.real(id),
      b = l || D.PLACES[rid];
    if (!b) return;
    const e = l || id === 'plaza' ? null : K.E[rid],
      F = l || id === 'plaza' ? S.m3 : (x, y) => S.enR(rid, x, y),
      cx = b.x + b.w / 2,
      cy = b.y + b.d / 2,
      c = F(cx, cy),
      hw = (b.w * METROS) / 2,
      hd = (b.d * METROS) / 2,
      j = e && e.caja,
      [x0, x1, z0, z1] = j || [-hw, hw, -hd, hd],
      sep = l ? 0 : 0.3;
    const an = acota(Math.hypot(c[0] - cam.position.x, cam.position.y, c[2] - cam.position.z) * 0.011, 0.4, 3.2),
      k = [id, an.toFixed(2), x0, x1, z0, z1].join();
    r.m.visible = true;
    if (k === r.k) return;
    r.k = k;
    const R = l ? 0.4 : 0.9,
      nf = FRANJAS.length,
      p = r.m.geometry.attributes.position,
      esq = [
        [x1 + sep - R, z1 + sep - R, 0],
        [x0 - sep + R, z1 + sep - R, 1],
        [x0 - sep + R, z0 - sep + R, 2],
        [x1 + sep - R, z0 - sep + R, 3]
      ];
    for (let i = 0; i <= NA; i++) {
      const q = i % NA,
        [ex, ez, s] = esq[Math.floor(q / 14)],
        a = ((s + (q % 14) / 13) * Math.PI) / 2,
        ca = Math.cos(a),
        sa = Math.sin(a);
      for (let f = 0; f < nf; f++) {
        const d = R + FRANJAS[f][0] * an,
          x = ex + ca * d,
          z = ez + sa * d;
        if (e) {
          v3.set(x, 0.2, z).applyMatrix4(e.M);
          p.setXYZ(i * nf + f, v3.x, 0.2, v3.z);
        } else {
          const w = F(cx + x / METROS, cy + z / METROS);
          p.setXYZ(i * nf + f, w[0], 0.2, w[2]);
        }
      }
    }
    p.needsUpdate = true;
  };
  const texto = (s, x, y, f, col, bor) => {
    c.font = f;
    c.lineWidth = 4.5;
    c.strokeStyle = bor;
    c.strokeText(s, x, y);
    c.fillStyle = col;
    c.fillText(s, x, y);
  };
  return {
    escala: 1,
    ins: 0,
    cuadro(dt, v, cam, G, K, enP, t, C) {
      const e = this.escala;
      c.setTransform(e, 0, 0, e, 0, 0);
      c.clearRect(0, 0, sobre.width, sobre.height);
      c.lineJoin = c.lineCap = 'round';
      marca(AROS[0], v.hover === v.sel ? null : v.hover, K, cam);
      marca(AROS[1], v.sel, K, cam);
      c.textAlign = 'center';
      c.textBaseline = 'alphabetic';
      const pila = new Map();
      for (const f of v.floats) {
        if (f.u < 0) continue;
        let q;
        if (typeof f.at === 'object') {
          const p = G.donde(f.at.id);
          q = p && enP(p.x, p.y + 1.95, p.z);
        } else {
          const p = topo(f.at === 'stock' ? 'super' : f.at, K);
          q = p && enP(...p);
        }
        if (!q || q[0] < -40 || q[1] < -40) continue;
        const pk = typeof f.at === 'object' ? 'p' + f.at.id : f.at,
          pn = pila.get(pk) || [0, 1e9],
          py = Math.min(q[1] - 6 - f.u * 34, pn[1] - 18);
        if (pn[0] > 3) continue;
        pila.set(pk, [pn[0] + 1, py]);
        c.globalAlpha = f.u > 0.75 ? (1 - f.u) * 4 : 1;
        texto(f.t, q[0], py, `800 ${f.at === 'stock' ? 13 : 15}px ${FONT}`, f.neg ? '#ffb1a3' : '#a9efc4', 'rgba(10,25,30,.8)');
      }
      c.globalAlpha = 1;
      if (/^p\d+$/.test(v.sel || '')) {
        const id = +v.sel.slice(1),
          o = v.walkers.find(o => o.id === id);
        if (o && !o.p.away) {
          const af = G.donde(id),
            p = af || K.donde(G.lugar(id));
          const q = p && enP(p.x, af ? p.y + (p.auto ? 1.9 : 2.05) : p.alto + 1, p.z);
          if (q) {
            const x = q[0],
              y = q[1] - 5 - (v.still ? 0 : Math.abs(Math.sin(t * 2.6)) * 6);
            c.beginPath();
            c.moveTo(x, y);
            c.lineTo(x - 10, y - 13);
            c.lineTo(x - 4, y - 13);
            c.lineTo(x - 4, y - 26);
            c.lineTo(x + 4, y - 26);
            c.lineTo(x + 4, y - 13);
            c.lineTo(x + 10, y - 13);
            c.closePath();
            c.lineWidth = 4;
            c.strokeStyle = '#ffffff';
            c.stroke();
            c.fillStyle = '#ff4d2e';
            c.fill();
            const s = window.Pueblo.dice ? window.Pueblo.dice(o.p) : ['', ''];
            c.textAlign = 'left';
            texto(s[0], x + 18, y - 17, `800 15px ${FONT}`, '#ffffff', 'rgba(12,28,32,.85)');
            texto(s[1], x + 18, y - 1, `600 13px ${FONT}`, '#ffffff', 'rgba(12,28,32,.85)');
          }
        }
      }
    }
  };
}
