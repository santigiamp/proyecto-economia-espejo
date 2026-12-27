/* Economía Espejo · El catálogo de piezas: que cada una traiga lo suyo, que lo que cambia en un lugar llegue al resto de la economía y se vaya cuando termina, y que sumar una pieza sea sumar un solo objeto. Uso: node pruebas/piezas.js [semilla] */
'use strict';
const vm = require('vm'),
  { abre, pueblo, juez } = require('./carga.js'),
  J = juez('Piezas'),
  s = +(process.argv[2] || 7),
  { c, M } = abre(s),
  W0 = pueblo(M, s),
  TODA = [0, 1, 2, 3, 4, 5, 6];
const corre = (W, n) => {
    for (let i = 0; i < n; i++) {
      M.step(W);
      W.ev = [];
    }
    return W;
  },
  hecho = (dias, ...reg) => {
    const W = structuredClone(W0),
      R = reg.map(r => M.revisa(W, r));
    if (R.some(r => typeof r === 'string') || !M.ocurre(W, { tit: 'x', txt: 'x', ve: 'todos', a: [], dias, reg: R }))
      throw new Error(R.join());
    return W;
  };
const pc = (a, b) => `${((a / b - 1) * 100).toFixed(1)}%`,
  bien = W => Math.abs(M.audit(W)) < 1e-6;

J.ve(
  M.catalogo().length >= 13 && M.catalogo().every(p => p.ia.includes(`"v":"${p.id}"`) && p.limpia && p.dice && (p.falta || p.sinCuanto)),
  `las ${M.catalogo().length} piezas dicen cómo se piden, cómo se cuentan y qué preguntar`
);

