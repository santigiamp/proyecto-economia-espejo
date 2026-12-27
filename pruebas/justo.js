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
  J = juez('Falta de redondeo'),
  ARG = process.argv.slice(2),
  pos = [],
  op = {};
for (let i = 0; i < ARG.length; i++)
  if (['--gente', '--sin', '--dias'].includes(ARG[i])) op[ARG[i].slice(2)] = ARG[++i];
  else if (ARG[i].startsWith('--')) op[ARG[i].slice(2)] = 1;
  else pos.push(ARG[i]);
const s = +(pos[0] || 7),
  GENTE = +op.gente || 0,
  DIAS = +op.dias || 365,
  { M, c } = abre(s),
  PAPEL = vm.runInContext('PAPEL', c),
  SIN = (op.sin || '').split(',').filter(k => Object.hasOwn(PAPEL, k)),
  I = vm.runInContext('({ pay, fund: reunePlata, stash })', c);
const T = `semilla ${s}${GENTE ? `, ${GENTE} personas` : ''}${SIN.length ? `, sin ${SIN.join(', ')}` : ''}`,
  [ep, D1] = M.arranque(new Date(2026, 11, 24, 12));
M.ponFecha(ep);
const W = M.create(s, true, 'pais', { ...(SIN.length ? { sin: SIN } : {}), ...(GENTE ? { gente: GENTE } : {}) }),
  CRED = /^(Préstamo nuevo|Pago con tarjeta)$/,
  DE1 = e => CRED.test(e.k) && e.x < 1 + 2e-6; // un crédito «de 1»: lo que salía cuando faltaba un redondeo
// ───────── (2) el pueblo, día por día, desde que se crea ─────────
const Z = { de1: [], cred: 0, peor: 0, dpeor: 0, min: 0, quien: '', dmin: 0, rojo: {} };
let E = null;
const dia = Q => {
    Q.log = true;
    Q.ev = [];
    Q.tx = [];
    M.step(Q);
    const ev = Q.ev;
    Q.ev = [];
    Q.tx = [];
    return ev;
  },
  FIN = op.corto ? D1 : D1 + DIAS;
while (W.day < FIN) {
  const ev = dia(W);
  if (W.day === D1) {
    M.doceJustos(W);
    E = structuredClone(W);
  }
  for (const e of ev)
    if (CRED.test(e.k)) {
      Z.cred++;
      if (DE1(e)) Z.de1.push(`${e.t} el día ${W.day}${W.day < D1 ? ' (antes de empezar la partida)' : ''}: «${e.k}» de ${e.x}`);
    }
  const a = Math.abs(M.audit(W));
  if (!(a <= Z.peor)) {
    Z.peor = a;
    Z.dpeor = W.day;
  }
  for (const id in W.a) {
    const d = W.a[id].dep;
    if (d < Z.min) {
      Z.min = d;
      Z.quien = id;
      Z.dmin = W.day;
    }
    if (d < -1e-6 && !Z.rojo[id]) Z.rojo[id] = `${id} con ${d.toFixed(6)} el día ${W.day}`;
  }
}
if (!E) E = structuredClone(W);
const rojo = Object.values(Z.rojo),
  TR = `${T}: desde que se crea el pueblo hasta ${op.corto ? 'empezar la partida' : `${DIAS} días después de empezar la partida`} (${W.day} días)`;
