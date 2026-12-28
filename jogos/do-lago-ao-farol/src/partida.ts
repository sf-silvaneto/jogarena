// As regras da corrida. A estrada, a fisica dos carros e os rivais vem do Strada (pasta estrada/); os trechos, os pontos, o desafio do dia e o piloto dos testes sao daqui.
import { Drive } from './estrada/drive.js';
import { wreckDuration, captureImpact, impactRate } from './estrada/incident.js';
import { lineup } from './estrada/motor.js';
import { clamp, curve, finishName, LENGTH, sections, STAGE } from './estrada/route.js';

export { STAGE, LENGTH };
/** 0 a 5: um trecho de 4 km. 6: a viagem inteira. 7: passeio, com transito e sem pontos. */
export interface Plano { percurso: number; carro: number; clima: number }
export const VIAGEM = 6, PASSEIO = 7;
export const PERCURSOS: { nome: string; jeito: string }[] = [...sections.map((s: { name: string; label: string }) => ({ nome: s.name, jeito: `${s.label}, 4 km` })), { nome: 'Viagem inteira', jeito: `até ${finishName}, 24 km` }, { nome: 'Passeio', jeito: 'com trânsito e sem pontos' }];
export const CARROS: { nome: string; jeito: string }[] = lineup.map((c: { name: string; power: number }, i: number) => ({ nome: c.name, jeito: ['equilibrado e firme', 'o mais rápido', 'clássico leve e arisco'][i]! }));
/** O ceu (0 muda na viagem, 1 tarde, 2 por do sol) e o tempo (0 muda no caminho, 1 molhado, 2 chuva, 3 seco) do original. */
export const CLIMAS = [
  { nome: 'Muda no caminho', jeito: 'da tarde ao pôr do sol', ceu: 0, tempo: 0 }, { nome: 'Tarde seca', jeito: 'o asfalto que mais segura', ceu: 1, tempo: 3 },
  { nome: 'Pôr do sol', jeito: 'depois da chuva', ceu: 2, tempo: 1 }, { nome: 'Chuva', jeito: 'o carro escorrega mais', ceu: 1, tempo: 2 },
] as const;
/** O desafio de um dia: trecho, carro e clima iguais para todos. */
export const planoDoDia = (dia: number): Plano => ({ percurso: dia % 6, carro: (dia + Math.floor(dia / 6)) % 3, clima: (dia * 3 + Math.floor(dia / 4)) % CLIMAS.length });

export const CAMINHO = 2000, POR_RIVAL = 1000, RITMO = 2000, LIMPEZA = 1000, POR_BATIDA = 200;
/** Quanto de cada curva o carro faz sozinho na corrida. No original era .889, e segurar so o acelerador passava da meta em quase metade dos desafios. */
const GUIA = .4;
export interface Comando { turn: number; throttle: number; brake: number; hand: number; look?: number; back?: number }
export interface Aviso { tipo: string; dado?: any }
/** O tempo de quem anda no limite da aderencia, sem errar. */
export function tempoDeReferencia(saida: number, chegada: number) {
  let t = 3, u = 5; const teto = (d: number) => { const k = Math.abs(curve(d)); return Math.min(56, k > .001 ? Math.sqrt(8.6 / k) : 56); };
  for (let d = saida; d < chegada; d += 6) { let v = teto(d); for (let a = 12; a < 160; a += 12) { const w = teto(d + a); v = Math.min(v, Math.sqrt(w * w + 2 * 6 * a)); } u = Math.min(v, Math.sqrt(u * u + 2 * 4.6 * 6)); t += 6 / Math.max(4, u); } return t;
}
const guardadas = new Map<number, number>();

