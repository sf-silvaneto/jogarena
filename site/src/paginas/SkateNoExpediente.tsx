import { MolduraDoJogo } from '../Chamada';
import { skate } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';

const cenas = [
  { arquivo: 'skate-no-expediente-banheiro', nome: 'O banheiro', alt: 'Um homem de gravata anda de skate na beira de uma pia gigante, em um banheiro de azulejos verdes' },
  { arquivo: 'skate-no-expediente-mesa', nome: 'A mesa', alt: 'O skatista sobre uma mesa de escritório gigante, perto de pastas, teclado e monitor' },
  { arquivo: 'skate-no-expediente-cozinha', nome: 'A cozinha', alt: 'O skatista em uma bancada de cozinha, perto da pia de inox e da torneira' },
];

// Os números saem de jogos/skate-no-expediente/src/partida.ts. Mudou lá, mude aqui.
const manobras = [
  { nome: 'Pulo', texto: 'Carregue para baixo e solte para cima. Quanto mais rápido o gesto, mais alto.' },
  { nome: 'Flips e giros', texto: 'Solte para os lados para o skate girar, e pegue de volta antes de pousar.' },
  { nome: 'Deslizadas', texto: 'Pule em cima de uma borda para deslizar: escova de dentes, lápis, baguete.' },
  { nome: 'Pias e banheira', texto: 'Desça nelas para ganhar velocidade e voar pela borda.' },
];
const pontos = [
  { nome: 'Linha', texto: 'Manobras emendadas se multiplicam. No tombo, a linha de pé se perde.' },
  { nome: 'Agenda', texto: 'Cada compromisso cumprido vale 1.000.' },
  { nome: 'Tempo', texto: 'Cada partida dura dois minutos.' },
  { nome: 'Desafio do dia', texto: 'O mesmo cômodo para todos.' },
];

const sobre = { titulo: 'Três dias de *expediente*', texto: 'Segunda no banheiro, terça na mesa e quarta na cozinha, todos vinte vezes maiores que o Seu Osvaldo, cada um com a sua agenda.' };

export function SkateNoExpediente() {
  return (
    <MolduraDoJogo jogo={skate} titulo="Falte à reunião" cenas={cenas} sobre={sobre}>
      <ListaDeRegras titulo="Como são as *manobras*" regras={manobras} />
      <ListaDeRegras titulo="Como os *pontos* contam" regras={pontos} />
    </MolduraDoJogo>
  );
}
