/* Economía Espejo · Agentes de IA. La página le pregunta a la IA que conectó quien juega (conexion.js), solo cuando se aprieta un botón.
   La IA escribe reglas y decisiones; el motor revisa que existan, que haya con qué, y hace las cuentas. Sin conexión, el juego sigue con sus reglas de siempre. */
const estadoIA = { fn: null, est: '', err: '', ley: null, ctl: null, txt: '', ord: {}, res: {} };
const escapaHtml = s =>
  String(s === undefined || s === null ? '' : s).replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  ); // lo que escribe la IA entra siempre como texto
const FALLA = {
  not_granted: 'No diste permiso para usar la IA en este juego. Si cambiás de idea, volvé a abrirlo.',
  rate_limited: 'Llegaste al límite de uso de tu cuenta de IA por ahora. Probá más tarde.',
  sampling_disabled: 'La IA no está disponible en esta cuenta.',
  session_expired: 'Hay que volver a iniciar sesión en tu cuenta de IA.',
  refused: 'La IA prefirió no responder a ese texto. Probá decirlo de otra manera.',
  cancelled: 'Lo frenaste.',
  invalid_json: 'La respuesta llegó cortada o no se entendió. Probá otra vez.',
  sin: 'No hay una IA conectada. En el menú, «Conexión con la IA» dice cómo.',
  sin_clave: 'Falta conectar una IA. En el menú, «Conexión con la IA» dice cómo.',
  clave_mala: 'El proveedor no aceptó la clave. Revisala y probá de nuevo desde «Conexión con la IA», en el menú.',
  sin_saldo: 'Tu cuenta no tiene saldo o llegó a su límite de gasto. Se ve en la página de tu proveedor.',
  tope: 'Llegaste al tope de gasto que pusiste. Lo podés subir en «Conexión con la IA», en el menú.',
  sin_precio: 'Falta decir cuánto cobra ese modelo (IA_PRECIO, en el archivo .env). Sin eso, el tope no puede frenar el gasto.',
  sin_https: 'La dirección del proveedor (IA_URL) tiene que empezar con https, para que la clave no viaje a la vista.',
  modelo_cerrado: 'El modelo de tu computadora no contesta. Fijate que esté abierto.',
  muchas: 'El proveedor pidió ir más despacio. Esperá un minuto y probá otra vez.',
  ocupado: 'El proveedor está con mucha demanda. Probá en un rato.',
  sin_red: 'No se pudo llegar al proveedor de IA. Revisá la conexión a internet.',
  sin_servidor: 'El servidor del juego se cerró. Volvé a abrirlo con npm start.'
};
async function conIA() {
  // una sola espera para todas las consultas que salen juntas
  if (!estadoIA.fn)
    estadoIA.fn = (async () => {
      try {
        return globalThis.claude && claude.use ? await claude.use('sample') : null;
      } catch (e) {
        return null;
      }
    })();
  let f = await estadoIA.fn;
  if (!f) {
    estadoIA.fn = null;
    f = await conLocal();
  }
  if (!f) {
    estadoIA.fn = null;
    throw { code: 'sin' };
  }
  return f;
}
async function pide(t, tier) {
  const f = await conIA();
  return f.json(t, { modelTier: tier || 'default', cache: false, signal: estadoIA.ctl.signal });
}
// ───────── una ley: leerla, mostrarla y sancionarla ─────────
const leeLey = (txt, modo) =>
  conCalma('Leyendo la ley…', async () => {
    const z = await pide(pedidoLey(txt, modo));
    if (!z || !Array.isArray(z.reg)) throw { code: 'invalid_json' };
    const ok = [],
      no = []
        .concat(z.no || [])
        .map(String)
        .slice(0, 8);
    for (const r of z.reg.slice(0, 14)) {
      const q = Motor.revisa(A, r);
      if (typeof q === 'string') no.push(`Una parte quedó afuera: ${q}.`);
      else ok.push(q);
    }
    const ctl = Math.max(0, Math.min(100, +z.ctl || 0)),
      mul = Math.max(0, +z.mul || 0) / Motor.PESO;
    estadoIA.ley = {
      modo: MODOS[z.modo] ? z.modo : '',
      tit: String(z.tit || 'Ley nueva').slice(0, 70),
      txt,
      reg: ok,
      ctl: mul ? ctl : 0,
      mul: ctl ? mul : 0,
      meses: Math.max(0, +z.meses || 0),
      no,
      sup: []
        .concat(z.supuse || [])
        .map(String)
        .slice(0, 8)
    };
  });
