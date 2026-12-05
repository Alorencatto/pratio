---
description: session handoff, regenerate with /handoff when a quest finishes
budget_tokens: 1000
---
# STATUS — pratio

> Last updated: 2026-12-05

## Em andamento

- #137: reposição de mínimo e consulta de lista pelo assistente, revogação pelo canal e infraestrutura de auditoria por mensagem/chamada no workspace (ADRs 0064 e 0065). A tela Uso de IA expõe totais e histórico restritos ao tenant, com expurgo de texto em 90 dias. Marcação de compras tem prévia, confirmação, cancelamento e reversão na API (ADR 0066). Ferramenta lista_de_compras validada e conectada no rascunho do n8n CtL1kA53QYGuA584; publicar após disponibilizar a API compatível. Pendentes: ações de estoque, entrega e pedido, avisos completos de compras, instrumentação/reconciliação do n8n e validação no Telegram.

## Done

- #130 Fase 0/1: API `/api/assistente/v1` (leitura + vínculo), models CodigoVinculo/VinculoCanal, Configurações → Assistente, ADR 0060. PR #135.

- #132 (RF-808): compras manuais, por nota e pela lista ficam pendentes de conferência. Confirmação única movimenta estoque e lote pelo recebido, guarda divergências e aplica o custo opcional. ADR 0062 e migração `20261205120000_recebimento_compras`. Passaram 22 testes unitários, typecheck, ESLint dos arquivos afetados, validação Prisma e Astryx Doctor. Aplicação da migração e conferência visual autenticada pendentes.

- #131 (RF-807): lotes de insumos e produtos, baixa por validade, perda por lote, alertas no Estoque e Hoje e etiqueta de produção. ADR 0061. A migração preservou saldos em PostgreSQL embarcado. Aplicação no ambiente de destino e suíte de isolamento pendentes.

- #128: a documentação do iFood confirma app e loja de teste automáticos no Portal do Desenvolvedor. Pedidos de teste geram eventos por webhook e polling. A homologação de Order + Events usa o app de produção PDV e exige os fluxos operacionais da Fase 2. Financial tem ambiente de teste e homologação própria. Acesso com conta do Pratio ainda não verificado.

- Documentação consolidada do sistema em `docs/documentacao-do-sistema.md` (módulos M0–M12, funcionalidades, regras, APIs, dados, operação e pendências), com README, manual e seção 14 do plano apontando para ela. Manual teve os estados de M0–M11 atualizados. Versão de produto para análise e apresentação ao PM em `docs/modulos-e-funcionalidades.md`, sem códigos de RF, com status, lacunas, roadmap, decisões e roteiro de demonstração.

- RF-411 implementado no workspace. Painel Recorrências, cron diário e histórico de ocorrências. Ver ADR 0057, rastreabilidade e migração 20261205100000_recorrencia.

- Revisão do estado dos módulos e sessões OpenWolf em `docs/produto-saas.md` (2026-12-04): quadro M0–M12 com entregas, lacunas e distinção entre código no workspace e validação/publicação; checklist da Fase 1/2 e RF-806 atualizados. Referências: `docs/rastreabilidade.md` e `docs/manual-de-modulos.md`.

- Seed da **Da Gabs** (`pnpm db:seed:da-gabs`, tenant `da-gabs`, tipo `MARMITA_FIT`) validado localmente e replicado no Neon de produção: reaproveita o catálogo do seed geral (46 insumos, 13 receitas, 9 produtos, 4 compras, 3 clientes e 7 pedidos) e acrescenta 21 insumos fit, 9 receitas fit, 9 produtos fit, 1 compra fit, 3 clientes fit, 5 pedidos fit e 3 perfis nutricionais. Marca `#112C56`, logo em `public/marcas/da-gabs.webp` (passa a ser servido no próximo deploy; o S3 de produção não está configurado), entrega e Pix configurados; login `dagabs@pratio.local` / `pratio-dev-123` validado por HTTP 200. Duas execuções idempotentes; Cozinha Demo permaneceu com 46/13/9/3/7 e 4 compras.

