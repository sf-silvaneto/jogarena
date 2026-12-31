// A corrida, sem desenho, som nem teclado: a mesma fisica e os mesmos rivais do original. Anda em passos iguais, e a mesma pista
// com os mesmos comandos da o mesmo resultado. Os rivais nao sorteiam nada.
import { animar, montarPista, sobre, type Perigo, type Pista, type Placa } from './regras/pistas.ts';

export const PASSO = 1 / 120, LIMITE = 90, ESPERA = 3, RIVAIS = 5;
const PULOS = [0, 10.6, 12.85, 15.4], { sin, cos, abs, max, min, hypot, PI } = Math, T = PI * 2;
const clamp = (n: number, a: number, b: number) => max(a, min(b, n)), mistura = (a: number, b: number, k: number) => a + (b - a) * k;

export interface Corredor {
  id: number; cor: number; bot: boolean;
  x: number; s: number; y: number; vx: number; vs: number; vy: number; yaw: number; flip: number;
  chao: Placa | null; passo: number; bandeira: number; pulo: number; pousou: number; visto: number; pedido: number; saiu: number;
  tonto: number; impulso: number; poupado: number; chegou: number; quedas: number; poeira: [number, number, number] | null;
}
export type Aviso =
  | { tipo: 'contagem'; n: number } | { tipo: 'pulo'; n: number } | { tipo: 'pouso' } | { tipo: 'turbo' } | { tipo: 'bandeira'; n: number }
  | { tipo: 'batida' } | { tipo: 'queda' } | { tipo: 'chegada'; lugar: number };
export interface Comando { x: number; s: number }

