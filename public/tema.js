// Roda antes de a página aparecer, para o tema certo não piscar. A troca fica em site/src/tema.ts.
// Também marca o último jogo aberto, para a página inicial guardar o lugar do "Jogar de novo" (site/src/Album.tsx).
// E completa o endereço do desafio para quem toca em "Jogar" antes de o resto da página chegar (data-dia, em site/src/hoje.ts).
(function () {
  var t = null, u = null, raiz = document.documentElement;
  try { t = localStorage.getItem('jogarena.tema'); u = localStorage.getItem('jogarena.ultimo'); } catch (e) { /* sem acesso ao armazenamento: segue o aparelho */ }
  if (t !== 'claro' && t !== 'escuro') t = matchMedia('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro';
  raiz.dataset.tema = t;
  if (u) raiz.dataset.ultimo = u;
  function hoje(e) {
    var a = e.target.closest && e.target.closest('a[data-dia]');
    if (a) a.hash = a.dataset.dia + '=' + Math.floor((Date.now() - 10800000) / 86400000) + '&direto=1'; // a conta de sementeDoDia
  }
  document.addEventListener('click', hoje, true);
  document.addEventListener('auxclick', hoje, true);
  var m = document.querySelector('meta[name="theme-color"]');
  if (m) m.content = t === 'escuro' ? '#1c0b28' : '#ffc933';
})();
