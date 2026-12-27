/* Economía Espejo · La IA sin pantalla: abre el motor y agentes/ en Node, sin mapa ni navegador, y hace decidir a la gente con una IA de mentira. No gasta nada.
   Comprueba que se pueda preguntar, sancionar una ley, pasar los días y entender lo que se quiere probar sin que nadie dibuje. Uso: node pruebas/ia-sin-pantalla.js [semilla] */
'use strict';
const vm = require('vm'),
  { abre, pueblo, scripts, juez } = require('./carga.js'),
  prueba = juez('IA sin pantalla'),
  semilla = +(process.argv[2] || 7),
  { M: motor, c: contexto } = abre(semilla, ...scripts().filter(f => f.startsWith('agentes/'))),
  corre = codigo => vm.runInContext(codigo, contexto);
const SOBRA = 0.01; // lo que puede no cerrar por redondeo
let consultas = 0;

// ───── la IA de mentira: contesta siempre lo mismo ─────
const LEY = { tit: 'IVA más alto', reg: [{ v: 'palanca', id: 'iva', x: 25 }], no: [], supuse: [] };
const PRUEBA = { hace: [{ que: 'regla', id: 'iva', x: 10 }], no: [] };
const copiaDeCasa = [{ cita: 'Compro la mitad en el bar', va: 'compra:bar', x: 50, n: 'la mitad' }],
  copiaDeLugar = [{ cita: 'Subo los precios 3%', va: 'precio', x: 3, n: '3%' }];
function contesta(pedido) {
  consultas++;
  if (pedido.includes('<texto>')) return PRUEBA;
  if (pedido.includes('<ley>')) return LEY;
  const copia = pedido.includes('CONTESTÓ'),
    gente = [...pedido.matchAll(/^#(\d+) /gm)].map(m => +m[1]),
    lista = pedido.split(/LUGARES[^\n]*:\n/)[1];
  if (!lista) return gente.map(id => (copia ? { id, hace: copiaDeCasa } : { id, dice: 'Compro la mitad en el bar.' }));
  return [...lista.matchAll(/^(\w+) [^\n]*?: /gm)]
    .map(m => m[1])
    .map(id => (copia ? { id, hace: id === 'bc' ? [] : copiaDeLugar } : { id, dice: id === 'bc' ? 'Espero.' : 'Subo los precios 3%.' }));
}
Object.assign(contexto, {
  AbortController,
  claude: { use: async () => ({ json: async pedido => contesta(pedido) }) },
  puebloDePrueba: pueblo(motor, semilla)
});
corre('A = puebloDePrueba');
const W = contexto.puebloDePrueba;

(async () => {
  const cierra = () => Math.abs(motor.revisaLasCuentas(W)) < SOBRA;
  prueba.ve(typeof contexto.document === 'undefined' && !contexto.Pueblo, 'no hay pantalla ni mapa');

  const nombres = Object.keys(W.a).map(id => corre(`NAME('${id}')`));
  prueba.ve(nombres.every(Boolean), `${nombres.length} casas y lugares tienen nombre sin el mapa`);

  await corre("leeLey('El IVA pasa a 25%', '')");
  prueba.ve(corre('estadoIA.ley && estadoIA.ley.reg.length') === 1, 'la ley escrita se entiende');
  await corre('sancionar()');
  prueba.ve(motor.leyesHoy(W).length === 1, 'la ley queda sancionada');
  const decidieron = (W.dic || []).filter(d => d.d === W.day);
  prueba.ve(consultas > 4 && decidieron.length > 20, `${decidieron.length} casas y lugares decidieron algo, en ${consultas} consultas`);
  prueba.ve(!corre('estadoIA.err') && !corre('estadoIA.est'), 'nadie quedó sin contestar');
  prueba.ve(cierra(), 'la plata cierra después de decidir');

  for (let dia = 0; dia < 40; dia++) motor.pasaUnDia(W);
  prueba.ve(cierra(), 'la plata cierra cuarenta días después');

  let entendida = null;
  contexto.recibeLoEntendido = entendido => (entendida = entendido || entendida);
  corre('enchufaIA({ entendioPrueba: recibeLoEntendido })');
  await corre("leerProbar('El IVA pasa a 10%')");
  prueba.ve(entendida && entendida.k, 'lo que se quiere probar se entiende y le llega a quien se enchufó');
  prueba.fin();
})();
