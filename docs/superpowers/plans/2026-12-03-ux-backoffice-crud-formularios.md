# UX transversal do backoffice: listas CRUD e formulários internos — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Padronizar paginação, filtros e estados das listas CRUD e reorganizar os formulários internos do Pratio em abas claras, com um único salvamento atômico por formulário.

**Architecture:** A camada compartilhada ficará responsável pela navegação de listas por cursor, histórico de páginas, estado de carregamento e controles Astryx; cada domínio continuará definindo seus próprios filtros, colunas e permissões. Formulários usarão um componente comum de abas, mas manterão schemas e regras de domínio específicos. O formulário completo de insumo terá um serviço orquestrador transacional que compõe o cadastro, ajustes, fornecedor e nutrição editável em uma única operação.

**Tech Stack:** Next.js 16 com Cache Components, React 19, TypeScript, Zod, Prisma 7, Vitest, Playwright e Astryx 0.7.17.

**Spec:** `docs/superpowers/specs/2026-12-03-ux-backoffice-crud-formularios-design.md`

## Global Constraints

- Escopo: todo o sistema interno; vitrine pública, checkout, acompanhamento público e pagamento ficam fora.
- Fonte de verdade: `docs/produto-saas.md`; citar os RFs correspondentes em código/testes/documentação.
- Toda query de negócio usa `prismaDoTenant(tenantId)`; `tenantId` vem somente da sessão.
- UI exclusivamente com Astryx; conferir props com `pnpm exec astryx component <Nome>` antes de usar.
- Português do Brasil em interface, mensagens e documentação.
- Dinheiro em centavos; datas de calendário como `ISODateString`/`@db.Date`; instantes em UTC.
- Não usar tags cruas de layout/controle, shadcn, Radix, Sonner, cores fixas ou pixels arbitrários.
- Componentes devem permanecer abaixo de 300 linhas sempre que possível e páginas devem continuar finas.
- Nenhum custo ou dado sensível pode aparecer para papel sem permissão, mesmo que a UI o oculte.
- Toda nova leitura/escrita precisa de teste de isolamento de tenant e autorização aplicável.
- Não alterar regras de domínio, modelos ou RFs sem registrar ADR e atualizar `docs/rastreabilidade.md`.

## Review Focus

- **Troca de filtros com cursor antigo:** mudar busca/filtro deve voltar à primeira página e não misturar linhas da consulta anterior. Testar em `tests/e2e/listas-crud.spec.ts` e nos serviços de catálogo.
- **Falha no salvamento completo do insumo:** erro em nutrição, fornecedor ou medidas não pode deixar o cadastro principal salvo sozinho. Testar em `tests/integracao/insumos-avancado.test.ts`.
- **Isolamento e permissão:** cursores, filtros e payload completo não podem atravessar tenants nem expor custos a Cozinha/Atendente/Entregador. Testar em `tests/integracao/isolamento-de-tenant.test.ts` e `tests/integracao/insumos.test.ts`.
- **Erro em aba não visível:** o envio deve abrir/focar a aba correta, mostrar o erro no campo e preservar os demais valores. Testar em `tests/e2e/formularios-abas.spec.ts`.
- **Uso mobile/teclado:** abas, paginação, filtros e ações devem ter foco visível, nomes acessíveis e nenhum controle coberto pela navegação fixa. Testar em `tests/e2e/ergonomia.spec.ts` e `tests/e2e/formularios-abas.spec.ts`.

---

### Task 1: Estado compartilhado de listas e paginação por cursor

**Files:**
- Create: `lib/domain/paginacao.ts`
- Create: `lib/domain/paginacao.test.ts`
- Create: `components/comuns/paginacao-de-lista.tsx`
- Create: `components/comuns/use-paginacao-por-cursor.ts`
- Modify: `app/globals.css` apenas se o controle precisar de espaçamento tokenizado para desktop/mobile

