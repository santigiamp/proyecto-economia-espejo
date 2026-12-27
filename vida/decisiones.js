/* Economía Espejo · Lo que decide cada persona. Su casa hace lo que resulta de todos los que viven ahí, y las cuentas las hace el motor. */
'use strict';

// ───────── lo que decide cada persona ─────────
const caracter = (W, persona) => (persona.fi ? Ficha.frases(W, persona).slice(0, 4) : []); // lo más marcado de cada uno (ficha.js), corrido por la cultura en que vive
// lo que el carácter de los dos pone en el trato por el sueldo: [de quién, qué rasgo, puntos, clave]
const RASGOS_DEL_TRATO = [
  ['suyo', 'dice todo lo que piensa', 7, 'pide'],
  ['suyo', 'habla poco', -7, 'calla'],
  ['del jefe', 'cuida cada peso', -7, 'cuida'],
  ['del jefe', 'gasta sin pensarlo mucho', 5, 'suelta'],
  ['del jefe', 'se ocupa de los demás', 6, 'atiende'],
  ['del jefe', 'mira primero por su casa', -6, 'mira']
];
const RASGOS_DE_QUIEN_DIRIGE = { 'cuida cada peso': -0.2, 'se ocupa de los demás': 0.15, 'mira primero por su casa': -0.1 };
function razonesDelTrato(W, persona, jefe) {
  const rasgos = { suyo: caracter(W, persona), 'del jefe': caracter(W, jefe) };
  return RASGOS_DEL_TRATO.filter(([deQuien, rasgo]) => rasgos[deQuien].includes(rasgo)).map(([, , puntos, clave]) => [puntos, clave]);
}
function razonesDeQuienDirige(W, jefe) {
  const suyos = caracter(W, jefe);
  return Object.keys(RASGOS_DE_QUIEN_DIRIGE)
    .filter(rasgo => suyos.includes(rasgo))
    .map(rasgo => RASGOS_DE_QUIEN_DIRIGE[rasgo]);
}
const opina = persona => persona.age >= 6,
  peso = persona => (persona.age >= 18 ? 1 : persona.age >= 13 ? 0.35 : 0.1); // cuánto pesa cada uno en lo que hace su casa
