// Monta o jogo Cata-Certo com o Vite.
//   node ferramentas/montar/construir-cata-certo.mjs         -> public/jogar/cata-certo/ (versao publicada)
//   node ferramentas/montar/construir-cata-certo.mjs --dev   -> jogos/cata-certo/teste/ (com atalhos de teste)
import { montarJogo } from './montar-jogo.mjs';

await montarJogo('cata-certo');
