import { Realce } from './Realce';
import { useCallback, useEffect, useRef, useState } from 'react';
import { lerValor, type Jogo } from '../../jogos/comum/album';
import { REGRAS } from '../../jogos/cadastro';
import type { Linha, PeriodoDoRanking, RespostaRanking } from '../../servidor/ranking';
import { Avatar } from './Avatar';
import { esquecer, ler, linkDaProva, useGuardado, useSementeDoDia } from './desafio';
import { abrirDesafio, useDesafiosDeHoje } from './hoje';
import { MetaDeHoje } from './MetaDeHoje';
import { prontos, type JogoPronto } from './jogos';
import { useProntos } from './ajustes';
import { Denunciar } from './Denunciar';

type Qual = 'geral' | Jogo;
type Estado = { fase: 'carregando' } | { fase: 'falhou' } | { fase: 'pronto'; dados: RespostaRanking };
const periodos: [PeriodoDoRanking, string][] = [['hoje', 'Hoje'], ['semana', 'Semana'], ['mes', 'Mês'], ['tudo', 'Desde o começo']];

/** Toda lista mostra dez. Quem está fora dela vê a própria linha embaixo, com a posição. */
const PRIMEIROS = 10;
/** O que já veio, por ranking e período: trocar de período, ou voltar à página, mostra na hora o que já tinha. */
const jaVieram = new Map<string, Extract<Estado, { fase: 'pronto' }>>();
const chave = (qual: Qual, periodo: PeriodoDoRanking) => `${qual}:${periodo}`;
/** Busca um período por vez e guarda o que já veio, para trocar sem esperar. */
function useRanking(qual: Qual, periodo: PeriodoDoRanking) {
  const [vindos, setVindos] = useState<Partial<Record<PeriodoDoRanking, Estado>>>(() => {
    const l: Partial<Record<PeriodoDoRanking, Estado>> = {};
    for (const [p] of periodos) { const e = jaVieram.get(chave(qual, p)); if (e) l[p] = e; }
    return l;
  });
  const [vez, setVez] = useState(0);
  useEffect(() => {
    let vale = true;
    const mudar = (e: Estado) => {
      if (!vale) return;
      if (e.fase === 'pronto') jaVieram.set(chave(qual, periodo), e);
      setVindos(v => ({ ...v, [periodo]: e }));
    };
    const buscar = () => {
      // Quem entrou no ranking manda o código do aparelho, para o servidor dizer em que lugar está.
      const codigo = ler('jogarena.jogador');
      fetch(`/api/ranking?lista=${qual}&periodo=${periodo}&primeiros=${PRIMEIROS}`, codigo ? { headers: { 'x-jogador': codigo } } : undefined)
        .then(async r => {
          if (!r.ok) throw new Error(String(r.status));
          return (await r.json()) as RespostaRanking;
        })
        .then(dados => mudar(Array.isArray(dados.lista) ? { fase: 'pronto', dados } : { fase: 'falhou' }), () => mudar({ fase: 'falhou' }));
    };
    const voltou = (e: PageTransitionEvent) => { if (e.persisted) buscar(); }; // volta do jogo pelo botão do navegador
    buscar();
    window.addEventListener('pageshow', voltou);
    return () => {
      vale = false;
      window.removeEventListener('pageshow', voltou);
    };
  }, [vez, qual, periodo]);
  const estado: Estado = vindos[periodo] ?? { fase: 'carregando' };
  // A última lista que chegou fica à vista, esmaecida, enquanto a nova não vem.
  const ultima = useRef<Extract<Estado, { fase: 'pronto' }> | null>(null);
  if (estado.fase === 'pronto') ultima.current = estado;
  const anterior = estado.fase === 'carregando' ? ultima.current : null;
  return { estado, anterior, atualizar: useCallback(() => { for (const [p] of periodos) jaVieram.delete(chave(qual, p)); setVindos({}); setVez(v => v + 1); }, [qual]) };
}

