import { useEffect } from 'react';
import { BICHOS, brilho, conferirRecordes, CONQUISTAS, contarMes, dataDe, proximaCarta, temNoMes, vezes } from '../../../jogos/album';
import { premioDe } from '../../../jogos/avatar';
import { useAlbum } from '../guardados';
import { useSementeDoDia } from '../desafio';
import { jogos } from '../jogos';
import { Cabeca, Moldura } from '../Moldura';

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const CLASSES = { '': '', prata: ' prata', ouro: ' ouro', 'lendária': ' lendaria' };

export function Cartas() {
  const dia = useSementeDoDia(), album = useAlbum();
  useEffect(() => { if (conferirRecordes()) window.dispatchEvent(new Event('jogarena:guardado')); }, []);
  const data = dia === null ? null : dataDe(dia), tamanho = data?.tamanho ?? 31, marcas = data ? album.meses[data.chave] ?? 0 : 0, tem = contarMes(marcas, tamanho);
  const proxima = dia === null ? null : proximaCarta(album, dia), perdidos = data ? data.diaDoMes - contarMes(marcas, data.diaDoMes) - (temNoMes(album, dia!, data.diaDoMes - 1) ? 0 : 1) : 0;
  const conquistas = CONQUISTAS.filter(c => album.cartas[c.id]).length, colecao = BICHOS.filter(b => album.cartas[b.id]).length;
  const antes = Object.entries(album.meses).filter(([m]) => m !== data?.chave).sort(([a], [b]) => Number(b) - Number(a)).slice(0, 12);
  return (
    <Moldura atual="cartas">
      <main className="faixa cartas" id="conteudo" tabIndex={-1}>
        <Cabeca titulo="Minhas cartas" texto={<>Cada dia do mês tem um bicho brasileiro. Vença um desafio do dia e ele entra no seu álbum. Carta ganha não se perde, e dá para <a href="/progresso/">levar para outro aparelho</a>.</>} arte={<div className="leque"><img src="/img/cartas/arara.svg" alt="" width={200} height={200} /><img src="/img/cartas/onca.svg" alt="" width={200} height={200} /><img src="/img/cartas/tucano.svg" alt="" width={200} height={200} /></div>} />
        <section className="mes" aria-labelledby="mes">
          <h2 id="mes">Álbum de {data ? MESES[data.mes - 1] : 'hoje'}</h2>
          <p className="conta-do-mes"><strong>{tem} de {tamanho}</strong> bichos neste mês</p>
          <progress value={tem} max={tamanho} aria-label="Bichos deste mês" />
          <p className="intro">{perdidos > 0 && proxima ? <>Ficaram {perdidos === 1 ? '1 bicho' : `${perdidos} bichos`} para trás. Sem problema: depois da carta do dia, cada outro desafio vencido no mesmo dia recupera um deles. O próximo é <strong>{proxima.nome}</strong>.</> : 'Perdeu um dia? Depois da carta do dia, cada outro desafio vencido no mesmo dia recupera um bicho que ficou para trás.'}</p>
          <p className="acoes"><a className="botao" href="/#desafio">Ver os desafios de hoje</a></p>
          <ol role="list">
            {BICHOS.slice(0, tamanho).map((b, i) => {
              const ganha = dia !== null && temNoMes(album, dia, i), n = vezes(album, i), luz = ganha ? brilho(n) : '', hoje = data?.diaDoMes === i + 1, passou = !!data && data.diaDoMes > i + 1;
              return (
                <li key={b.id} className={`carta bicho${ganha ? ' ganha' : ''}${hoje ? ' hoje' : ''}${CLASSES[luz]}`}>
                  <span className="numero-do-dia" aria-hidden="true">{i + 1}</span>
                  <img src={`/img/cartas/${b.id}.svg`} alt="" width={200} height={200} loading="lazy" />
                  <h3>{b.nome}</h3>
                  <p>{!data ? '\u00a0' : ganha ? `É sua${luz ? `, ${luz}` : ''}` : hoje ? 'É a de hoje' : passou ? (proxima?.indice === i ? 'Próxima a recuperar' : 'Dá para recuperar') : `Dia ${i + 1}`}</p>
                </li>
              );
            })}
          </ol>
        </section>
        <h2>Coleção</h2>
        <p className="intro">Você já conheceu <strong>{colecao} de {BICHOS.length}</strong> bichos. Quem volta em outro mês brilha: prata na segunda vez, ouro na terceira e lendária na sexta.</p>
        {antes.length > 0 && <ul className="meses" role="list">{antes.map(([m, n]) => <li key={m}><strong>{MESES[Number(m.slice(4)) - 1]} de {m.slice(0, 4)}</strong> {contarMes(n)} de {new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(4)), 0)).getUTCDate()}</li>)}</ul>}
        <h2>Conquistas</h2>
        <p className="intro">Você tem <strong>{conquistas} de {CONQUISTAS.length}</strong>. Cada uma libera uma peça para o <a href="/progresso/#avatar">seu avatar</a>.</p>
        <ul className="conquistas" role="list">
          {CONQUISTAS.map(c => (
            <li key={c.id} className={`carta${album.cartas[c.id] ? ' ganha' : ''}`}>
              <img src={jogos.find(j => j.id === c.jogo)?.imagem ?? '/img/caramelo.svg'} alt="" width={200} height={200} loading="lazy" />
              <h3>{c.nome}</h3>
              <p>{album.cartas[c.id] && <span className="so-leitor">Ganha. </span>}{c.como}</p>
              {premioDe(c.id) && <p className="premio">Libera: {premioDe(c.id)}</p>}
            </li>
          ))}
        </ul>
      </main>
    </Moldura>
  );
}
