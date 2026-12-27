/* Economía Espejo · app: une el motor con el mapa. Todo parte de tocar algo en el mapa. */
let interfaz = {
  sel: null,
  panel: null,
  act: null,
  per: null,
  speed: 'lenta',
  play: false,
  modo: 'exp',
  sort: 'ing',
  cam: null,
  rel: ['fam', 'ami'],
  open: ['entro'],
  vs: 'antes',
  tray: true,
  gt: 'p',
  gf: '',
  op: 'ap',
  oh: 'n',
  dq: 'plaza',
  dm: '',
  dt: 'h',
  dv: '',
  ct: 'res',
  cu: 'ban',
  emp: 'super',
  tb: {},
  x: null,
  ini: 0
};
let paralelos = { antes: null, nunca: null },
  separados = { antes: null, nunca: null }; // los pueblos paralelos y el día en que se separó cada uno
const RITMO = 0.4,
  HORA = () => (reloj < 5 || reloj >= 23.5 ? 7 : Pueblo.segHora()); // un solo ritmo, lento: cada hora del pueblo dura veintiocho segundos (`segHora`), y siete de madrugada. Para apurar, un mes o un año

// ───── cambios y trayectorias ─────
const copia = W => {
  const copiaSinHistoria = copiaDe({ ...W, ev: [], tx: [], news: [], marks: [] });
  copiaSinHistoria.log = false;
  return copiaSinHistoria;
};
const elOtro = () =>
  interfaz.modo === 'libre' || !separados[interfaz.vs] || separados[interfaz.vs].lib ? null : paralelos[interfaz.vs] || null; // en modo libre hay un solo pueblo, el de ahora: la copia sin el cambio es cosa de los experimentos
function cambio(texto, id, clave, hace, antes) {
  // guarda cómo venía todo, hace el cambio y deja correr los dos pueblos
  if (antes) antes();
  const acumuladoAntes = [A.ac, A.ac0],
    separadoAntes = separados.antes,
    enLibre = interfaz.modo === 'libre' ? 1 : 0,
    junto =
      !antes &&
      separadoAntes &&
      paralelos.antes &&
      (separadoAntes.lib || 0) === enLibre &&
      (A.day === separadoAntes.d || (separadoAntes.key === clave && A.day - separadoAntes.d <= 5)),
    foto = junto ? null : copia(A),
    toco = junto && corridaEnCurso === separadoAntes,
    noticiaAntes = A.news[0];
  if (foto) {
    A.ac = {};
    foto.ac = {};
    A.ac0 = foto.ac0 = A.day;
  }
  const logrado = hace();
  if (logrado === false || logrado === 0) {
    [A.ac, A.ac0] = acumuladoAntes;
    return false;
  }
  if (toco) experimentoAbierto.mov = 1;
  if (foto) {
    frena();
    if (!foto.sem || !foto.sem.length || foto.sem.at(-1).d !== A.day) muestra(foto);
    A.sem = copiaDe(foto.sem);
    paralelos.antes = foto;
    separados.antes = { d: A.day, z: ahora(), t: [], ids: [], key: clave, lib: enLibre };
    graba(foto);
    if (!paralelos.nunca || antes || separados.nunca.lib) {
      paralelos.nunca = foto;
      separados.nunca = { d: A.day, z: separados.antes.z, lib: enLibre };
    }
  }
  const separado = separados.antes;
  separado.he = hechos(A, paralelos.antes);
  separado.lle = separado.lle || {};
  rastro();
  separado.key = clave;
  separado.t = separado.t.filter(x => x[0] !== clave).concat([[clave, texto]]);
  separado.id = id;
  separado.n = texto;
  const marca = A.marks.at(-1);
  if (marca && marca.key === clave && A.day - marca.d <= 5) marca.t = texto;
  else A.marks.push({ m: mesConParte(A.day), d: A.day, key: clave, t: texto });
  if (A.marks.length > 60) A.marks.shift();
  B = elOtro();
  if (B && interfaz.vs === 'nunca' && B.day < A.day) ponerse(B);
  interfaz.tray = true;
  if (!separadoAntes || A.day > separado.d) muestra(A);
  suelta();
  bandeja();
  const noticia = A.news[0];
  return noticia && noticia !== noticiaAntes ? noticia.t : texto;
}
function ponerse(W, fin) {
  // hace correr al pueblo paralelo hasta hoy, de a poco
  const avanza = () => {
    const inicioTanda = performance.now();
    while (W.day < A.day && performance.now() - inicioTanda < 30) {
      Motor.pasaUnDia(W);
      W.ev = [];
      W.evh = null;
      if (toca(W.day)) muestra(W);
      if (W.day === A.day) graba(W);
    }
    if (W.day < A.day) setTimeout(avanza);
    else {
      rastro();
      if (fin) fin();
    }
  };
  avanza();
}
function contra(cual) {
  if (!paralelos[cual]) return;
  interfaz.vs = cual;
  const W = paralelos[cual];
  if (W.day < A.day) {
    aviso('Recalculando el pueblo que siguió igual…');
    ponerse(W, () => {
      B = W;
      muestra(W);
      refrescaPantalla();
    });
  } else B = W;
  refrescaPantalla();
}
const leyenda = () =>
  !B
    ? ''
    : `<span><i></i>Tu pueblo</span>${B ? `<span><i class="m"></i>${interfaz.vs === 'antes' ? 'El que siguió sin este cambio' : 'El que siguió sin ninguno de tus cambios'}</span>` : ''}`;
const vsHtml = () =>
  interfaz.modo === 'libre'
    ? ''
    : !B
      ? '<p class="mut">Todavía no cambiaste nada: hay una sola trayectoria. Tocá algo en el mapa y vas a ver dos.</p>'
      : `<div class="seg vs" role="group" aria-label="Contra qué comparar"><button data-vs="antes" aria-pressed="${interfaz.vs === 'antes'}">Sin el último cambio</button><button data-vs="nunca" aria-pressed="${interfaz.vs === 'nunca'}">Sin ninguno de tus cambios</button></div>`;
function bandeja() {
  // una línea finita: qué cambiaste y hace cuánto. El gráfico está en Dos mundos
  const bandejaHtml = $('tray'),
    separado = separados.antes;
  bandejaHtml.hidden = !separado || !B || !interfaz.tray || !!faltan || interfaz.panel === 'dos' || interfaz.panel === 'exps';
  if (bandejaHtml.hidden) return;
  const desdeDia = separados[interfaz.vs].d,
    dias = A.day - desdeDia;
  escribeSiCambia(
    $('trt'),
    `<b>${interfaz.vs === 'antes' ? separado.n : 'Todos tus cambios'}</b> <small>${dias ? (dias < 60 ? dias + (dias > 1 ? ' días' : ' día') : cifra(dias / 30.4) + ' meses') : 'recién empieza'}</small>`
  );
}

// ───── ritmo ─────
let pagosPorMostrar = [],
  reloj = 99,
  faltan = 0; // reloj en 99: el día siguiente todavía no empezó
const vaciaLosPagos = () => {
  pagosPorMostrar = [];
  reloj = 99;
  Pueblo.hora = 12;
};
const MANDADO = /^(Compra en el súper|Ropa|Bar y|Peluq|Remedios|Compra de (heladera|computadora|auto)|Donativo)/;
const horas = (W, quiet) => {
  const cantidad = W.ev.length;
  const salidas = {};
  W.ev.forEach((pago, i) => {
    const mandado = MANDADO.exec(pago.k),
      deCasa = mandado && W.a[pago.f] && W.a[pago.f].k === 'hogar';
    if (!deCasa) {
      pago.h = 8 + (11 * (i + 0.5)) / cantidad;
      return;
    }
    const destino = /^Bar/.test(mandado[0]) ? 'bar' : /^Don/.test(mandado[0]) ? 'don' : 'dia',
      y = (salidas[pago.f + destino] = (salidas[pago.f + destino] || 0) + 1);
    pago.h = Math.min(destino === 'bar' ? 22.6 : 19.8, Motor.horaSalida(W, pago.f, destino) + (y - 1) * 0.5);
  });
  W.ev.sort((a, b) => a.h - b.h);
  W.evh = quiet ? null : W.ev.map(({ f, t, x, k, h }) => ({ f, t, x, k, h }));
}; // a qué hora se ve cada pago del día: los mandados, a la hora de cada casa
function agenda(pagos) {
  // reparte lo que pasa en el día entre las 8 y las 19
  return muestraPagosDelDia(pagos);
}
function muestraUnPago(pago, segundos) {
  // una sola transacción, con su explicación
  Pueblo.feed([pago], false, segundos);
}
function muestraPagosDelDia(pagos) {
  // si un día hay muchas del mismo tipo, muestra ocho; los mandados, todos
  pagos.forEach((e, i) => {
    e.i = i + 1;
    e.de = pagos.length;
  });
  const porTipo = {};
  for (const pago of pagos) (porTipo[pago.k + pago.d] = porTipo[pago.k + pago.d] || []).push(pago);
  const elegidos = new Set();
  for (const grupo of Object.values(porTipo)) {
    const corrimiento = (A.day * 7) % grupo.length;
    for (let i = 0; i < Math.min(MANDADO.test(grupo[0].k) ? 99 : 8, grupo.length); i++)
      elegidos.add(grupo[(corrimiento + i) % grupo.length]);
  }
  return pagos.filter(e => elegidos.has(e));
}
// las primeras seis semanas se miran día por día
const toca = numeroDia => numeroDia % 7 === 0 || (separados.antes && numeroDia - separados.antes.d <= 42 && numeroDia >= separados.antes.d);
function dia(quiet) {
  apunta();
  const secos = Motor.BANKS.filter(b => A.a[b].seco).join();
  if (!quiet && reloj < 99) {
    const relojAntes = reloj;
    reloj = 24;
    graba(A);
    if (B && B.day === A.day) graba(B);
    reloj = relojAntes;
  }
  Motor.pasaUnDia(A);
  horas(A, quiet);
  if (toca(A.day)) muestra(A);
  if (B && B.day < A.day) {
    B.log = !quiet;
    B.ev = [];
    Motor.pasaUnDia(B);
    horas(B, quiet);
    B.log = false;
    B.ev = [];
    if (toca(B.day)) muestra(B);
  }
  rastro();
  if (quiet) {
    graba(A);
    if (B && B.day === A.day) graba(B);
  }
  if (!quiet) {
    for (const pago of pagosPorMostrar) muestraUnPago(pago, 2.6);
    pagosPorMostrar = agenda(A.ev);
  } else Pueblo.feed(A.ev, quiet);
  A.ev = [];
  const bancoSeco = Motor.BANKS.find(b => A.a[b].seco && !secos.includes(b));
  if (bancoSeco && alFin) {
    if (!interfaz.x.seco) interfaz.x.seco = `El ${A.a[bancoSeco].n} se quedó sin billetes el ${fechaCompleta(A.day)} y nadie intervino.`;
  } else if (bancoSeco) {
    faltan = 0;
    ponEnMarcha(false);
    interfaz.tb[tipo('bc')] = 'Qué hacer';
    abrir('bc');
    aviso(
      `El ${A.a[bancoSeco].n} se quedó sin billetes. Escribí qué hace el Banco Central: puede prestarle, hacer que retengan los depósitos o cerrarlo.`,
      9
    );
  }
}
function suelta() {
  Pueblo.feed(A.ev.slice(0, 60));
  A.ev = [];
} // lo que pasó por un cambio a mano
let alFin = null;
const cortar = () => {
  if (faltan) faltan = Math.min(faltan, 1);
};
const enDias = dias => {
  const meses = { 30: 1, 90: 3, 365: 12, 730: 24 }[dias];
  if (!meses) return dias;
  const hoy = Motor.fechaDelDia(A.day + faltan),
    mesFinal = hoy.n + meses;
  let diaFinal = A.day + faltan + Math.max(1, meses * 30 - 5);
  for (; ; diaFinal++) {
    const fecha = Motor.fechaDelDia(diaFinal);
    if (fecha.n > mesFinal || (fecha.n === mesFinal && (hoy.last ? fecha.last : fecha.d >= hoy.d || fecha.last)))
      return diaFinal - A.day - faltan;
  }
}; // un mes o un año de almanaque: si hoy cierra un mes, termina cuando cierra otro
let osc = 0; // desde cuándo está oscuro
function oscurece(instante) {
  // en un experimento el tiempo no se ve correr: el mapa se oscurece y se aclara con el tiempo ya pasado
  const hayQueOscurecer = interfaz.x.paso === 'corre' && !!separados.antes,
    noche = $('noche');
  if (hayQueOscurecer && !osc) {
    osc = instante;
    noche.classList.add('si');
  } else if (!hayQueOscurecer && osc) {
    osc = 0;
    setTimeout(() => {
      if (!osc) noche.classList.remove('si');
    }, 500);
  }
  if (osc) {
    const cartel = noche.firstElementChild,
      x = fechaConAno(A.day);
    if (cartel.textContent !== x) cartel.textContent = x;
  }
  return osc && instante - osc > 1500;
}
function adelantar(dias, fin) {
  dias = enDias(dias);
  if (fin) alFin = fin;
  if (faltan) {
    faltan += dias;
    return;
  }
  faltan = dias;
  vaciaLosPagos();
  const total = () => faltan;
  const avanza = () => {
    const inicioTanda = performance.now();
    while (faltan > 0 && performance.now() - inicioTanda < 40) {
      faltan--;
      dia(true);
    }
    $('avance').hidden = !faltan || interfaz.panel === 'exps';
    $('avance').textContent = faltan ? `Pasando el tiempo: ${fechaCorta(A.day)}` : '';
    if (total()) setTimeout(avanza);
    else {
      const avisaFin = alFin;
      alFin = null;
      refrescaPantalla();
      if (avisaFin) avisaFin();
    }
  };
  avanza();
}
function ponEnMarcha(andando) {
  interfaz.play = andando;
  $('play').textContent = andando ? 'Pausar' : 'Play';
  document.body.classList.toggle('libre', interfaz.modo === 'libre');
  document.body.classList.toggle('tiempo', interfaz.modo === 'libre' || (!!interfaz.x && interfaz.x.paso === 'vivo'));
  document.querySelectorAll('[data-modo]').forEach(b => b.setAttribute('aria-pressed', b.dataset.modo === interfaz.modo));
  $('play').setAttribute('aria-pressed', andando);
  Pueblo.speed = andando ? RITMO : 0;
}
function modo(nuevoModo) {
  // experimento: el pueblo espera quieto y el tiempo pasa solo durante la prueba. Libre: anda solo y se lo va tocando
  const x = interfaz.x,
    igual = interfaz.modo === nuevoModo;
  if (faltan) return;
  if (nuevoModo === 'exp') {
    if (x.paso !== 'corre' && x.paso !== 'vivo' && !(igual && B)) x.paso = 'armar';
    /* con el resultado a la vista, el botón vuelve a él */ if (igual) {
      interfaz.sel = null;
      Pueblo.sel = null;
      interfaz.panel = 'exps';
      dibujaFicha(true);
      return;
    }
    interfaz.modo = nuevoModo;
    interfaz.panel = 'exps';
    ponEnMarcha(false);
  } else {
    if (igual) {
      ponEnMarcha(!interfaz.play);
      return;
    }
    interfaz.modo = nuevoModo;
    if (x.paso === 'vivo') x.paso = 'ver';
    if (interfaz.panel === 'exps' || interfaz.panel === 'dos') interfaz.panel = null;
    ponEnMarcha(true);
  }
  B = elOtro();
  if (B && B.day < A.day) ponerse(B, refrescaPantalla);
  dibujaFicha(true);
}

