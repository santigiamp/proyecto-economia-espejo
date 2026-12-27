/* Economía Espejo · una obra a la que le faltó un poco para una cuota se termina igual, sin pagar de más.
   Lo que tiene que cumplir: toda obra se termina. Al terminar, lo pagado en total difiere del precio entero en no más que el pago más chico que el juego hace (0,005), y nunca se paga de más.
   Ninguna cuenta queda bajo cero, la plata cierra todos los días, y mientras la casa siga en obra su ficha («Cuotas que faltan», en `pantalla/tableros.js`) no dice «0 de 14».
   Cómo se prueba: se elige una obra que paga una sola familia y se la sigue hasta el final, primero con plata de sobra (de ahí salen los días de pago y cuánto vale la cuota entera).
   Después, en cada caso, un solo día de pago (el primero, uno del medio o el último) la familia llega al momento de pagar con la cuota menos una falta, de 1e-9 a la cuota entera, con crédito y sin él;
   los demás días le alcanza. La plata se le saca o se le da con un pago (`pay`) contra el Estado justo antes de que se paguen las obras, así la falta es exacta.
   Lo pagado se mide en cuotas (cada pago sobre lo que valía la cuota entera ese día, que cambia con el precio de la constructora): lo que quedó sin pagar es lo que falta de esas cuotas, al precio del último pago.
   La ficha se lee con la misma cuenta que usa la pantalla: se saca del texto de `tableros.js`, sin abrir el navegador.
   Uso: node pruebas/obrafina.js [semilla] [--gente 400] [--sin taller,super] [--todo, cada caso] [--corto: menos tamaños de falta] [--obra 1: la segunda obra que sirve, y así] */
'use strict';
const fs = require('fs'),
  path = require('path'),
  vm = require('vm'),
  { abre, pueblo, juez, RAIZ } = require('./carga.js'),
  J = juez('Obras, falta fina'),
  ARG = process.argv.slice(2),
  pos = [],
  op = {};
for (let i = 0; i < ARG.length; i++)
  if (['--gente', '--sin', '--obra'].includes(ARG[i])) op[ARG[i].slice(2)] = ARG[++i];
  else if (ARG[i].startsWith('--')) op[ARG[i].slice(2)] = 1;
  else pos.push(ARG[i]);
const s = +(pos[0] || 7),
  GENTE = +op.gente || 0,
  { M, c } = abre(s),
  PAPEL = vm.runInContext('PAPEL', c),
  SIN = (op.sin || '').split(',').filter(k => Object.hasOwn(PAPEL, k)),
  pay = vm.runInContext('pay', c),
  K = 'Construcción de viviendas',
  MIN = 0.005,
  lleva = (W, k) => (W.flu[k] && W.flu[k].out[K]) || 0; // lleva: lo que la casa lleva pagado de obras en el mes, según el motor. Un pago muy chico no queda en la lista de pagos del día, pero acá sí
const T = `semilla ${s}${GENTE ? `, ${GENTE} personas` : ''}${SIN.length ? `, sin ${SIN.join(', ')}` : ''}`,
  casa = (W, id) => W.a[id] && W.a[id].k === 'hogar';
