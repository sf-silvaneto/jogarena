import { Par, Realce } from './Realce';
import { useEffect } from 'react';
import { cartaDoDia, cartasDeHoje, conferirRecordes, contarMes, dataDe, proximaCarta, type Jogo } from '../../jogos/comum/album';
import { abrirDesafio, useDesafiosDeHoje, useMelhorVitoria, useNoAlto } from './hoje';
import { lerJunto } from './MetaDeHoje';
import { Balao } from './Palco';

/** O fim da página abre o próximo desafio; para quem venceu todos, manda a melhor marca do dia a um amigo. */
export function ChamadaFinal() {
  const { dia, faltam, proximo: primeiro } = useDesafiosDeHoje(), noAlto = useNoAlto(), proximo = faltam.find(j => j.id === noAlto) ?? primeiro, falta = faltam.length > 0, melhor = useMelhorVitoria();
  const arte = falta ? proximo.id : melhor?.jogo.id ?? proximo.id; // a cena é a do jogo de que o texto fala
  return (
    <section className="faixa final com-arte" data-jogo={arte}>
      <img src={`/img/${arte}-arte.webp`} alt="" width={1600} height={900} loading="lazy" />
      <div>
        <h2>{falta ? <>Topa o desafio de <span translate="no">{proximo.nome}</span> hoje?</> : 'Você venceu todos. E seus amigos?'}</h2>
        {!falta && melhor && <p><Par nome="Sua melhor marca de hoje">{lerJunto(melhor.jogo.id as Jogo, melhor.valor)} em {melhor.jogo.nome}.</Par></p>}
      </div>
      {dia !== null && falta
        ? <a className="botao" {...abrirDesafio(proximo, dia)}>Jogar o desafio de {proximo.nome}</a>
        : melhor && !falta
          ? <a className="botao desafiar" href={melhor.convite} target="_blank" rel="noopener"><Balao />Desafiar no WhatsApp<span className="so-leitor"> em {melhor.jogo.nome}</span></a>
          : <a className="botao" href="#desafio">{falta ? 'Escolher um desafio' : 'Ver os desafios de hoje'}</a>}
    </section>
  );
}

/** O caramelo põe chapéu de festa quando a pessoa vence tudo. */
function Caramelo({ festa }: { festa: boolean }) {
  return (
    <div className="caramelo">
      <img src="/img/caramelo.svg" alt="" width={220} height={226} />
      {festa && <svg className="chapeu" viewBox="0 0 220 226" aria-hidden="true"><g transform="translate(116 56) rotate(-6) scale(.78)"><path fill="#fff" stroke="#fff" strokeWidth="14" strokeLinejoin="round" d="M-30 10L0-62 30 10Q0 20-30 10z" /><path fill="#5cc0ee" d="M-30 10L0-62 30 10Q0 20-30 10z" /><path fill="#ffc933" d="M-22-8l34-24 5 12-43 28zM-10-37l13-9 5 12-23 15z" /><circle cy="-62" r="10" fill="#d41f4c" /></g></svg>}
    </div>
  );
}

const PROXIMOS = [1, 2, 3, 4, 5];
/** A carta que o desafio de hoje vale, as já ganhas hoje e os bichos dos próximos dias. */
export function CartaDoDia() {
  const { toque, dia, album, faltam } = useDesafiosDeHoje(), completo = dia !== null && !faltam.length;
  useEffect(() => { if (conferirRecordes()) window.dispatchEvent(new Event('jogarena:guardado')); }, []);
  const carta = dia === null ? null : cartaDoDia(dia), data = dia === null ? null : dataDe(dia), ganhas = dia === null ? [] : cartasDeHoje(album, dia), tem = ganhas.length > 0, proxima = dia === null ? null : proximaCarta(album, dia), doMes = data ? contarMes(album.meses[data.chave] ?? 0, data.tamanho) : 0;
  return (
    <section className="carta-do-dia" aria-labelledby="carta-do-dia">
      <div className="premio-do-dia">
        {(tem ? ganhas : carta ? [carta] : []).map(c => <img key={c.id} src={`/img/cartas/${c.id}.svg`} alt={ganhas.length > 1 ? c.nome : ''} width={200} height={200} />)}
      </div>
      <div className="sobre-a-carta">
        <h2 id="carta-do-dia">{completo ? 'Você venceu todos!' : ganhas.length > 1 ? `Você ganhou ${ganhas.length} cartas hoje` : tem && carta ? <><span className="destaque-do-titulo">{carta.nome}</span> já é sua carta</> : carta ? <>Carta de hoje: <span className="destaque-do-titulo">{carta.nome}</span></> : 'Uma carta nova todo dia'}</h2>
        <p>{completo ? `${ganhas.length > 1 ? `Você ganhou ${ganhas.length} cartas hoje. ` : ''}Não sobrou desafio de hoje${toque ? ' neste aparelho' : ''}. Amanhã tem outros.` : !tem ? 'Vença um desafio até a meia-noite de Brasília, em qualquer jogo, para guardar este bicho no seu álbum.' : proxima ? <>Vença outro desafio e ganhe também a carta <strong>{proxima.nome}</strong>.</> : 'Amanhã tem outra.'}</p>
        <a href="/cartas/">{data && doMes > 0 ? <span>Minhas cartas <span className="junto">({doMes} de {data.tamanho})</span></span> : 'Ver os bichos do mês'}</a>
      </div>
      <Caramelo festa={completo} />
      <div className="proximos">
        <h3><Realce texto="Os próximos *bichos*" /></h3>
        <ul role="list">{PROXIMOS.map(n => { const c = dia === null ? null : cartaDoDia(dia + n); return <li key={n}>{c && <><img src={`/img/cartas/${c.id}.svg`} alt="" width={200} height={200} loading="lazy" /><span>{c.nome}</span></>}</li>; })}</ul>
      </div>
    </section>
  );
}
