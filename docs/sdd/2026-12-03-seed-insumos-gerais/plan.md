# Plano: seed de insumos gerais

**Spec:** `docs/sdd/2026-12-03-seed-insumos-gerais/spec.md`

## Abordagem

Extrair os helpers hoje duplicados no seed de refeições para `prisma/seed-demo/apoio.ts` (categoria, fornecedor, nutrição, alergênicos, estoque inicial, receita e produto). O novo `prisma/seed-geral.ts` usa esses helpers para criar um tenant demo próprio e um catálogo neutro.

O comando é independente do `db:seed`: `pnpm db:seed:geral` executa `tsx prisma/seed-geral.ts`. A gravação passa pelos serviços de receita/produto/compra, então custo e nutrição são recalculados pelas regras reais.

## Arquivos e contratos

| Área | Arquivos prováveis | Mudança |
| --- | --- | --- |
| Dados | `prisma/seed-demo/apoio.ts`, `prisma/seed-geral.ts`, `prisma/seed-refeicoes.ts`, `prisma/seed.ts` | helpers compartilhados, catálogo genérico e comando |
| Scripts | `package.json` | `db:seed:geral` |
| Documentação | `README.md`, `docs/rastreabilidade.md`, `docs/decisoes/0047-*` | comando, rastreabilidade e fonte dos dados |

## Ordem e riscos

1. Extrair helpers e manter o seed de refeições funcionando.
2. Criar tenant demo, insumos, estoque, receitas e produtos.
3. Validar idempotência e cálculos.
4. Documentar.

Riscos: embalagens `UN` não podem compor produto no cálculo nutricional atual; por isso ficam apenas no estoque. A refatoração do seed de refeições precisa manter os mesmos valores (insumos, compra e produtos).
