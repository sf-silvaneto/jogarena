// Resumo, Visitas e Jogos: as partes do painel que mostram números. Quem conta é servidor/contagem.ts, sem saber quem é a pessoa.
import { useEffect, useState } from 'react';
import type { Medida, PeriodoDoPainel, RespostaNumeros } from '../../../servidor/numeros';
import type { Origem } from '../../../servidor/contagem';
import { prontos } from '../jogos';
import { Barras, Evolucao, Mudanca, PorHora, Totais } from './graficos';
import { contar, dataDaHora, dataDoDia, Falhou, nomeDaPagina, nomeDoJogo, numero, tempo, usePedido, type Parte } from './pecas';
import { dizerAgendado } from './site';
import type { Aba } from './PainelDoDono';

const PERIODOS: [PeriodoDoPainel, string][] = [['hoje', 'Hoje'], ['7dias', '7 dias'], ['30dias', '30 dias'], ['12semanas', '12 semanas'], ['12meses', '12 meses'], ['tudo', 'Desde o começo']];
const ORIGENS: Record<Origem, string> = { direto: 'Direto, pelo endereço', busca: 'Google e outras buscas', whatsapp: 'WhatsApp', convite: 'Convite de um amigo', redes: 'Redes sociais', outro: 'Outros sites' };
const APARELHOS: Record<string, string> = { celular: 'Celular', computador: 'Computador', tablet: 'Tablet' };

function useNumeros(periodo: PeriodoDoPainel) {
  const pedido = usePedido<RespostaNumeros>(`/api/painel/numeros?periodo=${periodo}`), { mudou } = pedido;
  // Com o painel aberto e à vista, os números de hoje andam sozinhos. Os outros leem muitas linhas do banco e mudam pouco.
  useEffect(() => { if (periodo !== 'hoje') return; const r = setInterval(() => { if (!document.hidden) mudou(); }, 60_000); return () => clearInterval(r); }, [mudou, periodo]);
  // Se a troca de período falhar, os números do anterior não podem ficar embaixo do botão novo.
  return !pedido.buscando && pedido.dados && pedido.dados.periodo !== periodo ? { ...pedido, dados: null } : pedido;
}
function Periodos({ periodo, escolher }: { periodo: PeriodoDoPainel; escolher: (p: PeriodoDoPainel) => void }) {
  return <div className="periodos" role="group" aria-label="Período">{PERIODOS.map(([p, nome]) => <button key={p} type="button" aria-pressed={p === periodo} onClick={() => escolher(p)}>{nome}</button>)}</div>;
}
const Esqueleto = () => <div className="esqueleto" role="status"><span className="so-leitor">Buscando os números…</span></div>;
/** Quando a contagem começou, para ninguém ler um período pela metade como queda. */
function Desde({ n }: { n: RespostaNumeros }) {
  if (n.desde == null) return <p className="miudo">A contagem começa na primeira visita. Suas próprias visitas não entram.</p>;
  return <p className="miudo">Contando desde {dataDoDia(n.desde)}. {n.compara ? 'A comparação é com o período anterior, até esta mesma hora.' : n.periodo !== 'tudo' && 'A comparação aparece quando houver um período anterior inteiro.'} Suas próprias visitas não entram.</p>;
}
function Principal({ n, medida, escolher }: { n: RespostaNumeros; medida: Medida; escolher: (m: Medida) => void }) {
  return <>
    <Totais total={n.total!} antes={n.antes} medida={medida} escolher={escolher} />
    <Evolucao serie={n.serie!} grao={n.grao!} medida={medida} />
    {medida === 'pessoas' && <p className="miudo">Pessoas são aparelhos diferentes em cada dia. Quem volta em outro dia conta de novo.</p>}
    {medida === 'visitas' && <p className="miudo">Uma visita é cada chegada ao site. Passar de uma página para outra não soma.</p>}
  </>;
}

export function Resumo({ dados, ir }: Parte & { ir: (a: Aba) => void }) {
  const { dados: n, falhou, mudou } = useNumeros('hoje'), [medida, setMedida] = useState<Medida>('visitas'), a = dados.ajustes!;
  const erros = (dados.erros ?? []).reduce((s, e) => s + e.hoje, 0), proximo = a.agenda[0], jogos = n?.jogos?.filter(j => j.comecou) ?? [];
  const pedem: [Aba, string][] = [];
  if (a.manutencao) pedem.push(['site', 'O site está em manutenção']);
  if (a.semRanking) pedem.push(['site', 'O ranking está desligado']);
  if (a.semLogin) pedem.push(['site', 'A entrada com Google está desligada']);
  if (dados.denuncias?.length) pedem.push(['denuncias', contar(dados.denuncias.length, 'denúncia para olhar', 'denúncias para olhar')]);
  if (dados.suspeitas?.length) pedem.push(['ranking', contar(dados.suspeitas.length, 'resultado para conferir', 'resultados para conferir')]);
  if (erros) pedem.push(['erros', `${contar(erros, 'erro', 'erros')} hoje`]);
  if (a.fora.length) pedem.push(['jogos', contar(a.fora.length, 'jogo fora do ar', 'jogos fora do ar')]);
  return <>
    <section className="cartao">
      <h2>Hoje</h2>
      {pedem.length ? <ul role="list" className="pedem">{pedem.map(([aba, texto]) => <li key={texto}><button type="button" onClick={() => ir(aba)}>{texto}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></button></li>)}</ul> : <p className="tudo-bem">Nada esperando por você.</p>}
      {falhou && !n ? <Falhou deNovo={mudou} /> : !n ? <Esqueleto /> : <><Principal n={n} medida={medida} escolher={setMedida} /><Desde n={n} /></>}
    </section>
    <div className="dupla">
      <section className="cartao">{n && <Barras titulo="Jogos de hoje" quantos={5} itens={jogos.map(j => ({ item: j.jogo, vezes: j.comecou }))} nome={nomeDoJogo} vazio="Ninguém jogou ainda hoje." />}</section>
      <section className="cartao">
        <h3>A seguir</h3>
        {proximo ? <p><strong>{dataDaHora(proximo.quando)}</strong><br />{dizerAgendado(proximo)}</p> : <p className="vazio">Nada na agenda.</p>}
        <button type="button" className="simples" onClick={() => ir('agenda')}>{proximo ? 'Abrir a agenda' : 'Agendar uma mudança'}</button>
        <dl className="contas"><div><dt>No ranking</dt><dd>{numero(dados.numeros?.pessoas ?? 0)}</dd></div><div><dt>Com conta</dt><dd>{numero(dados.numeros?.contas ?? 0)}</dd></div></dl>
      </section>
    </div>
  </>;
}

