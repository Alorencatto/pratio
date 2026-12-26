# Pratio — SaaS para Produtores Independentes de Alimentos (Documento de Produto e Arquitetura)

> **Nome do produto:** **Pratio** (de "prato", com terminação moderna). Marca própria, sem relação com a família "Núcleo". Pendente: busca no INPI e registro de domínio (ver D2).
> **Origem:** conceito derivado do Núcleo Refeições (repo `smart-meals`), aproveitando a frente de "refeições personalizadas" e deixando de fora a frente corporativa.
> **Destino:** **repositório novo e independente.** Este arquivo foi criado na raiz do repo `smart-meals` apenas para ser levado ao novo repositório e serve como **fonte única de especificação** para o agente que iniciar e desenvolver o projeto. Ele é autocontido: o agente **não precisa** de acesso ao `smart-meals` para executar nada aqui. A seção 15 cita arquivos do repo de origem apenas como referência opcional de ideias.
> **Design system:** **Astryx** (`@astryxdesign/core`), definido na [seção 21](#21-design-system-astryx). Substitui shadcn/ui, Radix, Sonner e o tema do Núcleo. Onde este documento (ou o Núcleo de origem) divergir da seção 21 sobre UI, **vale a seção 21**.
> **Idioma:** português do Brasil (UI, docs, nomes de domínio). **Não** reintroduzir "Smart Meals" em nenhum texto visível.
> **Status:** especificação inicial para construção. Itens marcados como **hipótese** precisam de validação com produtores reais (Fase 0).

> ### Ordem de leitura para o agente
>
> 1. **[Seção 22](#22-guia-de-execução-para-o-agente)** — como começar o repositório, regras de trabalho, ordem de implementação e definição de pronto.
> 2. **[Seção 21](#21-design-system-astryx)** — design system obrigatório para toda UI.
> 3. **Seções 5, 9, 10 e 11** — funcionalidades, modelo de dados, regras de negócio e API (o "o quê" de cada requisito).
> 4. **Seções 7 e 8** — arquitetura e multi-tenancy.
> 5. Demais seções conforme necessidade.
>
> Cada requisito tem ID (`RF-xxx`). Todo trabalho deve referenciar o ID que implementa.

---

Para instruções de uso e situação das entregas por módulo, consulte o [Manual dos módulos](manual-de-modulos.md). A [revisão M0–M7](revisao-m0-m7.md) registra a cobertura e as pendências.

## Sumário

1. [Visão e posicionamento](#1-visão-e-posicionamento)
2. [Público-alvo e personas](#2-público-alvo-e-personas)
3. [Princípios e decisões de produto](#3-princípios-e-decisões-de-produto)
4. [Tipos de operação e módulos](#4-tipos-de-operação-e-módulos)
5. [Funcionalidades (requisitos funcionais)](#5-funcionalidades-requisitos-funcionais)
6. [Requisitos não funcionais](#6-requisitos-não-funcionais)
7. [Arquitetura](#7-arquitetura)
8. [Multi-tenancy e segurança](#8-multi-tenancy-e-segurança)
9. [Modelo de dados](#9-modelo-de-dados)
10. [Regras de negócio e cálculos](#10-regras-de-negócio-e-cálculos)
11. [API](#11-api)
12. [UX e telas](#12-ux-e-telas)
13. [Planos e cobrança do SaaS](#13-planos-e-cobrança-do-saas)
14. [Roadmap por fases](#14-roadmap-por-fases)
15. [Reaproveitamento do Núcleo Refeições](#15-reaproveitamento-do-núcleo-refeições)
16. [Compliance e LGPD](#16-compliance-e-lgpd)
17. [Métricas de sucesso](#17-métricas-de-sucesso)
18. [Riscos](#18-riscos)
19. [Decisões em aberto](#19-decisões-em-aberto)
20. [Glossário](#20-glossário)
21. [Design System (Astryx)](#21-design-system-astryx)
22. [Guia de execução para o agente](#22-guia-de-execução-para-o-agente)

---

## 1. Visão e posicionamento

### 1.1 Problema

Produtores independentes de alimentos (marmitas fit, marmitas tradicionais, doces, salgados, bolos) trabalham com cozinha própria ou doméstica e vendem por encomenda, em geral pelo WhatsApp. O dia a dia é gerido com caderno, planilha e memória, o que causa:

- **Preço no chute:** não sabem o custo real por unidade, esquecem embalagem, gás, mão de obra e taxas, e vendem com margem baixa ou negativa.
- **Pedidos espalhados:** conversas de WhatsApp sem controle de status, pagamento ou entrega.
- **Compras ineficientes:** não sabem quanto comprar para a produção da semana; sobra ou falta insumo.
- **Produção desorganizada:** não existe visão consolidada do que produzir hoje.
- **Pouca visibilidade financeira:** não sabem faturamento, margem por produto nem clientes recorrentes.
- **Para marmita fit:** cálculo manual de macros e etiquetas nutricionais.

### 1.2 Proposta de valor

> Do preço certo ao pedido entregue, em um app simples que cabe no celular de quem cozinha.

1. **Precificação confiável:** custo automático a partir de insumos e ficha técnica; preço sugerido considerando margem, taxas e impostos.
2. **Vitrine e pedidos:** link público do cardápio do dia ou da semana, pedido sem login, controle de status e pagamento.
3. **Produção e compras:** o que produzir hoje e a lista de compras gerada a partir dos pedidos.
4. **Entrega organizada:** agenda do dia por janela e bairro.
5. **Visão financeira leve:** faturamento, margem e recorrência.
6. **Nutrição opcional:** macros e etiqueta para quem trabalha com marmita fit.

### 1.3 Posicionamento

- Produto **B2B2C leve**, vendido a pessoas físicas e MEIs, com onboarding em minutos e sem implantação.
- **Mobile first.** O produtor opera o app entre uma tarefa e outra na cozinha.
- Não é ERP. Não substitui contabilidade nem emissão fiscal no MVP.
- Não é marketplace. O produtor é dono da relação com o cliente final.

### 1.4 O que fica de fora (explícito)

Contratos, filiais, verbas, solicitações de compra e de armazém, integração com ERP (Protheus), ordens de produção corporativas com aprovação, medição, data warehouse, RH e dashboards corporativos do Núcleo Refeições. Nada disso entra neste produto.

---

## 2. Público-alvo e personas

| Persona | Perfil | Dor principal | Módulos-chave |
| --- | --- | --- | --- |
| **Marmiteira fit** | Vende marmitas para academia e dieta, de 20 a 200 por semana, geralmente com planos semanais | Macros, etiqueta, recorrência, pedido semanal | Produtos, Nutrição, Assinaturas, Produção |
| **Marmiteira tradicional** | Vende almoço por dia ou semana para vizinhança e empresas pequenas | Cardápio do dia, entrega, controle de quem pagou | Cardápio, Pedidos, Entregas |
| **Doceira / confeiteira** | Vende por encomenda e por unidade (brigadeiro, bolo, caixas) | Custo por unidade, embalagem, prazo e capacidade de encomenda | Receitas, Produtos, Capacidade, Pedidos |
| **Produtor misto** | Combina marmita e doces | Tudo anterior | Todos |

**Usuários de um tenant:** dono (principal), eventualmente ajudante de cozinha, atendente e entregador (fase 2).
**Cliente final** (não é usuário do SaaS): acessa a vitrine pública e acompanha o pedido por link.

---

## 3. Princípios e decisões de produto

1. **Simplicidade antes de completude.** Cada tela extra é custo de suporte. KISS e YAGNI valem como no Núcleo.
2. **Mobile first e rápido.** A tela "Hoje" é a home. Três toques para registrar um pedido.
3. **Módulos ativáveis, não forks.** O tipo de operação define quais módulos aparecem. Um único código atende fit, tradicional e doces.
4. **Cálculos determinísticos.** Custo, preço, macros e lista de compras são código, nunca IA. IA (fase 3) só sugere e o humano confirma.
5. **Snapshot em pedido.** Preço e custo são congelados no pedido; mudar a ficha não reescreve a história.
6. **Dinheiro em centavos (inteiro).** Custos unitários intermediários usam `Decimal` em centavos para não perder precisão (ex.: custo por grama).
7. **Multi-tenant desde o dia 1.** Isolamento por `tenantId` em todas as tabelas de negócio, com teste automatizado de vazamento entre tenants.
8. **Autorização no servidor.** Menu e sidebar são orientação visual, não segurança.
9. **Auditoria nas ações sensíveis:** desconto, cancelamento, alteração de preço e de status de pagamento.
10. **Datas de calendário são datas, não instantes.** Use `@db.Date` para data de entrega e de produção, e trate datas no browser com helper explícito (lição do Núcleo: `new Date("YYYY-MM-DD")` desloca o dia por fuso). O `DateInput` do Astryx trabalha com `ISODateString` (`YYYY-MM-DD`), que casa com esse modelo; **nunca** converta essa string com `new Date(...)` direto.
11. **Design system único: Astryx.** Toda UI usa componentes, tokens e templates do Astryx (seção 21). Nada de HTML cru estilizado à mão, cores fixas ou espaçamentos em pixel onde existir token ou componente equivalente.

---

## 4. Tipos de operação e módulos

No onboarding o produtor escolhe o tipo de operação, que define os módulos ativos por padrão. Ele pode ligar ou desligar módulos depois em Configurações (`TenantModulo`).

| Módulo | Descrição | MARMITA_FIT | MARMITA_TRADICIONAL | DOCERIA | OUTRO |
| --- | --- | :---: | :---: | :---: | :---: |
| **CORE** (Insumos, Receitas, Produtos, Cardápio, Vitrine, Pedidos, Clientes, Produção, Hoje) | Sempre ativo | ✅ | ✅ | ✅ | ✅ |
| **NUTRICAO** | Macros, etiqueta nutricional, metas do cliente | ✅ | ⬜ | ⬜ | ⬜ |
| **ENTREGAS** | Zonas, taxas, agenda, entregador | ✅ | ✅ | ⬜ | ⬜ |
| **ASSINATURAS** | Pedidos recorrentes (plano semanal) | ✅ | ✅ | ⬜ | ⬜ |
| **ESTOQUE** | Saldo de insumos e produtos, compras | ⬜ | ⬜ | ⬜ | ⬜ |
| **FINANCEIRO** | Lançamentos, margem, relatórios | ✅ | ✅ | ✅ | ✅ |
| **CAPACIDADE** (parte do CORE) | Limite de produção por dia e por item | ✅ | ✅ | ✅ | ✅ |

Convenção: `ESTOQUE` começa desligado, porque o produtor pequeno raramente mantém estoque rigoroso; ele liga quando quiser.

---

## 5. Funcionalidades (requisitos funcionais)

Legenda de prioridade: **MVP** = Fase 1 · **F2** = Fase 2 · **F3** = Fase 3.

### 5.1 M0 — Conta, plataforma e assinatura

| ID | Funcionalidade | Prioridade |
| --- | --- | :---: |
| RF-001 | Cadastro self-service (e-mail e senha) com verificação de e-mail | MVP |
| RF-002 | Login, logout, recuperação e troca de senha | MVP |
| RF-003 | Onboarding guiado: nome do negócio, slug, tipo de operação, 1º insumo, 1º produto, publicar 1º cardápio, com checklist de progresso | MVP |
| RF-004 | Ativação de módulos por tipo de operação e ajuste manual | MVP |
| RF-005 | Configurações do negócio: marca (logo, cor e termos visíveis), contatos, WhatsApp, chave Pix, políticas comerciais, horário de corte, antecedência mínima, retirada e entrega, pedido mínimo | MVP |
| RF-006 | Trial de 14 dias, planos, assinatura recorrente e bloqueio por inadimplência | MVP |
| RF-007 | Limites por plano (pedidos/mês, produtos, usuários) com avisos | MVP |
| RF-008 | Convite de membros por link e papéis (Dono, Gerente, Cozinha, Atendente, Entregador) | F2 |
| RF-009 | Exportação dos dados do tenant (CSV/JSON) e exclusão de conta (LGPD) | F2 |
| RF-010 | Backoffice da plataforma: listar tenants, planos, status, métricas, suporte com impersonação auditada | MVP (mínimo) |
| RF-011 | Autocomplete por nome para referências entre cadastros | MVP |

### 5.2 M1 — Insumos

| ID | Funcionalidade | Prioridade |
| --- | --- | :---: |
| RF-101 | CRUD de insumo com unidade base (g, ml, un), embalagem (quantidade e preço) e custo por unidade base calculado | MVP |
| RF-102 | Tipo de insumo: ingrediente, embalagem ou outro | MVP |
| RF-103 | Fator de correção (limpeza/aproveitamento) e fator de cocção | MVP |
| RF-104 | Categorias de insumo | MVP |
| RF-105 | Busca na base nutricional de referência (ex.: TACO) e vínculo ao insumo, com macros por 100 g editáveis | F2 |
| RF-106 | Histórico de preço do insumo e alerta de variação relevante (ex.: acima de 10%) | F2 |
| RF-107 | Importação de insumos por CSV/planilha | F2 |
| RF-108 | Leitura de rótulo nutricional por foto (OCR) preenchendo o insumo | F2 |
| RF-109 | Fornecedores (cadastro simples e vínculo ao insumo) | F2 |
| RF-110 | Atualização rápida de preço (lista editável para mexer vários preços de uma vez) | MVP |

### 5.3 M2 — Receitas e produtos (ficha técnica e precificação)

| ID | Funcionalidade | Prioridade |
| --- | --- | :---: |
| RF-201 | CRUD de receita: itens, rendimento (qtd e unidade), perda %, tempo de preparo, modo de preparo, validade | MVP |
| RF-202 | Sub-receitas (uma receita usada como item de outra, 1 nível, sem ciclos) | MVP |
| RF-203 | CRUD de produto vendável: nome, tipo, categoria, foto, descrição, composição (insumos, receitas e embalagens); cliente opcional (produto personalizado) e filtro por cliente (#167, [ADR 0078](decisoes/0078-produto-personalizado-por-cliente.md)) | MVP |
| RF-204 | Cálculo automático de custo (ingredientes, embalagem, mão de obra, indiretos) | MVP |
| RF-205 | Calculadora de preço: preço sugerido por margem alvo, taxas e impostos; simulação; margem real do preço praticado | MVP |
| RF-206 | Configuração financeira do negócio: margem padrão, taxa Pix e cartão, imposto %, custo/hora de mão de obra, volume mensal estimado | MVP |
| RF-207 | Custos indiretos (gás, energia, aluguel, etc.) com rateio por unidade estimada | F2 |
| RF-208 | Duplicar produto e receita | MVP |
| RF-209 | Cálculo nutricional por produto (calorias, proteínas, carboidratos, gorduras, fibras, sódio) por porção e por 100 g | F2 (NUTRICAO) |
| RF-210 | Ficha técnica em PDF (ingredientes, modo de preparo, custo, macros) | F2 |
| RF-211 | Etiqueta do produto (ingredientes, alergênicos, validade, tabela nutricional) em PDF e impressão térmica | F2 |
| RF-212 | Lista de alergênicos por produto (derivada dos insumos e editável) | F2 |
| RF-213 | Variações (P/M/G) e adicionais (extras com preço) | F3 |
| RF-214 | Recálculo em cascata quando o preço de um insumo muda, com aviso dos produtos impactados | MVP |

### 5.4 M3 — Cardápio e vitrine pública

| ID | Funcionalidade | Prioridade |
| --- | --- | :---: |
| RF-301 | Cardápio por dia, semana ou encomenda aberta: itens, preço específico, limite por item e por dia, horário de corte | MVP |
| RF-302 | Publicar e despublicar; link público `/{slug}`; QR code; botão compartilhar no WhatsApp | MVP |
| RF-303 | Vitrine pública mobile: lista de produtos, carrinho, checkout sem login (nome, telefone, retirada ou entrega, data) | MVP |
| RF-304 | Controle de capacidade: item esgotado e limite diário respeitados no checkout. Com a vitrine removida (ADR 0059), a conferência de capacidade do painel passa ao RF-416 | MVP |
| RF-305 | Pagamento manual no MVP (chave Pix exibida e produtor confirma) | MVP |
| RF-306 | Pagamento Pix com QR dinâmico e confirmação automática por webhook do gateway | F2 |
| RF-307 | Acompanhamento do pedido pelo cliente via link com token (status e dados do pedido) | MVP |
| RF-308 | Cupons de desconto | F3 |
| RF-309 | Subdomínio e domínio próprio por tenant | F3 |
| RF-310 | Cardápio recorrente: copiar cardápio da semana anterior em um clique | MVP |
| RF-311 | Pix estático: QR code e "copia e cola" com o saldo exato do pedido, chave validada e recebedor configurável; não confirma pagamento (ADR 0018) | MVP |

### 5.5 M4 — Pedidos

| ID | Funcionalidade | Prioridade |
| --- | --- | :---: |
| RF-401 | Criar pedido manual: cliente, itens, entrega ou retirada, data, desconto, observações | MVP |
| RF-402 | Lista de pedidos com filtros (data, status, pagamento, cliente) e visão kanban por status | MVP |
| RF-403 | Máquina de estados do pedido com timeline de eventos (quem e quando) | MVP |
| RF-404 | Pagamento: registrar, marcar como pago, pagamento parcial, método (Pix, dinheiro, cartão, transferência) | MVP |
| RF-405 | Recibo compartilhável (PDF/imagem) | MVP |
| RF-406 | Notificação por transição com mensagem pronta e botão que abre o WhatsApp (`wa.me`) com texto do modelo | MVP |
| RF-407 | Envio automático de mensagens via API de WhatsApp | F2 |
| RF-408 | Cancelamento com motivo; reversão de estoque (se módulo ativo) | MVP |
| RF-409 | Edição do pedido antes de entrar em produção, com recálculo de totais | MVP |
| RF-410 | Desconto por valor ou percentual, com motivo e auditoria | MVP |
| RF-411 | Pedido recorrente gerado automaticamente a partir de assinatura de cliente | F2 (ASSINATURAS) |
| RF-412 | Reabrir/duplicar pedido ("repetir último pedido") | MVP |
| RF-413 | Sinal e saldo para encomendas, com percentual padrão e ajuste por cardápio, snapshot no pedido e Pix do valor da etapa | MVP |
| RF-414 | Aviso de novo pedido da vitrine por e-mail e contador no painel, com atualização periódica | MVP |
| RF-415 | Pacotes pré-pagos: modelos com elegibilidade, venda com pagamento, saldo de unidades por cliente, abatimento no pedido manual, estorno no cancelamento, alertas de vencimento/saldo baixo e receita reconhecida no consumo | F2 |
| RF-416 | Agenda mensal de encomendas, dias de funcionamento, bloqueios de datas e capacidade do dia (pedidos e/ou unidades), com aviso no pedido manual e pulo na recorrência | F2 |

### 5.6 M5 — Produção e compras

| ID | Funcionalidade | Prioridade |
| --- | --- | :---: |
| RF-501 | **Tela "Hoje":** pedidos do dia, quanto produzir, entregas, pendências de pagamento | MVP |
| RF-502 | Produção por data: total por produto somando pedidos confirmados | MVP |
| RF-503 | Explosão de insumos: necessidade total por insumo a partir dos pedidos (receitas e sub-receitas incluídas) | MVP |
| RF-504 | Lista de compras por período, arredondada para embalagens, com custo estimado e marcação de "comprado" | MVP |
| RF-505 | Ordem de produção com marcação de produzido e baixa de estoque | F2 |
| RF-506 | Impressão de etiquetas por pedido | F2 |
| RF-507 | Previsão de produção da semana com base no histórico | F3 |
| RF-508 | Compartilhar lista de compras (texto ou PDF) | MVP |
| RF-509 | Marcar a quantidade produzida por produto e dia, sem exigir o módulo Estoque e sem baixa de insumo (#146) | F2 |
| RF-510 | Gerar, de uma só vez, as ordens de produção diárias dos dias de um período (#147) | F2 |
| RF-511 | Imprimir a produção do dia ou do período pelo navegador, sem comparação com a semana anterior (#148) | F2 |
| RF-512 | Busca global no topo do painel (pedido, cliente e produto) com atalho Ctrl K (#152) | F2 |

### 5.7 M6 — Entregas

| ID | Funcionalidade | Prioridade |
| --- | --- | :---: |
| RF-601 | Taxa de entrega fixa (MVP) | MVP |
| RF-602 | Zonas de entrega por bairro com taxa, pedido mínimo e prazo | F2 |
| RF-603 | Agenda de entregas do dia por janela e bairro | MVP |
| RF-604 | Status "saiu para entrega" e "entregue", com papel Entregador | F2 |
| RF-605 | Rota simples: ordenação por bairro e links de mapa; sem roteirização otimizada | F2 |
| RF-606 | Comprovante de entrega (foto ou observação) | F3 |

### 5.8 M7 — Clientes

| ID | Funcionalidade | Prioridade |
| --- | --- | :---: |
| RF-701 | CRUD de clientes com telefone normalizado (E.164), endereços e observações | MVP |
| RF-702 | Histórico de pedidos e total gasto por cliente | MVP |
| RF-703 | Consentimento LGPD e opt-in de marketing registrados | MVP |
| RF-704 | Segmentos (recorrentes, inativos há N dias, maiores compradores) | F2 |
| RF-705 | Perfil nutricional: objetivo, peso, altura, metas de macros, restrições e preferências | F2 (NUTRICAO) |
| RF-706 | Mensagem de reativação em lote (via `wa.me` ou API) | F3 |

### 5.9 M8 — Estoque e compras registradas (módulo ESTOQUE)

| ID | Funcionalidade | Prioridade |
| --- | --- | :---: |
| RF-801 | Saldo de insumos, mínimo e alertas de reposição | F2 |
| RF-802 | Movimentações (entrada, saída, ajuste, perda, produção) com saldo anterior e atual | F2 |
| RF-803 | Baixa automática de insumos ao concluir a produção | F2 |
| RF-804 | Registro de compras com atualização do custo do insumo (opcional por item) | F2 |
| RF-805 | Estoque de produtos prontos (ex.: marmitas congeladas) | F2 |
| RF-806 | Importação de compra por foto da nota, com revisão humana antes de registrar | F3 |
| RF-807 | Lotes e validade de insumos e produtos prontos, baixa por vencimento, alertas e etiqueta de produção | F2 |
| RF-808 | Conferir a quantidade e o valor recebidos por item, registrar divergências e dar entrada somente após a confirmação (#132, prioridade Depois) | F3 |

### 5.10 M9 — Financeiro leve

| ID | Funcionalidade | Prioridade |
| --- | --- | :---: |
| RF-901 | Dashboard: faturamento, nº de pedidos, ticket médio, a receber, recebido | F2 (MVP: cards simples na tela Hoje) |
| RF-902 | Margem por produto e por pedido (usa custo snapshot) | F2 |
| RF-903 | Lançamentos de despesas e receitas avulsas | F2 |
| RF-904 | Ranking de produtos e de clientes | F2 |
| RF-905 | Exportação CSV | F2 |
| RF-906 | Fechamento do período: receita líquida, custo direto, margem de contribuição, custos indiretos e resultado (#165) | F2 |
| RF-908 | CMV real × teórico no período, desvio e causas (perdas, saídas, ajustes) (#189) | F2 |

### 5.11 M10 — Nutrição (módulo opcional)

| ID | Funcionalidade | Prioridade |
| --- | --- | :---: |
| RF-1001 | Macros por produto e por porção, calculadas dos insumos | F2 |
| RF-1002 | Tabela nutricional na etiqueta e na vitrine (opcional por produto) | F2 |
| RF-1003 | Metas por cliente e comparação com o pedido | F3 |
| RF-1004 | Sugestão de combinação de marmitas para fechar a meta de macros do cliente | F3 |
| RF-1005 | Vitaminas e minerais com cobertura explícita (#72) | F2 |
| RF-1006 | Porções por embalagem calculadas (peso ÷ porção em g), com override manual (#162) | F2 |

### 5.12 M11 — IA assistiva (somente consultiva)

| ID | Funcionalidade | Prioridade |
| --- | --- | :---: |
| RF-1101 | OCR de rótulo nutricional (ver RF-108) | F2 |
| RF-1102 | Sugestão de preço e alerta de margem baixa em linguagem simples | F3 |
| RF-1103 | Sugestão de substituição de insumo mais barato | F3 |
| RF-1104 | Resumo semanal em texto ("o que vendeu, onde a margem caiu") | F3 |

### 5.13 M12 — Fiscal (fora do MVP)

| ID | Funcionalidade | Prioridade |
| --- | --- | :---: |
| RF-1201 | Emissão de NFC-e/NFS-e via provedor (para quem precisar) | F3 |
| RF-1202 | Controle do limite de faturamento anual do MEI | F3 |

### 5.14 M13 — Assistente e MCP

| ID | Funcionalidade | Prioridade |
| --- | --- | :---: |
| RF-1301 | Camada MCP nativa: servidor MCP (`/api/mcp`) com token por usuário e auditoria de origem (cliente de IA, token, tool) | F2 |
| RF-1302 | Camada MCP nativa: catálogo completo de consultas somente leitura (pedidos, detalhe do pedido, entregas, produção, lista de compras, estoque, alertas, margens) | F2 |
| RF-1303 | Camada MCP nativa: escrita M2 (preparar/confirmar/cancelar/desfazer status, pagamento e lista; escopo `escrita`; contexto sintético sem VinculoCanal) | F2 |
| RF-1304 | Camada MCP nativa: tool `pratio_agenda` (dia ou mês) | F2 |
| RF-1305 | Camada MCP nativa: compra assistida por itens JSON (`pratio_compra_ler_itens` + `pratio_compra_preparar` → confirmar) | F2 |
| RF-1306 | UX de adesão MCP: snippets Codex/Claude, prompts de exemplo, lista de tools e últimas chamadas | F2 |
| RF-1307 | Camada MCP nativa: criar pedido por IDs (`pratio_clientes` / `pratio_produtos` + `pratio_pedido_preparar` → confirmar; sem desfazer) | F2 |
| RF-1308 | Camada MCP nativa: catálogo de leitura expandida (financeiro/CMV, clientes/pacotes, estoque/lotes, receitas/nutrição, compras, produção e texto de Pix/mensagem) | F2 |
| RF-1309 | Camada MCP nativa (#233): contrato `confirmarAoCriar`, `tools/list` por escopo, marca `via MCP` na lista, `pratio_cardapio`, `pratio_comparativo`, `pratio_lista_gerar` e prompts atalhos | F2 |

---

## 6. Requisitos não funcionais

| Área | Requisito |
| --- | --- |
| **Performance** | Páginas operacionais ≤ 2 s em 4G; vitrine pública ≤ 1,5 s (LCP); listas paginadas por cursor |
| **Disponibilidade** | Meta de 99,5% no MVP; backups diários do banco com restauração testada |
| **Segurança** | Isolamento por tenant, senhas com bcrypt, tokens de sessão com hash no banco, rate limit em login e checkout, validação com Zod em toda entrada |
| **Privacidade** | LGPD (seção 16): consentimento, exportação e exclusão, minimização de dados |
| **Acessibilidade** | Foco visível, contraste suficiente, alvos de toque ≥ 44 px, `title`/`sr-only` em botões só com ícone |
| **Observabilidade** | Sentry (erros), logs estruturados, health check `/api/health`, métricas de negócio por tenant |
| **Idioma e fuso** | pt-BR; horário de negócio em `America/Sao_Paulo`; banco em UTC; datas de calendário como `DATE` |
| **Testes** | Unitários nos cálculos (custo, preço, macros, explosão de insumos), integração no isolamento de tenant, E2E no checkout da vitrine |
| **Escalabilidade** | Monólito modular. Índices por `(tenantId, …)`. Sem microsserviços no MVP |
| **Manutenibilidade** | Componentes ≤ 300 linhas; lógica de negócio em `lib/services` e `lib/domain` com testes |

---

## 7. Arquitetura

### 7.1 Stack (base do Núcleo Refeições, com UI trocada para Astryx)

| Camada | Tecnologia |
| --- | --- |
| App | Next.js 16 (App Router; `proxy.ts` no lugar de `middleware.ts`) + React 19 + TypeScript. **React 19 é obrigatório** (peer dependency do Astryx) |
| Design system / UI | **Astryx** (`@astryxdesign/core`, MIT) + tema (`@astryxdesign/theme-*`) + `@stylexjs/stylex` (peer). Detalhes na [seção 21](#21-design-system-astryx) |
| CSS auxiliar | **Tailwind CSS 4** apenas como ponte de utilitários para layout/wrappers fora dos componentes, via `@astryxdesign/core/tailwind-theme.css`. Sem shadcn/ui e sem Radix |
| Formulários e validação | React Hook Form + Zod, com inputs do Astryx **controlados** (`value` + `onChange`) via `Controller` |
| Toasts | `useToast` do Astryx (`@astryxdesign/core/Toast`). **Sem Sonner** |
| Ícones | Nomes semânticos do Astryx (`Icon`); SVGs avulsos (ex.: Lucide) via `icon={Componente}` quando faltar um nome semântico |
| Gráficos | **Recharts**, estilizado com tokens do Astryx. O pacote `@astryxdesign/charts` ainda é um placeholder (`0.0.0-bootstrap.0`) e **não deve ser usado** |
| Dados | PostgreSQL 16 + Prisma 7 (gerador `prisma-client`, `prisma.config.ts`, `@prisma/adapter-pg`) |
| Auth | JWT (access + refresh) com `bcryptjs` em cookies `httpOnly`, sessões persistidas com hash (ver D9) |
| PDF | `jspdf` + `jspdf-autotable` (padrão do Núcleo; não usar `@react-pdf/renderer` nem `html2canvas`). Saída **monocromática** (preto e branco), pensada para impressão e impressora térmica |
| Observabilidade | Sentry |
| Testes | Vitest (unidade/integração) e Playwright (E2E) |
| Package manager | pnpm |
| Contêineres | Docker e Docker Compose |

Adições específicas para SaaS:

| Necessidade | Escolha recomendada | Alternativa |
| --- | --- | --- |
| Jobs e filas (lembretes, recorrência, e-mails, webhooks) | **MVP:** endpoints de cron protegidos por segredo (Vercel Cron ou cron do host). **Fase 2:** `pg-boss` (usa o próprio Postgres, sem Redis) em um worker | BullMQ + Redis |
| Armazenamento de imagens e arquivos | S3 compatível (Cloudflare R2 ou AWS S3) com URLs assinadas | Disco local só em desenvolvimento |
| E-mail transacional | Resend | Postmark, SES |
| Cobrança do SaaS | Gateway com assinatura recorrente, Pix e cartão: **Asaas** (primeira opção para BR) | Pagar.me, Mercado Pago, Stripe |
| Pix do cliente final (fase 2) | Mesmo gateway, cobrança avulsa com QR dinâmico | Chave Pix estática no MVP |
| WhatsApp | MVP: link `wa.me` com texto pronto. Fase 2: provedor atrás de um adapter (Z-API, Evolution API ou Meta Cloud API) | — |
| Hospedagem | Opção A: Vercel + Postgres gerenciado (Neon/Supabase). Opção B: VPS com Docker + Nginx (como o Núcleo) | — |

### 7.2 Visão em camadas

```mermaid
flowchart TB
  subgraph Clientes["Clientes"]
    PROD["Produtor (celular/desktop)"]
    FINAL["Cliente final (vitrine pública)"]
  end

  subgraph App["Next.js App Router (monólito modular)"]
    UI["UI: app/(app) e app/(loja)"]
    API["API Routes: app/api"]
    SVC["Serviços e domínio: lib/services, lib/domain"]
    TEN["Contexto de tenant + Prisma extension"]
  end

  subgraph Dados["Dados"]
    PG[("PostgreSQL")]
    S3[("Storage S3: imagens")]
  end

  subgraph Externos["Integrações (adapters)"]
    PAY["Gateway de pagamento"]
    WPP["WhatsApp provider (F2)"]
    MAIL["E-mail (Resend)"]
    OCR["OCR de rótulo (F2)"]
  end

  PROD --> UI
  FINAL --> UI
  UI --> API
  API --> TEN --> SVC --> PG
  SVC --> S3
  SVC --> PAY
  SVC --> WPP
  SVC --> MAIL
  SVC --> OCR
  PAY -- webhook --> API
```

Camadas e responsabilidades:

```text
UI (app/ + components/)
  → API Routes (app/api/)           validação Zod, autenticação, contexto de tenant
    → Services (lib/services/)      regras de negócio e orquestração
      → Domain (lib/domain/)        cálculos puros e testáveis (custo, preço, macros, explosão)
        → Prisma (com extension de tenant) → PostgreSQL
```

Regras:

- **Cálculos puros em `lib/domain/`**, sem acesso a banco, 100% testados.
- **Integrações externas** sempre atrás de interface (adapter) com log de envio e erro. Trocar de provedor não toca nas regras.
- **Páginas finas:** filtros, consulta e ação. Tabelas e formulários vivem em `components/<dominio>/`.
- **Frontend-first onde fizer sentido** (como no Núcleo): pré-cálculo de custo e preço no cliente para feedback instantâneo; a fonte de verdade é recalculada no servidor.

### 7.3 Estrutura de pastas

```text
pratio/
├── app/
│   ├── (marketing)/                 # landing simples, preços
│   ├── (auth)/                      # login, cadastro, recuperar senha
│   ├── (app)/                       # backoffice do produtor (autenticado)
│   │   ├── hoje/
│   │   ├── pedidos/
│   │   ├── cardapios/
│   │   ├── produtos/
│   │   ├── receitas/
│   │   ├── insumos/
│   │   ├── clientes/
│   │   ├── producao/
│   │   ├── compras/
│   │   ├── entregas/
│   │   ├── estoque/
│   │   ├── financeiro/
│   │   └── configuracoes/
│   ├── (loja)/[slug]/               # vitrine pública do tenant
│   │   ├── page.tsx                 # cardápio publicado
│   │   ├── checkout/
│   │   └── pedido/[token]/          # acompanhamento do pedido
│   ├── (plataforma)/admin/          # backoffice do SaaS (equipe interna)
│   └── api/
│       ├── auth/
│       ├── v1/                      # API autenticada por tenant
│       ├── public/[slug]/           # API da vitrine
│       ├── webhooks/                # gateway, WhatsApp
│       ├── cron/                    # jobs agendados (protegidos)
│       └── health/
├── components/
│   ├── astryx/                      # SOMENTE componentes "swizzled" (copiados do Astryx) — evitar
│   ├── comuns/                      # composições próprias sobre o Astryx (ex.: CampoMoeda, SeletorProduto)
│   ├── hoje/ pedidos/ produtos/ receitas/ insumos/ loja/ ...
├── astryx-themes.ts                 # GERADO por `astryx theme add` (não editar à mão)
├── providers.tsx                    # <Theme>, <InternationalizationProvider>, <LinkProvider>
├── AGENTS.md  CLAUDE.md             # GERADOS por `astryx init` + regras do projeto (seção 22)
├── lib/
│   ├── auth/                        # jwt, sessão, hash
│   ├── tenant/                      # contexto, extension do Prisma, guards
│   ├── domain/                      # cálculos puros + testes
│   │   ├── custo.ts  preco.ts  nutricao.ts  explosao-insumos.ts  conversao-unidades.ts
│   ├── services/                    # regras de negócio por módulo
│   ├── integrations/                # adapters: pagamento, whatsapp, email, storage, ocr
│   ├── config/                      # planos.ts, modulos.ts, tema-tenant.ts
│   ├── utils/                       # datas, telefone, moeda
│   └── prisma.ts
├── hooks/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts                      # planos + base nutricional de referência
├── scripts/
├── docs/
├── docker/  docker-compose.yml
└── tests/                           # e2e (Playwright)
```

Convenções (iguais ao Núcleo): arquivos em kebab-case, componentes em PascalCase, funções em camelCase, constantes em UPPER_SNAKE_CASE, tipos em PascalCase com sufixo descritivo.

> **Migrations:** o Núcleo usa scripts SQL manuais por limitação de ambiente. No novo repo, use `prisma migrate` normalmente.

### 7.4 Rotas e domínios

- **MVP:** vitrine em path (`app.dominio.com/{slug}`). Simples e sem DNS por tenant.
- **Fase 3:** subdomínio (`{slug}.dominio.com`) e domínio próprio, com wildcard DNS e certificados.
- Rotas reservadas para slug: `admin`, `api`, `app`, `login`, `cadastro`, `precos`, `loja`, etc. (lista bloqueada na validação do slug).

### 7.5 Jobs e processos assíncronos

| Job | Gatilho | Fase |
| --- | --- | :---: |
| Gerar pedidos de assinaturas do dia seguinte | Cron diário | F2 |
| Lembrete de pagamento pendente | Cron a cada hora | F2 |
| Fechar cardápio no horário de corte | Verificado na leitura (`prazoLimite`, seção 10.8); sem job | MVP |
| Reenviar notificações com falha | Fila | F2 |
| Processar webhooks do gateway (idempotente via `EventoWebhook`) | Request | MVP (cobrança SaaS) |
| Expirar trial e suspender inadimplentes | Cron diário | MVP |
| Recalcular custo de produtos impactados por mudança de insumo | Síncrono (poucos produtos); fila se crescer | MVP |

### 7.6 Variáveis de ambiente (referência)

```dotenv
DATABASE_URL=
# Neon: URL direta, sem "-pooler". A integração da Vercel usa o nome DATABASE_URL_UNPOOLED.
DIRECT_URL=
JWT_SECRET=
JWT_REFRESH_SECRET=
APP_URL=
CRON_SECRET=
S3_ENDPOINT=
S3_BUCKET=
S3_ACCESS_KEY_ID=
S3_SECRET_ACCESS_KEY=
RESEND_API_KEY=
PAYMENT_GATEWAY=asaas
ASAAS_API_KEY=
ASAAS_API_URL=https://api-sandbox.asaas.com/v3
ASAAS_WEBHOOK_TOKEN=
SENTRY_DSN=
# Fase 2
WHATSAPP_PROVIDER=
WHATSAPP_API_URL=
WHATSAPP_API_TOKEN=
# IA assistiva (OpenRouter; modelo gratuito multimodal configurável)
IA_PROVIDER=openrouter
OPENROUTER_API_KEY=
IA_API_KEY=
IA_BASE_URL=https://openrouter.ai/api/v1
IA_MODEL=google/gemma-4-26b-a4b-it:free
IA_VISION_MODEL=google/gemma-4-26b-a4b-it:free
IA_FALLBACK_MODELS=google/gemma-4-31b-it:free
IA_VISION_FALLBACK_MODELS=google/gemma-4-31b-it:free
IA_TIMEOUT_MS=45000
OPENROUTER_HTTP_REFERER=
OPENROUTER_X_TITLE=Pratio
# Fallback para rate limit (429) do OpenRouter
TOKENROUTER_API_KEY=
TOKENROUTER_BASE_URL=https://api.tokenrouter.com/v1
TOKENROUTER_MODEL=auto:balance
TOKENROUTER_VISION_MODEL=auto:balance
# Integração OCR externa legada; deixe vazia para usar OpenRouter por visão
OCR_SERVICE_URL=
OCR_SERVICE_TOKEN=
```

Nenhuma credencial em código. Segredos em variáveis de ambiente ou cofre do provedor.

### 7.7 Ambientes e deploy

- **Local:** `docker-compose.yml` com Postgres e Mailpit; `pnpm dev`.
- **Staging e produção:** build Docker ou Vercel; migrations rodadas no pipeline antes do deploy; healthcheck antes de liberar tráfego.
- **Vercel (piloto, ADR 0035):** `vercel-build` aplica `prisma migrate deploy` antes do `next build`. Com a integração Neon, cada preview recebe um branch próprio. O repositório GitHub fica ligado ao projeto: merge na `main` publica produção.
- **CI:** lint, typecheck, testes unitários e de isolamento de tenant, build (GitHub Actions em PR e na `main`).
- **Backups:** snapshot diário do Postgres com retenção de 14 dias e teste de restauração trimestral.

---

## 8. Multi-tenancy e segurança

### 8.1 Modelo de isolamento

**Banco único, schema único, coluna `tenantId`** em todas as tabelas de negócio. É o modelo mais simples e econômico para muitos tenants pequenos.

Fluxo por requisição:

1. Autenticação identifica `userId` e, pela `Membership`, o `tenantId` ativo (guardado no token ou na sessão).
2. O handler recebe um **contexto** `{ userId, tenantId, papel, modulos }`.
3. Todo acesso a dados passa por um **Prisma client com extension** que injeta `tenantId` em `where` (leituras, updates, deletes) e em `data` (creates), e **falha** se um model com `tenantId` for consultado sem contexto.

Esboço da extension:

```ts
// lib/tenant/prisma-tenant.ts
import { prisma } from "@/lib/prisma" // PrismaClient gerado em lib/generated/prisma, com @prisma/adapter-pg

const MODELS_COM_TENANT = new Set<string>([
  "Insumo", "Receita", "Produto", "Cardapio", "Cliente", "Pedido",
  // ... todos os models com tenantId
])

export function prismaDoTenant(tenantId: string) {
  return prisma.$extends({
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          if (!MODELS_COM_TENANT.has(model)) return query(args)
          const a: any = args
          if (["findMany", "findFirst", "findFirstOrThrow", "findUnique", "findUniqueOrThrow",
               "count", "aggregate", "groupBy", "update", "updateMany", "updateManyAndReturn",
               "delete", "deleteMany"]
              .includes(operation)) {
            a.where = { ...a.where, tenantId } // findUnique aceita filtro extra desde o Prisma 5
          } else if (operation === "upsert") {
            a.where = { ...a.where, tenantId }
            a.create = { ...a.create, tenantId }
          } else if (operation === "create") {
            a.data = { ...a.data, tenantId }
          } else if (["createMany", "createManyAndReturn"].includes(operation)) {
            const rows = Array.isArray(a.data) ? a.data : [a.data]
            a.data = rows.map((r: any) => ({ ...r, tenantId }))
          } else {
            throw new Error(`Operação ${operation} em ${model} sem regra de tenant`)
          }
          return query(a)
        },
      },
    },
  })
}
```

Limites da extension (regras obrigatórias):

- Ela **não** alcança **nested writes** (ex.: `pedido.create({ data: { itens: { create: [...] } } })`): os filhos também têm `tenantId` obrigatório, então o service deve preenchê-lo explicitamente. Prefira criar filhos com `createMany` dentro de `$transaction`.
- `$queryRaw`/`$executeRaw` ignoram a extension: só em `lib/services/` e sempre com `"tenantId" = $1` no SQL. Revisão de código bloqueia SQL cru sem esse filtro.
- O teste de vazamento entre tenants (seção 8.3) é a garantia real; a extension é a primeira linha.

### 8.2 Defesa em profundidade (recomendado na Fase 2)

Row Level Security no Postgres nas tabelas de maior risco:

```sql
ALTER TABLE pedidos ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON pedidos
  USING ("tenantId" = current_setting('app.tenant_id', true));
-- Em cada transação: SELECT set_config('app.tenant_id', $1, true);
```

### 8.3 Regras obrigatórias

- **Nunca** receber `tenantId` do cliente em body ou query. Ele vem somente da sessão.
- **Chaves estrangeiras entre tenants:** ao gravar uma relação (ex.: `PedidoItem.produtoId`), validar que o registro pai pertence ao mesmo `tenantId`.
- **Vitrine pública:** o tenant é resolvido pelo `slug`; endpoints públicos só leem dados de cardápio publicado e criam pedido; nunca expõem custo, margem ou dados de outros clientes.
- **Checkout público e cliente existente:** o cliente é casado por telefone, mas o checkout **nunca** devolve dados do cadastro existente (nome, endereços) e **nunca** sobrescreve o cadastro. Dados novos ficam só no snapshot do pedido; o produtor decide se atualiza o cliente. Sem isso, quem souber o telefone de alguém lê ou altera o cadastro dessa pessoa.
- **Sessão web:** access e refresh token em cookies `httpOnly`, `Secure`, `SameSite=Lax`, com proteção CSRF nas mutações. `Authorization: Bearer` fica reservado para integrações futuras (API pública).
- **Link de acompanhamento do pedido:** `publicToken` aleatório (≥ 128 bits), sem dados sensíveis além do necessário.
- **Rate limit:** login, cadastro, checkout público e recuperação de senha.
- **Teste automatizado de vazamento:** cria dois tenants e garante que nenhuma rota de `/api/v1` retorna ou altera dados do outro. Bloqueia merge se falhar.
- **Impersonação** pela equipe da plataforma é auditada e limitada no tempo.

### 8.4 Papéis e permissões (por tenant)

| Capacidade | Dono | Gerente | Cozinha | Atendente | Entregador |
| --- | :---: | :---: | :---: | :---: | :---: |
| Configurações do negócio e plano | ✅ | ⬜ | ⬜ | ⬜ | ⬜ |
| Usuários e convites | ✅ | ⬜ | ⬜ | ⬜ | ⬜ |
| Insumos, receitas, produtos (editar preços) | ✅ | ✅ | ⬜ (ver) | ⬜ | ⬜ |
| Cardápios | ✅ | ✅ | ⬜ | ⬜ | ⬜ |
| Pedidos (criar, editar, cancelar) | ✅ | ✅ | ⬜ | ✅ | ⬜ |
| Alterar status até "Pronto" | ✅ | ✅ | ✅ | ✅ | ⬜ |
| Entregas (rota, saiu, entregue) | ✅ | ✅ | ⬜ | ✅ | ✅ |
| Desconto acima do limite | ✅ | ✅ | ⬜ | ⬜ | ⬜ |
| Ver custo e margem | ✅ | ✅ | ⬜ | ⬜ | ⬜ |
| Produção e lista de compras | ✅ | ✅ | ✅ | ⬜ | ⬜ |
| Ver custos na lista e exportações de compras | ✅ | ✅ | ⬜ | ⬜ | ⬜ |
| Estoque | ✅ | ✅ | ✅ | ⬜ | ⬜ |
| Financeiro | ✅ | ✅ | ⬜ | ⬜ | ⬜ |
| Clientes | ✅ | ✅ | ⬜ | ✅ | ⬜ (só endereço do pedido) |
| Agenda (ver situação do dia; Cozinha sem valores) | ✅ | ✅ | ✅ | ✅ | ⬜ |
| Dias de funcionamento, capacidade e bloqueios | ✅ | ✅ | ⬜ | ⬜ | ⬜ |

No MVP só existe o papel **Dono**; os demais entram com RF-008.

---

## 9. Modelo de dados

### 9.1 Convenções

- Nomes de models em português (padrão do Núcleo), tabelas em `snake_case` via `@@map`. **Colunas ficam em camelCase** (sem `@map` por campo); em SQL cru, use aspas: `"tenantId"`.
- PK `String @id @default(cuid())`.
- **Dinheiro final** (preço, total, desconto, taxa): `Int` em **centavos**.
- **Custos unitários intermediários** (custo por grama, por ml): `Decimal(14,6)` em centavos.
- **Quantidades:** `Decimal(12,3)`.
- **Percentuais:** `Decimal(5,2)`.
- **Datas de calendário** (entrega, produção, cardápio): `@db.Date`. **Instantes:** `DateTime` em UTC.
- **Todo model de negócio tem `tenantId`**, com índice começando por `tenantId`.
- **Soft delete** por campo `ativo` onde há histórico (insumo, produto, cliente).
- **Todo model com `tenantId` obrigatório declara `tenant Tenant @relation(..., onDelete: Cascade)`** (chave estrangeira real no banco). O schema abaixo foi validado com `prisma validate` no Prisma 7.
- **Aritmética:** `Decimal` do Prisma chega no JS como `Prisma.Decimal` (decimal.js). Em `lib/domain/` todo cálculo intermediário usa `Decimal`, nunca `Number`. Conversão para centavos `Int` só ao persistir valores finais, com arredondamento **half-up** para o centavo (função única `paraCentavos()` testada).
- **Fuso:** regras de horário (corte, "hoje", lembretes) usam `Tenant.timezone` com `@date-fns/tz` (ou `Temporal`, quando estável). Nunca o fuso do servidor.
- **Exclusão de tenant** (Fase 2, LGPD) é feita por job que apaga em ordem explícita, sem depender só do cascade, porque relações com `RESTRICT` (ex.: `PedidoItem → Produto`) podem bloquear o cascade.
- Restrições que o Prisma não expressa (ex.: `ReceitaItem` com exatamente um de `insumoId` ou `subReceitaId`) entram como `CHECK` em SQL na migration.

### 9.2 Diagrama (simplificado)

```mermaid
erDiagram
  Tenant ||--o{ Membership : tem
  User ||--o{ Membership : participa
  Tenant ||--|| AssinaturaSaas : possui
  PlanoSaas ||--o{ AssinaturaSaas : define
  Tenant ||--o{ Insumo : cadastra
  Tenant ||--o{ Receita : cadastra
  Tenant ||--o{ Produto : vende
  Insumo ||--o{ ReceitaItem : compoe
  Receita ||--o{ ReceitaItem : tem
  Receita ||--o{ ProdutoItem : usada_em
  Insumo ||--o{ ProdutoItem : usado_em
  Produto ||--o{ ProdutoItem : tem
  Tenant ||--o{ Cardapio : publica
  Cardapio ||--o{ CardapioItem : lista
  Produto ||--o{ CardapioItem : aparece
  Tenant ||--o{ Cliente : atende
  Cliente ||--o{ ClienteEndereco : tem
  Cliente ||--o| ClientePerfilNutricional : pode_ter
  Cliente ||--o{ Pedido : faz
  Pedido ||--o{ PedidoItem : contem
  Produto ||--o{ PedidoItem : referenciado
  Pedido ||--o{ PedidoEvento : registra
  Pedido ||--o{ Pagamento : recebe
  Pedido ||--o| Entrega : gera
  Cliente ||--o{ AssinaturaCliente : contrata
  Tenant ||--o{ OrdemProducao : planeja
  OrdemProducao ||--o{ OrdemProducaoItem : tem
  Tenant ||--o{ ListaCompras : gera
  ListaCompras ||--o{ ListaComprasItem : tem
  Insumo ||--o| EstoqueInsumo : saldo
  Insumo ||--o{ MovimentacaoEstoque : movimenta
```

### 9.3 Schema Prisma de referência

```prisma
generator client {
  provider = "prisma-client"
  output   = "../lib/generated/prisma"
}

// Prisma 7: a URL de conexão fica em `prisma.config.ts` (Migrate) e no adapter do PrismaClient (runtime).
datasource db {
  provider = "postgresql"
}

// ============================================================
// ENUMS
// ============================================================

enum TipoOperacao {
  MARMITA_FIT
  MARMITA_TRADICIONAL
  DOCERIA
  OUTRO
}

enum Modulo {
  NUTRICAO
  ENTREGAS
  ASSINATURAS
  ESTOQUE
  FINANCEIRO
}

enum StatusTenant {
  TRIAL
  ATIVO
  SUSPENSO
  CANCELADO
}

enum PapelMembro {
  DONO
  GERENTE
  COZINHA
  ATENDENTE
  ENTREGADOR
}

enum UnidadeMedida {
  G
  KG
  ML
  L
  UN
}

enum TipoInsumo {
  INGREDIENTE
  EMBALAGEM
  OUTRO
}

enum BaseNutricional {
  CRU
  COZIDO
  PRONTO
}

enum TipoProduto {
  MARMITA
  DOCE
  SALGADO
  BEBIDA
  KIT
  OUTRO
}

enum TipoCategoria {
  PRODUTO
  INSUMO
}

enum TipoCardapio {
  DIA
  SEMANA
  ENCOMENDA
}

enum CanalPedido {
  MANUAL
  VITRINE
  WHATSAPP
  ASSINATURA
  IFOOD
}

enum TipoEntrega {
  RETIRADA
  ENTREGA
}

enum StatusPedido {
  PENDENTE
  CONFIRMADO
  EM_PRODUCAO
  PRONTO
  SAIU_PARA_ENTREGA
  ENTREGUE
  CANCELADO
}

enum StatusPagamentoPedido {
  PENDENTE
  PARCIAL
  PAGO
  ESTORNADO
}

enum MetodoPagamento {
  PIX
  DINHEIRO
  CARTAO
  TRANSFERENCIA
  OUTRO
}

enum StatusPagamento {
  PENDENTE
  CONFIRMADO
  FALHOU
  ESTORNADO
}

enum StatusEntrega {
  AGUARDANDO
  EM_ROTA
  ENTREGUE
  FALHOU
}

enum FrequenciaAssinatura {
  SEMANAL
  QUINZENAL
  MENSAL
}

enum StatusOrdemProducao {
  ABERTA
  EM_ANDAMENTO
  CONCLUIDA
}

enum StatusListaCompras {
  RASCUNHO
  EM_ANDAMENTO
  CONCLUIDA
}

enum TipoItemEstoque {
  INSUMO
  PRODUTO
}

enum TipoMovimentacao {
  ENTRADA
  SAIDA
  AJUSTE
  PERDA
  PRODUCAO
}

enum TipoLancamento {
  RECEITA
  DESPESA
}

enum TipoCustoIndireto {
  FIXO
  MAO_DE_OBRA
  ENERGIA_GAS
  OUTRO
}

enum OrigemPreco {
  MANUAL
  COMPRA
  IMPORTACAO
}

enum OrigemCliente {
  VITRINE
  MANUAL
  WHATSAPP
  INDICACAO
  IFOOD
}

enum ArredondamentoPreco {
  NENHUM
  PROXIMO_0_50
  PROXIMO_1_00
  TERMINA_90
}

enum EventoNotificacao {
  PEDIDO_RECEBIDO
  PEDIDO_CONFIRMADO
  EM_PRODUCAO
  PRONTO
  SAIU_PARA_ENTREGA
  ENTREGUE
  CANCELADO
  LEMBRETE_PAGAMENTO
}

enum CanalNotificacao {
  WHATSAPP
  EMAIL
}

enum StatusNotificacao {
  PENDENTE
  ENVIADA
  FALHOU
}

enum TipoEventoPedido {
  STATUS
  PAGAMENTO
  NOTA
  NOTIFICACAO
  EDICAO
}

enum StatusAssinaturaSaas {
  TRIAL
  CORTESIA // piloto da Fase 1a: acesso liberado sem cobrança
  ATIVA
  INADIMPLENTE
  CANCELADA
}

// ============================================================
// PLATAFORMA: TENANT, USUÁRIOS, SESSÕES, PLANOS
// ============================================================

model Tenant {
  sinalPadraoPercentual Int @default(0)
  id                        String       @id @default(cuid())
  nome                      String
  slug                      String       @unique
  tipoOperacao              TipoOperacao @default(OUTRO)
  status                    StatusTenant @default(TRIAL)
  trialAteEm                DateTime?
  documento                 String? // CPF ou CNPJ
  email                     String?
  telefone                  String?
  whatsapp                  String?
  chavePix                  String?
  pixNomeRecebedor          String? // RF-311: nome no BR Code (até 25)
  pixCidadeRecebedor        String? // RF-311: cidade no BR Code (até 15)
  descricao                 String?
  logoUrl                   String?
  logoChave                 String?
  corPrimaria               String?      @default("#16a34a")
  termosPersonalizados      Json?
  politicasComerciais       String?
  timezone                  String       @default("America/Sao_Paulo")
  endereco                  Json?
  aceitaRetirada            Boolean      @default(true)
  aceitaEntrega             Boolean      @default(false)
  taxaEntregaPadraoCentavos Int          @default(0)
  pedidoMinimoCentavos      Int          @default(0)
  antecedenciaMinimaHoras   Int          @default(12)
  horarioCorte              String? // "18:00" (horário local)
  diasFuncionamento         Int[]        @default([0, 1, 2, 3, 4, 5, 6]) // 0 = domingo
  capacidadePedidosDia      Int?
  capacidadeUnidadesDia     Int?
  createdAt                 DateTime     @default(now())
  updatedAt                 DateTime     @updatedAt

  config                 ConfigFinanceira?
  assinatura             AssinaturaSaas?
  modulos                TenantModulo[]
  membros                Membership[]
  convites               Convite[]
  categorias             Categoria[]
  fornecedores           Fornecedor[]
  insumos                Insumo[]
  precosHistoricoInsumo  InsumoPrecoHistorico[]
  receitas               Receita[]
  receitaItens           ReceitaItem[]
  produtos               Produto[]
  produtoItens           ProdutoItem[]
  custosIndiretos        CustoIndireto[]
  cardapios              Cardapio[]
  cardapioItens          CardapioItem[]
  clientes               Cliente[]
  clienteEnderecos       ClienteEndereco[]
  perfisNutricionais     ClientePerfilNutricional[]
  pedidos                Pedido[]
  pedidoItens            PedidoItem[]
  pedidoEventos          PedidoEvento[]
  pagamentos             Pagamento[]
  contadores             ContadorSequencial[]
  zonasEntrega           ZonaEntrega[]
  entregas               Entrega[]
  assinaturasCliente     AssinaturaCliente[]
  assinaturaClienteItens AssinaturaClienteItem[]
  ordensProducao         OrdemProducao[]
  ordemProducaoItens     OrdemProducaoItem[]
  listaCompras           ListaCompras[]
  listaComprasItens      ListaComprasItem[]
  estoqueInsumos         EstoqueInsumo[]
  estoqueProdutos        EstoqueProduto[]
  movimentacoesEstoque   MovimentacaoEstoque[]
  compras                Compra[]
  compraItens            CompraItem[]
  lancamentosFinanceiros LancamentoFinanceiro[]
  modelosMensagem        ModeloMensagem[]
  notificacaoLogs        NotificacaoLog[]
  auditLogs              AuditLog[]

  @@map("tenants")
}

model TenantModulo {
  id       String  @id @default(cuid())
  tenantId String
  modulo   Modulo
  ativo    Boolean @default(true)

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@unique([tenantId, modulo])
  @@map("tenant_modulos")
}

model ConfigFinanceira {
  id                         String              @id @default(cuid())
  tenantId                   String              @unique
  margemPadraoPercent        Decimal             @default(40) @db.Decimal(5, 2)
  taxaPixPercent             Decimal             @default(0) @db.Decimal(5, 2)
  taxaCartaoPercent          Decimal             @default(3.5) @db.Decimal(5, 2)
  impostoPercent             Decimal             @default(0) @db.Decimal(5, 2)
  custoHoraMaoDeObraCentavos Int                 @default(0)
  volumeMensalEstimado       Int                 @default(100) // unidades vendidas/mês p/ ratear indiretos
  arredondamentoPreco        ArredondamentoPreco @default(NENHUM)
  limiteDescontoPercent      Decimal             @default(10) @db.Decimal(5, 2) // acima exige Dono/Gerente
  updatedAt                  DateTime            @updatedAt

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@map("config_financeira")
}

model User {
  id              String    @id @default(cuid())
  email           String    @unique
  nome            String
  telefone        String?
  passwordHash    String
  emailVerifiedAt DateTime?
  ativo           Boolean   @default(true)
  ultimoLoginEm   DateTime?
  superAdmin      Boolean   @default(false) // equipe da plataforma
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt

  memberships Membership[]
  sessoes     Sessao[]

  @@map("users")
}

model Membership {
  id        String      @id @default(cuid())
  userId    String
  tenantId  String
  papel     PapelMembro @default(DONO)
  ativo     Boolean     @default(true)
  createdAt DateTime    @default(now())

  user   User   @relation(fields: [userId], references: [id], onDelete: Cascade)
  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@unique([userId, tenantId])
  @@index([tenantId])
  @@map("memberships")
}

model Convite {
  id        String      @id @default(cuid())
  tenantId  String
  email     String
  papel     PapelMembro
  tokenHash String      @unique
  expiraEm  DateTime
  aceitoEm  DateTime?
  createdAt DateTime    @default(now())

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@index([tenantId, email])
  @@map("convites")
}

model Sessao {
  id               String    @id @default(cuid())
  userId           String
  tenantId         String?
  refreshTokenHash String    @unique
  userAgent        String?
  ip               String?
  expiresAt        DateTime
  revokedAt        DateTime?
  createdAt        DateTime  @default(now())
  lastUsedAt       DateTime  @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@map("sessoes")
}

model PlanoSaas {
  id                  String   @id @default(cuid())
  codigo              String   @unique // "gratis", "essencial", "pro"
  nome                String
  precoMensalCentavos Int
  limitePedidosMes    Int? // null = ilimitado
  limiteProdutos      Int?
  limiteMembros       Int?
  modulosIncluidos    Modulo[]
  ativo               Boolean  @default(true)
  createdAt           DateTime @default(now())

  assinaturas AssinaturaSaas[]

  @@map("planos_saas")
}

model AssinaturaSaas {
  id                  String               @id @default(cuid())
  tenantId            String               @unique
  planoId             String
  status              StatusAssinaturaSaas @default(TRIAL)
  gateway             String? // "asaas"
  gatewayClienteId    String?
  gatewayAssinaturaId String?
  inicioEm            DateTime             @default(now())
  proximaCobrancaEm   DateTime?
  canceladaEm         DateTime?
  createdAt           DateTime             @default(now())
  updatedAt           DateTime             @updatedAt

  tenant Tenant    @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  plano  PlanoSaas @relation(fields: [planoId], references: [id])

  @@map("assinaturas_saas")
}

model EventoWebhook {
  id           String    @id @default(cuid())
  provedor     String
  eventoId     String
  tipo         String?
  payload      Json
  processadoEm DateTime?
  erro         String?
  createdAt    DateTime  @default(now())

  @@unique([provedor, eventoId]) // idempotência
  @@map("eventos_webhook")
}

// ============================================================
// REFERÊNCIA GLOBAL (somente leitura): BASE NUTRICIONAL
// ============================================================

model AlimentoReferencia {
  id              String          @id @default(cuid())
  fonte           String // "TACO", "USDA", "MANUAL"
  codigoFonte     String
  nome            String
  categoria       String?
  baseNutricional BaseNutricional @default(CRU)
  calorias        Decimal         @db.Decimal(10, 3) // por 100 g
  proteinas       Decimal         @db.Decimal(10, 3)
  carboidratos    Decimal         @db.Decimal(10, 3)
  gorduras        Decimal         @db.Decimal(10, 3)
  fibras          Decimal         @db.Decimal(10, 3)
  sodioMg         Decimal?        @db.Decimal(10, 3)
  createdAt       DateTime        @default(now())

  insumos Insumo[]

  @@unique([fonte, codigoFonte])
  @@index([nome])
  @@map("alimentos_referencia")
}

// ============================================================
// CADASTROS DO TENANT: CATEGORIAS, FORNECEDORES, INSUMOS
// ============================================================

model Categoria {
  id       String        @id @default(cuid())
  tenantId String
  tipo     TipoCategoria
  nome     String
  ordem    Int           @default(0)

  insumos  Insumo[]
  produtos Produto[]

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@unique([tenantId, tipo, nome])
  @@map("categorias")
}

model Fornecedor {
  id          String   @id @default(cuid())
  tenantId    String
  nome        String
  telefone    String?
  observacoes String?
  ativo       Boolean  @default(true)
  createdAt   DateTime @default(now())

  insumos Insumo[]
  compras Compra[]

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@unique([tenantId, nome])
  @@map("fornecedores")
}

model Insumo {
  xicaraNaBase Decimal? @db.Decimal(12, 3)
  colherNaBase Decimal? @db.Decimal(12, 3)
  id                          String          @id @default(cuid())
  tenantId                    String
  nome                        String
  tipo                        TipoInsumo      @default(INGREDIENTE)
  categoriaId                 String?
  fornecedorPadraoId          String?
  alimentoReferenciaId        String?
  unidadeBase                 UnidadeMedida // G, ML ou UN
  // Embalagem de compra (na unidade base)
  embalagemQtde               Decimal         @db.Decimal(12, 3)
  embalagemPrecoCentavos      Int
  // Custo derivado: embalagemPrecoCentavos / embalagemQtde (centavos por unidade base)
  custoPorUnidadeBaseCentavos Decimal         @db.Decimal(14, 6)
  fatorCorrecao               Decimal         @default(1) @db.Decimal(6, 3) // peso bruto / peso líquido (>= 1)
  fatorCoccao                 Decimal         @default(1) @db.Decimal(6, 3) // peso cozido / peso cru
  baseNutricional             BaseNutricional @default(CRU)
  // Macros por 100 g/ml (override da referência)
  calorias                    Decimal?        @db.Decimal(10, 3)
  proteinas                   Decimal?        @db.Decimal(10, 3)
  carboidratos                Decimal?        @db.Decimal(10, 3)
  gorduras                    Decimal?        @db.Decimal(10, 3)
  fibras                      Decimal?        @db.Decimal(10, 3)
  sodioMg                     Decimal?        @db.Decimal(10, 3)
  alergenicos                 String[]        @default([])
  imagemRotuloUrl             String?
  estoqueMinimo               Decimal?        @db.Decimal(12, 3)
  ativo                       Boolean         @default(true)
  createdAt                   DateTime        @default(now())
  updatedAt                   DateTime        @updatedAt

  categoria          Categoria?             @relation(fields: [categoriaId], references: [id], onDelete: SetNull)
  fornecedorPadrao   Fornecedor?            @relation(fields: [fornecedorPadraoId], references: [id], onDelete: SetNull)
  alimentoReferencia AlimentoReferencia?    @relation(fields: [alimentoReferenciaId], references: [id], onDelete: SetNull)
  precosHistorico    InsumoPrecoHistorico[]
  receitaItens       ReceitaItem[]
  produtoItens       ProdutoItem[]
  estoque            EstoqueInsumo?
  movimentacoes      MovimentacaoEstoque[]
  compraItens        CompraItem[]
  listaComprasItens  ListaComprasItem[]

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@unique([tenantId, nome])
  @@index([tenantId, ativo])
  @@map("insumos")
}

model InsumoPrecoHistorico {
  unidadeBase UnidadeMedida?
  id                          String      @id @default(cuid())
  tenantId                    String
  insumoId                    String
  embalagemQtde               Decimal     @db.Decimal(12, 3)
  embalagemPrecoCentavos      Int
  custoPorUnidadeBaseCentavos Decimal     @db.Decimal(14, 6)
  origem                      OrigemPreco @default(MANUAL)
  registradoEm                DateTime    @default(now())

  insumo Insumo @relation(fields: [insumoId], references: [id], onDelete: Cascade)

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@index([tenantId, insumoId, registradoEm])
  @@map("insumos_preco_historico")
}

// ============================================================
// RECEITAS E PRODUTOS (FICHA TÉCNICA)
// ============================================================

model Receita {
  id                         String        @id @default(cuid())
  tenantId                   String
  nome                       String
  descricao                  String?
  modoPreparo                String?
  rendimentoQtde             Decimal       @db.Decimal(12, 3)
  rendimentoUnidade          UnidadeMedida // G, ML ou UN
  perdaPercent               Decimal       @default(0) @db.Decimal(5, 2)
  tempoPreparoMin            Int?
  validadeDias               Int?
  // Cache de custo (recalculado por serviço)
  custoTotalCentavos         Decimal       @default(0) @db.Decimal(14, 6)
  custoPorRendimentoCentavos Decimal       @default(0) @db.Decimal(14, 6)
  calculadoEm                DateTime?
  ativo                      Boolean       @default(true)
  createdAt                  DateTime      @default(now())
  updatedAt                  DateTime      @updatedAt

  itens           ReceitaItem[]
  usadaEmReceitas ReceitaItem[] @relation("SubReceita")
  produtoItens    ProdutoItem[]

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@unique([tenantId, nome])
  @@index([tenantId, ativo])
  @@map("receitas")
}

model ReceitaItem {
  id                String        @id @default(cuid())
  tenantId          String
  receitaId         String
  insumoId          String?
  subReceitaId      String? // CHECK: exatamente um entre insumoId e subReceitaId
  quantidade        Decimal       @db.Decimal(12, 3)
  unidade           UnidadeMedida
  quantidadeEhBruta Boolean       @default(true) // false = quantidade já líquida (aplica FC no custo)
  ordem             Int           @default(0)

  receita    Receita  @relation(fields: [receitaId], references: [id], onDelete: Cascade)
  insumo     Insumo?  @relation(fields: [insumoId], references: [id])
  subReceita Receita? @relation("SubReceita", fields: [subReceitaId], references: [id])

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@index([tenantId, receitaId])
  @@map("receita_itens")
}

model Produto {
  id                        String      @id @default(cuid())
  tenantId                  String
  nome                      String
  descricao                 String?
  tipo                      TipoProduto @default(OUTRO)
  categoriaId               String?
  imagemUrl                 String?
  rotuloUnidadeVenda        String      @default("un") // "un", "marmita", "caixa c/ 12"
  // Preço
  precoVendaCentavos        Int
  margemAlvoPercent         Decimal?    @db.Decimal(5, 2)
  precoManual               Boolean     @default(false) // true = produtor definiu preço diferente do sugerido
  // Operação
  tempoPreparoMin           Int?
  validadeDias              Int?
  capacidadeDiaria          Int? // limite padrão de unidades/dia
  destaque                  Boolean     @default(false)
  ativo                     Boolean     @default(true)
  // Cache de custo (centavos por unidade vendida)
  custoIngredientesCentavos Decimal     @default(0) @db.Decimal(14, 6)
  custoEmbalagemCentavos    Decimal     @default(0) @db.Decimal(14, 6)
  custoMaoDeObraCentavos    Decimal     @default(0) @db.Decimal(14, 6)
  custoIndiretoCentavos     Decimal     @default(0) @db.Decimal(14, 6)
  custoTotalCentavos        Decimal     @default(0) @db.Decimal(14, 6)
  precoSugeridoCentavos     Int         @default(0)
  custoCalculadoEm          DateTime?
  // Cache nutricional por unidade vendida (módulo NUTRICAO)
  exibirNutricional         Boolean     @default(false)
  pesoLiquidoG              Decimal?    @db.Decimal(12, 3)
  calorias                  Decimal?    @db.Decimal(10, 3)
  proteinas                 Decimal?    @db.Decimal(10, 3)
  carboidratos              Decimal?    @db.Decimal(10, 3)
  gorduras                  Decimal?    @db.Decimal(10, 3)
  fibras                    Decimal?    @db.Decimal(10, 3)
  sodioMg                   Decimal?    @db.Decimal(10, 3)
  ingredientesTexto         String? // lista para rótulo (gerada, editável)
  alergenicos               String[]    @default([])
  createdAt                 DateTime    @default(now())
  updatedAt                 DateTime    @updatedAt

  categoria       Categoria?              @relation(fields: [categoriaId], references: [id], onDelete: SetNull)
  itens           ProdutoItem[]
  cardapioItens   CardapioItem[]
  pedidoItens     PedidoItem[]
  producaoItens   OrdemProducaoItem[]
  assinaturaItens AssinaturaClienteItem[]
  estoque         EstoqueProduto?
  movimentacoes   MovimentacaoEstoque[]

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@unique([tenantId, nome])
  @@index([tenantId, ativo])
  @@map("produtos")
}

model ProdutoItem {
  id         String        @id @default(cuid())
  tenantId   String
  produtoId  String
  insumoId   String? // ingrediente ou embalagem
  receitaId  String? // CHECK: exatamente um entre insumoId e receitaId
  quantidade Decimal       @db.Decimal(12, 3) // para receita: em unidades do rendimento da receita
  unidade    UnidadeMedida
  ordem      Int           @default(0)

  produto Produto  @relation(fields: [produtoId], references: [id], onDelete: Cascade)
  insumo  Insumo?  @relation(fields: [insumoId], references: [id])
  receita Receita? @relation(fields: [receitaId], references: [id])

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@index([tenantId, produtoId])
  @@map("produto_itens")
}

model CustoIndireto {
  id                  String            @id @default(cuid())
  tenantId            String
  nome                String
  tipo                TipoCustoIndireto @default(FIXO)
  valorMensalCentavos Int
  ativo               Boolean           @default(true)

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@index([tenantId, ativo])
  @@map("custos_indiretos")
}

// ============================================================
// CARDÁPIO E VITRINE
// ============================================================

model Cardapio {
  sinalPercentual Int?
  id           String       @id @default(cuid())
  tenantId     String
  titulo       String
  tipo         TipoCardapio @default(SEMANA)
  dataInicio   DateTime     @db.Date
  dataFim      DateTime     @db.Date
  publicado    Boolean      @default(false)
  publicadoEm  DateTime?
  corteEm      DateTime? // limite para novos pedidos (instante UTC)
  mensagemTopo String?
  createdAt    DateTime     @default(now())
  updatedAt    DateTime     @updatedAt

  itens   CardapioItem[]
  pedidos Pedido[]

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@index([tenantId, publicado, dataInicio])
  @@map("cardapios")
}

model CardapioItem {
  id               String    @id @default(cuid())
  tenantId         String
  cardapioId       String
  produtoId        String
  data             DateTime? @db.Date // dia da semana a que o item se aplica (null = todo o período)
  precoCentavos    Int? // override do preço do produto neste cardápio
  limiteQuantidade Int? // capacidade deste item neste cardápio/dia
  ordem            Int       @default(0)

  cardapio Cardapio @relation(fields: [cardapioId], references: [id], onDelete: Cascade)
  produto  Produto  @relation(fields: [produtoId], references: [id])

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@unique([cardapioId, produtoId, data])
  @@index([tenantId, cardapioId])
  @@map("cardapio_itens")
}

// ============================================================
// CLIENTES
// ============================================================

model Cliente {
  id                  String        @id @default(cuid())
  tenantId            String
  nome                String
  telefone            String // E.164 normalizado
  email               String?
  documento           String?
  observacoes         String?
  origem              OrigemCliente @default(MANUAL)
  tags                String[]      @default([])
  consentimentoLgpdEm DateTime?
  aceitaMarketing     Boolean       @default(false)
  ativo               Boolean       @default(true)
  createdAt           DateTime      @default(now())
  updatedAt           DateTime      @updatedAt

  enderecos   ClienteEndereco[]
  perfil      ClientePerfilNutricional?
  pedidos     Pedido[]
  assinaturas AssinaturaCliente[]

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@unique([tenantId, telefone])
  @@index([tenantId, nome])
  @@map("clientes")
}

model ClienteEndereco {
  id          String  @id @default(cuid())
  tenantId    String
  clienteId   String
  apelido     String? // "Casa", "Trabalho"
  cep         String?
  logradouro  String
  numero      String?
  complemento String?
  bairro      String
  cidade      String
  uf          String
  referencia  String?
  padrao      Boolean @default(false)

  cliente Cliente @relation(fields: [clienteId], references: [id], onDelete: Cascade)

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@index([tenantId, clienteId])
  @@map("cliente_enderecos")
}

// Dado potencialmente sensível (saúde): exige consentimento específico (módulo NUTRICAO)
model ClientePerfilNutricional {
  id                      String    @id @default(cuid())
  tenantId                String
  clienteId               String    @unique
  objetivo                String? // "emagrecimento", "hipertrofia", "manutenção"
  pesoKg                  Decimal?  @db.Decimal(6, 2)
  alturaCm                Int?
  metaCalorias            Int?
  metaProteinaG           Int?
  metaCarboidratoG        Int?
  metaGorduraG            Int?
  restricoes              String[]  @default([])
  preferencias            String[]  @default([])
  observacoes             String?
  consentimentoSensivelEm DateTime?
  updatedAt               DateTime  @updatedAt

  cliente Cliente @relation(fields: [clienteId], references: [id], onDelete: Cascade)

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@index([tenantId])
  @@map("cliente_perfis_nutricionais")
}

// ============================================================
// PEDIDOS, PAGAMENTOS, ENTREGAS
// ============================================================

model Pedido {
  sinalPercentual Int @default(0)
  sinalCentavos Int @default(0)
  id                  String                @id @default(cuid())
  tenantId            String
  numero              Int // sequencial por tenant
  clienteId           String
  cardapioId          String?
  assinaturaId        String?
  canal               CanalPedido           @default(MANUAL)
  tipoEntrega         TipoEntrega           @default(RETIRADA)
  status              StatusPedido          @default(PENDENTE)
  statusPagamento     StatusPagamentoPedido @default(PENDENTE)
  dataEntrega         DateTime              @db.Date
  janelaInicio        String? // "11:30"
  janelaFim           String? // "12:30"
  enderecoEntrega     Json? // snapshot do endereço
  zonaEntregaId       String?
  subtotalCentavos    Int
  descontoCentavos    Int                   @default(0)
  descontoMotivo      String?
  taxaEntregaCentavos Int                   @default(0)
  totalCentavos       Int
  custoTotalCentavos  Int                   @default(0) // snapshot para margem
  observacoes         String?
  canceladoMotivo     String?
  canceladoEm         DateTime?
  criadoPorId         String? // userId (null = vitrine)
  publicToken         String                @unique // acompanhamento sem login
  createdAt           DateTime              @default(now())
  updatedAt           DateTime              @updatedAt

  cliente     Cliente            @relation(fields: [clienteId], references: [id])
  cardapio    Cardapio?          @relation(fields: [cardapioId], references: [id], onDelete: SetNull)
  assinatura  AssinaturaCliente? @relation(fields: [assinaturaId], references: [id], onDelete: SetNull)
  zonaEntrega ZonaEntrega?       @relation(fields: [zonaEntregaId], references: [id], onDelete: SetNull)
  itens       PedidoItem[]
  eventos     PedidoEvento[]
  pagamentos  Pagamento[]
  entrega     Entrega?

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@unique([tenantId, numero])
  @@index([tenantId, dataEntrega, status])
  @@index([tenantId, clienteId])
  @@index([tenantId, statusPagamento])
  @@map("pedidos")
}

model PedidoItem {
  id                    String  @id @default(cuid())
  tenantId              String
  pedidoId              String
  produtoId             String
  nomeSnapshot          String
  quantidade            Int
  precoUnitarioCentavos Int
  custoUnitarioCentavos Int     @default(0)
  totalCentavos         Int
  observacao            String?

  pedido  Pedido  @relation(fields: [pedidoId], references: [id], onDelete: Cascade)
  produto Produto @relation(fields: [produtoId], references: [id])

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@index([tenantId, pedidoId])
  @@index([tenantId, produtoId])
  @@map("pedido_itens")
}

model PedidoEvento {
  id             String           @id @default(cuid())
  tenantId       String
  pedidoId       String
  tipo           TipoEventoPedido
  statusAnterior StatusPedido?
  statusNovo     StatusPedido?
  descricao      String?
  userId         String?
  createdAt      DateTime         @default(now())

  pedido Pedido @relation(fields: [pedidoId], references: [id], onDelete: Cascade)

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@index([tenantId, pedidoId, createdAt])
  @@map("pedido_eventos")
}

model Pagamento {
  id              String          @id @default(cuid())
  tenantId        String
  pedidoId        String
  metodo          MetodoPagamento
  valorCentavos   Int
  status          StatusPagamento @default(PENDENTE)
  gatewayId       String?
  pixCopiaCola    String?
  pixExpiraEm     DateTime?
  pagoEm          DateTime?
  registradoPorId String?
  createdAt       DateTime        @default(now())

  pedido Pedido @relation(fields: [pedidoId], references: [id], onDelete: Cascade)

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@index([tenantId, pedidoId])
  @@index([gatewayId])
  @@map("pagamentos")
}

model ContadorSequencial {
  tenantId  String
  chave     String // ex.: "pedido"
  valor     Int      @default(0)
  updatedAt DateTime @updatedAt

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@id([tenantId, chave])
  @@map("contadores_sequenciais")
}

model ZonaEntrega {
  id                   String   @id @default(cuid())
  tenantId             String
  nome                 String
  bairros              String[] @default([])
  taxaCentavos         Int
  pedidoMinimoCentavos Int?
  prazoMinutos         Int?
  ativo                Boolean  @default(true)

  pedidos Pedido[]

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@index([tenantId, ativo])
  @@map("zonas_entrega")
}

model Entrega {
  id                     String        @id @default(cuid())
  tenantId               String
  pedidoId               String        @unique
  entregadorMembershipId String?
  status                 StatusEntrega @default(AGUARDANDO)
  ordemRota              Int?
  saiuEm                 DateTime?
  entregueEm             DateTime?
  observacao             String?

  pedido Pedido @relation(fields: [pedidoId], references: [id], onDelete: Cascade)

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@index([tenantId, status])
  @@map("entregas")
}

// ============================================================
// ASSINATURAS DE CLIENTE (PEDIDOS RECORRENTES) — módulo ASSINATURAS
// ============================================================

model AssinaturaCliente {
  id               String               @id @default(cuid())
  tenantId         String
  clienteId        String
  nome             String
  frequencia       FrequenciaAssinatura @default(SEMANAL)
  diasSemana       Int[]                @default([]) // 0 = domingo ... 6 = sábado
  tipoEntrega      TipoEntrega          @default(RETIRADA)
  enderecoId       String?
  janelaInicio     String?
  janelaFim        String?
  ativa            Boolean              @default(true)
  inicioEm         DateTime             @db.Date
  fimEm            DateTime?            @db.Date
  proximaGeracaoEm DateTime?            @db.Date
  createdAt        DateTime             @default(now())
  updatedAt        DateTime             @updatedAt

  cliente Cliente                 @relation(fields: [clienteId], references: [id], onDelete: Cascade)
  itens   AssinaturaClienteItem[]
  pedidos Pedido[]

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@index([tenantId, ativa, proximaGeracaoEm])
  @@map("assinaturas_cliente")
}

model AssinaturaClienteItem {
  id           String @id @default(cuid())
  tenantId     String
  assinaturaId String
  produtoId    String
  quantidade   Int

  assinatura AssinaturaCliente @relation(fields: [assinaturaId], references: [id], onDelete: Cascade)
  produto    Produto           @relation(fields: [produtoId], references: [id])

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@map("assinatura_cliente_itens")
}

// ============================================================
// PRODUÇÃO E COMPRAS
// ============================================================

model OrdemProducao {
  id          String              @id @default(cuid())
  tenantId    String
  data        DateTime            @db.Date
  status      StatusOrdemProducao @default(ABERTA)
  observacoes String?
  createdAt   DateTime            @default(now())
  updatedAt   DateTime            @updatedAt

  itens         OrdemProducaoItem[]
  listasCompras ListaCompras[]

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@unique([tenantId, data])
  @@map("ordens_producao")
}

model OrdemProducaoItem {
  id              String @id @default(cuid())
  tenantId        String
  ordemProducaoId String
  produtoId       String
  qtdePlanejada   Int
  qtdeProduzida   Int    @default(0)
  consumoUnitario Json?

  ordem   OrdemProducao @relation(fields: [ordemProducaoId], references: [id], onDelete: Cascade)
  produto Produto       @relation(fields: [produtoId], references: [id])

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@unique([ordemProducaoId, produtoId])
  @@map("ordem_producao_itens")
}

model ListaCompras {
  id                    String             @id @default(cuid())
  tenantId              String
  ordemProducaoId       String?
  titulo                String
  periodoDe             DateTime           @db.Date
  periodoAte            DateTime           @db.Date
  status                StatusListaCompras @default(RASCUNHO)
  custoEstimadoCentavos Int                @default(0)
  incluirPendentes      Boolean            @default(false) // critério congelado na geração
  versao                Int                @default(1) // por tenant, período e critério (ADR 0015)
  pedidosSnapshot       Json               @default("[]") // pedidos considerados: id, número, status, data e itens
  createdAt             DateTime           @default(now())
  updatedAt             DateTime           @updatedAt

  ordemProducao OrdemProducao?     @relation(fields: [ordemProducaoId], references: [id], onDelete: SetNull)
  itens         ListaComprasItem[]
  compras       Compra[]

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@index([tenantId, periodoDe])
  @@map("listas_compras")
}

model ListaComprasItem {
  id                    String        @id @default(cuid())
  tenantId              String
  listaId               String
  insumoId              String
  unidade               UnidadeMedida // unidade base do insumo
  qtdeNecessaria        Decimal       @db.Decimal(12, 3) // bruta, já com FC
  qtdeEmEstoque         Decimal       @default(0) @db.Decimal(12, 3)
  qtdeComprar           Decimal       @db.Decimal(12, 3)
  embalagemQtdeSnapshot Decimal       @db.Decimal(12, 3)
  embalagemPrecoCentavosSnapshot Int
  embalagensComprar     Int           @default(0)
  custoEstimadoCentavos Int           @default(0)
  nomeSnapshot          String        // textos congelados (ADR 0015)
  categoriaSnapshot     String?
  fornecedorSnapshot    String?
  comprado              Boolean       @default(false)

  lista  ListaCompras @relation(fields: [listaId, tenantId], references: [id, tenantId], onDelete: Cascade)
  insumo Insumo       @relation(fields: [insumoId], references: [id])

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@unique([listaId, insumoId])
  @@map("lista_compras_itens")
}

// ============================================================
// ESTOQUE E COMPRAS REGISTRADAS — módulo ESTOQUE
// ============================================================

model EstoqueInsumo {
  id         String   @id @default(cuid())
  tenantId   String
  insumoId   String   @unique
  qtdeAtual  Decimal  @default(0) @db.Decimal(12, 3)
  qtdeMinima Decimal  @default(0) @db.Decimal(12, 3)
  updatedAt  DateTime @updatedAt

  insumo Insumo @relation(fields: [insumoId], references: [id], onDelete: Cascade)

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@index([tenantId])
  @@map("estoque_insumos")
}

model EstoqueProduto {
  id         String   @id @default(cuid())
  tenantId   String
  produtoId  String   @unique
  qtdeAtual  Int      @default(0)
  qtdeMinima Int      @default(0)
  updatedAt  DateTime @updatedAt

  produto Produto @relation(fields: [produtoId], references: [id], onDelete: Cascade)

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@index([tenantId])
  @@map("estoque_produtos")
}

model MovimentacaoEstoque {
  id              String           @id @default(cuid())
  tenantId        String
  tipoItem        TipoItemEstoque
  insumoId        String? // CHECK: exatamente um entre insumoId e produtoId
  produtoId       String?
  tipo            TipoMovimentacao
  quantidade      Decimal          @db.Decimal(12, 3)
  saldoAnterior   Decimal          @db.Decimal(12, 3)
  saldoAtual      Decimal          @db.Decimal(12, 3)
  motivo          String?
  pedidoId        String?
  compraId        String?
  ordemProducaoId String?
  userId          String?
  createdAt       DateTime         @default(now())

  insumo  Insumo?  @relation(fields: [insumoId], references: [id])
  produto Produto? @relation(fields: [produtoId], references: [id])

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@index([tenantId, createdAt])
  @@index([tenantId, insumoId])
  @@index([tenantId, produtoId])
  @@map("movimentacoes_estoque")
}

model Compra {
  id             String   @id @default(cuid())
  tenantId       String
  fornecedorId   String?
  listaComprasId String?
  data           DateTime @db.Date
  totalCentavos  Int
  comprovanteUrl String?
  observacoes    String?
  createdAt      DateTime @default(now())

  fornecedor   Fornecedor?   @relation(fields: [fornecedorId], references: [id], onDelete: SetNull)
  listaCompras ListaCompras? @relation(fields: [listaComprasId], references: [id], onDelete: SetNull)
  itens        CompraItem[]

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@index([tenantId, data])
  @@map("compras")
}

model CompraItem {
  id                 String  @id @default(cuid())
  tenantId           String
  compraId           String
  insumoId           String
  quantidade         Decimal @db.Decimal(12, 3) // na unidade base do insumo
  precoTotalCentavos Int
  atualizaCusto      Boolean @default(true)

  compra Compra @relation(fields: [compraId], references: [id], onDelete: Cascade)
  insumo Insumo @relation(fields: [insumoId], references: [id])

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@map("compra_itens")
}

// ============================================================
// FINANCEIRO LEVE — módulo FINANCEIRO
// ============================================================

model LancamentoFinanceiro {
  id            String         @id @default(cuid())
  tenantId      String
  tipo          TipoLancamento
  categoria     String
  descricao     String?
  valorCentavos Int
  data          DateTime       @db.Date
  pago          Boolean        @default(true)
  pedidoId      String?
  compraId      String?
  createdAt     DateTime       @default(now())

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@index([tenantId, data])
  @@map("lancamentos_financeiros")
}

// ============================================================
// NOTIFICAÇÕES E AUDITORIA
// ============================================================

model ModeloMensagem {
  id       String            @id @default(cuid())
  tenantId String
  evento   EventoNotificacao
  canal    CanalNotificacao  @default(WHATSAPP)
  texto    String // variáveis: {{cliente}}, {{numero}}, {{negocio}}, {{total}}, {{link}}
  ativo    Boolean           @default(true)

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@unique([tenantId, evento, canal])
  @@map("modelos_mensagem")
}

model NotificacaoLog {
  id        String            @id @default(cuid())
  tenantId  String
  pedidoId  String?
  clienteId String?
  evento    EventoNotificacao
  canal     CanalNotificacao
  destino   String
  status    StatusNotificacao @default(PENDENTE)
  erro      String?
  enviadaEm DateTime?
  createdAt DateTime          @default(now())

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@index([tenantId, pedidoId])
  @@index([status])
  @@map("notificacoes_log")
}

model AuditLog {
  id         String   @id @default(cuid())
  tenantId   String
  userId     String?
  entidade   String // "Pedido", "Produto", ...
  entidadeId String
  acao       String // "CRIAR", "ATUALIZAR", "EXCLUIR", "DESCONTO", "CANCELAR"
  antes      Json?
  depois     Json?
  createdAt  DateTime @default(now())

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@index([tenantId, entidade, entidadeId])
  @@index([tenantId, createdAt])
  @@map("audit_logs")
}
```

### 9.4 Constraints e índices adicionais (SQL de migration)

```sql
-- Exatamente uma origem por item
ALTER TABLE receita_itens ADD CONSTRAINT receita_itens_origem_chk
  CHECK (("insumoId" IS NOT NULL)::int + ("subReceitaId" IS NOT NULL)::int = 1);

ALTER TABLE produto_itens ADD CONSTRAINT produto_itens_origem_chk
  CHECK (("insumoId" IS NOT NULL)::int + ("receitaId" IS NOT NULL)::int = 1);

ALTER TABLE movimentacoes_estoque ADD CONSTRAINT mov_estoque_item_chk
  CHECK (("insumoId" IS NOT NULL)::int + ("produtoId" IS NOT NULL)::int = 1);

-- Fator de correção nunca abaixo de 1
ALTER TABLE insumos ADD CONSTRAINT insumos_fc_chk CHECK ("fatorCorrecao" >= 1);

-- Receita não pode referenciar a si mesma (ciclos maiores validados no serviço)
ALTER TABLE receita_itens ADD CONSTRAINT receita_itens_self_chk
  CHECK ("subReceitaId" IS NULL OR "subReceitaId" <> "receitaId");

-- CardapioItem: o @@unique([cardapioId, produtoId, data]) NÃO impede duplicata quando data é NULL
-- (no Postgres, NULLs são distintos). Garantir no service, dentro da transação de gravação.
-- Não criar índice parcial só em SQL: o `prisma migrate` tenta removê-lo na migration seguinte.

-- Numeração de pedido por tenant (dentro da transação de criação)
-- INSERT INTO contadores_sequenciais ("tenantId", chave, valor) VALUES ($1, 'pedido', 1)
-- ON CONFLICT ("tenantId", chave) DO UPDATE SET valor = contadores_sequenciais.valor + 1
-- RETURNING valor;
```

### 9.5 Seeds

- `PlanoSaas`: `gratis`, `essencial`, `pro` (valores na seção 13, **hipótese**).
- `AlimentoReferencia`: importação da tabela TACO (ou equivalente) com licença verificada.
- `ModeloMensagem` padrão por evento, copiados para o tenant no onboarding.
- Categorias padrão por tipo de operação.

---

## 10. Regras de negócio e cálculos

Todo o código desta seção vive em `lib/domain/` e tem testes unitários com casos numéricos fixos.

### 10.1 Conversão de unidades

- Unidade base do insumo: `G`, `ML` ou `UN`.
- `KG → G` (× 1000) e `L → ML` (× 1000). Conversões **entre** massa, volume e unidade **não existem** por padrão.
- Para insumos que o produtor mede em colher ou xícara, o cadastro registra a equivalência por insumo (ex.: 1 xícara de farinha = 120 g). A receita grava a quantidade convertida para a unidade base ([ADR 0022](decisoes/0022-fornecedores-custos-e-medidas.md)).

### 10.2 Custo do insumo

```text
custoPorUnidadeBase = embalagemPrecoCentavos / embalagemQtde      (centavos por g, ml ou un)
```

Ao alterar embalagem ou preço: grava novo valor no `Insumo`, insere `InsumoPrecoHistorico` e dispara recálculo dos produtos e receitas impactados (RF-214).

### 10.3 Item de receita

```text
qtdeBruta     = quantidadeEhBruta ? quantidade : quantidade × fatorCorrecao
custoItem     = qtdeBruta(unidade base) × custoPorUnidadeBase
qtdeLiquida   = quantidadeEhBruta ? quantidade / fatorCorrecao : quantidade
pesoCozido    = qtdeLiquida × fatorCoccao            (só quando o insumo tem FCoc)
```

### 10.4 Receita

```text
custoTotal              = Σ custoItem  (insumos + sub-receitas)
rendimentoUtil          = rendimentoQtde × (1 − perdaPercent/100)
custoPorRendimento      = custoTotal / rendimentoUtil
```

O rendimento real da cozinha (#204) não altera essa fórmula sozinho: a média dos últimos N lotes só entra na ficha depois de confirmação, e então custo e nutrição são recalculados.

Sub-receita como item: `custoItem = quantidadeNaUnidadeDoRendimento × custoPorRendimentoDaSubReceita`. Profundidade máxima de 1 nível no MVP; ciclos são rejeitados na gravação.

### 10.5 Produto

```text
custoIngredientes = Σ custo dos ProdutoItem de insumos INGREDIENTE e de receitas
custoEmbalagem    = Σ custo dos ProdutoItem de insumos EMBALAGEM
custoMaoDeObra    = (tempoPreparoMin / 60) × custoHoraMaoDeObra
custoDireto       = custoIngredientes + custoEmbalagem + custoMaoDeObra
custoIndireto     = Σ CustoIndiretoValor vigente no mês / volumeMensalEstimado     (por unidade vendida)
custoTotal        = custoDireto + custoIndireto
```

RF-207 soma os valores vigentes no mês dos custos indiretos ativos. Ao alterar um custo, a vigência ou o volume mensal, recalcula o custo e preço sugerido dos produtos ativos ([ADR 0022](decisoes/0022-fornecedores-custos-e-medidas.md), [ADR 0075](decisoes/0075-custos-indiretos-e-fechamento.md)). O CRUD fica em Financeiro; o fechamento do período (RF-906) usa custo direto dos pedidos e indiretos por competência, sem dupla contagem.

### 10.6 Preço sugerido e margem

```text
somaPercentuais = margemAlvo% + taxaPagamento% + imposto%        (deve ser < 100)
precoSugerido   = custoTotal / (1 − somaPercentuais/100)
precoSugerido   = arredondar(precoSugerido, ArredondamentoPreco)

margemReal%     = (preco × (1 − (taxaPagamento% + imposto%)/100) − custoTotal) / preco × 100
lucroUnitario   = preco × (1 − (taxaPagamento% + imposto%)/100) − custoTotal
```

Regras de UX:

- Mostrar sempre **custo**, **preço praticado**, **margem real** e **lucro por unidade**.
- Alertar em vermelho quando `margemReal < 0` e em âmbar quando abaixo de 50% da margem alvo.
- "Aplicar preço sugerido" é uma ação explícita; nunca altera preço automaticamente quando `precoManual = true`.
- Se `somaPercentuais ≥ 100`, bloquear o cálculo com mensagem clara.

### 10.7 Nutrição (módulo NUTRICAO)

Para cada item com macros (por 100 g/ml, efetivo = valor do insumo, ou da referência se vazio):

```text
fator           = qtdeLiquida / 100
macrosItem      = macrosPor100 × fator
macrosProduto   = Σ macrosItem
porPorção       = macrosProduto          (unidade vendida = porção)
por100gPronto   = macrosProduto / pesoFinalG × 100
pesoFinalG      = Σ pesoCozido (ou qtdeLiquida quando não há FCoc)
```

Regras:

- Se `baseNutricional` do insumo é `COZIDO` ou `PRONTO`, **não** aplicar fator de cocção sobre os macros; usar o peso cozido informado.
- Insumo sem macros: produto fica com cálculo **incompleto** e a UI sinaliza quais insumos faltam.
- Alergênicos do produto = união dos alergênicos dos insumos (editável).
- Tabela nutricional na etiqueta é um **cálculo estimado**; a UI deve dizer isso e o produtor assume a responsabilidade pelo rótulo.

### 10.8 Pedido

**Totais:**

```text
subtotal = Σ (quantidade × precoUnitario)
total    = subtotal − desconto + taxaEntrega
```

- Preço unitário: preço do `CardapioItem` (override) ou do `Produto` no momento da criação.
- `PedidoItem` guarda `nomeSnapshot`, `precoUnitarioCentavos` e `custoUnitarioCentavos` (snapshot).
- `Pedido.custoTotalCentavos = Σ (quantidade × custoUnitario)`; margem do pedido = total − taxa de entrega − taxas de pagamento − custo.

**Desconto:**

- Percentual ou valor. Acima de `limiteDescontoPercent` exige papel Dono ou Gerente. Sempre com motivo e registro em `AuditLog`.

**Validações no checkout público:**

- Respeitar o **prazo limite** da data de entrega, calculado por uma única função `prazoLimite(dataEntrega, tenant, cardapio)` em `lib/domain/`, no fuso do tenant. O prazo é o **mais cedo** entre:
  - `Cardapio.corteEm`, quando definido (override do cardápio);
  - a véspera da entrega às `Tenant.horarioCorte`, quando definido;
  - o início do dia da entrega menos `antecedenciaMinimaHoras`.
  O pedido é aceito se `agora ≤ prazoLimite`. A tela de configurações mostra um exemplo do prazo resultante.
- Respeitar `pedidoMinimoCentavos`.
- Respeitar capacidade: `limiteQuantidade` do item e `capacidadeDiaria` do produto, descontando **todos os pedidos não cancelados** da data (inclusive `PENDENTE`, que reserva capacidade até ser confirmado ou cancelado). A checagem roda em transação com `pg_advisory_xact_lock` por `(tenantId, produtoId, data)` para evitar sobrevenda em pedidos simultâneos.
- Telefone normalizado e consentimento registrado.
- Idempotência por `Idempotency-Key` para evitar pedido duplicado em duplo clique.

### 10.9 Máquina de estados do pedido

Fluxo operacional sugerido (a UI destaca o próximo passo natural). **Transições entre status do fluxo são livres** para qualquer membro autenticado ([ADR 0042](decisoes/0042-kanban-padrao-e-transicoes-livres.md)); o kanban é a visão padrão de `/pedidos`.

```mermaid
stateDiagram-v2
  [*] --> PENDENTE
  PENDENTE --> CONFIRMADO
  PENDENTE --> CANCELADO
  CONFIRMADO --> EM_PRODUCAO
  CONFIRMADO --> CANCELADO
  EM_PRODUCAO --> PRONTO
  EM_PRODUCAO --> CANCELADO
  PRONTO --> SAIU_PARA_ENTREGA
  PRONTO --> ENTREGUE
  SAIU_PARA_ENTREGA --> ENTREGUE
  PRONTO --> CANCELADO
  ENTREGUE --> [*]
  CANCELADO --> [*]
```

| Situação | Efeitos |
| --- | --- |
| Entrar em `PRONTO` / `SAIU_PARA_ENTREGA` / `ENTREGUE` vindo de status anterior | Baixa de estoque de produto pronto (se ESTOQUE ativo); evento; notificação quando aplicável |
| Sair desse conjunto (voltar ou cancelar) | Estorno da baixa registrada |
| Destino `SAIU_PARA_ENTREGA` | Cria/atualiza `Entrega` em rota |
| Destino `ENTREGUE` com tipo entrega | Conclui `Entrega` |
| Voltar de rota/entregue para status pré-rota | `Entrega` volta a `AGUARDANDO` |
| Reabrir `ENTREGUE` | Auditoria `REABRIR` |
| Cancelar (até `PRONTO`) | Motivo obrigatório via `/cancelar`; reverte estoque; libera capacidade |

- Toda transição grava `PedidoEvento` (quem e quando) e, quando aplicável, uma `NotificacaoLog`.
- `CANCELADO` é terminal (sem reabertura; corrigir duplicando o pedido, RF-408). Identidade de status e pedido já cancelado retornam 409 em português.
- O diagrama acima é o caminho operacional sugerido; saltos e retrocessos livres são aceitos (ADR 0042). A ADR 0012 permanece como histórico do retrocesso auditado.

### 10.10 Pagamento do pedido

`statusPagamento` é derivado dos `Pagamento` confirmados:

```text
somaConfirmada = Σ valor (status CONFIRMADO)
PAGO       se somaConfirmada ≥ total
PARCIAL    se 0 < somaConfirmada < total
PENDENTE   se somaConfirmada = 0
ESTORNADO  se todos os pagamentos foram estornados
```

No MVP o produtor registra o pagamento manualmente. Na Fase 2, o webhook do gateway confirma o Pix automaticamente (idempotente).

### 10.11 Produção do dia e lista de compras

```text
1. Selecionar pedidos com dataEntrega no período e status ∈ {CONFIRMADO, EM_PRODUCAO, PRONTO}
   (opção para incluir PENDENTE)
2. produção[produto] = Σ quantidade dos PedidoItem
3. Explosão (recursiva, com 1 nível de sub-receita), sempre em quantidade BRUTA:
     para cada produto, para cada ProdutoItem:
       insumo     → necessidade[insumo] += quantidade × produção
                    (ProdutoItem de insumo já é bruto conforme D30: NÃO reaplicar FC)
       receita    → fator = quantidade / rendimentoUtil
                    para cada ReceitaItem: necessidade[insumo] += qtdeBruta × fator × produção
                    (qtdeBruta da seção 10.3 já inclui o FC: NÃO reaplicar)
4. qtdeComprar = max(0, necessidade - saldo de estoque); saldo = 0 se ESTOQUE inativo
5. embalagens = ceil(qtdeComprar / embalagemQtde)
6. custoEstimado = embalagens × embalagemPreco
```

A lista representa necessidade planejada, não quantidade efetivamente produzida. Ao gerar, congelar período, IDs e quantidades dos pedidos considerados, inclusão ou não de pendentes, quantidade bruta necessária, saldo de estoque, quantidade a comprar, unidade, quantidade e preço da embalagem, embalagens a comprar e custo estimado por item. A lista não muda após alteração de pedido, receita, saldo, embalagem ou preço. Para o mesmo período, abrir a lista existente mais recente; **Gerar nova lista** cria outra versão, sem substituir a anterior nem suas marcações. Marcar comprado altera apenas esse estado.

Na receita, `quantidadeEhBruta = false` aplica FC uma vez; `true` usa a quantidade informada. Cada sub-receita segue a mesma regra nos próprios itens. Insumo direto de produto já é bruto.

**Agrupamento por fornecedor (#199).** A lista alterna entre categoria e fornecedor. O agrupamento por fornecedor usa o retrato congelado da versão e deixa **Sem fornecedor** ao final. Texto e PDF seguem o agrupamento escolhido. Custos continuam só para Dono e Gerente. No topo da Produção, **Gerar lista da semana** usa o atalho de período da semana. [ADR 0102](decisoes/0102-compras-por-fornecedor.md).

**Preparo por receita (#198).** A visão **Por receita** consolida, no período, a quantidade necessária de cada receita e sub-receita, o rendimento útil, as fornadas e a sobra. Receita compartilhada entra uma vez. A mesma lista aparece na folha impressa e no modo foco. Não há campo de custo. [ADR 0116](decisoes/0116-preparo-consolidado-por-receita.md).

**Estoque manual e compra registrada (RF-801, RF-802, RF-804).** Com Estoque ativo, o saldo é mantido na unidade base. A compra cria entradas no momento da confirmação do recebimento (RF-808). Quando o operador marca a atualização de custo, o valor e a quantidade recebidos determinam o custo unitário e o preço equivalente da embalagem cadastrada. A quantidade da embalagem é preservada. A atualização afeta listas geradas depois da alteração e conserva o preço de venda até aplicação explícita. Veja [revisão de estoque e compras](revisao-estoque-e-compras.md).

**Saldo na lista (RF-504/801).** Cada versão registra o saldo usado para estimar a compra. Insumos cobertos ficam disponíveis para conferência, fora do checklist e dos compartilhamentos. Uma lista totalmente coberta é concluída na geração. [ADR 0027](decisoes/0027-estoque-na-lista-de-compras.md).

**Ordem de produção (RF-505/803).** Com Estoque ativo, a ordem diária congela o consumo bruto por produto. A baixa usa as quantidades produzidas e soma o consumo por insumo. A conclusão e as movimentações são atômicas e preservam os estados dos pedidos. Consulte o [ADR 0025](decisoes/0025-ordens-de-producao.md). **RF-510:** com Estoque, a Produção pode gerar de uma vez as ordens diárias dos dias de um período de até 7 dias (idempotente; dias sem plano e falhas entram no resumo). Consulte o [ADR 0073](decisoes/0073-ordens-de-producao-do-periodo.md). **Modo foco (#150):** tela cheia de um dia no grupo `(folha)`, com −/+ e “Marcar como pronto”; a baixa só na conclusão confirmada; sem Estoque usa a marcação leve (RF-509). Consulte o [ADR 0074](decisoes/0074-modo-foco-de-producao.md).

**Produtos prontos (RF-805/408).** O controle começa com o primeiro lançamento ou a definição do mínimo. A conclusão de produção credita o saldo. O pedido dá baixa ao ficar pronto e estorna a baixa registrada ao voltar para Em produção ou ao cancelar, com Estoque ativo. Consulte o [ADR 0026](decisoes/0026-estoque-de-produtos-prontos.md).

**Lotes e validade (RF-807).** O saldo total soma os lotes. Baixas de produção e pedidos consomem primeiro o lote vigente com menor validade. Lotes sem validade são usados por último. Saldos vencidos ficam disponíveis para baixa manual. A validade inclui o próprio dia e usa o fuso do negócio. O estorno repõe o lote original. [ADR 0061](decisoes/0061-lotes-e-validade-no-estoque.md).

### 10.12 Assinaturas de cliente (Fase 2)

- Dono, Gerente ou Atendente cria e administra a assinatura, em linha com o acesso atual a clientes e pedidos. O cliente não gerencia a assinatura diretamente no primeiro corte.
- Uma rotina diária avalia a próxima ocorrência de cada assinatura ativa, dentro da vigência e respeitando o fuso, prazo de corte e antecedência mínima do negócio. A data vencida que já não puder ser atendida é pulada com aviso, sem pedido atrasado.
- Frequências: semanal nos dias selecionados; quinzenal a cada duas semanas nos dias selecionados, ancorada na data de início; mensal uma vez por mês no dia do mês da data de início (ajustado ao último dia do mês quando necessário). Para semanal e quinzenal, é obrigatório selecionar ao menos um dia da semana.
- Cada ocorrência gera no máximo um pedido `PENDENTE`, com `canal = ASSINATURA`, cliente, data, entrega/retirada, endereço e janela definidos na assinatura. O pedido segue o fluxo usual de confirmação, produção, entrega, pagamento e cancelamento.
- A geração usa preços vigentes e snapshots comuns do pedido. Alterações posteriores na assinatura, no endereço ou no produto não alteram pedidos já gerados.
- Se um produto estiver inativo ou indisponível na data, ele é omitido e o produtor recebe um aviso. Se nenhum item puder ser incluído, não se cria pedido vazio; a ocorrência fica registrada como não gerada e o produtor é avisado.
- A geração não cria pedido em dia fechado ou bloqueado, nem quando o teto de pedidos ou de unidades do dia seria ultrapassado (RF-416). O motivo entra no histórico da recorrência.
- Pular uma ocorrência é uma ação do produtor e não altera a frequência das seguintes. Pausar bloqueia novas gerações; retomar agenda a próxima data futura. Cliente poderá controlar a assinatura em fase posterior.
- Cancelar ou encerrar a assinatura impede novas ocorrências e preserva pedidos já gerados. A data final vencida encerra a assinatura.
- Cada pedido gerado conta nos limites do plano (RF-007). Se o limite impedir a criação, a ocorrência fica pendente de reprocessamento, com aviso ao produtor; se o prazo operacional passar antes da regularização, a ocorrência é pulada e avisada.
- A geração é idempotente e protegida contra concorrência pela chave `(assinaturaId, dataEntrega)`. Registra também ocorrências puladas e não geradas, com motivo, para evitar repetição silenciosa.

Detalhes dos cenários e critérios de aceite estão em [`docs/sdd/2026-12-04-assinaturas-clientes/spec.md`](sdd/2026-12-04-assinaturas-clientes/spec.md). Consulte a [ADR 0057](decisoes/0057-geracao-de-pedidos-recorrentes.md) para a janela de geração e os avisos.

### 10.13 Limites do plano

- Contadores: pedidos no mês, produtos ativos e membros.
- Ao atingir 80%, aviso; ao atingir 100%, bloqueio **somente de criação** (nunca de leitura nem do acompanhamento de pedidos existentes).
- Tenant suspenso: leitura e exportação liberadas, criação bloqueada, vitrine pública mostra aviso de indisponibilidade.

### 10.14 Pacotes pré-pagos (RF-415)

- `ModeloPacote` define nome, quantidade de unidades, preço em centavos, validade opcional em dias e elegibilidade (produtos e/ou categorias). Soft delete por `ativo = false`.
- Venda cria `PacoteCliente` com snapshot (quantidade, preço, elegíveis, `venceEm` no fuso do tenant) e `PagamentoPacote` confirmado. O valor pago é **recebido antecipado**, não receita do período.
- Saldo = unidades do pacote − Σ consumos não estornados. Status derivado: `ATIVO`, `ESGOTADO`, `VENCIDO` ou `CANCELADO`.
- No pedido manual, itens elegíveis podem abater unidades. O valor unitário apropriado usa divisão inteira; o **último** consumo do pacote absorve o resto dos centavos para a soma fechar o preço. Unidades abatidas entram em `Pedido.pagoComPacoteCentavos` e no total do pedido pelo valor apropriado; o restante do item segue cobrado normalmente.
- Item não elegível ou pacote de outro cliente/tenant/vencido: a API recusa com 422. Saldo insuficiente abate o que houver.
- Cancelar o pedido estorna `ConsumoPacote` e devolve unidades (auditado). Não há estorno automático do `PagamentoPacote` no cancelamento do pedido.
- Alertas em Hoje: pacotes que vencem em até 7 dias ou com saldo ≤ 2.
- Papéis: Dono/Gerente gerenciam modelos; Dono/Gerente/Atendente vendem e abatem; Cozinha/Entregador sem acesso às rotas nem aos valores.
- Detalhes em [ADR 0081](decisoes/0081-pacotes-prepagos.md).

### 10.15 Agenda de encomendas (RF-416)

- `Tenant.diasFuncionamento` guarda os dias da semana (0 = domingo … 6 = sábado). O padrão é a semana inteira. Dia fora dessa lista é **fechado**.
- `BloqueioAgenda` cobre um intervalo civil inclusivo (`inicio` e `fim` em `@db.Date`) com motivo. Intervalos do mesmo tenant não se sobrepõem; a validação roda no serviço. Dia dentro de um bloqueio é **bloqueado**, mesmo que o dia da semana esteja aberto.
- Capacidade total do dia é opcional e independente: `capacidadePedidosDia` (encomendas não canceladas) e `capacidadeUnidadesDia` (soma das quantidades dos itens). Campo vazio significa “sem teto”. Capacidade por categoria fica fora desta entrega.
- Sobrescrita pontual de capacidade (`CapacidadeDia`) fica para issue filha.
- Situação do dia, nesta ordem: `BLOQUEADO`, `FECHADO`, `LOTADO` (pedidos ou unidades no teto, ou algum produto com `capacidadeDiaria` esgotada), `QUASE_CHEIO` (ocupação ≥ 80% de um teto configurado), `LIVRE`.
- Contagem do calendário ignora pedidos `CANCELADO`. Unidades somam `PedidoItem.quantidade`.
- Pedido manual e edição **avisam** quando a data está fechada ou bloqueada, quando o teto do dia ou a `capacidadeDiaria` de um produto seriam ultrapassados, ou quando o prazo (`prazoLimite`) já passou. O salvamento só segue com `aceitarAvisos: true` e grava `PedidoEvento` do tipo `CAPACIDADE` descrevendo o aceite.
- Recorrência **não gera** em dia fechado ou bloqueado e **não gera** quando o pedido ultrapassaria o teto de pedidos ou de unidades. O motivo fica no histórico (`NAO_GERADO`) visível no painel de recorrências. Capacidade diária do produto continua omitindo só o item, como no RF-411.
- Dono, Gerente e Atendente operam a agenda; Cozinha vê a agenda sem faturamento; Entregador não acessa. Só Dono e Gerente alteram funcionamento e bloqueios.
- O assistente inclui a situação do dia em `consultaHoje`, sem escrita.
- Detalhes em [ADR 0082](decisoes/0082-agenda-aviso-capacidade.md).

---

## 11. API

### 11.1 Convenções

- Rotas autenticadas em `app/api/v1/...`; vitrine em `app/api/public/[slug]/...`; webhooks em `app/api/webhooks/...`; cron em `app/api/cron/...` (protegidas por `CRON_SECRET`).
- Sessão por cookies `httpOnly` (seção 8.3); `tenantId` e papel vêm da sessão, nunca do body.
- Entrada validada com Zod; erros no formato `{ "error": "mensagem em português", "code": "CODIGO", "details": [...] }`.
- Filtros e paginação na **query da API** (cursor), nunca só no client.
- Listagens com `include` leve; detalhe completo apenas na rota por id.
- Erros de regra viram classe com `status` (400/403/404/409/422); falha inesperada retorna 500 com log no servidor e sem stack na resposta.
- `Idempotency-Key` aceito em `POST` de pedido público e de pagamento.
- Auditoria nas ações sensíveis (desconto, cancelamento, preço, status de pagamento).

### 11.2 Endpoints principais (v1)

| Recurso | Endpoints |
| --- | --- |
| Auth | `POST /api/auth/cadastro` · `login` · `refresh` · `logout` · `esqueci-senha` · `redefinir-senha` · `verificar-email` · `GET/POST /api/auth/convites/:token` (validar/aceitar convite) |
| Negócio | `GET/PUT /v1/negocio` · `GET/PUT /v1/negocio/config-financeira` · `GET/PUT /v1/negocio/modulos` · `GET /v1/negocio/slug-disponivel` |
| Fornecedores e medidas | `GET/POST /v1/fornecedores` · `PUT /v1/insumos/:id/medidas` |
| Custos indiretos | `POST /v1/custos-indiretos` |
| Insumos | `GET/POST /v1/insumos` · `GET/PUT/DELETE /v1/insumos/:id` · `PATCH /v1/insumos/precos` (lote; resposta inclui `produtosImpactados`) · `GET /v1/insumos/:id/historico-preco` · `GET/POST /v1/insumos/importacao` (modelo, prévia e confirmação) |
| Receitas | `GET/POST /v1/receitas` · `GET/PUT/DELETE /v1/receitas/:id` · `POST /v1/receitas/:id/duplicar` · `GET /v1/receitas/:id/calculo` |
| Produtos | `GET/POST /v1/produtos` · `GET/PUT/DELETE /v1/produtos/:id` · `POST /v1/produtos/:id/duplicar` · `POST /v1/produtos/:id/recalcular` (corpo `{ aplicarPrecoSugerido?: boolean }`) · `POST /v1/produtos/simular-preco` |
| Categorias | `GET/POST /v1/categorias?tipo=INSUMO|PRODUTO` (`tipo` padrão `INSUMO`) |
| Cardápios | `GET/POST /v1/cardapios` · `GET/PUT/DELETE /v1/cardapios/:id` · `POST /v1/cardapios/:id/publicar` · `POST /v1/cardapios/:id/despublicar` · `POST /v1/cardapios/:id/copiar` |
| Clientes | `GET/POST /v1/clientes` · `GET/PUT /v1/clientes/:id` · `GET /v1/clientes/:id/pedidos` · `PUT /v1/clientes/:id/perfil-nutricional` |
| Pedidos | `GET/POST /v1/pedidos` (`GET` aceita `clienteId`; `POST`/`PUT` aceitam `aceitarAvisos`) · `GET/PUT /v1/pedidos/:id` · `POST /v1/pedidos/:id/status` · `POST /v1/pedidos/:id/pagamentos` · `POST /v1/pedidos/:id/pagamentos/:pagamentoId/estornar` · `POST /v1/pedidos/:id/cancelar` · `POST /v1/pedidos/:id/desconto` · `GET /v1/pedidos/:id/recibo` · `POST /v1/pedidos/:id/duplicar` · `GET /v1/pedidos/:id/mensagem` · `POST /v1/pedidos/:id/notificacoes` |
| Agenda | `GET /v1/agenda?mes=YYYY-MM` (opcional `categoriaId`, `produtoId`) · `GET /v1/agenda/dia?data=` · `POST /v1/agenda/conferir` · `GET/PUT /v1/agenda/funcionamento` · `GET/POST /v1/agenda/bloqueios` · `DELETE /v1/agenda/bloqueios/:id` |
| Hoje | `GET /v1/hoje?data=YYYY-MM-DD` |
| Produção | `GET /v1/producao?de=&ate=` · `GET /v1/producao/necessidades?de=&ate=` · `POST /v1/producao/ordens` · `GET /v1/producao/ordens?data=` · `PATCH /v1/producao/ordens/:id/itens` |
| Compras | `POST /v1/listas-compras` (gera) · `GET/PUT /v1/listas-compras/:id` |
| Entregas | `GET /v1/entregas?data=` · `PATCH /v1/entregas/:id` · `GET/POST/PUT/DELETE /v1/zonas-entrega` |
| Compras registradas | `GET/POST /v1/compras` (histórico paginado e registro) |
| Estoque | `GET/PATCH /v1/estoque/insumos` (saldo e mínimo) · `GET/POST /v1/estoque/movimentacoes` (histórico e registro manual) · `GET/PATCH /v1/estoque/produtos` (saldo e mínimo) · `GET/POST /v1/estoque/produtos/movimentacoes` (histórico e registro manual) |
| Financeiro | `GET /v1/financeiro/resumo?de=&ate=` · `GET /v1/financeiro/margens?de=&ate=` · `GET /v1/financeiro/cmv?de=&ate=` · `GET /v1/financeiro/compras-fichas?de=&ate=` · `GET/POST /v1/financeiro/lancamentos` |
| Notificações | `GET/PUT /v1/notificacoes/modelos` · `POST /v1/pedidos/:id/notificacoes` |
| Equipe (F2) | `GET /v1/equipe` · `POST /v1/equipe/convites` · `PATCH /v1/equipe/:id` |
| Assinatura SaaS | `GET /v1/assinatura` · `POST /v1/assinatura/trocar-plano` · `POST /v1/assinatura/cancelar` |
| Arquivos | `POST /v1/uploads` (URL assinada) |

A conferência da agenda devolve avisos sem gravar. `POST`/`PUT` de pedido com aviso e sem `aceitarAvisos: true` responde `422` com `code: AVISOS_DA_AGENDA` e a lista de avisos. Com aceite, o pedido é gravado e o evento `CAPACIDADE` registra a confirmação.

### 11.3 Vitrine pública

| Endpoint | Descrição |
| --- | --- |
| `GET /api/public/:slug` | Dados do negócio e cardápio publicado (sem custo, sem margem) |
| `GET /api/public/:slug/disponibilidade?data=` | Capacidade restante por item na data |
| `POST /api/public/:slug/pedidos` | Cria pedido (Idempotency-Key, rate limit, validação de corte/capacidade) |
| `GET /api/public/pedidos/:token` | Acompanhamento do pedido; inclui `pix` (copia e cola da etapa em aberto, RF-311 e RF-413) quando o negócio configurou chave, nome e cidade |
| `POST /api/public/pedidos/:token/pagamento` | (F2) Gera cobrança Pix |

### 11.4 Webhooks e cron

| Endpoint | Descrição |
| --- | --- |
| `POST /api/webhooks/pagamentos` | Eventos do gateway (assinatura SaaS e Pix de pedido); valida token e grava `EventoWebhook` (idempotente) |
| `POST /api/webhooks/whatsapp` | (F2) Status de entrega de mensagem |
| `GET /api/cron/trial-e-inadimplencia` | Expira trial e suspende inadimplentes |
| `GET /api/cron/recorrencias` | (F2) Gera pedidos recorrentes |
| `GET /api/cron/lembretes-pagamento` | (F2) Lembretes de pagamento pendente |

---

## 12. UX e telas

### 12.1 Direção visual

> **Todo o detalhamento de UI está na [seção 21 (Design System Astryx)](#21-design-system-astryx).** Esta seção resume a direção; em caso de conflito, vale a seção 21.

- **Design system:** Astryx. Componentes, tokens semânticos e templates do Astryx antes de qualquer controle próprio. Sem shadcn/ui, Radix ou Sonner.
- **Mobile first**, com toque confortável (alvos ≥ 44 px), ações principais ao alcance do polegar. Navegação lateral (`SideNav`) no desktop e `MobileNav` no celular, via `AppShell`.
- Tom **limpo, direto e amigável**. Diferente do Núcleo corporativo (denso), aqui o conteúdo respira: menos colunas, textos curtos, uma ação primária por região.
- **Cores só por token semântico** do tema ativo (status, destaque, superfícies). Nada de hex fixo. O significado funcional continua: sucesso/pago, informação, atenção, erro/cancelado, neutro (use `StatusDot` e `Token`; `Badge` só para contagens e estados enumerados).
- A **vitrine pública e o painel autenticado** usam a marca do tenant (logo e cor de destaque, aplicados por override de tokens, ver seção 21.7). A plataforma administrativa preserva a marca Pratio.
- Dados densos (pedidos, insumos, clientes) como **linhas** (`Table`, `List`), nunca um `Card` por registro. `Card` só para widgets e itens discretos (ex.: produto na vitrine).
- Estados obrigatórios em toda tela: carregando (`Skeleton`), vazio (`EmptyState` com ação primária), erro (explicação operacional + recuperação).

### 12.2 Telas do backoffice (produtor)

| Tela | Conteúdo principal | Fase |
| --- | --- | :---: |
| **Hoje** (home) | Pedidos do dia por status, total a produzir, entregas, a receber, atalhos "Novo pedido" e "Compartilhar cardápio" | MVP |
| Pedidos | Lista + kanban, filtros, busca, criação rápida | MVP |
| Detalhe do pedido | Itens, timeline, pagamento, entrega, ações de status, recibo, mensagem WhatsApp | MVP |
| Novo pedido | Cliente (busca/criação inline), itens (grade de produtos), entrega/retirada, desconto | MVP |
| Cardápios | Lista, editor semanal (arrastar produtos por dia), publicar e compartilhar (link, QR) | MVP |
| Produtos | Lista com custo, preço e margem; editor com composição e **calculadora de preço** | MVP |
| Receitas | Lista e editor (itens, rendimento, perda, modo de preparo) | MVP |
| Insumos | Lista editável (preço rápido), editor com embalagem, FC e FCoc | MVP |
| Clientes | Lista, ficha, histórico, endereços | MVP |
| Produção | Total por produto/data e explosão de insumos | MVP |
| Lista de compras | Geração por período, marcar comprado, compartilhar | MVP |
| Entregas | Agenda do dia por janela e bairro | MVP |
| Onboarding | Checklist guiado (insumo → produto → cardápio → compartilhar) | MVP |
| Configurações | Negócio, marca, pagamento, entrega, módulos, mensagens, plano | MVP |
| Estoque e compras | Saldos, movimentações, registro de compra | F2 |
| Financeiro | Resumo, margens, lançamentos, rankings | F2 |
| Equipe | Membros, papéis, convites | F2 |
| Assinaturas de cliente | Planos recorrentes por cliente | F2 |
| Etiquetas e fichas | Geração e impressão | F2 |

### 12.3 Telas da vitrine pública

| Tela | Conteúdo |
| --- | --- |
| Cardápio | Cabeçalho com marca, itens por dia/categoria, foto, descrição, preço, macros (se habilitado), "Adicionar" |
| Carrinho/Checkout | Itens, data de entrega ou retirada, dados do cliente, endereço, resumo, "Enviar pedido" |
| Confirmação | Número do pedido, instruções de pagamento (Pix com copia e cola), link de acompanhamento, botão "Falar no WhatsApp" |
| Acompanhamento | Timeline do pedido, itens, total, status de pagamento |

### 12.4 Backoffice da plataforma (equipe interna)

Lista de tenants (status, plano, última atividade), detalhe com métricas de uso, gestão de planos, impersonação auditada, fila de webhooks com falha.

### 12.5 Fluxos críticos

1. **Cadastro até o primeiro pedido (meta: ≤ 15 minutos):** cadastro → tipo de operação → 3 insumos → 1 produto com preço sugerido → cardápio → compartilhar link → pedido recebido.
2. **Dia de produção:** abrir **Hoje** → conferir pedidos → ver "o que produzir" → gerar lista de compras → mover pedidos para **Em produção/Pronto** → avisar clientes por WhatsApp → entregar → marcar pagamentos.
3. **Reajuste de preço de insumo:** atualizar preço na lista → ver produtos impactados e nova margem → aplicar preços sugeridos de forma seletiva.

---

## 13. Planos e cobrança do SaaS

> O preço do Essencial foi aprovado para a Fase 1b após a validação comercial da issue #21. O Pro continua fora da venda até completar os módulos F2.

| Plano | Preço mensal (hipótese) | Limites | Módulos |
| --- | --- | --- | --- |
| **Grátis** | R$ 0 | 30 pedidos/mês · 15 produtos · 1 usuário · **50 créditos do assistente/mês** | Core |
| **Essencial** | **R$ 39,90** | 300 pedidos/mês · produtos ilimitados · 1 usuário · **300 créditos do assistente/mês** | Core + Entregas + Financeiro |
| **Pro** | R$ 79–99 | Ilimitado · até 5 usuários · **1.500 créditos do assistente/mês** | Todos (Nutrição, Assinaturas, Estoque, etiquetas, WhatsApp automático) |

Regras:

- Trial de 14 dias com recursos do plano Pro; ao terminar, cai para Grátis (sem perder dados) ou assina.
- Cobrança por assinatura recorrente no **Asaas**; em desenvolvimento e homologação, usar exclusivamente o sandbox. O status é refletido por webhook (`TRIAL → ATIVA → INADIMPLENTE → CANCELADA`).
- Inadimplência: aviso → carência de três dias → suspensão apenas da criação; dados nunca são apagados por inadimplência.
- Alternativa a avaliar: **taxa por pedido pago via vitrine** (modelo híbrido), caso a disposição a pagar mensalidade seja baixa.
- Cupom e indicação (F3).
- Assistente por chat (#180): **1 crédito por mensagem**, **5 por foto de nota**; resumo/alertas não consomem; ao esgotar, confirmar/desfazer seguem; teto de custo de IA unificado (painel + bot).

---

## 14. Roadmap por fases

### Situação dos módulos no workspace (2026-12-04)

Este quadro resume o que foi encontrado no código e nas sessões OpenWolf até esta data. **Implementado** indica fluxo presente no workspace e evidência na [rastreabilidade](rastreabilidade.md); não afirma que a versão esteja publicada, migrada em todos os ambientes ou homologada com usuários. **Parcial** indica que há fluxo funcional, mas parte do requisito ou validação externa ainda falta. A documentação operacional está no [manual dos módulos](manual-de-modulos.md) e a referência consolidada de módulos e funcionalidades está na [documentação do sistema](documentacao-do-sistema.md).

| Módulo | Estado no workspace | Entregue / limite conhecido |
| --- | --- | --- |
| M0 · Conta, negócio, equipe e assinatura | Parcial | Conta, autenticação, onboarding, configuração, marca, módulos, convites e cobrança Essencial/Asaas sandbox implementados. RF-003 é parcial; RF-007 tem limites transacionais, mas cobertura de plano incompleta; RF-009 (exportação/exclusão de conta) pendente. Cobrança ainda requer homologação externa. |
| M1 · Insumos | Implementado, com lacunas | CRUD, tipos/categorias, preço em lote, histórico/alerta, CSV, fornecedores, medidas, dados nutricionais e importação por foto de rótulo presentes. Catálogo nutricional usa dados versionados e fontes sintéticas; disponibilidade/licença de uma base abrangente segue limitada. |
| M2 · Receitas e produtos | Implementado, com lacunas | Fichas, sub-receitas, custos, preço/margem, cascata, custos indiretos, nutrição, alergênicos, fichas e etiquetas presentes. RF-213 (variações/adicionais) pendente; conteúdo nutricional ainda depende de dados completos e revisão humana do rótulo. |
| M3 · Cardápio e vitrine | Implementado | Gestão e publicação, QR/compartilhamento, checkout público, capacidade, pagamento manual, acompanhamento, cópia de cardápio e Pix estático presentes. Pix dinâmico, cupons e domínio próprio pendentes. |
| M4 · Pedidos | Implementado, com pendência de validação | Pedido manual e da vitrine, lista/kanban, estados e timeline, pagamentos/estornos, recibo, WhatsApp assistido, desconto, repetição, sinal/saldo e aviso de novo pedido presentes. RF-414 e a homologação ponta a ponta do fluxo recente ainda precisam ser concluídos; a recorrência RF-411 gera pedidos pendentes e o envio automático segue planejado. |
| M5 · Produção e compras | Implementado | Hoje, planejamento e explosão de insumos, lista versionada/exportável/compartilhável, ordem diária e baixa de insumos presentes. Previsão de demanda e etiquetas por pedido pendentes. |
| M6 · Entregas | Parcial | Taxa fixa e agenda por janela/bairro presentes. Zonas, atribuição de entregador, rotas e comprovantes pendentes. |
| M7 · Clientes | Implementado, com lacunas | Cadastro, endereços, busca, histórico, consentimento, opt-in separado e anonimização auditada presentes. Segmentação/reativação e perfil nutricional do cliente pendentes. |
| M8 · Estoque e compras registradas | Implementado | Saldos e mínimos de insumos/produtos prontos, histórico, compras, lista com abatimento do saldo e movimentos automáticos da produção/pedido presentes. Importação de nota por foto (RF-806) foi adicionada no workspace; depende de credencial de visão e validação operacional. |
| M9 · Financeiro | Parcial | Painel por período e margem por pedido/produto presentes. Lançamentos avulsos, rankings e exportação CSV pendentes. |
| M10 · Nutrição | Parcial, utilizável | Base/referências, macros por produto e receita, micronutrientes, recálculo, alergênicos, rótulos/fichas e selos comerciais presentes. Metas por cliente e sugestões de combinação pendentes; cobertura nutricional e revisão legal/humana limitam a publicação segura. |
| M11 · IA assistiva | Parcial | OpenRouter para texto/visão, fallback de rate limit, importação assistida e leitura de rótulos/notas com revisão humana presentes. Sugestões de substituição, explicação de margem e resumo semanal seguem planejados. Chave de visão precisa estar configurada no ambiente. |
| M12 · Fiscal | Planejado | Emissão fiscal e acompanhamento do limite do MEI não encontrados como fluxos implementados. |

**Próximos recortes úteis para planejamento:** fechar RF-003/RF-007/RF-009 e a homologação de cobrança; completar as pendências de RF-414; decidir o escopo comercial e a fonte de dados nutricionais antes de ampliar M10; validar a importação RF-806 com chave de visão e notas reais; então priorizar entregas avançadas, financeiro complementar e fiscal conforme uso do piloto.

### Fase 0 — Validação (2–4 semanas, sem código de SaaS)

As durações são **indicativas** (um desenvolvedor, tempo parcial a integral) e devem ser reestimadas após a Fase 0.

- Entrevistar de 5 a 10 produtores dos três perfis (fit, tradicional, doces).
- Perguntas-chave: como cobram hoje, ferramentas atuais, tempo gasto com pedido e lista de compras, quanto pagariam, uso de WhatsApp, entrega.
- Testar a promessa com uma página simples de espera ou pré-venda.
- Opcional: usar o Núcleo Refeições atual como protótipo single-tenant com 1 ou 2 produtores, com atenção ao tratamento dos dados.
- **Saída:** priorização final dos módulos do MVP, hipótese de preço validada, segmento inicial escolhido.

### Fase 1 — MVP (8–12 semanas, em duas etapas)

Escopo: todos os itens marcados **MVP** na seção 5, entregues em duas etapas para tirar a cobrança do caminho crítico.

- **Fase 1a — Piloto fechado (fatias S0–S7 e o essencial da S9):** tudo da lista abaixo, **exceto** planos, trial, assinatura, webhook do gateway e limites. Tenants do piloto são criados por convite, com `AssinaturaSaas.status = CORTESIA`. Quem quiser pagar no piloto paga por Pix manual, registrado no backoffice. **Saída da 1a:** 5 a 10 produtores usando por 2 semanas seguidas, com o fluxo "cardápio → pedido → produção → lista de compras" rodando sem ajuda.
- **Fase 1b — Cobrança (fatia S8 e o restante da S9):** planos, trial, assinatura recorrente com webhook, limites por plano e abertura do cadastro público. Só começa depois da saída da 1a.

Checklist da Fase 1 (1a + 1b):

- [x] Infra: repo, CI, Docker, Postgres, Sentry, storage de imagens
- [x] **Spike técnico do design system:** Astryx + Next.js, tema SSR, locale `pt-BR`, datas ISO, marca por tenant e fluxo público. Critérios na [seção 21.10](#2110-spike-técnico-checklist)
- [x] Setup do Astryx conforme [seção 21.3](#213-instalação-e-configuração)
- [x] Plataforma: cadastro, login, recuperação de senha, tenant, onboarding e configurações (onboarding parcial)
- [x] Multi-tenant: contexto de tenant, extensão Prisma e testes de isolamento
- [x] Insumos, receitas (com 1 nível de sub-receita) e produtos com cálculo de custo
- [x] Calculadora de preço com margem, taxas e impostos
- [x] Cardápio por dia/semana com publicação, link, QR e compartilhamento
- [x] Vitrine pública com checkout, capacidade e corte
- [x] Pedidos: criação manual, estados, timeline, pagamento manual, recibo e desconto
- [x] Mensagem WhatsApp por `wa.me` com modelos por evento
- [x] Tela **Hoje**, produção do dia e lista de compras
- [x] Agenda básica de entregas e taxa fixa
- [x] Clientes com consentimento LGPD
- [x] Backoffice mínimo da plataforma (convite de tenant do piloto, status, Pix manual e suporte auditado) — **1a**, implementação local.
- [x] Planos, trial, assinatura, webhook Asaas sandbox e limites — **1b**, implementação local; falta homologação com a conta sandbox e URL pública do webhook.
- [x] Testes unitários do domínio e E2E do checkout (suítes implementadas; ver [rastreabilidade](rastreabilidade.md))

**Critério de saída da Fase 1 (após a 1b):** 10 produtores ativos usando por 2 semanas, ≥ 60% criaram o primeiro pedido em até 7 dias (mesma meta de ativação da seção 17), pelo menos 3 pagantes.

### Entregas implementadas no workspace, em revisão

| Issue | Entrega | Validação e pendências |
| --- | --- | --- |
| [#14](https://github.com/Alorencatto/pratio/issues/14) | **RF-413.** Percentual padrão do negócio e ajuste por cardápio de encomenda. Pedido pendente com valor de sinal congelado. Pix cobra sinal em aberto e depois saldo, considerando pagamentos confirmados e estornos. | Fluxo verificado em desktop e mobile. [PR #66](https://github.com/Alorencatto/pratio/pull/66). Migração aplicada no banco local. [ADR 0021](decisoes/0021-sinal-e-saldo.md). |
| [#38](https://github.com/Alorencatto/pratio/issues/38) | **RF-008.** Dono gera link de uso único, válido por sete dias. Aceite por login ou cadastro com o e-mail convidado. Gestão de papéis e remoções com auditoria e proteção do último Dono. A renovação da sessão mantém o negócio selecionado. | Testes de equipe, autenticação e isolamento aprovados. Convites pendentes contam no limite quando há plano configurado. Para o piloto, o aceite usa os planos existentes. A gestão completa do RF-007 segue na [#24](https://github.com/Alorencatto/pratio/issues/24). Validação com conta convidada como Cozinha aprovada em desktop e mobile. [PR #65](https://github.com/Alorencatto/pratio/pull/65). [ADR 0019](decisoes/0019-rf-008-convites-equipe.md). |
| [#42](https://github.com/Alorencatto/pratio/issues/42) | **RF-106, RF-107, RF-109, RF-207 e D12.** Histórico com gráfico e alerta acima de 10% em preços comparáveis, CSV de até 500 linhas com prévia e confirmação integral, fornecedor padrão, rateio de custos ativos pelo volume estimado e conversão de xícara e colher no editor de receita. | Testes focados aprovados. [PR #64](https://github.com/Alorencatto/pratio/pull/64). Migrações locais aplicadas. Preços antigos sem unidade conhecida aparecem sem comparação. O rateio atualiza custo e preço sugerido, preservando o preço praticado. [ADR 0020](decisoes/0020-historico-e-csv-de-insumos.md) e [ADR 0022](decisoes/0022-fornecedores-custos-e-medidas.md). |
| [#22–#26](https://github.com/Alorencatto/pratio/issues/22) | **RF-006, RF-007 e RF-010.** Trial de 14 dias, plano Essencial a R$ 39,90, troca/cancelamento, adapter Asaas sandbox, webhook idempotente, carência de inadimplência, limites transacionais, backoffice filtrável e cadastro público com comunicação de preço. | Implementação local e testes de integração aprovados. Migration `20261202130000_cobranca_asaas_fase_1b` aplicada no banco de desenvolvimento. Homologação externa depende de credenciais Asaas sandbox e endpoint público. [ADR 0034](decisoes/0034-cobranca-fase-1b-asaas.md). |

### Fase 2 — Crescimento (10–14 semanas)

- [ ] Pix dinâmico na vitrine com confirmação automática
- [x] Equipe e papéis — RF-008 implementado; integração de limites de convite com RF-007 ainda parcial.
- [x] Assinaturas de cliente e geração automática de pedidos (RF-411, implementado no workspace)
- [ ] Zonas de entrega, papel Entregador, rota simples
- [ ] Base nutricional ampla com fonte/licença validada — funções de referência, macros, micronutrientes, etiquetas e fichas já existem; cobertura e licença comercial seguem como pendências.
- [x] Leitura assistida de rótulo nutricional por foto, com revisão humana; disponibilidade depende de provedor/chave de visão.
- [x] Histórico de preço, importação CSV, fornecedores, custos indiretos e medidas caseiras — implementação local da #42, em revisão.
- [x] Custos indiretos e rateio por volume estimado (RF-207).
- [x] Estoque de insumos: saldo, mínimo, alerta e movimentações manuais (RF-801/802, #44).
- [x] Registro de compras com entrada em estoque e atualização opcional de custo (RF-804).
- [x] Ordem de produção diária e baixa automática de insumos (RF-505/803).
- [x] Estoque de produtos prontos e reversão da baixa no cancelamento (RF-805 e RF-408).
- [x] Painel financeiro e margem por pedido e por produto (RF-901/902).
- [ ] Financeiro: lançamentos, rankings e CSV (RF-903–905).
- [ ] WhatsApp automático via API (adapter), `pg-boss` para jobs
- [ ] RLS no Postgres nas tabelas críticas
- [ ] Exportação de dados e exclusão de conta

### Fase 3 — Escala

- [ ] Variações e adicionais de produto; cupons
- [ ] Subdomínio e domínio próprio por tenant
- [ ] Previsão de produção; sugestões com IA (preço, substituição, resumo semanal)
- [ ] Metas de macros por cliente e sugestão de combinação
- [ ] Fiscal (NFC-e/NFS-e via provedor) e controle de limite do MEI
- [x] Importação de compra por foto da nota (RF-806, implementação no workspace; depende de chave de visão no ambiente e validação com notas reais)
- [ ] Integrações com marketplaces e delivery
- [ ] App instalável (PWA) com notificações push

---

## 15. Reaproveitamento do Núcleo Refeições

Caminhos referentes ao repo `smart-meals` (origem). **Copiar** = trazer quase como está. **Adaptar** = trazer a ideia e reescrever com tenant e novas regras. **Descartar** = não levar.

| Item | Origem no Núcleo | Ação | Observação |
| --- | --- | --- | --- |
| Shell, tokens e tema | `app/layout.tsx`, `app/globals.css`, `lib/config/colors.ts`, `components/ui/*`, `components.json` | **Descartar** | Substituídos pelo **Astryx** (seção 21): `AppShell`, `Theme` e tokens do design system |
| Componentes shadcn/Radix/Sonner | `components/ui/*` | **Descartar** | Substituídos por componentes do Astryx; toasts por `useToast`. Reaproveitar só a **lógica** dos fluxos, não o markup |
| Auth JWT, sessões, middleware | `lib/auth*.ts`, `middleware.ts`, `hooks/use-auth.ts` | Adaptar | Incluir `Membership`, `tenantId` na sessão, refresh token com hash. No Next.js 16 o `middleware.ts` virou `proxy.ts`; nele, só checagem leve de cookie (autorização real no handler) |
| Permissões | `lib/permissions.ts`, `hooks/use-permissions.ts` | Adaptar | Trocar perfis corporativos pelos papéis da seção 8.4 |
| Alimentos | `Alimento` no schema, `app/corporativa/alimentos/*`, `app/api/public/alimentos` | Adaptar | Vira `Insumo` por tenant + `AlimentoReferencia` global |
| Importação nutricional | `lib/services/nutrition-import*.ts`, `lib/types/nutrition-import.ts` | Adaptar | Base para importar TACO e CSV |
| OCR de rótulo | `services/moondream-nutrition-service`, `lib/agent-clients/moondream-nutrition.ts` | Adaptar | Serviço independente; manter contrato HTTP e isolar por tenant |
| Cálculo de receita | `lib/utils/recipe-calculations.ts`, `hooks/use-recipe-totals.ts` | Adaptar | Mover para `lib/domain` puro; generalizar para unidades e rendimento |
| Marmita montada | `MarmitaPersonalizada`, `app/meal-builder`, `components/meal-builder/*` | Adaptar | Vira `Produto` com composição |
| Calculadora de preço | `app/nutritionist/calculadora-preco`, `custos_fixos` (`CustoFixo`) | Adaptar | Incluir taxas, imposto, mão de obra e rateio |
| Cardápios | `Cardapio`, `CardapioMarmita`, `app/cardapios/*` | Adaptar | Adicionar período, corte, capacidade e publicação |
| Pedidos e pipeline de status | `Pedido`, `PedidoItem`, `components/orders/*`, `lib/services/pedido-status-notification.ts`, `lib/types/database.ts` | Adaptar | Estados: `preparando` vira `EM_PRODUCAO`; incluir `SAIU_PARA_ENTREGA`; **remover marca hardcoded** das mensagens |
| Desconto | `components/orders/order-discount.tsx`, `descontoTipo/Valor` no `Pedido` | Adaptar | Com limite e auditoria |
| Recibo | `components/orders/recibo.tsx`, `order-receipt.tsx`, `app/receipt/[id]` | Adaptar | Recibo compartilhável |
| Calendário de entregas | `components/orders/delivery-calendar.tsx`, `app/nutritionist/calendario-entregas`, `app/api/pedidos/calendario` | Adaptar | Base da agenda de entregas |
| Agendamentos recorrentes | `Agendamento`, `AgendamentoCardapio`, `lib/agendamento-replicacao.ts` | Adaptar | Base de `AssinaturaCliente` e da cópia de cardápio semanal |
| Estoque e movimentações | `EstoqueIngrediente`, `EstoqueMarmita`, `MovimentacaoEstoque`, `app/inventory/*`, `app/api/pedidos/processar-saida-estoque`, `verificar-estoque` | Adaptar | Módulo opcional (F2) |
| Perfil nutricional do cliente | `app/nutritionist/clients/*`, `app/api/nutricionista/clientes/*`, campos `objetivo_nutricional` e `restricoes_alimentares` | Adaptar | Módulo NUTRICAO, com consentimento sensível |
| PDF (padrão visual) | `lib/utils/pdf-monocromatico.ts`, `lib/utils/receita-ficha-tecnica-pdf.ts`, `lib/utils/solicitacao-compra-pdf.ts`, `docs/pdf-nucleo.md` | Adaptar | Ficha técnica, etiqueta, lista de compras, recibo. **Preto e branco estrito** (preferência do Núcleo: relatórios vão para impressora; só linhas e texto, sem cor nem preenchimento; variação pelo sinal, nunca por cor). Isso vale especialmente para etiquetas em impressora térmica |
| Necessidades de produção | `lib/services/corp-necessidade-producao.ts`, `docs/spec-sumarizacao-necessidade-producao.md` | Adaptar (só a ideia) | Reescrever a explosão simplificada (seção 10.11) |
| Auditoria | `lib/audit.ts`, model `AuditLog` | Adaptar | Incluir `tenantId` |
| Sequenciais | `CorpSequencial` | Adaptar | `ContadorSequencial` por tenant |
| Observabilidade | `instrumentation*.ts`, `sentry.*.config.ts`, `lib/observability/*` | Copiar | |
| Docker e deploy | `Dockerfile`, `docker-compose*.yml`, `nginx/` | Adaptar | |
| Notificações | `components/notifications/*` | Adaptar | Remover mocks; usar `NotificacaoLog` |
| Chat | `app/chat`, `components/chat/*`, `Mensagem` | Descartar (por ora) | Fora do escopo do MVP |
| IA de margem | `services/cardapio-margem-agent`, `lib/margem-*`, `lib/agent-clients/cardapio-margem.ts` | Descartar (por ora) | Referência para IA assistiva da Fase 3 |
| Todo o domínio corporativo | `app/corporativa/*`, `app/api/corporativa/*`, models `Corp*`, `integrador/`, `lib/integrador/*`, `lib/services/protheus-*`, `jsreportapp/` | **Descartar** | Contratos, verbas, SC/SA, OP, medição, DW, RH, Protheus |

**Lições do Núcleo a preservar:**

- Autorização no servidor e filtros na query da API.
- Cálculos determinísticos e IA somente consultiva.
- Páginas finas, componentes ≤ 300 linhas, serviços testáveis.
- Datas de calendário tratadas com helper explícito (evita deslocamento de dia por fuso).
- Auditoria em campos sensíveis.
- Nome de produto visível sem referência ao nome legado do repo de origem.

---

## 16. Compliance e LGPD

> Esta seção é orientação de produto, **não substitui aconselhamento jurídico, contábil ou sanitário**. Validar com profissionais antes do lançamento.

### 16.1 LGPD

- **Papéis:** o produtor é o **controlador** dos dados dos seus clientes; a plataforma é **operadora**. Deve haver termos de uso, política de privacidade e DPA simples.
- **Dados tratados:** nome, telefone, endereço, histórico de pedidos e, no módulo Nutrição, objetivo, peso, altura, metas, restrições e preferências alimentares.
- **Dados de saúde:** restrições alimentares e perfil nutricional podem ser tratados como **dado sensível**. Exigir consentimento específico (`consentimentoSensivelEm`), coletar só o necessário e permitir exclusão.
- **Direitos do titular:** exportação e exclusão por cliente e por tenant (RF-009); anonimização de pedidos antigos quando o cliente pedir exclusão (mantendo agregados financeiros).
- **Consentimento de marketing** separado do consentimento de uso para o pedido.
- **Segurança:** isolamento por tenant, criptografia em trânsito, backups cifrados, acesso mínimo, logs de acesso do suporte (impersonação auditada).
- **Retenção:** política definida (ex.: pedidos por 5 anos para fins fiscais/financeiros; logs de notificação por 6 a 12 meses).

### 16.2 Sanitário e rotulagem

- A atividade de produção de alimentos exige regularização sanitária conforme município e estado (alvará, vigilância sanitária, boas práticas). O produto **não** garante conformidade do produtor.
- **Rotulagem:** alimentos embalados na ausência do consumidor têm exigências de rotulagem (ingredientes, alergênicos, validade, tabela nutricional conforme regulamentação da ANVISA vigente). A etiqueta gerada (RF-211) é um **auxílio**; incluir aviso de que os valores são **estimados** e que o produtor é responsável pelo rótulo.
- Alegações como "fit", "light" e "diet" têm regras específicas; evitar sugerir alegações automáticas na vitrine.

### 16.3 Fiscal

- MVP sem emissão fiscal; o recibo é **não fiscal** e deve dizer isso.
- MEI e Simples têm obrigações próprias; a Fase 3 integra emissão por provedor, após validação com contador.

### 16.4 Pagamentos

- Não armazenar dados de cartão; usar o gateway (tokenização e Pix).
- Webhooks validados por token/assinatura e processados de forma idempotente.

---

## 17. Métricas de sucesso

| Métrica | Definição | Meta inicial (hipótese) |
| --- | --- | --- |
| **Ativação** | % de novos tenants que criam o 1º pedido em até 7 dias | ≥ 60% |
| **Tempo até o 1º cardápio publicado** | Do cadastro à publicação | ≤ 30 min (mediana) |
| **Retenção W4** | Tenants com pedido na semana 4 | ≥ 40% |
| **Pedidos por tenant ativo/mês** | Mediana | Acompanhar |
| **Conversão trial → pago** | | ≥ 10% |
| **MRR e churn mensal** | | Churn ≤ 6% |
| **% de produtos com custo calculado** | Produtos ativos com custo > 0 | ≥ 80% |
| **Margem média dos produtos** | Antes e depois de usar a calculadora | Acompanhar |
| **NPS / suporte** | Tickets por tenant/mês | Acompanhar |

Instrumentar eventos de produto desde o MVP: `cadastro`, `onboarding_passo`, `produto_criado`, `cardapio_publicado`, `pedido_criado`, `pedido_pago`, `lista_compras_gerada`.

---

## 18. Riscos

| Risco | Impacto | Mitigação |
| --- | --- | --- |
| Concorrência com ferramentas de cardápio digital e pedido (focadas em restaurante) | Médio | Foco no nicho de produção sob encomenda: custo, ficha técnica, produção e lista de compras como diferencial; validar na Fase 0 |
| Baixa disposição a pagar mensalidade | Alto | Plano Grátis útil + modelo híbrido por taxa de pedido; validar preço cedo |
| Onboarding difícil (cadastrar insumos e fichas é trabalhoso) | Alto | Onboarding guiado, modelos prontos por tipo de operação, importação CSV, OCR de rótulo, produto "rápido" com custo manual |
| Escopo crescer como no corporativo | Alto | YAGNI, fases com critério de saída, nada de ERP/fiscal no MVP |
| Vazamento entre tenants | Crítico | Extension de tenant, testes no CI, RLS na Fase 2, revisão de toda query nova |
| Dependência do WhatsApp (políticas e custos de API) | Médio | MVP com `wa.me`; adapter de provedor trocável |
| Exigências sanitárias e de rotulagem | Médio | Avisos claros, etiqueta como auxílio, validação jurídica |
| Dado de saúde (LGPD) | Médio | Módulo opcional, consentimento específico, mínimo necessário |
| Suporte caro para usuário leigo | Médio | Telas simples, ajuda contextual, vídeos curtos, base de conhecimento |
| Inadimplência e cobrança | Médio | Gateway com cobrança automática e Pix; suspensão só de criação |
| Dívida técnica ao copiar código do corporativo | Médio | Adaptar com testes; não trazer o schema corporativo |
| **Astryx é pré-1.0** (versão `0.7.x`): APIs podem mudar entre releases | Médio | Fixar versão **exata** de todos os `@astryxdesign/*` (mesma release); atualizar só com `astryx upgrade --from <versão> --apply`; testes E2E e visuais antes de subir versão; isolar uso em composições próprias (`components/comuns`) |
| **Requisito de navegador moderno** do Astryx (Popover API, CSS anchor positioning, `light-dark()`): oficial para Chrome 125+/Safari 26+ (Tier 1) e Chrome 114+/Safari 17+ (Tier 2) | Alto para a vitrine pública | Menus, tooltips e seletores perdem o posicionamento no Tier 2. **Na vitrine e no checkout, evitar componentes ancorados** (usar `BottomSheet`, `Dialog`, `RadioList` e variantes `presentation="bottom-sheet"` ou `native`). Testar em Android de entrada e Safari 17. Definir telemetria de navegador para medir a fatia fora do Tier 1/2 |
| `@astryxdesign/charts` e `@astryxdesign/lab` ainda são placeholders | Baixo | Gráficos com Recharts e tokens do Astryx; reavaliar quando o pacote sair |
| Menor comunidade e ecossistema que shadcn | Médio | Usar a CLI do Astryx e o MCP oficial como fonte de verdade; manter `AGENTS.md` gerado atualizado; evitar "inventar props" |
| Mistura Tailwind + Astryx causar conflito de camadas CSS | Médio | Declarar a ordem de `@layer` exatamente como na seção 21.3; validar no spike |

---

## 19. Decisões em aberto

- **Design system.** A migração para shadcn/ui e a convivência por rota seguem o [ADR 0092](decisoes/0092-migracao-do-design-system.md).

| # | Decisão | Opções | Recomendação inicial |
| --- | --- | --- | --- |
| D1 | Segmento inicial | Marmita fit · marmita tradicional · doces | **A definir na Fase 0.** Fit tem maior valor de nutrição e recorrência; doces têm maior dor de custo por unidade |
| D2 | Nome e domínio do produto | **Decidido: Pratio** | Confirmar marca no INPI (classes 9 e 42) e registrar domínio (`pratio.app` aparentemente livre na checagem de DNS; `pratio.com.br` e `pratio.com` já têm registro, então considerar `pratioapp.com.br` ou `usepratio.com.br`) antes do lançamento |
| D3 | Modelo de cobrança | Assinatura · taxa por pedido · híbrido | **Assinatura com plano Grátis; Essencial a R$ 39,90/mês na Fase 1b** (ADR 0034) |
| D4 | Gateway | Asaas · Pagar.me · Mercado Pago · Stripe | **Asaas sandbox na homologação e adapter para futura produção** (ADR 0034) |
| D5 | Hospedagem | Vercel + Postgres gerenciado · VPS Docker | **Piloto no free tier: Vercel Hobby + Neon Free, região São Paulo** ([ADR 0035](decisoes/0035-deploy-vercel-hobby-neon.md)). O Hobby é somente para uso não comercial; cobrar clientes exige Vercel Pro. VPS se o custo do Pro exigir |
| D6 | Jobs no MVP | Cron HTTP · `pg-boss` | Cron HTTP no MVP; `pg-boss` na Fase 2 |
| D7 | Provedor de WhatsApp (F2) | Z-API · Evolution · Meta Cloud API | Decidir após validar volume e custo |
| D8 | Base nutricional | TACO · USDA · mista | TACO (BR); verificar licença de uso e redistribuição |
| D9 | Auth | **Decidido: JWT próprio** (access + refresh em cookies `httpOnly`, `jose` + `bcryptjs`) | Reavaliar só se social login virar requisito |
| D10 | Idioma do schema | Português (como o Núcleo) · inglês | **Adotado: português** (schema e UI), por consistência com o domínio e a equipe |
| D11 | Offline/PWA | Não no MVP · PWA na F3 | Sem offline no MVP; PWA instalável na Fase 3 |
| D12 | Medidas caseiras (xícara, colher) | Equivalência por insumo | Conversão na entrada da receita e armazenamento na unidade base ([ADR 0022](decisoes/0022-fornecedores-custos-e-medidas.md)). |
| D13 | Design system | Astryx · shadcn/ui | **Decidido: Astryx** (pedido do dono do produto). Registrar no `AGENTS.md` do novo repo |
| D14 | Tema base do Astryx | `neutral` · `matcha` · `butter` · `chocolate` · `stone` · tema próprio (`defineTheme`) | **Adotado: tema próprio `pratio`**, derivado de `neutral`, com paleta verde e superfícies contornadas. Ver [ADR 0009](decisoes/0009-tema-pratio.md). |
| D15 | Estilo próprio sobre o Astryx | Só Tailwind (ponte) · StyleX (`xstyle`) · misto | **Tailwind via ponte** (sem compilador StyleX no build) e `xstyle` apenas se o spike mostrar necessidade. Evita o plugin StyleX no Next.js, que é de terceiros e tem ressalvas com Turbopack |
| D16 | Gráficos | Recharts · aguardar `@astryxdesign/charts` | Recharts agora; reavaliar na Fase 2 |
| D17 | Override de cor por tenant | Token (`--color-accent`) · tema próprio por tenant | **Token em wrapper SSR escopado por tenant** no shell autenticado, carregado com `preinit`; sem tema por tenant e sem estilo inline (ADR 0013). A vitrine pública foi removida (ADR 0059); o shell preserva o modo do usuário. |
| D18 | Marca de "onboarding concluído" | Coluna nova no Tenant · AuditLog | **AuditLog (adotado na S1, ADR 0006)**: sem mudar o schema. Trocar por coluna se a consulta pesar. Confirmar com o dono do produto |
| D19 | Escopo do RF-003 na S1 | Onboarding completo (insumos, produtos e cardápio) · parcial | **Parcial (ADR 0006)**: nome, endereço, tipo e padrões. Insumos e produtos completam a ativação nas S2/S3; cardápio e compartilhamento têm atalho para S5. Confirmar |
| D20 | Identificador do negócio (slug) | Editável · somente leitura | **Somente leitura nas configurações (ADR 0006)**; deixou de ser URL de loja com a remoção da vitrine (ADR 0059) |
| D21 | Categorias padrão por tipo de operação | Lista fixa do produto · proposta da equipe | **Proposta (`lib/config/categorias-padrao.ts`)**: o documento pede as categorias, mas não lista. Confirmar a lista antes da S2 |
| D22 | Logo do negócio na S1 | Na S1 · com o armazenamento de imagens (S2/S3) | **Implementado antes da S6 (ADR 0013)**: upload restrito a PNG/JPEG/WebP, normalização WebP, chave interna e S3 compatível em produção; disco local somente em desenvolvimento. |
| D23 | Unidade da embalagem na edição de insumo | Guardar a unidade digitada (coluna nova) · mostrar a unidade base | **Unidade base (ADR 0007)**: sem coluna nova; insumo em kg aparece como 1000 g. Confirmar |
| D24 | Limite do preço em lote | Sem limite · 200 por vez | **200 por vez (ADR 0007)**: tela mostra os 200 primeiros ativos e avisa. Confirmar com o dono do produto |
| D25 | Taxa de pagamento usada no preço sugerido | Maior taxa (Pix/cartão) · forma escolhida em cada venda | **Maior taxa (ADR 0008)**, por segurança; a simulação pode receber `taxaPagamentoPercent` explícita |
| D26 | Arredondamento dos preços | Regras explícitas por modo | **Sempre para cima** nos modos de múltiplos e final ,90; `NENHUM` arredonda para o centavo mais próximo (ADR 0008) |
| D27 | Preço praticado após mudança de custo | Automático · ação explícita | **Não muda sozinho**; aplicar o sugerido exige ação explícita (ADR 0008) |
| D28 | Insumo `OUTRO` em produto | Ingrediente · ignorado · embalagem | **Conta em `custoIngredientes`** para não perder custo (ADR 0008) |
| D29 | Foto de produto | S3 · depois da S3 | **Fora da S3**: a infraestrutura de mídia definida na ADR 0013 pode ser reutilizada, mas foto de produto continua fora de escopo até decisão própria. |
| D30 | Fator de correção em `ProdutoItem` de insumo | Aplicar FC · quantidade bruta | **Quantidade tratada como bruta; FC não se aplica**, pois `ProdutoItem` não tem `quantidadeEhBruta` (ADR 0008) |
| D31 | Excluir receita ou produto em uso | Exclusão física · desativação | **Soft delete**; receita usada por receita ou produto ativo retorna `409 EM_USO`; produto pode ser desativado (ADR 0008) |
| D32 | Tempo de preparo | Por lote · por unidade vendida | **Produto: por unidade vendida** e entra na mão de obra; **receita: informativo**, não entra no custo (ADR 0008) |
| D33 | Status inicial do pedido manual | `PENDENTE` · `CONFIRMADO` | **PENDENTE**, com opção de confirmação explícita durante a criação (ADR 0010); confirmar com o dono do produto |
| D34 | Regras de vitrine no pedido manual | Bloqueiam · informativas | **Não bloqueiam**; a interface informa que prazo, pedido mínimo, aceitação de retirada/entrega e capacidade da vitrine não valem para cadastro manual; confirmar disponibilidade antes de aceitar (ADR 0010) |
| D35 | Recibo compartilhável | PDF no servidor · página imprimível | **PDF no servidor via jsPDF**; versão já fixada e assinatura `%PDF` verificada por integração (ADR 0010); confirmar formato com o dono do produto |
| D36 | Mensagem por transição | Envio automático · WhatsApp assistido | **WhatsApp assistido** com modelo e `wa.me`; sem link público remove a frase `{{link}}`; registra notificação e evento (ADR 0010) |
| D37 | Pagamento manual e estorno | Gateway · confirmação manual | **Confirmação manual imediata**; excesso do saldo recusado; estorno com motivo apenas para Dono/Gerente; total zero é pago (ADR 0010) |
| D38 | Desconto | Limite sobre subtotal · total | **Centavos sobre subtotal**; acima do limite exige Dono/Gerente, com motivo e auditoria (ADR 0010) |
| D39 | Edição do pedido | Até produção · sempre | **Só PENDENTE/CONFIRMADO**; linhas existentes mantêm preço snapshot e linhas novas usam preço atual (ADR 0010) |
| D40 | Cancelamento e reabertura | Cancelar até PRONTO · após saída; reabrir · duplicar | **Cancelar até PRONTO**, sem reabrir; pagamentos ficam registrados para eventual estorno; duplicar é a correção (ADR 0010); confirmar com o dono do produto |
| D41 | Entrega mínima | Agenda/zona · eventos de entrega | **Snapshot de endereço e taxa no pedido**; `SAIU_PARA_ENTREGA` cria/atualiza entrega e `ENTREGUE` conclui; zonas e atribuição ficam para S7 (ADR 0010) |
| D42 | Cliente mínimo | Cadastro amplo · nome e telefone | **Cadastro manual com nome e telefone E.164**; duplicidade retorna o cliente existente; consentimento e perfil ficam para S7 (ADR 0010) |
| D43 | Numeração sequencial | Antes da transação · na transação | **Dentro da transação de criação**, sem consumir número em falha (ADR 0010) |
| D44 | Permissão para transições | Seção 8.4 · tabela 10.9 | **Transições livres** entre status do fluxo para qualquer membro autenticado ([ADR 0042](decisoes/0042-kanban-padrao-e-transicoes-livres.md)); `CANCELADO` continua terminal via `/cancelar`. A tabela 10.9 anterior (ADR 0010) deixa de restringir saltos/papéis |
| D45 | Visibilidade por papel | Dados completos · filtrados por papel | **Custo/margem conforme permissão de custo; pagamento só Dono/Gerente/Atendente; Cozinha sem telefone/endereço; Entregador só entregas elegíveis** (ADR 0010) |
| D46 | Períodos de cardápios publicados | Sobreposição permitida · um cardápio por data | **Um cardápio publicado por negócio em cada data**; sobreposição recusada dentro de transação (ADR 0011); confirmar |
| D47 | Idempotência do checkout público | Sem chave · chave por negócio | **Chave obrigatória por negócio, vinculada ao hash do payload**; reenvio idêntico retorna o mesmo pedido (ADR 0011) |
| D48 | Quantidade bruta na S6 | Reaplicar FC no produto · respeitar D30 | **Insumo direto já é bruto; receita/sub-receita aplicam FC só quando `quantidadeEhBruta = false`** (ADR 0014). |
| D49 | Lista de compras repetida | Recalcular a existente · versionar | **Snapshot imutável; abrir a versão mais recente ou gerar nova lista explicitamente**, preservando versões e marcações (ADR 0014). |
| D50 | Custos de compras por papel | Todos veem · limitar | **Dono/Gerente veem custos; Cozinha vê e marca quantidades sem custos; Atendente/Entregador não acessam**. Texto e PDF seguem a mesma regra (ADR 0014). |
| D51 | E2E na entrega de funcionalidades | Exigir · dispensar | **E2E fora do gate de entrega; o dono do produto valida manualmente**. A validação local segue a seção 22.7. Os checks do CI seguem o workflow do repositório (ADR 0017). |
| D56 | Convites RF-008 | Link sem expiração · link com token e expiração | **Token aleatório com hash no banco, uso único e validade de 7 dias; convites pendentes contam no limite do plano; tenant de piloto sem assinatura não recebe limite artificial** (ADR 0019). |
| D57 | Saldo manual de insumos (RF-801/802) | Unidade, ajuste e negativo | Unidade base, ajuste pela contagem física, motivo obrigatório e saldo não negativo ([ADR 0023](decisoes/0023-estoque-manual-de-insumos.md)). |
| D58 | Compras registradas (RF-804) | Entrada em estoque e custo por item | Entrada transacional com atualização opcional do custo e do preço equivalente da embalagem, preservando seu tamanho ([ADR 0024](decisoes/0024-compras-registradas.md)). |
| D59 | Consumo da ordem (RF-505/803) | Ficha congelada na geração, baixa pela produção real | Uma ordem por dia, consumo agregado por insumo, baixa e conclusão atômicas ([ADR 0025](decisoes/0025-ordens-de-producao.md)). Sem Estoque, a marcação leve (RF-509 / D91, [ADR 0070](decisoes/0070-marcacao-leve-de-producao.md)) registra quantidade sem baixa e não altera este fluxo. |
| D60 | Estoque de produtos prontos (RF-805/408) | Controle individual por produto | Conclusão credita produção. Pedido pronto dá baixa, com estorno no retrocesso ou cancelamento ([ADR 0026](decisoes/0026-estoque-de-produtos-prontos.md)). |
| D61 | Saldo na lista de compras (RF-504/801) | Abater saldo com Estoque ativo | Congelar saldo e falta por versão e incluir no checklist apenas compras necessárias ([ADR 0027](decisoes/0027-estoque-na-lista-de-compras.md)). |
| D62 | Painel financeiro e margens (RF-901/902/906) | Período por entrega e custos gravados no pedido | Resumo de pedidos confirmados em diante, margem por pedido e produto, fechamento com custo direto + indiretos por competência sem dupla contagem; acesso Dono/Gerente ([ADR 0028](decisoes/0028-painel-financeiro-e-margens.md), [ADR 0075](decisoes/0075-custos-indiretos-e-fechamento.md)). |
| D63 | Backoffice do piloto (RF-010) | Convite em cortesia e suporte temporário | Registro do Pix manual e suporte de leitura auditado ([ADR 0029](decisoes/0029-backoffice-do-piloto.md)). |
| D64 | Métricas de produto (#37) | Reaproveitar registros dos serviços | Metadados em auditoria e visão agregada no backoffice ([ADR 0030](decisoes/0030-metricas-do-produto.md)). |
| D65 | Privacidade dos clientes (RF-703) | Anonimizar após fechar pedidos em aberto | Preservar histórico financeiro e remover dados de contato e links antigos ([ADR 0031](decisoes/0031-privacidade-do-cliente.md)). |
| D66 | Trial SaaS de 14 dias (RF-006) | Pro em teste com transição para Grátis | Consulta por Dono/Gerente e expiração idempotente ([ADR 0032](decisoes/0032-trial-e-consulta-de-assinatura.md)). |
| D67 | Uso e limites do plano (RF-007) | Mês civil do tenant e operações transacionais | Contadores, avisos e bloqueio por recurso ([ADR 0033](decisoes/0033-uso-e-limites-do-plano.md)). |
| D52 | Cobrança SaaS (S8) | Agora · depois | **Aprovada para a Fase 1b**: Asaas sandbox, Essencial a R$ 39,90/mês, trial de 14 dias, limites e webhook idempotente ([ADR 0034](decisoes/0034-cobranca-fase-1b-asaas.md)). |
| D53 | Pix estático (RF-311) | Só chave em texto · BR Code com QR | **BR Code estático com saldo exato, txid `PED` + número, chave validada (inclui CNPJ alfanumérico) e recebedor configurável; pagamento segue manual** (ADR 0018). Negócio sem nome e cidade do recebedor continua só com a chave em texto. |
| D54 | Histórico e CSV (RF-106, RF-107) | Limiar, formato e confirmação | Alta acima de 10% no custo unitário; CSV até 500 linhas, prévia obrigatória e gravação integral ([ADR 0020](decisoes/0020-historico-e-csv-de-insumos.md)). |
| D55 | Sinal e saldo (RF-413) | Percentual e arredondamento | Sinal para cardápio de encomenda, com percentual inteiro, snapshot em centavos e Pix por etapa ([ADR 0021](decisoes/0021-sinal-e-saldo.md)). |
| D68 | Cobrança Fase 1b | Gateway e preço | **Asaas sandbox; Essencial R$ 39,90/mês; sem venda do Pro até completar F2** ([ADR 0034](decisoes/0034-cobranca-fase-1b-asaas.md)). |
| D69 | UX transversal do backoffice | Paginação, filtros e formulários longos | **Listas grandes usam cursor e filtro na URL; formulários independentes usam abas com um único salvar; vitrine, checkout e novos fluxos de pagamento ficam fora deste escopo** ([ADR 0040](decisoes/0040-paginacao-e-formularios-do-backoffice.md)). Exemplo canônico e limite 15: D74 / [ADR 0050](decisoes/0050-receitas-como-padrao-do-backoffice.md). |
| D70 | Tela de estoque (RF-801/802/804/805) | Tabela paginada com busca · formulário com abas e autocomplete | **Lista pesquisável de saldos (cursor 15, filtro abaixo do mínimo) como entrada; Gerenciar abre o formulário do item; compras e nota no cabeçalho** ([ADR 0054](decisoes/0054-lista-de-saldos-do-estoque.md); histórico/compras ainda paginados, ADR 0041). |
| D71 | Provedor da IA assistiva (RF-108, RF-1101) | Serviço OCR separado · OpenRouter para texto e visão | **OpenRouter nos dois fluxos, com `google/gemma-4-26b-a4b-it:free` como padrão multimodal, fallback de modelos gratuitos e TokenRouter em `429`, `OPENROUTER_API_KEY`/`TOKENROUTER_API_KEY` no servidor e revisão humana obrigatória; `OCR_SERVICE_URL` permanece apenas como compatibilidade legada** ([ADR 0044](decisoes/0044-openrouter-ia-assistiva.md), [ADR 0045](decisoes/0045-tokenrouter-fallback-rate-limit.md)). Comparação A/B/C e conjunto dourado no CI ficam como follow-up da compra por foto no assistente ([ADR 0083](decisoes/0083-compra-por-foto-no-assistente.md)). |
| D72 | Nutrição com g e ml misturados (RF-209) | Recusar · converter por densidade · somar por item com rendimento | **Com rendimento/peso final informado, cada item escala macros na própria base; sem rendimento, uma única base** ([ADR 0046](decisoes/0046-nutricao-massa-e-volume-misturados.md)). |
| D73 | Design system no piloto de pedidos (RF-402) | Jota · shadcn/ui · Astryx | **Astryx também em `/pedidos`** (lista e kanban), conforme [ADR 0053](decisoes/0053-pedidos-no-padrao-do-painel.md). O piloto shadcn (ADR 0049) foi substituído. |
| D74 | Padrão visual/CRUD do backoffice | Espalhado · módulo canônico | **Receitas é a referência** de lista (cursor, limite 15, Table/Cartao) e formulário multi-etapa (abas numeradas, salvar e continuar, excluir com confirmação); guia em [`docs/padroes/backoffice-crud.md`](padroes/backoffice-crud.md) ([ADR 0050](decisoes/0050-receitas-como-padrao-do-backoffice.md)). |
| D75 | Identidade visual da etiqueta (RF-211) | Térmica · colorida | **Dois downloads individuais de 80 mm**. A versão colorida usa a marca do negócio e ajusta a altura ao conteúdo ([ADR 0051](decisoes/0051-etiqueta-colorida-com-marca.md)). |
| D76 | Importação de insumo por foto (RF-108, RF-1101) | Cadastro pelo nome e rótulo | **Aba de foto em Importação**, com nutrientes estimados e preço inicial zerado ([ADR 0052](decisoes/0052-importacao-de-insumo-por-foto.md)). |
| D77 | Exclusão em listagens do backoffice | Apenas edição · listagem e edição | **A ação por item aparece na listagem inicial e na edição, com confirmação antes de executar**, respeitando permissões e regras de domínio ([ADR 0053](decisoes/0053-exclusao-na-listagem.md)). |
| D78 | Lista de saldos do estoque (RF-801/805) | Só Typeahead · lista + gerenciar | **Lista com busca e situação na URL; Gerenciar abre o item** ([ADR 0054](decisoes/0054-lista-de-saldos-do-estoque.md)). |
| D79 | Importação de nota de compra (RF-806) | Digitação manual · foto com revisão | **Foto via visão multimodal; revisão humana vincula ou cria insumo; confirmação pela compra registrada; foto não é gravada** ([ADR 0055](decisoes/0055-importacao-de-nota-de-compra.md)). |
| D80 | Seeds de tenants de demonstração no mesmo banco | Copiar catálogo · módulo reutilizável com IDs por slug | **Catálogo compartilhado em `seed-demo/geral.ts`; Cozinha Demo preserva os IDs históricos e os demais tenants derivam IDs de compra do slug** ([ADR 0056](decisoes/0056-seed-reutilizavel-e-ids-por-slug.md)). |
| D81 | Geração recorrente (RF-411) | Cron diário | A janela abre até 24 horas antes do corte. O painel registra pedidos, pulos e avisos ([ADR 0057](decisoes/0057-geracao-de-pedidos-recorrentes.md)). |
| D82 | Canal de venda próprio | Vitrine pública · só gestão interna | **Sem vitrine/checkout público.** Pedidos entram por canais externos ou cadastro manual; `CanalPedido.VITRINE` permanece só para histórico ([ADR 0059](decisoes/0059-remocao-da-vitrine-publica.md)). Extensível para iFood (#128). |
| D107 | Integração iFood (#128) | App distribuído · centralizado PDV | **App centralizado** (CNPJ Pratio); webhook HMAC + polling 5 min; vínculo `merchantId`→tenant; taxas discriminadas no pedido; Fase 1+2 juntas para homologação ([ADR 0088](decisoes/0088-integracao-ifood-app-centralizado.md)). |
| D108 | WhatsApp no assistente (#130) | Só Telegram · segundo canal no n8n · Chat SDK | **Segundo canal no protótipo n8n**; identidade estável = BSUID; mesma API e confirmação do Telegram; sem áudio/foto/templates nesta fatia ([ADR 0089](decisoes/0089-whatsapp-como-canal-do-assistente.md)). |
| D109 | MCP nativo (#187, #188, #212) | Só n8n · OAuth primeiro · Bearer por usuário | **`/api/mcp` com token por usuário** (`TokenAssistente`), canal `MCP`, auditoria de origem; M1–M2 + criar pedido por IDs (RF-1303–1307); cancelamento de pedido via `pratio_pedido_cancelar`; lista de compras só leitura; OAuth fica para M0b; leituras não consomem créditos ([ADR 0090](decisoes/0090-mcp-nativo-token-e-auditoria-de-origem.md), [ADR 0097](decisoes/0097-mcp-correcoes-pool-paginacao-cancelamento.md)). |
| D110 | Catálogo MCP de leitura expandida (#213, RF-1308) | Resources/Prompts primeiro · só tools já no RF-1302 · tools novas com services prontos | **Tools de leitura reaproveitam os services do painel, com os mesmos papéis e módulos; Pix e mensagem só geram texto; autenticação Bearer permanece** ([ADR 0098](decisoes/0098-mcp-catalogo-leitura-expandida.md)). |
| D83 | Assistente por chat (Fase 0/1) | Só painel · API + n8n | **API `/api/assistente/v1`** com segredo de servidor + vínculo canal→usuário/tenant; n8n só como protótipo de canal; só leitura nesta fase ([ADR 0060](decisoes/0060-assistente-api-prototipo-n8n.md); #130). |
| D84 | Lotes de estoque (RF-807) | Saldo agregado e lotes · controle de vencimento | **Primeiro lote a vencer é baixado primeiro. Lotes vencidos ficam fora das baixas automáticas. Estoque e Hoje alertam até sete dias antes da validade.** ([ADR 0061](decisoes/0061-lotes-e-validade-no-estoque.md)). |
| D85 | Recebimento de compras (RF-808) | Entrada no lançamento · conferência antes da entrada | Uma confirmação por compra, com motivos de divergência e movimentação apenas das quantidades recebidas ([ADR 0062](decisoes/0062-conferencia-no-recebimento-de-compras.md)). |
| D86 | Correções da revisão Da Gabs (#124) | Itens soltos · pacote coerente | Pedido `ENTREGUE` manda na agenda; quantidades de exibição arredondadas; onboarding por marco ou nome+endereço; checklist sem cardápio; um skip link; previsão de Hoje em uma consulta; faturamento declara taxa de entrega ([ADR 0063](decisoes/0063-correcoes-revisao-da-gabs.md)). |
| D97 | Parcelas do custo de compras (RF-503/504, #140) | Rateio de embalagens | Atribuir à produção as embalagens necessárias para cobrir a demanda após abater saldo; as demais são reposição do mínimo. O motivo acompanha as quantidades, inclusive quando a mesma embalagem cobre ambas ([ADR 0080](decisoes/0080-motivo-e-parcelas-das-compras.md)). |
| D87 | Estoque mínimo na lista de compras (RF-503, RF-504) | Apenas demanda · demanda e reposição | Repor o mínimo de estoque em novas versões, inclusive sem demanda. Painel e assistente usam o mesmo snapshot ([ADR 0064](decisoes/0064-estoque-minimo-na-lista-de-compras.md)). |
| D88 | Auditoria do assistente (#137) | Logs no n8n · registros no Pratio | Uma linha por mensagem e por chamada de modelo, com atribuição ao usuário do vínculo e retenção do texto por 90 dias ([ADR 0065](decisoes/0065-auditoria-de-mensagens-do-assistente.md)). |
| D89 | Marcação confirmada no assistente (RF-504, #137) | Escrita direta · prévia persistida | Ação confirmada e auditada em transação, com reversão por cinco minutos ([ADR 0066](decisoes/0066-marcacao-de-compras-confirmada-no-assistente.md)). |
| D90 | Layout de Hoje e Produção (#143, #144) | Mobile-first nestas telas · desktop como referência | **Desktop como referência em `/hoje` e `/producao`, celular em uma coluna**, estendendo a ADR 0038. A ADR 0067 entra na primeira PR de #143 ou #144. Decisão do Augusto em 05/12/2026. |
| D91 | Marcar produzido sem Estoque (RF-509, #146) | Só com Estoque (ADR 0025) · marcação leve | **Marcação leve por produto e dia, sem baixa de insumo.** Com Estoque ligado, a ordem e a baixa continuam iguais (D59, ADR 0025). Decisão do Augusto em 05/12/2026. Implementação: [ADR 0070](decisoes/0070-marcacao-leve-de-producao.md). |
| D92 | Ordens de produção da semana (RF-510, #147) | Uma por dia · gerar as diárias de uma vez · ordem semanal única | **Gerar as ordens diárias do período (até 7 dias) de uma vez**, sem ordem semanal única. Decisão do Augusto em 05/12/2026 (opção B); implementação antecipada: [ADR 0073](decisoes/0073-ordens-de-producao-do-periodo.md). |
| D93 | Impressão da produção (RF-511, #148) | Não imprimir · folha no navegador · PDF no servidor | **Folha do dia ou do período pelo navegador.** Comparação com a semana anterior e PDF no servidor ficam de fora. Decisão do Augusto em 05/12/2026. Implementação: ADR 0068. |
| D94 | Status do pedido no assistente (RF-403) | Só no painel · prévia confirmada no chat | **O chat prepara e confirma a transição operacional.** Cancelamento com motivo continua no painel. A reversão vale por cinco minutos se o status não mudou ([ADR 0071](decisoes/0071-status-de-pedido-no-assistente.md)). |
| D95 | Pagamento no assistente (RF-404) | Só no painel · prévia confirmada no chat | **O chat prepara e confirma o pagamento** (valor em reais → centavos). Dono e gerente desfazem em até cinco minutos; atendente só confirma ([ADR 0072](decisoes/0072-pagamento-no-assistente.md)). |
| D96 | Custos indiretos e fechamento (#165) | Só Configurações · Financeiro com vigência | **CRUD no Financeiro com categorias e histórico mensal; rateio pelos vigentes; snapshot direto×indireto no pedido; fechamento por competência sem dupla contagem** ([ADR 0075](decisoes/0075-custos-indiretos-e-fechamento.md)). |
| D97 | Quando invalidar alergênicos (#159) | Qualquer mudança de quantidade · só conjunto de itens | **Quantidade/unidade/ordem não invalidam; troca de itens do produto ou da receita usada sim** ([ADR 0076](decisoes/0076-revisao-de-alergenicos-quando-invalidar.md)). R2–R4/R6 depois da #161. |
| D98 | Margem vs markup (#157, #164) | Markup · margem sobre o preço · modo por negócio | **Mantém margem sobre o preço** com teto dinâmico e texto explicativo; markup/modo por negócio só se produtores confirmarem ([ADR 0077](decisoes/0077-margem-sobre-o-preco.md)). |
| D99 | Produto personalizado (#167) | Sem vínculo · cliente opcional + unicidade por escopo | **Cliente opcional no produto**; nome único por escopo (genérico vs mesmo cliente); filtro e coluna na lista; personalizado só no pedido do cliente e fora do cardápio; anonimização desvincula ([ADR 0078](decisoes/0078-produto-personalizado-por-cliente.md)). |
| D100 | Pacotes pré-pagos (RF-415, #172) | Crédito em reais · unidades elegíveis; receita na venda · no consumo; módulo pago · núcleo | **Saldo em unidades elegíveis; receita no consumo; recebido antecipado na venda; recurso do núcleo nesta fatia; recorrência automática fora de escopo** ([ADR 0081](decisoes/0081-pacotes-prepagos.md)). |
| D101 | Agenda de encomendas (RF-416, #173) | Capacidade em pedidos, unidades ou as duas; aviso · bloqueio ao exceder; dia bloqueado com aviso · bloqueio total; dias da semana + bloqueios · só bloqueios; `CapacidadeDia` agora · depois | **Pedidos e unidades opcionais; aviso com confirmação no pedido manual e evento `CAPACIDADE`; dia bloqueado avisa e a recorrência pula; dias da semana fixos + bloqueios pontuais; sobrescrita pontual de capacidade fica para issue filha** ([ADR 0082](decisoes/0082-agenda-aviso-capacidade.md)). |
| D102 | Compra por foto/texto no assistente (RF-806, #178) | Só painel · chat com rascunho e prévia | **Fatia 1: leitura síncrona (foto ou JSON) → rascunho 7 d → `COMPRA_REGISTRAR` só ALTA/escolhidos; sem criar insumo no chat; compra `LANCADA` e estoque no recebimento; no Telegram, OCR Somark + agente SEFAZ-SP (ADR 0087); painel mantém D71** ([ADR 0083](decisoes/0083-compra-por-foto-no-assistente.md), [ADR 0087](decisoes/0087-ocr-somark-e-agente-nfce-sefaz.md)). |
| D103 | Ações do assistente no painel (#179) | Só chat · painel com histórico | **Aba Ações em Configurações → Assistente; Dono/Gerente veem todas e demais só as próprias; desfazer com as mesmas regras/prazo do chat; timeline com “via Telegram (nome)”** ([ADR 0084](decisoes/0084-acoes-do-assistente-no-painel.md)). |
| D104 | Limite do assistente por plano (#180) | Sem limite · créditos · custo em R$ | **Créditos mensais (1 msg / 5 foto); Grátis 50, Essencial 300, Pro 1.500; esgotado bloqueia IA mas não confirmar/desfazer; teto de custo unificado; extras via backoffice** ([ADR 0085](decisoes/0085-creditos-do-assistente-por-plano.md)). |
| D105 | Detalhe do negócio no backoffice (RF-010) | Só lista · detalhe com ações | **`/admin/negocios/[id]` com uso, módulos, saúde e timeline; admin pode Pro/trial/overrides; módulos só com “Aplicar módulos do plano”; catálogo editável em `/admin/planos`** ([ADR 0086](decisoes/0086-detalhe-negocio-e-gestao-assinatura.md)). |
| D106 | OCR da nota no assistente Telegram (RF-806) | OpenRouter visão · Somark + SEFAZ | **Somark `/parse/sync` + agente que lê a NFC-e no portal SEFAZ-SP (QR); Pratio só casa insumos** ([ADR 0087](decisoes/0087-ocr-somark-e-agente-nfce-sefaz.md)). |
| D107 | CMV real × teórico (#189, RF-908) | Estoque inicial+compras−final · consumo por movimentação | **CMV teórico = custo direto dos pedidos; CMV real = saídas de insumo valoradas pelo custo de compra do lote (D130); sem compra, custo cadastrado; compras só informativas; sem ESTOQUE → real null** ([ADR 0091](decisoes/0091-cmv-real-vs-teorico.md), [ADR 0118](decisoes/0118-custo-e-margem-realizados.md)). |
| D100 | Etiqueta marca, prazo e porções (#160, #162, #163) | Térmica padrão · marca opcional | **Marca como padrão com logo**; Fab/Val em destaque; porções = peso ÷ porção (RF-1006); P&B e prévia no painel ([ADR 0079](decisoes/0079-etiqueta-marca-e-prazo.md); atualiza ADR 0051). |
| D108 | Ficha escalada e preparo na produção (#194, RF-502/RF-511) | Só por unidade · total do dia + preparo | **Insumos totais para a quantidade planejada na gaveta, no painel e na folha; modo de preparo e tempo das receitas e sub-receitas quando preenchidos; folha com opção "Incluir preparo"; Cozinha nunca recebe custo** ([ADR 0093](decisoes/0093-ficha-escalada-na-producao.md)). |
| D109 | Conclusão do dia com lote e divergência (#195/#196, RF-505/RF-807) | Lote aleatório · etiqueta depois; 409 trava a produção sem saldo | **Concluir pergunta validade e código legível `OP-AAAAMMDD-N`, cria o lote e abre as etiquetas do dia; saldo insuficiente vira AJUSTE com motivo fixo + auditoria + item no "Precisa de você", ou entrada rápida para corrigir; saldo nunca negativo; sem mudança de schema** ([ADR 0094](decisoes/0094-conclusao-com-lote-e-divergencia.md)). |
| D111 | Rendimento real por receita (#204) | Ficha fixa · média automática · média com confirmação | **A cozinha informa o rendimento real; a média dos últimos N lotes avisa na receita; a ficha só muda com confirmação, recalcula custo/margem e guarda versão** ([ADR 0099](decisoes/0099-rendimento-real-por-receita.md)). |
| D112 | Busca global do painel (RF-512, #152) | Só listas · paleta Ctrl K | **`CommandPalette` no topo, endpoint `GET /api/v1/busca` com até 5 itens por grupo; clientes e telefone só para quem acessa clientes; sem valores em dinheiro** ([ADR 0100](decisoes/0100-busca-global-do-painel.md)). |
| D113 | Build da Vercel após o #216 | Só rebuild · recuperar P3009 | **Se `20261219120000_rendimento_real_receita` estiver marcada como falha, o `vercel-build` resolve o registro conforme o schema e aplica de novo** ([ADR 0101](decisoes/0101-prisma-generate-no-build-da-vercel.md)). |
| D114 | Compras por fornecedor (#199, RF-504/RF-508) | Só categoria · alternar categoria/fornecedor | **Agrupar pelo `fornecedorSnapshot` da versão, com Sem fornecedor ao final; texto e PDF seguem o agrupamento; custo só para Dono e Gerente; botão Gerar lista da semana no topo da Produção** ([ADR 0102](decisoes/0102-compras-por-fornecedor.md)). |
| D115 | Perdas e relatório de desperdício (#200, RF-801/RF-802/RF-908) | Só texto livre · motivo padronizado e relatório | **Motivo padronizado opcional na coluna `motivoPadrao` mantendo texto livre; obrigatório em `PERDA`; atalhos no item, no Hoje e no modo foco com baixa FEFO; relatório do período por motivo/item e % das compras recebidas fechando com o CMV real; Cozinha sem custos** ([ADR 0103](decisoes/0103-perdas-e-relatorio-de-desperdicio.md)). |
| D116 | Monitor de preços de insumos (#224) | Atualizar custo · só comparar | **Coleta semanal compartilhada dos preços públicos de Super Pague Menos, São Vicente e Tenda em Salto/SP; catálogo global sem tenant; ligação e comparativo por tenant; sem alterar custo do insumo; Cozinha sem o módulo** ([ADR 0104](decisoes/0104-monitor-de-precos-de-mercado.md)). |
| D117 | Motor de preços de mercado (#225) | Regras determinísticas · fallback Crawl4AI/LLM gratuito | **Correspondência separa tipo de produto e tamanho vem do nome ou da página pública; conjunto dourado e `pnpm avaliar:mercados` documentam precisão (baseline 39,22% → 95,24%); falhas de parser viram `falhasDeParser`, `semDadosDesde` e mensagem clara; Crawl4AI + OpenRouter `:free` só como fallback opt-in da CLI, sem TokenRouter/pago, respeitando `robots.txt` e sem burlar CEP/login; coleta não grava `Insumo`/`InsumoPrecoHistorico`; adoção operacional da IA adiada** ([ADR 0105](decisoes/0105-motor-precos-dourado-e-ia-gratuita.md), [relatório](relatorios/225-motor-precos.md)). |
| D118 | Comparativo sem ligação confirmada (#224/#225) | Só preço confirmado · sugestão visível | **Sem ligação confirmada, o comparativo mostra o preço da melhor sugestão comparável com o selo “sugestão”; a confirmação continua na aba Ligações; oferta posterior à falha não fica escondida por erro antigo** ([ADR 0106](decisoes/0106-comparativo-com-sugestao-pendente.md)). |
| D119 | Marcas no comparativo de compras (#227) | Uma sugestão por mercado · todas as marcas e filtro por texto | **Sem marca escrita, o comparativo lista uma linha por produto comparável aceito para o insumo, com `ProdutoMercado.nome` e insumo visíveis; com texto em Marca, filtra por substring sem diferenciar maiúsculas/acentos e mostra lista vazia quando não há oferta; mercado sem aquele produto fica vazio; ligação confirmada segue identificada ao lado das sugestões; sem coluna `marca` e sem gravar `Insumo`/`InsumoPrecoHistorico`** ([ADR 0107](decisoes/0107-marcas-no-comparativo-de-compras.md)). |
| D120 | Novos mercados e pipeline IA → Crawler → Pós-IA na CLI | Só 3 mercados e fallback pontual · 6 mercados na CLI com 3 estágios | **Sonda Delivery, Max Atacadista e Delta entram em `CodigoMercadoSalto` e na CLI (`--mercado`), sem alterar a UI `/compras`; com `--ia`, o texto da CLI passa por pré-análise de IA (`openrouter/free`/`:free`), crawler (`Crawl4AI` respeitando `robots.txt` por host, com extração de múltiplas ofertas) e pós-processamento de IA que nunca altera `precoCentavos` nem `Insumo`** ([ADR 0108](decisoes/0108-novos-mercados-e-pipeline-ia-cli.md)). |
| D121 | Sonda pelo CEP de configuração e mercados sem preço público | Preço padrão da Mooca · loja do CEP configurado | **A coleta da Sonda usa o CEP de `MercadoFonte`; Salto 2 (`13327-300`) grava só preço com afiliação Salto 2 e lê as páginas seguintes; CEP não atendido ou loja Salto 1 sem grade pública falha sem gravar; `/compras` continua só com as três lojas de Salto; Max e Delta sem preço público ou com HTTP 403 falham isolados, sem crawler para contornar** ([ADR 0109](decisoes/0109-sonda-cep-e-mercados-indisponiveis.md)). |
| D122 | Relatório de preços pela CLI | Consulta ao catálogo · nova coleta | **`pnpm analisar:mercados` consulta ofertas já coletadas e sugere o menor preço por tipo e unidade, com data e revisão de equivalência; `--ia` ativa interpretação e filtragem gratuitas opcionais, com fallback determinístico; não altera custos** ([ADR 0111](decisoes/0111-analise-precos-cli.md)). |
| D123 | Pesquisa de preços no painel de compras | Catálogo compartilhado · pesquisa por cozinha | **Dono e Gerente salvam mercados, CEP, alimentos padrão e IA por cozinha e iniciam uma pesquisa com resultado por alimento e unidade. CEP consulta cobertura pública do Tenda; a pesquisa não grava no catálogo global nem altera custos** ([ADR 0110](decisoes/0110-configuracao-e-pesquisa-de-mercado.md)). |
| D124 | Uso de tokens de IA | Medição local por chamada · histórico global comparável | **Clientes OpenRouter de mercado devolvem tokens de entrada/saída/total e cada estágio reporta etapa, modelo, custo e latência, inclusive em tentativa com JSON inválido; `usos_tokens_ia` grava execuções da CLI e da pesquisa do painel sem interromper o fluxo em falha de persistência; `coleta:mercados --ia` imprime o total de tokens de cada etapa do pipeline; `pnpm uso:ia` compara totais por etapa/modelo/provedor e execuções; custo estimado conservador em centavos e sem IA quando `--ia` não é usado** ([ADR 0112](decisoes/0112-uso-e-comparacao-de-tokens-ia.md)). |
| D125 | IA de mercado no Vercel AI Gateway | Só OpenRouter `:free` · créditos do Gateway opt-in | **`--ia` permanece no OpenRouter gratuito; `--gateway` implica o mesmo pipeline da CLI e usa `https://ai-gateway.vercel.sh` com `AI_GATEWAY_API_KEY` ou `VERCEL_OIDC_TOKEN`; modelo padrão `google/gemini-2.5-flash-lite`; falha cedo sem chave; cron, painel e `--ia` isolado não gastam créditos do Gateway** ([ADR 0113](decisoes/0113-ia-mercado-vercel-ai-gateway.md)). |
| D126 | Análise da lista de alimentos na CLI | Um produto por comando · mesma lista da coleta | **`pnpm analisar:mercados --lista alimentos.txt` analisa cada alimento do catálogo já coletado, com resumo por tipo e unidade e totais de tokens/custo quando `--ia` ou `--gateway` estiverem ativos; não dispara coleta nem altera custos** ([ADR 0114](decisoes/0114-analise-lista-alimentos-cli.md)). |
| D127 | Correções e alcance do MCP (#233) | Manter RF-1308 · corrigir contrato e expor o que o painel já faz | **`confirmarAoCriar` não grava; token só `leitura` não lista escrita; pedido MCP segue `MANUAL` com marca `via MCP`; cardápio, comparativo e gerar lista entram com as regras do painel; prompts `como_esta_o_dia` e `fechar_este_pedido`; endereço único `/api/mcp`** ([ADR 0115](decisoes/0115-mcp-contrato-cardapio-comparativo-lista.md)). |
| D128 | Preparo consolidado por receita (#198, RF-502/RF-503/RF-511) | Só insumos · lista por receita com fornadas | **A visão Por receita soma a necessidade de cada receita e sub-receita do período, mostra rendimento útil, fornadas no teto e sobra; a mesma lista vai à folha e ao modo foco; Cozinha vê sem custos; insumos da lista fecham com a explosão** ([ADR 0116](decisoes/0116-preparo-consolidado-por-receita.md)). |
| D129 | Fichas vs compras no Financeiro (#231) | Substituir o CMV · leitura ao lado | **No mesmo período do Financeiro, fichas dos pedidos e compras `RECEBIDA`/`DIVERGENTE` lado a lado por insumo, com diferença em quantidade e reais; o bloco não recalcula o CMV; sem Estoque o lado da compra fica vazio; Cozinha sem a tela; leitura não altera custo** ([ADR 0117](decisoes/0117-fichas-vs-compras-no-financeiro.md)). |
| D130 | Custo e margem realizados por ordem e produto (#205, RF-205/RF-902/RF-908) | CMV só por período/insumo · custo da ordem pelo lote | **Custo realizado da ordem pelos movimentos, perdas do dia e preço de compra do lote; sem compra usa o cadastro e sinaliza; CMV real do período passa a usar o mesmo custo para fechar com a soma das ordens (±1 centavo); lista de produtos e Financeiro mostram margem planejada e realizada com a causa do desvio; Cozinha sem custo** ([ADR 0118](decisoes/0118-custo-e-margem-realizados.md)). |

---

## 20. Glossário

| Termo | Significado |
| --- | --- |
| **Tenant** | Negócio de um produtor; unidade de isolamento de dados |
| **Insumo** | Matéria-prima, embalagem ou material comprado |
| **Receita** | Preparo reutilizável com rendimento (ex.: massa de brigadeiro) |
| **Produto** | Item vendável composto de insumos e receitas (ex.: marmita, caixa de brigadeiros) |
| **Ficha técnica** | Composição, custo, rendimento e modo de preparo de um produto ou receita |
| **Fator de correção (FC)** | Peso bruto ÷ peso líquido; mede perda por limpeza e aparas |
| **Fator de cocção (FCoc)** | Peso cozido ÷ peso cru |
| **Rendimento** | Quantidade pronta que a receita produz |
| **Margem alvo / real** | Margem desejada no preço sugerido / margem efetiva do preço praticado |
| **Cardápio** | Conjunto de produtos oferecidos em um período, publicável na vitrine |
| **Vitrine** | Página pública do tenant para o cliente final fazer pedido |
| **Corte** | Horário limite para aceitar pedidos de uma data |
| **Capacidade** | Limite de unidades que o produtor consegue produzir por item e por dia |
| **Explosão de insumos** | Conversão de produtos pedidos em necessidade de insumos |
| **Snapshot** | Cópia de preço e custo gravada no pedido no momento da venda |
| **Assinatura de cliente** | Pedido recorrente (ex.: plano semanal de marmitas) |
| **Módulo** | Conjunto opcional de funcionalidades ativável por tenant |
| **PDV/Fiscal** | Emissão fiscal e ponto de venda; fora do MVP |

---

## 21. Design System

O [ADR 0092](decisoes/0092-migracao-do-design-system.md) substitui a adoção exclusiva de Astryx. O padrão para rotas novas e migradas é shadcn/ui sobre Base UI, Tailwind CSS 4 e React 19. As subseções abaixo são referência do Astryx nas rotas legadas até o corte final.

- `styles/tokens-pratio.css` fornece os tokens experimentais para os dois sistemas na amostra. A plataforma mantém o tema Pratio original em claro e escuro.
- Cada onda migra página, loading, error e componentes da rota e remove suas entradas de `LEGADO_ASTRYX`.
- A moldura compartilhada pode envolver rotas legadas durante a Onda 1.
- O kit fica em `components/ui`. Wrappers de domínio ficam em `components/comuns-v2`. Primitivos Base UI, Sonner, cmdk e react-day-picker ficam encapsulados no kit.

**Pedidos (RF-402):** lista e kanban usam Astryx, como o restante do painel ([ADR 0053](decisoes/0053-pedidos-no-padrao-do-painel.md)). A exceção shadcn do ADR 0049 não vale mais.

> **Referência para UI legada.** Fonte: [astryx.atmeta.com](https://astryx.atmeta.com/components) e a CLI oficial `@astryxdesign/cli` (versão verificada na criação deste documento: **0.7.17**). A documentação do site é renderizada no cliente; **a fonte confiável para o agente é a CLI** (`npx @astryxdesign/cli ...`) ou o servidor MCP oficial, que respondem para a versão instalada.

### 21.1 O que é e por que usar

- Design system **open source (MIT)**, em **React + StyleX**, criado e mantido pela Meta, com **174 componentes/subcomponentes**, **58 templates de página**, **temas** prontos e **documentação feita para agentes** (CLI e MCP).
- Os estilos dos componentes vêm **pré-compilados** (`astryx.css`); o app **não precisa de compilador StyleX** para usar os componentes.
- Tokens semânticos (cor, espaçamento, raio, sombra, tipografia, movimento) com **modo claro/escuro** automático (`light-dark()`).
- Acessibilidade, foco e teclado já resolvidos nos componentes; i18n embutida com catálogo **`pt-BR`** (existe no repositório oficial em `packages/core/locales/pt-BR.json`).
- Categorias de componentes (do site): Action, Chat, Container, Content, Form Controls, Layout, Overlay, Table & List, Utility.

Pacotes relevantes:

| Pacote | Uso | Observação |
| --- | --- | --- |
| `@astryxdesign/core` | Componentes, hooks, i18n, `Theme` | Peer: `react` e `react-dom` ≥ 19, `@stylexjs/stylex` ^0.19 |
| `@stylexjs/stylex` | Peer do core | Instalar mesmo sem escrever StyleX |
| `@astryxdesign/theme-neutral` | Tema base | Outros: `butter`, `chocolate`, `gothic` (só escuro), `matcha`, `stone`, `y2k` |
| `@astryxdesign/cli` | CLI de docs, componentes, templates, temas, upgrade, MCP | Manter no projeto **e** opcionalmente global |
| `@astryxdesign/richtext` | Editor de texto rico | **Não usar** no MVP |
| `@astryxdesign/charts`, `@astryxdesign/lab` | Gráficos / experimentais | **Placeholders (`0.0.0-bootstrap.0`)**: **não usar** |

### 21.2 Decisões de adoção para este projeto

| Tema | Decisão |
| --- | --- |
| Estilo dos componentes | Pré-compilado do Astryx. **Sem compilador StyleX** no build do Next.js |
| Estilo próprio (layout/wrappers) | **Tailwind CSS 4 via ponte** `@astryxdesign/core/tailwind-theme.css` (classes mapeiam para tokens). `xstyle` só se o spike mostrar necessidade |
| Tema base | `pratio` estende `neutral` com a paleta e os tokens visuais do produto (D14) |
| Tema em produção | **Tema "built"** gerado por `astryx theme add` (SSR sem flash). **Não** usar tema em runtime em produção |
| Toasts | `useToast` (tipos `info` e `error`; sucesso = `info`) |
| Navegação | `LinkProvider` configurado com `next/link`; nunca `<a>` cru para rotas internas |
| i18n | `InternationalizationProvider` com `locale="pt-BR"`; textos do produto continuam no app |
| Gráficos | Recharts com tokens do Astryx (D16) |
| Versões | **Fixar versão exata** de todos os pacotes `@astryxdesign/*` (mesma release) |
| Navegadores | Metas oficiais Tier 1/Tier 2 (seção 21.12); regras especiais para a vitrine |

### 21.3 Instalação e configuração

**Pré-requisitos:** Next.js (App Router) com React 19 e Tailwind CSS 4.

```bash
pnpm add @astryxdesign/core @stylexjs/stylex @astryxdesign/theme-neutral
pnpm add -D @astryxdesign/cli
```

**Antes de rodar qualquer `pnpm astryx`**, adicione o script ao `package.json` (alias recomendado pela documentação para evitar caminho errado de binário por agentes):

```json
{
  "scripts": {
    "astryx": "node node_modules/@astryxdesign/cli/clients/cli/bin/astryx.mjs"
  }
}
```

```bash
# Gera AGENTS.md / CLAUDE.md com as regras do Astryx (não interativo)
pnpm astryx init
# Para o Cursor, em regra própria:
pnpm astryx init --features agents --agent-docs-path .cursor/rules/astryx.mdc

# Registra o tema e gera o módulo `astryx-themes.ts`
pnpm astryx theme add neutral
```

Se usar pnpm com restrição de idade de release, isente todo o escopo para não misturar versões: `minimumReleaseAgeExclude: ['@astryxdesign/*']` no `pnpm-workspace.yaml`.

`app/globals.css` — **a ordem das camadas é crítica** (sem ela, os estilos dos componentes vencem os utilitários do Tailwind):

```css
@layer reset, theme, base, astryx-base, astryx-theme, components, utilities;

@import "tailwindcss/theme.css" layer(theme);
@import "tailwindcss/preflight.css" layer(base);
@import "@astryxdesign/core/reset.css";
@import "@astryxdesign/core/astryx.css";
@import "@astryxdesign/theme-neutral/theme.css";
@import "@astryxdesign/core/tailwind-theme.css";
@import "tailwindcss/utilities.css" layer(utilities);
```

> Se o módulo gerado por `theme add` já importar o CSS do tema, remova a linha duplicada de `theme.css` do `globals.css`. Validar no spike.

`next.config.mjs` (recomendado pelo exemplo oficial; evita enviar todos os componentes client ao importar da raiz):

```js
/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: { optimizePackageImports: ['@astryxdesign/core'] },
}
export default nextConfig
```

`providers.tsx` (esboço a validar no spike; ajustar o nome real das props com `astryx component LinkProvider` e `astryx docs use-a-theme`):

```tsx
'use client'

import { Theme } from '@astryxdesign/core/theme'
import { InternationalizationProvider } from '@astryxdesign/core/i18n'
import ptBR from '@astryxdesign/core/locales/pt-BR.generated.js'
import { themes, defaultThemeSlug, themeModes } from './astryx-themes'
// + <LinkProvider> com next/link

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <Theme theme={themes[defaultThemeSlug]} mode={themeModes[defaultThemeSlug] ?? 'system'}>
      <InternationalizationProvider locale="pt-BR" messages={{ 'pt-BR': ptBR }}>
        {children}
      </InternationalizationProvider>
    </Theme>
  )
}
```

`app/layout.tsx`: `<html lang="pt-BR">`, importar `./globals.css` e envolver `children` em `<Providers>`. Para forçar escuro no primeiro paint, usar `<html data-theme="dark">`.

Primeiro componente (import **sempre** pelo caminho próprio do componente):

```tsx
import { Button } from '@astryxdesign/core/Button'
import { VStack } from '@astryxdesign/core/VStack'

export default function Page() {
  return (
    <VStack gap={2}>
      <Button label="Novo pedido" variant="primary" />
    </VStack>
  )
}
```

### 21.4 Regras obrigatórias (valem para o agente e para revisão de código)

As oito regras oficiais do Astryx, adaptadas ao projeto:

1. **Use componentes para tudo que eles cobrem** antes de recorrer a HTML cru.
2. **Layout é frame-first:** escolha o shell e o orçamento de largura das regiões **antes** de escrever conteúdo (seção 21.5).
3. **Dado denso vira linha** (`Table`, `List`/`Item`), de ponta a ponta com divisores. `Card` é para widgets, galerias e itens discretos. Grupos de configuração usam `Section`.
4. **Estilo próprio:** Tailwind (ponte) ou StyleX; ambos resolvem para os mesmos tokens.
5. **Tokens semânticos**, nunca valores fixos.
6. **Variáveis CSS para cor**, nunca hex.
7. **Inputs controlados** (`value` + `onChange`).
8. **Navegação via `useLinkComponent()`**/`LinkProvider`, nunca `<a>` cru.

Anti-padrões (proibidos):

- ✗ `style={{...}}` em elementos crus (use `xstyle` em componentes ou classes Tailwind de token).
- ✗ Cores fixas (`#fff`) e espaçamentos fixos (`16px`). Use `var(--color-*)`, tokens de espaçamento ou utilitários semânticos (`text-primary`, `bg-surface`).
- ✗ Envolver todo item de lista ou seção em `Card`.
- ✗ `Badge` como decoração. Reserve para contagens e estados enumerados; para status use `StatusDot` ou `Token`.
- ✗ **Inventar props.** Leia `astryx component <Nome>` antes de usar.
- ✗ Importar da raiz do pacote. Importe cada componente do seu caminho (`@astryxdesign/core/Button`).
- ✗ Editar à mão `astryx-themes.ts` (é gerado).
- ✗ Usar tema em runtime em produção SSR.

Regras específicas do projeto:

- **Nenhum componente de `shadcn/ui`, Radix ou Sonner** entra no projeto.
- **Composições próprias** (ex.: `CampoMoeda`, `SeletorProduto`, `LinhaPedido`) vivem em `components/comuns/` e são feitas **a partir de** componentes do Astryx. Só "swizzle" (`astryx swizzle <Componente>`, que copia o código) em último caso, em `components/astryx/`.
- Toda tela nova começa de **um template** (seção 21.6).
- Toda tela tem estado de carregamento, vazio e erro (seção 21.9).

### 21.5 Layout e shells

Siga o guia `astryx docs layout`: **de fora para dentro** (shell → regiões → conteúdo → espaçamento → responsividade).

| Área | Shell | Observações |
| --- | --- | --- |
| Backoffice do produtor | `AppShell` com `SideNav` (desktop) e `MobileNav` (celular, no breakpoint `mobileNav` do `AppShell`) | Itens por módulo ativo (`TenantModulo`); item "Hoje" primeiro |
| Backoffice da plataforma | `AppShell` com `SideNav` | Tela de tabela larga; sem foco em mobile |
| Autenticação | Coluna simples (template `login-card`) | |
| Vitrine pública | Coluna única mobile first, **sem** `SideNav`; `TopNav` simples só se necessário | Marca do tenant (seção 21.7); evitar componentes ancorados (seção 21.12) |
| Acompanhamento do pedido | Coluna única | |

Regras de composição:

- **Largura:** dados em `Table` ocupam a região inteira; texto e formulários ficam em coluna de **640** (texto/form) ou **960** (conteúdo misto) via `Layout contentWidth`. Formulário curto mantém 640 mesmo em tela larga.
- **Uma ação primária e um destaque por região.**
- **Espaçamento:** o contêiner define o padding; filhos zeram margens; use tokens (`gap={1}`–`{2}` aproxima, `gap={4}`–`{6}` separa).
- **Cabeçalho/rodapé fixos** com `LayoutHeader` e `LayoutFooter` quando houver ações de confirmação (ex.: salvar produto).
- **Painel lateral de detalhe** (`LayoutPanel` no `end`) que abre ao selecionar linha (ex.: detalhe do pedido na lista), e vira `Dialog`/`BottomSheet` no celular (`useMediaQuery`).
- **Responsividade:** colunas que precisam reorganizar usam `Grid columns={{ minWidth, max }}` (um número fixo de colunas **não** reflui).
- Corpo de texto é `Text` sem props; hierarquia por peso e cor secundária, não por fonte menor (essencial para legibilidade na cozinha).

Esqueleto base do backoffice:

```tsx
<AppShell sideNav={<SideNav>{/* itens de navegação por módulo ativo */}</SideNav>} mobileNav={/* MobileNav */}>
  <Layout
    content={<LayoutContent>{/* tela */}</LayoutContent>}
    end={<LayoutPanel width={380} hasDivider isScrollable>{/* detalhe */}</LayoutPanel>}
  />
</AppShell>
```

(Props exatas: `astryx component AppShell`, `astryx component Layout`.)

### 21.6 Mapa de telas: templates e componentes

Os ids de template abaixo existem na CLI (`astryx template --list`, v0.7.17). Para cada tela, o fluxo é: `astryx build "<ideia>"` → `astryx template <id> <caminho>` → `astryx component <Nome>`. **Confirmar o template mais próximo com `build` antes de escolher.**

| Tela (seção 12) | Template inicial | Componentes principais |
| --- | --- | --- |
| Shell do backoffice | `shell-side-nav` | `AppShell`, `SideNav`, `SideNavSection`, `SideNavItem`, `MobileNav` |
| **Hoje** | `dashboard` | `Grid`, `Card` (widgets), `Table`, `StatusDot`, `Banner`, `Heading`, `Text`, `Button` |
| Lista de pedidos | `table-filter` | `Table` (sortável, selecionável, paginado), `Toolbar`, `TextInput` (busca), `Selector`, `Pagination`, `TableSelectionToolbar`, `StatusDot` |
| Pedidos em kanban | `kanban-board` | `ScrollableArea`, `Card`, `Token`, `StatusDot` |
| Detalhe do pedido | `detail-page` | `MetadataList`, `Section`, `List`/`Item` (timeline de eventos), `Stepper` (status), `DropdownMenu`, `Dialog`, `Button` |
| Novo pedido | `form-two-column` + resumo lateral (`payment-form`) | `Typeahead` (cliente), `FormLayout`, `Field`, `NumberInput`, `DateInput`, `RadioList`/`SegmentedControl` (entrega/retirada), `LayoutPanel` (totais) |
| Cardápios (lista e editor semanal) | `table-page` | `TabList`/`Tab` (dias), `Table`, `Switch` (publicar), `Dialog`, `InfoTip` |
| Produtos / Receitas / Insumos (lista) | `table-page` | `Table`, `Toolbar`, `Selector`, `Token`, `Thumbnail`, `Pagination` |
| Editor de produto/receita | `form-two-column` | `FormLayout`, `Field`, `TextInput`, `NumberInput` (com unidade), `Selector`, `FileInput`, `Table` (composição), **`LayoutPanel` fixo com custo, preço sugerido e margem** |
| Calculadora de preço | painel no editor de produto | `Slider` (margem alvo), `NumberInput`, `ProgressBar`, `Banner` (alerta de margem), `Text` |
| Atualização rápida de preço | `table` | `Table` com células editáveis (`NumberInput`), `Toolbar`, `Button` |
| Clientes | `table-page` e `detail-page` | `Table`, `MetadataList`, `List`, `Tokenizer` (tags) |
| Produção do dia | `table-grouped` | `Table` agrupada por produto, `Section`, `StatusDot`, `Timestamp` |
| Lista de compras | `table-page` | `CheckboxList` ou `Table` selecionável, `Toolbar`, `Button` (compartilhar), `ProgressBar` |
| Entregas do dia | `table-grouped` | `Table` agrupada por janela/bairro, `StatusDot`, `Button`, `Link` (mapa) |
| Onboarding | `form-wizard-vertical` | `Stepper`, `Step`, `Card`, `Banner`, `ProgressBar` (checklist de ativação) |
| Configurações | `settings-sidebar` | `Section`, `Field`, `Switch`, `TextInput`, `Selector`, `FileInput`; cor de destaque do tenant: `Selector` com paleta curta pré-aprovada (contraste garantido) ou `TextInput` com validação de hex e de contraste (não há `ColorPicker` no Astryx) |
| Estoque (F2) | `table-page` | `Table`, `StatusDot`, `Toolbar` |
| Financeiro (F2) | `dashboard-comparison` | `Grid`, `Card`, `Table`, gráficos Recharts |
| Login e cadastro | `login-card` | `FormLayout`, `Field`, `TextInput`, `Button`, `Link` |
| **Vitrine: cardápio** | `product-gallery` ou `library` | `Grid`, `ClickableCard`/`Card`, `Thumbnail`, `Heading`, `Text`, `Button`, `EmptyState` |
| **Vitrine: carrinho e checkout** | `checkout-wizard` ou `payment-form` | `Stepper`, `FormLayout`, `Field`, `TextInput`, `RadioList`, `DateInput` (`presentation="adaptive-bottom-sheet"`), `BottomSheet`, `Button` |
| **Vitrine: acompanhamento** | `detail-page` simplificado | `Stepper`, `List`/`Item`, `MetadataList`, `Timestamp` |
| Admin da plataforma | `table-page` e `dashboard` | `Table`, `Toolbar`, `Dialog` |
| Marketing / preços | `centered-hero` | `Heading`, `Text`, `Card`, `Button` |

Observações por componente:

- **`Table`:** use `idKey`, `columns`, `data`, `density` (`compact`/`balanced`/`spacious`), `dividers`, `emptyState`; plugins para ordenação, seleção, paginação e ações em lote (exemplos oficiais: `TableSortableTable`, `TableSelectableTable`, `TablePaginatedTable`, `TableBulkActionsTable`).
- **`Dialog`/`BottomSheet`/`Drawer`:** no celular, preferir `BottomSheet`. O `Dialog` tem apresentação adaptativa (exemplo `DialogAdaptivePresentation`).
- **`Selector`/`MultiSelector`/`Typeahead`/`DropdownMenu`:** têm variantes que viram `BottomSheet` no celular (exemplos `SelectorBottomSheet`, `DropdownMenuBottomSheet`). **Use essas variantes na vitrine.**
- **`Stepper`:** serve tanto ao onboarding quanto à linha de status do pedido (Pendente → Confirmado → Em produção → Pronto → Saiu → Entregue).
- **`StatusDot`:** status de pedido e pagamento, com semântica de cor do tema.

### 21.7 Tema, marca e modo escuro

- **Backoffice e plataforma:** tema da plataforma (`neutral` → tema próprio "Pratio"). `<Theme>` na raiz. `mode="system"` por padrão; usuário pode alternar claro/escuro (preferência persistida em cookie para evitar flash).
- **Vitrine pública:** modo **claro** fixo por padrão (fotos e marca do tenant ficam previsíveis), configurável depois.
- **Marca do tenant (logo e cor de destaque):** logo, cor, políticas comerciais e termos de vitrine são configurados pelo Dono. A cor cria a atmosfera visual da vitrine e do painel: tokens de superfícies, bordas e seleção, além de `--color-accent`, `--color-accent-muted`, `--color-text-accent`, `--color-icon-accent`, `--color-on-accent` e `--focus-outline-color`, em wrapper escopado do tenant renderizado no servidor e folha carregada com `preinit` (SSR sem flash). Tons de texto/ícone/foco são derivados para contraste em claro e escuro; cores legadas inválidas caem na padrão. **Não** criar tema por tenant, sobrescrever `:root` nem usar estilo inline. A vitrine fixa o modo claro; o shell autenticado mantém claro/escuro do usuário.
- **Dark mode** usa tuplas `[claro, escuro]` nos tokens; nunca valores únicos em CSS próprio.
- **Tipografia:** a fonte vem do tema. O projeto não adiciona outra família.
- **Ícones:** nomes semânticos do Astryx (`close`, `check`, `calendar`, `search`, `funnel`, `copy`, `moreHorizontal`, etc.); demais ícones como SVG via `icon={Componente}` (ex.: Lucide), e, se desejado, registrados no tema pelo campo `icons` de `defineTheme()`.

### 21.8 Formulários

- **React Hook Form + Zod** com inputs controlados do Astryx via `Controller`: `TextInput`, `TextArea`, `NumberInput`, `Selector`, `DateInput`, `Switch`, `CheckboxInput`, `RadioList`, `Slider`, `FileInput`.
- Cada campo dentro de `FormLayout`, com `label`, `description`, `isRequired` e `status` (`{ type: 'error', message }`) alimentado pelos erros do Zod.
- **Moeda:** `CampoMoeda` (em `components/comuns/`) exibe `R$ 12,34` e **grava centavos (inteiro)** no estado do formulário.
- **Quantidade e unidade:** `NumberInput` com unidade (`g`, `ml`, `un`) conforme a unidade base do insumo.
- **Datas de calendário:** `DateInput` trabalha com `ISODateString` (`YYYY-MM-DD`). Persistir como `@db.Date`; **nunca** passar essa string por `new Date(...)` no browser. Na vitrine, `presentation="adaptive-bottom-sheet"` (ou `native` em dispositivos de toque).
- **Telefone:** campo com máscara e normalização para E.164 antes de enviar à API.
- **Validação em duas camadas:** Zod no cliente e a mesma schema no servidor (compartilhada em `lib/validation/`).
- Botão de envio com `isLoading` e `type="submit"`; desabilitar duplo clique.

### 21.9 Feedback, estados e acessibilidade

- **Toasts:** `const showToast = useToast()`; `showToast({ body: 'Pedido salvo' })`. Tipos: `info` (inclui sucesso; some sozinho) e `error` (não some sozinho). Use `uniqueID` para deduplicar.
- **Carregando:** `Skeleton` para blocos estruturados (`SkeletonTableRowSkeleton`, `SkeletonCardSkeleton` nos exemplos), `Spinner` só em ações pontuais.
- **Vazio:** `EmptyState` com mensagem curta e ação primária.
- **Erro:** `Banner` com explicação operacional e caminho de recuperação; sem stack trace.
- **Confirmação destrutiva:** `AlertDialog` (ex.: cancelar pedido).
- **Acessibilidade:** os componentes já tratam foco e teclado; botões só com ícone usam `isIconOnly` com `label`/`tooltip`; `VisuallyHidden` para texto de apoio; contraste validado nas cores de tenant (seção 21.7).
- **Atalhos (desktop):** `CommandPalette` para buscar pedido/cliente/produto (RF-512, ADR 0100).
- Revisão de qualidade: rodar o guia `astryx docs is-my-code-good` como checagem de cada tela nova.

### 21.10 Spike técnico checklist

Executar **antes de qualquer tela** (2–3 dias). Resultado documentado em `docs/decisoes/astryx-spike.md`. Se algum item reprovar, registrar a alternativa e atualizar as decisões D13–D17.

- [ ] Projeto Next.js + React 19 + Tailwind 4 sobe com Astryx, `globals.css` com camadas na ordem correta e **utilitários Tailwind vencendo** os estilos de componentes (`className` funciona).
- [ ] `astryx init`, `theme add neutral` e `providers.tsx` funcionando; **sem flash** de tema no primeiro paint (SSR) em claro e escuro.
- [ ] Import do locale `@astryxdesign/core/locales/pt-BR.generated.js` existe e traduz os componentes (`DateInput`, `Table`, `Pagination`, `Dialog`).
- [ ] `LinkProvider` com `next/link` navega sem recarregar a página.
- [ ] Formulário real com **React Hook Form + Zod** usando `TextInput`, `NumberInput`, `Selector`, `DateInput`, `Switch` e mensagens de erro (`status`).
- [ ] `DateInput` ↔ `@db.Date` sem deslocamento de dia (testar com fuso `America/Sao_Paulo` e UTC).
- [ ] `CampoMoeda` grava centavos corretamente.
- [ ] **Override de token de cor** por tenant em wrapper SSR; contraste verificado; sem flash.
- [ ] `AppShell` com `SideNav` (desktop) e `MobileNav` (celular) e `BottomSheet` para detalhe.
- [ ] `Table` com ordenação, seleção, paginação e `emptyState`, com 500+ linhas fluida.
- [ ] `useToast` funcionando em Server Actions/handlers client.
- [ ] **Vitrine em Android de entrada** (Chrome ≥ 114 e um aparelho de baixo custo) e **Safari 17**: checkout completo usando `BottomSheet`/`Dialog`/`RadioList`, **sem** menus ancorados; medir LCP e peso do JS.
- [ ] Build de produção (`next build`) com e sem Turbopack; confirmar que `optimizePackageImports` reduz o bundle.
- [ ] Tamanho do bundle da vitrine pública dentro da meta (≤ 200 KB JS gzip na primeira carga, **hipótese**).
- [ ] Gráfico Recharts consumindo tokens do Astryx (cores e tipografia).

### 21.11 Cheat sheet da CLI

```bash
pnpm astryx component --list                 # todos os componentes
pnpm astryx component Table                  # import, props e exemplos (--detail full para tudo)
pnpm astryx search "<o que procura>"         # componentes, hooks, docs, templates
pnpm astryx build "<ideia da tela>"          # template mais próximo + componentes + exemplos
pnpm astryx template --list                  # templates disponíveis
pnpm astryx template <id> <caminho>          # gera a tela a partir do template
pnpm astryx docs                             # árvore de documentação
pnpm astryx docs tokens                      # referência de tokens
pnpm astryx docs styling                     # xstyle, className, Tailwind
pnpm astryx docs layout                      # guia de layout
pnpm astryx docs principles                  # regras e anti-padrões
pnpm astryx docs is-my-code-good             # revisão de qualidade de uma tela
pnpm astryx theme list | add <slug> | use <slug>
pnpm astryx upgrade --from <versão anterior> --apply
pnpm astryx swizzle <Componente>             # copia o componente (último recurso)
```

Servidor **MCP** para o agente (alternativa quando o agente não executa comandos): `npx @astryxdesign/cli mcp` (versão do projeto) ou `https://astryx.atmeta.com/mcp` (remoto, só leitura de docs). No Cursor, em `.cursor/mcp.json`:

```json
{ "mcpServers": { "astryx": { "command": "npx", "args": ["@astryxdesign/cli", "mcp"] } } }
```

> Use sempre o nome com escopo `@astryxdesign/cli`. O comando `npx astryx` sem escopo resolve para outro pacote.

### 21.12 Navegadores e a vitrine pública

O Astryx depende de recursos modernos (API `Popover`, **CSS anchor positioning** e `light-dark()`):

| Tier | Navegadores | O que acontece |
| --- | --- | --- |
| 1 — completo | Chrome/Edge 125+, Safari 26+, Firefox 147+ | Tudo funciona |
| 2 — funcional | Chrome/Edge 114+, Safari 17+, Firefox 125+ | Tudo abre e fecha, mas **menus e tooltips podem não se posicionar** junto ao gatilho |
| 3 — abaixo | Mais antigos | Melhor esforço; cores de tema podem cair no padrão |

Consequências para o projeto:

- O **backoffice** assume Tier 1/2 (uso em celular atual ou computador).
- A **vitrine pública** é acessada por qualquer celular do cliente final. Por isso:
  - Evitar componentes **ancorados** no fluxo crítico (menus, tooltips, `Selector` com popover, `DateInput` em popover). Usar `BottomSheet`, `Dialog`, `RadioList`, `SegmentedControl` e `DateInput` com apresentação `adaptive-bottom-sheet`/`native`.
  - Registrar telemetria de navegador/versão no checkout para medir a fatia fora do Tier 2 e decidir sobre fallback.
  - Mostrar aviso discreto ("Atualize seu navegador") apenas se for Tier 3 e houver falha detectada.
- Definir `browserslist` do projeto conforme o tier escolhido e **documentar a decisão** no spike.

### 21.13 Governança e upgrades

- **Fixar versões exatas** de `@astryxdesign/*` e atualizar **todos juntos** para a mesma release (cada tema declara a release do core com que funciona).
- Atualização: `pnpm add @astryxdesign/core@<x> @astryxdesign/theme-neutral@<x> -E` e `pnpm astryx upgrade --from <versão anterior> --apply` (regenera o bloco do `AGENTS.md` e aplica codemods).
- Pré-1.0: ler o changelog (`astryx.atmeta.com/changelog`) a cada atualização; rodar E2E e revisão visual antes de mergear.
- **Isolamento:** composições próprias em `components/comuns/` reduzem o impacto de mudanças de API.
- Contribuir ou reportar problemas: repositório oficial `github.com/meta/astryx`.

---

## 22. Guia de execução para o agente

> Esta seção instrui o agente que **iniciar e desenvolver** o projeto em um **repositório novo e vazio**. Ela não depende do repo `smart-meals`.

### 22.1 Regras de ouro

1. **Escopo da entrega.** Use a issue indicada pelo usuário e consulte neste documento as regras aplicáveis. Cite os RFs existentes. Se faltar RF, use o número da issue e prossiga.
2. **Fase vigente.** Respeite a seção 14 e o escopo pedido.
3. **Decisões.** Siga as recomendações da seção 19 quando aplicáveis. Resolva detalhes técnicos reversíveis pelos padrões do projeto. Consulte o dono do produto quando uma decisão indispensável impedir o avanço e prossiga nas partes independentes.
4. **Tenant primeiro.** Nenhuma query de negócio sem `tenantId` vindo da sessão (seção 8). Em endpoint novo, verifique em teste unitário que o serviço recebe o tenant da sessão.
5. **Cálculos puros e testados** em `lib/domain/` (seção 10), sem acesso a banco.
6. **UI em shadcn/ui** nas rotas novas e migradas. Siga as fronteiras da seção 21 e consulte `astryx component <Nome>` ao editar componentes legados.
7. **Português do Brasil** em UI, mensagens de erro, commits de documentação e nomes de domínio. Código em inglês ou português seguindo a convenção abaixo.
8. **Dinheiro em centavos (inteiro)**; datas de calendário em `@db.Date`/`ISODateString`; instantes em UTC.
9. **Nenhuma credencial em código.** Segredos só em variáveis de ambiente.
10. **Páginas finas, componentes ≤ 300 linhas** (máx. 500), funções com responsabilidade única.
11. **Não reintroduzir** o nome "Smart Meals" em nenhum lugar.
12. **Documente decisões** em `docs/decisoes/NNNN-titulo.md` (ADR curto) e atualize a seção 19 deste documento.
13. **CRUD do painel.** Listas e formulários multi-etapa seguem o módulo de **receitas** como referência ([ADR 0050](decisoes/0050-receitas-como-padrao-do-backoffice.md), checklist em [`docs/padroes/backoffice-crud.md`](padroes/backoffice-crud.md)). Formulários e tabelas de tarefas distintas ocupam [abas próprias](padroes/backoffice-crud.md#uma-tarefa-por-aba), com apenas uma aba visível por vez. Limite padrão de lista: `LIMITE_PADRAO_LISTA` (15). Listagem inicial e edição incluem excluir/desativar com confirmação quando o domínio permite remoção (D77). Exceções (kanban operacional de pedidos em Astryx, ADR 0053; estoque com lista de saldos, ADR 0054) têm ADR própria.

### 22.2 Convenções

| Item | Padrão |
| --- | --- |
| Arquivos | `kebab-case` |
| Componentes React | `PascalCase` |
| Funções e variáveis | `camelCase` |
| Constantes | `UPPER_SNAKE_CASE` |
| Tipos/Interfaces | `PascalCase` com sufixo descritivo (`PedidoData`, `StatusPedido`) |
| Models Prisma | Português, `PascalCase`; tabelas em `snake_case` via `@@map` |
| Rotas de API | `app/api/v1/<recurso>/route.ts`; vitrine em `app/api/public/[slug]/...` |
| Commits | Conventional Commits (`feat(pedidos): RF-403 máquina de estados`) |
| Branches | `feat/rf-403-maquina-estados`, `fix/...`, `chore/...` |
| PR | Descrição com IDs `RF-xxx`, o que mudou, como testar, prints (mobile e desktop) |
| Imports de UI | Sempre por caminho do componente: `@astryxdesign/core/Button` |

### 22.3 Bootstrap passo a passo (Sprint 0)

Ordem obrigatória. Cada passo termina com `pnpm lint && pnpm typecheck` verdes.

1. **Criar o repositório e o projeto**
   ```bash
   pnpm create next-app@latest pratio   # TypeScript, App Router, ESLint, Tailwind, alias "@/*", sem src/
   cd pratio
   ```
2. **Dependências base**
   ```bash
   pnpm add @prisma/client @prisma/adapter-pg pg zod react-hook-form @hookform/resolvers \
            bcryptjs jose @date-fns/tz date-fns jspdf jspdf-autotable recharts @sentry/nextjs
   pnpm add -D prisma dotenv vitest @vitest/coverage-v8 @playwright/test @types/bcryptjs @types/pg tsx
   ```
   Versões de referência (nov/2026): Next.js 16, React 19, Prisma 7, Tailwind 4, Astryx 0.7. Fixar versões exatas no `package.json`.
3. **Design system:** executar a seção 21.3 por completo (instalar Astryx, `astryx init`, regra do Cursor, `theme add neutral`, `globals.css`, `providers.tsx`, `next.config.mjs`, script `astryx`).
4. **Banco**
   ```bash
   pnpm prisma init
   ```
   - **Prisma 7:** a URL sai do schema. Criar `prisma.config.ts` na raiz:
     ```ts
     import "dotenv/config"
     import { defineConfig, env } from "prisma/config"
     export default defineConfig({
       schema: "prisma/schema.prisma",
       migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
       datasource: { url: env("DATABASE_URL") },
     })
     ```
     E `lib/prisma.ts` instancia o client gerado com adapter (singleton em dev):
     ```ts
     import { PrismaClient } from "@/lib/generated/prisma/client"
     import { PrismaPg } from "@prisma/adapter-pg"
     const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
     export const prisma = new PrismaClient({ adapter })
     ```
     Confirmar os caminhos com a documentação da versão instalada. Adicionar `lib/generated/` ao `.gitignore` e `prisma generate` ao `postinstall`.
   - Colar o schema da seção 9.3 (já validado no Prisma 7) e rodar `pnpm prisma validate`.
   - `pnpm prisma migrate dev --name init --create-only`, **anexar** os `CHECK`s da seção 9.4 ao SQL da migration e então aplicar.
   - `prisma/seed.ts`: planos (seção 13) e modelos de mensagem padrão (seção 9.5).
5. **Docker Compose local** (`docker-compose.yml`): `postgres:16` (porta 5432) e `mailpit` (SMTP local). `.env.example` com as variáveis da seção 7.6.
6. **Observabilidade e saúde:** Sentry configurado; `GET /api/health`.
7. **Qualidade:** ESLint estrito, `tsc --noEmit`, Vitest, Playwright, **pre-commit** (lint-staged) e **CI** (lint, typecheck, testes unitários, teste de isolamento de tenant, build).
8. **Documentação no repo:**
   - Copiar **este documento** para `docs/produto-saas.md`.
   - `AGENTS.md` com as regras da seção 22.1 e 22.2 + bloco gerado pelo `astryx init` (modelo na seção 22.4).
   - `docs/decisoes/` (ADRs) e `docs/rastreabilidade.md` (tabela `RF-xxx → arquivos → testes`, mantida a cada PR).
9. **Spike do design system** (seção 21.10) e registro do resultado.
10. **Fundação de plataforma:** autenticação (RF-001/002), `Tenant`/`Membership`, contexto de tenant e **Prisma extension** (seção 8.1), teste de vazamento no CI.

**Definição de pronto da Sprint 0:** repo com CI verde, login e cadastro funcionando, tenant criado no cadastro, extension de tenant com teste de isolamento passando, `AppShell` vazio com navegação, tema aplicado sem flash, spike documentado.

### 22.4 Modelo de `AGENTS.md` do novo repositório

Conteúdo mínimo (o bloco do Astryx é inserido pelo `astryx init` entre marcadores e **não deve ser editado à mão**):

```markdown
# Pratio — instruções para agentes

Fonte de verdade: `docs/produto-saas.md`. Todo trabalho referencia um `RF-xxx`.

## Regras
- Escopo = fase vigente (seção 14). YAGNI.
- Toda query de negócio usa o client com tenant (`prismaDoTenant(tenantId)`); `tenantId` só da sessão.
- Cálculos em `lib/domain/` (puros, testados). Dinheiro em centavos.
- UI somente com Astryx (seção 21). Antes de usar um componente: `pnpm astryx component <Nome>`.
- Antes de uma tela nova: `pnpm astryx build "<ideia>"` e `pnpm astryx template <id> <caminho>`.
- Sem shadcn/Radix/Sonner. Sem cores/pixels fixos. Sem `<a>` cru para rotas internas.
- Datas de calendário: `@db.Date`/ISODateString; nunca `new Date("YYYY-MM-DD")`.
- Português do Brasil na UI. Não usar o nome "Smart Meals".
- Componentes ≤ 300 linhas. Páginas finas.

## Comandos
pnpm dev | lint | typecheck | test | test:e2e | prisma migrate dev | astryx ...

<!-- astryx:start -->  (gerado por `astryx init`)  <!-- astryx:end -->
```

### 22.5 Ordem de implementação (fatias verticais)

Cada fatia entrega **tela + API + dados + testes** de ponta a ponta e termina demonstrável. Siga a ordem (dependências à frente).

| Fatia | Objetivo | Requisitos (seção 5) | Dados (seção 9) | Telas e templates (seção 21.6) |
| --- | --- | --- | --- | --- |
| **S0** | Fundação (Sprint 0, seção 22.3) | RF-001, RF-002, RF-010 (mínimo) | `User`, `Sessao`, `Tenant`, `Membership`, `ConfigFinanceira`, `TenantModulo`, `ContadorSequencial`, `AuditLog` | `login-card`, shell |
| **S1** | Onboarding e configurações | RF-003, RF-004, RF-005 | `Tenant`, `ModeloMensagem`, `Categoria` | `form-wizard-vertical`, `settings-sidebar` |
| **S2** | Insumos | RF-101–104, RF-110 | `Insumo`, `InsumoPrecoHistorico` (apenas grava) | `table-page`, `form-two-column`, `table` (preço rápido) |
| **S3** | Receitas, produtos e preço | RF-201–206, RF-208, RF-214 | `Receita`, `ReceitaItem`, `Produto`, `ProdutoItem` | `table-page`, `form-two-column` + `LayoutPanel` de custo |
| **S4** | Pedidos (criação manual) + cliente mínimo | RF-401–406, RF-408–410, RF-412; RF-701 (só nome e telefone) | `Cliente`, `Pedido`, `PedidoItem`, `PedidoEvento`, `Pagamento`, `ContadorSequencial` | `table-filter`, `kanban-board`, `detail-page` |
| **S5** | Cardápio e vitrine (reusa o service de pedido da S4) | RF-301–305, RF-307, RF-310 | `Cardapio`, `CardapioItem`, idempotência em `Pedido` | `table-page`, `product-gallery`, `checkout-wizard` |
| **S6** | Produção e compras | RF-501–504, RF-508 | `ListaCompras`, `ListaComprasItem` | `dashboard` (Hoje), `table-grouped` |
| **S7** | Clientes (completo) e entregas | RF-603, RF-601, RF-701–703 | `Cliente`, `ClienteEndereco` | `table-page`, `detail-page` |
| **S8** | Planos, cobrança e limites (**Fase 1b**: só após a saída do piloto) | RF-006, RF-007, RF-010 | `PlanoSaas`, `AssinaturaSaas`, `EventoWebhook` | `table-page` (admin), tela de plano |
| **S9** | Endurecimento e lançamento | Seção 6 (NFR), seção 16, testes E2E, observabilidade | — | — |

Depois do MVP, seguir a Fase 2 e a Fase 3 na ordem definida na seção 14.

**Detalhamento de cada fatia (checklist):** para cada `RF-xxx` da fatia: (a) models e migration; (b) schema Zod compartilhado; (c) service em `lib/services/` + regra pura em `lib/domain/` quando houver cálculo; (d) rota em `app/api/v1/...` com `requireAuth`, contexto de tenant e papel; (e) tela a partir do template; (f) estados de carregando/vazio/erro; (g) testes unitários focados conforme a seção 22.7; (h) linha na `docs/rastreabilidade.md`.

### 22.5.1 Plano detalhado a partir da S6

Atualização de planejamento em 30/11/2026. **S6 é a prioridade absoluta**, completando o fluxo cardápio → pedido → produção → compras. Este detalhamento orienta implementação futura; não declara funcionalidades entregues. Propostas de novos RFs, antecipações de fase e preços abaixo **não alteram automaticamente** as seções 5, 9, 13, 14 ou decisões vigentes. Antes de implementá-las, formalizar aprovação, ADR e ajustes nas seções correspondentes.

#### S6.1 — Domínio de produção (RF-502 e RF-503)

Implementar primeiro funções puras em `lib/domain/`, sem banco:

- Somar itens dos pedidos por produto e data; considerar por padrão `CONFIRMADO`, `EM_PRODUCAO` e `PRONTO`, permitindo incluir `PENDENTE` explicitamente.
- Ignorar `CANCELADO` e pedidos fora do período; impedir contagem duplicada do mesmo pedido, preservando pedidos distintos com conteúdo igual.
- Explodir produto → insumo ou receita → sub-receita → insumos; agregar o mesmo insumo em caminhos e produtos diferentes.
- Usar aritmética decimal, sem ponto flutuante; insumo direto do produto já é bruto (D30), e item de receita ou sub-receita aplica FC uma vez somente quando `quantidadeEhBruta = false` (D48).
- Testar produto com insumo direto, produto com receita, sub-receita de um nível, insumo compartilhado por caminhos diferentes, fator de correção, cancelados, pendentes, duplicados e dois tenants com produtos conceitualmente iguais. Validar conversões, rendimentos e bordas conforme seção 10.

#### S6.2 — Serviços e APIs (RF-502 e RF-503)

- `GET /api/v1/producao?de=&ate=` e `GET /api/v1/producao/necessidades?de=&ate=`.
- Agregação sempre com `prismaDoTenant(tenantId)`, obtendo tenant da sessão; datas de calendário no fuso do tenant, sem interpretar `YYYY-MM-DD` como instante UTC.
- Validar período e inclusão explícita de pendentes; autorização por papel conforme seção 8.4. Dono e Gerente recebem custos; Cozinha recebe necessidades e embalagens sem campos de custo; Atendente e Entregador não acessam produção/listas. A projeção vale para API, tela, texto e PDF (D50).
- Não incluir ordem de produção persistente, quantidade produzida, baixa de estoque ou previsão por histórico: RF-505 e RF-507 permanecem fora desta entrega.

#### S6.3 — Lista de compras (RF-504)

Fluxo: selecionar período → calcular necessidades → arredondar cada insumo para embalagens inteiras → estimar custo pelo preço atual da embalagem → persistir `ListaCompras` e `ListaComprasItem` → marcar itens comprados.

- `POST /api/v1/listas-compras`, `GET /api/v1/listas-compras/[id]` e `PUT /api/v1/listas-compras/[id]`.
- Preservar snapshot dos pedidos considerados, quantidades brutas, embalagem, preço e custo mesmo após mudanças de pedidos, preços ou receitas; marcar comprado não recalcula o snapshot. Para o mesmo período, abrir a lista mais recente; criar nova versão só por ação explícita, sem apagar a anterior (D49).
- Agrupar por categoria do insumo e mostrar fornecedor padrão quando já existir (`fornecedorPadraoId`). Na F2, a lista também agrupa pelo fornecedor congelado da versão (#199, ADR 0102). Filtro persistido por mercado e pedido de compra ficam para recorte posterior.
- A migration da S6 deve refletir os campos de snapshot definidos na seção 9 e na ADR 0014.

#### S6.4 — Hoje operacional (RF-501)

Reformular `/hoje` com seletor de data, pedidos por status, produtos e necessidades planejadas a produzir, entregas e retiradas do dia, totais recebidos, pendentes e parcialmente pagos, além de pendências operacionais. Explicitar os critérios dos totais para não contar pagamentos parciais duas vezes e respeitar permissões financeiras.

Ações rápidas: Novo pedido, Ver produção, Gerar lista de compras e Compartilhar cardápio. No celular, priorizar: o que produzir → o que comprar → pedidos que exigem ação → entregas e pagamentos. Não transformar a tela em dashboard analítico: RF-901 permanece F2.

#### S6.5 — Interfaces (RF-501–504)

Telas `/producao`, `/listas-compras/[id]` e `/hoje` reformulada, seguindo Astryx e os templates da seção 21. Manter totais por produto e necessidades por categoria. Desktop usa linhas/tabela; mobile usa lista sem tabela horizontal. Incluir carregamento, vazio e erro, alvos de toque ≥ 44 px e atualização otimista ao marcar comprado, com reversão e mensagem em caso de erro.

#### S6.6 — Compartilhamento (RF-508)

Entregar texto preparado para WhatsApp e PDF monocromático para impressão, seguindo o padrão do recibo existente. Conteúdo mínimo: período, insumo, quantidade necessária, embalagens a comprar, custo estimado e estado comprado/pendente. Respeitar restrições financeiras do papel em todos os formatos. Impressão deve ser compreensível sem cores. Compartilhamento é assistido pelo usuário, sem chatbot ou envio automático.

#### S6.7 — Critérios de conclusão (RF-501–504 e RF-508)

- Testes unitários de todos os cálculos; integração de APIs, isolamento entre tenants e autorização por papel, incluindo ausência de custos nas respostas restritas.
- E2E em desktop e mobile: criar pedido → confirmar → abrir Hoje → conferir produção → gerar lista → marcar comprado → compartilhar lista.
- Verificar persistência do snapshot após mudança de receita/preço e reversão da marcação otimista quando a API falhar.
- Atualizar `docs/rastreabilidade.md` para RF-501–504 e RF-508; lint, typecheck, testes, build e Astryx Doctor verdes.

### 22.5.2 Complementos após S6 e antes da expansão

#### S5.1 — Pix estático com QR (RF-311)

**Implementado em 01/12/2026 (ADR 0018, issue #13):** RF-311 cadastrado na seção 5.4. O texto abaixo é o planejamento original. Não é RF-306: não há cobrança dinâmica nem webhook.

Gerar BR Code Pix estático como função pura, com valor exato do saldo do pedido e txid derivado de identificador estável aceito pelo padrão. Validar tipo/formato da chave; permitir configurar nome e cidade do recebedor. Exibir QR Code e copia e cola na confirmação e no acompanhamento, com botão “Copiar código Pix”. Gerar QR não confirma pagamento: estado financeiro permanece pendente até confirmação manual. Testar payload, valor em centavos, txid e validações conforme padrão vigente.

Critério de saída: cliente paga por QR sem digitar chave ou valor, e produtor concilia manualmente.

#### S5.2 — Sinal e saldo (RF-413)

**RF-413** é complementar ao pagamento parcial já coberto pelo RF-404. Configurar percentual padrão no negócio e override por cardápio; 0% significa sem sinal. Registrar snapshot no pedido do percentual aplicado e valor do sinal; expor saldo restante a partir dos pagamentos, com arredondamento em centavos e regra documentada.

Pedido nasce `PENDENTE`; confirmação manual do sinal produz situação financeira `PARCIAL`, sem confirmar automaticamente o status operacional do pedido. Expor política e valores em configuração do negócio, editor do cardápio, checkout, confirmação, acompanhamento, recibo e detalhe interno. Testar 0%, arredondamento, parcial, quitação e independência entre estados financeiro e operacional.

#### S7 — Clientes completos e entregas

Manter a fatia da tabela (RF-603, RF-601 e RF-701–703). Concluir cliente, endereço e agenda de entrega antes de assinaturas semanais.

#### S7.1 — Assinaturas de clientes (RF-411; antecipação proposta)

RF-411 permanece F2; a antecipação para S7 exige aprovação formal e atualização da seção 14 e ADR. Corte inicial: Dono, Gerente ou Atendente administra a assinatura por cliente com frequência semanal, quinzenal ou mensal, itens e quantidades, retirada/entrega, início e fim opcional; pausar, reativar e pular uma ocorrência. As regras de calendário, disponibilidade, pedidos gerados e aceite estão na [especificação RF-411](sdd/2026-12-04-assinaturas-clientes/spec.md).

Job diário protegido por `CRON_SECRET`, geração idempotente por `(assinaturaId, dataEntrega)`, pedido `PENDENTE` com canal `ASSINATURA` e preços vigentes na geração. Avisar sobre produto inativo ou indisponível; não criar pedido vazio. Testar repetição do job, pausa, ocorrência pulada, limites de datas e isolamento de tenant.

Não incluir autoatendimento do consumidor, cobrança recorrente do cliente, trocas livres, rota otimizada ou Pix automático.

#### S8 — Cobrança aprovada para a Fase 1b (RF-006, RF-007, RF-010)

A validação comercial da issue #21 foi considerada concluída fora do GitHub. O lançamento usa Grátis com 30 pedidos, 15 produtos e 1 membro; Essencial a R$ 39,90/mês com 300 pedidos, produtos ilimitados e Financeiro/Entregas. O cadastro público inicia trial de 14 dias com recursos Pro e, ao final, cai para Grátis sem apagar dados. O Pro não é comercializado enquanto assinatura semanal, nutrição e etiquetas permanecerem incompletas.

O gateway aprovado é Asaas, primeiro no sandbox. As chaves ficam em ambiente, o adapter não armazena cartão e o webhook exige `asaas-access-token`, idempotência por evento e reprocessamento administrativo. A inadimplência tem três dias de carência e suspende apenas novas criações; leituras, histórico e acompanhamento público continuam disponíveis. Ver [ADR 0034](decisoes/0034-cobranca-fase-1b-asaas.md).

#### S9a — Instalabilidade antes do lançamento (proposta de alteração de D11)

Depende de aprovação formal e revisão de D11/seção 14. Entregar Web App Manifest, ícones e cores Pratio, `display: standalone`, atalhos Hoje/Novo pedido/Pedidos, página de indisponibilidade e testes de instalação/abertura em Android. Não prometer operação offline com dados de negócio.

Push, sincronização em segundo plano, dados de negócio offline e filas locais de mutações permanecem F3. Manter na S9 os demais itens de endurecimento, segurança, observabilidade e lançamento.

### 22.5.3 Expansões mantidas fora do MVP

**Nutrição TACO e etiquetas — F2**, depois de S8 ou de pesquisa confirmar marmita fit como segmento principal:

1. **Base nutricional (RF-105):** verificar licença e redistribuição da TACO; importador versionado, busca e vínculo com insumos, override manual.
2. **Cálculo nutricional (RF-209/RF-1001):** macros de receitas e produtos por porção e por 100 g; estado incompleto quando faltar informação; testes determinísticos.
3. **Etiqueta (RF-211/RF-1002):** ingredientes, alergênicos, validade, tabela nutricional e PDF térmico; aviso de estimativa e responsabilidade do produtor. Revisar regulamentação vigente antes de entregar. OCR fica fora do primeiro corte.

Não antecipar chatbot/IA no WhatsApp, Pix dinâmico/webhook antes do gateway, push junto da primeira PWA, OCR nutricional, estoque/baixa automática na S6, fornecedores completos dentro da lista de compras ou taxa por pedido como modelo principal.

### 22.6 Definição de pronto (por requisito)

Use a issue ou o pedido como escopo e os critérios de aceite como definição de pronto. Um `RF-xxx` está pronto quando cumpre todos os itens aplicáveis abaixo:

- [ ] Comportamento descrito na seção 5 e nas regras da seção 10 implementado.
- [ ] Endpoint(s) conforme a seção 11, validação com Zod, erros em português no formato `{ error, code, details }`.
- [ ] **Isolamento de tenant** coberto pelo CI. Em endpoints novos, o teste unitário verifica o uso do tenant da sessão.
- [ ] **Autorização por papel** conforme a seção 8.4 validada no servidor.
- [ ] Ações sensíveis com `AuditLog` (desconto, cancelamento, preço, status de pagamento).
- [ ] UI feita com Astryx a partir de um template; sem anti-padrões da seção 21.4; estados de carregando, vazio e erro.
- [ ] **Mobile** (320–430 px) e desktop verificados; alvos de toque ≥ 44 px.
- [ ] Testes unitários focados no comportamento alterado. O dono do produto valida os fluxos críticos (D51, ADR 0017).
- [ ] `lint`, `typecheck`, testes e `build` verdes no CI.
- [ ] Sem segredos, sem `console.log` de dados pessoais; erros inesperados vão ao Sentry.
- [ ] `docs/rastreabilidade.md` atualizado; ADR criado se houve decisão.

### 22.7 Estratégia de testes

Na implementação local, rode apenas os arquivos de teste unitário afetados com `pnpm test:unit <caminho-do-teste>`. Reaproveite os casos existentes e adicione um caso simples quando faltar cobertura para o comportamento alterado ou para a regressão corrigida.

- Domínio: teste a entrada e o resultado da regra alterada.
- Interface: teste a lógica da interação alterada, como filtros, validação ou estado de formulário.
- API: use dependências simuladas para verificar a lógica alterada. Em endpoint novo, confira que o serviço recebe o tenant da sessão.

A suíte completa, integração, E2E e build local ficam sob demanda. O CI executa os checks configurados no workflow.

### 22.8 O que decidir sozinho × o que perguntar

**Decidir sozinho (seguindo este documento):** nomes internos, organização de arquivos, detalhes de UI dentro do template escolhido, mensagens de erro em português, estrutura de testes, detalhes de índices.

**Perguntar ao dono do produto antes de seguir:**

- Segmento inicial (D1) se afetar prioridade de funcionalidades.
- Nome final do produto e domínio (D2) antes de expor qualquer texto de marca.
- Modelo de cobrança e valores dos planos (D3, seção 13).
- Gateway de pagamento (D4) e provedor de WhatsApp (D7) antes de integrar.
- Qualquer mudança de escopo entre fases ou inclusão de funcionalidade fora da seção 5.
- Qualquer desvio das regras de cálculo da seção 10 ou do modelo da seção 9.

### 22.9 Fora de escopo (não construir)

ERP, fiscal no MVP, marketplace, chat interno, app nativo, modo offline, multi-idioma além de pt-BR, multi-moeda, programa de fidelidade, integração com iFood, IA generativa no MVP, qualquer item marcado `F2`/`F3` durante a Fase 1.

### 22.10 Riscos de execução a vigiar

- **Atrito do Astryx pré-1.0:** se o spike reprovar itens críticos (SSR do tema, vitrine em Tier 2, mistura com Tailwind), parar e levar ao dono do produto com alternativa (D13).
- **Crescer a UI antes do domínio:** implementar primeiro `lib/domain/` e a API; as telas vêm sobre templates.
- **Vazamento entre tenants:** qualquer query nova sem contexto é bug crítico.
- **Onboarding longo:** medir o tempo até o primeiro pedido desde a S1.

---

*Documento criado a partir da análise do Núcleo Refeições (repo `smart-meals`). Ao levar para o novo repositório, mover para `docs/produto-saas.md`, registrar as decisões da seção 19 conforme forem tomadas e manter o documento versionado junto com o código. Design system: Astryx ([astryx.atmeta.com](https://astryx.atmeta.com/components)), versão 0.7.17 verificada na criação deste documento.*
