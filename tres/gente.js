/* Economía Espejo · la gente en 3D.
   const g = gente(T, { max: 400 }); escena.add(g.grupo);
   g.pon(lista)        cada cuadro: [{ id, x, y, z, rumbo, v, pose, asp, oficio, bolsa, valija, mochila, casa }]. Metros; rumbo = atan2(dz, dx): 0 mira al este, π/2 al sur.
                       Adentro de una casa además: asiento (alto), mira ([x, z] adónde mira), lecho (alto del colchón) y duerme. x, z es entonces donde apoya la cabeza.
                       Poses: parado, camina, charla, sentado, reza, trabaja, come, mate, lee, teclea, cocina, barre, dientes, piso, acuesta.
   g.cuadro(dt, cam)   después de pon: mueve los cuerpos y elige cuánto detalle lleva cada uno según la cámara.
   g.de(choque)        lo que devuelve un Raycaster sobre g.grupo → el id de la persona, o null.
   g.listo             promesa: se cumple cuando cargó modelos/gente.glb. Hasta entonces no se ve a nadie, pero todo se puede llamar.
   La distancia que recorre cada uno es la que mueve sus piernas: el pie que apoya queda clavado en el piso hasta que despega.
   Los modelos se rehacen con modelos/hacer_gente.py. */
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const cl = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, suave = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, PI = Math.PI;
export const azar = n => { n = Math.imul((n ^ 0x9e3779b9) >>> 0, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }; // un número fijo para cada semilla
const SENT = new Set(['sentado', 'sienta', 'come', 'mate', 'lee', 'teclea', 'piso']); // poses en las que está sentado
const talla = a => a >= 17 ? 1 : a < 1 ? .4 : .47 + a * .0312;

// ───── matrices de 3 × 3, por filas ─────
const giro = (y, x, z = 0) => { const a = Math.cos(y), b = Math.sin(y), c = Math.cos(x), d = Math.sin(x), e = Math.cos(z), f = Math.sin(z); return [a * e + b * d * f, -a * f + b * d * e, b * c, c * f, c * e, -d, -b * e + a * d * f, b * f + a * d * e, a * c]; }; // Y · X · Z
const por = (A, B) => { const o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]; return o; };
const ap = (A, v) => [A[0] * v[0] + A[1] * v[1] + A[2] * v[2], A[3] * v[0] + A[4] * v[1] + A[5] * v[2], A[6] * v[0] + A[7] * v[1] + A[8] * v[2]];
const mas = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], men = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], esc = (a, k) => [a[0] * k, a[1] * k, a[2] * k], pun = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], lar = a => Math.hypot(a[0], a[1], a[2]), uni = a => { const l = lar(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const base = (u, f) => { f = uni(men(f, esc(u, pun(f, u)))); const o = cruz(u, f); return [o[0], u[0], f[0], o[1], u[1], f[1], o[2], u[2], f[2]]; }; // columnas: costado, a lo largo, adelante
const porT = (A, B) => { const o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = A[i * 3] * B[j * 3] + A[i * 3 + 1] * B[j * 3 + 1] + A[i * 3 + 2] * B[j * 3 + 2]; return o; };

// ───── qué se pone cada uno ─────
const OFICIO = [['cura', /p[áa]rroco|sacerdot|cura\b/i], ['policia', /polic|agente de seg|sereno|seguridad/i], ['salud', /m[ée]dic[oa]\b|enferm|farmac|veterin|odont|bioqu|laborat|cirug|pediatr|cl[íi]nic/i], ['docente', /maestr|docent|profesor|director[a]? de escuela|preceptor/i], ['obra', /alba[ñn]il|obra|constru|cantera|ladrill|electricist|estibador|operari|petr[óo]le|perfor|soldador|planta|gru[íi]st|arquitect|ingenier|redes/i], ['taller', /mec[áa]nic|chapist|torner|herrer|metal/i], ['limpieza', /barrend|limpieza|recolector|reciclad/i], ['campo', /pe[óo]n|rural|campo|agric|granj|tambero|tractor|hacienda|estancier|horticult|quint/i], ['cocina', /coc?iner|mozo|moza|panader|bar\b|pizzer|carnicer|verduler|almacen|feriant/i], ['tienda', /repositor|cajer|vendedor|s[úu]per|corral[óo]n|mostrador/i], ['chofer', /chofer|flet|colectiv|camioner|repartid|remis|taxi/i], ['oficina', /econom|contab|contador|administrat|abogad|gerent|banc|cuentas|juez|diputad|senador|president|ministr|secretari|due[ñn]|empresar|inmobil|corredor|seguros|director|notari|escriban/i]];
const rubro = t => { if (t) for (const [k, r] of OFICIO) if (r.test(t)) return k; return ''; };
const TELAS = ['#8a3b34', '#33566e', '#b08a4a', '#4d6449', '#5d4f6b', '#c9c4b8', '#2c3c55', '#8b4a5d', '#3f6663', '#a86a4c', '#7d8790', '#ded9cf', '#3a3d42', '#6b5a48'];
const VESTIR = { azul: '#2f4258', gris: '#5c6266', caqui: '#8b7c5e', blanco: '#e6e6e1', negro: '#1d1e21', marino: '#20293a', celeste: '#a9bccc', jean: '#3a4a60', verde: '#4a5a44' };
export function vestir(p) { // qué piezas lleva y de qué color. p: { id, asp, oficio, mochila, casa }
  const A = p.asp || {}, a = A.edad === undefined ? 30 : A.edad, mujer = p.mujer !== undefined ? p.mujer : A.falda || ['largo', 'cola', 'rodete', 'melena'].includes(A.corte), id = typeof p.id === 'number' ? p.id : [...String(p.id)].reduce((s, c) => s * 31 + c.charCodeAt(0) | 0, 7), h = k => azar(id * 131 + k), uno = (l, k) => l[Math.floor(h(k) * l.length)], r = a < 16 ? '' : rubro(p.oficio), nino = a < 13, S = mujer && !nino ? 'F' : 'M', V = VESTIR;
  const o = { S, mujer, nino, a, piezas: [], tono: A.piel || '#e2b088', pelo: A.pelo || '#4a2f1c', c1: A.arriba || uno(TELAS, 1), c2: A.abajo || '#2c3e5a', c3: '#c9c4b8', zap: A.zap || '#2b2b2e', dibujo: 0, denim: 0, barba: A.barba && !mujer ? 1 : !mujer && a > 17 && h(2) < .35 ? .45 : 0, r, apaga: 1 }, P = o.piezas;
  P.push(nino ? 'cabN' : mujer ? 'cabF' : 'cabM'); const corte = A.corte || 'corto', som = r === 'obra' ? h(3) < .7 && 'casco' : r === 'policia' ? 'gorra' : r === 'campo' ? h(3) < .6 && 'sombrero' : r === 'limpieza' || r === 'chofer' ? h(3) < .4 && 'gorra' : ''; if (som) P.push(som);
  if (a >= 1 || h(4) < .3) { const c = { largo: 'largo', melena: 'melena', cola: 'cola', rodete: 'rodete', raya: 'raya', rulos: 'rulos', pelado: 'pelado', corto: 'corto' }[corte] || 'corto'; P.push('pelo_' + (som && (c === 'rulos' || c === 'raya') ? 'corto' : som && c === 'rodete' ? 'cola' : c)); } if (A.barba && !mujer && a > 17) P.push('barba');
  let arriba = A.larga ? (h(5) < .55 && a > 4 ? 'campera' : 'camisa') : a > 20 && h(5) < .3 ? 'camisa' : 'remera', abajo = A.falda && mujer && !nino ? 'pollera' : !A.larga && nino && h(6) < .6 ? 'bermuda' : 'pantalon', pie = 'zapato'; o.denim = h(7) < .55 ? 1 : 0; o.dibujo = arriba === 'remera' ? (h(8) < .22 ? 1 : h(8) < .4 ? 3 : 0) : arriba === 'camisa' ? (h(8) < .3 ? 2 : h(8) < .45 ? 1 : 0) : 0;
  const lisa = () => { o.dibujo = 0; o.apaga = 0; };
  if (r === 'cura') { P.push('sotanaM'); o.c1 = V.negro; o.S = 'M'; lisa(); arriba = abajo = ''; o.zap = '#17171a'; }
  else if (r === 'policia') { arriba = A.larga ? 'camisa' : 'remera'; abajo = 'pantalon'; o.c1 = '#33435c'; o.c2 = V.marino; o.c3 = V.marino; o.zap = '#141518'; pie = 'bota'; P.push('cinto' + S); lisa(); o.denim = 0; }
  else if (r === 'salud') { arriba = 'guardapolvo'; abajo = 'pantalon'; o.c1 = V.blanco; o.c2 = h(9) < .5 ? '#5d7f8c' : '#d5d9d8'; o.zap = '#dcdcd6'; lisa(); o.denim = 0; }
  else if (r === 'docente') { arriba = h(9) < .55 ? 'guardapolvo' : arriba; if (arriba === 'guardapolvo') { o.c1 = V.blanco; lisa(); } }
  else if (r === 'obra' || r === 'taller') { arriba = 'camisa'; abajo = 'pantalon'; pie = 'bota'; o.c1 = uno([V.azul, V.gris, '#7c7f78', '#41576b'], 9); o.c2 = r === 'taller' ? o.c1 : uno([V.azul, V.caqui, V.jean], 10); o.c3 = som === 'casco' ? uno(['#d9b23a', '#dfe0dc', '#d9b23a', '#b9502f'], 11) : '#c96a2b'; o.zap = '#4a3728'; if (r === 'obra' && h(12) < .65) P.push('chaleco' + S); lisa(); }
  else if (r === 'limpieza') { arriba = 'camisa'; abajo = 'pantalon'; pie = 'bota'; o.c1 = '#4b6350'; o.c2 = '#3c4d42'; o.c3 = '#c96a2b'; P.push('chaleco' + S); o.zap = '#26272a'; lisa(); o.denim = 0; }
  else if (r === 'campo') { arriba = 'camisa'; abajo = 'pantalon'; pie = 'bota'; o.dibujo = h(8) < .5 ? 2 : 0; o.c1 = uno(['#8c9aa3', '#a79a80', '#7b4b42', '#5f6f5a', '#d6d0c2'], 9); o.c2 = uno([V.jean, V.caqui, '#54483a'], 10); o.c3 = '#c2a878'; o.zap = '#3d2c20'; }
  else if (r === 'cocina' || r === 'tienda') { arriba = A.larga || r === 'cocina' ? 'camisa' : 'remera'; o.c1 = r === 'cocina' ? V.blanco : uno(['#52705e', '#6d3f3b', '#3c5268'], 9); abajo = 'pantalon'; o.c2 = r === 'cocina' ? '#2a2b2f' : o.c2; o.c3 = r === 'cocina' ? uno(['#26282c', '#6b2f2c', '#e2dfd6'], 9) : '#2f3a36'; P.push('delantal' + S); lisa(); }
  else if (r === 'chofer') { arriba = 'camisa'; abajo = 'pantalon'; o.c1 = V.celeste; o.c2 = V.marino; o.c3 = V.marino; o.zap = '#1c1c20'; lisa(); o.denim = 0; }
  else if (r === 'oficina') { if (h(9) < .7) { arriba = 'saco'; o.c1 = uno(['#262b36', '#3a3b3f', '#4a4237', '#2c3442'], 10); o.c2 = abajo === 'pollera' ? o.c1 : h(11) < .6 ? o.c1 : '#34363b'; o.c3 = uno(['#6b2b2f', '#2b3f5e', '#3f5648', '#4b4453'], 12); lisa(); o.denim = 0; } else arriba = 'camisa'; if (abajo === 'bermuda') abajo = 'pantalon'; o.zap = '#1e1a18'; }
  if (nino && p.mochila) { arriba = 'guardapolvo'; o.c1 = V.blanco; lisa(); } if (p.mochila) P.push('mochila');
  if (p.oficio === 'pijama') { arriba = h(9) < .5 ? 'camisa' : 'remera'; abajo = 'pantalon'; pie = 'zapato'; lisa(); o.denim = 0; o.c1 = uno(['#8fa6b5', '#c3a9a4', '#a9b39a', '#d8d2c2', '#7f8ba3', '#b9a3b8'], 9); o.c2 = h(10) < .6 ? o.c1 : '#8c8f98'; o.dibujo = h(11) < .5 ? 1 : 0; o.zap = '#8a7468'; o.apaga = 1; }
  if (arriba === 'guardapolvo' && /pollera|bermuda/.test(abajo)) { abajo = null; P.push('piernas' + S); } // el guardapolvo la tapa entera
  o.larga = !/remera/.test(arriba) || r === 'cura'; if (arriba) P.push(arriba + S); if (abajo) P.push(abajo + S); if (abajo === 'pollera' || abajo === 'bermuda') P.push('piernas' + S); if (r !== 'cura' && pie === 'bota' && abajo !== 'pantalon') pie = 'zapato'; P.push('brazos' + o.S, pie + o.S);
  if (p.valija) P.push('valija'); else if (p.bolsa) P.push('bolsa'); else if (a > 74 && h(13) < .55) P.push(o.cosa = 'baston'); if (p.valija) o.cosa = 'valija'; else if (p.bolsa) o.cosa = 'bolsa'; o.lejos = abajo === 'pollera' ? 'lejosP' : S === 'F' ? 'lejosF' : 'lejosM'; return o;
}

// ───── texturas propias: la cara, el tejido ─────
const lienzo = (T, w, h, f, color) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d', { willReadFrequently: true }), w, h); const t = new T.CanvasTexture(c); if (color) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
/* Tres caras (hombre, mujer, niño) en tres renglones. A la izquierda: rojo, labios; verde, cejas; azul, pestañas y contorno del ojo. A la derecha: rojo, rubor; verde, sombra de barba; azul, arrugas. */
const ROSTRO = [{ ox: .0315, oy: .008, b: -.0555, w: .0265, ce: .0315, cw: 2.6 }, { ox: .0312, oy: .006, b: -.0535, w: .0258, ce: .031, cw: 1.7 }, { ox: .0315, oy: -.002, b: -.0525, w: .022, ce: .026, cw: 1.7 }];
function caras(T) {
  const N = 512; return lienzo(T, N * 2, N * 3, (g, W, H) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter'; let s = 5; const R = () => azar(s++);
    ROSTRO.forEach((c, k) => {
      const X = x => (x / .2 + .5) * N, Y = y => k * N + (.5 - (y + .01) / .22) * N, e = N / .2; const cu = l => { g.beginPath(); l.forEach((p, i) => i === 0 ? g.moveTo(X(p[0]), Y(p[1])) : g.quadraticCurveTo(X(p[0]), Y(p[1]), X(p[2]), Y(p[3]))); };
      g.save(); g.beginPath(); g.rect(0, k * N, W, N); g.clip(); g.filter = 'blur(2px)'; const b = c.b, w = c.w; // labios
      g.fillStyle = 'rgb(210,0,0)'; g.beginPath(); g.moveTo(X(-w), Y(b)); g.bezierCurveTo(X(-w * .5), Y(b + .0065), X(-w * .28), Y(b + .0088), X(0), Y(b + .0064)); g.bezierCurveTo(X(w * .28), Y(b + .0088), X(w * .5), Y(b + .0065), X(w), Y(b)); g.bezierCurveTo(X(w * .55), Y(b - .0125), X(-w * .55), Y(b - .0125), X(-w), Y(b)); g.fill();
      g.filter = 'blur(1.2px)'; g.strokeStyle = 'rgb(0,0,190)'; g.lineWidth = .0016 * e; g.beginPath(); g.moveTo(X(-w * .96), Y(b)); g.quadraticCurveTo(X(0), Y(b - .0008), X(w * .96), Y(b)); g.stroke();
      for (const d of [-1, 1]) { g.filter = 'blur(1px)'; // cejas pelo por pelo, pestañas y contorno
        for (let i = 0; i < 90; i++) { const t = R(), x0 = mix(.0135, .0475, t), y0 = c.oy + c.ce * .62 + Math.sin(t * 2.5) * .0042 - .0010, an = (1 - Math.abs(t - .3)) * .0018 * c.cw / 2; g.strokeStyle = `rgba(0,${Math.round(150 + R() * 80)},0,.6)`; g.lineWidth = .0008 * e; g.beginPath(); const yy = y0 + (R() - .5) * an * 2; g.moveTo(X(d * x0), Y(yy - .0008)); g.lineTo(X(d * (x0 + .0052)), Y(yy + mix(.0022, -.0006, t))); g.stroke(); }
        const ex = c.ox, r = .0136; g.strokeStyle = `rgb(0,0,${k === 1 ? 255 : 185})`; g.lineWidth = (k === 1 ? .0021 : .0014) * e; g.beginPath(); g.moveTo(X(d * (ex - r)), Y(c.oy - .0006)); g.quadraticCurveTo(X(d * ex), Y(c.oy + .0148), X(d * (ex + r + .0012)), Y(c.oy + .0012)); g.stroke(); g.strokeStyle = 'rgba(0,0,120,1)'; g.lineWidth = .0010 * e; g.beginPath(); g.moveTo(X(d * (ex - r)), Y(c.oy - .0006)); g.quadraticCurveTo(X(d * ex), Y(c.oy - .0105), X(d * (ex + r)), Y(c.oy + .0008)); g.stroke(); }
      // derecha
      const Z = x => X(x) + N, man = (x, y, r, col) => { const q = g.createRadialGradient(Z(x), Y(y), 0, Z(x), Y(y), r * e); q.addColorStop(0, col); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(N, k * N, N, N); }; g.filter = 'none';
      for (const d of [-1, 1]) man(d * .042, -.020, .026, 'rgba(190,0,0,1)'); man(0, -.024, .015, 'rgba(170,0,0,1)'); for (const d of [-1, 1]) man(d * .074, 0, .03, 'rgba(120,0,0,1)');
      g.filter = 'blur(9px)'; g.fillStyle = 'rgb(0,200,0)'; g.beginPath(); g.moveTo(Z(-.078), Y(.01)); g.quadraticCurveTo(Z(-.05), Y(-.045), Z(-.024), Y(-.038)); g.lineTo(Z(.024), Y(-.038)); g.quadraticCurveTo(Z(.05), Y(-.045), Z(.078), Y(.01)); g.lineTo(Z(.085), Y(-.115)); g.lineTo(Z(-.085), Y(-.115)); g.fill(); g.filter = 'none';
      g.strokeStyle = 'rgba(0,0,150,.75)'; g.filter = 'blur(2px)'; g.lineWidth = .0014 * e; const ar = (x0, y0, xm, ym, x1, y1) => { g.beginPath(); g.moveTo(Z(x0), Y(y0)); g.quadraticCurveTo(Z(xm), Y(ym), Z(x1), Y(y1)); g.stroke(); };
      for (const d of [-1, 1]) { ar(d * .017, -.026, d * .031, -.036, d * .033, -.060); ar(d * .022, c.oy - .015, d * .032, c.oy - .021, d * .043, c.oy - .012); for (const q of [-.35, 0, .35]) ar(d * .049, c.oy + q * .006, d * .054, c.oy + q * .014, d * .060, c.oy + q * .024 + .001); ar(d * .006, c.oy + .012, d * .0055, c.oy + .020, d * .008, c.oy + .027); ar(d * .030, -.066, d * .031, -.076, d * .026, -.084); } for (const y of [.048, .057, .066]) ar(-.035, y - .001, 0, y + .004, .035, y - .001); g.restore();
    });
  });
}
function tejido(T) { // alturas repetibles: rojo, trama; verde, arrugas grandes; azul, ruido
  const N = 256, t = lienzo(T, N, N, (g) => { const d = g.createImageData(N, N), on = Array.from({ length: 26 }, (_, i) => [Math.round(azar(i) * 6 - 3), Math.round(azar(i + 50) * 7 - 3.5), azar(i + 90) * 6.28]), hi = Array.from({ length: 40 }, (_, i) => [Math.round(azar(i + 200) * 50 - 25), Math.round(azar(i + 250) * 50 - 25), azar(i + 290) * 6.28]); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let a = 0, b = 0; for (const q of on) a += 1 - Math.abs(Math.sin((x * q[0] + y * q[1]) / N * PI + q[2])) * 1.6; for (const q of hi) b += Math.sin((x * q[0] + y * q[1]) / N * 2 * PI + q[2]); const i = (y * N + x) * 4, tr = (x + y) % 8 < 4 ? 1 : 0; d.data[i] = 90 + 110 * tr * (.6 + .4 * Math.sin(x * PI / 2)) + b * 3; d.data[i + 1] = 128 + a * 9; d.data[i + 2] = 128 + b * 9; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}

// ───── sombreado: mueve los huesos en la placa y pinta cada tela ─────
const NH = 23, ANCHO = 80; // huesos y columnas del renglón de cada persona
const VERT = `
attribute vec4 _hueso; attribute vec4 _peso; attribute vec4 _dato; attribute float fila; uniform sampler2D tH;
mat4 hueso_(float i) { int c = int(i + .5) * 3, r = int(fila + .5); vec4 a = texelFetch(tH, ivec2(c, r), 0), b = texelFetch(tH, ivec2(c + 1, r), 0), d = texelFetch(tH, ivec2(c + 2, r), 0); return mat4(a.x, b.x, d.x, 0., a.y, b.y, d.y, 0., a.z, b.z, d.z, 0., a.w, b.w, d.w, 1.); }
mat4 cuerpo_() { mat4 m = hueso_(_hueso.x) * _peso.x; if (_peso.y > .003) m += hueso_(_hueso.y) * _peso.y; if (_peso.z > .003) m += hueso_(_hueso.z) * _peso.z; if (_peso.w > .003) m += hueso_(_hueso.w) * _peso.w; return m; }
vec3 panza_(vec3 p, vec3 n) { float ti = _dato.w * 255.; if (abs(_dato.x * 255. - 3.) < .1 && p.y > 1.64 && mod(texelFetch(tH, ivec2(${NH * 3 + 7}, int(fila + .5)), 0).w, 2.) > .5) { vec3 c = vec3(0., 1.655, -.004), q = p - c; p = c + q * mix(1., .86, smoothstep(0., .03, q.y)); } if (abs(ti - 2.) < .1) { float w = texelFetch(tH, ivec2(${NH * 3 + 7}, int(fila + .5)), 0).w, F = texelFetch(tH, ivec2(${NH * 3 + 7}, int(fila + .5)), 0).z > 1.03 ? .932 : 1.; return p - n * .014 * (w > 1.5 ? smoothstep(.90, .915, p.y / F) : smoothstep(1.195, 1.215, p.y / F)); } if (ti < 2.5 || ti > 12.5) return p; float k = texelFetch(tH, ivec2(${NH * 3 + 7}, int(fila + .5)), 0).x, y = p.y - 1.06; p.z += k * exp(-y * y * 42.) * smoothstep(-.02, .1, p.z); return p; }`;
const PROP = NH * 3;
const FRAG = `
varying vec3 vRe; varying vec3 vNr; flat varying float vFi; varying vec4 vDa; uniform sampler2D tH, tCara, tTela;
vec4 pr(int i) { return texelFetch(tH, ivec2(${PROP} + i, int(vFi + .5)), 0); }
float hh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float linea(float x, float a) { float w = fwidth(x); return 1. - smoothstep(a, a + max(w, a * .6), abs(x)); }`;
// _dato: x material, y luz que le llega, w tipo de pieza. Devuelve color, aspereza y relieve
const PINTA = `
  float za = vDa.x * 255., luzp = vDa.y, ti = floor(vDa.w * 255. + .5), asp_ = .85, met_ = 0., alt_ = 0., brillo_ = 0.; int zi = int(za + .5); vec3 co; vec3 R = vRe; bool atras = !gl_FrontFacing;
  vec2 ut = abs(vNr.x) > abs(vNr.z) ? R.zy : R.xy; vec4 te = vec4(.5);
  #ifdef CERCA
  te = texture2D(tTela, ut * 26.); vec4 te2 = texture2D(tTela, ut * 2.3 + .37);
  #endif
  if (zi <= 1) { vec4 q = pr(0); co = q.rgb; asp_ = .52;
    if (zi == 1) { vec4 p2 = pr(1), p6 = pr(6), p7 = pr(7); vec2 u = vec2(R.x / .2 + .5, .5 + (R.y - 1.617) / .22); float fr = smoothstep(.0, .035, R.z - .012) * step(0., u.y) * step(u.y, 1.); int k = int(p7.y + .5);
      vec2 g1 = dFdx(u) * vec2(.5, .3333), g2 = dFdy(u) * vec2(.5, .3333), b = vec2(u.x * .5, 1. - (float(k) + 1. - u.y) / 3.); vec3 m1 = textureGrad(tCara, b, g1, g2).rgb * fr, m2 = textureGrad(tCara, b + vec2(.5, 0.), g1, g2).rgb * smoothstep(-.05, .01, R.z);
      co *= mix(vec3(1.), vec3(1.10, .80, .76), m2.r * .75); vec3 lab = mix(co * vec3(.80, .52, .50), p6.rgb, p6.w); co = mix(co, lab, m1.r * .95); asp_ = mix(asp_, .36, m1.r);
      co = mix(co, mix(co * .55, p2.rgb, .55), clamp(m2.g * p2.w * .75, 0., .8)); co *= 1. - m2.b * q.w * .55; vec3 ce = p2.rgb * .75; if (q.w > .3) ce = mix(ce, vec3(.5), .3); co = mix(co, ce, m1.g * .88); co = mix(co, vec3(.035, .022, .018), m1.b * .85); float ps = smoothstep(.045, .10, R.y - 1.627 - max(0., R.z - .03) * .0); if (p7.z > .5) co = mix(co, p2.rgb, ps * .0);
      #ifdef CERCA
      alt_ = te.b * .10 - m2.b * q.w * .8;
      #endif
    } else { co *= mix(vec3(1.), vec3(1.07, .86, .82), smoothstep(.80, .70, R.y) * .5); }
    luzp = mix(luzp, sqrt(luzp), .8); }
  else if (zi == 2) { vec4 e = pr(5), p4 = pr(4); int k = int(pr(7).y + .5); vec2 c = k == 0 ? vec2(.0315, 1.635) : k == 1 ? vec2(.0312, 1.633) : vec2(.0315, 1.625); vec2 d = vec2(abs(R.x) - c.x, R.y - c.y); d.x += .0008 * sign(R.x) - e.w * sign(R.x); float r = length(d), w = fwidth(r) + .0003; co = mix(vec3(.80, .77, .74), vec3(.62, .40, .36), smoothstep(.007, .0135, abs(d.x)) * .6); vec3 iris = e.rgb * (.55 + .8 * smoothstep(.0015, .0056, r)) ; co = mix(iris, co, smoothstep(.0064 - w, .0064 + w, r)); co = mix(vec3(.008), co, smoothstep(.0025 - w, .0025 + w, r)); co *= .42 + .58 * smoothstep(.0075, .0005, d.y); asp_ = .08; luzp = max(luzp, .8); if (p4.w > .5) { co = pr(0).rgb * (d.y < -.003 ? .55 : .85); asp_ = .5; } }
  else if (zi == 3) { co = pr(1).rgb; vec3 q = R - vec3(0., 1.627, 0.); float an = atan(q.x, q.z + .012); float me = 0.;
    #ifdef CERCA
    me = texture2D(tTela, vec2(an * 3.2 + q.y * 1.2, q.y * 1.1 + length(q.xz))).b; me += texture2D(tTela, vec2(an * 9.1, q.y * 2.3)).b - 1.; alt_ = me * .9;
    #endif
    co *= .78 + me * .9; asp_ = .52; }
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
export function armaMaterial(T, tH, extra, cerca) { // material con esqueleto en textura; lo usan también los animales
  const U = { tH: { value: tH }, ...extra.uniforms }, m = new T.MeshStandardMaterial({ roughness: .85, metalness: 0, side: extra.dos === false ? T.FrontSide : T.DoubleSide, shadowSide: T.FrontSide });
  if (cerca) m.defines = { ...m.defines, CERCA: 1 };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + (extra.vert || VERT) + '\nvarying vec3 vRe; varying vec3 vNr; flat varying float vFi; varying vec4 vDa;').replace('#include <beginnormal_vertex>', 'mat4 mH_ = cuerpo_(); vec3 objectNormal = normalize(mat3(mH_) * normal); vRe = position; vNr = normal; vFi = fila; vDa = _dato;').replace('#include <begin_vertex>', 'vec3 transformed = (mH_ * vec4(panza_(position, normal), 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + (extra.frag || FRAG)).replace('#include <color_fragment>', extra.pinta || PINTA).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = asp_;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = met_;')
      .replace('#include <normal_fragment_maps>', cerca ? 'if (alt_ != 0.) { vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float de = dot(sx, r1); vec2 dh = vec2(dFdx(alt_), dFdy(alt_)) * .0011 * smoothstep(9., 2., length(vViewPosition)); vec3 gr = sign(de) * (dh.x * r1 + dh.y * r2); normal = normalize(abs(de) * normal + gr); }' : '')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= luzp; reflectedLight.indirectSpecular *= luzp * luzp;'); };
  m.customProgramCacheKey = () => (extra.clave || 'gente') + (cerca ? 1 : 0); return m;
}
export function armaSombra(T, tH, extra) { const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); m.onBeforeCompile = s => { s.uniforms.tH = { value: tH }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + (extra.vert || VERT)).replace('#include <begin_vertex>', 'mat4 mH_ = cuerpo_(); vec3 transformed = (mH_ * vec4(panza_(position, normal) - normal * .004, 1.)).xyz;'); }; m.customProgramCacheKey = () => (extra.clave || 'gente') + 's'; return m; }
/* Una pieza repetida muchas veces. Lo que se ve y lo que da sombra no son los mismos: `n` se dibujan y `ns` dan sombra. */
export function pieza(T, geo, mat, som, max) {
  const fila = new T.InstancedBufferAttribute(new Float32Array(max), 1); fila.setUsage(T.DynamicDrawUsage); geo.setAttribute('fila', fila); const m = new T.InstancedMesh(geo, mat, max); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.receiveShadow = true; m.castShadow = !!som; m.raycast = () => {}; m.count = 0; m.n = m.ns = 0; m.visible = false;
  if (som) { m.customDepthMaterial = som; m.onBeforeShadow = () => { m.count = m.ns; }; m.onAfterShadow = () => { m.count = m.n; }; }
  m.suma = (M, f) => { const k = m.ns++; m.instanceMatrix.array.set(M, k * 16); fila.array[k] = f; };
  m.cierra = () => { m.count = m.n; m.visible = m.ns > 0; if (m.ns) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, m.ns * 16); m.instanceMatrix.needsUpdate = true; fila.clearUpdateRanges(); fila.addUpdateRange(0, m.ns); fila.needsUpdate = true; } }; return m;
}
export const lineal = (T, c, f = 1) => { const k = new T.Color(c); return [k.r * f, k.g * f, k.b * f]; };
const apaga = (T, c, k = .3) => { const q = new T.Color(c), h = {}; q.getHSL(h); q.setHSL(h.h, h.s * (1 - k), h.l * .92); return [q.r, q.g, q.b]; }; // las telas de verdad son menos chillonas que un dibujo

export function gente(T, { max = 300, sombra = 45, ruta = new URL('./modelos/gente.glb', import.meta.url).href } = {}) {
  const grupo = new T.Group(); grupo.name = 'gente'; const datos = new Float32Array(ANCHO * max * 4), tH = new T.DataTexture(datos, ANCHO, max, T.RGBAFormat, T.FloatType); tH.needsUpdate = true;
  const G = new Map(), libres = Array.from({ length: max }, (_, i) => max - 1 - i); let piezas = null, H = null, vivos = [], reloj = 0;
  const extra = { uniforms: { tCara: { value: caras(T) }, tTela: { value: tejido(T) } } };
  const listo = new GLTFLoader().loadAsync(ruta).then(g => {
    const E = g.scene.userData.huesos ? g.scene.userData : g.parser.json.scenes[0].extras; H = { n: E.huesos, i: Object.fromEntries(E.huesos.map((h, i) => [h, i])), M: E.M, F: E.F }; const mc = armaMaterial(T, tH, extra, 1), ml = armaMaterial(T, tH, extra, 0), ms = armaSombra(T, tH, extra); piezas = {};
    g.scene.traverse(o => { if (!o.isMesh) return; const le = o.name.startsWith('lejos'), k = le ? 2 : +o.name.slice(-1); const m = pieza(T, o.geometry, k === 0 ? mc : ml, k ? ms : null, k === 0 ? Math.min(max, 60) : max); m.name = o.name; piezas[o.name] = m; grupo.add(m); });
    for (const p of G.values()) viste(p); return api;
  });

  // ───── proporciones: un chico no es un adulto achicado ─────
  function cuerpo(p) {
    const o = p.ropa, a = o.a, F = o.S === 'F', RE = H[o.S], j = suave(0, 1, cl((17 - a) / 15, 0, 1)) * .45 + cl((17 - a) / 15, 0, 1) * .55, W = p.asp && p.asp.ancho ? p.asp.ancho : 1, viejo = suave(62, 82, a), al = (o.mujer ? 1.62 : 1.74) * mix(1, .97, viejo) * (1 + (azar(p.sem + 9) - .5) * .075), alto = mix(al, 1.74, j) * (a < 1 ? .42 : talla(a)), hip = RE[0][1], cue = RE[3][1];
    const hs = (o.mujer ? mix(.955, 1, j) : 1) * (1 - .15 * j) * (a < 1 ? .86 : 1), cab = .295 * hs, pi = alto * (.532 - .095 * j), tor = alto - pi - cab, sy = pi / hip, ty = tor / (cue - hip), r = alto / (F ? 1.64 : 1.76), tx = mix(1, .58, j) * mix(1, W, .85), tz = mix(1, .66, j) * mix(1, W, .9), l = mix(1, .60, j) * mix(1, W, .7), br = r * mix(1, .95, j), S = H.n.map((h) => /cadera|columna|pecho/.test(h) ? [tx, ty, tz] : /cuello|cabeza|pelo/.test(h) ? [hs, hs, hs] : /brazo|ante/.test(h) ? [l, br, l] : /mano|dedos/.test(h) ? [br * mix(1, 1.08, j), br, br * mix(1, 1.08, j)] : /muslo|pierna/.test(h) ? [l, sy, l] : [r, r, r]);
    p.C = { S, RE, F, r, sy, hs, alto, viejo, j, W, pierna: RE[13][1] * sy, largo1: 0, largo2: 0, tob: RE[15][1] * r, pie: r, sep: (F ? .062 : .078) * mix(1, .75, j) * W, panza: (cl(W - 1, 0, .2) * .30 + (a > 40 && !F ? azar(p.sem + 4) * .035 : 0)) * (1 - j) };
    const v = (i, k) => { const s = S[i], R = RE; return [(R[k][0] - R[i][0]) * s[0], (R[k][1] - R[i][1]) * s[1], (R[k][2] - R[i][2]) * s[2]]; }, C = p.C; C.v = { cc: v(0, 1), cp: v(1, 2), pn: v(2, 3), nc: esc(men(H.M[4], H.M[3]), hs), pel: esc(men(H.M[21], H.M[4]), hs), bI: v(2, 5), aI: v(5, 6), mI: v(6, 7), dI: v(7, 8), mu: v(0, 13), pi: v(13, 14), ti: v(14, 15), pu: v(15, 16) };
    C.largo1 = lar(C.v.pi); C.largo2 = lar(C.v.ti); const f = [0, 0, 1]; C.B = [base(uni(C.v.aI), f), base(uni(C.v.mI), f), base(uni(C.v.pi), f), base(uni(C.v.ti), f)]; C.lb1 = lar(C.v.aI); C.lb2 = lar(C.v.mI);
  }
  function viste(p) {
    const o = p.ropa = vestir(p); if (!H) return; cuerpo(p); p.p0 = o.piezas.map(n => piezas[n + '_0']).filter(Boolean); p.p1 = o.piezas.map(n => piezas[n + '_1']).filter(Boolean); p.p2 = piezas[o.lejos];
    const d = datos, b = (p.fila * ANCHO + PROP) * 4, pone = (i, c, w) => { d[b + i * 4] = c[0]; d[b + i * 4 + 1] = c[1]; d[b + i * 4 + 2] = c[2]; d[b + i * 4 + 3] = w; }, ro = c => o.apaga ? apaga(T, c) : lineal(T, c), a = o.a;
    pone(0, apaga(T, o.tono, .12).map(v => v * .95), suave(38, 78, a)); pone(1, apaga(T, o.pelo, .28).map(v => v * .8), a < 17 || o.mujer ? 0 : o.barba); pone(2, ro(o.c1), o.dibujo); pone(3, lineal(T, o.c3), azar(p.sem + 3)); pone(4, lineal(T, o.zap), 0); pone(5, lineal(T, ['#3b2415', '#3b2415', '#5a3a1e', '#4c5a34', '#3f566b'][Math.floor(azar(p.sem + 5) * 5)]), 0); pone(6, lineal(T, ['#8a3b3a', '#a14f4a', '#7c2f38'][p.sem % 3]), o.mujer && a > 16 ? .15 + azar(p.sem + 6) * .5 : 0); pone(7, [p.C.panza, o.nino ? 2 : o.mujer ? 1 : 0, o.S === 'F' ? 1.073 : 1], o.piezas.some(n => /casco|gorra|sombrero/.test(n)) + 2 * o.larga); pone(8, o.denim ? lineal(T, ['#33435a', '#3d4f68', '#26303f', '#55677e'][Math.floor(azar(p.sem + 7) * 4)]) : ro(o.c2), 0); d[b + 3 * 4 + 3] = azar(p.sem + 3); // el jean va aparte
    d[b + 3 * 4 + 3] = o.denim && !o.lejosP ? 1 : 0;
  }

  // ───── lista del cuadro ─────
  const clave = r => `${r.oficio || ''}|${r.bolsa || r.pose === 'con bolsa' ? 1 : 0}|${r.valija ? 1 : 0}|${r.mochila ? 1 : 0}|${r.mujer}`;
  function pon(lista) {
    for (const p of G.values()) p.esta = false;
    for (const r of lista) {
      let p = G.get(r.id); if (!p) { if (!libres.length) continue; const sem = typeof r.id === 'number' ? r.id + 1 : [...String(r.id)].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7); p = { id: r.id, sem, fila: libres.pop(), x: r.x, y: r.y || 0, z: r.z, rum: r.rumbo || 0, ux: r.x, uz: r.z, fase: azar(sem) < .5 ? .12 : .62, vel: 0, anda: 0, A: null, pies: null, t0: azar(sem + 1) * 100, girov: 0 }; G.set(r.id, p); }
      p.esta = true; const k = clave(r); if (p.asp !== r.asp || p.k !== k) { p.asp = r.asp; p.k = k; p.oficio = r.oficio; p.bolsa = r.bolsa || r.pose === 'con bolsa'; p.valija = r.valija; p.mochila = r.mochila; p.mujer = r.mujer; viste(p); }
      p.x = r.x; p.y = r.y || 0; p.z = r.z; if (r.rumbo !== undefined) p.rq = r.rumbo; p.v = r.v || 0; p.pose = r.pose || 'parado'; p.asiento = r.asiento; p.mira = r.mira; p.lecho = r.lecho; p.duerme = r.duerme;
    }
    for (const [id, p] of G) if (!p.esta) { libres.push(p.fila); G.delete(id); }
  }

  // ───── el movimiento ─────
  const D = .62; // parte del paso en que cada pie está apoyado
  const zancada = p => { const k = Math.sqrt(p.C.pierna / .92), v = p.vel / k; return cl(.60 + .64 * v, .5, 1.9) * k * k * mix(1, .84, p.C.viejo); };
  const huella = (p, l, ad, an) => { const s = Math.sin(an), c = Math.cos(an), x = l * (p.C.sep + (p.anda < .5 ? .018 : 0)); return [p.x + s * ad + c * x, p.z + c * ad - s * x]; }; // en el piso, a `ad` metros adelante. an: giro sobre el eje vertical
  function pies(p, dt, an, dist) {
    const L = zancada(p), sn = SENT.has(p.pose), quiere = p.vel > .06 && !sn && p.pose !== 'acuesta' && p.ropa.a >= 1, sent = sn ? p.C.largo1 * (p.pose === 'piso' ? 1.3 : .92) : 0;
    if (!p.pies || p.salto) p.pies = [1, -1].map(l => { const h = huella(p, l, sent, an); return { l, x: h[0], z: h[1], an: an + l * .06, u: -1, dx: 0, dz: 0, cab: 0, alza: 0 }; });
    if (quiere && p.anda < .5) { p.anda = 1; const s = Math.sin(an), c = Math.cos(an), ad = p.pies.map(f => (f.x - p.x) * s + (f.z - p.z) * c); p.fase = ad[0] < ad[1] ? D : D + .5 - 1; } if (!quiere) p.anda = 0;
    if (p.anda) p.fase = (p.fase + dist / L + 1) % 1; p.L = L;
    p.pies.forEach((f, i) => {
      if (p.anda) {
        const u = (p.fase + (i ? .5 : 0)) % 1; if (u < D) { if (f.u >= 0) { const h = huella(p, f.l, Math.max(0, L * (D / 2 - u)) , an); if (f.u < .6) { f.x = h[0]; f.z = h[1]; } else { f.x = h[0]; f.z = h[1]; } f.an = an + f.l * .07; f.u = -1; } const s = u / D; f.cab = s < .16 ? -.30 * (1 - suave(0, .16, s)) : suave(.60, 1, s) * .80 * cl(L / 1.1, .4, 1); f.plano = 1; }
        else { const s = (u - D) / (1 - D); if (f.u < 0) { f.dx = f.x; f.dz = f.z; f.da = f.an; } f.u = s; const h = huella(p, f.l, L * D / 2 + (1 - s) * (1 - D) * L, an), e = suave(0, 1, s) * .8 + s * .2; f.x = mix(f.dx, h[0], e); f.z = mix(f.dz, h[1], e); f.an = mix(f.da, an + f.l * .07, e); const m = cl(L / 1.1, .4, 1); f.cab = mix(.80 * m, -.30, suave(0, .85, s)); f.plano = 1 - suave(0, .35, s); f.alza = Math.sin(PI * s) * .028 * m; return; }
      } else { // quieto: si el lugar del pie quedó lejos, da un pasito
        const h = huella(p, f.l, sent + (p.pose === 'parado' ? f.l * (azar(p.sem + 8) - .5) * .10 : 0), an), d = Math.hypot(h[0] - f.x, h[1] - f.z), g = Math.abs(((an + f.l * .10 - f.an + PI * 3) % (2 * PI)) - PI), otro = p.pies[1 - i]; if (f.u < 0 && otro.u < 0 && (d > .06 || g > .35)) { f.u = 0; f.dx = f.x; f.dz = f.z; f.da = f.an; }
        if (f.u >= 0) { f.u = Math.min(1, f.u + dt / .42); const e = suave(0, 1, f.u); f.x = mix(f.dx, h[0], e); f.z = mix(f.dz, h[1], e); f.an = f.da + ((((an + f.l * .10 - f.da) + PI * 3) % (2 * PI)) - PI) * e; f.cab *= Math.exp(-dt * 10); f.alza = Math.sin(PI * e) * .035; f.plano = 0; if (f.u >= 1) { f.u = -1; f.alza = 0; } } else { f.cab *= Math.exp(-dt * 10); f.plano = 1; } return;
      } f.alza = 0;
    });
  }
  const POSE = (p, t) => { // adónde van tronco, cabeza y brazos. Los brazos: dirección de cada tramo respecto del pecho (x hacia afuera), hacia dónde mira el pulgar y cuánto cierra la mano
    const C = p.C, s = p.sem, n = (f, k) => Math.sin(t * f + s * 1.7 + k) * .6 + Math.sin(t * f * 1.63 + s * .9 + k * 2.1) * .4, q = { cad: 0, roll: 0, sx: 0, baja: 0, ai: 0, pec: 0, ap: .03 + C.viejo * .20, rp: 0, cab: n(.35, 1) * .28, ac: C.viejo * -.02 + n(.27, 2) * .05, rc: n(.3, 4) * .04, B: null }, ab = .09 + (C.W - 1) * .5 + (p.ropa.r === 'policia' ? .1 : 0), cuelga = (l) => ({ u: [Math.sin(ab), -1, .04], a: [.02, -1, .20], p: [-.25, 0, 1], c: .35 }); q.B = [cuelga(1), cuelga(-1)];
    const a = p.ropa.a, k = p.pose;
    if (p.anda > .5) { const w = 2 * PI * p.fase, cs = Math.cos(w), sn = Math.sin(w), A = cl(p.vel / 1.1, .3, 1.15) * mix(1, .7, C.viejo); q.cad = -.10 * cs * A; q.roll = .042 * sn; q.sx = .014 * sn; q.baja = .010 - .013 * Math.cos(2 * (w - .5)) + .012 * A; q.pec = .075 * cs * A; q.ap += .03 + p.vel * .012; q.rp = -.02 * sn; q.cab *= .5; q.ac += .02; for (const i of [0, 1]) { const f = (i ? cs : -cs) * .42 * A, b = q.B[i]; b.u = [Math.sin(ab) + .02, -Math.cos(f), Math.sin(f) + .02]; const g = f + .22 + Math.max(0, f) * .75; b.a = [.0 - Math.max(0, f) * .25, -Math.cos(g), Math.sin(g)]; } }
    else if (k === 'charla') { const g = suave(-.25, .3, n(.55, 7)), h = suave(.1, .5, n(.47, 11)), m = n(2.6, 3), r = n(2.1, 5); q.roll = n(.22, 3) * .03; q.sx = n(.22, 3) * .02; q.cab = n(.6, 1) * .16; q.ac = .02 + n(1.9, 2) * .05; q.rc = n(.8, 6) * .06; q.pec = n(.4, 8) * .08; q.B[0] = { u: [.28, -1, .22 * g], a: [mix(.02, -.28 + m * .16, g), mix(-1, .10 + r * .22, g), mix(.2, 1, g)], p: [mix(-.25, .2, g), g, .4], c: .3 }; q.B[1] = { u: [.24, -1, .25 * h], a: [mix(.02, -.3 + r * .14, h), mix(-1, m * .22, h), mix(.2, 1, h)], p: [mix(-.25, .1, h), h, .5], c: .35 }; }
    else if (k === 'reza') { q.ac = .38 + n(.5, 2) * .02; q.cab = 0; q.rc = 0; q.ap += .06; for (const i of [0, 1]) q.B[i] = { ik: [.012, -.075, .235], u: [.30, -1, .1], p: [-.05, .75, -.55], d: [-.06, .85, .5], c: .05 }; }
    else if (k === 'acuesta') { q.yace = 1; q.ap = 0; q.ac = .16; q.cab = (azar(s + 14) - .5) * .7; q.rc = 0; const r = Math.sin(t * 1.3 + s) * .01; q.B[0] = { u: [.22, -1, .06], a: [-.42, -1, .34 + r], p: [-.7, .2, .7], c: .35 }; q.B[1] = azar(s + 15) < .5 ? { u: [.24, -1, .02], a: [.10, -1, .05], p: [-.2, 0, 1], c: .4 } : { u: [.24, -1, .06], a: [-.5, -1, .30 + r], p: [-.7, .2, .7], c: .35 }; }
    else if (k === 'piso') { q.sent = 1; q.ap = .16; q.ai = -.05; q.cab = n(.4, 1) * .4; q.ac = .30 + n(.3, 2) * .06; for (const i of [0, 1]) q.B[i] = { ik: [.10 + n(1.1, i * 5) * .05, -.36 + Math.max(0, n(.9, i * 7)) * .10, .36 + n(.8, i * 3) * .05], u: [.45, -1, .1], p: [-.6, .7, .2], d: [-.2, -.4, 1], c: .5 }; }
    else if (k === 'come') { const m = suave(.15, .9, Math.sin(t * 1.15 + s)), g = i => ({ ik: [.13, -.285, .31], u: [.42, -1, .05], p: [-.7, .6, .2], d: [-.3, -.1, 1], c: .8 }); q.sent = 1; q.ap = .09 + m * .04; q.ai = -.04; q.ac = .18 - m * .06; q.cab = n(.25, 1) * .22 * (1 - m); q.B = [g(0), g(1)]; q.B[0].ik = [mix(.13, .02, m), mix(-.27, .015, m), mix(.33, .185, m)]; q.B[0].d = [mix(-.3, -.7, m), mix(-.1, .45, m), mix(1, -.2, m)]; }
    else if (k === 'mate') { const m = suave(.55, .98, Math.sin(t * .62 + s)); q.sent = 1; q.ap = .02; q.ai = -.10; q.cab = n(.3, 1) * .35 * (1 - m); q.ac = .06 + m * .10; q.B[0] = { ik: [mix(.12, .015, m), mix(-.26, -.035, m), mix(.27, .205, m)], u: [.42, -1, .08], p: [-.5, .8, 0], d: [mix(-.3, -.8, m), .1, mix(1, .3, m)], c: 1 }; q.B[1] = { ik: [.085, -.40, .30], u: [.35, -1, .1], p: [-.8, .3, .4], d: [-.12, -.25, 1], c: .22 }; }
    else if (k === 'lee') { const v = Math.max(0, n(.23, 9) - .75) * 4; q.sent = 1; q.ap = .03; q.ai = -.12; q.ac = .36 + n(.15, 2) * .03; q.cab = Math.sin(t * .8 + s) * .07; q.B[0] = { ik: [.085 - v * .06, -.20 + v * .03, .285], u: [.40, -1, .02], p: [-.2, .9, .35], d: [-.35, .35, 1], c: .75 }; q.B[1] = { ik: [.085, -.20, .285], u: [.40, -1, .02], p: [-.2, .9, .35], d: [-.35, .35, 1], c: .75 }; }
    else if (k === 'teclea') { q.sent = 1; q.ap = .07; q.ai = -.03; q.ac = .05 + n(.3, 2) * .04; q.cab = n(.35, 1) * .14; for (const i of [0, 1]) q.B[i] = { ik: [.085 + n(1.3, i * 5) * .018, -.285 + n(6.5, i * 7) * .010, .375 + n(1.7, i * 3) * .012], u: [.32, -1, -.02], p: [-.9, .4, .1], d: [-.12, -.1, 1], c: .5 + n(7.5, i) * .16 }; }
    else if (k === 'dientes') { const v = Math.sin(t * 15) * .016; q.ap = .10; q.ac = .10; q.cab = n(.5, 1) * .1; q.B[0] = { ik: [.045 + v, .005, .185], u: [.75, -1, .1], p: [-.3, .9, .1], d: [-1, .25, .2], c: 1.1 }; }
    else if (k === 'cocina') { q.ap = .10 + n(.6, 3) * .02; q.ac = .26 + n(.4, 2) * .05; q.cab = n(.45, 1) * .16; const w = t * 2.4 + s; q.B[0] = { ik: [.05 + Math.cos(w) * .035, -.22, .35 + Math.sin(w) * .035], u: [.45, -1, .05], p: [-.5, .8, .1], d: [-.3, -.3, 1], c: 1 }; q.B[1] = { ik: [.12 + n(.9, 5) * .03, -.25 + n(1.3, 7) * .02, .32], u: [.35, -1, .05], p: [-.7, .7, .1], d: [-.25, -.25, 1], c: .6 }; }
    else if (k === 'sentado' || k === 'sienta') { q.sent = 1; q.ap = .02 + C.viejo * .1; q.ai = -.10; q.cab = n(.3, 1) * .3; q.ac = .05 + n(.2, 2) * .06; for (const i of [0, 1]) q.B[i] = { ik: [.085, -.40, .30], u: [.35, -1, .1], p: [-.8, .3, .4], d: [-.12, -.25, 1], c: .22 }; }
    else if (k === 'trabaja' || k === 'barre') { const r = k === 'barre' ? 'limpieza' : p.ropa.r, w = t * 2.1 + s, m = Math.sin(w), c = Math.cos(w); if (r === 'limpieza' || r === 'campo' || r === 'obra') { q.herr = r === 'limpieza' ? 'escoba' : 'pala'; q.ap = .26 + m * .06; q.ac = .20; q.cab = -.12 + m * .06; q.pec = m * .16; q.baja = .035; q.B[0] = { ik: [.02 + m * .06, -.16 + c * .02, .30], u: [.4, -1, .1], p: [-.3, 1, .1], d: [-.5, -.3, .8], c: 1.25 }; q.B[1] = { ik: [.10 - m * .07, -.40, .30], u: [.5, -1, 0], p: [-.3, .8, .4], d: [.1, -.7, .7], c: 1.25 }; } else { q.ap += .12 + n(.6, 3) * .02; q.ac = .24 + n(.4, 2) * .05; q.cab = n(.45, 1) * .16; for (const i of [0, 1]) q.B[i] = { ik: [.10 + n(1.5, i * 5) * .035, -.235 + n(2.3, i * 7) * .025, .34 + n(1.2, i * 3) * .03], u: [.35, -1, .05], p: [-.7, .7, .1], d: [-.25, -.25, 1], c: .55 + n(2.9, i) * .15 }; } }
    else { q.roll = n(.13, 3) * .045; q.sx = n(.13, 3) * .028; q.pec = n(.19, 5) * .05; const e = azar(s + 12); if (e < .22 && a > 14 && !p.ropa.cosa) { for (const i of [0, 1]) q.B[i] = { ik: [.018, -.335, .175], u: [.3, -1, .02], p: [-.6, .75, .1], d: [-.7, -.4, .5], c: .45 }; } }
    if (a < 1) { q.sent = 2; q.B[0] = { u: [.72, -.62, .62], a: [-.12, .02 + n(1.4, 1) * .4, 1], p: [0, 1, 0], c: .5 }; q.B[1] = { u: [.72, -.62, .62], a: [-.12, -.02 + n(1.7, 3) * .4, 1], p: [0, 1, 0], c: .5 }; }
    const co = p.ropa.cosa; if (co && !q.sent && k !== 'reza') { if (co === 'bolsa') { q.B[1] = { u: [.16 + (C.W - 1), -1, (q.B[1].u[2] || 0) * .3], a: [.10, -1, .06], p: [-.1, 0, 1], c: 1.35 }; q.rp += .025; } else if (co === 'valija') q.B[1] = { u: [.20, -1, -.42], a: [.12, -1, -.22], p: [.35, 0, 1], c: 1.35 }; else { const w = p.anda > .5 ? Math.cos(2 * PI * p.fase) * .16 : 0; q.B[1] = { u: [.20, -1, .10 + w], a: [.05, -1, .62 + w], p: [.0, .6, .8], c: 1.3 }; } }
    q.ap += Math.sin(t * 1.5 + s) * .005; return q;
  };
  const hue = (p, i, A, j, rest) => { const b = (p.fila * ANCHO + i * 3) * 4, S = p.C.S[i], d = datos; for (let f = 0; f < 3; f++) { const x = A[f * 3] * S[0], y = A[f * 3 + 1] * S[1], z = A[f * 3 + 2] * S[2]; d[b + f * 4] = x; d[b + f * 4 + 1] = y; d[b + f * 4 + 2] = z; d[b + f * 4 + 3] = j[f] - x * rest[0] - y * rest[1] - z * rest[2]; } };
  const M4 = new Float32Array(16);
  function mueve(p, dt) {
    const C = p.C, V = C.v, RE = C.RE, t = reloj + p.t0; let dx = p.x - p.ux, dz = p.z - p.uz; p.salto = Math.hypot(dx, dz) > 2.5; if (p.salto) dx = dz = 0; p.ux = p.x; p.uz = p.z; const dist = Math.hypot(dx, dz); if (dt > 0) p.vel = mix(p.vel, Math.min(dist / dt, 4), 1 - Math.exp(-dt * (dist > 0 ? 9 : 14)));
    { let g = ((p.rq === undefined ? p.rum : p.rq) - p.rum + PI * 5) % (2 * PI) - PI; p.rum += p.salto ? g : g * (1 - Math.exp(-dt * 7)); } const an = PI / 2 - p.rum, sa = Math.sin(an), ca = Math.cos(an); pies(p, dt, an, dist);
    const q = POSE(p, t); if (p.mira && !q.yace) { const d = Math.atan2(p.mira[0] - p.x, p.mira[1] - p.z) - an; q.cab = cl(Math.atan2(Math.sin(d), Math.cos(d)), -1.15, 1.15) * .85 + q.cab * .15; } let a = p.A; const k = !a || p.salto ? 1 : 1 - Math.exp(-dt * (p.anda > .5 ? 14 : 6)); if (!a) a = p.A = { cad: 0, roll: 0, sx: 0, baja: 0, ai: 0, pec: 0, ap: 0, rp: 0, cab: 0, ac: 0, rc: 0, sen: q.sent ? 1 : 0, yac: q.yace ? 1 : 0, B: [0, 1].map(() => ({ u: [0, -1, 0], a: [0, -1, .2], p: [0, 0, 1], m: [0, -1, .2], c: .3 })) };
    for (const h of ['cad', 'roll', 'sx', 'baja', 'ai', 'pec', 'ap', 'rp', 'cab', 'ac', 'rc']) a[h] += (q[h] - a[h]) * k; a.sen += ((q.sent ? 1 : 0) - a.sen) * (1 - Math.exp(-dt * 5)) * (p.salto ? 0 : 1); if (p.salto) { a.sen = q.sent ? 1 : 0; a.yac = q.yace ? 1 : 0; } a.yac += cl((q.yace ? 1 : 0) - a.yac, -dt / 1.5, dt / 1.5); const Y = suave(0, 1, a.yac), dobla = Math.sin(PI * Y); const f3 = [0, 0, 1];
    // pies en el marco de la persona y altura de la cadera: la que dejan las piernas
    const tob = p.pies.map(f => { const x = f.x - p.x, z = f.z - p.z, y0 = C.tob, c = f.cab, g = f.an - an, sg = Math.sin(g), cg = Math.cos(g), lp = (c > 0 ? .135 : -.045) * C.pie, zz = lp + (-lp) * Math.cos(c) + y0 * Math.sin(c), yy = y0 * Math.cos(c) + lp * Math.sin(c) + (f.alza || 0); return { x: ca * x - sa * z + sg * zz, z: sa * x + ca * z + cg * zz, y: yy, g, c, plano: f.plano }; }); if (Y > .001) tob.forEach((e, i) => { const l = i ? -1 : 1, m = (k, v) => { e[k] = mix(e[k], v, Math.min(1, Y * 2)); }; m('x', l * (C.sep + .01)); m('z', .01 + dobla * .42 * C.pierna); m('y', C.tob + dobla * .42 * C.pierna); m('g', l * .28); m('c', 0); }); if (a.sen > .01 && p.pose !== 'piso') { const cu = (p.asiento || .45) + .05 - C.largo2 - C.tob; if (cu > 0) tob.forEach(e => { e.y += cu * a.sen; }); } // a los más chicos les cuelgan los pies
    const Rc = giro(a.cad, a.ai * a.sen, a.roll), l12 = (C.largo1 + C.largo2) * .996; let hy = C.pierna - RE[13][1] * C.sy + RE[0][1] * C.sy - a.baja * C.r - .006; const mu = [ap(Rc, V.mu), ap(Rc, [-V.mu[0], V.mu[1], V.mu[2]])]; tob.forEach((e, i) => { const h = Math.hypot(e.x - mu[i][0] - a.sx, e.z - mu[i][2]), top = e.y + Math.sqrt(Math.max(.02, l12 * l12 - h * h)) - mu[i][1]; const d = hy - top; if (d > -.02) hy = Math.min(hy, top) - Math.max(0, .02 - Math.abs(d)) ** 2 / .08; });
    if (a.sen > .001) hy = mix(hy, p.ropa.a < 1 ? .09 : (p.asiento || .45 * Math.min(1, C.r * 1.05)) + .09 * C.S[0][2], a.sen); a.hy = a.hy === undefined || p.salto ? hy : a.hy + (hy - a.hy) * (1 - Math.exp(-dt * 26)); const cad = [a.sx * C.r, a.hy, a.sen * -.05];
    const Rp = giro(a.pec, a.ap, a.rp), Rm = giro((a.cad + a.pec) / 2, a.ap * .5 + a.ai * a.sen * .4, (a.roll + a.rp) / 2), Rk = giro(a.pec * .5 + a.cab, a.ac, a.rc), Rn = giro(a.pec * .7 + a.cab * .45, mix(a.ap + .02, a.ac, .45), a.rc * .5);
    const col = mas(cad, ap(Rc, V.cc)), pec = mas(col, ap(Rm, V.cp)), cue = mas(pec, ap(Rp, V.pn)), cab = mas(cue, ap(Rn, V.nc)); hue(p, 0, Rc, cad, RE[0]); hue(p, 1, Rm, col, RE[1]); hue(p, 2, Rp, pec, RE[2]); hue(p, 3, Rn, cue, H.M[3]); hue(p, 4, Rk, cab, H.M[4]); hue(p, 21, giro(a.pec * .75 + a.cab * .25, a.ap * .8 + a.ac * .15 - .02, a.rp * .5), mas(cab, ap(Rk, V.pel)), H.M[21]);
    // brazos
    let mano = [0, 0]; for (const i of [0, 1]) {
      const l = i ? -1 : 1, b = q.B[i], c = a.B[i], ho = mas(pec, ap(Rp, [V.bI[0] * l, V.bI[1], V.bI[2]])); let u = uni(b.u), fo; if (b.ik) { const e = C.lb1 + C.lb2, k2 = e / .56, me = [b.ik[0] * l, b.ik[1] * k2, b.ik[2] * k2], ob = men(me, [V.bI[0] * l, V.bI[1] - (V.pn[1]), V.bI[2]]); ob[0] *= l; let d = Math.min(lar(ob), e * .985); const w = uni(ob), co = cl((C.lb1 * C.lb1 + d * d - C.lb2 * C.lb2) / (2 * C.lb1 * d), -1, 1), si = Math.sqrt(1 - co * co), po = uni(men(b.u, esc(w, pun(b.u, w)))); u = mas(esc(w, co), esc(po, si)); fo = uni(men(esc(w, d), esc(u, C.lb1))); } else fo = uni(b.a);
      for (const [n, v] of [['u', u], ['a', fo], ['p', b.p], ['m', b.d ? uni(b.d) : fo]]) for (let j = 0; j < 3; j++) c[n][j] += (v[j] - c[n][j]) * k; c.c += (b.c - c.c) * k;
      const mu_ = v => ap(Rp, [v[0] * l, v[1], v[2]]), d1 = mu_(uni(c.u)), d2 = mu_(uni(c.a)), pu = mu_(c.p), d3 = mu_(uni(c.m)), B0 = C.B[0], B1 = C.B[1], es = B => i ? [B[0], -B[1], -B[2], -B[3], B[4], B[5], -B[6], B[7], B[8]] : B; const fl = men(d2, esc(d1, pun(d1, d2))), R1 = porT(base(d1, mas(fl, esc(ap(Rp, f3), .12))), es(B0)), cod = mas(ho, ap(R1, [V.aI[0] * l, V.aI[1], V.aI[2]])), R2 = porT(base(d2, pu), es(B1)), mun = mas(cod, ap(R2, [V.mI[0] * l, V.mI[1], V.mI[2]])), R3 = porT(base(d3, pu), es(B1)), nud = mas(mun, ap(R3, [V.dI[0] * l, V.dI[1], V.dI[2]])), o = 5 + i * 4, X = v => [v[0] * l, v[1], v[2]];
      hue(p, o, R1, ho, X(RE[5])); hue(p, o + 1, R2, cod, X(RE[6])); hue(p, o + 2, R3, mun, X(RE[7])); hue(p, o + 3, por(R3, giro(0, 0, -l * c.c)), nud, X(RE[8])); mano[i] = mas(nud, ap(R3, [-.022 * l * C.r, -.018 * C.r, 0]));
    }
    // piernas
    tob.forEach((e, i) => { const l = i ? -1 : 1, h = mas(cad, mu[i]), T1 = [e.x, e.y, e.z], w0 = men(T1, h), d = cl(lar(w0), .05, (C.largo1 + C.largo2) * .9995), w = uni(w0), co = cl((C.largo1 ** 2 + d * d - C.largo2 ** 2) / (2 * C.largo1 * d), -1, 1), si = Math.sqrt(1 - co * co), g = e.g * .55 + a.cad * .3 + l * .03 + l * a.sen * .12, pol = [Math.sin(g), a.sen * .9, Math.cos(g)], po = uni(men(pol, esc(w, pun(pol, w)))), u = mas(esc(w, co), esc(po, si)), ro = mas(h, esc(u, C.largo1)), u2 = uni(men(T1, ro)), es = B => i ? [B[0], -B[1], -B[2], -B[3], B[4], B[5], -B[6], B[7], B[8]] : B, X = v => [v[0] * l, v[1], v[2]], fr = mas(po, esc(w, -.0001)), R1 = porT(base(u, fr), es(C.B[2])), R2 = porT(base(u2, fr), es(C.B[3])), R3 = giro(e.g, e.c), o = 13 + i * 4; hue(p, o, R1, h, X(RE[13])); hue(p, o + 1, R2, ro, X(RE[14])); hue(p, o + 2, R3, T1, X(RE[15])); hue(p, o + 3, giro(e.g, e.c > 0 ? e.c * (1 - e.plano) : e.c), mas(T1, ap(R3, X(V.pu))), X(RE[16])); });
    // lo que lleva en la mano
    p.herr = q.herr || ''; const co = p.herr || p.ropa.cosa; if (co) { let R = giro(0, 0, 0), j = mano[1]; p.C.S[22] = [1, 1, 1]; if (co === 'bolsa') { const b = p.anda > .5 ? Math.cos(2 * PI * p.fase) * .07 : 0; R = giro(PI / 2 * 0 + .06, -b, 0); j = mas(j, [0, .004, 0]); p.C.S[22] = [C.r, C.r, C.r]; } else if (co === 'valija') { const y = j[1], s = Math.min(1, C.r); const inc = Math.acos(cl(y / (.80 * s), .2, 1)); R = giro(0, inc, 0); p.C.S[22] = [s, s, s]; } else if (co === 'baston') { const w = p.anda > .5 ? Math.cos(2 * PI * p.fase) * .13 : .03; R = giro(0, -w, .02); const lg = j[1] / Math.cos(w); p.C.S[22] = [1, lg / .868, 1]; } else { const d = uni(men(mano[0], mano[1])); R = porT(base(d, [0, 0, 1]), base([0, 1, 0], f3)); const baja = j[1] / Math.max(.3, d[1]); j = mas(mano[1], esc(d, .02)); p.C.S[22] = [1, cl(baja / (p.herr === 'escoba' ? .96 : .96), .7, 1.25), 1]; } hue(p, 22, R, j, H.M[22]); }
    const par = (t * .9 + p.sem) % 4.3 < .13; datos[(p.fila * ANCHO + PROP + 4) * 4 + 3] = par || p.duerme || p.pose === 'reza' ? 1 : 0; datos[(p.fila * ANCHO + PROP + 5) * 4 + 3] = cl(q.cab, -.2, .2) * .004;
    if (Y > .001) { // para acostarse se inclina todo el cuerpo hacia atrás, girando sobre la cadera
      const f = Y * PI / 2, co = Math.cos(f), si = Math.sin(f), hy2 = a.hy, L = C.alto - (C.pierna + .02) - .16 * C.r, tx = mix(p.x, p.x + sa * L, Y), tz = mix(p.z, p.z + ca * L, Y), ty = mix(p.y + hy2, p.y + (p.lecho || .43) + .105 * C.S[0][2] * Math.min(1, C.r + .1), Y), u = [-si * sa, co, -si * ca]; M4.set([ca, 0, -sa, 0, u[0], u[1], u[2], 0, co * sa, si, co * ca, 0, tx - u[0] * hy2, ty - u[1] * hy2, tz - u[2] * hy2, 1]);
    } else M4.set([ca, 0, -sa, 0, 0, 1, 0, 0, sa, 0, ca, 0, p.x, p.y, p.z, 1]);
    p.manos = mano;
  }
  const fr = new T.Frustum(), mv = new T.Matrix4(), es = new T.Sphere(), cuenta = { cerca: 0, medio: 0, lejos: 0 }; let cuadros = 0;
  function cuadro(dt, cam) {
    dt = Math.min(dt, .1); reloj += dt; cuadros++; if (!piezas) return; for (const n in piezas) { piezas[n].n = piezas[n].ns = 0; } let k = 1e9; if (cam) { cam.updateMatrixWorld(); fr.setFromProjectionMatrix(mv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); k = 1 / Math.tan((cam.fov || 45) * PI / 360) / (cam.zoom ? 1 / cam.zoom : 1); } const cp = cam ? cam.matrixWorld.elements : null, L = [[], [], []], so = []; cuenta.cerca = cuenta.medio = cuenta.lejos = 0;
    for (const p of G.values()) { const d = cp ? Math.hypot(p.x - cp[12], p.y + 1 - cp[13], p.z - cp[14]) : 5, g = k / Math.max(.3, d); p.g = g; es.center.set(p.x, p.y + .9, p.z); es.radius = 1.3; const v = !cam || fr.intersectsSphere(es); p.ve = v; if (!v) { es.radius = 9; if (d > sombra * 1.6 || !fr.intersectsSphere(es)) { p.ux = p.x; p.uz = p.z; if (p.rq !== undefined) p.rum = p.rq; p.pies = null; p.vA = 0; continue; } } p.dtA = (p.dtA || 0) + dt; if (p.M && p.vA && !p.lecho && g < .08 && (cuadros + p.fila) % (g < .04 ? 3 : 2)) { p.M[12] = p.x; p.M[13] = p.y; p.M[14] = p.z; } else { mueve(p, Math.min(p.dtA, .1)); p.dtA = 0; p.M = p.M || new Float32Array(16); p.M.set(M4); } p.vA = 1; // de lejos la pose se rehace cuadro por medio
      if (!v) so.push(p); else L[g > .125 ? 0 : g > .052 ? 1 : 2].push(p); }
    if (L[0].length > 45) { L[0].sort((a, b) => b.g - a.g); L[1].push(...L[0].splice(45)); } const nom = (p, i) => p.herr ? piezas[p.herr + '_' + i] : null;
    for (const p of L[1]) { for (const m of p.p1) m.suma(p.M, p.fila); const h = nom(p, 1); if (h) h.suma(p.M, p.fila); } for (const p of L[0]) { for (const m of p.p0) m.suma(p.M, p.fila); const h = nom(p, 0); if (h) h.suma(p.M, p.fila); } for (const p of L[2]) p.p2.suma(p.M, p.fila); for (const n in piezas) piezas[n].n = piezas[n].ns; for (const l of [L[0], so]) for (const p of l) { for (const m of p.p1) m.suma(p.M, p.fila); const h = nom(p, 1); if (h) h.suma(p.M, p.fila); }
    for (const n in piezas) piezas[n].cierra(); cuenta.cerca = L[0].length; cuenta.medio = L[1].length; cuenta.lejos = L[2].length; tH.needsUpdate = true;
  }

  // ───── tocar a alguien: una cápsula por persona ─────
  const toca = new T.Object3D(); toca.name = 'tocar gente'; grupo.add(toca); const pa = new T.Vector3(), pb = new T.Vector3(), pr = new T.Vector3(), ps = new T.Vector3();
  toca.raycast = (rc, l) => { for (const p of G.values()) { const h = p.C ? p.C.alto : 1.7; pa.set(p.x, p.y + .1, p.z); pb.set(p.x, p.y + h, p.z); if (rc.ray.distanceSqToSegment(pa, pb, pr, ps) < .34 * .34) { const d = rc.ray.origin.distanceTo(pr); if (d >= rc.near && d <= rc.far) l.push({ distance: d, point: pr.clone(), object: toca, persona: p.id }); } } };
  const de = h => { if (Array.isArray(h)) h = h.find(x => x.persona !== undefined); return h && h.persona !== undefined ? h.persona : null; };
  const enMundo = (p, v) => { const m = p.M || M4; return [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]]; };
  const api = { grupo, pon, cuadro, de, listo, cuenta, manos: id => { const p = G.get(id); return p && p.manos && p.M && p.vA ? { d: enMundo(p, p.manos[0]), i: enMundo(p, p.manos[1]), rumbo: p.rum } : null; }, materiales: () => piezas ? [...new Set(Object.values(piezas).map(m => m.material))] : [], alto: id => { const p = G.get(id); return p && p.C ? p.C.alto : null; }, _pies: id => { const p = G.get(id); return p && p.pies ? p.pies.map(f => ({ x: f.x, z: f.z, apoya: f.u < 0 })) : null; } }; return api;
}
