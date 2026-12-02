# Repaginação de UI e interações do Pratio

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Repaginar os componentes e as interações do Pratio para o app publicado em https://pratio.vercel.app parecer um produto de cozinha no celular, não um painel de desktop com tema verde. Manter o Astryx; customizar o tema `pratio` e a composição. Não trocar de biblioteca neste plano.

**Architecture:** O tema `pratio` (accent `#286449`, corners large, surfaces outlined) já substituiu o `neutral`. A Onda 1 (alvos de 44 px, corpo de 16 px, navegação inferior, FAB, `loading.tsx`) já está na `main` (`136edf6`). A dor agora é chrome (banner + top bar + FAB + barra inferior), o wordmark branco no PNG `/public/logo-pratio.png`, tabelas no celular, rodapé de formulário encobrindo campos, vitrine sem marca nem datas humanas, e checkout vazio preso em "Carregando…". As fases F0 e F1 corrigem isso com tokens, assets e composição; F2 pol sap a vitrine (encaixa na Onda 2); F3 cobre interações (gestos, undo, feedback otimista).

**Tech Stack:** Next.js 16, Astryx 0.7.x com tema local `themes/pratio`, Tailwind 4 só como ponte de camadas, Playwright projetos `desktop` e `mobile`, Vitest, pnpm.

**Spec visual:** análise de 02/12/2026 no app publicado (Pixel 7 e desktop 1440 px), documentação em `docs/superpowers/specs/2026-11-30-ux-mobile-design.md` (ainda válida para as Ondas 0–4) e drafts Superdesign de 02/12/2026 no projeto "Pratio — redesign mobile".

**Avaliação:** somente leitura na conta de produção. Nenhum pedido, cardápio, produto ou configuração foi criado, editado, publicado, cancelado ou apagado.

**Versão:** v2 — 2 de dezembro de 2026, tarde (horário de Brasília). Revisão de referências de UX/UI e usabilidade. Sem implementação, sem commit, sem login no app publicado nesta revisão.

## O que mudou em relação à v1

A v1 diagnosticou o app publicado e propôs F0–F3 (5+6+6+5 tarefas) com ênfase em chrome, cards, vitrine e interações. A v2 não desfaz isso. Ela acresce padrões verificados em fontes primárias e ajusta o plano:

