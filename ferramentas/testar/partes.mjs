// Os testes, divididos nas partes que o GitHub roda ao mesmo tempo, cada uma em um computador, e quais delas uma mudanca pede.
// Teste novo entra aqui: testar-fluxo.mjs reclama se algum ficar de fora. O de um jogo em construcao entra sozinho.
// Os numeros escolhem provas de um teste longo; "5+" quer dizer da 5 em diante, para uma prova nova nunca ficar de fora.
import { IDS } from '../../jogos/cadastro.ts';
import { RASCUNHOS } from '../rascunhos.mjs';
import { escolhe } from './provas.mjs';

export const RAPIDOS = ['api', 'progresso', 'fluxo', 'docs', 'originais', 'album', 'nitidez'];
// A ordem das provas do tutorial, uma por jogo. Jogo novo entra no fim, para nao trocar o numero dos outros.
export const TUTORIAIS = ['defenda-o-fogo', 'drift-na-serra', 'resgate-no-temporal', 'desenhe-e-corra', 'samurai-saltador', 'voo-na-costa', 'axolote-na-tinta', 'bike-na-ladeira', 'rasante-na-montanha', 'manobras-na-neve', 'kart-dos-bichos', 'rali-na-chuva', 'robos-no-subsolo', 'do-lago-ao-farol', 'saltos-no-canion', 'duelo-de-dragoes', 'vida-na-ilha', 'pesca-em-alto-mar', 'moto-a-mil', 'drift-no-lago', 'monstro-guloso', 'sinuca-do-caramelo', 'basquete-no-terraco', 'golfe-das-capivaras', 'trinca-do-toto', 'pula-pula-nas-nuvens', 'skate-no-expediente', 'pedra-no-rio', 'pingue-pongue-relampago', 'sapo-estagiario', 'cata-certo', 'xadrez-de-caderno', 'rei-cansado'];
/** Os jogos publicados que testar-site.mjs abre. Os outros abrem em testar-publicados.mjs, um por prova, na ordem do cadastro. */
export const NO_SITE = ['defenda-o-fogo', 'drift-na-serra', 'drift-no-lago', 'resgate-no-temporal'];
const PUBLICADOS = IDS.filter(id => !NO_SITE.includes(id));
export const PARTES = {
  base: [...RAPIDOS, 'molde', ...RASCUNHOS],
  site: ['site', 'painel', 'controle'],
  'publicados-1': ['publicados 0,1,2,3,4,5'],
  'publicados-2': ['publicados 6,7,8,9,10'],
  'publicados-3': ['publicados 11+'],
  'tutorial-1': ['tutorial 0,1,2,3,4,5,6'],
  'tutorial-2': ['tutorial 7,8'],
  'tutorial-3': ['tutorial 9,10,11'],
  'tutorial-4': ['tutorial 12,13'],
  'tutorial-5': ['tutorial 14,15,16,17'],
  'tutorial-6': ['tutorial 18+'],
  // Um jogo, uma parte: todas as provas dele juntas. So um jogo pesado, que passe de uns 12 minutos no GitHub sem placa de video, vira duas partes (ex.: 'moto-a-mil 0,1,7' e 'moto-a-mil 2,4,5,6,8+'). Cada parte tem ate 25 minutos no GitHub.
  fogo: ['defenda-o-fogo'],
  serra: ['drift-na-serra'],
  lago: ['drift-no-lago'],
  temporal: ['resgate-no-temporal'],
  desenhe: ['desenhe-e-corra'],
  samurai: ['samurai-saltador'],
  voo: ['voo-na-costa'],
  axolote: ['axolote-na-tinta'],
  bike: ['bike-na-ladeira'],
  rasante: ['rasante-na-montanha'],
  neve: ['manobras-na-neve'],
  kart: ['kart-dos-bichos'],
  rali: ['rali-na-chuva'],
  robos: ['robos-no-subsolo'],
  farol: ['do-lago-ao-farol'],
  canion: ['saltos-no-canion'],
  duelo: ['duelo-de-dragoes'],
  ilha: ['vida-na-ilha'],
  mar: ['pesca-em-alto-mar'],
  moto: ['moto-a-mil'],
  guloso: ['monstro-guloso'],
  sinuca: ['sinuca-do-caramelo'],
  basquete: ['basquete-no-terraco'],
  golfe: ['golfe-das-capivaras'],
  trinca: ['trinca-do-toto'],
  pula: ['pula-pula-nas-nuvens'],
  skate: ['skate-no-expediente'],
  pedra: ['pedra-no-rio'],
  pingue: ['pingue-pongue-relampago'],
  sapo: ['sapo-estagiario'],
  cata: ['cata-certo'],
  xadrez: ['xadrez-de-caderno'],
  rei: ['rei-cansado'],
};
const TODAS = Object.keys(PARTES), doTeste = nome => TODAS.filter(k => PARTES[k].some(n => n.split(' ')[0] === nome));

