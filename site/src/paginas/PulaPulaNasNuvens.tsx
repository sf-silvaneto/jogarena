import { MolduraDoJogo } from '../Chamada';
import { pula } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';

const cenas = [
  { arquivo: 'pula-pula-nas-nuvens-largada', nome: 'A largada', alt: 'Seis monstrinhos coloridos alinhados antes da linha quadriculada, com plataformas no meio das nuvens' },
  { arquivo: 'pula-pula-nas-nuvens-barra', nome: 'As barras', alt: 'Um monstrinho pula perto de uma barra rosa e branca que gira no meio da plataforma' },
  { arquivo: 'pula-pula-nas-nuvens-chegada', nome: 'A chegada', alt: 'O arco rosa da chegada, com confete caindo sobre a plataforma' },
];

// Os números saem de jogos/pula-pula-nas-nuvens/src/partida.ts. Mudou lá, mude aqui.
const corrida = [
  { nome: 'Três pulos', texto: 'Pule de novo ao pousar: o segundo é mais alto, e o terceiro dá uma pirueta.' },
  { nome: 'Bandeiras', texto: 'São três no caminho. Quem cai volta para a última por onde passou.' },
  { nome: 'Obstáculos', texto: 'Barras que giram, bolas que vão e voltam e plataformas que deslizam.' },
  { nome: 'Pisos amarelos', texto: 'Dão um embalo para frente.' },
];
const pontos = [
  { nome: 'Caminho', texto: 'Vale até 1.000, mesmo para quem não chega.' },
  { nome: 'Tempo', texto: 'Quem chega ganha 30 por segundo que sobrou dos 90.' },
  { nome: 'Lugar', texto: 'Cada monstrinho que ficou para trás vale 150.' },
  { nome: 'Desafio do dia', texto: 'A mesma pista para todos, com os obstáculos no mesmo compasso.' },
];

const sobre = { titulo: 'Três pistas *no meio das nuvens*', texto: 'Passarela de Sorvete, Rebuliço da Manga e Vielas de Neon, com cinco rivais do computador e seis monstrinhos para escolher.' };

export function PulaPulaNasNuvens() {
  return (
    <MolduraDoJogo jogo={pula} titulo="Pule, caia e levante" cenas={cenas} sobre={sobre}>
      <ListaDeRegras titulo="Como é a *corrida*" regras={corrida} />
      <ListaDeRegras titulo="Como os *pontos* contam" regras={pontos} />
    </MolduraDoJogo>
  );
}
