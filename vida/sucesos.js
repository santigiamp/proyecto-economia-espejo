/* Economía Espejo · Lo que se le puede hacer pasar a alguien desde afuera. Cada cosa va a donde corresponde: la vida o las cuentas del motor. */
'use strict';

// qué se le puede hacer pasar a alguien desde afuera; cada uno devuelve false si no se pudo
const SUCESOS_DE_VIDA = {
  enfermo: enfermaVecinos,
  trata: mandaATratarse,
  hijo: naceUnHijo,
  canasta: cambiaLaCanasta,
  muerte: muereOSeAccidenta,
  accidente: muereOSeAccidenta,
  jubila: dejaElTrabajo,
  despide: dejaElTrabajo,
  seva: dejaElTrabajo,
  plata: reparteDineroNuevo,
  loto: ganaLaLoto,
  compu: entregaCompus,
  choque: (W, { casas, x }) => casas.length === 1 && chocaElAuto(W, casas[0], x || 0.5),
  robo: (W, { casas }) => casas.length === 1 && leRobanElAuto(W, casas[0]),
  vendeauto: (W, { casas }) => casas.length === 1 && vendeAuto(W, casas[0]),
  incendio: incendiaLaCasa,
  acopio: adelantaCompras,
  vicio: cambiaElAnimo,
  futuro: cambiaElAnimo
};
function pasaEnLaVida(W, tipo, destino, x) {
  const { hh: casas, pp: personas } = destinos(W, destino || ''),
    varias = casas.length > 1,
    nombre = varias ? (destino ? GRUPOS[destino][0] : 'Todo el pueblo') : casas.length ? W.a[casas[0]].n : '';
  if (!casas.length) return false;
  if (!Object.hasOwn(SUCESOS_DE_VIDA, tipo)) return true;
  const salio = SUCESOS_DE_VIDA[tipo](W, { tipo, destino, casas, personas, varias, nombre, x });
  return salio === undefined ? true : salio;
}
// golpes que son de la gente: se suman a los de la economía (motor/golpes.js)
Object.assign(SACUDIDAS, {
  bebes: [
    'Nacen ocho bebés',
    'Más bocas hoy, más trabajadores dentro de 18 años',
    W => {
      const parejas = W.p.filter(p => p.par !== undefined && p.age >= 20 && p.age < 46 && p.id < p.par).slice(0, 8);
      if (!parejas.length) return false;
      parejas.forEach(p => nacimiento(W, p.h, p));
      anotaNovedad(W, 'gob', `Nacieron ${parejas.length} bebés.`, 'bien');
    }
  ],
  viejo: [
    'El pueblo envejece 10 años',
    'Todos cumplen diez años de golpe',
    W => {
      for (const persona of W.p) persona.mm += 120;
      anotaNovedad(W, 'gob', 'Pasaron diez años en un día: todos envejecieron.', 'regla');
    }
  ],
  joven: [
    'Llegan familias jóvenes',
    'Una por cada casa vacía',
    W => {
      const vacias = paraQuien(W);
      if (!vacias.length) return false;
      const listos = [];
      listos.force = 1;
      vacias.forEach((casa, i) => {
        W.seed += 17;
        ocupanCasaNueva(W, casa, listos);
        W.seed -= 17;
      });
    }
  ]
});
