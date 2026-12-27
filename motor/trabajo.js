/* Economía Espejo · Vacantes, búsquedas, sueldos y despidos. */
'use strict';

function pagaLaNomina(W) {
  for (const persona of W.p) {
    if (!persona.job || !persona.w) continue;
    const empresa = W.a[persona.job],
      ausente = faltaConPermiso(persona),
      sueldo = persona.w * (ausente ? reglaPara(W, 'lic', persona.job) / 100 : 1),
      detalle = persona.n + (ausente ? ', de licencia' : ', ' + persona.pos.toLowerCase());
    if (persona.job === 'gob') {
      const bono = (sueldo * W.r.bon) / 100;
      pagaEnBonos(W, persona.h, bono, detalle);
      pagaElEstado(W, persona.h, sueldo - bono, 'Sueldo', detalle);
      W.gw += sueldo;
    } else if (tieneCuentaPropia(empresa)) {
      const x = reunePlata(W, persona.job, sueldo);
      pagaA(W, persona.job, persona.h, x, 'Sueldo', detalle);
      if (x < sueldo * 0.95) {
        empresa.bad += 2;
        if (!empresa.warn) {
          empresa.warn = 3;
          anotaNovedad(W, persona.job, `${empresa.n} no llega a pagar los sueldos completos.`, 'mal');
        }
      }
    } else pagaA(W, persona.job, persona.h, sueldo, 'Sueldo', detalle);
  }
}

// ───────── mercado de trabajo ─────────
// Cada empleador conoce su planta, sus vacantes y los currículums que le dejaron; cada persona, lo que gana, lo que necesita y las búsquedas de las que se enteró.
function abreBusqueda(W, empresa, cuantas, motivo) {
  // abre una búsqueda; el sueldo que ofrece arranca en lo que paga hoy
  const cuenta = W.a[empresa];
  if (cuenta.shut || empresa === 'igl') return;
  if (!cuenta.op) {
    const z = W.tra && W.tra[oficioDelPuesto(empresa)];
    cuenta.of = subaDeSueldos(W, empresa) * (1 + 0.12 * Math.min(0, z ? z.p : 0));
    cuenta.opd = 0;
    anotaNovedad(
      W,
      empresa,
      `${cuenta.n} busca a alguien${motivo || ''}. Ofrece cerca de $${plataAbreviada(Math.round(PUESTO_POR_EMPRESA[empresa][0] * cuenta.of))}.`,
      'regla'
    );
  }
  cuenta.op = (cuenta.op || 0) + cuantas;
}
function dejaElPuesto(W, persona, puesto) {
  // deja su puesto, por la razón que sea; el empleador decide si lo cubre
  const empresa = persona.job,
    cuenta = W.a[empresa],
    sueldo = persona.w;
  persona.job = null;
  persona.w = 0;
  persona.pos = puesto;
  preguntas.dejoElPuesto(persona);
  persona.rw = sueldo * 0.97;
  persona.un = 0;
  if (!cuenta || cuenta.shut) return;
  if (empresa === 'gob' || STEADY.includes(empresa) || empleadosDe(W, empresa).length === 0 || repone(W, empresa))
    if (empresa !== 'gob' && empresa !== 'igl') abreBusqueda(W, empresa, 1, ' para reemplazar a ' + persona.n);
}
function despide(W, empresa, señalado) {
  if (!señalado && W.pro.wk[empresa]) {
    for (const persona of empleadosDe(W, empresa)) persona.w *= 0.97;
    anotaNovedad(W, empresa, `En ${W.a[empresa].n} prefirieron bajarse el sueldo antes que echar a alguien.`, 'regla');
    return;
  }
  if (!señalado && sinDespido(W, empresa)) return;
  const plantel = empleadosDe(W, empresa),
    candidatos = señalado
      ? [señalado]
      : plantel
          .filter(
            persona =>
              !(W.own[empresa] && W.own[empresa][persona.h] > 0.1 && !W.pro.wk[empresa]) && persona.pos !== 'Intendente' && !persona.fijo
          )
          .sort((a, b) => b.since - a.since || a.w - b.w);
  if ((plantel.length < 2 && !señalado) || !candidatos.length) return;
  let persona = candidatos[0];
  if (empresa === 'gob' && !señalado) {
    const x = PUB.map(([k, , n]) => [candidatos.filter(q => place(q) === k), n])
      .filter(z => z[0].length)
      .sort((a, b) => b[0].length / b[1] - a[0].length / a[1])[0];
    persona = x[0][0];
  }
  persona.rw = persona.w * 0.97;
  persona.un = 0;
  persona.job = null;
  persona.w = 0;
  persona.pos = 'Busca trabajo';
  anotaNovedad(W, empresa, `${W.a[empresa].n} despidió a ${persona.n} ${persona.ap}.`, 'mal');
}
// Oficios: cada persona tiene uno (el último que hizo). Si sobra gente de un oficio, su sueldo afloja en todos los lugares que lo emplean; si falta, sube.
const oficioDelPuesto = (empresa, persona) =>
    empresa === 'gob' ? (persona ? (PUB.find(x => x[0] === place(persona)) || PUB[4])[1] : PUB[4][1]) : PUESTO_POR_EMPRESA[empresa][1],
  ENTRY = [
    'Albañil',
    'Vendedor/a',
    'Peón rural',
    'Mozo/a',
    'Repositor/a',
    'Limpieza y cuidado',
    'Operario/a',
    'Soldador/a',
    'Chofer',
    'Operario/a de cantera'
  ];
