# Polling iFood via n8n (piloto)

A Vercel Hobby só permite cron diário. No piloto, o fallback de 5 minutos do iFood roda no n8n já usado pelo assistente.

## Schedule Trigger

1. Nó **Schedule Trigger** a cada 5 minutos.
2. Nó **HTTP Request**:
   - Method: `POST`
   - URL: `https://<host>/api/cron/ifood-polling`
   - Header: `Authorization: Bearer {{$env.CRON_SECRET}}`
3. Sem regra de negócio no n8n: só dispara a rota; persistência, ack e isolamento ficam no Pratio.

## Variáveis

- `CRON_SECRET` — o mesmo da app
- `IFOOD_CLIENT_ID` / `IFOOD_CLIENT_SECRET` / `CHAVE_CRIPTOGRAFIA_INTEGRACOES` — na app (Vercel), não no n8n

## Depois do piloto

Migrar para Vercel Pro (cron a cada minuto) ou QStash, mantendo a mesma rota.
