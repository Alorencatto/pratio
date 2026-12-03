# Cadastro de fornecedores

## Problema

O domínio já permite cadastrar fornecedores e vinculá-los a insumos, mas não há uma tela dedicada para que o produtor consulte e mantenha esse cadastro. Hoje o fornecedor só pode ser criado ou alterado dentro dos ajustes de um insumo.

## Escopo

- Criar a tela autenticada `/fornecedores` para listar fornecedores do tenant com paginação por cursor.
- Permitir buscar pelo nome e filtrar por situação: ativos, inativos ou todos, persistindo os filtros na URL.
- Permitir cadastrar e editar fornecedor nas rotas `/fornecedores/novo` e `/fornecedores/[id]/editar`.
- Seguir o padrão de listas do backoffice: filtros na URL, tabela desktop, lista mobile, estados de carregamento/erro/vazio e `PaginacaoDeLista`.
- Seguir o padrão de formulários do catálogo: página dedicada, layout Astryx, banner de erro, validação por campo, cancelar e retorno à lista.
- Evoluir `GET /api/v1/fornecedores` para aceitar `busca`, `ativo`, `cursor` e `limite`, retornando `{ itens, proximoCursor }`; manter `POST /api/v1/fornecedores` para criar e atualizar.
- Adicionar o acesso à tela na seção Catálogo da navegação do backoffice.
- Usar componentes Astryx e manter os estados de carregamento, vazio, erro e confirmação.

## Requisitos funcionais

- RF-109: fornecedores com cadastro simples e vínculo ao insumo.

## Critérios de aceite

1. Usuário com permissão de edição de catálogo consegue abrir `/fornecedores`, cadastrar fornecedor válido e vê o registro na lista.
2. Usuário consegue selecionar um fornecedor existente, alterar seus dados e salvar sem criar duplicata.
3. Nome com menos de dois caracteres, nome duplicado no tenant e erros da API são apresentados em português.
4. A busca, o filtro de situação e a paginação atualizam a lista sem expor fornecedores de outro tenant.
5. Usuário sem permissão de edição de catálogo não recebe acesso funcional à tela.
6. A tela funciona em desktop e mobile, sem tags HTML de layout/ação cruas e sem valores de estilo fora dos tokens do Astryx.

## Fora de escopo

- Exclusão física de fornecedores.
- Vínculo de múltiplos fornecedores ao mesmo insumo.
- Alteração do modelo Prisma, regras de tenant ou contrato da API.
