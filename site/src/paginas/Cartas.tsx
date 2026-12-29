import { Realce } from '../Realce';
import { useEffect } from 'react';
import { BICHOS, BICHOS_POR_DIA, brilho, conferirRecordes, contarMes, dataDe, temNoMes, vencidosNoDia, vezes } from '../../../jogos/comum/album';
import { CURIOSIDADES } from '../bichos';
import { Conquistas } from '../Conquistas';
import { useAlbum } from '../guardados';
import { useSementeDoDia } from '../desafio';
import { useDesafiosDeHoje } from '../hoje';
import { Cabeca, Moldura } from '../Moldura';

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const CLASSES = { '': '', prata: ' prata', ouro: ' ouro', 'lendária': ' lendaria' };

export function Cartas() {
  const dia = useSementeDoDia(), album = useAlbum(), { faltam } = useDesafiosDeHoje();
  useEffect(() => { if (conferirRecordes()) window.dispatchEvent(new Event('jogarena:guardado')); }, []);
  const data = dia === null ? null : dataDe(dia), tamanho = data?.tamanho ?? 31, marcas = data ? album.meses[data.chave] ?? 0 : 0, tem = contarMes(marcas, tamanho);
  const perdidos = data ? data.diaDoMes - contarMes(marcas, data.diaDoMes) - (temNoMes(album, dia!, data.diaDoMes - 1) ? 0 : 1) : 0;
  // A de hoje não é recuperação: a próxima a recuperar é a anterior a ela.
  const hojeTem = dia !== null && !!data && temNoMes(album, dia, data.diaDoMes - 1), atras = dia === null || !data ? -1 : Array.from({ length: data.diaDoMes - 1 }, (_, i) => data.diaDoMes - 2 - i).find(i => !temNoMes(album, dia, i)) ?? -1;
  // Um por dia: o segundo desafio vencido. Conta hoje, se ainda der, e os dias que faltam no mês.
  const venceu = dia === null ? 0 : vencidosNoDia(album, dia), hojeDa = venceu < BICHOS_POR_DIA && faltam.length >= BICHOS_POR_DIA - venceu, cabem = data ? data.tamanho - data.diaDoMes + (hojeDa ? 1 : 0) : 0;
  const deHoje = data ? BICHOS[data.diaDoMes - 1]! : null, conhecidos = BICHOS.filter(b => album.cartas[b.id]);
  const colecao = BICHOS.filter(b => album.cartas[b.id]).length;
  const antes = Object.entries(album.meses).filter(([m]) => m !== data?.chave).sort(([a], [b]) => Number(b) - Number(a)).slice(0, 12);
  return (
    <Moldura atual="cartas">
      <main className="faixa cartas" id="conteudo" tabIndex={-1}>
        <Cabeca titulo="Minhas cartas" texto={<>Cada dia do mês tem um bicho brasileiro. Vença um desafio do dia e ele entra no seu álbum. As cartas ficam neste navegador, e dá para <a href="/progresso/#codigo">levar para outro aparelho</a>.</>} arte={<div className="leque"><img src="/img/cartas/arara.svg" alt="" width={200} height={200} /><img src="/img/cartas/onca.svg" alt="" width={200} height={200} /><img src="/img/cartas/tucano.svg" alt="" width={200} height={200} /></div>} />
        <section className="mes" aria-labelledby="mes">
          <h2 id="mes">Álbum de <span className="destaque-do-titulo">{data ? MESES[data.mes - 1] : 'hoje'}</span></h2>
          <p className="conta-do-mes"><strong>{tem} de {tamanho}</strong> bichos neste mês</p>
          {deHoje && <p className="bicho-de-hoje">{hojeTem ? <><a href={`#bicho-${deHoje.id}`}>{deHoje.nome}</a> é o bicho de hoje. {CURIOSIDADES[deHoje.id]}</> : 'O bicho de hoje ainda é surpresa. Vença o desafio do dia para descobrir qual é.'} Amanhã tem outro bicho surpresa.</p>}
          <progress value={tem} max={tamanho} aria-label="Bichos deste mês" />
          <p className="intro">{perdidos > 0 && atras >= 0 ? <>Ficaram {perdidos === 1 ? '1 bicho' : `${perdidos} bichos`} para trás. Sem problema: depois da carta do dia, vença outro desafio e recupere um deles. Dá para recuperar <strong>um por dia</strong>, do mais recente para o mais antigo. O próximo é o do dia <strong>{atras + 1}</strong>. {hojeDa ? 'Hoje ainda dá.' : cabem > 0 ? 'Amanhã dá para recuperar outro.' : ''} No dia 1º começa um álbum novo, e os bichos voltam todo mês.</> : 'Perdeu um dia? Depois da carta do dia, outro desafio vencido no mesmo dia recupera um bicho que ficou para trás. Dá para recuperar um por dia.'} O número em cada carta é o dia. Em mês mais curto, os últimos bichos esperam o próximo.</p>
          <p className="acoes"><a className="botao" href="/#desafio">Ver os desafios de hoje</a></p>
          <ol role="list">
            {BICHOS.slice(0, tamanho).map((b, i) => {
              const ganha = dia !== null && temNoMes(album, dia, i), n = vezes(album, i), luz = ganha ? brilho(n) : '', hoje = data?.diaDoMes === i + 1, passou = !!data && data.diaDoMes > i + 1;
              return (
                <li key={b.id} id={ganha ? `bicho-${b.id}` : undefined} className={`carta bicho${ganha ? ' ganha' : ''}${hoje ? ' hoje' : ''}${CLASSES[luz]}`}>
                  <span className="numero-do-dia" aria-hidden="true">{i + 1}</span>
                  {ganha ? <img src={`/img/cartas/${b.id}.svg`} alt="" width={200} height={200} loading="lazy" /> : <span className="carta-virada" aria-hidden="true">?</span>}
                  <h3>{ganha ? <><span className="so-leitor">Dia {i + 1}: </span>{b.nome}</> : <>Bicho surpresa<span className="so-leitor"> do dia {i + 1}</span></>}</h3>
                  <p>{!data ? '\u00a0' : ganha ? `É sua${luz ? `, ${luz}` : ''}` : hoje ? 'É a de hoje' : passou ? (atras === i && cabem > 0 ? 'Próxima a recuperar' : 'Ficou para trás') : `Dia ${i + 1}`}</p>
                </li>
              );
            })}
          </ol>
        </section>
        <h2><Realce texto="*Coleção*" /></h2>
        <p className="intro">Você já conheceu <strong>{colecao} de {BICHOS.length}</strong> bichos. Quem volta em outro mês brilha: prata no segundo mês em que você ganha o mesmo, ouro no terceiro e lendária no sexto.</p>
        {conhecidos.length > 0 && <details className="curiosidades"><summary>Curiosidades dos seus bichos</summary><ul>{conhecidos.map(b => <li key={b.id}><strong>{b.nome}:</strong> {CURIOSIDADES[b.id]}</li>)}</ul></details>}
        {antes.length > 0 && <ul className="meses" role="list">{antes.map(([m, n]) => <li key={m}><strong>{MESES[Number(m.slice(4)) - 1]} de {m.slice(0, 4)}</strong> {contarMes(n)} de {new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(4)), 0)).getUTCDate()}</li>)}</ul>}
        <Conquistas />
      </main>
    </Moldura>
  );
}
