// Ranking do desafio do dia. So conversa com o servidor nas partidas do desafio, e so mostra a pontuacao de quem tocar em entrar.
const RANK = (() => {
  const $ = id => document.getElementById(id);
  let vez = 0, partida = null, nomes = [], i = 0, onda = 0;
  const ler = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  // O codigo prova que os pontos sao deste aparelho. So nasce quando a pessoa entra no ranking.
  let codigo = '';
  function meuCodigo() {
    codigo = ler('jogarena.jogador') || codigo;
    if (!/^[0-9a-f]{32}$/.test(codigo)) { codigo = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''); gravar('jogarena.jogador', codigo); }
    return codigo;
  }
  const enviar = (rota, corpo) => fetch('/api/' + rota, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) }).then(async r => ({ ok: r.ok, corpo: await r.json() }));
  const T = {};
  let ultima = -Infinity, valendo = false, desde = 0;
  /** Para a lista de mais jogados: manda so o nome do jogo, no maximo uma vez por minuto. Igual a jogos/comum/contar.ts. */
  T.contar = () => {
    valendo = false;
    if (!location.protocol.startsWith('http') || performance.now() - ultima < 60000) return;
    ultima = performance.now(); valendo = true; desde = TEMPO.jogou(); enviar('jogadas', { jogo: 'defenda-o-fogo' }).catch(() => {});
  };
  /** Na tela de resultado, para o painel do dono: o tempo jogado e se venceu o desafio. Igual a contarFim, em jogos/comum/contar.ts. */
  const contarFim = r => {
    if (!valendo) return;
    valendo = false; enviar('jogadas', { jogo: 'defenda-o-fogo', fim: true, segundos: Math.max(0, Math.round(TEMPO.jogou() - desde)), venceu: G.doDia && r.onda >= ALBUM.desafioDe('defenda-o-fogo', r.semente).meta }).catch(() => {});
  };
  T.comecar = () => {
    const esta = ++vez; partida = null;
    if (!G.doDia || !location.protocol.startsWith('http')) return;
    // Sem internet ou com o ranking desligado, o jogo segue igual e nada aparece.
    enviar('partidas', { jogo: 'defenda-o-fogo', semente: G.semente }).then(r => {
      if (esta !== vez || !r.ok || !r.corpo.ligado) return;
      partida = r.corpo.partida; const antigo = ler('jogarena.nome') || ler('jogarena.apelido').split(':')[1];
      nomes = (antigo ? [antigo] : []).concat(r.corpo.apelidos); i = 0; $('rk-nome').value = nomes[0];
    }).catch(() => {});
  };
  const aviso = t => { $('rk-aviso').textContent = t; };
  T.oferecer = r => {
    contarFim(r);
    onda = r.onda; $('ranking').hidden = !partida; if (!partida) return;
    $('rk-escolha').hidden = false; $('rk-ver').hidden = $('rk-chamar').hidden = true; aviso('');
  };
  const trocar = () => { i = (i + 1) % nomes.length; $('rk-nome').value = nomes[i]; };
  T.init = () => {
    $('rk-trocar').addEventListener('click', () => { trocar(); aviso('Nome sugerido: ' + nomes[i]); });
    // Escrever nao pode mexer no jogo atras da tela.
    for (const ev of ['keydown', 'keyup']) $('rk-nome').addEventListener(ev, e => { e.stopPropagation(); if (ev === 'keydown' && e.key === 'Enter') { e.preventDefault(); $('rk-entrar').click(); } });
    $('rk-entrar').addEventListener('click', () => {
      const b = $('rk-entrar'), esta = vez, nome = $('rk-nome').value.trim(); if (b.disabled || !partida) return;
      b.disabled = true; aviso('Enviando...');
      enviar('pontos', { partida, jogador: meuCodigo(), apelido: nome, pontos: onda, avatar: ler('jogarena.avatar') }).then(({ ok, corpo }) => {
        if (esta !== vez) return;
        if (ok) {
          partida = null; $('rk-escolha').hidden = true; $('rk-ver').hidden = false;
          gravar('jogarena.apelido', corpo.dia + ':' + (corpo.apelido || nome)); gravar('jogarena.nome', corpo.apelido || nome);
          aviso(corpo.conferindo ? 'Recebemos sua pontuação. Ela só aparece depois de conferida.' : 'Você está em ' + corpo.posicao + 'º lugar hoje, com a onda ' + corpo.pontos + '. No geral, em ' + corpo.geral.posicao + 'º.');
          if (!corpo.conferindo) {
            // Este convite diz o lugar e fica no lugar do outro, que volta no proximo resultado.
            $('rk-chamar').href = ALBUM.conviteDoRanking('defenda-o-fogo', corpo.posicao, corpo.pontos, corpo.dia); $('rk-chamar').hidden = false; $('desafiar').hidden = true;
          }
          $(corpo.conferindo ? 'rk-ver' : 'rk-chamar').focus({ preventScroll: true }); return;
        }
        if (corpo.erro.codigo === 'partida') $('rk-escolha').hidden = true;
        if (corpo.erro.codigo === 'apelido' || corpo.erro.codigo === 'apelido-ocupado') $('rk-nome').focus({ preventScroll: true });
        aviso(corpo.erro.mensagem);
      }).catch(() => { if (esta === vez) aviso('Não deu para enviar. Confira a internet e tente de novo.'); }).finally(() => { b.disabled = false; });
    });
  };
  return T;
})();
