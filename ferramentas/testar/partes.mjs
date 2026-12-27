// Os testes, divididos nas partes que o GitHub roda ao mesmo tempo, cada uma em um computador, e quais delas uma mudanca pede.
// Teste novo entra aqui: testar-fluxo.mjs reclama se algum ficar de fora. O de um jogo em construcao entra sozinho.
// Os numeros escolhem provas de um teste longo; "5+" quer dizer da 5 em diante, para uma prova nova nunca ficar de fora.
import { IDS } from '../../jogos/cadastro.ts';
import { RASCUNHOS } from '../rascunhos.mjs';

export const RAPIDOS = ['api', 'progresso', 'fluxo', 'docs', 'originais', 'album', 'nitidez'];
export const PARTES = {
  base: [...RAPIDOS, 'molde', ...RASCUNHOS],
  site: ['site'],
  'tutorial-1': ['tutorial 0,1,2,3,4,5,6'],
  'tutorial-2': ['tutorial 7,8'],
  'tutorial-3': ['tutorial 9+'],
  fogo: ['defenda-o-fogo'],
  serra: ['drift-na-serra'],
  lago: ['drift-no-lago'],
  'temporal-1': ['resgate-no-temporal 0,1,2,3'],
  'temporal-2': ['resgate-no-temporal 4,6,7'],
  'temporal-3': ['resgate-no-temporal 5,8+'],
  'desenhe-1': ['desenhe-e-corra 0,1,2,6'],
  'desenhe-2': ['desenhe-e-corra 3,4,7'],
  'desenhe-3': ['desenhe-e-corra 5,8+'],
  samurai: ['samurai-saltador'],
  voo: ['voo-na-costa'],
  axolote: ['axolote-na-tinta'],
  'bike-1': ['bike-na-ladeira 0,1,3,7'],
  'bike-2': ['bike-na-ladeira 2,4,5,6,8+'],
  'rasante-1': ['rasante-na-montanha 0,1,3,7'],
  'rasante-2': ['rasante-na-montanha 2,4,5,6,8+'],
  'neve-1': ['manobras-na-neve 0,1,3,7'],
  'neve-2': ['manobras-na-neve 2,4,5,6,8+'],
};
const TODAS = Object.keys(PARTES), doTeste = nome => TODAS.filter(k => PARTES[k].some(n => n.split(' ')[0] === nome));

// So escrita, imagens de divulgacao e scripts que nenhuma partida usa: basta a base, que roda sempre.
const SO_BASE = [/^docs\//, /^[^/]+\.md$/, /^LICENSE$/, /^\.githooks\//, /^\.github\/(?!workflows\/testes\.yml)/, /^ferramentas\/(imagens|molde)\//, /^ferramentas\/[a-z-]*(originais|fluxo|novo-jogo|falta|dia)\.mjs$/];
// O portal, o servidor e o que e publicado junto. Nenhum jogo importa daqui; testar-fluxo.mjs confere.
const SO_SITE = [/^site\//, /^servidor\//, /^functions\//, /^public\/(?!jogar\/)/, /^ferramentas\/montar\/construir-site\.mjs$/];

/** As partes que estes arquivos pedem. Arquivo que nenhuma regra conhece pede todas: na duvida, roda tudo. */
export function partesDe(arquivos) {
  const pede = new Set(['base']);
  for (const f of arquivos) {
    const jogo = IDS.find(id => f.startsWith(`jogos/${id}/`) || f.startsWith(`public/jogar/${id}/`) || f === `ferramentas/montar/construir-${id}.mjs`), teste = /^ferramentas\/testar\/testar-(.+)\.mjs$/.exec(f)?.[1];
    if (jogo) for (const p of [...doTeste(jogo), 'site', ...doTeste('tutorial')]) pede.add(p);
    else if (teste && doTeste(teste).length) for (const p of doTeste(teste)) pede.add(p);
    else if (SO_SITE.some(r => r.test(f))) pede.add('site');
    else if (!SO_BASE.some(r => r.test(f)) && !RASCUNHOS.some(id => f.startsWith(`jogos/${id}/`))) return TODAS;
  }
  return arquivos.length ? TODAS.filter(p => pede.has(p)) : TODAS;
}
