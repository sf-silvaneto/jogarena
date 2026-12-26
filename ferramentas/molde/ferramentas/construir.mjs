// Monta o jogo Nome do Molde com o Vite.
//   node ferramentas/montar/construir-molde-id.mjs         -> public/jogar/molde-id/ (versao publicada)
//   node ferramentas/montar/construir-molde-id.mjs --dev   -> jogos/molde-id/teste/ (com atalhos de teste)
import { montarJogo } from './montar-jogo.mjs';

await montarJogo('molde-id');
