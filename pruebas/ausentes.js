/* Economía Espejo · lo que deja en el banco quien se va del pueblo.
   Lo que tiene que cumplir: quien se va se lleva de sus ahorros solo lo que los dólares del Banco Central permiten; el resto queda en su cuenta, a su nombre,
   y sale cuando vuelve a haber dólares. Sigue siendo de quien se fue: no es de ninguna casa ni de nadie del pueblo (no figura en ningún patrimonio, no paga leyes, no se hereda).
   Para el banco es un depósito como cualquier otro: cuenta para prestar, para el encaje y para comprar bonos (así lo decidió el dueño: «lo que pasa en la realidad»). Ese resto no está en la cuenta de la casa: es un monto por banco (`W.aus[banco]`), y lo que fue saliendo se suma en `W.ausS`.
   Y rinde como cualquier depósito (también lo decidió el dueño: «recomiendo que cobre» · «sí»): el día en que el banco paga «Intereses de depósitos», el resto crece con la misma tasa que cobra cualquier cliente de ese banco,
   ese interés se suma al resto, lo paga el banco (le figura entre sus intereses pagados) y no es de ninguna casa; con un encaje del 100% no rinde, como ningún depósito; y cuando vuelven los dólares sale también lo que rindió.
   Se mira TODOS los días: las reservas nunca quedan bajo cero, la plata cierra, los libros de cada banco cierran, cada banco debe lo mismo que suman las cuentas de sus clientes más el resto que guarda,
   el resto solo sube el día en que alguien se va o por ese interés (ni más ni menos) y solo baja por lo que sale hacia afuera (lo mismo que suma `W.ausS`), sin figurar como pago de ninguna casa.
   Uso: node pruebas/ausentes.js [semilla] [--gente 400] [--sin taller,super] [--dias 365]
        ... --solo "éxodo y cierra un banco"     un solo caso, con cada falla y su día (para repetir un problema)
        ... --corto                               solo los siete casos principales (para un pueblo grande, que tarda)
        ... --todo                                cuenta además cómo quedó cada pueblo
   Las reservas se vacían con un pago del Estado hacia afuera (`pagaA`), no tocando el número: así la plata sigue cerrando. */
'use strict';
const vm = require('vm'),
  { abre, juez } = require('./carga.js'),
  informe = juez('Ahorros de quien se va'),
  ARG = process.argv.slice(2),
  pos = [],
  opciones = {};
for (let i = 0; i < ARG.length; i++)
  if (['--gente', '--dias', '--sin', '--solo'].includes(ARG[i])) opciones[ARG[i].slice(2)] = ARG[++i];
  else if (ARG[i].startsWith('--')) opciones[ARG[i].slice(2)] = 1;
  else pos.push(ARG[i]);
const semilla = +(pos[0] || 7),
  DIAS = +opciones.dias || 365,
  GENTE = +opciones.gente || 0,
  { M: Motor, c: contexto } = abre(semilla),
  PAPEL = vm.runInContext('PAPEL', contexto),
  SIN = (opciones.sin || '').split(',').filter(k => Object.hasOwn(PAPEL, k));
const internas = vm.runInContext('({ pay: pagaA, leave: seVaDelPueblo, arrive: ocupanCasaNueva, ausentes, succession: reparteHerencia, closeBank: cierraBanco, die: fallece, deCasa })', contexto),
  [fecha, PRIMER_DIA] = Motor.arranque(new Date(2026, 11, 24, 12));
Motor.ponFecha(fecha);
const titulo = `semilla ${semilla}${GENTE ? `, ${GENTE} personas` : ''}${SIN.length ? `, sin ${SIN.join(', ')}` : ''}`,
  SALIDA_DEL_RESTO = 'Ahorros que se llevan',
  B = Motor.BANKS,
  conUnDecimal = x => x.toFixed(1);
const nace = () => {
  const W = Motor.creaPueblo(semilla, true, 'pais', { ...(SIN.length ? { sin: SIN } : {}), ...(GENTE ? { gente: GENTE } : {}) });
  while (W.day < PRIMER_DIA) {
    Motor.pasaUnDia(W);
    W.ev = [];
  }
  Motor.doceJustos(W);
  return W;
};
const aus = (W, banco) => (W.aus && W.aus[banco]) || 0,
  resto = W => Motor.sumaDe(B.map(b => aus(W, b))),
  restos = W => Object.fromEntries(B.filter(b => aus(W, b)).map(b => [b, aus(W, b)]));
// el mismo pueblo si ese resto nunca hubiera estado en el banco: sale de lo que el banco debe y de lo que tiene guardado, y la plata sigue cerrando
const sinResto = W => {
  for (const banco of B) {
    const x = aus(W, banco);
    if (!x) continue;
    W.aus[banco] = 0;
    W.a[banco].deps -= x;
    W.a[banco].res -= x;
    W.a.bc.cum += x;
    W.a.ext.cum -= x;
  }
  return W;
};
const seca = (W, deja = 0) => {
    const x = (W.a.bc.usd - deja) * W.tc;
    return x > 0.01 ? internas.pay(W, 'gob', 'ext', x, 'Prueba: se van los dólares') : 0;
  },
  vuelven = (W, usd) => internas.pay(W, 'ext', 'gob', usd * W.tc, 'Prueba: vuelven los dólares');
const raro = objeto => {
  const hallados = [];
  const anda = (x, camino, nivel) => {
    if (typeof x === 'number') {
      if (!Number.isFinite(x)) hallados.push(camino);
    } else if (x && typeof x === 'object' && nivel < 4) for (const clave in x) anda(x[clave], camino + '.' + clave, nivel + 1);
  };
  anda(objeto, '', 0);
  return hallados;
};

// Lo que se mira cada día. `cuaderno` junta la primera vez de cada falla, con su día. antes: el resto de cada casa antes de ese día; pagos: los pagos del día
const libro = () => ({ v: {}, rojo: {}, peor: 0, min: Infinity, dmin: 0, hubo: 0, salio: 0, rindio: 0, dias: 0, floja: 0 }),
  ROJO = [],
  INTERESES = 'Intereses de depósitos'; // rojo: cuentas bajo cero. Se cuentan aparte, al final: no son del resto de quien se fue
