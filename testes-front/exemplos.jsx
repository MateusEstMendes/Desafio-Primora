import { useState } from 'react';
import { formatarNumero as numero } from '../src/utils/metrics.js';
import { categoriasSaude, etapas, eventos, meses, naturezas, percentual, regioes, tendencias, variacao } from './dados.js';
import { Marcador, Opcoes, SerieTemporal, Tabela, Trilha } from './graficos.jsx';

export function Tendencia({ motor, tema }) {
  const [periodo, setPeriodo] = useState(6);
  const dados = tendencias.slice(-periodo);
  const inicio = dados[0];
  const fim = dados.at(-1);

  return <>
    <div className="chart-toolbar">
      <Opcoes titulo="Período da tendência" valor={periodo} onChange={setPeriodo} opcoes={[[3, '3 meses'], [6, '6 meses']]} />
      <span className="unit">{inicio.mes} a {fim.mes}</span>
    </div>
    <div className="series-key" aria-label="Séries da tendência">
      <div>
        <Marcador cor="var(--brand-primary)">Engajamento</Marcador>
        <strong>{percentual(fim.engajamento)}</strong>
        <span>{variacao(fim.engajamento - inicio.engajamento, 'p.p.')}</span>
      </div>
      <div>
        <Marcador cor="var(--brand-cyan)">Conversão</Marcador>
        <strong>{percentual(fim.conversao)}</strong>
        <span>{variacao(fim.conversao - inicio.conversao, 'p.p.')}</span>
      </div>
    </div>
    <SerieTemporal motor={motor} tema={tema} dados={dados} id="pulso" />
    <Tabela titulo="Engajamento e conversão por mês" colunas={['Mês', 'Engajamento', 'Conversão']} linhas={dados.map((d) => [d.mes, percentual(d.engajamento), percentual(d.conversao)])} />
  </>;
}

export function Ranking() {
  const [ordem, setOrdem] = useState('taxaRiscoProporcional');
  const [foco, setFoco] = useState(regioes[0].id);
  const linhas = [...regioes].sort((a, b) => b[ordem] - a[ordem]);
  const regional = regioes.find((d) => d.id === foco);

  return <>
    <div className="chart-toolbar">
      <Opcoes titulo="Ordenar ranking por" valor={ordem} onChange={setOrdem} opcoes={[['taxaRiscoProporcional', 'Por taxa'], ['riscoAbsolutoCalculado', 'Por volume']]} />
    </div>
    <div className="ranking-grid">
      <span>Regional</span><span>Taxa de risco<br /><small>0–30%</small></span><span>Contas em risco<br /><small>0–120</small></span>
      {linhas.map((d) => (
        <button className="ranking-row" type="button" key={d.id} aria-pressed={d.id === foco} onClick={() => setFoco(d.id)}>
          <span>{d.nome}</span>
          <span><strong>{percentual(d.taxaRiscoProporcional)}</strong><Trilha valor={d.taxaRiscoProporcional / 30 * 100} cor="var(--status-critical-text)" /></span>
          <span><strong>{numero(d.riscoAbsolutoCalculado)}</strong><Trilha valor={d.riscoAbsolutoCalculado / 120 * 100} cor="var(--brand-primary)" /></span>
        </button>
      ))}
    </div>
    <p className="selection-note" role="status"><strong>{regional.nome}</strong> · {numero(regional.riscoAbsolutoCalculado)} de {numero(regional.carteiraTotalClientes)} contas em Risco ou Crítico.</p>
    <Tabela titulo="Risco por regional" colunas={['Regional', 'Carteira', 'Em risco', 'Taxa']} linhas={linhas.map((d) => [d.nome, numero(d.carteiraTotalClientes), numero(d.riscoAbsolutoCalculado), percentual(d.taxaRiscoProporcional)])} />
  </>;
}

export function Composicao() {
  const [foco, setFoco] = useState('todas');
  const selecionadas = foco === 'todas' ? regioes : regioes.filter((d) => d.id === foco);
  const total = selecionadas.reduce((soma, d) => soma + d.carteiraTotalClientes, 0);
  const dados = categoriasSaude.map((cat) => {
    const valor = selecionadas.reduce((soma, d) => soma + d.saudeCarteira[cat.id], 0);
    return { ...cat, valor, taxa: valor / total * 100 };
  });

  return <>
    <div className="chart-toolbar">
      <label className="select-label">Regional
        <select value={foco} onChange={(e) => setFoco(e.target.value)}>
          <option value="todas">Todas as regionais</option>
          {regioes.map((d) => <option key={d.id} value={d.id}>{d.nome}</option>)}
        </select>
      </label>
    </div>
    <div className="composition-total" role="status"><strong>{numero(total)}</strong> contas na carteira</div>
    <div className="composition-track" aria-hidden="true">
      {dados.map((d) => <div key={d.id} style={{ width: `${d.taxa}%`, background: d.cor }} />)}
    </div>
    <ul className="composition-labels">
      {dados.map((d) => (
        <li key={d.id}>
          <Marcador cor={d.cor}>{d.nome}</Marcador>
          <strong>{percentual(d.taxa)}</strong>
          <span>{numero(d.valor)} contas</span>
        </li>
      ))}
    </ul>
    <Tabela titulo="Composição da carteira" colunas={['Status', 'Contas', 'Participação']} linhas={dados.map((d) => [d.nome, numero(d.valor), percentual(d.taxa)])} />
  </>;
}

