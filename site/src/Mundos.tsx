// A ilha e a vida de pescador: vão na conta e no código, e aqui ficam a escolha entre duas e a cópia em arquivo.
import { useRef, useState } from 'react';
import { CHAVE_DO_MUNDO, lerMundo, MAIOR_ARQUIVO, MUNDOS, type Mundo, type MundoLido } from '../../jogos/comum/mundos';
import { useTemConta } from './conta';
import { useGuardado } from './desafio';
import { ilha as jogoDaIlha, pesca as jogoDaPesca } from './jogos';
import { decidir, porNoAparelho, useDuvidas } from './mundos-na-conta';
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
  const ilha = useGuardado(CHAVE_DO_MUNDO['vida-na-ilha']), pesca = useGuardado(CHAVE_DO_MUNDO['pesca-em-alto-mar']), campo = useRef<HTMLInputElement>(null), duvidas = useDuvidas(), temConta = useTemConta();
  const [chegou, setChegou] = useState<MundoLido | null>(null), [recado, setRecado] = useState(''), [falhou, setFalhou] = useState(false), [ocupado, setOcupado] = useState(false);
  const daqui: Record<Mundo, MundoLido | null> = { 'vida-na-ilha': ilha ? lerMundo(ilha) : null, 'pesca-em-alto-mar': pesca ? lerMundo(pesca) : null }, tem = Object.values(daqui).filter(m => m !== null), antes = chegou && daqui[chegou.mundo];
  const dizer = (texto: string, erro = false) => { setFalhou(erro); setRecado(texto); };
  function guardar(m: MundoLido) {
    setChegou(null);
    if (porNoAparelho(m)) dizer(`Pronto! Agora este aparelho tem ${m.nome}.`); else dizer('Este navegador não deixou guardar. Nada mudou.', true);
  }
  async function abrir(arquivo: File | undefined) {
    if (!arquivo) return;
    setChegou(null); dizer('');
    const m = arquivo.size > MAIOR_ARQUIVO ? null : lerMundo(await arquivo.text().catch(() => ''));
    if (!m) dizer('Este arquivo não é de Vida na Ilha nem de Pesca em Alto-Mar, ou está incompleto.', true); else if (daqui[m.mundo]) setChegou(m); else guardar(m);
  }
  async function escolher(m: Mundo, ficaADaqui: boolean) {
    setOcupado(true);
    const nome = (ficaADaqui ? daqui[m] : duvidas[m]?.chegou)?.nome ?? '', ok = await decidir(m, ficaADaqui);
    setOcupado(false); dizer(ok ? `Pronto! Ficou ${nome}.` : 'Não deu para trocar agora, então nada mudou. Tente de novo.', !ok);
  }
  return (
    <section className="cartao" aria-labelledby="mundos">
      <h2 id="mundos"><Realce texto="Sua ilha *e sua pescaria*" /></h2>
      <p>{temConta ? 'A sua ilha em Vida na Ilha e a sua vida de pescador em Pesca em Alto-Mar ficam salvas na sua conta quando você volta ao site.' : 'A sua ilha em Vida na Ilha e a sua vida de pescador em Pesca em Alto-Mar ficam neste aparelho. Entre com Google para salvar na conta, ou leve pelo código.'}</p>
      {!tem.length && <p>Ainda não há ilha nem pescaria neste perfil.</p>}
      {MUNDOS.map(m => { const d = duvidas[m], a = daqui[m]; return d && a && (
        <div key={m} className="pergunta" role="group" aria-label={`Qual fica, em ${NOMES[m]}`}>
          <p><strong>Há duas em {NOMES[m]}, e só uma pode ficar.</strong> Neste aparelho está {a.nome}. {d.versao === null ? 'No código veio' : 'Na conta está'} {d.chegou.nome}. A outra não volta: se quiser guardar uma cópia, baixe antes.</p>
          <div className="acoes">
            <button type="button" className="botao" disabled={ocupado} onClick={() => void escolher(m, true)}>Ficar com a deste aparelho</button>
            <button type="button" className="botao" disabled={ocupado} onClick={() => void escolher(m, false)}>Ficar com a {d.versao === null ? 'do código' : 'da conta'}</button>
            <button type="button" className="simples" onClick={() => baixar(a)}>Baixar a deste aparelho</button>
            <button type="button" className="simples" onClick={() => baixar(d.chegou)}>Baixar a outra</button>
          </div>
        </div>
      ); })}
      <h3>Cópia de reserva</h3>
      <p>Baixe um arquivo para guardar com você. Ele também abre em outro aparelho, nesta mesma parte.</p>
      <p className="acoes">
        {tem.map(m => <button key={m.mundo} type="button" className="botao escuro" onClick={() => { baixar(m); dizer(`Arquivo baixado, com ${m.nome}.`); }}>Baixar {NOMES[m.mundo]}</button>)}
        <button type="button" className="simples" onClick={() => campo.current?.click()}>Abrir arquivo</button>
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
