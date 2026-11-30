# 0011 — S5: cardápios, vitrine pública e checkout

- Status: aceita para o MVP; confirmar com o dono do produto as regras de sobreposição e o Pix manual.
- Data: 2026-11-30
- Contexto: a S5 conecta cardápio publicado ao pedido da S4, com checkout público, datas de atendimento e controle de capacidade.
- Decisão:
  - Cada negócio pode ter no máximo um cardápio publicado em qualquer data. Períodos sobrepostos são recusados dentro de transação protegida por advisory lock.
  - A disponibilidade é calculada por data e considera limite de item do cardápio e capacidade diária do produto. A criação, edição e cancelamento de pedidos usam o mesmo lock por produto/data para não exceder a capacidade em concorrência.
  - O checkout público cria pedido pendente, captura consentimento LGPD, reutiliza snapshots financeiros e grava token público aleatório. A chave de idempotência é única por negócio e vinculada ao hash do corpo da requisição.
  - Pix permanece manual no MVP: a chave cadastrada pelo negócio aparece na página privada por token do pedido; a confirmação é feita no painel pelo produtor. Não há gateway, QR Pix dinâmico ou webhook.
  - QR code aponta para `/{slug}`. A cópia de cardápio cria um rascunho para o período seguinte com preços e limites copiados; o prazo próprio é limpo.
  - A vitrine usa os dados de marca disponíveis e não oferece upload de imagem nesta etapa, enquanto a decisão de armazenamento de mídia permanece pendente.
- Consequências: duas publicações coincidentes exigem despublicar uma ou alterar as datas; requisições repetidas com mesma chave e conteúdo retornam o mesmo pedido; reuso da chave com conteúdo diferente é recusado.
