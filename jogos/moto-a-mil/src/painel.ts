// O que aparece por cima da corrida: lugar, distancia do rival, tempo, a proxima curva, o aviso de freio, o mapa e a velocidade.
// As contas (distancia em segundos, curva seguinte, ponto de freada) sao do original, em estrada/hud.js e estrada/course/guidance.js.
import { drawMini } from './estrada/course-map.js';
import { guidance } from './estrada/course/guidance.js';
import { cornerTarget, raceTiming, speedText } from './estrada/hud.js';
import type { Partida } from './partida.ts';

const SETAS = ['M14 41V29Q14 23 19 18L32 6 M19 6H32V19', 'M10 41V27Q10 15 22 15H39 M30 6L39 15L30 24', 'M10 41V20Q10 8 21 8Q27 8 31 14L39 26 M26 23L39 26L41 13', 'M10 41V19A13 13 0 0 1 36 19V35 M27 26L36 35L45 26'];
export const relogio = (x: number) => { const d = Math.floor(Math.max(0, x) * 10); return `${Math.floor(d / 600)}:${String(Math.floor(d / 10) % 60).padStart(2, '0')},${d % 10}`; };

export function criarPainel(raiz: HTMLElement) {
  const q = (s: string) => raiz.querySelector<HTMLElement>(s)!, por = (e: HTMLElement, x: string) => { if (e.textContent !== x) e.textContent = x; };
  const lugar = q('.lugar b'), rival = q('.rival'), tempo = q('.tempo b'), trilho = q('.tempo i'), curva = q('.curva'), seta = q('.curva svg'), traco = seta.firstElementChild!, dist = q('.curva b'), alvo = q('.curva span'), sinal = q('.sinal'), mini = q('.mini'), mapa = q('.mini canvas') as HTMLCanvasElement, vel = q('.vel b'), marcha = q('.vel i'), esq = q('.perto.esq'), dir = q('.perto.dir'), luzes = q('.luzes');
  let atual: Partida | null = null, conta: any, marcas: any, guia: any, largura = 0, ultima: any;
  new ResizeObserver(([e]) => { if (e!.contentRect.width) largura = e!.contentRect.width; }).observe(mapa);
  return (p: Partida, dicas: boolean, comMapa: boolean) => {
    const r = p.corrida, eu = r.player; if (atual !== p) { atual = p; conta = raceTiming(r); marcas = guia = ultima = undefined; }
    const i = conta(); por(lugar, `${p.lugar}º`);
    por(rival, r.time < .5 ? '' : `Nº ${i.number} ${i.leading ? 'atrás' : 'à frente'}: ${i.gap.toFixed(1).replace('.', ',')} ${i.metres ? 'm' : 's'}`);
    por(tempo, relogio(p.tempo)); trilho.style.transform = `scaleX(${p.caminho})`;
    luzes.hidden = r.time >= 1 || r.time < -3; if (!luzes.hidden) luzes.dataset.acesas = String(r.time >= 0 ? 0 : 4 - Math.ceil(-r.time));
    const g: any = guidance(eu, guia, p.ate); guia = g; const c = g.preview; curva.hidden = !dicas || !c || r.time < 0 || !!p.caida;
    if (!curva.hidden) {
      if (ultima !== c) { ultima = c; const tipo = c.angle > 2.65 ? 3 : c.angle > 1.74 ? 2 : c.angle > .75 ? 1 : 0; traco.setAttribute('d', SETAS[tipo]!); seta.style.transform = `scaleX(${c.side})`; curva.setAttribute('aria-label', `Curva para a ${c.side < 0 ? 'esquerda' : 'direita'}`); }
      const a: any = cornerTarget(c, eu.s); por(dist, a.speed ? a.distance : 'Saída'); por(alvo, a.speed ? `${speedText(c, a.apex)} km/h` : ''); curva.classList.toggle('vira', !!g.turn);
    }
    const s = !dicas || r.time < 0 || p.caida ? '' : g.brake ? 'Freie!' : g.prepare ? 'Freie já, já' : g.accelerate ? 'Acelere' : p.ate - eu.s < 400 && !c ? `Chegada: ${Math.max(0, 10 * Math.ceil((p.ate - eu.s) / 10))} m` : '';
    sinal.hidden = !s; por(sinal, s); sinal.dataset.tipo = g.brake ? 'freia' : '';
    mini.hidden = !comMapa; if (comMapa) marcas = drawMini(mapa, r, dicas && c, largura, marcas, p.ate);
    por(vel, String(Math.round(eu.v * 3.6))); por(marcha, String(eu.gear));
    esq.hidden = !(i.left || i.closingLeft); dir.hidden = !(i.right || i.closingRight);
  };
}
