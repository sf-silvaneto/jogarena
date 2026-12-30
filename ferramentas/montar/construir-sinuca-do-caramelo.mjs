// Monta o jogo Sinuca do Caramelo com o Vite.
//   node ferramentas/montar/construir-sinuca-do-caramelo.mjs         -> public/jogar/sinuca-do-caramelo/ (versao publicada)
//   node ferramentas/montar/construir-sinuca-do-caramelo.mjs --dev   -> jogos/sinuca-do-caramelo/teste/ (com atalhos de teste)
import { montarJogo } from './montar-jogo.mjs';

await montarJogo('sinuca-do-caramelo');
