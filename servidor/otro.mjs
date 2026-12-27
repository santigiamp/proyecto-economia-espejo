/* Economía Espejo · Proveedor: cualquier otro que entienda el formato de chat que comparten casi todos (POST …/chat/completions).
   Sirve para servicios de internet y para modelos que corren en la propia computadora (Ollama, LM Studio). Se configura en el .env: IA_URL, IA_CLAVE, IA_MODELO, IA_MODELO_LIVIANO, IA_PRECIO e IA_PRECIO_LIVIANO. */
import http from 'node:http';
import https from 'node:https';

const espera = milisegundos => new Promise(sigue => setTimeout(sigue, milisegundos)),
  DE_ACA = /^(localhost|127\.\d+\.\d+\.\d+|\[::1\])$/;
const precio = texto => {
  const lista = String(texto || '')
    .split(/[;,\s]+/)
    .filter(Boolean)
    .map(Number);
  return lista.length === 2 && lista.every(x => x >= 0) ? lista : null;
}; // «2.5, 10»: dólares por millón de tokens, lo que lee y lo que escribe
const codigo = estado =>
  estado === 401 || estado === 403
    ? 'clave_mala'
    : estado === 402
      ? 'sin_saldo'
      : estado === 429
        ? 'muchas'
        : estado === 503 || estado === 529
          ? 'ocupado'
          : 'api';

