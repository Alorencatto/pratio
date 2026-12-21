<!-- openwolf:begin -->
# OpenWolf

This project uses OpenWolf for context management. Read and follow .wolf/OPENWOLF.md at session start. Check .wolf/cerebrum.md before generating code. Grep .wolf/anatomy.md for a file's path before reading it (never read the whole index).
<!-- openwolf:end -->

# Pratio — instruções para agentes

`docs/produto-saas.md` define as regras do produto. A issue indicada pelo usuário define o escopo da entrega. Cite os RFs existentes quando aplicáveis.
Ordem de leitura antes de codar: seção 22 (guia de execução), 21 (design system), 8 e 9 (multi-tenancy e schema), 10 (regras de negócio).
CRUD de lista/formulário do painel: espelhe **receitas** ([ADR 0050](docs/decisoes/0050-receitas-como-padrao-do-backoffice.md), checklist [`docs/padroes/backoffice-crud.md`](docs/padroes/backoffice-crud.md)).

## Regras de ouro (seção 22.1)
1. Use os critérios de aceite da issue e consulte as regras de produto aplicáveis. Se faltar RF, use o número da issue como referência e siga com a implementação.
2. Respeite a fase vigente (seção 14) e o escopo pedido.
3. Resolva detalhes técnicos reversíveis com os padrões do projeto e informe as premissas relevantes. Pergunte quando houver uma decisão de produto indispensável, uma ação irreversível ou um bloqueio que impeça avançar. Em caso de bloqueio parcial, prossiga nas partes independentes.
4. Tenant primeiro: nenhuma query de negócio sem `tenantId` da sessão. Para endpoints novos, cubra em teste unitário o uso do tenant da sessão.
5. Cálculos puros e testados em `lib/domain/` (sem banco).
6. UI nova em shadcn/ui sobre Base UI e Tailwind 4 (ADR 0091). Migre a rota inteira e remova suas entradas de `LEGADO_ASTRYX`. Consulte a CLI Astryx para componentes das rotas legadas.
7. Português do Brasil em UI, mensagens de erro, commits de documentação e nomes de domínio.
8. Dinheiro em centavos (inteiro); datas de calendário em `@db.Date`/`ISODateString`; instantes em UTC.
9. Nenhuma credencial em código; segredos só em variáveis de ambiente.
10. Páginas finas, componentes ≤ 300 linhas (máx. 500), funções com responsabilidade única.
11. Não reintroduzir o nome "Smart Meals".
12. Documente decisões em `docs/decisoes/NNNN-titulo.md` (ADR curto) e atualize a seção 19.
13. CRUD do painel segue o módulo de receitas (ADR 0050): cursor com `LIMITE_PADRAO_LISTA` (15), Table/Cartao, abas numeradas, “salvar e continuar” sem voltar à primeira aba, e exclusão/desativação na listagem inicial e na edição com `ConfirmacaoDestrutiva` antes da ação, quando o domínio permitir remoção.

## Processo de execução

A issue ou o pedido do usuário define o escopo da entrega. Leia o pedido, verifique dependências no código e implemente diretamente na branch atual. No mesmo turno, avance da leitura para o código e a validação até concluir o escopo ou encontrar um bloqueio concreto. Se houver dependências ou entregas em fases, siga essa ordem naturalmente, sem criar documentos intermediários.

Não é exigido criar `spec.md`, `plan.md`, `tasks.md` nem ficha em `docs/sdd/`. Use Spec Kit, subagentes, worktrees ou gates intermediários somente sob pedido explícito. Fichas e planos existentes em `docs/sdd/` são referência histórica.

Na validação local, rode apenas os testes unitários dos arquivos afetados, conforme a seção 22.7. Atualize a rastreabilidade dos RFs afetados e registre ADR quando houver decisão nova.

## Convenções (seção 22.2)
| Item | Padrão |
| --- | --- |
| Arquivos | `kebab-case` |
| Componentes React | `PascalCase` |
| Funções e variáveis | `camelCase` |
| Constantes | `UPPER_SNAKE_CASE` |
| Tipos/Interfaces | `PascalCase` com sufixo descritivo (`PedidoData`, `StatusPedido`) |
| Models Prisma | Português, `PascalCase`; tabelas em `snake_case` via `@@map` |
| Rotas de API | `app/api/v1/<recurso>/route.ts` |
| Commits | Conventional Commits (`feat(pedidos): RF-403 máquina de estados`) |
| Branches | `feat/rf-403-maquina-estados`, `fix/...`, `chore/...` |
| PR | IDs `RF-xxx`, o que mudou, como testar, prints (mobile e desktop) |
| Imports de UI | Kit novo em `@/components/ui`, wrappers em `@/components/comuns-v2`. No legado, importe por caminho, como `@astryxdesign/core/Button`. |

