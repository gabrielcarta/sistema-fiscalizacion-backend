const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

pool.connect((err) => {
  if (err) {
    console.error('❌ Error conectando a la Base de Datos:', err.stack);
  } else {
    console.log('✅ Conectado exitosamente a PostgreSQL');
  }
});

module.exports = pool;