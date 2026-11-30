import { useChartMotion, activeChartDot } from '../utils/chartMotion';
import React, { useId, useMemo, useState } from 'react';
import { Empty } from 'antd';
import { m } from 'motion/react';
import { RightOutlined } from '@ant-design/icons';
import { ResponsiveContainer, AreaChart, Area, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts';
import { calcularRiscoAbsoluto, calcularTaxaConversaoFunil, calcularTaxaVisualizacaoFunil, formatarNumero, formatarPercentual } from '../utils/metrics';
import { getRegionalColors, getTrendTone, getScoreBandTokens } from '../utils/themeTokens';
import { useChartAutoReset } from '../utils/useChartAutoReset';
import { PILL_TRANSITION } from '../components/MotionPrimitives';
import { ExecutiveKpiGrid, ExecutivePanel } from '../components/ExecutiveKpiGrid';
import ExecutiveChartTooltip from '../components/ExecutiveChartTooltip';
import SegmentedPill from '../components/SegmentedPill';
import UnidadeCard from '../components/UnidadeCard';
import '../components/componentsCSS/VisaoGeral.css';

function Sparkline({ data, dataKey, color, label, isPercent = false, full = false, themeTokens }) {
  const chartMotion = useChartMotion();
  const gradient = useId().replace(/:/g, '');
  const { tooltipProps, containerRef, interactionProps } = useChartAutoReset(3000);
  return (
    <div
      ref={containerRef}
      className={full ? 'focus-chart' : 'reference-spark'}
      role="group"
      aria-label={label}
      {...interactionProps}
    >
      <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
        <AreaChart
          accessibilityLayer
          data={data}
          margin={full ? { top: 12, right: 16, left: -25, bottom: 0 } : { top: 7, right: 3, left: 3, bottom: 1 }}
        >
          <defs><linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity={0.3} /><stop offset="100%" stopColor={color} stopOpacity={0.02} /></linearGradient></defs>
          {full && <CartesianGrid vertical={false} stroke={themeTokens.chartGrid} />}
          {full && <XAxis dataKey="periodo" tickFormatter={v => v.split('/')[0]} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: themeTokens.chartAxis }} />}
          <YAxis hide={!full} domain={full ? [0, 100] : ['dataMin - 3', 'dataMax + 3']} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: themeTokens.chartAxis }} />
          <Tooltip
            {...tooltipProps}
            isAnimationActive={false}
            wrapperStyle={{ zIndex: 100, pointerEvents: 'none' }}
            cursor={{ stroke: color, strokeWidth: 1.5, strokeDasharray: '3 3' }}
            content={
              <ExecutiveChartTooltip
                anchorRef={containerRef}
                valueFormatter={v => [isPercent || dataKey === 'engajamento' ? formatarPercentual(v) : `${formatarNumero(v)} pts`, label]}
                labelFormatter={(_, payload) => payload?.[0]?.payload?.mes || payload?.[0]?.payload?.periodo || ''}
              />
            }
          />
          <Area type="monotone" dataKey={dataKey} stroke={color} strokeWidth={2.5} activeDot={tooltipProps.active === false ? false : { ...activeChartDot, fill: color }} fill={'url(#' + gradient + ')'} {...chartMotion} dot={full ? { r: 3, strokeWidth: 2, fill: color } : false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function VisaoGeral({ isMobile = false, dataset, selectedTenantId = 'todos', onSelectTenant, onNavigateTab, themeTokens, onOpenClient }) {
  const [viewMode, setViewMode] = useState('consolidado');
  const [period, setPeriod] = useState(3);
  const [distributionView, setDistributionView] = useState('regioes');
  const tenants = useMemo(() => dataset?.tenants || [], [dataset?.tenants]);
  const selected = useMemo(
    () => tenants.filter(t => selectedTenantId === 'todos' || t.id === selectedTenantId),
    [tenants, selectedTenantId]
  );
  const total = useMemo(
    () => selected.reduce((sum, t) => sum + t.carteiraTotalClientes, 0),
    [selected]
  );
  const risk = useMemo(
    () => selected.reduce((sum, t) => sum + calcularRiscoAbsoluto(t.saudeCarteira || t.healthDistribution), 0),
    [selected]
  );
  const healthTotals = useMemo(
    () =>
      selected.reduce(
        (acc, t) => {
          const h = t.saudeCarteira || t.healthDistribution || {};
          return {
            saudavel: acc.saudavel + (h.saudavel || 0),
            atencao: acc.atencao + (h.atencao || 0),
            risco: acc.risco + (h.risco || 0),
            critico: acc.critico + (h.critico || 0)
          };
        },
        { saudavel: 0, atencao: 0, risco: 0, critico: 0 }
      ),
    [selected]
  );
  const healthSlices = useMemo(
    () => [
      { id: 'saudavel', label: 'Saudável', value: healthTotals.saudavel, color: themeTokens.statusSuccess },
      { id: 'atencao', label: 'Atenção', value: healthTotals.atencao, color: themeTokens.statusWarning },
      { id: 'risco', label: 'Risco', value: healthTotals.risco, color: themeTokens.statusRisk || '#F97316' },
      { id: 'critico', label: 'Crítico', value: healthTotals.critico, color: themeTokens.statusCritical }
    ],
    [healthTotals, themeTokens]
  );
  const healthTotalSum = useMemo(
    () => healthSlices.reduce((s, item) => s + item.value, 0),
    [healthSlices]
  );
  const funnel = useMemo(
    () =>
      selected.reduce(
        (sum, t) => ({ gerada: sum.gerada + t.funnel90d.gerada, vista: sum.vista + t.funnel90d.vista, sucesso: sum.sucesso + t.funnel90d.sucesso }),
        { gerada: 0, vista: 0, sucesso: 0 }
      ),
    [selected]
  );
  const conversion = calcularTaxaConversaoFunil(funnel);
  const vistaRate = calcularTaxaVisualizacaoFunil(funnel);
  const engagement = selected.length
    ? selected.reduce((sum, t) => sum + (t.engajamentoMedio ?? 0), 0) / selected.length
    : 0;
  // Combina somente amostras existentes; o dataset não contém evolução da carteira.
  const history = useMemo(
    () =>
      (selected[0]?.historicoTendencia || []).map(h => {
        const amostras = selected.map(t => t.historicoTendencia.find(p => p.mes === h.mes)).filter(Boolean);
        return {
          mes: h.mes,
          engajamento: amostras.reduce((soma, ponto) => soma + ponto.engajamento, 0) / amostras.length,
          sucessoFunil: amostras.reduce((soma, ponto) => soma + ponto.sucessoFunil, 0) / amostras.length
        };
      }),
    [selected]
  );
  const series = useMemo(() => history.slice(-Math.max(2, period)), [history, period]);
  const colors = useMemo(() => getRegionalColors(themeTokens), [themeTokens]);
  const regions = useMemo(
    () => tenants.map(t => ({ ...t, value: t.carteiraTotalClientes, color: colors[t.id] })),
    [tenants, colors]
  );
  const nationalTotal = useMemo(() => regions.reduce((sum, t) => sum + t.value, 0), [regions]);
  const changes = useMemo(
    () =>
      selected
        .map(t => {
          const points = (t.historicoTendencia || []).slice(-Math.max(2, period));
          return { ...t, points, change: points.length > 1 ? points.at(-1).engajamento - points[0].engajamento : 0 };
        })
        .sort((a, b) => Math.abs(b.change) - Math.abs(a.change))
        .slice(0, 3),
    [selected, period]
  );
  const client = useMemo(() => {
    const elegiveis = (dataset?.clientes || []).filter(
      c => selectedTenantId === 'todos' || c.tenantId === selectedTenantId
    );
    if (!elegiveis.length) return undefined;
    return elegiveis.reduce((prioritario, atual) =>
      (atual.scoreSaudeAtual ?? 100) < (prioritario.scoreSaudeAtual ?? 100) ? atual : prioritario
    );
  }, [dataset?.clientes, selectedTenantId]);
  const events = useMemo(
    () => [...(client?.eventos || [])].sort((a, b) => new Date(b.data) - new Date(a.data)).slice(0, 3),
    [client]
  );
  const openClient = () => {
    if (!client) return;
    if (onOpenClient) onOpenClient(client);
    else {
      if (selectedTenantId !== 'todos' && selectedTenantId !== client.tenantId) {
        onSelectTenant(client.tenantId);
      }
      onNavigateTab('historico-clientes');
    }
  };
  const deltaEngagement = series.length > 1
    ? Number((series.at(-1).engajamento - series[0].engajamento).toFixed(1))
    : 0;
  const metrics = useMemo(
    () => [
      { title: 'Exposição a risco', rawValue: total ? (risk / total) * 100 : 0, isPercent: true, note: formatarNumero(risk) + (risk === 1 ? ' conta sob risco' : ' contas sob risco'), color: themeTokens.statusCritical, tone: 'negative' },
      { title: 'Conversão do funil', rawValue: conversion, isPercent: true, note: '90 dias · tarefas', color: themeTokens.brandCyan },
      { title: 'Engajamento médio', rawValue: engagement, isPercent: true, note: (deltaEngagement > 0 ? '+' : '') + deltaEngagement.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' p.p.', trend: deltaEngagement, color: themeTokens.brandPrimary },
      { title: 'Carteira ativa', rawValue: total, isPercent: false, note: selected.length + (selected.length === 1 ? ' regional' : ' regionais'), color: themeTokens.textSecondary }
    ],
    [total, risk, conversion, engagement, deltaEngagement, selected.length, themeTokens]
  );
  if (!selected.length) return <Empty description="Nenhuma unidade encontrada." />;
  return <div className={`executive-dashboard${client ? '' : ' executive-dashboard--without-client'}${viewMode === 'unidades' ? ' executive-dashboard--unidades' : ''}`}>
    <div className="executive-heading-controls">
      <SegmentedPill
        size="sm"
        ariaLabel="Modo de visualização da Visão Executiva"
        value={viewMode}
        onChange={setViewMode}
        options={[
          { value: 'consolidado', label: 'Consolidado' },
          { value: 'unidades', label: 'Por Unidade' }
        ]}
      />
      {viewMode === 'consolidado' && (
        <div className="period-control" role="group" aria-label="Período das tendências">
          {[{ value: 1, label: 'Mensal' }, { value: 3, label: '3 meses' }, { value: 6, label: '6 meses' }].map(p => {
            const isActive = period === p.value;
            return (
              <button type="button" key={p.value} aria-pressed={isActive} onClick={() => setPeriod(p.value)}>
                {isActive && (
                  <m.span
                    layoutId="period-pill"
                    className="period-pill-bg"
                    transition={PILL_TRANSITION}
                    aria-hidden="true"
                  />
                )}
                {p.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
    <ExecutiveKpiGrid metrics={metrics} ariaLabel="Indicadores executivos" />
    {viewMode === 'unidades' ? (
      <section className="unidades-cards-grid" tabIndex={isMobile ? undefined : 0} aria-labelledby="units-heading">
        <h2 id="units-heading" className="sr-only">Indicadores por unidade regional</h2>
        {selected.map((unidade) => (
          <UnidadeCard
            key={unidade.id}
            unidade={unidade}
            isSelected={selectedTenantId === unidade.id}
            onSelect={(id) => onSelectTenant(selectedTenantId === id ? 'todos' : id)}
            regionalColor={colors[unidade.id]}
          />
        ))}
      </section>
    ) : (
      <>
    <ExecutivePanel className="reference-panel pulse-panel" delay={0.14} tabIndex={isMobile ? undefined : 0} aria-labelledby="pulse-title">
      <h2 id="pulse-title">Pulso da operação</h2>
      {[
        { key: 'engajamento', label: 'Tendência de engajamento', isPercent: true, color: themeTokens.brandPrimary },
        { key: 'sucessoFunil', label: 'Tendência de conversão', isPercent: true, color: themeTokens.brandCyan }
      ].map(row => (
        <div className="pulse-row" key={row.key} style={{ '--metric-accent': row.color }}>
          <span className="signal-label">{row.label}</span>
          <Sparkline data={series} dataKey={row.key} color={row.color} label={row.label} isPercent={row.isPercent} themeTokens={themeTokens} />
        </div>
      ))}
      <p className="chart-context">Histórico de engajamento e conversão · {period === 1 ? 'Comparativo mensal (últimas 2 amostras)' : `Últimas ${period} amostras mensais`} ({series[0]?.mes} a {series.at(-1)?.mes}).</p>
      <div className="funnel-stages-strip" aria-label="Funil de tarefas comerciais em 3 estágios">
        {[
          { step: '1. Geradas', value: funnel.gerada, pct: funnel.gerada > 0 ? 100 : 0, color: themeTokens.brandPrimary },
          { step: '2. Vistas', value: funnel.vista, pct: vistaRate, color: themeTokens.brandCyan },
          { step: '3. Sucesso', value: funnel.sucesso, pct: conversion, color: themeTokens.statusSuccess }
        ].map(stage => (
          <div className="funnel-stage-item" key={stage.step}>
            <div className="funnel-stage-head">
              <span>{stage.step}</span>
              <strong className="tabular-nums">{formatarNumero(stage.value)} <small>({stage.pct.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%)</small></strong>
            </div>
            <div className="funnel-stage-track" aria-hidden="true">
              <div className="funnel-stage-fill" style={{ width: `${Math.min(100, Math.max(0, stage.pct))}%`, background: stage.color }} />
            </div>
          </div>
        ))}
      </div>
    </ExecutivePanel>
    <div className="reference-middle-grid">
      <section className="reference-panel territories-panel" tabIndex={isMobile ? undefined : 0} aria-labelledby="territories-title">
        <div className="reference-panel-heading">
          <h2 id="territories-title">{distributionView === 'regioes' ? 'Distribuição da carteira' : 'Saúde da carteira'}</h2>
          <SegmentedPill
            size="sm"
            ariaLabel="Visualização da distribuição"
            value={distributionView}
            onChange={setDistributionView}
            options={[
              { value: 'regioes', label: 'Regionais' },
              { value: 'saude', label: 'Saúde' }
            ]}
          />
        </div>
        <div className="horizontal-bars-list" role="region" aria-label={distributionView === 'regioes' ? 'Distribuição da carteira: ' + formatarNumero(nationalTotal) + (nationalTotal === 1 ? ' conta' : ' contas') : 'Saúde da carteira: ' + formatarNumero(healthTotalSum) + (healthTotalSum === 1 ? ' conta' : ' contas')}>
          {distributionView === 'regioes' ? (
            [...regions]
              .sort((a, b) => b.value - a.value)
              .map(t => {
                const pct = nationalTotal ? (t.value / nationalTotal) * 100 : 0;
                const isSelected = selectedTenantId === t.id;
                const isDimmed = selectedTenantId !== 'todos' && !isSelected;
                return (
                  <button
                    type="button"
                    key={t.id}
                    className={`horizontal-bar-row${isSelected ? ' is-selected' : ''}${isDimmed ? ' is-dimmed' : ''}`}
                    aria-pressed={isSelected}
                    onClick={() => onSelectTenant(isSelected ? 'todos' : t.id)}
                  >
                    <div className="horizontal-bar-head">
                      <span className="horizontal-bar-label">
                        <span className="territory-dot" style={{ background: t.color }} />
                        <span>{t.regiao}</span>
                      </span>
                      <strong className="tabular-nums">
                        {formatarNumero(t.value)} <small>({pct.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%)</small>
                      </strong>
                    </div>
                    <div className="horizontal-bar-track" aria-hidden="true">
                      <div className="horizontal-bar-fill" style={{ width: `${Math.min(100, Math.max(2, pct))}%`, background: t.color }} />
                    </div>
                  </button>
                );
              })
          ) : (
            healthSlices.map(h => {
              const pct = healthTotalSum ? (h.value / healthTotalSum) * 100 : 0;
              return (
                <div className="horizontal-bar-row horizontal-bar-row--static" key={h.id}>
                  <div className="horizontal-bar-head">
                    <span className="horizontal-bar-label">
                      <span className="territory-dot" style={{ background: h.color }} />
                      <span>{h.label}</span>
                    </span>
                    <strong className="tabular-nums">
                      {formatarNumero(h.value)} <small>({pct.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%)</small>
                    </strong>
                  </div>
                  <div className="horizontal-bar-track" aria-hidden="true">
                    <div className="horizontal-bar-fill" style={{ width: `${Math.min(100, Math.max(pct > 0 ? 2 : 0, pct))}%`, background: h.color }} />
                  </div>
                </div>
              );
            })
          )}
        </div>
      {distributionView === 'saude' ? (
        <div className="health-stacked-strip" aria-label="Resumo visual de saúde da carteira">
          <div className="health-stacked-bar" aria-hidden="true">
            {healthSlices.map(h => {
              const pct = healthTotalSum > 0 ? (h.value / healthTotalSum) * 100 : 0;
              return pct > 0 ? <span key={h.id} style={{ width: `${pct}%`, background: h.color }} title={`${h.label}: ${formatarNumero(h.value)}`} /> : null;
            })}
          </div>
          <p className="chart-context">
            Saúde no escopo: {formatarNumero(healthTotals.saudavel)} {healthTotals.saudavel === 1 ? 'saudável' : 'saudáveis'} · {formatarNumero(healthTotals.risco + healthTotals.critico)} em risco/crítico.
          </p>
        </div>
      ) : (
        <p className="chart-context">Total: {formatarNumero(nationalTotal)} {nationalTotal === 1 ? 'conta' : 'contas'} · toque em uma regional para filtrar.</p>
      )}
      </section>
      <section className="reference-panel changes-panel" tabIndex={isMobile ? undefined : 0} aria-labelledby="changes-title"><div className="reference-panel-heading"><h2 id="changes-title">Maiores mudanças</h2></div>
        {changes.map(t => {
          const tone = getTrendTone(t.change);
          const color = tone === 'positive' ? themeTokens.statusSuccess : tone === 'negative' ? themeTokens.statusCritical : themeTokens.textMuted;
          return (
            <div className="change-row" key={t.id} style={{ '--metric-accent': color }}>
              <button type="button" className="signal-label" onClick={() => onSelectTenant(selectedTenantId === t.id ? 'todos' : t.id)}>{t.regiao}</button>
              <Sparkline data={t.points} dataKey="engajamento" color={color} label={t.regiao + ': engajamento'} themeTokens={themeTokens} />
              <strong className={`change-value is-${tone}`}>
                {t.change > 0 ? '+' : ''}{t.change.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}<small> p.p.</small>
              </strong>
            </div>
          );
        })}
        <p className="chart-context">Variação do engajamento no período.</p>
      </section>
    </div>
    {client && (() => {
      const scoreBand = getScoreBandTokens(client.scoreSaudeAtual, themeTokens);
      return (
        <section className="reference-panel company-panel" tabIndex={isMobile ? undefined : 0} aria-labelledby="company-title">
          <button type="button" className="company-heading" onClick={openClient}>
            <div>
              <h2 id="company-title">Empresa em foco</h2>
              <p>
                {client.nome}
                <span className="company-region">{tenants.find(t => t.id === client.tenantId)?.regiao}</span>
              </p>
            </div>
            <span className={`mobile-focus-score is-${scoreBand.tone}`}>{client.scoreSaudeAtual}/100</span>
            <RightOutlined />
          </button>
          {!isMobile && (
            <div className="company-details">
              <Sparkline data={client.historicoScore || []} dataKey="score" color={themeTokens.brandPrimary} label="Score de saúde" full themeTokens={themeTokens} />
              <div className="company-facts">
                <div className="company-metrics">
                  <div
                    className="score-ring"
                    style={{
                      '--score': Math.min(100, Math.max(0, client.scoreSaudeAtual)) + '%',
                      '--score-color': scoreBand.color
                    }}
                  >
                    <strong>{client.scoreSaudeAtual}</strong>
                  </div>
                  <div>
                    <span>Score da conta ({scoreBand.label})</span>
                    <strong style={{ color: scoreBand.textColor }}>{client.scoreSaudeAtual}/100</strong>
                  </div>
                  <div>
                    <span>Ticket médio</span>
                    <strong>{client.ticketMedioMensal}</strong>
                  </div>
                </div>
                <ul>
                  {events.map(e => (
                    <li key={e.id}>
                      <span className="territory-dot" style={{ background: e.categoria === 'sucesso' ? themeTokens.statusSuccess : themeTokens.brandCyan }} />
                      <span>{e.tipo}</span>
                      <time dateTime={e.data}>{new Date(e.data).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}</time>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </section>
      );
    })()}
      </>
    )}
  </div>;
}