J.ve(
  !Z.de1.length,
  `${TR}, nadie sacó la tarjeta ni pidió un préstamo «de 1» por una falta de redondeo (hubo ${Z.cred} préstamos y pagos con tarjeta de verdad)${Z.de1.length ? ' · ' + Z.de1.slice(0, 4).join(' · ') + (Z.de1.length > 4 ? ` · y ${Z.de1.length - 4} más` : '') : ''}`
);
J.ve(
  !rojo.length && Z.peor < 1e-6,
  `${TR}, ninguna cuenta quedó bajo cero más allá del redondeo y la plata cerró todos los días (la cuenta más baja, ${Z.min.toExponential(1)}${Z.quien ? ` de ${Z.quien} el día ${Z.dmin}` : ''}; peor desvío ${Z.peor.toExponential(1)} el día ${Z.dpeor})${rojo.length ? ' · ' + rojo.slice(0, 4).join(' · ') + (rojo.length > 4 ? ` · y ${rojo.length - 4} más` : '') : ''}`
);
if (!Z.cred) {
  console.log(`      ${T}: no se probó, en todo ese tiempo nadie usó la tarjeta ni pidió un préstamo`);
  process.exitCode = 3;
}
// ───────── (1) juntar la plata para un pago, con una falta de cada tamaño ─────────
{
  const ids = [
      ...M.hogares(E)
        .filter(h => E.a[h].np > 0 && h !== 'h19' && !E.a[h].shut)
        .slice(0, 24),
      ...M.firmas(E).filter(f => !E.a[f].shut)
    ],
    REDONDEO = [0, 1e-13, 1e-11, 1e-9],
    VERDAD = [0.02, 0.6, 3, 40],
    GRIS = [1e-8, 1e-7, 5e-7, 2e-6, 1e-5, 1e-3];
  const sello = Q => JSON.stringify([Q.a, Q.newCred, Q.ev.length, Q.tx.length]),
    prueba = (id, g, bil) => {
      const Q = structuredClone(E),
        a = Q.a[id];
      if (bil && a.k === 'hogar' && a.dep > 2) I.stash(Q, id, a.dep / 2);
      /* bil: con la mitad de su plata en billetes guardados */ const D = a.dep;
      let x = D + g;
      if (!(x > D)) x = D + Math.max(Math.abs(D) * 2.3e-16, 5e-324) * 1;
      if (!(x > D)) x = D * (1 + 4.5e-16);
      const b0 = { deu: a.loan + (a.card || 0), cash: a.cash || 0 },
        antes = sello(Q),
        r = I.fund(Q, id, x),
        quieto = sello(Q) === antes;
      return {
        Q,
        a,
        D,
        x,
        falta: x - D,
        r,
        quieto,
        deu: a.loan + (a.card || 0) - b0.deu,
        cash: b0.cash - (a.cash || 0),
        aud: Math.abs(M.audit(Q))
      };
    };
  // de redondeo: no cambia nada en el pueblo, y pagando lo que juntó queda en cero, no debajo
  {
    const mal = [];
    let n = 0,
      conCash = 0,
      peorPago = 0;
    for (const id of ids)
      for (const bil of [0, 1])
        for (const g of REDONDEO) {
          if (bil && E.a[id].k !== 'hogar') continue;
          const t = prueba(id, g, bil);
          n++;
          if (t.a.cash > 0) conCash++;
          let d1 = 0,
            d2 = 0;
          if (t.r > 0.005) {
            const Q2 = structuredClone(t.Q);
            I.pay(t.Q, id, 'gob', t.r, 'Prueba: paga lo que juntó');
            d1 = t.Q.a[id].dep;
            I.pay(Q2, id, 'gob', t.x, 'Prueba: paga el pago entero');
            d2 = Q2.a[id].dep;
            peorPago = Math.min(peorPago, d1, d2);
          }
          if (!t.quieto || !(t.r <= t.x) || !(t.r >= t.D - 1e-12) || d1 < -1e-12 || d2 < -1e-6)
            mal.push(
              `${id}, con ${t.D} y una falta de ${t.falta.toExponential(1)}: ${t.quieto ? '' : `algo se movió (deuda ${t.deu >= 0 ? '+' : ''}${t.deu}, billetes ${-t.cash}); `}juntó ${t.r}; después de pagar quedó con ${d1} o ${d2}`
            );
        }
    J.ve(
      n > 0 && !mal.length,
      `${T}: con una falta de redondeo (de una cuenta de computadora a 1e-9) nadie saca la tarjeta, pide un préstamo ni toca sus billetes: en ${n} pruebas con ${ids.length} casas y empresas (${conCash} con billetes guardados) no se movió nada en el pueblo, y después de pagar la cuenta más baja quedó en ${peorPago.toExponential(1)}${mal.length ? ' · ' + mal.slice(0, 3).join(' · ') + (mal.length > 3 ? ` · y ${mal.length - 3} más` : '') : ''}`
    );
  }
  // de verdad: quien puede, junta la plata (billetes, tarjeta o préstamo) y le alcanza; la deuda nueva y los billetes usados cubren lo que faltaba
  {
    const mal = [];
    let n = 0,
      cubrio = 0,
      nada = 0,
      parte = 0,
      peor = 0;
    const por = {};
    for (const id of ids)
      for (const bil of [0, 1])
        for (const g of VERDAD) {
          if (bil && E.a[id].k !== 'hogar') continue;
          const t = prueba(id, g, bil);
          n++;
          peor = Math.max(peor, t.aud);
          const ok = t.r >= t.x - 1e-9;
          if (ok) {
            cubrio++;
            por[g] = (por[g] || 0) + 1;
            if (!(t.a.dep >= t.x - 1e-9) || !(t.deu + t.cash >= t.falta - 1e-9) || t.quieto)
              mal.push(
                `${id}, con una falta de ${g}: dice que juntó ${t.r} de ${t.x} con ${t.a.dep} en la cuenta (deuda nueva ${t.deu}, billetes usados ${t.cash})`
              );
          } else if (t.quieto) nada++;
          else {
            parte++;
            if (!(t.a.dep >= t.D - 1e-9))
              mal.push(`${id}, con una falta de ${g}: quedó con menos de lo que tenía (${t.a.dep} y tenía ${t.D})`);
          }
          if (t.a.dep < -1e-9) mal.push(`${id} quedó bajo cero: ${t.a.dep}`);
        }
    if (!cubrio) {
      console.log(`      ${T}: no se probó la falta de verdad: nadie pudo juntar plata (¿no hay crédito en este pueblo?)`);
      process.exitCode = 3;
    } else
      J.ve(
        !mal.length && peor < 1e-6 && VERDAD.every(g => por[g] > 0),
        `${T}: con una falta de verdad (${VERDAD.join(', ')}) sí: en ${n} pruebas, ${cubrio} veces juntó la plata con billetes, tarjeta o préstamo y le alcanzó, ${parte} juntó una parte y ${nada} no tenía de dónde (por tamaño de la falta: ${VERDAD.map(g => `${g}: ${por[g] || 0}`).join(', ')}); la plata cierra (${peor.toExponential(1)})${mal.length ? ' · ' + mal.slice(0, 3).join(' · ') + (mal.length > 3 ? ` · y ${mal.length - 3} más` : '') : ''}`
      );
  }
  // entre el redondeo y un centavo: se cuenta, como dato
  console.log(
    `      ${T}: entre medio, como dato (cuántas de 16 casas piden crédito o tocan billetes): ` +
      GRIS.map(g => `falta de ${g}: ${ids.slice(0, 16).filter(id => !prueba(id, g).quieto).length}`).join(' · ')
  );
  if (op.todo)
    for (const g of [1e-13, 1e-5, 0.6]) {
      const t = prueba(ids[0], g);
      console.log(
        `      ${ids[0]}, con ${t.D} y una falta de ${g}: juntó ${t.r} de ${t.x}; deuda nueva ${t.deu}, billetes usados ${t.cash}, ${t.quieto ? 'nada se movió' : 'algo se movió'}`
      );
    }
  {
    const ev = [
        { k: 'Préstamo nuevo', x: 1, t: 'luz' },
        { k: 'Préstamo nuevo', x: 1.0000000000001, t: 'h3' },
        { k: 'Préstamo nuevo', x: 1.5, t: 'h3' },
        { k: 'Compra en el súper', x: 1, t: 'h3' }
      ],
      Q = structuredClone(E),
      id = ids[0],
      antes = JSON.stringify(Q);
    Q.a[id].loan += 1;
    Q.a[id].dep += 1;
    Q.a[Q.a[id].bank].loans += 1;
    Q.a[Q.a[id].bank].deps += 1;
    J.ve(
      ev.filter(DE1).length === 2 && JSON.stringify(Q) !== antes && Math.abs(M.audit(Q)) < 1e-6,
      '(control) si alguien pidiera un préstamo de 1 por un redondeo, la prueba lo vería, aunque la plata siga cerrando'
    );
  }
}
{
  const sp = process.exitCode === 3;
  J.fin();
  if (sp && !process.exitCode) process.exitCode = 3;
}
