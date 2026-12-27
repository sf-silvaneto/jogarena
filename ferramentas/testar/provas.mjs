// As provas de um teste longo que o GitHub divide em partes: "0,1,2" escolhe essas, "5+" escolhe da 5 em diante.
export const escolhe = (pedido, i) => !pedido || pedido.split(',').some(p => p.endsWith('+') ? i >= parseInt(p) : i === Number(p));
export function escolherProvas(provas, pedido) {
  if (pedido && !/^\d+\+?(,\d+\+?)*$/.test(pedido)) throw new Error('provas desconhecidas: ' + pedido);
  const l = provas.filter((_, i) => escolhe(pedido, i)); if (!l.length) throw new Error('nenhuma prova escolhida: ' + pedido); return l;
}
