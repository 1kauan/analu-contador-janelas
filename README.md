# Contador de janelas de conversa

Projeto para o desafio de backend da Analu: um programa de terminal que processa mensagens fictícias e calcula o consumo e a cobrança excedente mensal de cada clínica.

## Como executar

Requisito: Node.js 22 ou superior. Não há dependências externas.

```bash
npm test
npm start -- mensagens.json clinicas.json
```

Também é possível executar diretamente:

```bash
node cli.js mensagens.json clinicas.json
```

Saída do exemplo:

```json
[
  {
    "clinicId": "c1",
    "month": "2027-03",
    "windows": 3,
    "quota": 2,
    "overage": 1,
    "overageCents": 50
  }
]
```

Os arquivos de entrada são arrays JSON, um de mensagens e outro de clínicas. Os identificadores de pacientes no exemplo são artificiais.

## Decisões de implementação

- Escolhi JavaScript com Node.js para trabalhar com a linguagem que estudo e evitar dependências desnecessárias neste desafio.
- Primeiro elimino mensagens duplicadas usando seu identificador. Datas são convertidas em milissegundos e as mensagens dos pacientes são ordenadas cronologicamente.
- Para cada clínica, guardo o último horário de cada paciente em um Map. Uma janela é aberta na primeira mensagem do paciente ou quando passam estritamente mais de 24 horas desde a última. A clínica não inicia janelas nem altera esse relógio.
- Uso o horário absoluto para medir o intervalo e o fuso da clínica para decidir o mês de abertura. Uma mudança de mês por si só não cria nova janela.
- Multiplico a cota por profissional pela quantidade de profissionais e calculo o excedente somente quando o total de janelas passa da cota. Todos os valores monetários são inteiros em centavos.
- O relatório inclui apenas pares clínica/mês em que pelo menos uma janela foi aberta. Meses sem abertura não são materializados. IDs de mensagens são considerados únicos; caso haja repetição, fica a primeira ocorrência do arquivo. A configuração de profissionais é considerada fixa no período.

## Testes

```bash
npm test
```

Os testes usam o módulo nativo `node:test` e incluem início de conversa, intervalos de 23h59, 24h e 24h01, lembretes, mudança de mês/fuso, duplicatas, ordem incorreta e valores excedentes.

## Gerar dados de volume

```bash
npm run generate -- 1000000
npm start -- dados-gerados/mensagens.json dados-gerados/clinicas.json
```

O gerador cria dados artificiais em dez clínicas, em ordem cronológica invertida, sem depender de bases externas. O diretório gerado fica fora do Git.

Em um teste local com Node.js 24, 1 milhão de mensagens gerou 60 linhas e 857.142 janelas em aproximadamente 3,8 segundos, incluindo leitura, processamento e escrita do relatório. Esse tempo varia conforme a máquina.

O custo de ordenação é O(n log n); após ordenar, percorro as mensagens uma vez. A versão lê os arquivos inteiros na memória, portanto o uso de memória cresce com o volume. O processamento em streaming, integração real com WhatsApp, API incremental e mudanças de profissionais no mês ficaram fora do escopo para priorizar a regra principal e seus testes.

## Transparência

Versão de trabalho preparada com assistência de IA, permitida pelo desafio. A revisão e a compreensão do código pelo candidato são parte essencial antes da entrega.

[Enunciado oficial](https://github.com/analu-hq/jobs/blob/main/desafios/janelas-de-conversa.md)
