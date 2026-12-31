// Monta o jogo Rei Cansado com o Vite.
//   node ferramentas/montar/construir-rei-cansado.mjs         -> public/jogar/rei-cansado/ (versao publicada)
//   node ferramentas/montar/construir-rei-cansado.mjs --dev   -> jogos/rei-cansado/teste/ (com atalhos de teste)
import { montarJogo } from './montar-jogo.mjs';

await montarJogo('rei-cansado');
