import { useState, type FormEvent } from 'react';
import { conferirNome, NOME_MAX, sortearApelido } from '../../jogos/apelidos';
import { abrirAvatar, comoLiberar, fecharAvatar, liberada, PARTES, type Parte } from '../../jogos/avatar';
import { Avatar, useMeuAvatar } from './Avatar';
import { useGuardado } from './desafio';
import { useEspera } from './espera';
import { useAlbum } from './guardados';

const minuscula = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
const SEM_GUARDAR = 'Este navegador não deixou guardar. Saia do modo anônimo e tente de novo.';
const TITULOS: Record<Parte, string> = { bicho: 'Bicho', fundo: 'Fundo', enfeite: 'Enfeite', moldura: 'Moldura' };
function guardar(pares: Record<string, string>): boolean {
  try { for (const [k, v] of Object.entries(pares)) localStorage.setItem(k, v); } catch { return false; }
  window.dispatchEvent(new Event('jogarena:guardado'));
  return true;
}

const Dado = () => <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4" /><path d="M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01" /></svg>;

function Apelido() {
  const guardado = useGuardado('jogarena.nome'), [rascunho, setRascunho] = useState<string | null>(null), [recado, setRecado] = useState({ texto: '', erro: false });
  const [segura, segurar] = useEspera('apelido'), [sorteando, sorteou] = useEspera('sortear');
  const escrito = rascunho ?? guardado, mudou = rascunho !== null && rascunho.trim() !== guardado;
  const salvar = (e: FormEvent) => {
    e.preventDefault();
    if (!mudou) return;
    if (segura) return setRecado({ texto: 'Você acabou de trocar de apelido. Espere um pouquinho para trocar de novo.', erro: false });
    const r = conferirNome(escrito);
    if ('motivo' in r) { document.getElementById('meu-nome')?.focus(); return setRecado({ texto: r.motivo, erro: true }); }
    if (!guardar({ 'jogarena.nome': r.nome })) return setRecado({ texto: SEM_GUARDAR, erro: true });
    setRascunho(null); segurar();
    setRecado({ texto: localStorage.getItem('jogarena.jogador') ? 'Apelido salvo. No ranking, ele muda na próxima pontuação que você enviar.' : 'Apelido salvo. Dá para trocar de novo daqui a 1 minuto.', erro: false });
  };
  return (
    <form className="apelido" onSubmit={salvar} noValidate>
      <label htmlFor="meu-nome">Seu apelido</label>
      <input id="meu-nome" type="text" maxLength={NOME_MAX} autoComplete="off" spellCheck={false} translate="no" placeholder="Escolha um apelido" aria-invalid={recado.erro} aria-describedby="apelido-recado apelido-ajuda"
        value={escrito} onChange={e => { setRascunho(e.target.value); setRecado({ texto: '', erro: false }); }} />
      <div className="acoes">
        <button type="submit" className="botao" aria-disabled={!mudou || segura > 0}>{mudou && segura ? `Salvar em ${segura} s` : 'Salvar'}</button>
        <button type="button" className="botao sortear" aria-disabled={sorteando > 0} onClick={() => { if (sorteando) return; sorteou(); const novo = sortearApelido(); setRascunho(novo); setRecado({ texto: `${novo}: gostou? Toque em Salvar.`, erro: false }); }}><Dado />Sortear</button>
      </div>
      <p id="apelido-recado" className={`recado${recado.erro ? ' erro' : ''}`} role="status">{recado.texto}</p>
      <p id="apelido-ajuda" className="miudo">Só aparece para os outros se você entrar no ranking, junto do avatar. Não use nome completo, escola nem telefone.</p>
    </form>
  );
}

export function EditorAvatar() {
  const valor = useMeuAvatar(), { cartas } = useAlbum(), [parte, setParte] = useState<Parte>('bicho'), [recado, setRecado] = useState(''), [girando, girou] = useEspera('avatar');
  const avatar = abrirAvatar(valor), pecas = PARTES[parte], livres = (p: Parte) => PARTES[p].filter(x => liberada(x, cartas)).length;
  // Primeiro o que já dá para usar; o resto fica à vista, dizendo como ganhar.
  const ordem = [...pecas].sort((a, b) => Number(liberada(b, cartas)) - Number(liberada(a, cartas)));
  const vestir = (novo: string) => setRecado(guardar({ 'jogarena.avatar': novo, 'jogarena.avatar-em': String(Math.floor(Date.now() / 1000)) }) ? '' : SEM_GUARDAR);
  /** Só com o que a pessoa já ganhou, e sempre diferente do atual quando dá. */
  const sortear = () => {
    if (girando) return;
    girou();
    let novo = valor;
    for (let i = 0; i < 12 && novo === valor; i++) {
      const uma = (p: Parte) => { const l = PARTES[p].filter(x => liberada(x, cartas)); return l[Math.floor(Math.random() * l.length)]!.id; };
      novo = fecharAvatar({ ...avatar, bicho: uma('bicho'), fundo: uma('fundo'), enfeite: uma('enfeite'), moldura: uma('moldura') });
    }
    vestir(novo);
  };
  return (
    <section className="cartao perfil" aria-labelledby="avatar">
      <h2 id="avatar">Seu perfil</h2>
      <div className="retrato">
        <div className="foto">
          <Avatar valor={valor} tamanho={184} />
          <button type="button" className="botao sortear" aria-disabled={girando > 0} onClick={sortear}><Dado />Sortear avatar</button>
        </div>
        <Apelido />
      </div>
      <div className="partes" role="group" aria-label="O que mudar">
        {(Object.keys(PARTES) as Parte[]).map(p => <button key={p} type="button" aria-pressed={p === parte} onClick={() => { setParte(p); setRecado(''); }}>{TITULOS[p]} <small>{livres(p)}/{PARTES[p].length}</small></button>)}
      </div>
      <p className="recado" role="status">{recado}</p>
      <ul className="pecas" role="list">
        {ordem.map(x => {
          const pode = liberada(x, cartas), novo = fecharAvatar({ ...avatar, [parte]: x.id });
          return (
            <li key={x.id}>
              <button type="button" aria-pressed={avatar[parte] === x.id} aria-disabled={!pode} onClick={() => {
                if (!pode) return setRecado(`Para liberar ${x.nome}, ${minuscula(comoLiberar(x))}.`);
                vestir(novo);
              }}>
                <Avatar valor={novo} tamanho={76} />
                <span>{x.nome}</span>
                {!pode && <span className="tranca"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z" /></svg></span>}
                {!pode && <span className="so-leitor">Ainda não liberado</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="miudo">Bichos vêm do <a href="/cartas/">álbum do mês</a>, e o resto, das conquistas. Nenhuma peça é vendida, e o sorteio só usa as que você já ganhou. O avatar é salvo assim que muda.</p>
    </section>
  );
}
