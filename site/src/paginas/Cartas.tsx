import { useEffect, useState } from 'react';
import { BICHOS, BICHOS_POR_DIA, brilho, conferirRecordes, contarMes, dataDe, temNoMes, vencidosNoDia, vezes } from '../../../jogos/comum/album';
import { CURIOSIDADES, MESES } from '../bichos';
import { Conquistas } from '../Conquistas';
import { useAlbum } from '../guardados';
import { useSementeDoDia } from '../desafio';
import { useDesafiosDeHoje } from '../hoje';
import { Cabeca, Gavetas, Moldura } from '../Moldura';

const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const CLASSES = { '': '', prata: ' prata', ouro: ' ouro', 'lendária': ' lendaria' };
const foto = (id: string) => `/img/cartas/${id}.svg`;

export function Cartas() {
  const dia = useSementeDoDia(), album = useAlbum(), { faltam } = useDesafiosDeHoje(), [visto, ver] = useState<number | null>(null);
  useEffect(() => { if (conferirRecordes()) window.dispatchEvent(new Event('jogarena:guardado')); }, []);
  const data = dia === null ? null : dataDe(dia), tamanho = data?.tamanho ?? 31, marcas = data ? album.meses[data.chave] ?? 0 : 0, tem = contarMes(marcas, tamanho);
  const perdidos = data ? data.diaDoMes - contarMes(marcas, data.diaDoMes) - (temNoMes(album, dia!, data.diaDoMes - 1) ? 0 : 1) : 0;
  // A de hoje não é recuperação: a próxima a recuperar é a anterior a ela.
  const hojeTem = dia !== null && !!data && temNoMes(album, dia, data.diaDoMes - 1), atras = dia === null || !data ? -1 : Array.from({ length: data.diaDoMes - 1 }, (_, i) => data.diaDoMes - 2 - i).find(i => !temNoMes(album, dia, i)) ?? -1;
  // Um por dia: o segundo desafio vencido. Conta hoje, se ainda der, e os dias que faltam no mês.
  const venceu = dia === null ? 0 : vencidosNoDia(album, dia), hojeDa = venceu < BICHOS_POR_DIA && faltam.length >= BICHOS_POR_DIA - venceu, cabem = data ? data.tamanho - data.diaDoMes + (hojeDa ? 1 : 0) : 0;
  const deHoje = data ? BICHOS[data.diaDoMes - 1]! : null, conhecidos = BICHOS.filter(b => album.cartas[b.id]), mes = data ? MESES[data.mes - 1]! : null;
  // Em que dia da semana cai o dia 1º: 1/1/1970, o dia zero, foi uma quinta-feira.
  const comeca = dia === null || !data ? 0 : (dia - data.diaDoMes + 1 + 4) % 7;
  const antes = Object.entries(album.meses).filter(([m]) => m !== data?.chave).sort(([a], [b]) => Number(b) - Number(a)).slice(0, 12);
  const oVisto = visto !== null && dia !== null && temNoMes(album, dia, visto) ? BICHOS[visto]! : null, recupera = perdidos > 0 && atras >= 0 && cabem > 0;
  return (
    <Moldura atual="cartas">
      <main className="faixa pagina cartas" id="conteudo" tabIndex={-1}>
        <Cabeca titulo={mes ? `Cartas de ${mes}` : 'Cartas do mês'} texto="Vença um desafio por dia e guarde o bicho daquele dia." lado={<p className="conta-do-mes"><strong>{tem}</strong> de {tamanho} bichos</p>} />
        <section className="mes" aria-label={mes ? `Calendário de ${mes}` : 'Calendário do mês'}>
          <div className="calendario">
            <p className="semana" aria-hidden="true">{SEMANA.map(d => <span key={d}>{d}</span>)}</p>
            <ol role="list">
              {BICHOS.slice(0, tamanho).map((b, i) => {
                const ganha = dia !== null && temNoMes(album, dia, i), luz = ganha ? brilho(vezes(album, i)) : '', hoje = data?.diaDoMes === i + 1, passou = !!data && data.diaDoMes > i + 1;
                return (
                  <li key={b.id} id={ganha ? `bicho-${b.id}` : undefined} className={`dia-do-mes cor-${i % 6}${i ? '' : ` comeca-${comeca + 1}`}${ganha ? ' ganha' : ''}${hoje ? ' hoje' : ''}${CLASSES[luz]}${recupera && atras === i ? ' proxima' : ''}`}>
                    {ganha ? (
                      <button type="button" aria-pressed={visto === i} aria-label={`Dia ${i + 1}: ${b.nome}${luz ? `, ${luz}` : ''}${hoje ? ', o de hoje' : ''}`} title={b.nome} onClick={() => ver(visto === i ? null : i)}>
                        <b>{i + 1}</b><img src={foto(b.id)} alt="" width={200} height={200} />
                      </button>
                    ) : <><b>{i + 1}</b>{hoje ? <span>Hoje</span> : data && <span className="so-leitor">{passou ? (recupera && atras === i ? ': o próximo a recuperar' : ': ficou para trás') : ': ainda não chegou'}</span>}</>}
                  </li>
                );
              })}
            </ol>
            <p className="sobre-o-bicho" role="status">{oVisto ? <><img src={foto(oVisto.id)} alt="" width={200} height={200} /><span><strong>{oVisto.nome}.</strong> {CURIOSIDADES[oVisto.id]}</span></> : tem > 0 ? 'Toque em um bicho para conhecer melhor.' : ''}</p>
          </div>
          <aside className="bicho-de-hoje cor-viva">
            {hojeTem && deHoje ? <img className="carta-de-hoje" src={foto(deHoje.id)} alt="" width={200} height={200} /> : <span className="carta-de-hoje" aria-hidden="true">?</span>}
            <h2>{hojeTem && deHoje ? `Hoje você ganhou: ${deHoje.nome}` : 'O bicho de hoje é surpresa'}</h2>
            <p>{hojeTem && deHoje ? <>{CURIOSIDADES[deHoje.id]} Amanhã tem outro.</> : 'Vença qualquer desafio até a meia-noite de Brasília para descobrir.'}</p>
            <a className="botao ipe" href="/#desafio">{hojeTem ? (recupera && hojeDa ? `Recuperar o do dia ${atras + 1}` : 'Ver os desafios de hoje') : 'Escolher um desafio'}</a>
            {recupera && <p className="recupera">{hojeTem ? (hojeDa ? 'Mais um desafio vencido hoje traz de volta esse bicho.' : `Amanhã dá para recuperar outro: o do dia ${atras + 1}.`) : hojeDa ? `Depois, um segundo desafio recupera o bicho do dia ${atras + 1}.` : `O próximo a recuperar é o do dia ${atras + 1}.`}{perdidos > 1 && tem > 0 && ` Ficaram ${perdidos} para trás.`}</p>}
          </aside>
        </section>
        <Conquistas />
        <section className="ao-lado" aria-labelledby="colecao">
          <div>
            <h2 id="colecao">Coleção</h2>
            <p>Você já conheceu <strong>{conhecidos.length} de {BICHOS.length}</strong> bichos.</p>
          </div>
          <Gavetas partes={[
            { titulo: 'Como as cartas funcionam', corpo: <>
              <p>Cada dia do mês tem um bicho brasileiro. O primeiro desafio que você vence no dia dá o de hoje. Perdeu um dia? Outro desafio vencido no mesmo dia recupera um que ficou para trás: um por dia, do mais recente para o mais antigo.</p>
              <p>No dia 1º começa um álbum novo, e os bichos voltam todo mês. Em mês mais curto, os últimos esperam o próximo.</p>
              <p>As cartas ficam neste navegador, e dá para <a href="/progresso/#codigo">levar para outro aparelho</a>.</p>
            </> },
            { titulo: 'Bichos que brilham', corpo: <p>Quem volta em outro mês brilha: prata no segundo mês em que você ganha o mesmo, ouro no terceiro e lendária no sexto.</p> },
            ...(conhecidos.length ? [{ titulo: 'Curiosidades dos seus bichos', corpo: <ul>{conhecidos.map(b => <li key={b.id}><strong>{b.nome}:</strong> {CURIOSIDADES[b.id]}</li>)}</ul> }] : []),
            ...(antes.length ? [{ titulo: 'Meses anteriores', corpo: <ul className="meses" role="list">{antes.map(([m, n]) => <li key={m}><strong>{MESES[Number(m.slice(4)) - 1]} de {m.slice(0, 4)}:</strong> {contarMes(n)} de {new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(4)), 0)).getUTCDate()}</li>)}</ul> }] : []),
          ]} />
        </section>
      </main>
    </Moldura>
  );
}
