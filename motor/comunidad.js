/* Economía Espejo · Vínculos entre personas, ayuda, fondo común e iglesia. */
'use strict';

// ───────── vínculos entre personas ─────────
const PARENTESCOS = [
  ['h20', 'Yésica', 'h21', 'Ramona'],
  ['h18', 'Omar', 'h9', 'Esteban'],
  ['h4', 'Carla', 'h2', 'Raúl'],
  ['h29', 'Dora', 'h22', 'Nancy'],
  ['h26', 'Lorena', 'h24', 'Teresa'],
  ['h25', 'Juana', 'h24', 'Ramón'],
  ['h10', 'Gabriela', 'h15', 'Norma'],
  ['h16', 'Adriana', 'h14', 'Cecilia'],
  ['h28', 'Rubén', 'h27', 'Karina'],
  ['h1', 'Marta', 'h3', 'Nélida'],
  ['h7', 'Sofía', 'h6', 'Daniel'],
  ['h5', 'Beatriz', 'h13', 'Gustavo'],
  ['h11', 'Graciela', 'h12', 'Valeria'],
  ['h8', 'Federico', 'h17', 'Liliana'],
  ['h33', 'Susana', 'h22', 'Oscar'],
  ['h34', 'Claudia', 'h14', 'Ramiro'],
  ['h35', 'Romina', 'h34', 'Marcelo']
];
const cercaniaEntre = (W, persona, otra) =>
  persona.job && otra.job
    ? puesto(W, persona) === puesto(W, otra)
      ? 2
      : 0
    : persona.t === 'menor' && otra.t === 'menor' && persona.age >= 5 && otra.age >= 5 && Math.abs(persona.age - otra.age) < 3
      ? 2
      : 0; // comparten lugar de trabajo o curso
function armaAmistades(W) {
  // amistades de partida: compañeros, chicos del mismo curso y vecinos de edad parecida
  for (const [casa, nombre, otraCasa, otroNombre] of PARENTESCOS) {
    const persona = deCasa(W, casa).find(p => p.n === nombre),
      otra = deCasa(W, otraCasa).find(p => p.n === otroNombre);
    W.fam.push([persona.id, otra.id]);
    W.a[casa].kin = otraCasa;
  }
  const amigosDe = {},
    hazAmigos = (persona, otra) => {
      W.fr.push([persona.id, otra.id]);
      yaUnidos.add(clavePar(persona.id, otra.id));
      amigosDe[persona.id] = (amigosDe[persona.id] || 0) + 1;
      amigosDe[otra.id] = (amigosDe[otra.id] || 0) + 1;
    },
    afinidadBase = (persona, otra) =>
      cercaniaEntre(W, persona, otra) + (W.a[persona.h].niv === W.a[otra.h].niv ? 1 : 0) - Math.abs(persona.age - otra.age) / 15;
  const yaUnidos = new Set(),
    clavePar = (uno, otro) => (uno < otro ? uno + '_' + otro : otro + '_' + uno);
  for (const lazo of W.fam) yaUnidos.add(clavePar(lazo[0], lazo[1]));
  for (const persona of W.p)
    if (persona.age >= 5) {
      let primera = null,
        segunda = null; // los dos más afines. El azar suma uno como mucho: a quien ni así llega no hace falta mirarlo más
      for (const otra of W.p) {
        if (otra.h === persona.h || otra.age < 5 || otra.age < 18 !== persona.age < 18 || (amigosDe[otra.id] || 0) >= 4) continue;
        const afinidad = afinidadBase(persona, otra);
        if (segunda && afinidad + 1 <= segunda[1]) continue;
        if (yaUnidos.has(clavePar(persona.id, otra.id))) continue;
        const x = afinidad + azarFijo(W, 'am' + persona.id + '_' + otra.id);
        if (!primera || x > primera[1]) {
          segunda = primera;
          primera = [otra, x];
        } else if (!segunda || x > segunda[1]) segunda = [otra, x];
      }
      for (const z of [primera, segunda])
        if (z && (amigosDe[persona.id] || 0) < 3 && (z[1] > 0.8 || !amigosDe[persona.id])) hazAmigos(persona, z[0]);
    }
}
function cambianAmistades(W) {
  // una vez por mes: nacen amistades donde la gente se cruza y se enfrían las que ya no comparten nada
  const porNumero = new Map(W.p.map(p => [p.id, p])),
    siguen = lazo => porNumero.has(lazo[0]) && porNumero.has(lazo[1]),
    amigosDe = {};
  W.fam = W.fam.filter(siguen);
  W.fr = W.fr.filter(
    lazo =>
      siguen(lazo) &&
      (cercaniaEntre(W, porNumero.get(lazo[0]), porNumero.get(lazo[1])) || tiraDado(W, 'af' + lazo[0] + '_' + lazo[1]) > 0.006)
  );
  const yaUnidos = new Set([...W.fam, ...W.fr].map(f => Math.min(...f) + '_' + Math.max(...f)));
  for (const lazo of W.fr) for (const i of lazo) amigosDe[i] = (amigosDe[i] || 0) + 1;
  W.p.forEach((persona, i) => {
    if (persona.age >= 5)
      for (let j = i + 1; j < W.p.length && !((amigosDe[persona.id] || 0) > 4); j++) {
        const otra = W.p[j];
        if (otra.h === persona.h || (amigosDe[otra.id] || 0) > 4) continue;
        const chance = cercaniaEntre(W, persona, otra)
          ? 0.01
          : W.a[persona.h].niv === W.a[otra.h].niv && persona.age >= 18 && otra.age >= 18 && Math.abs(persona.age - otra.age) < 12
            ? 0.0008
            : 0;
        if (
          chance &&
          !yaUnidos.has(Math.min(persona.id, otra.id) + '_' + Math.max(persona.id, otra.id)) &&
          tiraDado(W, 'na' + persona.id + '_' + otra.id) < chance
        ) {
          W.fr.push([persona.id, otra.id]);
          amigosDe[persona.id] = (amigosDe[persona.id] || 0) + 1;
          amigosDe[otra.id] = (amigosDe[otra.id] || 0) + 1;
        }
      }
  });
}
const GID = new WeakMap(),
  porId = W => {
    let z = GID.get(W.p);
    if (!z || z.n !== W.p.length) GID.set(W.p, (z = { n: W.p.length, m: new Map(W.p.map(p => [p.id, p])) }));
    return z.m;
  };
