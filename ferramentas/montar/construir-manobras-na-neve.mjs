// Monta o jogo Manobras na Neve com o Vite.
//   node ferramentas/montar/construir-manobras-na-neve.mjs         -> public/jogar/manobras-na-neve/ (versao publicada)
//   node ferramentas/montar/construir-manobras-na-neve.mjs --dev   -> jogos/manobras-na-neve/teste/ (com atalhos de teste)
import { montarJogo } from './montar-jogo.mjs';

await montarJogo('manobras-na-neve');
