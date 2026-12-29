import { useEffect, useState, type ComponentType } from 'react';
import type { RespostaPainel } from '../../../servidor/painel';
import { Moldura } from '../Moldura';
import { Recado } from '../Recado';

const chegadas: Record<string, string> = { nao: 'Não foi possível entrar: esta conta Google não abre o painel.', erro: 'Não deu para entrar agora. Tente de novo.' };

/** Só a porta. O painel em si é um arquivo à parte, que baixa depois de o servidor confirmar que é o dono; os dados vêm sempre do servidor. */
export function Painel() {
  const [dados, setDados] = useState<RespostaPainel | null>(null), [Dentro, setDentro] = useState<ComponentType<{ inicio: RespostaPainel; aoSair: () => void }> | null>(null), [recado, setRecado] = useState('');
  useEffect(() => {
    const veio = chegadas[/^#entrou=(\w+)$/.exec(location.hash)?.[1] ?? ''];
    if (veio) { setRecado(veio); history.replaceState(null, '', location.pathname); }
    fetch('/api/painel').then(async r => {
      if (!r.ok) throw new Error();
      const d = (await r.json()) as RespostaPainel;
      if (d.entrou) { const m = await import('../PainelDoDono'); setDentro(() => m.PainelDoDono); }
      setDados(d);
    }).catch(() => setRecado('Não deu para falar com o servidor. Recarregue a página.'));
  }, []);
  return (
    <Moldura>
      <main className="faixa painel-do-dono" id="conteudo" tabIndex={-1}>
        <h1>Painel</h1>
        {dados?.entrou && Dentro ? <Dentro inicio={dados} aoSair={() => setDados({ ligado: true, entrou: false })} /> : (
          <section className="cartao">
            {!dados ? <p role="status">{recado ? '' : 'Abrindo…'}</p> : !dados.ligado ? <p>O painel está fechado neste endereço.</p> : <>
              <p>Esta página é só de quem cuida da Jogarena.</p>
              <p className="acoes"><a className="botao" href="/api/painel/entrar">Entrar com Google</a></p>
            </>}
            <Recado texto={recado} />
          </section>
        )}
      </main>
    </Moldura>
  );
}