const LAZOS = new WeakMap(); // en qué renglones de una lista de vínculos (W.fr o W.fam) está cada persona. No se guarda en el pueblo: se rehace si la lista cambia
function renglonesPorPersona(lazos) {
  let indice = LAZOS.get(lazos);
  if (!indice || indice.cuantos !== lazos.length) {
    indice = { cuantos: lazos.length, de: new Map() };
    lazos.forEach((lazo, renglon) => {
      for (const id of lazo) {
        const suyos = indice.de.get(id);
        if (suyos) suyos.push(renglon);
        else indice.de.set(id, [renglon]);
      }
    });
    LAZOS.set(lazos, indice);
  }
  return indice.de;
}
const lazosDePersona = (lazos, id) => (renglonesPorPersona(lazos).get(id) || []).map(renglon => lazos[renglon]);
function lazosDeCasa(W, lazos, casa) {
  // los vínculos de quienes viven en una casa, en el orden de la lista
  const indice = renglonesPorPersona(lazos),
    renglones = new Set(deCasa(W, casa).flatMap(persona => indice.get(persona.id) || []));
  return [...renglones].sort((a, b) => a - b).map(renglon => lazos[renglon]);
}
function quienesAyudan(W, casa) {
  // hogares a los que se les puede pedir una mano: primero parientes, después amigos
  const grados = {},
    porNumero = porId(W);
  for (const [lazos, grado] of [
    [W.fam, 1],
    [W.fr, 0]
  ])
    for (const lazo of lazosDeCasa(W, lazos, casa)) {
      const persona = porNumero.get(lazo[0]),
        otra = porNumero.get(lazo[1]);
      if (!persona || !otra || persona.h === otra.h) continue;
      const otraCasa = persona.h === casa ? otra.h : otra.h === casa ? persona.h : null;
      if (otraCasa && !(grados[otraCasa] >= grado) && (grado || (persona.age >= 18 && otra.age >= 18))) grados[otraCasa] = grado;
    }
  return Object.entries(grados)
    .map(([g, k]) => ({ h: g, kin: !!k }))
    .sort((x, y) => y.kin - x.kin || W.a[y.h].dep - W.a[x.h].dep);
}
function daPlataAOtraCasa(W, quienDa, quienRecibe, x, esPrestamo, parientes) {
  // plata de un hogar a otro, regalada o prestada
  const cuentaDa = W.a[quienDa],
    cuentaRecibe = W.a[quienRecibe];
  if (!cuentaDa || !cuentaRecibe || quienDa === quienRecibe || !cuentaDa.np || !cuentaRecibe.np) return 0;
  if (parientes === undefined) parientes = quienesAyudan(W, quienDa).some(z => z.h === quienRecibe && z.kin);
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
  for (const z of quienesAyudan(W, casa)) {
    if (juntado >= x - 1) break;
    const ayudante = W.a[z.h],
      puedeDar =
        ((Math.max(0, ayudante.dep - 1.3 * (ayudante.fijo || 400)) * reglaPara(W, 'mano', z.h)) / 100) *
        (z.kin ? 0.5 : 0.25) *
        Ficha.mano(W, z.h, z.kin),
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
const elSacerdote = W => W.p.find(p => p.job === 'igl' && !p.sick && !p.away); // sin sacerdote nadie reparte
const vaAMisa = (W, casa) => !!W.a[casa].cat; // hogares que forman la comunidad católica
// La comunidad la forman personas, no casas. p.fe: 2 los que están siempre, 1 los que se acercaron, 0 el resto. Un hogar es de la comunidad si va alguien de la casa.
const NUCLEO = 12,
  creer = (W, casa) => {
    W.a[casa].cat = casa === 'h19' || deCasa(W, casa).some(p => p.fe) ? 1 : 0;
  },
  puede = persona => persona.age >= 14 && persona.job !== 'igl';
function nucleo(W) {
  // los que están desde el comienzo, uno por casa
  Ficha.doce(
    W.p,
    p => p.h,
    p => p.age,
    p => p.h === FIJA,
    p => azarFijo(W, 'fe' + p.h) + azarFijo(W, 'fp' + p.id) / 1e3
  );
  alDia(W);
}
function alDia(W) {
  for (const casa of hogares(W)) {
    creer(W, casa);
    W.a[casa].cat0 = W.a[casa].cat;
  }
}
function doceJustos(W) {
  // al empezar a jugar son doce: los del comienzo y, si falta alguno, otro en su lugar
  let cantidad = 0;
  for (const persona of W.p)
    if (persona.fe === 2 && cantidad < NUCLEO) cantidad++;
    else persona.fe = 0;
  if (cantidad < NUCLEO)
    for (const persona of W.p
      .filter(p => puede(p) && p.age >= 18 && !p.fe)
      .sort((x, y) => azarFijo(W, 'fe' + y.id) - azarFijo(W, 'fe' + x.id))
      .slice(0, NUCLEO - cantidad))
      persona.fe = 2;
  alDia(W);
}
function seAcercan(W) {
  // una vez por mes: la fe se contagia por los vínculos y por la ayuda recibida; quien se acercó puede dejar de ir. Los de siempre se quedan
  if (W.com !== 'todos' && W.com !== 'nadie') {
    const porNumero = new Map(W.p.map(p => [p.id, p])),
      conFeCerca = {},
      hayCura = !!elSacerdote(W),
      casasConFe = new Set(W.p.filter(p => p.fe).map(p => p.h));
    for (const lazo of [...W.fam, ...W.fr]) {
      const persona = porNumero.get(lazo[0]),
        otra = porNumero.get(lazo[1]);
      if (!persona || !otra) continue;
      if (persona.fe) conFeCerca[otra.id] = (conFeCerca[otra.id] || 0) + 1;
      if (otra.fe) conFeCerca[persona.id] = (conFeCerca[persona.id] || 0) + 1;
    }
    for (const persona of W.p) {
      if (!puede(persona) || persona.fe === 2) continue;
      const suerte = tiraDado(W, 'fe' + persona.id),
        cuenta = W.a[persona.h];
      if (persona.fe) {
        if (suerte < (hayCura ? 0.07 : 0.25)) persona.fe = 0;
      } else if (
        hayCura &&
        suerte <
          0.004 * Math.min(3, conFeCerca[persona.id] || 0) +
            (casasConFe.has(persona.h) ? 0.02 : 0) +
            (W.day - (cuenta.ayu || -999) < 60 ? 0.03 : 0)
      )
        persona.fe = 1;
    }
    const deSiempre = W.p.filter(p => p.fe === 2).length;
    if (deSiempre < NUCLEO) for (const persona of W.p.filter(p => p.fe === 1).slice(0, NUCLEO - deSiempre)) persona.fe = 2; // si falta alguno de los de siempre, ocupa su lugar quien ya venía
  } else if (W.com === 'todos') for (const persona of W.p) if (puede(persona) && !persona.fe) persona.fe = 1;
  for (const casa of hogares(W)) creer(W, casa);
}
function cambiaLaComunidadDe(W, cual) {
  // quiénes la forman: 'algunos' (los del comienzo), 'todos', 'nadie', o un hogar que entra o sale
  if (cual === FIJA || cual === 'h19') return;
  const esDelAutor = persona => persona.h === FIJA;
  if (W.a[cual]) {
    const entra = !W.a[cual].cat;
    for (const persona of W.p) if (persona.h === cual && puede(persona)) persona.fe = entra ? 1 : 0;
    creer(W, cual);
    W.com = 'elegidos';
    anotaNovedad(W, cual, `${W.a[cual].n} ${entra ? 'entró a' : 'dejó'} la comunidad católica.`, 'regla');
    return;
  }
  W.com = cual;
  if (cual === 'algunos') nucleo(W);
  else for (const persona of W.p) if (!esDelAutor(persona)) persona.fe = cual === 'todos' && puede(persona) ? persona.fe || 1 : 0;
  for (const casa of hogares(W)) creer(W, casa);
  anotaNovedad(
    W,
    'igl',
    cual === 'todos'
      ? 'Todo el pueblo entró a la comunidad católica.'
      : cual === 'nadie'
        ? 'La iglesia se quedó casi sin gente.'
        : 'La comunidad católica vuelve a ser la del comienzo.',
    'regla'
  );
}
const austero = W => Math.max(60, W.a.h19.fijo || 200); // lo mínimo del mes en la casa parroquial: comida, luz, agua, gas y remedios
function sustento(W) {
  // el sacerdote no cobra sueldo: una vez por semana sale de las donaciones lo justo para comer y sostener la casa. Si no hay donaciones, no hay
  const parroquial = W.a.h19;
  if (parroquial.np && W.a.igl.dep > 0)
    pagaA(W, 'igl', 'h19', Math.min(W.a.igl.dep, Math.max(0, 0.6 * austero(W) - parroquial.dep)), 'Sustento del sacerdote');
}
const dona = (W, casa) =>
  casa === 'h19' ? 0 : vaAMisa(W, casa) ? 1 : quienesAyudan(W, casa).some(z => vaAMisa(W, z.h) && z.h !== FIJA) ? 0.3 : 0; // quien no va pone algo si va alguien cercano
const ingresoPorAdulto = (W, casa) => (W.a[casa].y - (W.a[casa].fcs || 0)) / Math.max(0.3, W.a[casa].ae); // ingreso por persona adulta, sin contar el fondo
function fondoComun(W, casas) {
  // cada mes: los que ganan más que el promedio de la comunidad aportan una parte de esa diferencia, y se reparte entre los que ganan menos, según cuánto les falta para llegar al promedio
  const miembros = casas.filter(h => h !== 'h19' && vaAMisa(W, h) && W.a[h].np),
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
const known = (W, casa) => vaAMisa(W, casa) || !!W.a[casa].sin || quienesAyudan(W, casa).some(z => vaAMisa(W, z.h)); // el sacerdote conoce a los que van, a los parientes y amigos de ellos, y recorre la villa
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
      solidaria = vaAMisa(W, casa) ? reglaPara(W, 'sol', casa) / 100 : 0;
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
  const necesitados = casas.filter(h => faltanteDeComida(W, h) > 0 && known(W, h)),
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
        Math.min(deuda.x, Math.max(0, sobra), Math.max(40, deuda.x * 0.34) * Ficha.palabra(W, deuda.t)),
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
        tiraDado(W, 'per' + deuda.f + deuda.t) < 0.25 * Ficha.perdon(W, deuda.f)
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
      if (!deuda.kin) {
        const casaDe = new Map(W.p.map(p => [p.id, p.h]));
        W.fr = W.fr.filter(lazo => !(lazo.some(i => casaDe.get(i) === deuda.f) && lazo.some(i => casaDe.get(i) === deuda.t)));
      }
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
function conocidoEnLaEmpresa(W, empresa, persona) {
  // alguien de su casa, un amigo o un pariente que trabaja ahí
  const porNumero = porId(W),
    trabajaAhi = otra => otra && otra !== persona && otra.job === empresa,
    delOtroLado = lazo => porNumero.get(lazo[0] === persona.id ? lazo[1] : lazo[0]);
  return (
    deCasa(W, persona.h).find(trabajaAhi) ||
    lazosDePersona(W.fr, persona.id).map(delOtroLado).find(trabajaAhi) ||
    lazosDePersona(W.fam, persona.id).map(delOtroLado).find(trabajaAhi)
  );
}
const referenteDeCasa = (W, casa) => {
  // el adulto que más gana: el vínculo entre casas se anota entre ellos
  const adultos = deCasa(W, casa).filter(p => p.age >= 18);
  return adultos.sort((x, y) => y.w - x.w)[0];
};
function anotaVinculo(vinculos, persona, otra, tipo, detalle) {
  if (persona && otra && persona !== otra) vinculos.push([persona.id, otra.id, tipo, detalle]);
}
function vinculosDeTodosLosDias(W, vinculos, jefes) {
  // los que viven, trabajan o van a la escuela juntos
  W.p.forEach((persona, i) => {
    for (let j = i + 1; j < W.p.length; j++) {
      const otra = W.p[j];
      if (persona.h === otra.h) anotaVinculo(vinculos, persona, otra, 'fam', persona.par === otra.id ? 'Pareja' : 'Viven juntos');
      if (persona.job && otra.job && puesto(W, persona) === puesto(W, otra))
        anotaVinculo(
          vinculos,
          persona,
          otra,
          'tra',
          jefes.get(otra) === persona
            ? `${persona.n} dirige a ${otra.n}`
            : jefes.get(persona) === otra
              ? `${otra.n} dirige a ${persona.n}`
              : 'Trabajan juntos'
        );
      if (
        persona.t === 'menor' &&
        otra.t === 'menor' &&
        persona.age >= 5 &&
        otra.age >= 5 &&
        persona.h !== otra.h &&
        Math.abs(persona.age - otra.age) < 3
      )
        anotaVinculo(vinculos, persona, otra, 'esc', sinLugar(W, PAPEL.escuela) ? 'Tienen edades parecidas' : 'Van juntos a la escuela');
    }
  });
}
function vinculosDeFamiliaYAmistad(W, vinculos) {
  const porNumero = new Map(W.p.map(p => [p.id, p]));
  for (const lazo of W.fam)
    if (porNumero.has(lazo[0]) && porNumero.has(lazo[1]) && porNumero.get(lazo[0]).h !== porNumero.get(lazo[1]).h)
      anotaVinculo(vinculos, porNumero.get(lazo[0]), porNumero.get(lazo[1]), 'fam', 'Son parientes');
  for (const lazo of W.fr)
    if (porNumero.has(lazo[0]) && porNumero.has(lazo[1]))
      anotaVinculo(vinculos, porNumero.get(lazo[0]), porNumero.get(lazo[1]), 'ami', 'Son amigos');
}
function vinculosDeAlquiler(W, vinculos) {
  for (const casa of hogaresHabitados(W)) {
    const casero = W.a[casa].alq;
    if (casero && W.a[casero].k === 'hogar')
      anotaVinculo(vinculos, referenteDeCasa(W, casa), referenteDeCasa(W, casero), 'alq', 'Inquilino y dueño de la casa');
  }
}
function vinculosDeSociedad(W, vinculos) {
  for (const empresa in W.own) {
    const socios = Object.keys(W.own[empresa])
      .filter(h => W.a[h].k === 'hogar' && W.own[empresa][h] > 0.08)
      .map(casa => referenteDeCasa(W, casa))
      .filter(Boolean);
    socios.forEach((persona, i) => {
      for (const otro of socios.slice(i + 1)) anotaVinculo(vinculos, persona, otro, 'soc', 'Son socios en ' + W.a[empresa].n);
      for (const otra of W.p)
        if (otra.job === empresa && otra.h !== persona.h)
          anotaVinculo(vinculos, persona, otra, 'soc', 'Dueño y empleado de ' + W.a[empresa].n);
    });
  }
}
function vinculosDeDeuda(W, vinculos) {
  for (const deuda of W.lent)
    if (deuda.x > 0.5)
      anotaVinculo(
        vinculos,
        referenteDeCasa(W, deuda.f),
        referenteDeCasa(W, deuda.t),
        'pre',
        `${W.a[deuda.t].s} le debe $${plataAbreviada(Math.round(deuda.x))} a ${W.a[deuda.f].s}`
      );
}
function todosLosVinculos(W) {
  // todos los vínculos entre personas: [id, id, tipo, detalle]
  const vinculos = [],
    jefes = new Map(W.p.filter(p => p.job).map(p => [p, jefeDe(W, p)]));
  vinculosDeTodosLosDias(W, vinculos, jefes);
  vinculosDeFamiliaYAmistad(W, vinculos);
  vinculosDeAlquiler(W, vinculos);
  vinculosDeSociedad(W, vinculos);
  for (const [persona, jefe] of jefes)
    if (jefe && place(jefe) !== place(persona)) anotaVinculo(vinculos, jefe, persona, 'tra', `${jefe.n} dirige a ${persona.n}`);
  vinculosDeDeuda(W, vinculos);
  return vinculos;
}
