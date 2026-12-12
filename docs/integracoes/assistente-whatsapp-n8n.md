# Assistente no WhatsApp via n8n (piloto)

O WhatsApp é o segundo canal do assistente. O n8n só transporta a mensagem; vínculo, tenant, papel, prévia e confirmação ficam no Pratio ([ADR 0060](../decisoes/0060-assistente-api-prototipo-n8n.md), [ADR 0089](../decisoes/0089-whatsapp-como-canal-do-assistente.md)).

## Workflow no n8n

- Publicado como rascunho: [Pratio · Assistente WhatsApp](https://n8n-with-ai-assistant-0tyc.srv595544.hstgr.cloud/workflow/PYwyVwZOLRvFOfkY) (`PYwyVwZOLRvFOfkY`)
- Espelho do Telegram `CtL1kA53QYGuA584` (sem foto/OCR): vínculo por 6 dígitos, `sair`, prévia Confirmar/Cancelar, agent com tools HTTP.
- Backup importável: [`assistente-whatsapp-n8n.workflow.json`](assistente-whatsapp-n8n.workflow.json)

**Antes de ativar**
1. Crie/atribua a credencial **WhatsApp Trigger** (Client ID/Secret Meta) no nó Trigger.
2. Crie/atribua **WhatsApp Business Cloud** nos nós de resposta e preencha o **Phone Number ID**.
3. A credencial **Pratio · segredo do n8n** e **pratio-bot-key** já estão ligadas.
4. Teste: 6 dígitos (vínculo), pergunta de leitura, `Confirmar`/`Cancelar`, `sair`.

## Headers em toda chamada

| Header | Valor |
| --- | --- |
| `X-Pratio-Assistente-Segredo` | `PRATIO_ASSISTENTE_SEGREDO` (mesmo do Telegram) |
| `X-Pratio-Canal` | `whatsapp` |
| `X-Pratio-Usuario-Canal` | BSUID (`contacts.user_id`); se a Meta não mandar, usar `wa_id` |
| `X-Pratio-Chat-Id` | id usado para responder (em geral `wa_id`) |

A identidade estável do vínculo é `usuarioCanal`. O `chatId` pode diferir e é atualizado quando o usuário escreve de novo.

## Fluxo do workflow

1. **Conta desconhecida** (`401 VINCULO_NAO_ENCONTRADO`): resposta fixa pedindo o código de 6 dígitos de Configurações → Assistente. Não chamar o modelo.
2. **Texto com exatamente 6 dígitos**: `POST /api/assistente/v1/vinculos` com body `{ "codigo": "123456" }`.
3. **“sair”** (sem distinção de maiúsculas): `DELETE /api/assistente/v1/vinculos`.
4. **Demais mensagens**: as mesmas rotas do Telegram (`/hoje`, `/pedidos`, `/acoes`, …). Leituras respondem na hora.
5. **Escrita**: preparar devolve `acaoId` e `previa.texto` gerados no servidor. Os botões (até 3 respostas rápidas) só chamam confirmar ou cancelar; não reinterpretar o texto do modelo.
6. **Resumo diário** (opt-in no vínculo): `GET /api/assistente/v1/resumos-diarios?canal=whatsapp`.

Resposta livre só dentro da janela de 24 h da Meta. Template aprovado e alertas proativos ficam fora deste piloto.

## Regras

- Nenhuma regra de tenant, papel ou gravação no n8n.
- Confirmação sempre via `POST /api/assistente/v1/acoes/{id}/confirmar` (ou cancelar) com os headers do canal.
- Credenciais Meta (token, App Secret, número) ficam no n8n; o Pratio não recebe o token da Cloud API nesta fatia.
