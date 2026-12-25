// O desafio de hoje visto deste aparelho: o que falta vencer e para onde vai cada botão "Jogar".
import { useSoToque } from './aparelho';
import { linkDaProva, useSementeDoDia } from './desafio';
import { useAlbum } from './guardados';
import { brasa, cerejeira, marBravo, poeira, type JogoPronto } from './jogos';

export const provas = [brasa, poeira, cerejeira, marBravo];

/** Só conta o que dá para jogar neste aparelho: no celular, ninguém pode vencer o que não abre. */
export function useDesafiosDeHoje() {
  const toque = useSoToque(), dia = useSementeDoDia(), album = useAlbum(), venceuHoje = album.hoje.dia === dia ? album.hoje.jogos : [];
  const abrem = provas.filter(j => j.onde.celular || !toque), faltam = abrem.filter(j => !venceuHoje.includes(j.id));
  return { toque, dia, album, faltam, /** O próximo a vencer; com todos vencidos, o primeiro que abre aqui. */ proximo: faltam[0] ?? abrem[0]! };
}

/** "Jogar" abre o desafio de hoje até a pessoa vencer, para nenhuma partida deixar de valer a carta. Depois, partida livre. */
export function useJogar(): (jogo: JogoPronto) => { href: string; 'data-dia'?: string } {
  const { dia, album } = useDesafiosDeHoje();
  return jogo => {
    const falta = provas.includes(jogo) && !(album.hoje.dia === dia && album.hoje.jogos.includes(jogo.id));
    return falta ? abrirDesafio(jogo, dia) : { href: `${jogo.endereco}#direto=1` };
  };
}

/** Enquanto o dia não chega (página gerada), data-dia pede a public/tema.js que complete o endereço no toque. */
export const abrirDesafio = (jogo: JogoPronto, dia: number | null) => ({ href: linkDaProva(jogo, dia), 'data-dia': dia === null ? (jogo.id === 'brasa' ? 'semente' : 'dia') : undefined });
