// Resumo e tutorial. Abre sozinho so na primeira vez. Os textos vem de jogos/tutoriais.json, postos aqui na montagem.
const TUTORIAL = (() => {
  const dados = /*__TUTORIAL__*/null, $ = id => document.getElementById(id), T = {};
  let depois = null, visto = false;
  const criar = (tag, texto) => Object.assign(document.createElement(tag), { textContent: texto });
  const modo = () => [...(navigator.getGamepads ? navigator.getGamepads() : [])].some(p => p && p.connected) ? 'controle' : matchMedia('(hover:none) and (pointer:coarse)').matches ? 'toque' : 'teclado';
  T.visto = () => visto;
  T.fechar = () => {
    if ($('tutorial').hidden) return;
    $('tutorial').hidden = true; visto = true; try { localStorage.setItem('brasa.tutorial', '1'); } catch (e) {}
    const f = depois; depois = null; if (f) f();
  };
  T.abrir = (botao, aoFechar) => {
    depois = aoFechar; $('tt-ok').textContent = botao;
    $('tt-comandos').replaceChildren(...dados.comandos[modo()].map(([t, a]) => { const d = document.createElement('div'); d.append(criar('dt', t), criar('dd', a)); return d; }));
    $('tutorial').hidden = false; $('tutorial').scrollTop = 0; $('tt-ok').focus({ preventScroll: true });
  };
  T.init = () => {
    try { visto = localStorage.getItem('brasa.tutorial') === '1'; } catch (e) {}
    $('tt-resumo').textContent = dados.resumo;
    $('tt-passos').replaceChildren(...dados.passos.map(([t, x]) => { const li = document.createElement('li'); li.append(criar('strong', t), ' ', criar('span', x)); return li; }));
    $('tt-ok').addEventListener('click', T.fechar);
    $('tutorial').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); T.fechar(); } });
    $('como-jogar').addEventListener('click', () => T.abrir('Voltar', () => $('como-jogar').focus({ preventScroll: true })));
    $('como-pausa').addEventListener('click', () => T.abrir('Voltar', () => $('como-pausa').focus({ preventScroll: true })));
  };
  return T;
})();