1. **0.6 (nova):** o E2E de não-sobreposição da 0.3 passa a incluir o critério WCAG 2.2 [2.4.11 Focus Not Obscured (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum): banner, FAB, nav e resumo fixo não podem encobrir por completo o campo ou botão com foco. Arquivos: `shell-do-app.tsx`, `navegacao-inferior.tsx`, `resumo-fixo.tsx`, `app/globals.css`.
2. **1.4 (ajustada):** empty state de primeiro uso ("Adicionar…") distinto de lista filtrada vazia ("Limpar filtros"), no padrão [Stripe Apps empty state](https://docs.stripe.com/stripe-apps/patterns/empty-state) e [Polaris EmptyState](https://shopify.dev/docs/api/app-home/patterns/empty-state).
3. **1.7 (nova):** erros de formulário no padrão [GOV.UK](https://design-system.service.gov.uk/patterns/validation/): validar no envio (não no blur), resumo de erros no topo + mensagem no campo, preservar o valor inválido, copy que diz como corrigir, sem "inválido"/"por favor"/"desculpe". Arquivos: `formulario-produto.tsx`, `formulario-receita.tsx`, `formulario-pedido.tsx`, formulários de cliente e configurações; testar em `tests/e2e/ergonomia.spec.ts`.
4. **1.8 (nova):** calculadora de preço com custo, sugerido, margem e praticado sempre visíveis, sem cobrir campos (eleva o `resumo-fixo` já previsto na 1.2). RF-203, RF-205, RF-208. Arquivos: `components/produtos/calculadora-de-preco.tsx`, `formulario-produto.tsx`, `lib/domain/preco.ts`.
5. **2.7 (nova):** acompanhamento do pedido pelo consumidor como pós-checkout de verdade ([Baymard, post-checkout](https://baymard.com/blog/post-checkout-ux-best-practices)): status em linguagem humana, próximo passo, Pix de novo (QR + copia e cola + comprovante), WhatsApp. Não inventar confirmação automática do banco — o RF-311 é Pix estático. RF-302–305, RF-307, RF-311. Arquivos: `app/(vitrine)/[slug]/pedido/[token]/page.tsx`, `components/pedidos/pix-do-pedido.tsx`.
6. **2.8 (nova):** campos do checkout no padrão Baymard: poucos campos, complemento atrás de um link, retirada/entrega num único seletor com custo e horário, erros adaptativos de WhatsApp/CEP. RF-304. Arquivo: `components/cardapios/checkout-publico.tsx`.
7. **3.6 (nova):** tempo no estágio e envelhecimento no Hoje e no kanban (iFood Expedição, [Saipos Kanban](https://saipos.com/sistema/kanban-saipos), [Lightspeed KDS 2.0](https://k-series-support.lightspeedhq.com/hc/en-us/articles/22708154090267-Using-the-Kitchen-Display-System-2-0), [Toast KDS](https://doc.toasttab.com/doc/platformguide/platformKDSOverview.html)). RF-402, RF-408. Sem virar um KDS de restaurante.
8. **Pesquisa e qualidade:** checklist de usabilidade/a11y para cada PR, tom de voz pt-BR com antes/depois, e roteiro de teste com 5 produtores ([NN/g, 5 usuários](https://www.nngroup.com/articles/why-you-only-need-to-test-with-5-users/)), SUS ([MeasuringU](https://measuringu.com/sus/), média de referência 68) e tempo por tarefa. Isso não é tarefa de código; entra como gate depois da F2 (vitrine) e de novo depois da F3.

A direção visual, o Astryx e as tarefas 0.1–0.5 e 1.1–1.6, 2.1–2.6 e 3.1–3.5 da v1 permanecem. A 2.6 e a 3.5 só ganham critérios mais precisos (comprovante; 2.4.11 e indicador de foco).


## Global Constraints (AGENTS.md)

- Toda tarefa cita o RF (ou a seção 21 / 12 quando for shell/tema). O PR atualiza `docs/rastreabilidade.md`.
- Astryx só por caminho; sem `<div>`, `<button>`, `<a>` crus (o `<nav>` e o `<section>` são permitidos). Componentes com no máximo 300 linhas.
- pt-BR; dinheiro em centavos; `ISODateString` no domínio, rótulos via `lib/domain/rotulos.ts`.
- Branch `feat/rf-xxx-…`. Conventional Commits em pt-BR. Sem commit neste documento — só quando o implementador executar.
- Comandos: `pnpm test:unit`, `pnpm test:isolamento`, `pnpm build && pnpm test:e2e`, `pnpm lint`, `pnpm typecheck`.
- Não reintroduzir "Smart Meals". Não gravar segredos nem dados de clientes em fixtures visuais.

## Relação com o plano anterior (ondas 0–4)

| Plano de 30/11 | Estado na `main` `136edf6` (produção) | O que esta repaginação muda |
| --- | --- | --- |
| Onda 0 (cadastro sem espera, onboarding, refresh, rótulos, cancelar) | Em grande parte no código (`rotulos.ts`, `after()` no cadastro, checklist, diálogo). Não reabrir, salvo regressão. | Nada, exceto usar `dataAmigavel` também na vitrine (hoje ainda aparece `2026-12-02`). |
| Onda 1 (44 px, 16 px, nav inferior, FAB, skeletons, forms, cards, kanban) | Parcial: CSS de 44 px e 16 px no celular, nav inferior, FAB, `loading.tsx`, cards só em cardápios, kanban em abas. Tabelas de produtos, insumos, receitas e clientes continuam no celular. | Recoloca o FAB, o banner e o rodapé fixo; completa os cards; ajusta o tema e o logo. O teste de ergonomia precisa cobrir sobreposição, não só `min-height`. |
| Onda 2 (vitrine, checkout, Pix, OG, WhatsApp) | Pix estático (RF-311) já entrou. A vitrine pública ainda não aplica marca de verdade, data ISO no período, CTA desabilitada com baixo contraste, checkout vazio preso em "Carregando…", sem `og:image`. | A F2 detalha a direção visual da Onda 2 e acrescenta os estados vazios/erro do checkout. |
| Ondas 3 e 4 | Fora desta repaginação. | Sem mudança. |

## Direção visual (tokens)

Manter `@astryxdesign/theme` com o slug `pratio`. Ajustar o dial e o asset, não criar um DS paralelo.

- Fundo `#EFF1F0`, superfície `#FFFFFF`, texto `#12201A`, secundário `#4A5C54`.
- Ação `#1E6E4D` (texto branco). Seleção `#DDF9E9`.
- Laranja da cloche `#E8783A` só no logo e em destaques da vitrine, não em botão primário.
- Wordmark "Pratio" em `#1E6E4D` (ou no laranja), nunca branco sobre fundo claro. Substituir `/public/logo-pratio.png` (hoje o nome está branco no PNG).
- Figtree, corpo 16 px, título 28 px no celular / 24 px no desktop, peso 650 nos títulos.
- Raio 16 px no cartão, 9999 no botão-pílula da nav.
- Banner de e-mail: uma linha, dispensável (`Toast`/`Banner` `collapsible` ou cookie de dispensa de 7 dias), botão no tamanho `md` no desktop e `lg` no celular.
- Sem FAB por cima do conteúdo. Ação primária no cabeçalho ou numa barra imediatamente acima da nav inferior. Ocultar a ação "Novo pedido" em configurações, equipe, assinatura e em qualquer tela com rodapé de Salvar.

**Decisão (não é ADR ainda):** o Astryx não é o gargalo principal. Evidência: o tema `pratio` e os alvos de 44 px no celular já funcionam; os problemas visíveis (logo no PNG, banner, FAB, `Table` no celular, rodapé empilhado, data ISO) são composição e assets. Trocar de biblioteca seria um retrabalho de meses. Se depois da F1 o Button/Table do Astryx ainda impedir 44 px consistentes no desktop ou cards acessíveis, aí sim abrir um ADR.

---

# Fase 0 — chrome, marca e colisões (P, 3–4 dias, 6 tarefas)

### Task 0.1: Wordmark visível (seção 21, marca)

**Files:**
- Replace: `public/logo-pratio.png` (e variantes usadas em `components/auth/casca-auth.tsx` e no `TopNav`)
- Modify: `components/auth/casca-auth.tsx`, `components/shell/shell-do-app.tsx` se o nome "Pratio" no header for texto (garantir cor `--color-text-primary` ou acento)
- Test: `tests/e2e/ergonomia.spec.ts` (novo caso)

- [ ] **Step 1: Write the failing test.** No projeto `mobile` e no `desktop`, abrir `/login` e `/cadastro` e medir o contraste do wordmark (pixels da palavra "Pratio" contra o fundo) ou, mais estável, checar que existe um `img[alt=Pratio]` e que um texto visível "Pratio" no heading tem cor computada com contraste ≥ 4,5:1 contra o fundo. Preferir um heading ou SVG de texto no lugar do PNG branco.

- [ ] **Step 2: Run it and confirm it fails.** O PNG atual tem "Pratio" branco/claro; no fundo `#EFF1F0` o contraste fica perto de 1,1:1.

- [ ] **Step 3: Write the minimal implementation.** Exportar um logo em que a cloche continue laranja `#E8783A` e o nome seja `#1E6E4D` (fundo transparente). No `casca-auth`, o heading pode ser o nome em texto (acessível) e a imagem só a cloche. No `TopNav`, o "Pratio" já é texto — conferir a cor; se estiver herdando um tom claro, forçar o token de texto primário.

- [ ] **Step 4: Run tests, confirm they pass.**

- [ ] **Step 5: Commit.** `fix(marca): wordmark com contraste AA no login e no cadastro`

### Task 0.2: Banner de e-mail compacto e dispensável (RF-001)

**Files:**
- Modify: `components/shell/shell-do-app.tsx`
- Test: `tests/e2e/autenticacao.spec.ts`

- [ ] **Step 1: Write the failing test.** Em viewport mobile, o banner "Confirme seu e-mail" ocupa no máximo 64 px de altura e tem um controle "Dispensar". Depois de dispensar, ele não reaparece na mesma sessão (cookie `pratio_banner_email` ou `sessionStorage`, 7 dias).

- [ ] **Step 2: Confirm it fails.** Hoje o banner leva ~120–150 px e aparece em todas as telas, empurrando o conteúdo.

- [ ] **Step 3: Implement.** Uma linha: "Confirme seu e-mail" + "Reenviar" + fechar. Manter o reenvio existente. Não remover o aviso permanente até o e-mail ser confirmado — só compactar e permitir dispensar temporariamente.

- [ ] **Step 4–5: Tests + commit.** `fix(shell): banner de confirmação compacto e dispensável (RF-001)`

### Task 0.3: FAB e rodapés sem sobrepor conteúdo (seção 21, RF-401, RF-203)

**Files:**
- Modify: `components/shell/navegacao-inferior.tsx`, `app/globals.css` (`.pratio-fab`, `.pratio-resumo-fixo`, `.pratio-conteudo-com-nav`)
- Test: `tests/e2e/ergonomia.spec.ts`

- [ ] **Step 1: Write the failing test.** Em Pixel 7, em `/hoje`, `/produtos`, `/insumos`, `/configuracoes` e `/produtos/novo`:
  1. Nenhum botão "Novo pedido" flutuante intersecta texto ou controles da página (bounding boxes).
  2. O último campo visível de `/produtos/novo` (ex.: "Unidade vendida" ou "Salvar produto") não é coberto pela barra inferior nem pelo resumo fixo.
  3. O FAB não aparece em `/configuracoes`, `/equipe`, `/assinatura` nem em rotas `*/novo` e `*/editar`.

- [ ] **Step 2: Confirm it fails.** Evidência de 02/12/2026: o FAB cobre "Nada para produzir", preços de insumos e o campo de e-mail em Configurações; o "Salvar produto" fixo come a metade inferior do formulário.

- [ ] **Step 3: Implement.** Ampliar `ocultarFab` para configurações, equipe, assinatura, financeiro, estoque, clientes, insumos, receitas, cardápios (já tem CTA próprio), e qualquer rota de formulário. No Hoje e em Pedidos, o "Novo pedido" fica só no cabeçalho (`size="lg"`). Aumentar `padding-bottom` do conteúdo quando houver nav + resumo fixo (somar as duas alturas + safe area). O resumo fixo senta imediatamente acima da nav (`bottom: calc(altura-da-nav + safe-area)`), já esboçado no CSS — conferir os valores reais medidos (nav ~64 px).

- [ ] **Step 4–5: Tests + commit.** `fix(shell): FAB e rodapé fixo não cobrem o conteúdo`

### Task 0.4: Contraste dos acentos e do skip link (seção 21, a11y)

**Files:**
- Modify: `themes/pratio/` (dial do accent se o verde `#12883E` / `#18…` do "Pular para o conteúdo" ficar abaixo de 4,5:1), `app/globals.css` se o skip link for custom
- Test: unidade de tokens ou E2E que mede o contraste do link "Pular para o conteúdo" e do botão primário desabilitado na vitrine

- [ ] **Step 1–5.** Medido 4,01:1 no skip link (`rgb(18,136,62)` sobre o fundo). Subir o verde de texto para `#1E6E4D` ou equivalente AA. A CTA desabilitada "Continuar para checkout" (texto claro sobre mint) precisa de cinza com texto `#4A5C54` ou opacidades que passem 3:1 no rótulo. Commit: `fix(a11y): contraste AA no skip link e no botão desabilitado`

### Task 0.5: Atualizar rastreabilidade e screenshots de regressão visual

- [ ] Acrescentar os arquivos em `docs/rastreabilidade.md` (linha do shell / seção 21 e RF-001).
- [ ] Commit junto com a última tarefa da F0, ou no PR único da fase.

### Task 0.6: Foco não encoberto pelo chrome (WCAG 2.2 SC 2.4.11)

**Files:**
- Modify: `components/shell/shell-do-app.tsx`, `components/shell/navegacao-inferior.tsx`, `components/comuns/resumo-fixo.tsx`, `app/globals.css`
- Test: `tests/e2e/ergonomia.spec.ts` (mesmo arquivo da 0.3)

- [ ] **Step 1: Write the failing test.** No projeto `mobile`, em `/produtos/novo` e `/configuracoes`, percorrer os campos com teclado (ou `focus()`). O retângulo do elemento com foco não pode ficar 100% coberto por banner, nav inferior, resumo fixo ou FAB. Critério: [Understanding SC 2.4.11](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum) (AA). O indicador de foco precisa ser visível (SC 2.4.7); meta preferível: anel de 2 px com contraste 3:1 no estado focado vs. não focado.

- [ ] **Step 2: Confirm it fails.** Em 02/12/2026 o resumo "Salvar produto" e a nav cobriam a metade inferior do formulário; o FAB cobria o e-mail em Configurações. Um campo nessa faixa, ao receber foco, fica encoberto.

- [ ] **Step 3: Implement.** Reusar o `scroll-margin` / `scroll-padding` do conteúdo (soma banner dispensável + nav + resumo + safe area). Ao focar um campo, `scrollIntoView` com margem. A 0.3 já tira o FAB e reposiciona o resumo; esta tarefa só fecha o critério de foco.

- [ ] **Step 4–5: Tests + commit (pode ir no mesmo PR da 0.3).** `fix(a11y): foco visível e não encoberto pelo chrome (WCAG 2.4.11)`


---

# Fase 1 — listas, formulários, calculadora e empty states (M, 1,5–2 semanas, 8 tarefas)

### Task 1.1: Produtos, insumos, receitas e clientes como cards no celular (RF-203, RF-101, RF-201, RF-701)

**Files:**
- Create: `components/comuns/cartao-de-lista.tsx` (nome, meta, status, preço, menu)
- Modify: `components/produtos/lista-de-produtos.tsx`, `components/insumos/lista-de-insumos.tsx`, `components/receitas/lista-de-receitas.tsx`, `components/clientes/lista-de-clientes.tsx` (ou o arquivo real da lista)
- Reuse: o padrão já existente em `components/cardapios/cartao-cardapio.tsx`
- Test: `tests/e2e/ergonomia.spec.ts`

- [ ] **Step 1: Failing test.** No projeto `mobile`, `/produtos` e `/insumos` não têm `role=table`. Cada item é um `article` (ou `ClickableCard`) com nome completo, preço e uma ação não truncada ("Duplicar", não "D…"). No `desktop`, a `Table` permanece.

- [ ] **Step 2: Confirm it fails.** Em produção, "sadsad" quebra em duas linhas, "Duplicar" vira "D…", cabeçalhos "Cate / gori / a".

- [ ] **Step 3–5.** Implementar com `useMediaQuery("(max-width: 768px)", false)`. Commit: `feat(catalogo): listas viram cards no celular (RF-203, RF-101, RF-201, RF-701)`

### Task 1.2: Formulário de produto e receita em uma coluna, com resumo que não come campos (RF-203, RF-201, RF-205)

**Files:**
- Modify: `components/produtos/formulario-produto.tsx`, `components/receitas/formulario-receita.tsx`, `components/comuns/resumo-fixo.tsx` se existir
- Test: E2E "campo Nome tem largura > 300 px e o botão Salvar está visível no viewport ao rolar o fim, sem cobrir o último campo"

Já estava na Onda 1.4; reabrir porque o resumo fixo colide com a nav. Reusar a tarefa anterior, não duplicar o formulário.

### Task 1.3: Pedido novo — cliente e produto empilhados no celular (RF-401, RF-701)

**Files:**
- Modify: `components/pedidos/formulario-pedido.tsx`
- Test: no mobile, "Nome do novo cliente" e "Telefone com DDD" não ficam lado a lado com largura < 160 px; o aviso "Pedido manual" tem no máximo duas linhas (copy mais curta).

### Task 1.4: Empty states com uma ação e sem CTA duplicada (seção 12)

**Files:**
- Modify: `components/hoje/painel-de-hoje.tsx`, `components/hoje/secao-de-producao.tsx`, listas
- Test: em `/hoje` vazio, existe um único "Novo pedido" visível (cabeçalho). "Ver produção" aparece uma vez só. Os empty states das seções não repetem o mesmo botão primário.
- **Ajuste v2:** distinguir dois vazios. Primeiro uso (nunca houve item): explica o estado, por que está vazio e uma ação para preencher — padrão [NN/g empty states](https://www.nngroup.com/articles/empty-state-interface-design/) e [Stripe first-use](https://docs.stripe.com/stripe-apps/patterns/empty-state) ("Adicionar produto"). Lista com filtro sem resultado: mantém o contexto (cabeçalho ou chips do filtro) e a ação é "Limpar filtros", nunca um spinner e nunca "Adicionar…" como se a base estivesse vazia ([Stripe filter controls](https://docs.stripe.com/stripe-apps/patterns/filter-controls), [Polaris](https://shopify.dev/docs/api/app-home/patterns/empty-state)). O checkout vazio da 2.5 é o mesmo princípio: não parecer carregamento.

### Task 1.5: Header do negócio sem truncar tão cedo e nav "Mais" (seção 21.6)

**Files:**
- Modify: `components/shell/shell-do-app.tsx`, `navegacao-inferior.tsx`
- Proposta: o 4º item da barra vira "Mais" e abre a gaveta (Produção, Entregas, Insumos, Clientes, Configurações, Equipe, Assinatura, Financeiro). Hoje o 4º item é "Produtos" e o resto fica só no hamburger, o que compete com a barra.
- Test: "Mais" abre a mesma gaveta que o ícone de menu; o nome do negócio no top bar mostra pelo menos "Marmitaria do Aug…" com tooltip ou não corta no meio da palavra se houver espaço (usar `Text` com `truncate` e `title`).

### Task 1.6: Tokens de tipo e densidade no tema `pratio`

**Files:**
- Modify: `themes/pratio/pratio.settings.json` / tokens gerados (via `astryx theme` se for o fluxo oficial — não editar arquivos `@generated` à mão)
- Corpo operacional 16 px (já no CSS mobile). Títulos h1 28 px no celular. Botão `md` do desktop sobe para 36–40 px (não precisa de 44 px no pointer fino, mas 20 px do input atual no login desktop é pouco; mínimo 32 px / WCAG 2.5.8 é 24 px).
- Test: no desktop, inputs do `/login` têm altura ≥ 32 px.

### Task 1.7: Erros de formulário no padrão GOV.UK (RF-203, RF-201, RF-401, RF-701)

**Files:**
- Modify: `components/produtos/formulario-produto.tsx`, `components/receitas/formulario-receita.tsx`, `components/pedidos/formulario-pedido.tsx`, formulário de cliente, `components/configuracoes/formulario-configuracoes.tsx` (extrair um padrão comum se passar de 300 linhas)
- Test: `tests/e2e/ergonomia.spec.ts` e testes de schema já existentes

- [ ] **Step 1: Write the failing test.** Em `/produtos/novo`, enviar vazio. Deve aparecer um resumo no topo ("Há 2 erros neste formulário" + links âncora para os campos), o `<title>` ou o heading visível de erro, e a mensagem no próprio campo dizendo como corrigir (ex.: "Digite o nome do produto"). O valor digitado inválido permanece. Não validar só no `blur` de cada campo ([GOV.UK validation](https://design-system.service.gov.uk/patterns/validation/), [error summary](https://design-system.service.gov.uk/components/error-summary/), [error message](https://design-system.service.gov.uk/components/error-message/)). Hint do campo: uma frase curta, sem ponto final, sem link ([text input](https://design-system.service.gov.uk/components/text-input/)).

- [ ] **Step 2: Confirm it fails.** Hoje as mensagens de schema aparecem de forma inconsistente; não há resumo de erros nem âncoras.

- [ ] **Step 3: Implement.** Um componente Astryx (`Banner`/`Callout` + `TextField` `error`) reutilizado. Copy: ver o apêndice de microcopy. Sem "inválido", "por favor", "desculpe".

- [ ] **Step 4–5.** `fix(forms): resumo e mensagens de erro no envio (RF-203)`

### Task 1.8: Calculadora com custo, sugerido e margem sempre visíveis (RF-203, RF-205, RF-208)

**Files:**
- Modify: `components/produtos/calculadora-de-preco.tsx`, `components/produtos/formulario-produto.tsx`, `components/comuns/resumo-fixo.tsx`, se necessário `lib/domain/preco.ts` só para rótulos (a conta já existe)
- Test: `tests/e2e/ergonomia.spec.ts` + testes de domínio já existentes em `lib/domain/preco.test.ts`

- [ ] **Step 1: Write the failing test.** Em `/produtos/novo` no Pixel 7, com um insumo na composição, o viewport inicial mostra ao mesmo tempo custo, preço sugerido, margem e preço praticado (não exige abrir um `Collapsible` "Calculadora"). O resumo não cobre o último campo nem a nav (reusa 0.3/1.2). Se o praticado ficar abaixo do sugerido, há um aviso em linguagem humana, não um código.

- [ ] **Step 2: Confirm it fails.** A calculadora recolhível e o resumo fixo ainda competem com a nav; o produtor não vê margem e sugerido sem rolar ou abrir o painel.

- [ ] **Step 3: Implement.** Tratar o resumo como um "ticket" sempre visível (inspiração de KDS: o essencial da operação fica na ficha, [Toast](https://doc.toasttab.com/doc/platformguide/platformKDSOverview.html) / [Lightspeed](https://k-series-support.lightspeedhq.com/hc/en-us/articles/22708154090267-Using-the-Kitchen-Display-System-2-0)). Detalhe da composição em cards (tarefa 1.1/1.2), não em tabela de 6 colunas. Hint da margem: uma frase, sem ponto final.

- [ ] **Step 4–5.** `feat(precificacao): resumo fixo de custo, sugerido e margem (RF-205)`


---

# Fase 2 — vitrine, checkout e acompanhamento (M, 1,5–2 semanas, encaixa na Onda 2)

Detalhar com `writing-plans` antes de executar, em cima de `docs/superpowers/plans/2026-11-30-ux-mobile-onda2-vitrine.md`. Itens confirmados na produção em 02/12/2026:

- [ ] **2.1** Cabeçalho da vitrine com nome, descrição e período em pt-BR (`dataAmigavel`), nunca `2026-12-02`. RF-302, RF-307.
- [ ] **2.2** `generateMetadata` com título "Cardápio de {negócio}" e `og:image`. Hoje o title é "Cardápio · Pratio" e não há `og:image`.
- [ ] **2.3** Stepper de 44 px; estado "Esgotado" já existe e deve permanecer visível, com o preço ainda legível.
- [ ] **2.4** Carrinho sticky com CTA de contraste AA (verde escuro + branco quando ativo; desabilitado em cinza, nunca mint com texto claro).
- [ ] **2.5** Checkout: se o carrinho estiver vazio, empty state com link "Voltar ao cardápio", nunca "Carregando itens do pedido…" infinito. Não finalizar pedido em produção durante testes manuais.
- [ ] **2.6** WhatsApp clicável; Pix (RF-311 já no código) com QR e copia-e-cola na tela de acompanhamento, no padrão Nubank/Mercado Pago (valor em destaque, nome do recebedor, botão único de copiar).

- [ ] **2.6 (critério v2)** Além do QR e do "Copiar código Pix" já previstos: valor em tipo grande, nome do recebedor, código copia e cola em bloco monoespaçado, e caminho para comprovante/compartilhar quando o fluxo do produtor permitir. Referências: [Mercado Pago, Pix copia e cola](https://www.mercadopago.com.br/blog/pix-mercado-pago-como-funciona-o-pagamento-pix-copia-e-cola), [Stone](https://ajuda.stone.com.br/pt_BR/pix/pix-pagar-transferir), [Ton — receber por Pix](https://ajuda.ton.com.br/pt_BR/conta-e-transfer%C3%AAncia/como-receber-por-pix-), [PicPay Empresas, QR](https://ajudaempresas.picpay.com/hc/pt-br/articles/56293599476891-Como-gerar-um-QR-Code-no-aplicativo-para-receber-dinheiro-em-minha-conta), [InfinitePay, Pix no app](https://ajuda.infinitepay.io/pt-BR/articles/6085605-como-vender-via-pix-no-app-infinitepay). Não afirmar confirmação instantânea automática — o RF-311 não confirma pagamento.

- [ ] **2.7 Acompanhamento pós-checkout (RF-302–305, RF-307, RF-311).** Tela `app/(vitrine)/[slug]/pedido/[token]/page.tsx`: status em pt-BR (nunca `PENDENTE` cru), uma frase de próximo passo ("Pague R$ 80,00 para o produtor confirmar"), linha do tempo Pedido recebido → Aguardando Pix → Confirmado → Em produção → Pronto → Concluído, itens e total, retirada/entrega com horário, "Falar no WhatsApp" e Pix de novo. Inspiração: [Baymard post-checkout](https://baymard.com/blog/post-checkout-ux-best-practices) (o fim da jornada é o que fica na memória, Lei do Pico-Fim em [Laws of UX](https://lawsofux.com/laws/)). Não desenhar mapa de entregador nem webhook de banco. Teste E2E no `vitrine.spec.ts` com fixture, sem pagar de verdade.

- [ ] **2.8 Campos do checkout no padrão Baymard (RF-304).** `checkout-publico.tsx`: o número de campos visíveis importa mais do que o número de etapas ([Baymard, 2024: média 11,3 campos, a maioria dos sites precisaria de ~8](https://baymard.com/blog/checkout-flow-average-form-fields)). Nome + WhatsApp sempre; endereço só se for entrega; complemento/linha 2 oculto atrás de "Adicionar complemento"; retirada e entrega no mesmo `RadioList`/`Select`, cada opção com custo e janela ([fulfillment em um seletor](https://baymard.com/blog/store-pickup-as-shipping-option)); erros adaptativos (DDD, CEP) ao lado do campo, não um "dados inválidos" genérico no topo só. Sem criar conta para pedir. CTA com o total ("Pagar com Pix · R$ 80,00"). Guest checkout. Não finalizar pedidos reais em produção nos testes manuais.

Investigar também: a lista do produtor em `/cardapios` mostrou "Ainda não há cardápios" enquanto `/{slug}` exibia um cardápio do dia 02/12/2026. Só leitura — abrir issue ou teste de isolamento se o bug se confirmar no código, sem alterar dados de produção.

---

# Fase 3 — interações e tempo no estágio (M/G, 1,5–2 semanas, esqueleto)

- [ ] **3.1** Ações rápidas no pedido (iFood Quadros / Square): no card do kanban, "Confirmar" e "Iniciar produção" com um toque, com undo de 5 s (`Toast` + ação desfazer) ou diálogo só para cancelar (já previsto na Onda 0.5).
- [ ] **3.2** Feedback otimista nas transições de status e no "Copiar código Pix" / "Link copiado".
- [ ] **3.3** Filtros de pedidos em `BottomSheet` no celular (hoje um `Collapsible` "Filtros"); busca unificada no topo.
- [ ] **3.4** Gestos leves: puxar para atualizar no Hoje e nos Pedidos (se o Astryx/PWA permitir sem biblioteca nova). Sem swipe-to-delete.
- [ ] **3.5** Acessibilidade: foco visível, `aria-current` na nav (já existe), headings em ordem, um único `<main>` (vitrine já tem 1; conferir o shell), contraste AA em todo o tema, alvos 44 px no celular e ≥ 24 px no desktop (WCAG 2.5.8).

- [ ] **3.5 (critério v2)** Além do já listado: SC 2.4.11 (foco não encoberto, ver 0.6) e indicador de foco com contraste. Toasts de sucesso no padrão [Atlassian Flag](https://atlassian.design/components/flag/usage) / [Carbon Notification](https://www.carbondesignsystem.com/building-blocks/core/components/notification/guidelines) (feedback breve, ~5 s, não modal). Diálogo só para ação destrutiva, botão com o verbo ("Cancelar pedido"), nunca Sim/Não, e sem default em Sim — [NN/g confirmation dialogs](https://www.nngroup.com/articles/confirmation-dialog/).

- [ ] **3.6 Tempo no estágio no Hoje e no kanban (RF-402, RF-408).** No card: horário de entrada e tempo na etapa ("há 14 min"), com ênfase quando passar do combinado. Referências: [Saipos Kanban](https://saipos.com/sistema/kanban-saipos) (tempo em cada estágio e previsão), [Lightspeed KDS 2.0](https://k-series-support.lightspeedhq.com/hc/en-us/articles/22708154090267-Using-the-Kitchen-Display-System-2-0) (New / Preparing / Ready / Completed com timestamps), [Toast KDS](https://doc.toasttab.com/doc/platformguide/platformKDSOverview.html), jornada do [iFood Gestor](https://blog-parceiros.ifood.com.br/painel-de-expedicao-gestor-de-pedidos/). Ações de um toque já estão na 3.1. Não construir um KDS de tela de cozinha nesta fase. Arquivos: `components/hoje/painel-de-hoje.tsx`, lista/kanban de pedidos. Teste: um pedido fixture mostra "há X min" no card, nunca o enum cru.

---

## Pesquisa com produtores (gate, não é tarefa de código)

Rodar depois da F2 (jornada do cliente) e de novo depois da F3 (jornada do produtor). Qualitativo com **5 produtores** do público (marmita, doce, encomenda), no celular deles, em sessão de ~40 min. Cinco usuários por grupo costumam expor a maior parte dos problemas graves; o orçamento restante vai para uma segunda rodada, não para o 6º ou 7º participante ([NN/g, Why You Only Need to Test with 5 Users](https://www.nngroup.com/articles/why-you-only-need-to-test-with-5-users/), [How Many Test Users](https://www.nngroup.com/articles/how-many-test-users/)). Não misturar SUS (quantitativo) com a pretensão de significância estatística nesses 5 — o SUS aqui é sinal, não prova.

### Roteiro de 5 tarefas

1. **Entrar e orientar-se.** Abrir o app logado (conta de teste) e dizer o que faria primeiro agora, às 11h, com a cozinha andando. Sucesso: chegar em Hoje ou Pedidos sem ajuda; não ficar preso no banner ou no menu.
2. **Precificar um produto.** Criar ou abrir um produto, lançar 2 insumos e chegar a um preço praticado. Sucesso: ver custo, sugerido e margem sem perguntar "onde está a calculadora"; salvar sem o rodapé cobrir o campo.
3. **Publicar e compartilhar o cardápio.** Abrir a vitrine no celular e copiar/compartilhar o link (ou WhatsApp). Sucesso: período em pt-BR, nome do negócio no título/prévia; não ver data ISO.
4. **Pedir como cliente (dispositivo secundário ou aba anônima).** Montar um pedido, escolher retirada ou entrega, chegar no Pix (QR + copia e cola) e abrir o acompanhamento. Sucesso: não criar conta; não travar em "Carregando…"; entender o próximo passo. **Não concluir pagamento real nem criar pedido na conta de produção.** Usar staging ou tenant de teste.
5. **Operar o pedido.** No papel de produtor, confirmar o pedido, iniciar produção e (se couber) cancelar com diálogo. Sucesso: ação de um toque no card ou detalhe; undo de 5 s nas ações reversíveis; cancelar pede confirmação com o verbo.

Para cada tarefa anotar: concluiu sem ajuda / com dica / não concluiu; tempo (relógio); erros; citações literais. Começar com o pensamento em voz alta. Não defender a interface.

### SUS (System Usability Scale)

Usar as 10 afirmações de Brooke (1996), escala 1–5 (discordo totalmente — concordo totalmente), logo após as tarefas. A tradução abaixo é operacional em pt-BR, não um instrumento oficial licenciado; na análise cite Brooke e a [média de 68 do MeasuringU](https://measuringu.com/sus/).

1. Eu acho que gostaria de usar este sistema com frequência.
2. Achei o sistema desnecessariamente complexo.
3. Achei o sistema fácil de usar.
4. Acho que precisaria de ajuda técnica para conseguir usar este sistema.
5. Achei que as várias funções deste sistema estavam bem integradas.
6. Achei que havia muita inconsistência neste sistema.
7. Imagino que a maioria das pessoas aprenderia a usar este sistema muito rapidamente.
8. Achei o sistema muito trabalhoso de usar.
9. Eu me senti confiante ao usar o sistema.
10. Precisei aprender muita coisa antes de conseguir andar com o sistema.

Pontuação: itens ímpares (1, 3, 5, 7, 9) = resposta − 1; pares (2, 4, 6, 8, 10) = 5 − resposta; soma × 2,5 (0 a 100). Meta de sinal: ≥ 68 depois da F3, com as 5 tarefas concluídas sem ajuda por pelo menos 4 de 5 pessoas. Tempo-alvo (sinal, não SLA): tarefa 2 ≤ 4 min depois da F1; tarefa 4 ≤ 3 min depois da F2.

### Métricas de produto (quando a Onda 3 de telemetria existir)

- Ativação: primeiro produto precificado e primeiro cardápio compartilhado.
- Conversão da vitrine: início de checkout → pedido criado (o evento ainda não está no código; não inventar dashboard agora).
- Taxa de erro de formulário no envio e de checkout abandonado no vazio/carregando.
- Tempo até o primeiro "Copiar código Pix" bem-sucedido no acompanhamento.

## Checklist de usabilidade e acessibilidade (usar em cada PR)

Heurísticas de Nielsen, adaptadas ao produtor no celular ([10 heuristics, 1994, revisão 2024](https://www.nngroup.com/articles/ten-usability-heuristics/)):

- Status visível: rótulo humano do pedido e do Pix; nada de `PENDENTE` cru; feedback imediato ao copiar ou mudar status.
- Linguagem do mundo real: pt-BR de cozinha e de Pix, não jargão de sistema.
- Controle e liberdade: saída clara ("Voltar ao cardápio", "Dispensar"); undo de 5 s no status; cancelar só com diálogo.
- Consistência: mesmos tokens, mesmos nomes de ação (Jakob / [Laws of UX](https://lawsofux.com/jakobs-law/)).
- Prevenção de erro: não validar no blur; não deixar o checkout vazio parecer loading; confirmar só o irreversível.
- Reconhecimento, não memorização: resumo de custo visível; filtros em chips; labels sempre visíveis.
- Flexibilidade: atalhos depois (ex.: busca/`Cmd+K` no desktop, inspirado no [Inbox do Linear](https://linear.app/docs/inbox)) — não bloqueia o PR de um iniciante.
- Estética e minimalismo: um CTA primário por tela; Hick — não despejar 20 ações no detalhe do pedido ([Hick's Law](https://lawsofux.com/hicks-law/)).
- Erros: o que aconteceu + como corrigir.
- Ajuda contextual: hints curtos no campo, não um tutorial para decorar.

WCAG 2.2 (AA, com meta de alvo 44 px no celular):

- 2.5.8 Target Size (Minimum) 24×24 CSS px no desktop; no celular manter 44 px (HIG / 2.5.5 AAA como meta da Onda 1).
- 2.4.7 Focus Visible e 2.4.11 Focus Not Obscured (Minimum): chrome fixo não cobre o foco por completo.
- Contraste de texto 4,5:1; componente/estado 3:1; skip link e CTA desabilitada inclusos.
- Um `<main>`, headings em ordem, `aria-current` na nav, labels programáticos, 16 px no input (sem zoom no iOS).

Formulários mobile (GOV.UK + NN/g forms):

- Label visível, não só placeholder; hint de uma frase, sem ponto final.
- Validar no envio; resumo de erros + mensagem no campo; preservar o valor.
- `inputmode`/`type` corretos (tel, numeric, email); autocomplete quando couber.
- Sem botão Reset; teclado não escondido atrás do Salvar (scroll-margin da 0.6).

Checkout (Baymard):

- Menos campos, não mais etapas; guest checkout; complemento opcional oculto.
- Retirada e entrega no mesmo seletor, com custo e prazo.
- Erros adaptativos; resumo do pedido sempre visível; CTA com o total.
- Pós-checkout com status, próximo passo e caminho de volta ao Pix/WhatsApp.

## Microcopy e tom de voz (pt-BR)

Tom: direto, calmo, de quem trabalha na cozinha. Frases curtas. Preferir o que a pessoa deve fazer agora. Sem "por favor", "desculpe", "inválido", "oops", "sucesso!", sem enumerar status em caixa alta.

| Antes (hoje ou típico) | Depois | Onde |
| --- | --- | --- |
| `PENDENTE` | Aguardando o Pix | Pedido, acompanhamento |
| Carregando itens do pedido… (carrinho vazio) | Seu pedido está vazio. Voltar ao cardápio | Checkout |
| Continuar para checkout (desabilitado, mint) | Escolha os itens do cardápio | Vitrine |
| Pedidos para 2026-12-02 | Pedidos para 2 de dezembro | Vitrine |
| Cardápio · Pratio | Cardápio da Marmitaria do Augusto | Título / OG |
| Confirme seu e-mail (faixa enorme) | Confirme seu e-mail · Reenviar · Dispensar | Shell |
| Dados inválidos | Digite o WhatsApp com DDD, com 11 dígitos | Checkout / cliente |
| Tem certeza? Sim / Não | Cancelar este pedido? · Manter pedido · Cancelar pedido | Diálogo |
| Link copiado (às vezes sem feedback) | Link copiado. Desfazer | Toast 5 s |
| Nada para produzir + Novo pedido + FAB | Nada para produzir agora. Os pedidos confirmados aparecem aqui | Hoje (um só CTA no cabeçalho) |
| Calculadora (recolhida) | Custo R$ 9,40 · Sugerido R$ 18,80 · Margem 50% | Produto / receita |

## Esforço

| Fase | Tarefas | Esforço | Gate de saída |
| --- | --- | --- | --- |
| 0 | 6 | 3–4 dias | Wordmark AA; banner compacto; E2E de não-sobreposição e de foco não encoberto no `mobile` |
| 1 | 8 | 1,5–2 semanas | Listas em cards no Pixel 7; resumo de erros no envio; calculadora com custo/sugerido/margem visíveis; um só CTA no Hoje |
| 2 | 8 (2.1–2.8; detalhar com writing-plans) | 1,5–2 semanas | Vitrine em pt-BR com OG; checkout vazio com volta; Pix QR + copia e cola; acompanhamento com próximo passo; teste de usabilidade das tarefas 3 e 4 |
| 3 | 6 | 1,5–2 semanas | Ações rápidas com undo; filtros em sheet; tempo no estágio; a11y AA amostrada; SUS de sinal ≥ 68 |

## Self-review

- Placeholders: a F2 e a F3 continuam menos detalhadas que a F0/F1 (a Onda 2 já tem plano próprio). A v2 acrescentou critério, arquivos e testes das tarefas novas 0.6, 1.7, 1.8, 2.7, 2.8 e 3.6.
- Consistência: reusa `dataAmigavel`, `CartaoCardapio`, `calculadora-de-preco`, `resumo-fixo`, nav inferior, tema `pratio` e RF-311. Não pede para desfazer a Onda 1, só corrigir colisões e fechar padrões.
- Escopo: não inclui telemetria (Onda 3), PWA/fila (Onda 4), troca de design system, confirmação automática de Pix, KDS de restaurante, nem mapa de entregador.
- Fontes: só padrões com URL primária verificada em 02/12/2026. Não inventar telas de produtos que não foram documentadas. Wix, Squarespace, Instagram Shopping, Linktree/Beacons, Things 3, Todoist, Superhuman, Cron/Notion Calendar, Airbnb (formulário em etapas), Hotplate, Bakesy e galerias (Mobbin, Page Flows, Pttrns, Godly, Refactoring UI) foram pedidos e **não entraram como padrão aplicável**, por falta de fonte primária estável nesta rodada.
