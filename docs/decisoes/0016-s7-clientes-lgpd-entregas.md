# 0016 — S7: clientes completos, LGPD/marketing e agenda de entregas

- Status: aceita
- Data: 2026-12-01
- Contexto: a S7 conclui os requisitos `RF-701`, `RF-702`, `RF-703`, `RF-601` e `RF-603` da seção 22.5, evoluindo o cliente mínimo da S4 e integrando entregas fixas e agenda do dia sem antecipar funcionalidades `F2`/`F3` (zonas por bairro, roteirização otimizada, comprovante com foto ou exportação/exclusão RF-009).

## Decisões

1. **Endereços dentro do recurso de cliente (RF-701, seção 11.2):**
   - Mantidos exclusivamente os endpoints da seção 11.2 (`GET/POST /api/v1/clientes`, `GET/PUT /api/v1/clientes/:id`, `GET /api/v1/clientes/:id/pedidos`), gerenciando o conjunto de `ClienteEndereco` de forma transacional em `POST` e `PUT`.
   - Integridade reforçada no banco (`20261201120000_s7_clientes_enderecos_integridade`): chave composta `(clienteId, tenantId)` impede referência cruzada entre tenants e índice único parcial (`WHERE padrao = true`) garante no máximo um endereço padrão por cliente.
   - Se o cliente receber endereços sem nenhum marcado como `padrao`, o primeiro é marcado como padrão automaticamente; mais de um marcado como padrão é rejeitado com erro em pt-BR.

2. **Total gasto e histórico do cliente (RF-702):**
   - `GET /api/v1/clientes/:id/pedidos` pagina por cursor (`dataEntrega desc, numero desc, id desc`) e retorna o resumo agregado do cliente no tenant.
   - Regra de cálculo (`resumoHistoricoPedidos` em `lib/domain/cliente.ts`): soma `totalCentavos` de todos os pedidos do cliente no tenant com `status !== "CANCELADO"`, mantendo consistência com o painel Hoje e com a reserva de capacidade.

3. **Consentimento LGPD e opt-in de marketing (RF-703, seção 16.1):**
   - `consentimentoLgpdEm` (instante UTC) é obrigatório no checkout público (`consentimentoLgpd: true`), acompanhado de links para `/termos` e `/privacidade` (versão `2026-12-v1`) e exibição de `politicasComerciais` do negócio quando configuradas.
   - Opt-in de marketing (`aceitaMarketing`) é separado e **falso por padrão** tanto no checkout público quanto no cadastro manual.
   - Cadastros manuais não geram consentimento implícito (`consentimentoLgpdEm = null` salvo marcação expressa). Clientes legados com `consentimentoLgpdEm = null` preservam `null` ao editar outros dados.
   - Toda concessão ou revogação de consentimento/marketing é registrada em `AuditLog` (`acao: "CONSENTIMENTO"`, incluindo `versaoTermos`).
   - No checkout público, pedidos repetidos de um cliente que já havia optado por marketing não revogam silenciosamente o opt-in quando a caixa opcional fica desmarcada; a revogação é explícita no detalhe do cliente.

4. **Taxa fixa e agenda de entregas (RF-601, RF-603):**
   - A taxa fixa usa `Tenant.taxaEntregaPadraoCentavos` no checkout público e como padrão no pedido manual, exibida antes da confirmação e congelada em `Pedido.taxaEntregaCentavos` (alterações posteriores na configuração não recalculam pedidos históricos).
   - `GET /api/v1/entregas?data=YYYY-MM-DD` usa data civil no fuso do negócio, considera apenas `tipoEntrega = "ENTREGA"` e `status !== "CANCELADO"`, agrupa por janela de horário (cronológica, sem janela por último) e bairro (ordem alfabética pt-BR), e ordena por logradouro/número/pedido.
   - `PATCH /api/v1/entregas/:id` aceita `Entrega.id` ou `Pedido.id` e delega transições de status (`EM_ROTA`, `ENTREGUE`, `AGUARDANDO`) à máquina de estados existente (`transicionarStatus`, seção 10.9), sem criar novos status de pedido. `FALHOU` só é aceito quando o pedido está em `SAIU_PARA_ENTREGA`.

5. **Permissões por papel:**
   - Clientes (`/clientes`, `/api/v1/clientes/*`): `DONO`, `GERENTE`, `ATENDENTE`.
   - Entregas (`/entregas`, `/api/v1/entregas/*`): `DONO`, `GERENTE`, `ATENDENTE`, `ENTREGADOR` (este último vê apenas pedidos em `PRONTO`, `SAIU_PARA_ENTREGA` e `ENTREGUE`, sem custos nem notas internas de cliente). `COZINHA` não acessa clientes nem entregas.
