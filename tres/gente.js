/* Economía Espejo · la gente en 3D.
   const g = gente(T, { max: 400 }); escena.add(g.grupo);
   g.pon(lista)        cada cuadro: [{ id, x, y, z, rumbo, v, pose, asp, oficio, bolsa, valija, mochila, casa }]. Metros; rumbo = atan2(dz, dx): 0 mira al este, π/2 al sur.
                       Adentro de una casa además: asiento (alto), mira ([x, z] adónde mira), lecho (alto del colchón) y duerme. x, z es entonces donde apoya la cabeza.
                       Poses: parado, camina, charla, sentado, reza, trabaja, come, mate, lee, teclea, cocina, barre, dientes, piso, acuesta.
   g.cuadro(dt, cam)   después de pon: mueve los cuerpos y elige cuánto detalle lleva cada uno según la cámara.
   g.de(choque)        lo que devuelve un Raycaster sobre g.grupo → el id de la persona, o null.
   g.listo             promesa: se cumple cuando cargó modelos/gente.glb. Hasta entonces no se ve a nadie, pero todo se puede llamar.
   La distancia que recorre cada uno es la que mueve sus piernas: el pie que apoya queda clavado en el piso hasta que despega.
   Las caras: rostros.js mezcla los rasgos de cada uno y los deja en una textura; el sombreado corre los puntos de la cabeza, el pelo, las cejas y la barba.
   Los modelos se rehacen con modelos/hacer_gente.py. */
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { rostros } from './rostros.js';

