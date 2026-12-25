/* Economía Espejo · Leyes escritas con palabras propias y lo que decide cada uno.
   Una ley libre es una lista de reglas (W.nor[].reg) que el motor sabe hacer cumplir. Una decisión cambia solo lo que ese agente maneja. Toda la plata pasa por pay. */
'use strict';

const COMERCIOS = ['super', 'bar', 'ropa', 'tecno', 'farm', 'pelu', 'corr'];
const JUNTO = {
  hogares: ['los hogares', W => live(W)], empresas: ['las empresas', W => FIRMS.filter(f => !W.a[f].shut)], comercios: ['los comercios', W => COMERCIOS.filter(f => W.a[f] && !W.a[f].shut)],
  bancos: ['los bancos', W => BANKS.filter(b => !W.a[b].shut)], patrones: ['quienes dan trabajo', W => [...FIRMS, ...BANKS, 'bc', 'gob'].filter(f => !W.a[f].shut)]
};
const saldo = (W, id) => { const a = W.a[id]; return (a.dep || 0) + (a.cash || 0) + (a.usd && a.k === 'hogar' ? a.usd * W.tc : 0); };
const pasado = (W, id, s, q) => { const F = W.prev[id], t = low1(q); return F ? sum(Object.entries(F[s]).filter(([k]) => low1(k).includes(t)).map(x => x[1])) : 0; }, low1 = s => String(s).toLowerCase();
// Lo que se puede medir de cada uno: [nombre, cuenta, 1 si es plata]
const MIDE = {
  ingreso: ['lo que ingresó en el mes', (W, id) => W.a[id].k === 'hogar' ? W.a[id].y : W.a[id].rev || 0, 1], ahorro: ['la plata que tiene guardada', saldo, 1], patrimonio: ['todo lo que tiene', (W, id) => W.a[id].k === 'hogar' ? wealth(W, id) : saldo(W, id), 1],
  ventas: ['lo que vendió en el mes', (W, id) => W.a[id].rev || 0, 1], ganancia: ['lo que ganó en el mes', (W, id) => Math.max(0, W.a[id].k === 'hogar' ? 0 : W.a[id].prof || 0), 1], deuda: ['lo que debe', (W, id) => (W.a[id].loan || 0) + (W.a[id].hipo || 0) + (W.a[id].card || 0), 1],
  empleados: ['quienes trabajan ahí', (W, id) => jobs(W, id).length], personas: ['quienes viven ahí', (W, id) => W.a[id].np || 0], hijos: ['menores de 18', (W, id) => W.p.filter(p => p.h === id && p.age < 18).length], mayores: ['jubilados', (W, id) => W.p.filter(p => p.h === id && p.t === 'jubilado').length],
  desocupados: ['quienes buscan trabajo', (W, id) => W.p.filter(p => p.h === id && p.t === 'activo' && !p.job).length], tierras: ['lotes de campo', (W, id) => W.land.o.filter(o => o === id).length], casas: ['casas que alquila a otros', (W, id) => HH.filter(h => h !== id && W.a[h].prop === id).length], auto: ['autos', (W, id) => W.a[id].dur && W.a[id].dur.auto ? 1 : 0]
};
const mide = (W, id, m) => { if (MIDE[m]) return MIDE[m][1](W, id); const z = /^(paga|cobra):(.+)$/.exec(m || ''); return z ? pasado(W, id, z[1] === 'paga' ? 'out' : 'in', z[2]) : 0; };
const valeM = m => !!MIDE[m] || /^(paga|cobra):.{3,}$/.test(m || ''), plataM = m => !MIDE[m] || !!MIDE[m][2];
const valeQ = (W, s) => typeof s === 'string' && !!(JUNTO[s] || GROUPS[s] || W.a[s]);
function quien(W, s, si) { // a quiénes les toca hoy
  const l = [...new Set([].concat(s || []).flatMap(x => JUNTO[x] ? JUNTO[x][1](W) : GROUPS[x] ? live(W).filter(h => GROUPS[x][1](W, h)) : W.a[x] && !W.a[x].shut && (W.a[x].k !== 'hogar' || W.a[x].np) ? [x] : []))];
  return (si || []).length ? l.filter(id => si.every(c => { const v = mide(W, id, c.m); return c.o === '<' ? v < c.x : c.o === '=' ? Math.abs(v - c.x) < .5 : v > c.x; })) : l;
}
// ───────── las reglas que se pueden combinar ─────────
const tocaRegla = (W, r, id) => { // si una regla le llega a ese agente
  if (r.v === 'pago') return r.s === 'cobra' ? quien(W, r.de).includes(id) : quien(W, r.de, r.si).includes(id) && !(r.desde && mide(W, id, r.m) <= r.desde); if (r.v === 'prod') return r.a ? quien(W, r.a, r.si).includes(id) : id === 'super' || W.a[id].k === 'hogar'; if (r.v === 'palanca' && !r.a.length) return true; return quien(W, r.a, r.si).includes(id);
}, alcanza = (W, l, id) => !!W.a[id] && l.reg.some(r => tocaRegla(W, r, id));
const cum = (l, id) => l.cum && l.cum[id] !== undefined ? l.cum[id] / 100 : 1; // cuánto cumple cada uno
const normas = (W, v) => { const o = []; for (const l of W.nor || []) for (const r of l.reg) if (r.v === v) o.push([r, l]); return o; };
function cerrado(W, f, wd) { if (wd === undefined && !ABRE.has(f) && (f === 'gob' || f === 'bc' || FIRMS.includes(f) || BANKS.includes(f)) && calW(W, W.day).fer) return true; if (!(W.nor || []).length) return false; for (const [r, l] of normas(W, 'cierra')) if (r.d.includes(wd === undefined ? cal(W.day).wd : wd) && cum(l, f) >= .5 && quien(W, r.a, r.si).includes(f)) return true; return false; }
const diasCierra = (W, f) => (W.nor || []).length ? [0, 1, 2, 3, 4, 5, 6].filter(d => cerrado(W, f, d)).length : 0;
const PORMES = new Set(['hidro', 'fab', 'cant', 'estan', 'acei']), ABONO = new Set(['Boletos de colectivo', 'Internet y teléfono', 'Prepaga', 'Electricidad', 'Agua y cloacas', 'Gas']); // lo que se cobra o se produce de una vez por mes: ahí cuentan los días cerrados del mes, no si justo está cerrado ese día
const paro = (W, f) => W.cer && W.cer[f] ? Math.min(1, W.cer[f].filter(d => d > W.day - 30).length / 30) : 0; // qué parte del último mes estuvo cerrado del todo
function anotaCierre(W) { if (!(W.nor || []).length && !W.cer) return; for (const f of FIRMS) if (diasCierra(W, f) >= 7) ((W.cer = W.cer || {})[f] = W.cer[f] || []).push(W.day); for (const f in W.cer || {}) if (!(W.cer[f] = W.cer[f].filter(d => d > W.day - 30)).length) delete W.cer[f]; if (W.cer && !Object.keys(W.cer).length) delete W.cer; }
function jornada(W, f) { let k = PORMES.has(f) ? 1 - paro(W, f) : 1; if (!(W.nor || []).length) return k; for (const [r, l] of normas(W, 'jornada')) if (quien(W, r.a, r.si).includes(f)) k *= 1 + (r.x / 100 - 1) * cum(l, f); const n = diasCierra(W, f); return k * (n >= 7 && PORMES.has(f) ? 1 : 1 - n / 7); }
const vende = (W, f, q) => { const n = diasCierra(W, f); if (ABONO.has(q) && (n >= 7 || !n)) return 1 - paro(W, f); return !n ? 1 : n >= 7 || (f === 'bar' && cerrado(W, f)) ? 0 : 1 - .3 * n / 6; }; // la mayoría compra otro día; supuesto: tres de cada diez ventas de esos días se pierden
const marca = (W, f) => W.a[f].mk || 1; // cuánto decidió cobrar de más o de menos
function gondola(W, h) { // qué cambia en la góndola para ese hogar, por las leyes y por las ofertas del súper: null si nada
  const G = gondolaL(W, h), o = (W.nor || []).length ? normas(W, 'oferta') : []; if (!o.length) return G; const g = G || { p: W.ps.slice(), t: Array(N).fill(0), s: Array(N).fill(0), mx: Array(N).fill(1e9) }; g.d = Array(N).fill(0); for (const [r] of o) for (const i of r.g) { const k = 1 - (1 - g.d[i]) * (1 - r.x / 100); g.p[i] *= (1 - k) / (1 - g.d[i]); g.d[i] = k; } return g;
}
function gondolaL(W, h) { // solo por las leyes
  if (!(W.nor || []).length) return null; const L = normas(W, 'prod'); if (!L.length) return null; const t = Array(N).fill(0), mx = Array(N).fill(1e9), S = Array(N).fill(0);
  for (const [r, l] of L) { if (r.c === 'prohibe' && cum(l, 'super') < .5) continue; if (r.a && !quien(W, r.a, r.si).includes(h)) continue; for (const i of r.g) if (r.c === 'prohibe') mx[i] = 0; else if (r.c === 'racion') mx[i] = Math.min(mx[i], r.x * W.a[h].np * 7 / 30); else if (r.c === 'impuesto') t[i] += r.x / 100; else S[i] += r.x / 100; }
  return { p: W.ps.map((p, i) => p * Math.max(.02, 1 + t[i] - S[i])), t, s: S.map(x => Math.min(.98, x)), mx };
}
const paraP = (W, l) => { const t = l.he ? l.tit : 'Ley: ' + l.tit; return t.length > 46 ? t.slice(0, 45) + '…' : t; };
function saca(W, f, x) { const a = W.a[f]; if (a.k === 'gob') return x; if (a.k === 'bc' || a.k === 'ext') return x; if (a.k === 'banco') return Math.min(x, Math.max(0, a.res) * .6); return Math.min(x, a.dep * .95) >= x - .01 ? x : Math.min(a.dep * .95, x); }
const paga1 = (W, f, t, x, k) => f === t ? 0 : f === 'gob' ? gpay(W, t, x, k) : pay(W, f, t, saca(W, f, x), k);
function monto(W, r, id) { // cuánto le corresponde a ese agente
  if (r.u === '%') { const b = mide(W, id, r.m); return Math.max(0, Math.min(b, r.hasta || 1e12) - (r.desde || 0)) * r.x / 100; } return r.x * (r.m ? mide(W, id, r.m) : 1);
}
function leLlega(W, l, id) { // qué le cobra y qué le da una ley a ese agente, si todos cumplen: es lo que se le cuenta antes de que decida
  const z = { paga: { mes: 0, vez: 0 }, cobra: { mes: 0, vez: 0 }, base: {}, otras: [] };
  for (const r of l.reg) {
    if (r.v !== 'pago') { if (tocaRegla(W, r, id)) z.otras.push(r); continue; }
    const P = quien(W, r.de, r.s === 'cobra' ? null : r.si), C = quien(W, r.a, r.s === 'cobra' ? r.si : null), n = r.n === 'vez' ? 'vez' : 'mes', soyP = P.includes(id), soyC = C.includes(id); if (!P.length || !C.length || (!soyP && !soyC)) continue;
    if (r.s === 'cobra') { if (soyC) z.cobra[n] += sum(P.map(p => p === id ? 0 : monto(W, r, id) / P.length)); if (soyP) z.paga[n] += sum(C.map(c => c === id ? 0 : monto(W, r, c) / P.length)); if (soyC && r.m) z.base[r.m] = mide(W, id, r.m); continue; }
    const w = c => r.por ? Math.max(0, mide(W, c, r.por)) : W.a[c].k === 'hogar' ? W.a[c].np || 1 : 1, T = sum(C.map(w)); if (!T) continue; const x = monto(W, r, id);
    if (soyP) { z.paga[n] += x * (soyC ? 1 - w(id) / T : 1); if (r.m) z.base[r.m] = mide(W, id, r.m); } if (soyC) z.cobra[n] += sum(P.map(p => p === id ? 0 : monto(W, r, p))) * w(id) / T;
  }
  return z;
}
function cobraLey(W, r, l) { // hace el pago que manda la ley
  const k = paraP(W, l), P = quien(W, r.de, r.s === 'cobra' ? null : r.si), C = quien(W, r.a, r.s === 'cobra' ? r.si : null); if (!P.length || !C.length) return 0; let tot = 0;
  if (r.s === 'cobra') for (const c of C) { const x = monto(W, r, c) / P.length; for (const p of P) if (x > .01) tot += paga1(W, p, c, x * cum(l, p), k); }
  else { const w = C.map(c => r.por ? Math.max(0, mide(W, c, r.por)) : W.a[c].k === 'hogar' ? W.a[c].np || 1 : 1), T = sum(w); if (!T) return 0; for (const p of P) { const x = saca(W, p, monto(W, r, p) * cum(l, p)); if (x > .01) C.forEach((c, i) => { tot += paga1(W, p, c, x * w[i] / T, k); }); } } // se reparte por cabeza, o según la medida que diga la ley
  l.mov = (l.mov || 0) + tot; return tot;
}
function sueldos(W, r, l) { for (const e of quien(W, r.a, r.si)) for (const p of jobs(W, e)) if (p.w && e !== 'igl') { const t = r.c === 'piso' ? Math.max(p.w, r.x) : r.c === 'techo' ? Math.min(p.w, r.x) : p.w; p.w += (t - p.w) * cum(l, e); } }
const sinDespido = (W, e) => normas(W, 'empleo').some(([r, l]) => r.c === 'nodespide' && cum(l, e) >= .5 && quien(W, r.a, r.si).includes(e));
function reparte(W, r, l) { // lo que pasa del tope cambia de dueño: al Estado o a quien trabaja o vive ahí
  for (const id of quien(W, r.a, r.si)) { if (id === 'gob' || cum(l, id) < .5) continue; const L = r.c === 'tierras' ? W.land.o.map((o, k) => o === id ? k : -1).filter(k => k >= 0) : HH.filter(h => h !== id && W.a[h].prop === id && W.a[h].np); for (const k of L.slice(r.x)) if (r.c === 'tierras') expLand(W, k, r.para, r.pc); else expHome(W, k, r.para, r.pc); }
}
// ───────── revisar, sancionar y derogar ─────────
const lis = x => [].concat(x === undefined || x === null ? [] : x), num = x => typeof x === 'number' ? x : parseFloat(x);
function revisa(W, r) { // deja pasar solo lo que el motor entiende; devuelve la regla limpia o un motivo
  if (!r || typeof r !== 'object') return 'no se entiende'; const a = lis(r.a).filter(s => valeQ(W, s)), si = lis(r.si).filter(c => c && valeM(c.m) && Number.isFinite(num(c.x))).slice(0, 3).map(c => ({ m: c.m, o: ['<', '=', '>'].includes(c.o) ? c.o : '>', x: num(c.x) / (plataM(c.m) ? PESO : 1) })), x = num(r.x), o = { v: r.v, a }; if (si.length) o.si = si;
  if (r.v !== 'prod' && lis(r.a).length && !a.length) return 'no se sabe a quién le toca';
  const nn = [r.m, r.por, ...si.map(c => c.m)].find(m => !nombra(W, m)); if (nn) return `nadie paga ni cobra algo que se llame «${nn.replace(/^\w+:/, '')}»`;
  if (r.v === 'palanca') { const q = LEVERS.find(l => l.id === r.id); if (!q || q.a === 'sup' || q.a === 'cul' || !Number.isFinite(x)) return 'esa regla no existe'; const d = q.sc ? a.filter(s => GROUPS[s] || SCOPES[q.sc].includes(s)) : []; if (a.length && q.sc && !d.length && !a.some(s => JUNTO[s])) return 'esa regla no se puede aplicar a quien dice'; return { v: 'palanca', id: q.id, x: clamp(q.u === '$' ? x / PESO : x, q.min, q.max), a: d }; }
  if (r.v === 'pago') { const de = lis(r.de).filter(s => valeQ(W, s)); if (!de.length || !a.length || !(x > 0)) return 'falta quién paga, quién cobra o cuánto'; if (r.u === '%' && !valeM(r.m)) return 'no se sabe sobre qué se calcula'; Object.assign(o, { de, u: r.u === '%' ? '%' : '$', x: r.u === '%' ? Math.min(100, x) : x / PESO, s: r.s === 'cobra' ? 'cobra' : 'paga', n: r.n === 'vez' ? 'vez' : 'mes' }); if (valeM(r.m)) o.m = r.m; if (o.s === 'paga' && valeM(r.por)) o.por = r.por; for (const k of ['desde', 'hasta']) if (num(r[k]) > 0) o[k] = num(r[k]) / (plataM(r.m) ? PESO : 1); return o; }
  if (r.v === 'prod') { const g = lis(r.g).includes('todos') ? GOODS.map((_, i) => i) : [...new Set(lis(r.g).map(num).filter(i => GOODS[i]))]; if (!g.length || !['prohibe', 'racion', 'impuesto', 'subsidio'].includes(r.c) || (r.c !== 'prohibe' && !(x >= 0))) return 'no se sabe qué producto'; o.g = g; o.c = r.c; if (r.c !== 'prohibe') o.x = r.c === 'subsidio' ? Math.min(98, x) : r.c === 'impuesto' ? Math.min(500, x) : x; if (!a.length) delete o.a; return o; }
  if (r.v === 'oferta') { const g = lis(r.g).includes('todos') ? GOODS.map((_, i) => i) : [...new Set(lis(r.g).map(num).filter(i => GOODS[i]))]; return !g.length ? 'no se sabe qué producto' : x > 0 ? { v: 'oferta', a: ['super'], g, x: Math.min(90, x) } : 'no se sabe de cuánto es el descuento'; }
  if (!a.length) return 'no se sabe a quién le toca';
  if (r.v === 'cierra') { const d = [...new Set(lis(r.d).map(num).filter(n => n >= 0 && n <= 6))]; return d.length ? { ...o, d } : 'no se sabe qué días'; }
  if (r.v === 'jornada') return x > 0 ? { ...o, x: clamp(x, 20, 130) } : 'no se sabe cuántas horas';
  if (r.v === 'sueldo') return ['piso', 'techo'].includes(r.c) && x > 0 ? { ...o, c: r.c, x: x / PESO } : r.c === 'sube' && Number.isFinite(x) ? { ...o, c: 'sube', x: clamp(x, -80, 300) } : 'no se sabe cuánto';
  if (r.v === 'deuda') return x > 0 ? { ...o, x: Math.min(100, x) } : 'no se sabe cuánto';
  if (r.v === 'empleo') return r.c === 'nodespide' ? { ...o, c: r.c } : r.c === 'suma' && x ? { ...o, c: 'suma', x: clamp(Math.round(x), -8, 8) } : 'no se entiende';
  if (r.v === 'precio') return r.c === 'congela' || (r.c === 'cambia' && Number.isFinite(x)) ? { ...o, c: r.c, x: r.c === 'cambia' ? clamp(x, -80, 200) : 0 } : 'no se entiende';
  if (r.v === 'tope') return ['tierras', 'casas'].includes(r.c) && x >= 0 ? { ...o, c: r.c, x: Math.floor(x), pc: clamp(num(r.pc) || 0, 0, 150), para: r.para === 'trab' ? 'trab' : 'gob' } : 'no se sabe de qué ni cuánto';
  return 'el motor no sabe hacerlo cumplir';
}
const palancaA = (W, r) => { const q = LEVERS.find(l => l.id === r.id); return r.a.length && q.sc ? r.a.flatMap(s => GROUPS[s] ? [s] : [s]) : [null]; };
function sanciona(W, L) { // L: { tit, txt, reg, ctl, mul, meses }
  const reg = L.reg.filter(r => r && r.v); if (!reg.length) return false; W.nor = W.nor || []; const l = { id: W.lid++, d: W.day, tit: String(L.tit || 'Ley sin título').slice(0, 70), txt: String(L.txt || '').slice(0, 1200), reg: JSON.parse(JSON.stringify(reg)), cum: {}, ctl: clamp(num(L.ctl) || 0, 0, 100), mul: Math.max(0, num(L.mul) || 0), mov: 0, modo: L.modo || '' }; if (num(L.meses) > 0) l.fin = W.day + Math.round(num(L.meses) * 30.4); if (L.he) { l.he = 1; if (L.dias) l.fin = W.day + L.dias; } // he: no es una ley, es algo que pasa (hecho.js)
  for (const r of l.reg) {
    if (r.v === 'palanca') { r.old = palancaA(W, r).map(a => [a, a ? (W.ov[r.id] && W.ov[r.id][a] !== undefined ? W.ov[r.id][a] : null) : W.r[r.id]]); for (const a of palancaA(W, r)) setRule(W, r.id, r.x, a); }
    if (r.v === 'precio') { r.p0 = {}; for (const f of quien(W, r.a, r.si)) { if (r.c === 'cambia') { r.p0[f] = marca(W, f); W.a[f].mk = clamp(marca(W, f) * (1 + r.x / 100), .2, 3); } else r.p0[f] = W.px[f]; } }
    if (r.v === 'empleo' && r.c === 'suma') { r.p0 = {}; for (const f of quien(W, r.a, r.si)) { r.p0[f] = 1; setRule(W, 'pla', clamp(ru(W, 'pla', f) + r.x, -8, 8), f); } }
  }
  W.nor.push(l); if (l.he) return l; W.acts.unshift({ d: W.day, on: 1, x: l.tit }); W.acts.length = Math.min(W.acts.length, 60); news(W, 'gob', `El Congreso sancionó: ${l.tit}.`, 'regla'); return l;
}
function unaVez(W, l) { // lo que la ley hace en el acto, cuando ya se sabe cuánto cumple cada uno
  if (l.hecho) return; l.hecho = 1; for (const r of l.reg) {
    if (r.v === 'tope') reparte(W, r, l);
    if (r.v === 'pago' && r.n === 'vez') cobraLey(W, r, l); if (r.v === 'sueldo') { if (r.c === 'sube') { for (const e of quien(W, r.a, r.si)) for (const p of jobs(W, e)) if (e !== 'igl') p.w *= 1 + r.x / 100 * cum(l, e); } else sueldos(W, r, l); }
    if (r.v === 'deuda') for (const id of quien(W, r.a, r.si)) { const a = W.a[id], b = W.a[a.bank]; if (!b) continue; for (const f of ['loan', 'hipo', 'card']) { const x = (a[f] || 0) * r.x / 100; if (x > 0) { a[f] -= x; a.cum += x; b.loans -= x; b.cum -= x; l.mov += x; } } }
  }
}
function deroga(W, id) {
  const l = (W.nor || []).find(x => x.id === id); if (!l) return false; W.nor = W.nor.filter(x => x !== l);
  for (const r of l.reg) { if (r.v === 'palanca') for (const [a, v] of r.old || []) { if (a ? W.ov[r.id] && W.ov[r.id][a] === r.x : W.r[r.id] === r.x) setRule(W, r.id, v, a); } if (r.v === 'precio' && r.c === 'cambia') for (const f in r.p0) W.a[f].mk = r.p0[f]; if (r.v === 'empleo' && r.c === 'suma') for (const f in r.p0) setRule(W, 'pla', clamp(ru(W, 'pla', f) - r.x, -8, 8), f); }
  if (l.he) return true; W.acts.unshift({ d: W.day, on: 0, x: l.tit }); W.acts.length = Math.min(W.acts.length, 60); news(W, 'gob', `El Congreso derogó: ${l.tit}.`, 'regla'); return true;
}
const nombra = (W, m) => { const z = /^(paga|cobra):(.+)$/.exec(m || ''), P = Object.values(W.prev || {}); return !z || !P.length || P.some(F => Object.keys(F[z[1] === 'paga' ? 'out' : 'in'] || {}).some(k => low1(k).includes(low1(z[2])))); }; // si alguien pagó o cobró el mes pasado algo que se llame así
const conceptos = (W, s) => [...new Set(live(W).flatMap(h => Object.keys((W.prev[h] || {})[s] || {})))].sort(); // cómo se llaman las cosas que pagan ('out') o cobran ('in') las casas
function normasDia(W, due) { // cada día: lo que recién entra en vigencia, lo que vence, y el día 22 los pagos y los controles del mes
  if (!(W.nor || []).length) return; for (const l of W.nor.slice()) { unaVez(W, l); if (l.fin && W.day >= l.fin) { deroga(W, l.id); continue; } if (!due(22)) continue;
    for (const r of l.reg) if (r.v === 'pago' && r.n === 'mes') cobraLey(W, r, l); else if (r.v === 'sueldo' && r.c !== 'sube') sueldos(W, r, l); else if (r.v === 'tope') reparte(W, r, l);
    if (l.ctl && l.mul) for (const id in l.cum) if (l.cum[id] < 100 && W.a[id] && priv(W.a[id]) && alcanza(W, l, id) && dice(W, 'ctl' + l.id + id) < l.ctl / 100 * (1 - l.cum[id] / 100)) { const x = pay(W, id, 'gob', Math.min(l.mul, W.a[id].dep * .5), 'Multa'); l.mu = (l.mu || 0) + x; news(W, id, `${W.a[id].n} pagó una multa por no cumplir: ${l.tit}.`, 'mal'); } }
}
const topePx = (W, f) => { let m = 1e12; for (const [r] of normas(W, 'precio')) if (r.c === 'congela' && r.p0 && r.p0[f] !== undefined) m = Math.min(m, r.p0[f]); return m; };
// ───────── lo que decide cada uno ─────────
const propias = (W, id) => { const k = W.a[id] && W.a[id].k; return LEVERS.filter(l => l.id !== 'clu' && l.id !== 'lle' && l.id !== 'ida' && l.id !== 'env' && l.id !== 'par' && l.id !== 'pla' && !(id === FIJA && (l.id === 'vic' || l.id === 'sol')) && (l.a === id || (l.a === 'hh' && k === 'hogar' && l.sc === 'hh') || (l.a === 'bancos' && k === 'banco') || (l.a === 'emps' && l.sc && SCOPES[l.sc].includes(id)))); };
const ponePx = f => (PRICED.includes(f) && !UTIL.includes(f)) || ['super', 'dist', 'coop', 'hidro'].includes(f);
const suyaDe = (l, id) => l.sc && SCOPES[l.sc].includes(id) ? id : null;
function decide(W, id, D, mudo) { // aplica una decisión y devuelve qué cambió: [qué, antes, después, palanca]
  const a = W.a[id], H = [], F = lis(D && D.f).slice(); if (!a || !D) return H; const L = propias(W, id); // F: lo que quiso y no se pudo
  for (const q of lis(D.reg).slice(0, 6)) { const l = q && L.find(l => l.id === q.id), x = q && num(q.x); if (!l || !Number.isFinite(x)) continue; const w = suyaDe(l, id), v0 = ru(W, l.id, w), v = clamp(l.u === '$' ? x / PESO : x, l.min, l.max); tope(F, l, x, v); if (Math.abs(v - v0) < 1e-6) continue; if (l.id === 'flo' && v) { setRule(W, 'cra', 0); delete W.fl; } setRule(W, l.id, v, w); const v1 = ru(W, l.id, w); if (v1 !== v0) H.push([l.l, v0, v1, l.id]); }
  if (num(D.precio) && !ponePx(id)) F.push('cambiar sus precios: no los fija este lugar'); if (ponePx(id) && num(D.precio)) { const m0 = marca(W, id), m1 = m0 * (1 + num(D.precio) / 100); a.mk = clamp(m1, .5, 2); if (Math.abs(a.mk - m1) > .005) F.push(`mover sus precios ${Math.round(num(D.precio))}%: se pudo ${Math.round((a.mk / m0 - 1) * 100)}%`); if (a.mk !== m0) H.push(['Precios', m0 * 100, a.mk * 100, 'mk']); }
  if (D.iva !== undefined && D.iva !== null && Number.isFinite(num(D.iva)) && tocaIVA(W, id)) { const x = clamp(num(D.iva), 0, 100), z = pasoIVA(W, id), v0 = a.tx === undefined || Math.abs(marca(W, id) / a.tm - 1) > .001 ? clamp(z.movio / z.todo * 100, -100, 200) : a.tx; a.mk = a.tm; /* la parte se cuenta desde antes del cambio, así que incluye lo que ya había movido */ a.tx = x; a.tk = a.t0 + (a.tv - a.t0) * x / 100; if (Math.abs(x - v0) >= 1) H.push(['Cuánto del cambio del IVA pasa a sus precios', v0, x, 'tra']); }
  if (SCOPES.emp.includes(id) && num(D.empleo)) { const n = clamp(Math.round(num(D.empleo)), -5, 5), p0 = ru(W, 'pla', id), p1 = clamp(p0 + n, -8, 8); if (p1 !== p0) { setRule(W, 'pla', p1, id); H.push(['Puestos', jobs(W, id).length, jobs(W, id).length + p1 - p0, 'pla']); } }
  if (id === 'bc' && num(D.dolar) > 0) { const v0 = W.tc / TC0 * DOLAR; dolar(W, 'fijo', num(D.dolar)); const v = W.tc / TC0 * DOLAR; if (Math.abs(v - num(D.dolar)) > 1) F.push(`llevar el dólar a $ ${Math.round(num(D.dolar))}: quedó en $ ${Math.round(v)}`); H.push(['Dólar', v0, v, 'tcb']); }
  if (D.planta) { const c = limpiaPlanta(W, id, D.planta); if (c) { a.cri = c; H.push(['Cuándo toma gente', 0, 0, 'cri']); } }
  if (D.gasto && a.k === 'hogar') { const g0 = gastaTot(a, gastoDe(W, a)); for (const p of deLaCasa(W, id)) { const c = limpiaGasto(W, id, D.gasto); if (c) { p.cri = c; W.cri = 1; } } const g1 = gastaTot(a, gastoDe(W, a)); if (Math.abs(g1 - g0) >= .5) H.push(['Cuánto gasta', g0, g1, 'gto']); }
  for (const q of lis(D.gente).slice(0, 4)) { const r = sobreGente(W, id, [q]), p = W.p.find(p => p.id === num(q && q.id)); H.push(...r); if (!r.length && p) F.push(`${{ sueldo: 'cambiarle el sueldo', despide: 'despedir', encarga: 'dejar a cargo' }[q.k] || 'decidir sobre'} a ${p.n}: no se pudo`); } if (a.k !== 'hogar') cita(W, a, D.vuelve);
  if (D.cumple !== undefined && Number.isFinite(num(D.cumple))) { const l = (W.nor || []).find(l => l.id === D.ley); if (l && id !== 'gob') { const c = clamp(num(D.cumple), 0, 100); l.cum[id] = c; if (c < 100) H.push(['Cumple la ley', 100, c, 'cum']); } }
  if (!mudo || H.length) deja(W, { d: W.day, id, x: String(D.dice || '').slice(0, 500), h: H, ...noSabe(D, F) }); return H;
}
const cita = (W, x, v) => { delete x.vol; const n = v && num(v.dias); if (Number.isFinite(n) && v.x) x.vol = { d: W.day + Math.round(clamp(n, 7, 365)), x: String(v.x).slice(0, 140), ...(v.si ? { si: 1 } : {}) }; }; // dijo que lo decide más adelante: ese día se le vuelve a preguntar
const tope = (F, l, x, v) => { const y = l.u === '$' ? v * PESO : v; if (Math.abs(x - y) > Math.abs(y) * .01 + .01) F.push(`llevar «${l.l}» a ${Math.round(x * 10) / 10}: el límite es ${Math.round(y * 10) / 10}`); };
const noSabe = (D, F) => { const c = l => lis(l).map(x => String(x).slice(0, 140).replace(/\.$/, '')).filter(Boolean).slice(0, 3), o = {}; for (const [k, l] of [['n', D.no], ['f', F], ['s', D.si], ['sc', D.sc]]) { const x = c(l); if (x.length) o[k] = x; } return o; }; // lo que alguien dijo que hace y no pasó. n: el motor no lo sabe hacer; f: no se pudo; s: depende de algo que todavía no pasó; sc: nunca dijo cuánto
function deja(W, e) { W.dic = W.dic || []; W.dic.unshift(e); W.dic.length = Math.min(W.dic.length, 2000); } // tiene que entrar un año entero de decisiones: de ahí sale el resumen del experimento
// ───────── lo que decide cada persona ─────────
const caracter = (W, p) => p.fi ? Ficha.frases(W, p).slice(0, 4) : []; // lo más marcado de cada uno (ficha.js), corrido por la cultura en que vive
const opina = p => p.age >= 6, peso = p => p.age >= 18 ? 1 : p.age >= 13 ? .35 : .1; // cuánto pesa cada uno en lo que hace su casa
const PLANES = { // proyectos de vida: [cómo se dice, qué hace el motor con eso]
  trabajo: ['cambiar de trabajo', 'se postula en ese lugar cada vez que buscan gente'], estudiar: ['estudiar', 'aprende más rápido mientras siga con eso, y con el tiempo cobra más'], auto: ['tener un auto', 'su casa lo compra cuando junta la plata'], viaje: ['irse de vacaciones', 'viaja la casa entera cuando junta la plata'],
  hijo: ['tener un hijo', 'llega a los nueve meses si lo mantiene'], jubila: ['jubilarse', 'deja su puesto en un par de meses; desde los 60'], irse: ['irse del pueblo', 'se va a los dos meses si no cambia de idea']
};
const busca = (p, e) => !!p.pl && p.pl.k === 'trabajo' && p.pl.e === e;
function planea(W, p, q) { // toma o deja un proyecto; solo lo que esa persona puede encarar
  if (!q || typeof q !== 'object') return true; if (q.k === 'nada') { delete p.pl; return true; } const h = W.a[p.h], ok = { trabajo: () => p.age >= 18 && p.age < 70 && !p.fijo && p.job !== 'igl' && p.pos !== 'Intendente' && W.a[q.e] && SCOPES.emp.includes(q.e) && q.e !== 'igl' && q.e !== p.job && !W.a[q.e].shut, estudiar: () => p.age >= 14, auto: () => p.age >= 18 && !h.dur.auto, viaje: () => p.age >= 18, hijo: () => p.age >= 18 && p.age < 45 && !p.fijo && p.job !== 'igl' && W.p.some(x => x.h === p.h && x.par !== undefined && x.id !== p.id), jubila: () => p.age >= 60 && p.t === 'activo' && !p.fijo && p.job !== 'igl', irse: () => p.age >= 18 && !p.fijo && p.job !== 'igl' }[q.k];
  if (!ok || !ok()) return false; if (p.pl && p.pl.k === q.k && p.pl.e === (q.k === 'trabajo' ? q.e : undefined)) { if (q.x) p.pl.x = String(q.x).slice(0, 90); return true; } p.pl = { k: q.k, x: String(q.x || '').slice(0, 90), d: W.day }; if (q.k === 'trabajo') p.pl.e = q.e; return true;
}
function proyectos(W) { // una vez por mes, cada uno avanza con lo suyo
  for (const p of W.p.slice()) { const q = p.pl; if (!q || !W.p.includes(p)) continue; const a = W.a[p.h], t = W.day - q.d, fijo = a.fijo || 400; let hecho = '';
    if (q.k === 'trabajo') { if (p.job === q.e) hecho = `Empezó a trabajar en ${W.a[q.e].n}`; else if (!W.a[q.e] || W.a[q.e].shut) delete p.pl; }
    else if (q.k === 'estudiar') { const n = Math.min(100, p.edu + .3), g = n - p.edu; p.edu = n; if (p.job && p.w) { const k = 1 + g * .004; p.k *= k; p.b *= k; p.w *= k; } if (t > 730) hecho = 'Terminó de estudiar'; }
    else if (q.k === 'auto') { if (a.dur.auto) hecho = 'Ya tiene auto en su casa'; else if (a.dep > durP(W, 'auto') + fijo && buyDur(W, p.h, 'auto')) hecho = 'Se compró el auto'; }
    else if (q.k === 'viaje') { if (t > 20 && a.dep > fijo * 3 && !W.trips.some(z => z.h === p.h) && plan(W, p.h, null, W.day + 8, W.day + 18, 'avion')) hecho = 'Se fue de vacaciones'; }
    else if (q.k === 'hijo') { if (t >= 260 && life(W, 'hijo', p.h)) hecho = 'Tuvo un hijo'; }
    else if (q.k === 'jubila') { if (t >= 50 && life(W, 'jubila', 'p' + p.id)) hecho = 'Se jubiló'; }
    else if (q.k === 'irse') { if (t >= 55 && !life(W, 'seva', 'p' + p.id)) delete p.pl; }
    if (hecho) { p.dj = [{ d: W.day, x: hecho, l: '', f: 1 }, ...(p.dj || [])].slice(0, 5); delete p.pl; } }
}
function decidenP(W, L, ley) { // cada persona decide; su casa hace lo que resulta de todos los que viven ahí
  const l = (W.nor || []).find(l => l.id === ley), casa = {}, G0 = {}, P = []; for (const d of lis(L)) { const p = d && W.p.find(p => p.id === num(d.id)); if (!p || !opina(p) || P.some(x => x.p === p)) continue; let nuevo = 0; const F = lis(d.f).slice(), s = propias(W, p.h), q = [], le = l && alcanza(W, l, p.h);
    for (const r of lis(d.reg).slice(0, 3)) { const k = r && s.find(l => l.id === r.id && l.u !== 'on'), x = r && num(r.x); if (!k || !Number.isFinite(x) || q.some(z => z[3] === k.id)) continue; const v0 = ru(W, k.id, p.h), v = clamp(k.u === '$' ? x / PESO : x, k.min, k.max); tope(F, k, x, v); if (Math.abs(v - v0) > 1e-6) q.push([k.l, v0, v, k.id]); }
    const cr = tieneCri(p) ? limpiaGasto(W, p.h, d.gasto) : null; if (cr) { const a = W.a[p.h], n0 = !p.cri, g0 = gastaTot(a, gastaP(W, a, p)); if (!(p.h in G0)) G0[p.h] = gastaTot(a, gastoDe(W, a)); p.cri = cr; W.cri = 1; const g1 = gastaTot(a, gastaP(W, a, p)); if (Math.abs(g1 - g0) >= .5) q.push(['Cuánto gasta', g0, g1, 'gto']); else if (n0) nuevo = 1; }
    for (const r of lis(d.compra).slice(0, 4)) { const f = r && r.id, x = r && num(r.x); if (!ELIGE.includes(f) || !W.a[f] || !Number.isFinite(x) || p.age < 13 || q.some(z => z[3] === 'va:' + f)) continue; const v0 = va(W, p.h, f) * 100, v = clamp(x, f === 'super' ? 60 : 0, 200); if (Math.abs(v - x) > 1) F.push(f === 'super' && v > x ? 'comprar tan poco en el súper: en la casa hay que comer' : `comprar tanto en ${W.a[f].n}: se pudo hasta el doble de siempre`); if (Math.abs(v - v0) >= 1) q.push([`Compras en ${W.a[f].n}`, v0, v, 'va:' + f]); }
    const qj = []; for (const r of lis(d.reclamo).slice(0, 2)) { const f = r && r.id; if (!FIRMS.includes(f) || p.age < 13 || p.job === f || !r.x) continue; const x = String(r.x).slice(0, 140); (W.a[f].qj = W.a[f].qj || []).unshift({ d: W.day, w: p.id, h: p.h, x }); W.a[f].qj.length = Math.min(W.a[f].qj.length, 40); qj.push(`Le reclamó a ${W.a[f].n}: «${x}»`); }
    const pg = clamp(num(d.paga) || 0, 0, 100), D0 = mide(W, p.h, 'deuda'); if (p.age >= 18 && pg && D0 > .5) q.push(['Deuda con el banco', D0, D0 * (1 - pg / 100), 'deu']); const c = le && p.age >= 13 && Number.isFinite(num(d.cumple)) ? p.fijo ? 100 : clamp(num(d.cumple), 0, 100) : undefined; if (c !== undefined) (l.cp = l.cp || {})[p.id] = c; const x = String(d.dice || '').slice(0, 400);
    p.dj = [{ d: W.day, x, l: l ? l.tit : '', c }, ...(p.dj || [])].slice(0, 5); if (d.oy) p.oy = d.oy; cita(W, p, d.vuelve); if (planea(W, p, d.plan) === false) F.push(`${(PLANES[d.plan.k] || ['su proyecto'])[0]}: hoy no puede`); let u = [...qj, ...suRato(W, p, d), ...porElHecho(W, p, d, F)]; if (!u.length) u = null; if (num(d.pide) > 0 && p.w) { const r = pideAumento(W, p, num(d.pide)); if (r) (u = u || []).push(r.x ? `Pidió un aumento y ${r.j.n} le dio ${Math.max(1, Math.round(r.x))}%` : `Pidió un aumento y ${r.j.n} le dijo que no: ${r.q}`); } if (nuevo) (u = u || []).push('Dijo con qué criterio gasta'); (casa[p.h] = casa[p.h] || []).push([p, q]); P.push({ p, x, q, c, u, d, F }); }
  const R = {}; for (const h in casa) { const G = W.p.filter(p => p.h === h && opina(p)), T = sum(G.map(peso)), k = {}, reg = []; for (const [p, q] of casa[h]) for (const z of q) (k[z[3]] = k[z[3]] || [z[1], 0])[1] += (z[2] - z[1]) * peso(p) / T;
    const deu = k.deu, com = []; delete k.deu; delete k.gto; for (const id in k) if (id.startsWith('va:')) { const f = id.slice(3), v = Math.round(k[id][0] + k[id][1]), a = W.a[h]; if (Math.abs(v - k[id][0]) >= 1) { (a.va = a.va || {})[f] = v / 100; com.push([`Compras en ${W.a[f].n}`, k[id][0], v, id]); } delete k[id]; }
    for (const id in k) { const v = Math.round((k[id][0] + k[id][1]) * 10) / 10; if (v !== k[id][0]) reg.push([id, v]); } const D = { reg: reg.map(([id, v]) => ({ id, x: LEVERS.find(l => l.id === id).u === '$' ? v * PESO : v })), ley }; if (l && l.cp && alcanza(W, l, h)) { const V = G.filter(p => l.cp[p.id] !== undefined); if (V.length) D.cumple = Math.round(sum(V.map(p => peso(p) * l.cp[p.id])) / sum(V.map(peso))); } R[h] = decide(W, h, D, true); R[h].push(...com); if (h in G0) { const g1 = gastaTot(W.a[h], gastoDe(W, W.a[h])); if (Math.abs(g1 - G0[h]) >= .5) R[h].push(['Cuánto gasta', G0[h], g1, 'gto']); } if (deu) { const a = W.a[h], d0 = mide(W, h, 'deuda'); let x = Math.min(-deu[1], a.dep - (a.fijo || 0)); for (const f of ['card', 'loan', 'hipo']) if (x > 0) x -= repay(W, h, x, f); const d1 = mide(W, h, 'deuda'); if (d0 - d1 > .5) R[h].push(['Deuda con el banco', d0, d1, 'deu']); if (d0 - d1 < -deu[1] - 1) for (const z of P) if (z.p.h === h && z.q.some(y => y[3] === 'deu')) z.F.push(`pagar ${N$(-deu[1])} de deuda: a la casa le alcanzó para ${N$(d0 - d1)}`); } }
  for (const z of P.reverse()) deja(W, { d: W.day, id: z.p.h, w: z.p.id, x: z.x, h: z.q, c: z.c, ...(z.u ? { z: z.u } : {}), ...noSabe(z.d, z.F) }); if (hechoHoy(W)) vanYa(W, Object.keys(casa)); return R;
}