export function Funil() {
  const [base, setBase] = useState('taxa');

  return <>
    <div className="chart-toolbar">
      <Opcoes titulo="Base da taxa do funil" valor={base} onChange={setBase} opcoes={[['taxa', 'Sobre geradas'], ['taxaSobreAnterior', 'Sobre etapa anterior']]} />
      <span className="unit">Últimos 90 dias</span>
    </div>
    <ol className="funnel">
      {etapas.map((d) => (
        <li key={d.nome}>
          <div className="funnel-label"><strong>{d.nome}</strong><span><b>{numero(d.valor)}</b> tarefas</span></div>
          <Trilha valor={d.taxa} cor={d.cor} />
          <div className="funnel-note">
            {d[base] === null ? <span>Etapa inicial</span> : <strong>{percentual(d[base])}</strong>}
            {d.perda !== null && <span>{numero(d.perda)} tarefas a menos que na etapa anterior</span>}
          </div>
        </li>
      ))}
    </ol>
    <p className="chart-note">O comprimento das barras usa as tarefas geradas como base.</p>
    <Tabela titulo="Etapas do funil comercial" colunas={['Etapa', 'Tarefas', '% das geradas', '% da anterior']} linhas={etapas.map((d) => [d.nome, numero(d.valor), percentual(d.taxa), d.taxaSobreAnterior === null ? '—' : percentual(d.taxaSobreAnterior)])} />
  </>;
}

export function Score({ motor, tema }) {
  const atual = tendencias.at(-1).score;
  return <>
    <div className="score-head">
      <p><strong>{atual}</strong> de 100 pontos</p><b>Saudável em novembro</b>
    </div>
    <ul className="score-key">
      <li><Marcador cor="var(--status-success)">Saudável ≥ 70</Marcador></li>
      <li><Marcador cor="var(--status-warning)">Mediano 40 a &lt; 70</Marcador></li>
      <li><Marcador cor="var(--status-critical)">Crítico &lt; 40</Marcador></li>
    </ul>
    <SerieTemporal motor={motor} tema={tema} modo="score" dados={tendencias} />
    <p className="chart-note">A conta voltou à faixa saudável em novembro, após quatro amostras abaixo de 70.</p>
    <Tabela titulo="Score de saúde por mês" colunas={['Mês', 'Score em pontos', 'Faixa']} linhas={tendencias.map((d) => [d.mes, d.score, d.score >= 70 ? 'Saudável' : d.score >= 40 ? 'Mediano' : 'Crítico'])} />
  </>;
}

export function Eventos() {
  const [filtro, setFiltro] = useState('todos');
  const [mes, setMes] = useState('Ago');
  const visiveis = eventos.filter((d) => filtro === 'todos' || d.natureza === filtro);
  const selecionados = visiveis.filter((d) => d.mes === mes);
  const contagens = meses.map((item) => visiveis.filter((d) => d.mes === item).length);
  const maximo = Math.max(1, ...meses.map((item) => eventos.filter((d) => d.mes === item).length));

  return <>
    <div className="chart-toolbar">
      <Opcoes titulo="Natureza dos eventos" valor={filtro} onChange={setFiltro} opcoes={[['todos', 'Todos'], ...naturezas.map((d) => [d.id, d.nome])]} />
    </div>
    <div className="event-months" role="group" aria-label="Escolher mês da jornada">
      {meses.map((item, indice) => {
        const contagem = contagens[indice];
        return (
          <button key={item} type="button" aria-pressed={mes === item} aria-label={`${item}, ${contagem} ${contagem === 1 ? 'evento' : 'eventos'}`} onClick={() => setMes(item)}>
            <span>{item}</span>
            <span aria-hidden="true" className="month-track"><i style={{ height: `${contagem / maximo * 100}%` }} /></span>
            <span>{contagem}</span>
          </button>
        );
      })}
    </div>
    <div className="event-detail" aria-live="polite">
      <strong>{mes} · {selecionados.length} {selecionados.length === 1 ? 'evento' : 'eventos'}</strong>
      {selecionados.length ? (
        <ul>
          {selecionados.map((d) => {
            const natureza = naturezas.find((n) => n.id === d.natureza);
            return <li key={d.data}><span>{d.data}</span><span>{d.titulo}</span><Marcador cor={natureza.cor}>{natureza.nome}</Marcador></li>;
          })}
        </ul>
      ) : <p>Nenhum evento para este filtro no mês.</p>}
    </div>
    <Tabela titulo="Eventos da natureza selecionada em todos os meses" colunas={['Data', 'Evento', 'Natureza']} linhas={visiveis.map((d) => [d.data, d.titulo, naturezas.find((n) => n.id === d.natureza).nome])} />
  </>;
}

export function Multiplos({ motor, tema }) {
  const [periodo, setPeriodo] = useState(6);
  return <>
    <div className="chart-toolbar">
      <Opcoes titulo="Período regional" valor={periodo} onChange={setPeriodo} opcoes={[[3, '3 meses'], [6, '6 meses']]} />
      <span className="unit">Engajamento · escala 0–100%</span>
    </div>
    <div className="multiples">
      {regioes.map((d) => {
        const dados = meses.map((mes, i) => ({ mes, engajamento: d.historico[i] })).slice(-periodo);
        return (
          <section key={d.id} aria-label={d.nome}>
            <div className="multiples-heading">
              <h3>{d.nome}</h3>
              <strong>{variacao(dados.at(-1).engajamento - dados[0].engajamento, 'p.p.')}</strong>
            </div>
            <SerieTemporal motor={motor} tema={tema} modo="regional" dados={dados} />
          </section>
        );
      })}
    </div>
    <Tabela titulo="Engajamento mensal por regional" colunas={['Mês', ...regioes.map((d) => d.nome)]} linhas={meses.map((mes, i) => [mes, ...regioes.map((d) => percentual(d.historico[i]))]).slice(-periodo)} />
  </>;
}
