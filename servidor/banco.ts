// O pedaço do D1 (banco da Cloudflare, SQLite) que a Jogarena usa.
export interface Consulta {
  bind(...valores: (string | number | null)[]): Consulta;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}
export interface Banco {
  prepare(sql: string): Consulta;
  /** Tudo ou nada: se uma falhar, nenhuma vale. */
  batch<T>(consultas: Consulta[]): Promise<{ results: T[] }[]>;
}

const tabelas = [
  // Uma linha por partida do desafio começada. Sem ligação com quem joga.
  `CREATE TABLE IF NOT EXISTS rodadas (
    id TEXT PRIMARY KEY, dia INTEGER NOT NULL, jogo TEXT NOT NULL, inicio INTEGER NOT NULL, usada INTEGER NOT NULL DEFAULT 0
  ) WITHOUT ROWID`,
  `CREATE INDEX IF NOT EXISTS rodadas_dia ON rodadas (dia)`,
  // Só quem escolheu entrar no ranking. "jogador" é o resumo (SHA-256) do código que fica no aparelho; "visto", o último dia em que enviou pontos.
  // Um nome por pessoa, em todos os jogos. Sai tudo depois de um ano sem enviar.
  `CREATE TABLE IF NOT EXISTS perfis (
    jogador TEXT PRIMARY KEY, apelido TEXT NOT NULL COLLATE NOCASE, avatar TEXT NOT NULL, visto INTEGER NOT NULL, removida INTEGER NOT NULL DEFAULT 0
  ) WITHOUT ROWID`,
  `CREATE UNIQUE INDEX IF NOT EXISTS perfis_apelido ON perfis (apelido)`,
  `CREATE INDEX IF NOT EXISTS perfis_visto ON perfis (visto)`,
  // O melhor de cada pessoa em cada jogo e dia: onda no Defenda o Fogo, pontos nas corridas e pescadores no Resgate no Temporal. "valor" é quanto vale no geral.
  // "aceita" é a suspeita que uma pessoa conferiu: na próxima consulta vira "valida" e entra nas listas.
  `CREATE TABLE IF NOT EXISTS resultados (
    dia INTEGER NOT NULL, jogo TEXT NOT NULL, jogador TEXT NOT NULL,
    pontos INTEGER NOT NULL CHECK (pontos BETWEEN 1 AND 999999), valor INTEGER NOT NULL, segundos INTEGER NOT NULL, quando INTEGER NOT NULL,
    situacao TEXT NOT NULL CHECK (situacao IN ('valida', 'suspeita', 'aceita', 'removida')),
    PRIMARY KEY (jogador, dia, jogo)
  ) WITHOUT ROWID`,
  `CREATE INDEX IF NOT EXISTS resultados_aceitos ON resultados (jogador) WHERE situacao = 'aceita'`,
  // As listas prontas, para a página ler só os primeiros. "lista" é o jogo ou "geral"; tudo aqui sai de "resultados".
  `CREATE TABLE IF NOT EXISTS recordes (
    periodo TEXT NOT NULL, lista TEXT NOT NULL, jogador TEXT NOT NULL, pontos INTEGER NOT NULL, jogos INTEGER NOT NULL, quando INTEGER NOT NULL,
    PRIMARY KEY (periodo, lista, jogador)
  ) WITHOUT ROWID`,
  `CREATE INDEX IF NOT EXISTS recordes_ordem ON recordes (periodo, lista, pontos DESC, quando)`,
  `CREATE INDEX IF NOT EXISTS recordes_jogador ON recordes (jogador)`,
  // Até 25/12/2026 o ranking era só do Defenda o Fogo, nestas três tabelas. O que houver nelas passa para as novas e sai daqui.
  // Quem entrou naquela época leu que os pontos sairiam em sete dias: por isso o "visto" vai atrasado, e eles vencem no prazo prometido.
  `CREATE TABLE IF NOT EXISTS partidas (id TEXT PRIMARY KEY, dia INTEGER NOT NULL, inicio INTEGER NOT NULL, usada INTEGER NOT NULL DEFAULT 0) WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS pontos (
    dia INTEGER NOT NULL, jogador TEXT NOT NULL, apelido TEXT NOT NULL, onda INTEGER NOT NULL, segundos INTEGER NOT NULL, quando INTEGER NOT NULL, situacao TEXT NOT NULL, PRIMARY KEY (dia, jogador)
  ) WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS aparencias (dia INTEGER NOT NULL, jogador TEXT NOT NULL, avatar TEXT NOT NULL, PRIMARY KEY (dia, jogador)) WITHOUT ROWID`,
  `INSERT OR IGNORE INTO rodadas (id, dia, jogo, inicio, usada) SELECT id, dia, 'defenda-o-fogo', inicio, usada FROM partidas`,
  `INSERT OR IGNORE INTO perfis (jogador, apelido, avatar, visto, removida) SELECT jogador, apelido, COALESCE(avatar, ''), dia - 358, situacao = 'removida' FROM pontos LEFT JOIN aparencias USING (dia, jogador) ORDER BY dia DESC`,
  `INSERT OR IGNORE INTO resultados (dia, jogo, jogador, pontos, valor, segundos, quando, situacao)
    SELECT dia, 'defenda-o-fogo', jogador, onda, MIN(200, onda * 100 / CASE dia % 4 WHEN 0 THEN 5 WHEN 2 THEN 7 ELSE 6 END), segundos, quando, CASE situacao WHEN 'valida' THEN 'aceita' ELSE situacao END FROM pontos`,
  `DELETE FROM partidas`, `DELETE FROM pontos`, `DELETE FROM aparencias`,
  // Partidas começadas de cada jogo, somadas por dia, semana, mês, ano e desde o começo.
  `CREATE TABLE IF NOT EXISTS jogadas (
    periodo TEXT NOT NULL, jogo TEXT NOT NULL, vezes INTEGER NOT NULL, PRIMARY KEY (periodo, jogo)
  ) WITHOUT ROWID`,
  // Só quem entrou com Google. "id" é o resumo (SHA-256) do número que o Google dá; "vista" é o último dia de uso.
  `CREATE TABLE IF NOT EXISTS contas (id TEXT PRIMARY KEY, progresso TEXT NOT NULL, vista INTEGER NOT NULL) WITHOUT ROWID`,
  `CREATE INDEX IF NOT EXISTS contas_vista ON contas (vista)`,
  `CREATE TABLE IF NOT EXISTS sessoes (chave TEXT PRIMARY KEY, conta TEXT NOT NULL, validade INTEGER NOT NULL) WITHOUT ROWID`,
  `CREATE INDEX IF NOT EXISTS sessoes_conta ON sessoes (conta)`,
  // A ilha e a vida de pescador de quem tem conta. "versao" sobe a cada envio.
  `CREATE TABLE IF NOT EXISTS mundos (conta TEXT NOT NULL, mundo TEXT NOT NULL, dados TEXT NOT NULL, versao INTEGER NOT NULL, PRIMARY KEY (conta, mundo))`,
  // Progresso à espera do outro aparelho. "ate" é a hora em que o código deixa de valer.
  `CREATE TABLE IF NOT EXISTS codigos (codigo TEXT PRIMARY KEY, progresso TEXT NOT NULL, ate INTEGER NOT NULL) WITHOUT ROWID`,
  `CREATE INDEX IF NOT EXISTS codigos_ate ON codigos (ate)`,
  `CREATE TABLE IF NOT EXISTS codigos_mundos (codigo TEXT NOT NULL, mundo TEXT NOT NULL, dados TEXT NOT NULL, PRIMARY KEY (codigo, mundo))`,
  // Até 26/12/2026 os jogos tinham outros códigos. O que estava guardado com eles passa para os de hoje. Dá para tirar daqui depois de uns dias no ar.
  ...(['rodadas.jogo', 'resultados.jogo', 'recordes.lista', 'jogadas.jogo'].map(x => x.split('.') as [string, string])).map(([tabela, coluna]) =>
    `UPDATE OR IGNORE ${tabela} SET ${coluna} = CASE ${coluna} WHEN 'brasa' THEN 'defenda-o-fogo' WHEN 'poeira' THEN 'drift-na-serra' WHEN 'cerejeira' THEN 'drift-no-lago' ELSE 'resgate-no-temporal' END WHERE ${coluna} IN ('brasa', 'poeira', 'cerejeira', 'mar-bravo')`),
  `UPDATE contas SET progresso = replace(replace(replace(replace(replace(progresso, '"brasa', '"defenda-o-fogo'), '"poeira', '"drift-na-serra'), '"cerejeira', '"drift-no-lago'), '"mar-bravo', '"resgate-no-temporal'), '"mar-', '"resgate-no-temporal-')
    WHERE progresso LIKE '%"brasa%' OR progresso LIKE '%"poeira%' OR progresso LIKE '%"cerejeira%' OR progresso LIKE '%"mar-%'`,
  // O painel do dono: como o site está, quem está dentro, denúncias por apelido e motivo, nomes que não podem voltar e presentes ("jogador" vazio é para todos).
  `CREATE TABLE IF NOT EXISTS ajustes (chave TEXT PRIMARY KEY, valor TEXT NOT NULL) WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS sessoes_do_painel (chave TEXT PRIMARY KEY, validade INTEGER NOT NULL) WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS denuncias (
    jogador TEXT NOT NULL, motivo TEXT NOT NULL CHECK (motivo IN ('ofensa', 'dados', 'pontos')), apelido TEXT NOT NULL, vezes INTEGER NOT NULL, desde INTEGER NOT NULL, PRIMARY KEY (jogador, motivo)
  ) WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS barrados (nome TEXT PRIMARY KEY) WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS presentes (id TEXT PRIMARY KEY, jogador TEXT NOT NULL, carta TEXT NOT NULL, recado TEXT NOT NULL, quando INTEGER NOT NULL) WITHOUT ROWID`,
  `CREATE INDEX IF NOT EXISTS presentes_quando ON presentes (quando)`,
  // Apelido que contém uma destas não entra no ranking.
  `CREATE TABLE IF NOT EXISTS palavras (palavra TEXT PRIMARY KEY) WITHOUT ROWID`,
  // Só somas, sem ligação com quem visitou ou jogou. O que é cada tipo está em contagem.ts.
  `CREATE TABLE IF NOT EXISTS contagens (tipo TEXT NOT NULL, quando INTEGER NOT NULL, item TEXT NOT NULL, vezes INTEGER NOT NULL, PRIMARY KEY (tipo, quando, item)) WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS erros (
    dia INTEGER NOT NULL, pagina TEXT NOT NULL, tipo TEXT NOT NULL, detalhe TEXT NOT NULL, aparelho TEXT NOT NULL, vezes INTEGER NOT NULL, ultima INTEGER NOT NULL, PRIMARY KEY (dia, pagina, tipo, detalhe, aparelho)
  ) WITHOUT ROWID`,
  // O que o dono fez no painel. "desfazer" é a lista de ações que volta ao que era; "jogador" está ali para a linha sair junto com a pessoa.
  `CREATE TABLE IF NOT EXISTS historico (id INTEGER PRIMARY KEY, quando INTEGER NOT NULL, frase TEXT NOT NULL, desfazer TEXT, desfeito INTEGER NOT NULL DEFAULT 0, jogador TEXT NOT NULL DEFAULT '')`,
  `CREATE INDEX IF NOT EXISTS historico_jogador ON historico (jogador) WHERE jogador <> ''`,
  `CREATE INDEX IF NOT EXISTS resultados_suspeitos ON resultados (dia) WHERE situacao = 'suspeita'`,
  // Contagem por conexão. A chave é embaralhada com o sal do dia, que é apagado no dia seguinte.
  `CREATE TABLE IF NOT EXISTS sais (dia INTEGER PRIMARY KEY, sal TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS limites (
    dia INTEGER NOT NULL, chave TEXT NOT NULL, vezes INTEGER NOT NULL, PRIMARY KEY (dia, chave)
  ) WITHOUT ROWID`,
];
const prontos = new WeakSet<Banco>();
/** Cria as tabelas no primeiro uso; assim o banco novo não pede nenhum comando. */
export async function preparar(banco: Banco): Promise<void> {
  if (prontos.has(banco)) return;
  await banco.batch(tabelas.map(t => banco.prepare(t)));
  prontos.add(banco);
}