export class Partida {
  readonly pista: Pista;
  readonly corredores: Corredor[] = [];
  readonly eu: Corredor;
  /** Negativo enquanto conta para a largada. */
  tempo = -ESPERA;
  triplos = 0; turbos = 0; batidas = 0; fim = false;
  /** O mais longe que a pessoa chegou: cair e voltar para a bandeira nao tira pontos. */
  private longe = 0;
  private sobra = 0; private contou = ESPERA + 1;
  /** semFim: a vitrine e os testes que nao querem acabar. */
  constructor(pista: number, fase = 0, cor = 0, rivais = RIVAIS) {
    this.pista = montarPista(pista, fase);
    for (let i = 0; i <= rivais; i++) this.corredores.push(this.novo(i, (cor + i) % 6, i > 0));
    this.eu = this.corredores[0]!;
  }
  private novo(id: number, cor: number, bot: boolean): Corredor {
    return { id, cor, bot, x: [0, -2.4, 2.4, 0, -2.4, 2.4][id % 6]!, s: -Math.floor(id / 3) * 2.2, y: 0, vx: 0, vs: 0, vy: 0, yaw: PI, flip: 0, chao: this.pista.placas[0]!, passo: 0, bandeira: 0, pulo: 0, pousou: -1, visto: 0, pedido: 0, saiu: -10, tonto: 0, impulso: 0, poupado: 0, chegou: 0, quedas: 0, poeira: null };
  }
  ordem(): Corredor[] { return this.corredores.slice().sort((a, b) => a.chegou && b.chegou ? a.chegou - b.chegou : a.chegou ? -1 : b.chegou ? 1 : b.s - a.s); }
  get lugar() { return this.ordem().indexOf(this.eu) + 1; }
  /** 0 a 1: quanto do caminho ja foi feito, contando o ponto mais longe. */
  get andou() { return this.eu.chegou ? 1 : clamp(this.longe / this.pista.chegada, 0, 1); }
  /** O caminho vale ate 1.000. Quem chega ganha 30 por segundo que sobrou e 150 por rival deixado para tras. */
  get pontos(): number {
    const e = this.eu, caminho = Math.round(this.andou * 1000); if (!e.chegou) return caminho;
    return caminho + Math.round((LIMITE - e.chegou) * 30) + (this.corredores.length - this.lugar) * 150;
  }
  pular() { if (this.tempo > -.19 && !this.eu.chegou && !this.fim) this.eu.pedido = .185; }
  voltar(avisos: Aviso[] = []) { if (this.tempo >= 0 && !this.eu.chegou && !this.fim) this.renascer(this.eu, avisos); }
  passo(dt: number, comando: Comando): Aviso[] {
    const avisos: Aviso[] = [];
    for (this.sobra += dt; this.sobra >= PASSO - 1e-9 && !this.fim; this.sobra -= PASSO) {
      this.tempo += PASSO;
      const n = Math.ceil(-this.tempo - 1e-6); if (n >= 0 && n < this.contou) { this.contou = n; avisos.push({ tipo: 'contagem', n }); }
      if (this.tempo < 0) continue;
      animar(this.pista, this.tempo);
      for (const r of this.corredores) this.correr(r, PASSO, comando, avisos);
      if (this.eu.chao) this.longe = max(this.longe, this.eu.s);
      const e = this.eu; if (this.tempo >= LIMITE || (e.chegou && this.tempo > e.chegou + 1.25) || this.corredores.every(r => r.chegou)) this.fim = true;
    }
    return avisos;
  }
  private renascer(r: Corredor, avisos: Aviso[]) {
    const p = this.pista.bandeiras[r.bandeira]!;
    Object.assign(r, { x: p.x, s: r.bandeira ? p.a + 2 : 0, y: p.y, vx: 0, vs: 0, vy: 0, flip: 0, chao: p, passo: p.i, pulo: 0, pedido: 0, tonto: 0, impulso: 0, poupado: .75, yaw: PI, quedas: r.quedas + 1 });
    if (r === this.eu) avisos.push({ tipo: 'queda' });
  }
  /** O que os rivais fazem, e o piloto dos testes: andam pelo meio e pulam na beirada. */
  piloto(r: Corredor): Comando {
    const { placas, perigos } = this.pista, p = r.chao ?? placas[r.passo]!, q = placas[p.i + 1] ?? p, dist = p.b - r.s;
    let alvo = dist < 4 ? q.base : p.x;
    if (p.kind === 'spin') alvo = p.x + (r.id % 2 ? 2 : -2);
    if (q.kind === 'spin' && dist < 4) alvo = q.x + (r.id % 2 ? 2 : -2);
    if (!r.chao) alvo = q.x;
    const x = clamp((alvo - r.x) * .42, -.8, .8);
    if (r.chao && (dist < .87 && q !== p || p.kind === 'spin' && abs(dist - p.w * .5 - 2) < .15 || p.kind === 'lane' && perigos.some(h => h.p === p && h.s - r.s > 1.8 && h.s - r.s < 2.1))) r.pedido = .12;
    return { x, s: .81 + .027 * r.id - .014 * (r.quedas % 5) };
  }
  private correr(r: Corredor, dt: number, comando: Comando, avisos: Aviso[]) {
    if (r.chegou) return;
    const meu = r === this.eu, agora = this.tempo, { placas, perigos, bandeiras, chegada } = this.pista;
    let { x: dx, s: ds } = r.bot ? this.piloto(r) : comando;
    r.tonto -= dt; r.poupado -= dt; r.impulso -= dt; r.pedido -= dt;
    if (r.chao) {
      r.visto = agora;
      if (r.chao.amp) r.x += r.chao.amp * (sin(agora * 1.42 + r.chao.i * .42) - sin((agora - dt) * 1.42 + r.chao.i * .42));
      if (r.chao.kind === 'boost' && ds > .2 && r.s > r.chao.a + 2) { if (r.impulso <= 0 && meu) { this.turbos++; avisos.push({ tipo: 'turbo' }); } r.impulso = .53; }
    }
    // Pulo: apertado um pouco antes vale, e um instante depois da beirada tambem. Pulando de novo ao pousar, sobe mais.
    if (r.pedido > 0 && r.tonto <= 0 && (r.chao || agora - r.visto < .105)) {
      r.pulo = agora - r.pousou < .235 ? r.pulo % 3 + 1 : 1;
      r.vy = PULOS[r.pulo]!; r.pedido = 0; r.chao = null; r.visto = -10; r.saiu = agora;
      if (meu) { if (r.pulo === 3) this.triplos++; avisos.push({ tipo: 'pulo', n: r.pulo }); }
    }
    const rapidez = r.impulso > 0 ? 13.5 : 8.9, m = hypot(dx, ds);
    if (m > 1) { dx /= m; ds /= m; }
    if (r.tonto <= 0) {
      const a = 1 - Math.exp(-dt * (r.chao ? 17 : 7.6));
      r.vx = mistura(r.vx, dx * rapidez, a); r.vs = mistura(r.vs, ds * rapidez, a);
      if (m > .15) { const giro = Math.atan2(dx, -ds) - r.yaw; r.yaw += Math.atan2(sin(giro), cos(giro)) * dt * 16; }
    }
    r.x += r.vx * dt; r.s += r.vs * dt;
    const antes = r.y, chao = r.chao;
    r.vy -= 27 * dt; r.y += r.vy * dt; r.chao = null;
    if (r.vy <= 0) for (const p of placas) if (sobre(p, r.x, r.s) && antes >= p.y - .001 && r.y <= p.y) {
      r.y = p.y; r.vy = 0; r.chao = p; r.passo = p.i; r.flip = 0;
      if (!chao) { r.pousou = agora; r.poeira = [r.x, r.y, r.s]; if (meu) avisos.push({ tipo: 'pouso' }); }
      const n = bandeiras.indexOf(p); if (n > r.bandeira) { r.bandeira = n; if (meu) avisos.push({ tipo: 'bandeira', n }); }
      break;
    }
    if (!r.chao && r.pulo === 3) r.flip = T * clamp((agora - r.saiu) * 27 / 30.8, 0, 1);
    if (r.poupado <= 0) for (const h of perigos) if (this.bateu(r, h)) {
      const x = r.x - h.x, s = r.s - h.s, u = clamp(x * cos(h.a) + s * sin(h.a), -h.reach, h.reach);
      r.vx = h.type ? (x > 0 ? 8 : -8) : -sin(h.a) * Math.sign(u * h.v) * 11; r.vs = h.type ? -6 : cos(h.a) * Math.sign(u * h.v) * 9;
      r.vy = 6; r.chao = null; r.visto = -10; r.tonto = .32; r.poupado = 1.02; r.pulo = 0;
      if (meu) { this.batidas++; avisos.push({ tipo: 'batida' }); }
      break;
    }
    if (r.y < -6) this.renascer(r, avisos);
    if (r.s >= chegada && r.chao === placas[placas.length - 1]) { r.chegou = agora; if (meu) avisos.push({ tipo: 'chegada', lugar: this.lugar }); }
  }
  private bateu(r: Corredor, h: Perigo): boolean {
    const x = r.x - h.x, s = r.s - h.s, y = r.y - h.p.y, meio = !h.type && hypot(x, s) < 1.02;
    if (y < -.6 || y > (h.type ? 2.08 : meio ? 1.84 : 1.04) || abs(s) > h.reach + 1) return false;
    const u = clamp(x * cos(h.a) + s * sin(h.a), -h.reach, h.reach);
    return meio || (h.type ? hypot(x, s) < 1.52 : hypot(x - u * cos(h.a), s - u * sin(h.a)) < .79);
  }
}
