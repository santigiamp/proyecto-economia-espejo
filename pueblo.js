/* Economía Espejo · el pueblo en marcha: dónde queda cada cosa, por dónde se camina y se maneja, adónde va cada persona a cada hora,
   los autos, los camiones, los aviones y los barcos. No dibuja: quien dibuja es `tres/`, que en cada cuadro lee `datos3()` y `vivos3()`.
   La ubicación de cada lugar es un dato: para sumar uno, se agrega en PLACES. */
(function () {
'use strict';
const RX = [5, 11, 17, 23], RY = [4, 9, 14, 19];
const ROOF = ['#b5432e', '#5d6f86', '#8c4a34', '#c06a35', '#3f5a52', '#7b4a63', '#a7552f', '#4f6379'], WALL = ['#f3e3c3', '#f5d9c0', '#f7efe0', '#dfe7ea', '#fbf3e4', '#e7e3cf', '#f4e0d2', '#f2ead9'];
let hn = 0;
const CB = -13, CAL = -5.2, TIE = 22.98, SENDA = [[28.3, 22.98], [28.3, 20.42], [23, 20.42]]; // la calle del country, al norte, y la de tierra de la villa, al sur, con el camino que la une al pueblo
// casa: x, y, calle a la que sale, tipo (medio | alto | bajo | campo)
const H = (x, y, road, k = 'medio') => { const i = hn++, qu = k === 'country', vi = k === 'villa', big = k === 'alto' || qu, w = qu ? 2.9 : big ? 2.2 : vi ? 1.25 : k === 'bajo' ? 1.5 : 1.7; return { x, y, road, w, d: qu ? 1.8 : big ? 1.6 : vi ? 1 : 1.35, h: qu ? 1.7 : big ? 1.75 : vi ? .72 : k === 'bajo' ? .95 : 1.15, t: 'casa', k, i, roof: ROOF[(i * 5 + 2) % 8], wall: k === 'bajo' ? ['#d9b48f', '#c9a27e', '#d5c0a6'][i % 3] : WALL[(i * 3 + 1) % 8], acc: [[x + w + .3, y + .8], [x + w + .3, road]], lab: big ? 2.6 : 1.95 }; };
const B = (x, y, w, d, h, t, road, o = {}) => ({ x, y, w, d, h, t, acc: [[x + w / 2, y + d + .25], [x + w / 2, road]], lab: h + .95, ...o });
const PLACES = {
  h1: H(.35, .35, 4), h2: H(2.75, .35, 4), h3: H(.35, 2.2, 4), h4: H(2.75, 2.2, 4), h6: H(.35, 10.1, 14), h7: H(2.75, 10.1, 14), h8: H(.35, 11.9, 14), h9: H(2.75, 11.9, 14),
  h10: H(.35, 15.1, 19), h14: H(2.75, 15.1, 19), h15: H(.35, 16.9, 19), h16: H(2.75, 16.9, 19), h5: H(5.7, 14.7, 19, 'alto'), h11: H(8.2, 14.7, 19, 'alto'), h12: H(5.7, 16.8, 19, 'alto'), h13: H(8.2, 16.8, 19, 'alto'),
  h17: H(11.85, 15.1, 19), h18: H(14.3, 15.1, 19), h27: H(11.85, 16.9, 19), h28: H(14.3, 16.9, 19), h20: H(.35, 20, 19, 'bajo'), h21: H(2.8, 20, 19, 'bajo'), h22: H(.35, 21.7, 19, 'bajo'), h29: H(2.8, 21.7, 19, 'bajo'),
  h30: H(5.8, 20, 19, 'bajo'), h31: H(8.3, 20, 19), h32: H(5.8, 21.7, 19), h19: H(.35, 7.1, 9), h23: H(31.6, 10.2, 14, 'alto'), h24: H(25, 14.8, 14, 'campo'), h25: H(27.6, 14.8, 14, 'campo'), h26: H(34.4, 11.6, 14, 'campo'),
  h33: H(-3.9, 12.1, 14), h34: H(-6.9, 11.9, 14, 'alto'), h35: H(-3.9, 15, 14), h36: H(-6.6, 15, 14), h37: H(-3.9, 16.9, 19), h38: H(-6.6, 16.9, 19), h39: H(-3.9, 20.4, 19), h40: H(-6.6, 20.4, 19), h41: H(8.3, 21.7, 19),
  h42: H(5, -8.3, CAL, 'country'), h43: H(9, -8.3, CAL, 'country'), h44: H(13, -8.3, CAL, 'country'), h45: H(17, -8.3, CAL, 'country'), h46: H(14, -4.15, CAL, 'country'),
  h47: H(28.9, 21.62, TIE, 'villa'), h48: H(30.5, 21.72, TIE, 'villa'), h49: H(32.1, 21.6, TIE, 'villa'), h50: H(33.7, 21.7, TIE, 'villa'), h51: H(29.9, 23.32, TIE, 'villa'), h52: H(32.7, 23.3, TIE, 'villa'),
  h53: H(-12.3, 6.6, 9), h54: H(-15.4, 6.6, 9), h55: H(-12.3, 4.7, 9), h56: H(-15.4, 4.7, 9), h57: H(-12.3, 2.8, 9), h58: H(-15.4, 2.8, 9), h59: H(-12.3, 0.9, 9), h60: H(-15.4, 0.9, 9), h61: H(-18, 6.6, 9), h62: H(-18, 4.7, 9), h63: H(-18, 2.8, 9), h64: H(-18, 0.9, 9), // el barrio nuevo, al oeste: campo hasta que alguien lo abre
  gob: B(6.7, .7, 3.6, 1.9, 1.75, 'gob', 4, { lab: 3.6 }), bolsa: B(21.25, .8, 1.35, 1.75, 1.9, 'bolsa', 4, { lab: 3.4 }), inst: B(31.4, 14.75, 2.5, 1.4, 1.35, 'inst', 14, { lab: 2.6 }), cong: B(17.5, .7, 3.5, 1.9, 1.5, 'cong', 4, { lab: 3.7 }), bc: B(12.4, .8, 2, 1.9, 1.9, 'bc', 4, { lab: 3.1 }), bn: B(15, 1.5, 1.4, 1.4, 1.9, 'banco', 4, { c: '#c9d8df', s: '#1c6b74' }),
  bs: B(15, 5.3, 1.4, 1.4, 1.9, 'banco', 9, { c: '#e6d3c6', s: '#9c3f2a', acc: [[16.6, 6], [17, 6]] }), super: B(11.8, 5.4, 2.7, 2, 1.1, 'super', 9), dist: B(18, 5.4, 2.9, 2.1, 1.25, 'dist', 9),
  aseg: B(21.1, 5.05, 1.3, 1.1, 1.5, 'local', 9, { c: '#e3e7f2', s: '#1f4e8c', acc: [[22.65, 5.6], [23, 5.6]], lab: 2.3 }), farm: B(21.1, 6.6, 1.3, 1.1, 1.05, 'farm', 9, { lab: 2.2 }),
  igl: B(.7, 5.02, 3.5, 1.9, 1.7, 'igl', 9, { acc: [[4.62, 5.97], [5, 5.97]], lab: 9, lx: 3.39, tow: [4.09, 5.97, 8.4] }), plaza: { x: 6, y: 5, w: 4, d: 3, h: .1, t: 'plaza', acc: [[8, 7], [8, 9]], lab: 1.7 },
  pelu: B(5.8, 9.8, 1.2, 1.1, 1, 'local', 9, { c: '#f0b7c4', s: '#a1305a', acc: [[7.1, 10.3], [7.1, 9]] }), estu: B(7.5, 9.8, 1.2, 1.1, 1.5, 'local', 9, { c: '#d9d3c2', s: '#3d5a3c', acc: [[8.8, 10.3], [8.8, 9]] }), limp: B(9.2, 9.8, 1.1, 1.1, 1, 'local', 9, { c: '#bfe0e2', s: '#1d6f86', acc: [[8.8, 10.4], [8.8, 9]] }),
  esc: B(5.7, 11.8, 2.5, 1.4, 1.05, 'esc', 14), hosp: B(8.7, 11.6, 1.8, 1.6, 1.7, 'hosp', 14), inmo: B(11.7, 9.8, 1.3, 1.1, 1.15, 'inmo', 9, { acc: [[13.15, 10.3], [13.15, 9]] }), tele: B(13.4, 9.8, 1.2, 1.1, 1.3, 'tele', 9, { acc: [[13.15, 10.4], [13.15, 9]], lab: 2.5 }), clin: B(15.1, 9.7, 1.4, 1.2, 1.6, 'clin', 9, { acc: [[14.85, 10.3], [14.85, 9]] }),
  ropa: B(17.9, 9.8, 1.5, 1.1, 1.1, 'local', 9, { c: '#f2d7a6', s: '#c4572b', acc: [[19.6, 10.3], [19.6, 9]] }), tecno: B(11.7, 11.8, 2.3, 1.4, 1.2, 'tecno', 14), bar: B(14.4, 11.8, 2, 1.4, 1.5, 'bar', 14), trans: B(17.8, 11.4, 2.7, 1.5, 1, 'trans', 14), comi: B(21, 11.9, 1.4, 1.3, 1.2, 'local', 14, { c: '#dfe6ee', s: '#1f3f7a' }), censo: B(21, 9.8, 1.4, 1.1, 1.3, 'local', 9, { c: '#efe2bf', s: '#5a4a8a', acc: [[20.7, 10.3], [20.7, 9]] }),
  fab: B(17.7, 14.8, 2.7, 1.5, 1.2, 'fab', 14, { lab: 2.5, acc: [[20.6, 15.4], [20.6, 14]] }), obra: B(21, 14.9, 1.4, 1.3, 1, 'obra', 14, { acc: [[20.7, 15.4], [20.7, 14]], lab: 2.4 }), tall: B(17.8, 17, 1.8, 1.2, 1.05, 'tall', 19), obr2: B(20.4, 16.9, 1.6, 1.3, 1, 'obr2', 19, { lab: 2 }), acei: B(11.9, 20, 3.8, 1.7, 1.3, 'acei', 19, { acc: [[15.9, 20.6], [15.9, 19]], lab: 3 }),
  hidro: B(-5.2, 5.2, 3.4, 2.6, 1, 'hidro', 9, { lab: 3 }), cant: B(-6.6, .5, 4.2, 2.5, .9, 'cant', 4, { lab: 2.5 }), corr: B(-3.7, 9.8, 2.6, 1.5, 1.1, 'corr', 9, { acc: [[-.8, 10.3], [-.8, 9]], lab: 2.1 }), coop: B(24.5, 11.4, 2.3, 1.5, 1.2, 'coop', 14, { lab: 2.7, acc: [[27.2, 12.4], [27.2, 14]] }), estan: B(28.6, 11.4, 2.3, 1.5, 1.2, 'estan', 14, { lab: 2.9 }),
  luz: B(-10.3, 21.5, 2.3, 1.4, 1.15, 'luz', 19, { lab: 2.4, acc: [[-7.4, 22.3], [-7.4, 19]] }), agua: B(11.7, 22.35, 3.6, 1.5, .8, 'agua', 19, { lab: 2.1, acc: [[15.75, 23.2], [15.75, 19]] }), gas: B(24.6, 21.1, 2.7, 1.5, .9, 'gas', 19, { lab: 2.2, acc: [[23.9, 21.8], [23.9, 19]] }),
  aero: B(31, 16.9, 3.4, 1.6, 1, 'aero', 14, { acc: [[30.6, 17.9], [30.6, 14]], lab: 2.8 }), puerto: B(18.2, 20.3, 3.2, 1.6, .3, 'puerto', 19, { acc: [[17.8, 21], [17.8, 19]], lab: 2.9 }), ext: { x: 36.2, y: 8.2, w: .3, d: 1.6, h: 1.4, t: 'ext', acc: [[36.6, 9]], lab: 2.6 }
};
// catorce lotes de campo: los primeros ocho los trabaja la estancia y el resto la cooperativa
const LOTS = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) LOTS.push({ x: 24 + i * 3.1, y: .3 + j * 2.75, w: 2.9, d: 2.5 }); LOTS.push({ x: 24, y: 17.3, w: 2.9, d: 2.5 }, { x: 27.1, y: 17.3, w: 2.9, d: 2.5 });
const LABEL = { gob: 'Casa de Gobierno', cong: 'Congreso', bolsa: 'Bolsa de Comercio', inst: 'Instituto de investigación', bc: 'Banco Central', bn: 'Banco Norte', bs: 'Banco Sur', super: 'Supermercado', dist: 'Distribuidora', hidro: 'Hidrocarburos', luz: 'Represa', agua: 'Potabilizadora', gas: 'Gas importado', coop: 'Cooperativa', inmo: 'Inmobiliaria', esc: 'Escuela', hosp: 'Hospital', comi: 'Comisaría', censo: 'Censo', igl: 'Iglesia', plaza: 'Plaza', tecno: 'Electro y autos', tele: 'Internet', clin: 'Clínica', farm: 'Farmacia', ropa: 'Tienda de ropa', bar: 'Bar y hotel', obra: 'Constructora Moreno', obr2: 'Constructora Rivas', corr: 'Corralón', cant: 'Cantera', trans: 'Terminal', acei: 'Aceitera', estan: 'Estancia', fab: 'Metalúrgica', tall: 'Taller', pelu: 'Peluquería', aseg: 'Aseguradora', estu: 'Estudio contable', limp: 'Limpieza', aero: 'Aeropuerto', puerto: 'Puerto', ext: 'Resto del mundo' };

let W, time = 0, inset = [0, 0];
let sel = null, hover = null, hoverP = null, trucks = [], walkers = [], rides = [], cows = [], fallen = [], onPick = () => {}, onHover = () => {}, onMenu = () => {}, onDoble = () => false, still = false, speed = 1;
const month = () => W ? Motor.calW(W, Math.max(1, W.day)).m : 0;

// ───── terreno: PLACES está en una cuadrícula cómoda para calcular recorridos; acá se dobla para que las calles se curven y las avenidas sean más anchas.
// Los edificios, autos y camiones no se deforman: cada uno tiene su propio marco (`marco`), girado para acompañar la calle.
const M6 = 6; // una casilla son seis metros
// Las medidas de cada calle, en metros desde el eje: por dónde van los autos, dónde se estaciona, hasta dónde hay asfalto, hasta dónde hay vereda y por dónde camina la gente
const CORTE = { calle: { ca: 1.7, es: 4.3, as: 5.4, ac: 7.4, pe: 6.7 }, avenida: { ca: 2.3, es: 5.1, as: 6.2, ac: 8.6, pe: 7.6 }, privada: { ca: 1.7, es: 0, as: 3.5, ac: 5, pe: 4.4 } }, corte = r => r === 9 ? CORTE.avenida : r === CAL ? CORTE.privada : CORTE.calle;
const ANCHO = r => corte(r).ac / M6 - .5, desde = (r, m) => { const a = ANCHO(r), k = m / M6; return k <= .5 + a ? k / (1 + 2 * a) : k - a; }, EY = [CAL, ...RY]; // desde: a cuántas casillas del eje queda ese metro. En la cuadrícula la vereda siempre termina a media casilla
const ens = (v, rs) => { let s = 0; for (const r of rs) s += ANCHO(r) * Math.max(-1, Math.min(1, (v - r) * 2)); return s; };
const CUX = .1, CUY = .12; // terreno llano: las calles apenas dejan de ser una regla
const DX = y => CUX * Math.sin(y * .15 + .4), DY = x => CUY * Math.sin(x * .115 - .25), ESTE = x => x > 23.9 ? Math.min(x - 23.9, 12.6) * .3 : 0;
const doblar = (x, y) => { const a = x + ens(x, RX) + ESTE(x), b = y + ens(y, EY); return [a + DX(b), b + DY(a)]; };
function deshace(a, rs) { let k = 0; for (const r of rs) k -= ANCHO(r); for (const r of rs) { const A = ANCHO(r), c = r + k + A; if (a < c - .5 - A) return a - k; if (a <= c + .5 + A) return r + (a - c) / (1 + 2 * A); k += 2 * A; } return a - k; }
function plano(u, v) { let a = u, b = v; for (let i = 0; i < 12; i++) { const n = u - DX(b); b = v - DY(a); a = n; } let x = deshace(a, RX); if (x > 23.9) x = x > 40.28 ? x - 3.78 : (x + .3 * 23.9) / 1.3; return [x, deshace(b, EY)]; } // del terreno a la cuadrícula
function marco(x, y, eje, j = 0) { const [X, Y] = doblar(x, y), e = .02, q = eje !== 1 && (() => { const a = X - DX(Y - DY(X)), k = CUY * .115 * Math.cos(a * .115 - .25); return Math.atan(k); })(), s = eje !== 0 && -Math.atan(CUX * .15 * Math.cos((Y - DY(X)) * .15 + .4)), t = (eje === 0 ? q : eje === 1 ? s : (q + s) / 2) + j; return { x, y, X, Y, c: Math.cos(t), s: Math.sin(t) }; } // eje 0: acompaña las calles a lo largo de x; 1: a lo largo de y; sin eje: promedio
for (const h of ['h23', 'h34']) PLACES[h].pil = 1;
// por dónde se entra a cada casa: la gente por la puerta, el auto por la cochera. Si la casa tiene la calle al frente, cada uno sale derecho; si no, pasan por el costado
function accesos() {
  const en1 = (id, x, y) => plano(...enc3(id, x, y));
  for (const id in PLACES) { const b = PLACES[id]; if (b.t !== 'casa') continue; const Y = b.y + b.d, R1 = b.road;
    if (b.k === 'villa') { const s = b.y < TIE, p = s ? en1(id, b.x + b.w * .45, Y + .06) : en1(id, b.x + b.w + .07, b.y + b.d * .5); b.acc = s ? [p, [p[0], TIE], ...SENDA] : [p, [p[0] + .12, p[1]], [p[0] + .12, TIE], ...SENDA]; continue; }
    if (b.x < -11) { const l = Y + .23, q = en1(id, b.x + b.w * .42 + .15, Y + .06), u = en1(id, b.x + b.w - .33, Y - .42), z = en1(id, b.x + b.w - .33, Y + .1); b.gx = z[0]; b.acc = [q, [q[0], l], [CB, l], [CB, 9]]; b.coch = [[z[0], u[1]], [z[0], l], [CB, l], [CB, 9]]; continue; } // salen todas a la calle nueva, y de ahí a la ruta
    const g = b.x + b.w - .33, p = en1(id, b.x + b.w * .42 + .15, Y + .06), a = en1(id, g, Y - .42), z = en1(id, g, Y + .1), libre = R1 > Y && !Object.values(PLACES).some(o => o !== b && o.y > Y - .1 && o.y < R1 && o.x < b.x + b.w && o.x + o.w > b.x), fin = R1 === CAL ? [[11, CAL]] : [];
    b.gx = z[0]; if (libre) { b.acc = [p, [p[0], R1], ...fin]; b.coch = [[z[0], a[1]], [z[0], R1], ...fin]; continue; }
    const l = Y + .23, s = b.x + b.w + .3, q = RX.find(k => Math.abs(k - s) < .62), sale = q ? [[q, l]] : [[s, l], [s, R1], ...fin]; b.acc = [p, [p[0], l], ...sale]; b.coch = [[z[0], a[1]], [z[0], l], ...sale]; }
}
const RIG = {}; for (const id in PLACES) { const b = PLACES[id]; RIG[id] = marco(b.x + b.w / 2, b.y + b.d / 2, undefined, b.t === 'casa' ? ((b.i * 37 % 11) - 5) * (b.k === 'villa' ? .025 : .011) : 0); }
const enc3 = (id, x, y) => { const r = RIG[id], u = x - r.x, v = y - r.y; return [r.X + u * r.c - v * r.s, r.Y + u * r.s + v * r.c]; }; // un punto del lugar, ya girado con él
accesos();

// Recorrido del barco: entra por el lado opuesto a la represa, se arrima de costado al muelle, y recién al irse se separa, gira en el lugar y vuelve por donde vino
const RUTA = (() => {
  const lee = K => { const l = []; for (let i = 0; i < K.length - 1; i++) { const a = K[Math.max(0, i - 1)], b = K[i], d = K[i + 1], e = K[Math.min(K.length - 1, i + 2)]; for (let j = 0; j < 40; j++) { const t = j / 40, f = k => .5 * (2 * b[k] + (d[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * t * t * t); l.push([f(0), f(1)]); } } l.push(K[K.length - 1]); const s = [0]; for (let i = 1; i < l.length; i++) s.push(s[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]));
    const T = s[s.length - 1], en = x => { x = Math.max(0, Math.min(T, x)); let i = 1; while (i < s.length - 1 && s[i] < x) i++; const t = (x - s[i - 1]) / Math.max(1e-6, s[i] - s[i - 1]), p = l[i - 1], q = l[i]; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; }; return k => { const p = en(k * T), m = en(k * T - 1.1), n = en(k * T + 1.1); return [...p, Math.atan2(n[1] - m[1], n[0] - m[0])]; }; };
  const M = [19.9, 23.62], A = 26.1, ida = lee([[70, 28.2], [54, 28.2], [40, 28], [30, 26.6], [24, A], [19.9, A]]), G = 26.85, vuelta = lee([[19.9, G], [25, 27.1], [32, 27.9], [40, 28.2], [54, 28.2], [70, 28.2]]), rumbo = vuelta(0)[2], suave = t => t * t * (3 - 2 * t);
  return u => { if (u < .32) { const t = u / .32, [x, y, a] = ida(1 - Math.pow(1 - t, 1.8)); return [x, y, a, 1 - t]; } if (u < .39) return [M[0], A + (M[1] - A) * suave((u - .32) / .07), Math.PI, 0]; if (u < .52) return [...M, Math.PI, 0]; if (u < .6) return [M[0], M[1] + (G - M[1]) * suave((u - .52) / .08), Math.PI, 0]; if (u < .75) return [M[0], G, Math.PI + (rumbo - Math.PI) * suave((u - .6) / .15), 0]; const t = (u - .75) / .25, [x, y, a] = vuelta(.12 * t + .88 * Math.pow(t, 2.2)); return [x, y, a, Math.min(1, t * 1.5)]; };
})();

// ───── árboles: cada especie tiene su forma y cambia con la estación ─────
const SPECIES = ['fresno', 'fresno', 'jacaranda', 'tipa', 'lapacho', 'pino', 'sauce', 'palmera'];
function leafCol(k, m) { return k === 'jacaranda' ? (m === 10 || m === 11 ? '#8a6fc4' : '#4f8f48') : k === 'lapacho' ? (m === 7 || m === 8 ? '#e07aa6' : '#5b9a45') : k === 'fresno' ? (m >= 4 && m <= 6 ? '#d9a02e' : '#4b9445') : k === 'tipa' ? (m === 10 || m === 11 ? '#a9ad3a' : '#3f8343') : k === 'sauce' ? '#7fae4c' : k === 'pino' ? '#2f6b4b' : '#4a8f4a'; }

// ───── suelo ─────
// río ancho con orilla irregular, muelle de hormigón frente al puerto e islas bajas enfrente
const cl01 = v => Math.max(0, Math.min(1, v)), orilla = x => { const n = 24.75 + .34 * Math.sin(x * .55 + 1) + .2 * Math.sin(x * 1.27) + .1 * Math.sin(x * 2.9) - .2 * Math.max(0, -10 - x) - .1 * Math.max(0, x - 42), q = cl01((x - 16.1) / .35) * cl01((23.9 - x) / .35); return n + (22.95 - n) * q; };
const lejos = x => 39.5 - 7.2 * Math.exp(-(((x + 11.8) / 4.6) ** 2)) + 1.8 * Math.sin(x * .19 + 2) + .9 * Math.sin(x * .53) + .35 * Math.sin(x * 1.4) - .16 * Math.max(0, -10 - x) - .1 * Math.max(0, x - 42);
const ISLAS = [[3, 33.6, 7, 1.7], [-5.6, 31.4, 3, .9], [20.5, 32, 5.4, 1.35], [37, 34, 7, 1.7], [-27, 32.5, 5, 1.6], [11.5, 36.9, 3.4, .7], [52, 31, 5, 1.2]];
const enIsla = (x, y, m = 0) => ISLAS.some(([a, b, u, v]) => ((x - a) / (u + m)) ** 2 + ((y - b) / (v + m)) ** 2 < 1);
const WEST = -7.6, HW = y => (y === 9 ? 73 : y === 14 ? 37.2 : 23.2) - WEST, VY = 23.4;
const lotUse = k => { if (!W) return 'granos'; const n = Math.round(8 * W.r.cam / 100); return k < 8 ? (k < n ? 'vacas' : 'granos') : k < 10 ? 'vacas' : 'huerta'; };
const CO = [4.3, -9, 17.2, 7.1]; // el predio del country: x, y, ancho, fondo
const POSTES = [[24.8, 20.75], [28.66, 20.8], [28.7, 22.6], [31.75, 22.62], [35, 22.66]];
const TREES = [[-.6, 1.2], [-.8, 3], [5.8, .5], [6, 3.3], [10.4, -.25], [10.6, .6], [6, 5], [9.95, 5.05], [6.05, 7.95], [10, 7.9], [7, 5.2], [9.1, 7.7], [8.9, 5.1], [6.9, 7.7], [-1.95, 5.4], [-1.4, 7.6], [-1.2, 15.4], [-1, 17.4], [-1.1, 20.6], [-.8, 22.4], [11.8, .4], [11.8, 3.2], [16.4, .5], [17.3, 3.1], [22.3, 5.2], [16.4, 8.2], [-.3, 5.1, 'lapacho'], [4.2, 7.75, 'lapacho'], [2.8, 8.2, 'lapacho'], [10.4, 13.3], [16.6, 13.2], [22.4, 18], [16.4, 20.2], [16.5, 22.4], [10.9, 21.9], [36.9, 4], [36.9, 1.6], [36.9, 6.6], [27.5, 10.6], [30.9, 10], [33.6, 13], [24.4, 16.2], [30.6, 16], [34.4, 16.4], [36.8, 15.4], [-8.6, 1], [-8.8, 6], [-8.2, 10.6], [-9, 13], [-8.6, 16], [-9.4, 20], [-10, 3], [-5.4, 10.5], [-7, 10.4], [38.6, 11], [40, 7], [41.5, 13], [24.3, 21], [27, 21.4], [36, 19], [38, 17.6]];
TREES.forEach((t, i) => { if (!t[2]) t[2] = (t[0] > 5.5 && t[0] < 10.5 && t[1] > 4.5 && t[1] < 8.2) ? ['jacaranda', 'tipa', 'lapacho', 'palmera'][i % 4] : SPECIES[(i * 5 + 2) % 8] === 'sauce' ? 'fresno' : SPECIES[(i * 5 + 2) % 8]; });
{ // sauces en la ribera, arbolado de las veredas, jacarandás en el cantero de la avenida y montes en las afueras
  let s = 29; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, S3 = [.7, .85, 1, 1.15], lib = (x, y, m = .5) => !Object.values(PLACES).some(b => x > b.x - m && x < b.x + b.w + m + .3 && y > b.y - m && y < b.y + b.d + m) && !LOTS.some(l => x > l.x - .3 && x < l.x + l.w + .3 && y > l.y - .3 && y < l.y + l.d + .3);
  for (let x = -30; x < 70; x += 1.3 + rnd() * 2.6) if ((x < 11 && (x < -12.6 || x > -7)) || x > 27.6) { const y = orilla(x) - .45 - rnd() * .35; if (lib(x, y, .25)) TREES.push([x, y, rnd() < .72 ? 'sauce' : 'fresno', S3[1 + rnd() * 3 | 0]]); }
  for (const [x, l] of [[-6.4, 10], [6.2, 3.6], [12.2, 3.6], [18.2, 3.6], [24.4, 9.6]]) for (let i = 0; i <= l; i += 1.8) TREES.push([x + i, 9, i / 1.8 % 3 === 2 ? 'palmera' : 'jacaranda', .7]);
  const pasa = (x, y) => Object.values(PLACES).some(b => b.acc.some(([p, q]) => Math.abs(p - x) < .4 && Math.abs(q - y) < .8)); for (const y of RY) if (y !== 9) for (let x = -6.8; x < 22.4; x += 1.45) for (const o of [-1, 1].map(s => s * desde(y, corte(y).as + .55))) if (rnd() < .3 && !RX.some(q => Math.abs(q - x) < .9) && !pasa(x, y + o)) TREES.push([x, y + o, ['fresno', 'tipa', 'lapacho'][rnd() * 3 | 0], S3[rnd() * 2 | 0]]); for (const q of RX) for (let y = -.4; y < 21.5; y += 1.45) for (const o of [-1, 1].map(s => s * desde(q, 5.95))) if (rnd() < .22 && !RY.some(k => Math.abs(k - y) < .9) && !(q === 5 && y > 4.5 && y < 7.5) && !pasa(q + o, y)) TREES.push([q + o, y, ['fresno', 'jacaranda', 'lapacho'][rnd() * 3 | 0], S3[rnd() * 2 | 0]]);
  for (let i = 0; i < 70; i++) { const x = -32 + rnd() * 100, y = -22 + rnd() * 44, k = 2 + rnd() * 6 | 0; if (x > -9.5 && x < 38 && y > -1.6) continue; for (let j = 0; j < k; j++) { const u = x + (rnd() - .5) * 2.4, v = y + (rnd() - .5) * 1.8; if (Math.abs(v - 9) < 1 || v > orilla(u) - .7 || (x > 23 && x < 40 && v > -.6 && u < 40) || (u > 3.6 && u < 22.2 && v > -9.7) || !lib(u, v)) continue; TREES.push([u, v, ['fresno', 'tipa', 'pino', 'fresno'][(i + (j > 3)) % 4], S3[rnd() * 4 | 0]]); } }
  for (const [a, b, u, v] of ISLAS) for (let i = 0; i < u * 1.7; i++) { const t = rnd() * 6.28, k = .5 + rnd() * .35; TREES.push([a + Math.cos(t) * u * k, b + Math.sin(t) * v * k, rnd() < .7 ? 'sauce' : 'tipa', S3[rnd() * 3 | 0]]); } for (let i = 0; i < 40; i++) { const x = -36 + rnd() * 100; TREES.push([x, lejos(x) + .5 + rnd() * 3, 'sauce', S3[rnd() * 4 | 0]]); }
}
{ // nada plantado donde se pasa, y el arbolado del country
  for (const [x, y, k] of [[4.8, -8.7], [8.6, -8.7], [12.6, -8.7], [16.6, -8.7], [21, -8.6], [21.1, -6.6], [4.7, -6.2], [4.9, -4.2, 'palmera'], [9.9, -2.4, 'palmera'], [7.4, -2.3], [9.8, -4.2], [12.4, -4.2, 'palmera'], [18.4, -4.2], [19.8, -2.5], [21, -4.2], [20.9, -2.3, 'jacaranda'], [12.9, -2.4], [17.9, -2.5, 'jacaranda'], [28.2, 24.1, 'sauce'], [35.2, 24, 'sauce'], [35.6, 21.9]]) TREES.push([x, y, k || 'pino', k ? .85 : .7]);
  const cerca = (x, y, q, m) => q.some(([a, b], i) => { const z = q[i + 1]; if (!z) return false; const u = z[0] - a, v = z[1] - b, t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1))); return Math.hypot(a + u * t - x, b + v * t - y) < m; }), pisa = (x, y) => Object.values(PLACES).some(b => b.t === 'casa' && ((x > b.x - .15 && x < b.x + b.w + .15 && y > b.y - .05 && y < b.y + b.d + .1) || [b.acc, b.coch].some(q => q && cerca(x, y, q.length > 4 ? q.slice(0, 3) : q.map((z, i) => i === q.length - 1 && b.road !== CAL ? [z[0], z[1] + (z[1] > q[i - 1][1] ? -.3 : z[1] < q[i - 1][1] ? .3 : 0)] : z), .27)))) || cerca(x, y, [[36.2, TIE], ...SENDA], .42) || (y > CAL - .5 && y < CAL + .5 && x > 5 && x < 20.8);
  const libreA = (x, y) => { const q = [[34.6, 14.9], [112, 14.9], [112, 21.9], [34.6, 21.9]].map(z => plano(...enc3('aero', ...z))); return x < q[0][0] || x > q[1][0] || y < Math.min(q[0][1], q[1][1]) || y > Math.max(q[2][1], q[3][1]); }; for (let i = TREES.length; i--;) if (pisa(TREES[i][0], TREES[i][1]) || !libreA(TREES[i][0], TREES[i][1])) TREES.splice(i, 1);
}
const LAMPS = []; for (const x of [6.6, 9.6, 12.4, 15.6, 18.8]) LAMPS.push([x, CAL - desde(CAL, 5.3)]); for (let x = -6.8; x < 10; x += 3.1) LAMPS.push([x, orilla(x) - 1.3]); for (const x of RX) for (const y of RY) LAMPS.push([x + desde(x, 7.15), y + desde(y, corte(y).ac - .25)]); for (const y of RY) for (const x of [8, 14, 20, -2.6]) LAMPS.push([x + .3, y - desde(y, corte(y).as + .5)]);

