# 0086 — Detalhe do negócio e gestão de assinatura (RF-010)

- Status: aceita
- Data: 2026-12-08
- Contexto: o backoffice listava tenants sem detalhe; a API de assinatura da plataforma aceitava só Grátis/Essencial e não cobria trial, próxima cobrança, override de limites nem histórico na UI. A gestão do catálogo `PlanoSaas` era só seed/código.
- Decisão:
  - Página `/admin/negocios/[id]` com identidade, assinatura, uso (NORMAL/AVISO/ATINGIDO), módulos vs plano, saúde e timeline via `AuditLog`.
  - Slug só como rótulo (sem vitrine; ADR 0059). CTA “Abrir painel” usa a sessão de suporte já existente.
  - Admin pode colocar tenant em Pro; self-service do tenant continua só Essencial.
  - Overrides nullable em `AssinaturaSaas` (`limitePedidosMesOverride`, `limiteProdutosOverride`, `limiteMembrosOverride`); limite efetivo = override ?? plano.
  - Botão “Aplicar módulos do plano” alinha `TenantModulo` aos `modulosIncluidos` (sem sync automático na troca de plano).
  - `/admin/planos` edita preço, limites e módulos no banco; seed só cria planos faltantes.
- Consequências:
  - Mudanças de plano no admin não sincronizam Asaas automaticamente.
  - Tenants já no plano passam a ver novos limites do catálogo na próxima consulta.
  - Histórico de assinatura reutiliza `AuditLog` (sem modelo `HistoricoAssinatura`).
