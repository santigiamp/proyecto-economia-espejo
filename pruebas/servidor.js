/* Economía Espejo · prueba del servidor local: le habla a una API de mentira en esta misma computadora, así que no gasta nada ni sale a internet.
   Uso: node pruebas/servidor.js */
'use strict';
const http = require('http'),
  fs = require('fs'),
  sistema = require('os'),
  path = require('path'),
  { RAIZ, juez } = require('./carga.js'),
  prueba = juez('Servidor'),
  espera = milisegundos => new Promise(sigue => setTimeout(sigue, milisegundos));
for (const nombre of Object.keys(process.env)) if (/^(ANTHROPIC|IA)_/.test(nombre)) delete process.env[nombre]; // que no use nada de la cuenta de quien prueba
if (!fs.existsSync(path.join(RAIZ, 'node_modules/@anthropic-ai/sdk'))) {
  console.log('Servidor: no se probó, falta npm install.');
  process.exit(3);
}
const pedidos = [];
let clave = 'de-prueba',
  cortadas = 0,
  apurada = 0;
function responde(respuesta, codigo, datos) {
  respuesta.writeHead(codigo, { 'content-type': 'application/json' });
  respuesta.end(JSON.stringify(datos));
}
const respondeError = (respuesta, codigo, type, message, details) =>
  responde(respuesta, codigo, { type: 'error', error: { type, message, details } });
