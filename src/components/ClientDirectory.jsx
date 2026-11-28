import React, { useMemo, useState, useEffect, useDeferredValue, useRef } from 'react';
import { Input, Tag, Empty, Pagination, Button, Table, Drawer, Progress } from 'antd';
import { ThunderboltOutlined, ArrowRightOutlined, PlusOutlined } from '@ant-design/icons';
import SegmentedPill from './SegmentedPill';
import { getRiskSemanticTokens, getRegionalColors } from '../utils/themeTokens';
import './componentsCSS/Comparativo.css';
import './componentsCSS/ClientDirectory.css';

const BASE_CLIENT_IDS = new Set(['CLI-001', 'CLI-002', 'CLI-003']);
const normalizarBusca = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
const isClienteNovo = cli => !BASE_CLIENT_IDS.has(cli.id) || cli.isNovo;

export default function ClientDirectory({
  clientes: todosClientes,
  tenants,
  selectedTenantId,
  selectedClientId,
  themeTokens,
  onSelectClient,
  onOpenAddClient
}) {
  const [filtroTipoClientes, setFiltroTipoClientes] = useState('todos');
  const [buscaCliente, setBuscaCliente] = useState('');
  const buscaAdiada = useDeferredValue(buscaCliente);
  const [pagina, setPagina] = useState(1);
  const [tamanhoPagina, setTamanhoPagina] = useState(6);
  const [drawerClient, setDrawerClient] = useState(null);
  const pendingJourney = useRef(null);
  useEffect(() => { setPagina(1); }, [selectedTenantId, buscaAdiada]);
  const regionalColors = useMemo(() => getRegionalColors(themeTokens), [themeTokens]);
  const clientesRegionais = useMemo(() => todosClientes.filter(cli => selectedTenantId === 'todos' || cli.tenantId === selectedTenantId), [todosClientes, selectedTenantId]);
  const indiceBusca = useMemo(() => new Map(todosClientes.map(cli => [cli.id, normalizarBusca(`${cli.id} ${cli.nome} ${cli.segmento || ''}`)])), [todosClientes]);
  const contagens = useMemo(() => ({ novos: clientesRegionais.filter(isClienteNovo).length, risco: clientesRegionais.filter(cli => cli.statusSaude === 'Risco' || cli.statusSaude === 'Crítico').length }), [clientesRegionais]);
  const clientesFiltrados = useMemo(() => {
    const query = normalizarBusca(buscaAdiada.trim());
    return clientesRegionais.filter(cli => {
      if (query && !indiceBusca.get(cli.id)?.includes(query)) return false;
      if (filtroTipoClientes === 'novos') return isClienteNovo(cli);
      if (filtroTipoClientes === 'risco') return cli.statusSaude === 'Risco' || cli.statusSaude === 'Crítico';
      return true;
    });
  }, [clientesRegionais, indiceBusca, buscaAdiada, filtroTipoClientes]);
  const totalNovosGeral = contagens.novos;

  const paginaAtual = Math.min(pagina, Math.max(1, Math.ceil(clientesFiltrados.length / tamanhoPagina)));
  const clientesPaginados = clientesFiltrados.slice((paginaAtual - 1) * tamanhoPagina, paginaAtual * tamanhoPagina);
  return (
      <section className="flat-card comparativo-clients-section" aria-busy={buscaAdiada !== buscaCliente} aria-labelledby="regional-clients-heading">
        <div className="comparativo-clients-header">
          <div>
            {totalNovosGeral > 0 && (
              <div style={{ marginBottom: 6 }}>
                <span className="badge-novo-cliente">
                  <ThunderboltOutlined /> {totalNovosGeral} {totalNovosGeral === 1 ? 'Novo Cliente Adicionado' : 'Novos Clientes Adicionados'}
                </span>
              </div>
            )}
            <h2 tabIndex={-1} id="regional-clients-heading" className="flat-card-title">
              {selectedTenantId === 'todos'
                ? 'Clientes das Unidades Regionais'
                : `Clientes Vinculados: ${tenants.find((t) => t.id === selectedTenantId)?.nome || 'Regional'}`}
            </h2>
          </div>

          {onOpenAddClient && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={onOpenAddClient}
              style={{ fontWeight: 600, borderRadius: 8, height: 38 }}
            >
              Novo Cliente
            </Button>
          )}
        </div>

        {/* Filtros e Busca */}
        <div className="comparativo-clients-controls-bar">
          <SegmentedPill
            size="sm"
            ariaLabel="Filtro de clientes da carteira"
            value={filtroTipoClientes}
            onChange={(value) => { setFiltroTipoClientes(value); setPagina(1); }}
            options={[
              {
                value: 'todos',
                label: `Todos (${clientesRegionais.length})`
              },
              {
                value: 'novos',
                label: `Novos (${contagens.novos})`
              },
              {
                value: 'risco',
                label: `Risco / Crítico (${contagens.risco})`
              }
            ]}
          />

          <Input.Search
            aria-label="Buscar cliente por nome, código ou segmento" placeholder="Nome, código ou segmento"
            value={buscaCliente}
            onChange={(e) => { setBuscaCliente(e.target.value); setPagina(1); }}
            enterKeyHint="search"
            inputMode="search"
            allowClear
            className="client-directory-search"
            size="small"
          />
        </div>

        {/* Grid de Cards dos Clientes */}
        {clientesFiltrados.length === 0 ? (
          <Empty
            description="Nenhum cliente encontrado com os filtros atuais."
            style={{ margin: '24px 0' }}
          >
            <button type="button" className="flat-action-btn" onClick={() => { setBuscaCliente(''); setFiltroTipoClientes('todos'); setPagina(1); }}>Limpar busca e filtros</button>
          </Empty>
        ) : (
          <>
            <div className="client-directory-table-desktop">
              <Table
                dataSource={clientesPaginados}
                rowKey="id"
                pagination={false}
                size="small"
                className="dense-client-table"
                onRow={(cli) => ({
                  onClick: () => onSelectClient?.(cli),
                  style: { cursor: 'pointer' },
                  className: selectedClientId === cli.id ? 'dense-client-row--selected' : ''
                })}
                columns={[
                  {
                    title: 'Cliente',
                    dataIndex: 'nome',
                    key: 'nome',
                    align: 'left',
                    render: (nome, cli) => (
                      <div className="dense-client-cell-name">
                        <span className="client-mini-code">{cli.id}</span>
                        <button
                          type="button"
                          className="dense-client-name-button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectClient?.(cli);
                          }}
                        >
                          {nome}
                        </button>
                        {isClienteNovo(cli) && <span className="badge-novo-cliente">Novo</span>}
                      </div>
                    )
                  },
                  {
                    title: 'Segmento',
                    dataIndex: 'segmento',
                    key: 'segmento',
                    align: 'left',
                    render: (seg) => <span className="client-mini-segment">{seg || '—'}</span>
                  },
                  {
                    title: 'Regional',
                    dataIndex: 'unidadeNome',
                    key: 'unidadeNome',
                    align: 'left',
                    render: (unidadeNome, cli) => (
                      <span className="client-mini-regional-badge">
                        <span className="geo-dot" style={{ backgroundColor: regionalColors[cli.tenantId] || themeTokens.brandPrimary }} />
                        <span>{unidadeNome?.replace('Unidade ', '') || '—'}</span>
                      </span>
                    )
                  },
                  {
                    title: 'Status',
                    dataIndex: 'statusSaude',
                    key: 'statusSaude',
                    align: 'left',
                    render: (status) => {
                      const sem = getRiskSemanticTokens(status, themeTokens);
                      return (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '2px 8px',
                            borderRadius: 999,
                            fontSize: 12,
                            fontWeight: 500,
                            lineHeight: '18px',
                            color: sem.color,
                            backgroundColor: sem.bg,
                            border: `1px solid ${sem.border}`
                          }}
                        >
                          <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: sem.color }} aria-hidden="true" />
                          <span>{status}</span>
                        </span>
                      );
                    }
                  },
                  {
                    title: 'Score',
                    dataIndex: 'scoreSaudeAtual',
                    key: 'scoreSaudeAtual',
                    align: 'right',
                    render: (score, cli) => {
                      const sem = getRiskSemanticTokens(cli.statusSaude, themeTokens);
                      return <strong className="tabular-nums" style={{ color: sem.color }}>{score}</strong>;
                    }
                  },
                  {
                    title: 'Ticket Mensal',
                    dataIndex: 'ticketMedioMensal',
                    key: 'ticketMedioMensal',
                    align: 'right',
                    render: (ticket) => <strong className="tabular-nums">{ticket}</strong>
                  },
                  {
                    title: 'Ações',
                    key: 'acoes',
                    align: 'right',
                    width: 110,
                    render: (_, cli) => (
                      <button
                        type="button"
                        className="flat-action-btn"
                        style={{ minHeight: 32, padding: '4px 10px' }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setDrawerClient(cli);
                        }}
                        aria-label={`Abrir visão 360 de ${cli.nome}`}
                      >
                        Visão 360
                      </button>
                    )
                  }
                ]}
              />
            </div>

            <div className="client-mini-card-grid client-directory-cards-mobile">
              {clientesPaginados.map((cli) => {
              const novo = isClienteNovo(cli);
              const semTokens = getRiskSemanticTokens(cli.statusSaude, themeTokens);
              const corRegional = regionalColors[cli.tenantId] || themeTokens.brandPrimary;
              const inspectLabel = selectedClientId === cli.id ? 'Conta selecionada' : 'Ver jornada';

              return (
                <article
                  key={cli.id}
                  onClick={() => onSelectClient?.(cli)}
                  className={`client-mini-card ${selectedClientId === cli.id ? 'client-directory-card--selected' : ''}`}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span className="client-mini-code">{cli.id}</span>
                        {novo && <span className="badge-novo-cliente">Novo</span>}
                      </div>
                      <h4 className="client-mini-name">{cli.nome}</h4>
                      <span className="client-mini-segment">{cli.segmento}</span>
                    </div>

                    <div className="client-mini-score-box">
                      <span className="client-mini-score-val" style={{ color: semTokens.color }}>
                        {cli.scoreSaudeAtual}
                      </span>
                      <span className="client-mini-score-sub">SCORE</span>
                    </div>
                  </div>

                  <div className="client-mini-meta-row">
                    <span className="client-mini-regional-badge">
                      <span className="geo-dot" style={{ backgroundColor: corRegional }} />
                      <span>{cli.unidadeNome?.replace('Unidade ', '')}</span>
                    </span>

                    <Tag
                      style={{ margin: 0, borderRadius: 6, fontSize: 11, color: semTokens.color, backgroundColor: semTokens.bg, borderColor: semTokens.border }}
                    >
                      {cli.statusSaude}
                    </Tag>
                  </div>

                  <div className="client-mini-footer">
                    <div>
                      <span className="client-mini-finance-label">Ticket Mensal</span>
                      <strong className="client-mini-finance-val">{cli.ticketMedioMensal}</strong>
                    </div>

                    {onSelectClient && (
                      <button
                        type="button"
                        className="client-mini-inspect-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectClient(cli);
                        }}
                        aria-label={`${inspectLabel}: ${cli.nome}`} aria-current={selectedClientId === cli.id ? 'true' : undefined} title="Ver jornada deste cliente"
                      >
                        <span>{inspectLabel}</span>
                        <ArrowRightOutlined aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
          </>
        )}
        <div className="client-directory-pagination">
          <span role="status" aria-live="polite">{clientesFiltrados.length ? `${(paginaAtual - 1) * tamanhoPagina + 1}–${Math.min(paginaAtual * tamanhoPagina, clientesFiltrados.length)} de ${clientesFiltrados.length} clientes` : '0 clientes'}</span>
          <Pagination current={paginaAtual} pageSize={tamanhoPagina} total={clientesFiltrados.length}
            showSizeChanger={false} responsive onChange={setPagina} />
          <label className="client-directory-page-size">Por página
            <select aria-label="Clientes por página" value={tamanhoPagina} onChange={event => { setTamanhoPagina(Number(event.target.value)); setPagina(1); }}>
              {[6, 12, 24].map(size => <option key={size} value={size}>{size}</option>)}
            </select>
          </label>
        </div>

        <Drawer
          title={drawerClient ? `${drawerClient.nome} (${drawerClient.id})` : 'Visão 360 da Conta'}
          placement="right"
          width={420}
          styles={{ wrapper: { maxWidth: '100vw' } }}
          open={Boolean(drawerClient)}
          onClose={() => setDrawerClient(null)}
          afterOpenChange={(open) => {
            if (open || !pendingJourney.current) return;
            const cliente = pendingJourney.current;
            pendingJourney.current = null;
            onSelectClient?.(cliente);
          }}
        >
          {drawerClient && (() => {
            const sem = getRiskSemanticTokens(drawerClient.statusSaude, themeTokens);
            const eventosRecentes = [...(drawerClient.eventos || [])]
              .sort((a, b) => new Date(b.data) - new Date(a.data))
              .slice(0, 5);
              const scoreVal = Math.min(100, Math.max(0, Number(drawerClient.scoreSaudeAtual || 0)));
              const histScore = drawerClient.historicoScore || [];
              const delta6m = histScore.length >= 2 ? histScore[histScore.length - 1].score - histScore[0].score : 0;
              return (
                <div className="drawer-360-content">
                  <div className="drawer-360-summary">
                    <div>
                      <span className="client-mini-segment">{drawerClient.segmento || 'Segmento não informado'}</span>
                      <div className="drawer-360-tags">
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '2px 8px',
                            borderRadius: 999,
                            fontSize: 12,
                            fontWeight: 500,
                            lineHeight: '18px',
                            color: sem.color,
                            backgroundColor: sem.bg,
                            border: `1px solid ${sem.border}`
                          }}
                        >
                          <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: sem.color }} aria-hidden="true" />
                          <span>{drawerClient.statusSaude}</span>
                        </span>
                        <span className="client-mini-regional-badge">
                          <span className="geo-dot" style={{ backgroundColor: regionalColors[drawerClient.tenantId] || themeTokens.brandPrimary }} />
                          <span>{drawerClient.unidadeNome?.replace('Unidade ', '')}</span>
                        </span>
                      </div>
                    </div>
                    <div className="drawer-360-score">
                      <strong className="tabular-nums" style={{ color: sem.color }}>{scoreVal}</strong>
                      <span>SCORE</span>
                    </div>
                  </div>

                  <div className="drawer-360-section">
                    <h4>Vetores de composição do Score</h4>
                    <div className="drawer-360-vector">
                      <span>Saúde operacional</span>
                      <Progress percent={scoreVal} size="small" strokeColor={sem.color} showInfo={false} />
                      <strong className="tabular-nums">{scoreVal}/100</strong>
                    </div>
                    <div className="drawer-360-vector">
                      <span>Variação acumulada ({histScore.length || 6}m)</span>
                      <strong
                        className="tabular-nums"
                        style={{
                          color: delta6m > 0 ? themeTokens.statusSuccessText : delta6m < 0 ? themeTokens.statusCriticalText : themeTokens.textSecondary
                        }}
                      >
                        {delta6m > 0 ? `+${delta6m}` : delta6m} pts
                      </strong>
                    </div>
                    <div className="drawer-360-vector">
                      <span>Tempo de contrato</span>
                      <strong className="tabular-nums">{drawerClient.tempoContratoMeses ?? 12} meses</strong>
                    </div>
                    <div className="drawer-360-vector">
                      <span>Ticket mensal</span>
                      <strong className="tabular-nums">{drawerClient.ticketMedioMensal}</strong>
                    </div>
                  </div>

                <div className="drawer-360-section">
                  <h4>Interações recentes ({eventosRecentes.length})</h4>
                  {eventosRecentes.length === 0 ? (
                    <p className="client-mini-segment">Nenhum evento registrado para esta conta.</p>
                  ) : (
                    <ul className="drawer-360-events">
                      {eventosRecentes.map((ev) => (
                        <li key={ev.id}>
                          <span>{ev.tipo}</span>
                          <time className="tabular-nums" dateTime={ev.data}>
                            {new Date(ev.data).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                          </time>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {onSelectClient && (
                  <Button
                    type="primary"
                    block
                    icon={<ArrowRightOutlined />}
                    onClick={() => {
                      pendingJourney.current = drawerClient;
                      setDrawerClient(null);
                    }}
                  >
                    Abrir jornada completa
                  </Button>
                )}
              </div>
            );
          })()}
        </Drawer>
      </section>

  );
}