// ───── guardar: solo los experimentos (repetir.js). El pueblo empieza siempre de nuevo, en el día de hoy ─────
const grande = (valor, clave) =>
  new Promise((cumple, falla) => {
    const pedido = indexedDB.open('economia-espejo', 1);
    pedido.onupgradeneeded = () => pedido.result.createObjectStore('p');
    pedido.onerror = () => falla(pedido.error);
    pedido.onsuccess = () => {
      const transaccion = pedido.result.transaction('p', valor === undefined ? 'readonly' : 'readwrite'),
        almacen = transaccion.objectStore('p'),
        operacion = valor === null ? almacen.delete(clave) : valor ? almacen.put(valor, clave) : almacen.get(clave);
      transaccion.oncomplete = () => {
        pedido.result.close();
        cumple(operacion.result);
      };
      transaccion.onabort = transaccion.onerror = () => falla(transaccion.error);
    };
  }); // el guardado del navegador: con un valor lo guarda, con null lo borra y sin nada lo lee
function reset() {
  Interior.salir();
  vaciaLosPagos();
  frena();
  Pueblo.sigue = null;
  NACE = null;
  NACIDOS.clear();
  A = nacerYa({}, 'anda');
  graba(A);
  paralelos = { antes: null, nunca: null };
  separados = { antes: null, nunca: null };
  B = null;
  Object.assign(interfaz, { sel: null, panel: null, act: null, vs: 'antes', modo: 'exp', x: experimentoNuevo() });
  ponEnMarcha(false);
  Pueblo.world = A;
  Interior.world = A;
  Pueblo.sel = null;
  GRAFICOS.clear();
  interfaz.ini = 1;
  alInicio();
}
function alInicio() {
  // al empezar de cero todavía no hay pueblo: el territorio, la iglesia y quienes adoran al Santísimo. El motor espera
  const alComienzo = !!interfaz.ini;
  Pueblo.solo = alComienzo;
  document.body.classList.toggle('ini', alComienzo);
  $('inicio').hidden = !alComienzo;
  if (alComienzo) {
    cajon(false);
    Pueblo.hora = 9;
    if (Pueblo.vista3) Pueblo.vista3.inicio();
  }
}
function comienza() {
  interfaz.ini = 0;
  NACE = null;
  NACIDOS.clear();
  interfaz.panel = innerWidth > 760 ? 'exps' : null;
  Interior.salir();
  Pueblo.hora = reloj === 99 ? 12 : reloj;
  alInicio();
  Pueblo.whole();
  dibujaFicha(true);
}
function reglas0(W) {
  for (const ley of W.laws.slice()) Motor.derogaUnaLey(W, ley.id);
  W.r = W.par ? { ...Motor.reglasIniciales(), ...W.par.r } : Motor.reglasIniciales();
  W.fer = { ...Motor.FERIA0 };
  for (const clave of ['tas', 'cop']) W.r[clave] = valorDePartida(clave);
  W.ov = W.par ? copiaDe(W.par.ov) : {};
  W.aj = {};
  W.auto = [];
  if (W.pro.reg !== 'priv') Motor.cambiaElRegimen(W, 'priv', 0, 'antes');
}
const reglasDelPunto = () => reglas0(A);

// ───── ficha: el tablero de lo que tocaste ─────
const escribeSiCambia = (elemento, texto) => {
  if (elemento._h !== texto) {
    elemento._h = texto;
    elemento.innerHTML = texto;
  }
};
const casilla = (id, [nombre, valor, serie, formato, factor, z, viva], i) => {
  // en vivo hasta los dos meses; después, un punto por mes cerrado. Siempre desde que se empezó, sin nada de antes
  const desde = inicio(),
    med = enVivo(),
    solo = contenido => `<div class="fg"><div class="solo"><span>${nombre}</span><b>${contenido}</b></div></div>`,
    corto = ahora() - desde <= 62;
  if (viva && corto) {
    const arma = serieViva(id, viva),
      puntosVivos = arma(A);
    return puntosVivos.length
      ? figura('k_' + i, nombre, {
          a: puntosVivos,
          b: B ? arma(B) : null,
          f: formato,
          m: factor,
          d0: desde - 1e-6,
          br: B ? desde : 1e9,
          cero: z,
          med
        })
      : solo(valor);
  }
  const mesInicial = Math.floor(mesConParte(Math.max(1, desde))) - 1,
    recorta = W => serie(W).filter(p => p[0] >= mesInicial),
    puntos = serie ? recorta(A) : [];
  return corto || puntos.length < 2
    ? solo(valor)
    : figura('k_' + i, nombre, {
        a: puntos,
        b: B ? recorta(B) : null,
        f: formato,
        m: factor,
        d0: mesInicial,
        br: B ? mesConParte(desde) : 1e9,
        fecha: mesYAno,
        cero: z,
        med
      });
};
const lista = (elementos, renglon) => `<ul class="rows">${elementos.map(renglon).join('')}</ul>`,
  desplegable = (clave, titulo, cuerpo, abierto) =>
    `<details data-o="${clave}" name="det" ${abierto || interfaz.open.includes(clave) ? 'open' : ''}><summary>${titulo}</summary>${cuerpo}</details>`;
