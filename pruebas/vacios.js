/* Economía Espejo · papeles vacíos: el mismo pueblo, sin uno o varios de los lugares que el motor espera encontrar (docs/PLAN.md, etapa 7).
   Lo que tiene que cumplir, mirado TODOS los días y no solo al final: la plata cierra; los números existen y no hay negativos donde no puede haberlos; nadie trabaja en el lugar que no está;
   nadie le paga ni le cobra; ese lugar no tiene plata, mercadería, tierra, casas, dueños ni deudas, tampoco después de una ley, un golpe o un cambio de régimen; lo que es una cosa se trae de afuera
   y entra solo lo que se pagó; lo que es un servicio no se consigue; y el Banco Central no entrega dólares que no tiene.
   Uso: node pruebas/vacios.js [semilla]                       las cuatro partes
        node pruebas/vacios.js [semilla] --cada                cada papel por separado, 400 días (con --cosas o --servicios, solo esa mitad)
        node pruebas/vacios.js [semilla] --juntos              varios a la vez, y un pueblo de 400
        node pruebas/vacios.js [semilla] --escasez             sin dólares o sin permiso de importar: lo que entra contra lo que se pagó
        node pruebas/vacios.js [semilla] --cambios             leyes, golpes y cambios de régimen en un pueblo al que le faltan lugares
        node pruebas/vacios.js 7 taller,seguros [--gente 400] [--dias 400]   un solo pueblo, con cada falla y su día (para repetir un problema)
   Lo que también le pasa al pueblo que tiene todo se dice una sola vez, en el renglón «con todo», y no se repite en cada pueblo.
   Con --todo cuenta además cómo quedó cada pueblo. */
'use strict';
const vm = require('vm'),
  { abre, juez } = require('./carga.js'),
  prueba = juez('Papeles vacíos'),
  ARG = process.argv.slice(2),
  pos = [],
  opciones = {};
for (let i = 0; i < ARG.length; i++)
  if (ARG[i] === '--gente' || ARG[i] === '--dias') opciones[ARG[i].slice(2)] = +ARG[++i];
  else if (ARG[i].startsWith('--')) opciones[ARG[i].slice(2)] = 1;
  else pos.push(ARG[i]);
const semilla = +(pos[0] || 7),
  SOLO = pos[1],
  TODO = opciones.todo,
  DIAS = opciones.dias || 400,
  PARTES = ['cada', 'juntos', 'escasez', 'cambios'],
  toca = parte => !SOLO && (opciones[parte] || !PARTES.some(q => opciones[q]));
const { M: motor, c: contexto } = abre(semilla),
  PAPEL = vm.runInContext('PAPEL', contexto),
  TRAE = vm.runInContext('TRAE', contexto),
  [epoca, primerDia] = motor.arranque(new Date(2026, 11, 24, 12));
motor.ponFecha(epoca);
const COSAS = Object.keys(PAPEL).filter(k => TRAE.has(k)),
  SERV = Object.keys(PAPEL).filter(k => !TRAE.has(k)),
  LECHE = motor.PRODUCTOS_DEL_PUEBLO.findIndex(g => g.n === 'Leche' || g[0] === 'Leche');
const nace = (sin, gente) =>
    motor.creaPueblo(semilla, true, 'pais', { ...(sin && sin.length ? { sin } : {}), ...(gente ? { gente } : {}) }),
  ids = sin => (sin || []).map(k => PAPEL[k]);
const raro = objeto => {
  const malos = [];
  const anda = (x, ruta, hondo) => {
    if (typeof x === 'number') {
      if (!Number.isFinite(x)) malos.push(ruta);
    } else if (x && typeof x === 'object' && hondo < 5) for (const clave in x) anda(x[clave], ruta + '.' + clave, hondo + 1);
  };
  anda(objeto, '', 0);
  return malos;
};

