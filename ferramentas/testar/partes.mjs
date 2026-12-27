// Os testes, divididos nas partes que o GitHub roda ao mesmo tempo, cada uma em um computador.
// Teste novo entra aqui: testar-fluxo.mjs reclama se algum ficar de fora. O de um jogo em construcao entra sozinho.
import { RASCUNHOS } from '../rascunhos.mjs';

export const RAPIDOS = ['api', 'progresso', 'fluxo', 'docs', 'originais', 'album', 'nitidez'];
export const PARTES = {
  'fogo-e-serra': [...RAPIDOS, 'defenda-o-fogo', 'drift-na-serra'],
  'lago-e-site': ['drift-no-lago', 'tutorial', 'site', 'molde', ...RASCUNHOS],
  'desenhe-1': ['desenhe-e-corra 0,1,2,3,4'],
  'desenhe-2': ['desenhe-e-corra 5,6,7,8,9'],
  samurai: ['samurai-saltador'],
  'temporal-1': ['resgate-no-temporal 1'],
  'temporal-2': ['resgate-no-temporal 2'],
};
