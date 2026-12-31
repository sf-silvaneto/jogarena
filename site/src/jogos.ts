// A lista do portal, montada a partir de jogos/cadastro.ts, onde ficam o nome, os textos e os números de cada jogo.
import { FICHAS, IDS, REGRAS, categorias, type Categoria, type Compatibilidade, type Ficha, type Jogo as Id } from '../../jogos/cadastro.ts';
import { lerValor } from '../../jogos/comum/album.ts';
export { type Categoria, type Compatibilidade, type Entrada } from '../../jogos/cadastro.ts';

interface Base {
  nome: string;
  imagem: string;
  genero: string;
}
export interface JogoPronto extends Base, Ficha {
  id: Id;
  endereco: string;
  detalhes: string;
  /** A mesma figurinha com 480 px, feita por ferramentas/imagens/miniaturas.mjs. */
  miniatura: string;
  onde: Compatibilidade;
  /** Chave do localStorage em que o jogo guarda o melhor resultado, e como ele se le. */
  chaveRecorde: string;
  pasta: string;
  lerRecorde: (n: number) => string;
}

/** Uma marca por jogo, tirada dos arquivos das fotos ao montar o site (ferramentas/montar/construir-site.mjs). */
declare const __MARCAS_DAS_FOTOS__: Record<string, string>;
// Os testes leem este arquivo direto, sem montar o site: aí não há marca.
const MARCAS: Record<string, string> = typeof __MARCAS_DAS_FOTOS__ === 'undefined' ? {} : __MARCAS_DAS_FOTOS__;
/** O endereço de uma foto de public/img/, sem o `.webp` no nome. A marca muda quando a foto muda: sem ela, o navegador mostra a antiga por até um dia. */
export const foto = (nome: string) => `/img/${nome}.webp?v=${MARCAS[IDS.find(id => nome.startsWith(`${id}-`)) ?? 'outras']}`;

const pronto = (id: Id): JogoPronto => ({
  ...FICHAS[id], id, nome: REGRAS[id].nome, pasta: id, onde: REGRAS[id].onde,
  imagem: foto(`${id}-figurinha`), miniatura: foto(`${id}-figurinha-480`), endereco: `/jogar/${id}/`, detalhes: `/jogos/${id}/`,
  chaveRecorde: `${id}.recorde`, lerRecorde: n => lerValor(id, n).replace(/^onda /, 'onda\u00a0'),
});
export const prontos = IDS.map(pronto);
const jogo = (id: Id) => prontos.find(j => j.id === id)!;
export const fogo = jogo('defenda-o-fogo'), serra = jogo('drift-na-serra'), lago = jogo('drift-no-lago'), temporal = jogo('resgate-no-temporal'), desenhe = jogo('desenhe-e-corra'), samurai = jogo('samurai-saltador'), voo = jogo('voo-na-costa'), axolote = jogo('axolote-na-tinta'), bike = jogo('bike-na-ladeira'), rasante = jogo('rasante-na-montanha'), neve = jogo('manobras-na-neve'), kart = jogo('kart-dos-bichos'), rali = jogo('rali-na-chuva'), robos = jogo('robos-no-subsolo'), farol = jogo('do-lago-ao-farol'), canion = jogo('saltos-no-canion'), duelo = jogo('duelo-de-dragoes'), ilha = jogo('vida-na-ilha'), pesca = jogo('pesca-em-alto-mar'), moto = jogo('moto-a-mil'), monstro = jogo('monstro-guloso'), sinuca = jogo('sinuca-do-caramelo'), basquete = jogo('basquete-no-terraco'), golfe = jogo('golfe-das-capivaras'), trinca = jogo('trinca-do-toto'), pula = jogo('pula-pula-nas-nuvens'), skate = jogo('skate-no-expediente'), pedraNoRio = jogo('pedra-no-rio'), pingue = jogo('pingue-pongue-relampago'), sapo = jogo('sapo-estagiario'), cata = jogo('cata-certo'), xadrez = jogo('xadrez-de-caderno'), rei = jogo('rei-cansado');

