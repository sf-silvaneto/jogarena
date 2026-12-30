// O alto e o fim da página de cada jogo. Os jogos e o molde usam as mesmas peças, para o botão amarelo ser sempre o que vale a carta.
import { useState, type ReactNode } from 'react';
import type { Jogo } from '../../jogos/cadastro';
import { Abas } from './Abas';
import { useProntos } from './ajustes';
import { AvisoDeConforto } from './Conforto';
import { Creditos } from './Creditos';
import { useGuardado, useSementeDoDia } from './desafio';
import { Fotos, type Cena } from './Fotos';
import { abrirDesafio } from './hoje';
import type { JogoPronto } from './jogos';
import { metaDoDia } from './MetaDeHoje';
import { Avisos, Rodape, Topo } from './Moldura';
import { RankingDoJogo } from './Ranking';
import { Realce } from './Realce';
import { Recorde } from './Recorde';
import { comMaiuscula, FichaCurta, ParaPais, Selos } from './Selos';
import { ComoJogar, Comandos } from './Tutorial';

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

/** O painel na cor do jogo: nome, desafio, os botões e a ficha curta. */
function PainelDoJogo({ jogo }: { jogo: JogoPronto }) {
  const dia = useSementeDoDia(), so = soNoComputador(jogo), recorde = Number(useGuardado(jogo.chaveRecorde)) || 0, meta = metaDoDia(jogo.id as Jogo, dia).split(': ')[1] ?? 'um novo todo dia';
  return (
    <div className="painel-do-jogo" data-jogo={jogo.id}>
      <h1 translate="no">{jogo.nome}</h1>
      <p className="frase">{jogo.resumo.split(/(?<=\.) /)[0]}</p>
      <p className={`meta-de-hoje${so}`}><span className="rotulo">Desafio de hoje<span className="so-leitor">: </span></span> <strong>{comMaiuscula(meta)}</strong></p>
      {so && <p className="so-toque aviso-computador">Este jogo só abre no computador.</p>}
      <div className="acoes" id="desafio">
        <a className={`botao ipe${so}`} data-jogar="" {...abrirDesafio(jogo, dia)}>Jogar o desafio</a>
        <a className={`botao contorno${so}`} href={`${jogo.endereco}#direto=1`}>Jogar sem desafio<span className="so-leitor">, sem a meta de hoje e sem carta</span></a>
        <OutroCaminho jogo={jogo} dia={dia} />
      </div>
      {recorde > 0 && <Recorde>{jogo.lerRecorde(recorde)}</Recorde>}
      <Selos onde={jogo.onde} />
      <FichaCurta jogo={jogo} />
      <AvisoDeConforto jogo={jogo} />
    </div>
  );
}

function FinalDoJogo({ jogo, titulo }: { jogo: JogoPronto; titulo: string }) {
  const dia = useSementeDoDia(), so = soNoComputador(jogo);
  return (
    <section className="faixa final">
      <h2>{titulo}</h2>
      <a className={`botao${so}`} {...abrirDesafio(jogo, dia)}>Jogar o desafio de {jogo.nome}</a>
      {so && <p className="so-toque">{jogo.nome} só abre no computador.</p>}
    </section>
  );
}

/** O que a página conta do lugar do jogo. O título leva a parte em cor entre asteriscos. */
export interface SobreOJogo { titulo: string; texto: string }

/** A página inteira de um jogo: as fotos e o painel no alto, as partes em abas, com as regras de cada um em `children`, e o fim igual para todos. */
export function MolduraDoJogo({ jogo, titulo, cenas = [], sobre, children }: { jogo: JogoPronto; titulo: string; cenas?: readonly Cena[]; sobre?: SobreOJogo; children: ReactNode }) {
  const id = jogo.id as Jogo;
  return (
    <>
      <Avisos />
      <div className="capa">
        <Topo />
        <main className="faixa chamada" id="conteudo" tabIndex={-1}>
          <Fotos jogo={jogo} cenas={cenas} />
          <PainelDoJogo jogo={jogo} />
        </main>
      </div>
      <Abas rotulo={`Sobre ${jogo.nome}`} abas={[
        { id: 'como-jogar', nome: 'Como jogar', conteudo: <ComoJogar jogo={id} /> },
        { id: 'comandos', nome: 'Comandos', conteudo: <Comandos jogo={id} /> },
        { id: 'regras', nome: 'Regras', conteudo: <>{children}{sobre && <section><h2><Realce texto={sobre.titulo} /></h2><p className="intro">{sobre.texto}</p></section>}</> },
        { id: 'ranking', nome: 'Ranking', conteudo: <RankingDoJogo jogo={jogo} />, aoAbrir: true },
        { id: 'para-pais', nome: 'Para pais e responsáveis', conteudo: <ParaPais jogo={jogo} /> },
      ]} />
      <FinalDoJogo jogo={jogo} titulo={titulo} />
      <Creditos jogo={id} />
      <Rodape />
    </>
  );
}