- Seed geral replicado no Neon de produção (projeto Vercel `pratio`, banco `neondb`): migration `20261204190000_pedido_visto` aplicada, tenant **Cozinha Demo** criado com 46 insumos, 13 receitas, 9 produtos, 4 compras, 3 clientes e 7 pedidos; duas execuções idempotentes. Login `demo@pratio.local` / `pratio-dev-123`. Backup lógico em `$TMPDIR/pratio-prod-backup-20261204-104146.sql`. O seed agora exige `CONFIRMAR_SEED_NAO_LOCAL=cozinha-demo` quando `DATABASE_URL` não é local e aceita `SEED_DEMO_SENHA`; procedimento no README.

- Seed geral (`pnpm db:seed:geral`, tenant Cozinha Demo) ampliado para demonstração e testes: 46 insumos, 13 receitas (strogonoff, lasanha com molho branco, salada, suco, pudim), 9 produtos montados com N receitas e embalagens (marmita, sacola, copo, pote, etiqueta), 4 fornecedores, 4 compras, 3 clientes com endereço e 7 pedidos em status variados (PENDENTE a ENTREGUE, além de CANCELADO). Duas execuções sem duplicação; custo de embalagem e nutrição `COMPLETO` conferidos no banco. Nutrição e rótulo agora ignoram itens `EMBALAGEM` (testes de integração adicionados).

- RF-108 / RF-1101: Importação de insumos com abas CSV, Lista de texto e Foto do rótulo. A foto cadastra pelo nome e preenche nutrientes via OCR. ADR 0052.

- RF-211: downloads individuais térmico e colorido de 80 mm. A versão colorida usa logo e cor do negócio com altura conforme o conteúdo. ADR 0051.

- RF-212: tela do produto permite derivar e revisar ingredientes e alergênicos; o produto de exemplo ainda precisa de identificação do produtor e revisão humana para liberar a etiqueta.

- Alinhamento de estoque (RF-801/802/804/805): abas numeradas, cursor de 15 no histórico e nas compras, confirmações para alterações de saldo sensíveis e compras. A verificação manual em `/estoque` depende de acesso ao navegador local.


- #100: pedido manual com repetição, aviso de pedido da vitrine e autocomplete nos formulários de operação. Ficha em `docs/sdd/2026-12-04-pedidos-dia-a-dia/spec.md`. Homologação ponta a ponta e aplicação da migração no ambiente de destino pendentes.

- SDD simplificado para uma ficha por mudança de comportamento, com registro na tarefa ou no PR para correções pontuais. Guia em `docs/sdd/README.md`.

- Pedidos (RF-402/403, ADR 0053): kanban e lista voltaram ao Astryx. Quadro abre nos próximos 7 dias (até 100 cards), lista pagina de 15 no padrão de receitas, card com próximo passo. O piloto shadcn (ADR 0049) foi substituído. Testes de período e do limite padrão passaram; a tela vazia de Doces da Ana foi conferida no navegador.

- Cadastro de fornecedores (RF-109): `/fornecedores` com lista paginada por cursor, filtros na URL, tabela/lista responsiva, formulários `/novo` e `/[id]/editar`, permissão de catálogo, navegação e serviço tenant-aware. SDD `docs/sdd/2026-12-03-cadastro-fornecedores/`. Validação: lint, typecheck, unitários 831/831, foco fornecedores 4/4, build e Astryx Doctor 26/26; integração completa 185/186 com 1 falha preexistente em recálculo nutricional.

- Estoque (RF-801/802/804/805): tela `/estoque` no padrão de formulário com abas e autocomplete (`Typeahead`), compras restritas a Dono/Gerente. SDD `docs/sdd/2026-12-03-estoque-formulario-abas/`.

- #24 (RF-007, parcial): resumo de uso, avisos e limite transacional de pedidos, produtos ativos e convites; vitrine e acompanhamento em suspensão. ADR 0033.

- UX backoffice (RF-101, RF-201, RF-203, RF-301, RF-401, RF-601, RF-701, RF-702, RF-703, RF-004 e RF-005): listas com paginação/filtros e formulários internos com abas compartilhadas foram implementados na branch `feat/ux-backoffice-crud-formularios`; Tasks 7–9 permanecem parciais onde o estado transacional do insumo ainda não foi elevado. ADR 0040.

- #22 (RF-006): cadastro em trial, consulta/expiração para Grátis e contratação/cancelamento do Essencial. A validação #21 foi considerada concluída; preço/gateway estão aprovados na ADR 0034.

