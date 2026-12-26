# anatomy.md

> Auto-maintained by OpenWolf. Last scanned: 2026-12-26T19:41:10.140Z
> Files: 972 tracked | Anatomy hits: 0 | Misses: 0

> Project structure index. Auto-maintained by OpenWolf hooks and daemon.
> Run `openwolf scan` to generate, or wait for the first Claude Code session.
> Status: Pending initial scan

## ./

- `.gitignore` — Git ignore rules (~204 tok)
- `AGENTS.md` — OpenWolf (~2471 tok)
- `astryx-themes.ts` — Exports themes, ThemeSlug, defaultThemeSlug (~211 tok)
- `CLAUDE.md` — OpenWolf (~1029 tok)
- `docker-compose.yml` — Docker Compose services (~196 tok)
- `eslint.config.mjs` — Quem pode importar o client Prisma bruto (sem tenant). Ver lib/prisma.ts e seção 8.1. (~1095 tok)
- `GEMINI.md` — OpenWolf (~89 tok)
- `instrumentation-client.ts` — Exports onRouterTransitionStart (~79 tok)
- `instrumentation.ts` — Exports register, onRequestError (~114 tok)
- `next.config.ts` — Sentry 11: `withSentryConfig` vive em "@sentry/nextjs/config" (docs/decisoes/0003). (~229 tok)
- `package.json` — Node.js package manifest (~807 tok)
- `playwright.config.ts` — Playwright test configuration (~359 tok)
- `pnpm-workspace.yaml` (~91 tok)
- `prisma.config.ts` — Divergência registrada em docs/decisoes/0002: `env("DATABASE_URL")` lança erro quando a (~263 tok)
- `providers.tsx` — CHAVE_MODO_TEMA — uses useContext, useCallback (~670 tok)
- `proxy.ts` — Checagem LEVE de cookie (Next.js 16: `proxy.ts` substitui o `middleware.ts`). Não autoriza nada: (~274 tok)
- `README.md` — Project documentation (~1446 tok)
- `sentry.edge.config.ts` (~54 tok)
- `sentry.server.config.ts` — Sem DSN (desenvolvimento local, CI), o SDK fica inerte. (~71 tok)
- `tmp-repro-custo.ts` — Declares main (~650 tok)
- `tsconfig.json` — TypeScript configuration (~222 tok)
- `vercel.json` (~131 tok)
- `vitest.config.ts` — Vitest test configuration (~414 tok)

## .github/workflows/

- `ci.yml` — CI: CI (~866 tok)

## .husky/

- `pre-commit` (~11 tok)

## .specify/

- `.gitignore` — Git ignore rules (~156 tok)
- `init-options.json` (~56 tok)
- `integration.json` (~78 tok)

## .specify/integrations/

- `codex.manifest.json` (~332 tok)
- `speckit.manifest.json` (~455 tok)

## .specify/memory/

- `.constitution-template.json` (~30 tok)
- `constitution.md` — [PROJECT_NAME] Constitution (~584 tok)

## .specify/scripts/bash/

- `check-prerequisites.sh` — Consolidated prerequisite checking script (~2401 tok)
- `common.sh` — Common functions and variables for all scripts (~11803 tok)
- `create-new-feature.sh` (~5675 tok)
- `markdown_sections.py` — Bounded Markdown section replacement, also shipped with standalone helpers. (~2298 tok)
- `resolve-template.sh` (~442 tok)
- `setup-plan.sh` (~935 tok)
- `setup-tasks.sh` (~1015 tok)

## .specify/templates/

- `checklist-template.md` — [CHECKLIST TYPE] Checklist: [FEATURE NAME] (~509 tok)
- `constitution-template.md` — [PROJECT_NAME] Constitution (~584 tok)
- `plan-template.md` — Implementation Plan: [FEATURE] (~880 tok)
- `spec-template.md` — Feature Specification: [FEATURE NAME] (~1139 tok)
- `tasks-template.md` — Tasks: [FEATURE NAME] (~2284 tok)

## .specify/workflows/

- `workflow-registry.json` (~106 tok)

## .specify/workflows/speckit/

- `workflow.yml` (~628 tok)

## .superdesign/

- `checkout.json` (~172 tok)
- `design-system.md` — Pratio — design system (para drafts) (~433 tok)
- `hoje.json` (~171 tok)
- `onboarding.json` (~170 tok)
- `pedido.json` (~170 tok)
- `vitrine.json` (~171 tok)

## .superdesign/init/

- `components.md` — components.md (~1259 tok)
- `extractable-components.md` — extractable-components.md (~649 tok)
- `layouts.md` — layouts.md (~2846 tok)
- `pages.md` — pages.md (~2540 tok)
- `routes.md` — routes.md (~1482 tok)
- `theme.md` — theme.md (~3381 tok)

## app/

- `global-error.tsx` — GlobalError (~222 tok)
- `globals.css` — Styles: 13 rules, 42 vars (~4219 tok)
- `layout.tsx` — Deve ser o primeiro import: declara a ordem das camadas CSS (seção 21.3). (~256 tok)
- `manifest.ts` — PWA manifest (Onda 4, RF-PWA). (~174 tok)
- `not-found.tsx` — NaoEncontrado (~190 tok)
- `page.tsx` — A raiz leva ao painel; `proxy.ts` e o layout do app mandam para o login se não houver sessão. (~59 tok)

## app/(app)/

- `error.tsx` — ErroDoApp — uses useEffect (~182 tok)
- `layout.tsx` — LayoutDoApp (~117 tok)

## app/(app)/assinatura/

- `page.tsx` — metadata (~822 tok)

## app/(app)/cardapios/

- `loading.tsx` — Carregando (~42 tok)
- `page.tsx` — metadata (~561 tok)

## app/(app)/cardapios/[id]/

- `page.tsx` — metadata — renders form (~565 tok)

## app/(app)/cardapios/novo/

- `page.tsx` — metadata — renders form (~342 tok)

## app/(app)/clientes/

- `loading.tsx` — CarregandoClientes (~44 tok)
- `page.tsx` — metadata (~397 tok)

## app/(app)/clientes/[id]/

- `page.tsx` — metadata (~709 tok)

## app/(app)/clientes/[id]/editar/

- `page.tsx` — metadata — renders form (~304 tok)

## app/(app)/clientes/novo/

- `page.tsx` — metadata — renders form (~215 tok)

## app/(app)/compras/

- `error.tsx` — ErroDeCompras (~172 tok)
- `loading.tsx` — CarregandoCompras (~45 tok)
- `page.tsx` — metadata (~435 tok)

## app/(app)/configuracoes/

- `page.tsx` — RF-004/RF-005 e #130: Dono edita negócio; qualquer membro gerencia o vínculo do assistente. (~1203 tok)

## app/(app)/entregas/

- `loading.tsx` — CarregandoEntregas (~44 tok)
- `page.tsx` — metadata (~458 tok)

## app/(app)/equipe/

- `page.tsx` — metadata (~218 tok)

## app/(app)/estoque/

- `page.tsx` — metadata (~987 tok)

## app/(app)/financeiro/

- `page.tsx` — metadata (~681 tok)

## app/(app)/financeiro/custos-indiretos/

- `page.tsx` — metadata (~582 tok)

## app/(app)/financeiro/custos-indiretos/[id]/editar/

- `page.tsx` — metadata — renders form (~611 tok)

## app/(app)/financeiro/custos-indiretos/novo/

- `page.tsx` — metadata — renders form (~355 tok)

## app/(app)/fornecedores/

- `loading.tsx` — CarregandoFornecedores (~46 tok)
- `page.tsx` — metadata (~402 tok)

## app/(app)/fornecedores/[id]/editar/

- `page.tsx` — metadata — renders form (~321 tok)

## app/(app)/fornecedores/novo/

- `page.tsx` — metadata — renders form (~226 tok)

## app/(app)/hoje/

- `loading.tsx` — Carregando (~45 tok)
- `page.tsx` — metadata (~874 tok)

## app/(app)/insumos/

- `page.tsx` — RF-101 e RF-104: lista de insumos. Todo membro vê; custo só para quem edita o catálogo (seção 8.4). (~504 tok)

## app/(app)/insumos/[id]/

- `page.tsx` — RF-101 e RF-103: edição. A embalagem volta na unidade base (g, ml ou un), que é o que o banco guarda. (~1032 tok)

## app/(app)/insumos/novo/

- `page.tsx` — RF-101: cadastro. Quem só vê o catálogo volta para a lista. (~378 tok)

## app/(app)/insumos/precos/

- `page.tsx` — RF-110: preços em lote. Só Dono e Gerente (seção 8.4). (~347 tok)

## app/(app)/listas-compras/[id]/

- `loading.tsx` — Carregando (~45 tok)
- `page.tsx` — metadata (~498 tok)

## app/(app)/onboarding/

- `page.tsx` — RF-003: onboarding do negócio. Os dados vêm da sessão; o layout do app já mostra o shell. (~444 tok)

## app/(app)/pacotes/

- `page.tsx` — metadata (~399 tok)

## app/(app)/pacotes/[id]/editar/

- `page.tsx` — metadata — renders form (~579 tok)

## app/(app)/pacotes/novo/

- `page.tsx` — metadata — renders form (~358 tok)

## app/(app)/pedidos/

- `loading.tsx` — Carregando (~42 tok)
- `page.tsx` — metadata (~544 tok)

## app/(app)/pedidos/[id]/

- `loading.tsx` — Carregando (~45 tok)
- `page.tsx` — metadata (~328 tok)

## app/(app)/pedidos/[id]/editar/

- `page.tsx` — metadata — renders form (~668 tok)

## app/(app)/pedidos/novo/

- `page.tsx` — metadata — renders form (~702 tok)

## app/(app)/producao/

- `loading.tsx` — Carregando (~45 tok)
- `page.tsx` — metadata (~1337 tok)

## app/(app)/produtos/

- `loading.tsx` — Carregando (~42 tok)
- `page.tsx` — metadata (~416 tok)

## app/(app)/produtos/[id]/

- `page.tsx` — metadata — renders form (~1348 tok)

## app/(app)/produtos/novo/

- `page.tsx` — metadata — renders form (~429 tok)

## app/(app)/receitas/

- `page.tsx` — metadata (~362 tok)

## app/(app)/receitas/[id]/

- `page.tsx` — metadata — renders form (~882 tok)

## app/(app)/receitas/nova/

- `page.tsx` — metadata — renders form (~390 tok)

## app/(app)/recorrencias/

- `page.tsx` — Pagina (~1190 tok)

## app/(autenticacao)/cadastro/

- `page.tsx` — metadata — renders form (~159 tok)

## app/(autenticacao)/convites/[token]/

- `page.tsx` — metadata (~295 tok)

## app/(autenticacao)/esqueci-senha/

- `page.tsx` — metadata — renders form (~131 tok)

## app/(autenticacao)/login/

- `page.tsx` — metadata — renders form (~136 tok)

## app/(autenticacao)/redefinir-senha/

- `page.tsx` — metadata — renders form (~135 tok)

## app/(autenticacao)/verificar-email/

- `page.tsx` — metadata (~133 tok)

## app/(folha)/

- `layout.tsx` — Shell mínimo para folhas de leitura/impressão (RF-511): autentica o tenant, (~261 tok)

## app/(folha)/producao/foco/

- `page.tsx` — metadata (~1236 tok)

## app/(folha)/producao/imprimir/

- `page.tsx` — metadata (~1153 tok)

## app/(plataforma)/admin/

- `layout.tsx` — LayoutDaPlataforma (~114 tok)
- `page.tsx` — metadata (~522 tok)

## app/(plataforma)/admin/negocios/[id]/

- `page.tsx` — metadata (~368 tok)

## app/(plataforma)/admin/planos/

- `page.tsx` — metadata (~233 tok)

## app/(vitrine)/[slug]/checkout/

- `page.tsx` — PaginaCheckout (~481 tok)

## app/api/assistente/v1/acoes/

- `route.ts` — Next.js API route (~186 tok)

## app/api/assistente/v1/acoes/[id]/cancelar/

- `route.ts` — Next.js API route (~96 tok)

## app/api/assistente/v1/acoes/[id]/confirmar/

- `route.ts` — Next.js API route (~96 tok)

## app/api/assistente/v1/acoes/[id]/desfazer/

- `route.ts` — Next.js API route (~96 tok)

## app/api/assistente/v1/alertas/

- `route.ts` — Next.js API route (~100 tok)

## app/api/assistente/v1/auditoria/

- `route.ts` — Next.js API route (~136 tok)

## app/api/assistente/v1/compras/nfce/

- `route.ts` — POST /api/assistente/v1/compras/nfce — busca a NFC-e no portal SEFAZ-SP pela URL do QR. (~176 tok)

## app/api/assistente/v1/entregas/

- `route.ts` — Next.js API route (~153 tok)

## app/api/assistente/v1/estoque/

- `route.ts` — Next.js API route (~169 tok)

## app/api/assistente/v1/hoje/

- `route.ts` — Next.js API route (~148 tok)

## app/api/assistente/v1/listas-compras/

- `route.ts` — Next.js API route (~132 tok)

## app/api/assistente/v1/listas-compras/[id]/

- `route.ts` — Next.js API route (~126 tok)

## app/api/assistente/v1/margens/

- `route.ts` — Next.js API route (~171 tok)

## app/api/assistente/v1/pedidos/

- `route.ts` — Next.js API route (~172 tok)

## app/api/assistente/v1/pedidos/[numero]/

- `route.ts` — Next.js API route (~152 tok)

## app/api/assistente/v1/producao/

- `route.ts` — Next.js API route (~161 tok)

## app/api/assistente/v1/resumos-diarios/

- `route.ts` — GET /api/assistente/v1/resumos-diarios?canal=telegram — só vínculos com opt-in. (~207 tok)

## app/api/assistente/v1/vinculos/

- `route.ts` — POST /api/assistente/v1/vinculos — consome código de vínculo (n8n → Pratio). Sem CSRF. (~379 tok)

## app/api/auth/cadastro/

- `route.ts` — RF-001: cadastro self-service. Cria usuário + tenant em trial e já abre a sessão. (~327 tok)

## app/api/auth/convites/[token]/

- `route.ts` — Next.js API route (~422 tok)

