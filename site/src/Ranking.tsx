import { useCallback, useEffect, useState } from 'react';
import { lerValor, type Jogo } from '../../jogos/album';
import type { PeriodoDoRanking, RespostaRanking } from '../../servidor/ranking';
import { Avatar } from './Avatar';
import { esquecer, linkDaProva, useGuardado, useSementeDoDia } from './desafio';
import { jogos, type JogoPronto } from './jogos';

type Estado = { fase: 'carregando' } | { fase: 'falhou' } | { fase: 'pronto'; dados: RespostaRanking };

const periodos: [PeriodoDoRanking, string, string][] = [['hoje', 'Hoje', 'hoje'], ['semana', 'Semana', 'nesta semana'], ['mes', 'Mês', 'neste mês'], ['tudo', 'Desde o começo', '']];

/** Busca um período por vez e guarda o que já veio, para trocar de lista sem esperar. */
function useRanking(periodo: PeriodoDoRanking, primeiros?: 5) {
  const [vindos, setVindos] = useState<Partial<Record<PeriodoDoRanking, Estado>>>({});
  const [vez, setVez] = useState(0);
  useEffect(() => {
    let vale = true;
    const mudar = (e: Estado) => { if (vale) setVindos(v => ({ ...v, [periodo]: e })); };
    const buscar = () => {
      fetch(`/api/ranking?periodo=${periodo}${primeiros ? `&primeiros=${primeiros}` : ''}`)
        .then(async r => {
          if (!r.ok) throw new Error(String(r.status));
          return (await r.json()) as RespostaRanking;
        })
        .then(dados => mudar({ fase: 'pronto', dados }), () => mudar({ fase: 'falhou' }));
    };
    const voltou = (e: PageTransitionEvent) => { if (e.persisted) buscar(); }; // volta do jogo pelo botão do navegador
    buscar();
    window.addEventListener('pageshow', voltou);
    return () => {
      vale = false;
      window.removeEventListener('pageshow', voltou);
    };
  }, [vez, periodo, primeiros]);
  return { estado: vindos[periodo] ?? { fase: 'carregando' } as Estado, atualizar: useCallback(() => { setVindos({}); setVez(v => v + 1); }, []) };
}

type Aba = 'geral' | Jogo;
const prontos = jogos.filter((j): j is JogoPronto => j.situacao === 'pronto');
const jogoDa = (aba: string) => prontos.find(j => j.id === aba);
/** O jogo abre a página já na lista dele: /ranking/#poeira. */
function abaDoEndereco(): Aba | null {
  const id = window.location.hash.slice(1);
  return jogoDa(id) ? (id as Jogo) : null;
}

function Lista({ dados, aba, periodo, limite }: { dados: RespostaRanking; aba: Aba; periodo: PeriodoDoRanking; limite?: number }) {
  // Guardado como "dia:nome" quando a pessoa entra no ranking. O nome é de uma pessoa só.
  const guardado = useGuardado('jogarena.apelido'), meu = guardado.slice(guardado.indexOf(':') + 1);
  const { lista } = aba === 'geral' ? dados.geral : dados.jogos[aba], quando = periodos.find(p => p[0] === periodo)?.[2];
  if (!lista.length) return <p className="vazio">{aba === 'geral' ? `Ninguém entrou no ranking ${quando && quando + ' '}ainda. Jogue um desafio do dia e abra a lista.` : `Ninguém entrou na lista de ${jogoDa(aba)?.nome} ${quando && quando + ' '}ainda. Jogue o desafio e comece você.`}</p>;
  return (
    <ol className="placar" role="list">
      {lista.slice(0, limite).map(l => {
        const eu = meu === l.apelido;
        return (
          <li key={l.apelido} className={eu ? 'eu' : undefined}>
            <span className="lugar">{l.posicao}º</span>
            <Avatar valor={l.avatar} tamanho={40} />
            <span className="nome"><span translate="no">{l.apelido}</span>{eu && ' (você)'}</span>
            <span className="onda">{aba === 'geral' ? <>{l.pontos.toLocaleString('pt-BR')} pontos<small>{l.jogos === 1 ? 'em 1 jogo' : `em ${l.jogos} jogos`}</small></> : lerValor(aba, l.pontos)}</span>
          </li>
        );
      })}
    </ol>
  );
}

