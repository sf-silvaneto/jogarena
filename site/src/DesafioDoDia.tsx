import { Par, Realce } from './Realce';
import { useEffect } from 'react';
import { cartaDoDia, cartasDeHoje, conferirRecordes, contarMes, dataDe, proximaCarta, type Jogo } from '../../jogos/comum/album';
import { abrirDesafio, useDesafiosDeHoje, useMelhorVitoria, useNoAlto } from './hoje';
import { prontos, type JogoPronto } from './jogos';
import { lerJunto } from './MetaDeHoje';
import { Balao } from './Palco';
import { Jeito } from './Selos';

/** O fim da página oferece outro jogo, diferente do que está no alto: fácil e de outro tipo. Para quem venceu todos, manda a melhor marca do dia a um amigo. */
export function ChamadaFinal() {
  const { dia, faltam, proximo } = useDesafiosDeHoje(), noAlto = useNoAlto() || proximo.id, falta = faltam.length > 0, melhor = useMelhorVitoria();
  const doAlto = faltam.find(j => j.id === noAlto) ?? prontos.find(j => j.id === noAlto), nota = (j: JogoPronto) => (j.dificuldade === 'fácil' ? 2 : 0) + (j.categoria === doAlto?.categoria ? 0 : 1);
  const outro = faltam.filter(j => j.id !== noAlto).sort((a, b) => nota(b) - nota(a))[0] ?? proximo;
  const arte = falta ? outro.id : melhor?.jogo.id ?? proximo.id; // a cena é a do jogo de que o texto fala
  return (
    <section className="faixa final com-arte" data-jogo={arte}>
      <picture>
        <source media="(max-width:40em)" srcSet={`/img/${arte}-arte-celular.webp`} />
        <img src={`/img/${arte}-arte.webp`} alt="" width={1600} height={900} loading="lazy" />
      </picture>
      <div>
        <h2>{falta ? <>Que tal jogar <span translate="no">{outro.nome}</span>?</> : 'Você venceu todos. E seus amigos?'}</h2>
        {falta && <Jeito jogo={outro} />}
        {!falta && melhor && <><p><Par nome="Sua melhor marca de hoje">{lerJunto(melhor.jogo.id as Jogo, melhor.valor)} em {melhor.jogo.nome}.</Par></p><p>Criança? Peça a um responsável para mandar o convite.</p></>}
      </div>
      {dia !== null && falta
        ? <a className="botao" {...abrirDesafio(outro, dia)}>Jogar {outro.nome}</a>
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

/** A carta que o desafio de hoje vale, ainda virada até a primeira vitória do dia, e as já ganhas hoje. */
export function CartaDoDia() {
  const { toque, dia, album, faltam } = useDesafiosDeHoje(), completo = dia !== null && !faltam.length;
  useEffect(() => { if (conferirRecordes()) window.dispatchEvent(new Event('jogarena:guardado')); }, []);
  const carta = dia === null ? null : cartaDoDia(dia), data = dia === null ? null : dataDe(dia), ganhas = dia === null ? [] : cartasDeHoje(album, dia), tem = ganhas.length > 0, proxima = dia === null ? null : proximaCarta(album, dia), doMes = data ? contarMes(album.meses[data.chave] ?? 0, data.tamanho) : 0;
  return (
    <section className="carta-do-dia" aria-labelledby="carta-do-dia">
      <div className="premio-do-dia">
        {tem ? ganhas.map(c => <img key={c.id} src={`/img/cartas/${c.id}.svg`} alt={ganhas.length > 1 ? c.nome : ''} width={200} height={200} />) : carta && <span className="carta-virada" aria-hidden="true">?</span>}
      </div>
      <div className="sobre-a-carta">
        <h2 id="carta-do-dia">{completo ? <Realce texto="Você venceu *todos!*" /> : ganhas.length > 1 ? <Realce texto={`Você ganhou *${ganhas.length} cartas* hoje`} /> : tem && carta ? <><span className="destaque-do-titulo">{carta.nome}</span> já é sua carta</> : carta ? <Realce texto="Carta *surpresa* de hoje" /> : <Realce texto="Uma *carta nova* todo dia" />}</h2>
        <p>{completo ? `${ganhas.length > 1 ? `Você ganhou ${ganhas.length} cartas hoje. ` : ''}Não sobrou desafio de hoje${toque ? ' neste aparelho' : ''}. Amanhã tem outros.` : !tem ? 'Vença um desafio até a meia-noite de Brasília, em qualquer jogo, para descobrir qual é o bicho de hoje e guardá-lo no seu álbum.' : proxima ? 'Vença outro desafio e ganhe também a carta surpresa.' : 'Amanhã tem outra.'}</p>
        <a href="/cartas/">{data && doMes > 0 ? <span>Minhas cartas <span className="junto">({doMes} de {data.tamanho})</span></span> : 'Ver os bichos do mês'}</a>
      </div>
      <Caramelo festa={completo} />
    </section>
  );
}
