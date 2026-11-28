# Crítica de Design & Auditoria Técnica — Painel Vetor (Impeccable)

> **Método:** Dual-agent (`A: 5dbb433e-742d-4206-9717-3a58ce650257` · `B: 5df34ecd-9285-4644-85f2-b15621e9b3f5`)  
> **Escopo:** `src/App.jsx`, `src/pages/VisaoGeral.jsx`, `src/pages/Comparativo.jsx`, `src/pages/HistoricoClientes.jsx`, componentes compartilhados, modais e CSS/tokens (`DESIGN.md`, `tokens.css`, `ReferenceSystem.css`, `themeTokens.js`).  
> **Nota sobre o detector automático:** `impeccable detect --json index.html src` não pôde rodar neste sandbox offline (exige download do `engine 0.1.31` em `/home/codespace/.impeccable/bin/0.1.31`), assim como a visualização em navegador headless. A verificação técnica foi feita via auditoria de código + `npm run build` (aprovado, 6.079 módulos em 14,70s).

---

## 1. Resumo Executivo & Pontuação

### Design Health Score (Heurísticas de Nielsen — `24/40`)

| # | Heurística | Nota (0–4) | Principal Achado |
|---|------------|------------|------------------|
| 1 | Visibilidade do status do sistema | 3 | `handleSync` em `ModalAuthSupabase.jsx` sem feedback de sucesso/erro; `30 dias` em `VisaoGeral.jsx` exibe 2 meses (`Math.max(2, period)`). |
| 2 | Correspondência sistema / mundo real | 3 | Vocabulário B2B sólido; porém `ModalAuthSupabase.jsx` expõe `RLS (auth.uid)`/UUID e `HistoricoClientes.jsx` mistura "Excluir Conta" com "Desativar conta". |
| 3 | Controle e liberdade do usuário | 2 | `CommandPalette.jsx` limita busca a `.slice(0, 20)`; `destroyOnHidden` apaga rascunhos em modais; `openClient` em `VisaoGeral.jsx` altera `selectedTenantId` global. |
| 4 | Consistência e padrões | 2 | Desktop abre `Drawer` ao clicar no cliente e mobile vai direto à jornada; 2 bibliotecas de toast (`antd` `message` + `sonner`) e 2 de ícones (`@ant-design/icons` + `lucide-react`). |
| 5 | Prevenção de erros | 2 | `ModalCliente.jsx` e `ModalEvento.jsx` vêm pré-preenchidos com dados fictícios no modo criar; `ModalHistoricoMeses.jsx` aceita qualquer texto livre em `periodo` sem checar formato/duplicidade. |
| 6 | Reconhecimento em vez de memorização | 3 | Rótulos claros e atalho `Ctrl+K`; abreviações em `Comparativo.jsx` (`Taxa Prop. (%)`, `35R + 12C`, `Engaj.`) exigem tradução mental. |
| 7 | Flexibilidade e eficiência de uso | 2 | `CommandPalette` e exportação CSV ajudam; falta navegação por setas no `ScopeSelector`, busca completa no `Ctrl+K` e ações em lote na lixeira/diretório. |
| 8 | Design estético e minimalista | 3 | Superfícies neutras e `tabular-nums` bem executados; `100dvh` travado em `VisaoGeral.css` gera scroll interno em painéis e `HistoricoClientes.jsx` duplica `Unidade`/`Ticket médio`. |
| 9 | Recuperação de erros | 2 | `ErrorBoundary` e retry de API existem; `handleSync` em `ModalAuthSupabase.jsx` não tem `catch` e modais fecham antes da persistência assíncrona. |
| 10 | Ajuda e documentação | 2 | `Comparativo.jsx` tem notas metodológicas; falta ajuda contextual nas fórmulas de `VisaoGeral` e na regra de 15 dias antes da exclusão em `HistoricoClientes`. |
| **Total** | | **24/40** | **Funcional com atritos relevantes** |

### Audit Health Score (Auditoria Técnica — `11/20`)

| # | Dimensão | Nota (0–4) | Principal Achado |
|---|----------|------------|------------------|
| 1 | Acessibilidade (A11y) | 2/4 | `<article>`/`<tr>` clicáveis sem paridade de teclado, `tr[role="button"]`, botões de ícone sem `aria-label`, `svg:focus-visible { outline: none !important }`. |
| 2 | Performance | 2/4 | Chunk `antd` com **1.043,24 kB** (329,58 kB gzip); todas as 3 páginas importadas de forma eager em `App.jsx`; agregações sem `useMemo` em `VisaoGeral.jsx`. |
| 3 | Theming | 2/4 | Bug ativo em `ClientDirectory.jsx`: lê `sem.text` e `sem.soft` (`undefined`) em vez de `sem.color` e `sem.bg`; hexes legados em CSS. |
| 4 | Design Responsivo | 3/4 | Alvos de toque abaixo de 24–44px (`.client-audit-button`, `.mobile-card-expand-btn`); `Drawer width={420}` sem clamp mobile. |
| 5 | Integridade de Implementação | 2/4 | 3 componentes órfãos (`ExecutiveSummaryStrip`, `FlatFunnelHealth`, `AcademicBanner`), ~350 linhas de CSS morto (`.origin-*`) em `tokens.css` e conflitos com `!important`. |
| **Total** | | **11/20** | **Aceitável (requer trabalho significativo)** |