export class Partida {
  readonly plano: Plano; readonly carro: any; readonly passeio: boolean; readonly referencia: number;
  /** Para as conquistas, as estrelas e as missoes. */
  batidas = 0; fortes = 0; passadas = 0; rapido = 0; lugar = 6; cabine = true; largou = false; acabou = false;
  private sobra = 0; private avisos: Aviso[] = [];
  /** `carro` e o Drive do original. A imagem guarda referencia dele: na mesma pagina, e sempre o mesmo. `cinema`: na batida forte do passeio, a camera sai do carro. */
  constructor(plano: Plano, carro: any = new Drive(), { fortes = false, manual = false, cinema = false } = {}) {
    this.plano = plano; this.passeio = plano.percurso === PASSEIO; const inteira = plano.percurso >= VIAGEM, saida = inteira ? 0 : plano.percurso * STAGE;
    Object.assign(carro, { saida, chegada: inteira ? LENGTH : saida + STAGE, difficulty: fortes ? 1 : 0, manual, weather: CLIMAS[plano.clima]!.tempo, trafficEnabled: this.passeio, assist: 'tour', guia: this.passeio ? undefined : GUIA, request: 0, incident: null });
    carro.event = (tipo: string, dado: any) => {
      if (tipo === 'impact') { if (dado.deltaV >= 1) this.batidas++; if (dado.critical) { this.fortes++; if (cinema && this.passeio) carro.incident = captureImpact(carro, dado, true); } }
      if (tipo === 'pass') this.passadas++;
      if (tipo === 'start') this.largou = true;
      this.avisos.push({ tipo, dado });
    };
    this.carro = carro; carro.finished = false; carro.mode = 'drive'; carro.select(plano.carro); carro.reset(saida, this.passeio ? 'drive' : 'race'); this.avisos = [];
    const r = guardadas.get(plano.percurso) ?? tempoDeReferencia(saida, carro.chegada); guardadas.set(plano.percurso, r); this.referencia = r;
  }
  get tempo() { return this.carro.runTime as number; }
  get chegou() { return this.acabou; }
  get caminho() { return this.acabou ? 1 : clamp((this.carro.d - this.carro.saida) / (this.carro.chegada - this.carro.saida), 0, 1) as number; }
  get atras() { return this.passeio ? 0 : 6 - this.lugar; }
  /** Os pontos por posicao, ritmo e direcao limpa so entram na chegada: quem para no meio fica com os do caminho. */
  get partes() { const f = this.acabou && !this.passeio; return { caminho: this.passeio ? 0 : Math.round(CAMINHO * this.caminho), rivais: f ? POR_RIVAL * this.atras : 0, ritmo: f ? Math.round(RITMO * clamp((1.3 - this.tempo / this.referencia) / .3, 0, 1)) : 0, limpeza: f ? Math.max(0, LIMPEZA - POR_BATIDA * this.batidas) : 0 }; }
  get pontos() { const p = this.partes; return p.caminho + p.rivais + p.ritmo + p.limpeza; }
  /** Avanca em passos fixos de 1/120 de segundo. Sem comando, dirige o piloto, com a habilidade dada. */
  passo(dt: number, c: Comando | null, habil = 1): Aviso[] {
    this.avisos = []; if (this.acabou) return this.avisos; const s = this.carro, h = 1 / 120; this.sobra += Math.min(dt, .1);
    while (!s.finished) {
      const custo = h / impactRate(s); if (this.sobra < custo - 1e-9) break; this.sobra -= custo;
      s.tick(c ?? (s.autopilot ? undefined : pilotar(s, habil))); if (s.wrecked && s.wreckTime > wreckDuration) s.recover();
    }
    this.rapido = Math.max(this.rapido, s.kmh); if (s.race) this.lugar = s.race.place; this.acabou = s.finished; return this.avisos;
  }
}

/** Dirige sozinho, para as fotos, os testes e as metas. `habil` 1 e um bom jogador; .7, quem esta comecando. */
export function pilotar(s: any, habil = 1): Comando {
  const u = Math.max(0, s.vel), aderencia = (5.2 + 2.5 * habil) * (1 - .12 * s.wetness), freio = 3.2 + 2.2 * habil; let alvo = (34 + 22 * habil) ** 2;
  for (let i = 0; i <= 246; i += 6) { const k = Math.abs(curve(s.d + i)); if (k > .001) alvo = Math.min(alvo, aderencia / k + 2 * freio * Math.max(0, i - 8 - u * .25)); }
  let v = Math.sqrt(alvo), faixa = clamp(curve(s.d + 9) * 144 - curve(s.d + 69) * 78, -1, 1) * 1.3; const perto = [...(s.nearby ?? [])].filter((t: any) => t.active && !t.finished);
  const frente = perto.filter(t => t.d > s.d + 1 && t.d - s.d < 45).sort((a, b) => a.d - b.d)[0];
  if (frente) { const lado = frente.l > 0 ? -1.95 : 1.95, livre = !perto.some(t => t !== frente && Math.abs(t.l - lado) < 1.9 && t.d > s.d - 7 && t.d - s.d < 34); if (livre) faixa = lado; else v = Math.min(v, Math.max(0, frente.vel ?? frente.speed) + (frente.d - s.d - 9) * .6); if (Math.abs(s.l - frente.l) < 1.9 && frente.d - s.d < 14) v = Math.min(v, Math.max(0, frente.vel ?? frente.speed) - 1); }
  for (const t of perto) if (Math.abs(t.d - s.d) < 7) faixa = Math.abs(t.l) > 2.4 && Math.abs(s.l) < .5 ? -Math.sign(t.l) * 1.6 : clamp(t.l + Math.sign(s.l - t.l || 1) * 2.7, -2.8, 2.8);
  const erro = (1 - habil) * 1.1 * Math.sin(s.time * 1.1), falta = v - u;
  return { turn: clamp((faixa + erro - s.l) * .42 - s.lat * .115, -.95, .95), throttle: clamp(.2 + falta * .35, 0, .75 + .25 * habil), brake: clamp(-falta * .17, 0, .95), hand: 0 };
}
