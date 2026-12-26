// As telas dos quatro jogos: abertura, menu do Esc, resultado e tutorial. Mudou aqui, muda em todos.
// Entram na pagina na montagem, no lugar das marcas <!--ABERTURA-->, <!--PAUSA-->, <!--FIM--> e <!--TUTORIAL-->.
// O desenho fica em jogos/telas.css e o que os botoes fazem, no codigo de cada jogo. A tela de carregamento e a de tela-de-carga.mjs.
// `fim`: o resultado tem tela propria; sem ele, o resultado aparece na abertura, com os mesmos botoes.
const JOGOS = {
  brasa: {
    nome: 'Defenda o Fogo', texto: 'Construa torres, segure as ondas de monstros e não deixe o fogo apagar.', ids: 'tela', ranking: true,
    pe: '<p id="tela-tempo" hidden></p>',
    certeza: 'Encerrar esta partida? A onda em que você está fica guardada.', recomecar: 'Recomeçar', encerrar: 'Encerrar partida', aviso: 'Se você sair, esta partida termina.',
    opcoes: [{ id: 'claroes', nome: 'Clarões mais fracos' }, { id: 'vibra', nome: 'Vibração', ligada: true, escondida: true }],
  },
  poeira: {
    nome: 'Drift na Serra', texto: 'Uma volta na serra. Quanto mais você derrapa, mais pontos faz.', numeros: ['Tempo', 'Derrapou', 'Medalha'],
    pe: '<p id="dica"></p><p id="tela-tempo" hidden></p>',
    recomecar: 'Recomeçar a volta', encerrar: 'Encerrar corrida',
    opcoes: [{ id: 'ajuda', nome: 'Ajuda na direção', explica: 'Freia antes das curvas e segura o carro', ligada: true }],
  },
  cerejeira: {
    nome: 'Drift no Lago', texto: 'Uma volta de 3,56 km em torno do lago. Quanto mais você derrapa, mais pontos faz.', ids: 'inicio', fim: true, numeros: ['Tempo', 'Derrapou', 'Medalha'],
    pe: '<p id="peso">Clique na estrada para mudar a largada.</p>',
    recomecar: 'Recomeçar a volta', encerrar: 'Encerrar corrida',
  },
  'mar-bravo': {
    nome: 'Resgate no Temporal', texto: 'Ache os pescadores pelo sinalizador e leve todos ao farol antes do tempo acabar.',
    pe: '<p id="dica"></p><p id="tela-tempo" hidden></p>',
    recomecar: 'Recomeçar', encerrar: 'Encerrar partida',
    opcoes: [{ id: 'raios', nome: 'Relâmpagos', ligada: true }, { id: 'suave', nome: 'Mar mais calmo', explica: 'Vale a partir da próxima partida' }],
  },
};

const linhas = (...l) => l.flat().filter(Boolean).join('\n');
/** O que o resultado mostra. Nos jogos sem modulos o ranking ja vem na pagina; nos outros, jogos/ranking.ts o cria. */
const resultado = j => [
  j.numeros && `    <dl id="numeros"${j.fim ? '' : ' hidden'}>${j.numeros.map(n => `<div><dt>${n}</dt><dd id="n-${{ Tempo: 'tempo', Derrapou: 'metros', Medalha: 'medalha' }[n]}"></dd></div>`).join('')}</dl>`,
  j.numeros && '    <p id="proxima" hidden></p>',
  '    <p id="recorde" hidden></p>',
  '    <p id="ganhou" role="status" hidden> <a href="/cartas/">Ver minhas cartas</a></p>',
  j.ranking && `<section id="ranking" aria-label="Ranking" hidden>
<div id="rk-escolha">
<label for="rk-nome">Seu nome no ranking</label>
<input id="rk-nome" type="text" maxlength="24" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" translate="no">
<button id="rk-trocar" type="button">Sugerir outro</button>
<button id="rk-entrar" type="button">Entrar no ranking</button>
<p id="rk-privado">Todos vão ver. Escreva um apelido: nada de nome completo, escola ou telefone. <a href="/privacidade/#ranking" target="_blank">Saiba mais</a></p>
</div>
<p id="rk-aviso" role="status"></p>
<a id="rk-chamar" target="_blank" rel="noopener" hidden>Chamar amigos no WhatsApp</a>
<a id="rk-ver" href="/jogos/brasa/#ranking" hidden>Ver o ranking</a>
</section>`,
];
const abertura = j => {
  const id = j.ids ? `${j.ids}-` : '';
  return linhas(
    `<main id="tela"${j.fim ? '' : ' hidden'}><div>`,
    '  <div class="p-topo">',
    `    <h1 id="${id}titulo">${j.nome}</h1>`,
    `    <p id="${id}texto">${j.texto}</p>`,
    j.fim ? '    <p id="convite" hidden></p>' : resultado(j),
    '  </div>',
    '  <div class="p-acoes">',
    '    <div class="p-lista">',
    '      <button id="jogar" class="p-um" type="button">Jogar</button>',
    !j.fim && '      <a id="desafiar" target="_blank" rel="noopener" hidden>Desafiar no WhatsApp</a>',
    '      <button id="como-jogar" type="button">Como jogar</button>',
    '      <a id="voltar" href="/">Voltar à Jogarena</a>',
    '    </div>',
    '    <div class="p-ajustes">',
    '      <button id="som-inicio" class="p-chave" type="button" aria-pressed="true">Som</button>',
    `      <div class="p-pe">${j.pe}</div>`,
    '    </div>',
    '  </div>',
    '</div></main>');
};
const fim = j => linhas(
  '<section id="fim" aria-label="Resultado" hidden><div>',
  '  <div class="p-topo">',
  '    <h2 id="titulo"></h2>',
  '    <p id="texto"></p>',
  resultado(j),
  '  </div>',
  '  <div class="p-acoes">',
  '    <div class="p-lista">',
  '      <button id="de-novo" class="p-um" type="button">Jogar de novo</button>',
  '      <button id="ver-replay" type="button">Ver o replay</button>',
  '      <a id="desafiar" target="_blank" rel="noopener">Desafiar no WhatsApp</a>',
  '      <a id="fim-sair" href="/">Voltar à Jogarena</a>',
  '    </div>',
  '    <div class="p-pe"><p id="fim-tempo" hidden></p></div>',
  '  </div>',
  '</div></section>');
