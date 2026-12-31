// Monta o jogo Golfe das Capivaras com o Vite.
//   node ferramentas/montar/construir-golfe-das-capivaras.mjs         -> public/jogar/golfe-das-capivaras/ (versao publicada)
//   node ferramentas/montar/construir-golfe-das-capivaras.mjs --dev   -> jogos/golfe-das-capivaras/teste/ (com atalhos de teste)
import { montarJogo } from './montar-jogo.mjs';

await montarJogo('golfe-das-capivaras');
