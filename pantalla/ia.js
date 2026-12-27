/* Economía Espejo · Cómo se ve la IA: la espera, lo que decidió cada uno, las cajas para escribir y la conexión. Qué se pregunta y qué se hace con la respuesta está en agentes/. */
'use strict';

async function conCalma(est, fn) {
  // una consulta por vez, con el pueblo quieto mientras se piensa
  if (estadoIA.est) return;
  const iba = interfaz.play;
  if (iba) playing(false);
  estadoIA.ctl = new AbortController();
  estadoIA.est = est;
  estadoIA.err = '';
  render();
  try {
    await fn();
  } catch (e) {
    estadoIA.err = FALLA[e && e.code] || 'No se pudo consultar a la IA. Probá otra vez.';
    if (!e || !e.code) console.error(e);
  }
  estadoIA.est = '';
  estadoIA.ctl = null;
  if (iba) playing(true);
  render();
}
const pensando = () =>
  estadoIA.est
    ? `<p class="piensa" role="status">${estadoIA.est}</p><div class="act"><button data-iax="para">Frenar</button></div>`
    : estadoIA.err
      ? `<p class="mal" role="alert">${estadoIA.err}</p>`
      : '';
const htmlDic = l =>
  `<ul class="rows dic">${l
    .map(d => {
      const [ir, n] = quienDic(d),
        q = d.w !== undefined,
        e = [
          ...(d.z || []),
          ...(q ? [cumpleTxt(d.c), ...d.h.map(h => 'Quiere ' + iniciaEnMinuscula(cuentaH(h)))] : d.h.map(cuentaH)),
          ...pendTxt(d)
        ].filter(Boolean);
      return `<li><span><button class="lk" data-ir="${ir}">${n}</button>${d.x ? `<br>${escapaHtml(d.x)}` : ''}${e.length ? `<br><small class="mut">${escapaHtml(e.join('. '))}.</small>` : ''}${d.n ? `<br><small class="mut">El juego todavía no sabe hacer esto: ${escapaHtml(d.n.join('; '))}.</small>` : ''}</span><small class="mut">${fechaCorta(d.d)}</small></li>`;
    })
    .join('')}</ul>`;
