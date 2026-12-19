# ADR 0102 — Recorrência: prazo ao salvar e rastro do cron

**Status** — aceita  
**Requisito** — RF-411 (#158)  
**Data** — 2026-12-19

## Contexto

A geração continua na janela de 24 horas antes do corte (D81, ADR 0057). O cadastro, porém, marcava a próxima data só pelo calendário. Se o prazo dessa data já tinha passado, o cron seguinte gravava `PRAZO_EXPIRADO` sem aviso prévio. A tela também não dizia quando o pedido nasceria, e uma chamada recusada ao cron não deixava rastro consultável.

## Decisões

| Tema | Escolha |
| --- | --- |
| Janela | Permanece 24 horas antes do prazo. Sem botão “Gerar agora” nesta entrega |
| Salvar e retomar | A próxima data é a primeira ocorrência depois de hoje cujo prazo ainda está aberto |
| Aviso | A resposta do salvamento informa a data perdida e a primeira válida |
| Histórico | O pulo no cadastro não grava `PRAZO_EXPIRADO`; o cron continua registrando prazo vencido se a data já agendada expirar depois |
| Cron | Tabela `execucoes_cron` guarda resultado `OK`, `FALHA` ou `NAO_AUTORIZADO`, sem o segredo. Recusas repetidas no mesmo minuto não duplicam o registro |
| Tela | Recorrências mostra o prazo de criação, o último resultado e a última execução do cron |

## Consequências

O plano Grátis continua sem o módulo Assinaturas por padrão. Se o módulo estiver ligado e o limite de pedidos bloquear a geração, o histórico segue com `BLOQUEADO` e a data permanece para nova tentativa antes do prazo.
