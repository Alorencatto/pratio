# 0021 — Sinal e saldo (RF-413)

O percentual inteiro de 0 a 100 do cardápio de encomenda substitui o padrão do negócio. Campo vazio herda o padrão. Outros tipos de cardápio não cobram sinal. O pedido guarda percentual e sinal em centavos, calculado sobre o total com entrega e arredondado para cima no meio centavo. O Pix cobra o restante do sinal até sua quitação e depois o saldo total. Somente pagamentos confirmados entram no cálculo. O registro manual e os estornos seguem RF-404, com estado financeiro independente do operacional.

Se o total for reduzido após a criação, o Pix limita o sinal ao novo total. O valor originalmente combinado continua disponível no pedido e no recibo.
