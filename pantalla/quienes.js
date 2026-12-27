/* Economía Espejo · Quién es cada persona y cómo se vive en el pueblo: la ficha, cómo se edita y el panel de cultura.
   Lo que dice sale de motor/ficha.js; acá solo se muestra y se cambia. */
const NIVEL = ['Casi nadie', 'Pocos', 'Como hoy', 'Muchos', 'Casi todos'],
  CULT = M => M.LEVERS.filter(l => l.a === 'cul');
const punto = t => (t ? mayus(t) + (/[.!?]$/.test(t) ? '' : '.') : '');
function htmlQuien(id) {
  // la ficha, en palabras. Sin puntajes
  const p = persona(id),
    F = Motor.ficha,
    c = p && F.cuenta(A, p);
  if (!c) return '';
  const f = (t, x) => (x ? `<dt>${t}</dt><dd>${x}</dd>` : ''),
    L = l => enFila(l),
    lk = q => `<button class="lk" data-ir="p${q.id}">${nombreCompleto(q)}</button>`;
  return `<dl class="quien">${f('Hoy', punto(c.hoy + (c.recae ? ' y ' + c.recae : '')))}${f('Carácter', punto(L(c.es)))}${f('De dónde viene', c.pa.length ? `${Motor.mujer(p) ? 'Hija' : 'Hijo'} de ${enFila(c.pa.map(lk))}.` : punto('viene ' + c.de))}${f('Gustos', punto(L(c.gusta)))}${f('Qué piensa', [c.cree.map(x => `«${x}»`).join(' y '), c.dios].filter(Boolean).map(punto).join(' '))}${f(p.age < 13 ? 'De grande quisiera' : 'Qué quisiera', punto(c.sueno))}${f('El futuro', punto(c.mira))}${f('Se contradice', punto(c.contra))}${f('Cuando está mal', punto(c.mal))}${f('Lo que le escribiste', escapaHtml(c.x))}</dl>${desplegable('edq', `Cambiar cómo es ${p.n}`, editaQuien(p, c))}`;
}
const banda = v => (v < 32 ? 0 : v > 68 ? 2 : 1);
function editaQuien(p, c) {
  const F = Motor.ficha,
    o = F.opciones(p),
    f = p.fi,
    sel = (k, t, l, v) =>
      `<div><label for="fq_${k}">${t}</label><select id="fq_${k}" name="${k}" data-v="${v}">${opcionesHtml(
        l.map(([a, b]) => [a, mayus(b)]),
        v
      )}</select></div>`,
    no = [['', 'Ninguno']];
  return `<form class="form quienf" data-quien="${p.id}"><label for="fq_x">Con tus palabras</label><textarea id="fq_x" name="x" rows="3" maxlength="600" data-v="${escapaHtml(c.x)}" placeholder="Por ejemplo: está cansado de su trabajo, no se lo dice a nadie y sueña con volver al campo.">${escapaHtml(c.x)}</textarea><p class="mut">Lo lee la IA cuando decide por ${p.n}. Sin IA, cuentan solo las opciones de abajo.</p><div class="g2">${Object.keys(
    F.RAS
  )
    .filter(k => !(p.fijo && k === 'norma'))
    .map(k =>
      sel(
        'r_' + k,
        F.RAS[k][0],
        [
          [0, F.RAS[k][1]],
          [1, F.RAS[k][2] || 'ni una cosa ni la otra'],
          [2, F.RAS[k][3]]
        ],
        banda(f.r[k])
      )
    )
    .join(
      ''
    )}${sel('s', 'Qué quisiera', o.s, f.s)}${p.fijo || p.job === 'igl' || p.age < 16 ? '' : sel('d', 'Cuando está mal', o.d, f.d)}${[0, 1, 2].map(i => sel('g' + i, 'Gusto ' + (i + 1), no.concat(o.g), f.g[i] === undefined ? '' : f.g[i])).join('')}${p.age < 12 ? '' : [0, 1].map(i => sel('c' + i, 'Piensa que', no.concat(o.c), f.c[i] === undefined ? '' : f.c[i])).join('')}</div><button class="pri">Guardar los cambios</button></form>`;
}
function guardaQuien(f) {
  // solo manda lo que se tocó
  const p = persona('p' + f.dataset.quien);
  if (!p) return;
  const E = [...f.elements].filter(e => e.name),
    d = { r: {} },
    cam = e => e.value !== e.dataset.v,
    val2 = r => E.filter(e => r.test(e.name));
  let n = 0;
  for (const e of E)
    if (cam(e)) {
      n++;
      if (e.name.startsWith('r_')) d.r[e.name.slice(2)] = [14, 50, 86][+e.value];
      else if (e.name === 's' || e.name === 'd' || e.name === 'x') d[e.name] = e.value;
    }
  if (val2(/^g\d$/).some(cam))
    d.g = val2(/^g\d$/)
      .map(e => e.value)
      .filter(v => v !== '');
  if (val2(/^c\d$/).some(cam))
    d.c = val2(/^c\d$/)
      .map(e => e.value)
      .filter(v => v !== '');
  if (!n) {
    aviso('No cambiaste nada.');
    return;
  }
  cambio(`Cambió cómo es ${nombreCompleto(p)}`, 'p' + p.id, 'quien' + p.id, () => Motor.ficha.edita(A, p, d));
  aviso(`Listo: ${p.n} ya es así.`);
  render();
}
// ───────── la cultura: lo que se comparte, aparte de las leyes ─────────
PANEL.cultura = {
  t: 'Cultura',
  html: () => `<p class="mut">Lo que en este pueblo se da por bueno. No es una ley: nadie lo controla ni lo multa. Cada persona lo toma o lo discute según cómo es.</p><h3>Cuántos viven así</h3>${CULT(
    Motor
  )
    .map(
      l =>
        `<div class="lev cul"><label for="cu_${l.id}">${l.l}</label><select id="cu_${l.id}" data-l="${l.id}" data-w="">${opcionesHtml(
          NIVEL.map((n, i) => [i * 25, n]),
          A.r[l.id]
        )}</select><output hidden></output><p class="mut">${l.h}</p></div>`
    )
    .join('')}
    <h3>Con tus palabras</h3><form class="form" data-cultura="1"><label for="cux">Otras costumbres, valores o principios de esta sociedad</label><textarea id="cux" rows="4" maxlength="900" placeholder="Por ejemplo: hay más alegría en dar que en recibir. Presumir está mal visto.">${escapaHtml(A.culx || '')}</textarea><p class="mut">Lo lee cada persona cuando decide con IA. Sin IA, cuentan solo las opciones de arriba.</p><button>Guardar</button></form><p class="mut">Cada cambio se compara con la copia del pueblo que sigue como estaba. Para verlo en varias copias, elegilo en «Hacer un experimento», en el grupo «Cultura compartida».</p>`,
  din: {}
};
function guardaCultura(f) {
  const t = f.querySelector('textarea').value.trim().slice(0, 900);
  if (t === (A.culx || '')) {
    aviso('No cambiaste nada.');
    return;
  }
  cambio('Cambió la cultura del pueblo', 'plaza', 'culx', () => {
    if (t) A.culx = t;
    else delete A.culx;
    return true;
  });
  aviso('Listo. Lo van a tener en cuenta la próxima vez que decidan con IA.');
  render();
}
