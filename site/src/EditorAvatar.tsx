import { Par } from './Realce';
import { useState, type FormEvent } from 'react';
import { conferirNome, NOME_MAX, sortearApelido } from '../../jogos/comum/apelidos';
import { NIVEIS } from '../../jogos/comum/album';
import { abrirAvatar, comoLiberar, conquistaDe, fecharAvatar, liberada, PARTES, quantoFalta, type Parte, type Peca } from '../../jogos/comum/avatar';
import { useAjustes } from './ajustes';
import { Avatar, useMeuAvatar } from './Avatar';
import { MeuAvatar } from './MeuAvatar';
import { useProgresso } from './conta';
import { useGuardado } from './desafio';
import { useEspera } from './espera';
import { Filtros } from './Filtros';
import { useAlbum } from './guardados';
import { Recado, type Tom } from './Recado';

const minuscula = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
const SEM_GUARDAR = 'Este navegador não deixou guardar. Saia do modo anônimo e tente de novo.';
const TITULOS: Record<Parte, string> = { bicho: 'Personagem', fundo: 'Fundo', enfeite: 'Enfeite', moldura: 'Moldura' };
function guardar(pares: Record<string, string>): boolean {
  try { for (const [k, v] of Object.entries(pares)) localStorage.setItem(k, v); } catch { return false; }
  window.dispatchEvent(new Event('jogarena:guardado'));
  return true;
}

const Dado = () => <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4" /><path d="M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01" /></svg>;

function Apelido() {
  const guardado = useGuardado('jogarena.nome'), [rascunho, setRascunho] = useState<string | null>(null), [recado, setRecado] = useState<{ texto: string; tom: Tom }>({ texto: '', tom: 'neutro' });
  const [segura, segurar] = useEspera('apelido'), [sorteando, sorteou] = useEspera('sortear');
  const escrito = rascunho ?? guardado, mudou = rascunho !== null && rascunho.trim() !== guardado;
  const salvar = (e: FormEvent) => {
    e.preventDefault();
    if (!mudou) return;
    if (segura) return setRecado({ texto: 'Você acabou de trocar de apelido. Espere um pouquinho para trocar de novo.', tom: 'neutro' });
    const r = conferirNome(escrito);
    if ('motivo' in r) { document.getElementById('meu-nome')?.focus(); return setRecado({ texto: r.motivo, tom: 'erro' }); }
    if (!guardar({ 'jogarena.nome': r.nome })) return setRecado({ texto: SEM_GUARDAR, tom: 'erro' });
    setRascunho(null); segurar();
    setRecado({ texto: localStorage.getItem('jogarena.jogador') ? 'Apelido salvo. No ranking, ele muda na próxima pontuação que você enviar.' : 'Apelido salvo. Dá para trocar de novo daqui a 1 minuto.', tom: 'certo' });
  };
  return (
    <form className="apelido" onSubmit={salvar} noValidate>
      <label htmlFor="meu-nome">Seu apelido</label>
      <input id="meu-nome" type="text" maxLength={NOME_MAX} autoComplete="off" spellCheck={false} translate="no" placeholder="Escolha um apelido" aria-invalid={recado.tom === 'erro'} aria-describedby="apelido-recado apelido-ajuda"
        value={escrito} onChange={e => { setRascunho(e.target.value); setRecado({ texto: '', tom: 'neutro' }); }} />
      <div className="acoes">
        <button type="submit" className="botao" aria-disabled={!mudou || segura > 0}>{mudou && segura ? `Salvar em ${segura} s` : 'Salvar'}</button>
        <button type="button" className="botao sortear" aria-disabled={sorteando > 0} onClick={() => { if (sorteando) return; sorteou(); const novo = sortearApelido(); setRascunho(novo); setRecado({ texto: `${novo}: gostou? Toque em Salvar.`, tom: 'neutro' }); }}><Dado />Sortear</button>
      </div>
      <Recado id="apelido-recado" {...recado} />
      <p id="apelido-ajuda" className="miudo">Só aparece para os outros se você entrar no ranking, junto do avatar. Não use nome completo, escola nem telefone.</p>
    </form>
  );
}

/** Uma peça ainda presa: como ela fica, como ganhar e quanto falta. */
function Provando({ peca, valor, fechar }: { peca: Peca; valor: string; fechar: () => void }) {
  const album = useAlbum(), recordes = useProgresso()?.recordes ?? {}, c = conquistaDe(peca), falta = quantoFalta(peca, album, recordes);
  return (
    <div className="provando">
      <Avatar valor={valor} tamanho={104} />
      <div>
        <h3>{peca.nome} {c && <span className={`nivel nivel-${c.nivel}`}>{NIVEIS[c.nivel]}</span>}</h3>
        <p role="status"><Par nome="Para ganhar">{minuscula(comoLiberar(peca))}.</Par></p>
        {falta && falta.tem > 0 && <><progress value={falta.tem} max={falta.de} aria-label={`Quanto falta para ${peca.nome}`} /><p className="conta">{falta.tem.toLocaleString('pt-BR')} de {falta.de.toLocaleString('pt-BR')}{falta.desafios ? ' desafios vencidos' : ''}</p></>}
        <button type="button" className="botao sortear" onClick={fechar}>Fechar</button>
      </div>
    </div>
  );
}

