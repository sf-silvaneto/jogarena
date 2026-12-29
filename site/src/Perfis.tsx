import { Realce } from './Realce';
import { Recado } from './Recado';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { conferirNome, NOME_MAX } from '../../jogos/comum/apelidos';
import { Avatar, useMeuAvatar } from './Avatar';
import { chamar, useTemConta } from './conta';
import { useGuardado } from './desafio';
import { PedirSenha, useTemSenha } from './Senha';
import { criarPerfil, MAXIMO, nomeDe, removerPerfil, trocarPara, useOutros } from './outros-perfis';

const SEM_GUARDAR = 'Este navegador não deixou guardar. Nada mudou.';

/** Irmãos no mesmo aparelho: cada um com os seus recordes, cartas, avatar e apelido. Com um perfil só, fica escondido atrás de uma pergunta. */
export function Perfis() {
  const outros = useOutros(), nome = useGuardado('jogarena.nome'), avatar = useMeuAvatar(), temConta = useTemConta();
  const [novo, setNovo] = useState(''), [recado, setRecado] = useState(''), [tirar, setTirar] = useState(-1), [ocupado, setOcupado] = useState(false), temSenha = useTemSenha(), [pedido, setPedido] = useState<{ para: string; fazer: () => void } | null>(null);
  const [aberto, setAberto] = useState(false), titulo = useRef<HTMLHeadingElement>(null);
  // Quem chega por um link para cá, como o das dúvidas, já encontra a parte aberta.
  useEffect(() => {
    const ver = () => { if (location.hash === '#perfis') setAberto(true); };
    ver();
    window.addEventListener('hashchange', ver);
    return () => window.removeEventListener('hashchange', ver);
  }, []);
  useEffect(() => { if (aberto) { titulo.current?.scrollIntoView(); titulo.current?.focus({ preventScroll: true }); } }, [aberto]);
  /** Com a senha do responsável ligada, criar e remover perfil pedem por ela: seria um jeito de fugir do limite. */
  const comSenha = (para: string, fazer: () => void) => { if (temSenha) setPedido({ para, fazer }); else fazer(); };
  // Recarrega para o tema, o avatar do topo e as listas começarem com os dados de quem entrou.
  const depois = (ok: boolean) => { if (ok) location.reload(); else setRecado(SEM_GUARDAR); };
  function criar(e: FormEvent) {
    e.preventDefault();
    const r = conferirNome(novo);
    if ('motivo' in r) { document.getElementById('novo-perfil')?.focus(); return setRecado(r.motivo); }
    if ([nome, ...outros.map(nomeDe)].some(n => n.toLowerCase() === r.nome.toLowerCase())) return setRecado('Já há um perfil com esse apelido neste navegador.');
    comSenha('criar o perfil', () => depois(criarPerfil(r.nome)));
  }
  async function remover(i: number) {
    const jogador = outros[i]?.['jogarena.jogador'];
    setOcupado(true); setRecado('');
    // Quem está no ranking sai de lá primeiro: o código que permite isso some junto com o perfil.
    if (jogador) {
      let saiu = false;
      try { const r = await chamar('DELETE', '/api/jogador', { jogador }); saiu = r.ok && ((await r.json()) as { ligado: boolean }).ligado; } catch { /* sem internet */ }
      if (!saiu) { setOcupado(false); return setRecado('Não deu para tirar os pontos do ranking agora, então o perfil continua. Tente de novo mais tarde.'); }
    }
    setRecado(removerPerfil(i) ? 'Perfil removido.' : SEM_GUARDAR);
    setTirar(-1); setOcupado(false);
  }
  if (!outros.length && !aberto && !recado) return <p className="mais-alguem" id="perfis"><button type="button" className="simples" onClick={() => setAberto(true)}>Mais alguém joga neste aparelho?</button></p>;
  return (
    <section className="cartao perfis" aria-labelledby="perfis">
      <h2 id="perfis" ref={titulo} tabIndex={-1}><Realce texto="Quem está *jogando?*" /></h2>
      <p>Mais gente usa este aparelho? Cada pessoa pode ter o seu perfil, com recordes, cartas, avatar e escolhas de som e movimento separados.</p>
      <ul role="list">
        <li><Avatar valor={avatar} tamanho={56} /><p><strong translate="no">{nome || 'Sem apelido'}</strong><span>Jogando agora</span></p></li>
        {outros.map((p, i) => (
          <li key={i}>
            <Avatar valor={p['jogarena.avatar'] ?? ''} tamanho={56} />
            <p><strong translate="no">{nomeDe(p)}</strong></p>
            {!temConta && (tirar === i ? (
              <div className="pergunta" role="group" aria-label={`Remover ${nomeDe(p)}`}>
                <p>Remover {nomeDe(p)}? Os recordes e as cartas se perdem, e isso não tem volta.</p>
                <div className="acoes">
                  <button type="button" className="botao" disabled={ocupado} onClick={() => comSenha('remover o perfil', () => void remover(i))}>Sim, remover</button>
                  <button type="button" className="simples" disabled={ocupado} autoFocus onClick={() => setTirar(-1)}>Cancelar</button>
                </div>
              </div>
            ) : (
              <div className="acoes">
                <button type="button" className="botao escuro" onClick={() => depois(trocarPara(i))}>Trocar<span className="so-leitor"> para {nomeDe(p)}</span></button>
                <button type="button" className="simples" onClick={() => { setRecado(''); setTirar(i); }}>Remover<span className="so-leitor"> {nomeDe(p)}</span></button>
              </div>
            ))}
          </li>
        ))}
      </ul>
      {temConta ? <p>Você está com a conta aberta, e ela guarda o progresso de uma pessoa só. Para criar ou trocar de perfil, saia dela em <a href="#conta">Sua conta</a>.</p>
        : outros.length + 1 >= MAXIMO ? <p>Cabem {MAXIMO} perfis neste navegador.</p> : (
          <form onSubmit={criar} noValidate>
            <label htmlFor="novo-perfil">Apelido do novo perfil</label>
            <input id="novo-perfil" type="text" maxLength={NOME_MAX} autoComplete="off" spellCheck={false} translate="no" aria-describedby="perfis-recado perfis-ajuda" value={novo} onChange={e => { setNovo(e.target.value); setRecado(''); }} />
            <button type="submit" className="botao" aria-disabled={!novo.trim()}>Criar e trocar</button>
          </form>
        )}
      {pedido && <PedirSenha para={pedido.para} cancelar={() => setPedido(null)} certo={() => { setPedido(null); pedido.fazer(); }} />}
      <Recado id="perfis-recado" texto={recado} tom={recado === 'Perfil removido.' ? 'certo' : 'erro'} />
      <p id="perfis-ajuda" className="miudo">Antes de trocar, feche os jogos abertos em outras abas. Os perfis ficam só neste navegador, e quem usa o aparelho pode trocar de um para o outro. Cada um tem o seu <a href="/tempo/">tempo de jogo e o seu limite</a>.</p>
    </section>
  );
}
