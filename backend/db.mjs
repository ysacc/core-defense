export async function transaction(pool, run) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await run(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function one(db, sql, args = []) {
  return (await db.query(sql, args)).rows[0];
}

export async function rows(db, sql, args = []) {
  return (await db.query(sql, args)).rows;
}
