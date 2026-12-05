# ADR 0065 — Auditoria de mensagens do assistente

A auditoria de uso do chat (issue #137) mantém registros por mensagem e por chamada de modelo. Uma interação pode consumir vários modelos ou responder sem chamada. A identidade vem do vínculo de canal autenticado. Mensagens e chamadas têm chaves de deduplicação próprias.

O consumo é agregado por usuário, modelo, provedor, moeda e origem do custo. O custo informado fica em milionésimos da moeda de origem para evitar arredondamento por mensagem. Uso sem preço fica indisponível. A consulta exige papel Dono ou Gerente no tenant.

O texto expira após 90 dias e o cron diário remove o conteúdo vencido preservando as métricas. Comandos de vínculo com código têm o texto descartado já na entrada. A ingestão recebe mensagens e metadados de uso, sem receber prompts internos ou resultados brutos de ferramentas.
