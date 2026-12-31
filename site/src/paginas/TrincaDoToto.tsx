import { MolduraDoJogo } from '../Chamada';
import { trinca } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';

const cenas = [
  { arquivo: 'trinca-do-toto-disparada', nome: 'A disparada', alt: 'O Totó corre por cima do tabuleiro e limpa uma fileira e uma coluna de peças' },
  { arquivo: 'trinca-do-toto-latidao', nome: 'O Latidão', alt: 'Um estouro laranja com as letras AU AU no meio do tabuleiro, no parque' },
  { arquivo: 'trinca-do-toto-pidao', nome: 'O olhar pidão', alt: 'O Totó de olhos molhados pede mais jogadas' },
];

// Os números saem de jogos/trinca-do-toto/src/partida.ts e src/regras/. Mudou lá, mude aqui.
const poderes = [
  { nome: 'Quatro em linha', texto: 'Vira uma disparada: junte de novo e o Totó limpa a fileira ou a coluna inteira.' },
  { nome: 'Em L ou em T', texto: 'Vira o Latidão, que derruba tudo em volta.' },
  { nome: 'Cinco em linha', texto: 'Vira o Totó Dourado. Troque com uma peça, e ele busca todas as iguais a ela.' },
  { nome: 'Dois poderes', texto: 'Troque um pelo outro para um estrago maior. Dois Totós Dourados limpam o tabuleiro inteiro.' },
];
const partida = [
  { nome: 'Fases', texto: 'Cumpra o pedido antes de acabarem as jogadas. As que sobram viram poderes, e os pontos dão de uma a três patinhas.' },
  { nome: 'Lama', texto: 'Junte em cima dela. A escura precisa de duas vezes.' },
  { nome: 'Caixas', texto: 'Junte ao lado para abrir. A que tem fita precisa de duas vezes.' },
  { nome: 'Ossos', texto: 'Tire o que está embaixo até o osso chegar à última linha.' },
  { nome: 'Medidor', texto: 'Enche a cada peça que some. Cheio, solta três corridas do Totó sem gastar jogada.' },
  { nome: 'Olhar pidão', texto: 'Acabaram as jogadas e faltava pouco? O Totó consegue mais três, uma vez por fase.' },
  { nome: 'Partida rápida', texto: 'São 20 jogadas para fazer o máximo de pontos. Cumprir a tarefa do tabuleiro dá mais 1.000.' },
  { nome: 'Desafio do dia', texto: 'Uma partida rápida com o mesmo tabuleiro para todos.' },
];

const sobre = { titulo: 'Um cachorro, *1.036 fases*', texto: 'O Totó passeia pelo quintal, pelo parque, pelo lago e pela lama, volta para casa e dorme. No dia seguinte, começa tudo de novo, com fases novas.' };

export function TrincaDoToto() {
  return (
    <MolduraDoJogo jogo={trinca} titulo="Junte três e solte o Totó" cenas={cenas} sobre={sobre}>
      <ListaDeRegras titulo="Como nascem os *poderes*" regras={poderes} />
      <ListaDeRegras titulo="Como é a *partida*" regras={partida} />
    </MolduraDoJogo>
  );
}
