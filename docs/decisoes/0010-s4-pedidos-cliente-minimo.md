# 0010 — S4: pedidos e cliente mínimo

- Status: aceita; seguir recomendações registradas, com confirmação do dono do produto pendente nos itens indicados.
- Data: 2026-11-30
- Contexto: a S4 implementa pedido manual e cliente mínimo. O documento distingue regras de pedido manual e de vitrine, e há divergência de permissão entre as seções 8.4 e 10.9.
- Decisão:
  - **D33:** pedido manual nasce `PENDENTE`; a opção explícita “Criar já confirmado” confirma dentro da mesma transação. *(Confirmação pendente.)*
  - **D34:** regras de prazo, antecedência mínima, pedido mínimo e capacidade não bloqueiam pedido manual. A UI informa que a disponibilidade deve ser confirmada antes de aceitar; capacidade permanece sem bloqueio na S4.
  - **D35:** recibo compartilhável é PDF gerado no servidor com jsPDF, sem navegador headless. A dependência já fixada no projeto foi validada em teste de integração, incluindo assinatura `%PDF`.
  - **D36:** mensagem usa modelo ativo do tenant, com fallback; sem acompanhamento público, remove-se a frase que contém `{{link}}`. A ação grava `NotificacaoLog` e `PedidoEvento` e abre `wa.me`. Envio automático fica fora da S4.
  - **D37:** pagamentos manuais entram confirmados, identificados por autor e data. Valor acima do saldo é recusado; estorno exige motivo e papel Dono ou Gerente. Pedido total zero é considerado pago.
  - **D38:** desconto é persistido em centavos, com motivo e auditoria. O limite percentual incide sobre o subtotal; excedê-lo exige Dono ou Gerente. Desconto não excede o subtotal.
  - **D39:** edição de itens só é permitida em `PENDENTE` e `CONFIRMADO`. Itens existentes preservam preço do snapshot; itens novos usam preço atual.
  - **D40:** cancelamento exige motivo e é permitido até `PRONTO`. Pagamentos ficam registrados para eventual estorno. Não há reabertura; duplicar é a alternativa. *(Confirmação pendente.)*
  - **D41:** status `SAIU_PARA_ENTREGA` cria/atualiza entrega mínima; `ENTREGUE` fecha a entrega. Endereço e taxa são capturados no pedido; zonas e atribuição de entregador ficam para S7.
  - **D42:** cadastro mínimo do cliente é manual, com nome e telefone normalizado em E.164; telefone duplicado responde conflito com o cliente existente. Endereços, perfil e consentimento LGPD ficam para S7.
  - **D43:** a numeração sequencial roda na transação da criação para que falhas não consumam número.
  - **D44:** autorizar transições conforme tabela da seção 10.9, mais específica que a seção 8.4: Cozinha conduz produção; Dono/Gerente fazem demais transições permitidas. *(Confirmação pendente.)*
  - **D45:** custo e margem só são retornados a papéis com permissão de custo; pagamentos só para Dono, Gerente e Atendente; Cozinha não recebe telefone/endereço; Entregador recebe somente pedidos de entrega elegíveis.
- Consequências: pedido e seus efeitos financeiros são auditáveis e isolados por tenant; pedido manual não depende das regras de disponibilidade da vitrine; pontos pendentes podem ser ajustados sem alterar o desenho de persistência.

## Rotas adicionais registradas

- `GET /api/v1/pedidos/:id/mensagem?evento=` e `POST /api/v1/pedidos/:id/notificacoes`
- `POST /api/v1/pedidos/:id/pagamentos/:pagamentoId/estornar`
- filtro `clienteId` em `GET /api/v1/pedidos`

Consentimento e preferência de marketing serão tratados com RF-703 na S7.
