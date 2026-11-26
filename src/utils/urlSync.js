const VALID_TABS = new Set(['visao-geral', 'comparativo', 'historico-clientes']);

/**
 * Lê aba ativa e tenant selecionado a partir da query string da URL.
 * Decisão arquitetural: filtro resolvido no cliente e espelhado na URL
 * para permitir compartilhamento de links e preservação após reload.
 */
export function lerEstadoUrl(search = typeof window !== 'undefined' ? window.location.search : '') {
  try {
    const params = new URLSearchParams(search);
    const tabParam = params.get('tab');
    const tenantParam = params.get('tenant');
    return {
      tab: VALID_TABS.has(tabParam) ? tabParam : 'visao-geral',
      tenantId: tenantParam && tenantParam.trim() ? tenantParam.trim() : 'todos'
    };
  } catch {
    return { tab: 'visao-geral', tenantId: 'todos' };
  }
}

/**
 * Atualiza a URL sem recarregar a página mantendo apenas parâmetros não padrão.
 */
export function atualizarUrlEstado({ tab, tenantId }) {
  if (typeof window === 'undefined' || !window.history?.replaceState) return;
  try {
    const url = new URL(window.location.href);
    if (tab && VALID_TABS.has(tab) && tab !== 'visao-geral') {
      url.searchParams.set('tab', tab);
    } else {
      url.searchParams.delete('tab');
    }

    if (tenantId && tenantId !== 'todos') {
      url.searchParams.set('tenant', tenantId);
    } else {
      url.searchParams.delete('tenant');
    }

    const novaUrl = `${url.pathname}${url.search}${url.hash}`;
    const atual = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (novaUrl !== atual) {
      window.history.replaceState(null, '', novaUrl);
    }
  } catch {
    // Ignora falhas em ambientes sem suporte completo de History API
  }
}