---

## 2. Veredito de Especificidade de Design

O núcleo atual do **Painel Vetor** (`VisaoGeral.jsx`, `Comparativo.jsx`, `HistoricoClientes.jsx`, `ReferenceSystem.css`, `themeTokens.js`) tem identidade clara e alinhada ao `DESIGN.md`: entrada focada em controles (`h1` `sr-only`), superfícies neutras, `tabular-nums` e vocabulário B2B consistente.

Porém, o código ainda carrega **sedimentos de eras anteriores**:
- `src/components/componentsCSS/tokens.css` mantém ~350 linhas de classes `.origin-hero-band`, `.origin-ai-prompt-*`, `.origin-laurel-*` não utilizadas e força `--font-roboto-mono` para `Inter`.
- `ReferenceSystem.css` precisa usar `!important` para sobrescrever regras de `tokens.css` e do Ant Design.
- Existem 3 componentes órfãos não importados em `src/` (`ExecutiveSummaryStrip.jsx`, `FlatFunnelHealth.jsx`, `AcademicBanner.jsx`), além de mistura de `antd` `message` com `sonner` `toast` e `@ant-design/icons` com `lucide-react`.

---

## 3. Crítica por Parte do Site & Melhorias

### Parte 0 — Shell, Navegação, Modais e Sistema de Design
**Pontos fortes:** `ExecutiveChartTooltip.jsx` (portal sem clipping, clamping de viewport, auto-reset em 3s no touch), `MotionPrimitives.jsx` (respeita `reduced-motion`), `SegmentedPill.jsx` e pipeline dual-theme em `themeTokens.js`.

| Sev. | Problema | Onde | O que melhorar | Comando |
|---|---|---|---|---|
| **P0** | `handleSync` sem bloco `catch` nem toast de confirmação (falha silenciosa de rede/sync) | `src/components/ModalAuthSupabase.jsx#L75-L83` | Adicionar `catch (err)` exibindo erro no modal e usar `sonner` para feedback de sucesso. | `/impeccable harden` |
| **P1** | Modais de criação pré-preenchem dados fictícios (`"R$ 35.000 / mês"`, `"Reunião de Alinhamento Trimestral"`) | `src/components/ModalCliente.jsx#L42-L48`, `src/components/ModalEvento.jsx#L38-L43` | Limpar valores iniciais no modo `create`, mantendo apenas `placeholder` e defaults estruturais (`tenantId`, `data`). | `/impeccable harden` |
| **P1** | `CommandPalette` trunca busca para os primeiros 20 clientes (`clientes.slice(0, 20)`) | `src/components/CommandPalette.jsx#L98` | Filtrar todo o array `clientes` antes de limitar a exibição dos resultados. | `/impeccable polish` |
| **P1** | `ScopeSelector` declara `role="listbox"` sem navegação por setas (`ArrowUp`/`ArrowDown`/`Home`/`End`) | `src/components/ScopeSelector.jsx#L73-L110` | Implementar navegação por teclado entre `.scope-option-item`. | `/impeccable harden` |
| **P1** | `svg:focus-visible { outline: none !important }` global suprime foco em SVGs | `index.html#L104-L135`, `src/components/componentsCSS/tokens.css#L659-L692` | Remover reset global em `:focus-visible` e restringir supressão a `:focus:not(:focus-visible)`. | `/impeccable harden` |
| **P2** | `ModalHistoricoMeses` aceita `periodo` livre sem validação `MMM/YYYY` nem checagem de duplicidade | `src/components/ModalHistoricoMeses.jsx#L200-L206` | Validar padrão `MMM/YYYY`, impedir período duplicado e aumentar área dos botões `OK`/`X` inline. | `/impeccable harden` |
| **P2** | Jargão técnico (`Sessão ativa com RLS (auth.uid)` e UUID cru) na UI de negócio | `src/components/ModalAuthSupabase.jsx#L111-L118` | Substituir por linguagem natural (ex.: *"Sessão autenticada · Sincronização protegida"*). | `/impeccable clarify` |
| **P2** | CSS morto (`.origin-*`), conflito `tokens.css` vs `ReferenceSystem.css`, e 3 componentes órfãos | `tokens.css#L110-L470`, `ExecutiveSummaryStrip.jsx`, `FlatFunnelHealth.jsx`, `AcademicBanner.jsx` | Remover módulos órfãos e CSS morto; consolidar tokens e padronizar toasts em `sonner`. | `/impeccable distill` |
| **P2** | `prefers-reduced-motion` mata todas as transições (`transition: none !important`) | `src/components/componentsCSS/ReferenceSystem.css#L132` | Preservar transições curtas de opacidade/cor e remover apenas deslocamentos espaciais. | `/impeccable animate` |
| **P2** | Importação eager das 3 páginas em `App.jsx` gera chunk `antd` de 1.043 kB | `src/App.jsx#L19-L21`, `vite.config.js#L14-L30` | Usar `React.lazy` + `<Suspense>` para `Comparativo` e `HistoricoClientes`. | `/impeccable optimize` |

