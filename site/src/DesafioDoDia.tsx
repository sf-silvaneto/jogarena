import { useEffect } from 'react';
import { cartaDoDia, cartasDeHoje, conferirRecordes, contarMes, dataDe, desafioDe, lerValor, proximaCarta, type Jogo } from '../../jogos/album';
import { terraDaSemente, useGuardado } from './desafio';
import { abrirDesafio, conviteDe, provas, useDesafiosDeHoje, useMelhorVitoria } from './hoje';
import type { JogoPronto } from './jogos';

/** O valor não se separa da unidade no fim da linha. */
const lerJunto = (id: Jogo, n: number) => lerValor(id, n).replace(' ', '\u00a0');
const Balao = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11h-8.5L7 20v-4H4z" /></svg>;

function Prova({ jogo, dia, destaque }: { jogo: JogoPronto; dia: number | null; destaque: boolean }) {
  const id = jogo.id as Jogo, [guardado, valor] = useGuardado(`${id}.desafio`).split(':').map(Number);
  const feito = dia !== null && guardado === dia ? valor ?? 0 : 0, meta = dia === null ? 0 : desafioDe(id, dia).meta, venceu = feito > 0 && feito >= meta;
  const jaJogou = Number(useGuardado(jogo.chaveRecorde)) > 0;
  const oQueFez = `${id === 'brasa' ? 'chegou à' : id === 'mar-bravo' ? 'resgatou' : 'fez'} ${lerJunto(id, feito)}`;
  const convite = dia === null ? '' : conviteDe(id, feito, dia);
  // Quem venceu já tem o que provocar: chamar o amigo passa a ser o botão cheio da linha.
  return (
    <li className={[venceu && 'venceu', !jogo.onde.celular && 'so-computador'].filter(Boolean).join(' ') || undefined}>
      <div className="foto">
        <img src={jogo.imagem} alt="" width={104} height={78} />
        {venceu && <svg className="adesivo" viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.5l4.5 4.5 8.5-10" /></svg>}
      </div>
      <div className="qual">
        <h3 translate="no">{jogo.nome}</h3>
        <p>{jogo.genero}</p>
      </div>
      <div className="meta">
        <p>{dia === null ? 'A meta muda todo dia.' : id === 'brasa' ? <>Chegue à {lerJunto(id, meta)} dos monstros {terraDaSemente(dia).em} <strong>{terraDaSemente(dia).nome}</strong></> : id === 'mar-bravo' ? `Resgate ${lerJunto(id, meta)}` : `Faça ${lerJunto(id, meta)} em uma volta`}</p>
        {jogo.peso > 30 && !jaJogou && <p>Baixa {jogo.peso} MB na primeira vez.</p>}
      </div>
      {/* o link cobre a linha inteira (ver .cobre no CSS); os do WhatsApp ficam por cima */}
      <a className={destaque ? 'botao ipe cobre' : 'botao contorno cobre'} {...abrirDesafio(jogo, dia)}>{feito > 0 ? 'De novo' : 'Jogar'}<span className="so-leitor"> o desafio de {jogo.nome}</span></a>
      {feito > 0 && (
        <p className="marca-do-dia">
          {venceu ? `Você venceu: ${oQueFez}.` : <>Hoje você {oQueFez}. <a href={convite} target="_blank" rel="noopener">Desafiar no WhatsApp<span className="so-leitor"> em {jogo.nome}</span></a></>}
        </p>
      )}
      {venceu && (
        <a className="botao claro desafiar" href={convite} target="_blank" rel="noopener">
          <Balao />
          Desafiar no WhatsApp<span className="so-leitor"> em {jogo.nome}</span>
        </a>
      )}
    </li>
  );
}

/** O fim da página abre o próximo desafio; para quem venceu todos, manda a melhor marca do dia a um amigo. */
export function ChamadaFinal() {
  const { dia, faltam, proximo } = useDesafiosDeHoje(), falta = faltam.length > 0, melhor = useMelhorVitoria();
  return (
    <section className="faixa final">
      <div>
        <h2>{falta ? <>Duvido você vencer <span translate="no">{proximo.nome}</span> hoje</> : 'Você venceu todos. E seus amigos?'}</h2>
        {!falta && melhor && <p>Sua melhor marca de hoje: {lerJunto(melhor.jogo.id as Jogo, melhor.valor)} em {melhor.jogo.nome}.</p>}
      </div>
      {dia !== null && falta
        ? <a className="botao" {...abrirDesafio(proximo, dia)}>Jogar o desafio de {proximo.nome}</a>
        : melhor && !falta
          ? <a className="botao desafiar" href={melhor.convite} target="_blank" rel="noopener"><Balao />Desafiar no WhatsApp<span className="so-leitor"> em {melhor.jogo.nome}</span></a>
          : <a className="botao" href="#desafio">{falta ? 'Escolher um desafio' : 'Ver os desafios de hoje'}</a>}
    </section>
  );
}

/** O caramelo da abertura põe chapéu de festa quando a pessoa vence tudo. */
export function Caramelo() {
  const { dia, faltam } = useDesafiosDeHoje();
  return (
    <div className="caramelo">
      <img src="/img/caramelo.svg" alt="" width={220} height={226} />
      {dia !== null && !faltam.length && <svg className="chapeu" viewBox="0 0 220 226" aria-hidden="true"><g transform="translate(116 56) rotate(-6) scale(.78)"><path fill="#fff" stroke="#fff" strokeWidth="14" strokeLinejoin="round" d="M-30 10L0-62 30 10Q0 20-30 10z" /><path fill="#5cc0ee" d="M-30 10L0-62 30 10Q0 20-30 10z" /><path fill="#ffc933" d="M-22-8l34-24 5 12-43 28zM-10-37l13-9 5 12-23 15z" /><circle cy="-62" r="10" fill="#d41f4c" /></g></svg>}
    </div>
  );
}

export function DesafioDoDia() {
  const { toque, dia, album, faltam } = useDesafiosDeHoje(), completo = dia !== null && !faltam.length;
  useEffect(() => { if (conferirRecordes()) window.dispatchEvent(new Event('jogarena:guardado')); }, []);
  const carta = dia === null ? null : cartaDoDia(dia), data = dia === null ? null : dataDe(dia), ganhas = dia === null ? [] : cartasDeHoje(album, dia), tem = ganhas.length > 0, proxima = dia === null ? null : proximaCarta(album, dia), doMes = data ? contarMes(album.meses[data.chave] ?? 0, data.tamanho) : 0;
  // Com carta ainda por recuperar hoje, o próximo bicho aparece apagado ao lado dos ganhos.
  const proximoBicho = tem && !completo && proxima && ganhas.length < 4 ? proxima : null;
  return (
    <section className="desafio" aria-labelledby="desafio">
      <div className="chamado">
        <h2 id="desafio">{completo ? 'Você venceu todos!' : 'Desafio do dia'}</h2>
        <p>{completo ? `Não sobrou desafio de hoje${toque ? ' neste aparelho' : ''}. Amanhã tem outros.` : !tem ? 'Vença um destes desafios até a meia-noite de Brasília e ganhe a carta de hoje.' : proxima ? <>A carta de hoje já é sua. Vença outro desafio e recupere <strong>{proxima.nome}</strong>.</> : 'A carta de hoje já é sua. Amanhã tem outra.'}</p>
        <ul className="provas" role="list">
          {provas.map(j => <Prova key={j.id} jogo={j} dia={dia} destaque={j === faltam[0]} />)}
        </ul>
        <p className="ver-ranking"><a href="/ranking/">Ranking de hoje</a></p>
      </div>
      <div className="arte">
        <div className={ganhas.length + (proximoBicho ? 1 : 0) > 1 ? 'bichos varios' : 'bichos'}>
          {(tem ? ganhas : carta ? [carta] : []).map(c => <img key={c.id} src={`/img/cartas/${c.id}.svg`} alt={ganhas.length > 1 ? c.nome : ''} width={200} height={200} />)}
          {proximoBicho && <img className="falta-ganhar" src={`/img/cartas/${proximoBicho.id}.svg`} alt="" width={200} height={200} />}
        </div>
        <div className="canhoto">
          {carta && <p className="selo">{ganhas.length > 1 ? <>Você ganhou <strong>{ganhas.length} cartas</strong> hoje</> : <>{tem ? 'Você ganhou a carta' : 'Carta de hoje:'} <strong>{carta.nome}</strong></>}</p>}
          <a href="/cartas/">{data && doMes > 0 ? <span>Minhas cartas <span className="junto">({doMes} de {data.tamanho})</span></span> : 'Junte os bichos do mês'}</a>
        </div>
      </div>
    </section>
  );
}
