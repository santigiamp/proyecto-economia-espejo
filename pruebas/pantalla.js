/* Economía Espejo · prueba en pantalla: abre el juego en un Chrome sin ventana y con perfil aparte, y lo usa como alguien que juega.
   La IA es de mentira, así que no gasta nada, y tus experimentos guardados no se tocan. Hace falta Chrome (o CHROME=ruta) y conexión, por Three.js.
   Uso: node pruebas/pantalla.js [carpeta donde dejar fotos] [--juego | --hecho | --hacer | --repite | --caja | --fondo, para correr solo una parte]
        FECHA=2027-03-15 node pruebas/pantalla.js --repite    le hace creer al navegador que hoy es ese día: la partida nueva empieza en otra fecha, con otro año ya vivido */
'use strict';
const fs = require('fs'),
  http = require('http'),
  os = require('os'),
  path = require('path'),
  { spawn } = require('child_process'),
  { RAIZ, juez } = require('./carga.js'),
  J = juez('Pantalla'),
  PARTE = (process.argv.find(a => /^--(juego|hecho|hacer|repite|caja|fondo)$/.test(a)) || '').slice(2),
  FOTOS = process.argv.slice(2).find(a => !a.startsWith('--')),
  FECHA = /^\d{4}-\d\d-\d\d$/.test(process.env.FECHA || '') ? process.env.FECHA : '',
  espera = ms => new Promise(r => setTimeout(r, ms));
