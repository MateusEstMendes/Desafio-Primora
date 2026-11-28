import { useEffect, useRef } from 'react';
import { init, use } from 'echarts/core';
import { LineChart } from 'echarts/charts';
import { GridComponent, MarkAreaComponent, MarkLineComponent, TooltipComponent } from 'echarts/components';
import { SVGRenderer } from 'echarts/renderers';
import { perfilTemporal } from './modelo-temporal.js';

use([LineChart, GridComponent, TooltipComponent, MarkLineComponent, MarkAreaComponent, SVGRenderer]);

export default function MotorECharts({ dados, modo, tema }) {
  const elemento = useRef(null);
  const instancia = useRef(null);

  useEffect(() => {
    const grafico = init(elemento.current, undefined, { renderer: 'svg' });
    instancia.current = grafico;
    const observer = new ResizeObserver(() => grafico.resize());
    observer.observe(elemento.current);
    return () => {
      observer.disconnect();
      grafico.dispose();
      instancia.current = null;
    };
  }, []);

  useEffect(() => {
    const { cores, series, tendencia, compacto, formato, faixas, limites } = perfilTemporal(modo, tema);
    const eixo = { color: cores.chartAxis, fontSize: 13 };
    const fundo = { color: cores.chartGrid };
    instancia.current.setOption({
      animation: false,
      textStyle: { fontFamily: 'Inter Variable, sans-serif' },
      grid: { left: compacto ? 40 : 47, right: 17, top: 12, bottom: 29 },
      tooltip: {
        trigger: 'axis',
        confine: true,
        backgroundColor: cores.bgSurface,
        borderColor: cores.borderDefault,
        textStyle: { color: cores.textPrimary },
        valueFormatter: formato
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: dados.map((d) => d.mes),
        axisLabel: { ...eixo, interval: 0 },
        axisLine: { show: false },
        axisTick: { show: false }
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: 100,
        interval: compacto ? 50 : 25,
        axisLabel: { ...eixo, formatter: (valor) => modo === 'score' ? valor : `${valor}%` },
        splitLine: { lineStyle: fundo }
      },
      series: series.map((serie, i) => ({
        type: 'line',
        name: serie.nome,
        data: dados.map((d) => d[serie.chave]),
        connectNulls: false,
        symbol: 'circle',
        symbolSize: compacto ? 4 : 6,
        itemStyle: { color: serie.cor },
        lineStyle: { color: serie.cor, width: compacto ? 2 : 3, type: serie.tracejada ? 'dashed' : 'solid' },
        areaStyle: tendencia && i === 0 ? { color: serie.cor, opacity: 0.13 } : undefined,
        markArea: i === 0 && faixas.length ? {
          silent: true,
          data: faixas.map(({ min, max, cor }) => [{ yAxis: min, itemStyle: { color: cor } }, { yAxis: max }])
        } : undefined,
        markLine: i === 0 && limites.length ? {
          silent: true,
          symbol: 'none',
          label: { color: cores.chartAxis, position: 'insideEndTop' },
          lineStyle: { color: cores.chartAxis, type: 'dashed' },
          data: limites.map((yAxis) => ({ yAxis }))
        } : undefined
      }))
    }, { notMerge: true });
  }, [dados, modo, tema]);

  return <div ref={elemento} className="external-plot" role="img" aria-label="Série temporal em Apache ECharts. Os valores estão na tabela abaixo." />;
}
