---
description: learned preferences, project conventions, and Do-Not-Repeat rules
budget_tokens: 2000
---
# Cerebrum

> OpenWolf's learning memory. Updated automatically as the AI learns from interactions.
> Do not edit manually unless correcting an error.
> Last updated: 2026-11-30

## User Preferences

<!-- How the user likes things done. Code style, tools, patterns, communication. -->

## Key Learnings

- **Project:** pratio
- Responder sempre em português. Fonte de verdade: `docs/produto-saas.md` (seção 22 = guia de execução).
- UI em shadcn/ui com Base UI nas rotas migradas (ADR 0092); Astryx nas entradas de LEGADO_ASTRYX. ESLint bloqueia mistura e style em DOM. Dinheiro em centavos; datas `@db.Date`.
- Dados de negócio só via `prismaDoTenant`; model novo com `tenantId` entra em `MODELOS_COM_TENANT`.
- [2026-12-21] #224: catálogo de mercados é global. Tenda confirma Salto pelo CEP público; se a página exigir CEP autenticado, o adaptador falha isolado. São Vicente: o slug de frios é `/frios-e-laticínios` (sem acento dá 404); a mercearia pagina e a farinha fica em `/trigo-1`; a coleta direcionada usa `/pesquisa?q=`. HTTP 429/503 retenta; 404 pontual segue. Rota shadcn nova precisa de `html:has(.compras-monitor)`. A coleta local sai por `pnpm coleta:mercados`; `no-console` só aceita `info` e `warn`. Coleta direcionada não pode ficar `EM_ANDAMENTO`, senão o cron retoma a fila filtrada. Sem ligação confirmada, o comparativo mostra a melhor sugestão comparável (ADR 0106); a confirmação continua na aba Ligações. Depois de puxar schema novo, rode `pnpm exec prisma generate` — o client gerado não entra no git.
- [2026-12-19] MCP: `ContextoMcp` carrega `modulos` ativos na autenticação. Tools de Financeiro, Estoque e Nutrição recusam módulo desligado; marcações leves seguem o painel (sem exigir Estoque). ESLint `max-lines` 300 ignora linhas em branco/comentário — arquivos novos do catálogo devem nascer fatiados.
- [2026-12-19] #204: o formulário de receita guarda o rendimento em `useState(inicial)`. Depois de aplicar a média, `router.refresh()` não atualiza o campo; recarregar a página. Pedido novo usa abas: o botão Adicionar só aparece em “2. Produtos”.
- [2026-12-19] #199: o agrupamento da lista usa `fornecedorSnapshot`/`fornecedorPadrao` já projetado; texto e PDF pedem `?agrupar=fornecedor`. No e2e de produção, criar pedido pode abrir o diálogo da agenda (“Salvar mesmo assim”); no celular o clique em `#1` no kanban pode ser interceptado — navegar pelo `href`.
- [2026-12-19] ADR e decisão da seção 19: conferir o próximo número livre na `main` antes de gravar. O #216 já tinha usado ADR 0099 e D111 quando o #152 chegou.
- Divergências do documento vão para `docs/decisoes/` antes de seguir.
- E2E: Astryx duplica texto em região aria-live e no dialog mobile; use `exact: true` e roles específicas. No celular o menu do usuário é uma folha (itens `button`, não `menuitem`).
- [2026-12-03] Nutrição RF-209 (ADR 0046): com rendimento/peso final, misturar g e ml é ok — cada item escala macros na própria base. Sem rendimento, uma única base. Densidade só se a unidade do item não bater com a base do insumo.
- [2026-12-04] CRUD do painel: receitas é o módulo canônico (ADR 0050, `docs/padroes/backoffice-crud.md`). Listas usam `LIMITE_PADRAO_LISTA` (15); formulários multi-etapa com abas numeradas, “salvar e continuar” sem voltar à aba 1, e exclusão na edição via `ConfirmacaoDestrutiva` + DELETE (soft delete quando for a regra).
- [2026-12-04] Pedidos (ADR 0053): lista e kanban são Astryx. O quadro abre nos próximos 7 dias (o pedido novo nasce no dia seguinte) com até 100 cards; a lista pagina de 15. O piloto shadcn (ADR 0049) foi substituído.
- [2026-12-04] Produto pode ter insumo `tipo = EMBALAGEM` em `ProdutoItem`: entra no custo (`custoEmbalagemCentavos`) e fica fora da nutrição e do rótulo. `recalcularProdutoNutricional` e `derivarAlergenicosDoProduto` ignoram esses itens; sem esse filtro o cálculo quebra em unidade `UN` sem peso.
- [2026-12-04] Após gravar produto com módulo NUTRICAO, chamar `recalcularProdutoNutricional` (como receitas). Marcar `DESATUALIZADO` só se composição/peso/porções mudarem. `garantirCalculoNutricionalDoProduto` cura cache travado ao abrir produto ou gerar etiqueta.
- [2026-12-04] Banco de produção é Neon (PostgreSQL 18) via integração Vercel; para scripts locais puxe as variáveis com `vercel env pull` e use `DATABASE_URL_UNPOOLED` (a URL com `-pooler` não serve para migrations/seed). `pnpm db:seed:geral` recusa host remoto sem `CONFIRMAR_SEED_NAO_LOCAL=cozinha-demo`.
- [2026-12-04] Seeds de tenants diferentes compartilham o mesmo banco: IDs fixos de compra do seed geral colidem globalmente. O catálogo reutilizável em `prisma/seed-demo/geral.ts` deriva IDs de compra do slug (mantendo os IDs históricos da Cozinha Demo) e recebe a identidade do tenant por `ConfiguracaoSeedDemo`. `pnpm db:seed:da-gabs` usa a guarda `CONFIRMAR_SEED_NAO_LOCAL=da-gabs`.

