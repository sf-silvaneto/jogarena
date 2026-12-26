// O palco da página inicial: um jogo por vez, com a arte grande, no mesmo desenho dos menus dos jogos (jogos/telas.css).
// Junta o que antes eram o desafio do dia e o álbum: a meta de hoje, o recorde, o favorito e o convite ao amigo.
import { useRef, useState } from 'react';
import { desafioDe, lerValor, type Jogo } from '../../jogos/album';
import { terraDaSemente, useGuardado } from './desafio';
import { alternarFavorito, useFavoritos, useFavoritosDaChegada } from './guardados';
import { abrirDesafio, conviteDe, provas, useDesafiosDeHoje } from './hoje';
import { jogos, type JogoPronto } from './jogos';
import { Avisos } from './Selos';

const listar = new Intl.ListFormat('pt-BR'), emBreve = jogos.filter(j => j.situacao === 'em-breve').map(j => j.nome);
const capaDe = (id: string) => (id === 'brasa' ? '/img/capa' : `/img/${id}-capa`);
/** O valor não se separa da unidade no fim da linha. */
export const lerJunto = (id: Jogo, n: number) => lerValor(id, n).replace(' ', '\u00a0');
export const Balao = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11h-8.5L7 20v-4H4z" /></svg>;

/** O que a pessoa já fez no desafio de hoje deste jogo. */
function useHoje(jogo: JogoPronto, dia: number | null) {
  const id = jogo.id as Jogo, [guardado, valor] = useGuardado(`${id}.desafio`).split(':').map(Number);
  const feito = dia !== null && guardado === dia ? valor ?? 0 : 0, meta = dia === null ? 0 : desafioDe(id, dia).meta;
  return { id, feito, meta, venceu: feito > 0 && feito >= meta };
}

function Painel({ jogo, dia }: { jogo: JogoPronto; dia: number | null }) {
  const { id, feito, meta, venceu } = useHoje(jogo, dia), recorde = Number(useGuardado(jogo.chaveRecorde)) || 0;
  const favoritos = useFavoritos(), favorito = favoritos.includes(id), [recado, setRecado] = useState('');
  const oQueFez = `${id === 'brasa' ? 'chegou à' : id === 'mar-bravo' ? 'resgatou' : 'fez'} ${lerJunto(id, feito)}`;
  const convite = dia === null ? '' : conviteDe(id, feito, dia), abre = jogo.onde.celular ? '' : ' so-computador';
  const favoritar = () => { setRecado(favorito ? 'Saiu dos favoritos' : 'Vem primeiro na próxima visita'); alternarFavorito(favoritos, id); };
  return (
    <div className={jogo.onde.celular ? 'painel' : 'painel so-no-computador'}>
      <h1>Jogue e desafie seus amigos</h1>
      <h2 translate="no">{jogo.nome}</h2>
      <p className="resumo">{jogo.resumo.split('. ')[0]}.</p>
      <p className="meta">{dia === null ? 'Um desafio novo todo dia.' : id === 'brasa' ? <>Desafio de hoje: chegue à {lerJunto(id, meta)} {terraDaSemente(dia).em} {terraDaSemente(dia).nome}</> : id === 'mar-bravo' ? `Desafio de hoje: resgate ${lerJunto(id, meta)}` : `Desafio de hoje: faça ${lerJunto(id, meta)} em uma volta`}</p>
      {feito > 0 && <p className="marca-do-dia">{venceu ? `Você venceu: ${oQueFez}.` : `Hoje você ${oQueFez}.`}</p>}
      {!jogo.onde.celular && <p className="so-toque aviso-computador">Este jogo só abre no computador.</p>}
      <div className="acoes">
        {/* quem venceu já tem o que provocar: chamar o amigo passa a ser o botão cheio */}
        {venceu && <a className="botao ipe desafiar" href={convite} target="_blank" rel="noopener"><Balao />Desafiar no WhatsApp<span className="so-leitor"> em {jogo.nome}</span></a>}
        <a className={`botao ${venceu ? 'contorno' : 'ipe'} jogar${abre}`} {...abrirDesafio(jogo, dia)}>{venceu ? 'Jogar de novo' : feito > 0 ? 'Tentar de novo' : 'Jogar o desafio'}<span className="so-leitor"> de {jogo.nome}</span></a>
      </div>
      <div className="outras">
        {feito > 0 && !venceu && <a href={convite} target="_blank" rel="noopener">Desafiar no WhatsApp<span className="so-leitor"> em {jogo.nome}</span></a>}
        <a className={abre.trim() || undefined} href={`${jogo.endereco}#direto=1`}>Partida livre<span className="so-leitor"> de {jogo.nome}</span></a>
        <a href={jogo.detalhes}>Como jogar<span className="so-leitor"> {jogo.nome}</span></a>
        <button type="button" className="favorito" aria-pressed={favorito} aria-label={`${jogo.nome} nos favoritos`} title="Favorito" onClick={favoritar}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5L4.3 13a5 5 0 0 1 7-7.1l.7.7.7-.7a5 5 0 0 1 7 7.1z" /></svg>
        </button>
        <span className="recado-favorito" role="status">{recado}</span>
      </div>
      {recorde > 0 && <p className="recorde">Seu recorde: {jogo.lerRecorde(recorde)}</p>}
      <Avisos jogo={jogo} />
    </div>
  );
}