// ───── caminatas por la grilla de calles ─────
function route(a, b) {
  const A = PLACES[a].acc, B = PLACES[b].acc, s = A[A.length - 1], e = B[B.length - 1], nodes = [s, e]; for (const x of RX) for (const y of RY) nodes.push([x, y]);
  const on = (p, q) => (Math.abs(p[0] - q[0]) < .01 && RX.includes(p[0])) || (Math.abs(p[1] - q[1]) < .01 && RY.includes(p[1])), D = nodes.map(() => 1e9), pr = [], done = []; D[0] = 0;
  for (;;) { let u = -1; D.forEach((d, i) => { if (!done[i] && d < 1e9 && (u < 0 || d < D[u])) u = i; }); if (u < 0 || u === 1) break; done[u] = 1; nodes.forEach((n, v) => { if (v !== u && on(nodes[u], n)) { const d = D[u] + Math.hypot(n[0] - nodes[u][0], n[1] - nodes[u][1]); if (d < D[v]) { D[v] = d; pr[v] = u; } } }); }
  const mid = []; for (let v = 1; v !== undefined; v = pr[v]) mid.unshift(nodes[v]);
  if (PLACES[a].k === 'villa' && PLACES[b].k === 'villa') { const i = A.length - 4, j = B.length - 4; return [...A.slice(0, i + 1), ...B.slice(0, j + 1).reverse()]; }
  return [...A, ...mid.slice(1), ...B.slice(0, -1).reverse()];
}
// ───── autos, camiones y gente a pie: cada uno sigue una curva en metros, y con ese mismo lugar y ese mismo giro se dibuja y se mira si toca a otro ─────
// Los autos son de cada hogar: están en su casa, en la calle con quien maneja, o estacionados donde los dejó.
let garage = {}, cruces = {}, nv = 0; const KOL = h => ['#c8402c', '#eceae3', '#3b5f8a', '#2f3b40', '#d9a02e', '#5a8f7a', '#9aa1a4', '#7a3b4a'][+h.slice(1) * 5 % 8];
const MED = { auto: [4.46, 1.84, 1.3, 1.3], furgon: [5.45, 1.98, 1.8, 1.65], camion: [8.2, 2.45, 3.02, 2.2], colectivo: [11, 2.5, 3.15, 2.55] }; // largo, ancho y a qué distancia del centro van los ejes
const FRENO = 2.2, ENTRA = 8, met = (x, y) => { const q = doblar(x, y); return [q[0] * M6, q[1] * M6]; }, liso = t => (t = cl01(t), t * t * (3 - 2 * t));
const flete = o => { const a = o.at === 'ext' || o.at === 'puerto' ? o.to : o.at, b = o.to; return a === 'gas' || a === 'hidro' ? ['camion', 'cisterna'] : /^(estan|coop|acei|cant)$/.test(a) ? ['camion', 'tolva'] : /^(farm|ropa|tele|pelu|clin|limp|tall|hosp)$/.test(a) || /^(farm|ropa|bar|clin|pelu|hosp)$/.test(b) ? ['furgon'] : ['camion', 'caja']; }; // qué vehículo va según de dónde sale
const deY = y => y === CAL || RY.includes(y);
function tramo(a, b) { // por qué calle va ese tramo. v: 1 si va a lo largo de y; c: sus medidas; t: es de tierra
  if (Math.abs(a[0] - b[0]) < .01) { if (RX.includes(a[0])) return { v: 1, q: a[0], c: Math.min(a[1], b[1]) < -1 ? CORTE.privada : corte(a[0]) }; if (a[0] === CB || a[0] === SENDA[0][0]) return { v: 1, t: 1 }; }
  if (Math.abs(a[1] - b[1]) < .01) { if (deY(a[1])) return { v: 0, q: a[1], c: corte(a[1]) }; if (a[1] === TIE || a[1] === SENDA[1][1]) return { v: 0, t: 1 }; } return null;
}
const NUDOS = []; for (const x of RX) for (const y of RY) NUDOS.push({ k: x + '_' + y, m: met(x, y), r: y === 9 ? 10.6 : 9.8 }); NUDOS.push({ k: 'country', m: met(11, CAL), r: 7 });
function traza(nodos, auto, mano = 1, corre = 0, ini = null, fin = null) { // de la lista de esquinas a la curva: los vehículos por su carril, la gente por la vereda. ini y fin: si sale o llega a un lugar para estacionar
  const N = [nodos[0]]; for (const n of nodos) { const p = N[N.length - 1]; if (Math.hypot(n[0] - p[0], n[1] - p[1]) > .004) N.push(n); } if (N.length < 2) N.push([N[0][0] + .02, N[0][1]]);
  const R = []; for (let i = 0; i + 1 < N.length; i++) { const a = N[i], b = N[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], t = tramo(a, b), m = !t ? 0 : auto ? t.t ? 1 : t.c.ca : mano * ((t.t ? 2 : t.c.pe) + corre), g = Math.sign(m) * (t && !t.t ? desde(t.q, Math.abs(m)) : Math.abs(m) / M6), o = [-d[1] * g, d[0] * g], z = R[R.length - 1]; if (z && z.d[0] * d[0] + z.d[1] * d[1] > .9999 && Math.hypot(z.o[0] - o[0], z.o[1] - o[1]) < .001) { z.b = b; continue; } R.push({ a, b, d, o, t, ca: m }); }
  const V = [{ p: [R[0].a[0] + R[0].o[0], R[0].a[1] + R[0].o[1]] }]; for (let i = 1; i < R.length; i++) { const A = R[i - 1], B = R[i], x = A.d[0] * B.d[1] - A.d[1] * B.d[0], p = [A.b[0] + A.o[0], A.b[1] + A.o[1]], q = [B.a[0] + B.o[0], B.a[1] + B.o[1]]; if (Math.abs(x) < .03) { if (auto && A.d[0] * B.d[0] + A.d[1] * B.d[1] < 0) V.push({ u: 1, p, q, n: B.a, A }); else V.push({ p, T: .3 }, { p: q, T: .3 }); continue; }
    const t = ((q[0] - p[0]) * B.d[1] - (q[1] - p[1]) * B.d[0]) / x, ca = A.t && B.t; V.push({ p: [p[0] + A.d[0] * t, p[1] + A.d[1] * t], T: !auto ? .6 : !ca ? A.t || B.t ? 4.5 : 3 : A.t.t || B.t.t || A.t.c === CORTE.privada && B.t.c === CORTE.privada ? 4 : 6.7, ma: auto && !ca }); }
  { const z = R[R.length - 1]; V.push({ p: [z.b[0] + z.o[0], z.b[1] + z.o[1]] }); }
  const P = [], ma = [], paso = auto ? 1.2 : 5, pone = q => { const z = P[P.length - 1]; if (!z || Math.hypot(q[0] - z[0], q[1] - z[1]) > .02) P.push(q); }; for (const v of V) { v.m = met(...v.p); if (v.u) { const n = met(...v.n), d = [v.A.d[0], v.A.d[1]], r = [-d[1], d[0]], w = 4.7, c = v.A.ca, L = 10; v.pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8, k = c + (w - c) * liso(t); v.pts.push([n[0] + r[0] * k - d[0] * L * (1 - t), n[1] + r[1] * k - d[1] * L * (1 - t)]); } for (let i = 1; i < 14; i++) { const a = i / 14 * Math.PI; v.pts.push([n[0] + r[0] * w * Math.cos(a) + d[0] * w * Math.sin(a), n[1] + r[1] * w * Math.cos(a) + d[1] * w * Math.sin(a)]); } for (let i = 8; i >= 0; i--) { const t = i / 8, k = c + (w - c) * liso(t); v.pts.push([n[0] - r[0] * k - d[0] * L * (1 - t), n[1] - r[1] * k - d[1] * L * (1 - t)]); } } }
  const ent = v => v.u ? v.pts[0] : v.m, sal = v => v.u ? v.pts[v.pts.length - 1] : v.m, nl = V.length - 1; const largo = V.slice(1).map((v, i) => { const a = sal(V[i]), b = ent(v); return Math.hypot(b[0] - a[0], b[1] - a[1]); });
  pone(V[0].m); for (let i = 1; i <= nl; i++) { const v = V[i], w = V[i - 1], a = sal(w), b = ent(v), l = largo[i - 1] || 1e-6, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], T1 = i === nl || v.u ? 0 : Math.min(v.T, l * (i === 1 ? .95 : .48), largo[i] * (i === nl - 1 ? .95 : .48)), T0 = w.T1 || 0, g0 = w.u ? null : w.p, k = Math.max(1, Math.ceil(l / paso));
    for (let j = 1; j < k; j++) { const t = j / k; if (t * l <= T0 + .05 || t * l >= l - T1 - .05) continue; pone(g0 && !v.u ? met(w.p[0] + (v.p[0] - w.p[0]) * t, w.p[1] + (v.p[1] - w.p[1]) * t) : [a[0] + u[0] * l * t, a[1] + u[1] * l * t]); }
    if (v.u) { const s = P.length; v.pts.forEach(pone); ma.push([s, P.length - 1]); } else if (i === nl) pone(b); else { v.T1 = T1; const c = V[i + 1], e = ent(c), le = largo[i] || 1e-6, z = [(e[0] - b[0]) / le, (e[1] - b[1]) / le], p0 = [b[0] - u[0] * T1, b[1] - u[1] * T1], p3 = [b[0] + z[0] * T1, b[1] + z[1] * T1], K = .5523, n = auto ? 12 : 3, s = P.length; for (let j = 0; j <= n; j++) { const t = j / n, f = 1 - t, A = f * f * f, B = 3 * f * f * t, C = 3 * f * t * t, D = t * t * t; pone([0, 1].map(h => A * p0[h] + B * (p0[h] + u[h] * T1 * K) + C * (p3[h] - z[h] * T1 * K) + D * p3[h])); } if (v.ma) ma.push([s, P.length - 1]); } }
  const mide = () => { const s = [0]; for (let i = 1; i < P.length; i++) s.push(s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return s; }; let s = mide(); const L0 = s[s.length - 1], tg = i => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / m, (b[1] - a[1]) / m]; };
  if (ini || fin) { const n = P.map((_, i) => tg(i)), z0 = ini ? corte(ini.q) : null, z1 = fin ? corte(fin.q) : null; P.forEach((p, i) => { let k = 0; if (ini) k += (z0.es - z0.ca) * (1 - liso(s[i] / ENTRA)); if (fin) k += (z1.es - z1.ca) * (1 - liso((L0 - s[i]) / ENTRA)); if (k) { p[0] -= n[i][1] * k; p[1] += n[i][0] * k; } }); s = mide(); }
  const tr = { p: P, s, L: s[s.length - 1] }; if (!auto) return tr;
  tr.ma = ma.map(([a, b]) => [s[a] - 4, s[b] + 2]); if (ini) tr.ma.push([0, ENTRA + 1]); if (fin) tr.ma.push([tr.L - ENTRA - 3, tr.L]); tr.v = P.map((p, i) => { if (!i || i === P.length - 1) return 9; const a = tg(i - 1), b = tg(Math.min(P.length - 1, i + 1)), g = Math.abs(Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1])) / Math.max(.3, s[Math.min(P.length - 1, i + 1)] - s[i - 1]); return Math.max(2, Math.sqrt(1.9 / Math.max(.02, g))); });
  tr.cr = []; for (const c of NUDOS) { let z = null; P.forEach((p, i) => { if (Math.hypot(p[0] - c.m[0], p[1] - c.m[1]) < c.r) { if (!z) { z = { k: c.k, a: s[i], b: s[i] }; tr.cr.push(z); } z.b = s[i]; } else z = null; }); } tr.cr.sort((a, b) => a.a - b.a); return tr;
}
function en(tr, x) { // el punto de la curva a esa distancia; antes y después de las puntas sigue derecho
  const { p, s } = tr, n = p.length - 1; let a = 0, b = n; if (x <= 0) b = 1; else if (x >= tr.L) a = n - 1; else while (b - a > 1) { const m = a + b >> 1; s[m] <= x ? a = m : b = m; } const k = (x - s[a]) / Math.max(1e-6, s[b] - s[a]); return [p[a][0] + (p[b][0] - p[a][0]) * k, p[a][1] + (p[b][1] - p[a][1]) * k];
}
const tipoDe = o => o.car ? 'auto' : o.bus ? 'colectivo' : o.tipo || 'camion', caja3 = (x, y, r, L, A) => ({ x, y, c: Math.cos(r), s: Math.sin(r), r, L: L / 2, A: A / 2 });
function caja(o, s = o.s) { const m = MED[tipoDe(o)], f = en(o.tr, s + m[2]), t = en(o.tr, s - m[3]), k = m[3] / (m[2] + m[3]); return caja3(t[0] + (f[0] - t[0]) * k, t[1] + (f[1] - t[1]) * k, Math.atan2(f[1] - t[1], f[0] - t[0]), m[0], m[1]); } // los dos ejes van sobre la curva, como un auto de verdad
function tapa(a, b, m = 0) { // ¿se tocan? m: cuánto aire se les pide
  const x = b.x - a.x, y = b.y - a.y, h = a.L + a.A + b.L + b.A + m; if (x > h || x < -h || y > h || y < -h) return false; const c = Math.abs(a.c * b.c + a.s * b.s), s = Math.abs(a.c * b.s - a.s * b.c);
  return Math.abs(x * a.c + y * a.s) < a.L + b.L * c + b.A * s + m && Math.abs(y * a.c - x * a.s) < a.A + b.L * s + b.A * c + m && Math.abs(x * b.c + y * b.s) < b.L + a.L * c + a.A * s + m && Math.abs(y * b.c - x * b.s) < b.A + a.L * s + a.A * c + m;
}
const pie = (X, Y) => ({ x: X, y: Y, c: 1, s: 0, L: .25, A: .25 }), CANT = [34.4, -6.4]; // dónde se puede pegar la vuelta en la avenida, después de las puntas del cantero
const LUG = {}; let SITIOS = null; // todos los lugares junto al cordón donde se puede estacionar. d: para qué lado queda mirando; v: 1 si la calle va a lo largo de y; q: qué calle; s: de qué lado; u: a qué altura
function sitios() {
  if (SITIOS) return SITIOS; SITIOS = []; const E = []; for (const k in PLACES) { const b = PLACES[k], A = b.coch || (b.t === 'casa' ? null : b.acc); if (!A || A.length < 2) continue; const z = A.findIndex((n, i) => i && tramoDe(n)); if (z > 0) E.push([A[z - 1], A[z]]); }
  for (const v of [0, 1]) for (const q of v ? RX : RY) for (const s of [1, -1]) { const d = v ? -s : s, K = v ? RY : RX; for (let i = 0; i < 3; i++) for (let u = K[i] + (d > 0 ? 1.8 : 1.4); u <= K[i + 1] - (d > 0 ? 1.4 : 1.8) + .001; u += .1) { if (E.some(([w, z]) => Math.abs(z[v ? 0 : 1] - q) < .01 && Math.sign(w[v ? 0 : 1] - q) === s && Math.abs(z[v ? 1 : 0] - u) < 1)) continue; const o = s * desde(q, corte(q).es); SITIOS.push({ v, q, s, d, u, x: v ? q + o : u, y: v ? u : q + o }); } }
  return SITIOS;
}
function sitios3() { // las rayas que separan un lugar de otro, por cuadra y por lado de la calle
  const o = {}; for (const l of sitios()) { const i = (l.v ? RY : RX).findIndex(k => k > l.u), k = [l.v, l.q, l.s, i].join(), z = o[k] = o[k] || { v: l.v, q: l.q, s: l.s, u: [], n: [] }; z.n.push(l.u); } for (const k in o) { const z = o[k]; z.n.sort((a, b) => a - b); let a = z.n[0], p = a; const fin = b => { const L = b - a + .95, n = Math.max(1, Math.floor(L / .95)); for (let i = 0; i <= n; i++) z.u.push(a - .475 + L * i / n); }; for (const u of z.n) { if (u - p > .15) { fin(p); a = u; } p = u; } fin(p); } return Object.values(o);
}
const tramoDe = n => RX.some(q => Math.abs(q - n[0]) < .01) || RY.some(q => Math.abs(q - n[1]) < .01);
function lugares(id) { if (LUG[id]) return LUG[id]; const A = PLACES[id].acc, e = A[A.length - 1], p = A[0], f = l => Math.abs(l.x - e[0]) + Math.abs(l.y - e[1]) + .4 * Math.hypot(l.x - p[0], l.y - p[1]); return LUG[id] = sitios().filter(l => Math.abs(l.x - e[0]) + Math.abs(l.y - e[1]) < 6).sort((a, b) => f(a) - f(b)); }
const vecino = (a, b) => a.v === b.v && a.q === b.q && a.s === b.s && Math.abs(a.u - b.u) < 1.9, hueco = (id, h) => lugares(id).find(l => !Object.keys(garage).some(k => k !== h && [garage[k].slot, garage[k].res].some(z => z && z.x !== undefined && vecino(z, l))));
const quieto = z => { const m = marco(z.x, z.y, z.v), r = Math.atan2(m.s, m.c) + (z.v ? Math.PI / 2 : 0) + (z.d < 0 ? Math.PI : 0); return caja3(m.X * M6, m.Y * M6, r, MED.auto[0], MED.auto[1]); };
function parked(h) { // dónde está estacionado el auto de esa casa, en metros. En su cochera no se ve
  const G = garage[h] || { at: h }, b = PLACES[h]; if (G.on || !b) return null; if (G.at !== h && G.slot) return G.slot.b || (G.slot.b = quieto(G.slot)); if (b.k !== 'villa') return null; const m = RIG[h], [X, Y] = enc3(h, b.x + .56, b.y < TIE ? b.y + b.d + .29 : b.y - .25); return caja3(X * M6, Y * M6, Math.atan2(m.s, m.c), MED.auto[0], MED.auto[1]);
}
function calles(s, e, da, db, vuelta) { // el camino más corto por la grilla, sin dar la vuelta en el lugar; da y db: en qué sentido se sale y se llega (0: cualquiera), porque el cantero no se cruza
  const nodes = [s, e, ...CANT.map(x => [x, 9])]; for (const x of RX) for (const y of RY) nodes.push([x, y]); const D = {}, pr = {}, ya = {}, on = (p, q) => (Math.abs(p[0] - q[0]) < .01 && RX.includes(p[0])) || (Math.abs(p[1] - q[1]) < .01 && RY.includes(p[1])), sen = (p, q) => Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1]) ? q[0] > p[0] ? 1 : 3 : q[1] > p[1] ? 2 : 4, sg = g => g < 3 ? 1 : -1; D['0_0'] = 0; if (Math.hypot(s[0] - e[0], s[1] - e[1]) < .01) return { l: 0, mid: [s] };
  for (;;) { let u = null; for (const k in D) if (!ya[k] && (u === null || D[k] < D[u])) u = k; if (u === null) return null; ya[u] = 1; const [i, g0] = u.split('_').map(Number); if (i === 1) { const mid = []; for (let k = u; k; k = pr[k]) mid.unshift(nodes[+k.split('_')[0]]); return { l: D[u], mid }; }
    nodes.forEach((n, v) => { if (v === i || !v || !on(nodes[i], n) || Math.hypot(n[0] - nodes[i][0], n[1] - nodes[i][1]) < .01) return; const g = sen(nodes[i], n); if (g0 && Math.abs(g - g0) === 2 && !vuelta && !(i > 1 && i < 4)) return; if ((i === 0 && da && sg(g) !== da) || (v === 1 && db && sg(g) !== db)) return; const d = D[u] + Math.hypot(n[0] - nodes[i][0], n[1] - nodes[i][1]) + (g0 && g !== g0 ? .3 : 0) + (i > 1 && i < 4 ? 1 : 0), k = v + '_' + g; if (D[k] === undefined || d < D[k]) { D[k] = d; pr[k] = u; } }); }
}
function viaje(a, b, h, slot) { // recorrido de un vehículo, desde donde está parado hasta donde va a quedar
  const ac = (id, sl) => { if (sl) return { d: sl.d, q: [sl.v ? [sl.q, sl.u] : [sl.u, sl.q]] }; const B = PLACES[id], q = id === h && B.coch ? B.coch : B.acc, e = q[q.length - 1], p = q[q.length - 2] || e; return { d: e[1] === 9 && Math.abs(e[0] - p[0]) < .6 ? Math.sign(p[1] - 9) : 0, q }; }, sa = a === h ? null : (garage[h] || {}).slot, z = ac(a, sa), w = ac(b, slot), A = z.q, B = w.q, s = A[A.length - 1], e = B[B.length - 1], r = calles(s, e, z.d, w.d) || (sa || slot ? null : calles(s, e, 0, 0) || calles(s, e, 0, 0, 1)); if (!r) return null;
  return { path: [...A, ...r.mid.slice(1), ...B.slice(0, -1).reverse()], ini: sa || null, fin: slot || null };
}
let VE = [], PI = [], ES = []; // vehículos, gente a pie y autos estacionados de este cuadro
const rueda = o => !!o.path && !o.hold && !(o.fade < 1) && (!!o.car || !o.p), PASOF = 1.1, cercaDe = (a, b, d) => Math.abs(a.x - b.x) < d && Math.abs(a.y - b.y) < d;
function futuro(o, D) { const l = []; for (let k = 1; k * PASOF <= D && o.s + (k - 1) * PASOF < o.tr.L; k++) { const s = Math.min(o.tr.L, o.s + k * PASOF); l.push({ d: k * PASOF, b: caja(o, s) }); } return l; } // por dónde va a pasar su carrocería en los próximos metros
const enGiro = o => o.tr.ma.some(([a, b]) => o.s + 9 > a && o.s < b);
function traffic(dt) { // cada conductor mira por dónde va a pasar su auto: frena por lo que está ahí y le da el paso a quien ya viene por su calle
  const T = walkers.filter(o => o.car && o.path).concat(trucks.filter(o => o.path)); ES = []; for (const h in garage) if (garage[h].at !== h && garage[h].slot && !garage[h].on) ES.push({ h, b: parked(h) }); PI = walkers.concat(foras).filter(o => !o.car && o.path && o.X !== undefined && !o.hold); for (const o of PI) o.b = pie(o.X, o.Y);
  VE = T.filter(rueda); const prep = o => { o.b = caja(o); o.m = enGiro(o); o.fu = futuro(o, o.sp * o.sp / 2 / FRENO + o.sp * .5 + 7); o.pri = (o.m ? 0 : 2) + (o.quieto > 5 ? 1 : 0) + 1 / (2 + o.nv); }; for (const o of VE) prep(o);
  for (const k in cruces) { const c = cruces[k]; if (!VE.includes(c.o) || c.o.tr !== c.tr || c.o.s - c.o.b.L > c.z.b) delete cruces[k]; }
  for (const o of T) if (o.hold) { o.hold += dt; const lleno = VE.length >= 12 || (!o.car && VE.filter(w => !w.car).length >= 4); if (lleno) { o.hold = Math.min(o.hold, 12); continue; } o.s = 0; o.sp = 0; o.b = caja(o); const fu = [{ d: 0, b: o.b }, ...futuro(o, 13)], z = o.tr.cr.find(z => z.a < o.b.L + 1.5), mio = e => o.p && e.h === o.p.h;
    if ((z && cruces[z.k]) || fu.some(f => VE.some(w => tapa(f.b, w.b, .4) || w.fu.some(g => tapa(f.b, g.b, .3))) || ES.some(e => !mio(e) && tapa(f.b, e.b, .05)) || (f.d < 5 && PI.some(w => tapa(f.b, w.b, .3))))) continue; o.hold = 0; o.quieto = 0; o.nv = ++nv; if (z) cruces[z.k] = { o, z, tr: o.tr }; prep(o); VE.push(o); if (o.car) garage[o.p.h].on = o.id; }
  for (const o of VE) {
    const L = o.b.L, tr = o.tr, want = o === hoverP ? 0 : o.car ? 6.6 : 5.8; let lim = Math.min(want, Math.sqrt(2 * 1.6 * Math.max(0, tr.L - o.s)) + .35), por = null; const frena = (d, q) => { const v = Math.sqrt(2 * FRENO * Math.max(0, d)); if (v < lim) { lim = v; por = q; } };
    for (let i = 0; i < tr.s.length; i++) { const d = tr.s[i] - o.s; if (d < -1) continue; if (d > 14) break; lim = Math.min(lim, Math.sqrt(tr.v[i] ** 2 + 2 * FRENO * Math.max(0, d))); }
    for (const z of tr.cr) { const c = cruces[z.k]; if (o.s - L > z.b || (c && c.o === o)) continue; const d = z.a - o.s - L; if (d > o.sp * o.sp / 2 / FRENO + 4) break; const s1 = Math.min(tr.L, z.b + L + .5), sale = caja(o, s1), lleno = VE.some(w => w !== o && w.sp < .6 && tapa(sale, w.b, .8)); if (!c && !lleno) cruces[z.k] = { o, z, tr }; else if (d > -1.5) frena(d - .3, c ? c.o : null); break; } // en cada esquina pasa uno por vez, y entra solo si tiene lugar para salir
    const G = (l, m, f) => { for (const w of l) { if (w === o || (w.h && o.p && w.h === o.p.h) || !cercaDe(w.b, o.b, 34) || tapa(o.b, w.b, .02)) continue; const j = l === PI && tapa(w.b, o.b, m) ? .06 : m, k = o.fu.find(z => tapa(z.b, w.b, j)); if (k) f(k.d - PASOF, w); } }; G(VE, .3, (d, w) => frena(d - .9, w)); G(ES, .05, (d, w) => frena(d - .4, w)); G(PI, .35, (d, w) => frena(d - .5, w));
    for (const w of VE) if (w !== o && w.pri > o.pri && w.por !== o && cercaDe(w.b, o.b, 40) && w.sp + w.fu.length > 0) { const D = w.sp * 2.4 + 3, fu = w.fu.filter(z => z.d <= D); if (fu.some(z => tapa(z.b, o.b, .1))) continue; const k = o.fu.find(z => fu.some(y => tapa(z.b, y.b, .25))); if (k) frena(k.d - PASOF - .6, w); }
    o.por = por; o.sp = Math.max(0, o.sp + Math.max(-7 * dt, Math.min(1.9 * dt, lim - o.sp))); if (o.sp < .06 && !hoverP) o.quieto = (o.quieto || 0) + dt; else if (o.sp > .5) o.quieto = 0; o.pide = !!(por && por.L === undefined && por.p && !por.car && o.quieto > 2); if (o.quieto > 40) { o.fade = .99; } // si quedó trabado, termina el viaje sin atravesar a nadie
  }
  for (const h in garage) { const G = garage[h], w = walkers.find(o => o.id === (G.on || G.by)), z = G.res && walkers.find(o => o.id === G.pide); if (G.res && !(z && z.car && z.path)) G.res = null; if (G.on ? !(w && w.car && w.path) : G.at !== h && !(z && z.car && z.path) && (!w || w.p.h !== h || w.at === h)) garage[h] = { at: h }; }
}
const largoDe = p => { let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l; };
function aPie(path, id) { const c = (id * 7 % 5 - 2) * .24, a = traza(path, 0, 1, c), b = traza(path, 0, -1, c); return Math.abs(a.L - b.L) < 1 ? id % 2 ? a : b : a.L < b.L ? a : b; } // por la vereda que le quede mejor
function parte(o, path, tr) { const [X, Y] = en(tr, 0); Object.assign(o, { path, tr, s: 0, X, Y, r: 0, lt: 0, cede: 0, lad: 0, esp: 0, fade: 1, quieto: 0, sp: 0, pos: path[0] }); }
function go(o, to) { // sale caminando o, si queda lejos y el auto está ahí, manejando
  o.car = null; o.hold = 0; let r = null;
  if (o.p) { const path = route(o.at, to), l = largoDe(path), h = o.p.h, G = garage[h] || (garage[h] = { at: h }), z = to === h ? null : hueco(to, h); if (o.p.age >= 18 && !G.on && !G.res && G.at === o.at && W.a[h] && Motor.runs(W.a[h]) && (l > 7 || (G.at !== h && G.by === o.id)) && (z || to === h)) { r = viaje(o.at, to, h, z); if (r) { o.car = KOL(h); o.hold = .01; G.res = z || { v: 9 }; G.pide = o.id; } } if (!r) parte(o, path, aPie(path, o.id)); }
  else { r = viaje(o.at, to); o.to = to; if (!o.bus) [o.tipo, o.carga] = flete(o); o.hold = .01; } if (r) parte(o, r.path, traza(r.path, 1, 1, 0, r.ini, r.fin)); o.to = to;
}
const busy = () => !still && (walkers.some(o => o.err && o.err.s) || trucks.some(o => o.s)); // en pausa, quien salió por la última transacción termina su viaje
const viene = (b, p) => VE.some(w => cercaDe(w.b, b, 16) && w.fu.some(f => f.d <= w.sp * 1.3 + (w.pide ? 7 : .3) && tapa(f.b, b, .55)) && !(p && w.fu.some(f => f.d <= w.sp * 1.3 + (w.pide ? 7 : .3) && tapa(f.b, p, .5)))), leja = (w, b, b0) => (w.x - b.x) ** 2 + (w.y - b.y) ** 2 > (w.x - b0.x) ** 2 + (w.y - b0.y) ** 2, pega = (w, b, b0) => tapa(w, b, .03) && !(tapa(w, b0, .03) && leja(w, b, b0)), ocupa = (b, b0) => VE.some(w => pega(w.b, b, b0)) || ES.some(w => pega(w.b, b, b0)), encima = b => VE.some(w => tapa(w.b, b, -.1)) || ES.some(w => tapa(w.b, b, -.1)); // pega: ese paso lo haría tocar a otro, salvo que se esté apartando
const bordea = (o, q) => { const w = [...VE, ...ES].find(w => tapa(w.b, q.b, .03)); if (!w) return 1; const nx = -Math.sin(o.r), ny = Math.cos(o.r), k = (w.b.x - o.X) * nx + (w.b.y - o.Y) * ny; return k > 0 ? -1 : 1; }; // por el lado en que el auto termina antes
const llega = o => { if (o.p && o.car) [o.X, o.Y] = met(...PLACES[o.to].acc[0]); o.path = null; o.at = o.to; return true; };
function avanza(o, d, dt) { // un paso de d metros, solo si el lugar está libre; devuelve true cuando llegó
  if (o.hold) { if (o.hold > 25) { o.hold = 0; o.car = null; o.path = null; if (o.p) { const G = garage[o.p.h]; if (G) G.res = null; o.wait = 6; return false; } return true; } return false; } if (o.fade < 1) { o.fade -= dt * 1.6; if (o.fade > 0) return false; o.fade = 1; return llega(o); }
  if (!o.p || o.car) { const s = Math.min(o.tr.L, o.s + d), b = caja(o, s), b0 = o.b || b, mal = w => w !== o && pega(w.b, b, b0) && !tapa(b0, w.b, -.1); if (VE.some(mal) || PI.some(mal) || ES.some(w => !(o.p && w.h === o.p.h) && mal(w))) { o.sp = 0; return false; } o.s = s; o.b = b; o.X = b.x; o.Y = b.y; o.r = b.r; o.pos = plano(b.x / M6, b.y / M6); return s >= o.tr.L - .05 ? llega(o) : false; }
  const pon = (s, lt) => { const a = en(o.tr, s), z = en(o.tr, s + .4), m = Math.hypot(z[0] - a[0], z[1] - a[1]) || 1, u = [(z[0] - a[0]) / m, (z[1] - a[1]) / m]; return { s, lt, r: Math.atan2(u[1], u[0]), b: pie(a[0] - u[1] * lt, a[1] + u[0] * lt) }; }, va = q => { o.s = q.s; o.lt = q.lt; o.r = q.r; o.X = q.b.x; o.Y = q.b.y; o.b = q.b; o.pos = plano(q.b.x / M6, q.b.y / M6); }, s = Math.min(o.tr.L, o.s + d), p0 = pie(o.X, o.Y), ya = encima(p0);
  let q = pon(s, o.lt ? Math.sign(o.lt) * Math.max(0, Math.abs(o.lt) - d * .6) : 0); if (o.lt && ocupa(q.b, p0)) q = pon(s, o.lt); if (!ya && ocupa(q.b, p0)) { // rodea el auto que tiene adelante
    if ((o.cede += dt) > .3) { if (!o.lad) o.lad = bordea(o, q); const z = pon(o.s, o.lt + o.lad * d); if (ocupa(z.b, p0) || Math.abs(z.lt) > 9) o.lad = -o.lad; else va(z); } return false; }
  if (!ya && viene(q.b, p0) && (o.esp += dt) < (o.to === 'igl' ? 4 : 12)) return false; if (o.esp && !viene(q.b, null)) o.esp = 0; o.cede = Math.max(0, o.cede - dt * .5); if (!o.cede) o.lad = 0; va(q); return s >= o.tr.L - .02 ? llega(o) : false;
}
const CLOTH = ['#d8402c', '#257de0', '#f2a600', '#6a4ce2', '#00a888', '#e24d8b', '#f4f1e8', '#24454b', '#f47230', '#8c5a2b'];
const born = p => ({ id: p.id, p, at: p.h, wait: Math.random() * 9, pos: null, c: CLOTH[(p.id * 7 + 3) % 10] });
function people() { walkers = W.p.map(born); garage = {}; cruces = {}; VE = []; PI = []; ES = []; }
function census() { // altas, bajas y mudanzas: cada caminante sigue a su persona por id
  const m = new Map(W.p.map(p => [p.id, p])); if (walkers.length === m.size && walkers.every(o => m.get(o.id) === o.p)) return; const k = new Set(); walkers = walkers.filter(o => { const p = m.get(o.id); if (!p) return false; o.p = p; k.add(o.id); return true; }); for (const p of W.p) if (!k.has(p.id)) walkers.push(born(p));
}
let hora = 12; // el reloj del pueblo, de 0 a 24
const turno = (o, l, k = 0) => l[(o.id + W.day + k) % l.length]; // cada uno va alternando sus lugares de siempre, de un día para el otro
function next(o) { // lo mismo que en las cuentas: donde la ley manda cerrar no va nadie, y los proyectos de cada uno se ven en la calle
  const p = o.p, home = p.h, z = rumbo(o), d = z !== home && W.a[z] && Motor.cerrado(W, z) ? home : z, C = Motor.calW(W, Math.max(1, W.day)), h = hora, en = (x, y) => h >= x + o.id * 7 % 17 * .11 && h < y + o.id * 5 % 13 * .13; if (d !== home && d !== 'plaza') return d; if (p.sick || p.age < 14 || o.err || o.bag || (p.tx && p.tx.at) || p.job === 'igl') return d;
  const u = W.acts && W.acts[0]; if (u && u.on && W.day - u.d <= 1 && p.age > 17 && o.id % 5 === W.day % 5 && en(9, 18.5) && PLACES.cong) return 'cong'; // cuando se sanciona una ley, parte del pueblo va a escuchar
  if (!C.hab || !p.pl || d !== home) return d; if (p.pl.k === 'estudiar' && !C.rec && p.age > 17 && en(18.4, 20.8)) return 'esc'; const e = p.pl.e; if (p.pl.k === 'trabajo' && W.a[e] && W.a[e].op > 0 && PLACES[e] && !Motor.cerrado(W, e) && en(16.2, 17.2)) return e; return d;
}
const MISA = 11; // los domingos y las fiestas de guardar a las once, y dura una hora
const deFamilia = () => W.r.fie > 0 && Motor.fiestaDe(W.day).some(f => f === 'nav' || f === 'pas' || f === 'ano'); let ANF = {};
function anfitrion(h) { // en las fiestas grandes los parientes comen juntos: recibe siempre la misma casa
  if (ANF.d !== W.day) ANF = { d: W.day }; if (ANF[h]) return ANF[h]; ANF[h] = h; const k = Motor.ties(W, h).filter(z => z.kin && z.h < h && PLACES[z.h] && W.a[z.h].np && !W.p.some(p => p.h === z.h && p.away)).map(z => z.h).sort().find(z => anfitrion(z) === z); return ANF[h] = k || h;
}
const segHora = () => 21; // cuántos segundos dura una hora del pueblo
function apuro(o) { // quien vive lejos camina más ligero para no llegar tarde
  if (o.to !== 'igl') return o.p.fe === 2 && o.to === o.p.h && (hora > 19 ? Motor.deMisa(W.day + 1) : hora < MISA && Motor.deMisa(W.day)) ? 1.8 : 1; if (hora >= MISA) return 1; const l = (o.tr.L - o.s) / M6, t = Math.max(.5, (MISA - .3 - hora) * segHora()); return Math.max(1, Math.min(2.2, l / PASO / t));
}
function saleMisa(o) { // cada uno sale según lo que tarda en llegar desde donde está
  if (o.at === 'igl' || (o.p.fe === 2 && o.at !== o.p.h && hora > 4)) return 0; if (!o.mi || o.mi[0] !== o.at) { o.mi = [o.at, aPie(route(o.at, 'igl'), o.id).L / M6]; } return Math.max(5.6, MISA - .6 - o.id % 5 * .05 - o.mi[1] / PASO / segHora());
}
function rumbo(o) { // dónde tiene que estar a esta hora: trabajo o escuela, los mandados y la casa. Sin sorpresas
  const p = o.p, home = p.h, a = W.a[home], C = Motor.calW(W, Math.max(1, W.day)), h = hora, en = (x, y) => h >= x + o.id * 7 % 17 * .11 && h < y + o.id * 5 % 13 * .13; if (o.at === home && !o.err) o.bag = 0; if (p.tx && p.tx.at) return en(9, 13) ? p.tx.at : home; if (p.sick || p.age < 4) return home;
  const w = p.job && Motor.place(p), va = C.hab && w && p.vac !== 1 && !p.leave && en(7.2, 16); if (p.job === 'igl') return (Motor.deMisa(W.day) ? h >= 8 && h < 13 : en(8, 13)) || en(17, 19) ? 'igl' : home; if (va) return w; if (p.fe && h < 12 && Motor.deMisa(W.day)) return h >= saleMisa(o) ? 'igl' : home; if (o.err) return o.err.to; if (o.bag && o.at !== home) return home; // los mandados, a la salida
  if (p.fe === 2 && h > 19 && Motor.deMisa(W.day + 1)) return home; // la víspera de misa vuelven temprano
  if (en(12.6, 18) && deFamilia()) { const g = anfitrion(home); if (g !== home) return g; } if ((C.wd === 5 || C.wd === 6) && p.t === 'activo' && p.age > 17 && en(20.3, 22.8)) return turno(o, ['bar', home, home, 'plaza', home]); if (!C.hab) return en(15, 18) ? turno(o, ['plaza', home, 'plaza', 'bar']) : home;
  if (p.t === 'menor') return !C.rec && p.age > 4 && en(7.2, 12.5) ? 'esc' : en(16, 18.5) ? turno(o, ['plaza', home]) : home; if (p.t === 'jubilado') return en(9.5, 11.5) ? turno(o, ['plaza', 'farm', p.fe ? 'igl' : 'plaza', 'super']) : en(16, 18) ? turno(o, ['plaza', home], 1) : home;
  if (p.t === 'inactivo') return en(9.5, 11.5) ? turno(o, ['super', 'esc', 'plaza', home]) : home; if (p.t === 'activo' && !p.job && en(8.5, 13)) { const l = Object.keys(W.a).filter(f => W.a[f].op && PLACES[f]); return turno(o, l.length ? [...l, 'gob'] : ['gob', 'plaza']); } return home; // quien busca trabajo recorre los lugares que toman gente
}

