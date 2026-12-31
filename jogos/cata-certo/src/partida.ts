// Contas do jogo que o teste confere sem abrir a tela: a sorte do dia e o que o ranking aceita.

/** A mesma sequência de sorte para o mesmo dia: todos recebem os itens na mesma ordem. */
export const sementeDe = (dia: number) => (Math.imul(dia, 2654435761) ^ 0x5ca1ab1e) >>> 0;

/** Os pontos do turno. O original desconta pontos por erro; o ranking não aceita número negativo. */
export const pontuar = (pontos: number) => Math.max(0, Math.floor(pontos));