const htmlEscribe = () => {
  const L = estadoIA.ley;
  if (estadoIA.est || !L)
    return `${estadoIA.est ? '' : `<form class="form libre" data-ia="ley"><label for="ialey">Escribí la ley con tus palabras</label><textarea id="ialey" rows="6" maxlength="1200" placeholder="Por ejemplo: quien tenga más de 100 millones guardados paga 2% por año, y con eso se reparte una suma igual por cada chico."></textarea><button class="pri">Leer la ley</button></form>`}${pensando()}${estadoIA.est ? '' : '<p class="mut">La IA la lee y te muestra qué puede hacer cumplir el motor. Si la sancionás, cada persona, empresa y banco contesta lo que quiere, y después se pasa al juego lo que se pueda. Son varias consultas. ' + conQue() + '</p>' + htmlCada()}`;
  return `<h4>${escapaHtml(L.tit)}</h4>${L.modo ? `<p class="mut">Así escrita, la ley ${iniciaEnMinuscula({ incentiva: 'Incentiva', desalienta: 'Desalienta', obliga: 'Obliga', prohibe: 'Prohíbe' }[L.modo])}.</p>` : ''}${L.reg.length ? `<p class="mut">Esto es lo que el motor va a hacer cumplir:</p><ul class="puntos">${L.reg.map(r => `<li>${leeRegla(r)}${aNadie(r) ? ' <span class="mut">Hoy no alcanza a nadie.</span>' : ''}</li>`).join('')}${L.ctl ? `<li>A quien no cumple lo descubren con ${cifra(L.ctl)}% de probabilidad por mes, y paga ${montoEnPesos(L.mul)}.</li>` : ''}${L.meses ? `<li>Vence a los ${cifra(L.meses)} meses.</li>` : ''}</ul>` : '<p>Nada de esto se puede hacer cumplir con el motor de hoy.</p>'}${L.sup.length ? `<p class="mut">Esto no estaba dicho y se supuso:</p><ul class="puntos">${L.sup.map(x => `<li>${escapaHtml(x)}</li>`).join('')}</ul>` : ''}${L.no.length ? `<p class="mut">Esto queda afuera:</p><ul class="puntos">${L.no.map(x => `<li>${escapaHtml(x)}</li>`).join('')}</ul>` : ''}<div class="act">${L.reg.length ? '<button class="pri" data-iax="sanciona">Sancionar</button>' : ''}<button data-iax="edita">Cambiar el texto</button></div><p class="mut">Probar lo mismo de otra manera:</p><div class="acts">${Object.entries(
    MODOS
  )
    .filter(([k]) => k !== L.modo)
    .map(([k, x]) => `<button data-iax="modo" data-n="${k}">${x[0]}</button>`)
    .join('')}</div>${pensando()}`;
};
const aNadie = r => r.v !== 'palanca' && ![...Motor.hogaresHabitados(A), ...LUGARES()].some(id => Motor.alcanza(A, { reg: [r] }, id));
const cuantos = l => {
  const c = Object.values(l.cp || {}),
    a = c.filter(x => x >= 95).length,
    z = c.filter(x => x <= 5).length;
  return c.length ? `De ${c.length} personas, ${a} ${a === 1 ? 'cumple' : 'cumplen'}, ${c.length - a - z} a veces y ${z} no. ` : '';
};
const htmlNor = l => {
  return `<li><span><b>${escapaHtml(l.tit)}</b><br><small class="mut">Desde el ${fechaCorta(l.d)}${l.fin ? `, vence el ${fechaCorta(l.fin)}` : ''}. ${l.mov > 0.5 ? `Ya movió ${montoEnPesos(l.mov)}. ` : ''}${cuantos(l)}${l.mu ? `Multas: ${montoEnPesos(l.mu)}. ` : ''}${effect({})}</small><details data-o="nor${l.id}"><summary>Qué dispone</summary><ul class="puntos">${l.reg.map(r => `<li>${leeRegla(r)}</li>`).join('')}</ul></details></span><button data-iax="anula" data-n="${l.id}">Derogar</button></li>`;
};
const htmlDecis = () => {
  // primero quienes hacen algo distinto; el resto se ve en la ficha de cada uno
  const D = (A.dic || []).filter(d => d.d >= A.day - 60),
    algo = d => d.h.length || (d.z && d.z.length),
    P = D.filter(d => d.w !== undefined).sort(
      (a, b) => (a.c === undefined ? 100 : a.c) - (b.c === undefined ? 100 : b.c) || b.h.length - a.h.length
    ),
    F = D.filter(d => d.w === undefined && !(A.a[d.id] && A.a[d.id].k === 'hogar')).sort((a, b) => !!algo(b) - !!algo(a)),
    C = D.filter(d => d.w === undefined && !F.includes(d)),
    g = (k, t, l, n) =>
      l.length
        ? desplegable(
            k,
            `${t}: ${l.length}`,
            htmlDic(l.slice(0, n)) +
              (l.length > n ? `<p class="mut">Y ${l.length - n} más. Lo que decidió cada uno está en su ficha.</p>` : '')
          )
        : '';
  return `${pensando()}${estadoIA.est ? '' : '<div class="act"><button data-iax="revisen">Que cada uno revise lo que hace</button></div>'}${D.length ? g('dicp', 'Personas', P, 40) + g('dicf', 'Empresas, bancos y Estado', F, 40) + g('dicc', 'Casas donde cambió algo', C, 50) : '<p class="mut">Todavía nadie decidió nada por su cuenta. Sancioná una ley o pedile algo a alguien desde su ficha.</p>'}`;
};
const htmlOrden = de => {
  const id = oyente(de);
  if (!id) return '';
  const r = estadoIA.res[id],
    t = tipo(id),
    j = t === 'persona' || t === 'hogar' ? null : aCargo(id),
    e = t === 'persona' && dirigeA(persona(id));
  return `<p class="mut">${t === 'persona' ? `Contesta ${nombreCompleto(persona(id))}, con su carácter y lo que sabe.${e ? ` También decide sobre la gente de ${nom(e)}.` : ''}` : t === 'hogar' ? 'Contesta la familia.' : j ? `Contesta ${nombreCompleto(j)}, que ${id === 'gob' ? 'gobierna' : `dirige ${nom(id)}`}.` : ''} Puede decir que no.</p><form class="form libre" data-ia="orden" data-a="${id}"><label for="iaord">Pedile algo o preguntale, con tus palabras</label><textarea id="iaord" rows="2" maxlength="500" placeholder="${{ persona: 'Buscá la manera de ahorrar para un auto', hogar: 'Gasten menos y ahorren en dólares', empresa: 'Subile el sueldo a quien más lo necesite', banco: 'Prestá con más cuidado', gob: 'Equilibrá las cuentas sin subir impuestos', bc: 'Cuidá las reservas', iglesia: 'Compartan más entre todos' }[tipo(id)]}"></textarea><button ${estadoIA.est ? 'disabled' : ''}>Pedírselo</button></form>${pensando()}${r && !estadoIA.est ? `<div class="resp"><p>«${escapaHtml(r.dice)}»</p>${r.hizo.length ? `<ul class="puntos">${r.hizo.map(x => `<li>${escapaHtml(x)}</li>`).join('')}</ul>` : '<p class="mut">No cambió nada.</p>'}${r.falla.length ? `<p class="mut">No pudo: ${escapaHtml(r.falla.join(' '))}</p>` : ''}</div>` : ''}`;
};
const ultDic = id => {
  // lo último que dijo; en las personas, también cómo es y qué recuerda
  const t = tipo(id);
  if (t === 'persona') {
    const p = persona(id),
      j = p.dj || [],
      u = j.find(x => !x.f);
    if (!Motor.opina(p)) return '';
    const an = Motor.ficha.animo(p),
      re = Motor.ficha.recae ? Motor.ficha.recae(p) : '',
      m = j.filter(x => x !== u),
      o = (p.oy || []).filter(x => persona('p' + x[0]));
    return `${u && u.x ? `<p class="dijo">«${escapaHtml(u.x)}» <small class="mut">${fechaCorta(u.d)}</small></p>` : ''}${an !== 'anda como siempre' || re ? `<p>${mayus(an)}${re ? ' y ' + re : ''}.</p>` : ''}${p.pl ? `<p>Quiere ${planTxt(p.pl)}.${p.pl.x ? ` <span class="mut">«${escapaHtml(p.pl.x)}»</span>` : ''}</p>` : ''}${criHtml(id)}${m.length ? desplegable('mem', 'Lo que recuerda', `<ul class="rows">${m.map(x => `<li><span>${x.f ? escapaHtml(x.x) : `«${escapaHtml(x.x)}»`}${x.l ? `<br><small class="mut">Por la ley ${escapaHtml(iniciaEnMinuscula(x.l))}</small>` : ''}</span><small class="mut">${fechaCorta(x.d)}</small></li>`).join('')}</ul>`) : ''}${o.length ? desplegable('oyo', 'Lo que escuchó de su gente', `<ul class="rows">${o.map(x => `<li><span><button class="lk" data-ir="p${x[0]}">${nombreCompleto(persona('p' + x[0]))}</button><br>«${escapaHtml(x[1])}»</span><small class="mut r">${x[2]}</small></li>`).join('')}</ul>`) : ''}`;
  }
  if (!A.a[id]) return '';
  const d = (A.dic || []).find(d => d.id === id && d.x);
  return d
    ? `<p class="dijo">«${escapaHtml(d.x)}» <small class="mut">${d.w !== undefined ? quienDic(d)[1] + ', ' : ''}${fechaCorta(d.d)}</small></p>`
    : '';
};
function tocaIA(d) {
  const k = d.iax;
  if (k === 'para') {
    if (estadoIA.ctl) estadoIA.ctl.abort();
  } else if (k === 'sanciona') sancionar();
  else if (k === 'edita') {
    estadoIA.txt = estadoIA.ley ? estadoIA.ley.txt : estadoIA.txt;
    estadoIA.ley = null;
    render();
    const e = $('ialey');
    if (e) e.focus();
  } else if (k === 'modo') leeLey(estadoIA.ley.txt, d.n);
  else if (k === 'revisen') revisen();
  else if (k === 'anula') anular(+d.n);
  else if (k === 'saca') {
    const l = (A.queda || []).find(l => l.id === +d.n);
    if (l) aviso(cambio('Vuelve a como era: ' + l.tit, 'plaza', 'dsa' + l.id, () => Motor.deroga(A, l.id)));
    render();
  }
}
function mandaIA(f) {
  const t = f.querySelector('textarea').value.trim();
  if (t.length < 4) {
    aviso('Escribí un poco más.');
    return;
  }
  if (f.dataset.ia === 'lugar') leeLugar(t);
  else if (f.dataset.ia === 'probar') {
    interfaz.x.txt = t;
    leerProbar(t);
  } else if (f.dataset.ia === 'ley') {
    estadoIA.txt = t;
    leeLey(t);
  } else if (f.dataset.ia === 'hacer') pideHacer(f.dataset.a, t);
  else {
    const id = f.dataset.a || interfaz.sel;
    estadoIA.ord[id] = t;
    delete estadoIA.res[id];
    ordenar(id, t);
  }
}
const llenaIA = () => {
  const a = $('ialey'),
    b = $('iaord'),
    c = $('iapro');
  if (c && !c.value) c.value = interfaz.x.txt || '';
  if (a && !a.value) a.value = estadoIA.txt;
  if (b && !b.value) b.value = estadoIA.ord[b.form.dataset.a] || '';
  const g = $('ialug');
  if (g && !g.value) g.value = (interfaz.lee || {}).txt || '';
  const h = $('iahaz');
  if (h && !h.value) h.value = (pedidosEscritos[h.form.dataset.a] || {}).txt || '';
}; // lo que venías escribiendo no se pierde al redibujar

