// Denúncia de apelido no próprio ranking, sem e-mail e sem texto livre. Quem lê é o dono, no painel.
import { useState } from 'react';
import type { Motivo } from '../../servidor/site';
import { chamar } from './conta';
import { Recado } from './Recado';

const motivos: [Motivo, string][] = [['ofensa', 'Ofende, ameaça ou discrimina'], ['dados', 'Mostra nome, telefone ou escola de alguém'], ['pontos', 'Os pontos parecem falsos']];

export function Denunciar({ apelidos }: { apelidos: string[] }) {
  const [aberto, abrir] = useState(false), [apelido, setApelido] = useState(''), [motivo, setMotivo] = useState<Motivo | ''>(''), [ocupado, setOcupado] = useState(false), [recado, setRecado] = useState<{ texto: string; bom: boolean }>({ texto: '', bom: true });
  const enviar = async () => {
    if (!apelido || !motivo) return setRecado({ texto: 'Escolha o apelido e o motivo.', bom: false });
    setOcupado(true);
    try {
      const r = await chamar('POST', '/api/denuncias', { apelido, motivo }), d = (await r.json()) as { ligado?: boolean; erro?: { mensagem: string } };
      if (!r.ok || !d.ligado) throw new Error(d.erro?.mensagem);
      abrir(false); setApelido(''); setMotivo(''); setRecado({ texto: 'Recebemos. Uma pessoa vai olhar. Obrigado por avisar!', bom: true });
    } catch (e) { setRecado({ texto: (e instanceof Error && !(e instanceof TypeError) && !(e instanceof SyntaxError) && e.message) || 'Não deu para enviar. Confira a internet e tente de novo.', bom: false }); }
    setOcupado(false);
  };
  if (!apelidos.length) return null;
  return (
    <div className="denunciar">
      {aberto ? (
        <div className="pergunta" role="group" aria-label="Denunciar um apelido">
          <label htmlFor="den-apelido">Qual apelido?</label>
          <select id="den-apelido" autoFocus value={apelido} onChange={e => { setApelido(e.target.value); setRecado({ texto: '', bom: true }); }} translate="no">
            <option value="">Escolha</option>
            {apelidos.map(a => <option key={a}>{a}</option>)}
          </select>
          <fieldset>
            <legend>O que há de errado?</legend>
            {motivos.map(([m, texto]) => <label key={m} className="marcar"><input type="radio" name="den-motivo" checked={motivo === m} onChange={() => { setMotivo(m); setRecado({ texto: '', bom: true }); }} /> {texto}</label>)}
          </fieldset>
          <p className="miudo">Não guardamos quem denunciou. Alguém em perigo agora? <a href="/denuncias/">Veja para quem ligar</a>.</p>
          <div className="acoes">
            <button type="button" className="botao escuro" disabled={ocupado} onClick={() => void enviar()}>Enviar denúncia</button>
            <button type="button" className="simples" onClick={() => { abrir(false); setRecado({ texto: '', bom: true }); }}>Cancelar</button>
          </div>
        </div>
      ) : <button type="button" className="simples" onClick={() => { abrir(true); setRecado({ texto: '', bom: true }); }}>Denunciar um apelido</button>}
      <Recado texto={recado.texto} tom={recado.bom ? 'certo' : 'erro'} />
    </div>
  );
}
