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
  const t = texto.replace(/```(?:json)?/g, ''),
    i = t.search(/[[{]/),
    f = Math.max(t.lastIndexOf(']'), t.lastIndexOf('}'));
  if (i < 0 || f < i) return undefined;
  try {
    return JSON.parse(t.slice(i, f + 1));
  } catch {
    return undefined;
  }
}

export async function armar({ puerto = 8765, raiz = RAIZ, datos = path.join(RAIZ, '.gasto.json'), env = path.join(RAIZ, '.env') } = {}) {
  // ───── la cuenta ─────
  const nueva = () => ({ desde: new Date().toISOString().slice(0, 10), usd: 0, n: 0, lee: 0, esc: 0 });
  let G = { ...nueva(), tope: 10, modelo: 'opus' },
    enCurso = 0;
  if (fs.existsSync(datos)) {
    // una cuenta que no se puede leer no se da por gastada en cero
    try {
      G = { ...G, ...JSON.parse(fs.readFileSync(datos, 'utf8')) };
    } catch {
      throw new Error(`No se puede leer ${datos}, donde está lo gastado. Arreglalo o borralo para empezar la cuenta de nuevo.`);
    }
  }
  const guarda = () => {
    const t = datos + '.tmp';
    fs.writeFileSync(t, JSON.stringify(G, null, 1));
    fs.renameSync(t, datos);
  };
  const suma = c => {
    G.usd += c.usd;
    G.lee += c.lee;
    G.esc += c.esc;
    G.n++;
    guarda();
  };

  // ───── la conexión ─────
  let P = null,
    marca = null,
    buena = 0,
    clave = '';
  function proveedor() {
    // si cambió el .env, se vuelve a armar sin cerrar nada
    let t = '';
    try {
      t = fs.readFileSync(env, 'utf8');
    } catch {
      /* no hay .env */
    }
    if (P && t === marca) return P;
    marca = t;
    buena = 0;
    const e = { ...process.env };
    for (const [k, v] of Object.entries(parseEnv(t))) if (!e[k]) e[k] = v;
    const k = (e.IA_PROVEEDOR || (e.IA_URL ? 'otro' : 'claude')).toLowerCase();
    return (P = (Object.hasOwn(PROVEEDORES, k) ? PROVEEDORES[k] : otro)(e));
  }
  const modelo = p => p.modelos.find(m => m.k === G.modelo) || p.modelos[0];
  function porque(e) {
    if (e && e.code && !(e instanceof Error)) {
      if (e.code === 'clave_mala' || e.code === 'sin_clave') buena = 0;
      return { code: e.code, ...(e.detalle ? { detalle: String(e.detalle).slice(0, 300) } : {}) };
    }
    console.error(e);
    return { code: 'api', detalle: 'error del servidor local' };
  }
  async function estado() {
    const p = proveedor();
    if (Date.now() - buena > 6e5) {
      try {
        await p.prueba();
        buena = Date.now();
        clave = 'ok';
      } catch (e) {
        clave = porque(e).code;
      }
    }
    return {
      local: 1,
      clave,
      ...G,
      prov: p.id,
      nombre: p.nombre,
      modelo: modelo(p).k,
      modelos: p.modelos.map(m => ({ k: m.k, n: m.n, p: m.p })),
      liviano: p.modelos.find(m => m.k === p.liviano).n
    };
  }

  async function pide(t, tier, corta) {
    const p = proveedor(),
      liviano = tier === 'quick',
      k = liviano ? p.liviano : modelo(p).k,
      aparta = p.cuesta(k, Math.ceil(t.length / 3), HABITUAL);
    if (aparta > 0 && G.usd + enCurso + aparta > G.tope) return { code: 'tope' };
    enCurso += aparta;
    try {
      const r = await p.pide({ k, t, liviano, corta });
      suma(r);
      buena = Date.now();
      clave = 'ok';
      if (r.negada) return { code: 'refused' };
      const z = lee(r.txt);
      return z === undefined ? { code: 'invalid_json' } : { r: z };
    } catch (e) {
      // cortada por larga o mal escrita: el juego la vuelve a pedir
      if (e && e.gasto) suma(e.gasto);
      return porque(e);
    } finally {
      enCurso -= aparta;
    }
  }

  // ───── el servidor ─────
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
  const DEL_JUEGO = new Set(['motor', 'pueblo', 'pantalla', 'agentes', 'tres']); // lo único que se sirve, además de index.html
  function archivo(q, r, ruta) {
    let p;
    try {
      p = decodeURIComponent(ruta).split('/').filter(Boolean);
    } catch {
      p = ['..'];
    }
    if (!p.length) p = ['index.html'];
    const f = path.join(raiz, ...p),
      ok =
        !p.some(x => x.startsWith('.') || /[\\\0]/.test(x)) &&
        (p.length === 1 ? p[0] === 'index.html' : DEL_JUEGO.has(p[0])) &&
        TIPO[path.extname(f)];
    fs.stat(f, (e, s) => {
      if (!ok || e || !s.isFile()) {
        r.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
        r.end('No está.');
        return;
      }
      const h = {
        'content-type': TIPO[path.extname(f)],
        'cache-control': 'no-cache',
        etag: `"${s.size.toString(36)}-${Math.round(s.mtimeMs).toString(36)}"`
      };
      if (q.headers['if-none-match'] === h.etag) {
        r.writeHead(304, h);
        r.end();
        return;
      }
      r.writeHead(200, { ...h, 'content-length': s.size });
      if (q.method === 'HEAD') r.end();
      else
        fs.createReadStream(f)
          .on('error', () => r.destroy())
          .pipe(r);
    });
  }
  const cuerpo = q =>
    new Promise((si, no) => {
      let n = 0;
      const l = [];
      q.on('data', d => {
        n += d.length;
        if (n > 4e6) {
          no(new Error('largo'));
          q.destroy();
        } else l.push(d);
      });
      q.on('end', () => {
        try {
          si(JSON.parse(Buffer.concat(l).toString('utf8')));
        } catch (e) {
          no(e);
        }
      });
      q.on('error', no);
    });
  const manda = (r, n, d) => {
    r.writeHead(n, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    r.end(JSON.stringify(d));
  };
  const srv = http.createServer(async (q, r) => {
    const pto = srv.address().port,
      casas = [`localhost:${pto}`, `127.0.0.1:${pto}`],
      ruta = q.url.split('?')[0];
    if (!casas.includes(q.headers.host)) {
      manda(r, 403, { code: 'afuera' });
      return;
    } // otra página no puede hacerse pasar por este servidor
    if (!ruta.startsWith('/ia/')) {
      if (q.method === 'GET' || q.method === 'HEAD') archivo(q, r, ruta);
      else manda(r, 405, { code: 'no' });
      return;
    }
    const o = q.headers.origin,
      sitio = q.headers['sec-fetch-site']; // ni gastar la cuenta desde otra pestaña
    if (
      (o && !casas.some(c => o === 'http://' + c)) ||
      (sitio && sitio !== 'same-origin' && sitio !== 'none') ||
      (q.method === 'POST' && !/^application\/json/.test(q.headers['content-type'] || ''))
    ) {
      manda(r, 403, { code: 'afuera' });
      return;
    }
    if (q.method === 'GET' && ruta === '/ia/estado') {
      manda(r, 200, await estado());
      return;
    }
    if (q.method !== 'POST') {
      manda(r, 405, { code: 'no' });
      return;
    }
    let d;
    try {
      d = await cuerpo(q);
    } catch {
      if (!r.destroyed) manda(r, 400, { code: 'pedido' });
      return;
    }
    if (!d || typeof d !== 'object') {
      manda(r, 400, { code: 'pedido' });
      return;
    }
    if (ruta === '/ia/ajustes') {
      if (proveedor().modelos.some(m => m.k === d.modelo)) G.modelo = d.modelo;
      if (Number.isFinite(d.tope) && d.tope >= 0) G.tope = Math.min(d.tope, 1000);
      if (d.cero) Object.assign(G, nueva());
      guarda();
      manda(r, 200, await estado());
      return;
    }
    if (ruta !== '/ia/pide' || typeof d.t !== 'string' || !d.t) {
      manda(r, 404, { code: 'pedido' });
      return;
    }
    r.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    let corta = null,
      ido = false; // una respuesta larga tarda: cada tanto va un espacio, para que el navegador no la dé por perdida
    const late = setInterval(() => r.write(' '), 10000);
    r.write(' ');
    r.on('close', () => {
      clearInterval(late);
      if (!r.writableFinished) {
        ido = true;
        if (corta) corta();
      }
    });
    const z = await pide(d.t, d.tier, f => {
      corta = f;
      if (ido) f();
    });
    clearInterval(late);
    if (!ido) r.end(JSON.stringify({ ...z, usd: G.usd, tope: G.tope, n: G.n }));
  });
  await new Promise((si, no) => {
    srv.once('error', no);
    srv.listen(puerto, '127.0.0.1', si);
  });
  srv.estado = estado;
  return srv;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const puerto = +process.env.PUERTO || 8765;
  try {
    const s = await armar({ puerto }),
      e = await s.estado();
    console.log(`\nEconomía Espejo está en http://localhost:${puerto}\n`);
    console.log(
      e.clave === 'ok'
        ? `Conectado con ${e.nombre} (${e.modelos.find(m => m.k === e.modelo).n}). Van US$ ${e.usd.toFixed(2)} de un tope de US$ ${e.tope}.`
        : 'Todavía no hay una IA conectada. El juego anda igual, con sus reglas. Para conectarla: el menú del juego, en «Conexión con la IA», o docs/CONECTAR.md.'
    );
    console.log('Para cerrarlo: Ctrl+C.\n');
  } catch (e) {
    console.error(
      e.code === 'EADDRINUSE'
        ? `El puerto ${puerto} ya está ocupado: quizás el juego ya está abierto en otra terminal. Para usar otro: PUERTO=8080 npm start`
        : e.message
    );
    process.exit(1);
  }
}
