import '../src/config/load-env.js';
import pg from 'pg';

const url = new URL(process.env['DATABASE_URL'] ?? '');
if (process.env['NODE_ENV'] !== 'development' || !['localhost', '127.0.0.1'].includes(url.hostname)) {
  throw new Error('Test restaurant copies require a local development database');
}
const pool = new pg.Pool({ connectionString: url.toString() });
const client = await pool.connect();
const prefix = 'dev-dharfar-';
try {
  await client.query('BEGIN');
  const tables = ['restaurants', 'menu_categories', 'menu_items', 'menu_customizations', 'menu_customization_options'];
  const restaurantIds = new Set<string>();
  const menuIds = new Set<string>();
  const customizationIds = new Set<string>();
  let restaurantCount = 0;
  for (const table of tables) {
    const { rows } = await client.query(`SELECT * FROM "${table}"`);
    for (const row of rows) {
      const include = table === 'restaurants' ? row.tenantId === 'isoftwarelab-template'
        : table === 'menu_categories' || table === 'menu_items' ? restaurantIds.has(row.restaurantId)
        : table === 'menu_customizations' ? menuIds.has(row.menuItemId)
        : customizationIds.has(row.customizationId);
      if (!include) continue;
      if (table === 'restaurants') { restaurantIds.add(row.id); restaurantCount++; }
      if (table === 'menu_items') menuIds.add(row.id);
      if (table === 'menu_customizations') customizationIds.add(row.id);
      const copy = { ...row, id: prefix + row.id };
      for (const key of ['restaurantId', 'categoryId', 'menuItemId', 'customizationId']) {
        if (copy[key]) copy[key] = prefix + copy[key];
      }
      if (table === 'restaurants') { copy.tenantId = 'dharfar'; copy.slug = prefix + row.slug; copy.name = 'Test - ' + row.name; }
      await client.query(`INSERT INTO "${table}" SELECT * FROM jsonb_populate_record(NULL::"${table}", $1::jsonb) ON CONFLICT (id) DO NOTHING`, [JSON.stringify(copy)]);
    }
  }
  await client.query('COMMIT');
  console.log(`Local test restaurant copies ready: ${restaurantCount}. Originals preserved.`);
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  client.release();
  await pool.end();
}
