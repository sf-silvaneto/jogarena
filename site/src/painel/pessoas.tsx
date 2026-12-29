// Denúncias, Ranking, Apelidos e Presentes: as partes do painel que tratam de quem joga.
import { useRef, useState, type FormEvent } from 'react';
import { BICHOS, CONQUISTAS } from '../../../jogos/comum/album';
import type { Denuncia, Pessoa, RespostaNomes, RespostaPessoas, Resultado } from '../../../servidor/painel';
import { prontos } from '../jogos';
import { Recado } from '../Recado';
import { AcoesDaPessoa, buscarNoPainel, contar, dataDaHora, dataDoDia, deBrasilia, DoisToques, Falhou, nomeDaCarta, nomeDoJogo, numero, paraBrasilia, tempo, usePedido, type Agir, type Parte } from './pecas';

const motivos: Record<Denuncia['motivo'], string> = { ofensa: 'Ofensa', dados: 'Dados de alguém', pontos: 'Pontos falsos' };
const situacoes: Record<Resultado['situacao'], string> = { valida: 'vale', aceita: 'conferido, vale', suspeita: 'a conferir', removida: 'fora do ranking' };

export function Denuncias({ dados, agir, ocupado }: Parte) {
  const lista = dados.denuncias ?? [];
  return (
    <section className="cartao">
      <h2>Denúncias</h2>
      {!lista.length && <p className="vazio">Nenhuma denúncia para olhar.</p>}
      <ul role="list" className="linhas">{lista.map(d => (
        <li key={d.quem + d.motivo}>
          <p><strong translate="no">{d.apelido}</strong>{d.agora !== d.apelido && <> (hoje <span translate="no">{d.agora}</span>)</>}{d.removida ? ' (já fora do ranking)' : ''}<br />{motivos[d.motivo]}, {contar(d.vezes, 'vez', 'vezes')}<br /><span className="miudo">Desde {dataDaHora(d.desde)}</span></p>
          <div className="acoes"><button type="button" className="simples" disabled={ocupado} onClick={() => void agir({ acao: 'resolver', quem: d.quem }, 'Denúncia arquivada.')}>Está tudo bem</button><AcoesDaPessoa quem={d.quem} apelido={d.agora} removida={d.removida} agir={agir} ocupado={ocupado} /></div>
        </li>
      ))}</ul>
    </section>
  );
}

function LinhaDeResultado({ r, agir, ocupado, comNome }: { r: Resultado; agir: Agir; ocupado: boolean; comNome?: boolean }) {
  const qual = { quem: r.quem, dia: r.dia, jogo: r.jogo };
  return (
    <li>
      <p>{comNome && <><strong translate="no">{r.apelido}</strong><br /></>}{nomeDoJogo(r.jogo)}: <strong>{contar(r.pontos, 'ponto', 'pontos')}</strong> em {tempo(r.segundos)}<br /><span className="miudo">{dataDoDia(r.dia)}, {situacoes[r.situacao]}</span></p>
      <div className="acoes">
        {(r.situacao === 'suspeita' || r.situacao === 'removida') && <button type="button" className="simples" disabled={ocupado} onClick={() => void agir({ acao: 'aceitar', ...qual }, 'Resultado aceito.')}>Aceitar</button>}
        {r.situacao !== 'removida' && <DoisToques ocupado={ocupado} certeza="Tirar este resultado?" aoConfirmar={() => void agir({ acao: 'tirar', ...qual }, 'Resultado tirado do ranking.')}>Tirar</DoisToques>}
      </div>
    </li>
  );
}
export function Ranking({ dados, agir, ocupado }: Parte) {
  const lista = dados.suspeitas ?? [];
  return (
    <section className="cartao">
      <h2>Resultados a conferir</h2>
      <p>Passaram do que é comum no jogo e ficam fora da lista até você aceitar.</p>
      {!lista.length && <p className="vazio">Nenhum resultado para conferir.</p>}
      <ul role="list" className="linhas">{lista.map(r => <LinhaDeResultado key={r.quem + r.dia + r.jogo} r={r} agir={agir} ocupado={ocupado} comNome />)}</ul>
      <p className="miudo">Para tirar um resultado que já está na lista, procure a pessoa em Apelidos.</p>
    </section>
  );
}

