import {
  calcularTaxaConversaoFunil,
  calcularTaxaVisualizacaoFunil,
  classificarUnidadesPorRisco,
  formatarNumero
} from '../src/utils/metrics.js';

export const percentual = (valor) => `${valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;
export const variacao = (valor, unidade) => `${valor > 0 ? '+' : ''}${formatarNumero(valor)} ${unidade}`;

export const meses = ['Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov'];
export const tendencias = meses.map((mes, i) => ({
  mes,
  engajamento: [58, 64, 62, 71, 74, 78][i],
  conversao: [24, 26, 25, 30, 32, 35][i],
  score: [76, 64, 35, 49, 62, 72][i]
}));

export const regioes = classificarUnidadesPorRisco([
  { id: 'tenant-sudeste', nome: 'Sudeste', carteiraTotalClientes: 900, saudeCarteira: { saudavel: 690, atencao: 102, risco: 72, critico: 36 }, historico: [65, 68, 65, 73, 79, 83] },
  { id: 'tenant-sul', nome: 'Sul', carteiraTotalClientes: 520, saudeCarteira: { saudavel: 414, atencao: 54, risco: 34, critico: 18 }, historico: [61, 67, 71, 70, 75, 76] },
  { id: 'tenant-nordeste', nome: 'Nordeste', carteiraTotalClientes: 400, saudeCarteira: { saudavel: 235, atencao: 69, risco: 65, critico: 31 }, historico: [43, 51, 48, 56, 65, 71] },
  { id: 'tenant-centro-oeste', nome: 'Centro-Oeste', carteiraTotalClientes: 250, saudeCarteira: { saudavel: 166, atencao: 39, risco: 30, critico: 15 }, historico: [63, 60, 64, 62, 57, 56] }
]);

export const categoriasSaude = [
  { id: 'saudavel', nome: 'Saudável', cor: 'var(--status-success)' },
  { id: 'atencao', nome: 'Atenção', cor: 'var(--status-warning)' },
  { id: 'risco', nome: 'Risco', cor: 'var(--status-risk)' },
  { id: 'critico', nome: 'Crítico', cor: 'var(--status-critical)' }
];

const funil = { gerada: 1200, vista: 820, sucesso: 420 };
export const etapas = [
  { nome: 'Geradas', valor: funil.gerada, taxa: 100, cor: 'var(--brand-primary)' },
  { nome: 'Vistas', valor: funil.vista, taxa: calcularTaxaVisualizacaoFunil(funil), cor: 'var(--brand-cyan)' },
  { nome: 'Com sucesso', valor: funil.sucesso, taxa: calcularTaxaConversaoFunil(funil), cor: 'var(--status-success)' }
].map((etapa, i, lista) => ({
  ...etapa,
  perda: i === 0 ? null : lista[i - 1].valor - etapa.valor,
  taxaSobreAnterior: i === 0 ? null : (etapa.valor / lista[i - 1].valor) * 100
}));

export const naturezas = [
  { id: 'operacional', nome: 'Operacional', cor: 'var(--brand-primary)' },
  { id: 'suporte', nome: 'Suporte', cor: 'var(--brand-cyan)' },
  { id: 'alerta', nome: 'Alerta', cor: 'var(--status-warning)' }
];

export const eventos = [
  { mes: 'Jun', data: '12/06', natureza: 'operacional', titulo: 'Treinamento concluído' },
  { mes: 'Jul', data: '08/07', natureza: 'suporte', titulo: 'Chamado de integração' },
  { mes: 'Ago', data: '15/08', natureza: 'alerta', titulo: 'Queda de uso registrada' },
  { mes: 'Ago', data: '23/08', natureza: 'suporte', titulo: 'Revisão de acesso' },
  { mes: 'Set', data: '10/09', natureza: 'operacional', titulo: 'Plano de recuperação iniciado' },
  { mes: 'Out', data: '16/10', natureza: 'suporte', titulo: 'Acompanhamento da integração' },
  { mes: 'Nov', data: '07/11', natureza: 'operacional', titulo: 'Revisão mensal concluída' }
];
