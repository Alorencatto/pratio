# 0080 — Motivo e parcelas das compras

- **Status:** aceita
- **Escopo:** RF-501, RF-503, RF-504 e RF-801; issue #140.

A projeção ao vivo distingue produção e reposição do mínimo sem alterar o cálculo da compra nem o snapshot. Para dividir o custo de embalagens inteiras, atribuímos primeiro à produção as embalagens necessárias para cobrir a demanda após abater o saldo; as embalagens restantes ficam na reposição. As parcelas somam o custo total em centavos. Quando uma embalagem cobre ambas as necessidades, o motivo continua sendo produção e reposição, embora a parcela de reposição possa ser zero. Sem Estoque, saldo e mínimo são zero. Custos continuam exclusivos de Dono e Gerente (D50).
