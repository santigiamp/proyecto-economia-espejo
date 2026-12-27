/* Economía Espejo en 3D · Lo que crece: árboles por especie y estación, cercos, pasto que acompaña a la cámara y cultivos. */
import * as T from 'three';
import { METROS, Malla, azar, acota, lin, lienzo, relieve, textura } from './util.js';

export function verde(D, S) {
  const gr = new T.Group(),
    viento = { value: 0 },
    ambiente = { value: new T.Color() };
  let r = azar(41);
  const entre = (a, b) => a + (b - a) * r(),
    claro = 0;
  const hojas = (n, k, l0, l1, an) =>
    textura(n, (g, w) => {
      g.clearRect(0, 0, w, w);
      for (let i = 0; i < k; i++) {
        const a = r() * 6.283,
          q = Math.sqrt(r()) * w * 0.41,
          x = w / 2 + Math.cos(a) * q,
          y = w / 2 + Math.sin(a) * q,
          l = entre(l0, l1),
          v = entre(140, 255) | 0;
        g.save();
        g.translate(x, y);
        g.rotate(r() * 6.283);
        g.fillStyle = `rgb(${v},${v},${(v * 0.9) | 0})`;
        g.beginPath();
        g.moveTo(-l, 0);
        g.quadraticCurveTo(0, -l * an, l, 0);
        g.quadraticCurveTo(0, l * an, -l, 0);
        g.fill();
        g.strokeStyle = 'rgba(50,60,25,.4)';
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(-l, 0);
        g.lineTo(l, 0);
        g.stroke();
        g.restore();
      }
    });
  const tHoja = hojas(512, 620, 8, 17, 0.62),
    tAguja = hojas(512, 520, 18, 40, 0.13);
  const tSauce = textura(512, (g, n) => {
    g.clearRect(0, 0, n, n);
    for (let i = 0; i < 17; i++) {
      const x = 18 + i * 29 + entre(-9, 9),
        l = entre(n * 0.6, n - 8);
      g.strokeStyle = '#9a9a66';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + 5, l);
      g.stroke();
      for (let y = 4; y < l; y += 8)
        for (const s of [-1, 1]) {
          const v = entre(150, 255) | 0;
          g.fillStyle = `rgb(${v},${v},${(v * 0.82) | 0})`;
          g.save();
          g.translate(x + (y / l) * 5, y);
          g.rotate(1.57 - s * 0.5);
          g.beginPath();
          g.ellipse(9, 0, 11, 2.7, 0, 0, 7);
          g.fill();
          g.restore();
        }
    }
  });
  const tPalma = textura(512, (g, n) => {
    g.clearRect(0, 0, n, n);
    g.strokeStyle = '#d8d6b0';
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(n / 2, n);
    g.lineTo(n / 2, 14);
    g.stroke();
    for (let i = 0; i < 38; i++) {
      const y = n - 8 - i * 12.6,
        l = Math.min(Math.sin(((i + 6) / 46) * Math.PI) * n * 0.47, y / 0.8),
        v = entre(160, 255) | 0;
      g.strokeStyle = `rgb(${v},${v},${(v * 0.84) | 0})`;
      g.lineWidth = 5.4;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(n / 2, y);
        g.lineTo(n / 2 + s * l * 0.55, y - l * 0.55);
        g.lineTo(n / 2 + s * l, y - l * 0.82);
        g.stroke();
      }
    }
  });
  const tYuyo = textura(256, (g, n) => {
    g.clearRect(0, 0, n, n);
    for (let i = 0; i < 46; i++) {
      const x = entre(20, n - 20),
        h = entre(90, 238),
        q = entre(-46, 46),
        v = entre(135, 255) | 0,
        w = entre(3, 5.5);
      g.fillStyle = `rgb(${v},${v},${(v * 0.78) | 0})`;
      g.beginPath();
      g.moveTo(x - w, n);
      g.quadraticCurveTo(x - 2 + q * 0.3, n - h * 0.6, x + q, n - h);
      g.quadraticCurveTo(x + w * 0.7 + q * 0.3, n - h * 0.6, x + w, n);
      g.fill();
    }
  });
  const tCorteza = textura(
    256,
    (g, n) => {
      g.fillStyle = '#9a8f80';
      g.fillRect(0, 0, n, n);
      for (let i = 0; i < 520; i++) {
        const x = r() * n,
          y = r() * n,
          l = entre(10, 60),
          v = entre(40, 210) | 0;
        g.strokeStyle = `rgba(${v},${(v * 0.93) | 0},${(v * 0.84) | 0},.35)`;
        g.lineWidth = entre(1, 5);
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + entre(-5, 5), y + l / 2, x + entre(-4, 4), y + l);
        g.stroke();
      }
    },
    { k: 1.1 }
  );
  const follaje = (map, f, o = {}) => {
    const m = new T.MeshLambertMaterial({ map, side: T.DoubleSide, vertexColors: true, alphaTest: 0.3, alphaToCoverage: true, ...o });
    m.defines = { HOJA: 1 };
    m.onBeforeCompile = s => {
      s.uniforms.uT = viento;
      s.uniforms.uAm = ambiente;
      s.vertexShader =
        'uniform float uT;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          `vec3 wB=vec3(0.);\n#ifdef USE_INSTANCING\nwB=instanceMatrix[3].xyz;\n#endif\nfloat ra=.55+.45*sin(uT*.37+wB.x*.02+wB.z*.013);transformed.x+=(sin(uT*1.3+wB.x*.3+position.y*1.4)+.4*sin(uT*3.1+position.x*4.+position.z*3.))*${f}*ra;transformed.z+=cos(uT*1.1+wB.z*.3+position.x*1.7)*${f}*ra;\n#include <project_vertex>`
        );
      s.fragmentShader =
        'uniform vec3 uAm;\n' +
        s.fragmentShader
          .replace(
            '#include <normal_fragment_begin>',
            'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;float faceDirection=1.;'
          )
          .replace(
            '#include <opaque_fragment>',
            'outgoingLight+=diffuseColor.rgb*uAm*(.62+.38*normal.y);\n#if NUM_DIR_LIGHTS>0\noutgoingLight+=diffuseColor.rgb*vec3(1.05,1.1,.6)*.06*directionalLights[0].color*(.35+max(0.,dot(-normal,directionalLights[0].direction)));\n#endif\n#include <opaque_fragment>'
          );
    };
    m.customProgramCacheKey = () => 'hojas' + f;
    return m;
  };
  const corteza = new T.MeshStandardMaterial({ map: tCorteza, normalMap: relieve(tCorteza, 3), vertexColors: true, roughness: 1 }),
    MH = {
      hoja: follaje(tHoja, '.045'),
      aguja: follaje(tAguja, '.02'),
      sauce: follaje(tSauce, '.11*clamp(6.-position.y,0.,4.)*.3'),
      palma: follaje(tPalma, '.05'),
      yuyo: null
    };

  // ───── un racimo de hojas: tarjetas que miran para todos lados, más oscuras adentro ─────
  const V = (x, y, z) => new T.Vector3(x, y, z),
    racimo = (g, c, rx, ry, rz, n, t, centro) => {
      for (let i = 0; i < n; i++) {
        const y = 1 - (2 * (i + 0.5)) / n,
          f = i * 2.39996 + r(),
          q = Math.sqrt(1 - y * y),
          k = 0.42 + 0.6 * Math.pow(r(), 0.5),
          a = V(Math.cos(f) * q, y, Math.sin(f) * q),
          p = V(c[0] + a.x * rx * k, c[1] + a.y * ry * k, c[2] + a.z * rz * k),
          u = V(r() - 0.5, r() - 0.5, r() - 0.5)
            .cross(a)
            .normalize(),
          v = V(0, 0, 0).crossVectors(a, u).addScaledVector(a, entre(-0.6, 0.6)).normalize(),
          s = t * entre(0.75, 1.2),
          N = V(p.x - centro[0], (p.y - centro[1]) * 1.15 + ry * 0.3, p.z - centro[2]).normalize(),
          som = acota(0.42 + (0.42 * (k - 0.42)) / 0.6 + 0.3 * (y * 0.5 + 0.5), 0.3, 1.12),
          b = g.p.length / 3;
        for (const [x, z] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1]
        ])
          g.v(
            p.x + (u.x * x + v.x * z) * s,
            p.y + (u.y * x + v.y * z) * s,
            p.z + (u.z * x + v.z * z) * s,
            N.x,
            N.y,
            N.z,
            (x + 1) / 2,
            (z + 1) / 2,
            [som, som, som]
          );
        g.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
      }
    };
  const rama = (t, a, b, r0, r1, c, n = 6, q = 3, comba = 0.12) => {
    let p = a;
    const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      ex = entre(-1, 1) * comba * L,
      ez = entre(-1, 1) * comba * L;
    for (let i = 1; i <= q; i++) {
      const u = i / q,
        w = 4 * u * (1 - u),
        e = [a[0] + (b[0] - a[0]) * u + ex * w, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u + ez * w];
      {
        const l = Math.hypot(e[0] - p[0], e[1] - p[1], e[2] - p[2]) || 1,
          z = ((r0 + ((r1 - r0) * (i - 1)) / q) * 0.8) / l;
        if (i > 1) p = [p[0] - (e[0] - p[0]) * z, p[1] - (e[1] - p[1]) * z, p[2] - (e[2] - p[2]) * z];
      }
      t.tubo(p, e, r0 + ((r1 - r0) * (i - 1)) / q, r0 + (r1 - r0) * u, n, c, 0);
      p = e;
    }
  };
  const FORMA = {
    // alto del tronco, alto total, radio de la copa, racimos, ancho de tarjeta, color de la corteza
    fresno: [2.3, 7.4, 2.5, 9, 0.5, '#77685a'],
    tipa: [2.9, 8.8, 4.3, 12, 0.56, '#5e4c3e'],
    jacaranda: [2.6, 7.8, 3.5, 10, 0.48, '#6c5d50'],
    lapacho: [2.4, 7.2, 2.7, 9, 0.5, '#71604f'],
    pino: [1.1, 9.6, 1.9, 0, 0.5, '#604a38'],
    sauce: [2.3, 7, 3.4, 0, 0.6, '#66594a'],
    palmera: [6.4, 8.5, 2.6, 0, 1, '#85776a']
  };
  function planta(k, det) {
    const cerca = det > 0,
      medio = det === 1; // una planta entera: [tronco, copa]
    const [ht, H, R, n, tj, co] = FORMA[k],
      c = lin(co),
      t = new Malla(),
      h = new Malla(),
      cen = [0, (ht + H) / 2 + 0.1, 0],
      lado = medio ? 5 : cerca ? 8 : 4,
      dens = medio ? 0.46 : cerca ? 1 : 0.17,
      tam = medio ? tj * 1.42 : cerca ? tj : tj * 2.05;
    if (k === 'palmera') {
      rama(t, [0, -0.2, 0], [entre(-0.3, 0.3), ht, entre(-0.3, 0.3)], 0.27, 0.17, c, lado, cerca ? 5 : 2, 0.03);
      const top = t.p.slice(-3),
        m = cerca ? 24 : 11;
      for (let i = 0; i < m; i++) {
        const a = i * 2.39996,
          e = 1.15 - (i / m) * 1.75,
          L = entre(2.3, 2.9),
          an = cerca ? 0.55 : 0.75,
          q = cerca ? 5 : 3;
        let p = [top[0], ht, top[2]];
        const co = Math.cos(a),
          si = Math.sin(a);
        let el = e;
        for (let j = 0; j < q; j++) {
          const l = L / q,
            w0 = an * (cerca ? 0.8 : 1),
            w1 = w0,
            nx = [p[0] + co * Math.cos(el) * l, p[1] + Math.sin(el) * l, p[2] + si * Math.cos(el) * l],
            b = h.p.length / 3,
            som = 0.7 + 0.4 * (1 - i / m),
            N = [co * 0.35, 0.9, si * 0.35];
          h.v(p[0] - si * w0, p[1] - 0.08, p[2] + co * w0, ...N, 0, j / q, [som, som, som]);
          h.v(p[0] + si * w0, p[1] - 0.08, p[2] - co * w0, ...N, 1, j / q, [som, som, som]);
          h.v(nx[0] + si * w1, nx[1] - 0.08, nx[2] - co * w1, ...N, 1, (j + 1) / q, [som, som, som]);
          h.v(nx[0] - si * w1, nx[1] - 0.08, nx[2] + co * w1, ...N, 0, (j + 1) / q, [som, som, som]);
          h.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
          p = nx;
          el -= 0.42;
        }
      }
    } else if (k === 'pino') {
      rama(t, [0, -0.2, 0], [0, H * 0.92, 0], 0.24, 0.04, c, lado, 3, 0.01);
      const m = cerca ? 13 : 6;
      for (let i = 0; i < m; i++) {
        const u = i / (m - 1),
          y = ht + (H - ht - 0.3) * u,
          q = R * (1 - u * 0.93) * entre(0.88, 1.08);
        racimo(h, [0, y, 0], q, 0.5 + q * 0.16, q, Math.ceil((cerca ? 30 : 10) * (1.12 - u)), tam * (0.55 + 0.6 * (1 - u)), [
          0,
          y - q * 0.5,
          0
        ]);
      }
    } else if (k === 'sauce') {
      const tx = entre(-0.3, 0.3);
      rama(t, [0, -0.25, 0], [tx, ht, 0], 0.36, 0.25, c, lado, 3, 0.05);
      const m = 7;
      for (let i = 0; i < m; i++) {
        const a = (i / m) * 6.283 + r() * 0.5,
          q = entre(1.2, 2);
        rama(t, [tx, ht - 0.15, 0], [Math.cos(a) * q, H - entre(0.9, 1.6), Math.sin(a) * q], 0.16, 0.05, c, 5, 3, 0.15);
      }
      const cop = 10,
        tir = cerca ? (medio ? 13 : 22) : 7,
        w0 = cerca ? (medio ? 0.42 : 0.3) : 0.62;
      for (let j = 0; j < cop; j++) {
        const a = j * 2.39996,
          q = R * 0.66 * Math.sqrt(j / cop),
          cx = Math.cos(a) * q,
          cz = Math.sin(a) * q,
          cy = H - 0.1 - (q / R) ** 2 * 1.9 + entre(-0.45, 0.35),
          rr = entre(1, 1.5);
        for (let i = 0; i < tir; i++) {
          const g = i * 2.39996 + r(),
            co = Math.cos(g),
            si = Math.sin(g),
            u0 = Math.sqrt((i + 0.5) / tir),
            L = entre(1.6, 3.9),
            so = (0.55 + 0.5 * u0) * entre(0.78, 1.12),
            w = w0 * entre(0.7, 1.2),
            P = [
              [0.12 * rr, 0.06, 0.95],
              [rr * u0 * 0.62, -0.02 - 0.12 * u0, 0.7],
              [rr * u0, -0.55, 0.42],
              [rr * u0 * 1.08, -0.55 - L, 0]
            ],
            k = h.p.length / 3;
          P.forEach(([d, y, v], n) => {
            const Y = Math.max(0.55, cy + y),
              nx = co * (0.25 + n * 0.2) + (cx / R) * 0.5,
              nz = si * (0.25 + n * 0.2) + (cz / R) * 0.5,
              ny = 0.95 - n * 0.22,
              l = Math.hypot(nx, ny, nz),
              c = so * (n === 3 ? 0.82 : 1),
              ww = n ? w : w * 0.5;
            for (const e of [-1, 1])
              h.v(cx + co * d - si * e * ww, Y, cz + si * d + co * e * ww, nx / l, ny / l, nz / l, (e + 1) / 2, v, [c, c, c * 0.92]);
          });
          for (let n = 0; n < 3; n++) {
            const z = k + n * 2;
            h.i.push(z, z + 1, z + 3, z, z + 3, z + 2);
          }
        }
      }
    } else {
      const tor = [entre(-0.25, 0.25), ht, entre(-0.25, 0.25)];
      rama(t, [0, -0.25, 0], tor, k === 'tipa' ? 0.4 : 0.27, k === 'tipa' ? 0.27 : 0.18, c, lado, 3, 0.05);
      if (cerca)
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * 6.283 + r();
          t.tubo([0, 0.25, 0], [Math.cos(a) * 0.5, -0.15, Math.sin(a) * 0.5], 0.14, 0.05, 5, c, 0);
        }
      const plano = k === 'tipa' ? 0.5 : k === 'jacaranda' ? 0.62 : 0.95;
      for (let i = 0; i < n; i++) {
        const a = i * 2.39996 + r() * 0.5,
          u = Math.sqrt(i / n),
          q = R * 0.72 * u,
          al = ht + 1.1 + (H - ht - 2.1) * (1 - u * u * plano) * entre(0.72, 1),
          s = R * entre(0.36, 0.5) * (1.12 - u * 0.25),
          p = [Math.cos(a) * q, al, Math.sin(a) * q];
        if (cerca || i < 5) rama(t, tor, [p[0] * 0.9, p[1] - 0.1, p[2] * 0.9], 0.15, 0.035, c, cerca ? 5 : 3, cerca ? 3 : 1, 0.14);
        racimo(h, p, s, s * 0.72, s, Math.round((k === 'jacaranda' ? 46 : 54) * dens), tam * entre(0.9, 1.1), cen);
      }
    }
    return [t.geo(), h.geo()];
  }

  // ───── plantar: dos versiones de cada especie, la de cerca y la de lejos ─────
  const mh = k => (k === 'pino' ? MH.aguja : k === 'sauce' ? MH.sauce : k === 'palmera' ? MH.palma : MH.hoja),
    L = [],
    C = new T.Color(),
    M = new T.Matrix4(),
    Q = new T.Quaternion(),
    E = new T.Euler(),
    P = new T.Vector3(),
    Z = new T.Vector3();
  const lista = D.TREES.map(([x, y, k, s], i) => {
    const [a, , b] = S.m3(x, y),
      e = (s || 1) * (0.86 + ((i * 7919) % 100) / 330),
      chico = Math.min(Math.abs(y - 9), 9) < 0.1 ? 0.82 : 1;
    return {
      x: a,
      z: b,
      y: S.fondoDe(x, y),
      k: k || 'fresno',
      e: e * chico,
      g: (i * 2.399) % 6.283,
      t: ((i * 37) % 17) / 17,
      v: i % 2,
      u: !D.monte([x, y]) && !D.enPlaza([x, y])
    };
  }).sort((a, b) => a.u - b.u);
  let solo = false; // u: los que plantó el pueblo; al empezar de cero están solo los de la plaza y los del monte
  for (const k in FORMA)
    for (const v of [0, 1]) {
      const l = lista.filter(o => o.k === k && o.v === v);
      if (!l.length) continue;
      const semi = k.charCodeAt(1) * 7 + v + 1,
        par = [2, 1, 0]
          .map(c => {
            r = azar(semi);
            return planta(k, c);
          })
          .map((par0, cual) =>
            par0.map((g, i) => {
              const I = new T.InstancedMesh(g, i ? mh(k) : corteza, l.length);
              I.castShadow = !i && cual < 2;
              I.receiveShadow = true;
              I.frustumCulled = false;
              I.count = 0;
              if (i) I.instanceColor = new T.InstancedBufferAttribute(new Float32Array(l.length * 3), 3);
              gr.add(I);
              return I;
            })
          );
      for (const o of l) {
        o.m = new T.Matrix4().compose(P.set(o.x, o.y, o.z), Q.setFromEuler(E.set(0, o.g, 0)), Z.setScalar(o.e));
      }
      const so = new T.InstancedMesh(par[2][1].geometry, mh(k), l.length);
      l.forEach((o, i) => so.setMatrixAt(i, o.m));
      so.castShadow = true;
      so.frustumCulled = false;
      const nat = l.filter(o => !o.u).length;
      so.onBeforeShadow = () => {
        so.count = solo ? nat : l.length;
      };
      so.onBeforeRender = () => {
        so.count = 0;
      };
      gr.add(so); // la sombra sale siempre de la versión liviana
      L.push({ k, l, par, col: [] });
    }
  const APAGA = {
    '#8a6fc4': '#a08cc0',
    '#4f8f48': '#6d8a4a',
    '#e07aa6': '#d79ab0',
    '#5b9a45': '#718c48',
    '#d9a02e': '#cfa045',
    '#4b9445': '#6b8a44',
    '#a9ad3a': '#9a9f58',
    '#3f8343': '#68834a',
    '#7fae4c': '#94a75a',
    '#2f6b4b': '#4f6c48',
    '#4a8f4a': '#7a8f50'
  };
  let mes = -1;
  const tinta = () => {
    const m = D.month();
    if (m === mes) return;
    mes = m;
    for (const g of L) {
      const c = lin(APAGA[D.leafCol(g.k, m)] || '#6d8a4a');
      g.col = g.l.map(o => {
        const f = 0.82 + o.t * 0.4,
          a = (o.t - 0.5) * 0.18;
        return [c[0] * f * (1 + a), c[1] * f, c[2] * f * (1 - a)];
      });
    }
    junto = null;
  };
  let junto = null;
  const reparte = (cam, R) => {
    tinta();
    const x = cam.x,
      z = cam.z;
    if (junto && Math.hypot(junto[0] - x, junto[1] - z) < 6 && Math.abs(junto[2] - cam.y) < 10 && junto[3] === R) return;
    junto = [x, z, cam.y, R];
    for (const g of L) {
      const n = [0, 0, 0];
      g.l.forEach((o, i) => {
        if (solo && o.u) return;
        const e = Math.hypot(o.x - x, o.z - z, cam.y - 4),
          d = e < R * 0.5 ? 0 : e < R * 1.7 ? 1 : 2,
          j = n[d]++,
          [t, h] = g.par[d];
        t.setMatrixAt(j, o.m);
        h.setMatrixAt(j, o.m);
        t.setColorAt(j, C.setRGB(0.8 + o.t * 0.4, 0.8 + o.t * 0.4, 0.8 + o.t * 0.4));
        h.instanceColor.setXYZ(j, ...g.col[i]);
      });
      for (const d of [0, 1, 2])
        for (const I of g.par[d]) {
          I.count = n[d];
          I.visible = n[d] > 0;
          I.instanceMatrix.needsUpdate = true;
          if (I.instanceColor) I.instanceColor.needsUpdate = true;
        }
    }
  };

  // ───── cercos podados y postes del campo ─────
  const cercos = [];
  {
    const g = new Malla();
    racimo(g, [0, 0.5, 0], 0.62, 0.58, 0.62, 34, 0.27, [0, 0.3, 0]);
    const l = S.seto,
      I = new T.InstancedMesh(g.geo(), MH.hoja, l.length);
    l.forEach(([x, z, w, h, d], i) => {
      I.setMatrixAt(i, M.compose(P.set(x, 0, z), Q.setFromEuler(E.set(0, i * 2.4, 0)), Z.set(w, h * 0.95, w)));
      I.setColorAt(i, C.set('#5f7d42').multiplyScalar(0.9 + (i % 5) * 0.06));
    });
    I.castShadow = I.receiveShadow = true;
    I.frustumCulled = false;
    I.userData.sinAo = 1;
    gr.add(I);
    const p = new Malla();
    p.tubo([0, -0.1, 0], [0, 1, 0], 0.07, 0.055, 6);
    const J = new T.InstancedMesh(p.geo(), corteza, S.poste.length);
    S.poste.forEach(([x, z, h], i) => {
      J.setMatrixAt(i, M.compose(P.set(x, 0, z), Q.setFromEuler(E.set((((i * 13) % 7) - 3) * 0.012, i, 0)), Z.set(1, h, 1)));
      J.setColorAt(i, C.set('#8b7862'));
    });
    J.castShadow = true;
    gr.add(J);
    cercos.push(I, J);
  }

  // ───── máscara: dónde puede haber pasto y cuánto ─────
  const ZX = -410,
    ZZ = -240,
    ZW = 720,
    ZD = 420,
    ES = 4,
    mc = Object.assign(document.createElement('canvas'), { width: ZW * ES, height: ZD * ES }),
    gm = mc.getContext('2d', { willReadFrequently: true }),
    tM = new T.CanvasTexture(mc);
  tM.minFilter = T.LinearFilter;
  tM.generateMipmaps = false;
  tM.flipY = false;
  function mascara(W) {
    const g = gm;
    g.setTransform(ES, 0, 0, ES, -ZX * ES, -ZZ * ES);
    g.fillStyle = '#ffffff';
    g.fillRect(ZX, ZZ, ZW, ZD);
    const pol = (q, c) => {
        g.fillStyle = c;
        g.beginPath();
        q.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[2]));
        g.closePath();
        g.fill();
      },
      tira = (q, w, c = '#000') => {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.lineJoin = 'round';
        g.beginPath();
        q.forEach((p, i) => {
          const a = S.m3(...p);
          g[i ? 'lineTo' : 'moveTo'](a[0], a[2]);
        });
        g.stroke();
      },
      paso = (a, b) => {
        const l = [],
          n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]));
        for (let i = 0; i <= n; i++) l.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
        return l;
      };
    if (solo) {
      const a = [],
        b = [],
        R = (x, y) => S.enR('igl', x, y),
        i = D.PLACES.igl;
      for (let x = -30; x < 54; x += 0.5) {
        a.push(S.m3(x, D.orilla(x) - 0.28));
        b.unshift(S.m3(x, D.lejos(x) + 0.3));
      }
      pol([...a, ...b], '#000');
      pol(
        [R(i.x - 0.3, i.y - 0.3), R(i.x + i.w + 0.3, i.y - 0.3), R(i.x + i.w + 0.3, i.y + i.d + 0.3), R(i.x - 0.3, i.y + i.d + 0.3)],
        '#000'
      );
      tira(D.CAMI, 2);
      for (const [a, b] of D.TRAZA) {
        const e = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t],
          l = [];
        for (let i = 0; i <= 14; i++) l.push(e(a, b, 0.14 + (0.72 * i) / 14));
        tira(l, 3.4);
      }
      {
        const l = [],
          n = 12,
          A = 5.5,
          B = 10.5,
          C0 = 4.5,
          C1 = 8.5;
        for (let i = 0; i <= n; i++) l.push(S.m3(A + ((B - A) * i) / n, C0));
        for (let i = 0; i <= n; i++) l.push(S.m3(B, C0 + ((C1 - C0) * i) / n));
        for (let i = 0; i <= n; i++) l.push(S.m3(B - ((B - A) * i) / n, C1));
        for (let i = 0; i <= n; i++) l.push(S.m3(A, C1 - ((C1 - C0) * i) / n));
        pol(l, '#000');
      }
      tM.needsUpdate = true;
      return;
    }
    const via = (x0, y0, x1, y1) => {
      const e = [],
        f = [],
        v = x1 - x0 < y1 - y0,
        n = Math.ceil((v ? y1 - y0 : x1 - x0) * 1.5);
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        if (v) {
          const y = y0 + (y1 - y0) * t;
          e.push(S.m3(x0, y));
          f.unshift(S.m3(x1, y));
        } else {
          const x = x0 + (x1 - x0) * t;
          e.push(S.m3(x, y0));
          f.unshift(S.m3(x, y1));
        }
      }
      pol([...e, ...f], '#000');
    };
    via(D.WEST + 52, 8.74, 110, 9.26);
    for (const q of S.vias()) via(...q);
    tira([[36.2, D.TIE], ...D.SENDA.slice(0, 2), [23.4, 20.42]], 3.6);
    tira(
      [
        [-7.5, 22.4],
        [-7.8, 23.1],
        [-11.2, 23.55]
      ],
      3
    );
    const q = [];
    for (let x = -7.2; x < 11.4; x += 0.5) q.push([x, D.orilla(x) - 1.02 - Math.max(0, x - 9.6) * 0.5]);
    tira(q, 3.2);
    for (const [k, c] of [[0, '#000']]) {
      const a = [],
        b = [];
      for (let x = -30; x < 54; x += 0.5) {
        a.push(S.m3(x, D.orilla(x) - 0.28));
        b.unshift(S.m3(x, D.lejos(x) + 0.3));
      }
      pol([...a, ...b], c);
    }
    for (const id in D.PLACES) {
      const b = D.PLACES[id];
      if (b.t === 'ext' || (D.away(id) && !D.campo(id))) continue;
      if (D.campo(id)) continue;
      const a = W.a[id],
        m = b.t === 'plaza' ? 0.45 : b.t === 'casa' ? 0.06 : 0.32,
        R = (x, y) => (b.t === 'plaza' ? S.m3(x, y) : S.enR(id, x, y));
      if (b.t === 'casa' && a && a.lot === 1 && !a.obr) continue;
      pol([R(b.x - m, b.y - m), R(b.x + b.w + m, b.y - m), R(b.x + b.w + m, b.y + b.d + m), R(b.x - m, b.y + b.d + m)], '#000');
      for (const l of [b.acc, b.coch]) if (l && l.length > 1) tira(l, l === b.coch ? 2.8 : 1.6);
    }
    for (const [x, y, w, d] of [
      [30, 18.4, 5.3, 0.8],
      [35.1, 15.5, 5.2, 6.2],
      [40, 15.5, 58.3, 2.8],
      [40.9, 18, 1.4, 2.9],
      [40, 19.5, 2.2, 1.4]
    ])
      pol(
        [
          [x, y],
          [x + w, y],
          [x + w, y + d],
          [x, y + d]
        ].map(p => S.enR('aero', ...p)),
        '#000'
      );
    for (const [x, y, w, d] of [
      [11.7, 7.6, 3, 0.8],
      [17.6, 12.95, 3.1, 0.5],
      [16.3, 21.9, 7.4, 1.2]
    ])
      pol([S.m3(x, y), S.m3(x + w, y), S.m3(x + w, y + d), S.m3(x, y + d)], '#000');
    D.LOTS.forEach((l, k) =>
      pol(
        [S.m3(l.x, l.y), S.m3(l.x + l.w, l.y), S.m3(l.x + l.w, l.y + l.d), S.m3(l.x, l.y + l.d)],
        D.lotUse(k) === 'vacas' ? '#aaaaaa' : '#000'
      )
    );
    pol(
      [S.m3(5.2 + D.QX, -4.2 + D.QY), S.m3(9.6 + D.QX, -4.2 + D.QY), S.m3(9.6 + D.QX, -2.2 + D.QY), S.m3(5.2 + D.QX, -2.2 + D.QY)],
      '#555'
    );
    tM.needsUpdate = true;
  }

  // ───── pasto: el mismo manojo de matas se corre con la cámara ─────
  const cruz = (n, a) => {
    const g = new Malla();
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI,
        c = Math.cos(t) * a,
        s = Math.sin(t) * a,
        b = g.p.length / 3,
        o = [0.62, 0.62, 0.62],
        l = [1.12, 1.12, 1.12];
      g.v(-c, 0, -s, 0, 1, 0, 0, 0, o);
      g.v(c, 0, s, 0, 1, 0, 1, 0, o);
      g.v(c, 1, s, 0, 1, 0, 1, 1, l);
      g.v(-c, 1, -s, 0, 1, 0, 0, 1, l);
      g.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    return g.geo();
  };
  const LADO = 64,
    NP = 46000,
    GL = 214,
    mP = new T.MeshLambertMaterial({ map: tYuyo, side: T.DoubleSide, vertexColors: true, alphaTest: 0.3, alphaToCoverage: true }),
    uP = { uT: viento, uC: { value: new T.Vector2() }, tM: { value: tM }, uS: { value: 0 }, uH: { value: 1 }, uAm: ambiente };
  mP.defines = { HOJA: 1 };
  mP.onBeforeCompile = s => {
    Object.assign(s.uniforms, uP);
    s.vertexShader =
      'uniform float uT,uS,uH;uniform vec2 uC;uniform sampler2D tM;varying float vQ;\nfloat h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}\n' +
      s.vertexShader
        .replace(
          '#include <project_vertex>',
          `
    vec2 o=instanceMatrix[3].xz;vec2 w=o+floor((uC-o)/${LADO}.+.5)*${LADO}.;float ma=texture2D(tM,(w-vec2(${ZX}.,${ZZ}.))/vec2(${ZW}.,${ZD}.)).r;float d=distance(w,uC),ca=1.-smoothstep(${LADO}.*.3,${LADO}.*.5,d);float al=(.72+.5*texture2D(tM,vec2(0.)).r*h1(floor(w*.5)))*ma*ca*uH;al*=step(.12,al);
    vec3 q=vec3(transformed.x,0.,transformed.z)*mat3(instanceMatrix)*1.;float hh=transformed.y;vec3 pw=vec3(w.x+transformed.x*instanceMatrix[0].x+transformed.z*instanceMatrix[2].x,hh*instanceMatrix[1].y*al,w.y+transformed.x*instanceMatrix[0].z+transformed.z*instanceMatrix[2].z);pw.x+=hh*hh*(.07*sin(uT*1.7+w.x*.35+w.y*.2)+.03*sin(uT*4.+w.y))*al;if(al<=0.)pw.y=-50.;vQ=h1(floor(w*.2))*.35+uS;
    vec4 mvPosition=viewMatrix*vec4(pw,1.);gl_Position=projectionMatrix*mvPosition;`
        )
        .replace(
          '#include <worldpos_vertex>',
          '#if defined(USE_ENVMAP)||defined(DISTANCE)||defined(USE_SHADOWMAP)||defined(USE_TRANSMISSION)||NUM_SPOT_LIGHT_COORDS>0\nvec4 worldPosition=vec4(pw,1.);\n#endif'
        )
        .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;');
    s.fragmentShader =
      'varying float vQ;uniform vec3 uAm;\n' +
      s.fragmentShader
        .replace(
          '#include <normal_fragment_begin>',
          'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;float faceDirection=1.;'
        )
        .replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*uAm;\n#include <opaque_fragment>')
        .replace(
          '#include <color_fragment>',
          '#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(1.),vec3(1.34,1.08,.8),clamp(vQ,0.,1.));'
        );
  };
  mP.customProgramCacheKey = () => 'pasto3';
  const IP = new T.InstancedMesh(cruz(2, 0.5), mP, NP),
    VE = ['#748f4b', '#7f9a52', '#688543', '#8f9e5c'].map(lin);
  for (let i = 0; i < NP; i++) {
    const e = entre(0.45, 0.8),
      a = r() * 6.28,
      c = VE[(r() * 4) | 0],
      f = entre(0.85, 1.15);
    const ce = (i * 7919) % (GL * GL);
    IP.setMatrixAt(
      i,
      M.compose(
        P.set((((ce % GL) + r()) / GL - 0.5) * LADO, 0, ((Math.floor(ce / GL) + r()) / GL - 0.5) * LADO),
        Q.setFromEuler(E.set(0, a, 0)),
        Z.set(e, entre(0.13, 0.31), e)
      )
    );
    IP.setColorAt(i, C.setRGB(c[0] * f, c[1] * f, c[2] * f));
  }
  IP.receiveShadow = true;
  IP.frustumCulled = false;
  IP.userData.sinAo = 1;
  gr.add(IP);

  // ───── cultivos: surcos que crecen y se cosechan según el mes ─────
  const mC = follaje(tYuyo, '.09*position.y'),
    IC = new T.InstancedMesh(cruz(2, 0.5), mC, 15000);
  IC.castShadow = false;
  IC.receiveShadow = true;
  IC.frustumCulled = false;
  IC.userData.sinAo = 1;
  gr.add(IC);
  const ALTO = [1, 1.05, 1.05, 0.95, 0.4, 0.16, 0.22, 0.32, 0.45, 0.6, 0.75, 0.9],
    TONO = [
      '#7c8b3c',
      '#98935a',
      '#b3a163',
      '#a99058',
      '#a08455',
      '#9a8258',
      '#6f8140',
      '#6c8a3f',
      '#72913f',
      '#86983f',
      '#a29a48',
      '#b3a163'
    ];
  function campos(W) {
    if (solo) {
      IC.count = 0;
      return;
    }
    const m = D.month(),
      dry = W.shock && W.shock.sequia;
    let n = 0;
    D.LOTS.forEach((l, k) => {
      const u = D.lotUse(k);
      if (u === 'vacas') return;
      const hu = u === 'huerta',
        a = hu ? 0.24 : 0.13,
        b = hu ? 0.085 : 0.078,
        c = lin(hu ? '#5f8238' : dry ? '#a5905c' : TONO[m]);
      for (let y = l.y + a * 0.7; y < l.y + l.d - 0.05; y += a)
        for (let x = l.x + 0.08; x < l.x + l.w - 0.05 && n < 15000; x += b) {
          const [p, , q] = S.m3(x + entre(-0.015, 0.015), y + entre(-0.01, 0.01)),
            h = (hu ? entre(0.25, 0.5) : ALTO[m] * entre(0.85, 1.12)) * (dry ? 0.65 : 1),
            f = entre(0.85, 1.15),
            w = hu ? 0.6 : 0.55;
          IC.setMatrixAt(n, M.compose(P.set(p, 0, q), Q.setFromEuler(E.set(0, r() * 3, 0)), Z.set(w, h, w)));
          IC.setColorAt(n++, C.setRGB(c[0] * f, c[1] * f, c[2] * f));
        }
    });
    IC.count = n;
    IC.instanceMatrix.needsUpdate = true;
    if (IC.instanceColor) IC.instanceColor.needsUpdate = true;
    uP.uS.value = dry ? 0.6 : 0;
  }

  return {
    ambiente: ambiente.value,
    nueva: k => {
      r = azar(k.charCodeAt(1) * 7 + 1);
      const g = new T.Group();
      planta(k, 2).forEach((q, i) => {
        if (i) {
          const n = q.attributes.color,
            c = lin('#4c6f48');
          for (let j = 0; j < n.count; j++) n.setXYZ(j, n.getX(j) * c[0], n.getY(j) * c[1], n.getZ(j) * c[2]);
        }
        const m = new T.Mesh(q, i ? mh(k) : corteza);
        m.castShadow = m.receiveShadow = true;
        g.add(m);
      });
      return g;
    },
    grupo: gr,
    lista,
    solo(v) {
      solo = v;
      junto = null;
      for (const o of cercos) o.visible = !v;
    },
    mascara,
    campos,
    pasto: IP,
    cultivo: IC,
    calidad: n => {
      IP.userData.n = [9000, 24000, NP][n];
    },
    cuadro(t, cam, R = 75) {
      viento.value = t;
      uP.uC.value.set(cam.x + (cam.dx || 0), cam.z + (cam.dz || 0));
      const h = solo ? 1 - acota((cam.y - 7) / 8, 0, 1) : 1;
      uP.uH.value = h;
      IP.visible = cam.y < 60 && h > 0.1;
      IP.count = Math.round((IP.userData.n || NP) * acota(1.5 - cam.y / 45, 0.2, 1));
      reparte(cam, R);
    },
    corteza,
    hoja: MH.hoja
  };
}
