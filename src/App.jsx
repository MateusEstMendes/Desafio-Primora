import React, { useState, useEffect, useLayoutEffect, useMemo, useSyncExternalStore, Suspense, lazy } from 'react';
import { Alert, Button, Empty, Spin, ConfigProvider, App as AntdApp, theme as antdTheme } from 'antd';
import ptBR from 'antd/locale/pt_BR';
import { MotionConfig, LazyMotion, AnimatePresence } from 'motion/react';
import { Toaster, toast } from 'sonner';

import { THEME_TOKENS, applyThemeTokens } from './utils/themeTokens';
import {
  obterSessaoSupabase,
  obterAccessTokenSupabase,
  assinarMudancaSessaoSupabase,
  sairSupabase
} from './services/supabaseAuth.js';
import { lerEstadoUrl, atualizarUrlEstado } from './utils/urlSync.js';
import { limparClientesLocais } from './utils/clienteStorage.js';
import { useVirtualKeyboardInset } from './utils/useVirtualKeyboardInset.js';
import { usePainelDataset } from './hooks/usePainelDataset.js';

import TopBar from './components/TopBar';
import { PageTransition } from './components/MotionPrimitives';
const LoginPage = lazy(() => import('./pages/LoginPage'));
const VisaoGeral = lazy(() => import('./pages/VisaoGeral'));
const Comparativo = lazy(() => import('./pages/Comparativo'));
const HistoricoClientes = lazy(() => import('./pages/HistoricoClientes'));
const CommandPalette = lazy(() => import('./components/CommandPalette'));
const loadDomAnimation = () => import('motion/react').then((mod) => mod.domAnimation);
import './components/componentsCSS/ReferenceSystem.css';

const DESKTOP_MEDIA_QUERY = '(min-width: 1024px)';

function subscribeToDesktopLayout(onChange) {
  const query = window.matchMedia(DESKTOP_MEDIA_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

function isDesktopLayout() {
  return window.matchMedia(DESKTOP_MEDIA_QUERY).matches;
}

function isDesktopOnServer() {
  return true;
}
const MODULES = {
  'visao-geral': 'Visão Executiva',
  comparativo: 'Comparativo Regional',
  'historico-clientes': 'Jornada de Clientes'
};

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary capturou erro:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 32, textAlign: 'center', background: 'var(--bg-surface)', borderRadius: 16, boxShadow: 'var(--shadow-card)', margin: 24 }}>
          <h3 style={{ color: 'var(--status-critical-text)', marginBottom: 8 }}>Ops, ocorreu um erro ao carregar esta visualização</h3>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 16, fontSize: 13 }}>{this.state.error?.message || 'Erro inesperado no componente.'}</p>
          <button
            type="button"
            style={{
              padding: '8px 16px',
              borderRadius: 8,
              border: 'none',
              background: 'var(--brand-solid, #2563EB)',
              color: '#FFFFFF',
              fontWeight: 600,
              cursor: 'pointer'
            }}
            onClick={() => window.location.reload()}
          >
            Recarregar visualização
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function getInitialThemeMode() {
  try {
    const stored = localStorage.getItem('color-scheme');
    if (stored === 'dark' || stored === 'light') {
      return stored;
    }
  } catch (_e) {}
  return 'light';
}

