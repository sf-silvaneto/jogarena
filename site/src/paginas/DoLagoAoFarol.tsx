import { CapaDoJogo, FinalDoJogo } from '../Chamada';
import { Creditos } from '../Creditos';
import { Rodape } from '../Moldura';
import { farol } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';
import { RankingDoJogo } from '../Ranking';
import { Realce } from '../Realce';
import { ParaPais } from '../Selos';
import { Tutorial } from '../Tutorial';

const cenas = [
  { arquivo: 'do-lago-ao-farol-lago', nome: 'Beira do lago', alt: 'Um carro verde na estrada à beira do lago, com montanhas de neve ao fundo' },
  { arquivo: 'do-lago-ao-farol-serra', nome: 'Alto da serra', alt: 'Um carro vermelho em uma curva no alto da serra' },
  { arquivo: 'do-lago-ao-farol-cabine', nome: 'Dentro do carro', alt: 'A estrada molhada vista de dentro do carro, com o volante e o painel' },
];

// Os números saem de jogos/do-lago-ao-farol/src/partida.ts. Mudou lá, mude aqui.
const regras = [
  { nome: 'Caminho', texto: 'Andar o trecho inteiro vale 2.000 pontos, contados enquanto você dirige.' },
  { nome: 'Posição', texto: 'Na chegada, cada rival que ficou para trás vale 1.000 pontos.' },
  { nome: 'Ritmo', texto: 'Quanto mais rápido você cruza a chegada, mais ganha, até 2.000 pontos.' },
  { nome: 'Sem bater', texto: 'Chegar inteiro vale 1.000 pontos. Cada batida tira 200, até zerar: o bônus nunca fica negativo.' },
  { nome: 'Batida forte', texto: 'O carro amassa e pode até parar. Depois ele volta para a pista e a corrida continua.' },
  { nome: 'Desafio do dia', texto: 'O trecho, o carro e o clima são iguais para todo mundo e mudam no dia seguinte.' },
];
const escolhas = [
  { nome: 'Trechos', texto: 'São seis, de uns 4 km cada. Também dá para fazer a viagem inteira, de 24 km.' },
  { nome: 'Carros', texto: 'São três, e cada um acelera e faz curva de um jeito.' },
  { nome: 'Clima', texto: 'Tarde seca, pôr do sol, chuva ou um tempo que muda no caminho. No molhado, freie antes.' },
  { nome: 'Câmeras', texto: 'Atrás do carro, no capô ou lá dentro, com o painel funcionando.' },
  { nome: 'Passeio', texto: 'Sem rivais e sem pontos, só para dirigir e olhar a paisagem.' },
];

export function DoLagoAoFarol() {
  return (
    <>
      <CapaDoJogo jogo={farol} />

      <Tutorial jogo="do-lago-ao-farol" />

      <ListaDeRegras id="regras" titulo="Regras *da corrida*" regras={regras} />
      <ListaDeRegras id="regras-2" titulo="O que dá *para escolher*" regras={escolhas} />

      <section className="faixa">
        <h2><Realce texto="Uma estrada só, *do lago até o farol*" /></h2>
        <p className="intro">São 24 km com vilas, túneis, pontes e o alto da serra. Na partida livre, você escolhe o trecho, o carro e o clima.</p>
        <div className="terras tres">
          {cenas.map(c => (
            <figure key={c.arquivo}>
              <img src={`/img/${c.arquivo}.webp`} alt={c.alt} width={960} height={640} loading="lazy" />
              <figcaption>{c.nome}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <RankingDoJogo jogo={farol} />

      <FinalDoJogo jogo={farol} titulo="Você chega na frente?" />
      <ParaPais jogo={farol} />
      <Creditos jogo="do-lago-ao-farol" />
      <Rodape />
    </>
  );
}
