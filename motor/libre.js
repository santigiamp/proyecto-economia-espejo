/* Economía Espejo · Leyes escritas con palabras propias y lo que decide cada uno.
   Una ley libre es una lista de reglas (W.nor[].reg) que el motor sabe hacer cumplir. Una decisión cambia solo lo que ese agente maneja. Toda la plata pasa por pay. */
'use strict';

const JUNTO = {
  hogares: ['los hogares', W => hogaresHabitados(W)],
  empresas: ['las empresas', W => firmas(W).filter(f => !W.a[f].shut)],
  comercios: ['los comercios', W => COMERCIOS.flatMap(f => delRubro(W, f)).filter(f => W.a[f] && !W.a[f].shut)],
  bancos: ['los bancos', W => BANKS.filter(b => !W.a[b].shut)],
  patrones: ['quienes dan trabajo', W => [...firmas(W), ...BANKS, 'bc', 'gob'].filter(f => !W.a[f].shut)]
};
const saldo = (W, id) => {
  const cuenta = W.a[id];
  return (cuenta.dep || 0) + (cuenta.cash || 0) + (cuenta.usd && cuenta.k === 'hogar' ? cuenta.usd * W.tc : 0);
};
const pasado = (W, id, lado, concepto) => {
    const flujo = W.prev[id],
      buscado = enMinusculas(concepto);
    return flujo
      ? sumaDe(
          Object.entries(flujo[lado])
            .filter(([k]) => enMinusculas(k).includes(buscado))
            .map(x => x[1])
        )
      : 0;
  },
  enMinusculas = texto => String(texto).toLowerCase();
// Lo que se puede medir de cada uno: [nombre, cuenta, 1 si es plata]
const MIDE = {
  ingreso: ['lo que ingresó en el mes', (W, id) => (W.a[id].k === 'hogar' ? W.a[id].y : W.a[id].rev || 0), 1],
  ahorro: ['la plata que tiene guardada', saldo, 1],
  patrimonio: ['todo lo que tiene', (W, id) => (W.a[id].k === 'hogar' ? patrimonioTotal(W, id) : saldo(W, id)), 1],
  ventas: ['lo que vendió en el mes', (W, id) => W.a[id].rev || 0, 1],
  ganancia: ['lo que ganó en el mes', (W, id) => Math.max(0, W.a[id].k === 'hogar' ? 0 : W.a[id].prof || 0), 1],
  deuda: ['lo que debe', (W, id) => (W.a[id].loan || 0) + (W.a[id].hipo || 0) + (W.a[id].card || 0), 1],
  empleados: ['quienes trabajan ahí', (W, id) => empleadosDe(W, id).length],
  personas: ['quienes viven ahí', (W, id) => W.a[id].np || 0],
  hijos: ['menores de 18', (W, id) => deCasa(W, id).filter(p => p.age < 18).length],
  mayores: ['jubilados', (W, id) => deCasa(W, id).filter(p => p.t === 'jubilado').length],
  desocupados: ['quienes buscan trabajo', (W, id) => deCasa(W, id).filter(p => p.t === 'activo' && !p.job).length],
  tierras: ['lotes de campo', (W, id) => W.land.o.filter(o => o === id).length],
  casas: ['casas que alquila a otros', (W, id) => hogares(W).filter(h => h !== id && W.a[h].prop === id).length],
  auto: ['autos', (W, id) => (W.a[id].dur && W.a[id].dur.auto ? 1 : 0)]
};
const mide = (W, id, dato) => {
  if (MIDE[dato]) return MIDE[dato][1](W, id);
  const z = /^(paga|cobra):(.+)$/.exec(dato || '');
  return z ? pasado(W, id, z[1] === 'paga' ? 'out' : 'in', z[2]) : 0;
};
const valeM = dato => !!MIDE[dato] || /^(paga|cobra):.{3,}$/.test(dato || ''),
  plataM = dato => !MIDE[dato] || !!MIDE[dato][2];
