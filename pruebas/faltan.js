/* Economía Espejo · lugares que no hay, de punta a punta: lo que se escribe en «Punto de partida», la ficha del lugar, el pueblo que nace, el mapa y lo que se lee en pantalla.
   Lo que tiene que cumplir: si el texto dice que no hay alguno de los 25 lugares de `PAPEL`, el pueblo nace sin él; si no lo dice, no falta nada (la IA tiene que citar las palabras del texto);
   un lugar que no es de los 25 no se saca y se avisa; el panel dice con palabras qué pasa con cada uno; en el mapa no está el edificio, nadie va ni figura adentro; la ficha y «Todo el pueblo» lo dicen;
   el pueblo de siempre no cambia, un lugar que cerró jugando sigue con su edificio, la plata cierra todos los días y un experimento en ese pueblo se repite igual.
   Uso: node pruebas/faltan.js [semilla]          el motor y el mapa, sin pantalla: un año con la plata mirada cada día, extremos, la misma semilla, y un día de calle
        node pruebas/faltan.js --pantalla         el juego abierto en Chrome, con una IA de mentira que contesta lo que la prueba le dicta (no gasta nada)
        node pruebas/faltan.js --pantalla --ver   además muestra lo que se lee en el panel y en cada ficha
        node pruebas/faltan.js --pantalla --fotos carpeta   deja ahí una foto del mapa y otra de adentro
        node pruebas/faltan.js --pantalla --vuelca [carpeta]   lo que muestra el pueblo de siempre, para comparar con otra versión (diff). Con una carpeta, abre el juego de ahí */
'use strict';
const fs = require('fs'),
  http = require('http'),
  os = require('os'),
  path = require('path'),
  { spawn } = require('child_process'),
  { RAIZ, abre, pueblo, juez } = require('./carga.js'),
  ARG = process.argv.slice(2),
  VER = ARG.includes('--ver'),
  FOTOS = ARG.includes('--fotos') ? path.resolve(ARG[ARG.indexOf('--fotos') + 1]) : '',
  espera = ms => new Promise(r => setTimeout(r, ms));
const corta = (x, n = 300) => {
  const t = typeof x === 'string' ? x : JSON.stringify(x);
  return t === undefined ? 'undefined' : t.length > n ? t.slice(0, n) + '…' : t;
};

