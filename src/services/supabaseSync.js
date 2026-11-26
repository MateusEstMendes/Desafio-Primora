/**
 * Serviço de sincronização em segundo plano com o Supabase (PostgreSQL na nuvem).
 * Opera em modelo Offline-First com autenticação via Supabase Auth (RLS por auth.uid()):
 * - Quando há sessão autenticada, envia o JWT no header Authorization para sincronizar com a nuvem.
 * - Sem sessão autenticada ou sem rede, preserva tudo em LocalStorage sem falhas silenciosas.
 */

import {
  isSupabaseAuthDisponivel,
  obterAccessTokenSupabase,
  limparSessaoLocalSupabase
} from './supabaseAuth.js';

const SUPABASE_URL = import.meta.env?.VITE_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = import.meta.env?.VITE_SUPABASE_ANON_KEY || '';

async function obterHeadersAutenticados(prefer = 'return=minimal') {
  if (!isSupabaseAuthDisponivel()) return null;
  const token = await obterAccessTokenSupabase();
  if (!token) return null;
  return {
    'apikey': SUPABASE_ANON_KEY,
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
    'Prefer': prefer
  };
}

/**
 * Converte valor textual/monetário opcional para número finito compatível com NUMERIC(12,2).
 */
export function normalizarValorNumericoEvento(valor) {
  if (valor === null || valor === undefined || valor === '') return null;
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : null;
  const texto = String(valor).trim();
  const match = texto.match(/-?\d[\d.,]*/);
  if (!match) return null;
  const bruto = match[0];
  let limpo;
  if (bruto.includes(',')) {
    // Formato PT-BR com vírgula decimal: remove pontos de milhar e troca vírgula por ponto.
    limpo = bruto.replace(/\./g, '').replace(',', '.');
  } else if (/^-?\d{1,3}(\.\d{3})+$/.test(bruto)) {
    // Formato PT-BR com separador de milhar sem centavos (ex: "45.000", "1.200.000").
    limpo = bruto.replace(/\./g, '');
  } else {
    limpo = bruto;
  }
  const num = Number(limpo);
  return Number.isFinite(num) ? num : null;
}

async function executarFetchSupabase(url, options, contexto) {
  const resposta = await fetch(url, options);
  if (resposta.status === 401) {
    limparSessaoLocalSupabase();
  }
  if (!resposta.ok) {
    console.warn(`[SupabaseSync] Falha HTTP ${resposta.status} ao ${contexto}.`);
  }
  return resposta;
}

/**
 * Converte registro relacional retornado pelo PostgREST para o formato do painel.
 */
export function mapearClienteDoSupabase(row) {
  if (!row?.id) return null;
  const historicoScore = Array.isArray(row.historicoScore)
    ? row.historicoScore.map((h) => ({ periodo: h.periodo, score: Number(h.score) }))
    : [];
  const eventos = Array.isArray(row.eventos)
    ? row.eventos.map((e) => ({
        id: e.id,
        data: e.data,
        tipo: e.tipo,
        categoria: e.categoria,
        descricao: e.descricao,
        valor: e.valor ?? null
      }))
    : [];

  return {
    id: row.id,
    nome: row.nome,
    tenantId: row.tenant_id,
    tenantNome: row.unidade_nome,
    unidadeNome: row.unidade_nome,
    segmento: row.segmento,
    statusSaude: row.status_saude,
    scoreSaudeAtual: Number(row.score_saude_atual),
    tempoContratoMeses: Number(row.tempo_contrato_meses || 0),
    ticketMedioMensal: row.ticket_medio_mensal || null,
    ativo: row.ativo !== false,
    desativadoEm: row.desativado_em || null,
    excluirEm: row.excluir_em || null,
    historicoScore,
    healthSeries: historicoScore,
    eventos
  };
}

/**
 * Carrega os clientes autorizados para o usuário autenticado no Supabase.
 */