// los números de todo el pueblo existen y ninguno queda bajo cero donde no puede
function miraNumeros(W, numeros) {
  for (const ruta of raro(W)) numeros.push('no es un número: ' + ruta);
  if (!(W.tc > 0)) numeros.push('dólar ' + W.tc);
  if (!(W.cpi > 0)) numeros.push('precios ' + W.cpi);
  W.ps.forEach((x, i) => {
    if (!(x > 0)) numeros.push(`precio del producto ${i}: ${x}`);
  });
  for (const firma in W.px) if (!(W.px[firma] > 0)) numeros.push(`precio de ${firma}: ${W.px[firma]}`);
  for (const id in W.a) {
    const A = W.a[id];
    if (A.dep < -0.01) numeros.push(`${id} tiene ${A.dep.toFixed(2)} en la cuenta`);
    if (A.loan < -0.01) numeros.push(`${id} debe ${A.loan.toFixed(2)}`);
    if (A.res < -0.01) numeros.push(`${id} tiene reservas de ${A.res.toFixed(2)}`);
    for (const campo of ['st', 'al'])
      if (A[campo])
        A[campo].forEach((x, i) => {
          if (x < -1e-6) numeros.push(`${id} tiene ${x.toFixed(3)} del producto ${i}`);
        });
  }
}
// nadie trabaja en el lugar que no está, ni le paga ni le cobra
function miraGenteYPagos(W, lugar, pagos, fallas) {
  const A = W.a[lugar];
  const cuantos = W.p.filter(
    persona => persona.job === lugar || (persona.job === 'gob' && motor.place(persona) === lugar) || motor.puesto(W, persona) === lugar
  ).length;
  if (cuantos) fallas.gente.push(`${cuantos} trabajan en ${lugar}`);
  if (A.op > 0 || A.vac > 0) fallas.gente.push(`${lugar} busca gente`);
  for (const pago of pagos)
    if (pago.x > 0.005 && (pago.f === lugar || pago.t === lugar))
      fallas.pagos.push(`${lugar} ${pago.f === lugar ? 'paga' : 'cobra'} «${pago.k}» ${pago.x.toFixed(2)}`);
}
// el lugar que no está no tiene plata, deudas, mercadería, dueños, tierra ni casas
function miraBienes(W, lugar, anotados) {
  const A = W.a[lugar];
  const tiene = x => anotados.push(`${lugar} ${x}`);
  if (!A.shut) tiene('está abierto');
  if (Math.abs(A.dep) > 1e-6) tiene(`tiene ${A.dep.toFixed(2)} en la cuenta`);
  if (Math.abs(A.cum) > 1e-6 || Math.abs(motor.patrimonioFinanciero(W, lugar)) > 1e-6)
    tiene(`tiene un saldo de ${motor.patrimonioFinanciero(W, lugar).toFixed(2)}`);
  for (const [clave, nombre] of [
    ['loan', 'un préstamo'],
    ['hipo', 'una hipoteca'],
    ['card', 'tarjeta'],
    ['iva', 'IVA por pagar'],
    ['qb', 'bonos'],
    ['cash', 'billetes'],
    ['usd', 'dólares'],
    ['froz', 'plata congelada']
  ])
    if (Math.abs(A[clave] || 0) > 1e-6) tiene(`tiene ${nombre}: ${A[clave].toFixed(2)}`);
  if (A.st && A.st.some(x => Math.abs(x) > 1e-6)) tiene(`tiene mercadería: ${motor.sumaDe(A.st).toFixed(2)}`);
  if (Object.keys(W.own[lugar] || {}).length) tiene('tiene dueños');
  for (const empresa in W.own) if (W.own[empresa] && W.own[empresa][lugar] > 1e-9) tiene(`es dueño de ${empresa}`);
  if (W.land.o.includes(lugar)) tiene('tiene tierra');
  if (W.herd[lugar] > 1e-6) tiene(`tiene hacienda: ${W.herd[lugar]}`);
  if (W.bol.on[lugar]) tiene('cotiza en la bolsa');
  if ((W.lent || []).some(z => z.f === lugar || z.t === lugar)) tiene('prestó o le prestaron');
  for (const casa of motor.hogares(W)) {
    if (W.a[casa].prop === lugar) tiene(`es dueño de la casa ${casa}`);
    if (W.a[casa].alq === lugar) tiene(`le alquila a ${casa}`);
  }
}

