# Pratio — Documentação do sistema

Documento de referência dos módulos e funcionalidades do Pratio. Consolida o [plano do produto](produto-saas.md), a [rastreabilidade RF → arquivos → testes](rastreabilidade.md), o [manual operacional](manual-de-modulos.md) e o código do workspace.

- **Fonte de verdade dos requisitos:** [`docs/produto-saas.md`](produto-saas.md). Este documento descreve o que existe hoje, como se usa e quais são os limites conhecidos.
- **Data de referência:** 9 de dezembro de 2026.
- **Escopo:** painel do produtor, vitrine pública, backoffice da plataforma, APIs, jobs, regras de negócio e operação.
- **Importante:** "implementado" significa fluxo presente no workspace e evidência na rastreabilidade. Não significa que a versão esteja publicada em todos os ambientes, migrada ou homologada com usuários.

## Sumário

1. [Visão geral](#1-visão-geral)
2. [Arquitetura e stack](#2-arquitetura-e-stack)
3. [Papéis e permissões](#3-papéis-e-permissões)
4. [Mapa de módulos e situação](#4-mapa-de-módulos-e-situação)
5. [Módulos e funcionalidades](#5-módulos-e-funcionalidades)
   - [M0 · Conta, negócio, equipe e assinatura](#m0--conta-negócio-equipe-e-assinatura)
   - [M1 · Insumos](#m1--insumos)
   - [M2 · Receitas e produtos](#m2--receitas-e-produtos)
   - [M3 · Cardápio e vitrine](#m3--cardápio-e-vitrine)
   - [M4 · Pedidos](#m4--pedidos)
   - [M5 · Produção e compras](#m5--produção-e-compras)
   - [M6 · Entregas](#m6--entregas)
   - [M7 · Clientes](#m7--clientes)
   - [M8 · Estoque e compras registradas](#m8--estoque-e-compras-registradas)
   - [M9 · Financeiro](#m9--financeiro)
   - [M10 · Nutrição](#m10--nutrição)
   - [M11 · IA assistiva e assistente por chat](#m11--ia-assistiva-e-assistente-por-chat)
   - [M12 · Fiscal](#m12--fiscal)
6. [Funcionalidades transversais](#6-funcionalidades-transversais)
7. [Regras de negócio e cálculos](#7-regras-de-negócio-e-cálculos)
8. [Modelo de dados](#8-modelo-de-dados)
9. [API e integrações](#9-api-e-integrações)
10. [Operação e qualidade](#10-operação-e-qualidade)
11. [Limitações e roadmap](#11-limitações-e-roadmap)
12. [Referências](#12-referências)

---

## 1. Visão geral

O Pratio é um SaaS multi-tenant para produtores independentes de alimentos — marmitarias fit e tradicionais, docerias e operações similares. O produto organiza o ciclo completo da cozinha:

```text
Insumos → Receitas → Produtos → Cardápio/Vitrine → Pedidos
        → Produção → Lista de compras → Estoque → Financeiro
```

Cada negócio (tenant) tem catálogo, cardápios, clientes, pedidos, equipe e configurações próprios. O isolamento é garantido pelo `tenantId` da sessão, com client Prisma estendido e testes de vazamento entre tenants.

### 1.1 Proposta de valor

- **Ficha técnica e precificação:** custo real por insumo, receita e produto, com margem, taxas, impostos, mão de obra e custos indiretos.
- **Vitrine e checkout sem login:** cardápio publicado em `/{slug}`, com capacidade, corte, retirada/entrega e pagamento via Pix estático.
- **Operação do dia:** pedidos, produção, necessidades de insumos, lista de compras, entregas e estoque.
- **Nutrição e rotulagem:** macros por porção e por 100 g, alergênicos, ficha técnica, etiquetas e selos.
- **Assistência por IA:** importação de insumos, leitura de nota e OCR de rótulo, sempre com revisão humana.
- **Assistente por chat:** consultas e ações confirmadas no Telegram (protótipo n8n), com créditos mensais por plano.

### 1.2 Princípios do produto

- **Tenant primeiro:** toda consulta de negócio usa o `tenantId` da sessão; o `tenantId` nunca vem do cliente.
- **Cálculo puro:** fórmulas de custo, preço, nutrição, produção e financeiro vivem em `lib/domain/`, sem banco, com testes unitários.
- **Dinheiro em centavos:** valores finais são inteiros em centavos; custos unitários intermediários usam `Decimal(14,6)`.
- **Datas de calendário separadas de instantes:** entrega, produção e cardápio usam `@db.Date`/`ISODateString`; eventos usam UTC.
- **UI exclusivamente Astryx:** sem shadcn, Radix ou tags cruas; componentes e templates do design system.
- **LGPD por padrão:** consentimento versionado, opt-in separado, minimização e anonimização auditada.

---

## 2. Arquitetura e stack

### 2.1 Stack

| Camada | Tecnologia |
| --- | --- |
| Aplicação | Next.js 16 (App Router, Cache Components, Server Actions/Route Handlers) |
| UI | React + Astryx Design System, tema Pratio com modo claro/escuro |
| Linguagem | TypeScript |
| Banco | PostgreSQL 16 local / PostgreSQL 18 no Neon (produção) |
| ORM | Prisma 7 com `@prisma/adapter-pg` e client gerado em `lib/generated/prisma` |
| Validação | Zod em toda entrada |
| Autenticação | JWT de acesso e refresh em cookies `httpOnly`, sessões com hash no banco |
| Assinatura SaaS | Asaas (sandbox/produção) via adapter |
| E-mail | Resend ou SMTP (Mailpit local) |
| IA | OpenRouter (texto e visão), com fallback TokenRouter em `429` |
| Storage | S3 compatível para logos |
| Observabilidade | Sentry, logs estruturados e `GET /api/health` |
| Deploy | Vercel (Hobby no piloto) + Neon |

### 2.2 Camadas do código

| Caminho | Responsabilidade |
| --- | --- |
| `app/(app)` | Painel do produtor (páginas autenticadas) |
| `app/(autenticacao)` | Cadastro, login, recuperação e verificação de e-mail |
| `app/(vitrine)` | Vitrine pública, checkout, acompanhamento e aceite de convite |
| `app/(plataforma)` | Backoffice interno (`/admin`) |
| `app/api/v1` | API autenticada do tenant |
| `app/api/public` | API pública da vitrine e do pedido por token |
| `app/api/auth` | Autenticação, sessão e convites |
| `app/api/cron` | Jobs diários autenticados por `CRON_SECRET` |
| `app/api/webhooks` | Webhooks de pagamento |
| `components/*` | Componentes por domínio e componentes comuns |
| `lib/domain` | Regras puras e cálculos testáveis, sem banco |
| `lib/services` | Orquestração de casos de uso com banco, auditoria e integrações |
| `lib/tenant` | Contexto, guards e client Prisma com `tenantId` |
| `lib/schemas` | Esquemas Zod de entrada |
| `lib/integrations` | E-mail, IA e outros adaptadores |
| `prisma` | Schema, migrations, seeds e dados de demonstração |

### 2.3 Multi-tenancy

- Todas as tabelas de negócio têm `tenantId` e índice iniciado por ele.
- `prismaDoTenant(tenantId)` injeta `tenantId` em leituras, updates, deletes e creates.
- O client bruto (`@/lib/prisma`) só pode ser importado em `lib/tenant`, `lib/auth`, `lib/services/plataforma`, `prisma/` e testes (regra de ESLint).
- Nested writes não são cobertos pela extension: os serviços preenchem `tenantId` dos filhos explicitamente.
- SQL cru só em serviços e sempre com filtro `"tenantId" = $1`.
- A vitrine resolve o tenant pelo `slug`; o pedido público resolve apenas o token do próprio pedido.
- O teste `tests/integracao/isolamento-de-tenant.test.ts` cria dois tenants e verifica que nenhuma rota vaza dados.

### 2.4 Sessão e segurança

- Access e refresh tokens em cookies `httpOnly`, `Secure`, `SameSite=Lax`.
- Mutações verificam a origem da requisição (proteção CSRF).
- Senhas com bcrypt; tokens de sessão e convite guardados como hash.
- Rate limit em login, cadastro, recuperação de senha e checkout público.
- Auditoria de ações sensíveis em `AuditLog` (desconto, cancelamento, preço, pagamento, convites, suporte).
- Suporte da plataforma é somente leitura, com motivo, prazo e encerramento auditados.

---

## 3. Papéis e permissões

Papéis por tenant: **Dono**, **Gerente**, **Cozinha**, **Atendente** e **Entregador**. A plataforma tem usuários `superAdmin` para o backoffice.

| Capacidade | Dono | Gerente | Cozinha | Atendente | Entregador |
| --- | :---: | :---: | :---: | :---: | :---: |
| Configurações do negócio e plano | ✅ | ⬜ | ⬜ | ⬜ | ⬜ |
| Usuários e convites | ✅ | ⬜ | ⬜ | ⬜ | ⬜ |
| Insumos, receitas e produtos (editar preços) | ✅ | ✅ | 👁️ ver | ⬜ | ⬜ |
| Cardápios | ✅ | ✅ | ⬜ | ⬜ | ⬜ |
| Pedidos (criar, editar, cancelar) | ✅ | ✅ | ⬜ | ✅ | ⬜ |
| Alterar status até "Pronto" | ✅ | ✅ | ✅ | ✅ | ⬜ |
| Entregas (rota, saiu, entregue) | ✅ | ✅ | ⬜ | ✅ | ✅ |
| Desconto acima do limite | ✅ | ✅ | ⬜ | ⬜ | ⬜ |
| Ver custo e margem | ✅ | ✅ | ⬜ | ⬜ | ⬜ |
| Produção e lista de compras | ✅ | ✅ | ✅ (sem custos) | ⬜ | ⬜ |
| Ver custos na lista e exportações de compras | ✅ | ✅ | ⬜ | ⬜ | ⬜ |
| Estoque | ✅ | ✅ | ✅ | ⬜ | ⬜ |
| Financeiro | ✅ | ✅ | ⬜ | ⬜ | ⬜ |
| Clientes | ✅ | ✅ | ⬜ | ✅ | ⬜ (só endereço do pedido) |

Regras implementadas em `lib/domain/permissoes.ts`:

- `podeEditarCatalogo` / `podeVerCusto`: Dono e Gerente.
- `podeAcessarProducao`: Dono, Gerente e Cozinha.
- `podeAcessarClientes`: Dono, Gerente e Atendente.
- `podeAcessarEntregas`: Dono, Gerente, Atendente e Entregador.
- `podeAcessarEstoque`: Dono, Gerente e Cozinha.

O backend é a autoridade; a navegação apenas oculta ações não permitidas. Configurações, onboarding e equipe são exclusivos do Dono.

---

## 4. Mapa de módulos e situação

| Módulo | Situação no workspace | Resumo |
| --- | --- | --- |
| **M0 · Conta, negócio, equipe e assinatura** | Parcial | Conta, autenticação, onboarding, configurações, marca, módulos, convites, assinatura, detalhe do negócio e planos no backoffice. RF-003 e RF-007 parciais; RF-009 pendente. |
| **M1 · Insumos** | Implementado, com lacunas | CRUD, categorias, preço em lote, histórico, CSV, fornecedores, medidas caseiras, referência nutricional e importação por foto. |
| **M2 · Receitas e produtos** | Implementado, com lacunas | Fichas, sub-receitas, custos, preço/margem, cascata, custos indiretos, nutrição, alergênicos, fichas e etiquetas. Variações/adicionais pendentes. |
| **M3 · Cardápio e vitrine** | Implementado | Gestão, publicação, QR, cópia, vitrine, checkout, capacidade, Pix estático e acompanhamento. Pix dinâmico, cupons e domínio próprio pendentes. |
| **M4 · Pedidos** | Implementado, com validação pendente | Pedido manual e da vitrine, lista/kanban, estados, pagamentos, recibo, WhatsApp, desconto, repetição, sinal/saldo e recorrências. RF-414 pendente de homologação. |
| **M5 · Produção e compras** | Implementado | Hoje, produção, explosão de insumos, lista versionada, exportação e ordem diária. Previsão e etiquetas por pedido pendentes. |
| **M6 · Entregas** | Parcial | Taxa fixa e agenda por janela/bairro. Zonas, atribuição, rotas e comprovantes pendentes. |
| **M7 · Clientes** | Implementado, com lacunas | Cadastro, endereços, histórico, consentimento e anonimização. Segmentação e perfil nutricional pendentes. |
| **M8 · Estoque e compras registradas** | Implementado | Saldos, mínimos, movimentações, compras, ordem de produção, produtos prontos e importação de nota. |
| **M9 · Financeiro** | Parcial | Painel por período e margens. Lançamentos, rankings e CSV pendentes. |
| **M10 · Nutrição** | Parcial, utilizável | Referências, macros, micronutrientes, alergênicos, rótulos, fichas e selos. Metas por cliente pendentes. |
| **M11 · IA assistiva** | Parcial | OpenRouter, fallback, importação com revisão humana, assistente por Telegram (leitura e ações confirmadas) e créditos mensais por plano. Sugestões e resumo semanal pendentes. |
| **M12 · Fiscal** | Planejado | Emissão NFC-e/NFS-e e limite do MEI não implementados. |

Legenda: ✅ implementado · 👁️ somente leitura · ⬜ sem acesso.

---

## 5. Módulos e funcionalidades

### M0 · Conta, negócio, equipe e assinatura

**Requisitos:** RF-001 a RF-011 · **Entradas:** `/cadastro`, `/login`, `/onboarding`, `/configuracoes`, `/equipe`, `/assinatura`, `/admin`, `/admin/negocios/[id]`, `/admin/planos`.

#### O que existe

- **Cadastro self-service (RF-001):** nome, e-mail e senha; verificação de e-mail com reenvio; criação do tenant, configuração financeira e assinatura de trial.
- **Login e sessão (RF-002):** login, logout, recuperação de senha, redefinição, troca de senha, renovação de sessão no `401` e verificação de e-mail.
- **Onboarding (RF-003):** fluxo guiado em dois passos com nome do negócio, slug, tipo de operação, endereço público e checklist de ativação em **Hoje**. O checklist acompanha insumo, produto, cardápio e primeiro pedido.
- **Módulos (RF-004):** ativação por tipo de operação e ajuste manual em Configurações. O CORE é sempre ativo; `NUTRICAO`, `ENTREGAS`, `ASSINATURAS`, `ESTOQUE` e `FINANCEIRO` são opcionais.
- **Configurações do negócio (RF-005):** nome, slug, tipo de operação, CPF/CNPJ, descrição, e-mail, telefone e WhatsApp (E.164), cor primária, logo, termos e políticas comerciais, chave Pix, nome/cidade do recebedor, sinal padrão, horário de corte, antecedência mínima, retirada, entrega, taxa fixa e pedido mínimo.
- **Marca por tenant:** logo normalizado no S3 (ou fallback local), cor com contraste AA, CSS público da marca e tema na vitrine.
- **Equipe e convites (RF-008):** link de uso único válido por 7 dias; aceite por login ou cadastro com o e-mail convidado; papéis; alteração de papel; remoção; proteção do último Dono; auditoria. Convites pendentes contam no limite do plano.
- **Assinatura do Pratio (RF-006/007):** trial de 14 dias com recursos Pro; planos Grátis, Essencial e Pro; contratação, troca e cancelamento; uso do plano com avisos (inclui créditos do assistente); webhook Asaas idempotente; carência e suspensão de inadimplência.
- **Backoffice da plataforma (RF-010):** lista de negócios com filtros e cursor; **detalhe** em `/admin/negocios/[id]` (identidade, assinatura, uso, módulos vs plano, saúde, créditos do assistente com concessão de extras, timeline de auditoria e ações de assinatura: Pro/trial/overrides e “Aplicar módulos do plano”); catálogo editável em `/admin/planos`; métricas de produto; convite do piloto; Pix manual; sessão de suporte somente leitura auditada (“Abrir painel”); reprocessamento de webhooks. Impersonação plena permanece fora do escopo atual.
- **Autocomplete de referências (RF-011):** busca por nome em campos que referenciam outros cadastros.

#### Planos e limites

| Plano | Preço | Pedidos/mês | Produtos | Membros | Créditos do assistente/mês | Módulos incluídos |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Grátis | R$ 0 | 30 | 15 | 1 | 50 | — |
| Essencial | R$ 39,90 | 300 | ilimitado | 1 | 300 | Entregas, Financeiro |
| Pro | R$ 99,00 | ilimitado | ilimitado | 5 | 1.500 | Nutrição, Entregas, Assinaturas, Estoque, Financeiro |

- Trial de 14 dias com recursos Pro.
- Limites verificados transacionalmente em pedidos, produtos e membros; aviso em 80% e bloqueio ao atingir.
- Créditos do assistente: 1 por mensagem de entrada, 5 por foto de nota; extras concedidos pelo backoffice valem só no mês civil do tenant (ADR 0085).
- Após inadimplência, há carência antes de suspender apenas novas criações; os dados permanecem.
- O plano Pro ainda não é comercializado até os módulos de Fase 2 estarem completos.
- No admin, o superAdmin pode colocar o tenant em Pro e editar overrides de limites; o self-service do tenant continua só Essencial (ADR 0086).

#### Rotas principais

`/cadastro`, `/login`, `/esqueci-senha`, `/redefinir-senha`, `/verificar-email`, `/onboarding`, `/configuracoes`, `/equipe`, `/assinatura`, `/admin`, `/admin/negocios/[id]`, `/admin/planos`.

#### APIs principais

`/api/auth/*`, `/api/v1/negocio`, `/api/v1/negocio/config-financeira`, `/api/v1/negocio/modulos`, `/api/v1/negocio/onboarding`, `/api/v1/negocio/slug-disponivel`, `/api/v1/equipe`, `/api/v1/equipe/convites`, `/api/v1/equipe/:id`, `/api/auth/convites/:token`, `/api/v1/assinatura`, `/api/v1/assinatura/trocar-plano`, `/api/v1/assinatura/cancelar`, `/api/v1/plataforma/negocios`, `/api/v1/plataforma/negocios/:id`, `/api/v1/plataforma/negocios/:id/assinatura`, `/api/v1/plataforma/negocios/:id/creditos`, `/api/v1/plataforma/negocios/:id/creditos-assistente`, `/api/v1/plataforma/planos`, `/api/v1/plataforma/*`, `/api/webhooks/pagamentos`.

#### Pendências conhecidas

- RF-003 é parcial (onboarding não cobre todos os passos do requisito original).
- RF-007 tem limites transacionais, mas cobertura de plano incompleta.
- RF-009 (exportação ampla dos dados e exclusão de conta) pendente.
- Cobrança Asaas depende de homologação externa com credenciais sandbox e URL pública de webhook.
- Impersonação auditada plena do RF-010 original ainda não existe (suporte temporário de leitura cobre o fluxo atual).

---

### M1 · Insumos

**Requisitos:** RF-101 a RF-110, D12 · **Entradas:** **Insumos**, **Novo insumo**, **Preço rápido**, detalhe do insumo e **Importação**.

#### O que existe

- **CRUD de insumo (RF-101):** unidade base `G`, `ML` ou `UN`; embalagem com quantidade e preço; custo por unidade base calculado; desativação como soft delete com confirmação.
- **Tipo de insumo (RF-102):** ingrediente, embalagem ou outro. Embalagens entram no custo do produto e ficam fora da nutrição e do rótulo.
- **Fatores (RF-103):** fator de correção (mínimo 1) e fator de cocção.
- **Categorias (RF-104):** categorias de insumo, com criação inline no formulário.
- **Referência nutricional (RF-105):** busca em base versionada, vínculo ao insumo, macros por 100 g/ml e micronutrientes; valores ausentes permanecem desconhecidos; override por tenant.
- **Histórico de preço (RF-106):** gráfico e tabela de custo unitário, preço da embalagem, quantidade, data e origem; alerta de alta acima de 10% entre custos comparáveis; impacto em produtos que perderam margem.
- **Importação CSV (RF-107):** modelo para download, até 500 linhas, prévia, correção de inválidos, ações `criar`, `atualizar` e `ignorar`; gravação integral com origem de importação.
- **Importação por foto do rótulo (RF-108):** cadastro pelo nome e preenchimento de nutrientes via OCR, com revisão.
- **Fornecedores (RF-109):** cadastro, edição, desativação confirmada, filtro na URL, lista paginada por cursor e vínculo ao insumo (fornecedor padrão).
- **Preço rápido (RF-110):** edição em lote de até 200 itens, tudo ou nada, gravando apenas o que mudou e recalculando fichas afetadas.
- **Medidas caseiras (D12):** equivalência de xícara e colher na unidade base; o editor de receitas oferece as medidas e grava a quantidade convertida.

#### Regras

- `custoPorUnidadeBase = preço da embalagem / quantidade da embalagem`.
- Conversões automáticas: `KG → G` e `L → ML`. Massa, volume e unidade não se convertem sem equivalência cadastrada.
- Alterar preço grava `InsumoPrecoHistorico` e dispara recálculo em cascata de receitas e produtos.
- O preço praticado do produto não muda automaticamente; a aplicação do preço sugerido é explícita.

#### APIs principais

`/api/v1/insumos`, `/api/v1/insumos/:id`, `/api/v1/insumos/precos`, `/api/v1/insumos/importacao`, `/api/v1/insumos/importacao/rotulo`, `/api/v1/insumos/:id/historico-preco`, `/api/v1/insumos/:id/nutricao`, `/api/v1/insumos/:id/medidas`, `/api/v1/insumos/:id/alergenicos`, `/api/v1/insumos/referencias`, `/api/v1/categorias`, `/api/v1/fornecedores`, `/api/v1/ia/ocr-rotulo`, `/api/v1/ia/importar-insumos`.

#### Pendências conhecidas

- Cobertura e licença de uma base nutricional abrangente seguem limitadas; o catálogo usa dados versionados e fontes sintéticas para testes.
- A importação por foto depende de chave de visão configurada e de revisão humana.

---

### M2 · Receitas e produtos

**Requisitos:** RF-201 a RF-214 · **Entradas:** **Receitas**, **Produtos** e **Configurações → Preços e margem**.

#### O que existe

- **Receitas (RF-201):** painel com abas numeradas (identificação → itens → nutrição → custo → preparo), rendimento (quantidade e unidade), perda %, tempo de preparo, modo de preparo e validade; exclusão com confirmação; lista com cursor de 15. É o módulo de referência do backoffice (ADR 0050).
- **Sub-receitas (RF-202):** uma receita usada como item de outra, um nível, com rejeição de ciclos e limite por plano.
- **Produtos (RF-203):** nome, tipo, categoria, foto, descrição e composição com insumos, embalagens e receitas; unidade compatível com a origem.
- **Custo automático (RF-204):** ingredientes, embalagem, mão de obra e custos indiretos.
- **Calculadora de preço (RF-205):** preço sugerido por margem alvo, taxas e impostos; simulação; margem real e lucro unitário do preço praticado; arredondamento configurável.
- **Configuração financeira (RF-206):** margem padrão, taxa Pix, taxa cartão, imposto, custo/hora de mão de obra, volume mensal estimado, arredondamento e limite de desconto.
- **Custos indiretos (RF-207):** despesas mensais ativas rateadas pelo volume mensal estimado; alteração recalcula custo e preço sugerido dos produtos ativos.
- **Duplicação (RF-208):** duplicar produto e receita.
- **Nutrição (RF-209):** calorias, proteínas, carboidratos, gorduras, fibras e sódio por porção e por 100 g/ml, com estados `COMPLETO`, `INCOMPLETO` e `DESATUALIZADO`.
- **Ficha técnica em PDF (RF-210):** ingredientes, modo de preparo, custo e macros.
- **Etiquetas (RF-211):** etiqueta térmica e colorida de 80 mm, com logo e cor do negócio; downloads individuais, quantidade de cópias e etiquetas em lote por cardápio; ficha da semana.
- **Alergênicos (RF-212):** derivação dos insumos, estados `CONTEM`, `PODE_CONTER`, `DESCONHECIDO` e `NAO_CONTEM`, revisão manual auditável e invalidação pendente.
- **Variações e adicionais (RF-213):** planejado.
- **Cascata (RF-214):** recálculo transacional e aviso seletivo dos produtos afetados quando o preço de um insumo muda.
- **Selos comerciais:** selos nutricionais e comerciais na vitrine, com gate público.

#### Regras de custo e preço

```text
custoIngredientes = Σ itens INGREDIENTE + receitas
custoEmbalagem    = Σ itens EMBALAGEM
custoMaoDeObra    = (tempoPreparoMin / 60) × custoHoraMaoDeObra
custoIndireto     = Σ custos indiretos ativos / volume mensal estimado
custoTotal        = ingredientes + embalagem + mão de obra + indiretos

somaPercentuais = margemAlvo% + taxaPagamento% + imposto%   (< 100)
precoSugerido   = arredondar(custoTotal / (1 − somaPercentuais/100))
margemReal%     = (preco × (1 − (taxa + imposto)/100) − custoTotal) / preco × 100
lucroUnitario   = preco × (1 − (taxa + imposto)/100) − custoTotal
```

- A UI mostra sempre custo, preço praticado, margem real e lucro por unidade.
- Margem negativa alerta em vermelho; abaixo de 50% da margem alvo, em âmbar.
- "Aplicar preço sugerido" é ação explícita; preço manual não é sobrescrito.
- Embalagens (`tipo = EMBALAGEM`) entram no custo e ficam fora da nutrição e do rótulo.

#### APIs principais

`/api/v1/receitas`, `/api/v1/receitas/:id`, `/api/v1/receitas/:id/duplicar`, `/api/v1/receitas/:id/calculo`, `/api/v1/receitas/:id/nutricao`, `/api/v1/produtos`, `/api/v1/produtos/:id`, `/api/v1/produtos/:id/duplicar`, `/api/v1/produtos/:id/recalcular`, `/api/v1/produtos/:id/nutricao`, `/api/v1/produtos/:id/alergenicos`, `/api/v1/produtos/:id/ficha-pdf`, `/api/v1/produtos/:id/etiqueta-pdf`, `/api/v1/produtos/:id/rotulagem`, `/api/v1/produtos/simular-preco`, `/api/v1/custos-indiretos`, `/api/v1/nutricao/previa`, `/api/v1/nutricao/ficha-semana-pdf`.

#### Pendências conhecidas

- RF-213 (variações P/M/G e adicionais) pendente.
- Conteúdo nutricional depende de dados completos e de revisão humana/legal do rótulo.

---

### M3 · Cardápio e vitrine

**Requisitos:** RF-301 a RF-311 · **Entradas:** **Cardápios**, `/{slug}`, `/{slug}/checkout` e link de acompanhamento.

#### O que existe

- **Cardápios (RF-301):** tipo `DIA`, `SEMANA` ou `ENCOMENDA`; período, itens, preço específico, limite por item e por dia, horário de corte, mensagem e antecedência.
- **Publicação (RF-302):** publicar e despublicar; link público `/{slug}`; QR code do cardápio; compartilhamento no WhatsApp.
- **Vitrine pública (RF-303):** lista de produtos, carrinho e checkout sem login com nome, telefone, retirada ou entrega e data.
- **Capacidade (RF-304):** item esgotado e limite diário respeitados no checkout; validação no servidor.
- **Pagamento manual (RF-305):** chave Pix exibida e confirmação pelo produtor.
- **Pix estático (RF-311):** BR Code com valor exato do pedido, CRC-16, txid `PED` + número, chave validada (CPF, CNPJ, e-mail, telefone ou aleatória), recebedor configurável, QR e "Copiar código Pix"; não confirma pagamento automaticamente.
- **Acompanhamento (RF-307):** link com token aleatório para o cliente ver status e dados do pedido.
- **Cópia de cardápio (RF-310):** copiar o cardápio anterior em um clique, revisando datas, produtos, preços e disponibilidade.
- **Sinal e saldo (RF-413):** percentual padrão do negócio, ajuste por cardápio de encomenda, snapshot no pedido e cobrança por etapa.

#### Regras

- O tenant é resolvido pelo `slug`; endpoints públicos só leem cardápio publicado e criam pedido.
- O checkout valida disponibilidade, capacidade, corte, antecedência, pedido mínimo, retirada/entrega e regras comerciais.
- O checkout nunca devolve dados de cadastro existente nem sobrescreve o cliente; o vínculo por telefone é interno.
- A chave de idempotência do checkout deve ser preservada em reenvios.
- Preços e custos são gravados no pedido; alterações posteriores no produto não reescrevem o histórico.

#### APIs principais

`/api/v1/cardapios`, `/api/v1/cardapios/:id`, `/api/v1/cardapios/:id/publicar`, `/api/v1/cardapios/:id/despublicar`, `/api/v1/cardapios/:id/copiar`, `/api/v1/cardapios/:id/qrcode`, `/api/v1/cardapios/:id/etiquetas`, `/api/v1/cardapios/:id/etiquetas-pdf`, `/api/v1/cardapios/:id/ficha-semana-pdf`, `/api/public/:slug`, `/api/public/:slug/disponibilidade`, `/api/public/:slug/pedidos`, `/api/public/pedidos/:token`.

#### Pendências conhecidas

- Pix dinâmico com confirmação automática, cupons e domínio próprio seguem o roadmap.

---

### M4 · Pedidos

**Requisitos:** RF-401 a RF-414 · **Entradas:** **Pedidos**, **Novo pedido**, detalhe, edição e **Recorrências**.

#### O que existe

- **Pedido manual (RF-401):** cliente, produtos, quantidades, data, retirada/entrega, desconto e observações; autocomplete de cliente e produto.
- **Lista e kanban (RF-402):** lista paginada por cursor (15) com filtros; kanban por status com período de 7 dias e até 100 cards; abas no celular; visual Astryx (ADR 0053).
- **Máquina de estados (RF-403):** `PENDENTE → CONFIRMADO → EM_PRODUCAO → PRONTO → SAIU_PARA_ENTREGA → ENTREGUE`, com `CANCELADO`; timeline de eventos com quem e quando; retrocessos conforme estado, tipo de entrega e papel.
- **Pagamentos (RF-404):** registrar, confirmar, pagamento parcial, métodos Pix, dinheiro, cartão, transferência e outro; estorno; estado financeiro independente do operacional.
- **Recibo (RF-405):** PDF compartilhável.
- **WhatsApp assistido (RF-406):** mensagem pronta por evento e botão `wa.me`; o envio depende da ação do operador.
- **Cancelamento (RF-408):** motivo obrigatório nos estados permitidos; reversão de estoque quando o módulo está ativo.
- **Edição (RF-409):** antes de entrar em produção, com recálculo de totais.
- **Desconto (RF-410):** valor ou percentual, com motivo, auditoria e limite configurável.
- **Recorrência (RF-411):** assinaturas de cliente com frequência semanal, quinzenal ou mensal; geração diária idempotente de pedidos pendentes com preço vigente; pausar, retomar, pular próxima data, encerrar e consultar avisos de indisponibilidade.
- **Repetir/duplicar (RF-412):** repetir o último pedido com preço vigente e data sugerida; duplicar pedido.
- **Sinal e saldo (RF-413):** pedido de encomenda nasce pendente com sinal congelado; pagamentos abatem primeiro o sinal; Pix cobra a etapa em aberto; estornos recompõem o valor devido.
- **Aviso de novo pedido (RF-414):** e-mail para Dono/Gerente, contador no painel e atualização periódica.

#### Regras

```text
subtotal = Σ (quantidade × preço unitário)
total    = subtotal − desconto + taxa de entrega
```

- `PedidoItem` guarda `nomeSnapshot`, `precoUnitarioCentavos` e `custoUnitarioCentavos`.
- `Pedido.custoTotalCentavos = Σ (quantidade × custo unitário)`.
- Margem do pedido desconta taxa de entrega, taxas de pagamento e custo.
- O estado operacional e o financeiro são independentes.
- Ao marcar **Pronto**, o estoque de produtos prontos é baixado; cancelar ou voltar para **Em produção** devolve o saldo.

#### APIs principais

`/api/v1/pedidos`, `/api/v1/pedidos/:id`, `/api/v1/pedidos/:id/status`, `/api/v1/pedidos/:id/cancelar`, `/api/v1/pedidos/:id/duplicar`, `/api/v1/pedidos/:id/desconto`, `/api/v1/pedidos/:id/pagamentos`, `/api/v1/pedidos/:id/pagamentos/:pagamentoId/estornar`, `/api/v1/pedidos/:id/recibo`, `/api/v1/pedidos/:id/mensagem`, `/api/v1/pedidos/:id/notificacoes`, `/api/v1/clientes/:id/ultimo-pedido`, `/api/v1/recorrencias`, `/api/cron/recorrencias`.

#### Pendências conhecidas

- RF-414 e a homologação ponta a ponta do fluxo recente precisam ser concluídos.
- Envio automático de WhatsApp via API segue planejado.
- A recorrência gera pedidos pendentes; a cobrança segue o fluxo normal do pedido.

---

### M5 · Produção e compras

**Requisitos:** RF-501 a RF-508 · **Entradas:** **Hoje**, **Produção**, detalhe da lista de compras.

#### O que existe

- **Hoje (RF-501):** pedidos do dia por status, o que produzir, o que comprar, pedidos que exigem ação, entregas/retiradas e indicadores de pagamento; projeção por papel (Cozinha sem valores, Entregador só entregas, Atendente sem produção).
- **Produção por data (RF-502):** total por produto somando pedidos confirmados, com opção de incluir pendentes; período máximo de 31 dias.
- **Explosão de insumos (RF-503):** necessidade total por insumo a partir dos pedidos, percorrendo receitas e sub-receitas; custo visível apenas para Dono/Gerente.
- **Lista de compras (RF-504):** snapshot versionado por período e critério de pendentes; quantidades consolidadas e arredondadas para embalagens inteiras; status derivado; marcação de comprado; nova versão explícita; agrupamento por categoria ou pelo fornecedor congelado da versão (#199).
- **Ordem de produção (RF-505/803):** uma ordem por dia, ficha técnica congelada no momento da geração, registro da quantidade produzida, conclusão com baixa atômica de insumos e histórico.
- **Compartilhar lista (RF-508):** texto (copiar/WhatsApp assistido) e PDF; o agrupamento da tela (categoria ou fornecedor) segue na exportação; Cozinha não vê custo no JSON, texto ou PDF.
- **Abatimento de estoque (RF-504/801):** com Estoque ativo, a lista desconta o saldo antes de arredondar; o saldo fica congelado na versão.
- **Monitor e pesquisa de preços de mercado:** `/compras` compara o catálogo público de Salto com os insumos; a CLI `coleta:mercados` / `analisar:mercados` coleta e analisa listas de alimentos. Guia: [`busca-e-analise-de-mercados.md`](busca-e-analise-de-mercados.md).

#### Regras

- A lista é um retrato do momento da geração; alterações posteriores nos pedidos exigem **Gerar nova lista**.
- A explosão considera rendimento, perdas, fatores de correção/cocção e sub-receitas.
- A baixa da ordem usa a ficha congelada e a quantidade produzida na conclusão.
- Se faltar saldo, a conclusão é bloqueada e o usuário deve registrar entrada.

#### APIs principais

`/api/v1/producao`, `/api/v1/producao/necessidades`, `/api/v1/producao/ordens`, `/api/v1/producao/ordens/:id/itens`, `/api/v1/listas-compras`, `/api/v1/listas-compras/:id`, `/api/v1/listas-compras/:id/texto`, `/api/v1/listas-compras/:id/pdf`, `/api/v1/compras/configuracao`, `/api/v1/compras/pesquisa`.

#### Pendências conhecidas

- Previsão de produção com base no histórico (RF-507) e etiquetas por pedido (RF-506) pendentes.

---

### M6 · Entregas

**Requisitos:** RF-601 a RF-606 · **Entradas:** **Configurações**, **Entregas** e detalhe do pedido.

#### O que existe

- **Taxa fixa (RF-601):** configurável no negócio; exibida antes da confirmação e registrada como snapshot no pedido.
- **Agenda de entregas (RF-603):** filtro por dia, agrupamento por janela e bairro, endereço e situação; ações de saída e conclusão conforme papel.
- **Status de entrega (RF-604 parcial):** `AGUARDANDO`, `EM_ROTA`, `ENTREGUE` e `FALHOU`; papel Entregador vê apenas entregas elegíveis.
- **Integração com pedidos:** a etapa **Saiu para entrega** e a conclusão refletem no status do pedido.

#### Pendências conhecidas

- Zonas de entrega por bairro com taxa, pedido mínimo e prazo (RF-602) pendentes.
- Atribuição de entregador, rota simples (RF-605) e comprovante de entrega (RF-606) pendentes.

#### APIs principais

`/api/v1/entregas`, `/api/v1/entregas/:id`.

---

### M7 · Clientes

**Requisitos:** RF-701 a RF-706 · **Entradas:** **Clientes**, **Novo cliente** e detalhe do cliente.

#### O que existe

- **CRUD de clientes (RF-701):** nome, telefone normalizado (E.164), e-mail, documento, endereços e observações; busca por nome/telefone; lista paginada por cursor.
- **Endereços:** múltiplos endereços por cliente, com endereço padrão único.
- **Histórico e total gasto (RF-702):** pedidos do cliente e total gasto, excluindo cancelados.
- **Consentimento LGPD (RF-703):** consentimento com versão e auditoria, opt-in de marketing separado (falso por padrão), revogação e tratamento de cliente legado.
- **Anonimização:** Dono ou Gerente pode anonimizar o cliente após finalizar/cancelar pedidos em aberto; o histórico financeiro permanece.
- **Integração com checkout:** telefone existente pode associar o pedido ao cliente, sem expor ou sobrescrever o cadastro.

#### Pendências conhecidas

- Segmentação (RF-704), perfil nutricional do cliente (RF-705) e reativação em lote (RF-706) pendentes.

#### APIs principais

`/api/v1/clientes`, `/api/v1/clientes/:id`, `/api/v1/clientes/:id/pedidos`, `/api/v1/clientes/:id/ultimo-pedido`.

---

### M8 · Estoque e compras registradas

**Requisitos:** RF-801 a RF-806 · **Entradas:** **Estoque** (abas), **Produção** e **Configurações**.

#### O que existe

- **Ativação:** o Dono liga o módulo `ESTOQUE` em Configurações; a navegação e as APIs passam a permitir o acesso.
- **Saldo de insumos (RF-801):** saldo, mínimo, alerta de reposição, busca e filtro; lista de saldos com cursor de 15.
- **Movimentações (RF-802):** `ENTRADA`, `SAIDA`, `AJUSTE`, `PERDA` e `PRODUCAO`, com saldo anterior e atual, motivo e histórico; bloqueio de saldo negativo; confirmação para perdas, saídas e ajustes.
- **Compras registradas (RF-804):** data, fornecedor, observações e até 50 itens; quantidade total em g/ml/un e valor total por linha; entrada em estoque; atualização opcional do custo por item preservando o tamanho da embalagem; proteção contra reenvio.
- **Ordem de produção (RF-803):** baixa automática de insumos ao concluir a produção.
- **Produtos prontos (RF-805):** saldo, mínimo, histórico, entrada pela produção, baixa ao marcar pedido como **Pronto** e devolução ao cancelar ou voltar para **Em produção**.
- **Importação de nota por foto (RF-806):** OCR da nota, revisão humana, cadastro opcional de insumo e registro da compra.
- **Estoque na lista de compras (RF-504/801):** abatimento do saldo e congelamento na versão.

#### Regras

- O saldo é por insumo e por produto, com unidade base.
- Compras confirmadas ficam disponíveis para consulta; um ajuste manual corrige a contagem física, mas não reverte a compra ou o preço registrado.
- A baixa da produção é atômica: se faltar saldo, nada é gravado.
- O histórico usa paginação por cursor de 15.

#### APIs principais

`/api/v1/estoque/insumos`, `/api/v1/estoque/movimentacoes`, `/api/v1/estoque/produtos`, `/api/v1/estoque/produtos/movimentacoes`, `/api/v1/compras`, `/api/v1/compras/por-nota`, `/api/v1/ia/importar-nota`.

#### Pendências conhecidas

- A importação de nota depende de chave de visão configurada e de validação com notas reais.

---

### M9 · Financeiro

**Requisitos:** RF-901 a RF-905 · **Entradas:** **Financeiro** e **Configurações → Preços e margem**.

#### O que existe

- **Painel por período (RF-901):** consulta por data de entrega; indicadores de faturamento, número de pedidos, ticket médio, recebido e a receber.
- **Margens (RF-902):** receita líquida de produtos, custo registrado e margem por pedido e por produto, usando o custo snapshot do pedido; descontos e taxas estimadas de pagamento são considerados.
- **Gate de módulo e papel:** exige `FINANCEIRO` ativo e Dono/Gerente.

#### Pendências conhecidas

- Lançamentos avulsos (RF-903), ranking de produtos/clientes (RF-904) e exportação CSV (RF-905) pendentes.

#### APIs principais

`/api/v1/financeiro/resumo`, `/api/v1/financeiro/margens`.

---

### M10 · Nutrição

**Requisitos:** RF-1001 a RF-1005, RF-209, RF-212 · **Módulo opcional `NUTRICAO`**.

#### O que existe

- **Base de referência (RF-105):** fontes versionadas, gate de licença, busca e vínculo ao insumo; dados sintéticos para testes (`SINTETICA`, `SINTETICA_MICROS`).
- **Macros (RF-1001/RF-209):** calorias, proteínas, carboidratos, gorduras, fibras e sódio por porção e por 100 g/ml; cálculo puro com `Decimal`, hash/frescor e estados de cálculo.
- **Micronutrientes (RF-1005):** vitaminas e minerais com metadata em português, grupos, conversões explícitas `MG`, `UG` e `G`, e cobertura desconhecida sinalizada.
- **Cascata nutricional:** recálculo de receita e produto quando insumos mudam; itens mistos g + ml com rendimento; embalagens ignoradas.
- **Alergênicos (RF-212):** derivação, estados, revisão manual e invalidação pendente.
- **Tabela nutricional e rótulos (RF-1002/RF-210/RF-211):** tabela na etiqueta e na vitrine (opcional por produto), ficha técnica, etiquetas térmica/colorida, lote e ficha da semana.
- **Selos (RF-1002):** selos comerciais/nutricionais na vitrine, com gate público.
- **Gate público:** a vitrine só exibe nutrição quando o produto e o módulo permitem.

#### Regras

```text
fator         = quantidade líquida / 100
macrosItem    = macrosPor100 × fator
macrosProduto = Σ macrosItem
porPorção     = macrosProduto
por100gPronto = macrosProduto / pesoFinalG × 100
pesoFinalG    = Σ pesoCozido (ou quantidade líquida quando não há cocção)
```

- Se a base nutricional é `COZIDO` ou `PRONTO`, não aplicar fator de cocção sobre os macros.
- Insumo sem macros deixa o cálculo `INCOMPLETO`; a UI sinaliza o que falta.
- A tabela é estimada; o produtor assume a responsabilidade pelo rótulo.
- Embalagens ficam fora da nutrição e do rótulo.

#### APIs principais

`/api/v1/insumos/referencias`, `/api/v1/insumos/:id/nutricao`, `/api/v1/receitas/:id/nutricao`, `/api/v1/produtos/:id/nutricao`, `/api/v1/produtos/:id/rotulagem`, `/api/v1/produtos/:id/etiqueta-pdf`, `/api/v1/cardapios/:id/etiquetas`, `/api/v1/cardapios/:id/etiquetas-pdf`, `/api/v1/nutricao/previa`, `/api/v1/nutricao/ficha-semana-pdf`.

#### Pendências conhecidas

- Metas por cliente (RF-1003) e sugestão de combinação (RF-1004) pendentes.
- Cobertura nutricional ampla e licença comercial seguem em aberto.

---

### M11 · IA assistiva e assistente por chat

**Requisitos:** RF-1101 a RF-1104, RF-108, RF-806, #130/#137/#178/#179/#180 · **Depende de chave de IA e, no chat, do segredo do assistente + workflow n8n**.

#### O que existe

- **Fundação (painel):** integração com OpenRouter para texto e visão; fallback TokenRouter em `429`; guardrails e avaliação dourada; registro de uso e **teto de custo unificado** (painel + bot) por tenant.
- **Importação assistida de insumos (RF-1101/RF-108):** extração de propostas a partir de texto/planilha, com normalização e revisão.
- **OCR de rótulo (RF-108):** leitura de macros e dados do rótulo para preencher o insumo.
- **Importação de nota (RF-806):** no **painel**, visão LLM no servidor com revisão humana; no **chat**, OCR no **n8n** (OpenRouter por padrão — modelo/URL/credencial trocáveis) e o Pratio só casa os itens JSON (`/compras/leitura`), gera rascunho e prévia `COMPRA_REGISTRAR` (ADR 0083).
- **Assistente por chat (#130):** API server-to-server em `/api/assistente/v1/*` (segredo + vínculo canal→usuário/tenant). O n8n orquestra o Telegram; regras, permissões e tenant ficam no Pratio. Consultas (hoje, pedidos, estoque, produção, margens, alertas, listas) e ações com prévia/confirmação/desfazer (compras, status, pagamento).
- **Vínculo de canal:** código de 6 dígitos em Configurações → Assistente; consumo via `/api/assistente/v1/vinculos`.
- **Auditoria do assistente (#137):** mensagens e chamadas de modelo no Pratio; texto retido por 90 dias; totais e histórico em Configurações → Assistente → Uso.
- **Ações no painel (#179):** histórico das ações do bot; Dono/Gerente veem todas; desfazer com as mesmas regras/prazo do chat.
- **Créditos mensais (#180, ADR 0085):** Grátis 50 · Essencial 300 · Pro 1.500 (`null` = ilimitado). Peso: mensagem = 1, foto de nota = 5. O n8n chama `POST /api/assistente/v1/cota` **antes** do modelo; se `permitido=false`, responde o `texto` sem chamar IA. Confirmar/cancelar/desfazer e resumos/alertas agendados **não** consomem. Extras no mês via backoffice (`POST …/creditos-assistente`) com motivo e auditoria; UI em `/admin/negocios/[id]` e no painel do piloto.
- **Uso no painel do cliente:** Assinatura e Configurações → Assistente mostram saldo de **créditos** (não o custo em R$ da chamada de modelo). Chamadas e tokens continuam visíveis para diagnóstico.
- **Diretriz:** a IA é consultiva; os cálculos oficiais de custo, preço e nutrição permanecem no domínio do Pratio. Nada de escrita de negócio sem confirmação do produtor (exceto leituras e a cota).

#### Pendências conhecidas

- Sugestão de preço/alerta de margem (RF-1102), substituição de insumo (RF-1103) e resumo semanal (RF-1104) pendentes.
- A disponibilidade do OCR/nota depende de provedor/chave de visão e de validação com dados reais.
- Consumos anteriores à ativação do `/cota` no n8n não entram no ledger (sem backfill automático).

#### APIs principais

Painel: `/api/v1/ia/importar-insumos`, `/api/v1/ia/ocr-rotulo`, `/api/v1/ia/importar-nota`, `/api/v1/assistente/cotas`, `/api/v1/assistente/uso`, `/api/v1/assistente/uso/mensagens`, `/api/v1/assistente/acoes`, `/api/v1/assistente/vinculos`, `/api/v1/assistente/codigos`.

Assistente (n8n): `/api/assistente/v1/cota`, `/api/assistente/v1/auditoria`, `/api/assistente/v1/acoes`, `/api/assistente/v1/vinculos`, `/api/assistente/v1/hoje`, `/api/assistente/v1/pedidos`, `/api/assistente/v1/compras/leitura`, e demais consultas de leitura.
---

### M12 · Fiscal

**Requisitos:** RF-1201 e RF-1202 · **Planejado para Fase 3**.

- Emissão de NFC-e/NFS-e via provedor.
- Acompanhamento do limite anual de faturamento do MEI.
- O recibo atual documenta o pedido e o pagamento, mas não tem valor fiscal.

---

## 6. Funcionalidades transversais

### 6.1 Autenticação e sessão

- Cadastro, verificação de e-mail, login, logout, recuperação e troca de senha.
- Sessão com access/refresh token, renovação compartilhada no `401` e seleção de negócio ativo.
- Convites de equipe com token de uso único e expiração de 7 dias.
- Rate limit em login, cadastro, recuperação e checkout.
- `superAdmin` separado para o backoffice.

### 6.2 Multi-tenancy e segurança

- `prismaDoTenant` injeta `tenantId`; o client bruto é restrito por ESLint.
- Guards de página e de API (`exigirContextoDoTenantNaPagina`, `exigirSuperAdminNaPagina`).
- Validação de relações entre tenants ao gravar FKs.
- Vitrine pública resolve tenant por slug; acompanhamento por token.
- CSRF nas mutações; cookies `httpOnly` e `Secure`.
- Teste automatizado de isolamento entre tenants.

### 6.3 Auditoria

`AuditLog` registra ações sensíveis com `tenantId`, usuário, entidade, ação, antes e depois. Exemplos: desconto, cancelamento, alteração de preço, pagamento, convites, suporte, status do piloto, Pix manual, mudanças de assinatura no admin e concessão de créditos extras do assistente.

### 6.4 LGPD e privacidade

- Consentimento versionado no checkout e no cadastro de cliente.
- Opt-in de marketing separado e revogável.
- Páginas públicas `/termos` e `/privacidade`.
- Anonimização auditada de cliente com preservação dos valores financeiros.
- Minimização de dados na vitrine e no link de acompanhamento.
- Exportação ampla e exclusão de conta (RF-009) pendentes.

### 6.5 Notificações

- E-mail transacional para verificação, recuperação e aviso de novo pedido da vitrine.
- Mensagens de WhatsApp assistidas por `wa.me`, com modelos por evento.
- Contador de pedidos não vistos no painel.
- Envio automático via API de WhatsApp segue planejado.

### 6.6 Importações

- CSV de insumos com prévia e confirmação integral.
- Foto de rótulo para cadastro de insumo e nutrientes.
- Foto de nota de compra para registro de compra.
- Importação assistida por IA com revisão humana.

### 6.7 Documentos e etiquetas

- Recibo de pedido em PDF.
- Ficha técnica de produto em PDF.
- Etiqueta térmica e colorida de 80 mm, com marca e quantidade de cópias.
- Etiquetas em lote por cardápio.
- Ficha da semana.
- Lista de compras em texto e PDF.

### 6.8 Jobs e cron

| Job | Rota | Função |
| --- | --- | --- |
| Trial e inadimplência | `GET /api/cron/trial-e-inadimplencia` | Expira trials vencidos e suspende inadimplentes após carência |
| Recorrências | `GET /api/cron/recorrencias` | Gera pedidos pendentes das assinaturas de cliente |

Ambos exigem `Authorization: Bearer $CRON_SECRET` com comparação em tempo constante.

### 6.9 Assinatura SaaS

- Planos Grátis, Essencial e Pro; trial de 14 dias.
- Contratação, troca e cancelamento; uso e limites.
- Asaas via adapter, webhook idempotente e reprocessamento no backoffice.
- Carência e suspensão de inadimplência.
- Preço e gateway definidos na ADR 0034.

### 6.10 Backoffice da plataforma

- Lista de negócios com filtros, cursor e métricas.
- Convite de negócio do piloto em cortesia.
- Alteração de status e registro/consulta de Pix manual.
- Sessão de suporte somente leitura, com motivo e encerramento auditados.
- Consulta e reprocessamento de webhooks.
- Métricas de ativação, retenção, publicação e cobertura de custo.

### 6.11 Observabilidade

- Sentry para erros.
- Logs estruturados.
- `GET /api/health` para saúde da aplicação e do banco.
- Eventos de produto (`EventoProduto`) para funil e métricas.

### 6.12 Seeds e demonstração

- `pnpm db:seed`: planos e tenants de demonstração.
- `pnpm db:seed:geral`: tenant **Cozinha Demo** com catálogo completo, clientes e pedidos.
- `pnpm db:seed:da-gabs`: tenant **Da Gabs** (fit) com catálogo geral + fit, marca e logo.
- Seeds idempotentes, com guarda para banco remoto.

---

## 7. Regras de negócio e cálculos

Todas as fórmulas abaixo vivem em `lib/domain/` e têm testes unitários com casos numéricos fixos.

### 7.1 Conversão de unidades

- Unidade base: `G`, `ML` ou `UN`.
- `KG → G` (× 1000) e `L → ML` (× 1000).
- Conversões entre massa, volume e unidade não existem por padrão; medidas caseiras registram equivalência por insumo.

### 7.2 Custo do insumo

```text
custoPorUnidadeBase = embalagemPrecoCentavos / embalagemQtde
```

### 7.3 Item de receita

```text
qtdeBruta   = quantidadeEhBruta ? quantidade : quantidade × fatorCorrecao
custoItem   = qtdeBruta × custoPorUnidadeBase
qtdeLiquida = quantidadeEhBruta ? quantidade / fatorCorrecao : quantidade
pesoCozido  = qtdeLiquida × fatorCoccao   (quando há fator de cocção)
```

### 7.4 Receita

```text
custoTotal         = Σ custoItem (insumos + sub-receitas)
rendimentoUtil     = rendimentoQtde × (1 − perdaPercent/100)
custoPorRendimento = custoTotal / rendimentoUtil
```

Sub-receita: `custoItem = quantidadeNaUnidadeDoRendimento × custoPorRendimentoDaSubReceita`. Profundidade máxima de 1 nível; ciclos são rejeitados.

### 7.5 Produto

```text
custoIngredientes = Σ itens INGREDIENTE + receitas
custoEmbalagem    = Σ itens EMBALAGEM
custoMaoDeObra    = (tempoPreparoMin / 60) × custoHoraMaoDeObra
custoIndireto     = Σ CustoIndireto.valorMensal / volumeMensalEstimado
custoTotal        = custoIngredientes + custoEmbalagem + custoMaoDeObra + custoIndireto
```

### 7.6 Preço sugerido e margem

```text
somaPercentuais = margemAlvo% + taxaPagamento% + imposto%   (< 100)
precoSugerido   = arredondar(custoTotal / (1 − somaPercentuais/100))
margemReal%     = (preco × (1 − (taxa + imposto)/100) − custoTotal) / preco × 100
lucroUnitario   = preco × (1 − (taxa + imposto)/100) − custoTotal
```

### 7.7 Nutrição

```text
fator         = qtdeLiquida / 100
macrosItem    = macrosPor100 × fator
macrosProduto = Σ macrosItem
porPorção     = macrosProduto
por100gPronto = macrosProduto / pesoFinalG × 100
pesoFinalG    = Σ pesoCozido (ou qtdeLiquida sem cocção)
```

### 7.8 Pedido

```text
subtotal = Σ (quantidade × precoUnitario)
total    = subtotal − desconto + taxaEntrega
```

- `PedidoItem` guarda snapshots de nome, preço e custo.
- `Pedido.custoTotalCentavos = Σ (quantidade × custoUnitario)`.
- Margem do pedido = total − taxa de entrega − taxas de pagamento − custo.

### 7.9 Máquina de estados do pedido

```text
PENDENTE → CONFIRMADO → EM_PRODUCAO → PRONTO → SAIU_PARA_ENTREGA → ENTREGUE
                                 └──────────────────────────────→ ENTREGUE (retirada)
CANCELADO (com motivo, nos estados permitidos)
```

- Transições e retrocessos dependem do estado, do tipo de entrega e do papel.
- Cada transição grava `PedidoEvento` com autor e instante.
- Pagamento não altera o estado operacional.

### 7.10 Produção e lista de compras

- A produção soma pedidos confirmados em diante; pendentes são opcionais e marcados.
- A explosão percorre receitas e sub-receitas, aplica rendimento/perdas/fatores e consolida por insumo.
- A lista arredonda a falta para embalagens inteiras e desconta o saldo de estoque quando ativo.
- O snapshot congela quantidades e saldo na versão gerada.

### 7.11 Limites do plano

- Pedidos do mês civil, produtos ativos e membros ativos + convites pendentes.
- Estado `NORMAL`, `AVISO` (≥ 80%) ou `ATINGIDO` (≥ 100%).
- Verificação transacional no momento da criação; aviso na tela de assinatura.
- Créditos do assistente no mês civil do fuso do tenant: consumo atômico em `/cota`; estados `OK`, `QUASE_NO_LIMITE`, `ESGOTADO`, `ILIMITADO`. Limite efetivo = cota do plano + extras do mês. Overrides de pedidos/produtos/membros no admin: `override ?? plano`.

---

## 8. Modelo de dados

Convenções: models em português e `PascalCase`; tabelas em `snake_case` via `@@map`; PK `cuid()`; dinheiro em centavos; quantidades `Decimal(12,3)`; percentuais `Decimal(5,2)`; datas de calendário `@db.Date`; instantes UTC; todo model de negócio tem `tenantId` e índice iniciado por ele; soft delete por `ativo` onde há histórico.

### 8.1 Plataforma e acesso

| Model | Função |
| --- | --- |
| `Tenant` | Negócio: identidade, slug, tipo, status, marca, contatos, Pix, entrega, corte, sinal |
| `TenantModulo` | Módulos opcionais ativos por tenant |
| `ConfigFinanceira` | Margem, taxas, imposto, mão de obra, volume, arredondamento, limite de desconto |
| `User` | Usuário da plataforma, com `superAdmin` |
| `Membership` | Vínculo usuário–tenant com papel |
| `Convite` | Convite de equipe com token hash e expiração |
| `Sessao` | Sessão com refresh token hash |
| `PlanoSaas` / `AssinaturaSaas` | Planos (incl. `limiteCreditosAssistenteMes`) e assinatura (overrides de limites) |
| `EventoWebhook` | Webhooks de pagamento com idempotência |
| `AuditLog` | Auditoria de ações sensíveis |
| `EventoProduto` | Eventos de funil e métricas |
| `RateLimitJanela` | Janelas de rate limit |
| `VinculoCanal` | Canal (Telegram) ↔ usuário/tenant do assistente |
| `CodigoVinculo` | Código de vínculo de uso único |
| `MensagemAssistente` / `ChamadaModeloAssistente` | Auditoria de mensagens e uso de modelo |
| `AcaoAssistente` | Prévia/confirmação/desfazer de ações do chat |
| `ConsumoCreditoAssistente` | Ledger de créditos consumidos |
| `CreditoExtraAssistente` | Créditos extras concedidos no mês pelo backoffice |
| `RascunhoCompra` | Rascunho de compra por foto/texto (assistente e painel) |

### 8.2 Catálogo e precificação

| Model | Função |
| --- | --- |
| `Categoria` | Categorias de produto/insumo |
| `Fornecedor` | Fornecedores do tenant |
| `Insumo` | Insumo com unidade base, embalagem, fatores e custo |
| `InsumoPrecoHistorico` | Histórico de preço e origem |
| `Receita` / `ReceitaItem` | Ficha técnica e itens (insumo ou sub-receita) |
| `Produto` / `ProdutoItem` | Produto vendável e composição |
| `CustoIndireto` | Despesas mensais rateadas |
| `InsumoNutriente` / `InsumoAlergenico` | Dados nutricionais e alergênicos por insumo |
| `ProdutoAlergenico` | Alergênicos revisados do produto |
| `AlimentoReferencia` / `Nutriente` / `FonteNutricional` | Base nutricional versionada |
| `CalculoNutricional` / `CalculoNutricionalNutriente` | Cálculos e resultados nutricionais com frescor |

### 8.3 Vitrine e pedidos

| Model | Função |
| --- | --- |
| `Cardapio` / `CardapioItem` | Cardápio por dia, semana ou encomenda |
| `Cliente` / `ClienteEndereco` | Clientes, endereços e endereço padrão |
| `ClientePerfilNutricional` | Perfil nutricional (Fase 2/3) |
| `Pedido` / `PedidoItem` | Pedido com snapshots de preço e custo |
| `PedidoEvento` | Timeline de status, pagamento, nota, notificação e edição |
| `Pagamento` | Pagamentos e estornos |
| `ContadorSequencial` | Numeração sequencial de pedidos por tenant |
| `ZonaEntrega` / `Entrega` | Zonas e agenda de entregas |
| `AssinaturaCliente` / `AssinaturaClienteItem` | Recorrências de pedido |
| `ModeloMensagem` / `NotificacaoLog` | Modelos de mensagem e registro de notificações |

### 8.4 Produção, compras e estoque

| Model | Função |
| --- | --- |
| `OrdemProducao` / `OrdemProducaoItem` | Ordem diária com ficha congelada |
| `ListaCompras` / `ListaComprasItem` | Lista versionada e itens |
| `EstoqueInsumo` / `EstoqueProduto` | Saldos e mínimos |
| `MovimentacaoEstoque` | Entradas, saídas, ajustes, perdas e produção |
| `Compra` / `CompraItem` | Compras registradas e itens |
| `LancamentoFinanceiro` | Lançamentos avulsos (previsto) |

---

## 9. API e integrações

### 9.1 Convenções

- Rotas autenticadas em `app/api/v1/<recurso>/route.ts`; vitrine em `app/api/public/[slug]/...`.
- Sessão por cookie; `tenantId` sempre da sessão.
- Validação Zod e erros padronizados em `lib/http`.
- Mutações verificam origem (CSRF).
- Paginação por cursor, com `LIMITE_PADRAO_LISTA = 15` nas listas do backoffice.
- Respostas públicas nunca expõem custo, margem ou dados de outros clientes.

### 9.2 Grupos de endpoints

| Área | Rotas principais |
| --- | --- |
| Autenticação | `/api/auth/cadastro`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/renovar`, `/api/auth/esqueci-senha`, `/api/auth/redefinir-senha`, `/api/auth/trocar-senha`, `/api/auth/verificar-email`, `/api/auth/reenviar-verificacao`, `/api/auth/convites/:token` |
| Negócio | `/api/v1/negocio`, `/api/v1/negocio/config-financeira`, `/api/v1/negocio/modulos`, `/api/v1/negocio/onboarding`, `/api/v1/negocio/slug-disponivel`, `/api/v1/negocio/logo`, `/api/v1/negocio/marca.css` |
| Equipe | `/api/v1/equipe`, `/api/v1/equipe/convites`, `/api/v1/equipe/:id` |
| Assinatura | `/api/v1/assinatura`, `/api/v1/assinatura/trocar-plano`, `/api/v1/assinatura/cancelar` |
| Catálogo | `/api/v1/insumos`, `/api/v1/insumos/precos`, `/api/v1/insumos/importacao`, `/api/v1/insumos/referencias`, `/api/v1/categorias`, `/api/v1/fornecedores`, `/api/v1/receitas`, `/api/v1/produtos`, `/api/v1/custos-indiretos` |
| Cardápios | `/api/v1/cardapios`, `/api/v1/cardapios/:id/publicar`, `/api/v1/cardapios/:id/despublicar`, `/api/v1/cardapios/:id/copiar`, `/api/v1/cardapios/:id/qrcode`, `/api/v1/cardapios/:id/etiquetas`, `/api/v1/cardapios/:id/etiquetas-pdf`, `/api/v1/cardapios/:id/ficha-semana-pdf` |
| Vitrine | `/api/public/:slug`, `/api/public/:slug/disponibilidade`, `/api/public/:slug/pedidos`, `/api/public/pedidos/:token`, `/api/public/:slug/logo`, `/api/public/:slug/marca.css` |
| Pedidos | `/api/v1/pedidos`, `/api/v1/pedidos/:id`, `/api/v1/pedidos/:id/status`, `/api/v1/pedidos/:id/cancelar`, `/api/v1/pedidos/:id/duplicar`, `/api/v1/pedidos/:id/desconto`, `/api/v1/pedidos/:id/pagamentos`, `/api/v1/pedidos/:id/pagamentos/:pagamentoId/estornar`, `/api/v1/pedidos/:id/recibo`, `/api/v1/pedidos/:id/mensagem`, `/api/v1/pedidos/:id/notificacoes`, `/api/v1/recorrencias` |
| Operação | `/api/v1/producao`, `/api/v1/producao/necessidades`, `/api/v1/producao/ordens`, `/api/v1/producao/ordens/:id/itens`, `/api/v1/listas-compras`, `/api/v1/listas-compras/:id`, `/api/v1/listas-compras/:id/texto`, `/api/v1/listas-compras/:id/pdf`, `/api/v1/entregas`, `/api/v1/entregas/:id`, `/api/v1/clientes`, `/api/v1/clientes/:id`, `/api/v1/clientes/:id/pedidos`, `/api/v1/clientes/:id/ultimo-pedido` |
| Estoque | `/api/v1/estoque/insumos`, `/api/v1/estoque/movimentacoes`, `/api/v1/estoque/produtos`, `/api/v1/estoque/produtos/movimentacoes`, `/api/v1/compras`, `/api/v1/compras/por-nota` |
| Financeiro | `/api/v1/financeiro/resumo`, `/api/v1/financeiro/margens` |
| IA (painel) | `/api/v1/ia/importar-insumos`, `/api/v1/ia/ocr-rotulo`, `/api/v1/ia/importar-nota` |
| Assistente (painel) | `/api/v1/assistente/cotas`, `/api/v1/assistente/uso`, `/api/v1/assistente/uso/mensagens`, `/api/v1/assistente/acoes`, `/api/v1/assistente/vinculos`, `/api/v1/assistente/codigos` |
| Assistente (n8n) | `/api/assistente/v1/cota`, `/api/assistente/v1/auditoria`, `/api/assistente/v1/acoes`, `/api/assistente/v1/vinculos`, `/api/assistente/v1/compras/leitura`, `/api/assistente/v1/{hoje,pedidos,estoque,producao,margens,alertas,entregas,listas-compras,…}` |
| Plataforma | `/api/v1/plataforma/negocios`, `/api/v1/plataforma/negocios/:id`, `/api/v1/plataforma/negocios/:id/assinatura`, `/api/v1/plataforma/negocios/:id/creditos`, `/api/v1/plataforma/negocios/:id/creditos-assistente`, `/api/v1/plataforma/planos`, `/api/v1/plataforma/piloto`, `/api/v1/plataforma/piloto/:id`, `/api/v1/plataforma/suporte`, `/api/v1/plataforma/webhooks`, `/api/v1/plataforma/webhooks/:id/reprocessar` |
| Webhooks | `/api/webhooks/pagamentos` |
| Cron | `/api/cron/trial-e-inadimplencia`, `/api/cron/recorrencias`, `/api/cron/auditoria-assistente` |
| Saúde | `/api/health` |

### 9.3 Integrações externas

| Integração | Uso | Configuração |
| --- | --- | --- |
| Asaas | Assinatura SaaS, cobrança e webhook | `ASAAS_API_KEY`, `ASAAS_API_URL`, `ASAAS_WEBHOOK_TOKEN` |
| OpenRouter | IA de texto e visão (painel e modelos do bot) | `OPENROUTER_API_KEY` (e fallback TokenRouter) |
| TokenRouter | Fallback em `429` | `TOKENROUTER_API_KEY` |
| n8n | Orquestração do assistente no Telegram | `PRATIO_ASSISTENTE_SEGREDO` (e URL pública do Pratio) |
| Resend / SMTP | E-mail transacional | `RESEND_API_KEY` ou `SMTP_*` |
| S3 | Logos e arquivos | `S3_*` |
| Sentry | Erros | `SENTRY_*` |
| Neon / PostgreSQL | Banco | `DATABASE_URL`, `DATABASE_URL_UNPOOLED` |

---

## 10. Operação e qualidade

### 10.1 Ambiente local

```bash
pnpm install
cp .env.example .env
docker compose up -d          # Postgres 16 + Mailpit (http://localhost:8025)
pnpm db:migrate
pnpm db:seed                  # planos e tenants de demonstração
pnpm db:seed:geral            # Cozinha Demo
pnpm db:seed:da-gabs          # Da Gabs (fit)
pnpm dev
```

### 10.2 Variáveis obrigatórias

- `DATABASE_URL`
- `JWT_SECRET` (≥ 32 caracteres)
- `JWT_REFRESH_SECRET` (≥ 32 caracteres)
- `APP_URL`
- `CRON_SECRET` (para jobs)

Opcionais: `PAYMENT_GATEWAY`, `ASAAS_*`, `CADASTRO_SOMENTE_CONVITE`, `SMTP_*`, `RESEND_API_KEY`, `S3_*`, `OPENROUTER_API_KEY`, `TOKENROUTER_API_KEY`, `PRATIO_ASSISTENTE_SEGREDO`, `SENTRY_*`, `RATE_LIMIT_MULTIPLICADOR`.

### 10.3 Comandos

```bash
pnpm dev | build | lint | typecheck | test | test:unit | test:isolamento
pnpm test:e2e          # sob demanda
pnpm db:migrate | db:deploy | db:seed | db:seed:geral | db:seed:da-gabs
pnpm coleta:mercados | analisar:mercados | avaliar:mercados | uso:ia
pnpm astryx ...        # componentes, templates e doctor
```

### 10.4 Deploy

- Vercel Hobby + Neon Free no piloto (ADR 0035); uso comercial exige Vercel Pro.
- `main` publica produção; branches e PRs geram preview.
- O build aplica migrations e sobe o Next.js.
- Cron diário: `/api/cron/trial-e-inadimplencia` e `/api/cron/recorrencias` com `CRON_SECRET`.
- Banco remoto: usar `DATABASE_URL_UNPOOLED` para migrations/seed; a URL com `-pooler` não serve.

### 10.5 Qualidade

- CI em PR e push na `main`: lint, typecheck, testes unitários, isolamento de tenant e build.
- E2E sob demanda para fluxos críticos.
- Cálculos puros em `lib/domain/` com testes unitários.
- Testes de integração com Postgres real.
- Teste de isolamento entre tenants bloqueia merge se falhar.
- Astryx Doctor antes de entregar telas novas.

### 10.6 Seeds de demonstração

| Seed | Tenant | Conteúdo |
| --- | --- | --- |
| `pnpm db:seed` | Salgados do Bruno e Cozinha Demo | Planos e catálogo inicial |
| `pnpm db:seed:geral` | Cozinha Demo | 46 insumos, 13 receitas, 9 produtos, 4 compras, 3 clientes e 7 pedidos |
| `pnpm db:seed:da-gabs` | Da Gabs (fit) | Catálogo geral + 21 insumos fit, 9 receitas fit, 9 produtos fit, 5 compras, 6 clientes e 12 pedidos |

Logins de demonstração: `demo@pratio.local` e `dagabs@pratio.local` (senha de desenvolvimento ou `SEED_DEMO_SENHA`).

---

## 11. Limitações e roadmap

### 11.1 Pendências por módulo

| Módulo | Pendência |
| --- | --- |
| M0 | RF-003 completo, RF-007 (cobertura de plano), RF-009 (exportação/exclusão), homologação Asaas |
| M1 | Base nutricional ampla/licença, validação do OCR com dados reais |
| M2 | RF-213 (variações e adicionais), revisão legal do rótulo |
| M3 | Pix dinâmico, cupons, domínio próprio |
| M4 | RF-414 (homologação), WhatsApp automático via API |
| M5 | RF-506 (etiquetas por pedido), RF-507 (previsão) |
| M6 | RF-602 (zonas), RF-605 (rota), RF-606 (comprovante), atribuição de entregador |
| M7 | RF-704 (segmentos), RF-705 (perfil nutricional), RF-706 (reativação) |
| M8 | Validação da importação de nota com chave de visão e notas reais |
| M9 | RF-903 (lançamentos), RF-904 (rankings), RF-905 (CSV) |
| M10 | RF-1003 (metas por cliente), RF-1004 (sugestão de combinação) |
| M11 | RF-1102, RF-1103 e RF-1104; backfill opcional de créditos anteriores ao `/cota` |
| M12 | Emissão fiscal e limite do MEI |

### 11.2 Próximos recortes sugeridos

1. Fechar RF-003, RF-007 e RF-009 e homologar a cobrança Asaas.
2. Concluir a homologação do aviso de novo pedido (RF-414).
3. Decidir o escopo comercial e a fonte de dados nutricionais antes de ampliar M10.
4. Validar a importação de nota (RF-806) com chave de visão e notas reais.
5. Priorizar entregas avançadas, financeiro complementar e fiscal conforme uso do piloto.

### 11.3 Fora do MVP

- Fiscal (NFC-e/NFS-e) e limite do MEI.
- Integrações com marketplaces e delivery.
- App instalável (PWA) com push.
- RLS no Postgres e jobs com `pg-boss`.
- Exportação ampla e exclusão de conta.

---

## 12. Referências

- [Plano do produto e arquitetura](produto-saas.md)
- [Manual operacional dos módulos](manual-de-modulos.md)
- [Rastreabilidade RF → arquivos → testes](rastreabilidade.md)
- [Decisões de arquitetura (ADRs)](decisoes/README.md)
- [Padrão de CRUD do backoffice](padroes/backoffice-crud.md)
- [Busca e análise de preços de mercado](busca-e-analise-de-mercados.md)
- [Revisão de estoque e compras](revisao-estoque-e-compras.md)
- [Revisão M0–M7](revisao-m0-m7.md)
- [Instruções para agentes](../AGENTS.md)
- [README do repositório](../README.md)
