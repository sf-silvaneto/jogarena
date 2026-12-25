// Avisa quando o programa ou o estilo do site não chega. Fica fora do React, porque nessa hora ele pode não existir.
// Os textos e os links já vêm prontos na página e continuam funcionando; por isso é uma faixa, e não uma tela inteira.
(function () {
  var d = document, abriu = false, semEstilo = false, faixa = null;
  function mostrar(texto) {
    if (!d.body) { d.addEventListener('DOMContentLoaded', function () { if (!abriu || semEstilo) mostrar(texto); }); return; }
    if (!faixa) {
      var botao = d.createElement('button');
      faixa = d.createElement('div'); faixa.id = 'faltou'; faixa.setAttribute('role', 'alert');
      faixa.style.cssText = 'position:fixed;right:0;bottom:0;left:0;z-index:99;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px 16px;box-sizing:border-box;padding:12px 16px;background:#2b0f3a;color:#fff;font:400 16px/1.4 system-ui,sans-serif';
      faixa.appendChild(d.createElement('span'));
      botao.type = 'button'; botao.textContent = 'Tentar de novo'; botao.onclick = function () { location.reload(); };
      botao.style.cssText = 'min-height:44px;padding:0 20px;border:0;border-radius:10px;background:#ffc933;color:#2b0f3a;font:700 16px system-ui,sans-serif;cursor:pointer';
      faixa.appendChild(botao); d.body.appendChild(faixa);
    }
    faixa.firstChild.textContent = texto;
    // Sem o estilo, a página fica mais larga que a tela e o rodapé fixo sairia dela.
    if (semEstilo) { faixa.style.position = 'static'; faixa.style.justifyContent = 'flex-start'; d.body.insertBefore(faixa, d.body.firstChild); scrollTo(0, 0); }
  }
  var FALHOU = 'O site não carregou por completo, e alguns botões podem não funcionar.';
  addEventListener('error', function (e) {
    var a = e.target;
    if (a && a.tagName === 'LINK' && a.rel === 'stylesheet') { semEstilo = true; mostrar(FALHOU); }
    else if (!abriu && (a === window || (a && a.tagName === 'SCRIPT'))) mostrar(FALHOU);
  }, true);
  var espera = setTimeout(function () { if (!abriu) mostrar('O site está demorando para carregar. Alguns botões ainda podem não funcionar.'); }, 15000);
  addEventListener('jogarena-abriu', function () {
    abriu = true; clearTimeout(espera);
    if (faixa && !semEstilo) { faixa.parentNode.removeChild(faixa); faixa = null; }
  });
})();
