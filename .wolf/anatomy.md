# anatomy.md

> Auto-maintained by OpenWolf. Last scanned: 2026-12-05T14:28:16.078Z
> Files: 252 tracked | Anatomy hits: 0 | Misses: 0

> Project structure index. Auto-maintained by OpenWolf hooks and daemon.
> Run `openwolf scan` to generate, or wait for the first Claude Code session.
> Status: Pending initial scan

## ./

- `AGENTS.md` — OpenWolf (~2305 tok)
- `CLAUDE.md` — OpenWolf (~1029 tok)
- `docker-compose.yml` — Docker Compose services (~196 tok)
- `eslint.config.mjs` — Quem pode importar o client Prisma bruto (sem tenant). Ver lib/prisma.ts e seção 8.1. (~994 tok)
- `GEMINI.md` — OpenWolf (~75 tok)
- `instrumentation-client.ts` — Exports onRouterTransitionStart (~79 tok)
- `instrumentation.ts` — Exports register, onRequestError (~114 tok)
- `next.config.ts` — Sentry 11: `withSentryConfig` vive em "@sentry/nextjs/config" (docs/decisoes/0003). (~229 tok)
- `playwright.config.ts` — E2E roda contra o banco de testes (`pratio_test`), nunca contra o de desenvolvimento. (~406 tok)
- `pnpm-workspace.yaml` (~91 tok)
- `prisma.config.ts` — Divergência registrada em docs/decisoes/0002: `env("DATABASE_URL")` lança erro quando a (~177 tok)
- `providers.tsx` — Providers (~238 tok)
- `README.md` — Project documentation (~248 tok)
- `sentry.edge.config.ts` (~54 tok)
- `sentry.server.config.ts` — Sem DSN (desenvolvimento local, CI), o SDK fica inerte. (~71 tok)
- `vitest.config.ts` — URL do banco de testes: mesmo servidor do DATABASE_URL, banco `pratio_test`. (~504 tok)

## .github/workflows/

- `ci.yml` — CI: CI (~772 tok)

## app/

- `global-error.tsx` — GlobalError (~222 tok)
- `globals.css` — Styles: 10 rules, 2 vars (~2605 tok)
- `layout.tsx` — Deve ser o primeiro import: declara a ordem das camadas CSS (seção 21.3). (~256 tok)
- `page.tsx` — Page (~70 tok)

## app/(app)/configuracoes/

- `page.tsx` — RF-004 e RF-005: configuração do negócio e módulos. Só o Dono edita; os demais veem os campos bloque (~545 tok)

## app/(app)/estoque/

- `page.tsx` — metadata (~956 tok)

## app/(app)/hoje/

- `page.tsx` — metadata (~874 tok)

## app/(app)/insumos/[id]/

- `page.tsx` — RF-101 e RF-103: edição. A embalagem volta na unidade base (g, ml ou un), que é o que o banco guarda (~970 tok)

## app/(app)/onboarding/

- `page.tsx` — RF-003: onboarding do negócio. Os dados vêm da sessão; o layout do app já mostra o shell. (~317 tok)

## app/(app)/pedidos/

- `page.tsx` — metadata (~544 tok)

## app/(app)/producao/

- `page.tsx` — metadata (~1176 tok)

## app/(app)/produtos/[id]/

- `page.tsx` — metadata — renders form (~1174 tok)

## app/(app)/produtos/novo/

- `page.tsx` — metadata — renders form (~429 tok)

## app/(app)/receitas/[id]/

- `page.tsx` — metadata — renders form (~882 tok)

## app/(app)/receitas/nova/

- `page.tsx` — metadata — renders form (~390 tok)

## app/(plataforma)/admin/

- `layout.tsx` — A autorização lê a sessão e pode redirecionar (não superAdmin -> /hoje). Essa rota não tem (~206 tok)

## app/(vitrine)/[slug]/checkout/

- `page.tsx` — PaginaCheckout (~481 tok)

## app/api/health/

