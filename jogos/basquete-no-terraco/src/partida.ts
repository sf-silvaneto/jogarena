// A partida de um minuto: o relogio, os lugares, o vento, os pontos e os feitos. Sem desenho, som nem comando. A fisica e do original, em quadra/regras.js.
// Tudo anda no passo fixo do original, inclusive o relogio: tela mais rapida nao rende mais pontos, e a mesma semente da os mesmos arremessos.
import { Hoops, type Bola, type Lugar } from './quadra/regras.js';

export const DURACAO = 60;
/** Segundos em que a bola volta para a mao, no lugar novo. */
export const VOLTA = .6;
export type Estilo = 'deslizar' | 'estilingue' | 'pulo';
export const ESTILOS: readonly Estilo[] = ['deslizar', 'estilingue', 'pulo'];
export type Erro = 'aro' | 'tabela' | 'esquerda' | 'direita' | 'curto' | 'longo';
export type Aviso = { tipo: 'tabela' | 'aro' | 'chao'; forca: number; x: number } | { tipo: 'cesta'; de: 'limpa' | 'tabela' | 'aro'; ganhou: number; x: number } | { tipo: 'errou'; como: Erro } | { tipo: 'lugar' | 'vento' | 'apito' | 'segundo' };
const DE = { Swish: 'limpa', Bank: 'tabela', 'Rim in': 'aro' } as const, BATEU = { board: 'tabela', iron: 'aro', floor: 'chao' } as const;

export class Partida {
  fase: 'pronto' | 'voo' | 'volta' = 'pronto';
  resta = DURACAO; pontos = 0; arremessos = 0; cestas = 0; seguidas = 0;
  /** Os feitos, para as conquistas e as missoes. */
  melhorSequencia = 0; limpas = 0; tabelas = 0; noVento = 0; noFim = 0; pulos = 0;
  lugar: Lugar; bola: Bola | null = null;
  /** Quanto a bola ja girou, e ha quanto tempo ela volta para a mao. */
  giro = .35; volta = 0;
  /** De onde a bola e a camera saem quando ela volta para a mao. */
  de: { bola: [number, number, number]; giro: number; lugar: Lugar };
  /** A bola esta na mao, sendo arremessada: o vento nao muda no meio. */
  segura = false;
  semente: number; estilo: Estilo;
  private lugares: (n: number, volta: number) => Lugar; private sobra = 0; private como: Erro | '' = ''; private errou = false; private daVez = 0;
  constructor(semente: number, estilo: Estilo = 'deslizar') {
    this.semente = semente >>> 0; this.estilo = estilo; this.lugares = Hoops.rack(this.semente); this.lugar = this.lugares(0, 0); this.de = { bola: this.mao(), giro: this.giro, lugar: this.lugar };
  }

  /** O relogio so anda depois do primeiro arremesso. A bola que ja estava no ar ainda vale. */
  get acabou() { return this.resta <= 0 && this.fase === 'pronto'; }
  /** 0 sem vento, 1 com vento, 2 com mais vento e um ponto a mais por cesta. */
  get parte() { return this.resta <= 20 ? 2 : this.resta <= 40 ? 1 : 0; }
  mao(): [number, number, number] { return [this.lugar.x, 2.05, this.lugar.depth]; }
  /** Quanto o vento leva a bola ate a cesta, em centimetros. Negativo: para a esquerda. */
  get vento() { return Math.round(this.lugar.wind * Hoops.T ** 2 * 50); }

