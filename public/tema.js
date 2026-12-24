// Roda antes de a página aparecer, para o tema certo não piscar. A troca fica em site/src/tema.ts.
(function () {
  var t = null, raiz = document.documentElement;
  try { t = localStorage.getItem('jogarena.tema'); } catch (e) { /* sem acesso ao armazenamento: segue o aparelho */ }
  if (t !== 'claro' && t !== 'escuro') t = matchMedia('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro';
  raiz.dataset.tema = t;
  var m = document.querySelector('meta[name="theme-color"]');
  if (m) m.content = t === 'escuro' ? '#1c0b28' : '#ffc933';
})();
