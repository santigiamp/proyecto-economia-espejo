/* Economía Espejo · a quien le falta un redondeo para un pago no se le da un préstamo.
   Lo que tiene que cumplir: si a una casa o a una empresa le falta para un pago una cantidad de puro redondeo (del orden de 1e-13, lo que deja la cuenta de la computadora),
   no saca la tarjeta, no pide un préstamo ni toca los billetes guardados: paga con lo que tiene. Si le falta de verdad, sí, como siempre: junta la plata con billetes, tarjeta o préstamo.
   Ninguna cuenta queda bajo cero más allá del redondeo, y la plata cierra.
   Cómo se prueba: (1) a cada casa y a cada empresa se le pide juntar (`fund`) lo que tiene más una falta, de redondeo o de verdad, y se mira qué cambió en el pueblo entero;
   (2) el pueblo vive desde que se crea hasta un año después de empezar la partida, y cada día se buscan préstamos o pagos con tarjeta «de 1» (lo que se pedía cuando faltaba un redondeo), cuentas bajo cero y que la plata cierre.
   Uso: node pruebas/justo.js [semilla] [--gente 400] [--sin taller,super] [--dias 365] [--corto, sin el año] [--todo] */
'use strict';
const vm = require('vm'),
  { abre, juez } = require('./carga.js'),
  informe = juez('Falta de redondeo'),
  ARG = process.argv.slice(2),
  pos = [],
  opciones = {};
for (let i = 0; i < ARG.length; i++)
  if (['--gente', '--sin', '--dias'].includes(ARG[i])) opciones[ARG[i].slice(2)] = ARG[++i];
  else if (ARG[i].startsWith('--')) opciones[ARG[i].slice(2)] = 1;
  else pos.push(ARG[i]);
const semilla = +(pos[0] || 7),
  GENTE = +opciones.gente || 0,
  DIAS = +opciones.dias || 365,
  { M: Motor, c: contexto } = abre(semilla),
  PAPEL = vm.runInContext('PAPEL', contexto),
  SIN = (opciones.sin || '').split(',').filter(k => Object.hasOwn(PAPEL, k)),
  internas = vm.runInContext('({ pay: pagaA, fund: reunePlata, stash: guardaBilletesEnCasa })', contexto);
const titulo = `semilla ${semilla}${GENTE ? `, ${GENTE} personas` : ''}${SIN.length ? `, sin ${SIN.join(', ')}` : ''}`,
  [fecha, PRIMER_DIA] = Motor.arranque(new Date(2026, 11, 24, 12));
Motor.ponFecha(fecha);
const W = Motor.creaPueblo(semilla, true, 'pais', { ...(SIN.length ? { sin: SIN } : {}), ...(GENTE ? { gente: GENTE } : {}) }),
  CRED = /^(Préstamo nuevo|Pago con tarjeta)$/,
  DE1 = pago => CRED.test(pago.k) && pago.x < 1 + 2e-6; // un crédito «de 1»: lo que salía cuando faltaba un redondeo
// qué cambió en un ensayo en el que no tenía que moverse nada
const seMovio = ({ quieto, deu, cash }) => (quieto ? '' : `algo se movió (deuda ${deu >= 0 ? '+' : ''}${deu}, billetes ${-cash}); `);
// las primeras fallas de una lista, y cuántas quedan sin mostrar
const primeras = (lista, cuantas) => {
  if (!lista.length) return '';
  const resto = lista.length > cuantas ? ` · y ${lista.length - cuantas} más` : '';
  return ' · ' + lista.slice(0, cuantas).join(' · ') + resto;
};
// ───────── (2) el pueblo, día por día, desde que se crea ─────────
const visto = { de1: [], cred: 0, peor: 0, dpeor: 0, min: 0, quien: '', dmin: 0, rojo: {} };
let alEmpezar = null;
const dia = copia => {
    copia.log = true;
    copia.ev = [];
    copia.tx = [];
    Motor.pasaUnDia(copia);
    const pagos = copia.ev;
    copia.ev = [];
    copia.tx = [];
    return pagos;
  },
  FIN = opciones.corto ? PRIMER_DIA : PRIMER_DIA + DIAS;
while (W.day < FIN) {
  const pagos = dia(W);
  if (W.day === PRIMER_DIA) {
    Motor.doceJustos(W);
    alEmpezar = structuredClone(W);
  }
  for (const pago of pagos)
    if (CRED.test(pago.k)) {
      visto.cred++;
      if (DE1(pago))
        visto.de1.push(`${pago.t} el día ${W.day}${W.day < PRIMER_DIA ? ' (antes de empezar la partida)' : ''}: «${pago.k}» de ${pago.x}`);
    }
  const desvio = Math.abs(Motor.revisaLasCuentas(W));
  if (!(desvio <= visto.peor)) {
    visto.peor = desvio;
    visto.dpeor = W.day;
  }
  for (const id in W.a) {
    const saldo = W.a[id].dep;
    if (saldo < visto.min) {
      visto.min = saldo;
      visto.quien = id;
      visto.dmin = W.day;
    }
    if (saldo < -1e-6 && !visto.rojo[id]) visto.rojo[id] = `${id} con ${saldo.toFixed(6)} el día ${W.day}`;
  }
}
if (!alEmpezar) alEmpezar = structuredClone(W);
const rojo = Object.values(visto.rojo),
  tramo = `${titulo}: desde que se crea el pueblo hasta ${opciones.corto ? 'empezar la partida' : `${DIAS} días después de empezar la partida`} (${W.day} días)`;
