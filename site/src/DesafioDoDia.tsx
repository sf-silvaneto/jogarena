import { useEffect } from 'react';
import { cartaDoDia, conferirRecordes, conviteDaCorrida, conviteDoMar, contarMes, dataDe, desafioDe, lerValor, proximaCarta, temNoMes, type Jogo } from '../../jogos/album';
import { useAlbum } from './guardados';
import { linkDaProva, linkDoConvite, terraDaSemente, useGuardado, useSementeDoDia } from './desafio';
import { brasa, cerejeira, marBravo, poeira, type JogoPronto } from './jogos';

function Prova({ jogo, dia, destaque }: { jogo: JogoPronto; dia: number | null; destaque: boolean }) {
  const id = jogo.id as Jogo, [guardado, valor] = useGuardado(`${id}.desafio`).split(':').map(Number);
  const feito = dia !== null && guardado === dia ? valor ?? 0 : 0, meta = dia === null ? 0 : desafioDe(id, dia).meta, venceu = feito > 0 && feito >= meta;
  return (
    <li className={jogo.onde.celular ? undefined : 'so-computador'}>
      <div>
        <h3 translate="no">{jogo.nome}</h3>
        <p>{dia === null ? '\u00a0' : id === 'brasa' ? <>Chegue à {lerValor(id, meta)} {terraDaSemente(dia).em} <strong>{terraDaSemente(dia).nome}</strong></> : id === 'mar-bravo' ? `Resgate ${lerValor(id, meta)}` : `Faça ${lerValor(id, meta)} em uma volta`}</p>
        {jogo.peso > 30 && <p>Baixa {jogo.peso} MB na primeira vez.</p>}
        {feito > 0 && dia !== null && (
          <p className="marca-do-dia">
            {venceu ? 'Vencido: ' : id === 'brasa' ? 'Hoje você chegou à ' : id === 'mar-bravo' ? 'Hoje você resgatou ' : 'Hoje você fez '}{lerValor(id, feito)}.{' '}
            <a href={id === 'brasa' ? linkDoConvite(dia, feito) : id === 'mar-bravo' ? conviteDoMar(feito, dia) : conviteDaCorrida(id, feito, dia)} target="_blank" rel="noopener">Desafiar no WhatsApp<span className="so-leitor"> em {jogo.nome}</span></a>
          </p>
        )}
      </div>
      <a className={destaque ? 'botao' : 'botao claro'} href={linkDaProva(jogo, dia)}>{feito > 0 ? 'De novo' : 'Jogar'}<span className="so-leitor"> o desafio de {jogo.nome}</span></a>
    </li>
  );
}

export function DesafioDoDia() {
  const dia = useSementeDoDia(), album = useAlbum(), venceuHoje = album.hoje.dia === dia ? album.hoje.jogos : [];
  useEffect(() => { if (conferirRecordes()) window.dispatchEvent(new Event('jogarena:guardado')); }, []);
  const carta = dia === null ? null : cartaDoDia(dia), data = dia === null ? null : dataDe(dia), tem = data !== null && temNoMes(album, dia!, data.diaDoMes - 1), proxima = dia === null ? null : proximaCarta(album, dia), doMes = data ? contarMes(album.meses[data.chave] ?? 0, data.tamanho) : 0;
  const provas = [brasa, poeira, cerejeira, marBravo], primeira = provas.find(j => !venceuHoje.includes(j.id));
  return (
    <section className="desafio" aria-labelledby="desafio">
      <div className="arte">
        {carta && (
          <>
            <img src={`/img/cartas/${carta.id}.svg`} alt="" width={200} height={200} />
            <p className="selo">{tem ? 'Você ganhou a carta' : 'Carta de hoje:'} <strong>{carta.nome}</strong></p>
          </>
        )}
      </div>
      <div className="chamado">
        <h2 id="desafio">Desafio do dia</h2>
        <p>{!tem ? 'Vença um deles até a meia-noite de Brasília e ganhe a carta de hoje.' : proxima && venceuHoje.length < provas.length ? <>A carta de hoje já é sua. Vença outro desafio e recupere <strong>{proxima.nome}</strong>.</> : 'A carta de hoje já é sua. Amanhã tem outra.'}</p>
        <ul className="provas" role="list">
          {provas.map(j => <Prova key={j.id} jogo={j} dia={dia} destaque={j === primeira} />)}
        </ul>
        <p className="resumo-cartas">
          <a href="/cartas/">Minhas cartas{data && doMes > 0 && ` (${doMes} de ${data.tamanho} neste mês)`}</a>
        </p>
      </div>
    </section>
  );
}
