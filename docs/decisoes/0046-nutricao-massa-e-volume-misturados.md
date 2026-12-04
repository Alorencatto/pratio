# ADR 0046 — Nutrição com itens em massa e volume

## Contexto

Receitas reais misturam ingredientes em g e ml (ex.: ganache com azeite). O cálculo rejeitava a mistura e impedia o recálculo mesmo com rendimento informado.

## Decisão

Quando a quantidade e a unidade finais vêm do rendimento (receita) ou do peso líquido (produto), cada item escala os macros na própria base (g ou ml). O resultado por 100 g/ml usa o rendimento informado. Sem rendimento, a soma das quantidades continua exigindo uma única base.

Conversão massa↔volume por densidade explícita no cadastro do insumo fica para quando a unidade do item não bater com a base nutricional do insumo.

## Consequências

Receitas mistas calculam. Etiqueta e vitrine seguem exigindo cálculo completo. Densidade rastreável permanece necessária só para equivalência fora da base do insumo.
