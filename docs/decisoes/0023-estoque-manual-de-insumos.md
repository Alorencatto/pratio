# 0023 — Estoque manual de insumos (RF-801/RF-802)

A primeira fatia da #44 usa os modelos existentes de estoque e movimentação. O módulo começa desligado e pode ser ativado nas configurações. Dono, Gerente e Cozinha acessam o estoque de insumos.

Quantidades e mínimos usam g, ml ou un conforme a unidade base do insumo. A precisão é de três casas decimais e itens em un exigem valores inteiros. Ajuste recebe a contagem física como saldo final. Entrada soma, saída e perda subtraem. A operação exige motivo e saldo não negativo. Estoque cadastrado impede a alteração da unidade base do insumo.

A movimentação grava saldo anterior, saldo atual, quantidade movimentada, autor, tipo, motivo e horário. Saldo e histórico são persistidos na mesma transação. A lista sinaliza itens com saldo inferior ao mínimo. A edição do mínimo é auditada.
