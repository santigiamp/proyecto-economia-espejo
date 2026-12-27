/* Economía Espejo · Lo que quien juega le hace hacer a alguien con su plata: invertir, ahorrar, pedir un crédito, pagar lo que debe.
   Se hace hasta donde alcanza la plata o presta el banco. Cada función devuelve cuánto se movió de verdad y deja anotado qué pasó. */
'use strict';

const enPesosEnteros = x => '$' + plataAbreviada(Math.round(x)),
  corto = (x, y) => (y < x * 0.98 ? ` Se buscaba llegar a ${enPesosEnteros(x)}.` : '');
function consigue(W, id, x, como) {
  // junta la plata: de lo propio o con un crédito
  const cuenta = W.a[id];
  if (!(x > 0) || cuenta.shut) return 0;
  if (como === 'cred') {
    const y = pideAlBanco(W, id, x);
    return y < 20 ? 0 : y;
  }
  if (cuenta.k === 'hogar' && cuenta.dep < x && cuenta.cash) guardaBilletesEnCasa(W, id, cuenta.dep - x);
  return Math.min(x, cuenta.dep) < 20 ? 0 : Math.min(x, cuenta.dep);
}
const deDonde = (W, id, como) => (como === 'cred' ? `con un crédito del ${W.a[W.a[id].bank].n}` : 'con plata propia');
const rinde = firma => (firma === PAPEL.fabrica ? 0 : 0.3) + (CONSTRUCTORAS.includes(firma) ? 0 : 0.2) + 0.2; // qué parte de lo que recibe gasta «grow»
function amplia(W, firma, x, como) {
  // máquinas, obras y una persona más
  const cuenta = W.a[firma];
  if (cuenta.k !== 'empresa' || cuenta.shut) return 0;
  const y = consigue(W, firma, x, como);
  if (!y) return 0;
  const cajaAntes = cuenta.dep,
    maqAntes = cuenta.maq;
  inviertePlataNueva(W, firma, y / rinde(firma));
  const z = cajaAntes - cuenta.dep;
  anotaNovedad(
    W,
    firma,
    `${cuenta.n} puso ${enPesosEnteros(z)} para ampliarse, ${deDonde(W, firma, como)}. Con sus máquinas ahora puede hacer ${Math.round((cuenta.maq / maqAntes - 1) * 100)}% más, y busca a una persona.${corto(x, z)}`,
    'bien'
  );
  return z;
}
function socio(W, casa, firma, x, como) {
  // una casa pone plata en una empresa y se queda con una parte
  const dueños = W.own[firma],
    cuenta = W.a[firma];
  if (!dueños || cuenta.shut || cuenta.k !== 'empresa' || W.pro.reg !== 'priv' || W.pro.wk[firma]) return 0;
  const valorFirma = valorDeEmpresa(W, firma),
    z = consigue(W, casa, x, como);
  if (!z) return 0;
  const y = pagaA(W, casa, firma, z, 'Compra de acciones', 'ampliación de ' + cuenta.n),
    parte = y / (valorFirma + y);
  for (const dueño in dueños) dueños[dueño] *= 1 - parte;
  dueños[casa] = (dueños[casa] || 0) + parte;
  inviertePlataNueva(W, firma, Math.min(y, cuenta.dep) / rinde(firma));
  if (cotizaEnBolsa(W, firma)) W.bol.p[firma] += y;
  armaElDirectorio(W, firma);
  anotaNovedad(
    W,
    casa,
    `${W.a[casa].n} puso ${enPesosEnteros(y)} en ${cuenta.n}, ${deDonde(W, casa, como)}, y se quedó con ${(parte * 100).toFixed(1).replace('.', ',')}%. La empresa usa esa plata para ampliarse.${corto(x, y)}`,
    'bien'
  );
  return y;
}
function presta(W, id, x) {
  const y = consigue(W, id, x, 'cred');
  if (y)
    anotaNovedad(
      W,
      id,
      `El ${W.a[W.a[id].bank].n} le prestó ${enPesosEnteros(y)} a ${W.a[id].n}. Lo devuelve de a poco, con intereses.${corto(x, y)}`,
      'regla'
    );
  return y;
}
const debe = cuenta => (cuenta.card || 0) + (cuenta.loan || 0) + (cuenta.hipo || 0);
function cancela(W, id, x) {
  const cuenta = W.a[id];
  let y = 0;
  for (const clase of ['card', 'loan', 'hipo']) if (cuenta[clase] > 0) y += devuelveCredito(W, id, x - y, clase);
  if (y < 1) return 0;
  anotaNovedad(
    W,
    id,
    `${cuenta.n} pagó ${enPesosEnteros(y)} de lo que debía. ${debe(cuenta) > 1 ? `Le queda una deuda de ${enPesosEnteros(debe(cuenta))}` : 'Ya no debe nada'}.`,
    'bien'
  );
  return y;
}
function ahorra(W, casa, x, meses) {
  // todos los meses aparta esa plata antes de gastar; primero come y paga las cuentas
  const cuenta = W.a[casa];
  if (!(x > 0)) {
    const tenia = !!cuenta.meta;
    delete cuenta.meta;
    if (tenia) anotaNovedad(W, casa, `${cuenta.n} vuelve a gastar según su criterio.`, 'regla');
    return tenia;
  }
  cuenta.meta = { x, d: W.day, h: W.day + Math.round(meses * 30.4) };
  anotaNovedad(
    W,
    casa,
    `${cuenta.n} va a apartar ${enPesosEnteros(x)} por mes durante ${meses} ${meses > 1 ? 'meses' : 'mes'}. Primero come y paga las cuentas.`,
    'regla'
  );
  return true;
}
const conMeta = (W, cuenta) => (cuenta.meta && W.day < cuenta.meta.h ? cuenta.meta : null);
function mudaPlata(W, casa, x, destino) {
  // cambia dónde tiene lo ahorrado: dólares, efectivo o banco
  const cuenta = W.a[casa];
  if (!(x > 0)) return 0;
  let y = 0,
    hizo = '';
  if (destino === 'usd') {
    if (W.r.tru) return 0;
    if (cuenta.dep < x && cuenta.cash) guardaBilletesEnCasa(W, casa, cuenta.dep - x);
    y = Math.min(x, cupoDeDolares(W, casa, x), cuenta.dep / (1 + W.r.rec / 100));
    if (y < 1) return 0;
    compraDolaresParaAhorrar(W, casa, y);
    if (cuenta.cq !== undefined) cuenta.cq = Math.max(0, cuenta.cq - y / W.tc);
    if (W.r.rec) cobraImpuesto(W, casa, Math.min((y * W.r.rec) / 100, cuenta.dep), 'Recargo al dólar');
    hizo = 'pasó a dólares';
  } // el mismo cupo y el mismo recargo que para cualquiera
  else if (destino === 'cash') {
    if (W.r.tru || W.r.cor || W.a[cuenta.bank].seco) return 0;
    const antes = cuenta.cash || 0;
    guardaBilletesEnCasa(W, casa, x);
    y = (cuenta.cash || 0) - antes;
    hizo = 'sacó del banco y guardó en la casa';
  } else {
    y = Math.min(x, (cuenta.cash || 0) + cuenta.usd * W.tc);
    const billetes = Math.min(y, cuenta.cash || 0);
    if (billetes > 0) guardaBilletesEnCasa(W, casa, -billetes);
    if (y - billetes > 1) compraDolaresParaAhorrar(W, casa, -(y - billetes));
    hizo = 'pasó al banco';
  }
  if (y < 1) return 0;
  anotaNovedad(W, casa, `${cuenta.n} ${hizo} ${enPesosEnteros(y)}.${corto(x, y)}`, 'regla');
  return y;
}
// ───────── trabajo ─────────
const suelto = persona => !persona.fijo && persona.job !== 'igl' && persona.pos !== 'Intendente';
function renuncia(W, persona) {
  if (!persona.job || !suelto(persona)) return false;
  const empresa = persona.job;
  dejaElPuesto(W, persona, 'Busca trabajo');
  recuerda(W, persona, `Renunció a su trabajo en ${W.a[empresa].n}`);
  anotaNovedad(W, persona.h, `${persona.n} ${persona.ap} renunció a su trabajo en ${W.a[empresa].n} y busca otro.`, 'regla');
  return true;
}
function buscar(W, persona, sale) {
  // salir a buscar trabajo, o dejar de buscarlo
  if (persona.job || !suelto(persona) || persona.age < 18 || (sale ? persona.t === 'activo' : persona.t !== 'activo')) return false;
  persona.t = sale ? 'activo' : 'inactivo';
  persona.pos = sale ? 'Busca trabajo' : 'En casa';
  persona.un = 0;
  anotaNovedad(W, persona.h, `${persona.n} ${persona.ap} ${sale ? 'sale a buscar trabajo' : 'dejó de buscar trabajo'}.`, 'regla');
  return true;
}
// ───────── empresas ─────────
const POLIT = {
  invertir: 'poner en máquinas lo que sobra',
  caja: 'cuidar la caja: no repartir ni contratar',
  normal: 'repartir la ganancia entre los dueños'
};
function encamina(W, firma, plan, meses) {
  const cuenta = W.a[firma];
  if (cuenta.k !== 'empresa' || cuenta.shut || !POLIT[plan]) return false;
  cuenta.enca = { p: plan, h: W.day + Math.round(meses * 30.4) };
  cuenta.pol = plan;
  anotaNovedad(W, firma, `${cuenta.n} va a ${POLIT[plan]} durante ${meses} ${meses > 1 ? 'meses' : 'mes'}.`, 'regla');
  return true;
}
function daGanancia(W, firma, x) {
  // ganancias a los dueños, ahora; lo que se va afuera respeta el cupo de dólares y la parte que se puede girar
  const cuenta = W.a[firma],
    dueños = W.own[firma];
  if (cuenta.k !== 'empresa' || cuenta.shut || !dueños) return 0;
  const reparte = Math.min(x, cuenta.dep - (cuenta.iva || 0));
  if (reparte < 5) return 0;
  let y = 0;
  for (const dueño in dueños) {
    let z = reparte * dueños[dueño];
    if (dueño === 'ext') z = (dolaresDisponibles(W, z) * reglaPara(W, 'cue', firma)) / 100;
    y += pagaA(W, firma, dueño, z, 'Dividendos');
  }
  if (y < 1) return 0;
  anotaNovedad(W, firma, `${cuenta.n} repartió ${enPesosEnteros(y)} entre sus dueños.${corto(x, y)}`, 'regla');
  return y;
}
// ───────── acciones de empresas que cotizan ─────────
function compraAcc(W, casa, firma, x) {
  // les compra a quienes no esperan mucho más que el precio de hoy; pedir de golpe lo hace subir
  if (!cotizaEnBolsa(W, firma) || W.pro.reg !== 'priv') return 0;
  const B = W.bol,
    dueños = W.own[firma],
    precio = B.p[firma] * 1.03;
  let resto = Math.min(x, W.a[casa].dep),
    y = 0;
  for (const [dueño, parte] of Object.entries(dueños).sort((a, b) => b[1] - a[1])) {
    if (resto < 1) break;
    if (dueño === casa || dueño === 'h19') continue;
    const gana = W.a[dueño].k === 'hogar' ? (valorParaElHogar(W, dueño, firma) <= precio ? 0.3 : 0) : 0.1,
      z = Math.min(resto, parte * gana * precio);
    if (z < 1) continue;
    const pago = pagaA(W, casa, dueño, z, 'Compra de acciones', W.a[firma].n);
    dueños[dueño] -= pago / precio;
    if (dueños[dueño] < 1e-6) delete dueños[dueño];
    dueños[casa] = (dueños[casa] || 0) + pago / precio;
    resto -= pago;
    y += pago;
  }
  if (y < 1) return 0;
  emparejaPartes(W, firma);
  B.p[firma] = precio;
  armaElDirectorio(W, firma);
  anotaNovedad(W, casa, `${W.a[casa].n} compró ${enPesosEnteros(y)} en acciones de ${W.a[firma].n}.${corto(x, y)}`, 'regla');
  return y;
}
function vendeAcc(W, casa, firma, x) {
  // se las ofrece a quien las vea baratas; vender de golpe hace bajar el precio
  const B = W.bol,
    dueños = W.own[firma];
  if (!cotizaEnBolsa(W, firma) || W.pro.reg !== 'priv' || !(dueños[casa] > 0)) return 0;
  const precio = B.p[firma] * 0.97,
    parte = Math.min(dueños[casa], x / precio);
  let y = 0;
  const vendida = colocaAcciones(W, firma, parte, precio, (comprador, z) => {
    if (comprador === casa) return 0;
    const pago = pagaA(W, comprador, casa, z, 'Compra de acciones', W.a[firma].n);
    y += pago;
    return pago;
  });
  if (y < 1) return 0;
  dueños[casa] -= vendida;
  if (dueños[casa] < 1e-6) delete dueños[casa];
  emparejaPartes(W, firma);
  B.p[firma] = precio;
  armaElDirectorio(W, firma);
  anotaNovedad(
    W,
    casa,
    `${W.a[casa].n} vendió ${enPesosEnteros(y)} en acciones de ${W.a[firma].n}.${corto(Math.min(x, parte * precio), y)}`,
    'regla'
  );
  return y;
}
// ───────── bancos, Estado y parroquia ─────────
function perdona(W, id, x) {
  // la pérdida es del banco
  const cuenta = W.a[id],
    banco = W.a[cuenta.bank];
  let y = 0;
  for (const clase of ['card', 'loan', 'hipo']) {
    const z = Math.min(cuenta[clase] || 0, x - y);
    if (z > 0) {
      cuenta[clase] -= z;
      cuenta.cum += z;
      banco.loans -= z;
      banco.cum -= z;
      y += z;
    }
  }
  if (y < 1) return 0;
  anotaNovedad(W, cuenta.bank, `El ${banco.n} le perdonó ${enPesosEnteros(y)} de deuda a ${cuenta.n}. La pérdida es del banco.`, 'regla');
  return y;
}
function ayuda(W, quien, paraQuien, x) {
  // el Estado o la parroquia le dan plata a alguien
  const recibe = W.a[paraQuien];
  if (!recibe || recibe.shut || !(x > 0)) return 0;
  const y =
    quien === 'gob'
      ? pagaElEstado(W, paraQuien, x, recibe.k === 'hogar' ? 'Ayuda del Estado' : 'Subsidio del Estado')
      : pagaA(W, quien, paraQuien, Math.min(x, W.a[quien].dep), 'Ayuda de la parroquia');
  if (y < 1) return 0;
  anotaNovedad(
    W,
    quien,
    `${quien === 'gob' ? 'El Estado' : 'La parroquia'} le dio ${enPesosEnteros(y)} a ${recibe.n}.${corto(x, y)}`,
    'regla'
  );
  return y;
}
function donar(W, casa, x) {
  if (casa === 'h19') return 0;
  const y = pagaA(W, casa, 'igl', Math.min(x, W.a[casa].dep), 'Donativo a la iglesia');
  if (y < 1) return 0;
  W.cons += y;
  anotaNovedad(W, casa, `${W.a[casa].n} donó ${enPesosEnteros(y)} a la parroquia.${corto(x, y)}`, 'regla');
  return y;
}
