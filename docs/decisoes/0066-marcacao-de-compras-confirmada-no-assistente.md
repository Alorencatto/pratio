# ADR 0066 — Marcação de compras confirmada no assistente

A marcação de itens comprados (RF-504, #137) usa uma intenção persistida com prévia, prazo de cinco minutos e chave de idempotência. A API resolve o vínculo ativo e verifica o papel e o chat privado antes de preparar, confirmar, cancelar ou desfazer. O chat e o autor da prévia são gravados na ação.

O painel e o assistente compartilham a atualização do checklist. A confirmação usa uma transação serializável para validar a prévia, atualizar a lista, auditar o efeito e guardar o resultado. A reversão restaura as marcações da prévia em até cinco minutos se o estado atual ainda corresponder ao resultado confirmado.