/** De quantos MB em diante a página avisa que o jogo é pesado e pede Wi-Fi. */
export const PESADO = 10;
/** Baixa pouco e roda em celular simples, pela medida de docs/desempenho.md. */
export const leve = (j: JogoPronto) => !!j.onde.celular && !j.medio && j.peso <= 2;
/** A busca, os filtros e os mais jogados só aparecem com esta quantidade de jogos prontos. Com menos, é mais rápido olhar o álbum. */
export const JOGOS_PARA_FILTRAR = 10;
export const muitosJogos = prontos.length >= JOGOS_PARA_FILTRAR;
/** Entrou no site há menos de uma semana. `dia` é o de hoje, contado como no desafio. */
export const novo = (j: JogoPronto, dia: number | null) => dia !== null && !!j.desde && dia - Date.parse(j.desde) / 86_400_000 < 7;
/** A partida do desafio cabe em dois minutos: "45 segundos", "1 a 2 minutos", "2 minutos". */
export const rapido = (j: JogoPronto) => /segundos$/.test(j.dura) || /^(1 minuto|(1 a )?2 minutos)$/.test(j.dura);
const filtros = {
  novos: { nome: 'Novos', serve: novo },
  favoritos: { nome: 'Favoritos', serve: (j: JogoPronto, _dia: number | null, favoritos: string[]) => favoritos.includes(j.id) },
  faceis: { nome: 'Fáceis', serve: (j: JogoPronto) => j.dificuldade === 'fácil' },
  rapidos: { nome: 'Rápidos', serve: rapido },
  leves: { nome: 'Leves', serve: leve },
};
export type Tipo = Categoria | keyof typeof filtros | null;
export interface Procura {
  tipo: Tipo;
  busca: string;
}
export const semProcura: Procura = { tipo: null, busca: '' };
const daCategoria = (t: Tipo): t is Categoria => (categorias as readonly (string | null)[]).includes(t);
export const nomeDoTipo = (t: Tipo) => (t === null ? 'Todos' : daCategoria(t) ? t : filtros[t].nome);
/** Os filtros que valem a pena mostrar: "Novos" só quando há novidade, e categoria só com mais de um jogo. */
export const tiposPara = (todos: JogoPronto[], dia: number | null): Tipo[] => [null, ...(todos.some(j => novo(j, dia)) ? ['novos' as const] : []), 'favoritos', 'faceis', 'rapidos', ...categorias.filter(c => todos.filter(j => j.categoria === c).length > 1), 'leves'];

const simples = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
/** As palavras de um texto, sem acento e no singular: "Dragões" e "dragão" viram a mesma. */
const separar = (t: string) => simples(t).split(/[^a-z0-9]+/).filter(Boolean).map(p => (p.length > 3 ? p.replace(/oes$/, 'ao').replace(/s$/, '') : p));
/** Palavras que não ajudam a achar nada. */
const VAZIAS = new Set(['de', 'do', 'da', 'dos', 'das', 'no', 'na', 'em', 'e', 'o', 'a', 'com', 'para', 'jogo', 'jogar']);
/** Uma letra a mais, a menos ou trocada, em palavra de cinco letras ou mais: "corida" acha "corrida". */
function quase(a: string, b: string) {
  if (a.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}
/** Todas as palavras escritas precisam aparecer, em qualquer ordem. O resumo e o erro de digitação só entram quando nada mais serviu. */
function buscar(jogos: JogoPronto[], busca: string) {
  const escritas = separar(busca), uteis = escritas.filter(p => !VAZIAS.has(p)), procura = uteis.length ? uteis : escritas;
  if (!procura.length) return jogos;
  const achar = (textos: (j: JogoPronto) => string, igual: (escrita: string, palavra: string) => boolean) => jogos.filter(j => { const l = separar(textos(j)); return procura.every(e => l.some(p => igual(e, p))); });
  const ficha = (j: JogoPronto) => [j.nome, j.categoria, j.genero, j.palavras, j.dificuldade].join(' '), comeca = (e: string, p: string) => p.startsWith(e);
  const certo = achar(ficha, comeca); if (certo.length) return certo;
  const noResumo = achar(j => `${ficha(j)} ${j.resumo}`, comeca); if (noResumo.length) return noResumo;
  return achar(ficha, quase);
}

/** O lugar de um jogo na lista: os favoritos na frente, o mais novo primeiro, e os outros na ordem de sempre. */
export const lugarDoFavorito = (favoritos: string[], id: string) => { const i = favoritos.lastIndexOf(id); return i < 0 ? favoritos.length : favoritos.length - 1 - i; };
/** O favorito vem primeiro, e o que não abre neste aparelho, por último: na tela e para quem usa teclado ou leitor. */
export function emOrdem(jogos: JogoPronto[], favoritos: string[], toque: boolean): JogoPronto[] {
  const peso = (j: JogoPronto) => (toque && !j.onde.celular ? 100 : 0) + lugarDoFavorito(favoritos, j.id);
  return [...jogos].sort((a, b) => peso(a) - peso(b));
}
/** O que o álbum mostra, com os favoritos primeiro. */
export function montarAlbum(todos: JogoPronto[], favoritos: string[], { tipo, busca }: Procura, toque = false, dia: number | null = null) {
  return emOrdem(buscar(todos.filter(j => tipo === null || (daCategoria(tipo) ? j.categoria === tipo : filtros[tipo].serve(j, dia, favoritos))), busca), favoritos, toque);
}
/** Para quem não achou nada: três fáceis e leves, que abrem em qualquer aparelho. */
export const sugestoes = (todos: JogoPronto[]) => todos.filter(j => j.dificuldade === 'fácil' && leve(j)).slice(0, 3);

/** A arte em dois tamanhos: o navegador baixa a grande (2560 px) só em tela grande ou muito nítida. */
export const tamanhosDaArte = (arte: string) => `${foto(arte)} 1600w, ${foto(`${arte}-grande`)} 2560w`;
