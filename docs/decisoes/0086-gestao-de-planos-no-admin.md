# ADR 0086 — Gestão de planos e assinatura no admin (RF-010)

O backoffice listava negócios e operava o piloto, mas não permitia editar o catálogo SaaS nem trocar o plano de um tenant pela UI. A seção 12.4 e o RF-010 pedem gestão de planos.

## Decisão

1. **Catálogo em `/admin`:** listar e editar `PlanoSaas` (preço, limites de pedidos/produtos/membros/créditos do assistente, módulos, ativo) via `GET/PATCH /api/v1/plataforma/planos…`.
2. **Assinatura do negócio:** painel para qualquer tenant — trocar plano (`gratis` | `essencial` | `pro`), status de cobrança e conceder créditos extras (mesmo endpoint da #180).
3. **Fonte de verdade em runtime:** banco. `lib/config/planos.ts` + seed continuam sendo o default; **re-seed sobrescreve** o catálogo.
4. **Auditoria:** troca de plano/status do tenant segue em `AuditLog` (`ALTERAR_ASSINATURA_PLATAFORMA`). Edição do catálogo global não grava `AuditLog` porque a tabela exige `tenantId` (sem migração nesta entrega).

## Fora

- Criar/excluir códigos de plano novos pela UI.
- Pacotes avulsos de crédito pagos.
- Impersonação (já coberta em outro fluxo do piloto).
