import { Realce, Par } from './Realce';
import { useMemo, useState } from 'react';
import { andamento, maisPerto, NIVEIS, type Conquista, type Jogo } from '../../jogos/comum/album';
import { fecharAvatar, pecasDe, premioDe } from '../../jogos/comum/avatar';
import { Avatar } from './Avatar';
import { useAjustes, useConquistas, useProntos } from './ajustes';
import { useSoToque } from './aparelho';
import { useProgresso } from './conta';
import { useAlbum } from './guardados';
import type { JogoPronto } from './jogos';

/** As de um jogo são cenas tiradas dele; as gerais são desenhos. */
const arte = (c: Conquista) => `/img/conquistas/${c.id}.${c.jogo ? 'webp' : 'svg'}`;
/** Um avatar com o prêmio da conquista, para a pessoa ver antes de ganhar. Na lendária, o personagem. */
const comPremio = (id: string) => fecharAvatar({ bicho: 'caramelo', fundo: 'ceu', enfeite: 'nada', moldura: 'papel', ...Object.fromEntries(pecasDe(id).slice(0, 1).map(({ parte, peca }) => [parte, peca.id])) });
const conta = (tem: number, c: Conquista) => `${tem.toLocaleString('pt-BR')} de ${c.valor.toLocaleString('pt-BR')}`;
/** Dentro do grupo do jogo, o nome dele não precisa se repetir em cada carta. */
const semNome = (texto: string, nome: string) => texto.replace(` em ${nome}`, '').replace(` de ${nome}`, '');
/** Um grupo por jogo, na ordem do site, e o das conquistas que valem para todos. */
const montarGrupos = (prontos: JogoPronto[], CONQUISTAS: Conquista[]): { id: Jogo | 'geral'; nome: string; lista: Conquista[] }[] => [
  ...prontos.map(j => ({ id: j.id, nome: j.nome, lista: CONQUISTAS.filter(c => c.jogo === j.id).sort((a, b) => a.nivel - b.nivel) })),
  { id: 'geral' as const, nome: 'Desafios e álbum', lista: CONQUISTAS.filter(c => !c.jogo).sort((a, b) => a.nivel - b.nivel) },
];

/** As que faltam pouco. No celular, deixa de fora os jogos que só abrem no computador. */
export function MaisPerto() {
  const album = useAlbum(), recordes = useProgresso()?.recordes ?? {}, toque = useSoToque(), prontos = useProntos(), { fora } = useAjustes();
  const lista = maisPerto(album, recordes, 3, [...fora, ...(toque ? prontos.filter(j => !j.onde.celular).map(j => j.id) : [])]);
  if (!lista.length) return <p className="intro">Você já tem todas as conquistas que dá para acompanhar por aqui. Parabéns!</p>;
  return (
    <ul className="perto" role="list">
      {lista.map(({ c, tem }) => (
        <li key={c.id}>
          <img src={arte(c)} alt="" width={200} height={200} loading="lazy" />
          <div>
            <h3>{c.nome}</h3>
            <p>{c.como}</p>
            <progress value={tem} max={c.valor} aria-label={c.nome} />
            <p className="conta">{conta(tem, c)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Conquistas() {
  const prontos = useProntos(), CONQUISTAS = useConquistas(), GRUPOS = useMemo(() => montarGrupos(prontos, CONQUISTAS), [prontos, CONQUISTAS]);
  const album = useAlbum(), recordes = useProgresso()?.recordes ?? {}, [aberto, setAberto] = useState<string>(GRUPOS[0]!.id);
  const ganhas = (l: Conquista[]) => l.filter(c => album.cartas[c.id]).length, grupo = GRUPOS.find(x => x.id === aberto) ?? GRUPOS[0]!, pronto = prontos.find(j => j.id === grupo.id);
  return (
    <>
      <h2 id="conquistas"><Realce texto="*Conquistas*" /></h2>
      <div className="total">
        <p className="conta-do-mes"><strong>{ganhas(CONQUISTAS)} de {CONQUISTAS.length}</strong> conquistas</p>
        <progress value={ganhas(CONQUISTAS)} max={CONQUISTAS.length} aria-label="Conquistas ganhas" />
      </div>
      <p className="intro">Vão de fácil a lendária e não vencem: jogue no seu ritmo. As de cada jogo valem em qualquer partida, livre ou do desafio. Cada uma libera uma peça do tema do jogo para o <a href="/progresso/#avatar">seu avatar</a>, e a lendária, também o personagem dele.</p>
      <MaisPerto />
      <div className="filtro" role="group" aria-label="De qual jogo">
        {GRUPOS.map(x => <button key={x.id} type="button" aria-pressed={x === grupo} onClick={() => setAberto(x.id)}>{x.nome} <small>{ganhas(x.lista)}/{x.lista.length}</small></button>)}
      </div>
      <h3 className="grupo"><span className="so-leitor">{grupo.nome}</span></h3>
      {pronto && <p className="intro">{!pronto.onde.celular && <>Este jogo só abre no computador, mas as peças dele também saem vencendo desafios do dia em qualquer aparelho. </>}<a href={pronto.detalhes}>Ver {pronto.nome}</a></p>}
      <ul className="conquistas" role="list">
        {grupo.lista.map(c => {
          const ganha = !!album.cartas[c.id], tem = andamento(c, album, recordes), premio = premioDe(c.id);
          return (
            <li key={c.id} className={`carta do-nivel-${c.nivel}${ganha ? ' ganha' : ''}${c.nivel === 4 ? ' nivel-lendaria' : ''}`}>
              <img src={arte(c)} alt="" width={200} height={200} loading="lazy" />
              <span className={`nivel nivel-${c.nivel}`}>{NIVEIS[c.nivel]}</span>
              <h4>{c.nome}</h4>
              <p>{ganha && <strong className="ja-e-sua">Ganha. </strong>}{semNome(c.como, grupo.nome)}</p>
              {premio && <p className="premio"><Avatar valor={comPremio(c.id)} tamanho={56} /><span><Par nome={ganha ? 'Liberou' : 'Libera'}>{premio}</Par></span></p>}
              {!ganha && !!tem && <div className="andou"><progress value={tem} max={c.valor} aria-label={`Quanto você já tem de ${c.nome}`} /><span>{conta(tem, c)}</span></div>}
            </li>
          );
        })}
      </ul>
    </>
  );
}
