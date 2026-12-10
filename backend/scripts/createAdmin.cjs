require('dotenv').config({ quiet: true });
const bcrypt = require('bcrypt');
const { pool } = require('../dist/config/database');

async function main() {
  const nome = process.env.ADMIN_NAME?.trim();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const senha = process.env.ADMIN_PASSWORD;
  if (!nome || nome.length > 150 || !email || email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !senha || senha.length < 12 || Buffer.byteLength(senha) > 72) {
    throw new Error('Informe ADMIN_NAME, ADMIN_EMAIL e ADMIN_PASSWORD com 12 a 72 bytes para a senha.');
  }
  const hash = await bcrypt.hash(senha, 12);
  await pool.execute(
    "INSERT INTO usuarios (nome, email, senha, papel, status) VALUES (?, ?, ?, 'administrador', 'ativo')",
    [nome, email, hash]
  );
  console.log('Administrador cadastrado.');
}

main().catch(error => {
  console.error(error.code ? `Cadastro falhou (${error.code}).` : error.message);
  process.exitCode = 1;
}).finally(() => pool.end());
