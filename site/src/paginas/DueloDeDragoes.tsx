import { MolduraDoJogo } from '../Chamada';
import { duelo } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';

const cenas = [
  { arquivo: 'duelo-de-dragoes-castelo', nome: 'O castelo', alt: 'Um dragão voando rente às torres de um castelo gigante' },
  { arquivo: 'duelo-de-dragoes-combate', nome: 'Combate', alt: 'Um dragão vermelho solta fogo em um dragão roxo, no alto das montanhas' },
  { arquivo: 'duelo-de-dragoes-ilhas', nome: 'Ilhas do céu', alt: 'Um dragão passando por uma ilha que flutua no céu, com um facho de luz' },
];

// Os números saem de jogos/duelo-de-dragoes/src/partida.ts e de src/batalha/shared/constants.js. Mudou lá, mude aqui.
const regras = [
  { nome: 'Derrubar', texto: 'Vale 1.000 pontos. Ajudar a derrubar vale 500.' },
  { nome: 'Dano', texto: 'Cada ponto de vida que você tira de um rival vale 2, mesmo que outro o derrube.' },
  { nome: 'Bônus', texto: 'O primeiro a cair na batalha vale 500 a mais. Vingança vale 250. Quem está em sequência vale ainda mais.' },
  { nome: 'Cair', texto: 'Não tira pontos, mas custa quase 5 segundos fora do céu.' },
  { nome: 'Ilhas do céu', texto: 'Passe pelo facho de luz para recuperar vida.' },
  { nome: 'Desafio do dia', texto: 'O dragão e os rivais são iguais para todo mundo e mudam no dia seguinte.' },
];
const escolhas = [
  { nome: 'Dragão de Fogo', texto: 'O mais equilibrado. O Rastro de Fogo queima quem vem atrás.' },
  { nome: 'Dragão de Gelo', texto: 'Aguenta mais, mas é pesado. A Onda de Gelo congela quem está perto.' },
  { nome: 'Dragão do Trovão', texto: 'O mais rápido. O Raio pula de um rival para outro.' },
  { nome: 'Dragão de Veneno', texto: 'Tem o sopro mais forte. A Nuvem Ácida envenena quem entra nela.' },
  { nome: 'Em times', texto: 'Na partida livre, também dá para lutar em times de três contra três.' },
];

const sobre = { titulo: 'Um céu aberto *em volta do castelo*', texto: 'Voe entre as torres, esconda-se nas nuvens e passe pelas ilhas do céu para recuperar a vida.' };

export function DueloDeDragoes() {
  return (
    <MolduraDoJogo jogo={duelo} titulo="Quem manda no céu?" cenas={cenas} sobre={sobre}>
      <ListaDeRegras titulo="Como ganhar *pontos*" regras={regras} />
      <ListaDeRegras titulo="Quatro dragões, *quatro poderes*" regras={escolhas} />
    </MolduraDoJogo>
  );
}
