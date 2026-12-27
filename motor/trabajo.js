/* Economía Espejo · Vacantes, búsquedas, sueldos y despidos. */
'use strict';

function payroll(W) {
  for (const p of W.p) {
    if (!p.job || !p.w) continue;
    const e = W.a[p.job],
      off = p.sick || p.leave,
      w = p.w * (off ? reglaPara(W, 'lic', p.job) / 100 : 1),
      d = p.n + (off ? ', de licencia' : ', ' + p.pos.toLowerCase());
    if (p.job === 'gob') {
      const q = (w * W.r.bon) / 100;
      scrip(W, p.h, q, d);
      pagaElEstado(W, p.h, w - q, 'Sueldo', d);
      W.gw += w;
    } else if (tieneCuentaPropia(e)) {
      const x = reunePlata(W, p.job, w);
      pay(W, p.job, p.h, x, 'Sueldo', d);
      if (x < w * 0.95) {
        e.bad += 2;
        if (!e.warn) {
          e.warn = 3;
          news(W, p.job, `${e.n} no llega a pagar los sueldos completos.`, 'mal');
        }
      }
    } else pay(W, p.job, p.h, w, 'Sueldo', d);
  }
}

// ───────── mercado de trabajo ─────────
// Cada empleador conoce su planta, sus vacantes y los currículums que le dejaron; cada persona, lo que gana, lo que necesita y las búsquedas de las que se enteró.
function abreBusqueda(W, e, n, why) {
  // abre una búsqueda; el sueldo que ofrece arranca en lo que paga hoy
  const a = W.a[e];
  if (a.shut || e === 'igl') return;
  if (!a.op) {
    const z = W.tra && W.tra[craftOf(e)];
    a.of = subaDeSueldos(W, e) * (1 + 0.12 * Math.min(0, z ? z.p : 0));
    a.opd = 0;
    news(W, e, `${a.n} busca a alguien${why || ''}. Ofrece cerca de $${plataAbreviada(Math.round(HIRE[e][0] * a.of))}.`, 'regla');
  }
  a.op = (a.op || 0) + n;
}
function dejaElPuesto(W, p, pos) {
  // deja su puesto, por la razón que sea; el empleador decide si lo cubre
  const e = p.job,
    a = W.a[e],
    w = p.w;
  p.job = null;
  p.w = 0;
  p.pos = pos;
  p.vac = 0;
  p.rw = w * 0.97;
  p.un = 0;
  if (!a || a.shut) return;
  if (e === 'gob' || STEADY.includes(e) || empleadosDe(W, e).length === 0 || repone(W, e))
    if (e !== 'gob' && e !== 'igl') abreBusqueda(W, e, 1, ' para reemplazar a ' + p.n);
}
function despide(W, e, who) {
  if (!who && W.pro.wk[e]) {
    for (const p of empleadosDe(W, e)) p.w *= 0.97;
    news(W, e, `En ${W.a[e].n} prefirieron bajarse el sueldo antes que echar a alguien.`, 'regla');
    return;
  }
  if (!who && sinDespido(W, e)) return;
  const all = empleadosDe(W, e),
    l = who
      ? [who]
      : all
          .filter(p => !(W.own[e] && W.own[e][p.h] > 0.1 && !W.pro.wk[e]) && p.pos !== 'Intendente' && !p.fijo)
          .sort((a, b) => b.since - a.since || a.w - b.w);
  if ((all.length < 2 && !who) || !l.length) return;
  let p = l[0];
  if (e === 'gob' && !who) {
    const x = PUB.map(([k, , n]) => [l.filter(q => place(q) === k), n])
      .filter(z => z[0].length)
      .sort((a, b) => b[0].length / b[1] - a[0].length / a[1])[0];
    p = x[0][0];
  }
  p.rw = p.w * 0.97;
  p.un = 0;
  p.job = null;
  p.w = 0;
  p.pos = 'Busca trabajo';
  news(W, e, `${W.a[e].n} despidió a ${p.n} ${p.ap}.`, 'mal');
}
// Oficios: cada persona tiene uno (el último que hizo). Si sobra gente de un oficio, su sueldo afloja en todos los lugares que lo emplean; si falta, sube.
const craftOf = (e, p) => (e === 'gob' ? (p ? (PUB.find(x => x[0] === place(p)) || PUB[4])[1] : PUB[4][1]) : HIRE[e][1]),
  ENTRY = [
    'Albañil',
    'Vendedor/a',
    'Peón rural',
    'Mozo/a',
    'Repositor/a',
    'Limpieza y cuidado',
    'Operario/a',
    'Soldador/a',
    'Chofer',
    'Operario/a de cantera'
  ];
