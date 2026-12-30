// O computador escolhe a tacada aqui, fora da tela: em celular simples a conta leva segundos.
import { Core, type Mesa, type Nivel } from './mesa/nucleo.js';
import { escolher } from './partida.ts';

onmessage = (e: MessageEvent<{ id: number; mesa: Mesa; nivel: Nivel }>) => {
  const { id, mesa, nivel } = e.data;
  postMessage({ id, ...escolher(Core.clone(mesa), nivel) });
};
