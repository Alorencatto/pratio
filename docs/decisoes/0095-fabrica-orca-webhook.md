# 0095 — Fábrica: despacho do Orca por webhook

- Status: aceita
- Data: 2026-12-18
- Contexto: as rotas `orca-claude` e `orca-codex` dependiam de `.ai/mac.py` consultando issues com `ai:local` a cada 60 segundos. O Orca oferece automação nativa por webhook, com chave na URL e assinatura opcional Standard Webhooks.
- Decisão: o workflow existente `fabrica.yml` valida a aprovação humana e chama `.ai/orca.py`, que faz POST HTTPS no secret `PRATIO_ORCA_WEBHOOK_URL`. A demanda é reservada com o marcador `pratio-local` e `ai:local` antes do POST. O aceite HTTP só registra encaminhamento. O bot do Orca marca `ai:running` ao iniciar. `cursor-local` continua reconhecido, sem executor nativo. `.ai/mac.py` fica como legado, sem polling obrigatório. Secrets do Orca entram no job só em aprovação Orca do proprietário. Assinatura, quando configurada, segue Standard Webhooks; formato desconhecido interrompe o disparo.
- Consequências: deixa de ser necessário manter um Mac em consulta periódica para o Orca. Falha ou timeout bloqueia a issue e não troca de executor. Recuperação continua manual depois de conferir webhook, worktree e PR. Reversão: desligar `PRATIO_ORCA_ENABLED` e, se preciso, voltar o despacho local legado.
