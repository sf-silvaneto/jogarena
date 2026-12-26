// As regras da partida, sem desenho, som nem teclado. E o que o teste joga sozinho, e o que voce troca primeiro.
// Tres cuidados que valem para qualquer jogo: a mesma semente da a mesma partida, a conta anda em passos de tempo iguais
// (tela de 120 Hz nao rende mais pontos que a de 60), e a pontuacao e um numero inteiro em que maior e melhor.
export const LARGURA = 10, ALTURA = 12, CHAO = 11, DURACAO = 45;
const PASSO = 1 / 120, CESTO = .95, VELOCIDADE = 9.5;

export interface Fruta { x: number; y: number; v: number }
export type Aviso = { tipo: 'apanhou' | 'caiu'; x: number };

/** Sorteio com semente. Nunca use Math.random() no que muda o resultado. */
export function sortear(semente: number) {
  let s = semente >>> 0;
  return () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

export class Partida {
  x = LARGURA / 2;
  pontos = 0;
  sequencia = 0;
  /** Um feito, para as conquistas: vai em registrar(..., { sequencia }). */
  melhorSequencia = 0;
  resta = DURACAO;
  frutas: Fruta[] = [];
  private sorteio: () => number;
  private proxima = .4;
  private sobra = 0;
  constructor(semente: number) { this.sorteio = sortear(semente); }

  get acabou() { return this.resta <= 0; }
  /** lado: -1 a 1. Devolve o que aconteceu, para o jogo tocar som e mostrar recado. */
  passo(dt: number, lado: number): Aviso[] {
    const avisos: Aviso[] = [];
    for (this.sobra += dt; this.sobra >= PASSO && !this.acabou; this.sobra -= PASSO) this.umPasso(lado, avisos);
    return avisos;
  }
  private umPasso(lado: number, avisos: Aviso[]) {
    this.resta = Math.max(0, this.resta - PASSO);
    this.x = Math.min(LARGURA - CESTO, Math.max(CESTO, this.x + lado * VELOCIDADE * PASSO));
    const andou = 1 - this.resta / DURACAO;
    this.proxima -= PASSO;
    if (this.proxima <= 0) {
      this.proxima = 1.1 - .5 * andou;
      this.frutas.push({ x: 1 + this.sorteio() * (LARGURA - 2), y: 2.2 + this.sorteio(), v: 4 + 2.6 * andou });
    }
    this.frutas = this.frutas.filter(f => {
      f.y += f.v * PASSO;
      if (f.y < CHAO - .8) return true;
      if (f.y < CHAO - .35 && Math.abs(f.x - this.x) < CESTO) {
        this.pontos++; this.sequencia++; this.melhorSequencia = Math.max(this.melhorSequencia, this.sequencia);
        avisos.push({ tipo: 'apanhou', x: f.x }); return false;
      }
      if (f.y < CHAO) return true;
      this.sequencia = 0; avisos.push({ tipo: 'caiu', x: f.x }); return false;
    });
  }
  /** Piloto automatico: joga nos testes e passeia no fundo da abertura. Mostra o teto da pontuacao, nao o normal. */
  piloto(): number {
    const alvo = this.frutas.reduce<Fruta | null>((a, f) => !a || f.y > a.y ? f : a, null), d = (alvo?.x ?? LARGURA / 2) - this.x;
    return Math.max(-1, Math.min(1, d * 3));
  }
}