// La tasa que cada banco les pagó ese día a sus clientes: lo que cobró cada uno sobre lo que tenía justo antes de cobrar (se rehace hacia atrás con los pagos del día). Se toma la del medio; ig: cuántos cobraron esa misma. Si ese día no pagó intereses, 0
const tasas = (W, pagos) => {
  const porBanco = {};
  for (const banco of B) {
    const lista = [];
    pagos.forEach((pago, i) => {
      if (pago.k !== INTERESES || pago.f !== banco || !W.a[pago.t]) return;
      let tenia = W.a[pago.t].dep - pago.x;
      for (let j = pagos.length - 1; j > i; j--) {
        const otro = pagos[j];
        tenia -=
          otro.k === 'Retiro de efectivo'
            ? otro.t === pago.t
              ? -otro.x
              : 0
            : otro.k === 'Depósito de efectivo'
              ? otro.f === pago.t
                ? otro.x
                : 0
              : (otro.t === pago.t ? otro.x : 0) - (otro.f === pago.t ? otro.x : 0);
      }
      if (tenia > 1) lista.push(pago.x / tenia);
    });
    lista.sort((x, y) => x - y);
    const media = lista.length ? lista[lista.length >> 1] : 0;
    porBanco[banco] = {
      r: media,
      n: lista.length,
      ig: lista.filter(x => Math.abs(x / media - 1) < 1e-9).length,
      pago: Motor.sumaDe(pagos.filter(e => e.k === INTERESES && e.f === banco).map(e => e.x))
    };
  }
  return porBanco;
};
function mira(W, cuaderno, antes, pagos) {
  const pon = falla => {
    const molde = falla.replace(/-?\d+(\.\d+)?(e[-+]?\d+)?/g, '#'),
      z = cuaderno.v[molde] || (cuaderno.v[molde] = { t: falla, d: W.day, n: 0 });
    z.n++;
  };
  miraLaPlata(W, cuaderno, pon);
  miraLosBancos(W, pon);
  miraLasCuentas(W, cuaderno, pon);
  if (antes) miraElResto(W, cuaderno, antes, pagos, pon);
}
// que la plata cierre, las reservas no bajen de cero y no haya números rotos
function miraLaPlata(W, cuaderno, pon) {
  const desvio = Math.abs(Motor.revisaLasCuentas(W));
  if (desvio > cuaderno.peor) cuaderno.peor = desvio;
  if (!(desvio < 1e-6)) pon(`la plata no cierra: desvío ${desvio.toExponential(1)}`);
  if (W.a.bc.usd < cuaderno.min) {
    cuaderno.min = W.a.bc.usd;
    cuaderno.dmin = W.day;
  }
  if (!(W.a.bc.usd >= -1e-6)) pon(`reservas de ${W.a.bc.usd.toFixed(2)} dólares`);
  for (const clave of raro(W)) pon('no es un número: ' + clave);
  if (!(W.tc > 0 && W.cpi > 0)) pon('dólar o precios en cero');
}
function miraLosBancos(W, pon) {
  for (const banco of B) {
    let suma = aus(W, banco);
    for (const id in W.a) if (W.a[id].bank === banco) suma += W.a[id].dep + (W.a[id].froz || 0);
    if (Math.abs(suma - W.a[banco].deps) > 1e-6)
      pon(`el banco ${banco} debe ${W.a[banco].deps.toFixed(2)} y las cuentas de sus clientes más el resto suman ${suma.toFixed(2)}`);
    if (W.a[banco].res < -0.01) pon(`el banco ${banco} tiene reservas de ${W.a[banco].res.toFixed(2)}`);
    if (!(aus(W, banco) >= -1e-9)) pon(`en el banco ${banco} quedó un resto de ${aus(W, banco)}`);
    if (W.a[banco].shut && aus(W, banco) > 1e-9) pon(`el banco ${banco}, que cerró, guarda un resto de ${aus(W, banco).toFixed(2)}`);
    const libros = W.lib && W.lib[banco];
    if (libros && libros.p && libros.p.d === W.day && !(libros.p.dif < 1e-4))
      pon(`los libros del banco ${banco} no cierran: diferencia de ${libros.p.dif.toFixed(4)}`);
  }
}
function miraLasCuentas(W, cuaderno, pon) {
  if (!((W.ausS || 0) >= 0)) pon(`lo que salió suma ${W.ausS}`);
  for (const id in W.a) {
    const A = W.a[id];
    if (A.dep < -0.01) {
      const z = cuaderno.rojo[id] || (cuaderno.rojo[id] = { t: `${id} con ${A.dep.toFixed(2)}`, d: W.day, n: 0 });
      z.n++;
    }
    if (A.aus) pon(`${id} tiene en su cuenta un resto de ${A.aus}`);
  }
}
const conCuatro = x => x.toFixed(4),
  comoPorciento = parte => (parte * 100).toFixed(1);
// lo que entró y salió hoy del resto, comparado con la foto de antes
function miraElResto(W, cuaderno, antes, pagos, pon) {
  const salio = (W.ausS || 0) - antes.s,
    entro = resto(W) - antes.t + salio;
  /* salio: lo que salió hoy; entro: lo que entró hoy al resto */ if (salio < -1e-9) pon(`lo que salió bajó ${(-salio).toFixed(2)}`);
  else cuaderno.salio += salio;
  // esperado: lo que tenía que rendir hoy el resto, con la tasa que cobraron los clientes de cada banco. Si ese día además salió una parte, vale haber rendido antes o después de salir
  const tasasHoy = tasas(W, pagos),
    rindeAntes = Motor.sumaDe(B.map(b => antes.b[b] * tasasHoy[b].r)),
    rindeDespues = Motor.sumaDe(B.map(b => (aus(W, b) * tasasHoy[b].r) / (1 + tasasHoy[b].r))),
    esperado = Math.abs(entro - rindeDespues) < Math.abs(entro - rindeAntes) ? rindeDespues : rindeAntes,
    tolerancia = 1e-6 + 1e-9 * antes.t,
    seFueAlguien = W.gone > antes.g;
  if (B.some(b => tasasHoy[b].n && tasasHoy[b].ig * 2 < tasasHoy[b].n)) cuaderno.floja++;
  miraLoQueEntro(cuaderno, { entro, esperado, tolerancia, seFueAlguien }, pon);
  if (!seFueAlguien && salio < 1e-9 && pagos.length <= 4000) miraLosInteresesAnotados(W, antes, tasasHoy, pon);
  if (salio > 1e-6 && W.gone === antes.g && pagos.some(e => e.k === SALIDA_DEL_RESTO))
    pon(`la salida del resto figura como un pago de ${pagos.find(e => e.k === SALIDA_DEL_RESTO).f}`);
}
function miraLoQueEntro(cuaderno, { entro, esperado, tolerancia, seFueAlguien }, pon) {
  if (entro < -1e-6) pon(`el resto bajó ${(-entro).toFixed(2)} más de lo que salió hacia afuera`);
  else if (entro - esperado > tolerancia) {
    if (seFueAlguien) cuaderno.hubo += entro - esperado;
    else
      pon(
        `el resto subió ${conCuatro(entro)} un día en que nadie se fue, y con la tasa que cobraron los clientes del banco le tocaban ${conCuatro(esperado)} de interés`
      );
  } else if (entro - esperado < -tolerancia)
    pon(`el resto rindió ${conCuatro(entro)} y con la tasa que cobraron los clientes del banco le tocaban ${conCuatro(esperado)}`);
  if (esperado > 1e-9 && entro > 1e-9) {
    cuaderno.rindio += Math.min(entro, esperado);
    cuaderno.dias++;
  }
}
// que cada banco anote como pagado lo que les pagó a sus clientes más lo que creció el resto
function miraLosInteresesAnotados(W, antes, tasasHoy, pon) {
  for (const banco of B) {
    const flujos = W.flu === antes.F ? W.flu : W.prev /* si hoy cerró el mes, lo pagado quedó en el mes cerrado */,
      pagadoHoy = ((flujos && flujos[banco] && flujos[banco].out[INTERESES]) || 0) - antes.f[banco],
      crecio = aus(W, banco) - antes.b[banco];
    if (
      pagadoHoy >= 0 &&
      !W.a[banco].shut &&
      (pagadoHoy > 0 || crecio > 1e-6) &&
      Math.abs(pagadoHoy - tasasHoy[banco].pago - crecio) > 1e-6
    )
      pon(
        `al banco ${banco} le figuran ${conCuatro(pagadoHoy)} de intereses de depósitos pagados hoy, y son ${conCuatro(tasasHoy[banco].pago)} a sus clientes más ${conCuatro(crecio)} al resto`
      );
  }
}
const foto = W => ({
  t: resto(W),
  s: W.ausS || 0,
  g: W.gone,
  F: W.flu,
  b: Object.fromEntries(B.map(b => [b, aus(W, b)])),
  f: Object.fromEntries(B.map(b => [b, (W.flu[b] && W.flu[b].out[INTERESES]) || 0]))
});
// un pueblo que vive `dias`, mirado cada día; `cada(W, i)` hace algo antes de cada día
function vive(W, dias, cuaderno = libro(), cada) {
  mira(W, cuaderno, null, []);
  let ultimo = W.day;
  /* ultimo: el último día en que el resto bajó, o no había resto, o no había dólares */ for (let i = 0; i < dias; i++) {
    if (cada) cada(W, i);
    const antes = foto(W),
      salidoAntes = cuaderno.salio,
      dolaresAntes = W.a.bc.usd * W.tc;
    Motor.pasaUnDia(W);
    const pagos = W.ev;
    W.ev = [];
    mira(W, cuaderno, antes, pagos);
    if (cuaderno.salio > salidoAntes || resto(W) < 0.01 || dolaresAntes < 1 || W.a.bc.usd * W.tc < 1) ultimo = W.day;
    else if (W.day - ultimo > 35 && !cuaderno.duerme) cuaderno.duerme = W.day;
  }
  return cuaderno;
}
// el pueblo vive sin dólares, mirado cada día; `cada(antes, pagos, copia)` recibe la foto de antes, los pagos del día y cómo quedó
function seco(copia, dias, cuaderno, cada) {
  mira(copia, cuaderno, null, []);
  for (let i = 0; i < dias; i++) {
    seca(copia);
    const antes = foto(copia);
    Motor.pasaUnDia(copia);
    const pagos = copia.ev;
    copia.ev = [];
    mira(copia, cuaderno, antes, pagos);
    if (cada) cada(antes, pagos, copia);
  }
  return cuaderno;
}
const fallas = cuaderno => Object.values(cuaderno.v),
  dice = cuaderno =>
    fallas(cuaderno).length
      ? ': ' +
        fallas(cuaderno)
          .slice(0, 5)
          .map(z => `${z.t} (día ${z.d}${z.n > 1 ? `, ${z.n} días` : ''})`)
          .join('; ') +
        (fallas(cuaderno).length > 5 ? `; y ${fallas(cuaderno).length - 5} más` : '')
      : '';