const CHROME =
  process.env.CHROME ||
  [
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  ].find(f => fs.existsSync(f));
if (!CHROME) {
  console.log('Pantalla: no se probó, falta Chrome');
  process.exit(3);
}
const TIPO = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.webp': 'image/webp' };
function falsa(t) {
  // contesta algo con sentido para cada consulta, siempre igual
  const L = t.split(/LUGARES[^\n]*:\n/)[1],
    lug = L ? [...L.matchAll(/^(\w+) [^\n]*?: /gm)].map(m => m[1]) : [],
    gente = [...t.matchAll(/^#(\d+) /gm)].map(m => +m[1]);
  if (t.includes('<lugar>'))
    return {
      gente: 0,
      ng: '',
      vive: {},
      cosas: [],
      arranca: { tra: { x: 2, n: 'falta mucho trabajo' }, est: { x: 2, n: 'el Estado debe mucho' } },
      no: []
    };
  if (t.includes('<hacer>')) {
    const q = t.split('<hacer>\n')[1].split('\n<')[0];
    return q.includes('IVA')
      ? { hace: [{ id: 'r:iva', d: { x: 15 }, n: { x: '15%' } }], no: ['un arcoíris'] }
      : q.includes('bono')
        ? { hace: [{ id: 'bono', d: { x: 100000 }, n: { x: q.includes('100 mil') ? '100 mil pesos' : 'un bono' } }], no: [] }
        : { hace: [{ id: 'inventada' }], no: [] };
  }
  if (t.includes('<texto>'))
    return t.includes('El IVA')
      ? { hace: [{ que: 'regla', id: 'iva', x: t.includes('10%') ? 10 : '?' }], no: [] }
      : /<texto>[^<]*el doble/.test(t)
        ? {
            hace: [
              {
                que: 'hecho',
                tit: 'Llega la automatización',
                txt: 'Llegan máquinas y programas nuevos: con el mismo trabajo, cada empresa produce el doble.',
                ve: 'todos',
                ef: [
                  {
                    v: 'tecnica',
                    a: ['empresas'],
                    c: 'rinde',
                    x: 100,
                    n: 'el doble',
                    tarda: /<texto>[^<]*seis meses/.test(t) ? 6 : 3,
                    nt: 'en seis meses',
                    queda: 1
                  }
                ]
              }
            ],
            no: []
          }
        : t.includes('rebaja sin decir')
          ? {
              hace: [
                {
                  que: 'hecho',
                  tit: 'Cartel',
                  txt: 'Rebaja en asado.',
                  ve: 'puerta',
                  lu: 'super',
                  t: 5,
                  nt: 'cinco días',
                  ef: [{ v: 'oferta', g: [12], x: 25, n: 'rebaja' }]
                }
              ],
              no: []
            }
          : {
              hace: [
                {
                  que: 'hecho',
                  tit: 'Cartel en el súper',
                  txt: 'En la puerta del súper hay un cartel: 30% menos en asado y pollo.',
                  ve: 'puerta',
                  lu: 'super',
                  t: 5,
                  nt: 'cinco días',
                  ef: [{ v: 'oferta', g: [12, 13], x: 30, n: '30% menos' }]
                }
              ],
              no: ['un globo en la puerta']
            };
  if (t.includes('hay un cartel'))
    return gente.map(id => ({
      id,
      dice: id % 2 ? 'Voy hoy al súper, llevo dos kilos de asado y les cuento a mis amigos.' : 'Yo no voy, en casa alcanza con lo que hay.'
    }));
  if (t.includes('cuenta:A QUIÉN'))
    return gente.map(id => ({
      id,
      hace:
        id % 2
          ? [
              { cita: 'Voy hoy al súper', va: 'super', x: 0, n: 'hoy' },
              { cita: 'llevo dos kilos de asado', va: 'lleva:12', x: 2, n: 'dos kilos' },
              { cita: 'les cuento a mis amigos', va: 'cuenta:amigos', x: 1, n: '' }
            ]
          : [{ cita: 'voy mañana al súper', va: 'super', x: 1, n: 'mañana' }]
    }));
  if (t.includes('¿CUÁNTO?'))
    return t
      .split('¿CUÁNTO?')[1]
      .split('\n\n')
      .filter(b => b.includes('Dijo: «'))
      .map(b => {
        const id = b.trim().split(' ')[0];
        return { id: id[0] === '#' ? +id.slice(1) : id, x: { a: id[0] === '#' ? 60 : -(globalThis.__cu || 5) } };
      });
  if (!t.includes('CONTESTÓ'))
    return lug.length
      ? lug.map(id => ({
          id,
          dice: id === 'bc' ? 'Por ahora miro cuántos dólares quedan.' : 'Bajo un poco los precios y en un mes lo miro.'
        }))
      : gente.map(id => ({ id, dice: 'Compro menos en el bar, cuido cada peso, quiero tener un hijo y riego las plantas.' }));
  if (lug.length > 1 && lug.includes('ropa')) throw { code: 'invalid_json' }; // una respuesta que llega rota cada vez que van todos juntos
  // copia mal a propósito: pone números que nadie dijo y cosas que nadie hizo, para ver que el juego no las deje pasar
  return lug.length
    ? lug.map(id => ({
        id,
        hace:
          id === 'bc'
            ? []
            : [
                { cita: 'Bajo un poco los precios', va: 'precio', x: -40, n: 'un poco' },
                { cita: 'en un mes lo miro', va: 'vuelve', x: 30, n: 'en un mes', que: 'cómo vienen las ventas' },
                { cita: 'tomo a dos personas', va: 'empleo', x: 2, n: 'dos' }
              ]
      }))
    : gente.map(id => ({
        id,
        hace: [
          { cita: 'Compro menos en el bar', va: 'compra:bar', x: 10, n: '' },
          { cita: 'riego las plantas', va: 'rato:riega' },
          ...(id % 3 ? [] : [{ cita: 'quiero tener un hijo', va: 'plan:hijo' }]),
          { cita: 'gasto 65 de cada 100', va: 'gasto', x: 65, n: '65' }
        ]
      }));
}
const OTRODIA = FECHA
  ? `{ const D = Date, off = new D('${FECHA}T12:00:00').getTime() - D.now(); window.Date = class extends D { function Object() { [native code] }(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } }; } `
  : '';
const ANTES =
  OTRODIA +
  `Storage.prototype.setItem = () => {}; window.__mal = []; window.__n = 0; addEventListener('error', e => __mal.push(e.message + ' ' + (e.filename || '').split('/').pop() + ':' + e.lineno)); addEventListener('unhandledrejection', e => __mal.push(String(e.reason && e.reason.stack || e.reason))); { const f = console.error; console.error = (...a) => { __mal.push(a.map(String).join(' ').slice(0, 400)); f(...a); }; } ${falsa}; window.claude = { use: async k => k === 'sample' ? { json: async t => { __n++; await new Promise(r => setTimeout(r, 30)); return falsa(t); } } : null };`;
(async () => {
  const srv = http.createServer((q, r) => {
    let f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0]));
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
    J.ve(false, 'tardó más de tres minutos');
    J.fin();
    cierra();
  }, 180000);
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
        const r = await manda('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true, replMode: true });
        if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception || {}).description || r.exceptionDetails.text);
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
        if (FOTOS) {
          const r = await manda('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
          fs.mkdirSync(FOTOS, { recursive: true });
          fs.writeFileSync(path.join(FOTOS, n + '.jpg'), Buffer.from(r.data, 'base64'));
        }
      };
    dice = async () => ' · ' + JSON.stringify(await ev('__mal.slice(0, 3)'));
    await manda('Page.enable');
    await manda('Emulation.setDeviceMetricsOverride', { width: 1400, height: 820, deviceScaleFactor: 1, mobile: false });
    await manda('Page.addScriptToEvaluateOnNewDocument', { source: ANTES });
    await manda('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/` });
    J.ve(await hasta('!!(window.Pueblo && Pueblo.vista3)', 45), 'abre en 3D');
    if (FECHA) J.ve((await ev(`new Date().toISOString().slice(0, 10)`)) === FECHA, `para el navegador hoy es ${FECHA}`);
    await espera(1500);
    await foto('1-comienzo');
    J.ve((await ev('Pueblo.solo && Pueblo.en("igl").length')) === 13, 'empieza con la iglesia, los doce fieles y el sacerdote');
    J.ve(
      await ev(
        `(g => { const v = n => g.S.grupo.children.filter(o => o.userData.cu === n && o.visible).length; return v('plaza') > 3 && v('solo') > 0 && !v(''); })(Pueblo.vista3._g)`
      ),
      'y con la plaza enfrente, sin el resto del pueblo'
    );
    await ev(`$('comenzar').click(); 1`);
    J.ve(
      await ev(
        `interfaz.ini === 1 && !!$('ialug') && !$('ficha').querySelector('select, input') && getComputedStyle($('comenzar')).display === 'none'`
      ),
      '«Comenzar» muestra el punto de partida: una caja de texto, sin listas'
    );
    {
      const p0 = await ev(`$('ialug').placeholder`);
      J.ve(!!p0 && (await hasta(`$('ialug').placeholder !== ${JSON.stringify(p0)}`, 7)), 'y sugiere ejemplos que cambian');
    }
    await ev(`$('ialug').focus(); 1`);
    await manda('Input.insertText', { text: 'Un pueblo donde falta mucho trabajo.' });
    await ev(`document.querySelector('[data-ia=lugar] button').click(); 1`);
    await hasta('!!interfaz.lee', 8);
    J.ve(await hasta(`!NACE && A.par.n.tra === 2 && Motor.situacion(A).un > 12`, 60), 'se arma un pueblo donde falta trabajo');
    J.ve(await ev(`!A.par.n.est`), 'un problema que nadie nombró no se pone');
    J.ve(
      await ev(`$('ficha').innerText.includes(Motor.situacion(A).un + ' buscan trabajo')`),
      'y dice cuántos buscan, contados en ese pueblo'
    );
    await foto('1-partida');
    await ev(`document.querySelector('[data-pgo]').click(); 1`);
    J.ve(
      await ev(`!interfaz.ini && A.marks.length === 0 && !!document.querySelector('.reto')`),
      'se empieza con ese pueblo y el problema queda a la vista'
    );
    await ev('playing(true); 1');
    const h0 = await ev('Pueblo.hora');
    await espera(3000);
    J.ve((await ev('Pueblo.hora')) !== h0 && !(await ev('Pueblo.solo')), 'con «Comenzar» aparece el pueblo y corre la hora');
    await foto('2-pueblo');
    if (!PARTE || PARTE === 'juego') {
      // el juego y un experimento con una regla
      await ev(`$('masb').click(); document.querySelector('#nav [data-do=nuevo]').click(); 1`);
      J.ve(
        await ev(`!!document.querySelector('.ask') && document.querySelector('.ask').getBoundingClientRect().height > 20`),
        '«Empezar de nuevo» muestra la confirmación'
      );
      await ev(`document.querySelector('.ask [data-no]').click(); 1`);
      await ev('Interior.entrar(Motor.hogaresHabitados(A)[0]); 1');
      await espera(2500);
      J.ve(await ev('!!Interior.casa'), 'se entra a una casa');
      await foto('3-casa');
      await ev('Interior.salir ? Interior.salir() : document.querySelector("[data-sale]").click(); 1');
      const C = (z, t, id = 'super') =>
          ev(
            `(d => JSON.stringify([d.hace.map(z => [z.k, z.x === undefined ? '' : z.x]), d.mal.length]))(copiado({ hace: [${JSON.stringify(z)}] }, ${JSON.stringify(t)}, ${JSON.stringify(id)}))`
          ),
        igual = async (z, t, r, n, id) => {
          const x = await C(z, t, id);
          J.ve(x === r, `${n}${x === r ? '' : ': ' + x}`);
        };
      await igual(
        { cita: 'Prefiero bajar de a poco, un par de puntos', va: 'precio', x: -2, n: 'un par de puntos' },
        'Prefiero bajar de a poco, un par de puntos, y ver.',
        '[[["precio",-2]],0]',
        '«un par de puntos» es 2'
      );
      await igual(
        { cita: 'bajo un poquito', va: 'precio', x: -3, n: 'un poquito' },
        'Bajo un poquito para Año Nuevo.',
        '[[["precio","?"]],0]',
        '«un poquito» no es un número: se le pregunta'
      );
      await igual(
        { cita: 'no despido a nadie', va: 'despide', x: 'nunca', n: 'no despido a nadie' },
        'Aguanto y no despido a nadie.',
        '[[["despide","nunca"]],0]',
        '«no despido a nadie» es nunca'
      );
      await igual({ cita: 'gasto 65 de cada 100', va: 'gasto', x: 65, n: '65' }, 'Cuido cada peso.', '[[],1]', 'lo que no dijo no pasa');
      await ev(
        `playing(false); interfaz.modo = 'exp'; interfaz.cada = 0; Object.assign(interfaz.x, { k: 'num', id: 'iva', v: 0, ia: 1, t: 60, paso: 'armar' }); window.__p = A.ps.slice(); empezar(); 1`
      );
      J.ve(
        await hasta(`interfaz.x.paso === 'corre' && document.getElementById('noche').classList.contains('si')`, 15),
        'en un experimento el mapa se oscurece'
      );
      J.ve(await hasta(`interfaz.x.paso === 'ver'`, 90), 'el experimento con cada persona termina');
      J.ve(
        await ev(
          `(f => { const h = [...f.querySelectorAll('h3')].map(x => x.textContent), i = t => h.findIndex(x => x.startsWith(t)), b = [...f.querySelectorAll('.imp tbody tr:not(.gr) .br')].map(x => +x.getAttribute('width')); return i('Cómo se movió la economía') >= 0 && i('De mayor a menor impacto') === i('Cómo se movió la economía') + 1 && i('Qué decidió la gente') === h.length - 1 && f.querySelectorAll('.imp tbody tr:not(.gr)').length === COMPARA.length && b.every((x, j) => !j || x <= b[j - 1] + .11); })($('ficha'))`
        ),
        'el informe empieza por la economía, ordena todo de mayor a menor impacto y deja para el final lo que dijo la gente'
      );
      J.ve(
        (await hasta(`!!siNada()`, 60)) && (await ev(`(W => W.day === A.day && W.r.iva === A.par.r.iva && Motor.audit(W) < 1)(siNada())`)),
        'compara con el mismo pueblo sin tocar nada'
      );
      await espera(2500);
      J.ve(!(await ev(`document.getElementById('noche').classList.contains('si')`)), 'y se aclara con el resultado');
      await foto('4-resultado');
      const r = JSON.parse(
        await ev(
          `JSON.stringify({ n: __n, bajan: Math.round((A.a.super.mk || 1) * 1000) / 1000, toma: Motor.reglaPara(A, 'pla', 'super') - ((A.par.ov.pla || {}).super || 0), gasto: A.p.filter(p => p.cri).length, va: (A.dic.find(d => d.w !== undefined && d.h.some(h => h[3] === 'va:bar')) || { h: [[0, 0, 0]] }).h[0][2], flota: Motor.deFlota(A), bar: Object.values(A.a).filter(a => a.va && a.va['va:bar'] < 1 || a.va && a.va.bar < 1).length, veces: separados.antes.ia.length, cierra: Math.abs(Motor.audit(A)), err: estadoIA.err })`
        )
      );
      J.ve(
        r.bajan < 1 && r.bajan > 0.7 && r.bar > 5,
        `lo que decidieron llegó al motor (súper a ${r.bajan}, ${r.bar} casas compran menos en el bar)`
      );
      J.ve(
        Math.abs(r.bajan - 0.95 ** Math.round(Math.log(r.bajan) / Math.log(0.95))) < 0.002,
        'el número lo puso quien decidió, no quien lo copió'
      );
      J.ve(!r.toma && !r.gasto, 'lo que nadie dijo no se aplica');
      J.ve(
        await ev(`A.dic.some(d => d.w !== undefined && d.f) && A.p.filter(p => p.pl && p.pl.k === 'hijo').every(p => p.age >= 18)`),
        'lo que no se puede no pasa, y queda dicho'
      );
      J.ve(await ev(`(A.a.ropa.mk || 1) < 1`), 'si una respuesta llega rota, se vuelve a pedir de a uno');
      J.ve(r.flota, 'el dólar arranca flotando');
      J.ve(r.veces >= 3 && r.veces < 12, `se les pregunta el día del cambio, al mes y cuando dijeron (${r.veces} veces, ${r.n} consultas)`);
      J.ve(r.cierra < 1e-6 && !r.err, `la plata cierra${r.err ? ' · ' + r.err : ''}`);
    }
    if (!PARTE || PARTE === 'hecho') {
      // un hecho escrito con palabras
      const escribe = async s => {
        await ev(
          `Object.assign(interfaz.x, { ia: 1, paso: 'armar', lee: null, txt: '' }); playing(false); interfaz.modo = 'exp'; interfaz.cada = 0; interfaz.panel = 'exps'; render(true); $('iapro').value = ${JSON.stringify(s)}; document.querySelector('[data-ia=probar] button').click(); 1`
        );
        return hasta('!estadoIA.est && !!interfaz.x.lee', 10);
      };
      await escribe('Que el súper ponga una rebaja sin decir de cuánto en el asado, por cinco días.');
      J.ve(
        await ev(`interfaz.x.lee.falta.length === 1 && document.querySelector('[data-xgo]').disabled`),
        'si no se dijo cuánto, el juego no lo inventa: lo pide'
      );
      await escribe('Que el súper ponga en la puerta un cartel con 30% menos en asado y pollo por cinco días, y un globo.');
      J.ve(
        await ev(`$('ficha').innerText.includes('30% menos en asado') && $('ficha').innerText.includes('un globo')`),
        'escrito con palabras, dice qué entendió y qué no puede hacer'
      );
      await foto('5-escrito');
      await ev(`document.querySelector('[data-xgo]').click(); 1`);
      J.ve(await hasta(`separados.antes.hc && interfaz.x.paso === 'ver'`, 60), 'el experimento del cartel termina');
      await espera(600);
      await foto('5-cartel');
      const q = JSON.parse(
        await ev(
          `JSON.stringify({ sabe: Object.keys(A.he.v).length, voz: Object.values(A.he.v).filter(z => typeof z.de === 'number').length, fuera: A.he.van.filter(z => z[3]).length, asado: [A.ojo.q[0], paralelos.antes.ojo.q[0]], pares: (A.dic || []).filter(d => d.d >= separados.antes.d && d.w !== undefined && d.w % 2 === 0 && /al súper/.test((d.z || []).join())).length, audit: Math.abs(Motor.audit(A)), txt: $('ficha').innerText.includes('Se lo contaron') })`
        )
      );
      J.ve(q.voz > 0 && q.sabe > q.voz, `lo vieron ${q.sabe - q.voz} y a ${q.voz} se lo contaron`);
      J.ve(q.fuera > 3, `${q.fuera} salidas por el cartel`);
      J.ve(q.asado[0] > q.asado[1] * 1.1, `se vende más asado (${q.asado.map(x => x.toFixed(0)).join(' contra ')})`);
      J.ve(!q.pares, 'quien dijo que no va, no va, aunque lo copien mal');
      J.ve(q.audit < 1e-6 && q.txt, 'la plata cierra y el resultado lo cuenta');
      await ev(`document.querySelector('[data-xrepe]').click(); 1`);
      await espera(300);
      await ev(`document.querySelector('[data-repe=dichas]').click(); 1`);
      await espera(300);
      J.ve(
        (await hasta(`interfaz.x.paso === 'repe' && !estadoIA.est`, 30)) &&
          (await ev(
            `/^Dio lo mismo/.test(avisoDelExperimento) && experimentoAbierto.corridas[0].sup === Object.keys(A.he.v).length && $('ficha').innerText.includes('Se enteraron')`
          )),
        'un hecho se repite igual con lo que ya había decidido cada uno'
      );
    }
    if (!PARTE || PARTE === 'hacer') {
      // «Qué hacer» es siempre una caja para escribir
      await ev(`interfaz.modo = 'libre'; interfaz.panel = null; playing(false); 1`);
      const sin = JSON.parse(
        await ev(
          `JSON.stringify([Motor.hogaresHabitados(A)[0], 'p' + A.p.find(p => p.age > 25 && !p.fijo).id, 'super', Motor.BANKS[0], 'gob', 'bc', 'igl', 'plaza', 'calle', 'lote3', 'puerto', 'aero', 'bolsa', 'inst', 'cong', 'censo', 'hosp', 'esc', 'comi'].filter(id => { abrir(id, true); const f = $('ficha'); return !$('iahaz') || f.querySelector('[data-act], [data-manda]') || !PIDE[tipo(id)]; }))`
        )
      );
      J.ve(!sin.length, `en cada lugar hay una caja y ninguna lista de opciones${sin.length ? ': falla en ' + sin.join(', ') : ''}`);
      const haz = async (id, s) => {
        await ev(
          `abrir('${id}', true); $('iahaz').value = ${JSON.stringify(s)}; document.querySelector('[data-ia=hacer] button').click(); 1`
        );
        return hasta(`!estadoIA.est && !!pedidosEscritos['${id}'].hace`, 10);
      };
      await haz('gob', 'Que el Estado pague un bono a cada casa');
      J.ve(
        await ev(`pedidosEscritos.gob.falta.length === 1 && !document.querySelector('[data-hz=si]')`),
        'si no se dijo cuánto, lo pide y no deja hacerlo'
      );
      await haz('gob', 'Que el Estado pague un bono de 100 mil pesos a cada casa');
      await foto('7-que-hacer');
      const g0 = await ev(`window.__d = A.a[Motor.hogaresHabitados(A)[0]].dep; $('ficha').innerText.includes('Esto va a pasar')`);
      await ev(`document.querySelector('[data-hz=si]').click(); 1`);
      J.ve(
        g0 &&
          (await ev(
            `pedidosEscritos.gob.hizo.length === 1 && !pedidosEscritos.gob.mal.length && Math.abs((A.a[Motor.hogaresHabitados(A)[0]].dep - __d) * Motor.PESO - 1e5) < 1 && Math.abs(Motor.audit(A)) < 1e-6`
          )),
        'con la cantidad dicha se hace, por ese monto, y la plata cierra'
      );
      await haz('plaza', 'Que el IVA pase a 15% y salga un arcoíris');
      J.ve(
        await ev(`$('ficha').innerText.includes('un arcoíris') && !!document.querySelector('[data-hz=exp]')`),
        'lo que no sabe hacer lo dice'
      );
      await ev(`document.querySelector('[data-hz=si]').click(); 1`);
      J.ve((await ev('A.r.iva')) === 15, 'desde la plaza se cambia una regla del pueblo');
      await haz('super', 'Que vuele');
      J.ve(await ev(`!pedidosEscritos.super.hace.length && pedidosEscritos.super.no.length === 1`), 'una acción que no existe no pasa');
      await ev(`menu('plaza', 200, 200); 1`);
      J.ve(
        await ev(`[...$('menu').querySelectorAll('button')].map(b => b.textContent).join() === 'Ver su ficha,Escribir qué hacer'`),
        'el menú del mapa tampoco tiene lista'
      );
      await ev(`$('menu').querySelector('[data-m=haz]').click(); 1`);
      J.ve(await ev(`document.activeElement === $('iahaz')`), 'y lleva a la caja');
    }
    if (!PARTE || PARTE === 'repite') {
      // un experimento se repite igual, sin decisiones o con otras, y viaja en un archivo
      await ev(
        `playing(false); interfaz.modo = 'exp'; interfaz.cada = 0; Object.assign(interfaz.x, { k: 'num', id: 'iva', v: A.r.iva === 5 ? 9 : 5, ia: 1, t: 60, paso: 'armar' }); empezar(); 1`
      );
      await hasta(
        `interfaz.x.paso === 'ver' && !!experimentoAbierto && !!experimentoAbierto.corridas[0].fin && !!document.querySelector('[data-xrepe]')`,
        60
      );
      await ev(`document.querySelector('[data-xrepe]').click(); 1`);
      await espera(400);
      const otra = async k => {
          await ev(`document.querySelector('[data-repe=${k}]').click(); 1`);
          await espera(300);
          return hasta(`interfaz.x.paso === 'repe' && !estadoIA.est`, 60);
        },
        n0 = await ev('__n');
      J.ve(
        (await otra('dichas')) &&
          (await ev(
            `/^Dio lo mismo/.test(avisoDelExperimento) && experimentoAbierto.corridas.length === 1 && experimentoAbierto.corridas[0].dij.some(z => z.D) && experimentoAbierto.corridas[0].m.length > 0`
          )) &&
          (await ev('__n')) === n0,
        'con lo que ya habían decidido da lo mismo, sin preguntarle a la IA'
      );
      await otra('reglas');
      J.ve(
        (await ev(
          `experimentoAbierto.corridas.length === 2 && !igualR(experimentoAbierto.corridas[0], experimentoAbierto.corridas[1]) && !(A.dic || []).some(d => d.d >= experimentoAbierto.r.d)`
        )) && (await ev('__n')) === n0,
        'sin decisiones da distinto, y tampoco pregunta'
      );
      await ev('window.__cu = 9; 1');
      await otra('ia');
      J.ve(
        (await ev(
          `experimentoAbierto.corridas.length === 3 && !igualR(experimentoAbierto.corridas[0], experimentoAbierto.corridas[2]) && $('ficha').innerText.includes('Con IA, 2') && $('ficha').innerText.includes('Qué decidieron')`
        )) && (await ev('__n')) > n0,
        'si deciden otra cosa, queda al lado de la anterior'
      );
      await foto('8-repetir');
      const kb = await ev(`cierraR(); window.__f = JSON.stringify(experimentoAbierto); Math.round(__f.length / 1024)`);
      await ev(`reset(); comienza(); 1`);
      await ev(
        `{ const o = JSON.parse(__f); o.con.p[3].n = '<img src=x onerror="__mal.push(1)">'; abreR(new File([JSON.stringify(o)], 'x.json')); } 1`
      );
      J.ve(
        (await hasta(`interfaz.x.paso === 'repe' && !!experimentoAbierto`, 5)) &&
          (await ev(`corridaEnCurso === null && !/[<>"]/.test(experimentoAbierto.con.p[3].n)`)),
        `se abre desde un archivo de ${kb} KB, y lo que trae no puede ser código`
      );
      J.ve(
        (await otra('dichas')) && (await ev(`/^Dio lo mismo/.test(avisoDelExperimento) && Math.abs(Motor.audit(A)) < 1e-6`)),
        'y en otra partida da lo mismo'
      );
      {
        const f = path.join(perfil, 'exp.json');
        fs.writeFileSync(f, await ev('__f'));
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
        J.ve(!c && (s.match(/dio lo mismo/g) || []).length === 2, `sin abrir el juego, repite.js da lo mismo${c ? ': ' + s : ''}`);
        if (FOTOS) fs.copyFileSync(f, path.join(FOTOS, 'exp.json'));
      }
      J.ve(
        await ev(
          `typeof leeR('{}') === 'string' && typeof leeR('hola') === 'string' && typeof leeR(__f.replace('"juego"', '"a<b":1,"juego"')) === 'string'`
        ),
        'un archivo que no sirve no se abre'
      );
    }
    if (!PARTE || PARTE === 'caja') {
      // un experimento se escribe con palabras, queda guardado y el siguiente empieza el mismo día
      await ev(`reset(); comienza(); 1`);
      const n0 = await ev('LEX.length'),
        d0 = await ev('fechaCompleta(A.day)'),
        hoy = FECHA ? new Date(FECHA + 'T12:00:00') : new Date(),
        sin = () => ev(`!$('ficha').querySelector('select, input') && !!$('iapro')`);
      J.ve(d0.includes(`${hoy.getDate()} de `) && d0.includes(String(hoy.getFullYear())), `el pueblo empieza hoy: ${d0}`);
      J.ve(
        (await sin()) && (await ev(`!$('ficha').querySelector('[data-xgo]')`)),
        'para probar algo hay una caja de texto, sin listas ni deslizadores'
      );
      await foto('9-caja');
      const p0 = await ev(`$('iapro').placeholder`);
      J.ve(!!p0 && (await hasta(`$('iapro').placeholder !== ${JSON.stringify(p0)}`, 7)), 'adentro sugiere ejemplos que van cambiando');
      const lee = async t => {
        await ev(`$('iapro').value = ''; $('iapro').focus(); 1`);
        await manda('Input.insertText', { text: t });
        await ev(`document.querySelector('[data-ia=probar] button').click(); 1`);
        return hasta('!estadoIA.est && !!interfaz.x.lee', 8);
      };
      await lee('El IVA baja');
      J.ve(
        await ev(`$('ficha').innerText.includes('Falta decir cuánto') && document.querySelector('[data-xgo]').disabled`),
        'si falta la cantidad, la pide con palabras'
      );
      await lee('El IVA baja a 10%');
      J.ve(
        (await ev(`$('ficha').innerText.includes('IVA: de 21% a 10%') && !document.querySelector('[data-xgo]').disabled`)) && (await sin()),
        'dice qué entendió antes de empezar'
      );
      await foto('9-entendido');
      await ev(`$('iapro').focus(); 1`);
      await manda('Input.insertText', { text: ' y algo más' });
      J.ve(await ev(`document.querySelector('[data-xgo]').disabled`), 'si se cambia el texto, hay que leerlo de nuevo');
      await lee('El IVA baja a 10%');
      await ev(`document.querySelector('[data-xt="30"]').click(); document.querySelector('[data-xgo]').click(); 1`);
      J.ve(await hasta(`interfaz.x.paso === 'ver' && LEX.length > 0`, 30), 'el experimento termina y queda guardado');
      await espera(800);
      await ev(`document.querySelector('[data-xotro]').click(); 1`);
      J.ve(
        (await ev('fechaCompleta(A.day)')) === d0 &&
          (await ev(`A.r.iva === 21 && !B && !A.marks.length && Math.abs(Motor.audit(A)) < 1e-6 && $('iapro').value === ''`)),
        'probar otra cosa vuelve al mismo día, sin el cambio anterior'
      );
      await manda('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/?otra` });
      await hasta('!!(window.Pueblo && Pueblo.vista3)', 45);
      await hasta('LEX.length > 0', 5);
      J.ve(
        await ev(
          `interfaz.ini === 1 && fechaCompleta(A.day) === ${JSON.stringify(d0)} && LEX.length === ${n0 + 1} && LEX[0].n === 'IVA: de 21% a 10%'`
        ),
        'al volver a abrir hay un pueblo de hoy, y el experimento sigue guardado'
      );
      await ev(`$('comenzar').click(); 1`);
      await ev(`document.querySelector('[data-o=exg]').open = true; document.querySelector('[data-xg]').scrollIntoView(); 1`);
      await foto('9-guardados');
      await ev(`document.querySelector('[data-xg]').click(); 1`);
      J.ve(await hasta(`interfaz.x.paso === 'repe' && !!experimentoAbierto && !interfaz.ini`, 6), 'se abre desde la lista');
      await foto('9-abierto');
      await ev(`document.querySelector('[data-repe=reglas]').click(); 1`);
      await espera(300);
      J.ve((await hasta(`interfaz.x.paso === 'repe'`, 30)) && (await ev(`/^Dio lo mismo/.test(avisoDelExperimento)`)), 'y se repite igual');
      await ev(
        `document.querySelector('[data-xotro]').click(); document.querySelector('[data-o=exg]').open = true; window.__id = document.querySelector('[data-xb]').dataset.xb; document.querySelector('[data-xb]').click(); 1`
      );
      const habia = await ev(`grande(undefined, 'x' + __id).then(o => !!o)`);
      await ev(`document.querySelector('.ask [data-yes]').click(); 1`);
      await espera(700);
      J.ve(
        habia &&
          (await ev(`LEX.length === ${n0}`)) &&
          (await ev(`Promise.all([grande(undefined, 'lista'), grande(undefined, 'x' + __id)]).then(([l, o]) => l.length === ${n0} && !o)`)),
        'y se puede borrar'
      );
    }
    if (!PARTE || PARTE === 'fondo') {
      // algo que llega y queda: corre como una ley, con las diez copias, y el primer día decide quien dirige cada lugar al que le toca
      await ev(`reset(); comienza(); 1`);
      const lee = async t => {
        await ev(`$('iapro').value = ''; $('iapro').focus(); 1`);
        await manda('Input.insertText', { text: t });
        await ev(`document.querySelector('[data-ia=probar] button').click(); 1`);
        return hasta('!estadoIA.est && !!interfaz.x.lee', 8);
      };
      await lee('Llega la automatización: con el mismo trabajo, cada empresa produce el doble.');
      J.ve(
        await ev(`interfaz.x.he.fondo === 1 && !interfaz.x.he.reg[0].tarda && $('ficha').innerText.includes('No dice cuánto tarda')`),
        'si no se dijo cuánto tarda, el juego no lo inventa'
      );
      await lee('Llega la automatización: en seis meses, con el mismo trabajo, cada empresa produce el doble.');
      J.ve(
        await ev(
          `interfaz.x.he.reg[0].tarda === 6 && $('ficha').innerText.includes('queda para siempre') && !document.querySelector('[data-xgo]').disabled`
        ),
        'un cambio de fondo no pide cuántos días dura'
      );
      await foto('10-fondo');
      await ev(
        `document.querySelector('[data-xia="1"]').click(); interfaz.x.t = 60; interfaz.cada = 0; document.querySelector('[data-xgo]').click(); 1`
      );
      J.ve(await hasta(`interfaz.x.paso === 'ver'`, 60), 'corre como cualquier cambio');
      J.ve(
        await ev(
          `Motor.fondos(A).length === 1 && !Motor.fondos(paralelos.antes).length && !esHecho() && separados.antes.ia[0].d === separados.antes.d && separados.antes.ia[0].q.length > 15 && Math.abs(Motor.audit(A)) < 1e-6`
        ),
        'el primer día deciden quienes dirigen los lugares, y la plata cierra'
      );
      J.ve(
        await ev(
          `document.querySelector('[data-o=xemp]').querySelectorAll('li').length > 5 && $('ficha').querySelectorAll('.figs .fg').length === 0`
        ),
        'el informe trae lo que dijo cada empresa'
      );
      J.ve(await hasta(`!!document.querySelector('[data-xvi=diez]') && listos().length === 10`, 60), 'y se repite en diez copias');
      await ev(`document.querySelector('[data-xvi=diez]').click(); 1`);
      await espera(500);
      await foto('10-diez');
    }
    const mal = await ev('__mal');
    J.ve(!mal.length, `sin errores${mal.length ? ': ' + mal.slice(0, 4).join(' | ') : ''}`);
  } catch (e) {
    J.ve(false, e.message.slice(0, 500) + (await dice().catch(() => '')));
  }
  clearTimeout(tope);
  J.fin();
  cierra();
})();
