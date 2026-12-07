# Session Status

**Updated:** 2026-12-07
**Focus:** Issue #172 — RF-415 pacotes pré-pagos.

## Done
- RF-415 registrado (seção 5/10.14/D100), ADR 0081 e rastreabilidade.
- Schema + migração `20261207140000_pacotes_prepagos` (ModeloPacote, PacoteCliente, PagamentoPacote, ConsumoPacote, `pagoComPacoteCentavos`).
- Domínio `lib/domain/pacote.ts` + testes; serviços/APIs; abatimento no pedido e estorno no cancelamento; recebido antecipado no resumo financeiro.
- UI: `/pacotes` CRUD de modelos, venda na ficha do cliente, abatimento no formulário de pedido (criação).

## Next
- Alertas de pacote em Hoje (`listarAlertasDePacotes` já existe; falta plugar em `PrecisaDeVoce`).
- Extrato detalhado na UI do cliente; testes de integração/isolamento dos endpoints novos.
- Abatimento na edição do pedido e na recorrência (D5, fora desta fatia).
- Confirmar com Augusto se pacotes ficam no núcleo ou viram diferencial de plano.
