// O xadrez ao contrário: vence quem levar o xeque-mate. Aqui ficam o "obrigado a dar mate" dos desafios e o computador da partida.
import { chave, emXeque, fazer, legais, mate, semMaterial, type Cor, type Jogada, type Posicao } from './xadrez.ts';

/** Quem vai jogar é obrigado a dar mate: há jogada, e toda jogada dele dá mate. */
export function obrigado(p: Posicao) { const l = legais(p); return l.length > 0 && l.every(j => mate(fazer(p, j))); }
/** As jogadas que já obrigam o outro lado a dar mate. */
export const chaves = (p: Posicao, teto = 2) => { const r: Jogada[] = []; for (const j of legais(p)) { if (obrigado(fazer(p, j))) r.push(j); if (r.length >= teto) break; } return r; };

export type Nivel = 1 | 2 | 3;
const VALOR: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }, FIM = 1000;
/** A nota de quem vai jogar. Ao contrário do xadrez comum, peça a mais atrapalha (é mais fácil dar mate sem querer) e rei exposto ajuda. */
function nota(p: Posicao, jogadas: number) {
  let n = 0;
  for (let i = 0; i < 64; i++) {
    const x = p.casas[i]!; if (!x) continue;
    const t = x.toLowerCase(), meu = (x < 'a') === (p.vez === 'w');
    let v = -VALOR[t]!; if (t === 'k') { const linha = x < 'a' ? i >> 3 : 7 - (i >> 3); v = linha * .5; }
    n += meu ? v : -v;
  }
  return n - jogadas * .03;
}
function busca(p: Posicao, fundo: number, a: number, b: number, vistas: Set<string>): number {
  const l = legais(p);
  // Levar mate é a vitória de quem ia jogar.
  if (!l.length) return emXeque(p) ? FIM + fundo : 0;
  if (p.meios >= 100 || semMaterial(p) || vistas.has(chave(p))) return 0;
  if (fundo <= 0) return nota(p, l.length);
  l.sort((x, y) => (y.come ? 1 : 0) - (x.come ? 1 : 0));
  for (const j of l) { const v = -busca(fazer(p, j), fundo - 1, -b, -a, vistas); if (v > a) a = v; if (a >= b) break; }
  return a;
}
/** A jogada do computador. `sorte` devolve de 0 a 1; `vistas` são as posições já repetidas. */
export function pensar(p: Posicao, nivel: Nivel, sorte: () => number, vistas: Set<string> = new Set()): Jogada | null {
  const l = legais(p); if (!l.length) return null;
  // O iniciante olha só a resposta e erra bastante; o mais forte olha mais um lance.
  const fundo = nivel, ruido = [0, 4, 1, .2][nivel]!;
  let melhor = l[0]!, topo = -Infinity;
  for (const j of l) {
    const v = -busca(fazer(p, j), fundo - 1, -Infinity, ruido ? Infinity : -topo, vistas) + sorte() * ruido;
    if (v > topo) { topo = v; melhor = j; }
  }
  return melhor;
}
export const vencedor = (p: Posicao): Cor | 'empate' | null => { if (!legais(p).length) return emXeque(p) ? p.vez : 'empate'; return p.meios >= 100 || semMaterial(p) ? 'empate' : null; };
