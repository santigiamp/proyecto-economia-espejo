/* Economía Espejo · Probar un hecho escrito con palabras: quién se enteró, quién se lo contó a quién y qué hizo cada uno, al lado del mismo pueblo donde eso no pasó. */
'use strict';

const DIASE = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
  esHecho = () => !!(separados.antes && separados.antes.hc && A.he && A.he.d === separados.antes.d);
function pasanPor(id) {
  // quiénes van ahí o pasan caminando por la puerta en su camino de todos los días: al trabajo, a la escuela o a la plaza
  const [x, y] = Pueblo.puerta(id),
    cerca = (desde, hasta) => {
      const avanceX = hasta[0] - desde[0],
        avanceY = hasta[1] - desde[1],
        largoAlCuadrado = avanceX * avanceX + avanceY * avanceY,
        parte = largoAlCuadrado ? Math.max(0, Math.min(1, ((x - desde[0]) * avanceX + (y - desde[1]) * avanceY) / largoAlCuadrado)) : 0;
      return Math.hypot(desde[0] + parte * avanceX - x, desde[1] + parte * avanceY - y) < 1.7;
    };
  return A.p
    .filter(p => p.age >= 13)
    .filter(vecino => {
      const destino = vecino.job ? Motor.place(vecino) : vecino.t === 'menor' ? 'esc' : 'plaza',
        ruta = destino !== id && Pueblo.camino(vecino.h, destino);
      return destino === id || (ruta && ruta.some((q, i) => i && cerca(ruta[i - 1], q)));
    })
    .map(p => p.id);
}

// ───── lo que cada uno sabe cuando se le pregunta: qué pasó, cómo se enteró y qué queda en su casa ─────
function porHecho(vecino) {
  const hecho = A.he,
    noticia = hecho.v[vecino.id],
    relato = `«${hecho.txt}»${hecho.dura ? ` Va hasta el ${DIASE[Motor.fechaDelDia(hecho.d1).wd]} ${fechaCorta(hecho.d1)}` : ''}`,
    quienConto = noticia && typeof noticia.de === 'number' && persona('p' + noticia.de),
    lugar = hecho.lu ? NAME(hecho.lu) : '';
  if (!noticia) return '';
  const comoSupo = quienConto
    ? `${quienConto.n} ${quienConto.ap} le contó esto: `
    : noticia.de === 'super'
      ? 'fue a comprar y vio esto: '
      : noticia.de === 'trabaja'
        ? `trabaja en ${lugar} y vio esto: `
        : noticia.de === 'puerta'
          ? `pasó caminando (${lugar}) y vio esto: `
          : '';
  return ` LO QUE PASÓ HOY: ${comoSupo}${relato}.`;
}
const quedaTxt = (casa, i) => {
  const producto = Motor.PRODUCTOS_DEL_PUEBLO[i],
    x = (A.a[casa].al || [])[i] || 0;
  return `${iniciaEnMinuscula(producto.n)}, ${cifra(x, 1)} ${producto.u}`;
};
function superTxt(casa) {
  if (!A.he.g.length) return '';
  const cuenta = A.a[casa],
    hace = cuenta.us === undefined ? null : A.day - cuenta.us,
    dia = DIASE[Motor.diaSuper(A, casa)];
  const ultimaCompra = hace === null ? '' : `; la última compra fue ${hace ? `hace ${hace} ${hace > 1 ? 'días' : 'día'}` : 'hoy'}`;
  const costumbre = faltaLugar(Motor.PAPEL.super) ? 'Suelen comprar los' : 'AL SÚPER suelen ir los';
  return ` ${costumbre} ${dia}${dia.endsWith('s') ? '' : 's'}${ultimaCompra}. LES QUEDA: ${A.he.g.map(i => quedaTxt(casa, i)).join('; ')}.`;
}
const sabeHecho =
  () => `super: va ${faltaLugar(Motor.PAPEL.super) ? 'a comprar' : 'al súper'} un día en particular. x: en cuántos días; hoy es 0. Si nombró un día, contá desde hoy, que es ${DIASE[Motor.fechaDelDia(A.day).wd]}.
lleva:NÚMERO: cuánto compra de más de un producto. ${Motor.PRODUCTOS_DEL_PUEBLO.map((g, i) => `${i} (${g.n}, en ${g.u})`).join(', ')}.
cuenta:A QUIÉN: le cuenta a alguien lo que pasó. Sin número. ${Object.entries(Motor.ACUENTA)
    .map(([k, x]) => `${k} (${x})`)
    .join(', ')}.
`;

