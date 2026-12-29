// Avisa o servidor que uma partida comecou, para a lista de mais jogados, e que terminou, para o painel do dono. Vao so o nome do jogo, o tempo e se venceu o desafio.
import { jogouHoje } from './tempo.ts'

let ultima = -Infinity, valendo = '', desde = 0
const mandar = (corpo: object) => {
  // Sem internet ou com o banco desligado, o jogo segue igual.
  fetch('/api/jogadas', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo), keepalive: true }).catch(() => {})
}
export function contarJogada(jogo: string) {
  valendo = ''
  // Recomecar varias vezes seguidas conta uma vez por minuto.
  if (!location.protocol.startsWith('http') || performance.now() - ultima < 60000) return
  ultima = performance.now(); valendo = jogo; desde = jogouHoje()
  mandar({ jogo })
}
/** Na tela de resultado. So conta o fim da partida cujo comeco contou, para os dois numeros combinarem. O tempo e o jogado, sem as pausas. */
export function contarFim(venceu: boolean) {
  if (!valendo) return
  mandar({ jogo: valendo, fim: true, segundos: Math.max(0, Math.round(jogouHoje() - desde)), venceu }); valendo = ''
}
