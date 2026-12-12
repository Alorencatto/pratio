# ADR 0089 — WhatsApp como segundo canal do assistente

**Status** — aceita  
**Requisito** — #130 (Fase 3 parcial: canal WhatsApp no protótipo n8n)  
**Data** — 2026-12-12

## Contexto

O assistente já opera no Telegram via n8n e API `/api/assistente/v1` (ADR 0060). O enum `CanalAssistente` e os headers já aceitam `whatsapp`, mas a escrita recusava qualquer canal que não fosse Telegram com `usuarioCanal === chatId` numérico. No WhatsApp a identidade estável (BSUID) e o id de resposta (`wa_id`) podem diferir.

## Decisões

| Tema | Escolha |
| --- | --- |
| Transporte | Continua no **n8n** (mesmo modelo do Telegram); sem Chat SDK nem agente em código nesta fatia |
| Identidade | `usuarioCanal` = BSUID (ou `wa_id` se a Meta não enviar BSUID); `chatId` = id para responder |
| Escrita | Mesma `AcaoAssistente` e confirmação do servidor; identidade WhatsApp validada sem exigir ids iguais |
| Vínculo | Mesmo código de 6 dígitos; no WhatsApp o usuário envia só o código (sem `/start`) |
| Fora de escopo | Áudio, foto de nota, templates Meta, janela 24 h persistida, alertas proativos, WhatsApp de cliente (`wa.me`) |

## Consequências

- Contrato operacional em [docs/integracoes/assistente-whatsapp-n8n.md](../integracoes/assistente-whatsapp-n8n.md).
- Painel (Configurações → Assistente) orienta Telegram e WhatsApp com o mesmo código.
- Verificação de empresa na Meta e o workflow ao vivo ficam na operação; o repositório entrega o contrato e a API.
