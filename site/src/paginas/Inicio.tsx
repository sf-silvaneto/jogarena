import { useState } from 'react';
import { linkDoConvite, linkDoDesafio, terraDaSemente, useGuardado, useSementeDoDia } from '../desafio';
import { jogos, type Entrada, type JogoFuturo, type JogoPronto } from '../jogos';
import { MaisJogados } from '../MaisJogados';
import { Moldura } from '../Moldura';
import { RankingDeHoje } from '../Ranking';
import { Selos } from '../Selos';

function DesafioDoDia() {
  const semente = useSementeDoDia();
  const [dia, guardada] = useGuardado('brasa.desafio').split(':');
  const terra = semente === null ? null : terraDaSemente(semente);
  const onda = semente !== null && Number(dia) === semente ? Number(guardada) || 0 : 0;
  return (
    <section className="desafio" aria-labelledby="desafio">
      <div className="arte">
        {terra && (
          <>
            <img src={`/img/${terra.arquivo}.webp`} alt="" width={960} height={640} />
            <p className="selo">Hoje é {terra.em} <strong>{terra.nome}</strong></p>
          </>
        )}
      </div>
      <div className="chamado">
        <h2 id="desafio">Desafio do dia</h2>
        <p>Em Brasa, segure os monstros no mesmo mapa que todo mundo. Vale até a meia-noite de Brasília, e você pode tentar quantas vezes quiser.</p>
        {onda > 0 && <p className="marca-do-dia">Hoje você chegou à onda{'\u00a0'}{onda}</p>}
        <div className="acoes">
          <a className="botao" href={linkDoDesafio(semente)}>{onda > 0 ? 'Tentar de novo' : 'Aceitar o desafio'}</a>
          {semente !== null && onda > 0 && <a className="botao claro" href={linkDoConvite(semente, onda)} target="_blank" rel="noopener">Desafiar no WhatsApp</a>}
        </div>
      </div>
    </section>
  );
}

function Figurinha({ jogo, numero }: { jogo: JogoPronto; numero: number }) {
  const recorde = Number(useGuardado(jogo.chaveRecorde)) || 0;
  return (
    <li className="figurinha">
      <div className="arte">
        <img src={jogo.imagem} alt="" width={1000} height={750} fetchPriority="high" />
        <span className="numero" aria-hidden="true">{numero}</span>
      </div>
      <div className="legenda">
        <h3 translate="no">{jogo.nome}</h3>
        <p>{jogo.resumo}</p>
        <Selos onde={jogo.onde} />
        {recorde > 0 && <p className="recorde">Seu recorde: {jogo.lerRecorde(recorde)}</p>}
        <div className="acoes">
          {/* o link cobre a figurinha inteira (ver .cobre no CSS) */}
          <a className="botao escuro cobre" href={`${jogo.endereco}#direto=1`}>Jogar<span className="so-leitor"> {jogo.nome}</span></a>
          <a className="ajuda" href={jogo.detalhes}>Como jogar<span className="so-leitor"> {jogo.nome}</span></a>
        </div>
      </div>
    </li>
  );
}

function Vaga({ jogo, numero }: { jogo: JogoFuturo; numero: number }) {
  return (
    <li className="vaga">
      <div className="arte">
        <img src={jogo.imagem} alt="" width={120} height={90} loading="lazy" />
        <span className="numero" aria-hidden="true">{numero}</span>
      </div>
      <div className="legenda">
        <h3 translate="no">{jogo.nome}</h3>
        <p>{jogo.genero}</p>
        <p className="em-breve">Em breve</p>
      </div>
    </li>
  );
}

const filtros: [Entrada | null, string][] = [[null, 'Todos'], ['celular', 'Celular'], ['computador', 'Computador'], ['controle', 'Controle']];

function Album() {
  const [filtro, setFiltro] = useState<Entrada | null>(null);
  const prontos = jogos.filter(j => j.situacao === 'pronto' && (!filtro || j.onde[filtro])).length;
  return (
    <section className="album" aria-labelledby="album">
      <h2 id="album">Álbum de jogos</h2>
      <div className="filtros" role="group" aria-label="Mostrar jogos para">
        {filtros.map(([f, nome]) => <button key={nome} type="button" aria-pressed={filtro === f} onClick={() => setFiltro(f)}>{nome}</button>)}
      </div>
      <p className="so-leitor" role="status">{filtro && `${prontos} ${prontos === 1 ? 'jogo' : 'jogos'}`}</p>
      {/* role: o Safari deixa de anunciar a lista quando ela não tem marcadores */}
      <ul role="list" className={prontos % 3 === 0 ? 'tres' : undefined}>
        {jogos.map((j, i) => (j.situacao === 'pronto'
          ? (!filtro || j.onde[filtro]) && <Figurinha key={j.id} jogo={j} numero={i + 1} />
          : !filtro && <Vaga key={j.id} jogo={j} numero={i + 1} />))}
      </ul>
    </section>
  );
}

const perguntas = [
  { p: 'É grátis mesmo?', r: 'É. Não há cadastro, compra nem propaganda.' },
  { p: 'Meu filho pode jogar?', r: 'Não há chat, contato com estranhos nem caixa de recompensa. Brasa tem monstros e combate de fantasia, e Poeira e Cerejeira Drift são corridas de carro sem ninguém na pista. Vale jogar uma partida antes e decidir.' },
  { p: 'Preciso baixar alguma coisa?', r: 'Não. Os jogos abrem no navegador. Cerejeira Drift é só para computador; os outros também funcionam no celular.' },
  { p: 'Como desafio um amigo?', r: 'Jogue uma partida e toque em “Desafiar no WhatsApp”. Em Brasa, quem receber joga no mesmo mapa e vê a onda a passar. Em Poeira e Cerejeira Drift, vê os pontos a passar na mesma pista.' },
  { p: 'Meu recorde fica salvo?', r: 'Fica, mas só neste aparelho e neste navegador. Se você trocar de celular ou limpar os dados do site, ele some.' },
];

export function Inicio() {
  const semente = useSementeDoDia();
  return (
    <Moldura atual="jogos">
      <main id="conteudo" tabIndex={-1}>
        <div className="faixa vitrine">
          <div className="abertura">
            <h1>Jogue e desafie seus amigos</h1>
            <p className="intro">Veja até onde você chega e mande o desafio no WhatsApp. Grátis, sem cadastro e sem baixar nada.</p>
            <img className="caramelo" src="/img/caramelo.svg" alt="" width={220} height={226} />
          </div>
          <DesafioDoDia />
          <RankingDeHoje />
          <Album />
          <MaisJogados />
        </div>
        <section className="faixa duvidas" aria-labelledby="duvidas">
          <h2 id="duvidas">Dúvidas</h2>
          <div>
            {perguntas.map(({ p, r }) => (
              <details key={p}>
                <summary>{p}</summary>
                <p>{r}</p>
              </details>
            ))}
          </div>
        </section>
        <section className="faixa final">
          <h2>Até que onda você chega?</h2>
          <a className="botao" href={linkDoDesafio(semente)}>Jogar o desafio de hoje</a>
        </section>
      </main>
    </Moldura>
  );
}
