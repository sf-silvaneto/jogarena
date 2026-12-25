import { useEffect } from 'react';
import { BICHOS, conferirRecordes, CONQUISTAS, diasSeguidos, voltaEm } from '../../../jogos/album';
import { useAlbum } from '../guardados';
import { useSementeDoDia } from '../desafio';
import { jogos } from '../jogos';
import { Moldura } from '../Moldura';

function Carta({ nome, texto, imagem, ganha, bicho }: { nome: string; texto: string; imagem: string; ganha: boolean; bicho?: boolean }) {
  return (
    <li className={`carta${ganha ? ' ganha' : ''}${bicho ? ' bicho' : ''}`}>
      <img src={imagem} alt="" width={200} height={200} loading="lazy" />
      <h3>{nome}</h3>
      <p>{ganha && <span className="so-leitor">Ganha. </span>}{texto}</p>
    </li>
  );
}
const quando = (falta: number) => (falta === 0 ? 'É a de hoje' : falta === 1 ? 'Volta amanhã' : `Volta em ${falta} dias`);

export function Cartas() {
  const dia = useSementeDoDia(), album = useAlbum();
  useEffect(() => { if (conferirRecordes()) window.dispatchEvent(new Event('jogarena:guardado')); }, []);
  const bichos = BICHOS.filter(b => album.cartas[b.id]).length, conquistas = CONQUISTAS.filter(c => album.cartas[c.id]).length, seguidos = dia === null ? 0 : diasSeguidos(album.dias, dia);
  return (
    <Moldura atual="cartas">
      <main className="faixa cartas" id="conteudo" tabIndex={-1}>
        <h1>Minhas cartas</h1>
        <p className="intro">Você tem {bichos + conquistas} de {BICHOS.length + CONQUISTAS.length}. Carta ganha não se perde, e dá para <a href="/progresso/">levar para outro aparelho</a>.</p>
        {seguidos > 0 && <p className="intro"><strong>{seguidos === 1 ? '1 dia de desafio vencido.' : `${seguidos} dias seguidos vencendo desafios.`}</strong></p>}
        <h2>Bichos do desafio do dia</h2>
        <p className="intro">Vença um desafio do dia e ganhe o bicho daquele dia. Perdeu? Cada um volta a cada {BICHOS.length} dias.</p>
        <ul role="list">
          {BICHOS.map((b, i) => <Carta key={b.id} bicho nome={b.nome} imagem={`/img/cartas/${b.id}.svg`} ganha={!!album.cartas[b.id]} texto={album.cartas[b.id] ? 'É sua' : dia === null ? '\u00a0' : quando(voltaEm(i, dia))} />)}
        </ul>
        <p className="acoes"><a className="botao" href="/#desafio">Ver os desafios de hoje</a></p>
        <h2>Conquistas</h2>
        <ul role="list">
          {CONQUISTAS.map(c => <Carta key={c.id} nome={c.nome} imagem={jogos.find(j => j.id === c.jogo)?.imagem ?? '/img/caramelo.svg'} ganha={!!album.cartas[c.id]} texto={c.como} />)}
        </ul>
      </main>
    </Moldura>
  );
}
