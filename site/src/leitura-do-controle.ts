// O site pelo controle: ler os botões, andar de um item ao outro e agir. O que aparece na tela fica em Controle.tsx, que só baixa quando há um controle.
export type Tipo = 'xbox' | 'ps' | 'switch';
/** Fica só até fechar a aba: ao abrir outra página, as dicas já aparecem, antes do primeiro botão. */
export const LEMBRETE = 'jogarena.controle';
/** Os nomes na ordem do padrão dos navegadores. O botão 0 é sempre o de baixo, como nos jogos. */
const NOMES: Record<Tipo, string[]> = {
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu'],
  ps: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options'],
  switch: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+'],
};
export const nomeDoBotao = (t: Tipo, i: number) => NOMES[t][i] ?? '';
export const MARCAS: Record<Tipo, string> = { xbox: 'Controle', ps: 'Controle de PlayStation', switch: 'Controle de Nintendo' };
export const tipoDe = (id: string): Tipo => (/054c|sony|dualshock|dualsense|playstation|^wireless controller/i.test(id) ? 'ps' : /057e|nintendo|joy-con|switch/i.test(id) ? 'switch' : 'xbox');

export type Lado = 'cima' | 'baixo' | 'esquerda' | 'direita';
const FOCAVEIS = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex="0"]';
const visivel = (e: HTMLElement) => {
  const r = e.getBoundingClientRect();
  return r.width > 1 && r.height > 1 && (e.checkVisibility?.({ visibilityProperty: true }) ?? true);
};
/** Com uma janela aberta (teclado, lista ou ajuda), só vale o que está nela. */
const area = (): ParentNode => document.querySelector('.janela-do-controle') ?? document;
export function alcancaveis(): HTMLElement[] {
  return [...area().querySelectorAll<HTMLElement>(FOCAVEIS)].filter(e => !e.classList.contains('pular') && visivel(e));
}
const calmo = () => document.documentElement.dataset.calmo !== undefined || matchMedia('(prefers-reduced-motion:reduce)').matches;
export function focar(e: HTMLElement): void {
  e.focus({ preventScroll: true, focusVisible: true } as FocusOptions);
  const r = e.getBoundingClientRect(), folga = Math.min(110, innerHeight / 5), fora = r.top < folga || r.bottom > innerHeight - folga;
  e.scrollIntoView({ block: fora ? 'center' : 'nearest', inline: 'center', behavior: calmo() ? 'auto' : 'smooth' });
}
export const emFoco = (): HTMLElement | null => {
  const e = document.activeElement as HTMLElement | null;
  return e && e !== document.body && e.matches(FOCAVEIS) && area().contains(e) && visivel(e) ? e : null;
};
/** Onde começar: no botão de jogar ou, sem ele, no primeiro item do conteúdo à vista. */
export function primeiro(): HTMLElement | undefined {
  const l = alcancaveis(), naTela = (e: HTMLElement) => { const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
  return l.find(e => e.matches('[data-comeco]')) ?? l.find(e => e.matches('[data-jogar]') && naTela(e)) ?? l.find(e => !!e.closest('main') && naTela(e)) ?? l.find(naTela) ?? l[0];
}
/** O vizinho mais perto naquele lado. De lado, só na mesma linha; no palco, sem ninguém nela, o lado leva do painel às setas, que ficam em lugar fixo, e das setas ao painel. Para cima e para baixo, vale o mais alinhado. */
export function vizinho(de: HTMLElement, lado: Lado): HTMLElement | undefined {
  const a = de.getBoundingClientRect(), deitado = lado === 'esquerda' || lado === 'direita', frente = lado === 'direita' || lado === 'baixo', fila = de.closest('ul'), noTopo = !!de.closest('.topo'), palco = de.closest('.palco'), setas = de.closest('.troca');
  let melhor: HTMLElement | undefined, menor = Infinity, torto: HTMLElement | undefined, menorTorto = Infinity;
  for (const e of alcancaveis()) {
    if (e === de || e.contains(de) || de.contains(e)) continue;
    // O menu preso no alto não está de verdade acima do conteúdo que já rolou.
    if (!noTopo && e.closest('.topo.preso')) continue;
    const b = e.getBoundingClientRect();
    // Miniatura escondida na fileira que rola só conta para quem já está na fileira.
    if ((b.right <= 0 || b.left >= innerWidth) && e.closest('ul') !== fila) continue;
    const [a1, a2, b1, b2, c1, c2, d1, d2] = deitado ? [a.left, a.right, b.left, b.right, a.top, a.bottom, b.top, b.bottom] : [a.top, a.bottom, b.top, b.bottom, a.left, a.right, b.left, b.right];
    const meioA = (a1 + a2) / 2, meioB = (b1 + b2) / 2;
    // Para cima e para baixo, um bloco que já envolve o item atual também conta (um cartão atrás do seu coração), mesmo começando antes dele.
    const envolve = !deitado && b1 <= a1 + 1 && b2 >= a2 - 1;
    if (frente ? meioB <= meioA + 1 || (!envolve && b1 < a1 + 1) : meioB >= meioA - 1 || (!envolve && b2 > a2 - 1)) continue;
    const longe = Math.max(0, frente ? b1 - a2 : a1 - b2), desvio = Math.max(0, d1 - c2, c1 - d2);
    const nota = longe + desvio * 2 + Math.abs((c1 + c2) / 2 - (d1 + d2) / 2) * .15;
    if (deitado && desvio > 0) { if (palco?.contains(e) && e.closest('.troca') !== setas && nota < menorTorto) { menorTorto = nota; torto = e; } continue; }
    if (nota < menor) { menor = nota; melhor = e; }
  }
  return melhor ?? torto;
}

/** Troca o valor como se a pessoa tivesse escrito: o React só percebe pelo valor do próprio elemento e pelo evento. */
export function escrever(e: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, valor: string): void {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e) as object, 'value')!.set!.call(e, valor);
  e.dispatchEvent(new Event(e instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
}
export const ehTexto = (e: Element): e is HTMLInputElement | HTMLTextAreaElement => e instanceof HTMLTextAreaElement || (e instanceof HTMLInputElement && ['text', 'search', 'password', 'email', 'number'].includes(e.type));

export interface Leitura { /** Botões apertados agora mesmo. */ novos: number[]; lado: Lado | null; rolar: number; mexeu: boolean; id: string }
/** Um leitor por página. O que já estava apertado ao abrir não conta, para o botão da página anterior não agir nesta. */
export function criarLeitor(): (agora: number) => Leitura | null {
  let antes: boolean[] | null = null, dono = -1, segurando: Lado | null = null, repete = 0;
  return agora => {
    const pads = [...navigator.getGamepads()].filter((p): p is Gamepad => !!p?.connected);
    const vivo = (p: Gamepad) => p.buttons.some(b => b.pressed) || p.axes.slice(0, 4).some(a => Math.abs(a) > .5);
    const p = pads.find(vivo) ?? pads.find(q => q.index === dono) ?? pads[0];
    if (!p) { antes = null; return null; }
    if (p.index !== dono) { dono = p.index; antes = null; }
    const b = p.buttons.map(q => q.pressed || q.value > .6), novos = antes ? b.flatMap((v, i) => (v && !antes![i] ? [i] : [])) : [];
    antes = b;
    const [x = 0, y = 0, , ry = 0] = p.axes, dx = (b[15] ? 1 : 0) - (b[14] ? 1 : 0) || (Math.abs(x) > .55 && Math.abs(x) > Math.abs(y) ? Math.sign(x) : 0), dy = (b[13] ? 1 : 0) - (b[12] ? 1 : 0) || (Math.abs(y) > .55 && Math.abs(y) >= Math.abs(x) ? Math.sign(y) : 0);
    const aponta: Lado | null = dy ? (dy > 0 ? 'baixo' : 'cima') : dx ? (dx > 0 ? 'direita' : 'esquerda') : null;
    let lado: Lado | null = null;
    if (aponta !== segurando) { segurando = aponta; lado = aponta; repete = agora + 380; }
    else if (aponta && agora >= repete) { lado = aponta; repete = agora + 120; }
    const rolar = Math.abs(ry) > .2 ? ry : 0;
    return { novos, lado, rolar, mexeu: novos.length > 0 || !!aponta || !!rolar, id: p.id };
  };
}
