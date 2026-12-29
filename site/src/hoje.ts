// O desafio de hoje visto deste aparelho: o que falta vencer e para onde vai cada botão "Jogar".
import { conviteDaPartida, conviteDoFogo, desafioDe, type Jogo } from '../../jogos/comum/album';
import { useSyncExternalStore } from 'react';
import { useAjustes, useProntos } from './ajustes';
import { useSoToque } from './aparelho';
import { linkDaProva, useGuardado, useSementeDoDia } from './desafio';
import { useAlbum } from './guardados';
import { prontos, type JogoPronto } from './jogos';

export const provas = prontos;

// O jogo que está no alto da página inicial, para o convite do fim da página falar do mesmo.
let noAlto = '';
const ouvintes = new Set<() => void>();
export const porNoAlto = (id: string) => { if (id !== noAlto) { noAlto = id; ouvintes.forEach(f => f()); } };
export const useNoAlto = () => useSyncExternalStore(f => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => noAlto, () => '');

/** Só conta o que dá para jogar neste aparelho: no celular, ninguém pode vencer o que não abre. */
export function useDesafiosDeHoje() {
  const toque = useSoToque(), provas = useProntos(), dia = useSementeDoDia(), album = useAlbum(), venceuHoje = album.hoje.dia === dia ? album.hoje.jogos : [];
  const abrem = provas.filter(j => j.onde.celular || !toque), faltam = abrem.filter(j => !venceuHoje.includes(j.id));
  return { toque, dia, album, faltam, /** O próximo a vencer; com todos vencidos, o primeiro que abre aqui. */ proximo: faltam[0] ?? abrem[0]! };
}

/** Mensagem do WhatsApp com o que a pessoa fez no desafio de hoje. */
export const conviteDe = (id: Jogo, feito: number, dia: number) => id === 'defenda-o-fogo' ? conviteDoFogo(feito, dia) : conviteDaPartida(id, feito, dia);

/** A vitória de hoje que mais passou da meta, para o convite do fim da página. Nulo se o resultado ficou em outro aparelho. */
export function useMelhorVitoria(): { jogo: JogoPronto; valor: number; convite: string } | null {
  const dia = useSementeDoDia(), { fora } = useAjustes(), feitos = provas.map(j => useGuardado(`${j.id}.desafio`).split(':').map(Number)); // provas é fixa: sempre os mesmos hooks
  if (dia === null) return null;
  const [melhor] = provas.map((jogo, i) => { const [d, valor = 0] = feitos[i]!; return { jogo, valor, vezes: d === dia ? valor / desafioDe(jogo.id as Jogo, dia).meta : 0 }; }).filter(v => v.vezes >= 1 && !fora.includes(v.jogo.id)).sort((a, b) => b.vezes - a.vezes);
  return melhor ? { ...melhor, convite: conviteDe(melhor.jogo.id as Jogo, melhor.valor, dia) } : null;
}

/**
 * O botão do álbum abre o desafio de hoje até a pessoa vencer, para nenhuma partida deixar de valer a carta; depois, partida livre.
 * O nome do botão diz qual dos dois.
 */
export function useJogar(): (jogo: JogoPronto) => { desafio: boolean; link: { href: string; 'data-dia'?: string } } {
  const { dia, album } = useDesafiosDeHoje();
  return jogo => {
    const falta = provas.includes(jogo) && !(album.hoje.dia === dia && album.hoje.jogos.includes(jogo.id));
    return { desafio: falta, link: falta ? abrirDesafio(jogo, dia) : { href: `${jogo.endereco}#direto=1` } };
  };
}

/** Enquanto o dia não chega (página gerada), data-dia pede a public/tema.js que complete o endereço no toque. */
export const abrirDesafio = (jogo: JogoPronto, dia: number | null) => ({ href: linkDaProva(jogo, dia), 'data-dia': dia === null ? (jogo.id === 'defenda-o-fogo' ? 'semente' : 'dia') : undefined });
