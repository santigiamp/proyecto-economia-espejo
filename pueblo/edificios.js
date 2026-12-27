/* Economía Espejo · edificios por dentro.
   Cada edificio se arma con lo que el motor sabe: cuánta gente trabaja, qué stock tiene y quién está adentro a esta hora. El 3D lo dibuja igual que una casa. */
(() => {
  const PI = Math.PI,
    AR = -PI / 2,
    AB = PI / 2,
    IZ = PI,
    DE = 0; // hacia dónde mira cada uno: pared del fondo, frente, pared izquierda, derecha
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
  for (const k of ['bc', 'bolsa', 'censo', 'comi', 'inmo', 'tele', 'aseg', 'estu', 'limp', 'obra', 'obr2']) TIPO[k] = 'oficina';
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
  function plano(lug, W, M) {
    // `ordenDelGrupo` es el lugar del mapa; si es un lugar de barrio, por dentro es como los de su rubro
    const id = W.sed && W.sed[lug] ? M.rubro(W.sed[lug]) : lug,
      t = TIPO[id],
      L = [],
      bl = [],
      sl = { silla: [], trab: [], vis: [], limpia: [] },
      [col, par] = COL[id] || ['#6f7f8a', '#e8e6df'],
      mad = '#8f6a45',
      deco = [],
      ven = [],
      n = Math.max(1, W.p.filter(p => p.job && M.puesto(W, p) === lug).length);
    let An = 8,
      D = 7,
      piso = ['#e6e1d6', '#d6cfc0'],
      madera = 0,
      H = 2.55,
      ronda = 0;
    const ob = (n, x, y, z, w, d, h, col, o = {}) => {
        L.push({ n, x, y, z, w, d, h, col, r: 0, ...o });
        if (!o.paso && z < 1) bl.push([x, y, x + w, y + d]);
      },
      tr = (x, y, th, k, t, o = {}) => sl.trab.push({ x, y, th, k: o.pie ? 'cocina' : k, t, r: 0, ...o }),
      vi = (x, y, th, k, t, o = {}) => sl.vis.push({ x, y, th, k, t, r: 0, ...o });
    const mesa = (x, y, t, o = {}) => {
      ob('escri', x, y + 0.55, 0, 1.2, 0.55, 0.74, mad, { pc: 1 });
      ob('silla', x + 0.4, y, 0, 0.42, 0.42, 0.45, '#3a4246', { patas: 1 });
      tr(x + 0.6, y + 0.25, AB, 'teclea', t, { ap: [x + 0.1, y + 0.2], ...o });
    }; // un escritorio con su silla
    const asiento = (x, y, t, k = 'sienta') => {
      ob('silla', x - 0.2, y - 0.2, 0, 0.4, 0.4, 0.44, col, { patas: 1 });
      vi(x, y, AB, k, t, { ap: [x, y + 0.55] });
    };
    if (t === 'super') {
      An = 10.4;
      D = 8.8;
      ronda = 1;
      ob('helad', 0.5, 0.06, 0, 5.4, 0.8, 1.9, '#dfe6e8', { gn: [6, 7, 8, 9, 10, 11] });
      for (let f = 0; f < 3; f++) {
        const y = 2.1 + f * 1.75;
        ob('gond', 1.1, y, 0, 4.9, 0.62, 1.35, '#c9cdd0', { f, st: 1 });
        for (let i = 0; i < 4; i++) {
          vi(1.8 + i * 1.15, y + 1.02, AR, 'nada', 'Eligiendo qué llevar');
          if (f === 0) vi(1.8 + i * 1.15, y - 0.42, AB, 'nada', 'Eligiendo qué llevar');
        }
      }
      for (let i = 0; i < 3; i++) {
        ob('mostr', 7.5, 1.6 + i * 2.1, 0, 0.6, 1.4, 0.9, col, { cj: 1 });
        tr(8.5, 2.3 + i * 2.1, IZ, 'teclea', 'Cobrando en la caja', { pie: 1 });
        vi(6.95, 2.3 + i * 2.1, DE, 'nada', 'Pagando en la caja', { caja: 1 });
      }
      for (let i = 0; i < 4; i++)
        tr([1.4, 3.6, 5.6, 2.6][i], [7.1, 7.1, 7.1, 1.35][i], AR, 'cocina', i === 3 ? 'Reponiendo la heladera' : 'Reponiendo la góndola');
      ven.push([0, 8.6], [1, 4]);
    } else if (t === 'tienda') {
      An = 8;
      D = 6.6;
      ronda = 1;
      ob('gond', 0.4, 0.06, 0, 4.4, 0.5, 1.95, '#d8d2c4', { gen: id });
      ob('estX', 0.06, 1.4, 0, 0.5, 3.6, 1.6, '#d8d2c4', { gen: id });
      ob('mostr', 5.2, 1.7, 0, 2.2, 0.6, 0.95, col, { cj: 1 });
      for (let i = 0; i < Math.max(2, Math.min(3, n)); i++)
        tr(5.55 + i * 0.75, 1.2, AB, 'teclea', id === 'farm' ? 'Preparando un remedio' : 'Atendiendo', { pie: 1 });
      tr(2.6, 1.05, AR, 'cocina', 'Ordenando los estantes');
      for (let i = 0; i < 3; i++) vi(5.55 + i * 0.75, 2.75, AR, 'nada', 'Esperando que lo atiendan');
      ob(id === 'tecno' ? 'electro' : 'exhib', 2.1, 2.6, 0, 1.8, 0.9, 0.8, id === 'tecno' ? '#eef0ef' : mad, { gen: id });
      vi(2.6, 4, AR, 'nada', 'Mirando');
      vi(3.6, 4, AR, 'nada', 'Mirando');
      vi(1.1, 3.2, IZ, 'nada', 'Mirando');
      ven.push([0, 6.2]);
    } else if (t === 'deposito') {
      An = 9.6;
      D = 7.6;
      ronda = 1;
      piso = ['#b9b4aa', '#b1aca2'];
      for (let i = 0; i < 3; i++) ob('gond', 0.5 + i * 2.5, 0.06, 0, 2.2, 0.75, 2, '#a07a4c', { caja: 1 });
      for (let i = 0; i < 4; i++)
        ob(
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
      if (n > 6) mesa(8.1, 1.6, 'Haciendo pedidos');
      for (let i = 0; i < 5; i++)
        tr(
          [1.4, 3.4, 5.4, 2.55, 4.6][i],
          [1.25, 1.25, 1.25, 3.5, 5][i],
          [AR, AR, AR, IZ, IZ][i],
          i > 2 ? 'nada' : 'cocina',
          i > 2 ? 'Contando mercadería' : 'Acomodando mercadería'
        );
      ob('mostr', 6.4, 4.1, 0, 2.4, 0.6, 0.95, col, { cj: 1 });
      tr(7.2, 3.6, AB, 'teclea', 'Atendiendo', { pie: 1 });
      for (let i = 0; i < 3; i++) vi(6.8 + i * 0.8, 5.2, AR, 'nada', 'Haciendo un pedido');
      ven.push([1, 5.4], [0, 8.8]);
    } else if (t === 'banco') {
      An = 9;
      D = 7.4;
      ob('mostr', 1, 1.8, 0, 4.6, 0.6, 1.02, col, { vid: 1, cj: 1 });
      for (let i = 0; i < 4; i++) tr(1.6 + i * 1.1, 1.3, AB, 'teclea', 'Atendiendo en la ventanilla', { pie: 1 });
      for (let i = 0; i < 8; i++)
        vi(i < 4 ? 1.6 + i * 1.1 : 1.6 + (i - 4) * 1.1, i < 4 ? 2.85 : 3.65, AR, 'nada', i < 4 ? 'En la ventanilla' : 'Haciendo la cola');
      mesa(6.9, 1.4, 'Con un cliente');
      mesa(6.9, 3.4, 'Revisando papeles');
      mesa(6.9, 5.4, 'Revisando papeles');
      for (let i = 0; i < 4; i++) asiento(1.4 + i * 0.8, 5.7, 'Esperando su turno');
      ob('biblio', 0.06, 4.2, 0, 0.35, 1.15, 1.5, mad);
      ob('planta', 0.3, 0.4, 0, 0.4, 0.4, 0.4, '#b5694a');
      deco.push(['y', 1, 1.75, 4.6, 0.3, col]);
      ven.push([0, 7.6]);
    }
    // la iglesia: entran sentadas unas doscientas personas, en dos hileras de trece bancos largos, con el pasillo al medio y uno a cada costado
    else if (t === 'iglesia') {
      An = 12.6;
      D = 19.8;
      H = 4.6;
      const cx = An / 2;
      piso = ['#d3c4a6', '#c3b08f'];
      ob('tarima', 1.6, 0.1, 0, An - 3.2, 3, 0.16, '#a88c64', { piso: 1, paso: 1 });
      ob('sagrario', cx - 0.38, 0.04, 0.16, 0.76, 0.4, 1.62, '#d2a23c');
      ob('altar', cx - 1.3, 1.5, 0.16, 2.6, 0.85, 0.95, '#f4f1e8');
      ob('atril', cx + 2.6, 2, 0.16, 0.45, 0.4, 1.1, mad);
      const ado = window.Pueblo.solo,
        AD = 'En adoración al Santísimo';
      if (ado) {
        ob('custodia', cx - 0.25, 1.72, 1.11, 0.5, 0.4, 0.72, '#d9a63c');
        ob('recli', cx - 0.3, 3.25, 0, 0.6, 0.62, 0.9, mad);
        tr(cx, 3.73, AR, 'arrodilla', AD);
      } else {
        tr(cx, 1.15, AB, 'nada', 'Preparando el altar', { alto: 0.16 });
        tr(cx + 2.82, 1.7, AB, 'lee', 'Leyendo', { alto: 0.16, pie: 1 });
      }
      const BX = [0.9, An - 5.3],
        BW = 4.4;
      for (const x of BX) ob('frente', x, 3.75, 0, BW, 0.07, 0.88, mad);
      for (let f = 0; f < 13; f++)
        for (const s of [0, 1]) {
          const x = BX[s],
            y = 4.45 + f * 1.05;
          ob('banca', x, y, 0, BW, 0.42, 0.45, mad);
          ob('reclina', x + 0.05, y - 0.6, 0.06, BW - 0.1, 0.2, 0.1, '#7a2f35', { paso: 1 });
          if (ado) {
            if (f < 3) for (const j of [3, 4]) vi(x + 0.31 + j * 0.54, y - 0.5, AR, 'arrodilla', AD, { ord: f * 4 + s * 2 + (j > 3) });
            continue;
          }
          for (let j = 0; j < 8; j++)
            vi(x + 0.31 + j * 0.54, y + 0.16, AR, 'sienta', 'En la iglesia', {
              ap: [j < 4 ? x - 0.45 : x + BW + 0.45, y - 0.28],
              ord: (j < 4 ? 3 - j : j - 4) * 1000 + f * 4 + s * 2 + (j > 3)
            });
        }
      sl.vis.sort((a, b) => a.ord - b.ord); // cada uno entra a su banco desde el pasillo que le queda más cerca, y se llenan primero los lugares del medio
      deco.push(['y', cx - 0.07, 2.02, 0.14, 1.12, '#6d4c30'], ['y', cx - 0.38, 2.72, 0.76, 0.13, '#6d4c30']);
      for (const y of [4.6, 7.4, 10.2, 13, 15.8])
        for (let k = 0; k < 6; k++)
          deco.push([
            'x',
            y + (k % 2) * 0.32,
            1.2 + (k >> 1) * 0.42,
            0.3,
            0.39,
            ['#c9543f', '#3f78a8', '#e0b440', '#4c9468', '#8a5aa0', '#d98a3a'][(k + Math.round(y)) % 6]
          ]);
    } else if (t === 'aula') {
      const nk = Math.max(12, W.p.filter(p => p.t === 'menor' && p.age > 3).length),
        co = nk > 24 ? 6 : 4,
        fi = Math.min(7, Math.ceil(nk / co));
      An = 2 + co * 1.65;
      D = 2.7 + fi * 1.4;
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
      ob('escri', An - 2.1, 0.6, 0, 1.3, 0.6, 0.74, mad, { libre: 1 });
      tr(3.6, 0.75, AB, 'lee', 'Dando clase', { pie: 1 });
      tr(5.6, 0.75, AB, 'nada', 'Dando clase');
      tr(An - 0.4, 2.4, IZ, 'nada', 'Mirando cómo trabajan');
      tr(An - 0.4, 5, IZ, 'nada', 'Mirando cómo trabajan');
      for (let f = 0; f < fi; f++)
        for (let c = 0; c < co; c++) {
          const x = 0.75 + c * 1.65,
            y = 2.2 + f * 1.4;
          ob('pupi', x, y, 0, 0.85, 0.45, 0.62, '#c79a5c');
          ob('silla', x + 0.22, y + 0.62, 0, 0.38, 0.38, 0.4, '#5a7d9a', { patas: 1 });
          vi(x + 0.42, y + 0.76, AR, 'lee', 'En clase', { ap: [x + 1.22, y + 0.8] });
        }
    } else if (t === 'sala') {
      An = 10;
      D = 7.6;
      piso = ['#e9eff0', '#d3dfe1'];
      for (let i = 0; i < 5; i++) {
        const x = 0.6 + i * 1.75;
        ob('cama', x, 0.12, 0, 0.95, 2, 0.4, '#f6f8f8', { mad: '#b9c4c8', frazada: col });
        ob('resp', x, 0.03, 0, 0.95, 0.08, 0.95, '#b9c4c8');
        vi(x + 0.48, 0.4, AB, 'acuesta', 'En tratamiento', { cama: 1, ap: [x + 1.22, 1.3] });
        deco.push(['y', x + 0.1, 1.5, 0.75, 0.3, '#dfe8ea'], ['y', x + 0.2, 1.58, 0.2, 0.14, col]);
      }
      for (let i = 0; i < 4; i++) tr(1.7 + i * 1.75, 2.55, AR, 'cocina', id === 'hosp' ? 'Recorriendo las camas' : 'Con un paciente');
      mesa(7.6, 4, 'Dando turnos');
      if (n > 5) mesa(7.6, 5.7, 'Con las historias clínicas');
      for (let i = 0; i < 6; i++) asiento(1.2 + i * 0.85, 5.6, 'Esperando el turno');
    } else if (t === 'bar') {
      An = 9;
      D = 7.6;
      madera = 1;
      ob('gond', 0.5, 0.06, 0, 4.6, 0.4, 1.9, mad, { gen: 'bar' });
      ob('mostr', 0.8, 1.5, 0, 4.3, 0.55, 1.05, col, { cafe: 1 });
      for (let i = 0; i < 3; i++) tr(1.4 + i * 1.3, 1, AB, 'cocina', 'Atrás de la barra');
      tr(5.9, 2.7, AB, 'nada', 'Atendiendo las mesas');
      for (let i = 0; i < 5; i++) {
        const x = [1.5, 4, 6.5, 2.7, 5.4][i],
          y = [3.7, 3.7, 3.7, 5.9, 5.9][i];
        ob('mesab', x - 0.35, y - 0.35, 0, 0.7, 0.7, 0.74, mad);
        ob('silla', x - 0.92, y - 0.2, 0, 0.4, 0.4, 0.44, mad, { patas: 1 });
        ob('silla', x + 0.52, y - 0.2, 0, 0.4, 0.4, 0.44, mad, { patas: 1 });
        vi(x - 0.72, y, DE, 'mate', 'Tomando algo', { ap: [x - 0.72, y + 0.55] });
        vi(x + 0.72, y, IZ, 'come', 'Comiendo algo', { ap: [x + 0.72, y + 0.55] });
      }
      ven.push([1, 4.4], [0, 7.4]);
    } else if (t === 'pelu') {
      An = 7.6;
      D = 6;
      for (let i = 0; i < 3; i++) {
        const x = 1.3 + i * 1.9;
        deco.push(['y', x - 0.5, 0.95, 1, 1.2, '#f7f2e8'], ['y', x - 0.43, 1.02, 0.86, 1.06, '#bfd6dc']);
        ob('repisa', x - 0.5, 0.04, 0.7, 1, 0.3, 0.06, mad, { paso: 1 });
        ob('silla', x - 0.23, 0.75, 0, 0.46, 0.46, 0.5, col, { patas: 1 });
        vi(x, 0.98, AR, 'sienta', 'Cortándose el pelo', { ap: [x + 0.62, 1.1] });
        tr(x, 1.62, AR, 'cocina', 'Cortando el pelo');
      }
      mesa(5.6, 3.4, 'Dando turnos');
      for (let i = 0; i < 3; i++) asiento(1.3 + i * 0.85, 4.4, 'Esperando su turno', 'lee');
      ven.push([1, 3.4]);
    } else if (t === 'taller') {
      An = 10;
      D = 7.8;
      ronda = 1;
      piso = ['#aaa9a4', '#a3a29d'];
      const mq = id === 'luz' ? 'turbina' : id === 'agua' || id === 'acei' || id === 'hidro' ? 'tanque' : 'maq';
      if (id === 'tall') {
        for (let i = 0; i < 2; i++) {
          ob('coche', 1.1 + i * 3.1, 2.4, 0.5, 1.7, 3.4, 1.05, ['#b8452f', '#3f6f9a'][i], { ele: 1 });
          bl.push([1.1 + i * 3.1, 2.4, 2.8 + i * 3.1, 5.8]);
          tr(2 + i * 3.1, 6.15, AR, 'cocina', 'Arreglando un auto');
          tr(3.15 + i * 3.1, 4, IZ, 'cocina', 'Arreglando un auto');
        }
        ob('gond', 0.5, 0.06, 0, 5.4, 0.5, 1.8, '#8d959a', { caja: 1 });
        vi(7, 5, AR, 'nada', 'Esperando el auto');
        vi(7.9, 5, AR, 'nada', 'Esperando el auto');
      } else
        for (let i = 0; i < 4; i++) {
          const x = 0.9 + (i % 2) * 3.1,
            y = 0.5 + (i >> 1) * 3;
          ob(mq, x, y, 0, 1.9, 1.3, mq === 'tanque' ? 1.9 : 1.35, ['#5f7f8f', '#7a8a5a', '#8f6f5f', '#5f6f8f'][i], { i });
          tr(
            x + 0.95,
            y + 1.75,
            AR,
            'cocina',
            id === 'luz' ? 'Controlando la turbina' : id === 'agua' ? 'Controlando el agua' : 'Trabajando en la máquina'
          );
        }
      mesa(7.8, 1.2, id === 'tall' ? 'Haciendo un presupuesto' : 'Controlando los números');
      mesa(7.8, 3.4, 'Con los pedidos');
      ob('pila', 7.9, 5.6, 0, 1.1, 1, 0.7, '#c69a62');
      vi(6.4, 6.4, AR, 'nada', 'Esperando');
      ven.push([1, 6.2], [0, 8.6]);
    } else if (t === 'recinto') {
      // el Congreso: hemiciclo de tres filas mirando al estrado. Acá no trabaja nadie con sueldo: las bancas son para quien venga
      An = 13.6;
      D = 8.6;
      H = 3.3;
      madera = 1;
      const cx = An / 2,
        cy = 1.75,
        R = [2.5, 4.15, 5.8],
        y0 = 1.62,
        ban = [];
      L.push(
        { n: 'recMuro', x: 0, y: 0, z: 0, w: 0.01, d: 0.01, h: 0.001, r: 0, An, D, H, cx },
        { n: 'recPiso', x: 0, y: 0, z: 0, w: 0.01, d: 0.01, h: 0.002, r: 0, An, D, cx, cy, R, y0 }
      ); // paredes y alfombra: se dibujan primero y no tapan el paso
      ob('grada', cx - 2.75, 0.1, 0, 5.5, y0 - 0.1, 0.16, '#8a5a38');
      ob('grada', cx - 1.95, 0.1, 0.16, 3.9, 1.02, 0.16, '#935f3b', { paso: 1 });
      for (const s of [-1, 0, 1]) ob('trono', cx + s * 1.05 - 0.28, 0.22, 0.32, 0.56, 0.5, s ? 1.15 : 1.5, '#7f262d', { paso: 1 });
      ob('presi', cx - 1.7, 0.74, 0.32, 3.4, 0.36, 0.82, '#6f4428', { paso: 1 });
      for (const s of [-1, 1]) {
        ob('escriB', cx + s * 2.32 - 0.32, 0.75, 0.16, 0.64, 0.36, 0.72, '#7a4c2e', { paso: 1 });
        ob('mastil', cx + s * 2.42 - 0.06, 0.28, 0.16, 0.12, 0.12, 2.45, '#c9a24a', { paso: 1, s });
      }
      ob('atrilO', cx - 0.3, 2.18, 0, 0.6, 0.36, 1.12, '#6f4428');
      tr(cx, 1.86, AB, 'lee', 'Hablando en el recinto', { pie: 1 });
      R.forEach((r, f) => {
        const g = Math.asin(0.66 / r),
          a0 = f ? 0.12 : 0.3,
          m = Math.floor(((PI / 2 - g - a0) * r) / 0.8),
          da = (PI / 2 - g - a0) / m;
        for (const s of [-1, 1])
          for (let i = 0; i < m; i++) {
            const a = PI / 2 + s * (g + da * (i + 0.5)),
              C = Math.cos(a),
              S = Math.sin(a),
              en = (q, u = 0) => [cx + C * q - S * u, cy + S * q + C * u],
              pon = (n, q, z, h, o) => {
                const [x, y] = en(q);
                L.push({ n, x: x - 0.1, y: y - 0.1, z, w: 0.2, d: 0.2, h, col: '#8d2f36', r: 0, X: x, Y: y, a, ...o });
              },
              w = da * r; // en L va un cuadradito en el centro de cada pieza, para saber qué tapa a qué; lo que no deja pasar es bl
            pon('pupC', r - 0.55, 0, 0.74, { w1: da * (r - 0.55) + 0.02, k: (i + f) % 3 });
            pon('butaca', r, 0, 0.45, { w1: 0.54 });
            L.push({
              n: 'espal',
              x: en(r + 0.24)[0] - 0.03,
              y: en(r + 0.24)[1] - 0.03,
              z: 0.46,
              w: 0.06,
              d: 0.06,
              h: 0.5,
              r: 0,
              X: en(r + 0.24)[0],
              Y: en(r + 0.24)[1],
              a,
              w1: 0.54,
              col: '#8d2f36'
            });
            for (const u of [-0.36, -0.12, 0.12, 0.36]) {
              const [x, y] = en(r - 0.55, u * da * (r - 0.55));
              bl.push([x - 0.1, y - 0.1, x + 0.1, y + 0.1]);
            }
            for (const u of [-0.15, 0.15])
              for (const q of [-0.12, 0.14]) {
                const [x, y] = en(r + q, u);
                bl.push([x - 0.1, y - 0.1, x + 0.1, y + 0.1]);
              }
            const [x, y] = en(r - 0.02);
            ban.push([x, y, [-s, s].flatMap(u => [0.57, 0.53, 0.62, 0.67].map(q => en(r + q, u * w * 0.5)))]);
          }
      });
      const aire = ([x, y]) =>
        x < 0.3 || y < 0.3 || x > An - 0.3 || y > D - 0.3
          ? 0
          : Math.min(...bl.map(([a, b, p, q]) => Math.hypot(Math.max(a - x, 0, x - p), Math.max(b - y, 0, y - q))));
      for (const [x, y, l] of ban) {
        const m = l.map(aire),
          k = m.findIndex(v => v > 0.25),
          i = k < 0 ? m.indexOf(Math.max(...m)) : k;
        vi(x, y, Math.atan2(cy - y, cx - x), 'sienta', 'Escuchando el debate', { ap: l[i] });
      }
    } // se entra a la banca por atrás, por donde haya lugar
    else if (t === 'gobierno') {
      // la Casa de Gobierno: despacho principal, sala de reuniones, escritorios y mostrador de trámites
      const q = M.empleadosDe(W, id).filter(p => M.place(p) === id),
        col2 = Math.max(3, Math.ceil((n - 2) / 2)),
        X0 = 0.7,
        pu = [];
      An = X0 + col2 * 2 + 5.3;
      D = 8.8;
      H = 2.9;
      madera = 1;
      L.push(
        { n: 'gobMuro', x: 0, y: 0, z: 0, w: 0.01, d: 0.01, h: 0.001, r: 0, An, D, H, xm: 5.5 },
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
            [An * 0.55 - 0.55, 4.15, 1.1, D - 4.25, '#8c3a3f'],
            [6.6, 0.95, 4, 2.75, '#56697a']
          ]
        }
      );
      // despacho principal
      ob('sillonB', 2.5, 0.55, 0.1, 0.72, 0.13, 1.2, '#5b2a24');
      ob('sillonA', 2.5, 0.68, 0, 0.72, 0.56, 0.46, '#6b322a');
      ob('escriG', 1.7, 1.42, 0, 2.32, 0.86, 0.78, '#6a4027');
      pu.push({ x: 2.86, y: 0.98, th: AB, k: 'teclea', t: 'En el despacho principal', r: 0, ap: [1.98, 1.02], des: 1 });
      for (const s of [1.35, 4.2]) ob('mastil', s, 0.3, 0, 0.12, 0.12, 2.35, '#c9a24a', { s: s > 3 ? 1 : -1 });
      for (const x of [2.3, 3.42]) {
        ob('silla', x - 0.21, 2.86, 0, 0.42, 0.42, 0.45, '#6b322a', { patas: 1 });
        ob('dorso', x - 0.21, 3.24, 0.45, 0.42, 0.04, 0.45, '#6b322a');
        vi(x, 3.02, AR, 'sienta', 'En una audiencia', { ap: [x + (x < 3 ? -0.55 : 0.55), 3.1] });
      }
      ob('biblio', 0.06, 1.7, 0, 0.35, 1.15, 1.5, mad);
      ob('planta', 0.3, 0.35, 0, 0.4, 0.4, 0.4, '#e9e6e0');
      ob('mampara', 5.5, 0.02, 0, 0.08, 2.7, 1.75, '#7b4f33', { eje: 1 });
      ob('mampara', 0.02, 4, 0, 3.5, 0.08, 1.05, '#7b4f33');
      // sala de reuniones
      ob('mesaR', 7, 1.85, 0, 3.2, 1.05, 0.75, '#7b4f33');
      for (let i = 0; i < 4; i++)
        for (const f of [0, 1]) {
          const x = 7.42 + i * 0.79,
            y = f ? 3.02 : 1.33;
          ob('silla', x - 0.2, y, 0, 0.4, 0.4, 0.45, '#4a3a34', { patas: 1 });
          ob('dorso', x - 0.2, f ? y + 0.37 : y - 0.01, 0.45, 0.4, 0.04, 0.45, '#4a3a34');
          if (f) vi(x, y + 0.18, AR, 'sienta', 'Esperando una audiencia', { ap: [x + 0.39, y + 0.72] });
          else vi(x, y + 0.2, AB, 'sienta', 'Esperando una audiencia', { ap: [x + 0.39, y - 0.42] });
        }
      // escritorios de quienes trabajan acá, mostrador y espera
      const an = sl.trab.length;
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < col2; i++)
          mesa(X0 + i * 2 + (j ? 0 : 0.1), 4.75 + j * 1.95, i % 2 ? 'Revisando papeles' : 'Trabajando en la computadora');
      pu.push(...sl.trab.splice(an));
      const xm = An - 3.3;
      ob('mostr', xm, 5.35, 0, 2.7, 0.55, 1, col, { cj: 1 });
      for (let i = 0; i < 2; i++)
        pu.push({ x: xm + 0.7 + i * 1.3, y: 4.85, th: AB, k: 'cocina', t: 'Atendiendo un trámite', r: 0, pie: 1, mos: 1 });
      for (let i = 0; i < 3; i++) vi(xm + 0.5 + i * 0.85, 6.35, AR, 'nada', 'Haciendo un trámite');
      for (let i = 0; i < 3; i++) asiento(xm + 0.45 + i * 0.85, 7.45, 'Esperando su turno');
      pu.push({ x: An * 0.55 - 1.1, y: 4.35, th: DE, k: 'barre', t: 'Barriendo', r: 0, lim: 1 });
      // a cada uno, su lugar: Interior busca el puesto por el número de la persona, así que se ordenan para que coincida
      const quiere = p =>
        /Intendente|Goberna|Presiden/.test(p.pos)
          ? 'des'
          : /Barrend|Limpieza|Orden/.test(p.pos)
            ? 'lim'
            : /Administrativ/.test(p.pos)
              ? 'mos'
              : 'ap';
      let N = pu.length;
      for (let k = pu.length; k >= Math.max(1, q.length); k--)
        if (new Set(q.map(p => p.id % k)).size === q.length) {
          N = k;
          break;
        }
      const arr = Array(N).fill(null),
        li = pu.slice();
      for (const p of q.slice().sort((a, b) => (quiere(b) !== 'ap') - (quiere(a) !== 'ap'))) {
        const k = p.id % N,
          w = quiere(p);
        if (arr[k]) continue;
        let i = li.findIndex(z => z[w] && (w === 'ap' ? !z.des : 1));
        if (i < 0) i = li.findIndex(z => !z.des);
        arr[k] = li.splice(Math.max(0, i), 1)[0];
      }
      li.sort((a, b) => !!(a.des || a.lim) - !!(b.des || b.lim));
      for (let i = 0; i < N; i++) if (!arr[i]) arr[i] = li.shift();
      sl.trab.push(...arr);
      ven.push([0, 2.86], [0, 8.6], [1, 6.2]);
    } else {
      An = Math.max(7.6, Math.ceil(Math.min(12, n + 1) / 3) * 2 + 2.4);
      D = 8.2;
      madera = 1;
      const f = 3,
        c = Math.ceil(Math.min(12, n + 1) / f),
        h =
          t === 'labo'
            ? 'Con un experimento'
            : id === 'censo'
              ? 'Cargando datos'
              : id === 'bolsa'
                ? 'Siguiendo los precios'
                : 'Trabajando en la computadora';
      for (let j = 0; j < f; j++) for (let i = 0; i < c; i++) mesa(1.5 + i * 2, 1.1 + j * 1.75, h);
      if (t === 'labo') {
        ob('mostr', 0.5, 0.06, 0, 3.6, 0.55, 0.92, '#e9eef0', { tubos: 1 });
      } else ob('biblio', 0.06, 2.6, 0, 0.35, 1.15, 1.5, mad);
      ob('biblio', 0.06, 4.1, 0, 0.35, 1.15, 1.5, mad);
      ob('planta', An - 0.7, 0.25, 0, 0.4, 0.4, 0.4, '#b5694a');
      ob('mostr', An - 2.6, 6.5, 0, 1.7, 0.5, 0.95, col, { cj: 1 });
      for (let i = 0; i < 3; i++) vi(An - 2.3 + i * 0.6, 7.4, AR, 'nada', id === 'comi' ? 'Haciendo una denuncia' : 'Haciendo un trámite');
      for (let i = 0; i < 2; i++) asiento(1.6 + i * 0.85, 7, 'Esperando');
      if (id === 'bolsa')
        deco.push(
          ['y', 1.4, 1.35, 3.6, 0.8, '#17222a'],
          ...[0, 1, 2, 3, 4, 5, 6].map(i => ['y', 1.6 + i * 0.47, 1.5 + ((i * 37) % 5) * 0.08, 0.3, 0.05, i % 3 ? '#5fc98a' : '#e0705a'])
        );
      ven.push([0, An - 2.2], [1, 6.8]);
    }
    sl.limpia.push(
      { x: An - 1, y: D - 0.9, th: AR, k: 'nada', t: 'Recién llega', r: 0 },
      { x: An - 1.9, y: D - 0.7, th: AR, k: 'nada', t: 'Recién llega', r: 0 },
      { x: 0.8, y: D - 0.7, th: AR, k: 'nada', t: 'Recién llega', r: 0 }
    );
    return {
      h: id,
      ed: t,
      L,
      bl,
      sl,
      cama: {},
      An,
      D,
      H,
      yi: D,
      xc: 0,
      salas: [{ x0: 0, y0: 0, x1: An, y1: D, t: madera ? 'estar' : 'local', col: piso }],
      mur: [],
      puertas: [],
      niv: 1,
      entrada: [t === 'iglesia' ? 3.7 : An * 0.55, D - 0.15],
      mad,
      pared: par,
      ven,
      deco,
      ronda,
      n
    };
  }
  // muebles hechos con cajas, para los que no tienen modelo propio en `tres/muebles.js`; u trae las herramientas (`respaldo`)
  const muebles = u => {
    const { caja, frenteX, frenteY, cara, P, lz, osc, gr } = u,
      PRO = ['#d9a45b', '#efe7d2', '#c9442f', '#e8c24c', '#5f9a45', '#4f8fc4', '#e0862e', '#f4f6f8', '#8a5aa0', '#b8433a'],
      GEN = {
        farm: ['#ffffff', '#8fd0b0', '#6fb0d8', '#f0d070'],
        ropa: ['#b0567a', '#4f7fa8', '#d9b060', '#6f8f5a', '#d8d2c8'],
        tecno: ['#2b3236', '#5a666c', '#e8ecee'],
        bar: ['#5f8f4a', '#a8542f', '#d9b04a', '#e9e2cf', '#7a3040']
      };
    return {
      // el Congreso y la Casa de Gobierno: piezas giradas para el hemiciclo, banderas, estrado y paredes trabajadas
      ...(() => {
        const arcoY = (c, Y, x, w, z0, z1, col) => {
            const q = [P(x - w, Y, z0), P(x + w, Y, z0)];
            for (let i = 0; i <= 10; i++) q.push(P(x + w * Math.cos((PI * i) / 10), Y, z1 - w + w * Math.sin((PI * i) / 10)));
            cara(c, lz(col), q);
          },
          arcoX = (c, X, y, w, z0, z1, col) => {
            const q = [P(X, y + w, z0), P(X, y - w, z0)];
            for (let i = 0; i <= 10; i++) q.push(P(X, y - w * Math.cos((PI * i) / 10), z1 - w + w * Math.sin((PI * i) / 10)));
            cara(c, lz(col), q);
          };
        const letra = (c, x, z, t, h, col, al = 'center') => {
          const [a, b] = P(x, 0.03, z);
          c.save();
          c.transform(1, 0.5, 0, 1, a, b);
          c.fillStyle = col;
          c.font = `800 ${h * u.s()}px "Nunito Sans", system-ui, sans-serif`;
          c.textAlign = al;
          c.textBaseline = 'middle';
          c.fillText(t, 0, 0);
          c.restore();
        };
        return {
          recMuro(c, o) {
            const { An, D, H, cx } = o,
              ma = '#8a5c3a',
              m2 = '#73492d',
              cr = '#efe6d3',
              do_ = '#c9a24a';
            frenteY(c, 0.012, 0, 0, An, 1.35, ma);
            frenteX(c, 0.012, 0, 0, D, 1.35, osc(ma, 0.86));
            for (let x = 0.12; x < An - 0.5; x += 0.82) {
              frenteY(c, 0.016, x, 0.18, 0.66, 1, m2);
              frenteY(c, 0.02, x + 0.05, 0.23, 0.56, 0.9, '#80553a');
            }
            for (let y = 0.2; y < D - 0.5; y += 0.82) {
              frenteX(c, 0.016, y, 0.18, 0.66, 1, osc(m2, 0.86));
              frenteX(c, 0.02, y + 0.05, 0.23, 0.56, 0.9, osc('#80553a', 0.86));
            }
            frenteY(c, 0.02, 0, 1.35, An, 0.07, do_);
            frenteX(c, 0.02, 0, 1.35, D, 0.07, osc(do_, 0.85));
            frenteY(c, 0.02, 0, H - 0.22, An, 0.16, cr);
            frenteX(c, 0.02, 0, H - 0.22, D, 0.16, osc(cr, 0.88));
            for (let y = 0.95; y < D - 0.5; y += 1.35) {
              arcoX(c, 0.016, y, 0.52, 1.52, 2.98, osc(cr, 0.92));
              arcoX(c, 0.02, y, 0.44, 1.52, 2.9, '#4a2b26');
              arcoX(c, 0.024, y + 0.06, 0.3, 1.52, 2.66, '#6b3a32');
              frenteX(c, 0.03, y - 0.46, 1.52, 0.92, 0.06, osc(cr, 0.9));
              frenteX(c, 0.03, y - 0.46, 1.86, 0.92, 0.06, osc(cr, 0.9));
              for (let i = 0; i < 7; i++) frenteX(c, 0.03, y - 0.42 + i * 0.13, 1.58, 0.05, 0.28, osc(cr, 0.86));
            } // palcos
            for (const x of [cx - 2.15, cx + 1.95]) {
              frenteY(c, 0.02, x, 0, 0.2, H - 0.2, cr);
              frenteY(c, 0.026, x - 0.06, H - 0.5, 0.32, 0.28, do_);
              frenteY(c, 0.026, x - 0.05, 0, 0.3, 0.22, osc(cr, 0.9));
            }
            arcoY(c, 0.02, cx, 1.62, 0, H - 0.28, '#7a2329');
            for (let i = 0; i < 9; i++)
              frenteY(c, 0.024, cx - 1.42 + i * 0.33, 0.3, 0.1, 2.35 - Math.abs(i - 4) * 0.12, i % 2 ? '#8f2f35' : '#6a1d23');
            {
              const [p, q] = P(cx, 0.03, 2.38),
                s = u.s();
              c.save();
              c.transform(1, 0.5, 0, 1, p, q);
              c.fillStyle = lz(do_);
              for (let i = 0; i < 16; i++) {
                const a = (i * PI) / 8;
                c.beginPath();
                c.moveTo(Math.cos(a - 0.12) * s * 0.2, Math.sin(a - 0.12) * s * 0.2);
                c.lineTo(Math.cos(a) * s * 0.38, Math.sin(a) * s * 0.38);
                c.lineTo(Math.cos(a + 0.12) * s * 0.2, Math.sin(a + 0.12) * s * 0.2);
                c.fill();
              }
              c.beginPath();
              c.arc(0, 0, s * 0.21, 0, 7);
              c.fill();
              c.fillStyle = lz('#e7c66f');
              c.beginPath();
              c.arc(0, 0, s * 0.15, 0, 7);
              c.fill();
              c.restore();
            }
            // tablero de votación, apagado mientras no se vota, y cuántas leyes rigen hoy
            for (const x of [1.05, An - 4.05]) {
              frenteY(c, 0.022, x - 0.06, 1.6, 3.12, 1.34, '#5b3a26');
              frenteY(c, 0.028, x, 1.66, 3, 1.22, '#131b20');
            }
            [0.34, 0.5, 0.66].forEach((r, f) => {
              const n = [9, 13, 17][f];
              for (let i = 0; i < n; i++) {
                const a = (PI * i) / (n - 1),
                  p = P(2.55 + Math.cos(a) * r * 1.6, 0.035, 1.8 + Math.sin(a) * r * 1.25);
                c.fillStyle = '#46545c';
                c.beginPath();
                c.arc(p[0], p[1], u.s() * 0.035, 0, 7);
                c.fill();
              }
            });
            const W = u.W(),
              nl = (W.laws || []).length + (W.nor || []).length;
            letra(c, An - 2.55, 2.62, 'LEYES VIGENTES', 0.22, '#d9a94a');
            letra(c, An - 2.55, 2.13, String(nl), 0.6, '#ffcf6a');
          },
          recPiso(c, o) {
            const { cx, cy, R, y0, D } = o,
              ar = (r, col) => {
                const q = [];
                for (let i = 0; i <= 40; i++) {
                  const a = (PI * i) / 40;
                  q.push(P(cx + Math.cos(a) * r, cy + Math.sin(a) * r));
                }
                q.push(P(cx - r, y0), P(cx + r, y0));
                cara(c, lz(col), q);
              };
            ar(6.5, '#b08a4c');
            ar(6.44, '#6f2a30');
            R.slice()
              .reverse()
              .forEach(r => {
                ar(r + 0.42, '#7d3238');
                ar(r - 0.75, '#6f2a30');
              });
            ar(1.5, '#7d3238');
            cara(c, lz('#b08a4c'), [P(cx - 0.54, y0), P(cx + 0.54, y0), P(cx + 0.54, D), P(cx - 0.54, D)]);
            cara(c, lz('#9c3a3f'), [P(cx - 0.48, y0), P(cx + 0.48, y0), P(cx + 0.48, D), P(cx - 0.48, D)]);
          },
          grada(c, o) {
            caja(c, o.x, o.y, o.z, o.w, o.d, o.h, o.col);
            frenteY(c, o.y + o.d + 0.004, o.x, o.z + o.h - 0.035, o.w, 0.035, '#c9a24a');
            frenteX(c, o.x + o.w + 0.004, o.y, o.z + o.h - 0.035, o.d, 0.035, '#a5833a');
            const e = 0.1;
            cara(c, lz('#7d3238'), [
              P(o.x + e, o.y + e, o.z + o.h + 0.004),
              P(o.x + o.w - e, o.y + e, o.z + o.h + 0.004),
              P(o.x + o.w - e, o.y + o.d - e, o.z + o.h + 0.004),
              P(o.x + e, o.y + o.d - e, o.z + o.h + 0.004)
            ]);
          },
          trono(c, o) {
            caja(c, o.x, o.y, o.z, o.w, o.d, 0.44, o.col, 1);
            caja(c, o.x, o.y, o.z, o.w, 0.1, o.h, '#5f3a22');
            frenteY(c, o.y + 0.104, o.x + 0.07, o.z + 0.5, o.w - 0.14, o.h - 0.58, o.col);
            caja(c, o.x + 0.02, o.y - 0.01, o.z + o.h, o.w - 0.04, 0.12, 0.05, '#c9a24a');
            for (const x of [0, o.w - 0.07]) caja(c, o.x + x, o.y + 0.08, o.z + 0.44, 0.07, o.d - 0.08, 0.2, '#5f3a22');
          },
          presi(c, o) {
            caja(c, o.x, o.y, o.z, o.w, o.d, o.h - 0.06, o.col);
            caja(c, o.x - 0.05, o.y - 0.04, o.z + o.h - 0.06, o.w + 0.1, o.d + 0.08, 0.06, osc(o.col, 1.25));
            const Y = o.y + o.d + 0.004;
            for (let i = 0; i < 6; i++) {
              frenteY(c, Y, o.x + 0.08 + i * 0.55, o.z + 0.1, 0.48, o.h - 0.28, osc(o.col, 0.8));
              frenteY(c, Y + 0.003, o.x + 0.12 + i * 0.55, o.z + 0.14, 0.4, o.h - 0.36, osc(o.col, 1.12));
            }
            for (const x of [0.55, 1.62, 2.7]) {
              caja(c, o.x + x, o.y + 0.06, o.z + o.h, 0.24, 0.18, 0.012, '#fdfbf3');
              const p = P(o.x + x + 0.36, o.y + 0.2, o.z + o.h),
                s = u.s();
              c.strokeStyle = lz('#22282b');
              c.lineWidth = s * 0.022;
              c.beginPath();
              c.moveTo(p[0], p[1]);
              c.quadraticCurveTo(p[0], p[1] - s * 0.22, p[0] - s * 0.1, p[1] - s * 0.27);
              c.stroke();
            }
            caja(c, o.x + 1.98, o.y + 0.1, o.z + o.h, 0.1, 0.1, 0.16, '#c9a24a');
          },
          escriB(c, o) {
            caja(c, o.x, o.y, o.z, o.w, o.d, o.h, o.col);
            frenteY(c, o.y + o.d + 0.004, o.x + 0.08, o.z + 0.12, o.w - 0.16, o.h - 0.26, osc(o.col, 1.15));
            caja(c, o.x + 0.14, o.y + 0.1, o.z + o.h, 0.3, 0.2, 0.012, '#fdfbf3');
          },
          atrilO(c, o) {
            caja(c, o.x + 0.1, o.y + 0.06, 0, o.w - 0.2, o.d - 0.1, o.h - 0.12, o.col);
            caja(c, o.x, o.y, o.h - 0.12, o.w, o.d, 0.08, osc(o.col, 1.25));
            frenteY(c, o.y + o.d - 0.036, o.x + 0.16, 0.2, o.w - 0.32, 0.6, osc(o.col, 1.2));
            const p = P(o.x + o.w / 2, o.y + o.d - 0.03, 0.52),
              s = u.s();
            c.fillStyle = lz('#c9a24a');
            c.beginPath();
            c.ellipse(p[0], p[1], s * 0.085, s * 0.1, 0, 0, 7);
            c.fill();
            caja(c, o.x + 0.12, o.y + 0.05, o.h - 0.04, 0.32, 0.24, 0.012, '#fdfbf3');
          },
          gobMuro(c, o) {
            const { An, D, H } = o,
              bl = '#fbf4ec',
              z = '#efe0d6';
            frenteY(c, 0.012, 0, 0, An, 0.95, z);
            frenteX(c, 0.012, 0, 0, D, 0.95, osc(z, 0.86));
            for (let x = 0.15; x < An - 0.6; x += 0.95) {
              frenteY(c, 0.016, x, 0.16, 0.8, 0.66, bl);
              frenteY(c, 0.02, x + 0.04, 0.2, 0.72, 0.58, z);
            }
            for (let y = 0.15; y < D - 0.6; y += 0.95) {
              frenteX(c, 0.016, y, 0.16, 0.8, 0.66, osc(bl, 0.88));
              frenteX(c, 0.02, y + 0.04, 0.2, 0.72, 0.58, osc(z, 0.86));
            }
            frenteY(c, 0.02, 0, 0.95, An, 0.06, bl);
            frenteX(c, 0.02, 0, 0.95, D, 0.06, osc(bl, 0.88));
            frenteY(c, 0.02, 0, H - 0.16, An, 0.14, bl);
            frenteX(c, 0.02, 0, H - 0.16, D, 0.14, osc(bl, 0.88));
            for (const [x, w, k] of [
              [4.4, 0.8, 0],
              [6.3, 1.1, 1],
              [10.2, 0.95, 2]
            ])
              if (x + w < An - 0.1) {
                frenteY(c, 0.022, x, 1.25, w, 0.85, '#a9823c');
                frenteY(c, 0.026, x + 0.06, 1.31, w - 0.12, 0.73, ['#c9d9e2', '#a9c6d6', '#d8c9a0'][k]);
                frenteY(c, 0.03, x + 0.06, 1.31, w - 0.12, 0.28, ['#7d9a58', '#8c7f4a', '#6f8f5a'][k]);
                frenteY(c, 0.032, x + 0.2, 1.5, w * 0.22, 0.2, ['#e9a79d', '#e8e2cf', '#b5654a'][k]);
              }
          },
          alfG(c, o) {
            for (const [x, y, w, d, col] of o.l) {
              cara(c, lz('#c9a86a'), [P(x, y), P(x + w, y), P(x + w, y + d), P(x, y + d)]);
              cara(c, lz(col), [
                P(x + 0.07, y + 0.07),
                P(x + w - 0.07, y + 0.07),
                P(x + w - 0.07, y + d - 0.07),
                P(x + 0.07, y + d - 0.07)
              ]);
              cara(c, lz(osc(col, 1.14)), [
                P(x + 0.2, y + 0.2),
                P(x + w - 0.2, y + 0.2),
                P(x + w - 0.2, y + d - 0.2),
                P(x + 0.2, y + d - 0.2)
              ]);
            }
          },
          sillonB(c, o) {
            caja(c, o.x, o.y, o.z, o.w, o.d, o.h, o.col, 1);
            frenteY(c, o.y + o.d + 0.002, o.x + 0.09, o.z + 0.42, o.w - 0.18, o.h - 0.52, osc(o.col, 1.25));
            caja(c, o.x + 0.04, o.y, o.z + o.h, o.w - 0.08, o.d, 0.05, '#a9823c');
          },
          sillonA(c, o) {
            caja(c, o.x, o.y, 0.1, o.w, o.d, 0.34, o.col, 1);
            for (const x of [0, o.w - 0.11]) caja(c, o.x + x, o.y, 0.1, 0.11, o.d - 0.06, 0.56, osc(o.col, 1.1), 1);
          },
          escriG(c, o) {
            caja(c, o.x + 0.06, o.y + 0.06, 0, o.w - 0.12, o.d - 0.12, o.h - 0.07, o.col);
            caja(c, o.x, o.y, o.h - 0.07, o.w, o.d, 0.07, osc(o.col, 1.22));
            const Y = o.y + o.d - 0.055;
            for (const [x, w] of [
              [0.12, 0.5],
              [0.7, 0.92],
              [1.7, 0.5]
            ]) {
              frenteY(c, Y, o.x + x, 0.1, w, o.h - 0.26, osc(o.col, 0.76));
              frenteY(c, Y + 0.003, o.x + x + 0.05, 0.15, w - 0.1, o.h - 0.36, osc(o.col, 1.15));
            }
            const h = o.h;
            caja(c, o.x + 0.72, o.y + 0.16, h, 0.88, 0.46, 0.012, '#2f4a3d');
            caja(c, o.x + 0.98, o.y + 0.24, h + 0.012, 0.36, 0.27, 0.012, '#fdfbf3');
            caja(c, o.x + 0.14, o.y + 0.2, h, 0.3, 0.4, 0.07, '#fdfbf3');
            caja(c, o.x + 0.16, o.y + 0.22, h + 0.07, 0.26, 0.36, 0.02, '#b5433a');
            const s = u.s(),
              p = P(o.x + 1.98, o.y + 0.3, h);
            c.fillStyle = lz('#c9a24a');
            c.fillRect(p[0] - s * 0.02, p[1] - s * 0.3, s * 0.04, s * 0.3);
            c.beginPath();
            c.ellipse(p[0], p[1], s * 0.1, s * 0.05, 0, 0, 7);
            c.fill();
            c.fillStyle = 0 ? '#d8f0b0' : lz('#3f7a55');
            c.beginPath();
            c.moveTo(p[0] - s * 0.2, p[1] - s * 0.28);
            c.quadraticCurveTo(p[0], p[1] - s * 0.46, p[0] + s * 0.2, p[1] - s * 0.28);
            c.fill();
          },
          mampara(c, o) {
            caja(c, o.x, o.y, 0, o.w, o.d, 0.85, o.col);
            if (o.h > 1.2) {
              c.globalAlpha = 0.22;
              if (o.eje) frenteX(c, o.x + o.w, o.y, 0.85, o.d, o.h - 0.9, '#dcecf0');
              else frenteY(c, o.y + o.d, o.x, 0.85, o.w, o.h - 0.9, '#dcecf0');
              c.globalAlpha = 1;
              const n = 3;
              for (let i = 0; i <= n; i++)
                o.eje
                  ? caja(c, o.x, o.y + ((o.d - 0.05) * i) / n, 0.85, o.w, 0.05, o.h - 0.9, o.col)
                  : caja(c, o.x + ((o.w - 0.05) * i) / n, o.y, 0.85, 0.05, o.d, o.h - 0.9, o.col);
              caja(c, o.x, o.y, o.h - 0.05, o.w, o.d, 0.05, osc(o.col, 1.15));
            } else caja(c, o.x - 0.02, o.y - 0.02, 0.85, o.w + 0.04, o.d + 0.04, 0.05, osc(o.col, 1.25));
          },
          mesaR(c, o) {
            for (const x of [0.55, o.w - 0.85]) caja(c, o.x + x, o.y + o.d / 2 - 0.16, 0, 0.3, 0.32, o.h - 0.06, osc(o.col, 0.8));
            const q = z => {
              const l = [],
                r = o.d / 2;
              for (let i = 0; i <= 12; i++)
                l.push(P(o.x + o.w - r + Math.sin((PI * i) / 12) * r, o.y + r - Math.cos((PI * i) / 12) * r, z));
              for (let i = 0; i <= 12; i++) l.push(P(o.x + r - Math.sin((PI * i) / 12) * r, o.y + r + Math.cos((PI * i) / 12) * r, z));
              return l;
            };
            cara(c, lz(osc(o.col, 0.72)), q(o.h - 0.07));
            cara(c, lz(osc(o.col, 1.2)), q(o.h));
            for (let i = 0; i < 4; i++)
              for (const f of [0, 1]) {
                const x = o.x + 0.3 + i * 0.79,
                  y = o.y + (f ? o.d - 0.32 : 0.1);
                caja(c, x, y, o.h, 0.26, 0.2, 0.01, '#fdfbf3');
              }
            caja(c, o.x + o.w / 2 - 0.12, o.y + o.d / 2 - 0.1, o.h, 0.24, 0.2, 0.2, '#5f8f5a', 1);
          }
        };
      })(),
      mostr(c, o) {
        caja(c, o.x, o.y, 0, o.w, o.d, o.h - 0.05, o.col);
        caja(c, o.x - 0.04, o.y - 0.04, o.h - 0.05, o.w + 0.08, o.d + 0.08, 0.06, '#e9e3d5');
        if (o.cj) {
          const n = o.w > o.d ? Math.max(1, Math.round(o.w / 1.5)) : 1;
          for (let i = 0; i < n; i++) {
            const x = o.x + (o.w > o.d ? ((i + 0.5) * o.w) / n - 0.16 : 0.12),
              y = o.y + (o.w > o.d ? 0.12 : o.d / 2 - 0.16);
            caja(c, x, y, o.h, 0.32, 0.3, 0.12, '#3a4246');
            caja(c, x + 0.05, y + 0.16, o.h + 0.12, 0.22, 0.04, 0.2, '#20272a');
          }
        }
        if (o.cafe) {
          caja(c, o.x + 0.3, o.y + 0.08, o.h, 0.7, 0.38, 0.42, '#b9c0c3');
          for (let i = 0; i < 5; i++) caja(c, o.x + 1.4 + i * 0.5, o.y + 0.2, o.h, 0.09, 0.09, 0.1, '#ffffff');
        }
        if (o.tubos)
          for (let i = 0; i < 9; i++)
            caja(
              c,
              o.x + 0.3 + i * 0.36,
              o.y + 0.2,
              o.h,
              0.08,
              0.08,
              0.14 + ((i * 5) % 4) * 0.06,
              ['#6fc0b0', '#d98ab0', '#8fb0e0', '#e0c060'][i % 4]
            );
        if (o.vid) {
          c.globalAlpha = 0.28;
          frenteY(c, o.y + 0.05, o.x, o.h, o.w, 0.75, '#cfe8f0');
          c.globalAlpha = 1;
        }
      },
      exhib(c, o) {
        caja(c, o.x, o.y, 0, o.w, o.d, o.h, o.col);
        const g = GEN[o.gen] || PRO;
        for (let i = 0; i < 6; i++)
          for (let j = 0; j < 2; j++)
            caja(c, o.x + 0.1 + i * 0.28, o.y + 0.1 + j * 0.4, o.h, 0.22, 0.3, 0.06 + ((i + j) % 3) * 0.04, g[(i + j * 2) % g.length]);
      },
      pila(c, o) {
        if (o.tubo) {
          for (let i = 0; i < 3; i++)
            for (let j = 0; j < 3; j++) {
              const p = P(o.x + 0.2 + i * 0.35, o.y + 0.2 + j * 0.32, 0),
                r = u.s() * 0.15;
              c.fillStyle = gr(c, [p[0] - r, 0], [p[0] + r, 0], lz('#f0c94f'), lz('#a87f1f'));
              c.beginPath();
              c.roundRect(p[0] - r, p[1] - u.s() * 0.62, r * 2, u.s() * 0.66, r * 0.7);
              c.fill();
            }
          return;
        }
        caja(c, o.x, o.y, 0, o.w, o.d, 0.1, '#8a6844');
        const n = Math.round((o.h - 0.1) / 0.24);
        for (let f = 0; f < n; f++)
          for (let i = 0; i < 2; i++)
            for (let j = 0; j < 2; j++)
              caja(
                c,
                o.x + 0.03 + i * (o.w / 2 - 0.01),
                o.y + 0.03 + j * (o.d / 2 - 0.01),
                0.1 + f * 0.24,
                o.w / 2 - 0.05,
                o.d / 2 - 0.05,
                0.22,
                osc(o.col, 0.94 + ((i + j + f) % 3) * 0.05),
                o.bolsa ? 1 : 0
              );
      },
      tarima(c, o) {
        caja(c, o.x, o.y, 0, o.w, o.d, o.h, o.col);
      },
      atril(c, o) {
        caja(c, o.x + 0.16, o.y + 0.12, o.z, 0.12, 0.12, o.h - 0.2, o.col);
        caja(c, o.x, o.y, o.z + o.h - 0.2, o.w, o.d, 0.06, osc(o.col, 1.15));
        caja(c, o.x + 0.05, o.y + 0.05, o.z + o.h - 0.14, o.w - 0.1, o.d - 0.1, 0.03, '#fdfbf3');
      },
      pupi(c, o) {
        for (const [a, b] of [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1]
        ])
          caja(c, o.x + a * (o.w - 0.05), o.y + b * (o.d - 0.05), 0, 0.05, 0.05, o.h - 0.05, '#8d959a');
        caja(c, o.x, o.y, o.h - 0.05, o.w, o.d, 0.05, o.col);
        caja(c, o.x + 0.2, o.y + 0.1, o.h, 0.28, 0.22, 0.02, '#fdfbf3');
      },
      repisa(c, o) {
        caja(c, o.x, o.y, o.z, o.w, o.d, o.h, o.col);
        for (let i = 0; i < 5; i++)
          caja(c, o.x + 0.12 + i * 0.17, o.y + 0.1, o.z + o.h, 0.07, 0.07, 0.12 + (i % 3) * 0.04, PRO[(i * 3) % 10]);
      },
      maq(c, o) {
        caja(c, o.x, o.y, 0, o.w, o.d, 0.7, o.col);
        caja(c, o.x + 0.15, o.y + 0.12, 0.7, o.w * 0.5, o.d - 0.3, o.h - 0.7, osc(o.col, 0.9));
        frenteY(c, o.y + o.d + 0.004, o.x + 0.15, 0.25, 0.55, 0.3, '#22292c');
        for (let i = 0; i < 3; i++)
          frenteY(c, o.y + o.d + 0.006, o.x + 1 + i * 0.22, 0.4, 0.12, 0.12, ['#5fc06a', '#e0b040', '#d0503a'][i]);
        const p = P(o.x + o.w * 0.8, o.y + 0.5, 0.95),
          r = u.s() * 0.22,
          a = u.anda() ? u.T() * 3 : 0;
        c.strokeStyle = lz('#c9d0d3');
        c.lineWidth = u.s() * 0.06;
        c.beginPath();
        c.ellipse(p[0], p[1], r, r * 0.9, 0, 0, 7);
        for (let i = 0; i < 3; i++) {
          c.moveTo(p[0], p[1]);
          c.lineTo(p[0] + Math.cos(a + i * 2.1) * r, p[1] + Math.sin(a + i * 2.1) * r * 0.9);
        }
        c.stroke();
      }
    };
  };
  window.Edificios = { TIPO, plano, muebles };
})();
