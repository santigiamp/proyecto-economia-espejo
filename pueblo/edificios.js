/* Economía Espejo · edificios por dentro.
   Cada edificio se arma con lo que el motor sabe: cuánta gente trabaja, qué stock tiene y quién está adentro a esta hora. El 3D lo dibuja igual que una casa. */
(() => {
  const MEDIA_VUELTA = Math.PI,
    MIRA_FONDO = -MEDIA_VUELTA / 2,
    MIRA_FRENTE = MEDIA_VUELTA / 2,
    MIRA_IZQUIERDA = MEDIA_VUELTA,
    MIRA_DERECHA = 0; // hacia dónde mira cada uno: pared del fondo, frente, pared izquierda, derecha
  // qué clase de lugar es cada uno
  const TIPO = {
    super: 'super',
    farm: 'tienda',
    ropa: 'tienda',
    tecno: 'tienda',
    corr: 'deposito',
    dist: 'deposito',
    coop: 'deposito',
    estan: 'deposito',
    gas: 'deposito',
    bn: 'banco',
    bs: 'banco',
    trans: 'banco',
    aero: 'banco',
    igl: 'iglesia',
    esc: 'aula',
    hosp: 'sala',
    clin: 'sala',
    bar: 'bar',
    pelu: 'pelu',
    tall: 'taller',
    fab: 'taller',
    acei: 'taller',
    luz: 'taller',
    agua: 'taller',
    hidro: 'taller',
    inst: 'labo',
    cong: 'recinto',
    gob: 'gobierno'
  };
  for (const clave of ['bc', 'bolsa', 'censo', 'comi', 'inmo', 'tele', 'aseg', 'estu', 'limp', 'obra', 'obr2']) TIPO[clave] = 'oficina';
  const COL = {
    farm: ['#3f9d6b', '#e9f4ee'],
    ropa: ['#b0567a', '#f3e6ec'],
    tecno: ['#3b6ea5', '#e6edf4'],
    bar: ['#8a4b2d', '#efdfcb'],
    pelu: ['#c06a86', '#f5e8ec'],
    bn: ['#2f5d8a', '#e6ebf0'],
    bs: ['#3c7a55', '#e7efe9'],
    esc: ['#d9a441', '#f3ead6'],
    hosp: ['#5aa0a8', '#e6f1f2'],
    clin: ['#7a8fc0', '#eceff7'],
    igl: ['#8c7a5b', '#efe7d6'],
    cong: ['#8d2f36', '#e6dcc6'],
    gob: ['#a8655f', '#f3ded6']
  };
  // lo que se va armando de un edificio, y con qué se le ponen muebles, puestos de trabajo y lugares para quien viene
  function abreTaller([color, pared]) {
    const piezas = [],
      bloqueos = [],
      puestos = { silla: [], trab: [], vis: [], limpia: [] },
      colorMadera = '#8f6a45',
      deco = [],
      ventanas = [];
    const ponMueble = (modelo, x, y, z, ancho, fondo, alto, color, extra = {}) => {
        piezas.push({ n: modelo, x, y, z, w: ancho, d: fondo, h: alto, col: color, r: 0, ...extra });
        if (!extra.paso && z < 1) bloqueos.push([x, y, x + ancho, y + fondo]);
      },
      ponPuesto = (x, y, angulo, pose, dice, extra = {}) =>
        puestos.trab.push({ x, y, th: angulo, k: extra.pie ? 'cocina' : pose, t: dice, r: 0, ...extra }),
      ponVisita = (x, y, angulo, pose, dice, extra = {}) => puestos.vis.push({ x, y, th: angulo, k: pose, t: dice, r: 0, ...extra });
    const mesa = (x, y, dice, extra = {}) => {
      ponMueble('escri', x, y + 0.55, 0, 1.2, 0.55, 0.74, colorMadera, { pc: 1 });
      ponMueble('silla', x + 0.4, y, 0, 0.42, 0.42, 0.45, '#3a4246', { patas: 1 });
      ponPuesto(x + 0.6, y + 0.25, MIRA_FRENTE, 'teclea', dice, { ap: [x + 0.1, y + 0.2], ...extra });
    }; // un escritorio con su silla
    const asiento = (x, y, dice, pose = 'sienta') => {
      ponMueble('silla', x - 0.2, y - 0.2, 0, 0.4, 0.4, 0.44, color, { patas: 1 });
      ponVisita(x, y, MIRA_FRENTE, pose, dice, { ap: [x, y + 0.55] });
    };
    return { piezas, bloqueos, puestos, color, pared, colorMadera, deco, ventanas, ponMueble, ponPuesto, ponVisita, mesa, asiento };
  }

  function armaSuper({ color, ventanas, ponMueble, ponPuesto, ponVisita }) {
    const ancho = 10.4;
    const fondo = 8.8;
    const ronda = 1;
    ponMueble('helad', 0.5, 0.06, 0, 5.4, 0.8, 1.9, '#dfe6e8', { gn: [6, 7, 8, 9, 10, 11] });
    for (let fila = 0; fila < 3; fila++) {
      const y = 2.1 + fila * 1.75;
      ponMueble('gond', 1.1, y, 0, 4.9, 0.62, 1.35, '#c9cdd0', { f: fila, st: 1 });
      for (let i = 0; i < 4; i++) {
        ponVisita(1.8 + i * 1.15, y + 1.02, MIRA_FONDO, 'nada', 'Eligiendo qué llevar');
        if (fila === 0) ponVisita(1.8 + i * 1.15, y - 0.42, MIRA_FRENTE, 'nada', 'Eligiendo qué llevar');
      }
    }
    for (let i = 0; i < 3; i++) {
      ponMueble('mostr', 7.5, 1.6 + i * 2.1, 0, 0.6, 1.4, 0.9, color, { cj: 1 });
      ponPuesto(8.5, 2.3 + i * 2.1, MIRA_IZQUIERDA, 'teclea', 'Cobrando en la caja', { pie: 1 });
      ponVisita(6.95, 2.3 + i * 2.1, MIRA_DERECHA, 'nada', 'Pagando en la caja', { caja: 1 });
    }
    for (let i = 0; i < 4; i++)
      ponPuesto(
        [1.4, 3.6, 5.6, 2.6][i],
        [7.1, 7.1, 7.1, 1.35][i],
        MIRA_FONDO,
        'cocina',
        i === 3 ? 'Reponiendo la heladera' : 'Reponiendo la góndola'
      );
    ventanas.push([0, 8.6], [1, 4]);
    return { ancho, fondo, ronda };
  }

  function armaTienda({ color, colorMadera, ventanas, ponMueble, ponPuesto, ponVisita, id, empleados }) {
    const ancho = 8;
    const fondo = 6.6;
    const ronda = 1;
    ponMueble('gond', 0.4, 0.06, 0, 4.4, 0.5, 1.95, '#d8d2c4', { gen: id });
    ponMueble('estX', 0.06, 1.4, 0, 0.5, 3.6, 1.6, '#d8d2c4', { gen: id });
    ponMueble('mostr', 5.2, 1.7, 0, 2.2, 0.6, 0.95, color, { cj: 1 });
    for (let i = 0; i < Math.max(2, Math.min(3, empleados)); i++)
      ponPuesto(5.55 + i * 0.75, 1.2, MIRA_FRENTE, 'teclea', id === 'farm' ? 'Preparando un remedio' : 'Atendiendo', { pie: 1 });
    ponPuesto(2.6, 1.05, MIRA_FONDO, 'cocina', 'Ordenando los estantes');
    for (let i = 0; i < 3; i++) ponVisita(5.55 + i * 0.75, 2.75, MIRA_FONDO, 'nada', 'Esperando que lo atiendan');
    ponMueble(id === 'tecno' ? 'electro' : 'exhib', 2.1, 2.6, 0, 1.8, 0.9, 0.8, id === 'tecno' ? '#eef0ef' : colorMadera, { gen: id });
    ponVisita(2.6, 4, MIRA_FONDO, 'nada', 'Mirando');
    ponVisita(3.6, 4, MIRA_FONDO, 'nada', 'Mirando');
    ponVisita(1.1, 3.2, MIRA_IZQUIERDA, 'nada', 'Mirando');
    ventanas.push([0, 6.2]);
    return { ancho, fondo, ronda };
  }

  function armaDeposito({ color, ventanas, ponMueble, ponPuesto, ponVisita, mesa, id, empleados }) {
    const ancho = 9.6;
    const fondo = 7.6;
    const ronda = 1;
    const piso = ['#b9b4aa', '#b1aca2'];
    for (let i = 0; i < 3; i++) ponMueble('gond', 0.5 + i * 2.5, 0.06, 0, 2.2, 0.75, 2, '#a07a4c', { caja: 1 });
    for (let i = 0; i < 4; i++)
      ponMueble(
        'pila',
        1 + (i % 2) * 2,
        2.5 + (i >> 1) * 1.9,
        0,
        1.1,
        1,
        [0.95, 0.6, 0.7, 1.05][i],
        id === 'coop' || id === 'estan' ? '#d8c08c' : '#c69a62',
        { bolsa: id === 'coop' || id === 'estan' || id === 'corr', tubo: id === 'gas' }
      );
    mesa(6.6, 1.6, 'Anotando lo que entra y sale');
    if (empleados > 6) mesa(8.1, 1.6, 'Haciendo pedidos');
    for (let i = 0; i < 5; i++)
      ponPuesto(
        [1.4, 3.4, 5.4, 2.55, 4.6][i],
        [1.25, 1.25, 1.25, 3.5, 5][i],
        [MIRA_FONDO, MIRA_FONDO, MIRA_FONDO, MIRA_IZQUIERDA, MIRA_IZQUIERDA][i],
        i > 2 ? 'nada' : 'cocina',
        i > 2 ? 'Contando mercadería' : 'Acomodando mercadería'
      );
    ponMueble('mostr', 6.4, 4.1, 0, 2.4, 0.6, 0.95, color, { cj: 1 });
    ponPuesto(7.2, 3.6, MIRA_FRENTE, 'teclea', 'Atendiendo', { pie: 1 });
    for (let i = 0; i < 3; i++) ponVisita(6.8 + i * 0.8, 5.2, MIRA_FONDO, 'nada', 'Haciendo un pedido');
    ventanas.push([1, 5.4], [0, 8.8]);
    return { ancho, fondo, piso, ronda };
  }

  function armaBanco({ color, colorMadera, deco, ventanas, ponMueble, ponPuesto, ponVisita, mesa, asiento }) {
    const ancho = 9;
    const fondo = 7.4;
    ponMueble('mostr', 1, 1.8, 0, 4.6, 0.6, 1.02, color, { vid: 1, cj: 1 });
    for (let i = 0; i < 4; i++) ponPuesto(1.6 + i * 1.1, 1.3, MIRA_FRENTE, 'teclea', 'Atendiendo en la ventanilla', { pie: 1 });
    for (let i = 0; i < 8; i++)
      ponVisita(
        i < 4 ? 1.6 + i * 1.1 : 1.6 + (i - 4) * 1.1,
        i < 4 ? 2.85 : 3.65,
        MIRA_FONDO,
        'nada',
        i < 4 ? 'En la ventanilla' : 'Haciendo la cola'
      );
    mesa(6.9, 1.4, 'Con un cliente');
    mesa(6.9, 3.4, 'Revisando papeles');
    mesa(6.9, 5.4, 'Revisando papeles');
    for (let i = 0; i < 4; i++) asiento(1.4 + i * 0.8, 5.7, 'Esperando su turno');
    ponMueble('biblio', 0.06, 4.2, 0, 0.35, 1.15, 1.5, colorMadera);
    ponMueble('planta', 0.3, 0.4, 0, 0.4, 0.4, 0.4, '#b5694a');
    deco.push(['y', 1, 1.75, 4.6, 0.3, color]);
    ventanas.push([0, 7.6]);
    return { ancho, fondo };
  }

  const EN_ADORACION = 'En adoración al Santísimo';

  function armaPresbiterio({ colorMadera, ponMueble, ponPuesto }, ancho, centroX, adoracion) {
    ponMueble('tarima', 1.6, 0.1, 0, ancho - 3.2, 3, 0.16, '#a88c64', { piso: 1, paso: 1 });
    ponMueble('sagrario', centroX - 0.38, 0.04, 0.16, 0.76, 0.4, 1.62, '#d2a23c');
    ponMueble('altar', centroX - 1.3, 1.5, 0.16, 2.6, 0.85, 0.95, '#f4f1e8');
    ponMueble('atril', centroX + 2.6, 2, 0.16, 0.45, 0.4, 1.1, colorMadera);
    if (adoracion) {
      ponMueble('custodia', centroX - 0.25, 1.72, 1.11, 0.5, 0.4, 0.72, '#d9a63c');
      ponMueble('recli', centroX - 0.3, 3.25, 0, 0.6, 0.62, 0.9, colorMadera);
      ponPuesto(centroX, 3.73, MIRA_FONDO, 'arrodilla', EN_ADORACION);
    } else {
      ponPuesto(centroX, 1.15, MIRA_FRENTE, 'nada', 'Preparando el altar', { alto: 0.16 });
      ponPuesto(centroX + 2.82, 1.7, MIRA_FRENTE, 'lee', 'Leyendo', { alto: 0.16, pie: 1 });
    }
  }

  function armaBancosDeIglesia({ colorMadera, ponMueble, ponVisita }, ancho, adoracion) {
    const BANCOS_X = [0.9, ancho - 5.3],
      ANCHO_BANCO = 4.4;
    for (const x of BANCOS_X) ponMueble('frente', x, 3.75, 0, ANCHO_BANCO, 0.07, 0.88, colorMadera);
    for (let fila = 0; fila < 13; fila++)
      for (const lado of [0, 1]) {
        const x = BANCOS_X[lado],
          y = 4.45 + fila * 1.05;
        ponMueble('banca', x, y, 0, ANCHO_BANCO, 0.42, 0.45, colorMadera);
        ponMueble('reclina', x + 0.05, y - 0.6, 0.06, ANCHO_BANCO - 0.1, 0.2, 0.1, '#7a2f35', { paso: 1 });
        if (adoracion) {
          if (fila < 3)
            for (const j of [3, 4])
              ponVisita(x + 0.31 + j * 0.54, y - 0.5, MIRA_FONDO, 'arrodilla', EN_ADORACION, { ord: fila * 4 + lado * 2 + (j > 3) });
          continue;
        }
        for (let j = 0; j < 8; j++)
          ponVisita(x + 0.31 + j * 0.54, y + 0.16, MIRA_FONDO, 'sienta', 'En la iglesia', {
            ap: [j < 4 ? x - 0.45 : x + ANCHO_BANCO + 0.45, y - 0.28],
            ord: (j < 4 ? 3 - j : j - 4) * 1000 + fila * 4 + lado * 2 + (j > 3)
          });
      }
  }

  // la iglesia: entran sentadas unas doscientas personas, en dos hileras de trece bancos largos, con el pasillo al medio y uno a cada costado
  function armaIglesia({ taller }) {
    const ancho = 12.6,
      fondo = 19.8,
      alto = 4.6,
      centroX = ancho / 2,
      piso = ['#d3c4a6', '#c3b08f'],
      adoracion = window.Pueblo.solo;
    armaPresbiterio(taller, ancho, centroX, adoracion);
    armaBancosDeIglesia(taller, ancho, adoracion);
    const { puestos, deco } = taller;
    puestos.vis.sort((a, b) => a.ord - b.ord); // cada uno entra a su banco desde el pasillo que le queda más cerca, y se llenan primero los lugares del medio
    deco.push(['y', centroX - 0.07, 2.02, 0.14, 1.12, '#6d4c30'], ['y', centroX - 0.38, 2.72, 0.76, 0.13, '#6d4c30']);
    for (const y of [4.6, 7.4, 10.2, 13, 15.8])
      for (let panel = 0; panel < 6; panel++)
        deco.push([
          'x',
          y + (panel % 2) * 0.32,
          1.2 + (panel >> 1) * 0.42,
          0.3,
          0.39,
          ['#c9543f', '#3f78a8', '#e0b440', '#4c9468', '#8a5aa0', '#d98a3a'][(panel + Math.round(y)) % 6]
        ]);
    return { ancho, fondo, alto, piso };
  }

  function armaAula({ colorMadera, deco, ponMueble, ponPuesto, ponVisita, W }) {
    const chicos = Math.max(12, W.p.filter(p => p.t === 'menor' && p.age > 3).length),
      columnas = chicos > 24 ? 6 : 4,
      filas = Math.min(7, Math.ceil(chicos / columnas));
    const ancho = 2 + columnas * 1.65;
    const fondo = 2.7 + filas * 1.4;
    deco.push(
      ['y', 2.3, 1, 4.4, 1.15, '#e9dcc0'],
      ['y', 2.38, 1.08, 4.24, 0.99, '#2f5d4a'],
      ['y', 2.7, 1.7, 1.2, 0.04, '#eef3ee'],
      ['y', 2.7, 1.5, 1.8, 0.04, '#eef3ee'],
      ['y', 5, 1.4, 0.9, 0.5, '#3a6b56'],
      ['x', 2.4, 1.2, 1.6, 1, '#8fb7d0'],
      ['x', 2.6, 1.45, 0.6, 0.4, '#7da35c'],
      ['x', 3.35, 1.3, 0.45, 0.55, '#7da35c']
    );
    ponMueble('escri', ancho - 2.1, 0.6, 0, 1.3, 0.6, 0.74, colorMadera, { libre: 1 });
    ponPuesto(3.6, 0.75, MIRA_FRENTE, 'lee', 'Dando clase', { pie: 1 });
    ponPuesto(5.6, 0.75, MIRA_FRENTE, 'nada', 'Dando clase');
    ponPuesto(ancho - 0.4, 2.4, MIRA_IZQUIERDA, 'nada', 'Mirando cómo trabajan');
    ponPuesto(ancho - 0.4, 5, MIRA_IZQUIERDA, 'nada', 'Mirando cómo trabajan');
    for (let fila = 0; fila < filas; fila++)
      for (let columna = 0; columna < columnas; columna++) {
        const x = 0.75 + columna * 1.65,
          y = 2.2 + fila * 1.4;
        ponMueble('pupi', x, y, 0, 0.85, 0.45, 0.62, '#c79a5c');
        ponMueble('silla', x + 0.22, y + 0.62, 0, 0.38, 0.38, 0.4, '#5a7d9a', { patas: 1 });
        ponVisita(x + 0.42, y + 0.76, MIRA_FONDO, 'lee', 'En clase', { ap: [x + 1.22, y + 0.8] });
      }
    return { ancho, fondo };
  }

  function armaSala({ color, deco, ponMueble, ponPuesto, ponVisita, mesa, asiento, id, empleados }) {
    const ancho = 10;
    const fondo = 7.6;
    const piso = ['#e9eff0', '#d3dfe1'];
    for (let i = 0; i < 5; i++) {
      const x = 0.6 + i * 1.75;
      ponMueble('cama', x, 0.12, 0, 0.95, 2, 0.4, '#f6f8f8', { mad: '#b9c4c8', frazada: color });
      ponMueble('resp', x, 0.03, 0, 0.95, 0.08, 0.95, '#b9c4c8');
      ponVisita(x + 0.48, 0.4, MIRA_FRENTE, 'acuesta', 'En tratamiento', { cama: 1, ap: [x + 1.22, 1.3] });
      deco.push(['y', x + 0.1, 1.5, 0.75, 0.3, '#dfe8ea'], ['y', x + 0.2, 1.58, 0.2, 0.14, color]);
    }
    for (let i = 0; i < 4; i++)
      ponPuesto(1.7 + i * 1.75, 2.55, MIRA_FONDO, 'cocina', id === 'hosp' ? 'Recorriendo las camas' : 'Con un paciente');
    mesa(7.6, 4, 'Dando turnos');
    if (empleados > 5) mesa(7.6, 5.7, 'Con las historias clínicas');
    for (let i = 0; i < 6; i++) asiento(1.2 + i * 0.85, 5.6, 'Esperando el turno');
    return { ancho, fondo, piso };
  }

  function armaBar({ color, colorMadera, ventanas, ponMueble, ponPuesto, ponVisita }) {
    const ancho = 9;
    const fondo = 7.6;
    const madera = 1;
    ponMueble('gond', 0.5, 0.06, 0, 4.6, 0.4, 1.9, colorMadera, { gen: 'bar' });
    ponMueble('mostr', 0.8, 1.5, 0, 4.3, 0.55, 1.05, color, { cafe: 1 });
    for (let i = 0; i < 3; i++) ponPuesto(1.4 + i * 1.3, 1, MIRA_FRENTE, 'cocina', 'Atrás de la barra');
    ponPuesto(5.9, 2.7, MIRA_FRENTE, 'nada', 'Atendiendo las mesas');
    for (let i = 0; i < 5; i++) {
      const x = [1.5, 4, 6.5, 2.7, 5.4][i],
        y = [3.7, 3.7, 3.7, 5.9, 5.9][i];
      ponMueble('mesab', x - 0.35, y - 0.35, 0, 0.7, 0.7, 0.74, colorMadera);
      ponMueble('silla', x - 0.92, y - 0.2, 0, 0.4, 0.4, 0.44, colorMadera, { patas: 1 });
      ponMueble('silla', x + 0.52, y - 0.2, 0, 0.4, 0.4, 0.44, colorMadera, { patas: 1 });
      ponVisita(x - 0.72, y, MIRA_DERECHA, 'mate', 'Tomando algo', { ap: [x - 0.72, y + 0.55] });
      ponVisita(x + 0.72, y, MIRA_IZQUIERDA, 'come', 'Comiendo algo', { ap: [x + 0.72, y + 0.55] });
    }
    ventanas.push([1, 4.4], [0, 7.4]);
    return { ancho, fondo, madera };
  }

  function armaPeluqueria({ color, colorMadera, deco, ventanas, ponMueble, ponPuesto, ponVisita, mesa, asiento }) {
    const ancho = 7.6;
    const fondo = 6;
    for (let i = 0; i < 3; i++) {
      const x = 1.3 + i * 1.9;
      deco.push(['y', x - 0.5, 0.95, 1, 1.2, '#f7f2e8'], ['y', x - 0.43, 1.02, 0.86, 1.06, '#bfd6dc']);
      ponMueble('repisa', x - 0.5, 0.04, 0.7, 1, 0.3, 0.06, colorMadera, { paso: 1 });
      ponMueble('silla', x - 0.23, 0.75, 0, 0.46, 0.46, 0.5, color, { patas: 1 });
      ponVisita(x, 0.98, MIRA_FONDO, 'sienta', 'Cortándose el pelo', { ap: [x + 0.62, 1.1] });
      ponPuesto(x, 1.62, MIRA_FONDO, 'cocina', 'Cortando el pelo');
    }
    mesa(5.6, 3.4, 'Dando turnos');
    for (let i = 0; i < 3; i++) asiento(1.3 + i * 0.85, 4.4, 'Esperando su turno', 'lee');
    ventanas.push([1, 3.4]);
    return { ancho, fondo };
  }

  function armaTaller({ bloqueos, ventanas, ponMueble, ponPuesto, ponVisita, mesa, id }) {
    const ancho = 10;
    const fondo = 7.8;
    const ronda = 1;
    const piso = ['#aaa9a4', '#a3a29d'];
    const maquina = id === 'luz' ? 'turbina' : id === 'agua' || id === 'acei' || id === 'hidro' ? 'tanque' : 'maq';
    if (id === 'tall') {
      for (let i = 0; i < 2; i++) {
        ponMueble('coche', 1.1 + i * 3.1, 2.4, 0.5, 1.7, 3.4, 1.05, ['#b8452f', '#3f6f9a'][i], { ele: 1 });
        bloqueos.push([1.1 + i * 3.1, 2.4, 2.8 + i * 3.1, 5.8]);
        ponPuesto(2 + i * 3.1, 6.15, MIRA_FONDO, 'cocina', 'Arreglando un auto');
        ponPuesto(3.15 + i * 3.1, 4, MIRA_IZQUIERDA, 'cocina', 'Arreglando un auto');
      }
      ponMueble('gond', 0.5, 0.06, 0, 5.4, 0.5, 1.8, '#8d959a', { caja: 1 });
      ponVisita(7, 5, MIRA_FONDO, 'nada', 'Esperando el auto');
      ponVisita(7.9, 5, MIRA_FONDO, 'nada', 'Esperando el auto');
    } else
      for (let i = 0; i < 4; i++) {
        const x = 0.9 + (i % 2) * 3.1,
          y = 0.5 + (i >> 1) * 3;
        ponMueble(maquina, x, y, 0, 1.9, 1.3, maquina === 'tanque' ? 1.9 : 1.35, ['#5f7f8f', '#7a8a5a', '#8f6f5f', '#5f6f8f'][i], { i });
        ponPuesto(
          x + 0.95,
          y + 1.75,
          MIRA_FONDO,
          'cocina',
          id === 'luz' ? 'Controlando la turbina' : id === 'agua' ? 'Controlando el agua' : 'Trabajando en la máquina'
        );
      }
    mesa(7.8, 1.2, id === 'tall' ? 'Haciendo un presupuesto' : 'Controlando los números');
    mesa(7.8, 3.4, 'Con los pedidos');
    ponMueble('pila', 7.9, 5.6, 0, 1.1, 1, 0.7, '#c69a62');
    ponVisita(6.4, 6.4, MIRA_FONDO, 'nada', 'Esperando');
    ventanas.push([1, 6.2], [0, 8.6]);
    return { ancho, fondo, piso, ronda };
  }

  function armaEstrado({ ponMueble }, centroX, bordeEstrado) {
    ponMueble('grada', centroX - 2.75, 0.1, 0, 5.5, bordeEstrado - 0.1, 0.16, '#8a5a38');
    ponMueble('grada', centroX - 1.95, 0.1, 0.16, 3.9, 1.02, 0.16, '#935f3b', { paso: 1 });
    for (const lado of [-1, 0, 1])
      ponMueble('trono', centroX + lado * 1.05 - 0.28, 0.22, 0.32, 0.56, 0.5, lado ? 1.15 : 1.5, '#7f262d', { paso: 1 });
    ponMueble('presi', centroX - 1.7, 0.74, 0.32, 3.4, 0.36, 0.82, '#6f4428', { paso: 1 });
    for (const lado of [-1, 1]) {
      ponMueble('escriB', centroX + lado * 2.32 - 0.32, 0.75, 0.16, 0.64, 0.36, 0.72, '#7a4c2e', { paso: 1 });
      ponMueble('mastil', centroX + lado * 2.42 - 0.06, 0.28, 0.16, 0.12, 0.12, 2.45, '#c9a24a', { paso: 1, s: lado });
    }
    ponMueble('atrilO', centroX - 0.3, 2.18, 0, 0.6, 0.36, 1.12, '#6f4428');
  }

  // en `piezas` va un cuadradito en el centro de cada pieza, para saber qué tapa a qué; lo que no deja pasar es `bloqueos`
  function ponPiezaDeBanca(piezas, [x, y], angulo, modelo, z, alto, extra) {
    piezas.push({ n: modelo, x: x - 0.1, y: y - 0.1, z, w: 0.2, d: 0.2, h: alto, col: '#8d2f36', r: 0, X: x, Y: y, a: angulo, ...extra });
  }

  function armaBancaDelRecinto(taller, banca) {
    const { piezas, bloqueos } = taller,
      { centroX, centroY, radio, fila, i, lado, pasillo, pasoAngulo } = banca;
    const angulo = MEDIA_VUELTA / 2 + lado * (pasillo + pasoAngulo * (i + 0.5)),
      coseno = Math.cos(angulo),
      seno = Math.sin(angulo),
      ubica = (avance, corrido = 0) => [centroX + coseno * avance - seno * corrido, centroY + seno * avance + coseno * corrido],
      anchoPuesto = pasoAngulo * radio;
    ponPiezaDeBanca(piezas, ubica(radio - 0.55), angulo, 'pupC', 0, 0.74, { w1: pasoAngulo * (radio - 0.55) + 0.02, k: (i + fila) % 3 });
    ponPiezaDeBanca(piezas, ubica(radio), angulo, 'butaca', 0, 0.45, { w1: 0.54 });
    piezas.push({
      n: 'espal',
      x: ubica(radio + 0.24)[0] - 0.03,
      y: ubica(radio + 0.24)[1] - 0.03,
      z: 0.46,
      w: 0.06,
      d: 0.06,
      h: 0.5,
      r: 0,
      X: ubica(radio + 0.24)[0],
      Y: ubica(radio + 0.24)[1],
      a: angulo,
      w1: 0.54,
      col: '#8d2f36'
    });
    for (const corrido of [-0.36, -0.12, 0.12, 0.36]) {
      const [x, y] = ubica(radio - 0.55, corrido * pasoAngulo * (radio - 0.55));
      bloqueos.push([x - 0.1, y - 0.1, x + 0.1, y + 0.1]);
    }
    for (const corrido of [-0.15, 0.15])
      for (const avance of [-0.12, 0.14]) {
        const [x, y] = ubica(radio + avance, corrido);
        bloqueos.push([x - 0.1, y - 0.1, x + 0.1, y + 0.1]);
      }
    const [x, y] = ubica(radio - 0.02);
    return [x, y, [-lado, lado].flatMap(u => [0.57, 0.53, 0.62, 0.67].map(q => ubica(radio + q, u * anchoPuesto * 0.5)))];
  }

  function armaHemiciclo(taller, { centroX, centroY, radios }) {
    const bancas = [];
    radios.forEach((radio, fila) => {
      const pasillo = Math.asin(0.66 / radio),
        desdeAngulo = fila ? 0.12 : 0.3,
        porFila = Math.floor(((MEDIA_VUELTA / 2 - pasillo - desdeAngulo) * radio) / 0.8),
        pasoAngulo = (MEDIA_VUELTA / 2 - pasillo - desdeAngulo) / porFila;
      for (const lado of [-1, 1])
        for (let i = 0; i < porFila; i++) {
          bancas.push(armaBancaDelRecinto(taller, { centroX, centroY, radio, fila, i, lado, pasillo, pasoAngulo }));
        }
    });
    return bancas;
  }

  // se entra a la banca por atrás, por donde haya lugar
  function sientaEnLasBancas(taller, bancas, { ancho, fondo, centroX, centroY }) {
    const { bloqueos, ponVisita } = taller;
    // cuánto lugar libre hay en un punto
    const aire = ([x, y]) =>
      x < 0.3 || y < 0.3 || x > ancho - 0.3 || y > fondo - 0.3
        ? 0
        : Math.min(
            ...bloqueos.map(([desdeX, desdeY, hastaX, hastaY]) =>
              Math.hypot(Math.max(desdeX - x, 0, x - hastaX), Math.max(desdeY - y, 0, y - hastaY))
            )
          );
    for (const [x, y, entradas] of bancas) {
      const aires = entradas.map(aire),
        primera = aires.findIndex(v => v > 0.25),
        i = primera < 0 ? aires.indexOf(Math.max(...aires)) : primera;
      ponVisita(x, y, Math.atan2(centroY - y, centroX - x), 'sienta', 'Escuchando el debate', { ap: entradas[i] });
    }
  }

  // el Congreso: hemiciclo de tres filas mirando al estrado. Acá no trabaja nadie con sueldo: las bancas son para quien venga
  function armaRecinto({ taller }) {
    const ancho = 13.6,
      fondo = 8.6,
      alto = 3.3,
      madera = 1,
      centroX = ancho / 2,
      centroY = 1.75,
      radios = [2.5, 4.15, 5.8],
      bordeEstrado = 1.62;
    const { piezas, ponPuesto } = taller;
    piezas.push(
      { n: 'recMuro', x: 0, y: 0, z: 0, w: 0.01, d: 0.01, h: 0.001, r: 0, An: ancho, D: fondo, H: alto, cx: centroX },
      {
        n: 'recPiso',
        x: 0,
        y: 0,
        z: 0,
        w: 0.01,
        d: 0.01,
        h: 0.002,
        r: 0,
        An: ancho,
        D: fondo,
        cx: centroX,
        cy: centroY,
        R: radios,
        y0: bordeEstrado
      }
    ); // paredes y alfombra: se dibujan primero y no tapan el paso
    armaEstrado(taller, centroX, bordeEstrado);
    ponPuesto(centroX, 1.86, MIRA_FRENTE, 'lee', 'Hablando en el recinto', { pie: 1 });
    const bancas = armaHemiciclo(taller, { centroX, centroY, radios });
    sientaEnLasBancas(taller, bancas, { ancho, fondo, centroX, centroY });
    return { ancho, fondo, alto, madera };
  }

  function armaDespacho({ colorMadera, ponMueble, ponVisita }) {
    ponMueble('sillonB', 2.5, 0.55, 0.1, 0.72, 0.13, 1.2, '#5b2a24');
    ponMueble('sillonA', 2.5, 0.68, 0, 0.72, 0.56, 0.46, '#6b322a');
    ponMueble('escriG', 1.7, 1.42, 0, 2.32, 0.86, 0.78, '#6a4027');
    const escritorio = { x: 2.86, y: 0.98, th: MIRA_FRENTE, k: 'teclea', t: 'En el despacho principal', r: 0, ap: [1.98, 1.02], des: 1 };
    for (const postigo of [1.35, 4.2]) ponMueble('mastil', postigo, 0.3, 0, 0.12, 0.12, 2.35, '#c9a24a', { s: postigo > 3 ? 1 : -1 });
    for (const x of [2.3, 3.42]) {
      ponMueble('silla', x - 0.21, 2.86, 0, 0.42, 0.42, 0.45, '#6b322a', { patas: 1 });
      ponMueble('dorso', x - 0.21, 3.24, 0.45, 0.42, 0.04, 0.45, '#6b322a');
      ponVisita(x, 3.02, MIRA_FONDO, 'sienta', 'En una audiencia', { ap: [x + (x < 3 ? -0.55 : 0.55), 3.1] });
    }
    ponMueble('biblio', 0.06, 1.7, 0, 0.35, 1.15, 1.5, colorMadera);
    ponMueble('planta', 0.3, 0.35, 0, 0.4, 0.4, 0.4, '#e9e6e0');
    ponMueble('mampara', 5.5, 0.02, 0, 0.08, 2.7, 1.75, '#7b4f33', { eje: 1 });
    ponMueble('mampara', 0.02, 4, 0, 3.5, 0.08, 1.05, '#7b4f33');
    return escritorio;
  }

  function armaSalaDeReuniones({ ponMueble, ponVisita }) {
    ponMueble('mesaR', 7, 1.85, 0, 3.2, 1.05, 0.75, '#7b4f33');
    for (let i = 0; i < 4; i++)
      for (const enfrente of [0, 1]) {
        const x = 7.42 + i * 0.79,
          y = enfrente ? 3.02 : 1.33;
        ponMueble('silla', x - 0.2, y, 0, 0.4, 0.4, 0.45, '#4a3a34', { patas: 1 });
        ponMueble('dorso', x - 0.2, enfrente ? y + 0.37 : y - 0.01, 0.45, 0.4, 0.04, 0.45, '#4a3a34');
        if (enfrente) ponVisita(x, y + 0.18, MIRA_FONDO, 'sienta', 'Esperando una audiencia', { ap: [x + 0.39, y + 0.72] });
        else ponVisita(x, y + 0.2, MIRA_FRENTE, 'sienta', 'Esperando una audiencia', { ap: [x + 0.39, y - 0.42] });
      }
  }

  function armaTramites({ puestos, color, ponMueble, ponVisita, mesa, asiento }, ancho, columnas, DESDE_X) {
    // escritorios de quienes trabajan acá, mostrador y espera
    const lugares = [],
      antes = puestos.trab.length;
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < columnas; i++)
        mesa(DESDE_X + i * 2 + (j ? 0 : 0.1), 4.75 + j * 1.95, i % 2 ? 'Revisando papeles' : 'Trabajando en la computadora');
    lugares.push(...puestos.trab.splice(antes));
    const mostradorX = ancho - 3.3;
    ponMueble('mostr', mostradorX, 5.35, 0, 2.7, 0.55, 1, color, { cj: 1 });
    for (let i = 0; i < 2; i++)
      lugares.push({
        x: mostradorX + 0.7 + i * 1.3,
        y: 4.85,
        th: MIRA_FRENTE,
        k: 'cocina',
        t: 'Atendiendo un trámite',
        r: 0,
        pie: 1,
        mos: 1
      });
    for (let i = 0; i < 3; i++) ponVisita(mostradorX + 0.5 + i * 0.85, 6.35, MIRA_FONDO, 'nada', 'Haciendo un trámite');
    for (let i = 0; i < 3; i++) asiento(mostradorX + 0.45 + i * 0.85, 7.45, 'Esperando su turno');
    lugares.push({ x: ancho * 0.55 - 1.1, y: 4.35, th: MIRA_DERECHA, k: 'barre', t: 'Barriendo', r: 0, lim: 1 });
    return lugares;
  }

  const puestoQueQuiere = persona =>
    /Intendente|Goberna|Presiden/.test(persona.pos)
      ? 'des'
      : /Barrend|Limpieza|Orden/.test(persona.pos)
        ? 'lim'
        : /Administrativ/.test(persona.pos)
          ? 'mos'
          : 'ap';

  // cuántos puestos hacen falta para que a cada uno del plantel le toque un número distinto
  function cupoSinChoques(lugares, plantel) {
    let cupo = lugares.length;
    for (let cupoProbado = lugares.length; cupoProbado >= Math.max(1, plantel.length); cupoProbado--)
      if (new Set(plantel.map(p => p.id % cupoProbado)).size === plantel.length) {
        cupo = cupoProbado;
        break;
      }
    return cupo;
  }

  // a cada uno, su lugar: Interior busca el puesto por el número de la persona, así que se ordenan para que coincida
  function repartePorNumero(lugares, plantel) {
    const cupo = cupoSinChoques(lugares, plantel);
    const orden = Array(cupo).fill(null),
      sinDueño = lugares.slice();
    for (const persona of plantel.slice().sort((a, b) => (puestoQueQuiere(b) !== 'ap') - (puestoQueQuiere(a) !== 'ap'))) {
      const numero = persona.id % cupo,
        quiereEste = puestoQueQuiere(persona);
      if (orden[numero]) continue;
      let i = sinDueño.findIndex(z => z[quiereEste] && (quiereEste === 'ap' ? !z.des : 1));
      if (i < 0) i = sinDueño.findIndex(z => !z.des);
      orden[numero] = sinDueño.splice(Math.max(0, i), 1)[0];
    }
    sinDueño.sort((a, b) => !!(a.des || a.lim) - !!(b.des || b.lim));
    for (let i = 0; i < cupo; i++) if (!orden[i]) orden[i] = sinDueño.shift();
    return orden;
  }

  // la Casa de Gobierno: despacho principal, sala de reuniones, escritorios y mostrador de trámites
  function armaGobierno({ taller, id, empleados, W, motor }) {
    const { piezas, puestos, ventanas } = taller,
      plantel = motor.empleadosDe(W, id).filter(p => motor.place(p) === id),
      columnas = Math.max(3, Math.ceil((empleados - 2) / 2)),
      DESDE_X = 0.7,
      ancho = DESDE_X + columnas * 2 + 5.3,
      fondo = 8.8,
      alto = 2.9,
      madera = 1;
    piezas.push(
      { n: 'gobMuro', x: 0, y: 0, z: 0, w: 0.01, d: 0.01, h: 0.001, r: 0, An: ancho, D: fondo, H: alto, xm: 5.5 },
      {
        n: 'alfG',
        x: 0,
        y: 0,
        z: 0,
        w: 0.01,
        d: 0.01,
        h: 0.002,
        r: 0,
        l: [
          [1.05, 0.5, 3.6, 3, '#8c3a3f'],
          [ancho * 0.55 - 0.55, 4.15, 1.1, fondo - 4.25, '#8c3a3f'],
          [6.6, 0.95, 4, 2.75, '#56697a']
        ]
      }
    );
    const lugares = [armaDespacho(taller)];
    armaSalaDeReuniones(taller);
    lugares.push(...armaTramites(taller, ancho, columnas, DESDE_X));
    puestos.trab.push(...repartePorNumero(lugares, plantel));
    ventanas.push([0, 2.86], [0, 8.6], [1, 6.2]);
    return { ancho, fondo, alto, madera };
  }

  function armaOficina({ color, colorMadera, deco, ventanas, ponMueble, ponVisita, mesa, asiento, id, tipo, empleados }) {
    const ancho = Math.max(7.6, Math.ceil(Math.min(12, empleados + 1) / 3) * 2 + 2.4);
    const fondo = 8.2;
    const madera = 1;
    const filas = 3,
      columnas = Math.ceil(Math.min(12, empleados + 1) / filas),
      tarea =
        tipo === 'labo'
          ? 'Con un experimento'
          : id === 'censo'
            ? 'Cargando datos'
            : id === 'bolsa'
              ? 'Siguiendo los precios'
              : 'Trabajando en la computadora';
    for (let j = 0; j < filas; j++) for (let i = 0; i < columnas; i++) mesa(1.5 + i * 2, 1.1 + j * 1.75, tarea);
    if (tipo === 'labo') {
      ponMueble('mostr', 0.5, 0.06, 0, 3.6, 0.55, 0.92, '#e9eef0', { tubos: 1 });
    } else ponMueble('biblio', 0.06, 2.6, 0, 0.35, 1.15, 1.5, colorMadera);
    ponMueble('biblio', 0.06, 4.1, 0, 0.35, 1.15, 1.5, colorMadera);
    ponMueble('planta', ancho - 0.7, 0.25, 0, 0.4, 0.4, 0.4, '#b5694a');
    ponMueble('mostr', ancho - 2.6, 6.5, 0, 1.7, 0.5, 0.95, color, { cj: 1 });
    for (let i = 0; i < 3; i++)
      ponVisita(ancho - 2.3 + i * 0.6, 7.4, MIRA_FONDO, 'nada', id === 'comi' ? 'Haciendo una denuncia' : 'Haciendo un trámite');
    for (let i = 0; i < 2; i++) asiento(1.6 + i * 0.85, 7, 'Esperando');
    if (id === 'bolsa')
      deco.push(
        ['y', 1.4, 1.35, 3.6, 0.8, '#17222a'],
        ...[0, 1, 2, 3, 4, 5, 6].map(i => ['y', 1.6 + i * 0.47, 1.5 + ((i * 37) % 5) * 0.08, 0.3, 0.05, i % 3 ? '#5fc98a' : '#e0705a'])
      );
    ventanas.push([0, ancho - 2.2], [1, 6.8]);
    return { ancho, fondo, madera };
  }

  // quién arma cada clase de lugar; el resto son oficinas
  const ARMADORES = {
    super: armaSuper,
    tienda: armaTienda,
    deposito: armaDeposito,
    banco: armaBanco,
    iglesia: armaIglesia,
    aula: armaAula,
    sala: armaSala,
    bar: armaBar,
    pelu: armaPeluqueria,
    taller: armaTaller,
    recinto: armaRecinto,
    gobierno: armaGobierno
  };

  function plano(lugar, W, motor) {
    // `lugar` es el lugar del mapa; si es un lugar de barrio, por dentro es como los de su rubro
    const id = W.sed && W.sed[lugar] ? motor.rubro(W.sed[lugar]) : lugar,
      tipo = TIPO[id],
      taller = abreTaller(COL[id] || ['#6f7f8a', '#e8e6df']),
      empleados = Math.max(1, W.p.filter(p => p.job && motor.puesto(W, p) === lugar).length),
      arma = ARMADORES[tipo] || armaOficina,
      medidas = {
        ancho: 8,
        fondo: 7,
        piso: ['#e6e1d6', '#d6cfc0'],
        madera: 0,
        alto: 2.55,
        ronda: 0,
        ...arma({ ...taller, taller, id, tipo, empleados, W, motor })
      },
      { ancho, fondo, piso, madera, alto, ronda } = medidas,
      { piezas, bloqueos, puestos, pared, colorMadera, deco, ventanas } = taller;
    puestos.limpia.push(
      { x: ancho - 1, y: fondo - 0.9, th: MIRA_FONDO, k: 'nada', t: 'Recién llega', r: 0 },
      { x: ancho - 1.9, y: fondo - 0.7, th: MIRA_FONDO, k: 'nada', t: 'Recién llega', r: 0 },
      { x: 0.8, y: fondo - 0.7, th: MIRA_FONDO, k: 'nada', t: 'Recién llega', r: 0 }
    );
    return {
      h: id,
      ed: tipo,
      L: piezas,
      bl: bloqueos,
      sl: puestos,
      cama: {},
      An: ancho,
      D: fondo,
      H: alto,
      yi: fondo,
      xc: 0,
      salas: [{ x0: 0, y0: 0, x1: ancho, y1: fondo, t: madera ? 'estar' : 'local', col: piso }],
      mur: [],
      puertas: [],
      niv: 1,
      entrada: [tipo === 'iglesia' ? 3.7 : ancho * 0.55, fondo - 0.15],
      mad: colorMadera,
      pared,
      ven: ventanas,
      deco,
      ronda,
      n: empleados
    };
  }

  // colores de la mercadería, en general y según el negocio
  const PRO = ['#d9a45b', '#efe7d2', '#c9442f', '#e8c24c', '#5f9a45', '#4f8fc4', '#e0862e', '#f4f6f8', '#8a5aa0', '#b8433a'];
  const GEN = {
    farm: ['#ffffff', '#8fd0b0', '#6fb0d8', '#f0d070'],
    ropa: ['#b0567a', '#4f7fa8', '#d9b060', '#6f8f5a', '#d8d2c8'],
    tecno: ['#2b3236', '#5a666c', '#e8ecee'],
    bar: ['#5f8f4a', '#a8542f', '#d9b04a', '#e9e2cf', '#7a3040']
  };

  // el Congreso y la Casa de Gobierno: piezas giradas para el hemiciclo, banderas, estrado y paredes trabajadas
  function arcoY(herramientas, lienzo, paredY, x, semiancho, desdeZ, hastaZ, color) {
    const { cara, P: punto, lz: conLuz } = herramientas;
    const contorno = [punto(x - semiancho, paredY, desdeZ), punto(x + semiancho, paredY, desdeZ)];
    for (let i = 0; i <= 10; i++)
      contorno.push(
        punto(x + semiancho * Math.cos((MEDIA_VUELTA * i) / 10), paredY, hastaZ - semiancho + semiancho * Math.sin((MEDIA_VUELTA * i) / 10))
      );
    cara(lienzo, conLuz(color), contorno);
  }

  function arcoX(herramientas, lienzo, paredX, y, semiancho, desdeZ, hastaZ, color) {
    const { cara, P: punto, lz: conLuz } = herramientas;
    const contorno = [punto(paredX, y + semiancho, desdeZ), punto(paredX, y - semiancho, desdeZ)];
    for (let i = 0; i <= 10; i++)
      contorno.push(
        punto(paredX, y - semiancho * Math.cos((MEDIA_VUELTA * i) / 10), hastaZ - semiancho + semiancho * Math.sin((MEDIA_VUELTA * i) / 10))
      );
    cara(lienzo, conLuz(color), contorno);
  }

  function letra(herramientas, lienzo, x, z, texto, alto, color, alineado = 'center') {
    const { P: punto } = herramientas;
    const [origenX, origenY] = punto(x, 0.03, z);
    lienzo.save();
    lienzo.transform(1, 0.5, 0, 1, origenX, origenY);
    lienzo.fillStyle = color;
    lienzo.font = `800 ${alto * herramientas.s()}px "Nunito Sans", system-ui, sans-serif`;
    lienzo.textAlign = alineado;
    lienzo.textBaseline = 'middle';
    lienzo.fillText(texto, 0, 0);
    lienzo.restore();
  }

  const COLOR_CREMA = '#efe6d3',
    COLOR_DORADO = '#c9a24a';

  function dibujaBoiserie(herramientas, lienzo, medidas) {
    const { frenteX, frenteY, osc } = herramientas;
    const { ancho, fondo, alto } = medidas,
      maderaClara = '#8a5c3a',
      maderaOscura = '#73492d';
    frenteY(lienzo, 0.012, 0, 0, ancho, 1.35, maderaClara);
    frenteX(lienzo, 0.012, 0, 0, fondo, 1.35, osc(maderaClara, 0.86));
    for (let x = 0.12; x < ancho - 0.5; x += 0.82) {
      frenteY(lienzo, 0.016, x, 0.18, 0.66, 1, maderaOscura);
      frenteY(lienzo, 0.02, x + 0.05, 0.23, 0.56, 0.9, '#80553a');
    }
    for (let y = 0.2; y < fondo - 0.5; y += 0.82) {
      frenteX(lienzo, 0.016, y, 0.18, 0.66, 1, osc(maderaOscura, 0.86));
      frenteX(lienzo, 0.02, y + 0.05, 0.23, 0.56, 0.9, osc('#80553a', 0.86));
    }
    frenteY(lienzo, 0.02, 0, 1.35, ancho, 0.07, COLOR_DORADO);
    frenteX(lienzo, 0.02, 0, 1.35, fondo, 0.07, osc(COLOR_DORADO, 0.85));
    frenteY(lienzo, 0.02, 0, alto - 0.22, ancho, 0.16, COLOR_CREMA);
    frenteX(lienzo, 0.02, 0, alto - 0.22, fondo, 0.16, osc(COLOR_CREMA, 0.88));
  }

  function dibujaPalcos(herramientas, lienzo, fondo) {
    const { frenteX, osc } = herramientas;
    for (let y = 0.95; y < fondo - 0.5; y += 1.35) {
      arcoX(herramientas, lienzo, 0.016, y, 0.52, 1.52, 2.98, osc(COLOR_CREMA, 0.92));
      arcoX(herramientas, lienzo, 0.02, y, 0.44, 1.52, 2.9, '#4a2b26');
      arcoX(herramientas, lienzo, 0.024, y + 0.06, 0.3, 1.52, 2.66, '#6b3a32');
      frenteX(lienzo, 0.03, y - 0.46, 1.52, 0.92, 0.06, osc(COLOR_CREMA, 0.9));
      frenteX(lienzo, 0.03, y - 0.46, 1.86, 0.92, 0.06, osc(COLOR_CREMA, 0.9));
      for (let i = 0; i < 7; i++) frenteX(lienzo, 0.03, y - 0.42 + i * 0.13, 1.58, 0.05, 0.28, osc(COLOR_CREMA, 0.86));
    } // palcos
  }

  function dibujaEstradoDelFondo(herramientas, lienzo, { alto, centroX }) {
    const { frenteY, osc } = herramientas;
    for (const x of [centroX - 2.15, centroX + 1.95]) {
      frenteY(lienzo, 0.02, x, 0, 0.2, alto - 0.2, COLOR_CREMA);
      frenteY(lienzo, 0.026, x - 0.06, alto - 0.5, 0.32, 0.28, COLOR_DORADO);
      frenteY(lienzo, 0.026, x - 0.05, 0, 0.3, 0.22, osc(COLOR_CREMA, 0.9));
    }
    arcoY(herramientas, lienzo, 0.02, centroX, 1.62, 0, alto - 0.28, '#7a2329');
    for (let i = 0; i < 9; i++)
      frenteY(lienzo, 0.024, centroX - 1.42 + i * 0.33, 0.3, 0.1, 2.35 - Math.abs(i - 4) * 0.12, i % 2 ? '#8f2f35' : '#6a1d23');
  }

  function dibujaSol(herramientas, lienzo, centroX) {
    const { P: punto, lz: conLuz } = herramientas;
    const [origenX, origenY] = punto(centroX, 0.03, 2.38),
      escala = herramientas.s();
    lienzo.save();
    lienzo.transform(1, 0.5, 0, 1, origenX, origenY);
    lienzo.fillStyle = conLuz(COLOR_DORADO);
    for (let i = 0; i < 16; i++) {
      const angulo = (i * MEDIA_VUELTA) / 8;
      lienzo.beginPath();
      lienzo.moveTo(Math.cos(angulo - 0.12) * escala * 0.2, Math.sin(angulo - 0.12) * escala * 0.2);
      lienzo.lineTo(Math.cos(angulo) * escala * 0.38, Math.sin(angulo) * escala * 0.38);
      lienzo.lineTo(Math.cos(angulo + 0.12) * escala * 0.2, Math.sin(angulo + 0.12) * escala * 0.2);
      lienzo.fill();
    }
    lienzo.beginPath();
    lienzo.arc(0, 0, escala * 0.21, 0, 7);
    lienzo.fill();
    lienzo.fillStyle = conLuz('#e7c66f');
    lienzo.beginPath();
    lienzo.arc(0, 0, escala * 0.15, 0, 7);
    lienzo.fill();
    lienzo.restore();
  }

  function dibujaTableros(herramientas, lienzo, medidas) {
    const { frenteY, P: punto } = herramientas;
    const { ancho } = medidas;
    // tablero de votación, apagado mientras no se vota, y cuántas leyes rigen hoy
    for (const x of [1.05, ancho - 4.05]) {
      frenteY(lienzo, 0.022, x - 0.06, 1.6, 3.12, 1.34, '#5b3a26');
      frenteY(lienzo, 0.028, x, 1.66, 3, 1.22, '#131b20');
    }
    [0.34, 0.5, 0.66].forEach((radio, fila) => {
      const bancas = [9, 13, 17][fila];
      for (let i = 0; i < bancas; i++) {
        const angulo = (MEDIA_VUELTA * i) / (bancas - 1),
          centro = punto(2.55 + Math.cos(angulo) * radio * 1.6, 0.035, 1.8 + Math.sin(angulo) * radio * 1.25);
        lienzo.fillStyle = '#46545c';
        lienzo.beginPath();
        lienzo.arc(centro[0], centro[1], herramientas.s() * 0.035, 0, 7);
        lienzo.fill();
      }
    });
    const W = herramientas.W(),
      vigentes = (W.laws || []).length + (W.nor || []).length;
    letra(herramientas, lienzo, ancho - 2.55, 2.62, 'LEYES VIGENTES', 0.22, '#d9a94a');
    letra(herramientas, lienzo, ancho - 2.55, 2.13, String(vigentes), 0.6, '#ffcf6a');
  }

  function dibujaMuroDelRecinto(herramientas, lienzo, pieza) {
    const medidas = { ancho: pieza.An, fondo: pieza.D, alto: pieza.H, centroX: pieza.cx };
    dibujaBoiserie(herramientas, lienzo, medidas);
    dibujaPalcos(herramientas, lienzo, medidas.fondo);
    dibujaEstradoDelFondo(herramientas, lienzo, medidas);
    dibujaSol(herramientas, lienzo, medidas.centroX);
    dibujaTableros(herramientas, lienzo, medidas);
  }

  function dibujaPisoDelRecinto(herramientas, lienzo, pieza) {
    const { cara, P: punto, lz: conLuz } = herramientas;
    const { cx: centroX, cy: centroY, R: radios, y0: bordeEstrado, D: fondo } = pieza,
      alfombraArco = (radio, color) => {
        const contorno = [];
        for (let i = 0; i <= 40; i++) {
          const angulo = (MEDIA_VUELTA * i) / 40;
          contorno.push(punto(centroX + Math.cos(angulo) * radio, centroY + Math.sin(angulo) * radio));
        }
        contorno.push(punto(centroX - radio, bordeEstrado), punto(centroX + radio, bordeEstrado));
        cara(lienzo, conLuz(color), contorno);
      };
    alfombraArco(6.5, '#b08a4c');
    alfombraArco(6.44, '#6f2a30');
    radios
      .slice()
      .reverse()
      .forEach(radio => {
        alfombraArco(radio + 0.42, '#7d3238');
        alfombraArco(radio - 0.75, '#6f2a30');
      });
    alfombraArco(1.5, '#7d3238');
    cara(lienzo, conLuz('#b08a4c'), [
      punto(centroX - 0.54, bordeEstrado),
      punto(centroX + 0.54, bordeEstrado),
      punto(centroX + 0.54, fondo),
      punto(centroX - 0.54, fondo)
    ]);
    cara(lienzo, conLuz('#9c3a3f'), [
      punto(centroX - 0.48, bordeEstrado),
      punto(centroX + 0.48, bordeEstrado),
      punto(centroX + 0.48, fondo),
      punto(centroX - 0.48, fondo)
    ]);
  }

  function dibujaGrada(herramientas, lienzo, pieza) {
    const { caja, frenteX, frenteY, cara, P: punto, lz: conLuz } = herramientas;
    caja(lienzo, pieza.x, pieza.y, pieza.z, pieza.w, pieza.d, pieza.h, pieza.col);
    frenteY(lienzo, pieza.y + pieza.d + 0.004, pieza.x, pieza.z + pieza.h - 0.035, pieza.w, 0.035, '#c9a24a');
    frenteX(lienzo, pieza.x + pieza.w + 0.004, pieza.y, pieza.z + pieza.h - 0.035, pieza.d, 0.035, '#a5833a');
    const margen = 0.1;
    cara(lienzo, conLuz('#7d3238'), [
      punto(pieza.x + margen, pieza.y + margen, pieza.z + pieza.h + 0.004),
      punto(pieza.x + pieza.w - margen, pieza.y + margen, pieza.z + pieza.h + 0.004),
      punto(pieza.x + pieza.w - margen, pieza.y + pieza.d - margen, pieza.z + pieza.h + 0.004),
      punto(pieza.x + margen, pieza.y + pieza.d - margen, pieza.z + pieza.h + 0.004)
    ]);
  }

  function dibujaTrono(herramientas, lienzo, pieza) {
    const { caja, frenteY } = herramientas;
    caja(lienzo, pieza.x, pieza.y, pieza.z, pieza.w, pieza.d, 0.44, pieza.col, 1);
    caja(lienzo, pieza.x, pieza.y, pieza.z, pieza.w, 0.1, pieza.h, '#5f3a22');
    frenteY(lienzo, pieza.y + 0.104, pieza.x + 0.07, pieza.z + 0.5, pieza.w - 0.14, pieza.h - 0.58, pieza.col);
    caja(lienzo, pieza.x + 0.02, pieza.y - 0.01, pieza.z + pieza.h, pieza.w - 0.04, 0.12, 0.05, '#c9a24a');
    for (const x of [0, pieza.w - 0.07]) caja(lienzo, pieza.x + x, pieza.y + 0.08, pieza.z + 0.44, 0.07, pieza.d - 0.08, 0.2, '#5f3a22');
  }

  function dibujaPresidencia(herramientas, lienzo, pieza) {
    const { caja, frenteY, P: punto, lz: conLuz, osc } = herramientas;
    caja(lienzo, pieza.x, pieza.y, pieza.z, pieza.w, pieza.d, pieza.h - 0.06, pieza.col);
    caja(lienzo, pieza.x - 0.05, pieza.y - 0.04, pieza.z + pieza.h - 0.06, pieza.w + 0.1, pieza.d + 0.08, 0.06, osc(pieza.col, 1.25));
    const frente = pieza.y + pieza.d + 0.004;
    for (let i = 0; i < 6; i++) {
      frenteY(lienzo, frente, pieza.x + 0.08 + i * 0.55, pieza.z + 0.1, 0.48, pieza.h - 0.28, osc(pieza.col, 0.8));
      frenteY(lienzo, frente + 0.003, pieza.x + 0.12 + i * 0.55, pieza.z + 0.14, 0.4, pieza.h - 0.36, osc(pieza.col, 1.12));
    }
    for (const x of [0.55, 1.62, 2.7]) {
      caja(lienzo, pieza.x + x, pieza.y + 0.06, pieza.z + pieza.h, 0.24, 0.18, 0.012, '#fdfbf3');
      const tintero = punto(pieza.x + x + 0.36, pieza.y + 0.2, pieza.z + pieza.h),
        escala = herramientas.s();
      lienzo.strokeStyle = conLuz('#22282b');
      lienzo.lineWidth = escala * 0.022;
      lienzo.beginPath();
      lienzo.moveTo(tintero[0], tintero[1]);
      lienzo.quadraticCurveTo(tintero[0], tintero[1] - escala * 0.22, tintero[0] - escala * 0.1, tintero[1] - escala * 0.27);
      lienzo.stroke();
    }
    caja(lienzo, pieza.x + 1.98, pieza.y + 0.1, pieza.z + pieza.h, 0.1, 0.1, 0.16, '#c9a24a');
  }

  function dibujaEscritorioDeBanca(herramientas, lienzo, pieza) {
    const { caja, frenteY, osc } = herramientas;
    caja(lienzo, pieza.x, pieza.y, pieza.z, pieza.w, pieza.d, pieza.h, pieza.col);
    frenteY(lienzo, pieza.y + pieza.d + 0.004, pieza.x + 0.08, pieza.z + 0.12, pieza.w - 0.16, pieza.h - 0.26, osc(pieza.col, 1.15));
    caja(lienzo, pieza.x + 0.14, pieza.y + 0.1, pieza.z + pieza.h, 0.3, 0.2, 0.012, '#fdfbf3');
  }

  function dibujaAtrilDeOrador(herramientas, lienzo, pieza) {
    const { caja, frenteY, P: punto, lz: conLuz, osc } = herramientas;
    caja(lienzo, pieza.x + 0.1, pieza.y + 0.06, 0, pieza.w - 0.2, pieza.d - 0.1, pieza.h - 0.12, pieza.col);
    caja(lienzo, pieza.x, pieza.y, pieza.h - 0.12, pieza.w, pieza.d, 0.08, osc(pieza.col, 1.25));
    frenteY(lienzo, pieza.y + pieza.d - 0.036, pieza.x + 0.16, 0.2, pieza.w - 0.32, 0.6, osc(pieza.col, 1.2));
    const centro = punto(pieza.x + pieza.w / 2, pieza.y + pieza.d - 0.03, 0.52),
      escala = herramientas.s();
    lienzo.fillStyle = conLuz('#c9a24a');
    lienzo.beginPath();
    lienzo.ellipse(centro[0], centro[1], escala * 0.085, escala * 0.1, 0, 0, 7);
    lienzo.fill();
    caja(lienzo, pieza.x + 0.12, pieza.y + 0.05, pieza.h - 0.04, 0.32, 0.24, 0.012, '#fdfbf3');
  }

  function dibujaMuroDeGobierno(herramientas, lienzo, pieza) {
    const { frenteX, frenteY, osc } = herramientas;
    const { An: ancho, D: fondo, H: alto } = pieza,
      blanco = '#fbf4ec',
      z = '#efe0d6';
    frenteY(lienzo, 0.012, 0, 0, ancho, 0.95, z);
    frenteX(lienzo, 0.012, 0, 0, fondo, 0.95, osc(z, 0.86));
    for (let x = 0.15; x < ancho - 0.6; x += 0.95) {
      frenteY(lienzo, 0.016, x, 0.16, 0.8, 0.66, blanco);
      frenteY(lienzo, 0.02, x + 0.04, 0.2, 0.72, 0.58, z);
    }
    for (let y = 0.15; y < fondo - 0.6; y += 0.95) {
      frenteX(lienzo, 0.016, y, 0.16, 0.8, 0.66, osc(blanco, 0.88));
      frenteX(lienzo, 0.02, y + 0.04, 0.2, 0.72, 0.58, osc(z, 0.86));
    }
    frenteY(lienzo, 0.02, 0, 0.95, ancho, 0.06, blanco);
    frenteX(lienzo, 0.02, 0, 0.95, fondo, 0.06, osc(blanco, 0.88));
    frenteY(lienzo, 0.02, 0, alto - 0.16, ancho, 0.14, blanco);
    frenteX(lienzo, 0.02, 0, alto - 0.16, fondo, 0.14, osc(blanco, 0.88));
    for (const [x, anchoCuadro, cual] of [
      [4.4, 0.8, 0],
      [6.3, 1.1, 1],
      [10.2, 0.95, 2]
    ])
      if (x + anchoCuadro < ancho - 0.1) {
        frenteY(lienzo, 0.022, x, 1.25, anchoCuadro, 0.85, '#a9823c');
        frenteY(lienzo, 0.026, x + 0.06, 1.31, anchoCuadro - 0.12, 0.73, ['#c9d9e2', '#a9c6d6', '#d8c9a0'][cual]);
        frenteY(lienzo, 0.03, x + 0.06, 1.31, anchoCuadro - 0.12, 0.28, ['#7d9a58', '#8c7f4a', '#6f8f5a'][cual]);
        frenteY(lienzo, 0.032, x + 0.2, 1.5, anchoCuadro * 0.22, 0.2, ['#e9a79d', '#e8e2cf', '#b5654a'][cual]);
      }
  }

  function dibujaAlfombras(herramientas, lienzo, pieza) {
    const { cara, P: punto, lz: conLuz, osc } = herramientas;
    for (const [x, y, ancho, fondo, color] of pieza.l) {
      cara(lienzo, conLuz('#c9a86a'), [punto(x, y), punto(x + ancho, y), punto(x + ancho, y + fondo), punto(x, y + fondo)]);
      cara(lienzo, conLuz(color), [
        punto(x + 0.07, y + 0.07),
        punto(x + ancho - 0.07, y + 0.07),
        punto(x + ancho - 0.07, y + fondo - 0.07),
        punto(x + 0.07, y + fondo - 0.07)
      ]);
      cara(lienzo, conLuz(osc(color, 1.14)), [
        punto(x + 0.2, y + 0.2),
        punto(x + ancho - 0.2, y + 0.2),
        punto(x + ancho - 0.2, y + fondo - 0.2),
        punto(x + 0.2, y + fondo - 0.2)
      ]);
    }
  }

  function dibujaRespaldoDeSillon(herramientas, lienzo, pieza) {
    const { caja, frenteY, osc } = herramientas;
    caja(lienzo, pieza.x, pieza.y, pieza.z, pieza.w, pieza.d, pieza.h, pieza.col, 1);
    frenteY(lienzo, pieza.y + pieza.d + 0.002, pieza.x + 0.09, pieza.z + 0.42, pieza.w - 0.18, pieza.h - 0.52, osc(pieza.col, 1.25));
    caja(lienzo, pieza.x + 0.04, pieza.y, pieza.z + pieza.h, pieza.w - 0.08, pieza.d, 0.05, '#a9823c');
  }

  function dibujaSillon(herramientas, lienzo, pieza) {
    const { caja, osc } = herramientas;
    caja(lienzo, pieza.x, pieza.y, 0.1, pieza.w, pieza.d, 0.34, pieza.col, 1);
    for (const x of [0, pieza.w - 0.11]) caja(lienzo, pieza.x + x, pieza.y, 0.1, 0.11, pieza.d - 0.06, 0.56, osc(pieza.col, 1.1), 1);
  }

  function dibujaEscritorioGrande(herramientas, lienzo, pieza) {
    const { caja, frenteY, P: punto, lz: conLuz, osc } = herramientas;
    caja(lienzo, pieza.x + 0.06, pieza.y + 0.06, 0, pieza.w - 0.12, pieza.d - 0.12, pieza.h - 0.07, pieza.col);
    caja(lienzo, pieza.x, pieza.y, pieza.h - 0.07, pieza.w, pieza.d, 0.07, osc(pieza.col, 1.22));
    const frente = pieza.y + pieza.d - 0.055;
    for (const [x, ancho] of [
      [0.12, 0.5],
      [0.7, 0.92],
      [1.7, 0.5]
    ]) {
      frenteY(lienzo, frente, pieza.x + x, 0.1, ancho, pieza.h - 0.26, osc(pieza.col, 0.76));
      frenteY(lienzo, frente + 0.003, pieza.x + x + 0.05, 0.15, ancho - 0.1, pieza.h - 0.36, osc(pieza.col, 1.15));
    }
    const tapa = pieza.h;
    caja(lienzo, pieza.x + 0.72, pieza.y + 0.16, tapa, 0.88, 0.46, 0.012, '#2f4a3d');
    caja(lienzo, pieza.x + 0.98, pieza.y + 0.24, tapa + 0.012, 0.36, 0.27, 0.012, '#fdfbf3');
    caja(lienzo, pieza.x + 0.14, pieza.y + 0.2, tapa, 0.3, 0.4, 0.07, '#fdfbf3');
    caja(lienzo, pieza.x + 0.16, pieza.y + 0.22, tapa + 0.07, 0.26, 0.36, 0.02, '#b5433a');
    const escala = herramientas.s(),
      lampara = punto(pieza.x + 1.98, pieza.y + 0.3, tapa);
    lienzo.fillStyle = conLuz('#c9a24a');
    lienzo.fillRect(lampara[0] - escala * 0.02, lampara[1] - escala * 0.3, escala * 0.04, escala * 0.3);
    lienzo.beginPath();
    lienzo.ellipse(lampara[0], lampara[1], escala * 0.1, escala * 0.05, 0, 0, 7);
    lienzo.fill();
    lienzo.fillStyle = 0 ? '#d8f0b0' : conLuz('#3f7a55');
    lienzo.beginPath();
    lienzo.moveTo(lampara[0] - escala * 0.2, lampara[1] - escala * 0.28);
    lienzo.quadraticCurveTo(lampara[0], lampara[1] - escala * 0.46, lampara[0] + escala * 0.2, lampara[1] - escala * 0.28);
    lienzo.fill();
  }

  function dibujaMampara(herramientas, lienzo, pieza) {
    const { caja, frenteX, frenteY, osc } = herramientas;
    caja(lienzo, pieza.x, pieza.y, 0, pieza.w, pieza.d, 0.85, pieza.col);
    if (pieza.h > 1.2) {
      lienzo.globalAlpha = 0.22;
      if (pieza.eje) frenteX(lienzo, pieza.x + pieza.w, pieza.y, 0.85, pieza.d, pieza.h - 0.9, '#dcecf0');
      else frenteY(lienzo, pieza.y + pieza.d, pieza.x, 0.85, pieza.w, pieza.h - 0.9, '#dcecf0');
      lienzo.globalAlpha = 1;
      const paños = 3;
      for (let i = 0; i <= paños; i++)
        pieza.eje
          ? caja(lienzo, pieza.x, pieza.y + ((pieza.d - 0.05) * i) / paños, 0.85, pieza.w, 0.05, pieza.h - 0.9, pieza.col)
          : caja(lienzo, pieza.x + ((pieza.w - 0.05) * i) / paños, pieza.y, 0.85, 0.05, pieza.d, pieza.h - 0.9, pieza.col);
      caja(lienzo, pieza.x, pieza.y, pieza.h - 0.05, pieza.w, pieza.d, 0.05, osc(pieza.col, 1.15));
    } else caja(lienzo, pieza.x - 0.02, pieza.y - 0.02, 0.85, pieza.w + 0.04, pieza.d + 0.04, 0.05, osc(pieza.col, 1.25));
  }

  function dibujaMesaDeReuniones(herramientas, lienzo, pieza) {
    const { caja, cara, P: punto, lz: conLuz, osc } = herramientas;
    for (const x of [0.55, pieza.w - 0.85])
      caja(lienzo, pieza.x + x, pieza.y + pieza.d / 2 - 0.16, 0, 0.3, 0.32, pieza.h - 0.06, osc(pieza.col, 0.8));
    const borde = z => {
      const puntos = [],
        radio = pieza.d / 2;
      for (let i = 0; i <= 12; i++)
        puntos.push(
          punto(
            pieza.x + pieza.w - radio + Math.sin((MEDIA_VUELTA * i) / 12) * radio,
            pieza.y + radio - Math.cos((MEDIA_VUELTA * i) / 12) * radio,
            z
          )
        );
      for (let i = 0; i <= 12; i++)
        puntos.push(
          punto(pieza.x + radio - Math.sin((MEDIA_VUELTA * i) / 12) * radio, pieza.y + radio + Math.cos((MEDIA_VUELTA * i) / 12) * radio, z)
        );
      return puntos;
    };
    cara(lienzo, conLuz(osc(pieza.col, 0.72)), borde(pieza.h - 0.07));
    cara(lienzo, conLuz(osc(pieza.col, 1.2)), borde(pieza.h));
    for (let i = 0; i < 4; i++)
      for (const lado of [0, 1]) {
        const x = pieza.x + 0.3 + i * 0.79,
          y = pieza.y + (lado ? pieza.d - 0.32 : 0.1);
        caja(lienzo, x, y, pieza.h, 0.26, 0.2, 0.01, '#fdfbf3');
      }
    caja(lienzo, pieza.x + pieza.w / 2 - 0.12, pieza.y + pieza.d / 2 - 0.1, pieza.h, 0.24, 0.2, 0.2, '#5f8f5a', 1);
  }

  function dibujaMostrador(herramientas, lienzo, pieza) {
    const { caja, frenteY } = herramientas;
    caja(lienzo, pieza.x, pieza.y, 0, pieza.w, pieza.d, pieza.h - 0.05, pieza.col);
    caja(lienzo, pieza.x - 0.04, pieza.y - 0.04, pieza.h - 0.05, pieza.w + 0.08, pieza.d + 0.08, 0.06, '#e9e3d5');
    if (pieza.cj) {
      const cajas = pieza.w > pieza.d ? Math.max(1, Math.round(pieza.w / 1.5)) : 1;
      for (let i = 0; i < cajas; i++) {
        const x = pieza.x + (pieza.w > pieza.d ? ((i + 0.5) * pieza.w) / cajas - 0.16 : 0.12),
          y = pieza.y + (pieza.w > pieza.d ? 0.12 : pieza.d / 2 - 0.16);
        caja(lienzo, x, y, pieza.h, 0.32, 0.3, 0.12, '#3a4246');
        caja(lienzo, x + 0.05, y + 0.16, pieza.h + 0.12, 0.22, 0.04, 0.2, '#20272a');
      }
    }
    if (pieza.cafe) {
      caja(lienzo, pieza.x + 0.3, pieza.y + 0.08, pieza.h, 0.7, 0.38, 0.42, '#b9c0c3');
      for (let i = 0; i < 5; i++) caja(lienzo, pieza.x + 1.4 + i * 0.5, pieza.y + 0.2, pieza.h, 0.09, 0.09, 0.1, '#ffffff');
    }
    if (pieza.tubos)
      for (let i = 0; i < 9; i++)
        caja(
          lienzo,
          pieza.x + 0.3 + i * 0.36,
          pieza.y + 0.2,
          pieza.h,
          0.08,
          0.08,
          0.14 + ((i * 5) % 4) * 0.06,
          ['#6fc0b0', '#d98ab0', '#8fb0e0', '#e0c060'][i % 4]
        );
    if (pieza.vid) {
      lienzo.globalAlpha = 0.28;
      frenteY(lienzo, pieza.y + 0.05, pieza.x, pieza.h, pieza.w, 0.75, '#cfe8f0');
      lienzo.globalAlpha = 1;
    }
  }

  function dibujaExhibidor(herramientas, lienzo, pieza) {
    const { caja } = herramientas;
    caja(lienzo, pieza.x, pieza.y, 0, pieza.w, pieza.d, pieza.h, pieza.col);
    const colores = GEN[pieza.gen] || PRO;
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 2; j++)
        caja(
          lienzo,
          pieza.x + 0.1 + i * 0.28,
          pieza.y + 0.1 + j * 0.4,
          pieza.h,
          0.22,
          0.3,
          0.06 + ((i + j) % 3) * 0.04,
          colores[(i + j * 2) % colores.length]
        );
  }

  function dibujaPila(herramientas, lienzo, pieza) {
    const { caja, P: punto, lz: conLuz, osc, gr: degrade } = herramientas;
    if (pieza.tubo) {
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) {
          const base = punto(pieza.x + 0.2 + i * 0.35, pieza.y + 0.2 + j * 0.32, 0),
            radio = herramientas.s() * 0.15;
          lienzo.fillStyle = degrade(lienzo, [base[0] - radio, 0], [base[0] + radio, 0], conLuz('#f0c94f'), conLuz('#a87f1f'));
          lienzo.beginPath();
          lienzo.roundRect(base[0] - radio, base[1] - herramientas.s() * 0.62, radio * 2, herramientas.s() * 0.66, radio * 0.7);
          lienzo.fill();
        }
      return;
    }
    caja(lienzo, pieza.x, pieza.y, 0, pieza.w, pieza.d, 0.1, '#8a6844');
    const capas = Math.round((pieza.h - 0.1) / 0.24);
    for (let capa = 0; capa < capas; capa++)
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2; j++)
          caja(
            lienzo,
            pieza.x + 0.03 + i * (pieza.w / 2 - 0.01),
            pieza.y + 0.03 + j * (pieza.d / 2 - 0.01),
            0.1 + capa * 0.24,
            pieza.w / 2 - 0.05,
            pieza.d / 2 - 0.05,
            0.22,
            osc(pieza.col, 0.94 + ((i + j + capa) % 3) * 0.05),
            pieza.bolsa ? 1 : 0
          );
  }

  function dibujaTarima(herramientas, lienzo, pieza) {
    const { caja } = herramientas;
    caja(lienzo, pieza.x, pieza.y, 0, pieza.w, pieza.d, pieza.h, pieza.col);
  }

  function dibujaAtril(herramientas, lienzo, pieza) {
    const { caja, osc } = herramientas;
    caja(lienzo, pieza.x + 0.16, pieza.y + 0.12, pieza.z, 0.12, 0.12, pieza.h - 0.2, pieza.col);
    caja(lienzo, pieza.x, pieza.y, pieza.z + pieza.h - 0.2, pieza.w, pieza.d, 0.06, osc(pieza.col, 1.15));
    caja(lienzo, pieza.x + 0.05, pieza.y + 0.05, pieza.z + pieza.h - 0.14, pieza.w - 0.1, pieza.d - 0.1, 0.03, '#fdfbf3');
  }

  function dibujaPupitre(herramientas, lienzo, pieza) {
    const { caja } = herramientas;
    for (const [enX, enY] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1]
    ])
      caja(lienzo, pieza.x + enX * (pieza.w - 0.05), pieza.y + enY * (pieza.d - 0.05), 0, 0.05, 0.05, pieza.h - 0.05, '#8d959a');
    caja(lienzo, pieza.x, pieza.y, pieza.h - 0.05, pieza.w, pieza.d, 0.05, pieza.col);
    caja(lienzo, pieza.x + 0.2, pieza.y + 0.1, pieza.h, 0.28, 0.22, 0.02, '#fdfbf3');
  }

  function dibujaRepisa(herramientas, lienzo, pieza) {
    const { caja } = herramientas;
    caja(lienzo, pieza.x, pieza.y, pieza.z, pieza.w, pieza.d, pieza.h, pieza.col);
    for (let i = 0; i < 5; i++)
      caja(lienzo, pieza.x + 0.12 + i * 0.17, pieza.y + 0.1, pieza.z + pieza.h, 0.07, 0.07, 0.12 + (i % 3) * 0.04, PRO[(i * 3) % 10]);
  }

  function dibujaMaquina(herramientas, lienzo, pieza) {
    const { caja, frenteY, P: punto, lz: conLuz, osc } = herramientas;
    caja(lienzo, pieza.x, pieza.y, 0, pieza.w, pieza.d, 0.7, pieza.col);
    caja(lienzo, pieza.x + 0.15, pieza.y + 0.12, 0.7, pieza.w * 0.5, pieza.d - 0.3, pieza.h - 0.7, osc(pieza.col, 0.9));
    frenteY(lienzo, pieza.y + pieza.d + 0.004, pieza.x + 0.15, 0.25, 0.55, 0.3, '#22292c');
    for (let i = 0; i < 3; i++)
      frenteY(lienzo, pieza.y + pieza.d + 0.006, pieza.x + 1 + i * 0.22, 0.4, 0.12, 0.12, ['#5fc06a', '#e0b040', '#d0503a'][i]);
    const rueda = punto(pieza.x + pieza.w * 0.8, pieza.y + 0.5, 0.95),
      radio = herramientas.s() * 0.22,
      giro = herramientas.anda() ? herramientas.T() * 3 : 0;
    lienzo.strokeStyle = conLuz('#c9d0d3');
    lienzo.lineWidth = herramientas.s() * 0.06;
    lienzo.beginPath();
    lienzo.ellipse(rueda[0], rueda[1], radio, radio * 0.9, 0, 0, 7);
    for (let i = 0; i < 3; i++) {
      lienzo.moveTo(rueda[0], rueda[1]);
      lienzo.lineTo(rueda[0] + Math.cos(giro + i * 2.1) * radio, rueda[1] + Math.sin(giro + i * 2.1) * radio * 0.9);
    }
    lienzo.stroke();
  }

  // con qué función se dibuja cada modelo
  const DIBUJOS = {
    recMuro: dibujaMuroDelRecinto,
    recPiso: dibujaPisoDelRecinto,
    grada: dibujaGrada,
    trono: dibujaTrono,
    presi: dibujaPresidencia,
    escriB: dibujaEscritorioDeBanca,
    atrilO: dibujaAtrilDeOrador,
    gobMuro: dibujaMuroDeGobierno,
    alfG: dibujaAlfombras,
    sillonB: dibujaRespaldoDeSillon,
    sillonA: dibujaSillon,
    escriG: dibujaEscritorioGrande,
    mampara: dibujaMampara,
    mesaR: dibujaMesaDeReuniones,
    mostr: dibujaMostrador,
    exhib: dibujaExhibidor,
    pila: dibujaPila,
    tarima: dibujaTarima,
    atril: dibujaAtril,
    pupi: dibujaPupitre,
    repisa: dibujaRepisa,
    maq: dibujaMaquina
  };

  // muebles hechos con cajas, para los que no tienen modelo propio en `tres/muebles.js`; `herramientas` las trae quien dibuja (`respaldo`)
  const muebles = herramientas =>
    Object.fromEntries(Object.entries(DIBUJOS).map(([modelo, dibuja]) => [modelo, (lienzo, pieza) => dibuja(herramientas, lienzo, pieza)]));
  window.Edificios = { TIPO, plano, muebles };
})();
