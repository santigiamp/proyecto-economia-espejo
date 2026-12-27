/* Economía Espejo · prueba del servidor local: le habla a una API de mentira en esta misma computadora, así que no gasta nada ni sale a internet.
   Uso: node pruebas/servidor.js */
'use strict';
const http = require('http'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  { RAIZ, juez } = require('./carga.js'),
  J = juez('Servidor'),
  espera = ms => new Promise(r => setTimeout(r, ms));
for (const k of Object.keys(process.env)) if (/^(ANTHROPIC|IA)_/.test(k)) delete process.env[k]; // que no use nada de la cuenta de quien prueba
if (!fs.existsSync(path.join(RAIZ, 'node_modules/@anthropic-ai/sdk'))) {
  console.log('Servidor: no se probó, falta npm install.');
  process.exit(3);
}
const pedidos = [];
let clave = 'de-prueba',
  cortadas = 0,
  apurada = 0;
const falsa = http.createServer((q, r) => {
  // contesta como la API: por partes, y con lo que pide cada prueba
  const dato = (n, d) => {
      r.writeHead(n, { 'content-type': 'application/json' });
      r.end(JSON.stringify(d));
    },
    mal = (n, type, message, details) => dato(n, { type: 'error', error: { type, message, details } });
  if ((q.headers['x-api-key'] || String(q.headers.authorization).replace('Bearer ', '')) !== clave) {
    mal(401, 'authentication_error', 'invalid x-api-key');
    return;
  }
  if (q.method === 'GET') {
    dato(200, { data: [], has_more: false, first_id: null, last_id: null });
    return;
  }
  let s = '';
  q.on('data', d => {
    s += d;
  });
  q.on('end', async () => {
    const b = JSON.parse(s),
      t = b.messages[0].content;
    pedidos.push(b);
    if (t === 'sin saldo') {
      mal(402, 'billing_error', 'no credit');
      return;
    }
    if (t === 'mal pedido') {
      mal(400, 'invalid_request_error', 'algo <b>raro</b>');
      return;
    }
    if (t === 'apurada' && !apurada++) {
      r.writeHead(429, { 'content-type': 'application/json', 'retry-after': '1' });
      r.end('{}');
      return;
    }
    if (q.url.endsWith('/chat/completions')) {
      dato(200, {
        choices: [
          {
            finish_reason: t === 'negada' ? 'content_filter' : 'stop',
            message: { role: 'assistant', content: (t === 'piensa' ? '<think>[mm, a ver]</think>' : '') + '[{"id":1,"dice":"Hola"}]' }
          }
        ],
        usage: { prompt_tokens: 1000, completion_tokens: 500 }
      });
      return;
    }
    r.writeHead(200, { 'content-type': 'text/event-stream' });
    const e = (type, d) => r.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...d })}\n\n`);
    r.on('close', () => {
      if (!r.writableFinished) cortadas++;
    });
    const uso = { input_tokens: 1000, output_tokens: 1, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 },
      dice = { cortada: '[{"id":1,"dice":"Voy al', rodeada: 'Acá va:\n```json\n[{"id":1}]\n```' }[t] || '[{"id":1,"dice":"Hola"}]';
    e('message_start', {
      message: {
        id: 'msg_1',
        type: 'message',
        role: 'assistant',
        model: b.model,
        content: [],
        stop_reason: null,
        stop_sequence: null,
        usage: uso
      }
    });
    e('content_block_start', { index: 0, content_block: { type: 'text', text: '' } });
    e('content_block_delta', { index: 0, delta: { type: 'text_delta', text: dice.slice(0, 9) } });
    if (t === 'lenta') {
      await espera(4000);
      if (r.destroyed) return;
    }
    e('content_block_delta', { index: 0, delta: { type: 'text_delta', text: dice.slice(9) } });
    e('content_block_stop', { index: 0 });
    e('message_delta', {
      delta: { stop_reason: t === 'negada' ? 'refusal' : t === 'cortada' ? 'max_tokens' : 'end_turn', stop_sequence: null },
      usage: { ...uso, output_tokens: 500 }
    });
    e('message_stop', {});
    r.end();
  });
});
(async () => {
  await new Promise(r => falsa.listen(0, '127.0.0.1', r));
  process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${falsa.address().port}`;
  process.env.ANTHROPIC_API_KEY = clave;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'espejo-')),
    datos = path.join(dir, 'gasto.json'),
    { armar, lee, PROVEEDORES } = await import('../servidor/servidor.mjs'),
    srv = await armar({ puerto: 0, datos, env: path.join(dir, '.env') }),
    pto = srv.address().port,
    U = `http://127.0.0.1:${pto}`;
  const post = (ruta, d, h = {}, o = {}) =>
      fetch(U + ruta, { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify(d), ...o }),
    pide = async (t, tier) => JSON.parse(await (await post('/ia/pide', { t, tier })).text()),
    cerca = (a, b) => Math.abs(a - b) < 1e-9;
  const pelado = (ruta, headers) =>
    new Promise(r => {
      http.get({ port: pto, host: '127.0.0.1', path: ruta, headers }, x => {
        x.resume();
        r(x.statusCode);
      });
    });
  try {
    J.ve((await fetch(U + '/')).status === 200 && (await fetch(U + '/motor/base.js')).status === 200, 'sirve el juego');
    const no = [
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
    const v = await Promise.all(no.map(f => pelado(f, {})));
    J.ve(
      v.every(n => n === 404),
      'no sirve nada que no sea del juego'
    );
    J.ve(
      (await pelado('/ia/estado', { host: 'otro.sitio' })) === 403 &&
        (await post('/ia/pide', { t: 'hola' }, { origin: 'http://otro.sitio' })).status === 403 &&
        (await post('/ia/pide', { t: 'hola' }, { 'content-type': 'text/plain' })).status === 403 &&
        !pedidos.length,
      'otra página no puede usar tu cuenta'
    );
    let e = await (await fetch(U + '/ia/estado')).json();
    J.ve(
      e.clave === 'ok' && e.usd === 0 && e.tope === 10 && !JSON.stringify(e).includes(clave),
      'dice que está conectado, sin mostrar la clave'
    );
    let z = await pide('hola');
    J.ve(Array.isArray(z.r) && z.r[0].dice === 'Hola' && cerca(z.usd, 0.014), 'contesta y anota lo que costó');
    const p = pedidos[0];
    J.ve(
      p.model === 'claude-opus-5-6' && p.fallbacks === 'default' && p.output_config.effort === 'medium',
      'los grupos van con el modelo elegido'
    );
    z = await pide('hola', 'quick');
    J.ve(pedidos[1].model === 'claude-haiku-5-5' && !pedidos[1].fallbacks && cerca(z.usd, 0.01435), '«De a una» va con el liviano');
    J.ve(cerca(PROVEEDORES.claude({}).cuesta('haiku', 200000, 0), 0.1), 'un texto muy largo se cuenta al precio que corresponde');
    J.ve((await pide('rodeada')).r[0].id === 1 && lee('no sé') === undefined, 'entiende la respuesta aunque venga con algo alrededor');
    J.ve((await pide('cortada')).code === 'invalid_json', 'una respuesta cortada se vuelve a pedir');
    J.ve((await pide('negada')).code === 'refused', 'si Claude no quiere contestar, se dice');
    const g = (await (await fetch(U + '/ia/estado')).json()).usd;
    J.ve((await pide('sin saldo')).code === 'sin_saldo', 'avisa si la cuenta no tiene saldo');
    z = await pide('mal pedido');
    J.ve(
      z.code === 'api' && z.detalle === 'algo <b>raro</b>' && z.usd === g,
      'cuenta lo que dijo la API, y un pedido que no salió no se cobra'
    );
    const c = new AbortController(),
      q = post('/ia/pide', { t: 'lenta' }, {}, { signal: c.signal })
        .then(r => r.text())
        .catch(() => 'frenada');
    await espera(700);
    c.abort();
    J.ve((await q) === 'frenada', 'se puede frenar');
    await espera(500);
    e = await (await fetch(U + '/ia/estado')).json();
    J.ve(cortadas === 1 && e.usd > g, 'al frenar se corta la consulta, y lo que ya se leyó se anota');
    e = await (await post('/ia/ajustes', { tope: 0.03, modelo: 'sonnet' })).json();
    const n = pedidos.length;
    J.ve(
      e.tope === 0.03 && e.modelo === 'sonnet' && (await pide('hola')).code === 'tope' && pedidos.length === n,
      'al llegar al tope no sale ninguna consulta'
    );
    e = await (await post('/ia/ajustes', { tope: -5, modelo: 'constructor' })).json();
    J.ve(e.tope === 0.03 && e.modelo === 'sonnet', 'no acepta un tope ni un modelo que no existen');
    const dos = await armar({ puerto: 0, datos, env: path.join(dir, '.env') });
    J.ve(cerca((await dos.estado()).usd, e.usd), 'la cuenta sigue al volver a abrir');
    dos.close();
    e = await (await post('/ia/ajustes', { cero: 1, tope: 5 })).json();
    J.ve(e.usd === 0 && e.n === 0 && e.tope === 5, 'la cuenta se puede poner en cero');
    clave = 'otra';
    J.ve(
      (await pide('hola')).code === 'clave_mala' && (await (await fetch(U + '/ia/estado')).json()).clave === 'clave_mala',
      'avisa si la credencial no sirve'
    );
    fs.writeFileSync(path.join(dir, '.env'), 'ANTHROPIC_API_KEY=otra\n');
    delete process.env.ANTHROPIC_API_KEY;
    J.ve((await (await fetch(U + '/ia/estado')).json()).clave === 'ok', 'toma la clave del .env sin volver a abrir');
    // cualquier otro proveedor
    const otro = d =>
        fs.writeFileSync(
          path.join(dir, '.env'),
          Object.entries({ IA_URL: `http://127.0.0.1:${falsa.address().port}/v1`, IA_CLAVE: 'otra', IA_MODELO: 'grande', ...d })
            .map(x => x.join('='))
            .join('\n')
        ),
      dice = async () => (await fetch(U + '/ia/estado')).json();
    otro({ IA_PRECIO: '2,8', IA_MODELO_LIVIANO: 'chico', IA_PRECIO_LIVIANO: '0.2,0.8' });
    await post('/ia/ajustes', { cero: 1, tope: 5 });
    e = await dice();
    J.ve(
      e.clave === 'ok' && e.prov === 'otro' && e.modelos.map(m => m.n).join() === 'grande,chico',
      'se pasa a otro proveedor cambiando el .env'
    );
    z = await pide('hola');
    J.ve(
      z.r[0].dice === 'Hola' && cerca(z.usd, 0.006) && pedidos.at(-1).model === 'grande',
      'otro proveedor contesta y se cuenta a su precio'
    );
    z = await pide('hola', 'quick');
    J.ve(pedidos.at(-1).model === 'chico' && cerca(z.usd, 0.0066), 'y «De a una» usa su modelo liviano');
    J.ve((await pide('piensa')).r[0].id === 1, 'lo que un modelo cuenta que piensa no se toma como respuesta');
    J.ve(
      (await pide('sin saldo')).code === 'sin_saldo' &&
        (await pide('mal pedido')).detalle === 'algo <b>raro</b>' &&
        (await pide('negada')).code === 'refused',
      'sus errores se dicen igual'
    );
    J.ve(Array.isArray((await pide('apurada')).r), 'si pide esperar, espera y vuelve a preguntar');
    otro({ IA_CLAVE: 'mala' });
    J.ve((await dice()).clave === 'clave_mala', 'avisa si su clave no sirve');
    otro({ IA_CLAVE: '' });
    J.ve((await dice()).modelos[0].p.join() === '0,0', 'un modelo en la propia computadora no cuesta nada');
    otro({ IA_URL: 'https://proveedor.test/v1' });
    J.ve((await dice()).clave === 'sin_precio' && (await pide('hola')).code === 'sin_precio', 'sin saber cuánto cobra, no pregunta');
    otro({ IA_URL: 'http://proveedor.test/v1' });
    J.ve((await dice()).clave === 'sin_https', 'no manda una clave sin cifrar');
    otro({ IA_MODELO: '' });
    J.ve((await dice()).clave === 'sin_clave', 'avisa si falta decir el modelo');
    fs.writeFileSync(datos, '{rota');
    J.ve(
      await armar({ puerto: 0, datos }).then(
        () => false,
        x => /No se puede leer/.test(x.message)
      ),
      'si la cuenta no se puede leer, no arranca de cero callado'
    );
  } catch (e) {
    J.ve(false, e.stack);
  }
  J.fin();
  srv.closeAllConnections();
  srv.close();
  falsa.closeAllConnections();
  falsa.close();
  fs.rmSync(dir, { recursive: true, force: true });
})();
