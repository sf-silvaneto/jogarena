// Monta o jogo Pingue-Pongue Relâmpago com o Vite.
//   node ferramentas/montar/construir-pingue-pongue-relampago.mjs         -> public/jogar/pingue-pongue-relampago/ (versao publicada)
//   node ferramentas/montar/construir-pingue-pongue-relampago.mjs --dev   -> jogos/pingue-pongue-relampago/teste/ (com atalhos de teste)
import { montarJogo } from './montar-jogo.mjs';

await montarJogo('pingue-pongue-relampago');
