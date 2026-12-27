// Monta o jogo Rasante na Montanha com o Vite.
//   node ferramentas/montar/construir-rasante-na-montanha.mjs         -> public/jogar/rasante-na-montanha/ (versao publicada)
//   node ferramentas/montar/construir-rasante-na-montanha.mjs --dev   -> jogos/rasante-na-montanha/teste/ (com atalhos de teste)
import { montarJogo } from './montar-jogo.mjs';

await montarJogo('rasante-na-montanha');