- `route.ts` — Next.js API route: GET (~116 tok)

## app/api/v1/cardapios/[id]/etiquetas-pdf/

- `route.ts` — Next.js API route (~212 tok)

## app/api/v1/cardapios/[id]/etiquetas/

- `route.ts` — Next.js API route (~164 tok)

## app/api/v1/cardapios/[id]/ficha-semana-pdf/

- `route.ts` — Next.js API route (~209 tok)

## app/api/v1/compras/por-nota/

- `route.ts` — RF-806: confirma a revisão da nota — cria insumos novos e registra a compra. (~260 tok)

## app/api/v1/ia/importar-nota/

- `route.ts` — RF-806: leitura assistida de nota de compra por foto (proposta editável). (~485 tok)

## app/api/v1/nutricao/ficha-semana-pdf/

- `route.ts` — Next.js API route (~182 tok)

## app/api/v1/nutricao/previa/

- `route.ts` — Next.js API route (~477 tok)

## components/cardapios/

- `aviso-alergenicos-checkout.tsx` — AvisoAlergenicosCheckout (~323 tok)
- `checkout-publico.tsx` — CheckoutPublico (~2882 tok)
- `endereco-do-checkout.tsx` — EnderecoDoCheckout (~472 tok)
- `formulario-cardapio.tsx` — horaLocal (~3253 tok)
- `vitrine-cardapio.tsx` — hoje (~2118 tok)

## components/comuns/

- `confirmacao-destrutiva.tsx` — Confirmação modal para excluir/desativar/anonimizar (padrão do formulário canônico). (~305 tok)
- `paginacao-de-lista.tsx` — Total filtrado no servidor; não use o tamanho da página atual. (~402 tok)
- `painel-de-formulario.tsx` — Ações secundárias do cabeçalho (ex.: Voltar). (~1562 tok)
- `tabela-paginada.tsx` — Tabela com fatiamento local e Pagination do Astryx (bloco PaginationWithTable). (~392 tok)
- `use-filtros-da-url.ts` — Mantém a consulta da lista no histórico para recarga e voltar/avançar. (~422 tok)
- `use-paginacao-por-cursor.test.tsx` — TelaDeTeste (~1572 tok)
- `use-paginacao-por-cursor.ts` — Exports PaginaComCursor, usePaginacaoPorCursor (~1223 tok)

## components/configuracoes/

- `custos-indiretos.tsx` — tipos (~931 tok)
- `formulario-configuracoes.tsx` — Seção que contém o campo com erro (para levar o produtor até ele). (~1684 tok)
- `partes-uso-assistente.tsx` — origem — renders table (~2186 tok)
- `secao-uso-assistente.tsx` — SecaoUsoAssistente (~1786 tok)
- `secoes.tsx` — Dados do negócio: nome, endereço e tipo são somente leitura aqui (mudam só no onboarding). (~2026 tok)

## components/entregas/

- `agenda-de-entregas.tsx` — LEGENDA_PEDIDO (~2100 tok)
- `cartao-item-entrega.tsx` — CartaoItemEntrega (~1005 tok)

## components/estoque/

- `conferencia-de-compra.tsx` — STATUS_COMPRA (~2449 tok)
- `gerenciar-item-de-estoque.tsx` — Formulário de um item selecionado na lista: mínimo, movimentação e histórico. (~2895 tok)
- `importacao-de-nota.tsx` — RF-806: revisão humana da foto da nota antes de entrar no estoque. (~2782 tok)
- `linha-da-revisao-da-nota.tsx` — LinhaDaRevisaoDaNota (~1169 tok)
- `lista-de-saldos.tsx` — Lista pesquisável de saldos: entrada do painel de estoque (RF-801/805). (~2125 tok)
- `metricas-do-item-de-estoque.tsx` — rotulosDeMovimento (~661 tok)
- `painel-de-estoque.tsx` — Painel de estoque: lista de saldos, gestão do item, compras e importação da nota. (~2093 tok)
- `revisao-da-nota.ts` — Exports InsumoDaRevisao, LinhaRevisao, UNIDADES_DA_NOTA, centavosDaNota + 2 more (~927 tok)

