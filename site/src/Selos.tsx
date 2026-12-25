import type { ReactNode } from 'react';
import type { Compatibilidade, Entrada, JogoPronto } from './jogos';

const desenhos: Record<Entrada, { nome: string; icone: ReactNode }> = {
  celular: { nome: 'Celular', icone: <><rect x="6.5" y="2.5" width="11" height="19" rx="2.5" /><path d="M10.5 18.2h3" /></> },
  computador: { nome: 'Computador', icone: <><rect x="4" y="4.5" width="16" height="11" rx="1.8" /><path d="M2 19.5h20" /></> },
  controle: { nome: 'Controle', icone: <><path d="M7.5 7h9a5 5 0 0 1 4.9 4.1l.8 4.4a2.6 2.6 0 0 1-4.6 2L15.5 15h-7l-2.1 2.500a2.6 2.6 0 0 1-4.6-2l.8-4.400A5 5 0 0 1 7.5 7z" /><path d="M8 9.500v3M6.5 11h3M16 11h.01" /></> },
};

/** Onde o jogo funciona. O texto sempre acompanha o desenho. */
export function Selos({ onde }: { onde: Compatibilidade }) {
  return (
    <ul className="selos" role="list" aria-label="Funciona em">
      {(Object.keys(desenhos) as Entrada[]).filter(e => onde[e]).map(e => (
        <li key={e}>
          <svg viewBox="0 0 24 24" aria-hidden="true">{desenhos[e].icone}</svg>
          {desenhos[e].nome}{onde[e] === 'em-teste' && ' (em teste)'}
        </li>
      ))}
    </ul>
  );
}

/** Quanto o jogo baixa na primeira visita. As barras e a palavra dizem o mesmo que o numero. */
export function Peso({ mb }: { mb: number }) {
  const nivel = mb <= 5 ? 1 : mb <= 30 ? 2 : 3;
  return (
    <p className="peso">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {[1, 2, 3].map(n => <rect key={n} className={n <= nivel ? 'cheia' : undefined} x={n * 7 - 5} y={19 - n * 5} width="5" height={n * 5 + 2} rx="1.5" />)}
      </svg>
      {`${['Leve', 'Médio', 'Pesado'][nivel - 1]}: baixa ${mb.toLocaleString('pt-BR')} MB`}
    </p>
  );
}

/** No álbum, só o que foge do comum: jogo que não abre no celular, que baixa muito ou que ainda está em teste. */
export function Avisos({ jogo: { onde, peso } }: { jogo: JogoPronto }) {
  return (
    <>
      {Object.values(onde).includes('em-teste') && <Selos onde={onde} />}
      {!onde.celular && <p className="peso so-computador"><svg viewBox="0 0 24 24" aria-hidden="true">{desenhos.computador.icone}</svg>Só no computador</p>}
      {peso > 30 && <Peso mb={peso} />}
    </>
  );
}