function fotoDeOficios(W) {
  // foto del mes por oficio: n trabajan, u buscan, v vacantes, w sueldo medio, p presión sobre el sueldo (−1 sobra gente, 1 falta)
  const oficios = {},
    delOficio = oficio => oficios[oficio] || (oficios[oficio] = { n: 0, u: 0, v: 0, w: 0, p: 0 });
  for (const persona of W.p) {
    if (persona.job && persona.job !== 'igl') {
      persona.of = oficioDelPuesto(persona.job, persona);
      const z = delOficio(persona.of);
      z.n++;
      z.w += persona.w;
    } else if (persona.t === 'activo' && !persona.job) {
      if (!persona.of) persona.of = ENTRY[Math.floor(tiraDado(W, 'of' + persona.id) * ENTRY.length * 0.999)];
      delOficio(persona.of).u++;
    }
  }
  for (const empresa of [...firmas(W), ...BANKS, 'bc', 'gob'])
    if (W.a[empresa].op && !W.a[empresa].shut) delOficio(oficioDelPuesto(empresa)).v += W.a[empresa].op;
  for (const oficio in oficios) {
    const z = oficios[oficio];
    z.w = z.n ? z.w / z.n : 0;
    z.p = acotaEntre((z.v - Math.max(0, z.u - 0.5)) / Math.max(2, z.n), -1, 1);
  }
  return (W.tra = oficios);
}
function traeGenteDeOficio(W, oficio, cuantas) {
  // llega gente de un oficio y para en casas del pueblo hasta conseguir trabajo
  const empleadores = [...firmas(W), ...BANKS, 'bc', 'gob'].filter(
    empresa => !W.a[empresa].shut && (empresa === 'gob' ? puestos(W).some(x => x[1] === oficio) : PUESTO_POR_EMPRESA[empresa][1] === oficio)
  );
  if (!empleadores.length) return false;
  for (let i = 0; i < cuantas; i++) {
    const casa = hogaresHabitados(W)
      .filter(h => h !== 'h19' && h !== FIJA)
      .sort((x, y) => W.a[x].np - W.a[y].np || (x < y ? -1 : 1))[0];
    if (!casa) return false;
    const edad = 21 + Math.floor(tiraDado(W, 'ed' + i) * 24),
      ficha = Ficha.familia((W.seed || 1) ^ (W.az || 0), 'of' + W.nid, { tipo: 'solo', nv: 1, ya: usados(W) }).l[0],
      persona = creaPersona(W, casa, ficha.n, ficha.ap, edad, 'activo', 'Busca trabajo', { mu: ficha.mu, ge: ficha.ge });
    persona.of = oficio;
    persona.hu = 1;
    persona.rw = PUESTO_POR_EMPRESA[empleadores[0]][0] * 0.97 * subaDeSueldos(W, empleadores[0]);
  }
  anotaNovedad(
    W,
    empleadores[0],
    `Llegaron ${cuantas} personas que buscan trabajo de ${oficio.toLowerCase()}. Paran en casas del pueblo.`,
    'regla'
  );
  fotoDeOficios(W);
  return true;
}
function buscanGenteDeOficio(W, oficio, cuantas) {
  // los lugares que emplean ese oficio salen a buscar gente a la vez
  const empleadores = [...firmas(W), ...BANKS].filter(e => !W.a[e].shut && PUESTO_POR_EMPRESA[e][1] === oficio);
  if (!empleadores.length) return false;
  for (let i = 0; i < cuantas; i++) {
    const empresa = empleadores[i % empleadores.length];
    ponRegla(W, 'pla', reglaPara(W, 'pla', empresa) + 1, empresa);
  }
  return true;
}
function cambiaQuienBusca(W) {
  // de la inactividad a la búsqueda y al revés: apura no llegar a fin de mes o que falte gente; desanima buscar mucho tiempo sin suerte
  const ritmo = W.r.s_ina / 100,
    tight = sumaDe(Object.values(W.tra || {}).map(z => z.v));
  if (!ritmo) return;
  for (const persona of W.p) {
    const cuenta = W.a[persona.h];
    if (
      persona.t === 'inactivo' &&
      persona.age >= 18 &&
      persona.age < W.r.jubi &&
      !preguntas.estaDeLicencia(persona) &&
      tiraDado(W, 'sale' + persona.id) <
        ritmo * (0.012 + 0.008 * Math.min(4, tight)) * (cuenta.cov < 0.95 || cuenta.dep < 0.4 * (cuenta.fijo || 400) ? 4 : 1)
    ) {
      persona.t = 'activo';
      persona.pos = 'Busca trabajo';
      persona.un = 0;
      anotaNovedad(W, persona.h, `${persona.n} ${persona.ap} sale a buscar trabajo.`, '');
    } else if (
      persona.t === 'activo' &&
      !persona.job &&
      !persona.hu &&
      persona.un > 9 &&
      cuenta.dep > (cuenta.fijo || 400) &&
      tiraDado(W, 'deja' + persona.id) < 0.08 * ritmo
    ) {
      persona.t = 'inactivo';
      persona.pos = 'En casa';
      anotaNovedad(W, persona.h, `${persona.n} ${persona.ap} dejó de buscar trabajo.`, 'mal');
    }
  }
}
const sueldoMinimoQueAcepta = (W, persona) =>
  ((Math.max(W.r.min, reglaPara(W, 'seg', persona.h) * 1.1) * W.gIdx +
    ((Math.max(0, W.a[persona.h].fcs || 0) / Math.max(1, W.a[persona.h].ae)) * W.r.s_fre) / 100) *
    100) /
  reglaPara(W, 'p_tra', persona.h);
