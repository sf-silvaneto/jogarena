// O endereco publicado de cada arquivo de assets/. So baixa o que o jogo pedir: cada zona, cada musica e uma das duas versoes das imagens (-meia e a de celular).
const enderecos = import.meta.glob('../../assets/**/*', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const arquivo = (nome: string) => enderecos[`../../assets/${nome}`] ?? `falta-${nome}`;