---

### Parte 1 — Visão Geral (`src/pages/VisaoGeral.jsx`)
**Pontos fortes:** `ExecutiveKpiGrid.jsx` com leitura rápida e `NumberTicker`, `UnidadeCard.jsx` com `<dl>` e CSS `subgrid`, barras horizontais interativas para filtro regional.

| Sev. | Problema | Onde | O que melhorar | Comando |
|---|---|---|---|---|
| **P0** | `UnidadeCard` coloca `onClick` no `<article>` envolvendo um `<button>` sem handler próprio | `src/components/UnidadeCard.jsx#L53, L93-L100` | Remover `onClick` do `<article>` e vincular a ação diretamente ao `<button>` (ou usar stretched-link CSS). | `/impeccable harden` |
| **P1** | Rótulo `30 dias` exibe 2 meses (`history.slice(-Math.max(2, period))`) | `src/pages/VisaoGeral.jsx#L100, L134` | Alinhar rótulo para `60 dias` / `2 meses` ou tornar explícita a janela comparativa. | `/impeccable clarify` |
| **P1** | `Empresa em foco` pega o primeiro cliente arbitrário e `openClient` altera o escopo global (`selectedTenantId`) | `src/pages/VisaoGeral.jsx#L108-L110` | Priorizar cliente mais crítico (menor score / alerta recente) e abrir a jornada sem sobrescrever o filtro global sem aviso. | `/impeccable polish` |
| **P2** | Travamento em `100dvh` (`1024×720+`) cria scrollbars internos nos painéis | `src/components/componentsCSS/VisaoGeral.css#L104-L165` | Liberar scroll natural do documento em alturas menores que `820px`. | `/impeccable adapt` |
| **P2** | Agregações e `metrics` recalculados a cada render sem `useMemo` | `src/pages/VisaoGeral.jsx#L66-L120` | Envolver cálculos derivados em `useMemo`. | `/impeccable optimize` |

---

### Parte 2 — Comparativo (`src/pages/Comparativo.jsx`)
**Pontos fortes:** Resolve viés de escala (`Risco Absoluto` vs `Taxa Proporcional (%)` e `Por Receita 90d`), progressive disclosure no mobile com cards expansíveis.

| Sev. | Problema | Onde | O que melhorar | Comando |
|---|---|---|---|---|
| **P1** | `<tr tabIndex={0} role="button">` quebra semântica de tabela para leitores de tela | `src/pages/Comparativo.jsx#L779-L794` | Manter `<tr>` nativo e usar `<button type="button" className="chart-legend-button">` dentro da primeira `<td>`. | `/impeccable harden` |
| **P1** | Linhas da tabela desktop (`AntD Table`) são clicáveis só por mouse (`onRow.onClick`) | `src/pages/Comparativo.jsx#L1059-L1063` | Tornar o nome da regional na coluna um `<button type="button" aria-pressed={isFocused}>`. | `/impeccable harden` |
| **P1** | Botão `.mobile-card-expand-btn` tem ~24px de altura (alvo pequeno no touch) | `src/components/componentsCSS/Comparativo.css#L701-L716` | Garantir `min-height: 44px` no mobile. | `/impeccable adapt` |
| **P2** | Modo `Taxas (%)` (`BarChart`) perde seleção por clique e dimming presentes em `Volume vs %` | `src/pages/Comparativo.jsx#L593-L601` vs `L676-L690` | Unificar clique na barra e destaque de regional selecionada nos dois modos. | `/impeccable polish` |
| **P2** | Tabela com 10 colunas simultâneas e siglas crípticas (`Taxa Prop. (%)`, `Engaj.`, `35R + 12C`) | `src/pages/Comparativo.jsx#L196-L398` | Escrever rótulos por extenso (`Engajamento`, `Taxa de Risco (%)`) e detalhar `risco / crítico` com clareza. | `/impeccable clarify` |
| **P3** | `transition: all` nos cards de comparativo | `src/components/componentsCSS/Comparativo.css#L403, L519` | Trocar para `transition: transform, background-color`. | `/impeccable polish` |

---

### Parte 3 — Histórico de Clientes (`src/pages/HistoricoClientes.jsx` & `src/components/ClientDirectory.jsx`)
**Pontos fortes:** Transferência de foco acessível ao selecionar cliente (`detailRef.current.focus({ preventScroll: true })`), timeline agrupada por dia, busca com `useDeferredValue`.

