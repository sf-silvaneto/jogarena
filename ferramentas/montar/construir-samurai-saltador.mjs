// Monta o jogo Samurai Saltador com o Vite.
//   node ferramentas/montar/construir-samurai-saltador.mjs         -> public/jogar/samurai-saltador/ (versao publicada)
//   node ferramentas/montar/construir-samurai-saltador.mjs --dev   -> jogos/samurai-saltador/teste/ (com atalhos de teste)
import { montarJogo } from './montar-jogo.mjs';

await montarJogo('samurai-saltador');
