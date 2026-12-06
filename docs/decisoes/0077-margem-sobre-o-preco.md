# 0077 — Margem sobre o preço (sem markup por enquanto)

- **Status:** aceita
- **Data:** 2026-12-06
- **RFs:** RF-205, RF-206
- **Issues:** #157, #164

## Contexto

A fórmula de preço sugerido é margem **sobre o preço**: `preço = custo / (1 − (margem + taxa + imposto)/100)`. Valores ≥ 100% só fariam sentido como markup sobre o custo. Feedback de uma nutricionista pediu aceitar > 100%; a hipótese é que ela pensa em markup.

## Decisão

1. **Opção A agora:** manter margem sobre o preço, com teto dinâmico (`100 − taxa − imposto`) e texto explicando (“50% ≈ preço o dobro do custo líquido de taxas”).
2. Margem incompatível lança `ErroDeNegocio` 422 (`MARGEM_INCOMPATIVEL`), nunca 500. Cascata e recálculo em lote usam `precoSugeridoOuNulo` e avisam o produto afetado.
3. Assistente e painel usam a mesma `margemReal` (maior taxa entre Pix e cartão; alvo do produto).
4. **Opção C (modo markup por negócio) depois**, só se produtores confirmarem que pensam em markup. Sem confirmação, permanece A.

## Consequências

- Sem migração de `margemAlvoPercent` e sem seletor de modo nesta entrega.
- UI mostra o teto e a explicação em produto e em Configurações → Preços e margem.
