/* Economía Espejo · Los vínculos entre personas: familia, amistades y quién le puede dar una mano a quién. */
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
function seTerminaLaAmistad(W, unaCasa, otraCasa) {
  const casaDe = new Map(W.p.map(p => [p.id, p.h])),
    esEntreEllas = lazo => lazo.some(i => casaDe.get(i) === unaCasa) && lazo.some(i => casaDe.get(i) === otraCasa);
  W.fr = W.fr.filter(lazo => !esEntreEllas(lazo));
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
