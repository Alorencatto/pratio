# Padrão de CRUD do backoffice (referência: receitas)

Fonte de decisão: [ADR 0050](../decisoes/0050-receitas-como-padrao-do-backoffice.md).  
Código canônico: `components/receitas/`.

Use este guia ao criar um módulo novo ou ao alinhar um módulo existente (insumos, produtos, clientes, fornecedores, etc.). Exceções documentadas (kanban operacional de pedidos, ADR 0053; estoque com Typeahead) não substituem este padrão em listas e formulários clássicos. A lista de pedidos segue este guia.

### Uma tarefa por aba

Não empilhe formulários ou tabelas independentes na mesma tela, inclusive quando um formulário aparece junto de uma tabela. Coloque cada tarefa ou visão em uma aba e mostre somente o conteúdo da aba ativa. Assim, o usuário pode trocar de tarefa sem rolar a página para encontrar onde ela começa.

- **Etapas de uma tarefa:** use abas numeradas na ordem do trabalho e ofereça **Continuar** ou **Salvar e continuar** quando houver uma próxima etapa.
- **Visões independentes:** use rótulos que descrevam o que a pessoa pode fazer ou consultar, como **Compras registradas** e **Nova compra**. Permita trocar diretamente de aba.
- Mantenha o título e a identificação do registro visíveis ao trocar de aba. Preserve os dados já preenchidos ao navegar entre etapas do mesmo formulário.

## 1. Lista

### Comportamento

1. Página Server Component carrega a **primeira página** com o mesmo schema de filtros da API.
2. Cliente: `useFiltrosDaUrl` (busca, situação, etc. na query string).
3. Cliente: `usePaginacaoPorCursor` + `PaginacaoDeLista` (prev/next). Se a API expuser `total` filtrado no servidor, passe em `totalItens`; não invente total a partir do tamanho da página.
4. Limite: `LIMITE_PADRAO_LISTA` (`lib/ui/limites-de-lista.ts`) = **15** no schema Zod (`.default`) e no hook.
5. Desktop: `Table` com `idKey`, link no nome quando editável, custo só se `podeVerCusto`.
6. Mobile (`max-width: 768px`): `CartaoDeLista` com a mesma consulta.
7. Estados: carregando textual; `EmptyState` “sem cadastro” vs “filtro sem resultado” + limpar filtros; `Banner` de erro com “Tentar de novo” (`collapsible={false}`).
8. Ação primária no header (“Nova …”); ações de linha secundárias (`size="sm"`).
9. Quando o domínio permitir remoção, ofereça excluir/desativar por item na listagem inicial, no desktop e no mobile. Use `ConfirmacaoDestrutiva` antes da operação, respeite permissões, atualize a lista após sucesso e exiba erros de negócio.

### Arquivos a espelhar

- `components/receitas/lista-de-receitas.tsx`
- `app/(app)/receitas/page.tsx`
- `lib/schemas/receita.ts` → `esquemaFiltrosReceitas`
- `lib/services/receitas.ts` → `listarReceitas` (`take: limite + 1`, cursor por `id`)

## 2. Formulário multi-etapa

### Comportamento

1. `PainelDeFormulario` com `usarAbas`, `abaAtiva` / `aoMudarAba` controlados pelo formulário.
2. Abas **numeradas** na ordem da tarefa (identidade → trabalho → … → resumo → cliente). Ver `etapas-da-receita.ts`.
3. Em cada etapa (exceto a última): botão secundário **Continuar para \<próxima\>**.
4. Etapa que grava dados necessários às seguintes: botão **Salvar … e continuar para \<próxima\>**; após sucesso, avançar a aba. Em criação, `router.replace(/recurso/id?etapa=proxima)` — **nunca** voltar para a primeira aba.
5. Autosave silencioso (se houver) **não** troca de etapa.
6. “Salvar e sair” (primário) no resumo/custo; Cancelar → lista.
7. **Excluir / desativar** (só na edição, com `id`): botão `variant="destructive"` no mesmo bloco de ações do resumo; confirmação com `ConfirmacaoDestrutiva` (`AlertDialog`). Chama o `DELETE` da API do recurso; em sucesso volta à lista. Erros de negócio (ex.: `EM_USO`) aparecem no `ResumoDeErros` / mensagem geral — **não** excluir sem confirmação e **não** esconder a ação só porque o soft delete usa `ativo: false`.
8. Erros: `ResumoDeErros` no topo; mensagens nos campos; pt-BR.
9. Página em `<Suspense>`; `useSearchParams` só no client do formulário.

### Arquivos a espelhar

- `components/receitas/formulario-receita.tsx`
- `components/receitas/etapas-da-receita.ts`
- `components/receitas/use-persistencia-da-receita.ts`
- `components/comuns/painel-de-formulario.tsx`
- `components/comuns/confirmacao-destrutiva.tsx`

Formulários curtos (um bloco só) não precisam de abas artificiais (ADR 0040), mas a ação destrutiva com confirmação continua obrigatória na edição quando o domínio tiver remoção.

### Remoção (excluir / desativar / anonimizar)

| Caso | UI | API |
| --- | --- | --- |
| Soft delete (receita, produto…) | Botão “Excluir …” + diálogo explicando desativação | `DELETE` → desativa / `ativo: false` |
| Bloqueio por uso | Diálogo fecha; mensagem geral (ex.: em uso) | `409 EM_USO` |
| Anonimização (cliente) | Mesmo padrão de confirmação; rótulo do domínio | conforme RF |

A ação de remoção aparece na **listagem inicial** e no **formulário de edição**, junto de Salvar/Cancelar. Ambas exigem confirmação e seguem as mesmas permissões e regras de domínio (ADR 0053).

## 3. Checklist (PR / issue)

Copie e marque:

- [ ] Formulários e tabelas de tarefas distintas estão em abas próprias. A aba ativa indica onde o usuário está e como seguir ou trocar de tarefa.

**Lista**

- [ ] Filtros na URL e na query da API
- [ ] Cursor + `LIMITE_PADRAO_LISTA` (15) alinhados schema/hook/SSR
- [ ] Table desktop + CartaoDeLista mobile
- [ ] EmptyState cadastro vs filtro; Banner de erro com retry
- [ ] Tenant só da sessão; custo atrás de permissão
- [ ] Excluir/desativar por item na listagem desktop e mobile, com confirmação, atualização e erro visível, quando o domínio permitir

**Formulário**

- [ ] Ordem das abas = ordem da tarefa; rótulos numerados
- [ ] Continuar / Salvar e continuar apontam para a **próxima** etapa
- [ ] Criação não remonta na aba 1 após “continuar”
- [ ] Uma ação primária de saída; Astryx; sem tags cruas
- [ ] Na edição: **Excluir/desativar** com `ConfirmacaoDestrutiva` + `DELETE`; sucesso → lista; `EM_USO` (ou equivalente) visível
- [ ] Validação local + details 422; testes da lógica de etapa/filtro quando houver

## 4. O que não fazer

- Limite 50 (ou maior) em lista nova: a paginação some em tenants pequenos.
- “Continuar” que só salva e recarrega a primeira aba.
- Paginar só no client com o conjunto inteiro baixado.
- Inventar contagem total a partir do tamanho da página quando a API só tem cursor (sem `total`).
- Misturar padrões de layout (painel denso ADR 0038 vs formulário 640) na mesma tela sem ADR.
- Excluir sem confirmação, ou omitir a ação destrutiva no formulário de edição quando o domínio permite remoção.
