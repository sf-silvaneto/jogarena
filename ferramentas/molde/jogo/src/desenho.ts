// O que aparece na tela, em 2D e todo gerado em codigo. Se o jogo for em 3D, troque este arquivo e veja como
// jogos/resgate-no-temporal/src/jogo.ts abre o WebGL e trata a queda da placa de video.
import { ALTURA, CHAO, LARGURA, sortear, type Partida } from './partida.ts';

const TAU = Math.PI * 2, folhas = (() => { const r = sortear(7); return Array.from({ length: 70 }, () => ({ x: LARGURA * (-.12 + 1.24 * r()), y: 2.5 * r() - .7, r: .7 + .7 * r(), cor: ['#1f6b43', '#2b8150', '#17573a'][Math.floor(r() * 3)]! })); })();

export function criarDesenho(tela: HTMLCanvasElement) {
  const c = tela.getContext('2d');
  if (!c) throw new Error('sem canvas 2D');
  let larg = 1, alt = 1, k = 1;
  const bola = (x: number, y: number, r: number, cor: string) => { c.fillStyle = cor; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  return {
    /** l e a: a tela, em pixels do site. nitidez: quantos pontos de verdade por pixel. */
    medir(l: number, a: number, nitidez: number) { larg = l; alt = a; k = nitidez; tela.width = Math.max(1, Math.round(l * k)); tela.height = Math.max(1, Math.round(a * k)); },
    /** pe: quanto do fim da tela fica para os botoes de toque. */
    desenhar(p: Partida, tempo: number, vento: boolean, pe: number) {
      const u = Math.min(larg / LARGURA, (alt - pe) / ALTURA), x0 = (larg - LARGURA * u) / 2, y0 = alt - pe - ALTURA * u;
      c.setTransform(k, 0, 0, k, 0, 0);
      const ceu = c.createLinearGradient(0, 0, 0, alt); ceu.addColorStop(0, '#f7a65a'); ceu.addColorStop(.6, '#fbd58b'); ceu.addColorStop(1, '#f3e2a4');
      c.fillStyle = ceu; c.fillRect(0, 0, larg, alt);
      c.setTransform(k * u, 0, 0, k * u, k * x0, k * y0);
      const e = -x0 / u, d = e + larg / u, topo = -y0 / u, fundo = topo + alt / u;
      bola(LARGURA * .8, 5.2, 1.1, '#ffe9b0');
      c.fillStyle = '#7fae6a'; c.beginPath(); c.moveTo(e, fundo); for (let x = e; x <= d + 1; x++) c.lineTo(x, 8.6 + Math.sin(x * .45) * .7); c.lineTo(d + 1, fundo); c.fill();
      c.fillStyle = '#4c8a4e'; c.fillRect(e, CHAO - .5, d - e, fundo - CHAO + .5);
      c.fillStyle = '#6b452c'; c.beginPath(); c.moveTo(4.5, CHAO); c.quadraticCurveTo(4.9, 6, 4.3, topo); c.lineTo(5.8, topo); c.quadraticCurveTo(5.2, 6, 5.6, CHAO); c.fill();
      c.fillStyle = '#17573a'; c.fillRect(e, topo, d - e, Math.max(0, 1.1 - topo));
      for (let x = e; x < d + 1; x += 1.1) bola(x, 1.1 + .25 * Math.sin(x * 3), .85, '#17573a');
      for (const [i, f] of folhas.entries()) bola(f.x + (vento ? Math.sin(tempo * 1.4 + i) * .07 : 0), f.y, f.r, f.cor);
      for (const f of p.frutas) { bola(f.x, f.y, .34, '#2a1230'); bola(f.x - .1, f.y - .12, .09, '#b79ac0'); }
      const x = p.x, y = CHAO - .75;
      c.fillStyle = '#b8783a'; c.beginPath(); c.moveTo(x - .95, y); c.lineTo(x + .95, y); c.lineTo(x + .7, y + 1); c.lineTo(x - .7, y + 1); c.fill();
      c.strokeStyle = '#7d4c20'; c.lineWidth = .08; for (const n of [.3, .6]) { c.beginPath(); c.moveTo(x - .88 + n * .2, y + n); c.lineTo(x + .88 - n * .2, y + n); c.stroke(); }
      c.fillStyle = '#d89a55'; c.fillRect(x - 1.02, y - .1, 2.04, .24);
    },
  };
}
