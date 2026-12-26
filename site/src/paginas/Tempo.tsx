import { useState } from 'react';
import { Cabeca, Moldura } from '../Moldura';
import { escolherLimite, opcoes, porExtenso, useFalta, useLimite, useMinutosDeHoje } from '../tempo';

export function Tempo() {
  const minutos = useMinutosDeHoje(), limite = useLimite(), falta = useFalta();
  const [aviso, setAviso] = useState('');
  function mudar(valor: number) {
    if (!escolherLimite(valor)) setAviso('Este navegador não deixou guardar o limite. Saia do modo anônimo e tente de novo.');
    else setAviso(valor ? `Pronto: limite de ${porExtenso(valor)} por dia neste navegador.` : 'Pronto: sem limite neste navegador.');
  }
  return (
    <Moldura atual="tempo">
      <main className="faixa pagina" id="conteudo" tabIndex={-1}>
        <Cabeca titulo="Tempo de jogo" texto="Veja quanto você jogou hoje e, se quiser, combine um limite. Vale para os jogos da Jogarena neste navegador." arte={<img src="/img/cartas/preguica.svg" alt="" width={200} height={200} />} />
        <div className="texto agora">
        <p className="tempo-hoje">{minutos === null ? 'Hoje' : minutos < 1 ? 'Hoje: menos de 1 minuto' : `Hoje: ${porExtenso(minutos)}`}</p>
        {falta && (
          <p id="falta">
            {falta.minutos ? `${falta.minutos === 1 ? 'Falta' : 'Faltam'} ${porExtenso(falta.minutos)} para o limite de hoje.` : 'O limite de hoje já acabou.'}
            {falta.pediu ? ' Os cinco minutos a mais de hoje já foram pedidos.' : falta.minutos ? '' : ' Dentro do jogo, ainda dá para pedir mais cinco minutos.'}
          </p>
        )}
        <div className="limite">
          <label htmlFor="limite">Limite por dia</label>
          <select id="limite" value={limite} onChange={e => mudar(Number(e.target.value))}>
            <option value={0}>Sem limite</option>
            {limite > 0 && !opcoes.some(o => o === limite) && <option value={limite}>{porExtenso(limite)}</option>}
            {opcoes.map(o => <option key={o} value={o}>{porExtenso(o)}</option>)}
          </select>
        </div>
        <p role="status">{aviso}</p>
        </div>

        <div className="dupla">
        <div className="texto">
        <h2>Quando o limite acaba</h2>
        <ul>
          <li>O jogo avisa quando faltam cinco minutos e quando falta um. Depois, ele para. Dá para pedir mais cinco minutos, uma vez por dia, ou encerrar a partida.</li>
          <li>O resultado da partida não se perde.</li>
          <li>Você volta a jogar no dia seguinte. A conta recomeça à meia-noite de Brasília.</li>
          <li>Só conta a partida andando. Pausa, abertura e resultado ficam de fora.</li>
        </ul>
        </div>

        <div className="texto">
        <h2 id="responsaveis">Para pais e responsáveis</h2>
        <p>Escolham o limite junto com a criança, no aparelho que ela usa. É um combinado, não um cadeado: quem mexer nesta página ou limpar os dados do navegador consegue mudar.</p>
        <p>Para um bloqueio com senha, usem as ferramentas do próprio aparelho: o Family Link no Android e o Tempo de Uso no iPhone e no iPad.</p>
        <p>O tempo e o limite ficam só neste navegador. A Jogarena não recebe esses dados. Veja também como cuidamos de <a href="/privacidade/#menores">crianças e adolescentes</a>.</p>
        </div>
        </div>
      </main>
    </Moldura>
  );
}
