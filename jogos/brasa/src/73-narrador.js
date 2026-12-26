// O que o painel desenhado mostra, dito em texto para quem usa leitor de tela: a onda, o ouro, a vida e a base ou o botao escolhido no teclado.
// Fala so quando algo muda, e a noticia da partida espera 2 segundos para nao cortar a frase anterior.
const NARRADOR = (() => {
  const T = {}, el = () => document.getElementById('narrador');
  let onda = 0, vida = 0, alvo = '', fila = '', desde = 9, calma = 0, fase = '';
  const base = i => { const t = G.B.pads[i].tower; return 'Base ' + (i + 1) + ' de ' + G.B.pads.length + ': ' + (t ? t.def.name + ', nível ' + (t.lvl + 1) : 'vazia. Enter abre as torres'); };
  const botao = m => {
    if (!m.tower) { const d = TOWER[TOWER_KINDS[m.focus % 4]]; return d.name + ', ' + d.cost[0] + ' de ouro' + (G.gold < d.cost[0] ? ', falta ouro' : ''); }
    const t = m.tower, c = t.def.cost[t.lvl + 1];
    return m.focus % 2 ? (m.sellArm ? 'Confirmar a venda, mais ' : 'Vender, mais ') + Math.round(t.spent * .6) + ' de ouro' : t.lvl >= 2 ? 'Nível máximo' : 'Melhorar, ' + c + ' de ouro' + (G.gold < c ? ', falta ouro' : '');
  };
  T.passo = dt => {
    desde += dt;
    if (G.demo || !G.B) { onda = 0; vida = G.lives; fase = ''; alvo = ''; fila = ''; return; }
    if (G.paused) return;
    if (G.phase !== fase) { fase = G.phase; if (fase === 'defeat' && !G.encerrou) fila = 'O fogo apagou.'; else if (fase === 'clear') fila = 'Você venceu este mapa.'; vida = G.lives; }
    if (fase !== 'play') onda = 0;
    else if (G.k && G.spawning && onda !== waveNumber()) { onda = waveNumber(); fila = 'Onda ' + onda + '. ' + Math.floor(G.gold) + ' de ouro, ' + G.lives + ' de vida.'; vida = G.lives; }
    // Varios monstros passam juntos: espera um pouco e diz o total.
    if (G.lives !== vida) { calma += dt; if (calma > 1.5) { if (G.lives < vida) fila = 'Monstro no fogo! Vida: ' + G.lives + '.'; vida = G.lives; calma = 0; } } else calma = 0;
    // A escolha vem na frente: e a resposta ao que a pessoa acabou de apertar.
    const novo = fase === 'play' && UI.gp.active && UI.gp.sel >= 0 ? (UI.menu ? botao(UI.menu) : base(UI.gp.sel)) : '';
    if (novo !== alvo) { alvo = novo; if (novo) { el().textContent = novo; desde = 0; } }
    if (fila && desde > 2) { el().textContent = fila; fila = ''; desde = 0; }
  };
  return T;
})();