- Fase 1b #22–#26 (RF-006/RF-007/RF-010): Essencial aprovado a R$39,90/mês, Asaas sandbox via adapter, troca/cancelamento, webhook idempotente, carência/suspensão de inadimplência, limites transacionais, backoffice filtrável e APIs de operação. Migration `20261202130000_cobranca_asaas_fase_1b` aplicada localmente. ADR 0034.

- Fase 1a: #37 métricas de produto no backoffice e #30 fluxo técnico de anonimização de cliente. ADRs 0030 e 0031.

- #27 (RF-010): convite em cortesia, modo cadastro por convite, status, Pix manual e consulta de histórico auditados, suporte temporário de leitura. ADR 0029.

- #45 (RF-901/902): painel Financeiro por data de entrega e margem por pedido e produto pelo custo gravado no pedido. ADR 0028.

- #44, RF-504/801: saldo considerado na lista de compras, Produção e Hoje com Estoque ativo. O saldo fica congelado por versão (ADR 0027).

- RF-805/408: estoque de produtos prontos com controle por produto, entrada da produção, baixa no pedido pronto e reversão. Modelos existentes e ADR 0026.

- RF-505/803: ordem diária, ficha congelada e baixa atômica pela quantidade produzida. Migração aplicada no banco local. ADR 0025 e manual atualizados.

- RF-804: compra em lote mantém tamanho da embalagem de reposição e atualiza o preço equivalente e custo unitário.

- RF-804: compras registradas com entrada em estoque, custo opcional por item e proteção contra reenvio (ADR 0024).

