# Plano de Execução das Skills de UI/UX, Motion e Ant Design

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Executar de forma ordenada, verificável e sem retrabalho todas as 22 skills de Design & UI/UX, Animações & Motion e Ant Design no projeto **Painel Vetor** (`Desafio-Primora`).

**Architecture:** O plano segue uma sequência lógica de **Diagnóstico -> Design/Hardening -> Auditoria de Motion -> Implementação/Performance de Motion -> Revisão e Regras Permanentes**. Skills de leitura/auditoria vêm antes das skills de edição para evitar adicionar animações ou estilos que depois precisem ser removidos.

**Tech Stack:** React 18, Vite 6, Ant Design 5 (`ConfigProvider` + `cssVar: true`), `motion/react` (`LazyMotion`), ECharts, Sonner, Vitest (`npm run test:ui`), ESLint (`npm run lint`).

**Spec:** Lista de 22 skills solicitadas pelo usuário em 2026-11-29 para aplicação no repositório `Desafio-Primora/Desafio-Primora`.

## Global Constraints

- Manter `npm run lint`, `npm run test:ui` e `npm run build` verdes após cada tarefa que alterar código.
- Preservar os tokens semânticos de `src/utils/themeTokens.js` (modo claro `#FDFDF7` / `#FFFFFF` e modo escuro `#101722` / `#182231`) e contraste WCAG AA.
- Respeitar `prefers-reduced-motion` (`MotionConfig reducedMotion="user"` em `src/App.jsx`).
- Não alterar fluxos de autenticação (`LoginPage` / `supabaseAuth.js`) ou dados de negócio sem necessidade explícita.

## Review Focus

- **Conflito entre CSS transitions e `motion/react`:** animar a mesma propriedade em CSS e JS causa jitter; cada componente deve ter uma única fonte de verdade para motion.
- **Overflow / corte em viewports pequenas (375x667):** qualquer nova animação, sombra ou ajuste de layout deve ser validado sem gerar scroll horizontal ou corte no topo/rodapé.
- **Cascata de estilos do Ant Design 5:** customizações devem passar por `themeTokens.js` / `ConfigProvider` antes de recorrer a overrides CSS.
- **Skills fora de escopo de plataforma (`animate-expo`):** não instalar dependências de React Native/Expo em um projeto React Web; registrar verificação de aplicabilidade e pular execução.
- **Excesso de animação em superfícies de alta frequência:** tabelas, filtros e KPIs de dados operacionais não devem ganhar motion decorativo que atrase leitura.

---

### Task 1: Roteamento e Seleção de Stack (`ask-emil` + `pick-ui-library`)

**Files:**
- Read: `src/App.jsx`, `package.json`
- Output: Decisão registrada no log da execução (sem alteração de código)

**Interfaces:**
- Produces: Ordem confirmada dos fluxos prioritários (Dashboard vs. Login vs. Modais) e confirmação das bibliotecas já adotadas (`antd`, `motion`, `sonner`, `echarts`).

- [ ] **Step 1: Executar `ask-emil` para confirmar o fluxo principal da sessão**
  - Invocar `ask-emil` descrevendo o escopo atual: "Painel executivo B2B em React + Ant Design 5 + Motion, com LoginPage, VisaoGeral, Comparativo e HistoricoClientes".
  - Expected: Recomendação objetiva do ponto de partida e próximo passo.
- [ ] **Step 2: Executar `pick-ui-library` para auditar lacunas de componentes**
  - Verificar em `package.json` se há alguma necessidade UI sem biblioteca adequada (ex.: drawers/sheets mobile, command menu, toasts, gráficos).
  - Expected: Confirmação de que `antd`, `sonner`, `motion` e `echarts` cobrem as necessidades atuais ou lista pontual de lacunas.

---

### Task 2: Tokens, Contraste e Tema Ant Design (`antd-theme-customization` + `ui-ux-pro-max`)

**Files:**
- Modify: `src/utils/themeTokens.js` (se houver ajuste de contraste)
- Modify: `src/App.jsx` (apenas se `ConfigProvider` precisar de token)
- Test: `src/__tests__/Painel.test.jsx`

**Interfaces:**
- Consumes: `THEME_TOKENS` em `src/utils/themeTokens.js`.
- Produces: Tokens light (`#FDFDF7`) e dark (`#101722`) validados para contraste WCAG AA e consistência em gráficos/modais.

- [ ] **Step 1: Executar `ui-ux-pro-max` para checar paleta, tipografia e legibilidade**
  - Revisar a combinação `#FDFDF7` (canvas) + `#FFFFFF` (surface) + `#17243B` (texto) + `#2563EB` (primária) e a escala tipográfica em `VisaoGeral`, `Comparativo` e `HistoricoClientes`.
  - Expected: Lista objetiva de eventuais ajustes de contraste, hierarquia ou espaçamento.
