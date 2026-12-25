import { useState } from 'react';
import { alternarFavorito, useFavoritos } from './guardados';
import { useGuardado } from './desafio';
import { categorias, jogos, type Categoria, type Entrada, type JogoFuturo, type JogoPronto } from './jogos';
import { Peso, Selos } from './Selos';

function Figurinha({ jogo, numero, favoritos }: { jogo: JogoPronto; numero: number; favoritos: string[] }) {
  const recorde = Number(useGuardado(jogo.chaveRecorde)) || 0;
  return (
    <li className="figurinha">
      <div className="arte">
        <img src={jogo.imagem} alt="" width={1000} height={750} fetchPriority="high" />
        <span className="numero" aria-hidden="true">{numero}</span>
      </div>
      <button type="button" className="favorito" aria-pressed={favoritos.includes(jogo.id)} aria-label={`${jogo.nome} nos favoritos`} title="Favorito" onClick={() => alternarFavorito(favoritos, jogo.id)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5L4.3 13a5 5 0 0 1 7-7.1l.7.7.7-.7a5 5 0 0 1 7 7.1z" /></svg>
      </button>
      <div className="legenda">
        <h3 translate="no">{jogo.nome}</h3>
        <p>{jogo.resumo}</p>
        <Selos onde={jogo.onde} />
        <Peso mb={jogo.peso} />
        {recorde > 0 && <p className="recorde">Seu recorde: {jogo.lerRecorde(recorde)}</p>}
        <div className="acoes">
          {/* o link cobre a figurinha inteira (ver .cobre no CSS) */}
          <a className="botao escuro cobre" href={`${jogo.endereco}#direto=1`}>Jogar<span className="so-leitor"> {jogo.nome}</span></a>
          <a className="ajuda" href={jogo.detalhes}>Como jogar<span className="so-leitor"> {jogo.nome}</span></a>
        </div>
      </div>
    </li>
  );
}

function Vaga({ jogo, numero }: { jogo: JogoFuturo; numero: number }) {
  return (
    <li className="vaga">
      <div className="arte">
        <img src={jogo.imagem} alt="" width={120} height={90} loading="lazy" />
        <span className="numero" aria-hidden="true">{numero}</span>
      </div>
      <div className="legenda">
        <h3 translate="no">{jogo.nome}</h3>
        <p>{jogo.genero}</p>
        <p className="em-breve">Em breve</p>
      </div>
    </li>
  );
}

const aparelhos: [Entrada | null, string][] = [[null, 'Todos'], ['celular', 'Celular'], ['computador', 'Computador'], ['controle', 'Controle']];
const tipos: [Categoria | 'favoritos' | null, string][] = [[null, 'Todas'], ...categorias.map((c): [Categoria, string] => [c, c]), ['favoritos', 'Favoritos']];
const simples = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export function Album() {
  const [aparelho, setAparelho] = useState<Entrada | null>(null), [tipo, setTipo] = useState<(typeof tipos)[number][0]>(null), [busca, setBusca] = useState('');
  const favoritos = useFavoritos(), procura = simples(busca), filtrando = !!(aparelho || tipo || procura);
  const achou = (j: { nome: string }, extra: string) => simples(`${j.nome} ${extra}`).includes(procura);
  const numerados = jogos.map((jogo, i) => ({ jogo, numero: i + 1 }));
  const prontos = numerados
    .flatMap(({ jogo, numero }) => (jogo.situacao === 'pronto' ? [{ jogo, numero }] : []))
    .filter(({ jogo: j }) => (!aparelho || j.onde[aparelho]) && (!tipo || (tipo === 'favoritos' ? favoritos.includes(j.id) : j.categoria === tipo)) && achou(j, `${j.categoria} ${j.resumo}`))
    .sort((a, b) => Number(favoritos.includes(b.jogo.id)) - Number(favoritos.includes(a.jogo.id)));
  const vagas = numerados.flatMap(({ jogo, numero }) => (jogo.situacao === 'em-breve' && !aparelho && !tipo && achou(jogo, jogo.genero) ? [{ jogo, numero }] : []));
  const total = prontos.length + vagas.length;
  const limpar = () => { setAparelho(null); setTipo(null); setBusca(''); };
  return (
    <section className="album" aria-labelledby="album">
      <h2 id="album">Álbum de jogos</h2>
      <div className="procurar">
        <input type="search" aria-label="Buscar jogo" placeholder="Buscar jogo" autoComplete="off" value={busca} onChange={e => setBusca(e.target.value)} />
        <div className="filtros" role="group" aria-label="Categoria">
          {tipos.map(([t, nome]) => <button key={nome} type="button" aria-pressed={tipo === t} onClick={() => setTipo(t)}>{nome}</button>)}
        </div>
        <div className="filtros" role="group" aria-label="Mostrar jogos para">
          {aparelhos.map(([a, nome]) => <button key={nome} type="button" aria-pressed={aparelho === a} onClick={() => setAparelho(a)}>{nome}</button>)}
        </div>
      </div>
      <p className="so-leitor" role="status">{filtrando && `${total} ${total === 1 ? 'jogo' : 'jogos'}`}</p>
      {total === 0 && (
        <div className="nada">
          <p>{tipo === 'favoritos' && !favoritos.length ? 'Você ainda não tem favoritos. Toque no coração de um jogo para guardar aqui.' : 'Nenhum jogo combina com essa busca.'}</p>
          <button type="button" className="botao escuro" onClick={limpar}>Ver todos os jogos</button>
        </div>
      )}
      {/* role: o Safari deixa de anunciar a lista quando ela não tem marcadores */}
      <ul role="list" className={prontos.length % 3 === 0 ? 'tres' : undefined}>
        {prontos.map(({ jogo, numero }) => <Figurinha key={jogo.id} jogo={jogo} numero={numero} favoritos={favoritos} />)}
        {vagas.map(({ jogo, numero }) => <Vaga key={jogo.id} jogo={jogo} numero={numero} />)}
      </ul>
    </section>
  );
}

/** O último jogo aberto neste aparelho. */
export function Continuar() {
  const ultimo = useGuardado('jogarena.ultimo');
  const jogo = jogos.find((j): j is JogoPronto => j.situacao === 'pronto' && j.id === ultimo);
  const recorde = Number(useGuardado(jogo?.chaveRecorde ?? '')) || 0;
  if (!jogo) return null;
  return (
    <a className={jogo.onde.celular ? 'continuar' : 'continuar so-computador'} href={`${jogo.endereco}#direto=1`}>
      <img src={jogo.imagem} alt="" width={72} height={54} />
      <span>Continue jogando <strong translate="no">{jogo.nome}</strong>{recorde > 0 && <small>Seu recorde: {jogo.lerRecorde(recorde)}</small>}</span>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
    </a>
  );
}
