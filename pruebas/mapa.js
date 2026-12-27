/* Economía Espejo · mapa del código: dónde está cada cosa, quién la usa y qué usa ella.
   No guarda nada: lee los archivos cada vez, así que siempre está al día. No hay que instalar nada, usa el lector de JavaScript que trae Node.
   Desde la raíz:
     node pruebas/mapa.js pasoIVA          dónde se define, quién la usa y qué usa
     node pruebas/mapa.js pasoIVA 3        además, quién usa a quienes la usan, hasta 3 pasos: hasta dónde llega un cambio
     node pruebas/mapa.js .tx              dónde se lee y dónde se escribe un dato, como a.tx o W.ep
     node pruebas/mapa.js motor/pagos.js   qué define un archivo, qué toma de otros y quién lo usa
     node pruebas/mapa.js --revisa         nombres repetidos, cosas que nadie usa y nombres que no existen */
'use strict';
const cp = require('child_process'),
  fs = require('fs'),
  path = require('path');
if (!process.execArgv.includes('--expose-internals'))
  process.exit(
    cp.spawnSync(process.execPath, ['--expose-internals', '--no-warnings', __filename, ...process.argv.slice(2)], { stdio: 'inherit' })
      .status
  );
let acorn, walk;
try {
  acorn = require('internal/deps/acorn/acorn/dist/acorn');
  walk = require('internal/deps/acorn/acorn-walk/dist/walk');
} catch (e) {
  console.error('Esta versión de Node no trae el lector de JavaScript que usa el mapa.');
  process.exit(2);
}

const RAIZ = path.join(__dirname, '..'),
  lee = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const clasicos = [...lee('index.html').matchAll(/<script src="([^"]+)"/g)].map(m => m[1]).filter(f => !/^http/.test(f)),
  modulos = fs
    .readdirSync(path.join(RAIZ, 'tres'))
    .filter(f => f.endsWith('.js'))
    .map(f => 'tres/' + f),
  sueltos = ['pantalla/futuros.js'];
const DEF = new Map(),
  USO = [],
  CAMPO = [],
  REP = []; // lo que se define arriba de todo en cada archivo, cada vez que se usa y cada dato que se lee o se escribe

const nombres = p =>
  !p
    ? []
    : p.type === 'Identifier'
      ? [p]
      : p.type === 'ObjectPattern'
        ? p.properties.flatMap(x => nombres(x.type === 'RestElement' ? x.argument : x.value))
        : p.type === 'ArrayPattern'
          ? p.elements.flatMap(nombres)
          : p.type === 'AssignmentPattern'
            ? nombres(p.left)
            : p.type === 'RestElement'
              ? nombres(p.argument)
              : [];
const esFn = n => /Function/.test(n.type),
  hijos = function* (n) {
    for (const k in n) {
      if (k === 'type' || k === 'loc' || k === 'start' || k === 'end') continue;
      const v = n[k];
      if (Array.isArray(v)) {
        for (const x of v) if (x && x.type) yield x;
      } else if (v && v.type) yield v;
    }
  };

