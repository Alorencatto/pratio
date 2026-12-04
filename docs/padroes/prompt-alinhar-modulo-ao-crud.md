# Prompt — alinhar módulo ao CRUD canônico (receitas)

Copie o bloco abaixo para outro agente. Edite **somente** a seção `PARÂMETROS` (e, se quiser, o escopo opcional). O restante já está completo.

---

## PARÂMETROS (edite só isto)

```text
MÓDULO_SLUG=produtos
# kebab-case da pasta/rota: insumos | produtos | clientes | fornecedores | cardapios | ...

MÓDULO_LABEL_SINGULAR=produto
MÓDULO_LABEL_PLURAL=produtos
# português do Brasil, minúsculas, como aparece na UI ("produto", "cliente")

ROTA_LISTA=/produtos
ROTA_NOVO=/produtos/nova
ROTA_EDITAR=/produtos/[id]
# ajuste se o módulo usar /novo ou /[id]/editar

ESCOPO=lista+formulario
# lista | formulario | lista+formulario

FORMULARIO_TIPO=multi-etapa
# curto | multi-etapa
# curto = um bloco sem jornada de abas artificiais (ADR 0040)
# multi-etapa = PainelDeFormulario + abas numeradas + Continuar / Salvar e continuar

RF_REFS=RF-203, RF-204
# RFs existentes ou número da issue; cite na entrega

NOTAS_DE_DOMINIO=
# opcional: restrições específicas (ex.: "não mexer no Kanban"; "custo só com podeVerCusto";
# "este formulário já usa AbasDeFormulario próprio — alinhar jornada sem trocar o domínio")
```

---

## PROMPT (cole a partir daqui)

