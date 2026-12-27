/* Economía Espejo · Quién es quién y cómo se dice: nombres, cifras, fechas y plata en palabras. Lo usan las preguntas a la IA y la pantalla, para que las dos digan lo mismo. No dibuja nada. */
'use strict';

// ───── cifras y plata ─────
const cifra = (x, decimales = 0) =>
  (Object.is(x, -0) || Math.abs(x) < 0.5 / 10 ** decimales ? 0 : x).toLocaleString('es-AR', {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales
  });
const montoEnPesos = x => (x * Motor.PESO < -0.5 ? '−$\u00a0' : '$\u00a0') + plataAbreviada(Math.abs(x)).replace(' ', '\u00a0'),
  montoConSigno = x => (x * Motor.PESO > 0.5 ? '+' : '') + montoEnPesos(x),
  conSigno = (x, decimales = 1) =>
    (x > 0.5 / 10 ** decimales ? '+' : x < -0.5 / 10 ** decimales ? '−' : '') + cifra(Math.abs(x), decimales);
const enDolares = x => {
    const dolares = x * Motor.USDK,
      magnitud = Math.abs(dolares);
    return (
      (dolares < -0.5 ? '−' : '') +
      'US$ ' +
      (magnitud >= 1e6
        ? cifra(magnitud / 1e6, magnitud < 1e7 ? 1 : 0) + ' M'
        : magnitud >= 1e4
          ? cifra(magnitud / 1e3) + ' mil'
          : cifra(magnitud))
    );
  },
  cotizacion = x => '$ ' + cifra((x * Motor.DOLAR) / 10),
  porciento = decimales => valor => cifra(valor, decimales) + '%',
  cifraEntera = valor => cifra(valor);
const dato = (mes, clave) =>
  clave === 'expd' ? mes.exp / mes.tc : clave === 'impd' ? mes.imp / mes.tc : (mes[clave] || 0) * (clave === 'gini' ? 100 : 1); // lo que se compra y vende afuera va en dólares: en pesos, una devaluación lo infla
// ───── palabras ─────
const REGLA_POR_ID = Object.fromEntries(Motor.LISTA_DE_PALANCAS.map(l => [l.id, l])),
  iniciaEnMinuscula = texto => (/^[A-ZÁÉÍÓÚÑ]{2}/.test(texto) ? texto : texto[0].toLowerCase() + texto.slice(1)),
  iniciaEnMayuscula = texto => texto[0].toUpperCase() + texto.slice(1);
const enFila = lista =>
  lista.length < 2 ? lista.join('') : lista.slice(0, -1).join(', ') + (/^h?i[^ae]/i.test(lista.at(-1)) ? ' e ' : ' y ') + lista.at(-1);
const lapso = dias =>
  dias < 45
    ? `${dias} ${dias === 1 ? 'día' : 'días'}`
    : dias < 345
      ? `${cifra(dias / 30.4)} meses`
      : dias < 380
        ? '1 año'
        : dias % 365 < 20
          ? `${Math.floor(dias / 365)} años`
          : `${cifra(dias / 365, 1)} años`;
// ───── fechas ─────
const fechaCorta = dia => {
    const fecha = Motor.fechaDelDia(Math.max(1, Math.ceil(dia - 1e-6)));
    return `${fecha.d} ${Motor.MES[fecha.m].slice(0, 3)}`;
  },
  fechaConAno = dia => `${fechaCorta(dia)} ${Motor.fechaDelDia(Math.max(1, Math.ceil(dia - 1e-6))).y}`,
  fechaCompleta = dia => {
    const fecha = Motor.fechaDelDia(dia);
    return `${Motor.DIA[fecha.wd]} ${fecha.d} de ${Motor.MES[fecha.m]} de ${fecha.y}`;
  },
  mesConParte = dia => {
    const fecha = Motor.fechaDelDia(dia);
    return fecha.n + (fecha.d - 1) / 31;
  },
  mesYAno = mes => {
    const z = Motor.mesDe(mes);
    return `${Motor.MES[z.m].slice(0, 3)} ${z.y}`;
  };
const fechaISO = dia => {
  const fecha = Motor.fechaDelDia(dia);
  return `${fecha.y}-${String(fecha.m + 1).padStart(2, '0')}-${String(fecha.d).padStart(2, '0')}`;
};
const DIASE = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
// ───── quién es cada uno ─────
const tipo = id => {
  if (/^auto_/.test(id)) {
    const cuenta = A.a[id.slice(5)];
    return cuenta && cuenta.dur && cuenta.dur.auto && cuenta.np ? 'auto' : '';
  }
  if (/^p\d+$/.test(id)) return 'persona';
  if (/^vaca/.test(id)) return 'vaca';
  if (/^lote/.test(id)) return 'lote';
  if (['plaza', 'calle', 'cong', 'esc', 'hosp', 'comi', 'censo', 'aero', 'puerto', 'inst', 'bolsa'].includes(id)) return id;
  const cuenta = A.a[id];
  if (!cuenta) return '';
  if (cuenta.k !== 'hogar') return cuenta.k;
  return cuenta.obr
    ? 'obra'
    : cuenta.lot === 3
      ? ''
      : cuenta.lot === 1
        ? 'terreno'
        : cuenta.lot === 2
          ? 'finde'
          : cuenta.np
            ? 'hogar'
            : 'vacia';
};
const persona = id => A.p.find(p => p.id === +id.slice(1)),
  loteDe = id => (/^vaca/.test(id) ? +id.slice(4).split('_')[0] : +id.slice(4)),
  sigueActivo = id => (A.a[id].k !== 'hogar' ? !A.a[id].shut : A.a[id].np > 0),
  nombreCompleto = habitante => (habitante.n + ' ' + habitante.ap).trim();