// como contesta un proveedor que no es Claude
function contestaComoOtro(respuesta, texto) {
  responde(respuesta, 200, {
    choices: [
      {
        finish_reason: texto === 'negada' ? 'content_filter' : 'stop',
        message: { role: 'assistant', content: (texto === 'piensa' ? '<think>[mm, a ver]</think>' : '') + '[{"id":1,"dice":"Hola"}]' }
      }
    ],
    usage: { prompt_tokens: 1000, completion_tokens: 500 }
  });
}
async function contestaPorPartes(respuesta, modelo, texto) {
  respuesta.writeHead(200, { 'content-type': 'text/event-stream' });
  const emite = (type, datos) => respuesta.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...datos })}\n\n`);
  respuesta.on('close', () => {
    if (!respuesta.writableFinished) cortadas++;
  });
  const uso = { input_tokens: 1000, output_tokens: 1, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 },
    dice = { cortada: '[{"id":1,"dice":"Voy al', rodeada: 'Acá va:\n```json\n[{"id":1}]\n```' }[texto] || '[{"id":1,"dice":"Hola"}]';
  emite('message_start', {
    message: {
      id: 'msg_1',
      type: 'message',
      role: 'assistant',
      model: modelo,
      content: [],
      stop_reason: null,
      stop_sequence: null,
      usage: uso
    }
  });
  emite('content_block_start', { index: 0, content_block: { type: 'text', text: '' } });
  emite('content_block_delta', { index: 0, delta: { type: 'text_delta', text: dice.slice(0, 9) } });
  if (texto === 'lenta') {
    await espera(4000);
    if (respuesta.destroyed) return;
  }
  emite('content_block_delta', { index: 0, delta: { type: 'text_delta', text: dice.slice(9) } });
  emite('content_block_stop', { index: 0 });
  emite('message_delta', {
    delta: { stop_reason: texto === 'negada' ? 'refusal' : texto === 'cortada' ? 'max_tokens' : 'end_turn', stop_sequence: null },
    usage: { ...uso, output_tokens: 500 }
  });
  emite('message_stop', {});
  respuesta.end();
}
// lo que se contesta cuando ya llegó todo el pedido
async function contestaElPedido(pedido, respuesta, recibido) {
  const cuerpo = JSON.parse(recibido),
    texto = cuerpo.messages[0].content;
  pedidos.push(cuerpo);
  if (texto === 'sin saldo') {
    respondeError(respuesta, 402, 'billing_error', 'no credit');
    return;
  }
  if (texto === 'mal pedido') {
    respondeError(respuesta, 400, 'invalid_request_error', 'algo <b>raro</b>');
    return;
  }
  if (texto === 'apurada' && !apurada++) {
    respuesta.writeHead(429, { 'content-type': 'application/json', 'retry-after': '1' });
    respuesta.end('{}');
    return;
  }
  if (pedido.url.endsWith('/chat/completions')) {
    contestaComoOtro(respuesta, texto);
    return;
  }
  await contestaPorPartes(respuesta, cuerpo.model, texto);
}
const falsa = http.createServer((pedido, respuesta) => {
  // contesta como la API: por partes, y con lo que pide cada prueba
  if ((pedido.headers['x-api-key'] || String(pedido.headers.authorization).replace('Bearer ', '')) !== clave) {
    respondeError(respuesta, 401, 'authentication_error', 'invalid x-api-key');
    return;
  }
  if (pedido.method === 'GET') {
    responde(respuesta, 200, { data: [], has_more: false, first_id: null, last_id: null });
    return;
  }
  let recibido = '';
  pedido.on('data', d => {
    recibido += d;
  });
  pedido.on('end', () => contestaElPedido(pedido, respuesta, recibido));
});
(async () => {
  await new Promise(sigue => falsa.listen(0, '127.0.0.1', sigue));
  process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${falsa.address().port}`;
  process.env.ANTHROPIC_API_KEY = clave;
  const dir = fs.mkdtempSync(path.join(sistema.tmpdir(), 'espejo-')),
    datos = path.join(dir, 'gasto.json'),
    { armar, lee, PROVEEDORES } = await import('../servidor/servidor.mjs'),
    srv = await armar({ puerto: 0, datos, env: path.join(dir, '.env') }),
    pto = srv.address().port,
    direccion = `http://127.0.0.1:${pto}`;
  const post = (ruta, datos, cabeceras = {}, opciones = {}) =>
      fetch(direccion + ruta, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...cabeceras },
        body: JSON.stringify(datos),
        ...opciones
      }),
    pide = async (texto, tier) => JSON.parse(await (await post('/ia/pide', { t: texto, tier })).text()),
    cerca = (real, esperado) => Math.abs(real - esperado) < 1e-9;
  const pelado = (ruta, headers) =>
    new Promise(sigue => {
      http.get({ port: pto, host: '127.0.0.1', path: ruta, headers }, x => {
        x.resume();
        sigue(x.statusCode);
      });
    });
  try {
    prueba.ve(
      (await fetch(direccion + '/')).status === 200 && (await fetch(direccion + '/motor/valorDePartida.js')).status === 200,
      'sirve el juego'
    );
    const prohibidas = [
      '/.env',
      '/.env.ejemplo',
      '/.gasto.json',
      '/package.json',
      '/servidor/servidor.mjs',
      '/node_modules/@anthropic-ai/sdk/package.json',
      '/.git/config',
      '/motor/../.env',
      '/motor/%2e%2e/package.json',
      '/motor/..%2fpackage.json'
    ];
    const codigos = await Promise.all(prohibidas.map(f => pelado(f, {})));
    prueba.ve(
      codigos.every(n => n === 404),
      'no sirve nada que no sea del juego'
    );
    prueba.ve(
      (await pelado('/ia/estado', { host: 'otro.sitio' })) === 403 &&
        (await post('/ia/pide', { t: 'hola' }, { origin: 'http://otro.sitio' })).status === 403 &&
        (await post('/ia/pide', { t: 'hola' }, { 'content-type': 'text/plain' })).status === 403 &&
        !pedidos.length,
      'otra página no puede usar tu cuenta'
    );
    let estado = await (await fetch(direccion + '/ia/estado')).json();
    prueba.ve(
      estado.clave === 'ok' && estado.usd === 0 && estado.tope === 10 && !JSON.stringify(estado).includes(clave),
      'dice que está conectado, sin mostrar la clave'
    );
    let z = await pide('hola');
    prueba.ve(Array.isArray(z.r) && z.r[0].dice === 'Hola' && cerca(z.usd, 0.014), 'contesta y anota lo que costó');
    const primero = pedidos[0];
    prueba.ve(
      primero.model === 'claude-opus-5-6' && primero.fallbacks === 'default' && primero.output_config.effort === 'medium',
      'los grupos van con el modelo elegido'
    );
    z = await pide('hola', 'quick');
    prueba.ve(pedidos[1].model === 'claude-haiku-5-5' && !pedidos[1].fallbacks && cerca(z.usd, 0.01435), '«De a una» va con el liviano');
    prueba.ve(cerca(PROVEEDORES.claude({}).cuesta('haiku', 200000, 0), 0.1), 'un texto muy largo se cuenta al precio que corresponde');
    prueba.ve((await pide('rodeada')).r[0].id === 1 && lee('no sé') === undefined, 'entiende la respuesta aunque venga con algo alrededor');
    prueba.ve((await pide('cortada')).code === 'invalid_json', 'una respuesta cortada se vuelve a pedir');
    prueba.ve((await pide('negada')).code === 'refused', 'si Claude no quiere contestar, se dice');
    const gastado = (await (await fetch(direccion + '/ia/estado')).json()).usd;
    prueba.ve((await pide('sin saldo')).code === 'sin_saldo', 'avisa si la cuenta no tiene saldo');
    z = await pide('mal pedido');
    prueba.ve(
      z.code === 'api' && z.detalle === 'algo <b>raro</b>' && z.usd === gastado,
      'cuenta lo que dijo la API, y un pedido que no salió no se cobra'
    );
    const freno = new AbortController(),
      lenta = post('/ia/pide', { t: 'lenta' }, {}, { signal: freno.signal })
        .then(r => r.text())
        .catch(() => 'frenada');
    await espera(700);
    freno.abort();
    prueba.ve((await lenta) === 'frenada', 'se puede frenar');
    await espera(500);
    estado = await (await fetch(direccion + '/ia/estado')).json();
    prueba.ve(cortadas === 1 && estado.usd > gastado, 'al frenar se corta la consulta, y lo que ya se leyó se anota');
    estado = await (await post('/ia/ajustes', { tope: 0.03, modelo: 'sonnet' })).json();
    const consultas = pedidos.length;
    prueba.ve(
      estado.tope === 0.03 && estado.modelo === 'sonnet' && (await pide('hola')).code === 'tope' && pedidos.length === consultas,
      'al llegar al tope no sale ninguna consulta'
    );
    estado = await (await post('/ia/ajustes', { tope: -5, modelo: 'constructor' })).json();
    prueba.ve(estado.tope === 0.03 && estado.modelo === 'sonnet', 'no acepta un tope ni un modelo que no existen');
    const dos = await armar({ puerto: 0, datos, env: path.join(dir, '.env') });
    prueba.ve(cerca((await dos.estado()).usd, estado.usd), 'la cuenta sigue al volver a abrir');
    dos.close();
    estado = await (await post('/ia/ajustes', { cero: 1, tope: 5 })).json();
    prueba.ve(estado.usd === 0 && estado.n === 0 && estado.tope === 5, 'la cuenta se puede poner en cero');
    clave = 'otra';
    prueba.ve(
      (await pide('hola')).code === 'clave_mala' && (await (await fetch(direccion + '/ia/estado')).json()).clave === 'clave_mala',
      'avisa si la credencial no sirve'
    );
    fs.writeFileSync(path.join(dir, '.env'), 'ANTHROPIC_API_KEY=otra\n');
    delete process.env.ANTHROPIC_API_KEY;
    prueba.ve((await (await fetch(direccion + '/ia/estado')).json()).clave === 'ok', 'toma la clave del .env sin volver a abrir');
    // cualquier otro proveedor
    const otro = cambios =>
        fs.writeFileSync(
          path.join(dir, '.env'),
          Object.entries({ IA_URL: `http://127.0.0.1:${falsa.address().port}/v1`, IA_CLAVE: 'otra', IA_MODELO: 'grande', ...cambios })
            .map(x => x.join('='))
            .join('\n')
        ),
      dice = async () => (await fetch(direccion + '/ia/estado')).json();
    otro({ IA_PRECIO: '2,8', IA_MODELO_LIVIANO: 'chico', IA_PRECIO_LIVIANO: '0.2,0.8' });
    await post('/ia/ajustes', { cero: 1, tope: 5 });
    estado = await dice();
    prueba.ve(
      estado.clave === 'ok' && estado.prov === 'otro' && estado.modelos.map(m => m.n).join() === 'grande,chico',
      'se pasa a otro proveedor cambiando el .env'
    );
    z = await pide('hola');
    prueba.ve(
      z.r[0].dice === 'Hola' && cerca(z.usd, 0.006) && pedidos.at(-1).model === 'grande',
      'otro proveedor contesta y se cuenta a su precio'
    );
    z = await pide('hola', 'quick');
    prueba.ve(pedidos.at(-1).model === 'chico' && cerca(z.usd, 0.0066), 'y «De a una» usa su modelo liviano');
    prueba.ve((await pide('piensa')).r[0].id === 1, 'lo que un modelo cuenta que piensa no se toma como respuesta');
    prueba.ve(
      (await pide('sin saldo')).code === 'sin_saldo' &&
        (await pide('mal pedido')).detalle === 'algo <b>raro</b>' &&
        (await pide('negada')).code === 'refused',
      'sus errores se dicen igual'
    );
    prueba.ve(Array.isArray((await pide('apurada')).r), 'si pide esperar, espera y vuelve a preguntar');
    otro({ IA_CLAVE: 'mala' });
    prueba.ve((await dice()).clave === 'clave_mala', 'avisa si su clave no sirve');
    otro({ IA_CLAVE: '' });
    prueba.ve((await dice()).modelos[0].p.join() === '0,0', 'un modelo en la propia computadora no cuesta nada');
    otro({ IA_URL: 'https://proveedor.test/v1' });
    prueba.ve((await dice()).clave === 'sin_precio' && (await pide('hola')).code === 'sin_precio', 'sin saber cuánto cobra, no pregunta');
    otro({ IA_URL: 'http://proveedor.test/v1' });
    prueba.ve((await dice()).clave === 'sin_https', 'no manda una clave sin cifrar');
    otro({ IA_MODELO: '' });
    prueba.ve((await dice()).clave === 'sin_clave', 'avisa si falta decir el modelo');
    fs.writeFileSync(datos, '{rota');
    prueba.ve(
      await armar({ puerto: 0, datos }).then(
        () => false,
        x => /No se puede leer/.test(x.message)
      ),
      'si la cuenta no se puede leer, no arranca de cero callado'
    );
  } catch (error) {
    prueba.ve(false, error.stack);
  }
  prueba.fin();
  srv.closeAllConnections();
  srv.close();
  falsa.closeAllConnections();
  falsa.close();
  fs.rmSync(dir, { recursive: true, force: true });
})();
