import { Realce } from './Realce';
import type { ReactNode } from 'react';
import tutoriais from '../../jogos/tutoriais.json';

const modos = [['toque', 'Celular ou tablet'], ['teclado', 'Computador'], ['controle', 'Controle de videogame']] as const;

/** Resumo, passo a passo e comandos. O texto é o mesmo que aparece dentro do jogo. */
export function Tutorial({ jogo, children }: { jogo: keyof typeof tutoriais; children?: ReactNode }) {
  const { resumo, passos } = tutoriais[jogo], comandos: Partial<Record<(typeof modos)[number][0], string[][]>> = tutoriais[jogo].comandos;
  return (
    <>
      <section className="faixa comandos" id="como-jogar">
        <h2><Realce texto="O jogo *em resumo*" /></h2>
        <p className="intro">{resumo}</p>
        <h2><Realce texto="Como *jogar*" /></h2>
        <ol className="passos" role="list">
          {passos.map(([titulo, texto]) => <li key={titulo}><h3>{titulo}</h3><p>{texto}</p></li>)}
        </ol>
      </section>
      <section className="faixa comandos" id="comandos">
        <h2><Realce texto="*Comandos*" /></h2>
        <div className="modos">
          {modos.map(([m, nome]) => comandos[m] && (
            <div key={m}>
              <h3>{nome}</h3>
              <dl>{comandos[m].map(([tecla, acao]) => <div key={tecla}><dt>{tecla}</dt><dd>{acao}</dd></div>)}</dl>
              {m === 'controle' && <p className="nota">Se o jogo não responder, aperte qualquer botão do controle para o navegador reconhecê-lo.</p>}
            </div>
          ))}
          {children}
        </div>
        <ul className="lembretes">
          <li><strong>Menu de pausa:</strong> é nele que você recomeça, encerra, volta ao site e ajusta o som. No controle, o direcional escolhe e o A ou ✕ confirma.</li>
          <li><strong>Pausa sozinho:</strong> se você trocar de aba, bloquear a tela ou se o controle desligar.</li>
          <li><strong>Sem som também dá:</strong> o que importa aparece na tela.</li>
          {comandos.toque && <li><strong>No celular:</strong> funciona em pé ou deitado. Deitado, você vê mais.</li>}
          <li><strong>O teclado não respondeu?</strong> Clique uma vez no jogo.</li>
        </ul>
      </section>
    </>
  );
}