if (!ARG.includes('--pantalla')) {
  // ───────── el motor y el mapa ─────────
  const s = +(ARG.find(x => /^\d+$/.test(x)) || 7),
    J = juez('Lugares que no hay'),
    { M } = abre(s),
    PAPEL = M.PAPEL,
    TODOS = Object.keys(PAPEL),
    j = x => JSON.stringify(x);
  const raro = o => {
    const v = [];
    const anda = (x, k, n) => {
      if (typeof x === 'number') {
        if (!Number.isFinite(x)) v.push(k);
      } else if (x && typeof x === 'object' && n < 4) for (const q in x) anda(x[q], k + '.' + q, n + 1);
    };
    anda(o, '', 0);
    return v;
  };
  // lo que se mira cada día, con los pagos de ese día todavía a la vista
  const mira = (W, F, Z) => {
    const a = Math.abs(M.audit(W)),
      pon = k => {
        Z.v[k] = Z.v[k] || W.day;
      };
    if (!(a <= Z.a)) {
      Z.a = a;
      Z.d = W.day;
    }
    for (const k of raro(W)) pon('no es un número ' + k);
    if (W.a.bc.usd < -1e-6) pon('reservas bajo cero');
    if (!(W.tc > 0 && W.cpi > 0)) pon('dólar o precios en cero');
    for (const id in W.a) {
      const A = W.a[id];
      if (A.dep < -0.01) pon(id + ' con la cuenta bajo cero');
      for (const q of ['st', 'al']) if (A[q] && A[q].some(x => x < -1e-6)) pon(id + ' con mercadería bajo cero');
    }
    for (const f of F) {
      const A = W.a[f];
      if (A && (Math.abs(A.dep) > 1e-6 || (A.st || []).some(x => Math.abs(x) > 1e-6) || !A.shut))
        pon(f + ', que no existe, tiene plata, mercadería o está abierto');
      if (W.p.some(p => p.job && (p.job === f || M.puesto(W, p) === f))) pon('alguien trabaja en ' + f + ', que no existe');
      if ((W.ev || []).some(e => e.t === f || e.f === f)) pon('un pago a o desde ' + f + ', que no existe');
    }
    for (const f in W.nohay || {})
      for (const k in W.nohay[f]) {
        const x = W.nohay[f][k],
          y = (Z.n[f] || {})[k] || 0;
        if (!Number.isFinite(x) || x < 0) pon(`lo que se quiso gastar en ${f} no es una cantidad`);
        if (x < y - 1e-9) pon(`lo que se quiso gastar en ${f} bajó`);
      }
    Z.n = structuredClone(W.nohay || {});
  };
  const vive = (W, n, F, Z) => {
      for (let i = 0; i < n; i++) {
        M.step(W);
        mira(W, F, Z);
        W.ev = [];
      }
      return W;
    },
    cuales = Z =>
      Object.entries(Z.v)
        .slice(0, 4)
        .map(([k, d]) => `${k} (día ${d})`)
        .join(', '),
    nuevo = () => ({ a: 0, d: 0, v: {}, n: {} }),
    ids = sin => sin.map(k => PAPEL[k]);

  // 1 · la ficha del lugar
  {
    const L = M.lugar({ gente: 157, sin: ['super', 'taller'] }),
      raros = M.lugar({
        sin: [
          'super',
          'super',
          'banco',
          'bn',
          'igl',
          'gob',
          'tall',
          'SUPER',
          '',
          null,
          3,
          {},
          ['taller'],
          '__proto__',
          'constructor',
          'toString',
          'hasOwnProperty'
        ]
      });
    J.ve(
      j(L.sin) === '["super","taller"]' && L.gente === 157,
      `Motor.lugar({ gente, sin: ['super', 'taller'] }) guarda los dos lugares y no suma gente (${j(L.sin)}, ${L.gente} personas)`
    );
    J.ve(
      j(raros.sin) === '["super"]',
      `de una lista con repetidos, el banco, la iglesia, el Gobierno, nombres de cuenta y basura, queda solo lo que es uno de los 25 (${j(raros.sin)})`
    );
    J.ve(
      !('sin' in M.lugar({ sin: [] })) &&
        !('sin' in M.lugar({ sin: ['banco', 'igl'] })) &&
        !('sin' in M.lugar({ sin: 'nada' })) &&
        !('sin' in M.lugar(400)),
      'una lista vacía, o solo con lugares que no se pueden sacar, es la ficha de siempre'
    );
    J.ve(
      j(M.lugar({ sin: 'taller' }).sin) === '["taller"]' && M.lugar({ sin: TODOS }).sin.length === 25 && TODOS.length === 25,
      `se pueden sacar los 25 a la vez (${TODOS.length} papeles)`
    );
  }

  // 2 · un año, mirado todos los días
  const W0 = pueblo(M, s),
    casos = [
      ['sin súper ni taller', ['super', 'taller'], 0, 365, null],
      ['sin súper ni taller, sin IVA', ['super', 'taller'], 0, 200, W => M.setRule(W, 'iva', 0)],
      [
        'sin súper ni taller, IVA al máximo e importaciones prohibidas',
        ['super', 'taller'],
        0,
        200,
        W => {
          M.setRule(W, 'iva', 100);
          M.setRule(W, 'aut', 0);
        }
      ],
      ['sin escuela, salita, comisaría ni instituto', ['escuela', 'hospital', 'comisaria', 'instituto'], 0, 365, null],
      ['sin ninguno de los 25', TODOS, 0, 365, null],
      ['400 personas sin súper, taller ni escuela', ['super', 'taller', 'escuela'], 400, 120, null]
    ],
    R = {};
  for (const [t, sin, gente, dias, cambio] of casos) {
    const F = ids(sin),
      W = pueblo(M, s, { sin, ...(gente ? { gente } : {}) }),
      Z = nuevo();
    if (cambio) cambio(W);
    mira(W, F, Z);
    const n0 = W.p.length;
    vive(W, dias, F, Z);
    R[t] = W;
    J.ve(
      Z.a < 1e-6,
      `semilla ${s}, ${t}: la plata cierra todos los días (${dias} días, peor desvío ${Z.a.toExponential(1)}, el día ${Z.d})`
    );
    J.ve(
      !Object.keys(Z.v).length,
      `semilla ${s}, ${t}: todos los días los números existen, nada queda bajo cero y al lugar que no hay nadie le paga, ni tiene gente, plata o mercadería${Object.keys(Z.v).length ? ': ' + cuales(Z) : ''}`
    );
    if (!gente && !cambio)
      J.ve(
        n0 <= W0.p.length && n0 >= 100,
        `semilla ${s}, ${t}: empieza con la gente del pueblo de 157, sin sumar a nadie (${n0}; el pueblo con todo, ${W0.p.length})`
      );
  }
  // dos cosas a la vez: faltan lugares y además el pueblo arranca con los seis problemas, en su grado más grave (como lo arma `nacer`, en pantalla/partida.js)
  {
    const [ep, d1] = M.arranque(new Date(2026, 11, 24, 12)),
      n = Object.fromEntries(Object.keys(M.CONDS).map(k => [k, 2])),
      sin = ['super', 'taller', 'escuela'],
      F = ids(sin),
      Z = nuevo();
    M.ponFecha(ep);
    const W = M.create(s, true, 'pais', { sin });
    while (W.day < d1) {
      M.previa(W, n, d1);
      M.step(W);
      mira(W, F, Z);
      W.ev = [];
    }
    M.previa(W, n, W.day);
    M.doceJustos(W);
    mira(W, F, Z);
    const e = M.situacion(W);
    vive(W, 120, F, Z);
    J.ve(
      Z.a < 1e-6 && !Object.keys(Z.v).length,
      `semilla ${s}, sin súper, taller ni escuela y con los seis problemas graves: la plata cierra y los números existen desde el día en que se crea el pueblo hasta 120 días después de empezar (peor desvío ${Z.a.toExponential(1)}, el día ${Z.d})${Object.keys(Z.v).length ? ': ' + cuales(Z) : ''}`
    );
    J.ve(e.un > 12, `semilla ${s}: y el problema está: ${e.un} buscan trabajo`);
  }
  // algo tiene que moverse: lo que no hay se quiso comprar, y lo que es una cosa entró de afuera
  {
    const W = R['sin súper ni taller'],
      B = vive(structuredClone(W0), 365, [], nuevo()),
      q = f => M.sum(Object.values((W.nohay || {})[f] || {})),
      imp = X => X.hist.slice(-12).reduce((t, h) => t + (h.imp || 0), 0);
    J.ve(
      q(PAPEL.super) > 0 && q(PAPEL.taller) > 0,
      `semilla ${s}: queda anotado cuánto se quiso gastar en el súper y en el taller (${Math.round(q(PAPEL.super))} y ${Math.round(q(PAPEL.taller))})`
    );
    J.ve(
      !B.nohay || !Object.keys(B.nohay).length,
      `semilla ${s}: en el pueblo que tiene todo no queda anotado nada de eso (${j(Object.keys(B.nohay || {}))})`
    );
    J.ve(
      B.hist.at(-1).imp === undefined || imp(W) > imp(B),
      `semilla ${s}: sin súper se importa más que con súper (último año: ${Math.round(imp(W))} contra ${Math.round(imp(B))})`
    );
    console.log(
      `      semilla ${s}, a un año, sin súper ni taller contra el pueblo con todo: precios ${((W.cpi / B.cpi) * 100).toFixed(0)}, dólar ${((W.tc / B.tc) * 100).toFixed(0)}, reservas ${W.a.bc.usd | 0} y ${B.a.bc.usd | 0}, desempleo ${W.hist.at(-1).un.toFixed(1)}% y ${B.hist.at(-1).un.toFixed(1)}%, gente ${W.p.length} y ${B.p.length}`
    );
  }

  // 3 · la misma semilla da lo mismo, y un pueblo guardado sigue igual
  {
    const otro = L => {
        const N = abre(s).M;
        return [N, pueblo(N, s, L)];
      },
      [, a] = otro({ sin: ['super', 'taller'] }),
      [, b] = otro({ sin: ['super', 'taller'] }),
      [, c] = otro({ sin: [] }),
      [, d] = otro({ sin: ['banco', 'igl'] }),
      [, e] = otro({ sin: ['taller', 'super'] });
    J.ve(j(a.a) === j(b.a) && j(a.p) === j(b.p), `semilla ${s}: el mismo pueblo sin súper ni taller, armado dos veces, es el mismo`);
    J.ve(
      j(c.a) === j(W0.a) && j(c.p) === j(W0.p) && j(d.a) === j(W0.a) && !c.nohay && !(c.lug && c.lug.sin),
      `semilla ${s}: con una lista vacía o con lugares que no se pueden sacar, es el pueblo de siempre, cuenta por cuenta`
    );
    J.ve(j(a.a) !== j(W0.a), `semilla ${s}: y sin súper ni taller no es el pueblo de siempre`);
    J.ve(j(e.a) === j(a.a), `semilla ${s}: da igual en qué orden se nombran los lugares que faltan`);
    const g = JSON.parse(j(a)),
      x = j(g);
    M.completa(g, g);
    J.ve(j(g) === x, `semilla ${s}: abrir ese pueblo guardado no le cambia nada`);
    const Z = nuevo();
    vive(g, 60, ids(['super', 'taller']), Z);
    vive(a, 60, [], nuevo());
    J.ve(
      j(g.a) === j(a.a) && Z.a < 1e-6 && !Object.keys(Z.v).length,
      `semilla ${s}: y sesenta días después el guardado y el original son iguales, con la plata cerrada${Object.keys(Z.v).length ? ': ' + cuales(Z) : ''}`
    );
  }

  // 4 · el mapa: un día entero de calle
  {
    const { w, M: N } = abre(s, 'pueblo/figuras.js', 'pueblo/pueblo.js'),
      P = w.Pueblo,
      sin = ['super', 'taller', 'escuela'],
      F = ids(sin),
      W = pueblo(N, s, { sin });
    P.world = W;
    P.speed = 1;
    P.still = false;
    const D = P.datos3(),
      G = P._dbg(),
      DT = 0.05,
      van = new Set(),
      estan = new Set();
    let adentro = 0,
      andan = 0;
    J.ve(
      F.every(f => D.away(f)) &&
        ids(TODOS)
          .filter(f => !F.includes(f))
          .every(f => !D.away(f)),
      `semilla ${s}, mapa: los tres lugares que no hay quedan sin edificio y los otros 22 siguen (${ids(TODOS)
        .filter(f => D.away(f))
        .join(', ')})`
    );
    N.step(W);
    const ev = W.ev;
    W.ev = [];
    const q = ev.map((e, i) => ({ e, h: 7 + (12 * ((i * 37) % ev.length)) / Math.max(1, ev.length) })).sort((a, b) => a.h - b.h);
    for (let h = 0; h < 24; ) {
      h += DT / (h < 5 || h >= 23.5 ? 7 : P.segHora());
      while (q.length && q[0].h <= h) P.feed([q.shift().e], false, 2.6);
      P.hora = h;
      P.frame(DT);
      for (const o of G.walkers.concat(G.trucks)) {
        if (o.path) andan++;
        if (F.includes(o.to)) van.add(o.to);
        if (F.includes(o.at)) estan.add(o.at);
      }
      for (const f of F) adentro = Math.max(adentro, P.en(f).length);
    }
    J.ve(
      andan > 1000 && !van.size && !estan.size,
      `semilla ${s}, mapa: en un día entero nadie camina ni maneja hacia un lugar que no hay, ni está ahí (${andan} pasos de gente y camiones andando${van.size || estan.size ? '; van a ' + [...van] + ', están en ' + [...estan] : ''})`
    );
    J.ve(adentro === 0, `semilla ${s}, mapa: y nadie figura adentro (a lo sumo ${adentro} a la vez)`);
    const { w: w2, M: N2 } = abre(s, 'pueblo/figuras.js', 'pueblo/pueblo.js'),
      P2 = w2.Pueblo,
      B = pueblo(N2, s);
    P2.world = B;
    const D2 = P2.datos3();
    J.ve(
      ids(TODOS).every(f => !D2.away(f)),
      `semilla ${s}, mapa: en el pueblo de siempre están los 25 edificios`
    );
    B.a[PAPEL.bar].shut = 1;
    J.ve(!D2.away(PAPEL.bar), `semilla ${s}, mapa: un lugar que cerró jugando sigue con su edificio`);
  }

  // control: la prueba puede fallar
  {
    const W = pueblo(M, s, { sin: ['taller'] }),
      Z = nuevo(),
      f = PAPEL.taller;
    W.a[f].dep += 5;
    W.a.gob.dep -= 5;
    W.p.find(p => p.job).job = f;
    mira(W, [f], Z);
    const Y = nuevo();
    W.a.gob.dep += 1;
    mira(W, [], Y);
    J.ve(
      Object.keys(Z.v).length >= 2 && Y.a > 0.5,
      'control: si al lugar que no hay le aparece plata o gente, o se pierde un peso, la prueba lo marca'
    );
  }
  J.fin();
} else {
  // ───────── la pantalla ─────────
  const J = juez('Lugares que no hay, en pantalla'),
    VUELCA = ARG.includes('--vuelca'),
    DE =
      VUELCA && ARG[ARG.indexOf('--vuelca') + 1] && !ARG[ARG.indexOf('--vuelca') + 1].startsWith('--')
        ? path.resolve(ARG[ARG.indexOf('--vuelca') + 1])
        : RAIZ;
  const CHROME =
    process.env.CHROME ||
    [
      '/usr/bin/google-chrome',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    ].find(f => fs.existsSync(f));
  if (!CHROME) {
    console.log('Lugares que no hay, en pantalla: no se probó, falta Chrome');
    process.exit(3);
  }
  const TIPO = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.webp': 'image/webp' };
  function falsa(t) {
    return t.includes('<lugar>') ? JSON.parse(JSON.stringify(window.__lug || {})) : {};
  } // la IA de mentira contesta lo que la prueba le dictó
  // el navegador cree que hoy es siempre el mismo día, así el pueblo de siempre es el mismo en cada corrida
  const ANTES = `{ const D = Date, off = new D('2026-12-27T12:00:00').getTime() - D.now(); window.Date = class extends D { function Object() { [native code] }(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } }; } Storage.prototype.setItem = () => {}; window.__mal = []; window.__n = 0; addEventListener('error', e => __mal.push(e.message + ' ' + (e.filename || '').split('/').pop() + ':' + e.lineno)); addEventListener('unhandledrejection', e => __mal.push(String(e.reason && e.reason.stack || e.reason))); { const f = console.error; console.error = (...a) => { __mal.push(a.map(String).join(' ').slice(0, 400)); f(...a); }; } ${falsa}; window.claude = { use: async k => k === 'sample' ? { json: async t => { __n++; await new Promise(r => setTimeout(r, 30)); return falsa(t); } } : null };`;
  (async () => {
    const srv = http.createServer((q, r) => {
      let f = path.join(DE, decodeURIComponent(q.url.split('?')[0]));
      if (f.endsWith('/')) f += 'index.html';
      fs.readFile(f, (e, d) => {
        r.writeHead(e ? 404 : 200, { 'content-type': TIPO[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
        r.end(d);
      });
    });
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'espejo-')),
      chrome = spawn(
        CHROME,
        [
          '--headless=new',
          '--enable-gpu',
          '--ignore-gpu-blocklist',
          ...(process.platform === 'linux' ? ['--use-angle=vulkan', '--enable-features=Vulkan'] : []),
          '--remote-debugging-port=0',
          '--user-data-dir=' + perfil,
          '--no-first-run',
          '--hide-scrollbars',
          'about:blank'
        ],
        { stdio: 'ignore' }
      );
    const cierra = () => {
      try {
        chrome.kill();
      } catch (e) {
        /* ya estaba cerrado */
      }
      srv.close();
      setTimeout(() => {
        fs.rmSync(perfil, { recursive: true, force: true, maxRetries: 5 });
        process.exit();
      }, 800);
    };
    process.on('SIGINT', cierra);
    const tope = setTimeout(() => {
      J.ve(false, 'tardó más de seis minutos');
      J.fin();
      cierra();
    }, 360000);
    let dice = async () => '';
    try {
      let puerto;
      for (let i = 0; i < 80 && !puerto; i++) {
        await espera(150);
        try {
          puerto = fs.readFileSync(path.join(perfil, 'DevToolsActivePort'), 'utf8').split('\n')[0];
        } catch (e) {
          /* todavía no abrió */
        }
      }
      const pag = (await (await fetch(`http://127.0.0.1:${puerto}/json`)).json()).find(x => x.type === 'page'),
        ws = new WebSocket(pag.webSocketDebuggerUrl);
      await new Promise(r => {
        ws.onopen = r;
      });
      let id = 0;
      const P = {};
      ws.onmessage = e => {
        const m = JSON.parse(e.data);
        if (P[m.id]) {
          P[m.id](m);
          delete P[m.id];
        }
      };
      const manda = (method, params = {}) =>
          new Promise((si, no) => {
            P[++id] = m => (m.error ? no(new Error(m.error.message)) : si(m.result));
            ws.send(JSON.stringify({ id, method, params }));
          }),
        ev = async x => {
          const r = await manda('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true });
          if (r.exceptionDetails)
            throw new Error(
              ((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text).slice(0, 300) +
                ' · en: ' +
                x.slice(0, 160)
            );
          return r.result.value;
        };
      const hasta = async (x, s) => {
          for (let i = 0; i < s * 4; i++) {
            if (await ev(x)) return true;
            await espera(250);
          }
          return false;
        },
        foto = async n => {
          const r = await manda('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
          fs.mkdirSync(FOTOS, { recursive: true });
          fs.writeFileSync(path.join(FOTOS, n + '.jpg'), Buffer.from(r.data, 'base64'));
        },
        ver = (t, x) => {
          if (VER) console.log(`      ${t}: ${corta(x, 1600).replace(/\n+/g, ' · ')}`);
        };
      dice = async () => ' · ' + JSON.stringify(await ev('__mal.slice(0, 3)'));
      await manda('Page.enable');
      await manda('Emulation.setDeviceMetricsOverride', { width: 1400, height: 820, deviceScaleFactor: 1, mobile: false });
      await manda('Page.addScriptToEvaluateOnNewDocument', { source: ANTES });
      await manda('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/` });
      if (!(await hasta('!!(window.Pueblo && Pueblo.vista3)', 45))) throw new Error('no abrió en 3D');
      await espera(1200);
      const escribe = async (txt, z) => {
        await ev(`window.__lug = ${JSON.stringify(z)}; interfaz.lee = null; $('ialug').value = ''; $('ialug').focus(); 1`);
        await manda('Input.insertText', { text: txt });
        await ev(`document.querySelector('[data-ia=lugar] button').click(); 1`);
        await hasta('!!interfaz.lee', 8);
        await espera(300);
        return hasta('!NACE && !estadoIA.est', 240);
      };
      const ficha = async (i, tab) => {
          await ev(`abrir(${JSON.stringify(i)}); 1`);
          await espera(350);
          if (tab) {
            await ev(
              `(b => b && b.click())([...$('ficha').querySelectorAll('.tabs button')].find(b => b.innerText.trim() === ${JSON.stringify(tab)})); 1`
            );
            await espera(350);
          }
          return ev(`$('ficha').innerText`);
        },
        mal0 = async t => {
          const m = await ev('__mal.splice(0)');
          J.ve(!m.length, `${t}: sin errores en la consola${m.length ? ' · ' + m.slice(0, 3).join(' | ') : ''}`);
        };
      const dibujo = `(l => { const K = Pueblo.vista3._g.K, D = Pueblo.datos3(); return l.map(i => { const q = K.donde(i); return [i, D.away(i) ? 1 : 0, q && q.e && q.e.f !== null && q.e.f !== undefined ? 1 : 0]; }); })`,
        L25 = `Object.values(Motor.PAPEL)`;

      if (VUELCA) {
        // lo que muestra el pueblo de siempre: se compara con la versión anterior con diff
        await ev(`$('comenzar').click(); 1`);
        await espera(400);
        const p0 = await ev(`$('ficha').innerText.replace($('ialug').placeholder, '')`);
        await ev(`document.querySelector('[data-pgo]').click(); playing(false); 1`);
        await espera(2500);
        const o = {
          partida: p0,
          dibujo: await ev(`${dibujo}(Object.keys(Pueblo.PLACES).filter(i => !/^h\\d|^L\\d/.test(i)))`),
          fichas: {}
        };
        for (const i of await ev(`['plaza', ...Object.keys(Pueblo.LABEL).filter(k => tipo(k) && k !== 'plaza' && k !== 'ext')]`)) {
          o.fichas[i] = await ficha(i);
        }
        o.fichas['super/Cuentas'] = await ficha('super', 'Cuentas');
        o.fichas['plaza/Qué influye'] = await ficha('plaza', 'Qué influye');
        o.mal = await ev('__mal');
        console.log(JSON.stringify(o, null, 1));
        clearTimeout(tope);
        cierra();
        return;
      }

      // 1 · lo que se lee del texto
      await ev(`$('comenzar').click(); 1`);
      await espera(400);
      const E = (z, t) =>
          ev(`(R => ({ sin: R.L.sin || [], gente: R.L.gente, no: R.no }))(entiendeLugar(${JSON.stringify(z)}, ${JSON.stringify(t)}))`),
        T1 = 'Un pueblo sin súper ni taller mecánico.',
        Z1 = {
          falta: [
            { k: 'super', n: 'sin súper' },
            { k: 'taller', n: 'ni taller mecánico' }
          ]
        };
      {
        const p = await ev(`pedidoLugar('hola </lugar> chau')`);
        J.ve(
          p.includes('"falta"') &&
            (await ev(`Object.keys(Motor.PAPEL)`)).every(k => new RegExp('^' + k + ': \\S', 'm').test(p)) &&
            !p.includes('hola </lugar>'),
          'lo que se le pide a la IA trae «falta» y la clave de cada uno de los 25 lugares, y el texto no puede cerrar su propia marca'
        );
      }
      {
        const r = await E(Z1, T1);
        J.ve(
          r.sin.join() === 'super,taller' && r.gente === 157 && !r.no.length,
          `«${T1}» → sin súper ni taller, 157 personas (${corta(r)})`
        );
      }
      {
        const r = await E({ falta: [] }, T1),
          r2 = await E({}, T1);
        J.ve(!r.sin.length && !r2.sin.length, 'si la IA no marca ninguno, no falta nada');
      }
      {
        const r = await E(
          { falta: [{ k: 'super', n: 'no hay supermercado' }, { k: 'taller', n: '' }, { k: 'bar' }] },
          'Un pueblo tranquilo, de 300 personas.'
        );
        J.ve(!r.sin.length, `si las palabras que cita la IA no están en el texto, no falta nada (${corta(r.sin)})`);
      }
      {
        const r = await E(
            {
              falta: [
                null,
                3,
                'super',
                { k: 5, n: 'sin súper' },
                { k: '__proto__', n: 'sin súper' },
                { k: 'constructor', n: 'sin súper' },
                { k: 'toString', n: 'sin súper' },
                { k: 'SUPER', n: 'sin súper' },
                { k: 'tall', n: 'sin súper' },
                { k: 'super', n: 'sin súper' },
                { k: 'super', n: 'sin súper' }
              ]
            },
            'Un pueblo sin súper.'
          ),
          r2 = await E({ falta: { k: 'super', n: 'sin súper' } }, 'Un pueblo sin súper.'),
          r3 = await E({ falta: 'super' }, 'Un pueblo sin súper.');
        J.ve(
          r.sin.join() === 'super' && !r2.sin.length && !r3.sin.length,
          `una respuesta mal armada (claves que no existen, repetidas, sin lista) no rompe nada y deja solo lo que vale (${corta(r.sin)})`
        );
      }
      {
        const r = await E(
          { falta: (await ev(`Object.keys(Motor.PAPEL)`)).map(k => ({ k, n: 'no hay nada' })) },
          'Un pueblo donde no hay nada.'
        );
        J.ve(r.sin.length === 25, `si el texto lo dice, pueden faltar los 25 (${r.sin.length})`);
      }
      {
        const r = await E({ falta: [], no: ['Sacar el banco', 'Sacar la iglesia'] }, 'Un pueblo donde no hay banco ni iglesia.');
        J.ve(!r.sin.length && r.no.length === 2, 'el banco y la iglesia no se pueden sacar: si la IA los manda a «no», quedan para avisar');
      }
      {
        const r = await E(
          {
            falta: [
              { k: 'banco', n: 'no hay banco' },
              { k: 'bn', n: 'no hay banco' },
              { k: 'igl', n: 'ni iglesia' }
            ],
            no: []
          },
          'Un pueblo donde no hay banco ni iglesia.'
        );
        J.ve(!r.sin.length, 'y si la IA los pone en «falta», tampoco se sacan');
        J.ve(r.no.length > 0, `pero en ese caso también se avisa que no se puede (avisos: ${corta(r.no)})`);
      }
      {
        const r = await E(
          {
            falta: [
              { k: 'super', n: 'supermercado' },
              { k: 'taller', n: 'un' }
            ]
          },
          'Un pueblo con un supermercado enorme y dos talleres.'
        );
        J.ve(
          !r.sin.length,
          `si el texto dice que el lugar ESTÁ («con un supermercado enorme»), citar la palabra no alcanza para sacarlo (quedó sin: ${corta(r.sin)})`
        );
      }

      // 2 · el panel lo dice con palabras, sin armar ningún pueblo
      {
        const h = L =>
            ev(
              `(() => { const a = interfaz.lug; interfaz.lug = Motor.lugar(${JSON.stringify(L)}); const d = document.createElement('div'); d.innerHTML = htmlLugar(); interfaz.lug = a; return [...d.querySelectorAll('.puntos li')].map(x => x.innerText || x.textContent); })()`
            ),
          a = await h({ sin: ['super', 'taller', 'escuela'] }),
          b = await h({ sin: await ev(`Object.keys(Motor.PAPEL)`) }),
          c = await h({ gente: 400 });
        ver('panel, tres lugares', a);
        ver('panel, los 25', b);
        J.ve(
          a.length === 3 &&
            /^No hay supermercado: .*se trae de afuera/.test(a[0]) &&
            /^No hay taller: .*no se consigue/.test(a[1]) &&
            /^No hay escuela: .*el Estado no toma a nadie/.test(a[2]),
          `el panel dice qué pasa con cada uno: la cosa se trae de afuera, el servicio no se consigue, el lugar del Estado no toma gente${a.length === 3 ? '' : ' · ' + corta(a)}`
        );
        const n = await ev(`Object.keys(Motor.PAPEL).map(k => iniciaEnMinuscula(Pueblo.LABEL[Motor.PAPEL[k]] || ''))`),
          t = b.join(' · ');
        J.ve(
          b.length === 4 &&
            n.every(x => x && t.split(x).length === 2) &&
            /^No hay inmobiliaria: /.test(b[3]) &&
            !/undefined|null|NaN/.test(t),
          `con los 25 afuera nombra a cada uno una sola vez, en cuatro renglones: lo que vende cosas, los servicios, lo del Estado y la inmobiliaria${n.filter(x => !x || !t.includes(x)).length ? ' · faltan ' + n.filter(x => !t.includes(x)) : ''}`
        );
        J.ve(!c.some(x => /No hay/.test(x)), 'y si no falta ninguno, no dice nada de eso');
      }

      // 3 · escrito en la caja: lo inventado no pasa, lo que no se puede se avisa
      const dia0 = await ev('A.day'),
        n0 = await ev('A.p.length');
      await escribe('Un pueblo tranquilo.', { falta: [{ k: 'super', n: 'no hay supermercado' }] });
      J.ve(
        await ev(
          `!interfaz.lug && !(A.lug && A.lug.sin) && A.p.length === ${n0} && !A.a.super.shut && !/No hay/.test($('ficha').innerText)`
        ),
        'en la caja, un lugar que el texto no nombra no se saca: queda el pueblo de siempre'
      );
      await escribe('Un pueblo donde no hay banco ni iglesia.', { falta: [], no: ['Un pueblo sin banco', 'Un pueblo sin iglesia'] });
      J.ve(
        await ev(
          `!interfaz.lug && $('ficha').innerText.includes('Esto todavía no se puede') && $('ficha').innerText.includes('Un pueblo sin banco') && !A.a.bn.shut`
        ),
        'el banco y la iglesia no se sacan y aparece «Esto todavía no se puede»'
      );

      // 4 · el pueblo sin súper ni taller, con las 157 personas
      J.ve(await escribe(T1, Z1), 'se arma el pueblo sin súper ni taller');
      const pan = await ev(`$('ficha').innerText`);
      ver('punto de partida', pan);
      J.ve(
        await ev(
          `A.lug && A.lug.sin.join() === 'super,taller' && A.lug.gente === 157 && A.a.super.shut === 1 && A.a.tall.shut === 1 && !A.p.some(p => p.job === 'super' || p.job === 'tall') && A.day === ${dia0}`
        ),
        'nace sin esos dos lugares y sin nadie que trabaje ahí, el mismo día que el pueblo de siempre'
      );
      {
        const n = await ev('A.p.length');
        J.ve(
          n <= n0 && n > 120 && pan.includes('157 personas'),
          `vale con el pueblo de 157, sin sumar gente (${n} personas hoy; el de siempre, ${n0})`
        );
      }
      J.ve(
        /No hay supermercado: [^\n]*se trae de afuera/.test(pan) && /No hay taller: [^\n]*no se consigue/.test(pan),
        'el panel lo dice con palabras'
      );
      J.ve(await ev('Math.abs(Motor.audit(A)) < 1e-6'), `la plata cierra (${(await ev('Motor.audit(A)')).toExponential(1)})`);
      await ev(`document.querySelector('[data-pgo]').click(); 1`);
      await ev('playing(true); 1');
      await espera(5000);
      {
        const d = await ev(`${dibujo}(${L25})`),
          m = d.filter(x => x[0] === 'super' || x[0] === 'tall'),
          o = d.filter(x => x[0] !== 'super' && x[0] !== 'tall');
        J.ve(m.length === 2 && m.every(x => x[1] === 1 && x[2] === 0), `en el mapa 3D no se dibuja el súper ni el taller (${corta(m)})`);
        J.ve(
          o.length === 23 && o.every(x => x[1] === 0 && x[2] === 1),
          `y los otros 23 lugares siguen dibujados${o.every(x => x[1] === 0 && x[2] === 1) ? '' : ' · ' + corta(o.filter(x => x[1] || !x[2]))}`
        );
      }
      J.ve(
        await ev(
          `Pueblo.en('super').length === 0 && Pueblo.en('tall').length === 0 && !Pueblo._dbg().walkers.concat(Pueblo._dbg().trucks).some(o => ['super', 'tall'].includes(o.to) || ['super', 'tall'].includes(o.at))`
        ),
        'nadie camina hacia ahí ni figura adentro'
      );
      {
        const f = await ficha('super'),
          g = await ficha('tall');
        ver('ficha del súper', f);
        ver('ficha del taller', g);
        J.ve(
          /En este pueblo no hay\. [^\n]*se trae de afuera/.test(f) && /En este pueblo no hay\. [^\n]*no se consigue/.test(g),
          'la ficha de cada uno dice que en este pueblo no hay, y qué pasa'
        );
        const uso = (f.match(/Uso de su capacidad\n([^\n]+)/) || [])[1],
          raros = [
            uso && uso !== '0%' && `«Uso de su capacidad: ${uso}»`,
            /Asegurada\nSí/.test(f) && '«Asegurada: Sí»',
            /Sus precios, contra el comienzo\n[+−-]\d/.test(g) &&
              `«Sus precios, contra el comienzo: ${(g.match(/contra el comienzo\n([^\n]+)/) || [])[1]}»`
          ].filter(Boolean);
        J.ve(
          !raros.length,
          `la ficha de un lugar que no hay no le pone números de un lugar que anda${raros.length ? ' · muestra ' + raros.join(', ') : ''}`
        );
        for (const tab of ['Hablarle', 'Qué hacer', 'Cómo decide', 'Cuentas', 'Relaciones']) {
          const t = await ficha('super', tab);
          ver('súper, ' + tab, t);
        }
        await ev(`interfaz.tb = {}; 1`);
        await mal0('las solapas de la ficha de un lugar que no hay');
        await ficha('super');
        const bot = await ev(`!!$('ficha').querySelector('[data-entra="super"]')`),
          entra = await ev(`!!entrar('super')`);
        await espera(2500);
        const hay = await ev(`Interior.casa === 'super' ? [...Interior._g().keys()].length : -1`);
        if (FOTOS) await foto('adentro-del-super-que-no-hay');
        await ev(`Interior.salir(); playing(false); 1`);
        await espera(600);
        J.ve(
          !bot && !entra,
          `a un lugar que no hay no se puede entrar a verlo por dentro (${bot ? 'la ficha ofrece «Ver por dentro»' : 'la ficha no lo ofrece'}; ${entra ? `se entra, y adentro hay ${hay} personas` : 'no se entra'})`
        );
        await mal0('entrar a un lugar que no hay');
      }
      {
        await ev(`for (let i = 0; i < 3; i++) { Motor.step(A); A.ev = []; } render(true); 1`);
        const f = await ficha('plaza');
        ver('todo el pueblo', f);
        const q = (f.match(/Se quiso comprar en supermercado, desde que empezaste\n([^\n]+)/) || [])[1],
          r = (f.match(/Se quiso comprar en taller, desde que empezaste\n([^\n]+)/) || [])[1];
        J.ve(/Lugares que no hay\nSupermercado, Taller/.test(f), '«Todo el pueblo» lista los lugares que no hay');
        J.ve(
          !!q && /^\$\s?\d[\d.,]*/.test(q) && /Se trajo de afuera/.test(q) && !!r && /^\$\s?\d[\d.,]*/.test(r) && /No se consiguió/.test(r),
          `y, tres días después de empezar, cuánto se quiso comprar en cada uno (súper: ${q}; taller: ${r})`
        );
        J.ve(
          await ev(`(n => Object.values(n).every(q => Object.values(q).every(x => Number.isFinite(x) && x >= 0)))(A.nohay)`),
          'esas cantidades son números que existen y no son negativos'
        );
      }
      await ev(`abrir(null); playing(true); 1`);
      await espera(4000);
      if (FOTOS) await foto('pueblo-sin-super-ni-taller');
      await mal0('el pueblo sin súper ni taller, andando');

      // 5 · un lugar que cerró jugando sigue con su edificio
      {
        await ev(`playing(false); A.a.bar.shut = 1; render(true); 1`);
        await espera(1500);
        const d = await ev(`${dibujo}(['bar'])`),
          f = await ficha('bar');
        J.ve(
          d[0][1] === 0 && d[0][2] === 1 && !f.includes('En este pueblo no hay'),
          `un lugar que cerró con la partida en marcha sigue mostrando su edificio y su ficha no dice que no hay (${corta(d)})`
        );
        await ev(`delete A.a.bar.shut; abrir(null); 1`);
      }

      // 6 · un experimento en ese pueblo se repite igual, también desde el archivo
      {
        await ev(
          `playing(false); interfaz.modo = 'exp'; interfaz.cada = 0; Object.assign(interfaz.x, { k: 'num', id: 'iva', v: A.r.iva === 5 ? 9 : 5, ia: 0, t: 60, paso: 'armar' }); empezar(); 1`
        );
        const ok = await hasta(
          `interfaz.x.paso === 'ver' && !!experimentoAbierto && !!experimentoAbierto.corridas[0].fin && !!document.querySelector('[data-xrepe]')`,
          90
        );
        J.ve(
          ok &&
            (await ev(
              `Math.abs(Motor.audit(A)) < 1e-6 && Math.abs(Motor.audit(paralelos.antes)) < 1e-6 && A.a.super.shut === 1 && experimentoAbierto.con.lug.sin.join() === 'super,taller'`
            )),
          'un experimento de sesenta días corre en el pueblo sin súper ni taller, y la plata cierra en el pueblo y en su copia'
        );
        if (ok) {
          await ev(`document.querySelector('[data-xrepe]').click(); 1`);
          await espera(400);
          await ev(`document.querySelector('[data-repe=reglas]').click(); 1`);
          await espera(300);
          await hasta(`interfaz.x.paso === 'repe' && !estadoIA.est && !!avisoDelExperimento`, 90);
          const m = await ev('EXM');
          J.ve(/^Dio lo mismo/.test(m), `repetido en el juego da lo mismo («${m}»)`);
          const f = path.join(perfil, 'exp.json');
          fs.writeFileSync(f, await ev('cierraR(); JSON.stringify(experimentoAbierto)'));
          const [c, s] = await new Promise(r => {
            const p = spawn(process.execPath, [path.join(__dirname, 'repite.js'), f]);
            let s = '';
            p.stdout.on('data', d => {
              s += d;
            });
            p.stderr.on('data', d => {
              s += d;
            });
            p.on('close', c => r([c, s]));
          });
          J.ve(
            !c && (s.match(/dio lo mismo/g) || []).length === 2,
            `y sin abrir el juego, repite.js da lo mismo con el archivo guardado${c ? ': ' + s.trim().split('\n').slice(-4).join(' · ') : ''}`
          );
          await ev(`window.__f = JSON.stringify(experimentoAbierto); reset(); comienza(); abreR(new File([__f], 'x.json')); 1`);
          J.ve(await hasta(`interfaz.x.paso === 'repe' && !!experimentoAbierto`, 8), 'el archivo se abre en otra partida');
          await ev(`document.querySelector('[data-repe=reglas]').click(); 1`);
          await espera(300);
          await hasta(`interfaz.x.paso === 'repe' && !estadoIA.est && !!avisoDelExperimento`, 90);
          J.ve(
            await ev(`/^Dio lo mismo/.test(avisoDelExperimento) && A.lug.sin.join() === 'super,taller' && Math.abs(Motor.audit(A)) < 1e-6`),
            `y ahí también da lo mismo («${await ev('EXM')}»)`
          );
          const d = await ev(`${dibujo}(['super', 'tall', 'bar'])`);
          J.ve(
            d[0][1] === 1 && d[1][1] === 1 && d[2][1] === 0,
            `con el experimento abierto, el mapa es el de ese pueblo: sin súper ni taller (${corta(d)})`
          );
        }
        await mal0('el experimento');
      }

      // 7 · los lugares del Estado: escuela, salita, comisaría e instituto
      await ev(`reset(); $('comenzar').click(); 1`);
      await espera(500);
      const pp = await ev(`$('ficha').innerText`),
        EST = ['esc', 'hosp', 'comi', 'inst'];
      {
        J.ve(
          await escribe('Un pueblo sin escuela, sin salita, sin comisaría y sin instituto.', {
            falta: [
              { k: 'escuela', n: 'sin escuela' },
              { k: 'hospital', n: 'sin salita' },
              { k: 'comisaria', n: 'sin comisaría' },
              { k: 'instituto', n: 'sin instituto' }
            ]
          }),
          'se arma el pueblo sin los cuatro lugares del Estado'
        );
        const pan = await ev(`$('ficha').innerText`);
        ver('punto de partida', pan);
        J.ve(
          /No hay escuela, hospital, comisaría ni instituto de investigación: [^\n]*el Estado no toma a nadie/.test(pan) &&
            (await ev(
              `A.lug.sin.length === 4 && Math.abs(Motor.audit(A)) < 1e-6 && !A.p.some(p => p.job && ${JSON.stringify(EST)}.includes(Motor.puesto(A, p)))`
            )),
          'el panel lo dice, nadie trabaja en ninguno de los cuatro y la plata cierra'
        );
        await ev(`document.querySelector('[data-pgo]').click(); playing(true); 1`);
        await espera(4000);
        const d = await ev(`${dibujo}(${JSON.stringify(EST)})`);
        J.ve(
          d.every(x => x[1] === 1 && x[2] === 0) && (await ev(`${JSON.stringify(EST)}.every(i => !Pueblo.en(i).length)`)),
          `ninguno de los cuatro se dibuja ni tiene gente adentro (${corta(d)})`
        );
        const mal = [];
        for (const i of EST) {
          const f = await ficha(i);
          ver('ficha de ' + i, f);
          if (!/En este pueblo no hay\. El Estado no toma a nadie para eso\./.test(f)) mal.push(i + ' no lo dice');
          if (/undefined|NaN|Infinity|null/.test(f)) mal.push(i + ' muestra un número que no existe');
        }
        J.ve(
          !mal.length,
          `la ficha de cada uno dice que no hay y que el Estado no toma a nadie${mal.length ? ' · ' + mal.join('; ') : ''}`
        );
        const f = await ficha('plaza');
        ver('todo el pueblo', f);
        J.ve(/Lugares que no hay\nEscuela, Hospital, Comisaría, Instituto de investigación/.test(f), '«Todo el pueblo» los lista');
        await ficha('gob');
        await ficha('censo');
        await ev(`abrir(null); 1`);
        await mal0('el pueblo sin lugares del Estado');
      }

      // 8 · de vuelta en el pueblo de siempre no queda nada de lo anterior
      {
        await ev(`reset(); $('comenzar').click(); 1`);
        await espera(500);
        const pp = await ev(`$('ficha').innerText`);
        await ev(`document.querySelector('[data-pgo]').click(); playing(false); 1`);
        await espera(2500);
        const d = await ev(`${dibujo}(${L25})`),
          f = await ficha('plaza'),
          g = await ficha('super');
        J.ve(
          d.every(x => x[1] === 0 && x[2] === 1),
          `al empezar de nuevo, el pueblo de siempre tiene sus 25 lugares dibujados${d.every(x => x[1] === 0 && x[2] === 1) ? '' : ' · ' + corta(d.filter(x => x[1] || !x[2]))}`
        );
        const q = await ev(
          `[A.lug ? JSON.stringify(A.lug.sin || null) : null, A.nohay ? Object.keys(A.nohay) : null, interfaz.lug ? JSON.stringify(interfaz.lug.sin || null) : null, A.p.length]`
        );
        J.ve(
          !/Lugares que no hay|Se quiso comprar/.test(f) && !g.includes('En este pueblo no hay') && !q[0] && !q[1],
          `y ni «Todo el pueblo» ni la ficha del súper hablan de lugares que no hay (${corta(q)})`
        );
        J.ve(
          !/No hay/.test(pp) && (!q[2] || q[2] === 'null'),
          `y el punto de partida no se queda con los lugares que faltaban en el pueblo anterior (interfaz.lug.sin: ${q[2]})`
        );
      }
      await mal0('al final');
      // control: la prueba puede fallar
      {
        const r = await E({ falta: [{ k: 'super', n: 'sin súper' }] }, 'Un pueblo sin súper.'),
          d = await ev(`${dibujo}(['super'])`);
        J.ve(
          r.sin.join() === 'super' && d[0][1] === 0 && d[0][2] === 1,
          'control: la lectura distingue un lugar que sí se nombró, y el mapa uno que sí está'
        );
      }
    } catch (e) {
      J.ve(false, e.message.slice(0, 600) + (await dice().catch(() => '')));
    }
    clearTimeout(tope);
    J.fin();
    cierra();
  })();
}