const chave = o => `    <button id="${o.id}" class="p-chave" type="button" aria-pressed="${!!o.ligada}"${o.escondida ? ' hidden' : ''}><span>${o.nome}${o.explica ? `<small>${o.explica}</small>` : ''}</span></button>`;
const pausa = j => linhas(
  '<section id="pausa" aria-label="Jogo pausado" hidden><div>',
  '  <div class="p-lista">',
  '    <h2>Pausa</h2>',
  '    <p id="pausa-estado" hidden></p>',
  '    <p id="esgotou" role="alert" hidden>O limite de hoje acabou.</p>',
  '    <p id="sem-controle" role="alert" hidden>O controle desconectou. Ligue de novo ou continue sem ele.</p>',
  j.certeza && `    <p id="certeza" role="status" hidden>${j.certeza}</p>`,
  '    <button id="continuar" class="p-um" type="button">Continuar</button>',
  '    <button id="mais-tempo" type="button" hidden>Mais 5 minutos</button>',
  `    <button id="recomecar" type="button">${j.recomecar}</button>`,
  `    <button id="encerrar" type="button">${j.encerrar}</button>`,
  '    <button id="como-pausa" type="button">Como jogar</button>',
  '    <a id="sair" href="/">Sair para a Jogarena</a>',
  '  </div>',
  '  <div class="p-ajustes" role="group" aria-label="Opções">',
  '    <div class="p-volume"><button id="som" type="button" aria-pressed="true">Som</button><input id="volume" type="range" min="0" max="100" step="5" value="100" aria-label="Volume"><output id="volume-valor" for="volume">100%</output></div>',
  (j.opcoes ?? []).map(chave),
  `    <div class="p-pe"><p class="so-teclado"><kbd>Esc</kbd> volta ao jogo</p>${j.aviso ? `<p id="sair-aviso">${j.aviso}</p>` : ''}<p id="pausa-tempo"></p></div>`,
  '  </div>',
  '</div></section>');
const tutorial = () => `<section id="tutorial" role="dialog" aria-labelledby="tt-titulo" tabindex="-1" hidden><div>
  <div class="p-topo">
    <h2 id="tt-titulo">Como jogar</h2>
    <p id="tt-meta" hidden></p>
    <p id="tt-resumo"></p>
    <ol id="tt-passos"></ol>
    <dl id="tt-comandos" aria-label="Comandos"></dl>
    <p id="tt-mais">Na pausa há mais dicas.</p>
  </div>
  <div class="p-lista"><button id="tt-ok" class="p-um" type="button">Começar</button><a id="tt-sair" href="/">Voltar à Jogarena</a></div>
</div></section>`;

/** Troca as marcas da pagina pelas telas do jogo. Falta de marca, ou marca repetida, para a montagem. */
export function porTelas(html, id) {
  const j = JOGOS[id];
  if (!j) throw new Error(`telas: ${id} nao esta cadastrado`);
  for (const [marca, tela] of Object.entries({ ABERTURA: abertura, PAUSA: pausa, TUTORIAL: tutorial, ...(j.fim && { FIM: fim }) })) {
    if (html.split(`<!--${marca}-->`).length !== 2) throw new Error(`telas: a marca ${marca} precisa aparecer uma vez na pagina de ${id}`);
    html = html.replace(`<!--${marca}-->`, () => tela(j));
  }
  return html;
}
/** Para as paginas montadas pelo Vite. */
export const comTelas = id => ({ name: 'telas', transformIndexHtml: { order: 'pre', handler: html => porTelas(html, id) } });