const LUGARES = () => [...Motor.firmas(A), ...Motor.BANKS, 'gob', 'bc', 'igl'].filter(alive).filter(id => !estadoIA.exp || id !== 'gob'); // en un experimento, el Gobierno hace solo lo que le pone quien juega
function grupos30(solo, f) {
  // familias enteras juntas, en grupos parejos de unas treinta personas
  const k = h => A.p.filter(p => p.h === h && Motor.opina(p) && (!f || f.has(p.id))).length,
    L = Motor.hogaresHabitados(A).filter(h => k(h) && (!solo || solo.has(h))),
    T = Motor.sum(L.map(k)),
    c = T / Math.max(1, Math.ceil(T / 32));
  const G = [];
  let n = 0;
  for (const h of L) {
    (G[Math.min(Math.floor(n / c), Math.ceil(T / 32) - 1)] ||= []).push(h);
    n += k(h);
  }
  return G.filter(Boolean);
}
async function piensan(l, que, solo) {
  // solo: a quiénes se les pregunta, si no es a todos
  // primero cada uno contesta lo que quiere; después, aparte, se pasa al juego. A quien la IA se saltea se le vuelve a preguntar una vez, y si igual falta, se dice
  ecos();
  const LG = LUGARES().filter(f => !solo || solo.has(f)),
    PP = A.p.filter(p => Motor.opina(p) && (!solo || solo.has(p.h) || solo.has('p' + p.id))),
    una = interfaz.cada === 1,
    P = new Map(),
    F = new Map(),
    JP = new Map(),
    JF = new Map(),
    QP = new Map(),
    QF = new Map();
  let mal = null,
    basta = 0;
  const pon = (m, z) => {
      for (const d of z)
        if (d && d.id !== undefined) {
          const p = m === P || m === JP || m === QP,
            id = p ? parseFloat(d.id) : d.id;
          if (!m.has(id) && (p ? PP.some(q => q.id === id) : LG.includes(id))) m.set(id, d);
        }
    },
    casas = (pp, f) => (pp.length ? grupos30(new Set(pp.map(p => p.h)), f) : []);
  const arma = (pp, lg, f) =>
    una
      ? [...pp.map(p => [() => pedidoPersonas([p.h], l, p), P]), ...lg.map(q => [() => pedidoLugares([q], l), F])]
      : [...casas(pp, f).map(H => [() => pedidoPersonas(H, l, null, f), P]), ...(lg.length ? [[() => pedidoLugares(lg, l), F]] : [])];
  const dijo = d =>
      String((d && d.dice) || '')
        .trim()
        .slice(0, 400),
    trozos = l => {
      const n = Math.ceil(l.length / 32) || 1;
      return Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, i * n + n));
    },
    pasa = (pp, lg, sueltos) => {
      /* sueltos: la segunda vez va en pedidos chicos, para que una respuesta rota no deje afuera a las demás */ const f = new Set(
          pp.map(p => p.id)
        ),
        R = new Map([...pp.map(p => [p.id, dijo(P.get(p.id))]), ...lg.map(q => [q, dijo(F.get(q))])]);
      return [
        ...(sueltos ? trozos([...new Set(pp.map(p => p.h))]) : casas(pp, f)).map(H => [() => pedidoPasaP(H, R, l), JP]),
        ...(sueltos ? trozos(lg) : lg.length ? [lg] : []).map(g => [() => pedidoPasaL(g, R, l), JF])
      ];
    };
  const tanda = async (T, txt, sola) => {
    const cosa = sola ? 'consultas' : 'grupos';
    let n = 0,
      sig = 0;
    estadoIA.est = `${txt} (0 de ${T.length} ${cosa})`;
    render();
    const turno = async () => {
      while (sig < T.length && !basta) {
        const [t, m] = T[sig++];
        try {
          let z = await pide(t(), sola ? 'quick' : 'default');
          if (sola && z && !Array.isArray(z)) z = [z];
          if (!Array.isArray(z)) throw { code: 'invalid_json' };
          pon(m, z);
        } catch (e) {
          mal = mal || e;
          if (e && CORTAN.includes(e.code)) {
            mal = e;
            basta = 1;
          }
        }
        if (estadoIA.est) {
          estadoIA.est = `${txt} (${++n} de ${T.length} ${cosa})`;
          if (!sola || n % 5 === 0 || n === T.length) render();
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(T.length, 8) }, turno));
  }; // de a ocho, y si se llega al límite no se insiste
  const faltan = () => [PP.filter(p => !P.has(p.id)), LG.filter(f => !F.has(f))],
    quedan = () => [PP.filter(p => dijo(P.get(p.id)) && !JP.has(p.id)), LG.filter(f => dijo(F.get(f)) && !JF.has(f))];
  await tanda(arma(PP, LG, estadoIA.he ? new Set(PP.map(p => p.id)) : undefined), que, una);
  let [fp, fl] = faltan();
  if (!basta && P.size + F.size && fp.length + fl.length) {
    mal = null;
    await tanda(arma(fp, fl, new Set(fp.map(p => p.id))), 'Otra vez a quienes no contestaron', una);
    [fp, fl] = faltan();
  }
  if ((mal && mal.code === 'cancelled') || (!P.size && !F.size)) throw mal || { code: 'invalid_json' };
  let [qp, ql] = quedan();
  for (let i = 0; i < 2 && !basta && qp.length + ql.length; i++) {
    if (i) mal = null;
    await tanda(pasa(qp, ql, i > 0), 'Se pasa al juego lo que dijeron');
    [qp, ql] = quedan();
  }
  if (mal && mal.code === 'cancelled') throw mal;
  for (const [m, t] of [
    [JP, P],
    [JF, F]
  ])
    for (const [id, d] of m) m.set(id, copiado(d, dijo(t.get(id)), id)); // queda solo lo que está en sus palabras
  for (let i = 0; i < 2 && !basta; i++) {
    // quien no dijo cuánto lo dice ahora; el juego no lo elige por nadie
    const g = (m, t, Q) => [...m].filter(([id, d]) => sinNum(d).length && !Q.has(id)).map(([id, d]) => [id, dijo(t.get(id)), d]),
      a = g(JP, P, QP),
      b = g(JF, F, QF),
      T = [];
    if (!a.length && !b.length) break;
    const n = una ? 1 : 24,
      m0 = mal;
    for (const [l, Q] of [
      [a, QP],
      [b, QF]
    ])
      for (let k = 0; k < l.length; k += n) T.push([() => pedidoCuanto(l.slice(k, k + n)), Q]);
    await tanda(T, 'Se les pregunta cuánto a quienes no lo dijeron', una);
    if (mal && mal.code === 'cancelled') throw mal;
    mal = m0;
    for (const [m, Q] of [
      [JP, QP],
      [JF, QF]
    ])
      for (const [id, r] of Q) if (m.has(id) && sinNum(m.get(id)).length && !ponCuanto(m.get(id), r)) Q.delete(id);
  }
  const no = [...fp.map(p => `${p.n} ${p.ap}`), ...fl.map(f => A.a[f].n)].map(escapaHtml),
    nq = qp.length + ql.length,
    cr = l ? ', y si la ley les toca se toma que la cumplen' : '';
  if (no.length || nq)
    estadoIA.err =
      `${mal && FALLA[mal.code] ? FALLA[mal.code] + ' ' : ''}${no.length ? `No ${no.length > 1 ? 'contestaron' : 'contestó'}: ${no.length > 6 ? no.slice(0, 5).join(', ') + ` y ${no.length - 5} más` : enFila(no)}. ${no.length > 1 ? 'Siguen' : 'Sigue'} como hasta ahora${cr}. ` : ''}${nq ? `Lo que ${nq > 1 ? `dijeron ${nq}` : 'dijo uno'} no se pudo pasar al juego: ${nq > 1 ? 'siguen' : 'sigue'} como hasta ahora${cr}.` : ''}`.trim();
  const une = (m, j, p) =>
    [...m].map(([id, d]) => {
      const q = { ...(j.has(id) ? decision(j.get(id), id) : {}), id, dice: dijo(d) };
      if (p && l && (q.cumple === undefined || q.cumple === null)) q.cumple = 100;
      return q;
    });
  return { P: une(P, JP, 1), F: une(F, JF), tot: PP.length + LG.length }; // quien no dijo que no cumple, cumple
}
function aplica({ P, F, tot }, l) {
  const n0 = (A.dic || []).length,
    L = l && l.id,
    s = new Set(LUGARES());
  let n = 0;
  for (const d of P) {
    const p = persona('p' + d.id);
    if (p) {
      d.oy = escucha(p);
      Motor.mira(A, p);
    }
  }
  const R = Motor.decidenP(A, P, L);
  for (const h in R) if (R[h].some(x => x[3] !== 'cum')) n++;
  for (const d of F) if (s.has(d.id)) Motor.mira(A, d.id);
  for (const d of F)
    if (
      s.has(d.id) &&
      Motor.decide(A, d.id, { ...d, cumple: l && Motor.alcanza(A, l, d.id) ? d.cumple : undefined, ley: L }).some(x => x[3] !== 'cum')
    )
      n++;
  return [Math.min(tot, A.dic.filter(d => d.d === A.day && d.x).length), n, tot];
}
const sancionar = () => {
  const L = estadoIA.ley;
  if (!L || !L.reg.length) return;
  conCalma('Cada persona está decidiendo qué hacer con la ley…', async () => {
    let l = null;
    const key = 'nor' + A.lid;
    if (
      cambio('Ley: ' + L.tit, 'cong', key, () => {
        l = Motor.sanciona(A, L);
        return !!l;
      }) === false
    ) {
      estadoIA.err = 'No se pudo sancionar.';
      return;
    }
    estadoIA.ley = null;
    estadoIA.txt = '';
    interfaz.tb.leyes = 'Decisiones';
    render();
    const D = await piensan(l, 'Cada persona está decidiendo qué hacer con la ley');
    cambio('Ley: ' + l.tit, 'cong', key, () => {
      l.res = aplica(D, l);
    });
  });
};
const conNovedad = () =>
  new Set([
    ...A.p.filter(p => Motor.opina(p) && (n => !n || n.length)(Motor.novedad(A, p))).map(p => p.h),
    ...LUGARES().filter(f => (n => !n || n.length)(Motor.novedad(A, f)))
  ]); // casas y lugares donde pasó algo desde que lo pensaron