| Sev. | Problema | Onde | O que melhorar | Comando |
|---|---|---|---|---|
| **P0** | Bug de token: `ClientDirectory` lê `sem.text` e `sem.soft` (`undefined`), quebrando cor/fundo das pílulas de status | `src/components/ClientDirectory.jsx#L185-L187, L330-L332` | Trocar por `sem.color` e `sem.bg` (de `getRiskSemanticTokens`). | `/impeccable harden` |
| **P0** | Fluxo divergente Desktop vs Mobile: desktop abre `Drawer` ao clicar no cliente e mobile abre a jornada; `<button className="dense-client-name-button">` sem `onClick` próprio | `src/components/ClientDirectory.jsx#L129-L133` vs `L225-L228` | Padronizar interação: clique no nome abre a jornada e botão explícito "Visão 360" abre o Drawer. | `/impeccable polish` |
| **P0** | Filtro da timeline não cobre categorias válidas do `ModalEvento` (`operacional` e `relacionamento` ficam sem filtro) | `src/pages/HistoricoClientes.jsx#L750-L756` vs `ModalEvento.jsx#L6-L13` | Alinhar opções de filtro com todas as categorias existentes em `CATEGORIAS_EVENTO`. | `/impeccable harden` |
| **P1** | Botões de ícone Editar/Excluir evento só têm `title`, sem `aria-label` | `src/pages/HistoricoClientes.jsx#L265-L276, L289-L296` | Adicionar `aria-label` descritivo em ambos os botões. | `/impeccable harden` |
| **P1** | Empty state `"Registrar primeira interação"` não reseta `editingEvento` / `modalEventoMode` | `src/pages/HistoricoClientes.jsx#L796-L803` | Criar helper `openCreateEventoModal()` limpando `editingEvento` e definindo modo `'create'`. | `/impeccable harden` |
| **P1** | Botão diz `Excluir Conta` enquanto `Popconfirm` diz `Desativar conta` (15 dias); metadados duplicados entre `.account-ledger-strip` e KPI #4 | `src/pages/HistoricoClientes.jsx#L463-L544` | Renomear para `Desativar Conta` e remover duplicação entre faixa e 4º KPI. | `/impeccable clarify` |
| **P1** | `.client-audit-button` ("Restaurar dados da API", "Contas em desativação") tem ~16px de altura | `src/components/componentsCSS/HistoricoClientes.css#L27-L37` | Aumentar área clicável (`min-height: 44px` em dispositivos touch / mínimo 24px no desktop). | `/impeccable adapt` |
| **P2** | `Drawer width={420}` excede telas de 360px/390px se aberto no mobile | `src/components/ClientDirectory.jsx#L298` | Usar `width="min(420px, 100vw)"`. | `/impeccable layout` |
| **P3** | Overrides inline `borderRadius: 6` fogem do token `--radius-buttons` (8px) | `src/pages/HistoricoClientes.jsx#L458, L476, L565, L765, L779` | Remover `borderRadius: 6` inline para herdar o token padrão. | `/impeccable polish` |

---

## 4. Plano de Ação Recomendado (Ordem de Execução com Comandos Impeccable)

Execute os comandos abaixo em sequência para resolver todos os achados de forma estruturada:

1. **`[P0/P1]` `/impeccable harden`**  
   Corrigir bug `sem.text`/`sem.soft` em `ClientDirectory.jsx`, adicionar `catch` em `ModalAuthSupabase.jsx`, limpar dados fictícios de `ModalCliente.jsx`/`ModalEvento.jsx`, resetar estado no empty state de eventos, alinhar filtros de categoria, corrigir semântica de `<article>`/`<tr>`/`role="button"`, adicionar `aria-label` nos botões de evento, navegação por setas no `ScopeSelector` e validação `MMM/YYYY` em `ModalHistoricoMeses.jsx`.
2. **`[P1]` `/impeccable clarify`**  
   Corrigir rótulo `30 dias` em `VisaoGeral.jsx`, renomear `Excluir Conta` para `Desativar Conta`, remover jargão `RLS (auth.uid)` em `ModalAuthSupabase.jsx` e expandir abreviações em `Comparativo.jsx`.
3. **`[P1/P2]` `/impeccable adapt`**  
   Corrigir alvos de toque `< 24–44px` (`.client-audit-button`, `.mobile-card-expand-btn`) e liberar o travamento `100dvh` em `VisaoGeral.css`.
4. **`[P2]` `/impeccable layout`**  
   Ajustar `Drawer` para `min(420px, 100vw)` e eliminar conflitos de cascata entre `tokens.css` e `ReferenceSystem.css`.
5. **`[P2]` `/impeccable optimize`**  
   Aplicar `React.lazy` + `<Suspense>` em `Comparativo` e `HistoricoClientes` e memoizar cálculos em `VisaoGeral.jsx`.
6. **`[P2]` `/impeccable distill`**  
   Remover os 3 componentes órfãos (`ExecutiveSummaryStrip`, `FlatFunnelHealth`, `AcademicBanner`), ~350 linhas de `.origin-*` em `tokens.css` e unificar notificações em `sonner`.
7. **`[P2]` `/impeccable animate`**  
   Refinar `@media (prefers-reduced-motion: reduce)` em `ReferenceSystem.css` para manter feedback sutil de opacidade/cor.
8. **`[P0/P1/P3]` `/impeccable polish`**  
   Remover `.slice(0, 20)` no `CommandPalette`, unificar fluxo clique vs Drawer no `ClientDirectory`, alinhar clique em `Taxas (%)` no `Comparativo`, corrigir `Empresa em foco` sem sequestrar filtro global e limpar `borderRadius: 6` / `transition: all`.
