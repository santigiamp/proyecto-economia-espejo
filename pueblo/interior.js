/* Economía Espejo · interior: una casa por dentro.
   La casa se arma con lo que el motor sabe de esa familia: cuántos son, qué heladera o computadora tienen, qué hay en la despensa y quién está ahora.
   toca(p) dice qué hace cada persona a esta hora; lo usan esta escena y la ficha, para que digan lo mismo. */
(() => {
  const figuras = window.Figuras,
    seno = Math.sin,
    MEDIA_VUELTA = Math.PI;
  let W = null,
    casa = null,
    avisos = {},
    reloj = 0,
    planta = null,
    gente = new Map(),
    luzDe = {},
    trajo = {};
  const MACETA = 0.32; // cuánto mide de lado
  const sorteoFijo = (primero, segundo = 0) => {
    const x = seno(primero * 127.1 + segundo * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };

  // ───── qué hace cada quien a esta hora ─────
  const edificios = window.Edificios,
    tipoL = id => (W && W.sed && W.sed[id] && !W.sedc[id] ? window.Motor.rubro(W.sed[id]) : id),
    esEd = id =>
      !!edificios.TIPO[tipoL(id)] && !!window.Pueblo.PLACES[id] && !(W && ((W.a[id] && W.a[id].nunca) || window.Motor.sinLugar(W, id))),
    /* a un lugar que este pueblo no tiene no se entra */ tiene = id =>
      ((id = (W && W.a[id] && W.a[id].lug) || id), !!id) && (esEd(id) || !!(W && W.a[id] && W.a[id].k === 'hogar' && W.a[id].np))
        ? id
        : null,
    quienes = () => (esEd(casa) ? window.Pueblo.en(casa) : vecinos(casa)),
    adentroDe = () => (esEd(casa) ? window.Pueblo.en(casa) : window.Pueblo.dentro(casa)); // en un edificio, los que están ahí a esta hora
  const trabaja = persona => persona.job && window.Motor.puesto(W, persona) === casa,
    hacer = morador => {
      if (!esEd(casa)) return toca(morador.p);
      const trabajaAhi = trabaja(morador.p);
      return { k: trabajaAhi ? 'trab' : 'vis', t: (morador.st && morador.st.t) || (trabajaAhi ? 'Trabajando' : 'Recién llega') };
    };
  const vecinos = casaId => W.p.filter(p => p.h === casaId),
    desfase = persona => ((persona.id * 7) % 17) * 0.035;
  const hace = (que, dice) => ({ k: que, t: dice });

  // en cada casa cocina y lava un adulto distinto cada día
  function cocineroDe(casaId) {
    const adultos = vecinos(casaId).filter(q => q.age > 17 && !q.away && !q.sick);
    return adultos.length ? adultos[(W.day + casaId.charCodeAt(casaId.length - 1)) % adultos.length] : null;
  }

  // lo que se hace a una hora fija; si a esta hora no toca nada de eso, no devuelve nada
  function haceDeRutina(persona, hora, libre, coc) {
    const atraso = desfase(persona),
      edad = persona.age;
    if (persona.sick) return hora > 12.8 && hora < 13.4 ? hace('comer', 'Almorzando') : hace('cama', 'En cama, con un problema de salud');
    const arriba = (edad < 3 ? 7 : edad < 13 ? 6.7 : edad > 64 ? 6.2 : 6.35) + atraso + (libre ? 1.4 : 0),
      noche = (edad < 3 ? 20 : edad < 13 ? 21.8 : edad < 18 ? 22.8 : 22.9) + atraso * 1.6;
    if (hora < arriba || hora > noche) return hace('cama', 'Durmiendo');
    if (edad < 3) return hora > 13.5 && hora < 15.5 ? hace('cama', 'Durmiendo la siesta') : hace('jugar', 'Jugando');
    if (hora < arriba + 0.22) return hace('bano', 'Lavándose los dientes');
    if (hora < arriba + 0.75) return hace('comer', 'Desayunando');
    if (hora > 12 && hora < 12.8 && coc) return hace('cocina', 'Cocinando el almuerzo');
    if (hora > 12.8 && hora < 13.5) return hace('comer', 'Almorzando');
    if (hora > 13.5 && hora < 13.9 && coc) return hace('lava', 'Lavando los platos');
    if (edad > 64 && hora > 14 && hora < 15.4) return hace('cama', 'Durmiendo la siesta');
    if (hora > 19.9 && hora < 20.8 && coc) return hace('cocina', 'Cocinando la cena');
    if (hora > 20.8 && hora < 21.6) return hace('comer', 'Cenando');
    if (hora > 21.6 && hora < 22 && coc) return hace('lava', 'Lavando los platos');
    if (hora > noche - 0.25) return hace('bano', 'Lavándose los dientes');
  }

  // entre qué puede elegir a ratos libres, según la edad
  function opcionesPorEdad(edad, compu, fecha) {
    return edad < 13
      ? [
          hace('jugar', 'Jugando'),
          hace('tele', 'Mirando la tele'),
          hace('jugar', 'Jugando'),
          fecha.rec ? hace('leer', 'Leyendo') : hace('estudia', 'Haciendo la tarea')
        ]
      : edad < 18
        ? [
            compu ? hace('compu', 'Con la computadora') : hace('leer', 'Leyendo'),
            hace('tele', 'Mirando la tele'),
            fecha.rec ? hace('leer', 'Leyendo') : hace('estudia', 'Estudiando')
          ]
        : [
            hace('tele', 'Mirando la tele'),
            hace('mate', 'Tomando mate'),
            hace('limpia', 'Barriendo'),
            hace('leer', 'Leyendo'),
            compu ? hace('compu', 'Con la computadora') : hace('mate', 'Tomando mate'),
            hace('ordena', 'Ordenando la despensa')
          ];
  }

  // hay gustos que solo van a ciertas horas
  function seHaceAEstaHora(gusto, hora, coc) {
    if (gusto === 'siesta') return hora > 13.4 && hora < 16;
    if (gusto === 'riega') return hora > 7 && hora < 20.5;
    if (gusto === 'postre') return !coc && hora > 9 && hora < 19.5;
    return true;
  }

  function actividadDeGusto(gusto, dice, compu) {
    if (gusto === 'siesta') return hace('cama', dice);
    if (gusto === 'postre') return hace('cocina', dice);
    if (gusto === 'lee') return hace('leer', dice);
    if (gusto === 'series') return hace('tele', dice);
    if (gusto === 'juegos') return hace(compu ? 'compu' : 'tele', dice);
    if (gusto === 'mates') return hace('mate', dice);
    return hace(gusto, dice);
  }

  function toca(persona, hora = window.Pueblo.hora) {
    const fecha = window.Motor.calW(W, Math.max(1, W.day)),
      cuenta = W.a[persona.h],
      edad = persona.age,
      coc = cocineroDe(persona.h) === persona,
      fijo = haceDeRutina(persona, hora, !fecha.hab, coc);
    if (fijo) return fijo;
    const z = sorteoFijo(persona.id * 3.7 + W.day * 1.3, Math.floor((hora + desfase(persona)) / 1.6)),
      compu = cuenta.dur.compu,
      opciones = opcionesPorEdad(edad, compu, fecha);
    const gustos = window.Motor.ratosDe(W, persona)
      .filter(([gusto]) => seHaceAEstaHora(gusto, hora, coc))
      .map(([gusto, dice]) => actividadDeGusto(gusto, dice, compu));
    if (edad > 5 && Object.values(window.Motor.lleva(W, persona)).includes('internet') && cuenta.net)
      opciones.push(hace('celu', 'Con el celular'));
    opciones.push(...gustos, ...(edad < 13 ? [] : gustos), ...(edad < 18 ? [] : gustos)); // lo que le gusta y lo que dijo que hace pesa más que el resto
    return opciones[Math.floor(z * opciones.length * 0.999)];
  }

  const oyen = casaId => vecinos(casaId).some(p => window.Motor.ratosDe(W, p).some(([k]) => k === 'musica' || k === 'baila')); // en qué casa hay parlante
  const COLORES_DE_FRAZADA = ['#b9553f', '#3f7391', '#6d8f58', '#8b6aa3', '#c99a3f'];

  // quién duerme con quién: las parejas juntas, los demás por edad parecida y los bebés con los primeros
  function repartePorCuartos(familia, niv) {
    const cab = niv ? 2 : 3,
      par = [],
      solos = [],
      beb = [],
      visto = new Set();
    for (const persona of familia) {
      if (visto.has(persona.id)) continue;
      const pareja = persona.par !== undefined && familia.find(q => q.id === persona.par);
      if (pareja) {
        par.push([persona, pareja]);
        visto.add(persona.id);
        visto.add(pareja.id);
      } else if (persona.age < 3) beb.push(persona);
      else solos.push(persona);
    }
    solos.sort((x, y) => y.age - x.age);
    const cuartos = par.map(p => ({ par: p, solo: [] }));
    for (const persona of solos) {
      let cuarto = cuartos.find(c => !c.par && c.solo.length < cab && Math.abs(c.solo[0].age - persona.age) < 25);
      if (!cuarto) {
        if (cuartos.length < (niv ? 3 : 2)) {
          cuarto = { solo: [] };
          cuartos.push(cuarto);
        } else cuarto = cuartos.filter(c => !c.par).sort((x, y) => x.solo.length - y.solo.length)[0] || cuartos[0];
      }
      cuarto.solo.push(persona);
    }
    if (!cuartos.length) cuartos.push({ solo: [] });
    if (beb.length) cuartos[0].cuna = beb;
    return cuartos;
  }

  function medidasDeCasa(cuartos, niv) {
    const medianera = niv === 2 ? 3.9 : niv ? 3.5 : 3.1,
      fondo = niv === 2 ? 8.9 : niv ? 7.9 : 7.5,
      anchoBaño = niv === 2 ? 2.5 : 2.1,
      anchos = cuartos.map(cuarto =>
        Math.max(niv === 2 ? 3.7 : niv ? 3.1 : 2.6, (cuarto.par ? 2.75 : 0) + cuarto.solo.length * 1.5 + (cuarto.cuna ? 1.1 : 0) + 0.4)
      );
    let ancho = anchoBaño + anchos.reduce((x, y) => x + y, 0);
    const min = niv === 2 ? 9.4 : niv ? 7.9 : 7;
    if (ancho < min) {
      anchos[0] += min - ancho;
      ancho = min;
    }
    return { medianera, fondo, anchoBaño, anchos, ancho };
  }

  // los dormitorios, uno al lado del otro; devuelve hasta dónde llegan
  function armaDormitorios(obra, cuartos, anchos) {
    const { niv, mad, medianera, familia, salas, mur, cama, ponMueble } = obra;
    let x = 0;
    cuartos.forEach((cuarto, i) => {
      const hastaX = x + anchos[i],
        sala = i;
      salas.push({ x0: x, y0: 0, x1: hastaX, y1: medianera, t: 'cuarto' });
      let desde = x + 0.18;
      if (cuarto.par) {
        const color = COLORES_DE_FRAZADA[(familia[0].id + i) % 5];
        ponMueble('cama', desde + 0.5, 0.12, 0, 1.55, 2.05, 0.42, '#f1ede4', { r: sala, mad, frazada: color, doble: 1 });
        ponMueble('resp', desde + 0.5, 0.03, 0, 1.55, 0.09, 0.95, mad, { r: sala });
        ponMueble('mesita', desde + 2.12, 0.1, 0, 0.4, 0.4, 0.5, mad, { r: sala, vel: 1 });
        cuarto.par.forEach(
          (persona, j) => (cama[persona.id] = { x: desde + 0.88 + j * 0.78, y: 0.42, ap: [j ? desde + 2.34 : desde + 0.2, 1.2], r: sala })
        );
        desde += 2.75;
      }
      cuarto.solo.forEach((persona, j) => {
        const chico = persona.age < 13,
          color = COLORES_DE_FRAZADA[(persona.id + j) % 5];
        ponMueble('cama', desde + 0.1, 0.12, 0, 0.9, 1.95, 0.4, '#f1ede4', { r: sala, mad, frazada: color });
        ponMueble('resp', desde + 0.1, 0.03, 0, 0.9, 0.09, 0.8, chico && niv ? '#d9d2c2' : mad, { r: sala });
        cama[persona.id] = { x: desde + 0.55, y: 0.4, ap: [desde + 1.28, 1.3], r: sala };
        desde += 1.5;
      });
      if (cuarto.cuna)
        cuarto.cuna.forEach((bebe, j) => {
          ponMueble('cuna', hastaX - 0.85, 0.15 + j * 1.2, 0, 0.65, 1.05, 0.75, '#f3efe4', { r: sala });
          cama[bebe.id] = { x: hastaX - 0.52, y: 0.4 + j * 1.2, z: 0.38, ap: [hastaX - 1.1, 0.8 + j * 1.2], r: sala, cuna: 1 };
        });
      else if (niv && hastaX - desde > 0.62)
        ponMueble('ropero', hastaX - Math.min(1.1, hastaX - desde), 0.05, 0, Math.min(1.05, hastaX - desde - 0.05), 0.55, 2, mad, {
          r: sala
        });
      mur.push([hastaX, 0, hastaX, medianera]);
      x = hastaX;
    });
    return x;
  }

  function armaBaño(obra, x, anchoBaño, salaBaño) {
    const { niv, ancho, medianera, salas, puestos, ponMueble } = obra,
      blan = '#ece8de';
    salas.push({ x0: x, y0: 0, x1: ancho, y1: medianera, t: 'bano' });
    ponMueble('pileta', x + 0.15, 0.06, 0, 0.6, 0.45, 0.82, blan, { r: salaBaño, esp: 1 });
    ponMueble('inodoro', x + anchoBaño - 0.6, 0.1, 0, 0.4, 0.62, 0.42, '#f6f5f1', { r: salaBaño });
    ponMueble('ducha', x + 0.08, medianera - 1.15, 0, 0.95, 0.95, niv ? 1.9 : 0.12, '#bcd8df', { r: salaBaño, vid: niv });
    puestos.bano.push({ x: x + 0.45, y: 0.95, th: -MEDIA_VUELTA / 2, k: 'dientes', r: salaBaño });
  }

  // cocina contra la pared izquierda
  function armaCocina(obra) {
    const { niv, mad, cuenta, casaId, medianera, fondo, puestos, ponMueble, salaCocina } = obra;
    let y = medianera + 0.12;
    const mes = niv === 2 ? '#e9e6e0' : niv ? '#d8cdb8' : '#b9b2a4';
    if (cuenta.dur.hela) {
      ponMueble('heladera', 0.05, y, 0, 0.66, 0.68, 1.72, niv === 2 ? '#c4cacd' : '#eef0ef', { r: salaCocina });
      y += 0.73;
    }
    ponMueble('bacha', 0.05, y, 0, 0.6, 0.95, 0.88, mes, { r: salaCocina, mad });
    puestos.lava.push({ x: 1, y: y + 0.47, th: MEDIA_VUELTA, k: 'cocina', r: salaCocina });
    y += 0.95;
    ponMueble('horno', 0.05, y, 0, 0.6, 0.62, 0.88, niv === 2 ? '#5d6569' : '#e4e4e0', { r: salaCocina });
    puestos.cocina.push({ x: 1, y: y + 0.31, th: MEDIA_VUELTA, k: 'cocina', r: salaCocina });
    y += 0.67;
    if (cuenta.sin) {
      ponMueble('garrafa', 0.72, y - 0.34, 0, 0.32, 0.32, 0.55, '#d9b13b', { r: salaCocina });
    }
    const alacenaY = Math.max(y + 0.02, fondo - 1.35);
    ponMueble('alacena', 0.05, Math.min(alacenaY, fondo - 1.28), 0, 0.42, 1.25, 1.75, mad, { r: salaCocina, casa: casaId });
    puestos.ordena.push({ x: 0.85, y: alacenaY + 0.62, th: MEDIA_VUELTA, k: 'cocina', r: salaCocina });
    puestos.limpia.push({ x: 1.7, y: medianera + 1.2, th: MEDIA_VUELTA / 2, k: 'barre', r: salaCocina });
  }

  // las puertas primero; los muebles del estar van donde no tapan ninguna
  function huecosSinPuerta(puertas, anchoCocina) {
    const huecos = [];
    let desde = anchoCocina + 0.2;
    for (const [marcoDesde, marcoHasta] of puertas) {
      if (marcoDesde - desde > 0.5) huecos.push([desde, marcoDesde]);
      desde = Math.max(desde, marcoHasta);
    }
    return huecos;
  }

  function armaSofa(obra, huecoSofa) {
    const { niv, mad, medianera, anchoCocina, piezas, puestos, ponMueble, salaEstar } = obra,
      tel = ['#7f8f86', '#8d5f4b', '#c9c2b4'][niv],
      dsf = Math.max(0.7, Math.min(2.2, huecoSofa[1] - huecoSofa[0] - 0.5)),
      sofaX = huecoSofa[0] + 0.28;
    ponMueble('asiento', sofaX, medianera + 0.2, 0, dsf, 0.82, 0.42, tel, { r: salaEstar, bl: 1 });
    ponMueble('respaldo', sofaX, medianera + 0.08, 0, dsf, 0.2, 0.86, tel, { r: salaEstar, bl: 1 });
    ponMueble('brazo', sofaX - 0.16, medianera + 0.08, 0, 0.17, 0.92, 0.62, tel, { r: salaEstar, bl: 1 });
    ponMueble('brazo', sofaX + dsf, medianera + 0.08, 0, 0.17, 0.92, 0.62, tel, { r: salaEstar, bl: 1 });
    const asientos = Math.max(1, Math.floor(dsf / 0.62));
    for (let i = 0; i < asientos; i++) {
      const asientoX = sofaX + (dsf * (i + 0.5)) / asientos;
      puestos.sofa.push({
        x: asientoX,
        y: medianera + 0.58,
        th: MEDIA_VUELTA / 2,
        k: 'sienta',
        r: salaEstar,
        z: -0.02,
        giro: 0.75,
        ap: [asientoX, medianera + 1.24]
      });
    }
    ponMueble('mesatv', anchoCocina + 0.1, medianera + 1.6, 0, 0.4, 1.25, 0.45, mad, { r: salaEstar });
    ponMueble('tele', anchoCocina + 0.24, medianera + 1.73, 0.5, 0.07, 0.98, 0.6, '#16191b', { r: salaEstar, paso: 1 });
    piezas.push({
      n: 'alfombra',
      x: anchoCocina + 0.85,
      y: medianera + 1.5,
      z: 0,
      w: 1.7,
      d: 1.35,
      h: 0.012,
      col: ['#9a8f7c', '#b5654a', '#d8d0c0'][niv],
      r: salaEstar,
      piso: 1
    });
  }

  // la mesa, con una silla para cada uno; devuelve dónde quedó
  function armaMesa(obra) {
    const { mad, casaId, familia, ancho, medianera, piezas, bloqueos, puestos, ponMueble, salaEstar } = obra,
      sillas = Math.max(2, Math.min(8, familia.length)),
      lado = Math.ceil(sillas / 2),
      anchoMesa = Math.max(1.2, lado * 0.8);
    const mesaX = ancho - anchoMesa - 0.6,
      mesaY = medianera + 2.1;
    ponMueble('mesa', mesaX, mesaY, 0.7, anchoMesa, 0.85, 0.05, mad, { r: salaEstar, casa: casaId });
    bloqueos.push([mesaX, mesaY, mesaX + anchoMesa, mesaY + 0.85]);
    for (const [i, j] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1]
    ])
      ponMueble('pata', mesaX + 0.05 + i * (anchoMesa - 0.16), mesaY + 0.05 + j * 0.7, 0, 0.06, 0.06, 0.7, mad, { r: salaEstar });
    for (let i = 0; i < sillas; i++) {
      const cabecera = i % 2,
        sillaX = mesaX + (anchoMesa * ((i >> 1) + 0.5)) / lado,
        sentido = cabecera ? 1 : -1,
        sillaY = cabecera ? mesaY + 0.72 : mesaY - 0.27;
      ponMueble('silla', sillaX - 0.2, sillaY, 0, 0.4, 0.4, 0.44, mad, { r: salaEstar, f: cabecera, patas: 1, y0: sillaY, u: sentido });
      const silla = piezas.at(-1);
      ponMueble('dorso', sillaX - 0.2, cabecera ? mesaY + 1.09 : mesaY - 0.3, 0.44, 0.4, 0.04, 0.45, mad, {
        r: salaEstar,
        y0: cabecera ? mesaY + 1.09 : mesaY - 0.3,
        u: sentido
      });
      silla.par = piezas.at(-1);
      puestos.silla.push({
        x: sillaX,
        y: cabecera ? mesaY + 0.95 : mesaY - 0.1,
        th: cabecera ? -MEDIA_VUELTA / 2 : MEDIA_VUELTA / 2,
        k: 'sienta',
        r: salaEstar,
        silla,
        ap: [sillaX + 0.4, cabecera ? mesaY + 1.72 : mesaY - 0.87],
        via: [
          [sillaX + 0.4, cabecera ? mesaY + 1.06 : mesaY - 0.21],
          [sillaX, cabecera ? mesaY + 1.06 : mesaY - 0.21]
        ]
      });
    }
    return { mesaX, mesaY };
  }

  // dónde juegan, la computadora, la biblioteca y por dónde se barre
  function armaRincones(obra, { mesaX, mesaY }) {
    const { niv, mad, cuenta, medianera, fondo, anchoCocina, puestos, ponMueble, salaEstar } = obra;
    for (let i = 0; i < 4; i++) {
      const juegoX = anchoCocina + 1.1 + (i % 2) * 0.8,
        juegoY = medianera + 1.75 + (i >> 1) * 0.75;
      if (juegoX < mesaX - 0.3)
        puestos.juega.push({ x: juegoX, y: juegoY, th: [0, MEDIA_VUELTA / 2, MEDIA_VUELTA, MEDIA_VUELTA / 2][i], k: 'piso', r: salaEstar });
    }
    if (cuenta.dur.compu) {
      const escritorioX = anchoCocina + 0.75;
      ponMueble('escri', escritorioX, fondo - 0.65, 0, 1.2, 0.55, 0.74, mad, { r: salaEstar, pc: 1 });
      ponMueble('silla', escritorioX + 0.4, fondo - 1.15, 0, 0.42, 0.42, 0.45, '#3a4246', { r: salaEstar, patas: 1 });
      puestos.compu.push({
        x: escritorioX + 0.6,
        y: fondo - 0.92,
        th: MEDIA_VUELTA / 2,
        k: 'teclea',
        r: salaEstar,
        ap: [escritorioX + 0.1, fondo - 1]
      });
    }
    if (niv === 2) ponMueble('biblio', anchoCocina + 0.08, medianera + 3.05, 0, 0.35, 1.15, 1.5, mad, { r: salaEstar });
    puestos.limpia.push(
      { x: anchoCocina + 1.3, y: medianera + 3.2, th: 0, k: 'barre', r: salaEstar },
      { x: mesaX - 0.55, y: mesaY + 0.4, th: MEDIA_VUELTA, k: 'barre', r: salaEstar }
    );
  }

  const pisaAlgo = (bloqueos, desdeX, desdeY, hastaX, hastaY) =>
    bloqueos.some(b => desdeX < b[2] && hastaX > b[0] && desdeY < b[3] && hastaY > b[1]);

  // si, con lo último que se puso, se sigue llegando a todo
  function cabeTodo({ ancho, fondo, medianera, bloqueos, mur, puertas, puestos, cama, entrada }) {
    return llega(
      { An: ancho, D: fondo, yi: medianera, bl: bloqueos, mur, puertas },
      entrada,
      [...Object.values(puestos).flat(), ...Object.values(cama)].map(z => z.ap || [z.x, z.y])
    );
  }

  function sacaElUltimo({ piezas, bloqueos }) {
    piezas.pop();
    bloqueos.pop();
  }

  function ponParlante(obra) {
    const { casaId, ancho, fondo, medianera, anchoCocina, bloqueos, ponMueble, salaCocina, salaEstar } = obra;
    if (oyen(casaId))
      for (const [x, y] of [
        [anchoCocina + 0.12, medianera + 1.29],
        [anchoCocina + 0.1, fondo - 0.4],
        [ancho - 0.36, fondo - 0.4],
        [ancho - 0.36, medianera + 2.9],
        [0.08, fondo - 0.34]
      ]) {
        if (pisaAlgo(bloqueos, x, y, x + 0.26, y + 0.24)) continue;
        ponMueble('parlante', x, y, 0, 0.26, 0.24, 0.52, '#2b2f33', { r: x < anchoCocina ? salaCocina : salaEstar });
        if (cabeTodo(obra)) break;
        sacaElUltimo(obra);
      }
  }

  // contra qué paredes se prueban las macetas, en orden de preferencia
  function rinconesParaMacetas(obra, huecos, huecoSofa, mesaX, cuartos) {
    const { ancho, fondo, medianera, anchoCocina, salas } = obra;
    const otroHueco = huecos.find(q => q !== huecoSofa && q[1] - q[0] > 0.6),
      pasos = (desde, hasta) => Array.from({ length: Math.max(0, Math.floor((hasta - desde) / 0.4)) }, (_, i) => desde + i * 0.4),
      rincones = [
        ...(otroHueco ? [[otroHueco[0] + 0.15, medianera + 0.12]] : []),
        [ancho - 0.45, medianera + 1.2],
        [ancho - 0.42, fondo - 0.42],
        [anchoCocina + 0.1, fondo - 0.42],
        [ancho - 0.45, medianera + 2.9],
        [ancho - 0.45, medianera + 0.75],
        [mesaX - 0.5, fondo - 0.42],
        [anchoCocina + 2.1, fondo - 0.42],
        [anchoCocina - 0.5, fondo - 0.42],
        ...pasos(anchoCocina + 0.1, ancho - 0.4).map(x => [x, fondo - 0.42]),
        ...pasos(medianera + 0.3, fondo - 0.4).map(y => [ancho - 0.42, y]),
        ...pasos(medianera + 0.3, fondo - 0.4).map(y => [anchoCocina + 0.1, y]),
        ...cuartos.map((_, i) => [salas[i].x0 + 0.16, medianera - 0.5]),
        ...cuartos.map((_, i) => [salas[i].x0 + 0.16, medianera - 0.95])
      ];
    return rincones;
  }

  // desde dónde se riega una maceta puesta ahí, o nada si ahí no puede ir
  function lugarParaRegar(obra, ocupados, macetaX, macetaY) {
    const { ancho, fondo, medianera, bloqueos, puertas, salas, entrada } = obra,
      centroX = macetaX + MACETA / 2,
      centroY = macetaY + MACETA / 2,
      cualSala = salas.findIndex(r => centroX > r.x0 && centroX < r.x1 && centroY > r.y0 && centroY < r.y1);
    if (
      cualSala < 0 ||
      macetaX < 0.02 ||
      macetaX + MACETA > ancho - 0.02 ||
      macetaY + MACETA > fondo - 0.02 ||
      pisaAlgo(bloqueos, macetaX - 0.05, macetaY - 0.05, macetaX + MACETA + 0.05, macetaY + MACETA + 0.05) ||
      Math.hypot(centroX - entrada[0], centroY - entrada[1]) < 0.95 ||
      puertas.some(([desde, hasta]) => centroX > desde - 0.3 && centroX < hasta + 0.3 && Math.abs(centroY - medianera) < 0.95) ||
      ocupados.some(z => [[z.x, z.y], z.ap, ...(z.via || [])].some(q => q && Math.hypot(q[0] - centroX, q[1] - centroY) < 0.48))
    )
      return null;
    const riego = [
      [0, 0.62],
      [-0.62, 0],
      [0.62, 0],
      [0, -0.62]
    ]
      .map(([u, v]) => [centroX + u, centroY + v, Math.atan2(-v, -u)])
      .find(
        ([riegoX, riegoY]) =>
          riegoX > 0.3 &&
          riegoY > 0.3 &&
          riegoX < ancho - 0.3 &&
          riegoY < fondo - 0.25 &&
          salas.findIndex(r => riegoX > r.x0 && riegoX < r.x1 && riegoY > r.y0 && riegoY < r.y1) === cualSala &&
          !pisaAlgo(bloqueos, riegoX - 0.2, riegoY - 0.2, riegoX + 0.2, riegoY + 0.2)
      );
    return riego && { riego, cualSala };
  }

  // las plantas: tantas como tiene la casa, contra una pared, donde no tapan una puerta ni el paso
  function ponMacetas(obra, rincones, ocupados) {
    const { casaId, familia, puestos, ponMueble } = obra;
    let falta = window.Motor.macetas(W, casaId);
    if (oyen(casaId)) ponParlante(obra);
    for (const [macetaX, macetaY] of rincones) {
      if (!falta) break;
      const lugar = lugarParaRegar(obra, ocupados, macetaX, macetaY);
      if (!lugar) continue;
      const { riego, cualSala } = lugar;
      ponMueble(
        'planta',
        macetaX,
        macetaY,
        0,
        MACETA,
        MACETA,
        MACETA,
        ['#b5694a', '#e9e6e0', '#7f8f86', '#c99a3f'][(falta + familia[0].id) % 4],
        { r: cualSala }
      );
      if (!cabeTodo(obra)) {
        sacaElUltimo(obra);
        continue;
      }
      puestos.riega.push({ x: riego[0], y: riego[1], th: riego[2], k: 'riega', r: cualSala });
      ocupados.push({ x: riego[0], y: riego[1] });
      falta--;
    }
  }

  // lo que se va armando de una casa, y con qué se le ponen muebles
  function abreCasa(casaId) {
    const cuenta = W.a[casaId],
      familia = vecinos(casaId),
      lote = (window.Pueblo.PLACES[casaId] || {}).k,
      niv = lote === 'villa' ? 0 : lote === 'country' ? 2 : 1,
      piezas = [],
      bloqueos = [],
      puestos = {
        silla: [],
        sofa: [],
        cocina: [],
        lava: [],
        compu: [],
        estudia: [],
        juega: [],
        bano: [],
        limpia: [],
        ordena: [],
        lee: [],
        riega: []
      },
      ponMueble = (modelo, x, y, z, ancho, hondo, alto, color, extra = {}) => {
        piezas.push({ n: modelo, x, y, z, w: ancho, d: hondo, h: alto, col: color, ...extra });
        if (!extra.paso && z < 1) bloqueos.push([x, y, x + ancho, y + hondo]);
      },
      mad = ['#8a6142', '#a87b52', '#6b4a35'][niv === 0 ? 1 : niv];
    return { casaId, cuenta, familia, niv, mad, piezas, bloqueos, puestos, cama: {}, salas: [], mur: [], ponMueble };
  }

  // ───── la planta: se arma según la gente y según la casa ─────
  function plano(casaId) {
    const obra = abreCasa(casaId),
      { cuenta, familia, niv, mad, piezas, bloqueos, puestos, cama, salas, mur } = obra,
      cuartos = repartePorCuartos(familia, niv),
      { medianera, fondo, anchoBaño, anchos, ancho } = medidasDeCasa(cuartos, niv);
    Object.assign(obra, { medianera, fondo, ancho });
    const x = armaDormitorios(obra, cuartos, anchos),
      salaBaño = cuartos.length;
    armaBaño(obra, x, anchoBaño, salaBaño);
    // enfrente de la cocina, la vida de la casa
    const salaCocina = salaBaño + 1,
      anchoCocina = niv === 2 ? 3.3 : 2.7,
      salaEstar = salaCocina + 1;
    salas.push(
      { x0: 0, y0: medianera, x1: anchoCocina, y1: fondo, t: 'cocina' },
      { x0: anchoCocina, y0: medianera, x1: ancho, y1: fondo, t: 'estar' }
    );
    Object.assign(obra, { anchoCocina, salaCocina, salaEstar });
    armaCocina(obra);
    const puertas = cuartos.map((c, i) => [salas[i].x1 - 1.1, salas[i].x1 - 0.15]).concat([[ancho - 0.98, ancho - 0.08]]),
      huecos = huecosSinPuerta(puertas, anchoCocina),
      huecoSofa = huecos.slice().sort((a, b) => b[1] - b[0] - (a[1] - a[0]))[0] || [anchoCocina + 0.5, anchoCocina + 1.7];
    armaSofa(obra, huecoSofa);
    const mesaEn = armaMesa(obra);
    armaRincones(obra, mesaEn);
    mur.push([0, medianera, ancho, medianera]);
    const entrada = [Math.min(anchoCocina + 2.5, ancho - 0.5), fondo - 0.15];
    Object.assign(obra, { puertas, entrada });
    const rincones = rinconesParaMacetas(obra, huecos, huecoSofa, mesaEn.mesaX, cuartos);
    ponMacetas(obra, rincones, Object.values(puestos).flat());
    return {
      h: casaId,
      L: piezas,
      sl: puestos,
      cama,
      An: ancho,
      D: fondo,
      yi: medianera,
      xc: anchoCocina,
      salas,
      mur,
      puertas,
      niv,
      ...malla({ An: ancho, D: fondo, yi: medianera, bl: bloqueos, mur, puertas }),
      entrada,
      mad,
      pared:
        niv === 0 ? '#c7b79c' : niv === 2 ? '#efece5' : ['#e9dcc3', '#d7e0d6', '#e6d3c5', '#d5dce3'][familia[0] ? familia[0].id % 4 : 0],
      ven: [...cuartos.map((c, i) => [0, (salas[i].x0 + salas[i].x1) / 2]), [1, medianera + (cuenta.dur.hela ? 1.3 : 0.65)], [1, 1.7]],
      n: familia.length
    };
  }

  // por dónde se puede caminar
  function malla({ An: ancho, D: fondo, yi: medianera, bl: bloqueos, mur, puertas }) {
    const CELDA = 0.1,
      columnas = Math.ceil(ancho / CELDA),
      filas = Math.ceil(fondo / CELDA),
      grilla = new Uint8Array(columnas * filas);
    for (const [desdeX, desdeY, hastaX, hastaY] of bloqueos)
      for (let i = Math.floor((desdeX - 0.15) / CELDA); i <= Math.floor((hastaX + 0.15) / CELDA); i++)
        for (let j = Math.floor((desdeY - 0.15) / CELDA); j <= Math.floor((hastaY + 0.15) / CELDA); j++)
          if (i >= 0 && j >= 0 && i < columnas && j < filas) grilla[j * columnas + i] = 1;
    const tapia = (desdeX, desdeY, hastaX, hastaY) => {
      for (let i = Math.floor(desdeX / CELDA); i <= Math.floor(hastaX / CELDA); i++)
        for (let j = Math.floor(desdeY / CELDA); j <= Math.floor(hastaY / CELDA); j++)
          if (i >= 0 && j >= 0 && i < columnas && j < filas) grilla[j * columnas + i] = 2;
    }; // las paredes, con lugar para los hombros
    for (const muro of mur) {
      if (muro[0] === muro[2]) tapia(muro[0] - 0.17, 0, muro[0] + 0.16, medianera);
      else {
        let x = 0;
        for (const [marcoDesde, marcoHasta] of [...puertas, [ancho + 1, ancho + 1]]) {
          if (marcoDesde - x > 0.02) tapia(x, medianera - 0.17, marcoDesde + 0.14, medianera + 0.16);
          x = marcoHasta - 0.14;
        }
      }
    }
    tapia(0, 0, 0.12, fondo);
    tapia(0, 0, ancho, 0.12);
    tapia(ancho - 0.12, 0, ancho, medianera);
    return { NX: columnas, NY: filas, M: grilla, q: CELDA };
  }
  // la celda libre más cercana a un punto
  function celdaLibreCercana({ NX: columnas, NY: filas, q: CELDA }, grilla, x, y) {
    const i = Math.max(0, Math.min(columnas - 1, Math.floor(x / CELDA))),
      j = Math.max(0, Math.min(filas - 1, Math.floor(y / CELDA)));
    for (let radio = 0; radio < 12; radio++)
      for (let pasoX = -radio; pasoX <= radio; pasoX++)
        for (let pasoY = -radio; pasoY <= radio; pasoY++) {
          const vecinoX = i + pasoX,
            vecinoY = j + pasoY;
          if (
            (Math.abs(pasoX) === radio || Math.abs(pasoY) === radio) &&
            vecinoX >= 0 &&
            vecinoY >= 0 &&
            vecinoX < columnas &&
            vecinoY < filas &&
            !grilla[vecinoY * columnas + vecinoX]
          )
            return vecinoY * columnas + vecinoX;
        }
    return j * columnas + i;
  }
  function llega(medidas, entrada, destinos) {
    // si desde la puerta se puede ir a todos esos lugares
    const { NX: columnas, NY: filas, q: CELDA, M: grilla } = malla(medidas),
      vista = new Uint8Array(columnas * filas),
      celdaDe = (x, y) => celdaLibreCercana({ NX: columnas, NY: filas, q: CELDA }, grilla, x, y),
      cola = [celdaDe(...entrada)];
    vista[cola[0]] = 1;
    for (let turno = 0; turno < cola.length; turno++) {
      const i = cola[turno] % columnas,
        j = (cola[turno] - i) / columnas;
      for (const [pasoX, pasoY] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ]) {
        const vecinoX = i + pasoX,
          vecinoY = j + pasoY,
          vecina = vecinoY * columnas + vecinoX;
        if (vecinoX < 0 || vecinoY < 0 || vecinoX >= columnas || vecinoY >= filas || grilla[vecina] || vista[vecina]) continue;
        vista[vecina] = 1;
        cola.push(vecina);
      }
    }
    return destinos.every(z => vista[celdaDe(...z)]);
  }
  function arma(id) {
    if (!esEd(id)) return plano(id);
    const planoHecho = edificios.plano(id, W, window.Motor);
    return { ...planoHecho, ...malla({ ...planoHecho, bl: planoHecho.bl }) };
  }
  function camino(plantaDe, desde, hasta, estorbos = []) {
    // el más corto sin atravesar muebles ni paredes
    const { NX: columnas, NY: filas, q: CELDA } = plantaDe,
      grilla = estorbos.length ? plantaDe.M.slice() : plantaDe.M;
    for (const [estorboX, estorboY] of estorbos)
      for (let i = Math.floor((estorboX - 0.38) / CELDA); i <= Math.floor((estorboX + 0.38) / CELDA); i++)
        for (let j = Math.floor((estorboY - 0.38) / CELDA); j <= Math.floor((estorboY + 0.38) / CELDA); j++)
          if (
            i >= 0 &&
            j >= 0 &&
            i < columnas &&
            j < filas &&
            Math.hypot((i + 0.5) * CELDA - estorboX, (j + 0.5) * CELDA - estorboY) < 0.36
          )
            grilla[j * columnas + i] = 3;
    const salida = celdaLibreCercana(plantaDe, grilla, ...desde),
      llegada = celdaLibreCercana(plantaDe, grilla, ...hasta),
      previa = new Int32Array(columnas * filas).fill(-1),
      cola = [salida];
    previa[salida] = salida;
    for (let turno = 0; turno < cola.length && previa[llegada] < 0; turno++) {
      const celda = cola[turno],
        i = celda % columnas,
        j = (celda - i) / columnas;
      for (const [pasoX, pasoY] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1]
      ]) {
        const vecinoX = i + pasoX,
          vecinoY = j + pasoY,
          vecina = vecinoY * columnas + vecinoX;
        if (
          vecinoX < 0 ||
          vecinoY < 0 ||
          vecinoX >= columnas ||
          vecinoY >= filas ||
          grilla[vecina] ||
          previa[vecina] >= 0 ||
          (pasoX && pasoY && (grilla[j * columnas + vecinoX] || grilla[vecinoY * columnas + i]))
        )
          continue;
        previa[vecina] = celda;
        cola.push(vecina);
      }
    }
    if (previa[llegada] < 0) return null;
    const ruta = [hasta];
    if (previa[llegada] >= 0)
      for (let celda = llegada; celda !== salida; celda = previa[celda])
        ruta.push([((celda % columnas) + 0.5) * CELDA, (Math.floor(celda / columnas) + 0.5) * CELDA]);
    ruta.push(desde);
    return ruta.reverse();
  }

  // ───── la gente de la casa ─────
  const USO = {
    celu: ['sofa', 'celu'],
    comer: ['silla', 'come'],
    mate: ['silla', 'mate'],
    tele: ['sofa', 'sienta'],
    leer: ['sofa', 'lee'],
    cocina: ['cocina'],
    lava: ['lava'],
    compu: ['compu'],
    estudia: ['silla', 'lee'],
    jugar: ['juega'],
    bano: ['bano'],
    limpia: ['limpia'],
    ordena: ['ordena'],
    musica: ['sofa', 'oye'],
    baila: ['juega', 'baila'],
    guitarra: ['sofa', 'guitarra'],
    teje: ['sofa', 'teje'],
    riega: ['riega'],
    dibuja: ['silla', 'dibuja'],
    arma: ['silla', 'arma']
  };
  function lugarEd(morador, uso) {
    // en un edificio: su puesto si trabaja ahí; si no, donde va quien viene de afuera
    const tomados = new Set([...gente.values()].filter(x => x !== morador && x.st).map(x => x.st.s)),
      puestos = planta.sl,
      enfermo = persona => persona.sick,
      libres =
        uso === 'trab'
          ? puestos.trab
          : puestos.vis.filter(z => !!z.cama === !!enfermo(morador.p) || (!z.cama && !puestos.vis.some(z => z.cama && !tomados.has(z)))),
      primero =
        planta.ed === 'iglesia'
          ? uso === 'trab'
            ? 0
            : (morador.p.id * 5) % 9
          : uso === 'trab' && !planta.ronda
            ? morador.p.id % Math.max(1, libres.length)
            : Math.floor(sorteoFijo(morador.p.id, Math.floor(reloj / 5)) * libres.length);
    for (let i = 0; i < libres.length; i++) {
      const z = libres[(i + primero) % libres.length];
      if (!tomados.has(z) && z !== (planta.ronda && morador.st && morador.st.s)) return { ...z, s: z };
    }
    for (let i = 0; i < 90; i++) {
      const x = 0.6 + sorteoFijo(morador.p.id, i) * (planta.An - 1.2),
        y = 0.6 + sorteoFijo(i, morador.p.id) * (planta.D - 1.2);
      if (planta.M[Math.floor(y / planta.q) * planta.NX + Math.floor(x / planta.q)]) continue;
      if (
        [...gente.values()].some(o => o !== morador && o.st && Math.hypot(o.st.x - x, o.st.y - y) < 0.6) ||
        [...puestos.trab, ...puestos.vis].some(z => Math.hypot(z.x - x, z.y - y) < 0.45)
      )
        continue;
      const z = { x, y, th: -MEDIA_VUELTA / 2 + (sorteoFijo(i, 7) - 0.5), k: 'nada', r: 0, t: uso === 'trab' ? 'Trabajando' : 'Esperando' };
      return { ...z, s: z };
    }
    return null;
  }
  function puesto(morador, uso) {
    // un lugar libre para eso; si no hay, otro parecido
    if (planta.ed) return lugarEd(morador, uso);
    if (uso === 'cama') {
      const camaSuya = planta.cama[morador.p.id];
      return camaSuya && { ...camaSuya, k: 'acuesta', cama: 1 };
    }
    const tomados = new Set([...gente.values()].filter(x => x !== morador && x.st).map(x => x.st.s)),
      preferidos = [USO[uso], ['sofa', 'sienta'], ['silla', 'sienta'], ['juega'], ['limpia', 'nada']];
    if (uso === 'mate' || uso === 'comer') preferidos.splice(1, 0, ['sofa', 'mate']);
    if (uso === 'guitarra' || uso === 'teje') preferidos.splice(1, 0, ['silla', uso]);
    for (const [mueble, pose] of preferidos) {
      const lugares = planta.sl[mueble],
        primero =
          mueble === 'silla' ? vecinos(casa).indexOf(morador.p) : mueble === 'limpia' || mueble === 'riega' ? Math.floor(reloj / 7) : 0;
      for (let i = 0; i < lugares.length; i++) {
        const z = lugares[(i + Math.max(0, primero)) % lugares.length];
        if (!tomados.has(z)) return { ...z, k: pose || z.k, s: z };
      }
    }
    return null;
  }
  const sala = (x, y) => {
    const i = planta.salas.findIndex(r => x >= r.x0 && x < r.x1 && y >= r.y0 && y < r.y1);
    return i < 0 ? planta.salas.length - 1 : i;
  };
  // quien vuelve con las compras las trae a casa
  function anotaLasCompras(quien) {
    for (const persona of quien) {
      const viaje = window.Pueblo.que(persona.id);
      if (viaje && viaje.bag && viaje.to === casa) trajo[persona.id] = 1;
    }
  }

  const puertaOcupada = () =>
    [...gente.values()].some(otro => Math.hypot(otro.x - planta.entrada[0], otro.y - planta.entrada[1]) < (otro.k === 'sale' ? 1.1 : 0.65));

  const DERECHO_EN_LA_CAMA = MEDIA_VUELTA / 2;
  // recién armada la planta, cada uno aparece directamente en lo suyo
  function ubicaDeEntrada(morador) {
    const ahora = hacer(morador),
      z = puesto(morador, ahora.k);
    if (!z) return;
    morador.x = z.x;
    morador.y = z.y;
    morador.th = z.cama ? DERECHO_EN_LA_CAMA : z.th || 0; // torcido, le asomarían las piernas por la frazada
    morador.st = z;
    morador.k = ahora.k;
    morador.mz = 1;
    morador.w = null;
    morador.t = 3 + sorteoFijo(morador.p.id, 5) * 16;
  }

  function hacePasar(persona) {
    const morador = {
      p: persona,
      x: planta.entrada[0],
      y: planta.entrada[1],
      th: -MEDIA_VUELTA / 2,
      u: sorteoFijo(persona.id) * 9,
      t: 0,
      mz: 0
    };
    gente.set(persona.id, morador);
    if (!morador.ya && planta.recien) ubicaDeEntrada(morador);
    else if (trajo[persona.id]) {
      morador.bolsa = 5;
      delete trajo[persona.id];
    }
  }

  // antes de levantarse, mira si alguien está pasando por donde va a salir
  const tieneQueEsperar = (morador, segundos) =>
    morador.st &&
    morador.st.ap &&
    !morador.w &&
    morador.mz > 0.97 &&
    (morador.pasa = (morador.pasa || 0) + segundos) < 4 &&
    [...gente.values()].some(
      otro =>
        otro !== morador &&
        !(otro.st && otro.st.ap && !otro.w && otro.mz > 0.3) &&
        Math.hypot(otro.x - morador.st.ap[0], otro.y - morador.st.ap[1]) < 0.6
    );

  // va a cambiar de actividad: primero se levanta, después camina. Devuelve si hay que mirar su silla
  function cambiaDeActividad(morador, id, sale, quiere, segundos) {
    if (tieneQueEsperar(morador, segundos)) return false; // espera a que pase quien viene por ahí
    if (morador.st && morador.st.ap && !morador.w && morador.mz > 0) {
      morador.lev = 1;
      morador.pasa = 0;
      morador.mz = Math.max(0, morador.mz - segundos * ritmo(morador));
      [morador.x, morador.y] = lugar(morador.st, morador.mz, morador);
      return true;
    }
    const z = sale ? { x: planta.entrada[0], y: planta.entrada[1], th: MEDIA_VUELTA / 2, k: 'nada' } : puesto(morador, quiere.k);
    if (!z) return true;
    const ruta = camino(planta, [morador.x, morador.y], z.ap || [z.x, z.y]);
    if (ruta) {
      morador.w = ruta;
      morador.i = 0;
      morador.st = z;
      morador.k = quiere.k;
      morador.mz = 0;
      morador.t = planta.ed ? 9 + sorteoFijo(id, reloj) * 14 : 7;
      morador.pa0 = 0;
    } else if (sale) {
      gente.delete(id);
      return false;
    }
    return true;
  }

  // ya llegó: se sienta o se acuesta, y mira para donde corresponde
  function quedaEnSuLugar(morador, id, segundos) {
    morador.lev = 0;
    morador.mz = Math.min(1, morador.mz + segundos * ritmo(morador));
    if (morador.bolsa > 0) morador.bolsa -= segundos;
    if (morador.st.ap) [morador.x, morador.y] = lugar(morador.st, morador.mz, morador);
    const via = morador.st.via && morador.mz > 0.25 && morador.mz < 0.62;
    if (!via)
      gira(
        morador,
        morador.st.cama ? DERECHO_EN_LA_CAMA : morador.k === 'baila' ? morador.st.th + seno(reloj * 0.8 + id) * 0.7 : morador.st.th,
        segundos * (morador.k === 'baila' ? 3 : 8)
      );
  }

  // lo que hace cada uno en este cuadro. Devuelve si hay que mirar su silla
  function avanzaMorador(morador, id, sale, quiere, segundos) {
    const seAburrio = quiere.k === 'limpia' || quiere.k === 'riega' || (planta.ronda && !sale);
    if (morador.k !== quiere.k || (seAburrio && morador.t < 0 && !morador.w)) return cambiaDeActividad(morador, id, sale, quiere, segundos);
    if (morador.w) anda(morador, segundos, sale, id);
    else if (morador.st) quedaEnSuLugar(morador, id, segundos);
    return true;
  }

  // las sillas de la mesa se corren mientras alguien se sienta o se levanta
  function correLasSillas(sillas) {
    for (const asiento of planta.sl.silla) {
      const sentado = sillas.get(asiento.silla),
        corrida =
          sentado === undefined || sentado <= 0
            ? -0.16
            : sentado < 0.25
              ? -0.16 + (sentado / 0.25) * 0.68
              : sentado < 0.7
                ? 0.52
                : 0.52 * (1 - (sentado - 0.7) / 0.3);
      asiento.silla.y = asiento.silla.y0 + corrida * asiento.silla.u;
      asiento.silla.par.y = asiento.silla.par.y0 + corrida * asiento.silla.u;
    }
  }

  function mueve(segundos) {
    const quien = quienes(),
      adentro = new Set(adentroDe().map(p => p.id));
    if (!planta.ed) anotaLasCompras(quien);
    for (const persona of quien)
      if (adentro.has(persona.id) && !gente.has(persona.id) && (planta.recien || !puertaOcupada())) hacePasar(persona);
    planta.recien = 0;
    const sillas = new Map();
    for (const [id, morador] of gente) {
      morador.u += segundos;
      const sale = !adentro.has(id),
        quiere = sale ? { k: 'sale' } : morador.bolsa > 0 ? { k: 'ordena' } : hacer(morador);
      morador.p = quien.find(p => p.id === id) || morador.p;
      morador.t -= segundos;
      if (!avanzaMorador(morador, id, sale, quiere, segundos)) continue;
      if (gente.has(id) && morador.st && morador.st.silla && !morador.w) sillas.set(morador.st.silla, morador.mz);
    }
    correLasSillas(sillas);
  }

  const ritmo = morador => (morador.st.silla ? (morador.mz >= 0.7 ? 0.3 : 0.6) : morador.st.cama ? 0.6 : morador.mz > 0.35 ? 0.72 : 1.1),
    gira = (morador, angulo, parte) => {
      let resto = angulo - morador.th;
      resto = Math.atan2(seno(resto), Math.cos(resto));
      morador.th += resto * Math.min(1, parte);
    };
  function lugar(z, parte, morador) {
    // del costado del mueble a sentarse, sin pasar por encima. En la mesa: corre la silla, entra por el costado y se arrima
    const entre = (desde, hasta, parte) => [desde[0] + (hasta[0] - desde[0]) * parte, desde[1] + (hasta[1] - desde[1]) * parte],
      destino = [z.x, z.y];
    if (!z.via) return entre(z.ap, destino, parte);
    if (parte < 0.25) return z.ap;
    if (parte >= 0.7) return entre(z.via[1], destino, (parte - 0.7) / 0.3);
    const avanceTramo = (parte - 0.25) / 0.45,
      tramo = avanceTramo < 0.6 ? [z.ap, z.via[0], avanceTramo / 0.6] : [z.via[0], z.via[1], (avanceTramo - 0.6) / 0.4];
    if (morador) morador.th = Math.atan2(tramo[1][1] - tramo[0][1], tramo[1][0] - tramo[0][0]);
    return entre(...tramo);
  }
  const baja = morador =>
    !morador.st || morador.w
      ? 0
      : morador.st.via
        ? Math.max(0, (morador.mz - 0.7) / 0.3)
        : morador.st.ap
          ? Math.max(0, (morador.mz - 0.35) / 0.65)
          : morador.mz; // cuánto lleva de sentarse o acostarse
  const libre = (x, y) => {
      const { NX: columnas, NY: filas, q: CELDA, M: grilla } = planta,
        i = Math.floor(x / CELDA),
        j = Math.floor(y / CELDA);
      return i >= 0 && j >= 0 && i < columnas && j < filas && !grilla[j * columnas + i];
    },
    recta = (desde, hasta) => {
      const pasos = Math.ceil(Math.hypot(hasta[0] - desde[0], hasta[1] - desde[1]) / 0.08);
      for (let i = 1; i < pasos; i++)
        if (!libre(desde[0] + ((hasta[0] - desde[0]) * i) / pasos, desde[1] + ((hasta[1] - desde[1]) * i) / pasos)) return false;
      return true;
    };
  const DESVIOS = [0, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95, 1.35, -1.35, 1.8, -1.8];
  // hacia qué punto del camino ir: el más adelantado que tenga a la vista
  function puntoALaVista(morador, ruta, aca) {
    const ultimo = ruta.length - 1;
    for (let j = Math.min(ultimo, morador.i + 9); j > morador.i; j--)
      if (Math.hypot(ruta[j][0] - morador.x, ruta[j][1] - morador.y) < 0.22) {
        morador.i = j;
        break;
      }
    let meta = null;
    for (let j = Math.min(ultimo, morador.i + 8); j > morador.i && !meta; j--)
      if (j === morador.i + 1 || recta(aca, ruta[j])) meta = ruta[j];
    return meta || ruta[ultimo];
  }

  // si ese paso se mete en una pared o encima de alguien
  function estaTapado(morador, { otros, avance }, { desvio, paso, coseno, senoAng }) {
    const nuevoX = morador.x + coseno * avance * paso,
      nuevoY = morador.y + senoAng * avance * paso,
      afl = (morador.topa || 0) > 4 ? 0.16 : 0.44;
    if (paso && desvio && !(libre(nuevoX, nuevoY) && libre(morador.x + coseno * 0.16, morador.y + senoAng * 0.16))) return true;
    return (
      paso &&
      otros.some(otro => {
        const distancia = Math.hypot(otro.x - nuevoX, otro.y - nuevoY);
        return distancia < afl && distancia < Math.hypot(otro.x - morador.x, otro.y - morador.y) - 1e-6;
      })
    );
  }

  // cuánto cuesta un paso: desviarse, frenar, cambiar de rumbo y acercarse a quien viene
  function costoDelPaso(morador, { otros, RAPIDEZ, cierra }, { angulo, desvio, paso, coseno, senoAng }) {
    let x =
      Math.abs(desvio) * 0.55 +
      (1 - paso) * 1.1 -
      desvio * 0.02 +
      (morador.dir === undefined ? 0 : Math.abs(Math.atan2(Math.sin(angulo - morador.dir), Math.cos(angulo - morador.dir))) * 0.12);
    for (const lapso of [0.3, 0.6, 1, 1.4])
      for (const otro of otros) {
        const distancia = Math.hypot(
          otro.x + (otro.w ? otro.vx || 0 : 0) * lapso - morador.x - coseno * RAPIDEZ * paso * lapso * cierra,
          otro.y + (otro.w ? otro.vy || 0 : 0) * lapso - morador.y - senoAng * RAPIDEZ * paso * lapso * cierra
        );
        if (distancia < 0.62) x += ((0.62 - distancia) / 0.62) * 4 * (1 - lapso / 2);
      }
    return x;
  }

  // prueba varios desvíos y velocidades y se queda con el que menos cuesta
  function eligeElPaso(morador, rumbo, entorno) {
    let mejor = 1e9,
      mejorAngulo = rumbo,
      mejorPaso = 0;
    for (const paso of [1, 0.5, 0])
      for (const desvio of paso ? DESVIOS : [0]) {
        const angulo = rumbo + desvio,
          prueba = { angulo, desvio, paso, coseno: Math.cos(angulo), senoAng: Math.sin(angulo) };
        if (estaTapado(morador, entorno, prueba)) continue;
        const x = costoDelPaso(morador, entorno, prueba);
        if (x < mejor) {
          mejor = x;
          mejorAngulo = angulo;
          mejorPaso = paso;
        }
      }
    return { mejorAngulo, mejorPaso };
  }

  // no puede avanzar: espera un poco y busca un rodeo
  function esperaOBuscaRodeo(morador, segundos, otros, aca, destino) {
    morador.quieto = 1;
    morador.topa = (morador.topa || 0) + segundos;
    morador.esp = (morador.esp || 0) + segundos;
    if (!(morador.esp > 0.7 + (morador.p.id % 5) * 0.25)) return;
    morador.esp = 0;
    const rodeo = camino(
      planta,
      aca,
      destino,
      otros.filter(o => Math.hypot(o.x - morador.x, o.y - morador.y) < 1.6).map(o => [o.x, o.y])
    );
    if (rodeo) {
      morador.w = rodeo;
      morador.i = 0;
    } else if ((morador.tr = (morador.tr || 0) + 1) > 6) {
      morador.tr = 0;
      morador.k = '';
    }
  }

  // se corrió y perdió de vista el camino: busca otro
  function retomaElCamino(morador, segundos, meta, destino) {
    if ((morador.lejo = meta === destino || recta([morador.x, morador.y], meta) ? 0 : (morador.lejo || 0) + segundos) > 0.4) {
      morador.lejo = 0;
      const nueva = camino(planta, [morador.x, morador.y], destino);
      if (nueva) {
        morador.w = nueva;
        morador.i = 0;
      }
    }
  }

  // con quiénes se puede cruzar: los que están cerca y no están sentados ni acostados
  const otrosCerca = morador =>
    [...gente.values()].filter(
      otro =>
        otro !== morador &&
        Math.abs(otro.x - morador.x) < 2.4 &&
        Math.abs(otro.y - morador.y) < 2.4 &&
        !(otro.st && (otro.st.ap || otro.st.cama) && !otro.w && otro.mz > 0.3)
    );

  function termina(morador, destino) {
    morador.x = destino[0];
    morador.y = destino[1];
    morador.w = null;
    morador.quieto = 0;
  }

  function anda(morador, segundos, sale, id) {
    // camina hacia un punto del camino que tenga a la vista, y se corre o afloja el paso si viene alguien
    const ruta = morador.w,
      destino = ruta[ruta.length - 1],
      aca = [morador.x, morador.y],
      fin = Math.hypot(destino[0] - morador.x, destino[1] - morador.y),
      RAPIDEZ = 1.1 * (morador.p.age > 72 ? 0.7 : 1),
      avance = RAPIDEZ * segundos;
    if (morador.wi !== ruta) {
      morador.wi = ruta;
      morador.vx = morador.vy = 0;
    }
    const otros = otrosCerca(morador),
      tapa = fin < 0.7 && otros.find(o => Math.hypot(o.x - destino[0], o.y - destino[1]) < 0.45);
    if (fin <= avance || (sale && fin < 0.5 && tapa)) {
      if (sale) gente.delete(id);
      else termina(morador, destino);
      return;
    }
    const meta = puntoALaVista(morador, ruta, aca),
      rumbo = Math.atan2(meta[1] - morador.y, meta[0] - morador.x),
      { mejorAngulo, mejorPaso } = eligeElPaso(morador, rumbo, { otros, avance, RAPIDEZ, cierra: Math.min(1, fin / 0.5) }),
      mezcla = Math.min(1, segundos * 6),
      velX = Math.cos(mejorAngulo) * RAPIDEZ * mejorPaso,
      velY = Math.sin(mejorAngulo) * RAPIDEZ * mejorPaso;
    morador.vx += (velX - morador.vx) * mezcla;
    morador.vy += (velY - morador.vy) * mezcla;
    if (!mejorPaso) return esperaOBuscaRodeo(morador, segundos, otros, aca, destino);
    morador.quieto = 0;
    morador.topa = Math.max(0, (morador.topa || 0) - segundos);
    morador.x += velX * segundos;
    morador.y += velY * segundos;
    morador.dir = mejorAngulo;
    gira(morador, mejorAngulo, segundos * 8);
    morador.pa = (morador.pa || 0) + (avance * mejorPaso * 5.4) / figuras.talla(morador.p.age);
    retomaElCamino(morador, segundos, meta, destino);
  }

  // ───── lo que mira el 3D ─────
  const prendida = () => [...gente.values()].some(g => g.k === 'tele' && g.mz > 0.3),
    suena = () => [...gente.values()].some(g => (g.k === 'musica' || g.k === 'baila') && !g.w && g.mz > 0.2);
  function luces(sol, segundos) {
    // cada ambiente prende la luz si hay alguien despierto adentro
    const actual = planta,
      falta = Motor.corte(W, 'luz'),
      corte = falta > 0.05 && sorteoFijo(W.day, Math.floor(window.Pueblo.hora)) < falta,
      des = new Set([...gente.values()].filter(g => g.k !== 'cama' || g.w).map(g => sala(g.x, g.y)));
    actual.salas.forEach((sala, i) => {
      const meta = sol.n * (!corte && des.has(i) ? 1 : 0);
      luzDe[i] = luzDe[i] === undefined ? meta : luzDe[i] + (meta - luzDe[i]) * Math.min(1, segundos * 5);
    });
    luzDe.tv = prendida() && !corte;
    luzDe.mu = suena() && !corte;
  }
  const loQueDice = morador =>
      morador.w
        ? morador.k === 'sale'
          ? 'Saliendo'
          : planta.ed
            ? 'Caminando'
            : 'Yendo a ' +
              ({
                cama: 'la cama',
                bano: 'el baño',
                comer: 'la mesa',
                cocina: 'la cocina',
                lava: 'la cocina',
                tele: 'mirar la tele',
                celu: 'sentarse',
                compu: 'la computadora',
                jugar: 'jugar',
                estudia: 'estudiar',
                leer: 'leer',
                mate: 'tomar mate',
                limpia: 'barrer',
                ordena: 'la despensa',
                musica: 'escuchar música',
                baila: 'bailar',
                guitarra: 'buscar la guitarra',
                teje: 'tejer',
                riega: 'regar las plantas',
                dibuja: 'dibujar',
                arma: 'la mesa'
              }[morador.k] || 'otro lado')
        : morador.bolsa > 0
          ? 'Guardando la compra'
          : hacer(morador).t,
    tarima = morador => (planta.ed === 'iglesia' && morador.y < 2.4 && morador.x > 0.5 && morador.x < 6.9 ? 0.16 : 0),
    dormido = () => window.Pueblo.hora > 22.6 || window.Pueblo.hora < 6.6;
  function cuadro(segundos) {
    if (!casa || !W) return;
    const cuenta = W.a[casa],
      esEdificio = esEd(casa);
    if (!esEdificio && (!cuenta || !cuenta.np)) {
      salir();
      return;
    }
    reloj += segundos;
    const version = esEdificio
      ? 'e' + W.p.filter(trabaja).length
      : vecinos(casa).length +
        '|' +
        window.Motor.macetas(W, casa) +
        '|' +
        oyen(casa) +
        '|' +
        !!cuenta.dur.hela +
        '|' +
        !!cuenta.dur.compu +
        '|' +
        !!cuenta.sin;
    if (!planta || planta.h !== casa || planta.dk !== version) {
      planta = arma(casa);
      planta.dk = version;
      planta.recien = 1;
      gente = new Map();
      luzDe = {};
    }
    mueve(segundos);
    const sol = window.Pueblo.sol();
    luces(sol, segundos);
  }
  function entrar(id) {
    if (!tiene(id)) return false;
    casa = id;
    planta = null;
    avisos.cambia && avisos.cambia(id);
    return true;
  }
  function salir() {
    if (!casa) return;
    casa = null;
    planta = null;
    avisos.cambia && avisos.cambia(null);
  }
  /* Lo que necesita el 3D para dibujar: la planta, dónde está cada uno y qué hace, y qué luces hay prendidas. */
  function vivos3() {
    if (!casa || !planta) return null;
    const esEdificio = !!planta.ed,
      mes = window.Motor.calW(W, Math.max(1, W.day)).m;
    return {
      casa,
      W,
      planta,
      on: avisos,
      LZ: luzDe,
      hora: window.Pueblo.hora,
      still: reloj === vivos3.T,
      T: (vivos3.T = reloj),
      cocinan: [...gente.values()].some(g => g.k === 'cocina' && !g.w),
      gente: [...gente.values()].map(morador => {
        const lugar = morador.st || {},
          cam = !!morador.w,
          cama = !!lugar.cama && !cam;
        return {
          g: morador,
          p: morador.p,
          id: morador.p.id,
          x: morador.x,
          y: morador.y,
          z: tarima(morador),
          th: morador.th,
          k: cam ? 'camina' : lugar.k || 'nada',
          hace: morador.k,
          baja: baja(morador),
          lev: !!morador.lev && !morador.w,
          cama,
          lecho: lugar.z ? 0.33 : 0.43,
          camina: cam && !morador.quieto,
          silla: !cam && planta.sl.silla.includes(lugar.s) ? lugar.s : null,
          st: lugar,
          bolsa: morador.bolsa > 0,
          duerme: cama && morador.mz === 1 && !morador.p.sick,
          pijama: esEdificio ? cama : morador.k === 'cama' || dormido(),
          asp: figuras.aspecto(morador.p, mes),
          dice: loQueDice(morador)
        };
      })
    };
  }
  window.Interior = {
    init(manejadores) {
      avisos = manejadores;
    },
    set world(mundo) {
      W = mundo;
    },
    vivos3,
    get casa() {
      return casa;
    },
    entrar,
    salir,
    tiene,
    esEd,
    cuadro,
    toca,
    _g: () => gente,
    _p: () => planta,
    _t: {
      plano,
      camino,
      mueve: segundos => mueve(segundos),
      pon(casaId) {
        casa = casaId;
        planta = arma(casaId);
        planta.recien = 1;
        gente = new Map();
        return planta;
      }
    }
  };
})();
