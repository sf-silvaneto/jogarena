// Monta o jogo Axolote na Tinta com o Vite.
//   node ferramentas/montar/construir-axolote-na-tinta.mjs         -> public/jogar/axolote-na-tinta/ (versao publicada)
//   node ferramentas/montar/construir-axolote-na-tinta.mjs --dev   -> jogos/axolote-na-tinta/teste/ (com atalhos de teste)
import { montarJogo } from './montar-jogo.mjs';

await montarJogo('axolote-na-tinta');
