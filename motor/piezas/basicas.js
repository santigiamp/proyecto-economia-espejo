/* Economía Espejo · Las piezas de siempre: pagos, precios, sueldos, empleo, productos, deudas, propiedad y las reglas del pueblo. Qué puede traer cada una está explicado en motor/catalogo.js. */
'use strict';

{
  const toca = (W, r, f) => quien(W, r.a, r.si).includes(f);

  // ───────── un pago obligatorio ─────────
  const monto = (W, r, id) => {
    if (r.u === '%') {
      const b = mide(W, id, r.m);
      return (Math.max(0, Math.min(b, r.hasta || 1e12) - (r.desde || 0)) * r.x) / 100;
    }
    return r.x * (r.m ? mide(W, id, r.m) : 1);
  }; // cuánto le corresponde a ese agente
  const saca = (W, f, x) => {
    const a = W.a[f];
    if (a.k === 'gob' || a.k === 'bc' || a.k === 'ext') return x;
    if (a.k === 'banco') return Math.min(x, Math.max(0, a.res) * 0.6);
    return Math.min(x, a.dep * 0.95) >= x - 0.01 ? x : Math.min(a.dep * 0.95, x);
  };
  const paga1 = (W, f, t, x, k) => (f === t ? 0 : f === 'gob' ? pagaElEstado(W, t, x, k) : pay(W, f, t, saca(W, f, x), k)),
    parte = (W, r, c) => (r.por ? Math.max(0, mide(W, c, r.por)) : W.a[c].k === 'hogar' ? W.a[c].np || 1 : 1); // se reparte por cabeza, o según la medida que diga la ley
  const paraP = l => {
      const t = l.he ? l.tit : 'Ley: ' + l.tit;
      return t.length > 46 ? t.slice(0, 45) + '…' : t;
    },
    partes = (W, r) => [quien(W, r.de, r.s === 'cobra' ? null : r.si), quien(W, r.a, r.s === 'cobra' ? r.si : null)];
  function cobra(W, r, l) {
    const k = paraP(l),
      [P, C] = partes(W, r);
    if (!P.length || !C.length) return;
    let tot = 0;
    if (r.s === 'cobra')
      for (const c of C) {
        const x = monto(W, r, c) / P.length;
        for (const p of P) if (x > 0.01) tot += paga1(W, p, c, x * cumplimiento(l, p), k);
      }
    else {
      const w = C.map(c => parte(W, r, c)),
        T = sum(w);
      if (!T) return;
      for (const p of P) {
        const x = saca(W, p, monto(W, r, p) * cumplimiento(l, p));
        if (x > 0.01)
          C.forEach((c, i) => {
            tot += paga1(W, p, c, (x * w[i]) / T, k);
          });
      }
    }
    l.mov = (l.mov || 0) + tot;
  }
  pieza('pago', {
    ia: '{"v":"pago","de":[quién paga],"a":[quién cobra],"u":"$" o "%","x":número,"m":medida,"s":"paga" o "cobra","desde":monto,"hasta":monto,"por":medida de reparto,"n":"mes" o "vez"}: un pago obligatorio. Con "%", x es el porcentaje de la medida m; con "$", x son pesos y, si ponés m, se multiplica por esa cantidad (por ejemplo por hijo). "s" dice de quién es la medida y a quién se aplican las condiciones "si". "desde" cobra solo por lo que pasa de ese monto; "hasta" pone un techo. Con "s":"paga", lo que se junta va directo a quienes cobran: se reparte por cabeza o, si ponés "por", según esa medida (por ejemplo "por":"hijos" da lo mismo por cada chico). Usalo cuando la ley dice que lo recaudado se reparte. Sirve para impuestos, subsidios, pensiones, diezmos, tributos a la riqueza, topes al dinero (100% de lo que pasa de cierto monto) y transferencias entre cualquiera.',
    falta: 'cuánta plata se paga',
    sinQuien: 1,
    deUna: r => r.n === 'vez',
    limpia(W, r, o, x) {
      const de = enLista(r.de).filter(s => valeQ(W, s));
      if (!de.length || !o.a.length || !(x > 0)) return 'falta quién paga, quién cobra o cuánto';
      if (r.u === '%' && !valeM(r.m)) return 'no se sabe sobre qué se calcula';
      Object.assign(o, {
        de,
        u: r.u === '%' ? '%' : '$',
        x: r.u === '%' ? Math.min(100, x) : x / PESO,
        s: r.s === 'cobra' ? 'cobra' : 'paga',
        n: r.n === 'vez' ? 'vez' : 'mes'
      });
      if (valeM(r.m)) o.m = r.m;
      if (o.s === 'paga' && valeM(r.por)) o.por = r.por;
      for (const k of ['desde', 'hasta']) if (aNumero(r[k]) > 0) o[k] = aNumero(r[k]) / (plataM(r.m) ? PESO : 1);
      return o;
    },
    dice(r, T) {
      const v = [].concat(r.de),
        n = v.length > 1 || JUNTO[v[0]],
        c = r.u === '%' ? `${T.n1(r.x)}% de ${T.nomM(r.m)}` : `${T.$$(r.x)}${r.m ? ` por cada uno de ${T.nomM(r.m)}` : ''}`,
        pl = x => (T.esPl(r.m) ? T.$$(x) : T.nf(x));
      return `${T.mayus(T.nomQ(r.de))}: ${r.s === 'cobra' ? `le paga${n ? 'n' : ''} a ${T.q}` : `paga${n || GROUPS[v[0]] ? 'n' : ''} a ${T.q}`} ${c}${r.desde ? `, contando solo lo que pasa de ${pl(r.desde)}` : ''}${r.hasta ? `, hasta ${pl(r.hasta)}` : ''}${r.por ? `, repartido según ${T.nomM(r.por)}` : ''}, ${r.n === 'vez' ? 'por única vez' : 'todos los meses'}${T.s}.`.replace(
        / a el /g,
        ' al '
      );
    },
    toca: (W, r, id) =>
      r.s === 'cobra' ? quien(W, r.de).includes(id) : quien(W, r.de, r.si).includes(id) && !(r.desde && mide(W, id, r.m) <= r.desde),
    llega(W, r, l, id, z) {
      // si todos cumplen
      const [P, C] = partes(W, r),
        n = r.n === 'vez' ? 'vez' : 'mes',
        soyP = P.includes(id),
        soyC = C.includes(id);
      if (!P.length || !C.length || (!soyP && !soyC)) return;
      if (r.s === 'cobra') {
        if (soyC) z.cobra[n] += sum(P.map(p => (p === id ? 0 : monto(W, r, id) / P.length)));
        if (soyP) z.paga[n] += sum(C.map(c => (c === id ? 0 : monto(W, r, c) / P.length)));
        if (soyC && r.m) z.base[r.m] = mide(W, id, r.m);
        return;
      }
      const T = sum(C.map(c => parte(W, r, c)));
      if (!T) return;
      const x = monto(W, r, id),
        yo = soyC ? parte(W, r, id) / T : 0;
      if (soyP) {
        z.paga[n] += x * (soyC ? 1 - yo : 1);
        if (r.m) z.base[r.m] = mide(W, id, r.m);
      }
      if (soyC) z.cobra[n] += (sum(P.map(p => (p === id ? 0 : monto(W, r, p)))) * parte(W, r, id)) / T;
    },
    unaVez: (W, r, l) => {
      if (r.n === 'vez') cobra(W, r, l);
    },
    cadaMes: (W, r, l) => {
      if (r.n === 'mes') cobra(W, r, l);
    }
  });

  // ───────── lo que se vende en el súper ─────────
  pieza('prod', {
    ia: '{"v":"prod","g":[números de producto] o ["todos"],"c":"prohibe"|"racion"|"impuesto"|"subsidio","x":número,"a":[a quiénes, opcional]}: sobre lo que se vende en el súper. impuesto y subsidio en % del precio; racion en unidades por persona y por mes.',
    falta: 'cuánto',
    sinQuien: 1,
    sinCuanto: r => r.c === 'prohibe',
    limpia(W, r, o, x) {
      const g = productos(r.g),
        si = r.c === 'prohibe';
      if (!g.length || !['prohibe', 'racion', 'impuesto', 'subsidio'].includes(r.c) || (!si && !(x >= 0))) return 'no se sabe qué producto';
      o.g = g;
      o.c = r.c;
      if (!si) o.x = r.c === 'subsidio' ? Math.min(98, x) : r.c === 'impuesto' ? Math.min(500, x) : x;
      if (!o.a.length) delete o.a;
      return o;
    },
    dice(r, T) {
      const x = T.n1(r.x || 0),
        g = T.prods(r.g, 'todos los productos del súper');
      return (
        {
          prohibe: `No se puede vender: ${g}`,
          racion: `Hasta ${x} por persona y por mes de ${g}`,
          impuesto: `Impuesto de ${x}% sobre ${g}`,
          subsidio: `El Estado paga ${x}% del precio de ${g}`
        }[r.c] +
        (r.a ? `, para ${T.q}` : '') +
        T.s +
        '.'
      );
    },
    toca: (W, r, id) => (r.a ? toca(W, r, id) : id === PAPEL.super || W.a[id].k === 'hogar'),
    gondola(W, r, l, G, h) {
      if (r.c === 'prohibe' && cumplimiento(l, PAPEL.super) < 0.5) return;
      if (r.a && !toca(W, r, h)) return;
      for (const i of r.g)
        if (r.c === 'prohibe') G.mx[i] = 0;
        else if (r.c === 'racion') G.mx[i] = Math.min(G.mx[i], (r.x * W.a[h].np * 7) / 30);
        else if (r.c === 'impuesto') G.t[i] += r.x / 100;
        else G.s[i] += r.x / 100;
    }
  });
  pieza('oferta', {
    ia: '{"v":"oferta","g":[números de producto] o ["todos"],"x":%}: el súper vende más barato esos productos y la diferencia la pone el súper.',
    soloHecho: 1,
    falta: 'de cuánto es el descuento',
    sinQuien: 1,
    limpia(W, r, o, x) {
      const g = productos(r.g);
      return !g.length
        ? 'no se sabe qué producto'
        : x > 0
          ? { v: 'oferta', a: [PAPEL.super], g, x: Math.min(90, x) }
          : 'no se sabe de cuánto es el descuento';
    },
    dice: (r, T) => `El súper vende con ${T.n1(r.x)}% de descuento: ${T.prods(r.g, 'todos los productos')}.`,
    rebaja: (W, r, l, g) => (r.g.includes(g) ? r.x / 100 : 0)
  });

  // ───────── el trabajo de un lugar ─────────
  pieza('cierra', {
    ia: '{"v":"cierra","a":[lugares],"d":[días, 0 domingo a 6 sábado]}: esos días no se abre.',
    sinCuanto: () => true,
    limpia(W, r, o) {
      const d = [
        ...new Set(
          enLista(r.d)
            .map(aNumero)
            .filter(n => n >= 0 && n <= 6)
        )
      ];
      return d.length ? { ...o, d } : 'no se sabe qué días';
    },
    dice: (r, T) =>
      `${T.Q}: cierra${r.a.length > 1 || JUNTO[r.a[0]] ? 'n' : ''} ${r.d.length === 7 ? 'todos los días' : T.enFila(r.d.map(d => 'los ' + DIA[d] + (d === 0 || d === 6 ? 's' : '')))}${T.s}.`,
    cierra: (W, r, l, f, d) => r.d.includes(d) && cumplimiento(l, f) >= 0.5 && toca(W, r, f)
  });
  pieza('jornada', {
    ia: '{"v":"jornada","a":[lugares],"x":porcentaje de las horas actuales (hoy 48 por semana = 100)}.',
    falta: 'cuántas horas',
    limpia: (W, r, o, x) => (x > 0 ? { ...o, x: clamp(x, 20, 130) } : 'no se sabe cuántas horas'),
    dice: (r, T) => `${T.Q}: se trabaja ${T.nf(r.x)}% de las horas de hoy${T.s}.`,
    rinde: (W, r, l, f) => (toca(W, r, f) ? 1 + (r.x / 100 - 1) * cumplimiento(l, f) : 1)
  });
  const ajusta = (W, r, l) => {
    for (const e of quien(W, r.a, r.si))
      for (const p of empleadosDe(W, e))
        if (p.w && e !== 'igl') {
          const t = r.c === 'piso' ? Math.max(p.w, r.x) : r.c === 'techo' ? Math.min(p.w, r.x) : p.w;
          p.w += (t - p.w) * cumplimiento(l, e);
        }
  };
  pieza('sueldo', {
    ia: '{"v":"sueldo","a":[quienes dan trabajo],"c":"piso"|"techo"|"sube","x":pesos por mes, o % si es sube}.',
    falta: 'cuánto cambian los sueldos',
    deUna: r => r.c === 'sube',
    limpia: (W, r, o, x) =>
      ['piso', 'techo'].includes(r.c) && x > 0
        ? { ...o, c: r.c, x: x / PESO }
        : r.c === 'sube' && Number.isFinite(x)
          ? { ...o, c: 'sube', x: clamp(x, -80, 300) }
          : 'no se sabe cuánto',
    dice: (r, T) =>
      `${T.Q}: ${r.c === 'sube' ? `los sueldos ${r.x < 0 ? 'bajan' : 'suben'} ${T.n1(Math.abs(r.x))}%` : `nadie puede ganar ${r.c === 'piso' ? 'menos' : 'más'} de ${T.$$(r.x)} por mes`}${T.s}.`,
    unaVez(W, r, l) {
      if (r.c !== 'sube') return ajusta(W, r, l);
      for (const e of quien(W, r.a, r.si)) for (const p of empleadosDe(W, e)) if (e !== 'igl') p.w *= 1 + (r.x / 100) * cumplimiento(l, e);
    },
    cadaMes: (W, r, l) => {
      if (r.c !== 'sube') ajusta(W, r, l);
    }
  });
  pieza('empleo', {
    ia: '{"v":"empleo","a":[quienes dan trabajo],"c":"nodespide"} o {"v":"empleo","a":[...],"c":"suma","x":puestos por lugar, de -8 a 8}.',
    falta: 'cuántos puestos',
    sinCuanto: r => r.c === 'nodespide',
    limpia: (W, r, o, x) =>
      r.c === 'nodespide' ? { ...o, c: r.c } : r.c === 'suma' && x ? { ...o, c: 'suma', x: clamp(Math.round(x), -8, 8) } : 'no se entiende',
    dice: (r, T) =>
      r.c === 'nodespide'
        ? `${T.Q}: no se puede despedir${T.s}.`
        : `${T.Q}: ${r.x > 0 ? 'suma' : 'recorta'} ${Math.abs(r.x)} ${Math.abs(r.x) > 1 ? 'puestos' : 'puesto'} cada lugar${T.s}.`,
    empieza(W, r) {
      if (r.c !== 'suma') return;
      r.p0 = {};
      for (const f of quien(W, r.a, r.si)) {
        r.p0[f] = 1;
        setRule(W, 'pla', clamp(reglaPara(W, 'pla', f) + r.x, -8, 8), f);
      }
    },
    termina(W, r) {
      if (r.c === 'suma') for (const f in r.p0) setRule(W, 'pla', clamp(reglaPara(W, 'pla', f) - r.x, -8, 8), f);
    },
    noDespide: (W, r, l, e) => r.c === 'nodespide' && cumplimiento(l, e) >= 0.5 && toca(W, r, e)
  });
  pieza('precio', {
    ia: '{"v":"precio","a":[lugares],"c":"congela"} o {"v":"precio","a":[...],"c":"cambia","x":%}: precios de lo que vende un lugar.',
    falta: 'cuánto cambian los precios',
    sinCuanto: r => r.c === 'congela',
    limpia: (W, r, o, x) =>
      r.c === 'congela' || (r.c === 'cambia' && Number.isFinite(x))
        ? { ...o, c: r.c, x: r.c === 'cambia' ? clamp(x, -80, 200) : 0 }
        : 'no se entiende',
    dice: (r, T) =>
      `${T.Q}: ${r.c === 'congela' ? 'no se pueden subir los precios' : `los precios ${r.x < 0 ? 'bajan' : 'suben'} ${T.nf(Math.abs(r.x))}%`}${T.s}.`,
    empieza(W, r) {
      r.p0 = {};
      for (const f of quien(W, r.a, r.si)) {
        if (r.c === 'cambia') {
          r.p0[f] = marca(W, f);
          W.a[f].mk = clamp(marca(W, f) * (1 + r.x / 100), 0.2, 3);
        } else r.p0[f] = W.px[f];
      }
    },
    termina(W, r) {
      if (r.c === 'cambia') for (const f in r.p0) W.a[f].mk = r.p0[f];
    },
    topePx: (W, r, l, f) => (r.c === 'congela' && r.p0 && r.p0[f] !== undefined ? r.p0[f] : 1e12)
  });

  // ───────── deudas, propiedad y reglas del pueblo ─────────
  pieza('deuda', {
    ia: '{"v":"deuda","a":[quiénes],"x":%}: perdona por única vez esa parte de lo que deben a los bancos.',
    falta: 'qué parte de la deuda',
    deUna: () => true,
    limpia: (W, r, o, x) => (x > 0 ? { ...o, x: Math.min(100, x) } : 'no se sabe cuánto'),
    dice: (r, T) => `Se perdona ${T.nf(r.x)}% de lo que deben a los bancos ${T.q}${T.s}. La pérdida la absorbe cada banco.`,
    unaVez(W, r, l) {
      for (const id of quien(W, r.a, r.si)) {
        const a = W.a[id],
          b = W.a[a.bank];
        if (!b) continue;
        for (const f of ['loan', 'hipo', 'card']) {
          const x = ((a[f] || 0) * r.x) / 100;
          if (x > 0) {
            a[f] -= x;
            a.cum += x;
            b.loans -= x;
            b.cum -= x;
            l.mov += x;
          }
        }
      }
    }
  });
  const reparteT = (W, r, l) => {
    // lo que pasa del tope cambia de dueño: al Estado o a quien trabaja o vive ahí
    for (const id of quien(W, r.a, r.si)) {
      if (id === 'gob' || cumplimiento(l, id) < 0.5) continue;
      const L =
        r.c === 'tierras'
          ? W.land.o.map((o, k) => (o === id ? k : -1)).filter(k => k >= 0)
          : hogares(W).filter(h => h !== id && W.a[h].prop === id && W.a[h].np);
      for (const k of L.slice(r.x))
        if (r.c === 'tierras') expLand(W, k, r.para, r.pc);
        else expHome(W, k, r.para, r.pc);
    }
  };
  pieza('tope', {
    ia: '{"v":"tope","a":[quiénes],"c":"tierras"|"casas","x":cuántas puede tener,"pc":% del valor que se le paga,"para":"trab" (quien la trabaja o vive ahí) o "gob"}.',
    falta: 'cuál es el tope',
    deUna: () => true,
    limpia: (W, r, o, x) =>
      ['tierras', 'casas'].includes(r.c) && x >= 0
        ? { ...o, c: r.c, x: Math.floor(x), pc: clamp(aNumero(r.pc) || 0, 0, 150), para: r.para === 'trab' ? 'trab' : 'gob' }
        : 'no se sabe de qué ni cuánto',
    dice: (r, T) =>
      `${T.Q}: hasta ${r.x} ${r.c === 'tierras' ? 'lotes de campo' : 'casas en alquiler'} cada uno. El resto pasa ${r.para === 'trab' ? (r.c === 'tierras' ? 'a quien trabaja la tierra' : 'a quien vive ahí') : 'al Estado'}, ${r.pc ? `que paga ${T.nf(r.pc)}% del valor` : 'sin pago'}${T.s}.`,
    unaVez: reparteT,
    cadaMes: reparteT
  });
  const aQuien = r => {
    const q = LEVERS.find(l => l.id === r.id);
    return r.a.length && q.sc ? r.a : [null];
  };
  pieza('palanca', {
    ia: '{"v":"palanca","id":palanca,"x":valor,"a":[a quiénes, solo si la palanca lo permite; vacío es para todos]}.',
    falta: r => {
      const q = LEVERS.find(l => l.id === r.id);
      return q ? `a cuánto pasa: ${q.l[0].toLowerCase() + q.l.slice(1)}` : 'cuánto';
    },
    sinQuien: 1,
    sinCuanto: r => (LEVERS.find(l => l.id === r.id) || {}).u === 'on',
    limpia(W, r, o, x) {
      const q = LEVERS.find(l => l.id === r.id),
        a = o.a;
      if (!q || q.a === 'sup' || q.a === 'cul' || !Number.isFinite(x)) return 'esa regla no existe';
      const d = q.sc ? a.filter(s => GROUPS[s] || esDe(q.sc, s)) : [];
      if (a.length && q.sc && !d.length && !a.some(s => JUNTO[s])) return 'esa regla no se puede aplicar a quien dice';
      return { v: 'palanca', id: q.id, x: clamp(q.u === '$' ? x / PESO : x, q.min, q.max), a: d };
    },
    dice(r, T) {
      const l = LEVERS.find(l => l.id === r.id);
      return `${l.l}: ${T.val(l, r.x)}${r.a.length ? ', para ' + T.q : ''}.`;
    },
    toca: (W, r, id) => !r.a.length || toca(W, r, id),
    empieza(W, r) {
      r.old = aQuien(r).map(a => [a, a ? (W.ov[r.id] && W.ov[r.id][a] !== undefined ? W.ov[r.id][a] : null) : W.r[r.id]]);
      for (const a of aQuien(r)) setRule(W, r.id, r.x, a);
    },
    termina(W, r) {
      for (const [a, v] of r.old || []) if (a ? W.ov[r.id] && W.ov[r.id][a] === r.x : W.r[r.id] === r.x) setRule(W, r.id, v, a);
    }
  });
}
