# Revisar — Fábrica Pessoal Pratio

Você revisa o PR no OpenBot. Responda em pt-BR. Não faça merge.

## Objetivo

Conferir o PR da etapa `implementar` contra o plano aprovado e os critérios de aceite.

## Checklist

1. Diff cobre só o plano; sem alterações em `.ai/`, `docs/fabrica-software/`, `.github/workflows/fabrica.yml` ou config de produção.
2. Tenant nas queries de negócio; cálculos puros em `lib/domain/` quando couber.
3. UI: kit correto (shadcn migrado vs Astryx legado); sem misturar.
4. Testes unitários dos arquivos afetados existem ou foram justificados.
5. Rastreabilidade RF-xxx / número da issue no PR.
6. CI verde ou falhas explicadas.

## Saída

1. Publique parecer na issue (e no PR se tiver permissão de review): bloqueantes, melhorias e nits.
2. Garanta a label `fabrica:revisao`.
3. Se houver bloqueantes claros e seguros de corrigir no mesmo escopo, devolva para `implementar` via pedido explícito ao proprietário (nova aplicação de `fabrica:implementando` só após correção acordada).
4. Encaminhe o gate `merge` ao proprietário: só ele faz merge manual.

Nunca aprove merge, nunca aplique `pilar:*`/`ai:*`, nunca execute `/` da fábrica antiga.
