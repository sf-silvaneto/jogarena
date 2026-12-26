// Tutorial. O codigo e os textos vem de jogos/comum/tutorial.ts e jogos/tutoriais.json, postos aqui na montagem.
const TUTORIAL = (() => {
  const $ = id => document.getElementById(id), modo = () => [...(navigator.getGamepads ? navigator.getGamepads() : [])].some(p => p && p.connected) ? 'controle' : matchMedia('(hover:none) and (pointer:coarse)').matches ? 'toque' : 'teclado';
  const T = /*__TUTORIAL__*/null.criarTutorial('defenda-o-fogo', modo);
  for (const id of ['como-jogar', 'como-pausa']) $(id).addEventListener('click', () => T.abrir(() => $(id).focus({ preventScroll: true })));
  return T;
})();