```text
# Missão

Alinhar o módulo **{{MÓDULO_LABEL_PLURAL}}** (`{{MÓDULO_SLUG}}`) do Pratio ao padrão canônico de CRUD do backoffice, cujo exemplo de referência é o módulo de **receitas**.

Escopo desta execução: **{{ESCOPO}}**.
Tipo de formulário: **{{FORMULARIO_TIPO}}**.
RFs / issue: **{{RF_REFS}}**.
Notas de domínio: **{{NOTAS_DE_DOMINIO}}** (se vazio, ignore).

Você deve implementar na branch atual, sem pedir confirmação para detalhes técnicos reversíveis. Só pare se houver decisão de produto indispensável, ação irreversível ou bloqueio concreto — e nesse caso avance nas partes independentes.

Responda e documente em **português do Brasil**.

---

# Contexto do projeto (obrigatório ler antes de codar)

1. `AGENTS.md` e `docs/produto-saas.md` seções **22**, **21**, **8**, **9**, **10**, e decisão **D74** / regra de ouro **13**.
2. ADR canônica: `docs/decisoes/0050-receitas-como-padrao-do-backoffice.md`
3. Guia + checklist: `docs/padroes/backoffice-crud.md`
4. ADRs relacionadas (não contradizer):
   - `docs/decisoes/0038-painel-desktop-formularios.md` (painel denso desktop)
   - `docs/decisoes/0040-paginacao-e-formularios-do-backoffice.md` (cursor, filtros na URL, abas)
5. OpenWolf: seguir `.wolf/OPENWOLF.md`; checar `.wolf/cerebrum.md`; grepar `.wolf/anatomy.md` pelo path antes de ler arquivos grandes.
6. UI **somente Astryx**. Nunca inventar props: `pnpm astryx component <Nome>`. Sem `<div>`, `<button>`, `<a>`, `<span>` crus; sem hex/px fixos; sem shadcn/Radix/Sonner. Pedidos (lista e kanban) também é Astryx (ADR 0053).

---

# Código de referência (espelhar comportamento, não copiar domínio)

Leia e use como gabarito estrutural:

| Peça | Arquivo de referência |
| --- | --- |
| Lista | `components/receitas/lista-de-receitas.tsx` |
| Página da lista | `app/(app)/receitas/page.tsx` |
| Formulário + jornada | `components/receitas/formulario-receita.tsx` |
| Etapas | `components/receitas/etapas-da-receita.ts` (+ `.test.ts`) |
| Persistência de etapa | `components/receitas/use-persistencia-da-receita.ts` |
| Excluir com confirmação | `components/comuns/confirmacao-destrutiva.tsx` (uso em `formulario-receita.tsx`) |
| Painel | `components/comuns/painel-de-formulario.tsx` |
| Filtros URL | `components/comuns/use-filtros-da-url.ts` |
| Cursor | `components/comuns/use-paginacao-por-cursor.ts` |
| Controles de página | `components/comuns/paginacao-de-lista.tsx` |
| Cartão mobile | `components/comuns/cartao-de-lista.tsx` |
| Limite padrão | `lib/ui/limites-de-lista.ts` → `LIMITE_PADRAO_LISTA` (= 15) |

Arquivos do módulo alvo (descubra/adapte; nomes típicos):

- `components/{{MÓDULO_SLUG}}/lista-de-{{MÓDULO_SLUG}}.tsx` (ou equivalente)
- `components/{{MÓDULO_SLUG}}/formulario-*.tsx`
- `app/(app)/{{MÓDULO_SLUG}}/page.tsx`
- `app/(app)/{{MÓDULO_SLUG}}/nova|novo/page.tsx` e `.../[id]/...`
- `lib/schemas/{{singular}}.ts` (filtros com `limite`)
- `lib/services/{{MÓDULO_SLUG}}.ts` (`listar*` com cursor)
- `app/api/v1/{{MÓDULO_SLUG}}/route.ts`

Rotas deste módulo:
- Lista: `{{ROTA_LISTA}}`
- Novo: `{{ROTA_NOVO}}`
- Editar: `{{ROTA_EDITAR}}`

---

# Regras de ouro que valem nesta tarefa

1. Tenant primeiro: queries de negócio só com `prismaDoTenant(tenantId)` e `tenantId` da sessão.
2. Dinheiro em centavos (inteiro); custo na UI só se a permissão permitir (`podeVerCusto` / equivalente do domínio).
3. Páginas finas; componentes preferencialmente ≤ 300 linhas (máx. 500); extrair helpers/hooks se necessário.
4. Não reintroduzir "Smart Meals".
5. Não inventar campo/regra de negócio nova sem RF/ADR; este trabalho é **alinhamento de UX/estrutura**.
6. Não reescrever o domínio do módulo (cálculos, máquina de estados, permissões). Preserve contratos de API existentes; se precisar mudar query (`limite` default), mantenha compatível.
7. Commits: só se o usuário pedir. Não criar PR a menos que peçam.

---

# Parte A — Lista (execute se ESCOPO incluir `lista`)

## Objetivo

A lista de `{{MÓDULO_LABEL_PLURAL}}` deve se comportar como a de receitas.

## Requisitos obrigatórios

1. **SSR** da primeira página na Server Component, com o mesmo schema Zod de filtros da API.
2. Cliente: `useFiltrosDaUrl` — busca / situação / filtros do domínio serializados na URL.
3. Cliente: `usePaginacaoPorCursor` + `PaginacaoDeLista`.
   - `limite: LIMITE_PADRAO_LISTA` (import de `@/lib/ui/limites-de-lista`).
   - Schema de filtros: `.default(LIMITE_PADRAO_LISTA)` — **proibido** deixar default 50 em módulo alinhado.
4. Serviço `listar*`: `take: filtros.limite + 1`, ordenação determinística (tipicamente nome + id), cursor por `id`, retornar `proximoCursor`.
5. **Desktop:** `Table` (`idKey="id"`, `hasHover`), nome como `Link` para edição quando permitido.
6. **Mobile** (`useMediaQuery("(max-width: 768px)", false)`): `CartaoDeLista` com a **mesma** página de dados (não outra consulta).
7. Estados:
   - Carregando: texto discreto (“Atualizando lista…”).
   - Vazio sem filtro: `EmptyState` convidando a cadastrar + CTA se puder editar.
   - Vazio com filtro: `EmptyState` + “Limpar filtros”.
   - Erro: `Banner` `status="error"` com `collapsible={false}` e botão “Tentar de novo” em `endContent`.
8. Header: título + ação primária “Novo(a) {{MÓDULO_LABEL_SINGULAR}}” (rótulo adequado em pt-BR).
9. Ações de linha secundárias com `Button` `size="sm"` / `variant="secondary"`.
10. Mudança de filtro reinicia o histórico de cursores (já coberto pelo hook se `filtrosChave` incluir todos os filtros relevantes).
11. Quando o domínio permitir remoção, inclua **Excluir/desativar** por item na listagem inicial, no desktop e no mobile. Use `ConfirmacaoDestrutiva` antes da operação, respeite permissões, atualize a lista após sucesso e apresente erros de negócio. Mantenha a ação também na edição (ADR 0053).

## Não fazer na lista

- Paginar só no client com o dataset inteiro.
- Inventar `totalItems` / “página X de Y” se a API só tem cursor.
- Card-wrapped lists no desktop (ADR/guia: dense data = Table).
- Limite 50 ou “carregar mais” improvisado.

---

# Parte B — Formulário (execute se ESCOPO incluir `formulario`)

## B1. Se FORMULARIO_TIPO = `curto`

- Não force abas artificiais.
- Mantenha um único salvar principal, validação com erros nos campos + resumo se já existir padrão no módulo.
- Ainda assim: Astryx, pt-BR, tenant, permissões, Suspense nas páginas.
- Na edição, inclua **Excluir/desativar** com `ConfirmacaoDestrutiva` se o domínio tiver remoção (mesmo padrão da receita).

## B2. Se FORMULARIO_TIPO = `multi-etapa`

Alinhar ao formulário de receitas:

1. Usar `PainelDeFormulario` com `usarAbas={true}`.
2. Controlar `abaAtiva` / `aoMudarAba` no formulário (não deixar só estado interno sem jornada).
3. Criar (ou adaptar) um módulo de etapas no estilo de `components/receitas/etapas-da-receita.ts`:
   - IDs estáveis das abas (ex.: `identidade`, `trabalho`, `resumo`, …) adequados ao domínio de **{{MÓDULO_LABEL_PLURAL}}**.
   - Rótulos **numerados**: `"1. …"`, `"2. …"`.
   - Funções: `ehEtapa…`, `etapaSeguinte…`, `rotuloDaEtapa`, `rotuloDoContinuar`.
   - Teste unitário da ordem e dos rótulos (espelhar `etapas-da-receita.test.ts`).
4. Em cada etapa (exceto a última): botão secundário **“Continuar para \<próxima\>”** que só avança a aba (sem exigir save, salvo se o domínio impedir).
5. Se existir etapa que **precisa persistir** antes das seguintes (análogo a “itens” da receita):
   - Botão: **“Salvar … e continuar para \<próxima\>”** (texto explícito com o destino).
   - Após sucesso em **edição**: `setAbaAtiva(proxima)` — não voltar para a primeira aba.
   - Após sucesso em **criação**: `router.replace("{{ROTA_EDITAR_com_id}}?etapa=<proxima>")` (ex.: `/{{MÓDULO_SLUG}}/${id}?etapa=...`).
   - Ler `etapa` da URL com `useSearchParams` para abrir a aba correta no remount.
   - Autosave silencioso, se houver, **não** troca de etapa.
6. Ação primária **“Salvar e sair”** (ou “Salvar {{MÓDULO_LABEL_SINGULAR}}”) no resumo/custo / etapa final → volta para `{{ROTA_LISTA}}`.
7. Cancelar → `{{ROTA_LISTA}}`.
8. **Excluir / desativar (obrigatório na edição se o domínio tiver DELETE/remoção):**
   - Só com `id` (não na criação).
   - Botão `variant="destructive"` no bloco de ações junto de Salvar/Cancelar (espelhar `formulario-receita.tsx`).
   - Confirmação com `ConfirmacaoDestrutiva` (`components/comuns/confirmacao-destrutiva.tsx` / `AlertDialog`).
   - `excluir` de `@/lib/http/cliente` no endpoint `DELETE` do recurso.
   - Sucesso → `{{ROTA_LISTA}}` + `refresh`.
   - Falha de negócio (ex.: `EM_USO`) → fechar diálogo e mostrar mensagem geral; não fingir sucesso.
   - Rótulo e texto do diálogo em pt-BR, alinhados ao domínio (soft delete = explicar desativação).
9. Erros: `ResumoDeErros` no topo; `statusDoCampo` / equivalente; mensagens pt-BR; preservar valores digitados.
10. Páginas `nova`/`[id]` envolvidas em `<Suspense>` (já comum no projeto).
11. Ordem das abas = ordem da tarefa do usuário (o que é → do que é feito → quanto custa → o que o cliente vê), adaptada ao domínio; não inventar abas vazias.

### Anti-padrões do formulário (corrigir se encontrar)

- “Salvar e continuar” que faz `replace` para a edição e remonta na aba **Identificação**/primeira.
- Continuar sem dizer para onde vai.
- Abas sem numeração / ordem aleatória.
- Duas ações primárias competindo (vários “Salvar” primary na mesma etapa sem hierarquia clara).
- Formulário de edição **sem** ação de excluir/desativar quando a API já expõe `DELETE`.
- Excluir sem `AlertDialog` / `ConfirmacaoDestrutiva`, ou omitir a ação da listagem quando o domínio permite remoção.

---

# Parte C — Documentação e rastreabilidade (sempre)

1. Atualizar a linha pertinente em `docs/rastreabilidade.md` ({{RF_REFS}} → arquivos tocados → testes).
2. Se surgir decisão nova de produto/UX que fuja do ADR 0050, criar ADR curto em `docs/decisoes/` e atualizar seção 19 — caso contrário **não** crie ADR só por alinhar.
3. Não edite o bloco ASTRYX gerado em `AGENTS.md`.

---

# Validação (definição de pronto)

Execute e só declare pronto se passar:

1. Checklist de `docs/padroes/backoffice-crud.md` marcado mentalmente/na resposta (lista e/ou formulário conforme escopo).
2. Testes unitários dos arquivos afetados:
   - schema de filtros (default de `limite` = 15 / `LIMITE_PADRAO_LISTA`)
   - etapas do formulário (se multi-etapa)
   - qualquer helper puro que você extrair
3. `pnpm exec vitest run <arquivos-de-teste-afetados>`
4. Lint dos arquivos editados (ReadLints / eslint do projeto).
5. Releitura rápida: zero `limite: 50` remanescente no módulo alvo (schema + hook da lista); zero tags cruas; imports Astryx por caminho de componente.

Na resposta final, entregue:

- O que mudou (bullet curto por área: lista / formulário / docs)
- Arquivos principais
- Como testar manualmente em `{{ROTA_LISTA}}`, `{{ROTA_NOVO}}`, edição
- Pendências / riscos (se houver)
- Confirmação explícita: “Salvar e continuar NÃO volta para a primeira aba” (se formulário multi-etapa)
- Confirmação explícita: “Edição tem Excluir/desativar com confirmação (ou N/A com motivo de domínio)”

---

# Ordem de trabalho sugerida

1. Ler guia ADR 0050 + `backoffice-crud.md` + código de receitas (lista e formulário).
2. Inventariar o estado atual de `{{MÓDULO_SLUG}}` (limite, paginação, abas, botões de salvar).
3. Implementar Parte A e/ou B conforme `ESCOPO`.
4. Testes + checklist.
5. Rastreabilidade.
6. Relatório final.

Comece agora pelo inventário do módulo `{{MÓDULO_SLUG}}` e implemente até a definição de pronto. Não peça permissão para detalhes técnicos cobertos pelo ADR 0050.
```

