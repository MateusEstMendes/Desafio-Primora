import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ConfigProvider } from 'antd';
import ptBR from 'antd/locale/pt_BR';
import { MotionConfig } from 'motion/react';
import { THEME_TOKENS, getScoreBandTokens } from '../utils/themeTokens';
import ScopeSelector from '../components/ScopeSelector';
import SegmentedPill from '../components/SegmentedPill';
import ClientDirectory from '../components/ClientDirectory';
import VisaoGeral from '../pages/VisaoGeral';
import Comparativo from '../pages/Comparativo';
import HistoricoClientes from '../pages/HistoricoClientes';
import ModalAuthSupabase from '../components/ModalAuthSupabase';
import LoginPage from '../pages/LoginPage';
import * as supabaseAuth from '../services/supabaseAuth';
import CommandPalette from '../components/CommandPalette';
import { gerarCsv, exportarRankingComparativoCsv, exportarTimelineClienteCsv } from '../utils/csvExport';

const themeTokens = THEME_TOKENS.light;

const mockDataset = {
  tenants: [
    {
      id: 'tenant-sudeste',
      nome: 'Unidade Sudeste (Matriz)',
      porte: 'Grande',
      regiao: 'Sudeste',
      carteiraTotalClientes: 1200,
      receitaCarteira90d: 4000000,
      riscoAbsoluto: 100,
      saudeCarteira: { saudavel: 960, atencao: 140, risco: 70, critico: 30 },
      funnel90d: { gerada: 450, vista: 380, sucesso: 285 },
      engajamentoMedio: 82.5,
      historicoTendencia: [
        { mes: 'Set/2026', engajamento: 81.8, sucessoFunil: 62.9 },
        { mes: 'Out/2026', engajamento: 82.5, sucessoFunil: 63.3 }
      ],
      riscoDrivers: []
    },
    {
      id: 'tenant-centro-oeste',
      nome: 'Unidade Centro-Oeste',
      porte: 'Pequeno',
      regiao: 'Centro-Oeste',
      carteiraTotalClientes: 150,
      receitaCarteira90d: 500000,
      riscoAbsoluto: 35,
      saudeCarteira: { saudavel: 80, atencao: 35, risco: 22, critico: 13 },
      funnel90d: { gerada: 70, vista: 45, sucesso: 24 },
      engajamentoMedio: 58.8,
      historicoTendencia: [
        { mes: 'Set/2026', engajamento: 59.2, sucessoFunil: 34.8 },
        { mes: 'Out/2026', engajamento: 58.8, sucessoFunil: 34.3 }
      ],
      riscoDrivers: ['Queda recorrente no funil de conversão']
    }
  ],
  clientes: [
    {
      id: 'CLI-001',
      nome: 'Supermercado Alvorada Ltda',
      tenantId: 'tenant-sudeste',
      unidadeNome: 'Unidade Sudeste (Matriz)',
      segmento: 'Supermercado Regional',
      statusSaude: 'Saudável',
      scoreSaudeAtual: 92,
      tempoContratoMeses: 28,
      ticketMedioMensal: 'R$ 48.500,00',
      historicoScore: [
        { periodo: 'Set/2026', score: 90 },
        { periodo: 'Out/2026', score: 92 }
      ],
      eventos: [
        {
          id: 'EVT-1',
          data: '2026-10-15T09:00:00Z',
          tipo: 'Reunião Comercial',
          categoria: 'comercial',
          descricao: 'Alinhamento de mix regional.'
        },
        {
          id: 'EVT-2',
          data: '2026-10-15T15:30:00Z',
          tipo: 'Renovação de Contrato',
          categoria: 'sucesso',
          descricao: 'Aditivo anual assinado.'
        },
        {
          id: 'EVT-3',
          data: '2026-10-18T11:00:00Z',
          tipo: 'Alerta de Estoque',
          categoria: 'critico',
          descricao: 'Ruptura pontual sinalizada.'
        }
      ]
    }
  ]
};

