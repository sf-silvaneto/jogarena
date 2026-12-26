import { useState } from 'react';
import { useMontado } from './aparelho';
import { alternarFavorito, useFavoritos, useFavoritosDaChegada } from './guardados';
import { useGuardado } from './desafio';
import { useJogar } from './hoje';
import { categorias, jogos, montarAlbum, muitosJogos, semProcura, type Categoria, type Entrada, type JogoFuturo, type JogoPronto, type Procura } from './jogos';
import { Avisos } from './Selos';

function Figurinha({ jogo, numero, favoritos, abrir }: { jogo: JogoPronto; numero: number; favoritos: string[]; abrir: ReturnType<ReturnType<typeof useJogar>> }) {
  const recorde = Number(useGuardado(jogo.chaveRecorde)) || 0, [recado, setRecado] = useState('');
  const favoritar = () => { setRecado(favoritos.includes(jogo.id) ? 'Saiu dos favoritos' : 'Vem primeiro na próxima visita'); alternarFavorito(favoritos, jogo.id); };
  return (
    <li className={jogo.onde.celular ? 'figurinha' : 'figurinha so-no-computador'}>
      <div className="arte">
        <img src={jogo.imagem} alt="" width={1000} height={750} loading="lazy" />
        <span className="numero" aria-hidden="true">{numero}</span>
        <p className="recado-favorito" role="status">{recado && <span key={recado}>{recado}</span>}</p>
      </div>
      <button type="button" className="favorito" aria-pressed={favoritos.includes(jogo.id)} aria-label={`${jogo.nome} nos favoritos`} title="Favorito" onClick={favoritar}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5L4.3 13a5 5 0 0 1 7-7.1l.7.7.7-.7a5 5 0 0 1 7 7.1z" /></svg>
      </button>
      <div className="legenda">
        <h3 translate="no">{jogo.nome}</h3>
        <p className="tipo">{jogo.genero}</p>
        <p className="resumo">{jogo.resumo}</p>
        <Avisos jogo={jogo} />
        {recorde > 0 && <p className="recorde">Seu recorde: {jogo.lerRecorde(recorde)}</p>}
        <div className="acoes">
          {/* o link cobre a figurinha inteira (ver .cobre no CSS) */}
          {!jogo.onde.celular && <p className="so-toque">Só no computador</p>}
          <a className={jogo.onde.celular ? 'botao escuro cobre' : 'botao escuro cobre so-computador'} {...abrir.link}>{abrir.desafio ? 'Jogar o desafio' : 'Partida livre'}<span className="so-leitor"> de {jogo.nome}</span></a>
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

const listar = new Intl.ListFormat('pt-BR'), soComputador = jogos.filter((j): j is JogoPronto => j.situacao === 'pronto' && !j.onde.celular).map(j => j.nome);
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
  const { prontos, vagas } = montarAlbum(jogos, favoritos, naFrente, procura), total = prontos.length + vagas.length;
  return (
    <section className="album" aria-labelledby="album">
      <h2 id="album">Álbum de jogos</h2>
      <p className="como-abrem">{soComputador.length ? `Todos abrem no celular, menos ${listar.format(soComputador)}, que ${soComputador.length > 1 ? 'são' : 'é'} só para computador.` : 'Todos abrem no celular e no computador.'}</p>
      {muitosJogos && <Procurar procura={procura} mudar={setProcura} total={total} />}
      {total === 0 && (
        <div className="nada">
          <p>{procura.tipo === 'favoritos' && !favoritos.length ? 'Você ainda não tem favoritos. Toque no coração de um jogo para guardar aqui.' : 'Nenhum jogo combina com essa busca.'}</p>
          <button type="button" className="botao escuro" onClick={() => setProcura(semProcura)}>Ver todos os jogos</button>
        </div>
      )}
      {/* role: o Safari deixa de anunciar a lista quando ela não tem marcadores */}
      <ul role="list" className={[prontos.length % 3 === 0 && 'tres', vagas.length % 3 !== 0 && 'vagas-largas'].filter(Boolean).join(' ') || undefined}>
        {prontos.map(({ jogo, numero }) => <Figurinha key={jogo.id} jogo={jogo} numero={numero} favoritos={favoritos} abrir={jogar(jogo)} />)}
        {vagas.map(({ jogo, numero }) => <Vaga key={jogo.id} jogo={jogo} numero={numero} />)}
      </ul>
    </section>
  );
}

/** O último jogo aberto neste aparelho. */
export function Continuar() {
  const ultimo = useGuardado('jogarena.ultimo'), montado = useMontado(), jogar = useJogar();
  const jogo = jogos.find((j): j is JogoPronto => j.situacao === 'pronto' && j.id === ultimo);
  const recorde = Number(useGuardado(jogo?.chaveRecorde ?? '')) || 0;
  // Até o React assumir, guarda o lugar para quem já jogou (public/tema.js marca a página), e o convite não pula.
  if (!montado) return <div className="espera-continuar" />;
  if (!jogo) return null;
  const { desafio, link } = jogar(jogo);
  return (
    <a className={jogo.onde.celular ? 'continuar' : 'continuar so-computador'} {...link}>
      <img src={jogo.imagem} alt="" width={72} height={54} />
      <span>{desafio ? 'Desafio de hoje em' : 'Partida livre em'} <strong translate="no">{jogo.nome}</strong>{recorde > 0 && <small>Seu recorde: {jogo.lerRecorde(recorde)}</small>}</span>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
    </a>
  );
}