// ───── aeropuerto: todo sale de un pago. «Turistas» trae un avión con gente de afuera, que va al hotel y vuelve; «Pasajes» lleva a la familia que viaja, y a la vuelta la trae ─────
// Las posiciones de los aviones van en el marco de la terminal (RIG.aero). La pista es de a uno: los demás esperan su turno.
let aviones = [], pista = null, viajes = [], foras = [], diaV = -1, tDia = -99, nForas = 0; // foras: visitantes, son solo dibujo y no están en W.p
const YP = 16.9, PUESTO = { A: [37.4, 20.2], B: [37.4, 17.2] }, enAero = (x, y) => plano(...enc3('aero', x, y));
const pistaA = s => { const [x, y] = PUESTO[s]; return [[x - .8, y + .3], [x - 1.7, y + .3], [x - 2.1, 18.76], [30.35, 18.76]].map(q => enAero(...q)); }; // de la puerta del avión al costado de la terminal
function limpiaAero() { // al cargar un pueblo o al pasar un mes de golpe: nadie en camino y un avión esperando
  for (const g of viajes) if (g.k === 'fam') for (const o of g.l) { o.vj = null; o.path = null; o.car = null; o.hold = 0; o.at = o.p.h; o.stay = 0; } trucks = trucks.filter(o => !viajes.some(g => g.m === o)); viajes = []; foras = []; pista = null; aviones = [{ s: 'A', f: 'pie', x: PUESTO.A[0], y: PUESTO.A[1], z: 0, a: Math.PI, al: 1 }];
}
const suave = k => k * k * (3 - 2 * k);
function maniobra(av, llega) { // los tramos de un aterrizaje o un despegue: [segundos, dónde está]. Baja del lado del campo y sale para el mismo lado, así nunca pasa por encima de la terminal
  const [xs, ys] = PUESTO[av.s], V = 7, G = 1.2, S = Math.PI, XT = 41.6, R = 1.2, set = (x, y, z, a, inc = 0, al = 1) => Object.assign(av, { x, y, z, a, inc, al }), recta = (x0, y0, x1, y1, a) => [Math.hypot(x1 - x0, y1 - y0) / G + .05, k => set(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, 0, a)], ida = [], cu = R * S / 2 / G; av.t = 0;
  if (av.s === 'A') ida.push([cu, k => { const f = k * S / 2; set(XT + R * (1 - Math.sin(f)), YP + R * (1 - Math.cos(f)), 0, S - f); }], recta(XT, YP + R, XT, ys - R, S / 2), [cu, k => { const f = k * S / 2; set(XT - R * (1 - Math.cos(f)), ys - R * (1 - Math.sin(f)), 0, S / 2 + f); }], recta(XT - R, ys, xs, ys, S)); else ida.push([3.4, k => { const q = 6 * k * (1 - k); set(XT + R - 3.4 * k, YP + (ys - YP) * suave(k), 0, S - Math.atan2((ys - YP) * q, 3.4)); }], recta(XT + R - 3.4, ys, xs, ys, S));
  if (llega) { const x0 = 86, a = .62, T = (V - G) / a, x1 = x0 - V * T + a * T * T / 2; av.seg = [[5.5, k => set(x0 + V * 5.5 * (1 - k), YP, 6 * Math.pow(1 - k, 1.35), S, k > .72 ? .09 : -.03, Math.min(1, k * 6))], [T, k => { const t = k * T; set(x0 - V * t + a * t * t / 2, YP, 0, S, .09 * Math.max(0, 1 - k * 5)); }], recta(x1, YP, XT + R, YP, S), ...ida]; }
  else { const D = 8, a = 1.05, vf = a * D, x1 = XT + R + a * D * D / 2, vuelta = ida.reverse().map(([s, f]) => [s, k => { f(1 - k); av.a += S; }]); av.seg = [[1.2, () => {}], [3.2, k => set(xs, ys, 0, S + S * suave(k))], ...vuelta, [1, () => {}], [D, k => { const t = k * D; set(XT + R + a * t * t / 2, YP, 0, 0, k > .85 ? (k - .85) * .9 : 0); }], [7, k => { const t = k * 7, w = .07; set(x1 + vf / w * Math.sin(w * t), YP - vf / w * (1 - Math.cos(w * t)), .16 * t * t, -w * t, .135 + .1 * Math.min(1, k * 4), Math.min(1, (1 - k) * 5)); }]]; }
}
function trae(g, orden) { // pide que baje un avión a un puesto libre; si no hay, el que está sin nadie se va
  const s = orden.find(s => !aviones.some(a => a.s === s)); if (s) { const av = { s, f: 'cola', q: 'llega', g, x: 0, y: 0, z: 9, a: 0, al: 0 }; aviones.push(av); return av; }
  const v = aviones.find(a => a.f === 'pie' && !a.g && !a.q); if (v) v.q = 'sale'; return null;
}
function camina(o, path, i) { parte(o, path, aPie(path, 0)); o.car = null; o.hold = .01; o.tar = i * 1.5; } // sale a pie, uno atrás del otro
function lleva(g, a, b) { // la familia va junta: en su auto si lo tiene ahí; si no, a pie cuando queda cerca o en micro
  g.a = a; g.b = b; g.t = 0; g.m = null; for (const o of g.l) if (o.p.age >= 18) { go(o, b); if (o.car) { g.m = o; o.val = 0; return; } o.path = null; o.hold = 0; }
  const r = route(a, b); let l = 0; for (let i = 1; i < r.length; i++) l += Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]); if (l < 24) { g.l.forEach((o, i) => { camina(o, r, i); o.to = b; o.val = i < 3; }); return; } g.m = { own: 'trans', at: a, bus: 1 }; go(g.m, b); trucks.push(g.m);
}
function llego(g) { // ¿terminó el viaje por la calle?
  const m = g.m; if (g.t > 260) return true; if (!m) return g.l.every(o => !o.path); if (m.bus ? trucks.includes(m) : m.path) return false; if (m.at === g.b) return true; g.m = { own: 'trans', at: g.a, bus: 1 }; go(g.m, g.b); trucks.push(g.m); return false;
}
function viajan(h) { // salió el pago de los pasajes: esa familia deja la casa
  const l = walkers.filter(o => o.p.h === h && o.p.away && !o.vj); if (!l.length) return; const g = { k: 'fam', h, l, f: 'camino', t: 0 }; for (const o of l) { o.vj = g; o.err = null; o.bag = 0; o.stay = 0; o.path = null; o.car = null; o.hold = 0; o.at = h; } viajes.push(g); lleva(g, h, 'aero');
}
function llegan(x) { // cuántos se dibujan depende de lo que gastan: de uno a cuatro
  if (viajes.some(g => g.k === 'tur')) return; const n = Math.max(1, Math.min(4, Math.round(x / (W.tc / Motor.TC0) / 170))), l = []; for (let i = 0; i < n; i++) { const k = nForas++; l.push({ id: 90000 + k * 37, p: { id: 90000 + k * 37, n: ['Ana', 'Pedro', 'Marta', 'Juan'][k % 4], h: '', t: 'visita', age: [34, 41, 66, 27, 52][k % 5] }, val: 1, at: 'aero', path: null }); } viajes.push({ k: 'tur', l, f: 'llega', t: 0 });
}
function aeropuerto(dt) {
  if (W.day !== diaV) { const golpe = diaV >= 0 && time - tDia < 20; diaV = W.day; tDia = time; if (golpe) limpiaAero(); for (const t of W.trips || []) if (t.on && t.via === 'avion' && W.a[t.h] && W.a[t.h].trip !== W.day && !viajes.some(g => g.h === t.h)) { const l = walkers.filter(o => o.p.h === t.h && o.p.away && !o.vj); if (l.length) { const g = { k: 'fam', h: t.h, l, f: 'vuela', t: 0 }; for (const o of l) { o.vj = g; o.path = null; o.car = null; o.hold = 0; o.at = 'aero'; } viajes.push(g); } } }
  if (pista) { const av = pista; av.t += dt; let s; while ((s = av.seg[0]) && av.t >= s[0]) { av.t -= s[0]; s[1](1); av.seg.shift(); } if (s) s[1](av.t / s[0]); else { pista = null; if (av.f === 'llega') { av.f = 'pie'; av.a = Math.PI; } else aviones = aviones.filter(a => a !== av); } }
  else { const av = aviones.find(a => a.q); if (av) { pista = av; av.f = av.q; av.q = null; maniobra(av, av.f === 'llega'); } }
  for (const o of [...foras, ...walkers]) if (o.tar !== undefined && o.path && !o.car && (o.vj || !o.p.h)) { if ((o.tar -= dt) <= 0) { o.hold = 0; o.tar = undefined; } }
  for (const o of foras) if (o.path && avanza(o, dt * PASO * M6, dt)) o.path = null;
  for (const g of viajes.slice()) { g.t += dt; const pie = g.av && g.av.f === 'pie', quietos = g.l.every(o => !o.path), fin = () => { if (g.av && g.av.g === g) g.av.g = null; for (const o of g.l) if (o.vj === g) { o.vj = null; o.tar = undefined; o.val = 0; o.hold = 0; } viajes = viajes.filter(v => v !== g); }, baja = pasa => g.l.forEach((o, i) => { const q = pistaA(g.av.s); camina(o, pasa ? [...q, ...pasa] : [...q, PLACES.aero.acc[0]], i); o.at = o.to = 'aero'; o.val = 1; }), sube = desde => g.l.forEach((o, i) => { camina(o, [...desde, ...pistaA(g.av.s).reverse()], i); o.at = o.to = 'aero'; o.val = 1; });
    if (g.k === 'fam') { g.l = g.l.filter(o => walkers.includes(o)); if (!g.l.length) { fin(); continue; } const aca = g.l.every(o => !o.p.away);
      if (g.f === 'camino') { if (llego(g)) { for (const o of g.l) { o.path = null; o.car = null; o.at = 'aero'; o.hold = 0; } g.f = 'espera'; } }
      else if (g.f === 'espera') { if (aca) { g.f = 'vuelve'; lleva(g, 'aero', g.h); continue; } if (!g.av) { const a = aviones.find(a => a.f === 'pie' && !a.g && !a.q); if (a) { a.g = g; g.av = a; } else g.av = trae(g, ['A', 'B']); } else if (pie) { g.f = 'sube'; sube([PLACES.aero.acc[0]]); } }
      else if (g.f === 'sube') { if (quietos) { g.f = 'vuela'; g.av.q = 'sale'; g.av = null; } }
      else if (g.f === 'vuela') { if (aca && !g.av) g.av = trae(g, ['A', 'B']); if (g.av && pie) { g.f = 'baja'; baja(); } }
      else if (g.f === 'baja') { if (quietos) { g.av.g = null; g.av = null; g.f = 'vuelve'; lleva(g, 'aero', g.h); } }
      else if (llego(g)) { for (const o of g.l) { o.path = null; o.car = null; o.at = g.h; o.wait = 2; } fin(); } }
    else if (g.f === 'llega') { if (!g.av) g.av = trae(g, ['B', 'A']); else if (pie) { g.f = 'va'; foras.push(...g.l); baja(route('aero', 'bar')); } }
    else if (g.f === 'va') { if (quietos) { g.f = 'hotel'; g.t = 0; } }
    else if (g.f === 'hotel') { if (g.t > 150 && hora > 8.5 && hora < 18) { g.f = 'vuelve'; sube(route('bar', 'aero')); } }
    else if (quietos) { g.av.q = 'sale'; foras = foras.filter(o => !g.l.includes(o)); g.av = null; fin(); } }
}

