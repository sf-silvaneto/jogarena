import type { ReactNode } from 'react';

/** Um grupo de botões em que só um fica escolhido: períodos, categorias, partes do avatar. O estilo é o de `.filtros`, em site.css. */
export function Filtros<T extends string | null>({ rotulo, opcoes, escolhida, escolher, classe }: {
  /** O que o leitor de tela diz do grupo. */ rotulo: string;
  opcoes: readonly (readonly [T, ReactNode])[]; escolhida: T; escolher: (opcao: T) => void; classe?: string;
}) {
  return (
    <div className={classe ? `filtros ${classe}` : 'filtros'} role="group" aria-label={rotulo}>
      {opcoes.map(([o, nome]) => <button key={o ?? ''} type="button" aria-pressed={o === escolhida} onClick={() => escolher(o)}>{nome}</button>)}
    </div>
  );
}
