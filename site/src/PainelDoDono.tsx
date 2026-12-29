// O painel por dentro. Cada ação vai para /api/painel, que confere de novo quem é e devolve tudo atualizado.
import { useState, type FormEvent, type ReactNode } from 'react';
import { BICHOS, CONQUISTAS } from '../../jogos/comum/album';
import type { Denuncia, Pessoa, RespostaPainel, RespostaPessoas, Resultado } from '../../servidor/painel';
import { chamar } from './conta';
import { useGuardado } from './desafio';
import { prontos } from './jogos';
import { Recado } from './Recado';

type Agir = (corpo: Record<string, unknown>, feito: string) => Promise<boolean>;
const ABAS = [['denuncias', 'Denúncias'], ['site', 'Site'], ['jogos', 'Jogos'], ['ranking', 'Ranking'], ['apelidos', 'Apelidos'], ['presentes', 'Presentes'], ['numeros', 'Números']] as const;
type Aba = (typeof ABAS)[number][0];
const numero = new Intl.NumberFormat('pt-BR'), nomeDoJogo = (id: string) => prontos.find(j => j.id === id)?.nome ?? id;
const motivos: Record<Denuncia['motivo'], string> = { ofensa: 'Ofensa', dados: 'Dados de alguém', pontos: 'Pontos falsos' };
const situacoes: Record<Resultado['situacao'], string> = { valida: 'vale', aceita: 'conferido, vale', suspeita: 'a conferir', removida: 'fora do ranking' };
/** Dia do desafio (contado desde 1970) e hora do servidor, os dois na data de Brasília. */
const dataDoDia = (dia: number) => new Date(dia * 86_400_000).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
const dataDaHora = (ms: number) => new Date(ms).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' });
const tempo = (s: number) => (s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`);

/** O que não tem volta fácil pede um segundo toque. */
function DoisToques({ children, certeza, aoConfirmar, ocupado }: { children: ReactNode; certeza: string; aoConfirmar: () => void; ocupado: boolean }) {
  const [pediu, pedir] = useState(false);
  if (!pediu) return <button type="button" className="simples" disabled={ocupado} onClick={() => pedir(true)}>{children}</button>;
  return <span className="certeza" role="group" aria-label={certeza}><span>{certeza}</span>
    <button type="button" className="simples risco" autoFocus disabled={ocupado} onClick={() => { pedir(false); aoConfirmar(); }}>Sim</button>
    <button type="button" className="simples" onClick={() => pedir(false)}>Não</button></span>;
}
function AcoesDaPessoa({ quem, apelido, removida, agir, ocupado }: { quem: string; apelido: string; removida: number; agir: Agir; ocupado: boolean }) {
  return <>
    <DoisToques ocupado={ocupado} certeza={`Trocar o nome “${apelido}” por um sorteado?`} aoConfirmar={() => void agir({ acao: 'trocar-nome', quem }, 'Nome trocado. O antigo não volta a ser aceito.')}>Trocar o nome</DoisToques>
    {removida ? <button type="button" className="simples" disabled={ocupado} onClick={() => void agir({ acao: 'mostrar', quem }, `${apelido} voltou ao ranking.`)}>Pôr de volta no ranking</button>
      : <DoisToques ocupado={ocupado} certeza={`Tirar ${apelido} do ranking?`} aoConfirmar={() => void agir({ acao: 'esconder', quem }, `${apelido} saiu do ranking. Dá para desfazer em Apelidos.`)}>Tirar do ranking</DoisToques>}
  </>;
}
function LinhaDeResultado({ r, agir, ocupado, comNome }: { r: Resultado; agir: Agir; ocupado: boolean; comNome?: boolean }) {
  const qual = { quem: r.quem, dia: r.dia, jogo: r.jogo };
  return (
    <li>
      <p>{comNome && <><strong translate="no">{r.apelido}</strong><br /></>}{nomeDoJogo(r.jogo)}: <strong>{numero.format(r.pontos)} {r.pontos === 1 ? 'ponto' : 'pontos'}</strong> em {tempo(r.segundos)}<br /><span className="miudo">{dataDoDia(r.dia)}, {situacoes[r.situacao]}</span></p>
      <div className="acoes">
        {(r.situacao === 'suspeita' || r.situacao === 'removida') && <button type="button" className="simples" disabled={ocupado} onClick={() => void agir({ acao: 'aceitar', ...qual }, 'Resultado aceito.')}>Aceitar</button>}
        {r.situacao !== 'removida' && <DoisToques ocupado={ocupado} certeza="Tirar este resultado?" aoConfirmar={() => void agir({ acao: 'tirar', ...qual }, 'Resultado tirado do ranking.')}>Tirar</DoisToques>}
      </div>
    </li>
  );
}

function Site({ dados, agir, ocupado }: { dados: RespostaPainel; agir: Agir; ocupado: boolean }) {
  const a = dados.ajustes!, [recado, setRecado] = useState(a.recado), [aviso, setAviso] = useState(a.aviso), passe = useGuardado('jogarena.passe') === '1';
  const trocarPasse = () => {
    try { if (passe) localStorage.removeItem('jogarena.passe'); else localStorage.setItem('jogarena.passe', '1'); } catch { /* aba anônima: fica como está */ }
    window.dispatchEvent(new Event('jogarena:guardado'));
  };
  return <>
    <h2>Manutenção</h2>
    <p>{a.manutencao ? <strong>O site está fechado para todos.</strong> : 'O site está aberto.'} Na manutenção, só ficam abertas as páginas de contato, denúncia, privacidade e termos.</p>
    <label htmlFor="p-recado">O que a tela de manutenção diz (opcional)</label>
    <textarea id="p-recado" rows={3} maxLength={200} value={recado} onChange={e => setRecado(e.target.value)} />
    <div className="acoes">
      {a.manutencao ? <>
        <button type="button" className="botao" disabled={ocupado} onClick={() => void agir({ acao: 'ajustes', ...a, recado, manutencao: false }, 'Site aberto.')}>Abrir o site</button>
        <button type="button" className="simples" disabled={ocupado} onClick={() => void agir({ acao: 'ajustes', ...a, recado }, 'Texto guardado.')}>Guardar o texto</button>
      </> : <DoisToques ocupado={ocupado} certeza="Fechar o site para todos?" aoConfirmar={() => void agir({ acao: 'ajustes', ...a, recado, manutencao: true }, 'Site em manutenção.')}>Fechar para manutenção</DoisToques>}
    </div>
    <p className="miudo">{passe ? 'Este aparelho vê o site aberto, com todos os jogos, mesmo quando está fechado para os outros.' : 'Quer ver o site por dentro enquanto ele está fechado?'}</p>
    <button type="button" className="simples" aria-pressed={passe} onClick={trocarPasse}>{passe ? 'Voltar a ver como todo mundo' : 'Ver tudo aberto neste aparelho'}</button>
    <h2>Aviso no alto do site</h2>
    <label htmlFor="p-aviso">Texto do aviso, em todas as páginas do site</label>
    <textarea id="p-aviso" rows={3} maxLength={200} value={aviso} onChange={e => setAviso(e.target.value)} />
    <div className="acoes">
      <button type="button" className="botao" disabled={ocupado || !aviso.trim()} onClick={() => void agir({ acao: 'ajustes', ...a, aviso }, 'Aviso no ar.')}>Mostrar o aviso</button>
      {a.aviso && <button type="button" className="simples" disabled={ocupado} onClick={() => { setAviso(''); void agir({ acao: 'ajustes', ...a, aviso: '' }, 'Aviso tirado.'); }}>Tirar o aviso</button>}
    </div>
  </>;
}
function Jogos({ dados, agir, ocupado }: { dados: RespostaPainel; agir: Agir; ocupado: boolean }) {
  const a = dados.ajustes!;
  return <>
    <h2>Jogos no ar</h2>
    <p>Ao desligar um jogo, saem junto a página, a carta, as conquistas e o ranking dele. O que cada pessoa já ganhou fica guardado e volta quando você religar.</p>
    <ul role="list" className="linhas">{prontos.map(j => { const fora = a.fora.includes(j.id); return (
      <li key={j.id}><button type="button" className="chave" aria-pressed={!fora} disabled={ocupado}
        onClick={() => void agir({ acao: 'ajustes', ...a, fora: fora ? a.fora.filter(x => x !== j.id) : [...a.fora, j.id] }, fora ? `${j.nome} está no ar.` : `${j.nome} saiu do ar.`)}><span>{j.nome}<small>{fora ? 'Fora do ar' : 'No ar'}</small></span></button></li>
    ); })}</ul>
  </>;
}
function Apelidos({ agir, ocupado }: { agir: Agir; ocupado: boolean }) {
  const [busca, setBusca] = useState(''), [pessoas, setPessoas] = useState<Pessoa[] | null>(null), [aberta, setAberta] = useState<{ quem: string; lista: Resultado[] } | null>(null), [falha, setFalha] = useState('');
  const pedir = async (q: string) => {
    const r = await fetch(`/api/painel/pessoas?${q}`), d = (await r.json()) as RespostaPessoas & { erro?: { mensagem: string } };
    if (!r.ok) throw new Error(d.erro?.mensagem);
    return d;
  };
  const tentar = async (fazer: () => Promise<void>) => { setFalha(''); try { await fazer(); } catch { setFalha('Não deu para buscar. Tente de novo; se continuar, entre outra vez no painel.'); } };
  const procurar = () => tentar(async () => { setPessoas((await pedir(`busca=${encodeURIComponent(busca)}`)).pessoas ?? []); setAberta(null); });
  const verResultados = (quem: string) => tentar(async () => setAberta({ quem, lista: (await pedir(`quem=${encodeURIComponent(quem)}`)).resultados ?? [] }));
  const agirAqui: Agir = async (corpo, feito) => {
    const ok = await agir(corpo, feito);
    if (ok) await tentar(async () => { setPessoas((await pedir(`busca=${encodeURIComponent(busca)}`)).pessoas ?? []); if (aberta) setAberta({ quem: aberta.quem, lista: (await pedir(`quem=${encodeURIComponent(aberta.quem)}`)).resultados ?? [] }); });
    return ok;
  };
  return <>
    <h2>Apelidos</h2>
    <form onSubmit={(e: FormEvent) => { e.preventDefault(); void procurar(); }}>
      <label htmlFor="p-busca">Parte do apelido (vazio mostra quem jogou por último)</label>
      <input id="p-busca" type="text" maxLength={24} autoComplete="off" value={busca} onChange={e => setBusca(e.target.value)} />
      <div className="acoes"><button className="botao">Procurar</button></div>
    </form>
    <Recado texto={falha} />
    {pessoas && !pessoas.length && <p role="status">Ninguém com esse apelido.</p>}
    <ul role="list" className="linhas">{pessoas?.map(p => (
      <li key={p.quem}>
        <p><strong translate="no">{p.apelido}</strong>{p.removida ? ' (fora do ranking)' : ''}<br /><span className="miudo">Jogou em {p.dias} {p.dias === 1 ? 'dia' : 'dias'}; último dia: {dataDoDia(p.visto)}</span></p>
        <div className="acoes">
          <button type="button" className="simples" aria-expanded={aberta?.quem === p.quem} onClick={() => (aberta?.quem === p.quem ? setAberta(null) : void verResultados(p.quem))}>Resultados</button>
          <AcoesDaPessoa {...p} agir={agirAqui} ocupado={ocupado} />
          <DoisToques ocupado={ocupado} certeza={`Apagar ${p.apelido} e todos os resultados? Não tem volta.`} aoConfirmar={() => void agirAqui({ acao: 'apagar', quem: p.quem }, `${p.apelido} foi apagado do ranking.`)}>Apagar</DoisToques>
        </div>
        {aberta?.quem === p.quem && (aberta.lista.length ? <ul role="list" className="linhas dentro">{aberta.lista.map(r => <LinhaDeResultado key={`${r.dia}${r.jogo}`} r={r} agir={agirAqui} ocupado={ocupado} />)}</ul> : <p>Nenhum resultado.</p>)}
      </li>
    ))}</ul>
  </>;
}
function PresentesDados({ dados, agir, ocupado }: { dados: RespostaPainel; agir: Agir; ocupado: boolean }) {
  const [carta, setCarta] = useState(''), [todos, setTodos] = useState(true), [para, setPara] = useState(''), [recado, setRecado] = useState('');
  const nome = (id: string) => [...BICHOS, ...CONQUISTAS].find(c => c.id === id)?.nome ?? id, pronto = !!carta && (todos || !!para.trim());
  const dar = async () => { if (await agir({ acao: 'presentear', carta, recado, ...(todos ? {} : { para }) }, 'Presente enviado.')) { setCarta(''); setRecado(''); setPara(''); } };
  return <>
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
    <div className="acoes">{pronto ? <DoisToques ocupado={ocupado} certeza={`Dar “${nome(carta)}” para ${todos ? 'todo mundo' : para}?`} aoConfirmar={() => void dar()}>Enviar presente</DoisToques> : <span className="miudo">Escolha a carta e quem recebe.</span>}</div>
    {!!dados.presentes?.length && <><h2>Enviados</h2><ul role="list" className="linhas">{dados.presentes.map(p => (
      <li key={p.id}><p><strong>{nome(p.carta)}</strong> para {p.para ? <span translate="no">{p.para}</span> : 'todo mundo'}<br /><span className="miudo">{dataDaHora(p.quando)}{p.recado && `, “${p.recado}”`}</span></p>
        <div className="acoes"><DoisToques ocupado={ocupado} certeza="Cancelar para quem ainda não recebeu?" aoConfirmar={() => void agir({ acao: 'tirar-presente', id: p.id }, 'Presente cancelado. Quem já recebeu fica com ele.')}>Cancelar</DoisToques></div></li>
    ))}</ul></>}
  </>;
}

export function PainelDoDono({ inicio, aoSair }: { inicio: RespostaPainel; aoSair: () => void }) {
  const [dados, setDados] = useState(inicio), [aba, setAba] = useState<Aba>('denuncias'), [ocupado, setOcupado] = useState(false), [recado, setRecado] = useState<{ texto: string; bom: boolean }>({ texto: '', bom: true });
  const agir: Agir = async (corpo, feito) => {
    setOcupado(true); setRecado({ texto: '', bom: true });
    try {
      const r = await chamar('POST', '/api/painel', corpo), d = (await r.json()) as RespostaPainel & { erro?: { mensagem: string } };
      if (r.status === 401) { aoSair(); return false; }
      if (!r.ok) { setRecado({ texto: d.erro?.mensagem ?? 'Não deu certo. Tente de novo.', bom: false }); return false; }
      if (!d.entrou) { aoSair(); return true; }
      setDados(d); setRecado({ texto: feito, bom: true });
      return true;
    } catch { setRecado({ texto: 'Não deu para falar com o servidor. Confira a internet e tente de novo.', bom: false }); return false; } finally { setOcupado(false); }
  };
  const denuncias = dados.denuncias ?? [], suspeitas = dados.suspeitas ?? [], n = dados.numeros, conta: Partial<Record<Aba, number>> = { denuncias: denuncias.length, ranking: suspeitas.length, jogos: dados.ajustes!.fora.length };
  return <>
    {dados.ajustes!.manutencao && <p className="fechado"><strong>O site está em manutenção.</strong> Abra de novo na aba Site.</p>}
    <div className="abas" role="group" aria-label="Partes do painel">{ABAS.map(([id, nome]) => <button key={id} type="button" aria-pressed={aba === id} onClick={() => { setAba(id); setRecado({ texto: '', bom: true }); }}>{nome}{conta[id] ? <b>{conta[id]}<span className="so-leitor">{id === 'jogos' ? ' fora do ar' : ' para ver'}</span></b> : null}</button>)}</div>
    <section className="cartao">
      <Recado texto={recado.texto} tom={recado.bom ? 'certo' : 'erro'} />
      {aba === 'denuncias' && <>
        <h2>Denúncias</h2>
        {!denuncias.length && <p>Nenhuma denúncia para olhar.</p>}
        <ul role="list" className="linhas">{denuncias.map(d => (
          <li key={d.quem + d.motivo}>
            <p><strong translate="no">{d.apelido}</strong>{d.agora !== d.apelido && <> (hoje <span translate="no">{d.agora}</span>)</>}{d.removida ? ' (já fora do ranking)' : ''}<br />{motivos[d.motivo]}, {d.vezes} {d.vezes === 1 ? 'vez' : 'vezes'}<br /><span className="miudo">Desde {dataDaHora(d.desde)}</span></p>
            <div className="acoes"><button type="button" className="simples" disabled={ocupado} onClick={() => void agir({ acao: 'resolver', quem: d.quem }, 'Denúncia arquivada.')}>Está tudo bem</button><AcoesDaPessoa quem={d.quem} apelido={d.agora} removida={d.removida} agir={agir} ocupado={ocupado} /></div>
          </li>
        ))}</ul>
      </>}
      {aba === 'site' && <Site dados={dados} agir={agir} ocupado={ocupado} />}
      {aba === 'jogos' && <Jogos dados={dados} agir={agir} ocupado={ocupado} />}
      {aba === 'ranking' && <>
        <h2>Resultados a conferir</h2>
        <p>Passaram do que é comum no jogo e ficam fora da lista até você aceitar.</p>
        {!suspeitas.length && <p>Nenhum resultado para conferir.</p>}
        <ul role="list" className="linhas">{suspeitas.map(r => <LinhaDeResultado key={r.quem + r.dia + r.jogo} r={r} agir={agir} ocupado={ocupado} comNome />)}</ul>
        <p className="miudo">Para tirar um resultado que já está na lista, procure a pessoa em Apelidos.</p>
      </>}
      {aba === 'apelidos' && <Apelidos agir={agir} ocupado={ocupado} />}
      {aba === 'presentes' && <PresentesDados dados={dados} agir={agir} ocupado={ocupado} />}
      {aba === 'numeros' && n && <>
        <h2>Números</h2>
        <p>{numero.format(n.pessoas)} no ranking, {numero.format(n.contas)} com conta e {numero.format(n.barrados)} {n.barrados === 1 ? 'nome barrado' : 'nomes barrados'}.</p>
        <div className="rolar" tabIndex={0} role="region" aria-label="Partidas por jogo"><table><caption>Partidas por jogo</caption><thead><tr><th scope="col">Jogo</th><th scope="col">Hoje</th><th scope="col">Semana</th><th scope="col">Total</th></tr></thead>
          <tbody>{n.jogadas.map(j => <tr key={j.jogo}><th scope="row">{nomeDoJogo(j.jogo)}</th><td>{numero.format(j.hoje)}</td><td>{numero.format(j.semana)}</td><td>{numero.format(j.tudo)}</td></tr>)}</tbody></table></div>
      </>}
    </section>
    <p className="miudo">O que você muda chega a todos em até dois minutos.</p>
    <button type="button" className="simples" disabled={ocupado} onClick={() => void agir({ acao: 'sair' }, '')}>Sair do painel</button>
  </>;
}
