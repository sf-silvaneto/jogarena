import { Realce } from './Realce';
import { useState, useSyncExternalStore } from 'react';
import { escolherMovimento, menosMovimento } from '../../jogos/comum/conforto';
import { comecaMudo } from '../../jogos/comum/som-geral';
import { assinar } from './desafio';
import { Recado } from './Recado';
import type { JogoPronto } from './jogos';

/** Antes de jogar: o que o jogo tem de luz, movimento e som, com o ajuste em Meu progresso, e o caminho dos pais. */
export const AntesDeJogar = ({ jogo }: { jogo: JogoPronto }) => (
  <div className="antes-de-jogar">
    <a className="aviso-de-conforto" href="/progresso/#conforto">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h7m5 0h4M4 17h4m5 0h7" /><circle cx="13.500" cy="7" r="2.500" /><circle cx="10.500" cy="17" r="2.500" /></svg>
      <span><strong>Ajustar movimento e som</strong> <small>{jogo.sentidos}</small></span>
    </a>
    <a className="ir-aos-pais" href="#para-pais">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7.500 2.800v5.400c0 4.600-3 8-7.500 9.800-4.500-1.800-7.500-5.200-7.500-9.800V5.800z" /><path d="M8.800 12l2.300 2.300 4.200-4.500" /></svg>
      <span><strong>Para pais e responsáveis</strong> <small>Sem chat, compra nem propaganda.</small></span>
    </a>
  </div>
);

const avisar = () => window.dispatchEvent(new Event('jogarena:guardado'));

/** Duas chaves que valem para todos os jogos. */
export function Conforto() {
  const calmo = useSyncExternalStore(assinar, menosMovimento, () => false), mudo = useSyncExternalStore(assinar, comecaMudo, () => false), [recado, setRecado] = useState('');
  const falhou = 'Este navegador não deixou guardar. Saia do modo anônimo e tente de novo.';
  function movimento() {
    const ok = escolherMovimento(!calmo);
    if (ok) document.documentElement.toggleAttribute('data-calmo', !calmo);
    setRecado(!ok ? falhou : calmo ? 'Os jogos voltam ao movimento normal.' : 'Pronto: menos movimento e luzes em todos os jogos.');
    avisar();
  }
  function som() {
    let ok = true;
    try { localStorage.setItem('jogarena.mudo', mudo ? '0' : '1'); } catch { ok = false; }
    setRecado(!ok ? falhou : mudo ? 'Os jogos começam com som.' : 'Pronto: os jogos começam sem som.');
    avisar();
  }
  return (
    <section className="cartao" aria-labelledby="conforto">
      <h2 id="conforto"><Realce texto="Luzes, movimento *e som*" /></h2>
      <p>Vale para todos os jogos neste navegador. Dentro de cada um, dá para mudar no menu de pausa.</p>
      <button type="button" className="chave" aria-pressed={calmo} onClick={movimento}><span>Menos movimento e luzes<small>Tira o balanço da câmera, os relâmpagos e os clarões fortes</small></span></button>
      <button type="button" className="chave" aria-pressed={mudo} onClick={som}><span>Começar sem som<small>A tecla M ou o menu de pausa ligam de novo</small></span></button>
      <Recado texto={recado} />
    </section>
  );
}
