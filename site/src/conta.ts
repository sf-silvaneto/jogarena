// O progresso na página: ler, levar por código e, para quem entrou com Google, manter igual em todos os aparelhos.
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { deCodigo, gravarNoAparelho, juntar, lerDoAparelho, limpar, paraCodigo, type Progresso } from '../../jogos/comum/progresso';
import type { RespostaConta } from '../../servidor/conta';
import { esquecerMundos, sincronizarMundos } from './mundos-na-conta';
import { assinar, esquecer, useGuardado } from './desafio';

/** Só um lembrete de que há conta, para não perguntar ao servidor em toda visita. Quem prova a entrada é o cookie, que a página não lê. */
const LEMBRETE = 'jogarena.conta';
const avisar = () => window.dispatchEvent(new Event('jogarena:guardado'));

export function useProgresso(): Progresso | null {
  const codigo = useSyncExternalStore(assinar, () => paraCodigo(lerDoAparelho()), () => '');
  return useMemo(() => (codigo ? deCodigo(codigo) : null), [codigo]);
}
export const useTemConta = () => useGuardado(LEMBRETE) === '1';
export function lembrarConta(): void {
  try { localStorage.setItem(LEMBRETE, '1'); } catch { /* aba anônima: a sessão vale mesmo assim */ }
  avisar();
}
/** Junta o que chegou com o deste aparelho. Falso se o navegador não deixou guardar. */
export function receber(p: Progresso): boolean {
  const ok = gravarNoAparelho(juntar(lerDoAparelho(), p));
  avisar();
  return ok;
}

export type Situacao = 'parado' | 'salvando' | 'salvo' | 'falhou' | 'saiu';
let ultimo = '', quando = 0, emCurso: Promise<Situacao> | null = null;
export async function chamar(metodo: string, endereco = '/api/conta', corpo: unknown = {}): Promise<Response> {
  return fetch(endereco, metodo === 'GET' ? {} : { method: metodo, headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });
}
async function enviar(): Promise<Situacao> {
  try {
    const r = await chamar('PUT', '/api/conta', { progresso: lerDoAparelho() });
    if (r.status === 401) { esquecer(LEMBRETE); return 'saiu'; }
    if (!r.ok) return 'falhou';
    const d = (await r.json()) as RespostaConta;
    if (!d.progresso) return 'falhou';
    if (!gravarNoAparelho(juntar(lerDoAparelho(), limpar(d.progresso)))) return 'falhou';
    ultimo = paraCodigo(lerDoAparelho());
    quando = Date.now();
    avisar();
    return 'salvo';
  } catch {
    return 'falhou'; // sem internet: tenta de novo na próxima visita ou mudança
  }
}
export function sincronizar(forcar = false): Promise<Situacao> {
  if (!forcar && paraCodigo(lerDoAparelho()) === ultimo && Date.now() - quando < 300_000) return Promise.resolve('salvo');
  emCurso ??= enviar().finally(() => { emCurso = null; });
  return emCurso;
}
/** Fica no topo de todas as páginas: quem tem conta salva ao abrir o site, ao voltar do jogo e ao mudar um favorito. */
export function useSincronia(): void {
  const tem = useTemConta();
  useEffect(() => {
    if (!tem) return;
    let espera = 0;
    const logo = () => { clearTimeout(espera); espera = window.setTimeout(() => { void sincronizar(); void sincronizarMundos(); }, 1200); };
    logo();
    window.addEventListener('jogarena:guardado', logo);
    window.addEventListener('pageshow', logo);
    return () => { clearTimeout(espera); window.removeEventListener('jogarena:guardado', logo); window.removeEventListener('pageshow', logo); };
  }, [tem]);
}
/** Nulo enquanto não se sabe se o login está aberto. */
export function useConta(): [RespostaConta | null, (r: RespostaConta) => void] {
  const [conta, setConta] = useState<RespostaConta | null>(null);
  useEffect(() => {
    let vale = true;
    chamar('GET').then(async r => (r.ok ? ((await r.json()) as RespostaConta) : null)).then(d => { if (vale && d) setConta(d); }, () => {});
    return () => { vale = false; };
  }, []);
  return [conta, setConta];
}
/** O sair e o apagar esquecem a conta neste aparelho. */
export const esquecerConta = () => { ultimo = ''; esquecerMundos(); esquecer(LEMBRETE); };
