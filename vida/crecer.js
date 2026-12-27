/* Economía Espejo · Nacer, cumplir años, estudiar, irse a vivir solo y llegar al pueblo. */
'use strict';

function naceUnHijo(W, { casas, nombre }) {
  let nacidos = 0;
  for (const casa of casas) {
    const adultos = deCasa(W, casa).filter(p => p.age >= 18 && p.age < 50);
    if (!adultos.length) continue;
    nacimiento(W, casa, adultos.find(p => p.par !== undefined) || adultos[0]);
    nacidos++;
  }
  if (!nacidos) return false;
  anotaNovedad(
    W,
    casas[0],
    nacidos === 1 ? `Nació ${W.p[W.p.length - 1].n} en la ${nombre}.` : `Nacieron ${nacidos} bebés en el pueblo.`,
    'bien'
  );
}
function nacimiento(W, casa, padre) {
  // sale a sus padres en la cara y en parte del carácter; el resto es suyo
  const trabaja = padre && padre.job ? padre : null;
  if (trabaja) trabaja.leave = 90;
  const semilla = (W.seed || 1) ^ (W.az || 0),
    clave = 'nace' + W.nid,
    esMujer = azarDeLaClave(semilla, clave) < 0.5,
    apellido = padre ? padre.ap : '',
    existentes = usados(W),
    nombre = Ficha.nombre(semilla, clave, 0, esMujer, n => existentes.has(n + ' ' + apellido) || deCasa(W, casa).some(q => q.n === n));
  W.born++;
  return creaPersona(W, casa, nombre, apellido, 0, 'menor', 'Bebé', {
    mu: esMujer ? 1 : 0,
    pa: padre ? [padre.id, ...(padre.par !== undefined ? [padre.par] : [])] : []
  });
}
function cumplenAños(W) {
  for (const persona of W.p.slice()) {
    persona.mm += W.r.env;
    while (persona.mm >= 12) {
      persona.mm -= 12;
      if (persona.fijo) continue;
      persona.age++;
      if (persona.age === 4) persona.pos = 'Estudiante';
      if (persona.t === 'menor' && persona.age >= 18) {
        persona.t = 'activo';
        persona.pos = 'Busca trabajo';
        anotaNovedad(W, persona.h, `${persona.n} ${persona.ap} cumplió 18 y sale a buscar trabajo.`, 'bien');
      }
    }
    if ((persona.t === 'activo' || persona.t === 'inactivo') && persona.age >= W.r.jubi && persona.job !== 'igl' && !persona.fijo)
      seJubila(W, persona);
    actualizaHogar(W, persona.h);
  }
}
function mudanzasDelMes(W) {
  // casas vacías: se mudan los jóvenes con trabajo; si no hay, llega gente de afuera
  const casa = paraQuien(W)[0] || (!W.a.h19.np && 'h19');
  if (!casa || tiraDado(W, 'mudanza') > 0.4) return;
  const vacantes = sumaDe([...firmas(W), ...BANKS].map(e => W.a[e].op || 0)),
    sinTrabajo = W.p.filter(p => p.t === 'activo' && !p.job).length;
  if (vacantes > 1 && sinTrabajo < 3 && W.r.lle) return ocupanCasaNueva(W, casa, []); // faltan brazos: corre la voz y vienen de afuera
  ocupanCasaNueva(
    W,
    casa,
    W.p
      .filter(
        persona =>
          persona.age >= 22 &&
          persona.age <= 40 &&
          persona.job &&
          persona.job !== 'igl' &&
          persona.par === undefined &&
          deCasa(W, persona.h).filter(q => q.age >= 18).length >= 3
      )
      .sort((x, y) => W.a[y.h].dep - W.a[x.h].dep)
  );
}
const seCansaDeBuscar = (W, persona) => tiraDado(W, 'ida' + persona.id) < W.r.ida / 100;
function mudaALosJovenes(W, casaNueva, listos) {
  // el primero de la lista se va a vivir solo, o en pareja si hay con quién
  const primera = listos[0],
    esCercano = x => x.h !== primera.h && Math.abs(x.age - primera.age) < 9,
    pareja = listos.find(x => esCercano(x) && mujer(x) !== mujer(primera)) || listos.find(esCercano),
    origen = primera.h,
    origenPareja = pareja && pareja.h;
  for (const x of [primera, pareja]) if (x) for (const z of W.p) if (z.h === x.h && z !== x) W.fam.push([x.id, z.id]);
  instalaUnaFamilia(
    W,
    casaNueva,
    pareja ? `Casa de ${primera.n} y ${pareja.n}` : `Casa de ${primera.n} ${primera.ap}`,
    pareja ? `${primera.n} y ${pareja.n}` : `${primera.n} ${primera.ap}`,
    origen
  );
  primera.h = casaNueva;
  if (pareja) {
    pareja.h = casaNueva;
    primera.par = pareja.id;
    pareja.par = primera.id;
  }
  mudo(W);
  for (const casa of [origen, origenPareja])
    if (casa) {
      actualizaHogar(W, casa);
      pagaA(W, casa, casaNueva, Math.min(W.a[casa].dep * 0.15, 700 * W.gIdx), 'Ayuda para mudarse');
    }
  actualizaHogar(W, casaNueva);
  W.a[casaNueva].y = sumaDe(
    deCasa(W, casaNueva)
      .slice()
      .map(x => x.w * 0.9)
  );
  anotaNovedad(
    W,
    casaNueva,
    `${primera.n}${pareja ? ' y ' + pareja.n + ' se fueron' : ' se fue'} a vivir ${pareja ? 'juntos' : 'por su cuenta'}.`,
    'bien'
  );
}
function llegaUnaFamilia(W, casaNueva) {
  // de afuera, en busca de trabajo
  const familia = Ficha.familia((W.seed || 1) ^ (W.az || 0), 'llega' + W.nid, {
      ya: usados(W),
      max: 16,
      busca: 1,
      nv: tiraDado(W, 'nivel') < 0.7 ? 1 : tiraDado(W, 'nivel2') < 0.5 ? 0 : 2,
      tipo: tiraDado(W, 'tipo') < 0.56 ? 'hijos' : tiraDado(W, 'tipo2') < 0.6 ? 'pareja' : tiraDado(W, 'tipo3') < 0.5 ? 'solo' : 'uno'
    }),
    apellido = familia.ap,
    gente = [];
  instalaUnaFamilia(W, casaNueva, familia.l.length > 1 ? 'Familia ' + apellido : `Casa de ${familia.l[0].n} ${apellido}`, apellido, null);
  for (const miembro of familia.l)
    gente.push(
      creaPersona(
        W,
        casaNueva,
        miembro.n,
        apellido,
        miembro.edad,
        miembro.edad < 18 ? 'menor' : 'activo',
        miembro.edad < 4 ? 'Bebé' : miembro.edad < 18 ? 'Estudiante' : 'Busca trabajo',
        { mu: miembro.mu, ge: miembro.ge, edu: miembro.edu, pa: miembro.pa.map(i => gente[i].id), f: miembro.f }
      )
    );
  if (familia.l[1] && familia.l[1].rol === 'b') {
    gente[0].par = gente[1].id;
    gente[1].par = gente[0].id;
  }
  W.a[casaNueva].y = 300 * W.gIdx;
  pagaA(W, 'ext', casaNueva, 500 * W.gIdx, 'Ahorros que traen');
  anotaNovedad(
    W,
    casaNueva,
    familia.l.length > 1 ? `Llegó la familia ${apellido} en busca de trabajo.` : `Llegó ${gente[0].n} ${apellido} en busca de trabajo.`,
    'bien'
  );
}
function ocupanCasaNueva(W, casaNueva, listos) {
  if (listos.length) mudaALosJovenes(W, casaNueva, listos);
  else if (
    listos.force ||
    tiraDado(W, 'llegan') < (W.r.lle / 12 / 0.4) * (W.p.filter(p => p.t === 'activo' && !p.job).length > 5 ? 0.3 : 1)
  )
    llegaUnaFamilia(W, casaNueva);
}
function estudian(W) {
  // lo que sabe cada uno: la computadora con internet es la diferencia
  for (const persona of W.p) {
    const cuenta = W.a[persona.h],
      conectado = cuenta.dur.compu && cuenta.net;
    let suma = 0;
    if (persona.t === 'menor' && persona.age >= 5)
      suma = (0.34 * W.escu + (conectado ? (0.22 * W.r.s_apr) / 100 : 0)) * (cuenta.cov < 0.7 ? 0.6 : 1) * W.r.env;
    else if (persona.t === 'activo') suma = 0.02 + (conectado ? (0.14 * W.r.s_apr) / 100 : 0) + (persona.job ? 0.02 : -0.05);
    const sabe = acotaEntre(persona.edu + suma, 5, 100),
      ganancia = sabe - persona.edu;
    persona.edu = sabe;
    if (persona.job && ganancia > 0) {
      const factor = 1 + ganancia * 0.004;
      persona.k *= factor;
      persona.b *= factor;
      persona.w *= factor;
    } // sabe más, rinde más y cobra más
  }
}
