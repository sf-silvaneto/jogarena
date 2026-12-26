// Monta o Resgate no Temporal (TypeScript + three.js) com o Vite.
//   node ferramentas/montar/construir-resgate-no-temporal.mjs         -> public/jogar/resgate-no-temporal/ (versao publicada)
//   node ferramentas/montar/construir-resgate-no-temporal.mjs --dev   -> jogos/resgate-no-temporal/teste/ (com atalhos de teste)
import { montarJogo } from './montar-jogo.mjs';

await montarJogo('resgate-no-temporal');
