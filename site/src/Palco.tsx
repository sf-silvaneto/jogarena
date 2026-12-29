// O palco da página inicial: um jogo por vez, com a arte grande, no mesmo desenho dos menus dos jogos (jogos/comum/telas.css).
// Junta o que antes eram o desafio do dia e o álbum: a meta de hoje, o recorde, o favorito e o convite ao amigo.
import { Par, Realce } from './Realce';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { REGRAS } from '../../jogos/cadastro';
import { desafioDe, BICHOS, type Jogo } from '../../jogos/comum/album';
import { estrelasDe, PLANOS } from '../../jogos/comum/missoes';
import { useDestaque, useProntos } from './ajustes';
import { useArrastarFileira, useArrastarParaPassar } from './arrastar';
import { OutroCaminho } from './Chamada';
import { useGuardado } from './desafio';
import { AvisoDeFavorito, Coracao, useDeslizar } from './Favoritos';
import { useAlbum, useFavoritos, useFavoritosDaChegada } from './guardados';
import { abrirDesafio, conviteDe, porNoAlto, useDesafiosDeHoje } from './hoje';
import { lugarDoFavorito, tamanhosDaArte, type JogoPronto } from './jogos';
import { lerJunto, metaCurta, metaDoDia, MetaEmCores } from './MetaDeHoje';
import { Recorde } from './Recorde';
import { Selos } from './Selos';
import { useTrailer } from './Trailer';

const capaDe = (j: JogoPronto) => `/img/${j.id}-arte`;
export const Balao = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11h-8.5L7 20v-4H4z" /></svg>;

/** A carta que uma vitória neste desafio já deu neste aparelho hoje. A que ainda vale é surpresa. */
function useCarta(id: Jogo, dia: number | null) {
  const album = useAlbum();
  if (dia === null) return { ganhou: null };
  const { dia: d, jogos: venceu, cartas = [] } = album.hoje, vez = d === dia && venceu.length === cartas.length ? venceu.indexOf(id) : -1;
  return { ganhou: BICHOS.find(b => b.id === cartas[vez]) ?? null };
}

/** O que a pessoa já fez no desafio de hoje deste jogo. */
function useHoje(jogo: JogoPronto, dia: number | null) {
  const id = jogo.id as Jogo, [guardado, valor] = useGuardado(`${id}.desafio`).split(':').map(Number);
  const feito = dia !== null && guardado === dia ? valor ?? 0 : 0, meta = dia === null ? 0 : desafioDe(id, dia).meta;
  return { id, feito, venceu: feito > 0 && feito >= meta };
}

/** As estrelas do desafio de hoje e as missoes da partida livre. So aparece para quem ja comecou. */
function Andamento({ id, dia }: { id: Jogo; dia: number | null }) {
  const [quando, bits = 0] = useGuardado(`${id}.estrelas`).split(':').map(Number), feitas = Number(useGuardado(`${id}.missoes`)) || 0;
  const ganhas = dia !== null && quando === dia ? bits & 7 : 0, total = PLANOS[id].missoes.length, missoes = PLANOS[id].missoes.filter((_, i) => feitas >> i & 1).length;
  if (dia === null || !ganhas && !missoes) return null;
  return (
    <p className="andamento">
      {ganhas > 0 && <span className="estrelas" role="img" aria-label={`Estrelas de hoje: ${[0, 1, 2].filter(i => ganhas >> i & 1).length} de 3`}>{estrelasDe(id, dia).map((a, i) => <i key={i} title={a[2]} data-ganha={ganhas >> i & 1 ? '' : undefined} />)}</span>}
      {missoes > 0 && <Par nome="Missões">{`${missoes} de ${total}`}</Par>}
    </p>
  );
}