## components/financeiro/

- `painel-financeiro.tsx` — formatarPercentual — renders table (~1757 tok)

## components/hoje/

- `acoes-rapidas-de-hoje.tsx` — Barra de ações do Hoje: um primário, no máximo dois secundários e o resto em "Mais". (~558 tok)
- `alertas-de-inflacao.tsx` — pontosPercentuais (~2076 tok)
- `cartoes-de-hoje.tsx` — Quatro cartões clicáveis do Hoje (RF-501). O financeiro só aparece quando o servidor entrega. (~950 tok)
- `painel-de-hoje.tsx` — Painel "Hoje" (RF-501): saudação, KPIs, "Precisa de você" e demais seções. (~1468 tok)
- `precisa-de-voce.tsx` — Caixa única de urgências do Hoje (RF-501 / RF-807). (~2195 tok)
- `secao-de-producao.tsx` — "O que produzir": necessidade planejada pelos pedidos do dia, não quantidade produzida (RF-502). (~871 tok)
- `secoes-de-pedidos.tsx` — Entregas e retiradas do dia, ordenadas pela janela combinada. (~534 tok)

## components/insumos/

- `campos-do-insumo.tsx` — Aba Cadastro: nome, tipo, categoria e criação rápida de categoria. (~1922 tok)
- `dialogo-de-impacto.tsx` — DialogoDeImpacto — renders table, modal (~1065 tok)
- `formulario-insumo.tsx` — Presente na edição; ausente no cadastro. (~2846 tok)
- `formulario-nutricional.tsx` — UNIDADE (~1190 tok)
- `lista-de-insumos.tsx` — A tabela genérica exige linhas com índice de string; o item tipado continua sendo a fonte. (~2710 tok)

## components/nutricao/

- `painel-do-rotulo.tsx` — PainelDoRotulo (~326 tok)
- `previa-nutricional.tsx` — NOMES (~711 tok)

## components/onboarding/

- `checklist-de-ativacao.tsx` — Checklist de ativação com progresso real do catálogo (RF-003). (~589 tok)

## components/pedidos/

- `cartao-do-pedido.tsx` — Card operacional: quem é, o que leva, e o próximo passo sem abrir o pedido. (~964 tok)
- `dialogo-motivo-cancelamento.tsx` — Motivo obrigatório antes de cancelar a partir do quadro (RF-408). (~504 tok)
- `kanban-em-abas.tsx` — No celular, uma etapa por vez, com o mesmo card e a mesma gravação do quadro (RF-402, RF-403). (~799 tok)
- `lista-de-pedidos.tsx` — PAGAMENTOS — renders table (~3760 tok)
- `pedido-linha.ts` — Pedido como a listagem (`GET /api/v1/pedidos`) devolve, usado pela tabela e pelo kanban (RF-402). (~754 tok)
- `periodo-dos-pedidos.test.ts` — Declares HOJE (~386 tok)
- `periodo-dos-pedidos.ts` — Mesma leitura no servidor e no cliente, para a primeira página não piscar outro conjunto. (~555 tok)
- `quadro-kanban.tsx` — Distância (px) que o ponteiro precisa percorrer para um clique virar arrasto. (~1948 tok)
- `use-movimento-do-pedido.ts` — Arrasto, menu e atalho de avanço compartilham a mesma gravação de status. (~846 tok)

## components/producao/

- `acao-gerar-lista.tsx` — Gera (ou reabre) a lista de compras do período (RF-504). Se já existe lista para o mesmo período e (~514 tok)
- `tela-de-producao.tsx` — Produção planejada do período e o que comprar (RF-502 a RF-504). Texto sempre "necessidade planejada (~932 tok)

## components/produtos/

