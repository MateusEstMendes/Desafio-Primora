import assert from 'node:assert/strict';
import fs from 'node:fs';
import { escaparCelulaCsv } from './src/utils/csvExport.js';
import {
  calcularRiscoAbsoluto,
  calcularTaxaRiscoProporcional,
  calcularTaxaConversaoFunil,
  calcularRiscoPorReceita,
  classificarUnidadesPorRisco,
  agruparEventosPorDia
} from './src/utils/metrics.js';
import { lerEstadoUrl } from './src/utils/urlSync.js';
import { normalizarValorNumericoEvento, mapearClienteDoSupabase } from './src/services/supabaseSync.js';
import { gerarProximoIdCliente } from './src/utils/clienteStorage.js';
import { obterOrigensPermitidas } from './api/_cors.js';

const dataset = JSON.parse(fs.readFileSync(new URL('./server/data/dataset_painel_multitenant.json', import.meta.url), 'utf-8'));

console.log('🧪 Iniciando Verificação de Cálculos do Painel Vetor...\n');

// Teste 1: Risco Absoluto
const saudeTeste = { saudavel: 960, atencao: 140, risco: 70, critico: 30 };
const riscoAbs = calcularRiscoAbsoluto(saudeTeste);
assert.equal(riscoAbs, 100);
console.log(`✅ Teste 1: Risco Absoluto = ${riscoAbs} clientes (Passou)`);

// Teste 2: Taxa Proporcional de Risco
const taxaRiscoSudeste = calcularTaxaRiscoProporcional(saudeTeste, 1200);
assert.equal(taxaRiscoSudeste, 8.33);
console.log(`✅ Teste 2: Taxa Proporcional Sudeste = ${taxaRiscoSudeste}% (Passou)`);

const saudeCO = { saudavel: 80, atencao: 35, risco: 22, critico: 13 };
const taxaRiscoCO = calcularTaxaRiscoProporcional(saudeCO, 150);
assert.equal(taxaRiscoCO, 23.33);
console.log(`✅ Teste 3: Taxa Proporcional Centro-Oeste = ${taxaRiscoCO}% (Passou)`);

// Teste 4: Funil Comercial
const funilTeste = { gerada: 450, vista: 380, sucesso: 285 };
const taxaConversao = calcularTaxaConversaoFunil(funilTeste);
assert.equal(taxaConversao, 63.33);
console.log(`✅ Teste 4: Taxa Conversão Funil = ${taxaConversao}% (Passou)`);

// Teste 5: Ranking
const ranking = classificarUnidadesPorRisco(dataset.tenants);
assert.equal(ranking[0].id, 'tenant-centro-oeste');
console.log(`✅ Teste 5: 1º Lugar no Ranking de Criticidade = ${ranking[0].nome} (${ranking[0].taxaRiscoProporcional}%) (Passou)`);

// Teste 6: Normalização alternativa por receita
assert.equal(calcularRiscoPorReceita(saudeCO, 1000000), 3.5);
assert.equal(calcularRiscoPorReceita(saudeCO, null), null);
console.log('✅ Teste 6: Normalização de risco por receita (Passou)');

// Teste 7: Agrupamento de eventos por dia (incluindo ordenação e data inválida)
const grupos = agruparEventosPorDia([
  { id: '4', data: 'data-invalida', tipo: 'Sem data' },
  { id: '2', data: '2026-10-15T16:00:00Z', tipo: 'Segundo do dia' },
  { id: '1', data: '2026-10-15T09:00:00Z', tipo: 'Primeiro do dia' },
  { id: '3', data: '2026-10-18T11:00:00Z', tipo: 'Outro dia' }
]);
assert.equal(grupos.length, 3);
assert.equal(grupos[0].eventos.length, 2);
assert.equal(grupos[0].eventos[0].id, '1');
assert.equal(grupos[1].eventos.length, 1);
assert.equal(grupos[2].diaChave, 'sem-data');
console.log('✅ Teste 7: Agrupamento cronológico de eventos por dia (Passou)');

// Teste 8: Leitura de estado na URL
assert.deepEqual(lerEstadoUrl('?tab=comparativo&tenant=tenant-sul'), {
  tab: 'comparativo',
  tenantId: 'tenant-sul'
});
assert.deepEqual(lerEstadoUrl('?tab=invalida&tenant='), {
  tab: 'visao-geral',
  tenantId: 'todos'
});
console.log('✅ Teste 8: Leitura e sanitização de estado na URL (Passou)');

// Teste 9: Normalização numérica de valor de evento para Supabase
assert.equal(normalizarValorNumericoEvento('R$ 45.000,50 / ano'), 45000.5);
assert.equal(normalizarValorNumericoEvento('R$ 45.000 / ano'), 45000);
assert.equal(normalizarValorNumericoEvento('R$ 1.200.000'), 1200000);
assert.equal(normalizarValorNumericoEvento(''), null);
assert.equal(normalizarValorNumericoEvento(1200), 1200);
console.log('✅ Teste 9: Normalização numérica de valor de evento (Passou)');

// Teste 10: Mapeamento relacional do Supabase para formato do painel
const mapeado = mapearClienteDoSupabase({
  id: 'CLI-099',
  nome: 'Cliente Nuvem Ltda',
  tenant_id: 'tenant-sudeste',
  unidade_nome: 'Unidade Sudeste (Matriz)',
  segmento: 'Varejo',
  status_saude: 'Saudável',
  score_saude_atual: 88,
  tempo_contrato_meses: 12,
  ticket_medio_mensal: 'R$ 15.000,00',
  ativo: true,
  historicoScore: [{ periodo: 'Out/2026', score: 88 }],
  eventos: [{ id: 'EVT-9', data: '2026-10-15T10:00:00Z', tipo: 'Check-in', categoria: 'sucesso', descricao: 'OK', valor: 15000 }]
});
assert.equal(mapeado.tenantId, 'tenant-sudeste');
assert.equal(mapeado.scoreSaudeAtual, 88);
assert.equal(mapeado.historicoScore.length, 1);
assert.equal(mapeado.eventos.length, 1);
assert.equal(mapearClienteDoSupabase(null), null);
console.log('✅ Teste 10: Mapeamento relacional Supabase -> Painel (Passou)');

// Teste 11: Geração de IDs resistentes a colisão e allowlist CORS da API
const idA = gerarProximoIdCliente([{ id: 'CLI-001' }]);
const idB = gerarProximoIdCliente([{ id: 'CLI-001' }, { id: idA }]);
assert.match(idA, /^CLI-[A-Z0-9]+$/);
assert.notEqual(idA, idB);
assert.ok(obterOrigensPermitidas().includes('https://desafio-primora.vercel.app'));
console.log('✅ Teste 11: IDs sem colisão e allowlist CORS (Passou)');

// Teste 12: Neutralização de CSV Formula Injection preservando números negativos
assert.equal(escaparCelulaCsv('=cmd|calc'), `"'=cmd|calc"`);
assert.equal(escaparCelulaCsv('+HYPERLINK("http://x")'), `"' +HYPERLINK(""http://x"")"`.replace("' +", "'+"));
assert.equal(escaparCelulaCsv('@SUM(1,2)'), `"'@SUM(1,2)"`);
assert.equal(escaparCelulaCsv('-12.5'), '-12.5');
console.log('✅ Teste 12: Sanitização de fórmulas CSV (Passou)');

console.log('\n🎉 Todos os cálculos e utilitários foram validados com 100% de sucesso!');