function Painel({ jogo, dia }: { jogo: JogoPronto; dia: number | null }) {
  const { id, feito, venceu } = useHoje(jogo, dia), recorde = Number(useGuardado(jogo.chaveRecorde)) || 0;
  const { ganhou } = useCarta(id, dia);
  const oQueFez = `${REGRAS[id].verbo[1]} ${lerJunto(id, feito)}`;
  const convite = dia === null ? '' : conviteDe(id, feito, dia), abre = jogo.onde.celular ? '' : ' so-computador';
  return (
    <div className={jogo.onde.celular ? 'painel' : 'painel so-no-computador'}>
      <h1>Jogue grátis e desafie seus amigos</h1>
      <h2 translate="no">{jogo.nome}</h2>
      <p className="resumo">{jogo.resumo.split('. ')[0]}.</p>
      <p className="meta"><MetaEmCores jogo={id} dia={dia} /></p>
      {feito > 0 && <p className={venceu ? 'marca-do-dia venceu' : 'marca-do-dia'}>{venceu ? `Você venceu: ${oQueFez}.${ganhou ? ` Ganhou a carta ${ganhou.nome}.` : ''}` : `Hoje você ${oQueFez}.`}</p>}
      {!jogo.onde.celular && <p className="so-toque aviso-computador">Este jogo só abre no computador.</p>}
      <div className="acoes">
        {/* quem venceu já tem o que provocar: chamar o amigo passa a ser o botão cheio */}
        {venceu && <a className="botao ipe desafiar" href={convite} target="_blank" rel="noopener"><Balao />Desafiar no WhatsApp<span className="so-leitor"> em {jogo.nome}</span></a>}
        <a className={`botao ${venceu ? 'contorno' : 'ipe'} jogar${abre}`} data-jogar="" {...abrirDesafio(jogo, dia)}>{venceu ? 'Jogar de novo' : feito > 0 ? 'Tentar de novo' : 'Jogar o desafio'}<span className="so-leitor"> de {jogo.nome}</span></a>
        <OutroCaminho jogo={jogo} dia={dia} />
      </div>
      {venceu
        ? <p className="nota-do-desafio">Criança? Peça a um responsável para mandar.</p>
        : <p className={`nota-do-desafio${abre}`}>Vale uma carta surpresa. {feito > 0 ? '' : 'Depois, mande sua marca para um amigo tentar passar.'}</p>}
      <div className="outras">
        {feito > 0 && !venceu && <a href={convite} target="_blank" rel="noopener">Desafiar no WhatsApp<span className="so-leitor"> em {jogo.nome}</span></a>}
        <a className={abre.trim() || undefined} href={`${jogo.endereco}#direto=1`}>Jogar sem desafio<span className="so-leitor"> de {jogo.nome}: partida livre, sem a meta de hoje e sem carta</span></a>
        <a href={jogo.detalhes}>Como jogar<span className="so-leitor"> {jogo.nome}</span></a>
        <Coracao jogo={jogo} classe="favorito" />
      </div>
      <Andamento id={id} dia={dia} />
      {recorde > 0 && <Recorde>{jogo.lerRecorde(recorde)}</Recorde>}
      <Selos onde={jogo.onde} />
    </div>
  );
}

const Seta = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>;

