import { MolduraDoJogo } from '../Chamada';
import { pingue } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';

const cenas = [
  { arquivo: 'pingue-pongue-relampago-saque', nome: 'O saque', alt: 'A mesa azul em um ginásio, com a raquete pronta para sacar' },
  { arquivo: 'pingue-pongue-relampago-rali', nome: 'O rali', alt: 'A bola cruzando a rede no meio de um rali' },
  { arquivo: 'pingue-pongue-relampago-cortada', nome: 'A cortada', alt: 'Uma cortada com faíscas e a velocidade da bola na tela' },
];

// Os números saem de jogos/pingue-pongue-relampago/src/partida.ts e src/arena/fisica.js. Mudou lá, mude aqui.
const rebatida = [
  { nome: 'Força', texto: 'Quanto mais rápido a raquete se move, mais forte a bola sai.' },
  { nome: 'Efeito', texto: 'Para cima a bola cai cedo, para baixo flutua, para o lado curva.' },
  { nome: 'Saque', texto: 'Troca a cada 2 pontos, e a cada ponto no empate em 10.' },
];
const pontos = [
  { nome: 'Ponto e rebatida', texto: 'Ponto seu vale 100 e cada rebatida sua vale 10.' },
  { nome: 'Vitória', texto: 'Vencer o set vale mais 1.000.' },
  { nome: 'Nível', texto: 'De 1 vez no iniciante a 3 vezes no relâmpago.' },
];

const sobre = { titulo: 'Um set no *ginásio do clube*', texto: 'Leve a raquete com o mouse ou o dedo, saque e ataque. Quem fizer 11, com 2 de vantagem, vence.' };

export function PinguePongueRelampago() {
  return (
    <MolduraDoJogo jogo={pingue} titulo="Corte e vença o set" cenas={cenas} sobre={sobre}>
      <ListaDeRegras titulo="Como é a *rebatida*" regras={rebatida} />
      <ListaDeRegras titulo="Como os *pontos* contam" regras={pontos} />
    </MolduraDoJogo>
  );
}