function crafts(W) {
  // foto del mes por oficio: n trabajan, u buscan, v vacantes, w sueldo medio, p presión sobre el sueldo (−1 sobra gente, 1 falta)
  const o = {},
    g = k => o[k] || (o[k] = { n: 0, u: 0, v: 0, w: 0, p: 0 });
  for (const p of W.p) {
    if (p.job && p.job !== 'igl') {
      p.of = craftOf(p.job, p);
      const z = g(p.of);
      z.n++;
      z.w += p.w;
    } else if (p.t === 'activo' && !p.job) {
      if (!p.of) p.of = ENTRY[Math.floor(dice(W, 'of' + p.id) * ENTRY.length * 0.999)];
      g(p.of).u++;
    }
  }
  for (const e of [...firmas(W), ...BANKS, 'bc', 'gob']) if (W.a[e].op && !W.a[e].shut) g(craftOf(e)).v += W.a[e].op;
  for (const k in o) {
    const z = o[k];
    z.w = z.n ? z.w / z.n : 0;
    z.p = clamp((z.v - Math.max(0, z.u - 0.5)) / Math.max(2, z.n), -1, 1);
  }
  return (W.tra = o);
}
function workers(W, t, n) {
  // llega gente de un oficio y para en casas del pueblo hasta conseguir trabajo
  const es = [...firmas(W), ...BANKS, 'bc', 'gob'].filter(
    e => !W.a[e].shut && (e === 'gob' ? puestos(W).some(x => x[1] === t) : HIRE[e][1] === t)
  );
  if (!es.length) return false;
  for (let i = 0; i < n; i++) {
    const h = hogaresHabitados(W)
      .filter(h => h !== 'h19' && h !== FIJA)
      .sort((x, y) => W.a[x].np - W.a[y].np || (x < y ? -1 : 1))[0];
    if (!h) return false;
    const e0 = 21 + Math.floor(dice(W, 'ed' + i) * 24),
      q = Ficha.familia((W.seed || 1) ^ (W.az || 0), 'of' + W.nid, { tipo: 'solo', nv: 1, ya: usados(W) }).l[0],
      p = person(W, h, q.n, q.ap, e0, 'activo', 'Busca trabajo', { mu: q.mu, ge: q.ge });
    p.of = t;
    p.hu = 1;
    p.rw = HIRE[es[0]][0] * 0.97 * subaDeSueldos(W, es[0]);
  }
  news(W, es[0], `Llegaron ${n} personas que buscan trabajo de ${t.toLowerCase()}. Paran en casas del pueblo.`, 'regla');
  crafts(W);
  return true;
}
function wanted(W, t, n) {
  // los lugares que emplean ese oficio salen a buscar gente a la vez
  const es = [...firmas(W), ...BANKS].filter(e => !W.a[e].shut && HIRE[e][1] === t);
  if (!es.length) return false;
  for (let i = 0; i < n; i++) {
    const e = es[i % es.length];
    setRule(W, 'pla', reglaPara(W, 'pla', e) + 1, e);
  }
  return true;
}
function idle(W) {
  // de la inactividad a la búsqueda y al revés: apura no llegar a fin de mes o que falte gente; desanima buscar mucho tiempo sin suerte
  const k = W.r.s_ina / 100,
    tight = sum(Object.values(W.tra || {}).map(z => z.v));
  if (!k) return;
  for (const p of W.p) {
    const a = W.a[p.h];
    if (
      p.t === 'inactivo' &&
      p.age >= 18 &&
      p.age < W.r.jubi &&
      !p.leave &&
      dice(W, 'sale' + p.id) < k * (0.012 + 0.008 * Math.min(4, tight)) * (a.cov < 0.95 || a.dep < 0.4 * (a.fijo || 400) ? 4 : 1)
    ) {
      p.t = 'activo';
      p.pos = 'Busca trabajo';
      p.un = 0;
      news(W, p.h, `${p.n} ${p.ap} sale a buscar trabajo.`, '');
    } else if (p.t === 'activo' && !p.job && !p.hu && p.un > 9 && a.dep > (a.fijo || 400) && dice(W, 'deja' + p.id) < 0.08 * k) {
      p.t = 'inactivo';
      p.pos = 'En casa';
      news(W, p.h, `${p.n} ${p.ap} dejó de buscar trabajo.`, 'mal');
    }
  }
}
function market(W) {
  crafts(W);
  idle(W);
  const R = W.r,
    E = [...firmas(W), ...BANKS, 'bc', 'gob'].filter(e => !W.a[e].shut),
    un = W.p.filter(p => p.t === 'activo' && !p.job),
    flo = p =>
      ((Math.max(R.min, reglaPara(W, 'seg', p.h) * 1.1) * W.gIdx +
        ((Math.max(0, W.a[p.h].fcs || 0) / Math.max(1, W.a[p.h].ae)) * R.s_fre) / 100) *
        100) /
      reglaPara(W, 'p_tra', p.h),
    cv = {};
  for (const p of un) {
    p.un = (p.un || 0) + 1;
    p.rw = Math.max(flo(p), (p.rw || 330 * W.wi) * (1 - R.s_res / 100));
    for (let k = 0; k < 3; k++) {
      const e = E[Math.floor(dice(W, 'cv' + k + p.id) * E.length * 0.9999)];
      cv[e] = (cv[e] || 0) + 1;
    }
  } // cada mes deja tres currículums
  for (const e of E) {
    const a = W.a[e];
    a.cv = (a.cv === undefined ? 0.22 : a.cv) * 0.75 + (cv[e] || 0) * 0.25;
  }
  for (const e of E.sort((a, b) => W.a[b].of - W.a[a].of || 0)) {
    const a = W.a[e];
    if (!a.op) continue;
    if (!a.opd++) continue; // el primer mes solo se corre la voz
    for (let k = a.op; k > 0; k--) {
      const l = W.p
        .filter(
          p =>
            p.t === 'activo' &&
            !p.sick &&
            !p.leave &&
            p.job !== e &&
            p.job !== 'igl' &&
            p.pos !== 'Intendente' &&
            !(p.fijo && p.job) &&
            (busca(p, e) ||
              dice(W, 'ent' + e + p.id) <
                (Math.max(R.s_ent, contact(W, e, p) ? R.s_con : 0) / 100) *
                  (p.job ? 0.33 : Ficha.ganas(p)) *
                  (p.of === craftOf(e) ? 1 : 1 - R.s_ofi / 100))
        )
        .map(p => [p, Math.max(HIRE[e][0] * (0.78 + (0.5 * p.edu) / 100) * a.of, R.min * W.gIdx)])
        .filter(([p, w]) =>
          p.job
            ? (busca(p, e) ? w > p.w * 0.85 : w > p.w * (1 + R.s_mov / 100) && W.day - p.since > 180) &&
              !(W.own[p.job] && W.own[p.job][p.h] > 0.1 && !W.pro.wk[p.job])
            : w >= p.rw
        );
      a.apl = l.length;
      if (!l.length) {
        a.of *= 1 + (tieneCuentaPropia(a) && a.prof < 0 && a.dep < a.costM * 0.5 ? 0 : R.s_sal / 100);
        a.of = Math.min(a.of, subaDeSueldos(W, e) * 1.6);
        break;
      }
      const [p, w] = l.map(x => [...x, score(W, x[0], e) + (x[0].of === craftOf(e) ? 20 : 0)]).sort((x, y) => y[2] - x[2])[0];
      ocupaElPuesto(W, e, p, w);
      a.op--;
      if (l.length > 3) a.of *= 1 - R.s_sal / 200;
    }
  }
  if (R.ida) for (const p of un) if (!p.job && p.un > 6 && W.p.includes(p) && dice(W, 'ida' + p.id) < R.ida / 100) leave(W, p);
}
function ocupaElPuesto(W, e, p, w) {
  const old = p.job,
    w0 = p.w;
  let pos = HIRE[e][1];
  if (e === 'gob')
    pos = puestos(W)
      .map(([k, n, v]) => [empleadosDe(W, 'gob').filter(q => place(q) === k).length / v, n])
      .sort((a, b) => a[0] - b[0])[0][1];
  if (old) dejaElPuesto(W, p, '');
  p.job = e;
  p.since = W.day;
  p.un = 0;
  p.b = HIRE[e][0] * (0.78 + (0.5 * p.edu) / 100);
  p.k = 0.85 + (0.3 * p.edu) / 100;
  p.w = w;
  p.pos = p.fijo ? 'Desarrollador de software con IA' : pos;
  news(
    W,
    e,
    old
      ? `${p.n} ${p.ap} deja ${W.a[old].n} por ${W.a[e].n}: pasa de $${plataAbreviada(Math.round(w0))} a $${plataAbreviada(Math.round(w))}.`
      : `${W.a[e].n} contrató a ${p.n} ${p.ap} por $${plataAbreviada(Math.round(w))}.`,
    'bien'
  );
}
// para elegir a quién tomar pesan lo que sabe, tener computadora con internet y, si el trabajo queda lejos, el auto
const score = (W, p, e) => {
  const a = W.a[p.h];
  return (
    p.edu * 0.6 +
    (a.dur.compu && a.net ? W.r.s_com : 0) +
    (a.dur.auto ? (ENAUTO.includes(e) ? 1 : 0.3) * W.r.s_aut : 0) +
    22 * dice(W, 'cv' + e + p.id)
  );
};
function contrata(W, e) {
  // la parroquia recibe al que manda el obispado
  if (e === 'igl') {
    const v = 'h19',
      own = !W.a[v].np;
    if (own) settle(W, v, 'Casa parroquial', 'Casa parroquial', null);
    if (own) W.a[v].alq = null;
    const p = person(W, v, ['José', 'Andrés', 'Pedro', 'Luis'][Math.floor(dice(W, 'cura') * 3.99)], '', 44, 'activo', 'Párroco', { mu: 0 });
    p.job = 'igl';
    p.b = 0;
    p.w = 0;
    p.edu = 60;
    news(W, 'igl', `Llegó ${p.n}, el nuevo párroco.`, 'bien');
    return true;
  }
  return false;
}

