/* Economía Espejo · La fe: quiénes forman la comunidad de la parroquia, quién se acerca y quién deja de ir. La caja de la parroquia es del motor (comunidad.js). */
'use strict';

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
const dona = (W, casa) =>
  casa === 'h19' ? 0 : vaAMisa(W, casa) ? 1 : quienesAyudan(W, casa).some(z => vaAMisa(W, z.h) && z.h !== FIJA) ? 0.3 : 0; // quien no va pone algo si va alguien cercano
const known = (W, casa) => vaAMisa(W, casa) || !!W.a[casa].sin || quienesAyudan(W, casa).some(z => vaAMisa(W, z.h)); // el sacerdote conoce a los que van, a los parientes y amigos de ellos, y recorre la villa
