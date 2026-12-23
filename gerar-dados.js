// Dados inteiramente artificiais. Escreve mensagens em ordem decrescente.
const fs = require('node:fs');
const path = require('node:path');

const quantidade = Number(process.argv[2] || 100000);
const pasta = process.argv[3] || 'dados-gerados';

if (!Number.isSafeInteger(quantidade) || quantidade < 0) {
  console.error('Informe uma quantidade inteira não negativa.');
  process.exit(1);
}

fs.mkdirSync(pasta, { recursive: true });
const clinicas = Array.from({ length: 10 }, (_, i) => ({
  id: 'clinica-' + i,
  timezone: 'America/Sao_Paulo',
  professionals: 3,
  quotaPerProfessional: 100,
  overageCents: 50
}));

fs.writeFileSync(path.join(pasta, 'clinicas.json'), JSON.stringify(clinicas));
const arquivo = fs.openSync(path.join(pasta, 'mensagens.json'), 'w');
const inicio = Date.parse('2027-01-01T12:00:00Z');
let lote = '[';

try {
  for (let i = quantidade - 1; i >= 0; i--) {
    const mensagem = {
      id: 'm-' + i,
      clinicId: 'clinica-' + (i % 10),
      patientPhone: 'FICTICIO-' + (i % 10000),
      from: i % 7 === 0 ? 'clinic' : 'patient',
      sentAt: new Date(inicio + i * 15000).toISOString()
    };
    lote += JSON.stringify(mensagem) + (i === 0 ? '' : ',');
    if (i % 10000 === 0) {
      fs.writeSync(arquivo, lote);
      lote = '';
    }
  }
  fs.writeSync(arquivo, lote + ']');
} finally {
  fs.closeSync(arquivo);
}

console.log(quantidade + ' mensagens fictícias geradas em ' + pasta);
