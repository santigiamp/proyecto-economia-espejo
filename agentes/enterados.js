/* Economía Espejo · Lo que cada uno sabe de un hecho cuando se le pregunta: qué pasó, cómo se enteró y qué le queda en su casa. */
'use strict';

function porHecho(vecino) {
  const hecho = A.he,
    noticia = hecho.v[vecino.id],
    relato = `«${hecho.txt}»${hecho.dura ? ` Va hasta el ${DIASE[Motor.fechaDelDia(hecho.d1).wd]} ${fechaCorta(hecho.d1)}` : ''}`,
    quienConto = noticia && typeof noticia.de === 'number' && persona('p' + noticia.de),
    lugar = hecho.lu ? NAME(hecho.lu) : '';
  if (!noticia) return '';
  const comoSupo = quienConto
    ? `${quienConto.n} ${quienConto.ap} le contó esto: `
    : noticia.de === 'super'
      ? 'fue a comprar y vio esto: '
      : noticia.de === 'trabaja'
        ? `trabaja en ${lugar} y vio esto: `
        : noticia.de === 'puerta'
          ? `pasó caminando (${lugar}) y vio esto: `
          : '';
  return ` LO QUE PASÓ HOY: ${comoSupo}${relato}.`;
}
const quedaTxt = (casa, i) => {
  const producto = Motor.PRODUCTOS_DEL_PUEBLO[i],
    x = (A.a[casa].al || [])[i] || 0;
  return `${iniciaEnMinuscula(producto.n)}, ${cifra(x, 1)} ${producto.u}`;
};
function superTxt(casa) {
  if (!A.he.g.length) return '';
  const cuenta = A.a[casa],
    hace = cuenta.us === undefined ? null : A.day - cuenta.us,
    dia = DIASE[Motor.diaSuper(A, casa)];
  const ultimaCompra = hace === null ? '' : `; la última compra fue ${hace ? `hace ${hace} ${hace > 1 ? 'días' : 'día'}` : 'hoy'}`;
  const costumbre = faltaLugar(Motor.PAPEL.super) ? 'Suelen comprar los' : 'AL SÚPER suelen ir los';
  return ` ${costumbre} ${dia}${dia.endsWith('s') ? '' : 's'}${ultimaCompra}. LES QUEDA: ${A.he.g.map(i => quedaTxt(casa, i)).join('; ')}.`;
}
const sabeHecho =
  () => `super: va ${faltaLugar(Motor.PAPEL.super) ? 'a comprar' : 'al súper'} un día en particular. x: en cuántos días; hoy es 0. Si nombró un día, contá desde hoy, que es ${DIASE[Motor.fechaDelDia(A.day).wd]}.
lleva:NÚMERO: cuánto compra de más de un producto. ${Motor.PRODUCTOS_DEL_PUEBLO.map((g, i) => `${i} (${g.n}, en ${g.u})`).join(', ')}.
cuenta:A QUIÉN: le cuenta a alguien lo que pasó. Sin número. ${Object.entries(Motor.ACUENTA)
    .map(([k, x]) => `${k} (${x})`)
    .join(', ')}.
`;
