// Ajuda na direcao: alivia o acelerador antes da curva e segura o carro que ia rodar. Nunca vira sozinha.
import { type Car, type Input, slip } from './nucleo/driving.ts';
import { clamp, smooth } from './nucleo/map.ts';
import { velocidadeDaCurva } from './nucleo/piloto.ts';

const conta = { atraso: .1, intervalo: .1, teto: 99, lateral: 12.5, freio: 9 };
export function ajuda() {
  let alvo = 99, espera = 0;
  return (car: Car, i: Input): Input => {
    const veloz = Math.hypot(car.forward, car.sideways);
    if (espera-- <= 0) { alvo = velocidadeDaCurva(car.s, veloz, conta, 72); espera = 9; }
    const angulo = slip(car), segura = car.forward > 0 ? smooth(Math.abs(angulo), .5, .95) * smooth(veloz, 6, 10) : 0;
    const excesso = i.nitro ? 0 : veloz - alvo;
    return {
      ...i,
      steer: clamp(i.steer * (1 - .6 * segura) - Math.sign(angulo) * segura, -1, 1),
      throttle: Number(i.throttle) * (1 - smooth(excesso, 0, 2.5)),
      brake: Math.max(Number(i.brake), .55 * smooth(excesso, 2.5, 7)),
    };
  };
}