// Lo que se mira cada día. `faltantes`: los lugares que no hay; `pagos`: los de ese día. Devuelve { clase: [textos] }
function mira(W, faltantes, pagos) {
  const fallas = { plata: [], numeros: [], reservas: [], gente: [], pagos: [], tiene: [] },
    desvio = Math.abs(motor.revisaLasCuentas(W));
  if (!(desvio < 1e-6)) fallas.plata.push(`desvío ${desvio.toExponential(1)}`);
  miraNumeros(W, fallas.numeros);
  if (W.a.bc.usd < -1e-6) fallas.reservas.push(`reservas de ${W.a.bc.usd.toFixed(1)} dólares`);
  for (const persona of W.p)
    if (persona.job && (!W.a[persona.job] || W.a[persona.job].nunca))
      fallas.gente.push(`la persona ${persona.id} trabaja en ${persona.job}`);
  for (const lugar of faltantes) {
    if (!W.a[lugar]) continue;
    miraGenteYPagos(W, lugar, pagos, fallas);
    miraBienes(W, lugar, fallas.tiene);
  }
  return fallas;
}
// junta lo de todos los días: de cada falla distinta queda la primera vez, con su día, y cuántas veces pasó
const libro = () => ({ plata: {}, numeros: {}, reservas: {}, gente: {}, pagos: {}, tiene: {} }),
  anota = (registro, W, fallas) => {
    for (const clase in fallas)
      for (const texto of fallas[clase]) {
        const forma = texto.replace(/-?\d+(\.\d+)?(e[-+]?\d+)?/g, '#'),
          z = registro[clase][forma] || (registro[clase][forma] = { t: texto, d: W.day, n: 0 });
        z.n++;
      }
  };
const dice = (registro, clase) => {
    const lista = Object.values(registro[clase]);
    return lista.length
      ? ': ' +
          lista
            .slice(0, 5)
            .map(z => `${z.t} (día ${z.d}${z.n > 1 ? `, ${z.n} días` : ''})`)
            .join('; ') +
          (lista.length > 5 ? `; y ${lista.length - 5} más` : '')
      : '';
  },
  limpio = (registro, clase) => !Object.keys(registro[clase]).length;
// un pueblo que vive `dias`, mirado cada día. `cada(W, ev)` es para que quien llama junte lo suyo
function vive(W, faltantes, dias, cada) {
  const registro = libro();
  anota(registro, W, mira(W, faltantes, []));
  registro.peor = 0;
  for (let i = 0; i < dias; i++) {
    motor.pasaUnDia(W);
    const pagos = W.ev;
    W.ev = [];
    registro.peor = Math.max(registro.peor, Math.abs(motor.revisaLasCuentas(W)));
    anota(registro, W, mira(W, faltantes, pagos));
    if (cada) cada(W, pagos);
  }
  return registro;
}
const come = W => {
    const casas = motor.hogaresHabitados(W).filter(h => W.a[h].al);
    return motor.sumaDe(casas.map(h => W.a[h].cov)) / casas.length;
  },
  ocup = W => W.p.filter(p => p.job).length / Math.max(1, W.p.filter(p => p.t === 'activo' || p.job).length),
  porciento = x => (x * 100).toFixed(0) + '%';
const cinco = (titulo, registro, faltantes) => {
  // las cinco cosas que valen para cualquier pueblo al que le falta algo
  prueba.ve(
    limpio(registro, 'plata'),
    `${titulo}: la plata cierra todos los días (peor desvío ${registro.peor.toExponential(1)})${dice(registro, 'plata')}`
  );
  prueba.ve(
    limpio(registro, 'numeros'),
    `${titulo}: todos los números existen y ninguno queda bajo cero donde no puede${dice(registro, 'numeros')}`
  );
  prueba.ve(limpio(registro, 'reservas'), `${titulo}: el Banco Central no entrega dólares que no tiene${dice(registro, 'reservas')}`);
  prueba.ve(limpio(registro, 'gente'), `${titulo}: nadie trabaja en un lugar que no está${dice(registro, 'gente')}`);
  if (faltantes.length) {
    prueba.ve(limpio(registro, 'pagos'), `${titulo}: nadie le paga ni le cobra${dice(registro, 'pagos')}`);
    prueba.ve(
      limpio(registro, 'tiene'),
      `${titulo}: lo que no está no tiene plata, mercadería, tierra, casas, dueños ni deudas${dice(registro, 'tiene')}`
    );
  }
};
const quita = (registro, B) => {
  for (const clase in B) if (registro[clase] && typeof B[clase] === 'object') for (const clave in B[clase]) delete registro[clase][clave];
  return registro;
}; // lo que ya le pasa al pueblo que tiene todo no es de este
const cuenta = (titulo, W, B) => {
  if (!TODO) return;
  const conTodo = B ? ` (con todo, ${B.p.length})` : '',
    gente = `${W.p.length} personas${conTodo}, con trabajo ${porciento(ocup(W))}, comen ${porciento(come(W))}`,
    economia = `precios ${W.cpi.toFixed(0)}, dólar ${W.tc.toFixed(2)}, reservas ${W.a.bc.usd | 0}`;
  console.log(`      ${titulo}: ${gente}, ${economia}`);
};

