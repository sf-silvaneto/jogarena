// Imita o D1 da Cloudflare com o SQLite do Node, para testar o ranking neste computador.
import { DatabaseSync } from 'node:sqlite';

export function abrirBanco(arquivo = ':memory:') {
  const db = new DatabaseSync(arquivo);
  const consulta = (sql, v = []) => ({
    sql, bind: (...novos) => consulta(sql, novos),
    executar: () => db.prepare(sql).all(...v),
    first: async () => db.prepare(sql).get(...v) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...v) }),
    run: async () => { db.prepare(sql).run(...v); },
  });
  return {
    prepare: sql => consulta(sql),
    async batch(lista) {
      db.exec('BEGIN');
      try { const r = lista.map(c => ({ results: c.executar() })); db.exec('COMMIT'); return r; }
      catch (e) { db.exec('ROLLBACK'); throw e; }
    },
  };
}
