/* Economía Espejo · Quién es cada persona: nombre, familia, carácter, gustos, creencias, sueño y ánimo.
   Tres capas separadas: la ficha (de cada uno), la cultura (compartida, palancas cu_*) y las leyes (del Gobierno, en leyes.js y libre.js).
   La ficha y la cultura inclinan lo que cada uno hace; no lo obligan. Todo sale de la semilla y del número de cada persona, así que la misma semilla da la misma gente.
   hace() y familia() no miran el pueblo: sirven igual para una persona o para una ciudad entera (ver puebla). */
'use strict';

const Ficha = (() => {
  const az = (s, k) => {
    let h = Math.imul((s | 0) + 77, 2654435761);
    for (let i = 0; i < k.length; i++) h = Math.imul(h ^ k.charCodeAt(i), 16777619);
    h ^= h >>> 15;
    h = Math.imul(h, 2246822507);
    h ^= h >>> 13;
    h = Math.imul(h, 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }; // azar en [0,1): depende de la semilla y de la clave, nunca del día
  const uno = (s, k, l) => l[Math.floor(az(s, k) * l.length)],
    cl = (x, a, b) => (x < a ? a : x > b ? b : x);
  const pesa = (s, k, l) => {
    let t = 0;
    for (const x of l) t += x[1];
    let u = az(s, k) * t;
    for (const x of l) if ((u -= x[1]) < 0) return x[0];
    return l[l.length - 1][0];
  }; // elige con pesos: [[valor, peso]…]

  // ───────── nombres: según la época en que nació cada uno ─────────
  const P = t => t.split(' ');
  const NOM = {
    // [mujeres, varones] de 60 o más, de 28 a 59 y menores
    may: [
      P(
        'Elsa Nélida Norma Marta Susana Teresa Alicia Mirta Graciela Beatriz Olga Irma Delia Haydée Ester Nilda Elena Rosa Blanca Juana Zulma Angélica Aída Hilda Raquel Noemí Matilde Amalia Lidia Emilia'
      ),
      P(
        'Héctor Alberto Oscar Raúl Jorge Carlos Rubén Osvaldo Ernesto Alfredo Norberto Ramón Aldo Omar Roberto Horacio Enrique Hugo Orlando Abel Eduardo Francisco Néstor Víctor Armando Domingo Nicanor Eugenio Rodolfo Ángel'
      )
    ],
    ad: [
      P(
        'Mariana Paola Verónica Carina Lorena Natalia Romina Gabriela Valeria Andrea Silvina Claudia Yanina Cecilia Laura Karina Soledad Analía Vanesa Belén Daniela Marcela Sandra Florencia Jimena Luciana Eugenia Patricia Viviana Noelia'
      ),
      P(
        'Diego Pablo Martín Sergio Gustavo Marcelo Darío Fabián Cristian Leandro Matías Iván Federico Hernán Ariel Javier Mauricio Esteban Germán Walter Damián Adrián Gastón Rodrigo Maximiliano Claudio Guillermo Emanuel Ezequiel Sebastián'
      )
    ],
    jov: [
      P(
        'Emma Isabella Catalina Alma Lola Juana Clara Malena Martina Julieta Renata Abril Olivia Guadalupe Milagros Camila Delfina Agustina Candela Ámbar Pilar Nahir Lucía Josefina Bianca Zoe Morena Victoria Jazmín Ema'
      ),
      P(
        'Mateo Benicio Felipe Bautista Ciro Simón Valentino Lorenzo Thiago Santino Joaquín Lautaro Benjamín Bruno Tomás Facundo Francisco Gael Dante León Ignacio Nicolás Juan Salvador Valentín Ramiro Tobías Julián Franco Manuel'
      )
    ]
  };
  const APE = P(
    'Abalos Acuña Aguirre Alarcón Albornoz Alegre Almada Altamirano Amaya Andrada Aquino Arce Arias Ávalos Ayala Barreto Barrios Basualdo Bazán Bravo Bustos Caballero Cáceres Campos Cardozo Carranza Carrizo Castillo Cejas Céspedes Cisneros Contreras Olivares Coria Correa Cuello Dávila Delgado Duarte Escobar Escudero Espinoza Farías Fernández Figueroa Fleitas Flores Franco Funes Galarza Gallardo Galván Gamarra Garay Gauna Giménez Godoy Guerra Guevara Gutiérrez Guzmán Heredia Iglesias Insaurralde Jara Lanús Ledesma Leguizamón Leiva Lencina Lescano Lezcano Lucero Luna Maciel Maidana Maldonado Mansilla Mareco Márquez Medina Mejía Méndez Zurita Meza Miño Miranda Molina Monzón Morales Moyano Muñoz Navarro Nieva Núñez Ocampo Ojeda Olivera Orellana Ortega Ortiz Oviedo Páez Palacios Paz Pedraza Peralta Pereyra Pintos Pizarro Ponce Portillo Quintana Quinteros Quiroga Ramírez Reynoso Ríos Rivero Robledo Rojas Roldán Rolón Romano Rosales Ruiz Saavedra Salas Salinas Sandoval Segovia Silva Soria Sosa Soto Suárez Tapia Toledo Torres Valdez Varela Vargas Vázquez Vega Velázquez Vera Verón Vidal Villalba Zárate Zelaya Bianchi Rossi Ferrari Moretti Conti Gallo Marino Ricci Galli Rinaldi Weber Schmidt Keller Wagner Novak Kowalski Haddad Nasser Khoury Dubois Laurent Etcheverry Iriarte Goñi Ugarte Zabala'
  );
  const epoca = a => (a >= 60 ? 'may' : a >= 28 ? 'ad' : 'jov');
  function nombre(s, k, edad, mu, ya) {
    // ya(n): si ese nombre está tomado. Solo cuando no queda otra se agrega un segundo nombre
    const l = NOM[epoca(edad)][mu ? 0 : 1],
      i0 = Math.floor(az(s, k + 'n') * l.length);
    let n = l[i0];
    if (!ya) return n;
    for (let j = 0; j < l.length; j++) {
      n = l[(i0 + j * 7) % l.length];
      if (!ya(n)) return n;
    }
    const L = [...NOM.may[mu ? 0 : 1], ...NOM.ad[mu ? 0 : 1], ...NOM.jov[mu ? 0 : 1]];
    for (let j = 0; j < 400; j++) {
      const a = uno(s, k + 'a' + j, l),
        b = uno(s, k + 'b' + j, L);
      if (a !== b && !ya(a + ' ' + b)) return a + ' ' + b;
    }
    return n;
  }

  // ───────── carácter: once rasgos de 0 a 100. Se heredan en parte y el resto es de cada uno ─────────
  const RAS = {
      // [de qué se trata, poco, a mitad de camino, mucho]
      norma: ['Las normas', 'las normas le importan poco', 'cumple si le encuentra sentido', 'cumple las normas aunque no le gusten'],
      plata: ['La plata', 'gasta sin pensarlo mucho', '', 'cuida cada peso'],
      riesgo: ['El riesgo', 'prefiere lo seguro', '', 'se anima a arriesgar'],
      otros: ['Los demás', 'mira primero por su casa', '', 'se ocupa de los demás'],
      nuevo: ['Lo nuevo', 'desconfía de lo nuevo', '', 'le gusta probar cosas nuevas'],
      habla: ['Lo que piensa', 'habla poco', '', 'dice todo lo que piensa'],
      nervio: ['Los problemas', 'se toma los problemas con calma', '', 'se angustia con facilidad'],
      tenaz: ['Lo que empieza', 'abandona rápido lo que empieza', '', 'no larga lo que empieza'],
      lejos: ['El futuro', 'vive el día a día', '', 'piensa en los años que vienen'],
      gente: ['La compañía', 'necesita estar a solas', '', 'necesita estar con gente'],
      terco: ['Lo que hace la mayoría', 'se deja llevar por lo que hace la mayoría', '', 'no cambia de idea por lo que digan los demás']
    },
    RK = Object.keys(RAS);
  // de dónde viene: [cómo se dice, cuánto se estudió en esa casa de 0 a 3]
  const ORI = [
    ['de una familia de peones rurales', 0],
    ['de una familia que vivió de changas', 0],
    ['de una familia que llegó sin nada', 0],
    ['de una familia de albañiles', 0],
    ['de una familia de obreros', 1],
    ['de una familia de choferes', 1],
    ['de una familia de costureras y modistas', 1],
    ['de una familia de chacareros', 1],
    ['de una familia de almaceneros', 1],
    ['de una familia de empleados públicos', 2],
    ['de una familia de comerciantes', 2],
    ['de una familia de maestros', 2],
    ['de una familia de técnicos', 2],
    ['de una familia de profesionales', 3],
    ['de una familia con campo', 3],
    ['de una familia con empresas', 3]
  ];
  // gustos: [cómo se dice, desde qué edad, hasta cuál, a qué gasto lleva, cuándo no]
  const GUS = [
    ['tomar mate con alguien', 12, 99],
    ['el fútbol', 5, 80],
    ['pescar en el río', 8, 99],
    ['cocinar', 12, 99],
    ['escuchar la radio', 35, 99],
    ['la huerta', 25, 99],
    ['leer novelas', 11, 99],
    ['jugar a las cartas', 9, 99],
    ['tocar la guitarra', 10, 75],
    ['bailar', 6, 85, 'bar'],
    ['andar en bicicleta', 5, 65],
    ['los animales', 3, 99],
    ['arreglar motores', 14, 80, 'tec'],
    ['coser y tejer', 14, 99],
    ['mirar series', 10, 99],
    ['las plantas del patio', 25, 99],
    ['los asados con amigos', 18, 90, 'bar', p => p.diet === 'veg'],
    ['salir de noche', 18, 45, 'bar'],
    ['ir a tomar café', 18, 99, 'bar'],
    ['comer afuera', 16, 90, 'bar'],
    ['la ropa', 11, 75, 'rop'],
    ['tener la casa linda', 22, 90, 'rop'],
    ['los muebles y la decoración', 25, 80, 'rop'],
    ['los aparatos nuevos', 11, 65, 'tec'],
    ['los videojuegos', 7, 40, 'tec'],
    ['los autos', 12, 75, 'tec'],
    ['hacer arreglos en la casa', 20, 80, 'obr'],
    ['la carpintería', 15, 85, 'obr'],
    ['agrandar la casa de a poco', 24, 70, 'obr'],
    ['viajar', 14, 85, 'via'],
    ['conocer lugares nuevos', 12, 80, 'via'],
    ['la playa', 5, 80, 'via'],
    ['caminar a la tarde', 14, 99],
    ['la historia', 12, 99],
    ['dibujar', 3, 90],
    ['cantar', 4, 90],
    ['sacar fotos', 11, 80],
    ['correr', 10, 60],
    ['las carreras de caballos', 25, 85],
    ['mirar las estrellas', 5, 99],
    ['el folclore', 12, 99],
    ['el rock', 12, 70],
    ['la cumbia', 10, 70],
    ['los tangos', 45, 99],
    ['jugar en la plaza', 3, 12],
    ['los dibujitos', 2, 10],
    ['los autitos y las muñecas', 2, 9],
    ['las historietas', 7, 60],
    ['hacer postres', 10, 99],
    ['dormir la siesta', 1, 99],
    ['charlar en la vereda', 20, 99],
    ['armar cosas con las manos', 5, 80]
  ];
  // creencias: [cómo la dice, con qué rasgo va, si va con mucho (1) o con poco (-1) de ese rasgo, cuándo es más probable]
  const CRE = [
    ['El que trabaja sale adelante', 'tenaz', 1],
    ['Trabajando solo no se hace rico nadie', 'tenaz', -1, x => x.nv < 2],
    ['La plata va y viene', 'plata', -1],
    ['El que guarda siempre tiene', 'plata', 1],
    ['Deber plata quita el sueño', 'riesgo', -1],
    ['Sin arriesgar no se llega a nada', 'riesgo', 1],
    ['La familia está primero', 'otros', -1],
    ['A quien le va mal hay que darle una mano, sea quien sea', 'otros', 1],
    ['Cada uno tiene que arreglarse con lo suyo', 'otros', -1],
    ['El Estado tiene que estar para quien no puede', 'otros', 1, x => x.nv < 2],
    ['Con los impuestos se quedan los de siempre', 'norma', -1],
    ['Si nadie cumple, no hay pueblo que aguante', 'norma', 1],
    ['Las reglas las hacen los que no las cumplen', 'norma', -1, x => x.nv < 2],
    ['Antes se vivía mejor', 'nuevo', -1, x => x.edad > 50],
    ['Los más jóvenes lo van a hacer mejor', 'nuevo', 1],
    ['La tecnología nos va a dejar sin trabajo', 'nuevo', -1],
    ['Estudiar es lo único que nadie te puede sacar', 'lejos', 1, x => x.nv > 1],
    ['Se aprende más trabajando que estudiando', 'lejos', -1, x => x.nv < 2],
    ['Lo que tiene que pasar, pasa', 'lejos', -1],
    ['Uno es lo que hace con lo que le tocó', 'lejos', 1],
    ['Los contactos valen más que los títulos', 'gente', 1],
    ['Mejor pocos amigos y buenos', 'gente', -1],
    ['Las cosas se dicen de frente', 'habla', 1],
    ['Los problemas de la casa quedan en la casa', 'habla', -1],
    ['En el banco la plata no es del todo tuya', 'nuevo', -1, x => x.edad > 40],
    ['Un techo propio vale más que cualquier sueldo', 'lejos', 1],
    ['La salud es lo primero', 'nervio', 1],
    ['De todo se sale', 'nervio', -1],
    ['El campo le da de comer al pueblo', 'nuevo', -1],
    ['Quien da trabajo merece ganar más', 'riesgo', 1, x => x.nv > 1],
    ['Quien trabaja merece una parte más grande', 'otros', 1, x => x.nv < 2],
    ['Hay que disfrutar mientras se pueda', 'lejos', -1]
  ];
  const DIO = [
    ['cree en Dios, pero no va a misa', 5],
    ['cree a su manera', 3],
    ['no cree en Dios', 2],
    ['no se lo pregunta', 2]
  ];
  // lo que sueña: [cómo se dice, desde, hasta, cuánto pesa según cómo es y qué tiene, si ya lo logró, qué proyecto del motor lo encamina]
  const nenes = x => x.hijos,
    SUE = {
      estudiar: [
        'estudiar una carrera',
        14,
        34,
        x => (x.edad < 24 ? 1.2 : 0.4) * (0.25 + x.ori * 1.15) * (0.5 + x.r.lejos / 100),
        x => x.edu > 92,
        'estudiar'
      ],
      oficio: ['aprender bien un oficio y vivir de eso', 14, 45, x => 1.1 - x.ori * 0.25],
      negocio: ['abrir algo propio', 20, 60, x => (x.duenio ? 0 : 0.3 + x.r.riesgo / 80)],
      casa: ['tener casa propia', 22, 65, x => (x.alq ? 2.2 : 0), x => !x.alq],
      auto: ['tener un auto', 18, 70, x => (x.auto ? 0 : 0.7), x => x.auto],
      viaje: ['conocer otros lugares', 16, 82, x => 0.3 + x.r.nuevo / 130],
      pareja: ['tener una familia', 18, 40, x => (x.hijos || x.par ? 0 : 0.9), x => x.hijos],
      hijo: ['tener hijos', 20, 40, x => (x.par && !x.hijos ? 1.1 : 0), x => x.hijos],
      hijos: ['que los hijos lleguen más lejos', 24, 62, x => (nenes(x) ? 2 - x.ori * 0.2 : 0)],
      ascenso: ['crecer en su trabajo', 20, 58, x => (x.job ? 0.4 + x.r.tenaz / 120 : 0)],
      trabajo: ['conseguir un trabajo que dure', 18, 62, x => (x.busca ? 3 : 0), x => x.job],
      jubila: ['jubilarse con tranquilidad', 54, 90, x => (x.jub ? 0 : 2), x => x.jub],
      irse: ['probar suerte en otro lugar', 17, 40, x => (x.fijo ? 0 : 0.15 + x.r.nuevo / 200 + (x.busca ? 0.5 : 0))],
      tierra: ['tener un pedazo de campo', 22, 70, x => (x.campo ? 1.4 : 0.05)],
      salud: ['llegar bien a viejo', 60, 99, () => 1.2],
      nietos: ['ver crecer a los más chicos de la familia', 60, 99, () => 1.3],
      paz: ['quedarse en su casa y que nadie le falte', 62, 99, () => 1],
      animales: ['dedicarse a los animales', 5, 15, () => 1],
      pelota: ['jugar en un club grande', 5, 15, () => 1],
      camion: ['manejar camiones', 4, 13, x => 1.1 - x.ori * 0.3],
      curar: ['curar gente', 5, 16, x => 0.6 + x.ori * 0.3],
      banda: ['tocar en una banda', 9, 24, () => 0.7],
      ensena: ['enseñar', 5, 16, () => 0.7],
      igual: ['hacer lo mismo que hacen en su casa', 5, 16, () => 0.6],
      nada: ['', 0, 99, x => (x.edad < 14 ? 0.5 : cl(1.9 - x.r.lejos / 40, 0.1, 1.9))]
    };
  // qué hace cuando está mal. No le pasa a todo el mundo ni todas las veces
  const DEB = {
      bebida: ['toma de más', 1.5],
      juego: ['apuesta', 0.9],
      compras: ['compra cosas que no necesita', 1.5],
      horas: ['se tapa de trabajo', 1.3],
      encierro: ['se encierra y no habla con nadie', 1.9],
      enojo: ['se la agarra con los de su casa', 1.4],
      nada: ['', 1.1]
    },
    GASTA = {
      bebida: ['Empezó a tomar de más', 'Dejó de tomar de más'],
      juego: ['Empezó a apostar', 'Dejó de apostar'],
      compras: ['Empezó a comprar para no pensar', 'Dejó de comprar para no pensar']
    };
  // contradicciones: salen de lo que esa persona es de verdad, así que cambian si cambia su ficha
  const es = (k, v) => x => (v > 0 ? x.r[k] > 64 : x.r[k] < 36),
    y =
      (...f) =>
      x =>
        f.every(g => g(x)),
    cree = i => x => x.c.includes(i),
    CON = [
      ['cuida la plata, pero con sus gustos no se fija', y(es('plata', 1), x => x.gastos.length > 0)],
      ['pide que todos cumplan y se saltea lo que le molesta', y(es('norma', -1), cree(11))],
      ['dice que no le importa lo que piensan los demás, y le importa', y(es('terco', 1), es('nervio', 1))],
      ['quiere estar con gente y termina a las discusiones', y(es('gente', 1), es('habla', 1))],
      ['sueña en grande y larga todo por la mitad', y(es('lejos', 1), es('tenaz', -1))],
      ['ayuda a cualquiera y no sabe pedir ayuda', y(es('otros', 1), es('habla', -1))],
      ['aconseja calma y no duerme por los problemas', y(es('nervio', 1), es('habla', 1))],
      ['se queja de la rutina y no cambia nada', y(es('nuevo', -1), x => x.r.lejos > 45 && x.edad > 17)],
      ['quiere ahorrar y a fin de mes nunca queda nada', y(es('plata', -1), es('lejos', 1))],
      ['se anima con la plata de otros y no con la propia', y(es('riesgo', 1), es('plata', 1))],
      [
        'desconfía del Estado y espera que le resuelva',
        y(
          x => x.c.some(i => i === 10 || i === 12),
          x => x.nv < 2
        )
      ],
      ['dice que la familia está primero y llega siempre tarde', y(cree(6), x => x.job)],
      ['habla de cambiar de vida y le da miedo cambiar', y(es('riesgo', -1), x => ['irse', 'negocio', 'viaje', 'estudiar'].includes(x.s))],
      ['quiere que sus hijos estudien y no les pregunta qué quieren', x => x.s === 'hijos'],
      ['le molesta que le digan qué hacer y se lo dice a todos', y(es('terco', 1), es('habla', 1))],
      ['promete y después se olvida', y(es('otros', 1), es('tenaz', -1))],
      ['necesita compañía y no llama a nadie', y(es('gente', 1), es('habla', -1))],
      ['busca tranquilidad y se mete en todos los líos', y(es('gente', 1), es('nervio', -1), es('riesgo', 1))],
      ['critica a los que gastan y compra a escondidas', y(es('plata', 1), x => x.d === 'compras')],
      ['cumple con todos menos con su descanso', y(es('norma', 1), x => x.d === 'horas')],
      ['se enoja por lo mismo que hace', x => x.d === 'enojo'],
      ['dice que ya se le pasó y no se le pasó', x => x.d === 'encierro']
    ];

  // ───────── una persona nueva. ctx: { edad, nv (0 a 3), edu, padres: [fichas], hijos, par, job, alq, auto, campo, fijo, cura, diet } ─────────
  function hace(s, k, c) {
    const pa = (c.padres || []).filter(Boolean),
      r = {},
      e = c.edad,
      nv = c.nv === undefined ? 1 : c.nv,
      ed = c.edu === undefined ? 40 : c.edu,
      sesgo = {
        lejos: cl((ed - 45) / 5, -7, 9) + (nv - 1.5) * 3,
        nuevo: cl((38 - e) / 3.5, -11, 8),
        nervio: (1.5 - nv) * 2.5,
        plata: cl((e - 38) / 6, -5, 6),
        riesgo: cl((40 - e) / 5, -7, 5)
      };
    for (const q of RK) {
      const u = az(s, k + q) * 100 - 50,
        m = pa.length ? pa.reduce((t, f) => t + f.r[q], 0) / pa.length - 50 : 0;
      r[q] = Math.round(cl(50 + (pa.length ? 0.42 * m + 0.82 * u : u) + (sesgo[q] || 0), 0, 100));
    }
    const ori =
        c.ori !== undefined
          ? c.ori
          : pesa(
              s,
              k + 'ori',
              ORI.map((o, i) => [i, 1 / (1 + 2.2 * Math.abs(o[1] - cl(((ed - 25) / 22) * 0.5 + nv * 0.5, 0, 3)))])
            ),
      f = { r, g: [], c: [], o: ori };
    for (let i = 0, n = 2 + (az(s, k + 'ng') > 0.45 ? 1 : 0); i < 14 && f.g.length < n; i++) {
      const g = pa.length && az(s, k + 'gh' + i) < 0.22 ? uno(s, k + 'gp' + i, pa).g[i % 2] : Math.floor(az(s, k + 'g' + i) * GUS.length),
        z = GUS[g];
      if (z && !f.g.includes(g) && e >= z[1] && e <= z[2] && !(z[4] && z[4](c))) f.g.push(g);
    }
    f.c = e < 12 ? [] : creencias(s, k, f, c);
    f.t = pesa(
      s,
      k + 'dio',
      DIO.map((d, i) => [i, d[1]])
    );
    const debP = pa.map(p => p.d);
    f.d = c.fijo
      ? 'horas'
      : pesa(
          s,
          k + 'deb',
          Object.keys(DEB)
            .filter(d => !c.cura || !GASTA[d])
            .map(d => [
              d,
              DEB[d][1] *
                (debP.includes(d) && d !== 'nada' ? 2.4 : 1) *
                (d === 'horas' && r.tenaz > 60 ? 1.5 : 1) *
                (d === 'encierro' && r.gente < 40 ? 1.6 : 1) *
                (d === 'nada' && r.nervio < 35 ? 2 : 1)
            ])
        );
    f.s = suena(s, k, f, c);
    if (c.fijo) {
      for (const q of RK) r[q] = 50;
      r.nuevo = 74;
      f.c = [6, 27];
      f.s = 'negocio';
    }
    return f; // el del autor no se sortea
  }
  function creencias(s, k, f, c) {
    const x = { ...c, nv: c.nv === undefined ? 1 : c.nv },
      l = CRE.map((q, i) => [i, Math.pow(cl(0.5 + (q[2] * (f.r[q[1]] - 50)) / 80, 0.04, 1.2), 2) * (q[3] ? (q[3](x) ? 1.7 : 0.5) : 1)]),
      a = pesa(s, k + 'c1', l),
      b = pesa(
        s,
        k + 'c2',
        l.filter(q => q[0] !== a && CRE[q[0]][1] !== CRE[a][1])
      );
    return [a, b];
  }
  function suena(s, k, f, c) {
    const x = { ...c, r: f.r, ori: ORI[f.o][1], edad: c.edad };
    if (c.cura) return 'nada';
    return pesa(
      s,
      k + 'sue',
      Object.keys(SUE)
        .map(q => {
          const z = SUE[q];
          return [q, c.edad < z[1] || c.edad > z[2] || (z[4] && z[4](x)) ? 0 : Math.max(0, z[3](x))];
        })
        .filter(q => q[1] > 0)
        .concat([['nada', 0.01]])
    );
  }
  // cómo es la piel y el pelo: un hijo sale a los padres; quien no los tiene en el pueblo, a su número
  const tez0 = id => {
      const n = (id * 7919) % 9973,
        h = (m, q) => Math.floor(n / q) % m;
      return [h(20, 3) < 8 ? 0 : h(20, 3) < 14 ? 1 : h(20, 3) < 18 ? 2 : 3, h(6, 11)];
    },
    tez = p => p.ge || tez0(p.id);
  const hereda = (s, k, L) => {
    const a = L[0],
      b = L[1] || L[0],
      u = az(s, k + 'pi'),
      v = az(s, k + 'pe');
    return [
      Math.max(0, Math.min(3, Math.round((a[0] + b[0]) / 2 + (u - 0.5) * 1.3))),
      v < 0.47 ? a[1] : v < 0.94 ? b[1] : Math.floor(az(s, k + 'px') * 6)
    ];
  };

  // ───────── una familia nueva, sin mirar el pueblo. o: { nv, ya: Set de nombres usados } ─────────
  function familia(s, i, o = {}) {
    const k = 'fam' + i,
      nv =
        o.nv === undefined
          ? pesa(s, k + 'nv', [
              [0, 2],
              [1, 4],
              [2, 3],
              [3, 1]
            ])
          : o.nv,
      ap = o.ap || uno(s, k + 'ap', APE),
      ya = o.ya,
      l = [],
      tipo =
        o.tipo ||
        pesa(s, k + 'ti', [
          ['pareja', 2],
          ['hijos', 5],
          ['uno', 1.4],
          ['solo', 1.6],
          ['abuelos', 0.8],
          ['mayores', 1.2]
        ]);
    const pon = (rol, edad, mu, pa, ex) => {
      const q = k + '_' + l.length,
        tom = n => l.some(z => z.n === n) || (ya && ya.has(n + ' ' + ap)),
        n = nombre(s, q, edad, mu, tom);
      if (ya) ya.add(n + ' ' + ap);
      const P0 = pa || [],
        ed = edad < 18 ? Math.max(0, edad - 5) * 4 : Math.round(cl(18 + nv * 14 + az(s, q + 'ed') * 34, 12, 95));
      const c = {
        edad,
        nv,
        edu: ed,
        padres: P0.map(z => z.f),
        ori: P0.length ? oriDe(s, q, P0) : undefined,
        alq: az(s, k + 'al') < 0.4,
        busca: !!o.busca && edad >= 18 && edad < 65,
        jub: edad >= 65,
        ...ex
      };
      const p = { n, ap, mu: mu ? 1 : 0, edad, edu: ed, rol, pa: P0.map(z => l.indexOf(z)), f: hace(s, q, c) };
      p.ge = P0.length
        ? hereda(
            s,
            q,
            P0.map(z => z.ge)
          )
        : [
            pesa(s, q + 'pi', [
              [0, 8],
              [1, 6],
              [2, 4],
              [3, 2]
            ]),
            Math.floor(az(s, q + 'pe') * 6)
          ];
      l.push(p);
      return p;
    };
    const chicos = tipo === 'hijos' || tipo === 'uno' || tipo === 'abuelos',
      e0 = tipo === 'mayores' ? 62 + Math.floor(az(s, k + 'e') * 20) : (chicos ? 23 : 21) + Math.floor(az(s, k + 'e') * (o.max || 30)),
      m0 = az(s, k + 'mu') < 0.5,
      A = pon('a', e0, tipo === 'uno' ? az(s, k + 'mu') < 0.8 : m0, null, { par: tipo !== 'uno' && tipo !== 'solo', hijos: chicos }),
      B = ['pareja', 'hijos', 'abuelos', 'mayores'].includes(tipo)
        ? pon('b', Math.max(19, e0 + Math.round(az(s, k + 'eb') * 8 - 4)), !A.mu, null, { par: true, hijos: chicos })
        : null;
    if (chicos) {
      const n = pesa(s, k + 'nh', [
          [1, 5],
          [2, 4],
          [3, 1.5]
        ]),
        men = Math.min(A.edad, B ? B.edad : A.edad);
      let e = Math.min(17, Math.max(0, men - 19));
      for (let j = 0; j < n && e >= 0; j++) {
        e = Math.floor(az(s, k + 'eh' + j) * (e + 1));
        pon('hijo', e, az(s, k + 'mh' + j) < 0.5, [A, B].filter(Boolean));
        e -= 2;
      }
    }
    if (tipo === 'abuelos') {
      const g = pon('abuelo', Math.max(60, A.edad + 24 + Math.floor(az(s, k + 'ea') * 8)), az(s, k + 'ma') < 0.6);
      A.pa = [l.indexOf(g)];
    }
    return { ap, nv, tipo, l };
  }
  const oriDe = (s, k, pa) => {
    const e = pa.reduce((t, z) => t + (z.edu || 40), 0) / pa.length,
      q = cl((e - 25) / 20, 0, 3);
    return pesa(
      s,
      k + 'or',
      ORI.map((o, i) => [i, Math.pow(1 / (1 + Math.abs(o[1] - q)), 4)])
    );
  }; // para quien crece acá, lo que hacen sus padres se cuenta aparte
  // Una población entera, de cualquier tamaño: nadie se repite. La iglesia arranca siempre con doce; el primero es el del autor
  function puebla(s, n, o = {}) {
    const G = [],
      ya = new Set(['Santino Giampietro']);
    G.push({
      id: 0,
      fam: 0,
      n: 'Santino',
      ap: 'Giampietro',
      mu: 0,
      edad: 30,
      edu: 80,
      rol: 'a',
      pa: [],
      fijo: 1,
      f: hace(s, 'autor', { edad: 30, nv: 2, edu: 80, fijo: 1, diet: 'veg', job: true }),
      ge: [1, 0]
    });
    for (let i = 1; G.length < n; i++) {
      const F = familia(s, i, { ...o, ya }),
        b = G.length;
      for (const p of F.l) {
        if (G.length >= n) break;
        G.push({ ...p, id: G.length, fam: i, pa: p.pa.map(j => j + b) });
      }
    }
    doce(
      G,
      p => p.fam,
      p => p.edad,
      p => !!p.fijo,
      p => az(s, 'fe' + p.id)
    );
    return G;
  }
  function doce(G, casa, edad, primero, orden) {
    // los doce del comienzo: uno por casa mientras alcance, y después quien haya
    for (const p of G) p.fe = 0;
    const l = G.filter(p => edad(p) >= 18 && p.job !== 'igl').sort((a, b) => !!primero(b) - !!primero(a) || orden(b) - orden(a)),
      v = new Set(),
      el = [];
    for (const p of l)
      if (el.length < NUCLEO && !v.has(casa(p))) {
        v.add(casa(p));
        el.push(p);
      }
    for (const p of l) if (el.length < NUCLEO && !el.includes(p)) el.push(p);
    for (const p of el) p.fe = 2;
    return el;
  }

  // ───────── la misma ficha, adentro del pueblo ─────────
  const nivel = a =>
    ({ villa: 0, bajo: 0, medio: 1, alto: 3, country: 3 })[a.niv] === undefined
      ? 1
      : { villa: 0, bajo: 0, medio: 1, alto: 3, country: 3 }[a.niv];
  function contexto(W, p) {
    const a = W.a[p.h] || {};
    return {
      edad: p.age,
      nv: Math.min(3, nivel(a) + (nivel(a) === 1 && p.edu > 62 ? 1 : 0)),
      edu: p.edu,
      hijos: W.p.some(q => q.pa && q.pa.includes(p.id)),
      par: p.par !== undefined,
      job: !!p.job,
      busca: p.t === 'activo' && !p.job,
      jub: p.t === 'jubilado',
      alq: !!a.alq,
      auto: !!(a.dur && a.dur.auto),
      campo: [PAPEL.cooperativa, PAPEL.estancia].includes(p.job),
      duenio: !!(p.job && W.own[p.job] && W.own[p.job][p.h] > 0.1),
      fijo: p.fijo,
      cura: p.job === 'igl' || p.pos === 'Párroco',
      diet: p.diet
    };
  }
  const semi = W => (W.seed || 1) ^ (W.day ? W.az || 0 : 0); // quien nace o llega en otra copia con otra suerte es otra persona
  function padres(W, p) {
    // de quién es hijo, entre los que viven en su casa: solo se usa con la gente del comienzo
    const l = deCasa(W, p.h)
        .filter(q => q !== p && q.ap === p.ap && q.age - p.age >= 16 && q.age - p.age < 46)
        .sort((a, b) => a.age - b.age),
      a = l.find(q => q.par !== undefined) || l[0];
    if (!a || p.fijo) return [];
    const b = W.p.find(q => q.id === a.par);
    return [a.id, ...(b && b.age - p.age >= 15 ? [b.id] : [])];
  }
  function nueva(W, p, pa, f) {
    // completa a quien acaba de aparecer: nació, llegó o ya estaba
    if (pa && pa.length) p.pa = pa;
    const l = (p.pa || []).map(i => W.p.find(q => q.id === i)).filter(Boolean);
    if (l.length && !p.ge) p.ge = hereda(semi(W), 'p' + p.id, l.map(tez));
    if (f) p.fi = f;
    else {
      const c = contexto(W, p);
      if (l.length) {
        c.padres = l.map(q => q.fi);
        c.ori = oriDe(semi(W), 'p' + p.id, l);
      }
      p.fi = hace(semi(W), 'p' + p.id, c);
    }
    if (!p.an) p.an = { v: 0, w: '', d: W.day };
    return p;
  }
  function pon(W, ref) {
    // le da su ficha a quien no la tiene: al crear el pueblo y en partidas guardadas de antes
    const nuevos = W.p.some(p => !p.fi) || !W.fm,
      R = ref && ref !== W ? new Map(ref.p.map(p => [p.id, p])) : null;
    for (const p of W.p)
      if (!p.fi && !p.pa) {
        const l = padres(W, p);
        if (l.length) p.pa = l;
      }
    for (const p of W.p.slice().sort((a, b) => b.age - a.age || a.id - b.id))
      if (!p.fi) {
        const q = R && R.get(p.id);
        if (q && q.fi) {
          p.fi = structuredClone(q.fi);
          if (q.ge) p.ge = q.ge.slice();
          if (q.pa) p.pa = q.pa.slice();
          p.an = { v: 0, w: '', d: W.day };
        } else nueva(W, p);
      }
    if (!W.fm) {
      const l = W.p.filter(p => p.age >= 18);
      W.fm = Object.fromEntries(
        ['plata', 'otros', 'norma'].map(k => [k, +(l.reduce((t, p) => t + p.fi.r[k], 0) / Math.max(1, l.length)).toFixed(2)])
      );
    }
    if (nuevos) gustosCasa(W); /* abrir una partida que ya las tenía no cambia nada */ // fm: cómo era la gente al empezar. Lo propio de cada uno se mide contra eso
  }
  function gustosCasa(W) {
    // en qué se le va la plata a cada casa sale de los gustos de quienes viven ahí
    const L = {},
      T = ['rop', 'bar', 'tec', 'obr', 'via'],
      m = Object.fromEntries(T.map(t => [t, 0]));
    let n = 0;
    for (const p of W.p)
      if (p.fi && p.age >= 12) {
        const z = (L[p.h] = L[p.h] || { n: 0 }),
          w = p.age >= 18 ? 1 : 0.4;
        z.n += w;
        for (const g of p.fi.g) {
          const t = GUS[g][3];
          if (t) z[t] = (z[t] || 0) + w;
        }
      }
    for (const h in L) {
      n++;
      for (const t of T) m[t] += (L[h][t] || 0) / L[h].n;
    }
    const q = cul(W, 'cu_ten');
    for (const h in L)
      W.a[h].gus = Object.fromEntries(
        T.map(t => [
          t,
          +(
            cl(1 + 0.15 * (az(W.seed, t + h) * 2 - 1) + 0.6 * ((L[h][t] || 0) / L[h].n - m[t] / n), 0.5, 1.8) *
            (t === 'rop' || t === 'tec' ? 1 + 0.3 * q : 1)
          ).toFixed(3)
        ])
      );
  }

  // ───────── la cultura: cada uno la toma o la discute según cómo es ─────────
  const toma = p => cl(1.05 - (p.fi ? p.fi.r.terco : 50) / 95 + (p.age < 30 ? 0.12 : p.age > 60 ? -0.1 : 0), -0.1, 1),
    cul = (W, k) => ((W.r[k] === undefined ? 50 : W.r[k]) - 50) / 50; // de -1 a 1; 0 es como se vive hoy
  const LLEVA = {
    norma: [['cu_pal', 38]],
    plata: [
      ['cu_aho', 36],
      ['cu_ten', -32]
    ],
    otros: [['cu_vec', 38]],
    lejos: [['cu_aho', 14]]
  };
  const hoy = (W, p, k) => {
    const v = p.fi ? p.fi.r[k] : 50,
      l = LLEVA[k];
    if (!l) return v;
    let d = 0;
    for (const [c, w] of l) d += cul(W, c) * w;
    return d ? cl(v + d * toma(p), 0, 100) : v;
  }; // el rasgo propio, corrido por lo que se vive alrededor
  const frases = (W, p) =>
    RK.map(k => {
      const v = hoy(W, p, k);
      return [k, v, v < 32 ? RAS[k][1] : v > 68 ? RAS[k][3] : RAS[k][2]];
    })
      .filter(q => q[2] && !(p.fijo && q[0] === 'norma'))
      .sort((a, b) => Math.abs(b[1] - 50) - Math.abs(a[1] - 50))
      .map(q => q[2]);
  const casa = (W, h, k) => {
    let t = 0,
      n = 0;
    for (const p of W.p)
      if (p.h === h && p.age >= 18 && p.fi) {
        t += hoy(W, p, k);
        n++;
      }
    return n ? t / n : 50;
  }; // el promedio de los adultos de una casa
  const gasto = (W, h) => {
    let t = 0,
      n = 0;
    for (const p of W.p)
      if (p.h === h && p.age >= 18 && p.fi) {
        t += (W.fm.plata - hoy(W, p, 'plata')) * 0.0016 + (p.an ? p.an.v * 0.0003 : 0);
        n++;
      }
    return n ? t / n : 0;
  }; // cuánto más o menos que lo común gasta una casa por ser quienes son
  const mano = (W, h, kin) =>
    cl(1 + (casa(W, h, 'otros') - W.fm.otros) / 91, 0.4, 1.6) * (1 + (kin ? 0.5 * cul(W, 'cu_fam') : 0.6 * cul(W, 'cu_vec'))); // cuánto se estira para dar una mano
  const palabra = (W, h) => cl(1 + (casa(W, h, 'norma') - W.fm.norma) / 100, 0.4, 1.6); // con cuántas ganas devuelve lo que le prestó otra casa
  const perdon = (W, h) => (Math.max(0, cul(W, 'cu_per')) * casa(W, h, 'otros')) / 100;

  // ───────── el ánimo: sube y baja con lo que pasa, y con el tiempo vuelve ─────────
  function siente(W, p, x, w) {
    if (!p || !p.fi || p.age < 5) return;
    const n = p.fi.r.nervio / 100,
      a = p.an || (p.an = { v: 0, w: '', d: W.day });
    a.v = cl(a.v + x * (x < 0 ? 0.6 + 0.8 * n : 1.25 - 0.5 * n), -100, 100);
    if (w && Math.abs(x) >= 5) {
      a.w = w;
      a.d = W.day;
    }
  }
  const cerca = (W, p) => {
    const o = new Set();
    for (const l of [W.fam, W.fr])
      for (const f of l)
        if (f[0] === p.id) o.add(f[1]);
        else if (f[1] === p.id) o.add(f[0]);
    return o;
  };
  function pierde(W, p) {
    const c = new Set(),
      a = new Set();
    for (const f of W.fam) if (f.includes(p.id)) c.add(f[0] === p.id ? f[1] : f[0]);
    for (const f of W.fr) if (f.includes(p.id)) a.add(f[0] === p.id ? f[1] : f[0]);
    for (const q of W.p)
      if (q !== p) {
        const d = q.h === p.h || q.par === p.id || (q.pa && q.pa.includes(p.id)) || (p.pa && p.pa.includes(q.id));
        if (d) siente(W, q, -58, 'murió ' + p.n);
        else if (c.has(q.id)) siente(W, q, -26, 'murió ' + p.n);
        else if (a.has(q.id)) siente(W, q, -13, 'murió ' + p.n);
      }
  }
  const anota = (W, p, x) => {
    p.dj = [{ d: W.day, x, l: '', f: 1 }, ...(p.dj || [])].slice(0, 5);
  };
  function animos(W) {
    // una vez por mes
    const lz = {},
      casaV = {};
    for (const l of [W.fam, W.fr]) for (const f of l) for (const i of f) lz[i] = (lz[i] || 0) + 1;
    for (const p of W.p) if (p.an) (casaV[p.h] = casaV[p.h] || []).push(p.an.v);
    const echados = new Set();
    for (const p of W.p) if (p.an && p.an.j && !p.job && p.t === 'activo') echados.add(p.h);
    for (const h in W.a) {
      const a = W.a[h];
      if (a.k !== 'hogar' || !a.np) continue;
      const r = (a.y || 0) / W.cpi;
      a.yr = a.yr === undefined ? r : a.yr + (r - a.yr) * 0.1;
    }
    for (const p of W.p) {
      if (!p.fi || p.age < 5) continue;
      const a = W.a[p.h],
        f = p.fi,
        z = p.an || (p.an = { v: 0, w: '', d: W.day }),
        r = f.r,
        adu = p.age >= 18,
        tr = cul(W, 'cu_tra'),
        te = cul(W, 'cu_ten'),
        t = toma(p);
      const vuelve = cl(
        0.17 +
          r.tenaz * 0.0008 +
          Math.min(0.08, (lz[p.id] || 0) * 0.014) +
          0.06 * cul(W, 'cu_dom') * t -
          (f.d === 'encierro' && z.v < -20 ? 0.06 : 0) -
          (z.be || 0) * 0.08,
        0.05,
        0.5
      );
      z.v *= 1 - vuelve;
      const c = casaV[p.h],
        m = sum(c) / c.length;
      z.v += (m - z.v) * 0.06 + (dice(W, 'an' + p.id) - 0.5) * 9;
      if (z.j !== undefined) {
        if (z.j && !p.job && p.t === 'activo') siente(W, p, -36 * (1 + 0.4 * tr * t), 'perdió el trabajo');
        else if (!z.j && p.job) siente(W, p, 30, 'consiguió trabajo');
        else if (z.t !== 'jubilado' && p.t === 'jubilado') siente(W, p, r.gente > 55 ? -12 : 10, 'dejó de trabajar');
        else if (p.t === 'activo' && !p.job && p.un > 1)
          siente(W, p, -4 * (1 + 0.4 * tr * t), z.v < -8 ? '' : 'busca trabajo y no consigue');
      }
      if (echados.has(p.h) && p.job) siente(W, p, -8, 'en su casa alguien se quedó sin trabajo');
      const q = a.yr ? (a.y || 0) / W.cpi / a.yr - 1 : 0;
      if (adu && q < -0.18) siente(W, p, -6 * (1 + 0.5 * te * t), 'entra menos plata en su casa');
      else if (adu && q > 0.25) siente(W, p, 4);
      if (adu && a.cov < 0.85) siente(W, p, -7, 'no les alcanza para la compra');
      if (adu && a.loan + a.hipo * 0.1 + (a.card || 0) > 4 * (a.fijo || 400)) siente(W, p, -3, '');
      if (p.sick) siente(W, p, -6, 'está mal de salud');
      if (tr > 0 && p.job) z.v -= 1.6 * tr * t;
      for (const o of W.p)
        if (o.h === p.h && o.age === 0 && o.pa && o.pa.includes(p.id) && W.day - o.since < 32) siente(W, p, 30, 'nació ' + o.n);
      z.j = p.job ? 1 : 0;
      z.t = p.t;
      if (Math.abs(z.v) < 9) z.w = '';
      flaquea(W, p, z, lz[p.id] || 0);
      persigue(W, p, a);
    }
    for (const p of W.p)
      if (p.an && p.an.v < -35 && p.fi.d === 'enojo') for (const q of W.p) if (q.h === p.h && q !== p) siente(W, q, -3, '');
    gustosCasa(W);
  }
  function flaquea(W, p, z, lz) {
    // algunos, cuando están mal, se tapan con algo. No todos, ni siempre, y se puede salir
    const d = p.fi.d,
      G = GASTA[d];
    if (!G || p.fijo || p.age < 18 || p.job === 'igl') {
      delete z.be;
      return;
    }
    const b = z.be || 0,
      r = p.fi.r;
    let n = b;
    if (z.v < -28 && dice(W, 'cae' + p.id) < 0.22 + r.nervio / 400) n = Math.min(1, b + 0.35);
    else if (b && z.v > -14 && dice(W, 'sale' + p.id + 'b') < 0.3 + r.tenaz / 300 + Math.min(0.15, lz * 0.03)) n = Math.max(0, b - 0.3);
    if (n < 0.06) n = 0;
    if (!b && n) anota(W, p, G[0]);
    if (b && !n) {
      anota(W, p, G[1]);
      siente(W, p, 8, '');
    }
    if (n) {
      z.be = +n.toFixed(2);
      if (d !== 'compras') z.v = Math.max(-100, z.v - 3 * n);
    } else delete z.be;
  }
  function persigue(W, p, a) {
    // con el tiempo el sueño se cumple, se deja o cambia por otro
    if (p.job === 'igl' || p.age < 6) return;
    const f = p.fi,
      S0 = SUE[f.s] || SUE.nada,
      x = { ...contexto(W, p), r: f.r, ori: ORI[f.o][1] },
      listo = S0[4] && S0[4](x),
      k = 'p' + p.id + '_' + Math.floor(W.day / 30);
    if (p.age >= 12 && !f.c.length) f.c = creencias(semi(W), 'p' + p.id, f, x);
    if (listo && f.s !== 'nada') {
      siente(W, p, 18, 'logró lo que quería: ' + S0[0]);
      anota(W, p, 'Logró lo que quería: ' + S0[0]);
      f.s = suena(semi(W), k, f, x);
      return;
    }
    if (p.age < S0[1] || p.age > S0[2] || (f.s !== 'nada' && !S0[3](x)) || dice(W, 'otro' + p.id) < 0.008 * (1.4 - f.r.tenaz / 100))
      f.s = suena(semi(W), k, f, x);
    if (f.s === 'estudiar' && !p.pl && !p.fijo && a.dep > (a.fijo || 400) * 0.8 && dice(W, 'est' + p.id) < 0.02 + f.r.tenaz / 1400) {
      planea(W, p, { k: 'estudiar', x: '' });
      if (p.pl) anota(W, p, 'Se puso a estudiar');
    } else if (p.pl && p.pl.k === 'estudiar' && p.pl.x === '' && p.an.v < -30 && dice(W, 'larga' + p.id) < 0.16 - f.r.tenaz / 800) {
      delete p.pl;
      anota(W, p, 'Dejó de estudiar');
    }
  }
  // lo que se va por ahí cada mes: [cuánto, a quién se le paga, con qué nombre]
  const tapa = (W, h) => {
    const o = [],
      a = W.a[h];
    for (const p of W.p)
      if (p.h === h && p.an && p.an.be) {
        const x = Math.min(Math.max(a.y, 0) * 0.1, (a.fijo || 400) * 0.3) * p.an.be;
        if (x > 0.5) o.push([x, TENTA[p.fi.d], { bebida: 'Bebida', juego: 'Apuestas y vicios', compras: 'Compras por impulso' }[p.fi.d]]);
      }
    return o;
  };
  const seLeVa = (W, h) => {
    let t = 0;
    for (const q of tapa(W, h)) t += q[0];
    return t;
  };
  const brio = (W, p) => {
    const z = p.an;
    if (!z || !p.fi) return 1;
    const v = z.v;
    return cl(
      1 +
        (v < 0 ? v * (p.fi.d === 'horas' ? 0.0005 : 0.0013) : v * 0.0006) -
        (p.fi.d === 'compras' ? 0 : (z.be || 0) * 0.07) +
        0.035 * cul(W, 'cu_tra') * toma(p),
      0.75,
      1.1
    );
  }; // con cuántas ganas trabaja hoy
  const ganas = p => (p.an && p.an.v < -30 ? (p.fi && p.fi.d === 'encierro' ? 0.55 : 0.75) : 1); // quien está mal se entera de menos búsquedas

  // ───────── cómo se cuenta ─────────
  const o_a = p => (mujer(p) ? 'a' : 'o'),
    humor = p => {
      const v = p.an ? p.an.v : 0;
      return v < -60
        ? 'está muy mal'
        : v < -30
          ? `anda desanimad${o_a(p)}`
          : v < -13
            ? `está algo decaíd${o_a(p)}`
            : v <= 14
              ? 'anda como siempre'
              : v < 38
                ? 'anda de buen humor'
                : `está entusiasmad${o_a(p)}`;
    };
  const animo = p => {
    const z = p.an,
      w = z && Math.abs(z.v) > 13 && z.w;
    return !w ? humor(p) : `${humor(p)} ${/^(entra|no |está|en su|busca)/.test(w) ? 'porque' : 'desde que'} ${w}`;
  };
  const recae = p =>
    p.an && p.an.be ? { bebida: 'está tomando de más', juego: 'está apostando', compras: 'está comprando para no pensar' }[p.fi.d] : '';
  function contra(W, p) {
    const f = p.fi;
    if (!f || p.age < 13) return '';
    const x = { ...contexto(W, p), ...f, gastos: f.g.map(g => GUS[g][3]).filter(Boolean) },
      n = CON.length - 2,
      L = CON.filter(c => c[1](x)),
      l = L.some(c => CON.indexOf(c) < n) ? L.filter(c => CON.indexOf(c) < n) : L;
    /* las dos últimas, solo si no hay otra */ return l.length ? l[Math.floor(az(W.seed, 'con' + p.id) * l.length)][0] : '';
  }
  const mira = p => {
    const v = p.fi.r.lejos;
    return p.age < 12
      ? ''
      : v < 32
        ? 'No hace planes: ve qué trae cada día'
        : v > 68
          ? 'Piensa a varios años'
          : 'Hace planes de un mes para otro';
  };
  function cuenta(W, p) {
    // todo lo que dice la ficha, ya en palabras
    const f = p.fi;
    if (!f) return null;
    const pa = (p.pa || []).map(i => W.p.find(q => q.id === i)).filter(Boolean);
    return {
      de: pa.length ? '' : ORI[f.o][0],
      pa,
      es: frases(W, p).slice(0, 5),
      gusta: f.g.map(g => GUS[g][0]),
      cree: f.c.map(c => CRE[c][0]),
      dios: p.job === 'igl' ? '' : p.fe ? 'es católic' + o_a(p) + ' y va a misa' : p.age < 12 ? '' : DIO[f.t][0],
      sueno: (SUE[f.s] || SUE.nada)[0],
      mira: mira(p),
      contra: contra(W, p),
      mal: p.age < 16 ? '' : DEB[f.d][0],
      hoy: animo(p),
      recae: recae(p),
      x: f.x || ''
    };
  }
  const junta = l => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1]);
  function papel(W, p) {
    // lo que lee su agente de IA para ponerse en su lugar
    const c = cuenta(W, p);
    if (!c) return '';
    return (
      [
        c.pa.length
          ? `Hij${o_a(p)} de ${junta(c.pa.map(q => `${q.n} (${q.job ? q.pos.toLowerCase() : q.t === 'jubilado' ? 'jubilad' + o_a(q) : 'sin empleo'})`))}`
          : 'Viene ' + c.de,
        c.gusta.length && 'Gustos: ' + junta(c.gusta),
        c.cree.length && 'Piensa: ' + c.cree.map(q => `«${q}»`).join(' y '),
        c.dios && c.dios[0].toUpperCase() + c.dios.slice(1),
        c.sueno && 'Quisiera ' + c.sueno,
        c.mira,
        c.contra && 'Contradicción: ' + c.contra,
        c.mal && `Cuando está mal, ${c.mal}`,
        `Hoy ${c.hoy}${c.recae ? ' y ' + c.recae : ''}`,
        c.x && `Además: ${c.x}`
      ]
        .filter(Boolean)
        .join('. ') + '.'
    );
  }
  function edita(W, p, d) {
    // cambia la ficha a mano. Los límites del personaje fijo valen también acá
    if (!p || !p.fi) return false;
    const f = p.fi;
    let n = 0;
    for (const k in d.r || {})
      if (RAS[k] && Number.isFinite(+d.r[k])) {
        f.r[k] = Math.round(cl(+d.r[k], 0, 100));
        n++;
      }
    if (d.s !== undefined && SUE[d.s]) {
      f.s = d.s;
      n++;
    }
    if (d.d !== undefined && DEB[d.d] && !p.fijo && p.job !== 'igl') {
      f.d = d.d;
      if (p.an) delete p.an.be;
      n++;
    }
    if (Array.isArray(d.g)) {
      f.g = [...new Set(d.g.map(Number))].filter(g => GUS[g] && !(GUS[g][4] && GUS[g][4](p))).slice(0, 3);
      n++;
    }
    if (Array.isArray(d.c)) {
      f.c = [...new Set(d.c.map(Number))].filter(c => CRE[c]).slice(0, 2);
      n++;
    }
    if (d.x !== undefined) {
      f.x = String(d.x).slice(0, 600).trim();
      if (!f.x) delete f.x;
      n++;
    }
    if (n) gustosCasa(W);
    return n > 0;
  }
  const opciones = p => ({
    s: Object.entries(SUE)
      .filter(([k, z]) => k === 'nada' || (p.age >= z[1] && p.age <= z[2]))
      .map(([k, z]) => [k, z[0] || 'nada en especial']),
    d: Object.entries(DEB).map(([k, z]) => [k, z[0] || 'nada en especial']),
    g: GUS.map((z, i) => [i, z[0], z])
      .filter(q => p.age >= q[2][1] && p.age <= q[2][2] && !(q[2][4] && q[2][4](p)))
      .map(q => [q[0], q[1]]),
    c: CRE.map((z, i) => [i, z[0]])
  });
  return {
    az,
    RAS,
    NOM,
    APE,
    GUS,
    CRE,
    SUE,
    DEB,
    hace,
    familia,
    puebla,
    doce,
    nueva,
    pon,
    tez,
    gustosCasa,
    hoy,
    frases,
    casa,
    gasto,
    mano,
    palabra,
    perdon,
    cul,
    toma,
    siente,
    pierde,
    animos,
    tapa,
    seLeVa,
    brio,
    ganas,
    humor,
    animo,
    recae,
    cuenta,
    papel,
    contra,
    edita,
    opciones,
    nombre,
    uno,
    az,
    cerca
  };
})();
