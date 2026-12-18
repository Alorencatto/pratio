# Fábrica Pratio | Arquitetura de referência

O GitHub concentra os registros de negócio, decisões de escopo, código e revisão. Hermes é a interface operacional. Um planejador por repositório transforma demandas em propostas. Augusto escolhe o executor em cada aprovação.

```mermaid
flowchart TD
  A[Augusto] --> H[Hermes]
  H --> C[Comercial]
  H --> P[Projetos]
  H --> S[Suporte e operação]
  T[Monitoramento e tracing] -. futuro .-> S
  C -->|Escopo aceito| P
  S -->|Correção analisada| P
  P --> I[GitHub Issues e Projects]
  I --> W[GitHub Actions]
  W --> Q{Planejador}
  Q -->|Fila| O[Openbot]
  Q -->|Webhook| G[Grok Bot]
  Q -->|Manual| M[Rascunho local]
  O --> V[Plano versionado na issue]
  G --> V
  M --> V
  V --> R{Revisão de Augusto}
  R -->|Ajustar| W
  R -->|Aprovar| E{Executor}
  E --> X[Cursor Cloud]
  E --> B[Webhook do Orca]
  E --> L[cursor-local legado]
  B --> K[Claude Code ou Codex]
  L --> PR[Pull request]
  K --> PR
  X --> PR
  PR --> CI[CI e preview isolado]
  CI --> U[Revisão humana e merge]
  U --> D[Vercel e validação operacional]
```

## Operação dos três pilares

| Pilar | Entrada | Trabalho | Saída e responsabilidade |
|---|---|---|---|
| Comercial | Oportunidade, origem, dor, responsável e próxima data | Prospectar, registrar diagnóstico, preparar proposta e acompanhar retorno | Após aceite, o responsável autoriza converter o escopo sanitizado em projeto. Negociação e contatos permanecem humanos. |
| Projetos | Demanda direta ou issue filha vinculada | Planejar com código e RF, revisar riscos e critérios, aprovar versão e executor, implementar e testar | PR com Closes, evidências, riscos e reversão. Augusto revisa CI e preview e decide o merge. |
| Suporte | Sintoma, horário, impacto, ambiente, referência de trace | Reproduzir, separar fatos de hipótese, avaliar mitigação e risco | Converter correção autorizada em projeto. Após deploy, comparar o sinal com a linha de base e registrar recuperação antes de fechar o incidente. |

O proprietário ou Hermes publica /projeto seguido de nova linha e escopo autorizado na issue de origem. O workflow mantém uma filha por origem e leva somente o resumo. Se a criação falhar, confira a existência da filha antes de retirar fluxo:convertido. Não cole dados de clientes, anexos brutos ou segredos em issues. Propostas comerciais confidenciais permanecem fora do código.

## Contratos e estados

| Estado | Responsável | Próxima ação |
|---|---|---|
| pilar:projetos | GitHub Actions | Ler a issue de origem confiável ou aguardar /planejar do dono |
| ai:planning | Openbot ou Grok Bot | Publicar /proposta TICKET e plano completo em outra linha. Ticket contém revisão da issue e identificador aleatório. |
| ai:review-plan | Augusto | Pedir revisão ou publicar /aprovar VERSAO EXECUTOR. A versão liga título, corpo e texto do plano. |
| ai:local | GitHub Actions | Reservar a demanda aprovada. No Orca, enviar o webhook. O bot inicia o desenvolvimento. |
| ai:running | Executor | Acompanhar a sessão e o PR. Não equivale a sucesso. O bot do Orca aplica esta label ao começar. |
| ai:blocked ou ai:pause | Responsável humano | Investigar, verificar execução existente e liberar quando seguro |
| PR e entrega | CI e Augusto | Conferir testes, preview e reversão. Fazer merge e verificar o deploy. Atualizar origem e limpar labels manualmente. |

O painel Hermes lê issues e PRs. O instalador cria campos e importa até 500 issues abertas. No Project privado configure Auto-add de issues abertas do Pratio e três vistas por label de pilar. Etapa, prioridade, risco e executor são campos gerenciais manuais. Risco alto deve receber análise humana antes do despacho. A classificação não cria uma trava adicional por código.

## Limites e próximos componentes

- O despacho Orca usa webhook nativo, reserva por issue e worktree. Não há polling, limite global de custo ou de paralelismo. A sessão do Orca pode pedir confirmação. Nunca entregue segredos de produção aos workers. A API do Cursor Cloud usa um ID estável por issue. O webhook do Orca usa `execution_id` estável por aprovação. Consulte a sessão antes de repetir tentativas. `.ai/mac.py` é legado.
- Regras no prompt são orientações. Proteja main, workflows, identidades e bancos por controles das plataformas. O GitHub valida a conta do aprovador. Um bot usando o token do proprietário contornaria essa separação.
- O CI existente cobre lint, tipos, build, testes unitários e isolamento. Playwright é sob demanda. Não há merge automático, triagem contínua de CI, revisão automatizada independente nem retentativas de correção nesta versão.
- Próximo adaptador de suporte proposto: receber um alerta de Sentry ou OpenTelemetry, validar origem, remover payloads, deduplicar por ambiente + serviço + fingerprint, abrir ou atualizar a issue pilar:suporte. Guardar somente horário UTC, severidade, impacto, link restrito e trace ID. Nunca disparar desenvolvimento diretamente do alerta.
- Próxima evolução comercial: tarefas de follow-up por vencimento e revisão de mensagens antes do envio. Medir tempo entre demanda e aprovação, entre aprovação e PR, retrabalho e recuperação de incidentes. Não há conector CRM ou disparo de mensagens no pacote.

## Arquivos principais

| Caminho | Responsabilidade |
|---|---|
| .github/ISSUE_TEMPLATE/ e .github/pull_request_template.md | Formulários e evidências |
| .github/workflows/fabrica.yml e .ai/fabrica.py | Eventos, validação da proposta, autorização e despacho |
| .ai/orca.py | Cliente do webhook nativo do Orca |
| .ai/configurar.sh e .ai/conectar.sh | Project, labels e seleção do planejador |
| .ai/hermes/ | Skill e cliente de coordenação |
| .ai/openbot.py e .ai/openbot.md | Cliente de fila e instruções |
| .ai/grokbot.md | Rotina alternativa por webhook |
| .ai/mac.py | Legado do executor cursor-local; sem polling obrigatório |

[Ativação](hermes-grokbot.md) · [Execução](README.md) · [Orca](ORCA.md) · [Aceite](PILOTO.md)