function criHtml(id) {
  // con qué criterio decide hoy, leído del motor
  const a = A.a[id],
    t = tipo(id);
  if (t === 'persona') {
    const p = persona(id);
    return p.cri
      ? desplegable(
          'cri',
          'Cómo maneja la plata',
          `<p>${leeGasto(p.cri)}</p><p class="mut">Lo decidió el ${fechaCorta(p.cri.d)}. En la casa se hace un promedio entre todos.</p>`
        )
      : '';
  }
  if (t === 'hogar') {
    const z = Motor.gastoDe(A, a),
      m = Motor.conMeta(A, a),
      l = Motor.deLaCasa(A, id).filter(p => p.cri),
      y = l.length && l.every(p => JSON.stringify(p.cri) === JSON.stringify(l[0].cri));
    return `<h3>Con qué criterio gastan</h3><p>${m ? `Apartan ${montoEnPesos(m.x)} por mes hasta el ${fechaCorta(m.h)} y gastan el resto.` : `Hoy gastan ${montoEnPesos((z[0] * 100) / Motor.PESO)} de cada $100 que entran${z[1] ? `, y además ${cifra(z[1] * 100, 1)}% por mes de lo que tienen guardado` : ''}.`}</p>${m ? '' : l.length ? `<ul class="puntos">${y ? `<li>${leeGasto(l[0].cri)}</li>` : l.map(p => `<li><button class="lk" data-ir="p${p.id}">${p.n}</button>: ${iniciaEnMinuscula(leeGasto(p.cri))}</li>`).join('')}</ul>` : '<p class="mut">Todavía es la regla de siempre: nadie de la casa dijo otra cosa.</p>'}`;
  }
  if (!Motor.tomaGente(id) || a.shut) return '';
  const c = a.cri,
    j = c && persona('p' + c.j);
  return `<h3>Cuándo toma y despide gente</h3><p>${leePlanta(c || Motor.RIGE)}</p><p class="mut">${c ? `Es el criterio de ${j ? nombreCompleto(j) : 'quien dirige'}, desde el ${fechaCorta(c.d)}.` : 'Es la regla de siempre: quien dirige no dijo otra cosa.'} Hoy trabaja al ${cifra((a.util || 0) * 100)}%.</p>`;
}
const htmlCada = () =>
  `<div class="cada"><p class="mut">Cómo contesta cada persona</p><div class="seg" role="group"><button data-cada="0" aria-pressed="${interfaz.cada !== 1}">En grupos</button><button data-cada="1" aria-pressed="${interfaz.cada === 1}">De a una</button></div><p class="mut">${interfaz.cada === 1 ? `Una consulta por persona, con un modelo liviano. Ninguna ve lo que piensa otra: solo sabe lo que vivió y lo que le contaron en el juego.${conexionIA.e ? '' : ' Gasta más de tu cuenta.'}` : `Unas treinta personas por consulta, con familias enteras. A cada una se le pide que conteste solo con lo suyo, pero comparten el mismo texto.${conexionIA.e ? '' : ' Gasta menos.'}`}</p></div>`;