- `composicao-do-produto.tsx` — Passo 2: composição com busca no servidor (insumos + receitas). (~2416 tok)
- `etapas-do-produto.test.ts` (~305 tok)
- `etapas-do-produto.ts` — Ordem das abas do formulário de produto (ADR 0038 + nutrição + rótulo). (~492 tok)
- `formulario-produto.tsx` — Cadastro e edição de produto (RF-201, RF-205), jornada guiada como receitas (ADR 0050). (~3645 tok)
- `lista-de-produtos.tsx` — ListaDeProdutos — renders table (~2553 tok)
- `lista-ordenavel-de-ingredientes.tsx` — Lista dos ingredientes do rótulo (RF-212). A ordem impressa vem da quantidade (maior → menor); sem r (~569 tok)
- `resumo-alergenicos.tsx` — nomes (~2077 tok)
- `resumo-do-preco.tsx` — Passo 3: custo e preço com demonstrativo por item e, nas receitas, o detalhe interno. (~1586 tok)
- `resumo-nutricional-produto.tsx` — UNIDADE (~2341 tok)
- `revisao-alergenicos.test.ts` — Declares revisao (~552 tok)
- `revisao-alergenicos.ts` — Preenche todos os alergênicos com Contém; só preserva Pode conter / Não contém já definidos. (~611 tok)
- `secao-nutricional-produto.tsx` — SecaoNutricionalProduto (~919 tok)
- `use-persistencia-do-produto.ts` — Persiste o produto e, na criação, avança para a etapa pedida sem voltar à aba 1. (~755 tok)

## components/receitas/

