import { MolduraDoJogo } from '../Chamada';
import { golfe } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';

const cenas = [
  { arquivo: 'golfe-das-capivaras-capivaras', nome: 'As capivaras', alt: 'Duas capivaras na grama baixa, com a bandeira amarela ao fundo' },
  { arquivo: 'golfe-das-capivaras-tacada', nome: 'A tacada', alt: 'A bola voa sobre a grama em direção ao green, com o rastro amarelo atrás' },
  { arquivo: 'golfe-das-capivaras-deserto', nome: 'Vale dos Cactos', alt: 'Um buraco verde no meio da areia, com cactos e pedras' },
];

// Os números saem de jogos/golfe-das-capivaras/src/partida.ts. Mudou lá, mude aqui.
const comoJoga = [
  { nome: 'Mira', texto: 'Arraste para virar. O taco já vem escolhido, e o botão do olho mostra o buraco de cima.' },
  { nome: 'Força', texto: 'Toque para a barra subir e toque de novo na marca da bandeira.' },
  { nome: 'Linha', texto: 'Na volta, toque na faixa amarela. Cedo sai para a esquerda; tarde, para a direita.' },
];
const pontos = [
  { nome: 'No buraco', texto: 'Birdie vale 160, par vale 100 e bogey vale 60. Em uma tacada só, 400.' },
  { nome: 'Bola perto', texto: 'Chegar ao green no tempo do par e perto da bandeira soma até 30.' },
  { nome: 'De longe', texto: 'Cada metro da última tacada vale 2 pontos, até 40.' },
  { nome: 'Desafio do dia', texto: 'Os mesmos três buracos para todos, com uma paisagem para cada dia da semana.' },
];

const sobre = { titulo: 'Sete paisagens, *três buracos por vez*', texto: 'Bosque, palmeiral, ilha, deserto, floresta, montanha e campina, com vento de verdade e capivaras na grama.' };

export function GolfeDasCapivaras() {
  return (
    <MolduraDoJogo jogo={golfe} titulo="Quantas tacadas até o buraco?" cenas={cenas} sobre={sobre}>
      <ListaDeRegras titulo="Uma tacada em *três toques*" regras={comoJoga} />
      <ListaDeRegras titulo="Como os *pontos* contam" regras={pontos} />
    </MolduraDoJogo>
  );
}
