const mysql = require('mysql2/promise');
async function run() {
  const conn = await mysql.createConnection({ host: 'localhost', user: 'root', password: '' });
  console.log('Connected to MySQL server.');
  await conn.query('ALTER DATABASE CoffeeShopDB CHARACTER SET = utf8mb4 COLLATE = utf8mb4_unicode_ci');
  console.log('Database character set updated to utf8mb4.');
  await conn.query('USE CoffeeShopDB');
  
  const [tables] = await conn.query('SHOW TABLES');
  for (const row of tables) {
    const tableName = Object.values(row)[0];
    await conn.query(ALTER TABLE  CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci);
    console.log(Table  converted to utf8mb4.);
  }
  
  // Adding missing note columns
  try {
    await conn.query('ALTER TABLE order_items ADD COLUMN note TEXT NULL');
    console.log('Added note to order_items');
  } catch(e) { console.log('note in order_items already exists or error:', e.message); }
  
  try {
    await conn.query('ALTER TABLE orders ADD COLUMN note TEXT NULL');
    console.log('Added note to orders');
  } catch(e) { console.log('note in orders already exists or error:', e.message); }

  await conn.end();
}
run().catch(console.error);
