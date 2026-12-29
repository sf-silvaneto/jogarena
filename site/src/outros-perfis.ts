// Mais de uma pessoa no mesmo navegador. Quem está jogando usa as chaves de sempre, que os jogos já leem;
// os outros ficam inteiros em uma chave só, à espera. Trocar é guardar um e abrir o outro. Nada disso vai para o servidor.
import { useMemo } from 'react';
import { daJogarena } from '../../jogos/comum/progresso';
import { ler, useGuardado } from './desafio';

const CHAVE = 'jogarena.perfis';
export const MAXIMO = 4;
/** O que é do aparelho e não muda com a pessoa: a senha do responsável, o tema, a conta e as esperas. O tempo e o limite são de cada um. */
const DO_APARELHO = [CHAVE, 'jogarena.senha', 'jogarena.tema', 'jogarena.conta', 'jogarena.espera', 'jogarena.site', 'jogarena.passe', 'jogarena.avatar-pronto', 'jogarena.painel', 'jogarena.visita'];
export type Perfil = Record<string, string>;
export const nomeDe = (p: Perfil) => p['jogarena.nome'] || 'Sem apelido';

function abrir(texto: string): Perfil[] {
  try {
    const v: unknown = JSON.parse(texto || '[]');
    return Array.isArray(v) ? v.filter((p): p is Perfil => !!p && typeof p === 'object' && Object.values(p).every(x => typeof x === 'string')) : [];
  } catch { return []; }
}
export function useOutros(): Perfil[] {
  const texto = useGuardado(CHAVE);
  return useMemo(() => abrir(texto), [texto]);
}
const daPessoa = () => Object.keys(localStorage).filter(c => daJogarena(c) && !DO_APARELHO.includes(c));
function guardarOutros(outros: Perfil[]) {
  if (outros.length) localStorage.setItem(CHAVE, JSON.stringify(outros)); else localStorage.removeItem(CHAVE);
}
/** Falso se o navegador não deixou guardar; nesse caso, ninguém perde nada. */
function entrar(proximo: Perfil, outros: Perfil[]): boolean {
  try {
    const atual = Object.fromEntries(daPessoa().map(c => [c, localStorage.getItem(c) ?? '']));
    // Perfil novo, ou de antes de o limite ser de cada um, começa com o limite de quem está jogando: trocar de perfil não pode ser um jeito de fugir dele.
    if (proximo['jogarena.tempo'] === undefined && proximo['jogarena.limite'] === undefined && atual['jogarena.limite']) proximo = { ...proximo, 'jogarena.limite': atual['jogarena.limite'] };
    // Primeiro guarda todo mundo, com quem vai entrar junto: se a página fechar no meio, está tudo ali.
    guardarOutros([...outros, atual, proximo]);
    for (const c of daPessoa()) localStorage.removeItem(c);
    for (const [c, v] of Object.entries(proximo)) if (daJogarena(c) && !DO_APARELHO.includes(c)) localStorage.setItem(c, v);
    guardarOutros([...outros, atual]);
    return true;
  } catch { return false; }
}
export const trocarPara = (i: number): boolean => { const todos = abrir(ler(CHAVE)), p = todos[i]; return !!p && entrar(p, todos.filter(x => x !== p)); };
export const criarPerfil = (nome: string): boolean => { const todos = abrir(ler(CHAVE)); return todos.length + 1 < MAXIMO && entrar({ 'jogarena.nome': nome }, todos); };
export function removerPerfil(i: number): boolean {
  try { guardarOutros(abrir(ler(CHAVE)).filter((_, n) => n !== i)); } catch { return false; }
  window.dispatchEvent(new Event('jogarena:guardado'));
  return true;
}
