const { test } = require('node:test');
const assert = require('node:assert/strict');
const { contarJanelas } = require('./contador');

const clinica = {
  id: 'c1', timezone: 'America/Sao_Paulo',
  professionals: 2, quotaPerProfessional: 1, overageCents: 50
};
const m = (id, sentAt, from = 'patient', patientPhone = 'FICTICIO-A', clinicId = 'c1') =>
  ({ id, sentAt, from, patientPhone, clinicId });

function total(mensagens) {
  return contarJanelas(mensagens, [clinica]).reduce((soma, linha) => soma + linha.windows, 0);
}

test('primeira mensagem do paciente abre uma janela', () => {
  assert.equal(total([m('1', '2027-03-01T09:00:00-03:00')]), 1);
});

test('23h59 depois não abre outra janela', () => {
  assert.equal(total([
    m('1', '2027-03-01T09:00:00-03:00'),
    m('2', '2027-03-02T08:59:00-03:00')
  ]), 1);
});

test('exatamente 24h não abre outra janela', () => {
  assert.equal(total([
    m('1', '2027-03-01T09:00:00-03:00'),
    m('2', '2027-03-02T09:00:00-03:00')
  ]), 1);
});

test('24h01 depois abre outra janela', () => {
  assert.equal(total([
    m('1', '2027-03-01T09:00:00-03:00'),
    m('2', '2027-03-02T09:01:00-03:00')
  ]), 2);
});

test('o intervalo é medido desde a última mensagem do paciente, não desde a abertura', () => {
  assert.equal(total([
    m('1', '2027-03-01T09:00:00-03:00'),
    m('2', '2027-03-02T08:00:00-03:00'),
    m('3', '2027-03-03T07:00:00-03:00')
  ]), 1);
});

test('mensagem exclusiva da clínica não abre janela', () => {
  assert.deepEqual(contarJanelas([m('1', '2027-03-01T09:00:00-03:00', 'clinic')], [clinica]), []);
});

test('resposta a lembrete abre janela se paciente estava inativo há mais de 24h', () => {
  assert.equal(total([
    m('1', '2027-03-01T09:00:00-03:00'),
    m('2', '2027-03-02T10:00:00-03:00', 'clinic'),
    m('3', '2027-03-02T10:01:00-03:00')
  ]), 2);
});

test('primeira resposta do paciente a lembrete abre uma janela', () => {
  assert.equal(total([
    m('1', '2027-03-01T09:00:00-03:00', 'clinic'),
    m('2', '2027-03-01T09:01:00-03:00')
  ]), 1);
});

test('às 23h do dia 31 em São Paulo ainda pertence a março', () => {
  const linhas = contarJanelas([
    m('1', '2027-04-01T02:00:00Z'),
    m('2', '2027-04-01T03:00:00Z', 'patient', 'FICTICIO-B')
  ], [clinica]);
  assert.deepEqual(linhas.map(l => [l.month, l.windows]), [['2027-03', 1], ['2027-04', 1]]);
});

test('a mudança de mês não reinicia a conversa', () => {
  assert.equal(total([
    m('1', '2027-03-31T23:00:00-03:00'),
    m('2', '2027-04-01T00:00:00-03:00')
  ]), 1);
});

test('ordenar mensagens fora de ordem antes de contar', () => {
  assert.equal(total([
    m('2', '2027-03-02T10:00:00-03:00'),
    m('1', '2027-03-01T09:00:00-03:00')
  ]), 2);
});

test('uma mensagem repetida com o mesmo id é ignorada', () => {
  const primeira = m('1', '2027-03-01T09:00:00-03:00');
  assert.equal(total([primeira, m('2', '2027-03-02T10:00:00-03:00'), primeira]), 2);
});

test('pacientes e clínicas são conversas independentes', () => {
  const outra = { ...clinica, id: 'c2' };
  const linhas = contarJanelas([
    m('1', '2027-03-01T09:00:00-03:00'),
    m('2', '2027-03-01T09:00:00-03:00', 'patient', 'FICTICIO-B'),
    m('3', '2027-03-01T09:00:00-03:00', 'patient', 'FICTICIO-A', 'c2')
  ], [clinica, outra]);
  assert.deepEqual(linhas.map(l => [l.clinicId, l.windows]), [['c1', 2], ['c2', 1]]);
});

test('quota e excedente são inteiros em centavos', () => {
  assert.deepEqual(contarJanelas([
    m('1', '2027-03-01T09:00:00-03:00'),
    m('2', '2027-03-02T10:00:00-03:00'),
    m('3', '2027-03-03T11:00:00-03:00')
  ], [clinica]), [{
    clinicId: 'c1', month: '2027-03', windows: 3, quota: 2, overage: 1, overageCents: 50
  }]);
});

test('abaixo da cota, nunca cobra valor negativo', () => {
  const [linha] = contarJanelas([m('1', '2027-03-01T09:00:00-03:00')], [clinica]);
  assert.equal(linha.overage, 0);
  assert.equal(linha.overageCents, 0);
});

test('sem mensagens, não há janelas', () => {
  assert.deepEqual(contarJanelas([], [clinica]), []);
});

test('clínica desconhecida e data incorreta geram erros', () => {
  assert.throws(() => total([m('1', '2027-03-01T09:00:00Z', 'patient', 'A', 'inexistente')]), /desconhecida/);
  assert.throws(() => total([m('1', 'inválida')]), /Data inválida/);
});

test('ID repetido não conta novamente mesmo com data divergente', () => {
  assert.equal(total([
    m('1', '2027-03-01T09:00:00-03:00'),
    m('1', '2027-03-03T09:00:00-03:00')
  ]), 1);
});
