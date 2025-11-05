const bcrypt = require('bcrypt');

async function generatePassword(password) {
  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash(password, salt);
  return hash;
}

async function main() {
  console.log('🔐 Gerando senhas criptografadas...\n');
  
  const passwords = [
    { user: 'admin@condominio.com', password: 'admin123' },
    { user: 'porteiro@condominio.com', password: 'porteiro123' },
    { user: 'sindico@condominio.com', password: 'sindico123' }
  ];

  for (const item of passwords) {
    const hash = await generatePassword(item.password);
    console.log(`Usuário: ${item.user}`);
    console.log(`Senha: ${item.password}`);
    console.log(`Hash: ${hash}`);
    console.log('---\n');
  }

  console.log('✅ Use esses hashes no arquivo SQL para INSERT de usuários!');
}

main();