// ───────── quién dirige y qué se arregla entre dos ─────────
// No hay sindicato: cada persona arregla su sueldo con quien la dirige. La regla «par» es el punto de partida, y el arreglo la corre para arriba o para abajo.
const MANDO = /Gerent|Encargad[oa]( del?|$)|^Direct|Administrador|President|Intendent/,
  parte = (W, p) => !!(W.own[p.job] && W.own[p.job][p.h] > 0.1);
function jefe(W, e) {
  // quien dirige el día a día: a quien hayan puesto a cargo, quien preside si trabaja ahí, o el puesto de dirección
  const a = W.a[e];
  if (!a || a.shut) return null;
  const J = empleadosDe(W, e);
  if (e === 'gob') return J.find(p => p.pos === 'Intendente') || null;
  if (e === 'igl') return J[0] || null;
  const c = W.own[e] && a.dir && a.dir.length ? chair(W, e) : null;
  return (
    J.find(p => p.id === a.enc) ||
    (c && c.job === e ? c : null) ||
    J.filter(p => MANDO.test(p.pos)).sort((x, y) => y.w - x.w)[0] ||
    c ||
    (J.length === 1 ? J[0] : null)
  );
}
function jefeDe(W, p) {
  // a quién responde: nadie, si es de los dueños o si entre todos son dueños
  const e = p.job;
  if (!e || e === 'igl' || W.pro.wk[e]) return null;
  if (e === 'gob') {
    const d = W.p.find(q => q.job === e && q !== p && place(q) === place(p) && /direct/i.test(q.pos));
    if (d && !/direct/i.test(p.pos)) return d;
  } else if (parte(W, p)) return null;
  const j = jefe(W, e);
  if (j && j !== p) return j;
  const c = W.own[e] && W.a[e].dir && W.a[e].dir.length ? chair(W, e) : null;
  return c && c !== p ? c : null;
}
const aCargoDe = (W, p) => W.p.filter(q => q !== p && q.job && jefeDe(W, q) === p);
const recuerda = (W, p, x) => {
  p.dj = [{ d: W.day, x, l: '', f: 1 }, ...(p.dj || [])].slice(0, 5);
};
function trato(W, p) {
  // cada seis meses, o al entrar, se sientan los dos; hasta la próxima vale lo que arreglaron
  const t = p.tr;
  if (t && t.e === p.job && (W.hist.length + p.id) % 6) return t.x;
  const j = jefeDe(W, p);
  if (!j) {
    delete p.tr;
    return 0;
  }
  const a = W.a[p.job],
    c = caracter(W, p),
    d = caracter(W, j),
    z = W.tra && W.tra[craftOf(p.job, p)],
    q = [],
    si = (b, x, k) => {
      if (b) q.push([x, k]);
    };
  si(c.includes('dice todo lo que piensa'), 7, 'pide');
  si(c.includes('habla poco'), -7, 'calla');
  si(d.includes('cuida cada peso'), -7, 'cuida');
  si(d.includes('gasta sin pensarlo mucho'), 5, 'suelta');
  si(d.includes('se ocupa de los demás'), 6, 'atiende');
  si(d.includes('mira primero por su casa'), -6, 'mira');
  si(a.k === 'empresa' && a.pol === 'caja', -7, 'caja');
  si(a.k === 'empresa' && a.pol !== 'caja' && a.prof > 0, 5, 'gana');
  si(z && z.p > 0.15, 6, 'falta');
  si(z && z.p < -0.15, -5, 'sobra');
  const x = clamp(Math.round(sum(q.map(k => k[0])) + 8 * dice(W, 'trato' + p.id) - 4), -25, 25),
    s = q
      .filter(k => Math.sign(k[0]) === Math.sign(x))
      .sort((m, n) => Math.abs(n[0]) - Math.abs(m[0]))
      .slice(0, 2)
      .map(k => k[1]);
  p.tr = { d: W.day, e: p.job, j: j.id, x, q: s };
  return x;
}
function reSueldo(W, p, x) {
  // un cambio de sueldo hablado entre dos; nunca por debajo del mínimo
  const w = p.w;
  if (!w || p.job === 'igl') return 0;
  p.w = Math.max(w * (1 + clamp(x, -15, 30) / 100), W.r.min * W.gIdx);
  const y = (p.w / w - 1) * 100;
  if (Math.abs(y) < 0.1) {
    p.w = w;
    return 0;
  }
  const n = Math.max(1, Math.round(Math.abs(y)));
  recuerda(W, p, `En el trabajo le ${y > 0 ? 'subieron' : 'bajaron'} el sueldo ${n}%`);
  news(W, p.job, `${W.a[p.job].n}: a ${p.n} ${p.ap} le ${y > 0 ? 'subieron' : 'bajaron'} el sueldo ${n}%.`, y > 0 ? 'bien' : 'mal');
  return y;
}
function pideAumento(W, p, x) {
  // lo decide quien lo dirige, con lo que tiene la empresa y lo que cuesta reemplazarlo
  const j = jefeDe(W, p);
  if (!j || !p.w) return null;
  const a = W.a[p.job],
    no = q => {
      recuerda(W, p, `Pidió un aumento y le dijeron que no: ${q}`);
      return { x: 0, j, q };
    };
  if (p.pd !== undefined && W.day - p.pd < 120) return { x: 0, j, q: 'ya lo había pedido hace poco' };
  p.pd = W.day;
  if (a.k === 'empresa' && (a.pol === 'caja' || a.prof <= 0)) return no('no está sobrando plata');
  const z = W.tra && W.tra[craftOf(p.job, p)],
    d = caracter(W, j),
    s =
      0.5 +
      (z ? z.p * 0.4 : 0) +
      (d.includes('cuida cada peso') ? -0.2 : 0) +
      (d.includes('se ocupa de los demás') ? 0.15 : 0) +
      (d.includes('mira primero por su casa') ? -0.1 : 0);
  if (dice(W, 'aumento' + p.id) > s) return no(z && z.p < -0.1 ? 'sobra gente que hace lo mismo' : 'por ahora queda así');
  return { x: reSueldo(W, p, Math.min(clamp(x || 10, 1, 30), 4 + 12 * clamp(s, 0, 1))), j, q: '' };
}
function encarga(W, e, p) {
  const a = W.a[e];
  if (!p || p.job !== e || e === 'gob' || e === 'igl' || jefe(W, e) === p) return false;
  a.enc = p.id;
  recuerda(W, p, `Quedó a cargo de ${a.n}`);
  news(W, e, `${p.n} ${p.ap} queda a cargo de ${a.n}.`, 'regla');
  return true;
}
const leManda = (W, e, p) => !!p && p.job === e && e !== 'igl' && p.pos !== 'Intendente' && !(e !== 'gob' && parte(W, p) && !W.pro.wk[e]); // sobre quién puede decidir quien dirige
function sobreGente(W, e, L) {
  // lo que quien dirige decide sobre personas de su lugar
  const H = [],
    j = jefe(W, e),
    S = new Set();
  for (const q of enLista(L).slice(0, 4)) {
    const p = q && W.p.find(p => p.id === aNumero(q.id));
    if (!leManda(W, e, p) || p === j || S.has(p)) continue;
    S.add(p);
    const n = `${p.n} ${p.ap}`,
      w = p.w;
    if (q.k === 'sueldo' && aNumero(q.x) && reSueldo(W, p, aNumero(q.x))) H.push([n, w, p.w, 'gsu']);
    else if (q.k === 'despide' && !p.fijo && !sinDespido(W, e) && empleadosDe(W, e).length > 1) {
      despide(W, e, p);
      recuerda(W, p, `Se quedó sin su trabajo en ${W.a[e].n}`);
      H.push([n, 1, 0, 'gde']);
    } else if (q.k === 'encarga' && encarga(W, e, p)) H.push([n, 0, 1, 'gen']);
  }
  return H;
}
