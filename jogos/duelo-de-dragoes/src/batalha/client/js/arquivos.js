// O endereco publicado de cada arquivo de assets/. So baixa o que o jogo pedir.
const enderecos = import.meta.glob('../../../../assets/**/*', { eager: true, query: '?url', import: 'default' });
export const arquivo = (nome) => enderecos[`../../../../assets/${nome}`] ?? `falta-${nome}`;
