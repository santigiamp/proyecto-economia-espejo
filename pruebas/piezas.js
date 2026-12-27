/* Economía Espejo · El catálogo de piezas: que cada una traiga lo suyo, que lo que cambia en un lugar llegue al resto de la economía y se vaya cuando termina, y que sumar una pieza sea sumar un solo objeto. Uso: node pruebas/piezas.js [semilla] */
'use strict';
const vm = require('vm'),
  { abre, pueblo, juez } = require('./carga.js'),
  prueba = juez('Piezas'),
  semilla = +(process.argv[2] || 7),
  { c: contexto, M: motor } = abre(semilla),
  puebloBase = pueblo(motor, semilla),
  TODA = [0, 1, 2, 3, 4, 5, 6];
const corre = (W, dias) => {
    for (let i = 0; i < dias; i++) {
      motor.pasaUnDia(W);
      W.ev = [];
    }
    return W;
  },
  hecho = (dias, ...reg) => {
    const W = structuredClone(puebloBase),
      lasReglas = reg.map(r => motor.revisa(W, r));
    if (lasReglas.some(r => typeof r === 'string') || !motor.ocurre(W, { tit: 'x', txt: 'x', ve: 'todos', a: [], dias, reg: lasReglas }))
      throw new Error(lasReglas.join());
    return W;
  };
const cambio = (nuevo, viejo) => `${((nuevo / viejo - 1) * 100).toFixed(1)}%`,
  bien = W => Math.abs(motor.revisaLasCuentas(W)) < 1e-6;

prueba.ve(
  motor.catalogo().length >= 13 &&
    motor
      .catalogo()
      .every(pieza => pieza.ia.includes(`"v":"${pieza.id}"`) && pieza.limpia && pieza.dice && (pieza.falta || pieza.sinCuanto)),
  `las ${motor.catalogo().length} piezas dicen cómo se piden, cómo se cuentan y qué preguntar`
);

