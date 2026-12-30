import { lago } from '../jogos';
import { MolduraDoJogo } from '../Chamada';
import { ListaDeRegras } from '../ListaDeRegras';

const lugares = [
  { arquivo: 'drift-no-lago-vila', nome: 'Vila', alt: 'Carro azul na rua da vila, entre casas de madeira e uma árvore florida' },
  { arquivo: 'drift-no-lago-mata', nome: 'Subida na mata', alt: 'Carro azul em uma curva de terra molhada, com o lago e a montanha nevada ao fundo' },
  { arquivo: 'drift-no-lago-beira', nome: 'Beira do lago', alt: 'Carro azul na estrada de terra, com o lago, uma casa de madeira e árvores floridas ao fundo' },
];

const regras = [
  { nome: 'Chegada', texto: 'A volta termina ao cruzar a chegada. Os pontos entram na hora: não precisa fechar a sequência antes.' },
  { nome: 'Cada curva, uma vez', texto: 'Cada trecho da pista só dá ponto na primeira vez que você passa na volta. Voltar e repetir a curva não soma.' },
  { nome: 'Voltar para a pista', texto: 'Não tira os pontos feitos, mas acaba com a sequência, e o relógio continua.' },
  { nome: 'Relógio', texto: 'Só começa quando o carro anda. A câmera segue o carro sozinha, e o mouse só serve para os menus.' },
];

const sobre = { titulo: 'Em volta *do lago*', texto: 'Uma volta leva de 2 a 3 minutos, e o tempo máximo é de 10 minutos: se ele acabar antes, os pontos feitos valem. O nitro dura 2 segundos e volta em 5. Medalha de bronze com 4 mil pontos, prata com 10 mil e ouro com 18 mil.' };

export function DriftNoLago() {
  return (
    <MolduraDoJogo jogo={lago} titulo="Quanto você consegue derrapar?" cenas={lugares} sobre={sobre}>
      <ListaDeRegras titulo="Regras *da volta*" regras={regras} />
    </MolduraDoJogo>
  );
}
