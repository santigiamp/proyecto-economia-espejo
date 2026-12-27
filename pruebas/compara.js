/* Economía Espejo · compara el motor de dos carpetas, día por día, con la misma semilla.
   Sirve para medir un cambio del motor contra la versión anterior: la otra carpeta es una copia aparte (`git worktree add --detach /otra/carpeta <commit>`, que después se borra),
   o una copia de `motor/`, `vida/`, `clima/` e `index.html` con un solo cambio deshecho, para saber cuál de varios cambios mueve el pueblo.
   Dice si los dos pueblos son idénticos o desde qué día se separan, cuál es el primer pago distinto de ese día y qué cuentas quedaron distintas,
   y cuánto se movió al final: precios, dólar, reservas, empleo, plata de las casas y de las empresas. Se mira también el año ya vivido antes de empezar la partida.
   Uso: node pruebas/compara.js carpetaBase carpeta1 [carpeta2 ...] [--semilla 7] [--gente 400] [--sin taller,super] [--dias 365]
        «.» es este repositorio. Cada carpeta se compara contra la base. Sale con 1 si alguna se separa (no es un error: es el dato).
        --control: comprueba que la comparación puede fallar (la base contra sí misma da idéntico, y con un peso movido a mano se nota). */
'use strict';
const fs = require('fs'),
  path = require('path'),
  vm = require('vm'),
  { RAIZ } = require('./carga.js'),
  ARG = process.argv.slice(2),
  pos = [],
  opciones = {};
for (let i = 0; i < ARG.length; i++)
  if (['--gente', '--dias', '--sin', '--semilla'].includes(ARG[i])) opciones[ARG[i].slice(2)] = ARG[++i];
  else if (ARG[i].startsWith('--')) opciones[ARG[i].slice(2)] = 1;
  else pos.push(ARG[i]);
const semilla = +(opciones.semilla || 7),
  DIAS = +opciones.dias || 365,
  GENTE = +opciones.gente || 0,
  SIN = (opciones.sin || '').split(',').filter(Boolean);
