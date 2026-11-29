import React, { useId } from 'react';
import { calcularRiscoAbsoluto, formatarNumero, formatarPercentual } from '../utils/metrics';
import './componentsCSS/UnidadeCard.css';

export default function UnidadeCard({ unidade, isSelected = false, onSelect, regionalColor }) {
  const headingId = useId();
  const funnelHeadingId = useId();
  const actionId = useId();
  if (!unidade) return null;

  const {
    id,
    nome,
    porte,
    regiao,
    carteiraTotalClientes = 0,
    engajamentoMedio = 0,
    engagementEvents7d,
    activeUsers7d,
    funnel90d = { gerada: 0, vista: 0, sucesso: 0 }
  } = unidade;
  const contasSobRisco = calcularRiscoAbsoluto(unidade.saudeCarteira || unidade.healthDistribution);
  const taxaRisco = carteiraTotalClientes > 0
    ? Number(((contasSobRisco / carteiraTotalClientes) * 100).toFixed(1))
    : 0;
  const taxaConversao = funnel90d.gerada > 0
    ? Number(((funnel90d.sucesso / funnel90d.gerada) * 100).toFixed(1))
    : 0;
  const riskTone = taxaRisco >= 20 ? 'critical' : taxaRisco >= 10 ? 'warning' : 'success';
  const riskLabel = { critical: 'Risco alto', warning: 'Atenção', success: 'Estável' }[riskTone];
  const engagementNote = typeof engagementEvents7d === 'number'
    ? [
        formatarNumero(engagementEvents7d) + ' eventos em 7 dias',
        typeof activeUsers7d === 'number' && formatarNumero(activeUsers7d) + ' ativos'
      ].filter(Boolean).join(' · ')
    : 'Meta ≥ 75%';

  const indicators = [
    { label: 'Carteira ativa', value: formatarNumero(carteiraTotalClientes), note: 'contas' },
    { label: 'Exposição a risco', value: formatarPercentual(taxaRisco), note: formatarNumero(contasSobRisco) + ' em risco ou crítico', tone: riskTone },
    { label: 'Engajamento médio', value: formatarPercentual(Number(engajamentoMedio.toFixed(1))), note: engagementNote, tone: 'engagement' },
    { label: 'Conversão do funil', value: formatarPercentual(taxaConversao), note: `${formatarNumero(funnel90d.sucesso)} de ${formatarNumero(funnel90d.gerada)} tarefas`, tone: 'conversion' }
  ];

  const stages = [
    { label: 'Geradas', value: funnel90d.gerada, tone: 'engagement' },
    { label: 'Vistas', value: funnel90d.vista },
    { label: 'Sucesso', value: funnel90d.sucesso, tone: 'conversion' }
  ];
  if (typeof funnel90d.falha === 'number') {
    stages.push({ label: 'Falha', value: funnel90d.falha, tone: 'critical' });
  }

  return (
    <article className="unidade-card" aria-labelledby={headingId}>
      <header className="unidade-card-header">
        <div>
          <p className="unidade-card-region" style={{ '--unit-region-color': regionalColor }}>
            {regiao}{porte && <> · Porte {porte}</>}
          </p>
          <h3 id={headingId}>
            <button
              type="button"
              className="unidade-card-title-btn"
              onClick={() => onSelect?.(id)}
              aria-pressed={isSelected}
              aria-describedby={actionId}
            >
              {nome}
            </button>
          </h3>
        </div>
        <span className={`unidade-card-status unidade-tone--${riskTone}`}>{riskLabel}</span>
      </header>

      <dl className="unidade-card-indicators">
        {indicators.map(({ label, value, note, tone }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd className={tone ? `unidade-tone--${tone}` : undefined}>{value}</dd>
            <dd className="unidade-card-note">{note}</dd>
          </div>
        ))}
      </dl>

      <section className="unidade-card-funnel" aria-labelledby={funnelHeadingId}>
        <h4 id={funnelHeadingId}>Funil de tarefas · 90 dias</h4>
        <dl className="unidade-card-stages">
          {stages.map(({ label, value, tone }) => {
            const share = funnel90d.gerada > 0 ? Math.min(100, Math.max(0, value / funnel90d.gerada * 100)) : 0;

            return (
              <div key={label} className={tone ? `unidade-tone--${tone}` : undefined}>
                <dt>{label}</dt>
                <dd>
                  {formatarNumero(value)}
                  <span className="unidade-stage-track" aria-hidden="true">
                    <span style={{ inlineSize: `${share}%` }} />
                  </span>
                </dd>
              </div>
            );
          })}
        </dl>
      </section>

      <footer className="unidade-card-footer">
        <span
          id={actionId}
          className={`unidade-card-action${isSelected ? ' is-selected' : ''}`}
          aria-hidden="true"
        >
          {isSelected ? 'Unidade selecionada · Limpar filtro' : 'Filtrar por unidade'}
        </span>
      </footer>
    </article>
  );
}
