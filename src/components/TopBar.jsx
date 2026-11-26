import React from 'react';
import { m } from 'motion/react';
import { BarChartOutlined, BuildOutlined, TeamOutlined, MoonOutlined, SunOutlined, CloudOutlined, UserOutlined, SearchOutlined } from '@ant-design/icons';
import ScopeSelector from './ScopeSelector';
import { PILL_TRANSITION } from './MotionPrimitives';
import './componentsCSS/TopBar.css';

const navItems = [
  { key: 'visao-geral', label: 'Visão Executiva', short: 'Visão', icon: <BarChartOutlined /> },
  { key: 'comparativo', label: 'Comparativo Regional', short: 'Comparativo', icon: <BuildOutlined /> },
  { key: 'historico-clientes', label: 'Jornada de Clientes', short: 'Jornada', icon: <TeamOutlined /> }
];

export default function TopBar({
  isMobile = false,
  currentTab,
  onTabChange,
  selectedTenantId,
  onTenantChange,
  tenants = [],
  themeMode,
  onToggleTheme,
  authSession = null,
  onOpenAuthModal,
  onOpenCommandPalette
}) {
  const logoSrc = themeMode === 'light' ? '/primora-logo.png' : '/primora-logo-white.png';
  const brand = (
    <img
      src={logoSrc}
      alt="Primora"
      className="primora-brand-img sidebar-brand-logo"
    />
  );

  const themeButton = (
    <button
      type="button"
      className="reference-theme"
      onClick={onToggleTheme}
      aria-label={themeMode === 'light' ? 'Ativar tema escuro' : 'Ativar tema claro'}
    >
      {themeMode === 'light' ? <MoonOutlined /> : <SunOutlined />}
      <span>{themeMode === 'light' ? 'Claro' : 'Escuro'}</span>
    </button>
  );


  const authButton = onOpenAuthModal ? (
    <button
      type="button"
      className={`reference-theme reference-auth-btn${authSession ? ' is-authenticated' : ''}`}
      onClick={onOpenAuthModal}
      aria-label={authSession ? `Conta conectada: ${authSession.user?.email || 'Supabase'}` : 'Entrar no Supabase'}
      title={authSession ? `Conectado: ${authSession.user?.email || 'Supabase Auth'}` : 'Entrar / Criar conta para sincronizar no Supabase'}
    >
      {authSession ? <UserOutlined /> : <CloudOutlined />}
      <span className="auth-btn-label">
        {authSession ? (authSession.user?.email?.split('@')[0] || 'Conectado') : 'Nuvem (Login)'}
      </span>
    </button>
  ) : null;

  const commandButton = onOpenCommandPalette ? (
    <button
      type="button"
      className="reference-theme reference-cmdk-btn"
      onClick={onOpenCommandPalette}
      aria-label="Abrir busca rápida (Ctrl+K)"
      title="Busca rápida (Ctrl+K)"
    >
      <SearchOutlined />
      <span>Buscar</span>
      <kbd className="sidebar-kbd" aria-hidden="true">Ctrl K</kbd>
    </button>
  ) : null;

  if (isMobile) {
    return (
      <>
        {/* HEADER MOBILE / TABLET (< 1024px) */}
        <header className="reference-mobile-header">
          <a
            className="reference-brand"
            href="#"
            onClick={e => {
              e.preventDefault();
              onTabChange('visao-geral');
            }}
          >
            {brand}
          </a>
          <div className="mobile-header-controls">
            <ScopeSelector
              value={selectedTenantId}
              onChange={onTenantChange}
              tenants={tenants}
              isMobile={true}
            />
            {commandButton}
            {authButton}
            {themeButton}
          </div>
        </header>

        {/* NAVEGAÇÃO INFERIOR MOBILE (< 1024px) */}
        <nav className="reference-bottom-nav" aria-label="Navegação principal mobile">
          {navItems.map(item => (
            <button
              type="button"
              key={item.key}
              onClick={() => onTabChange(item.key)}
              aria-current={currentTab === item.key ? 'page' : undefined}
            >
              {item.icon}
              <span>{item.short}</span>
            </button>
          ))}
        </nav>
      </>
    );
  }

  // DESKTOP (>= 1024px)
  return (
    <aside className="reference-sidebar" aria-label="Navegação principal">
      <div className="reference-sidebar-top">
        <a
          className="reference-brand"
          href="#"
          onClick={e => {
            e.preventDefault();
            onTabChange('visao-geral');
          }}
        >
          {brand}
        </a>
        <p className="reference-company">Distribuidora Vetor</p>

        {/* Seletor de Escopo Regional no Topo (Acessível, Rápido e Sem Quebra) */}
        <div className="reference-sidebar-scope-box">
          <span className="scope-label">
            Unidade Regional
          </span>
          <ScopeSelector
            value={selectedTenantId}
            onChange={onTenantChange}
            tenants={tenants}
            isMobile={false}
          />
        </div>

        <nav className="reference-desktop-nav">
          {navItems.map((item) => {
            const isActive = currentTab === item.key;
            return (
              <m.button
                type="button"
                key={item.key}
                whileTap={{ scale: 0.985 }}
                onClick={() => onTabChange(item.key)}
                aria-current={isActive ? 'page' : undefined}
              >
                {isActive && (
                  <m.span
                    layoutId="sidebar-nav-pill"
                    className="sidebar-nav-pill"
                    transition={PILL_TRANSITION}
                    aria-hidden="true"
                  />
                )}
                <span className="nav-icon" aria-hidden="true">{item.icon}</span>
                {item.label}
              </m.button>
            );
          })}
        </nav>
      </div>

      <div className="reference-sidebar-bottom">
        {commandButton}
        {authButton}
        {themeButton}
      </div>
    </aside>
  );
}
