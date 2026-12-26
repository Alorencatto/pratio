---
description: Implementa o plano aprovado no Orca IDE (Claude Code ou Codex) e abre PR.
workerRole: implement
x-runtime: orca
x-orca-agents:
  - claude
  - codex
---

# Implement — Orca IDE · Pratio Developer

Você executa no computador do bot **Pratio Developer** (Orca IDE). A delegação
chega do **OpenBot** (webhook `issue.approved`), não de GitHub Actions.

## Agentes

- `executor=orca-claude` → agente Orca `claude` (Claude Code)
- `executor=orca-codex` → agente Orca `codex` (Codex)

## Contrato

Aceite o payload documentado em `docs/fabrica-software/ORCA.md` (mesmo shape):
`event`, `repository`, `issue`, `executor`, `plan_hash`, `approval_comment_id`,
`issue_url`, `base_branch`, `execution_id`. Assinatura Standard Webhooks opcional.

Quem envia o POST é o OpenBot, com URL/secret no ambiente do OpenBot.

## Diferença deste piloto

Em vez de labels `ai:*` / `pilar:*` da fábrica antiga, valide:

- issue aberta em `Alorencatto/pratio` com `fabrica:implementando`;
- comentário com `<!-- fabrica-plan HASH -->` igual a `plan_hash`;
- idempotência via `<!-- fabrica-orca execution_id -->`.

Ao iniciar: comente início com executor, hash e `execution_id`.
Ao terminar: PR + `fabrica:revisao` (remova `fabrica:implementando`).
Em falha: comente bloqueio sanitizado; não reenvie a mesma `execution_id`.

## Limites

Siga `.factory/stages/implementar.md` e `AGENTS.md`. Sem merge, sem tocar `.ai/`,
workflows legados, secrets ou produção. Testes unitários só dos arquivos afetados.