// ───── transacciones: un camión que sale, una persona que va, y la plata arriba de quien paga y de quien cobra ─────
const FREIGHT = { 'Importación de gas licuado': ['puerto', 'gas', '#d8402c'], 'Compra mayorista': ['dist', 0, '#2f5f66'], 'Compra de cosecha': ['coop', 'dist', '#6fae44'], 'Importación': ['puerto', 'dist', '#8a5aa8'], 'Exportación de petróleo': ['hidro', 'ext', '#26333a'], 'Exportación agrícola': ['coop', 'puerto', '#c9a94e'], 'Compra de granos': ['estan', 'acei', '#c9a94e'], 'Compra de hacienda': ['estan', 'coop', '#8a5a36'], 'Importación de equipos': ['puerto', 'tecno', '#35c3b0'], 'Obra pública': [0, 'gob', '#e8862e'], 'Exportación industrial': ['fab', 'puerto', '#6d7678'], 'Exportación de granos': ['estan', 'puerto', '#d9b04a'], 'Exportación de aceite': ['acei', 'puerto', '#e0c23a'], 'Exportación de piedra y arena': ['cant', 'ext', '#b99a68'], 'Construcción de viviendas': ['corr', 0, '#b56a48'], 'Piedra y arena para las calles': ['cant', 'gob', '#b99a68'], 'Materiales para la casa': ['corr', 1, '#b56a48'], 'Insumos importados': ['puerto', 1, '#7d8a8c'], 'Venta de hacienda afuera': [0, 'ext', '#8a5a36'], 'Compra de hacienda afuera': ['ext', 1, '#8a5a36'] };
let floats = [];
const money = x => '$' + Motor.N$(x);
function float(at, t, neg) { if (!still && floats.length < 34) { const n = floats.filter(f => f.at === at && f.u < .5).length; floats.push({ at, t, neg, u: -.22 * n }); } }
const headOf = o => o.pos && !o.hold && (o.path || o.stay > 0) ? o : null;
function where(id, name) { // de un hogar: la persona que esté a la vista; si no, su casa
  if (PLACES[id] && PLACES[id].t === 'casa') { const l = walkers.filter(o => o.p.h === id && (!name || name.startsWith(o.p.n))); return l.find(o => headOf(o) && o.p.age > 13) || id; } return id;
}
function ride(t) { if (!still && !rides.some(r => r.t === t)) rides.push({ t, u: 0 }); }
function send(from, to, c, q, s) { if (from === to || !PLACES[from] || !PLACES[to] || trucks.length >= 10) return false; const o = { own: from === 'puerto' || from === 'ext' ? to : from, at: from, c, q, s }; go(o, to); trucks.push(o); return true; }
const VISIT = /^(Compra en el súper|Ropa|Bar y|Peluq|Remedios|Tratamiento|Compra de (heladera|computadora|auto)|Celulares|Materiales para la casa|Taller mec|Donativo|Regalos)/;
function feed(ev, quiet, one) { // one: modo lento, una sola transacción bien visible
  if (still || quiet) return; const m = ev.length > 40 ? Math.ceil(ev.length / 24) : 1, big = {};
  ev.forEach((e, i) => {
    const T = FREIGHT[e.k], home = PLACES[e.f] && PLACES[e.f].t === 'casa';
    if (e.k === 'Pasajes') { if (e.t === 'ext') viajan(e.f); else { const o = { own: 'trans', at: 'trans', bus: 1 }; go(o, 'ext'); trucks.push(o); } } if (e.k === 'Turistas') llegan(e.x); if (e.k === 'Importación de gas licuado' || e.k === 'Exportación de aceite' || e.k === 'Exportación de granos' || (e.k === 'Importación' && Math.random() < .3)) ride('barco');
    if (T) { const a = T[0] || (e.k === 'Obra pública' ? e.t : e.f), b = T[1] === 1 ? e.f : T[1] || (e.k === 'Construcción de viviendas' ? e.t : e.f), sup = e.k === 'Compra mayorista' && e.f === 'super'; send(a, b, T[2], sup ? e.q : 0); }
    const kid = PLACES[e.t] && PLACES[e.t].t === 'casa'; if ((e.k === 'Retiro de efectivo' && kid) || (e.k === 'Compra de dólares para ahorrar' && home && W.runs.dolar)) { const h = kid ? e.t : e.f, b = kid ? e.f : real('bc'), o = walkers.find(o => o.p.h === h && o.p.age > 17 && !o.err && !o.p.away && !o.p.sick); if (o && !o.path && o.at === h) { o.err = { to: b, get: kid, e: one ? e : null }; o.wait = 0; if (one) return; } }
    if (home && VISIT.test(e.k) && PLACES[e.t]) { const L = walkers.filter(o => o.p.h === e.f && o.p.age > 13 && !o.err && !o.p.away && !o.p.sick), o = L.find(o => o.at === e.f && !o.path) || L.find(o => !o.path || o.to !== e.f); if (o) { o.err = { to: e.t, k: e.k, e: one ? e : null }; if (o.at === e.f && !o.path) o.wait = 0; if (one) return; } } // va quien está en casa; si no hay nadie, alguien pasa a la vuelta del trabajo
    if (one) { paga(e); return; }
    if (i % m && !one) return; const nm = /^Sueldo|Aguinaldo/.test(e.k) ? (e.n || '').split(',')[0] : ''; for (const [id, s] of [[e.f, -1], [e.t, 1]]) { if (!PLACES[real(id)]) continue; const at = where(id, s > 0 ? nm : ''); if (typeof at === 'object') float(at, (s < 0 ? '−' : '+') + money(e.x), s < 0); else { const k = at + s; (big[k] = big[k] || { at, s, x: 0 }).x += e.x; } }
  });
  for (const b of Object.values(big)) float(b.at, (b.s < 0 ? '−' : '+') + money(b.x), b.s < 0);
}
function paga(e) { // la plata cambia de manos: un menos arriba de quien paga y un más arriba de quien cobra
  if (e.k === 'Compra en el súper' && e.q) { float('stock', `−${Math.round(e.q).toLocaleString('es-AR')} u.`, 1); } const nm = /^Sueldo|Aguinaldo/.test(e.k) ? (e.n || '').split(',')[0] : ''; for (const [id, s] of [[e.f, -1], [e.t, 1]]) if (PLACES[real(id)]) float(where(id, s > 0 ? nm : ''), (s < 0 ? '−' : '+') + money(e.x), s < 0);
}
function arrive(o) { // quien llega paga y se lleva lo que compró
  const e = o.err; if (!e || o.at !== e.to) return; o.err = null; if (e.e) paga(e.e); o.bag = e.get ? 0 : 1; o.stay = e.get ? 5 : 2;
}
// si no sos gobierno nacional, el Banco Central y el Congreso no están en el pueblo
let solo = false; // al empezar de cero: solo el territorio, la iglesia y quienes adoran
const monte = ([x, y]) => Math.abs(y - 9) > .8 && !(x > 4 && x < 15 && y > 3 && y < 9) && !(x > 4 && x < 21.6 && y < -1.6 && y > -9.4) && !(y > -2 && y < 23 && RX.some(q => Math.abs(q - x) < .8)) && !(x > WEST && x < 40 && RY.some(q => Math.abs(q - y) < .8)), fieles = () => W.p.filter(p => p.fe === 2 || p.job === 'igl');
const campo = id => !solo && !!(W && W.a[id] && W.a[id].lot === 3), away = id => solo ? id !== 'igl' : ((id === 'bc' || id === 'cong') && W && W.border !== 'pais') || campo(id), real = id => away(id) ? 'ext' : id;