function dejanCurriculums(W, empleadores, desocupados) {
  // cada mes cada uno deja tres, y cada empleador recuerda cuántos le llegan
  const curriculums = {};
  for (const persona of desocupados) {
    persona.un = (persona.un || 0) + 1;
    persona.rw = Math.max(sueldoMinimoQueAcepta(W, persona), (persona.rw || 330 * W.wi) * (1 - W.r.s_res / 100));
    for (let veces = 0; veces < 3; veces++) {
      const empresa = empleadores[Math.floor(tiraDado(W, 'cv' + veces + persona.id) * empleadores.length * 0.9999)];
      curriculums[empresa] = (curriculums[empresa] || 0) + 1;
    }
  }
  for (const empresa of empleadores) {
    const cuenta = W.a[empresa];
    cuenta.cv = (cuenta.cv === undefined ? 0.22 : cuenta.cv) * 0.75 + (curriculums[empresa] || 0) * 0.25;
  }
}
function candidatosPara(W, empresa) {
  // [persona, sueldo que se le ofrece] de quienes se enteraron y aceptarían
  const reglas = W.r,
    cuenta = W.a[empresa];
  return W.p
    .filter(
      persona =>
        persona.t === 'activo' &&
        !faltaConPermiso(persona) &&
        persona.job !== empresa &&
        persona.job !== 'igl' &&
        persona.pos !== 'Intendente' &&
        !(persona.fijo && persona.job) &&
        (busca(persona, empresa) ||
          tiraDado(W, 'ent' + empresa + persona.id) <
            (Math.max(reglas.s_ent, conocidoEnLaEmpresa(W, empresa, persona) ? reglas.s_con : 0) / 100) *
              (persona.job ? 0.33 : Ficha.ganas(persona)) *
              (persona.of === oficioDelPuesto(empresa) ? 1 : 1 - reglas.s_ofi / 100))
    )
    .map(persona => [
      persona,
      Math.max(PUESTO_POR_EMPRESA[empresa][0] * (0.78 + (0.5 * persona.edu) / 100) * cuenta.of, reglas.min * W.gIdx)
    ])
    .filter(([persona, sueldo]) =>
      persona.job
        ? (busca(persona, empresa)
            ? sueldo > persona.w * 0.85
            : sueldo > persona.w * (1 + reglas.s_mov / 100) && W.day - persona.since > 180) &&
          !(W.own[persona.job] && W.own[persona.job][persona.h] > 0.1 && !W.pro.wk[persona.job])
        : sueldo >= persona.rw
    );
}
function cubreVacantes(W, empresa) {
  const reglas = W.r,
    cuenta = W.a[empresa];
  for (let faltan = cuenta.op; faltan > 0; faltan--) {
    const candidatos = candidatosPara(W, empresa);
    cuenta.apl = candidatos.length;
    if (!candidatos.length) {
      cuenta.of *= 1 + (tieneCuentaPropia(cuenta) && cuenta.prof < 0 && cuenta.dep < cuenta.costM * 0.5 ? 0 : reglas.s_sal / 100);
      cuenta.of = Math.min(cuenta.of, subaDeSueldos(W, empresa) * 1.6);
      break;
    }
    const [persona, sueldo] = candidatos
      .map(x => [...x, puntajeDeCandidato(W, x[0], empresa) + (x[0].of === oficioDelPuesto(empresa) ? 20 : 0)])
      .sort((x, y) => y[2] - x[2])[0];
    ocupaElPuesto(W, empresa, persona, sueldo);
    cuenta.op--;
    if (candidatos.length > 3) cuenta.of *= 1 - reglas.s_sal / 200;
  }
}
function mercadoLaboral(W) {
  fotoDeOficios(W);
  cambiaQuienBusca(W);
  const reglas = W.r,
    empleadores = [...firmas(W), ...BANKS, 'bc', 'gob'].filter(e => !W.a[e].shut),
    desocupados = W.p.filter(p => p.t === 'activo' && !p.job);
  dejanCurriculums(W, empleadores, desocupados);
  for (const empresa of empleadores.sort((a, b) => W.a[b].of - W.a[a].of || 0)) {
    const cuenta = W.a[empresa];
    if (!cuenta.op) continue;
    if (!cuenta.opd++) continue; // el primer mes solo se corre la voz
    cubreVacantes(W, empresa);
  }
  if (reglas.ida)
    for (const persona of desocupados)
      if (!persona.job && persona.un > 6 && W.p.includes(persona) && tiraDado(W, 'ida' + persona.id) < reglas.ida / 100)
        seVaDelPueblo(W, persona);
}
function ocupaElPuesto(W, empresa, persona, sueldo) {
  const anterior = persona.job,
    sueldoAntes = persona.w;
  let puesto = PUESTO_POR_EMPRESA[empresa][1];
  if (empresa === 'gob')
    puesto = puestos(W)
      .map(([k, n, v]) => [empleadosDe(W, 'gob').filter(q => place(q) === k).length / v, n])
      .sort((a, b) => a[0] - b[0])[0][1];
  if (anterior) dejaElPuesto(W, persona, '');
  persona.job = empresa;
  persona.since = W.day;
  persona.un = 0;
  persona.b = PUESTO_POR_EMPRESA[empresa][0] * (0.78 + (0.5 * persona.edu) / 100);
  persona.k = 0.85 + (0.3 * persona.edu) / 100;
  persona.w = sueldo;
  persona.pos = persona.fijo ? 'Desarrollador de software con IA' : puesto;
  const cuanto = `$${plataAbreviada(Math.round(sueldo))}`;
  anotaNovedad(
    W,
    empresa,
    anterior
      ? `${persona.n} ${persona.ap} deja ${W.a[anterior].n} por ${W.a[empresa].n}: pasa de $${plataAbreviada(Math.round(sueldoAntes))} a ${cuanto}.`
      : `${W.a[empresa].n} contrató a ${persona.n} ${persona.ap} por ${cuanto}.`,
    'bien'
  );
}
// para elegir a quién tomar pesan lo que sabe, tener computadora con internet y, si el trabajo queda lejos, el auto
const puntajeDeCandidato = (W, persona, empresa) => {
  const cuenta = W.a[persona.h];
  return (
    persona.edu * 0.6 +
    (cuenta.dur.compu && cuenta.net ? W.r.s_com : 0) +
    (cuenta.dur.auto ? (ENAUTO.includes(empresa) ? 1 : 0.3) * W.r.s_aut : 0) +
    22 * tiraDado(W, 'cv' + empresa + persona.id)
  );
};
function contrata(W, empresa) {
  // la parroquia recibe al que manda el obispado
  if (empresa === 'igl') {
    const casaCura = 'h19',
      vacia = !W.a[casaCura].np;
    if (vacia) instalaUnaFamilia(W, casaCura, 'Casa parroquial', 'Casa parroquial', null);
    if (vacia) W.a[casaCura].alq = null;
    const persona = creaPersona(
      W,
      casaCura,
      ['José', 'Andrés', 'Pedro', 'Luis'][Math.floor(tiraDado(W, 'cura') * 3.99)],
      '',
      44,
      'activo',
      'Párroco',
      { mu: 0 }
    );
    persona.job = 'igl';
    persona.b = 0;
    persona.w = 0;
    persona.edu = 60;
    anotaNovedad(W, 'igl', `Llegó ${persona.n}, el nuevo párroco.`, 'bien');
    return true;
  }
  return false;
}