const valeQ = (W, aQuien) => typeof aQuien === 'string' && !!(JUNTO[aQuien] || GRUPOS[aQuien] || W.a[aQuien]);
function quien(W, aQuienes, condiciones) {
  // a quiénes les toca hoy
  const todos = [
    ...new Set(
      []
        .concat(aQuienes || [])
        .flatMap(x =>
          JUNTO[x]
            ? JUNTO[x][1](W)
            : GRUPOS[x]
              ? hogaresHabitados(W).filter(h => GRUPOS[x][1](W, h))
              : W.a[x] && !W.a[x].shut && (W.a[x].k !== 'hogar' || W.a[x].np)
                ? [x]
                : []
        )
    )
  ];
  return (condiciones || []).length
    ? todos.filter(id =>
        condiciones.every(condicion => {
          const medido = mide(W, id, condicion.m);
          return condicion.o === '<'
            ? medido < condicion.x
            : condicion.o === '='
              ? Math.abs(medido - condicion.x) < 0.5
              : medido > condicion.x;
        })
      )
    : todos;
}
// ───────── las reglas que se pueden combinar ─────────
const tocaRegla = (W, regla, id) => {
    const propia = suPieza(regla).toca;
    return propia ? propia(W, regla, id) : quien(W, regla.a, regla.si).includes(id);
  },
  alcanza = (W, ley, id) => !!W.a[id] && ley.reg.some(r => tocaRegla(W, r, id)); // si una regla le llega a ese agente
const cumplimiento = (ley, id) => (ley.cum && ley.cum[id] !== undefined ? ley.cum[id] / 100 : 1); // cuánto cumple cada uno
function cerrado(W, firma, dia) {
  if (
    dia === undefined &&
    !ABRE.has(rubro(firma)) &&
    (firma === 'gob' || firma === 'bc' || firmas(W).includes(firma) || BANKS.includes(firma)) &&
    calW(W, W.day).fer
  )
    return true;
  return !!(W.nor || []).length && alguna(W, 'cierra', firma, dia === undefined ? fechaDelDia(W.day).wd : dia);
}
const diasCierra = (W, firma) => ((W.nor || []).length ? [0, 1, 2, 3, 4, 5, 6].filter(d => cerrado(W, firma, d)).length : 0);
function jornada(W, firma) {
  const porMes = PORMES.has(firma);
  let parte = porMes ? 1 - paro(W, firma) : 1;
  if (!(W.nor || []).length) return parte;
  parte = junta(W, 'rinde', parte, firma);
  const dias = diasCierra(W, firma);
  return (porMes || REDES[firma] ? parte : junta(W, 'anda', parte, firma)) * (dias >= 7 && porMes ? 1 : 1 - dias / 7);
}
function vende(W, firma, concepto) {
  // qué parte de lo que iba a vender vende. La mayoría compra otro día; supuesto: tres de cada diez ventas de los días cerrados se pierden
  if (REDES[firma]) return 1;
  const dias = diasCierra(W, firma),
    parte = dias && dias < 7 ? 1 - (0.3 * dias) / 6 : 1;
  if (ABONO.has(concepto)) return parte * (1 - paro(W, firma));
  return dias >= 7 || (dias && rubro(firma) === PAPEL.bar && cerrado(W, firma))
    ? 0
    : (W.nor || []).length
      ? junta(W, 'anda', parte, firma)
      : parte;
}
const marca = (W, firma) => W.a[firma].mk || 1; // cuánto decidió cobrar de más o de menos
function gondola(W, casa) {
  // qué cambia en la góndola para ese hogar, por las leyes y por las ofertas del súper: null si nada
  if (!(W.nor || []).length) return null;
  const topes = enchufes(W, 'gondola'),
    rebajas = enchufes(W, 'rebaja');
  if (!topes.length && !rebajas.length) return null;
  const vista = {
    p: W.ps.slice(),
    t: Array(CANTIDAD_DE_PRODUCTOS).fill(0),
    s: Array(CANTIDAD_DE_PRODUCTOS).fill(0),
    mx: Array(CANTIDAD_DE_PRODUCTOS).fill(1e9)
  };
  for (const [hace, regla, ley] of topes) hace(W, regla, ley, vista, casa);
  if (topes.length) {
    vista.p = W.ps.map((p, i) => p * Math.max(0.02, 1 + vista.t[i] - vista.s[i]));
    vista.s = vista.s.map(x => Math.min(0.98, x));
  }
  if (rebajas.length) {
    vista.d = Array(CANTIDAD_DE_PRODUCTOS).fill(0);
    for (const [hace, regla, ley] of rebajas)
      for (let i = 0; i < CANTIDAD_DE_PRODUCTOS; i++) {
        const x = hace(W, regla, ley, i);
        if (!x) continue;
        const junta = 1 - (1 - vista.d[i]) * (1 - x);
        vista.p[i] *= (1 - junta) / (1 - vista.d[i]);
        vista.d[i] = junta;
      }
  }
  return vista;
}
function leLlega(W, ley, id) {
  // qué le cobra y qué le da una ley a ese agente, si todos cumplen: es lo que se le cuenta antes de que decida
  const z = { paga: { mes: 0, vez: 0 }, cobra: { mes: 0, vez: 0 }, base: {}, otras: [] };
  for (const regla of ley.reg)
    if (suPieza(regla).llega) suPieza(regla).llega(W, regla, ley, id, z);
    else if (tocaRegla(W, regla, id)) z.otras.push(regla);
  return z;
}
const sinDespido = (W, empresa) => alguna(W, 'noDespide', empresa);
// ───────── revisar, sancionar y derogar ─────────
const enLista = x => [].concat(x === undefined || x === null ? [] : x),
  aNumero = x => (typeof x === 'number' ? x : parseFloat(x));
