# Pesquisa sobre os gráficos do Painel Vetor

28 de novembro de 2026

## Recomendação

**Manter React e Recharts e mudar primeiro o desenho dos gráficos.** O maior ganho potencial está no Comparativo Regional. Hoje, o gráfico composto coloca volume e taxa na mesma área com dois eixos e escalas independentes. Em duas colunas alinhadas por regional, cada medida tem sua escala e sua unidade, e o leitor consegue identificar se a região prioritária por taxa também lidera em volume. Depois do ranking, as melhores candidatas são as faixas do score na Jornada e a tendência executiva com valores e variações visíveis.

A avaliação inclui o código das três telas, os tokens de tema, os cálculos de métricas, a estrutura do conjunto local e documentação técnica e de design. O conjunto local tem quatro regionais com seis amostras mensais de tendência por regional. Essa estrutura é pequena o suficiente para testar as propostas com o Recharts instalado. A decisão sobre migração deve mudar se o produto passar a exigir visualizações mais densas ou funcionalidades que o protótipo atual não cobre. [Visão Executiva](../src/pages/VisaoGeral.jsx) · [Comparativo Regional](../src/pages/Comparativo.jsx) · [Jornada de Clientes](../src/pages/HistoricoClientes.jsx) · [Métricas](../src/utils/metrics.js) · [Conjunto local](../server/data/dataset_painel_multitenant.json)

## Evidências e aplicação ao painel

