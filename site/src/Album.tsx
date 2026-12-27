import { Par, Realce } from './Realce';
import { useState } from 'react';
import { alternarFavorito, useFavoritos, useFavoritosDaChegada } from './guardados';
import { useGuardado } from './desafio';
import { useJogar } from './hoje';
import { categorias, prontos, montarAlbum, muitosJogos, semProcura, type Categoria, type Entrada, type JogoPronto, type Procura } from './jogos';
import { Selos } from './Selos';
import { useTrailer } from './Trailer';

function Figurinha({ jogo, favoritos, abrir }: { jogo: JogoPronto; favoritos: string[]; abrir: ReturnType<ReturnType<typeof useJogar>> }) {
  const recorde = Number(useGuardado(jogo.chaveRecorde)) || 0, [recado, setRecado] = useState(''), frases = jogo.resumo.split(/(?<=\.) /);
  const { video, mostrar, parar } = useTrailer(jogo.id);
  const favoritar = () => { setRecado(favoritos.includes(jogo.id) ? 'Saiu dos favoritos' : 'Vem primeiro na próxima visita'); alternarFavorito(favoritos, jogo.id); };
  return (
    <li className={jogo.onde.celular ? 'figurinha' : 'figurinha so-no-computador'} onPointerEnter={e => { if (e.pointerType === 'mouse') mostrar(); }} onPointerLeave={parar}>
      <div className="arte">
        <img src={jogo.imagem} alt="" width={1000} height={750} loading="lazy" />
        {video}
        <Selos onde={jogo.onde} soIcone />
        <p className="recado-favorito" role="status">{recado && <span key={recado}>{recado}</span>}</p>
      </div>
      <button type="button" className="favorito" aria-pressed={favoritos.includes(jogo.id)} aria-label={`${jogo.nome} nos favoritos`} title="Favorito" onClick={favoritar}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5L4.3 13a5 5 0 0 1 7-7.1l.7.7.7-.7a5 5 0 0 1 7 7.1z" /></svg>
      </button>
      <div className="legenda">
        <h3 translate="no">{jogo.nome}</h3>
        <p className="tipo">{jogo.genero}</p>
        <p className="resumo">{frases[0]} <span className="resto">{frases.slice(1).join(' ')}</span></p>
        {recorde > 0 && <p className="recorde"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H3.5a3.500 3.500 0 0 0 4 4.500M17 6h3.500a3.500 3.500 0 0 1-4 4.500M12 14v4M8 20.500h8" /></svg><span><Par nome="Seu recorde"><strong>{jogo.lerRecorde(recorde)}</strong></Par></span></p>}
        <div className="acoes">
          {/* a figurinha inteira abre a página do jogo (ver .cobre no CSS); só o botão abre a partida */}
          {!jogo.onde.celular && <p className="so-toque">Só no computador</p>}
          <a className={jogo.onde.celular ? 'botao ipe' : 'botao ipe so-computador'} {...abrir.link}>{abrir.desafio ? 'Jogar o desafio' : 'Partida livre'}<span className="so-leitor"> de {jogo.nome}</span></a>
          <a className="ajuda cobre" href={jogo.detalhes}>Como jogar<span className="so-leitor"> {jogo.nome}</span></a>
        </div>
      </div>
    </li>
  );
}

const listar = new Intl.ListFormat('pt-BR'), soComputador = prontos.filter(j => !j.onde.celular).map(j => j.nome);
const aparelhos: [Entrada | null, string][] = [[null, 'Todos'], ['celular', 'Celular'], ['computador', 'Computador'], ['controle', 'Controle']];
const tipos: [Procura['tipo'], string][] = [[null, 'Todas'], ...categorias.map((c): [Categoria, string] => [c, c]), ['favoritos', 'Favoritos']];

function Procurar({ procura, mudar, total }: { procura: Procura; mudar: (p: Procura) => void; total: number }) {
  const { aparelho, tipo, busca } = procura, filtrando = !!(aparelho || tipo || busca.trim());
  return (
    <>
      <div className="procurar">
        <input type="search" aria-label="Buscar jogo" placeholder="Buscar jogo" autoComplete="off" value={busca} onChange={e => mudar({ ...procura, busca: e.target.value })} />
        <div className="filtros" role="group" aria-label="Categoria">
          {tipos.map(([t, nome]) => <button key={nome} type="button" aria-pressed={tipo === t} onClick={() => mudar({ ...procura, tipo: t })}>{nome}</button>)}
        </div>
        <div className="filtros" role="group" aria-label="Mostrar jogos para">
          {aparelhos.map(([a, nome]) => <button key={nome} type="button" aria-pressed={aparelho === a} onClick={() => mudar({ ...procura, aparelho: a })}>{nome}</button>)}
        </div>
      </div>
      <p className="so-leitor" role="status">{filtrando && `${total} ${total === 1 ? 'jogo' : 'jogos'}`}</p>
    </>
  );
}

export function Album() {
  const [procura, setProcura] = useState(semProcura), favoritos = useFavoritos(), naFrente = useFavoritosDaChegada(), jogar = useJogar();
  const lista = montarAlbum(prontos, favoritos, naFrente, procura), total = lista.length;
  return (
    <section className="album" aria-labelledby="album">
      <h2 id="album"><Realce texto="Álbum de *jogos*" /></h2>
      <p className="como-abrem">{soComputador.length ? `Todos abrem no celular, menos ${listar.format(soComputador)}, que ${soComputador.length > 1 ? 'são' : 'é'} só para computador.` : 'Todos abrem no celular e no computador.'}</p>
      {muitosJogos && <Procurar procura={procura} mudar={setProcura} total={total} />}
      {total === 0 && (
        <div className="nada">
          <p>{procura.tipo === 'favoritos' && !favoritos.length ? 'Você ainda não tem favoritos. Toque no coração de um jogo para guardar aqui.' : 'Nenhum jogo combina com essa busca.'}</p>
          <button type="button" className="botao escuro" onClick={() => setProcura(semProcura)}>Ver todos os jogos</button>
        </div>
      )}
      {/* role: o Safari deixa de anunciar a lista quando ela não tem marcadores */}
      <ul role="list" className={muitosJogos ? 'muitos' : lista.length % 3 === 0 ? 'tres' : undefined}>
        {lista.map(jogo => <Figurinha key={jogo.id} jogo={jogo} favoritos={favoritos} abrir={jogar(jogo)} />)}
      </ul>
    </section>
  );
}
