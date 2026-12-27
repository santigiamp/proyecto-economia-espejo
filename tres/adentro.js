/* Economía Espejo en 3D · Las casas y los edificios por dentro.
   No decide nada: lee de `Interior.vivos3()` la planta, quién está, qué hace cada uno y qué luces hay prendidas.
   Las paredes que quedan entre la cámara y el ambiente se bajan solas; al acercarse hasta estar adentro, vuelven a su alto y aparece el techo.
   El sol entra por las ventanas de verdad: el techo y las paredes bajas igual dan sombra. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { acota, lin, mezcla, suave } from './util.js';
import { MAXL, MAXV, UNIFORMES, habita, materialesDeCasa } from './pisos.js';
import { MUEBLES, RED, despensa, firmaDespensa, firmaSuper, respaldo, silla, taller, tono } from './muebles.js';

const MEDIA_VUELTA = Math.PI,
  seno = Math.sin,
  coseno = Math.cos,
  GRUESO = 0.14,
  h01 = (semilla, otra = 0) => {
    const x = seno(semilla * 127.1 + otra * 311.7) * 43758.5453;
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

const VERTICES_DE_PANTALLA = 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const SOMBREADOR_TELE = `varying vec2 v;uniform float t,on;float h(float n){return fract(sin(n*91.7)*4375.5);}
    void main(){float e=floor(t/3.4),f=fract(t/3.4),a=h(e),b=h(e+3.3);vec2 p=v+vec2((f-.5)*.06*(a-.5),0.);vec3 cie=mix(vec3(.25,.45,.85),vec3(.95,.55,.30),step(.6,a)),s=mix(cie*1.1,cie*.55+.35,p.y);float mo=.42+.10*sin(p.x*7.+e*2.)+.05*sin(p.x*17.+e);vec3 c=mix(mix(vec3(.12,.30,.12),vec3(.42,.36,.20),b)*(.5+p.y),s,smoothstep(mo-.01,mo+.01,p.y));
    if(b>.45){float x=(p.x-.35-.3*a)*1.75,cab=length(vec2(x,p.y-.62))-.12,cu=max(abs(x)-.20-.05*(.45-p.y),p.y-.46);c=mix(c,mix(vec3(.75,.52,.38),vec3(.42,.27,.18),a),smoothstep(.006,-.006,cab));c=mix(c,vec3(.2+.6*a,.25,.55*b),smoothstep(.006,-.006,cu));c=mix(c,vec3(.10,.06,.04),smoothstep(.006,-.006,max(cab,.68-p.y)));}
    if(a<.3)c=mix(c,vec3(.75,.12,.10),step(p.y,.16)*step(.05,p.y));vec3 ap=vec3(.012)+.03*pow(max(0.,1.-length(v-vec2(.8,.9))),3.);gl_FragColor=vec4(mix(ap,c*1.5,on),1.);}`;
const SOMBREADOR_PANTALLA_PRENDIDA =
  'varying vec2 v;void main(){vec2 p=v;vec3 c=vec3(.80,.85,.90);c=mix(c,vec3(.14,.30,.52),step(.90,p.y));c=mix(c,vec3(.92,.94,.96),step(.05,p.x)*step(p.x,.95)*step(.06,p.y)*step(p.y,.85));float f=floor(p.y*22.),l=fract(sin(f*7.3)*99.);c=mix(c,vec3(.32,.38,.45),step(.28,p.x)*step(p.x,.34+l*.5)*step(.4,fract(p.y*22.))*step(p.y,.80)*step(.10,p.y));c=mix(c,vec3(.55,.70,.82),step(.07,p.x)*step(p.x,.22)*step(.12,p.y)*step(p.y,.80));gl_FragColor=vec4(c*.95,1.);}';
const SOMBREADOR_PANTALLA_APAGADA =
  'varying vec2 v;void main(){gl_FragColor=vec4(vec3(.010,.012,.014)+.03*pow(max(0.,1.-length(v-vec2(.8,.9))),3.),1.);}';
const COLORES_DE_COMIDA = ['#a5512b', '#cfa93f', '#6f8c3a'];
function ajustaSombra(sol, nivel) {
  const tamaño = nivel ? 2048 : 1024;
  if (sol.shadow.mapSize.x !== tamaño) {
    sol.shadow.mapSize.set(tamaño, tamaño);
    if (sol.shadow.map) {
      sol.shadow.map.dispose();
      sol.shadow.map = null;
    }
  }
}
function formaMate(piezas) {
  piezas.to(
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
  piezas.to(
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
  piezas.ca(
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
}
function formaPocillo(piezas) {
  piezas.to(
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
  piezas.to(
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
}
function formaLibro(piezas, i) {
  const color = ['#8f3a32', '#35607a', '#4f6e47', '#69507a'][i % 4];
  for (const lado of [-1, 1]) {
    piezas.bo('papel', lado > 0 ? 0.002 : -0.142, -0.1, 0, 0.14, 0.2, 0.004, color, 0.001);
    piezas.bo('papel', lado > 0 ? 0.003 : -0.133, -0.095, 0.004, 0.13, 0.19, 0.012, '#f4efe0', 0.004);
    for (let renglon = 0; renglon < 9; renglon++)
      piezas.bo(
        'papel',
        lado > 0 ? 0.018 : -0.118,
        -0.075 + renglon * 0.017,
        0.0155,
        0.095 - h01(renglon, i) * 0.02,
        0.004,
        0.0012,
        '#8d8778',
        0.0003
      );
  }
}
function formaCelu(piezas) {
  piezas.bo('liso', -0.036, -0.074, 0, 0.072, 0.148, 0.008, '#23282c', 0.006);
  piezas.bo('liso', -0.032, -0.066, 0.008, 0.064, 0.132, 0.0012, '#9fc4d8', 0.003);
}
function formaCepillo(piezas) {
  piezas.pal('liso', [-0.1, 0, 0], [0.055, 0, 0], 0.0045, '#3f8fb5');
  piezas.bo('liso', 0.03, -0.005, 0.003, 0.025, 0.01, 0.012, '#f4f6f6', 0.002);
}
function formaBolsa(piezas) {
  piezas.co('papel', -0.15, -0.09, -0.4, 0.3, 0.18, 0.32, '#ece6d8', 0.05, 0.015, 6);
  piezas.ca(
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
  piezas.co('pelo', -0.1, -0.05, -0.13, 0.07, 0.07, 0.2, '#c08a48', 0.03, 0.005, 5);
  piezas.to(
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
}
function formaPlato(piezas, i) {
  piezas.to(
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
  piezas.co('liso', -0.055, -0.045, 0.008, 0.075, 0.085, 0.03, COLORES_DE_COMIDA[i % 3], 0.018, 0.01, 5);
  piezas.co('liso', 0.005, -0.05, 0.008, 0.055, 0.06, 0.024, COLORES_DE_COMIDA[(i + 2) % 3], 0.014, 0.008, 5);
  piezas.co('liso', 0.0, 0.012, 0.008, 0.06, 0.045, 0.022, '#e6dcc0', 0.013, 0.008, 5);
  piezas.bo('metal', -0.165, -0.09, 0.001, 0.014, 0.18, 0.003, '#d5dadb', 0.001);
  piezas.bo('metal', 0.15, -0.09, 0.001, 0.014, 0.18, 0.003, '#d5dadb', 0.001);
  piezas.to(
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
  piezas.to(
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
}
function formaHojas(piezas) {
  piezas.bo('papel', -0.15, -0.1, 0.001, 0.21, 0.29, 0.003, '#fbf9f1', 0.001, 0.08);
  piezas.bo('papel', 0.02, -0.12, 0.001, 0.16, 0.22, 0.012, '#3f6fa5', 0.003, -0.12);
  for (let renglon = 0; renglon < 8; renglon++)
    piezas.bo('papel', -0.12, -0.07 + renglon * 0.028, 0.0042, 0.13, 0.003, 0.0006, '#6d7782', 0.0002, 0.08);
  piezas.pal('liso', [-0.02, 0.04, 0.008], [0.06, 0.13, 0.008], 0.004, '#d9a432');
}
function formaGuitarra(piezas) {
  const color = '#b5712f';
  piezas.co('brillo', -0.27, -0.045, -0.17, 0.34, 0.09, 0.34, color, 0.13, 0.0, 7);
  piezas.co('brillo', -0.02, -0.045, -0.13, 0.26, 0.09, 0.26, color, 0.1, 0.0, 7);
  piezas.pal('negro', [0.045, 0.046, 0], [0.045, 0.048, 0], 0.045, '#1b1512', 0.045, 20);
  piezas.bo('mueble', 0.2, 0.03, -0.024, 0.44, 0.022, 0.048, '#4a2c1a', 0.004);
  piezas.bo('mueble', 0.63, 0.022, -0.034, 0.14, 0.02, 0.068, '#6b3f22', 0.005);
  piezas.bo('mueble', -0.14, 0.046, -0.05, 0.025, 0.01, 0.1, '#3a2216', 0.003);
  for (let i = 0; i < 6; i++)
    piezas.pal('metal', [-0.13, 0.057, -0.018 + i * 0.0072], [0.64, 0.055, -0.018 + i * 0.0072], 0.0009, '#d9dcdb', 0.0009, 4);
}
function formaTejido(piezas, i) {
  const color = ['#b5553f', '#4d7a96', '#7d9a58', '#c79a3f'][i % 4];
  piezas.bo('pano', -0.085, -0.012, -0.2, 0.17, 0.014, 0.19, color, 0.006);
  for (let hilera = 0; hilera < 7; hilera++) piezas.bo('pano', -0.083, 0.001, -0.19 + hilera * 0.026, 0.166, 0.004, 0.012, color, 0.002);
  piezas.pal('metal', [-0.15, 0.02, 0.05], [0.05, 0, -0.02], 0.0035, '#cfd4d6');
  piezas.pal('metal', [0.15, 0.02, 0.05], [-0.05, 0, -0.02], 0.0035, '#cfd4d6');
}
function formaRegadera(piezas) {
  piezas.to(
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
  piezas.ca(
    'metal',
    [
      [0, 0.17, -0.17],
      [0, 0.27, -0.12],
      [0, 0.36, -0.04]
    ],
    0.011,
    '#5d8a6a'
  );
  piezas.to(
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
  piezas.ca(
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
    piezas.pal(
      'vidrio',
      [(h01(i, 2) - 0.5) * 0.04, 0.385, -0.05],
      [(h01(i, 3) - 0.5) * 0.1, 0.44 + h01(i, 4) * 0.06, -0.3 - h01(i, 5) * 0.08],
      0.0022,
      '#bfe0f0',
      0.0022,
      5
    );
}
function formaArreglo(piezas) {
  piezas.bo('mueble', -0.1, -0.07, 0.001, 0.16, 0.12, 0.09, '#b98a55', 0.005, 0.2);
  piezas.bo('mueble', -0.085, -0.055, 0.085, 0.13, 0.09, 0.012, '#8a6142', 0.004, 0.2);
  piezas.pal('liso', [0.11, -0.05, 0.014], [0.14, 0.03, 0.014], 0.012, '#c9442f', 0.012, 8);
  piezas.pal('metal', [0.14, 0.03, 0.014], [0.165, 0.1, 0.014], 0.004, '#cfd4d6');
  for (let i = 0; i < 4; i++)
    piezas.pal('metal', [0.08 + i * 0.025, 0.13, 0.002], [0.08 + i * 0.025, 0.13, 0.01], 0.006, '#b9bfc2', 0.006, 8);
}
function formaTermo(piezas) {
  piezas.to(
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
  piezas.to(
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
}
function formaJuego(piezas) {
  [
    ['#c9442f', -0.12, 0.02, 0],
    ['#3f78b5', 0.02, 0.06, 0],
    ['#e0ae35', -0.04, -0.08, 0],
    ['#5f9a45', -0.05, 0.0, 0.062],
    ['#c9442f', 0.13, -0.06, 0]
  ].forEach(([color, x, y, z], i) => piezas.bo('liso', x, y, z + 0.001, 0.062, 0.062, 0.06, color, 0.006, i * 0.5));
  piezas.bo('liso', 0.08, 0.1, 0.018, 0.15, 0.07, 0.035, '#3f78b5', 0.012, 0.4);
  piezas.bo('liso', 0.11, 0.11, 0.05, 0.07, 0.06, 0.03, '#dfe6ea', 0.01, 0.4);
  for (const [x, y] of [
    [0.09, 0.09],
    [0.2, 0.05],
    [0.12, 0.18],
    [0.24, 0.135]
  ])
    piezas.pal('negro', [x, y - 0.008, 0.018], [x, y + 0.008, 0.018], 0.018, '#1d2022', 0.018, 12);
}
// la escena, la cámara, los materiales y el sol
async function armaEscena(interior) {
  const { aire, renderizador } = interior;
  const escena = new THREE.Scene(),
    camara = new THREE.PerspectiveCamera(34, 1, 0.1, 900),
    materiales = await materialesDeCasa(aire, Math.min(8, renderizador.capabilities.getMaxAnisotropy()));
  const puebloJuego = window.Pueblo,
    datosInterior = window.Interior;
  {
    const generador = new THREE.PMREMGenerator(renderizador),
      ambiente = new RoomEnvironment();
    escena.environment = generador.fromScene(ambiente, 0.03).texture;
    ambiente.dispose && ambiente.dispose();
    generador.dispose();
  }
  await aire();
  const sol = new THREE.DirectionalLight(0xffffff, 3);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  sol.shadow.bias = -0.0004;
  sol.shadow.normalBias = 0.018;
  sol.shadow.radius = 2.6;
  escena.add(sol, sol.target);
  Object.assign(interior, { escena, materiales, sol, camara, puebloJuego, datosInterior });
}
function vistePasto(interior) {
  const { materiales, uAire, uRect } = interior;
  {
    const anterior = materiales.pasto.onBeforeCompile;
    materiales.pasto.onBeforeCompile = function (programa, dibujante) {
      anterior.call(this, programa, dibujante);
      programa.uniforms.uF = uAire;
      programa.uniforms.uR = uRect;
      programa.fragmentShader =
        'uniform vec3 uF;uniform vec4 uR;' +
        programa.fragmentShader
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
  const pasto = new THREE.Mesh(new THREE.CircleGeometry(420, 48).rotateX(-MEDIA_VUELTA / 2), materiales.pasto);
  Object.assign(interior, { pasto });
}
function armaCieloYPasto(interior) {
  const { cielo, escena, materiales } = interior;
  const domo = new THREE.Mesh(cielo.domo.geometry, cielo.domo.material);
  domo.frustumCulled = false;
  domo.renderOrder = 12;
  escena.add(domo);
  materiales.llama = new THREE.MeshBasicMaterial({ vertexColors: true });
  materiales.llama.color.setScalar(3.2);
  const tapa = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
  // el pasto de afuera, que se pierde en el aire
  const uAire = { value: new THREE.Color() };
  const uRect = { value: new THREE.Vector4(5, 4, 5, 4) };
  Object.assign(interior, { uAire, uRect });
  vistePasto(interior);
  const { pasto } = interior;
  pasto.geometry.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(new Float32Array(pasto.geometry.attributes.position.count * 3).fill(1), 3)
  );
  pasto.receiveShadow = true;
  pasto.position.y = -0.13;
  escena.add(pasto);
  Object.assign(interior, { tapa, uRect, uAire });
}
// pantallas y objetos sueltos
function armaPantallas(interior) {
  const uReloj = { value: 0 },
    mTele = new THREE.ShaderMaterial({
      uniforms: { t: uReloj, on: { value: 0 } },
      vertexShader: VERTICES_DE_PANTALLA,
      fragmentShader: SOMBREADOR_TELE
    });
  const materialPantalla = prendida =>
      new THREE.ShaderMaterial({
        uniforms: {},
        vertexShader: mTele.vertexShader,
        fragmentShader: prendida ? SOMBREADOR_PANTALLA_PRENDIDA : SOMBREADOR_PANTALLA_APAGADA
      }),
    pantallaOn = materialPantalla(1),
    pantallaOff = materialPantalla(0);
  Object.assign(interior, { pantallaOff, mTele, uReloj, pantallaOn });
}
function armaObjetosDeMano(interior) {
  const { materiales, escena } = interior;
  const suelto = arma_ => {
    const taller_ = taller();
    arma_(taller_);
    const grupo = new THREE.Group();
    for (const nombre in taller_.J) {
      const malla_ = new THREE.Mesh(taller_.J[nombre].geo(), materiales[nombre]);
      malla_.castShadow = nombre !== 'vidrio' && nombre !== 'llama';
      malla_.receiveShadow = true;
      malla_.matrixAutoUpdate = true;
      grupo.add(malla_);
    }
    return grupo;
  };
  const OBJETOS = {
    mate: () => suelto(formaMate),
    pocillo: () => suelto(formaPocillo),
    libro: i => suelto(t => formaLibro(t, i)),
    celu: () => suelto(formaCelu),
    cepillo: () => suelto(formaCepillo),
    bolsa: () => suelto(formaBolsa),
    plato: i => suelto(t => formaPlato(t, i)),
    hojas: () => suelto(formaHojas),
    guitarra: () => suelto(formaGuitarra),
    tejido: i => suelto(t => formaTejido(t, i)),
    regadera: () => suelto(formaRegadera),
    arreglo: () => suelto(formaArreglo),
    termo: () => suelto(formaTermo),
    juego: () => suelto(formaJuego)
  };
  const guardados = {},
    usados = {},
    toma = (nombre, i = 0) => {
      const lista = guardados[nombre] || (guardados[nombre] = []),
        turno = (usados[nombre] = usados[nombre] || 0);
      usados[nombre]++;
      if (!lista[turno]) {
        lista[turno] = OBJETOS[nombre](i || turno);
        escena.add(lista[turno]);
      }
      lista[turno].visible = true;
      return lista[turno];
    };
  Object.assign(interior, { usados, toma, guardados });
}
function armaHumo(interior) {
  const { escena } = interior;
  const humoT = (() => {
      const lienzo = document.createElement('canvas');
      lienzo.width = lienzo.height = 64;
      const x = lienzo.getContext('2d'),
        degrade = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      degrade.addColorStop(0, 'rgba(255,255,255,.55)');
      degrade.addColorStop(0.5, 'rgba(255,255,255,.18)');
      degrade.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = degrade;
      x.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(lienzo);
    })(),
    humo = Array.from({ length: 7 }, () => {
      const nube = new THREE.Sprite(new THREE.SpriteMaterial({ map: humoT, transparent: true, depthWrite: false, opacity: 0 }));
      nube.visible = false;
      escena.add(nube);
      return nube;
    });
  Object.assign(interior, { humo });
}
function armaEstadoDeLaCasa(interior) {
  const { escena, materiales } = interior;
  interior.planta = null;
  interior.armada = null;
  let meta = { x: 0, y: 0.5, z: 0, r: 14, a: 0.62, e: 0.74 };
  let actual = { ...meta };
  interior.fit = 14;
  interior.tiempoCasa = 0;
  let gris = 0;

  const suelta = () => {
    if (!interior.armada) return;
    interior.armada.raiz.traverse(o => {
      if (o.geometry && !o.userData.fija) o.geometry.dispose();
    });
    interior.armada.lums.forEach(m => m.dispose());
    escena.remove(interior.armada.raiz);
    interior.armada = null;
  };
  const malla = (taller_, padre, sombra = true) => {
    for (const nombre in taller_.J) {
      const malla_ = new THREE.Mesh(taller_.J[nombre].geo(), materiales[nombre]);
      malla_.name = nombre;
      malla_.castShadow = sombra && !/vidrio|llama/.test(nombre);
      malla_.receiveShadow = nombre !== 'llama';
      if (nombre === 'vidrio') malla_.renderOrder = 5;
      padre.add(malla_);
    }
    return padre;
  };
  Object.assign(interior, { suelta, malla, meta, actual });
}
// cámara
function armaMiradas(interior) {
  const { camara } = interior;
  interior.anchoVista = 1;
  interior.altoVista = 1;

  const proyectado = new THREE.Vector3(),
    puntero = new THREE.Vector2(),
    rayo = new THREE.Raycaster(),
    golpe = new THREE.Vector3(),
    llano = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
    ojoDe = punto => [
      punto.x + seno(punto.a) * coseno(punto.e) * punto.r,
      punto.y + seno(punto.e) * punto.r,
      punto.z + coseno(punto.a) * coseno(punto.e) * punto.r
    ],
    apunta = punto => {
      const mirada = ojoDe(punto);
      camara.position.set(mirada[0], Math.max(0.12, mirada[1]), mirada[2]);
      camara.lookAt(punto.x, punto.y, punto.z);
      camara.updateMatrixWorld();
    },
    enPant = (x, y, z) => {
      proyectado.set(x, y, z).project(camara);
      return proyectado.z > 1 ? null : [((proyectado.x + 1) / 2) * interior.anchoVista, ((1 - proyectado.y) / 2) * interior.altoVista];
    };
  Object.assign(interior, { apunta, enPant, ojoDe, puntero, rayo, llano, golpe });
}
function armaEncuadre(interior) {
  const { camara, meta, puebloJuego, apunta, enPant } = interior;
  function mide(ancho, alto) {
    interior.anchoVista = ancho;
    interior.altoVista = alto;
    camara.aspect = ancho / alto;
    camara.updateProjectionMatrix();
    if (interior.armada) {
      const antes = interior.fit;
      encuadra();
      meta.r *= interior.fit / antes;
    }
  }
  function vista() {
    const corrido = puebloJuego.inset[0];
    if (corrido && interior.anchoVista > 760)
      camara.setViewOffset(interior.anchoVista, interior.altoVista, corrido / 2, 0, interior.anchoVista, interior.altoVista);
    else if (camara.view) camara.clearViewOffset();
  }
  function encuadra() {
    if (!interior.planta) return;
    vista();
    const corrido = interior.anchoVista > 760 ? puebloJuego.inset[0] : 0,
      altoPared = interior.planta.H || 2.55,
      punto = { x: interior.planta.An / 2, y: 0.45, z: interior.planta.D / 2, a: 0.62, e: 0.74 };
    for (let radio = 5; radio < 46; radio += 0.4) {
      apunta({ ...punto, r: radio });
      let entra = 1;
      for (const x of [0, interior.planta.An])
        for (const z of [0, interior.planta.D])
          for (const y of [0, altoPared]) {
            if (y && x && z) continue;
            const punto = enPant(x, y, z);
            if (
              !punto ||
              punto[0] < 18 ||
              punto[0] > interior.anchoVista - corrido - 18 ||
              punto[1] < 26 ||
              punto[1] > interior.altoVista - 16
            )
              entra = 0;
          }
      if (entra) {
        interior.fit = radio;
        return;
      }
    }
    interior.fit = 24;
  }
  Object.assign(interior, { encuadra, vista, mide });
}
function armaGiro(interior) {
  const { meta, ojoDe, actual } = interior;
  interior.quieta = 0;

  const cerca = () => meta.r < 1.9,
    gira = (correX, correY) => {
      interior.quieta = 5;
      if (cerca()) {
        const mirada = ojoDe(meta);
        meta.a += correX * 0.0045;
        meta.e = acota(meta.e - correY * 0.0035, -0.9, 0.9);
        const llano_ = coseno(meta.e) * meta.r,
          antes = { ...meta };
        meta.x = mirada[0] - seno(meta.a) * llano_;
        meta.z = mirada[2] - coseno(meta.a) * llano_;
        meta.y = mirada[1] - seno(meta.e) * meta.r;
        for (const i of ['x', 'y', 'z']) actual[i] += meta[i] - antes[i];
        actual.a = meta.a;
        actual.e = meta.e;
      } else {
        meta.a -= correX * 0.0055;
        meta.e = acota(meta.e + correY * 0.0045, 0.06, 1.5);
      }
    };
  Object.assign(interior, { gira });
}
function armaAcercamiento(interior) {
  const { meta, puntero, rayo, camara, llano, golpe, puebloJuego } = interior;
  const limita = () => {
      meta.x = acota(meta.x, -0.5, interior.planta.An + 0.5);
      meta.z = acota(meta.z, -0.5, interior.planta.D + 0.5);
    },
    acerca = (factor, enX, enY) => {
      const radio = acota(meta.r * factor, 1.1, interior.fit * 1.35),
        cambio = radio / meta.r;
      if (cambio < 1 && enX !== undefined) {
        puntero.set((enX / interior.anchoVista) * 2 - 1, 1 - (enY / interior.altoVista) * 2);
        rayo.setFromCamera(puntero, camara);
        llano.constant = -0.6;
        if (rayo.ray.intersectPlane(llano, golpe)) {
          meta.x = golpe.x + (meta.x - golpe.x) * cambio;
          meta.z = golpe.z + (meta.z - golpe.z) * cambio;
        }
      } else if (cambio > 1) {
        const piezas = acota((radio - meta.r) / Math.max(0.5, interior.fit - meta.r + radio - meta.r), 0, 1);
        meta.x += (interior.planta.An / 2 - meta.x) * piezas;
        meta.z += (interior.planta.D / 2 - meta.z) * piezas;
      }
      meta.r = radio;
      meta.y = mezcla(1.45, 0.45, suave(1.2, 6, radio));
      if (cambio < 1 && radio < 5) meta.e += (0.16 - meta.e) * acota((1 - cambio) * 2.2 * (1 - radio / 6), 0, 1);
      if (cambio > 1 && radio > 2) meta.e = Math.max(meta.e, acota(radio * 0.06, 0, 0.6));
      limita();
    };
  const corre = (correX, correY) => {
    const paso = Math.max(meta.r, 2) * 0.0013,
      cosA = coseno(meta.a),
      senA = seno(meta.a);
    meta.x += -correX * paso * cosA - correY * paso * senA;
    meta.z += correX * paso * senA - correY * paso * cosA;
    limita();
    puebloJuego.sigue !== null && Math.hypot(correX, correY) > 3 && (puebloJuego.sigue = null);
  };
  Object.assign(interior, { acerca, corre, limita });
}
// mouse y teclado
function armaPunteros(interior) {
  const { sobre } = interior;
  const dedos = new Map();
  interior.apretado = null;
  interior.junto = 0;
  interior.ultimoSobre = 0;
  interior.tocables = [];

  const posicionDe = evento => {
    const caja = sobre.getBoundingClientRect();
    return [evento.clientX - caja.left, evento.clientY - caja.top];
  };
  const que = (x, y) => {
    let mejor = null,
      menor = 1;
    for (const tocable of interior.tocables) {
      const distancia = Math.hypot((x - tocable.x) / tocable.w, (y - tocable.y) / tocable.h);
      if (distancia < menor) {
        menor = distancia;
        mejor = tocable;
      }
    }
    return mejor;
  };
  Object.assign(interior, { dedos, que, posicionDe });
}
function aprieta(interior, lienzo, evento) {
  const { dedos } = interior;
  lienzo.focus({ preventScroll: true });
  dedos.set(evento.pointerId, [evento.clientX, evento.clientY]);
  try {
    lienzo.setPointerCapture(evento.pointerId);
  } catch (x) {
    /* ya se soltó */
  }
  interior.junto = 0;
  interior.apretado = dedos.size === 1 ? { x: evento.clientX, y: evento.clientY, b: evento.button } : null;
  if (evento.button === 1) evento.preventDefault();
}
function pasaPorEncima(interior, evento, lienzo, avisa) {
  const { que, posicionDe } = interior;
  if (evento.timeStamp - interior.ultimoSobre > 40) {
    interior.ultimoSobre = evento.timeStamp;
    const tocado = que(...posicionDe(evento));
    lienzo.style.cursor = tocado ? 'pointer' : 'grab';
    avisa.sobre && avisa.sobre(tocado ? [0, 0, 0, 0, tocado.id, tocado.nom, tocado.que] : null, evento);
  }
}
function mueveElPuntero(interior, evento, lienzo, avisa) {
  const { dedos, acerca, gira, corre } = interior;
  const previo = dedos.get(evento.pointerId);
  if (!previo) {
    pasaPorEncima(interior, evento, lienzo, avisa);
    return;
  }
  if (interior.apretado) {
    if (Math.hypot(evento.clientX - interior.apretado.x, evento.clientY - interior.apretado.y) < 6) return;
    interior.apretado = null;
    avisa.sobre && avisa.sobre(null);
    lienzo.style.cursor = 'grabbing';
  }
  const correX = evento.clientX - previo[0],
    correY = evento.clientY - previo[1];
  dedos.set(evento.pointerId, [evento.clientX, evento.clientY]);
  if (dedos.size === 2) {
    const [uno, dos] = [...dedos.values()],
      distancia = Math.hypot(uno[0] - dos[0], uno[1] - dos[1]);
    if (interior.junto && distancia > 1) acerca(interior.junto / distancia);
    interior.junto = distancia;
    gira(correX / 2, correY / 2);
  } else if (evento.buttons & 6 || evento.shiftKey) gira(correX, correY);
  else corre(correX, correY);
}
function sueltaElPuntero(interior, tipo, evento, avisa, lienzo) {
  const { que, posicionDe, dedos } = interior;
  if (tipo === 'pointerup' && interior.apretado && interior.apretado.b === 0) {
    const tocado = que(...posicionDe(evento));
    if (tocado) {
      avisa.sobre && avisa.sobre(null);
      avisa.toca(tocado.id, interior.armada.casa);
    }
  }
  interior.apretado = null;
  dedos.delete(evento.pointerId);
  interior.junto = 0;
  lienzo.style.cursor = 'grab';
}
function tocaUnaTecla(interior, evento) {
  const { gira, acerca, meta } = interior;
  const flechaTecla = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }[evento.key];
  if (flechaTecla) gira(...flechaTecla);
  else if (evento.key === '+' || evento.key === '=') acerca(0.85);
  else if (evento.key === '-') acerca(1.18);
  else if (evento.key === '0')
    Object.assign(meta, { x: interior.planta.An / 2, z: interior.planta.D / 2, y: 0.45, r: interior.fit, a: 0.62, e: 0.74 });
  else return;
  evento.preventDefault();
}
function alEvento(interior, tipo, evento, lienzo) {
  const { que, posicionDe, acerca } = interior;

  if (!interior.armada) return;
  const avisa = interior.armada.on || {};
  if (tipo === 'pointerdown') {
    aprieta(interior, lienzo, evento);
  } else if (tipo === 'pointermove') {
    mueveElPuntero(interior, evento, lienzo, avisa);
  } else if (tipo === 'pointerup' || tipo === 'pointercancel') {
    sueltaElPuntero(interior, tipo, evento, avisa, lienzo);
  } else if (tipo === 'pointerleave') avisa.sobre && avisa.sobre(null);
  else if (tipo === 'contextmenu') evento.preventDefault();
  else if (tipo === 'wheel') {
    evento.preventDefault();
    acerca(Math.exp(acota(evento.deltaMode ? evento.deltaY * 32 : evento.deltaY, -120, 120) * 0.0013), ...posicionDe(evento));
  } else if (tipo === 'dblclick') {
    if (!que(...posicionDe(evento))) acerca(0.5, ...posicionDe(evento));
  } else if (tipo === 'keydown') {
    tocaUnaTecla(interior, evento);
  }
}
function telaDeFrazada(cama) {
  const ancho = cama.w + 0.03,
    desdeX = cama.x - 0.015,
    desdeY = cama.y + 0.54,
    hastaY = cama.y + cama.d + 0.012,
    CELDAS_X = 22,
    CELDAS_Y = 26,
    cuantos = (CELDAS_X + 1) * (CELDAS_Y + 1),
    geometria = new THREE.BufferGeometry(),
    puntos = new Float32Array(cuantos * 3),
    uvs = new Float32Array(cuantos * 2),
    tintes = new Float32Array(cuantos * 3),
    indices = [],
    colorTela = lin(cama.frazada),
    blanco = lin('#f7f4ec'),
    colorRaya = tono(cama.frazada, 1.22);
  const perfil = alAncho => {
    const LADO = 0.19,
      armador = alAncho * (ancho + 2 * LADO);
    return armador < LADO ? [0, -(LADO - armador)] : armador > LADO + ancho ? [ancho, -(armador - LADO - ancho)] : [armador - LADO, 0];
  };
  for (let j = 0; j <= CELDAS_Y; j++)
    for (let i = 0; i <= CELDAS_X; i++) {
      const indice = j * (CELDAS_X + 1) + i,
        color = j < 3 ? blanco : j % 7 === 5 ? colorRaya : colorTela;
      tintes.set(color, indice * 3);
      const alAncho = (i / CELDAS_X) * (ancho + 0.38),
        largoV = (j / CELDAS_Y) * (hastaY - desdeY + 0.16);
      uvs[indice * 2] = alAncho;
      uvs[indice * 2 + 1] = largoV;
      if (i < CELDAS_X && j < CELDAS_Y)
        indices.push(indice, indice + CELDAS_X + 1, indice + 1, indice + 1, indice + CELDAS_X + 1, indice + CELDAS_X + 2);
    }
  geometria.setAttribute('position', new THREE.BufferAttribute(puntos, 3));
  geometria.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometria.setAttribute('color', new THREE.BufferAttribute(tintes, 3));
  geometria.setIndex(indices);
  return { geometria, y1: hastaY, y0: desdeY, CELDAS_Y, CELDAS_X, perfil, ancho, x0: desdeX, puntos };
}
function bultoEn(cuerpos, desdeX, enX, desdeY, enY, cama) {
  let bulto = 0;
  for (const [x, cuanto, largoCuerpo] of cuerpos) {
    const correX = desdeX + enX - x,
      alLargo = desdeY + enY - cama.y,
      tramo = alLargo / largoCuerpo,
      anchoCuerpo = tramo < 0.3 ? 0.3 : tramo < 0.6 ? 0.35 : 0.29,
      altoCuerpo =
        tramo < 0.7 ? 0.24 : tramo < 1.08 ? mezcla(0.24, 0.315, suave(0.72, 0.9, tramo)) : 0.315 * Math.max(0, 1 - (tramo - 1.08) * 9);
    bulto = Math.max(bulto, cuanto * altoCuerpo * Math.exp(-((correX / anchoCuerpo) ** 4)) * (1 + seno(correX * 40 + alLargo * 9) * 0.025));
  }
  return { bulto };
}
function acomodaFrazada(hastaY, desdeY, CELDAS_Y, CELDAS_X, perfil, ancho, cuerpos, desdeX, cama, puntos) {
  const largo = hastaY - desdeY;
  for (let j = 0; j <= CELDAS_Y; j++)
    for (let i = 0; i <= CELDAS_X; i++) {
      const indice = (j * (CELDAS_X + 1) + i) * 3,
        [enX, cuelga] = perfil(i / CELDAS_X),
        largoV = (j / CELDAS_Y) * (largo + 0.16),
        enY = Math.min(largoV, largo),
        cae = Math.max(0, largoV - largo);
      let alto = 0.452 + seno(enX * 9 + enY * 4) * 0.004 + seno(enY * 13 + enX * 5) * 0.003;
      const borde = Math.min(enX, ancho - enX);
      alto -= 0.022 * Math.exp(-borde * 26) + 0.02 * Math.exp(-(largo - enY) * 24);
      const { bulto } = bultoEn(cuerpos, desdeX, enX, desdeY, enY, cama);
      alto += bulto;
      if (cuerpos.length && largoV < 0.1) alto += 0.02;
      const cuelgaAlLado = cuelga < 0 ? 1 : 0;
      puntos[indice] = desdeX + enX + (cuelgaAlLado ? (enX < 0.01 ? -1 : 1) * (0.012 + 0.012 * seno(largoV * 17) * (-cuelga / 0.19)) : 0);
      puntos[indice + 1] = alto + cuelga - cae;
      puntos[indice + 2] = desdeY + enY + (cae > 0 ? 0.012 + (0.01 * seno(enX * 19) * cae) / 0.16 : 0);
    }
}
// la frazada: una tela sobre la cama que toma la forma de quien está abajo
function frazada(interior, cama, padre) {
  const { materiales } = interior;

  const { geometria, y1: hastaY, y0: desdeY, CELDAS_Y, CELDAS_X, perfil, ancho, x0: desdeX, puntos } = telaDeFrazada(cama);
  const malla = new THREE.Mesh(geometria, materiales.cortina);
  malla.castShadow = malla.receiveShadow = true;
  padre.add(malla);
  malla.frustumCulled = false;
  const frazada = { o: cama, firma: 'x' };
  frazada.pone = cuerpos => {
    // l: quién está acostado: [x, cuánto, largo]
    const firma = cuerpos.map(q => q.map(v => v.toFixed(2)).join()).join('|');
    if (firma === frazada.firma) return;
    frazada.firma = firma;
    acomodaFrazada(hastaY, desdeY, CELDAS_Y, CELDAS_X, perfil, ancho, cuerpos, desdeX, cama, puntos);
    geometria.attributes.position.needsUpdate = true;
    geometria.computeVertexNormals();
  };
  frazada.pone([]);
  return frazada;
}
function empiezaLaObra(interior, obra) {
  const { suelta, escena } = interior;
  const { vivos } = obra;
  suelta();
  const plano = (interior.planta = vivos.planta),
    raiz = new THREE.Group(),
    altoPared = plano.H || 2.55,
    W = vivos.W,
    anchoCasa = plano.An,
    fondoCasa = plano.D,
    esEdificio = !!plano.ed,
    villa = !esEdificio && plano.niv === 0;
  escena.add(raiz);
  interior.armada = {
    raiz,
    p: plano,
    H: altoPared,
    autos: [],
    lums: [],
    pan: [],
    des: null,
    sillas: [],
    fraz: [],
    muros: [],
    tele: null,
    llama: null,
    alac: null
  };
  Object.assign(obra, { raiz, plano, villa, anchoCasa, fondoCasa, esEdificio, altoPared, W });
}
// pisos
function armaPisos(obra, interior) {
  const { raiz, plano, villa, anchoCasa, fondoCasa } = obra;
  const { malla } = interior;
  const grupo = (padre = raiz) => {
    const grupo = new THREE.Group();
    padre.add(grupo);
    return grupo;
  };
  // pisos
  const pisoTaller = taller();
  plano.salas.forEach(cuarto => {
    const solado = villa
        ? 'cemento'
        : cuarto.t === 'bano' || cuarto.t === 'cocina'
          ? 'ceramica'
          : cuarto.t === 'local'
            ? /^#[ab]/.test(cuarto.col[0])
              ? 'cemento'
              : 'ceramica'
            : 'parquet',
      color = villa
        ? '#b3aa9b'
        : cuarto.t === 'bano'
          ? '#cfdcdc'
          : cuarto.t === 'cocina'
            ? '#e2d6bf'
            : cuarto.t === 'local'
              ? cuarto.col[0]
              : cuarto.t === 'cuarto'
                ? '#c99a6c'
                : plano.niv === 2
                  ? '#d0a878'
                  : '#bd8c5e',
      esquinas = [
        [cuarto.x0, cuarto.y1, 0],
        [cuarto.x1, cuarto.y1, 0],
        [cuarto.x1, cuarto.y0, 0],
        [cuarto.x0, cuarto.y0, 0]
      ];
    pisoTaller.po(
      solado,
      esquinas,
      tono(color, 1),
      esquinas.map(z => [z[0], z[1]])
    );
  });
  pisoTaller.bo('cemento', -GRUESO, -GRUESO, -0.5, anchoCasa + 2 * GRUESO, fondoCasa + 2 * GRUESO, 0.497, '#a59d92', 0.004);
  const xEntrada = plano.entrada[0];
  pisoTaller.bo('cemento', xEntrada - 0.75, fondoCasa + GRUESO, -0.5, 1.5, 0.9, 0.44, '#b3aca0', 0.01);
  pisoTaller.bo('pelo', xEntrada - 0.42, fondoCasa - 0.55, 0.001, 0.84, 0.44, 0.016, '#6a5138', 0.004);
  malla(pisoTaller, grupo(), false);
  Object.assign(obra, { xEntrada, grupo });
}
// ventanas y puerta: agujeros en las paredes. Lado: 0 fondo, 1 izquierda, 2 frente, 3 derecha
function ubicaAberturas(obra) {
  const { plano, xEntrada, esEdificio, anchoCasa, fondoCasa, villa } = obra;
  const anchoVentana = plano.niv === 2 ? 1.5 : plano.niv ? 1.1 : 0.75,
    altoVentana = plano.niv ? 1.05 : 0.7,
    ventanas = plano.ven.map(([t, m]) => ({ l: t, m, an: anchoVentana, z: 1.12, al: altoVentana })),
    ultimaSala = plano.salas.at(-1),
    puerta = { l: 2, m: xEntrada, an: esEdificio ? 1.8 : 0.92, z: 0, al: 2.08, pu: 1 };
  if (esEdificio) {
    const cuantas = Math.max(1, Math.floor(anchoCasa / 3.4));
    for (let i = 0; i < cuantas; i++) {
      const medio = (anchoCasa * (i + 0.5)) / cuantas;
      if (Math.abs(medio - xEntrada) > 1.9) ventanas.push({ l: 2, m: medio, an: 2, z: 0.7, al: 1.6 });
    }
    ventanas.push({ l: 3, m: fondoCasa * 0.3, an: 1.6, z: 1, al: 1.2 }, { l: 3, m: fondoCasa * 0.72, an: 1.6, z: 1, al: 1.2 });
    if (plano.ed === 'iglesia') for (const medio of [4.4, 6.8, 9.2]) ventanas.push({ l: 1, m: medio, an: 0.9, z: 1.35, al: 1.5, vit: 1 });
  } else {
    const medio = xEntrada > anchoCasa / 2 ? (ultimaSala.x0 + xEntrada) / 2 - 0.4 : (xEntrada + anchoCasa) / 2 + 0.2;
    if (medio - anchoVentana / 2 > 0.3 && medio + anchoVentana / 2 < anchoCasa - 0.3 && Math.abs(medio - xEntrada) > anchoVentana / 2 + 0.6)
      ventanas.push({ l: 2, m: medio, an: anchoVentana, z: 1.12, al: altoVentana });
    ventanas.push({ l: 3, m: (plano.yi + fondoCasa) / 2, an: anchoVentana, z: 1.12, al: altoVentana });
  }
  const salaEn = (x, y) => {
      const i = plano.salas.findIndex(r => x >= r.x0 && x < r.x1 && y >= r.y0 && y < r.y1);
      return i < 0 ? plano.salas.length - 1 : i;
    },
    pinta = cuarto =>
      cuarto.t === 'bano' && plano.niv
        ? '#d3e1e2'
        : cuarto.t === 'cocina' && plano.niv
          ? '#eee7d6'
          : plano.niv && !esEdificio && cuarto.t === 'cuarto'
            ? ['#dbe3e8', '#eadaca', '#d8e3d2'][plano.salas.indexOf(cuarto) % 3]
            : plano.pared,
    materialPared = villa ? 'tablas' : 'pared';
  Object.assign(obra, { ventanas, puerta, salaEn, pinta, materialPared });
}
// cuánto se aleja hacia afuera (cerca_ y lejos); negativo es hacia adentro
function armaTramo(obra) {
  const { fondoCasa, anchoCasa } = obra;
  const tramo = (taller_, lado, desde, hasta, desdeZ, hastaZ, mat, color, cerca_ = 0, lejos = GRUESO) => {
    if (hasta - desde < 0.004 || hastaZ - desdeZ < 0.004) return;
    const destino = taller_.b(mat),
      ancho = hasta - desde,
      medio = (desde + hasta) / 2,
      fuera = (cerca_ + lejos) / 2,
      espesor = lejos - cerca_;
    if (lado === 0) destino.caja(medio, desdeZ, -fuera, ancho, hastaZ - desdeZ, espesor, color);
    else if (lado === 1) destino.caja(-fuera, desdeZ, medio, espesor, hastaZ - desdeZ, ancho, color);
    else if (lado === 2) destino.caja(medio, desdeZ, fondoCasa + fuera, ancho, hastaZ - desdeZ, espesor, color);
    else destino.caja(anchoCasa + fuera, desdeZ, medio, espesor, hastaZ - desdeZ, ancho, color);
  };
  Object.assign(obra, { tramo });
}
function armaPliegue(PLIEGUES, desdeU, hastaU, hueco, i, telaAbajo, telaArriba, puntoTela, barra, tela) {
  const onda = j => {
      const parte = j / PLIEGUES;
      return [mezcla(desdeU, hastaU, parte), 0.092 + seno(parte * 34 + hueco.m) * 0.02];
    },
    [uDesde, salienteDesde] = onda(i),
    [uHasta, salienteHasta] = onda(i + 1),
    altura = z => (z - telaAbajo) / (telaArriba - telaAbajo),
    abre = z => 1 + (1 - altura(z)) * 0.35,
    brillo = 0.82 + 0.22 * (0.5 + 0.5 * coseno(((i + 0.5) / PLIEGUES) * 34 + hueco.m));
  const A = puntoTela(uDesde, telaAbajo, 0.092 + (salienteDesde - 0.092) * abre(telaAbajo)),
    B = puntoTela(uHasta, telaAbajo, 0.092 + (salienteHasta - 0.092) * abre(telaAbajo)),
    esqC = puntoTela(uHasta, telaArriba, salienteHasta),
    esqD = puntoTela(uDesde, telaArriba, salienteDesde);
  barra.cara(
    A,
    B,
    esqC,
    esqD,
    tela.map(z => z * brillo)
  );
}
function armaCortina(obra, cuarto, taller_, hastaZ, desdeZ, lado, desde, hasta, hueco) {
  const { plano, fondoCasa, anchoCasa } = obra;
  const tela = lin(['#b9634f', '#6388a0', '#cdb27c'][plano.salas.indexOf(cuarto) % 3]),
    barra = taller_.b('cortina'),
    telaArriba = hastaZ + 0.16,
    telaAbajo = cuarto.t === 'bano' ? desdeZ - 0.1 : desdeZ - 0.22;
  const puntoTela = (aLoLargo, z, saliente) =>
    lado === 0
      ? [aLoLargo, z, saliente]
      : lado === 1
        ? [saliente, z, aLoLargo]
        : lado === 2
          ? [aLoLargo, z, fondoCasa - saliente]
          : [anchoCasa - saliente, z, aLoLargo];
  for (const paño of [-1, 1]) {
    const desdeU = paño < 0 ? desde - 0.2 : hasta + 0.2,
      hastaU = paño < 0 ? desde + hueco.an * 0.14 : hasta - hueco.an * 0.14,
      PLIEGUES = 22;
    for (let i = 0; i < PLIEGUES; i++) {
      armaPliegue(PLIEGUES, desdeU, hastaU, hueco, i, telaAbajo, telaArriba, puntoTela, barra, tela);
    }
  }
  const puntaUno = puntoTela(desde - 0.26, telaArriba + 0.015, 0.092),
    puntaDos = puntoTela(hasta + 0.26, telaArriba + 0.015, 0.092);
  taller_.b('metal').tubo(puntaUno, puntaDos, 0.011, 0.011, 10, lin('#a88a52'));
  for (const punta of [puntaUno, puntaDos])
    taller_
      .b('metal')
      .tubo(
        [punta[0] - 0.02 * (lado % 2 ? 0 : 1), punta[1], punta[2] - 0.02 * (lado % 2)],
        [punta[0] + 0.02 * (lado % 2 ? 0 : 1), punta[1], punta[2] + 0.02 * (lado % 2)],
        0.02,
        0.02,
        10,
        lin('#a88a52')
      );
}
function armaPuerta(obra, desde, hasta, taller_, lado, hastaZ, marco, hueco) {
  const { tramo, esEdificio, plano, fondoCasa } = obra;
  for (const [jamba, jamba2] of [
    [desde, desde + 0.05],
    [hasta - 0.05, hasta]
  ])
    tramo(taller_, lado, jamba, jamba2, 0, hastaZ, 'liso', marco, -0.02, GRUESO + 0.01);
  tramo(taller_, lado, desde, hasta, hastaZ - 0.05, hastaZ, 'liso', marco, -0.02, GRUESO + 0.01);
  if (esEdificio) {
    tramo(taller_, lado, desde + 0.05, hasta - 0.05, 0.01, hastaZ - 0.05, 'vidrio', lin('#cfe3e8'), 0.06, 0.072);
    tramo(taller_, lado, hueco.m - 0.025, hueco.m + 0.025, 0, hastaZ - 0.05, 'liso', marco, 0.04, 0.09);
  } else {
    tramo(taller_, lado, desde + 0.05, hasta - 0.05, 0.01, hastaZ - 0.05, 'mueble', lin(plano.mad), 0.04, 0.085);
    for (const [franjaA, franjaB] of [
      [0.15, 0.95],
      [1.1, 1.85]
    ])
      tramo(taller_, lado, desde + 0.17, hasta - 0.17, franjaA, franjaB, 'mueble', tono(plano.mad, 1.15), 0.03, 0.05);
    taller_.ci('metal', hasta - 0.13, fondoCasa + 0.012, 0.98, 1.02, 0.018, 0.018, '#d0b25e');
  }
}
function armaMarcoDeVentana(obra, desde, hasta, desdeZ, hastaZ, hueco, taller_, lado, marco) {
  const { tramo } = obra;
  for (const [desdeX, hastaX, desdeY, hastaY] of [
    [desde, hasta, desdeZ, desdeZ + 0.05],
    [desde, hasta, hastaZ - 0.05, hastaZ],
    [desde, desde + 0.05, desdeZ, hastaZ],
    [hasta - 0.05, hasta, desdeZ, hastaZ],
    [hueco.m - 0.02, hueco.m + 0.02, desdeZ, hastaZ],
    [desde, hasta, desdeZ + hueco.al * 0.5 - 0.015, desdeZ + hueco.al * 0.5 + 0.015]
  ])
    tramo(taller_, lado, desdeX, hastaX, desdeY, hastaY, 'liso', marco, 0.045, 0.095);
  tramo(taller_, lado, desde - 0.07, desde, desdeZ - 0.07, hastaZ + 0.07, 'liso', marco, -0.014, 0);
  tramo(taller_, lado, hasta, hasta + 0.07, desdeZ - 0.07, hastaZ + 0.07, 'liso', marco, -0.014, 0);
  tramo(taller_, lado, desde, hasta, hastaZ, hastaZ + 0.07, 'liso', marco, -0.014, 0);
  tramo(taller_, lado, desde - 0.1, hasta + 0.1, desdeZ - 0.04, desdeZ, 'liso', marco, -0.05, 0.02);
  if (hueco.vit) {
    const colores = ['#c9543f', '#3f78a8', '#e0b440', '#4c9468', '#8a5aa0', '#d98a3a'];
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 5; j++)
        tramo(
          taller_,
          lado,
          desde + 0.05 + (i * (hueco.an - 0.1)) / 3,
          desde + 0.05 + ((i + 1) * (hueco.an - 0.1)) / 3,
          desdeZ + 0.05 + (j * (hueco.al - 0.1)) / 5,
          desdeZ + 0.05 + ((j + 1) * (hueco.al - 0.1)) / 5,
          'vitro',
          lin(colores[(i * 2 + j + Math.round(hueco.m)) % 6]),
          0.06,
          0.07
        );
  } else tramo(taller_, lado, desde + 0.05, hasta - 0.05, desdeZ + 0.05, hastaZ - 0.05, 'vidrio', lin('#cfe6ee'), 0.066, 0.072);
}
function cortaPared(obra, lado) {
  const { fondoCasa, anchoCasa, ventanas, puerta, plano } = obra;
  const largoPared = lado % 2 ? fondoCasa : anchoCasa,
    alta = taller(),
    baja = taller(),
    huecos = [...ventanas, puerta].filter(v => v.l === lado),
    cortes = [0, largoPared];
  plano.salas.forEach(cuarto => {
    const [uno, otro, toca] =
      lado % 2
        ? [cuarto.y0, cuarto.y1, lado === 1 ? cuarto.x0 < 0.01 : cuarto.x1 > anchoCasa - 0.01]
        : [cuarto.x0, cuarto.x1, lado === 0 ? cuarto.y0 < 0.01 : cuarto.y1 > fondoCasa - 0.01];
    if (toca) cortes.push(uno, otro);
  });
  huecos.forEach(v => cortes.push(v.m - v.an / 2, v.m + v.an / 2));
  cortes.sort((a, b) => a - b);
  return { cortes, huecos, alta, baja };
}
function armaSegmentos(obra, cortes, lado, huecos, alta, baja) {
  const { plano, salaEn, fondoCasa, anchoCasa, pinta, altoPared, tramo, materialPared, sombraTaller, esEdificio } = obra;
  for (let i = 0; i < cortes.length - 1; i++) {
    const desde = cortes[i],
      hasta = cortes[i + 1],
      medio = (desde + hasta) / 2;
    if (hasta - desde < 0.01) continue;
    const cuarto =
        plano.salas[
          lado === 0
            ? salaEn(medio, 0.1)
            : lado === 1
              ? salaEn(0.1, medio)
              : lado === 2
                ? salaEn(medio, fondoCasa - 0.1)
                : salaEn(anchoCasa - 0.1, medio)
        ],
      tinte = lin(pinta(cuarto)),
      hueco = huecos.find(v => medio > v.m - v.an / 2 && medio < v.m + v.an / 2),
      desdeCorte = i ? desde : desde - GRUESO * (lado % 2 ? 0 : 1),
      hastaCorte = i < cortes.length - 2 ? hasta : hasta + GRUESO * (lado % 2 ? 0 : 1);
    const franjas = hueco
      ? [
          [0, hueco.z],
          [hueco.z + hueco.al, altoPared]
        ]
      : [[0, altoPared]];
    for (const [desdeZ, hastaZ] of franjas) {
      tramo(alta, lado, desdeCorte, hastaCorte, desdeZ, hastaZ, materialPared, tinte);
      tramo(sombraTaller, lado, desdeCorte, hastaCorte, desdeZ, hastaZ, 'liso', tinte);
    }
    if (!(hueco && hueco.pu)) {
      tramo(baja, lado, desdeCorte, hastaCorte, 0, 0.12, materialPared, tinte);
      tramo(baja, lado, desdeCorte, hastaCorte, 0.12, 0.128, 'liso', lin('#efe9de'));
    }
    if (!(hueco && hueco.pu) && (plano.niv || esEdificio))
      for (const taller_ of [alta, baja]) tramo(taller_, lado, desde, hasta, 0, 0.09, 'liso', lin('#f1ede4'), -0.014, 0);
    if (cuarto.t === 'bano' && plano.niv && !hueco) tramo(alta, lado, desde, hasta, 0.09, 1.2, 'azulejo', lin('#dce9ea'), -0.008, 0);
  }
}
function armaHuecos(obra, huecos, alta, lado) {
  const { villa, esEdificio, plano, salaEn } = obra;
  for (const hueco of huecos) {
    const desde = hueco.m - hueco.an / 2,
      hasta = hueco.m + hueco.an / 2,
      desdeZ = hueco.z,
      hastaZ = hueco.z + hueco.al,
      marco = lin(villa ? '#8a7558' : esEdificio ? '#4a5256' : '#f4f1ea'),
      taller_ = alta;
    if (hueco.pu) {
      armaPuerta(obra, desde, hasta, taller_, lado, hastaZ, marco, hueco);
      continue;
    }
    armaMarcoDeVentana(obra, desde, hasta, desdeZ, hastaZ, hueco, taller_, lado, marco);
    const cuarto = plano.salas[lado === 0 ? salaEn(hueco.m, 0.1) : lado === 1 ? salaEn(0.1, hueco.m) : plano.salas.length - 1];
    if (plano.niv && !esEdificio && cuarto.t !== 'cocina') {
      armaCortina(obra, cuarto, taller_, hastaZ, desdeZ, lado, desde, hasta, hueco);
    }
  }
}
function armaParedes(obra, interior) {
  const { grupo } = obra;
  const { malla } = interior;
  for (let lado = 0; lado < 4; lado++) {
    const { cortes, huecos, alta, baja } = cortaPared(obra, lado);
    armaSegmentos(obra, cortes, lado, huecos, alta, baja);
    armaHuecos(obra, huecos, alta, lado);
    const grupoAlta = grupo(),
      grupoBaja = grupo();
    malla(alta, grupoAlta, false);
    malla(baja, grupoBaja, false);
    interior.armada.muros.push({ l: lado, alta: grupoAlta, baja: grupoBaja });
  }
}
function juntaTrozos(obra, trozos, espesor, A, color, B) {
  const { plano, anchoCasa, materialPared, altoPared, sombraTaller } = obra;
  for (const [desdeX, desdeY, hastaX, hastaY] of plano.mur)
    if (desdeX === hastaX) {
      if (desdeX < anchoCasa - 0.01) trozos.push([desdeX - espesor / 2, 0, espesor, hastaY, 0]);
    } else {
      let x = 0;
      for (const [desde, hasta] of [...plano.puertas, [anchoCasa, anchoCasa]]) {
        if (desde - x > 0.02) trozos.push([x, desdeY - espesor / 2, desde - x, espesor, 1]);
        if (hasta > desde) {
          A.b(materialPared).caja((desde + hasta) / 2, 2.05, desdeY, hasta - desde, altoPared - 2.05, espesor, color);
          sombraTaller.b('liso').caja((desde + hasta) / 2, 2.05, desdeY, hasta - desde, altoPared - 2.05, espesor, color);
          for (const taller_ of [A, B])
            for (const canto of [desde, hasta])
              taller_.bo('mueble', canto - 0.03, desdeY - 0.065, 0, 0.06, 0.13, taller_ === A ? 2.08 : 0.31, tono(plano.mad, 1.1), 0.006);
          A.bo('mueble', desde - 0.03, desdeY - 0.065, 2.03, hasta - desde + 0.06, 0.13, 0.05, tono(plano.mad, 1.1), 0.006);
        }
        x = hasta;
      }
    }
}
// tabiques con el hueco de cada puerta
function armaTabiques(obra, interior) {
  const { villa, plano, materialPared, altoPared, sombraTaller, grupo } = obra;
  const { malla } = interior;
  const A = taller(),
    B = taller(),
    espesor = 0.1,
    color = lin(villa ? '#b5a588' : '#efeae0'),
    trozos = [];
  juntaTrozos(obra, trozos, espesor, A, color, B);
  for (const [x, y, ancho, fondo, alLargo] of trozos) {
    A.b(materialPared).caja(x + ancho / 2, 0, y + fondo / 2, ancho, altoPared, fondo, color);
    sombraTaller.b('liso').caja(x + ancho / 2, 0, y + fondo / 2, ancho, altoPared, fondo, color);
    B.b(materialPared).caja(x + ancho / 2, 0, y + fondo / 2, ancho, 0.3, fondo, color);
    B.bo('liso', x - 0.004, y - 0.004, 0.3, ancho + 0.008, fondo + 0.008, 0.012, '#f7f3ea', 0.003);
    if (plano.niv)
      for (const taller_ of [A, B])
        for (const lado of [0, 1])
          alLargo
            ? taller_.bo('liso', x, y - 0.012 + lado * (fondo + 0.002), 0, ancho, 0.01, 0.09, '#f1ede4', 0.002)
            : taller_.bo('liso', x - 0.012 + lado * (ancho + 0.002), y, 0, 0.01, fondo, 0.09, '#f1ede4', 0.002);
  }
  const grupoAlta = grupo(),
    grupoBaja = grupo();
  malla(A, grupoAlta, false);
  malla(B, grupoBaja, false);
  interior.armada.muros.push({ l: 9, alta: grupoAlta, baja: grupoBaja });
}
function armaTecho(obra, interior) {
  const { altoPared, anchoCasa, fondoCasa, grupo, soloSombra, sombraTaller } = obra;
  const { malla, tapa } = interior;
  const techoTaller = taller(),
    color = lin('#f1eee6');
  techoTaller
    .b('pared')
    .cara([0, altoPared, 0], [anchoCasa, altoPared, 0], [anchoCasa, altoPared, fondoCasa], [0, altoPared, fondoCasa], color);
  const grupoTecho = grupo();
  malla(techoTaller, grupoTecho, false);
  interior.armada.techo = grupoTecho;
  const tapaTecho = new THREE.Mesh(
    new THREE.PlaneGeometry(anchoCasa + 0.6, fondoCasa + 0.6).rotateX(MEDIA_VUELTA / 2).translate(anchoCasa / 2, altoPared, fondoCasa / 2),
    tapa
  );
  tapaTecho.castShadow = true;
  soloSombra.add(tapaTecho);
  interior.armada.solo = soloSombra;
  const sombraTabiques = new THREE.Mesh(sombraTaller.J.liso.geo(), tapa);
  sombraTabiques.castShadow = true;
  soloSombra.add(sombraTabiques);
}
// lámparas: una por ambiente en una casa, varias en un edificio
function preparaLamparas(interior, obra) {
  const { raiz } = obra;
  const lamparas = [],
    cablesTaller = taller(),
    pantallaDeLuz = (cuarto, x, y, z, perfil) => {
      const taller_ = taller();
      taller_.to('liso', x, y, z, perfil, '#ffffff', 22);
      const material = new THREE.MeshStandardMaterial({
        color: '#efe4cc',
        roughness: 0.8,
        side: THREE.DoubleSide,
        emissive: '#ffc27a',
        emissiveIntensity: 0
      });
      habita(material);
      material.userData.r = cuarto;
      interior.armada.lums.push(material);
      const malla_ = new THREE.Mesh(taller_.J.liso.geo(), material);
      malla_.receiveShadow = true;
      raiz.add(malla_);
    };
  Object.assign(obra, { lamparas, cablesTaller, pantallaDeLuz });
}
function cuelgaTubo(obra, interior, x, y) {
  const { cablesTaller, altoPared, raiz } = obra;
  cablesTaller.bo('liso', x - 0.62, y - 0.09, altoPared - 0.3, 1.24, 0.18, 0.035, '#e6e8e8', 0.006);
  for (const corre of [-0.45, 0.45])
    cablesTaller.pal('metal', [x + corre, y, altoPared - 0.27], [x + corre, y, altoPared], 0.003, '#9aa1a4');
  const tubo = taller();
  tubo.bo('liso', x - 0.6, y - 0.07, altoPared - 0.306, 1.2, 0.14, 0.008, '#ffffff', 0.003);
  const material = new THREE.MeshStandardMaterial({ color: '#f4f4f0', emissive: '#fff0d8', emissiveIntensity: 0 });
  material.userData.r = 0;
  interior.armada.lums.push(material);
  raiz.add(new THREE.Mesh(tubo.J.liso.geo(), material));
}
function lamparasDeEdificio(obra, interior) {
  const { anchoCasa, fondoCasa, lamparas, altoPared, plano, cablesTaller, pantallaDeLuz } = obra;
  const columnas = anchoCasa > 9.5 ? 3 : 2,
    filas = fondoCasa > 9.5 ? 3 : 2;
  for (let i = 0; i < columnas; i++)
    for (let j = 0; j < filas; j++) {
      const x = (anchoCasa * (i + 0.5)) / columnas,
        y = (fondoCasa * (j + 0.5)) / filas;
      lamparas.push([x, y, altoPared - 0.5, 0, 1.15]);
      if (plano.ed === 'iglesia' || plano.ed === 'recinto' || plano.ed === 'gobierno' || plano.ed === 'bar') {
        cablesTaller.pal('metal', [x, y, altoPared - 0.52], [x, y, altoPared], 0.006, '#8f7a4c');
        pantallaDeLuz(0, x, y, altoPared - 0.74, [
          [0.17, 0],
          [0.15, 0.1],
          [0.05, 0.2],
          [0.02, 0.22]
        ]);
      } else {
        cuelgaTubo(obra, interior, x, y);
      }
    }
}
function lamparaDeAmbiente(obra, cuarto, i) {
  const { villa, lamparas, cablesTaller, altoPared, pantallaDeLuz } = obra;
  const x = (cuarto.x0 + cuarto.x1) / 2,
    y = (cuarto.y0 + cuarto.y1) / 2,
    z = villa ? 1.98 : 2.02;
  lamparas.push([x, y, z - 0.06, i, cuarto.t === 'estar' ? 1.35 : cuarto.t === 'bano' ? 0.62 : 0.95]);
  cablesTaller.pal('negro', [x, y, z + 0.1], [x, y, altoPared], 0.004, '#2b2b2b', 0.004, 6);
  if (villa) {
    cablesTaller.pal('negro', [x, y, z + 0.04], [x, y, z + 0.11], 0.016, '#2b2b2b');
    pantallaDeLuz(i, x, y, z - 0.05, [
      [0.0001, 0],
      [0.022, 0.008],
      [0.034, 0.035],
      [0.028, 0.065],
      [0.014, 0.09]
    ]);
  } else if (cuarto.t === 'bano' || cuarto.t === 'cocina')
    pantallaDeLuz(i, x, y, z, [
      [0.0001, -0.02],
      [0.09, -0.01],
      [0.13, 0.05],
      [0.12, 0.1],
      [0.03, 0.13]
    ]);
  else
    pantallaDeLuz(i, x, y, z - 0.03, [
      [0.19, 0],
      [0.165, 0.16],
      [0.05, 0.185]
    ]);
}
// muebles
function preparaMuebles(obra) {
  const { W, esEdificio, decoLado, decoFondo, plano } = obra;
  const mueblesTaller = taller(),
    oscuro = window.Figuras.osc,
    dibujo = respaldo(mueblesTaller, W, oscuro),
    delPlano = esEdificio ? window.Edificios.muebles(dibujo.u) : {};
  dibujo.u.kx = decoLado;
  dibujo.u.ky = decoFondo;
  const plano_ = (grupo, x, y, z, ancho, alto, giro, mat) => {
      const malla_ = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), mat);
      malla_.position.set(x, z + alto / 2, y);
      malla_.rotation.y = giro;
      grupo.add(malla_);
      return malla_;
    },
    asientos = [...(plano.sl.vis || []), ...(plano.sl.trab || [])];
  Object.assign(obra, { plano_, asientos, mueblesTaller, delPlano, dibujo });
}
function preparaExtras(obra, interior) {
  const { W, plano, pantallaDeLuz, plano_, raiz, asientos } = obra;
  const { pantallaOff, mTele } = interior;
  const estantesTaller = taller(),
    extras = {
      W,
      M: window.Motor,
      COSA,
      auto: mueble => {
        interior.armada.autos.push({
          id: 'taller' + interior.armada.autos.length,
          tipo: interior.armada.autos.length ? 'suv' : 'compacto',
          x: mueble.x + mueble.w / 2,
          y: 0.5,
          z: mueble.y + mueble.d / 2,
          rumbo: MEDIA_VUELTA / 2,
          v: 0,
          color: mueble.col
        });
      },
      niv: plano.niv,
      blanda: /gobierno|pelu|sala|banco/.test(plano.ed || ''),
      lum: (cuarto, x, y, z, perfil) => pantallaDeLuz(cuarto, x, y, z, perfil),
      pan: (mueble, hueco) => {
        interior.armada.pan.push({
          o: mueble,
          m: plano_(raiz, hueco.x + hueco.w / 2, hueco.y, hueco.z, hueco.w, hueco.h, MEDIA_VUELTA, pantallaOff)
        });
      },
      tele: hueco => {
        interior.armada.tele = plano_(raiz, hueco.x, hueco.y + hueco.d / 2, hueco.z, hueco.d, hueco.h, MEDIA_VUELTA / 2, mTele);
      },
      lugar: (x, y) => {
        let mejor = null,
          minima = 0.5;
        for (const sitio of asientos) {
          const distancia = Math.hypot(sitio.x - x, sitio.y - y);
          if (distancia < minima) {
            minima = distancia;
            mejor = sitio;
          }
        }
        return mejor;
      }
    };
  Object.assign(obra, { estantesTaller, extras });
}
function ponUnMueble(interior, obra, mueble) {
  const { mueblesTaller, esEdificio, plano, estantesTaller, extras, delPlano, dibujo, raiz } = obra;
  if (mueble.n === 'dorso' || (mueble.n === 'silla' && mueble.par)) return;
  if (mueble.n === 'alacena') {
    interior.armada.alac = mueble;
    MUEBLES.alacena(mueblesTaller, mueble);
  } else if (esEdificio && plano.ed === 'super' && /^(gond|helad)$/.test(mueble.n)) RED[mueble.n](estantesTaller, mueble, extras);
  else if (esEdificio ? RED[mueble.n] && RED[mueble.n](mueblesTaller, mueble, extras) !== false : MUEBLES[mueble.n]) {
    if (!esEdificio) MUEBLES[mueble.n](mueblesTaller, mueble, extras);
  } else if (mueble.n === 'silla') silla(mueblesTaller, mueble.x + 0.0, mueble.y, mueble.col, 1);
  else if (esEdificio && MUEBLES[mueble.n]) MUEBLES[mueble.n](mueblesTaller, mueble, extras);
  else if (delPlano[mueble.n]) dibujo.dibuja(delPlano, mueble);
  if (mueble.n === 'cama') interior.armada.fraz.push(frazada(interior, mueble, raiz));
}
function llamasDeHornalla(interior, obra, horno) {
  const { malla } = interior;
  const { grupo } = obra;
  const llamas = taller();
  for (let i = 0; i < 16; i++) {
    const angulo = (i * MEDIA_VUELTA) / 8;
    llamas.to(
      'llama',
      horno.x + 0.16 + coseno(angulo) * 0.045,
      horno.y + 0.45 + seno(angulo) * 0.045,
      horno.h + 0.006,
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
  interior.armada.llama = malla(llamas, grupo(), false);
  interior.armada.olla = [horno.x + 0.16, horno.h + 0.2, horno.y + 0.45];
}
function cuadrosDeLaCasa(obra) {
  const { plano, fondoCasa, decoI } = obra;
  for (let i = 0; i < plano.niv; i++) {
    const y = fondoCasa - 0.75 - i * 0.95;
    if ((plano.niv === 2 || fondoCasa - y < 1) && y > plano.yi + 2.9) {
      decoI.bo('mueble', 0, y, 1.35, 0.022, 0.55, 0.6, '#5b4030', 0.006);
      decoI.fx('papel', 0.0235, y + 0.045, 1.395, 0.46, 0.51, '#f3efe4');
      decoI.fx('papel', 0.0242, y + 0.1, 1.45, 0.35, 0.4, ['#d8b46a', '#7fa3a0'][i]);
      decoI.fx('papel', 0.0248, y + 0.1, 1.45, 0.35, 0.15, ['#8a6a3f', '#4f7270'][i]);
    }
  }
}
function detallesDeCasa(obra, interior) {
  const { plano, decoI } = obra;
  const bacha = plano.L.find(o => o.n === 'bacha'),
    horno = plano.L.find(o => o.n === 'horno');
  if (bacha && horno && plano.niv) {
    decoI
      .b('azulejo')
      .caja(
        0.004,
        0.88,
        (bacha.y + horno.y + horno.d) / 2,
        0.008,
        0.24,
        horno.y + horno.d - bacha.y,
        lin(plano.niv === 2 ? '#dfe4e2' : '#dbe5dc')
      );
  }
  if (horno) {
    llamasDeHornalla(interior, obra, horno);
  }
  cuadrosDeLaCasa(obra);
}
function cierraMuebles(obra, interior) {
  const { plano, decoI, decoF, grupo, estantesTaller, W, extras, mueblesTaller } = obra;
  const { malla } = interior;
  if (plano.deco)
    for (const [cara, aLoLargo, z, ancho, alto, color] of plano.deco)
      if (cara === 'x') {
        if (plano.ed !== 'iglesia')
          decoI.fx('pinta', 0.02 + (interior.armada.dz = (interior.armada.dz || 0) + 0.0004), aLoLargo, z, ancho, alto, color);
      } else decoF.fy('pinta', 0.02 + (interior.armada.dz = (interior.armada.dz || 0) + 0.0004), aLoLargo, z, ancho, alto, color);
  if (plano.ed === 'super') {
    interior.armada.gon = grupo();
    malla(estantesTaller, interior.armada.gon, false);
    interior.armada.fG = firmaSuper(W, window.Motor);
    interior.armada.tG = 3;
    interior.armada.eG = extras;
  }
  malla(mueblesTaller, grupo());
  malla(decoF, interior.armada.muros[0].alta, false);
  malla(decoI, interior.armada.muros[1].alta, false);
}
function ponSillas(obra, interior) {
  const { plano, grupo } = obra;
  const { materiales } = interior;
  for (const sitio of plano.sl.silla || [])
    if (sitio.silla && sitio.silla.par) {
      const color = sitio.silla.col,
        clave = 'S' + color;
      if (!interior.armada[clave]) {
        const sillaTaller = taller();
        silla(sillaTaller, -0.2, -0.2, color);
        interior.armada[clave] = Object.entries(sillaTaller.J).map(([n, m]) => [n, m.geo()]);
      }
      const grupoSilla = grupo();
      for (const [nombre, geometria] of interior.armada[clave]) {
        const malla_ = new THREE.Mesh(geometria, materiales[nombre]);
        malla_.castShadow = malla_.receiveShadow = true;
        grupoSilla.add(malla_);
      }
      grupoSilla.rotation.y = sitio.silla.f ? 0 : MEDIA_VUELTA;
      interior.armada.sillas.push([sitio.silla, grupoSilla]);
    }
}
// la luz: por dónde entra y de dónde sale
function ajustaLuces(obra, interior) {
  const { plano, esEdificio, anchoCasa, fondoCasa, lamparas, ventanas, puerta, salaEn } = obra;
  const { uRect, sol } = interior;
  const rectDe = cuarto => [cuarto.x0, cuarto.y0, cuarto.x1, cuarto.y1],
    junto = i => {
      const cuarto = plano.salas[i];
      if (esEdificio) return [0, 0, anchoCasa, fondoCasa];
      if (cuarto.t === 'cocina' || cuarto.t === 'estar') return [0, plano.yi, anchoCasa, fondoCasa];
      return rectDe(cuarto);
    };
  interior.armada.rect = junto;
  UNIFORMES.nLa.value = Math.min(MAXL, lamparas.length);
  lamparas.slice(0, MAXL).forEach((lampara, i) => {
    UNIFORMES.laP.value[i].set(lampara[0], lampara[2], lampara[1], 0);
    UNIFORMES.laR.value[i].set(...junto(lampara[3]));
  });
  const aberturas = [...ventanas, esEdificio ? { ...puerta, z: 0.7, al: 1.4 } : null].filter(Boolean).slice(0, MAXV);
  UNIFORMES.nVe.value = aberturas.length;
  aberturas.forEach((hueco, i) => {
    const lado = hueco.l,
      x = lado === 0 || lado === 2 ? hueco.m : lado === 1 ? 0 : anchoCasa,
      y = lado === 1 || lado === 3 ? hueco.m : lado === 0 ? 0 : fondoCasa,
      normal = [
        [0, 1],
        [1, 0],
        [0, -1],
        [-1, 0]
      ][lado];
    UNIFORMES.veP.value[i].set(x, hueco.z + hueco.al / 2, y, hueco.an);
    UNIFORMES.veN.value[i].set(normal[0], normal[1], hueco.al, esEdificio ? 0.5 : 1);
    UNIFORMES.veR.value[i].set(...junto(salaEn(acota(x, 0.1, anchoCasa - 0.1), acota(y, 0.1, fondoCasa - 0.1))));
  });
  uRect.value.set(anchoCasa / 2, fondoCasa / 2, anchoCasa / 2, fondoCasa / 2);
  const radioSombra = Math.hypot(anchoCasa, fondoCasa) / 2 + 0.6,
    camaraSol = sol.shadow.camera;
  camaraSol.left = camaraSol.bottom = -radioSombra;
  camaraSol.right = camaraSol.top = radioSombra;
  camaraSol.near = 1;
  camaraSol.far = 60;
  camaraSol.updateProjectionMatrix();
}
function arma(interior, vivos) {
  const obra = {};
  const { malla, encuadra, meta, actual, gente } = interior;

  Object.assign(obra, { vivos });
  empiezaLaObra(interior, obra);
  const { raiz, plano, anchoCasa, fondoCasa, esEdificio } = obra;
  armaPisos(obra, interior);
  const { grupo } = obra;
  // ventanas y puerta: agujeros en las paredes. Lado: 0 fondo, 1 izquierda, 2 frente, 3 derecha
  ubicaAberturas(obra);
  armaTramo(obra);

  const soloSombra = new THREE.Group(),
    sombraTaller = taller();
  raiz.add(soloSombra);
  const decoF = taller(),
    decoI = taller(),
    decoLado = decoI,
    decoFondo = decoF;
  Object.assign(obra, { sombraTaller });
  armaParedes(obra, interior);
  // tabiques con el hueco de cada puerta
  {
    Object.assign(obra, { sombraTaller });
    armaTabiques(obra, interior);
  }
  {
    Object.assign(obra, { soloSombra, sombraTaller });
    armaTecho(obra, interior);
  }
  // lámparas: una por ambiente en una casa, varias en un edificio
  preparaLamparas(interior, obra);
  const { lamparas, cablesTaller } = obra;
  if (esEdificio) {
    lamparasDeEdificio(obra, interior);
  } else
    plano.salas.forEach((cuarto, i) => {
      lamparaDeAmbiente(obra, cuarto, i);
    });
  malla(cablesTaller, grupo(), false);
  interior.armada.lam = lamparas;
  // muebles
  Object.assign(obra, { decoLado, decoFondo });
  preparaMuebles(obra);
  preparaExtras(obra, interior);
  for (const mueble of plano.L) {
    ponUnMueble(interior, obra, mueble);
  }
  if (!esEdificio) {
    for (const mueble of plano.L)
      if (mueble.n === 'silla' && !mueble.par) {
        /* ya está */
      }
    Object.assign(obra, { decoI });
    detallesDeCasa(obra, interior);
  }
  Object.assign(obra, { decoI, decoF });
  cierraMuebles(obra, interior);
  ponSillas(obra, interior);
  // la luz: por dónde entra y de dónde sale
  ajustaLuces(obra, interior);
  interior.armada.fD = '';
  encuadra();
  Object.assign(meta, { x: anchoCasa / 2, y: 0.45, z: fondoCasa / 2, r: interior.fit, a: 0.62, e: 0.74 });
  Object.assign(actual, meta, { r: interior.fit * 1.25, e: 0.9 });
  interior.tiempoCasa = 0;
  gente.ready = 0;
}
function cambiaDeCasa(interior, paso) {
  const { meta, actual } = interior;
  const { vivos } = paso;
  if (!interior.armada || interior.armada.p !== vivos.planta) {
    const otra = interior.casaPrevia !== vivos.casa,
      metaAntes = { ...meta },
      actualAntes = { ...actual };
    arma(interior, vivos);
    if (!otra) {
      Object.assign(meta, metaAntes);
      Object.assign(actual, actualAntes);
    }
    interior.casaPrevia = vivos.casa;
    interior.armada.casa = vivos.casa;
    interior.tiempoCasa = otra ? 0 : 9;
  }
}
// luz del día
function pintaElCielo(interior, paso) {
  const { cielo, vectorAux, sol } = interior;
  const { noche, esEdificio } = paso;
  const dir = cielo.dir,
    dia = cielo.dia,
    oro = cielo.oro,
    deDia = noche < 0.5;
  UNIFORMES.hab.value = 1;
  UNIFORMES.dirN.value = deDia ? 0 : 1;
  UNIFORMES.cieC.value.setRGB(mezcla(0.24, 3.5 + 1.3 * oro, dia), mezcla(0.33, 3.8 - 0.5 * oro, dia), mezcla(0.56, 4.2 - 1.9 * oro, dia));
  const base = esEdificio ? 1.45 : 2.0;
  UNIFORMES.basC.value.setRGB(
    mezcla(esEdificio ? 0.24 : 0.15, base, dia),
    mezcla(esEdificio ? 0.29 : 0.185, base * 0.97, dia),
    mezcla(esEdificio ? 0.42 : 0.28, base * 0.93 - oro * 0.12, dia)
  );
  if (deDia) {
    vectorAux.set(dir.x, Math.max(0.16, dir.y), -dir.z).normalize();
    sol.color.copy(cielo.sol.color);
    sol.intensity = dir.y > 0 ? cielo.sol.intensity * 1.15 * (1 - suave(0.2, 0.5, noche)) : 0;
  } else {
    vectorAux.set(0.22, 1, 0.16).normalize();
    sol.color.copy(UNIFORMES.laC.value);
    sol.intensity = 1.15 * suave(0.5, 0.8, noche);
  }
  Object.assign(paso, { deDia, dia });
}
// luz de las lámparas y de la tele
function prendeLasLamparas(interior, paso) {
  const { sol, vectorAux, mTele, escena, uAire, cielo } = interior;
  const { deDia, plano, luces, esEdificio, dia, segundos, vivos, noche } = paso;
  interior.armada.solo.visible = deDia;
  sol.target.position.set(plano.An / 2, 0, plano.D / 2);
  sol.position.copy(sol.target.position).addScaledVector(vectorAux, 26);
  interior.armada.lam.forEach((lampara, i) => {
    if (i < MAXL) UNIFORMES.laP.value[i].w = (luces[lampara[3]] || 0) * lampara[4] * (esEdificio ? 0.8 : 1);
  });
  for (const material of interior.armada.lums)
    material.emissiveIntensity = (luces[material.userData.r] || 0) * 2.6 + (esEdificio ? 0.5 * dia : 0);
  const teleViva = luces.tv ? 1 : 0;
  mTele.uniforms.on.value += (teleViva - mTele.uniforms.on.value) * Math.min(1, segundos * 6);
  if (interior.armada.tele) {
    const tele = plano.L.find(o => o.n === 'tele'),
      titila = 0.8 + 0.2 * seno(vivos.T * 2.1) * seno(vivos.T * 5.3);
    UNIFORMES.tvP.value.set(tele.x + 0.12, tele.z + 0.3, tele.y + 0.5, mTele.uniforms.on.value * titila);
    UNIFORMES.tvC.value.setRGB(0.3, 0.42, 0.75).multiplyScalar(0.55 + noche * 0.75);
  } else UNIFORMES.tvP.value.w = 0;
  escena.environmentIntensity = 1;
  UNIFORMES.brE.value = 1.15;
  uAire.value.copy(cielo.niebla).multiplyScalar(mezcla(0.55, 0.42, dia));
  uAire.value.r += 0.02 * dia;
  uAire.value.g += 0.045 * dia;
}
function posturaDe(paso, persona) {
  const { esEdificio, vivos } = paso;
  const sitio = persona.st,
    sen = /^(sienta|come|mate|lee|celu|teclea|piso|guitarra|teje|dibuja|arma|oye)$/.test(persona.k),
    baja = persona.baja,
    pose =
      persona.camina || persona.lev || persona.k === 'camina'
        ? 'parado'
        : persona.cama
          ? baja > 0.02
            ? 'acuesta'
            : 'parado'
          : sen
            ? baja > 0.12
              ? persona.k === 'sienta'
                ? 'sentado'
                : persona.k
              : 'parado'
            : persona.k === 'arrodilla'
              ? 'arrodilla'
              : persona.k === 'cocina'
                ? 'cocina'
                : persona.k === 'barre'
                  ? 'barre'
                  : persona.k === 'dientes' || persona.k === 'riega' || persona.k === 'baila'
                    ? persona.k
                    : persona.k === 'nada' && esEdificio && persona.id % 3 === 0
                      ? 'charla'
                      : 'parado',
    enTrabajo = esEdificio && persona.p.job && window.Motor.place(persona.p) === vivos.casa;
  return { sen, sitio, baja, pose, enTrabajo };
}
function andanteDe(paso, interior, sen, sitio, baja, persona, pose, enTrabajo) {
  const { plano, vivos, esEdificio } = paso;
  const sofa = sen && sitio && sitio.giro === 0.75 ? baja : 0,
    andante = {
      id: persona.id,
      x: persona.x,
      y: persona.z,
      z: persona.y + sofa * 0.15 - (plano.ed === 'iglesia' && sen ? 0.11 * baja : 0),
      rumbo: persona.th + (MEDIA_VUELTA / 2 - persona.th) * sofa * 0.7,
      v: 0,
      pose: pose,
      asp: persona.asp,
      oficio: persona.pijama ? 'pijama' : enTrabajo ? oficioDe(persona, vivos) : persona.k === 'cocina' && !esEdificio ? '' : '',
      asiento: pose === 'piso' ? 0.02 : pose === 'arrodilla' ? 0.155 : 0.455,
      duerme: persona.duerme,
      lecho: persona.cama ? persona.lecho - (persona.lecho > 0.4 ? 0.035 : 0) : 0,
      casa: persona.p.h
    };
  if (persona.hace === 'tele' && interior.armada.tele && pose === 'sentado')
    andante.mira = [interior.armada.tele.position.x, interior.armada.tele.position.z];
  if (pose === 'arrodilla') andante.mira = [3.7, 1.5];
  return { andante };
}
function anotaTocable(interior, persona, pose, sen, baja) {
  const { gente, enPant, vectorAux, camara } = interior;
  const estatura = gente.alto(persona.id) || 1.7,
    altoMira =
      pose === 'acuesta'
        ? 0.55
        : persona.z + (pose === 'piso' ? 0.35 : (sen && baja > 0.3) || pose === 'arrodilla' ? 0.72 : estatura * 0.52),
    fondoMira = pose === 'acuesta' ? persona.y + 0.45 : persona.y,
    enImagen = enPant(persona.x, altoMira, fondoMira);
  if (enImagen) {
    const lejania = vectorAux.set(persona.x, altoMira, fondoMira).distanceTo(camara.position),
      escala = interior.altoVista / 2 / Math.tan((camara.fov * MEDIA_VUELTA) / 360) / lejania;
    interior.tocables.push({
      id: 'p' + persona.id,
      nom: persona.p.n,
      que: persona.dice,
      x: enImagen[0],
      y: enImagen[1],
      w: Math.max(13, 0.36 * escala),
      h: Math.max(15, (pose === 'acuesta' ? 0.5 : estatura * 0.56) * escala),
      al: pose === 'acuesta' ? 0.5 : estatura * 0.5,
      p: [
        persona.x,
        persona.z +
          (pose === 'acuesta'
            ? 0.85
            : pose === 'piso'
              ? 0.95
              : (sen && baja > 0.3) || pose === 'arrodilla'
                ? estatura * 0.8
                : estatura + 0.06),
        pose === 'acuesta' ? persona.y : persona.y
      ]
    });
  }
  return { estatura };
}
function anotaEnLaCama(paso, persona, baja, estatura) {
  const { plano, acu } = paso;
  const cama = plano.L.find(m => m.n === 'cama' && persona.st.x > m.x && persona.st.x < m.x + m.w);
  if (cama) {
    const lista = acu.get(cama) || [];
    lista.push([persona.st.x, suave(0.45, 1, baja), estatura + 0.12]);
    acu.set(cama, lista);
  }
}
function ponLaGente(paso, interior) {
  const { vivos, lista, cosas } = paso;
  for (const persona of vivos.gente) {
    const { sen, sitio, baja, pose, enTrabajo } = posturaDe(paso, persona);
    const { andante } = andanteDe(paso, interior, sen, sitio, baja, persona, pose, enTrabajo);
    lista.push(andante);
    cosas.push([persona, pose]);
    const { estatura } = anotaTocable(interior, persona, pose, sen, baja);
    if (persona.cama && persona.mz !== 0 && baja > 0) {
      anotaEnLaCama(paso, persona, baja, estatura);
    }
  }
}
function sostieneElLibro(interior, quien, manos, giro) {
  const { toma } = interior;
  const cosa = toma(quien.hace === 'estudia' ? 'libro' : 'libro', quien.id);
  cosa.position.set(
    (manos.d[0] + manos.i[0]) / 2 + coseno(manos.rumbo) * 0.045,
    (manos.d[1] + manos.i[1]) / 2 + 0.03,
    (manos.d[2] + manos.i[2]) / 2 + seno(manos.rumbo) * 0.045
  );
  cosa.rotation.set(-0.62, giro + MEDIA_VUELTA, 0, 'YXZ');
}
function sostieneElCelu(interior, manos, giro) {
  const { toma } = interior;
  const cosa = toma('celu');
  cosa.position.set(
    (manos.d[0] + manos.i[0]) / 2 + coseno(manos.rumbo) * 0.03,
    (manos.d[1] + manos.i[1]) / 2 + 0.04,
    (manos.d[2] + manos.i[2]) / 2 + seno(manos.rumbo) * 0.03
  );
  cosa.rotation.set(-0.62, giro + MEDIA_VUELTA, 0, 'YXZ');
}
function sostieneLaGuitarra(interior, manos) {
  const { toma } = interior;
  const cosa = toma('guitarra'),
    x = manos.i[0] - manos.d[0],
    y = manos.i[1] - manos.d[1],
    z = manos.i[2] - manos.d[2];
  cosa.position.set(manos.d[0] - coseno(manos.rumbo) * 0.045, manos.d[1], manos.d[2] - seno(manos.rumbo) * 0.045);
  cosa.rotation.set(0, Math.atan2(-z, x), Math.atan2(y, Math.hypot(x, z)), 'YZX');
}
function sostieneElTejido(interior, quien, manos, giro) {
  const { toma } = interior;
  const cosa = toma('tejido', quien.id);
  cosa.position.set(
    (manos.d[0] + manos.i[0]) / 2 + coseno(manos.rumbo) * 0.03,
    (manos.d[1] + manos.i[1]) / 2,
    (manos.d[2] + manos.i[2]) / 2 + seno(manos.rumbo) * 0.03
  );
  cosa.rotation.set(0, giro, 0);
}
function ponEnLasManos(interior, paso, manos, pose, quien) {
  const { toma } = interior;
  const { esEdificio } = paso;
  const giro = -manos.rumbo + MEDIA_VUELTA / 2;
  if (pose === 'mate') {
    const cosa = toma(esEdificio ? 'pocillo' : 'mate');
    cosa.position.set(manos.d[0], manos.d[1] + 0.035, manos.d[2]);
    cosa.rotation.set(0, giro - MEDIA_VUELTA / 2, 0);
  } else if (pose === 'lee') {
    sostieneElLibro(interior, quien, manos, giro);
  } else if (pose === 'celu') {
    sostieneElCelu(interior, manos, giro);
  } else if (pose === 'dientes') {
    const cosa = toma('cepillo');
    cosa.position.set(manos.d[0], manos.d[1] + 0.02, manos.d[2]);
    cosa.rotation.set(0, giro + MEDIA_VUELTA, 0);
  } else if (pose === 'guitarra') {
    sostieneLaGuitarra(interior, manos);
  } else if (pose === 'teje') {
    sostieneElTejido(interior, quien, manos, giro);
  } else if (pose === 'riega') {
    const cosa = toma('regadera');
    cosa.position.set(manos.d[0], manos.d[1], manos.d[2]);
    cosa.rotation.set(0.3, giro, 0, 'YXZ');
  }
  if (quien.bolsa) {
    const cosa = toma('bolsa');
    cosa.position.set(manos.i[0], manos.i[1], manos.i[2]);
    cosa.rotation.set(0, giro, 0);
  }
}
function ponEnLaMesa(paso, interior, quien, pose) {
  const { esEdificio, plano } = paso;
  const { toma } = interior;
  const mesa = !esEdificio && quien.silla && quien.g.mz > 0.4 && plano.L.find(o => o.n === 'mesa');
  if (mesa) {
    const sillaX = quien.st.x,
      miraFrente = quien.st.th > 0,
      platoY = miraFrente ? mesa.y + 0.19 : mesa.y + mesa.d - 0.19,
      z = mesa.z + 0.049,
      queCosa =
        quien.hace === 'comer'
          ? 'plato'
          : quien.hace === 'estudia' || quien.hace === 'dibuja'
            ? 'hojas'
            : quien.hace === 'arma'
              ? 'arreglo'
              : quien.hace === 'mate'
                ? 'termo'
                : null;
    if (queCosa) {
      const cosa = toma(queCosa, quien.id);
      cosa.position.set(sillaX + (queCosa === 'termo' ? 0.2 : 0), z, platoY);
      cosa.rotation.set(0, miraFrente ? MEDIA_VUELTA : 0, 0);
    }
  }
  if (esEdificio && pose === 'come') {
    const cosa = toma('plato', quien.id);
    cosa.position.set(quien.x + coseno(quien.th) * 0.52, 0.742, quien.y + seno(quien.th) * 0.52);
    cosa.rotation.set(0, -quien.th - MEDIA_VUELTA / 2, 0);
  }
}
// lo que tienen en la mano y lo que hay en la mesa
function ponLosObjetos(paso, interior) {
  const { cosas } = paso;
  const { gente, toma } = interior;
  for (const [quien, pose] of cosas) {
    const manos = gente.manos(quien.id);
    if (manos) {
      ponEnLasManos(interior, paso, manos, pose, quien);
    }
    if (pose === 'piso') {
      const cosa = toma('juego');
      cosa.position.set(quien.x + coseno(quien.th) * 0.55, 0.013, quien.y + seno(quien.th) * 0.55);
      cosa.rotation.set(0, -quien.th, 0);
    }
    ponEnLaMesa(paso, interior, quien, pose);
  }
}
function ponPantallasYHumo(interior, paso) {
  const { guardados, usados, pantallaOn, pantallaOff, humo } = interior;
  const { vivos, dia, noche } = paso;
  for (const nombre in guardados) for (let i = usados[nombre] || 0; i < guardados[nombre].length; i++) guardados[nombre][i].visible = false;
  for (const pantalla of interior.armada.pan) {
    const prendida = vivos.gente.some(
      quien =>
        quien.k === 'teclea' &&
        quien.baja > 0.5 &&
        Math.abs(quien.x - pantalla.o.x - 0.6) < 0.5 &&
        Math.abs(quien.y - pantalla.o.y + 0.28) < 0.45
    );
    pantalla.m.material = prendida ? pantallaOn : pantallaOff;
  }
  if (interior.armada.llama) interior.armada.llama.visible = vivos.cocinan;
  humo.forEach((nube, i) => {
    nube.visible = !!(vivos.cocinan && interior.armada.olla);
    if (!nube.visible) return;
    const subida = (vivos.T * 0.28 + i / humo.length) % 1;
    nube.position.set(
      interior.armada.olla[0] + seno(vivos.T * 0.9 + i * 2) * 0.05 * subida + 0.04 * subida,
      interior.armada.olla[1] + subida * 0.75,
      interior.armada.olla[2] + coseno(vivos.T * 0.7 + i * 3) * 0.05 * subida
    );
    nube.scale.setScalar(0.1 + subida * 0.38);
    nube.material.opacity = 0.3 * seno(MEDIA_VUELTA * Math.min(1, subida * 1.1)) * (1 - subida) * (0.3 + dia * 0.7 + noche * 0.25);
  });
}
function revisaLaDespensa(interior, paso) {
  const { malla } = interior;
  const { segundos, vivos } = paso;
  if (interior.armada.alac && (interior.armada.tD = (interior.armada.tD || 0) - segundos) <= 0) {
    interior.armada.tD = 1.2;
    const cuenta = vivos.W.a[interior.armada.alac.casa],
      firma = firmaDespensa(cuenta, window.Motor);
    if (firma !== interior.armada.fD) {
      interior.armada.fD = firma;
      if (interior.armada.des) {
        interior.armada.des.children.forEach(m => m.geometry.dispose());
        interior.armada.raiz.remove(interior.armada.des);
      }
      const taller_ = taller();
      despensa(taller_, interior.armada.alac, cuenta, window.Motor, COSA);
      interior.armada.des = new THREE.Group();
      interior.armada.raiz.add(interior.armada.des);
      malla(taller_, interior.armada.des);
    }
  }
}
function tocableDeDespensa(interior) {
  const { enPant, camara, vectorAux } = interior;
  if (interior.armada.alac) {
    const mueble = interior.armada.alac,
      enImagen = enPant(mueble.x + mueble.w, 0.9, mueble.y + mueble.d / 2);
    if (enImagen) {
      const escala =
        interior.altoVista /
        2 /
        Math.tan((camara.fov * MEDIA_VUELTA) / 360) /
        vectorAux.set(mueble.x, 0.9, mueble.y).distanceTo(camara.position);
      interior.tocables.push({
        id: 'despensa',
        nom: 'Despensa',
        que: 'Tocá para ver qué hay y para cuántos días',
        x: enImagen[0],
        y: enImagen[1],
        w: 0.62 * escala,
        h: 0.95 * escala
      });
      interior.tocables.at(-1).x = enImagen[0];
    }
  }
}
function revisaLasGondolas(interior, paso) {
  const { malla } = interior;
  const { segundos, vivos, plano } = paso;
  if (interior.armada.gon && (interior.armada.tG -= segundos) <= 0) {
    interior.armada.tG = 3;
    const firma = firmaSuper(vivos.W, window.Motor);
    if (firma !== interior.armada.fG) {
      interior.armada.fG = firma;
      interior.armada.eG.W = vivos.W;
      for (const malla_ of interior.armada.gon.children) malla_.geometry.dispose();
      interior.armada.gon.clear();
      const taller_ = taller();
      for (const mueble of plano.L) if (/^(gond|helad)$/.test(mueble.n)) RED[mueble.n](taller_, mueble, interior.armada.eG);
      malla(taller_, interior.armada.gon, false);
    }
  }
}
function ponLosAutos(interior, paso) {
  const { vehiculos, escena, camara } = interior;
  const { vivos, segundos } = paso;
  if (vehiculos && vehiculos.pon && interior.armada.autos.length) {
    if (interior.autosEn !== escena) {
      escena.add(vehiculos.grupo);
      interior.autosEn = escena;
      vehiculos.grupo.traverse(objeto => {
        if (objeto.material && objeto.material.isMeshStandardMaterial && !objeto.material.userData.casa) {
          objeto.material.userData.casa = 1;
          habita(objeto.material);
        }
      });
    }
    vehiculos.pon(interior.armada.autos);
    vehiculos.cuadro(vivos.still ? 0 : Math.min(segundos, 0.05), camara);
    if (vehiculos.noche) vehiculos.noche(0);
  } else if (interior.autosEn) {
    vehiculos.pon([]);
    vehiculos.cuadro(0, camara);
  }
}
function sigueAUno(interior, paso) {
  const { puebloJuego, meta, dedos } = interior;
  const { vivos, segundos } = paso;
  const seguido = puebloJuego.sigue !== null && puebloJuego.sigue !== undefined && vivos.gente.find(g => g.id === puebloJuego.sigue);
  if (seguido) {
    const acerca_ = 1 - Math.exp(-segundos * 1.6);
    meta.x += (seguido.x - meta.x) * acerca_;
    meta.z += (seguido.y - meta.z) * acerca_;
    if (!interior.armada.seg) {
      interior.armada.seg = 1;
      interior.quieta = 0;
      meta.r = Math.min(4.6, interior.fit);
      meta.y = 0.95;
    }
    if ((interior.quieta -= segundos) < 0 && !dedos.size) {
      const giro = Math.atan2(-coseno(seguido.th), -seno(seguido.th)) - meta.a;
      meta.a += Math.atan2(seno(giro), coseno(giro)) * Math.min(1, segundos * 1.1);
      meta.e += (0.52 - meta.e) * Math.min(1, segundos * 1.2);
    }
  } else interior.armada.seg = 0;
}
// cámara: teclas, seguir a alguien, suavizado
function mueveLaCamara(paso, interior) {
  const { TEC, segundos } = paso;
  const { puebloJuego, meta, limita, actual } = interior;
  const adelante = TEC.has('KeyW') - TEC.has('KeyS'),
    costado = TEC.has('KeyD') - TEC.has('KeyA');
  if (adelante || costado) {
    puebloJuego.sigue !== null && puebloJuego.sigue !== undefined && (puebloJuego.sigue = null);
    const paso =
        (acota(meta.r * 0.5, 1.3, 5) * (TEC.has('ShiftLeft') || TEC.has('ShiftRight') ? 2 : 1) * segundos) / Math.hypot(adelante, costado),
      cosA = coseno(meta.a),
      senA = seno(meta.a);
    meta.x += (costado * cosA - adelante * senA) * paso;
    meta.z += (-costado * senA - adelante * cosA) * paso;
    limita();
  }
  sigueAUno(interior, paso);
  const suave_ = 1 - Math.exp(-segundos * 5);
  for (const campo in actual) actual[campo] += (meta[campo] - actual[campo]) * suave_;
}
// paredes: se baja la que tapa
function bajaLasParedes(interior, paso) {
  const { camara } = interior;
  const { plano, altoPared } = paso;
  const mirada = camara.position,
    camaraAdentro = mirada.x > 0 && mirada.x < plano.An && mirada.z > 0 && mirada.z < plano.D && mirada.y < altoPared;
  for (const muro of interior.armada.muros) {
    const alta =
      camaraAdentro ||
      (muro.l === 0
        ? mirada.z > 0
        : muro.l === 1
          ? mirada.x > 0
          : muro.l === 2
            ? mirada.z < plano.D
            : muro.l === 3
              ? mirada.x < plano.An
              : false);
    muro.alta.visible = alta;
    muro.baja.visible = !alta;
  }
  interior.armada.techo.visible = camaraAdentro;
}
// la imagen
function dibujaLaImagen(interior, paso) {
  const { efectos, camara, actual, renderizador, escena } = interior;
  const { noche, dia } = paso;
  const filtro = efectos.F,
    previo = {
      ssr: filtro.ssr.value,
      den: filtro.den.value,
      noc: filtro.noc.value,
      ll: filtro.lluvia.value,
      ex: filtro.expo.value,
      br: efectos.brillo.strength,
      th: efectos.brillo.threshold,
      ra: efectos.radio.value
    };
  filtro.ssr.value = 0;
  filtro.den.value = 0;
  filtro.noc.value = 0;
  filtro.lluvia.value = 0;
  filtro.nA.value = 0;
  filtro.ojo.value.copy(camara.position);
  efectos.radio.value = acota(actual.r * 0.055, 0.16, 0.45);
  efectos.brillo.strength = mezcla(0.1, 0.26, noche);
  filtro.expo.value = mezcla(1.2, 1.5, Math.max(noche, 1 - dia)) * suave(0, 0.45, interior.tiempoCasa);
  if (interior.cuadros++ % 2 === 0) renderizador.shadowMap.needsUpdate = true;
  renderizador.info.reset();
  efectos.dibuja(escena, camara);
  filtro.ssr.value = previo.ssr;
  filtro.den.value = previo.den;
  filtro.noc.value = previo.noc;
  filtro.lluvia.value = previo.ll;
  filtro.expo.value = previo.ex;
  efectos.brillo.strength = previo.br;
  efectos.radio.value = previo.ra;
}
function cuadro(interior, segundos, TEC, esca) {
  const paso = {};
  const { datosInterior, actual, uReloj, cielo, escena, gente, usados, camara, vista, apunta, flecha } = interior;

  const vivos = datosInterior.vivos3();
  if (!vivos) return false;
  Object.assign(paso, { vivos });
  cambiaDeCasa(interior, paso);
  interior.armada.on = vivos.on;
  interior.tiempoCasa += segundos;
  uReloj.value = vivos.T;
  const plano = interior.planta,
    altoPared = interior.armada.H,
    noche = cielo.noche,
    esEdificio = !!plano.ed,
    luces = vivos.LZ;
  Object.assign(paso, { escena, gente });
  sumaLaGente(interior, paso);
  // luz del día y de las lámparas
  Object.assign(paso, { noche, esEdificio });
  pintaElCielo(interior, paso);
  Object.assign(paso, { plano, luces, esEdificio, segundos, vivos, noche });
  prendeLasLamparas(interior, paso);
  // gente
  const lista = [],
    cosas = [];
  for (const clave in usados) usados[clave] = 0;
  const acu = new Map();
  interior.tocables = [];
  Object.assign(paso, { vivos, esEdificio, plano, lista, cosas, acu });
  ponLaGente(paso, interior);
  gente.pon(lista);
  gente.cuadro(vivos.still ? 0 : Math.min(segundos, 0.05), camara, noche);
  Object.assign(paso, { acu });
  acomodaCamasYSillas(interior, paso);
  // lo que tienen en la mano y lo que hay en la mesa
  Object.assign(paso, { cosas, esEdificio, plano });
  ponLosObjetos(paso, interior);
  Object.assign(paso, { vivos, noche });
  ponPantallasYHumo(interior, paso);
  Object.assign(paso, { segundos, vivos });
  revisaLaDespensa(interior, paso);
  tocableDeDespensa(interior);
  Object.assign(paso, { segundos, vivos, plano });
  revisaLasGondolas(interior, paso);
  Object.assign(paso, { vivos, segundos });
  ponLosAutos(interior, paso);
  // cámara: teclas, seguir a alguien, suavizado
  {
    Object.assign(paso, { TEC, segundos, vivos });
    mueveLaCamara(paso, interior);
  }
  vista();
  const cercano = acota(actual.r * 0.03, 0.04, 0.4);
  if (Math.abs(camara.near - cercano) > 0.01) {
    camara.near = cercano;
    camara.updateProjectionMatrix();
  }
  apunta(actual);
  UNIFORMES.cMa.value.copy(camara.matrixWorld);
  // paredes: se baja la que tapa
  Object.assign(paso, { plano, altoPared });
  bajaLasParedes(interior, paso);
  // la imagen
  Object.assign(paso, { noche });
  dibujaLaImagen(interior, paso);
  flecha(esca, vivos.T);
  return true;
}
function flecha(interior, escala, reloj) {
  const { sobre, puebloJuego, enPant } = interior;

  const ctx = sobre.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, sobre.width, sobre.height);
  const z = interior.tocables.find(t => t.id === puebloJuego.sel && t.p);
  if (!z) return;
  const enImagen = enPant(...z.p);
  if (!enImagen) return;
  ctx.setTransform(escala, 0, 0, escala, 0, 0);
  const x = enImagen[0],
    y = enImagen[1] - 8 - Math.abs(seno(reloj * 2.6)) * 7;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - 13, y - 17);
  ctx.lineTo(x - 5.5, y - 17);
  ctx.lineTo(x - 5.5, y - 34);
  ctx.lineTo(x + 5.5, y - 34);
  ctx.lineTo(x + 5.5, y - 17);
  ctx.lineTo(x + 13, y - 17);
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#fff';
  ctx.stroke();
  ctx.fillStyle = '#ff4d2e';
  ctx.fill();
}
function vuelve(interior, padre) {
  const { escena, gente, vehiculos, suelta, dedos, sobre } = interior;

  if (interior.genteEn !== escena) return;
  padre.add(gente.grupo);
  interior.genteEn = null;
  if (interior.autosEn) {
    padre.add(vehiculos.grupo);
    interior.autosEn = null;
  }
  UNIFORMES.hab.value = 0;
  suelta();
  interior.planta = null;
  interior.casaPrevia = null;
  dedos.clear();
  const ctx = sobre.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, sobre.width, sobre.height);
}
function sumaLaGente(interior, paso) {
  const { escena, gente } = paso;
  if (interior.genteEn !== escena) {
    escena.add(gente.grupo);
    interior.genteEn = escena;
    for (const material of gente.materiales()) habita(material);
  }
}
function armaElVitral(interior) {
  const { materiales } = interior;
  materiales.vitro = habita(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.2,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      name: 'casa_vitro'
    })
  );
}
function oficioDe(persona, vivos) {
  const porFigura = window.Figuras.oficio ? window.Figuras.oficio(persona.p) || '' : '',
    puesto = persona.p.puesto || persona.p.pos || '',
    empresa = (vivos.W.a[persona.p.job] || {}).n || '';
  return `${porFigura} ${puesto} ${empresa}`;
}
function acomodaCamasYSillas(interior, paso) {
  const { acu } = paso;
  for (const frazada of interior.armada.fraz) frazada.pone(acu.get(frazada.o) || []);
  for (const [silla, grupo] of interior.armada.sillas) grupo.position.set(silla.x + silla.w / 2, 0, silla.y + silla.d / 2);
}
function armaEstadoDelCuadro(interior) {
  const vectorAux = new THREE.Vector3(),
    blanco = new THREE.Color(1, 1, 1);
  interior.cuadros = 0;
  interior.casaPrevia = null;
  interior.genteEn = null;
  interior.autosEn = null;
  Object.assign(interior, { vectorAux });
}
export async function adentro(renderizador, efectos, gente, cielo, sobre, aire, vehiculos) {
  const interior = { renderizador, efectos, gente, cielo, sobre, aire, vehiculos };
  await armaEscena(interior);
  const { escena, materiales, sol, camara, puebloJuego, datosInterior } = interior;
  armaCieloYPasto(interior);
  const { uAire } = interior;

  // ───── pantallas y objetos sueltos ─────
  armaPantallas(interior);
  const { pantallaOff, mTele, uReloj, pantallaOn } = interior;
  armaObjetosDeMano(interior);
  const { usados, toma, guardados } = interior;
  await aire();
  armaHumo(interior);
  const { humo } = interior;

  // ───── la casa: se arma al entrar y cada vez que cambia la planta ─────
  armaEstadoDeLaCasa(interior);
  const { malla, meta, actual } = interior;

  // ───── cámara ─────
  armaMiradas(interior);
  const { apunta, enPant } = interior;
  armaEncuadre(interior);
  const { vista, mide } = interior;
  armaGiro(interior);
  armaAcercamiento(interior);
  const { limita } = interior;

  // ───── mouse y teclado ─────
  armaPunteros(interior);
  const { dedos } = interior;

  // ───── cada cuadro ─────
  armaEstadoDelCuadro(interior);
  const { vectorAux } = interior;

  armaElVitral(interior);
  Object.assign(interior, { gente });
  Object.assign(interior, {
    datosInterior,
    meta,
    actual,
    uReloj,
    cielo,
    escena,
    gente,
    vectorAux,
    sol,
    mTele,
    uAire,
    usados,
    enPant,
    camara,
    toma,
    guardados,
    pantallaOn,
    pantallaOff,
    humo,
    malla,
    vehiculos,
    puebloJuego,
    limita,
    dedos,
    vista,
    apunta,
    efectos,
    renderizador,
    flecha: flecha.bind(null, interior)
  });
  Object.assign(interior, { sobre });
  Object.assign(interior, { gente, vehiculos, sobre });
  return {
    cuadro: cuadro.bind(null, interior),
    ev: alEvento.bind(null, interior),
    mide,
    vuelve: vuelve.bind(null, interior),
    get activo() {
      return interior.genteEn === escena;
    },
    calidad: nivel => ajustaSombra(sol, nivel),
    _g: {
      esc: escena,
      cam: camara,
      M: materiales,
      U: UNIFORMES,
      sol,
      ob: meta,
      cu: actual,
      get K() {
        return interior.armada;
      },
      get tocables() {
        return interior.tocables;
      },
      enPant
    }
  };
}
