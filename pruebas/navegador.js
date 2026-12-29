/* Economía Espejo · pruebas: abre el juego en Chrome sin ventana, con una IA de mentira que contesta lo que la prueba le dicta.
   No gasta nada: el juego nunca llega a un proveedor. El día es siempre el mismo, así el pueblo de siempre no cambia entre corridas,
   y no se guarda nada en el navegador.
   Uso, desde otra prueba:
     const juego = await abreJuego();          si falta Chrome devuelve null
     await juego.evalua('A.day');              corre eso dentro del juego y devuelve el valor
     await juego.hasta('!NACE', 30);           espera hasta 30 segundos a que sea cierto
     await juego.mide(390, 844);               cambia el tamaño de la pantalla
     juego.cierra();
   La IA de mentira devuelve `window.__lug` cuando le piden leer cómo es el lugar, y un objeto vacío en lo demás. */
'use strict';
const fs = require('fs');
const http = require('http');
const sistema = require('os');
const path = require('path');
const { spawn } = require('child_process');
const { RAIZ } = require('./carga.js');
const { PACIENCIA, opcionesDeChrome, medidaDePantalla, ANTES_SIN_PLACA } = require('./sin-placa.js');

const LUGARES_DE_CHROME = [
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
];
const TIPO_DE_ARCHIVO = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.webp': 'image/webp' };
const HOY_EN_EL_JUEGO = '2026-12-27T12:00:00';
const PAUSA_ENTRE_MIRADAS = 250; // milisegundos
const INTENTOS_DE_ABRIR = 80;

// Lo que corre dentro de la página antes que el juego
const ANTES_DEL_JUEGO = `{
  const Fecha = Date, corrida = new Fecha('${HOY_EN_EL_JUEGO}').getTime() - Fecha.now();
  window.Date = class extends Fecha {
    constructor(...partes) { if (partes.length) super(...partes); else super(Fecha.now() + corrida); }
    static now() { return Fecha.now() + corrida; }
  };
}
Storage.prototype.setItem = () => {};
window.__mal = [];
addEventListener('error', aviso => __mal.push(aviso.message + ' ' + (aviso.filename || '').split('/').pop() + ':' + aviso.lineno));
addEventListener('unhandledrejection', aviso => __mal.push(String(aviso.reason && aviso.reason.stack || aviso.reason)));
{
  const escribeError = console.error;
  console.error = (...partes) => { __mal.push(partes.map(String).join(' ').slice(0, 400)); escribeError(...partes); };
}
function iaDeMentira(pedido) { return pedido.includes('<lugar>') ? JSON.parse(JSON.stringify(window.__lug || {})) : {}; }
window.claude = { use: async clase => clase === 'sample' ? { json: async pedido => iaDeMentira(pedido) } : null };`;

// Con el tiempo detenido el pueblo se dibuja pero no se mueve, y el azar es siempre el mismo: así dos corridas llegan casi iguales al mismo cuadro
const TIEMPO_DETENIDO = `{
  let azar;
  window.azarDeCero = () => (azar = 7919); // al armar el pueblo se gastan números sin orden fijo: se vuelve a empezar antes de lo que se compara
  azarDeCero();
  Math.random = () => (azar = (azar * 16807) % 2147483647) / 2147483647;
  const pideCuadro = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = dibuja => pideCuadro(() => dibuja(0));
}`;

const espera = milisegundos => new Promise(sigue => setTimeout(sigue, milisegundos));
const dondeEstaChrome = () => process.env.CHROME || LUGARES_DE_CHROME.find(lugar => fs.existsSync(lugar));

function sirveLaCarpeta(carpeta) {
  // un servidor local que solo entrega los archivos del juego
  const servidor = http.createServer((pedido, respuesta) => {
    let archivo = path.join(carpeta, decodeURIComponent(pedido.url.split('?')[0]));
    if (archivo.endsWith('/')) archivo += 'index.html';
    fs.readFile(archivo, (error, datos) => {
      const tipo = TIPO_DE_ARCHIVO[path.extname(archivo)] || 'application/octet-stream';
      respuesta.writeHead(error ? 404 : 200, { 'content-type': tipo, 'cache-control': 'no-store' });
      respuesta.end(datos);
    });
  });
  return new Promise(sigue => servidor.listen(0, '127.0.0.1', () => sigue(servidor)));
}

