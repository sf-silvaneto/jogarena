// Monta o jogo Bike na Ladeira com o Vite.
//   node ferramentas/montar/construir-bike-na-ladeira.mjs         -> public/jogar/bike-na-ladeira/ (versao publicada)
//   node ferramentas/montar/construir-bike-na-ladeira.mjs --dev   -> jogos/bike-na-ladeira/teste/ (com atalhos de teste)
import { montarJogo } from './montar-jogo.mjs';

await montarJogo('bike-na-ladeira');
