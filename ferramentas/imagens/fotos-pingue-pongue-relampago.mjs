// Refaz as imagens do jogo Pingue-Pongue Relâmpago, tiradas do proprio jogo: as do carregamento e as do portal.
//   node ferramentas/montar/construir-pingue-pongue-relampago.mjs --dev && node ferramentas/imagens/fotos-pingue-pongue-relampago.mjs        (com um pedaco do nome no fim, refaz so essas)
// As cenas da pagina (960x640) entram na mesma lista.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { acabar } from './acabamento.mjs';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { abrirPingue, cenaDoPingue } from './lancar-pingue-pongue-relampago.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const { nav, base, fechar } = await abrirTeste('pingue-pongue-relampago'), img = 'public/img', jogo = 'jogos/pingue-pongue-relampago';
// pasta, nome, largura, altura, cena
const RALI = { tipo: 'rali', vez: 3, seg: .12 }, CORTADA = { tipo: 'cortada', vez: 2, seg: .07 };
const fotos = [
  [jogo, 'carga.webp', 1600, 900, RALI], [jogo, 'carga-celular.webp', 800, 1200, RALI],
  [img, 'pingue-pongue-relampago-figurinha.webp', 1000, 750, CORTADA], [img, 'pingue-pongue-relampago-arte.webp', 1600, 900, CORTADA], [img, 'pingue-pongue-relampago-arte-grande.webp', 2560, 1440, CORTADA], [img, 'pingue-pongue-relampago-arte-celular.webp', 1200, 1200, CORTADA],
  [img, 'pingue-pongue-relampago-saque.webp', 960, 640, { tipo: 'saque' }], [img, 'pingue-pongue-relampago-rali.webp', 960, 640, RALI], [img, 'pingue-pongue-relampago-cortada.webp', 960, 640, { ...CORTADA, camera: 'DYNAMIC' }],
  [img, 'capa-pingue-pongue-relampago-link-3.jpg', 1200, 630, CORTADA],
].filter(([, nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  const uma = async ([pasta, nome, width, height, cena]) => {
    const p = await nav.newPage({ viewport: { width, height } }), onde = join(raiz, pasta, nome);
    await abrirPingue(p, base); await p.evaluate(cenaDoPingue, cena);
    await p.evaluate(() => { document.querySelectorAll('#hud,#tela,#aviso-tempo').forEach(e => { e.style.visibility = 'hidden'; }); });
    if (nome.endsWith('.jpg')) { await escreverCapa(p, capaDe('pingue-pongue-relampago')); await p.screenshot({ path: onde, type: 'jpeg', quality: 84 }); }
    else writeFileSync(onde, await acabar(nav, (await p.screenshot()).toString('base64'), 'pingue-pongue-relampago', [width, height]));
    await p.close();
  };
  for (let i = 0; i < fotos.length; i += 3) await Promise.all(fotos.slice(i, i + 3).map(uma));
} finally { await fechar(); }
