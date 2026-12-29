// Tempo jogado no dia e limite opcional, escolhido em /tempo/. Fica so no aparelho.
// As chaves e a conta do dia tambem existem em site/src/tempo.ts e jogos/comum/tempo.ts. Mude nos tres.
const TEMPO = (() => {
  const $ = id => document.getElementById(id), EXTRA = 5;
  let marca = 9, soma = 0, aviso = false, certeza = '', memoria = '';
  const ler = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  const T = {};
  // jogarena.tempo = dia:segundos:minutos a mais que a pessoa pediu hoje
  const hoje = () => { const [d, s, x] = (ler('jogarena.tempo') || memoria).split(':').map(Number); return d === sementeDoDia() ? { s: s > 0 ? s : 0, x: x > 0 ? x : 0 } : { s: 0, x: 0 }; };
  function gravar(s, x) { memoria = sementeDoDia() + ':' + Math.round(s) + ':' + x; try { localStorage.setItem('jogarena.tempo', memoria); } catch (e) {} }
  const limite = () => { const m = Math.floor(+ler('jogarena.limite')); return m > 0 && m <= 1440 ? m : 0; };
  function guardar() { if (soma < 1) return; const h = hoje(); gravar(h.s + soma, h.x); soma = 0; }
  const acabou = () => { const m = limite(), h = hoje(); return m > 0 && h.s + soma >= (m + h.x) * 60; };
  // Uma vez a 5 minutos e outra a 1 minuto do fim. Com limite de 5, so a de 1 minuto. A mesma conta e o mesmo recado de jogos/comum/tempo.ts e jogos/comum/aviso-de-tempo.ts.
  function avisarPerto() {
    const m = limite(); if (!m) return;
    const h = hoje(), resta = (m + h.x) * 60 - h.s - soma, agora = resta <= 0 ? 0 : resta <= 60 ? 1 : resta <= 300 && m + h.x > 5 ? 5 : 9, novo = agora < marca; marca = agora;
    if (!novo || !agora) return;
    const e = $('aviso-tempo'); e.textContent = agora === 1 ? 'Falta 1 minuto para o limite de hoje' : 'Faltam ' + Math.ceil(resta / 60) + ' minutos para o limite de hoje';
    e.hidden = false; clearTimeout(e.relogio); e.relogio = setTimeout(() => { e.hidden = true; }, 6000);
  }
  const frase = () => { const m = Math.floor((hoje().s + soma) / 60); return m < 1 ? 'Hoje você jogou menos de 1 minuto.' : 'Hoje você jogou ' + (m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' e ' + m % 60 + ' min' : '') : m + (m === 1 ? ' minuto.' : ' minutos.')) + (m >= 60 ? '.' : ''); };
  function mostrar() { $('pausa-tempo').textContent = frase(); $('continuar').hidden = aviso; $('esgotou').hidden = !aviso; $('mais-tempo').hidden = !aviso || hoje().x > 0;
    $('certeza').hidden = !certeza; $('certeza').textContent = (certeza === 'recomecar' ? 'Recomeçar do zero?' : 'Encerrar esta partida?') + ' A onda em que você está fica guardada.';
    const e = $('pausa-estado'), b = document.createElement('b'), s = document.createElement('span'); b.textContent = 'Onda ' + waveNumber(); s.textContent = G.alvo ? (META ? 'Meta' : 'Meta de hoje') + ': onda ' + G.alvo : G.best > 1 ? 'Seu recorde: onda ' + G.best : ''; e.replaceChildren(b, s); e.hidden = !!certeza;
    $('como-pausa').hidden = $('sair').hidden = $('sair-aviso').hidden = !!certeza; $('recomecar').hidden = aviso || certeza === 'encerrar'; $('encerrar').hidden = certeza === 'recomecar';
    document.querySelector('#pausa .p-ajustes').hidden = !!certeza; $('vibra').hidden = !UI.podeVibrar();
    $('continuar').textContent = certeza ? 'Continuar jogando' : 'Continuar'; $('encerrar').textContent = certeza ? 'Sim, encerrar' : 'Encerrar partida'; $('recomecar').textContent = certeza ? 'Sim, recomeçar' : 'Recomeçar';
  }
  // Chamado a cada quadro. Conta so com a partida andando e a aba a vista.
  T.contar = seg => {
    if (G.demo) return;
    if (!G.paused && !document.hidden) { soma += Math.min(1, seg); if (soma >= 5) guardar(); avisarPerto(); }
    if (!aviso && G.phase !== 'defeat' && acabou()) { aviso = true; certeza = ''; guardar(); mostrar(); $('aviso-tempo').hidden = true; }
    if (aviso) G.paused = G.phase !== 'defeat'; // a tecla P e o botao de pausa nao furam o limite
  };
  T.abrirPausa = () => { certeza = ''; guardar(); mostrar(); $(aviso ? (hoje().x > 0 ? 'encerrar' : 'mais-tempo') : 'continuar').focus({ preventScroll: true }); };
  /** Na tela de inicio e na de resultado: mostra o tempo e esconde o Jogar se o limite acabou. */
  T.naTela = () => {
    guardar(); const fim = acabou(), h = hoje();
    $('jogar').hidden = fim; $('tela-tempo').hidden = !fim && h.s < 60;
    $('tela-tempo').textContent = frase() + (fim ? ' O limite de hoje acabou. Até amanhã!' : '');
    return fim;
  };
  T.acabou = acabou;
  T.jogou = () => hoje().s + soma;
  T.init = () => {
    $('mais-tempo').addEventListener('click', () => { guardar(); const h = hoje(); gravar(h.s, h.x + EXTRA + Math.max(0, Math.ceil(h.s / 60) - limite())); aviso = false; mostrar(); G.paused = false; });
    $('recomecar').addEventListener('click', () => {
      if (!certeza) { certeza = 'recomecar'; mostrar(); $('continuar').focus({ preventScroll: true }); return; }
      certeza = ''; mostrar(); recomecarPartida();
    });
    // Guarda o resultado e oferece o ranking, como em uma derrota, mas pergunta antes. Com o limite do dia esgotado, vai direto.
    $('encerrar').addEventListener('click', () => {
      if (!aviso && !certeza) { certeza = 'encerrar'; mostrar(); $('continuar').focus({ preventScroll: true }); return; }
      aviso = false; certeza = ''; mostrar(); G.paused = false; if (G.phase !== 'defeat') { G.encerrou = true; setPhase('defeat'); }
    });
    document.addEventListener('visibilitychange', guardar); window.addEventListener('pagehide', guardar);
  };
  return T;
})();
