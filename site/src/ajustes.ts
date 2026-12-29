// O que o dono mudou pelo painel, como public/estado.js guardou: jogos fora do ar, aviso e presentes.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Jogo } from '../../jogos/cadastro';
import { CONQUISTAS, type Conquista } from '../../jogos/comum/album';
import { useGuardado } from './desafio';
import { prontos, type JogoPronto } from './jogos';

export interface AjustesDoSite { fora: Jogo[]; aviso: string; destaque: string; presenteEm: number }
const NENHUM: AjustesDoSite = { fora: [], aviso: '', destaque: '', presenteEm: 0 };
const ler = (texto: string | null): AjustesDoSite => {
  try { const s = JSON.parse(texto || '{}') as Partial<AjustesDoSite>; return { fora: Array.isArray(s.fora) ? s.fora : NENHUM.fora, aviso: String(s.aviso ?? ''), destaque: String(s.destaque ?? ''), presenteEm: Number(s.presenteEm) || 0 }; } catch { return NENHUM; }
};
export function useAjustes(): AjustesDoSite {
  const texto = useGuardado('jogarena.site');
  return useMemo(() => ler(texto), [texto]);
}
/** O jogo que o dono pôs em destaque. O que o aparelho já sabia vale sempre; se a novidade demorar ou a pessoa já estiver mexendo na página, fica para a próxima visita: a arte grande não pode trocar debaixo do dedo. */
export function useDestaque(): string {
  const { destaque } = useAjustes(), [vale, setVale] = useState(''), sabia = useRef<string | null>(null);
  useEffect(() => {
    if (sabia.current === null) { try { sabia.current = ler(localStorage.getItem('jogarena.site')).destaque; } catch { sabia.current = ''; } }
    if (scrollY < 40 && (destaque === sabia.current || performance.now() < 3000)) setVale(destaque);
  }, [destaque]);
  return vale;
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
