import { useChartMotion, activeChartDot } from '../utils/chartMotion';
import React, { useState, useMemo, useEffect, useLayoutEffect, useRef } from 'react';
import { m } from 'motion/react';
import { toast } from 'sonner';
import { EXECUTIVE_EASE } from '../components/MotionPrimitives';
import { ExecutiveKpiGrid, ExecutivePanel } from '../components/ExecutiveKpiGrid';
import ClientDirectory from '../components/ClientDirectory';
import SegmentedPill from '../components/SegmentedPill';
import ExecutiveChartTooltip, { usePieSliceRenderer } from '../components/ExecutiveChartTooltip';
import {
  Timeline,
  Typography,
  Empty,
  Button,
  Popconfirm
} from 'antd';
import {
  CheckCircleOutlined,
  AlertOutlined,
  ExclamationCircleOutlined,
  ShoppingCartOutlined,
  InfoCircleOutlined,
  ClockCircleOutlined,
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  CalendarOutlined,
  TeamOutlined,
  CustomerServiceOutlined,
  SyncOutlined,
  DownloadOutlined
} from '@ant-design/icons';
import ModalCliente from '../components/ModalCliente';
import ModalEvento from '../components/ModalEvento';
import ModalHistoricoMeses from '../components/ModalHistoricoMeses';
import ModalLixeira from '../components/ModalLixeira';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ReferenceArea,
  ReferenceLine,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import dayjs from 'dayjs';
import { agruparEventosPorDia, formatarNumero, formatarPercentual } from '../utils/metrics';
import { getRiskSemanticTokens, getScoreBandTokens } from '../utils/themeTokens';
import { useChartAutoReset } from '../utils/useChartAutoReset';
import { exportarTimelineClienteCsv } from '../utils/csvExport';
import '../components/componentsCSS/HistoricoClientes.css';

function getScoreBandColor(score, themeTokens) {
  return getScoreBandTokens(score, themeTokens).color;
}

