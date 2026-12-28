// Monta o jogo Monstro Guloso com o Vite.
//   node ferramentas/montar/construir-monstro-guloso.mjs         -> public/jogar/monstro-guloso/ (versao publicada)
//   node ferramentas/montar/construir-monstro-guloso.mjs --dev   -> jogos/monstro-guloso/teste/ (com atalhos de teste)
import { montarJogo } from './montar-jogo.mjs';

await montarJogo('monstro-guloso');
