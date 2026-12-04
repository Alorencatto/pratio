# ADR 0047 — Origem dos dados nutricionais do seed de demonstração

## Contexto

O seed de desenvolvimento passou a incluir um catálogo de refeições com valores nutricionais reais nos insumos. O [ADR 0036](0036-taco-licenca-e-redistribuicao.md) bloqueia importar e redistribuir dados da TACO até haver autorização escrita do NEPA/UNICAMP, mas autoriza expressamente fontes alternativas.

## Decisão

Os valores por 100 g dos seeds de demonstração — o de refeições (`Salgados do Bruno`, via `pnpm db:seed`) e o de insumos gerais (`Cozinha Demo`, via `pnpm db:seed:geral`) — vêm da **USDA FoodData Central (SR Legacy)**, obra de domínio público do governo dos Estados Unidos, e ficam gravados como override manual (`origem = OVERRIDE`), com observação citando a fonte.

Nenhum arquivo, CSV ou dump da TACO é adicionado ao repositório. Valores ausentes na fonte são gravados como `TRACO` (nulo), não como zero, para não afirmar ausência de nutriente.

## Consequências

O seed continua utilizável em demonstrações e testes manuais sem violar o ADR 0036. A troca futura por uma base licenciada (TACO autorizada ou outra) exige revisar este ADR e o seed. Os valores são ilustrativos e não substituem análise laboratorial nem a responsabilidade do produtor sobre o rótulo.
