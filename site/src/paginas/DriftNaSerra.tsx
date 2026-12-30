import { MolduraDoJogo } from '../Chamada';
import { serra } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';

const lugares = [
  { arquivo: 'drift-na-serra-vila', nome: 'Vila da represa', alt: 'Carro verde na rua da vila, entre casas coloridas de telha' },
  { arquivo: 'drift-na-serra-serra', nome: 'Subida da serra', alt: 'Carro derrapando em uma curva fechada de terra vermelha, ao lado do guard-rail' },
  { arquivo: 'drift-na-serra-ipes', nome: 'Alameda dos ipês', alt: 'Carro derrapando na terra, cercado de ipês amarelos em flor' },
];

const regras = [
  { nome: 'Chegada', texto: 'A volta termina ao cruzar a chegada. Os pontos entram na hora: não precisa fechar a sequência antes.' },
  { nome: 'Cada curva, uma vez', texto: 'Cada trecho da pista só dá ponto na primeira vez que você passa na volta. Voltar e repetir a curva não soma.' },
  { nome: 'Voltar para a pista', texto: 'Não tira os pontos feitos, mas acaba com a sequência, e o relógio continua.' },
  { nome: 'Relógio', texto: 'Começa no “Vai!”, mesmo com o carro parado. A câmera segue o carro sozinha.' },
];

const sobre = { titulo: 'Da represa *ao alto da serra*', texto: 'Uma volta leva de 2 a 3 minutos, e o tempo máximo é de 8 minutos: se ele acabar antes, os pontos feitos valem. O nitro dura 2 segundos e volta em 5. Medalha de bronze com 4 mil pontos, prata com 10 mil e ouro com 18 mil. A ajuda na direção já vem ligada: ela freia antes das curvas, e você pode desligar na pausa.' };

export function DriftNaSerra() {
  return (
    <MolduraDoJogo jogo={serra} titulo="Quanta serra você levanta?" cenas={lugares} sobre={sobre}>
      <ListaDeRegras titulo="Regras *da volta*" regras={regras} />
    </MolduraDoJogo>
  );
}