export default function HistoricoClientes({
  initialClientId,
  dataset,
  isMobile = false,
  selectedTenantId = 'todos',
  onSelectTenant,
  themeTokens,
  onAddCliente,
  onUpdateCliente,
  onDeleteCliente,
  onAddEvento,
  onUpdateEvento,
  onDeleteEvento,
  onAddMesScore,
  onUpdateMesScore,
  onDeleteMesScore,
  clientesDesativados = [],
  onReativarCliente,
  onRestaurarDadosApi
}) {
  const detailRef = useRef(null);
  const [journeyFocusRequest, setJourneyFocusRequest] = useState(0);
  useLayoutEffect(() => {
    if (!journeyFocusRequest) return;
    const detail = detailRef.current;
    detail?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      block: 'start'
    });
    detail?.focus({ preventScroll: true });
  }, [journeyFocusRequest]);
  const chartMotion = useChartMotion();
  const scoreChartReset = useChartAutoReset(3000);
  const eventosDonutReset = useChartAutoReset(3000);
  const todosClientes = useMemo(() => dataset?.clientes || [], [dataset?.clientes]);
  const tenants = dataset?.tenants || [];

  // Modais de Gestão (CRUD)
  const [modalClienteOpen, setModalClienteOpen] = useState(false);
  const [modalClienteMode, setModalClienteMode] = useState('create');
  const [modalEventoOpen, setModalEventoOpen] = useState(false);
  const [modalEventoMode, setModalEventoMode] = useState('create');
  const [editingEvento, setEditingEvento] = useState(null);
  const [modalMesesOpen, setModalMesesOpen] = useState(false);
  const [modalLixeiraOpen, setModalLixeiraOpen] = useState(false);

  const openCreateEventoModal = () => {
    setEditingEvento(null);
    setModalEventoMode('create');
    setModalEventoOpen(true);
  };

  const clientesVisiveis = useMemo(() => {
    if (selectedTenantId === 'todos') return todosClientes;
    return todosClientes.filter((c) => c.tenantId === selectedTenantId);
  }, [todosClientes, selectedTenantId]);

  const [selectedClienteId, setSelectedClienteId] = useState(initialClientId || todosClientes[0]?.id || null);
  const [filtroCategoriaEvento, setFiltroCategoriaEvento] = useState('todos');
  const [activePieSlice, setActivePieSlice] = useState(-1);

  useEffect(() => {
    if (initialClientId) {
      setSelectedClienteId(initialClientId);
      setJourneyFocusRequest((request) => request + 1);
    }
  }, [initialClientId]);

  const pieSliceRenderer = usePieSliceRenderer(activePieSlice, eventosDonutReset.tooltipProps.active === false, 'index');
  useEffect(() => {
    if (clientesVisiveis.length > 0) {
      const exists = clientesVisiveis.some((c) => c.id === selectedClienteId);
      if (!exists) {
        setSelectedClienteId(clientesVisiveis[0].id);
      }
    }
  }, [clientesVisiveis, selectedClienteId]);

  const clienteSelecionado = useMemo(() => {
    return (
      clientesVisiveis.find((c) => c.id === selectedClienteId) ||
      todosClientes.find((c) => c.id === selectedClienteId) ||
      null
    );
  }, [clientesVisiveis, todosClientes, selectedClienteId]);

  useEffect(() => {
    setFiltroCategoriaEvento('todos');
    setActivePieSlice(-1);
  }, [clienteSelecionado?.id]);

  const eventosOrdenados = useMemo(() => {
    if (!clienteSelecionado?.eventos) return [];
    let lista = [...clienteSelecionado.eventos];
    lista.sort((a, b) => new Date(a.data).getTime() - new Date(b.data).getTime());

    if (filtroCategoriaEvento !== 'todos') {
      lista = lista.filter((e) => e.categoria === filtroCategoriaEvento);
    }
    return lista;
  }, [clienteSelecionado, filtroCategoriaEvento]);

  const eventosPorDia = useMemo(() => {
    return agruparEventosPorDia(eventosOrdenados);
  }, [eventosOrdenados]);

  const getStatusTokens = (status) => getRiskSemanticTokens(status, themeTokens);

  const getEventoCategoryMeta = (categoria) => {
    switch (categoria) {
      case 'sucesso':
        return {
          label: 'SUCESSO',
          badgeClass: 'geo-badge--success',
          color: themeTokens.statusSuccess,
          symbol: '●'
        };
      case 'critico':
        return {
          label: 'CRÍTICO',
          badgeClass: 'geo-badge--critical',
          color: themeTokens.statusCritical,
          symbol: '▲'
        };
      case 'alerta':
        return {
          label: 'ALERTA',
          badgeClass: 'geo-badge--warning',
          color: themeTokens.statusWarning,
          symbol: '▲'
        };
      case 'operacional':
        return {
          label: 'OPERACIONAL',
          badgeClass: 'geo-badge--cyan',
          color: themeTokens.brandCyan,
          symbol: '●'
        };
      case 'suporte':
        return {
          label: 'SUPORTE',
          badgeClass: 'geo-badge--warning',
          color: themeTokens.statusWarning,
          symbol: '◆'
        };
      case 'relacionamento':
        return {
          label: 'RELACIONAMENTO',
          badgeClass: 'geo-badge--cyan',
          color: themeTokens.brandCyan,
          symbol: '◆'
        };
      default:
        return {
          label: (categoria || 'comercial').toUpperCase(),
          badgeClass: 'geo-badge--brand',
          color: themeTokens.brandPrimary,
          symbol: '●'
        };
    }
  };

  const getTimelineItemProps = (evt, index = 0) => {
    const meta = getEventoCategoryMeta(evt.categoria);
    const horaFormatada = dayjs(evt.data).format('HH:mm');
    const dataCompleta = dayjs(evt.data).format('DD/MM/YYYY HH:mm');

    const color = meta.color;
    let dotIcon = <InfoCircleOutlined style={{ fontSize: 15 }} />;
    if (evt.categoria === 'sucesso') {
      dotIcon = <CheckCircleOutlined style={{ fontSize: 15 }} />;
    } else if (evt.categoria === 'critico') {
      dotIcon = <AlertOutlined style={{ fontSize: 15 }} />;
    } else if (evt.categoria === 'alerta') {
      dotIcon = <ExclamationCircleOutlined style={{ fontSize: 15 }} />;
    } else if (evt.categoria === 'comercial') {
      dotIcon = <ShoppingCartOutlined style={{ fontSize: 15 }} />;
    } else if (evt.categoria === 'suporte') {
      dotIcon = <CustomerServiceOutlined style={{ fontSize: 15 }} />;
    } else if (evt.categoria === 'relacionamento') {
      dotIcon = <TeamOutlined style={{ fontSize: 15 }} />;
    }

    return {
      key: evt.id,
      color,
      dot: dotIcon,
      children: (
        <m.div
          className="antd-timeline-card"
          initial={{ opacity: 0, x: -6 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.22, delay: Math.min(index * 0.04, 0.28), ease: EXECUTIVE_EASE }}
        >
          <div className="antd-timeline-card-header">
            <div>
              <Typography.Text strong className="antd-timeline-title">
                {evt.tipo}
              </Typography.Text>
              <div className="timeline-event-meta">
                <span className={`geo-badge ${meta.badgeClass}`}>
                  {meta.symbol} {meta.label}
                </span>
                <span className="antd-timeline-date" title={dataCompleta}>
                  <ClockCircleOutlined style={{ marginRight: 4 }} />
                  {horaFormatada}
                </span>
                {evt.valor && (
                  <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--brand-primary)', marginLeft: 4 }}>
                    • {evt.valor}
                  </span>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <Button
                type="text"
                size="small"
                icon={<EditOutlined style={{ fontSize: 13, color: 'var(--text-secondary)' }} />}
                onClick={(e) => {
                  e.stopPropagation();
                  setEditingEvento(evt);
                  setModalEventoMode('edit');
                  setModalEventoOpen(true);
                }}
                title="Editar evento"
                aria-label={`Editar evento: ${evt.tipo}`}
              />
              <Popconfirm
                title="Excluir este evento?"
                description="O evento será removido da jornada deste cliente."
                okText="Excluir"
                cancelText="Cancelar"
                okButtonProps={{ danger: true }}
                onConfirm={(e) => {
                  e?.stopPropagation();
                  onDeleteEvento?.(clienteSelecionado.id, evt.id);
                  toast.success('Evento removido da jornada.');
                }}
              >
                <Button
                  type="text"
                  size="small"
                  danger
                  icon={<DeleteOutlined style={{ fontSize: 13 }} />}
                  onClick={(e) => e.stopPropagation()}
                  title="Excluir evento"
                  aria-label={`Excluir evento: ${evt.tipo}`}
                />
              </Popconfirm>
            </div>
          </div>
          <Typography.Paragraph type="secondary" className="antd-timeline-desc">
            {evt.descricao}
          </Typography.Paragraph>
        </m.div>
      )
    };
  };

  // Composição estatística dos eventos da conta para o Donut
  const mixEventosDonut = useMemo(() => {
    const evts = clienteSelecionado?.eventos || [];
    const total = evts.length;
    if (!total) return [];

    const grupos = {
      positivos: {
        name: 'Sucesso & Operação',
        value: 0,
        color: themeTokens.statusSuccess
      },
      comerciais: {
        name: 'Comercial & Suporte',
        value: 0,
        color: themeTokens.brandPrimary
      },
      alertas: {
        name: 'Alertas',
        value: 0,
        color: themeTokens.statusWarning
      },
      criticos: {
        name: 'Eventos Críticos',
        value: 0,
        color: themeTokens.statusCritical
      }
    };

    evts.forEach((e) => {
      if (e.categoria === 'sucesso' || e.categoria === 'operacional') {
        grupos.positivos.value += 1;
      } else if (e.categoria === 'alerta') {
        grupos.alertas.value += 1;
      } else if (e.categoria === 'critico') {
        grupos.criticos.value += 1;
      } else {
        grupos.comerciais.value += 1;
      }
    });

    return Object.values(grupos)
      .filter((g) => g.value > 0)
      .map((g) => ({
        ...g,
        pct: Number(((g.value / total) * 100).toFixed(1))
      }))
      .sort((a, b) => b.value - a.value);
  }, [clienteSelecionado, themeTokens]);

  const semClientesGlobais = !todosClientes.length;
  const semClientesNaUnidade = !semClientesGlobais && selectedTenantId !== 'todos' && clientesVisiveis.length === 0;
  const tenantAtual = tenants.find((t) => t.id === selectedTenantId);

  const statusMeta = getStatusTokens(clienteSelecionado?.statusSaude);
  const histScore = clienteSelecionado?.historicoScore || [];
  const deltaScore =
    histScore.length >= 2
      ? histScore[histScore.length - 1].score - histScore[0].score
      : 0;

  return (
    <div className="clientes-container">
      {semClientesGlobais ? (
        <div className="flat-card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <Empty
            description={
              <div>
                <Typography.Title level={5} style={{ color: 'var(--text-primary)', margin: '8px 0 4px' }}>
                  Nenhum cliente cadastrado no momento
                </Typography.Title>
                <Typography.Text type="secondary">
                  A API não retornou clientes para consulta.
                </Typography.Text>
              </div>
            }
          />
          <div style={{ marginTop: 16, display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => {
                setModalClienteMode('create');
                setModalClienteOpen(true);
              }}
            >
              Novo Cliente
            </Button>
          </div>
        </div>
      ) : semClientesNaUnidade ? (
        <div className="flat-card" style={{ textAlign: 'center', padding: '32px 20px' }}>
          <Empty
            description={
              <span style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                A unidade <strong>{tenantAtual?.nome || selectedTenantId}</strong> não possui contas
                individuais na amostra atual.
              </span>
            }
          />
          <div style={{ marginTop: 14, display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => {
                setModalClienteMode('create');
                setModalClienteOpen(true);
              }}
            >
              Novo Cliente
            </Button>
            <button
              type="button"
              className="flat-action-btn"
              onClick={() => onSelectTenant('todos')}
            >
              Exibir todas as contas monitoradas
            </button>
          </div>
        </div>
      ) : (
        <>
          <ClientDirectory
            clientes={todosClientes}
            tenants={tenants}
            selectedTenantId={selectedTenantId}
            selectedClientId={clienteSelecionado?.id}
            themeTokens={themeTokens}
            onSelectClient={(client) => {
              setSelectedClienteId(client.id);
              setJourneyFocusRequest(request => request + 1);
            }}
            onOpenAddClient={() => {
              setModalClienteMode('create');
              setModalClienteOpen(true);
            }}
          />

          {clienteSelecionado && (
        <React.Fragment key={clienteSelecionado.id}>
          <div className="client-detail-toolbar">
            <a className="flat-action-btn" href="#regional-clients-heading">Trocar cliente</a>
            <div className="client-detail-account-actions">
              <Button
                type="default"
                icon={<EditOutlined />}
                onClick={() => {
                  setModalClienteMode('edit');
                  setModalClienteOpen(true);
                }}
                style={{ fontWeight: 500 }}
              >
                Editar Conta
              </Button>
              <Popconfirm
                title={`Desativar conta ${clienteSelecionado.nome}?`}
                description="A conta será desativada e ocultada de todas as listagens. A exclusão definitiva ocorrerá automaticamente após 15 dias corridos (podendo ser reativada a qualquer momento na Lixeira)."
                okText="Desativar Conta"
                cancelText="Cancelar"
                okButtonProps={{ danger: true }}
                onConfirm={() => {
                  onDeleteCliente?.(clienteSelecionado.id);
                }}
              >
                <Button
                  danger
                  className="client-delete-button"
                  icon={<DeleteOutlined />}
                >
                  Desativar Conta
                </Button>
              </Popconfirm>
            </div>
          </div>
          {/* 2. FAIXA CONTÍNUA / GRID DE DADOS CONTRATUAIS E FINANCEIROS DA CONTA */}
          <section ref={detailRef} tabIndex={-1} className="account-ledger-strip" aria-label="Indicadores contratuais da conta">
            <div className="account-ledger-cell">
              <span className="account-ledger-label">Razão Social · Código</span>
              <span className="account-ledger-val">
                {clienteSelecionado.nome}{' '}
                <span className="account-code-sub">
                  ({clienteSelecionado.id})
                </span>
              </span>
            </div>

            <div className="account-ledger-cell">
              <span className="account-ledger-label">Unidade Vinculada</span>
              <span className="account-ledger-val">
                {(clienteSelecionado.unidadeNome || '—').replace('Unidade ', '')}
              </span>
            </div>

            <div className="account-ledger-cell">
              <span className="account-ledger-label">Tempo de Contrato</span>
              <span className="account-ledger-val">
                {clienteSelecionado.tempoContratoMeses == null
                  ? '—'
                  : `${clienteSelecionado.tempoContratoMeses} ${clienteSelecionado.tempoContratoMeses === 1 ? 'mês' : 'meses'}`}
              </span>
            </div>

          </section>

          {/* 3. KPIs EXECUTIVOS DO CLIENTE (REUTILIZADO DA VISÃO EXECUTIVA) */}
          <ExecutiveKpiGrid
            ariaLabel="Indicadores do cliente selecionado"
            metrics={[
              {
                title: 'Score de saúde',
                rawValue: clienteSelecionado.scoreSaudeAtual,
                isPercent: false,
                note: clienteSelecionado.scoreSaudeAtual >= 70 ? 'Saudável' : clienteSelecionado.scoreSaudeAtual >= 40 ? 'Mediano' : 'Crítico',
                tone: clienteSelecionado.scoreSaudeAtual >= 70 ? 'positive' : clienteSelecionado.scoreSaudeAtual >= 40 ? 'warning' : 'negative'
              },
              {
                title: 'Variação (6m)',
                tone: 'trend',
                displayValue: `${deltaScore > 0 ? '+' : ''}${deltaScore} pts`,
                trend: deltaScore,
                note: 'vs. início da série',
                color: deltaScore > 0 ? themeTokens.statusSuccess : deltaScore < 0 ? themeTokens.statusCritical : themeTokens.textMuted
              },
              {
                title: 'Eventos na jornada',
                rawValue: (clienteSelecionado.eventos || []).length,
                isPercent: false,
                note: 'registros auditados',
                color: themeTokens.brandCyan
              },
              {
                title: 'Ticket médio mensal',
                displayValue: clienteSelecionado.ticketMedioMensal || '—',
                note: clienteSelecionado.segmento || 'Contrato recorrente',
                color: themeTokens.brandPrimary
              }
            ]}
          />

          {/* 4. WORKSPACE ANALÍTICO EM 2 COLUNAS: GRÁFICOS À ESQUERDA + TIMELINE À DIREITA */}
          <div className="client-Workspace-grid">
            <div className="client-left-stack">
              {/* Evolução do Score */}
              <ExecutivePanel className="flat-card" delay={0.08} aria-labelledby="score-trend-heading">
                <div className="flat-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <div>
                    <h2 id="score-trend-heading" className="flat-card-title">
                      Evolução do Score de Saúde ({histScore.length}m)
                    </h2>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 12px', marginTop: 4, fontSize: 12, color: 'var(--text-secondary)', fontWeight: 500 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <span className="geo-dot geo-dot--success" aria-hidden="true" />
                        Saudável (≥70)
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <span className="geo-dot geo-dot--warning" aria-hidden="true" />
                        Mediano (40–69)
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <span className="geo-dot geo-dot--critical" aria-hidden="true" />
                        Crítico (&lt;40)
                      </span>
                    </div>
                  </div>

                  <Button
                    size="small"
                    icon={<CalendarOutlined />}
                    onClick={() => setModalMesesOpen(true)}
                    style={{ fontWeight: 600 }}
                  >
                    Gerenciar / Adicionar Meses
                  </Button>
                </div>

                <div
                  ref={scoreChartReset.containerRef}
                  style={{ height: isMobile ? 200 : 220, width: '100%' }}
                  {...scoreChartReset.interactionProps}
                >
                  <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                    <LineChart
                      accessibilityLayer
                      data={histScore}
                      margin={{ top: 10, right: 14, left: 0, bottom: 0 }}
                    >
                      <ReferenceArea
                        y1={70}
                        y2={100}
                        fill={themeTokens.statusSuccessSoft}
                        fillOpacity={themeTokens.mode === 'dark' ? 0.24 : 0.45}
                      />
                      <ReferenceArea
                        y1={40}
                        y2={70}
                        fill={themeTokens.statusWarningSoft}
                        fillOpacity={themeTokens.mode === 'dark' ? 0.20 : 0.40}
                      />
                      <ReferenceArea
                        y1={0}
                        y2={40}
                        fill={themeTokens.statusCriticalSoft}
                        fillOpacity={themeTokens.mode === 'dark' ? 0.24 : 0.42}
                      />
                      <CartesianGrid vertical={false} strokeDasharray="3 3" stroke={themeTokens.chartGrid} />
                      <XAxis
                        dataKey="periodo"
                        tickLine={false}
                        axisLine={false}
                        stroke={themeTokens.chartAxis}
                        tick={{ fontSize: 12, fill: themeTokens.chartAxis }}
                      />
                      <YAxis
                        domain={[0, 100]}
                        ticks={[0, 40, 70, 100]}
                        width={34}
                        tickLine={false}
                        axisLine={false}
                        stroke={themeTokens.chartAxis}
                        tick={{ fontSize: 12, fill: themeTokens.chartAxis }}
                      />
                      <ReferenceLine
                        y={70}
                        stroke={themeTokens.statusSuccess}
                        strokeOpacity={0.7}
                        strokeDasharray="4 4"
                        strokeWidth={1.5}
                      />
                      <ReferenceLine
                        y={40}
                        stroke={themeTokens.statusWarning}
                        strokeOpacity={0.75}
                        strokeDasharray="4 4"
                        strokeWidth={1.5}
                      />
                      <RechartsTooltip
                        {...scoreChartReset.tooltipProps}
                        isAnimationActive={false}
                        wrapperStyle={{ zIndex: 100, pointerEvents: 'none' }}
                        cursor={{ stroke: themeTokens.brandPrimary, strokeWidth: 1.5, strokeDasharray: '4 4' }}
                        content={
                          <ExecutiveChartTooltip
                            anchorRef={scoreChartReset.containerRef}
                            valueFormatter={(val) => [`${Number(val).toLocaleString('pt-BR')} pts`, 'Score']}
                          />
                        }
                      />
                      <Line
                        type="monotone"
                        dataKey="score"
                        name="Score"
                        stroke={themeTokens.brandPrimary}
                        strokeWidth={2.5}
                        dot={(dotProps) => {
                          if (!Number.isFinite(dotProps.cx) || !Number.isFinite(dotProps.cy)) return null;
                          const bandColor = getScoreBandColor(dotProps.payload?.score, themeTokens);
                          return (
                            <circle
                              key={dotProps.payload?.periodo || dotProps.index}
                              cx={dotProps.cx}
                              cy={dotProps.cy}
                              r={5}
                              fill={bandColor}
                              stroke={themeTokens.bgSurface}
                              strokeWidth={2}
                            />
                          );
                        }}
                        activeDot={
                          scoreChartReset.tooltipProps.active === false
                            ? false
                            : (dotProps) => {
                                if (!Number.isFinite(dotProps.cx) || !Number.isFinite(dotProps.cy)) return null;
                                const bandColor = getScoreBandColor(dotProps.payload?.score, themeTokens) || statusMeta.color;
                                return (
                                  <circle
                                    cx={dotProps.cx}
                                    cy={dotProps.cy}
                                    r={activeChartDot.r}
                                    fill={bandColor}
                                    stroke={themeTokens.bgSurface}
                                    strokeWidth={activeChartDot.strokeWidth}
                                    className={activeChartDot.className}
                                  />
                                );
                              }
                        }
                        {...chartMotion}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </ExecutivePanel>

              {/* Donut de Perfil de Eventos da Conta */}
              <ExecutivePanel className="flat-card" delay={0.14} aria-labelledby="events-mix-heading">
                <div className="flat-card-header">
                  <h2 id="events-mix-heading" className="flat-card-title">
                    Perfil de Interações da Conta
                  </h2>
                  <span className="tabular-nums" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {(clienteSelecionado.eventos?.length || 0) === 1
                      ? '1 evento'
                      : `${clienteSelecionado.eventos?.length || 0} eventos`}
                  </span>
                </div>

                {mixEventosDonut.length === 0 ? (
                  <div style={{ padding: '16px 0' }}>
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Sem interações registradas." />
                  </div>
                ) : (
                  <div className="regional-donut-layout">
                  <div
                    ref={eventosDonutReset.containerRef}
                    className="regional-donut-box"
                    style={{ width: 150, height: 150 }}
                    {...eventosDonutReset.interactionProps}
                  >
                    <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                      <PieChart accessibilityLayer={false}>
                        <Pie
                          data={mixEventosDonut}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={0}
                          outerRadius={62}
                          startAngle={90}
                          endAngle={-270}
                          paddingAngle={0}
                          stroke={themeTokens.bgSurface}
                          strokeWidth={2}
                          shape={pieSliceRenderer}
                          activeShape={pieSliceRenderer}
                          onClick={(_, idx) => setActivePieSlice(prev => (prev === idx ? -1 : idx))}
                          {...chartMotion}
                        >
                          {mixEventosDonut.map((entry, idx) => (
                            <Cell
                              key={entry.name}
                              fill={entry.color}
                              cursor="pointer"
                              opacity={activePieSlice === -1 || activePieSlice === idx ? 1 : (themeTokens?.mode === 'dark' ? 0.65 : 0.48)}
                            />
                          ))}
                        </Pie>
                        <RechartsTooltip
                          {...eventosDonutReset.tooltipProps}
                          isAnimationActive={false}
                          wrapperStyle={{ zIndex: 100, pointerEvents: 'none' }}
                          content={
                            <ExecutiveChartTooltip
                              anchorRef={eventosDonutReset.containerRef}
                              valueFormatter={(val, name, props) => [
                                `${formatarNumero(val)} ${Number(val) === 1 ? 'evento' : 'eventos'} (${formatarPercentual(props.payload.pct)})`,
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
                        <th>Natureza</th>
                        <th className="num-col">Qtd</th>
                        <th className="num-col">%</th>
                      </tr>
                    </thead>
                    <tbody>
                      {mixEventosDonut.map((item, index) => (
                        <tr
                          key={item.name}
                          className={activePieSlice === index ? 'regional-share-row-selected' : ''}
                          onClick={() => setActivePieSlice(prev => (prev === index ? -1 : index))}
                        >
                          <td>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                              <span
                                className="geo-dot"
                                style={{ backgroundColor: item.color }}
                                aria-hidden="true"
                              />
                              <button type="button" className="chart-legend-button"
                                aria-pressed={activePieSlice === index}
                                aria-label={`${item.name}: ${formatarNumero(item.value)} ${item.value === 1 ? 'evento' : 'eventos'}, ${formatarPercentual(item.pct)}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActivePieSlice(prev => (prev === index ? -1 : index));
                                }}>{item.name}</button>
                            </span>
                          </td>
                          <td className="num-col">{item.value}</td>
                          <td className="num-col" style={{ fontWeight: 700 }}>
                            {formatarPercentual(item.pct)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                )}
              </ExecutivePanel>
            </div>

            {/* Direita: Linha do Tempo Cronológica Oficial Ant Design (Timeline - Sprint 2) */}
            <ExecutivePanel className="flat-card" delay={0.2} aria-labelledby="timeline-heading">
              <div className="flat-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <h2 id="timeline-heading" className="flat-card-title">
                    Histórico cronológico de eventos
                  </h2>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <SegmentedPill
                    size="sm"
                    ariaLabel="Filtrar eventos por categoria"
                    value={filtroCategoriaEvento}
                    onChange={setFiltroCategoriaEvento}
                    options={[
                      { value: 'todos', label: 'Todos' },
                      { value: 'sucesso', label: 'Sucesso' },
                      { value: 'operacional', label: 'Operacional' },
                      { value: 'comercial', label: 'Comercial' },
                      { value: 'relacionamento', label: 'Relacionamento' },
                      { value: 'alerta', label: 'Alertas' },
                      { value: 'critico', label: 'Críticos' }
                    ]}
                  />

                  <Button
                    size="small"
                    icon={<DownloadOutlined />}
                    disabled={eventosOrdenados.length === 0}
                    onClick={() => exportarTimelineClienteCsv(clienteSelecionado, eventosOrdenados)}
                    title="Exportar timeline filtrada em CSV"
                  >
                    Exportar CSV
                  </Button>

                  <Button
                    type="primary"
                    size="small"
                    icon={<PlusOutlined />}
                    onClick={openCreateEventoModal}
                    style={{ fontWeight: 600 }}
                  >
                    Novo Evento
                  </Button>
                </div>
              </div>

              {eventosPorDia.length === 0 ? (
                <div style={{ padding: '24px 0' }}>
                  {(clienteSelecionado?.eventos?.length || 0) > 0 ? (
                    <Empty description="Nenhum evento corresponde aos filtros ativos.">
                      <Button size="small" onClick={() => setFiltroCategoriaEvento('todos')}>
                        Limpar filtros
                      </Button>
                    </Empty>
                  ) : (
                    <Empty description="Esta conta ainda não possui interações registradas.">
                      <Button
                        type="primary"
                        size="small"
                        icon={<PlusOutlined />}
                        onClick={openCreateEventoModal}
                      >
                        Registrar primeira interação
                      </Button>
                    </Empty>
                  )}
                </div>
              ) : (
                <div className="custom-timeline-container">
                  {eventosPorDia.map((grupo) => (
                    <div key={grupo.diaChave} className="timeline-day-group">
                      <div className="timeline-day-header">
                        <time dateTime={grupo.diaChave}>{grupo.dataLabel}</time>
                        <span className="timeline-day-count tabular-nums">
                          {grupo.eventos.length} {grupo.eventos.length === 1 ? 'evento' : 'eventos'}
                        </span>
                      </div>
                      <Timeline
                        items={grupo.eventos.map((evt, idx) => getTimelineItemProps(evt, idx))}
                        className="antd-events-timeline"
                      />
                    </div>
                  ))}
                </div>
              )}
            </ExecutivePanel>
          </div>
        </React.Fragment>
      )}
        </>
      )}

      {/* Modais de Gestão (Clientes, Eventos, Meses) */}
      <ModalCliente
        open={modalClienteOpen}
        mode={modalClienteMode}
        initialValues={modalClienteMode === 'edit' ? clienteSelecionado : null}
        defaultTenantId={selectedTenantId !== 'todos' ? selectedTenantId : null}
        tenants={tenants}
        onClose={() => setModalClienteOpen(false)}
        onSubmit={(vals) => {
          if (modalClienteMode === 'edit') {
            onUpdateCliente?.({ ...clienteSelecionado, ...vals });
          } else {
            onAddCliente?.(vals);
          }
        }}
      />

      <ModalEvento
        open={modalEventoOpen}
        mode={modalEventoMode}
        initialValues={modalEventoMode === 'edit' ? editingEvento : null}
        clienteNome={clienteSelecionado?.nome}
        onClose={() => {
          setModalEventoOpen(false);
          setEditingEvento(null);
        }}
        onSubmit={(vals) => {
          if (modalEventoMode === 'edit' && editingEvento) {
            onUpdateEvento?.(clienteSelecionado.id, { ...editingEvento, ...vals });
          } else {
            onAddEvento?.(clienteSelecionado.id, vals);
          }
        }}
      />

      <ModalHistoricoMeses
        open={modalMesesOpen}
        cliente={clienteSelecionado}
        onClose={() => setModalMesesOpen(false)}
        onAddMes={(mesData) => onAddMesScore?.(clienteSelecionado.id, mesData)}
        onUpdateMes={(periodoOriginal, mesData) => onUpdateMesScore?.(clienteSelecionado.id, periodoOriginal, mesData)}
        onDeleteMes={(periodo) => onDeleteMesScore?.(clienteSelecionado.id, periodo)}
      />

      {/* Links de auditoria discretos exclusivos da Jornada de Clientes */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 16, flexWrap: 'wrap', marginTop: 16, padding: '4px 0' }}>
        {onRestaurarDadosApi && (
          <Popconfirm
            title="Restaurar dados originais da API?"
            description="Isso limpará as alterações salvas apenas no navegador (cache local) e recarregará os dados da API."
            okText="Restaurar"
            cancelText="Cancelar"
            onConfirm={onRestaurarDadosApi}
          >
            <button
              type="button"
              className="client-audit-button"
              title="Limpar cache local e recarregar dados da API"
            >
              <SyncOutlined style={{ fontSize: 10 }} />
              <span>Restaurar dados da API</span>
            </button>
          </Popconfirm>
        )}
        <button
          type="button"
          onClick={() => setModalLixeiraOpen(true)}
          className="client-audit-button"
          title="Contas em período de desativação (carência de 15 dias)"
        >
          <DeleteOutlined style={{ fontSize: 10 }} />
          <span>Contas em desativação ({clientesDesativados.length})</span>
        </button>
      </div>

      <ModalLixeira
        open={modalLixeiraOpen}
        clientesDesativados={clientesDesativados}
        onClose={() => setModalLixeiraOpen(false)}
        onReativarCliente={onReativarCliente}
      />

    </div>
  );
}