function direccionBase(url) {
  try {
    const base = new URL(String(url || '').replace(/\/*$/, '/'));
    return /^https?:$/.test(base.protocol) ? base : null;
  } catch {
    return null;
  }
}
function modelosDe(env, gratis) {
  const id = env.IA_MODELO || '',
    chico = env.IA_MODELO_LIVIANO || '';
  return [
    { k: 'comun', id, n: id, p: precio(env.IA_PRECIO) || gratis },
    ...(chico && chico !== id ? [{ k: 'liviano', id: chico, n: chico, p: precio(env.IA_PRECIO_LIVIANO) || gratis }] : [])
  ];
}
// ajustes: lo que sale del .env y vale para todas las consultas
function revisaAjustes({ env, base, aca, modelos }) {
  // una clave no viaja sin cifrar, y sin precio el tope no puede frenar nada
  if (!base || !env.IA_MODELO) throw { code: 'sin_clave' };
  if (base.protocol === 'http:' && !aca && env.IA_CLAVE) throw { code: 'sin_https' };
  if (modelos.some(m => !m.p)) throw { code: 'sin_precio' };
}
function cuestaEn(modelos, clave, lee, esc) {
  const porMillon = modelos.find(m => m.k === clave).p || [0, 0];
  return (lee * porMillon[0] + esc * porMillon[1]) / 1e6;
}
function datosDe(partes) {
  try {
    return JSON.parse(Buffer.concat(partes).toString('utf8'));
  } catch {
    return null; // no mandó datos
  }
}
function manda({ env, base }, metodo, ruta, datos, corta, plazo) {
  return new Promise((resuelve, rechaza) => {
    // sin límite de tiempo: un modelo en casa puede tardar varios minutos
    const cuerpo = datos ? JSON.stringify(datos) : null,
      direccion = new URL(ruta, base),
      headers = {
        accept: 'application/json',
        ...(cuerpo ? { 'content-type': 'application/json', 'content-length': Buffer.byteLength(cuerpo) } : {}),
        ...(env.IA_CLAVE ? { authorization: 'Bearer ' + env.IA_CLAVE } : {})
      },
      pedido = (direccion.protocol === 'https:' ? https : http).request(direccion, { method: metodo, headers }, respuesta => {
        const partes = [];
        respuesta.on('data', trozo => partes.push(trozo));
        respuesta.on('error', rechaza);
        respuesta.on('end', () => resuelve({ n: respuesta.statusCode, j: datosDe(partes), en: +respuesta.headers['retry-after'] }));
      });
    pedido.on('error', rechaza);
    if (plazo) pedido.setTimeout(plazo, () => pedido.destroy(new Error('tardó')));
    if (corta) corta(() => pedido.destroy(new Error('frenada')));
    pedido.end(cuerpo || undefined);
  });
}
function textoDelError(datos) {
  const primero = [].concat(datos || [])[0];
  return String((primero && primero.error && (primero.error.message || primero.error)) || (primero && primero.message) || '').slice(0, 300);
}
async function prueba(ajustes) {
  // hay quien no publica la lista de modelos: alcanza con que conteste
  revisaAjustes(ajustes);
  let respuesta;
  try {
    respuesta = await manda(ajustes, 'GET', 'models', null, null, 15000);
  } catch {
    throw { code: ajustes.aca ? 'modelo_cerrado' : 'sin_red' };
  }
  if (respuesta.n === 401 || respuesta.n === 403) throw { code: 'clave_mala' };
}
// consulta: la que está en curso, con lo que se manda y si la frenaron
function falla(ajustes, consulta, motivo) {
  if (!consulta.frenada) throw motivo;
  const lee = Math.ceil(consulta.texto.length / 3);
  throw { code: 'cancelled', gasto: { lee, esc: 0, usd: cuestaEn(ajustes.modelos, consulta.clave, lee, 0) } };
}
async function mandaConReintentos(ajustes, consulta, cuerpo) {
  for (let i = 0; ; i++) {
    let respuesta;
    if (consulta.frenada) falla(ajustes, consulta);
    try {
      respuesta = await manda(ajustes, 'POST', 'chat/completions', cuerpo, mata => {
        consulta.mata = mata;
      });
    } catch {
      falla(ajustes, consulta, { code: ajustes.aca ? 'modelo_cerrado' : 'sin_red' });
    }
    if (respuesta.n === 200) return respuesta;
    if (i < 4 && (respuesta.n === 429 || respuesta.n >= 500)) {
      await espera(Math.min(60, respuesta.en > 0 ? respuesta.en : 2 ** i) * 1000);
      continue;
    }
    falla(ajustes, consulta, { code: codigo(respuesta.n), detalle: textoDelError(respuesta.j) || `error ${respuesta.n}` });
  }
}
function leeContestacion(datos, texto) {
  const opcion = datos && datos.choices && datos.choices[0],
    contenido = opcion && opcion.message && opcion.message.content,
    escrito = Array.isArray(contenido) ? contenido.map(b => b.text || '').join('') : String(contenido || ''),
    txt = escrito.replace(/<think>[\s\S]*?<\/think>/g, ''), // algunos modelos cuentan lo que piensan: no es la respuesta
    uso = (datos && datos.usage) || {};
  return {
    txt,
    negada: !!opcion && opcion.finish_reason === 'content_filter',
    lee: uso.prompt_tokens ?? Math.ceil(texto.length / 3),
    esc: uso.completion_tokens ?? Math.ceil(txt.length / 3)
  };
}
async function pide(ajustes, { k: clave, t: texto, corta }) {
  revisaAjustes(ajustes);
  const modelo = ajustes.modelos.find(x => x.k === clave),
    consulta = { clave, texto, frenada: false, mata: null };
  corta(() => {
    consulta.frenada = true;
    if (consulta.mata) consulta.mata();
  });
  const respuesta = await mandaConReintentos(ajustes, consulta, { model: modelo.id, messages: [{ role: 'user', content: texto }] });
  const { txt, negada, lee, esc } = leeContestacion(respuesta.j, texto);
  return { txt, negada, usd: cuestaEn(ajustes.modelos, clave, lee, esc), lee, esc };
}

export default function otro(env) {
  const base = direccionBase(env.IA_URL),
    aca = !!base && DE_ACA.test(base.hostname),
    modelos = modelosDe(env, aca ? [0, 0] : null),
    ajustes = { env, base, aca, modelos };
  return {
    id: 'otro',
    nombre: base ? base.host : '',
    modelos,
    liviano: modelos.at(-1).k,
    cuesta: (clave, lee, esc) => cuestaEn(modelos, clave, lee, esc),
    prueba: () => prueba(ajustes),
    pide: consulta => pide(ajustes, consulta)
  };
}
