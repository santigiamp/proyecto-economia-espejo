/* Economía Espejo · Un hecho cualquiera del pueblo: qué pasa, dónde se ve, quién se entera, cuánto dura y qué cambia en lo material. Lo material sale de las mismas piezas que las leyes (`revisa`), combinadas. Qué hace cada uno al enterarse no está escrito acá: lo decide cada persona, con IA. */
'use strict';

const hechoHoy = W => (W.he && W.day >= W.he.d0 && W.day <= W.he.d1 ? W.he : null);
const leyesHoy = W => (W.nor || []).filter(l => !l.he),
  contar = (W, g, dias) => {
    W.ojo = { g, d1: W.day + dias, q: g.map(() => 0), x: 0, h: {} };
  }; // contar: lleva la cuenta de lo que vende el súper mientras dura, con el hecho o sin él
function ocurre(W, H) {
  // H: { txt, tit, lu, ve, a, dias, reg, paso }. ve: 'puerta' (quien pasa por lu), 'todos' o 'les' (a quienes les toca, en a). paso: quiénes pasan por esa puerta en su camino de todos los días
  if (hechoHoy(W) || !H.txt || (H.ve === 'puerta' && W.a[H.lu] && W.a[H.lu].shut)) return false;
  const reg = enLista(H.reg),
    n = clamp(Math.round(H.dias || 7), 1, 60),
    g = enOferta(reg);
  W.he = {
    txt: String(H.txt).slice(0, 300),
    lu: H.lu || '',
    ve: H.ve,
    a: enLista(H.a),
    g,
    dura: reg.some(r => !deUna(r)) ? 1 : 0,
    d: W.day,
    d0: W.day + 1,
    d1: W.day + n,
    paso: enLista(H.paso).slice(),
    v: {},
    cu: [],
    van: []
  };
  if (reg.length) sanciona(W, { tit: H.tit, txt: H.txt, reg, he: 1, fo: H.fondo ? 1 : 0, dias: W.he.dura ? n + 1 : 0 });
  news(W, H.lu && W.a[H.lu] ? H.lu : 'gob', W.he.txt, 'regla');
  return true;
}
const esFondo = reg => enLista(reg).some(r => r.queda) && enLista(reg).every(deUna),
  fondos = W => (W.queda || []).filter(q => q.fo); // un cambio de fondo: algo que llega y queda, como una técnica nueva. Lo sabe todo el pueblo
function seEntera(W, p, de) {
  const o = hechoHoy(W);
  if (!o || !p || p.age < 13 || p.away || o.v[p.id]) return false;
  o.v[p.id] = { d: W.day, de };
  return true;
}
function hechoDia(W) {
  // quién se entera hoy. Lo que está en una puerta lo ve quien trabaja ahí y quien pasa caminando; si llueve fuerte, no pasa nadie
  const o = hechoHoy(W);
  if (!o) return;
  if (o.ve === 'todos') {
    for (const p of W.p) seEntera(W, p, 'todos');
    return;
  }
  if (o.ve === 'les') {
    const s = new Set(quien(W, o.a));
    for (const p of W.p) if (s.has(p.h) || (p.job && s.has(p.job))) seEntera(W, p, 'les');
    return;
  }
  if (malTiempo(W)) return;
  const hab = calW(W, W.day).hab,
    s = new Set(o.paso);
  for (const p of W.p)
    if (!p.sick && hab && (p.job === o.lu || (s.has(p.id) && (p.job || p.t === 'menor' || dice(W, 'pasa' + p.id) < 0.4))))
      seEntera(W, p, p.job === o.lu ? 'trabaja' : 'puerta');
}
function enGondola(W, h) {
  const o = hechoHoy(W);
  if (!o || o.ve !== 'puerta' || o.lu !== PAPEL.super) return;
  const l = quedan(W, h).filter(p => p.age >= 18 && !p.sick);
  if (l.length) seEntera(W, l[Math.floor(dice(W, 'mandado' + h) * (l.length - 0.01))], PAPEL.super);
} // quien fue a comprar lo ve
const recienVen = W =>
  W.he
    ? W.p.filter(p => {
        const v = W.he.v[p.id];
        return v && !v.q && opina(p) && !p.away;
      })
    : [];
function leCuenta(W, p, k) {
  // a quién se lo cuenta: su casa, su familia de otra casa, sus amistades o la gente del trabajo
  const t =
    k === 'casa'
      ? deCasa(W, p.h).slice()
      : k === 'trabajo'
        ? W.p.filter(q => p.job && q.job === p.job)
        : (s => W.p.filter(q => s.has(q.id) && q.h !== p.h))(
            new Set(
              links(W)
                .filter(l => l[2] === (k === 'familia' ? 'fam' : 'ami') && (l[0] === p.id || l[1] === p.id))
                .map(l => (l[0] === p.id ? l[1] : l[0]))
            )
          );
  const n = t.filter(q => q !== p && seEntera(W, q, p.id)).length;
  W.he.cu.push([W.day, p.id, k, n]);
  return n;
}
const ACUENTA = { casa: 'los de su casa', familia: 'su familia', amigos: 'sus amistades', trabajo: 'la gente del trabajo' };
function porElHecho(W, p, d, F) {
  // lo que esta persona dijo que hace, si toca al súper o a contarlo; lo demás ya lo sabe aplicar decidenP
  const o = hechoHoy(W),
    a = W.a[p.h],
    u = [];
  if (!o || p.age < 13) return u;
  if (Number.isFinite(aNumero(d.super))) {
    const x = clamp(Math.round(aNumero(d.super)), 0, 30);
    a.sp = a.sp === undefined ? W.day + x : Math.min(a.sp, W.day + x);
    u.push(x ? `Va al súper en ${x} ${x > 1 ? 'días' : 'día'}` : 'Va al súper hoy');
  }
  for (const r of enLista(d.lleva).slice(0, 4)) {
    const i = aNumero(r && r.i),
      q = aNumero(r && r.x);
    if (!GOODS[i] || !(q > 0)) continue;
    const y = Math.min(q, consumoMensual(a, i) * 3 + 2);
    if (y < q) F.push(`llevar tanto de ${GOODS[i].n.toLowerCase()}: no entra en la casa`);
    (a.ll = a.ll || {})[i] = Math.max(a.ll[i] || 0, y);
    u.push(`Lleva de más: ${GOODS[i].n.toLowerCase()}`);
  }
  for (const k of enLista(d.cuenta).slice(0, 4))
    if (ACUENTA[k]) {
      const n = leCuenta(W, p, k);
      u.push(n ? `Se lo contó a ${ACUENTA[k]}` : `Se lo contó a ${ACUENTA[k]}, que ya sabían`);
    }
  return u;
}
function vanYa(W, H) {
  for (const h of H) {
    const a = W.a[h];
    if (a.sp !== W.day || cerrado(W, PAPEL.super) || malTiempo(W) || !quedan(W, h).length) continue;
    delete a.sp;
    a.us = W.day;
    a.fu = 1;
    shop(W, h);
  }
} // quien dijo «hoy», va hoy