const cl = (x, a, b) => Math.max(a, Math.min(b, x)),
  mix = (a, b, t) => a + (b - a) * t,
  suave = (a, b, x) => {
    x = cl((x - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  },
  PI = Math.PI;
export const azar = n => {
  n = Math.imul((n ^ 0x9e3779b9) >>> 0, 0x85ebca6b);
  n ^= n >>> 13;
  n = Math.imul(n, 0xc2b2ae35);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}; // un número fijo para cada semilla
const SENT = new Set(['sentado', 'sienta', 'come', 'mate', 'lee', 'celu', 'teclea', 'piso', 'guitarra', 'teje', 'dibuja', 'arma', 'oye']); // poses en las que está sentado
const talla = a => (a >= 17 ? 1 : a < 1 ? 0.4 : 0.47 + a * 0.0312);

// ───── matrices de 3 × 3, por filas ─────
const giro = (y, x, z = 0) => {
  const a = Math.cos(y),
    b = Math.sin(y),
    c = Math.cos(x),
    d = Math.sin(x),
    e = Math.cos(z),
    f = Math.sin(z);
  return [a * e + b * d * f, -a * f + b * d * e, b * c, c * f, c * e, -d, -b * e + a * d * f, b * f + a * d * e, a * c];
}; // Y · X · Z
const por = (A, B) => {
  const o = new Array(9);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) o[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j];
  return o;
};
const ap = (A, v) => [
  A[0] * v[0] + A[1] * v[1] + A[2] * v[2],
  A[3] * v[0] + A[4] * v[1] + A[5] * v[2],
  A[6] * v[0] + A[7] * v[1] + A[8] * v[2]
];
const mas = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  men = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  esc = (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  pun = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  lar = a => Math.hypot(a[0], a[1], a[2]),
  uni = a => {
    const l = lar(a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const base = (u, f) => {
  f = uni(men(f, esc(u, pun(f, u))));
  const o = cruz(u, f);
  return [o[0], u[0], f[0], o[1], u[1], f[1], o[2], u[2], f[2]];
}; // columnas: costado, a lo largo, adelante
const porT = (A, B) => {
  const o = new Array(9);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) o[i * 3 + j] = A[i * 3] * B[j * 3] + A[i * 3 + 1] * B[j * 3 + 1] + A[i * 3 + 2] * B[j * 3 + 2];
  return o;
};

// ───── qué se pone cada uno ─────
const OFICIO = [
  ['cura', /p[áa]rroco|sacerdot|cura\b/i],
  ['policia', /polic|agente de seg|sereno|seguridad/i],
  ['salud', /m[ée]dic[oa]\b|enferm|farmac|veterin|odont|bioqu|laborat|cirug|pediatr|cl[íi]nic/i],
  ['docente', /maestr|docent|profesor|director[a]? de escuela|preceptor/i],
  [
    'obra',
    /alba[ñn]il|obra|constru|cantera|ladrill|electricist|estibador|operari|petr[óo]le|perfor|soldador|planta|gru[íi]st|arquitect|ingenier|redes/i
  ],
  ['taller', /mec[áa]nic|chapist|torner|herrer|metal/i],
  ['limpieza', /barrend|limpieza|recolector|reciclad/i],
  ['campo', /pe[óo]n|rural|campo|agric|granj|tambero|tractor|hacienda|estancier|horticult|quint/i],
  ['cocina', /coc?iner|mozo|moza|panader|bar\b|pizzer|carnicer|verduler|almacen|feriant/i],
  ['tienda', /repositor|cajer|vendedor|s[úu]per|corral[óo]n|mostrador/i],
  ['chofer', /chofer|flet|colectiv|camioner|repartid|remis|taxi/i],
  [
    'oficina',
    /econom|contab|contador|administrat|abogad|gerent|banc|cuentas|juez|diputad|senador|president|ministr|secretari|due[ñn]|empresar|inmobil|corredor|seguros|director|notari|escriban/i
  ]
];
const rubro = t => {
  if (t) for (const [k, r] of OFICIO) if (r.test(t)) return k;
  return '';
};
const TELAS = [
  '#8a3b34',
  '#33566e',
  '#b08a4a',
  '#4d6449',
  '#5d4f6b',
  '#c9c4b8',
  '#2c3c55',
  '#8b4a5d',
  '#3f6663',
  '#a86a4c',
  '#7d8790',
  '#ded9cf',
  '#3a3d42',
  '#6b5a48'
];
const VESTIR = {
  azul: '#2f4258',
  gris: '#5c6266',
  caqui: '#8b7c5e',
  blanco: '#e6e6e1',
  negro: '#1d1e21',
  marino: '#20293a',
  celeste: '#a9bccc',
  jean: '#3a4a60',
  verde: '#4a5a44'
};
const luz_ = c => {
  const n = parseInt(c.slice(1), 16);
  return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.55 + (n & 255) * 0.15) / 255;
};
export function vestir(p) {
  // qué piezas lleva y de qué color. p: { id, asp, oficio, mochila, casa }
  const A = p.asp || {},
    a = A.edad === undefined ? 30 : A.edad,
    mujer = p.mujer !== undefined ? p.mujer : A.falda || ['largo', 'cola', 'rodete', 'melena'].includes(A.corte),
    id = typeof p.id === 'number' ? p.id : [...String(p.id)].reduce((s, c) => (s * 31 + c.charCodeAt(0)) | 0, 7),
    h = k => azar(id * 131 + k),
    uno = (l, k) => l[Math.floor(h(k) * l.length)],
    r = a < 16 ? '' : rubro(p.oficio),
    nino = a < 13,
    S = mujer && !nino ? 'F' : 'M',
    V = VESTIR;
  const o = {
      S,
      mujer,
      nino,
      a,
      piezas: [],
      tono: A.piel || '#e2b088',
      pelo: A.pelo || '#4a2f1c',
      c1: A.arriba || uno(TELAS, 1),
      c2: A.abajo || '#2c3e5a',
      c3: '#c9c4b8',
      zap: A.zap || '#2b2b2e',
      dibujo: 0,
      denim: 0,
      barba: A.barba && !mujer ? 1 : !mujer && a > 17 && h(2) < 0.35 ? 0.45 : 0,
      r,
      apaga: 1,
      luz: luz_(A.piel || '#e2b088')
    },
    P = o.piezas;
  P.push(
    'cab',
    'ceja' + (A.ceja !== undefined ? A.ceja : uno(mujer ? [0, 1, 3, 4, 7, 5] : [0, 3, 4, 5, 6, 7], 21)),
    'pesta' + (mujer && a > 13 ? 1 : 0)
  );
  const corte = A.corte || 'corto',
    som =
      r === 'obra'
        ? h(3) < 0.7 && 'casco'
        : r === 'policia'
          ? 'gorra'
          : r === 'campo'
            ? h(3) < 0.6 && 'sombrero'
            : r === 'limpieza' || r === 'chofer'
              ? h(3) < 0.4 && 'gorra'
              : '';
  if (som) P.push(som);
  const pelada = corte === 'pelado',
    M_ = {
      corto: ['short02', 'short01', 'short04', 'short02'],
      raya: ['short03', 'short04', 'short04'],
      rulos: [luz_(o.tono) < 0.3 ? 'afro01' : 'short01', 'short01'],
      largo: ['long01'],
      melena: ['bob02', 'bob01', 'bob02'],
      cola: ['ponytail01', 'ponytail01', 'braid01'],
      rodete: ['rodete']
    };
  o.pelada = pelada;
  if ((a >= 1 || h(4) < 0.3) && !pelada) {
    const c = A.peinado || uno(M_[corte] || M_.corto, 22);
    P.push('pelo_' + (som && /afro|short01|bob|rodete/.test(c) ? (mujer && a > 12 ? 'ponytail01' : 'short04') : c));
  }
  o.estilo = !mujer && a > 17 ? (A.barba ? 1 + Math.floor(h(23) * 3) : h(24) < 0.14 && A.sombra === undefined ? 4 : 0) : 0;
  if (A.bigote) o.estilo = 5;
  if (o.estilo) P.push('barba');
  o.sombra = !mujer && a > 16 ? (A.sombra !== undefined ? A.sombra : 0.08 + h(25) * 0.5) : 0;
  let arriba = A.larga ? (h(5) < 0.55 && a > 4 ? 'campera' : 'camisa') : a > 20 && h(5) < 0.3 ? 'camisa' : 'remera',
    abajo = A.falda && mujer && !nino ? 'pollera' : !A.larga && nino && h(6) < 0.6 ? 'bermuda' : 'pantalon',
    pie = 'zapato';
  o.denim = h(7) < 0.55 ? 1 : 0;
  o.dibujo =
    arriba === 'remera' ? (h(8) < 0.22 ? 1 : h(8) < 0.4 ? 3 : 0) : arriba === 'camisa' ? (h(8) < 0.3 ? 2 : h(8) < 0.45 ? 1 : 0) : 0;
  const lisa = () => {
    o.dibujo = 0;
    o.apaga = 0;
  };
  if (A.ropa === 'buzo') {
    arriba = 'campera';
    o.dibujo = 0;
  }
  if (r === 'cura') {
    P.push('sotanaM');
    o.c1 = V.negro;
    o.S = 'M';
    lisa();
    arriba = abajo = '';
    o.zap = '#17171a';
  } else if (r === 'policia') {
    arriba = A.larga ? 'camisa' : 'remera';
    abajo = 'pantalon';
    o.c1 = '#33435c';
    o.c2 = V.marino;
    o.c3 = V.marino;
    o.zap = '#141518';
    pie = 'bota';
    P.push('cinto' + S);
    lisa();
    o.denim = 0;
  } else if (r === 'salud') {
    arriba = 'guardapolvo';
    abajo = 'pantalon';
    o.c1 = V.blanco;
    o.c2 = h(9) < 0.5 ? '#5d7f8c' : '#d5d9d8';
    o.zap = '#dcdcd6';
    lisa();
    o.denim = 0;
  } else if (r === 'docente') {
    arriba = h(9) < 0.55 ? 'guardapolvo' : arriba;
    if (arriba === 'guardapolvo') {
      o.c1 = V.blanco;
      lisa();
    }
  } else if (r === 'obra' || r === 'taller') {
    arriba = 'camisa';
    abajo = 'pantalon';
    pie = 'bota';
    o.c1 = uno([V.azul, V.gris, '#7c7f78', '#41576b'], 9);
    o.c2 = r === 'taller' ? o.c1 : uno([V.azul, V.caqui, V.jean], 10);
    o.c3 = som === 'casco' ? uno(['#d9b23a', '#dfe0dc', '#d9b23a', '#b9502f'], 11) : '#c96a2b';
    o.zap = '#4a3728';
    if (r === 'obra' && h(12) < 0.65) P.push('chaleco' + S);
    lisa();
  } else if (r === 'limpieza') {
    arriba = 'camisa';
    abajo = 'pantalon';
    pie = 'bota';
    o.c1 = '#4b6350';
    o.c2 = '#3c4d42';
    o.c3 = '#c96a2b';
    P.push('chaleco' + S);
    o.zap = '#26272a';
    lisa();
    o.denim = 0;
  } else if (r === 'campo') {
    arriba = 'camisa';
    abajo = 'pantalon';
    pie = 'bota';
    o.dibujo = h(8) < 0.5 ? 2 : 0;
    o.c1 = uno(['#8c9aa3', '#a79a80', '#7b4b42', '#5f6f5a', '#d6d0c2'], 9);
    o.c2 = uno([V.jean, V.caqui, '#54483a'], 10);
    o.c3 = '#c2a878';
    o.zap = '#3d2c20';
  } else if (r === 'cocina' || r === 'tienda') {
    arriba = A.larga || r === 'cocina' ? 'camisa' : 'remera';
    o.c1 = r === 'cocina' ? V.blanco : uno(['#52705e', '#6d3f3b', '#3c5268'], 9);
    abajo = 'pantalon';
    o.c2 = r === 'cocina' ? '#2a2b2f' : o.c2;
    o.c3 = r === 'cocina' ? uno(['#26282c', '#6b2f2c', '#e2dfd6'], 9) : '#2f3a36';
    P.push('delantal' + S);
    lisa();
  } else if (r === 'chofer') {
    arriba = 'camisa';
    abajo = 'pantalon';
    o.c1 = V.celeste;
    o.c2 = V.marino;
    o.c3 = V.marino;
    o.zap = '#1c1c20';
    lisa();
    o.denim = 0;
  } else if (r === 'oficina') {
    if (h(9) < 0.7) {
      arriba = 'saco';
      o.c1 = uno(['#262b36', '#3a3b3f', '#4a4237', '#2c3442'], 10);
      o.c2 = abajo === 'pollera' ? o.c1 : h(11) < 0.6 ? o.c1 : '#34363b';
      o.c3 = uno(['#6b2b2f', '#2b3f5e', '#3f5648', '#4b4453'], 12);
      lisa();
      o.denim = 0;
    } else arriba = 'camisa';
    if (abajo === 'bermuda') abajo = 'pantalon';
    o.zap = '#1e1a18';
  }
  if (nino && p.mochila) {
    arriba = 'guardapolvo';
    o.c1 = V.blanco;
    lisa();
  }
  if (p.mochila) P.push('mochila');
  if (p.oficio === 'pijama') {
    arriba = h(9) < 0.5 ? 'camisa' : 'remera';
    abajo = 'pantalon';
    pie = 'zapato';
    lisa();
    o.denim = 0;
    o.c1 = uno(['#8fa6b5', '#c3a9a4', '#a9b39a', '#d8d2c2', '#7f8ba3', '#b9a3b8'], 9);
    o.c2 = h(10) < 0.6 ? o.c1 : '#8c8f98';
    o.dibujo = h(11) < 0.5 ? 1 : 0;
    o.zap = '#8a7468';
    o.apaga = 1;
  }
  if (arriba === 'guardapolvo' && /pollera|bermuda/.test(abajo)) {
    abajo = null;
    P.push('piernas' + S);
  } // el guardapolvo la tapa entera
  o.larga = !/remera/.test(arriba) || r === 'cura';
  if (arriba) P.push(arriba + S);
  if (abajo) P.push(abajo + S);
  if (abajo === 'pollera' || abajo === 'bermuda') P.push('piernas' + S);
  if (r !== 'cura' && pie === 'bota' && abajo !== 'pantalon') pie = 'zapato';
  P.push('brazos' + o.S, pie + o.S);
  if (p.valija) P.push('valija');
  else if (p.bolsa) P.push('bolsa');
  else if (a > 74 && h(13) < 0.55) P.push((o.cosa = 'baston'));
  if (p.valija) o.cosa = 'valija';
  else if (p.bolsa) o.cosa = 'bolsa';
  o.lejos = abajo === 'pollera' ? 'lejosP' : S === 'F' ? 'lejosF' : 'lejosM';
  return o;
}

// ───── textura propia: el tejido ─────
const lienzo = (T, w, h, f, color) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d', { willReadFrequently: true }), w, h);
  const t = new T.CanvasTexture(c);
  if (color) t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
function tejido(T) {
  // alturas repetibles: rojo, trama; verde, arrugas grandes; azul, ruido
  const N = 256,
    t = lienzo(T, N, N, g => {
      const d = g.createImageData(N, N),
        on = Array.from({ length: 26 }, (_, i) => [Math.round(azar(i) * 6 - 3), Math.round(azar(i + 50) * 7 - 3.5), azar(i + 90) * 6.28]),
        hi = Array.from({ length: 40 }, (_, i) => [
          Math.round(azar(i + 200) * 50 - 25),
          Math.round(azar(i + 250) * 50 - 25),
          azar(i + 290) * 6.28
        ]);
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          let a = 0,
            b = 0;
          for (const q of on) a += 1 - Math.abs(Math.sin(((x * q[0] + y * q[1]) / N) * PI + q[2])) * 1.6;
          for (const q of hi) b += Math.sin(((x * q[0] + y * q[1]) / N) * 2 * PI + q[2]);
          const i = (y * N + x) * 4,
            tr = (x + y) % 8 < 4 ? 1 : 0;
          d.data[i] = 90 + 110 * tr * (0.6 + 0.4 * Math.sin((x * PI) / 2)) + b * 3;
          d.data[i + 1] = 128 + a * 9;
          d.data[i + 2] = 128 + b * 9;
          d.data[i + 3] = 255;
        }
      g.putImageData(d, 0, 0);
    });
  t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}

// ───── sombreado: mueve los huesos en la placa y pinta cada tela ─────
const NH = 23,
  ANCHO = 84; // huesos y columnas del renglón de cada persona
const VERT = `
attribute vec4 _hueso; attribute vec4 _peso; attribute vec4 _dato; attribute vec4 _liga; attribute vec4 _lw; attribute float fila; uniform sampler2D tH; uniform highp sampler2DArray tR; varying vec3 vCa;
mat4 hueso_(float i) { int c = int(i + .5) * 3, r = int(fila + .5); vec4 a = texelFetch(tH, ivec2(c, r), 0), b = texelFetch(tH, ivec2(c + 1, r), 0), d = texelFetch(tH, ivec2(c + 2, r), 0); return mat4(a.x, b.x, d.x, 0., a.y, b.y, d.y, 0., a.z, b.z, d.z, 0., a.w, b.w, d.w, 1.); }
mat4 cuerpo_() { mat4 m = hueso_(_hueso.x) * _peso.x; if (_peso.y > .003) m += hueso_(_hueso.y) * _peso.y; if (_peso.z > .003) m += hueso_(_hueso.z) * _peso.z; if (_peso.w > .003) m += hueso_(_hueso.w) * _peso.w; return m; }
vec3 cor_(float i, int q, int c) { int k = int(i + .5); return texelFetch(tR, ivec3(k % 1600, k / 1600 + q * FILAS_R, c), 0).xyz; }
void cara_(inout vec3 p, inout vec3 n) {
  vCa = vec3(uv, _lw.w); if (_lw.x <= 0.) return; int r = int(fila + .5); vec4 q4 = texelFetch(tH, ivec2(${NH * 3 + 4}, r), 0), q9 = texelFetch(tH, ivec2(${NH * 3 + 9}, r), 0), q10 = texelFetch(tH, ivec2(${NH * 3 + 10}, r), 0); int c = int(q9.x + .02); float so = (q9.x - float(c)) * 2.5; vec3 d = vec3(0.), m = vec3(0.);
  for (int k = 0; k < 3; k++) { float w = _lw[k]; if (w < .003) continue; float i = _liga[k]; d += cor_(i, 0, c) * w; m += cor_(i, 1, c) * w; if (q4.w > .01) d += cor_(i, 0, CAPA_C) * w * q4.w; if (q10.z > .01) d += cor_(i, 0, CAPA_A) * w * q10.z; if (so > .02) d += cor_(i, 0, CAPA_A + 1) * w * so; }
  float ti = _dato.w * 255.; if (ti > 31.5 && ti < 32.5) { float e = _lw.w * q10.x * _dato.z; d += n * e * (.6 + .4 * _dato.z); d.y -= e * e * 14. * smoothstep(-.05, -.09, p.y - 1.627); }
  p += d; n = normalize(n + m); }
vec3 panza_(vec3 p, vec3 n) { float ti = _dato.w * 255.; if (abs(_dato.x * 255. - 3.) < .1 && p.y > 1.64 && mod(texelFetch(tH, ivec2(${NH * 3 + 7}, int(fila + .5)), 0).w, 2.) > .5) { vec3 c = vec3(0., 1.655, -.004), q = p - c; p = c + q * mix(1., .86, smoothstep(0., .03, q.y)); } if (abs(ti - 2.) < .1) { float w = texelFetch(tH, ivec2(${NH * 3 + 7}, int(fila + .5)), 0).w, F = texelFetch(tH, ivec2(${NH * 3 + 7}, int(fila + .5)), 0).z > 1.03 ? .932 : 1.; return p - n * .014 * (w > 1.5 ? smoothstep(.90, .915, p.y / F) : smoothstep(1.195, 1.215, p.y / F)); } if (ti < 2.5 || ti > 12.5) return p; float k = texelFetch(tH, ivec2(${NH * 3 + 7}, int(fila + .5)), 0).x, y = p.y - 1.06; p.z += k * exp(-y * y * 42.) * smoothstep(-.02, .1, p.z); return p; }`;
const PROP = NH * 3;
const FRAG = `
varying vec3 vRe; varying vec3 vNr; flat varying float vFi; varying vec4 vDa; varying vec3 vCa; uniform sampler2D tH, tTela; uniform highp sampler2DArray tPiel, tPelo; float piel_ = 0.; vec3 cuero_ = vec3(0.);
vec4 pr(int i) { return texelFetch(tH, ivec2(${PROP} + i, int(vFi + .5)), 0); }
float hh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ruidito(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hh(i), hh(i + vec2(1., 0.)), f.x), mix(hh(i + vec2(0., 1.)), hh(i + vec2(1.)), f.x), f.y); }
vec3 tezD(vec4 k) { vec3 a = texture(tPiel, vec3(vCa.xy, k.y)).rgb; if (k.w > .01) a = mix(a, texture(tPiel, vec3(vCa.xy, k.z)).rgb, k.w); a = pow(a, vec3(2.2)) * 2.5; float l = dot(a, vec3(.35, .5, .15)); return mix(vec3(l), a, k.y > 5.5 ? .45 : .9); }
float barba_(vec3 q, float es) { float x = abs(q.x), y = q.y, an = atan(x, q.z + .012); float li = an < .45 ? mix(-.036, -.043, smoothstep(.25, .45, an)) : an < .75 ? mix(-.043, -.052, (an - .45) / .3) : an < 1.05 ? mix(-.052, -.030, (an - .75) / .3) : mix(-.030, .005, smoothstep(1.05, 1.3, an)); float lab = length(vec2(x / .0265, (y + .0560) / .0088)), b = smoothstep(-.003, .012, li - y) * smoothstep(-.150, -.118, y) * smoothstep(1.42, 1.30, an) * smoothstep(.95, 1.25, lab);
  if (es > 1.5) { float bi = smoothstep(-.0545, -.0500, y) * smoothstep(.036, .028, x), me = smoothstep(.036, .024, x) * smoothstep(-.055, -.062, y); if (es < 2.5) b *= 1.; else if (es < 3.5) b *= max(max(bi, me), smoothstep(.0225, .027, x) * smoothstep(.037, .030, x) * smoothstep(-.035, -.045, y)); else b *= bi; } return b; }
float linea(float x, float a) { float w = fwidth(x); return 1. - smoothstep(a, a + max(w, a * .6), abs(x)); }`;
// _dato: x material, y luz que le llega, w tipo de pieza. Devuelve color, aspereza y relieve
const PINTA = `
  float za = vDa.x * 255., luzp = vDa.y, ti = floor(vDa.w * 255. + .5), asp_ = .85, met_ = 0., alt_ = 0., brillo_ = 0.; int zi = int(za + .5); vec3 co; vec3 R = vRe; bool atras = !gl_FrontFacing;
  vec2 ut = abs(vNr.x) > abs(vNr.z) ? R.zy : R.xy; vec4 te = vec4(.5);
  #ifdef CERCA
  te = texture2D(tTela, ut * 26.); vec4 te2 = texture2D(tTela, ut * 2.3 + .37);
  #endif
  if (zi <= 1 || zi == 13) { vec4 q = pr(0); co = q.rgb; asp_ = .56; piel_ = 1.; cuero_ = q.rgb;
    if (zi >= 1) { vec4 p1 = pr(1), p6 = pr(6), p9 = pr(9), p10 = pr(10), p11 = pr(11); vec3 h = R - vec3(0., 1.627, .012), d = vec3(1.); float ax = abs(h.x), fr = smoothstep(.0, .04, h.z);
      if (zi == 1) d = mix(tezD(p9), vec3(1.), smoothstep(-.105, -.150, h.y)); float ld = dot(d, vec3(.35, .5, .15));
      float cap = smoothstep(.72, .40, ld) * max(smoothstep(.055, .085, h.y), smoothstep(.055, .03, h.z)) * step(-.10, h.y) * smoothstep(-.02, .02, h.y + .05 - h.z * .4); d = mix(d, vec3(1.02), min(1., p11.w * 1.3) * smoothstep(-.02, .05, h.y - h.z * .4) * smoothstep(.074, .070, ax)); co *= d; co = mix(co, p1.rgb * .55, cap * .5 * (1. - p11.w)); { float bo = h.y - mix(-.045, .090, smoothstep(-.06, .045, h.z)), nu = smoothstep(.0, .014, bo) * smoothstep(.074, .070, ax); co = mix(co, p11.w > .1 ? co * .9 + p1.rgb * .1 : p1.rgb * .5, nu * (p11.w > .1 ? smoothstep(.085, .02, h.y) * (.45 + .4 * ruidito(vCa.xy * vec2(700., 1270.))) : .94)); }
      float lab = smoothstep(1.18, 1.55, d.r / max(d.g, .05)) * smoothstep(1.25, .85, length(vec2(ax / .031, (h.y + .0575) / .0165))) * step(.04, h.z); if (p9.y > 5.5) lab = smoothstep(1.05, .80, length(vec2(ax / .0265, (h.y + .0570) / .0100))); co = mix(co, co * vec3(.90, .60, .58), lab * .35); co = mix(co, p6.rgb * (.5 + .5 * ld), lab * p6.w); asp_ = mix(asp_, .38, lab);
      float zt = smoothstep(.030, .010, ax) * smoothstep(-.045, -.02, h.y) * fr; asp_ -= zt * .07;
      co *= mix(vec3(1.), vec3(1.07, .86, .82), (smoothstep(.022, .0, length(vec2(ax - .043, h.y + .022))) * .5 + smoothstep(.016, .0, length(vec2(ax, h.y + .030))) * .6 + smoothstep(.062, .074, ax) * smoothstep(.04, .0, abs(h.y + .005)) * .7) * fr * p11.z + smoothstep(.066, .074, ax) * .3);
      float bb = barba_(h, 1.); co = mix(co, mix(co * vec3(.62, .66, .70), p1.rgb, .35), bb * p11.y * (.55 + .45 * ruidito(vCa.xy * vec2(1500., 2700.))) ); if (p11.x > .5) co = mix(co, p1.rgb * .7, barba_(h, p11.x) * .55);
      if (p10.w > .01) { vec2 g = vCa.xy * vec2(150., 275.), i = floor(g); float az = hh(i + 3.1); vec2 c = vec2(hh(i), hh(i + 7.7)) * .6 + .2; float pe = smoothstep(.30 * az, .08 * az, length(fract(g) - c)) * step(.35, az) * smoothstep(.062, .02, length(vec2(ax * .75, h.y + .012))) * fr; co = mix(co, co * vec3(.72, .52, .40), pe * p10.w); }
      for (int k = 0; k < 3; k++) { vec2 c = vec2(hh(vec2(p11.z * 91. + float(k), p9.x * 0. + p10.y * 57.)), hh(vec2(p10.y * 33. + float(k) * 5., p11.z * 17.))) * vec2(.12, .09) - vec2(.06, .075); float dd = length(h.xy - c); co = mix(co, co * vec3(.34, .24, .20), smoothstep(.0013, .0006, dd) * fr * step(.72, hh(c * 99.)) * step(.0, p11.x)); }
      #ifdef CERCA
      alt_ = (dot(tezD(p9), vec3(.35, .5, .15)) - 1.) * (zi == 1 ? 1. : 0.) * mix(.30, .85, q.w) * (1. - cap) + (ruidito(vCa.xy * vec2(900., 1640.)) + ruidito(vCa.xy * vec2(420., 770.) + 9.) - 1.) * .035 * smoothstep(3., 1., length(vViewPosition)) * (zi == 1 ? 1. : 0.); alt_ *= 1. - lab * .4;
      #endif
      co *= 1. - q.w * .04;
    } else { co *= mix(vec3(1.), vec3(1.07, .86, .82), smoothstep(.80, .70, R.y) * .5); }
    luzp = mix(luzp, sqrt(luzp), .55); }
  else if (zi == 2) { vec4 e = pr(5), p4 = pr(4); vec2 d = vec2(abs(R.x) - .0291, R.y - 1.635); float sx = sign(R.x); d.x -= e.w * sx - .0004; float r = length(d), w = fwidth(r) + .0002, an = atan(d.y, d.x); co = mix(vec3(.74, .71, .68), vec3(.60, .36, .32), smoothstep(.0075, .0150, abs(d.x)) * .55); co *= 1. - .10 * ruidito(vec2(an * 9., r * 900.)) * smoothstep(.007, .013, r);
    float fi = ruidito(vec2(an * 22., r * 500.)) * .6 + ruidito(vec2(an * 47., 3.)) * .4, ri = .0066; vec3 iris = e.rgb * (.45 + 1.0 * fi) * mix(1.25, .75, smoothstep(.0022, .0062, r)); iris = mix(iris, iris * vec3(1.5, 1.15, .7) + vec3(.03, .015, 0.), smoothstep(.0042, .0024, r) * .5); iris *= 1. - .75 * smoothstep(ri - .0012, ri, r); iris *= .75 + .7 * smoothstep(.004, -.005, d.y); co = mix(iris, co, smoothstep(ri - w, ri + w, r)); co = mix(vec3(.006), co, smoothstep(.0026 - w, .0026 + w, r)); co *= .38 + .62 * smoothstep(.0085, .0010, d.y); asp_ = .06; luzp = max(luzp, .75); }
  else if (zi == 3 || zi == 12) { vec4 p1 = pr(1), p10 = pr(10); vec2 tx = texture(tPelo, vec3(vCa.xy, zi == 12 ? 10. : floor(vDa.z * 255. + .5))).rg; float L = tx.r * tx.r * 4.;
    #ifdef PELITO
    diffuseColor.a = clamp(tx.g * (vDa.z > .002 ? 1.15 : .35 + p10.y * 1.3), 0., 1.); co = vDa.z > .002 ? vec3(.012, .009, .008) : p1.rgb * .42; if (pr(0).w > .55 && vDa.z < .002) co = mix(co, p1.rgb * .8, .6); asp_ = .8;
    #else
    float al = tx.g; al = (al - .42) / max(fwidth(al), .001) + .5; if (al < .5) discard; L = clamp(L, .05, 3.2); L = L * 1.4 / (1. + .4 * L); co = p1.rgb * (.36 + .92 * L) * (.94 + .12 * ruidito(vCa.xy * vec2(700., 60.))); asp_ = .50 - .10 * clamp(L - 1., 0., 1.); if (atras) co *= .55;
    #endif
    #ifdef CERCA
    if (zi == 3) alt_ = clamp(L, 0., 2.) * .55;
    #endif
  }
  else if (zi == 14) { vec4 p1 = pr(1), p10 = pr(10), p11 = pr(11); vec3 h = R - vec3(0., 1.627, .012); float b = barba_(h, p11.x), e = vCa.z; vec2 g = vCa.xy * vec2(640., 1170.) + vec2(e * 1.1, 0.), i = floor(g); float al = hh(i), dd = length(fract(g) - .5 - (vec2(hh(i + 4.), hh(i + 9.)) - .5) * .5); if (al * smoothstep(.0, .75, b) < e * .92 + .06 || dd > .62 * (1.05 - e)) discard; co = p1.rgb * (.45 + .75 * e) * (.8 + .4 * hh(i + 2.)); asp_ = .62; }
  else if (zi == 10) { co = vec3(.12, .025, .022); asp_ = .4; luzp *= .5; }
  else if (zi == 11) { co = vec3(.62, .58, .50); asp_ = .25; luzp *= .6; }
  else if (zi == 6) { co = pr(4).rgb; asp_ = .5; if (ti > 25.5) { co = vec3(.30, .17, .085) * (.8 + .5 * te.b); asp_ = .6; } if (ti > 29.5) co = vec3(.018); 
    #ifdef CERCA
    alt_ = te.b * .22; if (ti < 14.5) { float cz = linea(fract(R.z * 62.) - .5, .16) * step(.04, R.y) * step(.0, R.z) * step(R.z, .066) * step(length(vec2(abs(R.x) - .102, 0.)), .015); co = mix(co, mix(co, vec3(.6), .55), cz); }
    #endif
  }
  else if (zi == 7) { co = ti > 13.5 && ti < 14.5 ? vec3(.025) : dot(pr(4).rgb, vec3(.33)) > .25 ? vec3(.62) : mix(pr(4).rgb * .5, vec3(.05), .6); if (ti > 24.) co = vec3(.03); asp_ = .8; }
  else if (zi == 8) { co = ti < 20.5 ? pr(3).rgb : mix(vec3(.07, .10, .14), vec3(.26, .05, .05), step(.5, pr(3).w)); asp_ = .32; }
  else if (zi == 9) { co = vec3(.42); met_ = .85; asp_ = .42; }
  else { vec4 a1 = pr(2), a2 = pr(3), p3 = pr(8), p7 = pr(7); bool ab = zi == 5; co = ab ? p3.rgb : ti == 12. ? (fract(a2.r * 37.) > .4 ? vec3(.78, .20, .03) : vec3(.55, .62, .04)) : (ti > 10.5 && ti < 11.5) || (ti > 20.5 && ti < 22.5) ? a2.rgb : a1.rgb; float dib = ti == 3. || ti == 4. ? a1.w : 0.; float esY = p7.z; vec3 r = R; r.y = R.y * esY; float x = r.x, ax = abs(r.x), y = r.y; bool del = r.z > 0.; float se = 0., oj = 0.; asp_ = .88;
    if (ti == 23.) { co = mix(vec3(.30, .06, .05), vec3(.04, .08, .16), step(.5, a2.w)); co = mix(co, co * .45, linea(y - 1.32 , .002)); } if (ti == 24.) { co = mix(vec3(.80, .78, .73), vec3(.16, .34, .13), smoothstep(.002, 0., abs(R.y + .29) - .055) * smoothstep(.002, 0., abs(R.z) - .075) * .85); asp_ = .6; } if (ti == 27.) co = vec3(.50, .38, .17) * (.7 + .5 * te.b);
    #ifdef CERCA
    if (dib > .5) { float f = dib < 1.5 ? step(.5, fract(y * 21.)) : 0.; vec3 c2 = mix(co * .42, vec3(.78, .76, .70), step(dot(co, vec3(.33)), .16)); if (dib < 1.5) co = mix(co, c2, f * .85); else if (dib < 2.5) { vec2 g = vec2(abs(vNr.x) > .7 ? r.z : x, y) * 26.; float a = step(.55, fract(g.x)), b = step(.55, fract(g.y)); co = mix(co, c2, (a + b) * .32); co *= 1. - .25 * linea(fract(g.x) - .27, .04) - .25 * linea(fract(g.y) - .27, .04); } else if (del && ax < .085 && abs(y - 1.27) < .055) { float t = step(.45, hh(floor(vec2(x * 60., y * 45.)))); co = mix(co, c2, step(abs(y - 1.27) + ax * .25, .05) * .7 * (.4 + .6 * t)); } }
    #endif
    if (ab) { if (a2.w > .5) { float ga = smoothstep(.12, .0, abs(ax - .1)) * (del ? 1. : .55) * (smoothstep(.45, .62, y) * smoothstep(.92, .75, y) + .55 * smoothstep(.10, .03, abs(y - .47))); co = mix(co, co * 1.9 + .035, ga * .38); }
      #ifdef CERCA
      if (ti == 8. || ti == 28.) { se += linea(R.z + .004, .0010) * step(.11, ax) ; se += linea(ax, .0012) * step(.80, y) * (del ? 1. : 1.); if (del) se += linea(length(vec2(ax - .150, y - .985)) - .052, .0012) * step(ax, .15) * step(y, .985); else se += (linea(abs(ax - .075) - .048, .0012) * step(abs(y - .905), .058) + linea(abs(y - .905) - .058, .0012) * step(abs(ax - .075), .048)); }
      #endif
    } else {
      #ifdef CERCA
      if (ti == 4. || ti == 6.) { if (del) { se += linea(x - .014, .0008) * step(y, 1.47); float b = length(vec2(x - .002, (fract(y / .088) - .5) * .088)); oj = smoothstep(.0062, .0050, b) * step(y, 1.44); if (ti == 4.) se += (linea(abs(x - .085) - .045, .0009) * step(abs(y - 1.275), .052) + linea(y - 1.223, .0009) * step(abs(x - .085), .045) + linea(y - 1.312, .0009) * step(abs(x - .085), .045)); else se += linea(abs(ax - .115) - .062, .0010) * step(abs(y - .87), .07) + linea(y - .94, .0016) * step(abs(ax - .115), .062); } co = mix(co, mix(co * .35, vec3(.75), step(.5, dot(co, vec3(.33))) * .6), oj); alt_ += oj * 1.4; }
      if (ti == 5.) { float ci = linea(x, .0045); if (del) { co = mix(co, co * .35, ci); met_ = ci * step(.5, fract(y * 260.)) * .8; se += linea(ax - .012, .0009) + linea(ax - .135 + (y - .98) * .35, .0016) * step(abs(y - 1.0), .062); } float el = smoothstep(.93, .915, y); alt_ += el * sin(atan(r.x, r.z) * 190.) * .5; co *= 1. - el * .18; }
      if (ti == 3.) { se += linea(y - .902, .0009) + linea(length(R.xz - vec2(sign(R.x) * .2, 0.)) * 0. + y - 9., .001); }
      if (ti == 11.) { se += linea(abs(x) - .085, .0010) * step(abs(y - .87), .08) * step(.0, r.z) + linea(y - .95, .0014) * step(ax, .085); }
      if (ti == 10. && del) { float b = length(vec2(x, (fract(y / .055) - .5) * .055)); oj = smoothstep(.0065, .0050, b); alt_ += oj * 1.6; se += linea(x - .012, .0008); }
      #endif
      if (ti == 7. && del) { float v = ax - (y - 1.13) * .235; float cuel = step(1.452, y) * step(length(r.xz + vec2(0., .03)), .098); if ((v < 0. && y > 1.12) || cuel > .5) { float an = mix(.034, .020, smoothstep(1.14, 1.42, y)); bool cor = ax < an && p7.y < .5 && cuel < .5; co = cor ? a2.rgb : vec3(.72, .73, .72); if (cor) { asp_ = .5; co *= .82 + .36 * step(.5, fract((x + y) * 38.)); } } 
        #ifdef CERCA
        else { float bt = length(vec2(x - .018, y - 1.085)); bt = min(bt, length(vec2(x - .018, y - .985))); oj = smoothstep(.0095, .008, bt); co = mix(co, co * .4, oj); alt_ += oj * 1.4; se += linea(ax - .11, .05) * linea(y - .985, .0016) + linea(x, .0012) * step(y, 1.13); }
        #endif
      }
      if (ti == 12.) { float fr = smoothstep(.028, .024, abs(y - .965)) + smoothstep(.028, .024, abs(y - 1.10)) + smoothstep(.024, .020, abs(ax - .118)) * step(1.12, y); fr = min(fr, 1.); co = mix(co, vec3(.62, .64, .62), fr); asp_ = mix(asp_, .35, fr); brillo_ = 0.; }
      if (ti == 22.) { co *= .8 + .4 * te.r; float cin = smoothstep(.004, 0., abs(R.y - 1.703) - .012) * step(length(R.xz), .125); co = mix(co, vec3(.05, .035, .03), cin); }
      if (ti == 20.) asp_ = .3;
    }
    #ifdef CERCA
    float grueso = ti == 5. || ti == 6. ? .5 : 1.; alt_ += te.r * (ab && a2.w > .5 ? .42 : .22) * grueso + te2.g * 1.1 - se * .9; co *= 1. - min(se, 1.) * .30; co *= .90 + te.r * .16 + (te.b - .5) * .10; if (ab && a2.w > .5) co *= .93 + te2.b * .14;
    #endif
    if (atras) { co *= .28; }
  }
  luzp = mix(1., luzp, .92); diffuseColor.rgb = co * mix(luzp, 1., .35);`;
export function armaMaterial(T, tH, extra, cerca, pelito) {
  // material con esqueleto en textura; lo usan también los animales
  const U = { tH: { value: tH }, ...extra.uniforms },
    m = new T.MeshStandardMaterial({
      roughness: 0.85,
      metalness: 0,
      side: extra.dos === false ? T.FrontSide : T.DoubleSide,
      shadowSide: T.FrontSide
    });
  if (cerca) m.defines = { ...m.defines, CERCA: 1 };
  if (pelito) {
    m.defines = { ...m.defines, PELITO: 1 };
    m.transparent = true;
    m.depthWrite = false;
    m.polygonOffset = true;
    m.polygonOffsetFactor = -1;
  }
  const propio = !!extra.cupo;
  m.defines = { ...m.defines, FILAS_R: 3, CAPA_C: extra.cupo || 1, CAPA_A: (extra.cupo || 1) + 1 };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\n' + (extra.vert || VERT) + '\nvarying vec3 vRe; varying vec3 vNr; flat varying float vFi; varying vec4 vDa;'
      )
      .replace(
        '#include <beginnormal_vertex>',
        (propio ? 'vec3 pC_ = position, nC_ = normal; cara_(pC_, nC_); ' : 'vec3 pC_ = position, nC_ = normal; ') +
          'mat4 mH_ = cuerpo_(); vec3 objectNormal = normalize(mat3(mH_) * nC_); vRe = position; vNr = normal; vFi = fila; vDa = _dato;'
      )
      .replace('#include <begin_vertex>', 'vec3 transformed = (mH_ * vec4(panza_(pC_, nC_), 1.)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + (extra.frag || FRAG))
      .replace('#include <color_fragment>', extra.pinta || PINTA)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = asp_;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = met_;')
      .replace(
        '#include <normal_fragment_maps>',
        cerca
          ? 'if (alt_ != 0.) { vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float de = dot(sx, r1); vec2 dh = vec2(dFdx(alt_), dFdy(alt_)) * .0011 * smoothstep(9., 2., length(vViewPosition)); vec3 gr = sign(de) * (dh.x * r1 + dh.y * r2); normal = normalize(abs(de) * normal + gr); }'
          : ''
      )
      .replace(
        '#include <lights_physical_fragment>',
        '#include <lights_physical_fragment>\n#ifdef PELITO\nmaterial.specularColor *= .1;\n#endif' +
          (propio ? '\nif (zi == 3) material.specularColor *= .6;' : '')
      )
      .replace(
        '#include <lights_physical_pars_fragment>',
        T.ShaderChunk.lights_physical_pars_fragment.replace(
          'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
          propio
            ? 'if (piel_ > .5) { float nl_ = dot(geometryNormal, directLight.direction); vec3 w_ = vec3(.34, .13, .07); irradiance = clamp((nl_ + w_) / (1. + w_), 0., 1.) * directLight.color; } reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );'
            : 'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );'
        )
      )
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= luzp; reflectedLight.indirectSpecular *= luzp * luzp;');
  };
  m.customProgramCacheKey = () => (extra.clave || 'gente') + (cerca ? 1 : 0) + (pelito ? 'p' : '');
  return m;
}
export function armaSombra(T, tH, extra) {
  const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  m.defines = { ...m.defines, FILAS_R: 3, CAPA_C: extra.cupo || 1, CAPA_A: (extra.cupo || 1) + 1 };
  m.onBeforeCompile = s => {
    s.uniforms.tH = { value: tH };
    if (extra.uniforms) Object.assign(s.uniforms, extra.uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\n' + (extra.vert || VERT))
      .replace(
        '#include <begin_vertex>',
        (!extra.cupo ? 'vec3 pC_ = position, nC_ = normal; ' : 'vec3 pC_ = position, nC_ = normal; cara_(pC_, nC_); ') +
          'mat4 mH_ = cuerpo_(); vec3 transformed = (mH_ * vec4(panza_(pC_, nC_) - nC_ * .004, 1.)).xyz;'
      );
  };
  m.customProgramCacheKey = () => (extra.clave || 'gente') + 's';
  return m;
}
/* Una pieza repetida muchas veces. Lo que se ve y lo que da sombra no son los mismos: `n` se dibujan y `ns` dan sombra. */
export function pieza(T, geo, mat, som, max) {
  const fila = new T.InstancedBufferAttribute(new Float32Array(max), 1);
  fila.setUsage(T.DynamicDrawUsage);
  geo.setAttribute('fila', fila);
  const m = new T.InstancedMesh(geo, mat, max);
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  m.frustumCulled = false;
  m.receiveShadow = true;
  m.castShadow = !!som;
  m.raycast = () => {};
  m.count = 0;
  m.n = m.ns = 0;
  m.visible = false;
  if (som) {
    m.customDepthMaterial = som;
    m.onBeforeShadow = () => {
      m.count = m.ns;
    };
    m.onAfterShadow = () => {
      m.count = m.n;
    };
  }
  m.suma = (M, f) => {
    const k = m.ns++;
    m.instanceMatrix.array.set(M, k * 16);
    fila.array[k] = f;
  };
  m.cierra = () => {
    m.count = m.n;
    m.visible = m.ns > 0;
    if (m.ns) {
      m.instanceMatrix.clearUpdateRanges();
      m.instanceMatrix.addUpdateRange(0, m.ns * 16);
      m.instanceMatrix.needsUpdate = true;
      fila.clearUpdateRanges();
      fila.addUpdateRange(0, m.ns);
      fila.needsUpdate = true;
    }
  };
  return m;
}
export const lineal = (T, c, f = 1) => {
  const k = new T.Color(c);
  return [k.r * f, k.g * f, k.b * f];
};
const apaga = (T, c, k = 0.3) => {
  const q = new T.Color(c),
    h = {};
  q.getHSL(h);
  q.setHSL(h.h, h.s * (1 - k), h.l * 0.92);
  return [q.r, q.g, q.b];
}; // las telas de verdad son menos chillonas que un dibujo

let unico = null; // las caras se comparten entre la calle y las casas
// en el modelo, la ropa del antebrazo quedó soldada a la de la cadera, porque los brazos cuelgan pegados al cuerpo. Se separan: cada punto se queda con el lado que más pesa y los triángulos que cruzaban se repiten, uno para cerrar cada lado
function despega(T, g, RE) {
  const h = g.attributes._hueso,
    w = g.attributes._peso,
    ix = g.index;
  if (!h || !w || !ix || h.isInterleavedBufferAttribute || w.isInterleavedBufferAttribute) return;
  const n = h.count,
    br = i => (i > 5 && i < 9) || (i > 9 && i < 13),
    tr = i => i < 3 || (i > 12 && i < 21),
    A = h.array,
    P = w.array,
    lado = new Int8Array(n),
    X = ix.array,
    po = g.attributes.position,
    no = g.attributes.normal;
  // manga larga: la tela que mira hacia afuera del antebrazo es manga y la que lo mira de frente es del cuerpo
  const cerca = [];
  let largas = 0;
  if (no)
    for (let i = 0; i < n; i++) {
      const x = po.getX(i);
      if (Math.abs(x) < 0.13) continue;
      const k = x > 0 ? 6 : 10,
        a = RE[k],
        b = RE[k + 1],
        v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        q = [x - a[0], po.getY(i) - a[1], po.getZ(i) - a[2]],
        t = (v[0] * q[0] + v[1] * q[1] + v[2] * q[2]) / (v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
      if (t < 0.1 || t > 1.15) continue;
      const r = [q[0] - v[0] * t, q[1] - v[1] * t, q[2] - v[2] * t],
        d = Math.hypot(...r) || 1;
      if (d > 0.085) continue;
      let m = 0;
      for (let c = i * 4; c < i * 4 + 4; c++) if (br(A[c])) m += P[c];
      if (t > 0.6 && m > 127) largas++;
      cerca.push([i, k, (no.getX(i) * r[0] + no.getY(i) * r[1] + no.getZ(i) * r[2]) / d]);
    }
  if (largas > 9)
    for (const [i, k, o] of cerca) {
      if (Math.abs(o) < 0.4) continue;
      const c = i * 4;
      let a = 0,
        b = 0,
        s = 0;
      for (let e = c; e < c + 4; e++) {
        s += P[e];
        if (br(A[e])) a += P[e];
        else if (tr(A[e])) b += P[e];
      }
      if (o > 0 ? a >= b : b >= a) continue;
      const hu = o > 0 ? br : tr,
        r = o > 0 ? a : b;
      if (r) {
        for (let e = c; e < c + 4; e++) P[e] = hu(A[e]) ? (P[e] * s) / r : 0;
      } else {
        A[c] = o > 0 ? k : 0;
        P[c] = s;
        P[c + 1] = P[c + 2] = P[c + 3] = 0;
      }
    }
  for (let i = 0; i < n; i++) {
    let a = 0,
      b = 0;
    for (let c = i * 4; c < i * 4 + 4; c++) {
      if (br(A[c])) a += P[c];
      else if (tr(A[c])) b += P[c];
    }
    lado[i] = a > b ? 1 : b > a ? 2 : 0;
    if (!a || !b) continue;
    const fuera = a > b ? tr : br,
      k = i * 4;
    let t = 0,
      q = 0;
    for (let c = k; c < k + 4; c++) t += P[c];
    for (let c = k; c < k + 4; c++)
      if (fuera(A[c])) P[c] = 0;
      else q += P[c];
    for (let c = k; c < k + 4; c++) P[c] = (P[c] * t) / q;
  }
  const nue = [],
    tri = [],
    ya = new Map(),
    otro = (v, de) => {
      const k = v + '|' + de;
      if (!ya.has(k)) {
        ya.set(k, n + nue.length);
        nue.push([v, de]);
      }
      return ya.get(k);
    };
  for (let t = 0; t < X.length; t += 3) {
    const v = [X[t], X[t + 1], X[t + 2]],
      a = v.find(i => lado[i] === 1),
      b = v.find(i => lado[i] === 2);
    if (a === undefined || b === undefined) {
      tri.push(...v);
      continue;
    }
    tri.push(...v.map(i => (lado[i] === 2 ? otro(i, a) : i)), ...v.map(i => (lado[i] === 1 ? otro(i, b) : i)));
  }
  if (!nue.length) return;
  for (const k in g.attributes) {
    const o = g.attributes[k],
      s = o.itemSize,
      m = new o.array.constructor((n + nue.length) * s);
    m.set(o.array.subarray(0, n * s));
    nue.forEach(([v, de], j) => {
      const f = k === '_hueso' || k === '_peso' ? de : v;
      for (let c = 0; c < s; c++) m[(n + j) * s + c] = o.array[f * s + c];
    });
    g.setAttribute(k, new T.BufferAttribute(m, s, o.normalized));
  }
  g.setIndex(tri);
}
export function gente(T, { max = 300, sombra = 45, ruta = new URL('./modelos/gente.glb', import.meta.url).href } = {}) {
  const grupo = new T.Group();
  grupo.name = 'gente';
  const datos = new Float32Array(ANCHO * max * 4),
    tH = new T.DataTexture(datos, ANCHO, max, T.RGBAFormat, T.FloatType);
  tH.needsUpdate = true;
  const G = new Map(),
    libres = Array.from({ length: max }, (_, i) => max - 1 - i);
  let piezas = null,
    H = null,
    vivos = [],
    reloj = 0;
  const RO = unico || (unico = rostros(T, ruta)),
    extra = { cupo: RO.CUPO, uniforms: { ...RO.uniforms, tTela: { value: tejido(T) } } };
  const listo = Promise.all([new GLTFLoader().loadAsync(ruta), RO.listo]).then(([g]) => {
    const E = g.scene.userData.huesos ? g.scene.userData : g.parser.json.scenes[0].extras;
    H = { n: E.huesos, i: Object.fromEntries(E.huesos.map((h, i) => [h, i])), M: E.M, F: E.F };
    const mc = armaMaterial(T, tH, extra, 1),
      ml = armaMaterial(T, tH, extra, 0),
      ms = armaSombra(T, tH, extra),
      mp = [1, 0].map(k => armaMaterial(T, tH, extra, k, 1));
    piezas = {};
    g.scene.traverse(o => {
      if (!o.isMesh) return;
      const le = o.name.startsWith('lejos'),
        k = le ? 2 : +o.name.slice(-1);
      if (!le) despega(T, o.geometry, /F_\d$/.test(o.name) ? H.F : H.M);
      const fino = /^(ceja|pesta)/.test(o.name),
        ce = k === 0 || k === 3,
        m = pieza(
          T,
          o.geometry,
          fino ? mp[ce ? 0 : 1] : ce ? mc : ml,
          ce || fino || o.name === 'barba_1' ? null : ms,
          k === 3 ? 24 : k === 0 ? Math.min(max, 60) : max
        );
      if (fino) m.renderOrder = 2;
      m.name = o.name;
      piezas[o.name] = m;
      grupo.add(m);
    });
    for (const p of G.values()) viste(p);
    return api;
  });

  // ───── proporciones: un chico no es un adulto achicado ─────
  function cuerpo(p) {
    const o = p.ropa,
      a = o.a,
      F = o.S === 'F',
      RE = H[o.S],
      j = suave(0, 1, cl((17 - a) / 15, 0, 1)) * 0.45 + cl((17 - a) / 15, 0, 1) * 0.55,
      W = p.asp && p.asp.ancho ? p.asp.ancho : 1,
      viejo = suave(62, 82, a),
      al = (o.mujer ? 1.62 : 1.74) * mix(1, 0.97, viejo) * (1 + (azar(p.sem + 9) - 0.5) * 0.075),
      alto = mix(al, 1.74, j) * (a < 1 ? 0.42 : talla(a)),
      hip = RE[0][1],
      cue = RE[3][1];
    const hs = (o.mujer ? mix(0.955, 1, j) : 1) * (1 - 0.15 * j) * (a < 1 ? 0.86 : 1),
      cab = 0.295 * hs,
      pi = alto * (0.532 - 0.095 * j),
      tor = alto - pi - cab,
      sy = pi / hip,
      ty = tor / (cue - hip),
      r = alto / (F ? 1.64 : 1.76),
      tx = mix(1, 0.58, j) * mix(1, W, 0.85),
      tz = mix(1, 0.66, j) * mix(1, W, 0.9),
      l = mix(1, 0.6, j) * mix(1, W, 0.7),
      br = r * mix(1, 0.95, j),
      S = H.n.map(h =>
        /cadera|columna|pecho/.test(h)
          ? [tx, ty, tz]
          : /cuello|cabeza|pelo/.test(h)
            ? [hs, hs, hs]
            : /brazo|ante/.test(h)
              ? [l, br, l]
              : /mano|dedos/.test(h)
                ? [br * mix(1, 1.08, j), br, br * mix(1, 1.08, j)]
                : /muslo|pierna/.test(h)
                  ? [l, sy, l]
                  : [r, r, r]
      );
    p.C = {
      S,
      RE,
      F,
      r,
      sy,
      hs,
      alto,
      viejo,
      j,
      W,
      pierna: RE[13][1] * sy,
      largo1: 0,
      largo2: 0,
      tob: RE[15][1] * r,
      pie: r,
      sep: (F ? 0.062 : 0.078) * mix(1, 0.75, j) * W,
      panza: (cl(W - 1, 0, 0.2) * 0.3 + (a > 40 && !F ? azar(p.sem + 4) * 0.035 : 0)) * (1 - j)
    };
    const v = (i, k) => {
        const s = S[i],
          R = RE;
        return [(R[k][0] - R[i][0]) * s[0], (R[k][1] - R[i][1]) * s[1], (R[k][2] - R[i][2]) * s[2]];
      },
      C = p.C;
    C.v = {
      cc: v(0, 1),
      cp: v(1, 2),
      pn: v(2, 3),
      nc: esc(men(H.M[4], H.M[3]), hs),
      pel: esc(men(H.M[21], H.M[4]), hs),
      bI: v(2, 5),
      aI: v(5, 6),
      mI: v(6, 7),
      dI: v(7, 8),
      mu: v(0, 13),
      pi: v(13, 14),
      ti: v(14, 15),
      pu: v(15, 16)
    };
    C.largo1 = lar(C.v.pi);
    C.largo2 = lar(C.v.ti);
    const f = [0, 0, 1];
    C.B = [base(uni(C.v.aI), f), base(uni(C.v.mI), f), base(uni(C.v.pi), f), base(uni(C.v.ti), f)];
    C.lb1 = lar(C.v.aI);
    C.lb2 = lar(C.v.mI);
  }
  function viste(p) {
    const o = (p.ropa = vestir(p));
    if (!H) return;
    cuerpo(p);
    p.p0 = o.piezas.map(n => piezas[n + '_0']).filter(Boolean);
    p.p3 = o.piezas.map(n => piezas[n + '_3'] || piezas[n + '_0']).filter(Boolean);
    p.p1 = o.piezas.map(n => piezas[n + '_1']).filter(Boolean);
    p.p2 = piezas[o.lejos];
    const d = datos,
      b = (p.fila * ANCHO + PROP) * 4,
      pone = (i, c, w) => {
        d[b + i * 4] = c[0];
        d[b + i * 4 + 1] = c[1];
        d[b + i * 4 + 2] = c[2];
        d[b + i * 4 + 3] = w;
      },
      ro = c => (o.apaga ? apaga(T, c) : lineal(T, c)),
      a = o.a;
    pone(
      0,
      apaga(T, o.tono, 0.12).map(v => v * 0.95),
      suave(38, 78, a)
    );
    pone(
      1,
      apaga(T, o.pelo, 0.28).map(v => v * 0.8),
      a < 17 || o.mujer ? 0 : o.barba
    );
    pone(2, ro(o.c1), o.dibujo);
    pone(3, lineal(T, o.c3), azar(p.sem + 3));
    pone(4, lineal(T, o.zap), 0);
    pone(
      5,
      lineal(
        T,
        (p.asp && p.asp.ojos) ||
          (o.luz < 0.5
            ? ['#2a1a10', '#3b2415']
            : ['#2e1c10', '#3b2415', '#3b2415', '#4a2d18', '#5f4022', '#5f4022', '#665735', '#56664c', '#566f82', '#6b7f8a'])[
            Math.floor(azar(p.sem + 5) * (o.luz < 0.5 ? 2 : o.luz < 0.68 ? 8 : 10))
          ]
      ),
      0
    );
    pone(
      6,
      lineal(T, ['#8a3b3a', '#a14f4a', '#7c2f38'][p.sem % 3]),
      o.mujer && a > 16 && azar(p.sem + 16) < 0.6 ? 0.15 + azar(p.sem + 6) * 0.55 : 0
    );
    {
      const os = o.luz < 0.45,
        b = o.mujer ? 3 : 0,
        e = a < 18 ? [3, 3, 0] : a < 45 ? [b, b + 1, suave(24, 45, a)] : [b + 1, b + 2, suave(45, 72, a)],
        u = k => azar(p.sem * 17 + k);
      p.genes = {
        sem: p.sem,
        edad: a,
        mujer: !!o.mujer,
        tono: o.luz,
        ancho: p.asp && p.asp.ancho,
        padres: p.asp && p.asp.padres,
        rasgos: p.asp && p.asp.rasgos,
        tipos: p.asp && p.asp.tipos
      };
      p.rostro = null;
      RO.suelta(p);
      pone(9, [0, os ? (o.mujer ? 7 : 6) : e[0], os ? b + 2 : e[1]], os ? suave(50, 80, a) * 0.45 : e[2]);
      const A = p.asp || {};
      pone(
        10,
        [[0, 0.0055, 0.01, 0.006, 0.0022, 0.0014][o.estilo], A.cejas !== undefined ? A.cejas : (o.mujer ? 0.25 : 0.5) + u(3) * 0.5, 0],
        !os && u(4) < 0.22 ? 0.3 + u(5) * 0.6 : 0
      );
      pone(
        11,
        [o.estilo === 1 || o.estilo === 2 ? 1 : o.estilo === 3 ? 3 : o.estilo === 4 ? 1 : o.estilo, o.sombra, 0.2 + u(6) * 0.8],
        o.pelada ? 0.85 : 0
      );
    }
    pone(
      7,
      [p.C.panza, o.nino ? 2 : o.mujer ? 1 : 0, o.S === 'F' ? 1.073 : 1],
      o.piezas.some(n => /casco|gorra|sombrero/.test(n)) + 2 * o.larga
    );
    pone(8, o.denim ? lineal(T, ['#33435a', '#3d4f68', '#26303f', '#55677e'][Math.floor(azar(p.sem + 7) * 4)]) : ro(o.c2), 0);
    d[b + 3 * 4 + 3] = azar(p.sem + 3); // el jean va aparte
    d[b + 3 * 4 + 3] = o.denim && !o.lejosP ? 1 : 0;
  }

  // ───── lista del cuadro ─────
  const clave = r => `${r.oficio || ''}|${r.bolsa || r.pose === 'con bolsa' ? 1 : 0}|${r.valija ? 1 : 0}|${r.mochila ? 1 : 0}|${r.mujer}`;
  function pon(lista) {
    for (const p of G.values()) p.esta = false;
    for (const r of lista) {
      let p = G.get(r.id);
      if (!p) {
        if (!libres.length) continue;
        const sem = typeof r.id === 'number' ? r.id + 1 : [...String(r.id)].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7);
        p = {
          id: r.id,
          sem,
          fila: libres.pop(),
          x: r.x,
          y: r.y || 0,
          z: r.z,
          rum: r.rumbo || 0,
          ux: r.x,
          uz: r.z,
          fase: azar(sem) < 0.5 ? 0.12 : 0.62,
          vel: 0,
          anda: 0,
          A: null,
          pies: null,
          t0: azar(sem + 1) * 100,
          girov: 0
        };
        G.set(r.id, p);
      }
      p.esta = true;
      const k = clave(r);
      if (p.asp !== r.asp || p.k !== k) {
        p.asp = r.asp;
        p.k = k;
        p.oficio = r.oficio;
        p.bolsa = r.bolsa || r.pose === 'con bolsa';
        p.valija = r.valija;
        p.mochila = r.mochila;
        p.mujer = r.mujer;
        viste(p);
      }
      p.x = r.x;
      p.y = r.y || 0;
      p.z = r.z;
      if (r.rumbo !== undefined) p.rq = r.rumbo;
      p.v = r.v || 0;
      p.pose = r.pose || 'parado';
      p.asiento = r.asiento;
      p.mira = r.mira;
      p.lecho = r.lecho;
      p.duerme = r.duerme;
    }
    for (const [id, p] of G)
      if (!p.esta) {
        RO.suelta(p);
        libres.push(p.fila);
        G.delete(id);
      }
  }

  // ───── el movimiento ─────
  const D = 0.62; // parte del paso en que cada pie está apoyado
  const zancada = p => {
    const k = Math.sqrt(p.C.pierna / 0.92),
      v = p.vel / k;
    return cl(0.6 + 0.64 * v, 0.5, 1.9) * k * k * mix(1, 0.84, p.C.viejo);
  };
  const vuelta = x => Math.atan2(Math.sin(x), Math.cos(x)); // el giro más corto
  const huella = (p, l, ad, an) => {
    const s = Math.sin(an),
      c = Math.cos(an),
      x = l * (p.C.sep + (p.anda < 0.5 ? 0.018 : 0)),
      m = p.anda ? p.mr : 0,
      sm = Math.sin(an + m),
      cm = Math.cos(an + m);
    return [p.x + sm * ad + c * x, p.z + cm * ad - s * x];
  }; // en el piso, a `ad` metros adelante. an: giro sobre el eje vertical; mr: hacia dónde camina respecto de adonde mira
  const acerca = (f, h, tol, max, k) => {
    const x = f.x - h[0],
      z = f.z - h[1],
      d = Math.hypot(x, z);
    if (d > tol) {
      const e = Math.min(max, tol + (d - tol) * k) / d;
      f.x = h[0] + x * e;
      f.z = h[1] + z * e;
    }
  }; // un pie apoyado no se va más lejos de lo que da la pierna
  function pies(p, dt, an, dist) {
    const sen = p.A ? p.A.sen : 0,
      sn = SENT.has(p.pose),
      quiere = p.vel > (p.anda ? 0.06 : 0.12) && !sn && sen < 0.35 && p.pose !== 'acuesta' && p.ropa.a >= 1,
      gv = Math.min(1, Math.abs(p.gv || 0) / 4),
      L = zancada(p) * (1 - 0.45 * gv),
      ade = p.C.largo1 * (p.pose === 'piso' ? 1.3 : 0.92),
      sent = sn ? ade : ade * sen;
    if (!p.pies || p.salto)
      p.pies = [1, -1].map(l => {
        const h = huella(p, l, sent, an);
        return { l, x: h[0], z: h[1], an: an + l * 0.06, u: -1, dx: 0, dz: 0, cab: 0, alza: 0 };
      });
    if (quiere && !p.anda) {
      p.anda = 1;
      const s = Math.sin(an + p.mr),
        c = Math.cos(an + p.mr),
        ad = p.pies.map(f => (f.x - p.x) * s + (f.z - p.z) * c);
      p.fase = ad[0] < ad[1] ? D : D + 0.5 - 1;
      for (const f of p.pies) f.u = -1;
    } else if (!quiere && p.anda) {
      p.anda = 0;
      for (const f of p.pies)
        if (f.u >= 0) {
          f.u = 0;
          f.dx = f.x;
          f.dz = f.z;
          f.da = f.an;
        }
    }
    if (p.anda) p.fase = (p.fase + (dist + Math.abs(p.gv || 0) * dt * 0.22) / L + 1) % 1;
    p.L = L;
    const kc = 1 - Math.exp(-dt * 11),
      gira = (f, c, m) => {
        const g = vuelta(f.an - an - c);
        if (Math.abs(g) > m) f.an = an + c + Math.sign(g) * m;
        else f.an = an + c + g;
      };
    p.pies.forEach((f, i) => {
      if (p.anda) {
        const u = (p.fase + (i ? 0.5 : 0)) % 1;
        if (u < D) {
          f.u = -1;
          acerca(f, huella(p, f.l, L * (D / 2 - u), an), 0.05, 0.16, 1 - kc);
          gira(f, f.l * 0.07, 0.45);
          const s = u / D;
          f.cab = s < 0.16 ? -0.3 * (1 - suave(0, 0.16, s)) : suave(0.6, 1, s) * 0.8 * cl(L / 1.1, 0.4, 1);
          f.plano = 1;
        } else {
          const s = (u - D) / (1 - D);
          if (f.u < 0) {
            f.dx = f.x - p.x;
            f.dz = f.z - p.z;
            f.da = vuelta(f.an - an);
          }
          f.u = s;
          const h = huella(p, f.l, (L * D) / 2 + (1 - s) * (1 - D) * L, an),
            e = suave(0, 1, s) * 0.8 + s * 0.2,
            k = L * (1 - D) * s,
            dx = Math.sin(an + p.mr) * k,
            dz = Math.cos(an + p.mr) * k;
          f.x = mix(p.x + f.dx - dx, h[0], e);
          f.z = mix(p.z + f.dz - dz, h[1], e);
          f.an = an + mix(f.da, f.l * 0.07, e);
          const m = cl(L / 1.1, 0.4, 1);
          f.cab = mix(0.8 * m, -0.3, suave(0, 0.85, s));
          f.plano = 1 - suave(0, 0.35, s);
          f.alza = Math.sin(PI * s) * 0.028 * m;
          return;
        }
      } else {
        // quieto: si el lugar del pie quedó lejos, da un pasito
        const ab = f.l * 0.1,
          falta = cl(vuelta((p.rq === undefined ? p.rum : p.rq) - p.rum), -0.7, 0.7),
          at = an - falta,
          h = huella(p, f.l, sent + (p.pose === 'parado' && sen < 0.1 ? f.l * (azar(p.sem + 8) - 0.5) * 0.1 : 0), at),
          d = Math.hypot(h[0] - f.x, h[1] - f.z),
          g = Math.abs(vuelta(at + ab - f.an)),
          otro = p.pies[1 - i],
          dur = d > 0.15 || g > 0.5 ? 0.28 : 0.4;
        if (f.u < 0 && (otro.u < 0 || otro.u > 0.55) && (d > 0.06 || g > 0.35)) {
          f.u = 0;
          f.dx = f.x;
          f.dz = f.z;
          f.da = f.an;
        }
        if (f.u >= 0) {
          f.u = Math.min(1, f.u + dt / dur);
          const e = suave(0, 1, f.u);
          f.x = mix(f.dx, h[0], e);
          f.z = mix(f.dz, h[1], e);
          f.an = f.da + vuelta(at + ab - f.da) * e;
          f.cab *= Math.exp(-dt * 10);
          f.alza = Math.sin(PI * e) * 0.035;
          f.plano = 0;
          if (f.u >= 1) {
            f.u = -1;
            f.alza = 0;
          }
        } else {
          acerca(f, h, 0.22, 0.34, 1 - kc);
          f.cab *= Math.exp(-dt * 10);
          f.plano = 1;
        }
        gira(f, ab, 0.8);
        return;
      }
      f.alza = 0;
    });
  }
  const POSE = (p, t) => {
    // adónde van tronco, cabeza y brazos. Los brazos: dirección de cada tramo respecto del pecho (x hacia afuera), hacia dónde mira el pulgar y cuánto cierra la mano
    const C = p.C,
      s = p.sem,
      n = (f, k) => Math.sin(t * f + s * 1.7 + k) * 0.6 + Math.sin(t * f * 1.63 + s * 0.9 + k * 2.1) * 0.4,
      q = {
        cad: 0,
        roll: 0,
        sx: 0,
        baja: 0,
        ai: 0,
        pec: 0,
        ap: 0.03 + C.viejo * 0.2,
        rp: 0,
        cab: n(0.35, 1) * 0.28,
        ac: C.viejo * -0.02 + n(0.27, 2) * 0.05,
        rc: n(0.3, 4) * 0.04,
        B: null
      },
      ab = 0.09 + (C.W - 1) * 0.5 + (p.ropa.r === 'policia' ? 0.1 : 0),
      cuelga = l => ({ u: [Math.sin(ab), -1, 0.04], a: [0.02, -1, 0.2], p: [-0.25, 0, 1], c: 0.35 });
    q.B = [cuelga(1), cuelga(-1)];
    const a = p.ropa.a,
      k = p.pose;
    if (p.anda > 0.5) {
      const w = 2 * PI * p.fase,
        cs = Math.cos(w),
        sn = Math.sin(w),
        A = cl(p.vel / 1.1, 0.3, 1.15) * mix(1, 0.7, C.viejo);
      q.cad = -0.1 * cs * A;
      q.roll = 0.042 * sn;
      q.sx = 0.014 * sn;
      q.baja = 0.01 - 0.013 * Math.cos(2 * (w - 0.5)) + 0.012 * A;
      q.pec = 0.075 * cs * A;
      q.ap += 0.03 + p.vel * 0.012;
      q.rp = -0.02 * sn;
      q.cab *= 0.5;
      q.ac += 0.02;
      for (const i of [0, 1]) {
        const f = (i ? cs : -cs) * 0.42 * A,
          b = q.B[i];
        b.u = [Math.sin(ab) + 0.02, -Math.cos(f), Math.sin(f) + 0.02];
        const g = f + 0.22 + Math.max(0, f) * 0.75;
        b.a = [0.0 - Math.max(0, f) * 0.25, -Math.cos(g), Math.sin(g)];
      }
    } else if (k === 'charla') {
      const g = suave(-0.25, 0.3, n(0.55, 7)),
        h = suave(0.1, 0.5, n(0.47, 11)),
        m = n(2.6, 3),
        r = n(2.1, 5);
      q.roll = n(0.22, 3) * 0.03;
      q.sx = n(0.22, 3) * 0.02;
      q.cab = n(0.6, 1) * 0.16;
      q.ac = 0.02 + n(1.9, 2) * 0.05;
      q.rc = n(0.8, 6) * 0.06;
      q.pec = n(0.4, 8) * 0.08;
      q.B[0] = {
        u: [0.28, -1, 0.22 * g],
        a: [mix(0.02, -0.28 + m * 0.16, g), mix(-1, 0.1 + r * 0.22, g), mix(0.2, 1, g)],
        p: [mix(-0.25, 0.2, g), g, 0.4],
        c: 0.3
      };
      q.B[1] = {
        u: [0.24, -1, 0.25 * h],
        a: [mix(0.02, -0.3 + r * 0.14, h), mix(-1, m * 0.22, h), mix(0.2, 1, h)],
        p: [mix(-0.25, 0.1, h), h, 0.5],
        c: 0.35
      };
    } else if (k === 'reza') {
      q.ac = 0.38 + n(0.5, 2) * 0.02;
      q.cab = 0;
      q.rc = 0;
      q.ap += 0.06;
      for (const i of [0, 1])
        q.B[i] = { ik: [0.012, -0.075, 0.235], u: [0.3, -1, 0.1], p: [-0.05, 0.75, -0.55], d: [-0.06, 0.85, 0.5], c: 0.05 };
    } else if (k === 'arrodilla') {
      const v = azar(s + 21);
      q.rod = 1;
      q.ap = 0.05 + C.viejo * 0.1 + n(0.24, 3) * 0.012;
      q.ac = 0.08 + v * 0.2 + n(0.17, 2) * 0.03;
      q.cab = n(0.13, 1) * 0.05;
      q.rc = 0;
      for (const i of [0, 1])
        q.B[i] = {
          ik: [0.01, -0.13 - v * 0.03, 0.285],
          u: [0.62, -1, 0.22],
          p: [-0.05, 0.75, -0.55],
          d: [-0.06, 0.85, 0.5],
          c: v > 0.6 ? 0.75 : 0.05
        };
    } else if (k === 'acuesta') {
      q.yace = 1;
      q.ap = 0;
      q.ac = 0.16;
      q.cab = (azar(s + 14) - 0.5) * 0.7;
      q.rc = 0;
      const r = Math.sin(t * 1.3 + s) * 0.01;
      q.B[0] = { u: [0.22, -1, 0.06], a: [-0.42, -1, 0.34 + r], p: [-0.7, 0.2, 0.7], c: 0.35 };
      q.B[1] =
        azar(s + 15) < 0.5
          ? { u: [0.24, -1, 0.02], a: [0.1, -1, 0.05], p: [-0.2, 0, 1], c: 0.4 }
          : { u: [0.24, -1, 0.06], a: [-0.5, -1, 0.3 + r], p: [-0.7, 0.2, 0.7], c: 0.35 };
    } else if (k === 'piso') {
      q.sent = 1;
      q.ap = 0.16;
      q.ai = -0.05;
      q.cab = n(0.4, 1) * 0.4;
      q.ac = 0.3 + n(0.3, 2) * 0.06;
      for (const i of [0, 1])
        q.B[i] = {
          ik: [0.1 + n(1.1, i * 5) * 0.05, -0.36 + Math.max(0, n(0.9, i * 7)) * 0.1, 0.36 + n(0.8, i * 3) * 0.05],
          u: [0.45, -1, 0.1],
          p: [-0.6, 0.7, 0.2],
          d: [-0.2, -0.4, 1],
          c: 0.5
        };
    } else if (k === 'come') {
      const m = suave(0.15, 0.9, Math.sin(t * 1.15 + s)),
        g = i => ({ ik: [0.13, -0.285, 0.31], u: [0.42, -1, 0.05], p: [-0.7, 0.6, 0.2], d: [-0.3, -0.1, 1], c: 0.8 });
      q.sent = 1;
      q.ap = 0.09 + m * 0.04;
      q.ai = -0.04;
      q.ac = 0.18 - m * 0.06;
      q.cab = n(0.25, 1) * 0.22 * (1 - m);
      q.B = [g(0), g(1)];
      q.B[0].ik = [mix(0.13, 0.02, m), mix(-0.27, 0.015, m), mix(0.33, 0.185, m)];
      q.B[0].d = [mix(-0.3, -0.7, m), mix(-0.1, 0.45, m), mix(1, -0.2, m)];
    } else if (k === 'mate') {
      const m = suave(0.55, 0.98, Math.sin(t * 0.62 + s));
      q.sent = 1;
      q.ap = 0.02;
      q.ai = -0.1;
      q.cab = n(0.3, 1) * 0.35 * (1 - m);
      q.ac = 0.06 + m * 0.1;
      q.B[0] = {
        ik: [mix(0.12, 0.015, m), mix(-0.26, -0.035, m), mix(0.27, 0.205, m)],
        u: [0.42, -1, 0.08],
        p: [-0.5, 0.8, 0],
        d: [mix(-0.3, -0.8, m), 0.1, mix(1, 0.3, m)],
        c: 1
      };
      q.B[1] = { ik: [0.085, -0.4, 0.3], u: [0.35, -1, 0.1], p: [-0.8, 0.3, 0.4], d: [-0.12, -0.25, 1], c: 0.22 };
    } else if (k === 'lee') {
      const v = Math.max(0, n(0.23, 9) - 0.75) * 4;
      q.sent = 1;
      q.ap = 0.03;
      q.ai = -0.12;
      q.ac = 0.36 + n(0.15, 2) * 0.03;
      q.cab = Math.sin(t * 0.8 + s) * 0.07;
      q.B[0] = { ik: [0.085 - v * 0.06, -0.2 + v * 0.03, 0.285], u: [0.4, -1, 0.02], p: [-0.2, 0.9, 0.35], d: [-0.35, 0.35, 1], c: 0.75 };
      q.B[1] = { ik: [0.085, -0.2, 0.285], u: [0.4, -1, 0.02], p: [-0.2, 0.9, 0.35], d: [-0.35, 0.35, 1], c: 0.75 };
    } else if (k === 'celu') {
      const w = Math.max(0, n(2.6, 5)) * 0.01;
      q.sent = 1;
      q.ap = 0.05;
      q.ai = -0.08;
      q.ac = 0.4 + n(0.15, 2) * 0.03;
      q.cab = n(0.2, 1) * 0.1;
      q.B[0] = { ik: [0.045 + w, -0.2 + w, 0.27], u: [0.42, -1, 0.02], p: [-0.2, 0.9, 0.35], d: [-0.35, 0.35, 1], c: 0.7 };
      q.B[1] = { ik: [0.06, -0.215, 0.265], u: [0.4, -1, 0.02], p: [-0.2, 0.9, 0.35], d: [-0.35, 0.35, 1], c: 0.8 };
    } else if (k === 'teclea') {
      q.sent = 1;
      q.ap = 0.07;
      q.ai = -0.03;
      q.ac = 0.05 + n(0.3, 2) * 0.04;
      q.cab = n(0.35, 1) * 0.14;
      for (const i of [0, 1])
        q.B[i] = {
          ik: [0.085 + n(1.3, i * 5) * 0.018, -0.285 + n(6.5, i * 7) * 0.01, 0.375 + n(1.7, i * 3) * 0.012],
          u: [0.32, -1, -0.02],
          p: [-0.9, 0.4, 0.1],
          d: [-0.12, -0.1, 1],
          c: 0.5 + n(7.5, i) * 0.16
        };
    } else if (k === 'guitarra') {
      const w = t * 5.2 + s,
        r = Math.sin(w) * 0.035;
      q.sent = 1;
      q.ap = 0.06;
      q.ai = -0.06;
      q.ac = 0.16 + n(0.3, 2) * 0.05;
      q.cab = 0.22 + n(0.35, 1) * 0.16;
      q.rc = n(0.5, 4) * 0.05;
      q.B[0] = { ik: [0.1, -0.27 + r, 0.27], u: [0.62, -1, 0.02], p: [-0.3, 0.8, 0.3], d: [-0.75, -0.35, 0.5], c: 0.45 };
      q.B[1] = {
        ik: [0.3, -0.13 + n(0.7, 5) * 0.015, 0.33 + n(0.6, 6) * 0.02],
        u: [0.55, -1, 0.15],
        p: [-0.2, 0.6, -0.6],
        d: [-0.1, 0.75, 0.4],
        c: 0.85 + n(2.2, 7) * 0.2
      };
    } else if (k === 'teje') {
      q.sent = 1;
      q.ap = 0.07;
      q.ai = -0.06;
      q.ac = 0.34 + n(0.2, 2) * 0.04;
      q.cab = n(0.25, 1) * 0.1;
      for (const i of [0, 1])
        q.B[i] = {
          ik: [0.06 + n(3.1, i * 5) * 0.012, -0.255 + n(3.7, i * 7) * 0.014, 0.285 + n(2.9, i * 3) * 0.012],
          u: [0.42, -1, 0.02],
          p: [-0.4, 0.85, 0.2],
          d: [-0.55, 0.15, 0.8],
          c: 0.95
        };
    } else if (k === 'dibuja') {
      const w = t * 3.1 + s;
      q.sent = 1;
      q.ap = 0.14;
      q.ai = -0.03;
      q.ac = 0.3 + n(0.2, 2) * 0.04;
      q.cab = n(0.3, 1) * 0.12;
      q.B[0] = {
        ik: [0.05 + Math.cos(w) * 0.03, -0.29, 0.35 + Math.sin(w * 1.3) * 0.025],
        u: [0.42, -1, 0.05],
        p: [-0.5, 0.75, 0.1],
        d: [-0.35, -0.35, 1],
        c: 0.95
      };
      q.B[1] = { ik: [0.12, -0.295, 0.32], u: [0.42, -1, 0.05], p: [-0.9, 0.4, 0.1], d: [-0.45, -0.1, 1], c: 0.25 };
    } else if (k === 'arma') {
      q.sent = 1;
      q.ap = 0.13;
      q.ai = -0.03;
      q.ac = 0.32 + n(0.25, 2) * 0.05;
      q.cab = n(0.35, 1) * 0.14;
      for (const i of [0, 1])
        q.B[i] = {
          ik: [0.075 + n(1.5, i * 5) * 0.025, -0.255 + n(1.9, i * 7) * 0.02, 0.35 + n(1.2, i * 3) * 0.02],
          u: [0.42, -1, 0.05],
          p: [-0.6, 0.7, 0.1],
          d: [-0.45, -0.25, 1],
          c: 0.85 + n(2.4, i) * 0.2
        };
    } else if (k === 'oye') {
      const b = Math.sin(t * 5.6 + s);
      q.sent = 1;
      q.ap = 0.01;
      q.ai = -0.1;
      q.ac = 0.05 + b * 0.035;
      q.cab = n(0.3, 1) * 0.28;
      q.rc = Math.sin(t * 2.8 + s) * 0.04;
      for (const i of [0, 1])
        q.B[i] = {
          ik: [0.085, -0.4 + (i ? 0 : Math.max(0, b) * 0.018), 0.3],
          u: [0.35, -1, 0.1],
          p: [-0.8, 0.3, 0.4],
          d: [-0.12, -0.25, 1],
          c: 0.22
        };
    } else if (k === 'riega') {
      q.ap = 0.13;
      q.ac = 0.22;
      q.cab = n(0.3, 1) * 0.1;
      q.B[0] = { ik: [0.05, -0.2 + n(0.5, 5) * 0.015, 0.37], u: [0.4, -1, 0.05], p: [-0.5, 0.8, 0.1], d: [-0.1, -0.2, 1], c: 1.3 };
    } else if (k === 'baila') {
      const w = t * 5.6 + s,
        a = Math.sin(w / 2),
        b = Math.cos(w);
      q.roll = a * 0.085;
      q.sx = a * 0.04;
      q.cad = a * 0.1;
      q.pec = -a * 0.12;
      q.baja = 0.022 + b * 0.014;
      q.ac = 0.02 + b * 0.03;
      q.cab = -a * 0.1;
      q.B[0] = {
        ik: [0.15 + a * 0.04, -0.2 + b * 0.03, 0.25 + a * 0.05],
        u: [0.62, -1, 0.02],
        p: [-0.6, 0.5, 0.3],
        d: [-0.3, 0.35, 1],
        c: 0.75
      };
      q.B[1] = {
        ik: [0.15 - a * 0.04, -0.2 - b * 0.03, 0.25 - a * 0.05],
        u: [0.62, -1, 0.02],
        p: [-0.6, 0.5, 0.3],
        d: [-0.3, 0.35, 1],
        c: 0.75
      };
    } else if (k === 'dientes') {
      const v = Math.sin(t * 15) * 0.016;
      q.ap = 0.1;
      q.ac = 0.1;
      q.cab = n(0.5, 1) * 0.1;
      q.B[0] = { ik: [0.045 + v, 0.005, 0.185], u: [0.75, -1, 0.1], p: [-0.3, 0.9, 0.1], d: [-1, 0.25, 0.2], c: 1.1 };
    } else if (k === 'cocina') {
      q.ap = 0.1 + n(0.6, 3) * 0.02;
      q.ac = 0.26 + n(0.4, 2) * 0.05;
      q.cab = n(0.45, 1) * 0.16;
      const w = t * 2.4 + s;
      q.B[0] = {
        ik: [0.05 + Math.cos(w) * 0.035, -0.22, 0.35 + Math.sin(w) * 0.035],
        u: [0.45, -1, 0.05],
        p: [-0.5, 0.8, 0.1],
        d: [-0.3, -0.3, 1],
        c: 1
      };
      q.B[1] = {
        ik: [0.12 + n(0.9, 5) * 0.03, -0.25 + n(1.3, 7) * 0.02, 0.32],
        u: [0.35, -1, 0.05],
        p: [-0.7, 0.7, 0.1],
        d: [-0.25, -0.25, 1],
        c: 0.6
      };
    } else if (k === 'sentado' || k === 'sienta') {
      q.sent = 1;
      q.ap = 0.02 + C.viejo * 0.1;
      q.ai = -0.1;
      q.cab = n(0.3, 1) * 0.3;
      q.ac = 0.05 + n(0.2, 2) * 0.06;
      for (const i of [0, 1]) q.B[i] = { ik: [0.085, -0.4, 0.3], u: [0.35, -1, 0.1], p: [-0.8, 0.3, 0.4], d: [-0.12, -0.25, 1], c: 0.22 };
    } else if (k === 'trabaja' || k === 'barre') {
      const r = k === 'barre' ? 'limpieza' : p.ropa.r,
        w = t * 2.1 + s,
        m = Math.sin(w),
        c = Math.cos(w);
      if (r === 'limpieza' || r === 'campo' || r === 'obra') {
        q.herr = r === 'limpieza' ? 'escoba' : 'pala';
        q.ap = 0.26 + m * 0.06;
        q.ac = 0.2;
        q.cab = -0.12 + m * 0.06;
        q.pec = m * 0.16;
        q.baja = 0.035;
        q.B[0] = { ik: [0.02 + m * 0.06, -0.16 + c * 0.02, 0.3], u: [0.4, -1, 0.1], p: [-0.3, 1, 0.1], d: [-0.5, -0.3, 0.8], c: 1.25 };
        q.B[1] = { ik: [0.1 - m * 0.07, -0.4, 0.3], u: [0.5, -1, 0], p: [-0.3, 0.8, 0.4], d: [0.1, -0.7, 0.7], c: 1.25 };
      } else {
        q.ap += 0.12 + n(0.6, 3) * 0.02;
        q.ac = 0.24 + n(0.4, 2) * 0.05;
        q.cab = n(0.45, 1) * 0.16;
        for (const i of [0, 1])
          q.B[i] = {
            ik: [0.1 + n(1.5, i * 5) * 0.035, -0.235 + n(2.3, i * 7) * 0.025, 0.34 + n(1.2, i * 3) * 0.03],
            u: [0.35, -1, 0.05],
            p: [-0.7, 0.7, 0.1],
            d: [-0.25, -0.25, 1],
            c: 0.55 + n(2.9, i) * 0.15
          };
      }
    } else {
      q.roll = n(0.13, 3) * 0.045;
      q.sx = n(0.13, 3) * 0.028;
      q.pec = n(0.19, 5) * 0.05;
      const e = azar(s + 12);
      if (e < 0.22 && a > 14 && !p.ropa.cosa) {
        for (const i of [0, 1])
          q.B[i] = { ik: [0.018, -0.335, 0.175], u: [0.3, -1, 0.02], p: [-0.6, 0.75, 0.1], d: [-0.7, -0.4, 0.5], c: 0.45 };
      }
    }
    if (a < 1) {
      q.sent = 2;
      q.B[0] = { u: [0.72, -0.62, 0.62], a: [-0.12, 0.02 + n(1.4, 1) * 0.4, 1], p: [0, 1, 0], c: 0.5 };
      q.B[1] = { u: [0.72, -0.62, 0.62], a: [-0.12, -0.02 + n(1.7, 3) * 0.4, 1], p: [0, 1, 0], c: 0.5 };
    }
    const co = p.ropa.cosa;
    if (co && !q.sent && k !== 'reza') {
      if (co === 'bolsa') {
        q.B[1] = { u: [0.16 + (C.W - 1), -1, (q.B[1].u[2] || 0) * 0.3], a: [0.1, -1, 0.06], p: [-0.1, 0, 1], c: 1.35 };
        q.rp += 0.025;
      } else if (co === 'valija') q.B[1] = { u: [0.2, -1, -0.42], a: [0.12, -1, -0.22], p: [0.35, 0, 1], c: 1.35 };
      else {
        const w = p.anda > 0.5 ? Math.cos(2 * PI * p.fase) * 0.16 : 0;
        q.B[1] = { u: [0.2, -1, 0.1 + w], a: [0.05, -1, 0.62 + w], p: [0.0, 0.6, 0.8], c: 1.3 };
      }
    }
    q.ap += Math.sin(t * 1.5 + s) * 0.005;
    return q;
  };
  const hue = (p, i, A, j, rest) => {
    const b = (p.fila * ANCHO + i * 3) * 4,
      S = p.C.S[i],
      d = datos;
    for (let f = 0; f < 3; f++) {
      const x = A[f * 3] * S[0],
        y = A[f * 3 + 1] * S[1],
        z = A[f * 3 + 2] * S[2];
      d[b + f * 4] = x;
      d[b + f * 4 + 1] = y;
      d[b + f * 4 + 2] = z;
      d[b + f * 4 + 3] = j[f] - x * rest[0] - y * rest[1] - z * rest[2];
    }
  };
  const M4 = new Float32Array(16);
  function mueve(p, dt) {
    const C = p.C,
      V = C.v,
      RE = C.RE,
      t = reloj + p.t0;
    let dx = p.x - p.ux,
      dz = p.z - p.uz;
    p.salto = Math.hypot(dx, dz) > 2.5;
    if (p.salto) dx = dz = 0;
    p.ux = p.x;
    p.uz = p.z;
    const dist = Math.hypot(dx, dz);
    if (dt > 0) p.vel = mix(p.vel, Math.min(dist / dt, 4), 1 - Math.exp(-dt * (dist > 0 ? 9 : 14)));
    {
      let g = (((p.rq === undefined ? p.rum : p.rq) - p.rum + PI * 5) % (2 * PI)) - PI;
      const m = dt * (p.anda ? 5 : 3.4),
        q = p.salto ? g : cl(g * (1 - Math.exp(-dt * 9)), -m, m);
      p.rum += q;
      if (dt > 0) p.gv = p.salto ? 0 : (p.gv || 0) + (q / dt - (p.gv || 0)) * (1 - Math.exp(-dt * 12));
    }
    const an = PI / 2 - p.rum,
      sa = Math.sin(an),
      ca = Math.cos(an);
    {
      const k = p.vel > 0.1 && dist > 1e-5 ? cl(vuelta(Math.atan2(dx, dz) - an), -1.3, 1.3) : 0;
      p.mr = (p.mr || 0) + (k - (p.mr || 0)) * (1 - Math.exp(-dt * 10));
    }
    pies(p, dt, an, dist);
    const q = POSE(p, t);
    if (p.mira && !q.yace) {
      const d = Math.atan2(p.mira[0] - p.x, p.mira[1] - p.z) - an;
      q.cab = cl(Math.atan2(Math.sin(d), Math.cos(d)), -1.15, 1.15) * 0.85 + q.cab * 0.15;
    }
    let a = p.A;
    const k = !a || p.salto ? 1 : 1 - Math.exp(-dt * (p.anda > 0.5 ? 14 : 6));
    if (!a)
      a = p.A = {
        cad: 0,
        roll: 0,
        sx: 0,
        baja: 0,
        ai: 0,
        pec: 0,
        ap: 0,
        rp: 0,
        cab: 0,
        ac: 0,
        rc: 0,
        sen: q.sent ? 1 : 0,
        yac: q.yace ? 1 : 0,
        B: [0, 1].map(() => ({ u: [0, -1, 0], a: [0, -1, 0.2], p: [0, 0, 1], m: [0, -1, 0.2], c: 0.3 }))
      };
    for (const h of ['cad', 'roll', 'sx', 'baja', 'ai', 'pec', 'ap', 'rp', 'cab', 'ac', 'rc']) a[h] += (q[h] - a[h]) * k;
    if (a.sl === undefined) a.sl = a.sen;
    a.sl += cl((q.sent ? 1 : 0) - a.sl, -dt / 0.85, dt / 0.95);
    if (p.salto) a.sl = q.sent ? 1 : 0;
    a.sen = suave(0, 1, a.sl);
    a.inc = Math.sin(PI * a.sen) * 0.5;
    if (p.salto) {
      a.yac = q.yace ? 1 : 0;
      a.rod = q.rod ? 1 : 0;
    }
    a.rod = (a.rod || 0) + cl((q.rod ? 1 : 0) - (a.rod || 0), -dt / 1.2, dt / 1.2);
    const Ro = suave(0, 1, a.rod);
    a.yac += cl((q.yace ? 1 : 0) - a.yac, -dt / 1.5, dt / 1.5);
    const Y = suave(0, 1, a.yac),
      dobla = Math.sin(PI * Y);
    const f3 = [0, 0, 1];
    // pies en el marco de la persona y altura de la cadera: la que dejan las piernas
    const tob = p.pies.map(f => {
      const x = f.x - p.x,
        z = f.z - p.z,
        y0 = C.tob,
        c = f.cab,
        g = f.an - an,
        sg = Math.sin(g),
        cg = Math.cos(g),
        lp = (c > 0 ? 0.135 : -0.045) * C.pie,
        zz = lp + -lp * Math.cos(c) + y0 * Math.sin(c),
        yy = y0 * Math.cos(c) + lp * Math.sin(c) + (f.alza || 0);
      return { x: ca * x - sa * z + sg * zz, z: sa * x + ca * z + cg * zz, y: yy, g, c, plano: f.plano };
    });
    if (Y > 0.001)
      tob.forEach((e, i) => {
        const l = i ? -1 : 1,
          m = (k, v) => {
            e[k] = mix(e[k], v, Math.min(1, Y * 2));
          };
        m('x', l * (C.sep + 0.01));
        m('z', 0.01 + dobla * 0.42 * C.pierna);
        m('y', C.tob + dobla * 0.42 * C.pierna);
        m('g', l * 0.28);
        m('c', 0);
      });
    if (a.sen > 0.01 && p.pose !== 'piso') {
      const cu = (p.asiento || 0.45) + 0.05 - C.largo2 - C.tob;
      if (cu > 0)
        tob.forEach(e => {
          e.y += cu * a.sen;
        });
    }
    if (Ro > 0.001)
      tob.forEach((e, i) => {
        const l = i ? -1 : 1,
          m = (k, v) => {
            e[k] = mix(e[k], v, Ro);
          };
        m('x', l * (C.sep + 0.015));
        m('z', -C.largo2 * 0.97);
        m('y', (p.asiento || 0) + 0.058 * C.r);
        m('g', l * 0.04);
        m('c', 1.22);
        e.plano = mix(e.plano === undefined ? 1 : e.plano, 1, Ro);
      }); // de rodillas: la pierna hacia atrás y la punta del pie en el piso
    // a los más chicos les cuelgan los pies
    const Rc = giro(a.cad, a.ai * a.sen, a.roll),
      l12 = (C.largo1 + C.largo2) * 0.996;
    let hy = C.pierna - RE[13][1] * C.sy + RE[0][1] * C.sy - a.baja * C.r - 0.006;
    const mu = [ap(Rc, V.mu), ap(Rc, [-V.mu[0], V.mu[1], V.mu[2]])],
      tm = hy - 0.15 * C.pierna;
    if (Ro < 0.001 && Y < 0.001)
      tob.forEach((e, i) => {
        const l = i ? -1 : 1;
        if (l * e.x < 0.02) e.x = l * 0.02;
        if (a.sen > 0.001) return;
        const x0 = mu[i][0] + a.sx,
          z0 = mu[i][2],
          al = tm + mu[i][1] - e.y,
          R = Math.sqrt(Math.max(0.01, l12 * l12 - al * al)),
          x = e.x - x0,
          z = e.z - z0,
          h = Math.hypot(x, z);
        if (h > R) {
          e.x = x0 + (x * R) / h;
          e.z = z0 + (z * R) / h;
        }
      });
    tob.forEach((e, i) => {
      const h = Math.hypot(e.x - mu[i][0] - a.sx, e.z - mu[i][2]),
        top = e.y + Math.sqrt(Math.max(0.02, l12 * l12 - h * h)) - mu[i][1];
      const d = hy - top;
      if (d > -0.02) hy = Math.min(hy, top) - Math.max(0, 0.02 - Math.abs(d)) ** 2 / 0.08;
    });
    if (Ro > 0.001) hy = mix(hy, (p.asiento || 0) + 0.058 * C.r + C.largo1 * 0.995 - (mu[0][1] + mu[1][1]) / 2, Ro);
    if (a.sen > 0.001) hy = mix(hy, p.ropa.a < 1 ? 0.09 : (p.asiento || 0.45 * Math.min(1, C.r * 1.05)) + 0.09 * C.S[0][2], a.sen);
    a.hy = a.hy === undefined || p.salto ? hy : a.hy + (hy - a.hy) * (1 - Math.exp(-dt * 26));
    const cad = [a.sx * C.r, a.hy, a.sen * -0.05];
    const ap_ = a.ap + (a.inc || 0),
      Rp = giro(a.pec, ap_, a.rp),
      Rm = giro((a.cad + a.pec) / 2, ap_ * 0.5 + a.ai * a.sen * 0.4, (a.roll + a.rp) / 2),
      Rk = giro(a.pec * 0.5 + a.cab, a.ac, a.rc),
      Rn = giro(a.pec * 0.7 + a.cab * 0.45, mix(a.ap + 0.02, a.ac, 0.45), a.rc * 0.5);
    const col = mas(cad, ap(Rc, V.cc)),
      pec = mas(col, ap(Rm, V.cp)),
      cue = mas(pec, ap(Rp, V.pn)),
      cab = mas(cue, ap(Rn, V.nc));
    hue(p, 0, Rc, cad, RE[0]);
    hue(p, 1, Rm, col, RE[1]);
    hue(p, 2, Rp, pec, RE[2]);
    hue(p, 3, Rn, cue, H.M[3]);
    hue(p, 4, Rk, cab, H.M[4]);
    hue(p, 21, giro(a.pec * 0.75 + a.cab * 0.25, a.ap * 0.8 + a.ac * 0.15 - 0.02, a.rp * 0.5), mas(cab, ap(Rk, V.pel)), H.M[21]);
    // brazos
    let mano = [0, 0];
    for (const i of [0, 1]) {
      const l = i ? -1 : 1,
        b = q.B[i],
        c = a.B[i],
        ho = mas(pec, ap(Rp, [V.bI[0] * l, V.bI[1], V.bI[2]]));
      let u = uni(b.u),
        fo;
      if (b.ik) {
        const e = C.lb1 + C.lb2,
          k2 = e / 0.56,
          me = [b.ik[0] * l, b.ik[1] * k2, b.ik[2] * k2],
          ob = men(me, [V.bI[0] * l, V.bI[1] - V.pn[1], V.bI[2]]);
        ob[0] *= l;
        let d = Math.min(lar(ob), e * 0.985);
        const w = uni(ob),
          co = cl((C.lb1 * C.lb1 + d * d - C.lb2 * C.lb2) / (2 * C.lb1 * d), -1, 1),
          si = Math.sqrt(1 - co * co),
          po = uni(men(b.u, esc(w, pun(b.u, w))));
        u = mas(esc(w, co), esc(po, si));
        fo = uni(men(esc(w, d), esc(u, C.lb1)));
      } else fo = uni(b.a);
      for (const [n, v] of [
        ['u', u],
        ['a', fo],
        ['p', b.p],
        ['m', b.d ? uni(b.d) : fo]
      ])
        for (let j = 0; j < 3; j++) c[n][j] += (v[j] - c[n][j]) * k;
      c.c += (b.c - c.c) * k;
      const mu_ = v => ap(Rp, [v[0] * l, v[1], v[2]]),
        d1 = mu_(uni(c.u)),
        d2 = mu_(uni(c.a)),
        pu = mu_(c.p),
        d3 = mu_(uni(c.m)),
        B0 = C.B[0],
        B1 = C.B[1],
        es = B => (i ? [B[0], -B[1], -B[2], -B[3], B[4], B[5], -B[6], B[7], B[8]] : B);
      const fl = men(d2, esc(d1, pun(d1, d2))),
        R1 = porT(base(d1, mas(fl, esc(ap(Rp, f3), 0.12))), es(B0)),
        cod = mas(ho, ap(R1, [V.aI[0] * l, V.aI[1], V.aI[2]])),
        R2 = porT(base(d2, pu), es(B1)),
        mun = mas(cod, ap(R2, [V.mI[0] * l, V.mI[1], V.mI[2]])),
        R3 = porT(base(d3, pu), es(B1)),
        nud = mas(mun, ap(R3, [V.dI[0] * l, V.dI[1], V.dI[2]])),
        o = 5 + i * 4,
        X = v => [v[0] * l, v[1], v[2]];
      hue(p, o, R1, ho, X(RE[5]));
      hue(p, o + 1, R2, cod, X(RE[6]));
      hue(p, o + 2, R3, mun, X(RE[7]));
      hue(p, o + 3, por(R3, giro(0, 0, -l * c.c)), nud, X(RE[8]));
      mano[i] = mas(nud, ap(R3, [-0.022 * l * C.r, -0.018 * C.r, 0]));
    }
    // piernas
    tob.forEach((e, i) => {
      const l = i ? -1 : 1,
        h = mas(cad, mu[i]),
        T1 = [e.x, e.y, e.z],
        w0 = men(T1, h),
        d = cl(lar(w0), 0.05, (C.largo1 + C.largo2) * 0.9995),
        w = uni(w0),
        co = cl((C.largo1 ** 2 + d * d - C.largo2 ** 2) / (2 * C.largo1 * d), -1, 1),
        si = Math.sqrt(1 - co * co),
        g = e.g * 0.55 + a.cad * 0.3 + l * 0.03 + l * a.sen * 0.12,
        pol = [Math.sin(g), a.sen * 0.9, Math.cos(g)],
        po = uni(men(pol, esc(w, pun(pol, w)))),
        u = mas(esc(w, co), esc(po, si)),
        ro = mas(h, esc(u, C.largo1)),
        u2 = uni(men(T1, ro)),
        es = B => (i ? [B[0], -B[1], -B[2], -B[3], B[4], B[5], -B[6], B[7], B[8]] : B),
        X = v => [v[0] * l, v[1], v[2]],
        fr = mas(po, esc(w, -0.0001)),
        R1 = porT(base(u, fr), es(C.B[2])),
        R2 = porT(base(u2, fr), es(C.B[3])),
        R3 = giro(e.g, e.c),
        o = 13 + i * 4;
      hue(p, o, R1, h, X(RE[13]));
      hue(p, o + 1, R2, ro, X(RE[14]));
      hue(p, o + 2, R3, T1, X(RE[15]));
      hue(p, o + 3, giro(e.g, e.c > 0 ? e.c * (1 - e.plano) : e.c), mas(T1, ap(R3, X(V.pu))), X(RE[16]));
    });
    // lo que lleva en la mano
    p.herr = q.herr || '';
    const co = p.herr || p.ropa.cosa;
    if (co) {
      let R = giro(0, 0, 0),
        j = mano[1];
      p.C.S[22] = [1, 1, 1];
      if (co === 'bolsa') {
        const b = p.anda > 0.5 ? Math.cos(2 * PI * p.fase) * 0.07 : 0;
        R = giro((PI / 2) * 0 + 0.06, -b, 0);
        j = mas(j, [0, 0.004, 0]);
        p.C.S[22] = [C.r, C.r, C.r];
      } else if (co === 'valija') {
        const y = j[1],
          s = Math.min(1, C.r);
        const inc = Math.acos(cl(y / (0.8 * s), 0.2, 1));
        R = giro(0, inc, 0);
        p.C.S[22] = [s, s, s];
      } else if (co === 'baston') {
        const w = p.anda > 0.5 ? Math.cos(2 * PI * p.fase) * 0.13 : 0.03;
        R = giro(0, -w, 0.02);
        const lg = j[1] / Math.cos(w);
        p.C.S[22] = [1, lg / 0.868, 1];
      } else {
        const d = uni(men(mano[0], mano[1]));
        R = porT(base(d, [0, 0, 1]), base([0, 1, 0], f3));
        const baja = j[1] / Math.max(0.3, d[1]);
        j = mas(mano[1], esc(d, 0.02));
        p.C.S[22] = [1, cl(baja / (p.herr === 'escoba' ? 0.96 : 0.96), 0.7, 1.25), 1];
      }
      hue(p, 22, R, j, H.M[22]);
    }
    const pa_ = ((t * 0.9 + p.sem * 1.7) % (3.1 + azar(p.sem + 18) * 2.4)) / 0.2,
      h_ =
        p.pose === 'charla'
          ? cl(Math.sin(t * 9.1 + p.sem) * 0.5 + Math.sin(t * 5.3 + p.sem * 2) * 0.4, 0, 1) *
            suave(-0.25, 0.3, Math.sin(t * 0.55 + p.sem * 1.7 + 7) * 0.6 + Math.sin(t * 0.9 + p.sem * 0.9 + 14.7) * 0.4) *
            0.42
          : p.pose === 'come'
            ? suave(0.7, 0.98, Math.sin(t * 1.15 + p.sem)) * 0.4
            : 0;
    datos[(p.fila * ANCHO + PROP + 4) * 4 + 3] = p.duerme || p.pose === 'reza' ? 1 : pa_ < 1 ? Math.sin(PI * pa_) : 0;
    datos[(p.fila * ANCHO + PROP + 10) * 4 + 2] = h_;
    {
      const s_ =
        p.duerme || p.pose === 'reza'
          ? 0
          : p.pose === 'charla'
            ? 0.35 + 0.45 * suave(-0.2, 0.7, Math.sin(t * 0.37 + p.sem * 2.3))
            : 0.5 * suave(0.8, 0.97, Math.sin(t * 0.21 + p.sem * 3.1));
      p.sonr = (p.sonr || 0) + (s_ - (p.sonr || 0)) * Math.min(1, dt * 3);
    }
    datos[(p.fila * ANCHO + PROP + 5) * 4 + 3] = cl(q.cab, -0.2, 0.2) * 0.004;
    if (Y > 0.001) {
      // para acostarse se inclina todo el cuerpo hacia atrás, girando sobre la cadera
      const f = (Y * PI) / 2,
        co = Math.cos(f),
        si = Math.sin(f),
        hy2 = a.hy,
        L = C.alto - (C.pierna + 0.02) - 0.16 * C.r,
        tx = mix(p.x, p.x + sa * L, Y),
        tz = mix(p.z, p.z + ca * L, Y),
        ty = mix(p.y + hy2, p.y + (p.lecho || 0.43) + 0.105 * C.S[0][2] * Math.min(1, C.r + 0.1), Y),
        u = [-si * sa, co, -si * ca];
      M4.set([ca, 0, -sa, 0, u[0], u[1], u[2], 0, co * sa, si, co * ca, 0, tx - u[0] * hy2, ty - u[1] * hy2, tz - u[2] * hy2, 1]);
    } else M4.set([ca, 0, -sa, 0, 0, 1, 0, 0, sa, 0, ca, 0, p.x, p.y, p.z, 1]);
    p.manos = mano;
  }
  const fr = new T.Frustum(),
    mv = new T.Matrix4(),
    es = new T.Sphere(),
    cuenta = { cerca: 0, medio: 0, lejos: 0 };
  let cuadros = 0;
  function cuadro(dt, cam) {
    dt = Math.min(dt, 0.1);
    reloj += dt;
    cuadros++;
    RO.turno();
    if (!piezas) return;
    for (const n in piezas) {
      piezas[n].n = piezas[n].ns = 0;
    }
    let k = 1e9;
    if (cam) {
      cam.updateMatrixWorld();
      fr.setFromProjectionMatrix(mv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      k = 1 / Math.tan(((cam.fov || 45) * PI) / 360) / (cam.zoom ? 1 / cam.zoom : 1);
    }
    const cp = cam ? cam.matrixWorld.elements : null,
      L = [[], [], []],
      so = [];
    cuenta.cerca = cuenta.medio = cuenta.lejos = 0;
    for (const p of G.values()) {
      const d = cp ? Math.hypot(p.x - cp[12], p.y + 1 - cp[13], p.z - cp[14]) : 5,
        g = k / Math.max(0.3, d);
      p.g = g;
      es.center.set(p.x, p.y + 0.9, p.z);
      es.radius = 1.3;
      const v = !cam || fr.intersectsSphere(es);
      p.ve = v;
      if (!v) {
        es.radius = 9;
        if (d > sombra * 1.6 || !fr.intersectsSphere(es)) {
          p.ux = p.x;
          p.uz = p.z;
          if (p.rq !== undefined) p.rum = p.rq;
          p.pies = null;
          p.vA = 0;
          continue;
        }
      }
      p.dtA = (p.dtA || 0) + dt;
      if (p.M && p.vA && !p.lecho && g < 0.08 && (cuadros + p.fila) % (g < 0.04 ? 3 : 2)) {
        p.M[12] = p.x;
        p.M[13] = p.y;
        p.M[14] = p.z;
      } else {
        mueve(p, Math.min(p.dtA, 0.1));
        p.dtA = 0;
        p.M = p.M || new Float32Array(16);
        p.M.set(M4);
      }
      p.vA = 1; // de lejos la pose se rehace cuadro por medio
      if (!v) so.push(p);
      else L[g > 0.125 ? 0 : g > 0.052 ? 1 : 2].push(p);
    }
    if (L[0].length > 45) {
      L[0].sort((a, b) => b.g - a.g);
      L[1].push(...L[0].splice(45));
    }
    const nom = (p, i) => (p.herr ? piezas[p.herr + '_' + i] : null);
    L[0].sort((a, b) => b.g - a.g);
    let pr_ = 0;
    const capa = p => {
      datos[(p.fila * ANCHO + PROP + 9) * 4] = RO.pide(p, p.g > 0.3) + (p.sonr || 0) * 0.4;
    };
    for (const p of L[0]) capa(p);
    for (const p of L[1]) capa(p);
    for (const p of L[1]) {
      for (const m of p.p1) m.suma(p.M, p.fila);
      const h = nom(p, 1);
      if (h) h.suma(p.M, p.fila);
    }
    for (const p of L[0]) {
      for (const m of p.g > 0.42 && pr_++ < 16 ? p.p3 : p.p0) m.suma(p.M, p.fila);
      const h = nom(p, 0);
      if (h) h.suma(p.M, p.fila);
    }
    for (const p of L[2]) p.p2.suma(p.M, p.fila);
    for (const n in piezas) piezas[n].n = piezas[n].ns;
    for (const l of [L[0], so])
      for (const p of l) {
        for (const m of p.p1) m.suma(p.M, p.fila);
        const h = nom(p, 1);
        if (h) h.suma(p.M, p.fila);
      }
    for (const n in piezas) piezas[n].cierra();
    cuenta.cerca = L[0].length;
    cuenta.medio = L[1].length;
    cuenta.lejos = L[2].length;
    tH.needsUpdate = true;
  }

  // ───── tocar a alguien: una cápsula por persona ─────
  const toca = new T.Object3D();
  toca.name = 'tocar gente';
  grupo.add(toca);
  const pa = new T.Vector3(),
    pb = new T.Vector3(),
    pr = new T.Vector3(),
    ps = new T.Vector3();
  toca.raycast = (rc, l) => {
    for (const p of G.values()) {
      const h = p.C ? p.C.alto : 1.7;
      pa.set(p.x, p.y + 0.1, p.z);
      pb.set(p.x, p.y + h, p.z);
      if (rc.ray.distanceSqToSegment(pa, pb, pr, ps) < 0.34 * 0.34) {
        const d = rc.ray.origin.distanceTo(pr);
        if (d >= rc.near && d <= rc.far) l.push({ distance: d, point: pr.clone(), object: toca, persona: p.id });
      }
    }
  };
  const de = h => {
    if (Array.isArray(h)) h = h.find(x => x.persona !== undefined);
    return h && h.persona !== undefined ? h.persona : null;
  };
  const enMundo = (p, v) => {
    const m = p.M || M4;
    return [
      m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12],
      m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13],
      m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]
    ];
  };
  const api = {
    grupo,
    pon,
    cuadro,
    de,
    listo,
    cuenta,
    manos: id => {
      const p = G.get(id);
      return p && p.manos && p.M && p.vA ? { d: enMundo(p, p.manos[0]), i: enMundo(p, p.manos[1]), rumbo: p.rum } : null;
    },
    materiales: () => (piezas ? [...new Set(Object.values(piezas).map(m => m.material))] : []),
    alto: id => {
      const p = G.get(id);
      return p && p.C ? p.C.alto : null;
    },
    _pies: id => {
      const p = G.get(id);
      return p && p.pies ? p.pies.map(f => ({ x: f.x, z: f.z, apoya: f.u < 0 })) : null;
    }
  };
  return api;
}
