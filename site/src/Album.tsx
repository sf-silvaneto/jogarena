import { Realce } from './Realce';
import { Recorde } from './Recorde';
import { useLayoutEffect, useRef, useState } from 'react';
import { useProntos } from './ajustes';
import { Coracao, useDeslizar } from './Favoritos';
import { Filtros } from './Filtros';
import { useFavoritos } from './guardados';
import { useGuardado } from './desafio';
import { abrirDesafio, useDesafiosDeHoje, useJogar } from './hoje';
import { montarAlbum, muitosJogos, nomeDoTipo, novo, PESADO, prontos as todosOsJogos, semProcura, sugestoes, tiposPara, type JogoPronto, type Procura, type Tipo } from './jogos';
import { metaCurta } from './MetaDeHoje';
import { useHoje } from './Palco';
import { AvisoDePeso, Jeito, Selos } from './Selos';
import { useTrailer } from './Trailer';

function Figurinha({ jogo, dia, venceu: jaVenceu }: { jogo: JogoPronto; dia: number | null; venceu: boolean }) {
  const recorde = Number(useGuardado(jogo.chaveRecorde)) || 0, { id, venceu: aqui } = useHoje(jogo, dia), venceu = aqui || jaVenceu;
  const { video, mostrar, parar } = useTrailer(jogo.id);
  return (
    <li className={jogo.onde.celular ? 'figurinha' : 'figurinha so-no-computador'} onPointerEnter={e => { if (e.pointerType === 'mouse') mostrar(); }} onPointerLeave={parar}>
      <div className="arte">
        <img src={jogo.imagem} srcSet={`${jogo.miniatura} 480w, ${jogo.imagem} 1000w`} sizes="(max-width:40em) 45vw, 300px" alt="" width={1000} height={750} loading="lazy" decoding="async" />
        {video}
        {!jogo.onde.celular && <Selos onde={jogo.onde} soIcone />}
        {venceu && <svg className="adesivo" viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.5l4.5 4.5 8.5-10" /></svg>}
      </div>
      <Coracao jogo={jogo} classe="favorito" />
      <div className="legenda">
        <h3 translate="no">{jogo.nome}</h3>
        <p className="tipo">{novo(jogo, dia) && <span className="novo">Novo</span>}{jogo.categoria}: {jogo.genero.toLowerCase()}</p>
        <Jeito jogo={jogo} />
        <p className="resumo">{jogo.resumo.split(/(?<=\.) /)[0]}</p>
        <p className={venceu ? 'meta-curta venceu' : 'meta-curta'}>{dia === null ? '\u00a0' : venceu ? 'Desafio vencido' : <><span className="rotulo">Hoje:</span> {metaCurta(id, dia)}</>}</p>
        {recorde > 0 && <Recorde>{jogo.lerRecorde(recorde)}</Recorde>}
        <div className="acoes">
          {/* a figurinha inteira abre a página do jogo (ver .cobre no CSS); só o botão abre a partida */}
          {!jogo.onde.celular && <p className="so-toque">Só no computador</p>}
          <AvisoDePeso jogo={jogo} />
          <a className={jogo.onde.celular ? 'botao discreto' : 'botao discreto so-computador'} {...abrirDesafio(jogo, dia)}>{venceu ? 'Jogar de novo' : 'Jogar'}<span className="so-leitor"> de {jogo.nome}</span></a>
          <a className="ajuda cobre" href={jogo.detalhes}>Como jogar<span className="so-leitor"> {jogo.nome}</span></a>
        </div>
      </div>
    </li>
  );
}

const PROCURA = 'jogarena.procura';
/** Quem volta de um jogo encontra a lista como deixou. Vale só para esta aba, e some quando ela fecha. */
function lembrada(): Procura {
  try { const { tipo, busca } = JSON.parse(sessionStorage.getItem(PROCURA) ?? '{}') as Partial<Procura>; return { tipo: [...tiposPara(todosOsJogos, null), 'novos'].includes(tipo ?? null) ? tipo ?? null : null, busca: typeof busca === 'string' ? busca : '' }; }
  catch { return semProcura; }
}

function Procurar({ procura, mudar, total, tipos }: { procura: Procura; mudar: (p: Procura) => void; total: number; tipos: Tipo[] }) {
  return (
    <>
      <div className="procurar">
        <input type="search" name="busca" aria-label="Buscar jogo" placeholder="Buscar jogo" autoComplete="off" value={procura.busca} onChange={e => mudar({ ...procura, busca: e.target.value })} />
        <Filtros rotulo="Mostrar" classe="em-fileira" opcoes={tipos.map(t => [t, nomeDoTipo(t)] as const)} escolhida={procura.tipo} escolher={tipo => mudar({ ...procura, tipo })} />
      </div>
      <p className="quantos" role="status">{total} {total === 1 ? 'jogo' : 'jogos'}</p>
    </>
  );
}

/** Ocupa o que sobra da última fileira e abre um desafio qualquer que ainda falta vencer. No toque, só os que baixam pouco. */
function Surpresa({ total }: { total: number }) {
  const { toque, dia, faltam } = useDesafiosDeHoje(), servem = faltam.filter(j => !toque || j.peso < PESADO);
  if (!servem.length) return null;
  const sortear = () => { location.href = abrirDesafio(servem[Math.floor(Math.random() * servem.length)]!, dia).href; };
  return (
    <li className="surpresa" data-em-4={total % 4} data-em-3={total % 3} data-em-2={total % 2}>
      <img src="/img/caramelo.svg" alt="" width={220} height={226} loading="lazy" />
      <p><strong>Não sabe qual escolher?</strong></p>
      <button type="button" className="botao discreto" onClick={sortear}>Escolha por mim</button>
    </li>
  );
}

export function Album() {
  const [procura, setProcura] = useState(semProcura), favoritos = useFavoritos(), jogar = useJogar(), { toque, dia } = useDesafiosDeHoje(), ul = useRef<HTMLUListElement>(null);
  const prontos = useProntos(), achados = montarAlbum(prontos, favoritos, procura, toque, dia), total = achados.length, lista = total ? achados : sugestoes(prontos);
  const mudar = (p: Procura) => { setProcura(p); try { sessionStorage.setItem(PROCURA, JSON.stringify(p)); } catch { /* aba anônima */ } };
  useLayoutEffect(() => setProcura(lembrada()), []);
  useDeslizar(ul, favoritos);
  const busca = procura.busca.trim();
  return (
    <section className="album" id="jogos" aria-labelledby="escolha-o-jogo">
      <h2 id="escolha-o-jogo"><Realce texto="Escolha *seu jogo*" /></h2>
      {muitosJogos && <Procurar procura={procura} mudar={mudar} total={total} tipos={tiposPara(prontos, dia)} />}
      {total === 0 && (
        <div className="nada">
          <p>{procura.tipo === 'favoritos' && !favoritos.length ? 'Você ainda não tem favoritos. Toque no coração de um jogo para guardar aqui.' : `Nenhum jogo combina${busca ? ` com “${busca}”` : ''}${procura.tipo ? ` no filtro ${nomeDoTipo(procura.tipo)}` : ''}.`} Que tal um destes?</p>
          <button type="button" className="botao escuro" onClick={() => mudar(semProcura)}>Ver todos os jogos</button>
        </div>
      )}
      {/* role: o Safari deixa de anunciar a lista quando ela não tem marcadores */}
      <ul role="list" ref={ul} className={muitosJogos ? 'muitos' : lista.length % 3 === 0 ? 'tres' : undefined}>
        {lista.map(jogo => <Figurinha key={jogo.id} jogo={jogo} dia={dia} venceu={!jogar(jogo).desafio} />)}
        {muitosJogos && total === prontos.length && <Surpresa total={total} />}
      </ul>
      <noscript><p>Os jogos precisam de JavaScript, que está desligado neste navegador. Ligue-o para jogar. Enquanto isso, veja como é cada um em “Como jogar”.</p></noscript>
    </section>
  );
}
