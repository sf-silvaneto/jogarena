// As regras, sem desenho, som nem comando: pontos, saque, sets e a pontuacao que vai para o ranking.

export const NIVEIS = [
  { id: 'CLUB', nome: 'Iniciante', vezes: 1 },
  { id: 'PRO', nome: 'Profissional', vezes: 1.5 },
  { id: 'OLYMPIC', nome: 'Olímpico', vezes: 2 },
  { id: 'HYPER', nome: 'Relâmpago', vezes: 3 },
] as const;
export type Nivel = (typeof NIVEIS)[number]['id'];
export const VELOCIDADES = [1, 1.35, 1.7] as const;
/** 'set': um set de 11, o unico que vale ranking. 'cinco': melhor de cinco sets. 'rali': sem fim, so o maior rali. */
export type Modo = 'set' | 'cinco' | 'rali';
export type Lado = 'PLAYER' | 'AI';

/** Ponto meu 100, rebatida minha 10 e vitoria 1.000, vezes o nivel; cada velocidade acima da primeira soma um quarto. */
export const PONTO = 100, REBATIDA = 10, VITORIA = 1000;

export class Partida {
  eu = 0; ele = 0; meusSets = 0; setsDele = 0;
  saca: Lado = 'PLAYER';
  rali = 0; maiorRali = 0; rebatidas = 0; feitos = 0; cortadas = 0;
  venceu: Lado | null = null;
  private base = 0;
  readonly modo: Modo; readonly nivel: Nivel; readonly velocidade: number;
  constructor(modo: Modo = 'set', nivel: Nivel = 'CLUB', velocidade = 1) { this.modo = modo; this.nivel = nivel; this.velocidade = velocidade; }

  get vezes() { return NIVEIS.find(n => n.id === this.nivel)!.vezes + Math.max(0, VELOCIDADES.indexOf(this.velocidade as 1)) * .25; }
  get pontos() { return Math.round(this.base * this.vezes); }
  get acabou() { return this.venceu !== null; }

  rebateu(quem: Lado, forte: boolean) {
    this.rali++; if (this.rali > this.maiorRali) this.maiorRali = this.rali;
    if (quem === 'PLAYER') { this.rebatidas++; this.base += REBATIDA; if (forte) this.cortadas++; }
  }

  /** Alguem marcou. Devolve quem saca agora, ou null se a partida acabou, e quem fechou um set. */
  ponto(quem: Lado): { saca: Lado | null; set: Lado | null } {
    this.rali = 0;
    if (this.acabou) return { saca: null, set: null };
    if (this.modo === 'rali') return { saca: 'AI', set: null };
    if (quem === 'PLAYER') { this.eu++; this.feitos++; this.base += PONTO; } else this.ele++;
    // O saque troca a cada dois pontos, e a cada ponto no empate de 10.
    if ((this.eu >= 10 && this.ele >= 10) || (this.eu + this.ele) % 2 === 0) this.saca = this.saca === 'PLAYER' ? 'AI' : 'PLAYER';
    let set: Lado | null = null;
    if ((this.eu >= 11 || this.ele >= 11) && Math.abs(this.eu - this.ele) >= 2) {
      set = this.eu > this.ele ? 'PLAYER' : 'AI';
      if (set === 'PLAYER') this.meusSets++; else this.setsDele++;
      const precisa = this.modo === 'cinco' ? 3 : 1;
      if (this.meusSets >= precisa || this.setsDele >= precisa) { this.venceu = set; if (set === 'PLAYER') this.base += VITORIA; return { saca: null, set }; }
      this.eu = 0; this.ele = 0;
    }
    return { saca: this.saca, set };
  }
}

/** Numeros iguais para todos a partir de um numero (mulberry32). */
export function sorteDe(semente: number) {
  let a = semente >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
