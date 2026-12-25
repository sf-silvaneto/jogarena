// Aviso para quando o programa do jogo nao chega: internet que caiu, arquivo trocado por uma publicacao nova ou bloqueio.
// Vai dentro da pagina, porque nessa hora nenhum arquivo do jogo pode ajudar. O jogo marca data-abriu ao comecar a rodar.
const codigo = `(function () {
  var d = document, raiz = d.documentElement, caixa;
  function avisar(titulo, texto) {
    if (raiz.hasAttribute('data-abriu')) return;
    if (!caixa) {
      caixa = d.createElement('section'); caixa.id = 'sem-abrir'; caixa.setAttribute('role', 'alert');
      caixa.style.cssText = 'position:fixed;top:0;right:0;bottom:0;left:0;z-index:99;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;box-sizing:border-box;text-align:center;background:#1c1226;color:#fff;font:400 18px/1.45 system-ui,sans-serif';
      caixa.innerHTML = '<h2 style="margin:0;font-size:26px;line-height:1.2"></h2><p style="margin:12px 0 20px;max-width:24em"></p><button type="button" style="min-height:48px;padding:0 26px;border:0;border-radius:12px;background:#ffc933;color:#241433;font:700 18px system-ui,sans-serif;cursor:pointer">Tentar de novo</button><a href="/" style="display:inline-flex;align-items:center;min-height:48px;margin-top:8px;color:#fff">Voltar à Jogarena</a>';
      caixa.querySelector('button').onclick = function () { location.reload(); };
      d.body.appendChild(caixa);
      var espera = setInterval(function () { if (raiz.hasAttribute('data-abriu')) { clearInterval(espera); caixa.remove(); } }, 300);
    }
    caixa.querySelector('h2').textContent = titulo; caixa.querySelector('p').textContent = texto;
  }
  addEventListener('error', function (e) { if (e.target === window || (e.target && e.target.tagName === 'SCRIPT')) avisar('O jogo não abriu', 'Confira a internet e tente de novo.'); }, true);
  setTimeout(function () { avisar('Está demorando para abrir', 'A internet pode estar lenta. Espere mais um pouco ou tente de novo.'); }, 20000);
})();`;
export const avisoDeCarga = {
  name: 'aviso-de-carga',
  transformIndexHtml: { order: 'pre', handler(html) {
    if (!html.includes('<script type="module"')) throw new Error('aviso-de-carga: a pagina nao tem o script do jogo');
    return html.replace('<script type="module"', `<script>${codigo}</script>\n<script type="module"`);
  } },
};
