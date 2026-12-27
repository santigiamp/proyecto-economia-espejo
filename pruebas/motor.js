/* Economía Espejo · pruebas del motor: un año entero, con varias semillas. Uso: node pruebas/motor.js [semilla]
   La plata, los números y las reservas se miran todos los días del año, no solo el último. */
'use strict';
const { abre, pueblo, juez } = require('./carga.js'),
  prueba = juez('Motor'),
  SEM = process.argv[2] ? [+process.argv[2]] : [7, 11];
const corre = (motor, W, dias) => {
    for (let i = 0; i < dias; i++) {
      motor.pasaUnDia(W);
      W.ev = [];
    }
    return W;
  },
  comoPorciento = x => (x * 100).toFixed(1) + '%',
  raro = objeto => {
    const malos = [];
    const anda = (x, ruta, hondo) => {
      if (typeof x === 'number') {
        if (!Number.isFinite(x)) malos.push(ruta);
      } else if (x && typeof x === 'object' && hondo < 4) for (const clave in x) anda(x[clave], ruta + '.' + clave, hondo + 1);
    };
    anda(objeto, '', 0);
    return malos;
  };
// lo que se mira cada día: el mayor desvío de la plata y su día, y la primera vez que un número no existe o queda bajo cero donde no puede
const anual = () => ({ a: 0, d: 0, v: {} }),
  mira = (motor, W, diario) => {
    const desvio = Math.abs(motor.revisaLasCuentas(W));
    if (!(desvio <= diario.a)) {
      diario.a = desvio;
      diario.d = W.day;
    }
    const pon = falla => {
      diario.v[falla] = diario.v[falla] || W.day;
    };
    for (const falla of raro(W)) pon('no es un número ' + falla);
    if (W.a.bc.usd < -1e-6) pon('reservas bajo cero');
    if (!(W.tc > 0 && W.cpi > 0)) pon('dólar o precios en cero');
    for (const id in W.a) {
      const A = W.a[id];
      if (A.dep < -0.01) pon(id + ' con la cuenta bajo cero');
      for (const campo of ['st', 'al']) if (A[campo] && A[campo].some(x => x < -1e-6)) pon(id + ' con mercadería bajo cero');
    }
  },
  vive = (motor, W, dias, diario) => {
    for (let i = 0; i < dias; i++) {
      motor.pasaUnDia(W);
      W.ev = [];
      mira(motor, W, diario);
    }
    return W;
  },
  cuales = diario =>
    Object.entries(diario.v)
      .slice(0, 4)
      .map(([k, d]) => `${k} (día ${d})`)
      .join(', ');
