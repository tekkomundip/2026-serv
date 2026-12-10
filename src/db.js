import pg from 'pg';

// DATABASE_URL is injected by the platform from a secret the lab creates per project and environment.
export async function connect(databaseUrl) {
  const pool = new pg.Pool({ connectionString: databaseUrl, max: 5 });
  // Idempotent migration on start. Real projects use a migration tool (Prisma, Flyway, Alembic, Laravel...).
  await pool.query('CREATE TABLE IF NOT EXISTS visits (id int PRIMARY KEY, count bigint NOT NULL)');
  await pool.query('INSERT INTO visits (id, count) VALUES (1, 0) ON CONFLICT (id) DO NOTHING');
  return {
    async ping() {
      await pool.query('SELECT 1');
      return 'ok';
    },
    async countVisit() {
      const r = await pool.query('UPDATE visits SET count = count + 1 WHERE id = 1 RETURNING count');
      return Number(r.rows[0].count);
    },
    close: () => pool.end(),
  };
}