const FICHA = {
  // partes que se actualizan solas
  kpi: id => {
    const { T: tarjetas } = tablero(id);
    return tarjetas.length
      ? `${B ? `<div class="leg">${leyenda()}</div>` : ''}${tarjetas.some(t => t[2] && !t[6]) && ahora() - inicio() <= 62 ? cierre() : ''}` +
          `<div class="figs">${tarjetas.map((t, i) => casilla(id, t, i)).join('')}</div>`
      : '';
  },
  alac: id => alacena(id),
  entra: lugar => {
    const id = Interior.tiene(lugar) || lugar;
    return `<div class="acts arr"><button data-entra="${id}" class="pri">${Interior.casa === id ? 'Volver al mapa' : Interior.esEd(id) ? 'Ver por dentro' : 'Ver la casa por dentro'}</button></div>`;
  },
  sig: id => {
    const numero = +id.slice(1),
      casa = (persona(id) || {}).h;
    return `<div class="acts arr">${casa ? `<button data-entra="${casa}">${Interior.casa === casa ? 'Volver al mapa' : 'Ver su casa por dentro'}</button>` : ''}<button data-sigue="${numero}" aria-pressed="${Pueblo.sigue === numero}">${Pueblo.sigue === numero ? 'Dejar de seguir' : 'Seguir en el mapa'}</button></div>`;
  },
  dat: id => {
    const { K: datos } = tablero(id);
    return datos.length ? listaDeDatos(datos) : '';
  },
  acc: id => htmlHacer(id),
  dijo: id => ultDic(id),
  quien: id => htmlQuien(id),
  gente: id => {
    const cuenta = A.a[id],
      queEs = tipo(id),
      esCasa = queEs === 'hogar',
      gente = A.p.filter(p => (esCasa ? p.h === id : p.job && Motor.place(p) === id));
    return gente.length
      ? lista(
          gente,
          vecino =>
            `<li><button class="lk" data-ir="p${vecino.id}">${esCasa && !vecino.fijo ? `${vecino.n}, ${vecino.age}` : nombreCompleto(vecino)}</button>` +
            `<span class="r"><small class="mut">${vecino.pos}${esCasa && vecino.job ? ', ' + dondeTrabaja(vecino) : ''}${estado(vecino) ? '. ' + estado(vecino) : ''}</small>` +
            `${vecino.job && vecino.w ? ` <b>${montoEnPesos(vecino.w)}</b>` : ''}</span></li>`
        )
      : `<p class="mut">Nadie${cuenta && cuenta.shut ? ': cerró' : ''}.</p>`;
  },
  entro: id => `<div class="in">${barras(Object.entries(A.prev[id].in).sort((x, y) => y[1] - x[1]))}</div>`,
  salio: id => `<div class="out">${barras(Object.entries(A.prev[id].out).sort((x, y) => y[1] - x[1]))}</div>`,
  tx: id => {
    const ultimas = [];
    for (let i = A.tx.length - 1; i >= 0 && ultimas.length < 12; i--) {
      const transaccion = A.tx[i];
      if (transaccion.f === id || transaccion.t === id) ultimas.push(transaccion);
    }
    return ultimas.length
      ? lista(ultimas, transaccion => {
          const i = transaccion.t === id,
            detalle = Array.isArray(transaccion.det)
              ? transaccion.det
                  .slice(0, 40)
                  .map(d => `${Motor.PRODUCTOS_DEL_PUEBLO[d[0]].n} ${cifra(d[1], 1)}`)
                  .join(', ')
              : transaccion.det || '';
          return (
            `<li><span>${transaccion.k}<br><small class="mut">${fechaCorta(transaccion.d)}, ${i ? 'de' : 'a'} ${A.a[i ? transaccion.f : transaccion.t].n}${detalle ? '. ' + detalle : ''}</small></span>` +
            `<b class="${i ? 'pos' : 'neg'}">${i ? '+' : '−'}${montoEnPesos(transaccion.x)}</b></li>`
          );
        })
      : '<p class="mut">Todavía no hizo ninguna.</p>';
  },
  conq: id => {
    const tratos = Pueblo.tratos(A, id === 'puerto' ? 'ext' : id);
    return tratos.length
      ? `<p class="mut">El mes pasado.</p>` +
          lista(tratos, trato => {
            const i = trato.t === id || (id === 'puerto' && trato.t === 'ext'),
              otro = i ? trato.f : trato.t,
              irA = i ? trato.a : trato.b;
            return `<li><span><button class="lk" data-ir="${irA}">${otro === 'ext' ? 'El exterior' : A.a[otro].n}</button><br><small class="mut">${trato.l
              .slice(0, 3)
              .map(x => x.k)
              .join(', ')}</small></span><b class="${i ? 'pos' : 'neg'}">${i ? '+' : '−'}${montoEnPesos(trato.x)}</b></li>`;
          })
      : '<p class="mut">El mes pasado no movió plata con nadie.</p>';
  },
  manda: id => jerarquia(id),
  hab: id => htmlOrden(id),
  sue: id => sueldoDe(persona(id)),
  sabe: id => saber(id),
  lazos: id => relaciones(id),
  tiene: id => {
    const firmas = Object.keys(A.own).filter(f => A.own[f][id] > 0.004),
      propiedades = Motor.hogares(A).filter(h => h !== id && A.a[h].prop === id && A.a[h].lot !== 3),
      lotes = A.land.o.map((o, k) => (o === id ? k : -1)).filter(k => k >= 0);
    return firmas.length + propiedades.length + lotes.length
      ? lista(
          [
            ...firmas.map(x => [x, `${cifra(A.own[x][id] * 100)}% de ${A.a[x].n}`]),
            ...propiedades.map(x => [
              x,
              `${A.a[x].lot === 1 ? 'Terreno' : A.a[x].lot === 2 ? 'Casa de fin de semana' : 'La casa donde vive ' + A.a[x].n}`
            ]),
            ...lotes.map(k => ['lote' + k, 'Lote ' + (k + 1)])
          ],
          x => `<li><button class="lk" data-ir="${x[0]}">${x[1]}</button></li>`
        )
      : '<p class="mut">Ninguna empresa, casa ni tierra además de lo suyo.</p>';
  }
};
function saber(id) {
  // lo que cada uno alcanza a ver, que es con lo que decide
  const cuenta = A.a[id],
    renglones = [],
    enPorciento = parte => conSigno(parte * 100, 1) + '%';
  if (cuenta.k === 'hogar') {
    const mayorSuba = Motor.PRODUCTOS_DEL_PUEBLO.map((x, i) => [x.n, cuenta.mem[i] / x.p - 1]).sort((x, y) => y[1] - x[1])[0];
    renglones.push(
      ['Inflación mensual que siente', enPorciento(cuenta.piE)],
      ['La que mide el índice oficial', enPorciento(A.hist.at(-1).pi / 100)],
      ['Lo que más le subió', `${mayorSuba[0]}, ${conSigno(mayorSuba[1] * 100, 0)}%`],
      ['Su compra de siempre, a los precios que recuerda', montoEnPesos(Motor.canastaRecordada(cuenta))]
    );
    for (const vecino of A.p)
      if (vecino.h === id && vecino.t === 'activo' && !vecino.job && vecino.rw)
        renglones.push([`${vecino.n} aceptaría un sueldo desde`, montoEnPesos(Math.max(vecino.rw, 0))]);
  } else {
    if (cuenta.cost)
      renglones.push([
        'Cuánto subieron sus facturas',
        enPorciento(Motor.sumaDe(cuenta.cost) / Motor.sumaDe(Motor.PRECIO_DE_PRODUCTOR.map(q => q * (id === 'super' ? 1.35 : 1))) - 1)
      ]);
    renglones.push(['Cuánto subieron los sueldos que paga', enPorciento(Motor.subaDeSueldos(A, id) - 1)]);
    if (cuenta.util) renglones.push(['Uso de su capacidad', cifra(cuenta.util * 100) + '%']);
    renglones.push(['Currículums que recibe por mes', cifra(cuenta.cv || 0, 1)]);
    if (cuenta.op)
      renglones.push([
        `Busca ${cuenta.op === 1 ? 'una persona' : cuenta.op + ' personas'}`,
        'ofrece ' + montoEnPesos(Motor.PUESTO_POR_EMPRESA[id][0] * cuenta.of)
      ]);
  }
  return listaDeDatos(renglones);
}
function parentesco(una, otra) {
  // qué es q para p, por la edad y con quién vive; si no alcanza para saberlo, dice solo familia
  if (una.par === otra.id) return 'Pareja';
  const esMujer = Motor.mujer(otra),
    padresDeUna = una.pa || [],
    padresDeOtra = otra.pa || [];
  if (padresDeUna.includes(otra.id)) return esMujer ? 'Madre' : 'Padre';
  if (padresDeOtra.includes(una.id)) return esMujer ? 'Hija' : 'Hijo';
  if (padresDeUna.some(i => padresDeOtra.includes(i))) return esMujer ? 'Hermana' : 'Hermano';
  if (una.h !== otra.h) return 'Pariente';
  if (una.ap !== otra.ap) return 'Familia';
  const [mayorDeLasDos, y] = una.age >= otra.age ? [una, otra] : [otra, una],
    diferencia = mayorDeLasDos.age - y.age,
    mayor = A.p.some(
      z =>
        z.h === una.h &&
        z !== mayorDeLasDos &&
        z !== y &&
        z.ap === mayorDeLasDos.ap &&
        z.age - mayorDeLasDos.age >= 16 &&
        z.age - y.age >= 16 &&
        z.age - y.age < 48
    );
  if (y.par) return 'Familia';
  if (!mayorDeLasDos.par && (diferencia < 16 || (mayor && diferencia < 24))) return 'Hermano o hermana';
  if (diferencia >= 48) return otra === mayorDeLasDos ? 'Abuelo o abuela' : 'Nieto o nieta';
  return diferencia >= 16 ? (otra === mayorDeLasDos ? 'Padre o madre' : 'Hijo o hija') : 'Familia';
}
const PORQ = {
  pide: ['dice lo que piensa', 0],
  calla: ['habla poco', 0],
  cuida: ['cuida cada peso', 1],
  suelta: ['gasta sin pensarlo mucho', 1],
  atiende: ['se ocupa de los demás', 1],
  mira: ['mira primero por su casa', 1],
  caja: ['la empresa está cuidando la caja', 2],
  gana: ['la empresa viene ganando', 2],
  falta: ['falta gente que haga lo mismo', 2],
  sobra: ['sobra gente que hace lo mismo', 2]
};
function sueldoDe(empleado) {
  // cómo se arregla su sueldo; sale de Motor.trato
  if (!empleado.job || !empleado.w || empleado.job === 'igl') return '';
  const jefe = Motor.jefeDe(A, empleado);
  if (!jefe)
    return `<p class="mut">${A.a[empleado.job].k === 'empresa' && (Motor.parte(A, empleado) || A.pro.wk[empleado.job]) ? 'Es de quienes tienen la empresa: no responde a nadie más.' : 'No responde a nadie más en su trabajo.'}</p>`;
  const arreglo = empleado.tr && empleado.tr.e === empleado.job ? empleado.tr : null,
    conQuien = persona('p' + (arreglo ? arreglo.j : jefe.id)) || jefe;
  return (
    `<p>Su sueldo, ${montoEnPesos(empleado.w)}, lo arregla con ${nombreCompleto(jefe)}.` +
    `${arreglo ? textoDelUltimoArreglo(empleado, arreglo, conQuien) : ''}</p>`
  );
}
function textoDelUltimoArreglo(empleado, arreglo, conQuien) {
  const recupera = cifra(Math.max(0, Motor.reglaPara(A, 'par', empleado.job) + arreglo.x));
  return (
    ` La última vez que lo hablaron fue el ${fechaCorta(arreglo.d)}: recupera ${recupera}% de lo que suben los precios.` +
    `${arreglo.q.length ? ` Pesó que ${motivosDelSueldo(arreglo.q, empleado, conQuien)}.` : ''}`
  );
}
function motivosDelSueldo(motivos, empleado, conQuien) {
  return enFila(
    motivos.map(motivo => (PORQ[motivo][1] === 2 ? PORQ[motivo][0] : `${PORQ[motivo][1] ? conQuien.n : empleado.n} ${PORQ[motivo][0]}`))
  );
}
const dirige = id =>
  A.a[id] ? Motor.jefe(A, id) : A.p.find(p => p.job === 'gob' && Motor.place(p) === id && /direct/i.test(p.pos)) || Motor.jefe(A, 'gob');
const filaP = (vecino, detalle) =>
  `<li><button class="lk" data-ir="p${vecino.id}">${nombreCompleto(vecino)}</button><span class="r"><small class="mut">${detalle}</small></span></li>`;
