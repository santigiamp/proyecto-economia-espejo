/* Economía Espejo en 3D · Lo que se mueve o aparece según el día: el agua de la fuente, la espuma de la represa, las flores y el árbol de la plaza. */
import * as T from 'three';
import { Malla, azar, acota, lin, mezcla } from './util.js';

export function adornos(esc, D, S, V) {
  const gr = new T.Group(),
    rio = new T.Group(),
    r = azar(23),
    uT = { value: 0 },
    uL = { value: 1 },
    uE = { value: 900 };
  gr.name = 'adornos';
  gr.add(rio);
  esc.add(gr); // rio: lo de la represa, que al empezar de cero no está

  // ───── gotas: cada una nace, vuela y cae sola; la placa saca la cuenta con la hora ─────
  function gotas(l, tam, color, fuerza) {
    // l: [x, y, z, vx, vy, vz, vida, desfase]
    const g = new T.BufferGeometry(),
      F = T.Float32BufferAttribute;
    g.setAttribute(
      'position',
      new F(
        l.flatMap(p => p.slice(0, 3)),
        3
      )
    );
    g.setAttribute(
      'vel',
      new F(
        l.flatMap(p => p.slice(3, 6)),
        3
      )
    );
    g.setAttribute(
      'vida',
      new F(
        l.flatMap(p => [p[6], p[7]]),
        2
      )
    );
    const m = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uT, uL, uE, tam: { value: tam }, col: { value: new T.Color(color) }, fz: { value: fuerza } },
      vertexShader:
        'attribute vec3 vel;attribute vec2 vida;uniform float uT,uE,tam;varying float a;void main(){float u=fract(uT/vida.x+vida.y),t=u*vida.x;vec3 p=position+vel*t;p.y-=4.9*t*t;a=smoothstep(0.,.08,u)*(1.-u*u);vec4 q=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=min(90.,tam*(.7+u*1.1)*uE/max(.5,-q.z));}',
      fragmentShader:
        'uniform float uL,fz;uniform vec3 col;varying float a;void main(){vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p);if(d>1.)discard;gl_FragColor=vec4(col*uL,a*fz*(1.-d));}'
    });
    const o = new T.Points(g, m);
    o.frustumCulled = false;
    o.renderOrder = 20;
    gr.add(o);
    return o;
  }
  const f = S.grupo.userData.fuente,
    chorro = [];
  if (f) {
    for (let i = 0; i < 520; i++) {
      const a = r() * 6.283,
        v = 0.22 + r() * 0.38,
        up = 3.1 + r() * 1;
      chorro.push([f[0], f[1], f[2], Math.cos(a) * v, up, Math.sin(a) * v, up / 4.9 + 0.06, r()]);
    } // el chorro del medio
    for (let i = 0; i < 900; i++) {
      const a = (i / 36) * 6.283 + (r() - 0.5) * 0.05,
        v = 0.35 + r() * 0.1,
        R = 0.5;
      chorro.push([f[0] + Math.cos(a) * R, f[1] - 0.02, f[2] + Math.sin(a) * R, Math.cos(a) * v, 0.1, Math.sin(a) * v, 0.41, r()]);
    } // del plato de arriba al del medio
    for (let i = 0; i < 1300; i++) {
      const a = (i / 48) * 6.283 + (r() - 0.5) * 0.05,
        v = 0.5 + r() * 0.12,
        R = 1.03;
      chorro.push([f[0] + Math.cos(a) * R, 1.6, f[2] + Math.sin(a) * R, Math.cos(a) * v, 0.1, Math.sin(a) * v, 0.48, r()]);
    } // y del medio a la pileta
    gotas(chorro, 0.055, '#e8f4f8', 0.62);
  }
  const sal = S.grupo.userData.salida || [],
    w = S.grupo.userData.pasoSalida || 3,
    esp = [];
  for (const p of sal)
    for (let i = 0; i < 260; i++) {
      const u = (r() - 0.5) * w;
      esp.push([
        p[0] + r() * 0.4,
        p[1] + 0.5 + r() * 0.5,
        p[2] + u,
        2.6 + r() * 2.8,
        1 + r() * 1.5,
        (r() - 0.5) * 0.8,
        0.5 + r() * 0.5,
        r()
      ]);
    }
  if (esp.length) rio.add(gotas(esp, 0.34, '#e9f0ee', 0.34));
  // la estela blanca sobre el río, que se deshace corriente abajo
  if (sal.length) {
    const p = [],
      u = [],
      ix = [];
    for (const q of sal) {
      const k = p.length / 3,
        L = 26;
      p.push(
        q[0] - 0.2,
        q[1] + 0.03,
        q[2] - w / 2,
        q[0] - 0.2,
        q[1] + 0.03,
        q[2] + w / 2,
        q[0] + L,
        q[1] + 0.03,
        q[2] + w * 0.9,
        q[0] + L,
        q[1] + 0.03,
        q[2] - w * 0.9
      );
      u.push(0, 0, 0, 1, 1, 1, 1, 0);
      ix.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
    g.setIndex(ix);
    const m = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: { uT, uL, tR: { value: S.texturas.manchas } },
      vertexShader: 'varying vec2 v;varying vec3 w;void main(){v=uv;w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader:
        'uniform sampler2D tR;uniform float uT,uL;varying vec2 v;varying vec3 w;void main(){float a=texture2D(tR,vec2(w.x*.035-uT*.09,w.z*.05)).g,b=texture2D(tR,vec2(w.x*.09-uT*.17,w.z*.12+.4)).r,e=smoothstep(0.,.22,v.y)*smoothstep(1.,.78,v.y),k=smoothstep(.36+v.x*.34,.62+v.x*.34,a*.6+b*.4+.22*(1.-v.x));gl_FragColor=vec4(vec3(.86,.91,.9)*uL,k*e*(1.-v.x)*.85);}'
    });
    const o = new T.Mesh(g, m);
    o.renderOrder = 19;
    rio.add(o);
  }

  // ───── lluvia, granizo y helada: una caja de gotas que acompaña a la cámara. Si es sobre un solo lote, la caja queda ahí ─────
  const cae = (() => {
    const N = 15000,
      p = new Float32Array(N * 6),
      q = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) {
      const a = r(),
        b = r(),
        c = r();
      for (const k of [0, 1]) {
        p.set([a, b, c], i * 6 + k * 3);
        q[i * 2 + k] = k;
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(p, 3));
    g.setAttribute('punta', new T.BufferAttribute(q, 1));
    const U = {
        uT,
        uL,
        uC: { value: new T.Vector3() },
        uK: { value: new T.Vector3(1, 1, 1) },
        uA: { value: 0 },
        vel: { value: new T.Vector3() },
        lar: { value: 0.7 }
      },
      m = new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: U,
        vertexShader:
          'attribute float punta;uniform float uT,lar;uniform vec3 uC,uK,vel;varying float a;void main(){vec3 v=vel*(.85+.3*fract(position.x*91.7)),b=(position-.5)*uK+v*uT,c=mod(b-uC+uK*.5,uK)-uK*.5+uC;c-=normalize(vel)*lar*punta;vec4 q=viewMatrix*vec4(c,1.);a=smoothstep(uK.x*.55,uK.x*.38,length(c-uC))*(1.-punta*.7)*step(0.,c.y);gl_Position=projectionMatrix*q;}',
        fragmentShader: 'uniform float uL,uA;varying float a;void main(){gl_FragColor=vec4(vec3(.78,.86,.92)*(uL*.9+.05),a*uA);}'
      });
    const o = new T.LineSegments(g, m);
    o.frustumCulled = false;
    o.renderOrder = 30;
    o.visible = false;
    esc.add(o);
    return { o, U };
  })();
  const cielos = (nb, cam) => {
    const { o, U } = cae,
      k = nb && nb.k;
    o.visible = !!nb && k !== 'sequia';
    if (!o.visible) return;
    const l = nb.lot !== null && nb.lot !== undefined ? D.LOTS[nb.lot] : null,
      h = Math.max(cam.position.y, 6),
      K = l ? 38 : Math.min(150, 20 + h * 1.6);
    if (l) {
      const q = S.m3(l.x + l.w / 2, l.y + l.d / 2);
      U.uC.value.set(q[0], 14, q[2]);
    } else U.uC.value.copy(cam.position);
    U.uK.value.set(K, K, K);
    const s = l ? 3 : K / 26;
    U.uA.value = Math.min(1, nb.u * 6, (1 - nb.u) * 4) * (k === 'lluvia' || k === 'tormenta' || k === 'inundacion' ? 0.55 : 0.95);
    U.lar.value = (k === 'granizo' ? 0.12 : k === 'helada' ? 0.08 : 0.5) * s;
    U.vel.value.set(
      k === 'tormenta' ? -5 : k === 'helada' ? 0.5 : -1.2,
      k === 'helada' ? -1.1 : k === 'granizo' ? -19 : -16,
      k === 'helada' ? 0.3 : 1
    );
  };

  // ───── canteros de flores alrededor de la fuente ─────
  if (f) {
    const g = new Malla(),
      fl = new Malla(),
      COL = ['#b8463e', '#d8a93a', '#b9628a', '#7d64a6', '#e6e0d2'];
    for (let q = 0; q < 8; q++)
      for (let i = 0; i < 26; i++) {
        const a = (q * Math.PI) / 4 + Math.PI / 8 + (r() - 0.5) * 0.3,
          R = 5.75 + r() * 0.95,
          x = f[0] + Math.sin(a) * R,
          z = f[2] + Math.cos(a) * R,
          h = 0.2 + r() * 0.16,
          y = 0.17,
          c = lin(COL[(q + (r() < 0.16 ? 1 : 0)) % 5]),
          vv = 0.8 + r() * 0.4;
        for (let j = 0; j < 4; j++) {
          const b = r() * 6.283,
            L = 0.1 + r() * 0.07,
            dx = Math.cos(b),
            dz = Math.sin(b),
            v = lin(j % 2 ? '#4f6a34' : '#5f7a3e');
          g.cara(
            [x - dz * 0.025, y, z + dx * 0.025],
            [x + dz * 0.025, y, z - dx * 0.025],
            [x + dx * L + dz * 0.03, y + h * 0.62, z + dz * L - dx * 0.03],
            [x + dx * L - dz * 0.03, y + h * 0.62, z + dz * L + dx * 0.03],
            v
          );
        }
        const n = 6,
          R0 = 0.055 + r() * 0.03;
        for (let j = 0; j < n; j++) {
          const b = (j / n) * 6.283 + i,
            e = b + (6.283 / n) * 0.8,
            p = [x, y + h, z],
            q0 = [x + Math.cos(b) * R0, y + h + 0.025, z + Math.sin(b) * R0],
            q1 = [x + Math.cos((b + e) / 2) * R0 * 1.35, y + h + 0.012, z + Math.sin((b + e) / 2) * R0 * 1.35],
            q2 = [x + Math.cos(e) * R0, y + h + 0.025, z + Math.sin(e) * R0];
          fl.cara(
            p,
            q2,
            q1,
            q0,
            c.map(k => k * vv)
          );
        }
      }
    const mm = o => new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.85, ...o });
    for (const x of [g, fl]) {
      const o = new T.Mesh(x.geo(), mm());
      o.receiveShadow = true;
      gr.add(o);
    }
  }

  // ───── el árbol de la plaza, del 8 de diciembre al 6 de enero ─────
  let arb = null,
    foco = null,
    puntas = null;
  const arma = () => {
    arb = new T.Group();
    const [x, , z] = S.m3(...D.ARBOL),
      e = 0.72,
      H = 9.6 * e;
    const p = V.nueva('pino');
    p.scale.setScalar(e);
    arb.add(p);
    arb.position.set(x, 0.17, z);
    const m = new Malla(),
      k = lin('#8e2f27');
    m.tubo([0, 0, 0], [0, 0.42, 0], 0.5, 0.6, 18, k);
    m.tubo([0, 0.36, 0], [0, 0.46, 0], 0.64, 0.64, 18, lin('#c9a04a'));
    const pie = new T.Mesh(m.geo(), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
    pie.castShadow = pie.receiveShadow = true;
    arb.add(pie);
    const n = 150,
      B = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshStandardMaterial({ roughness: 0.18, metalness: 0.55 }), 60),
      Lz = new T.InstancedMesh(new T.SphereGeometry(1, 6, 5), new T.MeshBasicMaterial({ toneMapped: false }), n),
      M = new T.Matrix4(),
      c = new T.Color(),
      en = (u, a, s) => {
        const R = 1.9 * e * (1 - u * 0.93) * 1.0 + 0.06;
        return M.makeScale(s, s, s).setPosition(Math.cos(a) * R, 0.95 * e + 0.35 + (H - 1.4 * e) * u, Math.sin(a) * R);
      };
    for (let i = 0; i < 60; i++) {
      const u = 1 - Math.sqrt(1 - ((i + 0.5) / 60) * 0.97);
      B.setMatrixAt(i, en(u, i * 2.39996, 0.085 + 0.03 * (1 - u)));
      B.setColorAt(i, c.set(['#b8322a', '#d0a040', '#c9ccd0', '#2f5f96'][i % 4]));
    }
    B.castShadow = true;
    for (let i = 0; i < n; i++) {
      const u = 1 - Math.sqrt(1 - ((i + 0.5) / n) * 0.98);
      Lz.setMatrixAt(i, en(u, (i * 6.283) / 21.3, 0.03));
      Lz.setColorAt(i, c.set(0xffffff));
    }
    arb.add(B, Lz);
    puntas = Lz;
    const es = new T.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 + Math.PI / 2,
        q = i % 2 ? 0.15 : 0.36;
      es[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q);
    }
    const E = new T.Mesh(
      new T.ExtrudeGeometry(es, { depth: 0.07, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.03, bevelSegments: 1 }),
      new T.MeshStandardMaterial({ color: '#e6b84c', metalness: 0.7, roughness: 0.25, emissive: '#ffb640', emissiveIntensity: 0 })
    );
    E.position.set(0, H + 0.12, 0);
    arb.add(E);
    foco = E.material;
    gr.add(arb);
  };
  const TL = ['#ffcf7a', '#ff6a4e', '#7fc4ff', '#fff0c8'].map(q => new T.Color(q)),
    kc = new T.Color();
  let tl = 0;
  return {
    grupo: gr,
    solo(v) {
      rio.visible = !v;
    },
    cuadro(t, dt, D2, C, alto, cam, nb) {
      cielos(nb, cam);
      uT.value = t;
      uL.value = mezcla(0.09, 0.95, C.dia);
      uE.value = (alto / 2 / Math.tan((cam.fov * Math.PI) / 360)) * 1;
      if ((tl -= dt) <= 0) {
        tl = 0.16;
        const hay = D2.hayArbol();
        if (hay && !arb) arma();
        if (arb) {
          arb.visible = hay;
          if (hay) {
            const n = C.noche,
              f0 = mezcla(0.9, 5.5, n);
            for (let i = 0; i < 150; i++)
              puntas.setColorAt(
                i,
                kc.copy(TL[i % 4]).multiplyScalar(f0 * (0.45 + 0.55 * acota(Math.sin(t * 1.4 + (i % 4) * 1.57) * 1.4 + 0.6, 0, 1)))
              );
            puntas.instanceColor.needsUpdate = true;
            foco.emissiveIntensity = n * 2.2;
          }
        }
      }
    }
  };
}
