// Monta o jogo Skate no Expediente com o Vite.
//   node ferramentas/montar/construir-skate-no-expediente.mjs         -> public/jogar/skate-no-expediente/ (versao publicada)
//   node ferramentas/montar/construir-skate-no-expediente.mjs --dev   -> jogos/skate-no-expediente/teste/ (com atalhos de teste)
import { montarJogo } from './montar-jogo.mjs';

await montarJogo('skate-no-expediente', undefined, {}, { alvo: 'es2022' });
