// Nomes do ranking: um pronto, sorteado, ou o que a pessoa escrever, depois de passar pelo filtro.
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

export function apelidoPronto(nome: unknown): nome is string {
  if (typeof nome !== 'string') return false;
  const [bicho, jeito, numero, ...resto] = nome.split(' ');
  return !resto.length && bichos.includes(bicho ?? '') && jeitos.includes(jeito ?? '') && /^[1-9]\d$/.test(numero ?? '') && !fora.has(Number(numero));
}

export const NOME_MIN = 3, NOME_MAX = 20;
// Ofensa que quase não aparece dentro de palavra inocente: vale em qualquer parte do nome.
const proibidas = ['arrombad', 'babaca', 'boceta', 'boiola', 'boquete', 'buceta', 'cacete', 'caralh', 'cuzao', 'cuzud', 'escrot', 'estupr', 'foda', 'foder', 'fodid', 'fuck', 'hitler', 'idiota', 'imbecil', 'nazis', 'nigga', 'nigger', 'pedofil', 'piroc', 'porn', 'porra', 'punhet', 'putari', 'putinh', 'retardad', 'siririca', 'suicid', 'traveco', 'vadia', 'vagabund', 'xereca', 'xoxota', 'xvideo'];
// Curtas ou ambíguas: só valem como palavra inteira, para não barrar "Culinária" ou "Computador".
const inteiras = new Set(['anus', 'bicha', 'bosta', 'corno', 'cu', 'cus', 'fdp', 'gozar', 'gozo', 'kkk', 'merda', 'nazi', 'otaria', 'otario', 'pau', 'penis', 'pinto', 'pqp', 'puta', 'putas', 'puto', 'rola', 'sexo', 'sexy', 'sex', 'tnc', 'transar', 'viado', 'viados', 'vagina', 'vsf', 'xota']);
// Ninguém pode se passar pelo site.
const reservadas = ['jogarena', 'admin', 'moderador', 'suporte', 'oficial'];
const trocas: Record<string, string> = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b' };
const simples = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const semNumeros = (s: string) => simples(s).replace(/[0134578]/g, c => trocas[c] ?? c);
/** "caraaalho" e "porrrra": letra repetida não disfarça, mas "temporada" continua podendo. */
const contem = (junto: string, palavra: string) => (/(.)\1/.test(palavra) ? junto.replace(/(.)\1{2,}/g, '$1$1') : junto.replace(/(.)\1+/g, '$1')).includes(palavra);

/** Devolve o nome arrumado ou o motivo da recusa. Nenhum filtro pega tudo; o resto fica com as denúncias. */
export function conferirNome(v: unknown): { nome: string } | { motivo: string } {
  if (apelidoPronto(v)) return { nome: v };
  if (typeof v !== 'string') return { motivo: 'Escreva um nome.' };
  const nome = v.normalize('NFC').replace(/\s+/g, ' ').trim();
  if ([...nome].length < NOME_MIN || [...nome].length > NOME_MAX) return { motivo: `O nome precisa ter de ${NOME_MIN} a ${NOME_MAX} letras.` };
  if (!/^[A-Za-zÀ-ÖØ-öø-ÿ0-9 -]+$/.test(nome) || (nome.match(/[A-Za-zÀ-ÖØ-öø-ÿ]/g)?.length ?? 0) < 2) return { motivo: 'Use letras, números, espaço e hífen.' };
  if ((nome.match(/\d/g)?.length ?? 0) > 3) return { motivo: 'Use no máximo três números. Não coloque telefone nem ano de nascimento.' };
  const limpo = semNumeros(nome), junto = limpo.replace(/[^a-z]/g, ''), palavras = [...limpo.split(/[^a-z]+/), ...simples(nome).split(/[^a-z]+/), junto];
  if ([...reservadas, ...proibidas].some(p => contem(junto, p)) || palavras.some(p => inteiras.has(p)) || /(^|\D)(69|88)(\D|$)/.test(nome)) return { motivo: 'Este nome não pode aparecer no ranking. Escolha outro.' };
  return { nome };
}
