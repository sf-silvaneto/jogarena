// Um pescador automatico, so para testes, fotos e calibragem: lanca, espera a boia afundar, fisga e puxa sem arrebentar. Usa os mesmos comandos da pessoa.
import type { Motor } from './motor.ts';
export function criarRobo(app: Motor, { reacao = .35, alvo = .8, cartao = 1.4 } = {}) {
  const g = app.game, e = app.input; let espera = 0, mostra = 0, solta = false;
  return (dt: number) => {
    const r = g.rod, f = g.fight; if (!r.equipped) return;
    if (f) { if (f.tension > alvo) solta = true; else if (f.tension < alvo * .72) solta = false; e.mouseDown = !solta; espera = 0; return; }
    if (g.landing) { e.mouseDown = false; mostra += dt; if (mostra > cartao) { e.mouseDown = true; mostra = 0; } return; } mostra = 0;
    if (r.state === 'idle') { if (e.mouseDown) { e.mouseDown = false; return; } espera += dt; if (espera > .5) { e.mouseDown = true; espera = 0; } return; }
    if (r.state === 'windup') { espera += dt; if (espera > .8) { e.mouseDown = false; espera = 0; } return; }
    if (r.state === 'floating' && g.bite?.phase === 'take') { espera += dt; e.mouseDown = espera > reacao; return; }
    espera = 0; e.mouseDown = false;
  };
}
