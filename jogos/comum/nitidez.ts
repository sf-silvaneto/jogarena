// Quando devolver a nitidez que o jogo tirou para andar liso, em Drift na Serra e Resgate no Temporal.
// Em tela de 60 Hz o quadro nunca passa de 16,7 ms, entao nao da para saber se sobra folga: o jogo experimenta.
// Se a tentativa pesar, a nitidez cai de novo e a proxima espera dobra, para a imagem nao ficar mudando.
/** Media de quadro, em ms, que conta como andar liso: cabe em 60 Hz com uma sobra pequena. */
export const LISO = 17.8;
export function criarSubida(primeira = 12000, maxima = 120000, prova = 15000) {
  let espera = primeira, falta = primeira, desde = Infinity;
  return {
    /** Um quadro liso, com a nitidez abaixo do maximo. Diz se e hora de tentar subir. */
    liso(ms: number) { desde += ms; falta -= ms; if (falta > 0) return false; falta = espera; desde = 0; return true; },
    /** A nitidez precisou cair. Logo depois de uma tentativa, a proxima demora o dobro. */
    caiu() { if (desde < prova) espera = Math.min(maxima, espera * 2); falta = espera; desde = Infinity; },
  };
}

/** Media de quadro, em ms, a partir da qual o jogo nao anda liso: menos de 42 quadros por segundo. */
export const PESADO = 24;
export interface Nitidez { /** Chame a cada quadro: ms de verdade desde o ultimo, ou 0 fora da partida. */ quadro(ms: number): void; readonly nivel: number }
/**
 * Cuida da nitidez durante a partida, em degraus: 0 e o melhor, e `ultimo` e o mais leve.
 * - O comeco de cada partida nao conta: a carga engasga e nao diz nada sobre o aparelho.
 * - Pesou, desce um degrau, ou dois se estiver muito lento. Sobrou folga por um tempo, sobe um, sem passar de `topo`.
 * - Se dois degraus nao ajudam e o jogo ainda da para jogar, a imagem nao era o problema (economia de bateria, processador cheio): devolve a nitidez.
 * - Com `chave`, lembra neste aparelho o degrau que andou liso, para a proxima visita ja comecar nele.
 */
export function criarNitidez(o: { ultimo: number; inicio?: number; topo?: number; aplicar(nivel: number): void; ler?(): string | null; gravar?(nivel: string): void }): Nitidez {
  const topo = o.topo ?? 0, lido = Math.floor(Number(o.ler?.() ?? NaN)), subida = criarSubida();
  let nivel = lido >= topo && lido <= o.ultimo ? lido : o.inicio ?? topo, espera = 3000, soma = 0, n = 0, antes = 0, de = nivel, preso = 0, paradas = 0;
  const ir = (x: number) => { nivel = x; o.aplicar(x); o.gravar?.(String(x)); espera = 700; soma = n = 0; };
  return {
    get nivel() { return nivel; },
    quadro(ms) {
      if (!ms) { espera = 3000; soma = n = paradas = 0; return; }
      // Uma parada sozinha e troca de aba ou carga. Uma atras da outra, e o aparelho que nao aguenta.
      if (ms > 400) { if (++paradas < 3) return; } else paradas = 0;
      if ((espera -= ms) > 0) return;
      soma += ms; n++; if (soma < 1500) return;
      const media = soma / n; soma = n = 0;
      if (media > PESADO) {
        if (preso && media < preso * 1.3) return;
        if (!antes) { antes = media; de = nivel; }
        if (nivel - de >= 2 && media < 60 && media > antes * .93) { preso = media; antes = 0; ir(de); return; }
        if (nivel < o.ultimo) { subida.caiu(); ir(Math.min(o.ultimo, nivel + (media > 60 ? 2 : 1))); }
      } else {
        antes = preso = 0;
        if (media < LISO && nivel > topo && subida.liso(1500)) ir(nivel - 1);
      }
    },
  };
}
