# ADR 0085 — Créditos do assistente por plano (#180)

O bot não tinha freio por plano: só o teto fixo de R$ 50/mês de IA do painel. Esta entrega adiciona créditos mensais por plano, consumo atômico antes do modelo e um teto de custo unificado (painel + bot).

## Decisões (D1–D5)

| # | Escolha |
| --- | --- |
| D1 | Créditos com peso: **1** por mensagem de entrada, **5** por foto de nota |
| D2 | Grátis 50 · Essencial 300 · Pro 1.500 / mês civil (`null` = ilimitado) |
| D3 | Esgotado bloqueia novas consultas/IA; **confirmar/cancelar/desfazer** não consomem e seguem |
| D4 | Teto de custo único por tenant (padrão R$ 50) somando `IA_USO` do painel + `ChamadaModeloAssistente` |
| D5 | Backoffice pode conceder créditos extras no mês, com auditoria |

Resumo diário e alertas não passam por `/cota` e não consomem.

## Contrato HTTP (fonte para o n8n)

### `POST /api/assistente/v1/cota`

Auth: segredo + vínculo (igual às outras rotas do assistente). CSRF off.

```json
{ "tipo": "MENSAGEM" | "FOTO_NOTA", "mensagemId": "id-estavel-da-mensagem" }
```

Resposta (200):

```json
{
  "permitido": true,
  "estado": "OK" | "QUASE_NO_LIMITE" | "ESGOTADO" | "ILIMITADO",
  "usados": 12,
  "limite": 300,
  "restantes": 288,
  "renovaEm": "2027-01-01T03:00:00.000Z",
  "aviso": "opcional em 80%+",
  "texto": "só quando permitido=false",
  "codigo": "CREDITOS_ESGOTADOS | TETO_CUSTO_IA"
}
```

Idempotente por `(tenantId, mensagemId)`. Consumo com `pg_advisory_xact_lock`. Se `permitido=false`, o n8n deve responder `texto` **sem** chamar o modelo.

### Painel

- `GET /api/v1/assistente/cotas` — saldo do mês (Dono/Gerente)
- Assinatura e Configurações → Assistente → Uso mostram o saldo e alertas

### Backoffice

- `POST /api/v1/plataforma/negocios/[id]/creditos-assistente` `{ quantidade, motivo }` (superAdmin)

## Modelo

- `PlanoSaas.limiteCreditosAssistenteMes`
- `ConsumoCreditoAssistente` (ledger)
- `CreditoExtraAssistente` (extras do mês civil no fuso do tenant)
