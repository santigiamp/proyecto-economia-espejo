/* Economía Espejo · El barrio nuevo: quién abre terrenos cuando faltan, quién asfalta la calle y cómo una familia le hace la casa a un hijo.
   Nada aparece solo: cada terreno, cada cuadra y cada casa tienen a alguien que los encargó, a alguien que los pagó y una constructora que los hizo. */
'use strict';

const BARRIO = ['h53', 'h54', 'h55', 'h56', 'h57', 'h58', 'h59', 'h60', 'h61', 'h62', 'h63', 'h64']; // campo hasta que alguien lo abre, de a cuatro terrenos
const BAR0 = () => ({ k: 0, ob: null, cal: 0, rec: 0, pav: null, pide: 0 }); // k: tandas abiertas; cal: 0 no hay calle, 1 de tierra, 2 de asfalto; rec: meses de reclamo; pide: meses sin terrenos
const sinCasa = W => {
  const adultos = {};
  for (const persona of W.p) if (persona.age >= 18) adultos[persona.h] = (adultos[persona.h] || 0) + 1;
  return W.p.filter(
    persona =>
      persona.age >= 22 &&
      persona.age <= 40 &&
      persona.job &&
      persona.job !== 'igl' &&
      persona.par === undefined &&
      !persona.fijo &&
      adultos[persona.h] >= 3
  );
}; // jóvenes con trabajo que siguen en la casa de los padres
const enBarrio = W => BARRIO.filter(h => W.a[h].np);
const valeLoteo = W => 4 * COSTO_DE_CASA * FIJO.vUrb * W.px[ganadorDeLaObra(W)],
  valeAsfalto = W => COSTO_DE_CASA * FIJO.vAsf * W.px[ganadorDeLaObra(W)];