// So escrita, imagens de divulgacao e scripts que nenhuma partida usa: basta a base, que roda sempre.
const SO_BASE = [/^docs\//, /^[^/]+\.md$/, /^LICENSE$/, /^\.githooks\//, /^\.github\/(?!workflows\/testes\.yml)/, /^ferramentas\/(imagens|molde)\//, /^ferramentas\/[a-z-]*(originais|fluxo|novo-jogo|falta|dia)\.mjs$/, /^ferramentas\/testar\/partes\.mjs$/, /^ferramentas\/testar\/testar\.mjs$/];
// O portal, o servidor e o que e publicado junto. Nenhum jogo importa daqui; testar-fluxo.mjs confere.
const SO_SITE = [/^site\//, /^servidor\//, /^functions\//, /^public\/(?!jogar\/)/, /^ferramentas\/montar\/construir-site\.mjs$/];

// Onde um jogo novo so acrescenta o nome, as cartas e os textos dele. Os outros jogos nao mudam: basta o site e o Defenda o Fogo, que guarda uma copia da lista.
const LISTAS = ['jogos/cadastro.ts', 'jogos/tutoriais.json', 'jogos/comum/album.ts', 'jogos/comum/avatar.ts', 'jogos/comum/conforto.ts', 'jogos/comum/missoes.ts', 'package.json', 'public/jogar/defenda-o-fogo/index.html', 'ferramentas/testar/partes.mjs', 'ferramentas/testar/testar.mjs', 'ferramentas/testar/testar-tutorial.mjs'];
const comProva = (teste, i) => i < 0 ? [] : doTeste(teste).filter(k => PARTES[k].some(n => escolhe(n.split(' ')[1], i)));
/** O tutorial e a versao publicada de um jogo. */
const doJogo = id => [...comProva('tutorial', TUTORIAIS.indexOf(id)), ...comProva('publicados', PUBLICADOS.indexOf(id))];

/** Os jogos que entram no site nesta mudanca, pela saida de "git diff --name-status": a pasta e nova, ou o rascunho deixou de ser rascunho. */
export const jogosNovos = linhas => IDS.filter(id => linhas.some(l => l === `A\tjogos/${id}/index.html` || l === `D\tjogos/${id}/rascunho.ts`));

/** As partes que estes arquivos pedem. Arquivo que nenhuma regra conhece pede todas: na duvida, roda tudo. */
export function partesDe(arquivos, novos = []) {
  const pede = new Set(['base']);
  for (const f of arquivos) {
    const jogo = IDS.find(id => f.startsWith(`jogos/${id}/`) || f.startsWith(`public/jogar/${id}/`) || f === `ferramentas/montar/construir-${id}.mjs`), teste = /^ferramentas\/testar\/testar-(.+)\.mjs$/.exec(f)?.[1];
    if (novos.length && LISTAS.includes(f)) for (const p of ['site', 'fogo']) pede.add(p);
    else if (jogo) for (const p of [...doTeste(jogo), 'site', ...doJogo(jogo)]) pede.add(p);
    else if (teste && doTeste(teste).length) for (const p of doTeste(teste)) pede.add(p);
    else if (SO_SITE.some(r => r.test(f))) pede.add('site');
    else if (!SO_BASE.some(r => r.test(f)) && !RASCUNHOS.some(id => f.startsWith(`jogos/${id}/`))) return TODAS;
  }
  return arquivos.length ? TODAS.filter(p => pede.has(p)) : TODAS;
}