- [ ] **Step 2: Executar `antd-theme-customization` em `src/utils/themeTokens.js` e `src/App.jsx`**
  - Verificar `ConfigProvider` (`cssVar: true`, `hashed: false`), tokens de `Modal`, `Table`, `Input`, `Select`, `Segmented` e avisos no console (ex.: depreciação de `addonAfter` em `InputNumber`).
  - Expected: Tokens sincronizados entre CSS vars, Ant Design e ECharts.
- [ ] **Step 3: Verificar build e testes**
  - Run: `npm run lint && npm run test:ui && npm run build`
  - Expected: Exit code `0`, `14 passed` no Vitest.

---

### Task 3: Auditoria Geral e Direção Estética (`impeccable` + `frontend-design` + `taste-skill`)

**Files:**
- Modify: `src/pages/LoginPage.jsx`, `src/components/componentsCSS/LoginPage.css`
- Modify: `src/pages/VisaoGeral.jsx`, `src/pages/Comparativo.jsx`, `src/pages/HistoricoClientes.jsx` (conforme achados)
- Test: `src/__tests__/Painel.test.jsx`

**Interfaces:**
- Consumes: Tokens validados na Task 2.
- Produces: Melhorias estruturais de hierarquia visual, alinhamento, espaçamento e acabamento da `LoginPage` e das páginas principais.

- [ ] **Step 1: Executar `impeccable` nas 4 telas principais**
  - Auditar `LoginPage`, `VisaoGeral`, `Comparativo` e `HistoricoClientes` quanto a hierarquia, densidade, alinhamento e estados vazios.
  - Expected: Lista priorizada de melhorias de UI/UX.
- [ ] **Step 2: Executar `taste-skill` (`design-taste-frontend`) na `LoginPage`**
  - Avaliar o painel institucional esquerdo (`.login-brand-panel`) e o formulário direito (`.login-form-panel`) para garantir acabamento visual coeso e sem ruído.
  - Expected: Ajustes pontuais de tipografia, respiro e contraste na `LoginPage`.
- [ ] **Step 3: Executar `frontend-design` caso alguma seção precise de redesenho**
  - Aplicar apenas nos pontos identificados no Step 1 que exijam reestruturação visual.
  - Expected: Layout atualizado sem quebrar responsividade.
- [ ] **Step 4: Verificar lint, testes e build**
  - Run: `npm run lint && npm run test:ui && npm run build`
  - Expected: Exit code `0`.

---

### Task 4: Prototipação de Alternativas e Stress Test (`prototype` + `break-ui`)

**Files:**
- Read/Modify: Componentes críticos escolhidos (ex.: `src/components/UnidadeCard.jsx`, `src/components/ExecutiveKpiGrid.jsx`, `src/pages/HistoricoClientes.jsx`)
- Test: `src/__tests__/Painel.test.jsx`

**Interfaces:**
- Consumes: Componentes refinados na Task 3.
- Produces: Correções de overflow, truncamento, quebra de linha e fallback para dados extremos.

- [ ] **Step 1: Executar `prototype` (opcional/sob demanda)**
  - Se houver dúvida entre duas abordagens visuais para um componente (ex.: card de unidade ou cabeçalho de cliente), gerar variantes com seletor visual e promover a escolhida.
  - Expected: Variante vencedora aplicada e código temporário de comparação removido.
- [ ] **Step 2: Executar `break-ui` nos componentes de dados**
  - Alimentar nomes de clientes/unidades com 80+ caracteres, e-mails sem espaço, 0 itens, valores financeiros na casa dos milhões/bilhões, emojis e textos longos.
  - Expected: Correção de `text-overflow: ellipsis`, `min-width: 0`, `overflow-wrap: anywhere` onde houver quebra.
- [ ] **Step 3: Verificar lint, testes e build**
  - Run: `npm run lint && npm run test:ui && npm run build`
  - Expected: Exit code `0`.

---

### Task 5: Polimento de Micro-interações e Estética Apple (`emil-design-eng` + `apple-design`)

**Files:**
- Modify: `src/components/componentsCSS/TopBar.css`, `src/components/componentsCSS/UnidadeCard.css`, `src/components/componentsCSS/ReferenceSystem.css`
- Test: `src/__tests__/Painel.test.jsx`

**Interfaces:**
- Consumes: Estrutura final de layout das Tasks 3 e 4.
- Produces: Estados de `:hover`, `:active` (`scale`), foco acessível (`:focus-visible`), materiais translúcidos (`backdrop-filter`) e consistência espacial.

- [ ] **Step 1: Executar `emil-design-eng`**
  - Revisar estados de clique/hover em botões da `TopBar`, `SegmentedPill`, cards e popovers/modais (origem de abertura, tempo de tooltip, prevenção de hover preso em touch).
  - Expected: Transições táteis consistentes e sem atraso percebido.
- [ ] **Step 2: Executar `apple-design`**
  - Alinhar tipografia (tracking/leading), superfícies translúcidas do header/bottom-nav e feedback físico sutil.
  - Expected: Acabamento limpo e consistente entre claro e escuro.
- [ ] **Step 3: Verificar lint, testes e build**
  - Run: `npm run lint && npm run test:ui && npm run build`
  - Expected: Exit code `0`.

