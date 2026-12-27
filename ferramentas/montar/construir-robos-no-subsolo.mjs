// Monta o jogo Robôs no Subsolo com o Vite.
//   node ferramentas/montar/construir-robos-no-subsolo.mjs         -> public/jogar/robos-no-subsolo/ (versao publicada)
//   node ferramentas/montar/construir-robos-no-subsolo.mjs --dev   -> jogos/robos-no-subsolo/teste/ (com atalhos de teste)
import { montarJogo } from './montar-jogo.mjs';

// Baixa bastante coisa: a barra mostra quanto ja veio.
await montarJogo('robos-no-subsolo', undefined, { certa: true });
