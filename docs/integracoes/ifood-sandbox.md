# Como obter sandbox / credenciais iFood

Necessário para homologação e testes reais. Schema, margem, HMAC e fixtures funcionam sem isso.

1. Conta **Profissional (CNPJ)** em [developer.ifood.com.br](https://developer.ifood.com.br).
2. Criar aplicação **centralizada**, categoria **PDV**, CNPJ do Pratio.
3. Guardar `clientId` e `clientSecret` (o secret assina o webhook).
4. Usar a loja/app de teste provisionados pela conta; gerar `PLACED` no portal de pedidos de teste.
5. Webhook HTTPS único: `https://<host>/api/webhooks/ifood`.
6. Autorizar a loja no app; anotar o `merchantId`.
7. Vincular no piloto: `POST /api/v1/plataforma/integracoes/ifood/conexoes` (superAdmin) com `{ tenantId, merchantIdExterno, nomeLoja }`.
8. Env na Vercel/local (nunca no repo):

```bash
IFOOD_CLIENT_ID=...
IFOOD_CLIENT_SECRET=...
CHAVE_CRIPTOGRAFIA_INTEGRACOES=$(openssl rand -hex 32)
```

9. Polling de 5 min: ver [ifood-polling-n8n.md](ifood-polling-n8n.md).
10. Homologação Order+Events depois da Fase 2 estável; Catalog (Fase 3) depois.

ADR: [0088](../decisoes/0088-integracao-ifood-app-centralizado.md). Issue: #128.