function jerarquia(id) {
  // de quién es, quién dirige y quién trabaja, con lo mismo que usa el motor
  const cuenta = A.a[id],
    dueños = cuenta && A.own[id],
    quienDirige = dirige(id),
    principales = dueños
      ? Object.entries(dueños)
          .filter(x => x[1] > 0.004)
          .sort((x, y) => y[1] - x[1])
      : [],
    directorio = ((cuenta && cuenta.dir) || []).map(([i], n) => [persona('p' + i), n]).filter(x => x[0]),
    plantel = A.p.filter(p => p.job && Motor.place(p) === id && p !== quienDirige).sort((x, y) => y.w - x.w),
    esDeSocios = cuenta && (A.pro.wk[id] || (plantel.length && plantel.every(p => Motor.parte(A, p)) && principales.length > 2));
  return (
    htmlDeLosDuenos(principales) +
    htmlDeQuienDirige(id, cuenta, quienDirige) +
    htmlDelDirectorio(directorio, quienDirige) +
    htmlDelPlantel(cuenta, plantel, esDeSocios) +
    htmlDelActa(cuenta)
  );
}
function htmlDeLosDuenos(principales) {
  if (!principales.length) return '';
  const renglonDueño = ([dueño, parte]) =>
    `<li><button class="lk" data-ir="${dueño}">${A.a[dueño].n}</button><b>${cifra(parte * 100)}%</b></li>`;
  return (
    `<h3>${principales.length > 1 ? 'De quiénes es' : 'De quién es'}</h3>` +
    `<ul class="kv">${principales.slice(0, 5).map(renglonDueño).join('')}</ul>` +
    `${principales.length > 5 ? desplegable('duen', `Ver ${principales.length - 5} más`, `<ul class="kv">${principales.slice(5).map(renglonDueño).join('')}</ul>`) : ''}`
  );
}
function htmlDeQuienDirige(id, cuenta, quienDirige) {
  if (!quienDirige || (cuenta && cuenta.shut)) return '';
  const cargoDe = vecino =>
    vecino.job === id || Motor.place(vecino) === id
      ? vecino.pos
      : vecino.job
        ? `${vecino.pos}, ${dondeTrabaja(vecino)}`
        : 'De quienes tienen la empresa';
  return `<h3>Quién dirige</h3>${lista([quienDirige], vecino => filaP(vecino, cargoDe(vecino)))}`;
}
function htmlDelDirectorio(directorio, quienDirige) {
  return directorio.length > 1 || (directorio.length && directorio[0][0] !== quienDirige)
    ? desplegable(
        'direc',
        'El directorio',
        lista(directorio, ([p, n]) => filaP(p, n ? 'Integrante' : 'Preside'))
      )
    : '';
}
function htmlDelPlantel(cuenta, plantel, esDeSocios) {
  const renglon = vecino =>
    `<li><button class="lk" data-ir="p${vecino.id}">${nombreCompleto(vecino)}</button><span class="r">` +
    `<small class="mut">${vecino.pos}${!esDeSocios && cuenta && cuenta.k === 'empresa' && Motor.parte(A, vecino) ? ', de la familia dueña' : ''}` +
    `${estado(vecino) ? '. ' + estado(vecino) : ''}</small>${vecino.w ? ` <b>${montoEnPesos(vecino.w)}</b>` : ''}</span></li>`;
  return (
    `<h3>${esDeSocios ? 'Socios' : 'Empleados'}</h3>${esDeSocios ? '<p class="mut">Trabajan y son dueños: nadie tiene jefe.</p>' : ''}` +
    `${plantel.length ? lista(plantel, renglon) : `<p class="mut">Nadie más${cuenta && cuenta.shut ? ': cerró' : ''}.</p>`}`
  );
}
function htmlDelActa(cuenta) {
  return cuenta && (cuenta.acta || []).length
    ? desplegable(
        'acta',
        'Lo que decidió el directorio',
        lista(cuenta.acta.slice(0, 5), x => `<li><span>${x.t}</span><small class="mut">${fechaCorta(x.d)}</small></li>`)
      )
    : '';
}
function nombresDeVinculos() {
  // sin escuela en el pueblo, los chicos se conocen por la edad
  return faltaLugar(Motor.PAPEL.escuela) ? { ...Vinculos.TYPES, esc: 'De edades parecidas' } : Vinculos.TYPES;
}
function relaciones(id) {
  // qué vínculo tiene cada uno con los demás; sale de Motor.todosLosVinculos, igual que el grafo
  const tipos = nombresDeVinculos(),
    lazos = Motor.todosLosVinculos(A),
    porId = new Map(A.p.map(q => [q.id, q]));
  return tipo(id) === 'persona' ? relacionesDePersona(id, tipos, lazos, porId) : relacionesDeCasa(id, tipos, lazos, porId);
}
// muestra los primeros ocho renglones y el resto plegado
function listaRecortada(filas, renglon) {
  return (
    lista(filas.slice(0, 8), renglon) +
    (filas.length > 8 ? desplegable('rel' + filas.length, `Ver ${filas.length - 8} más`, lista(filas.slice(8), renglon)) : '')
  );
}
function relacionesDePersona(id, tipos, lazos, porId) {
  const elegida = persona(id),
    j = Motor.jefeDe(A, elegida),
    cargo = new Set(Motor.aCargoDe(A, elegida).map(q => q.id)),
    rango = otro => (otro === j ? 'Jefe o jefa' : cargo.has(otro.id) ? 'A su cargo' : 'Compañero o compañera'),
    orden = x => {
      const otro = porId.get(x[0] === elegida.id ? x[1] : x[0]);
      return otro === j ? 0 : cargo.has(otro.id) ? 1 : 2;
    };
  return (
    Object.keys(tipos)
      .map(clase => {
        let suyos = lazos.filter(x => x[2] === clase && (x[0] === elegida.id || x[1] === elegida.id));
        if (clase === 'tra') suyos.sort((x, y) => orden(x) - orden(y));
        if (clase === 'soc') suyos = suyos.filter(x => orden(x) === 2);
        return suyos.length
          ? `<h3>${tipos[clase]}</h3>${listaRecortada(suyos, x => {
              const otro = porId.get(x[0] === elegida.id ? x[1] : x[0]),
                nota =
                  clase === 'fam'
                    ? parentesco(elegida, otro)
                    : clase === 'tra'
                      ? rango(otro)
                      : clase === 'ami' || clase === 'esc'
                        ? ''
                        : x[3];
              return `<li><button class="lk" data-ir="p${otro.id}">${nombreCompleto(otro)}</button>${nota ? `<small class="mut r">${nota}</small>` : ''}</li>`;
            })}`
          : '';
      })
      .join('') || '<p class="mut">No tiene vínculos con nadie del pueblo.</p>'
  );
}
function relacionesDeCasa(id, tipos, lazos, porId) {
  const porCasa = {};
  for (const [uno, otro, clase] of lazos) {
    const x = porId.get(uno).h,
      y = porId.get(otro).h;
    if (x !== y && (x === id || y === id)) {
      const otraCasa = x === id ? y : x;
      (porCasa[otraCasa] = porCasa[otraCasa] || new Set()).add(clase);
    }
  }
  const clases = Object.keys(tipos),
    otrasCasas = Object.keys(porCasa)
      .filter(h => A.a[h])
      .sort(
        (unaCasa, otraCasa) =>
          Math.min(...[...porCasa[unaCasa]].map(k => clases.indexOf(k))) -
            Math.min(...[...porCasa[otraCasa]].map(k => clases.indexOf(k))) || porCasa[otraCasa].size - porCasa[unaCasa].size
      );
  return otrasCasas.length
    ? listaRecortada(
        otrasCasas,
        vecina =>
          `<li><button class="lk" data-ir="${vecina}">${A.a[vecina].n}</button><small class="mut r">${clases
            .filter(k => porCasa[vecina].has(k))
            .map((k, i) => (i ? iniciaEnMinuscula(tipos[k]) : tipos[k]))
            .join(', ')}</small></li>`
      )
    : '<p class="mut">No tiene vínculos con otras casas.</p>';
}
function decideCon(id, propias) {
  // separa lo que decide el lugar de lo que le pone el Estado
  const esEstado = id === 'gob' || id === 'bc',
    ley = esEstado ? [] : propias.filter(([l]) => l.a === 'gob' || l.a === 'bc'),
    suyo = propias.filter(x => !ley.includes(x)),
    quien = tipo(id) === 'hogar' ? 'esta casa' : 'este lugar';
  const criterio = criHtml(id),
    loPropio = suyo.length ? htmlDeLoQueDecide(esEstado, quien, suyo) : '';
  return `${criterio}${loPropio}${ley.length ? htmlDeLoQuePoneElEstado(esEstado, quien, ley) : ''}`;
}
function htmlDeLoQueDecide(esEstado, quien, suyo) {
  const explica = esEstado
    ? 'Con estos números gobierna. Lo que muevas acá llega a todo el pueblo.'
    : `Con estos números decide ${quien} todos los días. Tocá uno para ver qué significa. Si lo movés, cambia solo acá.`;
  return `<p class="mut">${explica}</p>${porTema(suyo)}`;
}
function htmlDeLoQuePoneElEstado(esEstado, quien, ley) {
  return desplegable(
    'leyes_' + (esEstado ? '' : 'q'),
    'Lo que le pone el Estado',
    `<p class="mut">${mayus(quien)} no lo decide. Si lo movés acá, es una excepción para ${quien}.</p>${ley.map(x => htmlDePalanca(...x)).join('')}`
  );
}
function fichaHtml(id) {
  if (faltaLugar(id)) return fichaDeLoQueNoHay(id);
  const queEs = tipo(id),
    cuenta = A.a[id],
    elegida = queEs === 'persona' && persona(id),
    bajada = bajadaDeFicha(queEs, elegida, cuenta),
    descripcion = descripcionDeFicha(id, queEs, elegida),
    afuera = id === 'bc' && A.border !== 'pais' ? ' No está en el pueblo: depende de la Nación.' : '';
  const conCuentas = ['empresa', 'banco', 'hogar', 'gob', 'bc', 'iglesia', 'ext'].includes(queEs),
    reglas = reglasDeFicha(id, queEs, conCuentas);
  const viva = !(cuenta && cuenta.shut),
    botones = botonesDeFicha(id, queEs);
  return (
    `<div class="cab"><div><p class="mut">${QUE[queEs] || ''}${bajada ? ', ' + bajada : ''}</p><h2>${NAME(id)}</h2></div>` +
    `<button data-cerrar aria-label="Cerrar">✕</button></div>` +
    seccionDeFicha('Resumen', htmlDelResumen(id, queEs, descripcion, afuera, botones)) +
    seccionDeFicha('Cómo es', queEs === 'persona' ? huecoVivo('quien') : '') +
    seccionDeFicha('Hablarle', oyente(id) ? huecoVivo('hab') : '') +
    seccionDeFicha('Qué hacer', huecoVivo('acc')) +
    seccionDeFicha('Despensa', queEs === 'hogar' ? huecoVivo('alac') : '') +
    seccionDeRelaciones(queEs, elegida, conCuentas) +
    seccionDeFicha('Cuentas', conCuentas ? htmlDeCuentas(queEs, viva) : '') +
    (conCuentas
      ? seccionDeFicha('Cómo decide', reglas.length ? decideCon(id, reglas) : '')
      : seccionDeFicha(
          'Qué influye',
          reglas.length
            ? `<p class="mut">Estos números cambian lo que pasa acá. Tocá uno para ver qué hace y moverlo.</p>${porTema(reglas)}`
            : ''
        ))
  );
}
function seccionDeFicha(titulo, ...trozos) {
  return trozos.some(Boolean) ? `<section data-t="${titulo}">${trozos.join('')}</section>` : '';
}
function bajadaDeFicha(queEs, elegida, cuenta) {
  return elegida
    ? elegida.fijo
      ? elegida.pos
      : `${elegida.age} años`
    : queEs === 'hogar'
      ? `${cuenta.np} ${cuenta.np > 1 ? 'personas' : 'persona'}`
      : '';
}
function descripcionDeFicha(id, queEs, elegida) {
  return (
    DESC[elegida && elegida.fijo ? elegida.h : id] ||
    {
      terreno: 'Acá todavía no hay nada. Se puede construir.',
      finde: 'Se usa los fines de semana. El resto del tiempo está vacía.',
      obra: 'Se paga por mes, mientras avanza.',
      vacia: 'No vive nadie. Puede venir una familia de afuera o mudarse alguien del pueblo.',
      vaca: 'Parte del rodeo del pueblo: carne, leche y cuero.',
      lote: 'Una de las catorce partes en que se divide el campo.'
    }[queEs] ||
    ''
  );
}
// los números que mueven este lugar: los propios si tiene cuentas, y si no, los que influyen en él
function reglasDeFicha(id, queEs, conCuentas) {
  const claves =
    {
      calle: 'obp s_cho',
      inst: 'cie car s_ava s_dif',
      bolsa: 's_mom s_exp ied',
      esc: 'car s_apr',
      hosp: 'car s_enf s_trt',
      comi: 'car sob s_rob',
      puerto: 'aut ara ret tur wal wex',
      aero: 'aut ara ret tur wal wex',
      lote: (queEs === 'lote' || queEs === 'vaca') && rodeoDe(loteDe(id)) === 'estan' ? 'cam tie wal s_ret cli' : 'pro tie wal s_ret cli',
      plaza: 'mpc expe par cli s_cgo s_caj lle env s_nac s_mor'
    }[queEs === 'vaca' ? 'lote' : queEs] || '';
  return conCuentas
    ? suyas(id)
    : claves
        .split(' ')
        .filter(Boolean)
        .map(k => [REGLA_POR_ID[k]]);
}
function botonesDeFicha(id, queEs) {
  return [
    ...actosPosibles(id)
      .filter(a => a.ir)
      .map(a => ['p', a.ir, a.l]),
    queEs === 'empresa' && id === 'super' && ['p', 'gond', 'Ver la góndola'],
    A.lib[id] && ['conta', id, 'Ver sus libros y costos'],
    queEs === 'bolsa' && ['p', 'bolsa', 'Ver precios y operaciones'],
    queEs === 'inst' && ['p', 'cie', 'Ver los avances'],
    id === 'igl' && ['p', 'comunidad', 'Comparar la comunidad con el resto'],
    (queEs === 'banco' || id === 'gob') && ['p', 'cap', 'Capitales, deuda y tierras'],
    ...(queEs === 'plaza'
      ? [
          ['gente', 'Personas y casas'],
          ['dos', 'Dos mundos'],
          ['prop', 'Propiedad'],
          ['evol', 'Evolución'],
          ['exps', 'Experimentos'],
          ['oficios', 'Oficios y sueldos'],
          ['gond', 'Góndola'],
          ['balanza', 'Balanza comercial']
        ].map(x => ['p', ...x])
      : [])
  ].filter(Boolean);
}
function htmlDelResumen(id, queEs, descripcion, afuera, botones) {
  return (
    `${descripcion ? `<p class="mut">${descripcion}${afuera}</p>` : ''}${queEs === 'persona' ? huecoVivo('sig') : ''}` +
    `${queEs !== 'persona' && Interior.tiene(id) ? huecoVivo('entra') : ''}${huecoVivo('dijo')}${huecoVivo('kpi')}${huecoVivo('dat')}` +
    `${botones.length ? `<div class="acts arr">${botones.map(([k, v, n]) => `<button data-${k}="${v}">${n}</button>`).join('')}</div>` : ''}`
  );
}
function seccionDeRelaciones(queEs, elegida, conCuentas) {
  return seccionDeFicha(
    'Relaciones',
    queEs === 'hogar'
      ? `<h3>Quiénes viven acá</h3>${huecoVivo('gente')}<h3>Con otras casas</h3>${huecoVivo('lazos')}`
      : queEs === 'persona'
        ? `${huecoVivo('sue')}${huecoVivo('lazos')}<div class="act"><button data-nodo="${elegida.id}">Ver el grafo</button></div>`
        : ['empresa', 'banco', 'gob', 'bc', 'iglesia', 'esc', 'hosp', 'comi', 'censo', 'inst'].includes(queEs)
          ? huecoVivo('manda')
          : '',
    conCuentas ? `<h3>Con quién movió más plata</h3>${huecoVivo('conq')}` : ''
  );
}
function htmlDeCuentas(queEs, viva) {
  return (
    desplegable('entro', 'Entró el mes pasado', huecoVivo('entro')) +
    desplegable('salio', 'Salió el mes pasado', huecoVivo('salio')) +
    desplegable('tx', 'Últimas transacciones', huecoVivo('tx')) +
    (queEs === 'hogar' ? desplegable('tiene', 'Empresas, casas y tierra que tiene', huecoVivo('tiene')) : '') +
    (['hogar', 'empresa', 'banco'].includes(queEs) && viva ? desplegable('sabe', 'Lo que sabe y con qué decide', huecoVivo('sabe')) : '')
  );
}
let dibujado = '';
function dibujaFicha(arriba) {
  // dibuja la ficha entera: un lugar del mapa o un panel
  const ficha = $('ficha'),
    abierto = interfaz.panel && PANEL[interfaz.panel],
    visible = (!interfaz.ini || interfaz.panel === 'partida') && !!(abierto || interfaz.sel);
  document.body.classList.toggle('conf', visible);
  document.body.classList.toggle('ancha', !!(abierto && abierto.w));
  ficha.hidden = !visible;
  $('red').hidden = interfaz.panel !== 'red';
  document.querySelectorAll('[data-p]').forEach(boton => {
    if (boton.closest('header, #nav')) boton.setAttribute('aria-pressed', boton.dataset.p === interfaz.panel);
  });
  const chico = innerWidth < 760,
    ancho = visible ? ficha.offsetWidth : 0;
  Pueblo.inset = chico ? [0, visible ? ficha.offsetHeight : 0] : [ancho, 0];
  document.documentElement.style.setProperty('--fw', (chico ? 0 : ancho) + 'px');
  if (!visible) {
    escribeSiCambia(ficha, '');
    refrescaPantalla();
    return;
  }
  dibujado = (interfaz.panel || '') + '|' + interfaz.sel;
  const y = arriba ? 0 : ficha.scrollTop;
  ficha._h = null;
  ficha.innerHTML = abierto
    ? `<div class="cab"><h2>${abierto.t}</h2><button data-cerrar aria-label="Cerrar">✕</button></div>${abierto.html()}`
    : fichaHtml(interfaz.sel);
  enSolapas(ficha, abierto ? interfaz.panel : tipo(interfaz.sel), abierto && PEST[interfaz.panel]);
  ficha.querySelectorAll('details[data-o]').forEach(d => {
    if (interfaz.open.includes(d.dataset.o)) d.open = true;
  });
  refrescaPantalla();
  if (abierto && abierto.listo) abierto.listo();
  ficha.scrollTop = y;
}
function partes() {
  // solo lo que está a la vista y cambió, sin tocar lo que tenga el foco
  const abierto = interfaz.panel && PANEL[interfaz.panel],
    ficha = $('ficha');
  ficha.querySelectorAll('[data-d]').forEach(hueco => {
    const desplegado = hueco.closest('details');
    if ((desplegado && !desplegado.open) || hueco.closest('section[hidden]')) return;
    if (hueco._h !== undefined && hueco.contains(document.activeElement) && document.activeElement !== hueco && hueco.dataset.d !== 'kpi')
      return;
    const texto = abierto ? abierto.din[hueco.dataset.d]() : FICHA[hueco.dataset.d](interfaz.sel);
    if (graficoApuntado && hueco.querySelector(`[data-k="${graficoApuntado.key}"]`)) return;
    escribeSiCambia(hueco, texto);
  });
  ponerReglas();
  llenaIA();
}
function refrescaPantalla() {
  if (interfaz.sel && !interfaz.panel && !tipo(interfaz.sel)) {
    interfaz.sel = null;
  }
  if (interfaz.sel && /^p\d/.test(interfaz.sel) && !persona(interfaz.sel)) {
    interfaz.sel = null;
    if (!interfaz.panel) {
      aviso('Esa persona ya no está en el pueblo.');
      dibujaFicha();
      return;
    }
  }
  if (!$('ficha').hidden) partes();
  bandeja();
  const hoy = Motor.calW(A, A.day),
    fiestas = Motor.fiestaDe(A.day)
      .map(k => Motor.FIESTAS[k].n)
      .filter(n => n !== hoy.fer);
  escribeSiCambia($('fecha'), textoDeFecha(hoy, fiestas));
  const corridas = Object.values(A.runs || {});
  $('alerta').hidden = !corridas.length;
  escribeSiCambia($('alerta'), corridas.map(botonDeCorrida).join(''));
}
function textoDeFecha(hoy, fiestas) {
  const fecha = fechaCompleta(A.day).replace(/^\S+ /, ''),
    hora =
      interfaz.play || reloj < 24 ? `${Math.floor(Pueblo.hora)}:${String(Math.floor((Pueblo.hora % 1) * 6) * 10).padStart(2, '0')}` : '',
    diaDeSemana = Motor.DIA[hoy.wd] + (hoy.fer ? ', feriado: ' + hoy.fer : '') + (fiestas.length ? ', ' + fiestas.join(' y ') : ''),
    recuerdo = hoy.rec && iniciaEnMinuscula(hoy.rec);
  return `${fecha}<small>${[hora, diaDeSemana, recuerdo].filter(Boolean).join(', ')}</small>`;
}
function botonDeCorrida(corrida) {
  const destino = corrida.k === 'banco' ? corrida.b : corrida.k === 'dolar' ? 'bc' : corrida.k === 'super' ? 'super' : 'plaza';
  return (
    `<button data-ir="${destino}"><b>${Motor.CORRIDAS[corrida.k][0]}</b> ${Object.keys(corrida.l).length} de ${corrida.tot} hogares` +
    `${Motor.BANKS.some(b => A.a[b].seco) && corrida.k === 'banco' ? '. No quedan billetes' : ''}</button>`
  );
}
let quita = 0;
function aviso(texto, segundos = 5) {
  const cartel = $('aviso');
  cartel.textContent = texto;
  cartel.hidden = false;
  clearTimeout(quita);
  quita = setTimeout(() => {
    cartel.hidden = true;
  }, segundos * 1000);
}

