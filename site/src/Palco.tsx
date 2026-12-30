// O palco da página inicial: um jogo por vez, com a arte grande, no mesmo desenho dos menus dos jogos (jogos/comum/telas.css).
// Junta o que antes eram o desafio do dia e o álbum: a meta de hoje, o recorde, o favorito e o convite ao amigo.
import { Par } from './Realce';
import { useEffect, useRef, useState } from 'react';
import { REGRAS } from '../../jogos/cadastro';
import { desafioDe, BICHOS, proximaCarta, type Jogo } from '../../jogos/comum/album';
import { estrelasDe, PLANOS } from '../../jogos/comum/missoes';
import { useDestaque, useProntos } from './ajustes';
import { useArrastarFila, useArrastarParaPassar } from './arrastar';
import { OutroCaminho } from './Chamada';
import { useGuardado } from './desafio';
import { Coracao } from './Favoritos';
import { useAlbum, useFavoritosDaChegada } from './guardados';
import { abrirDesafio, conviteDe, porNoAlto, useDesafiosDeHoje } from './hoje';
import { emOrdem, tamanhosDaArte, type JogoPronto } from './jogos';
import { lerJunto, metaDoDia } from './MetaDeHoje';
import { Recorde } from './Recorde';
import { comMaiuscula, FichaCurta, Selos } from './Selos';

const capaDe = (j: JogoPronto) => `/img/${j.id}-arte`;
export const Balao = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11h-8.5L7 20v-4H4z" /></svg>;

const Tocar = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.500v15l12.500-7.500z" /></svg>;

/** A carta que uma vitória neste desafio já deu neste aparelho hoje. A que ainda vale é surpresa. */
function useCarta(id: Jogo, dia: number | null) {
  const album = useAlbum();
  if (dia === null) return { ganhou: null, vale: true };
  const { dia: d, jogos: venceu, cartas = [] } = album.hoje, vez = d === dia && venceu.length === cartas.length ? venceu.indexOf(id) : -1;
  return { ganhou: BICHOS.find(b => b.id === cartas[vez]) ?? null, /** Vencer mais um desafio hoje ainda dá carta. */ vale: proximaCarta(album, dia) !== null };
}

/** O que a pessoa já fez no desafio de hoje deste jogo. */
export function useHoje(jogo: JogoPronto, dia: number | null) {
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
      {ganhas > 0 && <span className="das-estrelas"><Par nome="Estrelas de hoje">{`${[0, 1, 2].filter(i => ganhas >> i & 1).length} de 3`}</Par><span className="estrelas" aria-hidden="true">{estrelasDe(id, dia).map((a, i) => <i key={i} title={a[2]} data-ganha={ganhas >> i & 1 ? '' : undefined} />)}</span></span>}
      {missoes > 0 && <Par nome="Missões">{`${missoes} de ${total}`}</Par>}
    </p>
  );
}

function Painel({ jogo, dia }: { jogo: JogoPronto; dia: number | null }) {
  const { id, feito, venceu } = useHoje(jogo, dia), recorde = Number(useGuardado(jogo.chaveRecorde)) || 0;
  const { ganhou, vale } = useCarta(id, dia), meta = metaDoDia(id, dia).split(': ')[1];
  const oQueFez = `${REGRAS[id].verbo[1]} ${lerJunto(id, feito)}`;
  const convite = dia === null ? '' : conviteDe(id, feito, dia), abre = jogo.onde.celular ? '' : ' so-computador';
  return (
    <div className={jogo.onde.celular ? 'painel' : 'painel so-no-computador'}>
      <h1 className="so-leitor">Jogue grátis e desafie seus amigos</h1>
      <h2 translate="no">{jogo.nome}</h2>
      <p className="resumo">{jogo.resumo.split('. ')[0]}.</p>
      <p className={`meta${abre}`}><span className="rotulo">Desafio de hoje<span className="so-leitor">: </span></span> <strong>{comMaiuscula(meta ?? 'um novo todo dia')}</strong>{!venceu && vale && <span className="premio-da-meta"><span className="so-leitor">. </span>Vale uma carta surpresa</span>}</p>
      {feito > 0 && <p className={venceu ? 'marca-do-dia venceu' : 'marca-do-dia'}>{venceu ? `Você venceu: ${oQueFez}.${ganhou ? ` Ganhou a carta ${ganhou.nome}.` : ''}` : `Hoje você ${oQueFez}.`}</p>}
      {!jogo.onde.celular && <p className="so-toque aviso-computador">Este jogo só abre no computador.</p>}
      <div className="acoes">
        {/* quem venceu já tem o que provocar: chamar o amigo passa a ser o botão cheio */}
        {venceu && <a className="botao ipe desafiar" href={convite} target="_blank" rel="noopener"><Balao />Desafiar no WhatsApp<span className="so-leitor"> em {jogo.nome}</span></a>}
        <a className={`botao ${venceu ? 'contorno' : 'ipe'} jogar${abre}`} data-jogar="" {...abrirDesafio(jogo, dia)}>{!venceu && <Tocar />}{venceu ? 'Jogar de novo' : feito > 0 ? 'Tentar de novo' : 'Jogar'}<span className="so-leitor"> {jogo.nome}</span></a>
        <OutroCaminho jogo={jogo} dia={dia} />
        <Coracao jogo={jogo} classe="favorito" />
      </div>
      <div className="outras">
        {feito > 0 && !venceu && <a href={convite} target="_blank" rel="noopener">Desafiar no WhatsApp<span className="so-leitor"> em {jogo.nome}</span></a>}
        <a className={abre.trim() || undefined} href={`${jogo.endereco}#direto=1`}>Jogar sem desafio<span className="so-leitor"> de {jogo.nome}: partida livre, sem a meta de hoje e sem carta</span></a>
        <a href={jogo.detalhes}>Como jogar<span className="so-leitor"> {jogo.nome}</span></a>
      </div>
      {/* o aviso às crianças acompanha o convite sempre que ele aparece (#298) */}
      {feito > 0 && <p className="nota-do-desafio">Criança? Peça a um responsável para mandar o convite.</p>}
      <div className="infos-do-jogo"><Selos onde={jogo.onde} /><FichaCurta jogo={jogo} /></div>
      <Andamento id={id} dia={dia} />
      {recorde > 0 && <Recorde>{jogo.lerRecorde(recorde)}</Recorde>}
    </div>
  );
}

