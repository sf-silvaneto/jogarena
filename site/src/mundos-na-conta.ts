// A ilha e a vida de pescador iguais em todos os aparelhos de quem entrou com Google.
// Só um lado mudou: vale o que mudou. Os dois mudaram: ninguém é trocado, e Meu progresso pergunta qual fica.
import { useSyncExternalStore } from 'react';
import { CHAVE_DO_MUNDO, lerMundo, MAIOR_NO_SERVIDOR, marcaDe, MUNDOS, type Mundo, type MundoLido } from '../../jogos/comum/mundos';
import type { RespostaMundos } from '../../servidor/mundos';
import { ler } from './desafio';

/** O que este aparelho e a conta tinham em comum na última vez: o número da versão e um resumo do texto. */
const LEMBRETE = 'jogarena.mundos';
type Lembrete = Partial<Record<Mundo, { versao: number; marca: string }>>;
/** `versao` nula: chegou por código, e não pela conta. */
export interface Duvida { chegou: MundoLido; versao: number | null }
let duvidas: Partial<Record<Mundo, Duvida>> = {}, quando = 0, ultima = '', emCurso: Promise<boolean> | null = null;
const ouvintes = new Set<() => void>(), avisar = () => window.dispatchEvent(new Event('jogarena:guardado'));
function duvidar(m: Mundo, d?: Duvida) { duvidas = { ...duvidas, [m]: d }; if (!d) delete duvidas[m]; ouvintes.forEach(f => f()); }
const assinar = (f: () => void) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; }, NENHUMA = {};
export const useDuvidas = (): Partial<Record<Mundo, Duvida>> => useSyncExternalStore(assinar, () => duvidas, () => NENHUMA);

const lembrete = (): Lembrete => { try { return JSON.parse(ler(LEMBRETE) || '{}') as Lembrete; } catch { return {}; } };
const lembrar = (m: Mundo, versao: number, texto: string) => localStorage.setItem(LEMBRETE, JSON.stringify({ ...lembrete(), [m]: { versao, marca: marcaDe(texto) } }));
export const daqui = (m: Mundo): MundoLido | null => { const t = ler(CHAVE_DO_MUNDO[m]); return t ? lerMundo(t) : null; };
export const marcaDosMundos = () => MUNDOS.map(m => marcaDe(ler(CHAVE_DO_MUNDO[m]))).join();
/** Falso se o navegador não deixou guardar. */
export function porNoAparelho(l: MundoLido): boolean {
  try { localStorage.setItem(CHAVE_DO_MUNDO[l.mundo], l.texto); } catch { return false; }
  avisar(); return true;
}
/** Com o jogo aberto em outra aba, trocar por baixo não adianta: ele grava o dele por cima. */
async function aberto(m: Mundo): Promise<boolean> {
  try { return !!(await navigator.locks.query()).held?.some(l => l.name === `jogarena.${m}`); } catch { return false; }
}
async function pedir(corpo?: unknown, resto = ''): Promise<{ status: number; d: RespostaMundos }> {
  const r = await fetch('/api/conta/mundos' + resto, corpo ? { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) } : {});
  return { status: r.status, d: (await r.json()) as RespostaMundos };
}
async function mandar(l: MundoLido, base: number): Promise<boolean> {
  const { status, d } = await pedir({ texto: l.texto, base });
  if (status !== 200 || !d.versao) return false;
  lembrar(l.mundo, d.versao, l.texto); return true;
}
async function acertar(m: Mundo, versao: number): Promise<boolean> {
  const aqui = daqui(m), antes = lembrete()[m], mudouLa = versao !== (antes?.versao ?? 0), mudouAqui = !!aqui && marcaDe(aqui.texto) !== antes?.marca;
  if (!mudouLa) return !mudouAqui || (aqui.texto.length <= MAIOR_NO_SERVIDOR && mandar(aqui, versao));
  // A conta não tem nada: quem lembrava de uma versão estava em outra conta, ou ela foi apagada.
  if (!versao) return !aqui || mandar(aqui, 0);
  if (await aberto(m)) return false;
  const { status, d } = await pedir(undefined, `?mundo=${m}`), la = status === 200 && d.texto ? lerMundo(d.texto) : null;
  if (!la || !d.versao) return false;
  if (mudouAqui && aqui.texto !== la.texto) { duvidar(m, { chegou: la, versao: d.versao }); return false; }
  if (!porNoAparelho(la)) return false;
  lembrar(m, d.versao, la.texto); return true;
}
/** Verdadeiro quando a conta e este aparelho ficaram iguais. */
export function sincronizarMundos(forcar = false): Promise<boolean> {
  const agora = marcaDosMundos();
  if (!forcar && agora === ultima && Date.now() - quando < 300_000) return Promise.resolve(true);
  emCurso ??= (async () => {
    try {
      const { status, d } = await pedir(); if (status !== 200 || !d.versoes) return false;
      let ok = true; for (const m of MUNDOS) if (duvidas[m] || !(await acertar(m, d.versoes[m] ?? 0))) ok = false;
      ultima = marcaDosMundos(); quando = Date.now(); return ok;
    } catch { return false; } // sem internet: tenta de novo na próxima visita
  })().finally(() => { emCurso = null; });
  return emCurso;
}
/** O que veio no código. Com outra ilha no lugar, pergunta antes. Falso se o navegador não deixou guardar. */
export function receberMundos(textos: string[]): boolean {
  let ok = true;
  for (const l of textos.map(lerMundo)) if (l) { const aqui = daqui(l.mundo); if (aqui && aqui.texto !== l.texto) duvidar(l.mundo, { chegou: l, versao: null }); else if (!porNoAparelho(l)) ok = false; }
  return ok;
}
/** A resposta da pessoa à dúvida. Falso se não deu certo: a dúvida continua, e nada muda. */
export async function decidir(m: Mundo, ficaADaqui: boolean): Promise<boolean> {
  const d = duvidas[m], aqui = daqui(m); if (!d) return true;
  try {
    if (!ficaADaqui) { if (!porNoAparelho(d.chegou)) return false; if (d.versao !== null) lembrar(m, d.versao, d.chegou.texto); }
    else if (d.versao !== null && aqui && !(await mandar(aqui, d.versao))) return false;
  } catch { return false; }
  duvidar(m); return true;
}
export function esquecerMundos(): void {
  duvidas = {}; ultima = ''; ouvintes.forEach(f => f());
  try { localStorage.removeItem(LEMBRETE); } catch { /* nada guardado */ }
}
