// Roda antes de a página aparecer, para o tema certo não piscar. A troca fica em site/src/tema.ts.
// Também completa o endereço do desafio para quem toca em "Jogar" antes de o resto da página chegar (data-dia, em site/src/hoje.ts).
(function () {
  var t = null;
  try { t = localStorage.getItem('jogarena.tema'); } catch (e) { /* sem acesso ao armazenamento: fica o escuro */ }
  if (t !== 'claro') t = 'escuro';
  document.documentElement.dataset.tema = t;
  try { if (localStorage.getItem('jogarena.calmo') === '1') document.documentElement.setAttribute('data-calmo', ''); } catch (e) { /* idem */ } // site/src/Conforto.tsx
  function hoje(e) {
    var a = e.target.closest && e.target.closest('a[data-dia]');
    if (a) a.hash = a.dataset.dia + '=' + Math.floor((Date.now() - 10800000) / 86400000) + '&direto=1'; // a conta de sementeDoDia
  }
  document.addEventListener('click', hoje, true);
  document.addEventListener('auxclick', hoje, true);
  var m = document.querySelector('meta[name="theme-color"]');
  if (m) m.content = t === 'claro' ? '#ffc933' : '#1c0b28';
})();
