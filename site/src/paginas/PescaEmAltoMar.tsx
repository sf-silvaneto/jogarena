import { MolduraDoJogo } from '../Chamada';
import { pesca } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';

const cenas = [
  { arquivo: 'pesca-em-alto-mar-banca', nome: 'A banca do Joe', alt: 'Uma banca de madeira na areia, com a placa Peixe Fresco do Joe' },
  { arquivo: 'pesca-em-alto-mar-recife', nome: 'O recife', alt: 'Corais e esponjas coloridas no fundo do mar' },
  { arquivo: 'pesca-em-alto-mar-baleia', nome: 'A baleia', alt: 'Uma baleia soltando água na superfície, com a ilha ao fundo' },
];

// Os números saem de jogos/pesca-em-alto-mar/src/partida.ts e de src/mar/game/. Mudou lá, mude aqui.
const vida = [
  { nome: 'Lugares', texto: 'Pesque do píer, vá de barco até o recife ou procure os grandes no mar fundo.' },
  { nome: 'Espécies', texto: 'São 18, de peixe-rei a camurupim. Cada uma tem o seu lugar e a sua hora.' },
  { nome: 'Joe', texto: 'Compra os peixes na banca perto do píer e paga na hora.' },
  { nome: 'Marta', texto: 'Vende linha, molinete, vara, motor, sonar, luzes e diesel.' },
  { nome: 'Barco', texto: 'Suba com E, pegue o timão e navegue pela ilha inteira.' },
  { nome: 'Sem perder', texto: 'Moedas, equipamento e caderno ficam salvos neste aparelho.' },
];
const rapida = [
  { nome: 'Peixe', texto: 'Os maiores e mais raros valem mais pontos.' },
  { nome: 'Espécie nova', texto: 'Cada uma na mesma pescaria dá mais 15 pontos.' },
  { nome: 'Dos grandes', texto: 'Peixe grande para a espécie dá mais 25 pontos.' },
  { nome: 'Peixe do dia', texto: 'Uma espécie vale o dobro. O começo da partida diz qual.' },
  { nome: 'Erro na fisgada', texto: 'Fisgar na beliscada não tem castigo: espere a boia afundar. Demorar deixa o peixe levar a isca, e a linha esticada demais arrebenta. O equipamento nunca se perde.' },
  { nome: 'Equipamento', texto: 'É igual para todo mundo. As compras da vida de pescador não entram.' },
  { nome: 'Desafio do dia', texto: 'O lugar, o mar e as mordidas são os mesmos para todos.' },
];

// Do menor ao maior peso de cada espécie, por pontosDe(). O teste do jogo confere estes números.
const peixes = [
  { nome: 'Miúdos', texto: 'De 26 a 35 pontos: peixe-rei, donzela-azul, sargentinho e cirurgião-azul.' },
  { nome: 'Pequenos', texto: 'De 28 a 52 pontos: cocoroca-listrada, tainha, agulhão, guaiúba e anjo-rainha.' },
  { nome: 'Médios', texto: 'De 35 a 80 pontos: peixe-papagaio, xaréu, bodião-porco e barracuda.' },
  { nome: 'Grandes', texto: 'De 51 a 126 pontos: pargo, camurupim, garoupa, albacorinha e dourado-do-mar.' },
  { nome: 'Melhor hora', texto: 'Guaiúba, xaréu e albacorinha mordem mais ao amanhecer e no fim da tarde. Camurupim morde mais à noite.' },
  { nome: 'Meta do dia', texto: 'Fica entre 260 e 380 pontos, conforme o lugar. Peixe mais pesado vale mais, e os bônus entram por cima.' },
];

const sobre = { titulo: 'Uma ilha *para explorar*', texto: 'Dá para andar pela vila, mergulhar no recife e navegar em volta da ilha.' };

export function PescaEmAltoMar() {
  return (
    <MolduraDoJogo jogo={pesca} titulo="Vai voltar com que peixe?" cenas={cenas} sobre={sobre}>
      <ListaDeRegras titulo="Vida de *pescador*" regras={vida} />
      <ListaDeRegras titulo="A pescaria de *4 minutos*" regras={rapida} />
      <ListaDeRegras titulo="Quanto vale *cada peixe*" regras={peixes} />
    </MolduraDoJogo>
  );
}
