import { useEffect } from 'react';
import { cartaDoDia, cartasDeHoje, conferirRecordes, conviteDaCorrida, conviteDoMar, contarMes, dataDe, desafioDe, lerValor, proximaCarta, type Jogo } from '../../jogos/album';
import { linkDoConvite, terraDaSemente, useGuardado } from './desafio';
import { abrirDesafio, provas, useDesafiosDeHoje } from './hoje';
import type { JogoPronto } from './jogos';

function Prova({ jogo, dia, destaque }: { jogo: JogoPronto; dia: number | null; destaque: boolean }) {
  const id = jogo.id as Jogo, [guardado, valor] = useGuardado(`${id}.desafio`).split(':').map(Number);
  const feito = dia !== null && guardado === dia ? valor ?? 0 : 0, meta = dia === null ? 0 : desafioDe(id, dia).meta, venceu = feito > 0 && feito >= meta;
  const oQueFez = `${id === 'brasa' ? 'chegou à' : id === 'mar-bravo' ? 'resgatou' : 'fez'} ${lerValor(id, feito)}`;
  const convite = dia === null ? '' : id === 'brasa' ? linkDoConvite(dia, feito) : id === 'mar-bravo' ? conviteDoMar(feito, dia) : conviteDaCorrida(id, feito, dia);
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
        <p>{dia === null ? 'A meta muda todo dia.' : id === 'brasa' ? <>Chegue à {lerValor(id, meta)} {terraDaSemente(dia).em} <strong>{terraDaSemente(dia).nome}</strong></> : id === 'mar-bravo' ? `Resgate ${lerValor(id, meta)}` : `Faça ${lerValor(id, meta)} em uma volta`}</p>
        {jogo.peso > 30 && <p>Baixa {jogo.peso} MB na primeira vez.</p>}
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
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11h-8.5L7 20v-4H4z" /></svg>
          Desafiar no WhatsApp<span className="so-leitor"> em {jogo.nome}</span>
        </a>
      )}
    </li>
  );
}

/** O fim da página abre o próximo desafio; para quem venceu todos, leva aos convites. */
export function ChamadaFinal() {
  const { dia, faltam, proximo } = useDesafiosDeHoje(), falta = faltam.length > 0;
  return (
    <section className="faixa final">
      <h2>{falta ? 'Qual desafio você vence hoje?' : 'Você venceu todos. E seus amigos?'}</h2>
      {dia !== null && falta
        ? <a className="botao" {...abrirDesafio(proximo, dia)}>Jogar o desafio de {proximo.nome}</a>
        : <a className="botao" href="#desafio">{falta ? 'Escolher um desafio' : 'Desafiar um amigo'}</a>}
    </section>
  );
}

export function DesafioDoDia() {
  const { toque, dia, album, faltam } = useDesafiosDeHoje();
  useEffect(() => { if (conferirRecordes()) window.dispatchEvent(new Event('jogarena:guardado')); }, []);
  const carta = dia === null ? null : cartaDoDia(dia), data = dia === null ? null : dataDe(dia), ganhas = dia === null ? [] : cartasDeHoje(album, dia), tem = ganhas.length > 0, proxima = dia === null ? null : proximaCarta(album, dia), doMes = data ? contarMes(album.meses[data.chave] ?? 0, data.tamanho) : 0;
  return (
    <section className="desafio" aria-labelledby="desafio">
      <div className="chamado">
        <h2 id="desafio">Desafio do dia</h2>
        <p>{dia !== null && !faltam.length ? `Você venceu todos os desafios de hoje${toque ? ' neste aparelho' : ''}. Amanhã tem outros.` : !tem ? 'Vença um destes desafios até a meia-noite de Brasília e ganhe a carta de hoje.' : proxima ? <>A carta de hoje já é sua. Vença outro desafio e recupere <strong>{proxima.nome}</strong>.</> : 'A carta de hoje já é sua. Amanhã tem outra.'}</p>
        <ul className="provas" role="list">
          {provas.map(j => <Prova key={j.id} jogo={j} dia={dia} destaque={j === faltam[0]} />)}
        </ul>
        <p className="ver-ranking"><a href="/ranking/">Ranking de hoje</a></p>
      </div>
      <div className="arte">
        <div className={ganhas.length > 1 ? 'bichos varios' : 'bichos'}>
          {(tem ? ganhas : carta ? [carta] : []).map(c => <img key={c.id} src={`/img/cartas/${c.id}.svg`} alt={ganhas.length > 1 ? c.nome : ''} width={200} height={200} />)}
        </div>
        <div className="canhoto">
          {carta && <p className="selo">{ganhas.length > 1 ? <>Você ganhou <strong>{ganhas.length} cartas</strong> hoje</> : <>{tem ? 'Você ganhou a carta' : 'Carta de hoje:'} <strong>{carta.nome}</strong></>}</p>}
          <a href="/cartas/">{data && doMes > 0 ? `Minhas cartas (${doMes} de ${data.tamanho})` : 'Junte os bichos do mês'}</a>
        </div>
      </div>
    </section>
  );
}