const lanzaChrome = (programa, perfil) => spawn(programa, opcionesDeChrome(perfil), { stdio: 'ignore' });

async function puertoDeChrome(perfil) {
  for (let intento = 0; intento < INTENTOS_DE_ABRIR; intento++) {
    await espera(150);
    const archivo = path.join(perfil, 'DevToolsActivePort');
    if (fs.existsSync(archivo)) return fs.readFileSync(archivo, 'utf8').split('\n')[0];
  }
  throw new Error('Chrome no abrió');
}

async function conectaConLaPagina(puerto) {
  // devuelve `manda`, que le da una orden a Chrome y espera la respuesta
  const paginas = await (await fetch(`http://127.0.0.1:${puerto}/json`)).json();
  const canal = new WebSocket(paginas.find(pagina => pagina.type === 'page').webSocketDebuggerUrl);
  await new Promise(sigue => {
    canal.onopen = sigue;
  });
  const pendientes = {};
  let numero = 0;
  canal.onmessage = mensaje => {
    const respuesta = JSON.parse(mensaje.data);
    if (!pendientes[respuesta.id]) return;
    pendientes[respuesta.id](respuesta);
    delete pendientes[respuesta.id];
  };
  return (method, params = {}) =>
    new Promise((sigue, falla) => {
      numero++;
      pendientes[numero] = respuesta => (respuesta.error ? falla(new Error(respuesta.error.message)) : sigue(respuesta.result));
      canal.send(JSON.stringify({ id: numero, method, params }));
    });
}

function ordenesDelJuego(manda) {
  async function evalua(expresion) {
    const respuesta = await manda('Runtime.evaluate', { expression: expresion, awaitPromise: true, returnByValue: true });
    const falla = respuesta.exceptionDetails;
    if (falla)
      throw new Error(`${((falla.exception && falla.exception.description) || falla.text).slice(0, 300)} · en: ${expresion.slice(0, 160)}`);
    return respuesta.result.value;
  }
  async function hasta(expresion, segundos) {
    for (let mirada = 0; mirada < (segundos * 1000 * PACIENCIA) / PAUSA_ENTRE_MIRADAS; mirada++) {
      if (await evalua(expresion)) return true;
      await espera(PAUSA_ENTRE_MIRADAS);
    }
    return false;
  }
  const escribe = texto => manda('Input.insertText', { text: texto });
  const mide = (ancho, alto) => manda('Emulation.setDeviceMetricsOverride', medidaDePantalla(ancho, alto));
  return { evalua, hasta, escribe, espera, mide, manda };
}

// bloquea: direcciones que no se dejan bajar, para probar qué pasa si faltan; detenido: el tiempo del pueblo no avanza solo
async function abreJuego(carpeta = RAIZ, { bloquea = [], detenido = false } = {}) {
  const programa = dondeEstaChrome();
  if (!programa) return null;
  const servidor = await sirveLaCarpeta(carpeta);
  const perfil = fs.mkdtempSync(path.join(sistema.tmpdir(), 'espejo-'));
  const chrome = lanzaChrome(programa, perfil);
  const cierra = () => {
    chrome.kill();
    servidor.close();
    setTimeout(() => fs.rmSync(perfil, { recursive: true, force: true, maxRetries: 5 }), 800);
  };
  try {
    const manda = await conectaConLaPagina(await puertoDeChrome(perfil));
    const juego = ordenesDelJuego(manda);
    await manda('Page.enable');
    await juego.mide(1400, 820);
    if (bloquea.length) {
      await manda('Network.enable');
      await manda('Network.setBlockedURLs', { urls: bloquea });
    }
    await manda('Page.addScriptToEvaluateOnNewDocument', {
      source: ANTES_DEL_JUEGO + ANTES_SIN_PLACA + (detenido ? TIEMPO_DETENIDO : '')
    });
    await manda('Page.navigate', { url: `http://127.0.0.1:${servidor.address().port}/` });
    if (!(await juego.hasta('!!(window.Pueblo && Pueblo.vista3)', 45))) throw new Error('el juego no abrió en 3D');
    await espera(1200);
    return { ...juego, cierra };
  } catch (error) {
    cierra();
    throw error;
  }
}

module.exports = { abreJuego, espera };
