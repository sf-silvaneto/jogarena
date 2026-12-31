// Monta o jogo Xadrez de Caderno com o Vite.
//   node ferramentas/montar/construir-xadrez-de-caderno.mjs         -> public/jogar/xadrez-de-caderno/ (versao publicada)
//   node ferramentas/montar/construir-xadrez-de-caderno.mjs --dev   -> jogos/xadrez-de-caderno/teste/ (com atalhos de teste)
import { montarJogo } from './montar-jogo.mjs';

await montarJogo('xadrez-de-caderno');
