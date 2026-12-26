// Percebe quando o controle em uso some: bateria, cabo solto ou Bluetooth. Vale para o Drift na Serra e o Drift no Lago.
// O Defenda o Fogo tem a mesma conta em pollGamepad, em 72-ui.js. Mude nos dois.
// So conta como "em uso" o controle que fez a ultima jogada: quem esta no teclado nao e interrompido.
export function vigiarQueda() {
  let uso = -1, perdido = -1
  for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => { uso = -1 }, true)
  /** Chame a cada quadro. `caiu` vale uma vez, na hora; `avisa` continua ate o controle voltar ou a pausa fechar. */
  return (parado: boolean): { caiu: boolean; avisa: boolean } => {
    const pads = navigator.getGamepads ? [...navigator.getGamepads()] : [], ligado = (i: number) => !!pads[i]?.connected
    pads.forEach((p, i) => { if (p?.connected && (p.buttons.some(b => b.pressed) || Math.abs(p.axes[0] ?? 0) > .5 || Math.abs(p.axes[1] ?? 0) > .5)) uso = i })
    const caiu = uso >= 0 && !ligado(uso)
    if (caiu) { perdido = uso; uso = -1 }
    else if (perdido >= 0 && (ligado(perdido) || uso >= 0 || !parado)) perdido = -1
    return { caiu, avisa: perdido >= 0 }
  }
}
