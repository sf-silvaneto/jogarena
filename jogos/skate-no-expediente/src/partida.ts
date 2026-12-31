// As regras da partida: o expediente dura dois minutos, e valem as manobras guardadas mais os compromissos da agenda do comodo.
// O original nao tinha tempo nem total para comparar; o resto (manobras, linha, quedas) e o dele, em motor/core/.
import { Agenda, SALAS } from './regras/dias.js';

export { SALAS };
export const DURACAO = 120, POR_META = 1000;
/** A agenda cheia do comodo, em um dia so. */
export const METAS = 9;

export class Partida {
  tempo = 0; quedas = 0; flips = 0; giros = 0; sequencia = 0; final = 0;
  agenda: Agenda;
  readonly sala: number;
  constructor(sala: number) { this.sala = sala; this.agenda = new Agenda(SALAS[sala]!); }
  get resta() { return Math.max(0, DURACAO - this.tempo); }
  get acabou() { return this.tempo >= DURACAO; }
  get metas() { return this.agenda.feitos.size; }
  /** `linhas`: o que ja foi guardado pelas manobras. */
  pontos(linhas: number) { return this.final || linhas + this.metas * POR_META; }
  manobra(nome: string, naLinha: number) { if (/flip/i.test(nome)) this.flips++; if (/360 Flip/.test(nome)) this.giros++; this.sequencia = Math.max(this.sequencia, naLinha); }
  /** No fim do tempo, a linha que ainda esta de pe conta. */
  encerrar(linhas: number, deLado: number) { this.final = linhas + deLado + this.metas * POR_META; return this.final; }
}
