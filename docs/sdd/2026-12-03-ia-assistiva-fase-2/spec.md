# Spec: IA assistiva Fase 2 — fundação, importação de insumos e OCR de rótulo

**RFs:** RF-108, RF-1101 (e base para RF-107 / RF-101 / RF-110)
**Issue:** #106 (consolida #49, #50, #51, #52)
**Data:** 2026-12-03
**Status:** rascunho

## Problema e resultado

Cadastrar dezenas de insumos e preencher tabelas nutricionais manualmente é a maior barreira de onboarding do produtor. O objetivo é entregar a primeira camada de IA assistiva com segurança: uma fundação isolada por tenant com controle de custo e avaliação (IA.0), importação assistida de insumos e preços a partir de texto/lista/foto (IA.1), e OCR de rótulo nutricional preenchendo o insumo (IA.2). Em todos os fluxos, a IA apenas sugere; o humano revisa e confirma antes de qualquer gravação, e o fluxo manual permanece intacto.

## Escopo

- **Inclui:**
  - **IA.0 (Fundação, #50):** adapter de provedor em `lib/integrations/ia/`, contratos tipados em Zod, guardrails (sem cálculo de custo/preço/macros pela IA, sem alegações de saúde, redação de PII), registro de uso/custo/latência/aceite por tenant, limite mensal por plano (Pro) e desligamento por tenant, e suíte de avaliação com casos dourados e testes de prompt injection.
  - **IA.1 (Importação assistida de insumos e preços, #51):** extração de `nome`, quantidade/unidade da embalagem, preço e categoria a partir de texto colado, planilha ou foto; busca determinística de duplicatas; tela de revisão editável (linhas com baixa confiança desmarcadas); gravação via serviços existentes de insumos/preços.
  - **IA.2 (OCR de rótulo nutricional, #52):** upload restrito a imagens normalizadas (reaproveitando infraestrutura de mídia), integração com OpenRouter por visão (com `OCR_SERVICE_URL`/`OCR_SERVICE_TOKEN` mantidos como compatibilidade legada), extração de macros por 100 g e por porção com revisão editável no formulário de insumo (valor ausente = desconhecido, nunca zero) e aviso de valores estimados.
- **Não inclui:**
  - Funcionalidades de IA da Fase 3 (`#107`: leitura de nota de compra, rascunho de ficha técnica, alertas de margem, substituição de insumo, previsão de produção, redação de mensagens, vínculo TACO/combinação de macros, "pergunte aos seus dados").
  - Gravação automática sem confirmação humana ou precificação dinâmica.

## Critérios de aceite

- Dado um tenant com plano elegível e limite disponível, quando aciona uma funcionalidade de IA, então o adapter executa com timeout, valida entrada/saída via Zod, registra uso/custo/latência sem vazar PII e aplica o limite mensal do tenant.
- Dado um provedor indisponível, timeout ou resposta inválida, quando a IA falha, então o erro é tratado de forma segura e o produtor consegue concluir o fluxo manualmente.
- Dado que o OpenRouter responde `429`, quando há `TOKENROUTER_API_KEY` configurada, então a aplicação tenta uma única vez o fallback compatível do TokenRouter antes de devolver indisponibilidade.
- Dado um texto/lista/foto de compras na importação assistida, quando a IA extrai os itens, então uma tela de revisão editável exibe confiança e possíveis duplicatas determinísticas, mantendo linhas de baixa confiança desmarcadas até confirmação humana.
- Dado uma foto de rótulo nutricional válida, quando o OCR processa a imagem, então os campos de macros são preenchidos como proposta editável com destaque para baixa confiança, mantendo campos ausentes como desconhecidos (`null`/vazio, nunca `0`) e exibindo aviso de valores estimados.
- Dado qualquer endpoint novo de IA/OCR, quando chamado por outro tenant, então o isolamento por `tenantId` da sessão é garantido e testado.
- Dado a suíte de avaliação configurada, quando executada, então valida casos reais (dourados) com métrica de aceite definida e bloqueia tentativas de prompt injection.

## Regras e riscos

- **Permissões/tenant:** toda consulta de contexto usa `prismaDoTenant(tenantId)` com `tenantId` da sessão; upload restrito a imagens com limite de tamanho e rate limit.
- **Decisões e dependências:**
  - Depende de `#95` (Base verde), `#96` (formulário de insumo e regra "ausente = desconhecido") e `#97` (limites por plano).
  - Requer ADR para escolha do provedor de IA (custo, latência, região, retenção de dados sem treino) e para o modelo de registro de uso (`AuditLog` vs. tabela dedicada).
  - Requer atualização de subprocessador na política de privacidade (`#30`) caso novo provedor externo seja adotado.
