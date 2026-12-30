// A pagina do jogo no site. Fica aqui enquanto ele esta em construcao; na fase 5, vai para site/src/paginas/SinucaDoCaramelo.tsx
// e ganha uma linha em site/src/paginas.ts:   sinucaDoCaramelo: doJogo(SinucaDoCaramelo, prontos.find(j => j.id === 'sinuca-do-caramelo')!),
import { MolduraDoJogo } from '../Chamada';
import { prontos } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';

// Os números saem de jogos/sinuca-do-caramelo/src/partida.ts. Mudou lá, mude aqui.
const regras = [
  { nome: 'Pontos', texto: 'Cada jabuticaba no cesto vale 1. A que cai no chão não tira nada.' },
  { nome: 'Sequência', texto: 'Conta quantas você apanhou sem deixar cair. Ela volta a zero, mas os pontos ficam.' },
  { nome: 'Fim da partida', texto: 'A partida dura 45 segundos. No fim, as jabuticabas caem mais juntas e mais rápido.' },
];

// Com as cenas prontas (fase 7), passe também `cenas` e `sobre`, como nas outras páginas.
export function SinucaDoCaramelo() {
  const jogo = prontos.find(j => (j.id as string) === 'sinuca-do-caramelo')!;
  return (
    <MolduraDoJogo jogo={jogo} titulo="Quantas você apanha?">
      <ListaDeRegras titulo="Regras" regras={regras} />
    </MolduraDoJogo>
  );
}
