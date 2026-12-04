# Arquivo das issues do GitHub — Pratio

Exportado em **2026-12-04** a partir de `Alorencatto/pratio`, antes da limpeza do backlog.

- Total: **110** issues
- Abertas: **21**
- Fechadas: **89**
- Objetivo: preservar o histórico para avaliar o que faz sentido recriar no backlog.

## Índice

| # | Estado | Título | Labels |
| --- | --- | --- | --- |
| [#1](#1) | CLOSED | S6 — Produção planejada e lista de compras (épico) | enhancement |
| [#2](#2) | CLOSED | S6.1 — Domínio puro de produção e explosão de insumos (RF-502/503) | enhancement |
| [#3](#3) | CLOSED | S6.2 — Serviços e APIs de produção por período (RF-502/503) | enhancement |
| [#4](#4) | CLOSED | S6.3 — Schema e migration do snapshot de lista de compras (RF-504) | enhancement |
| [#5](#5) | CLOSED | S6.4 — Gerar, consultar e marcar lista de compras (RF-504) | enhancement |
| [#6](#6) | CLOSED | S6.5 — Tela Hoje e visão de produção (RF-501/502/503) | enhancement |
| [#7](#7) | CLOSED | S6.6 — Interface de lista e marcação de comprado (RF-504) | enhancement |
| [#8](#8) | CLOSED | S6.7 — Compartilhar lista por texto e PDF monocromático (RF-508) | enhancement |
| [#9](#9) | CLOSED | S6.8 — Validação integrada, rastreabilidade e gate de conclusão | enhancement |
| [#10](#10) | CLOSED | S7 — Clientes completos e agenda de entregas (épico) | enhancement |
| [#11](#11) | CLOSED | S8 — Planos, cobrança SaaS e limites (épico; Fase 1b) | enhancement |
| [#12](#12) | CLOSED | S9 — Endurecimento, piloto e lançamento (épico) | enhancement |
| [#13](#13) | CLOSED | S5.1 — Proposta de Pix estático com QR e copia e cola (RF-311 provisório) | enhancement, status: pr em revisão |
| [#14](#14) | OPEN | S5.2 — Sinal e saldo para encomendas (RF-413) | enhancement, status: pr em rascunho |
| [#15](#15) | CLOSED | S7.1 — Cliente completo e endereços: modelo, serviço e API (RF-701) | enhancement |
| [#16](#16) | CLOSED | S7.2 — Telas de clientes, endereços e histórico (RF-701/702) | enhancement |
| [#17](#17) | CLOSED | S7.3 — Consentimento LGPD e opt-in de marketing (RF-703) | enhancement |
| [#18](#18) | CLOSED | S7.4 — Taxa fixa e agenda de entregas (RF-601/603) | enhancement |
| [#19](#19) | CLOSED | S7.5 — Fechamento integrado de clientes e entregas (RF-601/603/701–703) | enhancement |
| [#20](#20) | CLOSED | S7.1 adicional — Proposta de assinatura semanal de cliente (RF-411; F2) | enhancement |
| [#21](#21) | CLOSED | S8.1 — Gate do piloto e validação comercial (RF-006/007/010) | enhancement |
| [#22](#22) | CLOSED | S8.2 — Modelo de planos, assinatura e trial de 14 dias (RF-006) | enhancement |
| [#23](#23) | CLOSED | S8.3 — Cobrança recorrente e webhook seguro/idempotente (RF-006) | enhancement |
| [#24](#24) | CLOSED | S8.4 — Limites por plano, avisos e bloqueio de criação (RF-007) | enhancement |
| [#25](#25) | CLOSED | S8.5 — Backoffice de planos e operação de assinaturas (RF-010) | enhancement |
| [#26](#26) | CLOSED | S8.6 — Cadastro público e E2E da conversão para pagante (RF-001/006/007) | enhancement |
| [#27](#27) | CLOSED | S9.1 — Backoffice mínimo e operação do piloto fechado (RF-010; Fase 1a) | enhancement |
| [#28](#28) | CLOSED | S9.2 — Segurança, isolamento e proteção das rotas (NFR seção 6) | enhancement |
| [#29](#29) | CLOSED | S9.3 — Observabilidade, health check e recuperação de dados (NFR seção 6) | enhancement |
| [#30](#30) | CLOSED | S9.4 — Privacidade, termos e ciclo de dados para lançamento (RF-703; seção 16) | enhancement |
| [#31](#31) | CLOSED | S9.5 — E2E, performance e acessibilidade de fluxos críticos (NFR seção 6) | enhancement |
| [#32](#32) | CLOSED | S9.6 — Piloto de duas semanas e checklist de lançamento (NFR; seção 14) | enhancement |
| [#33](#33) | CLOSED | S9a — Proposta de PWA instalável antes do lançamento (alteração D11) | enhancement |
| [#36](#36) | CLOSED | Decisões pendentes do dono do produto (S7, S8, Fase 2 e IA) | question, decisao |
| [#37](#37) | CLOSED | S9.7 — Instrumentação de eventos de produto e métricas de sucesso (seção 17) | enhancement |
| [#38](#38) | CLOSED | F2.1 — Equipe, convites por link e papéis (RF-008; F2) | enhancement, fase-2, status: pr em rascunho |
| [#39](#39) | CLOSED | F2.2 — Exportação de dados e exclusão de conta (RF-009; F2) | enhancement, fase-2 |
| [#40](#40) | CLOSED | F2.3 — Pix dinâmico com confirmação automática (RF-306; F2) | enhancement, fase-2 |
| [#41](#41) | CLOSED | F2.4 — Jobs com pg-boss e WhatsApp automático via API (RF-407; F2) | enhancement, fase-2 |
| [#42](#42) | CLOSED | F2.5 — Insumos avançado: histórico de preço, CSV, fornecedores e custos indiretos (RF-106/107/109/207; F2) | enhancement, fase-2, status: pr em rascunho |
| [#43](#43) | CLOSED | F2.6 — Nutrição prioritária: TACO, macros, vitaminas e etiquetas (RF-105/209/210/211/212/1001/1002/1005) | enhancement, fase-2 |
| [#44](#44) | CLOSED | F2.7 — Módulo ESTOQUE e ordem de produção (RF-801 a RF-805, RF-505, RF-408; F2) | enhancement, fase-2, status: implementado localmente |
| [#45](#45) | CLOSED | F2.8 — Financeiro leve, rankings e segmentos (RF-901 a RF-905, RF-704; F2) | enhancement, fase-2 |
| [#46](#46) | CLOSED | F2.9 — Entregas na Fase 2: zonas, entregador e rota simples (RF-602/604/605; F2) | enhancement, fase-2 |
| [#47](#47) | CLOSED | F2.10 — RLS no Postgres como defesa em profundidade (seção 8.2; F2) | enhancement, fase-2 |
| [#48](#48) | OPEN | Backlog da Fase 3 (acompanhamento) | enhancement, fase-3 |
| [#49](#49) | CLOSED | IA assistiva — princípios, propostas e ordem (épico; F2/F3) | enhancement, ia |
| [#50](#50) | CLOSED | IA.0 — Fundação de IA: adapter, guardrails, custo e avaliação | enhancement, fase-2, ia |
| [#51](#51) | CLOSED | IA.1 — Importação assistida de insumos e preços (F2) | enhancement, fase-2, ia |
| [#52](#52) | CLOSED | IA.2 — OCR de rótulo nutricional preenchendo o insumo (RF-108/RF-1101; F2) | enhancement, fase-2, ia |
| [#53](#53) | CLOSED | IA.3 — Leitura de nota de compra e atualização de preços (RF-806; F3) | enhancement, fase-3, ia |
| [#54](#54) | CLOSED | IA.4 — Rascunho de ficha técnica por texto, voz ou foto (F3) | enhancement, fase-3, ia |
| [#55](#55) | CLOSED | IA.5 — Alertas de margem e resumo semanal em linguagem simples (RF-1102/RF-1104; F3) | enhancement, fase-3, ia |
| [#56](#56) | CLOSED | IA.6 — Sugestão de substituição de insumo mais barato (RF-1103; F3) | enhancement, fase-3, ia |
| [#57](#57) | CLOSED | IA.7 — Previsão de produção da semana (RF-507; F3) | enhancement, fase-3, ia |
| [#58](#58) | CLOSED | IA.8 — Redação assistida de mensagens e descrições (RF-706; F3) | enhancement, fase-3, ia |
| [#59](#59) | CLOSED | IA.9 — Nutrição assistida: vínculo com a TACO e combinação de macros (RF-105/RF-1004; F3) | enhancement, fase-3, ia |
| [#60](#60) | CLOSED | IA.10 — Pergunte aos seus dados: assistente de consulta (exploratório; F3) | enhancement, fase-3, ia |
| [#67](#67) | CLOSED | F2.6.1 — Base TACO e vínculo nutricional (RF-105) | — |
| [#68](#68) | CLOSED | F2.6.2 — Macros de receitas e produtos (RF-209/RF-1001) | — |
| [#69](#69) | CLOSED | F2.6.3 — Ingredientes e alergênicos revisáveis (RF-212) | — |
| [#70](#70) | CLOSED | F2.6.4 — Ficha PDF e etiqueta nutricional (RF-210/211/1002) | — |
| [#72](#72) | CLOSED | F2.6.3 — Vitaminas e minerais com cobertura explícita (RF-1005) | — |
| [#73](#73) | CLOSED | UX — Autocomplete em referências entre cadastros (RF-011) | — |
| [#74](#74) | CLOSED | UX — Acesso visível à vitrine e compartilhamento (RF-312/RF-302) | — |
| [#75](#75) | CLOSED | UX — Preferência de tema Sistema/Claro/Escuro com marca (RF-012) | — |
| [#76](#76) | OPEN | F2.6 posterior — Perfil nutricional do cliente (RF-705) | — |
| [#79](#79) | CLOSED | CI — main vermelha: lint max-lines em checkout-publico.tsx e Node 22 × 24 (seção 22.7) | bug |
| [#80](#80) | CLOSED | E2E — 6 falhas e 2 testes instáveis na main (S9.5; RF-002, RF-110, RF-402, RF-408, RF-601/603, RF-701–703) | bug |
| [#81](#81) | CLOSED | Docs — rastreabilidade e ADR do PR #77: PWA (D11), rate limit em Postgres e eventos de produto | documentation, decisao |
| [#82](#82) | CLOSED | Arquitetura — consolidar telemetria (AuditLog × EventoProduto) e rate limit (memória × Postgres) duplicados (seção 17, NFR 6) | enhancement |
| [#83](#83) | CLOSED | Nutrição — base nutricional autorizada: destravar a TACO (ADR 0036) ou fonte alternativa (RF-105, D8) | fase-2, decisao |
| [#84](#84) | CLOSED | Vitrine — tabela nutricional e alérgenos no cardápio público quando o produto permitir (RF-1002, RF-212) | enhancement, fase-2 |
| [#85](#85) | CLOSED | Planos — revisar Grátis, Essencial e Pro frente a Engrenou, Dora e Confe.it (seção 13, D3) | decisao |
| [#86](#86) | CLOSED | Ativação — kit inicial por tipo de operação e primeiro produto em 2 minutos (RF-003; RF novo) | enhancement |
| [#87](#87) | CLOSED | Pedidos — aviso de pedido novo da vitrine: e-mail, contador na navegação e atualização (RF novo) | enhancement |
| [#88](#88) | CLOSED | Pedidos — pedido manual rápido: repetir último pedido do cliente e data padrão (RF-401, RF-412) | enhancement |
| [#89](#89) | CLOSED | UX — integrar componentes do PR #77 que ficaram sem uso (resumo de erros, calculadora fixa, tempo no estágio, estados vazios, linha do tempo) | accessibility, enhancement |
| [#90](#90) | CLOSED | UX — itens restantes da repaginação v2 (fases 1–3) e checklist WCAG 2.2 | accessibility, enhancement |
| [#91](#91) | CLOSED | Assinaturas — cliente assina pela vitrine com pausa, troca e pagamento (RF-411; após #20 e #40) | enhancement, fase-2 |
| [#92](#92) | CLOSED | Vitrine — fotos de produto com storage S3 e compressão no celular (RF-203, RF-302) | enhancement |
| [#93](#93) | CLOSED | Vitrine — performance: cache por slug e carrinho persistente (RF-302, RF-303; LCP ≤ 1,5 s) | enhancement |
| [#94](#94) | CLOSED | Crescimento — selo Feito com Pratio, calculadora pública e páginas por intenção (aquisição; RF novo) | enhancement, decisao |
| [#95](#95) | CLOSED | [Entrega] Base verde: CI, E2E, ADRs do PR #77 e telemetria/rate limit unificados | bug, enhancement, entrega, onda-0, trilha-0 |
| [#96](#96) | CLOSED | [Entrega] Módulo nutricional: usar, calcular, ver na vitrine e rotular | enhancement, fase-2, entrega, onda-1 |
| [#97](#97) | CLOSED | [Entrega] Planos e cobrança SaaS: decisão de planos, assinatura, limites e conversão | enhancement, decisao, entrega, onda-1 |
| [#98](#98) | CLOSED | [Entrega] Pix automático e assinaturas do cliente: pagar e assinar pela vitrine | enhancement, fase-2, entrega, onda-1 |
| [#99](#99) | CLOSED | [Entrega] Ativação e crescimento: primeiro produto em 2 minutos e vitrine fácil de achar | enhancement, decisao, entrega, onda-2 |
| [#100](#100) | OPEN | [Entrega] Pedidos no dia a dia: aviso de novo pedido, pedido manual rápido e autocomplete | enhancement, entrega, onda-2 |
| [#101](#101) | OPEN | [Entrega] UX e acessibilidade: tema, componentes do PR #77 e repaginação v2 com WCAG 2.2 | accessibility, enhancement, entrega, onda-2 |
| [#102](#102) | CLOSED | [Entrega] Vitrine rápida e com fotos: storage S3, compressão e cache | enhancement, entrega, onda-3 |
| [#103](#103) | CLOSED | [Entrega] Estoque, financeiro e entregas: fechar a Fase 2 operacional | enhancement, fase-2, entrega, onda-3 |
| [#104](#104) | CLOSED | [Entrega] Piloto, segurança e lançamento: backoffice, isolamento, observabilidade, privacidade e piloto | enhancement, entrega, onda-4 |
| [#105](#105) | CLOSED | [Entrega] Pro e plataforma: exportação de dados, jobs com WhatsApp, RLS e perfil do cliente | enhancement, fase-2, entrega, onda-4 |
| [#106](#106) | OPEN | [Entrega] IA assistiva Fase 2: fundação, importação de insumos e OCR de rótulo | enhancement, fase-2, ia, entrega, onda-4 |
| [#107](#107) | OPEN | [Entrega] IA assistiva Fase 3: notas, ficha técnica, alertas, previsão e assistente | enhancement, fase-3, ia, entrega, onda-5 |
| [#109](#109) | OPEN | [Proposta] Higiene: ocultar módulo Assinaturas, fechar rascunhos obsoletos e decidir D1 (RF-004) | enhancement, decisao, onda-0, proposta, trilha-0 |
| [#110](#110) | OPEN | [Proposta] Contas a receber e lembrete de pagamento assistido (RF-415) | enhancement, onda-2, proposta, trilha-a |
| [#111](#111) | OPEN | [Proposta] Ponto de equilíbrio e meta do mês (RF-906) | enhancement, onda-3, proposta, trilha-a |
| [#112](#112) | OPEN | [Proposta] Resumo semanal por e-mail, sem IA (RF-907) | enhancement, onda-3, proposta, trilha-a |
| [#113](#113) | OPEN | [Proposta] Avaliação do pedido e prova social na vitrine (RF-316) | enhancement, onda-3, proposta, trilha-b |
| [#114](#114) | OPEN | [Proposta] Lista de espera para itens esgotados (RF-314) | enhancement, onda-3, proposta, trilha-b |
| [#115](#115) | OPEN | [Proposta] Publicação agendada do cardápio e aviso a clientes com opt-in (RF-313) | enhancement, onda-2, proposta, trilha-d |
| [#116](#116) | OPEN | [Proposta] Calendário de encomendas, capacidade total e bloqueio de datas (RF-315) | enhancement, onda-3, proposta, trilha-b |
| [#117](#117) | OPEN | [Proposta] Lote e validade de produtos prontos com FEFO (RF-807) | enhancement, onda-1, proposta, trilha-c |
| [#118](#118) | OPEN | [Proposta] Pacotes pré-pagos com saldo de unidades (RF-414) | enhancement, onda-1, proposta, trilha-c |
| [#119](#119) | OPEN | [Proposta] Rascunho de pedido a partir de conversa colada do WhatsApp (RF-1105) | enhancement, ia, onda-4, proposta, trilha-e |
| [#120](#120) | OPEN | [Proposta] Catálogo e kit de divulgação para redes sociais (RF-317) | enhancement, onda-3, proposta, trilha-d |
| [#121](#121) | OPEN | [Épico] Propostas novas: ordem de implementação e trilhas em paralelo | entrega, proposta |
| [#122](#122) | OPEN | [Proposta] Registrar na documentação os RFs das propostas do épico #121 | documentation, onda-0, proposta, trilha-0 |

## Issues

### #1 — S6 — Produção planejada e lista de compras (épico)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/1
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-01 08:27:15 UTC
- **Atualizada em:** 2026-12-01 16:13:35 UTC
- **Fechada em:** 2026-12-01 16:13:35 UTC

#### Descrição

## Objetivo
Entregar a S6 (RF-501–504 e RF-508): cardápio → pedido → necessidade planejada de produção → lista de compras.

## Fonte de verdade
- docs/produto-saas.md: seções 5.6, 8.4, 9, 10.11, 11, 21 e 22.5.1.
- docs/decisoes/0014-s6-producao-lista-compras.md: D48–D50. Esta ADR e ajustes do plano estão no workspace local; publicar antes de iniciar em outra sessão.
- AGENTS.md e .wolf/OPENWOLF.md.

## Issues e ordem
- [ ] #2 Domínio puro e explosão (primeira).
- [ ] #3 Serviços/APIs de produção (depende de #2).
- [ ] #4 Schema/migration de compras (depende do contrato de #2; pode seguir em paralelo com #3).
- [ ] #5 Serviço/API de listas (depende de #2 e #4).
- [ ] #6 Hoje e produção (depende de #3; ação de lista depende de #5).
- [ ] #7 Interface da lista (depende de #5 e navegação de #6).
- [ ] #8 Texto/PDF (depende de #5 e #7).
- [ ] #9 Validação integrada e documentação (última).

## Aceite geral
- [ ] RF-501–504 e RF-508 completos, sem antecipar RF-505/507 ou funcionalidades F2.
- [ ] Cálculos decimais, snapshots, isolamento e permissões testados.
- [ ] Dono/Gerente veem custos; Cozinha recebe apenas quantidades; Atendente/Entregador sem acesso, inclusive exportações.
- [ ] E2E desktop e mobile: pedido → confirmação → Hoje → produção → lista → comprado → compartilhar.
- [ ] lint, typecheck, test, build e Astryx Doctor verdes; rastreabilidade atualizada.
- [ ] Fechar apenas após todas as filhas.

#### Comentários (1)

**Alorencatto** · 2026-12-01 16:13:34 UTC

Épico S6 concluído: filhas #2 a #9 fechadas. Entregue nas PRs [#34](https://github.com/Alorencatto/pratio/pull/34), [#35](https://github.com/Alorencatto/pratio/pull/35) e [#61](https://github.com/Alorencatto/pratio/pull/61).

---

### #2 — S6.1 — Domínio puro de produção e explosão de insumos (RF-502/503)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/2
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-01 08:28:18 UTC
- **Atualizada em:** 2026-12-01 16:13:07 UTC
- **Fechada em:** 2026-12-01 16:13:07 UTC

#### Descrição

## Objetivo
Implementar funções puras em lib/domain/ para necessidade planejada por produto e insumo, sem banco nem HTTP. Parte do épico #1.

## Contrato
- Selecionar pedidos do período com status CONFIRMADO, EM_PRODUCAO e PRONTO; PENDENTE só com opção explícita; CANCELADO nunca. Deduplicar pelo ID do pedido, mantendo pedidos distintos de conteúdo igual.
- Agregar PedidoItem por produto e data. Não confundir necessidade planejada com quantidade efetivamente produzida (RF-505, F2).
- Explodir ProdutoItem direto, ReceitaItem e sub-receita de um nível; somar insumo compartilhado.
- D48/D30: ProdutoItem de insumo já é quantidade bruta. ReceitaItem aplica FC somente se quantidadeEhBruta=false; a sub-receita segue a mesma regra. Nunca aplicar FC duas vezes.
- Considerar rendimento útil, perda, conversão de unidade e embalagem segundo seções 10.1–10.4 e 10.11. Decimal, sem float nos cálculos.

## Aceite e testes
- [ ] Funções com entradas/saídas tipadas, sem dependência de Prisma.
- [ ] Casos: insumo direto, receita, sub-receita, FC bruto/líquido, insumo compartilhado, rendimento/perda, unidades, status, datas, IDs duplicados e pedidos distintos.
- [ ] Caso fixo da ADR 0014: 200 g diretos + 100 g líquidos com FC 1,2 = 320 g; se receita informa 100 g brutos = 300 g, para rendimento unitário.
- [ ] Bordas e precisão Decimal testadas; erros em português.
- [ ] Não implementar estoque ou baixa automática.

## Referências
docs/produto-saas.md §§5.6, 9, 10.1–10.4, 10.11, 22.5.1; docs/decisoes/0014-s6-producao-lista-compras.md. Dependência: nenhuma.

#### Comentários (1)

**Alorencatto** · 2026-12-01 16:13:05 UTC

Implementado na S6 (PRs [#34](https://github.com/Alorencatto/pratio/pull/34), [#35](https://github.com/Alorencatto/pratio/pull/35) e [#61](https://github.com/Alorencatto/pratio/pull/61)). Validado localmente em 01/12/2026: lint, typecheck, testes unitários (656), integração e isolamento (93), build e Astryx Doctor sem falhas; E2E de produção (desktop e mobile) passando.

---

### #3 — S6.2 — Serviços e APIs de produção por período (RF-502/503)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/3
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-01 08:28:21 UTC
- **Atualizada em:** 2026-12-01 16:13:11 UTC
- **Fechada em:** 2026-12-01 16:13:11 UTC

#### Descrição

## Objetivo
Expor necessidades planejadas usando o domínio da #2. Parte do épico #1.

## Endpoints
- GET /api/v1/producao?de=YYYY-MM-DD&ate=YYYY-MM-DD
- GET /api/v1/producao/necessidades?de=YYYY-MM-DD&ate=YYYY-MM-DD
- Parâmetro explícito para incluir PENDENTE; padrão sem pendentes.

## Implementação
- Criar schema Zod compartilhado para período/inclusão de pendentes; rejeitar intervalo inválido e datas fora de formato.
- Ler tenantId exclusivamente da sessão e consultar via prismaDoTenant; usar data de calendário @db.Date e fuso do tenant, sem new Date("YYYY-MM-DD").
- Serviço monta dados de produtos/receitas/insumos para funções puras e não duplica pedido por joins.
- Aplicar permissão D50: Dono/Gerente podem receber custos; Cozinha recebe apenas campos operacionais; Atendente/Entregador recebem 403. Como o MVP só tem Dono, testes de papéis devem proteger o contrato futuro.
- Resposta deve ter critérios/ período explícitos e não expor preço/custo/margem para Cozinha.
- Não persistir ordem, qtde produzida ou baixa de estoque.

## Aceite
- [ ] Rotas com formato de erro { error, code, details } e mensagens em português.
- [ ] Testes de isolamento A/B, papel, período/status e ausência de campos financeiros.
- [ ] Testar limites do intervalo e cancelados/pendentes.
- [ ] Rastreabilidade RF-502/503 atualizada.

Dependência: #2. Fonte: plano §22.5.1 S6.2, D50/ADR 0014.

#### Comentários (1)

**Alorencatto** · 2026-12-01 16:13:10 UTC

Implementado na S6 (PRs [#34](https://github.com/Alorencatto/pratio/pull/34), [#35](https://github.com/Alorencatto/pratio/pull/35) e [#61](https://github.com/Alorencatto/pratio/pull/61)). Validado localmente em 01/12/2026: lint, typecheck, testes unitários (656), integração e isolamento (93), build e Astryx Doctor sem falhas; E2E de produção (desktop e mobile) passando.

---

### #4 — S6.3 — Schema e migration do snapshot de lista de compras (RF-504)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/4
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-01 08:28:23 UTC
- **Atualizada em:** 2026-12-01 16:13:15 UTC
- **Fechada em:** 2026-12-01 16:13:14 UTC

#### Descrição

## Objetivo
Preparar persistência versionável da lista de compras. Parte do épico #1.

## Modelo
Conferir o schema Prisma real e a seção 9 do plano; implementar ListaCompras e ListaComprasItem com tenantId, período @db.Date, status, custos em centavos, incluirPendentes e pedidosSnapshot (IDs/quantidades considerados). No item: insumoId, unidade, qtdeNecessaria bruta, qtdeComprar, embalagemQtdeSnapshot, embalagemPrecoCentavosSnapshot, embalagensComprar, custoEstimadoCentavos e comprado. Preservar qtdeEmEstoque=0 na S6; estoque real é F2.

## Invariantes
- Múltiplas versões para mesmo tenant/período; nenhum unique que impeça nova versão.
- Chaves e relações de tenant corretas; índices para período/tenant; itens de outra lista/tenant nunca podem ser vinculados.
- Snapshots não são recálculos em leitura. Atualizar comprado não modifica quantidades ou custos.
- Fazer migration explícita e revisar SQL; não deixar prisma migrate dev criar mudanças imprevistas.
- Preservar dados existentes, sem drop/alteração destrutiva.

## Aceite
- [ ] Prisma Client gerado e migration aplicada no banco de teste.
- [ ] Testes de persistência de duas versões e isolamento A/B.
- [ ] D49 e ADR 0014 refletidas no modelo.
- [ ] Documentar qualquer divergência do modelo antes de codar.

Dependência: #2 para contrato das quantidades. Fonte: plano §§9, 10.11, 22.5.1 S6.3.

#### Comentários (1)

**Alorencatto** · 2026-12-01 16:13:13 UTC

Implementado na S6 (PRs [#34](https://github.com/Alorencatto/pratio/pull/34), [#35](https://github.com/Alorencatto/pratio/pull/35) e [#61](https://github.com/Alorencatto/pratio/pull/61)). Validado localmente em 01/12/2026: lint, typecheck, testes unitários (656), integração e isolamento (93), build e Astryx Doctor sem falhas; E2E de produção (desktop e mobile) passando.

---

### #5 — S6.4 — Gerar, consultar e marcar lista de compras (RF-504)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/5
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-01 08:28:25 UTC
- **Atualizada em:** 2026-12-01 16:13:18 UTC
- **Fechada em:** 2026-12-01 16:13:18 UTC

#### Descrição

## Objetivo
Implementar serviço e API da lista snapshot, sobre #2 e #4. Parte do épico #1.

## Fluxo
1. Escolher período e inclusão explícita de pendentes.
2. Calcular necessidades brutas e agrupar por insumo.
3. Na S6, qtdeComprar=qtdeNecessaria (saldo de estoque zero).
4. embalagensComprar=ceil(qtdeComprar/embalagemQtde), custo=embalagensComprar×preço atual da embalagem; dinheiro inteiro em centavos.
5. Criar lista e itens em transação, congelando pedidos/status/quantidades e dados de embalagem/custo.
6. Para mesmo período, ação normal abre versão mais recente; ação explícita “Gerar nova lista” cria outra. Versões anteriores e marcações permanecem.
7. Marcar comprado altera somente comprado, com autorização e tenant.

## API
POST /api/v1/listas-compras; GET /api/v1/listas-compras/[id]; PUT /api/v1/listas-compras/[id]. Definir no schema a operação explícita de nova versão e a atualização limitada de comprado. Respostas projetadas por papel: custos só Dono/Gerente; Cozinha sem campos financeiros; demais 403. Não confiar em UI para isso.

## Aceite
- [ ] Snapshot idêntico após mudança de receita, preço, embalagem ou pedido.
- [ ] Duas versões no mesmo período; reabrir não cria terceira.
- [ ] Testar arredondamento, embalagem zero/inválida, item compartilhado, transação, idempotência prática e isolamento A/B.
- [ ] Testar projeção financeira em GET/POST/PUT.
- [ ] Sem fornecedor completo, compra registrada ou estoque F2.

Fonte: RF-504, D49/D50, ADR 0014, plano §22.5.1 S6.3.

#### Comentários (1)

**Alorencatto** · 2026-12-01 16:13:17 UTC

Implementado na S6 (PRs [#34](https://github.com/Alorencatto/pratio/pull/34), [#35](https://github.com/Alorencatto/pratio/pull/35) e [#61](https://github.com/Alorencatto/pratio/pull/61)). Validado localmente em 01/12/2026: lint, typecheck, testes unitários (656), integração e isolamento (93), build e Astryx Doctor sem falhas; E2E de produção (desktop e mobile) passando.

---

### #6 — S6.5 — Tela Hoje e visão de produção (RF-501/502/503)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/6
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-01 08:28:28 UTC
- **Atualizada em:** 2026-12-01 16:13:23 UTC
- **Fechada em:** 2026-12-01 16:13:23 UTC

#### Descrição

## Objetivo
Entregar a operação diária no celular e no desktop sobre APIs #3. Parte do épico #1.

## Hoje
- Seletor de data no fuso do tenant; pedidos por status; produtos e necessidade planejada a produzir; entregas/retiradas; pagamentos recebidos, pendentes e parciais; pendências operacionais.
- Critérios visíveis para totais financeiros; não somar pagamento parcial duas vezes. Sem custo para Cozinha.
- Ações rápidas: Novo pedido, Ver produção, Gerar lista e Compartilhar cardápio.
- Hierarquia mobile: produzir → comprar → pedidos que exigem ação → entregas/pagamentos. Não virar dashboard analítico RF-901.

## Produção
- /producao por período, totais por produto e necessidades por categoria; pendentes opcionais claramente marcados.
- Textos devem dizer “necessidade planejada”, não “produzido”. Não incluir checkbox de produzido (RF-505 F2).
- Desktop com linhas/tabela; mobile sem tabela horizontal. Estados loading/vazio/erro e alvos ≥44 px.

## Astryx e validação
- Rodar pnpm exec astryx build para telas novas; scaffold com template; ler props dos componentes; manter frame. Usar tokens, sem CSS ad hoc.
- [ ] Teste E2E de hoje/produção em mobile e desktop.
- [ ] Permissões e ausência de custo em UI/response para Cozinha.
- [ ] Screenshots claro/escuro; Astryx Doctor sem falhas.

Dependências: #3 e, para ação Gerar lista, #5. Fonte: RF-501–503, plano §22.5.1 S6.4–S6.5.

#### Comentários (1)

**Alorencatto** · 2026-12-01 16:13:21 UTC

Implementado na S6 (PRs [#34](https://github.com/Alorencatto/pratio/pull/34), [#35](https://github.com/Alorencatto/pratio/pull/35) e [#61](https://github.com/Alorencatto/pratio/pull/61)). Validado localmente em 01/12/2026: lint, typecheck, testes unitários (656), integração e isolamento (93), build e Astryx Doctor sem falhas; E2E de produção (desktop e mobile) passando.

---

### #7 — S6.6 — Interface de lista e marcação de comprado (RF-504)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/7
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-01 08:28:31 UTC
- **Atualizada em:** 2026-12-01 16:13:25 UTC
- **Fechada em:** 2026-12-01 16:13:25 UTC

#### Descrição

## Objetivo
Tornar a lista snapshot executável pela cozinha. Parte do épico #1.

## Interface
- /listas-compras/[id] com período, versão/data de geração, critérios de inclusão de pendentes, itens agrupados por categoria e fornecedor padrão quando existir.
- Exibir quantidade bruta necessária, unidade, embalagens a comprar, tamanho da embalagem, comprado/pendente; custo por item e total só para Dono/Gerente.
- Ação “Gerar nova lista” explícita e separada de abrir versão mais recente; avisar que a versão anterior é preservada.
- Marcação otimista de comprado com reversão e mensagem se PUT falhar. Nunca alterar snapshot.
- Desktop em linhas/tabela; celular em lista sem rolagem horizontal. Loading/vazio/erro, alvos ≥44 px.

## Aceite
- [ ] Fluxo abrir → marcar → recarregar persiste.
- [ ] Nova versão não apaga marcações da antiga.
- [ ] Cozinha não recebe dados de custo da API, nem os vê na tela.
- [ ] E2E mobile/desktop incluindo falha da API e reversão otimista.
- [ ] Astryx build/template/props/doctor conforme AGENTS.md.

Dependências: #5 e #6 para navegação Hoje. Fonte: RF-504, D49/D50, plano §22.5.1 S6.5.

#### Comentários (1)

**Alorencatto** · 2026-12-01 16:13:24 UTC

Implementado na S6 (PRs [#34](https://github.com/Alorencatto/pratio/pull/34), [#35](https://github.com/Alorencatto/pratio/pull/35) e [#61](https://github.com/Alorencatto/pratio/pull/61)). Validado localmente em 01/12/2026: lint, typecheck, testes unitários (656), integração e isolamento (93), build e Astryx Doctor sem falhas; E2E de produção (desktop e mobile) passando.

---

### #8 — S6.7 — Compartilhar lista por texto e PDF monocromático (RF-508)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/8
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-01 08:28:34 UTC
- **Atualizada em:** 2026-12-01 16:13:28 UTC
- **Fechada em:** 2026-12-01 16:13:28 UTC

#### Descrição

## Objetivo
Entregar compartilhamento assistido e impressão da lista da #5/#7. Parte do épico #1.

## Saídas
- Texto pronto para copiar/WhatsApp, sem envio automático.
- PDF monocromático, legível em impressora comum, seguindo padrão do recibo existente.
- Período, insumo, quantidade necessária, embalagens, estado comprado/pendente. Custo estimado por item e total somente para Dono/Gerente.
- A fonte é sempre o snapshot persistido, nunca recálculo da receita/preço atual.
- Nenhum endpoint público nem link sem autenticação para dados da lista.

## Aceite
- [ ] D50 aplicada no servidor antes de gerar texto/PDF; Cozinha não recebe bytes nem texto contendo custo.
- [ ] Isolamento A/B e autorização por papel nas exportações.
- [ ] PDF com assinatura %PDF e texto legível sem cor; teste de conteúdo e operação em mobile/desktop.
- [ ] Tratamento de lista inexistente e erro em português.
- [ ] Sem chatbot, disparo automático ou gateway.

Dependências: #5 e #7. Fonte: RF-508, plano §22.5.1 S6.6, ADR 0014.

#### Comentários (1)

**Alorencatto** · 2026-12-01 16:13:27 UTC

Implementado na S6 (PRs [#34](https://github.com/Alorencatto/pratio/pull/34), [#35](https://github.com/Alorencatto/pratio/pull/35) e [#61](https://github.com/Alorencatto/pratio/pull/61)). Validado localmente em 01/12/2026: lint, typecheck, testes unitários (656), integração e isolamento (93), build e Astryx Doctor sem falhas; E2E de produção (desktop e mobile) passando.

---

### #9 — S6.8 — Validação integrada, rastreabilidade e gate de conclusão

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/9
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-01 08:28:37 UTC
- **Atualizada em:** 2026-12-01 16:13:32 UTC
- **Fechada em:** 2026-12-01 16:13:32 UTC

#### Descrição

## Objetivo
Validar a S6 completa e fechar o épico #1 apenas com evidência. Abrange RF-501–504/508 e depende de #2–#8.

## Matriz obrigatória
- Cálculos: direto, receita, sub-receita, FC bruto/líquido, rendimento, agregação e Decimal.
- API: datas/períodos, status e pendentes opcionais, duas versões da lista, snapshot após alteração de pedido/receita/preço, comprado persistente.
- Segurança: dois tenants em leitura e escrita; Dono/Gerente, Cozinha, Atendente, Entregador; nenhum custo em API/texto/PDF de Cozinha.
- E2E desktop e mobile: pedido → confirmar → Hoje → produção → gerar lista → marcar comprado → compartilhar.
- UX: carregando, vazio, erro, reversão de marcação otimista; telas 320–430 px e desktop, claro/escuro.
- Rodar pnpm lint, pnpm typecheck, pnpm test, pnpm build e pnpm exec astryx doctor --built .; registrar resultados reais.
- Atualizar docs/rastreabilidade.md (RF-501–504/508) e STATUS; ADR para divergência. Não declarar S6 concluída com falhas pendentes.

## Observação
docs/decisoes/0014-s6-producao-lista-compras.md e alterações correspondentes do plano estão locais nesta sessão; garantir que entrem na branch usada pelo agente antes de executar issues.

Dependências: #2–#8. Fonte: plano §§22.5.1 S6.7 e 22.6.

#### Comentários (1)

**Alorencatto** · 2026-12-01 16:13:31 UTC

Gate da S6 verificado. Validado localmente em 01/12/2026: lint, typecheck, testes unitários (656), integração e isolamento (93), build e Astryx Doctor sem falhas; E2E de produção (desktop e mobile) passando. Rastreabilidade RF-501 a RF-504 e RF-508 atualizada. Observação: a suíte E2E completa tem 3 falhas fora do escopo da S6 (teste de duplicação de pedido da S4, com data fixa, e o E2E da S7, com PUT parcial no negócio), que seguem abertas.

---

### #10 — S7 — Clientes completos e agenda de entregas (épico)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/10
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-01 08:33:35 UTC
- **Atualizada em:** 2026-12-01 16:19:50 UTC
- **Fechada em:** 2026-12-01 16:19:49 UTC

#### Descrição

## Objetivo
Concluir a fatia S7 da seção 22.5: cadastro completo de clientes, consentimento e entregas. Depende da S6 (#1). Escopo RF-701, RF-702, RF-703, RF-601 e RF-603.

## Referências
- `docs/produto-saas.md`: seções 5.7, 5.8, 9 (`Cliente`, `ClienteEndereco`, `Entrega`), 10, 11, 16, 21 e 22.5.
- `docs/rastreabilidade.md` deve ser atualizado em cada PR.
- S4 já entregou cliente mínimo (nome e telefone); preservar dados e fluxo existentes.

## Entrega
- API, serviço, UI e testes de cliente completo e endereço.
- Histórico/total gasto; consentimentos LGPD e marketing.
- Taxa fixa e agenda do dia por janela e bairro, sem antecipar zonas/rotas F2.
- Testes de isolamento entre tenants e E2E mobile/desktop.

## Critério de conclusão
Todas as issues filhas fechadas, lint/typecheck/test/build/Astryx Doctor verdes, rastreabilidade atualizada e fluxo pedido → cliente → entrega demonstrado. A S7.1 só pode começar após cliente e endereço consolidados.

#### Comentários (2)

**Alorencatto** · 2026-12-01 08:37:04 UTC

## Execução vinculada
- [ ] #15 Modelo, serviço e API de clientes
- [ ] #16 Telas e histórico
- [ ] #17 Consentimento LGPD
- [ ] #18 Taxa e agenda de entregas
- [ ] #19 Fechamento integrado

Após S7, #20 é proposta F2 com gate próprio. Complementos após S6: #13 (Pix QR) e #14 (sinal/saldo), ambos RFs provisórios.

**Alorencatto** · 2026-12-01 16:19:48 UTC

Épico S7 concluído: filhas #15 a #19 fechadas. Entregue na PR [#62](https://github.com/Alorencatto/pratio/pull/62). Por decisão do dono do produto em 01/12/2026, o E2E deixa de ser requisito de entrega desta funcionalidade (o teste tests/e2e/clientes-entregas.spec.ts fica fora do gate). A S7.1 adicional (#20, assinatura semanal) segue como proposta de F2 e não faz parte desta entrega.

---

### #11 — S8 — Planos, cobrança SaaS e limites (épico; Fase 1b)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/11
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-01 08:33:37 UTC
- **Atualizada em:** 2026-12-02 20:57:31 UTC
- **Fechada em:** 2026-12-02 20:57:31 UTC

#### Descrição

## Objetivo
Implementar RF-006, RF-007 e completar RF-010 apenas após o gate do piloto fechado da Fase 1a (seção 14). Não iniciar alterações comerciais de preço, seed ou limites antes da validação de mercado e decisão D3/D4.

## Dependências
S6 #1, S7 e essencial da S9 para o piloto; 5–10 produtores por duas semanas usando cardápio → pedido → produção → compras sem ajuda. Registrar evidência do gate na issue específica.

## Escopo
PlanoSaas, AssinaturaSaas e EventoWebhook; trial de 14 dias; gateway recorrente e webhook seguro/idempotente; limites e avisos; tela de plano; cadastro público quando cobrança pronta; backoffice operacional.

## Referências
`docs/produto-saas.md` seções 5.1, 9, 10.13, 11, 13, 14, 16.4, 19 e 22.5. Não anunciar Pro como completo antes de assinatura semanal, nutrição e etiquetas (22.5.2). Preços são hipóteses.

## Conclusão
Gate do piloto documentado, decisões aprovadas em ADR/seção 19, todas as filhas fechadas, gateway homologado em sandbox, cenários de trial/inadimplência/limites testados, nenhum dado apagado por falta de pagamento, rastreabilidade atualizada.

#### Comentários (2)

**Alorencatto** · 2026-12-01 08:37:07 UTC

## Execução vinculada
- [ ] #21 Gate do piloto e validação comercial
- [ ] #22 Modelo, planos e trial
- [ ] #23 Gateway e webhook
- [ ] #24 Limites
- [ ] #25 Backoffice de assinatura
- [ ] #26 Cadastro público e E2E

#21 bloqueia #22–#26. O piloto depende do essencial de S9 (#27–#31).

**Alorencatto** · 2026-12-02 20:57:14 UTC

Consolidada em #97 ([Entrega] Planos e cobrança SaaS). O escopo, os critérios de aceite e os comentários desta issue foram preservados na issue grande.

---

### #12 — S9 — Endurecimento, piloto e lançamento (épico)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/12
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-01 08:33:41 UTC
- **Atualizada em:** 2026-12-02 20:59:11 UTC
- **Fechada em:** 2026-12-02 20:59:11 UTC

#### Descrição

## Objetivo
Executar S9 das seções 6, 14, 16 e 22.5 em duas ondas: essencial para piloto fechado (Fase 1a), restante antes do lançamento público (Fase 1b).

## Escopo
Segurança e isolamento, observabilidade/health, backups e restauração, privacidade/LGPD, performance/acessibilidade, E2E mobile e desktop, operação do piloto e checklist de lançamento. A proposta de PWA (S9a) tem gate de aprovação próprio; push/offline de dados permanecem F3.

## Referências
`docs/produto-saas.md` seções 6, 14, 16, 21, 22.5.2 e 22.7. Em cada PR: RF ou seção NFR aplicável, testes, `docs/rastreabilidade.md`.

## Critérios de saída
Fase 1a: 5–10 produtores usando por duas semanas o fluxo completo sem ajuda. Fase 1b: 10 ativos por duas semanas, ≥60% com primeiro pedido em até 7 dias, ≥3 pagantes. Registrar números, período e fonte antes de declarar lançamento concluído.

#### Comentários (2)

**Alorencatto** · 2026-12-01 08:37:09 UTC

## Execução vinculada
- [ ] #27 Backoffice mínimo do piloto (Fase 1a)
- [ ] #28 Segurança e isolamento (Fase 1a)
- [ ] #29 Observabilidade e backups (Fase 1a)
- [ ] #30 Privacidade e termos
- [ ] #31 E2E, performance e acessibilidade
- [ ] #32 Piloto e lançamento

#33 PWA é proposta F3 antecipada, fora da conclusão obrigatória sem aprovação.

**Alorencatto** · 2026-12-02 20:58:33 UTC

Consolidada em #104 ([Entrega] Piloto, segurança e lançamento). O escopo, os critérios de aceite e os comentários desta issue foram preservados na issue grande.

---

### #13 — S5.1 — Proposta de Pix estático com QR e copia e cola (RF-311 provisório)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/13
- **Autor:** Alorencatto
- **Labels:** enhancement, status: pr em revisão
- **Assignees:** —
- **Criada em:** 2026-12-01 08:34:26 UTC
- **Atualizada em:** 2026-12-02 09:36:49 UTC
- **Fechada em:** 2026-12-01 17:48:08 UTC

#### Descrição

## Escopo e gate
Complemento após S6 (#1), seção 22.5.2. RF-311 ainda é provisório: registrar na seção 5, formalizar decisão/ADR e confirmar aderência ao padrão Pix vigente antes de implementar. Não confundir com RF-306 (Pix dinâmico F2).

## Tarefas
- Criar função pura para BR Code estático com chave validada, nome/cidade do recebedor, valor exato do saldo em centavos e txid estável válido.
- Salvar configuração do recebedor com validação; não registrar chave/segredo em logs.
- Mostrar QR e copia e cola na confirmação e no acompanhamento, com ação “Copiar código Pix”.
- Manter confirmação manual; gerar QR jamais altera `statusPagamento` nem status operacional.

## Aceite
Payload e CRC válidos em casos conhecidos; testes de chave, centavos, txid, saldo parcial/quitado, tenant e visibilidade pública; E2E mobile. Cliente paga sem digitar chave ou valor e produtor concilia manualmente.

## Instruções para implementação
Fonte de verdade: `docs/produto-saas.md`. Antes de codar, ler seções 22, 21, 8–9 e 10; localizar o RF na seção 5, API na 11. Usar `prismaDoTenant(tenantId)` com tenant da sessão; Zod na entrada; Astryx conforme CLI; datas civis como `ISODateString`/`@db.Date`, valores em centavos. Atualizar `docs/rastreabilidade.md` e citar RF no PR e testes. Não antecipar F2/F3 sem aprovação.

#### Comentários (1)

**Alorencatto** · 2026-12-01 17:48:07 UTC

Implementado na PR [#63](https://github.com/Alorencatto/pratio/pull/63) (RF-311, ADR 0018): BR Code estático com saldo exato do pedido, txid PED + número, chave validada (CPF, CNPJ numérico e alfanumérico, e-mail, telefone e aleatória), recebedor configurável (nome e cidade), QR e botão "Copiar código Pix" no acompanhamento do pedido. Gerar o código não altera status nem pagamento. Validação em 01/12/2026: lint, typecheck, build e Astryx Doctor sem falhas; 685 testes unitários (inclui o exemplo oficial do BCB com CRC 1D3D) e 102 de integração e isolamento passando; E2E da vitrine passando em desktop e mobile. Fora do escopo: sinal e saldo (#14) e Pix dinâmico (RF-306, F2). Falta a leitura do QR em app de banco, que fica com o dono do produto.

---

### #14 — S5.2 — Sinal e saldo para encomendas (RF-413)

- **Estado:** OPEN
- **URL:** https://github.com/Alorencatto/pratio/issues/14
- **Autor:** Alorencatto
- **Labels:** enhancement, status: pr em rascunho
- **Assignees:** —
- **Criada em:** 2026-12-01 08:34:29 UTC
- **Atualizada em:** 2026-12-02 09:36:51 UTC

#### Descrição

## Escopo e gate
Complemento ao RF-404, seção 22.5.2. Antes do código, cadastrar RF-413 na seção 5 e ADR da regra. Depende do pedido/pagamento S4 e idealmente do Pix QR S5.1.

## Tarefas
- Percentual padrão no negócio e override por cardápio; 0% = sem sinal.
- Snapshot no pedido de percentual e valor do sinal; regra de arredondamento em centavos documentada.
- Saldo restante derivado dos pagamentos confirmados; respeitar estornos.
- Mostrar política/valores em configuração, editor de cardápio, checkout, confirmação, acompanhamento, recibo e detalhe interno.
- Pedido nasce `PENDENTE`; sinal manual gera financeiro `PARCIAL` sem confirmar pedido operacional automaticamente.

## Aceite
Testes de 0%, override, arredondamento, parcial, quitação, estorno e independência dos estados; isolamento de tenant; E2E encomenda com sinal e saldo. Nenhuma alteração silenciosa da máquina de estados.

## Instruções para implementação
Fonte de verdade: `docs/produto-saas.md`. Antes de codar, ler seções 22, 21, 8–9 e 10; localizar o RF na seção 5, API na 11. Usar `prismaDoTenant(tenantId)` com tenant da sessão; Zod na entrada; Astryx conforme CLI; datas civis como `ISODateString`/`@db.Date`, valores em centavos. Atualizar `docs/rastreabilidade.md` e citar RF no PR e testes. Não antecipar F2/F3 sem aprovação.

## Entrega e status
RF-413 implementado localmente e em revisão. Percentual padrão e ajuste por cardápio, snapshot do sinal, Pix por etapa com estornos e estados operacional e financeiro independentes. Checkout, acompanhamento, detalhe e recibo atualizados. E2E passou em desktop e mobile. Migração do sinal aplicada localmente. ADR 0021.

---

### #15 — S7.1 — Cliente completo e endereços: modelo, serviço e API (RF-701)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/15
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-01 08:34:33 UTC
- **Atualizada em:** 2026-12-01 16:13:38 UTC
- **Fechada em:** 2026-12-01 16:13:38 UTC

#### Descrição

Parent: #10. Depende de S4 cliente mínimo.

## Tarefas
- Conferir `Cliente`/`ClienteEndereco` da seção 9 com schema real; criar migration compatível sem perder clientes/pedidos existentes.
- Normalizar telefone E.164; unicidade por `(tenantId, telefone)`; campos nome, e-mail, documento, observações, origem, ativo e endereços.
- CRUD `GET/POST /v1/clientes`, `GET/PUT /v1/clientes/:id`; criar endpoints de endereços somente conforme convenção da seção 11 e ADR se houver divergência.
- Definir endereço padrão único por cliente, validar CEP/UF/campos e impedir referência cruzada entre tenants.
- Listagem filtrada e paginada por cursor; detalhe leve/completo conforme API. Preservar associação automática do checkout e pedidos manuais.

## Aceite
Migração preserva registros antigos; busca por nome/telefone; duplicata tratada com erro pt-BR; testes de leitura/escrita, endereço de outro cliente/tenant, atualização e inativação. Nenhuma query de negócio usa client bruto.

## Instruções para implementação
Fonte de verdade: `docs/produto-saas.md`. Antes de codar, ler seções 22, 21, 8–9 e 10; localizar o RF na seção 5, API na 11. Usar `prismaDoTenant(tenantId)` com tenant da sessão; Zod na entrada; Astryx conforme CLI; datas civis como `ISODateString`/`@db.Date`, valores em centavos. Atualizar `docs/rastreabilidade.md` e citar RF no PR e testes. Não antecipar F2/F3 sem aprovação.

#### Comentários (1)

**Alorencatto** · 2026-12-01 16:13:37 UTC

Implementado na S7 (PR [#62](https://github.com/Alorencatto/pratio/pull/62)). Testes unitários, de integração e de isolamento passando em 01/12/2026.

---

### #16 — S7.2 — Telas de clientes, endereços e histórico (RF-701/702)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/16
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-01 08:34:36 UTC
- **Atualizada em:** 2026-12-01 16:19:25 UTC
- **Fechada em:** 2026-12-01 16:19:25 UTC

#### Descrição

Parent: #10. Depende de S7.1.

## Tarefas
- Criar listagem Astryx `table-page` com busca, paginação, carregando/vazio/erro; detalhe `detail-page`.
- Formulário cliente e endereços (incluindo padrão); ligação ao pedido existente, sem duplicar cadastro.
- `GET /v1/clientes/:id/pedidos` com paginação por cursor; total gasto apurado em centavos de pedidos elegíveis, excluindo cancelados e sem misturar tenants (documentar regra exata).
- Mostrar histórico por data/status/canal/valor e resumo; não expor notas internas ao público.
- Verificar telas em mobile/desktop e estados claros/escuros.

## Aceite
Cliente criado pelo checkout aparece na lista; histórico e total conferem com pedidos do tenant; paginação estável, filtros corretos; teste de isolamento e E2E cliente → pedido → histórico. Astryx Doctor verde.

## Instruções para implementação
Fonte de verdade: `docs/produto-saas.md`. Antes de codar, ler seções 22, 21, 8–9 e 10; localizar o RF na seção 5, API na 11. Usar `prismaDoTenant(tenantId)` com tenant da sessão; Zod na entrada; Astryx conforme CLI; datas civis como `ISODateString`/`@db.Date`, valores em centavos. Atualizar `docs/rastreabilidade.md` e citar RF no PR e testes. Não antecipar F2/F3 sem aprovação.

#### Comentários (1)

**Alorencatto** · 2026-12-01 16:19:24 UTC

Implementado na S7 (PR [#62](https://github.com/Alorencatto/pratio/pull/62)): telas /clientes (lista, novo, detalhe), editor de endereços e histórico de pedidos com GET /api/v1/clientes/:id/pedidos. Revisão da entrega: código, migration, schemas, domínio e telas presentes; testes unitários e de integração da S7 passando; lint, typecheck, build e Astryx Doctor sem falhas. Por decisão do dono do produto em 01/12/2026, o E2E deixa de ser requisito de entrega desta funcionalidade (o teste tests/e2e/clientes-entregas.spec.ts fica fora do gate).

---

### #17 — S7.3 — Consentimento LGPD e opt-in de marketing (RF-703)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/17
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-01 08:34:39 UTC
- **Atualizada em:** 2026-12-01 16:13:41 UTC
- **Fechada em:** 2026-12-01 16:13:41 UTC

#### Descrição

Parent: #10. Depende de S7.1; seção 16.1.

## Tarefas
- Registrar `consentimentoLgpdEm` (instante UTC) no fluxo público e no cadastro interno conforme base legal/termos aprovados; opt-in de marketing separado, desmarcado por padrão.
- Exibir texto claro de finalidade, link para termos/política da plataforma e políticas do negócio; versionar ou guardar evidência suficiente da aceitação conforme decisão documentada.
- Permitir consultar/alterar opt-in no detalhe do cliente; restringir acesso por papel; evitar consentimento implícito em importações/cadastro manual.
- Minimizar dados nas respostas e logs; tratar ausência de consentimento legado sem inventar aceite retroativo.

## Aceite
Testes de opt-in falso por padrão, aceite explícito, revogação, cliente legado, isolamento e checkout público. Revisão dos textos LGPD e critérios de retenção antes de lançar; RF-009 exportação/exclusão de tenant permanece F2 salvo nova decisão.

## Instruções para implementação
Fonte de verdade: `docs/produto-saas.md`. Antes de codar, ler seções 22, 21, 8–9 e 10; localizar o RF na seção 5, API na 11. Usar `prismaDoTenant(tenantId)` com tenant da sessão; Zod na entrada; Astryx conforme CLI; datas civis como `ISODateString`/`@db.Date`, valores em centavos. Atualizar `docs/rastreabilidade.md` e citar RF no PR e testes. Não antecipar F2/F3 sem aprovação.

#### Comentários (1)

**Alorencatto** · 2026-12-01 16:13:40 UTC

Implementado na S7 (PR [#62](https://github.com/Alorencatto/pratio/pull/62)). Testes unitários, de integração e de isolamento passando em 01/12/2026.

---

### #18 — S7.4 — Taxa fixa e agenda de entregas (RF-601/603)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/18
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-01 08:34:42 UTC
- **Atualizada em:** 2026-12-01 16:19:28 UTC
- **Fechada em:** 2026-12-01 16:19:28 UTC

#### Descrição

Parent: #10. Depende de S7.1 e pedidos S4/S5.

## Tarefas
- Usar `Tenant.taxaEntregaPadraoCentavos` e configuração de entrega; revisar cálculo de total e snapshot da taxa no pedido sem recalcular pedidos históricos. Exibir taxa antes da confirmação no checkout e no pedido manual.
- `GET /v1/entregas?data=YYYY-MM-DD` com data civil no fuso do negócio; agrupar por janela e bairro; ordenar por janela/horário/endereço.
- Integrar endereço e contato do cliente, link de mapa quando cabível; tela operacional mobile para entregas do dia com carregando/vazio/erro.
- Respeitar status do pedido e cancelamentos; não incluir zonas por bairro, roteirização, papel Entregador ou comprovante (F2/F3).
- `PATCH /v1/entregas/:id` apenas para campos e transições já permitidos no documento, sem alterar máquina de estados por conta própria.

## Aceite
Testes de taxa 0 e positiva, total, snapshot, mudança posterior da configuração, data/fuso, pedido cancelado, retirada vs entrega e isolamento de tenant. E2E pedido com entrega → agenda do dia.

## Instruções para implementação
Fonte de verdade: `docs/produto-saas.md`. Antes de codar, ler seções 22, 21, 8–9 e 10; localizar o RF na seção 5, API na 11. Usar `prismaDoTenant(tenantId)` com tenant da sessão; Zod na entrada; Astryx conforme CLI; datas civis como `ISODateString`/`@db.Date`, valores em centavos. Atualizar `docs/rastreabilidade.md` e citar RF no PR e testes. Não antecipar F2/F3 sem aprovação.

#### Comentários (1)

**Alorencatto** · 2026-12-01 16:19:27 UTC

Implementado na S7 (PR [#62](https://github.com/Alorencatto/pratio/pull/62)): taxa fixa com snapshot no pedido e agenda do dia em /entregas com GET/PATCH /api/v1/entregas. Revisão da entrega: código, migration, schemas, domínio e telas presentes; testes unitários e de integração da S7 passando; lint, typecheck, build e Astryx Doctor sem falhas. Por decisão do dono do produto em 01/12/2026, o E2E deixa de ser requisito de entrega desta funcionalidade (o teste tests/e2e/clientes-entregas.spec.ts fica fora do gate).

---

### #19 — S7.5 — Fechamento integrado de clientes e entregas (RF-601/603/701–703)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/19
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-01 08:34:46 UTC
- **Atualizada em:** 2026-12-01 16:19:38 UTC
- **Fechada em:** 2026-12-01 16:19:38 UTC

#### Descrição

Parent: #10. Depende de S7.1–S7.4.

## Verificação
- E2E mobile/desktop: pedido público com endereço e consentimento → cliente → histórico → agenda de entrega; pedido manual com cliente existente.
- Cobrir duplicidade por telefone, edição de endereço padrão, taxa fixa, cancelamento e acesso entre tenants.
- Revisar autorização por papel, vazamento de dados pessoais/custos e captura de screenshots claro/escuro.
- Rodar lint, typecheck, testes relevantes, build e `pnpm exec astryx doctor --built <dir>`; atualizar `docs/rastreabilidade.md`.

## Aceite
Evidências e comandos no PR; nenhuma regressão no checkout S5 ou pedido S4; todos os RFs S7 rastreados.

## Instruções para implementação
Fonte de verdade: `docs/produto-saas.md`. Antes de codar, ler seções 22, 21, 8–9 e 10; localizar o RF na seção 5, API na 11. Usar `prismaDoTenant(tenantId)` com tenant da sessão; Zod na entrada; Astryx conforme CLI; datas civis como `ISODateString`/`@db.Date`, valores em centavos. Atualizar `docs/rastreabilidade.md` e citar RF no PR e testes. Não antecipar F2/F3 sem aprovação.

#### Comentários (1)

**Alorencatto** · 2026-12-01 16:19:35 UTC

Fechamento integrado da S7 concluído (PR [#62](https://github.com/Alorencatto/pratio/pull/62)); RF-601, RF-603 e RF-701 a RF-703 rastreados em docs/rastreabilidade.md. Revisão da entrega: código, migration, schemas, domínio e telas presentes; testes unitários e de integração da S7 passando; lint, typecheck, build e Astryx Doctor sem falhas. Por decisão do dono do produto em 01/12/2026, o E2E deixa de ser requisito de entrega desta funcionalidade (o teste tests/e2e/clientes-entregas.spec.ts fica fora do gate).

---

### #20 — S7.1 adicional — Proposta de assinatura semanal de cliente (RF-411; F2)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/20
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-01 08:34:49 UTC
- **Atualizada em:** 2026-12-02 20:58:11 UTC
- **Fechada em:** 2026-12-02 20:58:11 UTC

#### Descrição

## Gate obrigatório
RF-411 está F2. Esta issue é proposta de antecipação após S7 (#10), seção 22.5.2. Antes de implementar: aprovação do dono do produto, ADR e atualização da seção 14. Não iniciar por mera existência desta issue.

## Corte inicial
- Assinatura por cliente com itens, quantidades, dias da semana, retirada/entrega, início/fim opcional.
- Pausar, reativar e pular ocorrência; UI interna para produtor.
- Cron diário protegido por `CRON_SECRET`, idempotência `(assinaturaId, dataEntrega)`; pedido canal `ASSINATURA`, preços vigentes na geração.
- Aviso para produto inativo/indisponível; definir e registrar política para ocorrência antes de codar.
- Testes de job repetido, pausa, pulo, intervalo, fuso e isolamento.

## Fora do corte
Autoatendimento, cobrança recorrente do cliente, rota otimizada e Pix automático.

## Instruções para implementação
Fonte de verdade: `docs/produto-saas.md`. Antes de codar, ler seções 22, 21, 8–9 e 10; localizar o RF na seção 5, API na 11. Usar `prismaDoTenant(tenantId)` com tenant da sessão; Zod na entrada; Astryx conforme CLI; datas civis como `ISODateString`/`@db.Date`, valores em centavos. Atualizar `docs/rastreabilidade.md` e citar RF no PR e testes. Não antecipar F2/F3 sem aprovação.

#### Comentários (2)

**Alorencatto** · 2026-12-02 20:38:24 UTC

Referência: a etapa seguinte a este corte (cliente assina pela vitrine, pausa, troca e paga) está na #91, que depende desta issue e da #40.

**Alorencatto** · 2026-12-02 20:57:45 UTC

Consolidada em #98 ([Entrega] Pix automático e assinaturas do cliente). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #21 — S8.1 — Gate do piloto e validação comercial (RF-006/007/010)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/21
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-01 08:35:34 UTC
- **Atualizada em:** 2026-12-02 14:05:39 UTC
- **Fechada em:** 2026-12-02 14:05:39 UTC

#### Descrição

Parent: #11. Bloqueia toda implementação da Fase 1b.

## Tarefas
- Reunir evidência de 5–10 produtores usando por duas semanas seguidas cardápio → pedido → produção → lista sem ajuda (seção 14); registrar datas, participantes, uso e problemas, sem PII desnecessária.
- Entrevistar ≥5 doceiras e ≥5 marmiteiras; testar disposição real de pagar R$39,90 vs R$49, diferenciação dos planos e intenção de compra.
- Decidir preço de lançamento/coorte, regra anual (hipótese 10 mensalidades), Grátis e condição de venda do Pro; registrar D3 em ADR/seção 19 e atualizar seção 13.
- Aprovar gateway D4 antes da integração; documentar critérios e decisão do dono do produto.

## Aceite
Resumo verificável do piloto e entrevistas, decisão de preço/gateway registrada, divergências resolvidas. Sem gate aprovado, #11 permanece bloqueada para código comercial.

## Padrão do PR
Referenciar RF e seções aplicáveis de `docs/produto-saas.md`; atualizar `docs/rastreabilidade.md`; seguir tenant da sessão, Zod, Astryx, centavos e datas civis. Testar isolamento de tenant em qualquer endpoint novo.

#### Comentários (2)

**Alorencatto** · 2026-12-02 14:04:43 UTC

Decisão do dono do produto: considerar a validação comercial concluída fora do GitHub. Gateway aprovado: Asaas sandbox; Essencial: R$ 39,90/mês. Decisões registradas na ADR 0034 e seção 13 de docs/produto-saas.md. Referência operacional do piloto: ADR 0029. A issue não traz evidência numérica do piloto; não a inventamos.

**Alorencatto** · 2026-12-02 14:05:38 UTC

Encerrada por decisão explícita do dono do produto: considerar a validação comercial concluída fora do GitHub. Asaas sandbox e Essencial a R$39,90 aprovados; ADR 0034. A evidência numérica do piloto não foi anexada aqui.

---

### #22 — S8.2 — Modelo de planos, assinatura e trial de 14 dias (RF-006)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/22
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-01 08:35:37 UTC
- **Atualizada em:** 2026-12-02 20:57:33 UTC
- **Fechada em:** 2026-12-02 20:57:32 UTC

#### Descrição

Parent: #11. Depende de #21.

## Tarefas
- Revisar/migrar `PlanoSaas`, `AssinaturaSaas`, estados e seed segundo preço aprovado; nunca tratar hipótese como preço definitivo.
- Iniciar trial de 14 dias com recursos Pro no cadastro; ao expirar, cair para Grátis sem apagar dados; transições TRIAL/ATIVA/INADIMPLENTE/CANCELADA e CORTESIA do piloto.
- Serviços para consultar, trocar plano e cancelar (`GET /v1/assinatura`, `POST /trocar-plano`, `POST /cancelar`); regras de prorrata/cancelamento decididas com gateway e registradas.
- Criar tela de plano e estados de trial/pagamento em pt-BR; se Pro estiver incompleto, não vendê-lo como completo.

## Aceite
Testes com relógio controlado para 14 dias, fim do trial, mudança/cancelamento, preservação dos dados, tenant e autorização; UI mobile/desktop.

## Padrão do PR
Referenciar RF e seções aplicáveis de `docs/produto-saas.md`; atualizar `docs/rastreabilidade.md`; seguir tenant da sessão, Zod, Astryx, centavos e datas civis. Testar isolamento de tenant em qualquer endpoint novo.

#### Comentários (2)

**Alorencatto** · 2026-12-02 14:04:45 UTC

Implementação local na branch feat/rf-311-pix-estatico: trial de 14 dias, transição para Grátis, consulta, troca para Essencial a 3990 centavos e cancelamento, tela /assinatura; migration 20261202130000_cobranca_asaas_fase_1b aplicada no banco local. Testes em tests/integracao/assinatura-saas.test.ts. Pendente aceite/homologação sandbox e revisão da entrega em PR; issue permanece aberta.

**Alorencatto** · 2026-12-02 20:57:14 UTC

Consolidada em #97 ([Entrega] Planos e cobrança SaaS). O escopo, os critérios de aceite e os comentários desta issue foram preservados na issue grande.

---

### #23 — S8.3 — Cobrança recorrente e webhook seguro/idempotente (RF-006)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/23
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-01 08:35:40 UTC
- **Atualizada em:** 2026-12-02 20:57:33 UTC
- **Fechada em:** 2026-12-02 20:57:33 UTC

#### Descrição

Parent: #11. Depende de #21 e #22.

## Tarefas
- Integrar gateway escolhido por D4 via adapter; nunca armazenar cartão; chaves só em ambiente.
- Criar assinatura recorrente, consulta de cobrança e vínculo `gatewayClienteId`/`gatewayAssinaturaId`; conciliar estado local com gateway.
- Implementar `POST /api/webhooks/pagamentos` com verificação de token/assinatura, `EventoWebhook` único por `(provedor, eventoId)`, processamento transacional e reprocessamento seguro.
- Não aceitar status/tenant/valor do cliente como autoridade; mapear eventos conhecidos, registrar desconhecidos sem mutação perigosa; logs sem payload sensível.
- Inadimplência: aviso, carência aprovada e suspensão só da criação. Pix de pedidos do consumidor permanece manual.

## Aceite
Homologação sandbox: pagamento, repetição, evento fora de ordem, assinatura inválida, falha/retry, cancelamento e recuperação; testes de idempotência e isolamento.

## Padrão do PR
Referenciar RF e seções aplicáveis de `docs/produto-saas.md`; atualizar `docs/rastreabilidade.md`; seguir tenant da sessão, Zod, Astryx, centavos e datas civis. Testar isolamento de tenant em qualquer endpoint novo.

#### Comentários (2)

**Alorencatto** · 2026-12-02 14:04:46 UTC

Implementação local: adapter Asaas, vínculo de IDs, webhook com token e EventoWebhook idempotente, carência de três dias e cron; testes de integração com gateway simulado. Pendente homologação real no Asaas sandbox com URL pública, cenários fora de ordem/retry/recuperação e revisão em PR. Issue permanece aberta.

**Alorencatto** · 2026-12-02 20:57:14 UTC

Consolidada em #97 ([Entrega] Planos e cobrança SaaS). O escopo, os critérios de aceite e os comentários desta issue foram preservados na issue grande.

---

### #24 — S8.4 — Limites por plano, avisos e bloqueio de criação (RF-007)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/24
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-01 08:35:43 UTC
- **Atualizada em:** 2026-12-02 20:57:34 UTC
- **Fechada em:** 2026-12-02 20:57:34 UTC

#### Descrição

Parent: #11. Depende de #22 e #23; seção 10.13.

## Tarefas
- Contar pedidos no mês civil do negócio, produtos ativos e membros; limites do plano aprovados. Produtos/receitas já existentes nunca são apagados.
- Aviso ao atingir 80%; a 100% bloquear apenas criação correspondente. Leituras, histórico, acompanhamento público e exportação seguem acessíveis.
- Tenant suspenso: leitura permitida, criação bloqueada e vitrine com aviso claro de indisponibilidade.
- Validar limite no serviço/transaction, não apenas UI; tratar simultaneidade e virada de mês. Mostrar uso e limites na tela de plano.
- Receitas/calculadora no Grátis seguem decisão comercial aprovada, sem limite inventado.

## Aceite
Testes 79/80/99/100%, concorrência, virada de mês/fuso, downgrade com uso acima do limite, suspensão e isolamento. E2E bloqueio sem perda de leitura.

## Padrão do PR
Referenciar RF e seções aplicáveis de `docs/produto-saas.md`; atualizar `docs/rastreabilidade.md`; seguir tenant da sessão, Zod, Astryx, centavos e datas civis. Testar isolamento de tenant em qualquer endpoint novo.

#### Comentários (2)

**Alorencatto** · 2026-12-02 14:04:48 UTC

Implementação local: contadores e avisos do plano; bloqueio transacional de criação de pedidos, produtos ativos e convites; leitura preservada em suspensão. Testes de concorrência e fuso em tests/integracao/assinatura-saas.test.ts e lib/domain/uso-do-plano.test.ts. Pendente aceite completo de todos os casos descritos nesta issue e revisão em PR; permanece aberta.

**Alorencatto** · 2026-12-02 20:57:16 UTC

Consolidada em #97 ([Entrega] Planos e cobrança SaaS). O escopo, os critérios de aceite e os comentários desta issue foram preservados na issue grande.

---

### #25 — S8.5 — Backoffice de planos e operação de assinaturas (RF-010)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/25
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-01 08:35:46 UTC
- **Atualizada em:** 2026-12-02 20:57:36 UTC
- **Fechada em:** 2026-12-02 20:57:36 UTC

#### Descrição

Parent: #11. Complementa backoffice mínimo do piloto (#27).

## Tarefas
- Listar tenants, plano, status, datas de cobrança e métricas mínimas; filtros/paginação server side.
- Alterar cortesia, plano/status e registrar pagamento manual do piloto apenas com papel plataforma autorizado e trilha de auditoria.
- Suporte por impersonação explícita, temporária, com ator original, motivo, início/fim e logs; banner visual na sessão. Nenhum acesso indireto aos dados sem autorização.
- Disponibilizar diagnóstico/reprocessamento de webhook com controles administrativos; nunca editar payload original.
- UI Astryx para operação e estados de erro, sem expor segredos ou PII além do necessário.

## Aceite
Testes de acesso negado ao usuário comum, auditoria, término da impersonação, tenant isolado e duplicidade de evento; revisão de segurança.

## Padrão do PR
Referenciar RF e seções aplicáveis de `docs/produto-saas.md`; atualizar `docs/rastreabilidade.md`; seguir tenant da sessão, Zod, Astryx, centavos e datas civis. Testar isolamento de tenant em qualquer endpoint novo.

#### Comentários (2)

**Alorencatto** · 2026-12-02 14:04:49 UTC

Implementação local: listagem/filtros de negócios, operações auditadas de assinatura e pagamento manual, suporte temporário de leitura e APIs de diagnóstico/reprocessamento de webhooks. Pendente revisão de segurança, UI de operação completa e aceite dos cenários descritos; permanece aberta.

**Alorencatto** · 2026-12-02 20:57:17 UTC

Consolidada em #97 ([Entrega] Planos e cobrança SaaS). O escopo, os critérios de aceite e os comentários desta issue foram preservados na issue grande.

---

### #26 — S8.6 — Cadastro público e E2E da conversão para pagante (RF-001/006/007)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/26
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-01 08:35:49 UTC
- **Atualizada em:** 2026-12-02 20:57:37 UTC
- **Fechada em:** 2026-12-02 20:57:37 UTC

#### Descrição

Parent: #11. Depende de #22–#25.

## Tarefas
- Abrir cadastro self-service apenas após cobrança/limites prontos; preservar convites do piloto.
- Comunicar trial, plano, limites, valores aprovados e política de cancelamento sem prometer módulos F2 pendentes.
- E2E: cadastro → onboarding → primeiro pedido → trial → escolha de plano → pagamento sandbox → limite/renovação/cancelamento; mobile e desktop.
- Medir ativação (primeiro pedido até 7 dias), conversão e falha de pagamento com eventos por tenant sem dados sensíveis.
- Rodar lint, typecheck, testes, build e Astryx Doctor; atualizar rastreabilidade.

## Aceite
Fluxo repetível em sandbox, estado local consistente com gateway, mensagens pt-BR, sem regressão do checkout público. Lançamento somente após critérios #12.

## Padrão do PR
Referenciar RF e seções aplicáveis de `docs/produto-saas.md`; atualizar `docs/rastreabilidade.md`; seguir tenant da sessão, Zod, Astryx, centavos e datas civis. Testar isolamento de tenant em qualquer endpoint novo.

#### Comentários (2)

**Alorencatto** · 2026-12-02 14:04:51 UTC

Implementação local: cadastro self-service, texto de trial/Essencial a R$39,90 e contratação no painel. Pendente E2E completo de conversão com pagamento real no Asaas sandbox, métricas e gate de lançamento; permanece aberta.

**Alorencatto** · 2026-12-02 20:57:18 UTC

Consolidada em #97 ([Entrega] Planos e cobrança SaaS). O escopo, os critérios de aceite e os comentários desta issue foram preservados na issue grande.

---

### #27 — S9.1 — Backoffice mínimo e operação do piloto fechado (RF-010; Fase 1a)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/27
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-01 08:36:30 UTC
- **Atualizada em:** 2026-12-02 20:59:12 UTC
- **Fechada em:** 2026-12-02 20:59:12 UTC

#### Descrição

Parent: #12. Fazer antes do gate #21; não depende da cobrança S8.

## Tarefas
- Criar tenant por convite com `AssinaturaSaas.status = CORTESIA`; administrar status e convite com autorização exclusiva da plataforma.
- Permitir registro manual de cobrança Pix do piloto, com valor/data/ator/referência e auditoria, sem gateway.
- Impersonação de suporte explicitamente iniciada/encerrada, motivo obrigatório e trilha do ator original; banner visível, duração limitada.
- Listagem mínima de tenants/status/métricas sem dados pessoais desnecessários; documentar procedimento de suporte.

## Aceite
Usuário comum não alcança backoffice; logs de impersonação e pagamento imutáveis/consultáveis; tenant A não acessa B; piloto pode ser operado sem edição direta do banco. Testar fluxo convite → cortesia → acesso.

## Padrão
Fonte: `docs/produto-saas.md` seções 6, 14, 16 e 22. Testes e evidências no PR; atualizar `docs/rastreabilidade.md` para RFs tocados. Não incluir F2/F3 sem aprovação formal.

#### Comentários (2)

**Alorencatto** · 2026-12-02 14:05:09 UTC

Implementado localmente: convite de negócio em CORTESIA, Pix manual auditado, listagem/status, suporte temporário de leitura com banner e trilha (ADR 0029; tests/integracao/piloto.test.ts). Falta revisão/publicação em PR e aceite operacional; issue aberta.

**Alorencatto** · 2026-12-02 20:58:34 UTC

Consolidada em #104 ([Entrega] Piloto, segurança e lançamento). O escopo, os critérios de aceite e os comentários desta issue foram preservados na issue grande.

---

### #28 — S9.2 — Segurança, isolamento e proteção das rotas (NFR seção 6)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/28
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-01 08:36:33 UTC
- **Atualizada em:** 2026-12-02 20:59:14 UTC
- **Fechada em:** 2026-12-02 20:59:14 UTC

#### Descrição

Parent: #12. Essencial para Fase 1a.

## Tarefas
- Auditar rotas v1 e públicas: `tenantId` da sessão, filtros, papéis, entradas Zod e respostas sem custo/margem/PII indevidos.
- Cobrir leitura/escrita cruzada entre dois tenants no CI; checkout público não aceita tenant do body; testar IDs de outro tenant.
- Rate limit em login e checkout; tokens de sessão com hash, cookies seguros, segredos fora do código; erros sem stack para cliente.
- Revisar upload de imagens, validação de arquivo e URL assinada; proteção de cron/webhook por segredo/assinatura.
- Corrigir achados comprovados e documentar riscos residuais; não ampliar para RLS F2.

## Aceite
Suite de isolamento e autorização verde; evidência de rate limit e resposta pública segura; revisão de dependências/segredos sem credenciais expostas.

## Padrão
Fonte: `docs/produto-saas.md` seções 6, 14, 16 e 22. Testes e evidências no PR; atualizar `docs/rastreabilidade.md` para RFs tocados. Não incluir F2/F3 sem aprovação formal.

#### Comentários (2)

**Alorencatto** · 2026-12-02 20:38:23 UTC

Referência: hoje há dois rate limits na `main`: em memória (`lib/auth/rate-limit.ts`, login, renovar, e-mails, logo) e em Postgres (PR #77, cadastro e checkout público). A unificação está na #82.

**Alorencatto** · 2026-12-02 20:58:36 UTC

Consolidada em #104 ([Entrega] Piloto, segurança e lançamento). O escopo, os critérios de aceite e os comentários desta issue foram preservados na issue grande.

---

### #29 — S9.3 — Observabilidade, health check e recuperação de dados (NFR seção 6)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/29
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-01 08:36:37 UTC
- **Atualizada em:** 2026-12-02 20:59:16 UTC
- **Fechada em:** 2026-12-02 20:59:16 UTC

#### Descrição

Parent: #12. Essencial para piloto e lançamento.

## Tarefas
- Integrar Sentry para erros de servidor/cliente, com ambiente, release e tenant pseudonimizado; retirar dados pessoais/segredos dos eventos.
- Logs estruturados com correlação de request, tenant e operação; alertas para checkout, webhook, cron e falhas de banco.
- `GET /api/health` com semântica de prontidão documentada; métricas mínimas de pedidos/ativação por tenant sem PII.
- Backup diário cifrado do Postgres, retenção e acesso mínimo; executar restauração em ambiente de teste e registrar tempo/resultado.
- Runbook de incidente, rollback e recuperação de webhook/cron.

## Aceite
Erro simulado visível no Sentry, health reflete indisponibilidade relevante, logs correlacionáveis, restauração testada e evidência registrada; nenhuma PII em logs/eventos.

## Padrão
Fonte: `docs/produto-saas.md` seções 6, 14, 16 e 22. Testes e evidências no PR; atualizar `docs/rastreabilidade.md` para RFs tocados. Não incluir F2/F3 sem aprovação formal.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:58:37 UTC

Consolidada em #104 ([Entrega] Piloto, segurança e lançamento). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #30 — S9.4 — Privacidade, termos e ciclo de dados para lançamento (RF-703; seção 16)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/30
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-01 08:36:39 UTC
- **Atualizada em:** 2026-12-02 20:59:17 UTC
- **Fechada em:** 2026-12-02 20:59:17 UTC

#### Descrição

Parent: #12. Depende de #17.

## Tarefas
- Revisar termos de uso, política de privacidade e DPA simples para controlador produtor/operadora plataforma com profissional competente antes do lançamento.
- Mostrar versões/links corretos no cadastro e checkout; marketing separado; dados sensíveis de nutrição continuam fora do MVP.
- Definir retenção de pedidos, clientes e logs, acesso de suporte e procedimento de solicitações do titular.
- Implementar o mínimo necessário no MVP para pedidos de acesso/correção/anonimização de cliente sem apagar agregados financeiros; se exigir RF-009 (F2), registrar decisão explícita de escopo antes de codar.
- Testar revogação de marketing, cliente legado, permissões e minimização.

## Aceite
Documentos aprovados e publicados, consentimentos auditáveis, procedimento de direitos do titular e retenção executável, sem coleta nutricional prematura.

## Padrão
Fonte: `docs/produto-saas.md` seções 6, 14, 16 e 22. Testes e evidências no PR; atualizar `docs/rastreabilidade.md` para RFs tocados. Não incluir F2/F3 sem aprovação formal.

#### Comentários (2)

**Alorencatto** · 2026-12-02 14:05:11 UTC

Parte técnica implementada localmente: anonimização auditada de cliente preservando valores financeiros (lib/services/privacidade-do-cliente.ts; tests/integracao/privacidade-do-cliente.test.ts). Revisão jurídica de termos/DPA, retenção e demais critérios de lançamento não comprovados; issue aberta.

**Alorencatto** · 2026-12-02 20:58:38 UTC

Consolidada em #104 ([Entrega] Piloto, segurança e lançamento). O escopo, os critérios de aceite e os comentários desta issue foram preservados na issue grande.

---

### #31 — S9.5 — E2E, performance e acessibilidade de fluxos críticos (NFR seção 6)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/31
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-01 08:36:43 UTC
- **Atualizada em:** 2026-12-02 20:59:17 UTC
- **Fechada em:** 2026-12-02 20:59:17 UTC

#### Descrição

Parent: #12. Piloto: fluxos S0–S7; lançamento: incluir S8.

## Tarefas
- Playwright mobile/desktop: cadastro/onboarding, cardápio, checkout, confirmação, Hoje, produção, lista, entrega, pagamento e assinatura SaaS sandbox.
- Dois tenants determinísticos; teste de checkout para corte, pedido mínimo, capacidade concorrente, idempotência e ausência de custo na vitrine.
- Capturas das telas-chave em claro/escuro; revisão de foco, contraste, nomes acessíveis e alvos de toque ≥44 px.
- Medir páginas operacionais em 4G (meta ≤2 s) e LCP da vitrine (≤1,5 s); listas paginadas por cursor. Registrar ambiente e medições, corrigir gargalos concretos.
- Rodar lint, typecheck, testes, build e Astryx Doctor.

## Aceite
Suite reproduzível no CI; metas medidas ou desvio justificado com issue de correção antes do lançamento; nenhum bloqueio de navegação por teclado/mobile.

## Padrão
Fonte: `docs/produto-saas.md` seções 6, 14, 16 e 22. Testes e evidências no PR; atualizar `docs/rastreabilidade.md` para RFs tocados. Não incluir F2/F3 sem aprovação formal.

#### Comentários (2)

**Alorencatto** · 2026-12-02 20:38:17 UTC

Referência: as falhas concretas do E2E na `main` (6 falhas e 2 instáveis no último run em que o job chegou a rodar, commit `e0ecd00`) estão na #80. O job E2E está pulado desde o PR #77 porque o lint falha antes (#79).

**Alorencatto** · 2026-12-02 20:58:40 UTC

Consolidada em #104 ([Entrega] Piloto, segurança e lançamento). O escopo, os critérios de aceite e os comentários desta issue foram preservados na issue grande.

---

### #32 — S9.6 — Piloto de duas semanas e checklist de lançamento (NFR; seção 14)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/32
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-01 08:36:46 UTC
- **Atualizada em:** 2026-12-02 20:59:18 UTC
- **Fechada em:** 2026-12-02 20:59:18 UTC

#### Descrição

Parent: #12. Coordenar com #27–#31 e #21.

## Fase 1a
- Convidar 5–10 produtores, registrar início/fim e acompanhar por duas semanas o fluxo cardápio → pedido → produção → compras sem ajuda.
- Coletar falhas, tempo até primeiro pedido, uso recorrente e feedback; corrigir bloqueadores e documentar evidência agregada.
- Só declarar gate para S8 se critério da seção 14 estiver atingido.

## Fase 1b
- Após S8, verificar 10 produtores ativos por duas semanas, ≥60% com primeiro pedido em até 7 dias e ≥3 pagantes.
- Checklist: domínio/HTTPS, e-mail, storage, backup/restauração, Sentry, segredos, suporte, termos, política/DPA, status do gateway, rollback e monitoramento.
- Registrar decisão de lançamento e riscos pendentes com responsável/prazo.

## Aceite
Evidência numérica e período explícitos; nenhuma etapa marcada concluída só por deploy técnico.

## Padrão
Fonte: `docs/produto-saas.md` seções 6, 14, 16 e 22. Testes e evidências no PR; atualizar `docs/rastreabilidade.md` para RFs tocados. Não incluir F2/F3 sem aprovação formal.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:58:43 UTC

Consolidada em #104 ([Entrega] Piloto, segurança e lançamento). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #33 — S9a — Proposta de PWA instalável antes do lançamento (alteração D11)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/33
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-01 08:36:49 UTC
- **Atualizada em:** 2026-12-02 20:59:18 UTC
- **Fechada em:** 2026-12-02 20:59:18 UTC

#### Descrição

## Gate obrigatório
Seção 22.5.2: PWA é F3 na seção 14/D11. Antes de implementar, obter aprovação do dono do produto, ADR e revisão de D11/seção 14. Relacionada ao épico #12.

## Corte proposto
- Web App Manifest com nome/ícones/cores Pratio e `display: standalone`.
- Atalhos Hoje, Novo pedido e Pedidos; página de indisponibilidade quando não há conexão.
- Verificar instalação e abertura em Android de entrada, navegação autenticada, ícones/tema da marca e atualização do app.
- Não guardar dados de negócio offline nem prometer operações offline.

## Fora do corte
Push, sincronização em segundo plano e fila local de mutações permanecem F3.

## Aceite
Manifest/ícones validados, instalação Android demonstrada, sem acesso indevido a telas autenticadas e sem cache de dados de cliente/pedido.

## Padrão
Fonte: `docs/produto-saas.md` seções 6, 14, 16 e 22. Testes e evidências no PR; atualizar `docs/rastreabilidade.md` para RFs tocados. Não incluir F2/F3 sem aprovação formal.

#### Comentários (2)

**Alorencatto** · 2026-12-02 20:38:18 UTC

Referência: o PR #77 (mesclado em 02/12) já colocou na `main` `app/manifest.ts` com `display: standalone` e ícones PNG 192/512 (o maskable existe em `public/` mas não está no manifest; os atalhos Hoje/Novo pedido/Pedidos e a página de indisponibilidade não estão). Não houve ADR nem revisão de D11/seção 14. A decisão e a rastreabilidade estão na #81.

**Alorencatto** · 2026-12-02 20:58:43 UTC

Consolidada em #104 ([Entrega] Piloto, segurança e lançamento). O escopo, os critérios de aceite e os comentários desta issue foram preservados na issue grande.

---

### #36 — Decisões pendentes do dono do produto (S7, S8, Fase 2 e IA)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/36
- **Autor:** augustolorencatto
- **Labels:** question, decisao
- **Assignees:** —
- **Criada em:** 2026-12-01 11:51:06 UTC
- **Atualizada em:** 2026-12-04 09:18:11 UTC
- **Fechada em:** 2026-12-04 09:18:11 UTC

#### Descrição

## Objetivo
Centralizar as decisões da seção 19 de `docs/produto-saas.md` que ainda bloqueiam ou orientam as próximas fatias. Regra de ouro 3: sem recomendação no documento, perguntar; com recomendação, confirmar. Cada decisão vira linha na seção 19 e, quando mudar escopo ou arquitetura, um ADR em `docs/decisoes/`.

## Decisões que bloqueiam trabalho
- [ ] **D1 Segmento inicial** (fit, tradicional ou doces). Define a ordem da Fase 2: nutrição e etiquetas (F2.6, IA.9) só fazem sentido se marmita fit for o foco.
- [ ] **D3 Modelo de cobrança** e **D4 Gateway** (recomendação: Asaas). Gate de #21 e #22.
- [ ] **D5 Hospedagem** (Vercel + Neon/Supabase ou VPS Docker). Necessária antes do piloto (#27, #29).
- [ ] **D6 Jobs** (recomendação: cron HTTP no MVP, `pg-boss` na Fase 2). Necessária para #20 e #23.
- [ ] **D11 PWA** (#33): aprovar ou recusar a antecipação.
- [ ] **D2 Marca e domínio**: registro no INPI (classes 9 e 42) e domínio antes do lançamento.
- [ ] **Provedor e política de IA** (novo, ver épico de IA): ordem e orçamento de IA.0 a IA.10.

## Decisões para Fase 2
- [ ] **D7** Provedor de WhatsApp (F2.4). **D8** Licença de redistribuição da TACO (F2.6). **D12** Medidas caseiras (F2.5).

## Confirmações já registradas em ADR
As ADRs marcam como "confirmar com o dono do produto": D18, D19, D20, D21, D23, D24, D33, D34, D35, D40, D44 e D46.

## Inconsistência no documento
A seção 5.10 diz que RF-901 é "MVP: cards simples na tela Hoje", mas a seção 22.5.1 diz que RF-901 permanece F2 (#6 já segue a 22.5.1). Decidir e corrigir a seção 5.10.

## Propostas que precisam virar RF na seção 5
RF-311 (#13) e RF-413 (#14) são identificadores provisórios; RF-411 (#20) é antecipação de F2. Formalizar antes de implementar.

## Aceite
Cada item acima tem resposta registrada (seção 19 e ADR quando couber) e a issue dependente foi atualizada.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:38:27 UTC

Referência: D8 (licença da TACO, bloqueada pela ADR 0036) tem issue própria na #83. A revisão dos planos frente aos concorrentes (D3, seção 13) está na #85. D11 (PWA, já parcialmente na `main` pelo PR #77) está na #81.

---

### #37 — S9.7 — Instrumentação de eventos de produto e métricas de sucesso (seção 17)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/37
- **Autor:** augustolorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-01 11:51:09 UTC
- **Atualizada em:** 2026-12-02 20:57:28 UTC
- **Fechada em:** 2026-12-02 20:57:28 UTC

#### Descrição

Parent: #12. Complementa #29 (observabilidade técnica).

## Contexto
A seção 17 pede "instrumentar eventos de produto desde o MVP" para medir ativação (meta ≥ 60% com primeiro pedido em até 7 dias), tempo até o primeiro cardápio (≤ 30 min), retenção W4 e % de produtos com custo calculado (≥ 80%). Hoje não há instrumentação dos eventos no código.

## Tarefas
- Registrar os eventos `cadastro`, `onboarding_passo`, `produto_criado`, `cardapio_publicado`, `pedido_criado`, `pedido_pago` e `lista_compras_gerada`, com `tenantId`, instante UTC e canal, **sem PII**.
- Decidir em ADR onde guardar (AuditLog, tabela dedicada ou provedor externo); uma tabela nova exige migration e aprovação explícita.
- Consultas ou visão interna no backoffice (#27) com ativação, tempo até o primeiro cardápio, retenção W4 e % de produtos com custo.
- Eventos emitidos no servidor, dentro do service (não depender do cliente), de forma idempotente e sem bloquear a resposta.

## Aceite
Cada evento é emitido uma vez por ação, isolado por tenant, sem PII; as métricas da seção 17 podem ser calculadas a partir dos dados; testes de integração e de isolamento.

## Padrão
Fonte: `docs/produto-saas.md` seções 6, 16 e 17. Atualizar `docs/rastreabilidade.md`.

#### Comentários (3)

**Alorencatto** · 2026-12-02 14:05:12 UTC

Métricas de produto e auditoria implementadas localmente em lib/services/plataforma/metricas-do-produto.ts e components/plataforma/metricas-do-produto.tsx, com testes em tests/integracao/piloto.test.ts. Pendente validação com dados do piloto e revisão em PR; issue aberta.

**Alorencatto** · 2026-12-02 20:38:22 UTC

Referência: o PR #77 criou uma segunda fonte de eventos (tabela `EventoProduto` e `lib/services/eventos.ts`) ao lado dos eventos em `AuditLog` desta issue (ADR 0030). A ADR está na #81 e a consolidação na #82.

**Alorencatto** · 2026-12-02 20:57:09 UTC

Consolidada em #95 ([Entrega] Base verde). O escopo, os critérios de aceite e os comentários desta issue foram preservados na issue grande.

---

### #38 — F2.1 — Equipe, convites por link e papéis (RF-008; F2)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/38
- **Autor:** augustolorencatto
- **Labels:** enhancement, fase-2, status: pr em rascunho
- **Assignees:** Alorencatto
- **Criada em:** 2026-12-01 11:51:13 UTC
- **Atualizada em:** 2026-12-03 13:34:12 UTC
- **Fechada em:** 2026-12-03 13:34:12 UTC

#### Descrição

## Objetivo
Permitir que o dono convide membros e atribua papéis (Dono, Gerente, Cozinha, Atendente, Entregador) conforme a seção 8.4.

## Escopo
- Convite por link com expiração e uso único (model `Convite` já existe); aceite com cadastro ou login.
- Tela de membros: listar, alterar papel, remover; ao menos um Dono sempre.
- No piloto, convites usam o limite de membros do plano configurado, incluindo pendentes. A gestão completa de limites segue na #24.
- Auditoria das mudanças de papel; testes de permissão por papel e de isolamento.

## Fora do escopo
Papéis personalizados, SSO.

## Pré-condições
O piloto pode usar RF-008 com os planos existentes. Fonte: RF-008, seções 8.4, 14 e 22.

## Entrega e status
RF-008 implementado localmente e em revisão. Convite de uso único por sete dias, aceite por login ou cadastro com o e-mail convidado, gestão de papéis e remoções auditadas, proteção do último Dono e sessão que preserva o negócio do convite. Testes focados passaram. Limite aplicado quando há plano configurado. A integração completa continua na #24 e deixa de bloquear o aceite do piloto. ADR 0019.



**Aceite do piloto validado:** conta convidada como Cozinha acessou produção e catálogo sem custo, foi bloqueada nas operações de equipe e cadastro de insumo e perdeu acesso após remoção. E2E aprovado em desktop e mobile. Alterações em revisão no PR #65.

#### Comentários (1)

**Alorencatto** · 2026-12-02 14:05:13 UTC

RF-008 implementado localmente: links de uso único, aceite, papéis, gestão e auditoria; E2E de conta Cozinha em desktop/mobile, ADR 0019 e PR #65. Limite de membros integrado ao RF-007. Pendente revisão/publicação da versão final e aceite; issue aberta.

---

### #39 — F2.2 — Exportação de dados e exclusão de conta (RF-009; F2)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/39
- **Autor:** augustolorencatto
- **Labels:** enhancement, fase-2
- **Assignees:** —
- **Criada em:** 2026-12-01 11:51:16 UTC
- **Atualizada em:** 2026-12-02 20:59:19 UTC
- **Fechada em:** 2026-12-02 20:59:19 UTC

#### Descrição

## Objetivo
Direitos do titular no nível do tenant: exportar tudo em CSV/JSON e excluir a conta, mantendo a política de retenção.

## Escopo
- Exportação assíncrona (job) com link temporário; escopo: clientes, pedidos, produtos, insumos, receitas.
- Exclusão de conta com confirmação forte, período de arrependimento e anonimização do que a retenção exigir (pedidos por 5 anos, agregados financeiros).
- Auditoria e teste de que nada de outro tenant entra no arquivo.

## Relação com outras issues
#30 cobre apenas o mínimo (acesso, correção e anonimização de cliente). Esta é a versão completa por tenant.

## Pré-condições
Seção 16.1; decisão de retenção de #30. Fonte: RF-009.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:58:44 UTC

Consolidada em #105 ([Entrega] Pro e plataforma). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #40 — F2.3 — Pix dinâmico com confirmação automática (RF-306; F2)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/40
- **Autor:** augustolorencatto
- **Labels:** enhancement, fase-2
- **Assignees:** —
- **Criada em:** 2026-12-01 11:51:20 UTC
- **Atualizada em:** 2026-12-02 20:58:11 UTC
- **Fechada em:** 2026-12-02 20:58:11 UTC

#### Descrição

## Objetivo
Cobrança Pix com QR dinâmico na vitrine e confirmação automática do pagamento por webhook do gateway.

## Escopo
- Adapter do gateway escolhido em D4, sem acoplamento no domínio.
- Webhook com validação de token/assinatura e processamento idempotente (seção 16.4), reaproveitando a infraestrutura de #23.
- Conciliação: pagamento confirmado cria `Pagamento` no pedido; divergência de valor vai para revisão manual.
- Não armazenar dados de cartão.

## Pré-condições
#13 (Pix estático) entregue; D4 decidida; #23 (webhook seguro). Não antecipar antes do gateway.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:57:44 UTC

Consolidada em #98 ([Entrega] Pix automático e assinaturas do cliente). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #41 — F2.4 — Jobs com pg-boss e WhatsApp automático via API (RF-407; F2)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/41
- **Autor:** augustolorencatto
- **Labels:** enhancement, fase-2
- **Assignees:** —
- **Criada em:** 2026-12-01 11:51:24 UTC
- **Atualizada em:** 2026-12-02 20:59:21 UTC
- **Fechada em:** 2026-12-02 20:59:21 UTC

#### Descrição

## Objetivo
Substituir o cron HTTP por fila de jobs e enviar notificações de transição automaticamente.

## Escopo
- `pg-boss` para jobs (D6), com retentativas e idempotência; migrar os crons existentes.
- Adapter de provedor de WhatsApp (D7), registro em `NotificacaoLog`, modelos por evento (`ModeloMensagem`).
- Respeitar opt-in de marketing de #17; mensagens transacionais separadas das de marketing.
- Disponível no plano Pro (seção 13); limite e custo por tenant.

## Fora do escopo
Chatbot que recebe pedidos (a seção 22.5.3 manda não antecipar).

## Pré-condições
D6 e D7 decididas; #17.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:58:45 UTC

Consolidada em #105 ([Entrega] Pro e plataforma). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #42 — F2.5 — Insumos avançado: histórico de preço, CSV, fornecedores e custos indiretos (RF-106/107/109/207; F2)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/42
- **Autor:** augustolorencatto
- **Labels:** enhancement, fase-2, status: pr em rascunho
- **Assignees:** Alorencatto
- **Criada em:** 2026-12-01 11:51:27 UTC
- **Atualizada em:** 2026-12-03 13:34:09 UTC
- **Fechada em:** 2026-12-03 13:34:09 UTC

#### Descrição

## Escopo
- **RF-106:** histórico de preço do insumo (já é gravado em `InsumoPrecoHistorico`) com gráfico e alerta de variação relevante (ex.: acima de 10%).
- **RF-107:** importação por CSV/planilha com prévia, validação e relatório de erros; base para IA.1.
- **RF-109:** fornecedores (model `Fornecedor` já existe) e vínculo ao insumo (`fornecedorPadraoId`).
- **RF-207:** custos indiretos com rateio por unidade estimada (model `CustoIndireto`), refletidos no custo do produto.
- **D12:** medidas caseiras (xícara, colher) como conversão por insumo.

## Cuidados
Recalcular em cascata (RF-214) e avisar produtos afetados; manter dinheiro em centavos e `Decimal` nas conversões. Testes de domínio para conversões.

## Entrega e status
RF-106, RF-107, RF-109, RF-207 e D12 implementados localmente e em revisão. Histórico por unidade comparável com alerta acima de 10%, CSV de até 500 linhas com prévia e confirmação integral, fornecedor padrão, rateio de despesas e equivalências de xícara/colher em receitas. Testes focados passaram e migrações aplicadas localmente. Registros legados de unidade desconhecida aparecem sem variação. ADRs 0020 e 0022.

#### Comentários (1)

**Alorencatto** · 2026-12-02 14:05:14 UTC

RF-106/107/109/207 e medidas caseiras implementados localmente: histórico e alerta de preço, CSV com prévia, fornecedores, rateio e conversões; ADRs 0020/0022 e PR #64. Migrações locais aplicadas. Pendente revisão e aceite com dados reais; issue aberta.

---

### #43 — F2.6 — Nutrição prioritária: TACO, macros, vitaminas e etiquetas (RF-105/209/210/211/212/1001/1002/1005)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/43
- **Autor:** augustolorencatto
- **Labels:** enhancement, fase-2
- **Assignees:** —
- **Criada em:** 2026-12-01 11:51:31 UTC
- **Atualizada em:** 2026-12-02 20:26:11 UTC
- **Fechada em:** 2026-12-02 20:26:11 UTC

#### Descrição

## Prioridade definida no teste local
A nutrição é a próxima frente funcional prioritária. Existem modelos e campos no schema, mas ainda não há importação, cálculo ou UI nutricional operacional.

## Ordem de implementação
- [ ] #67 Base TACO e vínculo ao insumo (RF-105); confirmar uso/redistribuição com NEPA.
- [ ] #68 Calorias e macros por receita/produto, por porção e 100 g (RF-209/RF-1001).
- [ ] #72 Vitaminas e minerais disponíveis, com unidade, fonte e estado incompleto (RF-1005).
- [ ] #69 Ingredientes e alergênicos revisáveis (RF-212).
- [ ] #70 Ficha técnica PDF, etiqueta térmica e vitrine opcional (RF-210/211/1002).

## Critérios e limites
Cálculos puros em lib/domain, rastreabilidade de fonte/versão, ausência de dado nunca vira zero, autorização NUTRICAO e isolamento de tenant. Antes de chamar etiqueta de rótulo nutricional completo, mapear RDC 429/2020, IN 75/2020 e RDC 727/2022: o schema atual de seis nutrientes é insuficiente. Valores estimados e revisão do produtor. Não gerar alegações fit/light/diet. RF-705 (perfil do cliente e consentimento sensível) vai para etapa própria; OCR segue na #52. Fonte: docs/produto-saas.md seções 5, 10.7, 14 e 22.5.3.

#### Comentários (2)

**Alorencatto** · 2026-12-02 14:04:42 UTC

Plano consolidado na seção 22.5.3 de docs/produto-saas.md. Execução: #67 base TACO (RF-105), #68 macros (RF-209/RF-1001), #69 ingredientes/alergênicos (RF-212), #70 ficha/etiqueta/vitrine (RF-210/211/1002). RF-705 fica para etapa própria com consentimento sensível; OCR permanece na #52. Status: planejamento, sem implementação nutricional funcional no código.

**Alorencatto** · 2026-12-02 20:26:10 UTC

Implementado e entregue no PR #78: https://github.com/Alorencatto/pratio/pull/78

---

### #44 — F2.7 — Módulo ESTOQUE e ordem de produção (RF-801 a RF-805, RF-505, RF-408; F2)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/44
- **Autor:** augustolorencatto
- **Labels:** enhancement, fase-2, status: implementado localmente
- **Assignees:** —
- **Criada em:** 2026-12-01 11:51:34 UTC
- **Atualizada em:** 2026-12-02 20:58:26 UTC
- **Fechada em:** 2026-12-02 20:58:26 UTC

#### Descrição

## Escopo
- Saldo de insumos com mínimo e alertas (RF-801); movimentações com saldo anterior e atual (RF-802).
- Baixa automática ao concluir produção (RF-803) e ordem de produção com marcação de produzido (RF-505).
- Registro de compras com atualização opcional do custo do insumo (RF-804).
- Estoque de produtos prontos (RF-805) e reversão de estoque no cancelamento (RF-408, quando o módulo estiver ativo).
- Integração com a lista de compras: passar a considerar o saldo (hoje `qtdeEmEstoque` é sempre 0).

## Cuidados
Módulo desligado por padrão (seção 4). Models já existem (`EstoqueInsumo`, `EstoqueProduto`, `MovimentacaoEstoque`, `Compra`, `OrdemProducao`); toda movimentação em transação, com testes de concorrência e de isolamento.

#### Comentários (2)

**Alorencatto** · 2026-12-02 14:05:16 UTC

Estoque de insumos/produtos prontos, compras registradas, ordem diária, baixa e reversão, integração de saldo à lista estão implementados localmente (ADRs 0023–0027; testes de integração e E2E de estoque). Pendente revisão/aceite local antes de fechar; issue aberta.

**Alorencatto** · 2026-12-02 20:58:03 UTC

Consolidada em #103 ([Entrega] Estoque, financeiro e entregas). O escopo, os critérios de aceite e os comentários desta issue foram preservados na issue grande. Não foi fechada como implementada: o aceite local continua a verificar lá.

---

### #45 — F2.8 — Financeiro leve, rankings e segmentos (RF-901 a RF-905, RF-704; F2)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/45
- **Autor:** augustolorencatto
- **Labels:** enhancement, fase-2
- **Assignees:** —
- **Criada em:** 2026-12-01 11:51:38 UTC
- **Atualizada em:** 2026-12-02 20:58:27 UTC
- **Fechada em:** 2026-12-02 20:58:27 UTC

#### Descrição

## Escopo
- Dashboard: faturamento, nº de pedidos, ticket médio, a receber, recebido (RF-901).
- Margem por produto e por pedido a partir do custo snapshot (RF-902).
- Lançamentos de despesas e receitas avulsas (RF-903), rankings de produtos e clientes (RF-904), exportação CSV (RF-905).
- Segmentos de clientes: recorrentes, inativos há N dias, maiores compradores (RF-704).

## Cuidados
Gráficos com Recharts (D16). Custo e margem só para quem tem permissão (D45 e D50). Critérios dos totais explícitos, sem contar pagamento parcial duas vezes. Base para IA.5.

#### Comentários (2)

**Alorencatto** · 2026-12-02 14:05:17 UTC

RF-901/902 implementados localmente: painel por período e margens por pedido/produto com custo snapshot, ADR 0028 e tests/integracao/financeiro.test.ts. RF-903–905 e RF-704 permanecem planejados; por decisão do dono, financeiro avançado foi adiado. Issue permanece aberta para esse escopo residual.

**Alorencatto** · 2026-12-02 20:58:04 UTC

Consolidada em #103 ([Entrega] Estoque, financeiro e entregas). O escopo, os critérios de aceite e os comentários desta issue foram preservados na issue grande.

---

### #46 — F2.9 — Entregas na Fase 2: zonas, entregador e rota simples (RF-602/604/605; F2)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/46
- **Autor:** augustolorencatto
- **Labels:** enhancement, fase-2
- **Assignees:** —
- **Criada em:** 2026-12-01 11:51:42 UTC
- **Atualizada em:** 2026-12-02 20:58:28 UTC
- **Fechada em:** 2026-12-02 20:58:28 UTC

#### Descrição

## Escopo
- Zonas de entrega por bairro com taxa, pedido mínimo e prazo (model `ZonaEntrega`), usadas no checkout.
- Papel Entregador com visão restrita às entregas elegíveis e status "saiu para entrega"/"entregue".
- Rota simples: ordenação por bairro e links de mapa, sem roteirização otimizada.

## Pré-condições
S7 concluída (#10), em especial #18 (taxa fixa e agenda). Comprovante de entrega (RF-606) é F3.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:58:05 UTC

Consolidada em #103 ([Entrega] Estoque, financeiro e entregas). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #47 — F2.10 — RLS no Postgres como defesa em profundidade (seção 8.2; F2)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/47
- **Autor:** augustolorencatto
- **Labels:** enhancement, fase-2
- **Assignees:** —
- **Criada em:** 2026-12-01 11:51:48 UTC
- **Atualizada em:** 2026-12-02 20:59:23 UTC
- **Fechada em:** 2026-12-02 20:59:22 UTC

#### Descrição

## Objetivo
Adicionar Row Level Security nas tabelas críticas, além do client com tenant (`prismaDoTenant`), para reduzir o risco de vazamento entre tenants (risco "Crítico" da seção 18).

## Escopo
- Políticas por `tenantId` via variável de sessão por transação; compatível com pooler de conexões.
- Papel de banco sem `BYPASSRLS` para a aplicação; client bruto só em `lib/tenant`, `lib/auth`, `lib/services/plataforma`, `prisma/` e testes.
- Testes de vazamento no CI que falham sem a política e sem o filtro da aplicação.
- ADR 0005 atualizada (hoje diz que não há RLS).

## Atenção
Envolve migrações e autorização: exige aprovação explícita antes de implementar. Plano de rollback e medição de desempenho.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:58:47 UTC

Consolidada em #105 ([Entrega] Pro e plataforma). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #48 — Backlog da Fase 3 (acompanhamento)

- **Estado:** OPEN
- **URL:** https://github.com/Alorencatto/pratio/issues/48
- **Autor:** augustolorencatto
- **Labels:** enhancement, fase-3
- **Assignees:** —
- **Criada em:** 2026-12-01 11:51:52 UTC
- **Atualizada em:** 2026-12-04 09:34:40 UTC

#### Descrição

Lista de acompanhamento da seção 14, **sem implementação até a Fase 2 terminar** e sem aprovação formal.

- [ ] Variações (P/M/G) e adicionais com preço (RF-213)
- [ ] Cupons de desconto (RF-308)
- [ ] Subdomínio e domínio próprio por tenant (RF-309)
- [ ] Fiscal: NFC-e/NFS-e por provedor e limite do MEI (RF-1201, RF-1202)
- [ ] Comprovante de entrega (RF-606)
- [ ] Reativação de clientes em lote (RF-706), ver IA.8
- [ ] Metas de macros por cliente (RF-1003), ver IA.9
- [ ] Previsão de produção (RF-507), ver IA.7
- [ ] Importação de compra por foto da nota (RF-806), ver IA.3
- [ ] Integrações com marketplaces e delivery
- [ ] PWA com push e dados offline (a S9a, #33, cobre só a instalabilidade)
- [ ] Sugestões com IA: ver o épico de IA

---

### #49 — IA assistiva — princípios, propostas e ordem (épico; F2/F3)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/49
- **Autor:** augustolorencatto
- **Labels:** enhancement, ia
- **Assignees:** —
- **Criada em:** 2026-12-01 11:51:56 UTC
- **Atualizada em:** 2026-12-02 20:59:24 UTC
- **Fechada em:** 2026-12-02 20:59:24 UTC

#### Descrição

## Objetivo Reunir as propostas de IA para o Pratio de forma compatível com o produto: **cálculos determinísticos e IA somente consultiva** (seção 3, item 4; módulo M11, seção 5.12). Nada aqui entra no MVP ("IA generativa no MVP" está fora de escopo, seção 22) e **nenhuma proposta é implementada sem aprovação do dono do produto e ADR** (altera as seções 3, 5.12 e 14).  ## Princípios 1. O modelo **nunca calcula** custo, preço, macros ou lista de compras. Ele lê números prontos do domínio e redige, extrai ou sugere. 2. **Humano confirma** antes de qualquer gravação; sugestão sempre aparece como sugestão, com origem visível. 3. Saída **estruturada e validada** (Zod); texto com números é checado contra os fatos de entrada. 4. **Isolamento por tenant**: o contexto enviado ao provedor vem de `prismaDoTenant`, sem PII desnecessária (nome, telefone e endereço de clientes só quando indispensável). Dado de saúde (nutrição) só com consentimento sensível. 5. **Fluxo manual sempre disponível**: se a IA falhar ou estiver desligada, o produtor faz tudo sem ela. 6. **Custo controlado** por plano (recurso do Pro, seção 13), com limite mensal e registro de uso. 7. **Sem alegações de saúde** ("fit", "light", "diet") geradas automaticamente (seção 16.2).  ## Propostas (cada uma em uma issue) - [ ] #50 IA.0 Fundação: adapter, guardrails, custo e avaliação - [ ] #51 IA.1 Importação assistida de insumos e preços (F2) - [ ] #52 IA.2 OCR de rótulo nutricional (RF-108/1101; F2) - [ ] #53 IA.3 Leitura de nota de compra e atualização de preços (RF-806; F3) - [ ] #54 IA.4 Rascunho de ficha técnica por texto, voz ou foto (F3) - [ ] #55 IA.5 Alertas de margem e resumo semanal (RF-1102/1104; F3) - [ ] #56 IA.6 Sugestão de substituição de insumo (RF-1103; F3) - [ ] #57 IA.7 Previsão de produção da semana (RF-507; F3) - [ ] #58 IA.8 Redação assistida de mensagens e descrições (RF-706; F3) - [ ] #59 IA.9 Nutrição assistida: vínculo TACO e combinação de macros (RF-105/1004; F3) - [ ] #60 IA.10 "Pergunte aos seus dados" (exploratório; F3)  ## Ordem recomendada IA.0 → IA.1 e IA.2 (atacam o risco "onboarding difícil", o maior da seção 18) → IA.3 → IA.5 → IA.7 → as demais. IA.10 só depois de F2.8 e de um spike de segurança.  ## Não recomendado agora - Chatbot no WhatsApp que recebe pedidos (a seção 22.5.3 manda não antecipar). - IA decidindo preço ou custo sozinha, ou alterando dados sem confirmação. - Geração automática de rótulo legal ou de alegações nutricionais. - Precificação dinâmica.  ## Indicadores de sucesso % de tenants com ≥ 80% dos produtos com custo calculado; tempo até o primeiro cardápio publicado (≤ 30 min); taxa de aceite das sugestões; custo de IA por tenant ativo.  ## Gate Decisão sobre provedor, orçamento e ordem registrada em #36.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:58:51 UTC

Consolidada em #106 ([Entrega] IA assistiva Fase 2). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #50 — IA.0 — Fundação de IA: adapter, guardrails, custo e avaliação

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/50
- **Autor:** augustolorencatto
- **Labels:** enhancement, fase-2, ia
- **Assignees:** —
- **Criada em:** 2026-12-01 11:52:00 UTC
- **Atualizada em:** 2026-12-02 20:59:25 UTC
- **Fechada em:** 2026-12-02 20:59:25 UTC

#### Descrição

Parent: #49. Pré-requisito de todas as outras propostas de IA.

## Escopo
- **Adapter** de provedor em `lib/integrations/ia/` (trocável, como o de e-mail e o futuro de WhatsApp); chave só em variável de ambiente, nunca em código.
- **Contratos tipados:** entrada e saída em Zod; resposta estruturada (JSON) rejeitada se inválida; timeouts e fallback manual.
- **Privacidade:** montagem de contexto só com `prismaDoTenant(tenantId)`; redação de PII; provedor sem treino com os dados do cliente; listar o provedor como subprocessador na política de privacidade (#30).
- **Registro de uso:** funcionalidade, tenant, tokens, custo, latência e se a sugestão foi aceita ou rejeitada (sem guardar o conteúdo sensível); usar AuditLog ou tabela dedicada, decidido em ADR.
- **Limites:** orçamento mensal por tenant e por plano (Pro), com aviso; desligável por tenant (flag ou módulo `IA`, o que exige ajustar a seção 4).
- **Avaliação:** conjunto de exemplos "dourados" por funcionalidade, executado em teste; teste de injeção de prompt (observações de pedido e nomes de cliente com instruções maliciosas).
- ADR com a escolha de provedor (custo, latência, região, retenção de dados).

## Aceite
Uma funcionalidade-piloto roda ponta a ponta atrás do adapter, com uso registrado, limite aplicado, falha do provedor tratada e teste de isolamento entre tenants.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:58:50 UTC

Consolidada em #106 ([Entrega] IA assistiva Fase 2). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #51 — IA.1 — Importação assistida de insumos e preços (F2)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/51
- **Autor:** augustolorencatto
- **Labels:** enhancement, fase-2, ia
- **Assignees:** —
- **Criada em:** 2026-12-01 11:52:03 UTC
- **Atualizada em:** 2026-12-02 20:59:26 UTC
- **Fechada em:** 2026-12-02 20:59:26 UTC

#### Descrição

Parent: #49. Depende de IA.0; usa o pipeline de F2.5 (RF-107).

## Problema
Cadastrar dezenas de insumos à mão é a maior barreira do onboarding (seção 18).

## Proposta
O produtor cola uma lista (ex.: mensagem de WhatsApp com compras), envia uma planilha ou fotografa um caderno ou lista de preços. A IA extrai `nome`, quantidade e unidade da embalagem, preço e categoria. Uma **tela de revisão editável** mostra cada linha, a confiança e possíveis duplicatas com insumos existentes; só então grava pelos services de RF-101 e RF-110 (mesma validação Zod).

## Regras
- Duplicidade: busca determinística (normalização de nome) primeiro; a IA apenas ordena sugestões.
- Nada é gravado sem confirmação; linha com baixa confiança vem desmarcada.
- Unidades e custo por unidade base continuam calculados pelo domínio.

## Métricas
Tempo até 10 insumos cadastrados; % de linhas aceitas sem edição.

## Aceite
Importação de uma lista real de exemplo com revisão; testes de isolamento e de linhas inválidas; fluxo manual intacto.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:58:52 UTC

Consolidada em #106 ([Entrega] IA assistiva Fase 2). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #52 — IA.2 — OCR de rótulo nutricional preenchendo o insumo (RF-108/RF-1101; F2)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/52
- **Autor:** augustolorencatto
- **Labels:** enhancement, fase-2, ia
- **Assignees:** —
- **Criada em:** 2026-12-01 11:52:07 UTC
- **Atualizada em:** 2026-12-02 20:59:27 UTC
- **Fechada em:** 2026-12-02 20:59:27 UTC

#### Descrição

Parent: #49. Depende de IA.0 e do modelo de macros de F2.6.

## Proposta
Foto do rótulo → macros por 100 g e por porção preenchidos no insumo, com revisão antes de salvar. Reaproveita o serviço independente de OCR do Núcleo (seção 15: manter o contrato HTTP e isolar por tenant), configurado por `OCR_SERVICE_URL` e `OCR_SERVICE_TOKEN`.

## Regras
- Upload restrito a imagens e normalizado (reaproveitar a infraestrutura de mídia da ADR 0013); limite de tamanho e de requisições.
- Campos com baixa confiança ficam destacados; nenhum valor é gravado sem confirmação.
- Aviso de que os valores são estimados.

## Aceite
Conjunto de rótulos de teste com acerto mínimo definido; timeout e falha do serviço tratados; teste de isolamento.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:58:53 UTC

Consolidada em #106 ([Entrega] IA assistiva Fase 2). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #53 — IA.3 — Leitura de nota de compra e atualização de preços (RF-806; F3)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/53
- **Autor:** augustolorencatto
- **Labels:** enhancement, fase-3, ia
- **Assignees:** —
- **Criada em:** 2026-12-01 11:52:11 UTC
- **Atualizada em:** 2026-12-02 20:59:28 UTC
- **Fechada em:** 2026-12-02 20:59:28 UTC

#### Descrição

Parent: #49. Depende de IA.0, F2.5 (histórico de preço) e F2.7 (compras registradas).

## Proposta
Foto ou PDF da nota de compra → itens e preços → casamento sugerido com insumos → prévia com a variação de preço de cada item → atualização pelo fluxo existente de preços em lote, que dispara o recálculo em cascata (RF-214) com aviso dos produtos afetados.

## Caminho sem IA primeiro
Quando houver XML da NF-e ou QR Code da NFC-e, ler os dados de forma determinística. A IA (OCR) fica como alternativa para notas sem dado estruturado.

## Regras
Confirmação item a item; nada de gravar sem revisão; preço antigo preservado no histórico.

## Aceite
Notas de exemplo (XML e foto); testes de casamento ambíguo e de preço inválido.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:58:55 UTC

Consolidada em #107 ([Entrega] IA assistiva Fase 3). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #54 — IA.4 — Rascunho de ficha técnica por texto, voz ou foto (F3)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/54
- **Autor:** augustolorencatto
- **Labels:** enhancement, fase-3, ia
- **Assignees:** —
- **Criada em:** 2026-12-01 11:52:14 UTC
- **Atualizada em:** 2026-12-02 20:59:29 UTC
- **Fechada em:** 2026-12-02 20:59:29 UTC

#### Descrição

Parent: #49. Depende de IA.0.

## Proposta
O produtor descreve ("bolo de cenoura com cobertura de chocolate, rende 12 fatias") por texto, voz ou foto de uma receita. A IA propõe itens, quantidades, rendimento e modo de preparo, **mapeando para os insumos já cadastrados** ou sugerindo criar insumo (ou usar o produto "rápido" com custo manual).

## Riscos e regras
- Quantidades inventadas: tudo aparece como "sugestão", exige revisão item a item e fica em rascunho até confirmação.
- O custo continua sendo calculado pelo domínio (`lib/domain/receita.ts`), nunca pela IA.
- Conjunto de exemplos para medir erro de quantidade e de mapeamento.

## Aceite
Rascunho editável a partir de três descrições reais; confirmação grava via services de RF-201/202; testes de isolamento.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:58:57 UTC

Consolidada em #107 ([Entrega] IA assistiva Fase 3). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #55 — IA.5 — Alertas de margem e resumo semanal em linguagem simples (RF-1102/RF-1104; F3)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/55
- **Autor:** augustolorencatto
- **Labels:** enhancement, fase-3, ia
- **Assignees:** —
- **Criada em:** 2026-12-01 11:52:19 UTC
- **Atualizada em:** 2026-12-02 20:59:30 UTC
- **Fechada em:** 2026-12-02 20:59:30 UTC

#### Descrição

Parent: #49. Depende de IA.0, F2.5 (alerta de variação) e F2.8 (financeiro).

## Proposta
Uma camada **determinística** gera "fatos" estruturados: produtos com margem abaixo do alvo e a causa (ex.: insumo X subiu Y%), pedidos e faturamento da semana contra a anterior, produtos mais vendidos. A IA só **redige** e prioriza ações em linguagem simples.

## Regras
- Todo número do texto deve existir nos fatos de entrada; um validador rejeita texto com números fora dos fatos.
- Saídas: card na tela Hoje, e-mail semanal e mensagem assistida por `wa.me` (sem envio automático).
- Respeita permissão de custo e margem (D45/D50); recurso do plano Pro.

## Aceite
Resumo gerado para um tenant de exemplo com números verificados; teste de que Cozinha não recebe custos; opt-out.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:58:57 UTC

Consolidada em #107 ([Entrega] IA assistiva Fase 3). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #56 — IA.6 — Sugestão de substituição de insumo mais barato (RF-1103; F3)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/56
- **Autor:** augustolorencatto
- **Labels:** enhancement, fase-3, ia
- **Assignees:** —
- **Criada em:** 2026-12-01 11:52:23 UTC
- **Atualizada em:** 2026-12-02 20:59:31 UTC
- **Fechada em:** 2026-12-02 20:59:31 UTC

#### Descrição

Parent: #49. Depende de IA.0, F2.5 (fornecedores e histórico).

## Proposta
Para um insumo caro ou em alta, sugerir alternativas **do próprio catálogo do tenant** (mesma categoria e uso) e calcular o impacto em custo e margem com o domínio. Sugestões externas (marca ou fornecedor) aparecem como hipótese a verificar.

## Regras
- A IA sugere candidatos; o impacto é sempre calculado de forma determinística.
- Com o módulo NUTRICAO ativo, mostrar o impacto nos macros.
- Nunca substitui nada sozinha.

## Aceite
Sugestão com impacto calculado e conferido por teste; sem custos para papéis sem permissão.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:58:58 UTC

Consolidada em #107 ([Entrega] IA assistiva Fase 3). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #57 — IA.7 — Previsão de produção da semana (RF-507; F3)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/57
- **Autor:** augustolorencatto
- **Labels:** enhancement, fase-3, ia
- **Assignees:** —
- **Criada em:** 2026-12-01 11:52:27 UTC
- **Atualizada em:** 2026-12-02 20:59:32 UTC
- **Fechada em:** 2026-12-02 20:59:32 UTC

#### Descrição

Parent: #49. Depende de histórico de pedidos suficiente; considerar #20 (assinaturas).

## Proposta
Estimar a demanda por produto e dia da semana com **modelo estatístico simples** (média móvel sazonal ajustada por cardápio, capacidade e assinaturas), não com LLM. Mostra uma faixa, a base de comparação ("semana passada") e margem de segurança, como sugestão dentro de `/producao`.

## Regras
- Só ativa com histórico mínimo de semanas (definir o número).
- Backtest com o histórico do próprio tenant antes de exibir; mostrar quando a previsão é pouco confiável.
- Nunca grava ordem de produção; o produtor ajusta. Pode usar IA apenas para explicar a previsão em texto.

## Aceite
Backtest documentado; testes de domínio do modelo; isolamento entre tenants.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:59:00 UTC

Consolidada em #107 ([Entrega] IA assistiva Fase 3). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #58 — IA.8 — Redação assistida de mensagens e descrições (RF-706; F3)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/58
- **Autor:** augustolorencatto
- **Labels:** enhancement, fase-3, ia
- **Assignees:** —
- **Criada em:** 2026-12-01 11:52:31 UTC
- **Atualizada em:** 2026-12-02 20:59:33 UTC
- **Fechada em:** 2026-12-02 20:59:33 UTC

#### Descrição

Parent: #49. Depende de IA.0 e de #17 (opt-in de marketing).

## Proposta
- **Mensagens de WhatsApp:** rascunhos de reativação, aviso de cardápio novo e lembrete de pagamento a partir dos `ModeloMensagem` e do contexto do cliente. O envio é manual por `wa.me` (o automático é F2.4).
- **Descrições de produto e cardápio** para a vitrine no tom da marca (termos de marca da ADR 0013).

## Regras
- Só clientes com opt-in de marketing entram em mensagens de marketing.
- Guardrail: nunca gerar alegações "fit/light/diet" ou de saúde, nem valores nutricionais (seção 16.2); filtro de termos proibidos e revisão humana.
- Dados do cliente enviados ao provedor limitados ao mínimo.

## Aceite
Rascunhos editáveis; teste do filtro de termos; teste de que cliente sem opt-in não entra em lote.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:59:02 UTC

Consolidada em #107 ([Entrega] IA assistiva Fase 3). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #59 — IA.9 — Nutrição assistida: vínculo com a TACO e combinação de macros (RF-105/RF-1004; F3)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/59
- **Autor:** augustolorencatto
- **Labels:** enhancement, fase-3, ia
- **Assignees:** —
- **Criada em:** 2026-12-01 11:52:35 UTC
- **Atualizada em:** 2026-12-02 20:59:34 UTC
- **Fechada em:** 2026-12-02 20:59:34 UTC

#### Descrição

Parent: #49. Depende de F2.6 e de consentimento sensível (seção 16.1).

## Proposta
- **Vínculo insumo ↔ TACO:** busca fuzzy ou semântica que ordena candidatos; o produtor confirma e pode editar os macros.
- **Combinação de marmitas para a meta de macros do cliente (RF-1004):** problema de otimização resolvido por **solver determinístico**; a IA só interpreta preferências em linguagem natural ("sem lactose, mais proteína") e explica o resultado.

## Regras
Dado de saúde só com consentimento específico; minimização; aviso de estimativa. Sem alegações automáticas.

## Aceite
Testes determinísticos do solver; vínculo sempre confirmado por humano; testes de isolamento e de consentimento.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:59:02 UTC

Consolidada em #107 ([Entrega] IA assistiva Fase 3). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #60 — IA.10 — Pergunte aos seus dados: assistente de consulta (exploratório; F3)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/60
- **Autor:** augustolorencatto
- **Labels:** enhancement, fase-3, ia
- **Assignees:** —
- **Criada em:** 2026-12-01 11:56:11 UTC
- **Atualizada em:** 2026-12-02 20:59:35 UTC
- **Fechada em:** 2026-12-02 20:59:35 UTC

#### Descrição

Parent: #49. Depende de IA.0 e F2.8. É a proposta de **maior risco**: começar por um spike.

## Proposta
Perguntas em linguagem natural ("quanto vendi de brigadeiro em novembro?", "qual produto tem a menor margem?") respondidas escolhendo entre **ferramentas pré-definidas**: funções somente leitura dos services, com `prismaDoTenant`, parâmetros validados por Zod. **Nunca SQL livre.**

## Regras
- Respeita papéis (D45/D50): Cozinha não vê custo, margem ou dados de pagamento.
- Toda resposta cita a fonte (filtro e tela de origem) e mostra os números calculados pelo serviço.
- Testes de isolamento entre tenants e de injeção de prompt (campos de texto livre de clientes e pedidos com instruções).
- Limites de uso e custo (IA.0).

## Aceite
Spike com 10 perguntas reais, sem vazamento e sem alucinação de números; decisão registrada sobre seguir ou não.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:59:04 UTC

Consolidada em #107 ([Entrega] IA assistiva Fase 3). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #67 — F2.6.1 — Base TACO e vínculo nutricional (RF-105)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/67
- **Autor:** Alorencatto
- **Labels:** —
- **Assignees:** —
- **Criada em:** 2026-12-02 14:04:20 UTC
- **Atualizada em:** 2026-12-02 20:25:56 UTC
- **Fechada em:** 2026-12-02 20:25:56 UTC

#### Descrição

Parte da #43. Implementar após verificar com NEPA/Unicamp os termos de uso e redistribuição da TACO. Importador versionado e idempotente em AlimentoReferencia, busca e vínculo ao insumo, override por 100 g, equivalência explícita para ml/un. Aceite: origem e versão rastreáveis, dados incompletos não viram zero, testes de importação e isolamento. Fonte: docs/produto-saas.md, seção 22.5.3.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:25:55 UTC

Implementado e entregue no PR #78: https://github.com/Alorencatto/pratio/pull/78

---

### #68 — F2.6.2 — Macros de receitas e produtos (RF-209/RF-1001)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/68
- **Autor:** Alorencatto
- **Labels:** —
- **Assignees:** —
- **Criada em:** 2026-12-02 14:04:21 UTC
- **Atualizada em:** 2026-12-02 20:25:59 UTC
- **Fechada em:** 2026-12-02 20:25:59 UTC

#### Descrição

Parte da #43; depende da base RF-105. Calcular em lib/domain/ receitas, sub-receitas e produtos por unidade vendida e por 100 g pronto, com rendimento, perdas e cocção conforme seção 10.7. Mostrar insumos faltantes e estado incompleto; recálculo ao editar composição ou nutrientes. Aceite: casos numéricos fixos, permissões do módulo NUTRICAO, isolamento de tenant e testes de recálculo.

#### Comentários (2)

**Alorencatto** · 2026-12-02 14:44:12 UTC

Prioridade elevada pelo teste local. Esta issue cobre calorias e macros; vitaminas/minerais ficam na #72, dependente desta base. Ver seção 22.5.3 atualizada.

**Alorencatto** · 2026-12-02 20:25:58 UTC

Implementado e entregue no PR #78: https://github.com/Alorencatto/pratio/pull/78

---

### #69 — F2.6.3 — Ingredientes e alergênicos revisáveis (RF-212)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/69
- **Autor:** Alorencatto
- **Labels:** —
- **Assignees:** —
- **Criada em:** 2026-12-02 14:04:23 UTC
- **Atualizada em:** 2026-12-02 20:26:02 UTC
- **Fechada em:** 2026-12-02 20:26:02 UTC

#### Descrição

Parte da #43; depende do cadastro nutricional. Derivar ingredientes e união de alergênicos, permitir revisão explícita e auditada pelo produtor; contemplar ingredientes compostos e contaminação cruzada, sem interpretar lista vazia como ausência comprovada. Aceite: atualização propagada a produto, testes de isolamento e de informação faltante; revisar RDC 727/2022.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:26:02 UTC

Implementado e entregue no PR #78: https://github.com/Alorencatto/pratio/pull/78

---

### #70 — F2.6.4 — Ficha PDF e etiqueta nutricional (RF-210/211/1002)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/70
- **Autor:** Alorencatto
- **Labels:** —
- **Assignees:** —
- **Criada em:** 2026-12-02 14:04:24 UTC
- **Atualizada em:** 2026-12-02 20:26:05 UTC
- **Fechada em:** 2026-12-02 20:26:05 UTC

#### Descrição

Parte da #43; depende de RF-105, RF-209/RF-1001 e RF-212. Ficha técnica PDF, etiqueta monocromática térmica e vitrine nutricional opcional. Antes da tabela de rótulo, mapear RDC 429/2020, IN 75/2020 e RDC 727/2022: campos adicionais aos seis nutrientes atuais, porções, %VD, arredondamento, alergênicos e legibilidade. Informação incompleta não se apresenta como rótulo pronto. Aceite: PDF em tamanho real, mobile/desktop, autorização, isolamento e aviso de estimativa/revisão do produtor.

#### Comentários (2)

**Alorencatto** · 2026-12-02 14:44:13 UTC

A etiqueta só entra após base #67, cálculo #68, micronutrientes #72 e alergênicos #69. Mapear campos regulatórios adicionais; seis nutrientes atuais não bastam para rótulo completo. Ver seção 22.5.3 atualizada.

**Alorencatto** · 2026-12-02 20:26:04 UTC

Implementado e entregue no PR #78: https://github.com/Alorencatto/pratio/pull/78

---

### #72 — F2.6.3 — Vitaminas e minerais com cobertura explícita (RF-1005)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/72
- **Autor:** Alorencatto
- **Labels:** —
- **Assignees:** —
- **Criada em:** 2026-12-02 14:43:40 UTC
- **Atualizada em:** 2026-12-02 20:26:08 UTC
- **Fechada em:** 2026-12-02 20:26:08 UTC

#### Descrição

Parte da #43; depende de #67 e #68. Importar vitaminas/minerais disponíveis da fonte nutricional aprovada, preservando versão, unidade e proveniência; ampliar modelos de referência e insumo apenas para nutrientes suportados. Calcular por receita e produto, por porção e por 100 g, respeitando rendimento e cocção. Dado ausente não é zero: exibir cobertura/incompletude por nutriente. Não apresentar alegação de saúde automática. Aceite: casos numéricos determinísticos, unidade/conversão, ausência de dados, recálculo, permissão NUTRICAO e isolamento entre tenants. RF-1005, docs/produto-saas.md seções 5.11, 10.7 e 22.5.3.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:26:07 UTC

Implementado e entregue no PR #78: https://github.com/Alorencatto/pratio/pull/78

---

### #73 — UX — Autocomplete em referências entre cadastros (RF-011)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/73
- **Autor:** Alorencatto
- **Labels:** —
- **Assignees:** —
- **Criada em:** 2026-12-02 14:43:42 UTC
- **Atualizada em:** 2026-12-02 20:58:17 UTC
- **Fechada em:** 2026-12-02 20:58:17 UTC

#### Descrição

Relato do teste local: relações entre entidades são selecionadas por listas simples. Substituir escolhas de insumo, receita, produto, cliente, fornecedor e referência nutricional por busca/autocomplete Astryx com identificação pelo ID; auditar editores, pedidos, cardápios, compras e demais formulários. Preservar Selector para enums curtos (status, tipo, unidade), que não são referências. Aceite: busca por nome, seleção/reabertura, vazio e erro, opções paginadas quando necessário, teclado e mobile, autorização/tenant no servidor. RF-011, docs/produto-saas.md seções 5.1, 21 e 22.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:57:53 UTC

Consolidada em #100 ([Entrega] Pedidos no dia a dia). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #74 — UX — Acesso visível à vitrine e compartilhamento (RF-312/RF-302)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/74
- **Autor:** Alorencatto
- **Labels:** —
- **Assignees:** —
- **Criada em:** 2026-12-02 14:43:43 UTC
- **Atualizada em:** 2026-12-02 20:58:14 UTC
- **Fechada em:** 2026-12-02 20:58:14 UTC

#### Descrição

Relato do teste local: a vitrine já existe em /{slug} e o link aparece nos cardápios publicados, porém é difícil encontrá-lo. Criar acesso permanente e identificável no painel/configuração ou navegação, com Abrir, Copiar link e Compartilhar, inclusive estado sem cardápio publicado com orientação para publicar. Não expor slug de outro tenant; tratar tenant suspenso e vitrine indisponível. Aceite: encontrar o link em desktop/mobile em até dois passos, URL correta, cópia e abertura, testes de estado publicado/não publicado e isolamento. RF-312 complementa RF-302.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:57:49 UTC

Consolidada em #99 ([Entrega] Ativação e crescimento). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #75 — UX — Preferência de tema Sistema/Claro/Escuro com marca (RF-012)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/75
- **Autor:** Alorencatto
- **Labels:** —
- **Assignees:** —
- **Criada em:** 2026-12-02 14:43:45 UTC
- **Atualizada em:** 2026-12-02 20:58:21 UTC
- **Fechada em:** 2026-12-02 20:58:21 UTC

#### Descrição

Relato do teste local: Theme usa mode=system e a cor do tenant já é aplicada, mas não há controle visível da preferência. Expor escolha Sistema/Claro/Escuro no painel, persistir por usuário/navegador, renderizar no SSR sem flash e verificar tokens de marca/contraste nos dois modos. A vitrine hoje é clara por decisão D17; manter esse escopo explícito ou registrar ADR se alterar. Aceite: troca imediata, preferência após reload e login, sistema acompanha SO, contraste e marca em mobile/desktop, sem afetar outros tenants. RF-012, seções 5.1 e 21.7.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:57:56 UTC

Consolidada em #101 ([Entrega] UX e acessibilidade). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #76 — F2.6 posterior — Perfil nutricional do cliente (RF-705)

- **Estado:** OPEN
- **URL:** https://github.com/Alorencatto/pratio/issues/76
- **Autor:** Alorencatto
- **Labels:** —
- **Assignees:** —
- **Criada em:** 2026-12-02 14:44:22 UTC
- **Atualizada em:** 2026-12-04 09:19:50 UTC

#### Descrição

Desdobramento da #43, posterior à entrega de TACO/macros/etiquetas. Registrar objetivo e metas nutricionais do cliente somente com consentimento sensível específico (seção 16.1), minimização, revogação, acesso por papel e exclusão. Não é pré-requisito para RF-105/209/1001/1005/211. Aceite: isolamento entre tenants, nenhum perfil sem consentimento, tratamento de revogação, UI e testes de autorização. Fonte: docs/produto-saas.md, RF-705.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:58:48 UTC

Consolidada em #105 ([Entrega] Pro e plataforma). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #79 — CI — main vermelha: lint max-lines em checkout-publico.tsx e Node 22 × 24 (seção 22.7)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/79
- **Autor:** Alorencatto
- **Labels:** bug
- **Assignees:** —
- **Criada em:** 2026-12-02 20:36:30 UTC
- **Atualizada em:** 2026-12-02 20:57:27 UTC
- **Fechada em:** 2026-12-02 20:57:27 UTC

#### Descrição

## Contexto
O workflow `CI` falha na `main` desde o merge do PR #77 (runs de 02/12 nos commits `4f3bb4d` e `2eff43b`). O job **Lint, tipos, testes e build** para no passo Lint e por isso typecheck, unit, isolamento, build e E2E nem rodam:

```
components/cardapios/checkout-publico.tsx
  320:1  warning  File has too many lines (328). Maximum allowed is 300  max-lines
✖ 1 problem (0 errors, 1 warning) — eslint --max-warnings=0
```

O PR #77 também falhou no CI (run do commit `28ab310`) e foi mesclado assim. Além disso, `package.json` declara `engines.node = 22.x` e o CI usa `node-version: 24` (aviso `Unsupported engine` no log).

## Tarefas
- Dividir `components/cardapios/checkout-publico.tsx` (349 linhas no arquivo) em componentes menores, sem mudar comportamento (RF-303, RF-304, RF-413).
- Alinhar a versão do Node entre `engines`, CI e Vercel (escolher uma e registrar).
- Revisar arquivos perto do limite para não quebrar a próxima PR: `lib/services/nutricao.ts` (310), `components/receitas/formulario-receita.tsx` (307), `components/produtos/formulario-produto.tsx` (306), `lib/services/insumos.ts` (303) contam linhas físicas; o ESLint conta sem brancos/comentários.
- Proteger a `main`: exigir o check `Lint, tipos, testes e build` antes do merge (configuração do repositório, feita pelo dono).

## Aceite
- Run do `CI` verde na `main` no job de qualidade.
- Nenhum `eslint-disable` novo para `max-lines`.
- Versão do Node única e documentada.

## Referências
`docs/produto-saas.md` seções 6 e 22.7; `AGENTS.md` regra 10; plano em ondas (Onda 0).

## Padrão do PR
Seguir `AGENTS.md`: `prismaDoTenant(tenantId)` com tenant da sessão, Zod na entrada, UI só Astryx (sem tags cruas nem `style`), componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`, Conventional Commits citando o RF, teste de isolamento em endpoint novo e `docs/rastreabilidade.md` atualizado. Pronto = `pnpm lint`, `typecheck`, `test:unit`, `test:isolamento` e `test:e2e` verdes no CI.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:57:05 UTC

Consolidada em #95 ([Entrega] Base verde). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #80 — E2E — 6 falhas e 2 testes instáveis na main (S9.5; RF-002, RF-110, RF-402, RF-408, RF-601/603, RF-701–703)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/80
- **Autor:** Alorencatto
- **Labels:** bug
- **Assignees:** —
- **Criada em:** 2026-12-02 20:36:41 UTC
- **Atualizada em:** 2026-12-02 20:57:27 UTC
- **Fechada em:** 2026-12-02 20:57:27 UTC

#### Descrição

Parte da #31 (S9.5). Depende da #79 (CI verde no job de qualidade), porque o job E2E só roda depois dele.

## Evidência
Último run em que o E2E chegou a rodar na `main` (commit `e0ecd00`, 02/12, antes do PR #77): **89 passaram, 6 falharam, 2 instáveis, 11 pulados** (6,7 min).

Falhas:
- `[desktop]` e `[mobile]` `tests/e2e/clientes-entregas.spec.ts:12` — checkout público com entrega e consentimento → cliente → histórico → agenda. No setup do teste (linha 33, `atualizaNegocio`), a atualização do negócio devolve `VALIDACAO` com `descricao`, `email`, `telefone`, `whatsapp`, `corPrimaria`, `termos`, `politicasComerciais`, `chavePix`, `pixNomeRecebedor`, `pixCidadeRecebedor`, `horarioCorte` como `undefined`; provável payload parcial no teste contra uma rota que exige o objeto completo.
- `[desktop]` e `[mobile]` `tests/e2e/insumos.spec.ts:53` — RF-110 preços em lote.
- `[desktop]` `tests/e2e/pedidos.spec.ts:53` — cancelar com motivo e duplicar (RF-408).
- `[mobile]` `tests/e2e/pedidos.spec.ts:117` — kanban vira abas com contagem (RF-402); `strict mode violation: getByText('Nenhum pedido confirmado') resolved to 2 elements`.

Instáveis: `tests/e2e/autenticacao.spec.ts:100` e `:112` (renovação silenciosa e renovação no cliente, RF-002).

O PR #77 mudou o kanban (ações rápidas com desfazer) e o checkout; o E2E não foi validado nele. Reavaliar depois do CI verde.

## Tarefas
- Rodar o E2E na `main` atual e listar falhas reais.
- Corrigir a causa (teste ou produto). Corrigir produto só com teste que prove o bug; seletor ambíguo se resolve no teste com escopo.
- Tirar a instabilidade da renovação de sessão (espera determinística, sem `waitForTimeout`).
- Cobrir com E2E as entregas do #77: desfazer no kanban (5 s), stepper de 44 px e checkout.

## Aceite
- Job **E2E (Playwright, mobile e desktop)** verde em 3 runs seguidos na `main`, sem `retries` novos.
- Relatório no PR com antes e depois.

## Referências
#31, `docs/produto-saas.md` seções 6 e 22.7; plano em ondas (Onda 0).

## Padrão do PR
Seguir `AGENTS.md`: `prismaDoTenant(tenantId)` com tenant da sessão, Zod na entrada, UI só Astryx (sem tags cruas nem `style`), componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`, Conventional Commits citando o RF, teste de isolamento em endpoint novo e `docs/rastreabilidade.md` atualizado. Pronto = `pnpm lint`, `typecheck`, `test:unit`, `test:isolamento` e `test:e2e` verdes no CI.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:57:05 UTC

Consolidada em #95 ([Entrega] Base verde). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #81 — Docs — rastreabilidade e ADR do PR #77: PWA (D11), rate limit em Postgres e eventos de produto

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/81
- **Autor:** Alorencatto
- **Labels:** documentation, decisao
- **Assignees:** —
- **Criada em:** 2026-12-02 20:36:43 UTC
- **Atualizada em:** 2026-12-02 20:57:27 UTC
- **Fechada em:** 2026-12-02 20:57:27 UTC

#### Descrição

## Contexto
O PR #77 entrou na `main` em 02/12 com itens que não constam em `docs/rastreabilidade.md` e sem ADR:
- **PWA:** `app/manifest.ts`, `public/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `scripts/gerar-icones.mjs`. A seção 19 ainda diz D11 = PWA na F3 e a #33 exige aprovação, ADR e revisão de D11/seção 14 antes de implementar. O manifest não referencia o ícone maskable nem os atalhos Hoje/Novo pedido/Pedidos pedidos pela #33.
- **Rate limit em Postgres:** `lib/domain/rate-limit.ts`, `lib/services/plataforma/rate-limit.ts`, `lib/http/rate-limit-postgres-helper.ts`, usado em `app/api/auth/cadastro` e `app/api/public/[slug]/pedidos`.
- **Eventos de produto:** model `EventoProduto` e `lib/services/eventos.ts` (migration `20261202160000_eventos_rate_limit`), chamado em cadastro, produtos, publicação de cardápio e pedidos. A #37 pedia ADR antes de tabela nova.
- **UX:** resumo de erros, calculadora fixa, stepper 44 px, og:image, ações rápidas com desfazer.

## Tarefas
- Linhas novas em `docs/rastreabilidade.md` (RF → arquivos → testes) para os itens acima.
- ADR do PWA: registrar a decisão do dono sobre D11 (aprovar a antecipação da instalabilidade ou reverter) e atualizar seção 19/14. Sem decisão, não mexer no código.
- ADR curta sobre a tabela `EventoProduto` × eventos em `AuditLog` (ADR 0030) e o rate limit em Postgres × memória; a consolidação em si fica na issue de arquitetura.
- Comentar na #33 e na #37 o que já está na `main`.

## Aceite
Rastreabilidade cobre todos os arquivos novos do #77; ADRs aceitas pelo dono; seção 19 coerente com o código.

## Referências
PR #77; #33; #37; `AGENTS.md` regras 3 e 12; plano em ondas (Onda 0).

## Padrão do PR
Seguir `AGENTS.md`: `prismaDoTenant(tenantId)` com tenant da sessão, Zod na entrada, UI só Astryx (sem tags cruas nem `style`), componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`, Conventional Commits citando o RF, teste de isolamento em endpoint novo e `docs/rastreabilidade.md` atualizado. Pronto = `pnpm lint`, `typecheck`, `test:unit`, `test:isolamento` e `test:e2e` verdes no CI.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:57:07 UTC

Consolidada em #95 ([Entrega] Base verde). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #82 — Arquitetura — consolidar telemetria (AuditLog × EventoProduto) e rate limit (memória × Postgres) duplicados (seção 17, NFR 6)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/82
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-02 20:36:56 UTC
- **Atualizada em:** 2026-12-02 20:57:28 UTC
- **Fechada em:** 2026-12-02 20:57:28 UTC

#### Descrição

## Contexto
Na `main` existem hoje duas implementações para cada tema:
- **Telemetria:** a #37 (ADR 0030) grava `eventoProduto` em `AuditLog` (`lib/services/onboarding.ts`, `listas-compras.ts`, `pagamentos-de-pedido.ts`) e alimenta `lib/services/plataforma/metricas-do-produto.ts`. O PR #77 criou a tabela `EventoProduto` e `lib/services/eventos.ts` (`registrarEvento`) para cadastro, produto, cardápio e pedido. As métricas da seção 17 podem contar em dobro ou ler só uma das fontes.
- **Rate limit:** `lib/auth/rate-limit.ts` (`limitar`, em memória por instância) protege login, renovar, convites, e-mails e logo; o Postgres (`verificarRateLimit`) protege só cadastro e checkout público. Em memória o limite zera a cada deploy e não vale entre instâncias da Vercel.

## Tarefas
- Escolher uma fonte de eventos (ADR na #81), migrar os emissores e ajustar `metricas-do-produto.ts`. Sem PII; idempotente; sem bloquear a resposta.
- Um único rate limit (Postgres, chave por rota + IP e, no checkout, por slug + telefone) para todas as rotas que hoje usam `limitar`. Limpeza de registros antigos.
- Testes: unitários do domínio, integração do serviço, isolamento por tenant e um teste que prove o limite entre duas instâncias (duas conexões).

## Aceite
Cada evento da seção 17 é emitido uma vez e lido de um lugar; o backoffice mostra os mesmos números de antes; nenhuma rota usa o limite em memória.

## Dependências
#81 (docs e ADR do #77). Relacionadas: #37, #28.

## Referências
`docs/produto-saas.md` seções 6, 16 e 17; ADR 0030; Page do plano de UX e system design: https://cursor.com/canvas/store-c2fcf1f0-0a1c-4356-868f-ff609ee37633/2b4d6c4d-5514-4e03-9d36-8b14ab98287a

## Padrão do PR
Seguir `AGENTS.md`: `prismaDoTenant(tenantId)` com tenant da sessão, Zod na entrada, UI só Astryx (sem tags cruas nem `style`), componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`, Conventional Commits citando o RF, teste de isolamento em endpoint novo e `docs/rastreabilidade.md` atualizado. Pronto = `pnpm lint`, `typecheck`, `test:unit`, `test:isolamento` e `test:e2e` verdes no CI.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:57:08 UTC

Consolidada em #95 ([Entrega] Base verde). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #83 — Nutrição — base nutricional autorizada: destravar a TACO (ADR 0036) ou fonte alternativa (RF-105, D8)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/83
- **Autor:** Alorencatto
- **Labels:** fase-2, decisao
- **Assignees:** —
- **Criada em:** 2026-12-02 20:36:59 UTC
- **Atualizada em:** 2026-12-02 20:57:29 UTC
- **Fechada em:** 2026-12-02 20:57:29 UTC

#### Descrição

## Contexto
A F2.6 (#43, PR #78) entregou catálogo nutricional versionado, vínculo ao insumo, macros, vitaminas, alergênicos, ficha PDF e etiqueta. Mas a ADR 0036 deixa a **importação real da TACO bloqueada** até haver confirmação escrita do NEPA/UNICAMP para uso em SaaS comercial. Sem base real, o produtor só consegue macros sobrescrevendo à mão cada insumo, e o diferencial de marmita fit (nutrição com etiqueta, que nenhum concorrente pesquisado anuncia) não chega ao usuário.

## Tarefas
- Dono do produto: pedir a autorização ao NEPA (`taco@unicamp.br`) com os cinco pontos da ADR 0036 e registrar a resposta.
- Em paralelo, avaliar fonte alternativa com licença clara para uso comercial (ex.: TBCA/USP, base própria a partir de rótulos com OCR da #52, entrada manual guiada) e registrar em ADR.
- Com a fonte aprovada: importar pelo importador existente (`lib/services/plataforma/importacao-nutricional.ts`), com atribuição visível na UI e na ficha.
- Fluxo sem base: tornar a entrada manual por 100 g rápida (copiar do rótulo do fornecedor) e explicar por que o campo está vazio.

## Aceite
Decisão D8 registrada na seção 19; uma fonte importada com versão e atribuição; teste do importador com amostra real autorizada; nenhum dado sem licença no repositório.

## Referências
ADR 0036, ADR 0037, #36 (D8), #43, #52; Page de concorrentes (lacuna da marmita fit): https://cursor.com/canvas/store-c2fcf1f0-0a1c-4356-868f-ff609ee37633/fbec14f3-156b-4817-9fc2-4e3559f27eb4

## Padrão do PR
Seguir `AGENTS.md`: `prismaDoTenant(tenantId)` com tenant da sessão, Zod na entrada, UI só Astryx (sem tags cruas nem `style`), componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`, Conventional Commits citando o RF, teste de isolamento em endpoint novo e `docs/rastreabilidade.md` atualizado. Pronto = `pnpm lint`, `typecheck`, `test:unit`, `test:isolamento` e `test:e2e` verdes no CI.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:57:10 UTC

Consolidada em #96 ([Entrega] Módulo nutricional). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #84 — Vitrine — tabela nutricional e alérgenos no cardápio público quando o produto permitir (RF-1002, RF-212)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/84
- **Autor:** Alorencatto
- **Labels:** enhancement, fase-2
- **Assignees:** —
- **Criada em:** 2026-12-02 20:37:13 UTC
- **Atualizada em:** 2026-12-02 20:57:30 UTC
- **Fechada em:** 2026-12-02 20:57:30 UTC

#### Descrição

## Contexto
`lib/services/vitrine-publica.ts` já devolve `nutricao` por item (só quando `exibirNutricional` e o cálculo está `COMPLETO`), mas nenhum componente de `components/cardapios/` renderiza esse dado. O cliente final da marmita fit não vê macros nem alergênicos na vitrine, que é o argumento de venda contra MARMITAS e Marmita Certa.

## Tarefas
- No card do produto da vitrine: resumo curto (kcal, proteína, carboidrato, gordura por porção) e ação "Ver tabela nutricional" que abre a tabela completa (por porção e por 100 g, %VD quando houver) em BottomSheet/Dialog Astryx.
- Alergênicos revisados (RF-212) no mesmo lugar, com o texto regulatório da etiqueta; nunca mostrar alergênico não revisado.
- Aviso de valores estimados; nenhuma alegação "fit/light/diet" gerada.
- Toggle "Mostrar na vitrine" já existe no produto (`exibirNutricional`): conferir que fica claro no formulário.
- Sem custo, margem ou dado interno no payload público (teste).

## Aceite
E2E mobile: produto com cálculo completo mostra macros e tabela; produto incompleto ou com toggle desligado não mostra nada; teste de isolamento do endpoint público; contraste AA e alvos ≥ 44 px.

## Dependências
#83 (base nutricional com dados reais) para valor de produção; o código pode ser entregue antes com dados manuais.

## Referências
RF-1002, RF-212, ADR 0037; Page de concorrentes: https://cursor.com/canvas/store-c2fcf1f0-0a1c-4356-868f-ff609ee37633/fbec14f3-156b-4817-9fc2-4e3559f27eb4

## Padrão do PR
Seguir `AGENTS.md`: `prismaDoTenant(tenantId)` com tenant da sessão, Zod na entrada, UI só Astryx (sem tags cruas nem `style`), componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`, Conventional Commits citando o RF, teste de isolamento em endpoint novo e `docs/rastreabilidade.md` atualizado. Pronto = `pnpm lint`, `typecheck`, `test:unit`, `test:isolamento` e `test:e2e` verdes no CI.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:57:12 UTC

Consolidada em #96 ([Entrega] Módulo nutricional). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #85 — Planos — revisar Grátis, Essencial e Pro frente a Engrenou, Dora e Confe.it (seção 13, D3)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/85
- **Autor:** Alorencatto
- **Labels:** decisao
- **Assignees:** —
- **Criada em:** 2026-12-02 20:37:15 UTC
- **Atualizada em:** 2026-12-02 20:57:38 UTC
- **Fechada em:** 2026-12-02 20:57:38 UTC

#### Descrição

## Contexto
Pesquisa de 02/12/2026 (Page abaixo): Engrenou dá grátis até 20 encomendas com receitas ilimitadas; Dora On cobra R$ 79/mês no anual com Pix e cartão integrados; Confe.it e Engrenou cobram R$ 39,90 e R$ 39,50. Hoje o Grátis do Pratio limita 15 produtos (seção 13 e seed) e o Essencial a R$ 39,90 empata no preço. O Pro (R$ 79–99) segue fora de venda.

## Proposta a decidir (hipóteses)
- Grátis: 30 pedidos/mês, **produtos e receitas sem limite** (calculadora como porta de entrada); limitar por pedidos e módulos.
- Essencial: manter R$ 39,90 com produção, lista de compras e Pix estático; anual com 2 meses grátis.
- Pro: só vender com nutrição na vitrine, assinatura de cliente e Pix automático prontos; testar R$ 79 antes de R$ 99.
- Sem comissão por pedido; repassar só o custo do Pix dinâmico.
- Trial de 14 dias sem cartão (manter).

## Tarefas
- Dono do produto decide e registra na seção 13/19 e em ADR (complementa a ADR 0034).
- Depois da decisão: ajustar `lib/config/planos.ts`, seed e limites (RF-007) com testes 79/80/100% e downgrade; textos da tela de plano e do cadastro.

## Aceite
Decisão registrada; limites do código iguais aos do documento; nenhum dado apagado em mudança de plano; E2E de limite verde.

## Referências
Seção 13, ADR 0033, ADR 0034, #24, #36 (D3); Page de concorrentes (seção Preço e planos): https://cursor.com/canvas/store-c2fcf1f0-0a1c-4356-868f-ff609ee37633/fbec14f3-156b-4817-9fc2-4e3559f27eb4

## Padrão do PR
Seguir `AGENTS.md`: `prismaDoTenant(tenantId)` com tenant da sessão, Zod na entrada, UI só Astryx (sem tags cruas nem `style`), componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`, Conventional Commits citando o RF, teste de isolamento em endpoint novo e `docs/rastreabilidade.md` atualizado. Pronto = `pnpm lint`, `typecheck`, `test:unit`, `test:isolamento` e `test:e2e` verdes no CI.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:57:19 UTC

Consolidada em #97 ([Entrega] Planos e cobrança SaaS). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #86 — Ativação — kit inicial por tipo de operação e primeiro produto em 2 minutos (RF-003; RF novo)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/86
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-02 20:37:17 UTC
- **Atualizada em:** 2026-12-02 20:58:13 UTC
- **Fechada em:** 2026-12-02 20:58:13 UTC

#### Descrição

## Contexto
O Engrenou abre com 323 receitas prontas. No Pratio o produtor começa com tela vazia e precisa cadastrar insumo → receita → produto em três telas antes do primeiro preço. A seção 17 pede tempo até o primeiro cardápio ≤ 30 min e ≥ 80% dos produtos com custo.

## Tarefas
- Registrar o RF novo na seção 5 (ex.: "kit inicial") e ADR curto antes de codar (regra 3).
- Kit opcional por tipo de operação (marmita fit, marmita tradicional, doces): insumos comuns com unidade e embalagem típicas, sem preço inventado (preço em branco, destacado para preencher), 3 a 5 receitas modelo. Aplicação idempotente, desfazível, por tenant.
- Assistente "primeiro produto": nome → ingredientes (cria insumo ao digitar) → rendimento → preço sugerido, usando os services existentes (RF-101, RF-201, RF-203, RF-205).
- Oferecer no onboarding (RF-003) e no estado vazio de Produtos.
- Evento de produto `kit_aplicado` (sem PII) para medir ativação.

## Aceite
Teste de integração: aplicar kit duas vezes não duplica; isolamento entre tenants; E2E mobile do cadastro ao primeiro preço sugerido em até 2 minutos de interação; nenhum preço de exemplo vira custo real sem confirmação.

## Referências
RF-003, seção 17, seção 18 (onboarding difícil); #51 (IA.1, importação assistida) é complementar; Page de concorrentes: https://cursor.com/canvas/store-c2fcf1f0-0a1c-4356-868f-ff609ee37633/fbec14f3-156b-4817-9fc2-4e3559f27eb4; Page do plano de UX: https://cursor.com/canvas/store-c2fcf1f0-0a1c-4356-868f-ff609ee37633/2b4d6c4d-5514-4e03-9d36-8b14ab98287a

## Padrão do PR
Seguir `AGENTS.md`: `prismaDoTenant(tenantId)` com tenant da sessão, Zod na entrada, UI só Astryx (sem tags cruas nem `style`), componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`, Conventional Commits citando o RF, teste de isolamento em endpoint novo e `docs/rastreabilidade.md` atualizado. Pronto = `pnpm lint`, `typecheck`, `test:unit`, `test:isolamento` e `test:e2e` verdes no CI.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:57:48 UTC

Consolidada em #99 ([Entrega] Ativação e crescimento). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #87 — Pedidos — aviso de pedido novo da vitrine: e-mail, contador na navegação e atualização (RF novo)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/87
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-02 20:37:21 UTC
- **Atualizada em:** 2026-12-02 20:58:18 UTC
- **Fechada em:** 2026-12-02 20:58:18 UTC

#### Descrição

## Contexto
Pedido feito na vitrine não avisa o produtor: ele só descobre ao abrir Pedidos ou Hoje. Concorrentes de cardápio (Anota AI, Goomer) avisam na hora. WhatsApp automático (RF-407, #41) é F2/Pro.

## Tarefas
- Registrar o RF na seção 5 antes de codar.
- E-mail imediato ao Dono/Gerente quando entra pedido pela vitrine (envio fora do caminho da resposta, com `after()`; sem dado sensível além do necessário), com opção de desligar em Configurações.
- Contador de pedidos novos não vistos na navegação (barra inferior e menu lateral).
- Atualização a cada 60 s em Hoje e Pedidos enquanto a aba está visível, e botão de atualizar óbvio no celular.
- Preparar o ponto de extensão para push quando o PWA tiver notificações (F3).

## Aceite
Teste de integração do envio (Mailpit no CI); contador zera ao abrir o pedido; isolamento entre tenants; E2E: pedido na vitrine aparece no painel sem recarregar.

## Referências
RF-303, RF-402, RF-406, #41; Page do plano de UX (onda 2, "Aviso de pedido novo"): https://cursor.com/canvas/store-c2fcf1f0-0a1c-4356-868f-ff609ee37633/2b4d6c4d-5514-4e03-9d36-8b14ab98287a

## Padrão do PR
Seguir `AGENTS.md`: `prismaDoTenant(tenantId)` com tenant da sessão, Zod na entrada, UI só Astryx (sem tags cruas nem `style`), componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`, Conventional Commits citando o RF, teste de isolamento em endpoint novo e `docs/rastreabilidade.md` atualizado. Pronto = `pnpm lint`, `typecheck`, `test:unit`, `test:isolamento` e `test:e2e` verdes no CI.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:57:53 UTC

Consolidada em #100 ([Entrega] Pedidos no dia a dia). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #88 — Pedidos — pedido manual rápido: repetir último pedido do cliente e data padrão (RF-401, RF-412)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/88
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-02 20:37:23 UTC
- **Atualizada em:** 2026-12-02 20:58:20 UTC
- **Fechada em:** 2026-12-02 20:58:20 UTC

#### Descrição

## Contexto
O pedido manual (RF-401) tem muitos campos; quem recebe pedido pelo WhatsApp precisa lançar em segundos. RF-412 já duplica um pedido aberto, mas não há "repetir o último pedido deste cliente" no formulário.

## Tarefas
- No formulário de pedido: ao escolher o cliente, oferecer "Repetir último pedido" (itens e quantidades, preços vigentes, nova data).
- Data padrão = próximo dia com cardápio publicado (ou amanhã), editável.
- Busca única de cliente e produto (usar o autocomplete da #73 quando estiver pronto).
- Formulário em uma coluna no celular, com o essencial primeiro e o resto em "Mais opções".

## Aceite
E2E mobile: cliente recorrente → repetir → salvar em até 3 toques além da confirmação; preços recalculados pelo domínio; isolamento entre tenants.

## Dependências
#73 (autocomplete) recomendado, não bloqueante.

## Referências
RF-401, RF-412; Page do plano de UX (onda 2, "Pedido manual em 3 toques"): https://cursor.com/canvas/store-c2fcf1f0-0a1c-4356-868f-ff609ee37633/2b4d6c4d-5514-4e03-9d36-8b14ab98287a

## Padrão do PR
Seguir `AGENTS.md`: `prismaDoTenant(tenantId)` com tenant da sessão, Zod na entrada, UI só Astryx (sem tags cruas nem `style`), componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`, Conventional Commits citando o RF, teste de isolamento em endpoint novo e `docs/rastreabilidade.md` atualizado. Pronto = `pnpm lint`, `typecheck`, `test:unit`, `test:isolamento` e `test:e2e` verdes no CI.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:57:54 UTC

Consolidada em #100 ([Entrega] Pedidos no dia a dia). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #89 — UX — integrar componentes do PR #77 que ficaram sem uso (resumo de erros, calculadora fixa, tempo no estágio, estados vazios, linha do tempo)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/89
- **Autor:** Alorencatto
- **Labels:** accessibility, enhancement
- **Assignees:** —
- **Criada em:** 2026-12-02 20:37:26 UTC
- **Atualizada em:** 2026-12-02 20:58:22 UTC
- **Fechada em:** 2026-12-02 20:58:22 UTC

#### Descrição

## Contexto
O PR #77 criou componentes que hoje não são importados por nenhuma tela da `main` (conferido com `git grep` em 02/12):
- `components/comuns/resumo-de-erros.tsx` (erros no padrão GOV.UK, item 1.7 do plano de UI). A descrição do PR cita arquivos que não existem no repo (`app/(auth)/cadastro/page.tsx`, `components/produtos/form-produto.tsx`, `components/pedidos/form-pedido.tsx`).
- `components/produtos/calculadora-fixa.tsx` (custo, sugerido e margem sempre visíveis, item 1.8).
- `components/hoje/tempo-no-estagio.tsx` (tempo no estágio no Hoje e no kanban, item 3.6).
- `components/comuns/empty-state-primeiro-uso.tsx` e `empty-state-filtro.tsx` (item 1.4).
- `components/cardapios/linha-do-tempo-pedido.tsx` (acompanhamento pós-checkout, item 2.7).

## Tarefas
- Ligar o resumo de erros nos formulários reais: cadastro e login (`components/auth/*`), onboarding, produto, receita, insumo, pedido, cliente e configurações. Validar no envio, mensagem no campo, foco no resumo.
- Usar a calculadora fixa em `formulario-produto.tsx` e no resumo de receita sem cobrir campos nem a navegação (WCAG 2.4.11).
- Tempo no estágio nos cards do Hoje e do kanban.
- Estados vazios: primeiro uso com uma ação; filtro vazio com "Limpar filtros".
- Linha do tempo na página de acompanhamento `app/(vitrine)/[slug]/pedido/[token]`.
- Apagar o que não for usado depois disso.

## Aceite
Nenhum componente órfão (`git grep` do nome mostra uso fora do próprio arquivo); E2E mobile de erro de formulário, calculadora visível com teclado aberto e acompanhamento; foco não encoberto.

## Referências
PR #77; Page do plano de UI (fases 1 a 3): https://cursor.com/canvas/store-c2fcf1f0-0a1c-4356-868f-ff609ee37633/bd5d38f9-007d-4bb4-8142-93b07b2f1bfe

## Padrão do PR
Seguir `AGENTS.md`: `prismaDoTenant(tenantId)` com tenant da sessão, Zod na entrada, UI só Astryx (sem tags cruas nem `style`), componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`, Conventional Commits citando o RF, teste de isolamento em endpoint novo e `docs/rastreabilidade.md` atualizado. Pronto = `pnpm lint`, `typecheck`, `test:unit`, `test:isolamento` e `test:e2e` verdes no CI.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:57:58 UTC

Consolidada em #101 ([Entrega] UX e acessibilidade). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #90 — UX — itens restantes da repaginação v2 (fases 1–3) e checklist WCAG 2.2

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/90
- **Autor:** Alorencatto
- **Labels:** accessibility, enhancement
- **Assignees:** —
- **Criada em:** 2026-12-02 20:37:47 UTC
- **Atualizada em:** 2026-12-02 20:58:23 UTC
- **Fechada em:** 2026-12-02 20:58:23 UTC

#### Descrição

## Contexto
O PR #77 cobriu parte do plano de repaginação (wordmark, banner, FAB, skip link, stepper de 44 px, og:image, checkout com labels e autocomplete, ações rápidas com desfazer no kanban, cards em produtos e receitas). Os itens abaixo não aparecem no diff do #77 e precisam ser conferidos na `main` antes de implementar (marcar como feito no PR se já estiverem):

- 1.1 Cards no celular também em insumos e clientes (`CartaoDeLista` só é usado em produtos e receitas).
- 1.2 Formulário de produto e receita sem o Salvar cobrir campos.
- 1.3 Pedido novo em uma coluna (ver também a #88).
- 1.5 Top bar e item Mais na navegação inferior.
- 1.6 Tokens de tipo e densidade no tema `pratio`.
- 2.1 Período da vitrine em pt-BR (nenhuma data ISO visível).
- 2.4 Carrinho fixo com CTA de contraste AA.
- 2.5 Checkout vazio com volta ao cardápio, nunca travar em "Carregando…".
- 3.2 Feedback otimista (copiar Pix, compartilhar, status) com toast.
- 3.3 Filtros de pedidos em BottomSheet no celular.
- 3.4 Atualizar Hoje e Pedidos com gesto ou botão óbvio.
- 3.5 Acessibilidade AA amostrada: um `main`, foco visível e não encoberto, alvos 44/24 px, contraste.
- Checklist de PR do plano (Nielsen, WCAG 2.2 2.5.8/2.4.7/2.4.11, formulários, checkout).

## Aceite
Cada item fechado com captura mobile (Pixel 7) e desktop no PR; E2E de não sobreposição; contraste medido. Um PR por grupo de telas para evitar conflito.

## Referências
Page do plano de UI: https://cursor.com/canvas/store-c2fcf1f0-0a1c-4356-868f-ff609ee37633/bd5d38f9-007d-4bb4-8142-93b07b2f1bfe; `docs/superpowers/specs/2026-12-02-repaginacao-ui_6a1e.md`; seções 12 e 21; #31 (acessibilidade).

## Padrão do PR
Seguir `AGENTS.md`: `prismaDoTenant(tenantId)` com tenant da sessão, Zod na entrada, UI só Astryx (sem tags cruas nem `style`), componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`, Conventional Commits citando o RF, teste de isolamento em endpoint novo e `docs/rastreabilidade.md` atualizado. Pronto = `pnpm lint`, `typecheck`, `test:unit`, `test:isolamento` e `test:e2e` verdes no CI.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:57:59 UTC

Consolidada em #101 ([Entrega] UX e acessibilidade). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #91 — Assinaturas — cliente assina pela vitrine com pausa, troca e pagamento (RF-411; após #20 e #40)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/91
- **Autor:** Alorencatto
- **Labels:** enhancement, fase-2
- **Assignees:** —
- **Criada em:** 2026-12-02 20:37:49 UTC
- **Atualizada em:** 2026-12-02 20:58:12 UTC
- **Fechada em:** 2026-12-02 20:58:12 UTC

#### Descrição

## Contexto
Lacuna de mercado (Page de concorrentes): na MARMITAS a cozinha lança tudo e o cliente não assina nem troca o prato sozinho; MarmitaFitSync cobra R$ 497/mês para isso. A #20 cobre o corte inicial interno (o produtor cria a assinatura) e deixa **autoatendimento e cobrança recorrente do cliente fora do corte**. Esta issue é a etapa seguinte.

## Escopo proposto
- Na vitrine: plano semanal (dias, itens ou "cardápio da semana", retirada/entrega), cadastro do cliente com consentimento (RF-703), confirmação.
- Link do cliente (token, como o acompanhamento RF-307) para pausar, pular uma data e trocar itens até o horário de corte.
- Cobrança por ciclo: Pix por ocorrência ou por semana; automática quando o Pix dinâmico (#40) existir; sem cartão guardado.
- Produção e lista de compras já consideram os pedidos gerados (RF-502/503/504).

## Gate
RF-411 é F2: exige aprovação do dono, ADR e atualização da seção 14 (como na #20). Definir política de ocorrência perdida e reembolso.

## Aceite
Testes de pausa, pulo, troca após o corte (bloqueada), job repetido idempotente, fuso; isolamento; E2E mobile do cliente assinando e pausando.

## Dependências
#20 (modelo e geração de pedidos), #40 (Pix dinâmico) para cobrança automática. Componentes da vitrine também mudam na #84: coordenar.

## Referências
RF-411, módulo ASSINATURAS (seção 4); Page de concorrentes: https://cursor.com/canvas/store-c2fcf1f0-0a1c-4356-868f-ff609ee37633/fbec14f3-156b-4817-9fc2-4e3559f27eb4

## Padrão do PR
Seguir `AGENTS.md`: `prismaDoTenant(tenantId)` com tenant da sessão, Zod na entrada, UI só Astryx (sem tags cruas nem `style`), componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`, Conventional Commits citando o RF, teste de isolamento em endpoint novo e `docs/rastreabilidade.md` atualizado. Pronto = `pnpm lint`, `typecheck`, `test:unit`, `test:isolamento` e `test:e2e` verdes no CI.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:57:47 UTC

Consolidada em #98 ([Entrega] Pix automático e assinaturas do cliente). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #92 — Vitrine — fotos de produto com storage S3 e compressão no celular (RF-203, RF-302)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/92
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-02 20:37:52 UTC
- **Atualizada em:** 2026-12-02 20:58:24 UTC
- **Fechada em:** 2026-12-02 20:58:24 UTC

#### Descrição

## Contexto
RF-203 prevê foto do produto, mas a `main` só tem storage de logo (`lib/storage/logos.ts`). Vitrine sem foto converte menos que Kyte, Goomer e Dora. O `.env` já prevê storage S3 compatível; a decisão de provedor ficou pendente.

## Tarefas
- ADR de mídia: provedor S3 compatível (ou Vercel Blob), limites de tamanho, formatos, URL assinada, custo por tenant e remoção.
- Upload com compressão no celular antes do envio, validação de tipo no servidor, uma foto principal por produto.
- Exibir na vitrine (com `next/image` ou equivalente permitido), og:image e lista de produtos; fallback com a cor da marca.
- Respeitar limites do plano se a decisão da #85 limitar fotos.

## Aceite
Teste de upload inválido, isolamento (tenant A não lê nem apaga foto de B), LCP da vitrine medido em 4G; E2E de upload no celular.

## Referências
RF-203, RF-302, ADR 0013 (marca por tenant), #28 (revisão de upload), #31 (LCP ≤ 1,5 s).

## Padrão do PR
Seguir `AGENTS.md`: `prismaDoTenant(tenantId)` com tenant da sessão, Zod na entrada, UI só Astryx (sem tags cruas nem `style`), componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`, Conventional Commits citando o RF, teste de isolamento em endpoint novo e `docs/rastreabilidade.md` atualizado. Pronto = `pnpm lint`, `typecheck`, `test:unit`, `test:isolamento` e `test:e2e` verdes no CI.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:57:59 UTC

Consolidada em #102 ([Entrega] Vitrine rápida e com fotos). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #93 — Vitrine — performance: cache por slug e carrinho persistente (RF-302, RF-303; LCP ≤ 1,5 s)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/93
- **Autor:** Alorencatto
- **Labels:** enhancement
- **Assignees:** —
- **Criada em:** 2026-12-02 20:37:54 UTC
- **Atualizada em:** 2026-12-02 20:58:24 UTC
- **Fechada em:** 2026-12-02 20:58:24 UTC

#### Descrição

## Contexto
A vitrine é dinâmica a cada acesso e o carrinho fica em `sessionStorage` (`components/cardapios/vitrine-cardapio.tsx` e `checkout-publico.tsx`): some se o cliente abre o link do WhatsApp em outra aba ou navegador. A meta da seção 6 é LCP ≤ 1,5 s na vitrine.

## Tarefas
- Cache da leitura pública por slug com Cache Components do Next 16 (`use cache` + `cacheTag`) e invalidação ao publicar, editar cardápio, preço ou capacidade. Capacidade e corte continuam validados no servidor no checkout.
- Carrinho em `localStorage` com validade (ex.: 24 h) e revalidação de itens e preços ao abrir o checkout.
- Medir LCP em 4G simulado antes e depois e registrar no PR.

## Aceite
Teste de que a vitrine nunca mostra item despublicado depois da invalidação; checkout recusa item esgotado mesmo com carrinho antigo; LCP medido; isolamento entre tenants no cache (chave inclui o tenant).

## Referências
RF-302, RF-303, RF-304, seção 6, #31; Page do plano de UX (system design): https://cursor.com/canvas/store-c2fcf1f0-0a1c-4356-868f-ff609ee37633/2b4d6c4d-5514-4e03-9d36-8b14ab98287a

## Padrão do PR
Seguir `AGENTS.md`: `prismaDoTenant(tenantId)` com tenant da sessão, Zod na entrada, UI só Astryx (sem tags cruas nem `style`), componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`, Conventional Commits citando o RF, teste de isolamento em endpoint novo e `docs/rastreabilidade.md` atualizado. Pronto = `pnpm lint`, `typecheck`, `test:unit`, `test:isolamento` e `test:e2e` verdes no CI.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:58:02 UTC

Consolidada em #102 ([Entrega] Vitrine rápida e com fotos). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #94 — Crescimento — selo Feito com Pratio, calculadora pública e páginas por intenção (aquisição; RF novo)

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/94
- **Autor:** Alorencatto
- **Labels:** enhancement, decisao
- **Assignees:** —
- **Criada em:** 2026-12-02 20:37:56 UTC
- **Atualizada em:** 2026-12-02 20:58:16 UTC
- **Fechada em:** 2026-12-02 20:58:16 UTC

#### Descrição

## Contexto
A Page de concorrentes recomenda canais de aquisição que dependem de produto: o produtor já compartilha a vitrine, o recibo e o acompanhamento no WhatsApp, e calculadoras grátis (Receitório, Custello) atraem quem procura "quanto cobrar".

## Proposta (hipóteses a decidir)
- Selo discreto "Feito com Pratio" com link na vitrine, recibo PDF e acompanhamento do plano Grátis (removível nos pagos).
- Calculadora de preço pública sem cadastro (usa o domínio `lib/domain` de preço, sem banco), com CTA para criar conta levando a receita.
- Páginas por intenção (sistema para marmitaria, para confeitaria, quanto cobrar por marmita) com metadados e og:image.
- Evento de produto para origem do cadastro (sem PII).

## Gate
Decisão do dono (selo no Grátis e tom de marca, seção 1/13). Registrar RF na seção 5 e ADR antes de codar.

## Aceite
Calculadora pública sem chamada ao banco e com teste de domínio; selo some nos planos pagos (teste); páginas com Lighthouse SEO ≥ 90; evento de origem registrado.

## Referências
Seções 1, 13 e 17; Page de concorrentes (Aquisição e distribuição): https://cursor.com/canvas/store-c2fcf1f0-0a1c-4356-868f-ff609ee37633/fbec14f3-156b-4817-9fc2-4e3559f27eb4

## Padrão do PR
Seguir `AGENTS.md`: `prismaDoTenant(tenantId)` com tenant da sessão, Zod na entrada, UI só Astryx (sem tags cruas nem `style`), componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`, Conventional Commits citando o RF, teste de isolamento em endpoint novo e `docs/rastreabilidade.md` atualizado. Pronto = `pnpm lint`, `typecheck`, `test:unit`, `test:isolamento` e `test:e2e` verdes no CI.

#### Comentários (1)

**Alorencatto** · 2026-12-02 20:57:51 UTC

Consolidada em #99 ([Entrega] Ativação e crescimento). O escopo e os critérios de aceite foram preservados na issue grande.

---

### #95 — [Entrega] Base verde: CI, E2E, ADRs do PR #77 e telemetria/rate limit unificados

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/95
- **Autor:** Alorencatto
- **Labels:** bug, enhancement, entrega, onda-0, trilha-0
- **Assignees:** —
- **Criada em:** 2026-12-02 20:55:41 UTC
- **Atualizada em:** 2026-12-04 09:18:33 UTC
- **Fechada em:** 2026-12-04 09:18:33 UTC

#### Descrição

## Objetivo
Deixar a `main` verde e confiável antes de qualquer feature nova: CI passando de ponta a ponta, E2E estável, as decisões do PR #77 documentadas e uma única fonte de eventos de produto e de rate limit.

## Escopo
- **CI (#79):** quebrar `checkout-publico.tsx` abaixo do limite de linhas (`max-lines`), alinhar Node 22 × 24 entre CI e documentação, tratar os arquivos próximos do limite e proteger a `main` (merge só com CI verde).
- **E2E (#80):** corrigir as 6 falhas e os 2 testes instáveis do último run; cobrir desfazer no kanban, stepper e checkout público.
- **Docs/ADR (#81):** atualizar `docs/rastreabilidade.md` e registrar ADRs para PWA (D11), rate limit em Postgres e eventos de produto (`EventoProduto`).
- **Arquitetura (#82):** consolidar `AuditLog` × `EventoProduto` numa só fonte de eventos e `lib/auth/rate-limit.ts` (memória) × rate limit em Postgres numa só implementação.
- **Instrumentação (#37):** lista de eventos de produto idempotentes e sem PII, métricas de sucesso da seção 17 e visão no backoffice (há implementação local em `lib/services/plataforma/metricas-do-produto.ts`; confirmar o que falta).

## Fora de escopo
Funcionalidades novas de produto; ferramenta externa de analytics; decisão de ADR sobre o PWA além do registro (PWA em si fica na entrega de piloto).

## RFs
RF-002, RF-110, RF-402, RF-408, RF-601/603, RF-701–703 (cobertura E2E); seção 17 (métricas); NFR seção 6 e 22.7.

## Critérios de aceite
- [ ] CI da `main` verde: lint (`max-lines`), typecheck, testes, build e E2E
- [ ] Versão do Node alinhada entre workflow, `package.json`/`.nvmrc` e documentação
- [ ] Proteção da `main` exigindo CI verde (ou decisão registrada se não aplicável)
- [ ] As 6 falhas e os 2 testes instáveis do E2E corrigidos, sem `skip`/retry mascarando
- [ ] E2E cobre desfazer no kanban, stepper e checkout público
- [ ] ADRs de PWA (D11), rate limit em Postgres e eventos de produto escritos e linkados na rastreabilidade
- [ ] Uma única tabela/serviço de eventos de produto, sem PII, com eventos idempotentes
- [ ] Um único mecanismo de rate limit (Postgres), com testes de limite e janela
- [ ] Métricas da seção 17 calculadas e visíveis no backoffice

### Padrão de todo PR desta entrega
- [ ] Testes cobrindo o escopo (unidade e integração; E2E quando houver fluxo de tela)
- [ ] Teste de isolamento entre tenants para todo endpoint novo
- [ ] `docs/rastreabilidade.md` atualizado no PR e RF citado nos commits (Conventional Commits)
- [ ] ADR quando houver decisão de arquitetura ou de produto
- [ ] Lint, typecheck, testes, build e E2E verdes na CI; componentes ≤ 300 linhas

## Dependências
Nenhuma. Esta entrega **bloqueia** as demais: #96, #97, #104 e tudo que depende de CI verde.

## Onda
Onda 0: base verde (label `onda-0`).

## A verificar antes de implementar
#37 tem comentário de implementação local (métricas e auditoria); #82 pode já estar parcialmente resolvido se a unificação foi feita em alguma branch. Confirmar contra a `main` antes de reimplementar.

> Nenhuma issue foi fechada como 'já implementada'. O que já existe na `main` deve ser confirmado no PR e marcado nos checklists acima.

## Consolida
- #79 CI — main vermelha: lint max-lines em checkout-publico.tsx e Node 22 × 24 (seção 22.7)
- #80 E2E — 6 falhas e 2 testes instáveis na main (S9.5; RF-002, RF-110, RF-402, RF-408, RF-601/603, RF-701–703)
- #81 Docs — rastreabilidade e ADR do PR #77: PWA (D11), rate limit em Postgres e eventos de produto
- #82 Arquitetura — consolidar telemetria (AuditLog × EventoProduto) e rate limit (memória × Postgres) duplicados (seção 17, NFR 6)
- #37 S9.7 — Instrumentação de eventos de produto e métricas de sucesso (seção 17)

As issues acima serão fechadas como *not planned* com o comentário 'Consolidada em #95'. O conteúdo original delas está preservado abaixo.

## Material original das issues consolidadas

<details><summary>#79 CI — main vermelha: lint max-lines em checkout-publico.tsx e Node 22 × 24 (seção 22.7)</summary>

## Contexto
O workflow `CI` falha na `main` desde o merge do PR #77 (runs de 02/12 nos commits `4f3bb4d` e `2eff43b`). O job **Lint, tipos, testes e build** para no passo Lint e por isso typecheck, unit, isolamento, build e E2E nem rodam:

```
components/cardapios/checkout-publico.tsx
  320:1  warning  File has too many lines (328). Maximum allowed is 300  max-lines
✖ 1 problem (0 errors, 1 warning) — eslint --max-warnings=0
```

O PR #77 também falhou no CI (run do commit `28ab310`) e foi mesclado assim. Além disso, `package.json` declara `engines.node = 22.x` e o CI usa `node-version: 24` (aviso `Unsupported engine` no log).

## Tarefas
- Dividir `components/cardapios/checkout-publico.tsx` (349 linhas no arquivo) em componentes menores, sem mudar comportamento (RF-303, RF-304, RF-413).
- Alinhar a versão do Node entre `engines`, CI e Vercel (escolher uma e registrar).
- Revisar arquivos perto do limite para não quebrar a próxima PR: `lib/services/nutricao.ts` (310), `components/receitas/formulario-receita.tsx` (307), `components/produtos/formulario-produto.tsx` (306), `lib/services/insumos.ts` (303) contam linhas físicas; o ESLint conta sem brancos/comentários.
- Proteger a `main`: exigir o check `Lint, tipos, testes e build` antes do merge (configuração do repositório, feita pelo dono).

## Aceite
- Run do `CI` verde na `main` no job de qualidade.
- Nenhum `eslint-disable` novo para `max-lines`.
- Versão do Node única e documentada.

## Referências
`docs/produto-saas.md` seções 6 e 22.7; `AGENTS.md` regra 10; plano em ondas (Onda 0).

## Padrão do PR
Seguir `AGENTS.md`: `prismaDoTenant(tenantId)` com tenant da sessão, Zod na entrada, UI só Astryx (sem tags cruas nem `style`), componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`, Conventional Commits citando o RF, teste de isolamento em endpoint novo e `docs/rastreabilidade.md` atualizado. Pronto = `pnpm lint`, `typecheck`, `test:unit`, `test:isolamento` e `test:e2e` verdes no CI.


</details>

<details><summary>#80 E2E — 6 falhas e 2 testes instáveis na main (S9.5; RF-002, RF-110, RF-402, RF-408, RF-601/603, RF-701–703)</summary>

Parte da #31 (S9.5). Depende da #79 (CI verde no job de qualidade), porque o job E2E só roda depois dele.

## Evidência
Último run em que o E2E chegou a rodar na `main` (commit `e0ecd00`, 02/12, antes do PR #77): **89 passaram, 6 falharam, 2 instáveis, 11 pulados** (6,7 min).

Falhas:
- `[desktop]` e `[mobile]` `tests/e2e/clientes-entregas.spec.ts:12` — checkout público com entrega e consentimento → cliente → histórico → agenda. No setup do teste (linha 33, `atualizaNegocio`), a atualização do negócio devolve `VALIDACAO` com `descricao`, `email`, `telefone`, `whatsapp`, `corPrimaria`, `termos`, `politicasComerciais`, `chavePix`, `pixNomeRecebedor`, `pixCidadeRecebedor`, `horarioCorte` como `undefined`; provável payload parcial no teste contra uma rota que exige o objeto completo.
- `[desktop]` e `[mobile]` `tests/e2e/insumos.spec.ts:53` — RF-110 preços em lote.
- `[desktop]` `tests/e2e/pedidos.spec.ts:53` — cancelar com motivo e duplicar (RF-408).
- `[mobile]` `tests/e2e/pedidos.spec.ts:117` — kanban vira abas com contagem (RF-402); `strict mode violation: getByText('Nenhum pedido confirmado') resolved to 2 elements`.

Instáveis: `tests/e2e/autenticacao.spec.ts:100` e `:112` (renovação silenciosa e renovação no cliente, RF-002).

O PR #77 mudou o kanban (ações rápidas com desfazer) e o checkout; o E2E não foi validado nele. Reavaliar depois do CI verde.

## Tarefas
- Rodar o E2E na `main` atual e listar falhas reais.
- Corrigir a causa (teste ou produto). Corrigir produto só com teste que prove o bug; seletor ambíguo se resolve no teste com escopo.
- Tirar a instabilidade da renovação de sessão (espera determinística, sem `waitForTimeout`).
- Cobrir com E2E as entregas do #77: desfazer no kanban (5 s), stepper de 44 px e checkout.

## Aceite
- Job **E2E (Playwright, mobile e desktop)** verde em 3 runs seguidos na `main`, sem `retries` novos.
- Relatório no PR com antes e depois.

## Referências
#31, `docs/produto-saas.md` seções 6 e 22.7; plano em ondas (Onda 0).

## Padrão do PR
Seguir `AGENTS.md`: `prismaDoTenant(tenantId)` com tenant da sessão, Zod na entrada, UI só Astryx (sem tags cruas nem `style`), componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`, Conventional Commits citando o RF, teste de isolamento em endpoint novo e `docs/rastreabilidade.md` atualizado. Pronto = `pnpm lint`, `typecheck`, `test:unit`, `test:isolamento` e `test:e2e` verdes no CI.


</details>

<details><summary>#81 Docs — rastreabilidade e ADR do PR #77: PWA (D11), rate limit em Postgres e eventos de produto</summary>

## Contexto
O PR #77 entrou na `main` em 02/12 com itens que não constam em `docs/rastreabilidade.md` e sem ADR:
- **PWA:** `app/manifest.ts`, `public/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `scripts/gerar-icones.mjs`. A seção 19 ainda diz D11 = PWA na F3 e a #33 exige aprovação, ADR e revisão de D11/seção 14 antes de implementar. O manifest não referencia o ícone maskable nem os atalhos Hoje/Novo pedido/Pedidos pedidos pela #33.
- **Rate limit em Postgres:** `lib/domain/rate-limit.ts`, `lib/services/plataforma/rate-limit.ts`, `lib/http/rate-limit-postgres-helper.ts`, usado em `app/api/auth/cadastro` e `app/api/public/[slug]/pedidos`.
- **Eventos de produto:** model `EventoProduto` e `lib/services/eventos.ts` (migration `20261202160000_eventos_rate_limit`), chamado em cadastro, produtos, publicação de cardápio e pedidos. A #37 pedia ADR antes de tabela nova.
- **UX:** resumo de erros, calculadora fixa, stepper 44 px, og:image, ações rápidas com desfazer.

## Tarefas
- Linhas novas em `docs/rastreabilidade.md` (RF → arquivos → testes) para os itens acima.
- ADR do PWA: registrar a decisão do dono sobre D11 (aprovar a antecipação da instalabilidade ou reverter) e atualizar seção 19/14. Sem decisão, não mexer no código.
- ADR curta sobre a tabela `EventoProduto` × eventos em `AuditLog` (ADR 0030) e o rate limit em Postgres × memória; a consolidação em si fica na issue de arquitetura.
- Comentar na #33 e na #37 o que já está na `main`.

## Aceite
Rastreabilidade cobre todos os arquivos novos do #77; ADRs aceitas pelo dono; seção 19 coerente com o código.

## Referências
PR #77; #33; #37; `AGENTS.md` regras 3 e 12; plano em ondas (Onda 0).

## Padrão do PR
Seguir `AGENTS.md`: `prismaDoTenant(tenantId)` com tenant da sessão, Zod na entrada, UI só Astryx (sem tags cruas nem `style`), componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`, Conventional Commits citando o RF, teste de isolamento em endpoint novo e `docs/rastreabilidade.md` atualizado. Pronto = `pnpm lint`, `typecheck`, `test:unit`, `test:isolamento` e `test:e2e` verdes no CI.


</details>

<details><summary>#82 Arquitetura — consolidar telemetria (AuditLog × EventoProduto) e rate limit (memória × Postgres) duplicados (seção 17, NFR 6)</summary>

## Contexto
Na `main` existem hoje duas implementações para cada tema:
- **Telemetria:** a #37 (ADR 0030) grava `eventoProduto` em `AuditLog` (`lib/services/onboarding.ts`, `listas-compras.ts`, `pagamentos-de-pedido.ts`) e alimenta `lib/services/plataforma/metricas-do-produto.ts`. O PR #77 criou a tabela `EventoProduto` e `lib/services/eventos.ts` (`registrarEvento`) para cadastro, produto, cardápio e pedido. As métricas da seção 17 podem contar em dobro ou ler só uma das fontes.
- **Rate limit:** `lib/auth/rate-limit.ts` (`limitar`, em memória por instância) protege login, renovar, convites, e-mails e logo; o Postgres (`verificarRateLimit`) protege só cadastro e checkout público. Em memória o limite zera a cada deploy e não vale entre instâncias da Vercel.

## Tarefas
- Escolher uma fonte de eventos (ADR na #81), migrar os emissores e ajustar `metricas-do-produto.ts`. Sem PII; idempotente; sem bloquear a resposta.
- Um único rate limit (Postgres, chave por rota + IP e, no checkout, por slug + telefone) para todas as rotas que hoje usam `limitar`. Limpeza de registros antigos.
- Testes: unitários do domínio, integração do serviço, isolamento por tenant e um teste que prove o limite entre duas instâncias (duas conexões).

## Aceite
Cada evento da seção 17 é emitido uma vez e lido de um lugar; o backoffice mostra os mesmos números de antes; nenhuma rota usa o limite em memória.

## Dependências
#81 (docs e ADR do #77). Relacionadas: #37, #28.

## Referências
`docs/produto-saas.md` seções 6, 16 e 17; ADR 0030; Page do plano de UX e system design: https://cursor.com/canvas/store-c2fcf1f0-0a1c-4356-868f-ff609ee37633/2b4d6c4d-5514-4e03-9d36-8b14ab98287a

## Padrão do PR
Seguir `AGENTS.md`: `prismaDoTenant(tenantId)` com tenant da sessão, Zod na entrada, UI só Astryx (sem tags cruas nem `style`), componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`, Conventional Commits citando o RF, teste de isolamento em endpoint novo e `docs/rastreabilidade.md` atualizado. Pronto = `pnpm lint`, `typecheck`, `test:unit`, `test:isolamento` e `test:e2e` verdes no CI.


</details>

<details><summary>#37 S9.7 — Instrumentação de eventos de produto e métricas de sucesso (seção 17)</summary>

Parent: #12. Complementa #29 (observabilidade técnica).

## Contexto
A seção 17 pede "instrumentar eventos de produto desde o MVP" para medir ativação (meta ≥ 60% com primeiro pedido em até 7 dias), tempo até o primeiro cardápio (≤ 30 min), retenção W4 e % de produtos com custo calculado (≥ 80%). Hoje não há instrumentação dos eventos no código.

## Tarefas
- Registrar os eventos `cadastro`, `onboarding_passo`, `produto_criado`, `cardapio_publicado`, `pedido_criado`, `pedido_pago` e `lista_compras_gerada`, com `tenantId`, instante UTC e canal, **sem PII**.
- Decidir em ADR onde guardar (AuditLog, tabela dedicada ou provedor externo); uma tabela nova exige migration e aprovação explícita.
- Consultas ou visão interna no backoffice (#27) com ativação, tempo até o primeiro cardápio, retenção W4 e % de produtos com custo.
- Eventos emitidos no servidor, dentro do service (não depender do cliente), de forma idempotente e sem bloquear a resposta.

## Aceite
Cada evento é emitido uma vez por ação, isolado por tenant, sem PII; as métricas da seção 17 podem ser calculadas a partir dos dados; testes de integração e de isolamento.

## Padrão
Fonte: `docs/produto-saas.md` seções 6, 16 e 17. Atualizar `docs/rastreabilidade.md`.


**Comentário de @Alorencatto em 2026-12-02T14:05:12Z:**

Métricas de produto e auditoria implementadas localmente em lib/services/plataforma/metricas-do-produto.ts e components/plataforma/metricas-do-produto.tsx, com testes em tests/integracao/piloto.test.ts. Pendente validação com dados do piloto e revisão em PR; issue aberta.


**Comentário de @Alorencatto em 2026-12-02T20:38:22Z:**

Referência: o PR #77 criou uma segunda fonte de eventos (tabela `EventoProduto` e `lib/services/eventos.ts`) ao lado dos eventos em `AuditLog` desta issue (ADR 0030). A ADR está na #81 e a consolidação na #82.


</details>

---

### #96 — [Entrega] Módulo nutricional: usar, calcular, ver na vitrine e rotular

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/96
- **Autor:** Alorencatto
- **Labels:** enhancement, fase-2, entrega, onda-1
- **Assignees:** —
- **Criada em:** 2026-12-02 20:55:48 UTC
- **Atualizada em:** 2026-12-03 19:17:57 UTC
- **Fechada em:** 2026-12-03 19:17:57 UTC

#### Descrição

## Objetivo
Tornar o módulo nutricional utilizável de ponta a ponta: o dono cadastra o valor nutricional do insumo (por 100 g/ml), o cálculo propaga para receita e produto, o cardápio mostra o resumo e a vitrine pública exibe a tabela quando permitido, com a etiqueta liberada só pelo checklist da ADR 0037.

## Escopo
**Contexto:** o domínio, o cálculo e o PDF já existem (RF-105, RF-209, RF-1001, RF-1005, RF-210, RF-211, RF-1002), mas a tela não deixa o usuário usar. A base de cálculo permanece. Valor ausente permanece **desconhecido, nunca zero**. A etiqueta continua bloqueada pelo checklist da ADR 0037.

### 1. Formulário nutricional do insumo
- Valores por 100 g/ml agrupados em macros, vitaminas e minerais.
- Campo vazio = desconhecido; opção explícita 'traço'.
- Busca opcional por referência via `GET /api/v1/insumos/referencias` e vínculo pelo PUT existente.
- Salvar via `PATCH app/api/v1/insumos/[id]/nutricao/route.ts`, com `InsumoNutriente` de origem `OVERRIDE` tendo prioridade em `montarNutrientes`.
- `obterNutricionalDoInsumo` não pode retornar `null` quando não há referência.

### 2. Reflexo em receita e produto
- Depois de salvar o insumo, chamar `recalcularReceitaNutricional` e `recalcularProdutoNutricional` (em vez de só marcar como desatualizado).
- Tabela nutriente × porção × 100 g/ml, agrupada, com desconhecido exibido como texto.
- O produto salva porção, unidade da porção, medida caseira, porções por embalagem e peso líquido, e os mostra na vitrine.

### 3. Cardápio por item, sem novo cálculo
- Resumo (kcal + macros + estado) no formulário do cardápio.
- A vitrine renderiza `nutricao` (`lib/services/vitrine-publica.ts` → `components/cardapios/vitrine-cardapio.tsx`) só com `exibirNutricional` ligado e cálculo completo. Absorve a antiga #84 (tabela nutricional e alérgenos na vitrine, RF-1002/RF-212).

### 4. Painel de rótulo na tela do produto
- Usa a projeção de `lib/services/rotulagem.ts` (ingredientes, alérgenos, tabela 100 g/ml e porção, %VD).
- Checklist reprovado: lista em pt-BR o que falta e oferece o PDF apenas como **prévia**.
- Rótulo pronto: baixa a etiqueta de 80 mm.
- **Não afrouxar o checklist.**

### Decisão herdada da #83 (base nutricional autorizada)
Destravar a TACO (ADR 0036) ou adotar fonte alternativa é decisão separada e **não bloqueia** o item 1, que funciona com valor manual (override). Os detalhes originais estão na seção 'Material original' abaixo.

## Fora de escopo
Perfil nutricional do cliente (#76); OCR de rótulo (#52); somar o cardápio inteiro; afrouxar o checklist da ADR 0037.

## RFs
RF-105, RF-209, RF-1001, RF-1005, RF-210, RF-211, RF-1002, RF-212 (alérgenos na vitrine).

## Critérios de aceite
### Item 1: insumo
- [ ] Cadastro de insumo sem referência salva valores manuais e `obterNutricionalDoInsumo` não retorna `null`
- [ ] Campo vazio = desconhecido; 'traço' explícito; nunca zero implícito
- [ ] Override (`InsumoNutriente` OVERRIDE) tem prioridade em `montarNutrientes`
- [ ] Busca opcional de referência e vínculo via PUT existente
### Item 2: reflexo
- [ ] Salvar o insumo recalcula receita e produto (teste de recálculo após override)
- [ ] Tabela nutriente × porção × 100 g/ml agrupada, com desconhecido como texto
- [ ] Produto salva e mostra porção, unidade, medida caseira, porções por embalagem e peso líquido (vitrine incluída)
### Item 3: cardápio e vitrine
- [ ] Resumo (kcal + macros + estado) no formulário do cardápio, sem novo cálculo
- [ ] Vitrine só exibe `nutricao` com `exibirNutricional` ligado e cálculo completo
### Item 4: rótulo
- [ ] Painel de rótulo na tela do produto, com projeção de `rotulagem.ts`
- [ ] Checklist reprovado lista pendências em pt-BR e oferece PDF só como prévia; teste do estado pendente
- [ ] Rótulo pronto baixa a etiqueta de 80 mm; teste do estado pronto
- [ ] Checklist da ADR 0037 inalterado
### Verificação
- [ ] Teste de isolamento entre tenants nos endpoints novos
- [ ] `docs/rastreabilidade.md` atualizado
- [ ] Fluxo conferido no navegador: insumo → receita → produto → cardápio → vitrine

### Padrão de todo PR desta entrega
- [ ] Testes cobrindo o escopo (unidade e integração; E2E quando houver fluxo de tela)
- [ ] Teste de isolamento entre tenants para todo endpoint novo
- [ ] `docs/rastreabilidade.md` atualizado no PR e RF citado nos commits (Conventional Commits)
- [ ] ADR quando houver decisão de arquitetura ou de produto
- [ ] Lint, typecheck, testes, build e E2E verdes na CI; componentes ≤ 300 linhas

## Extensões sugeridas (fora do escopo mínimo)
- [ ] Indicador de completude nutricional por receita/produto
- [ ] Selo de origem do valor (referência, manual, OCR) com `AuditLog`
- [ ] Alérgenos no checkout
- [ ] Destaques nutricionais na vitrine por regra explícita
- [ ] Etiquetas em lote para o cardápio
- [ ] Revisão por nutricionista

## Dependências
#95 (CI verde). Decisão sobre a base nutricional autorizada (TACO ou alternativa, antiga #83) **não bloqueia** o item 1: o override manual por insumo funciona sem base de referência.

## Onda
Onda 1: lacuna da marmita fit (label `onda-1`).

## A verificar antes de implementar
Os issues antigos do módulo (#43, #67–#72) já estão fechados pelo PR #78 (domínio, cálculo e PDF). Verificar na `main` o que `obterNutricionalDoInsumo`, `recalcularReceitaNutricional` e o painel de rotulagem já cobrem antes de implementar.

> Nenhuma issue foi fechada como 'já implementada'. O que já existe na `main` deve ser confirmado no PR e marcado nos checklists acima.

## Consolida
- #83 Nutrição — base nutricional autorizada: destravar a TACO (ADR 0036) ou fonte alternativa (RF-105, D8)
- #84 Vitrine — tabela nutricional e alérgenos no cardápio público quando o produto permitir (RF-1002, RF-212)

As issues acima serão fechadas como *not planned* com o comentário 'Consolidada em #96'. O conteúdo original delas está preservado abaixo.

## Material original das issues consolidadas

<details><summary>#83 Nutrição — base nutricional autorizada: destravar a TACO (ADR 0036) ou fonte alternativa (RF-105, D8)</summary>

## Contexto
A F2.6 (#43, PR #78) entregou catálogo nutricional versionado, vínculo ao insumo, macros, vitaminas, alergênicos, ficha PDF e etiqueta. Mas a ADR 0036 deixa a **importação real da TACO bloqueada** até haver confirmação escrita do NEPA/UNICAMP para uso em SaaS comercial. Sem base real, o produtor só consegue macros sobrescrevendo à mão cada insumo, e o diferencial de marmita fit (nutrição com etiqueta, que nenhum concorrente pesquisado anuncia) não chega ao usuário.

## Tarefas
- Dono do produto: pedir a autorização ao NEPA (`taco@unicamp.br`) com os cinco pontos da ADR 0036 e registrar a resposta.
- Em paralelo, avaliar fonte alternativa com licença clara para uso comercial (ex.: TBCA/USP, base própria a partir de rótulos com OCR da #52, entrada manual guiada) e registrar em ADR.
- Com a fonte aprovada: importar pelo importador existente (`lib/services/plataforma/importacao-nutricional.ts`), com atribuição visível na UI e na ficha.
- Fluxo sem base: tornar a entrada manual por 100 g rápida (copiar do rótulo do fornecedor) e explicar por que o campo está vazio.

## Aceite
Decisão D8 registrada na seção 19; uma fonte importada com versão e atribuição; teste do importador com amostra real autorizada; nenhum dado sem licença no repositório.

## Referências
ADR 0036, ADR 0037, #36 (D8), #43, #52; Page de concorrentes (lacuna da marmita fit): https://cursor.com/canvas/store-c2fcf1f0-0a1c-4356-868f-ff609ee37633/fbec14f3-156b-4817-9fc2-4e3559f27eb4

## Padrão do PR
Seguir `AGENTS.md`: `prismaDoTenant(tenantId)` com tenant da sessão, Zod na entrada, UI só Astryx (sem tags cruas nem `style`), componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`, Conventional Commits citando o RF, teste de isolamento em endpoint novo e `docs/rastreabilidade.md` atualizado. Pronto = `pnpm lint`, `typecheck`, `test:unit`, `test:isolamento` e `test:e2e` verdes no CI.


</details>

<details><summary>#84 Vitrine — tabela nutricional e alérgenos no cardápio público quando o produto permitir (RF-1002, RF-212)</summary>

## Contexto
`lib/services/vitrine-publica.ts` já devolve `nutricao` por item (só quando `exibirNutricional` e o cálculo está `COMPLETO`), mas nenhum componente de `components/cardapios/` renderiza esse dado. O cliente final da marmita fit não vê macros nem alergênicos na vitrine, que é o argumento de venda contra MARMITAS e Marmita Certa.

## Tarefas
- No card do produto da vitrine: resumo curto (kcal, proteína, carboidrato, gordura por porção) e ação "Ver tabela nutricional" que abre a tabela completa (por porção e por 100 g, %VD quando houver) em BottomSheet/Dialog Astryx.
- Alergênicos revisados (RF-212) no mesmo lugar, com o texto regulatório da etiqueta; nunca mostrar alergênico não revisado.
- Aviso de valores estimados; nenhuma alegação "fit/light/diet" gerada.
- Toggle "Mostrar na vitrine" já existe no produto (`exibirNutricional`): conferir que fica claro no formulário.
- Sem custo, margem ou dado interno no payload público (teste).

## Aceite
E2E mobile: produto com cálculo completo mostra macros e tabela; produto incompleto ou com toggle desligado não mostra nada; teste de isolamento do endpoint público; contraste AA e alvos ≥ 44 px.

## Dependências
#83 (base nutricional com dados reais) para valor de produção; o código pode ser entregue antes com dados manuais.

## Referências
RF-1002, RF-212, ADR 0037; Page de concorrentes: https://cursor.com/canvas/store-c2fcf1f0-0a1c-4356-868f-ff609ee37633/fbec14f3-156b-4817-9fc2-4e3559f27eb4

## Padrão do PR
Seguir `AGENTS.md`: `prismaDoTenant(tenantId)` com tenant da sessão, Zod na entrada, UI só Astryx (sem tags cruas nem `style`), componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`, Conventional Commits citando o RF, teste de isolamento em endpoint novo e `docs/rastreabilidade.md` atualizado. Pronto = `pnpm lint`, `typecheck`, `test:unit`, `test:isolamento` e `test:e2e` verdes no CI.


</details>

---

### #97 — [Entrega] Planos e cobrança SaaS: decisão de planos, assinatura, limites e conversão

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/97
- **Autor:** Alorencatto
- **Labels:** enhancement, decisao, entrega, onda-1
- **Assignees:** —
- **Criada em:** 2026-12-02 20:55:53 UTC
- **Atualizada em:** 2026-12-03 19:17:58 UTC
- **Fechada em:** 2026-12-03 19:17:58 UTC

#### Descrição

## Objetivo
Fechar a cobrança do próprio Pratio: planos Grátis/Essencial/Pro decididos, trial de 14 dias, cobrança recorrente via Asaas com webhook seguro, limites por plano, backoffice e cadastro público até a conversão para pagante.

## Escopo
- **Decisão (#85):** revisar Grátis, Essencial e Pro frente a Engrenou, Dora e Confe.it (seção 13, D3) e registrar em ADR antes de fixar preços/limites.
- **Modelo e trial (#22):** planos, assinatura, trial de 14 dias, transição para Grátis, troca de plano e cancelamento (RF-006).
- **Cobrança (#23):** adapter Asaas, vínculo de IDs, webhook com token e `EventoWebhook` idempotente, carência de 3 dias e cron (RF-006).
- **Limites (#24):** contadores e avisos, bloqueio transacional de criação de pedidos, produtos ativos e convites; leitura preservada em suspensão (RF-007).
- **Backoffice (#25):** listagem/filtros, operações auditadas, pagamento manual, suporte de leitura temporário, diagnóstico/reprocessamento de webhooks (RF-010).
- **Cadastro e conversão (#26):** cadastro público, contratação no painel e E2E da conversão com pagamento real em sandbox (RF-001/006/007).
- **Épico (#11):** acompanhamento da execução S8.

## Fora de escopo
Pix dinâmico para o cliente final (#98); Pro avançado (#105).

## RFs
RF-001, RF-006, RF-007, RF-010; decisão D3 (seção 13).

## Critérios de aceite
- [ ] ADR de planos e preços (Grátis, Essencial R$ 39,90, Pro) aprovada pelo dono
- [ ] Trial de 14 dias, transição para Grátis, troca para Essencial e cancelamento cobertos por teste
- [ ] Homologação real no Asaas sandbox, com URL pública
- [ ] Webhook: cenários fora de ordem, retry e recuperação testados; idempotência comprovada
- [ ] Limites: todos os casos da issue #24 aceitos, incluindo concorrência e fuso; leitura preservada em suspensão
- [ ] Backoffice: revisão de segurança e UI de operação completa
- [ ] E2E de conversão cadastro → trial → pagamento real em sandbox → assinatura ativa
- [ ] Métricas de conversão e gate de lançamento definidos

### Padrão de todo PR desta entrega
- [ ] Testes cobrindo o escopo (unidade e integração; E2E quando houver fluxo de tela)
- [ ] Teste de isolamento entre tenants para todo endpoint novo
- [ ] `docs/rastreabilidade.md` atualizado no PR e RF citado nos commits (Conventional Commits)
- [ ] ADR quando houver decisão de arquitetura ou de produto
- [ ] Lint, typecheck, testes, build e E2E verdes na CI; componentes ≤ 300 linhas

## Dependências
#95. Gate do piloto e validação comercial (#21, fechada) liberou esta entrega. Alimenta #104.

## Onda
Onda 1: lacuna da marmita fit (label `onda-1`).

## A verificar antes de implementar
Há comentários de **implementação local** em #22–#26 (trial, Asaas, limites, backoffice, cadastro), todos com 'pendente homologação/aceite/revisão em PR'. Verificar na `main` o que já foi mesclado e marcar o checklist; não reimplementar.

> Nenhuma issue foi fechada como 'já implementada'. O que já existe na `main` deve ser confirmado no PR e marcado nos checklists acima.

## Consolida
- #11 S8 — Planos, cobrança SaaS e limites (épico; Fase 1b)
- #22 S8.2 — Modelo de planos, assinatura e trial de 14 dias (RF-006)
- #23 S8.3 — Cobrança recorrente e webhook seguro/idempotente (RF-006)
- #24 S8.4 — Limites por plano, avisos e bloqueio de criação (RF-007)
- #25 S8.5 — Backoffice de planos e operação de assinaturas (RF-010)
- #26 S8.6 — Cadastro público e E2E da conversão para pagante (RF-001/006/007)
- #85 Planos — revisar Grátis, Essencial e Pro frente a Engrenou, Dora e Confe.it (seção 13, D3)

As issues acima serão fechadas como *not planned* com o comentário 'Consolidada em #97'. O conteúdo original delas está preservado abaixo.

## Material original das issues consolidadas

<details><summary>#11 S8 — Planos, cobrança SaaS e limites (épico; Fase 1b)</summary>

## Objetivo
Implementar RF-006, RF-007 e completar RF-010 apenas após o gate do piloto fechado da Fase 1a (seção 14). Não iniciar alterações comerciais de preço, seed ou limites antes da validação de mercado e decisão D3/D4.

## Dependências
S6 #1, S7 e essencial da S9 para o piloto; 5–10 produtores por duas semanas usando cardápio → pedido → produção → compras sem ajuda. Registrar evidência do gate na issue específica.

## Escopo
PlanoSaas, AssinaturaSaas e EventoWebhook; trial de 14 dias; gateway recorrente e webhook seguro/idempotente; limites e avisos; tela de plano; cadastro público quando cobrança pronta; backoffice operacional.

## Referências
`docs/produto-saas.md` seções 5.1, 9, 10.13, 11, 13, 14, 16.4, 19 e 22.5. Não anunciar Pro como completo antes de assinatura semanal, nutrição e etiquetas (22.5.2). Preços são hipóteses.

## Conclusão
Gate do piloto documentado, decisões aprovadas em ADR/seção 19, todas as filhas fechadas, gateway homologado em sandbox, cenários de trial/inadimplência/limites testados, nenhum dado apagado por falta de pagamento, rastreabilidade atualizada.


**Comentário de @Alorencatto em 2026-12-01T08:37:07Z:**

## Execução vinculada
- [ ] #21 Gate do piloto e validação comercial
- [ ] #22 Modelo, planos e trial
- [ ] #23 Gateway e webhook
- [ ] #24 Limites
- [ ] #25 Backoffice de assinatura
- [ ] #26 Cadastro público e E2E

#21 bloqueia #22–#26. O piloto depende do essencial de S9 (#27–#31).


</details>

<details><summary>#22 S8.2 — Modelo de planos, assinatura e trial de 14 dias (RF-006)</summary>

Parent: #11. Depende de #21.

## Tarefas
- Revisar/migrar `PlanoSaas`, `AssinaturaSaas`, estados e seed segundo preço aprovado; nunca tratar hipótese como preço definitivo.
- Iniciar trial de 14 dias com recursos Pro no cadastro; ao expirar, cair para Grátis sem apagar dados; transições TRIAL/ATIVA/INADIMPLENTE/CANCELADA e CORTESIA do piloto.
- Serviços para consultar, trocar plano e cancelar (`GET /v1/assinatura`, `POST /trocar-plano`, `POST /cancelar`); regras de prorrata/cancelamento decididas com gateway e registradas.
- Criar tela de plano e estados de trial/pagamento em pt-BR; se Pro estiver incompleto, não vendê-lo como completo.

## Aceite
Testes com relógio controlado para 14 dias, fim do trial, mudança/cancelamento, preservação dos dados, tenant e autorização; UI mobile/desktop.

## Padrão do PR
Referenciar RF e seções aplicáveis de `docs/produto-saas.md`; atualizar `docs/rastreabilidade.md`; seguir tenant da sessão, Zod, Astryx, centavos e datas civis. Testar isolamento de tenant em qualquer endpoint novo.


**Comentário de @Alorencatto em 2026-12-02T14:04:45Z:**

Implementação local na branch feat/rf-311-pix-estatico: trial de 14 dias, transição para Grátis, consulta, troca para Essencial a 3990 centavos e cancelamento, tela /assinatura; migration 20261202130000_cobranca_asaas_fase_1b aplicada no banco local. Testes em tests/integracao/assinatura-saas.test.ts. Pendente aceite/homologação sandbox e revisão da entrega em PR; issue permanece aberta.


</details>

<details><summary>#23 S8.3 — Cobrança recorrente e webhook seguro/idempotente (RF-006)</summary>

Parent: #11. Depende de #21 e #22.

## Tarefas
- Integrar gateway escolhido por D4 via adapter; nunca armazenar cartão; chaves só em ambiente.
- Criar assinatura recorrente, consulta de cobrança e vínculo `gatewayClienteId`/`gatewayAssinaturaId`; conciliar estado local com gateway.
- Implementar `POST /api/webhooks/pagamentos` com verificação de token/assinatura, `EventoWebhook` único por `(provedor, eventoId)`, processamento transacional e reprocessamento seguro.
- Não aceitar status/tenant/valor do cliente como autoridade; mapear eventos conhecidos, registrar desconhecidos sem mutação perigosa; logs sem payload sensível.
- Inadimplência: aviso, carência aprovada e suspensão só da criação. Pix de pedidos do consumidor permanece manual.

## Aceite
Homologação sandbox: pagamento, repetição, evento fora de ordem, assinatura inválida, falha/retry, cancelamento e recuperação; testes de idempotência e isolamento.

## Padrão do PR
Referenciar RF e seções aplicáveis de `docs/produto-saas.md`; atualizar `docs/rastreabilidade.md`; seguir tenant da sessão, Zod, Astryx, centavos e datas civis. Testar isolamento de tenant em qualquer endpoint novo.


**Comentário de @Alorencatto em 2026-12-02T14:04:46Z:**

Implementação local: adapter Asaas, vínculo de IDs, webhook com token e EventoWebhook idempotente, carência de três dias e cron; testes de integração com gateway simulado. Pendente homologação real no Asaas sandbox com URL pública, cenários fora de ordem/retry/recuperação e revisão em PR. Issue permanece aberta.


</details>

<details><summary>#24 S8.4 — Limites por plano, avisos e bloqueio de criação (RF-007)</summary>

Parent: #11. Depende de #22 e #23; seção 10.13.

## Tarefas
- Contar pedidos no mês civil do negócio, produtos ativos e membros; limites do plano aprovados. Produtos/receitas já existentes nunca são apagados.
- Aviso ao atingir 80%; a 100% bloquear apenas criação correspondente. Leituras, histórico, acompanhamento público e exportação seguem acessíveis.
- Tenant suspenso: leitura permitida, criação bloqueada e vitrine com aviso claro de indisponibilidade.
- Validar limite no serviço/transaction, não apenas UI; tratar simultaneidade e virada de mês. Mostrar uso e limites na tela de plano.
- Receitas/calculadora no Grátis seguem decisão comercial aprovada, sem limite inventado.

## Aceite
Testes 79/80/99/100%, concorrência, virada de mês/fuso, downgrade com uso acima do limite, suspensão e isolamento. E2E bloqueio sem perda de leitura.

## Padrão do PR
Referenciar RF e seções aplicáveis de `docs/produto-saas.md`; atualizar `docs/rastreabilidade.md`; seguir tenant da sessão, Zod, Astryx, centavos e datas civis. Testar isolamento de tenant em qualquer endpoint novo.


**Comentário de @Alorencatto em 2026-12-02T14:04:48Z:**

Implementação local: contadores e avisos do plano; bloqueio transacional de criação de pedidos, produtos ativos e convites; leitura preservada em suspensão. Testes de concorrência e fuso em tests/integracao/assinatura-saas.test.ts e lib/domain/uso-do-plano.test.ts. Pendente aceite completo de todos os casos descritos nesta issue e revisão em PR; permanece aberta.


</details>

<details><summary>#25 S8.5 — Backoffice de planos e operação de assinaturas (RF-010)</summary>

Parent: #11. Complementa backoffice mínimo do piloto (#27).

## Tarefas
- Listar tenants, plano, status, datas de cobrança e métricas mínimas; filtros/paginação server side.
- Alterar cortesia, plano/status e registrar pagamento manual do piloto apenas com papel plataforma autorizado e trilha de auditoria.
- Suporte por impersonação explícita, temporária, com ator original, motivo, início/fim e logs; banner visual na sessão. Nenhum acesso indireto aos dados sem autorização.
- Disponibilizar diagnóstico/reprocessamento de webhook com controles administrativos; nunca editar payload original.
- UI Astryx para operação e estados de erro, sem expor segredos ou PII além do necessário.

## Aceite
Testes de acesso negado ao usuário comum, auditoria, término da impersonação, tenant isolado e duplicidade de evento; revisão de segurança.

## Padrão do PR
Referenciar RF e seções aplicáveis de `docs/produto-saas.md`; atualizar `docs/rastreabilidade.md`; seguir tenant da sessão, Zod, Astryx, centavos e datas civis. Testar isolamento de tenant em qualquer endpoint novo.


**Comentário de @Alorencatto em 2026-12-02T14:04:49Z:**

Implementação local: listagem/filtros de negócios, operações auditadas de assinatura e pagamento manual, suporte temporário de leitura e APIs de diagnóstico/reprocessamento de webhooks. Pendente revisão de segurança, UI de operação completa e aceite dos cenários descritos; permanece aberta.


</details>

<details><summary>#26 S8.6 — Cadastro público e E2E da conversão para pagante (RF-001/006/007)</summary>

Parent: #11. Depende de #22–#25.

## Tarefas
- Abrir cadastro self-service apenas após cobrança/limites prontos; preservar convites do piloto.
- Comunicar trial, plano, limites, valores aprovados e política de cancelamento sem prometer módulos F2 pendentes.
- E2E: cadastro → onboarding → primeiro pedido → trial → escolha de plano → pagamento sandbox → limite/renovação/cancelamento; mobile e desktop.
- Medir ativação (primeiro pedido até 7 dias), conversão e falha de pagamento com eventos por tenant sem dados sensíveis.
- Rodar lint, typecheck, testes, build e Astryx Doctor; atualizar rastreabilidade.

## Aceite
Fluxo repetível em sandbox, estado local consistente com gateway, mensagens pt-BR, sem regressão do checkout público. Lançamento somente após critérios #12.

## Padrão do PR
Referenciar RF e seções aplicáveis de `docs/produto-saas.md`; atualizar `docs/rastreabilidade.md`; seguir tenant da sessão, Zod, Astryx, centavos e datas civis. Testar isolamento de tenant em qualquer endpoint novo.


**Comentário de @Alorencatto em 2026-12-02T14:04:51Z:**

Implementação local: cadastro self-service, texto de trial/Essencial a R$39,90 e contratação no painel. Pendente E2E completo de conversão com pagamento real no Asaas sandbox, métricas e gate de lançamento; permanece aberta.


</details>

<details><summary>#85 Planos — revisar Grátis, Essencial e Pro frente a Engrenou, Dora e Confe.it (seção 13, D3)</summary>

## Contexto
Pesquisa de 02/12/2026 (Page abaixo): Engrenou dá grátis até 20 encomendas com receitas ilimitadas; Dora On cobra R$ 79/mês no anual com Pix e cartão integrados; Confe.it e Engrenou cobram R$ 39,90 e R$ 39,50. Hoje o Grátis do Pratio limita 15 produtos (seção 13 e seed) e o Essencial a R$ 39,90 empata no preço. O Pro (R$ 79–99) segue fora de venda.

## Proposta a decidir (hipóteses)
- Grátis: 30 pedidos/mês, **produtos e receitas sem limite** (calculadora como porta de entrada); limitar por pedidos e módulos.
- Essencial: manter R$ 39,90 com produção, lista de compras e Pix estático; anual com 2 meses grátis.
- Pro: só vender com nutrição na vitrine, assinatura de cliente e Pix automático prontos; testar R$ 79 antes de R$ 99.
- Sem comissão por pedido; repassar só o custo do Pix dinâmico.
- Trial de 14 dias sem cartão (manter).

## Tarefas
- Dono do produto decide e registra na seção 13/19 e em ADR (complementa a ADR 0034).
- Depois da decisão: ajustar `lib/config/planos.ts`, seed e limites (RF-007) com testes 79/80/100% e downgrade; textos da tela de plano e do cadastro.

## Aceite
Decisão registrada; limites do código iguais aos do documento; nenhum dado apagado em mudança de plano; E2E de limite verde.

## Referências
Seção 13, ADR 0033, ADR 0034, #24, #36 (D3); Page de concorrentes (seção Preço e planos): https://cursor.com/canvas/store-c2fcf1f0-0a1c-4356-868f-ff609ee37633/fbec14f3-156b-4817-9fc2-4e3559f27eb4

## Padrão do PR
Seguir `AGENTS.md`: `prismaDoTenant(tenantId)` com tenant da sessão, Zod na entrada, UI só Astryx (sem tags cruas nem `style`), componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`, Conventional Commits citando o RF, teste de isolamento em endpoint novo e `docs/rastreabilidade.md` atualizado. Pronto = `pnpm lint`, `typecheck`, `test:unit`, `test:isolamento` e `test:e2e` verdes no CI.


</details>

---

### #98 — [Entrega] Pix automático e assinaturas do cliente: pagar e assinar pela vitrine

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/98
- **Autor:** Alorencatto
- **Labels:** enhancement, fase-2, entrega, onda-1
- **Assignees:** —
- **Criada em:** 2026-12-02 20:55:58 UTC
- **Atualizada em:** 2026-12-03 19:18:03 UTC
- **Fechada em:** 2026-12-03 19:18:03 UTC

#### Descrição

## Objetivo
Automatizar a confirmação do Pix do cliente final (Pix dinâmico) e permitir que o cliente assine marmitas semanais pela vitrine, com pausa, troca e pagamento.

## Escopo
- **Pix dinâmico (#40):** cobrança Pix com confirmação automática por webhook, substituindo a conferência manual do Pix estático (RF-306).
- **Proposta de assinatura semanal (#20):** modelo e fluxo de proposta de assinatura de cliente (RF-411; F2).
- **Assinatura pela vitrine (#91):** o cliente assina na vitrine, pausa, troca itens e paga, usando #20 e #40.

## Fora de escopo
Cobrança do SaaS (#97); WhatsApp automático (#105).

## RFs
RF-306, RF-411.

## Critérios de aceite
- [ ] Pix dinâmico gerado no checkout com expiração e confirmação automática idempotente (webhook)
- [ ] Fallback para Pix estático/manual preservado
- [ ] Proposta de assinatura semanal modelada e persistida por tenant
- [ ] Cliente assina, pausa, troca e cancela pela vitrine
- [ ] Pagamento recorrente/por ciclo conciliado com os pedidos gerados
- [ ] Testes de webhook fora de ordem e duplicado

### Padrão de todo PR desta entrega
- [ ] Testes cobrindo o escopo (unidade e integração; E2E quando houver fluxo de tela)
- [ ] Teste de isolamento entre tenants para todo endpoint novo
- [ ] `docs/rastreabilidade.md` atualizado no PR e RF citado nos commits (Conventional Commits)
- [ ] ADR quando houver decisão de arquitetura ou de produto
- [ ] Lint, typecheck, testes, build e E2E verdes na CI; componentes ≤ 300 linhas

## Dependências
#97 (gateway Asaas); #95. Ordem interna: Pix dinâmico → proposta → assinatura pela vitrine (a última é Onda 3).

## Onda
Onda 1: lacuna da marmita fit (label `onda-1`).

## Consolida
- #40 F2.3 — Pix dinâmico com confirmação automática (RF-306; F2)
- #20 S7.1 adicional — Proposta de assinatura semanal de cliente (RF-411; F2)
- #91 Assinaturas — cliente assina pela vitrine com pausa, troca e pagamento (RF-411; após #20 e #40)

As issues acima serão fechadas como *not planned* com o comentário 'Consolidada em #98'. O conteúdo original delas está preservado abaixo.

## Material original das issues consolidadas

<details><summary>#40 F2.3 — Pix dinâmico com confirmação automática (RF-306; F2)</summary>

## Objetivo
Cobrança Pix com QR dinâmico na vitrine e confirmação automática do pagamento por webhook do gateway.

## Escopo
- Adapter do gateway escolhido em D4, sem acoplamento no domínio.
- Webhook com validação de token/assinatura e processamento idempotente (seção 16.4), reaproveitando a infraestrutura de #23.
- Conciliação: pagamento confirmado cria `Pagamento` no pedido; divergência de valor vai para revisão manual.
- Não armazenar dados de cartão.

## Pré-condições
#13 (Pix estático) entregue; D4 decidida; #23 (webhook seguro). Não antecipar antes do gateway.


</details>

<details><summary>#20 S7.1 adicional — Proposta de assinatura semanal de cliente (RF-411; F2)</summary>

## Gate obrigatório
RF-411 está F2. Esta issue é proposta de antecipação após S7 (#10), seção 22.5.2. Antes de implementar: aprovação do dono do produto, ADR e atualização da seção 14. Não iniciar por mera existência desta issue.

## Corte inicial
- Assinatura por cliente com itens, quantidades, dias da semana, retirada/entrega, início/fim opcional.
- Pausar, reativar e pular ocorrência; UI interna para produtor.
- Cron diário protegido por `CRON_SECRET`, idempotência `(assinaturaId, dataEntrega)`; pedido canal `ASSINATURA`, preços vigentes na geração.
- Aviso para produto inativo/indisponível; definir e registrar política para ocorrência antes de codar.
- Testes de job repetido, pausa, pulo, intervalo, fuso e isolamento.

## Fora do corte
Autoatendimento, cobrança recorrente do cliente, rota otimizada e Pix automático.

## Instruções para implementação
Fonte de verdade: `docs/produto-saas.md`. Antes de codar, ler seções 22, 21, 8–9 e 10; localizar o RF na seção 5, API na 11. Usar `prismaDoTenant(tenantId)` com tenant da sessão; Zod na entrada; Astryx conforme CLI; datas civis como `ISODateString`/`@db.Date`, valores em centavos. Atualizar `docs/rastreabilidade.md` e citar RF no PR e testes. Não antecipar F2/F3 sem aprovação.


</details>

<details><summary>#91 Assinaturas — cliente assina pela vitrine com pausa, troca e pagamento (RF-411; após #20 e #40)</summary>

## Contexto
Lacuna de mercado (Page de concorrentes): na MARMITAS a cozinha lança tudo e o cliente não assina nem troca o prato sozinho; MarmitaFitSync cobra R$ 497/mês para isso. A #20 cobre o corte inicial interno (o produtor cria a assinatura) e deixa **autoatendimento e cobrança recorrente do cliente fora do corte**. Esta issue é a etapa seguinte.

## Escopo proposto
- Na vitrine: plano semanal (dias, itens ou "cardápio da semana", retirada/entrega), cadastro do cliente com consentimento (RF-703), confirmação.
- Link do cliente (token, como o acompanhamento RF-307) para pausar, pular uma data e trocar itens até o horário de corte.
- Cobrança por ciclo: Pix por ocorrência ou por semana; automática quando o Pix dinâmico (#40) existir; sem cartão guardado.
- Produção e lista de compras já consideram os pedidos gerados (RF-502/503/504).

## Gate
RF-411 é F2: exige aprovação do dono, ADR e atualização da seção 14 (como na #20). Definir política de ocorrência perdida e reembolso.

## Aceite
Testes de pausa, pulo, troca após o corte (bloqueada), job repetido idempotente, fuso; isolamento; E2E mobile do cliente assinando e pausando.

## Dependências
#20 (modelo e geração de pedidos), #40 (Pix dinâmico) para cobrança automática. Componentes da vitrine também mudam na #84: coordenar.

## Referências
RF-411, módulo ASSINATURAS (seção 4); Page de concorrentes: https://cursor.com/canvas/store-c2fcf1f0-0a1c-4356-868f-ff609ee37633/fbec14f3-156b-4817-9fc2-4e3559f27eb4

## Padrão do PR
Seguir `AGENTS.md`: `prismaDoTenant(tenantId)` com tenant da sessão, Zod na entrada, UI só Astryx (sem tags cruas nem `style`), componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`, Conventional Commits citando o RF, teste de isolamento em endpoint novo e `docs/rastreabilidade.md` atualizado. Pronto = `pnpm lint`, `typecheck`, `test:unit`, `test:isolamento` e `test:e2e` verdes no CI.


</details>

---

### #99 — [Entrega] Ativação e crescimento: primeiro produto em 2 minutos e vitrine fácil de achar

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/99
- **Autor:** Alorencatto
- **Labels:** enhancement, decisao, entrega, onda-2
- **Assignees:** —
- **Criada em:** 2026-12-02 20:56:04 UTC
- **Atualizada em:** 2026-12-04 09:18:36 UTC
- **Fechada em:** 2026-12-04 09:18:36 UTC

#### Descrição

## Objetivo
Reduzir o tempo até o primeiro valor: kit inicial por tipo de operação, acesso e compartilhamento visíveis da vitrine e canais de aquisição (selo, calculadora pública e páginas por intenção).

## Escopo
- **Ativação (#86):** kit inicial por tipo de operação e primeiro produto em 2 minutos (RF-003).
- **Vitrine visível (#74):** acesso e compartilhamento da vitrine na navegação (RF-312/RF-302).
- **Aquisição (#94):** selo 'Feito com Pratio', calculadora pública e páginas por intenção; inclui decisão de produto marcada com label `decisao`.

## Fora de escopo
Planos e cobrança (#97); performance da vitrine (#102).

## RFs
RF-003, RF-302, RF-312; RFs novos de ativação e aquisição.

## Critérios de aceite
- [ ] Onboarding com kit por tipo de operação (marmita fit, bolos, etc.)
- [ ] Primeiro produto publicado em ≤ 2 minutos (medido por evento de produto)
- [ ] Link/QR/compartilhamento da vitrine acessíveis da navegação
- [ ] Selo 'Feito com Pratio' na vitrine (com opção definida para planos pagos)
- [ ] Calculadora pública e páginas por intenção com SEO básico
- [ ] Decisão de produto do #94 registrada

### Padrão de todo PR desta entrega
- [ ] Testes cobrindo o escopo (unidade e integração; E2E quando houver fluxo de tela)
- [ ] Teste de isolamento entre tenants para todo endpoint novo
- [ ] `docs/rastreabilidade.md` atualizado no PR e RF citado nos commits (Conventional Commits)
- [ ] ADR quando houver decisão de arquitetura ou de produto
- [ ] Lint, typecheck, testes, build e E2E verdes na CI; componentes ≤ 300 linhas

## Dependências
#95, #97 (planos definem o selo). Usa a instrumentação de #95.

## Onda
Onda 2: ativação e uso diário (label `onda-2`).

## Consolida
- #86 Ativação — kit inicial por tipo de operação e primeiro produto em 2 minutos (RF-003; RF novo)
- #74 UX — Acesso visível à vitrine e compartilhamento (RF-312/RF-302)
- #94 Crescimento — selo Feito com Pratio, calculadora pública e páginas por intenção (aquisição; RF novo)

As issues acima serão fechadas como *not planned* com o comentário 'Consolidada em #99'. O conteúdo original delas está preservado abaixo.

## Material original das issues consolidadas

<details><summary>#86 Ativação — kit inicial por tipo de operação e primeiro produto em 2 minutos (RF-003; RF novo)</summary>

## Contexto
O Engrenou abre com 323 receitas prontas. No Pratio o produtor começa com tela vazia e precisa cadastrar insumo → receita → produto em três telas antes do primeiro preço. A seção 17 pede tempo até o primeiro cardápio ≤ 30 min e ≥ 80% dos produtos com custo.

## Tarefas
- Registrar o RF novo na seção 5 (ex.: "kit inicial") e ADR curto antes de codar (regra 3).
- Kit opcional por tipo de operação (marmita fit, marmita tradicional, doces): insumos comuns com unidade e embalagem típicas, sem preço inventado (preço em branco, destacado para preencher), 3 a 5 receitas modelo. Aplicação idempotente, desfazível, por tenant.
- Assistente "primeiro produto": nome → ingredientes (cria insumo ao digitar) → rendimento → preço sugerido, usando os services existentes (RF-101, RF-201, RF-203, RF-205).
- Oferecer no onboarding (RF-003) e no estado vazio de Produtos.
- Evento de produto `kit_aplicado` (sem PII) para medir ativação.

## Aceite
Teste de integração: aplicar kit duas vezes não duplica; isolamento entre tenants; E2E mobile do cadastro ao primeiro preço sugerido em até 2 minutos de interação; nenhum preço de exemplo vira custo real sem confirmação.

## Referências
RF-003, seção 17, seção 18 (onboarding difícil); #51 (IA.1, importação assistida) é complementar; Page de concorrentes: https://cursor.com/canvas/store-c2fcf1f0-0a1c-4356-868f-ff609ee37633/fbec14f3-156b-4817-9fc2-4e3559f27eb4; Page do plano de UX: https://cursor.com/canvas/store-c2fcf1f0-0a1c-4356-868f-ff609ee37633/2b4d6c4d-5514-4e03-9d36-8b14ab98287a

## Padrão do PR
Seguir `AGENTS.md`: `prismaDoTenant(tenantId)` com tenant da sessão, Zod na entrada, UI só Astryx (sem tags cruas nem `style`), componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`, Conventional Commits citando o RF, teste de isolamento em endpoint novo e `docs/rastreabilidade.md` atualizado. Pronto = `pnpm lint`, `typecheck`, `test:unit`, `test:isolamento` e `test:e2e` verdes no CI.


</details>

<details><summary>#74 UX — Acesso visível à vitrine e compartilhamento (RF-312/RF-302)</summary>

Relato do teste local: a vitrine já existe em /{slug} e o link aparece nos cardápios publicados, porém é difícil encontrá-lo. Criar acesso permanente e identificável no painel/configuração ou navegação, com Abrir, Copiar link e Compartilhar, inclusive estado sem cardápio publicado com orientação para publicar. Não expor slug de outro tenant; tratar tenant suspenso e vitrine indisponível. Aceite: encontrar o link em desktop/mobile em até dois passos, URL correta, cópia e abertura, testes de estado publicado/não publicado e isolamento. RF-312 complementa RF-302.


</details>

<details><summary>#94 Crescimento — selo Feito com Pratio, calculadora pública e páginas por intenção (aquisição; RF novo)</summary>

## Contexto
A Page de concorrentes recomenda canais de aquisição que dependem de produto: o produtor já compartilha a vitrine, o recibo e o acompanhamento no WhatsApp, e calculadoras grátis (Receitório, Custello) atraem quem procura "quanto cobrar".

## Proposta (hipóteses a decidir)
- Selo discreto "Feito com Pratio" com link na vitrine, recibo PDF e acompanhamento do plano Grátis (removível nos pagos).
- Calculadora de preço pública sem cadastro (usa o domínio `lib/domain` de preço, sem banco), com CTA para criar conta levando a receita.
- Páginas por intenção (sistema para marmitaria, para confeitaria, quanto cobrar por marmita) com metadados e og:image.
- Evento de produto para origem do cadastro (sem PII).

## Gate
Decisão do dono (selo no Grátis e tom de marca, seção 1/13). Registrar RF na seção 5 e ADR antes de codar.

## Aceite
Calculadora pública sem chamada ao banco e com teste de domínio; selo some nos planos pagos (teste); páginas com Lighthouse SEO ≥ 90; evento de origem registrado.

## Referências
Seções 1, 13 e 17; Page de concorrentes (Aquisição e distribuição): https://cursor.com/canvas/store-c2fcf1f0-0a1c-4356-868f-ff609ee37633/fbec14f3-156b-4817-9fc2-4e3559f27eb4

## Padrão do PR
Seguir `AGENTS.md`: `prismaDoTenant(tenantId)` com tenant da sessão, Zod na entrada, UI só Astryx (sem tags cruas nem `style`), componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`, Conventional Commits citando o RF, teste de isolamento em endpoint novo e `docs/rastreabilidade.md` atualizado. Pronto = `pnpm lint`, `typecheck`, `test:unit`, `test:isolamento` e `test:e2e` verdes no CI.


</details>

---

### #100 — [Entrega] Pedidos no dia a dia: aviso de novo pedido, pedido manual rápido e autocomplete

- **Estado:** OPEN
- **URL:** https://github.com/Alorencatto/pratio/issues/100
- **Autor:** Alorencatto
- **Labels:** enhancement, entrega, onda-2
- **Assignees:** —
- **Criada em:** 2026-12-02 20:56:10 UTC
- **Atualizada em:** 2026-12-02 20:56:10 UTC

#### Descrição

## Objetivo
Acelerar a rotina de pedidos: avisar o dono de pedido novo, permitir repetir o último pedido do cliente e reduzir digitação com autocomplete nas referências entre cadastros.

## Escopo
- **Aviso de pedido novo (#87):** e-mail, contador na navegação e atualização automática da lista.
- **Pedido manual rápido (#88):** repetir o último pedido do cliente e data padrão (RF-401, RF-412).
- **Autocomplete (#73):** autocomplete em referências entre cadastros (RF-011).

## Fora de escopo
WhatsApp automático via API (#105).

## RFs
RF-011, RF-401, RF-412; RF novo (aviso).

## Critérios de aceite
- [ ] Pedido da vitrine dispara e-mail e atualiza o contador na navegação
- [ ] 'Repetir último pedido' cria o pedido com itens do último e data padrão
- [ ] Autocomplete funcional por teclado e leitor de tela nas referências entre cadastros
- [ ] Testes de isolamento e E2E do fluxo pedido novo → aviso → aceite

### Padrão de todo PR desta entrega
- [ ] Testes cobrindo o escopo (unidade e integração; E2E quando houver fluxo de tela)
- [ ] Teste de isolamento entre tenants para todo endpoint novo
- [ ] `docs/rastreabilidade.md` atualizado no PR e RF citado nos commits (Conventional Commits)
- [ ] ADR quando houver decisão de arquitetura ou de produto
- [ ] Lint, typecheck, testes, build e E2E verdes na CI; componentes ≤ 300 linhas

## Dependências
#95.

## Onda
Onda 2: ativação e uso diário (label `onda-2`).

## Consolida
- #73 UX — Autocomplete em referências entre cadastros (RF-011)
- #87 Pedidos — aviso de pedido novo da vitrine: e-mail, contador na navegação e atualização (RF novo)
- #88 Pedidos — pedido manual rápido: repetir último pedido do cliente e data padrão (RF-401, RF-412)

As issues acima serão fechadas como *not planned* com o comentário 'Consolidada em #100'. O conteúdo original delas está preservado abaixo.

## Material original das issues consolidadas

<details><summary>#73 UX — Autocomplete em referências entre cadastros (RF-011)</summary>

Relato do teste local: relações entre entidades são selecionadas por listas simples. Substituir escolhas de insumo, receita, produto, cliente, fornecedor e referência nutricional por busca/autocomplete Astryx com identificação pelo ID; auditar editores, pedidos, cardápios, compras e demais formulários. Preservar Selector para enums curtos (status, tipo, unidade), que não são referências. Aceite: busca por nome, seleção/reabertura, vazio e erro, opções paginadas quando necessário, teclado e mobile, autorização/tenant no servidor. RF-011, docs/produto-saas.md seções 5.1, 21 e 22.


</details>

<details><summary>#87 Pedidos — aviso de pedido novo da vitrine: e-mail, contador na navegação e atualização (RF novo)</summary>

## Contexto
Pedido feito na vitrine não avisa o produtor: ele só descobre ao abrir Pedidos ou Hoje. Concorrentes de cardápio (Anota AI, Goomer) avisam na hora. WhatsApp automático (RF-407, #41) é F2/Pro.

## Tarefas
- Registrar o RF na seção 5 antes de codar.
- E-mail imediato ao Dono/Gerente quando entra pedido pela vitrine (envio fora do caminho da resposta, com `after()`; sem dado sensível além do necessário), com opção de desligar em Configurações.
- Contador de pedidos novos não vistos na navegação (barra inferior e menu lateral).
- Atualização a cada 60 s em Hoje e Pedidos enquanto a aba está visível, e botão de atualizar óbvio no celular.
- Preparar o ponto de extensão para push quando o PWA tiver notificações (F3).

## Aceite
Teste de integração do envio (Mailpit no CI); contador zera ao abrir o pedido; isolamento entre tenants; E2E: pedido na vitrine aparece no painel sem recarregar.

## Referências
RF-303, RF-402, RF-406, #41; Page do plano de UX (onda 2, "Aviso de pedido novo"): https://cursor.com/canvas/store-c2fcf1f0-0a1c-4356-868f-ff609ee37633/2b4d6c4d-5514-4e03-9d36-8b14ab98287a

## Padrão do PR
Seguir `AGENTS.md`: `prismaDoTenant(tenantId)` com tenant da sessão, Zod na entrada, UI só Astryx (sem tags cruas nem `style`), componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`, Conventional Commits citando o RF, teste de isolamento em endpoint novo e `docs/rastreabilidade.md` atualizado. Pronto = `pnpm lint`, `typecheck`, `test:unit`, `test:isolamento` e `test:e2e` verdes no CI.


</details>

<details><summary>#88 Pedidos — pedido manual rápido: repetir último pedido do cliente e data padrão (RF-401, RF-412)</summary>

## Contexto
O pedido manual (RF-401) tem muitos campos; quem recebe pedido pelo WhatsApp precisa lançar em segundos. RF-412 já duplica um pedido aberto, mas não há "repetir o último pedido deste cliente" no formulário.

## Tarefas
- No formulário de pedido: ao escolher o cliente, oferecer "Repetir último pedido" (itens e quantidades, preços vigentes, nova data).
- Data padrão = próximo dia com cardápio publicado (ou amanhã), editável.
- Busca única de cliente e produto (usar o autocomplete da #73 quando estiver pronto).
- Formulário em uma coluna no celular, com o essencial primeiro e o resto em "Mais opções".

## Aceite
E2E mobile: cliente recorrente → repetir → salvar em até 3 toques além da confirmação; preços recalculados pelo domínio; isolamento entre tenants.

## Dependências
#73 (autocomplete) recomendado, não bloqueante.

## Referências
RF-401, RF-412; Page do plano de UX (onda 2, "Pedido manual em 3 toques"): https://cursor.com/canvas/store-c2fcf1f0-0a1c-4356-868f-ff609ee37633/2b4d6c4d-5514-4e03-9d36-8b14ab98287a

## Padrão do PR
Seguir `AGENTS.md`: `prismaDoTenant(tenantId)` com tenant da sessão, Zod na entrada, UI só Astryx (sem tags cruas nem `style`), componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`, Conventional Commits citando o RF, teste de isolamento em endpoint novo e `docs/rastreabilidade.md` atualizado. Pronto = `pnpm lint`, `typecheck`, `test:unit`, `test:isolamento` e `test:e2e` verdes no CI.


</details>

---

### #101 — [Entrega] UX e acessibilidade: tema, componentes do PR #77 e repaginação v2 com WCAG 2.2

- **Estado:** OPEN
- **URL:** https://github.com/Alorencatto/pratio/issues/101
- **Autor:** Alorencatto
- **Labels:** accessibility, enhancement, entrega, onda-2
- **Assignees:** —
- **Criada em:** 2026-12-02 20:56:15 UTC
- **Atualizada em:** 2026-12-02 21:51:12 UTC

#### Descrição

## Objetivo
Concluir a repaginação de UX: preferência de tema, integração dos componentes criados no PR #77 que ficaram sem uso e os itens restantes da repaginação v2 com checklist WCAG 2.2.

## Escopo
- **Tema (#75):** preferência Sistema/Claro/Escuro com marca (RF-012).
- **Componentes sem uso (#89):** integrar resumo de erros, calculadora fixa, tempo no estágio e demais componentes do PR #77.
- **Design system de formulários:** padrão único de formulário (ver seção abaixo). Primeira frente desta entrega.
- **Repaginação v2 (#90):** itens restantes das fases 1–3 e checklist WCAG 2.2.

## Fora de escopo
Redesenho de marca; novas telas de produto.

## RFs
RF-012; NFR de acessibilidade (seção 6).

## Critérios de aceite
- [ ] Tema Sistema/Claro/Escuro persistido e aplicado, sem flash
- [ ] Componentes do PR #77 integrados às telas previstas (ou removidos com justificativa)
- [ ] Itens das fases 1–3 da repaginação v2 concluídos
- [ ] Checklist WCAG 2.2 AA executado, com evidência
- [ ] Astryx Doctor verde; E2E de acessibilidade nos fluxos críticos

### Padrão de todo PR desta entrega
- [ ] Testes cobrindo o escopo (unidade e integração; E2E quando houver fluxo de tela)
- [ ] Teste de isolamento entre tenants para todo endpoint novo
- [ ] `docs/rastreabilidade.md` atualizado no PR e RF citado nos commits (Conventional Commits)
- [ ] ADR quando houver decisão de arquitetura ou de produto
- [ ] Lint, typecheck, testes, build e E2E verdes na CI; componentes ≤ 300 linhas

## Design system de formulários

Revisão pedida pelo dono em 02/12/2026. Diagnóstico com prints, especificação e plano completo: [Pratio: design system de formulários](https://cursor.com/canvas/store-c2fcf1f0-0a1c-4356-868f-ff609ee37633/0b752a08-221f-49ac-8158-05bbd3e0a8fb).

### Resumo do diagnóstico (main `2eff43b`)
- **Dois sistemas de formulário:** só 7 de 30 componentes de formulário usam React Hook Form + Zod (auth, onboarding, configurações, insumo). Produto, receita, pedido, cliente, cardápio e checkout guardam 8 a 19 `useState` e validam só no servidor.
- **Erro sem campo:** o servidor devolve `details` por campo (`lib/http/rota.ts`), mas esses formulários mostram só "Atenção: Dados inválidos." no topo, fora da tela, com o foco parado no botão.
- **Bug de dados:** em `components/produtos/formulario-produto.tsx:118` a unidade escolhida na composição é ignorada (`unidade: opcao.unidade`); 0,2 KG vira 0,2 G.
- **Mensagens em inglês:** schemas sem mensagem (`lib/schemas/produto.ts` etc.) devolvem "Too small: expected string to have >=2 characters".
- **Sem aviso de saída sem salvar** em nenhum formulário; teclado errado (telefone sem máscara, CEP sem `inputmode`, hora como texto "HH:MM" no cardápio e no pedido); campos lado a lado no celular; ações em ordem diferente em cada tela; botão do checkout desabilitado para validar; "obrigatório" e "opcional" misturados; alvos de 24–32 px.
- `ResumoDeErros` e `CalculadoraFixa` (PR #77) continuam sem uso; `ResumoDeErros` usa `div` crua com `eslint-disable`.

### Padrão proposto (só Astryx)
- `components/formulario/`: `Formulario` (form + `FormLayout defaultOptionality="required"` + RHF), `Secao`, `CampoTexto`, `CampoMoeda` (centavos, vazio = null), `CampoQuantidadeComUnidade`, `CampoTelefone` (máscara, grava E.164), `CampoData`/`CampoHora` (`DateInput`/`TimeInput`), `CampoSelecao`/`CampoBusca` (`Selector`/`Typeahead`), `BarraDeAcoes` (fixa até 768 px por CSS), `ResumoDeErros` — todos via `Controller`.
- Validação: mesmo schema no cliente e no servidor; mensagens humanas em `lib/validacao/mensagens.ts` + `z.config(z.locales.ptBR())`; valida no envio e revalida ao digitar depois; resumo focado com links; 422 mapeado para o campo; botão nunca desabilitado para validar.
- Layout: uma coluna no celular, seções, campos avançados fechados; só "opcional" marcado; aviso de saída sem salvar; toast de sucesso.

### Fatias (cada uma um PR `Refs #101`, nesta ordem, antes do tema e da #90)
1. **F1 Fundação:** `components/formulario/*`, `lib/validacao/mensagens.ts`, `@axe-core/playwright`, regra de lint que proíbe `TextInput`/`NumberInput` direto fora de `components/formulario` (exceto busca/filtros).
2. **F2 Produto:** corrigir a unidade ignorada, RHF + `esquemaProduto`, seções e "Avançado", barra com preço e margem, arquivo quebrado em ≤ 300 linhas.
3. **F3 Insumo:** insumo, preço em lote e fornecedor nos componentes base.
4. **F4 Checkout público:** quebrar `checkout-publico.tsx` (coordenar com #95), botão sempre ativo com resumo, telefone e CEP, data em dd/mm.
5. **F5 Pedido manual:** `Typeahead` de cliente, `TimeInput` na janela, endereço com CEP, pagamento/desconto/cancelamento, total na barra (coordenar com #100).
6. **F6 Cadastro e onboarding:** migrar para `Formulario`/`ResumoDeErros`, mostrar senha.
7. **F7 Demais cadastros:** receita, cardápio, cliente e endereços, configurações.
8. **F8 Painéis e trava:** estoque, produção, entregas, financeiro, equipe, piloto; axe obrigatório em todo E2E de formulário; `CalculadoraFixa` usada ou removida.

### Critérios de aceite do design system de formulários
- [ ] `components/formulario/` com os 10 componentes e testes unitários (formatação, parse, mapeamento de 422)
- [ ] Todos os formulários com React Hook Form + o schema do servidor
- [ ] Nenhuma mensagem de validação em inglês na tela
- [ ] Envio com erro: resumo no topo recebe foco, links para os campos, erro em cada campo (E2E)
- [ ] Erros 422 do servidor aparecem no campo certo
- [ ] Só "opcional" marcado (FormLayout), sem asterisco nem "· Obrigatório"
- [ ] `inputmode`/`autocomplete` conforme a tabela da Page; telefone gravado em E.164, moeda em centavos, hora com `TimeInput`, vazio nunca vira 0
- [ ] Uma coluna até 768 px decidida por CSS (sem desenhar o layout de desktop no primeiro paint)
- [ ] `BarraDeAcoes` padrão (primário à direita, Cancelar); botão de enviar nunca desabilitado para validar
- [ ] Aviso de saída sem salvar em produto, receita, insumo, pedido, cliente e cardápio; toast em todo salvar
- [ ] Alvos ≥ 44 × 44 px e campo focado nunca coberto por barra fixa ou botão flutuante (E2E em 412 × 480)
- [ ] axe sem violação serious/critical nos formulários (WCAG 2.2: 3.3.1, 3.3.2, 3.3.7, 3.3.8, 2.5.8, 2.4.11, 1.3.5)
- [ ] Teste de regressão: unidade da composição do produto respeitada
- [ ] `ResumoDeErros` usado; `CalculadoraFixa` usada ou removida

## Dependências
#95.

## Onda
Onda 2: ativação e uso diário (label `onda-2`).

## Consolida
- #75 UX — Preferência de tema Sistema/Claro/Escuro com marca (RF-012)
- #89 UX — integrar componentes do PR #77 que ficaram sem uso (resumo de erros, calculadora fixa, tempo no estágio, estados vazios, linha do tempo)
- #90 UX — itens restantes da repaginação v2 (fases 1–3) e checklist WCAG 2.2

As issues acima serão fechadas como *not planned* com o comentário 'Consolidada em #101'. O conteúdo original delas está preservado abaixo.

## Material original das issues consolidadas

<details><summary>#75 UX — Preferência de tema Sistema/Claro/Escuro com marca (RF-012)</summary>

Relato do teste local: Theme usa mode=system e a cor do tenant já é aplicada, mas não há controle visível da preferência. Expor escolha Sistema/Claro/Escuro no painel, persistir por usuário/navegador, renderizar no SSR sem flash e verificar tokens de marca/contraste nos dois modos. A vitrine hoje é clara por decisão D17; manter esse escopo explícito ou registrar ADR se alterar. Aceite: troca imediata, preferência após reload e login, sistema acompanha SO, contraste e marca em mobile/desktop, sem afetar outros tenants. RF-012, seções 5.1 e 21.7.


</details>

<details><summary>#89 UX — integrar componentes do PR #77 que ficaram sem uso (resumo de erros, calculadora fixa, tempo no estágio, estados vazios, linha do tempo)</summary>

## Contexto
O PR #77 criou componentes que hoje não são importados por nenhuma tela da `main` (conferido com `git grep` em 02/12):
- `components/comuns/resumo-de-erros.tsx` (erros no padrão GOV.UK, item 1.7 do plano de UI). A descrição do PR cita arquivos que não existem no repo (`app/(auth)/cadastro/page.tsx`, `components/produtos/form-produto.tsx`, `components/pedidos/form-pedido.tsx`).
- `components/produtos/calculadora-fixa.tsx` (custo, sugerido e margem sempre visíveis, item 1.8).
- `components/hoje/tempo-no-estagio.tsx` (tempo no estágio no Hoje e no kanban, item 3.6).
- `components/comuns/empty-state-primeiro-uso.tsx` e `empty-state-filtro.tsx` (item 1.4).
- `components/cardapios/linha-do-tempo-pedido.tsx` (acompanhamento pós-checkout, item 2.7).

## Tarefas
- Ligar o resumo de erros nos formulários reais: cadastro e login (`components/auth/*`), onboarding, produto, receita, insumo, pedido, cliente e configurações. Validar no envio, mensagem no campo, foco no resumo.
- Usar a calculadora fixa em `formulario-produto.tsx` e no resumo de receita sem cobrir campos nem a navegação (WCAG 2.4.11).
- Tempo no estágio nos cards do Hoje e do kanban.
- Estados vazios: primeiro uso com uma ação; filtro vazio com "Limpar filtros".
- Linha do tempo na página de acompanhamento `app/(vitrine)/[slug]/pedido/[token]`.
- Apagar o que não for usado depois disso.

## Aceite
Nenhum componente órfão (`git grep` do nome mostra uso fora do próprio arquivo); E2E mobile de erro de formulário, calculadora visível com teclado aberto e acompanhamento; foco não encoberto.

## Referências
PR #77; Page do plano de UI (fases 1 a 3): https://cursor.com/canvas/store-c2fcf1f0-0a1c-4356-868f-ff609ee37633/bd5d38f9-007d-4bb4-8142-93b07b2f1bfe

## Padrão do PR
Seguir `AGENTS.md`: `prismaDoTenant(tenantId)` com tenant da sessão, Zod na entrada, UI só Astryx (sem tags cruas nem `style`), componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`, Conventional Commits citando o RF, teste de isolamento em endpoint novo e `docs/rastreabilidade.md` atualizado. Pronto = `pnpm lint`, `typecheck`, `test:unit`, `test:isolamento` e `test:e2e` verdes no CI.


</details>

<details><summary>#90 UX — itens restantes da repaginação v2 (fases 1–3) e checklist WCAG 2.2</summary>

## Contexto
O PR #77 cobriu parte do plano de repaginação (wordmark, banner, FAB, skip link, stepper de 44 px, og:image, checkout com labels e autocomplete, ações rápidas com desfazer no kanban, cards em produtos e receitas). Os itens abaixo não aparecem no diff do #77 e precisam ser conferidos na `main` antes de implementar (marcar como feito no PR se já estiverem):

- 1.1 Cards no celular também em insumos e clientes (`CartaoDeLista` só é usado em produtos e receitas).
- 1.2 Formulário de produto e receita sem o Salvar cobrir campos.
- 1.3 Pedido novo em uma coluna (ver também a #88).
- 1.5 Top bar e item Mais na navegação inferior.
- 1.6 Tokens de tipo e densidade no tema `pratio`.
- 2.1 Período da vitrine em pt-BR (nenhuma data ISO visível).
- 2.4 Carrinho fixo com CTA de contraste AA.
- 2.5 Checkout vazio com volta ao cardápio, nunca travar em "Carregando…".
- 3.2 Feedback otimista (copiar Pix, compartilhar, status) com toast.
- 3.3 Filtros de pedidos em BottomSheet no celular.
- 3.4 Atualizar Hoje e Pedidos com gesto ou botão óbvio.
- 3.5 Acessibilidade AA amostrada: um `main`, foco visível e não encoberto, alvos 44/24 px, contraste.
- Checklist de PR do plano (Nielsen, WCAG 2.2 2.5.8/2.4.7/2.4.11, formulários, checkout).

## Aceite
Cada item fechado com captura mobile (Pixel 7) e desktop no PR; E2E de não sobreposição; contraste medido. Um PR por grupo de telas para evitar conflito.

## Referências
Page do plano de UI: https://cursor.com/canvas/store-c2fcf1f0-0a1c-4356-868f-ff609ee37633/bd5d38f9-007d-4bb4-8142-93b07b2f1bfe; `docs/superpowers/specs/2026-12-02-repaginacao-ui_6a1e.md`; seções 12 e 21; #31 (acessibilidade).

## Padrão do PR
Seguir `AGENTS.md`: `prismaDoTenant(tenantId)` com tenant da sessão, Zod na entrada, UI só Astryx (sem tags cruas nem `style`), componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`, Conventional Commits citando o RF, teste de isolamento em endpoint novo e `docs/rastreabilidade.md` atualizado. Pronto = `pnpm lint`, `typecheck`, `test:unit`, `test:isolamento` e `test:e2e` verdes no CI.


</details>

---

### #102 — [Entrega] Vitrine rápida e com fotos: storage S3, compressão e cache

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/102
- **Autor:** Alorencatto
- **Labels:** enhancement, entrega, onda-3
- **Assignees:** —
- **Criada em:** 2026-12-02 20:56:20 UTC
- **Atualizada em:** 2026-12-04 09:19:00 UTC
- **Fechada em:** 2026-12-04 09:19:00 UTC

#### Descrição

## Objetivo
Deixar a vitrine pública bonita e rápida: fotos de produto com storage S3 e compressão no celular, cache por slug e carrinho persistente, com LCP ≤ 1,5 s.

## Escopo
- **Fotos (#92):** upload com compressão no celular, storage S3, exibição na vitrine (RF-203, RF-302).
- **Performance (#93):** cache por slug e carrinho persistente (RF-302, RF-303), meta de LCP ≤ 1,5 s.

## Fora de escopo
Tabela nutricional na vitrine (#96); CDN de terceiros além do necessário.

## RFs
RF-203, RF-302, RF-303.

## Critérios de aceite
- [ ] Upload com compressão no cliente, limites de tamanho e formatos
- [ ] Storage S3 com URLs por tenant e política de acesso
- [ ] Vitrine exibe foto com `next/image` e fallback sem foto
- [ ] Cache por slug com invalidação ao editar cardápio/produto
- [ ] Carrinho persistente entre visitas
- [ ] LCP ≤ 1,5 s medido e registrado

### Padrão de todo PR desta entrega
- [ ] Testes cobrindo o escopo (unidade e integração; E2E quando houver fluxo de tela)
- [ ] Teste de isolamento entre tenants para todo endpoint novo
- [ ] `docs/rastreabilidade.md` atualizado no PR e RF citado nos commits (Conventional Commits)
- [ ] ADR quando houver decisão de arquitetura ou de produto
- [ ] Lint, typecheck, testes, build e E2E verdes na CI; componentes ≤ 300 linhas

## Dependências
#95, #96 (a vitrine passa a renderizar `nutricao`; coordenar o cache).

## Onda
Onda 3: retenção e crescimento (label `onda-3`).

## Consolida
- #92 Vitrine — fotos de produto com storage S3 e compressão no celular (RF-203, RF-302)
- #93 Vitrine — performance: cache por slug e carrinho persistente (RF-302, RF-303; LCP ≤ 1,5 s)

As issues acima serão fechadas como *not planned* com o comentário 'Consolidada em #102'. O conteúdo original delas está preservado abaixo.

## Material original das issues consolidadas

<details><summary>#92 Vitrine — fotos de produto com storage S3 e compressão no celular (RF-203, RF-302)</summary>

## Contexto
RF-203 prevê foto do produto, mas a `main` só tem storage de logo (`lib/storage/logos.ts`). Vitrine sem foto converte menos que Kyte, Goomer e Dora. O `.env` já prevê storage S3 compatível; a decisão de provedor ficou pendente.

## Tarefas
- ADR de mídia: provedor S3 compatível (ou Vercel Blob), limites de tamanho, formatos, URL assinada, custo por tenant e remoção.
- Upload com compressão no celular antes do envio, validação de tipo no servidor, uma foto principal por produto.
- Exibir na vitrine (com `next/image` ou equivalente permitido), og:image e lista de produtos; fallback com a cor da marca.
- Respeitar limites do plano se a decisão da #85 limitar fotos.

## Aceite
Teste de upload inválido, isolamento (tenant A não lê nem apaga foto de B), LCP da vitrine medido em 4G; E2E de upload no celular.

## Referências
RF-203, RF-302, ADR 0013 (marca por tenant), #28 (revisão de upload), #31 (LCP ≤ 1,5 s).

## Padrão do PR
Seguir `AGENTS.md`: `prismaDoTenant(tenantId)` com tenant da sessão, Zod na entrada, UI só Astryx (sem tags cruas nem `style`), componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`, Conventional Commits citando o RF, teste de isolamento em endpoint novo e `docs/rastreabilidade.md` atualizado. Pronto = `pnpm lint`, `typecheck`, `test:unit`, `test:isolamento` e `test:e2e` verdes no CI.


</details>

<details><summary>#93 Vitrine — performance: cache por slug e carrinho persistente (RF-302, RF-303; LCP ≤ 1,5 s)</summary>

## Contexto
A vitrine é dinâmica a cada acesso e o carrinho fica em `sessionStorage` (`components/cardapios/vitrine-cardapio.tsx` e `checkout-publico.tsx`): some se o cliente abre o link do WhatsApp em outra aba ou navegador. A meta da seção 6 é LCP ≤ 1,5 s na vitrine.

## Tarefas
- Cache da leitura pública por slug com Cache Components do Next 16 (`use cache` + `cacheTag`) e invalidação ao publicar, editar cardápio, preço ou capacidade. Capacidade e corte continuam validados no servidor no checkout.
- Carrinho em `localStorage` com validade (ex.: 24 h) e revalidação de itens e preços ao abrir o checkout.
- Medir LCP em 4G simulado antes e depois e registrar no PR.

## Aceite
Teste de que a vitrine nunca mostra item despublicado depois da invalidação; checkout recusa item esgotado mesmo com carrinho antigo; LCP medido; isolamento entre tenants no cache (chave inclui o tenant).

## Referências
RF-302, RF-303, RF-304, seção 6, #31; Page do plano de UX (system design): https://cursor.com/canvas/store-c2fcf1f0-0a1c-4356-868f-ff609ee37633/2b4d6c4d-5514-4e03-9d36-8b14ab98287a

## Padrão do PR
Seguir `AGENTS.md`: `prismaDoTenant(tenantId)` com tenant da sessão, Zod na entrada, UI só Astryx (sem tags cruas nem `style`), componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`, Conventional Commits citando o RF, teste de isolamento em endpoint novo e `docs/rastreabilidade.md` atualizado. Pronto = `pnpm lint`, `typecheck`, `test:unit`, `test:isolamento` e `test:e2e` verdes no CI.


</details>

---

### #103 — [Entrega] Estoque, financeiro e entregas: fechar a Fase 2 operacional

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/103
- **Autor:** Alorencatto
- **Labels:** enhancement, fase-2, entrega, onda-3
- **Assignees:** —
- **Criada em:** 2026-12-02 20:56:26 UTC
- **Atualizada em:** 2026-12-03 19:18:16 UTC
- **Fechada em:** 2026-12-03 19:18:16 UTC

#### Descrição

## Objetivo
Fechar a operação da Fase 2: estoque e ordem de produção, financeiro leve e entregas com zonas, entregador e rota simples.

## Escopo
- **Estoque (#44):** insumos e prontos, compras, ordem diária, baixa e reversão, saldo na lista (RF-801 a RF-805, RF-505, RF-408).
- **Financeiro (#45):** RF-901/902 (painel por período e margens) já implementados localmente; resta RF-903–905 e RF-704 (rankings e segmentos), **adiados por decisão do dono**.
- **Entregas (#46):** zonas por bairro com taxa/mínimo/prazo, papel Entregador e rota simples (RF-602/604/605).

## Fora de escopo
Comprovante de entrega (RF-606, Fase 3); roteirização otimizada.

## RFs
RF-801–805, RF-505, RF-408, RF-901–905, RF-704, RF-602/604/605.

## Critérios de aceite
- [ ] Estoque aceito e revisado (ADRs 0023–0027), com E2E de baixa e reversão
- [ ] Financeiro RF-901/902 aceito; RF-903–905 e RF-704 mantidos como backlog explícito até decisão do dono
- [ ] `ZonaEntrega` por bairro (taxa, mínimo, prazo) usada no checkout
- [ ] Papel Entregador com visão restrita e status 'saiu para entrega'/'entregue'
- [ ] Rota simples por bairro com links de mapa
- [ ] Testes de isolamento e de autorização por papel

### Padrão de todo PR desta entrega
- [ ] Testes cobrindo o escopo (unidade e integração; E2E quando houver fluxo de tela)
- [ ] Teste de isolamento entre tenants para todo endpoint novo
- [ ] `docs/rastreabilidade.md` atualizado no PR e RF citado nos commits (Conventional Commits)
- [ ] ADR quando houver decisão de arquitetura ou de produto
- [ ] Lint, typecheck, testes, build e E2E verdes na CI; componentes ≤ 300 linhas

## Dependências
#95. Entregas dependem da agenda/taxa fixa já entregues em S7 (#18, fechada).

## Onda
Onda 3: retenção e crescimento (label `onda-3`).

## A verificar antes de implementar
#44 está com o label `status: implementado localmente` e comentário de implementação; #45 tem RF-901/902 implementados localmente. Verificar na `main` e marcar o checklist.

> Nenhuma issue foi fechada como 'já implementada'. O que já existe na `main` deve ser confirmado no PR e marcado nos checklists acima.

## Consolida
- #44 F2.7 — Módulo ESTOQUE e ordem de produção (RF-801 a RF-805, RF-505, RF-408; F2)
- #45 F2.8 — Financeiro leve, rankings e segmentos (RF-901 a RF-905, RF-704; F2)
- #46 F2.9 — Entregas na Fase 2: zonas, entregador e rota simples (RF-602/604/605; F2)

As issues acima serão fechadas como *not planned* com o comentário 'Consolidada em #103'. O conteúdo original delas está preservado abaixo.

## Material original das issues consolidadas

<details><summary>#44 F2.7 — Módulo ESTOQUE e ordem de produção (RF-801 a RF-805, RF-505, RF-408; F2)</summary>

## Escopo
- Saldo de insumos com mínimo e alertas (RF-801); movimentações com saldo anterior e atual (RF-802).
- Baixa automática ao concluir produção (RF-803) e ordem de produção com marcação de produzido (RF-505).
- Registro de compras com atualização opcional do custo do insumo (RF-804).
- Estoque de produtos prontos (RF-805) e reversão de estoque no cancelamento (RF-408, quando o módulo estiver ativo).
- Integração com a lista de compras: passar a considerar o saldo (hoje `qtdeEmEstoque` é sempre 0).

## Cuidados
Módulo desligado por padrão (seção 4). Models já existem (`EstoqueInsumo`, `EstoqueProduto`, `MovimentacaoEstoque`, `Compra`, `OrdemProducao`); toda movimentação em transação, com testes de concorrência e de isolamento.


**Comentário de @Alorencatto em 2026-12-02T14:05:16Z:**

Estoque de insumos/produtos prontos, compras registradas, ordem diária, baixa e reversão, integração de saldo à lista estão implementados localmente (ADRs 0023–0027; testes de integração e E2E de estoque). Pendente revisão/aceite local antes de fechar; issue aberta.


</details>

<details><summary>#45 F2.8 — Financeiro leve, rankings e segmentos (RF-901 a RF-905, RF-704; F2)</summary>

## Escopo
- Dashboard: faturamento, nº de pedidos, ticket médio, a receber, recebido (RF-901).
- Margem por produto e por pedido a partir do custo snapshot (RF-902).
- Lançamentos de despesas e receitas avulsas (RF-903), rankings de produtos e clientes (RF-904), exportação CSV (RF-905).
- Segmentos de clientes: recorrentes, inativos há N dias, maiores compradores (RF-704).

## Cuidados
Gráficos com Recharts (D16). Custo e margem só para quem tem permissão (D45 e D50). Critérios dos totais explícitos, sem contar pagamento parcial duas vezes. Base para IA.5.


**Comentário de @Alorencatto em 2026-12-02T14:05:17Z:**

RF-901/902 implementados localmente: painel por período e margens por pedido/produto com custo snapshot, ADR 0028 e tests/integracao/financeiro.test.ts. RF-903–905 e RF-704 permanecem planejados; por decisão do dono, financeiro avançado foi adiado. Issue permanece aberta para esse escopo residual.


</details>

<details><summary>#46 F2.9 — Entregas na Fase 2: zonas, entregador e rota simples (RF-602/604/605; F2)</summary>

## Escopo
- Zonas de entrega por bairro com taxa, pedido mínimo e prazo (model `ZonaEntrega`), usadas no checkout.
- Papel Entregador com visão restrita às entregas elegíveis e status "saiu para entrega"/"entregue".
- Rota simples: ordenação por bairro e links de mapa, sem roteirização otimizada.

## Pré-condições
S7 concluída (#10), em especial #18 (taxa fixa e agenda). Comprovante de entrega (RF-606) é F3.


</details>

---

### #104 — [Entrega] Piloto, segurança e lançamento: backoffice, isolamento, observabilidade, privacidade e piloto

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/104
- **Autor:** Alorencatto
- **Labels:** enhancement, entrega, onda-4
- **Assignees:** —
- **Criada em:** 2026-12-02 20:56:32 UTC
- **Atualizada em:** 2026-12-04 09:19:14 UTC
- **Fechada em:** 2026-12-04 09:19:13 UTC

#### Descrição

## Objetivo
Chegar ao lançamento com segurança: backoffice do piloto, isolamento e proteção de rotas, observabilidade e backups, privacidade e termos, E2E/performance/acessibilidade dos fluxos críticos, piloto de duas semanas e PWA.

## Escopo
- **Backoffice do piloto (#27):** convite de negócio em CORTESIA, Pix manual auditado, listagem/status e suporte de leitura temporário (RF-010).
- **Segurança e isolamento (#28):** auditoria das rotas v1 e públicas, testes de isolamento entre tenants no CI, rate limit, sessão/cookies/segredos, upload e proteção de cron/webhook (NFR seção 6; sem RLS, que é F2).
- **Observabilidade e backups (#29):** Sentry, logs estruturados com correlação, alertas, `GET /api/health`, backup diário cifrado com restauração testada e runbook de incidente.
- **Privacidade e termos (#30):** anonimização, retenção, termos e DPA (RF-703; seção 16).
- **E2E, performance e acessibilidade (#31):** fluxos críticos.
- **Piloto e lançamento (#32):** piloto de duas semanas com 5–10 produtores (Fase 1a) e, após S8, 10 produtores ativos, ≥ 60% com primeiro pedido em 7 dias e ≥ 3 pagantes (Fase 1b), mais checklist de lançamento.
- **PWA (#33):** proposta de PWA instalável (alteração D11), antecipação de F3 que exige aprovação.
- **Épico (#12):** acompanhamento da S9.

## Fora de escopo
Planos e cobrança (#97); exportação/exclusão de conta e RLS (#105).

## RFs
RF-010, RF-703; NFR seção 6; seção 14 e 16.

## Critérios de aceite
- [ ] Backoffice do piloto revisado e aceito operacionalmente
- [ ] Testes de isolamento entre tenants e proteção de todas as rotas (incluindo rate limit unificado de #95)
- [ ] Sentry com erro simulado visível, `GET /api/health` refletindo indisponibilidade, logs correlacionáveis, restauração de backup testada e sem PII em logs/eventos
- [ ] Anonimização de cliente aceita; revisão jurídica de termos/DPA e política de retenção concluídas
- [ ] E2E, performance e acessibilidade dos fluxos críticos verdes
- [ ] PWA: decisão do dono (aprovar ou adiar), com manifest completo (maskable, atalhos, página offline) se aprovado
- [ ] Piloto de duas semanas executado com checklist de lançamento assinado

### Padrão de todo PR desta entrega
- [ ] Testes cobrindo o escopo (unidade e integração; E2E quando houver fluxo de tela)
- [ ] Teste de isolamento entre tenants para todo endpoint novo
- [ ] `docs/rastreabilidade.md` atualizado no PR e RF citado nos commits (Conventional Commits)
- [ ] ADR quando houver decisão de arquitetura ou de produto
- [ ] Lint, typecheck, testes, build e E2E verdes na CI; componentes ≤ 300 linhas

## Dependências
#95, #97, #101 (acessibilidade). Fecha a Onda 4.

## Onda
Onda 4: Pro completo e lançamento (label `onda-4`).

## A verificar antes de implementar
Há comentários de **implementação local** em #27 (backoffice) e #30 (anonimização, parte técnica). #12 e #28/#31/#33 têm comentários de referência com o estado atual na `main`. Verificar antes de reimplementar.

> Nenhuma issue foi fechada como 'já implementada'. O que já existe na `main` deve ser confirmado no PR e marcado nos checklists acima.

## Consolida
- #12 S9 — Endurecimento, piloto e lançamento (épico)
- #27 S9.1 — Backoffice mínimo e operação do piloto fechado (RF-010; Fase 1a)
- #28 S9.2 — Segurança, isolamento e proteção das rotas (NFR seção 6)
- #29 S9.3 — Observabilidade, health check e recuperação de dados (NFR seção 6)
- #30 S9.4 — Privacidade, termos e ciclo de dados para lançamento (RF-703; seção 16)
- #31 S9.5 — E2E, performance e acessibilidade de fluxos críticos (NFR seção 6)
- #32 S9.6 — Piloto de duas semanas e checklist de lançamento (NFR; seção 14)
- #33 S9a — Proposta de PWA instalável antes do lançamento (alteração D11)

As issues acima serão fechadas como *not planned* com o comentário 'Consolidada em #104'. O conteúdo original delas está preservado abaixo.

## Material original das issues consolidadas

<details><summary>#12 S9 — Endurecimento, piloto e lançamento (épico)</summary>

## Objetivo
Executar S9 das seções 6, 14, 16 e 22.5 em duas ondas: essencial para piloto fechado (Fase 1a), restante antes do lançamento público (Fase 1b).

## Escopo
Segurança e isolamento, observabilidade/health, backups e restauração, privacidade/LGPD, performance/acessibilidade, E2E mobile e desktop, operação do piloto e checklist de lançamento. A proposta de PWA (S9a) tem gate de aprovação próprio; push/offline de dados permanecem F3.

## Referências
`docs/produto-saas.md` seções 6, 14, 16, 21, 22.5.2 e 22.7. Em cada PR: RF ou seção NFR aplicável, testes, `docs/rastreabilidade.md`.

## Critérios de saída
Fase 1a: 5–10 produtores usando por duas semanas o fluxo completo sem ajuda. Fase 1b: 10 ativos por duas semanas, ≥60% com primeiro pedido em até 7 dias, ≥3 pagantes. Registrar números, período e fonte antes de declarar lançamento concluído.


**Comentário de @Alorencatto em 2026-12-01T08:37:09Z:**

## Execução vinculada
- [ ] #27 Backoffice mínimo do piloto (Fase 1a)
- [ ] #28 Segurança e isolamento (Fase 1a)
- [ ] #29 Observabilidade e backups (Fase 1a)
- [ ] #30 Privacidade e termos
- [ ] #31 E2E, performance e acessibilidade
- [ ] #32 Piloto e lançamento

#33 PWA é proposta F3 antecipada, fora da conclusão obrigatória sem aprovação.


</details>

<details><summary>#27 S9.1 — Backoffice mínimo e operação do piloto fechado (RF-010; Fase 1a)</summary>

Parent: #12. Fazer antes do gate #21; não depende da cobrança S8.

## Tarefas
- Criar tenant por convite com `AssinaturaSaas.status = CORTESIA`; administrar status e convite com autorização exclusiva da plataforma.
- Permitir registro manual de cobrança Pix do piloto, com valor/data/ator/referência e auditoria, sem gateway.
- Impersonação de suporte explicitamente iniciada/encerrada, motivo obrigatório e trilha do ator original; banner visível, duração limitada.
- Listagem mínima de tenants/status/métricas sem dados pessoais desnecessários; documentar procedimento de suporte.

## Aceite
Usuário comum não alcança backoffice; logs de impersonação e pagamento imutáveis/consultáveis; tenant A não acessa B; piloto pode ser operado sem edição direta do banco. Testar fluxo convite → cortesia → acesso.

## Padrão
Fonte: `docs/produto-saas.md` seções 6, 14, 16 e 22. Testes e evidências no PR; atualizar `docs/rastreabilidade.md` para RFs tocados. Não incluir F2/F3 sem aprovação formal.


**Comentário de @Alorencatto em 2026-12-02T14:05:09Z:**

Implementado localmente: convite de negócio em CORTESIA, Pix manual auditado, listagem/status, suporte temporário de leitura com banner e trilha (ADR 0029; tests/integracao/piloto.test.ts). Falta revisão/publicação em PR e aceite operacional; issue aberta.


</details>

<details><summary>#28 S9.2 — Segurança, isolamento e proteção das rotas (NFR seção 6)</summary>

Parent: #12. Essencial para Fase 1a.

## Tarefas
- Auditar rotas v1 e públicas: `tenantId` da sessão, filtros, papéis, entradas Zod e respostas sem custo/margem/PII indevidos.
- Cobrir leitura/escrita cruzada entre dois tenants no CI; checkout público não aceita tenant do body; testar IDs de outro tenant.
- Rate limit em login e checkout; tokens de sessão com hash, cookies seguros, segredos fora do código; erros sem stack para cliente.
- Revisar upload de imagens, validação de arquivo e URL assinada; proteção de cron/webhook por segredo/assinatura.
- Corrigir achados comprovados e documentar riscos residuais; não ampliar para RLS F2.

## Aceite
Suite de isolamento e autorização verde; evidência de rate limit e resposta pública segura; revisão de dependências/segredos sem credenciais expostas.

## Padrão
Fonte: `docs/produto-saas.md` seções 6, 14, 16 e 22. Testes e evidências no PR; atualizar `docs/rastreabilidade.md` para RFs tocados. Não incluir F2/F3 sem aprovação formal.


**Comentário de @Alorencatto em 2026-12-02T20:38:23Z:**

Referência: hoje há dois rate limits na `main`: em memória (`lib/auth/rate-limit.ts`, login, renovar, e-mails, logo) e em Postgres (PR #77, cadastro e checkout público). A unificação está na #82.


</details>

<details><summary>#29 S9.3 — Observabilidade, health check e recuperação de dados (NFR seção 6)</summary>

Parent: #12. Essencial para piloto e lançamento.

## Tarefas
- Integrar Sentry para erros de servidor/cliente, com ambiente, release e tenant pseudonimizado; retirar dados pessoais/segredos dos eventos.
- Logs estruturados com correlação de request, tenant e operação; alertas para checkout, webhook, cron e falhas de banco.
- `GET /api/health` com semântica de prontidão documentada; métricas mínimas de pedidos/ativação por tenant sem PII.
- Backup diário cifrado do Postgres, retenção e acesso mínimo; executar restauração em ambiente de teste e registrar tempo/resultado.
- Runbook de incidente, rollback e recuperação de webhook/cron.

## Aceite
Erro simulado visível no Sentry, health reflete indisponibilidade relevante, logs correlacionáveis, restauração testada e evidência registrada; nenhuma PII em logs/eventos.

## Padrão
Fonte: `docs/produto-saas.md` seções 6, 14, 16 e 22. Testes e evidências no PR; atualizar `docs/rastreabilidade.md` para RFs tocados. Não incluir F2/F3 sem aprovação formal.


</details>

<details><summary>#30 S9.4 — Privacidade, termos e ciclo de dados para lançamento (RF-703; seção 16)</summary>

Parent: #12. Depende de #17.

## Tarefas
- Revisar termos de uso, política de privacidade e DPA simples para controlador produtor/operadora plataforma com profissional competente antes do lançamento.
- Mostrar versões/links corretos no cadastro e checkout; marketing separado; dados sensíveis de nutrição continuam fora do MVP.
- Definir retenção de pedidos, clientes e logs, acesso de suporte e procedimento de solicitações do titular.
- Implementar o mínimo necessário no MVP para pedidos de acesso/correção/anonimização de cliente sem apagar agregados financeiros; se exigir RF-009 (F2), registrar decisão explícita de escopo antes de codar.
- Testar revogação de marketing, cliente legado, permissões e minimização.

## Aceite
Documentos aprovados e publicados, consentimentos auditáveis, procedimento de direitos do titular e retenção executável, sem coleta nutricional prematura.

## Padrão
Fonte: `docs/produto-saas.md` seções 6, 14, 16 e 22. Testes e evidências no PR; atualizar `docs/rastreabilidade.md` para RFs tocados. Não incluir F2/F3 sem aprovação formal.


**Comentário de @Alorencatto em 2026-12-02T14:05:11Z:**

Parte técnica implementada localmente: anonimização auditada de cliente preservando valores financeiros (lib/services/privacidade-do-cliente.ts; tests/integracao/privacidade-do-cliente.test.ts). Revisão jurídica de termos/DPA, retenção e demais critérios de lançamento não comprovados; issue aberta.


</details>

<details><summary>#31 S9.5 — E2E, performance e acessibilidade de fluxos críticos (NFR seção 6)</summary>

Parent: #12. Piloto: fluxos S0–S7; lançamento: incluir S8.

## Tarefas
- Playwright mobile/desktop: cadastro/onboarding, cardápio, checkout, confirmação, Hoje, produção, lista, entrega, pagamento e assinatura SaaS sandbox.
- Dois tenants determinísticos; teste de checkout para corte, pedido mínimo, capacidade concorrente, idempotência e ausência de custo na vitrine.
- Capturas das telas-chave em claro/escuro; revisão de foco, contraste, nomes acessíveis e alvos de toque ≥44 px.
- Medir páginas operacionais em 4G (meta ≤2 s) e LCP da vitrine (≤1,5 s); listas paginadas por cursor. Registrar ambiente e medições, corrigir gargalos concretos.
- Rodar lint, typecheck, testes, build e Astryx Doctor.

## Aceite
Suite reproduzível no CI; metas medidas ou desvio justificado com issue de correção antes do lançamento; nenhum bloqueio de navegação por teclado/mobile.

## Padrão
Fonte: `docs/produto-saas.md` seções 6, 14, 16 e 22. Testes e evidências no PR; atualizar `docs/rastreabilidade.md` para RFs tocados. Não incluir F2/F3 sem aprovação formal.


**Comentário de @Alorencatto em 2026-12-02T20:38:17Z:**

Referência: as falhas concretas do E2E na `main` (6 falhas e 2 instáveis no último run em que o job chegou a rodar, commit `e0ecd00`) estão na #80. O job E2E está pulado desde o PR #77 porque o lint falha antes (#79).


</details>

<details><summary>#32 S9.6 — Piloto de duas semanas e checklist de lançamento (NFR; seção 14)</summary>

Parent: #12. Coordenar com #27–#31 e #21.

## Fase 1a
- Convidar 5–10 produtores, registrar início/fim e acompanhar por duas semanas o fluxo cardápio → pedido → produção → compras sem ajuda.
- Coletar falhas, tempo até primeiro pedido, uso recorrente e feedback; corrigir bloqueadores e documentar evidência agregada.
- Só declarar gate para S8 se critério da seção 14 estiver atingido.

## Fase 1b
- Após S8, verificar 10 produtores ativos por duas semanas, ≥60% com primeiro pedido em até 7 dias e ≥3 pagantes.
- Checklist: domínio/HTTPS, e-mail, storage, backup/restauração, Sentry, segredos, suporte, termos, política/DPA, status do gateway, rollback e monitoramento.
- Registrar decisão de lançamento e riscos pendentes com responsável/prazo.

## Aceite
Evidência numérica e período explícitos; nenhuma etapa marcada concluída só por deploy técnico.

## Padrão
Fonte: `docs/produto-saas.md` seções 6, 14, 16 e 22. Testes e evidências no PR; atualizar `docs/rastreabilidade.md` para RFs tocados. Não incluir F2/F3 sem aprovação formal.


</details>

<details><summary>#33 S9a — Proposta de PWA instalável antes do lançamento (alteração D11)</summary>

## Gate obrigatório
Seção 22.5.2: PWA é F3 na seção 14/D11. Antes de implementar, obter aprovação do dono do produto, ADR e revisão de D11/seção 14. Relacionada ao épico #12.

## Corte proposto
- Web App Manifest com nome/ícones/cores Pratio e `display: standalone`.
- Atalhos Hoje, Novo pedido e Pedidos; página de indisponibilidade quando não há conexão.
- Verificar instalação e abertura em Android de entrada, navegação autenticada, ícones/tema da marca e atualização do app.
- Não guardar dados de negócio offline nem prometer operações offline.

## Fora do corte
Push, sincronização em segundo plano e fila local de mutações permanecem F3.

## Aceite
Manifest/ícones validados, instalação Android demonstrada, sem acesso indevido a telas autenticadas e sem cache de dados de cliente/pedido.

## Padrão
Fonte: `docs/produto-saas.md` seções 6, 14, 16 e 22. Testes e evidências no PR; atualizar `docs/rastreabilidade.md` para RFs tocados. Não incluir F2/F3 sem aprovação formal.


**Comentário de @Alorencatto em 2026-12-02T20:38:18Z:**

Referência: o PR #77 (mesclado em 02/12) já colocou na `main` `app/manifest.ts` com `display: standalone` e ícones PNG 192/512 (o maskable existe em `public/` mas não está no manifest; os atalhos Hoje/Novo pedido/Pedidos e a página de indisponibilidade não estão). Não houve ADR nem revisão de D11/seção 14. A decisão e a rastreabilidade estão na #81.


</details>

---

### #105 — [Entrega] Pro e plataforma: exportação de dados, jobs com WhatsApp, RLS e perfil do cliente

- **Estado:** CLOSED
- **URL:** https://github.com/Alorencatto/pratio/issues/105
- **Autor:** Alorencatto
- **Labels:** enhancement, fase-2, entrega, onda-4
- **Assignees:** —
- **Criada em:** 2026-12-02 20:56:38 UTC
- **Atualizada em:** 2026-12-04 09:27:30 UTC
- **Fechada em:** 2026-12-04 09:27:30 UTC

#### Descrição

## Objetivo
Reunir os recursos de plataforma para o plano Pro: exportação e exclusão de conta, jobs com pg-boss e WhatsApp automático, RLS no Postgres e perfil nutricional do cliente (posterior).

## Escopo
- **Dados do titular (#39):** exportação de dados e exclusão de conta (RF-009).
- **Jobs e WhatsApp (#41):** pg-boss e WhatsApp automático via API (RF-407).
- **RLS (#47):** Row Level Security no Postgres como defesa em profundidade (seção 8.2).
- **Perfil nutricional do cliente (#76):** RF-705, posterior; permanece fora do módulo nutricional atual.

## Fora de escopo
Equipe e convites (#38, PR #65 em andamento); insumos avançado (#42, PR #64).

## RFs
RF-009, RF-407, RF-705; seção 8.2.

## Critérios de aceite
- [ ] Exportação de dados completa por tenant e exclusão de conta com carência e auditoria
- [ ] Fila pg-boss com retry, idempotência e observabilidade; envio WhatsApp com opt-in
- [ ] RLS ativa com testes provando que o `prismaDoTenant` e as políticas se complementam
- [ ] Perfil nutricional do cliente (RF-705) só depois de aprovado pelo dono

### Padrão de todo PR desta entrega
- [ ] Testes cobrindo o escopo (unidade e integração; E2E quando houver fluxo de tela)
- [ ] Teste de isolamento entre tenants para todo endpoint novo
- [ ] `docs/rastreabilidade.md` atualizado no PR e RF citado nos commits (Conventional Commits)
- [ ] ADR quando houver decisão de arquitetura ou de produto
- [ ] Lint, typecheck, testes, build e E2E verdes na CI; componentes ≤ 300 linhas

## Dependências
#95, #104 (privacidade); #96 para o perfil nutricional.

## Onda
Onda 4: Pro completo e lançamento (label `onda-4`).

## Consolida
- #39 F2.2 — Exportação de dados e exclusão de conta (RF-009; F2)
- #41 F2.4 — Jobs com pg-boss e WhatsApp automático via API (RF-407; F2)
- #47 F2.10 — RLS no Postgres como defesa em profundidade (seção 8.2; F2)
- #76 F2.6 posterior — Perfil nutricional do cliente (RF-705)

As issues acima serão fechadas como *not planned* com o comentário 'Consolidada em #105'. O conteúdo original delas está preservado abaixo.

## Material original das issues consolidadas

<details><summary>#39 F2.2 — Exportação de dados e exclusão de conta (RF-009; F2)</summary>

## Objetivo
Direitos do titular no nível do tenant: exportar tudo em CSV/JSON e excluir a conta, mantendo a política de retenção.

## Escopo
- Exportação assíncrona (job) com link temporário; escopo: clientes, pedidos, produtos, insumos, receitas.
- Exclusão de conta com confirmação forte, período de arrependimento e anonimização do que a retenção exigir (pedidos por 5 anos, agregados financeiros).
- Auditoria e teste de que nada de outro tenant entra no arquivo.

## Relação com outras issues
#30 cobre apenas o mínimo (acesso, correção e anonimização de cliente). Esta é a versão completa por tenant.

## Pré-condições
Seção 16.1; decisão de retenção de #30. Fonte: RF-009.


</details>

<details><summary>#41 F2.4 — Jobs com pg-boss e WhatsApp automático via API (RF-407; F2)</summary>

## Objetivo
Substituir o cron HTTP por fila de jobs e enviar notificações de transição automaticamente.

## Escopo
- `pg-boss` para jobs (D6), com retentativas e idempotência; migrar os crons existentes.
- Adapter de provedor de WhatsApp (D7), registro em `NotificacaoLog`, modelos por evento (`ModeloMensagem`).
- Respeitar opt-in de marketing de #17; mensagens transacionais separadas das de marketing.
- Disponível no plano Pro (seção 13); limite e custo por tenant.

## Fora do escopo
Chatbot que recebe pedidos (a seção 22.5.3 manda não antecipar).

## Pré-condições
D6 e D7 decididas; #17.


</details>

<details><summary>#47 F2.10 — RLS no Postgres como defesa em profundidade (seção 8.2; F2)</summary>

## Objetivo
Adicionar Row Level Security nas tabelas críticas, além do client com tenant (`prismaDoTenant`), para reduzir o risco de vazamento entre tenants (risco "Crítico" da seção 18).

## Escopo
- Políticas por `tenantId` via variável de sessão por transação; compatível com pooler de conexões.
- Papel de banco sem `BYPASSRLS` para a aplicação; client bruto só em `lib/tenant`, `lib/auth`, `lib/services/plataforma`, `prisma/` e testes.
- Testes de vazamento no CI que falham sem a política e sem o filtro da aplicação.
- ADR 0005 atualizada (hoje diz que não há RLS).

## Atenção
Envolve migrações e autorização: exige aprovação explícita antes de implementar. Plano de rollback e medição de desempenho.


</details>

<details><summary>#76 F2.6 posterior — Perfil nutricional do cliente (RF-705)</summary>

Desdobramento da #43, posterior à entrega de TACO/macros/etiquetas. Registrar objetivo e metas nutricionais do cliente somente com consentimento sensível específico (seção 16.1), minimização, revogação, acesso por papel e exclusão. Não é pré-requisito para RF-105/209/1001/1005/211. Aceite: isolamento entre tenants, nenhum perfil sem consentimento, tratamento de revogação, UI e testes de autorização. Fonte: docs/produto-saas.md, RF-705.


</details>

---

### #106 — [Entrega] IA assistiva Fase 2: fundação, importação de insumos e OCR de rótulo

- **Estado:** OPEN
- **URL:** https://github.com/Alorencatto/pratio/issues/106
- **Autor:** Alorencatto
- **Labels:** enhancement, fase-2, ia, entrega, onda-4
- **Assignees:** Alorencatto
- **Criada em:** 2026-12-02 20:56:44 UTC
- **Atualizada em:** 2026-12-03 13:34:59 UTC

#### Descrição

## Objetivo
Entregar a primeira camada de IA assistiva com segurança: fundação (adapter, guardrails, custo, avaliação), importação assistida de insumos e preços e OCR de rótulo nutricional preenchendo o insumo.

## Escopo
- **Princípios e ordem (#49):** regras do épico de IA: propostas revisáveis, nada grava sem confirmação.
- **Fundação (#50):** adapter, guardrails, controle de custo e avaliação.
- **Importação assistida (#51):** insumos e preços.
- **OCR de rótulo (#52):** preenche o insumo nutricional (RF-108/RF-1101); depende do formulário de insumo da #96.

## Fora de escopo
IA da Fase 3 (#107).

## RFs
RF-108, RF-1101.

## Critérios de aceite
- [ ] Adapter de modelo com guardrails e limite de custo por tenant
- [ ] Suite de avaliação com casos reais e métrica de aceite
- [ ] Importação assistida com revisão humana antes de gravar
- [ ] OCR de rótulo gera proposta editável (valor ausente = desconhecido, nunca zero)
- [ ] Logs de uso e custo

### Padrão de todo PR desta entrega
- [ ] Testes cobrindo o escopo (unidade e integração; E2E quando houver fluxo de tela)
- [ ] Teste de isolamento entre tenants para todo endpoint novo
- [ ] `docs/rastreabilidade.md` atualizado no PR e RF citado nos commits (Conventional Commits)
- [ ] ADR quando houver decisão de arquitetura ou de produto
- [ ] Lint, typecheck, testes, build e E2E verdes na CI; componentes ≤ 300 linhas

## Dependências
#95, #96 (formulário de insumo e regra 'ausente = desconhecido'), #97 (limites por plano).

## Onda
Onda 4: Pro completo e lançamento (label `onda-4`).

## Consolida
- #49 IA assistiva — princípios, propostas e ordem (épico; F2/F3)
- #50 IA.0 — Fundação de IA: adapter, guardrails, custo e avaliação
- #51 IA.1 — Importação assistida de insumos e preços (F2)
- #52 IA.2 — OCR de rótulo nutricional preenchendo o insumo (RF-108/RF-1101; F2)

As issues acima serão fechadas como *not planned* com o comentário 'Consolidada em #106'. O conteúdo original delas está preservado abaixo.

## Material original das issues consolidadas

<details><summary>#49 IA assistiva — princípios, propostas e ordem (épico; F2/F3)</summary>

## Objetivo Reunir as propostas de IA para o Pratio de forma compatível com o produto: **cálculos determinísticos e IA somente consultiva** (seção 3, item 4; módulo M11, seção 5.12). Nada aqui entra no MVP ("IA generativa no MVP" está fora de escopo, seção 22) e **nenhuma proposta é implementada sem aprovação do dono do produto e ADR** (altera as seções 3, 5.12 e 14).  ## Princípios 1. O modelo **nunca calcula** custo, preço, macros ou lista de compras. Ele lê números prontos do domínio e redige, extrai ou sugere. 2. **Humano confirma** antes de qualquer gravação; sugestão sempre aparece como sugestão, com origem visível. 3. Saída **estruturada e validada** (Zod); texto com números é checado contra os fatos de entrada. 4. **Isolamento por tenant**: o contexto enviado ao provedor vem de `prismaDoTenant`, sem PII desnecessária (nome, telefone e endereço de clientes só quando indispensável). Dado de saúde (nutrição) só com consentimento sensível. 5. **Fluxo manual sempre disponível**: se a IA falhar ou estiver desligada, o produtor faz tudo sem ela. 6. **Custo controlado** por plano (recurso do Pro, seção 13), com limite mensal e registro de uso. 7. **Sem alegações de saúde** ("fit", "light", "diet") geradas automaticamente (seção 16.2).  ## Propostas (cada uma em uma issue) - [ ] #50 IA.0 Fundação: adapter, guardrails, custo e avaliação - [ ] #51 IA.1 Importação assistida de insumos e preços (F2) - [ ] #52 IA.2 OCR de rótulo nutricional (RF-108/1101; F2) - [ ] #53 IA.3 Leitura de nota de compra e atualização de preços (RF-806; F3) - [ ] #54 IA.4 Rascunho de ficha técnica por texto, voz ou foto (F3) - [ ] #55 IA.5 Alertas de margem e resumo semanal (RF-1102/1104; F3) - [ ] #56 IA.6 Sugestão de substituição de insumo (RF-1103; F3) - [ ] #57 IA.7 Previsão de produção da semana (RF-507; F3) - [ ] #58 IA.8 Redação assistida de mensagens e descrições (RF-706; F3) - [ ] #59 IA.9 Nutrição assistida: vínculo TACO e combinação de macros (RF-105/1004; F3) - [ ] #60 IA.10 "Pergunte aos seus dados" (exploratório; F3)  ## Ordem recomendada IA.0 → IA.1 e IA.2 (atacam o risco "onboarding difícil", o maior da seção 18) → IA.3 → IA.5 → IA.7 → as demais. IA.10 só depois de F2.8 e de um spike de segurança.  ## Não recomendado agora - Chatbot no WhatsApp que recebe pedidos (a seção 22.5.3 manda não antecipar). - IA decidindo preço ou custo sozinha, ou alterando dados sem confirmação. - Geração automática de rótulo legal ou de alegações nutricionais. - Precificação dinâmica.  ## Indicadores de sucesso % de tenants com ≥ 80% dos produtos com custo calculado; tempo até o primeiro cardápio publicado (≤ 30 min); taxa de aceite das sugestões; custo de IA por tenant ativo.  ## Gate Decisão sobre provedor, orçamento e ordem registrada em #36.


</details>

<details><summary>#50 IA.0 — Fundação de IA: adapter, guardrails, custo e avaliação</summary>

Parent: #49. Pré-requisito de todas as outras propostas de IA.

## Escopo
- **Adapter** de provedor em `lib/integrations/ia/` (trocável, como o de e-mail e o futuro de WhatsApp); chave só em variável de ambiente, nunca em código.
- **Contratos tipados:** entrada e saída em Zod; resposta estruturada (JSON) rejeitada se inválida; timeouts e fallback manual.
- **Privacidade:** montagem de contexto só com `prismaDoTenant(tenantId)`; redação de PII; provedor sem treino com os dados do cliente; listar o provedor como subprocessador na política de privacidade (#30).
- **Registro de uso:** funcionalidade, tenant, tokens, custo, latência e se a sugestão foi aceita ou rejeitada (sem guardar o conteúdo sensível); usar AuditLog ou tabela dedicada, decidido em ADR.
- **Limites:** orçamento mensal por tenant e por plano (Pro), com aviso; desligável por tenant (flag ou módulo `IA`, o que exige ajustar a seção 4).
- **Avaliação:** conjunto de exemplos "dourados" por funcionalidade, executado em teste; teste de injeção de prompt (observações de pedido e nomes de cliente com instruções maliciosas).
- ADR com a escolha de provedor (custo, latência, região, retenção de dados).

## Aceite
Uma funcionalidade-piloto roda ponta a ponta atrás do adapter, com uso registrado, limite aplicado, falha do provedor tratada e teste de isolamento entre tenants.


</details>

<details><summary>#51 IA.1 — Importação assistida de insumos e preços (F2)</summary>

Parent: #49. Depende de IA.0; usa o pipeline de F2.5 (RF-107).

## Problema
Cadastrar dezenas de insumos à mão é a maior barreira do onboarding (seção 18).

## Proposta
O produtor cola uma lista (ex.: mensagem de WhatsApp com compras), envia uma planilha ou fotografa um caderno ou lista de preços. A IA extrai `nome`, quantidade e unidade da embalagem, preço e categoria. Uma **tela de revisão editável** mostra cada linha, a confiança e possíveis duplicatas com insumos existentes; só então grava pelos services de RF-101 e RF-110 (mesma validação Zod).

## Regras
- Duplicidade: busca determinística (normalização de nome) primeiro; a IA apenas ordena sugestões.
- Nada é gravado sem confirmação; linha com baixa confiança vem desmarcada.
- Unidades e custo por unidade base continuam calculados pelo domínio.

## Métricas
Tempo até 10 insumos cadastrados; % de linhas aceitas sem edição.

## Aceite
Importação de uma lista real de exemplo com revisão; testes de isolamento e de linhas inválidas; fluxo manual intacto.


</details>

<details><summary>#52 IA.2 — OCR de rótulo nutricional preenchendo o insumo (RF-108/RF-1101; F2)</summary>

Parent: #49. Depende de IA.0 e do modelo de macros de F2.6.

## Proposta
Foto do rótulo → macros por 100 g e por porção preenchidos no insumo, com revisão antes de salvar. Reaproveita o serviço independente de OCR do Núcleo (seção 15: manter o contrato HTTP e isolar por tenant), configurado por `OCR_SERVICE_URL` e `OCR_SERVICE_TOKEN`.

## Regras
- Upload restrito a imagens e normalizado (reaproveitar a infraestrutura de mídia da ADR 0013); limite de tamanho e de requisições.
- Campos com baixa confiança ficam destacados; nenhum valor é gravado sem confirmação.
- Aviso de que os valores são estimados.

## Aceite
Conjunto de rótulos de teste com acerto mínimo definido; timeout e falha do serviço tratados; teste de isolamento.


</details>

---

### #107 — [Entrega] IA assistiva Fase 3: notas, ficha técnica, alertas, previsão e assistente

- **Estado:** OPEN
- **URL:** https://github.com/Alorencatto/pratio/issues/107
- **Autor:** Alorencatto
- **Labels:** enhancement, fase-3, ia, entrega, onda-5
- **Assignees:** —
- **Criada em:** 2026-12-02 20:56:50 UTC
- **Atualizada em:** 2026-12-02 20:56:50 UTC

#### Descrição

## Objetivo
Backlog de IA da Fase 3, a executar só após a validação do piloto e da fundação de IA: leitura de notas, rascunho de ficha técnica, alertas de margem, substituição de insumo, previsão de produção, redação assistida, nutrição assistida e assistente de consulta.

## Escopo
- **Leitura de nota de compra (#53):** atualização de preços (RF-806).
- **Rascunho de ficha técnica (#54):** por texto, voz ou foto.
- **Alertas e resumo semanal (#55):** margem em linguagem simples (RF-1102/RF-1104).
- **Substituição de insumo (#56):** sugestão mais barata (RF-1103).
- **Previsão de produção (#57):** semana (RF-507).
- **Redação assistida (#58):** mensagens e descrições (RF-706).
- **Nutrição assistida (#59):** vínculo com a TACO e combinação de macros (RF-105/RF-1004).
- **Pergunte aos seus dados (#60):** assistente de consulta, exploratório.

## Fora de escopo
Fundação de IA (#106).

## RFs
RF-806, RF-1102, RF-1103, RF-1104, RF-507, RF-706, RF-105, RF-1004.

## Critérios de aceite
- [ ] Cada item entra como PR próprio, com proposta revisável e avaliação
- [ ] Ordem definida pelo dono após o piloto (mantida em #106 / #48)
- [ ] Nutrição assistida só depois da base nutricional autorizada

### Padrão de todo PR desta entrega
- [ ] Testes cobrindo o escopo (unidade e integração; E2E quando houver fluxo de tela)
- [ ] Teste de isolamento entre tenants para todo endpoint novo
- [ ] `docs/rastreabilidade.md` atualizado no PR e RF citado nos commits (Conventional Commits)
- [ ] ADR quando houver decisão de arquitetura ou de produto
- [ ] Lint, typecheck, testes, build e E2E verdes na CI; componentes ≤ 300 linhas

## Dependências
#106, #96, e validação do piloto (#104). O acompanhamento da Fase 3 permanece em #48.

## Onda
Onda 5: Fase 3, depois da validação (label `onda-5`).

## Consolida
- #53 IA.3 — Leitura de nota de compra e atualização de preços (RF-806; F3)
- #54 IA.4 — Rascunho de ficha técnica por texto, voz ou foto (F3)
- #55 IA.5 — Alertas de margem e resumo semanal em linguagem simples (RF-1102/RF-1104; F3)
- #56 IA.6 — Sugestão de substituição de insumo mais barato (RF-1103; F3)
- #57 IA.7 — Previsão de produção da semana (RF-507; F3)
- #58 IA.8 — Redação assistida de mensagens e descrições (RF-706; F3)
- #59 IA.9 — Nutrição assistida: vínculo com a TACO e combinação de macros (RF-105/RF-1004; F3)
- #60 IA.10 — Pergunte aos seus dados: assistente de consulta (exploratório; F3)

As issues acima serão fechadas como *not planned* com o comentário 'Consolidada em #107'. O conteúdo original delas está preservado abaixo.

## Material original das issues consolidadas

<details><summary>#53 IA.3 — Leitura de nota de compra e atualização de preços (RF-806; F3)</summary>

Parent: #49. Depende de IA.0, F2.5 (histórico de preço) e F2.7 (compras registradas).

## Proposta
Foto ou PDF da nota de compra → itens e preços → casamento sugerido com insumos → prévia com a variação de preço de cada item → atualização pelo fluxo existente de preços em lote, que dispara o recálculo em cascata (RF-214) com aviso dos produtos afetados.

## Caminho sem IA primeiro
Quando houver XML da NF-e ou QR Code da NFC-e, ler os dados de forma determinística. A IA (OCR) fica como alternativa para notas sem dado estruturado.

## Regras
Confirmação item a item; nada de gravar sem revisão; preço antigo preservado no histórico.

## Aceite
Notas de exemplo (XML e foto); testes de casamento ambíguo e de preço inválido.


</details>

<details><summary>#54 IA.4 — Rascunho de ficha técnica por texto, voz ou foto (F3)</summary>

Parent: #49. Depende de IA.0.

## Proposta
O produtor descreve ("bolo de cenoura com cobertura de chocolate, rende 12 fatias") por texto, voz ou foto de uma receita. A IA propõe itens, quantidades, rendimento e modo de preparo, **mapeando para os insumos já cadastrados** ou sugerindo criar insumo (ou usar o produto "rápido" com custo manual).

## Riscos e regras
- Quantidades inventadas: tudo aparece como "sugestão", exige revisão item a item e fica em rascunho até confirmação.
- O custo continua sendo calculado pelo domínio (`lib/domain/receita.ts`), nunca pela IA.
- Conjunto de exemplos para medir erro de quantidade e de mapeamento.

## Aceite
Rascunho editável a partir de três descrições reais; confirmação grava via services de RF-201/202; testes de isolamento.


</details>

<details><summary>#55 IA.5 — Alertas de margem e resumo semanal em linguagem simples (RF-1102/RF-1104; F3)</summary>

Parent: #49. Depende de IA.0, F2.5 (alerta de variação) e F2.8 (financeiro).

## Proposta
Uma camada **determinística** gera "fatos" estruturados: produtos com margem abaixo do alvo e a causa (ex.: insumo X subiu Y%), pedidos e faturamento da semana contra a anterior, produtos mais vendidos. A IA só **redige** e prioriza ações em linguagem simples.

## Regras
- Todo número do texto deve existir nos fatos de entrada; um validador rejeita texto com números fora dos fatos.
- Saídas: card na tela Hoje, e-mail semanal e mensagem assistida por `wa.me` (sem envio automático).
- Respeita permissão de custo e margem (D45/D50); recurso do plano Pro.

## Aceite
Resumo gerado para um tenant de exemplo com números verificados; teste de que Cozinha não recebe custos; opt-out.


</details>

<details><summary>#56 IA.6 — Sugestão de substituição de insumo mais barato (RF-1103; F3)</summary>

Parent: #49. Depende de IA.0, F2.5 (fornecedores e histórico).

## Proposta
Para um insumo caro ou em alta, sugerir alternativas **do próprio catálogo do tenant** (mesma categoria e uso) e calcular o impacto em custo e margem com o domínio. Sugestões externas (marca ou fornecedor) aparecem como hipótese a verificar.

## Regras
- A IA sugere candidatos; o impacto é sempre calculado de forma determinística.
- Com o módulo NUTRICAO ativo, mostrar o impacto nos macros.
- Nunca substitui nada sozinha.

## Aceite
Sugestão com impacto calculado e conferido por teste; sem custos para papéis sem permissão.


</details>

<details><summary>#57 IA.7 — Previsão de produção da semana (RF-507; F3)</summary>

Parent: #49. Depende de histórico de pedidos suficiente; considerar #20 (assinaturas).

## Proposta
Estimar a demanda por produto e dia da semana com **modelo estatístico simples** (média móvel sazonal ajustada por cardápio, capacidade e assinaturas), não com LLM. Mostra uma faixa, a base de comparação ("semana passada") e margem de segurança, como sugestão dentro de `/producao`.

## Regras
- Só ativa com histórico mínimo de semanas (definir o número).
- Backtest com o histórico do próprio tenant antes de exibir; mostrar quando a previsão é pouco confiável.
- Nunca grava ordem de produção; o produtor ajusta. Pode usar IA apenas para explicar a previsão em texto.

## Aceite
Backtest documentado; testes de domínio do modelo; isolamento entre tenants.


</details>

<details><summary>#58 IA.8 — Redação assistida de mensagens e descrições (RF-706; F3)</summary>

Parent: #49. Depende de IA.0 e de #17 (opt-in de marketing).

## Proposta
- **Mensagens de WhatsApp:** rascunhos de reativação, aviso de cardápio novo e lembrete de pagamento a partir dos `ModeloMensagem` e do contexto do cliente. O envio é manual por `wa.me` (o automático é F2.4).
- **Descrições de produto e cardápio** para a vitrine no tom da marca (termos de marca da ADR 0013).

## Regras
- Só clientes com opt-in de marketing entram em mensagens de marketing.
- Guardrail: nunca gerar alegações "fit/light/diet" ou de saúde, nem valores nutricionais (seção 16.2); filtro de termos proibidos e revisão humana.
- Dados do cliente enviados ao provedor limitados ao mínimo.

## Aceite
Rascunhos editáveis; teste do filtro de termos; teste de que cliente sem opt-in não entra em lote.


</details>

<details><summary>#59 IA.9 — Nutrição assistida: vínculo com a TACO e combinação de macros (RF-105/RF-1004; F3)</summary>

Parent: #49. Depende de F2.6 e de consentimento sensível (seção 16.1).

## Proposta
- **Vínculo insumo ↔ TACO:** busca fuzzy ou semântica que ordena candidatos; o produtor confirma e pode editar os macros.
- **Combinação de marmitas para a meta de macros do cliente (RF-1004):** problema de otimização resolvido por **solver determinístico**; a IA só interpreta preferências em linguagem natural ("sem lactose, mais proteína") e explica o resultado.

## Regras
Dado de saúde só com consentimento específico; minimização; aviso de estimativa. Sem alegações automáticas.

## Aceite
Testes determinísticos do solver; vínculo sempre confirmado por humano; testes de isolamento e de consentimento.


</details>

<details><summary>#60 IA.10 — Pergunte aos seus dados: assistente de consulta (exploratório; F3)</summary>

Parent: #49. Depende de IA.0 e F2.8. É a proposta de **maior risco**: começar por um spike.

## Proposta
Perguntas em linguagem natural ("quanto vendi de brigadeiro em novembro?", "qual produto tem a menor margem?") respondidas escolhendo entre **ferramentas pré-definidas**: funções somente leitura dos services, com `prismaDoTenant`, parâmetros validados por Zod. **Nunca SQL livre.**

## Regras
- Respeita papéis (D45/D50): Cozinha não vê custo, margem ou dados de pagamento.
- Toda resposta cita a fonte (filtro e tela de origem) e mostra os números calculados pelo serviço.
- Testes de isolamento entre tenants e de injeção de prompt (campos de texto livre de clientes e pedidos com instruções).
- Limites de uso e custo (IA.0).

## Aceite
Spike com 10 perguntas reais, sem vazamento e sem alucinação de números; decisão registrada sobre seguir ou não.


</details>

---

### #109 — [Proposta] Higiene: ocultar módulo Assinaturas, fechar rascunhos obsoletos e decidir D1 (RF-004)

- **Estado:** OPEN
- **URL:** https://github.com/Alorencatto/pratio/issues/109
- **Autor:** app/devin-ai-integration
- **Labels:** enhancement, decisao, onda-0, proposta, trilha-0
- **Assignees:** —
- **Criada em:** 2026-12-03 09:56:52 UTC
- **Atualizada em:** 2026-12-03 10:08:08 UTC

#### Descrição

## Objetivo
Remover pontas soltas que confundem o produtor e o time antes das próximas entregas.

## Escopo
1. **Módulo "Assinaturas" sem funcionalidade (RF-004).** Hoje `ASSINATURAS` vem ligado por padrão para `MARMITA_FIT` e `MARMITA_TRADICIONAL` (`lib/domain/modulos.ts`) e aparece em Configurações (`components/configuracoes/secoes.tsx`), mas o RF-411 não existe. Ocultar o interruptor (ou exibir "Em breve", desabilitado) até a #98 entregar o RF-411, sem apagar dados de `TenantModulo`. Remover `ASSINATURAS` dos padrões por tipo até lá.
2. **PRs em rascunho obsoletos.** #64, #65 e #66 estão em rascunho, mas o código correspondente (RF-106/107/109/207, RF-008, RF-413) já está na `main`. Conferir e fechar com comentário apontando os commits; atualizar labels `status: *` das issues #14, #38 e #42.
3. **Decisão D1 (segmento inicial).** Registrar a resposta na #36 / seção 19; ela define a ordem das Trilhas B e C do épico.

## Fora de escopo
Implementar RF-411.

## RFs
RF-004.

## Critérios de aceite
- [ ] Nenhum tenant novo nasce com `ASSINATURAS` ativo; o interruptor não pode ser ligado enquanto o RF-411 não existir
- [ ] Teste unitário de `modulosPadrao` atualizado; teste de integração garante que `PUT /api/v1/negocio/modulos` recusa `ASSINATURAS=true`
- [ ] PRs #64–#66 fechados (ou justificados) e issues #14/#38/#42 com status correto
- [ ] D1 respondida e registrada

## Onda
Label `onda-0`. Ordem e trilhas de paralelismo no épico.

### Padrão de todo PR desta entrega
- [ ] RF registrado na seção 5 de `docs/produto-saas.md` (e regras na seção 10 / API na 11) **antes** de codar
- [ ] Testes cobrindo o escopo (unidade em `lib/domain/`, integração; E2E quando houver fluxo de tela)
- [ ] Teste de isolamento entre tenants para todo endpoint novo; model novo com `tenantId` em `MODELOS_COM_TENANT`
- [ ] `docs/rastreabilidade.md` e `docs/manual-de-modulos.md` atualizados; RF citado nos commits (Conventional Commits)
- [ ] ADR em `docs/decisoes/` quando houver decisão de arquitetura ou de produto
- [ ] UI só Astryx, componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`
- [ ] Lint, typecheck, testes, build e E2E verdes na CI

---

### #110 — [Proposta] Contas a receber e lembrete de pagamento assistido (RF-415)

- **Estado:** OPEN
- **URL:** https://github.com/Alorencatto/pratio/issues/110
- **Autor:** app/devin-ai-integration
- **Labels:** enhancement, onda-2, proposta, trilha-a
- **Assignees:** —
- **Criada em:** 2026-12-03 09:56:54 UTC
- **Atualizada em:** 2026-12-03 10:08:10 UTC

#### Descrição

## Objetivo
Ajudar o produtor a receber o que está em aberto, sem constrangimento e em poucos toques. "Quem já pagou?" é uma das dores centrais da persona (seção 1.1).

## Contexto no código
- `Pedido.statusPagamento` (`PENDENTE`/`PARCIAL`) e o saldo já são derivados (`lib/domain/pagamento.ts`, `lib/domain/sinal-do-pedido.ts`).
- O enum `EventoNotificacao` já tem `LEMBRETE_PAGAMENTO`, mas ninguém usa. `ModeloMensagem`, `NotificacaoLog`, `renderizarMensagem` e `linkWhatsApp` (`lib/domain/mensagem.ts`) já existem.
- Pix estático com saldo exato (RF-311) já gera o "copia e cola" no link de acompanhamento.

## Escopo
1. Tela **"A receber"** (ou aba em Pedidos/Financeiro): pedidos não cancelados com saldo > 0, agrupados por cliente, com dias em aberto, total devido e filtro por período de entrega.
2. Ação **"Lembrar"** por cliente: abre `wa.me` com o modelo `LEMBRETE_PAGAMENTO` (variáveis: cliente, pedidos, saldo total, link do acompanhamento com o Pix). Modelo editável junto aos demais.
3. **Lembrete em lote**: fila sequencial de links `wa.me` (um por cliente, "próximo" após voltar ao app). Sem envio automático (RF-407 continua na #105).
4. Registrar `NotificacaoLog` + `PedidoEvento` (`NOTIFICACAO`) e mostrar "último lembrete há N dias" para evitar insistência.
5. Card "A receber" na tela Hoje leva para a nova tela.

## Regras
- Só Dono, Gerente e Atendente (mesma regra de pagamento da D45).
- Cliente anonimizado (RF-703) não aparece.
- Saldo calculado pela mesma função do recibo/Pix, nunca recalculado na UI.

## Fora de escopo
Envio automático, juros/multa, cobrança via gateway.

## RFs
RF novo proposto: **RF-415 — Contas a receber e lembrete de pagamento assistido** (M4). Relaciona RF-404, RF-406, RF-311.

## Critérios de aceite
- [ ] Lista correta para pagamentos parciais, estornos e sinal (testes de domínio)
- [ ] Lembrete individual e em lote geram links `wa.me` com o saldo exato e registram log/evento
- [ ] "Último lembrete" exibido; papéis sem permissão recebem 403
- [ ] Isolamento de tenant no endpoint da lista

## Onda
Label `onda-2`. Ordem e trilhas de paralelismo no épico.

### Padrão de todo PR desta entrega
- [ ] RF registrado na seção 5 de `docs/produto-saas.md` (e regras na seção 10 / API na 11) **antes** de codar
- [ ] Testes cobrindo o escopo (unidade em `lib/domain/`, integração; E2E quando houver fluxo de tela)
- [ ] Teste de isolamento entre tenants para todo endpoint novo; model novo com `tenantId` em `MODELOS_COM_TENANT`
- [ ] `docs/rastreabilidade.md` e `docs/manual-de-modulos.md` atualizados; RF citado nos commits (Conventional Commits)
- [ ] ADR em `docs/decisoes/` quando houver decisão de arquitetura ou de produto
- [ ] UI só Astryx, componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`
- [ ] Lint, typecheck, testes, build e E2E verdes na CI

---

### #111 — [Proposta] Ponto de equilíbrio e meta do mês (RF-906)

- **Estado:** OPEN
- **URL:** https://github.com/Alorencatto/pratio/issues/111
- **Autor:** app/devin-ai-integration
- **Labels:** enhancement, onda-3, proposta, trilha-a
- **Assignees:** —
- **Criada em:** 2026-12-03 09:56:56 UTC
- **Atualizada em:** 2026-12-03 10:08:12 UTC

#### Descrição

## Objetivo
Responder "quanto preciso vender este mês para pagar as contas?" com números que o Pratio já tem.

## Contexto no código
- `CustoIndireto` (valor mensal, ativo) e `ConfigFinanceira` (custo/hora, volume mensal estimado) — RF-206/207.
- Painel financeiro e margens por pedido/produto (`lib/domain/financeiro.ts`, ADR 0028).

## Escopo
1. Função pura `calcularPontoDeEquilibrio` em `lib/domain/` com: custos fixos mensais (soma de `CustoIndireto` ativos), margem de contribuição média por pedido e por unidade no período de referência (últimos 30/90 dias, só pedidos confirmados em diante), meta opcional de lucro.
2. Saída: pedidos e faturamento necessários no mês; progresso do mês corrente (realizado × necessário); projeção linear até o fim do mês; dias restantes.
3. **Meta do mês** configurável (faturamento ou lucro), opcional.
4. Card no painel Financeiro e versão compacta na tela Hoje (Dono/Gerente).
5. Estados vazios explicativos: sem custos cadastrados, sem histórico suficiente (< 5 pedidos).

## Regras
- Mês civil no fuso do tenant (mesma regra da ADR 0033).
- Margem de contribuição = receita líquida − custo snapshot − taxas estimadas (mesma base da ADR 0028); custos indiretos **não** entram duas vezes (verificar se o custo snapshot já inclui o rateio de indiretos e documentar no ADR).

## Fora de escopo
Lançamentos avulsos (RF-903), DRE.

## RFs
RF novo proposto: **RF-906 — Ponto de equilíbrio e meta do mês** (M9). Relaciona RF-207, RF-901, RF-902.

## Critérios de aceite
- [ ] Testes de domínio cobrindo: sem custos, margem negativa, rateio já embutido no custo, virada de mês no fuso
- [ ] Card no Financeiro e em Hoje só para Dono/Gerente com módulo FINANCEIRO ativo
- [ ] ADR explicando a fórmula e o tratamento do rateio

## Onda
Label `onda-3`. Ordem e trilhas de paralelismo no épico.

### Padrão de todo PR desta entrega
- [ ] RF registrado na seção 5 de `docs/produto-saas.md` (e regras na seção 10 / API na 11) **antes** de codar
- [ ] Testes cobrindo o escopo (unidade em `lib/domain/`, integração; E2E quando houver fluxo de tela)
- [ ] Teste de isolamento entre tenants para todo endpoint novo; model novo com `tenantId` em `MODELOS_COM_TENANT`
- [ ] `docs/rastreabilidade.md` e `docs/manual-de-modulos.md` atualizados; RF citado nos commits (Conventional Commits)
- [ ] ADR em `docs/decisoes/` quando houver decisão de arquitetura ou de produto
- [ ] UI só Astryx, componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`
- [ ] Lint, typecheck, testes, build e E2E verdes na CI

---

### #112 — [Proposta] Resumo semanal por e-mail, sem IA (RF-907)

- **Estado:** OPEN
- **URL:** https://github.com/Alorencatto/pratio/issues/112
- **Autor:** app/devin-ai-integration
- **Labels:** enhancement, onda-3, proposta, trilha-a
- **Assignees:** —
- **Criada em:** 2026-12-03 09:56:58 UTC
- **Atualizada em:** 2026-12-03 10:08:13 UTC

#### Descrição

## Objetivo
Trazer o produtor de volta toda semana com um resumo útil, calculado (sem IA), antecipando o valor do RF-1104.

## Contexto no código
- E-mail: `lib/integrations/email` (`enviarEmail`, modelos em `modelos.ts`; Mailpit em dev).
- Cron HTTP protegido por `CRON_SECRET` (`app/api/cron/trial-e-inadimplencia/route.ts`, `vercel.json`). D6: cron HTTP no MVP.
- Dados: financeiro (`lib/services/financeiro.ts`), histórico de preço com alerta > 10% (RF-106), estoque mínimo (RF-801).

## Escopo
1. Rota `GET /api/cron/resumo-semanal` (mesma proteção do cron existente), agendada segunda 08:00 no fuso do tenant (job percorre tenants; idempotente por `(tenantId, semanaISO)`).
2. Conteúdo: faturamento, pedidos, ticket médio e variação vs. semana anterior; top 3 produtos por receita e por margem; produtos com margem abaixo da alvo; insumos que subiram > 10%; insumos abaixo do mínimo (se ESTOQUE); valor a receber (RF-415 se existir); pedidos da semana que começa.
3. Composição em função pura `montarResumoSemanal` (testável); template de e-mail em pt-BR, simples e legível no celular.
4. Preferência por membro (Dono/Gerente): receber ou não; padrão ligado para o Dono. Link de descadastro de um clique.
5. Não enviar e-mail vazio (semana sem pedidos → texto curto de incentivo ou nada; decidir no ADR).

## Regras
- Sem PII de clientes finais no e-mail além do nome do produto/negócio.
- Respeitar o plano: decidir no ADR se é recurso do Grátis (sugestão: sim, é ferramenta de retenção).

## Fora de escopo
Texto gerado por IA (RF-1104, #107), WhatsApp.

## RFs
RF novo proposto: **RF-907 — Resumo semanal por e-mail** (M9). Relaciona RF-901, RF-902, RF-106, RF-801.

## Critérios de aceite
- [ ] Job idempotente (rodar duas vezes não reenvia), testado com Mailpit
- [ ] Testes de domínio de `montarResumoSemanal` com semanas vazias, sem ESTOQUE e sem FINANCEIRO
- [ ] Preferência e descadastro funcionando; isolamento entre tenants

## Onda
Label `onda-3`. Ordem e trilhas de paralelismo no épico.

### Padrão de todo PR desta entrega
- [ ] RF registrado na seção 5 de `docs/produto-saas.md` (e regras na seção 10 / API na 11) **antes** de codar
- [ ] Testes cobrindo o escopo (unidade em `lib/domain/`, integração; E2E quando houver fluxo de tela)
- [ ] Teste de isolamento entre tenants para todo endpoint novo; model novo com `tenantId` em `MODELOS_COM_TENANT`
- [ ] `docs/rastreabilidade.md` e `docs/manual-de-modulos.md` atualizados; RF citado nos commits (Conventional Commits)
- [ ] ADR em `docs/decisoes/` quando houver decisão de arquitetura ou de produto
- [ ] UI só Astryx, componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`
- [ ] Lint, typecheck, testes, build e E2E verdes na CI

#### Comentários (1)

**devin-ai-integration** · 2026-12-03 09:57:31 UTC

Restrição de infraestrutura: o Vercel Hobby (ADR 0035) só executa cron uma vez por dia. Usar um cron diário que só envia nas segundas no fuso de cada tenant (idempotente por `(tenantId, semanaISO)`).

---

### #113 — [Proposta] Avaliação do pedido e prova social na vitrine (RF-316)

- **Estado:** OPEN
- **URL:** https://github.com/Alorencatto/pratio/issues/113
- **Autor:** app/devin-ai-integration
- **Labels:** enhancement, onda-3, proposta, trilha-b
- **Assignees:** —
- **Criada em:** 2026-12-03 09:57:00 UTC
- **Atualizada em:** 2026-12-03 10:08:20 UTC

#### Descrição

## Objetivo
Coletar a satisfação do cliente final no link de acompanhamento e transformar avaliações boas em prova social na vitrine.

## Contexto no código
- Acompanhamento público por token: `app/(vitrine)/[slug]/pedido/[token]/page.tsx`, `app/api/public/pedidos/[token]/route.ts`, `obterPedidoAcompanhado` em `lib/services/vitrine-publica.ts`.
- Rate limit em Postgres (`RateLimitJanela`), idempotência e marca por tenant já existem.

## Escopo
1. Quando o pedido está `ENTREGUE`, o acompanhamento mostra "Como foi?" com nota 1–5 e comentário opcional (até 500 caracteres). Uma avaliação por pedido; editável por 7 dias.
2. Model novo `AvaliacaoPedido` (`tenantId`, `pedidoId` único, nota, comentário, `publicavel`, `criadaEm`).
3. Painel: lista de avaliações com filtro por nota, média dos últimos 30/90 dias e no detalhe do pedido/cliente.
4. Produtor escolhe quais comentários aparecem na vitrine (moderação explícita; nada é público por padrão). Vitrine exibe média e até 3 comentários aprovados, com primeiro nome do cliente.
5. Modelo de mensagem `ENTREGUE` ganha opção de incluir o link para avaliar.

## Regras
- Consentimento: avisar no formulário que o comentário pode ser exibido com o primeiro nome. Anonimização (RF-703) remove nome e comentário.
- Rate limit por token e IP; sem login.

## Fora de escopo
Avaliação por produto, respostas públicas do produtor, integração com Google.

## RFs
RF novo proposto: **RF-316 — Avaliação do pedido e prova social na vitrine** (M3). Relaciona RF-307, RF-703.

## Critérios de aceite
- [ ] Só pedidos `ENTREGUE` aceitam avaliação; segunda tentativa edita dentro de 7 dias e depois é recusada
- [ ] Nada aparece na vitrine sem aprovação; anonimização apaga nome e comentário
- [ ] Teste de isolamento (token de um tenant não avalia pedido de outro) e rate limit

## Onda
Label `onda-3`. Ordem e trilhas de paralelismo no épico.

### Padrão de todo PR desta entrega
- [ ] RF registrado na seção 5 de `docs/produto-saas.md` (e regras na seção 10 / API na 11) **antes** de codar
- [ ] Testes cobrindo o escopo (unidade em `lib/domain/`, integração; E2E quando houver fluxo de tela)
- [ ] Teste de isolamento entre tenants para todo endpoint novo; model novo com `tenantId` em `MODELOS_COM_TENANT`
- [ ] `docs/rastreabilidade.md` e `docs/manual-de-modulos.md` atualizados; RF citado nos commits (Conventional Commits)
- [ ] ADR em `docs/decisoes/` quando houver decisão de arquitetura ou de produto
- [ ] UI só Astryx, componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`
- [ ] Lint, typecheck, testes, build e E2E verdes na CI

---

### #114 — [Proposta] Lista de espera para itens esgotados (RF-314)

- **Estado:** OPEN
- **URL:** https://github.com/Alorencatto/pratio/issues/114
- **Autor:** app/devin-ai-integration
- **Labels:** enhancement, onda-3, proposta, trilha-b
- **Assignees:** —
- **Criada em:** 2026-12-03 09:57:02 UTC
- **Atualizada em:** 2026-12-03 10:08:16 UTC

#### Descrição

## Objetivo
Não perder a venda quando um item esgota e medir a demanda reprimida para o produtor decidir a capacidade.

## Contexto no código
- Capacidade: `CardapioItem.limiteQuantidade`, `Produto.capacidadeDiaria`, `obterDisponibilidadePublica` em `lib/services/vitrine-publica.ts`, checagem com advisory lock (seção 10.8).
- Cliente com telefone E.164 e consentimento (RF-703); `linkWhatsApp`.

## Escopo
1. Na vitrine, item esgotado na data escolhida mostra "Avise-me se abrir vaga": nome, telefone, quantidade desejada e consentimento.
2. Model `ListaEsperaItem` (`tenantId`, `cardapioId`, `produtoId`, `data`, cliente ou nome/telefone, quantidade, status `AGUARDANDO`/`AVISADO`/`CONVERTIDO`/`EXPIRADO`).
3. Painel (cardápio e Produção): demanda reprimida por produto/data (pessoas e unidades).
4. Quando surge vaga (cancelamento, aumento de limite), o painel destaca a fila; ação "Avisar" abre `wa.me` com link direto para a vitrine na data. Sem reserva automática no primeiro corte.
5. Expira automaticamente após a data/corte.

## Regras
- Não reserva capacidade. Limite de 1 inscrição por telefone por item/data. Rate limit público.

## Fora de escopo
Reserva automática, notificação automática (depende da #105).

## RFs
RF novo proposto: **RF-314 — Lista de espera para itens esgotados** (M3). Relaciona RF-304.

## Critérios de aceite
- [ ] Inscrição só aparece para item realmente esgotado na data (testado contra a mesma função de disponibilidade)
- [ ] Demanda reprimida visível; aviso registra status e log
- [ ] Isolamento, rate limit e consentimento testados

## Onda
Label `onda-3`. Ordem e trilhas de paralelismo no épico.

### Padrão de todo PR desta entrega
- [ ] RF registrado na seção 5 de `docs/produto-saas.md` (e regras na seção 10 / API na 11) **antes** de codar
- [ ] Testes cobrindo o escopo (unidade em `lib/domain/`, integração; E2E quando houver fluxo de tela)
- [ ] Teste de isolamento entre tenants para todo endpoint novo; model novo com `tenantId` em `MODELOS_COM_TENANT`
- [ ] `docs/rastreabilidade.md` e `docs/manual-de-modulos.md` atualizados; RF citado nos commits (Conventional Commits)
- [ ] ADR em `docs/decisoes/` quando houver decisão de arquitetura ou de produto
- [ ] UI só Astryx, componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`
- [ ] Lint, typecheck, testes, build e E2E verdes na CI

---

### #115 — [Proposta] Publicação agendada do cardápio e aviso a clientes com opt-in (RF-313)

- **Estado:** OPEN
- **URL:** https://github.com/Alorencatto/pratio/issues/115
- **Autor:** app/devin-ai-integration
- **Labels:** enhancement, onda-2, proposta, trilha-d
- **Assignees:** —
- **Criada em:** 2026-12-03 09:57:04 UTC
- **Atualizada em:** 2026-12-03 10:08:26 UTC

#### Descrição

## Objetivo
Apoiar o ritual semanal ("sexta às 18h abre o cardápio") sem o produtor precisar lembrar, e avisar os clientes que aceitaram receber novidades.

## Contexto no código
- `Cardapio.publicado/publicadoEm/corteEm`; publicar/despublicar em `app/api/v1/cardapios/[id]/{publicar,despublicar}`; regra D46 (um cardápio publicado por data) e `podePublicar` em `lib/domain/cardapio.ts`.
- `Cliente.aceitaMarketing` (opt-in separado, RF-703); `linkWhatsApp`; cron HTTP (D6).

## Escopo
1. Campo `publicarEm` (instante UTC; UI no fuso do tenant) no cardápio em rascunho. Cron a cada 15 min publica os vencidos aplicando as mesmas validações da publicação manual; falha vira alerta no painel e e-mail ao Dono.
2. Ação **"Avisar clientes"** após publicar (manual ou agendada): lista de clientes com `aceitaMarketing = true`, fila `wa.me` com modelo novo `CARDAPIO_PUBLICADO` (link + destaque do cardápio). Opcional: e-mail para quem tem e-mail e opt-in.
3. Segmentação simples do aviso: todos com opt-in, quem comprou nos últimos N dias, ou tag.
4. Registrar `NotificacaoLog` por cliente; não avisar o mesmo cliente duas vezes pelo mesmo cardápio.

## Regras
- Sem opt-in, nada de aviso (LGPD). Link de descadastro no e-mail.

## Fora de escopo
Envio automático por API de WhatsApp (#105), segmentos avançados (RF-704).

## RFs
RF novo proposto: **RF-313 — Publicação agendada do cardápio e aviso a clientes com opt-in** (M3). Relaciona RF-302, RF-310, RF-703, RF-706.

## Critérios de aceite
- [ ] Publicação agendada respeita D46 e `podePublicar`; job idempotente e testado
- [ ] Aviso só para opt-in; fila `wa.me` e log por cliente; sem duplicidade
- [ ] Isolamento e permissões (Dono/Gerente)

## Onda
Label `onda-2`. Ordem e trilhas de paralelismo no épico.

### Padrão de todo PR desta entrega
- [ ] RF registrado na seção 5 de `docs/produto-saas.md` (e regras na seção 10 / API na 11) **antes** de codar
- [ ] Testes cobrindo o escopo (unidade em `lib/domain/`, integração; E2E quando houver fluxo de tela)
- [ ] Teste de isolamento entre tenants para todo endpoint novo; model novo com `tenantId` em `MODELOS_COM_TENANT`
- [ ] `docs/rastreabilidade.md` e `docs/manual-de-modulos.md` atualizados; RF citado nos commits (Conventional Commits)
- [ ] ADR em `docs/decisoes/` quando houver decisão de arquitetura ou de produto
- [ ] UI só Astryx, componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`
- [ ] Lint, typecheck, testes, build e E2E verdes na CI

#### Comentários (1)

**devin-ai-integration** · 2026-12-03 09:57:30 UTC

Restrição de infraestrutura: o Vercel Hobby (ADR 0035) só executa cron **uma vez por dia**. Implementar a publicação agendada de forma preguiçosa: vitrine, listagem de cardápios e checagem D46 tratam como publicado quando `publicarEm <= agora` (função pura em `lib/domain/cardapio.ts`), e o cron diário apenas grava `publicado/publicadoEm` e dispara o alerta de falha. O aviso aos clientes continua sendo ação manual após a publicação efetiva.

---

### #116 — [Proposta] Calendário de encomendas, capacidade total e bloqueio de datas (RF-315)

- **Estado:** OPEN
- **URL:** https://github.com/Alorencatto/pratio/issues/116
- **Autor:** app/devin-ai-integration
- **Labels:** enhancement, onda-3, proposta, trilha-b
- **Assignees:** —
- **Criada em:** 2026-12-03 09:57:06 UTC
- **Atualizada em:** 2026-12-03 10:08:18 UTC

#### Descrição

## Objetivo
Dar à doceira (e a quem trabalha por encomenda) uma visão de agenda do mês e a possibilidade de fechar datas (férias, feriados, agenda cheia).

## Contexto no código
- `TipoCardapio.ENCOMENDA`, `capacidadeDiaria` por produto, prazo por `prazoLimite` (`lib/domain/cardapio.ts`), disponibilidade pública por data.
- Tela Hoje com seletor de data; Produção por período.

## Escopo
1. **Calendário mensal** no painel: por dia, nº de pedidos, unidades e ocupação da capacidade (produto e total), com cor por nível; toque abre os pedidos do dia.
2. **Bloqueio de datas**: model `DataBloqueada` (`tenantId`, `data`, motivo opcional, `bloqueiaVitrine`). Datas bloqueadas somem do seletor da vitrine e o checkout recusa com mensagem clara; pedido manual mostra aviso (D34: informativo).
3. **Capacidade total do dia** opcional no negócio (`capacidadeDiariaTotal`, em unidades), somada à capacidade por produto já existente e checada no mesmo lock transacional.
4. Vitrine: seletor de data mostra dias esgotados/fechados desabilitados.

## Regras
- Datas civis `@db.Date`; nunca `new Date("YYYY-MM-DD")`.
- Bloqueio não cancela pedidos existentes; avisar quantos pedidos já existem na data ao bloquear.

## Fora de escopo
Sincronização com Google Calendar, agenda por funcionário.

## RFs
RF novo proposto: **RF-315 — Calendário de encomendas, capacidade total e bloqueio de datas** (M3/M5). Relaciona RF-301, RF-304, RF-501.

## Critérios de aceite
- [ ] Checkout recusa data bloqueada e capacidade total esgotada (teste de concorrência com o lock existente)
- [ ] Calendário correto nas viradas de mês e fuso
- [ ] Isolamento e permissões; E2E do bloqueio refletindo na vitrine

## Onda
Label `onda-3`. Ordem e trilhas de paralelismo no épico.

### Padrão de todo PR desta entrega
- [ ] RF registrado na seção 5 de `docs/produto-saas.md` (e regras na seção 10 / API na 11) **antes** de codar
- [ ] Testes cobrindo o escopo (unidade em `lib/domain/`, integração; E2E quando houver fluxo de tela)
- [ ] Teste de isolamento entre tenants para todo endpoint novo; model novo com `tenantId` em `MODELOS_COM_TENANT`
- [ ] `docs/rastreabilidade.md` e `docs/manual-de-modulos.md` atualizados; RF citado nos commits (Conventional Commits)
- [ ] ADR em `docs/decisoes/` quando houver decisão de arquitetura ou de produto
- [ ] UI só Astryx, componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`
- [ ] Lint, typecheck, testes, build e E2E verdes na CI

---

### #117 — [Proposta] Lote e validade de produtos prontos com FEFO (RF-807)

- **Estado:** OPEN
- **URL:** https://github.com/Alorencatto/pratio/issues/117
- **Autor:** app/devin-ai-integration
- **Labels:** enhancement, onda-1, proposta, trilha-c
- **Assignees:** —
- **Criada em:** 2026-12-03 09:57:08 UTC
- **Atualizada em:** 2026-12-03 10:08:21 UTC

#### Descrição

## Objetivo
Controlar validade dos produtos prontos (marmitas congeladas, doces) para reduzir perda e dar segurança sanitária.

## Contexto no código
- Estoque de prontos (RF-805, ADR 0026): `EstoqueProduto.qtdeAtual/qtdeMinima`, `MovimentacaoEstoque` (`PRODUCAO`, `SAIDA`, `PERDA`...), crédito na conclusão da ordem (RF-505) e baixa no pedido `PRONTO`.
- `Produto.validadeDias` e `Receita.validadeDias` já existem; etiqueta térmica de 80 mm (RF-211).

## Escopo
1. Model `LoteProduto` (`tenantId`, `produtoId`, `fabricadoEm` `@db.Date`, `validoAte` `@db.Date`, `qtdeInicial`, `qtdeAtual`, `ordemProducaoId?`). `validoAte` padrão = fabricação + `validadeDias`, editável.
2. Entradas de produção criam lote; baixas de pedido consomem **FEFO** (vence primeiro, sai primeiro) e registram o lote na movimentação; estorno devolve ao mesmo lote.
3. Saldo do `EstoqueProduto` passa a ser a soma dos lotes (manter consistência transacional; migração cria um lote "sem data" para o saldo existente).
4. Alertas: vencendo em N dias (configurável, padrão 2) e vencidos, na tela Estoque e em Hoje; ação "Registrar perda" do lote vencido.
5. Etiqueta do produto pode imprimir data de fabricação e validade do lote.

## Regras
- Lote vencido não é consumido automaticamente; pedido que precisaria dele mostra aviso.
- Somente com módulo ESTOQUE ativo.

## Fora de escopo
Lote de insumos, rastreabilidade de fornecedor.

## RFs
RF novo proposto: **RF-807 — Lote e validade de produtos prontos (FEFO)** (M8). Relaciona RF-805, RF-505, RF-408, RF-211.

## Critérios de aceite
- [ ] FEFO testado no domínio (vários lotes, estorno, lote vencido)
- [ ] Soma dos lotes = saldo, garantida em transação e por teste de integração
- [ ] Alertas em Estoque e Hoje; etiqueta com validade do lote
- [ ] Migração segura dos saldos existentes; isolamento de tenant

## Onda
Label `onda-1`. Ordem e trilhas de paralelismo no épico.

### Padrão de todo PR desta entrega
- [ ] RF registrado na seção 5 de `docs/produto-saas.md` (e regras na seção 10 / API na 11) **antes** de codar
- [ ] Testes cobrindo o escopo (unidade em `lib/domain/`, integração; E2E quando houver fluxo de tela)
- [ ] Teste de isolamento entre tenants para todo endpoint novo; model novo com `tenantId` em `MODELOS_COM_TENANT`
- [ ] `docs/rastreabilidade.md` e `docs/manual-de-modulos.md` atualizados; RF citado nos commits (Conventional Commits)
- [ ] ADR em `docs/decisoes/` quando houver decisão de arquitetura ou de produto
- [ ] UI só Astryx, componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`
- [ ] Lint, typecheck, testes, build e E2E verdes na CI

---

### #118 — [Proposta] Pacotes pré-pagos com saldo de unidades (RF-414)

- **Estado:** OPEN
- **URL:** https://github.com/Alorencatto/pratio/issues/118
- **Autor:** app/devin-ai-integration
- **Labels:** enhancement, onda-1, proposta, trilha-c
- **Assignees:** —
- **Criada em:** 2026-12-03 09:57:09 UTC
- **Atualizada em:** 2026-12-03 10:08:23 UTC

#### Descrição

## Objetivo
Permitir vender **pacotes pré-pagos** (ex.: "10 marmitas fit por R$ 250") cujo saldo é consumido pedido a pedido. É o modelo comercial mais comum da marmita fit, mais simples que assinatura recorrente e com dinheiro adiantado.

## Contexto no código
- Pedidos, pagamentos manuais/estorno (RF-404, `lib/domain/pagamento.ts`), Pix estático (RF-311), checkout público e cliente E.164.
- `AssinaturaCliente` existe no schema para RF-411 (#98) — **não** reutilizar; pacote é saldo, não recorrência.

## Escopo
1. **Plano de pacote** (`PacoteModelo`): nome, quantidade de unidades, preço, validade em dias, produtos elegíveis (todos ou lista/categoria), ativo.
2. **Pacote do cliente** (`PacoteCliente`): cliente, modelo snapshot (qtde, preço, elegíveis), `saldoUnidades`, `validoAte`, status `AGUARDANDO_PAGAMENTO`/`ATIVO`/`ESGOTADO`/`EXPIRADO`/`CANCELADO`, pagamentos próprios.
3. **Venda**: no painel (manual) e, opcionalmente, na vitrine (checkout de pacote com Pix estático do valor). Ativa quando o pagamento é confirmado.
4. **Consumo**: no pedido (manual e vitrine identificada por telefone), itens elegíveis podem ser "pagos com pacote"; o pedido registra quantas unidades consumiu, sem gerar valor a receber por elas. Movimentos de saldo (`PacoteMovimento`) com débito, estorno no cancelamento e ajuste manual auditado.
5. **Cliente vê o saldo** no link de acompanhamento e na vitrine após informar o telefone (com verificação mínima: último pedido/token).
6. Financeiro: receita reconhecida na venda do pacote (decidir no ADR: venda × consumo) e margem por pedido usando preço unitário do pacote.

## Regras
- Dinheiro em centavos; preço unitário efetivo = preço do pacote / unidades (arredondamento documentado).
- Pacote expirado: saldo congelado; Dono pode estender a validade (auditado).
- Limites do plano: pacote conta como recurso Pro (alinhar com #97).

## Fora de escopo
Renovação automática/cobrança recorrente (é a #98), pacotes com valor em reais (crédito monetário).

## RFs
RF novo proposto: **RF-414 — Pacotes pré-pagos com saldo de unidades** (M4). Relaciona RF-401, RF-404, RF-303, RF-902. Exige ADR (reconhecimento de receita e interação com sinal/saldo do RF-413).

## Dependências
D1 (prioriza se o segmento for marmita fit). Coordenar com #98 para não colidir com `AssinaturaCliente`.

## Critérios de aceite
- [ ] Domínio de saldo testado: consumo, estorno, expiração, concorrência (dois pedidos simultâneos não deixam saldo negativo)
- [ ] Venda manual e pela vitrine; consumo em pedido manual e da vitrine
- [ ] Financeiro e recibo coerentes com o ADR
- [ ] Isolamento, permissões e E2E venda → consumo → saldo no acompanhamento

## Onda
Label `onda-1`. Ordem e trilhas de paralelismo no épico.

### Padrão de todo PR desta entrega
- [ ] RF registrado na seção 5 de `docs/produto-saas.md` (e regras na seção 10 / API na 11) **antes** de codar
- [ ] Testes cobrindo o escopo (unidade em `lib/domain/`, integração; E2E quando houver fluxo de tela)
- [ ] Teste de isolamento entre tenants para todo endpoint novo; model novo com `tenantId` em `MODELOS_COM_TENANT`
- [ ] `docs/rastreabilidade.md` e `docs/manual-de-modulos.md` atualizados; RF citado nos commits (Conventional Commits)
- [ ] ADR em `docs/decisoes/` quando houver decisão de arquitetura ou de produto
- [ ] UI só Astryx, componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`
- [ ] Lint, typecheck, testes, build e E2E verdes na CI

---

### #119 — [Proposta] Rascunho de pedido a partir de conversa colada do WhatsApp (RF-1105)

- **Estado:** OPEN
- **URL:** https://github.com/Alorencatto/pratio/issues/119
- **Autor:** app/devin-ai-integration
- **Labels:** enhancement, ia, onda-4, proposta, trilha-e
- **Assignees:** —
- **Criada em:** 2026-12-03 09:57:12 UTC
- **Atualizada em:** 2026-12-03 10:08:31 UTC

#### Descrição

## Objetivo
O pedido ainda nasce no WhatsApp. Permitir colar a conversa (ou texto) e receber um **rascunho de pedido** para revisar e salvar, reduzindo digitação.

## Contexto no código
- Pedido manual (RF-401) e formulário `components/pedidos/formulario-pedido.tsx`; clientes por telefone E.164.
- Épico de IA: princípios (#49/#106) — proposta revisável, nada grava sem confirmação, cálculos de preço sempre do domínio.

## Escopo
1. Botão "Colar conversa" no novo pedido: textarea (até ~4.000 caracteres).
2. Serviço de extração (adapter de IA da #106) devolve JSON validado por Zod: nome/telefone do cliente, itens (texto livre + quantidade), data/janela, entrega ou retirada, endereço, observações — cada campo com confiança.
3. **Casamento determinístico** com o catálogo: itens são associados a produtos ativos por similaridade de nome (função pura testável); itens não casados ficam destacados para escolha manual. Preços vêm sempre do cardápio/produto, nunca do texto.
4. O formulário abre preenchido; nada é gravado até o usuário salvar. Registrar evento de uso (sem o texto bruto) para medir aceite.
5. Fallback sem IA: parser simples de linhas "2x marmita frango" funciona mesmo se o provedor estiver fora.

## Regras
- Não armazenar a conversa colada. Não enviar dados para o provedor além do texto colado e da lista de nomes de produtos.
- Limite de uso por plano e custo por tenant (guardrails da #106).

## Fora de escopo
Leitura direta do WhatsApp, chatbot, envio automático.

## RFs
RF novo proposto: **RF-1105 — Rascunho de pedido a partir de conversa colada** (M11). Relaciona RF-401.

## Dependências
#106 (adapter, guardrails, custo). O parser sem IA e o casamento de nomes podem ser entregues antes.

## Critérios de aceite
- [ ] Suite de avaliação com ≥ 30 conversas reais anonimizadas e métrica de acerto por campo
- [ ] Nada é salvo sem confirmação; preço sempre do domínio
- [ ] Fallback sem IA testado; limite por plano aplicado

## Onda
Label `onda-4`. Ordem e trilhas de paralelismo no épico.

### Padrão de todo PR desta entrega
- [ ] RF registrado na seção 5 de `docs/produto-saas.md` (e regras na seção 10 / API na 11) **antes** de codar
- [ ] Testes cobrindo o escopo (unidade em `lib/domain/`, integração; E2E quando houver fluxo de tela)
- [ ] Teste de isolamento entre tenants para todo endpoint novo; model novo com `tenantId` em `MODELOS_COM_TENANT`
- [ ] `docs/rastreabilidade.md` e `docs/manual-de-modulos.md` atualizados; RF citado nos commits (Conventional Commits)
- [ ] ADR em `docs/decisoes/` quando houver decisão de arquitetura ou de produto
- [ ] UI só Astryx, componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`
- [ ] Lint, typecheck, testes, build e E2E verdes na CI

---

### #120 — [Proposta] Catálogo e kit de divulgação para redes sociais (RF-317)

- **Estado:** OPEN
- **URL:** https://github.com/Alorencatto/pratio/issues/120
- **Autor:** app/devin-ai-integration
- **Labels:** enhancement, onda-3, proposta, trilha-d
- **Assignees:** —
- **Criada em:** 2026-12-03 09:57:14 UTC
- **Atualizada em:** 2026-12-03 10:08:29 UTC

#### Descrição

## Objetivo
Levar o cardápio para onde o cliente já está (Instagram, WhatsApp Business, Google) sem depender de marketplace.

## Contexto no código
- Vitrine pública, `opengraph-image.tsx`, marca por tenant, QR do cardápio (`app/api/v1/cardapios/[id]/qrcode`), fotos de produto na #102.

## Escopo
1. **Feed de catálogo** público por tenant (`/api/public/[slug]/catalogo.csv` e `.xml`) no formato aceito pelo Meta Commerce Manager (catálogo do WhatsApp Business/Instagram): id, título, descrição, preço, disponibilidade, link e imagem. Atualizado a partir do cardápio publicado vigente.
2. **Kit de divulgação** no painel: imagens prontas do cardápio da semana (story 9:16 e post 1:1) geradas no servidor com a marca do negócio, link e QR; texto sugerido para legenda/status.
3. **Link na bio**: página curta `/{slug}/links` com WhatsApp, cardápio atual e redes (opcional).
4. Dados estruturados (`schema.org` Restaurant/Menu) na vitrine para SEO local.

## Regras
- Só dados públicos do cardápio publicado. Cache por slug coordenado com a #102.

## Fora de escopo
Integração por API com Meta/Google, marketplaces/delivery (#48).

## RFs
RF novo proposto: **RF-317 — Catálogo e kit de divulgação para redes sociais** (M3). Relaciona RF-302, RF-203.

## Dependências
#102 (fotos e cache) para imagens no feed.

## Critérios de aceite
- [ ] Feed validado no Commerce Manager (evidência no PR)
- [ ] Imagens do kit geradas com marca e QR, legíveis no celular
- [ ] Nada de cardápio não publicado no feed; teste de isolamento por slug

## Onda
Label `onda-3`. Ordem e trilhas de paralelismo no épico.

### Padrão de todo PR desta entrega
- [ ] RF registrado na seção 5 de `docs/produto-saas.md` (e regras na seção 10 / API na 11) **antes** de codar
- [ ] Testes cobrindo o escopo (unidade em `lib/domain/`, integração; E2E quando houver fluxo de tela)
- [ ] Teste de isolamento entre tenants para todo endpoint novo; model novo com `tenantId` em `MODELOS_COM_TENANT`
- [ ] `docs/rastreabilidade.md` e `docs/manual-de-modulos.md` atualizados; RF citado nos commits (Conventional Commits)
- [ ] ADR em `docs/decisoes/` quando houver decisão de arquitetura ou de produto
- [ ] UI só Astryx, componentes ≤ 300 linhas, dinheiro em centavos, datas civis em `ISODateString`
- [ ] Lint, typecheck, testes, build e E2E verdes na CI

---

### #121 — [Épico] Propostas novas: ordem de implementação e trilhas em paralelo

- **Estado:** OPEN
- **URL:** https://github.com/Alorencatto/pratio/issues/121
- **Autor:** app/devin-ai-integration
- **Labels:** entrega, proposta
- **Assignees:** —
- **Criada em:** 2026-12-03 09:57:28 UTC
- **Atualizada em:** 2026-12-03 10:09:26 UTC

#### Descrição

## Objetivo
Organizar as 12 propostas novas (fora do roadmap #95–#107) em ordem de implementação e em trilhas que podem rodar em paralelo sem conflito.

## Issues
| # | Proposta | RF | Onda | Trilha |
| --- | --- | --- | --- | --- |
| #109 | Higiene: módulo Assinaturas, rascunhos obsoletos, D1 | RF-004 | 0 | 0 |
| #122 | PR único de documentação registrando os RFs novos (seção 5, 10, 11) | todos | 0 | 0 |
| #110 | Contas a receber e lembrete de pagamento | RF-415 | 2 | A |
| #111 | Ponto de equilíbrio e meta do mês | RF-906 | 3 | A |
| #112 | Resumo semanal por e-mail | RF-907 | 3 | A |
| #114 | Lista de espera | RF-314 | 3 | B |
| #116 | Calendário de encomendas e bloqueio de datas | RF-315 | 3 | B |
| #113 | Avaliação do pedido e prova social | RF-316 | 3 | B |
| #117 | Lote e validade (FEFO) | RF-807 | 1 | C |
| #118 | Pacotes pré-pagos | RF-414 | 1 | C |
| #115 | Publicação agendada e aviso com opt-in | RF-313 | 2 | D |
| #120 | Catálogo e kit para redes | RF-317 | 3 | D |
| #119 | Rascunho de pedido a partir do WhatsApp | RF-1105 | 4 | E |

## Ordem
1. **Trilha 0 (sequencial, antes de tudo):** #95 (CI verde), #109 e #122 (PR só de documentação) registrando RF-313/314/315/316/317/414/415/807/906/907/1105 na seção 5 (evita conflito em `docs/produto-saas.md` entre os PRs de código).
2. **Trilhas A, B, C e D em paralelo** (até 4 agentes). Dentro de cada trilha, as issues são sequenciais.
3. **Trilha E** só depois da #106 (adapter de IA). O parser sem IA da #119 pode entrar antes.

| Trilha | Sequência | Área principal do código | Depende de |
| --- | --- | --- | --- |
| A · Financeiro e retenção | #110 → #111 → #112 | `lib/{domain,services}/financeiro*`, Hoje, e-mail, cron | Trilha 0 |
| B · Vitrine e capacidade | #114 → #116 → #113 | `lib/services/vitrine-publica.ts`, checkout, acompanhamento | Trilha 0 |
| C · Marmita fit | #117 → #118 | estoque de prontos, pedidos/pagamentos | Trilha 0 e D1 |
| D · Cardápio e divulgação | #115 → #120 | cardápios, modelos de mensagem, feed público | Trilha 0; #120 após #102 |
| E · IA | #119 | formulário de pedido, adapter de IA | #106 |

## Regras para trabalhar em paralelo
- **Uma migration por PR**, gerada só depois de `git rebase origin/main`. Se a `main` ganhar migration nova, rebase e regenere (`prisma migrate dev`) em vez de editar SQL alheio.
- `prisma/schema.prisma`: adicionar models no **fim do arquivo** e relações no `Tenant` em linhas próprias, para reduzir conflitos.
- `docs/rastreabilidade.md`: cada PR adiciona **uma linha nova no fim** da tabela (nunca reordena).
- Pontos compartilhados — combinar antes ou serializar:
  - `EventoNotificacao` / `lib/config/modelos-mensagem.ts`: #115 adiciona `CARDAPIO_PUBLICADO`; #110 usa o `LEMBRETE_PAGAMENTO` que já existe.
  - Cron: #112 e #115. **O Vercel Hobby só roda cron uma vez por dia** (ADR 0035). #112 cabe no cron diário; #115 deve publicar de forma "preguiçosa" (a vitrine e a listagem consideram publicado quando `publicarEm ≤ agora`) e o cron diário só consolida.
  - Tela Hoje: #110, #111, #117 e #116 adicionam cards. Cada um entra como **componente próprio** em `components/hoje/`, com uma linha no painel.
- Todo PR cita o RF, segue o rodapé "Padrão de todo PR" da issue e não mexe em arquivos de outra trilha sem avisar no PR.

## Para automação
- Labels: `proposta` (todas), `trilha-0`, `trilha-a` … `trilha-e`, `onda-*`.
- As issues são sub-issues deste épico e têm dependências nativas do GitHub ("blocked by"). Uma issue está pronta para começar quando todas as que a bloqueiam estão fechadas.

---

### #122 — [Proposta] Registrar na documentação os RFs das propostas do épico #121

- **Estado:** OPEN
- **URL:** https://github.com/Alorencatto/pratio/issues/122
- **Autor:** app/devin-ai-integration
- **Labels:** documentation, onda-0, proposta, trilha-0
- **Assignees:** —
- **Criada em:** 2026-12-03 10:08:56 UTC
- **Atualizada em:** 2026-12-03 10:08:56 UTC

#### Descrição

## Objetivo
PR só de documentação, sem código, registrando os RFs das propostas do épico #121 antes dos PRs de código. Evita conflitos em `docs/produto-saas.md` entre agentes trabalhando em paralelo.

## Escopo
- Seção 5: RF-313 (#115), RF-314 (#114), RF-315 (#116), RF-316 (#113), RF-317 (#120), RF-414 (#118), RF-415 (#110), RF-807 (#117), RF-906 (#111), RF-907 (#112), RF-1105 (#119), no formato dos RFs vizinhos (descrição, prioridade, fase).
- Seção 10: regras de negócio de cada issue. Seção 11: endpoints previstos.
- `docs/rastreabilidade.md`: uma linha por RF com status "planejado".

## Fora de escopo
Código, migrations.

## Critérios de aceite
- [ ] Todos os 11 RFs presentes nas seções 5, 10 e 11, com link para a issue
- [ ] Rastreabilidade atualizada
- [ ] Commit `docs(produto): registra RFs das propostas do épico #121`

---