informe.ve(
  !visto.de1.length,
  `${tramo}, nadie sacó la tarjeta ni pidió un préstamo «de 1» por una falta de redondeo (hubo ${visto.cred} préstamos y pagos con tarjeta de verdad)${primeras(visto.de1, 4)}`
);
const deQuien = visto.quien ? ` de ${visto.quien} el día ${visto.dmin}` : '';
informe.ve(
  !rojo.length && visto.peor < 1e-6,
  `${tramo}, ninguna cuenta quedó bajo cero más allá del redondeo y la plata cerró todos los días (la cuenta más baja, ${visto.min.toExponential(1)}${deQuien}; peor desvío ${visto.peor.toExponential(1)} el día ${visto.dpeor})${primeras(rojo, 4)}`
);
if (!visto.cred) {
  console.log(`      ${titulo}: no se probó, en todo ese tiempo nadie usó la tarjeta ni pidió un préstamo`);
  process.exitCode = 3;
}
// ───────── (1) juntar la plata para un pago, con una falta de cada tamaño ─────────
{
  const ids = [
      ...Motor.hogares(alEmpezar)
        .filter(h => alEmpezar.a[h].np > 0 && h !== 'h19' && !alEmpezar.a[h].shut)
        .slice(0, 24),
      ...Motor.firmas(alEmpezar).filter(f => !alEmpezar.a[f].shut)
    ],
    REDONDEO = [0, 1e-13, 1e-11, 1e-9],
    VERDAD = [0.02, 0.6, 3, 40],
    GRIS = [1e-8, 1e-7, 5e-7, 2e-6, 1e-5, 1e-3];
  const sello = copia => JSON.stringify([copia.a, copia.newCred, copia.ev.length, copia.tx.length]),
    prueba = (id, falta, conBilletes) => {
      const copia = structuredClone(alEmpezar),
        cuenta = copia.a[id];
      if (conBilletes && cuenta.k === 'hogar' && cuenta.dep > 2) internas.stash(copia, id, cuenta.dep / 2);
      /* conBilletes: con la mitad de su plata en billetes guardados */ const tenia = cuenta.dep;
      let x = tenia + falta;
      if (!(x > tenia)) x = tenia + Math.max(Math.abs(tenia) * 2.3e-16, 5e-324) * 1;
      if (!(x > tenia)) x = tenia * (1 + 4.5e-16);
      const antesDeJuntar = { deu: cuenta.loan + (cuenta.card || 0), cash: cuenta.cash || 0 },
        antes = sello(copia),
        junto = internas.fund(copia, id, x),
        quieto = sello(copia) === antes;
      return {
        Q: copia,
        a: cuenta,
        D: tenia,
        x,
        falta: x - tenia,
        r: junto,
        quieto,
        deu: cuenta.loan + (cuenta.card || 0) - antesDeJuntar.deu,
        cash: antesDeJuntar.cash - (cuenta.cash || 0),
        aud: Math.abs(Motor.revisaLasCuentas(copia))
      };
    };
  // de redondeo: no cambia nada en el pueblo, y pagando lo que juntó queda en cero, no debajo
  {
    const mal = [];
    let pruebas = 0,
      conCash = 0,
      peorPago = 0;
    for (const id of ids)
      for (const conBilletes of [0, 1])
        for (const falta of REDONDEO) {
          if (conBilletes && alEmpezar.a[id].k !== 'hogar') continue;
          const ensayo = prueba(id, falta, conBilletes);
          pruebas++;
          if (ensayo.a.cash > 0) conCash++;
          let conLoJuntado = 0,
            conElEntero = 0;
          if (ensayo.r > 0.005) {
            const otraCopia = structuredClone(ensayo.Q);
            internas.pay(ensayo.Q, id, 'gob', ensayo.r, 'Prueba: paga lo que juntó');
            conLoJuntado = ensayo.Q.a[id].dep;
            internas.pay(otraCopia, id, 'gob', ensayo.x, 'Prueba: paga el pago entero');
            conElEntero = otraCopia.a[id].dep;
            peorPago = Math.min(peorPago, conLoJuntado, conElEntero);
          }
          if (!ensayo.quieto || !(ensayo.r <= ensayo.x) || !(ensayo.r >= ensayo.D - 1e-12) || conLoJuntado < -1e-12 || conElEntero < -1e-6)
            mal.push(
              `${id}, con ${ensayo.D} y una falta de ${ensayo.falta.toExponential(1)}: ${seMovio(ensayo)}juntó ${ensayo.r}; después de pagar quedó con ${conLoJuntado} o ${conElEntero}`
            );
        }
    informe.ve(
      pruebas > 0 && !mal.length,
      `${titulo}: con una falta de redondeo (de una cuenta de computadora a 1e-9) nadie saca la tarjeta, pide un préstamo ni toca sus billetes: en ${pruebas} pruebas con ${ids.length} casas y empresas (${conCash} con billetes guardados) no se movió nada en el pueblo, y después de pagar la cuenta más baja quedó en ${peorPago.toExponential(1)}${primeras(mal, 3)}`
    );
  }
  // de verdad: quien puede, junta la plata (billetes, tarjeta o préstamo) y le alcanza; la deuda nueva y los billetes usados cubren lo que faltaba
  {
    const mal = [];
    let pruebas = 0,
      cubrio = 0,
      nada = 0,
      parte = 0,
      peor = 0;
    const por = {};
    for (const id of ids)
      for (const conBilletes of [0, 1])
        for (const falta of VERDAD) {
          if (conBilletes && alEmpezar.a[id].k !== 'hogar') continue;
          const ensayo = prueba(id, falta, conBilletes);
          pruebas++;
          peor = Math.max(peor, ensayo.aud);
          const alcanzo = ensayo.r >= ensayo.x - 1e-9;
          if (alcanzo) {
            cubrio++;
            por[falta] = (por[falta] || 0) + 1;
            if (!(ensayo.a.dep >= ensayo.x - 1e-9) || !(ensayo.deu + ensayo.cash >= ensayo.falta - 1e-9) || ensayo.quieto)
              mal.push(
                `${id}, con una falta de ${falta}: dice que juntó ${ensayo.r} de ${ensayo.x} con ${ensayo.a.dep} en la cuenta (deuda nueva ${ensayo.deu}, billetes usados ${ensayo.cash})`
              );
          } else if (ensayo.quieto) nada++;
          else {
            parte++;
            if (!(ensayo.a.dep >= ensayo.D - 1e-9))
              mal.push(`${id}, con una falta de ${falta}: quedó con menos de lo que tenía (${ensayo.a.dep} y tenía ${ensayo.D})`);
          }
          if (ensayo.a.dep < -1e-9) mal.push(`${id} quedó bajo cero: ${ensayo.a.dep}`);
        }
    if (!cubrio) {
      console.log(`      ${titulo}: no se probó la falta de verdad: nadie pudo juntar plata (¿no hay crédito en este pueblo?)`);
      process.exitCode = 3;
    } else {
      const porTamaño = VERDAD.map(g => `${g}: ${por[g] || 0}`).join(', ');
      informe.ve(
        !mal.length && peor < 1e-6 && VERDAD.every(g => por[g] > 0),
        `${titulo}: con una falta de verdad (${VERDAD.join(', ')}) sí: en ${pruebas} pruebas, ${cubrio} veces juntó la plata con billetes, tarjeta o préstamo y le alcanzó, ${parte} juntó una parte y ${nada} no tenía de dónde (por tamaño de la falta: ${porTamaño}); la plata cierra (${peor.toExponential(1)})${primeras(mal, 3)}`
      );
    }
  }
  // entre el redondeo y un centavo: se cuenta, como dato
  console.log(
    `      ${titulo}: entre medio, como dato (cuántas de 16 casas piden crédito o tocan billetes): ` +
      GRIS.map(falta => `falta de ${falta}: ${ids.slice(0, 16).filter(id => !prueba(id, falta).quieto).length}`).join(' · ')
  );
  if (opciones.todo)
    for (const falta of [1e-13, 1e-5, 0.6]) {
      const ensayo = prueba(ids[0], falta);
      console.log(
        `      ${ids[0]}, con ${ensayo.D} y una falta de ${falta}: juntó ${ensayo.r} de ${ensayo.x}; deuda nueva ${ensayo.deu}, billetes usados ${ensayo.cash}, ${ensayo.quieto ? 'nada se movió' : 'algo se movió'}`
      );
    }
  {
    const pagos = [
        { k: 'Préstamo nuevo', x: 1, t: 'luz' },
        { k: 'Préstamo nuevo', x: 1.0000000000001, t: 'h3' },
        { k: 'Préstamo nuevo', x: 1.5, t: 'h3' },
        { k: 'Compra en el súper', x: 1, t: 'h3' }
      ],
      copia = structuredClone(alEmpezar),
      id = ids[0],
      antes = JSON.stringify(copia);
    copia.a[id].loan += 1;
    copia.a[id].dep += 1;
    copia.a[copia.a[id].bank].loans += 1;
    copia.a[copia.a[id].bank].deps += 1;
    informe.ve(
      pagos.filter(DE1).length === 2 && JSON.stringify(copia) !== antes && Math.abs(Motor.revisaLasCuentas(copia)) < 1e-6,
      '(control) si alguien pidiera un préstamo de 1 por un redondeo, la prueba lo vería, aunque la plata siga cerrando'
    );
  }
}
{
  const sinProbar = process.exitCode === 3;
  informe.fin();
  if (sinProbar && !process.exitCode) process.exitCode = 3;
}
