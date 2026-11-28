import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, ChartNoAxesColumnIncreasing, ChartSpline, Layers3, ListFilter, Moon, PanelsTopLeft, Sun, Waypoints } from 'lucide-react';
import '@fontsource-variable/inter';
import '@fontsource-variable/plus-jakarta-sans';
import { applyThemeTokens } from '../src/utils/themeTokens.js';
import { Composicao, Eventos, Funil, Multiplos, Ranking, Score, Tendencia } from './exemplos.jsx';
import './estilos.css';

const motores = [
  ['recharts', 'Recharts'],
  ['echarts', 'Apache ECharts'],
  ['plot', 'Observable Plot']
];
const comparaveis = new Set(['tendencia', 'score', 'multiplos']);

const exemplos = [
  {
    id: 'tendencia', rotulo: 'Tendência executiva', tela: 'Visão Executiva', icone: ChartSpline, Componente: Tendencia,
    titulo: 'Engajamento e conversão',
    descricao: 'Duas séries percentuais no mesmo eixo mensal, com valor atual e variação do período.',
    pergunta: 'Como as duas métricas evoluíram no período?',
    atual: 'O Pulso da operação usa dois minigráficos com escalas locais.',
    proposta: 'O eixo comum permite comparar as magnitudes. A linha tracejada identifica a conversão além da cor.'
  },
  {
    id: 'ranking', rotulo: 'Ranking de risco', tela: 'Comparativo Regional', icone: ChartNoAxesColumnIncreasing, Componente: Ranking,
    titulo: 'Onde a exposição é maior?',
    descricao: 'Taxa e número de contas em risco alinhados por regional.',
    pergunta: 'Qual região concentra mais contas em risco e em qual o risco é mais disseminado?',
    atual: 'O gráfico composto sobrepõe o número de contas e a taxa em dois eixos.',
    proposta: 'Cada coluna tem sua própria escala. Alterne a ordenação para ver por que Nordeste e Sudeste lideram em critérios diferentes.'
  },
  {
    id: 'composicao', rotulo: 'Composição da carteira', tela: 'Comparativo Regional', icone: Layers3, Componente: Composicao,
    titulo: 'Saúde da carteira',
    descricao: 'Uma barra representa 100% das contas da regional selecionada ou do consolidado.',
    pergunta: 'Que parcela da carteira está em cada nível de saúde?',
    atual: 'O Comparativo Regional exibe a composição logo abaixo dos KPIs e aplica o filtro regional do painel.',
    proposta: 'A barra dá contexto de parte e todo. Os rótulos abaixo mantêm visíveis os valores dos menores segmentos.'
  },
  {
    id: 'funil', rotulo: 'Funil de tarefas', tela: 'Visão Executiva', icone: ListFilter, Componente: Funil,
    titulo: 'Onde o funil perde volume?',
    descricao: 'Os volumes de cada etapa compartilham a mesma linha de base.',
    pergunta: 'Em qual etapa se perdem mais tarefas?',
    atual: 'A Visão Executiva usa trilhas para mostrar a proporção sobre as tarefas geradas.',
    proposta: 'A contagem da perda aparece entre as etapas. O controle alterna o denominador das taxas exibidas.'
  },
  {
    id: 'score', rotulo: 'Score de saúde', tela: 'Jornada de Clientes', icone: Activity, Componente: Score,
    titulo: 'Evolução do score de saúde',
    descricao: 'As faixas de saúde dão contexto ao score de cada mês.',
    pergunta: 'Quando a conta mudou de faixa e onde está agora?',
    atual: 'A série já mostra o domínio 0–100 e duas linhas nos limiares.',
    proposta: 'Faixas de fundo e rótulos persistentes facilitam localizar as travessias. A seção mantém os limiares existentes.'
  },
  {
    id: 'eventos', rotulo: 'Eventos da jornada', tela: 'Jornada de Clientes', icone: Waypoints, Componente: Eventos,
    titulo: 'Atividade da conta ao longo do tempo',
    descricao: 'Selecione um mês para consultar os eventos e suas naturezas.',
    pergunta: 'Em que mês houve mais atividade e o que aconteceu?',
    atual: 'A distribuição por natureza fica na rosca. O histórico detalhado aparece em uma lista.',
    proposta: 'A faixa mensal dá acesso ao detalhe no mesmo lugar. A frequência de eventos contextualiza a atividade da conta.'
  },
  {
    id: 'multiplos', rotulo: 'Tendências regionais', tela: 'Visão Executiva', icone: PanelsTopLeft, Componente: Multiplos,
    titulo: 'Engajamento por regional',
    descricao: 'Quatro séries usam os mesmos meses e domínio de 0 a 100%.',
    pergunta: 'Qual regional evoluiu mais e qual perdeu engajamento?',
    atual: 'Maiores mudanças destaca variações extremas de engajamento.',
    proposta: 'Os pequenos múltiplos mostram todas as regionais. A mesma escala torna as trajetórias comparáveis.'
  }
];