**Interfaces:**
- `PaginaComCursor<T> = { itens: T[]; proximoCursor: string | null }`.
- `usePaginacaoPorCursor<T>({ inicial, filtrosChave, limite, montarUrl })` retorna `{ itens, paginaAtual, temAnterior, temProxima, carregando, erro, irParaPagina, recarregar }`; ao mudar `filtrosChave`, zera o histórico de cursores e usa a página inicial.
- `PaginacaoDeLista({ paginaAtual, temAnterior, temProxima, aoMudarPagina, desabilitada, rotulo })` renderiza `Pagination` do Astryx em modo compatível com total desconhecido, sem inventar contagem total.
- `lib/domain/paginacao.ts` expõe funções puras para registrar cursor da página, obter cursor anterior e resetar consulta.

- [ ] **Step 1: Escrever testes falhando para a máquina de cursores**

  Cobrir primeira página sem anterior, avanço usando `proximoCursor`, retorno à página anterior, reset após mudança de filtros e proteção contra cursor inexistente.

- [ ] **Step 2: Rodar os testes para confirmar a falha**

  Run: `pnpm exec vitest run lib/domain/paginacao.test.ts`
  Expected: FAIL porque as funções ainda não existem.

- [ ] **Step 3: Implementar a máquina pura e o hook**

  Manter cursores por página em memória; não trocar keyset por offset. O hook deve ignorar resposta obsoleta quando uma consulta nova já foi iniciada.

- [ ] **Step 4: Implementar `PaginacaoDeLista` com Astryx**

  Usar `Pagination` com `page`, `hasMore`, `onChange`, `variant="none"`, `isDisabled` e `label` acessível. O componente não deve renderizar quando não houver anterior nem próxima.

- [ ] **Step 5: Rodar os testes da unidade**

  Run: `pnpm exec vitest run lib/domain/paginacao.test.ts`
  Expected: PASS.

- [ ] **Step 6: Commitar**

  `git add lib/domain/paginacao.ts lib/domain/paginacao.test.ts components/comuns/paginacao-de-lista.tsx components/comuns/use-paginacao-por-cursor.ts app/globals.css && git commit -m "feat(ui): adicionar paginação compartilhada por cursor"`

### Task 2: Contratos de filtros e listagem do catálogo

**Files:**
- Modify: `lib/schemas/insumo.ts`, `lib/schemas/receita.ts`, `lib/schemas/produto.ts`, `lib/schemas/cliente.ts`
- Modify: `lib/services/insumos.ts`, `lib/services/receitas.ts`, `lib/services/produtos.ts`, `lib/services/clientes.ts`
- Modify: `app/api/v1/insumos/route.ts`, `app/api/v1/receitas/route.ts`, `app/api/v1/produtos/route.ts`, `app/api/v1/clientes/route.ts`
- Modify: `tests/integracao/insumos.test.ts`, `tests/integracao/receitas-produtos.test.ts`, `tests/integracao/clientes.test.ts`

**Interfaces:**
- Preservar os tipos `FiltrosInsumos`, `FiltrosReceitas`, `FiltrosProdutos` e `FiltrosClientes`; todos continuam aceitando `cursor` e `limite` validados por Zod.
- Cada serviço continua retornando `{ itens, proximoCursor }`, sempre com ordenação determinística por nome/identificador.
- Filtros específicos já existentes devem ser mantidos: categoria/tipo/situação em insumos, situação em receitas/produtos, origem/situação/busca em clientes.

- [ ] **Step 1: Escrever testes de contrato para filtro + cursor**

  Criar dados suficientes para duas páginas por tenant e verificar que cada combinação de filtro retorna apenas seu conjunto, que a segunda página não duplica a primeira e que tenant B não aparece na consulta de tenant A.

- [ ] **Step 2: Rodar os testes para confirmar o estado atual**

  Run: `pnpm exec vitest run tests/integracao/insumos.test.ts tests/integracao/receitas-produtos.test.ts tests/integracao/clientes.test.ts`
  Expected: testes existentes passam; novos testes podem falhar apenas onde a tela/API ainda não preserva o cursor ou filtro novo.

