import { CapaDoJogo, FinalDoJogo } from '../Chamada';
import { Creditos } from '../Creditos';
import { Rodape } from '../Moldura';
import { desenhe } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';
import { RankingDoJogo } from '../Ranking';
import { Realce } from '../Realce';
import { ParaPais } from '../Selos';
import { Tutorial } from '../Tutorial';

const cenas = [
  { arquivo: 'desenhe-e-corra-papel', nome: 'O traço no papel', alt: 'Uma volta desenhada a lápis em papel quadriculado, com as curvas numeradas' },
  { arquivo: 'desenhe-e-corra-largada', nome: 'A largada', alt: 'Oito carros de corrida alinhados na largada, diante da arquibancada' },
  { arquivo: 'desenhe-e-corra-disputa', nome: 'A disputa', alt: 'Carros de corrida colados em uma curva entre árvores' },
];

// Os números saem de jogos/desenhe-e-corra/src/pontos.ts e de motor/ui/sheet/settings.ts. Mudou lá, mude aqui.
const regras = [
  { nome: 'Pontos', texto: 'Cada rival que chega atrás de você vale 1.000. A sua melhor volta vale até 3.000, conforme o ritmo.' },
  { nome: 'Dentro da pista', texto: 'Se o carro sair da pista, a volta vale metade dos pontos de ritmo. A posição na chegada não muda.' },
  { nome: 'Pista do dia', texto: 'No desafio, todo mundo corre na mesma pista: duas voltas contra sete rivais. No dia seguinte, a pista é outra.' },
  { nome: 'A sua pista', texto: 'Na partida livre, você desenha ou escolhe uma pista pronta, com 1 a 3 voltas, 3 a 7 rivais e três ritmos.' },
  { nome: 'Desafiar um amigo', texto: 'O convite da partida livre leva junto a pista que você desenhou, para o amigo correr no mesmo traço.' },
  { nome: 'Ajuda para dirigir', texto: 'Já vem ligada: freia antes das curvas e, no ritmo Calmo, segura um pouco o volante. Dá para desligar nos ajustes da folha.' },
];

export function DesenheECorra() {
  return (
    <>
      <CapaDoJogo jogo={desenhe} />

      <Tutorial jogo="desenhe-e-corra" />

      <ListaDeRegras titulo="Regras *da corrida*" regras={regras} />

      <section className="faixa">
        <h2><Realce texto="Do papel *à bandeirada*" /></h2>
        <p className="intro">Solte o lápis, e a volta vira uma pista de verdade, com morros, árvores e arquibancada. Se o traço cruzar com ele mesmo, nasce uma ponte. Uma corrida de duas voltas leva cerca de 2 minutos.</p>
        <div className="terras tres">
          {cenas.map(c => (
            <figure key={c.arquivo}>
              <img src={`/img/${c.arquivo}.webp`} alt={c.alt} width={960} height={640} loading="lazy" />
              <figcaption>{c.nome}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <RankingDoJogo jogo={desenhe} />

      <FinalDoJogo jogo={desenhe} titulo="Que pista você desenha hoje?" />
      <ParaPais jogo={desenhe} />
      <Creditos jogo="desenhe-e-corra" />
      <Rodape />
    </>
  );
}
