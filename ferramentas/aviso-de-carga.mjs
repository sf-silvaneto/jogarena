// Aviso para quando o programa do jogo nao chega: internet que caiu, arquivo trocado por uma publicacao nova ou bloqueio.
// Vai dentro da pagina, porque nessa hora nenhum arquivo do jogo pode ajudar. O jogo marca data-abriu ao comecar a rodar.
const codigo = `(function () {
  var d = document, raiz = d.documentElement, caixa;
  function avisar(titulo, texto) {
    if (raiz.hasAttribute('data-abriu')) return;
    if (!caixa) {
      caixa = d.createElement('section'); caixa.id = 'sem-abrir'; caixa.setAttribute('role', 'alert');
      caixa.style.cssText = 'position:fixed;top:0;right:0;bottom:0;left:0;z-index:99;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;padding:24px max(24px,min(64px,6vw));box-sizing:border-box;overflow-y:auto;text-align:left;background:var(--pausa,#1c1226);color:#fff;font:500 17px/1.4 Rubik,system-ui,sans-serif';
      caixa.innerHTML = '<h2 style="margin:0;max-width:11em;color:#fff;font:800 34px/1.05 Rubik,system-ui,sans-serif"></h2><p style="margin:10px 0 18px;max-width:24em"></p><button type="button" style="width:min(100%,380px);min-height:50px;padding:0 20px;border:0;border-radius:12px;background:#ffc933;color:#1c0b28;font:650 21px/1.2 Rubik,system-ui,sans-serif;text-align:left;cursor:pointer">Tentar de novo</button><a href="/" style="display:flex;align-items:center;box-sizing:border-box;width:min(100%,380px);min-height:50px;margin-top:2px;padding:0 20px;color:#fff;font:650 21px/1.2 Rubik,system-ui,sans-serif;text-decoration:none">Voltar à Jogarena</a>';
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
