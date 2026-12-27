/* Economía Espejo en 3D · Las casas y los edificios por dentro.
   No decide nada: lee de `Interior.vivos3()` la planta, quién está, qué hace cada uno y qué luces hay prendidas.
   Las paredes que quedan entre la cámara y el ambiente se bajan solas; al acercarse hasta estar adentro, vuelven a su alto y aparece el techo.
   El sol entra por las ventanas de verdad: el techo y las paredes bajas igual dan sombra. */
import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { acota, lin, mezcla, suave } from './util.js';
import { MAXL, MAXV, UNIFORMES, habita, materialesDeCasa } from './pisos.js';
import { MUEBLES, RED, despensa, firmaDespensa, firmaSuper, respaldo, silla, taller, tono } from './muebles.js';

const PI = Math.PI,
  S = Math.sin,
  C = Math.cos,
  GR = 0.14,
  h01 = (a, b = 0) => {
    const x = S(a * 127.1 + b * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
const COSA = [
  '#d9a45b',
  '#efe7d2',
  '#f2efe6',
  '#e8c24c',
  '#b98a55',
  '#c77b3c',
  '#c9442f',
  '#e0862e',
  '#5f9a45',
  '#b8433a',
  '#e6b8a0',
  '#f3ead9',
  '#f4f6f8',
  '#f0cf5a',
  '#e9b93a',
  '#ffffff',
  '#3f8b45',
  '#6b2f45',
  '#4f8fc4',
  '#dfe6ea'
];
COSA[4] = '#b08d5c';
COSA[5] = '#c98a4a';
COSA[6] = '#c9442f';
COSA[8] = '#e88a2c';

export async function adentro(ren, X, G, CI, sobre, aire, VE) {
  const esc = new T.Scene(),
    cam = new T.PerspectiveCamera(34, 1, 0.1, 900),
    M = await materialesDeCasa(aire, Math.min(8, ren.capabilities.getMaxAnisotropy()));
  const Pb = window.Pueblo,
    In = window.Interior;
  {
    const pm = new T.PMREMGenerator(ren),
      r = new RoomEnvironment();
    esc.environment = pm.fromScene(r, 0.03).texture;
    r.dispose && r.dispose();
    pm.dispose();
  }
  await aire();
  const sol = new T.DirectionalLight(0xffffff, 3);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  sol.shadow.bias = -0.0004;
  sol.shadow.normalBias = 0.018;
  sol.shadow.radius = 2.6;
  esc.add(sol, sol.target);
  const domo = new T.Mesh(CI.domo.geometry, CI.domo.material);
  domo.frustumCulled = false;
  domo.renderOrder = 12;
  esc.add(domo);
  M.llama = new T.MeshBasicMaterial({ vertexColors: true });
  M.llama.color.setScalar(3.2);
  const tapa = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide });
  // el pasto de afuera, que se pierde en el aire
  const uF = { value: new T.Color() };
  {
    const a = M.pasto.onBeforeCompile;
    M.pasto.onBeforeCompile = function (s, r) {
      a.call(this, s, r);
      s.uniforms.uF = uF;
      s.uniforms.uR = uR;
      s.fragmentShader =
        'uniform vec3 uF;uniform vec4 uR;' +
        s.fragmentShader
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
      {vec3 w=(cMa*vec4(-vViewPosition,1.)).xyz;vec2 p=w.xz;float n=0.,a=.5;vec2 q=p*1.7;for(int i=0;i<5;i++){vec2 f=fract(q),g=floor(q);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(g,vec2(127.1,311.7)),dot(g+vec2(1,0),vec2(127.1,311.7)),dot(g+vec2(0,1),vec2(127.1,311.7)),dot(g+vec2(1,1),vec2(127.1,311.7))))*43758.5453);n+=a*mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);a*=.5;q=q*2.1+3.7;}diffuseColor.rgb=mix(vec3(.050,.085,.022),vec3(.155,.200,.062),n)*(.8+.4*fract(sin(dot(floor(p*60.),vec2(12.9,78.2)))*43758.5));}`
          )
          .replace(
            '#include <opaque_fragment>',
            `#include <opaque_fragment>
      {vec3 w=(cMa*vec4(-vViewPosition,1.)).xyz;float d=length(max(abs(w.xz-uR.xy)-uR.zw,0.));gl_FragColor.rgb=mix(gl_FragColor.rgb,uF,smoothstep(3.,26.,d));}`
          );
    };
  }
  const uR = { value: new T.Vector4(5, 4, 5, 4) },
    pasto = new T.Mesh(new T.CircleGeometry(420, 48).rotateX(-PI / 2), M.pasto);
  pasto.geometry.setAttribute(
    'color',
    new T.Float32BufferAttribute(new Float32Array(pasto.geometry.attributes.position.count * 3).fill(1), 3)
  );
  pasto.receiveShadow = true;
  pasto.position.y = -0.13;
  esc.add(pasto);

  // ───── pantallas y objetos sueltos ─────
  const uT = { value: 0 },
    mTele = new T.ShaderMaterial({
      uniforms: { t: uT, on: { value: 0 } },
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 v;uniform float t,on;float h(float n){return fract(sin(n*91.7)*4375.5);}
    void main(){float e=floor(t/3.4),f=fract(t/3.4),a=h(e),b=h(e+3.3);vec2 p=v+vec2((f-.5)*.06*(a-.5),0.);vec3 cie=mix(vec3(.25,.45,.85),vec3(.95,.55,.30),step(.6,a)),s=mix(cie*1.1,cie*.55+.35,p.y);float mo=.42+.10*sin(p.x*7.+e*2.)+.05*sin(p.x*17.+e);vec3 c=mix(mix(vec3(.12,.30,.12),vec3(.42,.36,.20),b)*(.5+p.y),s,smoothstep(mo-.01,mo+.01,p.y));
    if(b>.45){float x=(p.x-.35-.3*a)*1.75,cab=length(vec2(x,p.y-.62))-.12,cu=max(abs(x)-.20-.05*(.45-p.y),p.y-.46);c=mix(c,mix(vec3(.75,.52,.38),vec3(.42,.27,.18),a),smoothstep(.006,-.006,cab));c=mix(c,vec3(.2+.6*a,.25,.55*b),smoothstep(.006,-.006,cu));c=mix(c,vec3(.10,.06,.04),smoothstep(.006,-.006,max(cab,.68-p.y)));}
    if(a<.3)c=mix(c,vec3(.75,.12,.10),step(p.y,.16)*step(.05,p.y));vec3 ap=vec3(.012)+.03*pow(max(0.,1.-length(v-vec2(.8,.9))),3.);gl_FragColor=vec4(mix(ap,c*1.5,on),1.);}`
    });
  const mPan = on =>
      new T.ShaderMaterial({
        uniforms: {},
        vertexShader: mTele.vertexShader,
        fragmentShader: on
          ? 'varying vec2 v;void main(){vec2 p=v;vec3 c=vec3(.80,.85,.90);c=mix(c,vec3(.14,.30,.52),step(.90,p.y));c=mix(c,vec3(.92,.94,.96),step(.05,p.x)*step(p.x,.95)*step(.06,p.y)*step(p.y,.85));float f=floor(p.y*22.),l=fract(sin(f*7.3)*99.);c=mix(c,vec3(.32,.38,.45),step(.28,p.x)*step(p.x,.34+l*.5)*step(.4,fract(p.y*22.))*step(p.y,.80)*step(.10,p.y));c=mix(c,vec3(.55,.70,.82),step(.07,p.x)*step(p.x,.22)*step(.12,p.y)*step(p.y,.80));gl_FragColor=vec4(c*.95,1.);}'
          : 'varying vec2 v;void main(){gl_FragColor=vec4(vec3(.010,.012,.014)+.03*pow(max(0.,1.-length(v-vec2(.8,.9))),3.),1.);}'
      }),
    pOn = mPan(1),
    pOff = mPan(0);
  const suelto = f => {
    const t = taller();
    f(t);
    const g = new T.Group();
    for (const n in t.J) {
      const m = new T.Mesh(t.J[n].geo(), M[n]);
      m.castShadow = n !== 'vidrio' && n !== 'llama';
      m.receiveShadow = true;
      m.matrixAutoUpdate = true;
      g.add(m);
    }
    return g;
  };
  const comida = ['#a5512b', '#cfa93f', '#6f8c3a'],
    OBJ = {
      mate: () =>
        suelto(t => {
          t.to(
            'mueble',
            0,
            0,
            -0.045,
            [
              [0.0001, 0],
              [0.022, 0.002],
              [0.036, 0.02],
              [0.04, 0.045],
              [0.034, 0.072],
              [0.027, 0.082],
              [0.024, 0.082],
              [0.0001, 0.076]
            ],
            '#6b3a20',
            18
          );
          t.to(
            'metal',
            0,
            0,
            0.032,
            [
              [0.027, 0],
              [0.03, 0.003],
              [0.029, 0.008],
              [0.024, 0.008]
            ],
            '#d5dadb',
            18
          );
          t.ca(
            'metal',
            [
              [0, 0, 0.02],
              [0.004, 0, 0.07],
              [0.02, 0, 0.12]
            ],
            0.0032,
            '#d5dadb',
            6
          );
        }),
      pocillo: () =>
        suelto(t => {
          t.to(
            'brillo',
            0,
            0,
            -0.03,
            [
              [0.0001, 0],
              [0.024, 0],
              [0.038, 0.03],
              [0.041, 0.065],
              [0.038, 0.065],
              [0.034, 0.03],
              [0.0001, 0.015]
            ],
            '#f7f6f2',
            18
          );
          t.to(
            'brillo',
            0,
            0,
            0.02,
            [
              [0.0355, 0.004],
              [0.0001, 0.004]
            ],
            '#3a2114',
            14
          );
        }),
      libro: i =>
        suelto(t => {
          const c = ['#8f3a32', '#35607a', '#4f6e47', '#69507a'][i % 4];
          for (const s of [-1, 1]) {
            t.bo('papel', s > 0 ? 0.002 : -0.142, -0.1, 0, 0.14, 0.2, 0.004, c, 0.001);
            t.bo('papel', s > 0 ? 0.003 : -0.133, -0.095, 0.004, 0.13, 0.19, 0.012, '#f4efe0', 0.004);
            for (let l = 0; l < 9; l++)
              t.bo('papel', s > 0 ? 0.018 : -0.118, -0.075 + l * 0.017, 0.0155, 0.095 - h01(l, i) * 0.02, 0.004, 0.0012, '#8d8778', 0.0003);
          }
        }),
      celu: () =>
        suelto(t => {
          t.bo('liso', -0.036, -0.074, 0, 0.072, 0.148, 0.008, '#23282c', 0.006);
          t.bo('liso', -0.032, -0.066, 0.008, 0.064, 0.132, 0.0012, '#9fc4d8', 0.003);
        }),
      cepillo: () =>
        suelto(t => {
          t.pal('liso', [-0.1, 0, 0], [0.055, 0, 0], 0.0045, '#3f8fb5');
          t.bo('liso', 0.03, -0.005, 0.003, 0.025, 0.01, 0.012, '#f4f6f6', 0.002);
        }),
      bolsa: () =>
        suelto(t => {
          t.co('papel', -0.15, -0.09, -0.4, 0.3, 0.18, 0.32, '#ece6d8', 0.05, 0.015, 6);
          t.ca(
            'papel',
            [
              [-0.08, 0, -0.1],
              [-0.05, 0, -0.01],
              [0.05, 0, -0.01],
              [0.08, 0, -0.1]
            ],
            0.006,
            '#ece6d8'
          );
          t.co('pelo', -0.1, -0.05, -0.13, 0.07, 0.07, 0.2, '#c08a48', 0.03, 0.005, 5);
          t.to(
            'hoja',
            0.06,
            0,
            -0.12,
            [
              [0.0001, 0],
              [0.05, 0.03],
              [0.06, 0.08],
              [0.0001, 0.13]
            ],
            '#6f9f49',
            9
          );
        }),
      plato: i =>
        suelto(t => {
          t.to(
            'brillo',
            0,
            0,
            0.001,
            [
              [0.0001, 0],
              [0.07, 0],
              [0.075, 0.004],
              [0.125, 0.018],
              [0.128, 0.021],
              [0.122, 0.021],
              [0.075, 0.009],
              [0.0001, 0.008]
            ],
            '#f6f5f0',
            30
          );
          t.co('liso', -0.055, -0.045, 0.008, 0.075, 0.085, 0.03, comida[i % 3], 0.018, 0.01, 5);
          t.co('liso', 0.005, -0.05, 0.008, 0.055, 0.06, 0.024, comida[(i + 2) % 3], 0.014, 0.008, 5);
          t.co('liso', 0.0, 0.012, 0.008, 0.06, 0.045, 0.022, '#e6dcc0', 0.013, 0.008, 5);
          t.bo('metal', -0.165, -0.09, 0.001, 0.014, 0.18, 0.003, '#d5dadb', 0.001);
          t.bo('metal', 0.15, -0.09, 0.001, 0.014, 0.18, 0.003, '#d5dadb', 0.001);
          t.to(
            'vidrio',
            0.2,
            0.09,
            0.001,
            [
              [0.0001, 0.003],
              [0.027, 0.003],
              [0.033, 0.1],
              [0.031, 0.1],
              [0.026, 0.008],
              [0.0001, 0.008]
            ],
            '#d6ecf2',
            16
          );
          t.to(
            'brillo',
            0.2,
            0.09,
            0.009,
            [
              [0.028, 0.055],
              [0.0001, 0.055]
            ],
            '#c9dfe6',
            14
          );
        }),
      hojas: () =>
        suelto(t => {
          t.bo('papel', -0.15, -0.1, 0.001, 0.21, 0.29, 0.003, '#fbf9f1', 0.001, 0.08);
          t.bo('papel', 0.02, -0.12, 0.001, 0.16, 0.22, 0.012, '#3f6fa5', 0.003, -0.12);
          for (let l = 0; l < 8; l++) t.bo('papel', -0.12, -0.07 + l * 0.028, 0.0042, 0.13, 0.003, 0.0006, '#6d7782', 0.0002, 0.08);
          t.pal('liso', [-0.02, 0.04, 0.008], [0.06, 0.13, 0.008], 0.004, '#d9a432');
        }),
      guitarra: () =>
        suelto(t => {
          const c = '#b5712f';
          t.co('brillo', -0.27, -0.045, -0.17, 0.34, 0.09, 0.34, c, 0.13, 0.0, 7);
          t.co('brillo', -0.02, -0.045, -0.13, 0.26, 0.09, 0.26, c, 0.1, 0.0, 7);
          t.pal('negro', [0.045, 0.046, 0], [0.045, 0.048, 0], 0.045, '#1b1512', 0.045, 20);
          t.bo('mueble', 0.2, 0.03, -0.024, 0.44, 0.022, 0.048, '#4a2c1a', 0.004);
          t.bo('mueble', 0.63, 0.022, -0.034, 0.14, 0.02, 0.068, '#6b3f22', 0.005);
          t.bo('mueble', -0.14, 0.046, -0.05, 0.025, 0.01, 0.1, '#3a2216', 0.003);
          for (let i = 0; i < 6; i++)
            t.pal('metal', [-0.13, 0.057, -0.018 + i * 0.0072], [0.64, 0.055, -0.018 + i * 0.0072], 0.0009, '#d9dcdb', 0.0009, 4);
        }),
      tejido: i =>
        suelto(t => {
          const c = ['#b5553f', '#4d7a96', '#7d9a58', '#c79a3f'][i % 4];
          t.bo('pano', -0.085, -0.012, -0.2, 0.17, 0.014, 0.19, c, 0.006);
          for (let l = 0; l < 7; l++) t.bo('pano', -0.083, 0.001, -0.19 + l * 0.026, 0.166, 0.004, 0.012, c, 0.002);
          t.pal('metal', [-0.15, 0.02, 0.05], [0.05, 0, -0.02], 0.0035, '#cfd4d6');
          t.pal('metal', [0.15, 0.02, 0.05], [-0.05, 0, -0.02], 0.0035, '#cfd4d6');
        }),
      regadera: () =>
        suelto(t => {
          t.to(
            'metal',
            0,
            0.1,
            -0.2,
            [
              [0.0001, 0],
              [0.075, 0],
              [0.08, 0.01],
              [0.08, 0.15],
              [0.074, 0.16],
              [0.066, 0.16],
              [0.0001, 0.15]
            ],
            '#5d8a6a',
            22
          );
          t.ca(
            'metal',
            [
              [0, 0.17, -0.17],
              [0, 0.27, -0.12],
              [0, 0.36, -0.04]
            ],
            0.011,
            '#5d8a6a'
          );
          t.to(
            'metal',
            0,
            0.37,
            -0.045,
            [
              [0.0001, 0],
              [0.012, 0],
              [0.034, 0.02],
              [0.0001, 0.024]
            ],
            '#547f61',
            14
          );
          t.ca(
            'metal',
            [
              [0, 0.03, -0.08],
              [0, 0, 0],
              [0, 0.09, 0.02],
              [0, 0.15, -0.06]
            ],
            0.008,
            '#547f61'
          );
          for (let i = 0; i < 6; i++)
            t.pal(
              'vidrio',
              [(h01(i, 2) - 0.5) * 0.04, 0.385, -0.05],
              [(h01(i, 3) - 0.5) * 0.1, 0.44 + h01(i, 4) * 0.06, -0.3 - h01(i, 5) * 0.08],
              0.0022,
              '#bfe0f0',
              0.0022,
              5
            );
        }),
      arreglo: () =>
        suelto(t => {
          t.bo('mueble', -0.1, -0.07, 0.001, 0.16, 0.12, 0.09, '#b98a55', 0.005, 0.2);
          t.bo('mueble', -0.085, -0.055, 0.085, 0.13, 0.09, 0.012, '#8a6142', 0.004, 0.2);
          t.pal('liso', [0.11, -0.05, 0.014], [0.14, 0.03, 0.014], 0.012, '#c9442f', 0.012, 8);
          t.pal('metal', [0.14, 0.03, 0.014], [0.165, 0.1, 0.014], 0.004, '#cfd4d6');
          for (let i = 0; i < 4; i++)
            t.pal('metal', [0.08 + i * 0.025, 0.13, 0.002], [0.08 + i * 0.025, 0.13, 0.01], 0.006, '#b9bfc2', 0.006, 8);
        }),
      termo: () =>
        suelto(t => {
          t.to(
            'metal',
            0,
            0,
            0.001,
            [
              [0.0001, 0],
              [0.046, 0],
              [0.05, 0.008],
              [0.05, 0.21],
              [0.044, 0.235],
              [0.03, 0.25],
              [0.0001, 0.25]
            ],
            '#9fa8ab',
            22
          );
          t.to(
            'negro',
            0,
            0,
            0.245,
            [
              [0.03, 0],
              [0.032, 0.01],
              [0.032, 0.05],
              [0.026, 0.058],
              [0.0001, 0.058]
            ],
            '#22272a',
            18
          );
        }),
      juego: () =>
        suelto(t => {
          [
            ['#c9442f', -0.12, 0.02, 0],
            ['#3f78b5', 0.02, 0.06, 0],
            ['#e0ae35', -0.04, -0.08, 0],
            ['#5f9a45', -0.05, 0.0, 0.062],
            ['#c9442f', 0.13, -0.06, 0]
          ].forEach(([c, x, y, z], i) => t.bo('liso', x, y, z + 0.001, 0.062, 0.062, 0.06, c, 0.006, i * 0.5));
          t.bo('liso', 0.08, 0.1, 0.018, 0.15, 0.07, 0.035, '#3f78b5', 0.012, 0.4);
          t.bo('liso', 0.11, 0.11, 0.05, 0.07, 0.06, 0.03, '#dfe6ea', 0.01, 0.4);
          for (const [x, y] of [
            [0.09, 0.09],
            [0.2, 0.05],
            [0.12, 0.18],
            [0.24, 0.135]
          ])
            t.pal('negro', [x, y - 0.008, 0.018], [x, y + 0.008, 0.018], 0.018, '#1d2022', 0.018, 12);
        })
    };
  const BOL = {},
    usa = {},
    saca = (n, i = 0) => {
      const l = BOL[n] || (BOL[n] = []),
        k = (usa[n] = usa[n] || 0);
      usa[n]++;
      if (!l[k]) {
        l[k] = OBJ[n](i || k);
        esc.add(l[k]);
      }
      l[k].visible = true;
      return l[k];
    };
  await aire();
  const humoT = (() => {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const x = c.getContext('2d'),
        g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,.55)');
      g.addColorStop(0.5, 'rgba(255,255,255,.18)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, 64, 64);
      return new T.CanvasTexture(c);
    })(),
    humo = Array.from({ length: 7 }, () => {
      const s = new T.Sprite(new T.SpriteMaterial({ map: humoT, transparent: true, depthWrite: false, opacity: 0 }));
      s.visible = false;
      esc.add(s);
      return s;
    });

  // ───── la casa: se arma al entrar y cada vez que cambia la planta ─────
  let P = null,
    K = null,
    ob = { x: 0, y: 0.5, z: 0, r: 14, a: 0.62, e: 0.74 },
    cu = { ...ob },
    fit = 14,
    tR = 0,
    gris = 0;
  const suelta = () => {
    if (!K) return;
    K.raiz.traverse(o => {
      if (o.geometry && !o.userData.fija) o.geometry.dispose();
    });
    K.lums.forEach(m => m.dispose());
    esc.remove(K.raiz);
    K = null;
  };
  const malla = (t, padre, sombra = true) => {
    for (const n in t.J) {
      const m = new T.Mesh(t.J[n].geo(), M[n]);
      m.name = n;
      m.castShadow = sombra && !/vidrio|llama/.test(n);
      m.receiveShadow = n !== 'llama';
      if (n === 'vidrio') m.renderOrder = 5;
      padre.add(m);
    }
    return padre;
  };
  function arma(v) {
    suelta();
    const p = (P = v.planta),
      raiz = new T.Group(),
      H = p.H || 2.55,
      W = v.W,
      An = p.An,
      D = p.D,
      ed = !!p.ed,
      villa = !ed && p.niv === 0;
    esc.add(raiz);
    K = { raiz, p, H, autos: [], lums: [], pan: [], des: null, sillas: [], fraz: [], muros: [], tele: null, llama: null, alac: null };
    const grupo = (pa = raiz) => {
      const g = new T.Group();
      pa.add(g);
      return g;
    };
    // pisos
    const F = taller();
    p.salas.forEach(r => {
      const mat = villa
          ? 'cemento'
          : r.t === 'bano' || r.t === 'cocina'
            ? 'ceramica'
            : r.t === 'local'
              ? /^#[ab]/.test(r.col[0])
                ? 'cemento'
                : 'ceramica'
              : 'parquet',
        c = villa
          ? '#b3aa9b'
          : r.t === 'bano'
            ? '#cfdcdc'
            : r.t === 'cocina'
              ? '#e2d6bf'
              : r.t === 'local'
                ? r.col[0]
                : r.t === 'cuarto'
                  ? '#c99a6c'
                  : p.niv === 2
                    ? '#d0a878'
                    : '#bd8c5e',
        q = [
          [r.x0, r.y1, 0],
          [r.x1, r.y1, 0],
          [r.x1, r.y0, 0],
          [r.x0, r.y0, 0]
        ];
      F.po(
        mat,
        q,
        tono(c, 1),
        q.map(z => [z[0], z[1]])
      );
    });
    F.bo('cemento', -GR, -GR, -0.5, An + 2 * GR, D + 2 * GR, 0.497, '#a59d92', 0.004);
    const xe = p.entrada[0];
    F.bo('cemento', xe - 0.75, D + GR, -0.5, 1.5, 0.9, 0.44, '#b3aca0', 0.01);
    F.bo('pelo', xe - 0.42, D - 0.55, 0.001, 0.84, 0.44, 0.016, '#6a5138', 0.004);
    malla(F, grupo(), false);
    // ventanas y puerta: agujeros en las paredes. Lado: 0 fondo, 1 izquierda, 2 frente, 3 derecha
    const an = p.niv === 2 ? 1.5 : p.niv ? 1.1 : 0.75,
      al = p.niv ? 1.05 : 0.7,
      ven = p.ven.map(([t, m]) => ({ l: t, m, an, z: 1.12, al })),
      rs = p.salas.at(-1),
      pu = { l: 2, m: xe, an: ed ? 1.8 : 0.92, z: 0, al: 2.08, pu: 1 };
    if (ed) {
      const n = Math.max(1, Math.floor(An / 3.4));
      for (let i = 0; i < n; i++) {
        const m = (An * (i + 0.5)) / n;
        if (Math.abs(m - xe) > 1.9) ven.push({ l: 2, m, an: 2, z: 0.7, al: 1.6 });
      }
      ven.push({ l: 3, m: D * 0.3, an: 1.6, z: 1, al: 1.2 }, { l: 3, m: D * 0.72, an: 1.6, z: 1, al: 1.2 });
      if (p.ed === 'iglesia') for (const m of [4.4, 6.8, 9.2]) ven.push({ l: 1, m, an: 0.9, z: 1.35, al: 1.5, vit: 1 });
    } else {
      const m = xe > An / 2 ? (rs.x0 + xe) / 2 - 0.4 : (xe + An) / 2 + 0.2;
      if (m - an / 2 > 0.3 && m + an / 2 < An - 0.3 && Math.abs(m - xe) > an / 2 + 0.6) ven.push({ l: 2, m, an, z: 1.12, al });
      ven.push({ l: 3, m: (p.yi + D) / 2, an, z: 1.12, al });
    }
    const sala = (x, y) => {
        const i = p.salas.findIndex(r => x >= r.x0 && x < r.x1 && y >= r.y0 && y < r.y1);
        return i < 0 ? p.salas.length - 1 : i;
      },
      pinta = r =>
        r.t === 'bano' && p.niv
          ? '#d3e1e2'
          : r.t === 'cocina' && p.niv
            ? '#eee7d6'
            : p.niv && !ed && r.t === 'cuarto'
              ? ['#dbe3e8', '#eadaca', '#d8e3d2'][p.salas.indexOf(r) % 3]
              : p.pared,
      matP = villa ? 'tablas' : 'pared';
    const caja = (t, l, a, b, z0, z1, mat, c, g0 = 0, g1 = GR) => {
      if (b - a < 0.004 || z1 - z0 < 0.004) return;
      const k = t.b(mat),
        w = b - a,
        m = (a + b) / 2,
        e = (g0 + g1) / 2,
        q = g1 - g0;
      if (l === 0) k.caja(m, z0, -e, w, z1 - z0, q, c);
      else if (l === 1) k.caja(-e, z0, m, q, z1 - z0, w, c);
      else if (l === 2) k.caja(m, z0, D + e, w, z1 - z0, q, c);
      else k.caja(An + e, z0, m, q, z1 - z0, w, c);
    }; // g: cuánto se aleja hacia afuera; negativo es hacia adentro
    const solo = new T.Group(),
      tS = taller();
    raiz.add(solo);
    const decoF = taller(),
      decoI = taller(),
      kx = decoI,
      ky = decoF;
    for (let l = 0; l < 4; l++) {
      const L = l % 2 ? D : An,
        alta = taller(),
        baja = taller(),
        hu = [...ven, pu].filter(v => v.l === l),
        cor = [0, L];
      p.salas.forEach(r => {
        const [a, b, t] =
          l % 2 ? [r.y0, r.y1, l === 1 ? r.x0 < 0.01 : r.x1 > An - 0.01] : [r.x0, r.x1, l === 0 ? r.y0 < 0.01 : r.y1 > D - 0.01];
        if (t) cor.push(a, b);
      });
      hu.forEach(v => cor.push(v.m - v.an / 2, v.m + v.an / 2));
      cor.sort((a, b) => a - b);
      for (let i = 0; i < cor.length - 1; i++) {
        const a = cor[i],
          b = cor[i + 1],
          m = (a + b) / 2;
        if (b - a < 0.01) continue;
        const r = p.salas[l === 0 ? sala(m, 0.1) : l === 1 ? sala(0.1, m) : l === 2 ? sala(m, D - 0.1) : sala(An - 0.1, m)],
          c = lin(pinta(r)),
          v = hu.find(v => m > v.m - v.an / 2 && m < v.m + v.an / 2),
          a1 = i ? a : a - GR * (l % 2 ? 0 : 1),
          b1 = i < cor.length - 2 ? b : b + GR * (l % 2 ? 0 : 1);
        const tr = v
          ? [
              [0, v.z],
              [v.z + v.al, H]
            ]
          : [[0, H]];
        for (const [z0, z1] of tr) {
          caja(alta, l, a1, b1, z0, z1, matP, c);
          caja(tS, l, a1, b1, z0, z1, 'liso', c);
        }
        if (!(v && v.pu)) {
          caja(baja, l, a1, b1, 0, 0.12, matP, c);
          caja(baja, l, a1, b1, 0.12, 0.128, 'liso', lin('#efe9de'));
        }
        if (!(v && v.pu) && (p.niv || ed)) for (const t of [alta, baja]) caja(t, l, a, b, 0, 0.09, 'liso', lin('#f1ede4'), -0.014, 0);
        if (r.t === 'bano' && p.niv && !v) caja(alta, l, a, b, 0.09, 1.2, 'azulejo', lin('#dce9ea'), -0.008, 0);
      }
      for (const v of hu) {
        const a = v.m - v.an / 2,
          b = v.m + v.an / 2,
          z0 = v.z,
          z1 = v.z + v.al,
          w = lin(villa ? '#8a7558' : ed ? '#4a5256' : '#f4f1ea'),
          t = alta;
        if (v.pu) {
          for (const [q, r] of [
            [a, a + 0.05],
            [b - 0.05, b]
          ])
            caja(t, l, q, r, 0, z1, 'liso', w, -0.02, GR + 0.01);
          caja(t, l, a, b, z1 - 0.05, z1, 'liso', w, -0.02, GR + 0.01);
          if (ed) {
            caja(t, l, a + 0.05, b - 0.05, 0.01, z1 - 0.05, 'vidrio', lin('#cfe3e8'), 0.06, 0.072);
            caja(t, l, v.m - 0.025, v.m + 0.025, 0, z1 - 0.05, 'liso', w, 0.04, 0.09);
          } else {
            caja(t, l, a + 0.05, b - 0.05, 0.01, z1 - 0.05, 'mueble', lin(p.mad), 0.04, 0.085);
            for (const [q, r] of [
              [0.15, 0.95],
              [1.1, 1.85]
            ])
              caja(t, l, a + 0.17, b - 0.17, q, r, 'mueble', tono(p.mad, 1.15), 0.03, 0.05);
            t.ci('metal', b - 0.13, D + 0.012, 0.98, 1.02, 0.018, 0.018, '#d0b25e');
          }
          continue;
        }
        for (const [q, r, y0, y1] of [
          [a, b, z0, z0 + 0.05],
          [a, b, z1 - 0.05, z1],
          [a, a + 0.05, z0, z1],
          [b - 0.05, b, z0, z1],
          [v.m - 0.02, v.m + 0.02, z0, z1],
          [a, b, z0 + v.al * 0.5 - 0.015, z0 + v.al * 0.5 + 0.015]
        ])
          caja(t, l, q, r, y0, y1, 'liso', w, 0.045, 0.095);
        caja(t, l, a - 0.07, a, z0 - 0.07, z1 + 0.07, 'liso', w, -0.014, 0);
        caja(t, l, b, b + 0.07, z0 - 0.07, z1 + 0.07, 'liso', w, -0.014, 0);
        caja(t, l, a, b, z1, z1 + 0.07, 'liso', w, -0.014, 0);
        caja(t, l, a - 0.1, b + 0.1, z0 - 0.04, z0, 'liso', w, -0.05, 0.02);
        if (v.vit) {
          const co = ['#c9543f', '#3f78a8', '#e0b440', '#4c9468', '#8a5aa0', '#d98a3a'];
          for (let i = 0; i < 3; i++)
            for (let j = 0; j < 5; j++)
              caja(
                t,
                l,
                a + 0.05 + (i * (v.an - 0.1)) / 3,
                a + 0.05 + ((i + 1) * (v.an - 0.1)) / 3,
                z0 + 0.05 + (j * (v.al - 0.1)) / 5,
                z0 + 0.05 + ((j + 1) * (v.al - 0.1)) / 5,
                'vitro',
                lin(co[(i * 2 + j + Math.round(v.m)) % 6]),
                0.06,
                0.07
              );
        } else caja(t, l, a + 0.05, b - 0.05, z0 + 0.05, z1 - 0.05, 'vidrio', lin('#cfe6ee'), 0.066, 0.072);
        const r = p.salas[l === 0 ? sala(v.m, 0.1) : l === 1 ? sala(0.1, v.m) : p.salas.length - 1];
        if (p.niv && !ed && r.t !== 'cocina') {
          const cc = lin(['#b9634f', '#6388a0', '#cdb27c'][p.salas.indexOf(r) % 3]),
            kc = t.b('cortina'),
            y1 = z1 + 0.16,
            y0 = r.t === 'bano' ? z0 - 0.1 : z0 - 0.22;
          const pt = (u, z, n) => (l === 0 ? [u, z, n] : l === 1 ? [n, z, u] : l === 2 ? [u, z, D - n] : [An - n, z, u]);
          for (const s of [-1, 1]) {
            const u0 = s < 0 ? a - 0.2 : b + 0.2,
              u1 = s < 0 ? a + v.an * 0.14 : b - v.an * 0.14,
              N = 22;
            for (let i = 0; i < N; i++) {
              const q = j => {
                  const e = j / N;
                  return [mezcla(u0, u1, e), 0.092 + S(e * 34 + v.m) * 0.02];
                },
                [ua, na] = q(i),
                [ub, nb] = q(i + 1),
                f = z => (z - y0) / (y1 - y0),
                ab = z => 1 + (1 - f(z)) * 0.35,
                so = 0.82 + 0.22 * (0.5 + 0.5 * C(((i + 0.5) / N) * 34 + v.m));
              const A = pt(ua, y0, 0.092 + (na - 0.092) * ab(y0)),
                B = pt(ub, y0, 0.092 + (nb - 0.092) * ab(y0)),
                CC = pt(ub, y1, nb),
                DD = pt(ua, y1, na);
              kc.cara(
                A,
                B,
                CC,
                DD,
                cc.map(z => z * so)
              );
            }
          }
          const e0 = pt(a - 0.26, y1 + 0.015, 0.092),
            e1 = pt(b + 0.26, y1 + 0.015, 0.092);
          t.b('metal').tubo(e0, e1, 0.011, 0.011, 10, lin('#a88a52'));
          for (const e of [e0, e1])
            t.b('metal').tubo(
              [e[0] - 0.02 * (l % 2 ? 0 : 1), e[1], e[2] - 0.02 * (l % 2)],
              [e[0] + 0.02 * (l % 2 ? 0 : 1), e[1], e[2] + 0.02 * (l % 2)],
              0.02,
              0.02,
              10,
              lin('#a88a52')
            );
        }
      }
      const gA = grupo(),
        gB = grupo();
      malla(alta, gA, false);
      malla(baja, gB, false);
      K.muros.push({ l, alta: gA, baja: gB });
    }
    // tabiques con el hueco de cada puerta
    {
      const A = taller(),
        B = taller(),
        q = 0.1,
        c = lin(villa ? '#b5a588' : '#efeae0'),
        tr = [];
      for (const [x0, y0, x1, y1] of p.mur)
        if (x0 === x1) {
          if (x0 < An - 0.01) tr.push([x0 - q / 2, 0, q, y1, 0]);
        } else {
          let x = 0;
          for (const [a, b] of [...p.puertas, [An, An]]) {
            if (a - x > 0.02) tr.push([x, y0 - q / 2, a - x, q, 1]);
            if (b > a) {
              A.b(matP).caja((a + b) / 2, 2.05, y0, b - a, H - 2.05, q, c);
              tS.b('liso').caja((a + b) / 2, 2.05, y0, b - a, H - 2.05, q, c);
              for (const t of [A, B])
                for (const u of [a, b]) t.bo('mueble', u - 0.03, y0 - 0.065, 0, 0.06, 0.13, t === A ? 2.08 : 0.31, tono(p.mad, 1.1), 0.006);
              A.bo('mueble', a - 0.03, y0 - 0.065, 2.03, b - a + 0.06, 0.13, 0.05, tono(p.mad, 1.1), 0.006);
            }
            x = b;
          }
        }
      for (const [x, y, w, d, e] of tr) {
        A.b(matP).caja(x + w / 2, 0, y + d / 2, w, H, d, c);
        tS.b('liso').caja(x + w / 2, 0, y + d / 2, w, H, d, c);
        B.b(matP).caja(x + w / 2, 0, y + d / 2, w, 0.3, d, c);
        B.bo('liso', x - 0.004, y - 0.004, 0.3, w + 0.008, d + 0.008, 0.012, '#f7f3ea', 0.003);
        if (p.niv)
          for (const t of [A, B])
            for (const s of [0, 1])
              e
                ? t.bo('liso', x, y - 0.012 + s * (d + 0.002), 0, w, 0.01, 0.09, '#f1ede4', 0.002)
                : t.bo('liso', x - 0.012 + s * (w + 0.002), y, 0, 0.01, d, 0.09, '#f1ede4', 0.002);
      }
      const gA = grupo(),
        gB = grupo();
      malla(A, gA, false);
      malla(B, gB, false);
      K.muros.push({ l: 9, alta: gA, baja: gB });
    }
    {
      const t = taller(),
        c = lin('#f1eee6');
      t.b('pared').cara([0, H, 0], [An, H, 0], [An, H, D], [0, H, D], c);
      const g = grupo();
      malla(t, g, false);
      K.techo = g;
      const m = new T.Mesh(new T.PlaneGeometry(An + 0.6, D + 0.6).rotateX(PI / 2).translate(An / 2, H, D / 2), tapa);
      m.castShadow = true;
      solo.add(m);
      K.solo = solo;
      const s = new T.Mesh(tS.J.liso.geo(), tapa);
      s.castShadow = true;
      solo.add(s);
    }
    // lámparas: una por ambiente en una casa, varias en un edificio
    const lam = [],
      tL = taller(),
      lum = (r, x, y, z, perfil) => {
        const t = taller();
        t.to('liso', x, y, z, perfil, '#ffffff', 22);
        const m = new T.MeshStandardMaterial({
          color: '#efe4cc',
          roughness: 0.8,
          side: T.DoubleSide,
          emissive: '#ffc27a',
          emissiveIntensity: 0
        });
        habita(m);
        m.userData.r = r;
        K.lums.push(m);
        const q = new T.Mesh(t.J.liso.geo(), m);
        q.receiveShadow = true;
        raiz.add(q);
      };
    if (ed) {
      const nx = An > 9.5 ? 3 : 2,
        ny = D > 9.5 ? 3 : 2;
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < ny; j++) {
          const x = (An * (i + 0.5)) / nx,
            y = (D * (j + 0.5)) / ny;
          lam.push([x, y, H - 0.5, 0, 1.15]);
          if (p.ed === 'iglesia' || p.ed === 'recinto' || p.ed === 'gobierno' || p.ed === 'bar') {
            tL.pal('metal', [x, y, H - 0.52], [x, y, H], 0.006, '#8f7a4c');
            lum(0, x, y, H - 0.74, [
              [0.17, 0],
              [0.15, 0.1],
              [0.05, 0.2],
              [0.02, 0.22]
            ]);
          } else {
            tL.bo('liso', x - 0.62, y - 0.09, H - 0.3, 1.24, 0.18, 0.035, '#e6e8e8', 0.006);
            for (const s of [-0.45, 0.45]) tL.pal('metal', [x + s, y, H - 0.27], [x + s, y, H], 0.003, '#9aa1a4');
            const t = taller();
            t.bo('liso', x - 0.6, y - 0.07, H - 0.306, 1.2, 0.14, 0.008, '#ffffff', 0.003);
            const m = new T.MeshStandardMaterial({ color: '#f4f4f0', emissive: '#fff0d8', emissiveIntensity: 0 });
            m.userData.r = 0;
            K.lums.push(m);
            raiz.add(new T.Mesh(t.J.liso.geo(), m));
          }
        }
    } else
      p.salas.forEach((r, i) => {
        const x = (r.x0 + r.x1) / 2,
          y = (r.y0 + r.y1) / 2,
          z = villa ? 1.98 : 2.02;
        lam.push([x, y, z - 0.06, i, r.t === 'estar' ? 1.35 : r.t === 'bano' ? 0.62 : 0.95]);
        tL.pal('negro', [x, y, z + 0.1], [x, y, H], 0.004, '#2b2b2b', 0.004, 6);
        if (villa) {
          tL.pal('negro', [x, y, z + 0.04], [x, y, z + 0.11], 0.016, '#2b2b2b');
          lum(i, x, y, z - 0.05, [
            [0.0001, 0],
            [0.022, 0.008],
            [0.034, 0.035],
            [0.028, 0.065],
            [0.014, 0.09]
          ]);
        } else if (r.t === 'bano' || r.t === 'cocina')
          lum(i, x, y, z, [
            [0.0001, -0.02],
            [0.09, -0.01],
            [0.13, 0.05],
            [0.12, 0.1],
            [0.03, 0.13]
          ]);
        else
          lum(i, x, y, z - 0.03, [
            [0.19, 0],
            [0.165, 0.16],
            [0.05, 0.185]
          ]);
      });
    malla(tL, grupo(), false);
    K.lam = lam;
    // muebles
    const t = taller(),
      osc = window.Figuras.osc,
      R = respaldo(t, W, osc),
      E = ed ? window.Edificios.muebles(R.u) : {};
    R.u.kx = kx;
    R.u.ky = ky;
    const pl = (g, x, y, z, w, h, ry, mat) => {
        const m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
        m.position.set(x, z + h / 2, y);
        m.rotation.y = ry;
        g.add(m);
        return m;
      },
      lug = [...(p.sl.vis || []), ...(p.sl.trab || [])];
    const tE = taller(),
      e = {
        W,
        M: window.Motor,
        COSA,
        auto: o => {
          K.autos.push({
            id: 'taller' + K.autos.length,
            tipo: K.autos.length ? 'suv' : 'compacto',
            x: o.x + o.w / 2,
            y: 0.5,
            z: o.y + o.d / 2,
            rumbo: PI / 2,
            v: 0,
            color: o.col
          });
        },
        niv: p.niv,
        blanda: /gobierno|pelu|sala|banco/.test(p.ed || ''),
        lum: (r, x, y, z, q) => lum(r, x, y, z, q),
        pan: (o, q) => {
          K.pan.push({ o, m: pl(raiz, q.x + q.w / 2, q.y, q.z, q.w, q.h, PI, pOff) });
        },
        tele: q => {
          K.tele = pl(raiz, q.x, q.y + q.d / 2, q.z, q.d, q.h, PI / 2, mTele);
        },
        lugar: (x, y) => {
          let b = null,
            d0 = 0.5;
          for (const s of lug) {
            const d = Math.hypot(s.x - x, s.y - y);
            if (d < d0) {
              d0 = d;
              b = s;
            }
          }
          return b;
        }
      };
    for (const o of p.L) {
      if (o.n === 'dorso' || (o.n === 'silla' && o.par)) continue;
      if (o.n === 'alacena') {
        K.alac = o;
        MUEBLES.alacena(t, o);
      } else if (ed && p.ed === 'super' && /^(gond|helad)$/.test(o.n)) RED[o.n](tE, o, e);
      else if (ed ? RED[o.n] && RED[o.n](t, o, e) !== false : MUEBLES[o.n]) {
        if (!ed) MUEBLES[o.n](t, o, e);
      } else if (o.n === 'silla') silla(t, o.x + 0.0, o.y, o.col, 1);
      else if (ed && MUEBLES[o.n]) MUEBLES[o.n](t, o, e);
      else if (E[o.n]) R.dibuja(E, o);
      if (o.n === 'cama') K.fraz.push(frazada(o, raiz));
    }
    if (!ed) {
      for (const o of p.L)
        if (o.n === 'silla' && !o.par) {
          /* ya está */
        }
      const b = p.L.find(o => o.n === 'bacha'),
        h = p.L.find(o => o.n === 'horno');
      if (b && h && p.niv) {
        decoI.b('azulejo').caja(0.004, 0.88, (b.y + h.y + h.d) / 2, 0.008, 0.24, h.y + h.d - b.y, lin(p.niv === 2 ? '#dfe4e2' : '#dbe5dc'));
      }
      if (h) {
        const f = taller();
        for (let i = 0; i < 16; i++) {
          const a = (i * PI) / 8;
          f.to(
            'llama',
            h.x + 0.16 + C(a) * 0.045,
            h.y + 0.45 + S(a) * 0.045,
            h.h + 0.006,
            [
              [0.0001, 0],
              [0.006, 0.004],
              [0.005, 0.012],
              [0.0001, 0.022]
            ],
            [0.1, 0.35, 1],
            6
          );
        }
        K.llama = malla(f, grupo(), false);
        K.olla = [h.x + 0.16, h.h + 0.2, h.y + 0.45];
      }
      for (let i = 0; i < p.niv; i++) {
        const y = D - 0.75 - i * 0.95;
        if ((p.niv === 2 || D - y < 1) && y > p.yi + 2.9) {
          decoI.bo('mueble', 0, y, 1.35, 0.022, 0.55, 0.6, '#5b4030', 0.006);
          decoI.fx('papel', 0.0235, y + 0.045, 1.395, 0.46, 0.51, '#f3efe4');
          decoI.fx('papel', 0.0242, y + 0.1, 1.45, 0.35, 0.4, ['#d8b46a', '#7fa3a0'][i]);
          decoI.fx('papel', 0.0248, y + 0.1, 1.45, 0.35, 0.15, ['#8a6a3f', '#4f7270'][i]);
        }
      }
    }
    if (p.deco)
      for (const [q, u, z, w, h, c] of p.deco)
        if (q === 'x') {
          if (p.ed !== 'iglesia') decoI.fx('pinta', 0.02 + (K.dz = (K.dz || 0) + 0.0004), u, z, w, h, c);
        } else decoF.fy('pinta', 0.02 + (K.dz = (K.dz || 0) + 0.0004), u, z, w, h, c);
    if (p.ed === 'super') {
      K.gon = grupo();
      malla(tE, K.gon, false);
      K.fG = firmaSuper(W, window.Motor);
      K.tG = 3;
      K.eG = e;
    }
    malla(t, grupo());
    malla(decoF, K.muros[0].alta, false);
    malla(decoI, K.muros[1].alta, false);
    for (const s of p.sl.silla || [])
      if (s.silla && s.silla.par) {
        const c = s.silla.col,
          k = 'S' + c;
        if (!K[k]) {
          const t = taller();
          silla(t, -0.2, -0.2, c);
          K[k] = Object.entries(t.J).map(([n, m]) => [n, m.geo()]);
        }
        const g = grupo();
        for (const [n, G] of K[k]) {
          const m = new T.Mesh(G, M[n]);
          m.castShadow = m.receiveShadow = true;
          g.add(m);
        }
        g.rotation.y = s.silla.f ? 0 : PI;
        K.sillas.push([s.silla, g]);
      }
    // la luz: por dónde entra y de dónde sale
    const rect = r => [r.x0, r.y0, r.x1, r.y1],
      junto = i => {
        const r = p.salas[i];
        if (ed) return [0, 0, An, D];
        if (r.t === 'cocina' || r.t === 'estar') return [0, p.yi, An, D];
        return rect(r);
      };
    K.rect = junto;
    UNIFORMES.nLa.value = Math.min(MAXL, lam.length);
    lam.slice(0, MAXL).forEach((l, i) => {
      UNIFORMES.laP.value[i].set(l[0], l[2], l[1], 0);
      UNIFORMES.laR.value[i].set(...junto(l[3]));
    });
    const vs = [...ven, ed ? { ...pu, z: 0.7, al: 1.4 } : null].filter(Boolean).slice(0, MAXV);
    UNIFORMES.nVe.value = vs.length;
    vs.forEach((v, i) => {
      const l = v.l,
        x = l === 0 || l === 2 ? v.m : l === 1 ? 0 : An,
        y = l === 1 || l === 3 ? v.m : l === 0 ? 0 : D,
        n = [
          [0, 1],
          [1, 0],
          [0, -1],
          [-1, 0]
        ][l];
      UNIFORMES.veP.value[i].set(x, v.z + v.al / 2, y, v.an);
      UNIFORMES.veN.value[i].set(n[0], n[1], v.al, ed ? 0.5 : 1);
      UNIFORMES.veR.value[i].set(...junto(sala(acota(x, 0.1, An - 0.1), acota(y, 0.1, D - 0.1))));
    });
    uR.value.set(An / 2, D / 2, An / 2, D / 2);
    const q = Math.hypot(An, D) / 2 + 0.6,
      s = sol.shadow.camera;
    s.left = s.bottom = -q;
    s.right = s.top = q;
    s.near = 1;
    s.far = 60;
    s.updateProjectionMatrix();
    K.fD = '';
    encuadra();
    Object.assign(ob, { x: An / 2, y: 0.45, z: D / 2, r: fit, a: 0.62, e: 0.74 });
    Object.assign(cu, ob, { r: fit * 1.25, e: 0.9 });
    tR = 0;
    G.ready = 0;
  }
  // la frazada: una tela sobre la cama que toma la forma de quien está abajo
  function frazada(o, padre) {
    const w = o.w + 0.03,
      x0 = o.x - 0.015,
      y0 = o.y + 0.54,
      y1 = o.y + o.d + 0.012,
      NX = 22,
      NY = 26,
      n = (NX + 1) * (NY + 1),
      g = new T.BufferGeometry(),
      Q = new Float32Array(n * 3),
      Uv = new Float32Array(n * 2),
      K0 = new Float32Array(n * 3),
      I = [],
      cc = lin(o.frazada),
      bl = lin('#f7f4ec'),
      c2 = tono(o.frazada, 1.22);
    const perf = u => {
      const L = 0.19,
        t = u * (w + 2 * L);
      return t < L ? [0, -(L - t)] : t > L + w ? [w, -(t - L - w)] : [t - L, 0];
    };
    for (let j = 0; j <= NY; j++)
      for (let i = 0; i <= NX; i++) {
        const k = j * (NX + 1) + i,
          c = j < 3 ? bl : j % 7 === 5 ? c2 : cc;
        K0.set(c, k * 3);
        const u = (i / NX) * (w + 0.38),
          v = (j / NY) * (y1 - y0 + 0.16);
        Uv[k * 2] = u;
        Uv[k * 2 + 1] = v;
        if (i < NX && j < NY) I.push(k, k + NX + 1, k + 1, k + 1, k + NX + 1, k + NX + 2);
      }
    g.setAttribute('position', new T.BufferAttribute(Q, 3));
    g.setAttribute('uv', new T.BufferAttribute(Uv, 2));
    g.setAttribute('color', new T.BufferAttribute(K0, 3));
    g.setIndex(I);
    const m = new T.Mesh(g, M.cortina);
    m.castShadow = m.receiveShadow = true;
    padre.add(m);
    m.frustumCulled = false;
    const f = { o, firma: 'x' };
    f.pone = l => {
      // l: quién está acostado: [x, cuánto, largo]
      const fi = l.map(q => q.map(v => v.toFixed(2)).join()).join('|');
      if (fi === f.firma) return;
      f.firma = fi;
      const Lf = y1 - y0;
      for (let j = 0; j <= NY; j++)
        for (let i = 0; i <= NX; i++) {
          const k = (j * (NX + 1) + i) * 3,
            [px, dz] = perf(i / NX),
            v = (j / NY) * (Lf + 0.16),
            py = Math.min(v, Lf),
            cae = Math.max(0, v - Lf);
          let h = 0.452 + S(px * 9 + py * 4) * 0.004 + S(py * 13 + px * 5) * 0.003;
          const bo = Math.min(px, w - px);
          h -= 0.022 * Math.exp(-bo * 26) + 0.02 * Math.exp(-(Lf - py) * 24);
          let bu = 0;
          for (const [x, q, la] of l) {
            const dx = x0 + px - x,
              ya = y0 + py - o.y,
              cu = ya / la,
              an = cu < 0.3 ? 0.3 : cu < 0.6 ? 0.35 : 0.29,
              al = cu < 0.7 ? 0.24 : cu < 1.08 ? mezcla(0.24, 0.315, suave(0.72, 0.9, cu)) : 0.315 * Math.max(0, 1 - (cu - 1.08) * 9);
            bu = Math.max(bu, q * al * Math.exp(-((dx / an) ** 4)) * (1 + S(dx * 40 + ya * 9) * 0.025));
          }
          h += bu;
          if (l.length && v < 0.1) h += 0.02;
          const fu = dz < 0 ? 1 : 0;
          Q[k] = x0 + px + (fu ? (px < 0.01 ? -1 : 1) * (0.012 + 0.012 * S(v * 17) * (-dz / 0.19)) : 0);
          Q[k + 1] = h + dz - cae;
          Q[k + 2] = y0 + py + (cae > 0 ? 0.012 + (0.01 * S(px * 19) * cae) / 0.16 : 0);
        }
      g.attributes.position.needsUpdate = true;
      g.computeVertexNormals();
    };
    f.pone([]);
    return f;
  }

  // ───── cámara ─────
  let cw = 1,
    ch = 1;
  const VP = new T.Vector3(),
    nd = new T.Vector2(),
    rayo = new T.Raycaster(),
    hit = new T.Vector3(),
    llano = new T.Plane(new T.Vector3(0, 1, 0), 0),
    ojo = o => [o.x + S(o.a) * C(o.e) * o.r, o.y + S(o.e) * o.r, o.z + C(o.a) * C(o.e) * o.r],
    pon = o => {
      const q = ojo(o);
      cam.position.set(q[0], Math.max(0.12, q[1]), q[2]);
      cam.lookAt(o.x, o.y, o.z);
      cam.updateMatrixWorld();
    },
    enPant = (x, y, z) => {
      VP.set(x, y, z).project(cam);
      return VP.z > 1 ? null : [((VP.x + 1) / 2) * cw, ((1 - VP.y) / 2) * ch];
    };
  function mide(w, h) {
    cw = w;
    ch = h;
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    if (K) {
      const f = fit;
      encuadra();
      ob.r *= fit / f;
    }
  }
  function vista() {
    const ins = Pb.inset[0];
    if (ins && cw > 760) cam.setViewOffset(cw, ch, ins / 2, 0, cw, ch);
    else if (cam.view) cam.clearViewOffset();
  }
  function encuadra() {
    if (!P) return;
    vista();
    const ins = cw > 760 ? Pb.inset[0] : 0,
      H = P.H || 2.55,
      o = { x: P.An / 2, y: 0.45, z: P.D / 2, a: 0.62, e: 0.74 };
    for (let r = 5; r < 46; r += 0.4) {
      pon({ ...o, r });
      let ok = 1;
      for (const x of [0, P.An])
        for (const z of [0, P.D])
          for (const y of [0, H]) {
            if (y && x && z) continue;
            const q = enPant(x, y, z);
            if (!q || q[0] < 18 || q[0] > cw - ins - 18 || q[1] < 26 || q[1] > ch - 16) ok = 0;
          }
      if (ok) {
        fit = r;
        return;
      }
    }
    fit = 24;
  }
  let quieta = 0;
  const cerca = () => ob.r < 1.9,
    gira = (dx, dy) => {
      quieta = 5;
      if (cerca()) {
        const o = ojo(ob);
        ob.a += dx * 0.0045;
        ob.e = acota(ob.e - dy * 0.0035, -0.9, 0.9);
        const c = C(ob.e) * ob.r,
          v = { ...ob };
        ob.x = o[0] - S(ob.a) * c;
        ob.z = o[2] - C(ob.a) * c;
        ob.y = o[1] - S(ob.e) * ob.r;
        for (const i of ['x', 'y', 'z']) cu[i] += ob[i] - v[i];
        cu.a = ob.a;
        cu.e = ob.e;
      } else {
        ob.a -= dx * 0.0055;
        ob.e = acota(ob.e + dy * 0.0045, 0.06, 1.5);
      }
    };
  const lim = () => {
      ob.x = acota(ob.x, -0.5, P.An + 0.5);
      ob.z = acota(ob.z, -0.5, P.D + 0.5);
    },
    zoom = (k, px, py) => {
      const n = acota(ob.r * k, 1.1, fit * 1.35),
        q = n / ob.r;
      if (q < 1 && px !== undefined) {
        nd.set((px / cw) * 2 - 1, 1 - (py / ch) * 2);
        rayo.setFromCamera(nd, cam);
        llano.constant = -0.6;
        if (rayo.ray.intersectPlane(llano, hit)) {
          ob.x = hit.x + (ob.x - hit.x) * q;
          ob.z = hit.z + (ob.z - hit.z) * q;
        }
      } else if (q > 1) {
        const t = acota((n - ob.r) / Math.max(0.5, fit - ob.r + n - ob.r), 0, 1);
        ob.x += (P.An / 2 - ob.x) * t;
        ob.z += (P.D / 2 - ob.z) * t;
      }
      ob.r = n;
      ob.y = mezcla(1.45, 0.45, suave(1.2, 6, n));
      if (q < 1 && n < 5) ob.e += (0.16 - ob.e) * acota((1 - q) * 2.2 * (1 - n / 6), 0, 1);
      if (q > 1 && n > 2) ob.e = Math.max(ob.e, acota(n * 0.06, 0, 0.6));
      lim();
    };
  const corre = (dx, dy) => {
    const k = Math.max(ob.r, 2) * 0.0013,
      c = C(ob.a),
      s = S(ob.a);
    ob.x += -dx * k * c - dy * k * s;
    ob.z += dx * k * s - dy * k * c;
    lim();
    Pb.sigue !== null && Math.hypot(dx, dy) > 3 && (Pb.sigue = null);
  };

  // ───── mouse y teclado ─────
  const dedos = new Map();
  let apr = null,
    junto = 0,
    ult = 0,
    tocables = [];
  const at = e => {
    const r = sobre.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const que = (x, y) => {
    let b = null,
      m = 1;
    for (const t of tocables) {
      const e = Math.hypot((x - t.x) / t.w, (y - t.y) / t.h);
      if (e < m) {
        m = e;
        b = t;
      }
    }
    return b;
  };
  function ev(n, e, cv) {
    if (!K) return;
    const on = K.on || {};
    if (n === 'pointerdown') {
      cv.focus({ preventScroll: true });
      dedos.set(e.pointerId, [e.clientX, e.clientY]);
      try {
        cv.setPointerCapture(e.pointerId);
      } catch (x) {
        /* ya se soltó */
      }
      junto = 0;
      apr = dedos.size === 1 ? { x: e.clientX, y: e.clientY, b: e.button } : null;
      if (e.button === 1) e.preventDefault();
    } else if (n === 'pointermove') {
      const p = dedos.get(e.pointerId);
      if (!p) {
        if (e.timeStamp - ult > 40) {
          ult = e.timeStamp;
          const t = que(...at(e));
          cv.style.cursor = t ? 'pointer' : 'grab';
          on.sobre && on.sobre(t ? [0, 0, 0, 0, t.id, t.nom, t.que] : null, e);
        }
        return;
      }
      if (apr) {
        if (Math.hypot(e.clientX - apr.x, e.clientY - apr.y) < 6) return;
        apr = null;
        on.sobre && on.sobre(null);
        cv.style.cursor = 'grabbing';
      }
      const dx = e.clientX - p[0],
        dy = e.clientY - p[1];
      dedos.set(e.pointerId, [e.clientX, e.clientY]);
      if (dedos.size === 2) {
        const [a, b] = [...dedos.values()],
          d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (junto && d > 1) zoom(junto / d);
        junto = d;
        gira(dx / 2, dy / 2);
      } else if (e.buttons & 6 || e.shiftKey) gira(dx, dy);
      else corre(dx, dy);
    } else if (n === 'pointerup' || n === 'pointercancel') {
      if (n === 'pointerup' && apr && apr.b === 0) {
        const t = que(...at(e));
        if (t) {
          on.sobre && on.sobre(null);
          on.toca(t.id, K.casa);
        }
      }
      apr = null;
      dedos.delete(e.pointerId);
      junto = 0;
      cv.style.cursor = 'grab';
    } else if (n === 'pointerleave') on.sobre && on.sobre(null);
    else if (n === 'contextmenu') e.preventDefault();
    else if (n === 'wheel') {
      e.preventDefault();
      zoom(Math.exp(acota(e.deltaMode ? e.deltaY * 32 : e.deltaY, -120, 120) * 0.0013), ...at(e));
    } else if (n === 'dblclick') {
      if (!que(...at(e))) zoom(0.5, ...at(e));
    } else if (n === 'keydown') {
      const k = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }[e.key];
      if (k) gira(...k);
      else if (e.key === '+' || e.key === '=') zoom(0.85);
      else if (e.key === '-') zoom(1.18);
      else if (e.key === '0') Object.assign(ob, { x: P.An / 2, z: P.D / 2, y: 0.45, r: fit, a: 0.62, e: 0.74 });
      else return;
      e.preventDefault();
    }
  }

  // ───── cada cuadro ─────
  const V = new T.Vector3(),
    blanco = new T.Color(1, 1, 1);
  let nc = 0,
    cas = null,
    gA = null,
    vA = null;
  function cuadro(dt, TEC, esca) {
    const v = In.vivos3();
    if (!v) return false;
    if (!K || K.p !== v.planta) {
      const otra = cas !== v.casa,
        a = { ...ob },
        b = { ...cu };
      arma(v);
      if (!otra) {
        Object.assign(ob, a);
        Object.assign(cu, b);
      }
      cas = v.casa;
      K.casa = v.casa;
      tR = otra ? 0 : 9;
    }
    K.on = v.on;
    tR += dt;
    uT.value = v.T;
    const p = P,
      H = K.H,
      n = CI.noche,
      ed = !!p.ed,
      LZ = v.LZ;
    if (gA !== esc) {
      esc.add(G.grupo);
      gA = esc;
      for (const m of G.materiales()) habita(m);
    }
    // luz del día y de las lámparas
    const dir = CI.dir,
      dia = CI.dia,
      oro = CI.oro,
      de = n < 0.5;
    UNIFORMES.hab.value = 1;
    UNIFORMES.dirN.value = de ? 0 : 1;
    UNIFORMES.cieC.value.setRGB(mezcla(0.24, 3.5 + 1.3 * oro, dia), mezcla(0.33, 3.8 - 0.5 * oro, dia), mezcla(0.56, 4.2 - 1.9 * oro, dia));
    const ba = ed ? 1.45 : 2.0;
    UNIFORMES.basC.value.setRGB(
      mezcla(ed ? 0.24 : 0.15, ba, dia),
      mezcla(ed ? 0.29 : 0.185, ba * 0.97, dia),
      mezcla(ed ? 0.42 : 0.28, ba * 0.93 - oro * 0.12, dia)
    );
    if (de) {
      V.set(dir.x, Math.max(0.16, dir.y), -dir.z).normalize();
      sol.color.copy(CI.sol.color);
      sol.intensity = dir.y > 0 ? CI.sol.intensity * 1.15 * (1 - suave(0.2, 0.5, n)) : 0;
    } else {
      V.set(0.22, 1, 0.16).normalize();
      sol.color.copy(UNIFORMES.laC.value);
      sol.intensity = 1.15 * suave(0.5, 0.8, n);
    }
    K.solo.visible = de;
    sol.target.position.set(p.An / 2, 0, p.D / 2);
    sol.position.copy(sol.target.position).addScaledVector(V, 26);
    K.lam.forEach((l, i) => {
      if (i < MAXL) UNIFORMES.laP.value[i].w = (LZ[l[3]] || 0) * l[4] * (ed ? 0.8 : 1);
    });
    for (const m of K.lums) m.emissiveIntensity = (LZ[m.userData.r] || 0) * 2.6 + (ed ? 0.5 * dia : 0);
    const tv = LZ.tv ? 1 : 0;
    mTele.uniforms.on.value += (tv - mTele.uniforms.on.value) * Math.min(1, dt * 6);
    if (K.tele) {
      const t = p.L.find(o => o.n === 'tele'),
        a = 0.8 + 0.2 * S(v.T * 2.1) * S(v.T * 5.3);
      UNIFORMES.tvP.value.set(t.x + 0.12, t.z + 0.3, t.y + 0.5, mTele.uniforms.on.value * a);
      UNIFORMES.tvC.value.setRGB(0.3, 0.42, 0.75).multiplyScalar(0.55 + n * 0.75);
    } else UNIFORMES.tvP.value.w = 0;
    esc.environmentIntensity = 1;
    UNIFORMES.brE.value = 1.15;
    uF.value.copy(CI.niebla).multiplyScalar(mezcla(0.55, 0.42, dia));
    uF.value.r += 0.02 * dia;
    uF.value.g += 0.045 * dia;
    // gente
    const lista = [],
      cosas = [];
    for (const k in usa) usa[k] = 0;
    const acu = new Map();
    tocables = [];
    for (const g of v.gente) {
      const o = g.st,
        sen = /^(sienta|come|mate|lee|celu|teclea|piso|guitarra|teje|dibuja|arma|oye)$/.test(g.k),
        b = g.baja,
        k =
          g.camina || g.lev || g.k === 'camina'
            ? 'parado'
            : g.cama
              ? b > 0.02
                ? 'acuesta'
                : 'parado'
              : sen
                ? b > 0.12
                  ? g.k === 'sienta'
                    ? 'sentado'
                    : g.k
                  : 'parado'
                : g.k === 'arrodilla'
                  ? 'arrodilla'
                  : g.k === 'cocina'
                    ? 'cocina'
                    : g.k === 'barre'
                      ? 'barre'
                      : g.k === 'dientes' || g.k === 'riega' || g.k === 'baila'
                        ? g.k
                        : g.k === 'nada' && ed && g.id % 3 === 0
                          ? 'charla'
                          : 'parado',
        tr = ed && g.p.job && window.Motor.place(g.p) === v.casa;
      const so = sen && o && o.giro === 0.75 ? b : 0,
        r = {
          id: g.id,
          x: g.x,
          y: g.z,
          z: g.y + so * 0.15 - (p.ed === 'iglesia' && sen ? 0.11 * b : 0),
          rumbo: g.th + (PI / 2 - g.th) * so * 0.7,
          v: 0,
          pose: k,
          asp: g.asp,
          oficio: g.pijama
            ? 'pijama'
            : tr
              ? `${window.Figuras.oficio ? window.Figuras.oficio(g.p) || '' : ''} ${g.p.puesto || g.p.pos || ''} ${(v.W.a[g.p.job] || {}).n || ''}`
              : g.k === 'cocina' && !ed
                ? ''
                : '',
          asiento: k === 'piso' ? 0.02 : k === 'arrodilla' ? 0.155 : 0.455,
          duerme: g.duerme,
          lecho: g.cama ? g.lecho - (g.lecho > 0.4 ? 0.035 : 0) : 0,
          casa: g.p.h
        };
      if (g.hace === 'tele' && K.tele && k === 'sentado') r.mira = [K.tele.position.x, K.tele.position.z];
      if (k === 'arrodilla') r.mira = [3.7, 1.5];
      lista.push(r);
      cosas.push([g, k]);
      const al = G.alto(g.id) || 1.7,
        yy = k === 'acuesta' ? 0.55 : g.z + (k === 'piso' ? 0.35 : (sen && b > 0.3) || k === 'arrodilla' ? 0.72 : al * 0.52),
        zz = k === 'acuesta' ? g.y + 0.45 : g.y,
        q = enPant(g.x, yy, zz);
      if (q) {
        const d = V.set(g.x, yy, zz).distanceTo(cam.position),
          e = ch / 2 / Math.tan((cam.fov * PI) / 360) / d;
        tocables.push({
          id: 'p' + g.id,
          nom: g.p.n,
          que: g.dice,
          x: q[0],
          y: q[1],
          w: Math.max(13, 0.36 * e),
          h: Math.max(15, (k === 'acuesta' ? 0.5 : al * 0.56) * e),
          al: k === 'acuesta' ? 0.5 : al * 0.5,
          p: [
            g.x,
            g.z + (k === 'acuesta' ? 0.85 : k === 'piso' ? 0.95 : (sen && b > 0.3) || k === 'arrodilla' ? al * 0.8 : al + 0.06),
            k === 'acuesta' ? g.y : g.y
          ]
        });
      }
      if (g.cama && g.mz !== 0 && b > 0) {
        const c = p.L.find(m => m.n === 'cama' && g.st.x > m.x && g.st.x < m.x + m.w);
        if (c) {
          const l = acu.get(c) || [];
          l.push([g.st.x, suave(0.45, 1, b), al + 0.12]);
          acu.set(c, l);
        }
      }
    }
    G.pon(lista);
    G.cuadro(v.still ? 0 : Math.min(dt, 0.05), cam, n);
    for (const f of K.fraz) f.pone(acu.get(f.o) || []);
    for (const [s, g] of K.sillas) g.position.set(s.x + s.w / 2, 0, s.y + s.d / 2);
    // lo que tienen en la mano y lo que hay en la mesa
    for (const [g, k] of cosas) {
      const m = G.manos(g.id);
      if (m) {
        const r = -m.rumbo + PI / 2;
        if (k === 'mate') {
          const o = saca(ed ? 'pocillo' : 'mate');
          o.position.set(m.d[0], m.d[1] + 0.035, m.d[2]);
          o.rotation.set(0, r - PI / 2, 0);
        } else if (k === 'lee') {
          const o = saca(g.hace === 'estudia' ? 'libro' : 'libro', g.id);
          o.position.set(
            (m.d[0] + m.i[0]) / 2 + C(m.rumbo) * 0.045,
            (m.d[1] + m.i[1]) / 2 + 0.03,
            (m.d[2] + m.i[2]) / 2 + S(m.rumbo) * 0.045
          );
          o.rotation.set(-0.62, r + PI, 0, 'YXZ');
        } else if (k === 'celu') {
          const o = saca('celu');
          o.position.set(
            (m.d[0] + m.i[0]) / 2 + C(m.rumbo) * 0.03,
            (m.d[1] + m.i[1]) / 2 + 0.04,
            (m.d[2] + m.i[2]) / 2 + S(m.rumbo) * 0.03
          );
          o.rotation.set(-0.62, r + PI, 0, 'YXZ');
        } else if (k === 'dientes') {
          const o = saca('cepillo');
          o.position.set(m.d[0], m.d[1] + 0.02, m.d[2]);
          o.rotation.set(0, r + PI, 0);
        } else if (k === 'guitarra') {
          const o = saca('guitarra'),
            x = m.i[0] - m.d[0],
            y = m.i[1] - m.d[1],
            z = m.i[2] - m.d[2];
          o.position.set(m.d[0] - C(m.rumbo) * 0.045, m.d[1], m.d[2] - S(m.rumbo) * 0.045);
          o.rotation.set(0, Math.atan2(-z, x), Math.atan2(y, Math.hypot(x, z)), 'YZX');
        } else if (k === 'teje') {
          const o = saca('tejido', g.id);
          o.position.set((m.d[0] + m.i[0]) / 2 + C(m.rumbo) * 0.03, (m.d[1] + m.i[1]) / 2, (m.d[2] + m.i[2]) / 2 + S(m.rumbo) * 0.03);
          o.rotation.set(0, r, 0);
        } else if (k === 'riega') {
          const o = saca('regadera');
          o.position.set(m.d[0], m.d[1], m.d[2]);
          o.rotation.set(0.3, r, 0, 'YXZ');
        }
        if (g.bolsa) {
          const o = saca('bolsa');
          o.position.set(m.i[0], m.i[1], m.i[2]);
          o.rotation.set(0, r, 0);
        }
      }
      if (k === 'piso') {
        const o = saca('juego');
        o.position.set(g.x + C(g.th) * 0.55, 0.013, g.y + S(g.th) * 0.55);
        o.rotation.set(0, -g.th, 0);
      }
      const me = !ed && g.silla && g.g.mz > 0.4 && p.L.find(o => o.n === 'mesa');
      if (me) {
        const X = g.st.x,
          f = g.st.th > 0,
          Y = f ? me.y + 0.19 : me.y + me.d - 0.19,
          z = me.z + 0.049,
          n =
            g.hace === 'comer'
              ? 'plato'
              : g.hace === 'estudia' || g.hace === 'dibuja'
                ? 'hojas'
                : g.hace === 'arma'
                  ? 'arreglo'
                  : g.hace === 'mate'
                    ? 'termo'
                    : null;
        if (n) {
          const o = saca(n, g.id);
          o.position.set(X + (n === 'termo' ? 0.2 : 0), z, Y);
          o.rotation.set(0, f ? PI : 0, 0);
        }
      }
      if (ed && k === 'come') {
        const o = saca('plato', g.id);
        o.position.set(g.x + C(g.th) * 0.52, 0.742, g.y + S(g.th) * 0.52);
        o.rotation.set(0, -g.th - PI / 2, 0);
      }
    }
    for (const k in BOL) for (let i = usa[k] || 0; i < BOL[k].length; i++) BOL[k][i].visible = false;
    for (const q of K.pan) {
      const on = v.gente.some(
        g => g.k === 'teclea' && g.baja > 0.5 && Math.abs(g.x - q.o.x - 0.6) < 0.5 && Math.abs(g.y - q.o.y + 0.28) < 0.45
      );
      q.m.material = on ? pOn : pOff;
    }
    if (K.llama) K.llama.visible = v.cocinan;
    humo.forEach((s, i) => {
      s.visible = !!(v.cocinan && K.olla);
      if (!s.visible) return;
      const u = (v.T * 0.28 + i / humo.length) % 1;
      s.position.set(
        K.olla[0] + S(v.T * 0.9 + i * 2) * 0.05 * u + 0.04 * u,
        K.olla[1] + u * 0.75,
        K.olla[2] + C(v.T * 0.7 + i * 3) * 0.05 * u
      );
      s.scale.setScalar(0.1 + u * 0.38);
      s.material.opacity = 0.3 * S(PI * Math.min(1, u * 1.1)) * (1 - u) * (0.3 + dia * 0.7 + n * 0.25);
    });
    if (K.alac && (K.tD = (K.tD || 0) - dt) <= 0) {
      K.tD = 1.2;
      const a = v.W.a[K.alac.casa],
        f = firmaDespensa(a, window.Motor);
      if (f !== K.fD) {
        K.fD = f;
        if (K.des) {
          K.des.children.forEach(m => m.geometry.dispose());
          K.raiz.remove(K.des);
        }
        const t = taller();
        despensa(t, K.alac, a, window.Motor, COSA);
        K.des = new T.Group();
        K.raiz.add(K.des);
        malla(t, K.des);
      }
    }
    if (K.alac) {
      const o = K.alac,
        q = enPant(o.x + o.w, 0.9, o.y + o.d / 2);
      if (q) {
        const e = ch / 2 / Math.tan((cam.fov * PI) / 360) / V.set(o.x, 0.9, o.y).distanceTo(cam.position);
        tocables.push({
          id: 'despensa',
          nom: 'Despensa',
          que: 'Tocá para ver qué hay y para cuántos días',
          x: q[0],
          y: q[1],
          w: 0.62 * e,
          h: 0.95 * e
        });
        tocables.at(-1).x = q[0];
      }
    }
    if (K.gon && (K.tG -= dt) <= 0) {
      K.tG = 3;
      const f = firmaSuper(v.W, window.Motor);
      if (f !== K.fG) {
        K.fG = f;
        K.eG.W = v.W;
        for (const m of K.gon.children) m.geometry.dispose();
        K.gon.clear();
        const t = taller();
        for (const o of p.L) if (/^(gond|helad)$/.test(o.n)) RED[o.n](t, o, K.eG);
        malla(t, K.gon, false);
      }
    }
    if (VE && VE.pon && K.autos.length) {
      if (vA !== esc) {
        esc.add(VE.grupo);
        vA = esc;
        VE.grupo.traverse(o => {
          if (o.material && o.material.isMeshStandardMaterial && !o.material.userData.casa) {
            o.material.userData.casa = 1;
            habita(o.material);
          }
        });
      }
      VE.pon(K.autos);
      VE.cuadro(v.still ? 0 : Math.min(dt, 0.05), cam);
      if (VE.noche) VE.noche(0);
    } else if (vA) {
      VE.pon([]);
      VE.cuadro(0, cam);
    }
    // cámara: teclas, seguir a alguien, suavizado
    {
      const ad = TEC.has('KeyW') - TEC.has('KeyS'),
        la = TEC.has('KeyD') - TEC.has('KeyA');
      if (ad || la) {
        Pb.sigue !== null && Pb.sigue !== undefined && (Pb.sigue = null);
        const k = (acota(ob.r * 0.5, 1.3, 5) * (TEC.has('ShiftLeft') || TEC.has('ShiftRight') ? 2 : 1) * dt) / Math.hypot(ad, la),
          c = C(ob.a),
          s = S(ob.a);
        ob.x += (la * c - ad * s) * k;
        ob.z += (-la * s - ad * c) * k;
        lim();
      }
      const g = Pb.sigue !== null && Pb.sigue !== undefined && v.gente.find(g => g.id === Pb.sigue);
      if (g) {
        const k = 1 - Math.exp(-dt * 1.6);
        ob.x += (g.x - ob.x) * k;
        ob.z += (g.y - ob.z) * k;
        if (!K.seg) {
          K.seg = 1;
          quieta = 0;
          ob.r = Math.min(4.6, fit);
          ob.y = 0.95;
        }
        if ((quieta -= dt) < 0 && !dedos.size) {
          const q = Math.atan2(-C(g.th), -S(g.th)) - ob.a;
          ob.a += Math.atan2(S(q), C(q)) * Math.min(1, dt * 1.1);
          ob.e += (0.52 - ob.e) * Math.min(1, dt * 1.2);
        }
      } else K.seg = 0;
      const k = 1 - Math.exp(-dt * 5);
      for (const c in cu) cu[c] += (ob[c] - cu[c]) * k;
    }
    vista();
    const nr = acota(cu.r * 0.03, 0.04, 0.4);
    if (Math.abs(cam.near - nr) > 0.01) {
      cam.near = nr;
      cam.updateProjectionMatrix();
    }
    pon(cu);
    UNIFORMES.cMa.value.copy(cam.matrixWorld);
    // paredes: se baja la que tapa
    const c = cam.position,
      den = c.x > 0 && c.x < p.An && c.z > 0 && c.z < p.D && c.y < H;
    for (const m of K.muros) {
      const a = den || (m.l === 0 ? c.z > 0 : m.l === 1 ? c.x > 0 : m.l === 2 ? c.z < p.D : m.l === 3 ? c.x < p.An : false);
      m.alta.visible = a;
      m.baja.visible = !a;
    }
    K.techo.visible = den;
    // la imagen
    const F = X.F,
      g0 = {
        ssr: F.ssr.value,
        den: F.den.value,
        noc: F.noc.value,
        ll: F.lluvia.value,
        ex: F.expo.value,
        br: X.brillo.strength,
        th: X.brillo.threshold,
        ra: X.radio.value
      };
    F.ssr.value = 0;
    F.den.value = 0;
    F.noc.value = 0;
    F.lluvia.value = 0;
    F.nA.value = 0;
    F.ojo.value.copy(cam.position);
    X.radio.value = acota(cu.r * 0.055, 0.16, 0.45);
    X.brillo.strength = mezcla(0.1, 0.26, n);
    F.expo.value = mezcla(1.2, 1.5, Math.max(n, 1 - dia)) * suave(0, 0.45, tR);
    if (nc++ % 2 === 0) ren.shadowMap.needsUpdate = true;
    ren.info.reset();
    X.dibuja(esc, cam);
    F.ssr.value = g0.ssr;
    F.den.value = g0.den;
    F.noc.value = g0.noc;
    F.lluvia.value = g0.ll;
    F.expo.value = g0.ex;
    X.brillo.strength = g0.br;
    X.radio.value = g0.ra;
    flecha(esca, v.T);
    return true;
  }
  function flecha(k, t) {
    const c = sobre.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, sobre.width, sobre.height);
    const z = tocables.find(t => t.id === Pb.sel && t.p);
    if (!z) return;
    const q = enPant(...z.p);
    if (!q) return;
    c.setTransform(k, 0, 0, k, 0, 0);
    const x = q[0],
      y = q[1] - 8 - Math.abs(S(t * 2.6)) * 7;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x - 13, y - 17);
    c.lineTo(x - 5.5, y - 17);
    c.lineTo(x - 5.5, y - 34);
    c.lineTo(x + 5.5, y - 34);
    c.lineTo(x + 5.5, y - 17);
    c.lineTo(x + 13, y - 17);
    c.closePath();
    c.lineJoin = 'round';
    c.lineWidth = 5;
    c.strokeStyle = '#fff';
    c.stroke();
    c.fillStyle = '#ff4d2e';
    c.fill();
  }
  const vuelve = padre => {
    if (gA !== esc) return;
    padre.add(G.grupo);
    gA = null;
    if (vA) {
      padre.add(VE.grupo);
      vA = null;
    }
    UNIFORMES.hab.value = 0;
    suelta();
    P = null;
    cas = null;
    dedos.clear();
    const c = sobre.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, sobre.width, sobre.height);
  };
  M.vitro = habita(
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.2,
      transparent: true,
      opacity: 0.82,
      side: T.DoubleSide,
      name: 'casa_vitro'
    })
  );
  return {
    cuadro,
    ev,
    mide,
    vuelve,
    get activo() {
      return gA === esc;
    },
    calidad: n => {
      const m = n ? 2048 : 1024;
      if (sol.shadow.mapSize.x !== m) {
        sol.shadow.mapSize.set(m, m);
        if (sol.shadow.map) {
          sol.shadow.map.dispose();
          sol.shadow.map = null;
        }
      }
    },
    _g: {
      esc,
      cam,
      M,
      U: UNIFORMES,
      sol,
      ob,
      cu,
      get K() {
        return K;
      },
      get tocables() {
        return tocables;
      },
      enPant
    }
  };
}
