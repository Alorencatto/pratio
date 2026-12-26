# Fábrica Pessoal · Pratio (piloto)

Definição declarativa no [Open Factory Spec v0.2.0](https://github.com/warpdotdev/open-factory-spec)
para um piloto paralelo à fábrica existente. **Não altera** `.ai/`,
`docs/fabrica-software/` nem `.github/workflows/fabrica.yml`.

Runtime: **OpenBot** (orquestração, triagem/spec, revisão de PR) + **Orca IDE**
(implementação via webhook) + **GitHub** (issues, labels, PRs, CI).

## Labels (`fabrica:*`)

| Label | Quem aplica | Significado |
| --- | --- | --- |
| `fabrica:pronta` | Proprietário (ID `71663475`) | Início manual do fluxo |
| `fabrica:plano` | OpenBot (foreman) | Plano publicado; aguarda aprovação humana |
| `fabrica:implementando` | Proprietário | Plano aprovado → GitHub Actions → Orca |
| `fabrica:revisao` | Orca (ao abrir PR) / OpenBot | PR pronto para parecer e merge humano |

Zero colisão com `pilar:*`, `ai:*` ou comentários `/` da fábrica antiga.

## Fluxo ponta a ponta

```text
GitHub (fabrica:pronta)
  → OpenBot triagem + spec (fabrica:plano)
  → gate humano aprovar_plano (fabrica:implementando pelo dono)
  → Actions fabrica-pessoal.yml
  → webhook Orca IDE (Pratio Developer)
  → PR + fabrica:revisao
  → OpenBot review
  → gate humano merge (manual)
```

1. Crie ou escolha uma issue pequena (piloto: documentação ou correção isolada).
2. Aplique `fabrica:pronta` com a conta do proprietário.
3. OpenBot tria e publica o plano com `<!-- fabrica-plan HASH -->` + `fabrica:plano`.
4. Revise o plano. Se ok, aplique `fabrica:implementando` (opcional: comentário
   `executor: orca-codex` antes; padrão `orca-claude`).
5. O workflow valida dono + label, reutiliza `.ai/orca.py` (sem modificá-lo) e
   POST no webhook com o contrato de `docs/fabrica-software/ORCA.md`.
6. O bot Orca implementa, abre PR e marca `fabrica:revisao`.
7. OpenBot revisa; só o proprietário faz merge.

## OpenBot — workflow «Pratio · Fábrica Pessoal»

Configure um workflow separado do planejador antigo. Sugestão de mapa:

| Passo | Tipo | Detalhe |
| --- | --- | --- |
| Trigger | GitHub `issues.labeled` | Label `fabrica:pronta` em `Alorencatto/pratio`; ignorar PRs |
| Agent · triagem | Prompt | `.factory/stages/triagem.md` + worker foreman |
| Agent · spec | Prompt | `.factory/stages/spec.md`; publicar plano + `fabrica:plano` |
| Approval gate | Humano | Esperar label `fabrica:implementando` pelo owner `71663475` |
| (Implementação) | Externo | Actions + Orca — OpenBot não codifica nesta etapa |
| Trigger secundário | GitHub PR / label | `fabrica:revisao` ou PR que referencia a issue |
| Agent · review | Prompt | `.factory/stages/revisar.md` + worker review |
| Approval gate | Humano | Merge manual pelo proprietário |
| Outputs GitHub | Labels/comentários | Só `fabrica:*`; nunca `pilar:*` / `ai:*` / `/aprovar` |

### Prompt pronto para `edit_workflow`

Cole no OpenBot (ajuste IDs de conexão GitHub se o assistente pedir):

```text
Crie ou atualize o workflow OpenBot chamado exatamente "Pratio · Fábrica Pessoal".

Objetivo: orquestrar o piloto .factory/ do repositório Alorencatto/pratio
(Open Factory Spec 0.2.0) sem colidir com a fábrica antiga (pilar:*, ai:*, /comandos).

Triggers:
1) GitHub issues.labeled quando label.name == "fabrica:pronta" e a issue não é PR.
2) GitHub quando a issue/PR receber label "fabrica:revisao" (etapa de revisão).

Passos do agente:
A) Se trigger = fabrica:pronta:
   - Ler AGENTS.md e .factory/workers/foreman/worker.md.
   - Executar .factory/stages/triagem.md; se fora de escopo, comentar e encerrar.
   - Executar .factory/stages/spec.md: publicar plano INTEGRAL em pt-BR com
     marcador <!-- fabrica-plan HASH --> (HASH = 16 primeiros hex do SHA-256 do
     corpo do plano), remover fabrica:pronta se presente, aplicar fabrica:plano.
   - PARAR e aguardar aprovação humana. Não implementar.

B) Gate de aprovação (aprovar_plano):
   - Só continua quando o usuário GitHub id 71663475 aplicar fabrica:implementando.
   - Não trate comentários de bots nem outras labels como aprovação.
   - A implementação é externa (GitHub Actions fabrica-pessoal.yml → Orca).
     OpenBot não escreve código nesta etapa.

C) Se trigger = fabrica:revisao (ou PR ligado à issue do piloto):
   - Ler .factory/workers/review/worker.md e .factory/stages/revisar.md.
   - Publicar parecer (bloqueantes / melhorias / nits).
   - Não fazer merge. Pedir merge manual ao proprietário.

Regras globais:
- Labels permitidas: apenas fabrica:pronta, fabrica:plano, fabrica:implementando, fabrica:revisao.
- Nunca aplicar pilar:*, ai:*, nem responder a comentários que começam com /.
- Nunca alterar .ai/, docs/fabrica-software/, .github/workflows/fabrica.yml, secrets ou produção.
- Português do Brasil; citar RF-xxx quando existir.
- Usar edit_workflow / ferramentas nativas do OpenBot para persistir este workflow.
```

## Orca IDE — automação «Pratio Developer»

O despacho reutiliza os mesmos secrets/variáveis da fábrica antiga:

- variável `PRATIO_ORCA_ENABLED=true`
- secrets `PRATIO_ORCA_WEBHOOK_URL` e `PRATIO_ORCA_WEBHOOK_SECRET` (opcional, `whsec_`)

Payload e assinatura: idênticos a `.ai/orca.py` / `docs/fabrica-software/ORCA.md`
(`event=issue.approved`, Standard Webhooks). O workflow
`.github/workflows/fabrica-pessoal.yml` só roda quando a label é
`fabrica:implementando` **e** o ator é o proprietário `71663475`. Não dispara em
`fabrica:pronta`, `fabrica:plano` ou `fabrica:revisao`.

### Ajuste mínimo no bot Orca

A automação atual do bot valida marcadores/labels da fábrica antiga (`ai:local`,
`pilar:projetos`, `<!-- pratio-plan -->`). Para este piloto, atualize o prompt da
automação **Pratio Developer** (ou crie uma automação irmã no mesmo webhook) para:

1. Aceitar issues com `fabrica:implementando` (sem exigir `ai:*` / `pilar:*`).
2. Validar `<!-- fabrica-plan HASH -->` e gravar `<!-- fabrica-orca execution_id -->`.
3. Ao concluir, aplicar `fabrica:revisao` e remover `fabrica:implementando`.
4. Continuar recusando merge, `.ai/`, workflows legados e produção.

O endpoint do webhook pode permanecer o mesmo: o shape do JSON não muda.

## Estrutura

```text
.factory/
├── factory.yaml
├── README.md
├── stages/{triagem,spec,implementar,revisar}.md
├── workers/{foreman,implement,review}/worker.md
├── automations/pronta/automation.md
└── scripts/despachar-implementacao.py
.github/workflows/fabrica-pessoal.yml
```

## Piloto com 3 issues

1. Crie as quatro labels `fabrica:*` no repositório.
2. Confirme OpenBot com o workflow acima e Orca com o ajuste de labels.
3. Issue A (docs): `fabrica:pronta` → plano → **pare** em `fabrica:plano` (não aprove).
4. Issue B (docs): fluxo completo até PR; revise e **não** faça merge se for só ensaio.
5. Issue C (código mínimo): fluxo completo com CI; merge só se a mudança for desejada.
6. Confirme que `fabrica.yml` / labels `pilar:*` / `ai:*` não reagiram a esses eventos.

## Verificação local

```bash
python3 -c "import yaml; yaml.safe_load(open('.factory/factory.yaml')); yaml.safe_load(open('.github/workflows/fabrica-pessoal.yml'))"
python3 -B .ai/test_orca.py   # contrato reutilizado; sem mudar .ai/
```