{
  // hay luz cuatro horas por día durante diez días
  const A = hecho(10, { v: 'capacidad', a: ['luz'], x: 17 }),
    B = structuredClone(puebloBase),
    sumaCon = { fab: 0, bar: 0 },
    sumaSin = { fab: 0, bar: 0 };
  let corteLuz = 0,
    corteAgua = 0;
  for (let i = 0; i < 45; i++) {
    const barAntes = A.a.bar.rev || 0;
    corre(A, 1);
    corre(B, 1);
    if (i === 5) {
      corteLuz = motor.corte(A, 'luz');
      corteAgua = motor.corte(A, 'agua');
    }
  }
  const x = (W, lugar, concepto) => {
    const partes = [W.prev[lugar], W.flu[lugar]].map(flujo =>
      Object.entries((flujo || {}).in || {})
        .filter(([k]) => !concepto || k === concepto)
        .reduce((t, z) => t + z[1], 0)
    );
    return partes[0] + partes[1];
  };
  prueba.ve(
    corteLuz > 0.8 && corteLuz < 0.9 && corteAgua > 0.5,
    `con luz cuatro horas falta el ${Math.round(corteLuz * 100)}% de la luz y, como las bombas se paran, el ${Math.round(corteAgua * 100)}% del agua`
  );
  const renglones = [
    ['la factura de luz', 'luz', 'Electricidad'],
    ['lo que entra a la metalúrgica', 'fab'],
    ['lo que entra al bar', 'bar'],
    ['lo que entra a la constructora', 'obra']
  ].map(([t, f, q]) => [t, x(A, f, q), x(B, f, q)]);
  for (const [titulo, conHecho, sinHecho] of renglones) console.log(`        ${titulo}: ${cambio(conHecho, sinHecho)}`);
  prueba.ve(
    renglones[0][1] < renglones[0][2] * 0.97 && renglones[1][1] < renglones[1][2],
    'baja la factura de luz y lo que vende la industria'
  );
  prueba.ve(motor.corte(A, 'luz') < 0.05 && bien(A), 'cuando termina vuelve toda la luz, y la plata cierra');
}
{
  // el súper atiende a la mitad
  const A = corre(hecho(10, { v: 'capacidad', a: ['super'], x: 50 }), 8),
    B = corre(structuredClone(puebloBase), 8),
    vendido = W => W.flu.super.in['Compra en el súper'] || 0;
  prueba.ve(vendido(A) < vendido(B) * 0.85 && bien(A), `el súper a la mitad vende menos esos días (${cambio(vendido(A), vendido(B))})`);
}
{
  // se rompe la heladera: se pierde la carne
  const A = hecho(4, { v: 'pierde', a: ['super'], g: [12, 13], x: 100 }),
    carne = A.a.super.st[12],
    plataAntes = Object.values(A.a).reduce((t, a) => t + (a.dep || 0), 0);
  const W = structuredClone(A),
    B = structuredClone(puebloBase);
  corre(W, 1);
  corre(B, 1);
  prueba.ve(
    carne > 1 && W.a.super.st[12] < B.a.super.st[12] * 0.6 && bien(W),
    `se pierde la carne guardada (había ${Math.round(carne)} kg, quedan ${Math.round(W.a.super.st[12])}) y la plata no se mueve sola`
  );
  prueba.ve(
    typeof motor.revisa(puebloBase, { v: 'pierde', a: ['bs'], g: [12], x: 50 }) === 'string' &&
      typeof motor.revisa(puebloBase, { v: 'capacidad', a: ['hogares'], x: 50 }) === 'string',
    'lo que no tiene sentido no se acepta: mercadería en un banco, media casa'
  );
}
{
  // cosas que tiene la gente: el celular es una condición, no parte del motor
  const cuan = (W, quienes, cosa = 'celular') => {
      const elegidos = W.p.filter(quienes);
      return elegidos.filter(p => cosa in motor.lleva(W, p)).length / elegidos.length;
    },
    may = persona => persona.age > 12,
    chi = persona => persona.age < 13;
  prueba.ve(
    cuan(puebloBase, may) > 0.88 && cuan(puebloBase, chi) === 0,
    `de entrada tienen celular ${Math.round(cuan(puebloBase, may) * 100)} de cada 100 desde los 13 años, y ningún chico`
  );
  const A = corre(hecho(2, { v: 'tiene', c: 'celular', a: ['hogares'], hasta: 15, x: 0, queda: 1 }), 30),
    B = corre(hecho(5, { v: 'tiene', c: 'bicicleta', a: ['hogares'], desde: 8, x: 60 }), 3);
  prueba.ve(
    cuan(A, p => p.age < 16) === 0 && cuan(A, p => p.age > 20) > 0.85 && A.queda.length === 1 && bien(A),
    'sin celular hasta los 15 años: queda así cuando el hecho termina, y a los grandes no les cambia nada'
  );
  prueba.ve(
    cuan(B, p => p.age > 7, 'bicicleta') > 0.4 && cuan(corre(B, 6), p => p.age > 7, 'bicicleta') === 0,
    'una cosa que el motor no conocía se puede tener, y se va cuando termina'
  );
  prueba.ve(
    motor.deroga(A, A.queda[0].id) && cuan(A, p => p.age === 15 || p.age === 14 || p.age === 13) > 0.5,
    'lo que quedó se puede sacar, y vuelve a como era'
  );
}
{
  // cambios técnicos
  const sumaFlujo = (W, lugar, concepto, sentido) =>
      [W.prev[lugar], W.flu[lugar]].reduce((t, F) => t + (((F || {})[sentido] || {})[concepto] || 0), 0),
    dias = 65,
    B = corre(structuredClone(puebloBase), dias),
    conTecnica = (...regla) => corre(hecho(1, ...regla.map(x => ({ v: 'tecnica', queda: 1, ...x }))), dias);
  const A = conTecnica({ a: ['hogares'], c: 'luz', x: -50 }),
    conPaneles = conTecnica({ a: ['luz'], c: 'genera', x: 60 }),
    conMaquina = conTecnica({ a: ['pelu'], c: 'rinde', x: 60 }),
    conAhorro = conTecnica({ a: ['fab'], c: 'insumos', x: -40 }),
    casas = W => motor.hogaresHabitados(W).reduce((t, h) => t + sumaFlujo(W, h, 'Electricidad', 'out'), 0);
  prueba.ve(
    casas(A) < casas(B) * 0.75 && bien(A),
    `lámparas que gastan la mitad: las casas pagan menos luz (${cambio(casas(A), casas(B))})`
  );
  prueba.ve(
    conPaneles.luz.emb > B.luz.emb && bien(conPaneles),
    `paneles para el 60% de la luz: el embalse queda más lleno (${Math.round(conPaneles.luz.emb * 100)}% contra ${Math.round(B.luz.emb * 100)}%)`
  );
  prueba.ve(
    conMaquina.px.pelu < B.px.pelu * 0.95 && bien(conMaquina),
    `una máquina nueva en la peluquería: cortar el pelo sale menos (${cambio(conMaquina.px.pelu, B.px.pelu)})`
  );
  const importados = W => sumaFlujo(W, 'fab', 'Insumos importados', 'out');
  prueba.ve(
    importados(conAhorro) < importados(B) * 0.85 && bien(conAhorro),
    `la metalúrgica compra menos afuera (${cambio(importados(conAhorro), importados(B))})`
  );
  const lento = hecho(1, { v: 'tecnica', a: ['pelu'], c: 'rinde', x: 60, tarda: 12, queda: 1 });
  corre(lento, 30);
  const rinde = motor.cambiaTec(lento, 'pelu', 'rinde');
  prueba.ve(rinde > 1.03 && rinde < 1.08, `si tarda un año en usarse, al mes rinde ${Math.round((rinde - 1) * 100)}% más`);
  prueba.ve(
    [
      { a: ['hogares'], c: 'rinde', x: 10 },
      { a: ['fab'], c: 'magia', x: 10 }
    ].every(r => typeof motor.revisa(puebloBase, { v: 'tecnica', ...r }) === 'string'),
    'lo que no existe no se acepta'
  );
}
{
  // sumar una pieza es sumar un objeto: nadie más se entera y ya funciona
  vm.runInContext(
    `pieza('horario', { ia: '{"v":"horario","a":[lugares],"x":horas}: abre esas horas por día.', falta: 'cuántas horas', limpia: (W, r, o, x) => x > 0 ? { ...o, x } : 'no se sabe cuántas horas', dice: (r, T) => T.Q + ': abre ' + r.x + ' horas.', anda: (W, r, l, f) => quien(W, r.a, r.si).includes(f) ? Math.min(1, r.x / 9) : 1 })`,
    contexto
  );
  const A = corre(hecho(8, { v: 'horario', a: ['super'], x: 3 }), 8),
    B = corre(structuredClone(puebloBase), 8),
    vendido = W => W.flu.super.in['Compra en el súper'] || 0;
  prueba.ve(
    motor.catalogo().some(p => p.id === 'horario') && vendido(A) < vendido(B) && bien(A),
    `una pieza inventada en la prueba ya anda sin tocar nada más (el súper, ${cambio(vendido(A), vendido(B))})`
  );
  let mal = '';
  try {
    vm.runInContext("pieza('rara', { ia: 'x', limpia: 1, dice: 1, rindee: 1 })", contexto);
  } catch (e) {
    mal = e.message;
  }
  prueba.ve(/rindee/.test(mal), 'si una pieza trae algo mal escrito, avisa al abrir');
}
{
  // una votación también se puede sumar como una pieza suelta: cuenta un voto por persona y, si gana, sanciona lo votado
  vm.runInContext(
    `pieza('votacion', { ia: '{"v":"votacion","a":[hogares],"ley":{"tit":"","reg":[reglas]},"desde":edad}: se vota esa ley.', sinCuanto: () => true, deUna: () => true,
    limpia: (W, r, o) => { const reg = enLista(r.ley && r.ley.reg).map(q => revisa(W, q)); return !reg.length || reg.some(q => typeof q === 'string') ? 'no se sabe qué se vota' : { ...o, desde: aNumero(r.desde) || 16, ley: { tit: r.ley.tit, reg } }; },
    dice: (r, T) => 'Se vota: ' + r.ley.tit + '.',
    unaVez(W, r, l) { const V = W.p.filter(p => p.age >= r.desde && tocaHoy(W, r, p.h)), si = V.filter(p => (p.voto || {})[r.ley.tit]).length; l.urna = { si, no: V.length - si }; if (si * 2 > V.length) sanciona(W, { tit: r.ley.tit, reg: r.ley.reg }); } })`,
    contexto
  );
  const vota = parte => {
      const W = structuredClone(puebloBase),
        tit = 'El súper cierra los domingos';
      let orden = 0;
      for (const persona of W.p) persona.voto = { [tit]: orden++ % 10 < parte };
      motor.ocurre(W, {
        tit: 'Votación',
        txt: 'Hoy se vota.',
        ve: 'todos',
        a: [],
        dias: 1,
        reg: [motor.revisa(W, { v: 'votacion', a: ['hogares'], ley: { tit, reg: [{ v: 'cierra', a: ['super'], d: [0] }] } })]
      });
      corre(W, 2);
      return [motor.leyesHoy(W).some(l => l.tit === tit), motor.revisaLasCuentas(W)];
    },
    A = vota(7),
    B = vota(3);
  prueba.ve(
    A[0] && !B[0] && Math.abs(A[1]) < 1e-6,
    'una votación inventada en la prueba anda como pieza suelta: con siete de cada diez a favor hay ley, y con tres no'
  );
}
prueba.fin();