// ───── el sol: sale por el este, al mediodía está al norte y se pone por el oeste; en verano el día es más largo ─────
function sol() { // a esta hora: color de la luz, cuánta noche hay, hacia dónde cae la sombra y cuánto mide
  const m = Motor.calW(W, Math.max(1, W.day)).m, largo = 12 + 2.2 * Math.cos(m / 6 * Math.PI), s0 = 13 - largo / 2, s1 = 13 + largo / 2, h = hora, N = [74, 90, 150], K = [[0, N], [s0 - 1.2, N], [s0 - .3, [168, 146, 184]], [s0 + .5, [255, 208, 172]], [s0 + 2.2, [255, 250, 240]], [13, [255, 255, 255]], [s1 - 1.8, [255, 246, 228]], [s1 - .4, [255, 192, 142]], [s1 + .3, [186, 138, 168]], [s1 + 1.3, N], [24, N]];
  let i = 0; while (i < K.length - 2 && h > K[i + 1][0]) i++; const t = Math.max(0, Math.min(1, (h - K[i][0]) / (K[i + 1][0] - K[i][0] || 1))), c = K[i][1].map((v, j) => v + (K[i + 1][1][j] - v) * t), u = (h - s0) / largo, dia = u > 0 && u < 1, e = dia ? Math.sin(u * Math.PI) : 0, r = (a, b) => Math.max(0, Math.min(1, (h - a) / (b - a)));
  return { c, n: h > 13 ? r(s1 - .3, s1 + .6) : 1 - r(s0 - .5, s0 + .2), a: dia ? .25 * Math.min(1, e * 4) : 0, x: dia ? -Math.cos(u * Math.PI) : 0, y: dia ? .25 + .3 * e : 0, l: Math.min(2.6, .5 / Math.max(.16, e)) };
}
const TODA = ['hosp', 'clin', 'comi', 'luz', 'agua', 'gas', 'acei', 'puerto', 'aero'], prende = id => { // quién tiene la luz prendida a esta hora
  if (solo) return id === 'igl';
  const b = PLACES[id], h = hora, z = b.i || id.charCodeAt(0) + id.length; if (b.t === 'casa') return W.a[id].np && !(W.p.some(p => p.h === id && p.away)) && (h > 12 ? h < 22.6 + z * 7 % 12 * .11 : h > 5.6 + z * 5 % 10 * .1); return TODA.includes(id) || (id === 'bar' ? h > 12 || h < 1 : id === 'igl' ? h > 12 && h < 22 : h > 12 ? h < 20.6 : h > 6.6); };
