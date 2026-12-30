// A partida da Jogarena em volta da mesa do original (mesa/nucleo.js): de quem e a vez, os pontos e os feitos. Sem tela, som nem teclado.
// A mesma semente e as mesmas tacadas dao a mesma partida, e a conta da mesa anda em passos de um milesimo: tela rapida nao muda o resultado.
import { Core, type Juiz, type Mesa, type Nivel, type Tacada } from './mesa/nucleo.js';

export const NIVEIS: Nivel[] = ['barfly', 'regular', 'shark'];
export const BOLA = 100, SEGUIDA = 50, SOBRA = 50, FALTA = 50;
/** Ganhar de quem joga melhor vale mais. */
export const VITORIA: Record<Nivel, number> = { barfly: 300, regular: 500, shark: 800 };
export interface Escolha { lugar: [number, number] | null; tacada: Tacada; rng: number }
/** Onde por a branca, se ela esta na mao, e a tacada. Mexe na mesa recebida: passe uma copia. */
export function escolher(m: Mesa, nivel: Nivel): Escolha {
  const lugar = m.inHand ? Core.planPlacement(m, nivel) : null; if (lugar) Core.place(m, ...lugar);
  const { shot } = Core.plan(m, nivel); return { lugar, tacada: shot, rng: m.rng };
}
export type Modo = 'computador' | 'dois';
export interface Resultado extends Juiz { ganhou: number }

export class Partida {
  mesa: Mesa;
  pontos = 0;
  sequencia = 0;
  /** Os feitos, para as conquistas, as estrelas e as missoes. */
  melhorSequencia = 0;
  encacapadas = 0;
  faltas = 0;
  vitorias = 0;
  semente: number;
  nivel: Nivel;
  modo: Modo;
  private sobra = 0;
  constructor(semente: number, nivel: Nivel = 'regular', modo: Modo = 'computador') { this.semente = semente; this.nivel = nivel; this.modo = modo; this.mesa = Core.newGame({ seed: semente >>> 0 || 1 }); }

  get acabou() { return this.mesa.phase === 'over'; }
  get rolando() { return this.mesa.phase === 'rolling'; }
  /** A vez e de uma pessoa, e nao do computador. */
  get daPessoa() { return this.modo === 'dois' || this.mesa.turn === 0; }
  tacar(t: Tacada) { this.sobra = 0; return Core.shoot(this.mesa, t); }
  /** Anda a mesa. Verdadeiro enquanto alguma bola rola. */
  passo(dt: number): boolean {
    if (!this.rolando) return false;
    for (this.sobra += dt; this.sobra >= Core.DT; this.sobra -= Core.DT) if (!Core.step(this.mesa)) { this.sobra = 0; return false; }
    return true;
  }
  /** As bolas pararam: decide falta, vez e fim, e conta os pontos de quem joga contra o computador. */
  julgar(): Resultado {
    const m = this.mesa, meu = m.turn === 0, fim = !Core.legalTargets(m, 0).some(n => n !== 8); m.phase = 'aim';
    const r = Core.judge(m), antes = this.pontos;
    if (this.modo === 'computador' && meu) {
      const minhas = r.foul ? 0 : r.pots.filter(n => n !== 0 && n !== 8 && (!m.groups[0] || Core.groupOf(n) === m.groups[0])).length;
      for (let i = 0; i < minhas; i++) { this.sequencia++; this.encacapadas++; this.pontos += BOLA + SEGUIDA * Math.min(6, this.sequencia - 1); }
      this.melhorSequencia = Math.max(this.melhorSequencia, this.sequencia);
      if (r.foul) { this.faltas++; this.pontos = Math.max(0, this.pontos - FALTA); }
      if (!r.keep && r.win !== 0) this.sequencia = 0;
    }
    if (this.modo === 'computador' && r.win === 0) {
      this.vitorias = 1; const dele = m.groups[1];
      this.pontos += VITORIA[this.nivel] + SOBRA * (fim && meu ? m.balls.filter(b => b.on && Core.groupOf(b.n) === dele).length : 0);
    }
    return { ...r, ganhou: this.pontos - antes };
  }
  /** A jogada do computador, ou do piloto dos testes. Pensa em uma copia, para nao mexer na mesa. */
  pensar(nivel = this.nivel): Escolha { const e = escolher(Core.clone(this.mesa), nivel); this.aceitar(e); return e; }
  /** Poe a branca no lugar escolhido e guarda onde o sorteio parou. */
  aceitar(e: Escolha) { this.mesa.rng = e.rng; if (e.lugar) Core.place(this.mesa, ...e.lugar); }
}
