# Pedidos no dia a dia

- RFs — RF-011, RF-401, RF-412 e RF-414 descritos na issue #100.
- Resultado esperado — avisar sobre pedidos recebidos pela vitrine, acelerar a repetição do último pedido de um cliente e facilitar a seleção de referências por autocomplete.
- Critérios de aceite — e-mail e contador de pedidos novos; atualização da lista sem recarga; repetir os itens do último pedido com preços atuais e data editável; autocomplete por teclado/leitor de tela em referências de cadastros, com busca, seleção e estados vazios/erro.
- Validação — testes unitários afetados e verificações locais pertinentes. O isolamento por tenant deve ser mantido nos serviços e endpoints.

## Etapas

- [x] Pedido manual rápido: data inicial apropriada e repetição do pedido mais recente do cliente.
- [x] Aviso de pedido recebido pela vitrine: contador, atualização periódica e e-mail.
- [x] Autocomplete nas referências entre cadastros, preservando seletores de enums.
- [x] Atualizar rastreabilidade dos requisitos cobertos.

O contador é compartilhado pelo negócio. Abrir o detalhe como Dono, Gerente ou Atendente marca o pedido como visto. A migração inicializa os pedidos anteriores como vistos. O aviso por e-mail é enviado a Donos e Gerentes ativos.
