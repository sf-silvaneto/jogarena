import { MolduraDoJogo } from '../Chamada';
import { pedraNoRio } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';

const cenas = [
  { arquivo: 'pedra-no-rio-mira', nome: 'A margem', alt: 'Um esqueleto de dinossauro na margem de um rio ao pôr do sol, mirando uma pedra' },
  { arquivo: 'pedra-no-rio-voo', nome: 'O arremesso', alt: 'Uma pedra quicando na água do rio, com o contador de quiques' },
  { arquivo: 'pedra-no-rio-pedras', nome: 'As pedras', alt: 'A coleção de dezesseis pedras, com uma delas em destaque' },
];

// Os números saem de jogos/pedra-no-rio/src/partida.ts e src/rio/fisica.js. Mudou lá, mude aqui.
const arremesso = [
  { nome: 'Ângulo', texto: 'Entre 15 e 25 graus a pedra quica mais.' },
  { nome: 'Força', texto: 'Segure para carregar. No verde, o giro sai perfeito.' },
  { nome: 'Pedra', texto: 'Cada uma tem peso, chatura, tamanho e giro próprios.' },
];
const pontos = [
  { nome: 'Quiques', texto: 'Cada quique vale 1. São cinco arremessos.' },
  { nome: 'Pedras raras', texto: 'Um arremesso de 5, 10, 15 ou 20 quiques libera uma.' },
  { nome: 'Desafio do dia', texto: 'A mesma sorte para todos.' },
];

const sobre = { titulo: 'Um fim de tarde na *beira do rio*', texto: 'Escolha uma pedra chata, mire, segure e solte. Depois é torcer e contar os quiques.' };

export function PedraNoRio() {
  return (
    <MolduraDoJogo jogo={pedraNoRio} titulo="Faça a pedra quicar" cenas={cenas} sobre={sobre}>
      <ListaDeRegras titulo="Como é o *arremesso*" regras={arremesso} />
      <ListaDeRegras titulo="Como os *pontos* contam" regras={pontos} />
    </MolduraDoJogo>
  );
}
