// Avisa o servidor que uma partida comecou, para a lista de mais jogados. Manda so o nome do jogo.
let ultima = -Infinity
export function contarJogada(jogo: string) {
  // Recomecar varias vezes seguidas conta uma vez por minuto.
  if (!location.protocol.startsWith('http') || performance.now() - ultima < 60000) return
  ultima = performance.now()
  // Sem internet ou com o banco desligado, o jogo segue igual.
  fetch('/api/jogadas', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jogo }), keepalive: true }).catch(() => {})
}