{
  // hay luz cuatro horas por día durante diez días
  const A = hecho(10, { v: 'capacidad', a: ['luz'], x: 17 }),
    B = structuredClone(W0),
    v = { fab: 0, bar: 0 },
    u = { fab: 0, bar: 0 };
  let c5 = 0,
    a5 = 0;
  for (let i = 0; i < 45; i++) {
    const a0 = A.a.bar.rev || 0;
    corre(A, 1);
    corre(B, 1);
    if (i === 5) {
      c5 = M.corte(A, 'luz');
      a5 = M.corte(A, 'agua');
    }
  }
  const x = (W, f, q) => {
    const l = [W.prev[f], W.flu[f]].map(F =>
      Object.entries((F || {}).in || {})
        .filter(([k]) => !q || k === q)
        .reduce((t, z) => t + z[1], 0)
    );
    return l[0] + l[1];
  };
  J.ve(
    c5 > 0.8 && c5 < 0.9 && a5 > 0.5,
    `con luz cuatro horas falta el ${Math.round(c5 * 100)}% de la luz y, como las bombas se paran, el ${Math.round(a5 * 100)}% del agua`
  );
  const L = [
    ['la factura de luz', 'luz', 'Electricidad'],
    ['lo que entra a la metalúrgica', 'fab'],
    ['lo que entra al bar', 'bar'],
    ['lo que entra a la constructora', 'obra']
  ].map(([t, f, q]) => [t, x(A, f, q), x(B, f, q)]);
  for (const [t, a, b] of L) console.log(`        ${t}: ${pc(a, b)}`);
  J.ve(L[0][1] < L[0][2] * 0.97 && L[1][1] < L[1][2], 'baja la factura de luz y lo que vende la industria');
  J.ve(M.corte(A, 'luz') < 0.05 && bien(A), 'cuando termina vuelve toda la luz, y la plata cierra');
}
{
  // el súper atiende a la mitad
  const A = corre(hecho(10, { v: 'capacidad', a: ['super'], x: 50 }), 8),
    B = corre(structuredClone(W0), 8),
    v = W => W.flu.super.in['Compra en el súper'] || 0;
  J.ve(v(A) < v(B) * 0.85 && bien(A), `el súper a la mitad vende menos esos días (${pc(v(A), v(B))})`);
}
{
  // se rompe la heladera: se pierde la carne
  const A = hecho(4, { v: 'pierde', a: ['super'], g: [12, 13], x: 100 }),
    st = A.a.super.st[12],
    p0 = Object.values(A.a).reduce((t, a) => t + (a.dep || 0), 0);
  const W = structuredClone(A),
    B = structuredClone(W0);
  corre(W, 1);
  corre(B, 1);
  J.ve(
    st > 1 && W.a.super.st[12] < B.a.super.st[12] * 0.6 && bien(W),
    `se pierde la carne guardada (había ${Math.round(st)} kg, quedan ${Math.round(W.a.super.st[12])}) y la plata no se mueve sola`
  );
  J.ve(
    typeof M.revisa(W0, { v: 'pierde', a: ['bs'], g: [12], x: 50 }) === 'string' &&
      typeof M.revisa(W0, { v: 'capacidad', a: ['hogares'], x: 50 }) === 'string',
    'lo que no tiene sentido no se acepta: mercadería en un banco, media casa'
  );
}
{
  // cosas que tiene la gente: el celular es una condición, no parte del motor
  const cuan = (W, f, c = 'celular') => {
      const l = W.p.filter(f);
      return l.filter(p => c in M.lleva(W, p)).length / l.length;
    },
    may = p => p.age > 12,
    chi = p => p.age < 13;
  J.ve(
    cuan(W0, may) > 0.88 && cuan(W0, chi) === 0,
    `de entrada tienen celular ${Math.round(cuan(W0, may) * 100)} de cada 100 desde los 13 años, y ningún chico`
  );
  const A = corre(hecho(2, { v: 'tiene', c: 'celular', a: ['hogares'], hasta: 15, x: 0, queda: 1 }), 30),
    B = corre(hecho(5, { v: 'tiene', c: 'bicicleta', a: ['hogares'], desde: 8, x: 60 }), 3);
  J.ve(
    cuan(A, p => p.age < 16) === 0 && cuan(A, p => p.age > 20) > 0.85 && A.queda.length === 1 && bien(A),
    'sin celular hasta los 15 años: queda así cuando el hecho termina, y a los grandes no les cambia nada'
  );
  J.ve(
    cuan(B, p => p.age > 7, 'bicicleta') > 0.4 && cuan(corre(B, 6), p => p.age > 7, 'bicicleta') === 0,
    'una cosa que el motor no conocía se puede tener, y se va cuando termina'
  );
  J.ve(
    M.deroga(A, A.queda[0].id) && cuan(A, p => p.age === 15 || p.age === 14 || p.age === 13) > 0.5,
    'lo que quedó se puede sacar, y vuelve a como era'
  );
}
{
  // cambios técnicos
  const q = (W, f, k, d) => [W.prev[f], W.flu[f]].reduce((t, F) => t + (((F || {})[d] || {})[k] || 0), 0),
    n = 65,
    B = corre(structuredClone(W0), n),
    T = (...r) => corre(hecho(1, ...r.map(x => ({ v: 'tecnica', queda: 1, ...x }))), n);
  const A = T({ a: ['hogares'], c: 'luz', x: -50 }),
    G = T({ a: ['luz'], c: 'genera', x: 60 }),
    F = T({ a: ['pelu'], c: 'rinde', x: 60 }),
    I = T({ a: ['fab'], c: 'insumos', x: -40 }),
    casas = W => M.hogaresHabitados(W).reduce((t, h) => t + q(W, h, 'Electricidad', 'out'), 0);
  J.ve(casas(A) < casas(B) * 0.75 && bien(A), `lámparas que gastan la mitad: las casas pagan menos luz (${pc(casas(A), casas(B))})`);
  J.ve(
    G.luz.emb > B.luz.emb && bien(G),
    `paneles para el 60% de la luz: el embalse queda más lleno (${Math.round(G.luz.emb * 100)}% contra ${Math.round(B.luz.emb * 100)}%)`
  );
  J.ve(
    F.px.pelu < B.px.pelu * 0.95 && bien(F),
    `una máquina nueva en la peluquería: cortar el pelo sale menos (${pc(F.px.pelu, B.px.pelu)})`
  );
  const im = W => q(W, 'fab', 'Insumos importados', 'out');
  J.ve(im(I) < im(B) * 0.85 && bien(I), `la metalúrgica compra menos afuera (${pc(im(I), im(B))})`);
  const L = hecho(1, { v: 'tecnica', a: ['pelu'], c: 'rinde', x: 60, tarda: 12, queda: 1 });
  corre(L, 30);
  const r1 = M.cambiaTec(L, 'pelu', 'rinde');
  J.ve(r1 > 1.03 && r1 < 1.08, `si tarda un año en usarse, al mes rinde ${Math.round((r1 - 1) * 100)}% más`);
  J.ve(
    [
      { a: ['hogares'], c: 'rinde', x: 10 },
      { a: ['fab'], c: 'magia', x: 10 }
    ].every(r => typeof M.revisa(W0, { v: 'tecnica', ...r }) === 'string'),
    'lo que no existe no se acepta'
  );
}
{
  // sumar una pieza es sumar un objeto: nadie más se entera y ya funciona
  vm.runInContext(
    `pieza('horario', { ia: '{"v":"horario","a":[lugares],"x":horas}: abre esas horas por día.', falta: 'cuántas horas', limpia: (W, r, o, x) => x > 0 ? { ...o, x } : 'no se sabe cuántas horas', dice: (r, T) => T.Q + ': abre ' + r.x + ' horas.', anda: (W, r, l, f) => quien(W, r.a, r.si).includes(f) ? Math.min(1, r.x / 9) : 1 })`,
    c
  );
  const A = corre(hecho(8, { v: 'horario', a: ['super'], x: 3 }), 8),
    B = corre(structuredClone(W0), 8),
    v = W => W.flu.super.in['Compra en el súper'] || 0;
  J.ve(
    M.catalogo().some(p => p.id === 'horario') && v(A) < v(B) && bien(A),
    `una pieza inventada en la prueba ya anda sin tocar nada más (el súper, ${pc(v(A), v(B))})`
  );
  let mal = '';
  try {
    vm.runInContext("pieza('rara', { ia: 'x', limpia: 1, dice: 1, rindee: 1 })", c);
  } catch (e) {
    mal = e.message;
  }
  J.ve(/rindee/.test(mal), 'si una pieza trae algo mal escrito, avisa al abrir');
}
{
  // una votación también se puede sumar como una pieza suelta: cuenta un voto por persona y, si gana, sanciona lo votado
  vm.runInContext(
    `pieza('votacion', { ia: '{"v":"votacion","a":[hogares],"ley":{"tit":"","reg":[reglas]},"desde":edad}: se vota esa ley.', sinCuanto: () => true, deUna: () => true,
    limpia: (W, r, o) => { const reg = enLista(r.ley && r.ley.reg).map(q => revisa(W, q)); return !reg.length || reg.some(q => typeof q === 'string') ? 'no se sabe qué se vota' : { ...o, desde: aNumero(r.desde) || 16, ley: { tit: r.ley.tit, reg } }; },
    dice: (r, T) => 'Se vota: ' + r.ley.tit + '.',
    unaVez(W, r, l) { const V = W.p.filter(p => p.age >= r.desde && tocaHoy(W, r, p.h)), si = V.filter(p => (p.voto || {})[r.ley.tit]).length; l.urna = { si, no: V.length - si }; if (si * 2 > V.length) sanciona(W, { tit: r.ley.tit, reg: r.ley.reg }); } })`,
    c
  );
  const va = parte => {
      const W = structuredClone(W0),
        tit = 'El súper cierra los domingos';
      let n = 0;
      for (const p of W.p) p.voto = { [tit]: n++ % 10 < parte };
      M.ocurre(W, {
        tit: 'Votación',
        txt: 'Hoy se vota.',
        ve: 'todos',
        a: [],
        dias: 1,
        reg: [M.revisa(W, { v: 'votacion', a: ['hogares'], ley: { tit, reg: [{ v: 'cierra', a: ['super'], d: [0] }] } })]
      });
      corre(W, 2);
      return [M.leyesHoy(W).some(l => l.tit === tit), M.audit(W)];
    },
    A = va(7),
    B = va(3);
  J.ve(
    A[0] && !B[0] && Math.abs(A[1]) < 1e-6,
    'una votación inventada en la prueba anda como pieza suelta: con siete de cada diez a favor hay ley, y con tres no'
  );
}
J.fin();
