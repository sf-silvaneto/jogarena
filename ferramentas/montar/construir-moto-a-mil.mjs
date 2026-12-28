// Monta o jogo Moto a Mil com o Vite.
//   node ferramentas/montar/construir-moto-a-mil.mjs         -> public/jogar/moto-a-mil/ (versao publicada)
//   node ferramentas/montar/construir-moto-a-mil.mjs --dev   -> jogos/moto-a-mil/teste/ (com atalhos de teste)
import { montarJogo } from './montar-jogo.mjs';

// Baixa bastante coisa: a barra mostra quanto ja veio.
await montarJogo('moto-a-mil', undefined, { certa: true });