function LinhaDoPlacar({ qual, linha: l, eu, fora }: { qual: Qual; linha: Linha; eu: boolean; fora?: boolean }) {
  return (
    <li className={eu ? (fora ? 'eu fora' : 'eu') : undefined}>
      <span className="lugar">{l.posicao}º</span>
      <Avatar valor={l.avatar} tamanho={40} />
      <span className="nome"><span translate="no">{l.apelido}</span>{eu && ' (você)'}</span>
      <span className="onda">{qual === 'geral' ? <>{l.pontos.toLocaleString('pt-BR')} pontos<small>{l.jogos === 1 ? 'em 1 jogo' : `em ${l.jogos} jogos`}</small></> : lerValor(qual, l.pontos)}</span>
    </li>
  );
}
function quantoFalta(qual: Qual, n: number): string {
  const [um, varios] = qual === 'geral' ? ['ponto', 'pontos'] : REGRAS[qual].unidade;
  return n === 1 ? `Falta 1 ${um}` : `Faltam ${n.toLocaleString('pt-BR')} ${varios}`;
}

const vagas: Record<PeriodoDoRanking, string> = { hoje: 'O 1º lugar de hoje está vago', semana: 'O 1º lugar desta semana está vago', mes: 'O 1º lugar deste mês está vago', tudo: 'Ninguém entrou nesta lista ainda' };
/** Lista vazia: convida a ser a primeira pessoa. Na página do jogo, abre o desafio dele; no geral, o próximo que a pessoa ainda não venceu. */
function Convite({ qual, periodo }: { qual: Qual; periodo: PeriodoDoRanking }) {
  const { dia, proximo } = useDesafiosDeHoje(), jogo = prontos.find(j => j.id === qual), soComputador = jogo && !jogo.onde.celular;
  return (
    <div className="convite">
      <p className="livre">{vagas[periodo]}</p>
      <p>Jogue o desafio do dia e, no fim, toque em “Entrar no ranking”. Não precisa bater a meta.</p>
      {soComputador && <p className="so-toque">Este jogo só funciona no computador.</p>}
      <a className={soComputador ? 'botao escuro so-computador' : 'botao escuro'} {...abrirDesafio(jogo ?? proximo, dia)}>{jogo ? 'Jogar o desafio de hoje' : `Jogar o desafio de ${proximo.nome}`}</a>
    </div>
  );
}

const curta = (dia: number) => new Date(dia * 86_400_000).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', timeZone: 'UTC' });
/** De quando a quando vai a lista. A semana começa na segunda, como em servidor/ranking.ts. */
export function intervalo(p: PeriodoDoRanking, dia: number): string {
  if (p === 'hoje') return `${curta(dia)}, até a meia-noite de Brasília`;
  if (p === 'tudo') return 'Desde 25 de dezembro de 2026';
  const d = new Date(dia * 86_400_000), de = p === 'semana' ? dia - (d.getUTCDay() + 6) % 7 : dia - d.getUTCDate() + 1;
  return `De ${curta(de)} a ${curta(p === 'semana' ? de + 6 : Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0) / 86_400_000)}`;
}