const revisen = () =>
  conCalma('Cada uno está mirando cómo viene…', async () => {
    const S = conNovedad();
    if (!S.size) {
      aviso('A nadie le pasó nada que lo haga cambiar de idea.');
      return;
    }
    const D = await piensan(null, 'Cada uno está mirando cómo viene', S);
    let n = 0;
    const r = cambio('Cada uno revisó lo que hace', 'plaza', 'piensan' + A.day, () => {
      n = aplica(D, null)[1];
      return n > 0;
    });
    aviso(r === false ? 'Lo pensaron, y nadie cambió nada.' : `${n} ${n > 1 ? 'cambiaron' : 'cambió'} algo.`);
  });
// ───────── en un experimento, cada uno decide cuando le pasa algo ─────────
function atentos() {
  // sigue a cada persona y a cada lugar, y junta a los que tienen algo que pensar para preguntarles de una vez
  const F = {},
    E = new Map(),
    LG = () => [...Motor.firmas(A), ...Motor.BANKS, 'bc', 'igl'].filter(alive),
    V = paralelos.antes,
    d0 = A.day,
    foto = (k, x) => {
      F[k] = Motor.vistazo(A, V, x);
    };
  let ult = -99,
    ulc = 0;
  for (const p of A.p) {
    foto('p' + p.id, p);
    F['p' + p.id].d0 = 1;
  }
  for (const f of LG()) {
    foto('l' + f, f);
    if (f !== 'bc') F['l' + f].d0 = 1;
  }
  const anota = (k, n) => {
    if (!n.length) return;
    const e = E.get(k) || E.set(k, { t: A.day, l: [] }).get(k);
    for (const x of n) if (!e.l.some(y => y[1] === x[1])) e.l.push(x);
  };
  return {
    mira() {
      // una vez por semana, desde el primer mes; devuelve a quiénes preguntarles ahora, o nada
      const t = A.day - d0;
      for (const p of t < 28 ? [] : A.p)
        if (Motor.opina(p)) {
          const k = 'p' + p.id;
          if (!F[k]) foto(k, p);
          else anota(p.h, Motor.lePaso(A, V, p, F[k]));
        }
      for (const f of LG())
        if (F['l' + f])
          anota(
            f,
            Motor.lePaso(A, V, f, F['l' + f]).filter(x => t >= 28 || x[0] === 'cita')
          );
        else foto('l' + f, f);
      for (const k of E.keys()) if (!A.a[k] || (A.a[k].k === 'hogar' && !A.p.some(p => p.h === k && Motor.opina(p)))) E.delete(k);
      if (!E.size) return null;
      const n = A.p.filter(p => E.has(p.h) && Motor.opina(p)).length + LG().filter(f => E.has(f)).length,
        viejo = A.day - Math.min(...[...E.values()].map(e => e.t));
      if (t >= 28 && t - ult >= 28 && (n >= 24 || viejo >= 35)) return new Map([...E].map(([k, e]) => [k, e.l]));
      const L = [...E].filter(([k]) => A.a[k].k !== 'hogar');
      return t - ulc >= 14 && L.some(([, e]) => e.l.some(x => ['cita', 'queja', 'reservas'].includes(x[0])))
        ? new Map(L.map(([k, e]) => [k, e.l]))
        : null; // a quien dirige un lugar se le pregunta el día que dijo, sin esperar a los demás
    },
    listo(S) {
      for (const p of A.p) if (S.has(p.h)) foto('p' + p.id, p);
      for (const f of LG()) if (S.has(f)) foto('l' + f, f);
      for (const k of S.keys()) E.delete(k);
      ulc = A.day - d0;
      if ([...S.keys()].some(k => A.a[k] && A.a[k].k === 'hogar')) ult = ulc;
    }
  };
}
const primeros = () => {
  const m = new Map(Motor.avisaIVA(copia(A)).map(f => [f, [['iva', 'cambió el IVA de lo que vende']]])),
    s = new Set(LUGARES());
  for (const q of Motor.fondos(A))
    if (q.d === A.day)
      for (const r of q.reg)
        for (const id of Motor.quien(A, r.a, r.si))
          if (s.has(id) && !m.has(id)) m.set(id, [['fondo', 'empieza un cambio que le toca a este lugar']]);
  return m;
}; // quiénes deciden el mismo día del cambio, antes de que se mueva un precio
const suParte = id =>
  Motor.fondos(A)
    .flatMap(q => q.reg.filter(r => Motor.quien(A, r.a, r.si).includes(id)).map(r => ` LO QUE LE TOCA A ESTE LUGAR: ${leeRegla(r)}`))
    .join('');
