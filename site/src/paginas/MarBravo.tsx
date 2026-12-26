import { linkDaProva, useSementeDoDia } from '../desafio';
import { AvisoDeConforto } from '../Conforto';
import { Creditos } from '../Creditos';
import { Rodape, Topo } from '../Moldura';
import { marBravo } from '../jogos';
import { MetaDeHoje } from '../MetaDeHoje';
import { RankingDoJogo } from '../Ranking';
import { ParaPais, Peso, Selos } from '../Selos';
import { Tutorial } from '../Tutorial';

const lugares = [
  { arquivo: 'mar-bravo-bote', nome: 'Bote com sinalizador', alt: 'Pescador de colete laranja em um bote amarelo, com uma luz vermelha acesa no meio das ondas' },
  { arquivo: 'mar-bravo-popa', nome: 'Resgatados a bordo', alt: 'Barco azul e vermelho visto de trás, com pescadores e um vira-lata caramelo na popa' },
  { arquivo: 'mar-bravo-farol', nome: 'Vila do farol', alt: 'Casinhas coloridas sobre estacas, coqueiros e barcos de pesca em volta do farol listrado de vermelho e branco' },
];

export function MarBravo() {
  const dia = useSementeDoDia();
  return (
    <>
      <div className="capa de-mar-bravo">
        <picture>
          <source media="(max-width:640px)" srcSet="/img/mar-bravo-capa-celular.webp" />
          <img src="/img/mar-bravo-capa.webp" alt="" width={1600} height={900} fetchPriority="high" />
        </picture>
        <Topo />
        <main className="faixa chamada" id="conteudo" tabIndex={-1}>
          <h1 className="longo" translate="no">{marBravo.nome}</h1>
          <p>{marBravo.resumo}</p>
          <Selos onde={marBravo.onde} />
          <Peso mb={marBravo.peso} />
          <MetaDeHoje jogo={marBravo.id} />
          <div className="acoes">
            <a className="botao" href="/jogar/mar-bravo/#direto=1">Jogar</a>
            <a className="botao claro" href={linkDaProva(marBravo, dia)}>Desafio do dia</a>
          </div>
          <AvisoDeConforto jogo={marBravo} />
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

      <RankingDoJogo jogo={marBravo} />

      <section className="faixa final">
        <h2>Quantos pescadores você resgata?</h2>
        <a className="botao" href="/jogar/mar-bravo/#direto=1">Jogar {marBravo.nome}</a>
      </section>
      <ParaPais jogo={marBravo} />
      <Creditos jogo="mar-bravo" />
      <Rodape />
    </>
  );
}