---

### Task 6: Auditoria & Vocabulário de Motion (`animation-vocabulary` + `find-animation-opportunities` + `improve-animations` + `remove-animations`)

**Files:**
- Read: `src/components/MotionPrimitives.jsx`, `src/components/TopBar.jsx`, `src/pages/VisaoGeral.jsx`, `src/pages/Comparativo.jsx`, `src/pages/HistoricoClientes.jsx`
- Modify: Apenas arquivos onde `remove-animations` detectar motion desnecessário

**Interfaces:**
- Produces: Inventário de animações a remover, manter ou melhorar antes de escrever novas animações.

- [ ] **Step 1: Usar `animation-vocabulary` (se necessário)**
  - Padronizar nomes dos efeitos usados no projeto (ex.: layout pill slide, crossfade de página, press feedback).
  - Expected: Terminologia clara para as tarefas seguintes.
- [ ] **Step 2: Executar `remove-animations`**
  - Identificar e remover animações em ações de teclado, tabelas/listas de alta frequência ou elementos puramente decorativos que atrapalhem fluidez.
  - Expected: Código mais leve sem motion supérfluo.
- [ ] **Step 3: Executar `find-animation-opportunities` (somente leitura)**
  - Mapear pontos que realmente se beneficiam de motion (ex.: troca de abas, feedback de estado vazio, modais).
  - Expected: Lista curta e justificada de oportunidades.
- [ ] **Step 4: Executar `improve-animations` (somente leitura)**
  - Gerar diagnóstico consolidado das animações existentes em `MotionPrimitives.jsx` e páginas.
  - Expected: Lista priorizada de ajustes de curva, duração ou propriedade.

---

### Task 7: Implementação, Coreografia, Gestos, Performance & Revisão (`animate` + `choreograph` + `gestures` + `animation-performance` + `animate-expo` + `review-animations`)

**Files:**
- Modify: `src/components/MotionPrimitives.jsx` e CSS/JSX dos alvos aprovados na Task 6
- Test: `src/__tests__/Painel.test.jsx`

**Interfaces:**
- Consumes: Plano priorizado da Task 6.
- Produces: Animações compostas (`transform`/`opacity`), interruptíveis, com 60fps e aprovadas por `review-animations`.

- [ ] **Step 1: Verificar `animate-expo`**
  - Checar se existe app React Native / Expo no workspace (`app.json` / `expo` em `package.json`).
  - Expected: Como o projeto é React Web + Vite, registrar **N/A (skip)** e não aplicar código Expo.
- [ ] **Step 2: Executar `animate` nos pontos isolados aprovados**
  - Implementar/ajustar entradas, saídas e interrupções com `transform`/`opacity` e curvas adequadas.
  - Expected: Transições rápidas e responsivas.
- [ ] **Step 3: Executar `choreograph` onde múltiplos elementos entram juntos**
  - Ajustar sequência/stagger discreto (ex.: entrada de cards KPI ou troca de abas) sem parecer lento ou mecânico.
  - Expected: Movimento coordenado e natural.
- [ ] **Step 4: Executar `gestures` (se houver drawer/sheet/swipe mobile)**
  - Garantir `touch-action` correto e acompanhamento 1:1 caso exista interação por arraste em mobile.
  - Expected: Gestos responsivos sem conflito com scroll vertical.
- [ ] **Step 5: Executar `animation-performance`**
  - Auditar que nenhuma animação anima `width`, `height`, `top`, `left` ou `box-shadow` continuamente no main thread; preferir `transform`/`opacity`.
  - Expected: Zero animações de propriedades de layout.
- [ ] **Step 6: Executar `review-animations` no diff final**
  - Revisar todas as alterações de motion contra o critério rigoroso da skill.
  - Expected: Aprovação final sem pendências.
- [ ] **Step 7: Verificar lint, testes e build**
  - Run: `npm run lint && npm run test:ui && npm run build`
  - Expected: Exit code `0`.

---

### Task 8: Consolidação de Regras (`learn-taste`)

**Files:**
- Modify: `DESIGN.md` (ou arquivo de regras do projeto, se o usuário aprovar)

**Interfaces:**
- Consumes: Todas as correções de design, tema e motion feitas ao longo da execução.
- Produces: Regras documentadas com o porquê de cada decisão para sessões futuras.

- [ ] **Step 1: Executar `learn-taste`**
  - Extrair apenas as preferências expressas pelo usuário nesta sessão (ex.: fundo `#FDFDF7`, sombras nítidas no modo claro, botão de tema discreto na `LoginPage`, botão "Sair da conta" no lugar de "Nuvem (Login)", logo Primora ampliado, fundo azul com rede conectada na `LoginPage`).
  - Expected: Regras registradas com clareza em `DESIGN.md` sem alterar código de componentes.
- [ ] **Step 2: Verificação final completa**
  - Run: `npm run lint && npm run test:ui && npm run build`
  - Expected: Tudo verde (`0` erros).
