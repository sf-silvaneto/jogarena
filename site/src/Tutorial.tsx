import type { ReactNode } from 'react';
import tutoriais from '../../jogos/tutoriais.json';

const modos = [['toque', 'Celular'], ['teclado', 'Computador'], ['controle', 'Controle']] as const;

/** Resumo, passo a passo e comandos. O texto é o mesmo que aparece dentro do jogo. */
export function Tutorial({ jogo, children }: { jogo: keyof typeof tutoriais; children?: ReactNode }) {
  const { resumo, passos } = tutoriais[jogo], comandos: Partial<Record<(typeof modos)[number][0], string[][]>> = tutoriais[jogo].comandos;
  return (
    <>
      <section className="faixa comandos" id="como-jogar">
        <h2>O jogo em resumo</h2>
        <p className="intro">{resumo}</p>
        <h2>Como jogar</h2>
        <ol className="passos" role="list">
          {passos.map(([titulo, texto]) => <li key={titulo}><h3>{titulo}</h3><p>{texto}</p></li>)}
        </ol>
      </section>
      <section className="faixa comandos">
        <h2>Comandos</h2>
        <div className="modos">
          {modos.map(([m, nome]) => comandos[m] && (
            <div key={m}>
              <h3>{nome}</h3>
              <dl>{comandos[m].map(([tecla, acao]) => <div key={tecla}><dt>{tecla}</dt><dd>{acao}</dd></div>)}</dl>
              {m === 'controle' && <p className="nota">Em teste. Se o jogo não responder, aperte qualquer botão do controle para o navegador reconhecê-lo.</p>}
            </div>
          ))}
          {children}
        </div>
      </section>
    </>
  );
}