type Pronto = Extract<Estado, { fase: 'pronto' }>;
/** Os botões de período e a lista. Ao trocar de período, a lista anterior fica à vista esmaecida até a nova chegar. */
function Quadro({ qual, estado, anterior, periodo, mudar, atualizar }: { qual: Qual; estado: Estado; anterior: Pronto | null; periodo: PeriodoDoRanking; mudar: (p: PeriodoDoRanking) => void; atualizar: () => void }) {
  // Guardado como "dia:nome" quando a pessoa entra no ranking. O nome é de uma pessoa só.
  const guardado = useGuardado('jogarena.apelido'), meu = guardado.slice(guardado.indexOf(':') + 1), dia = useSementeDoDia();
  const carregando = estado.fase === 'carregando', esmaecendo = carregando && !!anterior?.dados.lista.length, mostrando = estado.fase === 'pronto' ? estado : esmaecendo ? anterior : null;
  return (
    <div>
      <div className="filtros" role="group" aria-label="Período do ranking">
        {periodos.map(([p, nome]) => <button key={p} type="button" aria-pressed={periodo === p} onClick={() => mudar(p)}>{nome}</button>)}
      </div>
      {/* o aviso ocupa a linha das datas, para a lista não sair do lugar */}
      {dia !== null && <p className="intervalo">{esmaecendo ? 'Atualizando…' : intervalo(periodo, dia)}</p>}
      {carregando && !esmaecendo && <p className="vazio" role="status">Buscando o ranking...</p>}
      {estado.fase === 'falhou' && (
        <div role="alert">
          <p className="vazio">O ranking não carregou. Confira a internet ou tente daqui a pouco.</p>
          <button type="button" className="botao escuro" onClick={atualizar}>Tentar de novo</button>
        </div>
      )}
      <p className="so-leitor" role="status">{estado.fase === 'pronto' ? (estado.dados.lista.length ? (estado.dados.mais ? 'Ranking carregado: os primeiros de uma lista maior.' : `Ranking carregado: ${estado.dados.lista.length} ${estado.dados.lista.length === 1 ? 'resultado' : 'resultados'}.`) : 'Ranking vazio.') : esmaecendo ? 'Atualizando o ranking.' : ''}</p>
      <div aria-busy={carregando} className={esmaecendo ? 'placar-atualizando' : undefined}>
        {mostrando && (mostrando.dados.lista.length ? (
          <>
            <ol className="placar" role="list">
              {mostrando.dados.lista.map(l => <LinhaDoPlacar key={l.apelido} qual={qual} linha={l} eu={meu === l.apelido} />)}
              {mostrando.dados.eu && <LinhaDoPlacar qual={qual} linha={mostrando.dados.eu} eu fora />}
            </ol>
            {mostrando.dados.eu && <p className="falta">{quantoFalta(qual, mostrando.dados.eu.faltam)} para você passar o {mostrando.dados.eu.posicao - 1}º lugar.</p>}
            <Denunciar apelidos={mostrando.dados.lista.map(l => l.apelido).filter(a => a !== meu)} />
          </>
        ) : <Convite qual={qual} periodo={periodo} />)}
      </div>
    </div>
  );
}

/** Quem não bate a meta também pontua: ver valorNoGeral em servidor/ranking.ts. */
const REGRA = 'Bater a meta do dia vale 100 pontos. Metade da meta vale 50, e o dobro vale 200, o máximo por jogo.';

const semNinguem = (e: Estado) => e.fase === 'pronto' && !e.dados.lista.length;

/** Some por inteiro enquanto o ranking não estiver ligado; depois de aberto, trocar de período não some com ele. */
function useAberto(estado: Estado) {
  const [abriu, setAbriu] = useState(false), ligado = estado.fase === 'pronto' && estado.dados.ligado;
  if (ligado && !abriu) setAbriu(true);
  return ligado || abriu;
}

/**
 * Na página inicial: só a lista geral. Começa como uma linha, que já vem na página, e vira lista quando há gente e ela ainda está
 * abaixo da tela, para nada pular sob o dedo. Com o dia vazio, mostra a semana.
 */
