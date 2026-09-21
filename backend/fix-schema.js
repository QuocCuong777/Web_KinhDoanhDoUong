const mysql = require('mysql2/promise');
async function run() {
  const conn = await mysql.createConnection({ host: 'localhost', user: 'root', password: '', database: 'CoffeeShopDB' });
  try { await conn.query('ALTER TABLE order_items ADD COLUMN note TEXT NULL'); console.log('Added note to order_items'); } catch(e) { console.log(e.message); }
  try { await conn.query('ALTER TABLE orders ADD COLUMN note TEXT NULL'); console.log('Added note to orders'); } catch(e) { console.log(e.message); }
  
  const [tables] = await conn.query('SHOW TABLES');
  for (const row of tables) {
    const tableName = Object.values(row)[0];
    await conn.query(`ALTER TABLE ${tableName} CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  }
  console.log('Charset updated.');
  await conn.end();
}
run();
