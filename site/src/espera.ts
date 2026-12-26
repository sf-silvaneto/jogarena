// Esperas curtas entre ações repetidas. Seguram o toque sem querer e o vai e vem; quem barra abuso de verdade é o servidor (LIMITES, em servidor/ranking.ts).
import { useEffect, useState } from 'react';

/** Em segundos. O texto dos Termos cita os números: mude nos dois. */
export const ESPERAS = { apelido: 60, sortear: 2, avatar: 2, codigo: 60 };
export type Espera = keyof typeof ESPERAS;
const CHAVE = 'jogarena.espera';
function ler(): Partial<Record<Espera, number>> {
  try { const v: unknown = JSON.parse(localStorage.getItem(CHAVE) ?? '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; }
}
/** Quanto falta, em segundos inteiros. Um horário distante demais é relógio mexido, e não segura ninguém. */
export function faltamPara(ate: unknown, tipo: Espera, agora = Date.now()): number {
  const falta = typeof ate === 'number' ? Math.ceil((ate - agora) / 1000) : 0;
  return falta > 0 && falta <= ESPERAS[tipo] ? falta : 0;
}
/** Vale também depois de recarregar a página. */
export function useEspera(tipo: Espera): [faltam: number, comecar: () => void] {
  const [ate, setAte] = useState(0), [, bater] = useState(0), faltam = faltamPara(ate, tipo);
  useEffect(() => setAte(Number(ler()[tipo]) || 0), [tipo]);
  useEffect(() => {
    if (!faltam) return;
    const t = setInterval(() => bater(n => n + 1), 500);
    return () => clearInterval(t);
  }, [faltam > 0]);
  return [faltam, () => {
    const fim = Date.now() + ESPERAS[tipo] * 1000;
    try { localStorage.setItem(CHAVE, JSON.stringify({ ...ler(), [tipo]: fim })); } catch { /* vale enquanto a página estiver aberta */ }
    setAte(fim);
  }];
}