## app/api/auth/esqueci-senha/

- `route.ts` — Resposta idêntica exista o e-mail ou não (sem enumeração de contas). (~208 tok)

## app/api/auth/login/

- `route.ts` — RF-002: login. Limite por IP+e-mail (tentativas de senha) e por IP (varredura de e-mails). (~346 tok)

## app/api/auth/logout/

- `route.ts` — Next.js API route (~232 tok)

## app/api/auth/redefinir-senha/

- `route.ts` — Next.js API route (~155 tok)

## app/api/auth/reenviar-verificacao/

- `route.ts` — Next.js API route (~179 tok)

## app/api/auth/renovar/

- `route.ts` — Renovação silenciosa em navegação: o `proxy.ts` manda para cá quando o access token expirou. (~378 tok)

## app/api/auth/trocar-senha/

- `route.ts` — Next.js API route (~181 tok)

## app/api/auth/verificar-email/

- `route.ts` — Next.js API route (~151 tok)

## app/api/cron/auditoria-assistente/

- `route.ts` — Next.js API route (~224 tok)

## app/api/cron/coleta-mercados/

- `route.ts` — Next.js API route (~247 tok)

## app/api/cron/ifood-polling/

- `route.ts` — Polling de reserva (~5 min). Agendar no n8n com CRON_SECRET (Hobby não tem cron sub-diário). (~638 tok)

## app/api/cron/recorrencias/

- `route.ts` — Next.js API route (~242 tok)

## app/api/cron/trial-e-inadimplencia/

- `route.ts` — Next.js API route (~260 tok)

## app/api/health/

- `route.ts` — Next.js API route: GET (~116 tok)

## app/api/mcp/

- `route.ts` — Next.js API route: GET, POST, DELETE (~668 tok)

## app/api/v1/alertas-inflacao/[id]/dispensar/

- `route.ts` — Next.js API route (~184 tok)

## app/api/v1/assinatura/

- `route.ts` — Next.js API route (~115 tok)

## app/api/v1/assinatura/cancelar/

- `route.ts` — Next.js API route (~117 tok)

## app/api/v1/assinatura/trocar-plano/

- `route.ts` — Next.js API route (~155 tok)

## app/api/v1/assistente/codigos/

- `route.ts` — POST /api/v1/assistente/codigos — gera código de vínculo para o usuário da sessão. (~160 tok)

## app/api/v1/assistente/tokens-mcp/

- `route.ts` — GET /api/v1/assistente/tokens-mcp — lista tokens MCP do tenant (Dono: todos; Gerente: próprios). (~318 tok)

## app/api/v1/assistente/tokens-mcp/[id]/

- `route.ts` — DELETE /api/v1/assistente/tokens-mcp/:id — revoga o token (efeito imediato). (~187 tok)

## app/api/v1/assistente/tokens-mcp/uso/

- `route.ts` — GET /api/v1/assistente/tokens-mcp/uso — últimas chamadas MCP do tenant (sem payload). (~179 tok)

## app/api/v1/assistente/uso/

- `route.ts` — Next.js API route (~190 tok)

## app/api/v1/assistente/uso/mensagens/

- `route.ts` — Next.js API route (~195 tok)

## app/api/v1/assistente/vinculos/

- `route.ts` — GET /api/v1/assistente/vinculos — vínculos ativos do tenant. (~137 tok)

## app/api/v1/assistente/vinculos/[id]/

- `route.ts` — PATCH /api/v1/assistente/vinculos/:id — liga/desliga resumo diário. (~279 tok)

## app/api/v1/cardapios/

- `route.ts` — Next.js API route (~258 tok)

## app/api/v1/cardapios/[id]/

- `route.ts` — Next.js API route (~365 tok)

## app/api/v1/cardapios/[id]/copiar/

- `route.ts` — Next.js API route (~218 tok)

## app/api/v1/cardapios/[id]/despublicar/

- `route.ts` — Next.js API route (~150 tok)

## app/api/v1/cardapios/[id]/etiquetas-pdf/

- `route.ts` — Next.js API route (~212 tok)

## app/api/v1/cardapios/[id]/etiquetas/

- `route.ts` — Next.js API route (~164 tok)

## app/api/v1/cardapios/[id]/ficha-semana-pdf/

- `route.ts` — Next.js API route (~209 tok)

## app/api/v1/cardapios/[id]/publicar/

- `route.ts` — Next.js API route (~189 tok)

## app/api/v1/categorias/

- `route.ts` — RF-104: categorias de insumo. Endpoint fora da seção 11.2 (registrado na ADR 0007). (~364 tok)

## app/api/v1/clientes/

- `route.ts` — Next.js API route (~280 tok)

## app/api/v1/clientes/[id]/

- `route.ts` — Next.js API route (~394 tok)

## app/api/v1/clientes/[id]/pacotes/

- `route.ts` — Next.js API route (~426 tok)

## app/api/v1/clientes/[id]/pacotes/[pacoteId]/

- `route.ts` — Next.js API route (~254 tok)

## app/api/v1/clientes/[id]/pedidos/

- `route.ts` — Next.js API route (~216 tok)

## app/api/v1/clientes/[id]/ultimo-pedido/

- `route.ts` — Next.js API route (~177 tok)

## app/api/v1/compras/

- `route.ts` — Next.js API route (~318 tok)

## app/api/v1/compras/[id]/

- `route.ts` — Next.js API route (~113 tok)

## app/api/v1/compras/[id]/cancelamento/

- `route.ts` — Next.js API route (~120 tok)

## app/api/v1/compras/[id]/recebimento/

- `route.ts` — Next.js API route (~147 tok)

## app/api/v1/compras/atualizar/

- `route.ts` — Next.js API route (~314 tok)

## app/api/v1/compras/comparativo/

- `route.ts` — Next.js API route (~198 tok)

## app/api/v1/compras/historico/

- `route.ts` — Next.js API route (~206 tok)

## app/api/v1/compras/ligacoes/

- `route.ts` — Next.js API route (~286 tok)

## app/api/v1/compras/listas/

- `route.ts` — Next.js API route (~143 tok)

## app/api/v1/compras/por-nota/

- `route.ts` — RF-806: confirma a revisão da nota — cria insumos novos e registra a compra. (~196 tok)

## app/api/v1/compras/sugestoes/

- `route.ts` — Next.js API route (~203 tok)

## app/api/v1/custos-indiretos/

- `route.ts` — Next.js API route (~391 tok)

## app/api/v1/custos-indiretos/[id]/

- `route.ts` — Next.js API route (~446 tok)

## app/api/v1/custos-indiretos/[id]/historico/

- `route.ts` — Next.js API route (~154 tok)

## app/api/v1/entregas/

- `route.ts` — Next.js API route (~216 tok)

## app/api/v1/entregas/[id]/

- `route.ts` — Next.js API route (~218 tok)

## app/api/v1/equipe/

- `route.ts` — Next.js API route (~151 tok)

## app/api/v1/equipe/[id]/

- `route.ts` — Next.js API route (~166 tok)

## app/api/v1/equipe/convites/

- `route.ts` — Next.js API route (~183 tok)

## app/api/v1/estoque/insumos/

- `route.ts` — Next.js API route (~234 tok)

## app/api/v1/estoque/movimentacoes/

- `route.ts` — Next.js API route (~268 tok)

## app/api/v1/estoque/produtos/

- `route.ts` — Next.js API route (~245 tok)

## app/api/v1/estoque/produtos/movimentacoes/

- `route.ts` — Next.js API route (~262 tok)

## app/api/v1/financeiro/fechamento/

- `route.ts` — Next.js API route (~257 tok)

## app/api/v1/financeiro/margens/

- `route.ts` — Next.js API route (~165 tok)

## app/api/v1/financeiro/resumo/

- `route.ts` — Next.js API route (~164 tok)

## app/api/v1/fornecedores/

- `route.ts` — Next.js API route (~533 tok)

## app/api/v1/ia/importar-insumos/

