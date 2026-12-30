import { Gavetas, Moldura } from '../Moldura';
import { RankingCompleto } from '../Ranking';
import { useProntos } from '../ajustes';
import { lago } from '../jogos';

/** O máximo de um dia: 200 pontos por jogo. */
const teto = (jogos: number) => (jogos * 200).toLocaleString('pt-BR');

export function Ranking() {
  const prontos = useProntos();
  return (
    <Moldura atual="ranking">
      <main className="faixa pagina" id="conteudo" tabIndex={-1}>
        <RankingCompleto regras={(
          <Gavetas nivel="h2" partes={[
            { titulo: 'Como os pontos contam', corpo: <>
              <p><strong>Em todos os jogos:</strong> bater a meta do dia de um jogo vale 100 pontos. Metade da meta vale 50, e o dobro vale 200, o máximo por jogo em cada dia. Vale só a sua melhor partida do dia em cada jogo: as tentativas não somam.</p>
              <p><strong>Na lista de um jogo:</strong> vale o seu melhor resultado do período nos desafios do dia, no mesmo número da meta. Na maioria dos jogos, os pontos; em alguns, a onda, os pescadores ou os bambus.</p>
              <p>Tente quantas vezes quiser. Bateu a meta e quer parar? Os 100 pontos já são seus. No empate, fica na frente quem chegou primeiro.</p>
              <p>No celular dá para fazer até {teto(prontos.filter(j => j.onde.celular).length)} pontos por dia, e no computador, {teto(prontos.length)}{prontos.includes(lago) ? <>, porque {lago.nome} só abre nele</> : ''}.</p>
            </> },
            { titulo: 'Quando a lista recomeça', corpo: <>
              <p>A de hoje, à meia-noite de Brasília. A da semana, na segunda-feira. A do mês, no dia 1º. A partida vale para o dia em que começou.</p>
              <p>Semana, mês e desde o começo somam os seus dias, então quem joga em mais dias soma mais.</p>
            </> },
            { titulo: 'Quem aparece', corpo: <>
              <p>Só entra quem tocar em “Entrar no ranking” no fim da partida do desafio. Todos veem o apelido, o avatar e os pontos.</p>
              <p>Celular, computador, controle, ajuda na direção e mar calmo valem igual. A lista junta crianças, adultos, quem começou hoje e quem joga há meses: o seu recorde também conta como vitória.</p>
            </> },
            { titulo: 'O seu apelido', corpo: <>
              <p>Você escolhe um ou usa um sugerido, e ele vale para todos os jogos. Tem de 3 a 20 letras, números, espaço ou hífen, e um filtro recusa ofensas, telefone e nome que parece de verdade. Não coloque nome completo, escola nem telefone.</p>
              <p>Enquanto você estiver no ranking, ninguém mais usa o seu. Depois de um ano sem enviar pontos, ele fica livre, e outra pessoa pode usar.</p>
            </> },
            { titulo: 'Pontuação falsa ou nome que ofende', corpo: <>
              <p>Toque em “Denunciar um apelido”, embaixo da lista, ou <a href="/denuncias/">escreva para nós</a>. Uma pessoa confere cada caso.</p>
              <p>Pontuação rápida demais para ser possível fica escondida até alguém conferir. Sua marca sumiu e você não concorda? <a href="/denuncias/#contestar">Peça para olharmos de novo</a>.</p>
            </> },
          ]} />
        )} />
      </main>
    </Moldura>
  );
}