function noEsta(W, regla) {
  const lugar = []
    .concat(regla.a || [], regla.de || [])
    .find(lugar => typeof lugar === 'string' && ((Object.hasOwn(W.a, lugar) && W.a[lugar].nunca) || sinLugar(W, lugar)));
  return lugar
    ? `en este pueblo no hay ningún lugar que haga de «${Object.hasOwn(W.a, lugar) ? enMinusculas(W.a[lugar].n) : Object.keys(PAPEL).find(k => PAPEL[k] === lugar)}»`
    : '';
} // a quién le toca o quién paga: si ese lugar no existe acá, se dice
function revisa(W, regla) {
  // deja pasar solo lo que el motor entiende; devuelve la regla limpia o un motivo
  if (!regla || typeof regla !== 'object') return 'no se entiende';
  const sinLugarAca = noEsta(W, regla);
  if (sinLugarAca) return sinLugarAca;
  const aQuienes = enLista(regla.a).filter(s => valeQ(W, s)),
    condiciones = enLista(regla.si)
      .filter(c => c && valeM(c.m) && Number.isFinite(aNumero(c.x)))
      .slice(0, 3)
      .map(condicion => ({
        m: condicion.m,
        o: ['<', '=', '>'].includes(condicion.o) ? condicion.o : '>',
        x: aNumero(condicion.x) / (plataM(condicion.m) ? PESO : 1)
      })),
    x = aNumero(regla.x),
    limpia = { v: regla.v, a: aQuienes };
  if (condiciones.length) limpia.si = condiciones;
  const pieza = PIEZAS[regla.v];
  if (enLista(regla.a).length && !aQuienes.length && regla.v !== 'prod') return 'no se sabe a quién le toca';
  const raro = [regla.m, regla.por, ...condiciones.map(c => c.m)].find(m => !nombra(W, m));
  if (raro) return `nadie paga ni cobra algo que se llame «${raro.replace(/^\w+:/, '')}»`;
  if (!pieza) return aQuienes.length ? 'el motor no sabe hacerlo cumplir' : 'no se sabe a quién le toca';
  if (!aQuienes.length && !pieza.sinQuien) return 'no se sabe a quién le toca';
  if (pieza.lugares && !quien(W, aQuienes, condiciones).some(id => W.a[id].k !== 'hogar')) return 'eso vale para lugares que trabajan';
  const z = pieza.limpia(W, regla, limpia, x),
    faltaLugar = typeof z === 'object' && noEsta(W, z);
  if (faltaLugar) return faltaLugar;
  if (pieza.queda && aNumero(regla.queda) && typeof z === 'object') z.queda = 1;
  return z;
}
function sanciona(W, pedido) {
  // pedido: { tit, txt, reg, ctl, mul, meses }
  const reg = pedido.reg.filter(r => r && r.v);
  if (!reg.length) return false;
  W.nor = W.nor || [];
  const ley = {
    id: W.lid++,
    d: W.day,
    tit: String(pedido.tit || 'Ley sin título').slice(0, 70),
    txt: String(pedido.txt || '').slice(0, 1200),
    reg: JSON.parse(JSON.stringify(reg)),
    cum: {},
    ctl: acotaEntre(aNumero(pedido.ctl) || 0, 0, 100),
    mul: Math.max(0, aNumero(pedido.mul) || 0),
    mov: 0,
    modo: pedido.modo || ''
  };
  if (aNumero(pedido.meses) > 0) ley.fin = W.day + Math.round(aNumero(pedido.meses) * 30.4);
  if (pedido.he) {
    ley.he = 1;
    if (pedido.dias) ley.fin = W.day + pedido.dias;
  } // he: no es una ley, es algo que pasa (hecho.js)
  hacen(W, ley, 'empieza');
  if (ley.he) {
    const quedan = ley.reg.filter(r => r.queda);
    if (quedan.length) {
      (W.queda = W.queda || []).push({ id: W.lid++, d: ley.d, tit: ley.tit, reg: quedan, cum: {}, ...(pedido.fo ? { fo: 1 } : {}) });
      ley.reg = ley.reg.filter(r => !r.queda);
      if (!ley.reg.length) return ley;
    }
  } // una ley ya dura hasta que se deroga; un hecho termina, y esto queda
  W.nor.push(ley);
  if (ley.he) return ley;
  W.acts.unshift({ d: W.day, on: 1, x: ley.tit });
  W.acts.length = Math.min(W.acts.length, 60);
  anotaNovedad(W, 'gob', `El Congreso sancionó: ${ley.tit}.`, 'regla');
  return ley;
}
function unaVez(W, ley) {
  if (ley.hecho) return;
  ley.hecho = 1;
  hacen(W, ley, 'unaVez');
} // lo que la ley hace en el acto, cuando ya se sabe cuánto cumple cada uno
function deroga(W, id) {
  if ((W.queda || []).some(x => x.id === id)) {
    W.queda = W.queda.filter(x => x.id !== id);
    return true;
  }
  const ley = (W.nor || []).find(x => x.id === id);
  if (!ley) return false;
  W.nor = W.nor.filter(x => x !== ley);
  hacen(W, ley, 'termina');
  if (ley.he) return true;
  W.acts.unshift({ d: W.day, on: 0, x: ley.tit });
  W.acts.length = Math.min(W.acts.length, 60);
  anotaNovedad(W, 'gob', `El Congreso derogó: ${ley.tit}.`, 'regla');
  return true;
}
const nombra = (W, dato) => {
  const z = /^(paga|cobra):(.+)$/.exec(dato || ''),
    flujos = Object.values(W.prev || {});
  return (
    !z ||
    !flujos.length ||
    flujos.some(flujo => Object.keys(flujo[z[1] === 'paga' ? 'out' : 'in'] || {}).some(k => enMinusculas(k).includes(enMinusculas(z[2]))))
  );
}; // si alguien pagó o cobró el mes pasado algo que se llame así
const conceptos = (W, lado) => [...new Set(hogaresHabitados(W).flatMap(h => Object.keys((W.prev[h] || {})[lado] || {})))].sort(); // cómo se llaman las cosas que pagan ('out') o cobran ('in') las casas
function normasDia(W, due) {
  // cada día: lo que recién entra en vigencia, lo que vence, y el día 22 los pagos y los controles del mes
  if (!(W.nor || []).length) return;
  for (const ley of W.nor.slice()) {
    unaVez(W, ley);
    if (ley.fin && W.day >= ley.fin) {
      deroga(W, ley.id);
      continue;
    }
    if (!due(22)) continue;
    hacen(W, ley, 'cadaMes');
    if (ley.ctl && ley.mul)
      for (const id in ley.cum)
        if (
          ley.cum[id] < 100 &&
          W.a[id] &&
          tieneCuentaPropia(W.a[id]) &&
          alcanza(W, ley, id) &&
          tiraDado(W, 'ctl' + ley.id + id) < (ley.ctl / 100) * (1 - ley.cum[id] / 100)
        ) {
          const x = pagaA(W, id, 'gob', Math.min(ley.mul, W.a[id].dep * 0.5), 'Multa');
          ley.mu = (ley.mu || 0) + x;
          anotaNovedad(W, id, `${W.a[id].n} pagó una multa por no cumplir: ${ley.tit}.`, 'mal');
        }
  }
}
const topePx = (W, firma) => Math.min(1e12, ...enchufes(W, 'topePx').map(([t, r, l]) => t(W, r, l, firma)));
// ───────── lo que decide cada uno ─────────
const propias = (W, id) => {
  const clase = W.a[id] && W.a[id].k;
  return LISTA_DE_PALANCAS.filter(
    palanca =>
      palanca.id !== 'clu' &&
      palanca.id !== 'lle' &&
      palanca.id !== 'ida' &&
      palanca.id !== 'env' &&
      palanca.id !== 'par' &&
      palanca.id !== 'pla' &&
      !(id === FIJA && (palanca.id === 'vic' || palanca.id === 'sol')) &&
      (palanca.a === id ||
        (palanca.a === 'hh' && clase === 'hogar' && palanca.sc === 'hh') ||
        (palanca.a === 'bancos' && clase === 'banco') ||
        (palanca.a === 'emps' && palanca.sc && esDe(palanca.sc, id)))
  );
};
const ponePx = firma =>
  (AJUSTAN_PRECIO.includes(rubro(firma)) && !UTIL.includes(firma)) ||
  [PAPEL.super, PAPEL.mayorista, PAPEL.cooperativa, PAPEL.combustible].includes(firma);
