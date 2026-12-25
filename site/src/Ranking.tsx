import { useCallback, useEffect, useState } from 'react';
import { lerValor, type Jogo } from '../../jogos/album';
import type { RespostaRanking } from '../../servidor/ranking';
import { Avatar } from './Avatar';
import { esquecer, linkDaProva, useGuardado, useSementeDoDia } from './desafio';
import { jogos, type JogoPronto } from './jogos';

type Estado = { fase: 'carregando' } | { fase: 'falhou' } | { fase: 'pronto'; dados: RespostaRanking };

function useRanking() {
  const [estado, mudar] = useState<Estado>({ fase: 'carregando' });
  const [vez, setVez] = useState(0);
  useEffect(() => {
    let vale = true;
    const buscar = () => {
      fetch('/api/ranking')
        .then(async r => {
          if (!r.ok) throw new Error(String(r.status));
          return (await r.json()) as RespostaRanking;
        })
        .then(dados => vale && mudar({ fase: 'pronto', dados }), () => vale && mudar({ fase: 'falhou' }));
    };
    const voltou = (e: PageTransitionEvent) => { if (e.persisted) buscar(); }; // volta do jogo pelo botão do navegador
    buscar();
    window.addEventListener('pageshow', voltou);
    return () => {
      vale = false;
      window.removeEventListener('pageshow', voltou);
    };
  }, [vez]);
  return { estado, atualizar: useCallback(() => setVez(v => v + 1), []) };
}

type Aba = 'geral' | Jogo;
const prontos = jogos.filter((j): j is JogoPronto => j.situacao === 'pronto');
const jogoDa = (aba: string) => prontos.find(j => j.id === aba);
/** O jogo abre a página já na lista dele: /ranking/#poeira. */
function abaDoEndereco(): Aba | null {
  const id = window.location.hash.slice(1);
  return jogoDa(id) ? (id as Jogo) : null;
}

function Lista({ dados, aba, limite }: { dados: RespostaRanking; aba: Aba; limite?: number }) {
  // Guardado como "dia:nome" quando a pessoa entra no ranking.
  const meu = useGuardado('jogarena.apelido');
  const { lista } = aba === 'geral' ? dados.geral : dados.jogos[aba];
  if (!lista.length) return <p className="vazio">{aba === 'geral' ? 'Ninguém entrou no ranking hoje ainda. Jogue um desafio e abra a lista.' : `Ninguém entrou hoje na lista de ${jogoDa(aba)?.nome} ainda. Jogue o desafio e comece você.`}</p>;
  return (
    <ol className="placar" role="list">
      {lista.slice(0, limite).map(l => {
        const eu = meu === `${dados.dia}:${l.apelido}`;
        return (
          <li key={l.apelido} className={eu ? 'eu' : undefined}>
            <span className="lugar">{l.posicao}º</span>
            <Avatar valor={l.avatar} tamanho={40} />
            <span className="nome"><span translate="no">{l.apelido}</span>{eu && ' (você)'}</span>
            <span className="onda">{aba === 'geral' ? <>{l.pontos} pontos<small>{l.jogos === 1 ? 'em 1 jogo' : `em ${l.jogos} jogos`}</small></> : lerValor(aba, l.pontos)}</span>
          </li>
        );
      })}
    </ol>
  );
}

function Abas({ aba, mudar }: { aba: Aba; mudar: (a: Aba) => void }) {
  return (
    <div className="filtros" role="group" aria-label="Ranking de">
      <button type="button" aria-pressed={aba === 'geral'} onClick={() => mudar('geral')}>Geral</button>
      {prontos.map(j => <button key={j.id} type="button" translate="no" aria-pressed={aba === j.id} onClick={() => mudar(j.id as Jogo)}>{j.nome}</button>)}
    </div>
  );
}

/** Os cinco primeiros, na página inicial. Some por inteiro enquanto o ranking não estiver ligado. */
export function RankingDeHoje() {
  const { estado } = useRanking();
  const [aba, setAba] = useState<Aba>('geral');
  if (estado.fase !== 'pronto' || !estado.dados.ligado) return null;
  return (
    <section className="ranking" aria-labelledby="ranking">
      <h2 id="ranking">Ranking de hoje</h2>
      <div>
        <Abas aba={aba} mudar={setAba} />
        <div aria-live="polite"><Lista dados={estado.dados} aba={aba} limite={5} /></div>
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
  const { estado, atualizar } = useRanking();
  const dia = useSementeDoDia();
  const [aba, setAba] = useState<Aba>('geral');
  useEffect(() => {
    const ler = () => { const a = abaDoEndereco(); if (a) setAba(a); };
    ler();
    window.addEventListener('hashchange', ler);
    return () => window.removeEventListener('hashchange', ler);
  }, []);
  if (estado.fase === 'carregando') return <p role="status">Buscando o ranking...</p>;
  if (estado.fase === 'falhou') {
    return (
      <div role="alert">
        <p>O ranking não carregou. Confira a internet.</p>
        <button type="button" className="botao escuro" onClick={atualizar}>Tentar de novo</button>
      </div>
    );
  }
  if (!estado.dados.ligado) return <p>O ranking ainda não abriu. Enquanto isso, jogue o desafio do dia e mande para um amigo no WhatsApp.</p>;
  const { dados } = estado, tabela = aba === 'geral' ? dados.geral : dados.jogos[aba], jogo = jogoDa(aba);
  return (
    <>
      <Abas aba={aba} mudar={setAba} />
      <div aria-live="polite">
        <Lista dados={dados} aba={aba} />
        {tabela.total > tabela.lista.length && <p>Aparecem os {tabela.lista.length} primeiros de {tabela.total}.</p>}
      </div>
      <p>{jogo ? <a className="botao" href={linkDaProva(jogo, dia)}>Jogar o desafio de {jogo.nome}</a> : <a className="botao" href="/#desafio">Ver os desafios de hoje</a>}</p>
      <SairDoRanking aoSair={atualizar} />
    </>
  );
}