export function Apelidos({ agir, ocupado }: Parte) {
  const [busca, setBusca] = useState(''), [pessoas, setPessoas] = useState<Pessoa[] | null>(null), [aberta, setAberta] = useState<{ quem: string; lista: Resultado[] } | null>(null), [falha, setFalha] = useState('');
  const nomes = usePedido<RespostaNomes>('/api/painel/nomes');
  const vez = useRef(0), pedir = (q: string) => buscarNoPainel<RespostaPessoas>(`/api/painel/pessoas?${q}`);
  /** Só a última pergunta muda a tela: a resposta de uma anterior pode chegar depois. */
  const tentar = async (fazer: (vale: () => boolean) => Promise<void>) => { const esta = ++vez.current, vale = () => esta === vez.current; setFalha(''); try { await fazer(vale); } catch { if (vale()) setFalha('Não deu para buscar. Tente de novo.'); } };
  const buscar = async (vale: () => boolean) => { const d = await pedir(`busca=${encodeURIComponent(busca)}`); if (vale()) setPessoas(d.pessoas ?? []); };
  const abrir = async (quem: string, vale: () => boolean) => { const d = await pedir(`quem=${encodeURIComponent(quem)}`); if (vale()) setAberta({ quem, lista: d.resultados ?? [] }); };
  const agirAqui: Agir = async (corpo, feito) => {
    const ok = await agir(corpo, feito);
    if (ok) { nomes.mudou(); if (pessoas) await tentar(async vale => { await buscar(vale); if (aberta) await abrir(aberta.quem, vale); }); }
    return ok;
  };
  return <>
    <section className="cartao">
      <h2>Procurar uma pessoa</h2>
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); void tentar(async vale => { await buscar(vale); if (vale()) setAberta(null); }); }}>
        <label htmlFor="p-busca">Parte do apelido (vazio mostra quem jogou por último)</label>
        <div className="lado-a-lado"><input id="p-busca" type="text" maxLength={24} autoComplete="off" value={busca} onChange={e => setBusca(e.target.value)} /><button className="botao">Procurar</button></div>
      </form>
      <Recado texto={falha} />
      {pessoas && !pessoas.length && <p role="status" className="vazio">Ninguém com esse apelido.</p>}
      <ul role="list" className="linhas">{pessoas?.map(p => (
        <li key={p.quem}>
          <p><strong translate="no">{p.apelido}</strong>{p.removida ? ' (fora do ranking)' : ''}<br /><span className="miudo">Jogou em {contar(p.dias, 'dia', 'dias')}; último dia: {dataDoDia(p.visto)}</span></p>
          <div className="acoes">
            <button type="button" className="simples" aria-expanded={aberta?.quem === p.quem} onClick={() => (aberta?.quem === p.quem ? setAberta(null) : void tentar(vale => abrir(p.quem, vale)))}>Resultados</button>
            <AcoesDaPessoa {...p} agir={agirAqui} ocupado={ocupado} />
            <DoisToques ocupado={ocupado} certeza={`Apagar ${p.apelido} e todos os resultados? Não tem volta.`} aoConfirmar={() => void agirAqui({ acao: 'apagar', quem: p.quem }, `${p.apelido} foi apagado do ranking.`)}>Apagar</DoisToques>
          </div>
          {aberta?.quem === p.quem && (aberta.lista.length ? <ul role="list" className="linhas dentro">{aberta.lista.map(r => <LinhaDeResultado key={`${r.dia}${r.jogo}`} r={r} agir={agirAqui} ocupado={ocupado} />)}</ul> : <p>Nenhum resultado.</p>)}
        </li>
      ))}</ul>
    </section>
    <section className="cartao">
      <h2>O que não pode em apelido</h2>
      <p>O site já barra ofensas comuns e telefones. Aqui você acrescenta o que ele não conhece. Acento, espaço e maiúscula não fazem diferença.</p>
      {nomes.falhou && <Falhou deNovo={nomes.mudou} />}
      <Barrar titulo="Palavras" ajuda="Nenhum apelido pode conter" acao="palavra" lista={nomes.dados?.palavras ?? []} vazio="Nenhuma palavra barrada por você." agir={agirAqui} ocupado={ocupado} />
      {!!nomes.dados?.atingidos?.length && <>
        <h3>Já no ranking com uma dessas palavras</h3>
        <ul role="list" className="linhas">{nomes.dados.atingidos.map(p => <li key={p.quem}><p><strong translate="no">{p.apelido}</strong>{p.removida ? ' (fora do ranking)' : ''}</p><div className="acoes"><AcoesDaPessoa {...p} agir={agirAqui} ocupado={ocupado} /></div></li>)}</ul>
      </>}
      <Barrar titulo="Apelidos inteiros" ajuda="Este apelido não pode" acao="nome" lista={nomes.dados?.nomes ?? []} vazio="Nenhum apelido barrado. Os que você trocar entram aqui." agir={agirAqui} ocupado={ocupado} />
    </section>
  </>;
}
function Barrar({ titulo, ajuda, acao, lista, vazio, agir, ocupado }: { titulo: string; ajuda: string; acao: 'palavra' | 'nome'; lista: string[]; vazio: string; agir: Agir; ocupado: boolean }) {
  const [texto, setTexto] = useState('');
  return <>
    <h3>{titulo}</h3>
    <form onSubmit={e => { e.preventDefault(); void agir({ acao: `barrar-${acao}`, texto }, 'Barrado.').then(ok => { if (ok) setTexto(''); }); }}>
      <label htmlFor={`p-barrar-${acao}`}>{ajuda}</label>
      <div className="lado-a-lado"><input id={`p-barrar-${acao}`} type="text" maxLength={24} autoComplete="off" value={texto} onChange={e => setTexto(e.target.value)} /><button className="botao escuro" disabled={ocupado || !texto.trim()}>Barrar</button></div>
    </form>
    {lista.length ? <ul role="list" className="etiquetas-do-painel">{lista.map(p => <li key={p}><span translate="no">{p}</span><button type="button" disabled={ocupado} aria-label={`Liberar ${p}`} onClick={() => void agir({ acao: `liberar-${acao}`, texto: p }, `“${p}” está liberado.`)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button></li>)}</ul> : <p className="vazio">{vazio}</p>}
  </>;
}

export function PresentesDados({ dados, agir, ocupado }: Parte) {
  const [carta, setCarta] = useState(''), [todos, setTodos] = useState(true), [para, setPara] = useState(''), [recado, setRecado] = useState(''), [quando, setQuando] = useState(''), [agora] = useState(Date.now);
  const pronto = !!carta && (todos || !!para.trim()), quem = todos ? 'todo mundo' : para;
  const dar = async () => { if (await agir({ acao: 'presentear', carta, recado, ...(todos ? {} : { para }), ...(quando ? { quando: deBrasilia(quando) } : {}) }, quando ? 'Presente agendado.' : 'Presente enviado.')) { setCarta(''); setRecado(''); setPara(''); setQuando(''); } };
  return <>
    <section className="cartao">
      <h2>Dar um presente</h2>
      <p>A pessoa recebe a carta na próxima vez que abrir o site, em até 30 dias. Só o apelido de quem está no ranking pode receber sozinho.</p>
      <label htmlFor="p-carta">Carta</label>
      <select id="p-carta" value={carta} onChange={e => setCarta(e.target.value)}>
        <option value="">Escolha</option>
        <optgroup label="Bichos">{BICHOS.map(b => <option key={b.id} value={b.id}>{b.nome}</option>)}</optgroup>
        <optgroup label="Conquistas gerais">{CONQUISTAS.filter(c => !c.jogo).map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}</optgroup>
        {prontos.map(j => <optgroup key={j.id} label={j.nome}>{CONQUISTAS.filter(c => c.jogo === j.id).map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}</optgroup>)}
      </select>
      <fieldset>
        <legend>Para quem?</legend>
        <label className="marcar"><input type="radio" name="p-para" checked={todos} onChange={() => setTodos(true)} /> Todo mundo</label>
        <label className="marcar"><input type="radio" name="p-para" checked={!todos} onChange={() => setTodos(false)} /> Uma pessoa do ranking</label>
      </fieldset>
      {!todos && <><label htmlFor="p-para">Apelido, igual ao do ranking</label><input id="p-para" type="text" maxLength={24} autoComplete="off" value={para} onChange={e => setPara(e.target.value)} /></>}
      <label htmlFor="p-bilhete">Recado (opcional)</label>
      <textarea id="p-bilhete" rows={2} maxLength={140} value={recado} onChange={e => setRecado(e.target.value)} />
      <label htmlFor="p-quando">Entregar em (vazio entrega agora)</label>
      <input id="p-quando" type="datetime-local" min={paraBrasilia(agora)} value={quando} onChange={e => setQuando(e.target.value)} />
      <div className="acoes">{pronto ? <DoisToques classe="botao" ocupado={ocupado} certeza={`Dar “${nomeDaCarta(carta)}” para ${quem}${quando ? `, em ${dataDaHora(deBrasilia(quando))}` : ''}?`} aoConfirmar={() => void dar()}>{quando ? 'Agendar presente' : 'Enviar presente'}</DoisToques> : <span className="miudo">Escolha a carta e quem recebe.</span>}</div>
    </section>
    <section className="cartao">
      <h2>Enviados e agendados</h2>
      {!dados.presentes?.length && <p className="vazio">Nenhum presente ainda.</p>}
      <ul role="list" className="linhas">{dados.presentes?.map(p => { const espera = p.quando > Date.now(); return (
        <li key={p.id}><p><strong>{nomeDaCarta(p.carta)}</strong> para {p.para ? <span translate="no">{p.para}</span> : 'todo mundo'}<br />{espera ? 'Agendado' : p.para ? (p.receberam ? 'Já recebeu' : 'Ainda não recebeu') : `${numero(p.receberam)} ${p.receberam === 1 ? 'aparelho recebeu' : 'aparelhos receberam'}`}<br /><span className="miudo">{dataDaHora(p.quando)}{p.recado && `, “${p.recado}”`}</span></p>
          <div className="acoes"><DoisToques ocupado={ocupado} certeza={espera ? 'Cancelar este presente?' : 'Cancelar para quem ainda não recebeu?'} aoConfirmar={() => void agir({ acao: 'tirar-presente', id: p.id }, espera ? 'Presente cancelado.' : 'Presente cancelado. Quem já recebeu fica com ele.')}>Cancelar</DoisToques></div></li>
      ); })}</ul>
    </section>
  </>;
}