export default function App() {
  useVirtualKeyboardInset();
  const estadoInicialUrl = lerEstadoUrl();
  const [currentTab, setCurrentTab] = useState(estadoInicialUrl.tab);
  const [selectedTenantId, setSelectedTenantId] = useState(estadoInicialUrl.tenantId);
  const [themeMode, setThemeMode] = useState(getInitialThemeMode);
  const [focusedClientId, setFocusedClientId] = useState(null);
  const [authSession, setAuthSession] = useState(obterSessaoSupabase);
  const [modoDemo, setModoDemo] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

  const handleLogout = async () => {
    if (authSession) {
      await sairSupabase();
    }
    limparClientesLocais();
    recarregar?.();
    setAuthSession(null);
    setModoDemo(false);
    toast.info('Você saiu da conta.');
  };

  const {
    dadosPainel,
    estadoCarga,
    modoOffline,
    recarregar,
    sincronizarDaNuvem,
    handleRestaurarDadosApi,
    handleAddCliente,
    handleUpdateCliente,
    handleDeleteCliente,
    handleReativarCliente,
    handleAddEvento,
    handleUpdateEvento,
    handleDeleteEvento,
    handleAddMesScore,
    handleUpdateMesScore,
    handleDeleteMesScore
  } = usePainelDataset(setFocusedClientId);

  useEffect(() => {
    const unsubscribe = assinarMudancaSessaoSupabase(setAuthSession);
    if (obterSessaoSupabase()) {
      obterAccessTokenSupabase();
    }
    return unsubscribe;
  }, []);

  useEffect(() => {
    atualizarUrlEstado({ tab: currentTab, tenantId: selectedTenantId });
  }, [currentTab, selectedTenantId]);

  useEffect(() => {
    const handlePopState = () => {
      const proximo = lerEstadoUrl();
      setCurrentTab(proximo.tab);
      setSelectedTenantId(proximo.tenantId);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (
      selectedTenantId !== 'todos' &&
      dadosPainel.tenants.length > 0 &&
      !dadosPainel.tenants.some((t) => t.id === selectedTenantId)
    ) {
      setSelectedTenantId('todos');
    }
  }, [dadosPainel.tenants, selectedTenantId]);

  const isMobile = !useSyncExternalStore(subscribeToDesktopLayout, isDesktopLayout, isDesktopOnServer);

  const activeTokens = THEME_TOKENS[themeMode] || THEME_TOKENS.dark;

  useLayoutEffect(() => {
    applyThemeTokens(themeMode);
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.content = themeMode;
    }
    try {
      localStorage.setItem('color-scheme', themeMode);
    } catch (_e) {}
  }, [themeMode]);

  useEffect(() => {
    const handleStorage = (e) => {
      if (e.key === 'color-scheme' && (e.newValue === 'light' || e.newValue === 'dark')) {
        setThemeMode(e.newValue);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const handleToggleTheme = () => {
    setThemeMode((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const clientesAtivos = useMemo(
    () => dadosPainel.clientes.filter((c) => c.ativo !== false),
    [dadosPainel.clientes]
  );
  const clientesDesativados = useMemo(
    () => dadosPainel.clientes.filter((c) => c.ativo === false),
    [dadosPainel.clientes]
  );
  const datasetAtivo = useMemo(
    () => ({ tenants: dadosPainel.tenants, clientes: clientesAtivos }),
    [dadosPainel.tenants, clientesAtivos]
  );

  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion strict features={loadDomAnimation}>
        <ConfigProvider
          locale={ptBR}
          theme={{
            algorithm:
              themeMode === 'dark' ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
        token: {
          colorPrimary: activeTokens.brandSolid,
          colorInfo: activeTokens.brandCyan,
          colorSuccess: activeTokens.statusSuccess,
          colorWarning: activeTokens.statusWarning,
          colorError: activeTokens.statusCritical,
          colorBgBase: activeTokens.bgCanvas,
          colorBgContainer: activeTokens.bgSurface,
          colorBgElevated: activeTokens.bgElevated,
          colorBorder: activeTokens.borderDefault,
          colorBorderSecondary: activeTokens.borderSubtle,
          colorText: activeTokens.textPrimary,
          colorTextSecondary: activeTokens.textSecondary,
          colorTextTertiary: activeTokens.textMuted,
          colorTextPlaceholder: activeTokens.textMuted,
          borderRadius: 8,
          borderRadiusLG: 16,
          controlHeight: 40,
          borderRadiusSM: 8,
          boxShadow: activeTokens.shadowCard,
          boxShadowSecondary: activeTokens.shadowCard,
          motionDurationMid: '0.2s',
          motionDurationSlow: '0.2s',
          fontFamily: `'Inter', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`
        },
        components: {
          Table: {
            headerBg: activeTokens.bgElevated,
            headerColor: activeTokens.textSecondary,
            headerSplitColor: activeTokens.borderDefault,
            borderColor: activeTokens.borderSubtle,
            rowHoverBg: activeTokens.bgSubtle,
            cellPaddingBlock: 12,
            cellPaddingInline: 14
          },
          Select: {
            selectorBg: activeTokens.bgSurface,
            optionSelectedBg: activeTokens.brandPrimarySoft
          },
          Radio: {
            buttonBg: activeTokens.bgSurface,
            buttonCheckedBg: activeTokens.brandSolid
          }
        }
      }}
    >
      <AntdApp>
        {!authSession && !modoDemo ? (
          <Suspense fallback={<div style={{ minHeight: '100dvh', background: activeTokens.bgCanvas }} />}>
            <LoginPage
              themeMode={themeMode}
              onToggleTheme={handleToggleTheme}
              onEnterDemo={() => setModoDemo(true)}
              onAuthenticated={(sess) => {
                setAuthSession(sess);
                sincronizarDaNuvem?.();
              }}
            />
          </Suspense>
        ) : (
        <div className="app-shell">
          <a className="skip-link" href="#main-content">Pular para o conteúdo</a>
          <TopBar
            isMobile={isMobile}
            currentTab={currentTab}
            onTabChange={setCurrentTab}
            selectedTenantId={selectedTenantId}
            onTenantChange={setSelectedTenantId}
            tenants={dadosPainel.tenants}
            themeMode={themeMode}
            onToggleTheme={handleToggleTheme}
            authSession={authSession}
            onLogout={handleLogout}
            onOpenCommandPalette={() => setCommandOpen(true)}
          />

        <main id="main-content" className={`app-main-content${currentTab === 'visao-geral' ? ' app-main-content--executive' : ''}`} tabIndex={-1}>
          <h1 className="sr-only">{MODULES[currentTab]}</h1>
          {modoOffline && (
            <Alert
              type="warning"
              showIcon
              closable
              message={
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', width: '100%' }}>
                  <span style={{ fontSize: 13 }}>Modo offline ativo — salvo localmente.</span>
                  <Button size="small" onClick={recarregar}>
                    Sincronizar agora
                  </Button>
                </div>
              }
              style={{
                marginBottom: 12,
                padding: '8px 12px',
                backgroundColor: 'var(--status-warning-soft)',
                borderColor: 'var(--status-warning-border)'
              }}
            />
          )}
          {estadoCarga.carregando ? <Spin tip="Carregando dados da API…"><div style={{ minHeight: 240 }} /></Spin>
          : estadoCarga.erro ? <Alert type="error" showIcon message="Não foi possível carregar os dados" description={estadoCarga.erro} action={<Button onClick={recarregar}>Tentar novamente</Button>} />
          : dadosPainel.tenants.length === 0 && dadosPainel.clientes.length === 0 ? <Empty description="Nenhum resultado encontrado." />
          : (
              <ErrorBoundary key={currentTab}>
                <AnimatePresence mode="wait">
                  <PageTransition pageKey={currentTab}>
                    <Suspense fallback={<Spin tip="Carregando módulo…"><div style={{ minHeight: 240 }} /></Spin>}>
                    {currentTab === 'visao-geral' && (
                      <VisaoGeral
                        dataset={datasetAtivo}
                        isMobile={isMobile}
                        selectedTenantId={selectedTenantId}
                        onSelectTenant={setSelectedTenantId}
                        onNavigateTab={setCurrentTab}
                        themeTokens={activeTokens}
                        onOpenClient={(client) => {
                          setFocusedClientId(client.id);
                          if (selectedTenantId !== 'todos' && selectedTenantId !== client.tenantId) {
                            setSelectedTenantId(client.tenantId);
                          }
                          setCurrentTab('historico-clientes');
                        }}
                      />
                    )}

                    {currentTab === 'comparativo' && (
                      <Comparativo
                        dataset={datasetAtivo}
                        isMobile={isMobile}
                        selectedTenantId={selectedTenantId}
                        onSelectTenant={setSelectedTenantId}
                        themeTokens={activeTokens}
                      />
                    )}

                    {currentTab === 'historico-clientes' && (
                      <HistoricoClientes
                        initialClientId={focusedClientId}
                        dataset={datasetAtivo}
                        isMobile={isMobile}
                        selectedTenantId={selectedTenantId}
                        onSelectTenant={setSelectedTenantId}
                        themeTokens={activeTokens}
                        onAddCliente={handleAddCliente}
                        onUpdateCliente={handleUpdateCliente}
                        onDeleteCliente={handleDeleteCliente}
                        onAddEvento={handleAddEvento}
                        onUpdateEvento={handleUpdateEvento}
                        onDeleteEvento={handleDeleteEvento}
                        onAddMesScore={handleAddMesScore}
                        onUpdateMesScore={handleUpdateMesScore}
                        onDeleteMesScore={handleDeleteMesScore}
                        clientesDesativados={clientesDesativados}
                        onReativarCliente={handleReativarCliente}
                        onRestaurarDadosApi={handleRestaurarDadosApi}
                      />
                    )}
                    </Suspense>
                  </PageTransition>
                </AnimatePresence>
              </ErrorBoundary>
          )}
        </main>

        <Suspense fallback={null}>
          <CommandPalette
            open={commandOpen}
            onOpenChange={setCommandOpen}
            tenants={dadosPainel.tenants}
            clientes={clientesAtivos}
            themeMode={themeMode}
            onNavigateTab={setCurrentTab}
            onSelectTenant={setSelectedTenantId}
            onOpenClient={(client) => {
              setFocusedClientId(client.id);
              if (selectedTenantId !== 'todos' && selectedTenantId !== client.tenantId) {
                setSelectedTenantId(client.tenantId);
              }
              setCurrentTab('historico-clientes');
            }}
            onToggleTheme={handleToggleTheme}
          />
        </Suspense>
        </div>
        )}
      </AntdApp>

      <Toaster
        position="bottom-right"
        richColors
        theme={themeMode}
        offset={24}
        mobileOffset={{
          bottom: 'calc(84px + env(safe-area-inset-bottom, 0px))',
          right: '16px',
          left: '16px'
        }}
      />
    </ConfigProvider>
      </LazyMotion>
    </MotionConfig>
  );
}