function Escolha({ jogo, dia, ligada, escolher }: { jogo: JogoPronto; dia: number | null; ligada: boolean; escolher: () => void }) {
  const { venceu } = useHoje(jogo, dia), favoritos = useFavoritos(), favorito = favoritos.includes(jogo.id);
  const { video, mostrar, parar } = useTrailer(jogo.id);
  // A arte grande começa a baixar quando o dedo ou o mouse chega perto.
  const adiantar = () => { const i = new Image(), capa = capaDe(jogo); if (matchMedia('(max-width:40em)').matches) i.src = `${capa}-celular.webp`; else { i.sizes = '100vw'; i.srcset = tamanhosDaArte(capa); } };
  return (
    <li className={jogo.onde.celular ? undefined : 'so-no-computador'} onPointerEnter={e => { adiantar(); if (e.pointerType === 'mouse') mostrar(); }} onPointerLeave={parar}>
      <button type="button" aria-pressed={ligada} onClick={escolher} onFocus={adiantar}>
        <span className="foto">
          <img src={jogo.imagem} srcSet={`${jogo.miniatura} 480w, ${jogo.imagem} 1000w`} sizes="(max-width:40em) 208px, 300px" alt="" width={1000} height={750} loading={ligada ? undefined : 'lazy'} decoding="async" />
          {video}
          <Selos onde={jogo.onde} soIcone dentroDeBotao />
          {venceu && <svg className="adesivo" viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.5l4.5 4.5 8.5-10" /></svg>}
        </span>
        <span className="nome" translate="no">{jogo.nome}</span>
        <span className="tipo">{jogo.genero}{favorito && <span className="so-leitor">, favorito</span>}</span>
        <span className={venceu ? 'meta-curta venceu' : 'meta-curta'}>{dia === null ? '\u00a0' : venceu ? 'Desafio vencido' : <><span className="rotulo">Hoje:</span> {metaCurta(jogo.id as Jogo, dia)}</>}</span>
      </button>
      <Coracao jogo={jogo} classe="coracao" />
    </li>
  );
}

export function Palco() {
  const provas = useProntos(), destaque = useDestaque();
  const { toque, dia, faltam, proximo } = useDesafiosDeHoje(), naFrente = useFavoritosDaChegada(), [escolhido, escolher] = useState<JogoPronto | null>(null), favoritos = useFavoritos(), palco = useRef<HTMLElement>(null), tira = useRef<HTMLUListElement>(null);
  // Começa pelo destaque do dono, se ainda falta vencer. Depois, pelo favorito que ainda falta vencer; sem favorito, pelo próximo desafio.
  const jogo = (escolhido && provas.includes(escolhido) ? escolhido : null) ?? faltam.find(j => j.id === destaque) ?? faltam.find(j => naFrente.includes(j.id)) ?? proximo, capa = capaDe(jogo);
  // O favorito vem primeiro, e o que não abre neste aparelho, por último: na tela e para quem usa teclado ou leitor.
  const peso = (j: JogoPronto) => (toque && !j.onde.celular ? 100 : 0) + lugarDoFavorito(favoritos, j.id);
  const elenco = [...provas].sort((a, b) => peso(a) - peso(b));
  // A tira volta ao começo quando entra um favorito, e a miniatura escolhida fica sempre à vista.
  useLayoutEffect(() => { tira.current?.scrollTo({ left: 0 }); }, [toque]);
  const quantos = useRef(0);
  useLayoutEffect(() => { if (favoritos.length > quantos.current) tira.current?.scrollTo({ left: 0 }); quantos.current = favoritos.length; }, [favoritos.length]);
  useDeslizar(tira, favoritos);
  useLayoutEffect(() => {
    const u = tira.current, r = u?.querySelector('[aria-pressed=true]')?.getBoundingClientRect(), c = u?.getBoundingClientRect();
    if (u && r && c && (r.left < c.left || r.right > c.right)) u.scrollLeft += r.left - c.left - 20;
  }, [jogo.id]);
  // As setas correm quase uma tela de miniaturas e se apagam no fim de cada lado.
  const [pontas, setPontas] = useState({ inicio: true, fim: false });
  const medir = () => { const u = tira.current; if (!u) return; const inicio = u.scrollLeft < 8, fim = u.scrollLeft + u.clientWidth > u.scrollWidth - 8; setPontas(p => (p.inicio === inicio && p.fim === fim ? p : { inicio, fim })); };
  useEffect(() => { medir(); addEventListener('resize', medir); return () => removeEventListener('resize', medir); }, []);
  const correr = (lado: 1 | -1) => { const u = tira.current; if (u) u.scrollBy({ left: lado * u.clientWidth * 0.8, behavior: document.documentElement.dataset.calmo !== undefined || matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); };
  useEffect(() => porNoAlto(jogo.id), [jogo.id]);
  // O jogo escolhido fica no endereço, para recarregar ou mandar o link sem perder a escolha.
  useEffect(() => { const pasta = /^#jogo=([\w-]+)$/.exec(location.hash)?.[1], j = pasta && provas.find(p => p.id === pasta); if (j) escolher(j); }, []);
  const trocar = (j: JogoPronto) => {
    escolher(j);
    history.replaceState(history.state, '', `#jogo=${j.id}`);
    // Em tela pequena as miniaturas ficam embaixo: se o nome do jogo já saiu da tela, volta a ele.
    // No controle, a página fica onde está: quem manda na rolagem é o foco.
    if (!document.documentElement.hasAttribute('data-controle') && (palco.current?.querySelector('h2')?.getBoundingClientRect().top ?? 0) < 0) palco.current?.scrollIntoView({ block: 'start' });
  };
  // Arrastar a arte grande passa de jogo, na ordem da fileira, e do último volta ao primeiro.
  useArrastarFileira(tira);
  useArrastarParaPassar(palco, lado => { const j = elenco[(elenco.findIndex(p => p.id === jogo.id) + lado + elenco.length) % elenco.length]; if (j) trocar(j); });
  return (
    <>
      <section className="palco" id="desafio" data-jogo={jogo.id} aria-label="Desafio do dia" ref={palco}>
        <picture>
          <source media="(max-width:40em)" srcSet={`${capa}-celular.webp`} />
          <img src={`${capa}.webp`} srcSet={tamanhosDaArte(capa)} sizes="100vw" alt="" width={1600} height={900} fetchPriority="high" />
        </picture>
        <p className="so-leitor" role="status">{escolhido ? `${jogo.nome} escolhido. ${metaDoDia(jogo.id as Jogo, dia)}` : ''}</p>
        <Painel key={jogo.id} jogo={jogo} dia={dia} />
      </section>
      <section className="elenco" id="jogos" aria-labelledby="escolha-o-jogo">
        <div className="cabeca-da-tira">
          <h2 id="escolha-o-jogo"><Realce texto="Escolha *seu jogo*" /></h2>
          <div className="setas">
            <button type="button" aria-label="Voltar na lista de jogos" aria-disabled={pontas.inicio} onClick={() => { if (!pontas.inicio) correr(-1); }}><Seta /></button>
            <button type="button" aria-label="Avançar na lista de jogos" aria-disabled={pontas.fim} onClick={() => { if (!pontas.fim) correr(1); }}><Seta /></button>
          </div>
        </div>
        <ul role="list" ref={tira} onScroll={medir}>{elenco.map(j => <Escolha key={j.id} jogo={j} dia={dia} ligada={j === jogo} escolher={() => trocar(j)} />)}</ul>
        <noscript><p>Os jogos precisam de JavaScript, que está desligado neste navegador. Ligue-o para jogar. Enquanto isso, veja como é cada um: {provas.map(j => <a key={j.id} href={j.detalhes}>{j.nome}</a>)}</p></noscript>
      </section>
      <AvisoDeFavorito />
    </>
  );
}
