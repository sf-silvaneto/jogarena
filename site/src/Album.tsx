import { Realce } from './Realce';
import { Recorde } from './Recorde';
import { useRef, useState } from 'react';
import { useProntos } from './ajustes';
import { Coracao, useDeslizar } from './Favoritos';
import { useFavoritos } from './guardados';
import { useGuardado } from './desafio';
import { useDesafiosDeHoje, useJogar } from './hoje';
import { categorias, montarAlbum, muitosJogos, semProcura, type Categoria, type Entrada, type JogoPronto, type Procura } from './jogos';
import { metaCurta } from './MetaDeHoje';
import { useHoje } from './Palco';
import { Jeito, Selos } from './Selos';
import { useTrailer } from './Trailer';

function Figurinha({ jogo, dia, abrir }: { jogo: JogoPronto; dia: number | null; abrir: ReturnType<ReturnType<typeof useJogar>> }) {
  const recorde = Number(useGuardado(jogo.chaveRecorde)) || 0, { id, venceu } = useHoje(jogo, dia);
  const { video, mostrar, parar } = useTrailer(jogo.id), novo = dia !== null && !!jogo.desde && dia - Date.parse(jogo.desde) / 86_400_000 < 7;
  return (
    <li className={jogo.onde.celular ? 'figurinha' : 'figurinha so-no-computador'} onPointerEnter={e => { if (e.pointerType === 'mouse') mostrar(); }} onPointerLeave={parar}>
      <div className="arte">
        <img src={jogo.imagem} srcSet={`${jogo.miniatura} 480w, ${jogo.imagem} 1000w`} sizes="(max-width:40em) 45vw, 300px" alt="" width={1000} height={750} loading="lazy" decoding="async" />
        {video}
        <Selos onde={jogo.onde} soIcone />
        {venceu && <svg className="adesivo" viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.5l4.5 4.5 8.5-10" /></svg>}
      </div>
      <Coracao jogo={jogo} classe="favorito" />
      <div className="legenda">
        <h3 translate="no">{jogo.nome}</h3>
        <p className="tipo">{novo && <span className="novo">Novo</span>}{jogo.categoria}: {jogo.genero.toLowerCase()}</p>
        <Jeito jogo={jogo} />
        <p className="resumo">{jogo.resumo.split(/(?<=\.) /)[0]}</p>
        <p className={venceu ? 'meta-curta venceu' : 'meta-curta'}>{dia === null ? '\u00a0' : venceu ? 'Desafio vencido' : <><span className="rotulo">Hoje:</span> {metaCurta(id, dia)}</>}</p>
        {recorde > 0 && <Recorde>{jogo.lerRecorde(recorde)}</Recorde>}
        <div className="acoes">
          {/* a figurinha inteira abre a página do jogo (ver .cobre no CSS); só o botão abre a partida */}
          {!jogo.onde.celular && <p className="so-toque">Só no computador</p>}
          <a className={jogo.onde.celular ? 'botao ipe' : 'botao ipe so-computador'} {...abrir.link}>{abrir.desafio ? 'Jogar o desafio' : 'Jogar sem desafio'}<span className="so-leitor"> de {jogo.nome}</span></a>
          <a className="ajuda cobre" href={jogo.detalhes}>Como jogar<span className="so-leitor"> {jogo.nome}</span></a>
        </div>
      </div>
    </li>
  );
}

const listar = new Intl.ListFormat('pt-BR');
const aparelhos: [Entrada | null, string][] = [[null, 'Todos'], ['celular', 'Celular'], ['computador', 'Computador'], ['controle', 'Controle']];
const tipos: [Procura['tipo'], string][] = [[null, 'Todas'], ...categorias.map((c): [Categoria, string] => [c, c]), ['leves', 'Leves'], ['favoritos', 'Favoritos']];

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
  const [procura, setProcura] = useState(semProcura), favoritos = useFavoritos(), jogar = useJogar(), { toque, dia } = useDesafiosDeHoje(), ul = useRef<HTMLUListElement>(null);
  const prontos = useProntos(), soComputador = prontos.filter(j => !j.onde.celular).map(j => j.nome);
  const lista = montarAlbum(prontos, favoritos, procura, toque), total = lista.length;
  const filtros = [tipos.find(([t]) => t && t === procura.tipo)?.[1], aparelhos.find(([a]) => a && a === procura.aparelho)?.[1]].filter(f => f !== undefined);
  useDeslizar(ul, favoritos);
  return (
    <section className="album" id="jogos" aria-labelledby="escolha-o-jogo">
      <h2 id="escolha-o-jogo"><Realce texto="Escolha *seu jogo*" /></h2>
      <p className="como-abrem">{soComputador.length ? `Todos abrem no celular, menos ${listar.format(soComputador)}, que ${soComputador.length > 1 ? 'são' : 'é'} só para computador.` : 'Todos abrem no celular e no computador.'} Em “Leves” ficam os que baixam pouco e devem rodar bem em celular simples.</p>
      {muitosJogos && <Procurar procura={procura} mudar={setProcura} total={total} />}
      {total === 0 && (
        <div className="nada">
          <p>{procura.tipo === 'favoritos' && !favoritos.length ? 'Você ainda não tem favoritos. Toque no coração de um jogo para guardar aqui.' : `Nenhum jogo combina${procura.busca.trim() ? ` com “${procura.busca.trim()}”` : ''}${filtros.length ? ` com o filtro ${listar.format(filtros)} ligado` : ''}.`}</p>
          <button type="button" className="botao escuro" onClick={() => setProcura(semProcura)}>Ver todos os jogos</button>
        </div>
      )}
      {/* role: o Safari deixa de anunciar a lista quando ela não tem marcadores */}
      <ul role="list" ref={ul} className={muitosJogos ? 'muitos' : lista.length % 3 === 0 ? 'tres' : undefined}>
        {lista.map(jogo => <Figurinha key={jogo.id} jogo={jogo} dia={dia} abrir={jogar(jogo)} />)}
      </ul>
      <noscript><p>Os jogos precisam de JavaScript, que está desligado neste navegador. Ligue-o para jogar. Enquanto isso, veja como é cada um em “Como jogar”.</p></noscript>
    </section>
  );
}