export function RankingGeral() {
  const [periodo, mudar] = useState<PeriodoDoRanking>('hoje'), { estado, anterior, atualizar } = useRanking('geral', periodo);
  const [hojeVago, setHojeVago] = useState(false), [aberta, abrir] = useState(false), linha = useRef<HTMLElement>(null), titulo = useRef<HTMLHeadingElement>(null);
  const [tentou, setTentou] = useState(false), pediu = useRef(false);
  const { dia, faltam, proximo } = useDesafiosDeHoje(), primeiro = estado.fase === 'pronto' ? estado.dados.lista[0] : undefined;
  const ligado = estado.fase !== 'pronto' || estado.dados.ligado, vazio = ligado && semNinguem(estado);
  useEffect(() => { if (!aberta && vazio && periodo === 'hoje') { setHojeVago(true); mudar('semana'); } }, [aberta, vazio, periodo]);
  useEffect(() => { if (primeiro && linha.current && linha.current.getBoundingClientRect().top >= window.innerHeight) abrir(true); }, [primeiro]);
  // Quem abriu a lista ou tentou de novo pelo teclado continua de onde estava: o botão que tocou deixa de existir.
  useEffect(() => { if (aberta && pediu.current) titulo.current?.focus({ preventScroll: true }); }, [aberta]);
  useEffect(() => { if (tentou && estado.fase === 'pronto') { setTentou(false); if (document.activeElement === document.body) linha.current?.querySelector<HTMLElement>('a,button')?.focus({ preventScroll: true }); } }, [tentou, estado.fase]);
  if (!ligado && !aberta) return null;
  const vago = faltam.length ? 'O 1º lugar de hoje está vago.' : 'O 1º lugar de hoje está vago. Jogue de novo para entrar.';
  const jogar = <a {...abrirDesafio(proximo, dia)}>{faltam.length ? 'Jogar' : 'Tentar de novo'} o desafio de {proximo.nome}</a>;
  if (!aberta) return (
    <section className="ranking-vago" ref={linha} aria-labelledby="ranking-vago">
      <h2 id="ranking-vago"><Realce texto="Ranking *geral*" /></h2>
      <p>{primeiro ? <span>1º lugar {hojeVago ? 'da semana' : 'de hoje'}: <strong translate="no">{primeiro.apelido}</strong>.</span> : hojeVago ? <span>{vago}</span> : estado.fase === 'falhou' ? 'O ranking não carregou agora. Confira a internet ou tente daqui a pouco. Jogar continua funcionando.' : 'Quem está na frente hoje?'}</p>
      {primeiro ? <button type="button" className="simples" onClick={() => { pediu.current = true; abrir(true); }}>Ver os primeiros</button> : hojeVago ? jogar : (estado.fase === 'falhou' || tentou) && <button type="button" className="simples" onClick={() => { setTentou(true); atualizar(); }}>Tentar de novo</button>}
      <a href="/ranking/">Ver o ranking</a>
      {estado.fase !== 'falhou' && <p className="regra"><strong>Entrar é opcional.</strong> No fim do desafio, toque em “Entrar no ranking”.</p>}
    </section>
  );
  return (
    <section className="ranking" aria-labelledby="ranking">
      <div>
        <h2 id="ranking" ref={titulo} tabIndex={-1}><Realce texto="Ranking *geral*" /></h2>
        <p className="regra">{REGRA}</p>
        {hojeVago && <p className="regra">{vago} {jogar}</p>}
      </div>
      <Quadro qual="geral" {...{ estado, anterior, periodo, mudar, atualizar }} />
      <a className="ajuda" href="/ranking/">Ver o ranking de cada jogo</a>
    </section>
  );
}

/** Na página de cada jogo: só a lista dele. */
export function RankingDoJogo({ jogo }: { jogo: JogoPronto }) {
  const id = jogo.id as Jogo, dia = useSementeDoDia(), ancora = useRef<HTMLDivElement>(null);
  const [periodo, mudar] = useState<PeriodoDoRanking>('hoje'), { estado, anterior, atualizar } = useRanking(id, periodo), aberto = useAberto(estado);
  // Quem vem do jogo pelo "Ver o ranking" chega antes de a lista existir.
  useEffect(() => { if (aberto && window.location.hash === '#ranking') ancora.current?.scrollIntoView(); }, [aberto]);
  // A âncora existe mesmo com o ranking fechado, para o link nunca apontar para o nada.
  return (
    <div id="ranking" ref={ancora}>
      {estado.fase === 'pronto' && !estado.dados.ligado && (
        <section className="faixa" aria-labelledby="ranking-do-jogo">
          <div className="ranking"><h2 id="ranking-do-jogo">Ranking de <span className="destaque-do-titulo">{jogo.nome}</span></h2><p>O ranking está fechado por enquanto. Jogue o desafio do dia e volte depois.</p></div>
        </section>
      )}
      {aberto && (
        <section className="faixa" aria-labelledby="ranking-do-jogo">
          <div className="ranking">
            <h2 id="ranking-do-jogo">Ranking de <span className="destaque-do-titulo">{jogo.nome}</span></h2>
            <MetaDeHoje jogo={id} />
            <Quadro qual={id} {...{ estado, anterior, periodo, mudar, atualizar }} />
            <p className="sob-placar">{!semNinguem(estado) && <>Vale o desafio do dia: <a href={linkDaProva(jogo, dia)}>jogue o de hoje</a>. </>}Veja também o <a href="/ranking/">ranking geral</a>.</p>
          </div>
        </section>
      )}
    </div>
  );
}

