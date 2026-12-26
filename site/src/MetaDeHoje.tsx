import { desafioDe, lerValor, type Jogo } from '../../jogos/comum/album';
import { terraDaSemente, useSementeDoDia } from './desafio';

/** O valor não se separa da unidade no fim da linha. */
export const lerJunto = (id: Jogo, n: number) => lerValor(id, n).replace(' ', '\u00a0');

/** O que fazer para vencer o desafio do dia deste jogo. Um texto só para a página inicial, a do jogo e o ranking dele. */
export function metaDoDia(id: Jogo, dia: number | null): string {
  if (dia === null) return 'Um desafio novo todo dia';
  const alvo = lerJunto(id, desafioDe(id, dia).meta), terra = terraDaSemente(dia);
  return `Desafio de hoje: ${id === 'defenda-o-fogo' ? `chegue à ${alvo} ${terra.em} ${terra.nome}` : id === 'resgate-no-temporal' ? `resgate ${alvo}` : `faça ${alvo} em uma volta`}`;
}
export const MetaDeHoje = ({ jogo }: { jogo: string }) => <p className="meta-de-hoje">{metaDoDia(jogo as Jogo, useSementeDoDia())}. Bateu a meta, venceu o desafio.</p>;
