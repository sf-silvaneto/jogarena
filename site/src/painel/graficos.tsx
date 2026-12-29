// Os gráficos do painel, desenhados aqui, sem biblioteca. Cada um tem o valor ao passar o dedo, o mouse ou as setas, e os mesmos números em tabela.
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import type { Grao, Item, Medida, Medidas, Ponto } from '../../../servidor/numeros';
import { contar, numero } from './pecas';

export const NOMES: Record<Medida, [nome: string, um: string, varios: string]> = {
  visitas: ['Visitas', 'visita', 'visitas'], pessoas: ['Pessoas', 'pessoa', 'pessoas'], paginas: ['Páginas abertas', 'página', 'páginas'], partidas: ['Partidas', 'partida', 'partidas'],
};
const doDia = (dia: number, o: Intl.DateTimeFormatOptions) => new Date(dia * 86_400_000).toLocaleDateString('pt-BR', { timeZone: 'UTC', ...o }).replace(/\./g, '');
/** O nome de cada ponto: curto no eixo, inteiro no quadro que aparece ao tocar. */
function rotulo(grao: Grao, chave: number, inteiro = false): string {
  if (grao === 'hora') return inteiro ? `${chave % 24}h às ${(chave % 24) + 1}h` : `${chave % 24}h`;
  if (grao === 'mes') return doDia(Date.UTC(Math.floor(chave / 12), chave % 12, 1) / 86_400_000, inteiro ? { month: 'long', year: 'numeric' } : { month: 'short' });
  if (grao === 'semana') return inteiro ? `${doDia(chave, { day: '2-digit', month: '2-digit' })} a ${doDia(chave + 6, { day: '2-digit', month: '2-digit' })}` : doDia(chave, { day: '2-digit', month: '2-digit' });
  return doDia(chave, inteiro ? { weekday: 'long', day: '2-digit', month: '2-digit' } : { day: '2-digit', month: '2-digit' });
}
/** O topo do eixo, em um número redondo que divide bem ao meio. */
function topoDe(maior: number): number {
  if (maior <= 4) return 4;
  const base = 10 ** Math.floor(Math.log10(maior));
  return [1, 2, 4, 6, 8, 10].map(n => n * base).find(n => n >= maior) ?? 10 * base;
}
function useLargura() {
  const ref = useRef<HTMLDivElement>(null), [largura, setLargura] = useState(0);
  useEffect(() => { const e = ref.current; if (!e) return; const o = new ResizeObserver(([x]) => setLargura(Math.floor(x?.contentRect.width ?? 0))); o.observe(e); return () => o.disconnect(); }, []);
  return [ref, largura] as const;
}

