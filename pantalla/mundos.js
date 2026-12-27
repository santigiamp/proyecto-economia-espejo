/* Economía Espejo · varios mundos: del mismo día salen hasta cuatro copias del pueblo, cada una con lo suyo, y una sin tocar.
   Tu pueblo no cambia ni avanza: corren aparte. Cada mundo se repite con otras suertes para separar el efecto de la casualidad. */
const MAXM = 4,
  SUER = 4;
let mundosEnCurso = null; // lo que está corriendo o ya terminó. En interfaz.x.ms, los mundos armados: una lista de cambios por mundo
const mundos = () => interfaz.x.ms || [],
  nomC = ajuste => {
    if (ajuste.k === 'num') {
      const regla = REGLA_POR_ID[ajuste.id],
        antes = interfaz.x.mb ? Motor.valorDePartida(A, ajuste.id) : A.r[ajuste.id];
      return regla.u === 'on'
        ? `${regla.l}: ${iniciaEnMinuscula(textoDelValor(regla, ajuste.v))}`
        : `${regla.l}: de ${textoDelValor(regla, antes)} a ${textoDelValor(regla, ajuste.v)}`;
    }
    return Motor.situacionArmada(ajuste.e)[1];
  };
const nomMu = ajustes => ajustes.map(nomC).join(' + '),
  actual = () => (interfaz.x.k === 'num' ? { k: 'num', id: interfaz.x.id, v: interfaz.x.v } : { k: 'sit', e: interfaz.x.e }),
  mismoC = (uno, otro) => uno.k === otro.k && (uno.k === 'num' ? uno.id === otro.id : uno.e === otro.e);
