import React, { useEffect, useMemo, useState } from 'react';
import { Command } from 'cmdk';
import {
  LayoutDashboard,
  BarChart3,
  Users,
  Building2,
  SunMoon,
  Search,
  Globe
} from 'lucide-react';
import './componentsCSS/CommandPalette.css';

const normalizarTexto = (value) =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR');

export default function CommandPalette({
  open,
  onOpenChange,
  tenants = [],
  clientes = [],
  themeMode,
  onNavigateTab,
  onSelectTenant,
  onOpenClient,
  onToggleTheme
}) {
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!open) setSearch('');
  }, [open]);

  const clientesFiltrados = useMemo(() => {
    const query = normalizarTexto(search.trim());
    const lista = query
      ? clientes.filter((c) =>
          normalizarTexto(`${c.nome} ${c.id} ${c.segmento || ''} ${c.unidadeNome || ''}`).includes(query)
        )
      : clientes;
    return lista.slice(0, 20);
  }, [clientes, search]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onOpenChange]);

  const runAndClose = (fn) => {
    fn();
    onOpenChange(false);
  };

  return (
    <Command.Dialog
      open={open}
      onOpenChange={onOpenChange}
      label="Paleta de comandos do Painel Vetor"
      filter={(value, query) => (normalizarTexto(value).includes(normalizarTexto(query.trim())) ? 1 : 0)}
      className="cmdk-dialog"
    >
      <div className="cmdk-input-wrap">
        <Search size={16} aria-hidden="true" className="cmdk-search-icon" />
        <Command.Input
          value={search}
          onValueChange={setSearch}
          placeholder="Buscar tela, regional, cliente ou ação…"
          className="cmdk-input"
        />
        <kbd className="cmdk-kbd">Esc</kbd>
      </div>

      <Command.List className="cmdk-list">
        <Command.Empty className="cmdk-empty">
          Nenhum resultado encontrado.
        </Command.Empty>

        <Command.Group heading="Navegação" className="cmdk-group">
          <Command.Item onSelect={() => runAndClose(() => onNavigateTab('visao-geral'))} className="cmdk-item">
            <LayoutDashboard size={15} />
            <span>Visão Executiva</span>
          </Command.Item>
          <Command.Item onSelect={() => runAndClose(() => onNavigateTab('comparativo'))} className="cmdk-item">
            <BarChart3 size={15} />
            <span>Comparativo Regional</span>
          </Command.Item>
          <Command.Item onSelect={() => runAndClose(() => onNavigateTab('historico-clientes'))} className="cmdk-item">
            <Users size={15} />
            <span>Jornada de Clientes</span>
          </Command.Item>
        </Command.Group>

        <Command.Group heading="Unidades Regionais" className="cmdk-group">
          <Command.Item onSelect={() => runAndClose(() => onSelectTenant('todos'))} className="cmdk-item">
            <Globe size={15} />
            <span>Todas as regionais</span>
          </Command.Item>
          {tenants.map((t) => (
            <Command.Item
              key={t.id}
              value={`${t.nome} ${t.regiao || ''} ${t.porte || ''}`}
              onSelect={() => runAndClose(() => onSelectTenant(t.id))}
              className="cmdk-item"
            >
              <Building2 size={15} />
              <span>{t.nome}</span>
              <span className="cmdk-meta">Porte {t.porte}</span>
            </Command.Item>
          ))}
        </Command.Group>

        {clientesFiltrados.length > 0 && (
          <Command.Group heading="Clientes" className="cmdk-group">
            {clientesFiltrados.map((c) => (
              <Command.Item
                key={c.id}
                value={`${c.nome} ${c.id} ${c.segmento || ''} ${c.unidadeNome || ''}`}
                onSelect={() => runAndClose(() => onOpenClient(c))}
                className="cmdk-item"
              >
                <Users size={15} />
                <span>{c.nome}</span>
                <span className="cmdk-meta">{c.id}</span>
              </Command.Item>
            ))}
          </Command.Group>
        )}

        <Command.Group heading="Aparência" className="cmdk-group">
          <Command.Item onSelect={() => runAndClose(onToggleTheme)} className="cmdk-item">
            <SunMoon size={15} />
            <span>Alternar para tema {themeMode === 'light' ? 'escuro' : 'claro'}</span>
          </Command.Item>
        </Command.Group>
      </Command.List>
    </Command.Dialog>
  );
}
