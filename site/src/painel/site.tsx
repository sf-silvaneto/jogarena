// Site e Agenda: o que muda para todo mundo, na hora ou com data marcada.
import { useState, type FormEvent } from 'react';
import type { Agendado, Fazer } from '../../../servidor/ajustes';
import { useGuardado } from '../desafio';
import { prontos } from '../jogos';
import { dataDaHora, deBrasilia, DoisToques, nomeDoJogo, paraBrasilia, type Parte } from './pecas';

function Chave({ ligado, nome, sim, nao, trocar, ocupado }: { ligado: boolean; nome: string; sim: string; nao: string; trocar: () => void; ocupado: boolean }) {
  return <button type="button" className="chave" aria-pressed={ligado} disabled={ocupado} onClick={trocar}><span>{nome}<small>{ligado ? sim : nao}</small></span></button>;
}
const Escolher = ({ id, valor, mudar, vazio }: { id: string; valor: string; mudar: (v: string) => void; vazio: string }) => (
  <select id={id} value={valor} onChange={e => mudar(e.target.value)}><option value="">{vazio}</option>{prontos.map(j => <option key={j.id} value={j.id}>{j.nome}</option>)}</select>
);

export function Site({ dados, agir, ocupado }: Parte) {
  const a = dados.ajustes!, [recado, setRecado] = useState(a.recado), [aviso, setAviso] = useState(a.aviso), [destaque, setDestaque] = useState<string>(a.destaque), passe = useGuardado('jogarena.passe') === '1';
  const trocarPasse = () => {
    try { if (passe) localStorage.removeItem('jogarena.passe'); else localStorage.setItem('jogarena.passe', '1'); } catch { /* aba anônima: fica como está */ }
    window.dispatchEvent(new Event('jogarena:guardado'));
  };
  return <>
    <section className="cartao">
      <h2>Aviso no alto do site</h2>
      <label htmlFor="p-aviso">Texto do aviso, em todas as páginas do site</label>
      <textarea id="p-aviso" rows={2} maxLength={200} value={aviso} onChange={e => setAviso(e.target.value)} />
      <div className="acoes">
        <button type="button" className="botao" disabled={ocupado || !aviso.trim()} onClick={() => void agir({ acao: 'ajustes', aviso }, 'Aviso no ar.')}>Mostrar o aviso</button>
        {a.aviso && <button type="button" className="simples" disabled={ocupado} onClick={() => void agir({ acao: 'ajustes', aviso: '' }, 'Aviso tirado.').then(ok => { if (ok) setAviso(''); })}>Tirar o aviso</button>}
      </div>
    </section>
    <section className="cartao">
      <h2>Jogo em destaque</h2>
      <p>É o jogo que abre a página inicial. Depois que a pessoa vence o desafio dele, o site volta a escolher.</p>
      <label htmlFor="p-destaque">Jogo</label>
      <Escolher id="p-destaque" valor={destaque} vazio="O site escolhe" mudar={setDestaque} />
      <div className="acoes"><button type="button" className="botao" disabled={ocupado || destaque === a.destaque} onClick={() => void agir({ acao: 'ajustes', destaque }, destaque ? `${nomeDoJogo(destaque)} está em destaque.` : 'O site volta a escolher.')}>Guardar o destaque</button></div>
      {a.destaque && a.fora.includes(a.destaque) && <p className="fechado">Este jogo está fora do ar, então o destaque não aparece.</p>}
    </section>
    <section className="cartao">
      <h2>Ranking e contas</h2>
      <p>Desligue só um dos dois se algo der errado nele. Os jogos continuam, e nada é apagado.</p>
      <Chave ligado={!a.semRanking} nome="Ranking" sim="Ligado" nao="Desligado: ninguém vê nem envia pontos" ocupado={ocupado} trocar={() => void agir({ acao: 'ajustes', semRanking: !a.semRanking }, a.semRanking ? 'Ranking ligado.' : 'Ranking desligado.')} />
      <Chave ligado={!a.semLogin} nome="Entrada com Google" sim="Ligada" nao="Desligada: o progresso fica só no aparelho" ocupado={ocupado} trocar={() => void agir({ acao: 'ajustes', semLogin: !a.semLogin }, a.semLogin ? 'Entrada com Google ligada.' : 'Entrada com Google desligada. O painel continua abrindo.')} />
    </section>
    <section className="cartao">
      <h2>Manutenção</h2>
      <p>{a.manutencao ? <strong>O site está fechado para todos.</strong> : 'O site está aberto.'} Na manutenção, só ficam abertas as páginas de contato, denúncia, privacidade e termos.</p>
      <label htmlFor="p-recado">O que a tela de manutenção diz (opcional)</label>
      <textarea id="p-recado" rows={2} maxLength={200} value={recado} onChange={e => setRecado(e.target.value)} />
      <div className="acoes">
        {a.manutencao ? <>
          <button type="button" className="botao" disabled={ocupado} onClick={() => void agir({ acao: 'ajustes', recado, manutencao: false }, 'Site aberto.')}>Abrir o site</button>
          <button type="button" className="simples" disabled={ocupado} onClick={() => void agir({ acao: 'ajustes', recado }, 'Texto guardado.')}>Guardar o texto</button>
        </> : <DoisToques classe="botao escuro" ocupado={ocupado} certeza="Fechar o site para todos?" aoConfirmar={() => void agir({ acao: 'ajustes', recado, manutencao: true }, 'Site em manutenção.')}>Fechar para manutenção</DoisToques>}
      </div>
      <p className="miudo">{passe ? 'Este aparelho vê o site aberto, com todos os jogos, mesmo quando está fechado para os outros.' : 'Quer ver o site por dentro enquanto ele está fechado?'}</p>
      <button type="button" className="simples" aria-pressed={passe} onClick={trocarPasse}>{passe ? 'Voltar a ver como todo mundo' : 'Ver tudo aberto neste aparelho'}</button>
    </section>
  </>;
}

