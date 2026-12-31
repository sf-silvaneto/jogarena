// Toca os sons e a musica de sintese.ts. Ligar, desligar e o volume geral sao de jogos/comum/som-geral.ts; a chave Musica fica na pausa.
import { musica, SONS, TAXA, type Som } from './sintese.ts';

const VOLUME_DA_MUSICA = .32;

export function criarSom(mudo: boolean, volume: number, comMusica: boolean) {
  let c: AudioContext | undefined, saida: GainNode | undefined, trilha: GainNode | undefined, calado = mudo, forca = volume, toca = comMusica, tocando = false, feita: AudioBuffer | undefined, fazendo = false;
  const prontos = new Map<Som, AudioBuffer>(), ultimo = new Map<Som, number>();
  const guardar = (s: Float32Array<ArrayBuffer>) => { const b = c!.createBuffer(1, s.length, TAXA); b.copyToChannel(s, 0); return b; };
  const acertar = () => { if (!c || !saida || !trilha) return; saida.gain.setTargetAtTime(calado ? 0 : forca, c.currentTime, .02); trilha.gain.setTargetAtTime(toca ? VOLUME_DA_MUSICA : 0, c.currentTime, .15); if (toca && !calado) void compor(); };
  /** A musica e feita aos poucos, no tempo que sobra entre os quadros, so para quem vai ouvir. */
  function compor() {
    if (tocando || fazendo || !c) return; if (feita) { comecar(); return; } fazendo = true; const obra = musica();
    const passo = () => { const ate = performance.now() + 5; for (;;) { const r = obra.next(); if (r.done) { fazendo = false; feita = guardar(r.value); if (toca && !calado) comecar(); return; } if (performance.now() > ate) break; } setTimeout(passo, 40); };
    setTimeout(passo, 400);
  }
  const fazer = (qual: Som) => { let b = prontos.get(qual); if (!b) prontos.set(qual, b = guardar(SONS[qual]())); return b; };
  /** Um som de cada vez, enquanto as pecas caem, para nenhum ser feito bem na hora de tocar. */
  function adiantar() { const falta = (Object.keys(SONS) as Som[]).filter(q => !prontos.has(q)); const passo = () => { const q = falta.shift(); if (!q) return; if (!calado) fazer(q); setTimeout(passo, 50); }; passo(); }
  function comecar() { if (!c || !trilha || !feita || tocando) return; tocando = true; const s = c.createBufferSource(); s.buffer = feita; s.loop = true; s.connect(trilha); s.start(); }
  return {
    get mudo() { return calado; },
    get musica() { return toca; },
    ajustar(m: boolean, v: number) { calado = m; forca = v; acertar(); },
    ligarMusica(x: boolean) { toca = x; acertar(); },
    /** So depois do primeiro toque da pessoa, por regra dos navegadores. */
    abrir() {
      if (typeof AudioContext === 'undefined') return;
      if (!c) { c = new AudioContext(); saida = c.createGain(); saida.gain.value = 0; const aperto = c.createDynamicsCompressor(); saida.connect(aperto); aperto.connect(c.destination); trilha = c.createGain(); trilha.gain.value = 0; trilha.connect(saida); acertar(); adiantar(); }
      if (c.state !== 'running') void c.resume().catch(() => { /* sem som */ });
    },
    pausar(x: boolean) { if (c) void (x ? c.suspend() : c.resume()).catch(() => { /* sem som */ }); },
    tocar(qual: Som, alto = 1) {
      if (!c || !saida || calado || c.state !== 'running') return;
      // O mesmo som em cima dele mesmo so fica mais alto e mais aspero.
      if (c.currentTime - (ultimo.get(qual) ?? -1) < .035) return; ultimo.set(qual, c.currentTime);
      const s = c.createBufferSource(), g = c.createGain(); s.buffer = fazer(qual); g.gain.value = alto; s.connect(g).connect(saida); s.start();
    },
  };
}
export type Sonoro = ReturnType<typeof criarSom>;
