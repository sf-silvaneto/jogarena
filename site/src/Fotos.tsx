// A foto grande da página do jogo e as miniaturas que trocam ela.
import { useState } from 'react';
import { tamanhosDaArte, type JogoPronto } from './jogos';

export interface Cena { arquivo: string; nome: string; alt: string }

/** A arte do jogo e as cenas dele. As miniaturas (`-mini.webp`) saem de ferramentas/imagens/miniaturas.mjs. */
export function Fotos({ jogo, cenas }: { jogo: JogoPronto; cenas: readonly Cena[] }) {
  const [qual, mudar] = useState(0), arte = `${jogo.id}-arte`, fotos = [{ arquivo: arte, nome: 'O jogo', alt: '' }, ...cenas], { arquivo, alt } = fotos[qual]!;
  return (
    <div className="fotos-do-jogo">
      {qual === 0
        ? <img className="foto-grande" src={`/img/${arte}.webp`} srcSet={tamanhosDaArte(`/img/${arte}`)} sizes="(min-width:62em) 56vw, 100vw" alt="" width={1600} height={900} fetchPriority="high" />
        : <img key={arquivo} className="foto-grande" src={`/img/${arquivo}.webp`} alt={alt} width={960} height={640} />}
      {cenas.length > 0 && (
        <div className="miniaturas" role="group" aria-label="Fotos do jogo">
          {fotos.map((f, n) => (
            <button key={f.arquivo} type="button" aria-pressed={n === qual} onClick={() => mudar(n)}>
              <img src={`/img/${f.arquivo}-mini.webp`} alt="" width={320} height={213} />
              <span>{f.nome}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
