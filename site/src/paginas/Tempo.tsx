import { Realce } from '../Realce';
import { useState } from 'react';
import { Cabeca, Moldura } from '../Moldura';
import { Recado } from '../Recado';
import { escolherLimite, opcoes, porExtenso, useFalta, useLimite, useMinutosDeHoje } from '../tempo';

export function Tempo() {
  const minutos = useMinutosDeHoje(), limite = useLimite(), falta = useFalta();
  const [aviso, setAviso] = useState('');
  function mudar(valor: number) {
    if (!escolherLimite(valor)) setAviso('Este navegador não deixou guardar o limite. Saia do modo anônimo e tente de novo.');
    else setAviso(valor ? `Pronto: limite de ${porExtenso(valor)} por dia neste navegador. Vale desde já e conta o que foi jogado hoje.` : 'Pronto: sem limite neste navegador.');
  }
  return (
    <Moldura atual="tempo">
      <main className="faixa pagina" id="conteudo" tabIndex={-1}>
        <Cabeca titulo="Tempo de jogo" texto="Veja quanto você jogou hoje e, se quiser, combine um limite. Vale para os jogos da Jogarena neste navegador." arte={<img src="/img/cartas/preguica.svg" alt="" width={200} height={200} />} />
        <div className="texto agora">
        <p className="tempo-hoje">{minutos === null ? 'Hoje' : <>Hoje: <strong>{minutos < 1 ? 'menos de 1 minuto' : porExtenso(minutos)}</strong></>}</p>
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
        <Recado texto={aviso} />
        </div>

        <div className="dupla">
        <div className="texto">
        <h2><Realce texto="Quando *o limite acaba*" /></h2>
        <ul>
          <li><strong>O jogo avisa antes.</strong> O aviso aparece na tela quando faltam cinco minutos e quando falta um. Depois, o jogo para.</li>
          <li><strong>Dá para pedir mais cinco minutos,</strong> uma vez por dia e sem senha, na tela de pausa. Combinem antes se isso pode.</li>
          <li><strong>O resultado não se perde.</strong> Ele vale para o recorde, a carta do dia e o ranking.</li>
          <li><strong>Amanhã tem mais.</strong> A conta recomeça à meia-noite de Brasília, pelo relógio do aparelho. Se ele estiver errado, a conta também recomeça na hora errada.</li>
          <li><strong>O tempo é um só por navegador,</strong> mesmo para quem usa <a href="/progresso/#perfis">perfis</a> separados.</li>
          <li><strong>Só conta a partida andando.</strong> Pausa, abertura, resultado e o passeio pelo site ficam de fora, então o tempo de tela é maior que este número.</li>
        </ul>
        </div>

        <div className="texto">
        <h2 id="responsaveis"><Realce texto="Para *pais e responsáveis*" /></h2>
        <p><strong>Escolham o limite junto com a criança,</strong> no aparelho que ela usa. É um combinado, não um cadeado: quem mexer nesta página, limpar os dados do navegador ou abrir uma janela anônima escapa dele.</p>
        <p><strong>Para um bloqueio com senha</strong> ou para escolher horários, usem as ferramentas do próprio aparelho: o Family Link no Android e o Tempo de Uso no iPhone e no iPad.</p>
        <p><strong>O tempo e o limite ficam só neste navegador.</strong> A Jogarena não recebe esses dados. Veja também como cuidamos de <a href="/privacidade/#menores">crianças e adolescentes</a>.</p>
        </div>
        </div>
      </main>
    </Moldura>
  );
}