- [ ] **Step 3: Ajustar schemas, serviços e rotas sem alterar o contrato de tenant**

  Corrigir limites e filtros ausentes apenas quando necessários para a lista; manter filtros no banco e retornar campos de custo conforme `podeVerCusto`.

- [ ] **Step 4: Rodar a suíte de integração do catálogo**

  Run: `pnpm exec vitest run tests/integracao/insumos.test.ts tests/integracao/receitas-produtos.test.ts tests/integracao/clientes.test.ts`
  Expected: PASS.

- [ ] **Step 5: Commitar**

  `git add lib/schemas lib/services/insumos.ts lib/services/receitas.ts lib/services/produtos.ts lib/services/clientes.ts app/api/v1/insumos/route.ts app/api/v1/receitas/route.ts app/api/v1/produtos/route.ts app/api/v1/clientes/route.ts tests/integracao/insumos.test.ts tests/integracao/receitas-produtos.test.ts tests/integracao/clientes.test.ts && git commit -m "feat(listas): padronizar filtros e cursores do catalogo"`

### Task 3: Migrar as listas de insumos, receitas, produtos e clientes

**Files:**
- Modify: `components/insumos/lista-de-insumos.tsx`
- Modify: `components/receitas/lista-de-receitas.tsx`
- Modify: `components/produtos/lista-de-produtos.tsx`
- Modify: `components/clientes/lista-de-clientes.tsx`
- Modify: `app/(app)/insumos/page.tsx`, `app/(app)/receitas/page.tsx`, `app/(app)/produtos/page.tsx`, `app/(app)/clientes/page.tsx`
- Modify: `tests/e2e/insumos.spec.ts`, `tests/e2e/painel-desktop.spec.ts`, `tests/e2e/ergonomia.spec.ts`
- Create: `tests/e2e/listas-crud.spec.ts`

**Interfaces:**
- Todas as quatro listas usam `usePaginacaoPorCursor` e `PaginacaoDeLista`.
- Os filtros devem ser serializados na URL da tela para sobreviver a recarregar e voltar/avançar; mudanças de filtro resetam a página.
- A tabela desktop e o cartão/lista mobile exibem o mesmo conjunto de dados e ações.

- [ ] **Step 1: Escrever E2E falhando para paginação, filtro e URL**

  Cobrir 51 registros, avançar/voltar, buscar um nome, trocar situação, recarregar preservando filtro e mostrar “Limpar filtros” quando a busca não encontra resultado.

- [ ] **Step 2: Rodar o E2E para confirmar a falha**

  Run: `pnpm exec playwright test tests/e2e/listas-crud.spec.ts --project=desktop`
  Expected: FAIL porque produtos/receitas não expõem paginação e as telas ainda não sincronizam o estado completo na URL.

- [ ] **Step 3: Migrar as quatro listas**

  Remover `carregar mais` onde a paginação de página for adotada, preservar os filtros condizentes, separar primeiro uso de vazio filtrado e não exibir custo para papéis sem permissão. Manter duplicação e links de detalhe.

- [ ] **Step 4: Validar desktop e mobile**

  Run: `pnpm exec playwright test tests/e2e/listas-crud.spec.ts tests/e2e/insumos.spec.ts tests/e2e/painel-desktop.spec.ts tests/e2e/ergonomia.spec.ts`
  Expected: PASS nos cenários novos e existentes, sem alvo menor que 44px no mobile.

- [ ] **Step 5: Commitar**

  `git add components/insumos/lista-de-insumos.tsx components/receitas/lista-de-receitas.tsx components/produtos/lista-de-produtos.tsx components/clientes/lista-de-clientes.tsx 'app/(app)/insumos/page.tsx' 'app/(app)/receitas/page.tsx' 'app/(app)/produtos/page.tsx' 'app/(app)/clientes/page.tsx' tests/e2e/listas-crud.spec.ts tests/e2e/insumos.spec.ts tests/e2e/painel-desktop.spec.ts tests/e2e/ergonomia.spec.ts && git commit -m "feat(listas): paginar catalogo e clientes"`

