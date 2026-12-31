// Refaz as imagens do jogo Pedra no Rio, tiradas do proprio jogo: as do carregamento e as do portal.
//   node ferramentas/montar/construir-pedra-no-rio.mjs --dev && node ferramentas/imagens/fotos-pedra-no-rio.mjs        (com um pedaco do nome no fim, refaz so essas)
// As cenas da pagina (960x640) entram na mesma lista.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { acabar } from './acabamento.mjs';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { abrirPedra, cenaDaPedra } from './lancar-pedra-no-rio.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const { nav, base, fechar } = await abrirTeste('pedra-no-rio'), img = 'public/img', jogo = 'jogos/pedra-no-rio';
const MIRA = { tipo: 'mira' }, SOLTA = { tipo: 'voo', seg: .5 };
// pasta, nome, largura, altura, cena
const fotos = [
  [jogo, 'carga.webp', 1600, 900, MIRA], [jogo, 'carga-celular.webp', 800, 1200, MIRA],
  [img, 'pedra-no-rio-figurinha.webp', 1000, 750, SOLTA], [img, 'pedra-no-rio-arte.webp', 1600, 900, SOLTA], [img, 'pedra-no-rio-arte-grande.webp', 2560, 1440, SOLTA], [img, 'pedra-no-rio-arte-celular.webp', 1200, 1200, SOLTA],
  [img, 'pedra-no-rio-mira.webp', 960, 640, MIRA], [img, 'pedra-no-rio-voo.webp', 960, 640, { tipo: 'voo', seg: 1.3 }], [img, 'pedra-no-rio-pedras.webp', 960, 640, { tipo: 'pedras' }],
  [img, 'capa-pedra-no-rio-link-3.jpg', 1200, 630, SOLTA],
].filter(([, nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  const uma = async ([pasta, nome, width, height, cena]) => {
    const p = await nav.newPage({ viewport: { width, height } }), onde = join(raiz, pasta, nome);
    await abrirPedra(p, base); await p.evaluate(cenaDaPedra, cena);
    // A colecao aparece inteira; nas outras, so o rio.
    await p.evaluate(tipo => { document.querySelectorAll(tipo === 'pedras' ? '#recado,#aviso-tempo' : '#hud,#tela,#aviso-tempo').forEach(e => { e.style.visibility = 'hidden'; }); }, cena.tipo);
    if (nome.endsWith('.jpg')) { await p.addStyleTag({ content: '#cena,#efeitos{transform:scaleX(-1)}' }); await escreverCapa(p, capaDe('pedra-no-rio')); await p.screenshot({ path: onde, type: 'jpeg', quality: 84 }); }
    else writeFileSync(onde, await acabar(nav, (await p.screenshot()).toString('base64'), 'pedra-no-rio', [width, height]));
    await p.close();
  };
  for (let i = 0; i < fotos.length; i += 3) await Promise.all(fotos.slice(i, i + 3).map(uma));
} finally { await fechar(); }
