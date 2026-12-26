// A pagina do jogo no site. Fica aqui enquanto ele esta em construcao; na fase 5, vai para site/src/paginas/NomeDoMolde.tsx
// e ganha uma linha em site/src/paginas.ts:   moldeId: doJogo(NomeDoMolde, prontos.find(j => j.id === 'molde-id')!),
import { linkDaProva, useSementeDoDia } from '../desafio';
import { AvisoDeConforto } from '../Conforto';
import { Creditos } from '../Creditos';
import { Rodape, Topo } from '../Moldura';
import { prontos } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';
import { MetaDeHoje } from '../MetaDeHoje';
import { RankingDoJogo } from '../Ranking';
import { ParaPais, Peso, Selos } from '../Selos';
import { Tutorial } from '../Tutorial';

// Os números saem de jogos/molde-id/src/partida.ts. Mudou lá, mude aqui.
const regras = [
  { nome: 'Pontos', texto: 'Cada jabuticaba no cesto vale 1. A que cai no chão não tira nada.' },
  { nome: 'Sequência', texto: 'Conta quantas você apanhou sem deixar cair. Ela volta a zero, mas os pontos ficam.' },
  { nome: 'Fim da partida', texto: 'A partida dura 45 segundos. No fim, as jabuticabas caem mais juntas e mais rápido.' },
];

export function NomeDoMolde() {
  const dia = useSementeDoDia(), jogo = prontos.find(j => (j.id as string) === 'molde-id')!;
  return (
    <>
      <div className="capa">
        <picture>
          <source media="(max-width:640px)" srcSet={`/img/${jogo.id}-capa-celular.webp`} />
          <img src={`/img/${jogo.id}-capa.webp`} alt="" width={1600} height={900} fetchPriority="high" />
        </picture>
        <Topo />
        <main className="faixa chamada" id="conteudo" tabIndex={-1}>
          <h1 className="longo" translate="no">{jogo.nome}</h1>
          <p>{jogo.resumo}</p>
          <Selos onde={jogo.onde} />
          <Peso mb={jogo.peso} />
          <MetaDeHoje jogo={jogo.id} />
          <div className="acoes" id="desafio">
            <a className="botao" href={`${jogo.endereco}#direto=1`}>Jogar</a>
            <a className="botao claro" href={linkDaProva(jogo, dia)}>Desafio do dia</a>
          </div>
          <AvisoDeConforto jogo={jogo} />
        </main>
      </div>

      <Tutorial jogo={jogo.id} />

      <ListaDeRegras titulo="Regras" regras={regras} />

      <RankingDoJogo jogo={jogo} />

      <section className="faixa final">
        <h2>Quantas você apanha?</h2>
        <a className="botao" href={`${jogo.endereco}#direto=1`}>Jogar {jogo.nome}</a>
      </section>
      <ParaPais jogo={jogo} />
      <Creditos jogo={jogo.id} />
      <Rodape />
    </>
  );
}
