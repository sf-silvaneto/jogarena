export interface Cena { medir(l: number, a: number, pontos: number): void; desenhar(olho: number[], alvo: number[], bola: number[], giro: number, puxa: number, balanco: number): void }
export function criarCena(tela: HTMLCanvasElement): Cena | null;
