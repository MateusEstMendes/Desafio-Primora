import { useEffect, useRef } from 'react';
import { areaY, dot, lineY, plot, pointerX, rect, ruleY, tip } from '@observablehq/plot';
import { perfilTemporal } from './modelo-temporal.js';

export default function MotorPlot({ dados, modo, tema }) {
  const elemento = useRef(null);

  useEffect(() => {
    const container = elemento.current;
    const { cores, series, tendencia, compacto, altura, formato, faixas, limites, marcas } = perfilTemporal(modo, tema);
    let ultimaLargura = 0;
    const desenhar = () => {
      const width = container.clientWidth;
      if (width === 0 || width === ultimaLargura) return;
      ultimaLargura = width;
      const grafico = plot({
        width,
        height: altura,
        marginTop: 12,
        marginRight: 17,
        marginLeft: compacto ? 40 : 47,
        marginBottom: 29,
        style: { fontFamily: 'Inter Variable, sans-serif', fontSize: '13px', color: cores.chartAxis },
        ariaLabel: 'Série temporal em Observable Plot',
        ariaDescription: 'Os valores estão na tabela abaixo.',
        x: { type: 'point', domain: dados.map((d) => d.mes), padding: 0, label: null, tickSize: 0 },
        y: {
          domain: [0, 100],
          ticks: marcas,
          tickFormat: (valor) => modo === 'score' ? valor : `${valor}%`,
          label: null,
          tickSize: 0
        },
        marks: [
          faixas.length ? rect(faixas, { y1: 'min', y2: 'max', fill: 'cor', fillOpacity: 0.7 }) : null,
          ruleY(marcas, { stroke: cores.chartGrid }),
          limites.length ? ruleY(limites, { stroke: cores.chartAxis, strokeDasharray: '4 4' }) : null,
          tendencia ? areaY(dados, { x: 'mes', y: 'engajamento', fill: series[0].cor, fillOpacity: 0.13 }) : null,
          ...series.flatMap((serie) => [
            lineY(dados, { x: 'mes', y: serie.chave, stroke: serie.cor, strokeWidth: compacto ? 2 : 3, strokeDasharray: serie.tracejada ? '6 4' : undefined }),
            dot(dados, { x: 'mes', y: serie.chave, fill: serie.cor, r: compacto ? 2 : 3 })
          ]),
          tip(dados, pointerX({
            x: 'mes',
            y: series[0].chave,
            title: (d) => [d.mes, ...series.map((serie) => `${serie.nome}  ${formato(d[serie.chave])}`)].join('\n'),
            fill: cores.bgSurface,
            stroke: cores.borderStrong,
            textFill: cores.textPrimary
          }))
        ]
      });
      container.replaceChildren(grafico);
    };
    desenhar();
    const observer = new ResizeObserver(desenhar);
    observer.observe(container);
    return () => {
      observer.disconnect();
      container.replaceChildren();
    };
  }, [dados, modo, tema]);

  return <div ref={elemento} className="external-plot" />;
}