- `route.ts` — IA.1 (#51): extrai propostas de insumos e preços para revisão humana antes de gravar. (~373 tok)

## app/api/v1/ia/importar-nota/

- `route.ts` — RF-806: leitura assistida de nota de compra por foto (proposta editável). (~485 tok)

## app/api/v1/ia/ocr-rotulo/

- `route.ts` — RF-108 / RF-1101 (IA.2 #52): OCR de rótulo nutricional gerando proposta editável. (~430 tok)

## app/api/v1/insumos/

- `route.ts` — RF-101 e RF-104: listagem por cursor. Qualquer membro lista; custo só para quem edita o catálogo. (~340 tok)

## app/api/v1/insumos/[id]/

- `route.ts` — RF-101 e RF-103: edição. Mudança de preço entra no histórico e na auditoria. (~431 tok)

## app/api/v1/insumos/[id]/alergenicos/

- `route.ts` — Next.js API route (~229 tok)

## app/api/v1/insumos/[id]/formulario/

- `route.ts` — Next.js API route (~234 tok)

## app/api/v1/insumos/[id]/historico-preco/

- `route.ts` — Next.js API route (~198 tok)

## app/api/v1/insumos/[id]/medidas/

- `route.ts` — Next.js API route (~424 tok)

## app/api/v1/insumos/[id]/nutricao/

- `route.ts` — Next.js API route (~407 tok)

## app/api/v1/insumos/formulario/

- `route.ts` — Next.js API route (~211 tok)

## app/api/v1/insumos/importacao/

- `route.ts` — Next.js API route (~315 tok)

## app/api/v1/insumos/importacao/rotulo/

- `route.ts` — RF-108 / RF-1101: cadastra o insumo e os nutrientes extraídos do rótulo. (~530 tok)

## app/api/v1/insumos/precos/

- `route.ts` — RF-110: atualização de preços em lote (seção 11.2: `PATCH /v1/insumos/precos`). (~218 tok)

## app/api/v1/insumos/referencias/

- `route.ts` — Next.js API route (~193 tok)

## app/api/v1/integracoes/ifood/

- `route.ts` — Next.js API route (~186 tok)

## app/api/v1/integracoes/ifood/mapeamentos/

- `route.ts` — Next.js API route (~373 tok)

## app/api/v1/listas-compras/

- `route.ts` — RF-504: abre a versão mais recente do período (200) ou gera a primeira (201). Com `novaVersao: true` (~266 tok)

## app/api/v1/listas-compras/[id]/

- `route.ts` — RF-504: lê o snapshot da lista. Cozinha recebe a lista sem nenhum campo de custo (D50). (~336 tok)

## app/api/v1/listas-compras/[id]/pdf/

- `route.ts` — RF-508: PDF monocromático do snapshot da lista. Só autenticado; Cozinha recebe um PDF sem custo (D50). (~276 tok)

## app/api/v1/listas-compras/[id]/texto/

- `route.ts` — RF-508: texto pronto para copiar ou WhatsApp, do snapshot e sem custo para Cozinha (D50). Sem envio automático. (~226 tok)

## app/api/v1/negocio/

- `route.ts` — RF-005: leitura da configuração do negócio da sessão (Dono). (~315 tok)

## app/api/v1/negocio/config-financeira/

- `route.ts` — Next.js API route (~258 tok)

## app/api/v1/negocio/logo/

- `route.ts` — Em desenvolvimento, serve o logo local do tenant da sessão (substitui a antiga rota pública). (~1143 tok)

## app/api/v1/negocio/marca.css/

- `route.ts` — Next.js API route: GET (~164 tok)

## app/api/v1/negocio/modulos/

- `route.ts` — RF-004: liga e desliga módulos opcionais. Só o Dono altera. (~180 tok)

## app/api/v1/negocio/onboarding/

- `route.ts` — RF-003: conclui a configuração inicial (nome, endereço, tipo e padrões). Uma única vez. (~193 tok)

## app/api/v1/negocio/slug-disponivel/

- `route.ts` — RF-003: o endereço (slug) está livre? Usado enquanto o produtor digita no onboarding. (~167 tok)

## app/api/v1/nutricao/ficha-semana-pdf/

- `route.ts` — Next.js API route (~182 tok)

## app/api/v1/nutricao/previa/

- `route.ts` — Next.js API route (~477 tok)

## app/api/v1/pacotes/alertas/

- `route.ts` — Next.js API route (~187 tok)

## app/api/v1/pacotes/modelos/

- `route.ts` — Next.js API route (~302 tok)

## app/api/v1/pacotes/modelos/[id]/

- `route.ts` — Next.js API route (~340 tok)

## app/api/v1/pedidos/

- `route.ts` — Next.js API route (~313 tok)

## app/api/v1/pedidos/[id]/

- `route.ts` — Next.js API route (~290 tok)

## app/api/v1/pedidos/[id]/cancelar/

- `route.ts` — Next.js API route (~192 tok)

## app/api/v1/pedidos/[id]/desconto/

- `route.ts` — Next.js API route (~196 tok)

## app/api/v1/pedidos/[id]/duplicar/

- `route.ts` — Next.js API route (~192 tok)

## app/api/v1/pedidos/[id]/etiqueta-pdf/

- `route.ts` — Next.js API route (~324 tok)

## app/api/v1/pedidos/[id]/ifood/cancelar/

- `route.ts` — Next.js API route (~228 tok)

## app/api/v1/pedidos/[id]/ifood/confirmar/

- `route.ts` — Next.js API route (~173 tok)

## app/api/v1/pedidos/[id]/ifood/despachar/

- `route.ts` — Next.js API route (~173 tok)

## app/api/v1/pedidos/[id]/ifood/iniciar-preparo/

- `route.ts` — Next.js API route (~172 tok)

## app/api/v1/pedidos/[id]/ifood/motivos-cancelamento/

- `route.ts` — Next.js API route (~169 tok)

## app/api/v1/pedidos/[id]/ifood/pronto/

- `route.ts` — Next.js API route (~171 tok)

## app/api/v1/pedidos/[id]/mensagem/

- `route.ts` — Next.js API route (~196 tok)

## app/api/v1/pedidos/[id]/notificacoes/

- `route.ts` — Next.js API route (~193 tok)

## app/api/v1/pedidos/[id]/pagamentos/

- `route.ts` — Next.js API route (~189 tok)

## app/api/v1/pedidos/[id]/pagamentos/[pagamentoId]/estornar/

- `route.ts` — Next.js API route (~199 tok)

## app/api/v1/pedidos/[id]/recibo/

- `route.ts` — Next.js API route (~212 tok)

## app/api/v1/pedidos/[id]/status/

- `route.ts` — Next.js API route (~220 tok)

## app/api/v1/pedidos/etiquetas-pdf/

- `route.ts` — Next.js API route (~535 tok)

## app/api/v1/plataforma/integracoes/ifood/conexoes/

- `route.ts` — Next.js API route (~234 tok)

## app/api/v1/plataforma/negocios/

- `route.ts` — Next.js API route (~159 tok)

## app/api/v1/plataforma/negocios/[id]/

- `route.ts` — Next.js API route (~106 tok)

## app/api/v1/plataforma/negocios/[id]/assinatura/

- `route.ts` — Next.js API route (~156 tok)

## app/api/v1/plataforma/negocios/[id]/auditoria/

- `route.ts` — Next.js API route (~201 tok)

## app/api/v1/plataforma/negocios/[id]/creditos/

- `route.ts` — Next.js API route (~233 tok)

## app/api/v1/plataforma/piloto/

- `route.ts` — Next.js API route (~144 tok)

## app/api/v1/plataforma/piloto/[id]/

- `route.ts` — Next.js API route (~206 tok)

## app/api/v1/plataforma/planos/

- `route.ts` — Next.js API route (~104 tok)

## app/api/v1/plataforma/planos/[id]/

- `route.ts` — Next.js API route (~198 tok)

## app/api/v1/plataforma/suporte/

- `route.ts` — Next.js API route (~345 tok)

## app/api/v1/plataforma/webhooks/

- `route.ts` — Next.js API route (~104 tok)

## app/api/v1/plataforma/webhooks/[id]/reprocessar/

- `route.ts` — Next.js API route (~152 tok)

## app/api/v1/producao/

- `route.ts` — RF-502: necessidade planejada por produto e data. Dono/Gerente com custo; Cozinha sem custo (D50). (~223 tok)

## app/api/v1/producao/marcacoes/

- `route.ts` — RF-509: grava a marcação leve de produzido (sem Estoque, sem baixa). (~214 tok)

## app/api/v1/producao/necessidades/

- `route.ts` — RF-503: necessidade bruta por insumo, embalagens e custo estimado (custo só Dono/Gerente, D50). (~224 tok)

## app/api/v1/producao/ordens/

- `route.ts` — Next.js API route (~231 tok)

## app/api/v1/producao/ordens/[id]/itens/

- `route.ts` — Next.js API route (~150 tok)

## app/api/v1/producao/ordens/lote/

- `route.ts` — RF-510: gera as ordens diárias dos dias do período de uma vez (só com Estoque). (~171 tok)

## app/api/v1/produtos/

- `route.ts` — Next.js API route (~310 tok)

## app/api/v1/produtos/[id]/

- `route.ts` — Next.js API route (~353 tok)

## app/api/v1/produtos/[id]/alergenicos/

- `route.ts` — Next.js API route (~381 tok)

## app/api/v1/produtos/[id]/duplicar/

- `route.ts` — Next.js API route (~167 tok)

## app/api/v1/produtos/[id]/etiqueta-pdf/

- `route.ts` — Next.js API route (~600 tok)

## app/api/v1/produtos/[id]/ficha-pdf/

- `route.ts` — Next.js API route (~213 tok)

## app/api/v1/produtos/[id]/nutricao/

- `route.ts` — Next.js API route (~307 tok)

## app/api/v1/produtos/[id]/recalcular/

- `route.ts` — Next.js API route (~210 tok)

## app/api/v1/produtos/[id]/rotulagem/

- `route.ts` — Next.js API route (~157 tok)

## app/api/v1/produtos/simular-preco/

- `route.ts` — Next.js API route (~172 tok)

## app/api/v1/receitas/

- `route.ts` — Next.js API route (~278 tok)

## app/api/v1/receitas/[id]/

- `route.ts` — Next.js API route (~378 tok)

## app/api/v1/receitas/[id]/calculo/

- `route.ts` — Next.js API route (~198 tok)

## app/api/v1/receitas/[id]/duplicar/

- `route.ts` — Next.js API route (~174 tok)

## app/api/v1/receitas/[id]/nutricao/

- `route.ts` — Next.js API route (~310 tok)

## app/api/v1/recorrencias/

- `route.ts` — Next.js API route (~142 tok)

## app/api/webhooks/ifood/

- `route.ts` — Webhook único do iFood (app centralizado). (~550 tok)

## app/api/webhooks/pagamentos/

- `route.ts` — Next.js API route (~155 tok)

## app/privacidade/

- `page.tsx` — metadata (~692 tok)

## app/termos/

- `page.tsx` — metadata (~549 tok)

## components/assinatura/

- `controles-da-assinatura.tsx` — ControlesDaAssinatura — uses useRouter, useState (~489 tok)

## components/auth/

- `casca-auth.tsx` — Moldura das telas públicas de autenticação (template `login-card`, seção 21.6). (~380 tok)
- `confirmacao-de-email.tsx` — Confirma o e-mail ao abrir o link (POST; o link em si não altera nada ao ser pré-carregado). (~464 tok)
- `erro-do-formulario.tsx` — Aplica no RHF os erros de campo devolvidos pela API (422) e devolve o texto geral, se houver. (~207 tok)
- `formulario-cadastro.tsx` — Valores do formulário: `aceiteTermos` começa falso; o Zod só aceita `true`. (~1023 tok)
- `formulario-esqueci-senha.tsx` — FormularioEsqueciSenha — renders form — uses useState (~676 tok)
- `formulario-login.tsx` — FormularioLogin — renders form — uses useRouter, useSearchParams, useState (~669 tok)
- `formulario-redefinir-senha.tsx` — FormularioRedefinirSenha — renders form — uses useSearchParams, useState (~724 tok)

## components/cardapios/

- `aviso-alergenicos-checkout.tsx` — AvisoAlergenicosCheckout (~323 tok)
- `cartao-cardapio.tsx` — Card mobile de cardápio com ações no menu (RF-301). (~722 tok)
- `checkout-publico.tsx` — CheckoutPublico (~2882 tok)
- `endereco-do-checkout.tsx` — EnderecoDoCheckout (~472 tok)
- `formulario-cardapio.tsx` — horaLocal (~3253 tok)
- `lista-de-cardapios.tsx` — formatarPeriodo — renders table — uses useRouter, useState, useCallback (~2241 tok)
- `vitrine-cardapio.tsx` — hoje (~2118 tok)

## components/clientes/

- `detalhe-do-cliente.tsx` — formatarDataHora (~3409 tok)
- `editor-de-enderecos.tsx` — OPCOES_UF (~1359 tok)
- `formulario-cliente.tsx` — ENDERECO_VAZIO (~3552 tok)
- `historico-de-pedidos.tsx` — HistoricoDePedidosCliente — renders table (~1276 tok)
- `lista-de-clientes.tsx` — ListaDeClientes — renders table — uses useCallback (~2189 tok)

## components/compras/

- `formatacao.ts` — Exports formatarPrecoDeExibicao, formatarDataCurta, formatarPercentual (~188 tok)
- `lista-ligacoes.tsx` — ListaLigacoes — renders table (~1020 tok)
- `painel-compras.tsx` — CLASSE_SELECT — renders table (~3379 tok)
- `tabela-comparativo.tsx` — CelulaMercado — renders table (~851 tok)
- `tipos.ts` — Exports PrecoExibicao, MercadoComparativo, ItemComparativo, FonteComparativo + 3 more (~369 tok)

## components/comuns-v2/

- `esqueleto-de-lista.tsx` — Esqueleto de carregamento das rotas no kit novo. (~133 tok)

## components/comuns/

- `abas-de-formulario.tsx` — AbasDeFormulario (~407 tok)
- `autocomplete-de-referencia.tsx` — normalizar (~348 tok)
- `campo-moeda.tsx` — Valor em CENTAVOS (inteiro). (~267 tok)
- `campo-texto.tsx` — TextInput do Astryx ligado ao React Hook Form; o erro do Zod aparece em `status` (seção 21.8). (~379 tok)
- `cartao-de-lista.tsx` — Card genérico para listas no celular (Fase 1.1). (~619 tok)
- `confirmacao-destrutiva.tsx` — Confirmação modal para excluir/desativar/anonimizar (padrão do formulário canônico). (~305 tok)
- `empty-state-filtro.tsx` — Empty state para busca/filtro sem resultados (Fase 1.4). (~190 tok)
- `empty-state-primeiro-uso.tsx` — Empty state para primeiro uso (Fase 1.4). (~222 tok)
- `erros-de-campo.ts` — Erro ligado a um campo do formulário. `campo` é o caminho do dado (ex.: "itens.0.quantidade"). (~539 tok)
- `esqueleto-de-lista.tsx` — Esqueleto de carregamento reutilizável para listas e páginas dinâmicas (seção 12). (~176 tok)
- `legenda-de-status.tsx` — LegendaDeStatus (~244 tok)
- `linha-de-valor.tsx` — Linha "rótulo … valor" dos painéis de resumo (custo, preço, total). (~176 tok)
- `paginacao-de-lista.tsx` — Total filtrado no servidor; não use o tamanho da página atual. (~402 tok)
- `painel-de-formulario.tsx` — Ações secundárias do cabeçalho (ex.: Voltar). (~1562 tok)
- `resumo-de-erros.tsx` — Falha sem campo (rede, regra de negócio). Aparece no mesmo resumo, sem link. (~614 tok)
- `resumo-fixo.tsx` — Rodapé fixo com resumo financeiro ou de estado + ação principal (seção 21, Onda 1). (~311 tok)
- `seletor-de-cliente.tsx` — Inclui a opção “Sem cliente” (filtro de genéricos). (~1248 tok)
- `tabela-paginada.tsx` — Tabela com fatiamento local e Pagination do Astryx (bloco PaginationWithTable). (~392 tok)
- `use-filtros-da-url.ts` — Mantém a consulta da lista no histórico para recarga e voltar/avançar. (~422 tok)
- `use-paginacao-por-cursor.test.tsx` — TelaDeTeste (~1572 tok)
- `use-paginacao-por-cursor.ts` — Exports PaginaComCursor, usePaginacaoPorCursor (~1223 tok)

## components/configuracoes/

- `custos-indiretos.tsx` — Redirecionamento: custos indiretos saíram de Configurações para o Financeiro (RF-906 / ADR 0075). (~278 tok)
- `formulario-configuracoes.tsx` — Seção que contém o campo com erro (para levar o produtor até ele). (~1696 tok)
- `painel-configuracoes.tsx` — Só o Dono edita negócio e preços; os demais veem só o Assistente. (~1559 tok)
- `partes-secao-mcp.tsx` — dataLocal — renders table (~2021 tok)
- `partes-uso-assistente.tsx` — numero — renders table (~1965 tok)
- `secao-assistente.tsx` — rotuloCanal — renders table (~1776 tok)
- `secao-integracao-ifood.tsx` — rotuloStatus — renders table (~1779 tok)
- `secao-mcp.tsx` — SecaoMcp — renders table (~2378 tok)
- `secao-precos-margem.tsx` — SecaoPrecosMargem (~1172 tok)
- `secao-uso-assistente.tsx` — SecaoUsoAssistente (~2237 tok)
- `secoes.tsx` — Dados do negócio: nome, endereço e tipo são somente leitura aqui (mudam só no onboarding). (~2750 tok)
- `upload-de-logo.tsx` — Upload imediato do logo, isolado do formulário textual para evitar reenviar arquivo ao salvar configurações. (~914 tok)

## components/entregas/

- `agenda-de-entregas.tsx` — LEGENDA_PEDIDO (~2186 tok)
- `cartao-item-entrega.tsx` — CartaoItemEntrega (~1005 tok)

## components/equipe/

- `pagina-do-convite.tsx` — PaginaDoConvite — uses useRouter, useState, useEffect (~532 tok)
- `painel-da-equipe.tsx` — opcoesDePapel — renders table — uses useState (~2285 tok)

## components/estoque/

- `campos-do-lote.tsx` — CamposDoLote (~291 tok)
- `compras-registradas.tsx` — centavos — renders modal — uses useState, useEffect (~3456 tok)
- `conferencia-de-compra.tsx` — STATUS_COMPRA (~2449 tok)
- `etapas-do-estoque.test.ts` (~282 tok)
- `etapas-do-estoque.ts` — IDs das regiões de PainelDeFormulario, na ordem da operação. (~283 tok)
- `gerenciar-item-de-estoque.tsx` — Formulário de um item selecionado na lista: mínimo, movimentação e histórico. (~3071 tok)
- `importacao-assistida-ia.tsx` — ImportacaoAssistidaIA — uses useState (~1646 tok)
- `importacao-de-nota.tsx` — RF-806: revisão humana da foto da nota antes de entrar no estoque. (~2824 tok)
- `linha-da-revisao-da-nota.tsx` — LinhaDaRevisaoDaNota (~1223 tok)
- `lista-de-saldos.tsx` — Lista pesquisável de saldos: entrada do painel de estoque (RF-801/805). (~2125 tok)
- `lista-do-estoque.tsx` — ListaDoEstoque — renders table (~616 tok)
- `lotes-de-estoque.tsx` — OPCOES (~1305 tok)
- `metricas-do-item-de-estoque.tsx` — rotulosDeMovimento (~661 tok)
- `ocr-rotulo-insumo.tsx` — formatarNumeroOuVazio — uses useState (~1605 tok)
- `painel-de-estoque.tsx` — Painel de estoque: lista de saldos, gestão do item, compras e importação da nota. (~2093 tok)
- `revisao-da-nota.ts` — Exports InsumoDaRevisao, LinhaRevisao, UNIDADES_DA_NOTA, centavosDaNota + 2 more (~927 tok)
- `seletor-de-item-de-estoque.tsx` — Autocomplete do estoque: busca no servidor para não depender da página carregada. (~771 tok)

## components/financeiro/

- `fechamento-do-periodo.tsx` — FechamentoDoPeriodo (~687 tok)
- `painel-financeiro.tsx` — formatarPercentual — renders table (~1840 tok)

## components/financeiro/custos-indiretos/

- `formulario-custo-indireto.tsx` — FormularioCustoIndireto (~1698 tok)
- `lista-de-custos-indiretos.tsx` — rotuloCategoria — renders table (~1825 tok)

## components/fornecedores/

- `formulario-fornecedor.tsx` — FormularioFornecedor — renders form — uses useRouter, useState (~1747 tok)
- `lista-de-fornecedores.tsx` — ListaDeFornecedores — renders table — uses useCallback (~1873 tok)

## components/hoje/

- `acoes-rapidas-de-hoje.tsx` — Barra de ações do Hoje: um primário, no máximo dois secundários e o resto em "Mais". (~558 tok)
- `alertas-de-inflacao.tsx` — pontosPercentuais (~2076 tok)
- `cartoes-de-hoje.tsx` — Quatro cartões clicáveis do Hoje (RF-501). O financeiro só aparece quando o servidor entrega. (~950 tok)
- `grafico-proximos-dias.tsx` — Gráfico de unidades dos próximos 7 dias (#149) com tabela equivalente (WCAG 1.1.1). (~805 tok)
- `linha-do-tempo-de-entregas.tsx` — Linha do tempo das entregas/retiradas do dia (#149). (~1843 tok)
- `painel-de-hoje.tsx` — Painel "Hoje" (RF-501): saudação, KPIs, "Precisa de você" e demais seções. (~1416 tok)
- `precisa-de-voce.tsx` — Caixa única de urgências do Hoje (RF-501 / RF-807). (~2195 tok)
- `secao-de-producao.tsx` — "O que produzir": necessidade planejada pelos pedidos do dia, não quantidade produzida (RF-502). (~1142 tok)
- `secao-do-painel.tsx` — Bloco do painel "Hoje": título, apoio opcional, ação opcional e o conteúdo (RF-501). (~279 tok)
- `secao-financeira.tsx` — Pagamentos dos pedidos do dia. O critério fica visível para que ninguém some o parcial duas vezes. (~338 tok)
- `secoes-de-pedidos.tsx` — Entregas e retiradas do dia, ordenadas pela janela combinada. (~110 tok)
- `seletor-de-data.tsx` — Troca o dia do painel pela URL (`?data=`), que é o que o servidor lê no fuso do negócio. (~302 tok)
- `tempo-no-estagio.tsx` — Mostra "há X min" para tempo no estágio (Fase 3.6). (~276 tok)

## components/insumos/

- `abas-de-importacao.tsx` — ABAS — uses useState (~429 tok)
- `ajustes-do-insumo.tsx` — AjustesDoInsumo — uses useState (~1573 tok)
- `campos-do-insumo.tsx` — Aba Cadastro: nome, tipo, categoria e criação rápida de categoria. (~2000 tok)
- `dialogo-de-impacto.tsx` — DialogoDeImpacto — renders table, modal (~1112 tok)
- `formatacao.ts` — Centavos inteiros para "R$ 12,00". (~279 tok)
- `formulario-insumo.tsx` — Presente na edição; ausente no cadastro. (~2846 tok)
- `formulario-nutricional.tsx` — UNIDADE (~1190 tok)
- `historico-de-preco.tsx` — data — renders table, chart — uses useCallback (~1010 tok)
- `importar-csv.tsx` — colunas — renders table, modal — uses useState (~1223 tok)
- `importar-foto-do-rotulo.tsx` — ImportarFotoDoRotulo — uses useState (~872 tok)
- `lista-de-insumos.tsx` — A tabela genérica exige linhas com índice de string; o item tipado continua sendo a fonte. (~2710 tok)
- `navegar-para-lista.ts` — A navegação completa descarta a lista em cache após uma gravação. (~84 tok)
- `precos-em-lote.tsx` — Quando há mais insumos ativos do que a tela mostra de uma vez. (~1724 tok)
- `resumo-nutricional.tsx` — estado (~558 tok)

## components/listas-compras/

- `acoes-de-compartilhamento.tsx` — Compartilhamento assistido (RF-508): o texto e o PDF vêm do servidor já sem custo para a Cozinha (D50). (~594 tok)
- `dialogo-nova-versao.tsx` — "Gerar nova lista" é sempre explícito (ADR 0015): recalcula pelos pedidos e preços de agora e cria (~800 tok)
- `itens-da-lista.tsx` — Itens com chamada em andamento: o checkbox espera a resposta da API. (~1137 tok)
- `receber-itens-da-lista.tsx` — ReceberItensDaLista — uses useRouter, useState (~786 tok)
- `tela-da-lista.tsx` — Lista de compras (RF-504/508): snapshot do momento da geração, marcação otimista de "comprado" e (~1782 tok)
- `tipos.ts` — Lista de compras como `GET /api/v1/listas-compras/{id}` devolve (custos só para Dono e Gerente, D50). (~316 tok)

## components/marca/

- `logo-do-negocio.tsx` — Logo do tenant com iniciais como fallback, usado em superfícies públicas e autenticadas. (~134 tok)
- `logo-pratio.tsx` — Logo do Pratio com cloche laranja e wordmark verde. (~391 tok)

## components/nutricao/

- `painel-do-rotulo.tsx` — PainelDoRotulo (~1984 tok)
- `previa-nutricional.tsx` — NOMES (~711 tok)

## components/onboarding/

- `checklist-de-ativacao.tsx` — Checklist de ativação com progresso real do catálogo (RF-003). (~589 tok)
- `formulario-onboarding.tsx` — RF-003: onboarding em dois passos (negócio, depois o checklist). Layout do template `form-wizard-vertical`, sem a régua lateral. (~2726 tok)

## components/pacotes/

- `formulario-modelo-pacote.tsx` — Selecionar “Todas” limpa o resto; escolher um item específico remove “Todas”. (~2331 tok)
- `lista-de-modelos-pacote.tsx` — ListaDeModelosPacote — renders table (~1609 tok)
- `painel-pacotes-do-cliente.tsx` — METODOS (~1294 tok)

## components/pedidos/

- `acao-etiquetas-do-dia.tsx` — Etiquetas de expedição dos pedidos do dia. RF-506. (~386 tok)
- `acao-imprimir-etiqueta.tsx` — Etiqueta de expedição do pedido (visual da marca). RF-506. (~317 tok)
- `acoes-de-status.tsx` — Barra fixa com a próxima etapa principal do pedido (RF-403, Onda 1). (~470 tok)
- `acoes-do-pedido.tsx` — Orquestra as ações do detalhe do pedido mantendo a próxima etapa fixa no rodapé (RF-402–412). (~2027 tok)
- `acoes-ifood.tsx` — AcoesIfood (~1280 tok)
- `botao-copiar-pix.tsx` — RF-311: copia o código Pix copia e cola. Copiar não confirma nada; o pagamento é conferido pelo negócio. (~217 tok)
- `cartao-do-pedido.tsx` — Card operacional: quem é, o que leva, e o próximo passo sem abrir o pedido. (~1090 tok)
- `cliente-do-pedido.tsx` — Na edição o cliente é fixo. (~1384 tok)
- `detalhe-do-pedido.tsx` — ETAPAS (~2883 tok)
- `dialogo-cancelamento.tsx` — Diálogo destrutivo de confirmação com motivo obrigatório (RF-408). (~732 tok)
- `dialogo-motivo-cancelamento.tsx` — Motivo obrigatório antes de cancelar a partir do quadro (RF-408). (~504 tok)
- `entrega-do-pedido.tsx` — Passo 4 do pedido: onde e quando entregar, e observações. Abaixo do trabalho principal. (~976 tok)
- `formulario-pedido.tsx` — Pedido manual do painel (RF-401), no layout desktop do ADR 0038: (~4106 tok)
- `itens-do-pedido.tsx` — Passo 2 do pedido: produtos e quantidades. A lista de itens rola na própria região. (~1364 tok)
- `kanban-em-abas.tsx` — No celular, uma etapa por vez, com o mesmo card e a mesma gravação do quadro (RF-402, RF-403). (~799 tok)
- `lista-de-pedidos.tsx` — PAGAMENTOS — renders table (~4145 tok)
- `painel-desconto.tsx` — Aplicação de desconto em seção recolhível (RF-410). (~634 tok)
- `painel-pagamento.tsx` — Registro e estorno de pagamentos recolhidos por padrão para manter o detalhe enxuto (RF-404). (~1216 tok)
- `pedido-linha.ts` — Pedido como a listagem (`GET /api/v1/pedidos`) devolve, usado pela tabela e pelo kanban (RF-402). (~936 tok)
- `periodo-dos-pedidos.test.ts` — Declares HOJE (~386 tok)
- `periodo-dos-pedidos.ts` — Mesma leitura no servidor e no cliente, para a primeira página não piscar outro conjunto. (~555 tok)
- `pix-do-pedido.tsx` — Exibe Pix com QR Code e botão de copiar (Fase 2.6, RF-311). (~570 tok)
- `quadro-kanban.tsx` — Distância (px) que o ponteiro precisa percorrer para um clique virar arrasto. (~2005 tok)
- `resumo-do-pedido.tsx` — Só ao criar: o pedido começa pendente por padrão. (~1291 tok)
- `totais-do-pedido.test.ts` — Declares bolo (~531 tok)
- `totais-do-pedido.ts` — null = genérico; preenchido = personalizado (#167). (~750 tok)
- `use-movimento-do-pedido.ts` — Arrasto, menu e atalho de avanço compartilham a mesma gravação de status. (~846 tok)
- `validacao-pedido.test.ts` — Declares base (~370 tok)
- `validacao-pedido.ts` — Validação no envio, espelhando `esquemaCriarPedido`, com texto de correção em pt-BR (ADR 0038). (~1112 tok)

## components/plataforma/

- `acoes-da-assinatura.tsx` — PLANOS (~2521 tok)
- `aviso-de-suporte.tsx` — AvisoDeSuporte — uses useRouter, useState (~319 tok)
- `consumo-creditos-negocio.tsx` — ROTULO_TIPO — renders table (~2201 tok)
- `detalhe-do-negocio.tsx` — ROTULO_STATUS (~2852 tok)
- `lista-de-planos.tsx` — MODULOS (~1474 tok)
- `metricas-do-produto.tsx` — percentual (~510 tok)
- `painel-do-piloto.tsx` — COLUNAS_PIX — renders table — uses useRouter, useState (~1973 tok)
- `tabela-de-negocios.tsx` — formatadorData — renders table (~1292 tok)
- `timeline-do-negocio.tsx` — formatador (~810 tok)

## components/producao/

- `acao-gerar-lista.tsx` — Gera (ou reabre) a lista de compras do período (RF-504). Se já existe lista para o mesmo período e (~514 tok)
- `acao-gerar-ordens-periodo.tsx` — RF-510: gera as ordens diárias do período (até 7 dias) de uma vez. (~644 tok)
- `acao-imprimir-producao.tsx` — Abre a folha enxuta de impressão do período aberto (RF-511). (~232 tok)
- `acao-modo-foco.tsx` — Abre o modo foco de um dia (RF-505/803, #150). (~209 tok)
- `acoes-da-folha.tsx` — Ações da pré-visualização: imprimir pelo diálogo do navegador e voltar. (~260 tok)
- `filtros-de-producao.tsx` — Filtros da tela de produção. O período vai para a URL; o servidor recalcula com os mesmos critérios da API. (~903 tok)
- `folha-de-producao.tsx` — Conteúdo da folha de impressão (RF-511): uma coluna, densa, sem chrome. (~935 tok)
- `marcacao-produzido.tsx` — Controle de marcação leve (RF-509): quantidade por produto/dia sem Estoque. (~1117 tok)
- `necessidades-por-categoria.tsx` — O que comprar na Produção (RF-503 / #144): faltantes no topo, cobertos recolhidos. (~1660 tok)
- `ordem-do-dia.tsx` — ROTA — uses useState (~1454 tok)
- `painel-detalhe-produto.tsx` — Painel lateral com pedidos de origem, ficha técnica e insumos do cartão selecionado (RF-502/RF-505, #145). (~1472 tok)
- `produtos-planejados.tsx` — Necessidade planejada por produto: uma coluna por dia do período e total no fim (RF-502, #145). (~868 tok)
- `quadro-por-dia.tsx` — Quadro de produção por dia (RF-502/RF-505, #145). (~1800 tok)
- `tela-de-producao.tsx` — Produção planejada do período e o que comprar (RF-502 a RF-505 / #144, #145). (~2100 tok)
- `tipos.ts` — Formato das respostas de `/api/v1/producao` e `/necessidades` usado pelas telas (campos de custo só  (~480 tok)

## components/producao/modo-foco/

- `cartao-foco-produto.tsx` — Cartão grande do modo foco: planejado, produzido, −/+, marcar pronto e ficha (#150). (~1047 tok)
- `ficha-no-foco.tsx` — Ficha técnica em gaveta no modo foco (#150). (~479 tok)
- `tela-modo-foco.tsx` — Modo foco de um dia: cartões grandes, −/+, ficha e conclusão com baixa (#150). (~2652 tok)
- `tipos.ts` — Presente quando há ordem do dia (Estoque). (~175 tok)

## components/produtos/

- `composicao-do-produto.tsx` — Passo 2: composição com busca no servidor (insumos + receitas). (~2416 tok)
- `composicao.test.ts` — Declares farinha (~589 tok)
- `composicao.ts` — Insumo ou receita que pode entrar na composição; `unidade` é a unidade base dele (G, ML ou UN). (~674 tok)
- `etapas-do-produto.test.ts` (~305 tok)
- `etapas-do-produto.ts` — Ordem das abas do formulário de produto (ADR 0038 + nutrição + rótulo). (~492 tok)
- `formulario-produto.tsx` — Só para hidratar o seletor na edição; não vai na API. (~4298 tok)
- `lista-de-produtos.tsx` — ListaDeProdutos — renders table (~3200 tok)
- `lista-ordenavel-de-ingredientes.tsx` — Lista dos ingredientes do rótulo (RF-212). A ordem impressa vem da quantidade (maior → menor); sem r (~569 tok)
- `resumo-alergenicos.tsx` — nomes (~2077 tok)
- `resumo-do-preco.tsx` — Passo 3: custo e preço com demonstrativo por item e, nas receitas, o detalhe interno. (~1776 tok)
- `resumo-nutricional-produto.tsx` — UNIDADE (~2341 tok)
- `revisao-alergenicos.test.ts` — Declares revisao (~552 tok)
- `revisao-alergenicos.ts` — Preenche todos os alergênicos com Contém; só preserva Pode conter / Não contém já definidos. (~611 tok)
- `secao-nutricional-produto.tsx` — SecaoNutricionalProduto (~1717 tok)
- `use-persistencia-do-produto.ts` — Persiste o produto e, na criação, avança para a etapa pedida sem voltar à aba 1. (~1049 tok)
- `validacao-produto.test.ts` — Declares item (~481 tok)
- `validacao-produto.ts` — Validação no envio, com o texto que diz como corrigir (GOV.UK, ADR 0038). (~1072 tok)

## components/receitas/

- `custo-da-receita.test.ts` — Declares farinha (~1288 tok)
- `custo-da-receita.ts` — Rendimento útil (descontada a perda) na unidade base: g, ml ou un. (~2254 tok)
- `etapas-da-receita.test.ts` (~328 tok)
- `etapas-da-receita.ts` — Ordem das abas do formulário de receita (ADR 0038 + nutrição). (~429 tok)
- `formulario-receita.tsx` — Cadastro e edição de receita (RF-203, RF-204), no painel desktop do ADR 0038: (~3533 tok)
- `itens-da-receita.tsx` — Passo 2: itens da receita, com medida caseira, quantidade bruta e ordem; a lista rola na própria região. (~2502 tok)
- `lista-de-receitas.tsx` — ListaDeReceitas — renders table (~2303 tok)
- `resumo-da-receita.tsx` — Passo 3: custo da receita ao vivo, ao lado dos itens, com Salvar sempre à vista no desktop (ADR 0038 (~650 tok)
- `secao-nutricao-receita.tsx` — Etapa 3: resumo nutricional persistido e prévia opcional ao editar itens. (~711 tok)
- `secao-trabalho-receita.tsx` — Etapa 2: itens da receita, rendimento derivado e salvar para continuar. (~1252 tok)
- `usar-persistencia-da-receita.ts` — Persiste a receita na etapa de itens e atualiza custo/nutrição sem sair da tela. (~1016 tok)
- `use-persistencia-da-receita.ts` — Persiste a receita na etapa de itens e atualiza custo/nutrição sem sair da tela. (~1114 tok)
- `validacao-receita.test.ts` — Declares item (~262 tok)
- `validacao-receita.ts` — Validação no envio, espelhando `esquemaReceita`, com texto que diz como corrigir (ADR 0038). (~829 tok)

## components/recorrencias/

- `painel-recorrencias.tsx` — frequencias — uses useRouter, useState (~3171 tok)

## components/shell/

- `carregando.tsx` — Carregando (~74 tok)
- `icones-de-navegacao.ts` — Ícones exibidos quando o menu lateral está recolhido (só ícone). (~274 tok)
- `navegacao-inferior.tsx` — Atalhos fixos no rodapé do celular (seção 21.6). O menu completo continua na gaveta lateral. (~682 tok)
- `navegacao.ts` — Cookie (não sensível) com a preferência de menu lateral recolhido; lido no servidor para não piscar  (~1513 tok)
- `preferencia-do-menu.ts` — Dinâmico: só chamar dentro de <Suspense>, junto da leitura da sessão. (~168 tok)
- `shell-autenticado.tsx` — Lê a sessão (dinâmico: precisa estar dentro de <Suspense>) e monta o shell do produtor. (~536 tok)
- `shell-da-plataforma.tsx` — ShellDaPlataforma (~270 tok)
- `shell-do-app.tsx` — Preferência salva do menu lateral (cookie); começa recolhido quando verdadeira. (~1737 tok)

## components/ui/

- `badge.tsx` — badgeVariants (~546 tok)
- `tabs.tsx` — Tabs (~990 tok)

## docs/

- `arquivo-issues-github-2026-12-04.md` — Arquivo das issues do GitHub — Pratio (~84268 tok)
- `busca-e-analise-de-mercados.md` — Busca e análise de preços de mercado (~5619 tok)
- `documentacao-do-sistema.md` — Pratio — Documentação do sistema (~15750 tok)
- `manual-de-modulos.md` — Pratio — Manual dos módulos (~7075 tok)
- `modulos-e-funcionalidades.md` — Pratio — Módulos e funcionalidades (~9267 tok)
- `produto-saas.md` — Pratio — SaaS para Produtores Independentes de Alimentos (Documento de Produto e Arquitetura) (~57951 tok)
- `rastreabilidade.md` — Rastreabilidade `RF-xxx → arquivos → testes` (~15992 tok)
- `revisao-estoque-e-compras.md` — Revisão de estoque e compras (RF-801, RF-802 e RF-804) (~929 tok)
- `revisao-m0-m7.md` — Revisão de implementação M0–M7 (~783 tok)

## docs/decisoes/

- `0001-bootstrap-e-divergencias-de-ambiente.md` — 0001 — Bootstrap do projeto e divergências de ambiente (~559 tok)
- `0002-prisma-7-divergencias.md` — 0002 — Prisma 7: divergências do bootstrap (~308 tok)
- `0003-sentry-11.md` — 0003 — Sentry 11: API diferente do esperado (~227 tok)
- `0004-autenticacao-s0.md` — 0004 — Autenticação da S0: tokens, CSRF, rate limit (~646 tok)
- `0005-isolamento-de-tenant.md` — 0005 — Isolamento de tenant: client bruto, extension e teste de vazamento (~439 tok)
- `0006-s1-onboarding-configuracoes.md` — 0006 — S1: onboarding, configurações e módulos (RF-003 a RF-005) (~854 tok)
- `0007-s2-insumos.md` — 0007 — S2: insumos, categorias e preço em lote (RF-101 a RF-104, RF-110) (~1210 tok)
- `0008-s3-receitas-produtos-preco.md` — 0008 — S3: receitas, produtos e preço (RF-201 a RF-206, RF-208 e RF-214) (~695 tok)
- `0009-tema-pratio.md` — ADR 0009 — Tema visual do Pratio (~205 tok)
- `0010-s4-pedidos-cliente-minimo.md` — 0010 — S4: pedidos e cliente mínimo (~834 tok)
- `0011-s5-cardapio-vitrine-publica.md` — 0011 — S5: cardápios, vitrine pública e checkout (~417 tok)
- `0012-retrocesso-de-status-e-menu-lateral.md` — 0012. Retrocesso de status do pedido e menu lateral colapsável (~407 tok)
- `0013-marca-por-tenant.md` — 0013 — Marca por tenant antes da S6 (~327 tok)
- `0014-s6-producao-lista-compras.md` — 0014 — Contratos de produção e compras da S6 (~422 tok)
- `0015-s6-versao-e-snapshot-da-lista.md` — 0015 — Versão, chave e snapshot da lista de compras (S6.3) (~519 tok)
- `0016-s7-clientes-lgpd-entregas.md` — 0016 — S7: clientes completos, LGPD/marketing e agenda de entregas (~983 tok)
- `0017-e2e-fora-do-gate-e-cobranca-adiada.md` — 0017 — E2E fora do gate de entrega e cobrança (S8) adiada (~578 tok)
- `0018-s5-pix-estatico-rf-311.md` — 0018 — Pix estático com QR e copia e cola (RF-311) (~964 tok)
- `0019-rf-008-convites-equipe.md` — ADR 0019 — Convites de equipe por link (RF-008) (~293 tok)
- `0020-historico-e-csv-de-insumos.md` — 0020 — Histórico e CSV de insumos (~191 tok)
- `0021-sinal-e-saldo.md` — 0021 — Sinal e saldo (RF-413) (~173 tok)
- `0022-fornecedores-custos-e-medidas.md` — 0022 — Fornecedores, custos indiretos e medidas caseiras (~283 tok)
- `0023-estoque-manual-de-insumos.md` — 0023 — Estoque manual de insumos (RF-801/RF-802) (~210 tok)
- `0024-compras-registradas.md` — 0024 — Compras registradas (RF-804) (~352 tok)
- `0025-ordens-de-producao.md` — 0025 · Ordem diária e baixa de insumos (RF-505 e RF-803) (~282 tok)
- `0026-estoque-de-produtos-prontos.md` — 0026 · Estoque de produtos prontos (RF-805, RF-408) (~243 tok)
- `0027-estoque-na-lista-de-compras.md` — 0027 · Saldo na lista de compras (RF-504, RF-801, #44) (~202 tok)
- `0028-painel-financeiro-e-margens.md` — 0028 · Painel financeiro e margens (RF-901/902, #45) (~328 tok)
- `0029-backoffice-do-piloto.md` — 0029 · Backoffice do piloto fechado (RF-010, #27) (~295 tok)
- `0030-metricas-do-produto.md` — 0030 · Métricas de produto (#37, seção 17) (~173 tok)
- `0031-privacidade-do-cliente.md` — 0031 · Atendimento a solicitações de clientes (RF-703, #30) (~184 tok)
- `0032-trial-e-consulta-de-assinatura.md` — 0032 · Trial e consulta de assinatura (RF-006, #22) (~218 tok)
- `0033-uso-e-limites-do-plano.md` — 0033 · Contadores de uso e limites (RF-007, #24) (~202 tok)
- `0034-cobranca-fase-1b-asaas.md` — ADR 0034 — Cobrança da Fase 1b com Asaas sandbox (~435 tok)
- `0035-deploy-vercel-hobby-neon.md` — 0035 — Deploy do piloto na Vercel Hobby com Neon Free (~581 tok)
- `0036-taco-licenca-e-redistribuicao.md` — ADR 0036 — Licença e redistribuição da TACO (~602 tok)
- `0037-rotulagem-nutricional-mvp.md` — ADR 0037 — Rotulagem nutricional no MVP (~579 tok)
- `0038-painel-desktop-formularios.md` — ADR 0038 — Formulários de produto, receita e pedido densos para desktop (~1211 tok)
- `0038-selos-comerciais-nutricionais.md` — ADR 0038 — Selos comerciais de nutrição na vitrine (~255 tok)
- `0039-selos-comerciais-nutricionais.md` — ADR 0039 — Selos comerciais de nutrição na vitrine (~255 tok)
- `0040-paginacao-e-formularios-do-backoffice.md` — ADR 0040 — Paginação e formulários do backoffice (~566 tok)
- `0041-estoque-com-autocomplete.md` — ADR 0041 — Estoque com autocomplete e abas (~438 tok)
- `0042-kanban-padrao-e-transicoes-livres.md` — 0042 — Kanban padrão e transições livres de status (~383 tok)
- `0043-provedor-ia-e-registro-uso.md` — ADR 0043 — Provedor de IA, registro de uso e guardrails (Fase 2) (~486 tok)
- `0044-openrouter-ia-assistiva.md` — ADR 0044 — OpenRouter para IA assistiva (~509 tok)
- `0045-tokenrouter-fallback-rate-limit.md` — ADR 0045 — TokenRouter como fallback de rate limit da IA (~324 tok)
- `0046-nutricao-massa-e-volume-misturados.md` — ADR 0046 — Nutrição com itens em massa e volume (~212 tok)
- `0047-dados-nutricionais-do-seed-demo.md` — ADR 0047 — Origem dos dados nutricionais do seed de demonstração (~317 tok)
- `0048-viabilidade-jota-no-next-16.md` — ADR 0048 — Viabilidade do Jota no Next.js 16 (RF-402) (~564 tok)
- `0049-shadcn-no-piloto-de-pedidos.md` — ADR 0049 — shadcn/ui no piloto de pedidos (RF-402) (~151 tok)
- `0050-receitas-como-padrao-do-backoffice.md` — ADR 0050 — Receitas como módulo de referência do backoffice (~827 tok)
- `0051-etiqueta-colorida-com-marca.md` — ADR 0051 — Etiqueta colorida com a marca do negócio (~195 tok)
- `0052-importacao-de-insumo-por-foto.md` — ADR 0052 — Importação de insumo por foto (~183 tok)
- `0053-exclusao-na-listagem.md` — ADR 0053 — Exclusão com confirmação na listagem (~267 tok)
- `0053-pedidos-no-padrao-do-painel.md` — ADR 0053 — Pedidos no padrão visual do painel (~392 tok)
- `0054-lista-de-saldos-do-estoque.md` — ADR 0054 — Lista de saldos do estoque (~290 tok)
- `0055-importacao-de-nota-de-compra.md` — ADR 0055 — Importação de nota de compra por foto (~297 tok)
- `0056-seed-reutilizavel-e-ids-por-slug.md` — 0056 — Seed de tenant reutilizável e IDs de compra por slug (~402 tok)
- `0057-geracao-de-pedidos-recorrentes.md` — ADR 0057 — Geração de pedidos recorrentes (~147 tok)
- `0058-alertas-inflacao-insumo.md` — 0058 — Alertas de alta no custo dos insumos (~263 tok)
- `0059-remocao-da-vitrine-publica.md` — 0059 — Remoção da vitrine pública (~463 tok)
- `0060-assistente-api-prototipo-n8n.md` — 0060 — API do assistente (protótipo n8n, só leitura) (~322 tok)
- `0061-lotes-e-validade-no-estoque.md` — ADR 0061 — Lotes e validade no estoque (~278 tok)
- `0062-conferencia-no-recebimento-de-compras.md` — ADR 0062 — Conferência no recebimento de compras (~316 tok)
- `0063-correcoes-revisao-da-gabs.md` — ADR 0063 — Correções da revisão Da Gabs (#124) (~316 tok)
- `0064-estoque-minimo-na-lista-de-compras.md` — ADR 0064 — Estoque mínimo na lista de compras (~171 tok)
- `0065-auditoria-de-mensagens-do-assistente.md` — ADR 0065 — Auditoria de mensagens do assistente (~216 tok)
- `0066-marcacao-de-compras-confirmada-no-assistente.md` — ADR 0066 — Marcação de compras confirmada no assistente (~170 tok)
- `0067-hoje-e-producao-desktop.md` — 0067 — Hoje e Produção com o desktop como referência (~358 tok)
- `0068-impressao-da-producao.md` — 0068 — Impressão da produção pelo navegador (~359 tok)
- `0068-status-de-pedido-no-assistente.md` — 0068 — Status do pedido confirmado no assistente (~180 tok)
- `0069-hoje-linha-do-tempo-e-grafico.md` — 0069 — Linha do tempo e gráfico dos 7 dias no Hoje (~332 tok)
- `0069-pagamento-no-assistente.md` — 0069 — Pagamento do pedido confirmado no assistente (~136 tok)
- `0070-marcacao-leve-de-producao.md` — 0070 — Marcação leve de produção sem Estoque (~287 tok)
- `0071-status-de-pedido-no-assistente.md` — 0071 — Status do pedido confirmado no assistente (~180 tok)
- `0072-pagamento-no-assistente.md` — 0072 — Pagamento do pedido confirmado no assistente (~136 tok)
- `0073-ordens-de-producao-do-periodo.md` — 0073 — Ordens de produção do período de uma vez (~262 tok)
- `0074-modo-foco-de-producao.md` — 0074 — Modo foco de produção em tela cheia (~252 tok)
- `0075-custos-indiretos-e-fechamento.md` — 0075 — Custos indiretos com vigência e fechamento do período (~349 tok)
- `0076-revisao-de-alergenicos-quando-invalidar.md` — 0076 — Revisão de alergênicos: quando invalidar (~373 tok)
- `0077-margem-sobre-o-preco.md` — 0077 — Margem sobre o preço (sem markup por enquanto) (~295 tok)
- `0078-produto-personalizado-por-cliente.md` — 0078 — Produto personalizado por cliente (~310 tok)
- `0079-etiqueta-marca-e-prazo.md` — 0079 — Etiqueta com marca, prazo em destaque e porções calculadas (~427 tok)
- `0080-etiqueta-por-pedido.md` — 0080 — Etiqueta por pedido (expedição com marca) (~262 tok)
- `0081-pacotes-prepagos.md` — 0081 — Pacotes pré-pagos com saldo de unidades (~500 tok)
- `0083-compra-por-foto-no-assistente.md` — ADR 0083 — Compra por foto/texto no assistente (Fatia 1) (~513 tok)
- `0086-detalhe-negocio-e-gestao-assinatura.md` — 0086 — Detalhe do negócio e gestão de assinatura (RF-010) (~330 tok)
- `0087-ocr-somark-e-agente-nfce-sefaz.md` — ADR 0087 — OCR Somark + agente NFC-e SEFAZ no assistente (~422 tok)
- `0088-integracao-ifood-app-centralizado.md` — ADR 0088 — Integração iFood como app centralizado (~430 tok)
- `0089-whatsapp-como-canal-do-assistente.md` — ADR 0089 — WhatsApp como segundo canal do assistente (~366 tok)
- `0090-mcp-nativo-token-e-auditoria-de-origem.md` — ADR 0090 — MCP nativo: token por usuário e auditoria de origem (~1100 tok)
- `0098-mcp-catalogo-leitura-expandida.md` — ADR 0098 — MCP: catálogo de leitura expandida (#213, RF-1308) (~350 tok)
- `0104-monitor-de-precos-de-mercado.md` — 0104 — Monitor de preços públicos de mercado em Salto (~710 tok)
- `0106-comparativo-com-sugestao-pendente.md` — 0106 — Comparativo de mercado mostra a sugestão enquanto a ligação está pendente (~285 tok)
- `0111-analise-precos-cli.md` — 0111 — Relatório de preços coletados na CLI (~299 tok)
- `0112-uso-e-comparacao-de-tokens-ia.md` — 0112 — Uso e comparação de tokens de IA (~648 tok)
- `0113-ia-mercado-vercel-ai-gateway.md` — 0113 — IA de mercado no Vercel AI Gateway (~376 tok)
- `0114-analise-lista-alimentos-cli.md` — 0114 — Análise de preços da lista de alimentos na CLI (~318 tok)
- `0115-mcp-contrato-cardapio-comparativo-lista.md` — ADR 0115 — MCP: contrato, cardápio, comparativo, lista e atalhos (#233) (~414 tok)
- `astryx-spike.md` — Spike técnico do design system Astryx (seção 21.10) (~1928 tok)
- `README.md` — Project documentation (~3097 tok)

## docs/integracoes/

- `assistente-whatsapp-n8n.md` — Assistente no WhatsApp via n8n (piloto) (~689 tok)
- `ifood-polling-n8n.md` — Polling iFood via n8n (piloto) (~183 tok)
- `ifood-sandbox.md` — Como obter sandbox / credenciais iFood (~278 tok)
- `mcp.md` — Integração MCP nativa do Pratio (~1464 tok)

## docs/padroes/

- `backoffice-crud.md` — Padrão de CRUD do backoffice (referência: receitas) (~1642 tok)
- `prompt-alinhar-modulo-ao-crud.md` — Prompt — alinhar módulo ao CRUD canônico (receitas) (~3463 tok)

## lib/

- `prisma.ts` — Client Prisma BRUTO (sem isolamento de tenant). (~381 tok)

## lib/auth/

- `assistente.test.ts` — Declares request (~546 tok)
- `assistente.ts` — Contexto de leitura do assistente (Telegram, WhatsApp ou MCP). (~1756 tok)
- `mcp.test.ts` — Declares ContextoMcp (~1166 tok)
- `mcp.ts` — Contexto sintético para escrita M2: sem VinculoCanal. (~2922 tok)
- `tokens.ts` — userId (~1242 tok)

## lib/config/

- `env.ts` — Segredo compartilhado com o n8n (header X-Pratio-Assistente-Segredo). Mín. 32 caracteres. (~744 tok)
- `modelos-mensagem.ts` — Modelos padrão de mensagem por evento (seção 9.5). São copiados para o tenant (~416 tok)
- `planos.test.ts` — Declares codigos (~226 tok)
- `planos.ts` — Valor em centavos. HIPÓTESE (seção 13, D3): validar com produtores reais na Fase 0. (~337 tok)

## lib/domain/

- `alergenicos.test.ts` — Declares ComponenteAlergenico (~1191 tok)
- `alergenicos.ts` — Quantidade na unidade base (g, ml ou un), para ordenar o rótulo do maior para o menor. (~1479 tok)
- `catalogo-nutrientes.ts` — Exports CATALOGO_NUTRIENTES, ChaveDeNutriente, UnidadeDeCatalogo, metadadosDoNutriente (~987 tok)
- `coleta-mercado.test.ts` — Declares agora (~388 tok)
- `coleta-mercado.ts` — Decide se o cron diário retoma, inicia o ciclo semanal ou não faz nada. (~258 tok)
- `custos-indiretos-rotulos.ts` — Exports ROTULO_CATEGORIA_CUSTO, OPCOES_CATEGORIA_CUSTO (~165 tok)
- `entregas.test.ts` — ItemEntregaAgenda: item (~1170 tok)
- `entregas.ts` — Status exibido na agenda: pedido terminal manda (ENTREGUE). (~1391 tok)
- `etiqueta-do-pedido.test.ts` — Declares itens (~779 tok)
- `etiqueta-do-pedido.ts` — Limite do lote diário (mesmo teto das etiquetas de produto). (~1578 tok)
- `fechamento.test.ts` — Declares janeiro (~998 tok)
- `fechamento.ts` — Domínio puro do fechamento financeiro e vigência de custos indiretos (RF-906 / #165). (~1028 tok)
- `filtro-alimento-mercado.test.ts` (~345 tok)
- `filtro-alimento-mercado.ts` — Lê um arquivo de lista: um alimento por linha, ignorando vazio e comentário. (~489 tok)
- `financeiro.test.ts` — Declares pedido (~689 tok)
- `financeiro.ts` — O arredondamento acumulado preserva o total de cada rateio em centavos. (~1249 tok)
- `hoje-linha-do-tempo.test.ts` — Declares base (~630 tok)
- `hoje-linha-do-tempo.ts` — Pedido mínimo para a linha do tempo do Hoje (RF-501 / #149). (~1673 tok)
- `hoje-previsao.test.ts` — Declares cheia (~336 tok)
- `hoje-previsao.ts` — Nome do dia da semana em português (calendário UTC da ISODateString). (~550 tok)
- `hoje-resumo.test.ts` (~510 tok)
- `hoje-resumo.ts` — Primeiro nome para saudação (ex.: "Maria Silva" → "Maria"). (~695 tok)
- `lista-compras-texto.test.ts` — ListaParaExportar: semCusto (~1020 tok)
- `lista-compras-texto.ts` — Texto e formatação da lista de compras (RF-508). Funções puras sobre a lista JÁ projetada por papel (~1362 tok)
- `marcacao-producao.test.ts` — Declares acima (~377 tok)
- `marcacao-producao.ts` — Validação pura da marcação leve de produção (RF-509 / D91). (~317 tok)
- `modulos.test.ts` — Declares comparacao (~276 tok)
- `modulos.ts` — Módulos que podem ser ligados ou desligados. O CORE (insumos, receitas, produtos, pedidos...) é semp (~618 tok)
- `nfce-sefaz-sp.test.ts` — Declares fixture (~622 tok)
- `nfce-sefaz-sp.ts` — NFC-e SP (portal SEFAZ): validação de URL, limpeza de HTML e extração determinística. (~1847 tok)
- `normalizar-proposta-da-nota.test.ts` (~700 tok)
- `normalizar-proposta-da-nota.ts` — Aceita centavos inteiros ou reais com decimais/vírgula. (~1770 tok)
- `nota-de-compra.test.ts` — Declares insumos (~494 tok)
- `nota-de-compra.ts` — Remove acentos e padroniza o nome para comparação. (~1057 tok)
- `nutricao.test.ts` — API routes: GET (15 endpoints) (~1622 tok)
- `nutricao.ts` — Calcula nutrientes sem banco ou efeitos colaterais. RF-209/RF-1001. (~2509 tok)
- `ordens-producao-lote.test.ts` — Declares ResultadoDoDiaNoLote (~510 tok)
- `ordens-producao-lote.ts` — Maior período (inclusive) para gerar ordens diárias de uma vez (RF-510). (~796 tok)
- `pacote.test.ts` — Declares elegiveis (~1173 tok)
- `pacote.ts` — Marcador de snapshot / UI para “todas” as opções elegíveis. (~1435 tok)
- `pagamento.test.ts` — Declares p (~276 tok)
- `pagamento.ts` — Exports statusPagamentoDoPedido, saldoDoPedido (~292 tok)
- `pedido.test.ts` — Declares itens (~412 tok)
- `pedido.ts` — Exports ItemFinanceiroPedido, subtotalDoPedido, EntradaDesconto, descontoEmCentavos + 5 more (~620 tok)
- `pendencias-nutricionais.test.ts` — Declares ordenadas (~355 tok)
- `pendencias-nutricionais.ts` — Exports PendenciaOrdenavel, intervaloDaSemana, cardapioCobreSemana, ordenarPendencias (~294 tok)
- `permissoes.ts` — Quem cadastra e altera insumos, receitas e produtos (seção 8.4). Cozinha só vê. (~987 tok)
- `porcoes-do-rotulo.test.ts` (~487 tok)
- `porcoes-do-rotulo.ts` — RF-1006 / #162: porções por embalagem a partir de peso ÷ porção (só em g). (~716 tok)
- `prazo-da-etiqueta.test.ts` (~359 tok)
- `prazo-da-etiqueta.ts` — RF-211 / #160: fabricação e validade em destaque no PDF. (~690 tok)
- `preco-mercado.test.ts` — Declares umKg (~399 tok)
- `preco-mercado.ts` — Converte reais (ex.: 5.99) para centavos inteiros. (~661 tok)
- `preco.test.ts` (~486 tok)
- `preco.ts` — Teto exclusivo da margem alvo: margem + taxa + imposto deve ser &lt; 100. (~850 tok)
- `previa-nutricional.test.ts` — Declares linhas (~271 tok)
- `previa-nutricional.ts` — Exports MACROS_DA_PREVIA, ValorDePrevia, LinhaDePrevia, compararMacros (~192 tok)
- `producao-foco.test.ts` (~375 tok)
- `producao-foco.ts` — URLs e regras puras do modo foco de produção (RF-505/803, #150). (~322 tok)
- `producao-impressao.test.ts` — Declares coluna (~1034 tok)
- `producao-impressao.ts` — Folha de impressão da produção (RF-511 / D93): só o necessário para a cozinha (~889 tok)
- `producao-quadro.test.ts` — Declares produtos (~1366 tok)
- `producao-quadro.ts` — Quadro de produção por dia com progresso (RF-502/RF-505, #145). (~1904 tok)
- `producao.test.ts` — PedidoParaProducao: pedido (~2414 tok)
- `producao.ts` — Produção planejada (RF-502, seção 10.11, ADR 0014): é a NECESSIDADE a partir dos pedidos, (~1827 tok)
- `produto.test.ts` (~450 tok)
- `produto.ts` — Unicidade de nome: genéricos entre si; personalizados só no mesmo cliente (D1 B / #167). (~529 tok)
- `robots-mercado.test.ts` — Declares regras (~262 tok)
- `robots-mercado.ts` — Prefixos e trechos que o adaptador não pode pedir. (~372 tok)
- `rotulagem.ts` — Exports EstadoNutrienteRotulagem, TipoProdutoRotulagem, EntradaRotulagem, BloqueioRotulagem + 2 more (~1322 tok)
- `rotulos.ts` — Verbo do botão que leva o pedido ao status. "Cancelado" nunca vira botão de avanço (RF-408). (~1006 tok)
- `selos-nutricionais.test.ts` — Declares base (~369 tok)
- `selos-nutricionais.ts` — 20% do VD de proteína da IN 75 (50 g). Selo comercial, não impresso no rótulo. (~385 tok)
- `slug.ts` — Rotas e nomes que não podem virar slug de tenant (seção 7.4). (~498 tok)
- `status-ifood.test.ts` — Declares criado (~306 tok)
- `status-ifood.ts` — Códigos/nomes de evento do iFood → status Pratio. (~493 tok)
- `status-pedido.test.ts` (~1126 tok)
- `status-pedido.ts` — Fluxo operacional do pedido (sem CANCELADO, que continua terminal). (~1329 tok)
- `sugestao-produto-mercado.test.ts` — Declares sugestoes (~157 tok)
- `sugestao-produto-mercado.ts` — Sugere produtos do mercado pelo nome do insumo. O usuário confirma depois. (~513 tok)
- `tamanho-pacote-mercado.test.ts` (~266 tok)
- `tamanho-pacote-mercado.ts` — Extrai o tamanho do pacote a partir do nome ou da página. (~418 tok)
- `uso-do-plano.test.ts` — Declares fuso (~333 tok)
- `uso-do-plano.ts` — Override do admin prevalece; `null` no override mantém o limite do plano (incl. ilimitado). (~251 tok)
- `uso-tokens-ia.test.ts` — Declares MedicaoUsoIA (~1406 tok)
- `uso-tokens-ia.ts` — Total informado pelo provedor, quando maior que entrada + saída (ex.: raciocínio). (~1792 tok)

## lib/http/

- `rota.ts` — Corpo JSON já lido (ou `undefined` quando não há corpo). (~1363 tok)

## lib/integrations/ia/

- `contratos.ts` — Valores nutricionais extraídos por OCR. (~1118 tok)
- `imagem-para-visao.test.ts` — Declares original (~221 tok)
- `imagem-para-visao.ts` — Lado máximo suficiente para ler cupom sem estourar tokens/tempo em modelos :free. (~275 tok)
- `provedor.ts` — Adapter HTTP compatível com APIs de Chat Completions (ex.: OpenAI). (~2766 tok)

## lib/integrations/ifood/

- `assinatura.test.ts` — Declares secret (~204 tok)
- `assinatura.ts` — Valida `X-IFood-Signature` (HMAC-SHA256 do body bruto com o client secret). (~186 tok)
- `cliente-ifood.ts` — API routes: GET (1 endpoints) (~1957 tok)
- `criptografia.ts` — AES-256-GCM: retorna `iv:tag:ciphertext` em base64. (~385 tok)
- `valores.test.ts` (~92 tok)
- `valores.ts` — Converte reais (decimal do iFood) para centavos com ROUND_HALF_UP. (~116 tok)

## lib/integrations/mercados/

- `adaptadores.ts` — Exports ADAPTADORES_MERCADO (~94 tok)
- `assistencia-mercado.test.ts` — URL_PUBLICA: interpretacao (~980 tok)
- `assistencia-mercado.ts` — Leitura assistida opt-in: Crawl4AI (robots.txt) + LLM gratuita do OpenRouter. (~2074 tok)
- `cliente-ia-mercado.ts` — Exports conteudoMensagemChatIA, corpoChatIaMercado (~286 tok)
- `http-mercado.test.ts` — Declares fetchFn (~284 tok)
- `http-mercado.ts` — API routes: GET (1 endpoints) (~661 tok)
- `ia-mercado.test.ts` — Declares configuracao (~574 tok)
- `ia-mercado.ts` — Configuração do Vercel AI Gateway para a CLI `--gateway`. Host travado em ai-gateway.vercel.sh. (~1002 tok)
- `openrouter-free.test.ts` — URL_PUBLICA: respostaOpenRouter, fetchFalso (~2999 tok)
- `openrouter-free.ts` — Configuração exclusiva do plano gratuito do OpenRouter; nenhum fallback TokenRouter/paid entra aqui. (~3391 tok)
- `openrouter-json-free.ts` — Consulta JSON estruturada. Padrão: modelos gratuitos do OpenRouter. (~1904 tok)
- `pague-menos.test.ts` — Declares html (~313 tok)
- `pague-menos.ts` — Exports extrairUrlsDoSitemapProdutos, extrairSitemapsDeProduto, extrairOfertaPagueMenos, adaptadorPa (~769 tok)
- `pipeline-ia-cli.test.ts` — Declares respostaOpenRouter (~2100 tok)
- `pipeline-ia-cli.ts` — Estágio 1 do motor CLI: usa IA gratuita para interpretar o texto da requisição, (~2554 tok)
- `sao-vicente.test.ts` — Declares html (~669 tok)
- `sao-vicente.ts` — Caminhos de subcategoria publicados no menu da loja. (~1646 tok)
- `tenda.test.ts` — Declares html (~523 tok)
- `tenda.ts` — Exports extrairUrlsSitemapTenda, extrairOfertaTenda, tendaExigeCepParaPreco, adaptadorTenda (~789 tok)
- `tipos.ts` — Tamanho lido na página pública/URL quando o nome sozinho não tem massa/volume. (~552 tok)
- `uso-openrouter.ts` — Converte custo em USD informado pelo OpenRouter para centavos de real (câmbio conservador 5,5). (~958 tok)

## lib/mcp/

- `tools-comum.ts` — Exports ANOTACAO_LEITURA, ANOTACAO_ESCRITA, ANOTACAO_DESTRUTIVA, ResultadoConsulta + 3 more (~781 tok)
- `tools-escrita.ts` — Tools de escrita M2 + compra JSON (RF-1303, RF-1305). (~2834 tok)
- `tools-leitura-catalogo.ts` — Tools de leitura do catálogo expandido (RF-1308 / #213). (~2328 tok)
- `tools-leitura-operacao.ts` — Produção, Pix e mensagem do catálogo expandido (RF-1308 / #213). (~933 tok)
- `tools-leitura.ts` — Tools de consulta read-only + agenda (RF-1301, RF-1302, RF-1304). (~2290 tok)
- `tools.ts` — Registra tools de consulta e escrita MCP (RF-1301–1308). (~143 tok)

## lib/observabilidade/

- `sentry-opcoes.ts` — Opções comuns do Sentry (cliente, servidor e edge). (~149 tok)

## lib/schemas/

- `assistente.ts` — POST /api/assistente/v1/compras/nfce — proxy da URL do QR SEFAZ-SP (n8n → Pratio). (~3028 tok)
- `cliente.ts` — Zod schemas: resultado, esquemaEnderecoCliente, esquemaCliente, esquemaAtualizarCliente + 2 more (~1486 tok)
- `compra-por-nota.test.ts` — Declares base (~567 tok)
- `compra.ts` — Confirmação da importação de nota (RF-806): vincula ou cria insumos e registra a compra. (~1010 tok)
- `compras-mercado.ts` — Zod schemas: esquemaFiltrosComparativo, esquemaFiltrosLigacoes, esquemaAtualizacaoMercado, esquemaLi (~526 tok)
- `custo-indireto.ts` — Zod schemas: esquemaCustoIndireto, esquemaAtualizarCustoIndireto, esquemaFiltrosCustosIndiretos (~679 tok)
- `estoque.ts` — Zod schemas: quantidade, esquemaMovimentacaoManual, esquemaMinimoEstoque, esquemaListaEstoque + 4 mo (~565 tok)
- `insumo.test.ts` — Declares base (~934 tok)
- `insumo.ts` — Quantidade com no máximo 3 casas (o banco guarda Decimal(12,3)). Compara em milésimos para evitar ru (~1108 tok)
- `marcacao-producao.ts` — Corpo de PUT /api/v1/producao/marcacoes (RF-509). (~218 tok)
- `mcp-catalogo.ts` — Zod schemas: cursor, id, esquemaMcpClientePedidos, esquemaMcpPacotesCliente + 13 more (~897 tok)
- `mcp.test.ts` — Declares compra (~1550 tok)
- `mcp.ts` — Objeto JSON livre devolvido em structuredContent. (~2756 tok)
- `negocio.test.ts` — onboardingValido: mensagens (~1754 tok)
- `negocio.ts` — Onboarding (RF-003): nome, endereço (slug) e tipo de operação. A unicidade do slug é checada no serv (~1469 tok)
- `nutricao.ts` — Zod schemas: valorNutricional, itemDePrevia, esquemaPreviaNutricional (~621 tok)
- `pacote.ts` — Zod schemas: metodo, esquemaFiltrosModelosPacote, esquemaVenderPacote, esquemaAbatimentoItem + 1 mor (~611 tok)
- `paginacao-do-estoque.test.ts` (~210 tok)
- `pedido-filtros.test.ts` (~99 tok)
- `pedido.ts` — Zod schemas: endereco, desconto, base, esquemaStatusPedido + 7 more (~1265 tok)
- `plataforma-assinatura.ts` — Zod schemas: codigoPlanoAdmin, dataIso, limiteOverride, esquemaOperacaoDeAssinatura + 4 more (~764 tok)
- `producao.test.ts` — Declares entrada (~1021 tok)
- `producao.ts` — Na query string chega "true"/"false"; no corpo JSON, booleano. Padrão: não incluir pendentes. (~931 tok)
- `produto.ts` — Zod schemas: item, itens, esquemaProduto, esquemaFiltrosProdutos + 1 more (~767 tok)
- `receita.ts` — Zod schemas: quantidade, item, esquemaReceita, esquemaFiltrosReceitas (~441 tok)

## lib/services/

- `alergenicos.ts` — R5 (#159): troca de itens na receita invalida os produtos que a usam (direto ou como sub-receita). (~2806 tok)
- `assinatura-saas.ts` — RF-006: cria ou atualiza a assinatura comercial. O Pro não é vendido enquanto seus módulos F2 não es (~2106 tok)
- `cardapios.ts` — Exports listarCardapios, listarProdutosParaCardapio, obterCardapio, criarCardapio + 5 more (~3094 tok)
- `cascata.ts` — Recalcula caches de receita e produto afetados dentro da mesma transação da mudança de insumo (RF-21 (~2720 tok)
- `compras-mercado-atualizacao.ts` — Disparo manual global: a coleta é compartilhada e só pode começar uma vez a cada 24 h. (~255 tok)
- `compras-mercado-comparativo.ts` — Falha antiga não esconde oferta gravada depois dela. (~2987 tok)
- `compras-mercado-selecao.test.ts` — Declares listaFindMany (~416 tok)
- `compras-mercado-selecao.ts` — Listas do tenant da sessão para filtrar o comparativo. (~563 tok)
- `compras-mercado.test.ts` — findMany: fonteFalha, insumoComLigacao, produtoFarinha (~1497 tok)
- `compras-mercado.ts` — Exports listarLigacoesDeMercado, salvarLigacaoDeMercado, sugerirProdutosDoMercado, listarHistoricoDe (~1524 tok)
- `compras-por-nota.ts` — RF-806: cria insumos novos da revisão e registra a compra no fluxo existente (ADR 0024). (~904 tok)
- `configuracao-do-negocio.ts` — Tela de configurações: dados do negócio, configuração e módulos do tenant da sessão. (~2313 tok)
- `consulta-de-lotes.ts` — Exports listarLotesDeEstoque, obterValidadeParaEtiqueta (~527 tok)
- `custos-indiretos.ts` — Soma os valores mensais vigentes no mês de `referencia` para custos ativos (rateio de precificação). (~2632 tok)
- `entregas.ts` — Atualiza uma entrega respeitando estritamente a máquina de estados de `Pedido` (seção 10.9). (~1881 tok)
- `estoque-insumos.ts` — RF-801/RF-802: saldo e histórico mudam na mesma transação, com repetição em conflito concorrente. (~2205 tok)
- `estoque-produtos.ts` — Exports listarEstoqueDeProdutos, obterItemDeEstoqueProduto, listarHistoricoDeProduto, salvarMinimoDe (~2575 tok)
- `etiqueta-colorida.ts` — Conteúdo estruturado no layout da referência (#163). (~2338 tok)
- `etiqueta-expedicao.ts` — Conteúdo da etiqueta de expedição do pedido (RF-506). (~1158 tok)
- `etiqueta-marca-comum.ts` — Chrome compartilhado da etiqueta 80 mm com marca (produto e pedido). (~904 tok)
- `etiquetas-de-pedido-pdf.ts` — Monta o conteúdo no contrato da etiqueta com marca (mesmo chrome do produto). (~1023 tok)
- `etiquetas-de-pedido.ts` — Formatos iguais aos da etiqueta de produto (visual/marca), conteúdo de expedição. (~2472 tok)
- `explicacao-nutricional.ts` — Exports explicarNutricao, simularComposicao (~1688 tok)
- `financeiro.ts` — RF-906: fechamento do período sem dupla contagem (custo direto + indiretos reais). (~1742 tok)
- `garantir-calculo-nutricional.ts` — Se o cache do produto está DESATUALIZADO, tenta recalcular antes de exibir ou validar o rótulo. (~154 tok)
- `hash-entrada-nutricional.ts` — Exports hashEntradaNutricional (~399 tok)
- `hoje.ts` — Painel "Hoje" (RF-501): o que produzir, comprar, entregar e receber numa data do fuso do negócio. (~3498 tok)
- `insumos-nutricao.ts` — Exports LinhaNutricionalDoInsumo, obterCadastroNutricional, sobrescreverNutrientesDoInsumo (~1904 tok)
- `marcacoes-producao.ts` — Marcação leve só existe sem o módulo Estoque (RF-509). (~1309 tok)
- `negocio.ts` — Dados básicos do negócio do tenant da sessão (a extension restringe o `Tenant` ao próprio id). (~255 tok)
- `nutricao.ts` — Marca caches derivados como obsoletos sem executar o recálculo dentro da transação de origem. RF-209 (~4881 tok)
- `onboarding.ts` — Verdadeiro com o marco no AuditLog, ou quando nome e endereço físico já estão preenchidos (seeds). (~1546 tok)
- `ordens-producao.ts` — RF-510: gera uma ordem diária por dia do período (≤ 7 dias). (~2354 tok)
- `pacotes-abatimento.ts` — Aplica abatimentos na mesma transação da criação do pedido. (~2664 tok)
- `pacotes-cliente.ts` — Exports projetarPacoteCliente, listarPacotesDoCliente, extratoDoPacote, venderPacote + 2 more (~2282 tok)
- `pacotes-modelos.ts` — Exports exigirGestaoDeModelosPacote, exigirOperacaoDePacote, listarModelosPacote, obterModeloPacote  (~2317 tok)
- `pacotes.ts` (~151 tok)
- `pagamentos-de-pedido.ts` — Exports aplicarRegistroDePagamento, aplicarEstornoDePagamento, registrarPagamento, estornarPagamento (~2179 tok)
- `pedidos-manutencao.ts` — Exports atualizarPedido, duplicarPedido, cancelarPedido (~3068 tok)
- `pedidos.ts` — Canal permanece extensível (ex.: IFOOD na #128). VITRINE só para histórico; não criar novos por esse (~5121 tok)
- `pendencias-nutricionais.ts` — Exports PendenciaNutricional, listarPendenciasNutricionais, listarPendenciasDeHoje (~743 tok)
- `privacidade-do-cliente.ts` — Exports anonimizarCliente (~1000 tok)
- `producao.ts` — Produção planejada e necessidades de insumos (RF-502/503, ADR 0014). Lê só pelo client do tenant, (~4033 tok)
- `produtos.ts` — Exports simularPreco, listarProdutos, obterProduto, criarProduto, atualizarProduto (~6068 tok)
- `receitas.ts` — RF-202: opções de sub-receita válidas para inclusão no editor. (~3771 tok)
- `rotulagem-do-cardapio.ts` — Exports resumirEtiquetasDoCardapio, gerarEtiquetasDoCardapio, gerarFichaDaSemana (~1637 tok)
- `rotulagem-etiqueta.ts` — Acrescenta uma etiqueta (com marca ou térmica) a um PDF multipágina do cardápio. (~3095 tok)
- `rotulagem.ts` — Exports FormatoEtiqueta, VERSAO_CHECKLIST, ROTULOS_NUTRIENTES, carregarDados + 6 more (~2855 tok)
- `status-do-pedido.ts` — Exports aplicarTransicaoDeStatus, transicionarStatus (~1296 tok)
- `uso-do-plano.ts` — Use na mesma transação da criação, após travar o contador do negócio. (~1251 tok)
- `vitrine-publica.ts` — Dados mínimos de marca: usados por CSS, metadata e shell público sem calcular a vitrine. (~3479 tok)

## lib/services/assistente/

- `acoes-finalizar.ts` — Exports ContextoDeEfeito, finalizarResultado (~896 tok)
- `acoes-nucleo.test.ts` — Declares agora (~859 tok)
- `acoes-nucleo.ts` — Mesmos papéis de `POST /api/v1/pedidos/[id]/status`. (~2520 tok)
- `acoes-pedido-criar.ts` — Confirma fora da tx da ação: `criarPedido` abre transação própria. (~1516 tok)
- `acoes-pedido.ts` — Exports prepararStatus, prepararPagamento, concluirStatus, concluirPagamento (~2523 tok)
- `acoes.ts` — Desfaz pelo painel com as mesmas regras/prazo do chat (ADR 0084 / #179). (~3128 tok)
- `consultas-catalogo.ts` — Busca clientes ativos por nome/telefone (IDs para criar pedido via MCP). (~803 tok)
- `consultas-leitura-catalogo.ts` — Exports consultaFechamento, consultaCmv, consultaClientePedidos, consultaPacotesCliente + 11 more (~2455 tok)
- `consultas-leitura-comum.ts` — Exports exigirPapel, exigirModulo, idDoPedidoPorNumero, serializarMapaPeriodo (~475 tok)
- `consultas-leitura-operacao.ts` — Exports consultaOrdemDoDia, consultaOrdensPeriodo, consultaMarcacoesPeriodo, consultaPixPedido + 3 m (~2131 tok)
- `consultas.ts` — Detalhe da agenda: um dia (`data`) ou o calendário do mês (`mes` AAAA-MM). Sem ambos, usa hoje. (~3565 tok)
- `nfce-sefaz.ts` — Busca a página pública da NFC-e SP a partir da URL do QR. (~896 tok)
- `textos.test.ts` — Declares base (~546 tok)
- `textos.ts` — Exports textoDoPainelDeHoje, textoDePedidos, textoDePedidoDetalhe, textoDeEntregas + 5 more (~1671 tok)

## lib/services/ia/

- `importar-nota.ts` — Modelos :free + visão: imagem comprimida + até 2 min. (~1636 tok)

## lib/services/integracoes/ifood/

- `acoes.test.ts` — Declares criado (~153 tok)
- `acoes.ts` — Exports confirmarPedidoIfood, iniciarPreparoIfood, marcarProntoIfood, despacharPedidoIfood + 2 more (~1018 tok)
- `conexoes.ts` — Merchants com conexão ativa (polling de reserva; sem escopo de tenant). (~1079 tok)
- `ingerir-evento.ts` — Persiste o evento com dedupe. Retorna se precisa processar. (~636 tok)
- `mapeamentos.ts` — Exports listarMapeamentosIfood, gravarMapeamentoIfood (~1392 tok)
- `mapear-pedido.test.ts` — Declares detalhe (~525 tok)
- `mapear-pedido.ts` — Exports ItemExternoPendente, TaxaCanalMapeada, ItemMapeadoParaPedido, idItemDoCatalogo + 6 more (~1714 tok)
- `processar-evento.ts` — Exports processarEventoIfood (~3287 tok)

## lib/services/plataforma/

- `analise-precos-cli.test.ts` — Declares escrever (~2336 tok)
- `analise-precos-cli.ts` — Lê flags, lista e termos da análise de preços. (~3148 tok)
- `assinaturas.ts` — Exports operarAssinaturaNaPlataforma, listarEventosWebhook (~2498 tok)
- `assistente-tokens-mcp.ts` — DONO vê todos; GERENTE só os próprios. (~1640 tok)
- `assistente-vinculos.ts` — Gera um código de vínculo de uso único para o usuário logado. (~2442 tok)
- `autenticacao.ts` — RF-002: login. Mesma resposta e mesmo custo de tempo para e-mail inexistente, senha errada ou conta (~1178 tok)
- `catalogo-nutricional.ts` — Garante o catálogo global usado pelo cadastro manual. Não grava valor de alimento. (~265 tok)
- `coleta-mercados-cli.test.ts` — Declares executar (~2772 tok)
- `coleta-mercados-cli.ts` — Lê as flags do disparo local da coleta. (~2759 tok)
- `coleta-mercados-direcionada.ts` — Coleta só os alimentos pedidos. Não retoma nem encerra o ciclo semanal do catálogo. (~2368 tok)
- `coleta-mercados-manual.ts` — Disparo manual global: a coleta é compartilhada e só pode começar uma vez a cada 24 h. (~248 tok)
- `coleta-mercados.test.ts` — URL_FARINHA: prepararPrisma, conferirSemEscritaEmInsumo (~2108 tok)
- `coleta-mercados.ts` — Coleta compartilhada de Salto. Um mercado falha e os outros seguem. Não grava Insumo. (~2345 tok)
- `creditos-do-negocio.ts` — Evita “ilimitado” quando o banco ficou sem o seed do limite (#180). (~1308 tok)
- `fontes-mercado.ts` — Garante as três lojas de Salto no catálogo global. (~384 tok)
- `gravar-oferta-mercado.ts` — Grava produto e oferta no catálogo global. Não toca em Insumo. (~571 tok)
- `importacao-nutricional.ts` — Importa uma fonte global somente depois do gate de termos e checksum. RF-105. (~3299 tok)
- `negocios.ts` — RF-010 (mínimo): lista os negócios da plataforma. Somente equipe interna; quem chama valida `superAd (~2710 tok)
- `pesquisar-precos-mercado.ts` — Exports pesquisarPrecosMercado, ResultadoPesquisaMercado (~1661 tok)
- `planos.ts` — Exports listarPlanosPlataforma, obterPlanoPlataforma, atualizarPlanoPlataforma (~790 tok)
- `saude.ts` — Verifica as dependências críticas. Usado por `GET /api/health` (healthcheck do deploy). (~157 tok)
- `uso-tokens-ia.ts` — Acumula o uso de tokens de uma execução e grava cada chamada no catálogo global. (~934 tok)

## lib/storage/

- `logos.ts` — Armazena sempre uma versão WebP normalizada; no desenvolvimento usa disco local. (~1944 tok)

## lib/tenant/

- `regras-de-tenant.test.ts` — Models que têm `tenantId String` obrigatório no schema. (~1146 tok)
- `regras-de-tenant.ts` — Models com coluna `tenantId` obrigatória (seção 9.3). O teste `prisma-tenant.test.ts` compara esta (~1505 tok)

## lib/ui/

- `limites-de-lista.ts` — Tamanho de página padrão das listas CRUD do backoffice (ADR 0050). (~99 tok)

## prisma/

- `schema.prisma` — Motivo padronizado de perda (#200). Texto livre permanece em `motivo`. (~21520 tok)
- `seed.ts` — Planos (seção 13). Idempotente: pode ser executado várias vezes. (~310 tok)

## prisma/migrations/20261202220000_alimento_referencia_unico/

- `migration.sql` — O índice único por fonte versionada foi acrescentado à migration já aplicada. (~136 tok)

## prisma/migrations/20261202220100_alimentos_referencia_nulos/

- `migration.sql` — A migration de nutrição passou a permitir macro ausente na projeção compatível. (~110 tok)

## prisma/migrations/20261206070000_marcacao_producao_leve/

- `migration.sql` — CreateTable (~281 tok)

## prisma/migrations/20261206180000_custos_indiretos_fechamento/

- `migration.sql` — RF-207/906 (#165): custos indiretos com histórico e snapshot direto×indireto. (~879 tok)

## prisma/migrations/20261206210000_produto_cliente/

- `migration.sql` — RF-203 revisão / #167: produto personalizado com cliente opcional. (~352 tok)

## prisma/migrations/20261207140000_pacotes_prepagos/

- `migration.sql` — CreateEnum (~2009 tok)

## prisma/migrations/20261207150000_pacote_elegivel_todos/

- `migration.sql` — AlterTable (~52 tok)

## prisma/migrations/20261208150000_assinatura_overrides_limites/

- `migration.sql` — AlterTable (~65 tok)

## prisma/migrations/20261212120000_integracao_ifood/

- `migration.sql` — AlterEnum (~1288 tok)

## prisma/migrations/20261212180000_mcp_token_assistente/

- `migration.sql` — AlterEnum (~340 tok)

## prisma/migrations/20261221120000_monitor_precos_mercado/

- `migration.sql` — CreateEnum (~1560 tok)

## prisma/seed-demo/

- `geral.ts` — Quando ausente, usa SEED_DEMO_SENHA ou a senha de desenvolvimento. (~20368 tok)

## scripts/

- `avaliar-motor-mercado.ts` — Declares argumentos (~663 tok)
- `coleta-mercados.ts` — Declares codigo (~65 tok)
- `debug-logo-etiqueta.ts` — Declares loadEnv (~660 tok)
- `repro-nutricao-receita.mjs` — Declares receitaId (~177 tok)

## tests/

- `banco-de-teste.ts` — URL do banco de testes: mesmo servidor do DATABASE_URL, banco `pratio_test`. (~422 tok)
- `preparar-banco-de-teste.ts` (~88 tok)

## tests/e2e/

- `compras.spec.ts` — Declares semearComparativo (~1214 tok)
- `estoque.spec.ts` — API routes: PUT, POST (5 endpoints) (~1708 tok)
- `negocio.spec.ts` — Abre uma seção de Configurações. No celular a seção fica atrás do menu: o botão "Voltar" leva ao men (~1087 tok)
- `pedidos.spec.ts` — API routes: GET (2 endpoints) (~2416 tok)
- `producao.spec.ts` — Cria um pedido de 8 unidades pela tela de pedidos e o confirma, como o produtor faria (RF-401 a RF-4 (~4298 tok)

## tests/integracao/

- `alergenicos-api.test.ts` — sessao: requisicao (~1439 tok)
- `alertas-inflacao.test.ts` — Replica a rota POST /alertas-inflacao/[id]/dispensar. (~2326 tok)
- `compras-mercado.test.ts` — sessao: requisicao (~2128 tok)
- `compras-por-nota.test.ts` — sessao: req (~1076 tok)
- `detalhe-negocio-plataforma.test.ts` — sessao: get, getAudit, post, preparar (~2321 tok)
- `entregas.test.ts` — Declares criarProduto (~3292 tok)
- `estoque-insumos.test.ts` — sessao: cenario, req (~1626 tok)
- `etiquetas-de-pedido.test.ts` — API routes: GET (1 endpoints) (~1348 tok)
- `financeiro.test.ts` — Declares sessao (~1554 tok)
- `fornecedores-e-custos.test.ts` — contexto: requisicao (~2027 tok)
- `global-setup.ts` — Roda uma vez antes de toda a suíte de integração (DATABASE_URL já aponta para o banco de testes). (~110 tok)
- `insumos.test.ts` — RF-101 a RF-104 e RF-110: insumos, categorias e preço em lote, com isolamento de tenant. (~3061 tok)
- `isolamento-de-tenant.test.ts` — Teste de vazamento entre tenants (seção 8.3). É a garantia real do isolamento; a extension é a (~2503 tok)
- `listas-compras-assistente.test.ts` — gerar: cenarioComLista (~1499 tok)
- `listas-compras.test.ts` — gerar: cenarioComLista (~4820 tok)
- `mcp-212-correcoes.test.ts` — ctxMcp: clientPoolMax1 (~3749 tok)
- `mcp-api.test.ts` — API routes: GET (1 endpoints) (~2392 tok)
- `mcp-catalogo-leitura.test.ts` — Declares ISODateString (~1567 tok)
- `mcp-escrita-api.test.ts` — Declares c (~2576 tok)
- `mcp-pedido-criar-idempotencia.test.ts` — Declares c (~2086 tok)
- `mcp-pedido-timeout-pool.test.ts` — Reproduz o mecanismo do incidente #207: com pool max=1, abrir consultas em outro (~1354 tok)
- `negocio.test.ts` — RF-003, RF-004 e RF-005: onboarding, configuração do negócio e módulos. (~3308 tok)
- `nutricao-usavel.test.ts` — sessao: requisicao (~3241 tok)
- `ordens-producao.test.ts` — sessao: req, cenario, atualizar (~2374 tok)
- `pedidos-assistente.test.ts` — Declares ctxTelegram (~3734 tok)
- `pedidos.test.ts` — Declares cliente (~2928 tok)
- `produto-cliente.test.ts` — Declares base (~1601 tok)
- `recalculo-nutricional.test.ts` — loteCompleto: cenario (~3234 tok)
- `receitas-produtos.test.ts` — Declares dadosInsumo (~3391 tok)
- `vitrine-nutricao.test.ts` — Declares loteCompleto (~976 tok)
