import { Par } from './Realce';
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
    <section className="parte-das-conquistas" aria-labelledby="conquistas">
      <h2 id="conquistas">Conquistas quase suas</h2>
      <MaisPerto />
      <div className="alto-da-lista">
        <div className="total">
          <h2>Todas as conquistas</h2>
          <p><strong>{ganhas(CONQUISTAS)} de {CONQUISTAS.length}</strong> são suas</p>
        </div>
        <p className="escolha-de-lista"><label htmlFor="conquistas-de">Conquistas de</label>
          <select id="conquistas-de" value={grupo.id} onChange={e => setAberto(e.target.value)}>
            {GRUPOS.map(x => <option key={x.id} value={x.id}>{x.nome} ({ganhas(x.lista)} de {x.lista.length})</option>)}
          </select>
        </p>
      </div>
      <p className="intro">Vão de fácil a lendária e não vencem: jogue no seu ritmo. As de cada jogo valem em qualquer partida, livre ou do desafio, e liberam peças para o <a href="/progresso/#avatar">seu avatar</a>. A lendária libera também o personagem do jogo.</p>
      <h3 className="so-leitor">{grupo.nome}</h3>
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
    </section>
  );
}
