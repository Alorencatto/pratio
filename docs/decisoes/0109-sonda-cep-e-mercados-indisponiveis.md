# 0109 — Sonda pelo CEP de configuração e mercados sem preço público

- **Status:** aceita
- **Data:** 2026-12-21
- **Referência:** motor de coleta da CLI (D120)

## Contexto

A busca pública do Sonda em `/delivery/busca` devolvia a loja Delivery Mooca e o parser lia o template JavaScript `item_id: "'" + codigoMaterial`, gravando um SKU falso e perdendo o primeiro produto real. A página seguinte da busca não era lida. O delivery da Sonda não atende CEP de Salto. A vitrine `/salto2` publica preço com afiliação `Salto 2`; `/salto1` não trouxe grade pública. Max Atacadista segue institucional e a loja Delta respondeu sem preço público utilizável. A tela `/compras` listava qualquer `MercadoFonte` já gravado, então uma coleta da CLI podia vazar Sonda, Max e Delta para o comparativo.

## Decisão

1. O parser da Sonda aceita só `item_id` numérico no bloco `view_item_list` e segue o link público da página seguinte.
2. A coleta usa o CEP configurado em `MercadoFonte.cep`. O CEP da loja Salto 2 (`13327-300`) lê `/salto2` e só grava oferta se a afiliação da página for `Salto 2`. O CEP da loja Salto 1 (`13323-000`) tenta `/salto1` e falha se a grade pública não vier. Outro CEP consulta o formulário público de disponibilidade; região não atendida ou loja ainda em Delivery Mooca falha sem gravar preço.
3. A fonte Sonda passa a usar o CEP e o endereço da loja Salto 2. A tela `/compras` e as ligações listam só Pague Menos, São Vicente e Tenda.
4. Max Atacadista sem preço no HTML e Delta sem preço público, inclusive HTTP 403, falham isolados com mensagem de indisponibilidade. A coleta não chama crawler para contornar ausência de preço ou bloqueio.
5. Nenhuma coleta grava `Insumo` nem `InsumoPrecoHistorico`.

## Consequências

- D121 na seção 19.
- A CLI pode persistir ofertas válidas da Sonda Salto 2 no catálogo global, fora da interface.
- CEP de configuração que não resolve loja pública atendida deixa a fonte com falha e sem oferta nova.