const conLuz = (x, y) => !(W.luz.cut > .05 && Math.abs(Math.sin(x * 7 + y * 3)) < W.luz.cut * 1.6); // con cortes, algunos faroles quedan apagados
const PASO = .31; let oculto = false; // la gente camina despacio, para poder elegirla. Mientras se mira una casa por dentro, el pueblo sigue andando pero no se dibuja
function frame(dt) { // un paso del pueblo: se mueven las vacas, la gente, los autos, los camiones y los aviones
  if (!W) return; census();
  if (solo) cows = []; else { const g = LOTS.map((l, i) => i).filter(i => lotUse(i) === 'vacas'), n = Math.min(90, Math.round((W.herd.estan + W.herd.coop) / 8)); cows = []; for (let i = 0; i < n && g.length; i++) { const lk = g[i % g.length], l = LOTS[lk], t = still ? 0 : time * .02, x = l.x + .3 + (l.w - .6) * (.5 + .5 * Math.sin(i * 12.9 + t)), y = l.y + .35 + (l.d - .6) * (.5 + .5 * Math.sin(i * 7.3 + t * 1.3)); cows.push([x, y, lk, i]); } fallen = fallen.filter(o => (o.u += dt) < 9); }
  const v = 1.5 * Math.min(3, Math.sqrt(speed || 0) + .2); if (still && viajes.length) limpiaAero();
  if (!still && (speed || busy())) { traffic(dt); if (speed) aeropuerto(dt); for (const o of walkers) { if (o === hoverP || (!speed && !(o.err && o.err.s))) continue; if (o.path) { if (avanza(o, dt * (o.car ? o.sp || 0 : PASO * M6 * apuro(o)), dt)) { if (o.car) { const G = garage[o.p.h]; garage[o.p.h] = { at: o.at, by: o.id, slot: G && G.res && G.res.v !== 9 ? G.res : null }; } o.car = null; o.wait = 2 + o.id % 3; arrive(o); if (o.at === o.p.h) o.bag = 0; } } else if (o.vj) { o.stay = 0; } else if (o.p.away) { o.at = o.p.h; } else if (o.stay > 0) o.stay -= dt; else if ((o.wait -= dt) < 0) { const t = real(next(o)); if (t && PLACES[t] && PLACES[o.at] && t !== o.at) go(o, t); else { if (o.err && o.err.to === o.at) arrive(o); o.wait = 1.2 + o.id % 4 * .4; } } } trucks = trucks.filter(o => { if (!speed && !o.s) return true; if (!avanza(o, dt * (o.sp || 0), dt)) return true; if (o.q) float('stock', `+${Math.round(o.q).toLocaleString('es-AR')} u.`); return false; }); if (speed) rides = rides.filter(o => (o.u += dt * .026 * Math.min(2, v)) < 1); }
  floats = floats.filter(f => (f.u += dt / 2.1) < 1); nube(dt); if (V3 && !oculto) V3.cuadro(dt);
}
let cloud = null, seen = null; // lo que cae del cielo cuando se manda o toca una inclemencia
function nube(dt) { const k = W.sky; if (k && k !== seen) { if (seen !== null || W.day - k.d < 2) cloud = { k: k.k, lot: k.one ? k.lot : null, u: 0 }; seen = k; } if (!cloud) return; cloud.u += dt / 9; if (cloud.u >= 1) cloud = null; }
const ARBOL = [8.95, 5.95], hayArbol = () => { const c = Motor.cal(Math.max(1, W.day)); return W.r.fie > 0 && ((c.m === 11 && c.d >= 8) || (c.m === 0 && c.d <= 6)); }; // del 8 de diciembre al 6 de enero
function tratos(W, id) { // con quién movió más plata el mes pasado, hasta doce. a y b: el lugar que se puede tocar en cada punta
  if (!id || !W.pairs) return []; const G = {}, en1 = (z, k) => z === 'ext' ? (/^(Pasajes|Turistas|Gastos de viaje)/.test(k) ? 'aero' : 'puerto') : z; for (const p of Object.values(W.pairs)) if ((p.f === id || p.t === id) && p.f !== p.t && PLACES[p.f] && PLACES[p.t]) { const a = en1(p.f, p.k), b = en1(p.t, p.k); if (a === b) continue; const g = G[a + '>' + b] = G[a + '>' + b] || { f: p.f, t: p.t, a, b, x: 0, l: [] }; g.x += p.x; g.l.push(p); }
  const l = Object.values(G).sort((a, b) => b.x - a.x).slice(0, 12); for (const g of l) g.l.sort((a, b) => b.x - a.x); return l;
}

