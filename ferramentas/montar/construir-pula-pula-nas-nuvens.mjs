// Monta o jogo Pula-Pula nas Nuvens com o Vite.
//   node ferramentas/montar/construir-pula-pula-nas-nuvens.mjs         -> public/jogar/pula-pula-nas-nuvens/ (versao publicada)
//   node ferramentas/montar/construir-pula-pula-nas-nuvens.mjs --dev   -> jogos/pula-pula-nas-nuvens/teste/ (com atalhos de teste)
import { montarJogo } from './montar-jogo.mjs';

await montarJogo('pula-pula-nas-nuvens');
