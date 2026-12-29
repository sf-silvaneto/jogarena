// A senha do responsável, opcional. Protege o limite de tempo e a criação de perfis. Fica só neste navegador, embaralhada: nem o site consegue mostrá-la.
import { useState, type FormEvent, type ReactNode } from 'react';
import { ler, useGuardado } from './desafio';
import { Recado } from './Recado';

export const SENHA = 'jogarena.senha';
/** Erros seguidos até pedir uma espera, e quantos segundos ela dura. */
const TENTATIVAS = 5, ESPERA = 60;
const embaralhar = async (senha: string, sal: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${sal}:${senha}`)))].map(b => b.toString(16).padStart(2, '0')).join('');
const boa = (s: string) => /^\d{4,8}$/.test(s);
export const useTemSenha = () => useGuardado(SENHA) !== '';

function gravar(texto: string): boolean {
  try { if (texto) localStorage.setItem(SENHA, texto); else localStorage.removeItem(SENHA); } catch { return false; }
  window.dispatchEvent(new Event('jogarena:guardado'));
  return true;
}
/** Vazio quando a senha está certa; senão, o recado. O número de erros fica guardado: recarregar a página não o zera. */
async function conferir(senha: string): Promise<string> {
  const [sal = '', certa = '', erros = '0', quando = '0'] = ler(SENHA).split(':'), espera = Math.ceil((Number(quando) + ESPERA * 1000 - Date.now()) / 1000);
  if (Number(erros) >= TENTATIVAS && espera > 0 && espera <= ESPERA) return `Muitas tentativas. Espere ${espera} segundos.`;
  if (await embaralhar(senha, sal) === certa) { gravar(`${sal}:${certa}`); return ''; }
  gravar(`${sal}:${certa}:${Number(erros) >= TENTATIVAS ? 1 : Number(erros) + 1}:${Date.now()}`);
  return 'Senha errada. Tente de novo.';
}

/** O campo da senha com os dois botões. `aoConferir` devolve o recado do erro ou vazio. */
function Campo({ rotulo, ajuda, botao, cancelar, aoConferir, nova }: { rotulo: string; ajuda?: ReactNode; botao: string; cancelar: () => void; aoConferir: (senha: string) => Promise<string>; nova?: boolean }) {
  const [senha, setSenha] = useState(''), [erro, setErro] = useState('');
  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!boa(senha)) return setErro('A senha tem de 4 a 8 números.');
    const r = await aoConferir(senha); setErro(r); if (r) setSenha('');
  }
  return (
    <form className="senha" onSubmit={e => void enviar(e)} noValidate>
      <label htmlFor="senha">{rotulo}</label>
      <input id="senha" type="password" inputMode="numeric" maxLength={8} autoComplete={nova ? 'new-password' : 'off'} autoFocus aria-describedby="senha-recado" value={senha} onChange={e => { setSenha(e.target.value); setErro(''); }} />
      {ajuda && <p className="miudo">{ajuda}</p>}
      <Recado id="senha-recado" texto={erro} tom="erro" papel="alert" />
      <div className="acoes"><button type="submit" className="botao">{botao}</button><button type="button" className="simples" onClick={cancelar}>Cancelar</button></div>
    </form>
  );
}
/** Pede a senha antes de uma mudança. Só aparece para quem criou uma. */
export const PedirSenha = ({ para, certo, cancelar }: { para: string; certo: () => void; cancelar: () => void }) => (
  <Campo rotulo={`Senha do responsável, para ${para}`} botao="Confirmar" cancelar={cancelar} aoConferir={async s => { const r = await conferir(s); if (!r) certo(); return r; }} />
);
/** Criar ou tirar a senha, na página Tempo de jogo. */
export function SenhaDoResponsavel({ avisar }: { avisar: (texto: string) => void }) {
  const tem = useTemSenha(), [aberto, setAberto] = useState(false), fechar = () => setAberto(false);
  const criar = async (senha: string) => {
    const sal = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('');
    if (!gravar(`${sal}:${await embaralhar(senha, sal)}`)) return 'Este navegador não deixou guardar a senha.';
    fechar(); avisar('Pronto: agora, mudar o limite ou criar um perfil pede a senha.'); return '';
  };
  if (!aberto) return <button type="button" className="simples" onClick={() => { avisar(''); setAberto(true); }}>{tem ? 'Tirar a senha' : 'Pôr uma senha do responsável'}</button>;
  return tem
    ? <PedirSenha para="tirar a senha" cancelar={fechar} certo={() => { gravar(''); fechar(); avisar('Pronto: o limite não pede mais senha.'); }} />
    : <Campo rotulo="Nova senha do responsável" ajuda="De 4 a 8 números. Não use a senha do aparelho nem do banco. Esqueceu? Só limpando os dados deste site no navegador, o que também apaga recordes e cartas." botao="Guardar senha" cancelar={fechar} aoConferir={criar} nova />;
}
