// Abre os campos gravados de Golfe das Capivaras no Node, para jogar as regras sem navegador.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Campo, partes } from '../../jogos/golfe-das-capivaras/src/campo.ts';
import { Partida, roteiro } from '../../jogos/golfe-das-capivaras/src/partida.ts';

const pasta = fileURLToPath(new URL('../../jogos/golfe-das-capivaras/assets/', import.meta.url)), abrir = f => new Uint8Array(gunzipSync(readFileSync(join(pasta, f)))), guardados = new Map();
export function campo(paisagem, n) { const k = `${paisagem}-${n}`; if (!guardados.has(k)) guardados.set(k, new Campo(abrir(k + '.campo'), partes(abrir(paisagem + '.arvores')).cab.especies)); return guardados.get(k); }
export function novaPartida(semente, dia = 0) { const r = roteiro(semente, dia); return new Partida(semente, r.buracos.map(b => campo(r.paisagem, b.n)), dia); }
export function jogar(p, mao = 0, sorte) { while (!p.acabou) { const { parte, erro } = p.piloto(mao, sorte); p.bater(parte, erro); if (p.cartao.length > p.buraco) p.proximo(); } return p; }
