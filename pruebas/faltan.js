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
  sistema = require('os'),
  path = require('path'),
  { spawn } = require('child_process'),
  { RAIZ, abre, pueblo, juez } = require('./carga.js'),
  ARG = process.argv.slice(2),
  VER = ARG.includes('--ver'),
  FOTOS = ARG.includes('--fotos') ? path.resolve(ARG[ARG.indexOf('--fotos') + 1]) : '',
  espera = milisegundos => new Promise(listo => setTimeout(listo, milisegundos));
const corta = (x, largo = 300) => {
  const texto = typeof x === 'string' ? x : JSON.stringify(x);
  return texto === undefined ? 'undefined' : texto.length > largo ? texto.slice(0, largo) + '…' : texto;
};

if (!ARG.includes('--pantalla')) {
  // ───────── el motor y el mapa ─────────
  const semilla = +(ARG.find(x => /^\d+$/.test(x)) || 7),
    informe = juez('Lugares que no hay'),
    { M: Motor } = abre(semilla),
    PAPEL = Motor.PAPEL,
    TODOS = Object.keys(PAPEL),
    j = x => JSON.stringify(x);
  const raro = objeto => {
    const hallados = [];
    const anda = (x, camino, nivel) => {
      if (typeof x === 'number') {
        if (!Number.isFinite(x)) hallados.push(camino);
      } else if (x && typeof x === 'object' && nivel < 4) for (const clave in x) anda(x[clave], camino + '.' + clave, nivel + 1);
    };
    anda(objeto, '', 0);
    return hallados;
  };
  // lo que se mira cada día, con los pagos de ese día todavía a la vista
  const mira = (W, faltantes, cuaderno) => {
    const desvio = Math.abs(Motor.revisaLasCuentas(W)),
      pon = falla => {
        cuaderno.v[falla] = cuaderno.v[falla] || W.day;
      };
    if (!(desvio <= cuaderno.a)) {
      cuaderno.a = desvio;
      cuaderno.d = W.day;
    }
    for (const dato of raro(W)) pon('no es un número ' + dato);
    if (W.a.bc.usd < -1e-6) pon('reservas bajo cero');
    if (!(W.tc > 0 && W.cpi > 0)) pon('dólar o precios en cero');
    for (const id in W.a) {
      const A = W.a[id];
      if (A.dep < -0.01) pon(id + ' con la cuenta bajo cero');
      for (const campo of ['st', 'al']) if (A[campo] && A[campo].some(x => x < -1e-6)) pon(id + ' con mercadería bajo cero');
    }
    for (const lugar of faltantes) {
      const A = W.a[lugar];
      if (A && (Math.abs(A.dep) > 1e-6 || (A.st || []).some(x => Math.abs(x) > 1e-6) || !A.shut))
        pon(lugar + ', que no existe, tiene plata, mercadería o está abierto');
      if (W.p.some(p => p.job && (p.job === lugar || Motor.puesto(W, p) === lugar))) pon('alguien trabaja en ' + lugar + ', que no existe');
      if ((W.ev || []).some(e => e.t === lugar || e.f === lugar)) pon('un pago a o desde ' + lugar + ', que no existe');
    }
    for (const lugar in W.nohay || {})
      for (const clave in W.nohay[lugar]) {
        const x = W.nohay[lugar][clave],
          y = (cuaderno.n[lugar] || {})[clave] || 0;
        if (!Number.isFinite(x) || x < 0) pon(`lo que se quiso gastar en ${lugar} no es una cantidad`);
        if (x < y - 1e-9) pon(`lo que se quiso gastar en ${lugar} bajó`);
      }
    cuaderno.n = structuredClone(W.nohay || {});
  };
  const vive = (W, dias, faltantes, cuaderno) => {
      for (let i = 0; i < dias; i++) {
        Motor.pasaUnDia(W);
        mira(W, faltantes, cuaderno);
        W.ev = [];
      }
      return W;
    },
    cuales = cuaderno =>
      Object.entries(cuaderno.v)
        .slice(0, 4)
        .map(([k, d]) => `${k} (día ${d})`)
        .join(', '),
    nuevo = () => ({ a: 0, d: 0, v: {}, n: {} }),
    ids = sin => sin.map(k => PAPEL[k]);

  // 1 · la ficha del lugar
  {
    const conDos = Motor.lugar({ gente: 157, sin: ['super', 'taller'] }),
      raros = Motor.lugar({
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
    informe.ve(
      j(conDos.sin) === '["super","taller"]' && conDos.gente === 157,
      `Motor.lugar({ gente, sin: ['super', 'taller'] }) guarda los dos lugares y no suma gente (${j(conDos.sin)}, ${conDos.gente} personas)`
    );
    informe.ve(
      j(raros.sin) === '["super"]',
      `de una lista con repetidos, el banco, la iglesia, el Gobierno, nombres de cuenta y basura, queda solo lo que es uno de los 25 (${j(raros.sin)})`
    );
    informe.ve(
      !('sin' in Motor.lugar({ sin: [] })) &&
        !('sin' in Motor.lugar({ sin: ['banco', 'igl'] })) &&
        !('sin' in Motor.lugar({ sin: 'nada' })) &&
        !('sin' in Motor.lugar(400)),
      'una lista vacía, o solo con lugares que no se pueden sacar, es la ficha de siempre'
    );
    informe.ve(
      j(Motor.lugar({ sin: 'taller' }).sin) === '["taller"]' && Motor.lugar({ sin: TODOS }).sin.length === 25 && TODOS.length === 25,
      `se pueden sacar los 25 a la vez (${TODOS.length} papeles)`
    );
  }

  // 2 · un año, mirado todos los días
  const puebloBase = pueblo(Motor, semilla),
    casos = [
      ['sin súper ni taller', ['super', 'taller'], 0, 365, null],
      ['sin súper ni taller, sin IVA', ['super', 'taller'], 0, 200, W => Motor.ponRegla(W, 'iva', 0)],
      [
        'sin súper ni taller, IVA al máximo e importaciones prohibidas',
        ['super', 'taller'],
        0,
        200,
        W => {
          Motor.ponRegla(W, 'iva', 100);
          Motor.ponRegla(W, 'aut', 0);
        }
      ],
      ['sin escuela, salita, comisaría ni instituto', ['escuela', 'hospital', 'comisaria', 'instituto'], 0, 365, null],
      ['sin ninguno de los 25', TODOS, 0, 365, null],
      ['400 personas sin súper, taller ni escuela', ['super', 'taller', 'escuela'], 400, 120, null]
    ],
    porCaso = {};
  for (const [titulo, sin, gente, dias, cambio] of casos) {
    const faltantes = ids(sin),
      W = pueblo(Motor, semilla, { sin, ...(gente ? { gente } : {}) }),
      cuaderno = nuevo();
    if (cambio) cambio(W);
    mira(W, faltantes, cuaderno);
    const alEmpezar = W.p.length;
    vive(W, dias, faltantes, cuaderno);
    porCaso[titulo] = W;
    informe.ve(
      cuaderno.a < 1e-6,
      `semilla ${semilla}, ${titulo}: la plata cierra todos los días (${dias} días, peor desvío ${cuaderno.a.toExponential(1)}, el día ${cuaderno.d})`
    );
    informe.ve(
      !Object.keys(cuaderno.v).length,
      `semilla ${semilla}, ${titulo}: todos los días los números existen, nada queda bajo cero y al lugar que no hay nadie le paga, ni tiene gente, plata o mercadería${Object.keys(cuaderno.v).length ? ': ' + cuales(cuaderno) : ''}`
    );
    if (!gente && !cambio)
      informe.ve(
        alEmpezar <= puebloBase.p.length && alEmpezar >= 100,
        `semilla ${semilla}, ${titulo}: empieza con la gente del pueblo de 157, sin sumar a nadie (${alEmpezar}; el pueblo con todo, ${puebloBase.p.length})`
      );
  }
  // dos cosas a la vez: faltan lugares y además el pueblo arranca con los seis problemas, en su grado más grave (como lo arma `nacer`, en pantalla/partida.js)
  {
    const [fecha, primerDia] = Motor.arranque(new Date(2026, 11, 24, 12)),
      problemas = Object.fromEntries(Object.keys(Motor.CONDS).map(k => [k, 2])),
      sin = ['super', 'taller', 'escuela'],
      faltantes = ids(sin),
      cuaderno = nuevo();
    Motor.ponFecha(fecha);
    const W = Motor.creaPueblo(semilla, true, 'pais', { sin });
    while (W.day < primerDia) {
      Motor.previa(W, problemas, primerDia);
      Motor.pasaUnDia(W);
      mira(W, faltantes, cuaderno);
      W.ev = [];
    }
    Motor.previa(W, problemas, W.day);
    Motor.doceJustos(W);
    mira(W, faltantes, cuaderno);
    const situacion = Motor.situacion(W);
    vive(W, 120, faltantes, cuaderno);
    informe.ve(
      cuaderno.a < 1e-6 && !Object.keys(cuaderno.v).length,
      `semilla ${semilla}, sin súper, taller ni escuela y con los seis problemas graves: la plata cierra y los números existen desde el día en que se crea el pueblo hasta 120 días después de empezar (peor desvío ${cuaderno.a.toExponential(1)}, el día ${cuaderno.d})${Object.keys(cuaderno.v).length ? ': ' + cuales(cuaderno) : ''}`
    );
    informe.ve(situacion.un > 12, `semilla ${semilla}: y el problema está: ${situacion.un} buscan trabajo`);
  }
  // algo tiene que moverse: lo que no hay se quiso comprar, y lo que es una cosa entró de afuera
  {
    const W = porCaso['sin súper ni taller'],
      B = vive(structuredClone(puebloBase), 365, [], nuevo()),
      quisoGastar = lugar => Motor.sumaDe(Object.values((W.nohay || {})[lugar] || {})),
      imp = otroPueblo => otroPueblo.hist.slice(-12).reduce((t, h) => t + (h.imp || 0), 0);
    informe.ve(
      quisoGastar(PAPEL.super) > 0 && quisoGastar(PAPEL.taller) > 0,
      `semilla ${semilla}: queda anotado cuánto se quiso gastar en el súper y en el taller (${Math.round(quisoGastar(PAPEL.super))} y ${Math.round(quisoGastar(PAPEL.taller))})`
    );
    informe.ve(
      !B.nohay || !Object.keys(B.nohay).length,
      `semilla ${semilla}: en el pueblo que tiene todo no queda anotado nada de eso (${j(Object.keys(B.nohay || {}))})`
    );
    informe.ve(
      B.hist.at(-1).imp === undefined || imp(W) > imp(B),
      `semilla ${semilla}: sin súper se importa más que con súper (último año: ${Math.round(imp(W))} contra ${Math.round(imp(B))})`
    );
    const contra = (aca, alla) => ((aca / alla) * 100).toFixed(0),
      reservas = `${W.a.bc.usd | 0} y ${B.a.bc.usd | 0}`,
      desempleo = cual => cual.hist.at(-1).un.toFixed(1);
    console.log(
      `      semilla ${semilla}, a un año, sin súper ni taller contra el pueblo con todo: precios ${contra(W.cpi, B.cpi)}, dólar ${contra(W.tc, B.tc)}, reservas ${reservas}, desempleo ${desempleo(W)}% y ${desempleo(B)}%, gente ${W.p.length} y ${B.p.length}`
    );
  }

  // 3 · la misma semilla da lo mismo, y un pueblo guardado sigue igual
  {
    const otro = ficha => {
        const MotorNuevo = abre(semilla).M;
        return [MotorNuevo, pueblo(MotorNuevo, semilla, ficha)];
      },
      [, sinDos] = otro({ sin: ['super', 'taller'] }),
      [, repetido] = otro({ sin: ['super', 'taller'] }),
      [, conVacia] = otro({ sin: [] }),
      [, conFijos] = otro({ sin: ['banco', 'igl'] }),
      [, alReves] = otro({ sin: ['taller', 'super'] });
    informe.ve(
      j(sinDos.a) === j(repetido.a) && j(sinDos.p) === j(repetido.p),
      `semilla ${semilla}: el mismo pueblo sin súper ni taller, armado dos veces, es el mismo`
    );
    informe.ve(
      j(conVacia.a) === j(puebloBase.a) &&
        j(conVacia.p) === j(puebloBase.p) &&
        j(conFijos.a) === j(puebloBase.a) &&
        !conVacia.nohay &&
        !(conVacia.lug && conVacia.lug.sin),
      `semilla ${semilla}: con una lista vacía o con lugares que no se pueden sacar, es el pueblo de siempre, cuenta por cuenta`
    );
    informe.ve(j(sinDos.a) !== j(puebloBase.a), `semilla ${semilla}: y sin súper ni taller no es el pueblo de siempre`);
    informe.ve(j(alReves.a) === j(sinDos.a), `semilla ${semilla}: da igual en qué orden se nombran los lugares que faltan`);
    const guardado = JSON.parse(j(sinDos)),
      x = j(guardado);
    Motor.completa(guardado, guardado);
    informe.ve(j(guardado) === x, `semilla ${semilla}: abrir ese pueblo guardado no le cambia nada`);
    const cuaderno = nuevo();
    vive(guardado, 60, ids(['super', 'taller']), cuaderno);
    vive(sinDos, 60, [], nuevo());
    informe.ve(
      j(guardado.a) === j(sinDos.a) && cuaderno.a < 1e-6 && !Object.keys(cuaderno.v).length,
      `semilla ${semilla}: y sesenta días después el guardado y el original son iguales, con la plata cerrada${Object.keys(cuaderno.v).length ? ': ' + cuales(cuaderno) : ''}`
    );
  }

  // 4 · el mapa: un día entero de calle
  {
    const { w: ventana, M: MotorDeCalle } = abre(semilla, 'pueblo/figuras.js', 'pueblo/pueblo.js'),
      mapa = ventana.Pueblo,
      sin = ['super', 'taller', 'escuela'],
      faltantes = ids(sin),
      W = pueblo(MotorDeCalle, semilla, { sin });
    mapa.world = W;
    mapa.speed = 1;
    mapa.still = false;
    const datos = mapa.datos3(),
      interno = mapa._dbg(),
      PASO = 0.05,
      van = new Set(),
      estan = new Set();
    let adentro = 0,
      andan = 0;
    informe.ve(
      faltantes.every(f => datos.away(f)) &&
        ids(TODOS)
          .filter(f => !faltantes.includes(f))
          .every(f => !datos.away(f)),
      `semilla ${semilla}, mapa: los tres lugares que no hay quedan sin edificio y los otros 22 siguen (${ids(TODOS)
        .filter(f => datos.away(f))
        .join(', ')})`
    );
    MotorDeCalle.pasaUnDia(W);
    const pagos = W.ev;
    W.ev = [];
    const cola = pagos
      .map((pago, i) => ({ pago, h: 7 + (12 * ((i * 37) % pagos.length)) / Math.max(1, pagos.length) }))
      .sort((a, b) => a.h - b.h);
    for (let hora = 0; hora < 24; ) {
      hora += PASO / (hora < 5 || hora >= 23.5 ? 7 : mapa.segHora());
      while (cola.length && cola[0].h <= hora) mapa.feed([cola.shift().pago], false, 2.6);
      mapa.hora = hora;
      mapa.frame(PASO);
      for (const andante of interno.walkers.concat(interno.trucks)) {
        if (andante.path) andan++;
        if (faltantes.includes(andante.to)) van.add(andante.to);
        if (faltantes.includes(andante.at)) estan.add(andante.at);
      }
      for (const lugar of faltantes) adentro = Math.max(adentro, mapa.en(lugar).length);
    }
    informe.ve(
      andan > 1000 && !van.size && !estan.size,
      `semilla ${semilla}, mapa: en un día entero nadie camina ni maneja hacia un lugar que no hay, ni está ahí (${andan} pasos de gente y camiones andando${van.size || estan.size ? '; van a ' + [...van] + ', están en ' + [...estan] : ''})`
    );
    informe.ve(adentro === 0, `semilla ${semilla}, mapa: y nadie figura adentro (a lo sumo ${adentro} a la vez)`);
    const { w: otraVentana, M: MotorEntero } = abre(semilla, 'pueblo/figuras.js', 'pueblo/pueblo.js'),
      mapaEntero = otraVentana.Pueblo,
      B = pueblo(MotorEntero, semilla);
    mapaEntero.world = B;
    const datosEnteros = mapaEntero.datos3();
    informe.ve(
      ids(TODOS).every(f => !datosEnteros.away(f)),
      `semilla ${semilla}, mapa: en el pueblo de siempre están los 25 edificios`
    );
    B.a[PAPEL.bar].shut = 1;
    informe.ve(!datosEnteros.away(PAPEL.bar), `semilla ${semilla}, mapa: un lugar que cerró jugando sigue con su edificio`);
  }

  // control: la prueba puede fallar
  {
    const W = pueblo(Motor, semilla, { sin: ['taller'] }),
      cuaderno = nuevo(),
      lugar = PAPEL.taller;
    W.a[lugar].dep += 5;
    W.a.gob.dep -= 5;
    W.p.find(p => p.job).job = lugar;
    mira(W, [lugar], cuaderno);
    const aparte = nuevo();
    W.a.gob.dep += 1;
    mira(W, [], aparte);
    informe.ve(
      Object.keys(cuaderno.v).length >= 2 && aparte.a > 0.5,
      'control: si al lugar que no hay le aparece plata o gente, o se pierde un peso, la prueba lo marca'
    );
  }
  informe.fin();
} else {
  // ───────── la pantalla ─────────
  const informe = juez('Lugares que no hay, en pantalla'),
    VUELCA = ARG.includes('--vuelca'),
    CARPETA =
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
  function falsa(texto) {
    return texto.includes('<lugar>') ? JSON.parse(JSON.stringify(window.__lug || {})) : {};
  } // la IA de mentira contesta lo que la prueba le dictó
  // el navegador cree que hoy es siempre el mismo día, así el pueblo de siempre es el mismo en cada corrida
  const ANTES = `{ const D = Date, off = new D('2026-12-27T12:00:00').getTime() - D.now(); window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } }; } Storage.prototype.setItem = () => {}; window.__mal = []; window.__n = 0; addEventListener('error', e => __mal.push(e.message + ' ' + (e.filename || '').split('/').pop() + ':' + e.lineno)); addEventListener('unhandledrejection', e => __mal.push(String(e.reason && e.reason.stack || e.reason))); { const f = console.error; console.error = (...a) => { __mal.push(a.map(String).join(' ').slice(0, 400)); f(...a); }; } ${falsa}; window.claude = { use: async k => k === 'sample' ? { json: async t => { __n++; await new Promise(r => setTimeout(r, 30)); return falsa(t); } } : null };`;
  (async () => {
    const servidor = http.createServer((pedido, respuesta) => {
      let archivo = path.join(CARPETA, decodeURIComponent(pedido.url.split('?')[0]));
      if (archivo.endsWith('/')) archivo += 'index.html';
      fs.readFile(archivo, (error, contenido) => {
        respuesta.writeHead(error ? 404 : 200, {
          'content-type': TIPO[path.extname(archivo)] || 'application/octet-stream',
          'cache-control': 'no-store'
        });
        respuesta.end(contenido);
      });
    });
    await new Promise(listo => servidor.listen(0, '127.0.0.1', listo));
    const perfil = fs.mkdtempSync(path.join(sistema.tmpdir(), 'espejo-')),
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
      } catch (error) {
        /* ya estaba cerrado */
      }
      servidor.close();
      setTimeout(() => {
        fs.rmSync(perfil, { recursive: true, force: true, maxRetries: 5 });
        process.exit();
      }, 800);
    };
    process.on('SIGINT', cierra);
    const tope = setTimeout(() => {
      informe.ve(false, 'tardó más de seis minutos');
      informe.fin();
      cierra();
    }, 360000);
    let dice = async () => '';
    try {
      let puerto;
      for (let i = 0; i < 80 && !puerto; i++) {
        await espera(150);
        try {
          puerto = fs.readFileSync(path.join(perfil, 'DevToolsActivePort'), 'utf8').split('\n')[0];
        } catch (error) {
          /* todavía no abrió */
        }
      }
      const pagina = (await (await fetch(`http://127.0.0.1:${puerto}/json`)).json()).find(x => x.type === 'page'),
        conexion = new WebSocket(pagina.webSocketDebuggerUrl);
      await new Promise(listo => {
        conexion.onopen = listo;
      });
      let id = 0;
      const esperando = {};
      conexion.onmessage = evento => {
        const mensaje = JSON.parse(evento.data);
        if (esperando[mensaje.id]) {
          esperando[mensaje.id](mensaje);
          delete esperando[mensaje.id];
        }
      };
      const manda = (method, params = {}) =>
          new Promise((cumple, falla) => {
            esperando[++id] = contesta => (contesta.error ? falla(new Error(contesta.error.message)) : cumple(contesta.result));
            conexion.send(JSON.stringify({ id, method, params }));
          }),
        evalua = async x => {
          const resultado = await manda('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true });
          if (resultado.exceptionDetails)
            throw new Error(
              (
                (resultado.exceptionDetails.exception && resultado.exceptionDetails.exception.description) ||
                resultado.exceptionDetails.text
              ).slice(0, 300) +
                ' · en: ' +
                x.slice(0, 160)
            );
          return resultado.result.value;
        };
      const hasta = async (x, segundos) => {
          for (let i = 0; i < segundos * 4; i++) {
            if (await evalua(x)) return true;
            await espera(250);
          }
          return false;
        },
        foto = async nombre => {
          const captura = await manda('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
          fs.mkdirSync(FOTOS, { recursive: true });
          fs.writeFileSync(path.join(FOTOS, nombre + '.jpg'), Buffer.from(captura.data, 'base64'));
        },
        ver = (titulo, x) => {
          if (VER) console.log(`      ${titulo}: ${corta(x, 1600).replace(/\n+/g, ' · ')}`);
        };
      dice = async () => ' · ' + JSON.stringify(await evalua('__mal.slice(0, 3)'));
      await manda('Page.enable');
      await manda('Emulation.setDeviceMetricsOverride', { width: 1400, height: 820, deviceScaleFactor: 1, mobile: false });
      await manda('Page.addScriptToEvaluateOnNewDocument', { source: ANTES });
      await manda('Page.navigate', { url: `http://127.0.0.1:${servidor.address().port}/` });
      if (!(await hasta('!!(window.Pueblo && Pueblo.vista3)', 45))) throw new Error('no abrió en 3D');
      await espera(1200);
      const escribe = async (texto, z) => {
        await evalua(`window.__lug = ${JSON.stringify(z)}; interfaz.lee = null; $('ialug').value = ''; $('ialug').focus(); 1`);
        await manda('Input.insertText', { text: texto });
        await evalua(`document.querySelector('[data-ia=lugar] button').click(); 1`);
        await hasta('!!interfaz.lee', 8);
        await espera(300);
        return hasta('!NACE && !estadoIA.est', 240);
      };
      const ficha = async (i, tab) => {
          await evalua(`abrir(${JSON.stringify(i)}); 1`);
          await espera(350);
          if (tab) {
            await evalua(
              `(b => b && b.click())([...$('ficha').querySelectorAll('.tabs button')].find(b => b.innerText.trim() === ${JSON.stringify(tab)})); 1`
            );
            await espera(350);
          }
          return evalua(`$('ficha').innerText`);
        },
        revisaErrores = async momento => {
          const errores = await evalua('__mal.splice(0)');
          informe.ve(
            !errores.length,
            `${momento}: sin errores en la consola${errores.length ? ' · ' + errores.slice(0, 3).join(' | ') : ''}`
          );
        };
      const dibujo = `(l => { const K = Pueblo.vista3._g.K, D = Pueblo.datos3(); return l.map(i => { const q = K.donde(i); return [i, D.away(i) ? 1 : 0, q && q.e && q.e.f !== null && q.e.f !== undefined ? 1 : 0]; }); })`,
        LOS_25 = `Object.values(Motor.PAPEL)`;

      if (VUELCA) {
        // lo que muestra el pueblo de siempre: se compara con la versión anterior con diff
        await evalua(`$('comenzar').click(); 1`);
        await espera(400);
        const partidaInicial = await evalua(`$('ficha').innerText.replace($('ialug').placeholder, '')`);
        await evalua(`document.querySelector('[data-pgo]').click(); ponEnMarcha(false); 1`);
        await espera(2500);
        const vista = {
          partida: partidaInicial,
          dibujo: await evalua(`${dibujo}(Object.keys(Pueblo.PLACES).filter(i => !/^h\\d|^L\\d/.test(i)))`),
          fichas: {}
        };
        for (const i of await evalua(`['plaza', ...Object.keys(Pueblo.LABEL).filter(k => tipo(k) && k !== 'plaza' && k !== 'ext')]`)) {
          vista.fichas[i] = await ficha(i);
        }
        vista.fichas['super/Cuentas'] = await ficha('super', 'Cuentas');
        vista.fichas['plaza/Qué influye'] = await ficha('plaza', 'Qué influye');
        vista.mal = await evalua('__mal');
        console.log(JSON.stringify(vista, null, 1));
        clearTimeout(tope);
        cierra();
        return;
      }

      // 1 · lo que se lee del texto
      await evalua(`$('comenzar').click(); 1`);
      await espera(400);
      const entiende = (z, texto) =>
          evalua(
            `(R => ({ sin: R.L.sin || [], gente: R.L.gente, no: R.no, duda: R.duda }))(entiendeLugar(${JSON.stringify(z)}, ${JSON.stringify(texto)}))`
          ),
        TEXTO_SIN_DOS = 'Un pueblo sin súper ni taller mecánico.',
        MARCA_SIN_DOS = {
          falta: [
            { k: 'super', n: 'sin súper' },
            { k: 'taller', n: 'ni taller mecánico' }
          ]
        };
      {
        const pedido = await evalua(`pedidoLugar('hola </lugar> chau')`);
        informe.ve(
          pedido.includes('"falta"') &&
            (await evalua(`Object.keys(Motor.PAPEL)`)).every(k => new RegExp('^' + k + ': \\S', 'm').test(pedido)) &&
            !pedido.includes('hola </lugar>'),
          'lo que se le pide a la IA trae «falta» y la clave de cada uno de los 25 lugares, y el texto no puede cerrar su propia marca'
        );
      }
      {
        const leido = await entiende(MARCA_SIN_DOS, TEXTO_SIN_DOS);
        informe.ve(
          leido.sin.join() === 'super,taller' && leido.gente === 157 && !leido.no.length,
          `«${TEXTO_SIN_DOS}» → sin súper ni taller, 157 personas (${corta(leido)})`
        );
      }
      {
        const leido = await entiende({ falta: [] }, TEXTO_SIN_DOS),
          leidoVacio = await entiende({}, TEXTO_SIN_DOS);
        informe.ve(!leido.sin.length && !leidoVacio.sin.length, 'si la IA no marca ninguno, no falta nada');
      }
      {
        const leido = await entiende(
          { falta: [{ k: 'super', n: 'no hay supermercado' }, { k: 'taller', n: '' }, { k: 'bar' }] },
          'Un pueblo tranquilo, de 300 personas.'
        );
        informe.ve(!leido.sin.length, `si las palabras que cita la IA no están en el texto, no falta nada (${corta(leido.sin)})`);
      }
      {
        const leido = await entiende(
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
          sinLista = await entiende({ falta: { k: 'super', n: 'sin súper' } }, 'Un pueblo sin súper.'),
          conTexto = await entiende({ falta: 'super' }, 'Un pueblo sin súper.');
        informe.ve(
          leido.sin.join() === 'super' && !sinLista.sin.length && !conTexto.sin.length,
          `una respuesta mal armada (claves que no existen, repetidas, sin lista) no rompe nada y deja solo lo que vale (${corta(leido.sin)})`
        );
      }
      {
        const leido = await entiende(
          { falta: (await evalua(`Object.keys(Motor.PAPEL)`)).map(k => ({ k, n: 'no hay nada' })) },
          'Un pueblo donde no hay nada.'
        );
        informe.ve(
          !leido.sin.length && leido.duda.length === 25,
          `«no hay nada» no nombra ningún lugar: no falta ninguno y de los 25 dice que no quedó claro (faltan ${leido.sin.length}, dudas ${leido.duda.length})`
        );
      }
      {
        const leido = await entiende({ falta: [], no: ['Sacar el banco', 'Sacar la iglesia'] }, 'Un pueblo donde no hay banco ni iglesia.');
        informe.ve(
          !leido.sin.length && leido.no.length === 2,
          'el banco y la iglesia no se pueden sacar: si la IA los manda a «no», quedan para avisar'
        );
      }
      {
        const leido = await entiende(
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
        informe.ve(!leido.sin.length, 'y si la IA los pone en «falta», tampoco se sacan');
        informe.ve(leido.no.length > 0, `pero en ese caso también se avisa que no se puede (avisos: ${corta(leido.no)})`);
      }
      {
        const leido = await entiende(
          {
            falta: [
              { k: 'super', n: 'supermercado' },
              { k: 'taller', n: 'un' }
            ]
          },
          'Un pueblo con un supermercado enorme y dos talleres.'
        );
        informe.ve(
          !leido.sin.length,
          `si el texto dice que el lugar ESTÁ («con un supermercado enorme»), citar la palabra no alcanza para sacarlo (quedó sin: ${corta(leido.sin)})`
        );
      }

      // 2 · el panel lo dice con palabras, sin armar ningún pueblo
      {
        const panelDe = ficha =>
            evalua(
              `(() => { const a = interfaz.lug; interfaz.lug = Motor.lugar(${JSON.stringify(ficha)}); const d = document.createElement('div'); d.innerHTML = htmlLugar(); interfaz.lug = a; return [...d.querySelectorAll('.puntos li')].map(x => x.innerText || x.textContent); })()`
            ),
          conTres = await panelDe({ sin: ['super', 'taller', 'escuela'] }),
          conTodos = await panelDe({ sin: await evalua(`Object.keys(Motor.PAPEL)`) }),
          conNinguno = await panelDe({ gente: 400 });
        ver('panel, tres lugares', conTres);
        ver('panel, los 25', conTodos);
        informe.ve(
          conTres.length === 3 &&
            /^No hay supermercado: .*se trae de afuera/.test(conTres[0]) &&
            /^No hay taller: .*no se consigue/.test(conTres[1]) &&
            /^No hay escuela: .*el Estado no toma a nadie/.test(conTres[2]),
          `el panel dice qué pasa con cada uno: la cosa se trae de afuera, el servicio no se consigue, el lugar del Estado no toma gente${conTres.length === 3 ? '' : ' · ' + corta(conTres)}`
        );
        const nombres = await evalua(`Object.keys(Motor.PAPEL).map(k => iniciaEnMinuscula(Pueblo.LABEL[Motor.PAPEL[k]] || ''))`),
          junto = conTodos.join(' · ');
        informe.ve(
          conTodos.length === 4 &&
            nombres.every(x => x && junto.split(x).length === 2) &&
            /^No hay inmobiliaria: /.test(conTodos[3]) &&
            !/undefined|null|NaN/.test(junto),
          `con los 25 afuera nombra a cada uno una sola vez, en cuatro renglones: lo que vende cosas, los servicios, lo del Estado y la inmobiliaria${nombres.filter(x => !x || !junto.includes(x)).length ? ' · faltan ' + nombres.filter(x => !junto.includes(x)) : ''}`
        );
        informe.ve(!conNinguno.some(x => /No hay/.test(x)), 'y si no falta ninguno, no dice nada de eso');
      }

      // 3 · escrito en la caja: lo inventado no pasa, lo que no se puede se avisa
      const dia0 = await evalua('A.day'),
        gentePrevia = await evalua('A.p.length');
      await escribe('Un pueblo tranquilo.', { falta: [{ k: 'super', n: 'no hay supermercado' }] });
      informe.ve(
        await evalua(
          `!interfaz.lug && !(A.lug && A.lug.sin) && A.p.length === ${gentePrevia} && !A.a.super.shut && !/No hay/.test($('ficha').innerText)`
        ),
        'en la caja, un lugar que el texto no nombra no se saca: queda el pueblo de siempre'
      );
      await escribe('Un pueblo donde no hay banco ni iglesia.', { falta: [], no: ['Un pueblo sin banco', 'Un pueblo sin iglesia'] });
      informe.ve(
        await evalua(
          `!interfaz.lug && $('ficha').innerText.includes('Esto todavía no se puede') && $('ficha').innerText.includes('Un pueblo sin banco') && !A.a.bn.shut`
        ),
        'el banco y la iglesia no se sacan y aparece «Esto todavía no se puede»'
      );

      // 4 · el pueblo sin súper ni taller, con las 157 personas
      informe.ve(await escribe(TEXTO_SIN_DOS, MARCA_SIN_DOS), 'se arma el pueblo sin súper ni taller');
      const pan = await evalua(`$('ficha').innerText`);
      ver('punto de partida', pan);
      informe.ve(
        await evalua(
          `A.lug && A.lug.sin.join() === 'super,taller' && A.lug.gente === 157 && A.a.super.shut === 1 && A.a.tall.shut === 1 && !A.p.some(p => p.job === 'super' || p.job === 'tall') && A.day === ${dia0}`
        ),
        'nace sin esos dos lugares y sin nadie que trabaje ahí, el mismo día que el pueblo de siempre'
      );
      {
        const genteHoy = await evalua('A.p.length');
        informe.ve(
          genteHoy <= gentePrevia && genteHoy > 120 && pan.includes('157 personas'),
          `vale con el pueblo de 157, sin sumar gente (${genteHoy} personas hoy; el de siempre, ${gentePrevia})`
        );
      }
      informe.ve(
        /No hay supermercado: [^\n]*se trae de afuera/.test(pan) && /No hay taller: [^\n]*no se consigue/.test(pan),
        'el panel lo dice con palabras'
      );
      informe.ve(
        await evalua('Math.abs(Motor.revisaLasCuentas(A)) < 1e-6'),
        `la plata cierra (${(await evalua('Motor.revisaLasCuentas(A)')).toExponential(1)})`
      );
      await evalua(`document.querySelector('[data-pgo]').click(); 1`);
      await evalua('ponEnMarcha(true); 1');
      await espera(5000);
      {
        const dibujados = await evalua(`${dibujo}(${LOS_25})`),
          borrados = dibujados.filter(x => x[0] === 'super' || x[0] === 'tall'),
          siguen = dibujados.filter(x => x[0] !== 'super' && x[0] !== 'tall');
        informe.ve(
          borrados.length === 2 && borrados.every(x => x[1] === 1 && x[2] === 0),
          `en el mapa 3D no se dibuja el súper ni el taller (${corta(borrados)})`
        );
        informe.ve(
          siguen.length === 23 && siguen.every(x => x[1] === 0 && x[2] === 1),
          `y los otros 23 lugares siguen dibujados${siguen.every(x => x[1] === 0 && x[2] === 1) ? '' : ' · ' + corta(siguen.filter(x => x[1] || !x[2]))}`
        );
      }
      informe.ve(
        await evalua(
          `Pueblo.en('super').length === 0 && Pueblo.en('tall').length === 0 && !Pueblo._dbg().walkers.concat(Pueblo._dbg().trucks).some(o => ['super', 'tall'].includes(o.to) || ['super', 'tall'].includes(o.at))`
        ),
        'nadie camina hacia ahí ni figura adentro'
      );
      {
        const fichaSuper = await ficha('super'),
          fichaTaller = await ficha('tall');
        ver('ficha del súper', fichaSuper);
        ver('ficha del taller', fichaTaller);
        informe.ve(
          /En este pueblo no hay\. [^\n]*se trae de afuera/.test(fichaSuper) &&
            /En este pueblo no hay\. [^\n]*no se consigue/.test(fichaTaller),
          'la ficha de cada uno dice que en este pueblo no hay, y qué pasa'
        );
        const uso = (fichaSuper.match(/Uso de su capacidad\n([^\n]+)/) || [])[1],
          raros = [
            uso && uso !== '0%' && `«Uso de su capacidad: ${uso}»`,
            /Asegurada\nSí/.test(fichaSuper) && '«Asegurada: Sí»',
            /Sus precios, contra el comienzo\n[+−-]\d/.test(fichaTaller) &&
              `«Sus precios, contra el comienzo: ${(fichaTaller.match(/contra el comienzo\n([^\n]+)/) || [])[1]}»`
          ].filter(Boolean);
        informe.ve(
          !raros.length,
          `la ficha de un lugar que no hay no le pone números de un lugar que anda${raros.length ? ' · muestra ' + raros.join(', ') : ''}`
        );
        for (const tab of ['Hablarle', 'Qué hacer', 'Cómo decide', 'Cuentas', 'Relaciones']) {
          const solapa = await ficha('super', tab);
          ver('súper, ' + tab, solapa);
        }
        await evalua(`interfaz.tb = {}; 1`);
        await revisaErrores('las solapas de la ficha de un lugar que no hay');
        await ficha('super');
        const boton = await evalua(`!!$('ficha').querySelector('[data-entra="super"]')`),
          entra = await evalua(`!!entrar('super')`);
        await espera(2500);
        const hay = await evalua(`Interior.casa === 'super' ? [...Interior._g().keys()].length : -1`);
        if (FOTOS) await foto('adentro-del-super-que-no-hay');
        await evalua(`Interior.salir(); ponEnMarcha(false); 1`);
        await espera(600);
        informe.ve(
          !boton && !entra,
          `a un lugar que no hay no se puede entrar a verlo por dentro (${boton ? 'la ficha ofrece «Ver por dentro»' : 'la ficha no lo ofrece'}; ${entra ? `se entra, y adentro hay ${hay} personas` : 'no se entra'})`
        );
        await revisaErrores('entrar a un lugar que no hay');
      }
      {
        await evalua(`for (let i = 0; i < 3; i++) { Motor.pasaUnDia(A); A.ev = []; } dibujaFicha(true); 1`);
        const fichaPlaza = await ficha('plaza');
        ver('todo el pueblo', fichaPlaza);
        const enSuper = (fichaPlaza.match(/Lo que vendía supermercado\n([^\n]+)/) || [])[1],
          enTaller = (fichaPlaza.match(/Se quiso comprar en taller, desde que empezaste\n([^\n]+)/) || [])[1];
        informe.ve(/Lugares que no hay\nSupermercado, Taller/.test(fichaPlaza), '«Todo el pueblo» lista los lugares que no hay');
        informe.ve(
          enSuper === 'Se trae de afuera, si alcanza para pagarlo' &&
            !/Se quiso comprar en supermercado/.test(fichaPlaza) &&
            !!enTaller &&
            /^\$\s?\d[\d.,]*/.test(enTaller) &&
            /No se consiguió/.test(enTaller),
          `y, tres días después de empezar, del súper dice que se trae de afuera, sin monto, y del taller cuánto se quiso comprar (súper: ${enSuper}; taller: ${enTaller})`
        );
        informe.ve(
          await evalua(`(n => Object.values(n).every(q => Object.values(q).every(x => Number.isFinite(x) && x >= 0)))(A.nohay)`),
          'esas cantidades son números que existen y no son negativos'
        );
      }
      await evalua(`abrir(null); ponEnMarcha(true); 1`);
      await espera(4000);
      if (FOTOS) await foto('pueblo-sin-super-ni-taller');
      await revisaErrores('el pueblo sin súper ni taller, andando');

      // 5 · un lugar que cerró jugando sigue con su edificio
      {
        await evalua(`ponEnMarcha(false); A.a.bar.shut = 1; dibujaFicha(true); 1`);
        await espera(1500);
        const dibujados = await evalua(`${dibujo}(['bar'])`),
          fichaBar = await ficha('bar');
        informe.ve(
          dibujados[0][1] === 0 && dibujados[0][2] === 1 && !fichaBar.includes('En este pueblo no hay'),
          `un lugar que cerró con la partida en marcha sigue mostrando su edificio y su ficha no dice que no hay (${corta(dibujados)})`
        );
        await evalua(`delete A.a.bar.shut; abrir(null); 1`);
      }

      // 6 · un experimento en ese pueblo se repite igual, también desde el archivo
      {
        await evalua(
          `ponEnMarcha(false); interfaz.modo = 'exp'; interfaz.cada = 0; Object.assign(interfaz.x, { k: 'num', id: 'iva', v: A.r.iva === 5 ? 9 : 5, ia: 0, t: 60, paso: 'armar' }); empezar(); 1`
        );
        const corrio = await hasta(
          `interfaz.x.paso === 'ver' && !!experimentoAbierto && !!experimentoAbierto.corridas[0].fin && !!document.querySelector('[data-xrepe]')`,
          90
        );
        informe.ve(
          corrio &&
            (await evalua(
              `Math.abs(Motor.revisaLasCuentas(A)) < 1e-6 && Math.abs(Motor.revisaLasCuentas(paralelos.antes)) < 1e-6 && A.a.super.shut === 1 && experimentoAbierto.con.lug.sin.join() === 'super,taller'`
            )),
          'un experimento de sesenta días corre en el pueblo sin súper ni taller, y la plata cierra en el pueblo y en su copia'
        );
        if (corrio) {
          await evalua(`document.querySelector('[data-xrepe]').click(); 1`);
          await espera(400);
          await evalua(`document.querySelector('[data-repe=reglas]').click(); 1`);
          await espera(300);
          await hasta(`interfaz.x.paso === 'repe' && !estadoIA.est && !!avisoDelExperimento`, 90);
          const dicho = await evalua('avisoDelExperimento');
          informe.ve(/^Dio lo mismo/.test(dicho), `repetido en el juego da lo mismo («${dicho}»)`);
          const archivo = path.join(perfil, 'exp.json');
          fs.writeFileSync(archivo, await evalua('cierraR(); JSON.stringify(experimentoAbierto)'));
          const [codigo, salida] = await new Promise(termina => {
            const proceso = spawn(process.execPath, [path.join(__dirname, 'repite.js'), archivo]);
            let junta = '';
            proceso.stdout.on('data', d => {
              junta += d;
            });
            proceso.stderr.on('data', d => {
              junta += d;
            });
            proceso.on('close', c => termina([c, junta]));
          });
          informe.ve(
            !codigo && (salida.match(/dio lo mismo/g) || []).length === 2,
            `y sin abrir el juego, repite.js da lo mismo con el archivo guardado${codigo ? ': ' + salida.trim().split('\n').slice(-4).join(' · ') : ''}`
          );
          await evalua(`window.__f = JSON.stringify(experimentoAbierto); reset(); comienza(); abreR(new File([__f], 'x.json')); 1`);
          informe.ve(await hasta(`interfaz.x.paso === 'repe' && !!experimentoAbierto`, 8), 'el archivo se abre en otra partida');
          await evalua(`document.querySelector('[data-repe=reglas]').click(); 1`);
          await espera(300);
          await hasta(`interfaz.x.paso === 'repe' && !estadoIA.est && !!avisoDelExperimento`, 90);
          informe.ve(
            await evalua(
              `/^Dio lo mismo/.test(avisoDelExperimento) && A.lug.sin.join() === 'super,taller' && Math.abs(Motor.revisaLasCuentas(A)) < 1e-6`
            ),
            `y ahí también da lo mismo («${await evalua('avisoDelExperimento')}»)`
          );
          const dibujados = await evalua(`${dibujo}(['super', 'tall', 'bar'])`);
          informe.ve(
            dibujados[0][1] === 1 && dibujados[1][1] === 1 && dibujados[2][1] === 0,
            `con el experimento abierto, el mapa es el de ese pueblo: sin súper ni taller (${corta(dibujados)})`
          );
        }
        await revisaErrores('el experimento');
      }

      // 7 · los lugares del Estado: escuela, salita, comisaría e instituto
      await evalua(`reset(); $('comenzar').click(); 1`);
      await espera(500);
      const panelInicial = await evalua(`$('ficha').innerText`),
        DEL_ESTADO = ['esc', 'hosp', 'comi', 'inst'];
      {
        informe.ve(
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
        const panel = await evalua(`$('ficha').innerText`);
        ver('punto de partida', panel);
        informe.ve(
          /No hay escuela, hospital, comisaría ni instituto de investigación: [^\n]*el Estado no toma a nadie/.test(panel) &&
            (await evalua(
              `A.lug.sin.length === 4 && Math.abs(Motor.revisaLasCuentas(A)) < 1e-6 && !A.p.some(p => p.job && ${JSON.stringify(DEL_ESTADO)}.includes(Motor.puesto(A, p)))`
            )),
          'el panel lo dice, nadie trabaja en ninguno de los cuatro y la plata cierra'
        );
        await evalua(`document.querySelector('[data-pgo]').click(); ponEnMarcha(true); 1`);
        await espera(4000);
        const dibujados = await evalua(`${dibujo}(${JSON.stringify(DEL_ESTADO)})`);
        informe.ve(
          dibujados.every(x => x[1] === 1 && x[2] === 0) &&
            (await evalua(`${JSON.stringify(DEL_ESTADO)}.every(i => !Pueblo.en(i).length)`)),
          `ninguno de los cuatro se dibuja ni tiene gente adentro (${corta(dibujados)})`
        );
        const mal = [];
        for (const i of DEL_ESTADO) {
          const otraFicha = await ficha(i);
          ver('ficha de ' + i, otraFicha);
          if (!/En este pueblo no hay\. El Estado no toma a nadie para eso\./.test(otraFicha)) mal.push(i + ' no lo dice');
          if (/undefined|NaN|Infinity|null/.test(otraFicha)) mal.push(i + ' muestra un número que no existe');
        }
        informe.ve(
          !mal.length,
          `la ficha de cada uno dice que no hay y que el Estado no toma a nadie${mal.length ? ' · ' + mal.join('; ') : ''}`
        );
        const unaFicha = await ficha('plaza');
        ver('todo el pueblo', unaFicha);
        informe.ve(
          /Lugares que no hay\nEscuela, Hospital, Comisaría, Instituto de investigación/.test(unaFicha),
          '«Todo el pueblo» los lista'
        );
        await ficha('gob');
        await ficha('censo');
        await evalua(`abrir(null); 1`);
        await revisaErrores('el pueblo sin lugares del Estado');
      }

      // 8 · de vuelta en el pueblo de siempre no queda nada de lo anterior
      {
        await evalua(`reset(); $('comenzar').click(); 1`);
        await espera(500);
        const panelNuevo = await evalua(`$('ficha').innerText`);
        await evalua(`document.querySelector('[data-pgo]').click(); ponEnMarcha(false); 1`);
        await espera(2500);
        const dibujados = await evalua(`${dibujo}(${LOS_25})`),
          fichaPlaza = await ficha('plaza'),
          fichaSuper = await ficha('super');
        informe.ve(
          dibujados.every(x => x[1] === 0 && x[2] === 1),
          `al empezar de nuevo, el pueblo de siempre tiene sus 25 lugares dibujados${dibujados.every(x => x[1] === 0 && x[2] === 1) ? '' : ' · ' + corta(dibujados.filter(x => x[1] || !x[2]))}`
        );
        const quedo = await evalua(
          `[A.lug ? JSON.stringify(A.lug.sin || null) : null, A.nohay ? Object.keys(A.nohay) : null, interfaz.lug ? JSON.stringify(interfaz.lug.sin || null) : null, A.p.length]`
        );
        informe.ve(
          !/Lugares que no hay|Se quiso comprar/.test(fichaPlaza) &&
            !fichaSuper.includes('En este pueblo no hay') &&
            !quedo[0] &&
            !quedo[1],
          `y ni «Todo el pueblo» ni la ficha del súper hablan de lugares que no hay (${corta(quedo)})`
        );
        informe.ve(
          !/No hay/.test(panelNuevo) && (!quedo[2] || quedo[2] === 'null'),
          `y el punto de partida no se queda con los lugares que faltaban en el pueblo anterior (interfaz.lug.sin: ${quedo[2]})`
        );
      }
      await revisaErrores('al final');
      // control: la prueba puede fallar
      {
        const leido = await entiende({ falta: [{ k: 'super', n: 'sin súper' }] }, 'Un pueblo sin súper.'),
          dibujados = await evalua(`${dibujo}(['super'])`);
        informe.ve(
          leido.sin.join() === 'super' && dibujados[0][1] === 0 && dibujados[0][2] === 1,
          'control: la lectura distingue un lugar que sí se nombró, y el mapa uno que sí está'
        );
      }
    } catch (error) {
      informe.ve(false, error.message.slice(0, 600) + (await dice().catch(() => '')));
    }
    clearTimeout(tope);
    informe.fin();
    cierra();
  })();
}
