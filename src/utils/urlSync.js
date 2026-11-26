const VALID_TABS = new Set(['visao-geral', 'comparativo', 'historico-clientes']);
const PATH_TO_TAB = {
  '/': 'visao-geral',
  '/comparativo': 'comparativo',
  '/historico-clientes': 'historico-clientes'
};
const TAB_TO_PATH = {
  'visao-geral': '/',
  comparativo: '/comparativo',
  'historico-clientes': '/historico-clientes'
};

/**
 * Lê aba ativa e tenant selecionado a partir da URL (rota amigável + query string).
 * Decisão arquitetural: filtro resolvido no cliente e espelhado na URL
 * para permitir compartilhamento de links e preservação após reload.
 */
export function lerEstadoUrl(
  search = typeof window !== 'undefined' ? window.location.search : '',
  pathname = typeof window !== 'undefined' ? window.location.pathname : '/'
) {
  try {
    const params = new URLSearchParams(search);
    const tabParam = params.get('tab');
    const pathNormalizado = String(pathname || '/').replace(/\/+$/, '') || '/';
    const tabPorRota = PATH_TO_TAB[pathNormalizado];
    const tab = VALID_TABS.has(tabParam) ? tabParam : (tabPorRota || 'visao-geral');
    const tenantParam = params.get('tenant');
    return {
      tab,
      tenantId: tenantParam && tenantParam.trim() ? tenantParam.trim() : 'todos'
    };
  } catch {
    return { tab: 'visao-geral', tenantId: 'todos' };
  }
}

/**
 * Atualiza a URL sem recarregar a página usando rotas amigáveis (`/`, `/comparativo`, `/historico-clientes`)
 * e preservando apenas o parâmetro `?tenant=` quando diferente do padrão.
 */
export function atualizarUrlEstado({ tab, tenantId }) {
  if (typeof window === 'undefined' || !window.history?.replaceState) return;
  try {
    const url = new URL(window.location.href);
    const destinoPath = TAB_TO_PATH[tab] || '/';
    url.pathname = destinoPath;
    url.searchParams.delete('tab');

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