- `custo-da-receita.test.ts` — Declares farinha (~1288 tok)
- `custo-da-receita.ts` — Rendimento útil (descontada a perda) na unidade base: g, ml ou un. (~2254 tok)
- `etapas-da-receita.test.ts` (~328 tok)
- `etapas-da-receita.ts` — Ordem das abas do formulário de receita (ADR 0038 + nutrição). (~429 tok)
- `formulario-receita.tsx` — Cadastro e edição de receita (RF-203, RF-204), no painel desktop do ADR 0038: (~3533 tok)
- `itens-da-receita.tsx` — Passo 2: itens da receita, com medida caseira, quantidade bruta e ordem; a lista rola na própria reg (~2491 tok)
- `lista-de-receitas.tsx` — ListaDeReceitas — renders table (~2303 tok)
- `resumo-da-receita.tsx` — Passo 3: custo da receita ao vivo, ao lado dos itens, com Salvar sempre à vista no desktop (ADR 0038 (~650 tok)
- `secao-nutricao-receita.tsx` — Etapa 3: resumo nutricional persistido e prévia opcional ao editar itens. (~711 tok)
- `secao-trabalho-receita.tsx` — Etapa 2: itens da receita, rendimento derivado e salvar para continuar. (~1252 tok)
- `usar-persistencia-da-receita.ts` — Persiste a receita na etapa de itens e atualiza custo/nutrição sem sair da tela. (~1016 tok)
- `use-persistencia-da-receita.ts` — Persiste a receita na etapa de itens e atualiza custo/nutrição sem sair da tela. (~1114 tok)

## components/shell/

- `navegacao.ts` — Cookie (não sensível) com a preferência de menu lateral recolhido; lido no servidor para não piscar  (~1182 tok)
- `preferencia-do-menu.ts` — Dinâmico: só chamar dentro de <Suspense>, junto da leitura da sessão. (~168 tok)
- `shell-autenticado.tsx` — Lê a sessão (dinâmico: precisa estar dentro de <Suspense>) e monta o shell do produtor. (~518 tok)
- `shell-da-plataforma.tsx` — ShellDaPlataforma (~270 tok)
- `shell-do-app.tsx` — Preferência salva do menu lateral (cookie); começa recolhido quando verdadeira. (~1737 tok)

## docs/

- `manual-de-modulos.md` — Pratio — Manual dos módulos (~6737 tok)
- `produto-saas.md` — Pratio — SaaS para Produtores Independentes de Alimentos (Documento de Produto e Arquitetura) (~51592 tok)
- `rastreabilidade.md` — Rastreabilidade `RF-xxx → arquivos → testes` (~9418 tok)
- `revisao-estoque-e-compras.md` — Revisão de estoque e compras (RF-801, RF-802 e RF-804) (~929 tok)

## docs/decisoes/

- `0004-autenticacao-s0.md` — 0004 — Autenticação da S0: tokens, CSRF, rate limit (~646 tok)
- `0006-s1-onboarding-configuracoes.md` — 0006 — S1: onboarding, configurações e módulos (RF-003 a RF-005) (~862 tok)
- `0038-selos-comerciais-nutricionais.md` — ADR 0038 — Selos comerciais de nutrição na vitrine (~255 tok)
- `0039-selos-comerciais-nutricionais.md` — ADR 0039 — Selos comerciais de nutrição na vitrine (~255 tok)
- `0042-kanban-padrao-e-transicoes-livres.md` — 0042 — Kanban padrão e transições livres de status (~383 tok)
- `0046-nutricao-massa-e-volume-misturados.md` — ADR 0046 — Nutrição com itens em massa e volume (~212 tok)
- `0049-shadcn-no-piloto-de-pedidos.md` — ADR 0049 — shadcn/ui no piloto de pedidos (RF-402) (~151 tok)
- `0050-receitas-como-padrao-do-backoffice.md` — ADR 0050 — Receitas como módulo de referência do backoffice (~812 tok)
- `0053-pedidos-no-padrao-do-painel.md` — ADR 0053 — Pedidos no padrão visual do painel (~392 tok)
- `0054-lista-de-saldos-do-estoque.md` — ADR 0054 — Lista de saldos do estoque (~290 tok)
- `0055-importacao-de-nota-de-compra.md` — ADR 0055 — Importação de nota de compra por foto (~297 tok)
- `0058-alertas-inflacao-insumo.md` — 0058 — Alertas de alta no custo dos insumos (~263 tok)
- `0061-lotes-e-validade-no-estoque.md` — ADR 0061 — Lotes e validade no estoque (~278 tok)
- `0062-conferencia-no-recebimento-de-compras.md` — ADR 0062 — Conferência no recebimento de compras (~316 tok)
- `0063-correcoes-revisao-da-gabs.md` — ADR 0063 — Correções da revisão Da Gabs (#124) (~316 tok)
- `0067-hoje-e-producao-desktop.md` — 0067 — Hoje e Produção com o desktop como referência (~358 tok)
- `astryx-spike.md` — Spike técnico do design system Astryx (seção 21.10) (~1931 tok)
- `README.md` — Project documentation (~1784 tok)

## docs/padroes/

- `backoffice-crud.md` — Padrão de CRUD do backoffice (referência: receitas) (~1642 tok)
- `prompt-alinhar-modulo-ao-crud.md` — Prompt — alinhar módulo ao CRUD canônico (receitas) (~3463 tok)

## lib/

- `prisma.ts` — Client Prisma BRUTO (sem isolamento de tenant). (~274 tok)

## lib/auth/

- `tokens.ts` — userId (~1242 tok)

## lib/config/

- `modelos-mensagem.ts` — Modelos padrão de mensagem por evento (seção 9.5). São copiados para o tenant (~416 tok)
- `planos.test.ts` — Declares codigos (~226 tok)
- `planos.ts` — Valor em centavos. HIPÓTESE (seção 13, D3): validar com produtores reais na Fase 0. (~337 tok)

## lib/domain/

- `alergenicos.test.ts` — Declares ComponenteAlergenico (~907 tok)
- `alergenicos.ts` — Quantidade na unidade base (g, ml ou un), para ordenar o rótulo do maior para o menor. (~1133 tok)
- `catalogo-nutrientes.ts` — Exports CATALOGO_NUTRIENTES, ChaveDeNutriente, UnidadeDeCatalogo, metadadosDoNutriente (~987 tok)
- `entregas.test.ts` — ItemEntregaAgenda: item (~1170 tok)
- `entregas.ts` — Status exibido na agenda: pedido terminal manda (ENTREGUE). (~1391 tok)
- `hoje-resumo.test.ts` (~510 tok)
- `hoje-resumo.ts` — Primeiro nome para saudação (ex.: "Maria Silva" → "Maria"). (~695 tok)
- `lista-compras-texto.test.ts` — ListaParaExportar: semCusto (~1020 tok)
- `lista-compras-texto.ts` — Texto e formatação da lista de compras (RF-508). Funções puras sobre a lista JÁ projetada por papel (~1362 tok)
- `normalizar-proposta-da-nota.test.ts` (~700 tok)
- `normalizar-proposta-da-nota.ts` — Aceita centavos inteiros ou reais com decimais/vírgula. (~1770 tok)
- `nota-de-compra.test.ts` — Declares insumos (~494 tok)
- `nota-de-compra.ts` — Remove acentos e padroniza o nome para comparação. (~1057 tok)
- `nutricao.test.ts` — API routes: GET (15 endpoints) (~1622 tok)
- `nutricao.ts` — Calcula nutrientes sem banco ou efeitos colaterais. RF-209/RF-1001. (~2509 tok)
- `pendencias-nutricionais.test.ts` — Declares ordenadas (~355 tok)
- `pendencias-nutricionais.ts` — Exports PendenciaOrdenavel, intervaloDaSemana, cardapioCobreSemana, ordenarPendencias (~294 tok)
- `previa-nutricional.test.ts` — Declares linhas (~271 tok)
- `previa-nutricional.ts` — Exports MACROS_DA_PREVIA, ValorDePrevia, LinhaDePrevia, compararMacros (~192 tok)
- `producao.test.ts` — PedidoParaProducao: pedido (~2414 tok)
- `producao.ts` — Produção planejada (RF-502, seção 10.11, ADR 0014): é a NECESSIDADE a partir dos pedidos, (~1827 tok)
- `rotulagem.ts` — Exports EstadoNutrienteRotulagem, TipoProdutoRotulagem, EntradaRotulagem, BloqueioRotulagem + 2 more (~1322 tok)
- `selos-nutricionais.test.ts` — Declares base (~369 tok)
- `selos-nutricionais.ts` — 20% do VD de proteína da IN 75 (50 g). Selo comercial, não impresso no rótulo. (~385 tok)
- `slug.ts` — Rotas e nomes que não podem virar slug de tenant (seção 7.4). (~498 tok)
- `status-pedido.test.ts` (~1126 tok)
- `status-pedido.ts` — Fluxo operacional do pedido (sem CANCELADO, que continua terminal). (~1329 tok)

## lib/http/

- `rota.ts` — Corpo JSON já lido (ou `undefined` quando não há corpo). (~1220 tok)

## lib/integrations/ia/

- `contratos.ts` — Valores nutricionais extraídos por OCR. (~1118 tok)
- `imagem-para-visao.test.ts` — Declares original (~221 tok)
- `imagem-para-visao.ts` — Lado máximo suficiente para ler cupom sem estourar tokens/tempo em modelos :free. (~275 tok)
- `provedor.ts` — Adapter HTTP compatível com APIs de Chat Completions (ex.: OpenAI). (~2766 tok)

## lib/observabilidade/

- `sentry-opcoes.ts` — Opções comuns do Sentry (cliente, servidor e edge). (~149 tok)

## lib/schemas/

- `compra-por-nota.test.ts` — Declares base (~567 tok)
- `compra.ts` — Confirmação da importação de nota (RF-806): vincula ou cria insumos e registra a compra. (~1010 tok)
- `estoque.ts` — Zod schemas: quantidade, esquemaMovimentacaoManual, esquemaMinimoEstoque, esquemaListaEstoque + 4 mo (~565 tok)
- `insumo.test.ts` — Declares base (~934 tok)
- `insumo.ts` — Quantidade com no máximo 3 casas (o banco guarda Decimal(12,3)). Compara em milésimos para evitar ru (~1108 tok)
- `nutricao.ts` — Zod schemas: valorNutricional, itemDePrevia, esquemaPreviaNutricional (~621 tok)
- `paginacao-do-estoque.test.ts` (~210 tok)
- `pedido-filtros.test.ts` (~99 tok)
- `pedido.ts` — Zod schemas: endereco, desconto, base, esquemaStatusPedido + 7 more (~1227 tok)
- `produto.ts` — Zod schemas: item, itens, esquemaProduto, esquemaFiltrosProdutos + 1 more (~634 tok)
- `receita.ts` — Zod schemas: quantidade, item, esquemaReceita, esquemaFiltrosReceitas (~441 tok)

## lib/services/

- `alergenicos.ts` — Exports obterAlergenicosDoProduto, derivarAlergenicosDoProduto, revisarAlergenicosDoProduto, sobresc (~2609 tok)
- `cardapios.ts` — Exports listarCardapios, listarProdutosParaCardapio, obterCardapio, criarCardapio + 5 more (~2780 tok)
- `compras-por-nota.ts` — RF-806: cria insumos novos da revisão e registra a compra no fluxo existente (ADR 0024). (~904 tok)
- `entregas.ts` — Atualiza uma entrega respeitando estritamente a máquina de estados de `Pedido` (seção 10.9). (~1881 tok)
- `estoque-insumos.ts` — RF-801/RF-802: saldo e histórico mudam na mesma transação, com repetição em conflito concorrente. (~2205 tok)
- `estoque-produtos.ts` — Exports listarEstoqueDeProdutos, obterItemDeEstoqueProduto, listarHistoricoDeProduto, salvarMinimoDe (~2575 tok)
- `explicacao-nutricional.ts` — Exports explicarNutricao, simularComposicao (~1688 tok)
- `garantir-calculo-nutricional.ts` — Se o cache do produto está DESATUALIZADO, tenta recalcular antes de exibir ou validar o rótulo. (~154 tok)
- `hash-entrada-nutricional.ts` — Exports hashEntradaNutricional (~399 tok)
- `hoje.ts` — Painel "Hoje" (RF-501): o que produzir, comprar, entregar e receber numa data do fuso do negócio. (~3137 tok)
- `insumos-nutricao.ts` — Exports LinhaNutricionalDoInsumo, obterCadastroNutricional, sobrescreverNutrientesDoInsumo (~1904 tok)
- `nutricao.ts` — Marca caches derivados como obsoletos sem executar o recálculo dentro da transação de origem. RF-209 (~4881 tok)
- `onboarding.ts` — Verdadeiro com o marco no AuditLog, ou quando nome e endereço físico já estão preenchidos (seeds). (~1546 tok)
- `pendencias-nutricionais.ts` — Exports PendenciaNutricional, listarPendenciasNutricionais, listarPendenciasDeHoje (~743 tok)
- `produtos.ts` — Exports simularPreco, listarProdutos, obterProduto, criarProduto, atualizarProduto (~5437 tok)
- `receitas.ts` — RF-202: opções de sub-receita válidas para inclusão no editor. (~3592 tok)
- `rotulagem-do-cardapio.ts` — Exports resumirEtiquetasDoCardapio, gerarEtiquetasDoCardapio, gerarFichaDaSemana (~1457 tok)
- `rotulagem.ts` — Exports carregarDados, obterProntidaoRotulo, obterFichaTecnica, linhasNutricao + 2 more (~4144 tok)
- `status-do-pedido.ts` — Exports transicionarStatus (~1097 tok)
- `vitrine-publica.ts` — Dados mínimos de marca: usados por CSS, metadata e shell público sem calcular a vitrine. (~3479 tok)

## lib/services/ia/

- `importar-nota.ts` — Modelos :free + visão: imagem comprimida + até 2 min. (~1636 tok)

## lib/services/plataforma/

- `autenticacao.ts` — RF-002: login. Mesma resposta e mesmo custo de tempo para e-mail inexistente, senha errada ou conta  (~1178 tok)
- `catalogo-nutricional.ts` — Garante o catálogo global usado pelo cadastro manual. Não grava valor de alimento. (~265 tok)
- `importacao-nutricional.ts` — Importa uma fonte global somente depois do gate de termos e checksum. RF-105. (~3299 tok)
- `saude.ts` — Verifica as dependências críticas. Usado por `GET /api/health` (healthcheck do deploy). (~157 tok)

## lib/ui/

- `limites-de-lista.ts` — Tamanho de página padrão das listas CRUD do backoffice (ADR 0050). (~99 tok)

## prisma/

- `seed.ts` — Planos (seção 13). Idempotente: pode ser executado várias vezes. (~310 tok)

## prisma/migrations/20261202220000_alimento_referencia_unico/

- `migration.sql` — O índice único por fonte versionada foi acrescentado à migration já aplicada. (~136 tok)

## prisma/migrations/20261202220100_alimentos_referencia_nulos/

- `migration.sql` — A migration de nutrição passou a permitir macro ausente na projeção compatível. (~110 tok)

## prisma/seed-demo/

- `geral.ts` — Quando ausente, usa SEED_DEMO_SENHA ou a senha de desenvolvimento. (~20368 tok)

## scripts/

- `repro-nutricao-receita.mjs` — Declares receitaId (~177 tok)

## tests/

- `banco-de-teste.ts` — URL do banco de testes: mesmo servidor do DATABASE_URL, banco `pratio_test`. (~422 tok)
- `preparar-banco-de-teste.ts` (~88 tok)

## tests/e2e/

- `estoque.spec.ts` — API routes: PUT, POST (5 endpoints) (~1708 tok)
- `negocio.spec.ts` — Abre uma seção de Configurações. No celular a seção fica atrás do menu: o botão "Voltar" leva ao men (~1087 tok)
- `pedidos.spec.ts` — API routes: GET (2 endpoints) (~2416 tok)
- `producao.spec.ts` — Cria um pedido de 8 unidades pela tela de pedidos e o confirma, como o produtor faria (RF-401 a RF-4 (~4298 tok)

## tests/integracao/

- `alergenicos-api.test.ts` — sessao: requisicao (~1439 tok)
- `alertas-inflacao.test.ts` — Replica a rota POST /alertas-inflacao/[id]/dispensar. (~2326 tok)
- `compras-por-nota.test.ts` — sessao: req (~1076 tok)
- `entregas.test.ts` — Declares criarProduto (~3292 tok)
- `estoque-insumos.test.ts` — sessao: cenario, req (~1626 tok)
- `global-setup.ts` — Roda uma vez antes de toda a suíte de integração (DATABASE_URL já aponta para o banco de testes). (~110 tok)
- `insumos.test.ts` — RF-101 a RF-104 e RF-110: insumos, categorias e preço em lote, com isolamento de tenant. (~3061 tok)
- `isolamento-de-tenant.test.ts` — Teste de vazamento entre tenants (seção 8.3). É a garantia real do isolamento; a extension é a (~2503 tok)
- `listas-compras-assistente.test.ts` — gerar: cenarioComLista (~1499 tok)
- `listas-compras.test.ts` — gerar: cenarioComLista (~4820 tok)
- `negocio.test.ts` — RF-003, RF-004 e RF-005: onboarding, configuração do negócio e módulos. (~3296 tok)
- `nutricao-usavel.test.ts` — sessao: requisicao (~3241 tok)
- `pedidos.test.ts` — Declares cliente (~2928 tok)
- `recalculo-nutricional.test.ts` — loteCompleto: cenario (~3234 tok)
- `receitas-produtos.test.ts` — Declares dadosInsumo (~3391 tok)
- `vitrine-nutricao.test.ts` — Declares loteCompleto (~976 tok)