// ───── elegir y actuar ─────
function sigueA(numero) {
  Pueblo.sigue = numero;
  acompana.v = 'afuera';
  if (interfaz.modo === 'libre' && !interfaz.play) ponEnMarcha(true);
} // la cámara se pone detrás de esa persona y va con ella, también adentro
function abrir(id, act) {
  // un lugar, una persona, un lote, una vaca
  if (!id || !tipo(id)) {
    interfaz.sel = null;
    interfaz.panel = null;
    Pueblo.sel = null;
    dibujaFicha();
    return;
  }
  if (id === 'ext') id = 'puerto';
  interfaz.sel = id;
  interfaz.panel = null;
  if (act) {
    interfaz.tb[tipo(id)] = 'Qué hacer';
    if (act !== true) pedidosEscritos[id] = { txt: act };
  }
  Pueblo.sel = id;
  if (/^p\d/.test(id)) {
    interfaz.per = +id.slice(1);
    if (!interfaz.ini) sigueA(interfaz.per);
  }
  dibujaFicha(true);
  Pueblo.look(id);
}
function entrar(id) {
  if (!Interior.entrar(id)) return false;
  if (interfaz.modo === 'libre' && !interfaz.play) ponEnMarcha(true);
  return true;
}
function enCasa(id) {
  // al entrar o salir de una casa
  const puerta = $('puerta');
  puerta.hidden = !id;
  Pueblo.oculto = !!id;
  $('tip').hidden = true;
  document.body.classList.toggle('dentro', !!id);
  if (id) {
    puerta.firstElementChild.textContent = NAME(id);
    puerta.children[1].textContent = '';
  }
}
function textoDePresentes(cuantos, esEdificio, trabajando) {
  const hay = cuantos === 1 ? 'Hay una persona' : `Hay ${cuantos} personas`;
  if (!esEdificio) return `${hay} en casa`;
  const enQue =
    trabajando && trabajando < cuantos
      ? `, ${trabajando} trabajando`
      : trabajando
        ? cuantos === 1
          ? ', trabajando'
          : ', todas trabajando'
        : '';
  return `${hay}${enQue}`;
}
function acompana() {
  // si se sigue a alguien, se entra con esa persona a donde vaya y se sale con ella
  const casaAbierta = Interior.casa;
  if (casaAbierta) {
    const esEdificio = Interior.esEd(casaAbierta),
      presentes = esEdificio ? Pueblo.en(casaAbierta) : Pueblo.dentro(casaAbierta),
      cuantos = presentes.length,
      trabajando = esEdificio ? presentes.filter(p => p.job && Motor.place(p) === casaAbierta).length : 0,
      texto = cuantos ? textoDePresentes(cuantos, esEdificio, trabajando) : 'Ahora no hay nadie',
      cartel = $('puerta').children[1];
    if (interfaz.ini) {
      cartel.textContent = 'En adoración al Santísimo';
      return;
    }
    if (cartel.textContent !== texto) cartel.textContent = texto;
  }
  const seguida = Pueblo.sigue || (casaAbierta && acompana.s);
  if (!seguida) {
    acompana.s = null;
    return;
  }
  const donde = Pueblo.que(seguida),
    vecino = donde && A.p.find(p => p.id === seguida);
  if (!vecino || donde.away) {
    acompana.s = null;
    return;
  }
  const adentroDe = !donde.to && Interior.tiene(donde.at) ? donde.at : '';
  if (adentroDe && casaAbierta !== adentroDe && acompana.v !== adentroDe) {
    acompana.s = seguida;
    Interior.entrar(adentroDe);
    Pueblo.sigue = seguida;
    dibujaFicha();
  } else if (!adentroDe && casaAbierta && acompana.s === seguida) {
    Interior.salir();
    Pueblo.sigue = seguida;
    dibujaFicha();
  }
  acompana.v = adentroDe || 'afuera';
}
function panel(cual) {
  if (cual === 'exps' && interfaz.modo !== 'exp') {
    modo('exp');
    return;
  }
  if (cual === 'exps' && interfaz.panel !== cual && interfaz.x.paso === 'ver') interfaz.x.paso = 'armar';
  interfaz.panel = interfaz.panel === cual ? null : cual;
  if (cual === 'red') interfaz.gt = 'g';
  else if (cual === 'gente' && interfaz.gt === 'g') interfaz.gt = 'p';
  dibujaFicha(true);
  if (interfaz.panel) $('ficha').focus({ preventScroll: true });
}

