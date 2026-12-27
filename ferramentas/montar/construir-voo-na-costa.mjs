// Monta o jogo Voo na Costa com o Vite.
//   node ferramentas/montar/construir-voo-na-costa.mjs         -> public/jogar/voo-na-costa/ (versao publicada)
//   node ferramentas/montar/construir-voo-na-costa.mjs --dev   -> jogos/voo-na-costa/teste/ (com atalhos de teste)
import { montarJogo } from './montar-jogo.mjs';

// Baixa uns 11 MB: a barra mostra quanto ja veio.
await montarJogo('voo-na-costa', undefined, { certa: true });
