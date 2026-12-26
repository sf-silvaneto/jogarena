import { IDS } from '../../jogos/cadastro.ts';
import { RASCUNHOS } from '../rascunhos.mjs';

/**
 * No GitHub, sem placa de video, o Chrome as vezes nao entrega a foto, sem nada errado na pagina.
 * Tenta de novo so nesse erro; qualquer outro, ou a terceira falha seguida, derruba o teste.
 */
export async function comNovaTentativa(tirar, esperar = 1000, onde = '') {
  for (let vez = 1; ; vez++) {
    try { return await tirar(); }
    catch (e) {
      if (vez === 3 || !String(e.message).includes('Unable to capture screenshot')) throw e;
      console.log(`--  o Chrome nao entregou a foto; tentando de novo (${vez})${onde && ' em ' + onde}`);
      await new Promise(ok => setTimeout(ok, esperar));
    }
  }
}

/** Ate tres fotos por vez: o teste do site abre dezenas de paginas juntas, e pedir todas as fotos ao mesmo tempo e o que faz o Chrome falhar. */
const filas = [0, 1, 2].map(() => Promise.resolve()); let proxima = 0;
const naFila = tirar => { const i = proxima++ % filas.length, vez = filas[i].then(tirar); filas[i] = vez.catch(() => {}); return vez; };

// Faz o navegador de teste se comportar como o de quem ja viu o tutorial. Para testar a primeira vez, abra o contexto com { primeiraVez: true }.
export function comTutorialVisto(nav) {
  const novo = nav.newContext.bind(nav);
  nav.newContext = async ({ primeiraVez, ...opcoes } = {}) => {
    const c = await novo(opcoes);
    if (!primeiraVez) await c.addInitScript(ids => { try { for (const j of ids) localStorage.setItem(j + '.tutorial', '1'); } catch { /* pagina em branco */ } }, [...IDS, ...RASCUNHOS]);
    c.on('page', p => { const foto = p.screenshot.bind(p); p.screenshot = o => naFila(() => comNovaTentativa(() => foto(o), 1000, `${p.url()} ${Object.values(p.viewportSize() ?? {}).join('x')}`)); });
    return c;
  };
  nav.newPage = async opcoes => (await nav.newContext(opcoes)).newPage();
  return nav;
}
