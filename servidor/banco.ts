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
  // Só quem escolheu entrar no ranking. "jogador" é o resumo (SHA-256) do código que fica no aparelho. Um nome por dia, para todos os jogos.
  `CREATE TABLE IF NOT EXISTS pessoas (
    dia INTEGER NOT NULL, jogador TEXT NOT NULL, apelido TEXT NOT NULL COLLATE NOCASE, avatar TEXT NOT NULL, removida INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (dia, jogador)
  ) WITHOUT ROWID`,
  `CREATE UNIQUE INDEX IF NOT EXISTS pessoas_apelido ON pessoas (dia, apelido)`,
  `CREATE INDEX IF NOT EXISTS pessoas_jogador ON pessoas (jogador)`,
  // O melhor resultado do dia de cada pessoa em cada jogo: onda no Brasa, pontos nas corridas e pescadores no Mar Bravo.
  `CREATE TABLE IF NOT EXISTS placar (
    dia INTEGER NOT NULL, jogo TEXT NOT NULL, jogador TEXT NOT NULL,
    pontos INTEGER NOT NULL CHECK (pontos BETWEEN 1 AND 999999), segundos INTEGER NOT NULL, quando INTEGER NOT NULL,
    situacao TEXT NOT NULL CHECK (situacao IN ('valida', 'suspeita', 'removida')),
    PRIMARY KEY (dia, jogo, jogador)
  ) WITHOUT ROWID`,
  `CREATE INDEX IF NOT EXISTS placar_jogador ON placar (jogador)`,
  // Até 25/12/2026 o ranking era só do Brasa, nestas três tabelas. O que houver nelas passa para as novas e sai daqui.
  // Pode ser retirado em 2027, quando os dados antigos já tiverem vencido.
  `CREATE TABLE IF NOT EXISTS partidas (id TEXT PRIMARY KEY, dia INTEGER NOT NULL, inicio INTEGER NOT NULL, usada INTEGER NOT NULL DEFAULT 0) WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS pontos (
    dia INTEGER NOT NULL, jogador TEXT NOT NULL, apelido TEXT NOT NULL, onda INTEGER NOT NULL, segundos INTEGER NOT NULL, quando INTEGER NOT NULL, situacao TEXT NOT NULL, PRIMARY KEY (dia, jogador)
  ) WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS aparencias (dia INTEGER NOT NULL, jogador TEXT NOT NULL, avatar TEXT NOT NULL, PRIMARY KEY (dia, jogador)) WITHOUT ROWID`,
  `INSERT OR IGNORE INTO rodadas (id, dia, jogo, inicio, usada) SELECT id, dia, 'brasa', inicio, usada FROM partidas`,
  `INSERT OR IGNORE INTO pessoas (dia, jogador, apelido, avatar) SELECT dia, jogador, apelido, COALESCE(avatar, '') FROM pontos LEFT JOIN aparencias USING (dia, jogador)`,
  `INSERT OR IGNORE INTO placar (dia, jogo, jogador, pontos, segundos, quando, situacao) SELECT dia, 'brasa', jogador, onda, segundos, quando, situacao FROM pontos`,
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
  // Progresso à espera do outro aparelho. "ate" é a hora em que o código deixa de valer.
  `CREATE TABLE IF NOT EXISTS codigos (codigo TEXT PRIMARY KEY, progresso TEXT NOT NULL, ate INTEGER NOT NULL) WITHOUT ROWID`,
  `CREATE INDEX IF NOT EXISTS codigos_ate ON codigos (ate)`,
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
