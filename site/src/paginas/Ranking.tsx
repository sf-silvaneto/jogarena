import { Cabeca, Moldura } from '../Moldura';
import { RankingCompleto } from '../Ranking';
import { brasa, cerejeira, marBravo, poeira } from '../jogos';

export function Ranking() {
  return (
    <Moldura atual="ranking">
      <main className="faixa pagina" id="conteudo" tabIndex={-1}>
        <Cabeca titulo="Ranking geral" texto="A soma dos quatro jogos. Veja quem foi melhor hoje, na semana, no mês ou desde o começo." arte={<div className="podio"><span><img src="/img/cartas/capivara.svg" alt="" width={200} height={200} /><b>2</b></span><span><img src="/img/cartas/onca.svg" alt="" width={200} height={200} /><b>1</b></span><span><img src="/img/cartas/tucano.svg" alt="" width={200} height={200} /><b>3</b></span></div>} />
        <div className="dupla">
        <div className="texto"><RankingCompleto /></div>
        <div className="texto">
        <h2>Como funciona</h2>
        <ul>
          <li><strong>Na lista de cada jogo,</strong> que fica na página dele, vale o seu melhor resultado do período nos desafios do dia. Conta a onda em {brasa.nome}, os pontos em {poeira.nome} e em {cerejeira.nome} e os pescadores em {marBravo.nome}.</li>
          <li><strong>No geral:</strong> bater a meta do dia de um jogo vale 100 pontos. Quem não chega lá também pontua: metade da meta vale 50. O dobro da meta vale 200, o máximo por jogo em cada dia. A semana, o mês e a lista desde o começo somam os seus dias.</li>
          <li><strong>Quando recomeça:</strong> a lista de hoje, à meia-noite de Brasília; a da semana, na segunda-feira; a do mês, no dia 1º.</li>
          <li>Tente quantas vezes quiser. No empate, fica na frente quem chegou primeiro.</li>
          <li>Só entra quem tocar em “Entrar no ranking” no fim da partida do desafio.</li>
          <li>Você escolhe o apelido ou usa um sugerido, e ele vale para todos os jogos. Enquanto você estiver no ranking, ninguém mais usa o seu. Não coloque nome completo, escola nem telefone.</li>
          <li>Pontuação rápida demais para ser possível fica escondida até uma pessoa conferir.</li>
        </ul>
        <p>Viu uma pontuação falsa ou um nome que ofende? <a href="/denuncias/">Faça uma denúncia</a>.</p>
        </div>
        </div>
      </main>
    </Moldura>
  );
}
