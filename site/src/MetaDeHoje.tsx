import { REGRAS } from '../../jogos/cadastro';
import { desafioDe, lerValor, type Jogo } from '../../jogos/comum/album';
import { terraDaSemente, useSementeDoDia } from './desafio';

/** O valor não se separa da unidade no fim da linha. */
export const lerJunto = (id: Jogo, n: number) => lerValor(id, n).replace(' ', '\u00a0');

/** O que fazer para vencer o desafio do dia deste jogo. Um texto só para a página inicial, a do jogo e o ranking dele. */
export function metaDoDia(id: Jogo, dia: number | null): string {
  if (dia === null) return 'Um desafio novo todo dia';
  const alvo = lerJunto(id, desafioDe(id, dia).meta), terra = terraDaSemente(dia);
  const onde = id === 'defenda-o-fogo' ? ` ${terra.em} ${terra.nome}` : REGRAS[id].largadaMuda ? ' em uma volta' : '';
  return `Desafio de hoje: ${REGRAS[id].verbo[0].toLowerCase()} ${alvo}${onde}`;
}
/** Só a meta, em poucas palavras, para as miniaturas. */
export const metaCurta = (id: Jogo, dia: number): string => `${REGRAS[id].verbo[0].toLowerCase()} ${lerJunto(id, desafioDe(id, dia).meta)}`;
/** A mesma frase, com "Desafio de hoje:" em outra cor, para a meta se destacar. */
export function MetaEmCores({ jogo, dia }: { jogo: Jogo; dia: number | null }) {
  const [rotulo, alvo] = metaDoDia(jogo, dia).split(': ');
  return alvo ? <><span className="rotulo">{rotulo}:</span> {alvo}</> : <>{rotulo}</>;
}
export const MetaDeHoje = ({ jogo }: { jogo: string }) => <p className="meta-de-hoje"><MetaEmCores jogo={jogo as Jogo} dia={useSementeDoDia()} />. Bateu a meta, venceu o desafio. Vale até a meia-noite de Brasília.</p>;
