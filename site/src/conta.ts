// O progresso na página: ler, levar por código e, para quem entrou com Google, manter igual em todos os aparelhos.
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { deCodigo, gravarNoAparelho, juntar, lerDoAparelho, limpar, paraCodigo, type Progresso } from '../../jogos/comum/progresso';
import type { RespostaConta } from '../../servidor/conta';
import { esquecerMundos, sincronizarMundos } from './mundos-na-conta';
import { assinar, esquecer, useGuardado } from './desafio';

/** Só um lembrete de que há conta, para não perguntar ao servidor em toda visita. Quem prova a entrada é o cookie, que a página não lê. */
const LEMBRETE = 'jogarena.conta';
const avisar = () => window.dispatchEvent(new Event('jogarena:guardado'));
/** Só na conta do dono: quantas denúncias esperam. Lembra no aparelho para o botão do topo não piscar; quem deixa entrar é o servidor. */
const PAINEL = 'jogarena.painel';
function lembrarPainel(d: RespostaConta): void {
  // Com o login desligado pelo painel, o servidor não diz de quem é a conta: o botão fica como estava.
  if (!d.ligado) return;
  const novo = d.painel === undefined ? null : String(d.painel);
  try { if (localStorage.getItem(PAINEL) === novo) return; if (novo === null) localStorage.removeItem(PAINEL); else localStorage.setItem(PAINEL, novo); } catch { return; }
  avisar();
}
/** O painel já sabe quantas são: o botão do topo não espera a próxima conferência. Só onde ele já aparece. */
export function anotarDenuncias(n: number): void {
  try { const antes = localStorage.getItem(PAINEL); if (antes === null || antes === String(n)) return; localStorage.setItem(PAINEL, String(n)); } catch { return; }
  avisar();
}
/** Nulo para todo mundo, menos o dono. */
export const usePainel = (): number | null => { const v = useGuardado(PAINEL); return v === '' ? null : Number(v) || 0; };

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
    if (r.status === 401) { esquecer(LEMBRETE, PAINEL); return 'saiu'; }
    if (!r.ok) return 'falhou';
    const d = (await r.json()) as RespostaConta;
    lembrarPainel(d);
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
export const esquecerConta = () => { ultimo = ''; esquecerMundos(); esquecer(LEMBRETE, PAINEL); };
