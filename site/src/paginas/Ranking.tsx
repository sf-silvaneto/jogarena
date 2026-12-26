import { Moldura } from '../Moldura';
import { RankingCompleto } from '../Ranking';

export function Ranking() {
  return (
    <Moldura atual="ranking">
      <main className="texto" id="conteudo" tabIndex={-1}>
        <h1>Ranking geral</h1>
        <p>A soma dos quatro jogos. Veja quem foi melhor hoje, na semana, no mês ou desde o começo.</p>
        <RankingCompleto />
        <h2>Como funciona</h2>
        <ul>
          <li><strong>Na lista de cada jogo,</strong> que fica na página dele, vale o seu melhor resultado do período nos desafios do dia. Conta a onda em Defenda o Fogo, os pontos em Drift na Serra e em Drift no Lago e os pescadores em Resgate no Temporal.</li>
          <li><strong>No geral:</strong> bater a meta do dia de um jogo vale 100 pontos, e o dobro da meta vale 200, o máximo por jogo em cada dia. A semana, o mês e a lista desde o começo somam os seus dias.</li>
          <li><strong>Quando recomeça:</strong> a lista de hoje, à meia-noite de Brasília; a da semana, na segunda-feira; a do mês, no dia 1º.</li>
          <li>Tente quantas vezes quiser. No empate, fica na frente quem chegou primeiro.</li>
          <li>Só entra quem tocar em “Entrar no ranking” no fim da partida do desafio.</li>
          <li>Você escolhe o apelido ou usa um sugerido, e ele vale para todos os jogos. Enquanto você estiver no ranking, ninguém mais usa o seu. Não coloque nome completo, escola nem telefone.</li>
          <li>Pontuação rápida demais para ser possível fica escondida até uma pessoa conferir.</li>
        </ul>
        <p>Viu uma pontuação falsa ou um nome que ofende? <a href="/sobre/#denuncias">Faça uma denúncia</a>.</p>
      </main>
    </Moldura>
  );
}