function faltaLugar(id) {
  if (typeof id !== 'string') return false;
  return Boolean((A.a[id] && A.a[id].nunca) || Motor.sinLugar(A, id));
}
const MANDA = {
  luz: 'gob',
  agua: 'gob',
  gas: 'gob',
  esc: 'gob',
  hosp: 'gob',
  comi: 'gob',
  inst: 'gob',
  calle: 'gob',
  puerto: 'gob',
  aero: 'gob',
  censo: 'gob',
  bn: 'bc',
  bs: 'bc'
}; // quién toma las decisiones que no son propias
// ───── cómo se llama cada cosa ─────
const NAME = id => {
  if (/^auto_/.test(id)) return `Auto de ${A.a[id.slice(5)].n}`;
  if (/^p\d+$/.test(id)) {
    const habitante = persona(id);
    return habitante ? nombreCompleto(habitante) : 'Alguien que ya no está';
  }
  if (/^vaca/.test(id)) return 'Una vaca';
  if (/^lote/.test(id)) return enchufesIA.nombreEnElMapa(id) || `Lote ${loteDe(id) + 1}`;
  if (id === 'plaza') return 'Todo el pueblo';
  if (id === 'calle') return 'Las calles';
  if (A.sed && A.sed[id])
    return A.a[A.sed[id]] && A.a[A.sed[id]].lug ? A.a[A.sed[id]].n : (Motor.BARRIAL[A.sed[id]] || Motor.PUBLICO[A.sed[id]]) + ' del barrio';
  return A.a[id] ? A.a[id].n : Motor.GRUPOS[id] ? Motor.GRUPOS[id][0] : enchufesIA.nombreEnElMapa(id) || 'Todos';
};
const QUE = {
  inst: 'Servicio público',
  bolsa: 'Mercado',
  auto: 'Bien de un hogar',
  persona: 'Persona',
  hogar: 'Hogar',
  vacia: 'Casa vacía',
  terreno: 'Terreno libre',
  obra: 'Casa en construcción',
  finde: 'Casa de fin de semana',
  empresa: 'Empresa',
  banco: 'Banco',
  gob: 'Estado',
  bc: 'Estado',
  iglesia: 'Comunidad',
  ext: 'Afuera',
  lote: 'Campo',
  vaca: 'Animal',
  esc: 'Servicio público',
  hosp: 'Servicio público',
  comi: 'Servicio público',
  censo: 'Órgano del Estado',
  cong: 'Poder Legislativo',
  aero: 'Transporte',
  puerto: 'Comercio con el exterior',
  plaza: 'La macro',
  calle: 'Espacio público'
};
const LUGAR = {
  igl: 'la iglesia',
  plaza: 'la plaza',
  esc: 'la escuela',
  super: 'el súper',
  farm: 'la farmacia',
  bar: 'el bar',
  gob: 'la casa de gobierno',
  hosp: 'el hospital',
  clin: 'la clínica',
  bn: 'el Banco Norte',
  bs: 'el Banco Sur',
  bc: 'el Banco Central',
  cong: 'el Congreso',
  censo: 'el Censo',
  inst: 'el instituto',
  bolsa: 'la Bolsa',
  coop: 'la cooperativa',
  dist: 'la distribuidora',
  inmo: 'la inmobiliaria',
  aseg: 'la aseguradora',
  estan: 'la estancia',
  fab: 'la metalúrgica',
  acei: 'la aceitera',
  cant: 'la cantera',
  corr: 'el corralón',
  tall: 'el taller',
  pelu: 'la peluquería',
  estu: 'el estudio contable',
  luz: 'la represa',
  agua: 'la planta de agua',
  gas: 'la planta de gas',
  ropa: 'la casa de ropa',
  limp: 'la empresa de limpieza',
  trans: 'el transporte'
};
const nom = id =>
  LUGAR[id] ||
  (/^Familia /.test(A.a[id].n) ? 'la ' : '') +
    (tipo(id) === 'hogar'
      ? A.a[id].n.replace(/^Familia/, 'familia').replace(/^Casa p/, 'la casa p')
      : 'ext' === id
        ? 'el resto del mundo'
        : A.a[id].n);
// ───── una regla y su valor ─────
const NIVEL = ['Casi nadie', 'Pocos', 'Como hoy', 'Muchos', 'Casi todos'],
  CULT = motor => motor.LISTA_DE_PALANCAS.filter(l => l.a === 'cul');
const textoDelValor = (regla, valor) =>
  regla.u === 'cul'
    ? NIVEL[Math.round(valor / 25)]
    : regla.u === 'on'
      ? valor
        ? 'Sí'
        : 'No'
      : regla.u === '$'
        ? montoEnPesos(valor)
        : regla.u === 'US$'
          ? enDolares(valor)
          : cifra(valor, regla.st < 1 ? 1 : 0) + (regla.u[0] === '%' ? regla.u : regla.u ? ' ' + regla.u : '');
