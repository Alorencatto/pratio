---
displayName: Fábrica pronta (manual)
x-runtime: openbot
x-trigger-note: Aplicada manualmente pelo proprietário no GitHub; OpenBot escuta issue.labeled.
triggers:
  - provider: github
    event: issue_labeled
    filter:
      repos:
        - Alorencatto/pratio
      labels:
        in:
          - fabrica:pronta
---

# Automação `pronta`

O proprietário (GitHub ID `71663475`) aplica a label `fabrica:pronta` na issue
para iniciar o piloto. Não há GitHub Actions, nem disparo por `pilar:*`, `ai:*`
ou comentários `/`.

## Ao disparar

1. Confirme que a label aplicada é exatamente `fabrica:pronta` e que a issue
   não é um pull request.
2. Encaminhe ao foreman na etapa `triagem` do blueprint em `factory.yaml`.
3. Não interprete esta label como aprovação de plano nem como ordem de
   implementação. Aprovação = `fabrica:implementando` pelo proprietário.
4. Ignore eventos de `fabrica:plano`, `fabrica:implementando` e `fabrica:revisao`
   nesta automação — o workflow OpenBot «Pratio · Fábrica Pessoal» trata
   delegação ao Orca e revisão nesses outros gatilhos.
