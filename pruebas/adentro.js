/* Economía Espejo · pruebas de las casas por dentro: un día entero en cada una. Nadie atraviesa muebles ni paredes, y desde la puerta se llega a todo. */
'use strict';
const fs = require('fs'),
  path = require('path'),
  { abre, pueblo, juez, RAIZ } = require('./carga.js'),
  informe = juez('Casas por dentro');
const { w: ventana, c: contexto, M: Motor } = abre(7, 'pueblo/figuras.js', 'pueblo/edificios.js'),
  W = pueblo(Motor, 7),
  LUGARES = {};
for (const hallado of fs
  .readFileSync(path.join(RAIZ, 'pueblo/pueblo.js'), 'utf8')
  .matchAll(/\b(h\d+): [A-Z]?[^\n]{0,160}?'(country|villa)'/g))
  LUGARES[hallado[1]] = { k: hallado[2] };
let hora = 6;
const afuera = new Set();
ventana.Pueblo = contexto.Pueblo = {
  PLACES: LUGARES,
  get hora() {
    return hora;
  },
  dentro: hogar => W.p.filter(p => p.h === hogar && !p.away && !afuera.has(p.id)),
  que: () => null
};
require('vm').runInContext(fs.readFileSync(path.join(RAIZ, 'pueblo/interior.js'), 'utf8'), contexto, { filename: 'interior.js' });
const interiores = ventana.Interior,
  conteo = { mueble: 0, pared: 0, roce: 0, pasos: 0 },
  ejemplos = {},
  sinLlegar = [];
interiores.world = W;
const suma = (clase, detalle) => {
  conteo[clase]++;
  ejemplos[clase + ' ' + detalle] = (ejemplos[clase + ' ' + detalle] || 0) + 1;
};
function compruebaQueSeLlega(hogar, plano) {
  const mira = (nombre, destino) => {
    const camino = interiores._t.camino(plano, plano.entrada, destino),
      z = camino && camino[camino.length - 2];
    if (!camino || Math.hypot(z[0] - destino[0], z[1] - destino[1]) > 0.4) sinLlegar.push(hogar + ' ' + nombre);
  };
  for (const sitio in plano.sl) for (const asiento of plano.sl[sitio]) mira(sitio, asiento.ap || [asiento.x, asiento.y]);
  for (const id in plano.cama) mira('cama', plano.cama[id].ap);
  if (plano.L.filter(o => o.n === 'planta').length < Motor.macetas(W, hogar)) sinLlegar.push(hogar + ' le falta una planta');
}
// si la figura, mientras camina, se mete en un mueble o cruzó una pared desde el cuadro anterior
function revisaChoques(hogar, plano, figura) {
  for (const mueble of plano.L)
    if (
      !mueble.piso &&
      !['silla', 'dorso', 'pata', 'tele'].includes(mueble.n) &&
      figura.x > mueble.x + 0.02 &&
      figura.x < mueble.x + mueble.w - 0.02 &&
      figura.y > mueble.y + 0.02 &&
      figura.y < mueble.y + mueble.d - 0.02
    )
      suma('mueble', `${hogar} ${mueble.n} ${figura.k}`);
  if (figura.x0 === undefined) return;
  for (const muro of plano.mur) {
    if (muro[0] === muro[2]) {
      if ((figura.x0 - muro[0]) * (figura.x - muro[0]) < 0 && figura.y < plano.yi) suma('pared', `${hogar} ${figura.k}`);
    } else if ((figura.y0 - plano.yi) * (figura.y - plano.yi) < 0 && !plano.puertas.some(d => figura.x > d[0] && figura.x < d[1]))
      suma('pared', `${hogar} ${figura.k}`);
  }
}
// cada tanto, algunos de la casa salen
function sacaAlgunos(hogar, cuadro) {
  afuera.clear();
  for (const persona of W.p) if (persona.h === hogar && persona.age > 5 && (persona.id * 31 + cuadro) % 5 === 0) afuera.add(persona.id);
}
function revisaCuadro(hogar, plano) {
  const figuras = [...interiores._g().values()];
  figuras.forEach((figura, i) => {
    conteo.pasos++;
    const quieto = figura.st && !figura.w && figura.mz > 0 && (figura.st.ap || figura.st.cama);
    if (!quieto) revisaChoques(hogar, plano, figura);
    figura.x0 = figura.x;
    figura.y0 = figura.y;
    for (let j = i + 1; j < figuras.length; j++) {
      const otra = figuras[j];
      if (Math.hypot(figura.x - otra.x, figura.y - otra.y) < 0.26 && !(figura.st && otra.st && figura.st.cama && otra.st.cama))
        suma('roce', `${hogar} ${figura.k}/${otra.k}`);
    }
  });
}
function pasaUnDiaAdentro(hogar, plano) {
  const PASO = 0.05,
    SEGUNDOS_POR_HORA = 12;
  hora = 6;
  for (let cuadro = 0; cuadro < (24 * SEGUNDOS_POR_HORA) / PASO; cuadro++) {
    hora = (6 + (cuadro * PASO) / SEGUNDOS_POR_HORA) % 24;
    if (cuadro % 600 === 0) sacaAlgunos(hogar, cuadro);
    interiores._t.mueve(PASO);
    revisaCuadro(hogar, plano);
  }
}
function casa(hogar, dia) {
  const plano = interiores._t.pon(hogar);
  compruebaQueSeLlega(hogar, plano);
  if (dia) pasaUnDiaAdentro(hogar, plano);
}
for (const hogar of Motor.hogaresHabitados(W)) casa(hogar, true);
for (const hogar of Motor.hogaresHabitados(W)) {
  W.a[hogar].mac = 4 - Motor.macetas(W, hogar);
  casa(hogar, false);
}
const ejemplosDe = clase => {
    const lista = Object.entries(ejemplos)
      .filter(x => x[0].startsWith(clase))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    return lista.length ? ': ' + lista.map(x => `${x[0].slice(clase.length + 1)} ×${x[1]}`).join(', ') : '';
  },
  porcentaje = clase => ((conteo[clase] / conteo.pasos) * 100).toFixed(3) + '% de los pasos';
informe.ve(
  !sinLlegar.length,
  `se llega a todo, también con cuatro plantas por casa${sinLlegar.length ? ': falla en ' + sinLlegar.slice(0, 8).join(', ') : ''}`
);
informe.ve(!conteo.mueble, `nadie pasa por un mueble (${conteo.mueble})${ejemplosDe('mueble')}`);
informe.ve(!conteo.pared, `nadie pasa por una pared (${conteo.pared})${ejemplosDe('pared')}`);
informe.ve(conteo.roce / conteo.pasos < 0.002, `casi no se rozan (${porcentaje('roce')})${ejemplosDe('roce')}`);
informe.fin();
