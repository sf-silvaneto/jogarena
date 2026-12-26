import { Realce } from '../Realce';
import { CapaDoJogo, FinalDoJogo } from '../Chamada';
import { Creditos } from '../Creditos';
import { Rodape } from '../Moldura';
import { serra } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';
import { RankingDoJogo } from '../Ranking';
import { ParaPais } from '../Selos';
import { Tutorial } from '../Tutorial';

const lugares = [
  { arquivo: 'drift-na-serra-vila', nome: 'Vila da represa', alt: 'Carro verde na rua da vila, entre casas coloridas de telha' },
  { arquivo: 'drift-na-serra-serra', nome: 'Subida da serra', alt: 'Carro derrapando em uma curva fechada de terra vermelha, ao lado do guard-rail' },
  { arquivo: 'drift-na-serra-ipes', nome: 'Alameda dos ipês', alt: 'Carro derrapando na terra, cercado de ipês amarelos em flor' },
];

const regras = [
  { nome: 'Chegada', texto: 'A volta termina ao cruzar a chegada. Os pontos entram na hora: não precisa fechar a sequência antes.' },
  { nome: 'Cada curva, uma vez', texto: 'Cada trecho da pista só dá ponto na primeira vez que você passa na volta. Voltar e repetir a curva não soma.' },
  { nome: 'Voltar para a pista', texto: 'Não tira os pontos feitos, mas acaba com a sequência, e o relógio continua.' },
  { nome: 'Relógio', texto: 'Começa no “Vai!”, mesmo com o carro parado. A câmera segue o carro sozinha.' },
];

export function DriftNaSerra() {
  return (
    <>
      <CapaDoJogo jogo={serra} />

      <Tutorial jogo="drift-na-serra" />

      <ListaDeRegras titulo="Regras *da volta*" regras={regras} />

      <section className="faixa">
        <h2><Realce texto="Da represa *ao alto da serra*" /></h2>
        <p className="intro">Uma volta leva de 2 a 3 minutos, e o tempo máximo é de 8 minutos: se ele acabar antes, os pontos feitos valem. O nitro dura 2 segundos e volta em 5. Medalha de bronze com 4 mil pontos, prata com 10 mil e ouro com 18 mil. A ajuda na direção já vem ligada: ela freia antes das curvas, e você pode desligar na pausa.</p>
        <div className="terras tres">
          {lugares.map(l => (
            <figure key={l.arquivo}>
              <img src={`/img/${l.arquivo}.webp`} alt={l.alt} width={960} height={640} loading="lazy" />
              <figcaption>{l.nome}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <RankingDoJogo jogo={serra} />

      <FinalDoJogo jogo={serra} titulo="Quanta serra você levanta?" />
      <ParaPais jogo={serra} />
      <Creditos jogo="drift-na-serra" />
      <Rodape />
    </>
  );
}