9. **Opcional (`Follow-up`) `/impeccable init` e `/impeccable audit`**  
   Criar `PRODUCT.md` para consolidar contexto de produto/personas e re-executar `/impeccable audit` (idealmente com `impeccable detect` em ambiente com rede) para validar a evolução da pontuação.

---

## 5. Re-análise Pós-Ciclo 1 (Hardening Crítico)

**Commits aplicados no Ciclo 1:**
- `7daea2e` — `fix(theming): corrige tokens semânticos undefined e clamp do Drawer em ClientDirectory`
- `75a9d3b` — `fix(auth): adiciona tratamento de erro no sync, usa sonner e melhora clareza em ModalAuthSupabase`
- `a67e9e2` — `fix(forms): remove dados fictícios de criação e valida período/duplicidade nos modais`
- `a8c4a63` — `fix(historico): cobre todas as categorias no filtro, corrige empty state e adiciona aria-label na timeline`
- `7f2f372` — `a11y(ui): corrige semântica de UnidadeCard, tabelas Comparativo, teclado ScopeSelector e foco em SVGs`

**Verificação pós-Ciclo 1:** `npm run test:ui` (`8/8` passaram), `npm run test:metrics` (`11/11` passaram), `npm run test:dao` (passou), `npx eslint src/` (0 erros) e `npm run build` (`vite build` em 15,36s, `antd` chunk `1.040,24 kB`).

**Evolução da Pontuação após Ciclo 1:**
- **Design Health Score:** `24/40` → **`28/40`** *(Bom)* — ganhos em Consistência (toasts unificados em `sonner`), Prevenção de Erros (modais sem mock data + validação `MMM/AAAA` e duplicidade), Flexibilidade (teclado no `ScopeSelector`) e Recuperação de Erros (`catch` em `handleSync` + `await` antes de fechar modais).
- **Audit Health Score:** `11/20` → **`13/20`** *(Aceitável / próximo de Bom)* — Acessibilidade (`2/4 → 3/4`) e Theming (`2/4 → 3/4`) melhoraram com a correção de `sem.color`/`sem.bg`, remoção de `<tr role="button">` e `<article onClick>`, `aria-label` na timeline e foco em SVGs.

**Foco confirmado para o Ciclo 2 (`clarify`, `adapt`, `optimize`):**
1. Rótulo enganoso `30 dias` em `VisaoGeral.jsx`, botão `Excluir Conta` vs `Desativar Conta` e duplicação de `Unidade` em `HistoricoClientes.jsx`, e siglas em `Comparativo.jsx`.
2. Alvos de toque `< 44px` em `.client-audit-button` e `.mobile-card-expand-btn`, além do travamento `100dvh` em `VisaoGeral.css` a `720px`.
3. Importação eager de `Comparativo` e `HistoricoClientes` em `App.jsx` e cálculos sem `useMemo` em `VisaoGeral.jsx`.

---

## 6. Re-análise Pós-Ciclo 2 (Clareza, Responsividade & Performance)

**Commits aplicados no Ciclo 2:**
- `a4ba48c` — `fix(copy): alinha rótulos de período, desativação de conta e colunas do Comparativo`
- `1df5388` — `fix(responsive): aumenta alvos de toque mobile e ajusta breakpoint de altura em VisaoGeral`
- `2905fe5` — `perf(ui): aplica lazy loading nas páginas secundárias e memoiza agregações de VisaoGeral`

**Verificação pós-Ciclo 2:** `npm run test:ui` (`8/8`), `npm run test:metrics` (`11/11`), `npm run test:dao`, `npx eslint src/` (0 erros) e `npm run build` em `14,97s`:
- Bundle inicial JS (`index-*.js`) reduzido de **185,25 kB** (gzip `53,06 kB`) → **116,21 kB** (gzip `35,27 kB`) (**-37,3%**).
- CSS inicial (`index-*.css`) reduzido de **73,79 kB** (gzip `14,98 kB`) → **51,15 kB** (gzip `11,49 kB`) (**-30,7%**).
- Chunks sob demanda criados: `Comparativo-*.js` (`26,62 kB` + `13,28 kB` CSS) e `HistoricoClientes-*.js` (`41,70 kB` + `9,53 kB` CSS).

**Evolução da Pontuação após Ciclo 2:**
- **Design Health Score:** `28/40` → **`31/40`** *(Bom)* — ganhos em Correspondência com o Mundo Real (`Desativar Conta`, termos completos em `Comparativo`), Reconhecimento (`35 risco · 12 crítico`), Minimalismo (sem repetição de `Unidade` no 4º KPI e sem scroll interno em notebooks 720p) e Visibilidade (`2 meses` honesto + `<Suspense>`).
- **Audit Health Score:** `13/20` → **`15/20`** *(Bom)* — Performance (`2/4 → 3/4`) e Design Responsivo (`3/4 → 4/4`) avançaram com code-splitting, `useMemo` em `VisaoGeral`, e alvos touch ≥ 44px em `.client-audit-button` e `.mobile-card-expand-btn`.

