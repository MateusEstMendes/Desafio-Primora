# Plano de Auditoria Final Pré-Entrega — Painel Vetor (`https://desafio-primora.vercel.app`)

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Executar uma auditoria final completa (código, segurança, produção, UI/UX, acessibilidade, performance, motion e QA ao vivo na Vercel) em `https://desafio-primora.vercel.app` antes da entrega/apresentação, emitindo um veredito objetivo **SHIP / DO-NOT-SHIP**.

**Architecture:** A auditoria é organizada em 5 fases sequenciais que vão do código-fonte local e build até a validação ao vivo no navegador na URL publicada, combinando os plugins **ECC** (regras, subagentes revisores, `verification-loop`, `production-audit`, `browser-qa`, `click-path-audit`), **Superpowers** (`verification-before-completion`, `systematic-debugging`, `finishing-a-development-branch`) e as **skills locais** do projeto (`antd-theme-customization`, `impeccable`, `break-ui`, `mobile-native`, `review-animations`, `animation-performance`).

**Tech Stack:** React 18, Vite 6, Ant Design 5, Motion, Recharts/ECharts, Express API, Supabase Auth, Vercel (`https://desafio-primora.vercel.app`), Vitest, ESLint, Chrome DevTools / `axe-core`.

**Spec:** Solicitação do usuário em 2026-11-29 para planejar o uso de todos os plugins e skills na auditoria final pré-entrega de `https://desafio-primora.vercel.app`.

## Global Constraints

- Não alterar regras de negócio, cálculos de métricas ou layout aprovado sem evidência de bug real.
- Qualquer correção gerada durante a auditoria deve passar por `npm run lint`, `npm run test:ui` e `npm run build` antes de prosseguir.
- Não expor segredos, chaves ou tokens no código, logs ou relatório final.
- Validar tanto o modo claro (`#FDFDF7`) quanto o modo escuro (`#101722`) e tanto desktop (`>= 1024px`) quanto mobile (`375×667` / `440×956`).
- Qualquer deploy final na `main` do `vercel-repo` exige confirmação explícita ou execução conforme fluxo aprovado.

## Review Focus

