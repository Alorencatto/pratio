# Pratio — design system (para drafts)

Produto: SaaS pt-BR para pequenos produtores de comida (doceria, marmita, salgados) controlarem pedidos, cardápio, produção e compras. Uso principal: celular, na cozinha, com as mãos ocupadas e pouco tempo.

## Base
- Astryx Design System, tema `neutral`: fundo #f1f1f1, superfícies #ffffff, texto #000 / secundário #474747, acento quase preto #1b1b1b, borda #00000014.
- Estados: sucesso #198100, erro #c9303a, alerta #ffce2f, informação #0074e2.
- Fonte Figtree. Corpo 16 px nas telas operacionais (o padrão do tema é 14 px); títulos 24–30 px, peso 600.
- Raios: elemento 10 px, cartão 12 px, folha (sheet) 28 px. Sombras suaves (low/med).
- Espaçamento em múltiplos de 4 px; margem lateral de 16 px no celular.

## Regras para mobile (Pixel 7, 412×915)
- Alvos de toque de no mínimo 44×44 px; botão principal com 48 px de altura e largura total no rodapé.
- Navegação inferior fixa com 4 itens (Hoje, Pedidos, Cardápios, Mais) e botão flutuante "+ Pedido".
- Formulários em uma coluna, com resumo fixo no rodapé quando há total/preço.
- Status sempre em linguagem humana e com cor: Pendente, Confirmado, Em produção, Pronto, Entregue, Cancelado; pagamento: Não pago, Sinal pago, Pago.
- Datas em pt-BR ("qua, 2 de dez"), dinheiro em R$ com vírgula.
- Ações destrutivas em vermelho e com confirmação.
- Vitrine pública usa a cor da marca do negócio (`corPrimaria`, ex.: #16A34A) só no cabeçalho, no botão principal e nos destaques; o resto segue o tema neutral.
- Pix: QR Code grande + botão "Copiar código Pix" (copia e cola), com o valor em destaque.

## Tom
Direto, amigável, frases curtas, "você". Sem jargão técnico. Exemplos: "Pedido salvo", "Falta pouco", "Ver lista de compras".
