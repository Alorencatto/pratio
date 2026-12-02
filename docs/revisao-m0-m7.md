# Revisão de implementação M0–M7

O [plano do produto](produto-saas.md) separa os requisitos por fase. Esta revisão distingue lacunas de fluxos existentes, entregas em revisão e expansões que precisam ter o escopo confirmado antes de antecipar fases.

| Módulo | Evidência de implementação | Pendências de produto |
| --- | --- | --- |
| M0 · Conta e negócio | Cadastro, sessão, verificação, onboarding e configuração. Backoffice mínimo com lista de negócios. RF-008 no PR #65. | RF-006/007 (S8, adiada), RF-009 (exportação e exclusão), ampliação do RF-010 (planos, métricas e impersonação). |
| M1 · Insumos | Cadastro, categorias e preço em lote. RF-106/107/109 e D12 no PR #64. | RF-105 (referência nutricional), RF-108 (OCR de rótulo). |
| M2 · Receitas e produtos | Fichas, custos e precificação. RF-202 ganhou inclusão de sub-receita na tela. RF-207 no PR #64. | Foto do RF-203 condicionada à D29. RF-209–212 (nutrição, ficha PDF e etiquetas), RF-213 (variações e adicionais). |
| M3 · Vitrine | Cardápio, capacidade, checkout e acompanhamento. RF-311 no PR #63. | RF-306 (Pix dinâmico), RF-308/309 (cupons e domínios). |
| M4 · Pedidos | Cadastro manual, kanban, transições, pagamentos manuais, recibo PDF, descontos e WhatsApp assistido. RF-413 no PR #66. | RF-407 (WhatsApp automático), RF-411 (assinatura de clientes e geração recorrente). Reversão de estoque do RF-408 depende do módulo de estoque. |
| M5 · Produção | Hoje, produção por período, explosão de insumos e lista de compras com exportação. | RF-505 (ordem e baixa de estoque), RF-506 (etiqueta por pedido), RF-507 (previsão). |
| M6 · Entregas | Taxa fixa, agenda e transições básicas. | RF-602 (zonas), conclusão de RF-604/605 (atribuição e rota), RF-606 (comprovante). |
| M7 · Clientes | Cadastro, endereços, histórico e consentimento. | RF-704 (segmentação), RF-705 (perfil nutricional), RF-706 (reativação em lote). |

## Correções aplicadas nesta revisão

- **RF-202.** Seleção de sub-receitas no editor de cadastro e edição. O servidor rejeita ciclos e impede que uma receita já usada como sub-receita ganhe outro nível de composição. A seleção consulta somente receitas do negócio ativo.
- **RF-008 e RF-005.** O detalhe de receitas oculta também os custos dos ingredientes e sub-receitas. O detalhe de produtos oculta margem alvo e preço sugerido de quem não pode ver custos. Configurações e onboarding são reservados ao Dono.

## Dependências para ordenar a implementação

1. Integrar os PRs em revisão. A conclusão da revisão da matriz de papéis do RF-008 deve acompanhar o PR de equipe.
2. RF-411, RF-602/604/605 e RF-704 podem ser tratados em entregas próprias, com regras de recorrência, atendimento por zona e classificação de clientes definidas antes da implementação.
3. RF-105/209/210/211/212/705 compartilham a base nutricional. RF-505 e a reversão de estoque do RF-408 dependem de M8. RF-306 e RF-407 dependem dos provedores de Pix e WhatsApp.
4. A S8 tem decisão explícita de adiamento no [ADR 0017](decisoes/0017-e2e-fora-do-gate-e-cobranca-adiada.md). Retomar exige alterar essa decisão. A foto de produto também tem uma decisão de escopo em D29.
