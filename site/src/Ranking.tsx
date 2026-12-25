import { useCallback, useEffect, useState } from 'react';
import type { RespostaRanking } from '../../servidor/ranking';
import { Avatar } from './Avatar';
import { esquecer, useGuardado } from './desafio';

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

function Lista({ dados, limite }: { dados: RespostaRanking; limite?: number }) {
  // Guardado como "dia:nome" quando a pessoa entra no ranking.
  const meu = useGuardado('jogarena.apelido');
  if (!dados.lista.length) return <p className="vazio">Ninguém entrou no ranking hoje ainda. Jogue o desafio e abra a lista.</p>;
  return (
    <ol className="placar" role="list">
      {dados.lista.slice(0, limite).map(l => {
        const eu = meu === `${dados.dia}:${l.apelido}`;
        return (
          <li key={l.apelido} className={eu ? 'eu' : undefined}>
            <span className="lugar">{l.posicao}º</span>
            <Avatar valor={l.avatar} tamanho={40} />
            <span className="nome"><span translate="no">{l.apelido}</span>{eu && ' (você)'}</span>
            <span className="onda">onda {l.onda}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** Os cinco primeiros, na página inicial. Some por inteiro enquanto o ranking não estiver ligado. */
export function RankingDeHoje() {
  const { estado } = useRanking();
  if (estado.fase !== 'pronto' || !estado.dados.ligado) return null;
  return (
    <section className="ranking" aria-labelledby="ranking">
      <h2 id="ranking">Ranking de hoje do Brasa</h2>
      <Lista dados={estado.dados} limite={5} />
      <a className="ajuda" href="/ranking/">Ver o ranking completo</a>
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
  const { dados } = estado;
  return (
    <>
      <Lista dados={dados} />
      {dados.total > dados.lista.length && <p>Aparecem os {dados.lista.length} primeiros de {dados.total}.</p>}
      <SairDoRanking aoSair={atualizar} />
    </>
  );
}
