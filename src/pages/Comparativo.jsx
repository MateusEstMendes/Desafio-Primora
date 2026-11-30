import { useChartMotion, activeChartDot } from '../utils/chartMotion';
import React, { useId, useMemo, useState } from 'react';
import { m, AnimatePresence } from 'motion/react';
import { Table, Tooltip } from 'antd';
import SegmentedPill from '../components/SegmentedPill';
import ExecutiveChartTooltip, { usePieSliceRenderer } from '../components/ExecutiveChartTooltip';
import { InfoCircleOutlined, DownOutlined, UpOutlined, DownloadOutlined } from '@ant-design/icons';
import { EXECUTIVE_EASE } from '../components/MotionPrimitives';
import { ExecutiveKpiGrid, ExecutivePanel } from '../components/ExecutiveKpiGrid';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ComposedChart,
  Line,
  PieChart,
  Pie,
  Cell,
  ReferenceLine
} from 'recharts';
import {
  classificarUnidadesPorRisco,
  calcularRiscoPorReceita,
  formatarNumero,
  formatarPercentual
} from '../utils/metrics';
import { getRiskSemanticTokens, getRegionalColors } from '../utils/themeTokens';
import { useChartAutoReset } from '../utils/useChartAutoReset';
import { exportarRankingComparativoCsv } from '../utils/csvExport';
import '../components/componentsCSS/Comparativo.css';

const categoriasCarteira = [
  { id: 'saudavel', rotulo: 'Saudável', cor: 'var(--status-success)' },
  { id: 'atencao', rotulo: 'Atenção', cor: 'var(--status-warning)' },
  { id: 'risco', rotulo: 'Risco', cor: 'var(--status-risk)' },
  { id: 'critico', rotulo: 'Crítico', cor: 'var(--status-critical)' }
];

function ComposicaoCarteira({ regionais, selectedTenantId }) {
  const selecionada = regionais.find((regional) => regional.id === selectedTenantId);
  const recorte = selecionada ? [selecionada] : regionais;
  const total = recorte.reduce((soma, regional) => soma + regional.carteiraTotalClientes, 0);
  const categorias = categoriasCarteira.map((categoria) => ({
    ...categoria,
    quantidade: recorte.reduce((soma, regional) => {
      const distribuicao = regional.saudeCarteira ?? regional.healthDistribution;
      return soma + (distribuicao?.[categoria.id] ?? 0);
    }, 0)
  }));
  const classificadas = categorias.reduce((soma, categoria) => soma + categoria.quantidade, 0);
  const base = Math.max(total, classificadas);

  if (classificadas < total) {
    categorias.push({
      id: 'sem-classificacao',
      rotulo: 'Sem classificação',
      cor: 'var(--text-muted)',
      quantidade: total - classificadas
    });
  }

  return (
    <ExecutivePanel className="flat-card carteira-composicao" delay={0.04} aria-labelledby="carteira-composicao-heading">
      <div className="flat-card-header">
        <h2 id="carteira-composicao-heading" className="flat-card-title">Composição da carteira</h2>
        <p className="carteira-composicao-contexto">
          {selecionada ? selecionada.regiao || selecionada.nome : 'Todas as regionais'}
          {' · '}
          <strong className="tabular-nums">{formatarNumero(total)} {total === 1 ? 'conta' : 'contas'}</strong>
        </p>
      </div>
      {base > 0 ? (
        <>
          <div className="carteira-composicao-barra" aria-hidden="true">
            {categorias.filter(({ quantidade }) => quantidade > 0).map(({ id, cor, quantidade }) => (
              <span key={id} style={{ flex: quantidade, backgroundColor: cor }} />
            ))}
          </div>
          <ul className="carteira-composicao-legenda">
            {categorias.map(({ id, cor, rotulo, quantidade }) => (
              <li key={id}>
                <span className="carteira-composicao-categoria">
                  <span className="carteira-composicao-amostra" style={{ backgroundColor: cor }} aria-hidden="true" />
                  {rotulo}
                </span>
                <strong className="tabular-nums">{formatarPercentual(quantidade / base * 100)}</strong>
                <span>{formatarNumero(quantidade)} {quantidade === 1 ? 'conta' : 'contas'}</span>
              </li>
            ))}
          </ul>
          {classificadas > total && (
            <p className="carteira-composicao-nota">Percentuais sobre as {formatarNumero(classificadas)} classificações informadas. A soma das categorias supera o total da carteira.</p>
          )}
        </>
      ) : <p className="carteira-composicao-nota">Nenhuma conta no recorte selecionado.</p>}
    </ExecutivePanel>
  );
}

