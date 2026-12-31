import { MolduraDoJogo } from '../Chamada';
import { xadrez } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';

const cenas = [
  { arquivo: 'xadrez-de-caderno-problema', nome: 'Os problemas', alt: 'Um problema de xadrez no tabuleiro, com as casas possíveis marcadas' },
  { arquivo: 'xadrez-de-caderno-partida', nome: 'A partida', alt: 'Uma partida de xadrez em folha de caderno, com peças em forma de bichos' },
  { arquivo: 'xadrez-de-caderno-chines', nome: 'Xadrez chinês', alt: 'O tabuleiro de xadrez chinês, com o rio no meio' },
];

// Os pontos saem de jogos/xadrez-de-caderno/src/partida.ts. Mudou lá, mude aqui.
const modos = [
  { nome: 'Problemas', texto: 'Três minutos e três chances. Ache o xeque-mate ou ganhe uma peça.' },
  { nome: 'Xadrez', texto: 'Uma partida contra o computador, em quatro níveis, ou contra um amigo no mesmo aparelho.' },
  { nome: 'Xadrez chinês', texto: 'O mesmo, com rio, palácio e canhão.' },
];
const pontos = [
  { nome: 'Por problema', texto: 'De 100 a 300 pontos, conforme a dificuldade.' },
  { nome: 'Sequência', texto: 'Cada acerto seguido vale um bônus, até 100 pontos.' },
  { nome: 'Recorde', texto: 'O recorde e o ranking contam só os problemas.' },
];

const sobre = { titulo: 'Um *tabuleiro* no caderno', texto: 'Riscado a lápis numa folha quadriculada, com bichos no lugar das peças. Resolva problemas contra o relógio ou chame alguém para uma partida.' };

export function XadrezDeCaderno() {
  return (
    <MolduraDoJogo jogo={xadrez} titulo="Você acha o *xeque-mate*?" cenas={cenas} sobre={sobre}>
      <ListaDeRegras titulo="Três jeitos de *jogar*" regras={modos} />
      <ListaDeRegras titulo="Como os *pontos* contam" regras={pontos} />
    </MolduraDoJogo>
  );
}