### Task 4: Padronizar listas operacionais e administrativas

**Files:**
- Modify: `components/pedidos/lista-de-pedidos.tsx`, `lib/services/pedidos.ts`, `app/(app)/pedidos/page.tsx`
- Modify: `components/cardapios/lista-de-cardapios.tsx`, `lib/services/cardapios.ts`, `app/(app)/cardapios/page.tsx`
- Modify: `components/equipe/painel-da-equipe.tsx`, `lib/services/equipe.ts`, `app/(app)/equipe/page.tsx`
- Modify: `components/estoque/estoque-de-insumos.tsx`, `components/estoque/compras-registradas.tsx`, `lib/services/estoque-insumos.ts`, `lib/services/compras-registradas.ts`
- Modify: `components/entregas/agenda-de-entregas.tsx`, `components/financeiro/painel-financeiro.tsx`, `components/plataforma/tabela-de-negocios.tsx`, `components/plataforma/painel-do-piloto.tsx`
- Modify: `components/insumos/historico-de-preco.tsx`, `components/listas-compras/itens-da-lista.tsx`, `components/producao/necessidades-por-categoria.tsx`, `components/producao/produtos-planejados.tsx`
- Modify: rotas `app/api/v1/pedidos/route.ts`, `app/api/v1/cardapios/route.ts`, `app/api/v1/equipe/route.ts`, estoque/compras e rotas da plataforma correspondentes
- Modify/Create: schemas de filtros em `lib/schemas/` conforme cada domínio
- Test: `tests/integracao/pedidos.test.ts`, `tests/integracao/cardapios.test.ts`, `tests/integracao/equipe.test.ts`, `tests/integracao/estoque-insumos.test.ts`, `tests/integracao/compras-registradas.test.ts`, `tests/integracao/entregas.test.ts`, `tests/integracao/financeiro.test.ts`, `tests/integracao/piloto.test.ts`

**Interfaces:**
- Cada lista deve expor um retorno paginado `{ itens, proximoCursor }` ou um retorno de domínio equivalente com cursores nomeados quando houver mais de uma tabela.
- Pedidos mantêm filtros de data, status, pagamento, cliente e busca; pagamento não ganha fluxo novo, apenas preserva o filtro operacional existente.
- Tabelas de detalhe pequeno, como itens de uma lista de compras aberta ou composição de produção, não recebem paginação artificial; recebem organização local e filtros apenas quando o conjunto puder crescer sem limite.

- [ ] **Step 1: Mapear e testar cada fonte que hoje retorna conjunto completo**

  Adicionar testes de limite, ordenação e cursor para cardápios, equipe, pedidos e tabelas operacionais; registrar casos de detalhe que ficam sem paginação por serem bounded.

- [ ] **Step 2: Implementar paginação/filtros no serviço e na rota de cada domínio**

  Seguir o contrato já usado no catálogo, sem criar filtragem exclusivamente no navegador para dados grandes e mantendo autorização existente.

- [ ] **Step 3: Migrar componentes para `PaginacaoDeLista`**

  Preservar kanban e abas de status de pedidos, usando paginação apenas na visão lista; manter filtros de produção/estoque vinculados ao período ou busca que já define o domínio.

- [ ] **Step 4: Rodar integração dos domínios operacionais**

  Run: `pnpm exec vitest run tests/integracao/pedidos.test.ts tests/integracao/cardapios.test.ts tests/integracao/equipe.test.ts tests/integracao/estoque-insumos.test.ts tests/integracao/compras-registradas.test.ts tests/integracao/entregas.test.ts tests/integracao/financeiro.test.ts tests/integracao/piloto.test.ts`
  Expected: PASS com isolamento e permissões preservados.