function declara(cuerpo, A, hondo) {
  // los nombres que nacen en un bloque
  for (const n0 of cuerpo) {
    const n = n0.type === 'ExportNamedDeclaration' && n0.declaration ? n0.declaration : n0,
      exp = n !== n0;
    if (n.type === 'VariableDeclaration') {
      if (!hondo || n.kind === 'var') for (const d of n.declarations) for (const i of nombres(d.id)) A.set(i.name, { id: i, de: d, exp });
    } else if (n.type === 'FunctionDeclaration' || n.type === 'ClassDeclaration') {
      if (!hondo && n.id) A.set(n.id.name, { id: n.id, de: n, exp });
    } else if (n.type === 'ImportDeclaration')
      for (const s of n.specifiers)
        A.set(s.local.name, { id: s.local, de: n, viene: s.imported ? s.imported.name : '*', desde: n.source.value });
  }
  return A;
}
function lector(f, mod) {
  const t = lee(f),
    raiz = acorn.parse(t, {
      ecmaVersion: 'latest',
      sourceType: mod ? 'module' : 'script',
      locations: true,
      allowAwaitOutsideFunction: true
    }),
    arriba = declara(raiz.body, new Map());
  // en los archivos que son una sola función que se llama a sí misma, lo de arriba es lo de adentro
  const caja = cuerpo => {
    const l = [];
    for (const n of cuerpo) {
      const e =
        n.type === 'VariableDeclaration'
          ? n.declarations.map(d => d.init)
          : n.type === 'ExpressionStatement'
            ? [n.expression.type === 'AssignmentExpression' ? n.expression.right : n.expression]
            : [];
      for (let x of e) {
        while (x && x.type === 'UnaryExpression') x = x.argument;
        if (x && x.type === 'CallExpression' && esFn(x.callee) && x.callee.body.type === 'BlockStatement') l.push(x.callee.body);
      }
    }
    return l;
  };
  const propio = new Map();
  for (const b of caja(raiz.body)) {
    const M = declara(b.body, new Map());
    propio.set(b, M);
  }
  const pon = (n, d, dentro) => {
    const x = {
      n,
      f,
      l: d.id.loc.start.line,
      c: d.id.loc.start.column,
      dentro,
      mod,
      de: d.de,
      exp: d.exp,
      viene: d.viene,
      desde: d.desde,
      usos: []
    };
    if (d.viene) return x;
    if (!dentro && !mod && DEF.has(n) && DEF.get(n).some(y => !y.mod && !y.dentro)) REP.push(x);
    (DEF.get(n) || DEF.set(n, []).get(n)).push(x);
    return x;
  };
  const MIO = new Map();
  for (const [n, d] of arriba) MIO.set(d, pon(n, d, false));
  for (const M of propio.values()) for (const [n, d] of M) MIO.set(d, pon(n, d, true));
  const anda = (n, A, quien, papa, llave) => {
    // A: los nombres a la vista, del más cercano al más lejano
    if (!n) return;
    if (n.type === 'Identifier') {
      let d;
      for (const a of A) if ((d = a.get(n.name))) break;
      if (d && d.id === n) return;
      USO.push({
        n: n.name,
        f,
        l: n.loc.start.line,
        c: n.start,
        t,
        quien,
        d: d ? MIO.get(d) : undefined,
        local: !!d && !MIO.has(d),
        escribe: papa && ((papa.type === 'AssignmentExpression' && papa.left === n) || papa.type === 'UpdateExpression'),
        tipo: papa && papa.type === 'UnaryExpression' && papa.operator === 'typeof'
      });
      return;
    }
    if (n.type === 'MemberExpression') {
      anda(n.object, A, quien, n);
      if (n.computed) anda(n.property, A, quien, n);
      if (!n.computed || (n.property.type === 'Literal' && typeof n.property.value === 'string')) {
        const k = n.computed ? n.property.value : n.property.name;
        CAMPO.push({
          n: k,
          de:
            n.object.type === 'Identifier'
              ? n.object.name
              : n.object.type === 'MemberExpression' && n.object.object.type === 'Identifier' && n.object.object.name === 'window'
                ? n.object.property.name
                : '',
          f,
          l: n.loc.start.line,
          c: n.property.start,
          t,
          quien,
          escribe:
            papa &&
            ((papa.type === 'AssignmentExpression' && papa.left === n) ||
              papa.type === 'UpdateExpression' ||
              (papa.type === 'UnaryExpression' && papa.operator === 'delete'))
        });
      }
      return;
    }
    if (n.type === 'Property' || n.type === 'PropertyDefinition' || n.type === 'MethodDefinition') {
      if (n.computed) anda(n.key, A, quien, n);
      else if (papa && papa.type === 'ObjectExpression')
        CAMPO.push({
          n: n.key.name || String(n.key.value),
          de: '',
          f,
          l: n.loc.start.line,
          c: n.key.start,
          t,
          quien,
          escribe: true,
          arma: true
        });
      anda(n.value, A, quien, n);
      return;
    }
    if (
      n.type === 'ImportDeclaration' ||
      n.type === 'ExportSpecifier' ||
      (n.type === 'LabeledStatement' && anda(n.body, A, quien, n)) ||
      n.type === 'MetaProperty' ||
      n.type === 'BreakStatement' ||
      n.type === 'ContinueStatement'
    )
      return;
    let B = A,
      q = quien;
    const abre = M => {
      if (M.size) B = [M, ...B];
    };
    if (n.type === 'VariableDeclarator') {
      for (const i of nombres(n.id)) {
        for (const a of A) {
          const d = a.get(i.name);
          if (d && d.id === i && MIO.has(d)) {
            q = MIO.get(d);
            break;
          }
        }
      }
    } else if (n.type === 'FunctionDeclaration' && n.id) {
      for (const a of A) {
        const d = a.get(n.id.name);
        if (d && d.id === n.id && MIO.has(d)) q = MIO.get(d);
      }
    }
    if (esFn(n)) {
      const M = new Map();
      for (const p of n.params) for (const i of nombres(p)) M.set(i.name, { id: i });
      if (n.type === 'FunctionExpression' && n.id) M.set(n.id.name, { id: n.id });
      const vs = x => {
        for (const h of hijos(x)) {
          if (esFn(h)) continue;
          if (h.type === 'VariableDeclaration' && h.kind === 'var')
            for (const d of h.declarations) for (const i of nombres(d.id)) M.set(i.name, { id: i });
          vs(h);
        }
      };
      vs(n.body);
      abre(M);
    } else if (n.type === 'BlockStatement') abre(propio.get(n) || declara(n.body, new Map()));
    else if (n.type === 'SwitchStatement')
      abre(
        declara(
          n.cases.flatMap(c => c.consequent),
          new Map()
        )
      );
    else if (/^For/.test(n.type)) {
      const i = n.init || n.left;
      if (i && i.type === 'VariableDeclaration') abre(declara([i], new Map()));
    } else if (n.type === 'CatchClause' && n.param) {
      const M = new Map();
      for (const i of nombres(n.param)) M.set(i.name, { id: i });
      abre(M);
    }
    for (const h of hijos(n)) anda(h, B, q, n);
  };
  for (const n of raiz.body) anda(n, [arriba], null, raiz);
}
for (const f of clasicos) lector(f, false);
for (const f of sueltos) lector(f, true);
for (const f of modulos) lector(f, true);

