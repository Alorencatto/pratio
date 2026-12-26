# Fábrica Pessoal · Pratio (piloto)

Definição declarativa no [Open Factory Spec v0.2.0](https://github.com/warpdotdev/open-factory-spec)
para um piloto paralelo à fábrica existente. **Não altera** `.ai/`,
`docs/fabrica-software/` nem `.github/workflows/fabrica.yml`.

**Sem GitHub Actions neste piloto.** Quem monitora status/labels e delega funções
é o **OpenBot**; o **Orca IDE** só executa a implementação; o **GitHub** é a
fonte de verdade de issues, labels, PRs e o CI já existente (`ci.yml`).

## Arquitetura

| Peça | Responsabilidade |
| --- | --- |
| **GitHub** | Issues, labels `fabrica:*`, PRs, CI existente |
| **OpenBot** | Monitora labels/status; triagem + spec; pausa na aprovação humana; **delega direto ao Orca** (webhook no ambiente do OpenBot); revisão de PR |
| **Orca IDE** | Recebe a delegação do OpenBot, implementa em worktree, abre PR, aplica `fabrica:revisao` |

## Labels (`fabrica:*`)

| Label | Quem aplica | Significado |
| --- | --- | --- |
| `fabrica:pronta` | Proprietário (ID `71663475`) | Início manual do fluxo |
| `fabrica:plano` | OpenBot (foreman) | Plano publicado; aguarda aprovação humana |
| `fabrica:implementando` | Proprietário | Plano aprovado → OpenBot delega ao Orca |
| `fabrica:revisao` | Orca (ao abrir PR) / OpenBot | PR pronto para parecer e merge humano |

Zero colisão com `pilar:*`, `ai:*` ou comentários `/` da fábrica antiga.

## Fluxo ponta a ponta

```text
GitHub (fabrica:pronta)
  → OpenBot triagem + spec (fabrica:plano)
  → gate humano aprovar_plano (fabrica:implementando pelo dono)
  → OpenBot valida e POST webhook Orca (issue.approved)
  → Orca IDE implementa → PR + fabrica:revisao
  → OpenBot review
  → gate humano merge (manual)
```

1. Crie ou escolha uma issue pequena (piloto: documentação ou correção isolada).
2. Aplique `fabrica:pronta` com a conta do proprietário.
3. OpenBot tria e publica o plano com `<!-- fabrica-plan HASH -->` + `fabrica:plano`.
4. Revise o plano. Se ok, aplique `fabrica:implementando` (opcional: comentário
   `executor: orca-codex` antes; padrão `orca-claude`).
5. OpenBot confere dono + plano vigente e **chama o webhook do Orca** (URL/secret
   no ambiente do OpenBot), com o contrato de `docs/fabrica-software/ORCA.md`.
6. O bot Orca implementa, abre PR e marca `fabrica:revisao`.
7. OpenBot revisa; só o proprietário faz merge.

## OpenBot — workflow «Pratio · Fábrica Pessoal»

Configure um workflow separado do planejador antigo. Mapa sugerido:

| Passo | Tipo | Detalhe |
| --- | --- | --- |
| Trigger | GitHub `issues.labeled` | `fabrica:pronta` → triagem + spec |
| Agent · triagem/spec | Prompt | `.factory/stages/{triagem,spec}.md` + foreman |
| Approval gate | Humano | Esperar `fabrica:implementando` pelo owner `71663475` |
| Trigger | GitHub `issues.labeled` | `fabrica:implementando` pelo dono → **delegar ao Orca** |
| Delegação Orca | HTTP | POST `issue.approved` (URL/secret no OpenBot) |
| Trigger | Label/PR | `fabrica:revisao` ou PR que referencia a issue |
| Agent · review | Prompt | `.factory/stages/revisar.md` + worker review |
| Approval gate | Humano | Merge manual pelo proprietário |
| Outputs GitHub | Labels/comentários | Só `fabrica:*`; nunca `pilar:*` / `ai:*` / `/aprovar` |

### Segredos no OpenBot (não no GitHub Actions)

Guarde no ambiente/credenciais do OpenBot (não crie secrets novos de Actions para este piloto):

- URL HTTPS do webhook Orca (Copy URL da automação Pratio Developer)
- Secret Standard Webhooks opcional (`whsec_…`)

O shape do JSON e a assinatura seguem `docs/fabrica-software/ORCA.md` / `.ai/orca.py`
(somente como referência de contrato — este piloto **não** executa scripts via Actions).

### Prompt pronto para `edit_workflow`

Cole no OpenBot (ajuste IDs de conexão GitHub/Orca se o assistente pedir):

```text
Crie ou atualize o workflow OpenBot chamado exatamente "Pratio · Fábrica Pessoal".

Objetivo: orquestrar o piloto .factory/ do repositório Alorencatto/pratio
(Open Factory Spec 0.2.0). OpenBot monitora o GitHub e delega a implementação
direto ao Orca IDE. NÃO use GitHub Actions, NÃO crie workflows em .github/workflows/,
e NÃO colida com a fábrica antiga (pilar:*, ai:*, /comandos).

Triggers a observar (GitHub Alorencatto/pratio; ignorar eventos de PR disfarçados de issue):

1) issues.labeled com label.name == "fabrica:pronta"
2) issues.labeled com label.name == "fabrica:implementando"
3) issues.labeled com label.name == "fabrica:revisao"
   OU pull_request opened/ready que referencia a issue do piloto (Closes #N / body)

Passos:

A) Se trigger = fabrica:pronta:
   - Ler AGENTS.md e .factory/workers/foreman/worker.md.
   - Executar .factory/stages/triagem.md; se fora de escopo, comentar e encerrar.
   - Executar .factory/stages/spec.md: publicar plano INTEGRAL em pt-BR com
     marcador <!-- fabrica-plan HASH --> (HASH = 16 primeiros hex do SHA-256 do
     corpo do plano), remover fabrica:pronta se presente, aplicar fabrica:plano.
   - PARAR e aguardar aprovação humana. Não implementar e não chamar o Orca.

B) Se trigger = fabrica:implementando:
   - Só continue se github.event.sender.id (ou equivalente) == 71663475.
     Se outro ator aplicou a label, comente a recusa e pare.
   - Localizar o comentário mais recente com <!-- fabrica-plan HASH -->.
   - Montar payload JSON no contrato issue.approved de docs/fabrica-software/ORCA.md:
     event, repository=Alorencatto/pratio, issue, executor (padrão orca-claude;
     se o dono comentou "executor: orca-codex", use orca-codex), plan_hash=HASH,
     approval_comment_id=id do comentário do plano, issue_url, base_branch=main,
     execution_id estável (uuid5 da URL da aprovação, como em .ai/orca.py).
   - Se já existir comentário <!-- fabrica-orca execution_id --> para o mesmo id, não reenvie.
   - POST no webhook do Orca usando URL e secret configurados no AMBIENTE DO OPENBOT
     (Standard Webhooks se houver secret). Comente na issue o encaminhamento
     (sem URL/secret) e o marcador <!-- fabrica-orca execution_id -->.
   - OpenBot NÃO escreve código nesta etapa; quem implementa é o Orca.

C) Se trigger = fabrica:revisao (ou PR ligado à issue do piloto):
   - Ler .factory/workers/review/worker.md e .factory/stages/revisar.md.
   - Publicar parecer (bloqueantes / melhorias / nits).
   - Não fazer merge. Pedir merge manual ao proprietário.

Regras globais:
- Labels permitidas: fabrica:pronta, fabrica:plano, fabrica:implementando, fabrica:revisao.
- Nunca aplicar pilar:*, ai:*, nem responder a comentários que começam com /.
- Nunca alterar .ai/, docs/fabrica-software/, .github/workflows/fabrica.yml, secrets ou produção.
- Nunca criar .github/workflows/fabrica-pessoal.yml nem scripts de despacho no repositório.
- Português do Brasil; citar RF-xxx quando existir.
- Usar edit_workflow / ferramentas nativas do OpenBot para persistir este workflow.
```

## Orca IDE — automação «Pratio Developer»

O OpenBot envia o mesmo payload `issue.approved` documentado em
`docs/fabrica-software/ORCA.md`. A URL do webhook fica no OpenBot, não em um
workflow novo de Actions.

### Ajuste mínimo no bot Orca

A automação atual valida marcadores/labels da fábrica antiga (`ai:local`,
`pilar:projetos`, `<!-- pratio-plan -->`). Para este piloto, atualize o prompt da
automação **Pratio Developer** (ou crie uma automação irmã no mesmo webhook) para:

1. Aceitar issues com `fabrica:implementando` (sem exigir `ai:*` / `pilar:*`).
2. Validar `<!-- fabrica-plan HASH -->` e gravar `<!-- fabrica-orca execution_id -->`.
3. Ao concluir, aplicar `fabrica:revisao` e remover `fabrica:implementando`.
4. Continuar recusando merge, `.ai/`, workflows legados e produção.

## Estrutura

```text
.factory/
├── factory.yaml
├── README.md
├── stages/{triagem,spec,implementar,revisar}.md
├── workers/{foreman,implement,review}/worker.md
└── automations/pronta/automation.md
```

Não há `.github/workflows/fabrica-pessoal.yml` nem scripts de despacho neste piloto.

## Piloto com 3 issues

1. Crie as quatro labels `fabrica:*` no repositório.
2. Confirme OpenBot com o workflow acima (webhook Orca no ambiente do OpenBot) e o ajuste de labels no Orca.
3. Issue A (docs): `fabrica:pronta` → plano → **pare** em `fabrica:plano` (não aprove).
4. Issue B (docs): fluxo completo até PR; revise e **não** faça merge se for só ensaio.
5. Issue C (código mínimo): fluxo completo com CI; merge só se a mudança for desejada.
6. Confirme que `fabrica.yml` / labels `pilar:*` / `ai:*` não reagiram a esses eventos.

## Verificação local

```bash
python3 -c "import yaml; yaml.safe_load(open('.factory/factory.yaml')); print('ok')"
```