- [ ] **Step 5: Commitar**

  `git add components lib/services app/api/v1 tests/integracao && git commit -m "feat(listas): padronizar tabelas operacionais e administrativas"`

### Task 5: Componente comum de abas e contrato de formulário

**Files:**
- Create: `components/comuns/abas-de-formulario.tsx`
- Modify: `components/comuns/painel-de-formulario.tsx`
- Create: `lib/domain/formulario.ts`
- Create: `lib/domain/formulario.test.ts`
- Create: `tests/e2e/formularios-abas.spec.ts`

**Interfaces:**
- `AbaDeFormulario = { id: string; label: string; temErro?: boolean; descricao?: string }`.
- `AbasDeFormulario({ abas, ativa, aoMudar, children })` usa `TabList`/`Tab` do Astryx com `role="tablist"`, `panelId` e rolagem horizontal acessível.
- `estadoDeFormulario({ erros, mapaDeCampoParaAba })` retorna a aba com erro prioritário e rótulos para resumo.
- `PainelDeFormulario` preserva a ordem semântica, mas permite que cada formulário escolha abas sem impor o grid denso do ADR 0038.

- [ ] **Step 1: Escrever testes puros para seleção da aba com erro**

  Verificar erro em aba secundária, múltiplos erros com prioridade determinística e ausência de erro mantendo a aba ativa.

- [ ] **Step 2: Rodar teste para confirmar a falha**

  Run: `pnpm exec vitest run lib/domain/formulario.test.ts`
  Expected: FAIL porque o contrato ainda não existe.

- [ ] **Step 3: Implementar contrato puro e componente Astryx**

  O componente não deve salvar nem conhecer campos do domínio; apenas controla seleção, semântica ARIA e indicador de erro.

- [ ] **Step 4: Criar E2E mínimo de teclado e erro**

  Validar que as abas são anunciadas como tabs, a aba com erro é aberta após envio e o valor inválido permanece no campo.

- [ ] **Step 5: Rodar unidade e E2E**

  Run: `pnpm exec vitest run lib/domain/formulario.test.ts && pnpm exec playwright test tests/e2e/formularios-abas.spec.ts --project=desktop`
  Expected: PASS.

- [ ] **Step 6: Commitar**

  `git add components/comuns/abas-de-formulario.tsx components/comuns/painel-de-formulario.tsx lib/domain/formulario.ts lib/domain/formulario.test.ts tests/e2e/formularios-abas.spec.ts && git commit -m "feat(forms): adicionar abas acessiveis aos formularios"`

### Task 6: Salvamento atômico do formulário completo de insumo

**Files:**
- Create: `lib/schemas/formulario-insumo.ts`
- Create: `lib/services/formulario-insumo.ts`
- Modify: `lib/services/insumos.ts`, `lib/services/insumos-nutricao.ts`, `lib/services/fornecedores.ts`
- Create/Modify: `app/api/v1/insumos/[id]/formulario/route.ts` e rota de criação equivalente se necessário
- Modify: `tests/integracao/insumos-avancado.test.ts`, `tests/integracao/insumos.test.ts`, `tests/integracao/isolamento-de-tenant.test.ts`

**Interfaces:**
- `DadosFormularioInsumo` reúne `cadastro: DadosInsumo`, `ajustes: { fornecedorPadraoId; xicaraNaBase; colherNaBase }`, `fornecedor?: DadosFornecedorEmbutido` e `nutricao?: DadosNutricionaisDoInsumo`.
- `atualizarFormularioDeInsumo(tenantId, userId, insumoId, dados, opcoes)` valida e persiste o conjunto dentro de `$transaction`, reaproveitando as regras de custo, auditoria, recálculo e nutrição existentes.
- `criarFormularioDeInsumo(tenantId, userId, dados, opcoes)` cria o insumo e seus dados dependentes em uma única transação quando os módulos/permissões permitirem.
- Histórico de preço continua sendo somente leitura; criação/edição de fornecedor embutida no formulário deve retornar o fornecedor persistido sem exigir um segundo salvar.

