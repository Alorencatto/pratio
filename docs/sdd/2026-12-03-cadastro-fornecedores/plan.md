# Plano: Cadastro de fornecedores

**Spec:** `docs/sdd/2026-12-03-cadastro-fornecedores/spec.md`

## Abordagem

Criar um serviço tenant-aware para listar e obter fornecedores e páginas server-side `/fornecedores`, `/fornecedores/novo` e `/fornecedores/[id]/editar`, protegidas por `podeEditarCatalogo`. A lista recebe filtros e cursor do `searchParams`, carrega a primeira página com `prismaDoTenant` e entrega dados iniciais ao componente cliente.

Construir uma lista responsiva no mesmo contrato de Clientes/Insumos: `useFiltrosDaUrl`, `usePaginacaoPorCursor`, `PaginacaoDeLista`, tabela desktop e lista mobile. O formulário dedicado usará `react-hook-form` com schema Zod, `Layout`, `LayoutFooter`, `Banner`, `TextInput`, `TextArea`, `Switch` e feedback via toast. O POST existente continua sendo a única mutação; após salvar, a rota retorna para `/fornecedores`.

Adicionar `Fornecedores` ao grupo Catálogo da navegação, testar paginação/filtros/isolamento e registrar RF-109 na rastreabilidade. Não haverá migration, endpoint novo, exclusão física ou E2E obrigatório.

## Arquivos e contratos

| Área | Arquivos prováveis | Mudança |
| --- | --- | --- |
| Domínio | — | Reutilizar `podeEditarCatalogo`; nenhuma regra nova. |
| API/dados | `lib/schemas/fornecedor.ts`, `lib/services/fornecedores.ts`, `app/api/v1/fornecedores/route.ts` | Filtros, cursor, listagem paginada e detalhe tenant-aware. |
| UI | `components/fornecedores/lista-de-fornecedores.tsx` | Lista com filtros URL, paginação, tabela/lista e estados. |
| UI | `components/fornecedores/formulario-fornecedor.tsx` | Formulário dedicado de cadastro/edição no padrão do catálogo. |
| UI | `app/(app)/fornecedores/{page.tsx,novo/page.tsx,[id]/editar/page.tsx}` | Suspense, contexto, permissão e dados iniciais. |
| Navegação | `components/shell/navegacao.ts` | Item `/fornecedores` no grupo Catálogo. |
| Testes | `tests/integracao/fornecedores-e-custos.test.ts` ou teste unitário de serviço | Garantir listagem tenant-aware e manter o contrato de mutação coberto. |
| Documentação | `docs/rastreabilidade.md` | Mapear RF-109 para tela, serviço, API e testes. |

## Ordem e riscos

1. Criar schema e testes do contrato paginado, observando a falha.
2. Implementar serviço e GET paginado, validando filtros e isolamento.
3. Criar lista e formulário dedicados com os padrões existentes.
4. Criar rotas de lista/novo/edição, conectar o POST e atualizar navegação mobile.
5. Atualizar rastreabilidade e validar lint, typecheck, testes, build e `astryx doctor --built .`.

Riscos: a alteração do retorno do GET exige atualizar o teste de integração existente; os únicos consumidores internos do GET são a tela nova e os testes, enquanto os ajustes de insumo usam POST. O formulário de edição usa o mesmo POST com `id`, preservando a auditoria e as regras de tenant existentes.
