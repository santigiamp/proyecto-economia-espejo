/* Economía Espejo · grafo de relaciones: un punto por persona, una línea por vínculo.
   Los vínculos salen del motor (Motor.todosLosVinculos); acá solo se acomodan y se dibujan. */
(function () {
  'use strict';
  const TYPES = {
    fam: 'Familia',
    ami: 'Amistad',
    tra: 'Trabajo',
    esc: 'Escuela',
    alq: 'Alquiler',
    soc: 'Dueños y socios',
    pre: 'Préstamos'
  };
  let svg,
    W,
    pick = () => {},
    pos = new Map(),
    key = '',
    drawn = '',
    ancho = 0,
    alto = 0;
  const SVG = 'http://www.w3.org/2000/svg';
  // los nuevos aparecen al lado de alguien de su casa; si no hay nadie, en la ronda que le toca al hogar
  function ubicaNuevos(personas, fresh) {
    const hogares = [...new Set(personas.map(p => p.h))];
    let semilla = 7;
    const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
    for (const persona of fresh) {
      const pariente = personas.find(q => q.h === persona.h && pos.has(q.id)),
        i = hogares.indexOf(persona.h) * 2.4,
        radio = 50 + 34 * Math.sqrt(hogares.indexOf(persona.h));
      pos.set(
        persona.id,
        pariente
          ? [pos.get(pariente.id)[0] + 20 * azar() - 10, pos.get(pariente.id)[1] + 20 * azar() - 10]
          : [Math.cos(i) * radio * 1.5, Math.sin(i) * radio]
      );
    }
  }

  // qué puntos se tiran entre sí: [uno, otro, rigidez, largo en reposo]
  function resortesDe(lazos, personas) {
    const indiceDe = new Map(personas.map((p, i) => [p.id, i]));
    return lazos
      .filter(l => l[2] === 'fam' || l[2] === 'ami' || l[2] === 'tra')
      .map(lazo => [
        indiceDe.get(lazo[0]),
        indiceDe.get(lazo[1]),
        lazo[2] === 'fam'
          ? personas[indiceDe.get(lazo[0])].h === personas[indiceDe.get(lazo[1])].h
            ? 0.16
            : 0.02
          : lazo[2] === 'ami'
            ? 0.02
            : 0.004,
        lazo[2] === 'fam' ? 34 : 80
      ]);
  }

  // todos se empujan
  function repele({ x, y, fuerzaX, fuerzaY }) {
    const total = x.length;
    for (let i = 0; i < total; i++)
      for (let j = i + 1; j < total; j++) {
        const difX = x[i] - x[j] || 0.1,
          difY = y[i] - y[j] || 0.1,
          distancia2 = difX * difX + difY * difY + 1,
          empuje = 900 / distancia2 + (distancia2 < 900 ? 1.2 : 0);
        fuerzaX[i] += (difX * empuje) / 8;
        fuerzaY[i] += (difY * empuje) / 8;
        fuerzaX[j] -= (difX * empuje) / 8;
        fuerzaY[j] -= (difY * empuje) / 8;
      }
  }

  function tiraDeLosResortes({ x, y, fuerzaX, fuerzaY }, resortes) {
    for (const [uno, otro, rigidez, reposo] of resortes) {
      const difX = x[otro] - x[uno],
        difY = y[otro] - y[uno],
        distancia = Math.hypot(difX, difY) || 1,
        tiron = ((distancia - reposo) * rigidez) / distancia;
      fuerzaX[uno] += difX * tiron;
      fuerzaY[uno] += difY * tiron;
      fuerzaX[otro] -= difX * tiron;
      fuerzaY[otro] -= difY * tiron;
    }
  }

  // cada punto se mueve hasta el tope de esta vuelta, atraído además hacia el centro
  function muevePuntos({ x, y, fuerzaX, fuerzaY }, tope) {
    const total = x.length,
      asp = ancho / alto;
    for (let i = 0; i < total; i++) {
      fuerzaX[i] -= x[i] * 0.012;
      fuerzaY[i] -= y[i] * 0.012 * asp;
      const fuerza = Math.hypot(fuerzaX[i], fuerzaY[i]) || 1,
        freno = Math.min(fuerza, tope) / fuerza;
      x[i] += fuerzaX[i] * freno;
      y[i] += fuerzaY[i] * freno;
    }
  }

  function settle(lazos) {
    // las personas que comparten hogar o amistad quedan cerca; el resto se repele
    const personas = W.p,
      total = personas.length,
      fresh = personas.filter(p => !pos.has(p.id));
    for (const id of [...pos.keys()]) if (!personas.some(p => p.id === id)) pos.delete(id);
    if (!fresh.length && key === size()) return;
    const all = fresh.length > total / 2;
    ubicaNuevos(personas, fresh);
    key = size();
    const x = personas.map(p => pos.get(p.id)[0]),
      y = personas.map(p => pos.get(p.id)[1]),
      resortes = resortesDe(lazos, personas);
    for (let vuelta = 0, vueltas = all ? 320 : 60; vuelta < vueltas; vuelta++) {
      const tope = 14 * (1 - vuelta / vueltas) + 0.6,
        puntos = { x, y, fuerzaX: new Float64Array(total), fuerzaY: new Float64Array(total) };
      repele(puntos);
      tiraDeLosResortes(puntos, resortes);
      muevePuntos(puntos, tope);
    }
    personas.forEach((p, i) => pos.set(p.id, [x[i], y[i]]));
  }
  const size = () => W.seed + '_' + W.border + '_' + (ancho / alto).toFixed(1);
  function screen() {
    // encaja el dibujo en el espacio disponible
    const puntos = [...pos.values()],
      desdeX = Math.min(...puntos.map(p => p[0])),
      hastaX = Math.max(...puntos.map(p => p[0])),
      desdeY = Math.min(...puntos.map(p => p[1])),
      hastaY = Math.max(...puntos.map(p => p[1])),
      margenX = 34,
      margenArriba = 30,
      margenAbajo = 34;
    return id => {
      const punto = pos.get(id);
      return [
        margenX + ((punto[0] - desdeX) / (hastaX - desdeX || 1)) * (ancho - 2 * margenX),
        margenArriba + ((punto[1] - desdeY) / (hastaY - desdeY || 1)) * (alto - margenArriba - margenAbajo)
      ];
    };
  }
  // una curva por lazo; si dos personas tienen varios, se abren para que se vean todos
  function trazosDe(dibujados, enPantalla) {
    const trazos = {},
      multi = {};
    for (const [uno, otro, tipo] of dibujados) {
      const [x, y] = enPantalla(uno),
        [otroX, otroY] = enPantalla(otro),
        par = uno < otro ? uno + '_' + otro : otro + '_' + uno,
        cuantos = (multi[par] = (multi[par] || 0) + 1),
        curva = cuantos > 1 ? (cuantos % 2 ? 1 : -1) * 9 * (cuantos >> 1) : 0,
        largo = Math.hypot(otroX - x, otroY - y) || 1;
      const medioX = (x + otroX) / 2 - ((otroY - y) / largo) * curva,
        medioY = (y + otroY) / 2 + ((otroX - x) / largo) * curva;
      (trazos[tipo] = trazos[tipo] || []).push(
        `M${x.toFixed(1)} ${y.toFixed(1)}Q${medioX.toFixed(1)} ${medioY.toFixed(1)} ${otroX.toFixed(1)} ${otroY.toFixed(1)}`
      );
    }
    return trazos;
  }

  // los nombres que entran sin pisarse: primero el elegido, el protagonista, los cercanos y los más grandes
  function cartelesDe(sel, mine, near, enPantalla) {
    const used = [],
      lab = [],
      personas = W.p
        .slice()
        .sort(
          (uno, otro) =>
            (otro.id === sel) - (uno.id === sel) || !!otro.fijo - !!uno.fijo || near.has(otro.id) - near.has(uno.id) || otro.age - uno.age
        );
    for (const persona of personas) {
      if (mine && !near.has(persona.id) && persona.id !== sel) continue;
      const [x, y] = enPantalla(persona.id),
        letra = persona.id === sel || persona.fijo ? 9 : 7,
        cartel = [x - (persona.n.length * letra) / 2, y + 8, persona.n.length * letra, 15];
      if (
        used.some(
          puesto =>
            cartel[0] < puesto[0] + puesto[2] &&
            cartel[0] + cartel[2] > puesto[0] &&
            cartel[1] < puesto[1] + puesto[3] &&
            cartel[1] + cartel[3] > puesto[1]
        )
      )
        continue;
      used.push(cartel);
      lab.push(
        `<text x="${x.toFixed(1)}" y="${(y + 20).toFixed(1)}" class="${persona.id === sel ? 'on' : persona.fijo ? 'fij' : ''}">${persona.n}</text>`
      );
    }
    return lab;
  }

  function lineasSvg(trazos, mine) {
    return Object.keys(TYPES)
      .filter(t => trazos[t])
      .map(tipo => {
        const clase = mine ? 'me' : tipo === 'tra' || tipo === 'esc' || tipo === 'soc' ? 'fi' : '';
        return `<path d="${trazos[tipo].join('')}" style="stroke:var(--v-${tipo})" class="${clase}"/>`;
      })
      .join('');
  }

  function circulosSvg(sel, mine, near, enPantalla) {
    return W.p
      .map(persona => {
        const [x, y] = enPantalla(persona.id);
        const radio = persona.id === sel ? 9 : persona.fijo ? 8.5 : persona.age < 18 ? 4.5 : 6.5,
          clase = persona.id === sel ? 'on' : mine && !near.has(persona.id) ? 'off' : '',
          titulo = `<title>${persona.n} ${persona.ap}, ${persona.age}</title>`;
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${radio}" data-id="${persona.id}" class="${clase}${persona.fijo ? ' fij' : ''}">${titulo}</circle>`;
      })
      .join('');
  }

  function show(world, sel, prendidos) {
    W = world;
    const caja = svg.parentElement.getBoundingClientRect();
    if (!caja.width) return;
    ancho = caja.width;
    alto = caja.height;
    const lazos = Motor.todosLosVinculos(W);
    settle(lazos);
    const enPantalla = screen(),
      mine = sel && lazos.filter(l => l[0] === sel || l[1] === sel),
      near = new Set(mine ? mine.flatMap(l => [l[0], l[1]]) : []),
      dibujados = mine || lazos.filter(l => prendidos.has(l[2]));
    const sig = [sel, [...prendidos], ancho, alto, W.p.map(p => p.id + p.h).join(), dibujados.map(l => l.slice(0, 3).join('')).join()].join(
      '|'
    );
    if (sig === drawn) return;
    drawn = sig;
    const trazos = trazosDe(dibujados, enPantalla),
      lab = cartelesDe(sel, mine, near, enPantalla);
    svg.setAttribute('viewBox', `0 0 ${ancho} ${alto}`);
    svg.innerHTML = lineasSvg(trazos, mine) + circulosSvg(sel, mine, near, enPantalla) + lab.join('');
  }
  function nearest(evento) {
    const caja = svg.getBoundingClientRect(),
      enPantalla = screen();
    let elegida = null,
      mejor = 22;
    for (const persona of W.p) {
      const [x, y] = enPantalla(persona.id),
        distancia = Math.hypot(x - evento.clientX + caja.left, y - evento.clientY + caja.top);
      if (distancia < mejor) {
        mejor = distancia;
        elegida = persona.id;
      }
    }
    return elegida;
  }
  window.Vinculos = {
    TYPES,
    show,
    init(elemento, alElegir) {
      svg = elemento;
      pick = alElegir;
      elemento.setAttribute('xmlns', SVG);
      elemento.addEventListener('click', e => {
        if (W) pick(nearest(e));
      });
    },
    reset() {
      pos = new Map();
      drawn = '';
    }
  };
})();
