// Apelidos do perfil e do ranking: um pronto, sorteado, ou o que a pessoa escrever, depois de passar pelo filtro.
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
// Os testes de cada lista ficam em ferramentas/testar/testar-api.mjs: palavra nova pede um exemplo de nome bom que continua passando.
// Ofensa que quase não aparece dentro de palavra inocente: vale em qualquer parte do nome.
const proibidas = `aleijad arrombad assassin babaca bitch boceta boiola boquete buceta buseta bundud cacete caralh cocaina cornud cuzao cuzin cuzud
  debiloid desgracad ejacul escrot estupr fascist foda foder fodid fuck genocid hentai hitler holocaust idiota imbecil incest maconh masturb mongoloid nazis necrofil
  nigga nigger onlyfans orgasm pedofil peitud piroc porn porra prostitut punhet putari puteir putinh putona retardad safad siririca suastic suicid tarad terroris
  traficant traveco vadia vagabund viadao viadinh xereca xoxota xvideo zoofil`.split(/\s+/);
// Curtas ou ambíguas: só valem como palavra inteira, para não barrar "Culinária" ou "Computador".
const inteiras = new Set(`anal anus asshole bicha bosta bunda bundas cagado cagar carai caraio cock corna corno cornos crack crl cu cum cus demente dick estupido fdp gostosa gostoso gozar gozo
  kkk krl macumbeiro merda milicia mongol morra nazi novinha otaria otario pau pcc penis pica pinto piru pnc pqp puta putas puto putos quenga rapariga rola sex sexo sexy shit
  tesao tesuda tesudo tnc transar vagina viado viados vsf vtmnc vtnc whore xana xota`.split(/\s+/));
// Ninguém pode se passar pelo site.
const reservadas = ['jogarena', 'admin', 'moderador', 'suporte', 'oficial'], reservadasInteiras = new Set(['staff', 'equipe']);
// Menores jogam: nada que ajude um estranho a achar a pessoa.
const contatos = new Set('arroba discord email escola colegio facebook gmail hotmail insta instagram snap snapchat telefone telegram tiktok twitter whats whatsapp zap'.split(' '));
const sobrenomes = new Set('almeida alves andrade araujo azevedo barbosa barros batista borges cardoso carvalho cavalcante cavalcanti correia dias farias fernandes ferreira freitas gomes goncalves guimaraes lopes machado marques martins medeiros melo mendes miranda monteiro moraes morais moreira moura nascimento nunes oliveira pereira pinheiro queiroz ramos reis ribeiro rodrigues santana santos silva siqueira soares sousa souza teixeira vasconcelos vieira'.split(' '));
/** Depois de um nome, tambem viram nome completo. Sozinhos, sao bicho, lugar ou coisa: "Pedra Rocha" e "Lobo Branco" continuam podendo. */
const sobrenomesComuns = new Set('branco campos coelho costa cruz cunha duarte figueiredo filho fonseca franco junior leal leite lima lobo macedo maia matos mota neto neves nogueira paiva pires prado rezende rocha sales sampaio tavares toledo torres vargas viana xavier'.split(' '));
const nomes = new Set(`adriana adriano alessandra alexandre alice aline amanda ana anderson andre andrea antonia antonio arthur artur augusto beatriz benicio bernardo bianca breno bruna bruno caio camila carla carlos carolina caua cecilia
  clara claudia claudio cristiane cristiano daniel daniela danilo davi debora diego diogo douglas eduarda eduardo elaine enzo erick fabiana fabio felipe fernanda fernando flavia flavio francisca francisco gabriel gabriela geovana giovana giovanna
  guilherme gustavo heitor helena heloisa henrique hugo igor isaac isabel isabela isabella isadora jessica joana joao joaquim jonas jorge jose juliana juliano julia julio kaique karen karina katia kaua laura larissa leandro leonardo leticia
  livia lorena lorenzo luan luana lucas lucia luciana luciano luis luisa luiz luiza manuela marcela marcelo marcia marcio marcos maria mariana marina mario mateus matheus mauricio melissa miguel milena monica murilo natalia nathalia
  nicolas otavio pablo patricia paula paulo pedro pietro priscila rafael rafaela raquel raul rebeca regina renan renata renato ricardo roberta roberto rodrigo rogerio ronaldo samuel sandra sara sergio sofia sophia stefany tatiana thais theo thiago
  tiago valentina vanessa vera vicente vinicius vitor vitoria wagner wallace wellington wesley william yago yasmin yuri`.split(/\s+/));
