const bcrypt = require('bcrypt');

async function gerarSenha() {
  const senha = 'jose123';
  const hash = await bcrypt.hash(senha, 10);
  console.log('================================');
  console.log('Senha:', senha);
  console.log('Hash:', hash);
  console.log('================================');
  console.log('\nCopie o hash acima e use no SQL!');
}

gerarSenha();