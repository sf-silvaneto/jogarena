// Adaptado do Fuji Drift, (c) 2026 Diffusion Studio Inc., licenca MIT (public/licencas.txt).
// Piloto simulado: guia o carro na abertura, calcula a velocidade de curva para a ajuda e corre nos testes.
import { type Car, type Input, slip, step } from './driving.ts';
import { clamp, frame, meters } from './map.ts';

export const estilos = {
  calmo: { intervalo: .21, atraso: .18, mira: .9, olhar: .79, folga: .035, ganho: 1.65, previsao: .13, teto: 28, lateral: 8.7, freio: 7 },
  bom: { intervalo: .125, atraso: .105, mira: .35, olhar: .72, folga: .035, ganho: 2.8, previsao: .14, teto: 36, lateral: 11, freio: 9 },
};
export type Estilo = typeof estilos.calmo;

/** Velocidade (m/s) que ainda cabe na curva mais fechada logo a frente. */
export function velocidadeDaCurva(s: number, veloz: number, e: Pick<Estilo, 'atraso' | 'intervalo' | 'teto' | 'lateral' | 'freio'>, horizonte = 80): number {
  const reacao = veloz * (e.atraso + .6 * e.intervalo);
  let alvo = e.teto;
  for (let d = 8; d <= horizonte; d += 8) {
    const meio = s + d / meters, a = frame(meio - 9 / meters).dir, b = frame(meio + 9 / meters).dir;
    const curva = Math.abs(a.x * b.z - a.z * b.x) / 18, sobra = Math.max(0, d - reacao - 7);
    alvo = Math.min(alvo, Math.sqrt(e.lateral / curva + 2 * e.freio * sobra));
  }
  return alvo;
}

export function piloto(e: Estilo, semente = 1) {
  const sorte = () => { semente = (Math.imul(semente, 1664525) + 1013904223) >>> 0; return semente / 2147483648 - 1; };
  let atual: Input = { steer: 0, throttle: false, brake: false, handbrake: false }, pendente = atual;
  let tique = 0, proximo = 0, aplicar = -1, mira = 0, ritmo = 0, rumoAntes: number | null = null, tiqueAntes = 0;
  return (car: Car): Input => {
    if (tique === proximo) {
      const veloz = Math.hypot(car.forward, car.sideways);
      ritmo += .3 * (e.mira * sorte() - ritmo);
      mira += .35 * (e.mira * sorte() - mira);
      const alvo = velocidadeDaCurva(car.s, veloz, e) * (1 + ritmo * .18);
      const p = frame(car.s + Math.max(9, veloz * e.olhar + 4) / meters).offset(mira / meters);
      const rumo = car.yaw - slip(car), giro = (rumo - (rumoAntes ?? car.yaw)) / (Math.max(1, tique - tiqueAntes) * step);
      rumoAntes = rumo; tiqueAntes = tique;
      const erro = Math.sin(Math.atan2(p.x - car.x, car.z - p.z) - (rumo + giro * e.previsao));
      pendente = {
        steer: Math.abs(erro) < e.folga ? 0 : clamp(erro * e.ganho, -1, 1),
        throttle: veloz < alvo + (atual.throttle ? .3 : -.7), brake: veloz > alvo + 1.6, handbrake: false,
      };
      proximo = tique + Math.round(e.intervalo * (1 + .2 * sorte()) / step);
      aplicar = Math.min(proximo - 1, tique + Math.round(e.atraso * (1 + .18 * sorte()) / step));
    }
    if (tique === aplicar) atual = pendente;
    tique++;
    return atual;
  };
}
