// Monta o jogo Sapo Estagiário com o Vite.
//   node ferramentas/montar/construir-sapo-estagiario.mjs         -> public/jogar/sapo-estagiario/ (versao publicada)
//   node ferramentas/montar/construir-sapo-estagiario.mjs --dev   -> jogos/sapo-estagiario/teste/ (com atalhos de teste)
import { montarJogo } from './montar-jogo.mjs';

await montarJogo('sapo-estagiario');
