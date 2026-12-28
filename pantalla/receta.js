/* Economía Espejo · La receta de un pueblo: lo poco que hace falta para que nazca igual en otra computadora. Va en un archivo chico que se puede leer y cambiar a mano (docs/RECETA.md).
   No guarda lo que pasó jugando: para eso están los experimentos (repetir.js). */
'use strict';

const RECETA_VERSION = 1,
  RECETA_PESO = 1e5, // bytes: una receta ocupa mil o dos mil. Uno más grande, o es un experimento o no es de este juego
  RECETA_TEXTO = 600, // letras: las mismas que entran en la caja del punto de partida
  RECETA_ANOS = [2000, 2099]; // el pueblo es de esta época

// ───── cuándo nace ─────
const nacimientoDelDia = (fecha, semilla = 7) => {
    const [epoca, dia] = Motor.arranque(fecha);
    return { semilla, epoca, dia };
  }, // epoca y dia: desde cuándo hay que hacer andar el pueblo y qué día se empieza a jugar (Motor.arranque)
  nacimientoDe = W => ({ semilla: W.seed, epoca: W.ep, dia: W.par.d0 }),
  nacimientoPedido = () => interfaz.nac || nacimientoDelDia(new Date()); // el de la receta abierta o, si no hay, hoy
const DIA_EN_MS = 864e5,
  diaEnQueEmpieza = ({ epoca, dia }) => new Date(epoca + (dia - 1) * DIA_EN_MS).toISOString().slice(0, 10);
function leeElDia(texto) {
  // «2026-12-28» pasa a fecha; null si ese día no existe
  const partes = /^(\d{4})-(\d\d)-(\d\d)$/.exec(texto);
  if (!partes) return null;
  const [ano, mes, dia] = partes.slice(1).map(Number),
    fecha = new Date(ano, mes - 1, dia, 12);
  return fecha.getMonth() === mes - 1 && fecha.getDate() === dia && ano >= RECETA_ANOS[0] && ano <= RECETA_ANOS[1] ? fecha : null;
}

// ───── escribirla ─────
const escribeReceta = ({ texto, nacimiento, condiciones, lugar }) => ({
  juego: 'Economía Espejo',
  tipo: 'pueblo',
  version: RECETA_VERSION,
  texto: texto || '',
  semilla: nacimiento.semilla,
  empieza: diaEnQueEmpieza(nacimiento),
  arranca: Object.fromEntries(Object.entries(condiciones).filter(([, nivel]) => nivel)),
  lugar: Motor.lugar(lugar)
});

// ───── leerla ─────
const esUnaFicha = dato => !!dato && typeof dato === 'object' && !Array.isArray(dato),
  claveAjena = clave => (typeof clave === 'string' ? clave.slice(0, 40) : 'un dato que no se entiende');
const RECETA_DATOS = ['juego', 'tipo', 'version', 'texto', 'semilla', 'empieza', 'arranca', 'lugar'],
  RECETA_COSAS = 12; // las mismas que deja `Motor.lugar`
function numeroDeLaReceta(nombre, valor, desde, hasta, avisos) {
  // el número, llevado al límite si se pasa; undefined si no es un número
  if (typeof valor !== 'number') {
    avisos.push(`«${nombre}» tiene que ser un número, sin comillas`);
    return undefined;
  }
  const queda = Math.min(hasta, Math.max(desde, valor));
  if (queda !== valor) avisos.push(`«${nombre}» va de ${cifraEntera(desde)} a ${cifraEntera(hasta)}: queda en ${cifraEntera(queda)}`);
  return queda;
}
function leeCondiciones(pedidas, avisos) {
  const condiciones = {};
  if (pedidas === undefined) return condiciones;
  if (!esUnaFicha(pedidas)) avisos.push('«arranca» no se entiende');
  else
    for (const [clave, nivel] of Object.entries(pedidas))
      if (!Object.hasOwn(Motor.CONDS, clave)) avisos.push(`Empezar con «${claveAjena(clave)}»`);
      else if (nivel === 1 || nivel === 2) condiciones[clave] = nivel;
      else if (nivel !== 0) avisos.push(`«${clave}» puede ser 0, 1 o 2`);
  return condiciones;
}
function leePesos(pedido, avisos, { dato, catalogo, ajeno, ninguno }) {
  // cuántas veces lo común pesa cada cosa del catálogo
  const pesos = {};
  if (!esUnaFicha(pedido)) avisos.push(`«${dato}» no se entiende`);
  else
    for (const [clave, peso] of Object.entries(pedido))
      if (Object.hasOwn(catalogo, clave)) pesos[clave] = numeroDeLaReceta(clave, peso, 0, 10, avisos);
      else avisos.push(`${ajeno} «${claveAjena(clave)}»`);
  if (Object.keys(catalogo).every(clave => pesos[clave] === 0)) avisos.push(`${ninguno}: queda como un pueblo común`);
  return pesos;
}
const leeDeQueVive = (pedido, avisos) =>
    leePesos(pedido, avisos, { dato: 'vive', catalogo: Motor.RUBROS, ajeno: 'Vivir de', ninguno: 'Que no viva de nada' }),
  leeLasCasas = (pedido, avisos) =>
    leePesos(pedido, avisos, {
      dato: 'casas',
      catalogo: Motor.MANERAS_DE_CONSTRUIR,
      ajeno: 'Casas de la manera',
      ninguno: 'Que no haya casas de ninguna manera'
    });