export async function carregarClientesSupabase() {
  const headers = await obterHeadersAutenticados('return=representation');
  if (!headers) return null;
  try {
    const colunas = 'id,nome,tenant_id,unidade_nome,segmento,status_saude,score_saude_atual,tempo_contrato_meses,ticket_medio_mensal,ativo,desativado_em,excluir_em';
    const url = `${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/clientes?select=${colunas},historicoScore:cliente_historico_saude(periodo,score),eventos:cliente_eventos(id,data,tipo,categoria,descricao,valor)&order=id.asc`;
    const res = await executarFetchSupabase(
      url,
      { method: 'GET', headers: { ...headers, Range: '0-499' } },
      'carregar clientes na nuvem'
    );
    if (!res.ok) return null;
    const rows = await res.json();
    if (!Array.isArray(rows)) return null;
    return rows.map(mapearClienteDoSupabase).filter(Boolean);
  } catch (err) {
    console.warn('[SupabaseSync] Não foi possível carregar clientes da nuvem:', err);
    return null;
  }
}

/**
 * Registra o soft-delete (desativação e agendamento de 15 dias) no Supabase
 */
export async function sincronizarSoftDeleteSupabase(clienteId, desativadoEm, excluirEm) {
  const headers = await obterHeadersAutenticados();
  if (!headers) return;
  try {
    const url = `${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/clientes?id=eq.${encodeURIComponent(clienteId)}`;
    await executarFetchSupabase(
      url,
      {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          ativo: false,
          desativado_em: desativadoEm,
          excluir_em: excluirEm,
          updated_at: new Date().toISOString()
        })
      },
      'registrar desativação do cliente'
    );
  } catch (err) {
    console.warn('[SupabaseSync] Não foi possível sincronizar desativação com a nuvem:', err);
  }
}

/**
 * Reativa a conta de um cliente no Supabase
 */
export async function sincronizarReativacaoSupabase(clienteId) {
  const headers = await obterHeadersAutenticados();
  if (!headers) return;
  try {
    const url = `${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/clientes?id=eq.${encodeURIComponent(clienteId)}`;
    await executarFetchSupabase(
      url,
      {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          ativo: true,
          desativado_em: null,
          excluir_em: null,
          updated_at: new Date().toISOString()
        })
      },
      'reativar cliente'
    );
  } catch (err) {
    console.warn('[SupabaseSync] Não foi possível sincronizar reativação com a nuvem:', err);
  }
}

/**
 * Remove definitivamente do Supabase após a carência de 15 dias expirar
 */
export async function sincronizarExclusaoDefinitivaSupabase(clienteId) {
  const headers = await obterHeadersAutenticados();
  if (!headers) return;
  try {
    const url = `${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/clientes?id=eq.${encodeURIComponent(clienteId)}`;
    await executarFetchSupabase(
      url,
      {
        method: 'DELETE',
        headers
      },
      'excluir cliente definitivamente'
    );
  } catch (err) {
    console.warn('[SupabaseSync] Não foi possível sincronizar expurgo definitivo com a nuvem:', err);
  }
}

/**
 * Cria ou atualiza um cliente no Supabase e, opcionalmente, seu histórico/eventos relacionados.
 */
export async function sincronizarUpsertClienteSupabase(
  cliente,
  { sincronizarRelacionados = false, sincronizarHistorico = false } = {}
) {
  const headers = await obterHeadersAutenticados('resolution=merge-duplicates');
  if (!headers || !cliente?.id) return false;
  try {
    const url = `${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/clientes?on_conflict=id`;
    const res = await executarFetchSupabase(
      url,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({
          id: cliente.id,
          nome: cliente.nome,
          tenant_id: cliente.tenantId,
          unidade_nome: cliente.unidadeNome || cliente.tenantNome,
          segmento: cliente.segmento,
          status_saude: cliente.statusSaude,
          score_saude_atual: cliente.scoreSaudeAtual,
          tempo_contrato_meses: cliente.tempoContratoMeses || 0,
          ticket_medio_mensal: cliente.ticketMedioMensal,
          ativo: cliente.ativo !== false,
          desativado_em: cliente.desativadoEm || null,
          excluir_em: cliente.excluirEm || null,
          updated_at: new Date().toISOString()
        })
      },
      'sincronizar cliente'
    );
    if (res.ok && (sincronizarRelacionados || sincronizarHistorico)) {
      if (Array.isArray(cliente.historicoScore) && cliente.historicoScore.length > 0) {
        await sincronizarHistoricoSaudeSupabase(cliente.id, cliente.historicoScore);
      }
      if (sincronizarRelacionados && Array.isArray(cliente.eventos) && cliente.eventos.length > 0) {
        await Promise.all(cliente.eventos.map((evt) => sincronizarEventoUpsertSupabase(cliente.id, evt)));
      }
    }
    return res.ok;
  } catch (err) {
    console.warn('[SupabaseSync] Não foi possível sincronizar cliente com a nuvem:', err);
    return false;
  }
}