// ───── cámara: la maneja la vista en 3D ─────
let sigo = null; // a quién sigue la cámara
const look = (id, near) => V3 && V3.look(id, near), whole = () => V3 && V3.whole();
function sueloDe(gx, gy) { // qué hay en ese punto cuando no se tocó gente, autos ni edificios
  if (solo) return null; if (gx < -11.2 && gy > orilla(gx) - 1.2 && gy < lejos(gx) + .8) return 'luz'; const k = LOTS.findIndex(l => gx > l.x && gx < l.x + l.w && gy > l.y && gy < l.y + l.d); if (k >= 0) return 'lote' + k; if (gx > 5.6 && gx < 10.4 && gy > 4.6 && gy < 8.4) return 'plaza'; if (gy > orilla(gx) - .2 && gy < lejos(gx)) return 'puerto'; if ((RX.some(q => Math.abs(q - gx) < .5) && gy > -1 && gy < 22.4) || (Math.abs(gy - CAL) < .5 && gx > 5 && gx < 20.8) || (Math.abs(gx - 11) < .5 && gy > CAL && gy < 0) || (Math.abs(gy - TIE) < .35 && gx > 28 && gx < 36.2) || RY.some(q => Math.abs(q - gy) < .5 && gx > WEST && gx < WEST + HW(q))) return 'calle'; return null;
}
function init(on) { onPick = on.pick; onHover = on.hover || onHover; onMenu = on.menu || onMenu; onDoble = on.doble || onDoble; }
function fall(id) { const w = cows.find(w => w[3] === +id.split('_')[1]); if (w) fallen.push({ x: w[0], y: w[1], i: w[3], u: 0 }); }
let V3 = null; // la vista en 3D: dibuja lo que decide este archivo y se queda con la cámara
const CAMI = [[4.3, 5.97], [4.9, 5.98], [5.5, 6.1]]; // la huella de la puerta de la iglesia, cuando todavía no hay calles
const datos3 = () => ({ solo, monte, CAMI, W, PLACES, RIG, LOTS, TREES, LAMPS, POSTES, ISLAS, RX, RY, CB, CAL, TIE, SENDA, WEST, VY, CO, HW, orilla, lejos, enIsla, doblar, plano, enAero, RUTA, KOL, ARBOL, hayArbol, conLuz, prende, away, campo, lotUse, parked, MED, sitios3, tipoDe, sueloDe, headOf, corte, desde, CORTE, real, sol, month, leafCol, enc3 }), vivos3 = () => ({ W, ...(solo ? { walkers: [], trucks: [], garage: {}, aviones: [], foras: [], rides: [], cows: [], fallen: [], floats: [] } : { walkers, trucks, garage, aviones, foras, rides, cows, fallen, floats }), time, still, speed, sel, hover, hora, inset, cloud, V: 1 });
window.Pueblo = { datos3, vivos3, avisos3: () => ({ pick: onPick, hover: onHover, menu: onMenu, doble: onDoble, toca: o => { hoverP = o; }, hover3: id => { hover = id; } }), set vista3(v) { V3 = v; }, get vista3() { return V3; }, sol, get solo() { return solo; }, set solo(v) { solo = !!v; sel = hover = null; }, en: id => solo ? id === 'igl' ? fieles() : [] : walkers.filter(o => o.at === id && (!o.path || o.hold) && !o.p.away && !o.vj).map(o => o.p), dentro: h => walkers.filter(o => o.p.h === h && o.at === h && (!o.path || o.hold) && !o.p.away && !o.vj).map(o => o.p), set oculto(v) { oculto = v; }, get inset() { return inset; }, _dbg: () => ({ aviones, pista, viajes, foras, viajan, llegan, walkers, trucks, garage, VE, PI, ES, caja, pie, tapa, traza, viaje, route, sitios, lugares, cruces, met, W }), autoDe: h => { const w = walkers.find(o => o.p.h === h && o.car && o.path), G = garage[h]; return w ? { drv: w.p, to: w.to } : { at: G ? G.at : h }; }, init, busy, frame: dt => { time += dt; frame(dt); }, feed, LABEL, PLACES, look, whole, fall, float, setZoom: f => V3 && V3.zoom(f), lotUse, set inset(v) { inset = v; }, person: id => walkers.find(o => o.id === id), que: id => { const o = walkers.find(o => o.id === id); return o && { at: o.at, to: o.path && !o.hold ? o.to : o.vj && o.vj.f === 'vuelve' ? o.vj.h : null, car: !!o.car, bag: !!o.bag, err: o.err && o.err.to, away: o.p.away }; }, trae: h => { const o = walkers.find(o => o.p.h === h && ((o.err && o.err.k === 'Compra en el súper') || o.bag)); return o ? o.bag ? 'viene en camino' : o.path && o.to === o.err.to ? 'yendo a hacerla' : 'pendiente' : ''; }, set hora(v) { hora = v; }, get hora() { return hora; }, get sigue() { return sigo; }, set sigue(v) { sigo = v; if (V3) V3.sigue(v); }, set world(w) { W = w; people(); trucks = []; floats = []; rides = []; fallen = []; diaV = -1; limpiaAero(); cloud = null; seen = w.sky || 0; }, set sel(v) { sel = v; }, get sel() { return sel; }, set still(v) { still = v; }, set speed(v) { speed = v; }, tratos };
})();