if (SOLO) {
  // un solo pueblo, para repetir un problema: cada falla con su día
  const sin = SOLO.split(',').filter(k => Object.hasOwn(PAPEL, k)),
    W = nace(sin, opciones.gente),
    registro = vive(W, ids(sin), DIAS);
  cinco(
    `semilla ${semilla}, sin ${sin.join(', ') || 'nada'}${opciones.gente ? `, ${W.p.length} personas` : ''}, ${DIAS} días`,
    registro,
    ids(sin)
  );
  cuenta('quedó', W);
  if (W.nohay)
    for (const lugar in W.nohay)
      console.log(
        `      a ${lugar} se le quiso comprar · ${Object.entries(W.nohay[lugar])
          .sort((x, y) => y[1] - x[1])
          .map(([q, x]) => `${q} ${x.toFixed(0)}`)
          .join(' · ')}`
      );
}

if (toca('cada')) {
  const trae = (ficha, id) => {
      const W = nace(ficha),
        traido = {};
      const registro = vive(W, id ? [id] : [], DIAS, (W, pagos) => {
        for (const pago of pagos) if (pago.t === 'ext' && pago.k !== 'Arancel') traido[pago.k] = (traido[pago.k] || 0) + pago.x;
      });
      W.trajo = traido;
      return [W, registro];
    },
    [B, conTodo] = trae();
  cinco(`semilla ${semilla}, con todo`, conTodo, []);
  prueba.ve(!B.nohay && motor.firmas(B).every(f => !B.a[f].nunca), 'con todo, no falta nada: a nadie se le quiso comprar sin poder');
  {
    const x = nace([]),
      y = nace();
    prueba.ve(
      JSON.stringify(x.a) === JSON.stringify(y.a) && JSON.stringify(x.p) === JSON.stringify(y.p),
      'una ficha con la lista de faltantes vacía da el pueblo de siempre'
    );
    const mal = motor.lugar({ sin: ['taller', 'no existe', 7, 'taller'] });
    prueba.ve(JSON.stringify(mal.sin) === '["taller"]', 'un papel que no existe o repetido no entra en la ficha');
  }
  for (const papel of Object.keys(PAPEL)) {
    if ((opciones.cosas && !TRAE.has(papel)) || (opciones.servicios && TRAE.has(papel))) continue;
    const id = PAPEL[papel];
    let W, registro;
    try {
      [W, registro] = trae([papel], id);
      quita(registro, conTodo);
    } catch (error) {
      prueba.ve(false, `sin ${papel} (${id}): se rompe · ${error.message} · ${(error.stack.split('\n')[1] || '').trim()}`);
      continue;
    }
    cinco(`sin ${papel}`, registro, [id]);
    const pedido = (W.nohay && W.nohay[id]) || {},
      quiso = motor.sumaDe(Object.values(pedido)),
      vino = motor.sumaDe(Object.keys(pedido).map(x => W.trajo[x] || 0));
    if (TRAE.has(papel))
      prueba.ve(
        (!quiso || vino > quiso * 0.3) && vino <= quiso * 1.0001,
        `sin ${papel}: lo que vendía se trae de afuera, y no más de lo que se quiso comprar (${quiso ? porciento(vino / quiso) + ' de lo que se quiso' : 'nadie le quiso comprar nada'})`
      );
    else
      prueba.ve(
        Object.keys(pedido).every(x => !(W.trajo[x] > (B.trajo[x] || 0) + 1)),
        `sin ${papel}: lo que hacía no se consigue en otro lado`
      );
    prueba.ve(
      come(W) > come(B) - 0.12,
      `sin ${papel}: la gente come (${porciento(come(W))} de lo que necesita; con todo, ${porciento(come(B))})`
    );
    cuenta(`sin ${papel}`, W, B);
    if (TODO && W.nohay && W.nohay[id])
      console.log(
        `      sin ${papel}: se quiso comprar · ${Object.entries(W.nohay[id])
          .sort((x, y) => y[1] - x[1])
          .map(([n, x]) => `${n} ${x.toFixed(0)}`)
          .join(' · ')}`
      );
  }
  {
    const dos = () => {
      const W = nace(['taller', 'super']);
      for (let i = 0; i < 90; i++) {
        motor.pasaUnDia(W);
        W.ev = [];
      }
      return JSON.stringify([W.a, W.p.map(p => [p.id, p.job, p.w]), W.tc, W.cpi, W.nohay]);
    };
    prueba.ve(dos() === dos(), 'el mismo pueblo sin taller ni súper, con la misma semilla, da lo mismo');
  }
}

