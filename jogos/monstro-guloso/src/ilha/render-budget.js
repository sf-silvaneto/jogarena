// The canvas scales independently of the HTML HUD, tap coordinates and simulation.
export function renderRatio(width, height, dpr, mobile, softGPU, quality = 0) {
  const ratio = mobile ? [2, 1.5, 1.25, 1, 0.875][quality] : 1.8
  const pixels = mobile ? [1300000, 850000, 640000, 450000, 340000][quality] : softGPU ? 920000 : 2200000
  return Math.min(dpr, ratio, Math.sqrt(pixels / Math.max(1, width * height)))
}

// Change one step after sustained pressure, never on a single stall. A longer
// recovery window keeps the canvas from resizing repeatedly near a threshold.
// start: the step that ran smoothly on the last visit.
export function frameBudget(start = 0) {
  let quality = start >= 0 && start <= 4 ? Math.floor(start) : 0, frames = 0, elapsed = 0, fast = 0
  function reset() {
    frames = elapsed = fast = 0
  }
  function sample(seconds) {
    if (seconds <= 0 || seconds > 0.25) {
      reset()
      return false
    }
    elapsed += seconds
    frames++
    if (elapsed < 1.25) return false
    const ms = 1000 * elapsed / frames
    elapsed = frames = 0
    fast = ms < 17.8 ? fast + 1 : 0
    if (ms > 22 && quality < 4) quality++
    else if (fast >= 5 && quality > 0) quality--
    else return false
    reset()
    return true
  }
  return { reset, sample, get quality() { return quality } }
}
