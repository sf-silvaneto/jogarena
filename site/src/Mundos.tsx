// A ilha e a vida de pescador em arquivo: baixar neste aparelho e abrir no outro. Nada passa pelo servidor.
import { useRef, useState } from 'react';
import { CHAVE_DO_MUNDO, lerMundo, MAIOR_ARQUIVO, type Mundo, type MundoLido } from '../../jogos/comum/mundos';
import { useGuardado } from './desafio';
import { ilha as jogoDaIlha, pesca as jogoDaPesca } from './jogos';
import { Realce } from './Realce';
import { Recado } from './Recado';

const NOMES: Record<Mundo, string> = { 'vida-na-ilha': jogoDaIlha.nome, 'pesca-em-alto-mar': jogoDaPesca.nome };
const maiuscula = (s: string) => s[0]!.toUpperCase() + s.slice(1);
function baixar(m: MundoLido) {
  const a = document.createElement('a'), endereco = URL.createObjectURL(new Blob([m.texto], { type: 'application/json' }));
  a.href = endereco; a.download = `jogarena-${m.mundo}.json`; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(endereco), 1000);
}
export function Mundos() {
  const ilha = useGuardado(CHAVE_DO_MUNDO['vida-na-ilha']), pesca = useGuardado(CHAVE_DO_MUNDO['pesca-em-alto-mar']), campo = useRef<HTMLInputElement>(null);
  const [chegou, setChegou] = useState<MundoLido | null>(null), [recado, setRecado] = useState(''), [falhou, setFalhou] = useState(false);
  const daqui: Record<Mundo, MundoLido | null> = { 'vida-na-ilha': ilha ? lerMundo(ilha) : null, 'pesca-em-alto-mar': pesca ? lerMundo(pesca) : null }, tem = Object.values(daqui).filter(m => m !== null), antes = chegou && daqui[chegou.mundo];
  const dizer = (texto: string, erro = false) => { setFalhou(erro); setRecado(texto); };
  function guardar(m: MundoLido) {
    setChegou(null);
    try { localStorage.setItem(CHAVE_DO_MUNDO[m.mundo], m.texto); } catch { dizer('Este navegador não deixou guardar. Nada mudou.', true); return; }
    window.dispatchEvent(new Event('jogarena:guardado')); dizer(`Pronto! Agora este aparelho tem ${m.nome}.`);
  }
  async function abrir(arquivo: File | undefined) {
    if (!arquivo) return;
    setChegou(null); dizer('');
    const m = arquivo.size > MAIOR_ARQUIVO ? null : lerMundo(await arquivo.text().catch(() => ''));
    if (!m) dizer('Este arquivo não é de Vida na Ilha nem de Pesca em Alto-Mar, ou está incompleto.', true); else if (daqui[m.mundo]) setChegou(m); else guardar(m);
  }
  return (
    <section className="cartao" aria-labelledby="mundos">
      <h2 id="mundos"><Realce texto="Leve a ilha *e a pescaria*" /></h2>
      <p>A sua ilha em Vida na Ilha e a sua vida de pescador em Pesca em Alto-Mar não vão no código nem na conta. Para levar, baixe o arquivo aqui e abra nesta mesma parte, no outro aparelho. O arquivo fica com você: nada passa pelo nosso servidor.</p>
      {!tem.length && <p>Ainda não há ilha nem pescaria neste perfil.</p>}
      <p className="acoes">
        {tem.map(m => <button key={m.mundo} type="button" className="botao" onClick={() => { baixar(m); dizer(`Arquivo baixado, com ${m.nome}.`); }}>Baixar {NOMES[m.mundo]}</button>)}
        <button type="button" className="botao escuro" onClick={() => campo.current?.click()}>Abrir arquivo</button>
        <input ref={campo} type="file" accept="application/json,.json" aria-label="Arquivo da ilha ou da pescaria" hidden onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; void abrir(f); }} />
      </p>
      {chegou && antes && (
        <div className="pergunta" role="group" aria-label="Trocar pelo arquivo">
          <p>O arquivo traz {chegou.nome}. {maiuscula(antes.nome)}, que está neste aparelho, sai para dar lugar e não volta. Se quiser guardar, baixe antes. Feche o jogo, se estiver aberto em outra aba.</p>
          <div className="acoes">
            <button type="button" className="botao" onClick={() => guardar(chegou)}>Trocar pela do arquivo</button>
            <button type="button" className="simples" autoFocus onClick={() => setChegou(null)}>Cancelar</button>
          </div>
        </div>
      )}
      <Recado texto={recado} tom={falhou ? 'erro' : 'certo'} />
    </section>
  );
}
