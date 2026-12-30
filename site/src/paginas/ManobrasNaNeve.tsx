import { MolduraDoJogo } from '../Chamada';
import { neve } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';

const cenas = [
  { arquivo: 'manobras-na-neve-sol', nome: 'Dia de sol', alt: 'A pessoa desce de snowboard ao sol e deixa um rastro na neve' },
  { arquivo: 'manobras-na-neve-amanhecer', nome: 'Amanhecer', alt: 'A pessoa desce de snowboard com a neve alaranjada pelo amanhecer' },
  { arquivo: 'manobras-na-neve-nevando', nome: 'Neve caindo', alt: 'A pessoa desce de snowboard enquanto a neve cai' },
];

// Os números saem de jogos/manobras-na-neve/src/partida.ts. Mudou lá, mude aqui.
const regras = [
  { nome: 'Balões', texto: 'São 60 em cada descida, em fileiras de cinco. Cada um vale 30 pontos.' },
  { nome: 'Giros', texto: 'Cada meia volta no ar vale 60. Um giro inteiro vale 120.' },
  { nome: 'Mortais', texto: 'Segure para cima ou para baixo junto com o botão. Cada um vale 150.' },
  { nome: 'Quedas', texto: 'Quem cai volta de pé. Descer sem cair vale 300 pontos no fim, e cada queda tira 60.' },
  { nome: 'Rapidez', texto: 'Chegar vale 300 pontos. Quem chega rápido ganha até 600 a mais.' },
  { nome: 'Desafio do dia', texto: 'A descida, o tempo e os balões são iguais para todo mundo e mudam no dia seguinte.' },
];

const sobre = { titulo: 'Três descidas, *uma montanha*', texto: 'A Encosta Aberta é larga e tem saltos baixos. A Fenda Azul é estreita, entre paredões. A Crista dos Saltos é para voar alto. Na partida livre, você escolhe, e o tempo muda a cada vez.' };

export function ManobrasNaNeve() {
  return (
    <MolduraDoJogo jogo={neve} titulo="Desce sem cair?" cenas={cenas} sobre={sobre}>
      <ListaDeRegras titulo="Regras *da descida*" regras={regras} />
    </MolduraDoJogo>
  );
}
