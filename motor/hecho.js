/* Economía Espejo · Un hecho cualquiera del pueblo: qué pasa, dónde se ve, quién se entera, cuánto dura y qué cambia en lo material. Lo material sale de las mismas piezas que las leyes (`revisa`), combinadas. Qué hace cada uno al enterarse no está escrito acá: lo decide cada persona, con IA. */
'use strict';

const hechoHoy = W => (W.he && W.day >= W.he.d0 && W.day <= W.he.d1 ? W.he : null);
const leyesHoy = W => (W.nor || []).filter(l => !l.he),
  contar = (W, productos, dias) => {
    W.ojo = { g: productos, d1: W.day + dias, q: productos.map(() => 0), x: 0, h: {} };
  }; // contar: lleva la cuenta de lo que vende el súper mientras dura, con el hecho o sin él
function ocurre(W, hecho) {
  // hecho: { txt, tit, lu, ve, a, dias, reg, paso }. ve: 'puerta' (quien pasa por lu), 'todos' o 'les' (a quienes les toca, en a). paso: quiénes pasan por esa puerta en su camino de todos los días
  if (hechoHoy(W) || !hecho.txt || (hecho.ve === 'puerta' && W.a[hecho.lu] && W.a[hecho.lu].shut)) return false;
  const reg = enLista(hecho.reg),
    duracion = acotaEntre(Math.round(hecho.dias || 7), 1, 60),
    productos = enOferta(reg);
  W.he = {
    txt: String(hecho.txt).slice(0, 300),
    lu: hecho.lu || '',
    ve: hecho.ve,
    a: enLista(hecho.a),
    g: productos,
    dura: reg.some(r => !deUna(r)) ? 1 : 0,
    d: W.day,
    d0: W.day + 1,
    d1: W.day + duracion,
    paso: enLista(hecho.paso).slice(),
    v: {},
    cu: [],
    van: []
  };
  if (reg.length) sanciona(W, { tit: hecho.tit, txt: hecho.txt, reg, he: 1, fo: hecho.fondo ? 1 : 0, dias: W.he.dura ? duracion + 1 : 0 });
  anotaNovedad(W, hecho.lu && W.a[hecho.lu] ? hecho.lu : 'gob', W.he.txt, 'regla');
  return true;
}
const esFondo = reg => enLista(reg).some(r => r.queda) && enLista(reg).every(deUna),
  fondos = W => (W.queda || []).filter(q => q.fo); // un cambio de fondo: algo que llega y queda, como una técnica nueva. Lo sabe todo el pueblo
function seEntera(W, persona, fuente) {
  const enCurso = hechoHoy(W);
  if (!enCurso || !persona || persona.age < 13 || persona.away || enCurso.v[persona.id]) return false;
  enCurso.v[persona.id] = { d: W.day, de: fuente };
  return true;
}
function hechoDia(W) {
  // quién se entera hoy. Lo que está en una puerta lo ve quien trabaja ahí y quien pasa caminando; si llueve fuerte, no pasa nadie
  const enCurso = hechoHoy(W);
  if (!enCurso) return;
  if (enCurso.ve === 'todos') {
    for (const persona of W.p) seEntera(W, persona, 'todos');
    return;
  }
  if (enCurso.ve === 'les') {
    const destinos = new Set(quien(W, enCurso.a));
    for (const persona of W.p) if (destinos.has(persona.h) || (persona.job && destinos.has(persona.job))) seEntera(W, persona, 'les');
    return;
  }
  if (malTiempo(W)) return;
  const hab = calW(W, W.day).hab,
    destinos = new Set(enCurso.paso);
  for (const persona of W.p)
    if (
      !persona.sick &&
      hab &&
      (persona.job === enCurso.lu ||
        (destinos.has(persona.id) && (persona.job || persona.t === 'menor' || tiraDado(W, 'pasa' + persona.id) < 0.4)))
    )
      seEntera(W, persona, persona.job === enCurso.lu ? 'trabaja' : 'puerta');
}
function enGondola(W, casa) {
  const enCurso = hechoHoy(W);
  if (!enCurso || enCurso.ve !== 'puerta' || enCurso.lu !== PAPEL.super) return;
  const adultos = quedan(W, casa).filter(p => p.age >= 18 && !p.sick);
  if (adultos.length) seEntera(W, adultos[Math.floor(tiraDado(W, 'mandado' + casa) * (adultos.length - 0.01))], PAPEL.super);
} // quien fue a comprar lo ve
const recienVen = W =>
  W.he
    ? W.p.filter(persona => {
        const enterado = W.he.v[persona.id];
        return enterado && !enterado.q && opina(persona) && !persona.away;
      })
    : [];
