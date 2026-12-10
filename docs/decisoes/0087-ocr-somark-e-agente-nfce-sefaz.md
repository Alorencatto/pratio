# ADR 0087 — OCR Somark + agente NFC-e SEFAZ no assistente

**Status** — aceita  
**Requisito** — RF-806 (#178, Fatia 1 do assistente; NFC-e SP via portal)  
**Data** — 2026-12-10

## Contexto

A leitura de nota no Telegram usava visão multimodal via OpenRouter no n8n e enviava itens JSON ao Pratio. Cupons NFC-e de SP costumam ter QR Code que abre a nota no portal da SEFAZ sem captcha; o OCR sozinho omite itens e erra totais.

## Decisões

| Tema | Escolha |
| --- | --- |
| OCR | **Somark** `POST https://somark.ai/api/v1/parse/sync` (multipart `file` + `api_key`) no nó **OCR Somark**; chave em variável de instância `SOMARK_API_KEY` |
| Fonte de verdade | HTML do portal SEFAZ-SP (URL do QR). OCR só para conferência (chave, emitente, totais) |
| SEFAZ | GET no **Pratio** (`POST /compras/nfce`). IPs de cloud (n8n/Vercel) podem levar WAF `Request Rejected`; nesse caso o fluxo faz **fallback pelo OCR Somark** |
| QR | Decodifica o QR da imagem via `api.qrserver.com`; **nunca** inventar `chave\|2\|1\|1\|hash`. Sem URL → `QR_NAO_DECODIFICADO` |
| Contrato Pratio | Proxy devolve `nfce` estruturada; n8n mapeia para `POST /compras/leitura` |

## Fluxo (n8n · Assistente)

`Baixar foto` → `Decodificar QR` → `OCR Somark` → `Preparar contexto` → `Buscar NFC-e Pratio` → `Mapear` → `Ler compra (foto)`.

## Consequências

- Trocar o provedor de OCR do chat: editar **OCR Somark** / `SOMARK_API_KEY` (não mais o nó OpenRouter de visão da foto).
- Painel e IA assistiva do servidor (D71) permanecem OpenRouter; esta ADR cobre só o caminho Telegram da nota.
- NFC-e fora de SP ou sem URL/chave utilizável continua limitada ao que o OCR + agente conseguir obter sem contornar bloqueios.
