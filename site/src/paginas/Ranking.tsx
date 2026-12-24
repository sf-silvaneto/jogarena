import { linkDoDesafio, useSementeDoDia } from '../desafio';
import { Moldura } from '../Moldura';
import { RankingCompleto } from '../Ranking';

export function Ranking() {
  const semente = useSementeDoDia();
  return (
    <Moldura>
      <main className="texto" id="conteudo" tabIndex={-1}>
        <h1>Ranking de hoje</h1>
        <p>Quem foi mais longe no desafio do dia. A lista recomeça à meia-noite de Brasília.</p>
        <RankingCompleto />
        <p><a className="botao" href={linkDoDesafio(semente)}>Jogar o desafio de hoje</a></p>
        <h2>Como funciona</h2>
        <ul>
          <li>Vale a sua maior onda do dia, e você pode tentar quantas vezes quiser.</li>
          <li>No empate, fica na frente quem chegou primeiro.</li>
          <li>Só entra quem tocar em “Entrar no ranking” no fim da partida.</li>
          <li>Os nomes são sorteados pelo site. Ninguém precisa mostrar o nome de verdade.</li>
          <li>Pontuação rápida demais para ser possível fica escondida até uma pessoa conferir.</li>
        </ul>
        <p>Viu uma pontuação falsa? <a href="/sobre/#denuncias">Faça uma denúncia</a>.</p>
      </main>
    </Moldura>
  );
}