const NAV = new Set(
  'window document localStorage indexedDB requestAnimationFrame Image FileReader Worker self importScripts location matchMedia innerWidth innerHeight devicePixelRatio addEventListener getComputedStyle HTMLElement history alert confirm prompt screen Option DOMParser XMLSerializer ResizeObserver IntersectionObserver Path2D OffscreenCanvas arguments undefined postMessage onmessage createImageBitmap HTMLCanvasElement ImageData scrollTo claude MutationObserver WorkerGlobalScope cancelAnimationFrame requestIdleCallback Element Node visualViewport'.split(
    ' '
  )
); // lo que pone el navegador

// ───── cada uso, con lo que nombra ─────
const libre = n => (DEF.get(n) || []).find(d => !d.mod && !d.dentro),
  deMod = (f, n) => (DEF.get(n) || []).find(d => d.f === f && !d.dentro),
  NO = new Map();
const EXP = new Map();
for (const [o, f] of [
  ['Motor', /^motor\//],
  ['M', /^motor\//],
  ['Pueblo', /^pueblo\/pueblo/],
  ['Pb', /^pueblo\/pueblo/],
  ['Interior', /^pueblo\/interior/],
  ['Edificios', /^pueblo\/edificios/],
  ['Ficha', /^motor\/ficha/]
])
  EXP.set(o, f);
const une = (u, d) => {
  if (d && d !== u.quien) d.usos.push(u);
  u.va = d;
};
for (const u of USO) {
  if (u.local) continue;
  let d = u.d;
  if (d && d.viene) d = d.viene === '*' ? null : deMod(path.posix.join('tres', d.desde), d.viene);
  else if (!d) d = libre(u.n);
  if (!d && !u.d && !u.tipo && !(u.n in globalThis)) (NO.get(u.n) || NO.set(u.n, []).get(u.n)).push(u);
  une(u, d);
}
for (const c of CAMPO)
  if (c.de && EXP.has(c.de)) {
    const l = (DEF.get(c.n) || []).filter(d => EXP.get(c.de).test(d.f) && !d.viene);
    if (l.length === 1) une(c, l[0]);
    else if (l.length) une(c, l.find(d => !d.dentro) || l[0]);
  }

// ───── lo que se muestra ─────
const di = s => console.log(s),
  donde = u => `${u.f}:${u.l}`,
  trozo = u => {
    const a = Math.max(0, u.c - 45),
      s = u.t.slice(a, u.c + u.n.length + 55).replace(/\s+/g, ' ');
    return s;
  },
  junta = l => {
    const G = new Map();
    for (const u of l) {
      const k = u.quien ? u.quien.n + '\0' + donde(u.quien) : '\0' + u.f;
      (G.get(k) || G.set(k, []).get(k)).push(u);
    }
    return [...G].map(([k, us]) => ({ q: us[0].quien, us }));
  };
const nom = q => (q ? `${q.n} (${donde(q)})` : 'suelto en el archivo');
function pinta(l, tope = 40) {
  const G = junta(l);
  for (const g of G.slice(0, tope))
    di(`  ${g.q ? nom(g.q) : 'suelto en ' + g.us[0].f}${g.us.length > 1 ? `, ${g.us.length} veces` : ''}\n      …${trozo(g.us[0])}…`);
  if (G.length > tope) di(`  y ${G.length - tope} más`);
}

function fronteras() {
  // el motor no sabe que hay una pantalla ni una IA; los agentes no dibujan; la copia que corre aparte abre los mismos archivos
  const o = new Set(),
    motor = f => f.startsWith('motor/'),
    DOM = /^(document|window|localStorage|fetch|navigator|location)$/,
    TAG = /<\/?(p|b|div|button|form|h[1-6]|li|ul|small|span|label|input|textarea|select|dl|dt|dd|pre)\b[^>]*>/;
  for (const u of USO) {
    if (motor(u.f) && u.va && !motor(u.va.f)) o.add(`${donde(u)}: el motor usa «${u.n}», que es de ${u.va.f}`);
    if (motor(u.f) && !u.va && !u.local && DOM.test(u.n)) o.add(`${donde(u)}: el motor usa «${u.n}», que es del navegador`);
  }
  for (const f of clasicos.filter(f => f.startsWith('agentes/')))
    lee(f)
      .split('\n')
      .forEach((l, i) => {
        const m = TAG.exec(l) || /\$\('|\bdocument\./.exec(l);
        if (m) o.add(`${f}:${i + 1}: los agentes no dibujan («${m[0].slice(0, 40)}»)`);
      });
  const A = clasicos.filter(motor).join(),
    B = [...(/importScripts\(\s*\.\.\.\[([^\]]+)\]/.exec(lee('pantalla/futuros.js')) || ['', ''])[1].matchAll(/'([^']+)'/g)]
      .map(m => 'motor/' + m[1] + '.js')
      .join();
  if (A !== B) o.add('index.html y pantalla/futuros.js no abren los mismos archivos del motor, en el mismo orden');
  return [...o];
}
const [que, hondo] = process.argv.slice(2);
if (!que || que === '--ayuda') di(fs.readFileSync(__filename, 'utf8').split('*/')[0].slice(3));
else if (que === '--revisa') {
  const nadie = [...DEF.values()].flat().filter(d => !d.usos.length && !d.viene && !d.exp),
    enVentana = new Set(CAMPO.filter(c => c.de === 'window' && c.escribe).map(c => c.n)),
    falta = [...NO].filter(([n]) => !NAV.has(n) && !enVentana.has(n));
  di(`Nombres repetidos entre archivos que comparten todo: ${REP.length ? '' : 'ninguno'}`);
  for (const r of REP)
    di(
      `  ${r.n}: ${DEF.get(r.n)
        .filter(d => !d.mod && !d.dentro)
        .map(donde)
        .join(', ')}`
    );
  di(`\nNombres que se usan y no están en ningún lado: ${falta.length ? '' : 'ninguno'}`);
  for (const [n, l] of falta) di(`  ${n}: ${[...new Set(l.map(donde))].slice(0, 5).join(', ')}`);
  di(`\nCosas que nadie usa (${nadie.length}):`);
  for (const d of nadie) di(`  ${d.n} (${donde(d)})`);
  const F = fronteras();
  di(`\nFronteras entre las partes: ${F.length ? '' : 'todas en orden'}`);
  for (const x of F) di('  ' + x);
  process.exitCode = REP.length || falta.length || F.length ? 1 : 0;
} else if (que[0] === '.') {
  const k = que.slice(1),
    l = CAMPO.filter(c => c.n === k);
  if (!l.length) {
    di(`Nadie usa «${que}».`);
    process.exit(1);
  }
  const e = l.filter(c => c.escribe),
    r = l.filter(c => !c.escribe);
  di(`${que}: se escribe ${e.length} veces y se lee ${r.length}.\n\nLo escriben:`);
  pinta(e);
  di('\nLo leen:');
  pinta(r);
} else if (/\.js$/.test(que)) {
  const D = [...DEF.values()].flat().filter(d => d.f === que && !d.viene);
  if (!D.length) {
    di(`No está «${que}».`);
    process.exit(1);
  }
  const T = USO.concat(CAMPO),
    toma = new Map(),
    da = new Map();
  for (const u of T) {
    if (!u.va) continue;
    if (u.f === que && u.va.f !== que) (toma.get(u.va.f) || toma.set(u.va.f, new Set()).get(u.va.f)).add(u.va.n);
    if (u.f !== que && u.va.f === que) (da.get(u.f) || da.set(u.f, new Set()).get(u.f)).add(u.va.n);
  }
  di(`${que} define ${D.length} cosas:`);
  for (const d of D) di(`  ${d.n} (línea ${d.l}), la usan ${junta(d.usos).length}`);
  const v = M => {
    for (const [f, s] of [...M].sort((a, b) => b[1].size - a[1].size)) di(`  ${f}: ${[...s].join(', ')}`);
  };
  di('\nToma de otros:');
  v(toma);
  di('\nLo usan:');
  v(da);
} else {
  const l = (DEF.get(que) || []).filter(d => !d.viene);
  if (!l.length) {
    const c = CAMPO.filter(c => c.n === que).length;
    di(`No hay nada llamado «${que}» arriba de todo en ningún archivo.${c ? ` Es un dato que se usa ${c} veces: probá «.${que}».` : ''}`);
    process.exit(1);
  }
  for (const d of l) {
    di(`${d.n}, en ${donde(d)}${d.dentro ? ' (adentro de una función que la encierra)' : ''}`);
    const p = new Set(
      USO.concat(CAMPO)
        .filter(u => u.quien === d && u.va && u.va !== d)
        .map(u => u.va)
    );
    if (p.size) di(`Usa: ${[...p].map(x => x.n + (x.f === d.f ? '' : ` (${x.f})`)).join(', ')}`);
    di(`La usan (${junta(d.usos).length}):`);
    pinta(d.usos);
    if (+hondo > 1) {
      const ya = new Set([d]);
      let ola = [d];
      for (let i = 1; i <= +hondo && ola.length; i++) {
        const s = new Set();
        for (const x of ola)
          if (!EXP.has(x.n))
            for (const u of x.usos)
              if (u.quien && !ya.has(u.quien)) {
                ya.add(u.quien);
                s.add(u.quien);
              }
        ola = [...s];
        if (ola.length) di(`\nA ${i} ${i > 1 ? 'pasos' : 'paso'}: ${ola.map(x => `${x.n} (${x.f})`).join(', ')}`);
      }
    }
    di('');
  }
}
