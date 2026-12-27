/* Economía Espejo · La plata que pasa entre vecinos: ayuda, préstamos, fondo común y caja de la parroquia. Quién se conoce con quién es de la vida. */
'use strict';
function daPlataAOtraCasa(W, quienDa, quienRecibe, x, esPrestamo, parientes) {
  // plata de un hogar a otro, regalada o prestada
  const cuentaDa = W.a[quienDa],
    cuentaRecibe = W.a[quienRecibe];
  if (!cuentaDa || !cuentaRecibe || quienDa === quienRecibe || !cuentaDa.np || !cuentaRecibe.np) return 0;
  if (parientes === undefined) parientes = preguntas.quienesAyudan(W, quienDa).some(z => z.h === quienRecibe && z.kin);
  x = pagaA(
    W,
    quienDa,
    quienRecibe,
    Math.min(x, cuentaDa.dep),
    `${esPrestamo ? 'Préstamo' : 'Regalo'} entre ${parientes ? 'familiares' : 'amigos'}`
  );
  if (!x || !esPrestamo) return x;
  cuentaDa.cum += x;
  cuentaRecibe.cum -= x;
  const deuda = W.lent.find(l => l.f === quienDa && l.t === quienRecibe);
  if (deuda) deuda.x += x;
  else W.lent.push({ f: quienDa, t: quienRecibe, x, d: W.day, kin: parientes });
  return x;
}
function pideAyuda(W, casa, x, motivo) {
  // pide ayuda: cada uno da según lo que le sobra
  let juntado = 0;
  const cuenta = W.a[casa],
    ayudantes = [];
  if (sumaDe(W.lent.filter(l => l.t === casa).map(l => l.x)) > 1.5 * (cuenta.fijo || 400)) return 0;
  for (const z of preguntas.quienesAyudan(W, casa)) {
    if (juntado >= x - 1) break;
    const ayudante = W.a[z.h],
      puedeDar =
        ((Math.max(0, ayudante.dep - 1.3 * (ayudante.fijo || 400)) * reglaPara(W, 'mano', z.h)) / 100) *
        (z.kin ? 0.5 : 0.25) *
        preguntas.cuantoDaDeMas(W, z.h, z.kin),
      y = Math.min(x - juntado, puedeDar);
    if (y < 20) continue;
    const dado = daPlataAOtraCasa(W, z.h, casa, y, !(z.kin && y < 0.06 * ayudante.dep), z.kin);
    if (dado) {
      juntado += dado;
      ayudantes.push(ayudante.n);
    }
  }
  if (juntado)
    anotaNovedad(
      W,
      casa,
      `${cuenta.n} recibió $${plataAbreviada(Math.round(juntado))} de ${ayudantes.slice(0, 2).join(' y ')} para ${motivo}.`,
      ''
    );
  return juntado;
}
// ───────── la iglesia: acá no se compra ni se presta, no hay precios, intereses ni impuestos ─────────
const elSacerdote = W => W.p.find(p => p.job === 'igl' && !preguntas.estaEnfermo(p) && !preguntas.estaDeViaje(p)); // sin sacerdote nadie reparte
const austero = W => Math.max(60, W.a.h19.fijo || 200); // lo mínimo del mes en la casa parroquial: comida, luz, agua, gas y remedios
function sustento(W) {
  // el sacerdote no cobra sueldo: una vez por semana sale de las donaciones lo justo para comer y sostener la casa. Si no hay donaciones, no hay
  const parroquial = W.a.h19;
  if (parroquial.np && W.a.igl.dep > 0)
    pagaA(W, 'igl', 'h19', Math.min(W.a.igl.dep, Math.max(0, 0.6 * austero(W) - parroquial.dep)), 'Sustento del sacerdote');
}
const ingresoPorAdulto = (W, casa) => (W.a[casa].y - (W.a[casa].fcs || 0)) / Math.max(0.3, W.a[casa].ae); // ingreso por persona adulta, sin contar el fondo
function fondoComun(W, casas) {
  // cada mes: los que ganan más que el promedio de la comunidad aportan una parte de esa diferencia, y se reparte entre los que ganan menos, según cuánto les falta para llegar al promedio
  const miembros = casas.filter(h => h !== 'h19' && preguntas.esDeLaParroquia(W, h) && W.a[h].np),
    parteFondo = W.r.fon / 100;
  W.fon = { n: miembros.length, x: 0, put: 0, get: 0 };
  for (const casa of casas) W.a[casa].fc = 0;
  if (!parteFondo || miembros.length < 2) return;
  const promedio = sumaDe(miembros.map(h => ingresoPorAdulto(W, h) * W.a[h].ae)) / sumaDe(miembros.map(h => W.a[h].ae)),
    brecha = casa => (ingresoPorAdulto(W, casa) - promedio) * W.a[casa].ae;
  let pozo = 0;
  for (const casa of miembros)
    if (brecha(casa) > 1) {
      const cuenta = W.a[casa],
        x = pagaA(
          W,
          casa,
          'igl',
          Math.min(brecha(casa) * parteFondo, Math.max(0, cuenta.dep - 0.3 * (cuenta.fijo || 400))),
          'Aporte al fondo común'
        );
      if (x) {
        pozo += x;
        cuenta.fc = -x;
        W.fon.put++;
      }
    }
  const necesitados = miembros.filter(h => brecha(h) < -1),
    faltante = -sumaDe(necesitados.map(brecha));
  if (!faltante || !pozo) {
    W.fon.x = pozo;
    return;
  }
  for (const casa of necesitados) {
    const x = pagaA(W, 'igl', casa, (pozo * -brecha(casa)) / faltante, 'Ayuda del fondo común');
    W.a[casa].fc = x;
    W.fon.get++;
  }
  W.fon.x = pozo;
}
const faltanteDeComida = (W, casa) => {
  const cuenta = W.a[casa];
  return cuenta.np && cuenta.cov < 0.95
    ? (1 - cuenta.cov) * sumaDe(PRODUCTOS_DEL_PUEBLO.map((g, i) => consumoMensual(cuenta, i) * W.ps[i]))
    : 0;
};
function reparteLaComidaDeLaParroquia(W, casas) {
  // los sábados: cada uno acerca comida según lo que puede y el sacerdote la reparte según lo que falta
  const iglesia = W.a.igl,
    elSuper = W.a[PAPEL.super],
    acopio = iglesia.st || (iglesia.st = Array(CANTIDAD_DE_PRODUCTOS).fill(0));
  let donado = 0;
  for (const casa of casas) {
    const cuenta = W.a[casa],
      solidaria = preguntas.esDeLaParroquia(W, casa) ? reglaPara(W, 'sol', casa) / 100 : 0;
    if (!solidaria || cuenta.cov < 0.95 || cuenta.dep < 1.5 * (cuenta.fijo || 400)) continue;
    let x = 0;
    PRODUCTOS_DEL_PUEBLO.forEach((producto, i) => {
      const cantidad =
        acopio[i] > producto.q * 8 ? 0 : Math.min(((consumoMensual(cuenta, i) * 7) / 30) * solidaria * 1.5, elSuper.st[i] * 0.02);
      elSuper.st[i] -= cantidad;
      acopio[i] += cantidad;
      W.sale[i] += cantidad;
      x += cantidad * W.ps[i];
    });
    pagaA(W, casa, PAPEL.super, x, 'Comida para donar');
    elSuper.iva += (x * W.r.iva) / (100 + W.r.iva);
    W.cons += x;
    donado += x;
  }
  iglesia.don = (iglesia.don || 0) * 0.75 + donado;
  if (!elSacerdote(W)) return;
  const necesitados = casas.filter(h => faltanteDeComida(W, h) > 0 && preguntas.loConoceElSacerdote(W, h)),
    hacenFalta = PRODUCTOS_DEL_PUEBLO.map((producto, i) =>
      sumaDe(necesitados.map(h => ((consumoMensual(W.a[h], i) * 7) / 30) * (1 - W.a[h].cov)))
    ),
    alcanza = hacenFalta.map((n, i) => (n ? Math.min(1, acopio[i] / n) : 0));
  for (const casa of necesitados) {
    const cuenta = W.a[casa];
    let recibido = 0,
      pedido = 0;
    PRODUCTOS_DEL_PUEBLO.forEach((producto, i) => {
      const necesario = ((consumoMensual(cuenta, i) * 7) / 30) * (1 - cuenta.cov);
      acopio[i] -= necesario * alcanza[i];
      if (cuenta.al) cuenta.al[i] += necesario * alcanza[i];
      recibido += necesario * alcanza[i] * producto.p;
      pedido += necesario * producto.p;
    });
    if (pedido && recibido > 1) {
      cuenta.cov += ((1 - cuenta.cov) * 0.5 * recibido) / pedido;
      cuenta.vian = W.day;
    }
  }
  iglesia.fam = necesitados.length;
  for (let i = 0; i < CANTIDAD_DE_PRODUCTOS; i++) acopio[i] *= 0.93; // lo fresco no dura
}
function ayudasEntreCasas(W, casas) {
  // primero devuelve el que puede; después pide el que no llega
  for (const deuda of W.lent) {
    const cuenta = W.a[deuda.t],
      sobra = cuenta.dep - 0.9 * (cuenta.fijo || 400),
      y = pagaA(
        W,
        deuda.t,
        deuda.f,
        Math.min(deuda.x, Math.max(0, sobra), Math.max(40, deuda.x * 0.34) * preguntas.cumpleSuPalabra(W, deuda.t)),
        `Devolución entre ${deuda.kin ? 'familiares' : 'amigos'}`
      );
    if (y) {
      deuda.x -= y;
      W.a[deuda.f].cum -= y;
      cuenta.cum += y;
      deuda.p = W.day;
    }
  }
  if (W.r.cu_per > 50)
    for (const deuda of W.lent)
      if (
        deuda.x > 0.5 &&
        W.day - (deuda.p || deuda.d) > 90 &&
        W.a[deuda.f].dep > (W.a[deuda.f].fijo || 400) * 0.8 &&
        W.a[deuda.t].dep < (W.a[deuda.t].fijo || 400) &&
        tiraDado(W, 'per' + deuda.f + deuda.t) < 0.25 * preguntas.perdonaDeudas(W, deuda.f)
      ) {
        anotaNovedad(
          W,
          deuda.f,
          `${W.a[deuda.f].n} le perdonó a ${W.a[deuda.t].n} los $${plataAbreviada(Math.round(deuda.x))} que le debía.`,
          'bien'
        );
        perdonaPrestamo(W, deuda);
      }
  for (const deuda of W.lent)
    if (deuda.x > 0.5 && W.day - (deuda.p || deuda.d) > 540) {
      perdonaPrestamo(W, deuda);
      anotaNovedad(
        W,
        deuda.f,
        `${W.a[deuda.f].n} dio por perdida la plata que le prestó a ${W.a[deuda.t].n}${deuda.kin ? '' : ', y se terminó la amistad'}.`,
        'mal'
      );
      if (!deuda.kin) preguntas.seTerminaLaAmistad(W, deuda.f, deuda.t);
    }
  W.lent = W.lent.filter(deuda => {
    if (deuda.x > 0.5) return true;
    perdonaPrestamo(W, deuda);
    return false;
  });
  for (const casa of casas) {
    const cuenta = W.a[casa],
      gastoFijo = cuenta.fijo || 400;
    if (cuenta.cov < 0.88 && cuenta.dep < gastoFijo * 0.7) pideAyuda(W, casa, (1 - cuenta.cov) * 0.8 * gastoFijo, 'completar la compra');
    else if (cuenta.dep < 0.06 * gastoFijo) pideAyuda(W, casa, 0.25 * gastoFijo, 'llegar a fin de mes');
  }
}
const perdonaPrestamo = (W, deuda) => {
  W.a[deuda.f].cum -= deuda.x;
  W.a[deuda.t].cum += deuda.x;
  deuda.x = 0;
};
function perdonaLoQueDebe(W, casa) {
  for (const deuda of W.lent)
    if (deuda.t === casa) {
      const y = pagaA(W, casa, deuda.f, Math.min(deuda.x, W.a[casa].dep), `Devolución entre ${deuda.kin ? 'familiares' : 'amigos'}`);
      deuda.x -= y;
      W.a[deuda.f].cum -= y;
      W.a[casa].cum += y;
    }
  for (const deuda of W.lent) if (deuda.t === casa || deuda.f === casa) perdonaPrestamo(W, deuda);
  W.lent = W.lent.filter(l => l.x > 0);
}
