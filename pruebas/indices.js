/* Economía Espejo · Lo que el motor guarda aparte para no recorrer a todo el pueblo (quién vive en cada casa, los vínculos de cada uno) dice lo mismo que mirar a todos, uno por uno, y no queda guardado en el pueblo.
   Uso: node pruebas/indices.js [semilla] [personas] */
'use strict';
const { abre, pueblo, juez } = require('./carga.js'),
  prueba = juez('Índices'),
  semilla = +(process.argv[2] || 7),
  personas = +(process.argv[3] || 300),
  DIAS = 150,
  { M: motor, c: contexto } = abre(semilla),
  W = pueblo(motor, semilla, { gente: personas });

const comparten = (lazos, uno, otro) => lazos.some(lazo => lazo.includes(uno.id) && lazo.includes(otro.id)),
  conoceMirandoATodos = (empresa, persona) =>
    W.p.some(
      otra =>
        otra !== persona &&
        otra.job === empresa &&
        (otra.h === persona.h || comparten(W.fr, persona, otra) || comparten(W.fam, persona, otra))
    );
function ayudanMirandoATodos(casa) {
  // las casas donde vive un pariente, o el amigo adulto de un adulto de esta casa
  const porNumero = new Map(W.p.map(p => [p.id, p])),
    casas = new Map();
  for (const [lazos, esPariente] of [
    [W.fam, true],
    [W.fr, false]
  ])
    for (const lazo of lazos) {
      const [uno, otro] = lazo.map(id => porNumero.get(id));
      if (!uno || !otro || uno.h === otro.h || ![uno.h, otro.h].includes(casa)) continue;
      if (!esPariente && (uno.age < 18 || otro.age < 18)) continue;
      const suCasa = uno.h === casa ? otro.h : uno.h;
      if (!casas.has(suCasa)) casas.set(suCasa, esPariente);
    }
  return [...casas].sort((a, b) => b[1] - a[1] || W.a[b[0]].dep - W.a[a[0]].dep);
}

let malCasa = 0,
  malAyuda = 0,
  malConocidos = 0,
  comparaciones = 0;
const antes = { casas: JSON.stringify(W.p.map(p => p.h)), lazos: W.fr.length + W.fam.length };
for (let dia = 0; dia < DIAS; dia++) {
  if (dia === 40) motor.sacude(W, 'exodo'); // se va gente de golpe: los índices tienen que enterarse
  motor.pasaUnDia(W);
  W.ev = [];
  if (dia % 10 && dia !== 40) continue;
  for (const casa of motor.hogaresHabitados(W)) {
    comparaciones++;
    const viven = W.p.filter(p => p.h === casa).map(p => p.id);
    if (viven.join() !== contexto.deCasa(W, casa).map(p => p.id).join()) malCasa++;
    const ayudan = motor.quienesAyudan(W, casa).map(z => [z.h, z.kin]);
    if (JSON.stringify(ayudan) !== JSON.stringify(ayudanMirandoATodos(casa))) malAyuda++;
  }
  for (const empresa of motor.EMPRESAS)
    for (const persona of W.p.filter(p => p.t === 'activo' && p.job !== empresa))
      if (!!motor.conocidoEnLaEmpresa(W, empresa, persona) !== conoceMirandoATodos(empresa, persona)) malConocidos++;
}
prueba.ve(
  antes.casas !== JSON.stringify(W.p.map(p => p.h)) && antes.lazos !== W.fr.length + W.fam.length,
  'en ese tiempo cambió quién vive dónde y cambiaron los vínculos'
);
prueba.ve(!malCasa, `quién vive en cada casa da lo mismo que mirar a todos (${comparaciones} casas miradas, ${malCasa} distintas)`);
prueba.ve(!malAyuda, `a quién le puede pedir una mano cada casa, también, y en el mismo orden (${malAyuda} distintas)`);
prueba.ve(!malConocidos, `quién conoce a alguien en cada empresa, también (${malConocidos} distintos)`);
{
  const estaba = JSON.stringify(W),
    copia = structuredClone(W);
  for (const casa of motor.hogaresHabitados(copia)) motor.quienesAyudan(copia, casa);
  prueba.ve(JSON.stringify(copia) === estaba, 'preguntarlo no le agrega nada al pueblo: un experimento guardado queda igual');
}
prueba.fin();
