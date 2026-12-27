// Joga sozinho: confere os percursos do dia, serve de pessoa de mentira nas simulacoes e aparece nos testes e nos videos.
import { breaks } from './encounters.js'
import { lane, speedAt } from './race.js'
/** erro: de 0 a 1, a chance de nao reagir a uma fileira. sorte: de onde vem o acaso. atira: usa a tinta. */
export class Piloto {
  constructor(run, erro = 0, sorte = Math.random, atira = true) { this.run = run; this.erro = erro; this.sorte = sorte; this.atira = atira; this.fila = -1 }
  passo() {
    const r = this.run, i = r.items.find(i => i.kind !== 'gem' && !i.taken && i.s > r.s - .2)
    if (!i) return
    const falta = (i.s - r.s) / Math.max(5, speedAt(r.seconds))
    if (this.fila !== i.s) { this.fila = i.s; this.erra = this.sorte() < this.erro; this.feito = false }
    if (this.atira && r.charge >= 1 && breaks(r.inSight?.species)) r.fire()
    if (this.feito || this.erra) return
    if (i.kind === 'fold') { if (falta < .42 && r.jump()) this.feito = true; return }
    if (falta > .8) return
    const junto = r.items.filter(x => x.kind !== 'gem' && Math.abs(x.s - i.s) < .1)
    const livres = junto.some(x => x.kind === 'hand') ? [r.course.safeSide] : [0, -1, 1].filter(l => !junto.some(x => Math.abs(x.x - l * lane) < .5))
    livres.sort((a, b) => Math.abs(a * lane - r.x) - Math.abs(b * lane - r.x))
    if (livres.length) r.target = livres[0] * lane
    this.feito = true
  }
}
