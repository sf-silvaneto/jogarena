// Monta o Drift na Serra (TypeScript + three.js) com o Vite.
//   node ferramentas/montar/construir-drift-na-serra.mjs         -> public/jogar/drift-na-serra/ (versao publicada)
//   node ferramentas/montar/construir-drift-na-serra.mjs --dev   -> jogos/drift-na-serra/teste/ (com atalhos de teste)
import { montarJogo } from './montar-jogo.mjs';

await montarJogo('drift-na-serra');
