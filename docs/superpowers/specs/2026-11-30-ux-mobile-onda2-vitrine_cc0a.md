# UX mobile — Onda 2: vitrine e checkout (esqueleto, junto com a S7)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. **Este é um esqueleto:** antes de executar, expanda cada tarefa com superpowers:writing-plans (código e testes completos), já com a S7 (RF-601, 603, 701–703) planejada.

**Goal:** Fazer a vitrine `/{slug}` parecer a loja do produtor e levar o cliente do cardápio ao Pix em no máximo 3 toques depois de escolher os itens.

**Architecture:**
- `vitrine-publica.ts` passa `logoUrl` e `corPrimaria` ao componente.
- A cor da marca entra como variável CSS escopada no `<main>` da vitrine.
- O Pix BR Code estático é gerado por `lib/domain/pix.ts` (EMV + CRC16), com QR renderizado no servidor.

**Tech Stack:** Next.js 16 (`generateMetadata`, `opengraph-image.tsx`), Astryx, `qrcode` (já usado no QR do cardápio; confirmar).

**Spec:** `docs/superpowers/specs/2026-11-30-ux-mobile-design.md`, seção 4, Onda 2.

## Tarefas

- [ ] **2.1 Marca na vitrine (RF-302, RF-005).** `vitrine-cardapio.tsx` recebe `logoUrl` e `corPrimaria`; cabeçalho com logo, nome e "Pedidos até …"; padding lateral de 16 px; um único `<main>` (remover os aninhados). Teste: E2E confere o logo visível e `count(main) === 1`.
- [ ] **2.2 SEO e compartilhamento (RF-302).** `generateMetadata` com o título "Cardápio de {negócio}" e `app/(vitrine)/[slug]/opengraph-image.tsx` com nome, cor e período. Teste: E2E lê `meta[property="og:image"]`.
- [ ] **2.3 Card de produto com stepper de 44 px (RF-303).** Troque o `NumberInput` (24 px) por `− 1 +` com `Button isIconOnly size="lg"`; foto quando `imagemUrl` existir; esgotado e limite visíveis. Teste: unidade do reducer do carrinho e E2E de toque.
- [ ] **2.4 Carrinho fixo (RF-303).** Barra inferior "Ver pedido · 3 itens · R$ 54,00" que abre `BottomSheet` com os itens editáveis. O carrinho continua em `sessionStorage`, com chave por slug e cardápio. Teste: E2E de recarregar sem perder o carrinho.
- [ ] **2.5 Checkout com resumo (RF-304, RF-305).** Lista de itens, taxa e total; link "Voltar ao cardápio"; Recebimento como `RadioList` (seção 21.12); máscara de telefone; consentimento LGPD curto com link. Teste: E2E de checkout em 3 toques.
- [ ] **2.6 Pix BR Code (RF-305, ADR 0011).** `lib/domain/pix.ts`: `gerarBrCode({ chave, nome, cidade, valorCentavos, txid })` com CRC16-CCITT; teste unitário com um vetor conhecido do BACEN. Na página de acompanhamento: QR grande, botão "Copiar código Pix" e valor em destaque.
- [ ] **2.7 WhatsApp e acompanhamento (RF-307, RF-406).** "Dúvidas? Fale no WhatsApp" vira link `wa.me` com a mensagem pré-preenchida; a linha do tempo usa `rotulos.ts`. Teste: E2E confere o `href` com `wa.me`.
- [ ] **2.8 Aviso de pedido novo ao produtor (RF-304, RF-406).** E-mail "Novo pedido #N" agendado com `after()` (fila pg-boss na Onda 4) e destaque no Hoje. Teste: integração com mock de `enviarEmail`.

**Fechamento:** atualizar `docs/rastreabilidade.md` nas linhas RF-302–305/307 e RF-406. Branches `feat/rf-302-…` a `feat/rf-305-…`.

## Riscos

- `logoUrl` sem upload (ADR 0011): aceitar URL externa com `next/image` `remotePatterns` restrito, ou adiar o logo até existir storage.
- O BR Code exige nome e cidade do recebedor: acrescentar os dois em Configurações (RF-005) se ainda não existirem.