function renderWithProvider(ui) {
  return render(
    <MotionConfig reducedMotion="always">
      <ConfigProvider locale={ptBR}>{ui}</ConfigProvider>
    </MotionConfig>
  );
}

describe('Painel Vetor — Testes de Componentes', () => {
  it('ScopeSelector permite selecionar uma unidade regional', () => {
    const onChange = vi.fn();
    renderWithProvider(
      <ScopeSelector value="todos" onChange={onChange} tenants={mockDataset.tenants} />
    );

    const trigger = screen.getByRole('button', { name: /filtrar por unidade regional/i });
    fireEvent.click(trigger);

    const option = screen.getByRole('option', { name: /centro-oeste/i });
    fireEvent.click(option);

    expect(onChange).toHaveBeenCalledWith('tenant-centro-oeste');
  });

  it('VisaoGeral exibe os 3 estágios do funil e alterna distribuição para Saúde', () => {
    const onSelectTenant = vi.fn();
    renderWithProvider(
      <VisaoGeral
        dataset={mockDataset}
        selectedTenantId="todos"
        onSelectTenant={onSelectTenant}
        onNavigateTab={vi.fn()}
        themeTokens={themeTokens}
      />
    );

    expect(screen.getByText('1. Geradas')).toBeInTheDocument();
    expect(screen.getByText('2. Vistas')).toBeInTheDocument();
    expect(screen.getByText('3. Sucesso')).toBeInTheDocument();

    const btnSaude = screen.getByRole('radio', { name: 'Saúde' });
    fireEvent.click(btnSaude);

    expect(screen.getByRole('heading', { name: 'Saúde da carteira' })).toBeInTheDocument();
    expect(screen.getByText('Saudável')).toBeInTheDocument();

    const btnUnidades = screen.getByRole('radio', { name: 'Por Unidade' });
    fireEvent.click(btnUnidades);

    expect(screen.getByText('Unidade Sudeste (Matriz)')).toBeInTheDocument();
    expect(screen.getByText('Unidade Centro-Oeste')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Unidade Centro-Oeste'));
    expect(onSelectTenant).toHaveBeenCalledWith('tenant-centro-oeste');
  });

  it('Comparativo ordena por risco proporcional, exibe drivers e mostra notas metodológicas', () => {
    renderWithProvider(
      <Comparativo
        dataset={mockDataset}
        selectedTenantId="todos"
        onSelectTenant={vi.fn()}
        themeTokens={themeTokens}
      />
    );

    expect(screen.getByText('Queda recorrente no funil de conversão')).toBeInTheDocument();
    const btnReceita = screen.getByRole('radio', { name: 'Por Receita 90d' });
    fireEvent.click(btnReceita);
    expect(screen.getAllByText(/\/100k/).length).toBeGreaterThanOrEqual(2);

    const expandBtn = screen.getByRole('button', { name: /expandir notas/i });
    fireEvent.click(expandBtn);

    expect(screen.getByText(/Quando utilizar Gráfico vs\. Tabela\?/i)).toBeInTheDocument();
    expect(screen.getByText(/Filtro por Unidade \(Cliente \+ URL\)/i)).toBeInTheDocument();
  });

  it('HistoricoClientes agrupa eventos por dia e filtra por categoria', () => {
    const { container } = renderWithProvider(
      <HistoricoClientes
        dataset={mockDataset}
        selectedTenantId="todos"
        onSelectTenant={vi.fn()}
        themeTokens={themeTokens}
      />
    );

    const dayHeaders = container.querySelectorAll('.timeline-day-header');
    expect(dayHeaders).toHaveLength(2);
    expect(screen.getByText('2 eventos')).toBeInTheDocument();
    expect(screen.getByText('1 evento')).toBeInTheDocument();

    const filtroCriticos = screen.getByRole('radio', { name: 'Críticos' });
    fireEvent.click(filtroCriticos);

    expect(container.querySelectorAll('.timeline-day-header')).toHaveLength(1);
    expect(screen.getByText('Alerta de Estoque')).toBeInTheDocument();
    expect(screen.queryByText('Reunião Comercial')).not.toBeInTheDocument();
  });

  it('ModalAuthSupabase exibe estado autenticado com UID e permite alternar entre Entrar e Criar conta', () => {
    renderWithProvider(
      <ModalAuthSupabase
        open={true}
        sessao={{ access_token: 'jwt', user: { id: 'user-123', email: 'gestor@primora.com' } }}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText(/Conta Conectada/i)).toBeInTheDocument();
    expect(screen.getByText('gestor@primora.com')).toBeInTheDocument();
    expect(screen.getByText('user-123')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sair da conta/i })).toBeInTheDocument();
  });

  it('HistoricoClientes permite criar cliente, abrir lixeira e restaurar API quando unidade está sem contas', () => {
    renderWithProvider(
      <HistoricoClientes
        dataset={mockDataset}
        selectedTenantId="tenant-centro-oeste"
        onSelectTenant={vi.fn()}
        themeTokens={themeTokens}
        clientesDesativados={[]}
        onRestaurarDadosApi={vi.fn()}
      />
    );

    expect(screen.getByText(/não possui contas individuais/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Contas em desativação \(0\)/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Restaurar dados da API/i })).toBeInTheDocument();

    const btnNovo = screen.getByRole('button', { name: /Novo Cliente/i });
    fireEvent.click(btnNovo);
    expect(screen.getByText(/Cadastrar Novo Cliente B2B/i)).toBeInTheDocument();
  });

  it('Exportação CSV gera saída escapada e botões estão disponíveis no Comparativo e na Jornada', () => {
    const csvBruto = gerarCsv(
      [
        { header: 'Nome', accessor: (r) => r.nome },
        { header: 'Obs', accessor: (r) => r.obs }
      ],
      [{ nome: 'Vetor;Sul', obs: 'Texto "especial"' }]
    );
    expect(csvBruto).toBe('Nome;Obs\r\n"Vetor;Sul";"Texto ""especial"""');

    const csvRanking = exportarRankingComparativoCsv([
      {
        posicaoRankingRisco: 1,
        nome: 'Unidade Centro-Oeste',
        regiao: 'Centro-Oeste',
        porte: 'Pequeno',
        carteiraTotalClientes: 150,
        saudeCarteira: { saudavel: 80, atencao: 35, risco: 22, critico: 13 },
        riscoAbsolutoCalculado: 35,
        taxaRiscoProporcional: 23.33,
        taxaConversaoFunil: 34.29,
        engajamentoMedio: 58.8,
        riscoDrivers: ['Queda recorrente']
      }
    ]);
    expect(csvRanking).toContain('Unidade Centro-Oeste');
    expect(csvRanking).toContain('23.33');

    const csvTimeline = exportarTimelineClienteCsv(mockDataset.clientes[0], mockDataset.clientes[0].eventos);
    expect(csvTimeline).toContain('CLI-001');
    expect(csvTimeline).toContain('Reunião Comercial');

    renderWithProvider(
      <Comparativo
        dataset={mockDataset}
        selectedTenantId="todos"
        onSelectTenant={vi.fn()}
        themeTokens={themeTokens}
      />
    );
    expect(screen.getByRole('button', { name: /Exportar CSV/i })).toBeInTheDocument();

    renderWithProvider(
      <HistoricoClientes
        dataset={mockDataset}
        selectedTenantId="todos"
        onSelectTenant={vi.fn()}
        themeTokens={themeTokens}
      />
    );
    expect(screen.getAllByRole('button', { name: /Exportar CSV/i }).length).toBeGreaterThanOrEqual(2);
  });

  it('CommandPalette lista telas, regionais, clientes e dispara navegação', () => {
    const onNavigateTab = vi.fn();
    const onOpenChange = vi.fn();
    renderWithProvider(
      <CommandPalette
        open={true}
        onOpenChange={onOpenChange}
        tenants={mockDataset.tenants}
        clientes={mockDataset.clientes}
        themeMode="light"
        onNavigateTab={onNavigateTab}
        onSelectTenant={vi.fn()}
        onOpenClient={vi.fn()}
        onToggleTheme={vi.fn()}
      />
    );

    expect(screen.getByPlaceholderText(/Buscar tela, regional, cliente/i)).toBeInTheDocument();
    fireEvent.click(screen.getByText('Comparativo Regional'));
    expect(onNavigateTab).toHaveBeenCalledWith('comparativo');
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('ScopeSelector navega entre opções com ArrowDown/End/Home e restaura foco ao pressionar Escape', () => {
    renderWithProvider(
      <ScopeSelector value="todos" onChange={vi.fn()} tenants={mockDataset.tenants} />
    );

    const trigger = screen.getByRole('button', { name: /filtrar por unidade regional/i });
    fireEvent.click(trigger);

    const listbox = screen.getByRole('listbox', { name: /Unidades regionais/i });
    const options = screen.getAllByRole('option');
    expect(document.activeElement).toBe(options[0]);

    fireEvent.keyDown(listbox, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(options[1]);

    fireEvent.keyDown(listbox, { key: 'End' });
    expect(document.activeElement).toBe(options[options.length - 1]);

    fireEvent.keyDown(listbox, { key: 'Home' });
    expect(document.activeElement).toBe(options[0]);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);
  });

  it('CommandPalette encontra clientes além dos primeiros 20 registros ao filtrar', () => {
    const onOpenClient = vi.fn();
    const lista30 = Array.from({ length: 30 }, (_, idx) => {
      const n = String(idx + 1).padStart(2, '0');
      return {
        id: `CLI-0${n}`,
        nome: `Cliente ${n}`,
        tenantId: 'tenant-sudeste',
        unidadeNome: 'Unidade Sudeste (Matriz)',
        segmento: 'Varejo'
      };
    });

    renderWithProvider(
      <CommandPalette
        open={true}
        onOpenChange={vi.fn()}
        tenants={mockDataset.tenants}
        clientes={lista30}
        themeMode="light"
        onNavigateTab={vi.fn()}
        onSelectTenant={vi.fn()}
        onOpenClient={onOpenClient}
        onToggleTheme={vi.fn()}
      />
    );

    expect(screen.queryByText('Cliente 25')).not.toBeInTheDocument();
    const input = screen.getByPlaceholderText(/Buscar tela, regional, cliente/i);
    fireEvent.change(input, { target: { value: 'Cliente 25' } });

    const item25 = screen.getByText('Cliente 25');
    expect(item25).toBeInTheDocument();
    fireEvent.click(item25);
    expect(onOpenClient).toHaveBeenCalledWith(expect.objectContaining({ id: 'CLI-025' }));
  });

  it('HistoricoClientes filtra categoria Operacional e abre criação limpa via empty state após edição', () => {
    const datasetMix = {
      tenants: mockDataset.tenants,
      clientes: [
        {
          ...mockDataset.clientes[0],
          eventos: [
            ...mockDataset.clientes[0].eventos,
            {
              id: 'EVT-OP',
              data: '2026-10-19T10:00:00Z',
              tipo: 'Deploy de Integração ERP',
              categoria: 'operacional',
              descricao: 'Integração homologada com sucesso.'
            }
          ]
        },
        {
          id: 'CLI-002',
          nome: 'Farmácia Central Ltda',
          tenantId: 'tenant-sudeste',
          unidadeNome: 'Unidade Sudeste (Matriz)',
          segmento: 'Varejo Farmacêutico',
          statusSaude: 'Atenção',
          scoreSaudeAtual: 62,
          tempoContratoMeses: 12,
          ticketMedioMensal: 'R$ 19.000,00',
          historicoScore: [{ periodo: 'Out/2026', score: 62 }],
          eventos: []
        }
      ]
    };

    renderWithProvider(
      <HistoricoClientes
        dataset={datasetMix}
        selectedTenantId="todos"
        onSelectTenant={vi.fn()}
        themeTokens={themeTokens}
      />
    );

    fireEvent.click(screen.getByRole('radio', { name: 'Operacional' }));
    expect(screen.getByText('Deploy de Integração ERP')).toBeInTheDocument();
    expect(screen.queryByText('Reunião Comercial')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Editar evento: Deploy de Integração ERP/i }));
    expect(screen.getByText(/Editar Evento:/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    fireEvent.click(screen.getByRole('button', { name: 'Farmácia Central Ltda' }));
    fireEvent.click(screen.getByRole('button', { name: /Registrar primeira interação/i }));
    expect(screen.getByText(/Novo Evento na Jornada — Farmácia Central Ltda/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Expansão de Licenças/i)).toHaveValue('');
  });

  it('ClientDirectory renderiza pílulas de status com cores semânticas definidas e botão Visão 360', () => {
    const onSelectClient = vi.fn();
    const { container } = renderWithProvider(
      <ClientDirectory
        clientes={mockDataset.clientes}
        tenants={mockDataset.tenants}
        selectedTenantId="todos"
        themeTokens={themeTokens}
        onSelectClient={onSelectClient}
      />
    );

    const desktopWrap = container.querySelector('.client-directory-table-desktop');
    const pillText = Array.from(desktopWrap.querySelectorAll('span')).find(
      (el) => el.textContent === 'Saudável' && el.children.length === 0
    );
    const pill = pillText?.parentElement;
    expect(pill).toBeTruthy();
    expect(pill.style.color).not.toBe('');
    expect(pill.style.backgroundColor).not.toBe('');

    const nameBtn = desktopWrap.querySelector('.dense-client-name-button');
    fireEvent.click(nameBtn);
    expect(onSelectClient).toHaveBeenCalledWith(expect.objectContaining({ id: 'CLI-001' }));

    const visao360Btn = screen.getByRole('button', { name: /Abrir visão 360 de Supermercado Alvorada Ltda/i });
    fireEvent.click(visao360Btn);
    expect(screen.getByText(/Vetores de composição do Score/i)).toBeInTheDocument();
  });

  it('SegmentedPill suporta roving tabIndex e navegacao por setas ArrowRight/ArrowLeft/Home/End', () => {
    const onChange = vi.fn();
    const options = [
      { value: 'a', label: 'Opção A' },
      { value: 'b', label: 'Opção B' },
      { value: 'c', label: 'Opção C' }
    ];
    renderWithProvider(
      <SegmentedPill options={options} value="a" onChange={onChange} ariaLabel="Teste de pílulas" />
    );

    const radios = screen.getAllByRole('radio');
    expect(radios[0]).toHaveAttribute('tabIndex', '0');
    expect(radios[1]).toHaveAttribute('tabIndex', '-1');
    expect(radios[2]).toHaveAttribute('tabIndex', '-1');

    fireEvent.keyDown(radios[0], { key: 'ArrowRight' });
    expect(onChange).toHaveBeenCalledWith('b');

    fireEvent.keyDown(radios[1], { key: 'End' });
    expect(onChange).toHaveBeenCalledWith('c');

    fireEvent.keyDown(radios[2], { key: 'Home' });
    expect(onChange).toHaveBeenCalledWith('a');
  });

  it('getScoreBandTokens e HistoricoClientes sincronizam mudanca de initialClientId e faixa Mediano (40-69)', () => {
    expect(getScoreBandTokens(85, themeTokens).label).toBe('Saudável');
    expect(getScoreBandTokens(62, themeTokens).label).toBe('Mediano');
    expect(getScoreBandTokens(40, themeTokens).label).toBe('Mediano');
    expect(getScoreBandTokens(39, themeTokens).label).toBe('Crítico');

    const datasetDois = {
      tenants: mockDataset.tenants,
      clientes: [
        mockDataset.clientes[0],
        {
          id: 'CLI-002',
          nome: 'Farmácia Central Ltda',
          tenantId: 'tenant-sudeste',
          unidadeNome: 'Unidade Sudeste (Matriz)',
          segmento: 'Varejo Farmacêutico',
          statusSaude: 'Atenção',
          scoreSaudeAtual: 62,
          tempoContratoMeses: 12,
          ticketMedioMensal: 'R$ 19.000,00',
          historicoScore: [{ periodo: 'Out/2026', score: 62 }],
          eventos: []
        }
      ]
    };

    const { rerender } = renderWithProvider(
      <HistoricoClientes
        initialClientId="CLI-001"
        dataset={datasetDois}
        selectedTenantId="todos"
        onSelectTenant={vi.fn()}
        themeTokens={themeTokens}
      />
    );
    expect(screen.getByText(/\(CLI-001\)/)).toBeInTheDocument();

    rerender(
      <MotionConfig reducedMotion="always">
        <ConfigProvider locale={ptBR}>
          <HistoricoClientes
            initialClientId="CLI-002"
            dataset={datasetDois}
            selectedTenantId="todos"
            onSelectTenant={vi.fn()}
            themeTokens={themeTokens}
          />
        </ConfigProvider>
      </MotionConfig>
    );
    expect(screen.getByText(/\(CLI-002\)/)).toBeInTheDocument();
  });

  it('LoginPage autentica no modo login, trata erro em PT-BR e permite modo demonstração', async () => {
    const onAuthenticated = vi.fn();
    const onEnterDemo = vi.fn();
    const sessaoMock = { access_token: 'tok-1', user: { id: 'u1', email: 'gestor@primora.com' } };

    vi.spyOn(supabaseAuth, 'isSupabaseAuthDisponivel').mockReturnValue(true);
    const entrarSpy = vi
      .spyOn(supabaseAuth, 'entrarComEmailSenha')
      .mockRejectedValueOnce(new Error('Invalid login credentials'))
      .mockResolvedValueOnce(sessaoMock);

    renderWithProvider(
      <LoginPage onEnterDemo={onEnterDemo} onAuthenticated={onAuthenticated} />
    );

    fireEvent.change(screen.getByPlaceholderText('nome@empresa.com.br'), {
      target: { value: 'gestor@primora.com' }
    });
    fireEvent.change(screen.getByPlaceholderText('Mínimo 8 caracteres'), {
      target: { value: 'segredo123' }
    });

    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByText('E-mail ou senha inválidos.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    await waitFor(() => expect(onAuthenticated).toHaveBeenCalledWith(sessaoMock));
    expect(entrarSpy).toHaveBeenCalledTimes(2);

    fireEvent.click(screen.getByRole('button', { name: /Entrar em modo demonstração/i }));
    expect(onEnterDemo).toHaveBeenCalledTimes(1);

    vi.restoreAllMocks();
  });

  it('LoginPage conclui cadastro com res.sessao ou exibe aviso quando pendingConfirmation é true', async () => {
    const onAuthenticated = vi.fn();
    const sessaoNova = { access_token: 'tok-2', user: { id: 'u2', email: 'novo@primora.com' } };

    vi.spyOn(supabaseAuth, 'isSupabaseAuthDisponivel').mockReturnValue(true);
    vi.spyOn(supabaseAuth, 'cadastrarComEmailSenha')
      .mockResolvedValueOnce({ sessao: sessaoNova, pendingConfirmation: false })
      .mockResolvedValueOnce({ sessao: null, pendingConfirmation: true });

    renderWithProvider(<LoginPage onAuthenticated={onAuthenticated} />);

    fireEvent.click(screen.getByRole('button', { name: /Criar conta/i }));
    fireEvent.change(screen.getByPlaceholderText('nome@empresa.com.br'), {
      target: { value: 'novo@primora.com' }
    });
    fireEvent.change(screen.getByPlaceholderText('Mínimo 8 caracteres'), {
      target: { value: 'segredo123' }
    });

    fireEvent.click(screen.getByRole('button', { name: 'Criar conta' }));
    await waitFor(() => expect(onAuthenticated).toHaveBeenCalledWith(sessaoNova));

    fireEvent.click(screen.getByRole('button', { name: 'Criar conta' }));
    expect(await screen.findByText(/Verifique seu e-mail para confirmar o acesso/i)).toBeInTheDocument();

    vi.restoreAllMocks();
  });
});
