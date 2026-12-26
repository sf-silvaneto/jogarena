import { linkDaProva, useSementeDoDia } from '../desafio';
import { AvisoDeConforto } from '../Conforto';
import { Creditos } from '../Creditos';
import { Rodape, Topo } from '../Moldura';
import { temporal } from '../jogos';
import { MetaDeHoje } from '../MetaDeHoje';
import { RankingDoJogo } from '../Ranking';
import { ParaPais, Peso, Selos } from '../Selos';
import { Tutorial } from '../Tutorial';

const lugares = [
  { arquivo: 'resgate-no-temporal-bote', nome: 'Bote com sinalizador', alt: 'Pescador de colete laranja em um bote amarelo, com uma luz vermelha acesa no meio das ondas' },
  { arquivo: 'resgate-no-temporal-popa', nome: 'Resgatados a bordo', alt: 'Barco azul e vermelho visto de trás, com pescadores e um vira-lata caramelo na popa' },
  { arquivo: 'resgate-no-temporal-farol', nome: 'Vila do farol', alt: 'Casinhas coloridas sobre estacas, coqueiros e barcos de pesca em volta do farol listrado de vermelho e branco' },
];

export function ResgateNoTemporal() {
  const dia = useSementeDoDia();
  return (
    <>
      <div className="capa de-resgate-no-temporal">
        <picture>
          <source media="(max-width:640px)" srcSet="/img/resgate-no-temporal-capa-celular.webp" />
          <img src="/img/resgate-no-temporal-capa.webp" alt="" width={1600} height={900} fetchPriority="high" />
        </picture>
        <Topo />
        <main className="faixa chamada" id="conteudo" tabIndex={-1}>
          <h1 className="longo" translate="no">{temporal.nome}</h1>
          <p>{temporal.resumo}</p>
          <Selos onde={temporal.onde} />
          <Peso mb={temporal.peso} />
          <MetaDeHoje jogo={temporal.id} />
          <div className="acoes">
            <a className="botao" href="/jogar/resgate-no-temporal/#direto=1">Jogar</a>
            <a className="botao claro" href={linkDaProva(temporal, dia)}>Desafio do dia</a>
          </div>
          <AvisoDeConforto jogo={temporal} />
        </main>
      </div>

      <Tutorial jogo="mar-bravo" />

      <section className="faixa">
        <h2>Do sinalizador ao farol</h2>
        <p className="intro">A partida dura 2 minutos e meio e pode ganhar até 30 segundos. Ninguém se fere: quem espera demais é buscado por outro barco. O balanço do mar e os relâmpagos fracos podem ser mudados na pausa.</p>
        <div className="terras tres">
          {lugares.map(l => (
            <figure key={l.arquivo}>
              <img src={`/img/${l.arquivo}.webp`} alt={l.alt} width={960} height={640} loading="lazy" />
              <figcaption>{l.nome}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <RankingDoJogo jogo={temporal} />

      <section className="faixa final">
        <h2>Quantos pescadores você resgata?</h2>
        <a className="botao" href="/jogar/resgate-no-temporal/#direto=1">Jogar {temporal.nome}</a>
      </section>
      <ParaPais jogo={temporal} />
      <Creditos jogo="mar-bravo" />
      <Rodape />
    </>
  );
}
