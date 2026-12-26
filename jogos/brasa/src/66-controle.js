// Controle nas telas de inicio, pausa e resultado. A leitura dos botoes fica em pollGamepad, em 72-ui.js.
const MENU = (() => {
  const $ = id => document.getElementById(id), ESPERA = .5;
  let aberta = null, desde = 0;
  const T = {};
  /** A tela que esta na frente do jogo, ou null. */
  T.tela = () => ['tutorial', 'tela', 'pausa'].map($).find(e => !e.hidden) || null;
  // Links que abrem outra aba ficam de fora: sem toque ou clique, o navegador bloqueia.
  const opcoes = el => [...el.querySelectorAll('button, a[href], #volume')].filter(e => e.target !== '_blank' && e.offsetParent !== null);
  const principal = lista => ['tt-ok', 'jogar', 'continuar', 'mais-tempo', 'encerrar', 'voltar'].map($).find(e => lista.includes(e)) || lista[0];
  /** passo: -1, 0 ou 1. Quem aperta botoes sem parar no fim da partida nao pula o resultado: a tela espera meio segundo. */
  T.usar = (el, dt, { passo, confirma, fecha }) => {
    if (el !== aberta) { aberta = el; desde = 0; }
    desde += dt; if (!passo && !confirma && !fecha) return;
    document.body.dataset.controle = '';
    if (desde < ESPERA) return;
    const lista = opcoes(el), i = lista.indexOf(document.activeElement);
    if (passo) { (i < 0 ? principal(lista) : lista[(i + passo + lista.length) % lista.length]).focus(); sfx('uiHover', CAM.x, CAM.z, .6); }
    else if (confirma) { const b = i < 0 ? principal(lista) : lista[i]; if (!b.disabled) b.click(); }
    else if (el.id === 'tutorial') TUTORIAL.fechar();
    else if (el.id === 'pausa' && lista.includes($('continuar'))) $('continuar').click();
  };
  /** Setas do teclado. */
  T.andar = (el, passo) => { const l = [...el.querySelectorAll('button, a[href], #volume, #rk-nome')].filter(e => e.offsetParent !== null), i = l.indexOf(document.activeElement); if (l.length < 2) return false; (i < 0 ? principal(l) : l[(i + passo + l.length) % l.length]).focus(); return true; };
  T.fechou = () => { aberta = null; };
  window.addEventListener('pointerdown', () => { delete document.body.dataset.controle; }, true);
  return T;
})();
