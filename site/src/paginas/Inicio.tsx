import { Album, Continuar } from '../Album';
import { linkDoDesafio, useSementeDoDia } from '../desafio';
import { DesafioDoDia } from '../DesafioDoDia';
import { MaisJogados } from '../MaisJogados';
import { Moldura } from '../Moldura';
import { RankingDeHoje } from '../Ranking';

const perguntas = [
  { p: 'É grátis mesmo?', r: 'É. Não há cadastro, compra nem propaganda.' },
  { p: 'Meu filho pode jogar?', r: 'Não há chat, contato com estranhos nem caixa de recompensa. Brasa tem monstros e combate de fantasia, e Poeira e Cerejeira Drift são corridas de carro sem ninguém na pista. Mar Bravo tem um temporal com relâmpagos fracos, que dá para desligar, e ninguém se fere. Vale jogar uma partida antes e decidir.' },
  { p: 'Preciso instalar alguma coisa?', r: 'Não precisa instalar nada: os jogos abrem no navegador. Cerejeira Drift é só para computador; os outros também funcionam no celular. O peso ao lado de cada jogo é o que ele usa de internet na primeira vez.' },
  { p: 'Como desafio um amigo?', r: 'Jogue uma partida e toque em “Desafiar no WhatsApp”. Em Brasa, quem receber joga no mesmo mapa e vê a onda a passar. Em Poeira e Cerejeira Drift, vê os pontos a passar na mesma pista. Em Mar Bravo, vê quantos pescadores precisa resgatar.' },
  { p: 'Como ganho cartas?', r: 'Vença um desafio do dia para ganhar o bicho daquele dia. Conquistas, como chegar à onda 10 em Brasa, também dão carta. Nada é sorteado nem vendido, e o bicho que você perder volta em oito dias.' },
  { p: 'Meu recorde e minhas cartas ficam salvos?', r: 'Ficam neste navegador. Se você limpar os dados do site, eles somem, então guarde uma cópia: em “Meu progresso”, o boneco no topo, você leva tudo para outro aparelho.' },
];

export function Inicio() {
  const semente = useSementeDoDia();
  return (
    <Moldura atual="jogos">
      <main id="conteudo" tabIndex={-1}>
        <div className="faixa vitrine">
          <div className="abertura">
            <h1>Jogue e desafie seus amigos</h1>
            <p className="intro">Veja até onde você chega e mande o desafio no WhatsApp. Grátis, sem cadastro e sem instalar nada.</p>
            <img className="caramelo" src="/img/caramelo.svg" alt="" width={220} height={226} />
          </div>
          <Continuar />
          <DesafioDoDia />
          <RankingDeHoje />
          <Album />
          <MaisJogados />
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
                <p>{r}</p>
              </details>
            ))}
          </div>
        </section>
        <section className="faixa final">
          <h2>Até que onda você chega?</h2>
          <a className="botao" href={linkDoDesafio(semente)}>Jogar o desafio de hoje</a>
        </section>
      </main>
    </Moldura>
  );
}