// ───────── las cajas para escribir ─────────
const quienVe = h =>
  h.ve === 'puerta'
    ? `Lo ve quien pasa por ahí (${NAME(h.lu)}). El resto se entera si alguien se lo cuenta.`
    : h.ve === 'les'
      ? `Se enteran ${nomQ(h.a)}. El resto, si alguien se lo cuenta.`
      : 'Se entera todo el pueblo.';
const cambiaX = () => {
  const l = REGLA_POR_ID[interfaz.x.id],
    hoy = A.r[l.id];
  return interfaz.x.lee.sin
    ? `<p><b>${l.l}</b>: hoy, ${iniciaEnMinuscula(val(l, hoy))}. Falta decir cuánto.</p>`
    : interfaz.x.v === hoy
      ? `<p><b>${l.l}</b>: hoy ya es así (${iniciaEnMinuscula(val(l, hoy))}).</p>`
      : `<p><b>Esto va a cambiar:</b> ${nomC(actual())}</p><p class="mut">${l.h}</p>`;
};
const situaX = () => {
  const e = EXPS.flatMap(g => g[1]).find(q => q[0] === interfaz.x.e);
  return `<p><b>Esto va a pasar:</b> ${e[1]}</p><p>${e[2]}</p><p class="mut">Arranca desde las reglas iniciales.</p>`;
};
function htmlProbar() {
  // el cuadro para escribir y, abajo, qué se entendió
  const L = interfaz.x.lee,
    h = interfaz.x.he,
    p = (t, l) => (l.length ? `<p class="mut">${t}</p><ul class="puntos">${l.map(x => `<li>${escapaHtml(x)}</li>`).join('')}</ul>` : ''),
    que = () =>
      `<p><b>Esto va a pasar:</b> ${escapaHtml(h.txt)}</p><ul class="puntos">${h.reg.map(r => `<li>${leeRegla(r)}</li>`).join('')}<li>${h.fondo ? 'Lo sabe todo el pueblo, y queda para siempre.' : quienVe(h)}</li>${h.dias && !h.fondo ? `<li>Dura ${h.dias} ${h.dias > 1 ? 'días' : 'día'}.</li>` : ''}</ul>`;
  const q =
    L && !estadoIA.est
      ? `${L.k === 'he' ? (L.falta.length ? '' : que()) : L.k === 'num' ? cambiaX() : L.k === 'sit' ? situaX() : L.k === 'ley' ? '<p>Eso es una ley nueva. Se lee y se sanciona en «Leyes».</p><div class="act"><button data-p="leyes">Ir a Leyes</button></div>' : ''}${p('Para tener en cuenta:', L.ojo || [])}${p('Falta decir:', L.falta)}${p('Esto el juego todavía no lo sabe hacer:', L.no)}`
      : '';
  return `<form class="form libre" data-ia="probar"><label for="iapro">Escribí con tus palabras qué pasa en el pueblo</label><textarea id="iapro" rows="3" maxlength="600" placeholder="${SUGIERE[sug % SUGIERE.length]}"${estadoIA.est ? ' disabled' : ''}></textarea><button class="pri"${estadoIA.est ? ' disabled' : ''}>Leerlo</button></form>${estadoIA.leo ? pensando() : ''}${estadoIA.leo && estadoIA.err ? sinIA() : ''}${q}`;
}
const sinIA = () =>
  !conexionIA.e || conexionIA.e.clave !== 'ok' ? '<div class="act"><button data-p="cx">Conectar una IA</button></div>' : '';