// ───── correrlo ─────
async function correrHecho() {
  // día por día: a quien se entera, o a quien se lo cuentan, se le pregunta ese mismo día
  const x = interfaz.x,
    ensayo = separados.antes;
  Object.assign(x, { d0: A.day, d1: A.he.d1 + 2, seco: '', q: '', vi: 'este', corto: 0, paso: 'corre' });
  apunta(x.ia ? 'ia' : 'reglas');
  frena();
  interfaz.panel = 'exps';
  ponEnMarcha(false);
  dibujaFicha(true);
  if (await pasaHecho(ensayo, x.d1)) {
    finX();
  }
}
async function pasaHecho(ensayo, hasta) {
  const x = interfaz.x;
  let fallos = 0;
  while (A.day < hasta) {
    await new Promise(sigue => adelantar(1, sigue));
    if (separados.antes !== ensayo) return false;
    if (x.corto) break;
    for (let i = 0; i < 3 && x.ia && fallos < 2 && Motor.hechoHoy(A) && !x.corto; i++) {
      const quienes = Motor.recienVen(A);
      if (!quienes.length) break;
      fallos = (await decidenHecho(quienes)) ? 0 : fallos + 1;
      if (separados.antes !== ensayo) return false;
      dibujaFicha();
    }
  }
  const corrida = corridaR();
  if (corrida) corrida.iaf = [x.d1, A.day];
  return true;
}
async function decidenHecho(quienes) {
  const ensayo = separados.antes,
    cantidad = quienes.length,
    mensaje = cantidad > 1 ? `Lo piensan ${cantidad} personas que se enteraron` : 'Lo piensa una persona que se enteró';
  let respuestas = null;
  estadoIA.he = 1;
  estadoIA.est = mensaje;
  estadoIA.err = '';
  estadoIA.ctl = new AbortController();
  dibujaFicha();
  try {
    respuestas = await responden(mensaje, new Set(quienes.map(p => 'p' + p.id)));
  } catch (error) {
    estadoIA.err = FALLA[error && error.code] || 'No se pudo consultar a la IA. El tiempo siguió sin sus decisiones.';
    if (!error || !error.code) console.error(error);
  }
  if (respuestas) {
    for (const vecino of quienes) A.he.v[vecino.id].q = A.day;
    const z = aplica(respuestas, null);
    (ensayo.ia = ensayo.ia || []).push({ d: A.day, r: z[0], n: z[1], t: z[2] });
  }
  estadoIA.he = 0;
  estadoIA.est = '';
  estadoIA.ctl = null;
  return !!respuestas;
}

// ───── contar lo que pasó ─────
const listoHecho = () => {
  const lectura = interfaz.x.lee;
  return !!interfaz.x.he && !!lectura && lectura.k === 'he' && !lectura.falta.length;
};
const reglaHecho =
  '<p class="mut">Con las reglas, lo material cambia para todos, y nadie hace algo distinto por haberse enterado. Eso lo decide cada persona, con IA.</p>';