const suyaDe = (palanca, id) => (palanca.sc && esDe(palanca.sc, id) ? id : null);
function decide(W, id, pedido, mudo) {
  // aplica una decisión y devuelve qué cambió: [qué, antes, después, palanca]
  const cuenta = W.a[id],
    cambios = [],
    fallos = enLista(pedido && pedido.f).slice(); // fallos: lo que quiso y no se pudo
  if (!cuenta || !pedido) return cambios;
  mueveSusPalancas(W, id, pedido, cambios, fallos);
  mueveSusPrecios(W, id, pedido, cambios, fallos);
  pasaElIvaASusPrecios(W, id, pedido, cambios);
  cambiaSusPuestos(W, id, pedido, cambios);
  decideElDolar(W, id, pedido, cambios, fallos);
  cambiaSuCriterioDeTomarGente(W, id, pedido, cambios);
  cambiaSuCriterioDeGasto(W, id, pedido, cambios);
  decideSobreSuGente(W, id, pedido, cambios, fallos);
  if (cuenta.k !== 'hogar') cita(W, cuenta, pedido.vuelve);
  decideSiCumpleLaLey(W, id, pedido, cambios);
  if (!mudo || cambios.length) deja(W, { d: W.day, id, x: String(pedido.dice || '').slice(0, 500), h: cambios, ...noSabe(pedido, fallos) });
  return cambios;
}
function mueveSusPalancas(W, id, pedido, cambios, fallos) {
  const palancas = propias(W, id);
  for (const pide of enLista(pedido.reg).slice(0, 6)) {
    const palanca = pide && palancas.find(l => l.id === pide.id),
      x = pide && aNumero(pide.x);
    if (!palanca || !Number.isFinite(x)) continue;
    const paraQuien = suyaDe(palanca, id),
      antes = reglaPara(W, palanca.id, paraQuien),
      nuevo = acotaEntre(palanca.u === '$' ? x / PESO : x, palanca.min, palanca.max);
    tope(fallos, palanca, x, nuevo);
    if (Math.abs(nuevo - antes) < 1e-6) continue;
    if (palanca.id === 'flo' && nuevo) {
      ponRegla(W, 'cra', 0);
      delete W.fl;
    }
    ponRegla(W, palanca.id, nuevo, paraQuien);
    const quedo = reglaPara(W, palanca.id, paraQuien);
    if (quedo !== antes) cambios.push([palanca.l, antes, quedo, palanca.id]);
  }
}
function mueveSusPrecios(W, id, pedido, cambios, fallos) {
  const cuenta = W.a[id];
  if (aNumero(pedido.precio) && !ponePx(id)) fallos.push('cambiar sus precios: no los fija este lugar');
  if (ponePx(id) && aNumero(pedido.precio)) {
    const marcaAntes = marca(W, id),
      marcaPedida = marcaAntes * (1 + aNumero(pedido.precio) / 100);
    cuenta.mk = acotaEntre(marcaPedida, 0.5, 2);
    if (Math.abs(cuenta.mk - marcaPedida) > 0.005)
      fallos.push(`mover sus precios ${Math.round(aNumero(pedido.precio))}%: se pudo ${Math.round((cuenta.mk / marcaAntes - 1) * 100)}%`);
    if (cuenta.mk !== marcaAntes) cambios.push(['Precios', marcaAntes * 100, cuenta.mk * 100, 'mk']);
  }
}
function pasaElIvaASusPrecios(W, id, pedido, cambios) {
  const cuenta = W.a[id];
  if (pedido.iva !== undefined && pedido.iva !== null && Number.isFinite(aNumero(pedido.iva)) && tocaIVA(W, id)) {
    const x = acotaEntre(aNumero(pedido.iva), 0, 100),
      z = pasoIVA(W, id),
      antes =
        cuenta.tx === undefined || Math.abs(marca(W, id) / cuenta.tm - 1) > 0.001
          ? acotaEntre((z.movio / z.todo) * 100, -100, 200)
          : cuenta.tx;
    cuenta.mk = cuenta.tm;
    /* la parte se cuenta desde antes del cambio, así que incluye lo que ya había movido */ cuenta.tx = x;
    cuenta.tk = cuenta.t0 + ((cuenta.tv - cuenta.t0) * x) / 100;
    if (Math.abs(x - antes) >= 1) cambios.push(['Cuánto del cambio del IVA pasa a sus precios', antes, x, 'tra']);
  }
}
function cambiaSusPuestos(W, id, pedido, cambios) {
  if (ALCANCES.emp.includes(id) && aNumero(pedido.empleo)) {
    const suma = acotaEntre(Math.round(aNumero(pedido.empleo)), -5, 5),
      antes = reglaPara(W, 'pla', id),
      despues = acotaEntre(antes + suma, -8, 8);
    if (despues !== antes) {
      ponRegla(W, 'pla', despues, id);
      cambios.push(['Puestos', empleadosDe(W, id).length, empleadosDe(W, id).length + despues - antes, 'pla']);
    }
  }
}
function decideElDolar(W, id, pedido, cambios, fallos) {
  if (id === 'bc' && aNumero(pedido.dolar) > 0) {
    const antes = (W.tc / TC0) * DOLAR;
    dolar(W, 'fijo', aNumero(pedido.dolar));
    const quedo = (W.tc / TC0) * DOLAR;
    if (Math.abs(quedo - aNumero(pedido.dolar)) > 1)
      fallos.push(`llevar el dólar a $ ${Math.round(aNumero(pedido.dolar))}: quedó en $ ${Math.round(quedo)}`);
    cambios.push(['Dólar', antes, quedo, 'tcb']);
  }
}
function cambiaSuCriterioDeTomarGente(W, id, pedido, cambios) {
  const cuenta = W.a[id];
  if (pedido.planta) {
    const criterio = limpiaPlanta(W, id, pedido.planta);
    if (criterio) {
      cuenta.cri = criterio;
      cambios.push(['Cuándo toma gente', 0, 0, 'cri']);
    }
  }
}
function cambiaSuCriterioDeGasto(W, id, pedido, cambios) {
  const cuenta = W.a[id];
  if (pedido.gasto && cuenta.k === 'hogar') {
    const gastoAntes = gastaTot(cuenta, gastoDe(W, cuenta));
    for (const persona of deLaCasa(W, id)) {
      const criterio = limpiaGasto(W, id, pedido.gasto);
      if (criterio) {
        persona.cri = criterio;
        W.cri = 1;
      }
    }
    const gastoAhora = gastaTot(cuenta, gastoDe(W, cuenta));
    if (Math.abs(gastoAhora - gastoAntes) >= 0.5) cambios.push(['Cuánto gasta', gastoAntes, gastoAhora, 'gto']);
  }
}
function decideSobreSuGente(W, id, pedido, cambios, fallos) {
  for (const pide of enLista(pedido.gente).slice(0, 4)) {
    const hecho = sobreGente(W, id, [pide]),
      persona = W.p.find(p => p.id === aNumero(pide && pide.id));
    cambios.push(...hecho);
    if (!hecho.length && persona)
      fallos.push(
        `${{ sueldo: 'cambiarle el sueldo', despide: 'despedir', encarga: 'dejar a cargo' }[pide.k] || 'decidir sobre'} a ${persona.n}: no se pudo`
      );
  }
}
function decideSiCumpleLaLey(W, id, pedido, cambios) {
  if (pedido.cumple !== undefined && Number.isFinite(aNumero(pedido.cumple))) {
    const ley = (W.nor || []).find(l => l.id === pedido.ley);
    if (ley && id !== 'gob') {
      const cumple = acotaEntre(aNumero(pedido.cumple), 0, 100);
      ley.cum[id] = cumple;
      if (cumple < 100) cambios.push(['Cumple la ley', 100, cumple, 'cum']);
    }
  }
}
const cita = (W, x, vuelve) => {
  delete x.vol;
  const dias = vuelve && aNumero(vuelve.dias);
  if (Number.isFinite(dias) && vuelve.x)
    x.vol = { d: W.day + Math.round(acotaEntre(dias, 7, 365)), x: String(vuelve.x).slice(0, 140), ...(vuelve.si ? { si: 1 } : {}) };
}; // dijo que lo decide más adelante: ese día se le vuelve a preguntar
const tope = (fallos, palanca, x, quedo) => {
  const y = palanca.u === '$' ? quedo * PESO : quedo;
  if (Math.abs(x - y) > Math.abs(y) * 0.01 + 0.01)
    fallos.push(`llevar «${palanca.l}» a ${Math.round(x * 10) / 10}: el límite es ${Math.round(y * 10) / 10}`);
};
const noSabe = (pedido, fallos) => {
  const acorta = lista =>
      enLista(lista)
        .map(x => String(x).slice(0, 140).replace(/\.$/, ''))
        .filter(Boolean)
        .slice(0, 3),
    dicho = {};
  for (const [clave, lista] of [
    ['n', pedido.no],
    ['f', fallos],
    ['s', pedido.si],
    ['sc', pedido.sc]
  ]) {
    const x = acorta(lista);
    if (x.length) dicho[clave] = x;
  }
  return dicho;
}; // lo que alguien dijo que hace y no pasó. n: el motor no lo sabe hacer; f: no se pudo; s: depende de algo que todavía no pasó; sc: nunca dijo cuánto
function deja(W, entrada) {
  W.dic = W.dic || [];
  W.dic.unshift(entrada);
  W.dic.length = Math.min(W.dic.length, 2000);
} // tiene que entrar un año entero de decisiones: de ahí sale el resumen del experimento