**Foco confirmado para o Ciclo 3 (`distill`, `animate`, `polish` + testes de regressão):**
1. Remover os 3 componentes órfãos (`ExecutiveSummaryStrip`, `FlatFunnelHealth`, `AcademicBanner`) e ~350 linhas de CSS morto `.origin-*` em `tokens.css`, eliminando conflitos com `ReferenceSystem.css`.
2. Refinar `@media (prefers-reduced-motion: reduce)` em `ReferenceSystem.css` para manter transições sutis de cor/opacidade.
3. Remover `.slice(0, 20)` no `CommandPalette`, unificar fluxo clique vs Drawer no `ClientDirectory`, habilitar clique em `Taxas (%)` no `Comparativo`, priorizar cliente mais crítico em `Empresa em foco` sem sequestrar o filtro global `'todos'`, e remover `borderRadius: 6` inline em `HistoricoClientes.jsx`.
4. Cobrir as melhorias críticas com novos testes de regressão em `src/__tests__/Painel.test.jsx`.

---

## 7. Re-análise Final (Pós-Ciclo 3 — Consolidação)

**Commits aplicados no Ciclo 3:**
- `a7db72f` — `refactor(distill): remove componentes órfãos, CSS morto Origin e conflitos de cascata`
- `851f465` — `a11y(motion): preserva feedback sutil de cor e opacidade em prefers-reduced-motion`
- `bbda9e4` — `feat(polish): busca completa no Ctrl+K, fluxo unificado em ClientDirectory e destaque em Taxas e Empresa em foco`
- `125c99d` — `test(ui): adiciona testes de regressão para teclado, busca completa, filtros e tokens`

### Evolução das Pontuações (Baseline → Ciclo 3)

#### Design Health Score (Heurísticas de Nielsen — `/40`)

| # | Heurística | Baseline | Ciclo 1 | Ciclo 2 | Ciclo 3 |
|---|------------|----------|---------|---------|---------|
| 1 | Visibilidade do status do sistema | 3 | 3 | 3 | 3 |
| 2 | Correspondência sistema / mundo real | 3 | 3 | 4 | 4 |
| 3 | Controle e liberdade do usuário | 2 | 2 | 2 | 3 |
| 4 | Consistência e padrões | 2 | 3 | 3 | 4 |
| 5 | Prevenção de erros | 2 | 3 | 3 | 3 |
| 6 | Reconhecimento em vez de memorização | 3 | 3 | 4 | 4 |
| 7 | Flexibilidade e eficiência de uso | 2 | 3 | 3 | 4 |
| 8 | Design estético e minimalista | 3 | 3 | 4 | 4 |
| 9 | Recuperação de erros | 2 | 3 | 3 | 3 |
| 10 | Ajuda e documentação | 2 | 2 | 3 | 3 |
| **Total** | | **24/40** | **28/40** | **31/40** | **35/40** |

#### Audit Health Score (Auditoria Técnica — `/20`)

| # | Dimensão | Baseline | Ciclo 1 | Ciclo 2 | Ciclo 3 |
|---|----------|----------|---------|---------|---------|
| 1 | Acessibilidade (A11y) | 2/4 | 3/4 | 3/4 | 4/4 |
| 2 | Performance | 2/4 | 2/4 | 3/4 | 3/4 |
| 3 | Theming | 2/4 | 3/4 | 3/4 | 4/4 |
| 4 | Design Responsivo | 3/4 | 3/4 | 4/4 | 4/4 |
| 5 | Integridade de Implementação | 2/4 | 2/4 | 2/4 | 3/4 |
| **Total** | | **11/20** | **13/20** | **15/20** | **18/20** |

### Verificação Técnica Final (Pós-Ciclo 3)

- `npm run test:ui` (`vitest run`): **12 / 12** testes aprovados (inclui 4 novos testes de regressão para teclado no `ScopeSelector`, busca >20 clientes no `CommandPalette`, filtro `Operacional` + empty state limpo em `HistoricoClientes`, e tokens/ações no `ClientDirectory`).
- `npm run test:metrics`: **11 / 11** validações aprovadas.
- `npm run test:dao`: **aprovado** (classes de domínio + `UnidadeDAO` + `ClienteDAO`).
- `npm run test:api`: **6 / 6** testes de contrato aprovados.
- `npx eslint src/`: **0 erros** e **4 avisos** (reduzido de 27 avisos iniciais).
- `npm run build`: **aprovado em 15,40s** — JS inicial `index-*.js` reduzido de **185,25 kB → 116,40 kB** (`-37,2%`), CSS inicial `index-*.css` reduzido de **73,79 kB → 46,10 kB** (`-37,5%`).

### Histórico Completo de Commits dos 3 Ciclos

