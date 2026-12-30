// Monta o jogo Basquete no Terraço com o Vite.
//   node ferramentas/montar/construir-basquete-no-terraco.mjs         -> public/jogar/basquete-no-terraco/ (versao publicada)
//   node ferramentas/montar/construir-basquete-no-terraco.mjs --dev   -> jogos/basquete-no-terraco/teste/ (com atalhos de teste)
import { montarJogo } from './montar-jogo.mjs';

await montarJogo('basquete-no-terraco');