// ───── menú sobre el mapa ─────
let menuDe = null;
function menu(id, x, y) {
  const cartel = $('menu');
  if (interfaz.ini || !id || !tipo(id)) {
    cierra();
    return;
  }
  menuDe = id;
  Pueblo.sel = id;
  menuDib();
  cartel.hidden = false;
  const W = $('mapa');
  cartel.style.left = Math.max(6, Math.min(x, W.clientWidth - cartel.offsetWidth - 6)) + 'px';
  cartel.style.top = Math.max(6, Math.min(y, W.clientHeight - cartel.offsetHeight - 6)) + 'px';
  cartel.querySelector('button').focus({ preventScroll: true });
  $('tip').hidden = true;
}
function menuDib() {
  // mirar, entrar o escribir qué se quiere que pase
  const id = menuDe,
    casa = Interior.tiene(id);
  $('menu').innerHTML =
    `<p>${NAME(id)}</p>${casa ? `<button role="menuitem" data-entra="${casa}">Ver por dentro</button>` : ''}<button role="menuitem" data-m="">Ver su ficha</button><button role="menuitem" data-m="haz">Escribir qué hacer</button>`;
}
function cierra(foco) {
  if ($('menu').hidden) return;
  $('menu').hidden = true;
  menuDe = null;
  Pueblo.sel = interfaz.sel;
  if (foco) $('c3').focus();
}
function textoDeLote(id) {
  const quienTrabaja = faltaLugar(rodeoDe(loteDe(id)))
      ? 'No lo trabaja nadie'
      : `Lo trabaja la ${rodeoDe(loteDe(id)) === 'estan' ? 'estancia' : 'cooperativa'}`,
    deQuienEs = A.land.o[loteDe(id)] === 'gob' ? 'del Estado' : 'de ' + A.a[A.land.o[loteDe(id)]].n;
  return `${quienTrabaja}. La tierra es ${deQuienEs}`;
}
function tip(id, x, y, ancho) {
  // qué hay debajo del mouse
  const cartel = $('tip');
  if (!id || !$('menu').hidden || !tipo(id)) {
    cartel.hidden = true;
    return;
  }
  const queEs = tipo(id),
    cuenta = A.a[id];
  let texto = '';
  if (interfaz.ini) texto = 'Tocá para entrar';
  else if (queEs === 'auto') texto = `${dueAuto(id)}`;
  else if (queEs === 'persona') {
    const vecino = persona(id);
    texto = vecino.job
      ? `${vecino.pos}, ${dondeTrabaja(vecino)}. ${vecino.job === 'igl' ? 'No cobra sueldo' : `Gana ${montoEnPesos(vecino.w)}`}`
      : vecino.pos;
  } else if (queEs === 'lote') texto = textoDeLote(id);
  else if (queEs === 'hogar') texto = `${cuenta.np} ${cuenta.np > 1 ? 'personas' : 'persona'}. Ingreso: ${montoEnPesos(cuenta.y)} por mes`;
  else if (queEs === 'empresa') texto = `Trabajan ${Motor.empleadosDe(A, id).length}. Resultado del mes: ${montoEnPesos(cuenta.prof)}`;
  else if (queEs === 'vaca') texto = `Vale ${montoEnPesos(Motor.precioPorCabeza(A))}`;
  else {
    const cuantos = A.p.filter(p => p.job && Motor.place(p) === id).length;
    texto = cuantos ? `Trabajan ${cuantos}` : QUE[queEs] || '';
  }
  cartel.innerHTML = `<b>${NAME(id)}${queEs === 'persona' && !persona(id).fijo ? ', ' + persona(id).age : ''}</b>${texto}${interfaz.ini ? '' : '<small>Tocá para ver su tablero. Clic derecho para hacer algo.</small>'}`;
  cartel.hidden = false;
  cartel.style.left = Math.max(6, Math.min(ancho - cartel.offsetWidth - 6, x + 14)) + 'px';
  cartel.style.top = (y > 110 ? y - cartel.offsetHeight - 12 : y + 20) + 'px';
}

// ───── confirmación dentro de la ficha ─────
let onYes = null;
function noAsk() {
  document.querySelectorAll('.ask').forEach(e => e.remove());
  onYes = null;
}
function ask(from, text, yes, alAceptar) {
  noAsk();
  onYes = alAceptar;
  const cartel = document.createElement('div');
  cartel.className = 'ask';
  cartel.setAttribute('role', 'alertdialog');
  cartel.setAttribute('aria-label', yes);
  cartel.innerHTML = `<p>${text}</p><div class="act"><button class="pri" data-yes>${yes}</button><button data-no>Cancelar</button></div>`;
  from.after(cartel);
  cartel.querySelector('[data-no]').focus();
  cartel.scrollIntoView({ block: 'nearest' });
}

// ───── interacción ─────
// ───── un lugar que este pueblo no tiene ─────
const NO_HAY = 'En este pueblo no hay.';
const ES_DEL_ESTADO = ['escuela', 'hospital', 'comisaria', 'instituto'];

function faltaLugar(id) {
  if (typeof id !== 'string') return false;
  return Boolean((A.a[id] && A.a[id].nunca) || Motor.sinLugar(A, id));
}

function hayEnBarrio(id) {
  // aunque falte el del centro, puede haber un negocio de barrio de ese rubro
  if (!A.a[id]) return false;
  return Motor.delRubro(A, Motor.rubro(id)).some(negocio => negocio !== id && !A.a[negocio].shut);
}

function sinEseLugar(id) {
  // lo que dice la ficha de un lugar que no hay; '' si el lugar está
  if (!faltaLugar(id)) return '';
  if (hayEnBarrio(id)) return 'En el centro de este pueblo no hay, pero hay en los barrios.';
  const papel = Motor.papelDe(id);
  if (papel === 'inmobiliaria') return `${NO_HAY} Nadie alquila: cada familia es dueña de su casa y las vacías quedan para el Estado.`;
  if (Motor.TRAE.has(papel))
    return `${NO_HAY} Lo que vendería se trae de afuera, en dólares y con flete, y entra solo lo que se puede pagar.`;
  if (ES_DEL_ESTADO.includes(papel)) return `${NO_HAY} El Estado no toma a nadie para eso.`;
  return `${NO_HAY} Ese servicio no se consigue, y la plata queda en manos de quien iba a gastarla.`;
}

