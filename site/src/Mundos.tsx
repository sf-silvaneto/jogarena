// A ilha e a vida de pescador vão na conta e no código. Esta parte só aparece quando há duas e a pessoa precisa escolher qual fica.
import { useState } from 'react';
import { MUNDOS, type Mundo } from '../../jogos/comum/mundos';
import { ilha as jogoDaIlha, pesca as jogoDaPesca } from './jogos';
import { daqui, decidir, useDuvidas } from './mundos-na-conta';
import { Realce } from './Realce';
import { Recado } from './Recado';

const NOMES: Record<Mundo, string> = { 'vida-na-ilha': jogoDaIlha.nome, 'pesca-em-alto-mar': jogoDaPesca.nome };
export function Mundos() {
  const duvidas = useDuvidas(), [recado, setRecado] = useState(''), [falhou, setFalhou] = useState(false), [ocupado, setOcupado] = useState(false);
  async function escolher(m: Mundo, ficaADaqui: boolean) {
    setOcupado(true);
    const nome = (ficaADaqui ? daqui(m) : duvidas[m]?.chegou)?.nome ?? '', ok = await decidir(m, ficaADaqui);
    setOcupado(false); setFalhou(!ok); setRecado(ok ? `Pronto! Ficou ${nome}.` : 'Não deu para trocar agora, então nada mudou. Tente de novo.');
  }
  if (!recado && !MUNDOS.some(m => duvidas[m])) return null;
  return (
    <section className="quadro inteiro" aria-labelledby="mundos">
      <h2 id="mundos"><Realce texto="Sua ilha *e sua pescaria*" /></h2>
      {MUNDOS.map(m => { const d = duvidas[m], a = d && daqui(m); return d && a && (
        <div key={m} className="pergunta" role="group" aria-label={`Qual fica, em ${NOMES[m]}`}>
          <p><strong>Há duas em {NOMES[m]}, e só uma pode ficar.</strong> Neste aparelho está {a.nome}. {d.versao === null ? 'No código veio' : 'Na conta está'} {d.chegou.nome}. A outra sai daqui e não volta.</p>
          <div className="acoes">
            <button type="button" className="botao" disabled={ocupado} onClick={() => void escolher(m, true)}>Ficar com a deste aparelho</button>
            <button type="button" className="botao" disabled={ocupado} onClick={() => void escolher(m, false)}>Ficar com a {d.versao === null ? 'do código' : 'da conta'}</button>
          </div>
        </div>
      ); })}
      <Recado texto={recado} tom={falhou ? 'erro' : 'certo'} />
    </section>
  );
}