/** Linha do período, com a do anterior mais apagada por baixo. */
export function Evolucao({ serie, grao, medida }: { serie: Ponto[]; grao: Grao; medida: Medida }) {
  const [ref, largura] = useLargura(), [aqui, setAqui] = useState<number | null>(null), [teclado, setTeclado] = useState(false), id = useId();
  const altura = 240, topo = 14, base = 30, esquerda = 44, direita = 14, [nome, um, varios] = NOMES[medida], temAntes = serie.some(p => p.antes);
  const valores = serie.filter(p => !p.futuro), max = topoDe(Math.max(0, ...serie.map(p => Math.max(p.agora[medida], p.antes?.[medida] ?? 0)))), util = Math.max(1, largura - esquerda - direita);
  const x = (i: number) => esquerda + (serie.length > 1 ? (i * util) / (serie.length - 1) : util / 2), y = (v: number) => topo + (1 - v / max) * (altura - topo - base);
  const linha = (pontos: number[]) => pontos.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const agora = valores.map(p => p.agora[medida]), antes = temAntes ? serie.map(p => p.antes?.[medida] ?? 0) : [];
  // Os nomes do eixo que cabem sem encostar, sempre com o último.
  const passo = Math.max(1, Math.ceil(serie.length / Math.max(2, Math.floor(util / 58)))), mostra = (i: number) => (grao === 'hora' ? i % (largura < 480 ? 6 : 3) === 0 : (serie.length - 1 - i) % passo === 0);
  const p = aqui === null ? undefined : serie[aqui];
  const mover = (e: PointerEvent<SVGSVGElement>) => { const r = e.currentTarget.getBoundingClientRect(); setTeclado(false); setAqui(Math.max(0, Math.min(serie.length - 1, Math.round(((e.clientX - r.left - esquerda) / util) * (serie.length - 1))))); };
  const teclar = (e: KeyboardEvent) => {
    const para = { ArrowLeft: (aqui ?? serie.length) - 1, ArrowRight: (aqui ?? -1) + 1, Home: 0, End: serie.length - 1 }[e.key];
    if (e.key === 'Escape') setAqui(null);
    if (para === undefined) return;
    e.preventDefault(); setTeclado(true); setAqui(Math.max(0, Math.min(serie.length - 1, para)));
  };
  return (
    <figure className="grafico">
      <figcaption id={id}>{nome} por {grao === 'mes' ? 'mês' : grao}
        {temAntes && <span className="legenda-do-grafico"><span><i className="cor-agora" />Este período</span><span><i className="cor-antes" />Período anterior</span></span>}
      </figcaption>
      <div className="area-do-grafico" ref={ref} tabIndex={0} role="group" aria-labelledby={id} aria-describedby={`${id}-dica`} onKeyDown={teclar} onBlur={() => setAqui(null)}>
        <span id={`${id}-dica`} className="so-leitor">Use as setas para ler cada ponto.</span>
        {largura > 0 && <svg width={largura} height={altura} aria-hidden="true" onPointerMove={mover} onPointerDown={mover} onPointerLeave={() => setAqui(null)}>
          {[0, max / 2, max].map(v => <g key={v}><line className="grade" x1={esquerda} x2={largura - direita} y1={y(v)} y2={y(v)} /><text x={esquerda - 8} y={y(v) + 4} textAnchor="end">{numero(v)}</text></g>)}
          {serie.map((s, i) => mostra(i) && <text key={s.chave} x={x(i)} y={altura - 8} textAnchor={i === serie.length - 1 && serie.length > 1 ? 'end' : 'middle'}>{rotulo(grao, s.chave)}</text>)}
          {temAntes && <path className="linha-antes" d={linha(antes)} />}
          {agora.length > 1 && <path className="area-agora" d={`${linha(agora)}L${x(agora.length - 1).toFixed(1)} ${y(0)}L${x(0)} ${y(0)}Z`} />}
          <path className="linha-agora" d={linha(agora)} />
          {agora.length === 1 && <circle className="ponto-agora" cx={x(0)} cy={y(agora[0]!)} r={5} />}
          {p && aqui !== null && <><line className="mira" x1={x(aqui)} x2={x(aqui)} y1={topo} y2={altura - base} />
            {p.antes && <circle className="ponto-antes" cx={x(aqui)} cy={y(p.antes[medida])} r={5} />}
            {!p.futuro && <circle className="ponto-agora" cx={x(aqui)} cy={y(p.agora[medida])} r={5} />}</>}
        </svg>}
        {/* Só para as setas: com o mouse, cada ponto seria lido em voz alta. */}
        <span className="so-leitor" role="status">{teclado && p ? `${rotulo(grao, p.chave, true)}: ${p.futuro ? 'ainda não chegou' : contar(p.agora[medida], um, varios)}${p.antes ? `. Período anterior: ${numero(p.antes[medida])}` : ''}` : ''}</span>
        <div className="dica-do-grafico" aria-hidden="true" data-lado={aqui !== null && x(aqui) > largura / 2 ? 'esquerda' : 'direita'} hidden={!p} style={aqui === null ? undefined : { left: x(aqui) }}>
          {p && <><span>{rotulo(grao, p.chave, true)}</span>{!p.futuro && <strong>{contar(p.agora[medida], um, varios)}</strong>}{p.antes && <span><i className="cor-antes" />{p.futuro ? '' : 'Antes: '}{numero(p.antes[medida])}{p.futuro ? ' no período anterior' : ''}</span>}</>}
        </div>
      </div>
      <Tabela titulo={`${nome}, em números`} colunas={temAntes ? ['Quando', 'Este período', 'Período anterior'] : ['Quando', nome]} linhas={serie.map(s => [rotulo(grao, s.chave, true), s.futuro ? '' : numero(s.agora[medida]), ...(temAntes ? [numero(s.antes?.[medida] ?? 0)] : [])])} />
    </figure>
  );
}
function Tabela({ titulo, colunas, linhas }: { titulo: string; colunas: string[]; linhas: string[][] }) {
  return (
    <details className="em-tabela"><summary>Ver em tabela</summary>
      <div className="rolar" tabIndex={0} role="region" aria-label={titulo}><table><caption className="so-leitor">{titulo}</caption><thead><tr>{colunas.map(c => <th key={c} scope="col">{c}</th>)}</tr></thead>
        <tbody>{linhas.map(([t, ...v], i) => <tr key={i}><th scope="row">{t}</th>{v.map((c, k) => <td key={k}>{c}</td>)}</tr>)}</tbody></table></div>
    </details>
  );
}