function fichaDeLoQueNoHay(id) {
  // sin números, ni a quién hablarle, ni nada que hacer
  const cerrar = '<button data-cerrar aria-label="Cerrar">✕</button>';
  const cabecera = `<div class="cab"><div><p class="mut">${QUE[tipo(id)] || ''}</p><h2>${NAME(id)}</h2></div>${cerrar}</div>`;
  return `${cabecera}<section data-t="Resumen"><p class="mut">${sinEseLugar(id)}</p></section>`;
}
const nombres = () => {
  const todos = [
    ['plaza', 'Todo el pueblo'],
    ['calle', 'Las calles'],
    ...Object.keys(Pueblo.LABEL)
      .filter(k => tipo(k) && k !== 'plaza' && k !== 'ext')
      .map(k => [k, Pueblo.LABEL[k]]),
    ...Motor.hogaresHabitados(A).map(h => [h, A.a[h].n]),
    ...A.p.map(p => ['p' + p.id, p.fijo ? nombreCompleto(p) : `${nombreCompleto(p)}, ${p.age}`]),
    ...Motor.QUIEN_TRABAJA_EL_LOTE.map((e, i) => ['lote' + i, `Lote ${i + 1}, ${Pueblo.lotUse(i)}`])
  ];
  return todos;
};
$('q').onfocus = () => {
  $('ql').innerHTML = nombres()
    .map(([, n]) => `<option value="${n}">`)
    .join('');
};
$('q').onchange = evento => {
  const texto = evento.target.value.trim().toLowerCase();
  if (!texto) return;
  const todos = nombres(),
    x = todos.find(n => n[1].toLowerCase() === texto) || todos.find(n => n[1].toLowerCase().includes(texto));
  if (x) {
    cajon(false);
    abrir(x[0]);
    evento.target.value = '';
    $('ficha').focus({ preventScroll: true });
  } else aviso('No encontré a nadie con ese nombre.');
};
$('ficha').addEventListener('input', evento => {
  const campo = evento.target;
  if (campo.id === 'iapro') {
    interfaz.x.txt = campo.value;
    const boton = $('ficha').querySelector('[data-xgo]');
    if (boton) boton.disabled = !listoX() || campo.value.trim() !== interfaz.x.lee.txt;
    return;
  }
  if (campo.id === 'ialey') {
    estadoIA.txt = campo.value;
    return;
  }
  if (campo.id === 'iaord') {
    estadoIA.ord[interfaz.sel] = campo.value;
    return;
  }
  if (campo.id === 'iahaz') {
    pedidosEscritos[interfaz.sel] = { ...pedidosEscritos[interfaz.sel], txt: campo.value };
    return;
  }
  if (campo.id === 'gf') {
    interfaz.gf = campo.value;
    partes();
    return;
  }
  if (!campo.dataset.l) return;
  const regla = REGLA_POR_ID[campo.dataset.l],
    caja = campo.closest('.lev'),
    selector = caja.querySelector('[data-sc]'),
    donde = campo.dataset.w || (selector && selector.value) || '',
    valor = regla.u === 'on' ? +campo.checked : +campo.value;
  cambio(
    `${regla.l}: ${textoDelValor(regla, valor)}${donde ? ', ' + NAME(donde) : ''}`,
    donde && A.a[donde] ? donde : A.a[regla.a] ? regla.a : interfaz.sel || 'plaza',
    regla.id + donde,
    () => {
      Motor.ponRegla(A, regla.id, valor, donde);
    }
  );
  caja.querySelector('output').textContent = textoDelValor(regla, valor);
  caja.classList.toggle('mod', valor !== valorDePartida(regla.id));
  ponerReglas();
});
$('ficha').addEventListener('change', evento => {
  const campo = evento.target;
  if (campo.dataset.aj) {
    const clave = campo.dataset.aj,
      nombre = clave[0] === 'g' && !isNaN(clave.slice(1)) ? Motor.PRODUCTOS_DEL_PUEBLO[+clave.slice(1)].n : NAME(clave),
      valor = +campo.value;
    cambio(
      `${nombre} ajusta por ${valor ? (valor === 50 ? 'precio y cantidad' : 'precio') : 'cantidad'}`,
      A.a[clave] ? clave : 'super',
      'aj' + clave,
      () => {
        Motor.ponAjuste(A, clave, valor);
      }
    );
    campo.blur();
    partes();
  } else if (campo.dataset.sc) ponerReglas();
  else if (campo.id === 'al') armaDestinatarios();
  else if (campo.id === 'lt') armaFormularioDeLey();
  else if (campo.id === 'lg') armaFormularioDeLey(1);
  else if (campo.id === 'rq') {
    interfaz.per = +campo.value || null;
    partes();
  } else if (campo.dataset.ui) {
    const clave = campo.dataset.ui;
    interfaz[clave] = campo.value;
    if (clave === 'dq') interfaz.dm = '';
    if (clave === 'dt') interfaz.dv = '';
    campo.blur();
    if (clave === 'emp') dibujaFicha(true);
    else partes();
  } else if (campo.id === 'cs') {
    interfaz.sort = campo.value;
    partes();
  }
});
$('ficha').addEventListener(
  'toggle',
  evento => {
    const clave = evento.target.dataset && evento.target.dataset.o;
    if (!clave) return;
    interfaz.open = interfaz.open.filter(x => x !== clave).concat(evento.target.open ? [clave] : []);
    if (evento.target.open) partes();
  },
  true
);
$('ficha').addEventListener('submit', evento => {
  evento.preventDefault();
  if ('cxTope' in evento.target.dataset) {
    tocaCX('tope:' + evento.target.querySelector('input').value).catch(() => aviso('El servidor del juego no contestó.'));
    return;
  }
  if (evento.target.dataset.ia) {
    mandaIA(evento.target);
    return;
  }
  if (evento.target.dataset.quien) {
    guardaQuien(evento.target);
    return;
  }
  if (evento.target.dataset.cultura) {
    guardaCultura(evento.target);
    return;
  }
});
document.addEventListener('click', evento => {
  const boton = evento.target.closest('button');
  if (!evento.target.closest('#menu')) cierra();
  if (!evento.target.closest('#nav, #masb') || (boton && boton.closest('#nav') && boton.dataset.do !== 'nuevo')) cajon(false);
  if (!boton) return;
  const datos = boton.dataset;
  if (tocaP(datos) || tocaRepe(datos) || tocaX(datos, boton) || tocaMundo(datos)) return;
  atiendeBoton(boton, datos);
});
function atiendeBoton(boton, datos) {
  if ('m' in datos && boton.closest('#menu')) eligeEnElMenu(datos);
  else if ('yes' in datos) confirmaLaPregunta();
  else if ('no' in datos) noAsk();
  else if ('cerrar' in datos) cierraLaFicha();
  else if (datos.hz) tocaHacer(datos.hz);
  else if (datos.abre) abrir(datos.abre, datos.act);
  else if (datos.ir) abrir(datos.ir);
  else if (datos.modo) modo(datos.modo);
  else if (datos.p) panel(datos.p);
  else if (datos.vs) contra(datos.vs);
  else if (datos.rel) alternaVinculo(boton, datos.rel);
  else if ('nodo' in datos) {
    interfaz.per = +datos.nodo || null;
    interfaz.panel = 'red';
    dibujaFicha(true);
  } else if (datos.entra) {
    cierra();
    if (Interior.casa === datos.entra) Interior.salir();
    else entrar(datos.entra);
    dibujaFicha();
  } else if ('sale' in datos) {
    Interior.salir();
    dibujaFicha();
  } else if (datos.sigue) alternaSeguimiento(boton, datos.sigue);
  else if (datos.tb) eligeSolapa(datos.tb);
  else if (datos.set) eligeOpcion(boton, datos.set);
  else if (datos.ajt) ajustaTodos(boton, datos.ajt);
  else if (datos.dm) eligeDetalle(boton, datos.dm);
  else if (datos.dq) {
    interfaz.dq = datos.dq;
    interfaz.dm = interfaz.dv;
    interfaz.panel = 'dos';
    dibujaFicha(true);
  } else if (datos.conta) {
    interfaz.emp = datos.conta;
    interfaz.panel = null;
    panel('conta');
  } else if (datos.reg) cambiaPropiedad(datos.reg);
  else if (datos.del) vuelveALaReglaGeneral(boton, datos);
  else if (datos.law) sancionaLey(boton, datos.law);
  else if (datos.cx) {
    tocaCX(datos.cx).catch(() => aviso('El servidor del juego no contestó.'));
  } else if (datos.cada) {
    interfaz.cada = +datos.cada;
    dibujaFicha();
  } else if (datos.iax) tocaIA(datos);
  else if (datos.rep) derogaLey(boton, datos.rep);
  else if (datos.com) cambiaLaComunidad(datos.com);
  else if (datos.of) mueveGenteDeOficio(datos.of);
  else if (datos.can) cambiaCanastaDelVecino(datos);
  else if (datos.au) {
    A.auto.splice(+datos.au, 1);
    boton.blur();
    partes();
  } else if (datos.do === 'base') vuelveALasReglasIniciales();
  else if (datos.do === 'nuevo') preguntaSiEmpiezaDeNuevo(boton);
  else if (datos.do === 'auto') agregaAutomatismo(boton);
  else if (datos.do === 'csv') copiaElHistorial();
  else if (datos.mas) adelantar(+datos.mas);
}
function vuelveALasReglasIniciales() {
  cambio('Vuelta a las reglas iniciales', 'plaza', 'base', reglasDelPunto);
  aviso('Volvieron las reglas iniciales.');
  dibujaFicha();
}
function preguntaSiEmpiezaDeNuevo(boton) {
  ask(boton, 'Empieza otro pueblo, en el día de hoy. Los experimentos quedan guardados.', 'Empezar de nuevo', () => reset());
}
function eligeEnElMenu(datos) {
  const id = menuDe;
  cierra();
  abrir(id, datos.m ? true : null);
  if (datos.m && $('iahaz')) $('iahaz').focus({ preventScroll: true });
}
function confirmaLaPregunta() {
  const aceptado = onYes;
  noAsk();
  aceptado();
  dibujaFicha(true);
}
function cierraLaFicha() {
  if (interfaz.panel && interfaz.sel && interfaz.panel !== 'canasta') {
    interfaz.panel = null;
    dibujaFicha(true);
  } else abrir(null);
  $('c3').focus({ preventScroll: true });
}
function alternaVinculo(boton, clave) {
  interfaz.rel = interfaz.rel.includes(clave) ? interfaz.rel.filter(x => x !== clave) : [...interfaz.rel, clave];
  boton.blur();
  partes();
  const otroBoton = document.querySelector(`[data-rel="${clave}"]`);
  if (otroBoton) otroBoton.focus();
}
function alternaSeguimiento(boton, seguida) {
  const numero = +seguida;
  if (Pueblo.sigue === numero) Pueblo.sigue = null;
  else sigueA(numero);
  boton.blur();
  partes();
  const z = $('ficha').querySelector('[data-sigue]');
  if (z) z.focus({ preventScroll: true });
}
function eligeSolapa(solapa) {
  const i = solapa.indexOf(':');
  interfaz.tb[solapa.slice(0, i)] = solapa.slice(i + 1);
  dibujaFicha(true);
  const elegido = $('ficha').querySelector('.tabs [aria-pressed=true]');
  if (elegido) elegido.focus({ preventScroll: true });
}
function eligeOpcion(boton, opcion) {
  const [clave, valor] = opcion.split(':');
  interfaz[clave] = valor;
  if (clave === 'gt') {
    interfaz.gf = '';
    interfaz.panel = valor === 'g' ? 'red' : 'gente';
  }
  if (clave === 'cu') {
    boton.blur();
    partes();
  } else dibujaFicha(clave !== 'ct');
  const mismoBoton = $('ficha').querySelector(`[data-set="${opcion}"]`);
  if (mismoBoton) mismoBoton.focus({ preventScroll: true });
}
function ajustaTodos(boton, ajuste) {
  const [clave, valor] = ajuste.split(':');
  cambio(
    `${clave === 'g' ? 'Productos' : 'Servicios'}: ajustan por ${+valor ? (+valor === 50 ? 'precio y cantidad' : 'precio') : 'cantidad'}`,
    'super',
    'ajt' + clave,
    () => {
      for (const x of clave === 'g' ? Motor.AJUSTES_POSIBLES.goods().map(g => g[0]) : Motor.AJUSTES_POSIBLES.serv())
        Motor.ponAjuste(A, x, +valor);
    }
  );
  aviso('Listo.');
  boton.blur();
  partes();
}
function eligeDetalle(boton, detalle) {
  interfaz.dm = detalle;
  boton.blur();
  partes();
  const mismoBoton = $('ficha').querySelector(`[data-dm="${detalle}"]`);
  if (mismoBoton) mismoBoton.focus({ preventScroll: true });
}
function cambiaPropiedad(regimen) {
  if (regimen === A.pro.reg) {
    aviso('Ya es la regla de hoy.');
    return;
  }
  const indemniza = +$('ppc').value,
    formaPago = $('pho').value,
    resultado = cambio('Propiedad: ' + iniciaEnMinuscula(Motor.REG[regimen][0]), 'plaza', 'reg', () =>
      Motor.cambiaElRegimen(A, regimen, indemniza, formaPago)
    );
  aviso(resultado === false ? 'Ahora no se puede.' : resultado);
  dibujaFicha();
}
function vuelveALaReglaGeneral(boton, datos) {
  cambio(
    `${REGLA_POR_ID[datos.del].l}: ${NAME(datos.w)} vuelve a la regla general`,
    A.a[datos.w] ? datos.w : 'plaza',
    datos.del + datos.w,
    () => {
      Motor.ponRegla(A, datos.del, null, datos.w);
    }
  );
  boton.blur();
  ponerReglas();
}
function sancionaLey(boton, pedida) {
  const esNueva = pedida === 'new',
    tipoLey = esNueva ? $('lt').value : 'rule',
    blanco = esNueva ? (isNaN(+$('lg').value) ? $('lg').value : +$('lg').value) : pedida,
    resultado = cambio('Ley nueva', typeof blanco === 'number' ? 'super' : 'gob', 'ley' + tipoLey + blanco, () => {
      const ley = Motor.sancionaUnaLey(A, tipoLey, blanco, esNueva ? +$('lv').value / (tipoLey === 'open' ? 1 : Motor.PESO) : 1);
      if (!ley) return false;
    });
  if (resultado === false) aviso('No se puede: revisá el valor. El máximo no puede quedar por debajo del mínimo.');
  else {
    const titulo = 'Ley: ' + Motor.nombreDeLey(A.laws.at(-1));
    separados.antes.n = A.marks.at(-1).t = titulo;
    aviso(resultado);
  }
  boton.blur();
  partes();
  bandeja();
}
function derogaLey(boton, pedida) {
  const ley = A.laws.find(l => l.id === +pedida);
  if (ley) aviso(cambio('Derogada: ' + Motor.nombreDeLey(ley), 'gob', 'der' + ley.id, () => Motor.derogaUnaLey(A, ley.id)));
  boton.blur();
  partes();
}
function cambiaLaComunidad(comunidad) {
  aviso(
    cambio(
      { todos: 'Todos en la comunidad', algunos: 'La comunidad del comienzo', nadie: 'Nadie en la comunidad' }[comunidad],
      'igl',
      'com',
      () => {
        Motor.cambiaLaComunidadDe(A, comunidad);
      }
    )
  );
  partes();
}
function mueveGenteDeOficio(sentido) {
  const oficio = $('ot').value,
    cantidad = Math.max(1, Math.min(20, +$('on').value || 1)),
    resultado = cambio(
      sentido === 'llega' ? `Llegan ${cantidad}: ${iniciaEnMinuscula(oficio)}` : `Faltan ${cantidad}: ${iniciaEnMinuscula(oficio)}`,
      'plaza',
      'of' + oficio,
      () => (sentido === 'llega' ? Motor.traeGenteDeOficio(A, oficio, cantidad) : Motor.buscanGenteDeOficio(A, oficio, cantidad))
    );
  aviso(resultado === false ? 'Ese oficio es solo del Estado.' : resultado);
  partes();
}
function cambiaCanastaDelVecino(datos) {
  const vecino = persona(interfaz.sel);
  if (!vecino) return;
  const i = +datos.can;
  cambio(`Canasta de ${nombreCompleto(vecino)}`, interfaz.sel, 'can' + interfaz.sel, () => {
    if (datos.can === 'todo') {
      delete vecino.can;
      Motor.cambiaConsumoDe(A, vecino, 0, null);
    } else
      Motor.cambiaConsumoDe(
        A,
        vecino,
        i,
        Math.max(0, Math.min(5, (vecino.can && vecino.can[i] !== undefined ? vecino.can[i] : 1) + 0.25 * +datos.x))
      );
  });
  const hueco = $('ficha').querySelector('[data-d="l"]');
  escribeSiCambia(hueco, PANEL.canasta.din.l());
  const mismoBoton = hueco.querySelector(`[data-can="${datos.can}"][data-x="${datos.x}"]`);
  if (mismoBoton) mismoBoton.focus({ preventScroll: true });
}
function agregaAutomatismo(boton) {
  const indicador = IND.find(x => x[0] === $('ai').value),
    regla = REGLA_POR_ID[$('al').value],
    valor = +$('av').value,
    x = +$('ax').value;
  if (!isFinite(valor) || !isFinite(x)) return;
  A.auto.push({
    i: indicador[0],
    c: $('ac').value,
    v: valor / (indicador[2] ? indicador[2]() : 1),
    l: regla.id,
    o: $('ao').value,
    x: x / escala(regla),
    a: $('aa').value
  });
  boton.blur();
  partes();
}
function copiaElHistorial() {
  const columnas = Object.keys(A.hist.at(-1)).filter(k => typeof A.hist.at(-1)[k] === 'number'),
    armaFilas = (pueblo, historial) => historial.map(q => [pueblo, ...columnas.map(k => q[k])].join(','));
  navigator.clipboard
    .writeText(
      [['pueblo', ...columnas].join(','), ...armaFilas('mio', A.hist), ...(B ? armaFilas('sin_el_cambio', B.hist) : [])].join('\n')
    )
    .then(
      () => aviso('Copiado.'),
      () => aviso('El navegador no dejó copiar.')
    );
}
document.addEventListener('keydown', evento => {
  if (evento.key === 'Escape') {
    if (!$('menu').hidden) cierra(true);
    else if (!$('nav').hidden) {
      cajon(false);
      $('masb').focus();
    } else if (!$('ficha').hidden) $('ficha').querySelector('[data-cerrar]').click();
  }
  const cajaMenu = evento.target.closest && evento.target.closest('#menu, #nav'),
    paso = { ArrowDown: 1, ArrowUp: -1 }[evento.key];
  if (cajaMenu && paso) {
    evento.preventDefault();
    const botones = [...cajaMenu.querySelectorAll('button')];
    botones[(botones.indexOf(document.activeElement) + paso + botones.length) % botones.length].focus();
  }
});
const cajon = abierto => {
  $('nav').hidden = !abierto;
  $('masb').setAttribute('aria-expanded', abierto);
};
$('masb').onclick = () => {
  const abierto = $('nav').hidden;
  cajon(abierto);
  if (abierto && innerWidth > 760) $('q').focus();
};
if (document.fullscreenEnabled) {
  $('full').hidden = false;
  $('full').onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen().catch(() => aviso('Acá el navegador no deja usar la pantalla completa.'));
  };
  document.addEventListener('fullscreenchange', () => {
    $('full').textContent = document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa';
  });
}
$('play').onclick = () => ponEnMarcha(!interfaz.play);
$('entraigl').onclick = () => entrar('igl');
$('comenzar').onclick = () => eligeP();
$('trx').onclick = () => {
  interfaz.tray = false;
  bandeja();
};
$('zi').onclick = () => Pueblo.setZoom(1.4);
$('zo').onclick = () => Pueblo.setZoom(1 / 1.4);
$('zt').onclick = Pueblo.whole;