function leCuenta(W, persona, grupo) {
  // a quién se lo cuenta: su casa, su familia de otra casa, sus amistades o la gente del trabajo
  const oyentes =
    grupo === 'casa'
      ? deCasa(W, persona.h).slice()
      : grupo === 'trabajo'
        ? W.p.filter(q => persona.job && q.job === persona.job)
        : (s => W.p.filter(q => s.has(q.id) && q.h !== persona.h))(
            new Set(
              todosLosVinculos(W)
                .filter(lazo => lazo[2] === (grupo === 'familia' ? 'fam' : 'ami') && (lazo[0] === persona.id || lazo[1] === persona.id))
                .map(l => (l[0] === persona.id ? l[1] : l[0]))
            )
          );
  const nuevos = oyentes.filter(q => q !== persona && seEntera(W, q, persona.id)).length;
  W.he.cu.push([W.day, persona.id, grupo, nuevos]);
  return nuevos;
}
const ACUENTA = { casa: 'los de su casa', familia: 'su familia', amigos: 'sus amistades', trabajo: 'la gente del trabajo' };
function porElHecho(W, persona, dicho, fallas) {
  // lo que esta persona dijo que hace, si toca al súper o a contarlo; lo demás ya lo sabe aplicar decidenP
  const enCurso = hechoHoy(W),
    cuenta = W.a[persona.h],
    acciones = [];
  if (!enCurso || persona.age < 13) return acciones;
  if (Number.isFinite(aNumero(dicho.super))) {
    const x = acotaEntre(Math.round(aNumero(dicho.super)), 0, 30);
    cuenta.sp = cuenta.sp === undefined ? W.day + x : Math.min(cuenta.sp, W.day + x);
    acciones.push(x ? `Va a comprar en ${x} ${x > 1 ? 'días' : 'día'}` : 'Va a comprar hoy');
  }
  for (const pedido of enLista(dicho.lleva).slice(0, 4)) {
    const i = aNumero(pedido && pedido.i),
      cantidad = aNumero(pedido && pedido.x);
    if (!PRODUCTOS_DEL_PUEBLO[i] || !(cantidad > 0)) continue;
    const y = Math.min(cantidad, consumoMensual(cuenta, i) * 3 + 2);
    if (y < cantidad) fallas.push(`llevar tanto de ${PRODUCTOS_DEL_PUEBLO[i].n.toLowerCase()}: no entra en la casa`);
    (cuenta.ll = cuenta.ll || {})[i] = Math.max(cuenta.ll[i] || 0, y);
    acciones.push(`Lleva de más: ${PRODUCTOS_DEL_PUEBLO[i].n.toLowerCase()}`);
  }
  for (const grupo of enLista(dicho.cuenta).slice(0, 4))
    if (ACUENTA[grupo]) {
      const nuevos = leCuenta(W, persona, grupo);
      acciones.push(nuevos ? `Se lo contó a ${ACUENTA[grupo]}` : `Se lo contó a ${ACUENTA[grupo]}, que ya sabían`);
    }
  return acciones;
}
function vanYa(W, casas) {
  for (const casa of casas) {
    const cuenta = W.a[casa];
    if (cuenta.sp !== W.day || cerrado(W, PAPEL.super) || malTiempo(W) || !quedan(W, casa).length) continue;
    delete cuenta.sp;
    cuenta.us = W.day;
    cuenta.fu = 1;
    compraEnElSuper(W, casa);
  }
} // quien dijo «hoy», va hoy