- [ ] **Step 1: Escrever testes falhando para sucesso completo e rollback**

  Cobrir atualização de cadastro + medidas + fornecedor + nutrição; falhar propositalmente em um campo dependente e confirmar que nenhum bloco foi persistido; validar tenant e papel.

- [ ] **Step 2: Rodar os testes para confirmar a falha**

  Run: `pnpm exec vitest run tests/integracao/insumos-avancado.test.ts tests/integracao/insumos.test.ts tests/integracao/isolamento-de-tenant.test.ts`
  Expected: FAIL nos cenários de operação única/rollback.

- [ ] **Step 3: Extrair persistências reutilizáveis e implementar o serviço transacional**

  O serviço deve usar o client tenant-aware, manter auditoria e recálculo, não sobrescrever `tenantId` recebido e não expor campos de custo para papéis sem permissão.

- [ ] **Step 4: Implementar as rotas de formulário**

  Validar payload com Zod, exigir sessão/papel, devolver erros por campo/seção no formato atual `{ error, code, details }` e preservar compatibilidade das rotas antigas até a tela migrar.

- [ ] **Step 5: Rodar integração completa de insumos**

  Run: `pnpm exec vitest run tests/integracao/insumos-avancado.test.ts tests/integracao/insumos.test.ts tests/integracao/isolamento-de-tenant.test.ts`
  Expected: PASS.

- [ ] **Step 6: Commitar**

  `git add lib/schemas/formulario-insumo.ts lib/services/formulario-insumo.ts lib/services/insumos.ts lib/services/insumos-nutricao.ts lib/services/fornecedores.ts app/api/v1/insumos tests/integracao/insumos-avancado.test.ts tests/integracao/insumos.test.ts tests/integracao/isolamento-de-tenant.test.ts && git commit -m "feat(insumos): salvar formulario completo em transacao"`

### Task 7: Reorganizar o formulário de insumos em abas

**Files:**
- Modify: `components/insumos/formulario-insumo.tsx`
- Modify: `components/insumos/formulario-nutricional.tsx`, `components/insumos/ajustes-do-insumo.tsx`, `components/insumos/historico-de-preco.tsx`
- Modify: `app/(app)/insumos/novo/page.tsx`, `app/(app)/insumos/[id]/page.tsx`
- Modify: `tests/e2e/insumos.spec.ts`, `tests/e2e/ergonomia.spec.ts`

**Interfaces:**
- `FormularioInsumo` mantém um único estado editável e expõe um único `Salvar insumo`.
- Abas: `Cadastro`, `Embalagem e custo`, `Perdas e preparo`, `Fornecedor e medidas`, `Nutrição` quando aplicável; `Histórico de preço` é leitura.
- Ações auxiliares de busca de referência e cálculo de medida alteram o estado local; não criam uma segunda gravação do formulário.

- [ ] **Step 1: Escrever E2E falhando para fluxo completo**

  Criar/editar insumo, preencher campos em abas diferentes, salvar uma vez, recarregar e verificar todos os dados; cobrir módulo de nutrição desligado e papel sem custo.

- [ ] **Step 2: Rodar E2E para confirmar a falha**

  Run: `pnpm exec playwright test tests/e2e/insumos.spec.ts tests/e2e/ergonomia.spec.ts --project=desktop`
  Expected: FAIL porque o formulário atual usa múltiplos salvamentos e componentes fora do formulário principal.

- [ ] **Step 3: Migrar os subcomponentes para estado controlado pelo formulário**

  Remover botões de salvar locais, manter ações de consulta sem persistência e passar valores/handlers tipados por props. Ocultar abas não aplicáveis; não renderizar uma aba morta ou sem permissão.

- [ ] **Step 4: Conectar ao endpoint completo e tratar erros por aba**

  Em erro, abrir a aba correspondente, focar o resumo e manter todos os valores. Em sucesso, mostrar toast e voltar/atualizar conforme o fluxo atual.