const esOscuro = matchMedia('(prefers-color-scheme: dark)'),
  calm = matchMedia('(prefers-reduced-motion: reduce)');
const cambiaElTema = () => {} /* en el mapa manda el reloj del pueblo, no el modo oscuro del navegador */,
  conMovimiento = () => {
    Pueblo.still = calm.matches;
  };
new MutationObserver(cambiaElTema).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
esOscuro.addEventListener('change', cambiaElTema);
calm.addEventListener('change', conMovimiento);
let ajusta = 0;
addEventListener('resize', () => {
  clearTimeout(ajusta);
  ajusta = setTimeout(dibujaFicha, 150);
});

function arrancaElJuego() {
  const hay3D = puede3();
  if (hay3D) telar();
  reset();
  traeEX();
  alInicio();
  cambiaElTema();
  conMovimiento();
  Pueblo.world = A;
  Interior.world = A;
  conectaElMapa();
  Vinculos.init($('grafo'), id => {
    interfaz.per = id;
    dibujaFicha(true);
  });
  Pueblo.dice = vecino => [nombreCompleto(vecino), haciendo(vecino)];
  Pueblo.sel = interfaz.sel;
  ponEnMarcha(false);
  dibujaFicha();
  arrancaElReloj();
  tresD(hay3D);
  $('cxb').hidden = !enLocal();
  miraCX().then(e => {
    if (e && interfaz.panel) dibujaFicha();
  });
}
function conectaElMapa() {
  Pueblo.init({
    pick: id => {
      const habiaMenu = !$('menu').hidden;
      cierra();
      if (interfaz.ini) {
        if (id === 'igl') entrar(id);
        return;
      }
      if (!habiaMenu) {
        abrir(id);
      }
    },
    hover: tip,
    menu,
    doble: id => Interior.tiene(id) && entrar(id)
  });
  Interior.init({
    cambia: enCasa,
    toca: (id, casa) => {
      if (interfaz.ini) return;
      if (id === 'despensa') {
        interfaz.tb.hogar = 'Despensa';
        abrir(casa);
      } else abrir(id);
    },
    sobre: muestraPieza
  });
}
// el cartel de lo que hay debajo del mouse adentro de un edificio
function muestraPieza(pieza, evento) {
  const cartel = $('tip');
  if (!pieza) {
    cartel.hidden = true;
    return;
  }
  const marco = $('mapa').getBoundingClientRect(),
    x = evento.clientX - marco.left,
    y = evento.clientY - marco.top;
  cartel.innerHTML = `<b>${pieza[5]}</b>${pieza[6]}`;
  cartel.hidden = false;
  cartel.style.left = Math.max(6, Math.min(marco.width - cartel.offsetWidth - 6, x + 14)) + 'px';
  cartel.style.top = (y > 90 ? y - cartel.offsetHeight - 12 : y + 20) + 'px';
}
function arrancaElReloj() {
  let last = performance.now(),
    acc = 0,
    sinRefrescar = 0,
    dibujo = 0; // al adelantar el tiempo se dibuja menos, para que rinda
  const loop = instante => {
    const segundos = Math.max(0, Math.min(0.1, (instante - last) / 1000));
    last = instante;
    const oscuro = oscurece(instante);
    if (interfaz.play && !faltan) {
      if (reloj === 99) {
        dia();
        reloj = 6.4;
      }
      reloj += segundos / HORA();
      while (pagosPorMostrar.length && pagosPorMostrar[0].h <= reloj) muestraUnPago(pagosPorMostrar.shift(), 2.6);
      if (reloj >= 24) {
        dia();
        reloj -= 24;
      }
      Pueblo.hora = reloj;
      late();
    }
    if (interfaz.ini) Pueblo.hora = (Pueblo.hora + segundos / (Pueblo.hora < 5 || Pueblo.hora >= 23.5 ? 5 : 21)) % 24;
    if ($('carga') && !Pueblo.vista3 && dibujo) {
      requestAnimationFrame(loop);
      return;
    }
    if (!oscuro && (!faltan || instante - dibujo > 300)) {
      dibujo = instante;
      Pueblo.frame(faltan ? 0.016 : segundos);
      if (Interior.casa) {
        Interior.cuadro(faltan ? 0 : interfaz.play || interfaz.ini ? segundos : segundos * 0.35);
        if (Pueblo.vista3) Pueblo.vista3.adentro(faltan ? 0.016 : segundos);
      }
      acompana();
    }
    sinRefrescar += segundos;
    if (sinRefrescar > 0.8 && (interfaz.play || faltan)) {
      sinRefrescar = 0;
      refrescaPantalla();
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
// ───── el 3D: se carga aparte, detrás de la pantalla de carga ─────
const puede3 = () => {
  try {
    const contexto = document.createElement('canvas').getContext('webgl2'),
      x = contexto && contexto.getExtension('WEBGL_lose_context');
    if (x) x.loseContext();
    return !!contexto;
  } catch (error) {
    return false;
  }
};
const velo = (x, texto) => {
  const capa = $('carga');
  if (!capa) return;
  if (x >= 1) {
    capa.classList.add('fuera');
    setTimeout(() => capa.remove(), 700);
    return;
  }
  capa.querySelector('u').style.transform = `scaleX(${x})`;
  if (texto) $('cargat').textContent = texto;
};
function telar() {
  // otros núcleos van haciendo las texturas mientras el pueblo arranca
  const texturas =
      'revoque ladrillo bloque piedra teja pizarra chapa madera hormigon losa metal roca asfalto vereda adoquin pasto tierra grava arena tela onda parquet ceramica cemento azulejo pared tablas mueble pano pelo marmol'.split(
        ' '
      ),
    pedidos = new Map();
  let i = 0,
    vivos = 0;
  const suelta = () => {
    for (const pedido of pedidos.values()) pedido.f(null);
  };
  for (const textura of texturas) {
    let resuelve;
    const promesa = new Promise(cumple => {
      resuelve = cumple;
    });
    pedidos.set(textura, { q: promesa, f: resuelve });
  }
  try {
    for (let quedan = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1)); quedan--; ) {
      const obrero = new Worker('tres/telas.js', { type: 'module' }),
        encarga = () => {
          if (i < texturas.length) obrero.postMessage(texturas[i++]);
          else obrero.terminate();
        };
      vivos++;
      obrero.onmessage = evento => {
        pedidos.get(evento.data.k).f(evento.data.l);
        encarga();
      };
      obrero.onerror = () => {
        obrero.terminate();
        if (!--vivos) suelta();
      };
      encarga();
    }
  } catch (error) {
    suelta();
  }
  window.Telar = {
    pide: textura => {
      const pedido = pedidos.get(textura);
      return pedido ? pedido.q : null;
    }
  };
}
async function tresD(hay3D) {
  // sin 3D no hay mapa: si no se puede, la pantalla de carga dice por qué
  try {
    if (!hay3D) throw new Error('sin WebGL 2');
    const modulo = await import('../tres/mundo.js');
    Pueblo.vista3 = await modulo.abre($('c3'), $('s3'), Pueblo, { va: velo });
    $('c3').hidden = $('s3').hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => velo(1)));
  } catch (error) {
    console.warn('3D', error);
    Pueblo.vista3 = null;
    $('carga').classList.add('no');
    $('cargat').textContent = hay3D
      ? 'No se pudo armar el pueblo. Hace falta conexión a internet: probá recargar la página.'
      : 'Esta computadora o este navegador no pueden mostrar el 3D, y el juego lo necesita. Probá con otro navegador o activá la aceleración gráfica.';
  }
}
const hot = window.claude && window.claude.hot;
if (hot && hot.ready) hot.ready(() => arrancaElJuego());
else arrancaElJuego();
