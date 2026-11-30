import React from 'react';
import { m } from 'motion/react';
import { BarChartOutlined, BuildOutlined, TeamOutlined, MoonOutlined, SunOutlined, LogoutOutlined, SearchOutlined } from '@ant-design/icons';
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
  onLogout,
  onOpenCommandPalette
}) {
  const logoSrc = themeMode === 'light' ? '/primora-logo.png' : '/primora-logo-white.png';
  const themeLabel = themeMode === 'light' ? 'Claro' : 'Escuro';
  const nextThemeLabel = themeMode === 'light' ? 'escuro' : 'claro';
  const authEmail = authSession?.user?.email;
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
      aria-label={`${themeLabel} — tema atual. Ativar tema ${nextThemeLabel}`}
    >
      {themeMode === 'light' ? <MoonOutlined /> : <SunOutlined />}
      <span>{themeLabel}</span>
    </button>
  );


  const logoutButton = onLogout ? (
    <button
      type="button"
      className="reference-theme reference-logout-btn"
      onClick={onLogout}
      aria-label={authEmail ? `Sair da conta (${authEmail})` : 'Sair da conta'}
      title={authEmail ? `Sair da conta (${authEmail})` : 'Sair do modo demonstração'}
    >
      <LogoutOutlined aria-hidden="true" />
      <span className="auth-btn-label">Sair da conta</span>
    </button>
  ) : null;

  const commandButton = onOpenCommandPalette ? (
    <button
      type="button"
      className="reference-theme reference-cmdk-btn"
      onClick={onOpenCommandPalette}
      aria-label={isMobile ? 'Buscar' : undefined}
      aria-keyshortcuts="Control+K Meta+K"
      title="Busca rápida (Ctrl+K)"
    >
      <SearchOutlined aria-hidden="true" />
      <span>Buscar</span>
      <kbd className="sidebar-kbd">Ctrl K</kbd>
    </button>
  ) : null;

  if (isMobile) {
    return (
      <>
        {/* HEADER MOBILE / TABLET (< 1024px) */}
        <header className="reference-mobile-header">
          <a
            className="reference-brand"
            href="/"
            aria-label="Primora — Ir para Visão Executiva"
            onClick={e => {
              e.preventDefault();
              onTabChange('visao-geral');
            }}
          >
            {brand}
          </a>
          <div className="mobile-header-controls">
            {commandButton}
            {themeButton}
            {logoutButton}
          </div>
          <ScopeSelector
            value={selectedTenantId}
            onChange={onTenantChange}
            tenants={tenants}
            isMobile
          />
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
              <span aria-hidden="true">{item.icon}</span>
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
          href="/"
          aria-label="Primora — Ir para Visão Executiva"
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
        {themeButton}
        {logoutButton}
      </div>
    </aside>
  );
}
