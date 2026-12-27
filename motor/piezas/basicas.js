/* Economía Espejo · Las piezas de siempre: pagos, precios, sueldos, empleo, productos, deudas, propiedad y las reglas del pueblo. Qué puede traer cada una está explicado en motor/catalogo.js. */
'use strict';

{
  const toca = (W, regla, id) => quien(W, regla.a, regla.si).includes(id);

  // ───────── un pago obligatorio ─────────
  const monto = (W, regla, id) => {
    if (regla.u === '%') {
      const base = mide(W, id, regla.m);
      return (Math.max(0, Math.min(base, regla.hasta || 1e12) - (regla.desde || 0)) * regla.x) / 100;
    }
    return regla.x * (regla.m ? mide(W, id, regla.m) : 1);
  }; // cuánto le corresponde a ese agente
  const puedeSacar = (W, pagador, x) => {
    const cuenta = W.a[pagador];
    if (cuenta.k === 'gob' || cuenta.k === 'bc' || cuenta.k === 'ext') return x;
    if (cuenta.k === 'banco') return Math.min(x, Math.max(0, cuenta.res) * 0.6);
    return Math.min(x, cuenta.dep * 0.95) >= x - 0.01 ? x : Math.min(cuenta.dep * 0.95, x);
  };
  const paga1 = (W, pagador, cobrador, x, concepto) =>
      pagador === cobrador
        ? 0
        : pagador === 'gob'
          ? pagaElEstado(W, cobrador, x, concepto)
          : pagaA(W, pagador, cobrador, puedeSacar(W, pagador, x), concepto),
    parte = (W, regla, cobrador) =>
      regla.por ? Math.max(0, mide(W, cobrador, regla.por)) : W.a[cobrador].k === 'hogar' ? W.a[cobrador].np || 1 : 1; // se reparte por cabeza, o según la medida que diga la ley
  const paraP = ley => {
      const titulo = ley.he ? ley.tit : 'Ley: ' + ley.tit;
      return titulo.length > 46 ? titulo.slice(0, 45) + '…' : titulo;
    },
    partes = (W, regla) => [
      quien(W, regla.de, regla.s === 'cobra' ? null : regla.si),
      quien(W, regla.a, regla.s === 'cobra' ? regla.si : null)
    ];
  function cobra(W, regla, ley) {
    const concepto = paraP(ley),
      [pagadores, cobradores] = partes(W, regla);
    if (!pagadores.length || !cobradores.length) return;
    let total = 0;
    if (regla.s === 'cobra')
      for (const cobrador of cobradores) {
        const x = monto(W, regla, cobrador) / pagadores.length;
        for (const pagador of pagadores) if (x > 0.01) total += paga1(W, pagador, cobrador, x * cumplimiento(ley, pagador), concepto);
      }
    else {
      const porciones = cobradores.map(c => parte(W, regla, c)),
        sumaPartes = sumaDe(porciones);
      if (!sumaPartes) return;
      for (const pagador of pagadores) {
        const x = puedeSacar(W, pagador, monto(W, regla, pagador) * cumplimiento(ley, pagador));
        if (x > 0.01)
          cobradores.forEach((quienCobra, i) => {
            total += paga1(W, pagador, quienCobra, (x * porciones[i]) / sumaPartes, concepto);
          });
      }
    }
    ley.mov = (ley.mov || 0) + total;
  }
  pieza('pago', {
    ia: '{"v":"pago","de":[quién paga],"a":[quién cobra],"u":"$" o "%","x":número,"m":medida,"s":"paga" o "cobra","desde":monto,"hasta":monto,"por":medida de reparto,"n":"mes" o "vez"}: un pago obligatorio. Con "%", x es el porcentaje de la medida m; con "$", x son pesos y, si ponés m, se multiplica por esa cantidad (por ejemplo por hijo). "s" dice de quién es la medida y a quién se aplican las condiciones "si". "desde" cobra solo por lo que pasa de ese monto; "hasta" pone un techo. Con "s":"paga", lo que se junta va directo a quienes cobran: se reparte por cabeza o, si ponés "por", según esa medida (por ejemplo "por":"hijos" da lo mismo por cada chico). Usalo cuando la ley dice que lo recaudado se reparte. Sirve para impuestos, subsidios, pensiones, diezmos, tributos a la riqueza, topes al dinero (100% de lo que pasa de cierto monto) y transferencias entre cualquiera.',
    falta: 'cuánta plata se paga',
    sinQuien: 1,
    deUna: regla => regla.n === 'vez',
    limpia(W, regla, armada, x) {
      const pagan = enLista(regla.de).filter(s => valeQ(W, s));
      if (!pagan.length || !armada.a.length || !(x > 0)) return 'falta quién paga, quién cobra o cuánto';
      if (regla.u === '%' && !valeM(regla.m)) return 'no se sabe sobre qué se calcula';
      Object.assign(armada, {
        de: pagan,
        u: regla.u === '%' ? '%' : '$',
        x: regla.u === '%' ? Math.min(100, x) : x / PESO,
        s: regla.s === 'cobra' ? 'cobra' : 'paga',
        n: regla.n === 'vez' ? 'vez' : 'mes'
      });
      if (valeM(regla.m)) armada.m = regla.m;
      if (armada.s === 'paga' && valeM(regla.por)) armada.por = regla.por;
      for (const campo of ['desde', 'hasta'])
        if (aNumero(regla[campo]) > 0) armada[campo] = aNumero(regla[campo]) / (plataM(regla.m) ? PESO : 1);
      return armada;
    },
    dice(regla, textos) {
      const nombrados = [].concat(regla.de),
        varios = nombrados.length > 1 || JUNTO[nombrados[0]],
        cuanto =
          regla.u === '%'
            ? `${textos.n1(regla.x)}% de ${textos.nomM(regla.m)}`
            : `${textos.$$(regla.x)}${regla.m ? ` por cada uno de ${textos.nomM(regla.m)}` : ''}`,
        escribe = x => (textos.esPl(regla.m) ? textos.$$(x) : textos.nf(x));
      const sujeto = textos.mayus(textos.nomQ(regla.de)),
        verbo =
          regla.s === 'cobra'
            ? `le paga${varios ? 'n' : ''} a ${textos.q}`
            : `paga${varios || GRUPOS[nombrados[0]] ? 'n' : ''} a ${textos.q}`,
        desde = regla.desde ? `, contando solo lo que pasa de ${escribe(regla.desde)}` : '',
        hasta = regla.hasta ? `, hasta ${escribe(regla.hasta)}` : '',
        reparto = regla.por ? `, repartido según ${textos.nomM(regla.por)}` : '',
        cadaCuanto = regla.n === 'vez' ? 'por única vez' : 'todos los meses';
      return `${sujeto}: ${verbo} ${cuanto}${desde}${hasta}${reparto}, ${cadaCuanto}${textos.s}.`.replace(/ a el /g, ' al ');
    },
    toca: (W, regla, id) =>
      regla.s === 'cobra'
        ? quien(W, regla.de).includes(id)
        : quien(W, regla.de, regla.si).includes(id) && !(regla.desde && mide(W, id, regla.m) <= regla.desde),
    llega(W, regla, ley, id, z) {
      // si todos cumplen
      const [pagadores, cobradores] = partes(W, regla),
        cadencia = regla.n === 'vez' ? 'vez' : 'mes',
        esPagador = pagadores.includes(id),
        esCobrador = cobradores.includes(id);
      if (!pagadores.length || !cobradores.length || (!esPagador && !esCobrador)) return;
      if (regla.s === 'cobra') {
        if (esCobrador) z.cobra[cadencia] += sumaDe(pagadores.map(p => (p === id ? 0 : monto(W, regla, id) / pagadores.length)));
        if (esPagador) z.paga[cadencia] += sumaDe(cobradores.map(c => (c === id ? 0 : monto(W, regla, c) / pagadores.length)));
        if (esCobrador && regla.m) z.base[regla.m] = mide(W, id, regla.m);
        return;
      }
      const sumaPartes = sumaDe(cobradores.map(c => parte(W, regla, c)));
      if (!sumaPartes) return;
      const x = monto(W, regla, id),
        miParte = esCobrador ? parte(W, regla, id) / sumaPartes : 0;
      if (esPagador) {
        z.paga[cadencia] += x * (esCobrador ? 1 - miParte : 1);
        if (regla.m) z.base[regla.m] = mide(W, id, regla.m);
      }
      if (esCobrador)
        z.cobra[cadencia] += (sumaDe(pagadores.map(p => (p === id ? 0 : monto(W, regla, p)))) * parte(W, regla, id)) / sumaPartes;
    },
    unaVez: (W, regla, ley) => {
      if (regla.n === 'vez') cobra(W, regla, ley);
    },
    cadaMes: (W, regla, ley) => {
      if (regla.n === 'mes') cobra(W, regla, ley);
    }
  });

  // ───────── lo que se vende en el súper ─────────
  pieza('prod', {
    ia: '{"v":"prod","g":[números de producto] o ["todos"],"c":"prohibe"|"racion"|"impuesto"|"subsidio","x":número,"a":[a quiénes, opcional]}: sobre lo que se vende en el súper. impuesto y subsidio en % del precio; racion en unidades por persona y por mes.',
    falta: 'cuánto',
    sinQuien: 1,
    sinCuanto: regla => regla.c === 'prohibe',
    limpia(W, regla, armada, x) {
      const elegidos = productos(regla.g),
        prohibe = regla.c === 'prohibe';
      if (!elegidos.length || !['prohibe', 'racion', 'impuesto', 'subsidio'].includes(regla.c) || (!prohibe && !(x >= 0)))
        return 'no se sabe qué producto';
      armada.g = elegidos;
      armada.c = regla.c;
      if (!prohibe) armada.x = regla.c === 'subsidio' ? Math.min(98, x) : regla.c === 'impuesto' ? Math.min(500, x) : x;
      if (!armada.a.length) delete armada.a;
      return armada;
    },
    dice(regla, textos) {
      const x = textos.n1(regla.x || 0),
        nombres = textos.prods(regla.g, 'todos los productos del súper');
      return (
        {
          prohibe: `No se puede vender: ${nombres}`,
          racion: `Hasta ${x} por persona y por mes de ${nombres}`,
          impuesto: `Impuesto de ${x}% sobre ${nombres}`,
          subsidio: `El Estado paga ${x}% del precio de ${nombres}`
        }[regla.c] +
        (regla.a ? `, para ${textos.q}` : '') +
        textos.s +
        '.'
      );
    },
    toca: (W, regla, id) => (regla.a ? toca(W, regla, id) : id === PAPEL.super || W.a[id].k === 'hogar'),
    gondola(W, regla, ley, gondola, casa) {
      if (regla.c === 'prohibe' && cumplimiento(ley, PAPEL.super) < 0.5) return;
      if (regla.a && !toca(W, regla, casa)) return;
      for (const i of regla.g)
        if (regla.c === 'prohibe') gondola.mx[i] = 0;
        else if (regla.c === 'racion') gondola.mx[i] = Math.min(gondola.mx[i], (regla.x * W.a[casa].np * 7) / 30);
        else if (regla.c === 'impuesto') gondola.t[i] += regla.x / 100;
        else gondola.s[i] += regla.x / 100;
    }
  });
  pieza('oferta', {
    ia: '{"v":"oferta","g":[números de producto] o ["todos"],"x":%}: el súper vende más barato esos productos y la diferencia la pone el súper.',
    soloHecho: 1,
    falta: 'de cuánto es el descuento',
    sinQuien: 1,
    limpia(W, regla, armada, x) {
      const elegidos = productos(regla.g);
      return !elegidos.length
        ? 'no se sabe qué producto'
        : x > 0
          ? { v: 'oferta', a: [PAPEL.super], g: elegidos, x: Math.min(90, x) }
          : 'no se sabe de cuánto es el descuento';
    },
    dice: (regla, textos) => `El súper vende con ${textos.n1(regla.x)}% de descuento: ${textos.prods(regla.g, 'todos los productos')}.`,
    rebaja: (W, regla, ley, producto) => (regla.g.includes(producto) ? regla.x / 100 : 0)
  });

  // ───────── el trabajo de un lugar ─────────
  pieza('cierra', {
    ia: '{"v":"cierra","a":[lugares],"d":[días, 0 domingo a 6 sábado]}: esos días no se abre.',
    sinCuanto: () => true,
    limpia(W, regla, armada) {
      const dias = [
        ...new Set(
          enLista(regla.d)
            .map(aNumero)
            .filter(n => n >= 0 && n <= 6)
        )
      ];
      return dias.length ? { ...armada, d: dias } : 'no se sabe qué días';
    },
    dice(regla, textos) {
      const plural = regla.a.length > 1 || JUNTO[regla.a[0]] ? 'n' : '',
        dias = regla.d.length === 7 ? 'todos los días' : textos.enFila(regla.d.map(d => 'los ' + DIA[d] + (d === 0 || d === 6 ? 's' : '')));
      return `${textos.Q}: cierra${plural} ${dias}${textos.s}.`;
    },
    cierra: (W, regla, ley, lugar, dia) => regla.d.includes(dia) && cumplimiento(ley, lugar) >= 0.5 && toca(W, regla, lugar)
  });
  pieza('jornada', {
    ia: '{"v":"jornada","a":[lugares],"x":porcentaje de las horas actuales (hoy 48 por semana = 100)}.',
    falta: 'cuántas horas',
    limpia: (W, regla, armada, x) => (x > 0 ? { ...armada, x: acotaEntre(x, 20, 130) } : 'no se sabe cuántas horas'),
    dice: (regla, textos) => `${textos.Q}: se trabaja ${textos.nf(regla.x)}% de las horas de hoy${textos.s}.`,
    rinde: (W, regla, ley, lugar) => (toca(W, regla, lugar) ? 1 + (regla.x / 100 - 1) * cumplimiento(ley, lugar) : 1)
  });
  const ajusta = (W, regla, ley) => {
    for (const empresa of quien(W, regla.a, regla.si))
      for (const persona of empleadosDe(W, empresa))
        if (persona.w && empresa !== 'igl') {
          const meta = regla.c === 'piso' ? Math.max(persona.w, regla.x) : regla.c === 'techo' ? Math.min(persona.w, regla.x) : persona.w;
          persona.w += (meta - persona.w) * cumplimiento(ley, empresa);
        }
  };
  pieza('sueldo', {
    ia: '{"v":"sueldo","a":[quienes dan trabajo],"c":"piso"|"techo"|"sube","x":pesos por mes, o % si es sube}.',
    falta: 'cuánto cambian los sueldos',
    deUna: regla => regla.c === 'sube',
    limpia: (W, regla, armada, x) =>
      ['piso', 'techo'].includes(regla.c) && x > 0
        ? { ...armada, c: regla.c, x: x / PESO }
        : regla.c === 'sube' && Number.isFinite(x)
          ? { ...armada, c: 'sube', x: acotaEntre(x, -80, 300) }
          : 'no se sabe cuánto',
    dice(regla, textos) {
      const cambio =
        regla.c === 'sube'
          ? `los sueldos ${regla.x < 0 ? 'bajan' : 'suben'} ${textos.n1(Math.abs(regla.x))}%`
          : `nadie puede ganar ${regla.c === 'piso' ? 'menos' : 'más'} de ${textos.$$(regla.x)} por mes`;
      return `${textos.Q}: ${cambio}${textos.s}.`;
    },
    unaVez(W, regla, ley) {
      if (regla.c !== 'sube') return ajusta(W, regla, ley);
      for (const empresa of quien(W, regla.a, regla.si))
        for (const persona of empleadosDe(W, empresa)) if (empresa !== 'igl') persona.w *= 1 + (regla.x / 100) * cumplimiento(ley, empresa);
    },
    cadaMes: (W, regla, ley) => {
      if (regla.c !== 'sube') ajusta(W, regla, ley);
    }
  });
  pieza('empleo', {
    ia: '{"v":"empleo","a":[quienes dan trabajo],"c":"nodespide"} o {"v":"empleo","a":[...],"c":"suma","x":puestos por lugar, de -8 a 8}.',
    falta: 'cuántos puestos',
    sinCuanto: regla => regla.c === 'nodespide',
    limpia: (W, regla, armada, x) =>
      regla.c === 'nodespide'
        ? { ...armada, c: regla.c }
        : regla.c === 'suma' && x
          ? { ...armada, c: 'suma', x: acotaEntre(Math.round(x), -8, 8) }
          : 'no se entiende',
    dice: (regla, textos) =>
      regla.c === 'nodespide'
        ? `${textos.Q}: no se puede despedir${textos.s}.`
        : `${textos.Q}: ${regla.x > 0 ? 'suma' : 'recorta'} ${Math.abs(regla.x)} ${Math.abs(regla.x) > 1 ? 'puestos' : 'puesto'} cada lugar${textos.s}.`,
    empieza(W, regla) {
      if (regla.c !== 'suma') return;
      regla.p0 = {};
      for (const lugar of quien(W, regla.a, regla.si)) {
        regla.p0[lugar] = 1;
        ponRegla(W, 'pla', acotaEntre(reglaPara(W, 'pla', lugar) + regla.x, -8, 8), lugar);
      }
    },
    termina(W, regla) {
      if (regla.c === 'suma')
        for (const lugar in regla.p0) ponRegla(W, 'pla', acotaEntre(reglaPara(W, 'pla', lugar) - regla.x, -8, 8), lugar);
    },
    noDespide: (W, regla, ley, empresa) => regla.c === 'nodespide' && cumplimiento(ley, empresa) >= 0.5 && toca(W, regla, empresa)
  });
  pieza('precio', {
    ia: '{"v":"precio","a":[lugares],"c":"congela"} o {"v":"precio","a":[...],"c":"cambia","x":%}: precios de lo que vende un lugar.',
    falta: 'cuánto cambian los precios',
    sinCuanto: regla => regla.c === 'congela',
    limpia: (W, regla, armada, x) =>
      regla.c === 'congela' || (regla.c === 'cambia' && Number.isFinite(x))
        ? { ...armada, c: regla.c, x: regla.c === 'cambia' ? acotaEntre(x, -80, 200) : 0 }
        : 'no se entiende',
    dice: (regla, textos) =>
      `${textos.Q}: ${regla.c === 'congela' ? 'no se pueden subir los precios' : `los precios ${regla.x < 0 ? 'bajan' : 'suben'} ${textos.nf(Math.abs(regla.x))}%`}${textos.s}.`,
    empieza(W, regla) {
      regla.p0 = {};
      for (const lugar of quien(W, regla.a, regla.si)) {
        if (regla.c === 'cambia') {
          regla.p0[lugar] = marca(W, lugar);
          W.a[lugar].mk = acotaEntre(marca(W, lugar) * (1 + regla.x / 100), 0.2, 3);
        } else regla.p0[lugar] = W.px[lugar];
      }
    },
    termina(W, regla) {
      if (regla.c === 'cambia') for (const lugar in regla.p0) W.a[lugar].mk = regla.p0[lugar];
    },
    topePx: (W, regla, ley, lugar) => (regla.c === 'congela' && regla.p0 && regla.p0[lugar] !== undefined ? regla.p0[lugar] : 1e12)
  });

  // ───────── deudas, propiedad y reglas del pueblo ─────────
  pieza('deuda', {
    ia: '{"v":"deuda","a":[quiénes],"x":%}: perdona por única vez esa parte de lo que deben a los bancos.',
    falta: 'qué parte de la deuda',
    deUna: () => true,
    limpia: (W, regla, armada, x) => (x > 0 ? { ...armada, x: Math.min(100, x) } : 'no se sabe cuánto'),
    dice: (regla, textos) =>
      `Se perdona ${textos.nf(regla.x)}% de lo que deben a los bancos ${textos.q}${textos.s}. La pérdida la absorbe cada banco.`,
    unaVez(W, regla, ley) {
      for (const id of quien(W, regla.a, regla.si)) {
        const cuenta = W.a[id],
          banco = W.a[cuenta.bank];
        if (!banco) continue;
        for (const clase of ['loan', 'hipo', 'card']) {
          const x = ((cuenta[clase] || 0) * regla.x) / 100;
          if (x > 0) {
            cuenta[clase] -= x;
            cuenta.cum += x;
            banco.loans -= x;
            banco.cum -= x;
            ley.mov += x;
          }
        }
      }
    }
  });
  const reparteT = (W, regla, ley) => {
    // lo que pasa del tope cambia de dueño: al Estado o a quien trabaja o vive ahí
    for (const id of quien(W, regla.a, regla.si)) {
      if (id === 'gob' || cumplimiento(ley, id) < 0.5) continue;
      const suyas =
        regla.c === 'tierras'
          ? W.land.o.map((o, k) => (o === id ? k : -1)).filter(k => k >= 0)
          : hogares(W).filter(h => h !== id && W.a[h].prop === id && W.a[h].np);
      for (const bien of suyas.slice(regla.x))
        if (regla.c === 'tierras') expropiaLote(W, bien, regla.para, regla.pc);
        else expropiaCasa(W, bien, regla.para, regla.pc);
    }
  };
  pieza('tope', {
    ia: '{"v":"tope","a":[quiénes],"c":"tierras"|"casas","x":cuántas puede tener,"pc":% del valor que se le paga,"para":"trab" (quien la trabaja o vive ahí) o "gob"}.',
    falta: 'cuál es el tope',
    deUna: () => true,
    limpia: (W, regla, armada, x) =>
      ['tierras', 'casas'].includes(regla.c) && x >= 0
        ? {
            ...armada,
            c: regla.c,
            x: Math.floor(x),
            pc: acotaEntre(aNumero(regla.pc) || 0, 0, 150),
            para: regla.para === 'trab' ? 'trab' : 'gob'
          }
        : 'no se sabe de qué ni cuánto',
    dice(regla, textos) {
      const bien = regla.c === 'tierras' ? 'lotes de campo' : 'casas en alquiler',
        destino = regla.para === 'trab' ? (regla.c === 'tierras' ? 'a quien trabaja la tierra' : 'a quien vive ahí') : 'al Estado',
        pago = regla.pc ? `que paga ${textos.nf(regla.pc)}% del valor` : 'sin pago';
      return `${textos.Q}: hasta ${regla.x} ${bien} cada uno. El resto pasa ${destino}, ${pago}${textos.s}.`;
    },
    unaVez: reparteT,
    cadaMes: reparteT
  });
  const aQuien = regla => {
    const palanca = LISTA_DE_PALANCAS.find(l => l.id === regla.id);
    return regla.a.length && palanca.sc ? regla.a : [null];
  };
  pieza('palanca', {
    ia: '{"v":"palanca","id":palanca,"x":valor,"a":[a quiénes, solo si la palanca lo permite; vacío es para todos]}.',
    falta: regla => {
      const palanca = LISTA_DE_PALANCAS.find(l => l.id === regla.id);
      return palanca ? `a cuánto pasa: ${palanca.l[0].toLowerCase() + palanca.l.slice(1)}` : 'cuánto';
    },
    sinQuien: 1,
    sinCuanto: regla => (LISTA_DE_PALANCAS.find(l => l.id === regla.id) || {}).u === 'on',
    limpia(W, regla, armada, x) {
      const palanca = LISTA_DE_PALANCAS.find(l => l.id === regla.id),
        dirigida = armada.a;
      if (!palanca || palanca.a === 'sup' || palanca.a === 'cul' || !Number.isFinite(x)) return 'esa regla no existe';
      const validos = palanca.sc ? dirigida.filter(s => GRUPOS[s] || esDe(palanca.sc, s)) : [];
      if (dirigida.length && palanca.sc && !validos.length && !dirigida.some(s => JUNTO[s]))
        return 'esa regla no se puede aplicar a quien dice';
      return { v: 'palanca', id: palanca.id, x: acotaEntre(palanca.u === '$' ? x / PESO : x, palanca.min, palanca.max), a: validos };
    },
    dice(regla, textos) {
      const palanca = LISTA_DE_PALANCAS.find(l => l.id === regla.id);
      return `${palanca.l}: ${textos.val(palanca, regla.x)}${regla.a.length ? ', para ' + textos.q : ''}.`;
    },
    toca: (W, regla, id) => !regla.a.length || toca(W, regla, id),
    empieza(W, regla) {
      regla.old = aQuien(regla).map(quien => [
        quien,
        quien ? (W.ov[regla.id] && W.ov[regla.id][quien] !== undefined ? W.ov[regla.id][quien] : null) : W.r[regla.id]
      ]);
      for (const quien of aQuien(regla)) ponRegla(W, regla.id, regla.x, quien);
    },
    termina(W, regla) {
      for (const [quien, antes] of regla.old || [])
        if (quien ? W.ov[regla.id] && W.ov[regla.id][quien] === regla.x : W.r[regla.id] === regla.x) ponRegla(W, regla.id, antes, quien);
    }
  });
}
