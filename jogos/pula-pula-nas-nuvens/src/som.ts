// Os sons e a musica do original, feitos em codigo: marimba, baixo e percussao. O volume e o desligar sao de jogos/comum/som-geral.ts.
const nota = (m: number) => 440 * 2 ** ((m - 69) / 12);
const MELODIAS = [[76, 79, 81, 0, 79, 76, 72, 74], [77, 0, 81, 84, 0, 81, 79, 77], [74, 79, 83, 0, 81, 79, 74, 0], [76, 79, 83, 86, 0, 83, 79, 0], [81, 0, 84, 88, 86, 84, 81, 79], [77, 81, 84, 0, 81, 79, 77, 0], [74, 77, 81, 84, 86, 0, 84, 81], [83, 79, 74, 0, 79, 0, 71, 74]];
const BASES = [48, 53, 55, 52, 57, 53, 50, 55];

export function criarSom(mudo: boolean, volume: number, comMusica: boolean) {
  let c: AudioContext | undefined, saida: GainNode | undefined, calado = mudo, forca = volume, musica = comMusica, tempo = 0, proxima = 0;
  const acertar = () => { if (c && saida) saida.gain.setTargetAtTime(calado ? 0 : forca * 2, c.currentTime, .02); };
  function tom(f: number, dura: number, onda: OscillatorType = 'sine', vol = .06, ate = f, espera = 0) {
    if (!c || !saida || calado || c.state !== 'running') return;
    const t = c.currentTime + espera, o = c.createOscillator(), g = c.createGain();
    o.type = onda; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(ate, t + dura);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .009); g.gain.exponentialRampToValueAtTime(.0001, t + dura);
    o.connect(g).connect(saida); o.start(t); o.stop(t + dura + .01);
  }
  return {
    get mudo() { return calado; },
    ajustar(m: boolean, v: number) { calado = m; forca = v; acertar(); },
    ligarMusica(x: boolean) { musica = x; },
    /** So depois do primeiro toque da pessoa, por regra dos navegadores. */
    abrir() { if (typeof AudioContext === 'undefined') return; if (!c) { c = new AudioContext(); saida = c.createGain(); saida.gain.value = 0; saida.connect(c.destination); } void c.resume().catch(() => { /* sem som */ }); acertar(); },
    pausar(x: boolean) { if (c) void (x ? c.suspend() : c.resume()).catch(() => { /* sem som */ }); },
    tom,
    toques(notas: number[]) { notas.forEach((m, i) => tom(nota(m), .32, 'triangle', .13, nota(m), i * .093)); },
    /** Chame a cada quadro: agenda as proximas notas. correndo: a musica anda mais depressa. */
    tocar(correndo: boolean) {
      if (!musica || calado || !c || c.state !== 'running') return;
      if (proxima < c.currentTime) proxima = c.currentTime;
      while (proxima < c.currentTime + .12) {
        const i = tempo % 8, j = (tempo >> 3) % 8, espera = proxima - c.currentTime, base = BASES[j]!, menor = [3, 4, 6].includes(j), m = MELODIAS[j]![i]!;
        const soar = (n: number, dura: number, vol: number, onda: OscillatorType = 'triangle') => tom(nota(n), dura, onda, vol, nota(n), espera);
        if (m) { soar(m, .27, .065); soar(m + 12, .14, .016, 'sine'); }
        if (i % 2 === 0) soar(base - 12 + (i === 4 ? 7 : 0), .32, .095);
        if (i === 2 || i === 6) for (const n of [0, menor ? 3 : 4, 7]) soar(base + 12 + n, .15, .022);
        if (i % 4 === 0) tom(155, .17, 'sine', .11, 38, espera); else tom(i % 2 ? 6500 : 470, .044, 'triangle', .014, 180, espera);
        tempo++; proxima += (correndo ? .106 : .126) * (i % 2 ? .91 : 1.09);
      }
    },
  };
}
export type Som = ReturnType<typeof criarSom>;
