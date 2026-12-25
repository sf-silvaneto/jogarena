import { linkDoDesafio, useSementeDoDia } from '../desafio';
import { Moldura } from '../Moldura';
import { RankingCompleto } from '../Ranking';

export function Ranking() {
  const semente = useSementeDoDia();
  return (
    <Moldura>
      <main className="texto" id="conteudo" tabIndex={-1}>
        <h1>Ranking do Brasa</h1>
        <p>Quem foi mais longe hoje no desafio do dia do Brasa. A lista recomeça à meia-noite de Brasília. Os outros jogos ainda não têm ranking: neles, vença a meta do dia e desafie um amigo.</p>
        <RankingCompleto />
        <p><a className="botao" href={linkDoDesafio(semente)}>Jogar o desafio do Brasa</a></p>
        <h2>Como funciona</h2>
        <ul>
          <li>Vale a sua maior onda do dia, e você pode tentar quantas vezes quiser.</li>
          <li>No empate, fica na frente quem chegou primeiro.</li>
          <li>Só entra quem tocar em “Entrar no ranking” no fim da partida.</li>
          <li>Você escolhe o apelido ou usa um sugerido. Não coloque nome completo, escola nem telefone.</li>
          <li>Pontuação rápida demais para ser possível fica escondida até uma pessoa conferir.</li>
        </ul>
        <p>Viu uma pontuação falsa ou um nome que ofende? <a href="/sobre/#denuncias">Faça uma denúncia</a>.</p>
      </main>
    </Moldura>
  );
}