---

## Exemplos de preenchimento rápido

### Produtos (lista + formulário multi-etapa)

```text
MÓDULO_SLUG=produtos
MÓDULO_LABEL_SINGULAR=produto
MÓDULO_LABEL_PLURAL=produtos
ROTA_LISTA=/produtos
ROTA_NOVO=/produtos/nova
ROTA_EDITAR=/produtos/[id]
ESCOPO=lista+formulario
FORMULARIO_TIPO=multi-etapa
RF_REFS=RF-203, RF-204
NOTAS_DE_DOMINIO=Preservar calculadora de preço e composição; alinhar jornada de abas e limite 15.
```

### Clientes (só lista)

```text
MÓDULO_SLUG=clientes
MÓDULO_LABEL_SINGULAR=cliente
MÓDULO_LABEL_PLURAL=clientes
ROTA_LISTA=/clientes
ROTA_NOVO=/clientes/novo
ROTA_EDITAR=/clientes/[id]
ESCOPO=lista
FORMULARIO_TIPO=curto
RF_REFS=RF-701, RF-702
NOTAS_DE_DOMINIO=Não alterar fluxos LGPD/consentimento nesta entrega; só lista.
```

### Fornecedores

```text
MÓDULO_SLUG=fornecedores
MÓDULO_LABEL_SINGULAR=fornecedor
MÓDULO_LABEL_PLURAL=fornecedores
ROTA_LISTA=/fornecedores
ROTA_NOVO=/fornecedores/novo
ROTA_EDITAR=/fornecedores/[id]/editar
ESCOPO=lista+formulario
FORMULARIO_TIPO=curto
RF_REFS=RF-109
NOTAS_DE_DOMINIO=Formulário dedicado curto; priorizar limite 15 e EmptyState/Banner como receitas.
```
