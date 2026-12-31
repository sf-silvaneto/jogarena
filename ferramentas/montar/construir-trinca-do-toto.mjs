// Monta o jogo Trinca do Totó com o Vite.
//   node ferramentas/montar/construir-trinca-do-toto.mjs         -> public/jogar/trinca-do-toto/ (versao publicada)
//   node ferramentas/montar/construir-trinca-do-toto.mjs --dev   -> jogos/trinca-do-toto/teste/ (com atalhos de teste)
import { montarJogo } from './montar-jogo.mjs';

await montarJogo('trinca-do-toto');
