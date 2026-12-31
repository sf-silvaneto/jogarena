import { MolduraDoJogo } from '../Chamada';
import { sapo } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';

const cenas = [
  { arquivo: 'sapo-estagiario-vale', nome: 'O vale', alt: 'Um sapo de gravata no pé de um paredão de pedra' },
  { arquivo: 'sapo-estagiario-lingua', nome: 'A língua', alt: 'O sapo pendurado pela língua no meio do paredão' },
  { arquivo: 'sapo-estagiario-alto', nome: 'Lá no alto', alt: 'O sapo na geleira, perto do topo, com as nuvens embaixo' },
];

// Os números saem de jogos/sapo-estagiario/src/partida.ts e src/morro/escalada.js. Mudou lá, mude aqui.
const lingua = [
  { nome: 'Lamber', texto: 'Segure em uma pedra ao alcance. O anel mostra onde a língua gruda.' },
  { nome: 'Puxar', texto: 'Arraste para o lado que quer ir. O sapo pega embalo e voa quando você solta.' },
  { nome: 'Cansaço', texto: 'A língua não aguenta para sempre, e no gelo escorrega bem mais cedo.' },
];
const pontos = [
  { nome: 'Altura', texto: 'Cada metro da maior altura alcançada vale 10 pontos.' },
  { nome: 'Topo', texto: 'Chegar aos 116 metros vale 1.000, mais um bônus por segundo que sobrar de 30 minutos.' },
  { nome: 'Modos', texto: 'Só o modo Sem volta vale para o ranking e o recorde.' },
];

const sobre = { titulo: '116 metros *na língua*', texto: 'O Zé é estagiário e precisa subir o paredão. Segure, arraste e solte. Caiu, caiu.' };

export function SapoEstagiario() {
  return (
    <MolduraDoJogo jogo={sapo} titulo="Até onde a língua aguenta?" cenas={cenas} sobre={sobre}>
      <ListaDeRegras titulo="Como é a *língua*" regras={lingua} />
      <ListaDeRegras titulo="Como os *pontos* contam" regras={pontos} />
    </MolduraDoJogo>
  );
}
