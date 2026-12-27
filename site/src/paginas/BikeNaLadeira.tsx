import { CapaDoJogo, FinalDoJogo } from '../Chamada';
import { Creditos } from '../Creditos';
import { Rodape } from '../Moldura';
import { bike } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';
import { RankingDoJogo } from '../Ranking';
import { Realce } from '../Realce';
import { ParaPais } from '../Selos';
import { Tutorial } from '../Tutorial';

const cenas = [
  { arquivo: 'bike-na-ladeira-telhados', nome: 'Rampas nos telhados', alt: 'O ciclista salta de uma rampa entre telhados, com o mar ao fundo' },
  { arquivo: 'bike-na-ladeira-viela', nome: 'Vielas pintadas', alt: 'O ciclista passa por uma viela estreita, ao lado de um mural verde, no fim da tarde' },
  { arquivo: 'bike-na-ladeira-torcida', nome: 'Torcida na rua', alt: 'O ciclista desce uma rampa de madeira entre pessoas que torcem com bandeiras' },
];

// Os números saem de jogos/bike-na-ladeira/src/partida.ts. Mudou lá, mude aqui.
const regras = [
  { nome: 'Estrelas', texto: 'São 100 em cada descida, nos lados da rua. Cada uma vale 30 pontos.' },
  { nome: 'Manobras', texto: 'Cada uma vale 150. Peça um pouco antes do salto ou já no ar.' },
  { nome: 'Rapidez', texto: 'Chegar logo à praça vale até 1.500 pontos. Percorrer o caminho inteiro vale mais 500 pontos.' },
  { nome: 'Quedas', texto: 'Não tiram pontos. O ciclista volta para a rua, mas perde tempo.' },
  { nome: 'Tempo', texto: 'Uma descida leva cerca de 2 minutos e para sozinha depois de 4 minutos.' },
  { nome: 'Desafio do dia', texto: 'A ladeira, a luz e as estrelas são iguais para todo mundo e mudam no dia seguinte.' },
];

export function BikeNaLadeira() {
  return (
    <>
      <CapaDoJogo jogo={bike} />

      <Tutorial jogo="bike-na-ladeira" />

      <ListaDeRegras titulo="Regras *da descida*" regras={regras} />

      <section className="faixa">
        <h2><Realce texto="Uma cidade *de verdade*" /></h2>
        <p className="intro">As ruas são de Valparaíso, no Chile, uma cidade de morros coloridos que descem até o mar. São cinco descidas em dois morros, por escadarias, vielas, telhados e rampas. Na partida livre, você escolhe por onde começar.</p>
        <div className="terras tres">
          {cenas.map(c => (
            <figure key={c.arquivo}>
              <img src={`/img/${c.arquivo}.webp`} alt={c.alt} width={960} height={640} loading="lazy" />
              <figcaption>{c.nome}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <RankingDoJogo jogo={bike} />

      <FinalDoJogo jogo={bike} titulo="Chega à praça sem cair?" />
      <ParaPais jogo={bike} />
      <Creditos jogo="bike-na-ladeira" />
      <Rodape />
    </>
  );
}