function leeLoQueFalta(pedido, avisos) {
  if (!Array.isArray(pedido)) {
    avisos.push('«sin» tiene que ser una lista');
    return [];
  }
  const existe = papel => typeof papel === 'string' && Object.hasOwn(Motor.PAPEL, papel);
  for (const papel of pedido) if (!existe(papel)) avisos.push(`Que falte «${claveAjena(papel)}»`);
  return pedido.filter(existe);
}
function leeUnaCosa(cosa, avisos) {
  // null si no se entiende
  if (!esUnaFicha(cosa) || typeof cosa.c !== 'string' || typeof cosa.x !== 'number') return null;
  const { c: nombre, desde = 0, hasta = 130, x, da } = cosa,
    corto = claveAjena(nombre);
  return {
    c: nombre,
    desde: numeroDeLaReceta(`desde, en ${corto}`, desde, 0, 130, avisos),
    hasta: numeroDeLaReceta(`hasta, en ${corto}`, hasta, 0, 130, avisos),
    x: numeroDeLaReceta(`x, en ${corto}`, x, 0, 100, avisos),
    ...(da === 'internet' ? { da } : {})
  };
}
function leeCosas(pedido, avisos) {
  const cosas = Array.isArray(pedido) ? pedido.slice(0, RECETA_COSAS).map(cosa => leeUnaCosa(cosa, avisos)) : [null];
  if (cosas.includes(null) || pedido.length > RECETA_COSAS) avisos.push('Alguna de las cosas que tiene la gente');
  return cosas.filter(Boolean);
}
const LEE_DEL_LUGAR = {
  gente: (pedido, avisos) => numeroDeLaReceta('gente', pedido, Motor.GENTE0, 1000, avisos),
  vive: leeDeQueVive,
  casas: leeLasCasas,
  parejo: (pedido, avisos) => numeroDeLaReceta('parejo', pedido, 0, 100, avisos),
  sin: leeLoQueFalta,
  cosas: leeCosas
}; // un dato nuevo del lugar se suma acá y en `Motor.lugar`
function leeElLugar(pedido, avisos) {
  const ficha = {};
  for (const [clave, valor] of Object.entries(pedido))
    if (Object.hasOwn(LEE_DEL_LUGAR, clave)) ficha[clave] = LEE_DEL_LUGAR[clave](valor, avisos);
    else avisos.push(`«${claveAjena(clave)}», que no es un dato del lugar`);
  return Motor.lugar(ficha);
}
function leeReceta(texto) {
  // Devuelve la receta revisada o, en palabras, por qué no se puede. Del archivo pasa solo lo que está escrito acá: lo demás ni se mira
  let archivo;
  try {
    archivo = JSON.parse(texto);
  } catch (error) {
    return 'Ese archivo no se puede leer. Si lo cambiaste a mano, fijate que no sobre ni falte una coma, unas comillas o una llave.';
  }
  if (!esUnaFicha(archivo) || archivo.juego !== 'Economía Espejo') return 'Ese archivo no es un pueblo de este juego.';
  if (archivo.tipo !== 'pueblo') return 'Ese archivo no es un pueblo. Si es un experimento, abrilo con «Abrir un experimento desde un archivo».';
  if (archivo.version !== RECETA_VERSION) return 'Ese pueblo se guardó con otra versión del juego.';
  if (!Number.isInteger(archivo.semilla) || archivo.semilla < 1 || archivo.semilla > 2147483646)
    return 'La semilla del pueblo tiene que ser un número entero, de 1 en adelante.';
  const fecha = leeElDia(archivo.empieza);
  if (!fecha) return `El día en que empieza tiene que ser una fecha como 2026-12-28, entre ${RECETA_ANOS.join(' y ')}.`;
  if (!esUnaFicha(archivo.lugar)) return 'Al archivo le falta cómo es el lugar.';
  const avisos = [],
    condiciones = leeCondiciones(archivo.arranca, avisos),
    lugar = leeElLugar(archivo.lugar, avisos);
  for (const clave of Object.keys(archivo)) if (!RECETA_DATOS.includes(clave)) avisos.push(`«${claveAjena(clave)}», que no es un dato del pueblo`);
  return {
    texto: typeof archivo.texto === 'string' ? archivo.texto.slice(0, RECETA_TEXTO) : '',
    nacimiento: nacimientoDelDia(fecha, archivo.semilla),
    condiciones,
    lugar,
    avisos: avisos.slice(0, 8)
  };
}

