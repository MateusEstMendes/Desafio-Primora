import { useState, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { UnidadeDAO, ClienteDAO } from '../dao/index.js';
import {
  carregarClientesLocais,
  salvarClientesLocais,
  limparClientesLocais,
  classificarSaudePorScore,
  gerarProximoIdCliente,
  gerarIdEvento,
  calcularDataExclusao,
  expurgarClientesExpirados
} from '../utils/clienteStorage.js';
import {
  sincronizarSoftDeleteSupabase,
  sincronizarReativacaoSupabase,
  sincronizarExclusaoDefinitivaSupabase,
  sincronizarUpsertClienteSupabase,
  sincronizarEventoUpsertSupabase,
  sincronizarEventoDeleteSupabase,
  carregarClientesSupabase
} from '../services/supabaseSync.js';
import defaultDataset from '../../server/data/dataset_painel_multitenant.json';

/**
 * Hook de gerenciamento de dados do Painel Vetor:
 * - Carrega unidades e clientes em paralelo com AbortController e fallback offline.
 * - Mantém CRUD local (localStorage), carência de 15 dias e sincronização com Supabase.
 */
export function usePainelDataset(setFocusedClientId) {
  const [dadosPainel, definirDados] = useState({ tenants: [], clientes: [] });
  const [estadoCarga, definirEstadoCarga] = useState({ carregando: true, erro: null });
  const [tentativa, definirTentativa] = useState(0);
  const [modoOffline, setModoOffline] = useState(false);
  const dadosRef = useRef(dadosPainel);
  dadosRef.current = dadosPainel;

  const aplicarClientesAtualizados = (atualizados) => {
    const proximo = { ...dadosRef.current, clientes: atualizados };
    dadosRef.current = proximo;
    definirDados(proximo);
    salvarClientesLocais(atualizados);
  };

  useEffect(() => {
    const controller = new AbortController();
    let cargaAtual = true;
    definirEstadoCarga({ carregando: true, erro: null });

    Promise.all([
      new UnidadeDAO().listar({ signal: controller.signal }),
      new ClienteDAO().listar({ signal: controller.signal })
    ])
      .then(([unidades, clientes]) => {
        if (!cargaAtual) return;
        const clientesAPI = clientes.map((c) => c.toJSON());
        const clientesLocais = carregarClientesLocais();
        const clientesBase = clientesLocais && clientesLocais.length > 0 ? clientesLocais : clientesAPI;

        const { clientesRestantes, clientesExpurgados } = expurgarClientesExpirados(clientesBase);
        if (clientesExpurgados.length > 0) {
          clientesExpurgados.forEach((c) => sincronizarExclusaoDefinitivaSupabase(c.id));
        }
        salvarClientesLocais(clientesRestantes);

        definirDados({
          tenants: unidades.map((u) => u.toJSON()),
          clientes: clientesRestantes
        });
        setModoOffline(false);
        definirEstadoCarga({ carregando: false, erro: null });
      })
      .catch((erro) => {
        if (!cargaAtual || erro?.name === 'AbortError') return;
        const clientesLocais = carregarClientesLocais() || defaultDataset.clientes;
        const { clientesRestantes, clientesExpurgados } = expurgarClientesExpirados(clientesLocais);
        if (clientesExpurgados.length > 0) {
          clientesExpurgados.forEach((c) => sincronizarExclusaoDefinitivaSupabase(c.id));
        }
        salvarClientesLocais(clientesRestantes);

        definirDados({
          tenants: defaultDataset.tenants,
          clientes: clientesRestantes
        });
        setModoOffline(true);
        definirEstadoCarga({ carregando: false, erro: null });
      });

    return () => {
      cargaAtual = false;
      controller.abort();
    };
  }, [tentativa]);

  const sincronizarDaNuvem = async () => {
    const clientesNuvem = await carregarClientesSupabase();
    if (!Array.isArray(clientesNuvem)) {
      toast.warning('Não foi possível sincronizar os dados do Supabase agora.');
      return;
    }
    if (clientesNuvem.length === 0) {
      toast.info('Nenhum cliente encontrado na nuvem para este usuário.');
      return;
    }
    const idsNuvem = new Set(clientesNuvem.map((c) => c.id));
    const locaisExclusivos = (dadosRef.current.clientes || []).filter((c) => !idsNuvem.has(c.id) && c.isNovo);
    aplicarClientesAtualizados([...locaisExclusivos, ...clientesNuvem]);
    toast.success(`${clientesNuvem.length} cliente(s) sincronizado(s) do Supabase.`);
  };

  const handleRestaurarDadosApi = () => {
    limparClientesLocais();
    setFocusedClientId(null);
    definirTentativa((a) => a + 1);
    toast.info('Cache local limpo. Recarregando dados da API...');
  };

  const handleAddCliente = (novoClienteData) => {
    const prev = dadosRef.current;
    const id = gerarProximoIdCliente(prev.clientes);
    const tenantId = novoClienteData.tenantId;
    const tenantObj = prev.tenants.find((t) => t.id === tenantId);
    const score = Number(novoClienteData.scoreSaudeAtual ?? 80);
    const statusSaude = classificarSaudePorScore(score);

    const mesesPadrao = ['Mai/2026', 'Jun/2026', 'Jul/2026', 'Ago/2026', 'Set/2026', 'Out/2026'];
    const historicoScore = mesesPadrao.map((periodo, idx) => {
      const scorePasso = Math.max(0, Math.min(100, Math.round(score - (mesesPadrao.length - 1 - idx) * 2)));
      return { periodo, score: idx === mesesPadrao.length - 1 ? score : scorePasso };
    });

    const initialEvent = {
      id: gerarIdEvento(),
      data: new Date().toISOString(),
      tipo: 'Início de Contrato',
      categoria: 'sucesso',
      descricao: `Contrato iniciado com a unidade ${tenantObj?.nome || tenantId}. Monitoramento de saúde ativo.`,
      valor: novoClienteData.ticketMedioMensal || null
    };

    const novoCliente = {
      id,
      nome: novoClienteData.nome.trim(),
      tenantId,
      tenantNome: tenantObj?.nome || tenantId,
      unidadeNome: tenantObj?.nome || tenantId,
      segmento: novoClienteData.segmento,
      ticketMedioMensal: novoClienteData.ticketMedioMensal,
      tempoContratoMeses: Number(novoClienteData.tempoContratoMeses ?? 12),
      scoreSaudeAtual: score,
      statusSaude,
      historicoScore,
      healthSeries: historicoScore,
      eventos: [initialEvent],
      ativo: true,
      desativadoEm: null,
      excluirEm: null,
      isNovo: true
    };

    aplicarClientesAtualizados([novoCliente, ...prev.clientes]);
    sincronizarUpsertClienteSupabase(novoCliente, { sincronizarRelacionados: true });
    setFocusedClientId(novoCliente.id);
    toast.success(`Cliente ${novoCliente.nome} (${novoCliente.id}) adicionado com sucesso!`);
  };

  const handleUpdateCliente = (clienteAtualizado) => {
    const prev = dadosRef.current;
    const tenantObj = prev.tenants.find((t) => t.id === clienteAtualizado.tenantId);
    const score = Number(clienteAtualizado.scoreSaudeAtual ?? 80);
    const statusSaude = classificarSaudePorScore(score);

    let clienteSincronizar = null;
    const atualizados = prev.clientes.map((c) => {
      if (c.id !== clienteAtualizado.id) return c;
      const hist = [...(c.historicoScore || [])];
      if (hist.length > 0) {
        hist[hist.length - 1] = { ...hist[hist.length - 1], score };
      }
      const merged = {
        ...c,
        ...clienteAtualizado,
        tenantNome: tenantObj?.nome || c.tenantNome,
        unidadeNome: tenantObj?.nome || c.unidadeNome,
        scoreSaudeAtual: score,
        statusSaude,
        historicoScore: hist,
        healthSeries: hist
      };
      clienteSincronizar = merged;
      return merged;
    });

    aplicarClientesAtualizados(atualizados);
    if (clienteSincronizar) {
      sincronizarUpsertClienteSupabase(clienteSincronizar, { sincronizarHistorico: true });
    }
    toast.success(`Dados de ${clienteAtualizado.nome} atualizados com sucesso!`);
  };

  const handleDeleteCliente = (clienteId) => {
    const prev = dadosRef.current;
    const clienteAlvo = prev.clientes.find((c) => c.id === clienteId);
    if (!clienteAlvo) return;

    const desativadoEm = new Date().toISOString();
    const excluirEm = calcularDataExclusao(desativadoEm);

    const atualizados = prev.clientes.map((c) =>
      c.id === clienteId ? { ...c, ativo: false, desativadoEm, excluirEm } : c
    );

    aplicarClientesAtualizados(atualizados);
    sincronizarSoftDeleteSupabase(clienteId, desativadoEm, excluirEm);

    const ativosRestantes = atualizados.filter((c) => c.ativo !== false);
    setFocusedClientId((curr) => (curr === clienteId ? ativosRestantes[0]?.id || null : curr));

    toast.warning(`Conta ${clienteAlvo.nome} desativada. A exclusão definitiva ocorrerá automaticamente em 15 dias.`);
  };

  const handleReativarCliente = (clienteId) => {
    const prev = dadosRef.current;
    const clienteAlvo = prev.clientes.find((c) => c.id === clienteId);
    if (!clienteAlvo) return;

    const atualizados = prev.clientes.map((c) =>
      c.id === clienteId ? { ...c, ativo: true, desativadoEm: null, excluirEm: null } : c
    );

    aplicarClientesAtualizados(atualizados);
    sincronizarReativacaoSupabase(clienteId);
    setFocusedClientId(clienteId);

    toast.success(`Conta ${clienteAlvo.nome} reativada com sucesso!`);
  };

  const handleAddEvento = (clienteId, novoEvento) => {
    const prev = dadosRef.current;
    const eventoCriado = { id: gerarIdEvento(), ...novoEvento };
    const atualizados = prev.clientes.map((c) =>
      c.id === clienteId ? { ...c, eventos: [...(c.eventos || []), eventoCriado] } : c
    );
    aplicarClientesAtualizados(atualizados);
    sincronizarEventoUpsertSupabase(clienteId, eventoCriado);
    toast.success('Evento registrado na jornada do cliente!');
  };

  const handleUpdateEvento = (clienteId, eventoAtualizado) => {
    const prev = dadosRef.current;
    let alvo = null;
    const atualizados = prev.clientes.map((c) => {
      if (c.id !== clienteId) return c;
      const evts = (c.eventos || []).map((e) =>
        e.id === eventoAtualizado.id ? { ...e, ...eventoAtualizado } : e
      );
      alvo = evts.find((e) => e.id === eventoAtualizado.id) || null;
      return { ...c, eventos: evts };
    });
    aplicarClientesAtualizados(atualizados);
    if (alvo) sincronizarEventoUpsertSupabase(clienteId, alvo);
    toast.success('Evento atualizado com sucesso!');
  };

  const handleDeleteEvento = (clienteId, eventoId) => {
    const prev = dadosRef.current;
    const atualizados = prev.clientes.map((c) =>
      c.id === clienteId ? { ...c, eventos: (c.eventos || []).filter((e) => e.id !== eventoId) } : c
    );
    aplicarClientesAtualizados(atualizados);
    sincronizarEventoDeleteSupabase(eventoId);
  };

  const handleAddMesScore = (clienteId, { periodo, score }) => {
    const prev = dadosRef.current;
    const numScore = Number(score);
    const statusSaude = classificarSaudePorScore(numScore);
    let clienteSincronizar = null;

    const atualizados = prev.clientes.map((c) => {
      if (c.id !== clienteId) return c;
      const hist = [...(c.historicoScore || [])];
      const idxExistente = hist.findIndex((item) => item.periodo === periodo);
      if (idxExistente !== -1) {
        hist[idxExistente] = { ...hist[idxExistente], score: numScore };
      } else {
        hist.push({ periodo, score: numScore });
      }
      const atualizado = {
        ...c,
        historicoScore: hist,
        healthSeries: hist,
        scoreSaudeAtual: numScore,
        statusSaude
      };
      clienteSincronizar = atualizado;
      return atualizado;
    });

    aplicarClientesAtualizados(atualizados);
    if (clienteSincronizar) {
      sincronizarUpsertClienteSupabase(clienteSincronizar, { sincronizarHistorico: true });
    }
  };

  const handleUpdateMesScore = (clienteId, periodoOriginal, { periodo, score }) => {
    const prev = dadosRef.current;
    const numScore = Number(score);
    let clienteSincronizar = null;

    const atualizados = prev.clientes.map((c) => {
      if (c.id !== clienteId) return c;
      const hist = (c.historicoScore || []).map((item) =>
        item.periodo === periodoOriginal ? { periodo: periodo || item.periodo, score: numScore } : item
      );
      const ultimo = hist[hist.length - 1];
      const ultimoScore = ultimo ? ultimo.score : c.scoreSaudeAtual;
      const atualizado = {
        ...c,
        historicoScore: hist,
        healthSeries: hist,
        scoreSaudeAtual: ultimoScore,
        statusSaude: classificarSaudePorScore(ultimoScore)
      };
      clienteSincronizar = atualizado;
      return atualizado;
    });

    aplicarClientesAtualizados(atualizados);
    if (clienteSincronizar) {
      sincronizarUpsertClienteSupabase(clienteSincronizar, { sincronizarHistorico: true });
    }
  };

  const handleDeleteMesScore = (clienteId, periodo) => {
    const prev = dadosRef.current;
    let clienteSincronizar = null;

    const atualizados = prev.clientes.map((c) => {
      if (c.id !== clienteId) return c;
      const hist = (c.historicoScore || []).filter((item) => item.periodo !== periodo);
      const ultimo = hist[hist.length - 1];
      const ultimoScore = ultimo ? ultimo.score : c.scoreSaudeAtual;
      const atualizado = {
        ...c,
        historicoScore: hist,
        healthSeries: hist,
        scoreSaudeAtual: ultimoScore,
        statusSaude: classificarSaudePorScore(ultimoScore)
      };
      clienteSincronizar = atualizado;
      return atualizado;
    });

    aplicarClientesAtualizados(atualizados);
    if (clienteSincronizar) {
      sincronizarUpsertClienteSupabase(clienteSincronizar, { sincronizarHistorico: true });
    }
  };

  return {
    dadosPainel,
    estadoCarga,
    modoOffline,
    recarregar: () => definirTentativa((a) => a + 1),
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
  };
}
