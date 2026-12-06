# 0074 — Modo foco de produção em tela cheia

- **Status:** aceita
- **Data:** 2026-12-06
- **RFs:** RF-505, RF-803 (e RF-509 quando sem Estoque)
- **Issue:** #150

## Contexto

Na bancada, a Produção densa é difícil de ler. O modo foco cobre um dia, sem menu, com cartões grandes. A D92/#147 e a marcação leve (#146) já destravam quem tem ou não Estoque.

## Decisão

1. Rota `/producao/foco?data=` no grupo `(folha)` (sem shell), Esc e “Sair” voltam à Produção no mesmo dia.
2. Um cartão por produto: planejado, produzido, −/+, “Marcar como pronto” e ficha técnica em gaveta.
3. Com Estoque: grava na ordem do dia; a baixa só em “Concluir o dia e dar baixa no estoque”, com confirmação (ADR 0025).
4. Sem Estoque: grava a marcação leve (ADR 0070), sem baixa.
5. Dia sem produtos: “Dia livre” e atalho de volta. Papéis sem produção redirecionam ao Hoje.

## Consequências

- Não altera regras de baixa nem RF-505/803 além da UI de foco.
- Entrada pelo botão na Produção (dia único) e por coluna do quadro.
