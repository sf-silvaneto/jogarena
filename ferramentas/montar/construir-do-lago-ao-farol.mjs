// Monta o jogo Do Lago ao Farol com o Vite.
//   node ferramentas/montar/construir-do-lago-ao-farol.mjs         -> public/jogar/do-lago-ao-farol/ (versao publicada)
//   node ferramentas/montar/construir-do-lago-ao-farol.mjs --dev   -> jogos/do-lago-ao-farol/teste/ (com atalhos de teste)
import { montarJogo } from './montar-jogo.mjs';

// Baixa bastante coisa: a barra mostra quanto ja veio.
await montarJogo('do-lago-ao-farol', undefined, { certa: true });
