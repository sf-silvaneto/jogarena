import { Realce } from './Realce';
import type { ReactNode } from 'react';
import type { Compatibilidade, Entrada, JogoPronto } from './jogos';

const desenhos: Record<Entrada, { nome: string; icone: ReactNode }> = {
  celular: { nome: 'Celular', icone: <><rect x="6.5" y="2.5" width="11" height="19" rx="2.5" /><path d="M10.5 18.2h3" /></> },
  computador: { nome: 'Computador', icone: <><rect x="4" y="4.5" width="16" height="11" rx="1.8" /><path d="M2 19.5h20" /></> },
  controle: { nome: 'Controle', icone: <><path d="M7.5 7h9a5 5 0 0 1 4.9 4.1l.8 4.4a2.6 2.6 0 0 1-4.6 2L15.5 15h-7l-2.1 2.5a2.6 2.6 0 0 1-4.6-2l.8-4.400A5 5 0 0 1 7.5 7z" /><path d="M8 9.5v3M6.5 11h3M16 11h.01" /></> },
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

/** O mesmo em poucas palavras, para a miniatura da escolha. O controle fica na página do jogo. */
export const lerAparelhos = (onde: Compatibilidade) => (onde.celular ? (onde.computador ? 'Celular e computador' : 'Só no celular') : 'Só no computador');

/** Quanto o jogo baixa na primeira visita. Só na página do jogo. */
export function Peso({ mb }: { mb: number }) {
  return (
    <p className="peso">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5v11M7.5 10l4.5 4.5 4.5-4.5M4 16.5V20h16v-3.5" /></svg>
      {mb < 1 ? 'Baixa menos de 1 MB' : `Baixa cerca de ${mb.toLocaleString('pt-BR')} MB na primeira vez`}
    </p>
  );
}

/** O que os pais precisam saber do conteúdo. Fica na página do jogo. */
export const ParaPais = ({ jogo }: { jogo: JogoPronto }) => (
  <section className="faixa para-pais" aria-labelledby="para-pais">
    <h2 id="para-pais"><Realce texto="Para *pais e responsáveis*" /></h2>
    <p>{jogo.paraPais} Não há chat, compra nem propaganda. Combinem um <a href="/tempo/">limite de tempo</a>.</p>
  </section>
);

/** No álbum, só o que foge do comum: jogo que não abre no celular ou que ainda está em teste. */
export function Avisos({ jogo: { onde } }: { jogo: JogoPronto }) {
  return (
    <>
      {Object.values(onde).includes('em-teste') && <Selos onde={onde} />}
      {!onde.celular && <p className="peso so-computador"><svg viewBox="0 0 24 24" aria-hidden="true">{desenhos.computador.icone}</svg>Só no computador. O primeiro carregamento é grande</p>}
    </>
  );
}