function Filtros({ aba, mudar, periodo, mudarPeriodo }: { aba: Aba; mudar: (a: Aba) => void; periodo: PeriodoDoRanking; mudarPeriodo: (p: PeriodoDoRanking) => void }) {
  return (
    <>
      <div className="filtros" role="group" aria-label="Período">
        {periodos.map(([p, nome]) => <button key={p} type="button" aria-pressed={periodo === p} onClick={() => mudarPeriodo(p)}>{nome}</button>)}
      </div>
      <div className="filtros" role="group" aria-label="Ranking de">
        <button type="button" aria-pressed={aba === 'geral'} onClick={() => mudar('geral')}>Geral</button>
        {prontos.map(j => <button key={j.id} type="button" translate="no" aria-pressed={aba === j.id} onClick={() => mudar(j.id as Jogo)}>{j.nome}</button>)}
      </div>
    </>
  );
}

/** Os cinco primeiros, na página inicial. Some por inteiro enquanto o ranking não estiver ligado. */
export function RankingDeHoje() {
  const [aba, setAba] = useState<Aba>('geral'), [periodo, setPeriodo] = useState<PeriodoDoRanking>('hoje');
  const { estado } = useRanking(periodo, 5), [abriu, setAbriu] = useState(false);
  const ligado = estado.fase === 'pronto' && estado.dados.ligado;
  if (ligado && !abriu) setAbriu(true); // depois de aberto, trocar de período não some com a seção
  if (!ligado && !abriu) return null;
  return (
    <section className="ranking" aria-labelledby="ranking">
      <h2 id="ranking">Ranking</h2>
      <div>
        <Filtros aba={aba} mudar={setAba} periodo={periodo} mudarPeriodo={setPeriodo} />
        <div aria-live="polite">
          {estado.fase === 'pronto' ? <Lista dados={estado.dados} aba={aba} periodo={periodo} limite={5} /> : <p className="vazio">{estado.fase === 'falhou' ? 'A lista não carregou. Confira a internet.' : 'Buscando...'}</p>}
        </div>
      </div>
      <a className="ajuda" href={aba === 'geral' ? '/ranking/' : `/ranking/#${aba}`}>Ver o ranking completo</a>
    </section>
  );
}

function SairDoRanking({ aoSair }: { aoSair: () => void }) {
  const codigo = useGuardado('jogarena.jogador');
  const [fase, mudar] = useState<'parado' | 'enviando' | 'falhou' | 'saiu'>('parado');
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
      {codigo && <button type="button" className="botao claro" disabled={fase === 'enviando'} onClick={sair}>Apagar meu nome e meus pontos</button>}
      <p role="status">
        {fase === 'enviando' && 'Apagando...'}
        {fase === 'saiu' && 'Pronto. Seu nome e seus pontos saíram do ranking.'}
        {fase === 'falhou' && 'Não deu para apagar. Confira a internet e tente de novo.'}
      </p>
    </div>
  );
}

export function RankingCompleto() {
  const [aba, setAba] = useState<Aba>('geral'), [periodo, setPeriodo] = useState<PeriodoDoRanking>('hoje');
  const { estado, atualizar } = useRanking(periodo), dia = useSementeDoDia(), jogo = jogoDa(aba);
  useEffect(() => {
    const ler = () => { const a = abaDoEndereco(); if (a) setAba(a); };
    ler();
    window.addEventListener('hashchange', ler);
    return () => window.removeEventListener('hashchange', ler);
  }, []);
  if (estado.fase === 'pronto' && !estado.dados.ligado) return <p>O ranking ainda não abriu. Enquanto isso, jogue o desafio do dia e mande para um amigo no WhatsApp.</p>;
  const tabela = estado.fase === 'pronto' ? (aba === 'geral' ? estado.dados.geral : estado.dados.jogos[aba]) : null;
  return (
    <>
      <Filtros aba={aba} mudar={setAba} periodo={periodo} mudarPeriodo={setPeriodo} />
      {estado.fase === 'carregando' && <p role="status">Buscando o ranking...</p>}
      {estado.fase === 'falhou' && (
        <div role="alert">
          <p>O ranking não carregou. Confira a internet.</p>
          <button type="button" className="botao escuro" onClick={atualizar}>Tentar de novo</button>
        </div>
      )}
      <div aria-live="polite">
        {estado.fase === 'pronto' && <Lista dados={estado.dados} aba={aba} periodo={periodo} />}
        {tabela?.mais && <p>Aparecem os {tabela.lista.length} primeiros.</p>}
      </div>
      <p>{jogo ? <a className="botao" href={linkDaProva(jogo, dia)}>Jogar o desafio de {jogo.nome}</a> : <a className="botao" href="/#desafio">Ver os desafios de hoje</a>}</p>
      <SairDoRanking aoSair={atualizar} />
    </>
  );
}
