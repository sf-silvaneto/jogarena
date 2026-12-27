// Monta o jogo Duelo de Dragões com o Vite.
//   node ferramentas/montar/construir-duelo-de-dragoes.mjs         -> public/jogar/duelo-de-dragoes/ (versao publicada)
//   node ferramentas/montar/construir-duelo-de-dragoes.mjs --dev   -> jogos/duelo-de-dragoes/teste/ (com atalhos de teste)
import { montarJogo } from './montar-jogo.mjs';

await montarJogo('duelo-de-dragoes', undefined, { certa: true });