function decidenP(W, decisiones, ley) {
  // cada persona decide; su casa hace lo que resulta de todos los que viven ahí
  const laLey = (W.nor || []).find(l => l.id === ley),
    porCasa = {},
    gastoAntes = {},
    decididos = [];
  for (const dicho of enLista(decisiones)) {
    const persona = dicho && W.p.find(p => p.id === aNumero(dicho.id));
    if (!persona || !opina(persona) || decididos.some(x => x.p === persona)) continue;
    const decidido = decideLaPersona(W, persona, dicho, laLey, gastoAntes);
    (porCasa[persona.h] = porCasa[persona.h] || []).push([persona, decidido.q]);
    decididos.push(decidido);
  }
  const porHogar = {};
  for (const casa in porCasa) {
    const resumen = decideLaCasa(W, casa, porCasa[casa], { ley, laLey });
    porHogar[casa] = resumen.cambios;
    if (casa in gastoAntes) {
      const gastoAhora = gastaTot(W.a[casa], gastoDe(W, W.a[casa]));
      if (Math.abs(gastoAhora - gastoAntes[casa]) >= 0.5) porHogar[casa].push(['Cuánto gasta', gastoAntes[casa], gastoAhora, 'gto']);
    }
    if (resumen.deuda) pagaLaDeudaDeLaCasa(W, casa, resumen.deuda, porHogar[casa], decididos);
  }
  for (const z of decididos.reverse())
    deja(W, { d: W.day, id: z.p.h, w: z.p.id, x: z.x, h: z.q, c: z.c, ...(z.u ? { z: z.u } : {}), ...noSabe(z.d, z.F) });
  if (hechoHoy(W)) vanYa(W, Object.keys(porCasa));
  return porHogar;
}
function decideLaPersona(W, persona, dicho, laLey, gastoAntes) {
  // lo que una persona dijo: queda anotado en ella y se devuelve lo que quiere cambiar en su casa
  const fallos = enLista(dicho.f).slice(),
    cambios = [],
    leToca = laLey && alcanza(W, laLey, persona.h);
  pideMoverPalancas(W, persona, dicho, cambios, fallos);
  const nuevo = cambiaSuCriterio(W, persona, dicho, cambios, gastoAntes);
  eligeSusCompras(W, persona, dicho, cambios, fallos);
  const reclamos = anotaSusReclamos(W, persona, dicho);
  quierePagarDeuda(W, persona, dicho, cambios);
  const cumple =
    leToca && persona.age >= 13 && Number.isFinite(aNumero(dicho.cumple))
      ? persona.fijo
        ? 100
        : acotaEntre(aNumero(dicho.cumple), 0, 100)
      : undefined;
  if (cumple !== undefined) (laLey.cp = laLey.cp || {})[persona.id] = cumple;
  const x = String(dicho.dice || '').slice(0, 400);
  persona.dj = [{ d: W.day, x, l: laLey ? laLey.tit : '', c: cumple }, ...(persona.dj || [])].slice(0, 5);
  if (dicho.oy) persona.oy = dicho.oy;
  cita(W, persona, dicho.vuelve);
  if (planea(W, persona, dicho.plan) === false) fallos.push(`${(PLANES[dicho.plan.k] || ['su proyecto'])[0]}: hoy no puede`);
  let otras = [...reclamos, ...suRato(W, persona, dicho), ...porElHecho(W, persona, dicho, fallos)];
  if (!otras.length) otras = null;
  if (aNumero(dicho.pide) > 0 && persona.w) {
    const aumento = pideAumento(W, persona, aNumero(dicho.pide));
    if (aumento)
      (otras = otras || []).push(
        aumento.x
          ? `Pidió un aumento y ${aumento.j.n} le dio ${Math.max(1, Math.round(aumento.x))}%`
          : `Pidió un aumento y ${aumento.j.n} le dijo que no: ${aumento.q}`
      );
  }
  if (nuevo) (otras = otras || []).push('Dijo con qué criterio gasta');
  return { p: persona, x, q: cambios, c: cumple, u: otras, d: dicho, F: fallos };
}
function pideMoverPalancas(W, persona, dicho, cambios, fallos) {
  const palancas = propias(W, persona.h);
  for (const pide of enLista(dicho.reg).slice(0, 3)) {
    const palanca = pide && palancas.find(l => l.id === pide.id && l.u !== 'on'),
      x = pide && aNumero(pide.x);
    if (!palanca || !Number.isFinite(x) || cambios.some(z => z[3] === palanca.id)) continue;
    const antes = reglaPara(W, palanca.id, persona.h),
      quedo = acotaEntre(palanca.u === '$' ? x / PESO : x, palanca.min, palanca.max);
    tope(fallos, palanca, x, quedo);
    if (Math.abs(quedo - antes) > 1e-6) cambios.push([palanca.l, antes, quedo, palanca.id]);
  }
}
function cambiaSuCriterio(W, persona, dicho, cambios, gastoAntes) {
  // devuelve 1 si dijo por primera vez con qué criterio gasta y eso no le cambia el gasto
  const criterio = tieneCri(persona) ? limpiaGasto(W, persona.h, dicho.gasto) : null;
  if (criterio) {
    const cuenta = W.a[persona.h],
      sinCriterio = !persona.cri,
      antesSuyo = gastaTot(cuenta, gastaP(W, cuenta, persona));
    if (!(persona.h in gastoAntes)) gastoAntes[persona.h] = gastaTot(cuenta, gastoDe(W, cuenta));
    persona.cri = criterio;
    W.cri = 1;
    const ahoraSuyo = gastaTot(cuenta, gastaP(W, cuenta, persona));
    if (Math.abs(ahoraSuyo - antesSuyo) >= 0.5) cambios.push(['Cuánto gasta', antesSuyo, ahoraSuyo, 'gto']);
    else if (sinCriterio) return 1;
  }
  return 0;
}
function eligeSusCompras(W, persona, dicho, cambios, fallos) {
  for (const pide of enLista(dicho.compra).slice(0, 4)) {
    const rubro = pide && pide.id,
      x = pide && aNumero(pide.x);
    if (!ELIGE.includes(rubro) || !W.a[rubro] || !Number.isFinite(x) || persona.age < 13 || cambios.some(z => z[3] === 'va:' + rubro))
      continue;
    const antes = consumoElegido(W, persona.h, rubro) * 100,
      quedo = acotaEntre(x, rubro === PAPEL.super ? 60 : 0, 200);
    if (Math.abs(quedo - x) > 1)
      fallos.push(
        rubro === PAPEL.super && quedo > x
          ? 'comprar tan poco en el súper: en la casa hay que comer'
          : `comprar tanto en ${W.a[rubro].n}: se pudo hasta el doble de siempre`
      );
    if (Math.abs(quedo - antes) >= 1) cambios.push([`Compras en ${W.a[rubro].n}`, antes, quedo, 'va:' + rubro]);
  }
}
function anotaSusReclamos(W, persona, dicho) {
  const reclamos = [];
  for (const pide of enLista(dicho.reclamo).slice(0, 2)) {
    const firma = pide && pide.id;
    if (!firmas(W).includes(firma) || persona.age < 13 || persona.job === firma || !pide.x) continue;
    const x = String(pide.x).slice(0, 140);
    (W.a[firma].qj = W.a[firma].qj || []).unshift({ d: W.day, w: persona.id, h: persona.h, x });
    W.a[firma].qj.length = Math.min(W.a[firma].qj.length, 40);
    reclamos.push(`Le reclamó a ${W.a[firma].n}: «${x}»`);
  }
  return reclamos;
}
function quierePagarDeuda(W, persona, dicho, cambios) {
  const paga = acotaEntre(aNumero(dicho.paga) || 0, 0, 100),
    deudaAntes = mide(W, persona.h, 'deuda');
  if (persona.age >= 18 && paga && deudaAntes > 0.5) cambios.push(['Deuda con el banco', deudaAntes, deudaAntes * (1 - paga / 100), 'deu']);
}
function decideLaCasa(W, casa, integrantes, leyes) {
  // lo que hace la casa: el promedio de lo que quiere cada uno, según cuánto pesa
  const { ley, laLey } = leyes;
  const miembros = deCasa(W, casa).filter(p => opina(p)),
    pesoTotal = sumaDe(miembros.map(peso)),
    movidas = {},
    reglas = [];
  for (const [persona, cambios] of integrantes)
    for (const z of cambios) (movidas[z[3]] = movidas[z[3]] || [z[1], 0])[1] += ((z[2] - z[1]) * peso(persona)) / pesoTotal;
  const deuda = movidas.deu,
    compras = [];
  delete movidas.deu;
  delete movidas.gto;
  for (const id in movidas)
    if (id.startsWith('va:')) {
      const rubro = id.slice(3),
        quedo = Math.round(movidas[id][0] + movidas[id][1]),
        cuenta = W.a[casa];
      if (Math.abs(quedo - movidas[id][0]) >= 1) {
        (cuenta.va = cuenta.va || {})[rubro] = quedo / 100;
        compras.push([`Compras en ${W.a[rubro].n}`, movidas[id][0], quedo, id]);
      }
      delete movidas[id];
    }
  for (const id in movidas) {
    const quedo = Math.round((movidas[id][0] + movidas[id][1]) * 10) / 10;
    if (quedo !== movidas[id][0]) reglas.push([id, quedo]);
  }
  const enSuUnidad = (id, valor) => (LISTA_DE_PALANCAS.find(l => l.id === id).u === '$' ? valor * PESO : valor),
    pedido = { reg: reglas.map(([id, valor]) => ({ id, x: enSuUnidad(id, valor) })), ley };
  if (laLey && laLey.cp && alcanza(W, laLey, casa)) {
    const votaron = miembros.filter(p => laLey.cp[p.id] !== undefined);
    if (votaron.length) pedido.cumple = Math.round(sumaDe(votaron.map(p => peso(p) * laLey.cp[p.id])) / sumaDe(votaron.map(peso)));
  }
  const cambios = decide(W, casa, pedido, true);
  cambios.push(...compras);
  return { cambios, deuda };
}
function pagaLaDeudaDeLaCasa(W, casa, deuda, cambios, decididos) {
  const cuenta = W.a[casa],
    deudaAntes = mide(W, casa, 'deuda');
  let x = Math.min(-deuda[1], cuenta.dep - (cuenta.fijo || 0));
  for (const clase of ['card', 'loan', 'hipo']) if (x > 0) x -= devuelveCredito(W, casa, x, clase);
  const deudaAhora = mide(W, casa, 'deuda');
  if (deudaAntes - deudaAhora > 0.5) cambios.push(['Deuda con el banco', deudaAntes, deudaAhora, 'deu']);
  if (deudaAntes - deudaAhora < -deuda[1] - 1)
    for (const z of decididos)
      if (z.p.h === casa && z.q.some(y => y[3] === 'deu'))
        z.F.push(`pagar ${plataAbreviada(-deuda[1])} de deuda: a la casa le alcanzó para ${plataAbreviada(deudaAntes - deudaAhora)}`);
}
