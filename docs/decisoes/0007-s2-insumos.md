# 0007 — S2: insumos, categorias e preço em lote (RF-101 a RF-104, RF-110)
- Status: aceita para a S2; pontos marcados como "confirmar" dependem do dono do produto
- Data: 2026-11-30
- Contexto: a seção 22.5 pede a S2 (Insumos). Os models `Insumo`, `InsumoPrecoHistorico` e `Categoria` já estão na migration inicial (S0), então a fatia não precisa de migration. Na implementação apareceram lacunas e pontos que o documento não fixa. Esta ADR registra cada decisão (regra de ouro 3, seção 22.1).

## Decisões

1. **Sem migration.** O schema da S0 cobre insumos, histórico de preço e categorias. Nenhuma coluna nova.

2. **Unidade base é g, ml ou un.** O produtor digita a embalagem em `G`, `KG`, `ML`, `L` ou `UN`. KG e L são convertidos para a base (× 1000) antes de gravar (`paraUnidadeBase`). Massa e volume não se convertem entre si (`unidadeBaseDe`).

3. **Custo com 6 casas, exibido em kg, L ou un.** `custoPorUnidadeBaseCentavos` guarda centavos por unidade base com 6 casas. A tela converte para o kg, L ou un (`custoDeExibicao`) e mostra "R$ 5,00 por kg". O formulário mostra o custo calculado enquanto o produtor digita.

4. **Fatores de correção e de cocção.** Correção mínima 1 (1 = sem perda). Cocção entre 0,01 e 5. Até 3 casas decimais, como no banco (`Decimal(12,3)`).

5. **Custo e preço da embalagem só para Dono e Gerente** (seção 8.4, `podeVerCusto`). A regra vale na API: para os outros papéis, `embalagemPrecoCentavos` e `custoPorUnidadeBaseCentavos` vêm como `null`. Ocultar só na tela não basta.

6. **Edição não recupera a unidade digitada.** O banco guarda só a unidade base. Ao editar, o formulário mostra a embalagem em g, ml ou un. Um insumo cadastrado em kg aparece como 1000 g. Isso não altera o custo. Confirmar se o produtor prefere guardar a unidade de entrada (exigiria coluna nova).

7. **Excluir é desativar.** `DELETE /api/v1/insumos/:id` apenas marca `ativo = false` (soft delete, seção 9.1). Na tela, o produtor desativa pelo interruptor "Insumo ativo". A receita que usa o insumo continua com o histórico.

8. **Histórico de preço gravado, sem tela de leitura.** Cada cadastro e cada mudança de preço ou de embalagem grava `InsumoPrecoHistorico` com origem `MANUAL`. Trocar só o nome ou os fatores não grava histórico (seção 10.2). A leitura (`historico-preco`) e o alerta de variação são RF-106, fase F2, e ficam fora.

9. **Auditoria de preço.** A ação `ALTERAR_PRECO` é gravada só quando o preço ou a quantidade da embalagem muda. Cadastro grava `CRIAR`.

10. **Preço em lote (RF-110).** `PATCH /api/v1/insumos/precos` recebe até 200 itens. Tudo ou nada: se um id não existir no negócio, nada é gravado. Só os itens com preço diferente são atualizados. A tela mostra os 200 primeiros insumos ativos e avisa quando há mais. Confirmar se o limite de 200 basta para o público inicial.

11. **Categorias de insumo: `GET` e `POST /api/v1/categorias` (fora da seção 11.2).** Necessário para o formulário criar a categoria sem sair da tela (RF-104). Registrar na seção 11.2 do documento. A lista padrão de categorias continua pendente (D21, seção 19).

12. **Recálculo de produtos e receitas fica para a S3** (RF-214). A S2 grava o novo custo no insumo, mas não propaga para produtos e receitas, que ainda não existem.

13. **Campos e endpoints de fase F2 não entram.** Fornecedor (RF-109), base nutricional (RF-105), importação CSV (RF-107) e alerta de variação (RF-106).

14. **Listagem por cursor com filtros no servidor.** Busca por nome (sem diferenciar maiúsculas), categoria e situação (ativos, inativos ou todos). A busca na tela espera 300 ms antes de consultar.

15. **Acesso.** Todo membro lista. Cadastro, edição, desativação e preço em lote são só para Dono e Gerente (`PAPEIS_QUE_EDITAM_CATALOGO`). As páginas de cadastro e de preço redirecionam quem não pode editar.

16. **Páginas com `Suspense`, sem `instant = false`.** As páginas de insumos leem sessão e banco dentro de um componente assíncrono filho, com `<Suspense>`. Isso evita o aviso de prerender do `pnpm dev` sem a opção `instant = false`. A mesma mudança foi aplicada em `/onboarding` e `/configuracoes` (S1). Na S1, `instant = false` deixou o clique em "Concluir configuração" sem resposta no Pixel 7 (teste E2E com timeout). Por isso a opção não é usada em páginas novas.

## Consequências

- Testes: unitários de conversão, custo, permissões e schemas; integração de insumos (incluindo isolamento de tenant e tudo ou nada do lote); E2E de cadastro, duplicidade e preço em lote (desktop e Pixel 7).
- Para reverter a conversão de unidades, alterar `lib/domain/conversao-unidades.ts` e a regra do custo. Não há dado persistido com outra convenção.
- Quando a S3 entrar, o recálculo (RF-214) deve partir da função de atualização de preço (`atualizarPrecosEmLote` e `atualizarInsumo`), que já grava o histórico e a auditoria.
