import { useState } from 'react';
import { abrirAvatar, comoLiberar, fecharAvatar, liberada, PARTES, type Parte } from '../../jogos/avatar';
import { Avatar, useMeuAvatar } from './Avatar';
import { useGuardado } from './desafio';
import { useAlbum } from './guardados';

const minuscula = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
const TITULOS: Record<Parte, string> = { bicho: 'Bicho', fundo: 'Fundo', enfeite: 'Enfeite', moldura: 'Moldura' };
function guardar(pares: Record<string, string>): boolean {
  try { for (const [k, v] of Object.entries(pares)) localStorage.setItem(k, v); } catch { return false; }
  window.dispatchEvent(new Event('jogarena:guardado'));
  return true;
}

export function EditorAvatar() {
  const valor = useMeuAvatar(), nome = useGuardado('jogarena.nome'), { cartas } = useAlbum(), [parte, setParte] = useState<Parte>('bicho'), [recado, setRecado] = useState('');
  const avatar = abrirAvatar(valor), pecas = PARTES[parte], livres = (p: Parte) => PARTES[p].filter(x => liberada(x, cartas)).length;
  // Primeiro o que já dá para usar; o resto fica à vista, dizendo como ganhar.
  const ordem = [...pecas].sort((a, b) => Number(liberada(b, cartas)) - Number(liberada(a, cartas)));
  return (
    <section className="cartao perfil" aria-labelledby="avatar">
      <h2 id="avatar">Seu avatar</h2>
      <div className="retrato">
        <Avatar valor={valor} tamanho={184} />
        <div>
          <label htmlFor="meu-nome">Seu apelido</label>
          <input id="meu-nome" type="text" maxLength={20} autoComplete="off" spellCheck={false} placeholder="Escolha um apelido" value={nome} onChange={e => guardar({ 'jogarena.nome': e.target.value })} />
          <p className="miudo">Só aparece para os outros se você entrar no ranking, junto do avatar. Não use nome completo, escola nem telefone.</p>
        </div>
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
                setRecado(guardar({ 'jogarena.avatar': novo, 'jogarena.avatar-em': String(Math.floor(Date.now() / 1000)) }) ? '' : 'Este navegador não deixou guardar. Saia do modo anônimo e tente de novo.');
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
      <p className="miudo">Bichos vêm do <a href="/cartas/">álbum do mês</a>, e o resto, das conquistas. Nada é vendido nem sorteado.</p>
    </section>
  );
}
