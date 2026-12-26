// Recado pequeno de que o limite do dia esta perto. Fica acima do jogo, nao pega toque e some sozinho.
// O Defenda o Fogo tem a propria copia em 65-tempo.js.
/** Quando o limite acaba, o recado antigo nao pode cobrir a pausa. */
export function esconderAvisoDoTempo(): void { const e = document.getElementById('aviso-tempo'); if (e) e.hidden = true }
/** O convite antigo abre direto na partida: sem isto, a pessoa so descobria no fim que nao valia. */
export const OUTRO_DIA = 'Desafio de outro dia: não dá carta nem ranking'
export function mostrarAvisoDoTempo(texto: string): void {
  if (!texto) return
  let e = document.getElementById('aviso-tempo')
  if (!e) {
    e = document.createElement('p'); e.id = 'aviso-tempo'; e.setAttribute('role', 'status')
    e.style.cssText = 'position:fixed;left:50%;top:21%;z-index:8;box-sizing:border-box;width:max-content;max-width:calc(100% - 32px);margin:0;padding:9px 16px;border-radius:12px;background:#1c1226e6;color:#fff;font:600 17px/1.3 Rubik,system-ui,sans-serif;text-align:center;transform:translateX(-50%);pointer-events:none'
    document.body.append(e)
  }
  e.hidden = false; e.textContent = texto
  clearTimeout(Number(e.dataset.relogio)); e.dataset.relogio = String(setTimeout(() => { e.hidden = true }, 6000))
}
