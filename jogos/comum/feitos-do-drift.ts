// O que as conquistas dos jogos de drift medem alem dos pontos: nitro de lado, angulo, ponte, derrapada longa, trocas de lado e metros no x3.
// Sem tela e sem jogo: recebe um passo da fisica por vez, e o teste usa o mesmo codigo.
export interface PassoDoDrift { /** Graus, com o lado no sinal; zero sem derrapar. */ angulo: number; /** Metros derrapados ate agora na volta. */ metros: number; combo: number; nitro: boolean; bateu: boolean; ponte: boolean; /** O lugar com nome da pista, se houver. */ lugar?: boolean }
export class FeitosDoDrift {
  nitro = 0; angulo = 0; ponte = 0; lugar = 0; seguida = 0; emendas = 0; triplo = 0; batidas = 0
  private antes = 0; private daVez = 0; private lado = 0; private corrente = 0; private combo = 1
  passo(p: PassoDoDrift): void {
    const andou = Math.max(0, p.metros - this.antes); this.antes = p.metros
    if (p.bateu) { this.batidas++; this.daVez = this.corrente = this.lado = 0; this.combo = p.combo; return }
    // O combo so cai quando a pessoa fica dois segundos sem derrapar: ate la, as trocas de lado continuam contando.
    if (p.combo < this.combo) this.corrente = this.lado = 0
    this.combo = p.combo
    if (!p.angulo) { this.daVez = 0; return }
    const lado = Math.sign(p.angulo); if (lado !== this.lado) { if (this.lado) { this.corrente++; this.emendas = Math.max(this.emendas, this.corrente) } this.lado = lado; this.daVez = 0 }
    if (!andou) return
    this.daVez += andou; this.seguida = Math.max(this.seguida, Math.floor(this.daVez)); this.angulo = Math.max(this.angulo, Math.abs(p.angulo))
    if (p.nitro) this.nitro = 1
    if (p.ponte) this.ponte += andou
    if (p.lugar) this.lugar += andou
    if (p.combo >= 3) this.triplo += andou
  }
  ver() { return { nitro: this.nitro, angulo: this.angulo, ponte: Math.floor(this.ponte), lugar: Math.floor(this.lugar), seguida: this.seguida, emendas: this.emendas, triplo: Math.floor(this.triplo) } }
}
