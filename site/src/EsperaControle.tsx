// Baixa a parte do controle só para quem tem um. O navegador conta que ele existe no primeiro botão apertado.
import { useEffect, useState, type ComponentType } from 'react';
import { LEMBRETE } from './leitura-do-controle';

export function EsperaControle() {
  const [Parte, setParte] = useState<ComponentType | null>(null);
  useEffect(() => {
    if (!navigator.getGamepads) return;
    const abrir = () => { removeEventListener('gamepadconnected', abrir); void import('./Controle').then(m => setParte(() => m.Controle), () => addEventListener('gamepadconnected', abrir)); };
    let lembra = false; try { lembra = !!sessionStorage.getItem(LEMBRETE); } catch { /* aba anônima */ }
    if (lembra || [...navigator.getGamepads()].some(Boolean)) abrir(); else addEventListener('gamepadconnected', abrir);
    return () => removeEventListener('gamepadconnected', abrir);
  }, []);
  return Parte && <Parte />;
}