const porque = k => {
  const l = ((estadoIA.por && estadoIA.por.get && estadoIA.por.get(k)) || []).filter(x => x[0] !== 'cita' && x[0] !== 'queja');
  /* eso ya está en su renglón */ return l && l.length ? ` LO QUE PASÓ: ${l.map(x => x[1]).join('; ')}.` : '';
};
async function decidenExp(S) {
  // el pueblo espera quieto mientras deciden los de S: a quién le pasó algo y qué
  const r = separados.antes;
  if (!paralelos.solo || paralelos.solo0 !== r.d) {
    paralelos.solo = copia(A);
    paralelos.solo0 = r.d;
  }
  A.a.bc.li = interfaz.x.d1 || 0;
  /* mientras dura, el dólar lo maneja quien dirige el Banco Central */ if (A.day === r.d) Motor.avisaIVA(A);
  let D = null;
  estadoIA.exp = 1;
  estadoIA.por = S;
  estadoIA.est = 'Lo piensan aquellos a quienes les pasó algo';
  estadoIA.err = '';
  estadoIA.ctl = new AbortController();
  render();
  try {
    D = await responden('Lo piensan aquellos a quienes les pasó algo', S);
  } catch (e) {
    estadoIA.err = FALLA[e && e.code] || 'No se pudo consultar a la IA. El tiempo siguió sin sus decisiones.';
    if (!e || !e.code) console.error(e);
  }
  if (D) {
    const pr = (r.t || []).map(x => String(x[0]).replace(/^x/, ''));
    for (const d of [...D.P, ...D.F]) {
      if (Array.isArray(d.reg)) d.reg = d.reg.filter(q => q && !pr.includes(q.id));
      if (pr.includes('mpc') || pr.includes('expe')) delete d.gasto;
      if (pr.includes('flo') || pr.includes('cra')) delete d.dolar;
      if (pr.includes('s_aum') || pr.includes('s_des')) delete d.planta;
    }
    /* lo que se está probando no lo deshace nadie */ const z = aplica(D, null);
    if (A.day === r.d) Motor.esperan(A);
    (r.ia = r.ia || []).push({ d: A.day, r: z[0], n: z[1], t: z[2], q: [...S].map(([k, v]) => [k, [...new Set(v.map(x => x[0]))]]) });
    graba(A);
  }
  estadoIA.exp = 0;
  estadoIA.por = null;
  estadoIA.est = '';
  estadoIA.ctl = null;
  return !!D;
}
const anular = id => {
  const l = (A.nor || []).find(l => l.id === id);
  if (l) {
    aviso(cambio('Derogada: ' + l.tit, 'cong', 'dno' + id, () => Motor.deroga(A, id)));
    render();
  }
};
// ───────── una orden a uno solo ─────────
const NOVOL = /^(loto|robo|choque|incendio|hela|vaca|ied|accidente|enfermo|sana|trata|muerte|despide|dano|acc|hijo|canasta)$/,
  NOGR = /Percances|Clima|masivos|Corrida|^Salud$/;
