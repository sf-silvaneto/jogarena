// A barra da tacada: um toque comeca, o segundo trava a forca, o terceiro acerta a linha. No putt sao dois: a mira ja e a linha.
// As contas usam a hora do toque, e nao a do quadro: em aparelho lento a pessoa nao perde a tacada por causa da imagem.
/** Ate quanto fora do tempo ainda e na mosca, e quanto da o maior erro, em milissegundos. */
export const MOSCA = 30, ERRO = 190;
export type FaseDaBarra = 'parada' | 'forca' | 'linha';
export function criarBarra() {
  let fase: FaseDaBarra = 'parada', desde = 0, forca = 0, putt = false, volta = 800;
  const sobe = () => putt ? 1500 : 1150;
  return {
    get fase() { return fase; }, get forca() { return forca; },
    /** Onde o marcador esta, de um pouco abaixo de 0 ate 1. */
    lugar(agora: number) { const t = agora - desde; if (fase === 'forca') { const s = sobe(); return t < s ? t / s : Math.max(0, 2 - t / s); } return fase === 'linha' ? forca * (1 - t / volta) : 0; },
    /** Quanto da barra a faixa da mosca ocupa para cada lado do zero. */
    get faixa() { return forca * MOSCA / volta; },
    comecar(agora: number, ePutt: boolean) { fase = 'forca'; desde = agora; putt = ePutt; forca = 0; },
    parar() { fase = 'parada'; },
    /** Um toque. Devolve a tacada quando ela sai. */
    tocar(agora: number): { parte: number; erro: number } | null {
      if (fase === 'forca') { forca = Math.max(.02, this.lugar(agora)); if (putt) { fase = 'parada'; return { parte: forca, erro: 0 }; } volta = Math.max(620, forca * 950); fase = 'linha'; desde = agora; return null; }
      if (fase !== 'linha') return null; const d = agora - desde - volta, e = Math.abs(d) <= MOSCA ? 0 : Math.max(-1, Math.min(1, Math.sign(d) * (Math.abs(d) - MOSCA) / (ERRO - MOSCA)));
      // Dois toques sem querer, um em cima do outro, nao estragam a tacada.
      if (agora - desde < 160) return null; fase = 'parada'; return { parte: forca, erro: e };
    },
    /** O que acontece sem toque: a forca volta a zero e cancela; a linha passa e a bola sai torta. */
    passar(agora: number): 'cancelou' | { parte: number; erro: number } | null {
      if (fase === 'forca' && agora - desde > sobe() * 2) { fase = 'parada'; return 'cancelou'; }
      if (fase === 'linha' && agora - desde - volta > ERRO) { fase = 'parada'; return { parte: forca, erro: 1 }; } return null;
    },
  };
}