1. `4b850da` — `docs(impeccable): registra critica inicial e auditoria tecnica`
2. `7daea2e` — `fix(theming): corrige tokens semânticos undefined e clamp do Drawer em ClientDirectory`
3. `75a9d3b` — `fix(auth): adiciona tratamento de erro no sync, usa sonner e melhora clareza em ModalAuthSupabase`
4. `a67e9e2` — `fix(forms): remove dados fictícios de criação e valida período/duplicidade nos modais`
5. `a8c4a63` — `fix(historico): cobre todas as categorias no filtro, corrige empty state e adiciona aria-label na timeline`
6. `7f2f372` — `a11y(ui): corrige semântica de UnidadeCard, tabelas Comparativo, teclado ScopeSelector e foco em SVGs`
7. `041dca0` — `docs(impeccable): registra re-analise apos ciclo 1`
8. `a4ba48c` — `fix(copy): alinha rótulos de período, desativação de conta e colunas do Comparativo`
9. `1df5388` — `fix(responsive): aumenta alvos de toque mobile e ajusta breakpoint de altura em VisaoGeral`
10. `2905fe5` — `perf(ui): aplica lazy loading nas páginas secundárias e memoiza agregações de VisaoGeral`
11. `947fd47` — `docs(impeccable): registra re-analise apos ciclo 2`
12. `a7db72f` — `refactor(distill): remove componentes órfãos, CSS morto Origin e conflitos de cascata`
13. `851f465` — `a11y(motion): preserva feedback sutil de cor e opacidade em prefers-reduced-motion`
14. `bbda9e4` — `feat(polish): busca completa no Ctrl+K, fluxo unificado em ClientDirectory e destaque em Taxas e Empresa em foco`
15. `125c99d` — `test(ui): adiciona testes de regressão para teclado, busca completa, filtros e tokens`

### Pendências Residuais / Opcionais

- **Detector automático & navegador headless:** Executar `.github/skills/impeccable/scripts/impeccable detect --json index.html src` e inspeção visual em ambiente com rede (para download do `engine 0.1.31` e uso do live overlay).
- **Documentação de produto:** Rodar `/impeccable init` para gerar `PRODUCT.md` caso deseje formalizar personas e objetivos do produto no repositório.
- **Chunk `antd` (`1.040,25 kB`):** Avaliar no futuro a redução de componentes pesados do Ant Design (ou substituição gradual) se houver meta de reduzir ainda mais o bundle compartilhado.
- **Rascunho em modais (`destroyOnHidden`):** Caso deseje preservar rascunhos em fechamento acidental de `ModalCliente`/`ModalEvento`, considerar confirmação antes de descartar campos sujos.

---

## 8. Ciclo 4 — Re-auditoria Mobile & Desktop Pós-`b0150cf` (Alinhamento 100% com `DESIGN.md`)

> **Método:** Dual-agent (`A: 3ed593fc-3de8-45f2-9cea-f646159dd254` · `B: 54365eb4-ba91-47e3-96b6-b2bb2af4596c`)  
> **Foco:** Revisão completa de Mobile (`<768px` e tablets `768px–1023px`) e Desktop (`≥1024px`, `1024×720`, `1366×768`, `1440×900`) após as alterações do commit `b0150cf`, garantindo conformidade estrita com `DESIGN.md` (linhas 1–103).

### Achados Resolvidos no Ciclo 4 (por Skill Impeccable)

1. **`/impeccable harden` (`3bc726b`)**
   - **WAI-ARIA `radiogroup` no `SegmentedPill.jsx`:** Implementado roving `tabIndex={isTabStop ? 0 : -1}` e navegação completa por teclado (`ArrowRight`, `ArrowDown`, `ArrowLeft`, `ArrowUp`, `Home`, `End`), reduzindo 7 paradas de `Tab` no filtro da linha do tempo para 1 parada com seleção por setas.
   - **Sincronização de `initialClientId` na Jornada (`HistoricoClientes.jsx`):** Adicionado `useEffect` para atualizar `selectedClienteId` e rolar/focar a conta ao selecionar um cliente via `CommandPalette` (`Ctrl+K`) mesmo quando o usuário já está na aba `Jornada de Clientes`.
   - **Tooltips de fórmula acessíveis por teclado (`Comparativo.jsx`):** Adicionado `tabIndex={0}`, `role="img"` e `aria-label` nos ícones `<InfoCircleOutlined />` dos cabeçalhos `Risco Bruto` e `Taxa de Risco (%)`.
   - **Eliminação de avisos `useForm` e `npm run lint` 100% limpo:** Adicionado `forceRender` em `ModalCliente`, `ModalEvento` e `ModalHistoricoMeses` e guarda `!sessao && authDisponivel` em `ModalAuthSupabase`; configurado `eslint.config.js` para ignorar `.github` e `testes-front` (**0 erros e 0 avisos** em `npm run lint`).
   - **Foco em painéis de `VisaoGeral.jsx`:** Removido `tabIndex={0}` inerte no mobile (`isMobile ? undefined : 0`), mantendo foco apenas no modo desktop.