const duenoDe = id => {
    const t = tipo(id);
    return t === 'persona' ? persona(id).h : id;
  },
  puedeOir = id => {
    const t = tipo(id);
    return ['persona', 'hogar', 'empresa', 'banco', 'gob', 'bc', 'iglesia'].includes(t) && !(t === 'persona' && !Motor.opina(persona(id)));
  };
const dirigeA = p => (p && p.job && p.job !== 'igl' && Motor.jefe(A, p.job) === p ? p.job : '');
const oyente = id => (puedeOir(id) ? id : MANDA[id] || (id === 'cong' ? 'gob' : '')); // a quién le llega lo que se dice en cada lugar
const suyos = id => ACTS(id).filter(a => !a.ir && !NOVOL.test(a.id) && !NOGR.test(a.g));
const queSabe = id => {
  const h = duenoDe(id),
    p = tipo(id) === 'persona' && persona(id);
  return {
    h,
    p,
    crG: A.a[h].k === 'hogar',
    crP: Motor.tomaGente(h),
    T: [
      ...suyos(id).map(a => ['', a]),
      ...(p
        ? suyos(h)
            .filter(a => !suyos(id).some(b => b.id === a.id))
            .map(a => ['h:', a])
        : []),
      ...(p && dirigeA(p)
        ? suyos(dirigeA(p))
            .filter(a => a.g === 'Personal')
            .map(a => ['j:', a])
        : [])
    ]
  };
}; // qué sabe hacer el juego por cada uno
const ordenar = (id, txt) =>
  conCalma('Lo está pensando…', async () => {
    ecos();
    const c = await pide(pedidoOrden(id, txt)),
      dice = String((c && c.dice) || '')
        .trim()
        .slice(0, 500);
    if (!dice) throw { code: 'invalid_json' };
    const z0 = await pide(pedidoPasaO(id, txt, dice));
    if (!z0 || typeof z0 !== 'object') throw { code: 'invalid_json' };
    const z = await cierraO(id, txt, dice, z0);
    if (!tipo(id)) return;
    const h = duenoDe(id),
      hizo = [],
      falla = [];
    let H = [];
    for (const q of [].concat(z.hace || []).slice(0, 4)) {
      const de = /^h:/.test(q && q.id) ? h : /^j:/.test(q && q.id) ? dirigeA(persona(id)) || id : id,
        a = suyos(de).find(a => a.id === String(q && q.id).replace(/^[hj]:/, ''));
      if (!a) continue;
      const v = {};
      let mal = false;
      for (const f of a.f) {
        const x = (q.d || {})[f.k];
        if (f.t === 'sel') {
          const o = f.o.find(o => String(o[0]) === String(x));
          if (!o && x !== undefined) mal = true;
          v[f.k] = String(o ? o[0] : f.v !== undefined ? f.v : f.o[0] && f.o[0][0]);
        } else if (f.t === 'date') v[f.k] = /^\d{4}-\d\d-\d\d$/.test(x) && (!f.a || x >= f.a) ? x : f.v;
        else {
          const n = +x;
          v[f.k] = isFinite(n) && x !== undefined ? Math.max(f.a, Math.min(f.b, n)) : f.v;
        }
      }
      const r = mal ? false : cambio(`${a.l}: ${NAME(de)}`, de, 'ia' + id + A.day, () => a.go(v));
      if (r === false) falla.push(`${a.l}: ${mal ? 'no estaba entre las opciones.' : a.no || 'no se pudo.'}`);
      else
        hizo.push(
          a.l +
            (a.f.length
              ? ` (${a.f
                  .map(f =>
                    f.t === 'sel'
                      ? (/^[hp]\d+$/.test(v[f.k]) ? x => x : iniciaEnMinuscula)(
                          (f.o.find(o => String(o[0]) === String(v[f.k])) || [0, ''])[1]
                        )
                      : f.t === '$'
                        ? '$ ' + cifra(v[f.k])
                        : /%/.test(f.l)
                          ? cifra(v[f.k]) + '%'
                          : v[f.k]
                  )
                  .filter(Boolean)
                  .join(', ')})`
              : '')
        );
    }
    for (const x of [].concat(z.no || []).slice(0, 3))
      falla.push(`${mayus(String(x).slice(0, 120)).replace(/\.$/, '')}: el juego todavía no sabe hacerlo.`);
    const { hace, f: _f, ...D } = z,
      pp = tipo(id) === 'persona' ? persona(id) : null,
      da = () => (pp ? Motor.decidenP(A, [{ ...D, id: pp.id }])[h] : Motor.decide(A, h, D));
    if (z.algo)
      cambio(`Pedido a ${NAME(id)}`, id, 'ia' + id + A.day, () => {
        const x = pp && JSON.stringify(pp.pl);
        H = da() || [];
        if (pp && JSON.stringify(pp.pl) !== x) hizo.push(pp.pl ? 'Su proyecto es ' + planTxt(pp.pl) : 'Dejó su proyecto');
        return H.length > 0 || hizo.length > 0;
      });
    else da();
    if (A.dic && A.dic[0] && A.dic[0].id === h) {
      falla.push(...pendTxt(A.dic[0]).map(x => x + '.'));
      A.dic[0].z = hizo;
      if (pp && pp.dj) pp.dj[0].l = '';
    }
    estadoIA.res[id] = { q: txt, dice: String(z.dice || ''), hizo: [...hizo, ...H.map(cuentaH)], falla };
    if (separados.antes && separados.antes.key === 'ia' + id + A.day) separados.antes.n = A.marks.at(-1).t = `Pedido a ${NAME(id)}`;
    estadoIA.ord[id] = '';
  });