for (const semilla of SEM) {
  const { M: motor } = abre(semilla),
    puebloBase = pueblo(motor, semilla),
    casos = {
      'sin cambios': () => 0,
      'sin IVA, con las reglas': W => motor.ponRegla(W, 'iva', 0),
      'sin IVA, nadie toca sus precios': W => {
        motor.ponRegla(W, 'iva', 0);
        motor.avisaIVA(W);
        motor.esperan(W);
      },
      'sin IVA, todos lo pasan entero': W => {
        motor.ponRegla(W, 'iva', 0);
        motor.avisaIVA(W);
        motor.esperan(W);
        for (const empresa of motor.EMPRESAS) if (motor.tocaIVA(W, empresa)) motor.decide(W, empresa, { iva: 100, dice: 'x' });
      },
      'todos compran menos en el bar': W =>
        motor.decidenP(
          W,
          W.p
            .filter(p => p.age > 12)
            .map(persona => ({
              id: persona.id,
              dice: 'x',
              compra: [{ id: 'bar', x: 0 }],
              reclamo: [{ id: 'bar', x: 'que baje los precios' }],
              rato: ['musica'],
              plantas: 1
            }))
        ),
      'sin IVA, dólar fijo que nadie mueve': W => {
        motor.ponRegla(W, 'iva', 0);
        motor.avisaIVA(W);
        motor.esperan(W);
        motor.dolar(W, 'fijo');
        W.a.bc.li = 1e9;
      },
      'el Central lo fija en 2.500': W => motor.decide(W, 'bc', { dolar: 2500, dice: 'x' }),
      'IVA al máximo': W => motor.ponRegla(W, 'iva', 100),
      'importaciones prohibidas': W => motor.ponRegla(W, 'aut', 0),
      'arancel 100% y sin cupo de dólares': W => {
        motor.ponRegla(W, 'ara', 100);
        motor.ponRegla(W, 'cup', 0);
      }
    },
    alAño = {},
    aCuatroMeses = {}; // aCuatroMeses: cómo estaba cada caso a los cuatro meses. Más adelante puede haber una devaluación, y ahí los precios se mueven por otra cosa
  for (const caso in casos) {
    const W = structuredClone(puebloBase);
    const diario = anual();
    casos[caso](W);
    mira(motor, W, diario);
    vive(motor, W, 120, diario);
    aCuatroMeses[caso] = structuredClone(W);
    vive(motor, W, 245, diario);
    alAño[caso] = W;
    prueba.ve(
      diario.a < 1e-6,
      `semilla ${semilla}, ${caso}: la plata cierra todos los días del año (peor desvío ${diario.a.toExponential(1)}, el día ${diario.d})`
    );
    prueba.ve(
      !Object.keys(diario.v).length,
      `semilla ${semilla}, ${caso}: todos los días los números existen y ninguno queda bajo cero donde no puede${Object.keys(diario.v).length ? ': ' + cuales(diario) : ''}`
    );
  }
  for (const caso in alAño) {
    const contraSinCambios = dato => ((alAño[caso][dato] / alAño['sin cambios'][dato]) * 100).toFixed(0);
    console.log(
      `      semilla ${semilla}, ${caso}: precios ${contraSinCambios('cpi')}, dólar ${contraSinCambios('tc')}, reservas ${alAño[caso].a.bc.usd | 0}`
    );
  }
  const precios = caso => motor.comoEstan(aCuatroMeses[caso], aCuatroMeses['sin cambios'], 'super'),
    ventasBar = caso => alAño[caso].a.bar.rev / alAño['sin cambios'].a.bar.rev - 1;
  prueba.ve(
    Math.abs(precios('sin IVA, nadie toca sus precios')) < 0.02,
    `semilla ${semilla}: si nadie decide, los precios del súper quedan casi igual (${comoPorciento(precios('sin IVA, nadie toca sus precios'))})`
  );
  prueba.ve(
    precios('sin IVA, todos lo pasan entero') < -0.12,
    `semilla ${semilla}: si lo pasan entero, bajan (${comoPorciento(precios('sin IVA, todos lo pasan entero'))})`
  );
  prueba.ve(
    ventasBar('todos compran menos en el bar') < -0.4,
    `semilla ${semilla}: si la gente deja de ir al bar, el bar vende menos (${comoPorciento(ventasBar('todos compran menos en el bar'))})`
  );
  const dol = W => (W.tc / motor.TC0) * motor.DOLAR,
    dolarFijo = alAño['sin IVA, dólar fijo que nadie mueve'];
  prueba.ve(
    motor.deFlota(puebloBase) && Math.abs(dol(puebloBase) / motor.DOLAR - 1) < 0.35,
    `semilla ${semilla}: el dólar arranca flotando ($ ${dol(puebloBase).toFixed(0)})`
  );
  prueba.ve(
    Math.abs(dol(dolarFijo) - dol(puebloBase)) < 1 && dolarFijo.a.bc.usd >= 0,
    `semilla ${semilla}: si lo decide el Central y no lo mueve, no salta solo (reservas ${dolarFijo.a.bc.usd | 0})`
  );
  prueba.ve(Math.abs(dol(alAño['el Central lo fija en 2.500']) - 2500) < 1, `semilla ${semilla}: el Central puede ponerle precio`);
  {
    const flotaCon = veces => {
      const W = structuredClone(puebloBase);
      W.fl = { u: 5000, t: W.tc, m: 5000 * veces };
      W.a.bc.usd = 5000 * veces;
      for (let i = 0; i < 200; i++) motor.flota(W);
      return Math.log(W.tc / puebloBase.tc);
    };
    prueba.ve(
      Math.abs(flotaCon(0.5) + flotaCon(2)) < 0.02 && flotaCon(0.5) > 0.15,
      `semilla ${semilla}: flotando, sube y baja con la misma fuerza`
    );
  }
  const seguido = corre(motor, structuredClone(puebloBase), 60),
    motorOtro = abre(semilla).M,
    puebloOtro = pueblo(motorOtro, semilla),
    seguidoOtro = corre(motorOtro, puebloOtro, 60);
  prueba.ve(JSON.stringify(seguido.a) === JSON.stringify(seguidoOtro.a), `semilla ${semilla}: la misma semilla da lo mismo`);
  {
    const copia = structuredClone(seguido),
      x = JSON.stringify(copia);
    motor.completa(copia, copia);
    prueba.ve(JSON.stringify(copia) === x, 'abrir una partida guardada no le cambia nada');
  }
  {
    const motorNuevo = abre(semilla).M,
      [epoca] = motorNuevo.arranque(new Date(2026, 11, 24, 12));
    motorNuevo.ponFecha(epoca);
    const W = motorNuevo.creaPueblo(semilla, true, 'pais'),
      diario = anual();
    mira(motorNuevo, W, diario);
    vive(motorNuevo, W, 60, diario);
    prueba.ve(
      diario.a < 1e-6 && !Object.keys(diario.v).length,
      `semilla ${semilla}: el pueblo recién creado también cierra y tiene todos sus números, desde el primer día${Object.keys(diario.v).length ? ': ' + cuales(diario) : ''}`
    );
  }
  {
    const motorNuevo = abre(semilla).M,
      [epoca, primerDia] = motorNuevo.arranque(new Date(2026, 11, 24, 12));
    motorNuevo.ponFecha(epoca);
    const W = motorNuevo.creaPueblo(semilla, true, 'pais');
    while (W.day < primerDia) {
      motorNuevo.previa(W, { dol: 2 }, primerDia);
      motorNuevo.pasaUnDia(W);
      W.ev = [];
      if (W.day === primerDia) motorNuevo.previa(W, { dol: 2 }, primerDia);
    }
    const dolaresAntes = W.a.bc.usd;
    motorNuevo.sacude(W, 'exodo');
    const dolaresDespues = W.a.bc.usd,
      diario = anual();
    vive(motorNuevo, W, 60, diario);
    prueba.ve(
      dolaresDespues > -1e-6 && !diario.v['reservas bajo cero'] && diario.a < 1e-6,
      `semilla ${semilla}: casi sin dólares, si se va la mitad de los jóvenes el Banco Central no entrega dólares que no tiene (reservas: ${dolaresAntes.toFixed(0)} antes y ${dolaresDespues.toFixed(0)} después)`
    );
  }
}
prueba.fin();