function listaDeMundos(armados) {
  if (!armados.length) return '';
  const renglones = armados.map((ajustes, i) => {
    const cambios = ajustes
      .map(
        (ajuste, j) =>
          `${nomC(ajuste)} <button class="lk" data-mq="${i}.${j}" aria-label="Sacar ${nomC(ajuste)} del mundo ${i + 1}">Sacar</button>`
      )
      .join('<br>');
    return `<li><span class="mu m${i}"><b>Mundo ${i + 1}</b><br>${cambios}</span></li>`;
  });
  return `<h3>Tus mundos</h3><ul class="rows">${renglones.join('')}</ul><p class="mut">Además corre uno sin tocar, para comparar.</p>`;
}
function botonesParaSumar(armados) {
  const hayLugar = armados.length < MAXM;
  const enOtro = hayLugar
    ? `<button data-mmas="n">${armados.length ? 'Poner este cambio en otro mundo' : 'Comparar varios cambios a la vez'}</button>`
    : '';
  const enEstos = armados.map((m, i) => `<button data-mmas="${i}">Sumarlo al mundo ${i + 1}</button>`).join('');
  return `<div class="act">${enOtro}${enEstos}</div>`;
}
function controlesParaCorrer(armados, x) {
  if (!armados.length) return '';
  return `<h3>De dónde salen todos</h3><div class="seg" role="group"><button data-mb="0" aria-pressed="${!x.mb}">El pueblo como está</button><button data-mb="1" aria-pressed="${!!x.mb}">Con las reglas iniciales</button></div><div class="act"><button class="pri" data-mgo="365">Correr 1 año</button><button data-mgo="30">1 mes</button><button data-mgo="730">2 años</button></div><p class="mut">Todos salen del mismo día, con la misma gente y la misma suerte. Lo que cada uno decide sí puede cambiar: ahí está el efecto.</p>`;
}
function armarMundos(puedeSumar) {
  // debajo del cambio: sumarlo a un mundo o abrir otro
  const armados = mundos(),
    x = interfaz.x;
  const sumar = puedeSumar
    ? botonesParaSumar(armados)
    : armados.length < MAXM
      ? '<p class="mut">Escribí arriba otro cambio para sumar otro mundo.</p>'
      : '';
  return `<div class="mus">${listaDeMundos(armados)}
    ${sumar}
    ${controlesParaCorrer(armados, x)}</div>`;
}
function tocaMundo(datos) {
  const x = interfaz.x,
    armados = (x.ms = mundos());
  if (datos.mmas) {
    const nuevo = actual();
    if (nuevo.k === 'num' && nuevo.v === (x.mb ? Motor.valorDePartida(A, nuevo.id) : A.r[nuevo.id])) {
      aviso('Ya es así: ese mundo sería igual al que no se toca.');
      return true;
    }
    if (datos.mmas === 'n') {
      if (armados.length < MAXM) armados.push([nuevo]);
    } else {
      const ajustes = armados[+datos.mmas],
        i = ajustes.findIndex(q => mismoC(q, nuevo));
      if (i < 0) ajustes.push(nuevo);
      else ajustes[i] = nuevo;
    }
    x.lee = null;
    x.txt = '';
    dibujaFicha();
  } else if (datos.mq) {
    const [i, j] = datos.mq.split('.').map(Number);
    armados[i].splice(j, 1);
    if (!armados[i].length) armados.splice(i, 1);
    dibujaFicha();
  } else if (datos.mb) {
    x.mb = +datos.mb;
    dibujaFicha();
  } else if (datos.mgo) correMundos(+datos.mgo);
  else if (datos.mver) {
    x.q = datos.mver;
    partes();
  } else if (datos.mvuelve) {
    frenaM();
    mundosEnCurso = null;
    x.paso = 'armar';
    dibujaFicha(true);
  } else if (datos.mmasT) {
    sigueM(+datos.mmasT);
  } else return false;
  return true;
}
const frenaM = () => {
  if (mundosEnCurso) for (const trabajador of mundosEnCurso.W) trabajador.terminate();
};
function correMundos(dias) {
  const armados = mundos();
  if (!armados.length) return;
  frenaM();
  frena();
  ponEnMarcha(false);
  const salida = copia(A);
  if (interfaz.x.mb) Motor.vuelveALasReglasDePartida(salida);
  const pueblos = [salida];
  for (const ajustes of armados) {
    const copiado = copia(salida);
    let posible = true;
    for (const ajuste of ajustes) {
      if (ajuste.k === 'num') Motor.ponRegla(copiado, ajuste.id, ajuste.v);
      else if (Motor.situacionArmada(ajuste.e)[3](copiado) === false) posible = false;
    }
    if (!posible) {
      aviso(`Ahora no se puede: ${nomMu(ajustes)}.`);
      return;
    }
    pueblos.push(copiado);
  }
  const claves = [...new Set([...COMPARA.map(c => c[0]), 'exp', 'imp', 'tc'])];
  mundosEnCurso = {
    d: A.day,
    n: armados.map(nomMu),
    R: {},
    W: [],
    claves,
    m0: Math.floor(mesConParte(A.day) - 0.001),
    hasta: A.day + enDias(dias),
    T: pueblos,
    falta: 0
  };
  interfaz.x.paso = 'mundos';
  interfaz.x.q = '';
  interfaz.panel = 'exps';
  lanza();
  dibujaFicha(true);
}
function lanza() {
  // reparte las copias entre los núcleos que haya; si no se puede correr aparte, corre acá una sola suerte
  const tanda = mundosEnCurso,
    tareas = [];
  for (let suerte = 0; suerte < SUER; suerte++) tanda.T.forEach((w, i) => tareas.push([i, suerte]));
  tanda.falta = tareas.length;
  const hilos = Math.max(1, Math.min(innerWidth < 760 ? 2 : 4, (navigator.hardwareConcurrency || 4) - 2)),
    llega = z => {
      if (mundosEnCurso !== tanda) return;
      (tanda.R[z.i] = tanda.R[z.i] || {})[z.s] = z.a;
      tanda.falta--;
      if (interfaz.panel === 'exps' && interfaz.x.paso === 'mundos') partes();
    };
  const correAca = () => {
    tanda.W.forEach(w => w.terminate());
    tanda.W = [];
    tanda.R = {};
    tanda.sola = 1;
    tanda.falta = tanda.T.length;
    const pendientes = tanda.T.map((w, i) => ({ i, w: copia(w) }));
    const avanza = () => {
      if (mundosEnCurso !== tanda) return;
      const arranque = performance.now();
      while (pendientes.length && performance.now() - arranque < 40) {
        const z = pendientes[0];
        if (z.w.day >= tanda.hasta) {
          llega({ i: z.i, s: 0, a: z.w.hist.filter(h => h.m > tanda.m0) });
          pendientes.shift();
          continue;
        }
        Motor.pasaUnDia(z.w);
        Motor.olvidaLosPagos(z.w);
      }
      if (pendientes.length) setTimeout(avanza);
    };
    avanza();
  };
  try {
    for (let hilo = 0; hilo < hilos; hilo++) {
      const trabajador = new Worker('pantalla/futuros.js');
      trabajador.onmessage = evento => llega(evento.data.mu);
      trabajador.onerror = () => {
        if (mundosEnCurso === tanda && !tanda.sola) correAca();
      };
      const mias = tareas.filter((_, j) => j % hilos === hilo);
      trabajador.postMessage({
        mu: mias,
        T: tanda.T.map((t, i) => (mias.some(p => p[0] === i) ? t : null)),
        claves: tanda.claves,
        m0: tanda.m0,
        hasta: tanda.hasta
      });
      tanda.W.push(trabajador);
    }
  } catch (error) {
    correAca();
  }
}
function sigueM(dias) {
  frenaM();
  mundosEnCurso.hasta += enDias(dias);
  mundosEnCurso.R = {};
  mundosEnCurso.W = [];
  mundosEnCurso.sola = 0;
  lanza();
  dibujaFicha(true);
} // desde el mismo día y con la misma suerte da lo mismo, más largo
function midoM(indicador, i, suerte) {
  // cuánto se separa el mundo i del que no se tocó, con la suerte s, al final
  const conCambios = mundosEnCurso.R[i][suerte],
    sinTocar = mundosEnCurso.R[0][suerte];
  return separa({ a: conCambios, b: sinTocar }, indicador, Math.min(conCambios.length, sinTocar.length) - 1);
}
const valM = (indicador, i) => {
  const meses = mundosEnCurso.R[i][0],
    cuantos = indicador[5] ? Math.min(3, meses.length) : 1;
  return Motor.sumaDe(meses.slice(-cuantos).map(h => dato(h, indicador[0]))) / cuantos;
};
function htmlMundosCorriendo(tanda, total) {
  const hecho = 1 - tanda.falta / total,
    avance = Math.round(hecho * 100);
  return `<p>Corren ${tanda.n.length + 1} mundos a la vez${tanda.sola ? '' : `, cada uno con ${SUER} suertes distintas`}. Tu pueblo te espera donde lo dejaste.</p><div class="xb" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${avance}"><i style="width:${avance}%"></i></div><p class="mut">Van ${total - tanda.falta} de ${total}.</p>`;
}
function mideIndicadores(tanda) {
  // cada indicador en cada mundo: si lo que se movió se repite con todas las suertes
  const suertes = Object.keys(tanda.R[0]).map(Number);
  return COMPARA.map(indicador => {
    const celdas = tanda.n.map((_, i) => {
      const valores = suertes.map(s => midoM(indicador, i + 1, s)),
        suben = valores.filter(x => x.u >= indicador[4]).length,
        bajan = valores.filter(x => x.u <= -indicador[4]).length;
      return {
        v: valores,
        z: Math.abs(valores[0].u) / indicador[4],
        fijo: Math.max(suben, bajan) === suertes.length,
        nada: !suben && !bajan
      };
    });
    return { c: indicador, m: celdas, z: Math.max(...celdas.map(q => (q.fijo ? q.z + 1 : q.nada ? 0 : q.z * 0.5))) };
  });
}
function eligeVisibles(filas) {
  // los que más se movieron y, siempre, producto, desempleo y precios
  const fijos = ['gdpR', 'un', 'cpi'];
  return [
    ...filas
      .filter(f => f.z >= 1)
      .sort((a, b) => b.z - a.z)
      .slice(0, 7),
    ...filas.filter(f => fijos.includes(f.c[0]))
  ]
    .filter((f, i, a) => a.indexOf(f) === i)
    .slice(0, 9);
}
function celdaDeMundo(fila, i) {
  const celda = fila.m[i],
    indicador = fila.c,
    texto = difer(valM(indicador, i + 1), valM(indicador, 0), indicador[3]);
  const dicho = celda.nada ? 'casi igual' : celda.fijo ? `<b>${texto}</b>` : `${texto}<br><small>según la suerte</small>`;
  return `<td class="${celda.fijo ? '' : 'mut'}">${dicho}</td>`;
}
function tablaDeMundos(tanda, visibles, elegida) {
  const titulos = tanda.n.map((_, i) => `<th>Mundo ${i + 1}</th>`).join('');
  const renglones = visibles.map(fila => {
    const celdas = fila.m.map((_, i) => celdaDeMundo(fila, i)).join('');
    return `<tr${fila === elegida ? ' class="el"' : ''}><td><button class="lk" data-mver="${fila.c[0]}" aria-pressed="${fila === elegida}">${fila.c[1]}</button></td><td>${fila.c[2](valM(fila.c, 0))}</td>${celdas}</tr>`;
  });
  return `<div class="scroll"><table class="xt"><thead><tr><th></th><th>Sin tocar</th>${titulos}</tr></thead><tbody>${renglones.join('')}</tbody></table></div>`;
}
function resMundos() {
  const tanda = mundosEnCurso,
    total = tanda.T.length * (tanda.sola ? 1 : SUER);
  if (tanda.falta) return htmlMundosCorriendo(tanda, total);
  const meses = tanda.R[0][0].length;
  if (!meses) return '<p class="mut">Todavía no cerró ningún mes completo. Pasá más tiempo.</p>';
  const filas = mideIndicadores(tanda),
    visibles = eligeVisibles(filas),
    elegida = filas.find(f => f.c[0] === interfaz.x.q) || visibles[0];
  const nombres = tanda.n.map((n, i) => `<li class="mu m${i}"><b>Mundo ${i + 1}</b><br>${n}</li>`).join('');
  return `<ol class="muls">${nombres}</ol>${haces(elegida.c)}
    ${tablaDeMundos(tanda, visibles, elegida)}
    <p class="mut">Cada mundo se compara con el que no se tocó. ${meses > 2 ? 'Lo que se produce, se vende y se cobra es el promedio de los últimos tres meses; los precios y los ahorros, a fin del último.' : ''}${tanda.sola ? ' Acá corrió con una sola suerte: algunas diferencias pueden ser casualidad.' : ` En negrita, lo que se repite con las ${SUER} suertes.`}</p>`;
}
function haces(indicador) {
  // una línea por mundo, y la del que no se tocó, punteada
  const tanda = mundosEnCurso,
    ancho = Math.max(300, Math.min(600, $('ficha').clientWidth - 38)),
    alto = Math.round(ancho * 0.46),
    series = tanda.T.map((_, i) => tanda.R[i][0].map(x => dato(x, indicador[0]))),
    meses = series[0].length,
    todos = series.flat();
  let minimo = Math.min(...todos),
    maximo = Math.max(...todos);
  const margen = Math.max((maximo - minimo) * 0.1, Math.abs(maximo) * 0.01, 0.5);
  minimo -= margen;
  maximo += margen;
  const posX = i => (meses < 2 ? 6 : 6 + ((ancho - 92) * i) / (meses - 1)),
    posY = valor => 10 + ((alto - 34) * (maximo - valor)) / (maximo - minimo),
    rotulos = series.map((s, i) => ({ i, y: posY(s.at(-1)) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < rotulos.length; i++) rotulos[i].y = Math.max(rotulos[i].y, rotulos[i - 1].y + 15);
  const sobra = rotulos.at(-1).y - (alto - 26);
  if (sobra > 0) for (const z of rotulos) z.y -= sobra;
  const guias = [minimo + margen, maximo - margen]
    .map(
      (valor, i) =>
        `<line x1="6" x2="${posX(meses - 1)}" y1="${posY(valor)}" y2="${posY(valor)}"/><text class="m" x="6" y="${posY(valor) + (i ? -4 : 14)}">${indicador[2](valor)}</text>`
    )
    .join('');
  const lineas = series.map((serie, i) => lineaDeMundo(serie, i, indicador, posX, posY)).join('');
  const nombres = rotulos.map(z => `<text x="${posX(meses - 1) + 8}" y="${z.y + 4}">${z.i ? 'Mundo ' + z.i : 'Sin tocar'}</text>`).join('');
  const fechas = `<text class="m" x="6" y="${alto - 4}">${mesYAno(tanda.m0 + 1)}</text><text class="m" x="${posX(meses - 1)}" y="${alto - 4}" text-anchor="end">${mesYAno(tanda.m0 + meses)}</text>`;
  return `<h3>${indicador[1]}</h3><svg class="hac" width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}" role="img" aria-label="${indicador[1]}, mes a mes, en cada mundo. Los valores del final están en la tabla.">${guias}${lineas}${nombres}${fechas}</svg>`;
}
function lineaDeMundo(serie, i, indicador, posX, posY) {
  const puntos = serie.map((v, j) => `${posX(j)},${posY(v)}`).join(' ');
  const circulos = serie
    .map(
      (valor, j) =>
        `<circle cx="${posX(j)}" cy="${posY(valor)}" r="9"><title>${i ? 'Mundo ' + i : 'Sin tocar'}, ${mesYAno(mundosEnCurso.m0 + 1 + j)}: ${indicador[2](valor)}</title></circle>`
    )
    .join('');
  return `<g class="${i ? 'm' + (i - 1) : 'b'}"><polyline points="${puntos}"/>${circulos}</g>`;
}
PANEL.exps.din.mus = () => (mundosEnCurso ? resMundos() : '');