  arremessar(bola: Bola) {
    if (this.fase !== 'pronto' || this.acabou) return false;
    this.bola = bola; this.fase = 'voo'; this.segura = false; this.arremessos++; this.como = ''; this.errou = false; this.daVez = this.lugar.round; return true;
  }
  passo(dt: number): Aviso[] {
    const avisos: Aviso[] = [];
    for (this.sobra += Math.min(.25, dt); this.sobra >= Hoops.step && !this.acabou; this.sobra -= Hoops.step) this.umPasso(avisos);
    return avisos;
  }
  private umPasso(avisos: Aviso[]) {
    if (this.arremessos && this.resta > 0) {
      const antes = Math.ceil(this.resta); this.resta = Math.max(0, this.resta - Hoops.step); const s = Math.ceil(this.resta);
      if (s !== antes && s <= 5) avisos.push({ tipo: s ? 'segundo' : 'apito' });
    }
    if (this.fase === 'voo') this.voar(avisos);
    else if (this.fase === 'volta') { this.volta += Hoops.step; if (this.volta >= VOLTA) { this.fase = 'pronto'; this.bola = null; this.giro = this.de.giro - 3.2; } }
    else if (this.arremessos && this.resta > 0 && !this.segura && this.lugar.round !== this.parte) {
      const sorteio = Hoops.random(this.semente + this.arremessos * 11 + this.parte); this.lugar.round = this.parte;
      this.lugar.wind = (sorteio() > .5 ? 1 : -1) * (.16 + sorteio() * .22) * this.parte; avisos.push({ tipo: 'vento' });
    }
  }
  private voar(avisos: Aviso[]) {
    const b = this.bola!, som = Hoops.tick(b); this.giro -= b.spin * Hoops.step;
    if (som === 'net') this.cesta(b, avisos); else if (som) avisos.push({ tipo: BATEU[som], forca: b.impact ?? 0, x: b.x });
    if (!this.como && b.y < 3.05 && b.vy < 0) this.como = Math.abs(b.x) > .19 ? b.x < 0 ? 'esquerda' : 'direita' : b.z > 0 ? 'curto' : 'longo';
    if (!b.made && !this.errou && b.y < 2.53 && b.vy < 0) { this.errou = true; this.seguidas = 0; avisos.push({ tipo: 'errou', como: b.iron ? 'aro' : b.board ? 'tabela' : this.como || 'curto' }); }
    if (!b.ground && b.time < 6) return;
    if (!b.made) this.seguidas = 0;
    this.de = { bola: [b.x, b.y, b.z], giro: this.giro, lugar: this.lugar }; this.lugar = this.lugares(this.arremessos, this.parte); this.fase = 'volta'; this.volta = 0; avisos.push({ tipo: 'lugar' });
  }
  private cesta(b: Bola, avisos: Aviso[]) {
    const de = DE[b.kind!]; this.cestas++; this.melhorSequencia = Math.max(this.melhorSequencia, ++this.seguidas);
    if (de === 'limpa') this.limpas++; if (de === 'tabela') this.tabelas++; if (this.daVez) this.noVento++; if (this.daVez === 2) this.noFim++; if (this.estilo === 'pulo') this.pulos++;
    const ganhou = Hoops.reward(b.kind!, this.seguidas, this.daVez); this.pontos += ganhou; avisos.push({ tipo: 'cesta', de, ganhou, x: b.x });
  }

  /** O arremesso certo de cada jeito, com o erro da mao de quem joga: `mao` 0 nao erra, 1 e quem comeca. Joga nos testes e no fundo da abertura. */
  piloto(mao = 0, sorte: () => number = () => .5): Bola {
    const s = this.lugar, erro = () => (sorte() + sorte() + sorte() - 1.5) * 2 * mao, leva = s.wind * Hoops.T ** 2 / 2;
    if (this.estilo === 'pulo') return Hoops.jump(s, Math.min(2, Math.max(0, 1 + erro() * .13)));
    if (this.estilo === 'estilingue') return Hoops.sling(s, (s.x * .34 + leva) / 7 + erro() * .022, .105 + .035 * (s.depth - 4) / 2.65 + erro() * .03);
    const v = Hoops.view(s), rumo = (v.rim.x - v.ball.x) / (v.ball.y - v.rim.y), sobe = .2;
    return Hoops.flick(s, sobe * (rumo - leva / 1.12 + erro() * .16), sobe, sobe / (1.38 * Math.sqrt(s.depth / 4)) * Math.exp(erro() * .45), this.mao());
  }
}
