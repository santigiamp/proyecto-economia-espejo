/* Economía Espejo · Quién es cada persona: nombre, familia, carácter, gustos, creencias, sueño y ánimo.
   Tres capas separadas: la ficha (de cada uno), la cultura (compartida, palancas cu_*) y las leyes (del Gobierno, en leyes.js y libre.js).
   La ficha y la cultura inclinan lo que cada uno hace; no lo obligan. Todo sale de la semilla y del número de cada persona, así que la misma semilla da la misma gente.
   hace() y familia() no miran el pueblo: sirven igual para una persona o para una ciudad entera (ver puebla). */
'use strict';

const Ficha = (() => {
  const azar = (semilla, clave) => {
    let mezcla = Math.imul((semilla | 0) + 77, 2654435761);
    for (let i = 0; i < clave.length; i++) mezcla = Math.imul(mezcla ^ clave.charCodeAt(i), 16777619);
    mezcla ^= mezcla >>> 15;
    mezcla = Math.imul(mezcla, 2246822507);
    mezcla ^= mezcla >>> 13;
    mezcla = Math.imul(mezcla, 3266489909);
    mezcla ^= mezcla >>> 16;
    return (mezcla >>> 0) / 4294967296;
  }; // azar en [0,1): depende de la semilla y de la clave, nunca del día
  const uno = (semilla, clave, lista) => lista[Math.floor(azar(semilla, clave) * lista.length)],
    acota = (x, minimo, maximo) => (x < minimo ? minimo : x > maximo ? maximo : x);
  const pesa = (semilla, clave, lista) => {
    let total = 0;
    for (const x of lista) total += x[1];
    let resto = azar(semilla, clave) * total;
    for (const x of lista) if ((resto -= x[1]) < 0) return x[0];
    return lista[lista.length - 1][0];
  }; // elige con pesos: [[valor, peso]…]

  // ───────── nombres: según la época en que nació cada uno ─────────
  const palabras = texto => texto.split(' ');
  const NOM = {
    // [mujeres, varones] de 60 o más, de 28 a 59 y menores
    may: [
      palabras(
        'Elsa Nélida Norma Marta Susana Teresa Alicia Mirta Graciela Beatriz Olga Irma Delia Haydée Ester Nilda Elena Rosa Blanca Juana Zulma Angélica Aída Hilda Raquel Noemí Matilde Amalia Lidia Emilia'
      ),
      palabras(
        'Héctor Alberto Oscar Raúl Jorge Carlos Rubén Osvaldo Ernesto Alfredo Norberto Ramón Aldo Omar Roberto Horacio Enrique Hugo Orlando Abel Eduardo Francisco Néstor Víctor Armando Domingo Nicanor Eugenio Rodolfo Ángel'
      )
    ],
    ad: [
      palabras(
        'Mariana Paola Verónica Carina Lorena Natalia Romina Gabriela Valeria Andrea Silvina Claudia Yanina Cecilia Laura Karina Soledad Analía Vanesa Belén Daniela Marcela Sandra Florencia Jimena Luciana Eugenia Patricia Viviana Noelia'
      ),
      palabras(
        'Diego Pablo Martín Sergio Gustavo Marcelo Darío Fabián Cristian Leandro Matías Iván Federico Hernán Ariel Javier Mauricio Esteban Germán Walter Damián Adrián Gastón Rodrigo Maximiliano Claudio Guillermo Emanuel Ezequiel Sebastián'
      )
    ],
    jov: [
      palabras(
        'Emma Isabella Catalina Alma Lola Juana Clara Malena Martina Julieta Renata Abril Olivia Guadalupe Milagros Camila Delfina Agustina Candela Ámbar Pilar Nahir Lucía Josefina Bianca Zoe Morena Victoria Jazmín Ema'
      ),
      palabras(
        'Mateo Benicio Felipe Bautista Ciro Simón Valentino Lorenzo Thiago Santino Joaquín Lautaro Benjamín Bruno Tomás Facundo Francisco Gael Dante León Ignacio Nicolás Juan Salvador Valentín Ramiro Tobías Julián Franco Manuel'
      )
    ]
  };
  const APE = palabras(
    'Abalos Acuña Aguirre Alarcón Albornoz Alegre Almada Altamirano Amaya Andrada Aquino Arce Arias Ávalos Ayala Barreto Barrios Basualdo Bazán Bravo Bustos Caballero Cáceres Campos Cardozo Carranza Carrizo Castillo Cejas Céspedes Cisneros Contreras Olivares Coria Correa Cuello Dávila Delgado Duarte Escobar Escudero Espinoza Farías Fernández Figueroa Fleitas Flores Franco Funes Galarza Gallardo Galván Gamarra Garay Gauna Giménez Godoy Guerra Guevara Gutiérrez Guzmán Heredia Iglesias Insaurralde Jara Lanús Ledesma Leguizamón Leiva Lencina Lescano Lezcano Lucero Luna Maciel Maidana Maldonado Mansilla Mareco Márquez Medina Mejía Méndez Zurita Meza Miño Miranda Molina Monzón Morales Moyano Muñoz Navarro Nieva Núñez Ocampo Ojeda Olivera Orellana Ortega Ortiz Oviedo Páez Palacios Paz Pedraza Peralta Pereyra Pintos Pizarro Ponce Portillo Quintana Quinteros Quiroga Ramírez Reynoso Ríos Rivero Robledo Rojas Roldán Rolón Romano Rosales Ruiz Saavedra Salas Salinas Sandoval Segovia Silva Soria Sosa Soto Suárez Tapia Toledo Torres Valdez Varela Vargas Vázquez Vega Velázquez Vera Verón Vidal Villalba Zárate Zelaya Bianchi Rossi Ferrari Moretti Conti Gallo Marino Ricci Galli Rinaldi Weber Schmidt Keller Wagner Novak Kowalski Haddad Nasser Khoury Dubois Laurent Etcheverry Iriarte Goñi Ugarte Zabala'
  );
  const epoca = edad => (edad >= 60 ? 'may' : edad >= 28 ? 'ad' : 'jov');
  function nombre(semilla, clave, edad, esMujer, estaTomado) {
    // estaTomado(n): si ese nombre ya lo tiene alguien. Solo cuando no queda otra se agrega un segundo nombre
    const nombres = NOM[epoca(edad)][esMujer ? 0 : 1],
      primero = Math.floor(azar(semilla, clave + 'n') * nombres.length);
    let elegido = nombres[primero];
    if (!estaTomado) return elegido;
    for (let j = 0; j < nombres.length; j++) {
      elegido = nombres[(primero + j * 7) % nombres.length];
      if (!estaTomado(elegido)) return elegido;
    }
    const todos = [...NOM.may[esMujer ? 0 : 1], ...NOM.ad[esMujer ? 0 : 1], ...NOM.jov[esMujer ? 0 : 1]];
    for (let j = 0; j < 400; j++) {
      const pila = uno(semilla, clave + 'a' + j, nombres),
        segundo = uno(semilla, clave + 'b' + j, todos);
      if (pila !== segundo && !estaTomado(pila + ' ' + segundo)) return pila + ' ' + segundo;
    }
    return elegido;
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
    RASGOS = Object.keys(RAS);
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
    ['los asados con amigos', 18, 90, 'bar', persona => persona.diet === 'veg'],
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
      nada: ['', 0, 99, x => (x.edad < 14 ? 0.5 : acota(1.9 - x.r.lejos / 40, 0.1, 1.9))]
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
  const rasgoMarcado = (rasgo, sentido) => x => (sentido > 0 ? x.r[rasgo] > 64 : x.r[rasgo] < 36),
    y =
      (...condiciones) =>
      x =>
        condiciones.every(g => g(x)),
    cree = i => x => x.c.includes(i),
    CON = [
      ['cuida la plata, pero con sus gustos no se fija', y(rasgoMarcado('plata', 1), x => x.gastos.length > 0)],
      ['pide que todos cumplan y se saltea lo que le molesta', y(rasgoMarcado('norma', -1), cree(11))],
      ['dice que no le importa lo que piensan los demás, y le importa', y(rasgoMarcado('terco', 1), rasgoMarcado('nervio', 1))],
      ['quiere estar con gente y termina a las discusiones', y(rasgoMarcado('gente', 1), rasgoMarcado('habla', 1))],
      ['sueña en grande y larga todo por la mitad', y(rasgoMarcado('lejos', 1), rasgoMarcado('tenaz', -1))],
      ['ayuda a cualquiera y no sabe pedir ayuda', y(rasgoMarcado('otros', 1), rasgoMarcado('habla', -1))],
      ['aconseja calma y no duerme por los problemas', y(rasgoMarcado('nervio', 1), rasgoMarcado('habla', 1))],
      ['se queja de la rutina y no cambia nada', y(rasgoMarcado('nuevo', -1), x => x.r.lejos > 45 && x.edad > 17)],
      ['quiere ahorrar y a fin de mes nunca queda nada', y(rasgoMarcado('plata', -1), rasgoMarcado('lejos', 1))],
      ['se anima con la plata de otros y no con la propia', y(rasgoMarcado('riesgo', 1), rasgoMarcado('plata', 1))],
      [
        'desconfía del Estado y espera que le resuelva',
        y(
          x => x.c.some(i => i === 10 || i === 12),
          x => x.nv < 2
        )
      ],
      ['dice que la familia está primero y llega siempre tarde', y(cree(6), x => x.job)],
      [
        'habla de cambiar de vida y le da miedo cambiar',
        y(rasgoMarcado('riesgo', -1), x => ['irse', 'negocio', 'viaje', 'estudiar'].includes(x.s))
      ],
      ['quiere que sus hijos estudien y no les pregunta qué quieren', x => x.s === 'hijos'],
      ['le molesta que le digan qué hacer y se lo dice a todos', y(rasgoMarcado('terco', 1), rasgoMarcado('habla', 1))],
      ['promete y después se olvida', y(rasgoMarcado('otros', 1), rasgoMarcado('tenaz', -1))],
      ['necesita compañía y no llama a nadie', y(rasgoMarcado('gente', 1), rasgoMarcado('habla', -1))],
      [
        'busca tranquilidad y se mete en todos los líos',
        y(rasgoMarcado('gente', 1), rasgoMarcado('nervio', -1), rasgoMarcado('riesgo', 1))
      ],
      ['critica a los que gastan y compra a escondidas', y(rasgoMarcado('plata', 1), x => x.d === 'compras')],
      ['cumple con todos menos con su descanso', y(rasgoMarcado('norma', 1), x => x.d === 'horas')],
      ['se enoja por lo mismo que hace', x => x.d === 'enojo'],
      ['dice que ya se le pasó y no se le pasó', x => x.d === 'encierro']
    ];

  // cada rasgo se sortea, tirando a lo de los padres y a lo que empujan la edad, la casa y el estudio
  function sorteaRasgos(semilla, clave, { deLosPadres, edad, estrato, estudios }) {
    const rasgos = {},
      sesgo = {
        lejos: acota((estudios - 45) / 5, -7, 9) + (estrato - 1.5) * 3,
        nuevo: acota((38 - edad) / 3.5, -11, 8),
        nervio: (1.5 - estrato) * 2.5,
        plata: acota((edad - 38) / 6, -5, 6),
        riesgo: acota((40 - edad) / 5, -7, 5)
      };
    for (const rasgo of RASGOS) {
      const propio = azar(semilla, clave + rasgo) * 100 - 50,
        heredado = deLosPadres.length ? deLosPadres.reduce((t, f) => t + f.r[rasgo], 0) / deLosPadres.length - 50 : 0;
      rasgos[rasgo] = Math.round(acota(50 + (deLosPadres.length ? 0.42 * heredado + 0.82 * propio : propio) + (sesgo[rasgo] || 0), 0, 100));
    }
    return rasgos;
  }
  // ───────── una persona nueva. vida: { edad, nv (0 a 3), edu, padres: [fichas], hijos, par, job, alq, auto, campo, fijo, cura, diet } ─────────
  function hace(semilla, clave, vida) {
    const deLosPadres = (vida.padres || []).filter(Boolean),
      edad = vida.edad,
      estrato = vida.nv === undefined ? 1 : vida.nv,
      estudios = vida.edu === undefined ? 40 : vida.edu;
    const rasgos = sorteaRasgos(semilla, clave, { deLosPadres, edad, estrato, estudios });
    const ori =
        vida.ori !== undefined
          ? vida.ori
          : pesa(
              semilla,
              clave + 'ori',
              ORI.map((origen, i) => [i, 1 / (1 + 2.2 * Math.abs(origen[1] - acota(((estudios - 25) / 22) * 0.5 + estrato * 0.5, 0, 3)))])
            ),
      ficha = { r: rasgos, g: [], c: [], o: ori };
    for (let i = 0, cuantos = 2 + (azar(semilla, clave + 'ng') > 0.45 ? 1 : 0); i < 14 && ficha.g.length < cuantos; i++) {
      const gusto =
          deLosPadres.length && azar(semilla, clave + 'gh' + i) < 0.22
            ? uno(semilla, clave + 'gp' + i, deLosPadres).g[i % 2]
            : Math.floor(azar(semilla, clave + 'g' + i) * GUS.length),
        z = GUS[gusto];
      if (z && !ficha.g.includes(gusto) && edad >= z[1] && edad <= z[2] && !(z[4] && z[4](vida))) ficha.g.push(gusto);
    }
    ficha.c = edad < 12 ? [] : creencias(semilla, clave, ficha, vida);
    ficha.t = pesa(
      semilla,
      clave + 'dio',
      DIO.map((d, i) => [i, d[1]])
    );
    const viciosPadres = deLosPadres.map(p => p.d);
    ficha.d = vida.fijo
      ? 'horas'
      : pesa(
          semilla,
          clave + 'deb',
          Object.keys(DEB)
            .filter(d => !vida.cura || !GASTA[d])
            .map(vicio => [
              vicio,
              DEB[vicio][1] *
                (viciosPadres.includes(vicio) && vicio !== 'nada' ? 2.4 : 1) *
                (vicio === 'horas' && rasgos.tenaz > 60 ? 1.5 : 1) *
                (vicio === 'encierro' && rasgos.gente < 40 ? 1.6 : 1) *
                (vicio === 'nada' && rasgos.nervio < 35 ? 2 : 1)
            ])
        );
    ficha.s = suena(semilla, clave, ficha, vida);
    if (vida.fijo) {
      for (const rasgo of RASGOS) rasgos[rasgo] = 50;
      rasgos.nuevo = 74;
      ficha.c = [6, 27];
      ficha.s = 'negocio';
    }
    return ficha; // el del autor no se sortea
  }
  function creencias(semilla, clave, ficha, vida) {
    const x = { ...vida, nv: vida.nv === undefined ? 1 : vida.nv },
      lista = CRE.map((creencia, i) => [
        i,
        Math.pow(acota(0.5 + (creencia[2] * (ficha.r[creencia[1]] - 50)) / 80, 0.04, 1.2), 2) *
          (creencia[3] ? (creencia[3](x) ? 1.7 : 0.5) : 1)
      ]),
      primera = pesa(semilla, clave + 'c1', lista),
      segunda = pesa(
        semilla,
        clave + 'c2',
        lista.filter(q => q[0] !== primera && CRE[q[0]][1] !== CRE[primera][1])
      );
    return [primera, segunda];
  }
  function suena(semilla, clave, ficha, vida) {
    const x = { ...vida, r: ficha.r, ori: ORI[ficha.o][1], edad: vida.edad };
    if (vida.cura) return 'nada';
    return pesa(
      semilla,
      clave + 'sue',
      Object.keys(SUE)
        .map(sueño => {
          const z = SUE[sueño];
          return [sueño, vida.edad < z[1] || vida.edad > z[2] || (z[4] && z[4](x)) ? 0 : Math.max(0, z[3](x))];
        })
        .filter(q => q[1] > 0)
        .concat([['nada', 0.01]])
    );
  }
  // cómo es la piel y el pelo: un hijo sale a los padres; quien no los tiene en el pueblo, a su número
  const tez0 = id => {
      const numero = (id * 7919) % 9973,
        digito = (cuantos, lugar) => Math.floor(numero / lugar) % cuantos;
      return [digito(20, 3) < 8 ? 0 : digito(20, 3) < 14 ? 1 : digito(20, 3) < 18 ? 2 : 3, digito(6, 11)];
    },
    tez = persona => persona.ge || tez0(persona.id);
  const hereda = (semilla, clave, dePadres) => {
    const unPadre = dePadres[0],
      otroPadre = dePadres[1] || dePadres[0],
      azarPiel = azar(semilla, clave + 'pi'),
      azarPelo = azar(semilla, clave + 'pe');
    return [
      Math.max(0, Math.min(3, Math.round((unPadre[0] + otroPadre[0]) / 2 + (azarPiel - 0.5) * 1.3))),
      azarPelo < 0.47 ? unPadre[1] : azarPelo < 0.94 ? otroPadre[1] : Math.floor(azar(semilla, clave + 'px') * 6)
    ];
  };

  // suma a alguien a la familia que se está armando, con su nombre, su ficha y su piel
  function agregaMiembro(grupo, rol, edad, esMujer, susPadres, extra) {
    const { semilla, clave, estrato, apellido, tomados, miembros, pide } = grupo;
    const suClave = clave + '_' + miembros.length,
      estaTomado = candidato => miembros.some(z => z.n === candidato) || (tomados && tomados.has(candidato + ' ' + apellido)),
      pila = nombre(semilla, suClave, edad, esMujer, estaTomado);
    if (tomados) tomados.add(pila + ' ' + apellido);
    const padresDe = susPadres || [],
      estudios = edad < 18 ? Math.max(0, edad - 5) * 4 : Math.round(acota(18 + estrato * 14 + azar(semilla, suClave + 'ed') * 34, 12, 95));
    const vida = {
      edad,
      nv: estrato,
      edu: estudios,
      padres: padresDe.map(z => z.f),
      ori: padresDe.length ? oriDe(semilla, suClave, padresDe) : undefined,
      alq: azar(semilla, clave + 'al') < 0.4,
      busca: !!pide.busca && edad >= 18 && edad < 65,
      jub: edad >= 65,
      ...extra
    };
    const persona = {
      n: pila,
      ap: apellido,
      mu: esMujer ? 1 : 0,
      edad,
      edu: estudios,
      rol,
      pa: padresDe.map(z => miembros.indexOf(z)),
      f: hace(semilla, suClave, vida)
    };
    persona.ge = padresDe.length
      ? hereda(
          semilla,
          suClave,
          padresDe.map(z => z.ge)
        )
      : [
          pesa(semilla, suClave + 'pi', [
            [0, 8],
            [1, 6],
            [2, 4],
            [3, 2]
          ]),
          Math.floor(azar(semilla, suClave + 'pe') * 6)
        ];
    miembros.push(persona);
    return persona;
  }
  // ───────── una familia nueva, sin mirar el pueblo. pide: { nv, ya: Set de nombres usados } ─────────
  function familia(semilla, i, pide = {}) {
    const clave = 'fam' + i,
      estrato =
        pide.nv === undefined
          ? pesa(semilla, clave + 'nv', [
              [0, 2],
              [1, 4],
              [2, 3],
              [3, 1]
            ])
          : pide.nv,
      apellido = pide.ap || uno(semilla, clave + 'ap', APE),
      tomados = pide.ya,
      miembros = [],
      tipo =
        pide.tipo ||
        pesa(semilla, clave + 'ti', [
          ['pareja', 2],
          ['hijos', 5],
          ['uno', 1.4],
          ['solo', 1.6],
          ['abuelos', 0.8],
          ['mayores', 1.2]
        ]);
    const grupo = { semilla, clave, estrato, apellido, tomados, miembros, pide },
      pon = (...datos) => agregaMiembro(grupo, ...datos);
    const chicos = tipo === 'hijos' || tipo === 'uno' || tipo === 'abuelos',
      edadMayor =
        tipo === 'mayores'
          ? 62 + Math.floor(azar(semilla, clave + 'e') * 20)
          : (chicos ? 23 : 21) + Math.floor(azar(semilla, clave + 'e') * (pide.max || 30)),
      primeroMujer = azar(semilla, clave + 'mu') < 0.5,
      A = pon('a', edadMayor, tipo === 'uno' ? azar(semilla, clave + 'mu') < 0.8 : primeroMujer, null, {
        par: tipo !== 'uno' && tipo !== 'solo',
        hijos: chicos
      }),
      B = ['pareja', 'hijos', 'abuelos', 'mayores'].includes(tipo)
        ? pon('b', Math.max(19, edadMayor + Math.round(azar(semilla, clave + 'eb') * 8 - 4)), !A.mu, null, { par: true, hijos: chicos })
        : null;
    if (chicos) {
      const cuantos = pesa(semilla, clave + 'nh', [
          [1, 5],
          [2, 4],
          [3, 1.5]
        ]),
        menor = Math.min(A.edad, B ? B.edad : A.edad);
      let edadHijo = Math.min(17, Math.max(0, menor - 19));
      for (let j = 0; j < cuantos && edadHijo >= 0; j++) {
        edadHijo = Math.floor(azar(semilla, clave + 'eh' + j) * (edadHijo + 1));
        pon('hijo', edadHijo, azar(semilla, clave + 'mh' + j) < 0.5, [A, B].filter(Boolean));
        edadHijo -= 2;
      }
    }
    if (tipo === 'abuelos') {
      const abuelo = pon(
        'abuelo',
        Math.max(60, A.edad + 24 + Math.floor(azar(semilla, clave + 'ea') * 8)),
        azar(semilla, clave + 'ma') < 0.6
      );
      A.pa = [miembros.indexOf(abuelo)];
    }
    return { ap: apellido, nv: estrato, tipo, l: miembros };
  }
  const oriDe = (semilla, clave, mayores) => {
    const estudios = mayores.reduce((t, z) => t + (z.edu || 40), 0) / mayores.length,
      suNivel = acota((estudios - 25) / 20, 0, 3);
    return pesa(
      semilla,
      clave + 'or',
      ORI.map((o, i) => [i, Math.pow(1 / (1 + Math.abs(o[1] - suNivel)), 4)])
    );
  }; // para quien crece acá, lo que hacen sus padres se cuenta aparte
  // Una población entera, de cualquier tamaño: nadie se repite. La iglesia arranca siempre con doce; el primero es el del autor
  function puebla(semilla, cantidad, pide = {}) {
    const gente = [],
      tomados = new Set(['Santino Giampietro']);
    gente.push({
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
      f: hace(semilla, 'autor', { edad: 30, nv: 2, edu: 80, fijo: 1, diet: 'veg', job: true }),
      ge: [1, 0]
    });
    for (let i = 1; gente.length < cantidad; i++) {
      const nuevaFamilia = familia(semilla, i, { ...pide, ya: tomados }),
        base = gente.length;
      for (const miembro of nuevaFamilia.l) {
        if (gente.length >= cantidad) break;
        gente.push({ ...miembro, id: gente.length, fam: i, pa: miembro.pa.map(j => j + base) });
      }
    }
    doce(
      gente,
      p => p.fam,
      p => p.edad,
      p => !!p.fijo,
      p => azar(semilla, 'fe' + p.id)
    );
    return gente;
  }
  function doce(gente, casa, edad, primero, orden) {
    // los doce del comienzo: uno por casa mientras alcance, y después quien haya
    for (const persona of gente) persona.fe = 0;
    const adultos = gente.filter(p => edad(p) >= 18 && p.job !== 'igl').sort((a, b) => !!primero(b) - !!primero(a) || orden(b) - orden(a)),
      yaTienen = new Set(),
      elegidos = [];
    for (const persona of adultos)
      if (elegidos.length < NUCLEO && !yaTienen.has(casa(persona))) {
        yaTienen.add(casa(persona));
        elegidos.push(persona);
      }
    for (const persona of adultos) if (elegidos.length < NUCLEO && !elegidos.includes(persona)) elegidos.push(persona);
    for (const persona of elegidos) persona.fe = 2;
    return elegidos;
  }

  // ───────── la misma ficha, adentro del pueblo ─────────
  const nivel = hogar =>
    ({ villa: 0, bajo: 0, medio: 1, alto: 3, country: 3 })[hogar.niv] === undefined
      ? 1
      : { villa: 0, bajo: 0, medio: 1, alto: 3, country: 3 }[hogar.niv];
  function contexto(W, persona) {
    const hogar = W.a[persona.h] || {};
    return {
      edad: persona.age,
      nv: Math.min(3, nivel(hogar) + (nivel(hogar) === 1 && persona.edu > 62 ? 1 : 0)),
      edu: persona.edu,
      hijos: W.p.some(q => q.pa && q.pa.includes(persona.id)),
      par: persona.par !== undefined,
      job: !!persona.job,
      busca: persona.t === 'activo' && !persona.job,
      jub: persona.t === 'jubilado',
      alq: !!hogar.alq,
      auto: !!(hogar.dur && hogar.dur.auto),
      campo: [PAPEL.cooperativa, PAPEL.estancia].includes(persona.job),
      duenio: !!(persona.job && W.own[persona.job] && W.own[persona.job][persona.h] > 0.1),
      fijo: persona.fijo,
      cura: persona.job === 'igl' || persona.pos === 'Párroco',
      diet: persona.diet
    };
  }
  const semi = W => (W.seed || 1) ^ (W.day ? W.az || 0 : 0); // quien nace o llega en otra copia con otra suerte es otra persona
  function padres(W, persona) {
    // de quién es hijo, entre los que viven en su casa: solo se usa con la gente del comienzo
    const candidatos = deCasa(W, persona.h)
        .filter(otro => otro !== persona && otro.ap === persona.ap && otro.age - persona.age >= 16 && otro.age - persona.age < 46)
        .sort((a, b) => a.age - b.age),
      unPadre = candidatos.find(q => q.par !== undefined) || candidatos[0];
    if (!unPadre || persona.fijo) return [];
    const otroPadre = W.p.find(q => q.id === unPadre.par);
    return [unPadre.id, ...(otroPadre && otroPadre.age - persona.age >= 15 ? [otroPadre.id] : [])];
  }
  function nueva(W, persona, susPadres, fichaDada) {
    // completa a quien acaba de aparecer: nació, llegó o ya estaba
    if (susPadres && susPadres.length) persona.pa = susPadres;
    const losPadres = (persona.pa || []).map(i => W.p.find(q => q.id === i)).filter(Boolean);
    if (losPadres.length && !persona.ge) persona.ge = hereda(semi(W), 'p' + persona.id, losPadres.map(tez));
    if (fichaDada) persona.fi = fichaDada;
    else {
      const vida = contexto(W, persona);
      if (losPadres.length) {
        vida.padres = losPadres.map(q => q.fi);
        vida.ori = oriDe(semi(W), 'p' + persona.id, losPadres);
      }
      persona.fi = hace(semi(W), 'p' + persona.id, vida);
    }
    if (!persona.an) persona.an = { v: 0, w: '', d: W.day };
    return persona;
  }
  function pon(W, ref) {
    // le da su ficha a quien no la tiene: al crear el pueblo y en partidas guardadas de antes
    const nuevos = W.p.some(p => !p.fi) || !W.fm,
      conocidos = ref && ref !== W ? new Map(ref.p.map(p => [p.id, p])) : null;
    for (const persona of W.p)
      if (!persona.fi && !persona.pa) {
        const susPadres = padres(W, persona);
        if (susPadres.length) persona.pa = susPadres;
      }
    for (const persona of W.p.slice().sort((a, b) => b.age - a.age || a.id - b.id))
      if (!persona.fi) {
        const copia = conocidos && conocidos.get(persona.id);
        if (copia && copia.fi) {
          persona.fi = structuredClone(copia.fi);
          if (copia.ge) persona.ge = copia.ge.slice();
          if (copia.pa) persona.pa = copia.pa.slice();
          persona.an = { v: 0, w: '', d: W.day };
        } else nueva(W, persona);
      }
    if (!W.fm) {
      const adultos = W.p.filter(p => p.age >= 18);
      W.fm = Object.fromEntries(
        ['plata', 'otros', 'norma'].map(rasgo => [
          rasgo,
          +(adultos.reduce((t, p) => t + p.fi.r[rasgo], 0) / Math.max(1, adultos.length)).toFixed(2)
        ])
      );
    }
    if (nuevos) gustosCasa(W); /* abrir una partida que ya las tenía no cambia nada */ // fm: cómo era la gente al empezar. Lo propio de cada uno se mide contra eso
  }
  function gustosCasa(W) {
    // en qué se le va la plata a cada casa sale de los gustos de quienes viven ahí
    const porCasa = {},
      rubros = ['rop', 'bar', 'tec', 'obr', 'via'],
      media = Object.fromEntries(rubros.map(t => [t, 0]));
    let cuantas = 0;
    for (const persona of W.p)
      if (persona.fi && persona.age >= 12) {
        const z = (porCasa[persona.h] = porCasa[persona.h] || { n: 0 }),
          pesoAqui = persona.age >= 18 ? 1 : 0.4;
        z.n += pesoAqui;
        for (const gusto of persona.fi.g) {
          const tipoGasto = GUS[gusto][3];
          if (tipoGasto) z[tipoGasto] = (z[tipoGasto] || 0) + pesoAqui;
        }
      }
    for (const idCasa in porCasa) {
      cuantas++;
      for (const tipoGasto of rubros) media[tipoGasto] += (porCasa[idCasa][tipoGasto] || 0) / porCasa[idCasa].n;
    }
    const lujo = cul(W, 'cu_ten');
    for (const idCasa in porCasa)
      W.a[idCasa].gus = Object.fromEntries(
        rubros.map(tipoGasto => [
          tipoGasto,
          +(
            acota(
              1 +
                0.15 * (azar(W.seed, tipoGasto + idCasa) * 2 - 1) +
                0.6 * ((porCasa[idCasa][tipoGasto] || 0) / porCasa[idCasa].n - media[tipoGasto] / cuantas),
              0.5,
              1.8
            ) * (tipoGasto === 'rop' || tipoGasto === 'tec' ? 1 + 0.3 * lujo : 1)
          ).toFixed(3)
        ])
      );
  }

  // ───────── la cultura: cada uno la toma o la discute según cómo es ─────────
  const toma = persona =>
      acota(1.05 - (persona.fi ? persona.fi.r.terco : 50) / 95 + (persona.age < 30 ? 0.12 : persona.age > 60 ? -0.1 : 0), -0.1, 1),
    cul = (W, palanca) => ((W.r[palanca] === undefined ? 50 : W.r[palanca]) - 50) / 50; // de -1 a 1; 0 es como se vive hoy
  const LLEVA = {
    norma: [['cu_pal', 38]],
    plata: [
      ['cu_aho', 36],
      ['cu_ten', -32]
    ],
    otros: [['cu_vec', 38]],
    lejos: [['cu_aho', 14]]
  };
  const hoy = (W, persona, rasgo) => {
    const propio = persona.fi ? persona.fi.r[rasgo] : 50,
      palancas = LLEVA[rasgo];
    if (!palancas) return propio;
    let corrido = 0;
    for (const [palanca, fuerza] of palancas) corrido += cul(W, palanca) * fuerza;
    return corrido ? acota(propio + corrido * toma(persona), 0, 100) : propio;
  }; // el rasgo propio, corrido por lo que se vive alrededor
  const frases = (W, persona) =>
    RASGOS.map(rasgo => {
      const valor = hoy(W, persona, rasgo);
      return [rasgo, valor, valor < 32 ? RAS[rasgo][1] : valor > 68 ? RAS[rasgo][3] : RAS[rasgo][2]];
    })
      .filter(q => q[2] && !(persona.fijo && q[0] === 'norma'))
      .sort((a, b) => Math.abs(b[1] - 50) - Math.abs(a[1] - 50))
      .map(q => q[2]);
  const casa = (W, idCasa, rasgo) => {
    let total = 0,
      cuantos = 0;
    for (const persona of W.p)
      if (persona.h === idCasa && persona.age >= 18 && persona.fi) {
        total += hoy(W, persona, rasgo);
        cuantos++;
      }
    return cuantos ? total / cuantos : 50;
  }; // el promedio de los adultos de una casa
  const gasto = (W, idCasa) => {
    let total = 0,
      cuantos = 0;
    for (const persona of W.p)
      if (persona.h === idCasa && persona.age >= 18 && persona.fi) {
        total += (W.fm.plata - hoy(W, persona, 'plata')) * 0.0016 + (persona.an ? persona.an.v * 0.0003 : 0);
        cuantos++;
      }
    return cuantos ? total / cuantos : 0;
  }; // cuánto más o menos que lo común gasta una casa por ser quienes son
  const mano = (W, idCasa, esPariente) =>
    acota(1 + (casa(W, idCasa, 'otros') - W.fm.otros) / 91, 0.4, 1.6) *
    (1 + (esPariente ? 0.5 * cul(W, 'cu_fam') : 0.6 * cul(W, 'cu_vec'))); // cuánto se estira para dar una mano
  const palabra = (W, idCasa) => acota(1 + (casa(W, idCasa, 'norma') - W.fm.norma) / 100, 0.4, 1.6); // con cuántas ganas devuelve lo que le prestó otra casa
  const perdon = (W, idCasa) => (Math.max(0, cul(W, 'cu_per')) * casa(W, idCasa, 'otros')) / 100;

  // ───────── el ánimo: sube y baja con lo que pasa, y con el tiempo vuelve ─────────
  function siente(W, persona, x, motivo) {
    if (!persona || !persona.fi || persona.age < 5) return;
    const nervios = persona.fi.r.nervio / 100,
      estado = persona.an || (persona.an = { v: 0, w: '', d: W.day });
    estado.v = acota(estado.v + x * (x < 0 ? 0.6 + 0.8 * nervios : 1.25 - 0.5 * nervios), -100, 100);
    if (motivo && Math.abs(x) >= 5) {
      estado.w = motivo;
      estado.d = W.day;
    }
  }
  const cerca = (W, persona) => {
    const cercanos = new Set();
    for (const lazos of [W.fam, W.fr])
      for (const lazo of lazos)
        if (lazo[0] === persona.id) cercanos.add(lazo[1]);
        else if (lazo[1] === persona.id) cercanos.add(lazo[0]);
    return cercanos;
  };
  function pierde(W, persona) {
    const parientes = new Set(),
      amigos = new Set();
    for (const lazo of W.fam) if (lazo.includes(persona.id)) parientes.add(lazo[0] === persona.id ? lazo[1] : lazo[0]);
    for (const lazo of W.fr) if (lazo.includes(persona.id)) amigos.add(lazo[0] === persona.id ? lazo[1] : lazo[0]);
    for (const otro of W.p)
      if (otro !== persona) {
        const muyCerca =
          otro.h === persona.h ||
          otro.par === persona.id ||
          (otro.pa && otro.pa.includes(persona.id)) ||
          (persona.pa && persona.pa.includes(otro.id));
        if (muyCerca) siente(W, otro, -58, 'murió ' + persona.n);
        else if (parientes.has(otro.id)) siente(W, otro, -26, 'murió ' + persona.n);
        else if (amigos.has(otro.id)) siente(W, otro, -13, 'murió ' + persona.n);
      }
  }
  const anota = (W, persona, x) => {
    persona.dj = [{ d: W.day, x, l: '', f: 1 }, ...(persona.dj || [])].slice(0, 5);
  };
  // el ánimo vuelve de a poco a lo de siempre y se pega al de los de la casa
  function serenaElAnimo(W, persona, estado, { permeable, cuantosLazos, losDeCasa }) {
    const ficha = persona.fi,
      rasgos = ficha.r;
    const vuelve = acota(
      0.17 +
        rasgos.tenaz * 0.0008 +
        Math.min(0.08, cuantosLazos * 0.014) +
        0.06 * cul(W, 'cu_dom') * permeable -
        (ficha.d === 'encierro' && estado.v < -20 ? 0.06 : 0) -
        (estado.be || 0) * 0.08,
      0.05,
      0.5
    );
    estado.v *= 1 - vuelve;
    const media = sumaDe(losDeCasa) / losDeCasa.length;
    estado.v += (media - estado.v) * 0.06 + (tiraDado(W, 'an' + persona.id) - 0.5) * 9;
  }
  // lo que le pasó desde el mes anterior y cómo anda la casa
  function reaccionaALoQuePaso(W, persona, estado, { hogar, permeable, echados }) {
    const rasgos = persona.fi.r,
      adulto = persona.age >= 18,
      culturaTrabajo = cul(W, 'cu_tra'),
      culturaLujo = cul(W, 'cu_ten');
    if (estado.j !== undefined) {
      if (estado.j && !persona.job && persona.t === 'activo')
        siente(W, persona, -36 * (1 + 0.4 * culturaTrabajo * permeable), 'perdió el trabajo');
      else if (!estado.j && persona.job) siente(W, persona, 30, 'consiguió trabajo');
      else if (estado.t !== 'jubilado' && persona.t === 'jubilado') siente(W, persona, rasgos.gente > 55 ? -12 : 10, 'dejó de trabajar');
      else if (persona.t === 'activo' && !persona.job && persona.un > 1)
        siente(W, persona, -4 * (1 + 0.4 * culturaTrabajo * permeable), estado.v < -8 ? '' : 'busca trabajo y no consigue');
    }
    if (echados.has(persona.h) && persona.job) siente(W, persona, -8, 'en su casa alguien se quedó sin trabajo');
    const variacion = hogar.yr ? (hogar.y || 0) / W.cpi / hogar.yr - 1 : 0;
    if (adulto && variacion < -0.18) siente(W, persona, -6 * (1 + 0.5 * culturaLujo * permeable), 'entra menos plata en su casa');
    else if (adulto && variacion > 0.25) siente(W, persona, 4);
    if (adulto && hogar.cov < 0.85) siente(W, persona, -7, 'no les alcanza para la compra');
    if (adulto && hogar.loan + hogar.hipo * 0.1 + (hogar.card || 0) > 4 * (hogar.fijo || 400)) siente(W, persona, -3, '');
    if (persona.sick) siente(W, persona, -6, 'está mal de salud');
    if (culturaTrabajo > 0 && persona.job) estado.v -= 1.6 * culturaTrabajo * permeable;
    for (const bebe of W.p)
      if (bebe.h === persona.h && bebe.age === 0 && bebe.pa && bebe.pa.includes(persona.id) && W.day - bebe.since < 32)
        siente(W, persona, 30, 'nació ' + bebe.n);
  }
  function promediaIngresos(W) {
    for (const idCasa in W.a) {
      const hogar = W.a[idCasa];
      if (hogar.k !== 'hogar' || !hogar.np) continue;
      const ingreso = (hogar.y || 0) / W.cpi;
      hogar.yr = hogar.yr === undefined ? ingreso : hogar.yr + (ingreso - hogar.yr) * 0.1;
    }
  }
  function animos(W) {
    // una vez por mes
    const lazos = {},
      casaV = {};
    for (const lista of [W.fam, W.fr]) for (const lazo of lista) for (const i of lazo) lazos[i] = (lazos[i] || 0) + 1;
    for (const persona of W.p) if (persona.an) (casaV[persona.h] = casaV[persona.h] || []).push(persona.an.v);
    const echados = new Set();
    for (const persona of W.p) if (persona.an && persona.an.j && !persona.job && persona.t === 'activo') echados.add(persona.h);
    promediaIngresos(W);
    for (const persona of W.p) {
      if (!persona.fi || persona.age < 5) continue;
      const hogar = W.a[persona.h],
        estado = persona.an || (persona.an = { v: 0, w: '', d: W.day }),
        permeable = toma(persona);
      serenaElAnimo(W, persona, estado, { permeable, cuantosLazos: lazos[persona.id] || 0, losDeCasa: casaV[persona.h] });
      reaccionaALoQuePaso(W, persona, estado, { hogar, permeable, echados });
      estado.j = persona.job ? 1 : 0;
      estado.t = persona.t;
      if (Math.abs(estado.v) < 9) estado.w = '';
      flaquea(W, persona, estado, lazos[persona.id] || 0);
      persigue(W, persona, hogar);
    }
    for (const persona of W.p)
      if (persona.an && persona.an.v < -35 && persona.fi.d === 'enojo')
        for (const otro of W.p) if (otro.h === persona.h && otro !== persona) siente(W, otro, -3, '');
    gustosCasa(W);
  }
  function flaquea(W, persona, estado, cuantosLazos) {
    // algunos, cuando están mal, se tapan con algo. No todos, ni siempre, y se puede salir
    const debilidad = persona.fi.d,
      avisos = GASTA[debilidad];
    if (!avisos || persona.fijo || persona.age < 18 || persona.job === 'igl') {
      delete estado.be;
      return;
    }
    const antes = estado.be || 0,
      rasgos = persona.fi.r;
    let ahora = antes;
    if (estado.v < -28 && tiraDado(W, 'cae' + persona.id) < 0.22 + rasgos.nervio / 400) ahora = Math.min(1, antes + 0.35);
    else if (
      antes &&
      estado.v > -14 &&
      tiraDado(W, 'sale' + persona.id + 'b') < 0.3 + rasgos.tenaz / 300 + Math.min(0.15, cuantosLazos * 0.03)
    )
      ahora = Math.max(0, antes - 0.3);
    if (ahora < 0.06) ahora = 0;
    if (!antes && ahora) anota(W, persona, avisos[0]);
    if (antes && !ahora) {
      anota(W, persona, avisos[1]);
      siente(W, persona, 8, '');
    }
    if (ahora) {
      estado.be = +ahora.toFixed(2);
      if (debilidad !== 'compras') estado.v = Math.max(-100, estado.v - 3 * ahora);
    } else delete estado.be;
  }
  function persigue(W, persona, hogar) {
    // con el tiempo el sueño se cumple, se deja o cambia por otro
    if (persona.job === 'igl' || persona.age < 6) return;
    const ficha = persona.fi,
      meta = SUE[ficha.s] || SUE.nada,
      x = { ...contexto(W, persona), r: ficha.r, ori: ORI[ficha.o][1] },
      listo = meta[4] && meta[4](x),
      clave = 'p' + persona.id + '_' + Math.floor(W.day / 30);
    if (persona.age >= 12 && !ficha.c.length) ficha.c = creencias(semi(W), 'p' + persona.id, ficha, x);
    if (listo && ficha.s !== 'nada') {
      siente(W, persona, 18, 'logró lo que quería: ' + meta[0]);
      anota(W, persona, 'Logró lo que quería: ' + meta[0]);
      ficha.s = suena(semi(W), clave, ficha, x);
      return;
    }
    if (
      persona.age < meta[1] ||
      persona.age > meta[2] ||
      (ficha.s !== 'nada' && !meta[3](x)) ||
      tiraDado(W, 'otro' + persona.id) < 0.008 * (1.4 - ficha.r.tenaz / 100)
    )
      ficha.s = suena(semi(W), clave, ficha, x);
    if (
      ficha.s === 'estudiar' &&
      !persona.pl &&
      !persona.fijo &&
      hogar.dep > (hogar.fijo || 400) * 0.8 &&
      tiraDado(W, 'est' + persona.id) < 0.02 + ficha.r.tenaz / 1400
    ) {
      planea(W, persona, { k: 'estudiar', x: '' });
      if (persona.pl) anota(W, persona, 'Se puso a estudiar');
    } else if (
      persona.pl &&
      persona.pl.k === 'estudiar' &&
      persona.pl.x === '' &&
      persona.an.v < -30 &&
      tiraDado(W, 'larga' + persona.id) < 0.16 - ficha.r.tenaz / 800
    ) {
      delete persona.pl;
      anota(W, persona, 'Dejó de estudiar');
    }
  }
  // lo que se va por ahí cada mes: [cuánto, a quién se le paga, con qué nombre]
  const tapa = (W, idCasa) => {
    const gastos = [],
      hogar = W.a[idCasa];
    for (const persona of W.p)
      if (persona.h === idCasa && persona.an && persona.an.be) {
        const x = Math.min(Math.max(hogar.y, 0) * 0.1, (hogar.fijo || 400) * 0.3) * persona.an.be;
        if (x > 0.5)
          gastos.push([
            x,
            TENTA[persona.fi.d],
            { bebida: 'Bebida', juego: 'Apuestas y vicios', compras: 'Compras por impulso' }[persona.fi.d]
          ]);
      }
    return gastos;
  };
  const seLeVa = (W, idCasa) => {
    let total = 0;
    for (const salida of tapa(W, idCasa)) total += salida[0];
    return total;
  };
  const brio = (W, persona) => {
    const z = persona.an;
    if (!z || !persona.fi) return 1;
    const puntos = z.v;
    return acota(
      1 +
        (puntos < 0 ? puntos * (persona.fi.d === 'horas' ? 0.0005 : 0.0013) : puntos * 0.0006) -
        (persona.fi.d === 'compras' ? 0 : (z.be || 0) * 0.07) +
        0.035 * cul(W, 'cu_tra') * toma(persona),
      0.75,
      1.1
    );
  }; // con cuántas ganas trabaja hoy
  const ganas = persona => (persona.an && persona.an.v < -30 ? (persona.fi && persona.fi.d === 'encierro' ? 0.55 : 0.75) : 1); // quien está mal se entera de menos búsquedas

  // ───────── cómo se cuenta ─────────
  const o_a = persona => (mujer(persona) ? 'a' : 'o'),
    humor = persona => {
      const puntos = persona.an ? persona.an.v : 0;
      return puntos < -60
        ? 'está muy mal'
        : puntos < -30
          ? `anda desanimad${o_a(persona)}`
          : puntos < -13
            ? `está algo decaíd${o_a(persona)}`
            : puntos <= 14
              ? 'anda como siempre'
              : puntos < 38
                ? 'anda de buen humor'
                : `está entusiasmad${o_a(persona)}`;
    };
  const animo = persona => {
    const z = persona.an,
      motivo = z && Math.abs(z.v) > 13 && z.w;
    return !motivo
      ? humor(persona)
      : `${humor(persona)} ${/^(entra|no |está|en su|busca)/.test(motivo) ? 'porque' : 'desde que'} ${motivo}`;
  };
  const recae = persona =>
    persona.an && persona.an.be
      ? { bebida: 'está tomando de más', juego: 'está apostando', compras: 'está comprando para no pensar' }[persona.fi.d]
      : '';
  function contra(W, persona) {
    const ficha = persona.fi;
    if (!ficha || persona.age < 13) return '';
    const x = { ...contexto(W, persona), ...ficha, gastos: ficha.g.map(g => GUS[g][3]).filter(Boolean) },
      ultimas = CON.length - 2,
      posibles = CON.filter(c => c[1](x)),
      elegibles = posibles.some(c => CON.indexOf(c) < ultimas) ? posibles.filter(c => CON.indexOf(c) < ultimas) : posibles;
    /* las dos últimas, solo si no hay otra */ return elegibles.length
      ? elegibles[Math.floor(azar(W.seed, 'con' + persona.id) * elegibles.length)][0]
      : '';
  }
  const mira = persona => {
    const lejos = persona.fi.r.lejos;
    return persona.age < 12
      ? ''
      : lejos < 32
        ? 'No hace planes: ve qué trae cada día'
        : lejos > 68
          ? 'Piensa a varios años'
          : 'Hace planes de un mes para otro';
  };
  function cuenta(W, persona) {
    // todo lo que dice la ficha, ya en palabras
    const ficha = persona.fi;
    if (!ficha) return null;
    const susPadres = (persona.pa || []).map(i => W.p.find(q => q.id === i)).filter(Boolean);
    return {
      de: susPadres.length ? '' : ORI[ficha.o][0],
      pa: susPadres,
      es: frases(W, persona).slice(0, 5),
      gusta: ficha.g.map(g => GUS[g][0]),
      cree: ficha.c.map(c => CRE[c][0]),
      dios:
        persona.job === 'igl' ? '' : persona.fe ? 'es católic' + o_a(persona) + ' y va a misa' : persona.age < 12 ? '' : DIO[ficha.t][0],
      sueno: (SUE[ficha.s] || SUE.nada)[0],
      mira: mira(persona),
      contra: contra(W, persona),
      mal: persona.age < 16 ? '' : DEB[ficha.d][0],
      hoy: animo(persona),
      recae: recae(persona),
      x: ficha.x || ''
    };
  }
  const junta = lista => (lista.length < 2 ? lista.join('') : lista.slice(0, -1).join(', ') + ' y ' + lista[lista.length - 1]);
  function papel(W, persona) {
    // lo que lee su agente de IA para ponerse en su lugar
    const dice = cuenta(W, persona);
    if (!dice) return '';
    return (
      [
        dice.pa.length
          ? `Hij${o_a(persona)} de ${junta(dice.pa.map(cosa => `${cosa.n} (${cosa.job ? cosa.pos.toLowerCase() : cosa.t === 'jubilado' ? 'jubilad' + o_a(cosa) : 'sin empleo'})`))}`
          : 'Viene ' + dice.de,
        dice.gusta.length && 'Gustos: ' + junta(dice.gusta),
        dice.cree.length && 'Piensa: ' + dice.cree.map(q => `«${q}»`).join(' y '),
        dice.dios && dice.dios[0].toUpperCase() + dice.dios.slice(1),
        dice.sueno && 'Quisiera ' + dice.sueno,
        dice.mira,
        dice.contra && 'Contradicción: ' + dice.contra,
        dice.mal && `Cuando está mal, ${dice.mal}`,
        `Hoy ${dice.hoy}${dice.recae ? ' y ' + dice.recae : ''}`,
        dice.x && `Además: ${dice.x}`
      ]
        .filter(Boolean)
        .join('. ') + '.'
    );
  }
  function edita(W, persona, cambios) {
    // cambia la ficha a mano. Los límites del personaje fijo valen también acá
    if (!persona || !persona.fi) return false;
    const ficha = persona.fi;
    let hechos = 0;
    for (const rasgo in cambios.r || {})
      if (RAS[rasgo] && Number.isFinite(+cambios.r[rasgo])) {
        ficha.r[rasgo] = Math.round(acota(+cambios.r[rasgo], 0, 100));
        hechos++;
      }
    if (cambios.s !== undefined && SUE[cambios.s]) {
      ficha.s = cambios.s;
      hechos++;
    }
    if (cambios.d !== undefined && DEB[cambios.d] && !persona.fijo && persona.job !== 'igl') {
      ficha.d = cambios.d;
      if (persona.an) delete persona.an.be;
      hechos++;
    }
    if (Array.isArray(cambios.g)) {
      ficha.g = [...new Set(cambios.g.map(Number))].filter(g => GUS[g] && !(GUS[g][4] && GUS[g][4](persona))).slice(0, 3);
      hechos++;
    }
    if (Array.isArray(cambios.c)) {
      ficha.c = [...new Set(cambios.c.map(Number))].filter(c => CRE[c]).slice(0, 2);
      hechos++;
    }
    if (cambios.x !== undefined) {
      ficha.x = String(cambios.x).slice(0, 600).trim();
      if (!ficha.x) delete ficha.x;
      hechos++;
    }
    if (hechos) gustosCasa(W);
    return hechos > 0;
  }
  const opciones = persona => ({
    s: Object.entries(SUE)
      .filter(([k, z]) => k === 'nada' || (persona.age >= z[1] && persona.age <= z[2]))
      .map(([k, z]) => [k, z[0] || 'nada en especial']),
    d: Object.entries(DEB).map(([k, z]) => [k, z[0] || 'nada en especial']),
    g: GUS.map((z, i) => [i, z[0], z])
      .filter(opcion => persona.age >= opcion[2][1] && persona.age <= opcion[2][2] && !(opcion[2][4] && opcion[2][4](persona)))
      .map(q => [q[0], q[1]]),
    c: CRE.map((z, i) => [i, z[0]])
  });
  return {
    az: azar,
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
    az: azar,
    cerca
  };
})();
