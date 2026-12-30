import { MolduraDoJogo } from '../Chamada';
import { axolote } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';

const cenas = [
  { arquivo: 'axolote-na-tinta-coral', nome: 'Bosque de Coral', alt: 'O axolote corre entre corais vermelhos debaixo da água' },
  { arquivo: 'axolote-na-tinta-caldeira', nome: 'Caldeira Dourada', alt: 'O axolote corre por uma pista laranja entre pedras com veios de ouro' },
  { arquivo: 'axolote-na-tinta-espiral', nome: 'Costa Espiral', alt: 'O axolote corre ao lado de uma onda de tinta enrolada em espiral' },
];

// Os números saem de jogos/axolote-na-tinta/src/partida.ts e de motor/. Mudou lá, mude aqui.
const regras = [
  { nome: 'Pontos', texto: 'Cada metro vale 1, cada cristal vale 2 e cada bicho pintado vale 10.' },
  { nome: 'Batida', texto: 'Uma só encerra a partida. A próxima começa com um toque.' },
  { nome: 'Tinta', texto: 'Acerta o bicho que quica e o que voa. Recarrega em um segundo e meio.' },
  { nome: 'Escudo dourado', texto: 'O bicho de espinhos segura a tinta. Mude de faixa.' },
  { nome: 'Mão gigante', texto: 'Ela cobre duas das três faixas e deixa uma ponta livre. Quando ela vem, aparece escrito na tela “Mão! Tudo para a esquerda!” ou “Mão! Tudo para a direita!”, e a mão desce do céu. O aviso chega 1,3 segundo antes: dá tempo de atravessar as duas faixas.' },
  { nome: 'Desafio do dia', texto: 'O mundo em que começa e os obstáculos são iguais para todo mundo e mudam no dia seguinte.' },
];

const sobre = { titulo: 'Catorze mundos *em uma pista só*', texto: 'A pista passa por floresta de pincéis, cascatas, corais, lanternas e planetas, sem parar. Quanto mais longe, mais rápido o axolote corre. Na partida livre, cada tentativa começa em um mundo diferente.' };

export function AxoloteNaTinta() {
  return (
    <MolduraDoJogo jogo={axolote} titulo="Até que mundo você chega?" cenas={cenas} sobre={sobre}>
      <ListaDeRegras titulo="Regras *da corrida*" regras={regras} />
    </MolduraDoJogo>
  );
}
