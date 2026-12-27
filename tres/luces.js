/* Economía Espejo en 3D · Los faroles y la luz de la calle de noche. La luz se pinta en un plano visto de arriba y se suma al final sobre lo que haya abajo, así cuesta lo mismo con diez faroles que con cien. */
import * as T from 'three';
import { Malla, lin } from './util.js';
export const PLANO = { x: -360, z: -320, w: 680, d: 500 }; // el rectángulo de suelo que alumbran los faroles, en metros: todo hasta donde puede crecer el pueblo. efectos.js usa estos mismos números
export function luces(esc, D0, S, F) {
  const g = new Malla(),
    b = new Malla(),
    c = lin('#3a4245'); // un farol: base, caño, brazo y tulipa
  g.tubo([0, 0, 0], [0, 0.5, 0], 0.13, 0.1, 10, c);
  g.tubo([0, 0.5, 0], [0, 5, 0], 0.062, 0.045, 10, c, 0);
  g.tubo([0, 4.7, 0], [0.55, 5.28, 0], 0.035, 0.03, 6, c, 0);
  g.tubo([0.55, 5.28, 0], [1.15, 5.36, 0], 0.03, 0.03, 6, c, 0);
  g.caja(1.3, 5.3, 0, 0.72, 0.1, 0.27, c);
  b.caja(1.32, 5.255, 0, 0.56, 0.05, 0.2, [1, 1, 1], 0, 0);
  const L = D0.LAMPS,
    n = L.length,
    M = new T.Matrix4(),
    mF = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.55, roughness: 0.5 }),
    mB = new T.MeshStandardMaterial({ color: 0xf5ecd8, emissive: 0xffc67d, emissiveIntensity: 0 }),
    A = new T.InstancedMesh(g.geo(), mF, n),
    B = new T.InstancedMesh(b.geo(), mB, n),
    pos = L.map(([x, y], i) => {
      const p = S.m3(x, y, 0.1),
        cx = D0.XS.reduce((a, q) => (Math.abs(q - x) < Math.abs(a - x) ? q : a)),
        cy = D0.YS.reduce((a, q) => (Math.abs(q - y) < Math.abs(a - y) ? q : a)),
        ribera = y > 22.5,
        dx = Math.abs(cx - x) < 0.8 ? cx - x : 0,
        dy = ribera ? 1 : Math.abs(cy - y) < 0.8 ? cy - y : dx ? 0 : 1,
        a = Math.atan2(-dy, dx);
      M.makeRotationY(a).setPosition(p[0], p[1], p[2]);
      A.setMatrixAt(i, M);
      B.setMatrixAt(i, M);
      return [p[0] + Math.cos(a) * 1.3, p[2] - Math.sin(a) * 1.3, x, y, M.clone(), L[i][2], L[i][3]];
    }),
    nada = new T.Matrix4().makeScale(0, 0, 0);
  const Z = D0.PZR,
    junto = p => p[2] > Z[0] - 1.3 && p[2] < Z[2] + 1.3 && p[3] > Z[1] - 1.3 && p[3] < Z[3] + 1.3;
  let era = null,
    hay = [],
    calles = ''; // hay: los que están puestos, porque su esquina ya existe. junto: los faroles que rodean la plaza, los únicos al empezar de cero
  A.castShadow = true;
  A.frustumCulled = B.frustumCulled = false;
  esc.add(A, B);
  const cv = document.createElement('canvas');
  cv.width = PLANO.w * 3;
  cv.height = PLANO.d * 3;
  const x = cv.getContext('2d', { willReadFrequently: true }),
    t = new T.CanvasTexture(cv);
  t.flipY = false;
  t.generateMipmaps = false;
  t.minFilter = T.LinearFilter;
  F.tL.value = t;
  let firma = '';
  return {
    pos,
    cuadro(D, noche, puertas) {
      const k = D.red().k;
      if (era !== D.solo || k !== calles) {
        era = D.solo;
        calles = k;
        firma = '';
        pos.forEach((p, i) => {
          hay[i] = era ? junto(p) : p[5] === undefined || D.esquina(p[5], p[6]);
          const m = hay[i] ? p[4] : nada;
          A.setMatrixAt(i, m);
          B.setMatrixAt(i, m);
        });
        A.instanceMatrix.needsUpdate = B.instanceMatrix.needsUpdate = true;
      }
      mB.emissiveIntensity = 7 * noche;
      if (noche < 0.02) return;
      const on = pos.map((p, i) => (hay[i] && (D.solo || D.conLuz(p[2], p[3])) ? 1 : 0)),
        f = on.join('') + puertas.map(p => p[2]).join();
      if (f === firma) return;
      firma = f;
      on.forEach((v, i) => B.setColorAt(i, new T.Color(v ? '#ffffff' : '#0a0a0a')));
      if (B.instanceColor) B.instanceColor.needsUpdate = true;
      x.setTransform(3, 0, 0, 3, -PLANO.x * 3, -PLANO.z * 3);
      x.globalCompositeOperation = 'source-over';
      x.fillStyle = '#000';
      x.fillRect(PLANO.x, PLANO.z, PLANO.w, PLANO.d);
      x.globalCompositeOperation = 'lighter';
      const mancha = (a, b, r, k, c) => {
        const q = x.createRadialGradient(a, b, 0, a, b, r);
        q.addColorStop(0, `rgba(${c},${k})`);
        q.addColorStop(0.35, `rgba(${c},${k * 0.5})`);
        q.addColorStop(0.7, `rgba(${c},${k * 0.12})`);
        q.addColorStop(1, `rgba(${c},0)`);
        x.fillStyle = q;
        x.fillRect(a - r, b - r, r * 2, r * 2);
      };
      pos.forEach((p, i) => on[i] && mancha(p[0], p[1], 15, 0.62, '255,204,142'));
      for (const [a, b, v, r] of puertas) if (v) mancha(a, b, r, 0.3, '255,206,140');
      t.needsUpdate = true;
    }
  };
}
