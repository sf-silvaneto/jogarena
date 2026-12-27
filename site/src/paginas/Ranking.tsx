import { Realce } from '../Realce';
import { Cabeca, Moldura } from '../Moldura';
import { RankingCompleto } from '../Ranking';
import { desenhe, fogo, lago, temporal, serra } from '../jogos';

export function Ranking() {
  return (
    <Moldura atual="ranking">
      <main className="faixa pagina" id="conteudo" tabIndex={-1}>
        <Cabeca titulo="Ranking geral" texto="A soma de todos os jogos. Veja quem foi melhor hoje, na semana, no mês ou desde o começo." arte={<div className="podio"><span><img src="/img/cartas/capivara.svg" alt="" width={200} height={200} /><b>2</b></span><span><img src="/img/cartas/onca.svg" alt="" width={200} height={200} /><b>1</b></span><span><img src="/img/cartas/tucano.svg" alt="" width={200} height={200} /><b>3</b></span></div>} />
        <div className="dupla">
        <div className="texto"><RankingCompleto /></div>
        <div className="texto">
        <h2><Realce texto="Como *funciona*" /></h2>
        <ul>
          <li><strong>Na lista de cada jogo,</strong> que fica na página dele, vale o seu melhor resultado do período nos desafios do dia. Conta a onda em {fogo.nome}, os pontos em {serra.nome}, em {lago.nome} e em {desenhe.nome} e os pescadores em {temporal.nome}.</li>
          <li><strong>No geral:</strong> bater a meta do dia de um jogo vale 100 pontos. Quem não chega lá também pontua: metade da meta vale 50. O dobro da meta vale 200, o máximo por jogo em cada dia. Vale só a sua melhor partida do dia em cada jogo: as tentativas não somam.</li>
          <li><strong>Semana, mês e desde o começo:</strong> somam os seus dias, então quem joga em mais dias soma mais. No celular dá para fazer até 800 pontos por dia, e no computador, 1.000, porque {lago.nome} só abre nele</li>
          <li><strong>Quando recomeça:</strong> a lista de hoje, à meia-noite de Brasília; a da semana, na segunda-feira; a do mês, no dia 1º, sempre no mesmo horário. A partida vale para o dia em que começou.</li>
          <li>Tente quantas vezes quiser. Bateu a meta e quer parar? Os 100 pontos já são seus. No empate, fica na frente quem chegou primeiro.</li>
          <li>Só entra quem tocar em “Entrar no ranking” no fim da partida do desafio. Celular, computador, controle, ajuda na direção e mar calmo valem igual. A lista junta crianças, adultos, quem começou hoje e quem joga há meses: o seu recorde também conta como vitória.</li>
          <li>Você escolhe o apelido ou usa um sugerido, e ele vale para todos os jogos. Enquanto você estiver no ranking, ninguém mais usa o seu. Depois de um ano sem enviar pontos, ele fica livre. Não coloque nome completo, escola nem telefone.</li>
          <li>Pontuação rápida demais para ser possível fica escondida até uma pessoa conferir. Sua marca sumiu e você não concorda? <a href="/denuncias/#contestar">Peça para olharmos de novo</a>.</li>
        </ul>
        <p>Viu uma pontuação falsa ou um nome que ofende? <a href="/denuncias/">Faça uma denúncia</a>.</p>
        </div>
        </div>
      </main>
    </Moldura>
  );
}
