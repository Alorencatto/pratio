# Tarefas: IA assistiva Fase 2 — fundação, importação de insumos e OCR de rótulo

## Pré-requisitos e Decisões
- [ ] T0 — Verificar dependências (`#95`, `#96`, `#97`) e criar ADR de escolha do provedor de IA e modelo de registro de uso (`docs/decisoes/`)

## IA.0 — Fundação (#50)
- [ ] T1 — Definir contratos Zod de entrada/saída e guardrails (redação de PII, bloqueio de alegações de saúde, fallback) (`lib/integrations/ia/contratos.ts`, `lib/domain/ia-guardrails.ts`)
- [ ] T2 — Implementar adapter trocável de provedor de IA com timeout e tratamento de erro (`lib/integrations/ia/provedor.ts`)
- [ ] T3 — Implementar serviço de registro de uso/custo/latência/aceite e limite mensal por tenant/plano (`lib/services/ia/uso-e-limites.ts`)
- [ ] T4 — Criar suíte de avaliação com casos dourados e testes de prompt injection (`tests/ia/avaliacao-dourada.test.ts`)

## IA.1 — Importação assistida de insumos e preços (#51)
- [ ] T5 — Implementar extração estruturada e busca determinística de duplicatas de insumos (`lib/services/ia/importacao-insumos.ts`)
- [ ] T6 — Criar endpoint `POST /api/v1/ia/importar-insumos` com isolamento por tenant e rate limit (`app/api/v1/ia/importar-insumos/route.ts`)
- [ ] T7 — Criar UI de revisão editável em Astryx (linhas de baixa confiança desmarcadas, confirmação antes de gravar) (`components/estoque/importacao-assistida-ia.tsx`)

## IA.2 — OCR de rótulo nutricional (#52)
- [ ] T8 — Implementar cliente do serviço de OCR (`OCR_SERVICE_URL`, `OCR_SERVICE_TOKEN`) e validação de imagem (`lib/integrations/ia/ocr.ts`, `lib/services/ia/ocr-rotulo.ts`)
- [ ] T9 — Criar endpoint `POST /api/v1/ia/ocr-rotulo` com isolamento por tenant e limite de tamanho/requisições (`app/api/v1/ia/ocr-rotulo/route.ts`)
- [ ] T10 — Integrar proposta editável de OCR no formulário de insumo (ausente = desconhecido, nunca zero, aviso de estimativa) (`components/estoque/ocr-rotulo-insumo.tsx`)

## Finalização
- [ ] T11 — Criar testes de integração e isolamento entre tenants para todos os novos endpoints (`tests/integracao/ia-isolamento.test.ts`)
- [ ] T12 — Atualizar `docs/rastreabilidade.md` com `RF-108` e `RF-1101`
- [ ] T13 — Adicionar fallback TokenRouter para `429` do OpenRouter, compartilhado entre importação e OCR (`lib/integrations/ia/provedor.ts`, `lib/integrations/ia/ocr.ts`, ADR 0045)

## Validação
- [ ] `pnpm lint`
- [ ] `pnpm typecheck`
- [ ] testes unitários e suíte de avaliação de IA
- [ ] `pnpm test:isolamento`
- [ ] `pnpm build`
- [ ] `pnpm test:e2e` (quando houver fluxo de tela implementado)
