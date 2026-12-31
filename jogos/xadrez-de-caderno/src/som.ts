// Som gerado em codigo. Ligar, desligar e o volume sao de jogos/comum/som-geral.ts; aqui so ficam os toques.
export function criarSom(mudo: boolean, volume: number) {
  let c: AudioContext | undefined, saida: GainNode | undefined, calado = mudo, forca = volume;
  const acertar = () => { if (c && saida) saida.gain.setTargetAtTime(calado ? 0 : forca, c.currentTime, .02); };
  return {
    get mudo() { return calado; },
    ajustar(m: boolean, v: number) { calado = m; forca = v; acertar(); },
    /** So depois do primeiro toque da pessoa, por regra dos navegadores. */
    abrir() { if (typeof AudioContext === 'undefined') return; if (!c) { c = new AudioContext(); saida = c.createGain(); saida.gain.value = 0; saida.connect(c.destination); } void c.resume().catch(() => { /* sem som */ }); acertar(); },
    pausar(x: boolean) { if (c) void (x ? c.suspend() : c.resume()).catch(() => { /* sem som */ }); },
    toque(nota: number, dura: number, espera = 0) {
      if (!c || !saida || calado || c.state !== 'running') return;
      const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + espera;
      o.type = 'triangle'; o.frequency.value = nota; g.gain.setValueAtTime(.25, t); g.gain.exponentialRampToValueAtTime(.0005, t + dura);
      o.connect(g).connect(saida); o.start(t); o.stop(t + dura + .02);
    },
  };
}
