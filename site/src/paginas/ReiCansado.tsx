import { MolduraDoJogo } from '../Chamada';
import { rei } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';

const cenas = [
  { arquivo: 'rei-cansado-desafio', nome: 'Os desafios', alt: 'Um desafio de xadrez ao contrário, com as casas possíveis marcadas' },
  { arquivo: 'rei-cansado-partida', nome: 'A partida', alt: 'Uma partida em um tabuleiro de madeira, com reis de touca de dormir' },
  { arquivo: 'rei-cansado-mate', nome: 'O descanso', alt: 'O rei branco em xeque-mate, o objetivo do jogo' },
];

// Os pontos saem de jogos/rei-cansado/src/partida.ts. Mudou lá, mude aqui.
const modos = [
  { nome: 'Desafios', texto: 'Três minutos e três chances. Faça o adversário ser obrigado a dar o mate em você, em uma ou duas jogadas.' },
  { nome: 'Partida', texto: 'O jogo inteiro contra o Aprendiz, o Nobre ou o Conselheiro, ou contra um amigo no mesmo aparelho.' },
  { nome: 'As regras', texto: 'As do xadrez, sem mudar nada. Só a vitória troca de lado: vence quem levar o mate.' },
];
const pontos = [
  { nome: 'Por desafio', texto: '100 pontos em uma jogada e 300 em duas.' },
  { nome: 'Sequência', texto: 'Cada acerto seguido vale um bônus, até 100 pontos.' },
  { nome: 'Recorde', texto: 'O recorde e o ranking contam só os desafios.' },
];

const sobre = { titulo: 'O rei quer *descansar*', texto: 'Depois de tantas partidas, ele só quer a aposentadoria. O problema é que o adversário também quer a dele, e ninguém quer dar o mate.' };

export function ReiCansado() {
  return (
    <MolduraDoJogo jogo={rei} titulo="Consegue *perder* de propósito?" cenas={cenas} sobre={sobre}>
      <ListaDeRegras titulo="Como se *joga*" regras={modos} />
      <ListaDeRegras titulo="Como os *pontos* contam" regras={pontos} />
    </MolduraDoJogo>
  );
}
