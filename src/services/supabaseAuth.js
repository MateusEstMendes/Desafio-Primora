/**
 * Serviço de autenticação Supabase Auth (GoTrue REST) sem dependências externas.
 * Persiste a sessão (JWT + refresh_token) no localStorage e renova automaticamente tokens próximos do vencimento.
 */

const AUTH_STORAGE_KEY = 'primora_supabase_auth_v1';
const SUPABASE_URL = import.meta.env?.VITE_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = import.meta.env?.VITE_SUPABASE_ANON_KEY || '';
const MARGEM_RENOVACAO_MS = 60 * 1000;

const listeners = new Set();
let refreshEmAndamento = null;

export function isSupabaseAuthDisponivel() {
  return Boolean(
    SUPABASE_URL &&
    SUPABASE_ANON_KEY &&
    !SUPABASE_URL.includes('seu-projeto')
  );
}

function notificarSessao(sessao) {
  listeners.forEach((cb) => {
    try {
      cb(sessao);
    } catch {
      // Ignora erro de assinante isolado
    }
  });
}

function normalizarSessao(payload) {
  if (!payload?.access_token) return null;
  const expiresInSeg = Number(payload.expires_in || 3600);
  const expiresAt = payload.expires_at
    ? Number(payload.expires_at) * 1000
    : Date.now() + expiresInSeg * 1000;

  return {
    access_token: payload.access_token,
    refresh_token: payload.refresh_token || null,
    expires_at: expiresAt,
    user: payload.user
      ? {
          id: payload.user.id,
          email: payload.user.email || ''
        }
      : null
  };
}

function salvarSessao(sessao) {
  try {
    if (typeof localStorage !== 'undefined') {
      if (sessao) {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(sessao));
      } else {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    }
  } catch (err) {
    console.warn('[SupabaseAuth] Falha ao persistir sessão:', err);
  }
  notificarSessao(sessao);
}

export function obterSessaoSupabase() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.access_token) return null;
    const expiraEm = Number(parsed.expires_at || 0);
    if (expiraEm > 0 && Date.now() >= expiraEm && !parsed.refresh_token) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function limparSessaoLocalSupabase() {
  salvarSessao(null);
}

export function assinarMudancaSessaoSupabase(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function extrairMensagemErro(body, fallback) {
  if (!body) return fallback;
  return body.error_description || body.msg || body.message || body.error || fallback;
}

export async function renovarSessaoSupabase(refreshTokenAtual) {
  if (!isSupabaseAuthDisponivel() || !refreshTokenAtual) return null;
  if (refreshEmAndamento) return refreshEmAndamento;

  refreshEmAndamento = (async () => {
    try {
      const res = await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_ANON_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ refresh_token: refreshTokenAtual })
      });
      if (!res.ok) {
        if (res.status === 400 || res.status === 401) {
          salvarSessao(null);
        }
        return null;
      }
      const data = await res.json();
      const novaSessao = normalizarSessao(data);
      if (novaSessao) {
        salvarSessao(novaSessao);
        return novaSessao;
      }
      return null;
    } catch {
      return null;
    } finally {
      refreshEmAndamento = null;
    }
  })();

  return refreshEmAndamento;
}

export async function obterAccessTokenSupabase() {
  if (!isSupabaseAuthDisponivel()) return null;
  const sessao = obterSessaoSupabase();
  if (!sessao?.access_token) return null;

  const expiraEm = Number(sessao.expires_at || 0);
  if (expiraEm > 0 && Date.now() >= expiraEm - MARGEM_RENOVACAO_MS) {
    if (sessao.refresh_token) {
      const renovada = await renovarSessaoSupabase(sessao.refresh_token);
      return renovada?.access_token || null;
    }
    salvarSessao(null);
    return null;
  }

  return sessao.access_token;
}

export async function entrarComEmailSenha(email, password) {
  if (!isSupabaseAuthDisponivel()) {
    throw new Error('Supabase não configurado neste ambiente (.env).');
  }
  const emailLimpo = String(email || '').trim();
  if (!emailLimpo || !password) {
    throw new Error('Informe e-mail e senha.');
  }

  const res = await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ email: emailLimpo, password })
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(extrairMensagemErro(data, `Falha na autenticação (HTTP ${res.status}).`));
  }

  const sessao = normalizarSessao(data);
  if (!sessao) {
    throw new Error('Resposta de autenticação sem token de acesso.');
  }
  salvarSessao(sessao);
  return sessao;
}

export async function cadastrarComEmailSenha(email, password) {
  if (!isSupabaseAuthDisponivel()) {
    throw new Error('Supabase não configurado neste ambiente (.env).');
  }
  const emailLimpo = String(email || '').trim();
  if (!emailLimpo || !password) {
    throw new Error('Informe e-mail e senha para cadastro.');
  }

  const res = await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/auth/v1/signup`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ email: emailLimpo, password })
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(extrairMensagemErro(data, `Não foi possível criar a conta (HTTP ${res.status}).`));
  }

  const sessao = normalizarSessao(data);
  if (sessao) {
    salvarSessao(sessao);
    return { sessao, pendingConfirmation: false };
  }

  return {
    sessao: null,
    pendingConfirmation: true,
    user: data?.user || null
  };
}

export async function sairSupabase() {
  const sessao = obterSessaoSupabase();
  if (isSupabaseAuthDisponivel() && sessao?.access_token) {
    try {
      await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/auth/v1/logout`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${sessao.access_token}`
        }
      });
    } catch {
      // Logout local ocorre independentemente de falha de rede
    }
  }
  salvarSessao(null);
}
