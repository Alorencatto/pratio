# Session Status

**Updated:** 2026-12-21
**Focus:** Motor da Sonda pelo CEP de configuração, Max/Delta indisponíveis e `/compras` só com as três lojas de Salto.

## Done nesta sessão
- Parser da Sonda ignora o template JavaScript, lê SKU numérico e pagina a busca pública.
- CEP `13327-300` da fonte Sonda lê `/salto2` e só aceita afiliação `Salto 2`. CEP sem loja atendida falha sem gravar preço da Mooca.
- `/compras` e ligações filtram Pague Menos, São Vicente e Tenda.
- Max sem preço público e Delta sem vitrine pública falham isolados, sem crawler para contornar.
- ADR 0109 e D121.

## Next
- Conferir o comparativo de marcas da #227 na tela quando o app e o banco locais estiverem disponíveis; a issue continua aberta até essa conferência.
- Coleta CLI da Sonda: `pnpm coleta:mercados --mercado SONDA --alimento "farinha de trigo"`.

## Notes
- Delivery da Sonda não atende CEP de Salto. A vitrine pública de Salto 1 não trouxe grade; a de Salto 2 trouxe 21 ofertas de farinha na leitura ao vivo, incluindo a página seguinte.
