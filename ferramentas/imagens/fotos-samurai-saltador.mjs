// Refaz as imagens do jogo Samurai Saltador, tiradas do proprio jogo: as do carregamento e as do portal.
//   node ferramentas/montar/construir-samurai-saltador.mjs --dev && node ferramentas/imagens/fotos-samurai-saltador.mjs        (com um pedaco do nome no fim, refaz so essas)
// Escolha a cena que mostra o jogo no melhor momento. As cenas da pagina (960x640) entram na mesma lista.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { carregarRascunho } from '../rascunhos.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

await carregarRascunho('samurai-saltador');
const { nav, base, fechar } = await abrirTeste('samurai-saltador'), img = 'public/img', jogo = 'jogos/samurai-saltador';
// pasta, nome, largura, altura, segundos de jogo antes da foto
const fotos = [
  [jogo, 'carga.webp', 1600, 900, 12], [jogo, 'carga-celular.webp', 800, 1200, 12],
  [img, 'samurai-saltador-figurinha.webp', 1000, 750, 20], [img, 'samurai-saltador-arte.webp', 1600, 900, 20], [img, 'samurai-saltador-arte-grande.webp', 2560, 1440, 20], [img, 'samurai-saltador-arte-celular.webp', 1200, 1200, 20],
  [img, 'capa-samurai-saltador-link-2.jpg', 1200, 630, 20],
].filter(([, nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  await Promise.all(fotos.map(async ([pasta, nome, width, height, seg]) => {
    const p = await nav.newPage({ viewport: { width, height } }), onde = join(raiz, pasta, nome);
    await p.goto(base + '#manual&dia=1'); await p.locator('#jogar').click({ timeout: 60000 });
    await p.evaluate(s => { __jogo.robo(s); __jogo.desenhar(); document.querySelectorAll('#hud,#tela,#toque,#aviso-tempo').forEach(e => { e.style.visibility = 'hidden'; }); }, seg);
    if (nome.endsWith('.jpg')) { await escreverCapa(p, capaDe('samurai-saltador')); await p.screenshot({ path: onde, type: 'jpeg', quality: 84 }); }
    else {
      const png = (await p.screenshot()).toString('base64');
      const w = await p.evaluate(async b => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', .8).split(',')[1]; }, png);
      writeFileSync(onde, Buffer.from(w, 'base64'));
    }
    await p.close();
  }));
} finally { await fechar(); }