| Evidência | Decisão de design |
| --- | --- |
| Experimentos de percepção gráfica encontraram julgamentos mais precisos para posição em escala comum do que para ângulos e áreas nas tarefas estudadas. [Cleveland e McGill (1986)](https://doi.org/10.1016/S0020-7373(86)80019-0) · [Heer e Bostock (2010)](https://hci.stanford.edu/publications/2010/crowd-perception/heer-chi2010.pdf) | Priorizar comparação em escala comum **dentro de cada métrica**, com valores escritos próximos às marcas. Usar a composição empilhada para parte e todo. Para comparar com precisão duas categorias pequenas, consultar os valores ou usar barras alinhadas. |
| O Office for National Statistics recomenda evitar eixos duplos e usar escalas consistentes em gráficos comparáveis. Pequenos múltiplos ajudam a distinguir séries, mas rótulos e referências continuam importantes. [Eixos e grades](https://service-manual.ons.gov.uk/data-visualisation/guidance/axes-and-gridlines) · [Pequenos múltiplos](https://service-manual.ons.gov.uk/data-visualisation/chart-types/small-multiple-charts) | Manter taxa e volume em colunas distintas e usar o mesmo domínio de 0–100% nas quatro tendências regionais de engajamento. A coluna de taxa e a coluna de volume têm unidades próprias. |
| A orientação do ONS observa que interações podem ocultar a mensagem principal. O W3C recomenda um resumo textual e acesso ao conteúdo detalhado de gráficos complexos. [Interatividade e animação](https://service-manual.ons.gov.uk/data-visualisation/guidance/interactive-charts-and-animations) · [Imagens complexas](https://www.w3.org/WAI/tutorials/images/complex/) | Exibir valores principais, unidades, faixas e denominadores no próprio gráfico. Reservar filtros e detalhes interativos para explorar o recorte. Oferecer tabela HTML com os valores de cada exemplo. |
| A WCAG define contraste mínimo de 3:1 entre informações gráficas essenciais e cores adjacentes, quando essas informações são necessárias para interpretar o gráfico. Para texto comum, a referência AA é 4,5:1. A cor precisa de outra pista para transmitir informação. [Contraste gráfico](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) · [Contraste de texto](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [Uso de cor](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) | Identificar linhas com texto e traçado, dar nome e limite às faixas de saúde e medir separadamente texto, foco e marcas nos dois temas. Fundos suaves servem como apoio às linhas de referência e aos rótulos. |

Esses estudos ajudam a escolher a codificação visual. A rapidez e a compreensão no fluxo específico da Primora são hipóteses a verificar com as tarefas propostas ao final.

## Sete propostas demonstradas

| Proposta | Aplicação e decisão que ajuda a tomar | Prioridade e esforço estimado |
| --- | --- | --- |
| **Ranking de risco** | Duas barras horizontais nas mesmas linhas, com taxa e volume escritos e ordenação explícita. O protótipo mostra Nordeste com a maior taxa, 24%, e Sudeste com o maior volume, 108 contas. No painel, conservar o recorte, o vínculo com a seleção regional e a opção por receita quando disponível. Barras começam em zero. Cada coluna deve ter máximo dinâmico que comporte todos os valores e explicite a unidade. | Alta · médio |
| **Score de saúde** | Além das referências já existentes em 40 e 70, mostrar três faixas de fundo, status atual e amostras numa escala de 0 a 100 pontos. No exemplo, a conta retorna a Saudável em novembro com 72 pontos. Preservar os limites exatos da Jornada e deixar lacunas em meses sem medição. | Alta · baixo |
| **Tendência executiva** | Usar o mesmo eixo percentual para engajamento e conversão, distinguir conversão por linha tracejada e colocar último valor e variação acima do gráfico. As duas métricas têm fórmulas distintas. O título e os nomes das séries ajudam a evitar leitura de equivalência. Manter o período e a agregação usados no painel. | Alta · médio |
| **Composição da carteira** | Apresentar a participação de cada nível de saúde sobre o total do recorte, com contagem e percentual visíveis abaixo da barra de 100%. Os segmentos centrais têm bases móveis, o que dificulta compará-los visualmente entre recortes. Para leitura precisa de categorias próximas, as barras alinhadas que já existem na Visão Executiva continuam adequadas. | Média · baixo |
| **Funil de tarefas** | Aproveitar as trilhas atuais e mostrar a perda absoluta entre etapas. Manter a escala de todas as barras sobre as tarefas geradas e permitir que o rótulo alterne entre a base total e a etapa anterior. No exemplo, 420 sucessos são 35% das 1.200 geradas e 51,2% das 820 vistas. Verificar se visualizações e sucessos são etapas da mesma coorte antes de rotular as diferenças como perda. | Média · baixo |
| **Eventos da jornada** | Usar colunas mensais com contagens visíveis e detalhe por mês, com filtro por natureza. A rosca atual favorece leitura da proporção por natureza. A linha do tempo responde quando ocorreu a atividade. Avaliar as duas tarefas antes de decidir se o histórico mensal complementa ou substitui o resumo da rosca. | Média · médio |
| **Tendências regionais** | Exibir pequenos múltiplos de engajamento com o mesmo intervalo e a mesma escala. Dá contexto ao painel Maiores mudanças, que destaca variações extremas. O espaço adicional favorece uma visualização expandida, especialmente no celular, onde as regionais ficam empilhadas. | Média · médio |

Os esforços são relativos à integração no painel existente. A galeria usa dados demonstrativos. O ranking proporcional e as taxas do funil reaproveitam as funções de cálculo do projeto. [Código da galeria](../testes-front/) · [Cálculos atuais](../src/utils/metrics.js)

## Alternativas de tecnologia

| Tecnologia | Onde agrega | Custo e decisão para este projeto |
| --- | --- | --- |
| **Recharts e HTML/CSS** | Componentes React para séries, áreas e referências. Recharts 3 fornece navegação por setas com a camada de acessibilidade ativada. HTML acomoda barras simples com rótulos, controles e tabelas nativas. [Recharts](https://github.com/recharts/recharts/blob/main/storybook/stories/API/Accessibility.mdx) | **Adotar agora.** Demonstra as sete propostas com as dependências do projeto e permite reutilizar tokens e lógica. Na integração, validar a camada acessível também com os tooltips personalizados do painel. |
| **Apache ECharts** | Pode renderizar em SVG ou Canvas. Oferece descrições ARIA configuráveis e padrões como pista adicional à cor. É um candidato a testar para séries densas, zoom ou mapas com muitos elementos. [Renderização](https://echarts.apache.org/handbook/en/best-practices/canvas-vs-svg/) · [Acessibilidade](https://echarts.apache.org/handbook/en/best-practices/aria/) | **Primeira alternativa se houver problema medido de densidade ou lacuna funcional.** Uma troca exigiria coordenar ciclo de vida, redimensionamento, tema, eventos e equivalência de navegação por teclado, além de medir desempenho com a mesma amostra. |
| **Observable Plot** | Marcas composáveis e facetas permitem prototipar gráficos analíticos rapidamente. A documentação mostra integração com React. [API](https://observablehq.github.io/plot/api) · [Integração](https://observablehq.github.io/plot/getting-started) | Considerar para relatórios analíticos avulsos e exploração de novas formas. O painel completo exigiria adaptar interação, filtros e gerenciamento de foco. |
| **Vega-Lite** | Especificações declarativas em JSON com operadores para camadas, facetas, repetição e concatenação. [Composição](https://vega.github.io/vega-lite/docs/composition.html) | Considerar se houver necessidade de gerar visualizações configuráveis por metadados ou compartilhar especificações entre contextos. Isso acrescentaria runtime de visualização e integração com o estado React. |
| **D3** | Escalas e utilitários que podem ser usados em JSX, com controle preciso da geometria. [D3 com React](https://github.com/d3/d3/blob/main/docs/getting-started.md#d3-in-react) | Considerar módulos pontuais para uma visualização sob medida. Uma migração geral transferiria eixos, comportamento interativo e acessibilidade para o código do projeto. |
| **Chart.js** | Renderização Canvas para gráficos comuns. A própria documentação orienta fornecer ARIA ou conteúdo alternativo para o Canvas. [Acessibilidade](https://www.chartjs.org/docs/latest/general/accessibility.html) | Baixa prioridade. Para o volume observado, a troca de renderer acrescentaria trabalho de integração sem um ganho medido. |

### Comparação na galeria

Tendência Executiva, Score de Saúde e Tendências Regionais têm três implementações em SVG. Trocar o motor preserva os valores, o domínio de 0 a 100, o tema e o período aplicado. Os motores mantêm suas próprias grades, tooltips e detalhes de desenho. Os outros quatro exemplos usam elementos HTML/CSS.

| Motor | Como foi implementado | O que observar na galeria |
| --- | --- | --- |
| **Recharts 3.10.1** | Componentes JSX e camada de acessibilidade do Recharts. | Com o foco no gráfico, as setas consultam os pontos. |
| **Apache ECharts 6.1.0** | Módulos de linha, grade e anotações carregados sob demanda. Instância SVG atualizada pelo React, com redimensionamento observado. | O tooltip reúne as séries por mês. A tabela fornece o acesso aos valores por teclado. |
| **Observable Plot 0.6.19** | Camadas de área, linha, pontos, regras e faixas, com SVG gerado por marcas declarativas. | A seleção pelo ponteiro segue o mês mais próximo. A tabela oferece a mesma consulta por teclado. |

O build da galeria mediu aproximadamente 176 kB gzip no JavaScript inicial, que inclui React, Recharts e a própria interface. Os chunks opcionais acrescentaram cerca de 182 kB gzip para ECharts e 72 kB para Observable Plot. São medidas desta implementação, com conjuntos diferentes de dependências por chunk. Uma avaliação de migração deve medir tempo até a primeira renderização e latência dos filtros no mesmo navegador, hardware e volume de dados, além da equivalência das tarefas por teclado e toque.

## Como validar no painel

1. **Ranking.** Pedir que a pessoa identifique a maior taxa, o maior volume e a primeira prioridade sob um critério declarado. Alternar a ordem de apresentação entre o gráfico atual e a proposta. Registrar acerto, tempo até responder e necessidade de abrir tooltip.
2. **Score e tendência.** Pedir o primeiro mês abaixo de 40, a faixa atual e a variação de engajamento no período. Verificar se a pessoa distingue pontos de score de pontos percentuais e se interpreta corretamente mudanças de faixa sem leitura por cor.
3. **Composição, funil e eventos.** Pedir a parcela Crítica de uma regional, a taxa de sucesso sobre vistas e a natureza do evento de agosto. Conferir os denominadores e os detalhes consultados.
4. **Critérios de aceite do piloto.** Buscar acerto igual ou superior e menor tempo mediano nas tarefas prioritárias. Conferir paridade com os cálculos do painel, foco e seleção por teclado, toque, leitor de tela, temas claro e escuro e largura de 320 px. Incluir ausência de histórico, taxa com denominador zero, empate no ranking, poucos eventos e virada de ano. Evitar preencher ausência de amostra com zero ou unir pontos sobre lacunas.
5. **Ordem de entrega.** Integrar primeiro o ranking e as faixas do score. Depois validar tendência, composição e funil. Medir espaço e utilidade de Eventos e Tendências Regionais antes de definir sua posição no painel.

## Galeria local

```bash
npm run testes:front
```

Abra a URL exibida pelo Vite, normalmente http://localhost:5174. Use a navegação para trocar de exemplo e o controle no cabeçalho para mudar o tema. Em Tendência Executiva, Score de Saúde e Tendências Regionais, use **Motor do gráfico** para alternar entre Recharts, Apache ECharts e Observable Plot. A tabela abaixo de cada gráfico permite auditar os valores. A galeria tem entrada própria do Vite e funciona com os dados incluídos no repositório.

### Validação da galeria

O Chromium renderizou os sete exemplos em 320, 390, 768 e 1440 px nos dois temas. A verificação confirmou a troca dos três motores nas séries temporais, a preservação do período, as tabelas, ordenação e seleção regional, as bases do funil, o filtro de eventos e a consulta dos pontos do Recharts pelas setas. O teste de legibilidade com usuários e a avaliação com leitor de tela ficam para o piloto.
