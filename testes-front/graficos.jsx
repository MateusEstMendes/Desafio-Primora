import { lazy, Suspense } from 'react';
import {
  Area, AreaChart, CartesianGrid, Line, LineChart, ReferenceArea, ReferenceLine,
  ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts';
import { perfilTemporal } from './modelo-temporal.js';

export function Opcoes({ titulo, valor, opcoes, onChange }) {
  return (
    <div className="options" role="group" aria-label={titulo}>
      {opcoes.map(([id, nome]) => (
        <button type="button" key={id} aria-pressed={id === valor} onClick={() => onChange(id)}>
          {nome}
        </button>
      ))}
    </div>
  );
}

export function Tabela({ titulo, colunas, linhas }) {
  return (
    <details className="data">
      <summary>Ver dados em tabela</summary>
      <div className="table-scroll">
        <table>
          <caption className="sr-only">{titulo}</caption>
          <thead><tr>{colunas.map((nome) => <th key={nome} scope="col">{nome}</th>)}</tr></thead>
          <tbody>
            {linhas.map(([nome, ...valores]) => (
              <tr key={nome}>
                <th scope="row">{nome}</th>
                {valores.map((valor, i) => <td key={colunas[i + 1]}>{valor}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

export function Marcador({ cor, children }) {
  return <span className="marker"><i style={{ '--mark': cor }} aria-hidden="true" />{children}</span>;
}

export function Trilha({ valor, cor }) {
  return (
    <span className="track" aria-hidden="true">
      <span style={{ width: `${valor}%`, background: cor }} />
    </span>
  );
}

const grade = 'var(--chart-grid)';
const eixo = { fill: 'var(--chart-axis)', fontSize: 13 };
const tooltip = {
  background: 'var(--bg-surface)',
  border: '1px solid var(--border-default)',
  color: 'var(--text-primary)',
  borderRadius: 10
};

const MotorECharts = lazy(() => import('./motor-echarts.jsx'));
const MotorPlot = lazy(() => import('./motor-plot.jsx'));
const motores = { echarts: MotorECharts, plot: MotorPlot };

export function SerieTemporal({ dados, id, modo = 'tendencia', motor, tema }) {
  const Motor = motores[motor];
  const className = modo === 'regional' ? 'small-plot' : 'timeline-plot';
  return (
    <div className={className} data-motor={motor}>
      {Motor ? (
        <Suspense fallback={<p role="status">Carregando gráfico…</p>}>
          <Motor dados={dados} modo={modo} tema={tema} />
        </Suspense>
      ) : <SerieRecharts dados={dados} id={id} modo={modo} tema={tema} />}
    </div>
  );
}

function SerieRecharts({ dados, id, modo, tema }) {
  const { series, tendencia, compacto, altura, formato, marcas, limites, faixas } = perfilTemporal(modo, tema);
  const Chart = tendencia ? AreaChart : LineChart;
  const Serie = tendencia ? Area : Line;
  const ativo = { r: 6, stroke: 'var(--bg-surface)', strokeWidth: 2 };

  return (
    <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: altura }}>
      <Chart accessibilityLayer data={dados} margin={{ top: 12, right: 16, left: 0, bottom: 2 }}>
        {tendencia && (
          <defs>
            <linearGradient id={`area-${id}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={series[0].cor} stopOpacity={0.24} />
              <stop offset="100%" stopColor={series[0].cor} stopOpacity={0.02} />
            </linearGradient>
          </defs>
        )}
        {faixas.map(({ min, max, cor }) => (
          <ReferenceArea key={min} y1={min} y2={max} fill={cor} fillOpacity={0.7} />
        ))}
        <CartesianGrid vertical={false} stroke={grade} />
        {limites.map((limite) => (
          <ReferenceLine key={limite} y={limite} stroke="var(--chart-axis)" strokeDasharray="4 4" />
        ))}
        <XAxis dataKey="mes" tick={eixo} tickSize={0} tickMargin={8} axisLine={false} interval={0} />
        <YAxis
          width={compacto ? 36 : 42}
          domain={[0, 100]}
          ticks={marcas}
          tickFormatter={(valor) => modo === 'score' ? valor : `${valor}%`}
          tick={eixo}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip formatter={formato} contentStyle={tooltip} cursor={{ stroke: 'var(--chart-axis)', strokeDasharray: '4 4' }} isAnimationActive={false} />
        {series.map(({ chave, nome, cor, tracejada }, i) => (
          <Serie
            key={chave}
            name={nome}
            dataKey={chave}
            stroke={cor}
            strokeWidth={compacto ? 2 : 3}
            strokeDasharray={tracejada ? '6 4' : undefined}
            fill={tendencia && i === 0 ? `url(#area-${id})` : 'none'}
            dot={{ r: compacto ? 2 : 3, fill: cor, stroke: 'var(--bg-surface)', strokeWidth: 1 }}
            activeDot={ativo}
            isAnimationActive={false}
          />
        ))}
      </Chart>
    </ResponsiveContainer>
  );
}
