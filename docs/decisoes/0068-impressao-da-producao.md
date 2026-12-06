# 0068 — Impressão da produção pelo navegador

- **Status:** aceita
- **Data:** 2026-12-06
- **RFs:** RF-511
- **Issue:** #148

## Contexto

A Produção é só leitura na tela; o produtor precisa de uma folha do dia ou do período para trabalhar longe do computador. A decisão D93 (Augusto, 05/12/2026) escolheu a folha pelo navegador (opção A). Comparação com a semana anterior e PDF no servidor ficam de fora. RF-508 (PDF da lista de compras) e RF-506 (etiquetas) são outros assuntos.

## Decisão

1. Botão **Imprimir produção** na Produção abre `/producao/imprimir` com o mesmo período da URL.
2. A rota vive no grupo `(folha)`: autentica o tenant, carrega a marca e **não** monta menu lateral nem navegação inferior (a “rota de modo foco” antecipada na ADR 0067).
3. A folha lista produtos, quantidades e pedidos de origem (número e cliente). Custo só para Dono/Gerente (D50); a Cozinha não recebe o campo.
4. A impressão usa `window.print()` e CSS `@media print` (preto sobre branco, ações ocultas). Nada é impresso automaticamente se a consulta falhar: a página mostra erro com **Tentar de novo**.
5. Sem produção no período, o botão na Produção fica desabilitado com a explicação “Sem produção neste período”.

## Consequências

- Reaproveita `obterProducaoCompleta` e o quadro por dia; a montagem da folha é pura em `lib/domain/producao-impressao.ts`.
- Não introduz `jspdf` nesta feature; PDF de produção continua fora de escopo.