function SairDoRanking({ aoSair }: { aoSair: () => void }) {
  const codigo = useGuardado('jogarena.jogador'), gatilho = useRef<HTMLButtonElement>(null);
  const [fase, mudar] = useState<'parado' | 'confirmar' | 'enviando' | 'falhou' | 'saiu'>('parado'), recado = useRef<HTMLParagraphElement>(null);
  // O recado do fim recebe o foco: o botão que a pessoa apertou some, e o leitor de tela lê o resultado.
  useEffect(() => { if (fase === 'falhou' || fase === 'saiu') recado.current?.focus(); }, [fase]);
  const cancelar = () => { mudar('parado'); requestAnimationFrame(() => gatilho.current?.focus()); };
  const sair = () => {
    mudar('enviando');
    fetch('/api/jogador', { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jogador: codigo }) })
      .then(r => {
        if (!r.ok) throw new Error(String(r.status));
        esquecer('jogarena.jogador', 'jogarena.apelido', 'jogarena.nome');
        mudar('saiu');
        aoSair();
      })
      .catch(() => mudar('falhou'));
  };
  return (
    <div className="sair">
      {codigo && (fase === 'confirmar' ? (
        <div className="pergunta" role="group" aria-label="Sair do ranking" aria-describedby="pergunta-sair">
          <p id="pergunta-sair">Apagar seu nome e seus pontos do ranking? Isso não tem volta.</p>
          <div className="acoes">
            <button type="button" className="botao" onClick={sair}>Sim, apagar</button>
            <button type="button" className="simples" autoFocus onClick={cancelar}>Cancelar</button>
          </div>
        </div>
      ) : <button ref={gatilho} type="button" className="botao claro" disabled={fase === 'enviando'} onClick={() => mudar('confirmar')}>Apagar meu nome e meus pontos</button>)}
      <p role="status" tabIndex={-1} ref={recado}>
        {fase === 'enviando' && 'Apagando...'}
        {fase === 'saiu' && 'Pronto. Seu nome e seus pontos saíram do ranking.'}
        {fase === 'falhou' && 'Não deu para apagar. Confira a internet e tente de novo.'}
      </p>
    </div>
  );
}

export function RankingCompleto() {
  const noAr = useProntos();
  const [periodo, escolher] = useState<PeriodoDoRanking>('hoje');
  // O período fica no endereço, para recarregar ou mandar o link sem voltar para hoje.
  // Cada troca entra no histórico, e o Voltar do navegador passa por elas antes de sair da página.
  useEffect(() => {
    const ler = () => { const p = periodos.find(([p]) => location.hash === `#${p}`)?.[0] ?? (location.hash ? null : 'hoje'); if (p) escolher(p); };
    ler();
    addEventListener('popstate', ler);
    return () => removeEventListener('popstate', ler);
  }, []);
  const mudar = (p: PeriodoDoRanking) => { if (p === periodo) return; escolher(p); history.pushState(history.state, '', `#${p}`); };
  useEffect(() => { document.title = `Ranking geral${periodo === 'hoje' ? '' : `: ${periodos.find(([p]) => p === periodo)![1].toLowerCase()}`} | Jogarena`; }, [periodo]);
  const { estado, anterior, atualizar } = useRanking('geral', periodo);
  if (estado.fase === 'pronto' && !estado.dados.ligado) return <p>O ranking ainda não abriu. Enquanto isso, jogue o desafio do dia e mande para um amigo no WhatsApp.</p>;
  return (
    <>
      <Quadro qual="geral" {...{ estado, anterior, periodo, mudar, atualizar }} />
      {estado.fase === 'pronto' && estado.dados.mais && <p>Aparecem os {estado.dados.lista.length} primeiros.</p>}
      {!semNinguem(estado) && <p><a className="botao" href="/#desafio">Ver os desafios de hoje</a></p>}
      <SairDoRanking aoSair={atualizar} />
      <h2><Realce texto="Ranking *de cada jogo*" /></h2>
      <ul className="jogos-do-ranking" role="list">{noAr.map(j => <li key={j.id}><a href={`${j.detalhes}#ranking`} translate="no">{j.nome}</a></li>)}</ul>
    </>
  );
}
