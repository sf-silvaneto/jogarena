// Vibracao curta no celular e no controle. A escolha vale para todos os jogos, na chave "Vibracao" da pausa (id vibracao, em jogos/cadastro.ts).
// A chave so aparece onde algo vibra: Android ou controle com motor. No iPhone, o navegador nao deixa.
import { menosMovimento } from './conforto.ts';
import { gravar, ler } from './tempo.ts';

const CHAVE = 'jogarena.vibracao';
type Motor = { playEffect?(tipo: string, o: object): Promise<unknown> | undefined };
const motor = (): Motor | null => { for (const p of navigator.getGamepads?.() ?? []) { const m = (p as unknown as { vibrationActuator?: Motor } | null)?.vibrationActuator; if (m?.playEffect) return m; } return null; };

/** toque: a pessoa esta jogando com o dedo. Devolve a funcao que vibra: forca de 0 a 1 e duracao em ms. */
export function criarVibracao(toque: () => boolean) {
  let ligada = ler(CHAVE) ? ler(CHAVE) === 'sim' : !menosMovimento(), livre = 0;
  const b = document.getElementById('vibracao'), pintar = () => b?.setAttribute('aria-pressed', String(ligada));
  const mostrar = () => { if (b && (motor() || ('vibrate' in navigator && matchMedia('(pointer:coarse)').matches))) b.hidden = false; };
  mostrar(); pintar(); addEventListener('gamepadconnected', mostrar);
  function vibrar(forca: number, ms: number) {
    const agora = performance.now(); if (!ligada || agora < livre) return;
    livre = agora + ms + 40; // uma por vez: seguidas, viram um zumbido
    try {
      if (toque()) navigator.vibrate?.(Math.round(ms * (.4 + .6 * forca)));
      else void motor()?.playEffect?.('dual-rumble', { startDelay: 0, duration: ms * 1.6, weakMagnitude: Math.min(1, .25 + forca * .6), strongMagnitude: Math.min(1, forca * .8) })?.catch?.(() => { /* controle sem motor */ });
    } catch { /* aparelho que nao vibra */ }
  }
  b?.addEventListener('click', () => { ligada = !ligada; gravar(CHAVE, ligada ? 'sim' : 'nao'); pintar(); vibrar(.6, 40); });
  return vibrar;
}