/** Sobrenome depois do primeiro lugar, ou nome de gente seguido de palavra que tambem e sobrenome: "Ana Silva", "Silva Neto", "Pedro Rocha". */
const pareceCompleto = (p: string[]) => p.length > 1 && (p.slice(1).some(x => sobrenomes.has(x)) || (sobrenomes.has(p[0]!) && sobrenomesComuns.has(p[p.length - 1]!)) || (nomes.has(p[0]!) && p.slice(1).some(x => sobrenomesComuns.has(x))));
const trocas: Record<string, string> = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b' };
const simples = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const semNumeros = (s: string) => s.replace(/[0134578]/g, c => trocas[c] ?? c);
/** "karalho" e "vyado" soam igual ao que imitam. */
const comoSoa = (s: string) => s.replace(/k/g, 'c').replace(/y/g, 'i');
const semRepetir = (s: string) => s.replace(/(.)\1+/g, '$1');
/** "caraaalho" e "porrrra": letra repetida não disfarça, mas "temporada" continua podendo. */
const contem = (junto: string, palavra: string) => (/(.)\1/.test(palavra) ? junto.replace(/(.)\1{2,}/g, '$1$1') : semRepetir(junto)).includes(palavra);
/** As palavras do nome. Letras soltas em seguida viram uma só: "eu p u t a" tem "puta". */
function palavrasDe(s: string): string[] {
  const partes = s.split(/[^a-z]+/).filter(Boolean), soltas: string[] = [];
  let letras = '';
  for (const p of [...partes, '--']) { if (p.length === 1) { letras += p; continue; } if (letras.length > 1) soltas.push(letras); letras = ''; }
  return [...partes, ...soltas, partes.join('')];
}

/** Devolve o nome arrumado ou o motivo da recusa. Vale no perfil e, de novo, no servidor. Nenhum filtro pega tudo; o resto fica com as denúncias. */
export function conferirNome(v: unknown): { nome: string } | { motivo: string } {
  if (apelidoPronto(v)) return { nome: v };
  if (typeof v !== 'string') return { motivo: 'Escreva um apelido.' };
  const nome = v.normalize('NFC').replace(/\s+/g, ' ').trim();
  if ([...nome].length < NOME_MIN || [...nome].length > NOME_MAX) return { motivo: `O apelido precisa ter de ${NOME_MIN} a ${NOME_MAX} letras.` };
  if (!/^[A-Za-zÀ-ÖØ-öø-ÿ0-9 -]+$/.test(nome) || (nome.match(/[A-Za-zÀ-ÖØ-öø-ÿ]/g)?.length ?? 0) < 2) return { motivo: 'Use letras, números, espaço e hífen.' };
  if ((nome.match(/\d/g)?.length ?? 0) > 3) return { motivo: 'Use no máximo três números. Não coloque telefone nem ano de nascimento.' };
  const base = simples(nome).replace(/pica[ -]?pau/g, 'ave'), formas = [base, semNumeros(base)].flatMap(f => [f, comoSoa(f)]), palavras = formas.flatMap(palavrasDe).flatMap(p => [p, semRepetir(p)]), juntos = formas.map(f => f.replace(/[^a-z]/g, ''));
  if (juntos.some(j => [...reservadas, ...proibidas].some(p => contem(j, p))) || palavras.some(p => inteiras.has(p) || reservadasInteiras.has(p)) || /(^|\D)(69|88)(\D|$)/.test(nome)) return { motivo: 'Este apelido não pode ser usado. Escolha outro.' };
  const escritas = base.split(/[^a-z]+/).filter(Boolean);
  if (escritas.some(p => contatos.has(p))) return { motivo: 'Não coloque contato, rede social nem escola no apelido.' };
  if (pareceCompleto(escritas)) return { motivo: 'Parece nome completo. Use um apelido que não diga quem você é.' };
  return { nome };
}
