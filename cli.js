const fs = require('node:fs');
const { contarJanelas } = require('./contador');

try {
  const [mensagensArquivo, clinicasArquivo] = process.argv.slice(2);
  if (!mensagensArquivo || !clinicasArquivo) {
    throw new Error('Uso: node cli.js mensagens.json clinicas.json');
  }

  const mensagens = JSON.parse(fs.readFileSync(mensagensArquivo, 'utf8'));
  const clinicas = JSON.parse(fs.readFileSync(clinicasArquivo, 'utf8'));
  if (!Array.isArray(mensagens) || !Array.isArray(clinicas)) {
    throw new Error('Os dois arquivos precisam conter arrays JSON.');
  }

  console.log(JSON.stringify(contarJanelas(mensagens, clinicas), null, 2));
} catch (erro) {
  console.error('Erro: ' + erro.message);
  process.exitCode = 1;
}