export function Visitas({ dados }: Parte) {
  const [periodo, setPeriodo] = useState<PeriodoDoPainel>('7dias'), [medida, setMedida] = useState<Medida>('visitas'), { dados: n, falhou, buscando, mudou } = useNumeros(periodo);
  return <>
    <Periodos periodo={periodo} escolher={setPeriodo} />
    {dados.cheia && <p className="fechado">A contagem de hoje passou do que cabe no plano gratuito e parou até as 21h. O site e os jogos seguem normais.</p>}
    {falhou && <Falhou deNovo={mudou} />}
    {!n ? !falhou && <Esqueleto /> : <div className={buscando && n.periodo !== periodo ? 'buscando' : undefined}>
      <section className="cartao"><h2>Visitas</h2><Principal n={n} medida={medida} escolher={setMedida} /><Desde n={n} /></section>
      <section className="cartao"><h2>Quando o site enche</h2><PorHora horas={n.horas!} /></section>
      <div className="dupla">
        <section className="cartao"><Barras titulo="De onde vieram" itens={n.origens!} nome={o => ORIGENS[o as Origem] ?? o} vazio="Ainda não há visitas neste período." /></section>
        <section className="cartao"><Barras titulo="Aparelho" itens={n.aparelhos!} nome={o => APARELHOS[o] ?? o} vazio="Ainda não há visitas neste período." /></section>
      </div>
      <section className="cartao"><Barras titulo="Páginas mais abertas" itens={n.paginas!} nome={nomeDaPagina} quantos={10} vazio="Nenhuma página aberta neste período." /></section>
    </div>}
  </>;
}

const parteDe = (n: number, total: number) => (total ? `${Math.min(100, Math.round((n / total) * 100))}%` : '–');
export function Jogos({ dados, agir, ocupado }: Parte) {
  const [periodo, setPeriodo] = useState<PeriodoDoPainel>('7dias'), { dados: n, falhou, buscando, mudou } = useNumeros(periodo), a = dados.ajustes!;
  const jogos = n?.jogos ?? prontos.map(j => ({ jogo: j.id, comecou: 0, antes: 0, terminou: 0, venceu: 0, segundos: 0, sempre: 0 })), max = Math.max(1, ...jogos.map(j => j.comecou));
  return <>
    <Periodos periodo={periodo} escolher={setPeriodo} />
    {falhou && <Falhou deNovo={mudou} />}
    <section className={`cartao${buscando && n?.periodo !== periodo ? ' buscando' : ''}`}>
      <h2>Jogos</h2>
      <p>Ao desligar um jogo, saem junto a página, a carta, as conquistas e o ranking dele. O que cada pessoa já ganhou fica guardado e volta quando você religar.</p>
      <ul role="list" className="jogos-do-painel">{jogos.flatMap(x => { const j = prontos.find(p => p.id === x.jogo); if (!j) return []; const fora = a.fora.includes(j.id); return (
        <li key={j.id}>
          <img src={j.miniatura} alt="" width={96} height={72} loading="lazy" />
          <div className="jogo-e-chave"><button type="button" className="chave" aria-pressed={!fora} disabled={ocupado}
            onClick={() => void agir({ acao: 'ajustes', [fora ? 'por' : 'tirar']: [j.id] }, fora ? `${j.nome} está no ar.` : `${j.nome} saiu do ar.`)}><span>{j.nome}<small>{fora ? 'Fora do ar' : a.destaque === j.id ? 'No ar, em destaque' : 'No ar'}</small></span></button></div>
          <div className="partidas"><span><strong>{n ? numero(x.comecou) : '–'}</strong> {x.comecou === 1 ? 'partida' : 'partidas'}</span>{n?.compara && <Mudanca agora={x.comecou} antes={x.antes} />}<span className="trilho" aria-hidden="true"><span style={{ width: `${(x.comecou / max) * 100}%` }} /></span></div>
          <dl><div><dt>Vão até o fim</dt><dd>{parteDe(x.terminou, x.comecou)}</dd></div><div><dt>Tempo médio</dt><dd>{x.terminou ? tempo(x.segundos / x.terminou) : '–'}</dd></div><div><dt>Desafios vencidos</dt><dd>{n ? numero(x.venceu) : '–'}</dd></div><div><dt>Desde sempre</dt><dd>{n ? numero(x.sempre) : '–'}</dd></div></dl>
        </li>
      ); })}</ul>
      <p className="miudo">O tempo médio é das partidas que chegaram à tela de resultado, sem contar as pausas. Recomeçar em menos de um minuto não soma partida nova.</p>
      {n && <Desde n={n} />}
    </section>
  </>;
}