## Regras do repositório
- Toda query de negócio usa o client com tenant (`prismaDoTenant(tenantId)`); `tenantId` só da sessão. O client bruto (`@/lib/prisma`) só é importável em `lib/tenant`, `lib/auth`, `lib/services/plataforma`, `prisma/` e testes (imposto por ESLint).
- `LEGADO_ASTRYX` em `eslint.config.mjs` registra rotas, arquivos e módulos legados. Cada rota inclui página, loading, error e componentes. A moldura compartilhada é a exceção durante a Onda 1.
- Importe Base UI, Sonner, cmdk e react-day-picker somente de dentro de `components/ui`. Use tokens do Pratio para cores e medidas e `next/link` para navegação interna.
- Datas de calendário: `@db.Date`/ISODateString; nunca `new Date("YYYY-MM-DD")`.
- Next.js 16 com Cache Components: leitura de cookies/headers/banco em páginas exige `<Suspense>`; veja `node_modules/next/dist/docs/`.
- `docs/rastreabilidade.md` é atualizado a cada PR (`RF-xxx → arquivos → testes`).

## Comandos
```bash
pnpm dev | build | lint | typecheck | test | test:unit | test:isolamento
# E2E sob demanda: pnpm test:e2e
pnpm db:migrate | db:deploy | db:seed
pnpm coleta:mercados          # preços públicos dos mercados de Salto/SP
pnpm exec shadcn info          # Configuração do kit Base UI
pnpm astryx component <Nome>   # Consulta de componentes legados
docker compose up -d    # Postgres 16 + Mailpit (http://localhost:8025)
```

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

> O guia gerado abaixo se aplica às rotas em `LEGADO_ASTRYX`. Para UI migrada, siga o ADR 0091 e use o kit novo.

<!-- ASTRYX:START -->
Astryx v0.7.17 · 174 components
CLI: run every command as `pnpm exec astryx <cmd>` (shown below as `astryx ...`).

SETUP (once, in app entry e.g. main.tsx) — without these, components render unstyled:
  import "@astryxdesign/core/reset.css";
  import "@astryxdesign/core/astryx.css";

WORKFLOW — start every page from a template, never from scratch:
1. `astryx build "<idea>"` — names the template to scaffold from and the parts it lacks.
2. `astryx template <name> <path>` — scaffold it; keep its frame, gap and padding; replace the content.
3. `astryx component <Name>` to read props before using one; `astryx template <Block>` prints a block example to read for a part it lacks. Astryx names differ from other libraries: buttons, badges, tokens and tabs take their text in `label` (Text, Heading and Link take children), booleans start with `is` or `has` (`isOpen`, `isDisabled`), and every input takes `value` and `onChange`.
Changing an existing page? Keep it: skip step 2 and add components inside its sections; read a block example when it helps.
Before you deliver a build, run `astryx doctor --built <dir>`; don't deliver it if it fails.

RULES:
- No <div> — components handle all layout and spacing.
- Read `astryx docs layout` before changing a template's frame.
- Dense data = rows (Table, List/Item), not Card-wrapped lists. Badge = counts only.
- Style with component props first, then Tailwind utilities backed by tokens. No raw hex/px.
- THEMES: palettes and custom colors go through the theme, never :root overrides; so does a denser or roomier app (`editor set <name> spacing tight`), never gap and padding changes page by page. A change to one kind of part (the sidebar, its selected item, the gaps in a form) is a theme change too, not props on one page: `editor how "<ask>"` names the `set … --on <part>` line. No app yet: `astryx experimental theme preview app <dir>` makes a starter app that shows the theme. To make or change a theme (colors, fonts, corners, spacing, a look from a picture), prefer the experimental theme editor over hand-written theme files: `astryx experimental theme editor new <name> --like neutral`, then `editor set <name> <thing> <value>` or `editor how "<what you want>"`; wire it with `astryx theme add <name>`; after each change look at it with `astryx experimental theme editor show <name> --png` (takes pictures of real components) and open the PNGs it writes; a theme change is not done until you have looked at the pictures. In code, extend an imported theme to customize it; `theme eject <slug>` only forks source. See `astryx docs theme`.
- SELF-CHECK: re-read the file; replace any style={{…}}, raw <div>/<span>, imported .css/@apply, or hardcoded/arbitrary value (bg-[#fff], p-[13px]) with the component or a token-backed utility.

`astryx help` lists every command. Key ones beyond the workflow:
  search "<query>"   find any component / hook / doc / template
  discover <words>   integrations you could add
  docs <topic>       getting-started, principles, tokens, theme … (`astryx docs` lists all)
  docs cli           commands and API reference
  docs authoring     build an integration package, and every field it holds
  upgrade --from <old version> --apply   run after a dependency bump
To remove this block, run `astryx init --remove-agents`, which removes it from the agent files at the project root and in the folder you run it in; from any other file it leaves, delete everything from ASTRYX:START to ASTRYX:END.
<!-- ASTRYX:END -->
