import { MolduraDoJogo } from '../Chamada';
import { basquete } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';

const cenas = [
  { arquivo: 'basquete-no-terraco-cesta', nome: 'A cesta', alt: 'A bola laranja passa pela rede, com o céu do fim da tarde ao fundo' },
  { arquivo: 'basquete-no-terraco-arremesso', nome: 'O arremesso', alt: 'A bola no alto, a caminho da tabela, em uma quadra no alto de um prédio' },
  { arquivo: 'basquete-no-terraco-quadra', nome: 'A quadra', alt: 'A quadra azul e vermelha no terraço, com a cidade acesa e o sol se pondo' },
];

// Os números saem de jogos/basquete-no-terraco/src/partida.ts e de quadra/regras.js. Mudou lá, mude aqui.
const jeitos = [
  { nome: 'Deslizar', texto: 'Segure a bola, deslize para a cesta e solte em movimento. Mais rápido vai mais longe.' },
  { nome: 'Estilingue', texto: 'Puxe para baixo e solte. Os pontinhos mostram o caminho da bola, já com o vento.' },
  { nome: 'Pulo', texto: 'Segure para pular e solte quando os círculos se juntarem. A mira é com o jogo.' },
];
const pontos = [
  { nome: 'Cesta', texto: 'Tocando no aro vale 2, limpa vale 3 e de tabela vale 4.' },
  { nome: 'Sequência', texto: 'Da terceira cesta seguida em diante, cada uma vale 1 a mais.' },
  { nome: 'Vento', texto: 'Começa depois de 20 segundos e fica mais forte nos últimos 20, quando toda cesta vale 1 a mais.' },
  { nome: 'Desafio do dia', texto: 'Os mesmos lugares e o mesmo vento para todos.' },
];

const sobre = { titulo: 'Um minuto no *alto do prédio*', texto: 'A cada arremesso a bola muda de lugar, e no fim o vento aperta.' };

export function BasqueteNoTerraco() {
  return (
    <MolduraDoJogo jogo={basquete} titulo="Quantas você acerta em um minuto?" cenas={cenas} sobre={sobre}>
      <ListaDeRegras titulo="Três jeitos de *arremessar*" regras={jeitos} />
      <ListaDeRegras titulo="Como os *pontos* contam" regras={pontos} />
    </MolduraDoJogo>
  );
}
