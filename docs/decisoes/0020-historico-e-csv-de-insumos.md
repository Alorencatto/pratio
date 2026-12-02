# 0020 — Histórico e CSV de insumos

- RF-106 compara custos por unidade base e alerta para altas acima de 10% desde o registro anterior. O impacto na margem usa o resultado da cascata, com total por operação quando ela reúne vários insumos.
- RF-107 aceita CSV UTF-8 com até 500 linhas e 250 KB. A ação atualizar exige o ID de um insumo ativo do mesmo negócio e preserva a unidade base. Linhas inválidas impedem a confirmação integral.
- A confirmação revalida a prévia. Insumos, histórico de preços, auditoria e recálculo em cascata são gravados em uma transação.

O histórico grava a unidade base de cada novo preço. Registros legados com unidade desconhecida aparecem na tabela sem comparação percentual. O gráfico usa os registros com unidade igual à atual.