function exemploDaUrl() {
  return exemplos.find((exemplo) => `#${exemplo.id}` === window.location.hash) || exemplos[0];
}

function App() {
  const [exemplo, setExemplo] = useState(exemploDaUrl);
  const [motor, setMotor] = useState('recharts');
  const [tema, setTema] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const { Componente } = exemplo;

  useEffect(() => {
    const sincronizar = () => setExemplo(exemploDaUrl());
    window.addEventListener('hashchange', sincronizar);
    return () => window.removeEventListener('hashchange', sincronizar);
  }, []);

  useEffect(() => {
    applyThemeTokens(tema);
  }, [tema]);

  return (
    <div className="lab">
      <a className="skip-link" href="#conteudo" onClick={(evento) => {
        evento.preventDefault();
        document.getElementById('conteudo').focus();
      }}>Ir para o gráfico</a>
      <header className="top">
        <div className="top-content">
          <div className="brand"><Activity size={20} aria-hidden="true" /> Painel Vetor</div>
          <button className="theme-toggle" type="button" onClick={() => setTema(tema === 'dark' ? 'light' : 'dark')}>
            {tema === 'dark' ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
            {tema === 'dark' ? 'Tema claro' : 'Tema escuro'}
          </button>
        </div>
      </header>
      <div className="layout">
        <div className="intro">
          <h1>Laboratório de gráficos</h1>
          <p>Sete propostas para a Visão Executiva, o Comparativo Regional e a Jornada de Clientes.</p>
        </div>
        <div className="workspace">
          <nav className="navigation" aria-label="Exemplos de gráficos">
            <h2>Exemplos</h2>
            <ul>
              {exemplos.map(({ id, rotulo, icone: Icone }) => (
                <li key={id}>
                  <a href={`#${id}`} aria-current={id === exemplo.id ? 'page' : undefined}>
                    <Icone size={18} aria-hidden="true" />{rotulo}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <main id="conteudo" tabIndex={-1} aria-labelledby="exemplo-titulo">
            <section className="chart-card" aria-labelledby="exemplo-titulo">
              <header className="chart-header">
                <div className="chart-origin"><span>{exemplo.tela}</span><span>Dados demonstrativos</span></div>
                <h2 id="exemplo-titulo">{exemplo.titulo}</h2>
                <p>{exemplo.descricao}</p>
              </header>
              <div className="chart-content" key={exemplo.id}>
                {comparaveis.has(exemplo.id) && (
                  <label className="select-label engine">Motor do gráfico
                    <select value={motor} onChange={(evento) => setMotor(evento.target.value)}>
                      {motores.map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}
                    </select>
                  </label>
                )}
                <Componente motor={motor} tema={tema} />
              </div>
            </section>
            <aside className="reading" aria-label="Como avaliar esta proposta">
              <div>
                <h3>Pergunta de negócio</h3>
                <p>{exemplo.pergunta}</p>
              </div>
              <div>
                <h3>No painel atual</h3>
                <p>{exemplo.atual}</p>
              </div>
              <div>
                <h3>O que observar</h3>
                <p>{exemplo.proposta}</p>
              </div>
            </aside>
          </main>
        </div>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
