// Como o dono deixou o site hoje (servidor/ajustes.ts): manutenção, jogos fora do ar, aviso e presentes. Roda em toda página, também na dos jogos.
// Usa primeiro o que já sabe, para nada piscar, e confere com o servidor. Sem internet ou sem servidor, o site segue aberto.
(function () {
  if (!/^http/.test(location.protocol)) return;
  var d = document, CHAVE = 'jogarena.site', UM_DIA = 86400000, tampa = null;
  var partes = location.pathname.split('/'), pasta = partes[1], jogo = (pasta === 'jogar' || pasta === 'jogos') && partes[2];
  // Estas continuam abertas: o painel, para desfazer, e as de falar com a gente e as regras.
  var livre = ['painel', 'contato', 'denuncias', 'privacidade', 'termos'].indexOf(pasta) >= 0;
  function ler(c) { try { return localStorage.getItem(c); } catch (e) { return null; } }
  function el(nome, texto, estilo) { var x = d.createElement(nome); if (texto) x.textContent = texto; x.style.cssText = estilo; return x; }
  function mostrar(titulo, texto, link, rotulo) {
    var raiz = d.getElementById('raiz');
    if (!raiz) return d.addEventListener('DOMContentLoaded', aplicarGuardado);
    if (tampa) tampa.parentNode.removeChild(tampa);
    raiz.style.display = 'none';
    tampa = el('main', '', 'display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;box-sizing:border-box;min-height:100vh;padding:32px 20px;text-align:center;color:#fff;background:#1c0b28');
    tampa.id = 'fora-do-ar';
    var img = el('img', '', 'width:180px;height:auto'), a = el('a', rotulo, 'display:inline-flex;align-items:center;min-height:48px;padding:0 24px;border-radius:12px;background:#ffc933;color:#2b0f3a;font-weight:700;text-decoration:none');
    img.src = '/img/caramelo.svg'; img.alt = ''; a.href = link;
    [img, el('h1', titulo, 'margin:0;font-size:2rem;line-height:1.15'), el('p', texto, 'max-width:32em;margin:0;font-size:1.125rem;line-height:1.5'), a].forEach(function (x) { tampa.appendChild(x); });
    d.body.appendChild(tampa);
  }
  function aplicar(s) {
    if (livre || ler('jogarena.passe') === '1') s = null;
    var fora = !!(s && jogo && s.fora && s.fora.indexOf(jogo) >= 0);
    // A página do jogo não é do site: sai dela, e a página de destino explica.
    if (pasta === 'jogar') { if (s && s.manutencao) location.replace('/'); else if (fora) location.replace('/jogos/' + jogo + '/'); return; }
    if (s && s.manutencao) mostrar('Já voltamos!', s.recado || 'A Jogarena está em manutenção. Suas cartas e recordes continuam guardados no seu aparelho.', '/contato/', 'Falar com a Jogarena');
    else if (fora) mostrar('Este jogo está fora do ar', 'Ele pode voltar outro dia. Seu recorde e suas cartas dele continuam guardados.', '/', 'Ver os outros jogos');
    else if (tampa) { tampa.parentNode.removeChild(tampa); tampa = null; d.getElementById('raiz').style.display = ''; }
  }
  // O que está guardado há mais de um dia não fecha nada: melhor abrir do que prender alguém em uma manutenção que acabou.
  function guardado() { try { var s = JSON.parse(ler(CHAVE)); return s && Date.now() - s.em < UM_DIA ? s : null; } catch (e) { return null; } }
  function aplicarGuardado() { aplicar(guardado()); }
  aplicarGuardado();
  if (!window.fetch) return;
  fetch('/api/site').then(function (r) { return r.ok ? r.json() : null; }).then(function (s) {
    if (!s) return;
    var antes = ler(CHAVE), novo = s.ligado && (s.fora.length || s.manutencao || s.aviso || s.presenteEm) ? { fora: s.fora, manutencao: s.manutencao, recado: s.recado, aviso: s.aviso, presenteEm: s.presenteEm, em: Date.now() } : null;
    try { if (novo) localStorage.setItem(CHAVE, JSON.stringify(novo)); else if (antes !== null) localStorage.removeItem(CHAVE); } catch (e) { /* sem guardar, vale só agora */ }
    aplicar(novo);
    if (novo || antes !== null) dispatchEvent(new Event('jogarena:guardado'));
  }).catch(function () { /* sem servidor: segue o que já sabia */ });
})();
