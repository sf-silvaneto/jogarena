// Quem joga no lugar da pessoa: olha uma jogada a frente. Serve a dica, aos testes e a conta das metas.
import type { Partida } from '../partida.ts';
import { Acaso } from './acaso.ts';
import { LINHAS, linhaDe, type Jogada } from './tabuleiro.ts';

/** Quanto falta, em um numero que sobe. Na rapida, pontos contam mais. */
function adianto(p: Partida): number {
  let n = 0; for (const o of p.alvos()) n += (o.e === 'pontos' ? 1 : 4) * Math.min(o.tem, o.precisa) / Math.max(1, o.precisa);
  if (p.fase.objetivos.some(o => o.e === 'ossos')) p.tab.pecas.forEach((q, i) => { if (q?.item.e === 'osso') n += .25 * linhaDe(i) / LINHAS; });
  return n + p.pontos / (p.rapida ? 1500 : 40000);
}
/** desleixo: a chance de jogar qualquer uma. 0 joga bem; 0,35 e a pessoa comum; 1 so junta o que ve. */
export function escolher(p: Partida, acaso: Acaso, desleixo: number): Jogada | null {
  const l = p.tab.jogadas(); if (!l.length) return null; if (acaso.chance(desleixo)) return acaso.escolher(l);
  let melhor = -Infinity, qual = l[0]!;
  for (const j of l) {
    const c = p.copia(); c.tab.acaso = new Acaso(acaso.proximo()); c.tab.filas = c.tab.filas.map(() => new Acaso(acaso.proximo())); // sem espiar as pecas que vao cair
    c.trocar(j.a, j.b); c.tab.assentar(); const v = adianto(c) + acaso.um() * .01; if (v > melhor) { melhor = v; qual = j; }
  }
  return qual;
}
/** Joga ate o fim, sem tela. */
export function jogarTudo(p: Partida, semente: number, desleixo: number, usaDisparada = true) {
  const acaso = new Acaso(semente ^ 0xb07); let jogadas = 0, misturou = 0; const parar = () => { for (const s of p.tab.assentar()) if (s.e === 'misturou') misturou++; p.pagarTarefa(); };
  parar();
  while (!p.venceu) {
    if (usaDisparada && p.tab.cheio) { p.disparar(); parar(); continue; }
    if (!p.restam) { if (p.pedir()) continue; break; }
    const j = escolher(p, acaso, desleixo); if (!j) break; p.trocar(j.a, j.b); jogadas++; parar();
  }
  const venceu = p.venceu; if (venceu || p.rapida) { if (!p.rapida) { while (p.plantar()); p.pagarSobra(); } while (p.tab.soltarTudo()) parar(); }
  return { venceu, jogadas, misturou, pontos: p.pontos, patinhas: venceu ? p.patinhas : 0, contas: p.tab.contas, tarefa: p.tarefaFeita, disparadas: p.disparadas };
}