const cuentaH = h => {
  if (h[3] === 'gsu') return `${h[0]}: le ${h[2] > h[1] ? 'sube' : 'baja'} el sueldo a ${montoEnPesos(h[2])}`;
  if (h[3] === 'gto')
    return `Gastar ${h[2] > h[1] ? 'más' : 'menos'}: como ${cifra(h[2])} de cada $100 que entran, en vez de ${cifra(h[1])}, contando lo que saca de lo guardado`;
  if (h[3] === 'tra') return `Pasa a sus precios ${cifra(h[2])}% del cambio del IVA; venía en ${cifra(h[1])}%`;
  if (/^va:/.test(h[3]))
    return h[2] <= 0
      ? `Dejar de comprar en ${NAME(h[3].slice(3))}`
      : `Comprar ${cifra(Math.abs(h[2] / Math.max(1, h[1]) - 1) * 100)}% ${h[2] > h[1] ? 'más' : 'menos'} en ${NAME(h[3].slice(3))}`;
  if (h[3] === 'tcb')
    return Math.abs(h[2] / h[1] - 1) < 0.001
      ? `Deja fijo el dólar en $ ${cifra(h[2])}`
      : `Fija el dólar en $ ${cifra(h[2])}; estaba en $ ${cifra(h[1])}`;
  if (h[3] === 'cri') return 'Cambia cuándo toma y cuándo despide gente';
  if (h[3] === 'gde') return `Despide a ${h[0]}`;
  if (h[3] === 'gen') return `Deja a cargo a ${h[0]}`;
  const l = REGLA_POR_ID[h[3]],
    f = v =>
      h[3] === 'deu'
        ? montoEnPesos(v)
        : h[3] === 'mk'
          ? conSigno(v - 100, 0) + '%'
          : h[3] === 'pla'
            ? cifra(v)
            : h[3] === 'cum'
              ? cifra(v) + '%'
              : val(l, v);
  return h[3] === 'mk'
    ? `Precios: ${conSigno((h[2] / h[1] - 1) * 100, 0)}%`
    : h[3] === 'cum'
      ? h[2] <= 0
        ? 'No cumple la ley'
        : `Cumple la ley ${cifra(h[2])}% de las veces`
      : `${h[0]}: de ${f(h[1])} a ${f(h[2])}`;
};
// ───────── cómo se ve ─────────
const quienDic = d => (d.w !== undefined && persona('p' + d.w) ? ['p' + d.w, nombreCompleto(persona('p' + d.w))] : [d.id, NAME(d.id)]),
  cumpleTxt = c =>
    c === undefined ? '' : c >= 95 ? 'Va a cumplir' : c <= 5 ? 'No va a cumplir' : `Va a cumplir ${cifra(c)}% de las veces`;
const pendTxt = d => [
  ...(d.f || []).map(x => 'Quiso ' + x),
  ...(d.s || []).map(x => `Depende de algo que todavía no pasó: «${x}»`),
  ...(d.sc || []).map(x => `No dijo cuánto: «${x}»`)
]; // lo que dijo que hace y no pasó, y por qué