- [ ] **Step 5: Validar desktop/mobile**

  Run: `pnpm exec playwright test tests/e2e/insumos.spec.ts tests/e2e/ergonomia.spec.ts --project=desktop --project=mobile`
  Expected: PASS sem rolagem horizontal indevida, sobreposição ou alvo inacessível.

- [ ] **Step 6: Commitar**

  `git add components/insumos app/'(app)'/insumos tests/e2e/insumos.spec.ts tests/e2e/ergonomia.spec.ts && git commit -m "feat(insumos): reorganizar formulario em abas"`

### Task 8: Migrar formulários de catálogo e pedidos para o padrão limpo

**Files:**
- Modify: `components/produtos/formulario-produto.tsx`, `components/receitas/formulario-receita.tsx`, `components/pedidos/formulario-pedido.tsx`
- Modify: `components/comuns/painel-de-formulario.tsx`, `components/produtos/composicao-do-produto.tsx`, `components/receitas/itens-da-receita.tsx`, `components/pedidos/itens-do-pedido.tsx`
- Modify: `tests/e2e/painel-desktop.spec.ts`, `tests/e2e/pedidos.spec.ts`, `tests/e2e/formularios-abas.spec.ts`

**Interfaces:**
- Produto, receita e pedido mantêm um único comando de salvar e suas validações atuais.
- Abas devem separar identificação, composição/itens, custo/preço quando permitido e informações adicionais; resumo de custo/preço deve permanecer acessível sem obrigar o usuário a percorrer uma tela longa.
- A ADR 0038 continua válida para ordem semântica, resumo e validação, mas seu grid de duas colunas só será usado quando deixar a tela mais clara.

- [ ] **Step 1: Escrever E2E falhando para abas e salvamento**

  Abrir cada formulário, navegar por abas, salvar com erro em uma aba secundária e confirmar foco/valores; salvar com sucesso e verificar redirecionamento.

- [ ] **Step 2: Rodar E2E para confirmar a falha**

  Run: `pnpm exec playwright test tests/e2e/painel-desktop.spec.ts tests/e2e/pedidos.spec.ts tests/e2e/formularios-abas.spec.ts --project=desktop`
  Expected: FAIL apenas nos critérios de abas e novos estados de validação.

- [ ] **Step 3: Migrar os três formulários**

  Usar `AbasDeFormulario`, conservar schemas/serviços de domínio, eliminar `Collapsible` quando ele esconder a calculadora ou composição necessária e manter a ação de salvar em uma posição previsível.

- [ ] **Step 4: Rodar testes focados**

  Run: `pnpm exec vitest run components/produtos/validacao-produto.test.ts components/receitas/validacao-receita.test.ts components/pedidos/validacao-pedido.test.ts && pnpm exec playwright test tests/e2e/painel-desktop.spec.ts tests/e2e/pedidos.spec.ts tests/e2e/formularios-abas.spec.ts`
  Expected: PASS.

- [ ] **Step 5: Commitar**

  `git add components/produtos components/receitas components/pedidos components/comuns/painel-de-formulario.tsx tests/e2e/painel-desktop.spec.ts tests/e2e/pedidos.spec.ts tests/e2e/formularios-abas.spec.ts && git commit -m "feat(forms): limpar formularios de catalogo e pedidos"`

### Task 9: Migrar formulários internos restantes

**Files:**
- Modify: `components/clientes/formulario-cliente.tsx`, `components/clientes/editor-de-enderecos.tsx`
- Modify: `components/cardapios/formulario-cardapio.tsx`
- Modify: `components/configuracoes/formulario-configuracoes.tsx`, `components/configuracoes/secoes.tsx`
- Modify: `components/onboarding/formulario-onboarding.tsx`
- Modify: `components/equipe/painel-da-equipe.tsx` se o convite/membro usar edição inline
- Modify: páginas correspondentes em `app/(app)/clientes`, `cardapios`, `configuracoes`, `onboarding` e `equipe`
- Modify: testes E2E existentes `tests/e2e/clientes-entregas.spec.ts`, `tests/e2e/negocio.spec.ts`, `tests/e2e/equipe.spec.ts`

