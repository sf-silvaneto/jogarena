// Monta o jogo Rali na Chuva com o Vite.
//   node ferramentas/montar/construir-rali-na-chuva.mjs         -> public/jogar/rali-na-chuva/ (versao publicada)
//   node ferramentas/montar/construir-rali-na-chuva.mjs --dev   -> jogos/rali-na-chuva/teste/ (com atalhos de teste)
import { montarJogo } from './montar-jogo.mjs';

await montarJogo('rali-na-chuva');
