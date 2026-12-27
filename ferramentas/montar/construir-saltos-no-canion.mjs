// Monta o jogo Saltos no Cânion com o Vite.
//   node ferramentas/montar/construir-saltos-no-canion.mjs         -> public/jogar/saltos-no-canion/ (versao publicada)
//   node ferramentas/montar/construir-saltos-no-canion.mjs --dev   -> jogos/saltos-no-canion/teste/ (com atalhos de teste)
import { montarJogo } from './montar-jogo.mjs';

await montarJogo('saltos-no-canion');
