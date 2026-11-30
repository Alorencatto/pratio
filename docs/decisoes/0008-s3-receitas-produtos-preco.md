# 0008 — S3: receitas, produtos e preço (RF-201 a RF-206, RF-208 e RF-214)

- Status: aceita para a S3; D29 continua pendente do dono do produto
- Data: 2026-11-30
- Contexto: o modelo de dados já existia na migration inicial. A S3 implementa composição, custos, preço sugerido e recálculo em cascata. As recomendações da seção 19 foram adotadas para evitar decisões silenciosas.

## Decisões

1. **D25 — taxa de pagamento:** usar a maior entre Pix e cartão no preço sugerido. `POST /api/v1/produtos/simular-preco` pode receber `taxaPagamentoPercent` explícita para simulações.
2. **D26 — arredondamento:** `NENHUM` usa centavo mais próximo; `PROXIMO_0_50` sobe ao próximo múltiplo de 50 centavos; `PROXIMO_1_00` sobe ao próximo real inteiro; `TERMINA_90` usa o menor valor maior ou igual terminado em 90 centavos.
3. **D27 — preço após recálculo:** atualizar custo, preço sugerido e margem, mantendo o preço praticado. Aplicar o sugerido é uma ação explícita.
4. **D28 — tipo `OUTRO`:** custo conta em ingredientes do produto.
5. **D29 — fotos:** fora da S3. O armazenamento de imagens não está definido (D22); não expor `imagemUrl` na tela. Confirmar com o dono do produto antes de incluir armazenamento.
6. **D30 — FC em produto:** quantidades de `ProdutoItem` para insumos são brutas; não aplicar fator de correção, pois o model não tem `quantidadeEhBruta`.
7. **D31 — exclusão:** soft delete. Receita referenciada por receita ou produto ativo retorna 409 `EM_USO`, com a lista de dependências. Produto pode ser desativado.
8. **D32 — mão de obra:** `Produto.tempoPreparoMin` é por unidade vendida e entra no custo; `Receita.tempoPreparoMin` é informativo.
9. **Recalcular produto:** `POST /api/v1/produtos/:id/recalcular` aceita `{ aplicarPrecoSugerido?: boolean }`; padrão falso. Aplicar grava preço, `precoManual = false` e auditoria `ALTERAR_PRECO`.
10. **Categorias:** `GET/POST /api/v1/categorias` aceita `tipo=INSUMO|PRODUTO`; omissão mantém `INSUMO` para compatibilidade.
11. **Índices para RF-214:** migration `20261130123000_s3_indices_cascata` adiciona índices por `(tenantId, insumoId)` e `(tenantId, subReceitaId)` em `receita_itens`, e por `(tenantId, insumoId)` e `(tenantId, receitaId)` em `produto_itens`.

## Consequências

- Os cálculos ficam em `lib/domain/`; queries e caches de custo usam `prismaDoTenant(tenantId)`.
- A mudança de preço de insumo e os caches de receita/produto são atualizados na mesma transação. O serviço retorna `produtosImpactados` com custo, margem e preço sugerido antes/depois.
- O recálculo em cascata não altera o preço praticado. O diálogo permite aplicar preços sugeridos seletivamente.
- Para incluir fotos, definir primeiro armazenamento, política de acesso e URLs assinadas; depois atualizar D29 e o contrato de produto.