if (toca('juntos')) {
  const variantes = [
    ['sin súper ni distribuidora', ['super', 'mayorista']],
    ['sin campo', ['cooperativa', 'estancia']],
    ['sin nadie que venda cosas', COSAS],
    ['sin ningún servicio', SERV],
    ['sin ninguno de los 25', Object.keys(PAPEL)],
    ['400 personas sin taller, seguros ni súper', ['taller', 'seguros', 'super'], 400],
    ['400 personas sin ningún servicio', SERV, 400]
  ];
  const conTodo = vive(nace(), [], DIAS);
  cinco(`semilla ${semilla}, con todo`, conTodo, []);
  for (const [titulo, sin, gente] of variantes) {
    let W, registro;
    try {
      W = nace(sin, gente);
      registro = quita(vive(W, ids(sin), DIAS), conTodo);
    } catch (error) {
      prueba.ve(false, `${titulo}: se rompe el día ${W ? W.day : 0} · ${error.message} · ${(error.stack.split('\n')[1] || '').trim()}`);
      continue;
    }
    cinco(titulo, registro, ids(sin));
    cuenta(titulo, W);
  }
}

if (toca('escasez')) {
  // solo llega lo que se pudo pagar. Se compara, casa por casa y día por día, lo que entró con lo que se pagó afuera
  const hasta = (W, niveles) => {
    while (W.day < primerDia) {
      if (niveles) motor.previa(W, niveles, primerDia);
      motor.pasaUnDia(W);
      W.ev = [];
      if (W.day === primerDia && niveles) motor.previa(W, niveles, primerDia);
    }
    return W;
  };
  const mide = (papel, prepara, antes) => {
    const W = hasta(nace([papel]), antes),
      id = PAPEL[papel],
      compra = papel === 'super' ? 'Comida comprada afuera' : 'Compra mayorista',
      quisoAntes = (W.nohay && W.nohay[id] && W.nohay[id][compra]) || 0,
      medida = { pag: 0, rec: 0, gratis: [] };
    if (prepara) prepara(W);
    const foto = () =>
      papel === 'super'
        ? Object.fromEntries(
            motor
              .hogaresHabitados(W)
              .filter(h => W.a[h].al)
              .map(h => [h, W.a[h].al.slice()])
          )
        : { [PAPEL.super]: W.a[PAPEL.super].st.slice() };
    let previo = foto(),
      precios = (papel === 'super' ? W.ps : W.pd).slice();
    medida.R = vive(W, [id], 120, (W, pagos) => {
      const ahora = foto();
      for (const hogar in previo) {
        if (!ahora[hogar]) continue;
        const pagado = motor.sumaDe(pagos.filter(e => e.f === hogar && e.t === 'ext' && e.k === compra).map(e => e.x));
        let recibido = 0;
        previo[hogar].forEach((x, i) => {
          if (i !== LECHE && ahora[hogar][i] > x + 1e-9) recibido += (ahora[hogar][i] - x) * precios[i];
        });
        /* la leche puede ser de la vaca de la casa */ medida.pag += pagado;
        medida.rec += recibido;
        if (recibido > 1 && pagado < 0.01) medida.gratis.push(`${hogar} el día ${W.day}, por ${recibido.toFixed(1)}`);
      }
      previo = ahora;
      precios = (papel === 'super' ? W.ps : W.pd).slice();
    });
    medida.quiso = ((W.nohay && W.nohay[id] && W.nohay[id][compra]) || 0) - quisoAntes;
    medida.come = come(W);
    medida.W = W;
    return medida;
  };
  const resume = medida => `quiso ${medida.quiso | 0}, pagó afuera ${medida.pag | 0}, entró por ${medida.rec | 0}`,
    entra = (nombre, medida) => {
      prueba.ve(
        !medida.gratis.length && medida.rec <= medida.pag * 1.02 + 1,
        `${nombre}: no entra nada que no se haya pagado (${resume(medida)})${medida.gratis.length ? ': ' + medida.gratis.slice(0, 4).join('; ') : ''}`
      );
      cinco(nombre, medida.R, []);
    };
  const A = mide('super'),
    B = mide('super', null, { dol: 2 });
  entra('sin súper', A);
  entra('sin súper y casi sin dólares', B);
  prueba.ve(
    A.pag > 1000 && A.rec > A.pag * 0.7,
    `sin súper: lo que se paga afuera llega a las casas (${porciento(A.rec / A.pag)} de lo pagado, a los precios de acá)`
  );
  prueba.ve(
    B.pag / B.quiso < A.pag / A.quiso - 0.1 && B.come < A.come - 0.1,
    `casi sin dólares se trae menos y se come menos: se pagó ${porciento(B.pag / B.quiso)} de lo que se quiso (con dólares, ${porciento(A.pag / A.quiso)}) y se come ${porciento(B.come)} (con dólares, ${porciento(A.come)})`
  );
  const mayorista = mide('mayorista'),
    sinImportar = mide('mayorista', W => motor.ponRegla(W, 'aut', 0));
  entra('sin distribuidora', mayorista);
  entra('sin distribuidora y con las importaciones prohibidas', sinImportar);
  prueba.ve(
    mayorista.pag > 1000 && sinImportar.pag < 1 && sinImportar.rec < 1 && sinImportar.come < mayorista.come - 0.3,
    `con las importaciones prohibidas el súper no trae nada y la góndola se vacía: pagó ${sinImportar.pag | 0} y entró ${sinImportar.rec | 0}; se come ${porciento(sinImportar.come)} (pudiendo importar, ${porciento(mayorista.come)})`
  );
  if (TODO)
    for (const [nombre, medida] of [
      ['sin súper', A],
      ['sin súper y casi sin dólares', B],
      ['sin distribuidora', mayorista],
      ['sin distribuidora, sin importar', sinImportar]
    ])
      cuenta(nombre, medida.W);
}

