// O que o dono mudou pelo painel, como public/estado.js guardou: jogos fora do ar, aviso e presentes.
import { useMemo } from 'react';
import type { Jogo } from '../../jogos/cadastro';
import { CONQUISTAS, type Conquista } from '../../jogos/comum/album';
import { useGuardado } from './desafio';
import { prontos, type JogoPronto } from './jogos';

export interface AjustesDoSite { fora: Jogo[]; aviso: string; presenteEm: number }
const NENHUM: AjustesDoSite = { fora: [], aviso: '', presenteEm: 0 };
export function useAjustes(): AjustesDoSite {
  const texto = useGuardado('jogarena.site');
  return useMemo(() => {
    try { const s = JSON.parse(texto || '{}') as Partial<AjustesDoSite>; return { fora: Array.isArray(s.fora) ? s.fora : NENHUM.fora, aviso: String(s.aviso ?? ''), presenteEm: Number(s.presenteEm) || 0 }; } catch { return NENHUM; }
  }, [texto]);
}
/** Os jogos que estão no ar. O servidor não deixa tirar todos; se acontecer, valem todos, para nenhuma tela ficar sem jogo. */
export function useProntos(): JogoPronto[] {
  const { fora } = useAjustes();
  return useMemo(() => { const l = prontos.filter(j => !fora.includes(j.id)); return !fora.length || !l.some(j => j.onde.celular) ? prontos : l; }, [fora]);
}
/** As conquistas dos jogos no ar e as gerais. A que a pessoa já ganhou de um jogo fora do ar continua guardada e volta com ele. */
export function useConquistas(): Conquista[] {
  const no = useProntos();
  return useMemo(() => (no === prontos ? CONQUISTAS : CONQUISTAS.filter(c => !c.jogo || no.some(j => j.id === c.jogo))), [no]);
}
