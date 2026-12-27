import { CapaDoJogo, FinalDoJogo } from '../Chamada';
import { Creditos } from '../Creditos';
import { Rodape } from '../Moldura';
import { voo } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';
import { RankingDoJogo } from '../Ranking';
import { Realce } from '../Realce';
import { ParaPais } from '../Selos';
import { Tutorial } from '../Tutorial';

const cenas = [
  { arquivo: 'voo-na-costa-praia', nome: 'A praia', alt: 'Um hidroavião azul e branco sobrevoa morros verdes à beira de uma praia' },
  { arquivo: 'voo-na-costa-serra', nome: 'A serra', alt: 'Um biplano amarelo passa por um aro, entre um viaduto e árvores de outono' },
  { arquivo: 'voo-na-costa-anoitecer', nome: 'O anoitecer', alt: 'Um ultraleve segue para um aro dourado sobre o mar, sob um céu roxo' },
];

// Os números saem de jogos/voo-na-costa/src/partida.ts. Mudou lá, mude aqui.
const regras = [
  { nome: 'Pontos', texto: 'Cada aro vale 100. Quem passa perto do centro ganha mais 50.' },
  { nome: 'Rapidez', texto: 'No fim dos 12 aros, a rapidez vale até 1.000 pontos. O máximo de uma etapa é 2.800.' },
  { nome: 'Aro perdido', texto: 'Passou por fora? O próximo já acende. Você só deixa de ganhar os pontos daquele.' },
  { nome: 'Batida', texto: 'O avião volta inteiro ao último aro, e o relógio não para.' },
  { nome: 'Desafio do dia', texto: 'Trecho, avião e céu são iguais para todo mundo e mudam no dia seguinte.' },
  { nome: 'Partida livre', texto: 'São 60 aros em cinco etapas. Você escolhe o avião, e vale a sua melhor etapa.' },
];

export function VooNaCosta() {
  return (
    <>
      <CapaDoJogo jogo={voo} />

      <Tutorial jogo="voo-na-costa" />

      <ListaDeRegras titulo="Regras *do voo*" regras={regras} />

      <section className="faixa">
        <h2><Realce texto="Cinco aviões, *uma costa inteira*" /></h2>
        <p className="intro">O esportivo é o mais fácil de nivelar. O biplano faz curvas fechadas, o ultraleve dá tempo de mirar e o hidroavião é pesado e firme. O jato é para quem já treinou. Cada um só é baixado quando você escolhe.</p>
        <div className="terras tres">
          {cenas.map(c => (
            <figure key={c.arquivo}>
              <img src={`/img/${c.arquivo}.webp`} alt={c.alt} width={960} height={640} loading="lazy" />
              <figcaption>{c.nome}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <RankingDoJogo jogo={voo} />

      <FinalDoJogo jogo={voo} titulo="Quantos aros você acerta?" />
      <ParaPais jogo={voo} />
      <Creditos jogo="voo-na-costa" />
      <Rodape />
    </>
  );
}
