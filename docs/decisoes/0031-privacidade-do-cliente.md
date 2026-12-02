# 0031 · Atendimento a solicitações de clientes (RF-703, #30)

A consulta e a correção usam o detalhe e o editor de clientes. Dono ou Gerente pode anonimizar o cadastro após finalizar ou cancelar os pedidos em aberto. A operação limpa contato, preferências, notas e endereços, invalida links públicos antigos e mantém itens, status, pagamentos, custos e valores necessários para consultas financeiras. O registro de auditoria identifica a operação e o ator, sem copiar os dados removidos.

A anonimização é irreversível e sua repetição é idempotente. O cadastro fica inativo com identificador interno fora do formato de telefone. O fluxo de retenção da plataforma e eventual exportação completa do tenant seguem nas entregas próprias.
