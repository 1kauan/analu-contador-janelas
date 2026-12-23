const VINTE_QUATRO_HORAS = 24 * 60 * 60 * 1000;

function mesLocal(timestamp, formatador) {
  const partes = formatador.formatToParts(timestamp);
  const ano = partes.find(p => p.type === 'year').value;
  const mes = partes.find(p => p.type === 'month').value;
  return ano + '-' + mes;
}

function contarJanelas(mensagens, clinicas) {
  const clinicasPorId = new Map();
  const formatadores = new Map();

  for (const clinica of clinicas) {
    if (clinicasPorId.has(clinica.id)) {
      throw new Error('Clínica duplicada: ' + clinica.id);
    }
    for (const campo of ['professionals', 'quotaPerProfessional', 'overageCents']) {
      if (!Number.isSafeInteger(clinica[campo]) || clinica[campo] < 0) {
        throw new Error('Valor inválido para ' + campo + ' em ' + clinica.id);
      }
    }
    clinicasPorId.set(clinica.id, clinica);
    formatadores.set(clinica.id, new Intl.DateTimeFormat('en-CA', {
      timeZone: clinica.timezone, year: 'numeric', month: '2-digit'
    }));
  }

  // Descartar duplicatas e converter as datas antes da ordenação.
  const idsVistos = new Set();
  const pacientes = [];
  for (const mensagem of mensagens) {
    if (idsVistos.has(mensagem.id)) continue;
    idsVistos.add(mensagem.id);

    if (!clinicasPorId.has(mensagem.clinicId)) {
      throw new Error('Clínica desconhecida: ' + mensagem.clinicId);
    }
    if (mensagem.from !== 'patient' && mensagem.from !== 'clinic') {
      throw new Error('Remetente inválido: ' + mensagem.id);
    }
    const timestamp = Date.parse(mensagem.sentAt);
    if (!Number.isFinite(timestamp)) {
      throw new Error('Data inválida: ' + mensagem.id);
    }

    // Respostas e lembretes da clínica não alteram o último contato do paciente.
    if (mensagem.from === 'patient') {
      pacientes.push({ ...mensagem, timestamp });
    }
  }
  pacientes.sort((a, b) => a.timestamp - b.timestamp);

  const ultimasMensagens = new Map(); // Clínica -> paciente -> data
  const janelasPorClinica = new Map(); // Clínica -> mês -> quantidade
  for (const mensagem of pacientes) {
    const { clinicId, patientPhone, timestamp } = mensagem;

    if (!ultimasMensagens.has(clinicId)) {
      ultimasMensagens.set(clinicId, new Map());
    }
    const conversa = ultimasMensagens.get(clinicId);
    const anterior = conversa.get(patientPhone);

    // Exatamente 24h não abre uma janela nova.
    if (anterior === undefined || timestamp - anterior > VINTE_QUATRO_HORAS) {
      const mes = mesLocal(timestamp, formatadores.get(clinicId));
      if (!janelasPorClinica.has(clinicId)) {
        janelasPorClinica.set(clinicId, new Map());
      }
      const janelasPorMes = janelasPorClinica.get(clinicId);
      janelasPorMes.set(mes, (janelasPorMes.get(mes) || 0) + 1);
    }
    // Atualizar SEMPRE: a regra compara com a última mensagem do paciente.
    conversa.set(patientPhone, timestamp);
  }

  const relatorio = [];
  for (const [clinicId, janelasPorMes] of janelasPorClinica) {
    const clinica = clinicasPorId.get(clinicId);
    const quota = clinica.quotaPerProfessional * clinica.professionals;
    for (const [month, windows] of janelasPorMes) {
      const overage = Math.max(0, windows - quota);
      const overageCents = overage * clinica.overageCents;
      if (!Number.isSafeInteger(quota) || !Number.isSafeInteger(overageCents)) {
        throw new Error('Resultado excede o limite seguro de inteiros');
      }
      relatorio.push({ clinicId, month, windows, quota, overage, overageCents });
    }
  }

  // Ordem previsível, independentemente da ordem do arquivo de entrada.
  return relatorio.sort((a, b) =>
    a.clinicId.localeCompare(b.clinicId) || a.month.localeCompare(b.month)
  );
}

module.exports = { contarJanelas };
