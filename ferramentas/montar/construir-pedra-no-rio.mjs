// Monta o jogo Pedra no Rio com o Vite.
//   node ferramentas/montar/construir-pedra-no-rio.mjs         -> public/jogar/pedra-no-rio/ (versao publicada)
//   node ferramentas/montar/construir-pedra-no-rio.mjs --dev   -> jogos/pedra-no-rio/teste/ (com atalhos de teste)
import { montarJogo } from './montar-jogo.mjs';

await montarJogo('pedra-no-rio');
