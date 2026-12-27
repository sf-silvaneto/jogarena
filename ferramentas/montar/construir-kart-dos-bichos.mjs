// Monta o jogo Kart dos Bichos com o Vite.
//   node ferramentas/montar/construir-kart-dos-bichos.mjs         -> public/jogar/kart-dos-bichos/ (versao publicada)
//   node ferramentas/montar/construir-kart-dos-bichos.mjs --dev   -> jogos/kart-dos-bichos/teste/ (com atalhos de teste)
import { montarJogo } from './montar-jogo.mjs';

await montarJogo('kart-dos-bichos');
