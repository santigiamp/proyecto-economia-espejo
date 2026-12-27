/* Economía Espejo · El servidor local: sirve el juego en http://localhost:8765 y le pasa a la IA lo que preguntan los agentes.
   La IA la elige cada uno: Claude (claude.mjs) o cualquier otro proveedor, incluso un modelo en la propia computadora (otro.mjs). Se configura en el .env; el ejemplo es .env.ejemplo.
   Escucha solo en esta computadora. La clave nunca llega al navegador ni se escribe en ningún lado.
   Lleva la cuenta de lo gastado en .gasto.json y no empieza consultas nuevas cuando se llega al tope.
   Uso: npm start   (PUERTO=8080 npm start, para otro puerto) */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { parseEnv } from 'node:util';
import { fileURLToPath } from 'node:url';
import claude from './claude.mjs';
import otro from './otro.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'),
  HABITUAL = 5000; // lo que se aparta por cada consulta en curso, en tokens escritos
export const PROVEEDORES = { claude, otro }; // para sumar uno con formato propio: un archivo que devuelva lo mismo que estos dos

// ───── lo que contestó, como datos ─────
export function lee(texto) {
  const limpio = texto.replace(/```(?:json)?/g, ''),
    i = limpio.search(/[[{]/),
    fin = Math.max(limpio.lastIndexOf(']'), limpio.lastIndexOf('}'));
  if (i < 0 || fin < i) return undefined;
  try {
    return JSON.parse(limpio.slice(i, fin + 1));
  } catch {
    return undefined;
  }
}

// ───── la cuenta de lo gastado ─────
const cuentaNueva = () => ({ desde: new Date().toISOString().slice(0, 10), usd: 0, n: 0, lee: 0, esc: 0 });
function abreCuenta(archivo) {
  // gasto: lo que se guarda en .gasto.json; enCurso: lo apartado por las consultas que todavía no contestaron
  let gasto = { ...cuentaNueva(), tope: 10, modelo: 'opus' };
  if (fs.existsSync(archivo)) {
    // una cuenta que no se puede leer no se da por gastada en cero
    try {
      gasto = { ...gasto, ...JSON.parse(fs.readFileSync(archivo, 'utf8')) };
    } catch {
      throw new Error(`No se puede leer ${archivo}, donde está lo gastado. Arreglalo o borralo para empezar la cuenta de nuevo.`);
    }
  }
  return { archivo, gasto, enCurso: 0 };
}
function guardaCuenta({ archivo, gasto }) {
  const temporal = archivo + '.tmp';
  fs.writeFileSync(temporal, JSON.stringify(gasto, null, 1));
  fs.renameSync(temporal, archivo);
}
function sumaGasto(cuenta, consumo) {
  cuenta.gasto.usd += consumo.usd;
  cuenta.gasto.lee += consumo.lee;
  cuenta.gasto.esc += consumo.esc;
  cuenta.gasto.n++;
  guardaCuenta(cuenta);
}

// ───── la conexión con el proveedor ─────
// conexion: el proveedor armado con el .env que se leyó, cuándo anduvo por última vez y en qué estado está la credencial
const abreConexion = env => ({ env, armado: null, marca: null, buena: 0, clave: '' });
function proveedor(conexion) {
  // si cambió el .env, se vuelve a armar sin cerrar nada
  let texto = '';
  try {
    texto = fs.readFileSync(conexion.env, 'utf8');
  } catch {
    /* no hay .env */
  }
  if (conexion.armado && texto === conexion.marca) return conexion.armado;
  conexion.marca = texto;
  conexion.buena = 0;
  const entorno = { ...process.env };
  for (const [variable, valor] of Object.entries(parseEnv(texto))) if (!entorno[variable]) entorno[variable] = valor;
  const nombre = (entorno.IA_PROVEEDOR || (entorno.IA_URL ? 'otro' : 'claude')).toLowerCase();
  return (conexion.armado = (Object.hasOwn(PROVEEDORES, nombre) ? PROVEEDORES[nombre] : otro)(entorno));
}
const modeloElegido = ({ gasto }, prov) => prov.modelos.find(m => m.k === gasto.modelo) || prov.modelos[0];
function porque(conexion, error) {
  if (error && error.code && !(error instanceof Error)) {
    if (error.code === 'clave_mala' || error.code === 'sin_clave') conexion.buena = 0;
    return { code: error.code, ...(error.detalle ? { detalle: String(error.detalle).slice(0, 300) } : {}) };
  }
  console.error(error);
  return { code: 'api', detalle: 'error del servidor local' };
}
function anduvo(conexion) {
  conexion.buena = Date.now();
  conexion.clave = 'ok';
}
async function estadoDe({ cuenta, conexion }) {
  const prov = proveedor(conexion);
  if (Date.now() - conexion.buena > 6e5) {
    // pasaron diez minutos sin saber si la credencial sirve
    try {
      await prov.prueba();
      anduvo(conexion);
    } catch (error) {
      conexion.clave = porque(conexion, error).code;
    }
  }
  return {
    local: 1,
    clave: conexion.clave,
    ...cuenta.gasto,
    prov: prov.id,
    nombre: prov.nombre,
    modelo: modeloElegido(cuenta, prov).k,
    modelos: prov.modelos.map(m => ({ k: m.k, n: m.n, p: m.p })),
    liviano: prov.modelos.find(m => m.k === prov.liviano).n
  };
}

async function consulta({ cuenta, conexion }, texto, tier, corta) {
  const prov = proveedor(conexion),
    liviano = tier === 'quick',
    clave = liviano ? prov.liviano : modeloElegido(cuenta, prov).k,
    aparta = prov.cuesta(clave, Math.ceil(texto.length / 3), HABITUAL);
  if (aparta > 0 && cuenta.gasto.usd + cuenta.enCurso + aparta > cuenta.gasto.tope) return { code: 'tope' };
  cuenta.enCurso += aparta;
  try {
    const contestado = await prov.pide({ k: clave, t: texto, liviano, corta });
    sumaGasto(cuenta, contestado);
    anduvo(conexion);
    if (contestado.negada) return { code: 'refused' };
    const datos = lee(contestado.txt);
    return datos === undefined ? { code: 'invalid_json' } : { r: datos };
  } catch (error) {
    // cortada por larga o mal escrita: el juego la vuelve a pedir
    if (error && error.gasto) sumaGasto(cuenta, error.gasto);
    return porque(conexion, error);
  } finally {
    cuenta.enCurso -= aparta;
  }
}

// ───── los archivos del juego ─────
const TIPO = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.glb': 'model/gltf-binary',
  '.bin': 'application/octet-stream',
  '.json': 'application/json'
};
const DEL_JUEGO = new Set(['motor', 'vida', 'clima', 'pueblo', 'pantalla', 'agentes', 'tres']); // lo único que se sirve, además de index.html
function buscaArchivo(raiz, ruta) {
  // dónde estaría en el disco, y si es de lo que se puede servir
  let partes;
  try {
    partes = decodeURIComponent(ruta).split('/').filter(Boolean);
  } catch {
    partes = ['..'];
  }
  if (!partes.length) partes = ['index.html'];
  const camino = path.join(raiz, ...partes),
    sePuede =
      !partes.some(x => x.startsWith('.') || /[\\\0]/.test(x)) &&
      (partes.length === 1 ? partes[0] === 'index.html' : DEL_JUEGO.has(partes[0])) &&
      TIPO[path.extname(camino)];
  return { camino, sePuede };
}
function sirveArchivo(raiz, pedido, respuesta, ruta) {
  const { camino, sePuede } = buscaArchivo(raiz, ruta);
  fs.stat(camino, (error, info) => {
    if (!sePuede || error || !info.isFile()) {
      respuesta.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      respuesta.end('No está.');
      return;
    }
    const cabeceras = {
      'content-type': TIPO[path.extname(camino)],
      'cache-control': 'no-cache',
      etag: `"${info.size.toString(36)}-${Math.round(info.mtimeMs).toString(36)}"`
    };
    if (pedido.headers['if-none-match'] === cabeceras.etag) {
      respuesta.writeHead(304, cabeceras);
      respuesta.end();
      return;
    }
    respuesta.writeHead(200, { ...cabeceras, 'content-length': info.size });
    if (pedido.method === 'HEAD') respuesta.end();
    else
      fs.createReadStream(camino)
        .on('error', () => respuesta.destroy())
        .pipe(respuesta);
  });
}

// ───── el servidor ─────
const leeCuerpo = pedido =>
  new Promise((resuelve, rechaza) => {
    let largo = 0;
    const partes = [];
    pedido.on('data', trozo => {
      largo += trozo.length;
      if (largo > 4e6) {
        rechaza(new Error('largo'));
        pedido.destroy();
      } else partes.push(trozo);
    });
    pedido.on('end', () => {
      try {
        resuelve(JSON.parse(Buffer.concat(partes).toString('utf8')));
      } catch (error) {
        rechaza(error);
      }
    });
    pedido.on('error', rechaza);
  });
const contesta = (respuesta, codigo, datos) => {
  respuesta.writeHead(codigo, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  respuesta.end(JSON.stringify(datos));
};
function vieneDeOtroLado(pedido, casas) {
  // ni gastar la cuenta desde otra pestaña
  const origen = pedido.headers.origin,
    sitio = pedido.headers['sec-fetch-site'];
  return (
    (origen && !casas.some(c => origen === 'http://' + c)) ||
    (sitio && sitio !== 'same-origin' && sitio !== 'none') ||
    (pedido.method === 'POST' && !/^application\/json/.test(pedido.headers['content-type'] || ''))
  );
}
async function cambiaAjustes(servicio, respuesta, datos) {
  const { cuenta, conexion } = servicio;
  if (proveedor(conexion).modelos.some(m => m.k === datos.modelo)) cuenta.gasto.modelo = datos.modelo;
  if (Number.isFinite(datos.tope) && datos.tope >= 0) cuenta.gasto.tope = Math.min(datos.tope, 1000);
  if (datos.cero) Object.assign(cuenta.gasto, cuentaNueva());
  guardaCuenta(cuenta);
  contesta(respuesta, 200, await estadoDe(servicio));
}
async function contestaConsulta(servicio, respuesta, datos) {
  respuesta.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  let corta = null,
    seFue = false; // una respuesta larga tarda: cada tanto va un espacio, para que el navegador no la dé por perdida
  const latido = setInterval(() => respuesta.write(' '), 10000);
  respuesta.write(' ');
  respuesta.on('close', () => {
    clearInterval(latido);
    if (!respuesta.writableFinished) {
      seFue = true;
      if (corta) corta();
    }
  });
  const contestado = await consulta(servicio, datos.t, datos.tier, f => {
    corta = f;
    if (seFue) f();
  });
  clearInterval(latido);
  const { gasto } = servicio.cuenta;
  if (!seFue) respuesta.end(JSON.stringify({ ...contestado, usd: gasto.usd, tope: gasto.tope, n: gasto.n }));
}
async function atiendeIA(servicio, pedido, respuesta, ruta) {
  if (pedido.method === 'GET' && ruta === '/ia/estado') return contesta(respuesta, 200, await estadoDe(servicio));
  if (pedido.method !== 'POST') return contesta(respuesta, 405, { code: 'no' });
  let datos;
  try {
    datos = await leeCuerpo(pedido);
  } catch {
    if (!respuesta.destroyed) contesta(respuesta, 400, { code: 'pedido' });
    return;
  }
  if (!datos || typeof datos !== 'object') return contesta(respuesta, 400, { code: 'pedido' });
  if (ruta === '/ia/ajustes') return cambiaAjustes(servicio, respuesta, datos);
  if (ruta !== '/ia/pide' || typeof datos.t !== 'string' || !datos.t) return contesta(respuesta, 404, { code: 'pedido' });
  await contestaConsulta(servicio, respuesta, datos);
}
async function atiende(servicio, pedido, respuesta) {
  const propio = servicio.servidor.address().port,
    casas = [`localhost:${propio}`, `127.0.0.1:${propio}`],
    ruta = pedido.url.split('?')[0];
  if (!casas.includes(pedido.headers.host)) return contesta(respuesta, 403, { code: 'afuera' }); // otra página no puede hacerse pasar por este servidor
  if (!ruta.startsWith('/ia/')) {
    if (pedido.method === 'GET' || pedido.method === 'HEAD') sirveArchivo(servicio.raiz, pedido, respuesta, ruta);
    else contesta(respuesta, 405, { code: 'no' });
    return;
  }
  if (vieneDeOtroLado(pedido, casas)) return contesta(respuesta, 403, { code: 'afuera' });
  await atiendeIA(servicio, pedido, respuesta, ruta);
}

export async function armar({ puerto = 8765, raiz = RAIZ, datos = path.join(RAIZ, '.gasto.json'), env = path.join(RAIZ, '.env') } = {}) {
  const servicio = { raiz, cuenta: abreCuenta(datos), conexion: abreConexion(env), servidor: null };
  const servidor = http.createServer((pedido, respuesta) => atiende(servicio, pedido, respuesta));
  servicio.servidor = servidor;
  await new Promise((resuelve, rechaza) => {
    servidor.once('error', rechaza);
    servidor.listen(puerto, '127.0.0.1', resuelve);
  });
  servidor.estado = () => estadoDe(servicio);
  return servidor;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const puerto = +process.env.PUERTO || 8765;
  try {
    const juego = await armar({ puerto }),
      estado = await juego.estado();
    console.log(`\nEconomía Espejo está en http://localhost:${puerto}\n`);
    console.log(
      estado.clave === 'ok'
        ? `Conectado con ${estado.nombre} (${estado.modelos.find(m => m.k === estado.modelo).n}). Van US$ ${estado.usd.toFixed(2)} de un tope de US$ ${estado.tope}.`
        : 'Todavía no hay una IA conectada. El juego anda igual, con sus reglas. Para conectarla: el menú del juego, en «Conexión con la IA», o docs/CONECTAR.md.'
    );
    console.log('Para cerrarlo: Ctrl+C.\n');
  } catch (error) {
    console.error(
      error.code === 'EADDRINUSE'
        ? `El puerto ${puerto} ya está ocupado: quizás el juego ya está abierto en otra terminal. Para usar otro: PUERTO=8080 npm start`
        : error.message
    );
    process.exit(1);
  }
}