- RF-801/802: saldo, mínimo e movimentações manuais de insumos (primeira fatia #44, ADR 0023).

- Manual operacional M0–M12 em `docs/manual-de-modulos.md`, com links para plano, rastreabilidade e PRs em revisão.

- #42: RF-109, RF-207 e D12 implementados (ADR 0022). Migração de medidas aplicada localmente. Lint, build, 35 testes focados e Astryx Doctor sem falhas.

- Banco local atualizado com as migrações RF-413 e unidade do histórico RF-106. RF-008 preserva o negócio selecionado na renovação da sessão.

- RF-413 (#14): sinal e saldo para encomendas, snapshot e Pix por etapa. ADR 0021 e migration `20261201150000_sinal_encomenda`.

- RF-106/RF-107 (#42): histórico de insumo, alerta de alta e importação CSV com prévia e confirmação integral. ADR 0020.

- S0-S3 implementadas. Base da S4: branch `feat/s4-pedidos`, oito commits iniciais da S4 já registrados.
- S4 (RF-401–406, RF-408–410, RF-412 e RF-701 parcial): domínio, migração de integridade, cliente mínimo, APIs isoladas por tenant, permissões D44/D45, lista/kanban, formulários, detalhe, pagamentos/estornos, descontos, recibo PDF e WhatsApp assistido. E9 registrada; ADR 0010, seção 19 e rastreabilidade atualizados.
- Validação atual: lint, typecheck, 624 testes unitários/integração, build e doctor Astryx (27 pass, 1 aviso preexistente de CSS global). E2E da S4: 6/6 em desktop e mobile.
- Última suíte E2E completa: 42/46 passaram; quatro falhas observadas foram um cenário S4 de duplicação (corrigido e aprovado isoladamente), dois testes RF-003 de onboarding (desktop/mobile) e um cadastro RF-101 de insumo (desktop). Reexecutar a suíte completa depois de investigar os cenários antigos.
- S5 (RF-301–305, RF-307 e RF-310): CRUD de cardápios, rascunho/publicação/cópia/QR, vitrine pública, disponibilidade com limites, checkout sem login e acompanhamento por token. Checkout compartilha o serviço de pedidos da S4, registra Pix manual e chave idempotente; telas públicas e de gestão usam Astryx. ADR 0011 e rastreabilidade registrados.
- Validação S5: lint, typecheck, 579 testes unitários, 50 testes de integração/isolamento, build e E2E da vitrine 2/2 (desktop/mobile). Migration `20261130150000_s5_checkout_idempotencia` aplicada pelo harness no banco `_test`; não foi aplicada ao banco de desenvolvimento.
- Personalização de marca pré-S6 (RF-005): logo normalizado (S3 compatível em produção e disco local só em desenvolvimento), cor de destaque com fallback/contraste, termos públicos e políticas comerciais. A vitrine e o shell autenticado recebem CSS escopado por tenant no SSR; a cor atualiza acento, seleção, texto, ícone e foco do painel em claro/escuro. ADR 0013, migration `20261130160000_marca_por_tenant` e rastreabilidade atualizados.
- Tema Pratio (D14, ADR 0009) religado na interface: `astryx-themes.ts` volta a usar o tema compilado e o `<html>` nasce com `data-astryx-theme="pratio"`. Conferido no login e em Hoje (acento `#7abc9b` no modo escuro, raio 12px). O stash `pre-s4 tema pratio e contexto anterior` continua com o restante do contexto anterior.

- Kanban de pedidos refeito (RF-402/RF-403): `quadro-kanban.tsx`, colunas fixas de 280px com rolagem horizontal e mesma altura; arrastar card (mouse/caneta) ou menu "Mover para" chama `POST /api/v1/pedidos/{id}/status`; cancelar pede motivo em diálogo.
- UX Mobile — Ondas 0 e 1 concluídas (specs/planos importados em `docs/superpowers/` e `.superdesign/`):
  - Onda 0: cadastro desacoplado com `after()` e timeouts de e-mail (`RF-001`), onboarding passo 2 corrigido + checklist real (`progressoDeAtivacao`, `RF-003`), renovação compartilhada de sessão no `401` em `lib/http/cliente.ts` (`RF-002`), módulo `lib/domain/rotulos.ts` e datas amigáveis em pt-BR (`RF-402`, `RF-307`), e `DialogoCancelamento` (`Dialog purpose="form"`) com verbos de ação (`RF-408`, `RF-403`).
  - Onda 1: ergonomia mobile em `app/globals.css` (alvos ≥ 44 px, corpo 16 px, superfícies fixas com tokens do tema Pratio), barra inferior + FAB (`NavegacaoInferior`), esqueletos (`EsqueletoDeLista`, `loading.tsx`) + `app/(app)/error.tsx` + `app/not-found.tsx`, formulários de produto/receita em 1 coluna com `Collapsible` e `ResumoFixo`, `CartaoCardapio` com `Compartilhar` no celular mantendo `Table` no desktop, `KanbanEmAbas` no celular preservando `QuadroKanban` no desktop, e detalhe/ações do pedido divididos (`AcoesDeStatus`, `PainelPagamento`, `PainelDesconto`).
- Validação completa após Ondas 0 e 1: `pnpm lint` (0 erros/avisos), `pnpm typecheck`, 586 testes unitários (32 arquivos), 52 testes de integração/isolamento (8 arquivos), `pnpm build`, `astryx doctor --built .` (26 pass, 0 fail) e suíte E2E completa 59/59 aprovados (9 ignorados por recorte desktop/mobile, 0 falhas). `docs/rastreabilidade.md` atualizado.

- Plano enriquecido nas seções 22.5.1–22.5.3 de `docs/produto-saas.md`: S6 detalhada, Pix estático/sinal propostos, assinaturas, PWA, validação comercial e nutrição futura. Novos RFs e mudanças de fase/preço continuam propostas sujeitas a formalização.
- RF-008 implementado: convites por link com token hash, expiração de 7 dias, aceite por cadastro ou login, troca do tenant ativo na sessão, tela de equipe, alteração/remoção de membros, limite do plano, auditoria, slugs reservados e testes de isolamento/permissão. ADR 0019 e rastreabilidade atualizados. Validação: 793 testes, lint, typecheck, build e doctor Astryx (26 pass, 1 aviso preexistente).

- IA assistiva (#106, RF-108/RF-1101): configuração centralizada para OpenRouter em texto e visão, `google/gemma-4-26b-a4b-it:free` como padrão, fallback multimodal via `models`, TokenRouter em `429`, alias `OPENROUTER_API_KEY`, OCR externo mantido como compatibilidade legada. O contrato de importação normaliza listas retornadas na raiz e o timeout padrão é 45s. A confirmação de insumos agora envia `ativo=true` e exibe erros de validação da API. ADRs 0044 e 0045, `.env.example`, produto, SDD e rastreabilidade atualizados. Validação: 831 testes unitários, 17 testes IA/isolamento, lint, typecheck e build verdes; chamada real ao OpenRouter validada com HTTP 200 em 3,1s.
- UX da importação de insumos: enquanto a importação estiver aberta, a tabela, filtros e paginação ficam ocultos para concentrar a tela na revisão/importação; ao fechar, a listagem volta.

## Next

- #125 (restante): largura full-bleed remanescente (Produção), total de itens server-side nas listas, legenda em Entregas, unificação mais profunda Estoque/Insumos; vitrine/cardápios fora de escopo. PR aberto: `cursor/melhorias-ui-consistencia-b62e`.

- RF-411: aplicar a migração no ambiente de destino e homologar o agendamento com CRON_SECRET.

- Da Gabs: fazer o próximo deploy para publicar `public/marcas/da-gabs.webp` (o S3 de produção não está configurado, então o upload de logo retorna 503). Até lá o avatar cai nas iniciais.

- Pedidos: conferir o quadro com pedidos reais (Doces da Ana estava vazio) — arrasto, botão do próximo passo e a lista em `/pedidos?visao=lista`. Cozinha Demo no Neon tem 7 pedidos.

- Fazer revisão humana da tela `/fornecedores` e dos formulários `/novo` e `/[id]/editar` em desktop/mobile.

- Worktree `feat/ux-backoffice-crud-formularios`: Task 3 de listas concluída, incluindo retorno atualizado após cadastro/preço rápido de insumos. E2E focado 16/16 desktop/mobile, typecheck e lint verdes. Relatório: `.superpowers/sdd/2026-12-03-ux-backoffice-crud-formularios/task-3-report.md`.

- Worktree `feat/ux-backoffice-crud-formularios`: Tasks 1–6 concluídas; Task 9 aplicada para cliente, cardápio e configurações. Validação final: 818 testes unitários, typecheck, lint, build e Astryx Doctor sem falhas; Playwright bloqueado no cadastro, que permanece em `/cadastro` após erro inesperado da rota.

- Fase 1b: homologar externamente o fluxo Asaas sandbox com credencial e URL pública de webhook; depois separar PRs por issue #22–#26 e fechar aceite com o piloto.

- Revisar a entrega completa da #44 antes de publicar.

- Migration `20261130160000_marca_por_tenant` aplicada no banco de desenvolvimento em 01/12/2026; configurar variáveis `S3_*` antes de liberar upload de logo em produção.
- S6 implementada na branch `feat/s6-producao-dominio` (épico #1, issues #2–#9), commitada e publicada em 3 commits (domínio, serviços/APIs/migration, telas), sem PR aberto (o hook husky exige `pnpm` no PATH; ver comando abaixo). Falta: PR com revisão humana, aplicar a migration `20261201090000_s6_lista_compras_snapshot` no banco de desenvolvimento (`pnpm db:deploy`; só o `pratio_test` a recebeu) e decidir sobre as falhas de E2E fora da S6 (autenticação/pedidos, ver relatório). `astryx doctor --built .` falha só em `theme-module` (astryx-themes.ts, fim de linha CRLF no Windows), sem relação com a S6.
- Ambiente local: usar `npx -p node@22 -p pnpm@11.3.0 pnpm <cmd>` ou instalar Node 22+. Nova dependência: `decimal.js` 10.6.0 (aritmética decimal do domínio).
- Avançar para S6 (produção e compras, RF-501–504 e RF-508). Onda 2 de UX mobile continua opcional conforme `docs/superpowers/plans/2026-11-30-ux-mobile-onda-2.md`.
- UX transversal do backoffice aprovada em desenho e plano: `docs/superpowers/specs/2026-12-03-ux-backoffice-crud-formularios-design.md` e `docs/superpowers/plans/2026-12-03-ux-backoffice-crud-formularios.md`. Próximo passo: escolher execução e iniciar Task 1; escopo cobre o sistema interno, exceto vitrine pública, checkout, acompanhamento público e pagamento.
- Suíte de integração completa: 38 arquivos e 183 testes passaram; permanece uma falha preexistente em `tests/integracao/recalculo-nutricional.test.ts` porque `sobrescreverNutrientesDoInsumo` recalcula dependentes imediatamente, deixando o estado `COMPLETO` antes da asserção `DESATUALIZADO`.

## Useful commands

```bash
docker compose up -d
pnpm lint && pnpm typecheck && pnpm test
pnpm build && pnpm test:e2e
pnpm db:seed   # admin@/ana@/bruno@pratio.local, senha pratio-dev-123
```
