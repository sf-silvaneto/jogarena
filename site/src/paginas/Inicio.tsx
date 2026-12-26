import { Album, Continuar } from '../Album';
import { Caramelo, ChamadaFinal, DesafioDoDia } from '../DesafioDoDia';
import { muitosJogos } from '../jogos';
import { MaisJogados } from '../MaisJogados';
import { Moldura } from '../Moldura';
import { RankingGeral } from '../Ranking';

const perguntas: { p: string; r: string | string[] }[] = [
  { p: 'É grátis mesmo?', r: 'É. Não precisa de cadastro, e não há compra nem propaganda.' },
  { p: 'Meu filho pode jogar?', r: ['Não há chat, contato com estranhos nem caixa de recompensa.', 'O ranking é opcional: quem entra mostra o apelido, o avatar e os pontos para todos, e pode apagar quando quiser.', 'Defenda o Fogo tem monstros e combate de fantasia.', 'Drift na Serra e Drift no Lago são corridas de carro sem ninguém na pista.', 'Resgate no Temporal tem relâmpagos fracos, que dá para desligar, e ninguém se fere.', 'Vale jogar uma partida antes e decidir.'] },
  { p: 'Preciso instalar alguma coisa?', r: 'Não precisa instalar nada: os jogos abrem no navegador. Drift no Lago é só para computador; os outros também funcionam no celular. O peso na página de cada jogo é o que ele usa de internet na primeira vez.' },
  { p: 'Como desafio um amigo?', r: 'Jogue uma partida e toque em “Desafiar no WhatsApp”. Em Defenda o Fogo, quem receber joga no mesmo mapa e vê a onda a passar. Em Drift na Serra e Drift no Lago, vê os pontos a passar na mesma pista. Em Resgate no Temporal, vê quantos pescadores precisa resgatar.' },
  { p: 'Como ganho cartas?', r: 'Cada dia do mês tem um bicho brasileiro. Vença um desafio do dia para ganhar o de hoje; cada outro desafio vencido no mesmo dia recupera um que ficou para trás. Conquistas também dão carta e liberam peças para o seu avatar. Nada é sorteado nem vendido.' },
  { p: 'Meu recorde e minhas cartas ficam salvos?', r: 'Ficam neste navegador. Se você limpar os dados do site, eles somem, então guarde uma cópia: em “Meu progresso”, o boneco no topo, você leva tudo para outro aparelho.' },
];

export function Inicio() {
  return (
    <Moldura atual="jogos">
      <main id="conteudo" tabIndex={-1}>
        <div className="faixa vitrine">
          <div className="abertura">
            <h1>Jogue e desafie seus amigos</h1>
            <p className="intro">Jogue e mande sua marca no WhatsApp para um amigo passar. Grátis, sem cadastro nem instalação.</p>
            <Continuar />
            <Caramelo />
          </div>
          <DesafioDoDia />
          <Album />
          <RankingGeral />
          {muitosJogos && <MaisJogados />}
        </div>
        <section className="faixa" aria-labelledby="combinado">
          <div className="combinado">
            <div>
              <h2 id="combinado">Pais: combinem o tempo de jogo</h2>
              <p>Escolham um limite por dia, a partir de 5 minutos. O jogo avisa antes de acabar e depois para.</p>
            </div>
            <a className="botao escuro" href="/tempo/">Escolher o limite</a>
          </div>
        </section>
        <section className="faixa duvidas" aria-labelledby="duvidas">
          <h2 id="duvidas">Dúvidas</h2>
          <div>
            {perguntas.map(({ p, r }) => (
              <details key={p}>
                <summary>{p}</summary>
                {typeof r === 'string' ? <p>{r}</p> : <ul>{r.map(f => <li key={f}>{f}</li>)}</ul>}
              </details>
            ))}
          </div>
        </section>
        <ChamadaFinal />
      </main>
    </Moldura>
  );
}
