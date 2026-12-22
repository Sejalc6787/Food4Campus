import pg from 'pg';
const { Client } = pg;
const client = new Client('postgresql://ajiteshvishwakarma@localhost:5432/restaurant_db');
async function run() {
  await client.connect();
  const res = await client.query('SELECT id, "orderId", "menuItemId", rating, comment FROM reviews ORDER BY "createdAt" DESC LIMIT 10');
  console.log(res.rows);
  await client.end();
}
run().catch(console.error);
