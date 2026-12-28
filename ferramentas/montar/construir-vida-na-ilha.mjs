// Monta o jogo Vida na Ilha com o Vite.
//   node ferramentas/montar/construir-vida-na-ilha.mjs         -> public/jogar/vida-na-ilha/ (versao publicada)
//   node ferramentas/montar/construir-vida-na-ilha.mjs --dev   -> jogos/vida-na-ilha/teste/ (com atalhos de teste)
import { montarJogo } from './montar-jogo.mjs';

await montarJogo('vida-na-ilha');
