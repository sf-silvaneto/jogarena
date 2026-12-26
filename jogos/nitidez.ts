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
