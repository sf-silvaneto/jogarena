// Prepara de uma vez, antes do primeiro quadro, os programas de imagem que ele vai usar.
// Sem isto, o quadro pede um programa, espera a placa montar, e so entao pede o seguinte. Pedidos juntos, ela monta varios ao mesmo tempo.
interface Desenhista { render(cena: any, camera: any): void; compile(cena: any, camera: any, alvo?: any): unknown; info: { programs: unknown[] | null } }

/** O mesmo passeio pela cena, so pelo que aparece para esta camera: o resto nao entra no primeiro quadro. */
const soOQueAparece = (cena: any, camera: any) => ({ traverse(f: (o: any) => void) { cena.traverseVisible((o: any) => { if (o.layers.test(camera.layers)) f(o); }); }, traverseVisible() {} });

/**
 * Faz o quadro sem pintar: cada etapa so pede os programas dela, na mesma ordem e para o mesmo destino. Depois espera todos ficarem prontos.
 * `quadro` nao pode andar a partida: ele e chamado de novo, de verdade, logo em seguida. Um erro aqui nao impede o jogo de abrir.
 */
export async function adiantar(renderer: Desenhista, quadro: () => void, limite = 20000) {
  const pintar = renderer.render; let dentro = false;
  renderer.render = (cena, camera) => {
    // Ao preparar um material, o three.js pode pintar o reflexo do ceu que ele usa: isso e pintado de verdade.
    if (dentro) return pintar.call(renderer, cena, camera);
    dentro = true; try { renderer.compile(soOQueAparece(cena, camera), camera, cena); } finally { dentro = false; }
  };
  try { quadro(); } catch (erro) { console.warn('Preparo da imagem', erro); } finally { renderer.render = pintar; }
  const fim = performance.now() + limite;
  while (performance.now() < fim && !(renderer.info.programs ?? []).every(p => (p as { isReady(): boolean }).isReady())) await new Promise(r => setTimeout(r, 8));
}
