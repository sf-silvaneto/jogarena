import { useEffect, useRef, useState, type ComponentType } from 'react';
import type { RespostaPainel } from '../../../servidor/painel';
import { chamar } from '../conta';
import { Moldura } from '../Moldura';
import { Recado } from '../Recado';

const chegadas: Record<string, string> = { nao: 'Não foi possível entrar: esta conta Google não abre o painel.', erro: 'Não deu para entrar agora. Tente de novo.' };

/** A porta. O painel em si é um arquivo à parte, que baixa depois de o servidor confirmar que é o dono; os dados vêm sempre do servidor. */
async function ler(): Promise<RespostaPainel> {
  const r = await fetch('/api/painel');
  if (!r.ok) throw new Error(String(r.status));
  return (await r.json()) as RespostaPainel;
}
/** Troca a conta do dono, já conectada no site, por uma entrada no painel. Vazio se o servidor não deixou: aí é pela porta, com o Google. */
async function abrirPelaConta(): Promise<RespostaPainel | null> {
  const r = await chamar('POST', '/api/painel/abrir');
  if (r.status === 401) return null;
  if (!r.ok) throw new Error(String(r.status));
  return ler();
}
const PELO_GOOGLE = 'Entre com o Google uma vez neste aparelho. Depois, o botão Painel abre direto.';
export function Painel() {
  const [dados, setDados] = useState<RespostaPainel | null>(null), [Dentro, setDentro] = useState<ComponentType<{ inicio: RespostaPainel; aoSair: (recado?: string) => void }> | null>(null), [recado, setRecado] = useState('');
  const mostrar = async (d: RespostaPainel) => { if (d.entrou) { const m = await import('../painel/PainelDoDono'); setDentro(() => m.PainelDoDono); } setDados(d); };
  const falhou = () => setRecado('Não deu para falar com o servidor. Recarregue a página.'), dentro = useRef(false);
  useEffect(() => { dentro.current = !!dados?.entrou; }, [dados]);
  /** Direto, se der; se não, mostra a porta com o motivo. */
  const entrar = async () => {
    setRecado('');
    try { let d = await ler(); if (!d.entrou && d.pelaConta) d = (await abrirPelaConta()) ?? { ligado: true, entrou: false }; if (d.ligado && !d.entrou) setRecado(PELO_GOOGLE); await mostrar(d); } catch { falhou(); }
  };
  useEffect(() => {
    const veio = chegadas[/^#entrou=(\w+)$/.exec(location.hash)?.[1] ?? ''], direto = () => location.hash === '#abrir', limpar = () => history.replaceState(null, '', location.pathname);
    if (veio) { setRecado(veio); limpar(); }
    // Quem toca em "Painel" no topo entra direto; quem saiu do painel volta a esta porta e escolhe.
    if (direto()) { limpar(); void entrar(); } else ler().then(mostrar).catch(falhou);
    // O mesmo botão, já nesta página.
    const mudou = () => { if (!direto()) return; limpar(); if (!dentro.current) void entrar(); };
    addEventListener('hashchange', mudou); return () => removeEventListener('hashchange', mudou);
  }, []);
  return (
    <Moldura>
      <main className="faixa painel-do-dono" id="conteudo" tabIndex={-1}>
        <h1>Painel</h1>
        {dados?.entrou && Dentro ? <Dentro inicio={dados} aoSair={(porque = '') => { setRecado(porque); setDados({ ligado: true, entrou: false }); ler().then(setDados).catch(falhou); }} /> : (
          <section className="cartao">
            {!dados ? <p role="status">{recado ? '' : 'Abrindo…'}</p> : !dados.ligado ? <p>O painel está fechado neste endereço.</p> : <>
              <p>Esta página é só de quem cuida da Jogarena.</p>
              <p className="acoes">{dados.pelaConta && <button type="button" className="botao" onClick={() => void entrar()}>Abrir o painel</button>}<a className={dados.pelaConta ? 'botao escuro' : 'botao'} href="/api/painel/entrar">Entrar com Google</a></p>
            </>}
            <Recado texto={recado} />
          </section>
        )}
      </main>
    </Moldura>
  );
}
