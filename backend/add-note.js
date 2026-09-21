const mysql = require('mysql2/promise');
async function run() {
  const conn = await mysql.createConnection({ host: 'localhost', user: 'root', password: '', database: 'CoffeeShopDB' });
  try {
    await conn.query('ALTER TABLE order_status_histories ADD COLUMN note TEXT NULL');
    console.log('Added note to order_status_histories');
  } catch(e) {
    console.log(e.message);
  }
  await conn.end();
}
run();
