import { linkDaProva, useSementeDoDia } from '../desafio';
import { cerejeira, poeira } from '../jogos';
import { AvisoDeConforto } from '../Conforto';
import { Creditos } from '../Creditos';
import { Rodape, Topo } from '../Moldura';
import { MetaDeHoje } from '../MetaDeHoje';
import { RankingDoJogo } from '../Ranking';
import { ParaPais, Peso, Selos } from '../Selos';
import { Tutorial } from '../Tutorial';

const lugares = [
  { arquivo: 'cerejeira-vila', nome: 'Vila', alt: 'Carro azul na rua da vila, entre casas de madeira e uma cerejeira' },
  { arquivo: 'cerejeira-mata', nome: 'Subida na mata', alt: 'Carro azul derrapando em uma curva de terra molhada, entre árvores altas' },
  { arquivo: 'cerejeira-cerejeiras', nome: 'Beira do lago', alt: 'Carro azul na estrada de terra, com o lago, uma casa de madeira e cerejeiras ao fundo' },
];

export function Cerejeira() {
  const dia = useSementeDoDia();
  return (
    <>
      <div className="capa de-cerejeira">
        <picture>
          <source media="(max-width:640px)" srcSet="/img/cerejeira-capa-celular.webp" />
          <img src="/img/cerejeira-capa.webp" alt="" width={1600} height={900} fetchPriority="high" />
        </picture>
        <Topo />
        <main className="faixa chamada" id="conteudo" tabIndex={-1}>
          <h1 className="longo" translate="no">{cerejeira.nome}</h1>
          <p>{cerejeira.resumo}</p>
          <Selos onde={cerejeira.onde} />
          <Peso mb={cerejeira.peso} />
          <MetaDeHoje jogo={cerejeira.id} />
          <div className="acoes">
            <a className="botao" href="/jogar/cerejeira/#direto=1">Jogar</a>
            <a className="botao claro so-computador" href={linkDaProva(cerejeira, dia)}>Desafio do dia</a>
          </div>
          <AvisoDeConforto jogo={cerejeira} />
        </main>
      </div>

      <Tutorial jogo="cerejeira">
        <div>
          <h3>O que precisa</h3>
          <dl>
            <div><dt>Computador</dt><dd>De preferência com placa de vídeo dedicada. Se ficar lento, o jogo baixa a resolução sozinho</dd></div>
            <div><dt>Internet</dt><dd>São cerca de 60 MB na primeira vez. Depois, abre bem mais rápido</dd></div>
            <div><dt>Celular</dt><dd>Não funciona. Jogue <a href="/jogos/poeira/">{poeira.nome}</a>, que tem a mesma pista em outro cenário</dd></div>
          </dl>
        </div>
      </Tutorial>

      <section className="faixa">
        <h2>Em volta do lago</h2>
        <p className="intro">Uma volta leva de 2 a 3 minutos, e o tempo máximo é de 10. Medalha de bronze com 4 mil pontos, prata com 10 mil e ouro com 18 mil.</p>
        <div className="terras tres">
          {lugares.map(l => (
            <figure key={l.arquivo}>
              <img src={`/img/${l.arquivo}.webp`} alt={l.alt} width={960} height={640} loading="lazy" />
              <figcaption>{l.nome}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <RankingDoJogo jogo={cerejeira} />

      <section className="faixa final">
        <h2>Quanto você consegue derrapar?</h2>
        <a className="botao" href="/jogar/cerejeira/#direto=1">Jogar {cerejeira.nome}</a>
      </section>
      <ParaPais jogo={cerejeira} />
      <Creditos jogo="cerejeira" />
      <Rodape />
    </>
  );
}