const puebloBase = nace(),
  exodo = W => Motor.sacude(W, 'exodo');
// ───────── casos de un año: qué se le hace al pueblo el día que empieza ─────────
const CASOS = {
  'sin tocar nada': { haz: () => 0, sobra: 1 },
  'éxodo, con los dólares que haya': {
    haz: W => {
      exodo(W);
    },
    sobra: 1
  },
  'casi sin dólares y éxodo': {
    haz: W => {
      seca(W, 20);
      exodo(W);
    }
  },
  'sin un dólar y éxodo': {
    haz: W => {
      seca(W);
      exodo(W);
    }
  },
  'sin un dólar cuatro meses, éxodo dos veces y todo desocupado se va': {
    haz: W => {
      seca(W);
      exodo(W);
      Motor.ponRegla(W, 'ida', 100);
    },
    cada: (W, i) => {
      if (i < 120) seca(W);
      if (i === 60) exodo(W);
    },
    quieto: 120
  },
  'éxodo y cierra un banco': {
    haz: W => {
      seca(W, 5);
      exodo(W);
      Motor.sacude(W, 'cierran');
    }
  },
  'cierra un banco y después éxodo': {
    haz: W => {
      seca(W, 5);
      Motor.sacude(W, 'cierras');
      exodo(W);
    }
  },
  'éxodo, y al mes cierra el banco donde quedó el resto': {
    haz: W => {
      seca(W);
      exodo(W);
    },
    cada: (W, i) => {
      if (i < 45) seca(W);
      if (i === 30) {
        const banco = Object.keys(restos(W))[0];
        if (banco) internas.closeBank(W, banco);
      }
    },
    quieto: 45
  },
  'éxodo y corrida al banco donde quedó el resto': {
    haz: W => {
      seca(W);
      exodo(W);
    },
    cada: (W, i) => {
      if (i < 20) seca(W);
      if (i === 1) {
        const banco = Object.keys(restos(W))[0];
        if (banco) Motor.empiezaRumor(W, 'banco', banco, 60);
      }
    },
    quieto: 20
  },
  'corralito y éxodo': {
    haz: W => {
      Motor.ponRegla(W, 'cor', 70);
      Motor.pasaUnDia(W);
      W.ev = [];
      seca(W, 5);
      exodo(W);
    }
  },
  'éxodo y después corralito': {
    haz: W => {
      seca(W, 5);
      exodo(W);
      Motor.ponRegla(W, 'cor', 70);
    },
    cada: (W, i) => {
      if (i === 90) Motor.ponRegla(W, 'cor', 0);
    }
  },
  'éxodo y todo pasa al Estado': {
    haz: W => {
      seca(W, 5);
      exodo(W);
      Motor.cambiaElRegimen(W, 'estado', 0);
    }
  },
  'éxodo y todo pasa a quienes trabajan, y vuelta': {
    haz: W => {
      seca(W, 5);
      exodo(W);
      Motor.cambiaElRegimen(W, 'trab', 0);
    },
    cada: (W, i) => {
      if (i === 40) Motor.cambiaElRegimen(W, 'priv', 0, 'todos');
    }
  },
  'éxodo y sin propiedad': {
    haz: W => {
      seca(W, 5);
      exodo(W);
      Motor.cambiaElRegimen(W, 'nada', 0);
    }
  },
  'éxodo y todos arrancan igual': {
    haz: W => {
      seca(W, 5);
      exodo(W);
      Motor.reparteTodoIgual(W, true);
    }
  },
  'dólar fijo, sin dólares y éxodo': {
    haz: W => {
      Motor.dolar(W, 'fijo');
      seca(W);
      exodo(W);
    }
  },
  'sin un dólar, éxodo y encaje del 0%': {
    haz: W => {
      Motor.ponRegla(W, 'enc', 0);
      seca(W);
      exodo(W);
    }
  },
  'sin un dólar, éxodo y encaje del 100%': {
    haz: W => {
      Motor.ponRegla(W, 'enc', 100);
      seca(W);
      exodo(W);
    }
  },
  'sin un dólar dos meses, éxodo, crédito al máximo y encaje del 0%': {
    haz: W => {
      Motor.ponRegla(W, 'enc', 0);
      Motor.ponRegla(W, 'cre', 250);
      seca(W);
      exodo(W);
    },
    cada: (W, i) => {
      if (i < 60) seca(W);
    },
    quieto: 60
  },
  'devaluación, importaciones al máximo y éxodo': {
    haz: W => {
      Motor.sacude(W, 'deva');
      Motor.ponRegla(W, 'ara', 0);
      seca(W, 1);
      exodo(W);
    }
  }
};
const corre = caso => {
  const receta = CASOS[caso],
    W = structuredClone(puebloBase),
    cuaderno = libro();
  receta.haz(W);
  W.ev = [];
  cuaderno.r0 = resto(W);
  cuaderno.casas0 = Object.keys(restos(W)).length;
  cuaderno.W = W;
  cuaderno.q = 0;
  vive(W, DIAS, cuaderno, (W, i) => {
    if (receta.cada) receta.cada(W, i);
    if (receta.quieto && i === receta.quieto) cuaderno.q = cuaderno.salio;
  });
  cuaderno.fin = resto(W);
  return cuaderno;
};
const CORTO = [
    'sin tocar nada',
    'sin un dólar y éxodo',
    'éxodo y cierra un banco',
    'éxodo y corrida al banco donde quedó el resto',
    'corralito y éxodo',
    'éxodo y después corralito',
    'éxodo y todo pasa al Estado'
  ],
  lista = opciones.solo ? [opciones.solo] : opciones.corto ? CORTO : Object.keys(CASOS);
