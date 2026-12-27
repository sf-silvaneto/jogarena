import { Realce } from './Realce';
import { useEffect, useState } from 'react';
import type { Periodo, RespostaJogadas } from '../../servidor/jogadas';
import { prontos, type JogoPronto } from './jogos';

const periodos: [Periodo, string][] = [['hoje', 'Hoje'], ['semana', 'Semana'], ['mes', 'Mês'], ['ano', 'Ano'], ['tudo', 'Desde o começo']];
const porId = new Map<string, JogoPronto>(prontos.map(j => [j.id, j]));

/** Some por inteiro com o banco desligado, sem internet ou antes da primeira partida. */
export function MaisJogados() {
  const [dados, setDados] = useState<RespostaJogadas | null>(null);
  const [periodo, setPeriodo] = useState<Periodo>('semana');
  useEffect(() => {
    let vale = true;
    const buscar = () => {
      fetch('/api/jogadas')
        .then(async r => (r.ok ? ((await r.json()) as RespostaJogadas) : null))
        .then(d => vale && d && setDados(d), () => {});
    };
    const voltou = (e: PageTransitionEvent) => { if (e.persisted) buscar(); };
    buscar();
    window.addEventListener('pageshow', voltou);
    return () => {
      vale = false;
      window.removeEventListener('pageshow', voltou);
    };
  }, []);
  if (!dados?.ligado || !dados.periodos.tudo.length) return null;
  // Só os dez mais jogados.
  const lista = dados.periodos[periodo].flatMap(({ jogo, vezes }) => {
    const j = porId.get(jogo);
    return j ? [{ j, vezes }] : [];
  }).slice(0, 10);
  return (
    <section className="ranking mais-jogados" aria-labelledby="mais-jogados">
      <h2 id="mais-jogados"><Realce texto="Mais *jogados*" /></h2>
      <div>
        <div className="filtros" role="group" aria-label="Período">
          {periodos.map(([p, nome]) => <button key={p} type="button" aria-pressed={periodo === p} onClick={() => setPeriodo(p)}>{nome}</button>)}
        </div>
        <div aria-live="polite">
          {lista.length ? (
            <ol className="placar" role="list">
              {lista.map(({ j, vezes }, i) => (
                <li key={j.id}>
                  <span className="lugar">{i + 1}º</span>
                  <a className={j.onde.celular ? 'nome' : 'nome so-computador'} href={`${j.endereco}#direto=1`} translate="no"><span className="so-leitor">Jogar </span>{j.nome}</a>
                  {!j.onde.celular && <span className="nome so-toque"><span translate="no">{j.nome}</span><small>Só no computador</small></span>}
                  <span className="onda">{vezes.toLocaleString('pt-BR')} {vezes === 1 ? 'partida' : 'partidas'}</span>
                </li>
              ))}
            </ol>
          ) : <p className="vazio">Ninguém jogou neste período ainda. Comece você.</p>}
        </div>
      </div>
    </section>
  );
}
