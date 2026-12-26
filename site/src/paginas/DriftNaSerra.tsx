import { linkDaProva, useSementeDoDia } from '../desafio';
import { AvisoDeConforto } from '../Conforto';
import { Creditos } from '../Creditos';
import { Rodape, Topo } from '../Moldura';
import { serra } from '../jogos';
import { ListaDeRegras } from '../ListaDeRegras';
import { MetaDeHoje } from '../MetaDeHoje';
import { RankingDoJogo } from '../Ranking';
import { ParaPais, Peso, Selos } from '../Selos';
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
  const dia = useSementeDoDia();
  return (
    <>
      <div className="capa de-drift-na-serra">
        <picture>
          <source media="(max-width:640px)" srcSet="/img/drift-na-serra-capa-celular.webp" />
          <img src="/img/drift-na-serra-capa.webp" alt="" width={1600} height={900} fetchPriority="high" />
        </picture>
        <Topo />
        <main className="faixa chamada" id="conteudo" tabIndex={-1}>
          <h1 className="longo" translate="no">{serra.nome}</h1>
          <p>{serra.resumo}</p>
          <Selos onde={serra.onde} />
          <Peso mb={serra.peso} />
          <MetaDeHoje jogo={serra.id} />
          <div className="acoes" id="desafio">
            <a className="botao" href="/jogar/drift-na-serra/#direto=1">Jogar</a>
            <a className="botao claro" href={linkDaProva(serra, dia)}>Desafio do dia</a>
          </div>
          <AvisoDeConforto jogo={serra} />
        </main>
      </div>

      <Tutorial jogo="drift-na-serra" />

      <ListaDeRegras titulo="Regras da volta" regras={regras} />

      <section className="faixa">
        <h2>Da represa ao alto da serra</h2>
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

      <section className="faixa final">
        <h2>Quanta serra você levanta?</h2>
        <a className="botao" href="/jogar/drift-na-serra/#direto=1">Jogar {serra.nome}</a>
      </section>
      <ParaPais jogo={serra} />
      <Creditos jogo="drift-na-serra" />
      <Rodape />
    </>
  );
}
