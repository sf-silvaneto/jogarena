// O alto e o fim da página de cada jogo. Os jogos e o molde usam as mesmas peças, para o botão amarelo ser sempre o que vale a carta.
import { useState } from 'react';
import type { Jogo } from '../../jogos/cadastro';
import { useProntos } from './ajustes';
import { AntesDeJogar } from './Conforto';
import { useGuardado, useSementeDoDia } from './desafio';
import { abrirDesafio } from './hoje';
import { tamanhosDaArte, type JogoPronto } from './jogos';
import { MetaEmCores } from './MetaDeHoje';
import { Topo } from './Moldura';
import { AvisoDoSite } from './Presentes';
import { Recorde } from './Recorde';
import { Jeito, Peso, Selos } from './Selos';

/** No celular, o jogo que só abre no computador oferece um parecido e leva o endereço para o outro aparelho. */
export function OutroCaminho({ jogo, dia }: { jogo: JogoPronto; dia: number | null }) {
  const [recado, setRecado] = useState(''), noCelular = useProntos().filter(j => j.onde.celular), parecido = noCelular.find(j => j.categoria === jogo.categoria) ?? noCelular[0];
  if (jogo.onde.celular) return null;
  const copiar = async () => {
    const endereco = location.origin + jogo.detalhes;
    try { await navigator.clipboard.writeText(endereco); setRecado('Link copiado. Mande para você e abra no computador.'); }
    catch { setRecado(`Não deu para copiar. No computador, abra ${endereco.replace('https://', '')}`); }
  };
  return (
    <>
      {parecido && <a className="botao ipe so-toque" {...abrirDesafio(parecido, dia)}>Jogar {parecido.nome}</a>}
      <button type="button" className="botao contorno so-toque" onClick={copiar}>Copiar link para o computador</button>
      <p className="recado-do-link so-toque" role="status">{recado}</p>
    </>
  );
}

const soNoComputador = (jogo: JogoPronto) => (jogo.onde.celular ? '' : ' so-computador');

export function CapaDoJogo({ jogo }: { jogo: JogoPronto }) {
  const dia = useSementeDoDia(), so = soNoComputador(jogo), frases = jogo.resumo.split(/(?<=\.) /), recorde = Number(useGuardado(jogo.chaveRecorde)) || 0;
  return (
    <>
    <AvisoDoSite />
    <div className={`capa de-${jogo.id}`}>
      <picture>
        <source media="(orientation:portrait),(max-width:640px)" srcSet={`/img/${jogo.id}-arte-celular.webp`} />
        <img src={`/img/${jogo.id}-arte.webp`} srcSet={tamanhosDaArte(`/img/${jogo.id}-arte`)} sizes="100vw" alt="" width={1600} height={900} fetchPriority="high" />
      </picture>
      <Topo />
      <main className="faixa chamada" id="conteudo" tabIndex={-1}>
        <div className="letreiro">
          <h1 className="longo" translate="no">{jogo.nome}</h1>
          <p>{frases[0]} <span className="resto">{frases.slice(1).join(' ')}</span></p>
          <p className="meta-de-hoje"><MetaEmCores jogo={jogo.id as Jogo} dia={dia} /></p>
          {so && <p className="so-toque">Este jogo só abre no computador.</p>}
          <div className="acoes" id="desafio">
            <a className={`botao ipe${so}`} data-jogar="" {...abrirDesafio(jogo, dia)}>Jogar o desafio</a>
            <a className={`botao contorno${so}`} href={`${jogo.endereco}#direto=1`}>Jogar sem desafio<span className="so-leitor">, sem a meta de hoje e sem carta</span></a>
            <OutroCaminho jogo={jogo} dia={dia} />
          </div>
          {jogo.onde.celular && <p className="deitado so-toque">Com o celular deitado, você vê mais.</p>}
          <p className="atalhos-do-jogo">Ver: <a href="#como-jogar">Como jogar</a> · <a href="#comandos">Comandos</a> · <a href="#regras">Regras</a> · <a href="#ranking">Ranking</a> · <a href="#para-pais">Para pais e responsáveis</a></p>
          {recorde > 0 && <Recorde>{jogo.lerRecorde(recorde)}</Recorde>}
          <div className="etiquetas"><Selos onde={jogo.onde} /><Jeito jogo={jogo} /><Peso mb={jogo.peso} /></div>
          <AntesDeJogar jogo={jogo} />
        </div>
      </main>
    </div>
    </>
  );
}

export function FinalDoJogo({ jogo, titulo }: { jogo: JogoPronto; titulo: string }) {
  const dia = useSementeDoDia(), so = soNoComputador(jogo);
  return (
    <section className="faixa final">
      <h2>{titulo}</h2>
      <a className={`botao${so}`} {...abrirDesafio(jogo, dia)}>Jogar o desafio de {jogo.nome}</a>
      {so && <p className="so-toque">{jogo.nome} só abre no computador.</p>}
    </section>
  );
}