// la cuenta de la ficha, tal como está escrita en la pantalla
const FICHA = (() => {
  const t = fs.readFileSync(path.join(RAIZ, 'pantalla/tableros.js'), 'utf8'),
    m = t.match(/k\('Cuotas que faltan', ([^]+?)\);\s*k\('Estado'/),
    n = t.match(/^const cifra = ([^]+?);$/m);
  if (!m || !n) return null;
  return new Function('a', `const cifra = ${n[1].replace(/;\s*$/, '')}; return ${m[1]};`);
})();
// el gancho: justo antes de que el motor pague las obras del día, la prueba acomoda la plata de la familia. No cambia el motor: envuelve `works` solo dentro de esta prueba
let gancho = null;
c.__antes = (W, w0) => (gancho ? gancho(W, w0) : w0(W));
vm.runInContext('{ const w0 = works; works = function (W) { return globalThis.__antes(W, w0); }; }', c);
const W0 = pueblo(M, s, { ...(SIN.length ? { sin: SIN } : {}), ...(GENTE ? { gente: GENTE } : {}) }),
  dia = W => {
    W.log = true;
    W.ev = [];
    W.tx = [];
    M.step(W);
    const ev = W.ev;
    W.ev = [];
    W.tx = [];
    return ev;
  };
const suyas = (W, k) => M.hogares(W).filter(q => W.a[q].obr && W.a[q].obr.who === k),
  deja = (W, k, x) => {
    if (Math.abs(W.a[k].dep - x) <= 0.01) pay(W, 'gob', k, 10, 'Prueba: se le da');
    const d = W.a[k].dep - x;
    return d > 0 ? pay(W, k, 'gob', d, 'Prueba: se le saca') : pay(W, 'gob', k, -d, 'Prueba: se le da');
  };
// la víspera del primer día en que una familia paga una obra
let E = null;
{
  const W = structuredClone(W0);
  for (let i = 0; i < 45 && !E; i++) {
    const antes = structuredClone(W),
      ev = dia(W);
    if (ev.some(e => e.k === K && casa(W, e.f))) E = antes;
  }
}
let duro = 0;
const sale = (t, n = 3) => {
  console.log(`${n === 1 ? 'MAL ' : '    '}  ${T}: no se probó, ${t}`);
  process.exitCode = n;
  if (n === 1) duro = 1;
};
if (!FICHA) sale('no se encontró en pantalla/tableros.js la cuenta de «Cuotas que faltan»', 1);
else if (!E) sale('en 45 días ninguna familia pagó una obra');
else {
  const hs = M.hogares(E)
      .filter(
        h =>
          E.a[h].obr &&
          casa(E, E.a[h].obr.who) &&
          E.a[E.a[h].obr.who].np > 0 &&
          suyas(E, E.a[h].obr.who).length === 1 &&
          Number.isInteger(E.a[h].obr.left)
      )
      .sort((a, b) => (E.a[a].obr.left < 3) - (E.a[b].obr.left < 3) || E.a[a].obr.left - E.a[b].obr.left),
    h = hs[+op.obra || 0];
  if (!h) sale('ninguna familia paga una sola obra');
  else {
    const k = E.a[h].obr.who,
      L0 = E.a[h].obr.left,
      precio = (W, f) => (M.HOUSE / 14) * W.px[f];
    let FAC = 0;
    // corre un caso desde `ini` (un pueblo en la víspera de un día de pago). `falta(n, x, d)`: cuánto le falta a la familia en el pago número n (x: lo que tiene que pagar ese día; d: cuotas que debe), o nada si le alcanza
    const sigue = (ini, falta, cred, fotos) => {
      const W = structuredClone(ini.W),
        Z = { P: ini.P.slice(), u: ini.u, fin: 0, rojo: [], peor: 0, tras: 0, otra: 0, cero: [], de_mas: [], g: null, raro: [], cubrio: 0 };
      let tope = (L0 + 4) * 31 + 150,
        quieta = 0,
        post = 0;
      gancho = (Q, w0) => {
        if (Q !== W) return w0(Q);
        const o = W.a[h].obr;
        if (!o || o.who !== k) return w0(W);
        const V = structuredClone(W);
        pay(V, 'gob', k, 1e5, 'Prueba: se le da');
        const v0 = lleva(V, k);
        w0(V);
        const x = lleva(V, k) - v0; /* lo que pagaría hoy con plata de sobra */
        const cierre = () => {
          if (!W.a[h].obr && Z.hoy === undefined) Z.hoy = (L0 - Z.u) * precio(W, o.f) * (FAC || 1);
        };
        /* lo que quedó sin pagar, al precio del día en que se dio por terminada */ if (!(x > 0)) {
          w0(W);
          return cierre();
        }
        if (fotos) fotos.push(null);
        const g = Z.g === null ? falta(Z.P.length, x, L0 - Z.u) : undefined;
        let cre = null;
        if (g !== undefined) {
          deja(W, k, Math.max(0, x - g));
          Z.g = x - W.a[k].dep;
          Z.x = x;
          Z.dg = W.day;
          if (!cred) {
            cre = W.r.cre;
            M.setRule(W, 'cre', 0);
          }
        } else if (W.a[k].dep < x + 1) pay(W, 'gob', k, x + 1 - W.a[k].dep + 1, 'Prueba: se le da');
        const d0 = W.a[k].loan + (W.a[k].card || 0),
          n1 = W.ev.length,
          l0 = lleva(W, k);
        w0(W);
        if (cre !== null) M.setRule(W, 'cre', cre);
        if (g !== undefined && W.a[k].loan + (W.a[k].card || 0) > d0 + 1e-9) Z.cubrio = 1;
        const ev = W.ev.slice(n1).filter(e => e.f === k && e.k === K),
          p = lleva(W, k) - l0;
        if (!(p > 0)) return cierre();
        const o2 = W.a[h].obr,
          f = ev[0] && W.a[ev[0].t] && W.px[ev[0].t] ? ev[0].t : (o2 || o).f,
          cu = precio(W, f) * (FAC || 1),
          debia = (L0 - Z.u) * cu,
          u = p / cu;
        if (FAC && p > debia + 1e-7) Z.de_mas.push(`el día ${W.day} pagó ${p} y debía ${debia}`);
        Z.u += u;
        Z.P.push({ d: W.day, p, x, u, c: cu, f });
        cierre();
      };
      // dentro del día de pago, el gancho corre en medio de `step`: la foto para empezar un caso desde ahí se saca la víspera
      for (let i = 0; i < tope; i++) {
        const hay = !!W.a[h].obr,
          vis = fotos ? structuredClone(W) : null,
          nf0 = fotos ? fotos.length : 0,
          P0 = Z.P.slice(),
          u0 = Z.u;
        if (hay && W.a[h].obr.who !== k) {
          Z.otra = W.day;
          break;
        }
        const t0 = lleva(W, k),
          np = Z.P.length,
          ev = dia(W),
          a = Math.abs(M.audit(W)),
          pt = lleva(W, k) - t0;
        if (!(a <= Z.peor)) {
          Z.peor = a;
          Z.dpeor = W.day;
        }
        if (fotos && fotos.length > nf0) fotos[fotos.length - 1] = { W: vis, P: P0, u: u0 };
        for (const id in W.a) {
          const d = W.a[id].dep;
          if (typeof d === 'number' && !(d >= -1e-6) && Z.rojo.length < 5) Z.rojo.push(`${id} con ${d} el día ${W.day}`);
        }
        if (!hay) {
          if (pt > 0 && !suyas(W, k).length) Z.tras += pt;
          if (suyas(W, k).length || ++post > 35) break;
          continue;
        }
        const o = W.a[h].obr;
        if (o) {
          if (!Number.isFinite(o.left) || !(o.left > 0)) Z.raro.push(`el día ${W.day} figura que faltan ${o.left} cuotas y sigue en obra`);
          let txt = '';
          try {
            txt = FICHA(W.a[h]);
          } catch (e) {
            txt = 'error: ' + e.message;
          }
          const n = parseInt(txt, 10);
          if (!(n >= 1 && n <= 14) && Z.cero.length < 3)
            Z.cero.push(
              `el día ${W.day} la ficha dice «${txt}» y sigue en obra (le faltan ${o.left} cuotas, ${(L0 - Z.u) * (Z.P.length ? Z.P.at(-1).c : 0)} de plata)`
            );
        } else {
          Z.fin = W.day;
          continue;
        }
        if (suyas(W, k).length > 1) {
          Z.otra = W.day;
          break;
        }
        if (Z.g !== null && Z.P.length > np) quieta = 0;
        else if (Z.g !== null && ++quieta > 100) {
          Z.trabada = W.day;
          break;
        }
      }
      gancho = null;
      Z.cu = Z.P.length ? Z.P.at(-1).c : 0;
      Z.debe = (L0 - Z.u) * Z.cu;
      Z.left = W.a[h].obr ? W.a[h].obr.left : 0;
      return Z;
    };
    // con plata de sobra: los días de pago, la cuota de cada uno y la víspera de cada pago
    const FOTOS = []; /* FAC: qué parte de una casa común es esta obra; sale del primer pago, con el precio de ese momento */
    {
      const V = structuredClone(E);
      gancho = null;
      let x = 0,
        f = '';
      c.__antes = (W, w0) => {
        if (W === V) {
          pay(V, 'gob', k, 1e5, 'Prueba: se le da');
          V.log = true;
          const n = V.ev.length;
          w0(V);
          const e = V.ev.slice(n).find(e => e.f === k && e.k === K);
          if (e && W.px[e.t]) {
            x = e.x;
            f = e.t;
            FAC = x / precio(V, f);
          }
        } else w0(W);
      };
      dia(V);
      c.__antes = (W, w0) => (gancho ? gancho(W, w0) : w0(W));
    }
    const R2 = sigue({ W: E, P: [], u: 0 }, () => undefined, 1, FOTOS),
      malR = R2.P.filter(q => Math.abs(q.u - 1) > 1e-9);
    if (R2.otra) sale(`la obra de ${k} cambió de dueño o la familia empezó otra el día ${R2.otra}`);
    else if (!R2.fin || !R2.P.length || malR.length || R2.P.length !== L0)
      sale(
        `no se pudo saber cuánto vale la cuota entera de la obra de ${k} cada mes (${R2.P.length} pagos para ${L0} cuotas${R2.fin ? '' : ', y no se terminó'}; ${malR
          .slice(0, 3)
          .map(q => `día ${q.d}: pagó ${q.p} y la cuenta daba ${q.c}`)
          .join(', ')})`,
        R2.fin ? 3 : 1
      );
    else {
      const N = FOTOS.length,
        POS = [['la primera cuota', 0], ...(N >= 3 ? [['una cuota del medio', N >> 1]] : []), ['la última cuota', N - 1]],
        ABS = op.corto
          ? [1e-9, 5e-7, 1.1e-6, 1e-4, 0.003, 0.0051, 1]
          : [1e-9, 1e-8, 1e-7, 5e-7, 9.9e-7, 1.1e-6, 1e-5, 1e-4, 1e-3, 0.003, 0.0049, 0.005, 0.0051, 0.006, 0.01, 0.1, 1],
        REL = op.corto
          ? [
              [0.0201, 'el 2,01% de la cuota'],
              [1, 'la cuota entera']
            ]
          : [
              [0.01, 'el 1% de la cuota'],
              [0.0199, 'el 1,99%'],
              [0.02, 'el 2%'],
              [0.0201, 'el 2,01%'],
              [0.5, 'la mitad'],
              [1, 'la cuota entera']
            ],
        FIN = op.corto
          ? []
          : [
              [0.006, 'toda menos 0,006'],
              [0.004, 'toda menos 0,004']
            ],
        CRED = new Set([1e-9, 5e-7, 1.1e-6, 1e-4, 0.003, 0.0051, 1, 0.0201]);
      const casos = [];
      for (const [pn, pi] of POS)
        for (const cred of [0, 1]) {
          for (const g of ABS) if (!cred || CRED.has(g)) casos.push({ pn, pi, cred, t: String(g).replace('.', ','), f: () => g });
          for (const [r, t] of REL) if (!cred || CRED.has(r) || r === 1) casos.push({ pn, pi, cred, t, f: x => r * x });
          for (const [q, t] of FIN) if (!cred) casos.push({ pn, pi, cred, t, f: x => x - q });
        }
      const mal = { fin: [], precio: [], mas: [], rojo: [], ficha: [] };
      let n = 0,
        otra = 0,
        corta = 0,
        freno = 0,
        cubrio = 0,
        peor = 0,
        maxDebe = 0,
        cualDebe = '',
        minDebe = 0,
        vistos = 0,
        porPos = {},
        maxViejo = 0,
        cualViejo = '',
        sinPago = 0;
      for (const q of casos) {
        const ini = FOTOS[q.pi],
          Z = sigue(ini, (i, x) => q.f(x), q.cred),
          T2 = `faltó ${q.t} en ${q.pn}${q.cred ? ', con crédito' : ', sin crédito'}`,
          pg = Z.P.find(p => p.d === Z.dg),
          det = `faltó de verdad ${Z.g === null ? '?' : Z.g.toExponential(3)} de ${Z.x}; ese día pagó ${pg ? pg.p : 0}; ${Z.P.length} pagos; pagó ${Z.u.toFixed(9)} cuotas de ${L0}`;
        if (Z.otra || Z.g === null) {
          otra++;
          if (op.todo)
            console.log(
              `      ${T2}: no se probó (${Z.otra ? 'la familia empezó otra obra o cambió el dueño' : 'no llegó el día de pago'})`
            );
          continue;
        }
        n++;
        porPos[q.pn] = (porPos[q.pn] || 0) + 1;
        peor = Math.max(peor, Z.peor);
        if (!pg) freno++;
        else if (Z.cubrio) cubrio++;
        else if (pg.p < Z.x - 1e-12) corta++;
        if (!Z.fin)
          mal.fin.push(
            `${T2}: no se terminó${Z.trabada ? ` (100 días sin un pago, con la familia con plata; figura que faltan ${Z.left} cuotas, debe ${Z.debe})` : ''}; ${det}`
          );
        else {
          vistos++;
          const hoy = Z.hoy === undefined ? NaN : Z.hoy;
          if (Z.debe > maxViejo) {
            maxViejo = Z.debe;
            cualViejo = T2;
          }
          if (Z.P.length && Z.fin > Z.P.at(-1).d) sinPago++;
          if (hoy > maxDebe) {
            maxDebe = hoy;
            cualDebe = T2;
          }
          minDebe = Math.min(minDebe, Z.debe);
          if (!(hoy <= MIN + 1e-9))
            mal.precio.push(
              `${T2}: se dio por terminada el día ${Z.fin} debiendo ${hoy.toFixed(6)} al precio de ese día (${Z.debe.toFixed(6)} al precio del último pago, el día ${Z.P.length ? Z.P.at(-1).d : 0}); ${det}`
            );
          if (Z.debe < -1e-6 || Z.tras || Z.de_mas.length)
            mal.mas.push(
              `${T2}: pagó de más: ${(-Z.debe).toFixed(6)}${Z.tras ? `, y después de terminada pagó ${Z.tras}` : ''}${Z.de_mas.length ? ' · ' + Z.de_mas[0] : ''}; ${det}`
            );
        }
        if (Z.rojo.length || !(Z.peor < 1e-6) || Z.raro.length)
          mal.rojo.push(
            `${T2}: ${[...Z.rojo, ...Z.raro.slice(0, 2), ...(Z.peor < 1e-6 ? [] : [`la plata no cierra: ${Z.peor} el día ${Z.dpeor}`])].join(' · ')}`
          );
        if (Z.cero.length) mal.ficha.push(`${T2}: ${Z.cero[0]}`);
        if (op.todo)
          console.log(
            `      ${T2}: ${Z.fin ? `terminó el día ${Z.fin} debiendo ${(Z.hoy === undefined ? NaN : Z.hoy).toExponential(2)} (${Z.debe.toExponential(2)} al precio del último pago)` : 'no terminó'}; ${det}`
          );
      }
      const TO = `${T}, obra de ${k} en ${h} (${L0} cuotas, de unos ${R2.P[0].p.toFixed(0)})`,
        ver = l => (l.length ? ' · ' + l.slice(0, 4).join(' · ') + (l.length > 4 ? ` · y ${l.length - 4} más` : '') : '');
      if (!n || !corta)
        sale(
          `${n ? 'en ningún caso la familia llegó a pagar menos que la cuota' : 'ningún caso se pudo seguir'} (${otra} casos donde la familia empezó otra obra)`
        );
      else {
        J.ve(
          !mal.fin.length,
          `${TO}: la obra se termina en los ${n} casos (${POS.map(p => `${p[0]}: ${porPos[p[0]] || 0}`).join(', ')}; faltas de 1e-9 a la cuota entera; ${corta} veces pagó menos que la cuota, ${freno} no pagó ese día y ${cubrio} lo cubrió con crédito${otra ? `; ${otra} casos sin probar porque la familia empezó otra obra` : ''})${ver(mal.fin)}`
        );
        J.ve(
          vistos > 0 && !mal.precio.length,
          `${TO}: al terminar, lo que quedó sin pagar nunca pasa del pago más chico (${MIN}): contado al precio del día en que se dio por terminada, lo más que quedó debiendo fue ${maxDebe.toFixed(6)}${cualDebe ? ` (${cualDebe})` : ''}${ver(mal.precio)}`
        );
        console.log(
          `      ${TO}: como dato, contado al precio del último pago lo más que quedó debiendo fue ${maxViejo.toFixed(6)}${cualViejo ? ` (${cualViejo})` : ''}; ${sinPago} obras se dieron por terminadas un mes después del último pago, sin pagar ese resto, porque con el precio nuevo ya era menos que ${MIN}`
        );
        J.ve(
          vistos > 0 && !mal.mas.length,
          `${TO}: nunca se paga de más ni después de terminada (lo más que se pasó: ${(-minDebe).toExponential(1)})${ver(mal.mas)}`
        );
        J.ve(
          !mal.rojo.length,
          `${TO}: ninguna cuenta bajo cero y la plata cierra todos los días (peor desvío ${peor.toExponential(1)})${ver(mal.rojo)}`
        );
        J.ve(!mal.ficha.length, `${TO}: mientras sigue en obra, la ficha dice de 1 a 14 cuotas, nunca «0 de 14»${ver(mal.ficha)}`);
        {
          const cu = R2.P.at(-1).c,
            lee = l => {
              try {
                return FICHA({ obr: { left: l } });
              } catch (e) {
                return 'error: ' + e.message;
              }
            },
            poco = (1.01 * MIN) / cu,
            t0 = lee(poco),
            sinTecho = new Function(
              'a',
              FICHA.toString().match(/return ([^]+);\s*}$/)
                ? 'const nf = x => Math.abs(x) < .5 ? 0 : Math.round(x); return cifra(a.obr.left) + " de 14";'
                : 'return ""'
            );
          J.ve(
            parseInt(t0, 10) === 1 && parseInt(lee(2), 10) === 2 && parseInt(lee(2.4), 10) === 3 && parseInt(lee(14), 10) === 14,
            `${TO}: con lo mínimo que puede quedar por pagar sin que la casa se dé por terminada (${(poco * cu).toFixed(5)}, ${poco.toExponential(1)} de cuota) la ficha dice «${t0}»; con 2 cuotas, «${lee(2)}»; con 2,4, «${lee(2.4)}»`
          );
          J.ve(
            parseInt(sinTecho({ obr: { left: poco } }), 10) === 0 && !(0.006 <= MIN + 1e-9),
            '(control) si la ficha redondeara al más cercano diría «0 de 14» con ese resto, y la prueba lo vería; también una obra dada por terminada debiendo 0,006'
          );
        }
      }
    }
  }
}
{
  const sp = process.exitCode === 3;
  J.fin();
  if (duro) process.exitCode = 1;
  else if (sp && !process.exitCode) process.exitCode = 3;
}