if (toca('cambios')) {
  // leyes, golpes, órdenes y cambios de régimen: el lugar que no está sigue sin recibir nada
  const SIN = ['taller', 'super', 'inmobiliaria', 'electro'],
    faltantes = ids(SIN),
    puebloBase = nace(SIN);
  while (puebloBase.day < primerDia) {
    motor.pasaUnDia(puebloBase);
    puebloBase.ev = [];
  }
  const TODA = [0, 1, 2, 3, 4, 5, 6],
    ley = (W, ...reg) => {
      const revisadas = reg.map(r => motor.revisa(W, r));
      return revisadas.some(r => typeof r === 'string') ? false : !!motor.sanciona(W, { tit: 'x', txt: 'x', reg: revisadas });
    },
    alguien = W => W.p.find(p => p.t === 'activo' && p.age > 20 && !p.fijo);
  const grupos = {
      'cambios de régimen': {},
      golpes: {},
      'acciones sobre el lugar que no está': {},
      leyes: {},
      'reglas llevadas al extremo': {},
      'dos cambios a la vez': {}
    },
    debe = new Set(); // debe: los que tienen que haberse hecho, o la prueba no prueba nada
  for (const regimen of ['estado', 'trab', 'nada']) {
    grupos['cambios de régimen'][regimen] = W => motor.cambiaElRegimen(W, regimen, 0);
    grupos['cambios de régimen'][regimen + ' y vuelta como antes'] = W => motor.cambiaElRegimen(W, regimen, 50) && 'v';
    grupos['cambios de régimen'][regimen + ' y vuelta repartido entre todos'] = W => motor.cambiaElRegimen(W, regimen, 0) && 't';
  }
  for (const caso of Object.keys(grupos['cambios de régimen'])) debe.add(caso);
  for (const golpe of Object.keys(motor.SACUDIDAS)) grupos.golpes[golpe] = W => motor.sacude(W, golpe);
  for (const golpe of ['sequia', 'deva', 'bono', 'exodo', 'cierran', 'petro']) debe.add(golpe);
  for (const lugar of faltantes)
    Object.assign(grupos['acciones sobre el lugar que no está'], {
      ['expropiar ' + lugar]: W => motor.expropiaEmpresa(W, lugar, 'gob', 0),
      ['dárselo a quienes trabajan ' + lugar]: W => motor.expropiaEmpresa(W, lugar, 'trab', 50),
      ['privatizar ' + lugar]: W => motor.privatizaEmpresa(W, lugar),
      ['bolsa ' + lugar]: W => motor.empiezaACotizar(W, lugar, 30),
      ['acciones nuevas ' + lugar]: W => motor.emiteAcciones(W, lugar, 30),
      ['capital de afuera ' + lugar]: W => motor.invierteDesdeAfuera(W, lugar, 'amplia', 100),
      ['comprar acciones de ' + lugar]: W => motor.compraAcc(W, motor.hogaresHabitados(W)[0], lugar, 100),
      ['mandar gente a ' + lugar]: W => motor.pasaAOtroTrabajo(W, alguien(W), lugar),
      ['préstamo a ' + lugar]: W => motor.presta(W, lugar, 500),
      ['subsidio a ' + lugar]: W => motor.ayuda(W, 'gob', lugar, 500),
      ['daño en ' + lugar]: W => motor.danaEmpresa(W, lugar, 100),
      ['aporte a la ciencia de ' + lugar]: W => motor.financiaCiencia(W, lugar, 100)
    });
  for (const lugar of faltantes)
    Object.assign(grupos.leyes, {
      ['el Estado le paga a ' + lugar]: W => ley(W, { v: 'pago', de: ['gob'], a: [lugar], u: '$', x: 5e6, n: 'mes' }),
      [lugar + ' les paga a las casas']: W => ley(W, { v: 'pago', de: [lugar], a: ['hogares'], u: '$', x: 5e4, n: 'mes' }),
      ['cierra ' + lugar]: W => ley(W, { v: 'cierra', a: [lugar], d: TODA }),
      ['deuda de ' + lugar]: W => ley(W, { v: 'deuda', a: [lugar], x: 50 }),
      ['técnica en ' + lugar]: W => ley(W, { v: 'tecnica', a: [lugar], c: 'rinde', x: 50, queda: 1 })
    });
  Object.assign(grupos.leyes, {
    'subsidio a todas las empresas': W => ley(W, { v: 'pago', de: ['gob'], a: ['empresas'], u: '$', x: 2e6, n: 'mes' }),
    'las empresas pagan 5% de lo que venden': W =>
      ley(W, { v: 'pago', de: ['empresas'], a: ['gob'], u: '%', x: 5, m: 'ventas', s: 'paga' }),
    'todos arrancan igual': W => motor.reparteTodoIgual(W, true),
    'la tierra, para quien la trabaja': W => W.land.o.map((x, k) => motor.expropiaLote(W, k, 'trab', 0)).some(Boolean),
    'las casas alquiladas, para el Estado': W =>
      motor
        .hogaresHabitados(W)
        .map(h => motor.expropiaCasa(W, h, 'gob', 0))
        .some(Boolean)
  });
  for (const caso of ['subsidio a todas las empresas', 'las empresas pagan 5% de lo que venden', 'todos arrancan igual']) debe.add(caso);
  Object.assign(grupos['reglas llevadas al extremo'], {
    'IVA 0': W => motor.ponRegla(W, 'iva', 0),
    'importaciones prohibidas': W => motor.ponRegla(W, 'aut', 0),
    'arancel 100%': W => motor.ponRegla(W, 'ara', 100),
    'sin cupo de dólares': W => motor.ponRegla(W, 'cup', 0),
    'dólar fijo': W => motor.dolar(W, 'fijo')
  });
  Object.assign(grupos['dos cambios a la vez'], {
    'régimen de quienes trabajan y devaluación': W => {
      motor.cambiaElRegimen(W, 'trab', 0);
      motor.sacude(W, 'deva');
    },
    'sequía e importaciones prohibidas': W => {
      motor.sacude(W, 'sequia');
      motor.ponRegla(W, 'aut', 0);
    },
    'se cierra un banco y se va la mitad de los jóvenes': W => {
      motor.sacude(W, 'cierran');
      motor.sacude(W, 'exodo');
    }
  });
  const corre = cambio => {
    const W = structuredClone(puebloBase),
      registro = libro();
    let hecho,
      porLey = 0;
    registro.peor = 0;
    hecho = cambio(W);
    anota(registro, W, mira(W, faltantes, []));
    for (let dia = 0; dia < 40; dia++) {
      if (dia === 15 && (hecho === 'v' || hecho === 't')) hecho = motor.cambiaElRegimen(W, 'priv', 0, hecho === 't' ? 'todos' : undefined);
      motor.pasaUnDia(W);
      const pagos = W.ev;
      W.ev = [];
      for (const pago of pagos) if (/^Ley/.test(pago.k)) porLey += pago.x;
      registro.peor = Math.max(registro.peor, Math.abs(motor.revisaLasCuentas(W)));
      anota(registro, W, mira(W, faltantes, pagos));
    }
    return [registro, hecho, porLey];
  };
  const [sinTocar] = corre(() => 0);
  cinco(`sin ${SIN.join(', ')}, sin tocar nada`, sinTocar, faltantes);
  const usd = [];
  for (const grupo in grupos) {
    const mal = [],
      nohizo = [];
    let cantidad = 0;
    for (const caso in grupos[grupo]) {
      cantidad++;
      let registro, hecho, porLey;
      try {
        [registro, hecho, porLey] = corre(grupos[grupo][caso]);
      } catch (error) {
        mal.push(`${caso}: se rompe · ${error.message} · ${(error.stack.split('\n')[1] || '').trim()}`);
        continue;
      }
      if (debe.has(caso) && (hecho === false || hecho === 0 || (/^(subsidio a todas|las empresas pagan)/.test(caso) && !(porLey > 1))))
        nohizo.push(caso);
      if (!limpio(registro, 'reservas')) usd.push(`${caso}${dice(registro, 'reservas')}`);
      const clases = ['plata', 'numeros', 'gente', 'pagos', 'tiene'].filter(
        clase => !limpio(registro, clase) && JSON.stringify(Object.keys(registro[clase])) !== JSON.stringify(Object.keys(sinTocar[clase]))
      );
      /* lo que ya pasaba sin tocar nada se dijo arriba, una sola vez */ if (clases.length)
        mal.push(`${caso}${clases.map(q => dice(registro, q)).join('')}`);
    }
    prueba.ve(
      !mal.length,
      `${grupo} (${cantidad}): la plata cierra cada día, los números existen y lo que no está sigue sin gente, sin pagos y sin nada${mal.length ? ' · ' + mal.slice(0, 6).join(' · ') : ''}`
    );
    if (nohizo.length) prueba.ve(false, `${grupo}: no se llegó a probar, el motor no lo hizo: ${nohizo.join(', ')}`);
  }
  prueba.ve(
    !usd.length,
    `después de cualquiera de esos cambios, el Banco Central no entrega dólares que no tiene${usd.length ? ' · ' + usd.slice(0, 5).join(' · ') : ''}`
  );
}
prueba.fin();