const COMOSUPO = [
  ['Pasaron por la puerta', z => z.de === 'puerta'],
  ['Fueron a comprar y lo vieron', z => z.de === 'super'],
  ['Trabajan ahí', z => z.de === 'trabaja'],
  ['Lo supo todo el pueblo', z => z.de === 'todos'],
  ['Les tocó', z => z.de === 'les'],
  ['Se lo contaron', z => typeof z.de === 'number']
];
function tablaDeCompras(hecho, conEsto, sinEsto) {
  if (!hecho.g.length) return '';
  const cuentaCasas = mirado => Object.keys(mirado.h).length,
    armaFila = (titulo, x, y, formatea = cifraEntera) => `<tr><td>${titulo}</td><td><b>${formatea(x)}</b></td><td>${formatea(y)}</td></tr>`;
  const casas = armaFila('Casas que fueron al súper', cuentaCasas(conEsto), cuentaCasas(sinEsto));
  const productos = hecho.g
    .map((i, j) =>
      armaFila(`${Motor.PRODUCTOS_DEL_PUEBLO[i].n}, en ${Motor.PRODUCTOS_DEL_PUEBLO[i].u}`, conEsto.q[j], sinEsto.q[j], x =>
        cifra(x, x < 100 ? 1 : 0)
      )
    )
    .join('');
  const ventas = armaFila('Lo que vendió el súper', conEsto.x, sinEsto.x, montoEnPesos);
  return `<table class="xt"><thead><tr><th>Mientras duró</th><th>Con esto</th><th>Sin esto</th></tr></thead><tbody>${casas}${productos}${ventas}</tbody></table>`;
}
function listaDeComoSeSupo(noticias) {
  return COMOSUPO.map(([t, f]) => [t, noticias.filter(f).length])
    .filter(x => x[1])
    .map(([t, k]) => `<li><span>${t}</span><span>${k}</span></li>`)
    .join('');
}
function fraseDeSalidas(hecho, salidas, deMas) {
  const cuantasCasas = new Set(salidas.map(z => z[1])).size;
  if (!salidas.length) return hecho.g.length ? ' Nadie fue al súper por eso.' : '';
  const casas = `${cuantasCasas} ${cuantasCasas > 1 ? 'casas fueron al súper por eso' : 'casa fue al súper por eso'}`;
  const total = salidas.length > cuantasCasas ? `, ${salidas.length} salidas en total` : '';
  return ` ${casas}${total}.${deMas ? ` ${deMas} de las que compraron no habrían ido en esos días.` : ''}`;
}
function listaDeSalidas(salidas) {
  if (!salidas.length) return '';
  return `<ul class="rows">${salidas
    .slice(0, 12)
    .map(
      ([dia, casa, x]) =>
        `<li><button class="lk" data-ir="${casa}">${NAME(casa)}</button><span>${fechaCorta(dia)}, ${montoEnPesos(x)}</span></li>`
    )
    .join('')}</ul>`;
}
function listaDeQuienesContaron(masContaron) {
  if (!masContaron.length) return '';
  return `<h3>Quiénes lo contaron</h3><ul class="rows">${masContaron
    .map(([id, enterados]) => {
      const vecino = persona('p' + id);
      return vecino
        ? `<li><button class="lk" data-ir="p${id}">${vecino.n} ${vecino.ap}</button><span>${enterados > 1 ? `se enteraron ${enterados}` : 'se enteró 1'}</span></li>`
        : '';
    })
    .join('')}</ul>`;
}
function htmlQueHicieron(hecho, ensayo, deMas) {
  // qué hizo cada uno al enterarse: solo cuando decidió la gente
  const contaron = {};
  for (const [, id, , enterados] of hecho.cu) if (enterados) contaron[id] = (contaron[id] || 0) + enterados;
  const masContaron = Object.entries(contaron)
      .sort((x, y) => y[1] - x[1])
      .slice(0, 8),
    dichos = dijeron(ensayo),
    hizo = new Set(dichos.filter(d => d.h.length || (d.z && d.z.length)).map(d => d.w)).size;
  const salidas = hecho.van.filter(z => z[3]),
    salio = fraseDeSalidas(hecho, salidas, deMas);
  const distinto = hizo ? `${hizo} ${hizo > 1 ? 'personas hicieron' : 'persona hizo'} algo distinto.` : 'Nadie hizo algo distinto.',
    nadieLoConto = masContaron.length ? '' : ' Nadie se lo contó a alguien que no supiera.',
    dijo = dichos.length ? `<h3>Qué dijo cada uno</h3>${htmlDic(dichos.slice(0, 60))}` : '';
  return `<h3>Qué hicieron</h3><p>${distinto}${salio}${nadieLoConto}</p>${listaDeSalidas(salidas)}${listaDeQuienesContaron(masContaron)}${dijo}`;
}
function resHecho() {
  const hecho = A.he,
    sinCambio = paralelos.antes,
    conEsto = A.ojo,
    sinEsto = sinCambio && sinCambio.ojo;
  if (!hecho || !conEsto || !sinEsto) return '<p class="mut">Todavía no hay nada para contar.</p>';
  const noticias = Object.values(hecho.v),
    deMas = Object.keys(conEsto.h).filter(h => !sinEsto.h[h]).length,
    ensayo = separados.antes;
  return `<p>${escapaHtml(hecho.txt)}</p>${tablaDeCompras(hecho, conEsto, sinEsto)}
    <h3>Cómo se enteraron</h3><ul class="rows">${listaDeComoSeSupo(noticias)}</ul>
    ${
      ensayo.ia ? htmlQueHicieron(hecho, ensayo, deMas) : reglaHecho
    }${estadoIA.err ? `<p class="mal" role="alert">${estadoIA.err}</p>` : ''}${hecho.g.length && A.day - hecho.d < 25 ? '' : `<h3>Qué cambió en el pueblo</h3>${resultado()}`}`;
}
