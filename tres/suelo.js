/* Economía Espejo en 3D · El suelo: terreno con el cauce del río, calles, veredas, plaza, campos, puerto y represa.
   Sale de los datos de `pueblo.js` (`Pueblo.datos3()`): si allá se mueve una calle, acá también. */
import * as T from 'three';
import { METROS, Malla, manchas, azar, acota, lin, lienzo, relieve, suave, textura } from './util.js';

export const AGUA = -1.15,
  FONDO = -3.2;
const ZONA = [-22, -11.5, 66, 38],
  PX = 31; // la parte que se pinta con detalle: x, y, ancho y fondo, en casillas, y cuántos puntos por casilla
const LEJOS = [-64, -46, 172, 122]; // las quintas de alrededor

export function texturas() {
  const r = azar(91),
    grano = (g, n, k, a, b, al = 0.16, s0 = 1, s1 = 4) => {
      for (let i = 0; i < k; i++) {
        const v = (a + (b - a) * r()) | 0;
        g.fillStyle = `rgba(${v},${v},${v},${al})`;
        const s = s0 + r() * (s1 - s0);
        g.fillRect(r() * n, r() * n, s, s);
      }
    };
  const vuelta = (g, n, x, y, f) => {
    for (const i of [0, n])
      for (const j of [0, n]) {
        g.save();
        g.translate(x - i, y - j);
        f();
        g.restore();
      }
  };
  const pasto = textura(
    1024,
    (g, n) => {
      g.fillStyle = '#5c7a35';
      g.fillRect(0, 0, n, n);
      for (let i = 0; i < 150; i++) {
        const x = r() * n,
          y = r() * n,
          q = 40 + r() * 90,
          c = ['#4d6c2c', '#6b883f', '#567530', '#74893f', '#476428'][(r() * 5) | 0];
        vuelta(g, n, x, y, () => {
          const d = g.createRadialGradient(0, 0, 0, 0, 0, q);
          d.addColorStop(0, c + '70');
          d.addColorStop(1, c + '00');
          g.fillStyle = d;
          g.fillRect(-q, -q, q * 2, q * 2);
        });
      }
      for (let k = 0; k < 14; k++) {
        const c = [
          '#3b5620',
          '#456326',
          '#33501c',
          '#54742f',
          '#4b6a2a',
          '#5f8036',
          '#6c8c3e',
          '#587a31',
          '#7b9748',
          '#64843a',
          '#8a9f52',
          '#70903f',
          '#97a860',
          '#7f9a4b'
        ][k];
        g.strokeStyle = c;
        g.globalAlpha = 0.62 - k * 0.012;
        g.lineWidth = 1.1 + r() * 0.7;
        g.beginPath();
        for (let i = 0; i < 6200; i++) {
          const x = r() * n,
            y = r() * n,
            l = 4 + r() * 8,
            a = r() * 6.283;
          g.moveTo(x, y);
          g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
        }
        g.stroke();
      } // hojitas cortas: abajo las oscuras, arriba las que toca el sol
      g.globalAlpha = 0.5;
      for (let i = 0; i < 900; i++) {
        g.fillStyle = r() < 0.6 ? '#a99f63' : '#8b7a4c';
        g.fillRect(r() * n, r() * n, 1 + r() * 2, 1 + r() * 3);
      }
      g.globalAlpha = 1;
    },
    { k: 4 }
  );
  const cesped = textura(
      512,
      (g, n) => {
        g.drawImage(pasto.image, 0, 0, n, n);
        g.fillStyle = 'rgba(92,126,54,.42)';
        g.fillRect(0, 0, n, n);
      },
      { k: 2.6 }
    ),
    tierra = textura(
      512,
      (g, n) => {
        g.fillStyle = '#a58d6d';
        g.fillRect(0, 0, n, n);
        grano(g, n, 9000, 70, 235, 0.14);
        for (let i = 0; i < 420; i++) {
          const s = 1 + r() * 4,
            v = (120 + r() * 90) | 0;
          g.fillStyle = `rgb(${v},${(v * 0.92) | 0},${(v * 0.8) | 0})`;
          g.beginPath();
          g.ellipse(r() * n, r() * n, s, s * 0.7, r() * 3, 0, 7);
          g.fill();
        }
      },
      { k: 3 }
    );
  const asfalto = textura(
    1024,
    (g, n) => {
      g.fillStyle = '#5a5b5c';
      g.fillRect(0, 0, n, n);
      grano(g, n, 60000, 40, 170, 0.22, 1, 3);
      for (let i = 0; i < 16; i++) {
        const x = r() * n,
          y = r() * n,
          q = 60 + r() * 130;
        vuelta(g, n, x, y, () => {
          const d = g.createRadialGradient(0, 0, 0, 0, 0, q),
            v = r() < 0.5 ? '40,40,42' : '120,120,118';
          d.addColorStop(0, `rgba(${v},.16)`);
          d.addColorStop(1, `rgba(${v},0)`);
          g.fillStyle = d;
          g.fillRect(-q, -q, q * 2, q * 2);
        });
      }
      g.lineCap = 'round';
      for (let i = 0; i < 13; i++) {
        let x = r() * n,
          y = r() * n,
          a = r() * 6.28;
        g.strokeStyle = 'rgba(28,28,30,.55)';
        g.lineWidth = 1 + r() * 1.6;
        g.beginPath();
        g.moveTo(x, y);
        for (let j = 0; j < 22; j++) {
          a += (r() - 0.5) * 0.9;
          x += Math.cos(a) * 9;
          y += Math.sin(a) * 9;
          g.lineTo(x, y);
        }
        g.stroke();
      }
    },
    { k: 7 }
  );
  const vereda = textura(
    512,
    (g, n) => {
      const m = 4,
        w = n / m;
      for (let i = 0; i < m; i++)
        for (let j = 0; j < m; j++) {
          const v = 176 + r() * 26;
          g.fillStyle = `rgb(${v | 0},${(v * 0.975) | 0},${(v * 0.93) | 0})`;
          g.fillRect(i * w, j * w, w, w);
        }
      grano(g, n, 9000, 90, 235, 0.12, 1, 3);
      g.strokeStyle = 'rgba(80,76,68,.8)';
      g.lineWidth = 3;
      for (let i = 0; i <= m; i++) {
        g.beginPath();
        g.moveTo(i * w, 0);
        g.lineTo(i * w, n);
        g.moveTo(0, i * w);
        g.lineTo(n, i * w);
        g.stroke();
      }
    },
    { k: 2.4 }
  );
  const hormigon = textura(
    512,
    (g, n) => {
      g.fillStyle = '#b9b6ae';
      g.fillRect(0, 0, n, n);
      grano(g, n, 12000, 80, 240, 0.1);
      for (let i = 0; i < 26; i++) {
        const x = r() * n,
          l = 40 + r() * 200;
        const d = g.createLinearGradient(0, 0, 0, l);
        d.addColorStop(0, 'rgba(70,66,58,.2)');
        d.addColorStop(1, 'rgba(70,66,58,0)');
        g.fillStyle = d;
        g.fillRect(x, 0, 3 + r() * 14, l);
      }
    },
    { k: 4 }
  );
  const plataf = textura(
    1024,
    (g, n) => {
      const m = 3,
        w = n / m;
      for (let i = 0; i < m; i++)
        for (let j = 0; j < m; j++) {
          const v = 172 + r() * 16;
          g.fillStyle = `rgb(${v | 0},${(v * 0.99) | 0},${(v * 0.955) | 0})`;
          g.fillRect(i * w, j * w, w, w);
        }
      grano(g, n, 26000, 90, 235, 0.1, 1, 3);
      for (let i = 0; i < 18; i++) {
        const x = r() * n,
          y = r() * n,
          q = 30 + r() * 120;
        vuelta(g, n, x, y, () => {
          const d = g.createRadialGradient(0, 0, 0, 0, 0, q);
          d.addColorStop(0, 'rgba(74,72,66,.13)');
          d.addColorStop(1, 'rgba(74,72,66,0)');
          g.fillStyle = d;
          g.fillRect(-q, -q, q * 2, q * 2);
        });
      }
      g.strokeStyle = 'rgba(66,64,58,.7)';
      g.lineWidth = 4;
      for (let i = 0; i <= m; i++) {
        g.beginPath();
        g.moveTo(i * w, 0);
        g.lineTo(i * w, n);
        g.moveTo(0, i * w);
        g.lineTo(n, i * w);
        g.stroke();
      }
    },
    { k: 13.5 }
  ); // paños de hormigón de cuatro metros y medio, con sus juntas
  const olas = textura(
    512,
    (g, n) => {
      const d = g.createImageData(n, n),
        P = Array.from({ length: 48 }, () => {
          const f = 1.5 + r() * 14,
            a = r() * 6.28;
          return [Math.round(Math.cos(a) * f), Math.round(Math.sin(a) * f), r() * 6.28, 1 / (1 + f * 0.55)];
        });
      for (const p of P) p[4] = Float32Array.from({ length: n }, (_, i) => Math.cos((i / n) * 6.2832 + p[2]) * p[3]);
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          let u = 0,
            v = 0;
          for (const p of P) {
            const q = p[4][(p[0] * i + p[1] * j) & (n - 1)];
            u += q * p[0];
            v += q * p[1];
          }
          const k = (j * n + i) * 4,
            l = Math.hypot(u * 0.035, v * 0.035, 1);
          d.data[k] = (((u * 0.035) / l) * 0.5 + 0.5) * 255;
          d.data[k + 1] = (((v * 0.035) / l) * 0.5 + 0.5) * 255;
          d.data[k + 2] = ((1 / l) * 0.5 + 0.5) * 255;
          d.data[k + 3] = 255;
        }
      g.putImageData(d, 0, 0);
    },
    { dato: 1 }
  );
  return { pasto, cesped, tierra, asfalto, vereda, hormigon, plataf, olas, manchas: manchas() };
}

