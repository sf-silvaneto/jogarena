// Um dia de trabalho por comodo, com nove compromissos cada. Vem de src/hud.js do original, em portugues; as condicoes sao as mesmas.
const all = (s, ...n) => n.every(k => s.rode.has(k)), whole = (n) => (s) => s.ends.some(g => g.edge === n && g.full), hit = (n) => (s) => s.grinds.some(g => g.edge === n), named = (re) => (s) => s.names.some(n => re.test(n)), long = (s) => s.len >= 5;
export const SALAS = ['bathroom', 'desk', 'kitchen'];
export const DIAS = {
  bathroom: { sala: 'Banheiro', dia: 'Segunda', fim: ['Caixa de entrada zerada', 'Tire o resto do dia de folga. Você já tirou.'], metas: [
    { at: '9:00', t: 'Reunião em pé: acerte um kickflip', f: named(/Kickflip/) },
    { at: '9:30', t: 'Mergulho no assunto: desça na pia', f: (s) => all(s, 'sink') },
    { at: '10:00', t: 'Dentista: deslize na escova inteira', f: whole('toothbrush') },
    { at: '10:30', t: 'Trabalho em equipe: os dois sabonetes numa linha só', f: (s) => s.pairs.soap?.size > 1 },
    { at: '11:00', t: 'Desligamento: desça o coçador de costas', f: whole('back scratcher') },
    { at: '13:00', t: 'Recuse a ligação: deslize no celular', f: hit('phone') },
    { at: '14:00', t: 'Avaliação 360: acerte um 360 Flip', f: named(/360 Flip/) },
    { at: '15:00', t: 'Liquidez: deslize na borda da banheira', f: hit('bath') },
    { at: '17:00', t: 'Fechamento: cinco manobras numa linha', f: long }] },
  desk: { sala: 'Mesa', dia: 'Terça', fim: ['Mesa limpa', 'Alguém vai notar em uma semana, mais ou menos.'], metas: [
    { at: '17:45', t: 'Cabeça erguida: acerte um heelflip', f: named(/Heelflip/) },
    { at: '17:50', t: 'Responder a todos: atravesse o teclado', f: (s) => all(s, 'keys') },
    { at: '18:00', t: 'Anotado a lápis: deslize no lápis inteiro', f: whole('pencil') },
    { at: '18:15', t: 'Chamado de TI: ande no monitor quebrado', f: (s) => all(s, 'screen') },
    { at: '18:30', t: 'Pelo livro: os dois livros numa linha só', f: (s) => s.pairs.book?.size > 1 },
    { at: '18:45', t: 'Papelada: desça pela folha impressa', f: (s) => s.down.has('paper') },
    { at: '19:00', t: 'Gaveta de baixo: deslize na borda da bandeja', f: hit('drawer') },
    { at: '19:30', t: 'Mesa rotativa: desça na própria cadeira', f: (s) => all(s, 'chair') },
    { at: '21:00', t: 'Hora extra: cinco manobras numa linha', f: long }] },
  kitchen: { sala: 'Cozinha', dia: 'Quarta', fim: ['Acabou o almoço', 'Durou quatro horas. Ninguém perguntou.'], metas: [
    { at: '12:00', t: 'Refogado rápido: acerte um shove-it', f: named(/Shove/) },
    { at: '12:10', t: 'Louça: desça nas duas cubas', f: (s) => all(s, 'left sink', 'right sink') },
    { at: '12:20', t: 'Modos à mesa: deslize num hashi inteiro', f: whole('chopstick') },
    { at: '12:30', t: 'Salteado: desça na wok', f: (s) => all(s, 'wok') },
    { at: '12:45', t: 'Massa fresca: desça pela massa até a mesa', f: (s) => s.down.has('dough') },
    { at: '13:00', t: 'Queijos e vinhos: pule o vão', f: (s) => s.gap },
    { at: '13:15', t: 'Carboidrato: deslize na baguete', f: hit('baguette') },
    { at: '13:30', t: 'Lavar à mão: desça a colher de pau', f: whole('wooden spoon') },
    { at: '15:00', t: 'De volta ao batente: cinco manobras numa linha', f: long }] },
};

/** O que a partida viu, para saber quais compromissos foram cumpridos. */
export class Agenda {
  constructor(sala) { this.dia = DIAS[sala]; this.feitos = new Set(); this.limpar(); this.rode = new Set(); this.pairs = {}; this.gap = false; this.down = new Set(); this.last = null; }
  limpar() { this.names = []; this.grinds = []; this.ends = []; this.len = 0; }
  /** wheels down on something. A basin counts once he is well inside it; a way down counts when he has come down it */
  andou(sk) { const b = sk.surf === 'porcelain' && sk.level.basins.find(b => b.name === sk.basin), k = b ? b.name : sk.surf, y = sk.pos.y; if (!b || y < b.y - b.H * 0.45) this.rode.add(k); if (this.last?.k !== k) this.top = y; if (this.top - y > 1.1) this.down.add(k); this.last = { k, x: sk.pos.x }; }
  pousou(surf, p) { if (surf === 'cheese' && this.last?.k === 'cheese' && (this.last.x + 15.65) * (p.x + 15.65) < 0) this.gap = true; }
  par(edge, z) { (this.pairs[edge] ??= new Set()).add({ soap: z < 1, book: z < -7.7 }[edge] ? 1 : 2); }
  /** Os compromissos cumpridos agora. */
  conferir() { const novos = []; this.dia.metas.forEach((m, i) => { if (!this.feitos.has(i) && m.f(this)) { this.feitos.add(i); novos.push(i); } }); this.limpar(); return novos; }
}
