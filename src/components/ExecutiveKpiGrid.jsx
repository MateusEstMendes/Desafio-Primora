import React from 'react';
import { m } from 'motion/react';
import { ArrowUpOutlined, ArrowDownOutlined, MinusOutlined } from '@ant-design/icons';
import { EXECUTIVE_EASE, NumberTicker } from './MotionPrimitives';
import { getTrendTone } from '../utils/themeTokens';

/**
 * Grade executiva reutilizável de KPIs (originada da Visão Executiva).
 * Suporta NumberTicker para valores numéricos ou texto formatado direto (displayValue).
 */
export function ExecutiveKpiGrid({ metrics = [], ariaLabel = 'Indicadores executivos' }) {
  return (
    <section className="reference-kpis" aria-label={ariaLabel}>
      {metrics.map((metric, idx) => {
        const hasTrend = Number.isFinite(metric.trend);
        const trendTone = getTrendTone(metric.trend, metric.lowerIsBetter);
        const tone = metric.tone === 'trend' ? trendTone : metric.tone;
        const trendLabel = { positive: 'Variação favorável', negative: 'Variação desfavorável', neutral: 'Sem variação' }[trendTone];
        return (
          <m.article
            key={metric.title}
            className={`reference-kpi${tone ? ` reference-kpi--${tone}` : ''}`}
            style={{ '--metric-accent': metric.color }}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: idx * 0.045, ease: EXECUTIVE_EASE }}
          >
            <h2>{metric.title}</h2>
            <div className="reference-kpi-bottom">
              <strong className={typeof metric.displayValue === 'string' && metric.displayValue.startsWith('R$') ? 'is-currency' : undefined}>
                {metric.displayValue !== undefined ? (
                  metric.displayValue
                ) : (
                  <NumberTicker
                    value={metric.rawValue}
                    isPercent={Boolean(metric.isPercent)}
                    decimals={metric.decimals ?? 1}
                  />
                )}
              </strong>
              {metric.note && (
                <span
                  className={
                    'metric-note ' +
                    (hasTrend ? `is-${trendTone}` : '')
                  }
                  aria-label={hasTrend ? `${trendLabel}: ${metric.note}` : undefined}
                >
                  {hasTrend && (metric.trend > 0 ? <ArrowUpOutlined /> : metric.trend < 0 ? <ArrowDownOutlined /> : <MinusOutlined />)}
                  {metric.note}
                </span>
              )}
            </div>
          </m.article>
        );
      })}
    </section>
  );
}

/**
 * Painel executivo com entrada animada suave (reutilizável entre abas).
 */
export function ExecutivePanel({
  children,
  className = 'reference-panel',
  delay = 0.08,
  ...props
}) {
  return (
    <m.section
      className={className}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay, ease: EXECUTIVE_EASE }}
      {...props}
    >
      {children}
    </m.section>
  );
}