if (opciones.solo && !CASOS[opciones.solo]) {
  console.log('Casos: ' + Object.keys(CASOS).join(' · '));
  process.exit(2);
}
// los números de un caso, para el renglón que dice si salió bien
const numerosDe = cuaderno => {
  const minimas = cuaderno.min < 0 ? cuaderno.min.toExponential(1) : conUnDecimal(cuaderno.min),
    bancos = cuaderno.casas0 === 1 ? 'banco' : 'bancos',
    dias = cuaderno.dias === 1 ? 'día' : 'días',
    reservas = `reservas mínimas ${minimas} el día ${cuaderno.dmin}; peor desvío ${cuaderno.peor.toExponential(1)}`,
    quedo = `quedó un resto de ${conUnDecimal(cuaderno.r0)} en ${cuaderno.casas0} ${bancos}`,
    rindio = `rindió ${cuaderno.rindio.toFixed(2)} en ${cuaderno.dias} ${dias} de intereses`;
  return `${reservas}; ${quedo}, ${rindio}, llegó a salir ${conUnDecimal(cuaderno.salio)} y al final quedan ${cuaderno.fin.toFixed(3)}`;
};
const porCaso = {};
for (const caso of lista) {
  let cuaderno;
  try {
    cuaderno = porCaso[caso] = corre(caso);
  } catch (error) {
    informe.ve(false, `${titulo}, ${caso}: se rompe · ${error.message} · ${(error.stack.split('\n')[1] || '').trim()}`);
    continue;
  }
  for (const z of Object.values(cuaderno.rojo)) ROJO.push(`${caso}: ${z.t} el día ${z.d}${z.n > 1 ? `, ${z.n} días` : ''}`);
  const floja = cuaderno.floja ? ` · ${cuaderno.floja} días la tasa de los clientes no se pudo medir bien` : '';
  informe.ve(
    !fallas(cuaderno).length,
    `${titulo}, ${caso}: ${DIAS} días con reservas sobre cero, la plata cerrada, los bancos al día y el resto quieto (${numerosDe(cuaderno)})${floja}${dice(cuaderno)}`
  );
  if (CASOS[caso].sobra && !SIN.length)
    informe.ve(
      cuaderno.hubo === 0 && cuaderno.r0 === 0,
      `${titulo}, ${caso}: con dólares de sobra nadie deja nada en el banco (${conUnDecimal(cuaderno.hubo + cuaderno.r0)})`
    );
  else if (CASOS[caso].sobra)
    console.log(
      `      ${titulo}, ${caso}: a este pueblo no le sobran dólares (tenía ${conUnDecimal(puebloBase.a.bc.usd)}); sin vaciarle las reservas quedó un resto de ${conUnDecimal(cuaderno.hubo + cuaderno.r0)}`
    );
  else if (!(cuaderno.r0 + cuaderno.hubo > 1)) {
    console.log(`      ${titulo}, ${caso}: no se probó, nadie dejó un resto`);
    if (!opciones.solo) process.exitCode = 3;
  } else if (DIAS < (CASOS[caso].quieto || 0) + 40)
    console.log(`      ${titulo}, ${caso}: con ${DIAS} días no se llega a ver si el resto sale`);
  else {
    const pasoElDia = cuaderno.duerme ? ` (pasó el día ${cuaderno.duerme})` : '',
      quieto = CASOS[caso].quieto,
      sinDolares = quieto ? ` · en los ${quieto} días sin dólares había salido ${conUnDecimal(cuaderno.q)}` : '';
    informe.ve(
      !cuaderno.duerme && cuaderno.salio > 1,
      `${titulo}, ${caso}: cuando vuelve a haber dólares, el resto sale: nunca pasó más de un mes con dólares en el Central y el resto quieto${pasoElDia} (salieron ${conUnDecimal(cuaderno.salio)}; quedan ${cuaderno.fin.toFixed(3)}, con reservas de ${conUnDecimal(cuaderno.W.a.bc.usd)} dólares)${sinDolares}`
    );
  }
  if (opciones.todo)
    console.log(
      `      ${caso}: ${cuaderno.W.p.length} personas, precios ${cuaderno.W.cpi.toFixed(0)}, dólar ${cuaderno.W.tc.toFixed(2)}, reservas ${cuaderno.W.a.bc.usd | 0}`
    );
}
informe.ve(
  !ROJO.length,
  `${titulo}: en ninguno de esos casos una casa o un lugar queda con la cuenta bajo cero${ROJO.length ? ' · ' + ROJO.slice(0, 6).join(' · ') + (ROJO.length > 6 ? ` · y ${ROJO.length - 6} más` : '') : ''}`
);
if (!opciones.solo) {
  const caso = 'casi sin dólares y éxodo',
    primera = porCaso[caso],
    segunda = corre(caso);
  if (primera)
    informe.ve(
      JSON.stringify([primera.W.a, primera.W.p, primera.W.tc]) === JSON.stringify([segunda.W.a, segunda.W.p, segunda.W.tc]),
      `${titulo}: el mismo pueblo, con la misma semilla, da lo mismo`
    );
  if (primera) {
    const guardado = structuredClone(primera.W),
      x = JSON.stringify(guardado);
    Motor.completa(guardado, guardado);
    informe.ve(JSON.stringify(guardado) === x, `${titulo}: abrir un pueblo guardado no le cambia nada`);
  }
}