**Interfaces:**
- Formulários curtos continuam sem abas quando a divisão não reduzir complexidade.
- Formulários com blocos independentes usam o mesmo componente e uma única ação de salvar para seus dados editáveis; ações de upload, convite ou publicação que são operações distintas permanecem ações separadas e explicitamente rotuladas.
- Autenticação permanece fora deste padrão de abas por ser fluxo curto e não CRUD.

- [ ] **Step 1: Escrever E2E de regressão para cada formulário interno**

  Cobrir salvamento, erro, voltar/recarregar e ausência de abas artificiais em formulários curtos.

- [ ] **Step 2: Migrar telas sem alterar comportamento de domínio**

  Aplicar hierarquia limpa, abas apenas onde necessário e preservar permissões, módulos ativos e ações de publicação/convite separadas.

- [ ] **Step 3: Rodar E2E focado**

  Run: `pnpm exec playwright test tests/e2e/clientes-entregas.spec.ts tests/e2e/negocio.spec.ts tests/e2e/equipe.spec.ts tests/e2e/formularios-abas.spec.ts`
  Expected: PASS.

- [ ] **Step 4: Commitar**

  `git add components/clientes components/cardapios components/configuracoes components/onboarding components/equipe app/'(app)'/clientes app/'(app)'/cardapios app/'(app)'/configuracoes app/'(app)'/onboarding app/'(app)'/equipe tests/e2e/clientes-entregas.spec.ts tests/e2e/negocio.spec.ts tests/e2e/equipe.spec.ts tests/e2e/formularios-abas.spec.ts && git commit -m "feat(forms): padronizar formularios internos restantes"`

### Task 10: Documentação, rastreabilidade e verificação final

**Files:**
- Create: `docs/decisoes/0040-paginacao-e-formularios-do-backoffice.md`
- Modify: `docs/produto-saas.md` seção 19 quando a decisão de padrão transversal precisar ser registrada
- Modify: `docs/rastreabilidade.md`
- Modify: `.wolf/STATUS.md`
- Modify: `.wolf/cerebrum.md` apenas se surgir aprendizado durável ou bug recorrente

- [ ] **Step 1: Registrar a decisão técnica**

  Documentar padrão transversal, paginação por cursor, estado de filtros, abas limpas e salvamento atômico; registrar explicitamente a exclusão de vitrine pública/pagamento.

- [ ] **Step 2: Atualizar rastreabilidade**

  Mapear cada RF afetado para componentes, páginas, serviços, rotas e testes; não declarar RF novo.

- [ ] **Step 3: Rodar verificação completa**

  Run: `pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm exec astryx doctor --built .`
  Expected: todos os comandos passam; qualquer aviso preexistente deve ser identificado e não mascarado.

- [ ] **Step 4: Rodar E2E completo em desktop e mobile**

  Run: `pnpm test:e2e`
  Expected: suítes existentes e novas passam, sem regressão fora de vitrine/pagamento.

- [ ] **Step 5: Revisar diff e estado do OpenWolf**

  Conferir que não há credenciais, tags proibidas, queries sem tenant ou mudanças fora do escopo; atualizar `.wolf/STATUS.md` antes de reportar conclusão.

- [ ] **Step 6: Commitar documentação e fechamento**

  `git add docs/decisoes/0040-paginacao-e-formularios-do-backoffice.md docs/produto-saas.md docs/rastreabilidade.md .wolf/STATUS.md .wolf/cerebrum.md && git commit -m "docs(ux): registrar padrao do backoffice"`

## Handoff

O plano deve ser executado em ondas, preservando a aplicação funcional entre elas. Antes de cada tela nova ou componente Astryx novo, consultar a CLI e os templates existentes. Depois de cada tarefa, rodar seu teste focado; antes de afirmar conclusão, executar a verificação completa da Task 10.