/** O começo e, se houver fim marcado, o que ele desfaz. */
const TIPOS: { id: Fazer; nome: string; volta?: Fazer; precisa?: 'texto' | 'jogo'; texto?: string }[] = [
  { id: 'aviso', nome: 'Mostrar um aviso', volta: 'sem-aviso', precisa: 'texto', texto: 'Texto do aviso' },
  { id: 'fechar', nome: 'Fechar para manutenção', volta: 'abrir', texto: 'O que a tela de manutenção diz (opcional)' },
  { id: 'destaque', nome: 'Pôr um jogo em destaque', volta: 'sem-destaque', precisa: 'jogo' },
  { id: 'por', nome: 'Pôr um jogo no ar', precisa: 'jogo' },
  { id: 'tirar', nome: 'Tirar um jogo do ar', volta: 'por', precisa: 'jogo' },
];
export function dizerAgendado(x: Agendado): string {
  const jogo = nomeDoJogo(x.jogo ?? '');
  return { aviso: `Mostrar o aviso “${x.texto ?? ''}”`, 'sem-aviso': 'Tirar o aviso', fechar: 'Fechar para manutenção', abrir: 'Abrir o site', tirar: `Tirar do ar ${jogo}`, por: `Pôr no ar ${jogo}`, destaque: `Pôr em destaque ${jogo}`, 'sem-destaque': 'Tirar o destaque' }[x.faz];
}
export function Agenda({ dados, agir, ocupado }: Parte) {
  const [qual, setQual] = useState<Fazer>('aviso'), [texto, setTexto] = useState(''), [jogo, setJogo] = useState(''), [comeco, setComeco] = useState(''), [fim, setFim] = useState(''), agenda = dados.ajustes!.agenda;
  const tipo = TIPOS.find(t => t.id === qual)!, minimo = paraBrasilia(Date.now());
  const marcar = async (e: FormEvent) => {
    e.preventDefault();
    const oJogo = tipo.precisa === 'jogo' ? { jogo } : {}, itens = [{ faz: qual, quando: deBrasilia(comeco), ...(tipo.texto ? { texto } : {}), ...oJogo }, ...(tipo.volta && fim ? [{ faz: tipo.volta, quando: deBrasilia(fim), ...oJogo }] : [])];
    if (await agir({ acao: 'agendar', itens }, 'Agendado.')) { setTexto(''); setComeco(''); setFim(''); }
  };
  return <>
    <section className="cartao">
      <h2>Agendar uma mudança</h2>
      <p>O site muda sozinho na hora marcada, no horário de Brasília.</p>
      <form onSubmit={e => void marcar(e)}>
        <label htmlFor="p-faz">O que fazer</label>
        <select id="p-faz" value={qual} onChange={e => setQual(e.target.value as Fazer)}>{TIPOS.map(t => <option key={t.id} value={t.id}>{t.nome}</option>)}</select>
        {tipo.texto && <><label htmlFor="p-texto">{tipo.texto}</label><textarea id="p-texto" rows={2} maxLength={200} required={tipo.precisa === 'texto'} value={texto} onChange={e => setTexto(e.target.value)} /></>}
        {tipo.precisa === 'jogo' && <><label htmlFor="p-qual-jogo">Jogo</label><Escolher id="p-qual-jogo" valor={jogo} vazio="Escolha" mudar={setJogo} /></>}
        <div className="datas">
          <div><label htmlFor="p-comeco">Quando</label><input id="p-comeco" type="datetime-local" required min={minimo} value={comeco} onChange={e => setComeco(e.target.value)} /></div>
          {tipo.volta && <div><label htmlFor="p-fim">Até quando (opcional)</label><input id="p-fim" type="datetime-local" min={comeco || minimo} value={fim} onChange={e => setFim(e.target.value)} /></div>}
        </div>
        <div className="acoes"><button className="botao" disabled={ocupado || !comeco || (tipo.precisa === 'jogo' && !jogo)}>Agendar</button></div>
      </form>
    </section>
    <section className="cartao">
      <h2>Na agenda</h2>
      {!agenda.length && <p className="vazio">Nada marcado. O que você agendar aparece aqui.</p>}
      <ul role="list" className="linhas">{agenda.map(x => <li key={x.id}><p><strong>{dataDaHora(x.quando)}</strong><br />{dizerAgendado(x)}</p><div className="acoes"><button type="button" className="simples" disabled={ocupado} onClick={() => void agir({ acao: 'desagendar', ids: [x.id] }, 'Saiu da agenda.')}>Tirar da agenda</button></div></li>)}</ul>
    </section>
  </>;
}