/** As 24 horas do dia, para ver quando o site enche. */
export function PorHora({ horas }: { horas: number[] }) {
  const max = Math.max(...horas), cheia = horas.indexOf(max), [aqui, setAqui] = useState<number | null>(null), h = aqui ?? cheia;
  if (!max) return <p className="vazio">Ainda não há visitas neste período.</p>;
  return (
    <figure className="grafico">
      <figcaption>Hora do dia <span>{aqui === null ? `Mais movimento: ${h}h às ${h + 1}h` : `${h}h às ${h + 1}h`}, com {contar(horas[h]!, 'visita', 'visitas')}</span></figcaption>
      <div className="colunas" onPointerLeave={() => setAqui(null)}>
        {horas.map((v, i) => <div key={i} className={i === h ? 'coluna escolhida' : 'coluna'} onPointerEnter={() => setAqui(i)} onPointerDown={() => setAqui(i)}><span style={{ height: `${(v / max) * 100}%` }} /></div>)}
      </div>
      <div className="horas" aria-hidden="true"><span>0h</span><span>6h</span><span>12h</span><span>18h</span><span>23h</span></div>
      <Tabela titulo="Visitas por hora do dia" colunas={['Hora', 'Visitas']} linhas={horas.map((v, i) => [`${i}h`, numero(v)])} />
    </figure>
  );
}

/** Uma lista em barras, da maior para a menor, com a parte que cada uma é do total. */
export function Barras({ titulo, itens, nome, quantos = 8, vazio }: { titulo: string; itens: Item[]; nome: (item: string) => string; quantos?: number; vazio: string }) {
  const [todas, setTodas] = useState(false), total = itens.reduce((s, i) => s + i.vezes, 0), max = itens[0]?.vezes ?? 0, lista = todas ? itens : itens.slice(0, quantos);
  return (
    <section className="barras">
      <h3>{titulo}</h3>
      {!total ? <p className="vazio">{vazio}</p> : <ol role="list">{lista.map(i => (
        <li key={i.item}><span className="nome-da-barra">{nome(i.item)}</span><span className="valor-da-barra">{numero(i.vezes)} <small>{Math.round((i.vezes / total) * 100)}%</small></span><span className="trilho" aria-hidden="true"><span style={{ width: `${(i.vezes / max) * 100}%` }} /></span></li>
      ))}</ol>}
      {itens.length > quantos && <button type="button" className="simples" onClick={() => setTodas(!todas)}>{todas ? 'Mostrar menos' : `Ver todas (${itens.length})`}</button>}
    </section>
  );
}

/** Quanto mudou contra o período anterior, com seta e palavra, e não só cor. */
export function Mudanca({ agora, antes }: { agora: number; antes: number | undefined }) {
  if (antes === undefined) return <small className="mudanca">Sem período anterior para comparar</small>;
  if (!antes) return <small className="mudanca">{agora ? 'Antes não havia nada' : 'Igual a antes'}</small>;
  const d = Math.round(((agora - antes) / antes) * 100);
  return <small className={`mudanca ${d > 0 ? 'subiu' : d < 0 ? 'desceu' : ''}`}>{d !== 0 && <svg viewBox="0 0 12 12" aria-hidden="true"><path d={d > 0 ? 'M6 2l4.500 7h-9z' : 'M6 10L1.500 3h9z'} /></svg>}{d ? `${numero(Math.abs(d))}% ${d > 0 ? 'a mais' : 'a menos'}` : 'Igual a antes'}</small>;
}
/** Os totais, que também escolhem o que o gráfico mostra. */
export function Totais({ total, antes, medida, escolher }: { total: Medidas; antes: Medidas | undefined; medida: Medida; escolher: (m: Medida) => void }) {
  return <div className="totais" role="group" aria-label="O que mostrar no gráfico">{(Object.keys(NOMES) as Medida[]).map(m => (
    <button key={m} type="button" aria-pressed={m === medida} onClick={() => escolher(m)}><span>{NOMES[m][0]}</span><strong>{numero(total[m])}</strong><Mudanca agora={total[m]} antes={antes?.[m]} /></button>
  ))}</div>;
}