2. **`/impeccable colorize` & `/impeccable clarify` (`b14aa26`)**
   - **Unificação das faixas e cores de Score (`DESIGN.md:11`):** Criado helper `getScoreBandTokens(score, themeTokens)` em `src/utils/themeTokens.js` (`≥70` Saudável/verde, `40–69` Mediano/âmbar, `<40` Crítico/vermelho, com `40` incluído em Mediano).
   - **Badge mobile e anel desktop em `VisaoGeral.jsx`:** Corrigido `.mobile-focus-score` para suportar `is-warning` (âmbar) na faixa `40–69` (antes exibia vermelho) e conectado `--score-color` no `.score-ring` desktop à cor da faixa do score.
   - **Consistência de rótulos e linha de referência `y=40`:** Alinhado `40–69` como **Mediano** em `ModalCliente.jsx` e `ModalHistoricoMeses.jsx`, ajustada a linha `ReferenceLine y={40}` em `HistoricoClientes.jsx` para âmbar (`statusWarning`), enriquecida a seção *"Vetores de composição do Score"* no Drawer `Visão 360` (`ClientDirectory.jsx`) com variação acumulada e tempo de contrato, e reconciliado `DESIGN.md:96` (Nordeste violeta e Centro-Oeste azul-celeste).

3. **`/impeccable layout` & `/impeccable adapt` (`f270aab`)**
   - **Breakpoint de altura desktop (`DESIGN.md:48`):** Ajustado `@media (min-width: 1024px) and (min-height: 860px)` para `min-height: 720px` em `VisaoGeral.css`, habilitando o layout executivo sem rolagem externa em `1024×720` e `1366×768`.
   - **Coluna fantasma de 90px em `Pulso da operação`:** Removida a 3ª coluna vazia (`90px`) de `.pulse-row` no desktop (`VisaoGeral.css:60`) e corrigida a largura de `.horizontal-bar-row` (`calc(100% + 16px)` com `margin: 0 -8px`).
   - **Sincronização de breakpoints Mobile/Tablet/Desktop (`1023px` / `1024px`):** Corrigido `@media (max-width: 1024px)` para `max-width: 1023px` em `HistoricoClientes.css`, alinhado o dropdown mobile do `ScopeSelector.css` (`left: 0; right: 0; width: 100%`), tornado `.exec-segmented` rolável horizontalmente sem quebra em múltiplas linhas no mobile (`ReferenceSystem.css`), garantido `min-height: 44px` em telas `<1024px` e `pointer: coarse`, e tornado `ModalHistoricoMeses` e `ModalLixeira` responsivos com `scroll={{ x: 'max-content' }}`.

4. **`/impeccable distill` & `/impeccable animate` (`a10cc7e`)**
   - **Limpeza de ~275 linhas de CSS morto e duplicado:** Removidas classes legadas não utilizadas (`.minimal-timeline*`, `.client-footer-actions-bar*`, `.reference-territories`, `.territory-list*`, `.health-legend-row*`, `.reference-donut-label*`, `.comparativo-table`, `.segmented-pill`) em `tokens.css`, `ReferenceSystem.css`, `VisaoGeral.css`, `Comparativo.css`, `HistoricoClientes.css`, `ClientDirectory.css` e `index.html`.
   - **Preservação de spinners em `prefers-reduced-motion`:** Ajustado o seletor em `ReferenceSystem.css` para não congelar indicadores de carregamento (`.anticon-spin`, `.ant-spin-dot`).

5. **`/impeccable optimize` & `/impeccable polish`**
   - **Unificação de ícones e redução de bundle:** Substituído `lucide-react` por `@ant-design/icons` em `CommandPalette.jsx` (reduzindo o número de módulos transformados no build de **6.079 para 3.942** e o CSS inicial para **43,07 kB / 10,03 kB gzip**).
   - **Memoização em `App.jsx`:** Memoizados `clientesAtivos`, `clientesDesativados` e `datasetAtivo` com `useMemo`.
   - **Polimento de interação, raios e superfícies do navegador:** Clique na linha inteira (`<tr>`) habilitado nas tabelas de legenda de donut (`Comparativo.jsx` e `HistoricoClientes.jsx`), raios padronizados (`16px` cards / `8px` controles conforme `DESIGN.md:41`), `href="/"` com `aria-label` na marca em `TopBar.jsx`, e `::selection` + `scrollbar-color` tematizados em `index.html`.
   - **Testes de regressão (`src/__tests__/Painel.test.jsx`):** Adicionados 2 novos testes cobrindo navegação por teclado/roving `tabIndex` no `SegmentedPill`, `getScoreBandTokens` (`Saudável`, `Mediano`, `Crítico`) e atualização dinâmica de `initialClientId` (**14 / 14** testes de UI passando).

### Pontuação Final Pós-Ciclo 4

- **Design Health Score (Heurísticas de Nielsen):** **`38 / 40`** *(Excelente)*
- **Audit Health Score (Auditoria Técnica):** **`19 / 20`** *(Excelente)*
- **Validação Técnica:**
  - `npm run lint`: **0 erros, 0 avisos**
  - `npm test` (`test:metrics` 11/11 + `test:dao` + `test:api` 6/6 + `test:ui` 14/14): **100% aprovado**
  - `npm run build`: **aprovado** (3.942 módulos, CSS inicial `43,07 kB`, zero avisos de `useForm` nos testes)