if (opciones.control) pos.splice(0, pos.length, '.', '.');
if (pos.length < 2) {
  console.log('Uso: node pruebas/compara.js carpetaBase carpeta1 [carpeta2 ...] [--semilla 7] [--gente 400] [--sin a,b] [--dias 365]');
  process.exit(2);
}
// abre el motor de una carpeta cualquiera, igual que `abre` en carga.js
const abreEn = raiz => {
  let z = semilla * 7919 + 1;
  const matematica = Object.create(null);
  for (const clave of Object.getOwnPropertyNames(Math)) matematica[clave] = Math[clave];
  matematica.random = () => (z = (z * 16807) % 2147483647) / 2147483647;
  const ventana = {},
    contexto = { window: ventana, console, Math: matematica, Intl, Date, performance, setTimeout, structuredClone };
  contexto.globalThis = contexto;
  vm.createContext(contexto);
  const archivos = [...fs.readFileSync(path.join(raiz, 'index.html'), 'utf8').matchAll(/<script src="([^"]+)"/g)]
    .map(m => m[1])
    .filter(f => /^(motor|vida|clima)\//.test(f));
  vm.runInContext(archivos.map(f => fs.readFileSync(path.join(raiz, f), 'utf8')).join('\n;\n') + '\n;window.Motor = Motor;', contexto, {
    filename: 'motor'
  });
  return ventana.Motor;
};
const titulo = `semilla ${semilla}${GENTE ? `, ${GENTE} personas` : ''}${SIN.length ? `, sin ${SIN.join(', ')}` : ''}`,
  porcentaje = parte =>
    parte === 0 ? '0%' : Math.abs(parte) >= 1e-5 ? (parte * 100).toFixed(4) + '%' : (parte * 100).toExponential(1) + '%',
  variacion = (uno, base) => (base ? porcentaje(uno / base - 1) : uno === base ? '0%' : 'sin base'),
  numero = x => x.toLocaleString('es', { maximumFractionDigits: 2 });
const corridas = pos.map(carpeta => {
  const raiz = carpeta === '.' ? RAIZ : path.resolve(carpeta),
    Motor = abreEn(raiz),
    [fecha, primerDia] = Motor.arranque(new Date(2026, 11, 24, 12));
  Motor.ponFecha(fecha);
  const W = Motor.creaPueblo(semilla, true, 'pais', { ...(SIN.length ? { sin: SIN } : {}), ...(GENTE ? { gente: GENTE } : {}) });
  return { d: carpeta, M: Motor, W, d1: primerDia, ev: [], sep: null, peor: {}, aud: 0, daud: 0 };
});
const foto = corrida => JSON.stringify([corrida.W.a, corrida.W.tc, corrida.W.cpi, corrida.W.p.length, corrida.W.aus || 0, corrida.W.px]),
  mide = corrida => {
    const W = corrida.W,
      Motor = corrida.M,
      adultos = W.p.filter(p => p.age >= 18 && p.age < 65),
      firmas = (Motor.firmas ? Motor.firmas(W) : Motor.EMPRESAS).filter(f => W.a[f] && !W.a[f].shut);
    return {
      precios: W.cpi,
      dolar: W.tc,
      reservas: W.a.bc.usd,
      'gente con trabajo': W.p.filter(p => p.job).length,
      'de 18 a 64 sin trabajo': adultos.filter(p => !p.job).length,
      personas: W.p.length,
      'plata de las casas': Motor.sumaDe(Motor.hogares(W).map(h => W.a[h].dep)),
      'plata de las empresas': Motor.sumaDe(firmas.map(f => W.a[f].dep)),
      'préstamos de los bancos': Motor.sumaDe(Motor.BANKS.map(b => W.a[b].loans)),
      'lo que dejó quien se fue': Motor.sumaDe(Motor.BANKS.map(b => (W.aus && W.aus[b]) || 0))
    };
  };
const paso = corrida => {
  const W = corrida.W;
  W.log = true;
  W.ev = [];
  W.tx = [];
  corrida.M.pasaUnDia(W);
  corrida.ev = W.ev;
  W.ev = [];
  W.tx = [];
  if (W.day === corrida.d1) corrida.M.doceJustos(W);
  const desvio = Math.abs(corrida.M.revisaLasCuentas(W));
  if (!(desvio <= corrida.aud)) {
    corrida.aud = desvio;
    corrida.daud = W.day;
  }
};
const pago = evento =>
    evento ? `${evento.f} → ${evento.t}, ${evento.x.toFixed(6)}, «${evento.k}»${evento.n ? ' (' + evento.n + ')' : ''}` : 'ninguno',
  campos = (A, B) => {
    const distintos = [];
    for (const id of new Set([...Object.keys(A.a), ...Object.keys(B.a)])) {
      const cuentaA = A.a[id] || {},
        cuentaB = B.a[id] || {};
      for (const dato of new Set([...Object.keys(cuentaA), ...Object.keys(cuentaB)]))
        if (typeof cuentaA[dato] !== 'object' && typeof cuentaB[dato] !== 'object' && cuentaA[dato] !== cuentaB[dato])
          distintos.push(`${id}.${dato}: ${cuentaA[dato]} y ${cuentaB[dato]}`);
    }
    return distintos;
  };
const B = corridas[0],
  FIN = B.d1 + DIAS;
if (opciones.control) corridas[1].d = '. (otra vez)';
console.log(
  `${titulo}: la partida empieza el día ${B.d1}; se compara desde que se crea el pueblo hasta el día ${FIN} (${DIAS} días de partida)`
);
while (B.W.day < FIN) {
  for (const corrida of corridas) paso(corrida);
  const fotoBase = foto(B);
  for (const corrida of corridas.slice(1)) {
    if (!corrida.sep && foto(corrida) !== fotoBase) {
      let i = 0;
      while (i < B.ev.length && i < corrida.ev.length && JSON.stringify(B.ev[i]) === JSON.stringify(corrida.ev[i])) i++;
      const cambiados = campos(B.W, corrida.W);
      corrida.sep = { d: B.W.day, i, a: B.ev[i], b: corrida.ev[i], n: [B.ev.length, corrida.ev.length], c: cambiados };
    }
    if (corrida.sep) {
      const medidaA = mide(B),
        medidaB = mide(corrida);
      for (const clave of ['precios', 'dolar', 'reservas', 'plata de las casas', 'plata de las empresas']) {
        const parte = medidaA[clave] ? Math.abs(medidaB[clave] / medidaA[clave] - 1) : 0;
        if (!(parte <= (corrida.peor[clave] || [0])[0])) corrida.peor[clave] = [parte, B.W.day];
      }
    }
  }
}
if (opciones.control) {
  const corrida = corridas[1],
    casa = corrida.M.hogares(corrida.W)[0];
  const limpio = !corrida.sep;
  corrida.W.a[casa].dep += 1;
  const loVe = foto(corrida) !== foto(B);
  console.log(
    `${limpio && loVe ? 'bien' : 'MAL '}  (control) ${titulo}: el motor contra sí mismo da idéntico en ${DIAS} días, y con un peso movido a mano en ${casa} la comparación lo ve`
  );
  process.exit(limpio && loVe ? 0 : 1);
}
let dist = 0;
const medidaBase = mide(B);
console.log(`      base ${B.d}: mayor desvío de la plata ${B.aud.toExponential(1)} (día ${B.daud})`);
for (const corrida of corridas.slice(1)) {
  const medida = mide(corrida);
  if (!corrida.sep) {
    console.log(`igual  ${titulo}: ${corrida.d} contra ${B.d}: idénticos todos los días, cuenta por cuenta`);
    continue;
  }
  dist++;
  const z = corrida.sep;
  console.log(
    `DISTINTO  ${titulo}: ${corrida.d} contra ${B.d}: se separan el día ${z.d} (${z.d < B.d1 ? `${B.d1 - z.d} días antes de empezar la partida` : `día ${z.d - B.d1} de la partida`})`
  );
  console.log(
    `      primer pago distinto de ese día (el número ${z.i + 1} de ${z.n[0]} y ${z.n[1]}): en ${B.d}: ${pago(z.a)} · en ${corrida.d}: ${pago(z.b)}`
  );
  console.log(
    `      ${z.c.length} datos de cuentas distintos al terminar ese día${z.c.length ? ': ' + z.c.slice(0, 6).join(' · ') + (z.c.length > 6 ? ' · …' : '') : ''}`
  );
  const movido = clave => {
    const antes = medidaBase[clave],
      ahora = medida[clave],
      cambio = `${ahora > antes ? '+' : ''}${(ahora - antes).toPrecision(3)}, ${variacion(ahora, antes)}`;
    return `${clave} ${numero(antes)} y ${numero(ahora)} (${ahora === antes ? 'igual' : cambio})`;
  };
  console.log(`      al final (día ${FIN}), ${B.d} y ${corrida.d}: ` + Object.keys(medidaBase).map(movido).join(' · '));
  console.log(
    `      lo más que se separaron en el camino: ` +
      Object.entries(corrida.peor)
        .map(([k, [r, d]]) => `${k} ${porcentaje(r)} (día ${d})`)
        .join(' · ') +
      ` · mayor desvío de la plata en ${corrida.d}: ${corrida.aud.toExponential(1)} (día ${corrida.daud})`
  );
}
process.exitCode = dist ? 1 : 0;
