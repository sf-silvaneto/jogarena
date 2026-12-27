// O palco da página inicial: um jogo por vez, com a arte grande, no mesmo desenho dos menus dos jogos (jogos/comum/telas.css).
// Junta o que antes eram o desafio do dia e o álbum: a meta de hoje, o recorde, o favorito e o convite ao amigo.
import { Par, Realce } from './Realce';
import { useEffect, useRef, useState } from 'react';
import { REGRAS } from '../../jogos/cadastro';
import { cartaDoDia, cartasDeHoje, desafioDe, proximaCarta, BICHOS, type Jogo } from '../../jogos/comum/album';
import { OutroCaminho } from './Chamada';
import { useGuardado } from './desafio';
import { alternarFavorito, useAlbum, useFavoritos, useFavoritosDaChegada } from './guardados';
import { abrirDesafio, conviteDe, provas, useDesafiosDeHoje } from './hoje';
import { jogos, tamanhosDaArte, type JogoPronto } from './jogos';
import { lerJunto, metaDoDia, MetaEmCores } from './MetaDeHoje';
import { Avisos, lerAparelhos } from './Selos';

const listar = new Intl.ListFormat('pt-BR'), emBreve = jogos.filter(j => j.situacao === 'em-breve').map(j => j.nome);
const capaDe = (j: JogoPronto) => `/img/${j.id}-arte`;
export const Balao = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11h-8.5L7 20v-4H4z" /></svg>;

/** A carta que uma vitória neste desafio dá agora, ou a que ela já deu. */
function useCarta(id: Jogo, dia: number | null) {
  const album = useAlbum();
  if (dia === null) return { vale: null, ganhou: null };
  const { dia: d, jogos: venceu, cartas = [] } = album.hoje, vez = d === dia && venceu.length === cartas.length ? venceu.indexOf(id) : -1;
  return { vale: cartasDeHoje(album, dia).length ? proximaCarta(album, dia) : cartaDoDia(dia), ganhou: BICHOS.find(b => b.id === cartas[vez]) ?? null };
}

/** O que a pessoa já fez no desafio de hoje deste jogo. */
function useHoje(jogo: JogoPronto, dia: number | null) {
  const id = jogo.id as Jogo, [guardado, valor] = useGuardado(`${id}.desafio`).split(':').map(Number);
  const feito = dia !== null && guardado === dia ? valor ?? 0 : 0, meta = dia === null ? 0 : desafioDe(id, dia).meta;
  return { id, feito, venceu: feito > 0 && feito >= meta };
}

function Painel({ jogo, dia }: { jogo: JogoPronto; dia: number | null }) {
  const { id, feito, venceu } = useHoje(jogo, dia), recorde = Number(useGuardado(jogo.chaveRecorde)) || 0;
  const { vale, ganhou } = useCarta(id, dia);
  const favoritos = useFavoritos(), favorito = favoritos.includes(id), [recado, setRecado] = useState('');
  const oQueFez = `${REGRAS[id].verbo[1]} ${lerJunto(id, feito)}`;
  const convite = dia === null ? '' : conviteDe(id, feito, dia), abre = jogo.onde.celular ? '' : ' so-computador';
  const favoritar = () => { setRecado(favorito ? 'Saiu dos favoritos' : 'Agora vem primeiro na lista de jogos'); alternarFavorito(favoritos, id); };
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
        <a className={`botao ${venceu ? 'contorno' : 'ipe'} jogar${abre}`} {...abrirDesafio(jogo, dia)}>{venceu ? 'Jogar de novo' : feito > 0 ? 'Tentar de novo' : 'Jogar o desafio'}<span className="so-leitor"> de {jogo.nome}</span></a>
        <OutroCaminho jogo={jogo} dia={dia} />
      </div>
      {venceu
        ? <p className="nota-do-desafio">Criança? Peça a um responsável para mandar.</p>
        : <p className={`nota-do-desafio${abre}`}>{vale && <>Vale a carta <strong className="destaque-do-titulo">{vale.nome}</strong>. </>}{feito > 0 ? '' : 'Depois, mande sua marca para um amigo tentar passar.'}</p>}
      <div className="outras">
        {feito > 0 && !venceu && <a href={convite} target="_blank" rel="noopener">Desafiar no WhatsApp<span className="so-leitor"> em {jogo.nome}</span></a>}
        <a className={abre.trim() || undefined} href={`${jogo.endereco}#direto=1`}>Partida livre<span className="so-leitor"> de {jogo.nome}</span></a>
        <a href={jogo.detalhes}>Como jogar<span className="so-leitor"> {jogo.nome}</span></a>
        <button type="button" className="favorito" data-ligado={favorito || undefined} aria-label={favorito ? `Tirar ${jogo.nome} dos favoritos` : `Pôr ${jogo.nome} nos favoritos`} title={favorito ? 'Tirar dos favoritos' : 'Pôr nos favoritos'} onClick={favoritar}>
          <Coracao />
        </button>
        <span className="recado-favorito" role="status">{recado}</span>
      </div>
      {recorde > 0 && <p className="recorde"><Par nome="Seu recorde">{jogo.lerRecorde(recorde)}</Par></p>}
      <Avisos jogo={jogo} />
    </div>
  );
}

