/**
 * Utilitário compartilhado de exportação CSV (UTF-8 com BOM e separador `;` para compatibilidade com Excel PT-BR).
 */

export function escaparCelulaCsv(valor) {
  if (valor === null || valor === undefined) return '';
  const raw = String(valor);
  const texto = /^[\t\r ]*[=+@]|^[\t\r ]*-(?![0-9]+([.,][0-9]+)?$)/.test(raw)
    ? `'${raw}`
    : raw;
  if (/[;"\r\n']/.test(texto)) {
    return `"${texto.replace(/"/g, '""')}"`;
  }
  return texto;
}

export function gerarCsv(colunas, linhas) {
  const cabecalho = colunas.map((c) => escaparCelulaCsv(c.header)).join(';');
  const corpo = (linhas || []).map((linha) =>
    colunas.map((c) => escaparCelulaCsv(c.accessor(linha))).join(';')
  );
  return [cabecalho, ...corpo].join('\r\n');
}

export function baixarCsv(nomeArquivo, conteudoCsv) {
  if (typeof document === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) {
    return false;
  }
  const blob = new Blob([`\uFEFF${conteudoCsv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', nomeArquivo);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
}

export function exportarRankingComparativoCsv(dadosClassificados = []) {
  const colunas = [
    { header: 'Rank', accessor: (r) => r.posicaoRankingRisco },
    { header: 'Unidade Regional', accessor: (r) => r.nome },
    { header: 'Regiao', accessor: (r) => r.regiao || '' },
    { header: 'Porte', accessor: (r) => r.porte },
    { header: 'Carteira Total', accessor: (r) => r.carteiraTotalClientes },
    { header: 'Saudavel', accessor: (r) => r.saudeCarteira?.saudavel ?? r.healthDistribution?.saudavel ?? 0 },
    { header: 'Atencao', accessor: (r) => r.saudeCarteira?.atencao ?? r.healthDistribution?.atencao ?? 0 },
    { header: 'Risco', accessor: (r) => r.saudeCarteira?.risco ?? r.healthDistribution?.risco ?? 0 },
    { header: 'Critico', accessor: (r) => r.saudeCarteira?.critico ?? r.healthDistribution?.critico ?? 0 },
    { header: 'Risco Bruto', accessor: (r) => r.riscoAbsolutoCalculado },
    { header: 'Taxa Risco Proporcional (%)', accessor: (r) => r.taxaRiscoProporcional },
    { header: 'Taxa Conversao Funil (%)', accessor: (r) => r.taxaConversaoFunil },
    { header: 'Engajamento Medio (%)', accessor: (r) => r.engajamentoMedio ?? '' },
    { header: 'Risco por 100k Receita', accessor: (r) => r.riscoPorReceita100k ?? '' },
    { header: 'Fatores de Risco', accessor: (r) => (Array.isArray(r.riscoDrivers) ? r.riscoDrivers.join(' | ') : '') }
  ];
  const csv = gerarCsv(colunas, dadosClassificados);
  const data = new Date().toISOString().slice(0, 10);
  baixarCsv(`comparativo-regionais-${data}.csv`, csv);
  return csv;
}

export function exportarTimelineClienteCsv(cliente, eventos = []) {
  const colunas = [
    { header: 'Cliente ID', accessor: () => cliente?.id || '' },
    { header: 'Cliente', accessor: () => cliente?.nome || '' },
    { header: 'Unidade', accessor: () => cliente?.unidadeNome || cliente?.tenantNome || '' },
    { header: 'Data/Hora', accessor: (e) => e.data || '' },
    { header: 'Tipo', accessor: (e) => e.tipo || e.titulo || '' },
    { header: 'Categoria', accessor: (e) => e.categoria || '' },
    { header: 'Valor', accessor: (e) => e.valor ?? '' },
    { header: 'Descricao', accessor: (e) => e.descricao || '' }
  ];
  const csv = gerarCsv(colunas, eventos);
  const slug = String(cliente?.id || 'cliente').toLowerCase().replace(/[^a-z0-9-_]/g, '-');
  baixarCsv(`timeline-${slug}.csv`, csv);
  return csv;
}
