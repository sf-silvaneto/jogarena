// As regras de uma partida: dois minutos e meio para ir o mais longe que der. Quem cai na agua volta ao ultimo ponto de retorno,
// e o relogio nao para. Sem tela: roda igual no navegador e no Node.
import { buildLevel, RETORNO, ZONES } from './motor/caminho.js';
import { Sim } from './motor/sim.js';
import { Bot } from './motor/piloto.js';

export const DURACAO = 150, PASSO = 1 / 120;
/** Quanto a pessoa fica na agua antes de voltar. */
const NA_AGUA = .8;
/** x: para os lados. y: para a frente. alto: pulo alto. corte: o golpe que corta e avanca. olha: para onde a camera aponta. */
export interface Comando { x: number; y: number; alto: boolean; corte: boolean; olha: number }
export interface Aviso { type: string; [k: string]: any }

export class Partida {
  readonly caminho; readonly sim; readonly total: number;
  resta = DURACAO; quedas = 0; lanternas = 0; /** Para as conquistas: cercas cortadas, tambores e pandas em que pulou. */ cercas = 0; tambores = 0; pandas = 0; seguidos = 0; maiorSequencia = 0; maior = 0; chegou = false; sobra = 0; comecou = false;
  private resto = 0; private molhado = 0; private esperou = 0; private piloto_?: Bot;
  private mao = { x: 0, z: 0, hi: false, dash: false, fx: 0, fz: -1 };
  /** `caminho`: o de uma partida anterior, para jogar de novo no mesmo lugar sem montar o cenario outra vez. */
  constructor(semente: number, caminho = buildLevel(semente)) { this.caminho = caminho; this.sim = new Sim(this.caminho); this.sim.events.length = 0; this.total = this.caminho.count - 1; }
  get acabou() { return this.resta <= 0 || this.chegou; }
  /** Um por bambu, e um por segundo que sobrar para quem toca o sino. */
  get pontos() { return this.maior + this.sobra; }
  get zona() { return this.sim.L.plats[this.sim.foot]!.zone as number; }
  get retorno() { return Math.floor(this.maior / RETORNO) * RETORNO; }
  get molhada() { return this.sim.state === 'dead'; }
  /** Quanto do passo seguinte ja passou, de 0 a 1: a imagem usa para nao tremer. */
  get fracao() { return this.resto / PASSO; }
  /** A mao de quem joga: perto da direcao do proximo bambu, o rumo se ajeita sozinho. */
  private guiar(c: Comando) {
    const s = this.sim, m = this.mao, fx = Math.sin(c.olha), fz = -Math.cos(c.olha); m.fx = fx; m.fz = fz; m.hi = c.alto; m.dash = c.corte;
    m.x = fx * c.y - fz * c.x; m.z = fz * c.y + fx * c.x; const forca = Math.min(1, Math.hypot(m.x, m.z)); if (forca < .08) { m.x = m.z = 0; if (!c.corte) return; }
    const q = this.caminho.plats[Math.min(this.total, s.foot + 1)]!, alvo = q.lans.find((l: any) => !l.cut) ?? q, ax = alvo.x - s.p.x, az = alvo.z - s.p.z, longe = Math.hypot(ax, az); if (longe < .5) return;
    const de = forca < .08 ? Math.atan2(fx, fz) : Math.atan2(m.x, m.z), falta = Math.atan2(Math.sin(Math.atan2(ax, az) - de), Math.cos(Math.atan2(ax, az) - de)); if (Math.abs(falta) > .7) return;
    const rumo = de + falta * (c.corte ? 1 : .7); m.x = Math.sin(rumo) * forca; m.z = Math.cos(rumo) * forca; if (c.corte) { m.fx = Math.sin(rumo); m.fz = Math.cos(rumo); }
  }
  /** Avanca `dt` segundos. `mao`: null faz o piloto jogar. */
  passo(dt: number, c: Comando | null): Aviso[] {
    const fora: Aviso[] = []; this.resto = Math.min(this.resto + dt, .2); let corte = !!c?.corte;
    while (this.resto >= PASSO && !this.acabou) {
      this.resto -= PASSO; const s = this.sim;
      // O relogio espera a pessoa se mexer, mas nao para sempre.
      if (!this.comecou) { this.esperou += PASSO; if (s.ran || this.esperou > 4) this.comecou = true; } else this.resta = Math.max(0, this.resta - PASSO);
      if (s.state === 'dead') { if ((this.molhado += PASSO) < NA_AGUA) continue; this.molhado = 0; s.from = this.retorno; s.reset(); s.events.length = 0; fora.push({ type: 'volta' }); continue; }
      if (c) { this.guiar({ ...c, corte }); s.step(PASSO, this.mao); if (corte && s.d) corte = false; }
      else s.step(PASSO, (this.piloto_ ??= new Bot(s)).update(PASSO));
      for (const e of s.events.splice(0) as Aviso[]) {
        if (e.type === 'land') { const n = e.q.i as number; if (e.q.kind === 'panda') this.pandas++; else if (e.q.kind === 'drum') this.tambores++; e.novo = n > this.maior; if (e.novo) { this.seguidos += n - this.maior; this.maior = n; this.maiorSequencia = Math.max(this.maiorSequencia, this.seguidos); e.ponto = n % RETORNO === 0; } }
        else if (e.type === 'lantern') this.lanternas++;
        else if (e.type === 'gate') this.cercas++;
        else if (e.type === 'dead') { this.quedas++; this.seguidos = 0; }
        else if (e.type === 'win') { this.seguidos += this.total - this.maior; this.maiorSequencia = Math.max(this.maiorSequencia, this.seguidos); this.maior = this.total; this.sobra = Math.floor(this.resta); this.chegou = true; }
        fora.push(e);
      }
    }
    return fora;
  }
  /** Faz outra pessoa de mentira jogar: os testes usam para medir a dificuldade. */
  trocarPiloto(b: Bot) { this.piloto_ = b; }
}
export { ZONES, RETORNO };