const Coracao = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5L4.3 13a5 5 0 0 1 7-7.1l.7.7.7-.7a5 5 0 0 1 7 7.1z" /></svg>;
const Seta = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>;
/** Quem escolheu "Menos movimento" no site, ou poupar internet, fica com a foto. */
const semTrailer = () => document.documentElement.dataset.calmo !== undefined || !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData;

function Escolha({ jogo, dia, ligada, escolher, avisar }: { jogo: JogoPronto; dia: number | null; ligada: boolean; escolher: () => void; avisar: (texto: string) => void }) {
  const { venceu } = useHoje(jogo, dia), favoritos = useFavoritos(), favorito = favoritos.includes(jogo.id);
  const [trailer, setTrailer] = useState(false), [rodando, setRodando] = useState(false), espera = useRef(0);
  // A arte grande começa a baixar quando o dedo ou o mouse chega perto.
  const adiantar = () => { const i = new Image(), capa = capaDe(jogo); if (matchMedia('(max-width:40em)').matches) i.src = `${capa}-celular.webp`; else { i.sizes = '100vw'; i.srcset = tamanhosDaArte(capa); } };
  // O trailer só baixa se o mouse parar na miniatura: quem passa direto não gasta nada.
  // Com as animações do aparelho desligadas, a pessoa precisa parar por mais tempo: assim o vídeo nunca começa sem querer.
  const mostrar = () => { clearTimeout(espera.current); if (!semTrailer()) espera.current = window.setTimeout(() => setTrailer(true), matchMedia('(prefers-reduced-motion:reduce)').matches ? 600 : 220); };
  const parar = () => { clearTimeout(espera.current); setTrailer(false); setRodando(false); };
  useEffect(() => () => clearTimeout(espera.current), []);
  const favoritar = () => { avisar(favorito ? `${jogo.nome} saiu dos favoritos.` : `${jogo.nome} agora vem primeiro na lista de jogos.`); alternarFavorito(favoritos, jogo.id); };
  return (
    <li className={jogo.onde.celular ? undefined : 'so-no-computador'} onPointerEnter={e => { adiantar(); if (e.pointerType === 'mouse') mostrar(); }} onPointerLeave={parar}>
      <button type="button" aria-pressed={ligada} onClick={escolher} onFocus={e => { adiantar(); if (e.currentTarget.matches(':focus-visible')) mostrar(); }} onBlur={parar}>
        <span className="foto">
          <img src={jogo.imagem} srcSet={`${jogo.miniatura} 480w, ${jogo.imagem} 1000w`} sizes="(max-width:40em) 208px, 300px" alt="" width={1000} height={750} />
          {trailer && <video className={rodando ? 'trailer rodando' : 'trailer'} src={`/img/${jogo.id}-trailer.mp4`} muted loop autoPlay playsInline disablePictureInPicture aria-hidden="true" tabIndex={-1} onPlaying={() => setRodando(true)} onError={parar} />}
          {!(jogo.onde.celular && jogo.onde.computador) && <span className="onde">{lerAparelhos(jogo.onde)}</span>}
          {venceu && <svg className="adesivo" viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.5l4.5 4.5 8.5-10" /></svg>}
        </span>
        <span className="nome" translate="no">{jogo.nome}</span>
        <span className="tipo">{jogo.genero}{venceu && <span className="so-leitor">, desafio vencido</span>}{favorito && <span className="so-leitor">, favorito</span>}</span>
      </button>
      <button type="button" className="coracao" data-ligado={favorito || undefined} aria-label={favorito ? `Tirar ${jogo.nome} dos favoritos` : `Pôr ${jogo.nome} nos favoritos`} title={favorito ? 'Tirar dos favoritos' : 'Pôr nos favoritos'} onClick={favoritar}><Coracao /></button>
    </li>
  );
}

export function Palco() {
  const { toque, dia, faltam, proximo } = useDesafiosDeHoje(), naFrente = useFavoritosDaChegada(), [escolhido, escolher] = useState<JogoPronto | null>(null), [recado, avisar] = useState(''), palco = useRef<HTMLElement>(null), tira = useRef<HTMLUListElement>(null);
  // Começa pelo favorito que ainda falta vencer; sem favorito, pelo próximo desafio.
  const jogo = escolhido ?? faltam.find(j => naFrente.includes(j.id)) ?? proximo, capa = capaDe(jogo);
  // O favorito vem primeiro, e o que não abre neste aparelho, por último: na tela e para quem usa teclado ou leitor.
  const peso = (j: JogoPronto) => (toque && !j.onde.celular ? 2 : naFrente.includes(j.id) ? 0 : 1);
  const elenco = [...provas].sort((a, b) => peso(a) - peso(b)), ordem = elenco.map(j => j.id).join();
  // A tira do celular volta ao começo quando a ordem muda, e a miniatura escolhida fica sempre à vista.
  useEffect(() => { if (tira.current) tira.current.scrollLeft = 0; }, [ordem]);
  useEffect(() => {
    const u = tira.current, r = u?.querySelector('[aria-pressed=true]')?.getBoundingClientRect(), c = u?.getBoundingClientRect();
    if (u && r && c && (r.left < c.left || r.right > c.right)) u.scrollLeft += r.left - c.left - 20;
  }, [ordem, jogo.id]);
  // As setas correm quase uma tela de miniaturas e se apagam no fim de cada lado.
  const [pontas, setPontas] = useState({ inicio: true, fim: false });
  const medir = () => { const u = tira.current; if (!u) return; const inicio = u.scrollLeft < 8, fim = u.scrollLeft + u.clientWidth > u.scrollWidth - 8; setPontas(p => (p.inicio === inicio && p.fim === fim ? p : { inicio, fim })); };
  useEffect(() => { medir(); addEventListener('resize', medir); return () => removeEventListener('resize', medir); }, []);
  const correr = (lado: 1 | -1) => { const u = tira.current; if (u) u.scrollBy({ left: lado * u.clientWidth * 0.8, behavior: document.documentElement.dataset.calmo !== undefined || matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); };
  // O jogo escolhido fica no endereço, para recarregar ou mandar o link sem perder a escolha.
  useEffect(() => { const pasta = /^#jogo=([\w-]+)$/.exec(location.hash)?.[1], j = pasta && provas.find(p => p.id === pasta); if (j) escolher(j); }, []);
  const trocar = (j: JogoPronto) => {
    escolher(j);
    history.replaceState(history.state, '', `#jogo=${j.id}`);
    // Em tela pequena as miniaturas ficam embaixo: se o nome do jogo já saiu da tela, volta a ele.
    if ((palco.current?.querySelector('h2')?.getBoundingClientRect().top ?? 0) < 0) palco.current?.scrollIntoView({ block: 'start' });
  };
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
            <button type="button" aria-label="Voltar na lista de jogos" aria-disabled={pontas.inicio} onClick={() => correr(-1)}><Seta /></button>
            <button type="button" aria-label="Avançar na lista de jogos" aria-disabled={pontas.fim} onClick={() => correr(1)}><Seta /></button>
          </div>
        </div>
        <ul role="list" ref={tira} onScroll={medir}>{elenco.map(j => <Escolha key={j.id} jogo={j} dia={dia} ligada={j === jogo} escolher={() => trocar(j)} avisar={avisar} />)}</ul>
        <p className="recado-da-lista" role="status">{recado}</p>
        <p>Sem cadastro nem instalação. <Par nome="Em breve">{listar.format(emBreve)}.</Par></p>
        <noscript><p>Os jogos precisam de JavaScript, que está desligado neste navegador. Ligue-o para jogar. Enquanto isso, veja como é cada um: {provas.map(j => <a key={j.id} href={j.detalhes}>{j.nome}</a>)}</p></noscript>
      </section>
    </>
  );
}