export function suelo(D, tex) {
  const gr = new T.Group(),
    { orilla, lejos, ISLAS, RX, RY, CAL, TIE, SENDA, WEST, VY, HW, CO, LOTS, PLACES, RIG } = D,
    m3 = (x, y, h = 0) => {
      const [a, b] = D.doblar(x, y);
      return [a * METROS, h, b * METROS];
    },
    enR = (id, x, y, h = 0) => {
      const [a, b] = D.enc3(id, x, y);
      return [a * METROS, h, b * METROS];
    };
  let cerca,
    tCerca,
    afuera,
    virgen = false;
  const mat = {},
    M = {},
    MP = {},
    MV = {},
    de = k => MU[k] || (MU[k] = new Malla());
  let MU = M; // MP: la plaza, que está desde el comienzo. MV: lo que se ve solo al empezar de cero

  // ───── cuánto mide el terreno en cada punto ─────
  const muelle = x => x > 16.3 && x < 23.7,
    fondoDe = (x, y) => {
      const a = y - orilla(x),
        b = lejos(x) - y;
      if (a < -0.12 && b > 0) return 0;
      const s = muelle(x) ? 0.06 : 0.95;
      let h = b > 0 ? -suave(-0.1, s, a) * -FONDO : -suave(-0.35, 0.8, b) * -FONDO;
      if (a > 0 && b > 0) h = Math.max(-suave(-0.1, s, a), -suave(-0.35, 0.8, b) * 0 - suave(-0.1, s, a)) * -FONDO;
      if (b < 1.2) h = Math.max(h, FONDO * suave(-0.3, 1.2, b));
      for (const [p, q, u, v] of ISLAS) {
        const e = 1 - Math.sqrt(((x - p) / (u * 1.08)) ** 2 + ((y - q) / (v * 1.12)) ** 2);
        if (e > -0.35) h = Math.max(h, AGUA + acota(e * 5.5, -2, 1.25));
      }
      return h;
    };
  {
    const X = [],
      Y0 = [];
    for (let x = -190; x < -48; x += 9) X.push(x);
    for (let x = -46; x <= 80; x += 0.5) X.push(x);
    for (let x = 81; x < 104; x++) X.push(x);
    for (let x = 104; x < 240; x += 9) X.push(x);
    for (const y of [-190, -140, -100, -74, -54, -40, -30]) Y0.push(y);
    for (let y = -24; y <= 21; y += 2.5) Y0.push(y);
    for (const y of D.YS) Y0.push(y - 0.5, y + 0.5);
    {
      const u = [...new Set(Y0)].sort((a, b) => a - b);
      Y0.length = 0;
      Y0.push(...u);
    } // una fila a cada lado de cada calle, donde la cuadrícula se estira
    const filas = x => {
      const a = orilla(x),
        b = Math.max(a + 7, lejos(x)),
        l = Y0.map((y, i) => Math.min(y, a - 1.25 - (Y0.length - 1 - i) * 0.2));
      for (const d of [-1.1, -0.6, -0.3, -0.12, 0, 0.12, 0.28, 0.5, 0.75, 1.05, 1.5]) l.push(a + d);
      const n = 24,
        i0 = a + 1.5,
        i1 = b - 1.3;
      for (let i = 1; i < n; i++) l.push(i0 + ((i1 - i0) * i) / n);
      for (const d of [-1.3, -0.9, -0.5, -0.2, 0.1, 0.4, 1, 2.5, 6, 14, 30, 60, 110, 190]) l.push(b + d);
      return l;
    };
    const nf = filas(0).length,
      g = new Malla(),
      p = [],
      are = [],
      uv = [];
    for (const x of X)
      for (const y of filas(x)) {
        const [a, , c] = m3(x, y),
          h = fondoDe(x, y),
          d = y - orilla(x),
          e = lejos(x) - y,
          an = 0.16 + 0.55 * acota(Math.sin(x * 0.33 + 2.4) * 1.6, 0, 1) + 0.06 * Math.sin(x * 3.1);
        p.push(a, h, c);
        are.push(h < -0.04 || (!muelle(x) && d > -an && d < 1) ? 1 : e < 0.3 && e > -0.4 ? 0.8 : 0);
        uv.push(x, y);
      }
    const ix = [];
    for (let i = 0; i + 1 < X.length; i++)
      for (let j = 0; j + 1 < nf; j++) {
        const a = i * nf + j,
          b = a + nf;
        ix.push(a, a + 1, b, b, a + 1, b + 1);
      }
    const G = new T.BufferGeometry();
    G.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    G.setAttribute('aArena', new T.Float32BufferAttribute(are, 1));
    G.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    G.setIndex(ix);
    G.computeVertexNormals();
    const tr = new T.Mesh(G, matSuelo());
    tr.receiveShadow = true;
    tr.name = 'terreno';
    tr.renderOrder = 8;
    gr.add(tr);
  }

  // ───── lo que se pinta arriba del pasto: huellas, canteros, tierra arada ─────
  function matSuelo() {
    const r = azar(5);
    afuera = new T.CanvasTexture(
      lienzo(LEJOS[2] * 9, LEJOS[3] * 9, (g, w, h) => {
        // quintas y potreros sin dueño en el juego: solo paisaje
        g.scale(9, 9);
        g.translate(-LEJOS[0], -LEJOS[1]);
        const K = ['#5f8238', '#7f9544', '#587a34', '#a39c50', '#6b8a3c', '#4f7230', '#77903f', '#668539'];
        let n = 0;
        for (let x = LEJOS[0]; x < LEJOS[0] + LEJOS[2]; x += 7.4)
          for (let y = LEJOS[1]; y < 24; y += 5.6) {
            n++;
            const a = 6.7 + (n % 3) * 0.3,
              d = 5 - (n % 4) * 0.25;
            if (
              (x + a > -8.2 && x < 40 && y + d > -2.2) ||
              (x + a > 22.2 && x < 22.5 + D.QX && y + d > -9.8 + D.QY && y < -1) ||
              (y < 10 && y + d > 8) ||
              y + d > orilla(x) - 1.6 ||
              y + d > orilla(x + a) - 1.6 ||
              (n * 7) % 6 === 0 ||
              (x + a > 33 && y + d > 14.6 && y < 21)
            )
              continue;
            g.globalAlpha = 0.82;
            g.fillStyle = K[(n * 5 + (n >> 3)) % 8];
            g.fillRect(x, y, a, d);
            g.globalAlpha = 0.1;
            if (n % 3)
              for (let i = 0.15; i < d; i += 0.34) {
                g.fillStyle = n % 2 ? '#22300f' : '#d9e6a0';
                g.fillRect(x, y + i, a, 0.15);
              }
            g.globalAlpha = 0.7;
            g.strokeStyle = '#56663a';
            g.lineWidth = 0.16;
            g.strokeRect(x, y, a, d);
          }
        g.globalCompositeOperation = 'source-atop';
        for (let i = 0; i < 90; i++) {
          g.globalAlpha = 0.1;
          g.fillStyle = r() < 0.6 ? '#3c5626' : '#9aa75a';
          g.beginPath();
          g.ellipse(LEJOS[0] + r() * LEJOS[2], LEJOS[1] + r() * LEJOS[3], 2 + r() * 6, 1 + r() * 3, r() * 3, 0, 7);
          g.fill();
        }
        g.globalAlpha = 1;
      })
    );
    afuera.colorSpace = T.SRGBColorSpace;
    afuera.anisotropy = 8;
    cerca = Object.assign(document.createElement('canvas'), { width: ZONA[2] * PX, height: ZONA[3] * PX });
    cerca.getContext('2d', { willReadFrequently: true });
    /* en memoria común: en la placa, lo primero que se pinta mientras carga todo se puede perder */ tCerca = new T.CanvasTexture(cerca);
    tCerca.colorSpace = T.SRGBColorSpace;
    tCerca.anisotropy = 8;
    const m = new T.MeshStandardMaterial({ roughness: 0.96, metalness: 0 });
    m.userData.u = {
      tP: { value: tex.pasto },
      tT: { value: tex.tierra },
      tL: { value: afuera },
      tC: { value: tCerca },
      tR: { value: tex.manchas },
      seco: { value: 0 },
      vir: { value: 0 },
      moja: { value: 0 }
    };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, m.userData.u);
      s.vertexShader =
        'attribute float aArena;varying float vA;varying vec2 vC;varying vec3 vW;\n' +
        s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvA=aArena;vC=uv;vW=position;');
      s.fragmentShader =
        'uniform sampler2D tP,tT,tL,tC,tR;uniform float seco,vir;varying float vA;varying vec2 vC;varying vec3 vW;\n' +
        s.fragmentShader
          .replace(
            '#include <map_fragment>',
            `
        float dc=distance(vW,cameraPosition);vec2 w=vW.xz;float g1=texture2D(tR,w*.0015).r,g2=texture2D(tR,w*.0069+.3).r;
        vec3 p0=texture2D(tP,w/2.6).rgb,p1=texture2D(tP,w.yx/17.+.3).rgb,p=mix(p0,p1,.30+.45*smoothstep(18.,120.,dc));p=mix(vec3(.118,.196,.044),p,.85-.35*smoothstep(10.,70.,dc));p*=1.34-.24*smoothstep(15.,60.,dc);float lu=dot(p,vec3(.35,.5,.15));
        p*=mix(vec3(.90,.94,.62),vec3(1.40,1.18,.80),g1*.75+g2*.35);p=mix(p,vec3(dot(p,vec3(.3,.6,.1)))*vec3(1.02,1.06,.62),.16);p=mix(p,vec3(.40,.33,.17)*(.55+lu*2.1),smoothstep(.70,.90,g2)*.22+seco*.6);
        vec3 t=texture2D(tT,w/3.).rgb;float lt=dot(t,vec3(.34));
        vec2 ul=(vC-vec2(${LEJOS[0]}.,${LEJOS[1]}.))/vec2(${LEJOS[2]}.,${LEJOS[3]}.);if(ul.x>0.&&ul.x<1.&&ul.y>0.&&ul.y<1.){vec4 l=texture2D(tL,vec2(ul.x,1.-ul.y));float e=l.a*smoothstep(0.,.04,min(min(ul.x,1.-ul.x),min(ul.y,1.-ul.y)));p=mix(p,l.rgb/max(l.a,.01)*(.42+lu*2.6),e*.8*(1.-vir));}
        vec2 uc=(vC-vec2(${ZONA[0].toFixed(1)},${ZONA[1].toFixed(1)}))/vec2(${ZONA[2]}.,${ZONA[3]}.);float moj=0.;if(uc.x>0.&&uc.x<1.&&uc.y>0.&&uc.y<1.){vec4 c=texture2D(tC,vec2(uc.x,1.-uc.y));float a=smoothstep(.18,.82,c.a+(texture2D(tR,w*.13).g-.5)*.6*step(.02,c.a));p=mix(p,c.rgb/max(c.a,.01)*(.5+lt*1.75),a);}
        vec3 ar=vec3(.62,.53,.37)*(.62+lt*1.35);float hu=smoothstep(-.35,-1.25,vW.y+g2*.25);ar*=mix(vec3(1.),vec3(.42,.42,.40),hu);float sa=smoothstep(.25,.75,vA+(g2-.45)*.7);p=mix(p,ar,sa);p=mix(p,vec3(.10,.115,.085),smoothstep(-1.4,-2.8,vW.y));
        diffuseColor.rgb*=p;`
          )
          .replace(
            '#include <normal_fragment_maps>',
            `if(dc<90.){float k=1.-smoothstep(30.,90.,dc);vec2 e=vec2(.02,0.);float h0=dot(texture2D(tP,w/5.).rgb,vec3(.34)),hx=dot(texture2D(tP,(w+e.xy)/5.).rgb,vec3(.34)),hz=dot(texture2D(tP,(w+e.yx)/5.).rgb,vec3(.34));normal=normalize(normal+(viewMatrix*vec4((h0-hx)*.8*k,0.,(h0-hz)*.8*k,0.)).xyz);}`
          );
    };
    m.customProgramCacheKey = () => 'suelo5';
    mat.suelo = m;
    return m;
  }
  function pinta(W) {
    // cambia con el mes, la sequía, los terrenos y el barrio nuevo
    crece(W);
    const g = cerca.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, cerca.width, cerca.height);
    g.setTransform(PX, 0, 0, PX, -ZONA[0] * PX, -ZONA[1] * PX);
    g.lineJoin = g.lineCap = 'round';
    const r = azar(17);
    const raya = (q, w, c) => {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.beginPath();
        q.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
        g.stroke();
      },
      pol = (q, c) => {
        g.fillStyle = c;
        g.beginPath();
        q.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
        g.closePath();
        g.fill();
      },
      RE = (id, x, y) => {
        return D.plano(...D.enc3(id, x, y));
      },
      rec = (id, x, y, w, d, c) => pol([RE(id, x, y), RE(id, x + w, y), RE(id, x + w, y + d), RE(id, x, y + d)], c);
    const S = '#b39b78',
      oc = '#8f775a';
    mat.suelo.userData.u.vir.value = virgen ? 1 : 0;
    if (virgen) {
      const i = PLACES.igl;
      rec('igl', i.x - 0.26, i.y - 0.24, i.w + 0.52, i.d + 0.48, 'rgba(158,140,106,.75)');
      for (const [a, b] of D.TRAZA) {
        const v = a[0] === b[0],
          t = (w, o, c) => {
            const q = g.createLinearGradient(a[0], a[1], b[0], b[1]);
            q.addColorStop(0, `rgba(${c},0)`);
            q.addColorStop(0.2, `rgba(${c},1)`);
            q.addColorStop(0.8, `rgba(${c},1)`);
            q.addColorStop(1, `rgba(${c},0)`);
            raya(
              v
                ? [
                    [a[0] + o, a[1]],
                    [b[0] + o, b[1]]
                  ]
                : [
                    [a[0], a[1] + o],
                    [b[0], b[1] + o]
                  ],
              w,
              q
            );
          };
        t(0.66, 0, '146,124,92');
        t(0.1, -0.14, '122,101,73');
        t(0.1, 0.14, '122,101,73');
        for (let i = 0; i < 70; i++) {
          const u = 0.1 + r() * 0.8,
            w = (r() - 0.5) * 0.8,
            x = a[0] + (b[0] - a[0]) * u + (v ? w : 0),
            y = a[1] + (b[1] - a[1]) * u + (v ? 0 : w);
          g.fillStyle = r() < 0.55 ? 'rgba(112,94,66,.28)' : 'rgba(176,154,118,.3)';
          g.beginPath();
          g.ellipse(x, y, 0.05 + r() * 0.22, 0.04 + r() * 0.12, v ? 1.57 : 0, 0, 7);
          g.fill();
        }
      }
      raya(D.CAMI, 0.3, S);
      raya(D.CAMI, 0.1, 'rgba(120,98,70,.5)');
      tCerca.needsUpdate = true;
      return;
    } // senderos
    for (const id in PLACES) {
      const b = PLACES[id];
      if (D.campo(id) || D.away(id)) continue;
      const cs = b.t === 'casa',
        a = W.a[id];
      if (cs) {
        const obra = a && a.obr;
        if (obra || (a && a.lot === 1)) rec(id, b.x - 0.22, b.y - 0.2, b.w + 0.44, b.d + 0.5, obra ? '#a08562' : 'rgba(150,128,92,.55)');
        else if (b.k === 'villa') rec(id, b.x - 0.3, b.y - 0.28, b.w + 0.6, b.d + 0.6, 'rgba(158,132,98,.85)');
        else if (b.k === 'bajo') rec(id, b.x - 0.2, b.y + b.d - 0.05, b.w + 0.4, 0.3, 'rgba(150,130,95,.5)');
      } else if (['cant', 'hidro', 'corr', 'obra', 'obr2', 'puerto', 'gas'].includes(b.t))
        rec(id, b.x - 0.35, b.y - 0.3, b.w + 0.7, b.d + 0.75, b.t === 'cant' ? '#b59a74' : '#9d8f78');
    }
    const camV = [[36.2, TIE], ...SENDA.slice(0, 2), [23.4, 20.42]];
    for (let i = 0; i < 60; i++) {
      g.fillStyle = 'rgba(156,132,100,.28)';
      g.beginPath();
      g.ellipse(28.4 + r() * 7.4, 21.6 + r() * 2.7, 0.3 + r() * 0.7, 0.2 + r() * 0.4, r() * 3, 0, 7);
      g.fill();
    }
    if (W.a.h47 && W.a.h47.sin) {
      raya(camV, 0.62, '#9f8462');
      raya(camV, 0.12, '#80694c');
    }
    raya(
      [
        [-7.5, 22.4],
        [-7.8, 23.1],
        [-11.2, 23.55]
      ],
      0.5,
      S
    ); // camino a la represa
    const m = D.month(),
      CROP = [
        '#7d8f38',
        '#97923b',
        '#b59a48',
        '#a07a43',
        '#80613f',
        '#74593b',
        '#6b7d3c',
        '#6f8c3c',
        '#7c983e',
        '#8fa142',
        '#ada04a',
        '#c0a354'
      ],
      dry = W.shock && W.shock.sequia;
    LOTS.forEach((l, k) => {
      const u = D.lotUse(k),
        c = u === 'vacas' ? (dry ? '#a3935a' : '#7f9a4c') : u === 'huerta' ? '#6b4f35' : dry ? '#a99359' : CROP[m];
      g.globalAlpha = u === 'vacas' ? 0.45 : 1;
      g.fillStyle = c;
      g.fillRect(l.x, l.y, l.w, l.d);
      g.globalAlpha = 1;
      if (u !== 'vacas')
        for (let i = 0.06; i < l.d; i += u === 'huerta' ? 0.24 : 0.13) {
          g.fillStyle = 'rgba(50,34,18,.35)';
          g.fillRect(l.x, l.y + i, l.w, u === 'huerta' ? 0.09 : 0.045);
        }
      raya(
        [
          [l.x - 0.1, l.y - 0.1],
          [l.x + l.w + 0.1, l.y - 0.1],
          [l.x + l.w + 0.1, l.y + l.d + 0.1],
          [l.x - 0.1, l.y + l.d + 0.1],
          [l.x - 0.1, l.y - 0.1]
        ],
        0.16,
        'rgba(150,126,90,.75)'
      );
      if (u === 'vacas')
        for (let i = 0; i < 7; i++) {
          g.fillStyle = 'rgba(134,112,80,.4)';
          g.beginPath();
          g.ellipse(l.x + 0.4 + r() * (l.w - 0.8), l.y + 0.4 + r() * (l.d - 0.8), 0.1 + r() * 0.25, 0.08 + r() * 0.14, 0, 0, 7);
          g.fill();
        }
    });
    // cancha del country, borde de las calles gastado
    const ov = (a, b, u, v, c) => {
      g.fillStyle = c;
      g.beginPath();
      for (let i = 0; i < 40; i++) {
        const t = (i / 40) * 6.2832,
          e = 1 + 0.12 * Math.sin(t * 3 + 1) + 0.06 * Math.sin(t * 5);
        g[i ? 'lineTo' : 'moveTo'](a + Math.cos(t) * u * e, b + Math.sin(t) * v * e);
      }
      g.fill();
    };
    {
      const X = D.QX,
        Y = D.QY;
      ov(6.8 + X, -3.3 + Y, 1.65, 0.95, '#7fa14a');
      ov(6.2 + X, -3.4 + Y, 0.62, 0.4, '#93b45c');
      ov(5.6 + X, -2.6 + Y, 0.34, 0.2, '#d9c79a');
      ov(8.4 + X, -3.1 + Y, 1.02, 0.66, '#a29a78');
    }
    for (let i = 0; i < 260; i++) {
      const v = i % 2,
        k = v ? RX[(i >> 1) % RX.length] : RY[(i >> 1) % RY.length],
        u = v ? -0.8 + r() * 23 : WEST + r() * 44;
      if (!v && u > WEST + HW(k)) continue;
      const s = r() < 0.5 ? -0.56 : 0.56;
      g.fillStyle = 'rgba(150,132,98,.35)';
      g.beginPath();
      g.ellipse(v ? k + s : u, v ? u : k + s, 0.06 + r() * 0.12, 0.05 + r() * 0.1, 0, 0, 7);
      g.fill();
    }
    tCerca.needsUpdate = true;
    mat.suelo.userData.u.seco.value = dry ? 0.8 : 0;
  }

  // ───── losas que siguen la curva de las calles ─────
  const losaEn = (g, x0, y0, w, d, h0, h1, col = [1, 1, 1], id) => {
      const f = id ? (x, y, h) => enR(id, x, y, h) : m3,
        n = Math.max(1, Math.ceil(w / 0.8)),
        m = Math.max(1, Math.ceil(d / 0.8));
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++) {
          const a = x0 + (w * i) / n,
            b = x0 + (w * (i + 1)) / n,
            c = y0 + (d * j) / m,
            e = y0 + (d * (j + 1)) / m;
          g.cara(f(a, e, h1), f(b, e, h1), f(b, c, h1), f(a, c, h1), col);
          if (h0 < h1) {
            if (!i) g.cara(f(a, c, h0), f(a, e, h0), f(a, e, h1), f(a, c, h1), col);
            if (i === n - 1) g.cara(f(b, e, h0), f(b, c, h0), f(b, c, h1), f(b, e, h1), col);
            if (!j) g.cara(f(b, c, h0), f(a, c, h0), f(a, c, h1), f(b, c, h1), col);
            if (j === m - 1) g.cara(f(a, e, h0), f(b, e, h0), f(b, e, h1), f(a, e, h1), col);
          }
        }
    },
    losa = (k, ...r) => losaEn(de(k), ...r);
  const gris = lin('#d8d4ca'),
    cor = lin('#b4aea1'),
    am = lin('#e9d9a0'),
    bl = lin('#ecebe4'),
    H = 0.14,
    C0 = 0.02,
    C1 = 0.035;
  const partes = (a, b, cortes, m) => {
    const l = [];
    let p = a;
    for (const c of cortes.slice().sort((x, y) => x - y)) {
      const e = m(c);
      if (c + e <= p || c - e >= b) continue;
      if (c - e > p) l.push([p, c - e]);
      p = c + e;
    }
    if (p < b) l.push([p, b]);
    return l;
  };
  const acera = (x, y, w, d) => {
      losa('vereda', x, y, w, d, 0, H, gris);
    },
    cordon = (x, y, w, d) => losa('hormigon', x, y, w, d, 0, H + 0.012, cor);
  const FIN = VY - 1,
    G = D.desde,
    K = D.corte,
    CORD = 0.16,
    OCH = 3,
    CUN = 0.32,
    cun = lin('#a5a39b'); // en metros: ancho del cordón, radio de la esquina y ancho de la cuneta. Las medidas de cada calle salen de CORTE, en pueblo.js
  const borde = (x, y, w, d, v) => {
    cordon(x, y, w, d);
    const q = v;
    losa('hormigon', q[0], q[1], q[2], q[3], 0, C0 + 0.008, cun);
  };
  const A = r => G(r, K(r).as),
    A1 = r => G(r, K(r).as + CORD),
    A0 = r => G(r, K(r).as - CUN),
    CH = r => G(r, K(r).as + OCH),
    faja = (r, s, a, b) => (s < 0 ? r - b : r + a); // una franja a lo largo de la calle, entre dos distancias al eje
  const reja = (x, y, s, v) => {
    // boca de tormenta: la reja en la cuneta y la entrada abierta en el cordón. v: 1 si la calle va a lo largo de y
    const c = v ? G(x, K(x).as - 0.24) : G(y, K(y).as - 0.24),
      p = v ? m3(x + s * c, y) : m3(x, y + s * c),
      q = v ? m3(x + s * c, y + 0.1) : m3(x + 0.1, y + s * c),
      a = -Math.atan2(q[2] - p[2], q[0] - p[0]),
      u = [Math.cos(a), -Math.sin(a)],
      n = v ? [s, 0] : [0, s],
      ne = lin('#15171a'),
      fe = lin('#4b4f52'),
      g = de('fierro');
    de('goma').caja(p[0], C0, p[2], 0.96, 0.014, 0.4, ne, a);
    for (const e of [-0.19, 0.19]) g.caja(p[0] + n[0] * e, C0, p[2] + n[1] * e, 0.98, 0.034, 0.035, fe, a);
    for (let i = 0; i < 9; i++) {
      const t = (i / 8 - 0.5) * 0.94;
      g.caja(p[0] + u[0] * t, C0, p[2] + u[1] * t, 0.036, 0.032, 0.4, fe, a);
    }
    de('goma').caja(p[0] + n[0] * 0.245, C0 + 0.02, p[2] + n[1] * 0.245, 0.84, 0.085, 0.02, ne, a);
  };
  function esquina(x, y, sx, sy, N) {
    // esquina redondeada, con el cordón rebajado donde se cruza
    const ax = K(x).as + OCH,
      ay = K(y).as + OCH,
      ex = ax - K(x).ac,
      ey = ay - K(y).ac,
      pl = (dx, dy, h) => m3(x + sx * G(x, ax - dx), y + sy * G(y, ay - dy), h),
      arco = (r, q, h) => pl(r * Math.cos(q), r * Math.sin(q), h),
      ele = (r, q, h, r2 = r) => {
        const c = Math.cos(q) / r,
          s = Math.sin(q) / r2,
          k = 1 / Math.max(c, s);
        return pl(k * Math.cos(q), k * Math.sin(q), h);
      },
      alt = t => {
        const k = suave(0.08, 0.3, t) * suave(0.08, 0.3, 1 - t);
        return (H + 0.012) * (1 - k) + 0.05 * k;
      },
      cu = (k, a, b, c, d, col) => (sx * sy > 0 ? de(k).cara(d, c, b, a, col) : de(k).cara(a, b, c, d, col));
    for (let i = 0; i < N; i++) {
      const t = i / N,
        e = (i + 1) / N,
        p = (t * Math.PI) / 2,
        q = (e * Math.PI) / 2,
        h = alt(t),
        j = alt(e),
        r1 = OCH - CORD;
      cu('asfalto', ele(OCH, p, C0), ele(OCH, q, C0), arco(OCH, q, C0), arco(OCH, p, C0), [1, 1, 1]);
      cu(
        'hormigon',
        arco(OCH + CUN * Math.sin(2 * p) + 0.0001, p, C0 + 0.008),
        arco(OCH + CUN * Math.sin(2 * q) + 0.0001, q, C0 + 0.008),
        arco(OCH, q, C0 + 0.008),
        arco(OCH, p, C0 + 0.008),
        cun
      );
      cu('hormigon', arco(OCH, p, 0), arco(OCH, q, 0), arco(OCH, q, j), arco(OCH, p, h), cor);
      cu('hormigon', arco(OCH, p, h), arco(OCH, q, j), arco(r1, q, j), arco(r1, p, h), cor);
      cu('vereda', arco(r1, p, h - 0.008), arco(r1, q, j - 0.008), ele(ex, q, H, ey), ele(ex, p, H, ey), gris);
    }
  }
  const LI = r => G(r, 0.07),
    RU = G(9, 4.4),
    ESTE = RX[RX.length - 1];
  function calles(R) {
    // todas las calles abiertas, las del centro y las de las manzanas donde ya vive alguien: asfalto, veredas, cordón y cuneta, esquinas, pintura y canteros. Se hacen de nuevo cuando se abre una
    const { XL, YL, rx, ry } = R,
      esY = q => D.YS.includes(q),
      esX = q => D.XS.includes(q),
      cruza = (x, y) => {
        const a = rx[x],
          b = ry[y];
        return y > a[0] - 0.01 && y < a[1] + 0.01 && x > b[0] - 0.01 && x < b[1] + 0.01;
      },
      llega = (x, y, sx) => (sx < 0 ? ry[y][0] < x - 0.3 : ry[y][1] > x + 0.3),
      sube = (x, y, sy) => (sy < 0 ? rx[x][0] < y - 0.3 : rx[x][1] > y + 0.3); // llega y sube: si la calle que cruza sigue para ese lado
    for (const x of XL) {
      const [n, s] = rx[x],
        e = A(x),
        f = A1(x),
        c = A0(x),
        ys = YL.filter(y => cruza(x, y)),
        y0 = n - A(n),
        y1 = esY(s) ? s + A(s) : s;
      losa('asfalto', x - e, y0, e * 2, y1 - y0, 0, C0);
      for (const sd of [-1, 1])
        for (const [a, b] of partes(
          n - 0.5,
          esY(s) ? s + 0.5 : s,
          ys.filter(y => llega(x, y, sd)),
          CH
        )) {
          acera(faja(x, sd, f, 0.5), a, 0.5 - f, b - a);
          const p = Math.max(a, n - A1(n)),
            q = esY(s) ? Math.min(b, s + A1(s)) : b;
          borde(faja(x, sd, e, f), p, f - e, q - p, [faja(x, sd, c, e), p, e - c, q - p]);
        }
      for (let y = y0 + 0.2; y < y1 - 0.4; y += 0.7)
        if (!ys.some(q => Math.abs(q - y - 0.18) < 0.9)) losa('pintura', x - LI(x), y, LI(x) * 2, 0.36, C1, C1, am);
    }
    for (const y of YL) {
      const [w, t] = ry[y],
        e = A(y),
        f = A1(y),
        c = A0(y),
        xs = XL.filter(x => cruza(x, y)),
        fin = esX(t) ? t + A1(t) : t;
      for (const [a, b] of partes(w, t, xs, A)) losa('asfalto', a, y - e, b - a, e * 2, 0, C0);
      for (const sd of [-1, 1])
        for (const [a, b] of partes(
          w - A1(w),
          fin,
          xs.filter(x => sube(x, y, sd)),
          CH
        )) {
          acera(a, faja(y, sd, f, 0.5), b - a, 0.5 - f);
          borde(a, faja(y, sd, e, f), b - a, f - e, [a, faja(y, sd, c, e), b - a, e - c]);
        }
      if (y !== 9)
        for (let x = w + 0.3; x < Math.min(44, t) - 0.4; x += 0.7)
          if (!xs.some(q => Math.abs(q - x - 0.18) < 0.9)) losa('pintura', x, y - LI(y), 0.36, LI(y) * 2, C1, C1, am);
    }
    const senda = (r, q, v, s) => {
      const a = G(q, K(q).pe - 1.3),
        b = G(q, K(q).pe + 1.3),
        e = K(r).as - 0.5;
      for (let m = -e; m + 0.5 <= e + 0.01; m += 1.03) {
        const g = t => Math.sign(t) * G(r, Math.abs(t)),
          u = r + g(m),
          w = g(m + 0.5) - g(m);
        v ? losa('pintura', u, faja(q, s, a, b), w, b - a, C1, C1, bl) : losa('pintura', faja(q, s, a, b), u, b - a, w, C1, C1, bl);
      }
    };
    for (const x of XL)
      for (const y of YL)
        if (cruza(x, y)) {
          const ce = RX.includes(x) && RY.includes(y); // las bocas de tormenta, solo en el centro
          for (const sx of [-1, 1])
            for (const sy of [-1, 1])
              if (llega(x, y, sx) && sube(x, y, sy)) {
                esquina(x, y, sx, sy, ce ? 14 : 8);
                if (ce) {
                  reja(x, y + sy * G(y, K(y).as + OCH + 1), sx, 1);
                  if (sx * sy > 0) reja(x + sx * G(x, K(x).as + OCH + 1), y, sy, 0);
                }
              }
          for (const s of [-1, 1]) {
            if (sube(x, y, s)) senda(x, y, 1, s);
            if (llega(x, y, s)) senda(y, x, 0, s);
          }
        }
    const w9 = ry[9][0],
      x9 = w9 - 2.6;
    losa('asfalto', -64, 9 - RU, x9 + 64, RU * 2, 0, C0);
    losa('asfalto', x9, 9 - A(9), 2.6 - A(w9), A(9) * 2, 0, C0);
    losa('asfalto', WEST + 52, 9 - RU, 60, RU * 2, 0, C0); // la ruta sigue para los dos lados
    for (let x = -62; x < x9 - 0.5; x += 0.9) losa('pintura', x, 9 - LI(9), 0.45, LI(9) * 2, C1, C1, bl);
    for (let x = 35.6; x < 104; x += 0.9) losa('pintura', x, 9 - LI(9), 0.45, LI(9) * 2, C1, C1, bl);
    for (const l of D.sitios3()) {
      const r = l.q,
        a = G(r, K(r).es - 1.1),
        b = G(r, K(r).as - 0.32),
        p = faja(r, l.s, a, b);
      for (const u of l.u)
        l.v ? losa('pintura', p, u - 0.008, b - a, 0.016, C1, C1, bl) : losa('pintura', u - 0.008, p, 0.016, b - a, C1, C1, bl);
    } // dónde se estaciona, contra el cordón
    {
      const xs = XL.filter(x => cruza(x, 9)),
        a = G(9, 0.5),
        b = G(9, 0.34);
      for (const [x, l] of [...xs.slice(0, -1).map((x, i) => [x + 0.8, xs[i + 1] - x - 1.6]), [ESTE + 0.8, 11]]) {
        losa('hormigon', x, 9 - a, l, a * 2, 0, 0.2, cor);
        losa('cantero', x + 0.03, 9 - b, l - 0.06, b * 2, 0.2, 0.23);
      }
    } // el cantero del medio de la avenida, cortado en cada esquina
  }
  // country: su calle, con la entrada sobre la última calle del pueblo, y el lago
  {
    const P = D.CORTE.privada,
      e = G(CAL, P.as),
      f = G(CAL, P.as + CORD),
      v = G(CAL, P.ac),
      x0 = ESTE + 1.2,
      x1 = 20.8 + D.QX;
    losa('asfalto', x0, CAL - e, x1 - x0, e * 2, 0, C0);
    for (const s of [-1, 1]) {
      acera(x0, faja(CAL, s, f, v), x1 - x0, v - f);
      cordon(x0, faja(CAL, s, e, f), x1 - x0, f - e);
    }
  }
  {
    const g = de('agua0'),
      q = [],
      lx = 8.4 + D.QX,
      ly = -3.1 + D.QY;
    for (let i = 0; i <= 40; i++) {
      const t = (i / 40) * 6.2832,
        e = 1 + 0.12 * Math.sin(t * 3 + 1) + 0.06 * Math.sin(t * 5);
      q.push(m3(lx + Math.cos(t) * 0.9 * e, ly + Math.sin(t) * 0.56 * e, 0.05));
    }
    const c = m3(lx, ly, 0.05);
    for (let i = 0; i < 40; i++) g.cara(c, q[i + 1], q[i], c);
  }
  // plaza: borde, canteros con pasto, senderos en cruz y la fuente
  {
    MU = MP;
    const p = PLACES.plaza;
    const [x0, y0, x1, y1] = D.PZR,
      e = 0.24;
    losa('vereda', x0, y0, x1 - x0, y1 - y0, 0, H, gris);
    const cx = (x0 + x1) / 2,
      cy = (y0 + y1) / 2,
      verde = de('cantero');
    losa('cantero', x0 + e, y0 + e, x1 - x0 - 2 * e, y1 - y0 - 2 * e, H, H + 0.03);
    const banda = (p, q, w) => {
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]),
        n = Math.ceil(L * 1.5),
        u = (-(q[1] - p[1]) / L) * w,
        v = ((q[0] - p[0]) / L) * w;
      for (let i = 0; i < n; i++) {
        const a = i / n,
          b = (i + 1) / n,
          P = (t, s) => m3(p[0] + (q[0] - p[0]) * t + u * s, p[1] + (q[1] - p[1]) * t + v * s, H + 0.05);
        de('vereda').cara(P(a, 1), P(b, 1), P(b, -1), P(a, -1), gris);
      }
    };
    banda([x0 + e, y0 + e], [x1 - e, y1 - e], 0.2);
    banda([x1 - e, y0 + e], [x0 + e, y1 - e], 0.2);
    banda([cx, y0 + e], [cx, y1 - e], 0.18);
    banda([x0 + e, cy], [x1 - e, cy], 0.18);
    {
      const c = m3(cx, cy, H + 0.058),
        R0 = 7.2;
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * 6.2832,
          b = ((i + 1) / 48) * 6.2832;
        de('vereda').cara(
          c,
          [c[0] + Math.sin(a) * R0, c[1], c[2] + Math.cos(a) * R0],
          [c[0] + Math.sin(b) * R0, c[1], c[2] + Math.cos(b) * R0],
          c,
          gris
        );
      }
    }
    const o = m3(cx, cy),
      h = de('piedra'),
      an = (r0, r1, y0, y1, n = 40) => {
        for (let i = 0; i < n; i++) {
          const a = (i / n) * 6.2832,
            b = ((i + 1) / n) * 6.2832,
            P = (t, r, y) => [o[0] + Math.sin(t) * r, y, o[2] + Math.cos(t) * r],
            c = lin('#cfc8b8');
          h.cara(P(a, r1, y0), P(b, r1, y0), P(b, r1, y1), P(a, r1, y1), c);
          h.cara(P(b, r0, y0), P(a, r0, y0), P(a, r0, y1), P(b, r0, y1), c);
          h.cara(P(a, r1, y1), P(b, r1, y1), P(b, r0, y1), P(a, r0, y1), c);
        }
      };
    an(2.45, 2.85, H, 0.62);
    an(2.4, 2.95, 0.62, 0.7);
    h.tubo([o[0], H, o[2]], [o[0], 1.5, o[2]], 0.34, 0.22, 14, lin('#cfc8b8'));
    h.tubo([o[0], 1.42, o[2]], [o[0], 1.62, o[2]], 0.3, 1.05, 24, lin('#cfc8b8'));
    h.tubo([o[0], 1.6, o[2]], [o[0], 2.3, o[2]], 0.14, 0.1, 10, lin('#cfc8b8'));
    h.tubo([o[0], 2.25, o[2]], [o[0], 2.36, o[2]], 0.12, 0.5, 18, lin('#cfc8b8'));
    const ag = (r, y) => {
      const g = de('agua0'),
        n = 32;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.2832,
          b = ((i + 1) / n) * 6.2832;
        g.cara(
          [o[0], y, o[2]],
          [o[0] + Math.sin(a) * r, y, o[2] + Math.cos(a) * r],
          [o[0] + Math.sin(b) * r, y, o[2] + Math.cos(b) * r],
          [o[0], y, o[2]]
        );
      }
    };
    ag(2.45, 0.52);
    ag(0.98, 1.6);
    gr.userData.fuente = [o[0], 2.36, o[2]];
    for (const [x, y, a] of [
      [-1.3, -0.75, 0.7],
      [1.3, 0.75, 0.7],
      [-1.3, 0.75, -0.7],
      [1.3, -0.75, -0.7],
      [-0.5, -1.3, 0],
      [0.5, -1.3, 0],
      [-0.5, 1.3, 0],
      [0.5, 1.3, 0],
      [-2.6, -0.34, 0],
      [2.6, -0.34, 0],
      [-2.6, 0.34, 0],
      [2.6, 0.34, 0],
      [-3.9, -0.34, 0],
      [3.9, 0.34, 0],
      [-0.36, -2.6, 1.5708],
      [0.36, 2.6, 1.5708],
      [-0.36, 2.6, 1.5708],
      [0.36, -2.6, 1.5708]
    ].map(z => [cx + z[0], cy + z[1], z[2]]))
      banco(...m3(x, y, H).filter((_, i) => i !== 1), a, H);
    MU = M;
  }
  // al empezar de cero, los terrenos frente a la plaza ya están marcados: estacas con hilo
  {
    MU = MV;
    const f = de('madera'),
      h = de('alambre'),
      c = lin('#c9a878'),
      b = lin('#e8e2d2'),
      P = (x, y) => m3(x, y),
      lote = (x, y, w, d) => {
        const q = [P(x, y), P(x + w, y), P(x + w, y + d), P(x, y + d)];
        q.forEach((p, i) => {
          const s = q[(i + 1) % 4];
          f.caja(p[0], 0, p[2], 0.06, 0.62, 0.06, c);
          h.tubo([p[0], 0.5, p[2]], [s[0], 0.5, s[2]], 0.008, 0.008, 3, b, 0);
        });
      };
    for (let i = 0; i < 3; i++) {
      lote(9 + i * 1.45, -2.95, 1.25, 1.3);
      lote(9 + i * 1.45, 9.65, 1.25, 1.3);
      lote(17.75, 2.2 + i * 1.3, 1.5, 1.1);
    }
    MU = M;
  }
  function banco(x, z, a, y = 0) {
    const m = de('madera'),
      f = de('fierro'),
      co = Math.cos(a),
      si = Math.sin(a),
      P = (u, v) => [x + u * co + v * si, z - u * si + v * co],
      w = lin('#8d5f3c'),
      n = lin('#2d3133');
    for (let i = 0; i < 4; i++) {
      const [p, q] = P(0, -0.17 + i * 0.115);
      m.caja(p, y + 0.43, q, 1.7, 0.035, 0.09, w, a);
    }
    for (let i = 0; i < 3; i++) {
      const [p, q] = P(0, -0.25 - i * 0.03);
      m.caja(p, y + 0.55 + i * 0.13, q, 1.7, 0.09, 0.03, w, a);
    }
    for (const s of [-0.68, 0.68]) {
      let [p, q] = P(s, 0);
      f.caja(p, y, q, 0.06, 0.43, 0.4, n, a);
      [p, q] = P(s, -0.25);
      f.caja(p, y, q, 0.06, 0.9, 0.05, n, a);
    }
  }
  // costanera: paseo con baranda y bancos mirando el agua
  {
    let p = null;
    const g = de('vereda'),
      f = de('fierro'),
      w = lin('#e0d8c6'),
      n = lin('#3b4144');
    for (let x = -7; x < 11.2; x += 0.4) {
      const y = orilla(x) - 1.02 - Math.max(0, x - 9.6) * 0.5,
        q = [m3(x, y - 0.22, 0.07), m3(x, y + 0.22, 0.07), m3(x, y + 0.3, 0)];
      if (p) {
        g.cara(p[1], q[1], q[0], p[0], w);
        f.tubo([p[2][0], 0.95, p[2][2]], [q[2][0], 0.95, q[2][2]], 0.03, 0.03, 6, n, 0);
        f.tubo([p[2][0], 0.5, p[2][2]], [q[2][0], 0.5, q[2][2]], 0.018, 0.018, 5, n, 0);
      }
      f.tubo([q[2][0], 0, q[2][2]], [q[2][0], 1, q[2][2]], 0.035, 0.03, 6, n);
      p = q;
    }
    for (let x = -5.6; x < 9.5; x += 3.1) {
      const [a, , b] = m3(x, orilla(x) - 1.26);
      banco(a, b, 0, 0.02);
    }
  }
  // muelle del puerto
  {
    losa('hormigon', 16.45, 22.25, 7.1, 0.72, FONDO, 0.12, lin('#b5b2a8'));
    for (let i = 0; i < 9; i++) {
      const [x, , z] = m3(16.9 + i * 0.78, 22.86);
      de('fierro').tubo([x, 0.12, z], [x, 0.5, z], 0.15, 0.19, 10, lin('#2f3437'));
    }
    for (let i = 0; i < 14; i++) {
      const [x, , z] = m3(16.6 + i * 0.52, 22.985);
      de('goma').caja(x, -1.3, z, 0.4, 1.25, 0.16, lin('#24272a'));
    }
  }
  // represa: el muro de lado a lado, con sus compuertas
  {
    const x0 = -12.1,
      w = 0.8,
      a = orilla(x0) - 1.1,
      b = lejos(x0) + 0.8,
      n = 9,
      h = (b - a) / n,
      c = lin('#c9c6bc'),
      k = de('hormigon');
    losa('hormigon', x0, a, w, b - a, FONDO, 1.6, c);
    losa('hormigon', x0 + 0.02, a, 0.05, b - a, 1.6, 2.6, c);
    losa('hormigon', x0 + w - 0.07, a, 0.05, b - a, 1.6, 2.6, c);
    for (let i = 0; i <= n; i++) losa('hormigon', x0 + w, a + i * h - 0.1, 0.42, 0.2, FONDO, 1.9, lin('#bdbab0'));
    for (let i = 2; i < 7; i++) {
      const [x, , z] = m3(x0 + 0.4, a + (i + 0.5) * h);
      k.caja(x, 1.6, z, 2.2, 3, 3, lin('#7d97a3'));
      k.caja(x, 4.6, z, 2.7, 0.18, 3.5, lin('#5c6a70'));
      const [u, , v] = m3(x0 + w + 0.05, a + (i + 0.5) * h);
      de('fierro').caja(u, -1.4, v, 0.16, 1.9, h * METROS * 0.62, lin('#50666f'));
    }
    gr.userData.salida = [2, 3, 4, 5, 6].map(i => m3(x0 + w + 0.2, a + (i + 0.5) * h, AGUA + 0.06));
    gr.userData.pasoSalida = h * METROS * 0.6;
  }
  // aeropuerto: pista, plataforma y sus marcas
  {
    const A = (k, x, y, w, d, z, c) => losa(k, x, y, w, d, z === undefined ? 0 : z, z === undefined ? C0 + 0.01 : z, c, 'aero');
    const hc = lin('#d6d5ce'),
      h = 0.045;
    A('asfalto', 40.2, 15.6, 58, 2.6);
    A('asfalto', 41, 18.2, 1.2, 1.4);
    A('asfalto', 40.2, 19.6, 2, 1.2);
    A('plataf', 35.2, 15.6, 5, 6, undefined, hc);
    A('plataf', 30.15, 18.52, 5.05, 0.55, undefined, hc);
    for (let x = 43.6; x < 96; x += 2.4) A('pintura', x, 16.875, 1.3, 0.05, h, bl);
    for (const y of [15.68, 18.09]) A('pintura', 40.4, y, 57.6, 0.03, h, bl);
    for (const x of [40.5, 97]) for (let i = 0; i < 8; i++) A('pintura', x, 15.86 + i * 0.28, 0.9, 0.12, h, bl);
    for (const x of [48, 88]) for (const y of [16.1, 17.4]) A('pintura', x, y, 1.6, 0.3, h, bl);
    for (const y of [17.2, 20.2]) {
      A('pintura', 36.1, y - 0.012, 4.1, 0.024, h, am);
      A('pintura', 36.1, y - 0.4, 0.024, 0.8, h, am);
    }
    A('pintura', 40.2, 20.188, 1.4, 0.024, h, am);
    A('pintura', 41.588, 17, 0.024, 3.2, h, am);
    for (const y of [18.56, 18.96]) A('pintura', 30.4, y, 4.8, 0.02, h, bl);
  }
  // estacionamientos, cementerio
  for (const [x, y, w, d, n] of [
    [11.7, 7.6, 3, 0.8, 6],
    [17.6, 12.95, 3.1, 0.5, 6]
  ]) {
    losa('asfalto', x, y, w, d, 0, C0);
    for (let i = 0; i < n; i++) losa('pintura', x + 0.06 + (i * w) / n, y + 0.04, 0.02, Math.min(0.5, d - 0.1), C1, C1, bl);
  }
  {
    const pd = de('piedra'),
      r = azar(8),
      c = lin('#d5d2c9');
    for (let i = 0; i < 12; i++) {
      const [x, , z] = m3(-0.22 + (i % 4) * 0.24, 5.15 + ((i / 4) | 0) * 0.62),
        a = (r() - 0.5) * 0.12;
      pd.caja(x, 0, z, 0.5, 0.08, 1.5, c, a);
      pd.caja(x, 0.08, z - 0.7, 0.09, 0.95, 0.09, c, a);
      pd.caja(x, 0.6, z - 0.7, 0.45, 0.09, 0.09, c, a);
    }
    const V = [
      [-0.42, 6.95],
      [-0.42, 4.85],
      [0.6, 4.85],
      [0.6, 6.95]
    ];
    for (let i = 0; i < 3; i++) muro(V[i], V[i + 1], 0.22, 0.9, lin('#d9d5c8'));
  }
  function muro(a, b, g, h, c, k = 'hormigon') {
    const p = m3(...a),
      q = m3(...b),
      L = Math.hypot(q[0] - p[0], q[2] - p[2]);
    de(k).caja((p[0] + q[0]) / 2, 0, (p[2] + q[2]) / 2, L + g, h, g, c, -Math.atan2(q[2] - p[2], q[0] - p[0]));
  }
  // la entrada del country: garita y barrera
  {
    const gx = CO[0] + 0.5,
      [x, , z] = m3(gx + 0.1, CAL - G(CAL, 6.4)),
      g = de('hormigon');
    g.caja(x, 0, z, 2.6, 2.6, 3, lin('#e9e2d2'));
    g.caja(x, 2.6, z, 3.4, 0.22, 3.8, lin('#4d5458'));
    de('vidrio').caja(x, 1.05, z + 1.52, 1.7, 1, 0.04);
    de('vidrio').caja(x - 1.32, 1.05, z, 0.04, 1, 2.1);
    const [u, , v] = m3(gx, CAL - G(CAL, 3.9)),
      [s, , t] = m3(gx, CAL + G(CAL, 3.3));
    de('fierro').caja(u, 0, v, 0.3, 1.1, 0.3, lin('#d9b23a'));
    for (let i = 0; i < 6; i++)
      de('fierro').caja(
        u + ((s - u) * (i + 0.5)) / 6,
        0.95,
        v + ((t - v) * (i + 0.5)) / 6,
        0.09,
        0.09,
        Math.abs(t - v) / 6,
        lin(i % 2 ? '#efece4' : '#b93a2c')
      );
  }
  // cercos de cada casa, alambrados del campo, bebederos y torres de la represa
  const seto = [],
    poste = [];
  {
    const [x, y, w, d] = CO,
      q = [
        [
          [x, CAL - 0.42],
          [x, y],
          [x + w, y],
          [x + w, y + d],
          [x, y + d],
          [x, CAL + 0.42]
        ]
      ];
    for (const l of q)
      for (let i = 0; i + 1 < l.length; i++) {
        const p = m3(...l[i]),
          s = m3(...l[i + 1]),
          n = Math.ceil(Math.hypot(s[0] - p[0], s[2] - p[2]) / 1.5);
        for (let j = 0; j < n; j++)
          seto.push([p[0] + ((s[0] - p[0]) * (j + 0.5)) / n, p[2] + ((s[2] - p[2]) * (j + 0.5)) / n, 1.7, 1.9, 1.1]);
      }
  }
  LOTS.forEach((l, k) => {
    const q = [
        [l.x - 0.04, l.y - 0.04],
        [l.x + l.w + 0.04, l.y - 0.04],
        [l.x + l.w + 0.04, l.y + l.d + 0.04],
        [l.x - 0.04, l.y + l.d + 0.04]
      ],
      f = de('alambre');
    for (let i = 0; i < 4; i++) {
      const a = m3(...q[i]),
        b = m3(...q[(i + 1) % 4]),
        n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 2.9);
      for (let j = 0; j < n; j++) poste.push([a[0] + ((b[0] - a[0]) * j) / n, a[2] + ((b[2] - a[2]) * j) / n, 1.25]);
      for (const y of [0.35, 0.72, 1.08]) {
        const c = lin('#8b8d8c');
        f.tubo([a[0], y, a[2]], [b[0], y, b[2]], 0.012, 0.012, 3, c, 0);
      }
    }
  });
  {
    const T0 = [
        [-11.3, 20.9],
        [-8.4, 20.6]
      ],
      f = de('fierro'),
      c = lin('#8c9396'),
      arr = T0.map(p => m3(...p));
    for (const [x, , z] of arr) {
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1]
      ])
        f.tubo([x + a * 1.1, 0, z + b * 1.1], [x + a * 0.22, 13, z + b * 0.22], 0.07, 0.05, 5, c, 0);
      for (let i = 0; i < 6; i++) {
        const y0 = i * 2.1,
          y1 = y0 + 2.1,
          w0 = 1.1 - y0 * 0.068,
          w1 = 1.1 - y1 * 0.068;
        for (const [a, b, d, e] of [
          [-1, -1, 1, -1],
          [1, -1, 1, 1],
          [1, 1, -1, 1],
          [-1, 1, -1, -1]
        ])
          f.tubo([x + a * w0, y0, z + b * w0], [x + d * w1, y1, z + e * w1], 0.03, 0.03, 4, c, 0);
      }
      for (const y of [10, 12]) f.caja(x, y, z, 5, 0.12, 0.16, c);
    }
    for (let i = 0; i + 1 < arr.length; i++)
      for (const [o, y] of [
        [-2.4, 9.8],
        [2.4, 9.8],
        [-2.4, 11.8],
        [2.4, 11.8]
      ])
        cable([arr[i][0] + o, y, arr[i][2]], [arr[i + 1][0] + o, y, arr[i + 1][2]], 1.1);
  }
  function cable(a, b, cae = 0.5) {
    const n = 8,
      f = de('alambre'),
      c = lin('#26292b');
    let p = a;
    for (let i = 1; i <= n; i++) {
      const t = i / n,
        q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * cae * t * (1 - t), a[2] + (b[2] - a[2]) * t];
      f.tubo(p, q, 0.016, 0.016, 3, c, 0);
      p = q;
    }
  }
  {
    const w = D.POSTES.map(p => m3(...p));
    for (const [x, , z] of w) de('madera').tubo([x, 0, z], [x, 7, z], 0.13, 0.09, 7, lin('#6d5138'));
    for (let i = 0; i + 1 < w.length; i++)
      for (const o of [0, 0.35]) cable([w[i][0], 6.8 - o, w[i][2]], [w[i + 1][0], 6.8 - o, w[i + 1][2]], 0.7);
  }

  const std = (o = {}) => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, ...o }),
    con = (t, f, o) => std({ map: t, normalMap: relieve(t, f), ...o });
  const olitas = tex.olas.clone();
  olitas.repeat.set(0.28, 0.28);
  Object.assign(mat, {
    asfalto: con(tex.asfalto, 1.6, { roughness: 0.92, color: 0xfff3e4 }),
    vereda: con(tex.vereda, 1.6, { roughness: 0.9 }),
    hormigon: con(tex.hormigon, 1.4, { roughness: 0.9 }),
    plataf: con(tex.plataf, 0.8, { roughness: 0.92 }),
    piedra: con(tex.hormigon, 2, { roughness: 0.8 }),
    pintura: std({ roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    cantero: std({ map: tex.cesped, roughness: 1, color: 0xc9bfa4 }),
    madera: std({ roughness: 0.75 }),
    fierro: std({ roughness: 0.5, metalness: 0.5 }),
    goma: std({ roughness: 0.95 }),
    alambre: std({ roughness: 0.6, metalness: 0.4 }),
    vidrio: std({ roughness: 0.08, metalness: 0.6, color: 0x4d6470 }),
    agua0: std({ roughness: 0.06, metalness: 0.1, color: 0x3d6664, normalMap: olitas, normalScale: new T.Vector2(0.16, 0.16) })
  });
  const desgaste = (m, a, b, c) => {
    m.onBeforeCompile = s => {
      s.uniforms.tR = { value: tex.manchas };
      s.vertexShader =
        'varying vec3 vWp;\n' +
        s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader =
        'uniform sampler2D tR;varying vec3 vWp;\n' +
        s.fragmentShader
          .replace(
            '#include <map_fragment>',
            `#include <map_fragment>\nvec2 gd=texture2D(tR,vWp.xz*.0093).rg,ge=texture2D(tR,vWp.zx*.041+.37).rg;float g1=gd.r*.6+ge.r*.4-.5,g2=smoothstep(.56,.80,ge.g*.6+gd.g*.4);diffuseColor.rgb*=1.+g1*${a.toFixed(2)};diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.80,.78,.74),g2*${b.toFixed(2)});`
          )
          .replace(
            '#include <roughnessmap_fragment>',
            `#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor-g1*${c.toFixed(2)}+g2*.05,.45,1.);`
          );
    };
    m.customProgramCacheKey = () => 'dg' + [a, b, c];
  }; // el uso: manchas grandes, parches más oscuros y partes más lisas, para que la calle no sea un gris parejo
  desgaste(mat.asfalto, 0.46, 0.55, 0.36);
  desgaste(mat.vereda, 0.26, 0.4, 0.18);
  desgaste(mat.hormigon, 0.24, 0.4, 0.18);
  desgaste(mat.plataf, 0.24, 0.35, 0.18);
  for (const [G, cu] of [
    [M, ''],
    [MP, 'plaza'],
    [MV, 'solo']
  ])
    for (const k in G) {
      const m = new T.Mesh(G[k].geo(), mat[k]);
      m.userData.cu = cu;
      if (cu === 'solo') m.visible = false;
      m.receiveShadow = true;
      m.castShadow = !['asfalto', 'vereda', 'plataf', 'pintura', 'cantero', 'agua0', 'alambre'].includes(k);
      m.name = k;
      m.renderOrder = ['asfalto', 'vereda', 'plataf', 'cantero', 'hormigon'].includes(k) ? 6 : k === 'pintura' ? 7 : 1;
      gr.add(m);
    }

  // ───── el río ─────
  const agua = new T.Mesh(
    (() => {
      const g = new T.PlaneGeometry(260 * METROS, 40 * METROS, 1, 1).rotateX(-Math.PI / 2);
      return g;
    })(),
    matAgua(tex)
  );
  {
    const [x, , z] = m3(38, 37);
    agua.position.set(x, AGUA, z + 20);
    agua.geometry = franja(-11.35, 118);
    agua.position.set(0, AGUA, 0);
  }
  const emb = new T.Mesh(franja(-190, -12.05), agua.material);
  emb.position.y = AGUA + 0.75;
  agua.receiveShadow = emb.receiveShadow = true;
  gr.add(agua, emb);
  function franja(x0, x1) {
    const p = [],
      ix = [],
      n = Math.ceil((x1 - x0) / 1.5);
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      p.push(...m3(x, orilla(x) - 0.4), ...m3(x, lejos(x) + (x < -60 || x > 90 ? 1 : 1.6)));
      if (i < n) {
        const a = i * 2;
        ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    return g;
  }
  const solo = v => {
    virgen = v;
    for (const o of gr.children)
      if (o.name !== 'terreno' && o !== agua && o !== emb && o.userData.cu !== 'plaza') o.visible = o.userData.cu === 'solo' ? v : !v;
    emb.position.y = AGUA + (v ? 0 : 0.75);
  };
  // ───── las calles: se hacen todas las que están abiertas (D.red) y se rehacen cuando se abre otra, porque en una manzana empezó a vivir alguien. Donde hay manzanas habitadas ya no hay quintas ─────
  const vias = () => {
    const R = D.red(),
      l = [],
      esY = q => D.YS.includes(q),
      esX = q => D.XS.includes(q);
    for (const x of R.XL) {
      const [n, s] = R.rx[x];
      l.push([x - 0.52, n - 0.52, x + 0.52, esY(s) ? s + 0.52 : s + 0.03]);
    }
    for (const y of R.YL) {
      const [w, t] = R.ry[y];
      l.push([w - 0.52, y - 0.52, esX(t) ? t + 0.52 : t, y + 0.52]);
    }
    l.push([-60, 8.74, R.ry[9][0], 9.26], [ESTE + 1, CAL - 0.4, 20.8 + D.QX, CAL + 0.4]);
    return l;
  }; // lo que ocupan, para que no les crezca pasto encima
  let hay = null,
    huellas = null,
    limpio = null;
  function crece() {
    const R = D.red(1);
    if (R.k === hay) return;
    hay = R.k;
    if (huellas) {
      gr.remove(huellas);
      huellas.traverse(o => o.geometry && o.geometry.dispose());
      huellas = null;
    }
    const c = afuera.image,
      g = c.getContext('2d');
    if (!limpio) {
      limpio = document.createElement('canvas');
      limpio.width = c.width;
      limpio.height = c.height;
      limpio.getContext('2d').drawImage(c, 0, 0);
    }
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(limpio, 0, 0);
    for (const q of R.ab) {
      const m = D.MANZ[q];
      g.clearRect((m.xw - 0.8 - LEJOS[0]) * 9, (m.N - 0.8 - LEJOS[1]) * 9, (m.xe - m.xw + 1.6) * 9, (m.S - m.N + 1.6) * 9);
    }
    g.restore();
    afuera.needsUpdate = true;
    const MB = {};
    MU = MB;
    calles(R);
    MU = M;
    huellas = new T.Group();
    for (const k in MB) {
      const o = new T.Mesh(MB[k].geo(), mat[k]);
      o.receiveShadow = true;
      o.castShadow = !['asfalto', 'vereda', 'pintura', 'cantero'].includes(k);
      o.name = k;
      o.renderOrder = ['asfalto', 'vereda', 'cantero', 'hormigon'].includes(k) ? 6 : k === 'pintura' ? 7 : 1;
      huellas.add(o);
    }
    huellas.visible = !virgen;
    gr.add(huellas);
  }
  return { vias, crece, grupo: gr, solo, mat, agua, emb, seto, poste, m3, enR, losa, pinta, fondoDe, texturas: tex };
}

function matAgua(tex) {
  // dos capas de olas que corren con la corriente, más clara y transparente cerca de la orilla
  const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1, metalness: 0, transparent: true, envMapIntensity: 1.15 }),
    u = (m.userData.u = { t: { value: 0 }, tO: { value: tex.olas }, tR: { value: tex.manchas } });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader =
      'varying vec3 vW;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader =
      'uniform float t;uniform sampler2D tO,tR;varying vec3 vW;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
      vec2 w=vW.xz;float dc=distance(vW,cameraPosition),q=texture2D(tR,w*.0025+vec2(-t*.0025,0.)).r,r=texture2D(tR,w*.0008).r;vec3 hondo=mix(vec3(.105,.135,.10),vec3(.17,.165,.105),r);diffuseColor.rgb=mix(hondo,hondo*1.35,q);diffuseColor.a=.93;`
        )
        .replace(
          '#include <normal_fragment_maps>',
          `{vec3 a=texture2D(tO,w/9.+vec2(-t*.045,t*.008)).xyz*2.-1.,b=texture2D(tO,w.yx/23.+vec2(t*.012,-t*.02)).xyz*2.-1.,c=texture2D(tO,w/71.+vec2(-t*.008,0.)).xyz*2.-1.;float k=mix(.34,.11,smoothstep(30.,420.,dc));vec2 n=(a.xy*.55+b.xy*.6+c.xy*.5)*k*(.6+.8*q);normal=normalize((viewMatrix*vec4(n.x,1.,n.y,0.)).xyz);}`
        );
  };
  m.customProgramCacheKey = () => 'rio3';
  return m;
}