## Do-Not-Repeat

<!-- Mistakes made and corrected. Each entry prevents the same mistake recurring. -->
<!-- Format: [YYYY-MM-DD] Description of what went wrong and what to do instead. -->
- [2026-12-07] RF-506 (#171) etiqueta por pedido: não reutilizar `gerarEtiquetaPdf` / gate de Nutrição (`ETIQUETA_NAO_PRONTA`). Etiqueta de produto é rótulo; a de pedido ainda não está definida — a tentativa foi removida para retomar do zero.
- [2026-11-30] `Theme` do Astryx só grava `data-astryx-theme` após hidratar; ponha o atributo no `<html>` no SSR. O CSS do tema Pratio só vale em `[data-astryx-theme="pratio"]`: o slug padrão em `astryx-themes.ts` e o atributo do layout precisam ser o mesmo.
- [2026-12-03] Cookie lido em `useState(() => document.cookie)` quebra a hidratação. Leia o cookie no servidor (`cookies()`) e passe como prop, como `menuLateralRecolhido`.
- [2026-11-30] `export` de função auxiliar dentro de `route.ts` é inválido no Next; mova para `lib/`.
- [2026-11-30] Após remover rotas, apague `.next` antes do `tsc` (tipos obsoletos). Rode `next start` em Shell separado (background).
- [2026-11-30] `aplicarTenant` não pode sobrescrever `tenantId` informado em silêncio; lança "divergente".
- [2026-11-30] `Banner` do Astryx é recolhível por padrão: ação em `endContent` e `collapsible={false}`, senão o botão some atrás de "Expandir".
- [2026-11-30] `rota()` precisa repassar erros com `digest` (sinais internos do Next, uso dinâmico no build); senão viram 500 e geram aviso no build.
- [2026-11-30] E2E: `isVisible()` não espera (corrida); use `expect(...).toBeVisible()` ou `click()`. Toast de uma gravação anterior pode continuar na tela: espere a resposta da API (`waitForResponse`).
- [2026-11-30] `Stepper` mostra os rótulos dos passos o tempo todo; não use o rótulo como prova de que o passo mudou.
- [2026-11-30] `StatusDot` usa `variant`, não `status`. Confira props com `pnpm astryx component <Nome> --props`.
- [2026-12-07] `NumberInput` só chama `onChange` no blur ou Enter. Um botão Salvar clicado em seguida pode ler o estado anterior; grave o valor num ref no `onChange` e use o ref no submit. `StatusDot.label` é só `aria-label`; a legenda visível precisa de `Text` ao lado.

- [2026-11-30] Kanban sem StyleX: o template `kanban-board` do Astryx usa `xstyle`/`stylex.create`, inviável aqui (sem compilador). Use `Card`/`HStack isScrollable`/`StackItem` e arrasto por `pointer` events; colunas só têm área de soltura se tiverem a mesma altura (`crossAlignSelf="stretch"` + `Card height="100%"`).
- [2026-11-30] Disco cheio derruba o Postgres do Docker (I/O error) e quebra E2E (`webServer` expira). Cheque `df -h` antes de culpar o código.

## Decision Log

<!-- Significant technical decisions with rationale. Why X was chosen over Y. -->
- [2026-12-04] ADR 0050: receitas como padrão de CRUD do backoffice; D74 na seção 19.
- [2026-11-30] ADRs 0001-0005 em `docs/decisoes/` (bootstrap, Prisma 7, Sentry 11, auth S0, isolamento de tenant).
- [2026-11-30] ADR 0006 (S1): onboarding marcado no AuditLog (sem coluna); configurações em duas chamadas PUT; RF-003 parcial; slug só no onboarding.

- [2026-12-21] ADR 0105/D117 (#225): motor de preços de mercado usa regras determinísticas (tipo de produto, tamanho no nome/página, preço por unidade base), conjunto dourado em `pnpm avaliar:mercados` e fallback Crawl4AI + OpenRouter somente `:free` opt-in pela CLI (`--ia`). O pool gratuito do OpenRouter deu 429/timeout na medição ao vivo; adoção operacional da IA adiada, cron/tela permanecem determinísticos.
- [2026-12-25] ADR 0113/D125: `--gateway` na CLI de mercados usa o Vercel AI Gateway (`AI_GATEWAY_API_KEY` no `.env`); `--ia` permanece `:free`. A CLI lê `.env`, não `.env.local`. Painel de pesquisa força OpenRouter gratuito.
- [2026-12-25] ADR 0114/D126: `pnpm analisar:mercados --lista alimentos.txt` analisa cada alimento do catálogo já coletado. Com `--gateway`, a execução imprime tokens e custo; o histórico fica em `pnpm uso:ia --origem CLI_ANALISE`.
- [2026-12-25] Guia operacional do módulo: `docs/busca-e-analise-de-mercados.md`. Coleta grava o catálogo; análise só lê. Max e Delta sem preço público encerram a CLI com código 1.
- [2026-12-21] ADR 0109: a busca `/delivery/busca` da Sonda mostra Delivery Mooca e o HTML traz um template `item_id` não numérico antes da lista real. CEP de loja Salto 2 (`13327-300`) usa `/salto2` e exige afiliação `Salto 2`. O delivery não atende CEP de Salto. `/salto1` não trouxe grade pública. Importar `fontes-mercado` em serviço de tela puxa Prisma e quebra teste unitário sem `DATABASE_URL`.

- [2026-12-13] O Tailwind 4 no Pratio usa o loader do Turbopack. O dev em Webpack não gera as classes do kit shadcn. O CLI shadcn detecta a folha pela importação direta de tailwindcss; declare a ordem das camadas antes dela.

- A plataforma mantém o tema Pratio claro e escuro original. Paletas experimentais e tipografia da amostra devem ter escopo de rota.
