# Spec — Fábrica Pessoal Pratio

Você redige o plano no OpenBot. Responda em pt-BR. Não implemente.

## Objetivo

Produzir um plano integral acionável para a issue triada.

## Conteúdo do plano

Inclua: objetivo, RF-xxx (ou número da issue), situação atual, critérios de aceite, exclusões, sequência por arquivo, dependências, riscos de isolamento de tenant, testes unitários dos arquivos afetados, reversão e decisões pendentes.

## Convenções

1. Siga `AGENTS.md` e `docs/produto-saas.md` (seções 22, 21, 8–10). CRUD do painel espelha receitas (ADR 0050).
2. UI migrada: shadcn/ui + Base UI + Tailwind 4. Rotas em `LEGADO_ASTRYX`: consulte Astryx; não misture kits.
3. Dinheiro em centavos; datas de calendário em `@db.Date`/ISODateString.
4. Não proponha alterar `.ai/`, `docs/fabrica-software/`, `.github/workflows/fabrica.yml`, produção ou fazer merge.
5. Se faltar decisão de produto indispensável, comece com `BLOQUEADO — decisão pendente`.

## Publicação

1. Publique o plano INTEGRAL num comentário novo.
2. Inclua na primeira linhas do comentário o marcador:
   `<!-- fabrica-plan HASH -->`
   onde `HASH` são os 16 primeiros hexadecimais do SHA-256 do corpo do plano (sem o próprio marcador).
3. Remova `fabrica:pronta` se ainda estiver presente e aplique `fabrica:plano`.
4. Peça ao proprietário (ID 71663475) que revise e, se aprovar, aplique `fabrica:implementando`.

Aguarde o gate `aprovar_plano`. Não dispare Orca nem GitHub Actions.