const precioDelLote = (W, terreno) => (terreno.prop === 'gob' ? 0.15 : 0.3) * W.hp; // un terreno con servicios: el del Estado sale la mitad que el de un privado
const campoDelBarrio = W => 0.1 * W.land.p; // la tierra pelada para cuatro terrenos y su calle, a precio de campo: un décimo de un lote
const rindeLoteo = W => (4 * 0.3 * W.hp) / (valeLoteo(W) + campoDelBarrio(W));
const aporteDeCadaSocio = W => (campoDelBarrio(W) + valeLoteo(W)) / 4;
function sociosDelBarrio(W) {
  // quiénes podrían abrir un barrio con su plata: cada uno pone una parte y se queda con un terreno para vender. Puede ser uno solo o hasta cuatro
  const x = aporteDeCadaSocio(W) * 1.1,
    candidatos = [
      ...firmas(W)
        .filter(f => !W.a[f].shut && !W.pro.wk[f])
        .map(f => [f, W.a[f].dep - 0.5 * (W.a[f].costM || 0)]),
      ...hogaresHabitados(W)
        .filter(h => h !== 'h19' && h !== FIJA && reglaPara(W, 'expe', h) > -40)
        .map(h => [h, W.a[h].dep - 4 * (W.a[h].fijo || 400)])
    ],
    socios = [];
  for (let turno = 0; turno < 4; turno++) {
    const mejor = candidatos.sort((p, q) => q[1] - p[1])[0];
    if (!mejor || mejor[1] < x) return null;
    mejor[1] -= x;
    socios.push(mejor[0]);
  }
  return socios;
}
const textoDeQuienGano = W => {
  const ofertas = ofertasDeObra(W);
  return ofertas[1]
    ? `Se presentaron las dos constructoras y ganó ${W.a[ofertas[0][0]].n}, que pidió ${Math.max(1, Math.round((ofertas[1][1] / ofertas[0][1] - 1) * 100))}% menos.`
    : ofertas[0]
      ? `Se presentó solo ${W.a[ofertas[0][0]].n}.`
      : '';
};
const nombresDeDueños = (W, duenos) => {
  const nombres = [...new Set(duenos)].map(x => W.a[x].n);
  return nombres.length < 2 ? nombres[0] : nombres.slice(0, -1).join(', ') + ' y ' + nombres.at(-1);
};
function loteo(W, duenos) {
  // empieza a abrir cuatro terrenos: calle de tierra, luz, agua, gas y cloacas. duenos: los cuatro, o nada si lo hace el Gobierno
  const B = W.bar;
  if (B.k >= 3 || B.ob || !ofertasDeObra(W).length) return false;
  if (duenos) {
    if (W.pro.reg !== 'priv') return false;
    for (const dueno of duenos) pagaA(W, dueno, 'gob', campoDelBarrio(W) / 4, 'Compra de tierra', 'tierra para un barrio nuevo');
  }
  B.ob = { who: duenos || Array(4).fill('gob'), left: 4, f: ganadorDeLaObra(W) };
  B.pide = 0;
  const distintos = duenos && new Set(duenos).size;
  anotaNovedad(
    W,
    duenos ? duenos[0] : 'gob',
    duenos
      ? `${nombresDeDueños(W, duenos)} ${distintos > 1 ? 'se asociaron y compraron' : 'compró'} tierra sobre la ruta para abrir un barrio y vender los terrenos.`
      : `El Gobierno licitó un barrio nuevo sobre la ruta. ${textoDeQuienGano(W)}`,
    'regla'
  );
  return true;
}
function asfalta(W, pagan) {
  // pagan: casas que lo pagan entre todas, en doce cuotas, o nada si lo paga el Gobierno
  const B = W.bar;
  if (B.cal !== 1 || B.pav || !ofertasDeObra(W).length || (pagan && !pagan.length)) return false;
  const constructora = ganadorDeLaObra(W),
    sinPoner = pagan ? enBarrio(W).length - pagan.length : 0;
  if (pagan)
    anotaNovedad(
      W,
      constructora,
      `${pagan.length} familias del barrio nuevo se pusieron de acuerdo y pagan el asfalto de la calle en doce cuotas.${sinPoner > 0 ? ` ${sinPoner === 1 ? 'Una no pone, pero la va' : sinPoner + ' no ponen, pero la van'} a usar igual.` : ''}`,
      'bien'
    );
  else anotaNovedad(W, 'gob', `El Gobierno licitó el asfalto del barrio nuevo. ${textoDeQuienGano(W)}`, 'regla');
  B.pav = { L: pagan || null, f: constructora, x: valeAsfalto(W), va: 0, c: pagan ? 12 : 2 };
  return true;
}
function vecinos(W) {
  // quiénes ponen: a quien le entra la cuota y no es de guardarse todo. Si se bajan muchos, a cada uno le toca más y puede que no salga
  let ponen = enBarrio(W).filter(h => reglaPara(W, 'expe', h) > -40 && tiraDado(W, 'pone' + h) < 0.8);
  const x = valeAsfalto(W) / 12;
  for (;;) {
    const pueden = ponen.filter(h => x / ponen.length < 0.12 * W.a[h].y && W.a[h].dep > (x / ponen.length) * 2);
    if (pueden.length === ponen.length) break;
    ponen = pueden;
  }
  return ponen.length >= 3 && ponen.length * 2 >= enBarrio(W).length ? ponen : null;
}
function avanzaLoteoBarrio(W) {
  const B = W.bar;
  if (!B.ob) return;
  const obra = B.ob,
    x = valeLoteo(W) / 16;
  obra.who = obra.who.map(quien => (quien !== 'gob' && (W.a[quien].shut || (W.a[quien].k === 'hogar' && !W.a[quien].np)) ? 'gob' : quien));
  if (!trabajanHoy(W, obra.f).length) obra.f = ganadorDeLaObra(W);
  const avanza = trabajanHoy(W, obra.f).length > 0 && obra.who.every(w => w === 'gob' || reunePlata(W, w, x) >= x * 0.98);
  if (avanza) {
    for (const quien of obra.who)
      if (quien === 'gob') pagaElEstado(W, obra.f, x, 'Obra pública', 'barrio nuevo');
      else pagaA(W, quien, obra.f, x, W.a[quien].k === 'hogar' ? 'Construcción de viviendas' : 'Obras en la empresa', 'barrio nuevo');
  }
  if (avanza && --obra.left <= 0) {
    BARRIO.slice(B.k * 4, B.k * 4 + 4).forEach((h, i) => {
      W.a[h].lot = 1;
      W.a[h].prop = obra.who[i];
    });
    B.k++;
    B.cal = B.cal || 1;
    B.ob = null;
    anotaNovedad(
      W,
      obra.who[0],
      `Ya hay cuatro terrenos nuevos sobre la ruta, con luz, agua, gas y cloacas${B.cal === 1 ? '. La calle es de tierra' : ''}.`,
      'bien'
    );
  }
}
function avanzaAsfaltoBarrio(W) {
  const B = W.bar;
  if (!B.pav) return;
  const pavimento = B.pav;
  if (!trabajanHoy(W, pavimento.f).length) pavimento.f = ganadorDeLaObra(W);
  if (trabajanHoy(W, pavimento.f).length) {
    if (!pavimento.L) {
      pagaElEstado(W, pavimento.f, pavimento.x / 2, 'Obra pública', 'asfalto del barrio nuevo');
      pavimento.va += pavimento.x / 2;
    } else {
      const pagan = pavimento.L.filter(h => W.a[h].np);
      if (!pagan.length) {
        pavimento.L = null;
      }
      for (const casa of pagan)
        pavimento.va += pagaA(
          W,
          casa,
          pavimento.f,
          Math.min(pavimento.x / pavimento.L.length / 12, W.a[casa].dep * 0.5),
          'Asfalto de la calle',
          'cuota entre vecinos'
        );
    }
    if (pavimento.va >= pavimento.x * 0.995) {
      B.pav = null;
      B.cal = 2;
      B.rec = 0;
      anotaNovedad(W, 'gob', 'La calle del barrio nuevo ya es de asfalto.', 'bien');
    }
  }
}
function cuentaFaltaDeTerrenos(W, buscan) {
  // cuántos meses lleva el pueblo sin terrenos para los que quieren mudarse
  const B = W.bar;
  if (!terrenosVacios(W).length && !casasLibres(W).length && buscan >= 3) {
    B.pide++;
    if (B.pide === 1 && !(W.day - B.avi < 365)) {
      B.avi = W.day;
      anotaNovedad(W, PAPEL.inmobiliaria, `No quedan terrenos: ${buscan} jóvenes con trabajo no tienen adónde mudarse.`, 'mal');
    }
  } else B.pide = 0;
}
function abreBarrioSiHaceFalta(W) {
  const B = W.bar,
    reglas = W.r;
  if (B.pide > 1 && !B.ob && B.k < 3) {
    const socios = W.pro.reg === 'priv' && rindeLoteo(W) > 1.15 && tiraDado(W, 'lotea') < 0.12 && sociosDelBarrio(W);
    if (socios) loteo(W, socios);
    if (!B.ob && reglas.obp > 0 && tiraDado(W, 'abre') < Math.min(0.5, 0.04 * B.pide) * Math.min(1.5, reglas.obp / 3300)) loteo(W);
  }
}
function reclamaAsfaltoBarrio(W) {
  const B = W.bar,
    reglas = W.r;
  const habitadas = enBarrio(W).length;
  if (B.cal === 1 && !B.pav && habitadas >= 3) {
    B.rec++;
    if (B.rec === 1) anotaNovedad(W, 'gob', `${habitadas} familias del barrio nuevo piden que se asfalte la calle.`, '');
    if (reglas.obp > 0 && tiraDado(W, 'asfa') < Math.min(0.3, 0.02 * B.rec) * Math.min(1.5, reglas.obp / 3300)) asfalta(W);
    else if (B.rec >= 6 && tiraDado(W, 'junta') < 0.2) {
      const ponen = vecinos(W);
      if (ponen) asfalta(W, ponen);
      else if (!B.nov) {
        B.nov = 1;
        anotaNovedad(W, 'gob', 'Los vecinos del barrio nuevo se juntaron para pagar el asfalto, pero no les alcanza.', 'mal');
      }
    }
  }
}
function barrioMes(W) {
  // una vez por mes: obras en marcha, reclamos y quién se anima
  avanzaLoteoBarrio(W);
  avanzaAsfaltoBarrio(W);
  const buscan = sinCasa(W).length;
  cuentaFaltaDeTerrenos(W, buscan);
  abreBarrioSiHaceFalta(W);
  reclamaAsfaltoBarrio(W);
  hijos(W, buscan);
}
function hijos(W) {
  // los padres le hacen una casa chica al hijo que ya trabaja, con lo ahorrado y, si hace falta, un crédito
  const mayorDeCasa = {};
  for (const persona of sinCasa(W))
    if (!mayorDeCasa[persona.h] || persona.age > mayorDeCasa[persona.h].age) mayorDeCasa[persona.h] = persona;
  for (const casa in mayorDeCasa) {
    const lote = terrenosVacios(W)[0];
    if (!lote || casasLibres(W).length) return;
    if (casa === 'h19' || hogares(W).some(k => W.a[k].obr && W.a[k].obr.who === casa) || tiraDado(W, 'casita' + casa) > 0.1) continue;
    casaHijo(W, casa, mayorDeCasa[casa], lote);
  }
}
function casaHijo(W, casa, hijo, lote) {
  const cuenta = W.a[casa],
    x = precioDelLote(W, W.a[lote]) + CHICA * costoDeObra(W),
    faltante = x + 2 * (cuenta.fijo || 400) - cuenta.dep;
  if (faltante > 0 && (faltante > 0.8 * x || !prestaParaVivienda(W, casa, faltante))) return false;
  return empiezaUnaObra(W, lote, casa, 0, hijo.id);
}
function completa(W, ref) {
  // una partida guardada antes de que existiera el barrio: se le agregan los terrenos que faltan
  if (!W.bar) W.bar = BAR0();
  preguntas.completaLaGente(W, ref);
  if (HOGARES_INICIALES.every(h => W.a[h])) return;
  const nuevo = creaPueblo(W.seed, false, W.border);
  for (const casa of HOGARES_INICIALES)
    if (!W.a[casa])
      for (const clave in W) {
        const tabla = W[clave];
        if (
          tabla &&
          typeof tabla === 'object' &&
          !Array.isArray(tabla) &&
          nuevo[clave] &&
          nuevo[clave][casa] !== undefined &&
          tabla[casa] === undefined
        )
          tabla[casa] = structuredClone(nuevo[clave][casa]);
      }
}
