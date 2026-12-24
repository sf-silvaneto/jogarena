// Nomes prontos do ranking. Ninguém digita nada: não entra ofensa, nome real nem telefone.
// Só bichos sem duplo sentido e adjetivos que servem para masculino e feminino.
const bichos = ['Arara', 'Bem-te-vi', 'Boto', 'Capivara', 'Caramelo', 'Coruja', 'Cutia', 'Ema', 'Garça', 'Gavião', 'Jabuti', 'Jaguatirica', 'Lobo-guará', 'Onça', 'Ouriço', 'Peixe-boi', 'Preguiça', 'Quati', 'Sabiá', 'Tamanduá', 'Tatu', 'Tucano', 'Vaga-lume'];
const jeitos = ['Ágil', 'Alegre', 'Audaz', 'Brilhante', 'Elegante', 'Especial', 'Feliz', 'Firme', 'Forte', 'Genial', 'Gentil', 'Incrível', 'Legal', 'Radiante', 'Sagaz', 'Tenaz', 'Valente', 'Veloz', 'Vibrante'];
// Números usados como piada, partido ou símbolo de ódio.
const fora = new Set([13, 14, 17, 18, 22, 24, 45, 69, 88]);

const sortear = (n: number) => crypto.getRandomValues(new Uint32Array(1))[0]! % n;

export function sortearApelido(): string {
  let numero = 10 + sortear(90);
  while (fora.has(numero)) numero = 10 + sortear(90);
  return `${bichos[sortear(bichos.length)]} ${jeitos[sortear(jeitos.length)]} ${numero}`;
}
export const sortearApelidos = (n: number) => Array.from({ length: n }, sortearApelido);

export function apelidoValido(nome: unknown): nome is string {
  if (typeof nome !== 'string') return false;
  const [bicho, jeito, numero, ...resto] = nome.split(' ');
  return !resto.length && bichos.includes(bicho ?? '') && jeitos.includes(jeito ?? '') && /^[1-9]\d$/.test(numero ?? '') && !fora.has(Number(numero));
}