function Escolha({ jogo, dia, ligada, escolher }: { jogo: JogoPronto; dia: number | null; ligada: boolean; escolher: () => void }) {
  const { venceu } = useHoje(jogo, dia);
  // A arte grande começa a baixar quando o dedo ou o mouse chega perto.
  const adiantar = () => { new Image().src = `${capaDe(jogo.id)}${matchMedia('(max-width:40em)').matches ? '-celular' : ''}.webp`; };
  return (
    <li className={jogo.onde.celular ? undefined : 'so-no-computador'}>
      <button type="button" aria-pressed={ligada} onClick={escolher} onPointerEnter={adiantar} onFocus={adiantar}>
        <span className="foto">
          <img src={jogo.imagem} alt="" width={1000} height={750} />
          {venceu && <svg className="adesivo" viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.5l4.5 4.5 8.5-10" /></svg>}
        </span>
        <span className="nome" translate="no">{jogo.nome}</span>
        <span className="tipo">{jogo.genero}{venceu && <span className="so-leitor">, desafio vencido</span>}</span>
        {!jogo.onde.celular && <span className="so-toque tipo">Só no computador</span>}
      </button>
    </li>
  );
}

export function Palco() {
  const { dia, proximo } = useDesafiosDeHoje(), naFrente = useFavoritosDaChegada(), [escolhido, escolher] = useState<JogoPronto | null>(null), palco = useRef<HTMLElement>(null);
  const jogo = escolhido ?? proximo, capa = capaDe(jogo.id);
  const elenco = [...provas].sort((a, b) => Number(naFrente.includes(b.id)) - Number(naFrente.includes(a.id)));
  const trocar = (j: JogoPronto) => {
    escolher(j);
    // Em tela pequena as miniaturas ficam embaixo: se o nome do jogo já saiu da tela, volta a ele.
    if ((palco.current?.querySelector('h2')?.getBoundingClientRect().top ?? 0) < 0) palco.current?.scrollIntoView({ block: 'start' });
  };
  return (
    <>
      <section className="palco" id="desafio" data-jogo={jogo.id} aria-label="Desafio do dia" ref={palco}>
        <picture>
          <source media="(max-width:40em)" srcSet={`${capa}-celular.webp`} />
          <img src={`${capa}.webp`} alt="" width={1600} height={900} fetchPriority="high" />
        </picture>
        <Painel key={jogo.id} jogo={jogo} dia={dia} />
      </section>
      <section className="elenco" aria-label="Escolher o jogo">
        <ul role="list">{elenco.map(j => <Escolha key={j.id} jogo={j} dia={dia} ligada={j === jogo} escolher={() => trocar(j)} />)}</ul>
        <p>Grátis, sem cadastro nem instalação. Em breve: {listar.format(emBreve)}.</p>
      </section>
    </>
  );
}