// ───────── paso a paso: una casa entera se va sin dólares, y después se intenta gastar lo que dejó ─────────
if (!opciones.solo) {
  const W = structuredClone(puebloBase);
  seca(W);
  let casaIda = null,
    loQueTenia = 0;
  for (const persona of W.p.slice()) {
    if (
      !(persona.age >= 18) ||
      persona.fijo ||
      persona.job === 'igl' ||
      !W.p.includes(persona) ||
      internas.deCasa(W, persona.h).filter(q => q.age >= 18).length !== 1 ||
      !(W.a[persona.h].dep > 50)
    )
      continue;
    const clave = persona.h,
      ahorros = W.a[clave].dep + (W.a[clave].froz || 0) + (W.a[clave].cash || 0),
      restoAntes = resto(W);
    if (internas.leave(W, persona) && resto(W) - restoAntes > 1 && W.a[clave].np === 0) {
      casaIda = clave;
      loQueTenia = ahorros;
      break;
    }
  }
  if (!casaIda) {
    console.log(`      ${titulo}: no se probó el paso a paso, ninguna casa pudo irse entera`);
    process.exitCode = 3;
  } else {
    const cuenta = W.a[casaIda],
      quedo = resto(W),
      suBanco = cuenta.bank,
      otroBanco = B.find(q => q !== suBanco),
      cierraPlata = copia => Math.abs(Motor.revisaLasCuentas(copia || W)) < 1e-6,
      igual = () => Math.abs(resto(W) - quedo) < 1e-9 && cierraPlata();
    W.ev = [];
    informe.ve(
      cuenta.dep === 0 && !cuenta.aus && quedo > 1 && Math.abs(aus(W, suBanco) - quedo) < 1e-9 && W.a.bc.usd > -1e-9 && cierraPlata(),
      `${titulo}: la casa ${casaIda} se fue sin dólares en el Central: no se llevó nada, y en el banco ${suBanco} quedaron ${conUnDecimal(quedo)} a su nombre, fuera de la cuenta de la casa (tenía ${conUnDecimal(loQueTenia)}; reservas ${W.a.bc.usd.toFixed(2)})`
    );
    {
      const copia = structuredClone(W),
        cerrado = internas.closeBank(copia, suBanco);
      informe.ve(
        cerrado &&
          Math.abs(aus(copia, otroBanco) - quedo) < 1e-9 &&
          aus(copia, suBanco) === 0 &&
          !(copia.a[casaIda].froz > 0) &&
          cierraPlata(copia),
        `${titulo}: si cierra su banco, el resto pasa entero al otro banco: ni se pierde ni se duplica (${conUnDecimal(aus(copia, otroBanco))} en ${otroBanco}, ${conUnDecimal(aus(copia, suBanco))} en ${suBanco})`
      );
      vuelven(copia, (quedo / copia.tc) * 1.5 + 10);
      internas.ausentes(copia);
      informe.ve(
        resto(copia) < 1e-9 && cierraPlata(copia),
        `${titulo}: y con el banco cerrado, cuando vuelven los dólares, sale igual (queda ${resto(copia).toFixed(3)})`
      );
    }
    // el resto repartido entre los dos bancos: 30% en uno y 70% en el otro
    {
      const parte = () => {
          const copia = structuredClone(W),
            movido = quedo * 0.7;
          copia.aus[suBanco] -= movido;
          copia.a[suBanco].deps -= movido;
          copia.a[suBanco].res -= movido;
          copia.aus[otroBanco] = aus(copia, otroBanco) + movido;
          copia.a[otroBanco].deps += movido;
          copia.a[otroBanco].res += movido;
          return copia;
        },
        paraVolver = parte(),
        paraCerrar = parte(),
        ok0 = cierraPlata(paraVolver);
      vuelven(paraVolver, (quedo * 0.4) / paraVolver.tc);
      const disponible = paraVolver.a.bc.usd * paraVolver.tc,
        salioAntes = paraVolver.ausS || 0;
      internas.ausentes(paraVolver);
      const quedaEnSuBanco = aus(paraVolver, suBanco) / (quedo * 0.3),
        quedaEnOtro = aus(paraVolver, otroBanco) / (quedo * 0.7);
      informe.ve(
        ok0 &&
          cierraPlata(paraVolver) &&
          paraVolver.a.bc.usd > -1e-9 &&
          Math.abs(quedo - resto(paraVolver) - disponible) < 1e-6 &&
          Math.abs(quedaEnSuBanco - quedaEnOtro) < 1e-9 &&
          Math.abs((paraVolver.ausS || 0) - salioAntes - disponible) < 1e-6,
        `${titulo}: con el resto en los dos bancos y dólares para una parte, sale esa parte repartida entre los bancos (salieron ${conUnDecimal(quedo - resto(paraVolver))} de ${conUnDecimal(quedo)}; a cada banco le queda el ${comoPorciento(quedaEnSuBanco)}% y el ${comoPorciento(quedaEnOtro)}% de lo suyo)`
      );
      const cerrado = internas.closeBank(paraCerrar, otroBanco);
      informe.ve(
        cerrado && Math.abs(aus(paraCerrar, suBanco) - quedo) < 1e-9 && aus(paraCerrar, otroBanco) === 0 && cierraPlata(paraCerrar),
        `${titulo}: con el resto en los dos bancos, si uno cierra, el otro queda con los dos restos sumados (${conUnDecimal(aus(paraCerrar, suBanco))})`
      );
    }
    for (const [nombre, cambiaAlgo] of [
      ['todo pasa al Estado', copia => Motor.cambiaElRegimen(copia, 'estado', 0)],
      ['sin propiedad', copia => Motor.cambiaElRegimen(copia, 'nada', 0)],
      ['todo pasa a quienes trabajan', copia => Motor.cambiaElRegimen(copia, 'trab', 0)],
      ['todos arrancan igual', copia => Motor.reparteTodoIgual(copia, true)],
      [
        'corralito',
        copia => {
          Motor.ponRegla(copia, 'cor', 70);
          Motor.pasaUnDia(copia);
        }
      ],
      [
        'una ley que perdona deudas y cobra 50% del ahorro',
        copia => {
          const leyes = [{ v: 'pago', de: ['hogares'], a: ['gob'], u: '%', x: 50, m: 'ahorro', s: 'paga', n: 'mes' }].map(r =>
            Motor.revisa(copia, r)
          );
          Motor.sanciona(copia, { tit: 'x', txt: 'x', reg: leyes });
          return seco(copia, 35, libro());
        }
      ]
    ]) {
      const copia = structuredClone(W),
        cuaderno = cambiaAlgo(copia),
        rindio = cuaderno && cuaderno.rindio ? cuaderno.rindio : 0;
      seca(copia);
      const detalle = rindio ? `, que son los ${conUnDecimal(quedo)} más ${rindio.toFixed(2)} de intereses de 35 días` : '';
      informe.ve(
        Math.abs(resto(copia) - quedo - rindio) < 1e-6 && cierraPlata(copia) && !(cuaderno && cuaderno.v && fallas(cuaderno).length),
        `${titulo}: ${nombre}: el resto de esa casa sigue igual (${conUnDecimal(resto(copia))}${detalle})${cuaderno && cuaderno.v ? dice(cuaderno) : ''}`
      );
    }
    // una familia nueva ocupa esa casa
    internas.arrive(W, casaIda, Object.assign([], { force: 1 }));
    const traia = cuenta.dep,
      llegados = cuenta.np;
    seca(W);
    informe.ve(
      llegados > 0 && igual() && traia > 0 && !cuenta.aus,
      `${titulo}: llega una familia nueva a esa casa con ${conUnDecimal(traia)}: el resto de quien se fue sigue aparte (${conUnDecimal(resto(W))})`
    );
    {
      const sinAjeno = sinResto(structuredClone(W)),
        ids = Object.keys(W.a).filter(id => ['hogar', 'empresa', 'iglesia'].includes(W.a[id].k)),
        sinElResto = Motor.patrimonioTotal(sinAjeno, casaIda),
        conElResto = Motor.patrimonioTotal(W, casaIda),
        peor = Math.max(...ids.map(id => Math.abs(Motor.patrimonioTotal(W, id) - Motor.patrimonioTotal(sinAjeno, id)))),
        todas = Motor.sumaDe(Motor.hogares(W).map(k => Motor.patrimonioTotal(W, k)));
      informe.ve(
        cierraPlata(sinAjeno) && Math.abs(conElResto - sinElResto) < 0.01 && peor < 0.01,
        `${titulo}: el resto no figura en el patrimonio de nadie del pueblo, tampoco en el de la familia nueva (figura con ${conUnDecimal(conElResto)}; sin el resto ajeno serían ${conUnDecimal(sinElResto)}; entre ${ids.length} casas y lugares, la mayor diferencia es ${peor.toFixed(3)}; todas las casas juntas tienen ${conUnDecimal(todas)})`
      );
    }
    {
      const copia = structuredClone(W),
        ley = [Motor.revisa(copia, { v: 'pago', de: [casaIda], a: ['gob'], u: '%', x: 10, m: 'patrimonio', s: 'paga', n: 'mes' })],
        copiaSin = sinResto(structuredClone(W)),
        cuanto = copia =>
          typeof ley[0] === 'string' ? NaN : Motor.leLlega(copia, { reg: ley, cum: {}, ctl: 100, mul: 0 }, casaIda).paga.mes,
        cobroCon = cuanto(copia),
        cobroSin = cuanto(copiaSin);
      if (typeof ley[0] === 'string' || !Number.isFinite(+cobroCon))
        console.log(
          `      ${titulo}: no se probó cuánto le cobra una ley sobre el patrimonio (${typeof ley[0] === 'string' ? ley[0] : JSON.stringify(cobroCon)})`
        );
      else
        informe.ve(
          cobroSin > 0 && Math.abs(cobroCon - cobroSin) < 0.01,
          `${titulo}: una ley que cobra 10% del patrimonio no le cobra a la familia nueva por el resto ajeno (le cobraría ${conUnDecimal(cobroCon)} por mes; sin el resto serían ${conUnDecimal(cobroSin)})`
        );
    }
    // para el banco el resto es un depósito más. Se compara con el mismo pueblo sin el resto (`sinResto`) y con el mismo pueblo donde esa plata es el depósito de una casa cliente del mismo banco
    const vecino = copia => {
      const banco = Object.keys(restos(copia))[0],
        x = aus(copia, banco),
        vecino =
          Motor.hogaresHabitados(copia).find(q => copia.a[q].bank === banco && q !== casaIda) ||
          Motor.hogaresHabitados(copia).find(q => copia.a[q].bank === banco);
      if (!vecino) return null;
      copia.aus[banco] = 0;
      copia.a[vecino].dep += x;
      copia.a[vecino].cum += x;
      copia.a.ext.cum -= x;
      return copia;
    };
    {
      const copia = structuredClone(W),
        banco = Object.keys(restos(copia))[0],
        cupoCon = Motor.cupoDeCredito(copia, banco),
        conVecino = vecino(structuredClone(W)),
        cupoConVecino = conVecino ? Motor.cupoDeCredito(conVecino, banco) : NaN;
      sinResto(copia);
      const cupoSin = Motor.cupoDeCredito(copia, banco);
      informe.ve(
        conVecino && cierraPlata(conVecino) && Math.abs(cupoCon - cupoConVecino) < 0.01 && cupoCon > cupoSin + 0.01,
        `${titulo}: para prestar, el banco cuenta el resto como cualquier depósito (puede prestar ${conUnDecimal(cupoCon)}; si esa plata fuera el depósito de un vecino, ${conUnDecimal(cupoConVecino)}; si no estuviera, ${conUnDecimal(cupoSin)})`
      );
      const encajeTotal = structuredClone(W);
      Motor.ponRegla(encajeTotal, 'enc', 100);
      const totalCon = Motor.cupoDeCredito(encajeTotal, banco);
      sinResto(encajeTotal);
      const totalSin = Motor.cupoDeCredito(encajeTotal, banco);
      informe.ve(
        Math.abs(totalCon - totalSin) < 0.01,
        `${titulo}: con un encaje del 100% el resto se guarda entero, como todo depósito: no deja prestar más (puede prestar ${conUnDecimal(totalCon)}; sin el resto, ${conUnDecimal(totalSin)})`
      );
    }
    // dos pueblos iguales, uno con el resto en el banco y otro sin él, los dos sin dólares: si el banco lo usa como un depósito más, con el encaje de siempre le sobran más reservas (el Central se las paga, «Intereses de pases») y no compra menos bonos, y con un encaje muy alto presta más o le pide menos al Central (cuánto puede prestar se mira aparte, con `room`)
    const usaResto = (conResto, sinEl) => {
      const diferencias = {},
        cuantosDias = Math.min(35, DIAS),
        cuaderno = libro();
      let dia = 0,
        minimo = Infinity;
      for (let i = 0; i < cuantosDias; i++) {
        const delDia = {};
        for (const [signo, copia] of [
          [1, conResto],
          [-1, sinEl]
        ]) {
          seca(copia);
          const antes = signo === 1 ? foto(copia) : null;
          Motor.pasaUnDia(copia);
          if (antes) mira(copia, cuaderno, antes, copia.ev);
          for (const pago of copia.ev)
            if (pago.f === 'bc' || pago.t === 'bc' || /bonos|Préstamo nuevo/.test(pago.k)) {
              if (B.includes(pago.f) || B.includes(pago.t))
                delDia[pago.k] = (delDia[pago.k] || 0) + signo * pago.x * (pago.f === suBanco || pago.t === suBanco ? 1 : 0);
            }
          copia.ev = [];
        }
        for (const clave in delDia)
          if (Math.abs(delDia[clave]) > 1e-6) {
            diferencias[clave] = (diferencias[clave] || 0) + delDia[clave];
            if (!dia) dia = conResto.day;
          }
        minimo = Math.min(minimo, ...B.flatMap(b => [conResto.a[b].res, sinEl.a[b].res]));
      }
      const diferencia = campo => conResto.a[suBanco][campo] - sinEl.a[suBanco][campo];
      return {
        DT: cuantosDias,
        dia,
        rmin: minimo,
        entero: Math.abs(resto(conResto) - quedo - cuaderno.rindio) < 1e-6 && !fallas(cuaderno).length,
        rin: cuaderno.rindio,
        bonos: diferencia('bonos'),
        presto: diferencia('loans'),
        red: diferencia('red'),
        pases: diferencias['Intereses de pases'] || 0,
        cierra: cierraPlata(conResto) && cierraPlata(sinEl),
        txt: `tiene ${diferencia('bonos').toFixed(2)} más en bonos del Estado, prestó ${diferencia('loans').toFixed(2)} más y le debe ${diferencia('red').toFixed(2)} más al Central${
          Object.keys(diferencias).length
            ? '; ' +
              Object.entries(diferencias)
                .map(([k, x]) => `«${k}» ${x >= 0 ? '+' : ''}${x.toFixed(2)}`)
                .join(', ')
            : ''
        }`
      };
    };
    for (const [nombre, enc] of [
      ['con el encaje de siempre', 0],
      ['con un encaje del 97%', 97]
    ]) {
      const conEncaje = structuredClone(W);
      if (enc) Motor.ponRegla(conEncaje, 'enc', enc);
      const uso = usaResto(conEncaje, sinResto(structuredClone(conEncaje)));
      const loUsa = enc ? uso.presto + uso.bonos - uso.red > 0.5 * (1 - enc / 100) * quedo : uso.pases > 0.01 && uso.bonos > -0.01;
      /* con ese encaje le queda libre el 3% del resto: se mira que lo use, prestando, comprando bonos o pidiéndole menos al Central */ if (
        uso.DT < 35
      ) {
        console.log(`      ${titulo}: no se probó si el banco usa el resto, ${nombre}: hacen falta 35 días`);
        continue;
      }
      informe.ve(
        uso.entero && uso.cierra && loUsa && uso.rmin > -0.01,
        `${titulo}: el banco usa el resto como un depósito más, ${nombre}: en ${uso.DT} días sin dólares el resto sigue entero (${conUnDecimal(quedo)}, más ${uso.rin.toFixed(2)} de intereses), y con él el banco ${suBanco} ${enc ? 'usa la parte que el encaje le deja libre: presta más, compra más bonos o le debe menos al Central que si no lo tuviera' : 'cobra más por las reservas que le sobran y no compra menos bonos'} (desde el día ${uso.dia}: ${uso.txt}); ningún banco quedó sin reservas (mínimo ${conUnDecimal(uso.rmin)})`
      );
    }
    {
      const gemelo = sinResto(structuredClone(W)),
        uso = usaResto(gemelo, structuredClone(gemelo));
      informe.ve(
        !(uso.pases > 0.01) && !(uso.presto + uso.bonos - uso.red > 0.015 * quedo),
        `(control) si el banco hiciera lo mismo con el resto que sin él, la prueba lo vería (diferencias ${uso.pases.toFixed(2)} y ${uso.presto.toFixed(2)})`
      );
    }
    {
      const copia = structuredClone(W),
        cuaderno = libro();
      vive(copia, 28, cuaderno, V => seca(V));
      informe.ve(
        Math.abs(resto(copia) - quedo - cuaderno.rindio) < 1e-6 && !fallas(cuaderno).length,
        `${titulo}: la familia nueva vive un mes sin dólares en el pueblo: el resto no se toca (${conUnDecimal(resto(copia))}${cuaderno.rindio ? `, que son los ${conUnDecimal(quedo)} más ${cuaderno.rindio.toFixed(2)} de intereses` : ''})${dice(cuaderno)}`
      );
    }
    {
      const copia = structuredClone(W),
        teniaAntes = copia.a[casaIda].dep,
        restoAntes = resto(copia),
        depositos = Motor.sumaDe(B.map(b => copia.a[b].deps));
      vuelven(copia, (restoAntes / copia.tc) * 1.5 + 10);
      const reservas = copia.a.bc.usd,
        flujos = JSON.stringify(copia.flu),
        cuantosPagos = copia.ev.length,
        cuentasAntes = JSON.stringify(Object.keys(copia.a).map(id => copia.a[id].dep));
      internas.ausentes(copia);
      informe.ve(
        resto(copia) < 1e-9 &&
          Math.abs(copia.a[casaIda].dep - teniaAntes) < 1e-9 &&
          Math.abs((reservas - copia.a.bc.usd) * copia.tc - restoAntes) < 1e-6 &&
          Math.abs(depositos - Motor.sumaDe(B.map(b => copia.a[b].deps)) - restoAntes) < 1e-6 &&
          Math.abs((copia.ausS || 0) - (W.ausS || 0) - restoAntes) < 1e-6 &&
          cierraPlata(copia),
        `${titulo}: vuelven los dólares: sale justo el resto (${conUnDecimal(restoAntes)}), de las reservas y de los bancos, y la familia nueva queda con lo suyo (${conUnDecimal(copia.a[casaIda].dep)})`
      );
      informe.ve(
        JSON.stringify(copia.flu) === flujos &&
          copia.ev.length === cuantosPagos &&
          JSON.stringify(Object.keys(copia.a).map(id => copia.a[id].dep)) === cuentasAntes,
        `${titulo}: esa salida no queda anotada como gasto ni ingreso de ninguna casa ni lugar, y no le mueve la cuenta a nadie`
      );
    }
    {
      const copia = structuredClone(W),
        restoAntes = resto(copia);
      vuelven(copia, (restoAntes / copia.tc) * 0.4);
      const reservas = copia.a.bc.usd;
      internas.ausentes(copia);
      informe.ve(
        copia.a.bc.usd > -1e-9 && Math.abs(resto(copia) - (restoAntes - reservas * copia.tc)) < 1e-6 && cierraPlata(copia),
        `${titulo}: si vuelven menos dólares que el resto, sale solo esa parte y el Central no queda bajo cero (salieron ${conUnDecimal(restoAntes - resto(copia))} de ${conUnDecimal(restoAntes)}; reservas ${copia.a.bc.usd.toFixed(4)})`
      );
    }
    {
      const copia = structuredClone(W),
        adultos = internas
          .deCasa(copia, casaIda)
          .filter(q => q.age >= 18)
          .slice();
      for (const persona of adultos) internas.die(copia, persona, '');
      seca(copia);
      informe.ve(
        Math.abs(resto(copia) - quedo) < 1e-9 && cierraPlata(copia),
        `${titulo}: mueren los adultos de la familia nueva: ni los herederos ni el Estado reciben el resto (${conUnDecimal(resto(copia))}; la herencia fue de ${conUnDecimal(Motor.sumaDe(copia.ev.filter(e => e.k === 'Herencia').map(e => e.x)))})`
      );
    }
    {
      const copia = structuredClone(W);
      for (const persona of internas
        .deCasa(copia, casaIda)
        .filter(q => q.age >= 18)
        .slice())
        if (copia.p.includes(persona)) internas.leave(copia, persona);
      informe.ve(
        copia.a[casaIda].np > 0 || (resto(copia) >= quedo - 1e-9 && copia.a[casaIda].dep === 0 && cierraPlata(copia)),
        `${titulo}: la familia nueva también se va sin dólares: lo suyo se suma al resto (${conUnDecimal(resto(copia))}) y no se pierde nada`
      );
    }
    // el resto rinde como un depósito más
    const DIAS_DE_RINDE = Math.min(95, DIAS);
    if (DIAS_DE_RINDE < 95) console.log(`      ${titulo}: no se probó si el resto rinde: hacen falta 95 días`);
    else {
      const copia = structuredClone(W),
        cuaderno = libro();
      let diaDeInteres = null,
        tasa = 0;
      seco(copia, DIAS_DE_RINDE, cuaderno, (antes, pagos, copia) => {
        if (!diaDeInteres && copia.gone === antes.g && pagos.some(e => e.k === INTERESES) && resto(copia) > antes.t + 1e-6) {
          diaDeInteres = { a0: antes, ev: pagos, V: structuredClone(copia), cerro: copia.flu !== antes.F };
          tasa = tasas(copia, pagos)[suBanco];
        }
      });
      const conIntereses = resto(copia);
      const primera = tasa
        ? ` (la primera, ${(tasa.r * 100).toFixed(4)}% en el mes, la misma que cobraron ${tasa.ig} de ${tasa.n} clientes)`
        : '';
      informe.ve(
        cuaderno.dias >= 3 &&
          Math.abs(conIntereses - quedo - cuaderno.rindio) < 1e-6 &&
          conIntereses > quedo &&
          !fallas(cuaderno).length &&
          !cuaderno.floja &&
          cierraPlata(copia),
        `${titulo}: lo que dejó quien se fue rinde como cualquier depósito: en ${DIAS_DE_RINDE} días sin dólares cobró intereses ${cuaderno.dias} veces, cada vez con la misma tasa que los clientes de su banco${primera}, y pasó de ${conUnDecimal(quedo)} a ${conIntereses.toFixed(2)}; el interés se sumó al resto, lo pagó el banco y la plata cierra${dice(cuaderno)}`
      );
      {
        const sinAjeno = sinResto(structuredClone(copia)),
          ids = Object.keys(copia.a).filter(id => ['hogar', 'empresa', 'iglesia'].includes(copia.a[id].k)),
          peor = Math.max(...ids.map(id => Math.abs(Motor.patrimonioTotal(copia, id) - Motor.patrimonioTotal(sinAjeno, id))));
        informe.ve(
          cierraPlata(sinAjeno) && peor < 0.01 && !ids.some(id => copia.a[id].aus),
          `${titulo}: lo que rindió tampoco es de nadie del pueblo: sacando el resto con sus intereses, el patrimonio de ${ids.length} casas y lugares no cambia (mayor diferencia ${peor.toFixed(3)})`
        );
      }
      {
        const cobrada = structuredClone(copia),
          salioAntes = cobrada.ausS || 0;
        vuelven(cobrada, (conIntereses / cobrada.tc) * 1.5 + 10);
        const reservas = cobrada.a.bc.usd;
        internas.ausentes(cobrada);
        const salieron = (reservas - cobrada.a.bc.usd) * cobrada.tc;
        informe.ve(
          resto(cobrada) < 1e-9 &&
            Math.abs((reservas - cobrada.a.bc.usd) * cobrada.tc - conIntereses) < 1e-6 &&
            Math.abs((cobrada.ausS || 0) - salioAntes - conIntereses) < 1e-6 &&
            cierraPlata(cobrada),
          `${titulo}: cuando vuelven los dólares sale también lo que rindió: salen ${salieron.toFixed(2)}, que son los ${conUnDecimal(quedo)} que quedaron más ${(conIntereses - quedo).toFixed(2)} de intereses (queda ${resto(cobrada).toFixed(3)})`
        );
      }
      {
        const encajeTotal = structuredClone(W),
          cuadernoTotal = libro();
        let cobros = 0;
        Motor.ponRegla(encajeTotal, 'enc', 100);
        seco(encajeTotal, 65, cuadernoTotal, (antes, pagos) => {
          cobros += pagos.filter(e => e.k === INTERESES).length;
        });
        informe.ve(
          Math.abs(resto(encajeTotal) - quedo) < 1e-9 && cuadernoTotal.rindio === 0 && cobros === 0 && !fallas(cuadernoTotal).length,
          `${titulo}: con un encaje del 100% el resto no rinde, como ningún depósito: en 65 días sigue en ${resto(encajeTotal).toFixed(4)} y ningún cliente cobró intereses (${cobros})${dice(cuadernoTotal)}`
        );
      }
      if (!diaDeInteres) {
        console.log(`      ${titulo}: no se probaron los controles del interés: no hubo un día limpio de intereses`);
        process.exitCode = 3;
      } else {
        const otra = rompe => {
            const copia = structuredClone(diaDeInteres.V),
              cuaderno = libro(),
              interes = aus(copia, suBanco) - diaDeInteres.a0.b[suBanco];
            rompe(copia, interes);
            mira(copia, cuaderno, { ...diaDeInteres.a0, F: diaDeInteres.cerro ? null : copia.flu }, diaDeInteres.ev);
            return [
              fallas(cuaderno)
                .map(z => z.t)
                .join(' · '),
              cierraPlata(copia)
            ];
          },
          limpio = otra(() => 0)[0];
        const [sinRendir, cierraSinRendir] = otra((copia, interes) => {
            copia.aus[suBanco] -= interes;
            copia.a[suBanco].deps -= interes;
            copia.a[suBanco].cum += interes;
            copia.a.ext.cum -= interes;
          }),
          [doble, cierraDoble] = otra((copia, interes) => {
            copia.aus[suBanco] += interes;
            copia.a[suBanco].deps += interes;
            copia.a[suBanco].cum -= interes;
            copia.a.ext.cum += interes;
          }),
          vecina = Motor.hogaresHabitados(diaDeInteres.V).find(q => diaDeInteres.V.a[q].bank === suBanco),
          [aUnaCasa, cierraAUnaCasa] = vecina
            ? otra((copia, interes) => {
                copia.aus[suBanco] -= interes;
                copia.a[vecina].dep += interes;
                copia.a[vecina].cum += interes;
                copia.a.ext.cum -= interes;
              })
            : ['', false],
          [sinAnotar] = otra((copia, interes) => {
            const flujos = diaDeInteres.cerro ? copia.prev : copia.flu;
            flujos[suBanco].out[INTERESES] -= interes;
          });
        informe.ve(
          !limpio &&
            cierraSinRendir &&
            /le tocaban/.test(sinRendir) &&
            cierraDoble &&
            /le tocaban/.test(doble) &&
            cierraAUnaCasa &&
            /le tocaban/.test(aUnaCasa) &&
            /le figuran/.test(sinAnotar),
          `(control) con la plata cerrando igual, la prueba vería que el resto no rindiera, que rindiera el doble, que el interés fuera a parar a una casa (${vecina}) o que el banco no lo anotara entre sus intereses pagados (día ${diaDeInteres.V.day})${limpio ? ' · sin tocar nada ya falla: ' + limpio : ''}`
        );
      }
    }
    {
      const borrado = structuredClone(W);
      borrado.aus[suBanco] = 0;
      informe.ve(
        Math.abs(Motor.revisaLasCuentas(borrado)) > 1,
        `(control) si el resto desapareciera, la prueba lo vería: la plata dejaría de cerrar por ${conUnDecimal(Math.abs(Motor.revisaLasCuentas(borrado)))}`
      );
      const cuaderno = libro(),
        robado = structuredClone(W),
        antes = foto(robado);
      robado.aus[suBanco] -= 10;
      robado.a[casaIda].dep += 10;
      mira(robado, cuaderno, antes, []);
      informe.ve(fallas(cuaderno).length > 0, `(control) si la familia nueva se quedara con 10 del resto, la prueba lo vería`);
      const devuelto = structuredClone(W),
        teniaAntes = Motor.patrimonioTotal(devuelto, casaIda);
      devuelto.a[casaIda].dep += quedo;
      devuelto.aus[suBanco] = 0;
      informe.ve(
        Motor.patrimonioTotal(devuelto, casaIda) - teniaAntes > quedo - 0.01,
        `(control) si el resto volviera a la cuenta de la casa, figuraría en el patrimonio de la familia nueva`
      );
    }
  }
}
{
  const sinProbar = process.exitCode === 3;
  informe.fin();
  if (sinProbar && !process.exitCode) process.exitCode = 3;
}
