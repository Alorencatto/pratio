# Decisões de arquitetura (ADRs)

Cada decisão relevante vira um arquivo `NNNN-titulo.md` (regra de ouro 12, seção 22.1 de `docs/produto-saas.md`). Se a decisão afeta a seção 19 do documento de produto, atualize-a também.

Formato curto:

```markdown
# NNNN — Título
- Status: aceita | pendente de confirmação do dono do produto | substituída por NNNN
- Data: AAAA-MM-DD
- Contexto: o que o documento dizia e o que a realidade mostrou
- Decisão: o que foi feito
- Consequências: impacto e como reverter
```

Divergências entre o documento e a realidade (versão de pacote, API do Astryx, comando do Prisma) são registradas aqui **antes** de seguir, e levadas ao dono do produto quando mudam o escopo ou o modelo.

## Índice

| ADR | Título | Status |
| --- | --- | --- |
| [0001](0001-bootstrap-e-divergencias-de-ambiente.md) | Bootstrap do projeto e divergências de ambiente | aceita |
| [0002](0002-prisma-7-divergencias.md) | Prisma 7: divergências do bootstrap | aceita |
| [0003](0003-sentry-11.md) | Sentry 11: API diferente do esperado | aceita |
| [astryx-spike](astryx-spike.md) | Spike técnico do design system Astryx (seção 21.10) | ver documento |
| [0004](0004-autenticacao-s0.md) | Autenticação da S0: tokens, CSRF, rate limit | aceita |
| [0005](0005-isolamento-de-tenant.md) | Isolamento de tenant: client bruto, extension e teste de vazamento | aceita |
| [0006](0006-s1-onboarding-configuracoes.md) | S1: onboarding, configurações e módulos (RF-003 a RF-005) | aceita; pontos a confirmar pelo dono do produto |
| [0007](0007-s2-insumos.md) | S2: insumos, categorias e preço em lote (RF-101 a RF-104, RF-110) | aceita; pontos a confirmar pelo dono do produto |
| [0008](0008-s3-receitas-produtos-preco.md) | S3: receitas, produtos e preço (RF-201 a RF-206, RF-208 e RF-214) | aceita; D29 pendente do dono do produto |
| [0009](0009-tema-pratio.md) | Tema visual do Pratio (D14) | aceita |
| [0010](0010-s4-pedidos-cliente-minimo.md) | S4: pedidos e cliente mínimo (RF-401 a RF-410, RF-412 e RF-701) | aceita; confirmações D33, D40 e D44 pendentes |
| [0011](0011-s5-cardapio-vitrine-publica.md) | S5: cardápios, vitrine pública e checkout | aceita para o MVP; parte pública substituída pelo ADR 0059 |
| [0012](0012-retrocesso-de-status-e-menu-lateral.md) | Retrocesso de status do pedido e menu lateral colapsável (RF-402, RF-403) | aceita |
| [0013](0013-marca-por-tenant.md) | Marca por tenant antes da S6 (RF-005) | aceita |
| [0014](0014-s6-producao-lista-compras.md) | Contratos de produção e compras da S6 (RF-501–504, RF-508) | aceita |
| [0015](0015-s6-versao-e-snapshot-da-lista.md) | Versão, chave e snapshot da lista de compras (S6.3) | aceita |
| [0016](0016-s7-clientes-lgpd-entregas.md) | S7: clientes completos, LGPD/marketing e agenda de entregas (RF-701 a RF-703, RF-601, RF-603) | aceita |
| [0017](0017-e2e-fora-do-gate-e-cobranca-adiada.md) | E2E fora do gate de entrega e cobrança (S8) adiada | aceita |
| [0018](0018-s5-pix-estatico-rf-311.md) | Pix estático com QR e copia e cola (RF-311) | aceita |
| [0019](0019-rf-008-convites-equipe.md) | Convites de equipe por link (RF-008) | aceita |
| [0020](0020-historico-e-csv-de-insumos.md) | Histórico e CSV de insumos (RF-106, RF-107) | aceita |
| [0021](0021-sinal-e-saldo.md) | Sinal e saldo para encomendas (RF-413) | aceita |
| [0022](0022-fornecedores-custos-e-medidas.md) | Fornecedores, custos indiretos e medidas caseiras | aceita |
| [0023](0023-estoque-manual-de-insumos.md) | Estoque manual de insumos | aceita |
| [0024](0024-compras-registradas.md) | Compras registradas (RF-804) | aceita |
| [0034](0034-cobranca-fase-1b-asaas.md) | Cobrança da Fase 1b com Asaas sandbox (RF-006, RF-007, RF-010) | aceita para implementação; homologação externa pendente |
| [0035](0035-deploy-vercel-hobby-neon.md) | Deploy do piloto na Vercel Hobby com Neon Free | aceita para o piloto; uso comercial exige Vercel Pro |
| [0038](0038-painel-desktop-formularios.md) | Formulários de produto, receita e pedido densos para desktop (RF-201, RF-203–205, RF-401) | aceita; revoga §12.1, §21.5 e a meta mobile da repaginação só nessas telas |
| [0039](0039-selos-comerciais-nutricionais.md) | Selos comerciais de nutrição na vitrine (RF-1002, RF-212) | aceita |
| [0041](0041-estoque-com-autocomplete.md) | Estoque com autocomplete e abas (RF-801, RF-802, RF-804, RF-805) | aceita |
| [0042](0042-kanban-padrao-e-transicoes-livres.md) | Kanban padrão e transições livres de status (RF-402, RF-403) | aceita |
| [0043](0043-provedor-ia-e-registro-uso.md) | Provedor de IA, registro de uso e guardrails (Fase 2) | aceita |
| [0044](0044-openrouter-ia-assistiva.md) | OpenRouter para importação assistida e OCR por visão (RF-108, RF-1101) | aceita |
| [0045](0045-tokenrouter-fallback-rate-limit.md) | TokenRouter como fallback de rate limit da IA | aceita |
| [0046](0046-nutricao-massa-e-volume-misturados.md) | Nutrição com itens em massa e volume | aceita |
| [0047](0047-dados-nutricionais-do-seed-demo.md) | Origem dos dados nutricionais do seed de demonstração | aceita |
| [0048](0048-viabilidade-jota-no-next-16.md) | Viabilidade do Jota no Next.js 16 (RF-402) | substituída pelo ADR 0049 |
| [0049](0049-shadcn-no-piloto-de-pedidos.md) | shadcn/ui no piloto de pedidos (RF-402) | substituída pelo ADR 0053 |
| [0050](0050-receitas-como-padrao-do-backoffice.md) | Receitas como padrão de CRUD do backoffice | aceita |
| [0052](0052-importacao-de-insumo-por-foto.md) | Importação de insumo por foto | aceita |
| [0053](0053-pedidos-no-padrao-do-painel.md) | Pedidos no padrão visual do painel (RF-402) | aceita |
| [0053](0053-exclusao-na-listagem.md) | Exclusão com confirmação na listagem do backoffice | aceita |
| [0054](0054-lista-de-saldos-do-estoque.md) | Lista de saldos do estoque (RF-801/805) | aceita |
| [0055](0055-importacao-de-nota-de-compra.md) | Importação de nota de compra por foto (RF-806) | aceita |
| [0056](0056-seed-reutilizavel-e-ids-por-slug.md) | Seed de tenant reutilizável e IDs de compra por slug | aceita |
| [0057](0057-geracao-de-pedidos-recorrentes.md) | Geração de pedidos recorrentes (RF-411) | aceita |
| [0058](0058-alertas-inflacao-insumo.md) | Alertas de inflação de insumo | aceita |
| [0059](0059-remocao-da-vitrine-publica.md) | Remoção da vitrine pública | aceita |
| [0060](0060-assistente-api-prototipo-n8n.md) | API do assistente (protótipo n8n, só leitura) | aceita |
| [0061](0061-lotes-e-validade-no-estoque.md) | Lotes e validade no estoque (RF-807) | aceita |
| [0062](0062-conferencia-no-recebimento-de-compras.md) | Conferência no recebimento de compras (RF-808) | aceita |
| [0063](0063-correcoes-revisao-da-gabs.md) | Correções da revisão Da Gabs (#124) | aceita |
| [0064](0064-estoque-minimo-na-lista-de-compras.md) | Estoque mínimo na lista de compras | aceita |
| [0065](0065-auditoria-de-mensagens-do-assistente.md) | Auditoria de mensagens do assistente | aceita |
| [0066](0066-marcacao-de-compras-confirmada-no-assistente.md) | Marcação de compras confirmada no assistente | aceita |
| [0067](0067-hoje-e-producao-desktop.md) | Hoje e Produção com o desktop como referência | aceita |
| [0068](0068-impressao-da-producao.md) | Impressão da produção pelo navegador (RF-511) | aceita |
| [0069](0069-hoje-linha-do-tempo-e-grafico.md) | Linha do tempo e gráfico dos 7 dias no Hoje | aceita |
| [0070](0070-marcacao-leve-de-producao.md) | Marcação leve de produção sem Estoque (RF-509) | aceita |
| [0071](0071-status-de-pedido-no-assistente.md) | Status do pedido confirmado no assistente | aceita |
| [0072](0072-pagamento-no-assistente.md) | Pagamento do pedido confirmado no assistente | aceita |
| [0073](0073-ordens-de-producao-do-periodo.md) | Ordens de produção do período de uma vez (RF-510) | aceita |
| [0074](0074-modo-foco-de-producao.md) | Modo foco de produção em tela cheia (#150) | aceita |
| [0075](0075-custos-indiretos-e-fechamento.md) | Custos indiretos com vigência e fechamento (#165) | aceita |
| [0076](0076-revisao-de-alergenicos-quando-invalidar.md) | Quando invalidar alergênicos (#159) | aceita |
| [0077](0077-margem-sobre-o-preco.md) | Margem sobre o preço (#157/#164) | aceita |
| [0078](0078-produto-personalizado-por-cliente.md) | Produto personalizado por cliente (#167) | aceita |
| [0079](0079-etiqueta-marca-e-prazo.md) | Etiqueta: marca e prazo (#160/#163) | aceita |
| [0080](0080-motivo-e-parcelas-das-compras.md) | Motivo e parcelas das compras (#140) | aceita |
| [0081](0081-pacotes-prepagos.md) | Pacotes pré-pagos com saldo de unidades (RF-415, #172) | aceita |
| [0082](0082-agenda-aviso-capacidade.md) | Agenda mensal com aviso de capacidade (RF-416, #173) | aceita |
| [0083](0083-compra-por-foto-no-assistente.md) | Compra por foto/texto no assistente Fatia 1 (RF-806, #178) | aceita |
| [0084](0084-acoes-do-assistente-no-painel.md) | Ações do assistente no painel com desfazer (#179) | aceita |
| [0085](0085-creditos-do-assistente-por-plano.md) | Créditos do assistente por plano (#180) | aceita |
| [0086](0086-detalhe-negocio-e-gestao-assinatura.md) | Detalhe do negócio e gestão de assinatura (RF-010) | aceita |
| [0087](0087-ocr-somark-e-agente-nfce-sefaz.md) | OCR Somark + agente NFC-e SEFAZ no assistente | aceita |
| [0088](0088-integracao-ifood-app-centralizado.md) | Integração iFood como app centralizado (#128) | aceita |
| [0089](0089-whatsapp-como-canal-do-assistente.md) | WhatsApp como segundo canal do assistente (#130) | aceita |
| [0090](0090-mcp-nativo-token-e-auditoria-de-origem.md) | MCP nativo: token por usuário e auditoria de origem (#187, #188) | aceita |
| [0091](0091-cmv-real-vs-teorico.md) | CMV real × teórico no período (#189, RF-908) | aceita |
| [0092](0092-migracao-do-design-system.md) | Migração do design system para shadcn/ui e Base UI | proposta |
| [0093](0093-ficha-escalada-na-producao.md) | Ficha escalada e modo de preparo na produção (#194) | aceita |
| [0094](0094-conclusao-com-lote-e-divergencia.md) | Conclusão do dia com lote e divergência de estoque (#195, #196) | aceita |
| [0095](0095-fabrica-orca-webhook.md) | Fábrica: despacho do Orca por webhook | aceita |
| [0097](0097-mcp-correcoes-pool-paginacao-cancelamento.md) | MCP: pool, paginação, cancelamento e contrato (#212) | aceita |
| [0098](0098-mcp-catalogo-leitura-expandida.md) | MCP: catálogo de leitura expandida (#213, RF-1308) | aceita |
| [0099](0099-rendimento-real-por-receita.md) | Rendimento real por receita (#204) | aceita |
| [0100](0100-busca-global-do-painel.md) | Busca global do painel (RF-512, #152) | aceita |
| [0101](0101-prisma-generate-no-build-da-vercel.md) | Recuperar migration falha (P3009) no build da Vercel | aceita |
| [0102](0102-compras-por-fornecedor.md) | Compras por fornecedor na lista da semana (#199, RF-504/RF-508) | aceita |
| [0103](0103-perdas-e-relatorio-de-desperdicio.md) | Perdas com motivo padronizado e relatório de desperdício (#200, RF-801/RF-802/RF-908) | aceita |
| [0104](0104-monitor-de-precos-de-mercado.md) | Monitor de preços públicos de mercado em Salto (#224) | aceita |
| [0105](0105-motor-precos-dourado-e-ia-gratuita.md) | Motor de preços de mercado: regras determinísticas, conjunto dourado e fallback opt-in gratuito (#225) | aceita |
| [0106](0106-comparativo-com-sugestao-pendente.md) | Comparativo de mercado mostra a sugestão enquanto a ligação está pendente (#224/#225) | aceita |
| [0107](0107-marcas-no-comparativo-de-compras.md) | Marcas e linhas por produto no comparativo de compras (#227) | aceita |
| [0108](0108-novos-mercados-e-pipeline-ia-cli.md) | Sonda, Max Atacadista e Delta na CLI, com pipeline IA → crawler → pós-IA | aceita |
| [0109](0109-sonda-cep-e-mercados-indisponiveis.md) | Sonda pelo CEP de configuração e mercados sem preço público | aceita |
| [0110](0110-configuracao-e-pesquisa-de-mercado.md) | Configuração e pesquisa de preços no painel de compras | aceita |
| [0111](0111-analise-precos-cli.md) | Relatório de preços coletados na CLI | aceita |
| [0112](0112-uso-e-comparacao-de-tokens-ia.md) | Uso e comparação de tokens de IA | aceita |
| [0113](0113-ia-mercado-vercel-ai-gateway.md) | IA de mercado no Vercel AI Gateway | aceita |
| [0114](0114-analise-lista-alimentos-cli.md) | Análise de preços da lista de alimentos na CLI | aceita |
| [0115](0115-mcp-contrato-cardapio-comparativo-lista.md) | MCP: contrato, cardápio, comparativo, lista e atalhos (#233) | aceita |
| [0116](0116-preparo-consolidado-por-receita.md) | Preparo consolidado por receita, com fornadas (#198) | aceita |
| [0117](0117-fichas-vs-compras-no-financeiro.md) | Fichas dos pedidos ao lado das compras do período (#231) | aceita |
| [0118](0118-custo-e-margem-realizados.md) | Custo e margem realizados por ordem e por produto (#205, RF-205/RF-902/RF-908) | aceita |
