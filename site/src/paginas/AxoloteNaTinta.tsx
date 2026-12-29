import { CapaDoJogo, FinalDoJogo } from '../Chamada';
import { Creditos } from '../Creditos';
import { Rodape } from '../Moldura';
import { axolote } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';
import { RankingDoJogo } from '../Ranking';
import { Realce } from '../Realce';
import { ParaPais } from '../Selos';
import { Tutorial } from '../Tutorial';

const cenas = [
  { arquivo: 'axolote-na-tinta-coral', nome: 'Bosque de Coral', alt: 'O axolote corre entre corais vermelhos debaixo da água' },
  { arquivo: 'axolote-na-tinta-caldeira', nome: 'Caldeira Dourada', alt: 'O axolote corre por uma pista laranja entre pedras com veios de ouro' },
  { arquivo: 'axolote-na-tinta-espiral', nome: 'Costa Espiral', alt: 'O axolote corre ao lado de uma onda de tinta enrolada em espiral' },
];

// Os números saem de jogos/axolote-na-tinta/src/partida.ts e de motor/. Mudou lá, mude aqui.
const regras = [
  { nome: 'Pontos', texto: 'Cada metro vale 1, cada cristal vale 2 e cada bicho pintado vale 10.' },
  { nome: 'Batida', texto: 'Uma só encerra a partida. A próxima começa com um toque.' },
  { nome: 'Tinta', texto: 'Acerta o bicho que quica e o que voa. Recarrega em um segundo e meio.' },
  { nome: 'Escudo dourado', texto: 'O bicho de espinhos segura a tinta. Mude de faixa.' },
  { nome: 'Mão gigante', texto: 'Ela cobre duas das três faixas e deixa uma ponta livre. Quando ela vem, aparece escrito na tela “Mão! Tudo para a esquerda!” ou “Mão! Tudo para a direita!”, e a mão desce do céu. O aviso chega 1,3 segundo antes: dá tempo de atravessar as duas faixas.' },
  { nome: 'Desafio do dia', texto: 'O mundo em que começa e os obstáculos são iguais para todo mundo e mudam no dia seguinte.' },
];

export function AxoloteNaTinta() {
  return (
    <>
      <CapaDoJogo jogo={axolote} />

      <Tutorial jogo="axolote-na-tinta" />

      <ListaDeRegras titulo="Regras *da corrida*" regras={regras} />

      <section className="faixa">
        <h2><Realce texto="Catorze mundos *em uma pista só*" /></h2>
        <p className="intro">A pista passa por floresta de pincéis, cascatas, corais, lanternas e planetas, sem parar. Quanto mais longe, mais rápido o axolote corre. Na partida livre, cada tentativa começa em um mundo diferente.</p>
        <div className="terras tres">
          {cenas.map(c => (
            <figure key={c.arquivo}>
              <img src={`/img/${c.arquivo}.webp`} alt={c.alt} width={960} height={640} loading="lazy" />
              <figcaption>{c.nome}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <RankingDoJogo jogo={axolote} />

      <FinalDoJogo jogo={axolote} titulo="Até que mundo você chega?" />
      <ParaPais jogo={axolote} />
      <Creditos jogo="axolote-na-tinta" />
      <Rodape />
    </>
  );
}
