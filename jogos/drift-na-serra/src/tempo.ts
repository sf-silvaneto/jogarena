// Tempo jogado no dia e limite escolhido em /tempo/. Fica so no aparelho.
// As chaves e a conta tambem existem em site/src/tempo.ts e jogos/defenda-o-fogo/src/65-tempo.js. Mude nos tres. Drift no Lago e Resgate no Temporal usam este arquivo.
const EXTRA = 5;
let soma = 0, memoria = '';
export const ler = (k: string): string => { try { return localStorage.getItem(k) ?? ''; } catch { return ''; } };
export const gravar = (k: string, v: string): void => { try { localStorage.setItem(k, v); } catch { /* aba anonima: vale so agora */ } };
const dia = () => Math.floor((Date.now() - 3 * 3600000) / 86400000);

function hoje(): { s: number; x: number } {
  const [d, s = 0, x = 0] = (ler('jogarena.tempo') || memoria).split(':').map(Number);
  return d === dia() ? { s: s > 0 ? s : 0, x: x > 0 ? x : 0 } : { s: 0, x: 0 };
}
function salvar(s: number, x: number) { memoria = `${dia()}:${Math.round(s)}:${x}`; gravar('jogarena.tempo', memoria); }
const limite = () => { const m = Math.floor(Number(ler('jogarena.limite'))); return m > 0 && m <= 1440 ? m : 0; };

export function guardarTempo() { if (soma < 1) return; const h = hoje(); salvar(h.s + soma, h.x); soma = 0; }
export function contarTempo(segundos: number) { soma += Math.min(1, segundos); if (soma >= 5) guardarTempo(); }
export function tempoAcabou() { const m = limite(), h = hoje(); return m > 0 && h.s + soma >= (m + h.x) * 60; }
let marca = 9;
/** O recado de que o limite esta perto, uma vez a 5 minutos e outra a 1 minuto do fim. Com limite de 5, so a de 1 minuto. Vazio no resto do tempo. */
export function avisoDoTempo(): string {
  const m = limite(); if (!m) return '';
  const h = hoje(), resta = (m + h.x) * 60 - h.s - soma, agora = resta <= 0 ? 0 : resta <= 60 ? 1 : resta <= 300 && m + h.x > 5 ? 5 : 9, novo = agora < marca; marca = agora;
  return !novo || !agora ? '' : agora === 1 ? 'Falta 1 minuto para o limite de hoje' : `Faltam ${Math.ceil(resta / 60)} minutos para o limite de hoje`;
}
export const podePedirMais = () => hoje().x === 0;
export function maisTempo() { guardarTempo(); const h = hoje(); salvar(h.s, h.x + EXTRA + Math.max(0, Math.ceil(h.s / 60) - limite())); }
export const jogouHoje = () => hoje().s + soma;
export function fraseDoTempo(): string {
  const m = Math.floor(jogouHoje() / 60);
  if (m < 1) return 'Hoje você jogou menos de 1 minuto.';
  if (m < 60) return `Hoje você jogou ${m} ${m === 1 ? 'minuto' : 'minutos'}.`;
  return `Hoje você jogou ${Math.floor(m / 60)} h${m % 60 ? ` e ${m % 60} min` : ''}.`;
}