/**
 * Cria ou atualiza um evento da jornada do cliente no Supabase.
 */
export async function sincronizarEventoUpsertSupabase(clienteId, evento) {
  const headers = await obterHeadersAutenticados('resolution=merge-duplicates');
  if (!headers || !clienteId || !evento?.id) return;
  try {
    const url = `${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/cliente_eventos?on_conflict=id`;
    await executarFetchSupabase(
      url,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({
          id: evento.id,
          cliente_id: clienteId,
          data: evento.data,
          tipo: evento.tipo || evento.titulo || 'Evento',
          categoria: evento.categoria || 'comercial',
          descricao: evento.descricao || '',
          valor: normalizarValorNumericoEvento(evento.valor)
        })
      },
      'sincronizar evento'
    );
  } catch (err) {
    console.warn('[SupabaseSync] Não foi possível sincronizar evento com a nuvem:', err);
  }
}

/**
 * Remove um evento da jornada do cliente no Supabase.
 */
export async function sincronizarEventoDeleteSupabase(eventoId) {
  const headers = await obterHeadersAutenticados();
  if (!headers || !eventoId) return;
  try {
    const url = `${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/cliente_eventos?id=eq.${encodeURIComponent(eventoId)}`;
    await executarFetchSupabase(
      url,
      {
        method: 'DELETE',
        headers
      },
      'excluir evento'
    );
  } catch (err) {
    console.warn('[SupabaseSync] Não foi possível excluir evento na nuvem:', err);
  }
}

const historicoSyncQueue = new Map();

/**
 * Sincroniza a série histórica de score de saúde de um cliente no Supabase (serializada por cliente).
 */
export function sincronizarHistoricoSaudeSupabase(clienteId, historicoScore = []) {
  if (!isSupabaseAuthDisponivel() || !clienteId) return Promise.resolve();

  const anterior = historicoSyncQueue.get(clienteId) || Promise.resolve();
  const tarefa = anterior
    .catch(() => {})
    .then(async () => {
      const headers = await obterHeadersAutenticados();
      if (!headers) return;

      const registrosValidos = (Array.isArray(historicoScore) ? historicoScore : [])
        .filter((item) => item?.periodo && Number.isFinite(Number(item.score)))
        .map((item) => ({
          cliente_id: clienteId,
          periodo: String(item.periodo),
          score: Math.max(0, Math.min(100, Number(item.score)))
        }));

      const deleteUrl = `${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/cliente_historico_saude?cliente_id=eq.${encodeURIComponent(clienteId)}`;
      const delRes = await executarFetchSupabase(
        deleteUrl,
        {
          method: 'DELETE',
          headers
        },
        'limpar histórico de saúde anterior'
      );
      if (!delRes.ok || registrosValidos.length === 0) return;

      const insertUrl = `${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/cliente_historico_saude`;
      await executarFetchSupabase(
        insertUrl,
        {
          method: 'POST',
          headers,
          body: JSON.stringify(registrosValidos)
        },
        'gravar histórico de saúde'
      );
    })
    .catch((err) => {
      console.warn('[SupabaseSync] Não foi possível sincronizar histórico de saúde com a nuvem:', err);
    });

  historicoSyncQueue.set(clienteId, tarefa);
  return tarefa;
}
