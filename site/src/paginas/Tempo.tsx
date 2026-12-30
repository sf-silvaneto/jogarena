import { useState } from 'react';
import { PedirSenha, SenhaDoResponsavel, useTemSenha } from '../Senha';
import { useOutros } from '../outros-perfis';
import { useGuardado } from '../desafio';
import { Filtros } from '../Filtros';
import { Cabeca, Gavetas, Moldura, useGavetaDoEndereco } from '../Moldura';
import { Recado } from '../Recado';
import { curto, escolherLimite, opcoes, porExtenso, useFalta, useLimite, useMinutosDeHoje } from '../tempo';

/** O tanto do anel que o tempo de hoje já encheu. Sem limite, o anel fica vazio. */
const VOLTA = 2 * Math.PI * 100;
function Anel({ minutos, limite }: { minutos: number; limite: number }) {
  const cheio = limite ? Math.min(1, minutos / limite) : 0, horas = minutos >= 60;
  return (
    <div className="anel">
      <svg viewBox="0 0 240 240" aria-hidden="true"><circle cx="120" cy="120" r="100" />{cheio > 0 && <circle className="cheio" cx="120" cy="120" r="100" strokeDasharray={`${Math.max(1, cheio * VOLTA).toFixed(1)} ${VOLTA.toFixed(1)}`} transform="rotate(-90 120 120)" />}</svg>
      <p><b className={horas ? 'com-hora' : undefined}>{horas ? curto(minutos) : minutos}</b> <span>{horas ? 'hoje' : minutos === 1 ? 'minuto hoje' : 'minutos hoje'}</span></p>
    </div>
  );
}

export function Tempo() {
  useGavetaDoEndereco();
  const minutos = useMinutosDeHoje(), limite = useLimite(), falta = useFalta();
  const [aviso, setAviso] = useState(''), [pedido, setPedido] = useState<number | null>(null), temSenha = useTemSenha(), nome = useGuardado('jogarena.nome'), outros = useOutros();
  const deQuem = outros.length ? (nome ? `para ${nome}` : 'para este perfil') : 'neste navegador', escolhas = [0, ...opcoes, ...(limite && !opcoes.some(o => o === limite) ? [limite] : [])].sort((a, b) => a - b);
  function mudar(valor: number) {
    if (!escolherLimite(valor)) setAviso('Este navegador não deixou guardar o limite. Saia do modo anônimo e tente de novo.');
    else setAviso(valor ? `Pronto: limite de ${porExtenso(valor)} por dia ${deQuem}. Vale desde já e conta o que foi jogado hoje.` : `Pronto: sem limite ${deQuem}.`);
  }
  function escolher(texto: string) {
    const n = Number(texto);
    if (n === limite) return setPedido(null);
    if (temSenha) { setAviso(''); setPedido(n); } else mudar(n);
  }
  return (
    <Moldura atual="tempo">
      <main className="faixa pagina" id="conteudo" tabIndex={-1}>
        <div className="relogio">
          <Anel minutos={minutos ?? 0} limite={limite} />
          <div>
            <Cabeca titulo="Tempo de jogo" />
            <p id="falta" className="quanto-falta">
              {!falta ? 'Hoje não há limite combinado.' : falta.minutos ? `${falta.minutos === 1 ? 'Falta' : 'Faltam'} ${porExtenso(falta.minutos)} para o limite de hoje.` : 'O limite de hoje já acabou.'}
              {falta && (falta.pediu ? ' Os cinco minutos a mais de hoje já foram pedidos.' : falta.minutos ? '' : ' Dentro do jogo, ainda dá para pedir mais cinco minutos.')}
            </p>
            <h2 id="limite">Limite por dia{outros.length > 0 && nome && <> de <span translate="no">{nome}</span></>}</h2>
            <Filtros classe="limites" rotulo="Limite por dia" escolhida={String(pedido ?? limite)} escolher={escolher} opcoes={escolhas.map(o => [String(o), o ? curto(o) : 'Sem limite'] as const)} />
            {pedido !== null
              ? <PedirSenha key={pedido} para={pedido ? `mudar o limite para ${porExtenso(pedido)}` : 'tirar o limite'} cancelar={() => setPedido(null)} certo={() => { mudar(pedido); setPedido(null); }} />
              : <SenhaDoResponsavel avisar={setAviso} />}
            <Recado texto={aviso} />
          </div>
        </div>
        <ul className="fatos" role="list">
          <li><h2>O jogo avisa antes</h2><p>O aviso aparece quando faltam cinco minutos e quando falta um. Depois, o jogo para.</p></li>
          <li><h2>O resultado não se perde</h2><p>Ele vale para o recorde, a carta do dia e o ranking.</p></li>
          <li><h2>Amanhã recomeça</h2><p>A conta volta a zero à meia-noite de Brasília, pelo relógio do aparelho.</p></li>
        </ul>
        <section className="ao-lado" aria-labelledby="responsaveis">
          <h2 id="responsaveis">Para pais e responsáveis</h2>
          <Gavetas partes={[
            { titulo: 'Escolham o limite juntos', corpo: <p>Combinem no aparelho que a criança usa. Sem senha, quem abrir esta página pode mudar o limite. Com a senha do responsável, mudar o limite e criar ou remover perfil pedem por ela.</p> },
            { titulo: 'Dá para pedir mais cinco minutos', corpo: <p>Uma vez por dia e sem senha, na tela de pausa. Combinem antes se isso pode.</p> },
            { titulo: 'O que conta como tempo', corpo: <p>Só a partida andando. Pausa, abertura, resultado e o passeio pelo site ficam de fora, então o tempo de tela é maior que este número. Se o relógio do aparelho estiver errado, a conta também recomeça na hora errada.</p> },
            ...(outros.length ? [{ titulo: 'Cada perfil tem o seu tempo e o seu limite', corpo: <p>Para mudar o de outra pessoa, troque de <a href="/progresso/#perfis">perfil</a> antes. Um perfil novo começa com o limite de quem o criou.</p> }] : []),
            { titulo: 'Não é um cadeado completo', corpo: <p>Limpar os dados do navegador, abrir uma janela anônima ou jogar no perfil de outra pessoa ainda escapa do limite. Para um bloqueio de verdade ou para escolher horários, usem as ferramentas do próprio aparelho: o Family Link no Android e o Tempo de Uso no iPhone e no iPad.</p> },
            { titulo: 'Fica só neste navegador', corpo: <p>A Jogarena não recebe o tempo, o limite nem a senha. Veja também como cuidamos de <a href="/privacidade/#menores">crianças e adolescentes</a>.</p> },
          ]} />
        </section>
      </main>
    </Moldura>
  );
}
