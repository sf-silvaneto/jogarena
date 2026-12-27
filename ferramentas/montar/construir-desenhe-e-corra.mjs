// Monta o jogo Desenhe e Corra com o Vite.
//   node ferramentas/montar/construir-desenhe-e-corra.mjs         -> public/jogar/desenhe-e-corra/ (versao publicada)
//   node ferramentas/montar/construir-desenhe-e-corra.mjs --dev   -> jogos/desenhe-e-corra/teste/ (com atalhos de teste)
import { montarJogo } from './montar-jogo.mjs';

await montarJogo('desenhe-e-corra');