export function EditorAvatar({ fechar }: { fechar: () => void }) {
  const valor = useMeuAvatar(), album = useAlbum(), [parte, setParte] = useState<Parte>('bicho'), [recado, setRecado] = useState(''), [girando, girou] = useEspera('avatar'), [prova, setProva] = useState<Peca | null>(null);
  // De um jogo fora do ar, só aparece a peça que a pessoa já tem: ninguém consegue ganhar as outras.
  const { fora } = useAjustes(), daParte = (p: Parte) => PARTES[p].filter(x => { const j = conquistaDe(x)?.jogo; return !j || !fora.includes(j) || liberada(x, album); });
  const avatar = abrirAvatar(valor), minhas = (p: Parte) => PARTES[p].filter(x => liberada(x, album)), partes = Object.keys(PARTES) as Parte[];
  // As presas vão da mais fácil para a mais difícil. Os bichos ficam na ordem do mês.
  const faltam = daParte(parte).filter(x => !liberada(x, album)).sort((a, b) => (conquistaDe(a)?.nivel ?? 0) - (conquistaDe(b)?.nivel ?? 0));
  const total = partes.reduce((n, p) => n + daParte(p).length, 0), ganhas = partes.reduce((n, p) => n + minhas(p).length, 0);
  const vestir = (novo: string) => { setProva(null); setRecado(guardar({ 'jogarena.avatar': novo, 'jogarena.avatar-em': String(Math.floor(Date.now() / 1000)) }) ? '' : SEM_GUARDAR); };
  /** Só com o que a pessoa já ganhou, e sempre diferente do atual quando dá. */
  const sortear = () => {
    if (girando) return;
    girou();
    let novo = valor;
    for (let i = 0; i < 12 && novo === valor; i++) {
      const uma = (p: Parte) => { const l = minhas(p); return l[Math.floor(Math.random() * l.length)]!.id; };
      novo = fecharAvatar({ ...avatar, bicho: uma('bicho'), fundo: uma('fundo'), enfeite: uma('enfeite'), moldura: uma('moldura') });
    }
    vestir(novo);
  };
  const botao = (x: Peca, presa: boolean) => {
    const novo = fecharAvatar({ ...avatar, [parte]: x.id });
    return (
      <li key={x.id}>
        <button type="button" className={presa ? 'presa' : undefined} aria-pressed={presa ? prova?.id === x.id : avatar[parte] === x.id} onClick={() => presa ? setProva(x) : vestir(novo)}>
          <Avatar valor={novo} tamanho={84} />
          <span>{x.nome}</span>
          {presa && <span className="tranca"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z" /></svg></span>}
          {presa && <span className="so-leitor">Ainda não liberado. Ver como ganhar</span>}
        </button>
      </li>
    );
  };
  return (
    <div className="perfil">
      <div className="alto-do-quadro"><h2>Seu avatar e apelido</h2><button type="button" className="simples" onClick={fechar}>Fechar</button></div>
      <div className="retrato">
        <div className="foto">
          <MeuAvatar tamanho={184} />
          <button type="button" className="botao sortear" aria-disabled={girando > 0} onClick={sortear}><Dado />Sortear avatar</button>
        </div>
        <Apelido />
      </div>
      <h3 className="titulo-pecas">Peças do avatar</h3>
      <div className="total">
        <p className="conta"><strong>{ganhas} de {total}</strong> são suas</p>
        <progress value={ganhas} max={total} aria-label="Peças do avatar que você já tem" />
      </div>
      <Filtros classe="partes" rotulo="O que mudar" escolhida={parte} escolher={p => { setParte(p); setProva(null); setRecado(''); }} opcoes={partes.map(p => [p, <>{TITULOS[p]} <small>{minhas(p).length}/{daParte(p).length}</small></>] as const)} />
      {recado && <Recado texto={recado} tom="erro" papel="alert" />}
      <div className="caixa-pecas">
        <h4>Suas</h4>
        <ul className="pecas" role="list">{minhas(parte).map(x => botao(x, false))}</ul>
        {faltam.length > 0 && <><h4>Para ganhar</h4><p className="miudo">Toque em uma para ver como fica e como ganhar.</p><ul className="pecas" role="list">{faltam.map(x => botao(x, true))}</ul></>}
      </div>
      {prova && <Provando peca={prova} valor={fecharAvatar({ ...avatar, [parte]: prova.id })} fechar={() => setProva(null)} />}
      <p className="miudo">Cada <a href="/cartas/#conquistas">conquista</a> dá uma peça do tema do jogo, e a lendária, também o personagem dele. Cada desafio do dia dá um bicho. As outras já vêm liberadas. Nenhuma peça é vendida nem ganha por sorte: “Sortear avatar” só mistura as que você já tem. O avatar é salvo assim que muda.</p>
    </div>
  );
}
