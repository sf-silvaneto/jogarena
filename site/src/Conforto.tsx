import { Realce } from './Realce';
import { useState, useSyncExternalStore } from 'react';
import { escolherMovimento, menosMovimento } from '../../jogos/comum/conforto';
import { comecaMudo } from '../../jogos/comum/som-geral';
import { assinar } from './desafio';
import { Recado } from './Recado';
import type { JogoPronto } from './jogos';

/** O que o jogo tem de luz, movimento e som, antes de a pessoa abrir. Os ajustes ficam em Meu progresso. */
export const AvisoDeConforto = ({ jogo }: { jogo: JogoPronto }) => <p className="aviso-de-conforto">{jogo.sentidos} <a href="/progresso/#conforto">Ajustar antes de jogar</a></p>;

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
