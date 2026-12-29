import { CapaDoJogo, FinalDoJogo } from '../Chamada';
import { Creditos } from '../Creditos';
import { Rodape } from '../Moldura';
import { robos } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';
import { RankingDoJogo } from '../Ranking';
import { Realce } from '../Realce';
import { ParaPais } from '../Selos';
import { Tutorial } from '../Tutorial';

const cenas = [
  { arquivo: 'robos-no-subsolo-estacao', nome: 'Estação do Rio', alt: 'A agente Rin atira em robôs em uma estação de trem escura' },
  { arquivo: 'robos-no-subsolo-mercado', nome: 'Mercado Alagado', alt: 'Robôs cercam a agente Rin entre barracas e poças de água' },
  { arquivo: 'robos-no-subsolo-fundo', nome: 'Andares de baixo', alt: 'Explosão no meio de vários robôs em um dos últimos andares' },
];

// Os números saem de jogos/robos-no-subsolo/src/descida/game/game.ts. Mudou lá, mude aqui.
const regras = [
  { nome: 'Robôs', texto: 'Cada robô destruído vale pontos, e os maiores valem mais. Os campeões valem o triplo.' },
  { nome: 'Sequência', texto: 'Destruir outro robô em menos de 3 segundos soma 10% ao valor, até ele chegar a quatro vezes.' },
  { nome: 'Salas', texto: 'As portas trancam até o último robô cair. Cofres, geradores e salas com relógio pagam mais.' },
  { nome: 'Andares', texto: 'São nove. Alguns pedem um cartão ou geradores ligados, e os andares 3, 6 e 9 têm guardião.' },
  { nome: 'Implantes', texto: 'Entre um andar e outro, você escolhe uma melhoria entre três, sem pressa: o jogo espera você ler. Exemplos: Estrutura de titânio (+25 de vida), Mira assistida (+18% de dano) e Servomotores (anda mais rápido). Ela vale até o fim da partida e não se troca depois.' },
  { nome: 'Quando você cai', texto: 'A partida acaba. Na partida livre, dá para tentar o mesmo andar de novo.' },
  { nome: 'Desafio do dia', texto: 'Os andares e os implantes são iguais para todo mundo e mudam no dia seguinte.' },
];
const armas = [
  { nome: 'Vespa', texto: 'A pistola do começo. Não gasta munição.' },
  { nome: 'Falcão', texto: 'Metralhadora rápida, boa contra drones.' },
  { nome: 'Marreta', texto: 'Escopeta. De perto, derruba quase tudo.' },
  { nome: 'Lança', texto: 'Um raio forte que atravessa vários robôs.' },
  { nome: 'Raio', texto: 'Salta de um robô para outro. Na água, acerta todos os molhados.' },
  { nome: 'Fogo', texto: 'Queima uma área por alguns segundos.' },
  { nome: 'Descarga', texto: 'Enche com os robôs destruídos e acerta todos à vista.' },
];

export function RobosNoSubsolo() {
  return (
    <>
      <CapaDoJogo jogo={robos} />

      <Tutorial jogo="robos-no-subsolo" />

      <ListaDeRegras id="regras" titulo="Regras *da descida*" regras={regras} />
      <ListaDeRegras id="regras-2" titulo="Armas *e poderes*" regras={armas} />

      <section className="faixa">
        <h2><Realce texto="Nove andares, *cada vez mais fundo*" /></h2>
        <p className="intro">Na partida livre, os andares mudam a cada descida. As salas, os robôs e as armas do caminho também.</p>
        <div className="terras tres">
          {cenas.map(c => (
            <figure key={c.arquivo}>
              <img src={`/img/${c.arquivo}.webp`} alt={c.alt} width={960} height={640} loading="lazy" />
              <figcaption>{c.nome}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <RankingDoJogo jogo={robos} />

      <FinalDoJogo jogo={robos} titulo="Você chega até a Matriarca?" />
      <ParaPais jogo={robos} />
      <Creditos jogo="robos-no-subsolo" />
      <Rodape />
    </>
  );
}
