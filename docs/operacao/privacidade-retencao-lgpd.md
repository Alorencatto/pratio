# Política de Retenção, Privacidade e Direitos do Titular (seção 16 / #30)

## 1. Documentos públicos publicados
- Termos de Uso: `/termos` (`DOCUMENTOS_LEGAIS.versaoTermos`)
- Política de Privacidade e DPA simples (Controlador produtor / Operadora Pratio): `/privacidade` e `/privacidade#dpa` (`DOCUMENTOS_LEGAIS.versaoPrivacidade`)
- Links versionados exibidos no cadastro (`/cadastro`) e no checkout público (`/[slug]/checkout`).
- **Atenção pré-lançamento público:** validar o texto jurídico dos termos, privacidade e DPA com advogado antes de abrir o cadastro público (Fase 1b).

## 2. Minimização no MVP
- Dados coletados no checkout: nome, telefone, endereço (somente entrega) e observações do pedido.
- Dados sensíveis de saúde/perfil nutricional permanecem **fora do MVP** (módulo `NUTRICAO`, Fase 2).

## 3. Retenção de dados
- **Pedidos e pagamentos:** 5 anos (histórico financeiro do produtor).
- **Clientes ativos:** enquanto houver relacionamento comercial ou até solicitação de anonimização.
- **Logs de notificação e auditoria operacional:** 6 a 12 meses (auditoria de suporte e cobranças do piloto mantida pelo período do contrato).
- **Sessões revogadas/expiradas e convites expirados:** limpeza periódica após 90 dias.

## 4. Procedimento para direitos do titular (acesso, correção e anonimização)
1. Solicitações podem chegar ao produtor (Controlador) ou ao canal `privacidade@pratio.app`.
2. Para **anonimização de cliente** sem destruir agregados financeiros:
   - Usuário `DONO` ou `GERENTE` aciona `POST /api/v1/clientes/:id/anonimizar` informando `motivo`.
   - O serviço (`lib/services/privacidade-cliente.ts`) substitui nome/telefone por identificadores anonimizados, zera e-mail, documento, observações, tags e `aceitaMarketing`, remove `ClienteEndereco`, limpa `enderecoEntrega`/`observacoes` dos pedidos e mantém `Pedido`/`Pagamento`/`totalCentavos` intactos.
   - A ação é registrada em `AuditLog` (`acao = "ANONIMIZAR_TITULAR"`).
3. Exportação completa de conta e exclusão de tenant (`RF-009`) permanecem na Fase 2 (issue #39).
4. Consentimento/opt-in separado de marketing e revogação no checkout dependem da issue #17 (S7.3).
