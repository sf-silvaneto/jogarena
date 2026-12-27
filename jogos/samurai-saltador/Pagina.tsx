// A pagina do jogo no site. Fica aqui enquanto ele esta em construcao; na fase 5, vai para site/src/paginas/SamuraiSaltador.tsx
// e ganha uma linha em site/src/paginas.ts:   samuraiSaltador: doJogo(SamuraiSaltador, prontos.find(j => j.id === 'samurai-saltador')!),
import { CapaDoJogo, FinalDoJogo } from '../Chamada';
import { Creditos } from '../Creditos';
import { Rodape } from '../Moldura';
import { prontos } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';
import { RankingDoJogo } from '../Ranking';
import { ParaPais } from '../Selos';
import { Tutorial } from '../Tutorial';

// Os números saem de jogos/samurai-saltador/src/partida.ts. Mudou lá, mude aqui.
const regras = [
  { nome: 'Pontos', texto: 'Cada jabuticaba no cesto vale 1. A que cai no chão não tira nada.' },
  { nome: 'Sequência', texto: 'Conta quantas você apanhou sem deixar cair. Ela volta a zero, mas os pontos ficam.' },
  { nome: 'Fim da partida', texto: 'A partida dura 45 segundos. No fim, as jabuticabas caem mais juntas e mais rápido.' },
];

export function SamuraiSaltador() {
  const jogo = prontos.find(j => (j.id as string) === 'samurai-saltador')!;
  return (
    <>
      <CapaDoJogo jogo={jogo} />

      <Tutorial jogo={jogo.id} />

      <ListaDeRegras titulo="Regras" regras={regras} />

      <RankingDoJogo jogo={jogo} />

      <FinalDoJogo jogo={jogo} titulo="Quantas você apanha?" />
      <ParaPais jogo={jogo} />
      <Creditos jogo={jogo.id} />
      <Rodape />
    </>
  );
}
