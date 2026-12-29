// Roda antes de a página aparecer, para o tema certo não piscar. A troca fica em site/src/tema.ts.
// Também completa o endereço do desafio para quem toca em "Jogar" antes de o resto da página chegar (data-dia, em site/src/hoje.ts).
(function () {
  var t = null;
  try { t = localStorage.getItem('jogarena.tema'); } catch (e) { /* sem acesso ao armazenamento: fica o escuro */ }
  if (t !== 'claro') t = 'escuro';
  document.documentElement.dataset.tema = t;
  try { if (localStorage.getItem('jogarena.calmo') === '1') document.documentElement.setAttribute('data-calmo', ''); } catch (e) { /* idem */ } // site/src/Conforto.tsx
  // O avatar da pessoa entra enquanto a página ainda está sendo lida, para o Caramelo não piscar antes dele (site/src/MeuAvatar.tsx).
  var raiz = document.documentElement, valor = '', nome = '', pronto = '';
  try { valor = localStorage.getItem('jogarena.avatar') || ''; nome = localStorage.getItem('jogarena.nome') || ''; pronto = localStorage.getItem('jogarena.avatar-pronto') || ''; } catch (e) { /* idem */ }
  var corte = pronto.indexOf('\n'), desenho = corte > 0 && pronto.slice(0, corte) === valor ? pronto.slice(corte + 1) : '';
  if (valor) {
    raiz.setAttribute('data-avatar', ''); // o estilo esconde o padrão enquanto o certo não chega
    if (desenho && window.MutationObserver) {
      var trocar = function () {
        [].forEach.call(document.querySelectorAll('.meu-avatar:not([data-valor])'), function (e) {
          if (document.readyState === 'loading' && !e.nextSibling && !e.parentNode.nextSibling) return; // ainda chegando
          e.innerHTML = desenho.replace(/ width="\d+" height="\d+"/, ' width="' + e.dataset.tamanho + '" height="' + e.dataset.tamanho + '"');
          e.setAttribute('data-valor', valor);
        });
      }, olho = new MutationObserver(trocar);
      olho.observe(raiz, { childList: true, subtree: true });
      document.addEventListener('DOMContentLoaded', function () { trocar(); olho.disconnect(); });
    }
  }
  // Em Meu progresso, o nome e as peças também são da pessoa: esperam escondidos, no máximo 5 segundos.
  if ((valor || nome) && location.pathname === '/progresso/') { raiz.setAttribute('data-espera', ''); setTimeout(function () { raiz.removeAttribute('data-espera'); }, 5000); }
  function hoje(e) {
    var a = e.target.closest && e.target.closest('a[data-dia]');
    if (a) a.hash = a.dataset.dia + '=' + Math.floor((Date.now() - 10800000) / 86400000) + '&direto=1'; // a conta de sementeDoDia
  }
  document.addEventListener('click', hoje, true);
  document.addEventListener('auxclick', hoje, true);
  var m = document.querySelector('meta[name="theme-color"]');
  if (m) m.content = t === 'claro' ? '#f1e8f7' : '#1c0b28';
})();
