# ADR 0034 — Cobrança da Fase 1b com Asaas sandbox

- **Status:** aceito para implementação em 02/12/2026
- **Contexto:** a validação comercial da issue #21 foi considerada concluída fora do GitHub. A Fase 1b precisa de um preço único, um gateway brasileiro e um fluxo que possa ser homologado sem movimentar dinheiro real.
- **Decisão:** usar Asaas no sandbox durante desenvolvimento e homologação, com `ASAAS_API_KEY`, `ASAAS_API_URL` e `ASAAS_WEBHOOK_TOKEN` somente em ambiente. O plano Essencial é cobrado a **R$ 39,90/mês (3.990 centavos)**. O cadastro começa em trial de 14 dias com recursos Pro; depois pode contratar Essencial ou continuar no Grátis. O Pro não é vendido enquanto os módulos F2 descritos no produto não estiverem completos.
- **Cancelamento:** cancela cobranças futuras no gateway e migra a assinatura local para Grátis, preservando dados. Não há prorrata no MVP.
- **Inadimplência:** webhook marca `INADIMPLENTE`; a carência é de três dias. O cron suspende somente novas criações após a carência; leituras e acompanhamento público continuam acessíveis.
- **Webhooks:** o header `asaas-access-token` é comparado em tempo constante. O evento é persistido por `(provedor, eventoId)` antes do processamento; repetições não repetem a transição e o payload original não é editado.
- **Consequências:** o sandbox deve ser configurado e testado antes de qualquer chave de produção. A homologação externa continua dependente de uma conta Asaas sandbox e de uma URL pública para webhook.

Referências: RF-006, RF-007, RF-010, issues #21–#26, [documentação oficial de assinaturas](https://docs.asaas.com/docs/creating-a-subscription) e [webhooks](https://docs.asaas.com/docs/receive-asaas-events-at-your-webhook-endpoint).
