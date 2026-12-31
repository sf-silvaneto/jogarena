// O caminho das fases: quantas a pessoa venceu, com quantas patinhas, e a tela para escolher uma. Fica guardado neste aparelho.
import { enderecoDe } from './cena/pincel.ts';
import { capituloDe, CAPITULOS, diaDo, FASES, lugarDo, POR_CAPITULO } from './regras/fases.ts';
import { CORES, luzDo, nomeDaFase, nomeDoCapitulo } from './textos.ts';
import { iluminar } from './cena/pincel.ts';
import { gravar, ler } from '../../comum/tempo.ts';

const hex = (c: number) => '#' + c.toString(16).padStart(6, '0'), $ = (id: string) => document.getElementById(id)!;

/** Um algarismo por fase vencida, de 1 a 3 patinhas. */
export function criarCaminho(chave: string) {
  let feitas = (ler(chave) ?? '').replace(/[^1-3].*/, '').slice(0, FASES);
  return {
    get vencidas() { return feitas.length; },
    get tres() { return [...feitas].filter(c => c === '3').length; },
    /** A que vem agora: a primeira que falta, ou a ultima de todas. */
    get proxima() { return Math.min(feitas.length, FASES - 1); },
    aberta: (n: number) => n <= feitas.length && n < FASES,
    patinhas: (n: number) => Number(feitas[n] ?? 0),
    /** Verdadeiro se melhorou. */
    vencer(n: number, patas: 1 | 2 | 3): boolean {
      if (n > feitas.length || Number(feitas[n] ?? 0) >= patas) return false; feitas = feitas.slice(0, n) + patas + feitas.slice(n + 1); gravar(chave, feitas); return true;
    },
  };
}
export type Caminho = ReturnType<typeof criarCaminho>;

/** A tela das fases. So monta os capitulos ja abertos e o seguinte: sao 173, e quase ninguem abre todos. */
export function criarMapa(caminho: Caminho, escolher: (fase: number) => void, fechou: () => void) {
  const el = $('mapa'), lista = $('mapa-lista'); el.style.setProperty('--pata', `url("${enderecoDe('paw_gold')}")`);
  function montar() {
    const ate = Math.min(CAPITULOS, capituloDe(caminho.proxima) + 5), partes: HTMLElement[] = [];
    for (let c = 0; c < ate; c++) {
      const s = document.createElement('section'), h = document.createElement('h3'), dia = document.createElement('small'), nos = document.createElement('div'), [cima, baixo] = CORES[lugarDo(c)]; s.style.setProperty('--cima', hex(iluminar(cima, luzDo(c)))); s.style.setProperty('--baixo', hex(iluminar(baixo, luzDo(c)))); dia.textContent = `Dia ${diaDo(c)}`; h.append(dia, ' ', nomeDoCapitulo(c)); nos.className = 'nos';
      for (let n = c * POR_CAPITULO; n < Math.min(FASES, (c + 1) * POR_CAPITULO); n++) {
        const b = document.createElement('button'), t = document.createElement('b'), p = document.createElement('i'), patas = caminho.patinhas(n), aberta = caminho.aberta(n); b.type = 'button'; b.disabled = !aberta; b.dataset.fase = String(n); t.textContent = String(n + 1); p.style.width = `${patas * 12}px`; b.append(t, p); b.title = nomeDaFase(n);
        b.setAttribute('aria-label', `Fase ${n + 1}, ${nomeDaFase(n)}${aberta ? patas ? `, ${patas} de 3 patinhas` : '' : ', fechada'}`); if (n === caminho.proxima && !patas) b.className = 'agora'; nos.append(b);
      }
      s.append(h, nos); partes.push(s);
    }
    $('mapa-conta').textContent = `${caminho.vencidas.toLocaleString('pt-BR')} de ${FASES.toLocaleString('pt-BR')}`; lista.replaceChildren(...partes);
  }
  const fechar = () => { if (el.hidden) return; el.hidden = true; fechou(); };
  lista.addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('button[data-fase]'); if (b) { el.hidden = true; escolher(Number(b.dataset.fase)); } });
  $('mapa-fechar').addEventListener('click', fechar);
  /** Anda pelos botoes: `passo` pula uma fileira nas fases; `lado`, um botao. */
  function andar(passo: number, lado: number) {
    const l = [...el.querySelectorAll<HTMLElement>('button:not(:disabled)')], i = l.indexOf(document.activeElement as HTMLElement); if (i < 0) { l[0]?.focus(); return; }
    const nas = l.findIndex(b => b.dataset.fase); let j = i + lado + passo; if (passo && i >= nas) { j = i + passo * POR_CAPITULO; if (passo > 0) j = Math.min(j, l.length - 1); else if (j < nas) j = i - nas >= POR_CAPITULO ? nas : 0; } l[Math.min(l.length - 1, Math.max(0, j))]!.focus();
  }
  el.addEventListener('keydown', e => {
    const passo = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0, lado = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fechar(); } else if (passo || lado) { e.preventDefault(); e.stopPropagation(); andar(passo, lado); }
  });
  return {
    get aberto() { return !el.hidden; }, fechar, andar,
    abrir() { montar(); el.hidden = false; const b = lista.querySelector<HTMLElement>(`[data-fase="${caminho.proxima}"]`); b?.scrollIntoView({ block: 'center' }); b?.focus({ preventScroll: true }); },
  };
}
