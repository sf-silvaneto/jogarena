// O caminho dito em texto, para quem usa leitor de tela: as placas do mar so existem desenhadas.
import type { Resgate } from './resgate.ts';
import { LUGARES } from './resgate.ts';

const lado = (q: number) => { const a = Math.abs(q); return a < .35 ? 'em frente' : a > 2.4 ? 'atrás' : `${a < 1 ? 'um pouco ' : ''}à ${q > 0 ? 'direita' : 'esquerda'}`; };
/** Para onde ir agora: o farol com o barco cheio, ou o bote mais perto. rumo: o do barco, em radianos. */
export function paraOnde(r: Pick<Resgate, 'botes' | 'aBordo'>, x: number, z: number, rumo: number): { alvo: string; lado: string; metros: number } | null {
  const cheio = r.aBordo === LUGARES, longe = (p: { x: number; z: number }) => Math.hypot(p.x - x, p.z - z);
  const bote = cheio ? undefined : [...r.botes].sort((a, b) => longe(a) - longe(b))[0], p = bote ?? (r.aBordo ? { x: 0, z: 0 } : undefined);
  if (!p) return null;
  const q = Math.atan2(p.x - x, z - p.z) - rumo;
  return { alvo: bote ? `Bote com ${bote.gente}` : 'Farol', lado: lado(Math.atan2(Math.sin(q), Math.cos(q))), metros: Math.max(10, Math.round(longe(p) / 10) * 10) };
}

/** Fala quando muda o alvo ou o lado, ou a cada 8 segundos no mesmo caminho. Nunca antes de 2,5 segundos, para a frase terminar. */
export function criarRumo(escrever: (texto: string) => void) {
  let antes = '', desde = 9, avisou = false;
  return {
    comecar() { antes = ''; desde = 0; avisou = false; },
    passo(dt: number, r: Resgate, x: number, z: number, rumo: number) {
      desde += dt; if (desde < 2.5) return;
      if (!avisou && r.resta < 30) { avisou = true; desde = 0; escrever(`Faltam 30 segundos.${r.aBordo ? ` ${r.aBordo} a bordo: volte ao farol.` : ''}`); return; }
      const p = paraOnde(r, x, z, rumo); if (!p) return;
      const agora = `${p.alvo}|${p.lado}`; if (agora === antes && desde < 8) return;
      antes = agora; desde = 0; escrever(`${p.alvo}, ${p.lado}, ${p.metros} metros.`);
    },
  };
}
