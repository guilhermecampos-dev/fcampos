// Test helper: a local D1 database over `node:sqlite` (OQ-4), with every file in `migrations/`
// applied in order. It keeps D1's lazy statement shape, so `src/` runs unchanged:
// `prepare(sql).bind(...)` then `.run()`, `.first()`, `.all()`, and `db.batch([...])`.
import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const MIGRACOES = fileURLToPath(new URL('../migrations/', import.meta.url));

// node:sqlite returns rows with a null prototype; D1 returns plain objects.
const simples = (linha) => (linha ? { ...linha } : null);

export function criarD1() {
  const sqlite = new DatabaseSync(':memory:');
  for (const arquivo of readdirSync(MIGRACOES).filter((a) => a.endsWith('.sql')).sort()) {
    sqlite.exec(readFileSync(join(MIGRACOES, arquivo), 'utf8'));
  }

  function declaracao(sql, args = []) {
    const executar = () => {
      const r = sqlite.prepare(sql).run(...args);
      return {
        success: true,
        results: [],
        meta: { last_row_id: Number(r.lastInsertRowid), changes: Number(r.changes) },
      };
    };
    return {
      sql,
      args,
      bind: (...novos) => declaracao(sql, novos),
      executar,
      run: async () => executar(),
      first: async (coluna) => {
        const linha = simples(sqlite.prepare(sql).get(...args));
        if (coluna === undefined) return linha;
        return linha ? linha[coluna] : null;
      },
      all: async () => ({ success: true, results: sqlite.prepare(sql).all(...args).map(simples), meta: {} }),
    };
  }

  return {
    sqlite,
    prepare: (sql) => declaracao(sql),
    // D1 runs a batch as one transaction: all statements or none.
    async batch(declaracoes) {
      sqlite.exec('BEGIN');
      try {
        const resultados = declaracoes.map((d) => d.executar());
        sqlite.exec('COMMIT');
        return resultados;
      } catch (e) {
        sqlite.exec('ROLLBACK');
        throw e;
      }
    },
  };
}

/** Every row of a table, ordered, as plain objects: compare two snapshots for exact equality. */
export function instantaneo(db, tabela, ordem = 'id') {
  return db.sqlite.prepare(`SELECT * FROM ${tabela} ORDER BY ${ordem}`).all().map(simples);
}
