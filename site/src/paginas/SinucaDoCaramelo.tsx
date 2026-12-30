import { MolduraDoJogo } from '../Chamada';
import { sinuca } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';

const cenas = [
  { arquivo: 'sinuca-do-caramelo-saida', nome: 'A saída', alt: 'As quinze bolas se espalhando pela mesa verde logo depois da primeira tacada' },
  { arquivo: 'sinuca-do-caramelo-mira', nome: 'A mira', alt: 'O taco atrás da bola branca, e uma linha que mostra onde ela vai bater' },
  { arquivo: 'sinuca-do-caramelo-oito', nome: 'A bola 8', alt: 'A bola 8 perto de uma caçapa, com o taco pronto para a última tacada' },
];

// Os números saem de jogos/sinuca-do-caramelo/src/partida.ts. Mudou lá, mude aqui.
const regras = [
  { nome: 'Suas bolas', texto: 'A primeira que cair depois da saída decide: lisas ou listradas. As que você pode acertar aparecem com um anel. Bola que cai na saída conta pontos, mas ainda não decide.' },
  { nome: 'A vez', texto: 'Encaçapou uma bola sua, joga de novo. Errou, a vez passa.' },
  { nome: 'Bola 8', texto: 'É a última. Se ela cair antes das suas sete, ou junto com uma falta, a partida acaba e o outro ganha.' },
  { nome: 'Falta', texto: 'Derrubar a branca ou acertar primeiro uma bola que não é sua. O outro põe a branca onde quiser.' },
];
const pontos = [
  { nome: 'Encaçapar', texto: 'Cada bola sua vale 100 pontos.' },
  { nome: 'Seguidas', texto: 'Cada bola seguida vale 50 a mais que a anterior, até 400.' },
  { nome: 'Vitória', texto: 'Vale 300 contra o Novato, 500 contra o Veterano e 800 contra o Craque, mais 50 por bola que sobrou do outro.' },
  { nome: 'Falta', texto: 'Tira 50 pontos.' },
  { nome: 'Desafio do dia', texto: 'A mesma mesa para todos, contra o Veterano.' },
];

const sobre = { titulo: 'Contra o computador ou *um amigo*', texto: 'Três adversários, do Novato ao Craque, e uma mesa para dois no mesmo aparelho.' };

export function SinucaDoCaramelo() {
  return (
    <MolduraDoJogo jogo={sinuca} titulo="Encaçapa tudo antes da 8?" cenas={cenas} sobre={sobre}>
      <ListaDeRegras titulo="Regras da mesa" regras={regras} />
      <ListaDeRegras titulo="Como os *pontos* contam" regras={pontos} />
    </MolduraDoJogo>
  );
}
