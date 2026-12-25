import { Moldura } from '../Moldura';
import { RankingCompleto } from '../Ranking';

export function Ranking() {
  return (
    <Moldura>
      <main className="texto" id="conteudo" tabIndex={-1}>
        <h1>Ranking de hoje</h1>
        <p>Cada jogo tem a sua lista no desafio do dia, e a geral soma todos. Tudo recomeça à meia-noite de Brasília.</p>
        <RankingCompleto />
        <h2>Como funciona</h2>
        <ul>
          <li><strong>Em cada jogo:</strong> vale o seu melhor resultado do dia. Conta a onda no Brasa, os pontos no Poeira e no Cerejeira Drift e os pescadores no Mar Bravo.</li>
          <li><strong>No geral:</strong> bater a meta do dia de um jogo vale 100 pontos, e o dobro da meta vale 200, o máximo por jogo. Quem joga mais de um soma mais.</li>
          <li>Tente quantas vezes quiser. No empate, fica na frente quem chegou primeiro.</li>
          <li>Só entra quem tocar em “Entrar no ranking” no fim da partida do desafio.</li>
          <li>Você escolhe o apelido ou usa um sugerido, e ele vale para todos os jogos. Não coloque nome completo, escola nem telefone.</li>
          <li>Pontuação rápida demais para ser possível fica escondida até uma pessoa conferir.</li>
        </ul>
        <p>Viu uma pontuação falsa ou um nome que ofende? <a href="/sobre/#denuncias">Faça uma denúncia</a>.</p>
      </main>
    </Moldura>
  );
}