// ───── en pantalla ─────
function textoDelPueblo() {
  // lo que se escribió en la caja, si es de donde salió este pueblo
  const leido = interfaz.lee;
  return leido && claveDelPueblo(leido.pp, leido.L, nacimientoPedido()) === claveDelPueblo(A.par.n, A.lug, nacimientoDe(A)) ? leido.txt : '';
}
let recetaQueNoSeAbrio = ''; // por qué no se pudo abrir el último archivo: queda en el panel hasta abrir otro o escribir
function htmlReceta() {
  if (!interfaz.ini)
    return '<div class="act"><button class="lk" data-receta="guarda">Guardar este pueblo en un archivo</button></div><p class="mut">Guarda cómo empezó, no lo que pasó después.</p>';
  const deDonde = interfaz.nac
    ? `<p class="mut">Se abrió desde un archivo. Empieza el ${fechaLarga(diaEnQueEmpieza(interfaz.nac))}.</p>`
    : '';
  return `${deDonde}<div class="act"><button class="lk" data-receta="guarda"${seEstaArmando() ? ' disabled' : ''}>Guardar este pueblo en un archivo</button><button class="lk" data-receta="abre"${estadoIA.est ? ' disabled' : ''}>Abrir un pueblo desde un archivo</button></div>${recetaQueNoSeAbrio ? `<p role="alert">${escapaHtml(recetaQueNoSeAbrio)}</p>` : ''}`;
}
const fechaLarga = dia => leeElDia(dia).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' });
function guardaReceta() {
  const receta = escribeReceta({ texto: textoDelPueblo(), nacimiento: nacimientoDe(A), condiciones: A.par.n, lugar: A.lug });
  return baja(`pueblo-${receta.semilla}-${receta.empieza}.json`, JSON.stringify(receta, null, 2) + '\n', 'application/json', 'Pueblo guardado.');
}
function ponReceta({ texto, nacimiento, condiciones, lugar, avisos }) {
  interfaz.nac = nacimiento;
  interfaz.lee = { txt: texto, no: avisos, duda: [], pp: condiciones, L: lugar, solo: soloCambiaLaGenteNueva(lugar) };
  ponLugar(lugar, condiciones);
}
function muestraPorQueNoSeAbrio() {
  // sin perder lo que se estaba escribiendo en la caja
  const caja = $('ialug'),
    escrito = caja ? caja.value : '';
  dibujaFicha();
  if (caja) $('ialug').value = escrito;
}
async function abreReceta(archivo) {
  if (!archivo) return;
  const receta = archivo.size > RECETA_PESO ? 'Ese archivo es demasiado grande para ser un pueblo. Si es un experimento, abrilo con «Abrir un experimento desde un archivo».' : leeReceta(await archivo.text());
  if (!interfaz.ini || estadoIA.est) return; // mientras se leía el archivo pudo haber empezado a jugar
  estadoIA.err = '';
  recetaQueNoSeAbrio = typeof receta === 'string' ? receta : '';
  if (recetaQueNoSeAbrio) muestraPorQueNoSeAbrio();
  else ponReceta(receta);
}
function tocaReceta(datos) {
  // devuelve true si el botón era de la receta
  if (datos.receta === 'guarda') guardaReceta();
  else if (datos.receta === 'abre') eligeUnArchivo(abreReceta);
  else return false;
  return true;
}