function normalizarPorteFiltro(porte) {
  return String(porte || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function renderThresholdPillLabel(text, themeTokens) {
  return ({ viewBox }) => {
    if (!viewBox || typeof viewBox.y !== 'number') return null;
    const width = Math.max(0, viewBox.width || 0);
    const pillW = Math.round(text.length * 6.3 + 14);
    const pillH = 18;
    const x = viewBox.x + Math.max(0, width - pillW - 4);
    const y = viewBox.y - pillH - 4;
    return (
      <g pointerEvents="none">
        <rect
          x={x}
          y={y}
          width={pillW}
          height={pillH}
          rx={6}
          fill={themeTokens.bgSurface}
          fillOpacity={0.95}
          stroke={themeTokens.statusCriticalBorder}
          strokeWidth={1}
        />
        <text
          x={x + pillW / 2}
          y={y + 12.5}
          textAnchor="middle"
          fill={themeTokens.statusCriticalText}
          fontSize={10.5}
          fontWeight={600}
        >
          {text}
        </text>
      </g>
    );
  };
}

export default function Comparativo({
  dataset,
  isMobile = false,
  selectedTenantId = 'todos',
  onSelectTenant,
  themeTokens,
}) {
  const barGradId = useId().replace(/:/g, '');
  const chartMotion = useChartMotion();
  const mainChartReset = useChartAutoReset(3000);
  const donutReset = useChartAutoReset(3000);
  const [tipoGrafico, setTipoGrafico] = useState('composto');
  const [modoDonut, setModoDonut] = useState('risco'); // 'risco' ou 'carteira'
  const [baseNormalizacao, setBaseNormalizacao] = useState('clientes'); // 'clientes' ou 'receita'
  const [showRationale, setShowRationale] = useState(false);
  const [expandedCardIds, setExpandedCardIds] = useState(() => new Set());

  const toggleCardExpanded = (id, e) => {
    if (e) e.stopPropagation();
    setExpandedCardIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const pieSliceRenderer = usePieSliceRenderer(selectedTenantId, donutReset.tooltipProps.active === false);
  const tenants = useMemo(() => dataset?.tenants || [], [dataset?.tenants]);

  const temReceitaDisponivel = useMemo(
    () => tenants.some((t) => typeof t.receitaCarteira90d === 'number' && t.receitaCarteira90d > 0),
    [tenants]
  );

  const dadosClassificados = useMemo(() => {
    const base = classificarUnidadesPorRisco(tenants).map((t) => ({
      ...t,
      riscoPorReceita100k: calcularRiscoPorReceita(t.saudeCarteira || t.healthDistribution, t.receitaCarteira90d)
    }));
    if (baseNormalizacao === 'receita' && temReceitaDisponivel) {
      base.sort((a, b) => (b.riscoPorReceita100k ?? -1) - (a.riscoPorReceita100k ?? -1));
      return base.map((item, idx) => ({ ...item, posicaoRankingRisco: idx + 1 }));
    }
    return base;
  }, [tenants, baseNormalizacao, temReceitaDisponivel]);

  // Paleta categórica neutra (sem colidir com vermelho/amarelo de status de risco)
  const regionalColors = useMemo(
    () => getRegionalColors(themeTokens),
    [themeTokens]
  );

  // Dados para o Donut Financeiro de Concentração Regional
  const donutRegionalData = useMemo(() => {
    const totalRisco = dadosClassificados.reduce((acc, d) => acc + d.riscoAbsolutoCalculado, 0);
    const totalCarteira = dadosClassificados.reduce((acc, d) => acc + d.carteiraTotalClientes, 0);
    const denominador = modoDonut === 'risco' ? totalRisco : totalCarteira;

    const slices = dadosClassificados.map((d) => {
      const val = modoDonut === 'risco' ? d.riscoAbsolutoCalculado : d.carteiraTotalClientes;
      const pct = denominador > 0 ? Number(((val / denominador) * 100).toFixed(1)) : 0;
      return {
        id: d.id,
        name: d.nome.replace('Unidade ', '').replace(' (Matriz)', ''),
        porte: d.porte,
        value: val,
        pct,
        color: regionalColors[d.id] || themeTokens.brandPrimary
      };
    });

    // Ordenar da maior fatia para a menor
    slices.sort((a, b) => b.value - a.value);

    return {
      total: denominador,
      slices
    };
  }, [dadosClassificados, modoDonut, regionalColors, themeTokens]);

  const columns = [
    {
      title: 'Rank',
      dataIndex: 'posicaoRankingRisco',
      key: 'posicaoRankingRisco',
      width: 85,
      sorter: (a, b) => a.posicaoRankingRisco - b.posicaoRankingRisco,
      defaultSortOrder: 'ascend',
      render: (pos, record) => {
        const isCrit = record.taxaRiscoProporcional >= 20;
        const isWarn = record.taxaRiscoProporcional >= 10 && !isCrit;
        return (
          <span
            className={`geo-badge ${
              isCrit
                ? 'geo-badge--critical'
                : isWarn
                ? 'geo-badge--warning'
                : 'geo-badge--success'
            }`}
          >
            #{pos}º
          </span>
        );
      }
    },
    {
      title: 'Unidade Regional',
      dataIndex: 'nome',
      key: 'nome',
      width: 210,
      render: (nome, record) => {
        const isFocused = selectedTenantId === record.id;
        return (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="chart-legend-button"
                style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-primary)' }}
                aria-pressed={isFocused}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectTenant(isFocused ? 'todos' : record.id);
                }}
              >
                {nome}
              </button>
              {isFocused && <span className="geo-badge geo-badge--brand">Em Foco</span>}
            </div>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              Região {record.regiao || '—'}
            </span>
            {Array.isArray(record.riscoDrivers) && record.riscoDrivers.length > 0 && (
              <div style={{ fontSize: 11, color: 'var(--status-warning-text)', marginTop: 2 }}>
                {record.riscoDrivers[0]}
              </div>
            )}
          </div>
        );
      }
    },
    {
      title: 'Porte',
      dataIndex: 'porte',
      key: 'porte',
      width: 95,
      filters: [
        { text: 'Grande', value: 'grande' },
        { text: 'Médio', value: 'media' },
        { text: 'Médio-Pequeno', value: 'media-pequena' },
        { text: 'Pequeno', value: 'pequena' }
      ],
      onFilter: (value, record) => {
        const norm = normalizarPorteFiltro(record.porte);
        if (value === 'media') return norm === 'medio' || norm === 'media';
        if (value === 'pequena') return norm === 'pequeno' || norm === 'pequena';
        if (value === 'media-pequena') return norm === 'media-pequena' || norm === 'medio-pequeno';
        return norm === value;
      },
      render: (porte) => <span className="geo-badge">{porte}</span>
    },
    {
      title: 'Carteira',
      dataIndex: 'carteiraTotalClientes',
      key: 'carteiraTotalClientes',
      width: 110,
      align: 'right',
      sorter: (a, b) => a.carteiraTotalClientes - b.carteiraTotalClientes,
      render: (total) => (
        <span className="tabular-nums" style={{ fontWeight: 600 }}>
          {formatarNumero(total)}
        </span>
      )
    },
    {
      title: 'Saudável / Atenção',
      key: 'saudavelAtencao',
      width: 145,
      align: 'right',
      render: (_, record) => (
        <span className="tabular-nums" style={{ fontSize: 11 }}>
          <strong style={{ color: 'var(--status-success-text)' }}>
            {formatarNumero(record.saudeCarteira?.saudavel)}
          </strong>{' '}
          /{' '}
          <span style={{ color: 'var(--status-warning-text)' }}>
            {formatarNumero(record.saudeCarteira?.atencao)}
          </span>
        </span>
      )
    },
    {
      title: (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <span>Risco Bruto</span>
          <Tooltip title="Soma de Risco + Crítico em quantidade absoluta de contas.">
            <span
              tabIndex={0}
              role="img"
              aria-label="Informação sobre Risco Bruto: Soma de Risco + Crítico em quantidade absoluta de contas."
              style={{ display: 'inline-flex', cursor: 'help' }}
            >
              <InfoCircleOutlined style={{ color: 'var(--text-muted)' }} />
            </span>
          </Tooltip>
        </span>
      ),
      dataIndex: 'riscoAbsolutoCalculado',
      key: 'riscoAbsolutoCalculado',
      width: 140,
      align: 'right',
      sorter: (a, b) => a.riscoAbsolutoCalculado - b.riscoAbsolutoCalculado,
      render: (risco, record) => (
        <div className="tabular-nums">
          <strong style={{ color: 'var(--status-critical-text)' }}>{formatarNumero(risco)}</strong>
          <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 4 }}>
            ({record.saudeCarteira?.risco} risco · {record.saudeCarteira?.critico} crítico)
          </span>
        </div>
      )
    },
    {
      title: (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <span>Taxa de Risco (%)</span>
          <Tooltip title="Fórmula: ((Risco + Crítico) / Carteira Total) × 100.">
            <span
              tabIndex={0}
              role="img"
              aria-label="Informação sobre Taxa de Risco (%): Fórmula ((Risco + Crítico) / Carteira Total) × 100."
              style={{ display: 'inline-flex', cursor: 'help' }}
            >
              <InfoCircleOutlined style={{ color: 'var(--text-muted)' }} />
            </span>
          </Tooltip>
        </span>
      ),
      dataIndex: 'taxaRiscoProporcional',
      key: 'taxaRiscoProporcional',
      width: 145,
      align: 'right',
      sorter: (a, b) => a.taxaRiscoProporcional - b.taxaRiscoProporcional,
      render: (taxa, record) => {
        const sem = getRiskSemanticTokens(taxa, themeTokens);
        return (
          <div>
            <span className="tabular-nums" style={{ fontWeight: 700, color: sem.color }}>
              {sem.symbol} {formatarPercentual(taxa)}
            </span>
            {baseNormalizacao === 'receita' && record.riscoPorReceita100k !== null && (
              <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }} className="tabular-nums">
                {record.riscoPorReceita100k.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} / R$100k
              </div>
            )}
          </div>
        );
      }
    },
    {
      title: 'Funil (90d)',
      dataIndex: 'taxaConversaoFunil',
      key: 'taxaConversaoFunil',
      width: 135,
      align: 'right',
      sorter: (a, b) => a.taxaConversaoFunil - b.taxaConversaoFunil,
      render: (taxa, record) => (
        <div className="tabular-nums">
          <strong style={{ color: 'var(--brand-cyan-text)' }}>{formatarPercentual(taxa)}</strong>
          <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 4 }}>
            ({record.funnel90d?.sucesso}/{record.funnel90d?.gerada})
          </span>
        </div>
      )
    },
    {
      title: 'Engajamento',
      dataIndex: 'engajamentoMedio',
      key: 'engajamentoMedio',
      width: 100,
      align: 'right',
      sorter: (a, b) => a.engajamentoMedio - b.engajamentoMedio,
      render: (eng) => (
        <span className="tabular-nums" style={{ fontWeight: 600 }}>
          {formatarPercentual(eng)}
        </span>
      )
    },
    {
      title: 'Status',
      key: 'acao',
      width: 155,
      render: (_, record) => {
        const sem = getRiskSemanticTokens(record.taxaRiscoProporcional, themeTokens);
        const cls =
          record.taxaRiscoProporcional >= 20
            ? 'geo-badge--critical'
            : record.taxaRiscoProporcional >= 10
            ? 'geo-badge--warning'
            : 'geo-badge--success';
        return (
          <span className={`geo-badge ${cls}`}>
            {sem.symbol} {sem.actionLabel}
          </span>
        );
      }
    }
  ];

  const dadosGrafico = useMemo(() => {
    return dadosClassificados.map((d) => ({
      id: d.id,
      nome: d.nome.replace('Unidade ', '').replace(' (Matriz)', ''),
      porte: d.porte,
      riscoAbsoluto: d.riscoAbsolutoCalculado,
      taxaRiscoProporcional: d.taxaRiscoProporcional,
      carteiraTotal: d.carteiraTotalClientes,
      sucessoFunil: d.taxaConversaoFunil
    }));
  }, [dadosClassificados]);

  const comparativoKpis = useMemo(() => {
    if (!dadosClassificados.length) return [];
    const maior = dadosClassificados[0];
    const menor = dadosClassificados[dadosClassificados.length - 1];
    const totalContas = dadosClassificados.reduce((acc, u) => acc + u.carteiraTotalClientes, 0);
    const mediaConversao =
      dadosClassificados.reduce((acc, u) => acc + u.taxaConversaoFunil, 0) / dadosClassificados.length;

    const usandoReceita = baseNormalizacao === 'receita' && temReceitaDisponivel;
    return [
      {
        title: 'Maior exposição',
        tone: 'negative',
        ...(usandoReceita && maior.riscoPorReceita100k !== null
          ? {
              displayValue: `${maior.riscoPorReceita100k.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/100k`,
              note: `${maior.nome.replace('Unidade ', '').replace(' (Matriz)', '')} · R$`
            }
          : {
              rawValue: maior.taxaRiscoProporcional,
              isPercent: true,
              note: maior.nome.replace('Unidade ', '').replace(' (Matriz)', '')
            }),
        color: themeTokens.statusCritical
      },
      {
        title: 'Melhor benchmark',
        tone: 'positive',
        ...(usandoReceita && menor.riscoPorReceita100k !== null
          ? {
              displayValue: `${menor.riscoPorReceita100k.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/100k`,
              note: `${menor.nome.replace('Unidade ', '').replace(' (Matriz)', '')} · R$`
            }
          : {
              rawValue: menor.taxaRiscoProporcional,
              isPercent: true,
              note: menor.nome.replace('Unidade ', '').replace(' (Matriz)', '')
            }),
        color: themeTokens.statusSuccess
      },
      {
        title: 'Conversão média',
        rawValue: mediaConversao,
        isPercent: true,
        note: 'Funil 90 dias',
        color: themeTokens.brandCyan
      },
      {
        title: 'Contas auditadas',
        rawValue: totalContas,
        isPercent: false,
        note: `${dadosClassificados.length} regionais`,
        color: themeTokens.brandPrimary
      }
    ];
  }, [dadosClassificados, themeTokens, baseNormalizacao, temReceitaDisponivel]);

  return (
    <div className="comparativo-container">
      <ExecutiveKpiGrid metrics={comparativoKpis} ariaLabel="Indicadores táticos comparativos" />
      <ComposicaoCarteira regionais={tenants} selectedTenantId={selectedTenantId} />

      {/* 1. PAINEL ANALÍTICO DUPLO: GRÁFICO DE ESCALAS + DONUT DE CONCENTRAÇÃO REGIONAL */}
      <div className="comparativo-top-charts-grid">
        {/* Esquerda: Contraste Volume Bruto vs. Taxa Proporcional (%) */}
        <ExecutivePanel className="flat-card" delay={0.08} aria-labelledby="comparativo-chart-heading">
          <div className="flat-card-header">
            <h2 id="comparativo-chart-heading" className="flat-card-title">
              Risco Absoluto vs. Taxa Proporcional (%)
            </h2>

            <SegmentedPill
              size="sm"
              ariaLabel="Tipo de gráfico comparativo"
              value={tipoGrafico}
              onChange={setTipoGrafico}
              options={[
                { value: 'composto', label: 'Volume vs %' },
                { value: 'barras', label: 'Taxas (%)' }
              ]}
            />
          </div>

          <div
            className="comparativo-chart-legend"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '6px 14px',
              marginBottom: 8,
              fontSize: 12,
              fontWeight: 500,
              color: themeTokens.textSecondary
            }}
          >
            {tipoGrafico === 'composto' ? (
              <>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: themeTokens.brandPrimary, opacity: 0.85 }} aria-hidden="true" />
                  <span>Risco Bruto (Contas)</span>
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 14, height: 2.5, borderRadius: 2, backgroundColor: themeTokens.statusCritical }} aria-hidden="true" />
                  <span>Taxa Proporcional (%)</span>
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 14, height: 0, borderTop: `2px dashed ${themeTokens.statusCritical}` }} aria-hidden="true" />
                  <span>Alerta Crítico (≥15%)</span>
                </span>
              </>
            ) : (
              <>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: themeTokens.statusCritical }} aria-hidden="true" />
                  <span>Risco Proporcional (%)</span>
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: themeTokens.brandCyan }} aria-hidden="true" />
                  <span>Conversão Funil (%)</span>
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 14, height: 0, borderTop: `2px dashed ${themeTokens.statusCritical}` }} aria-hidden="true" />
                  <span>Limite Seguro (15%)</span>
                </span>
              </>
            )}
          </div>

          <div
            ref={mainChartReset.containerRef}
            style={{ height: isMobile ? 225 : 255, width: '100%' }}
            {...mainChartReset.interactionProps}
          >
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
              {tipoGrafico === 'composto' ? (
                <ComposedChart
                  accessibilityLayer
                  data={dadosGrafico}
                  margin={{ top: 18, right: isMobile ? 4 : 12, left: 0, bottom: isMobile ? 10 : 4 }}
                >
                  <defs>
                    <linearGradient id={barGradId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={themeTokens.brandPrimary} stopOpacity={0.86} />
                      <stop offset="100%" stopColor={themeTokens.brandPrimary} stopOpacity={0.62} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} yAxisId="left" strokeDasharray="3 3" stroke={themeTokens.chartGrid} />
                  <ReferenceLine
                    yAxisId="right"
                    y={15}
                    stroke={themeTokens.statusCritical}
                    strokeOpacity={0.75}
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                    label={isMobile ? undefined : renderThresholdPillLabel('Alerta ≥15%', themeTokens)}
                  />
                  <XAxis
                    dataKey="nome"
                    minTickGap={12}
                    interval={0}
                    angle={isMobile ? -20 : 0}
                    textAnchor={isMobile ? 'end' : 'middle'}
                    height={isMobile ? 44 : 30}
                    tickFormatter={v => isMobile ? v.replace('Centro-Oeste', 'C.-Oeste') : v}
                    tickLine={false}
                    axisLine={false}
                    stroke={themeTokens.chartAxis}
                    tick={{ fontSize: 12, fill: themeTokens.chartAxis }}
                    dy={isMobile ? 6 : 0}
                  />
                  <YAxis
                    yAxisId="left"
                    tickFormatter={v => formatarNumero(v)}
                    label={isMobile ? undefined : { value: 'Contas', angle: -90, position: 'insideLeft', offset: 4, fill: themeTokens.chartAxis, fontSize: 12 }}
                    width={isMobile ? 38 : 68}
                    tickCount={5}
                    tickLine={false}
                    axisLine={false}
                    stroke={themeTokens.chartAxis}
                    tick={{ fontSize: 12, fill: themeTokens.chartAxis }}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    domain={[0, 30]}
                    ticks={[0, 10, 20, 30]}
                    unit="%"
                    width={isMobile ? 42 : 48}
                    tickLine={false}
                    axisLine={false}
                    stroke={themeTokens.chartAxis}
                    tick={{ fontSize: 12, fill: themeTokens.chartAxis }}
                  />
                  <RechartsTooltip
                    {...mainChartReset.tooltipProps}
                    isAnimationActive={false}
                    wrapperStyle={{ zIndex: 100, pointerEvents: 'none' }}
                    cursor={{ fill: themeTokens.mode === 'dark' ? themeTokens.brandPrimary : 'rgba(37, 99, 235, 0.06)', fillOpacity: themeTokens.mode === 'dark' ? 0.08 : 1 }}
                    content={
                      <ExecutiveChartTooltip
                        anchorRef={mainChartReset.containerRef}
                        valueFormatter={(val, name) => [
                          String(name).includes('%') ? formatarPercentual(val) : `${formatarNumero(val)} contas`,
                          name
                        ]}
                      />
                    }
                  />
                  <Bar
                    yAxisId="left"
                    dataKey="riscoAbsoluto"
                    name="Risco Bruto (Contas)"
                    fill={`url(#${barGradId})`}
                    barSize={isMobile ? 22 : 30}
                    radius={[6, 6, 0, 0]}
                    {...chartMotion}
                    onClick={(entry) => onSelectTenant(selectedTenantId === entry.id ? 'todos' : entry.id)}
                  >
                    {dadosGrafico.map((entry) => {
                      const isSel = selectedTenantId === entry.id;
                      return (
                        <Cell
                          key={entry.id}
                          fill={`url(#${barGradId})`}
                          stroke={isSel ? themeTokens.textPrimary : 'none'}
                          strokeWidth={isSel ? 1.5 : 0}
                          cursor="pointer"
                          opacity={selectedTenantId === 'todos' || isSel ? 1 : (themeTokens?.mode === 'dark' ? 0.65 : 0.72)}
                        />
                      );
                    })}
                  </Bar>
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="taxaRiscoProporcional"
                    name="Taxa Proporcional (%)"
                    stroke={themeTokens.statusCritical}
                    strokeWidth={2.75}
                    dot={{ r: 5, fill: themeTokens.statusCritical, strokeWidth: 2.5, stroke: themeTokens.bgSurface }}
                    activeDot={mainChartReset.tooltipProps.active === false ? false : { ...activeChartDot, fill: themeTokens.statusCritical }}
                    {...chartMotion}
                  />
                </ComposedChart>
              ) : (
                <BarChart
                  accessibilityLayer
                  data={dadosGrafico}
                  margin={{ top: 18, right: 12, left: 0, bottom: isMobile ? 10 : 4 }}
                >
                  <CartesianGrid vertical={false} strokeDasharray="3 3" stroke={themeTokens.chartGrid} />
                  <ReferenceLine
                    y={15}
                    stroke={themeTokens.statusCritical}
                    strokeOpacity={0.75}
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                    label={isMobile ? undefined : renderThresholdPillLabel('Limite 15%', themeTokens)}
                  />
                  <XAxis
                    dataKey="nome"
                    minTickGap={12}
                    interval={0}
                    angle={isMobile ? -20 : 0}
                    textAnchor={isMobile ? 'end' : 'middle'}
                    height={isMobile ? 44 : 30}
                    tickFormatter={v => isMobile ? v.replace('Centro-Oeste', 'C.-Oeste') : v}
                    tickLine={false}
                    axisLine={false}
                    stroke={themeTokens.chartAxis}
                    tick={{ fontSize: 12, fill: themeTokens.chartAxis }}
                    dy={isMobile ? 6 : 0}
                  />
                  <YAxis
                    domain={[0, 100]}
                    unit="%"
                    width={44}
                    tickLine={false}
                    axisLine={false}
                    stroke={themeTokens.chartAxis}
                    tick={{ fontSize: 12, fill: themeTokens.chartAxis }}
                  />
                  <RechartsTooltip
                    {...mainChartReset.tooltipProps}
                    isAnimationActive={false}
                    wrapperStyle={{ zIndex: 100, pointerEvents: 'none' }}
                    cursor={{ fill: themeTokens.mode === 'dark' ? themeTokens.brandPrimary : 'rgba(37, 99, 235, 0.06)', fillOpacity: themeTokens.mode === 'dark' ? 0.08 : 1 }}
                    content={
                      <ExecutiveChartTooltip
                        anchorRef={mainChartReset.containerRef}
                        valueFormatter={(val, name) => [
                          String(name).includes('%') ? formatarPercentual(val) : `${formatarNumero(val)} contas`,
                          name
                        ]}
                      />
                    }
                  />
                  <Bar
                    dataKey="taxaRiscoProporcional"
                    name="Risco Proporcional (%)"
                    fill={themeTokens.statusCritical}
                    barSize={isMobile ? 16 : 22}
                    radius={[6, 6, 0, 0]}
                    {...chartMotion}
                    onClick={(entry) => onSelectTenant(selectedTenantId === entry.id ? 'todos' : entry.id)}
                  >
                    {dadosGrafico.map((entry) => {
                      const isSel = selectedTenantId === entry.id;
                      return (
                        <Cell
                          key={`risco-${entry.id}`}
                          fill={themeTokens.statusCritical}
                          stroke={isSel ? themeTokens.textPrimary : 'none'}
                          strokeWidth={isSel ? 1.5 : 0}
                          cursor="pointer"
                          opacity={selectedTenantId === 'todos' || isSel ? 1 : (themeTokens?.mode === 'dark' ? 0.65 : 0.72)}
                        />
                      );
                    })}
                  </Bar>
                  <Bar
                    dataKey="sucessoFunil"
                    name="Conversão Funil (%)"
                    fill={themeTokens.brandCyan}
                    barSize={isMobile ? 16 : 22}
                    radius={[6, 6, 0, 0]}
                    {...chartMotion}
                    onClick={(entry) => onSelectTenant(selectedTenantId === entry.id ? 'todos' : entry.id)}
                  >
                    {dadosGrafico.map((entry) => {
                      const isSel = selectedTenantId === entry.id;
                      return (
                        <Cell
                          key={`funil-${entry.id}`}
                          fill={themeTokens.brandCyan}
                          stroke={isSel ? themeTokens.textPrimary : 'none'}
                          strokeWidth={isSel ? 1.5 : 0}
                          cursor="pointer"
                          opacity={selectedTenantId === 'todos' || isSel ? 1 : (themeTokens?.mode === 'dark' ? 0.65 : 0.72)}
                        />
                      );
                    })}
                  </Bar>
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </ExecutivePanel>

        {/* Direita: Donut Financeiro de Concentração Regional (Risco vs Carteira) */}
        <ExecutivePanel className="flat-card" delay={0.14} aria-labelledby="concentration-donut-heading">
          <div className="flat-card-header">
            <h2 id="concentration-donut-heading" className="flat-card-title">
              Concentração por Regional
            </h2>

            <SegmentedPill
              size="sm"
              ariaLabel="Modo de concentração regional"
              value={modoDonut}
              onChange={setModoDonut}
              options={[
                { value: 'risco', label: 'Share de Risco' },
                { value: 'carteira', label: 'Share de Carteira' }
              ]}
            />
          </div>

          <div className="regional-donut-layout">
            <div
              ref={donutReset.containerRef}
              className="regional-donut-box reference-donut"
              role="img"
              aria-label={`Distribuição por regional: ${formatarNumero(donutRegionalData.total)} contas`}
              {...donutReset.interactionProps}
            >
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <PieChart accessibilityLayer={false}>
                  <Pie
                    data={donutRegionalData.slices}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={0}
                    outerRadius="86%"
                    startAngle={90}
                    endAngle={-270}
                    stroke={themeTokens.bgSurface}
                    strokeWidth={2}
                    shape={pieSliceRenderer}
                    activeShape={pieSliceRenderer}
                    {...chartMotion}
                    onClick={(entry) => onSelectTenant(selectedTenantId === entry.id ? 'todos' : entry.id)}
                  >
                    {donutRegionalData.slices.map((s) => (
                      <Cell
                        key={s.id}
                        fill={s.color}
                        cursor="pointer"
                        opacity={selectedTenantId === 'todos' || selectedTenantId === s.id ? 1 : (themeTokens?.mode === 'dark' ? 0.65 : 0.72)}
                      />
                    ))}
                  </Pie>
                  <RechartsTooltip
                    {...donutReset.tooltipProps}
                    isAnimationActive={false}
                    wrapperStyle={{ zIndex: 100, pointerEvents: 'none' }}
                    content={
                      <ExecutiveChartTooltip
                        anchorRef={donutReset.containerRef}
                        valueFormatter={(val, name, props) => [
                          `${formatarNumero(val)} contas (${formatarPercentual(props.payload.pct)})`,
                          name
                        ]}
                      />
                    }
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <table className="regional-share-table">
              <thead>
                <tr>
                  <th>Regional</th>
                  <th className="num-col">Volume</th>
                  <th className="num-col">Share %</th>
                </tr>
              </thead>
              <tbody>
                {donutRegionalData.slices.map((s) => {
                  const isSelected = selectedTenantId === s.id;
                  return (
                    <tr
                      key={s.id}
                      className={isSelected ? 'regional-share-row-selected' : ''}
                      style={{ opacity: themeTokens.mode === 'dark' || selectedTenantId === 'todos' || isSelected ? 1 : 0.6 }}
                      onClick={() => onSelectTenant(isSelected ? 'todos' : s.id)}
                    >
                      <td>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                          <span
                            className="geo-dot"
                            style={{ backgroundColor: s.color }}
                            aria-hidden="true"
                          />
                          <button
                            type="button"
                            className="chart-legend-button"
                            aria-pressed={isSelected}
                            aria-label={`${s.name}: ${formatarNumero(s.value)} contas, ${formatarPercentual(s.pct)}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectTenant(isSelected ? 'todos' : s.id);
                            }}
                          >
                            {s.name}
                          </button>
                        </span>
                      </td>
                      <td className="num-col">{formatarNumero(s.value)}</td>
                      <td className="num-col" style={{ fontWeight: 700 }}>
                        {formatarPercentual(s.pct)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="chart-context" style={{ marginTop: 8 }}>
            Total: {formatarNumero(donutRegionalData.total)} {modoDonut === 'risco' ? 'contas em risco' : 'contas ativas'} · toque em uma fatia ou regional para filtrar.
          </p>
        </ExecutivePanel>
      </div>

      {/* 2. TABELA MULTIDIMENSIONAL / MOBILE CARDS DE PRECISÃO ESTATÍSTICA (OPÇÃO A) */}
      <section className="flat-card" aria-labelledby="comparativo-table-heading">
        <div className="flat-card-header">
          <div>
            <h2 id="comparativo-table-heading" className="flat-card-title">
              Matriz Comparativa de Indicadores por Regional
            </h2>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {temReceitaDisponivel && (
              <SegmentedPill
                size="sm"
                ariaLabel="Base de normalização do ranking"
                value={baseNormalizacao}
                onChange={setBaseNormalizacao}
                options={[
                  { value: 'clientes', label: 'Por Clientes' },
                  { value: 'receita', label: 'Por Receita 90d' }
                ]}
              />
            )}
            <button
              type="button"
              className="flat-action-btn"
              onClick={() => exportarRankingComparativoCsv(dadosClassificados)}
              title="Exportar ranking comparativo em CSV"
            >
              <DownloadOutlined /> Exportar CSV
            </button>
            {selectedTenantId !== 'todos' && (
              <button
                type="button"
                className="flat-action-btn"
                onClick={() => onSelectTenant('todos')}
              >
                Limpar seleção
              </button>
            )}
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {isMobile
                ? 'Toque para focar regional'
                : 'Clique nas colunas para ordenar'}
            </span>
          </div>
        </div>

        {isMobile ? (
          <div
            className="mobile-comparativo-cards-list"
            role="region"
            aria-labelledby="comparativo-table-heading"
          >
            {dadosClassificados.map((record) => {
              const isCrit = record.taxaRiscoProporcional >= 20;
              const isWarn = record.taxaRiscoProporcional >= 10 && !isCrit;
              const rankCls = isCrit
                ? 'geo-badge--critical'
                : isWarn
                ? 'geo-badge--warning'
                : 'geo-badge--success';
              const sem = getRiskSemanticTokens(record.taxaRiscoProporcional, themeTokens);
              const isFocused = selectedTenantId === record.id;
              const isExpanded = expandedCardIds.has(record.id);

              return (
                <article
                  key={record.id}
                  className={`mobile-comparativo-card ${
                    isFocused ? 'mobile-comparativo-card--focused' : ''
                  }`}
                  style={{
                    '--card-accent': isCrit
                      ? 'var(--status-critical, #EF4444)'
                      : isWarn
                      ? 'var(--status-warning, #F59E0B)'
                      : 'var(--status-success, #10B981)'
                  }}
                  onClick={() =>
                    onSelectTenant(selectedTenantId === record.id ? 'todos' : record.id)
                  }
                >
                  {/* Cabeçalho do Card */}
                  <div className="mobile-card-header">
                    <div className="mobile-card-title-group">
                      <span className={`geo-badge ${rankCls}`}>
                        #{record.posicaoRankingRisco}º
                      </span>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="mobile-card-name"
                            aria-pressed={isFocused}
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectTenant(selectedTenantId === record.id ? 'todos' : record.id);
                            }}
                          >
                            {record.nome}
                          </button>
                          {isFocused && (
                            <span className="geo-badge geo-badge--brand">Em Foco</span>
                          )}
                        </div>
                        <span className="mobile-card-sub">
                          Região {record.regiao} • Porte {record.porte}
                        </span>
                      </div>
                    </div>

                    <span className={`geo-badge ${rankCls}`}>
                      {sem.symbol} {sem.actionLabel}
                    </span>
                  </div>

                  {/* Grid dos 3 KPIs Críticos (Nível 1 - Sempre Visível) */}
                  <div className="mobile-card-kpi-grid">
                    <div className="mobile-kpi-cell">
                      <span className="mobile-kpi-label">Taxa de Risco</span>
                      <span
                        className="mobile-kpi-val tabular-nums"
                        style={{ color: sem.color }}
                      >
                        {sem.symbol} {formatarPercentual(record.taxaRiscoProporcional)}
                      </span>
                      <span className="mobile-kpi-sub">
                        {isCrit ? 'Ação Crítica' : isWarn ? 'Atenção' : 'Estável'}
                      </span>
                    </div>

                    <div className="mobile-kpi-cell">
                      <span className="mobile-kpi-label">Carteira Total</span>
                      <span className="mobile-kpi-val tabular-nums">
                        {formatarNumero(record.carteiraTotalClientes)}
                      </span>
                      <span className="mobile-kpi-sub">contas ativas</span>
                    </div>

                    <div className="mobile-kpi-cell">
                      <span className="mobile-kpi-label">Risco Bruto</span>
                      <span
                        className="mobile-kpi-val tabular-nums"
                        style={{ color: 'var(--status-critical-text)' }}
                      >
                        {formatarNumero(record.riscoAbsolutoCalculado)}
                      </span>
                      <span className="mobile-kpi-sub">
                        {record.saudeCarteira?.risco} risco · {record.saudeCarteira?.critico} crítico
                      </span>
                    </div>
                  </div>

                  {/* Botão de Expansão (Progressive Disclosure) */}
                  <div className="mobile-card-footer">
                    <button
                      type="button"
                      className="mobile-card-expand-btn"
                      onClick={(e) => toggleCardExpanded(record.id, e)}
                      aria-expanded={isExpanded}
                      aria-controls={`mobile-card-details-${record.id}`}
                    >
                      <span>
                        {isExpanded
                          ? 'Ocultar indicadores complementares'
                          : 'Ver funil, saúde e engajamento'}
                      </span>
                      {isExpanded ? <UpOutlined /> : <DownOutlined />}
                    </button>
                  </div>

                  {/* Seção Expansível (Nível 2) */}
                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <m.div
                        id={`mobile-card-details-${record.id}`}
                        className="mobile-card-details"
                        onClick={(e) => e.stopPropagation()}
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.2, ease: EXECUTIVE_EASE }}
                      >
                        <div className="mobile-details-row">
                          <span className="mobile-details-label">Funil Comercial (90d):</span>
                          <span className="mobile-details-val tabular-nums">
                            <strong style={{ color: 'var(--brand-cyan-text)' }}>
                              {formatarPercentual(record.taxaConversaoFunil)}
                            </strong>{' '}
                            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                              ({record.funnel90d?.sucesso} de {record.funnel90d?.gerada} tarefas)
                            </span>
                          </span>
                        </div>

                        <div className="mobile-details-row">
                          <span className="mobile-details-label">Saúde da Carteira:</span>
                          <span className="mobile-details-val tabular-nums">
                            <span style={{ color: 'var(--status-success-text)' }}>
                              {formatarNumero(record.saudeCarteira?.saudavel)} Saudáveis
                            </span>{' '}
                            /{' '}
                            <span style={{ color: 'var(--status-warning-text)' }}>
                              {formatarNumero(record.saudeCarteira?.atencao)} Atenção
                            </span>
                          </span>
                        </div>

                        <div className="mobile-details-row">
                          <span className="mobile-details-label">Engajamento Médio:</span>
                          <span className="mobile-details-val tabular-nums">
                            <strong>{formatarPercentual(record.engajamentoMedio)}</strong>
                          </span>
                        </div>
                        {Array.isArray(record.riscoDrivers) && record.riscoDrivers.length > 0 && (
                          <div className="mobile-details-row" style={{ alignItems: 'flex-start' }}>
                            <span className="mobile-details-label">Fatores de risco:</span>
                            <span className="mobile-details-val" style={{ fontSize: 11, color: 'var(--status-warning-text)' }}>
                              {record.riscoDrivers.join(' · ')}
                            </span>
                          </div>
                        )}
                      </m.div>
                    )}
                  </AnimatePresence>
                </article>
              );
            })}
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="comparativo-table-heading"
            className="table-region-wrapper"
          >
            <Table
              columns={columns}
              dataSource={dadosClassificados}
              rowKey="id"
              pagination={false}
              scroll={{ x: 'max-content' }}
              bordered
              size="small"
              rowClassName={(record) =>
                record.id === selectedTenantId ? 'comparativo-row-focused' : ''
              }
              onRow={(record) => ({
                onClick: () =>
                  onSelectTenant(selectedTenantId === record.id ? 'todos' : record.id),
                style: { cursor: 'pointer' }
              })}
            />
          </div>
        )}
      </section>

      {/* 4. FUNDAMENTAÇÃO METODOLÓGICA COLAPSÁVEL (Inicia recolhida para manter minimalismo) */}
      <section className="flat-card" aria-labelledby="ux-rationale-heading">
        <div
          className="flat-card-header"
          style={{
            marginBottom: showRationale ? 12 : 0,
            borderBottom: showRationale ? undefined : 'none',
            paddingBottom: showRationale ? 12 : 0
          }}
        >
          <h2 id="ux-rationale-heading" className="flat-card-title">
            Notas Metodológicas: Indicador Proporcional e Critério Gráfico vs. Tabela
          </h2>
          <button
            type="button"
            className="flat-action-btn"
            onClick={() => setShowRationale((prev) => !prev)}
            aria-expanded={showRationale}
          >
            {showRationale ? 'Ocultar notas ▲' : 'Expandir notas ▼'}
          </button>
        </div>

        {showRationale && (
          <div className="ux-rationale-grid">
            <div className="ux-rationale-block">
              <h4>1. Critério do Indicador Proporcional de Risco</h4>
              <code className="ux-formula-code">
                Taxa_Risco_Proporcional = ((clientes_risco + clientes_critico) / carteira_total) × 100
              </code>
              <p style={{ margin: '0 0 6px 0' }}>
                <strong>Por que normalizar por porte:</strong> A Matriz Sudeste possui 100 contas em
                risco sobre 1.200 clientes (<strong>8,33%</strong>), enquanto o Centro-Oeste possui
                35 contas em risco sobre 150 clientes (<strong>23,33%</strong>). A taxa proporcional
                corrige o viés de escala.
              </p>
              <p style={{ margin: 0 }}>
                <strong>Limites:</strong> Atribui pesos iguais a Risco e Crítico e não pondera o
                ticket médio financeiro individual.
              </p>
            </div>

            <div className="ux-rationale-block">
              <h4>2. Quando utilizar Gráfico vs. Tabela?</h4>
              <p style={{ margin: '0 0 8px 0' }}>
                <strong>Gráfico Composto & Donut:</strong> Ideais para evidenciar assimetrias de
                escala (volume absoluto vs. taxa relativa) e participação percentual (share) no
                risco total.
              </p>
              <p style={{ margin: '0 0 8px 0' }}>
                <strong>Tabela Tabular:</strong> Essencial para consulta de precisão numérica,
                ordenação multi-coluna e aplicação de filtros por porte.
              </p>
              <p style={{ margin: 0 }}>
                <strong>3. Filtro por Unidade (Cliente + URL):</strong> A filtragem é resolvida no
                cliente sobre a coleção carregada e sincronizada com a URL (<code>?tenant=...</code>)
                para manter previsibilidade ao recarregar e permitir compartilhamento direto.
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