/** Os jogos em miniatura, embaixo da arte. A fila corre de lado e deixa o escolhido no meio, com os vizinhos à vista. */
function Fila({ elenco, jogo, trocar }: { elenco: JogoPronto[]; jogo: JogoPronto; trocar: (j: JogoPronto) => void }) {
  const fila = useRef<HTMLDivElement>(null), abriu = useRef(false);
  useEffect(() => {
    const f = fila.current, e = f?.querySelector<HTMLElement>('[aria-pressed=true]');
    if (!f || !e) return;
    const calmo = document.documentElement.dataset.calmo !== undefined || matchMedia('(prefers-reduced-motion:reduce)').matches;
    f.scrollTo({ left: e.offsetLeft - (f.clientWidth - e.offsetWidth) / 2, behavior: abriu.current && !calmo ? 'smooth' : 'instant' });
    abriu.current = true;
  }, [jogo.id, elenco[0]?.id]);
  useArrastarFila(fila);
  return (
    <div className="fila-de-jogos">
      <div className="miniaturas-do-palco" role="group" aria-label="Trocar o jogo em destaque" ref={fila} data-rola="">
        {elenco.map(j => (
          <button key={j.id} type="button" aria-pressed={j.id === jogo.id} onClick={() => trocar(j)}>
            <img src={`${capaDe(j)}-mini.webp`} alt="" width={320} height={180} loading="lazy" draggable={false} />
            <span translate="no">{j.nome}</span>
          </button>
        ))}
      </div>
      <a className="ver-todos" href="#jogos">Ver os {elenco.length} jogos</a>
    </div>
  );
}

export function Palco() {
  const provas = useProntos(), destaque = useDestaque();
  const { toque, dia, faltam, proximo } = useDesafiosDeHoje(), naFrente = useFavoritosDaChegada(), [escolhido, escolher] = useState<JogoPronto | null>(null), palco = useRef<HTMLElement>(null);
  // Começa pelo destaque do dono, se ainda falta vencer. Depois, pelo favorito que ainda falta vencer; sem favorito, pelo próximo desafio.
  const jogo = (escolhido && provas.includes(escolhido) ? escolhido : null) ?? faltam.find(j => j.id === destaque) ?? faltam.find(j => naFrente.includes(j.id)) ?? proximo, capa = capaDe(jogo);
  // A ordem é a de quando a página abriu: tocar no coração não muda o vizinho.
  const elenco = emOrdem(provas, naFrente, toque), lugar = elenco.findIndex(j => j.id === jogo.id);
  useEffect(() => porNoAlto(jogo.id), [jogo.id]);
  // O jogo escolhido fica no endereço, para recarregar ou mandar o link sem perder a escolha.
  useEffect(() => { const pasta = /^#jogo=([\w-]+)$/.exec(location.hash)?.[1], j = pasta && provas.find(p => p.id === pasta); if (j) escolher(j); }, []);
  const trocar = (j: JogoPronto) => {
    escolher(j);
    history.replaceState(history.state, '', `#jogo=${j.id}`);
    // Se o nome do jogo já saiu da tela, volta a ele.
    // No controle, a página fica onde está: quem manda na rolagem é o foco.
    if (!document.documentElement.hasAttribute('data-controle') && (palco.current?.querySelector('h2')?.getBoundingClientRect().top ?? 0) < 0) palco.current?.scrollIntoView({ block: 'start' });
  };
  // Arrastar a arte grande passa de jogo, na ordem da lista, e do último volta ao primeiro.
  const passar = (lado: 1 | -1) => { const j = elenco[(lugar + lado + elenco.length) % elenco.length]; if (j) trocar(j); };
  useArrastarParaPassar(palco, passar);
  return (
      <section className="palco" id="desafio" data-jogo={jogo.id} aria-label="Desafio do dia" ref={palco}>
        <picture>
          <source media="(max-width:40em)" srcSet={`${capa}-celular.webp`} />
          <img src={`${capa}.webp`} srcSet={tamanhosDaArte(capa)} sizes="100vw" alt="" width={1600} height={900} fetchPriority="high" />
        </picture>
        <p className="so-leitor" role="status">{escolhido ? `${jogo.nome} escolhido. ${metaDoDia(jogo.id as Jogo, dia)}` : ''}</p>
        <Painel key={jogo.id} jogo={jogo} dia={dia} />
        <Fila elenco={elenco} jogo={jogo} trocar={trocar} />
      </section>
  );
}