- **Roteamento SPA na Vercel (`404` ao recarregar `/comparativo` ou `/historico-clientes`):** validar diretamente na URL publicada se `vercel.json` / rewrites servem `index.html` em recarregamento direto de rota.
- **Variáveis de ambiente em produção (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_URL`):** confirmar se a `LoginPage` na Vercel autentica/cadastra corretamente no Supabase e se o fallback offline funciona sem travar a UI quando a API local não está ativa.
- **Portais de modais e overlays no mobile:** confirmar ao vivo após abrir e fechar modais (`ModalCliente`, `ModalHistoricoMeses`, `CommandPalette`) que nenhum `.ant-modal-wrap` ou overlay bloqueia toques/cliques subsequentes.
- **Erros silenciosos e falhas de rede (`silent-failure-hunter`):** verificar se falhas de rede em login, sincronização ou CRUD exibem feedback claro ao usuário via `Alert` ou `toast` (Sonner) sem deixar loading infinito.
- **Acessibilidade e Console (`axe-core`):** confirmar zero violações `critical`/`serious` e zero avisos `page-has-heading-one` ou `heading-order` na `LoginPage` e nas 3 abas autenticadas.

---

### Task 1: Verificação Técnica Base (`verification-loop` + `ai-regression-testing` + `pr-test-analyzer`)

**Files:**
- Read: `package.json`, `src/__tests__/Painel.test.jsx`, `test-metrics.js`, `test-api.js`
- Output: Relatório PASS/FAIL das 6 fases técnicas

**Interfaces:**
- Produces: Baseline verificado de lint, testes unitários/API/métricas, build de produção e cobertura de regressão.

- [ ] **Step 1: Executar `verification-loop` (6 fases)**
  - Rodar `npm run lint`, `npm run test:metrics`, `npm run test:api`, `npm run test:ui` e `npm run build` em `Desafio-Primora`.
  - Verificar busca por segredos hardcoded, `console.log` de debug e `git diff` contra `origin/main`.
  - Expected: Exit code `0` em lint, testes UI/métricas/API e build, sem segredos expostos.
- [ ] **Step 2: Executar `pr-test-analyzer` e `ai-regression-testing`**
  - Avaliar se os fluxos críticos recentes (`LoginPage` login/signup/demo, `TopBar` logout, `ModalCliente`, `ModalHistoricoMeses`, cálculo de risco proporcional) possuem testes comportamentais suficientes sem depender de banco externo.
  - Expected: Lista de eventuais lacunas de teste ou confirmação de cobertura adequada.

---

### Task 2: Auditoria de Produção, Segurança & Código (`production-audit` + `security-reviewer` + `silent-failure-hunter` + `react-reviewer` + `performance-optimizer`)

**Files:**
- Read: `vercel.json`, `index.html`, `src/App.jsx`, `src/pages/LoginPage.jsx`, `src/services/supabaseAuth.js`, `src/config/api.js`, `server/index.js`, `vite.config.js`
- Output: Lista classificada (`CRITICAL` / `HIGH` / `MEDIUM` / `LOW`) de riscos de produção

**Interfaces:**
- Consumes: Baseline da Task 1.
- Produces: Diagnóstico de produção, segurança, tratamento de falhas e performance de bundle.

- [ ] **Step 1: Executar `production-audit` (ECC)**
  - Auditar configuração da Vercel (`vercel.json` rewrites SPA, headers de segurança/CSP, `index.html`), fallbacks de `VITE_API_URL` e `VITE_SUPABASE_URL` em produção e comportamento offline.
  - Expected: Checklist completo de prontidão em produção sem pontos cegos.
- [ ] **Step 2: Disparar revisão paralela (`security-reviewer` + `silent-failure-hunter` + `react-reviewer` + `performance-optimizer`)**
  - `security-reviewer`: auditar `supabaseAuth.js`, armazenamento de sessão, CORS (`server/index.js`), sanitização CSV (`csvExport.js`) e XSS.
  - `silent-failure-hunter`: verificar blocos `catch` vazios, promessas sem tratamento e estados de erro na sincronização.
  - `react-reviewer`: verificar hooks, dependências de `useEffect`, lazy loading (`Suspense`) e boundaries de erro.
  - `performance-optimizer`: revisar chunks do build (`antd` 1 MB, `charts` 435 KB), `LazyMotion` e renders desnecessários.
  - Expected: Zero achados `CRITICAL` ou `HIGH` em aberto antes de ir para a URL publicada.

---

### Task 3: Auditoria UI/UX, Acessibilidade & Motion (`a11y-architect` + `antd-theme-customization` + `impeccable` + `break-ui` + `mobile-native` + `review-animations` + `animation-performance`)

**Files:**
- Read: `src/utils/themeTokens.js`, `src/components/MotionPrimitives.jsx`, `src/components/componentsCSS/*.css`, `DESIGN.md`
- Output: Checklist consolidado de UI, acessibilidade e motion

**Interfaces:**
- Consumes: Achados técnicos da Task 2.
- Produces: Validação de contraste, WCAG 2.2, responsividade mobile e performance de animações.

- [ ] **Step 1: Executar `a11y-architect` + `antd-theme-customization`**
  - Validar hierarquia de headings (`h1` -> `h2` -> `h3`), foco de teclado (`:focus-visible`, `skip-link`), labels/ARIA e tokens claro (`#FDFDF7`) / escuro (`#101722`) no `ConfigProvider`.
  - Expected: Conformidade WCAG 2.2 AA e zero warnings depreciados do AntD 5.
- [ ] **Step 2: Executar `impeccable` + `break-ui` + `mobile-native`**
  - Verificar limites extremos (`break-ui`), `100dvh`, `safe-area-inset-*`, toque mínimo `44px` e `@media (hover: hover)` em dispositivos touch.
  - Expected: Nenhum corte, sobreposição ou scroll horizontal indevido.
- [ ] **Step 3: Executar `review-animations` + `animation-performance`**
  - Confirmar animações apenas em propriedades compostas (`transform`/`opacity`), respeito a `prefers-reduced-motion` e ausência de conflito CSS/`motion/react`.
  - Expected: Aprovação de motion sem quedas de frame.

---

### Task 4: QA Ao Vivo na Vercel (`browser` + `browser-qa` + `click-path-audit` + `e2e-runner`)

**Files:**
- Target URL: `https://desafio-primora.vercel.app`
- Output: Relatório `browser-qa` com evidências reais de console, rede, cliques, responsividade e veredito **SHIP / DO-NOT-SHIP**

**Interfaces:**
- Consumes: Checklist das Tasks 1–3.
- Produces: Verificação real em produção na URL da Vercel.

- [ ] **Step 1: Executar `browser-qa` em `https://desafio-primora.vercel.app`**
  - Abrir `https://desafio-primora.vercel.app` via subagente `browser`.
  - Verificar: carregamento inicial da `LoginPage` (tema claro `#FDFDF7` e tema escuro, fundo azul Primora, botão discreto de tema, erro em PT-BR ao tentar login inválido, entrada via **Entrar em modo demonstração**).
  - Verificar ausência de erros JS fatais no console e ausência de violações `axe-core`.
  - Expected: Tela de login funcional, sem erros de renderização ou assets quebrados (`404`).
- [ ] **Step 2: Executar `click-path-audit` + fluxos E2E (`e2e-runner`)**
  - Testar cada caminho de clique em desktop (`1440×900`), tablet (`768×1024`) e mobile (`375×667`):
    1. Alternar entre `Visão Executiva`, `Comparativo Regional` e `Jornada de Clientes`.
    2. Filtrar por unidade regional no `ScopeSelector` e alternar `Mensal | 3 meses | 6 meses` / `Por Unidade`.
    3. Abrir `CommandPalette` (`Ctrl+K` / botão Buscar) e fechar no `X`.
    4. Abrir e fechar um modal (`+ Novo Cliente` ou `Evolução e Adição de Meses`) no mobile e confirmar que os botões abaixo continuam clicáveis.
    5. Recarregar diretamente uma rota interna (ex.: `/comparativo`) para validar rewrite SPA na Vercel.
    6. Clicar em **Sair da conta** e confirmar retorno limpo à `LoginPage`.
  - Expected: 100% dos fluxos funcionando sem travamentos ou estados inconsistentes.

---

### Task 5: Correções (se houver), Verificação Adversarial & Fechamento (`systematic-debugging` + `santa-method` + `verification-before-completion` + `agent-self-evaluation` + `finishing-a-development-branch`)

**Files:**
- Modify: Apenas arquivos com achados reais das Tasks 1–4
- Update: `DESIGN.md` (via `doc-updater` / `learn-taste`, se necessário)

**Interfaces:**
- Consumes: Relatórios das Tasks 1–4.
- Produces: Veredito final **SHIP** com evidências verificadas e scorecard de qualidade.

- [ ] **Step 1: Corrigir eventuais falhas encontradas (`systematic-debugging` + `tdd-guide`)**
  - Se as Tasks 1–4 encontrarem qualquer bug `CRITICAL` ou `HIGH`, corrigir pela causa raiz com teste de regressão, validar com `npm run lint && npm run test:ui && npm run build` e revalidar na URL após deploy.
  - Expected: Zero pendências `CRITICAL` ou `HIGH`.
- [ ] **Step 2: Gate final (`santa-method` + `verification-before-completion` + `council`)**
  - Aplicar `verification-before-completion` confirmando as saídas reais dos comandos e do `browser-qa` na Vercel.
  - Se houver decisão ambígua de entrega, acionar `council` para parecer go/no-go.
  - Expected: Veredito final **SHIP** baseado em evidências observadas.
- [ ] **Step 3: Autoavaliação e encerramento (`agent-self-evaluation` + `growth-log` + `finishing-a-development-branch`)**
  - Gerar scorecard 1–5 (`accuracy`, `completeness`, `clarity`, `actionability`, `conciseness`) e registrar aprendizados relevantes.
  - Se houve correções em código, perguntar ao usuário antes de commitar/fazer push para `origin` e `vercel-repo`.
  - Expected: Relatório executivo final pronto para entrega do projeto.
