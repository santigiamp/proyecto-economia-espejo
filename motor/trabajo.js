/* El juego de la micro y la macro · Vacantes, búsquedas, sueldos y despidos. */
'use strict';

function payroll(W) {
  for (const p of W.p) {
    if (!p.job || !p.w) continue; const e = W.a[p.job], off = p.sick || p.leave, w = p.w * (off ? ru(W, 'lic', p.job) / 100 : 1), d = p.n + (off ? ', de licencia' : ', ' + p.pos.toLowerCase());
    if (p.job === 'gob') { const q = w * W.r.bon / 100; scrip(W, p.h, q, d); gpay(W, p.h, w - q, 'Sueldo', d); W.gw += w; }
    else if (priv(e)) { const x = fund(W, p.job, w); pay(W, p.job, p.h, x, 'Sueldo', d); if (x < w * .95) { e.bad += 2; if (!e.warn) { e.warn = 3; news(W, p.job, `${e.n} no llega a pagar los sueldos completos.`, 'mal'); } } }
    else pay(W, p.job, p.h, w, 'Sueldo', d);
  }
}

// ───────── mercado de trabajo ─────────
// Cada empleador conoce su planta, sus vacantes y los currículums que le dejaron; cada persona, lo que gana, lo que necesita y las búsquedas de las que se enteró.
function seek(W, e, n, why) { // abre una búsqueda; el sueldo que ofrece arranca en lo que paga hoy
  const a = W.a[e]; if (a.shut || e === 'igl') return; if (!a.op) { const z = W.tra && W.tra[craftOf(e)]; a.of = own(W, e) * (1 + .12 * Math.min(0, z ? z.p : 0)); a.opd = 0; news(W, e, `${a.n} busca a alguien${why || ''}. Ofrece cerca de $${N$(Math.round(HIRE[e][0] * a.of))}.`, 'regla'); } a.op = (a.op || 0) + n;
}
function quit(W, p, pos) { // deja su puesto, por la razón que sea; el empleador decide si lo cubre
  const e = p.job, a = W.a[e], w = p.w; p.job = null; p.w = 0; p.pos = pos; p.vac = 0; p.rw = w * .97; p.un = 0; if (!a || a.shut) return; if (e === 'gob' || STEADY.includes(e) || jobs(W, e).length === 0 || a.util > .7) if (e !== 'gob' && e !== 'igl') seek(W, e, 1, ' para reemplazar a ' + p.n);
}
function fire(W, e, who) {
  if (!who && W.pro.wk[e]) { for (const p of jobs(W, e)) p.w *= .97; news(W, e, `En ${W.a[e].n} prefirieron bajarse el sueldo antes que echar a alguien.`, 'regla'); return; }
  if (!who && sinDespido(W, e)) return;
  const all = jobs(W, e), l = who ? [who] : all.filter(p => !(W.own[e] && W.own[e][p.h] > .1 && !W.pro.wk[e]) && p.pos !== 'Intendente' && !p.fijo).sort((a, b) => b.since - a.since || a.w - b.w); if (all.length < 2 && !who || !l.length) return;
  let p = l[0]; if (e === 'gob' && !who) { const x = PUB.map(([k, , n]) => [l.filter(q => place(q) === k), n]).filter(z => z[0].length).sort((a, b) => b[0].length / b[1] - a[0].length / a[1])[0]; p = x[0][0]; }
  p.rw = p.w * .97; p.un = 0; p.job = null; p.w = 0; p.pos = 'Busca trabajo'; news(W, e, `${W.a[e].n} despidió a ${p.n} ${p.ap}.`, 'mal');
}
// Oficios: cada persona tiene uno (el último que hizo). Si sobra gente de un oficio, su sueldo afloja en todos los lugares que lo emplean; si falta, sube.
const craftOf = (e, p) => e === 'gob' ? (p ? (PUB.find(x => x[0] === place(p)) || PUB[4])[1] : PUB[4][1]) : HIRE[e][1], ENTRY = ['Albañil', 'Vendedor/a', 'Peón rural', 'Mozo/a', 'Repositor/a', 'Limpieza y cuidado', 'Operario/a', 'Soldador/a', 'Chofer', 'Operario/a de cantera'];
function crafts(W) { // foto del mes por oficio: n trabajan, u buscan, v vacantes, w sueldo medio, p presión sobre el sueldo (−1 sobra gente, 1 falta)
  const o = {}, g = k => o[k] || (o[k] = { n: 0, u: 0, v: 0, w: 0, p: 0 }); for (const p of W.p) { if (p.job && p.job !== 'igl') { p.of = craftOf(p.job, p); const z = g(p.of); z.n++; z.w += p.w; } else if (p.t === 'activo' && !p.job) { if (!p.of) p.of = ENTRY[Math.floor(dice(W, 'of' + p.id) * ENTRY.length * .999)]; g(p.of).u++; } }
  for (const e of [...FIRMS, ...BANKS, 'bc', 'gob']) if (W.a[e].op && !W.a[e].shut) g(craftOf(e)).v += W.a[e].op; for (const k in o) { const z = o[k]; z.w = z.n ? z.w / z.n : 0; z.p = clamp((z.v - Math.max(0, z.u - .5)) / Math.max(2, z.n), -1, 1); } return W.tra = o;
}
function workers(W, t, n) { // llega gente de un oficio y para en casas del pueblo hasta conseguir trabajo
  const es = [...FIRMS, ...BANKS, 'bc', 'gob'].filter(e => !W.a[e].shut && (e === 'gob' ? PUB.some(x => x[1] === t) : HIRE[e][1] === t)); if (!es.length) return false; const NM = ['Rubén', 'Elsa', 'Matías', 'Carina', 'Osvaldo', 'Noelia', 'Jonatan', 'Mirta', 'Cristian', 'Vanesa'], AP = ['Luque', 'Paz', 'Ríos', 'Sosa', 'Vega', 'Ponce', 'Molina', 'Ferreyra'];
  for (let i = 0; i < n; i++) { const h = live(W).filter(h => h !== 'h19' && h !== FIJA).sort((x, y) => W.a[x].np - W.a[y].np || (x < y ? -1 : 1))[0]; if (!h) return false; const p = person(W, h, NM[(i + W.nid) % 10], AP[(i * 3 + W.nid) % 8], 21 + Math.floor(dice(W, 'ed' + i) * 24), 'activo', 'Busca trabajo'); p.of = t; p.hu = 1; p.rw = HIRE[es[0]][0] * .97 * own(W, es[0]); }
  news(W, es[0], `Llegaron ${n} personas que buscan trabajo de ${t.toLowerCase()}. Paran en casas del pueblo.`, 'regla'); crafts(W); return true;
}
function wanted(W, t, n) { // los lugares que emplean ese oficio salen a buscar gente a la vez
  const es = [...FIRMS, ...BANKS].filter(e => !W.a[e].shut && HIRE[e][1] === t); if (!es.length) return false; for (let i = 0; i < n; i++) { const e = es[i % es.length]; setRule(W, 'pla', ru(W, 'pla', e) + 1, e); } return true;
}
function idle(W) { // de la inactividad a la búsqueda y al revés: apura no llegar a fin de mes o que falte gente; desanima buscar mucho tiempo sin suerte
  const k = W.r.s_ina / 100, tight = sum(Object.values(W.tra || {}).map(z => z.v)); if (!k) return;
  for (const p of W.p) { const a = W.a[p.h]; if (p.t === 'inactivo' && p.age >= 18 && p.age < W.r.jubi && !p.leave && dice(W, 'sale' + p.id) < k * (.012 + .008 * Math.min(4, tight)) * (a.cov < .95 || a.dep < .4 * (a.fijo || 400) ? 4 : 1)) { p.t = 'activo'; p.pos = 'Busca trabajo'; p.un = 0; news(W, p.h, `${p.n} ${p.ap} sale a buscar trabajo.`, ''); }
    else if (p.t === 'activo' && !p.job && !p.hu && p.un > 9 && a.dep > (a.fijo || 400) && dice(W, 'deja' + p.id) < .08 * k) { p.t = 'inactivo'; p.pos = 'En casa'; news(W, p.h, `${p.n} ${p.ap} dejó de buscar trabajo.`, 'mal'); } }
}
function market(W) {
  crafts(W); idle(W);
  const R = W.r, E = [...FIRMS, ...BANKS, 'bc', 'gob'].filter(e => !W.a[e].shut), un = W.p.filter(p => p.t === 'activo' && !p.job), flo = p => (Math.max(R.min, ru(W, 'seg', p.h) * 1.1) * W.gIdx + Math.max(0, W.a[p.h].fcs || 0) / Math.max(1, W.a[p.h].ae) * R.s_fre / 100) * 100 / ru(W, 'p_tra', p.h), cv = {};
  for (const p of un) { p.un = (p.un || 0) + 1; p.rw = Math.max(flo(p), (p.rw || 330 * W.wi) * (1 - R.s_res / 100)); for (let k = 0; k < 3; k++) { const e = E[Math.floor(dice(W, 'cv' + k + p.id) * E.length * .9999)]; cv[e] = (cv[e] || 0) + 1; } } // cada mes deja tres currículums
  for (const e of E) { const a = W.a[e]; a.cv = (a.cv === undefined ? .22 : a.cv) * .75 + (cv[e] || 0) * .25; }
  for (const e of E.sort((a, b) => W.a[b].of - W.a[a].of || 0)) {
    const a = W.a[e]; if (!a.op) continue; if (!a.opd++) continue; // el primer mes solo se corre la voz
    for (let k = a.op; k > 0; k--) {
      const l = W.p.filter(p => p.t === 'activo' && !p.sick && !p.leave && p.job !== e && p.job !== 'igl' && p.pos !== 'Intendente' && !(p.fijo && p.job) && (busca(p, e) || dice(W, 'ent' + e + p.id) < Math.max(R.s_ent, contact(W, e, p) ? R.s_con : 0) / 100 * (p.job ? .33 : 1) * (p.of === craftOf(e) ? 1 : 1 - R.s_ofi / 100))).map(p => [p, Math.max(HIRE[e][0] * (.78 + .5 * p.edu / 100) * a.of, R.min * W.gIdx)]).filter(([p, w]) => p.job ? (busca(p, e) ? w > p.w * .85 : w > p.w * (1 + R.s_mov / 100) && W.day - p.since > 180) && !(W.own[p.job] && W.own[p.job][p.h] > .1 && !W.pro.wk[p.job]) : w >= p.rw);
      a.apl = l.length; if (!l.length) { a.of *= 1 + (priv(a) && a.prof < 0 && a.dep < a.costM * .5 ? 0 : R.s_sal / 100); a.of = Math.min(a.of, own(W, e) * 1.6); break; }
      const [p, w] = l.map(x => [...x, score(W, x[0], e) + (x[0].of === craftOf(e) ? 20 : 0)]).sort((x, y) => y[2] - x[2])[0]; take(W, e, p, w); a.op--; if (l.length > 3) a.of *= 1 - R.s_sal / 200;
    }
  }
  if (R.ida) for (const p of un) if (!p.job && p.un > 6 && W.p.includes(p) && dice(W, 'ida' + p.id) < R.ida / 100) leave(W, p);
}
function take(W, e, p, w) {
  const old = p.job, w0 = p.w; let pos = HIRE[e][1]; if (e === 'gob') pos = PUB.map(([k, n, v]) => [jobs(W, 'gob').filter(q => place(q) === k).length / v, n]).sort((a, b) => a[0] - b[0])[0][1]; if (old) quit(W, p, '');
  p.job = e; p.since = W.day; p.un = 0; p.b = HIRE[e][0] * (.78 + .5 * p.edu / 100); p.k = .85 + .3 * p.edu / 100; p.w = w; p.pos = p.fijo ? 'Desarrollador de software con IA' : pos;
  news(W, e, old ? `${p.n} ${p.ap} deja ${W.a[old].n} por ${W.a[e].n}: pasa de $${N$(Math.round(w0))} a $${N$(Math.round(w))}.` : `${W.a[e].n} contrató a ${p.n} ${p.ap} por $${N$(Math.round(w))}.`, 'bien');
}
// para elegir a quién tomar pesan lo que sabe, tener computadora con internet y, si el trabajo queda lejos, el auto
const score = (W, p, e) => { const a = W.a[p.h]; return p.edu * .6 + (a.dur.compu && a.net ? W.r.s_com : 0) + (a.dur.auto ? (['hidro', 'estan', 'coop', 'acei', 'fab', 'cant', 'corr'].includes(e) ? 1 : .3) * W.r.s_aut : 0) + 22 * dice(W, 'cv' + e + p.id); };
function hire(W, e) { // la parroquia recibe al que manda el obispado
  if (e === 'igl') { const v = 'h19', own = !W.a[v].np; if (own) settle(W, v, 'Casa parroquial', 'Casa parroquial', null); if (own) W.a[v].alq = null; const p = person(W, v, ['José', 'Andrés', 'Pedro', 'Luis'][Math.floor(dice(W, 'cura') * 3.99)], '', 44, 'activo', 'Párroco'); p.job = 'igl'; p.b = 0; p.w = 0; p.edu = 60; news(W, 'igl', `Llegó ${p.n}, el nuevo párroco.`, 'bien'); return true; }
  return false;
}