let sug = 0; // qué ejemplo se ve en la caja vacía: cambia solo, y se queda quieto apenas se escribe
const cajaS = () => $('iapro') || $('ialug');
setInterval(() => {
  const e = cajaS();
  if (!e || e.value || document.hidden || Pueblo.still) return;
  e.classList.add('cam');
  setTimeout(() => {
    sug++;
    const f = cajaS();
    if (f) {
      const l = f.id === 'iapro' ? SUGIERE : SUGIEREL;
      f.placeholder = l[sug % l.length];
      f.classList.remove('cam');
    }
  }, 400);
}, 5000);
function htmlHacer(id) {
  const H = pedidosEscritos[id],
    t = tipo(id),
    l = (n, L, c) =>
      L && L.length ? `<p class="mut">${n}</p><ul class="puntos">${L.map(x => `<li>${escapaHtml(x)}</li>`).join('')}</ul>` : '',
    ley = id === 'cong';
  const q =
    !H || estadoIA.est
      ? ''
      : `${
          H.hace
            ? `${l(
                'Esto va a pasar:',
                H.hace.map(x => x.que)
              )}${l('Falta decir:', H.falta)}${l('Esto el juego todavía no lo sabe hacer:', H.no)}${H.hace.length && !H.falta.length ? `<div class="act"><button data-hz="si" class="${H.hace.some(x => x.d) ? 'mal' : 'pri'}">Hacerlo</button></div>` : ''}${H.no.length ? '<div class="act"><button data-hz="exp">Probarlo como un hecho del pueblo</button></div>' : ''}`
            : ''
        }${l('Pasó esto:', H.hizo)}${l('No se pudo:', H.mal)}`;
  return `<form class="form libre" data-ia="hacer" data-a="${id}"><label for="iahaz">${ley ? 'Escribí la ley con tus palabras' : 'Escribí con tus palabras qué querés que pase'}</label><textarea id="iahaz" rows="3" maxlength="600"${estadoIA.est ? ' disabled' : ''}></textarea><p class="mut">Podés pedir, por ejemplo, ${PIDE[t] || 'algo que le pase a este lugar'}.</p><button class="pri"${estadoIA.est ? ' disabled' : ''}>Leerlo</button></form>${pensando()}${q}${estadoIA.est ? '' : `<p class="mut">${ley ? 'Antes de sancionarla vas a ver qué se entendió.' : 'Antes de hacerlo vas a ver qué se entendió.'}${oyente(id) && !ley ? ' Acá pasa lo que escribas; si preferís que lo decidan, usá «Hablarle».' : ''} ${conQue()}</p>`}`;
}
function tocaHacer(k) {
  const id = interfaz.sel;
  if (k === 'si') hazlo(id);
  else if (k === 'exp') {
    interfaz.x.txt = (pedidosEscritos[id] || {}).txt || '';
    interfaz.x.lee = null;
    panel('exps');
    const e = $('iapro');
    if (e) {
      e.value = interfaz.x.txt;
      e.focus();
    }
  }
}
function pideHacer(id, t) {
  if (id === 'cong') {
    estadoIA.txt = t;
    estadoIA.ley = null;
    panel('leyes');
    leeLey(t);
  } else {
    pedidosEscritos[id] = { txt: t };
    leeHacer(id, t);
  }
}
// ───────── cómo es el lugar ─────────
const RUBRON = {
  campo: 'el campo',
  industria: 'la industria',
  energia: 'la energía',
  construccion: 'la construcción',
  comercio: 'el comercio',
  servicios: 'los servicios',
  estado: 'el Estado'
};
function renglonesDeLoQueFalta(ficha) {
  // qué lugares no hay y qué pasa con cada clase
  const faltan = ficha.sin || [];
  const nombres = papeles =>
    papeles
      .map(papel => iniciaEnMinuscula(Pueblo.LABEL[Motor.PAPEL[papel]] || papel))
      .join(', ')
      .replace(/, ([^,]*)$/, ' ni $1');
  const deClase = esDeLaClase => faltan.filter(papel => papel !== 'inmobiliaria' && esDeLaClase(papel));
  const cosas = deClase(papel => Motor.TRAE.has(papel));
  const delEstado = deClase(papel => ES_DEL_ESTADO.includes(papel));
  const servicios = deClase(papel => !cosas.includes(papel) && !delEstado.includes(papel));
  return [
    cosas.length && `No hay ${nombres(cosas)}: lo que vendía se trae de afuera, en dólares y con flete`,
    servicios.length && `No hay ${nombres(servicios)}: ese servicio no se consigue, y la plata queda en manos de quien iba a gastarla`,
    delEstado.length && `No hay ${nombres(delEstado)}: el Estado no toma a nadie para eso`,
    faltan.includes('inmobiliaria') &&
      'No hay inmobiliaria: nadie alquila. Cada familia es dueña de su casa y las vacías quedan para el Estado'
  ];
}
function htmlLugar() {
  // todo se cuenta con palabras: cuánta gente, de qué vive y con qué problemas empieza
  const L = Motor.lugar(interfaz.lug),
    R = interfaz.lee,
    mas = Object.keys(L.vive).filter(k => L.vive[k] > 1),
    men = Object.keys(L.vive).filter(k => L.vive[k] < 1),
    en = l =>
      l
        .map(k => RUBRON[k])
        .join(', ')
        .replace(/, ([^,]*)$/, ' y $1');

  const dice = interfaz.lug
    ? [
        ...renglonesDeLoQueFalta(L),
        mas.length && `Pesa más ${en(mas)}`,
        men.length && `Pesa menos ${en(men)}`,
        L.parejo < 45 && 'Unos pocos arrancan con mucho más que el resto',
        L.parejo > 55 && 'La mayoría arranca con algo parecido',
        ...(L.cosas || []).map(r => leeRegla({ v: 'tiene', ...r }).replace(/\.$/, ''))
      ].filter(Boolean)
    : [];
  return `<form class="form libre" data-ia="lugar"><label for="ialug">Contá con tus palabras cómo es, o empezá con este</label><textarea id="ialug" rows="3" maxlength="600" placeholder="${SUGIEREL[sug % SUGIEREL.length]}"${estadoIA.est ? ' disabled' : ''}></textarea><button${estadoIA.est ? ' disabled' : ''}>Leerlo</button></form>${pensando()}${estadoIA.err ? sinIA() : ''}${dice.length ? `<ul class="puntos">${dice.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}${R && R.solo ? '<p class="mut">De qué vive se nota en la gente que se suma: contá que viven más personas para verlo.</p>' : ''}${R && (R.duda || []).length ? `<p class="mut">No quedó claro:</p><ul class="puntos">${R.duda.map(x => `<li>${escapaHtml(x)}</li>`).join('')}</ul>` : ''}${R && R.no.length ? `<p class="mut">Esto todavía no se puede:</p><ul class="puntos">${R.no.map(x => `<li>${escapaHtml(x)}</li>`).join('')}</ul>` : ''}`;
}
// ───────── la conexión ─────────
const htmlCX = () => {
  const e = conexionIA.e;
  if (!e)
    return `<p>El juego anda con sus reglas. Para que cada persona decida con IA hay que abrirlo con su servidor.</p><p>En una terminal, en la carpeta del proyecto:</p><pre>npm install\nnpm start</pre><p><button data-cx="mira">Volver a mirar</button></p>`;
  if (e.clave !== 'ok')
    return `<p>${e.clave === 'sin_clave' ? 'Todavía no hay una IA conectada. El juego anda igual, con sus reglas.' : FALLA[e.clave] || 'No se pudo comprobar la conexión.'}</p><p class="mut">Podés usar el proveedor que quieras. Se elige en el archivo <b>.env</b>, en la carpeta del proyecto: copiá <b>.env.ejemplo</b> con ese nombre. La clave no sale de tu computadora y no se sube al repositorio.</p>
<h3>Un proveedor por internet</h3><p>Completá <b>IA_URL</b>, <b>IA_CLAVE</b>, <b>IA_MODELO</b> e <b>IA_PRECIO</b>. Los pasos de cada proveedor están en <b>docs/CONECTAR.md</b>.</p>
<h3>Un modelo en tu computadora</h3><p>Alcanza con <b>IA_URL</b> e <b>IA_MODELO</b>. No gasta nada, pero tarda más y conviene un modelo capaz.</p><p><button class="pri" data-cx="mira">Ya está: probar</button></p>`;
  const m = e.modelos.find(x => x.k === e.modelo),
    g = gratisCX(),
    pr = x => `US$ ${precioCX(x.p[0])} por millón de tokens que lee y US$ ${precioCX(x.p[1])} por millón que escribe`,
    nom = x =>
      e.modelos.length < 2
        ? 'El que elegiste'
        : x === e.modelos[0]
          ? 'El más capaz'
          : x === e.modelos.at(-1)
            ? 'El más liviano'
            : 'El intermedio';
  return `<p>La IA está conectada. Cada persona puede decidir con IA en un experimento, ante una ley o cuando le hablás.</p>
${
  g
    ? `<p>${cifra(e.n)} ${e.n === 1 ? 'consulta' : 'consultas'} desde el ${e.desde.split('-').reverse().join('/')}. No se paga: contesta tu computadora.</p>`
    : `<h3>Lo que va gastado</h3><p><b>${uss(e.usd)}</b> en ${cifra(e.n)} ${e.n === 1 ? 'consulta' : 'consultas'}, desde el ${e.desde.split('-').reverse().join('/')}.</p>${e.n ? `<p class="mut">En promedio, ${uss(e.usd / e.n)} por consulta. La cuenta exacta la lleva tu proveedor.</p>` : ''}
<form class="form" data-cx-tope><label for="cxt">Tope, en dólares</label><input id="cxt" type="number" min="0" max="1000" step="1" value="${e.tope}"><button>Guardar</button></form><p class="mut">Al llegar al tope no se empiezan consultas nuevas. Las que ya salieron terminan, así que puede pasarse por poco.</p>`
}
<h3>Modelo para los grupos</h3>${e.modelos.length > 1 ? `<div class="seg" role="group" aria-label="Modelo">${e.modelos.map(x => `<button data-cx="modelo:${x.k}" aria-pressed="${x.k === e.modelo}">${nom(x)}</button>`).join('')}</div>` : ''}<p class="mut">${nom(m)}${g ? '' : ': ' + pr(m)}. Con «De a una» se usa el más liviano.</p>
<p><button data-cx="cero">Poner la cuenta en cero</button></p>`;
};
async function tocaCX(k) {
  if (k === 'mira') await miraCX();
  else if (k === 'cero') conexionIA.e = await pideCX('ia/ajustes', { cero: 1 });
  else if (k.startsWith('modelo:')) conexionIA.e = await pideCX('ia/ajustes', { modelo: k.slice(7) });
  else if (k.startsWith('tope:')) {
    const n = parseFloat(k.slice(5));
    if (!(n >= 0)) return;
    conexionIA.e = await pideCX('ia/ajustes', { tope: n });
    aviso('Tope guardado.');
  }
  render(true);
}