// ───────── quién dirige y qué se arregla entre dos ─────────
// No hay sindicato: cada persona arregla su sueldo con quien la dirige. La regla «par» es el punto de partida, y el arreglo la corre para arriba o para abajo.
const MANDO = /Gerent|Encargad[oa]( del?|$)|^Direct|Administrador|President|Intendent/,
  parte = (W, persona) => !!(W.own[persona.job] && W.own[persona.job][persona.h] > 0.1);
function jefe(W, empresa) {
  // quien dirige el día a día: a quien hayan puesto a cargo, quien preside si trabaja ahí, o el puesto de dirección
  const cuenta = W.a[empresa];
  if (!cuenta || cuenta.shut) return null;
  const plantel = empleadosDe(W, empresa);
  if (empresa === 'gob') return plantel.find(p => p.pos === 'Intendente') || null;
  if (empresa === 'igl') return plantel[0] || null;
  const preside = W.own[empresa] && cuenta.dir && cuenta.dir.length ? quienPresideLaEmpresa(W, empresa) : null;
  return (
    plantel.find(p => p.id === cuenta.enc) ||
    (preside && preside.job === empresa ? preside : null) ||
    plantel.filter(p => MANDO.test(p.pos)).sort((x, y) => y.w - x.w)[0] ||
    preside ||
    (plantel.length === 1 ? plantel[0] : null)
  );
}
function jefeDe(W, persona) {
  // a quién responde: nadie, si es de los dueños o si entre todos son dueños
  const empresa = persona.job;
  if (!empresa || empresa === 'igl' || W.pro.wk[empresa]) return null;
  if (empresa === 'gob') {
    const director = W.p.find(
      otro => otro.job === empresa && otro !== persona && place(otro) === place(persona) && /direct/i.test(otro.pos)
    );
    if (director && !/direct/i.test(persona.pos)) return director;
  } else if (parte(W, persona)) return null;
  const j = jefe(W, empresa);
  if (j && j !== persona) return j;
  const preside = W.own[empresa] && W.a[empresa].dir && W.a[empresa].dir.length ? quienPresideLaEmpresa(W, empresa) : null;
  return preside && preside !== persona ? preside : null;
}
const aCargoDe = (W, persona) => W.p.filter(q => q !== persona && q.job && jefeDe(W, q) === persona);
const recuerda = (W, persona, x) => {
  persona.dj = [{ d: W.day, x, l: '', f: 1 }, ...(persona.dj || [])].slice(0, 5);
};
function trato(W, persona) {
  // cada seis meses, o al entrar, se sientan los dos; hasta la próxima vale lo que arreglaron
  const arreglo = persona.tr;
  if (arreglo && arreglo.e === persona.job && (W.hist.length + persona.id) % 6) return arreglo.x;
  const j = jefeDe(W, persona);
  if (!j) {
    delete persona.tr;
    return 0;
  }
  const cuenta = W.a[persona.job],
    suCaracter = caracter(W, persona),
    delJefe = caracter(W, j),
    z = W.tra && W.tra[oficioDelPuesto(persona.job, persona)],
    razones = [],
    anota = (condicion, x, clave) => {
      if (condicion) razones.push([x, clave]);
    };
  anota(suCaracter.includes('dice todo lo que piensa'), 7, 'pide');
  anota(suCaracter.includes('habla poco'), -7, 'calla');
  anota(delJefe.includes('cuida cada peso'), -7, 'cuida');
  anota(delJefe.includes('gasta sin pensarlo mucho'), 5, 'suelta');
  anota(delJefe.includes('se ocupa de los demás'), 6, 'atiende');
  anota(delJefe.includes('mira primero por su casa'), -6, 'mira');
  anota(cuenta.k === 'empresa' && cuenta.pol === 'caja', -7, 'caja');
  anota(cuenta.k === 'empresa' && cuenta.pol !== 'caja' && cuenta.prof > 0, 5, 'gana');
  anota(z && z.p > 0.15, 6, 'falta');
  anota(z && z.p < -0.15, -5, 'sobra');
  const x = acotaEntre(Math.round(sumaDe(razones.map(k => k[0])) + 8 * tiraDado(W, 'trato' + persona.id) - 4), -25, 25),
    motivos = razones
      .filter(k => Math.sign(k[0]) === Math.sign(x))
      .sort((m, n) => Math.abs(n[0]) - Math.abs(m[0]))
      .slice(0, 2)
      .map(k => k[1]);
  persona.tr = { d: W.day, e: persona.job, j: j.id, x, q: motivos };
  return x;
}
function reSueldo(W, persona, x) {
  // un cambio de sueldo hablado entre dos; nunca por debajo del mínimo
  const sueldo = persona.w;
  if (!sueldo || persona.job === 'igl') return 0;
  persona.w = Math.max(sueldo * (1 + acotaEntre(x, -15, 30) / 100), W.r.min * W.gIdx);
  const y = (persona.w / sueldo - 1) * 100;
  if (Math.abs(y) < 0.1) {
    persona.w = sueldo;
    return 0;
  }
  const porciento = Math.max(1, Math.round(Math.abs(y)));
  recuerda(W, persona, `En el trabajo le ${y > 0 ? 'subieron' : 'bajaron'} el sueldo ${porciento}%`);
  anotaNovedad(
    W,
    persona.job,
    `${W.a[persona.job].n}: a ${persona.n} ${persona.ap} le ${y > 0 ? 'subieron' : 'bajaron'} el sueldo ${porciento}%.`,
    y > 0 ? 'bien' : 'mal'
  );
  return y;
}
function pideAumento(W, persona, x) {
  // lo decide quien lo dirige, con lo que tiene la empresa y lo que cuesta reemplazarlo
  const j = jefeDe(W, persona);
  if (!j || !persona.w) return null;
  const cuenta = W.a[persona.job],
    niega = razon => {
      recuerda(W, persona, `Pidió un aumento y le dijeron que no: ${razon}`);
      return { x: 0, j, q: razon };
    };
  if (persona.pd !== undefined && W.day - persona.pd < 120) return { x: 0, j, q: 'ya lo había pedido hace poco' };
  persona.pd = W.day;
  if (cuenta.k === 'empresa' && (cuenta.pol === 'caja' || cuenta.prof <= 0)) return niega('no está sobrando plata');
  const z = W.tra && W.tra[oficioDelPuesto(persona.job, persona)],
    delJefe = caracter(W, j),
    chance =
      0.5 +
      (z ? z.p * 0.4 : 0) +
      (delJefe.includes('cuida cada peso') ? -0.2 : 0) +
      (delJefe.includes('se ocupa de los demás') ? 0.15 : 0) +
      (delJefe.includes('mira primero por su casa') ? -0.1 : 0);
  if (tiraDado(W, 'aumento' + persona.id) > chance) return niega(z && z.p < -0.1 ? 'sobra gente que hace lo mismo' : 'por ahora queda así');
  return { x: reSueldo(W, persona, Math.min(acotaEntre(x || 10, 1, 30), 4 + 12 * acotaEntre(chance, 0, 1))), j, q: '' };
}
function encarga(W, empresa, persona) {
  const cuenta = W.a[empresa];
  if (!persona || persona.job !== empresa || empresa === 'gob' || empresa === 'igl' || jefe(W, empresa) === persona) return false;
  cuenta.enc = persona.id;
  recuerda(W, persona, `Quedó a cargo de ${cuenta.n}`);
  anotaNovedad(W, empresa, `${persona.n} ${persona.ap} queda a cargo de ${cuenta.n}.`, 'regla');
  return true;
}
const leManda = (W, empresa, persona) =>
  !!persona &&
  persona.job === empresa &&
  empresa !== 'igl' &&
  persona.pos !== 'Intendente' &&
  !(empresa !== 'gob' && parte(W, persona) && !W.pro.wk[empresa]); // sobre quién puede decidir quien dirige
function sobreGente(W, empresa, pedidos) {
  // lo que quien dirige decide sobre personas de su lugar
  const hechos = [],
    j = jefe(W, empresa),
    vistos = new Set();
  for (const orden of enLista(pedidos).slice(0, 4)) {
    const persona = orden && W.p.find(p => p.id === aNumero(orden.id));
    if (!leManda(W, empresa, persona) || persona === j || vistos.has(persona)) continue;
    vistos.add(persona);
    const nombre = `${persona.n} ${persona.ap}`,
      sueldo = persona.w;
    if (orden.k === 'sueldo' && aNumero(orden.x) && reSueldo(W, persona, aNumero(orden.x))) hechos.push([nombre, sueldo, persona.w, 'gsu']);
    else if (orden.k === 'despide' && !persona.fijo && !sinDespido(W, empresa) && empleadosDe(W, empresa).length > 1) {
      despide(W, empresa, persona);
      recuerda(W, persona, `Se quedó sin su trabajo en ${W.a[empresa].n}`);
      hechos.push([nombre, 1, 0, 'gde']);
    } else if (orden.k === 'encarga' && encarga(W, empresa, persona)) hechos.push([nombre, 0, 1, 'gen']);
  }
  return hechos;
}
