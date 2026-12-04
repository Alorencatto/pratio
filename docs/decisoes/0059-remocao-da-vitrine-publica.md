# 0059 — Remoção da vitrine pública

- Status: aceita
- Data: 2026-12-04
- Contexto: o Pratio deixa de ser canal de venda (decisão de produto de 04/12/2026). A storefront pública (`/{slug}`, checkout e acompanhamento por token) não deve mais existir. A issue #128 (iFood) reutilizará o modelo de pedidos por canal.
- Decisão:
  - Remover páginas `app/(vitrine)/[slug]/**`, APIs `app/api/public/**`, componentes de checkout/vitrine, `lib/services/vitrine-publica.ts`, `lib/tenant/tenant-publico.ts`, aviso por e-mail de pedido da vitrine e QR code público do cardápio.
  - Mover o aceite de convite de equipe para `app/(autenticacao)/convites/[token]`.
  - Manter o módulo interno de **cardápios** (produção da semana, etiquetas, preço override).
  - Manter `CanalPedido.VITRINE` e `OrigemCliente.VITRINE` no schema para pedidos/clientes históricos; não criar novos pedidos por esse canal.
  - Manter `vistoNoPainel`, `publicToken`, `chaveIdempotencia`/`hashIdempotencia` e `mensagemTopo` no banco (sem migração destrutiva); a UI deixa de depender do badge de pedidos não vistos da vitrine.
  - Logo em desenvolvimento passa a ser servido por `GET /api/v1/negocio/logo` (autenticado), não mais por slug público.
  - Pix estático (RF-311) permanece como serviço interno `obterPixDoPedido` para o painel/testes.
- Consequências:
  - Rotas `/{slug}`, `/{slug}/checkout` e `/{slug}/pedido/[token]` deixam de existir (404).
  - Enums históricos e filtros “Vitrine” continuam legíveis.
  - Canais `MANUAL`, `WHATSAPP` e `ASSINATURA` e o billing Asaas não mudam.
  - O PR #127 (melhorias de UI/Configurações) já estava mergeado na `main` quando esta remoção partiu; a limpeza de textos da vitrine em Configurações é complementar àquela fatia.
  - Reversão: restaurar os arquivos públicos da storefront e o serviço `vitrine-publica` a partir do histórico git.
