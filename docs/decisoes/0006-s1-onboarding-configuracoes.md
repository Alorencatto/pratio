# 0006 — S1: onboarding, configurações e módulos (RF-003 a RF-005)
- Status: aceita para a S1; pontos marcados como "confirmar" dependem do dono do produto
- Data: 2026-11-30
- Contexto: a seção 22.5 pede onboarding (RF-003), configurações (RF-004 e RF-005) e os models Tenant, ModeloMensagem e Categoria. Na implementação apareceram lacunas e pontos que o documento não fixa. Esta ADR registra cada decisão tomada para seguir sem decisão silenciosa (regra de ouro 3, seção 22.1).

## Decisões

1. **RF-003 parcial na S1.** O onboarding tem 2 passos: "Seu negócio" (nome, endereço da vitrine, tipo de operação) e "Próximos passos". O checklist de insumos, produtos e cardápio aparece com o status "Em breve", porque esses itens dependem das S2, S3 e S5. Confirmar: o produtor pode concluir o onboarding sem cadastrar nada?

2. **"Onboarding concluído" fica no AuditLog, sem coluna nova.** Gravado como `entidade "Tenant"`, `acao "ONBOARDING_CONCLUIDO"`. Mantém o schema da seção 9 sem mudança. Confirmar: aceitar uma coluna `onboardingConcluidoEm` numa migração futura, se a consulta ficar pesada.

3. **`POST /api/v1/negocio/onboarding` não consta na seção 11.2.** A rota é necessária para a tela. Fica registrada aqui para incluir na seção 11.2 do documento.

4. **Configurações salvam em duas chamadas.** `PUT /api/v1/negocio` (dados e configuração) e depois `PUT /api/v1/negocio/modulos`. Não é atômico: se a segunda falhar, a primeira já foi gravada. O risco é baixo (são campos independentes) e o formulário mostra o erro. Se a atomicidade virar requisito, unir as duas rotas.

5. **Nome, endereço e tipo de operação são somente leitura nas configurações.** Mudam só no onboarding. Confirmar: o endereço da vitrine pode mudar depois de publicado? Isso afeta links já divulgados e precisaria de redirecionamento do endereço antigo.

6. **Desligar um módulo só esconde a tela.** Os dados continuam no banco. Proposta de texto na própria tela; confirmar com o dono do produto.

7. **Categorias padrão por tipo são proposta.** A seção 9.5 pede "categorias padrão", mas não lista quais. A lista está em `lib/config/categorias-padrao.ts`. Confirmar a lista antes da S2.

8. **Logo fica fora da S1.** Depende do armazenamento de imagens (S2/S3). A seção de marca mostra só a cor.

9. **Cor da marca** usa critério de destaque de 3:1 contra branco (`corDeMarcaAceitavel`). O critério de texto de 4,5:1 não serve como filtro de cor: sobre qualquer cor, preto ou branco atinge 4,5:1, então a regra nunca recusaria nada. Confirmar o limiar com a seção 21.7.

10. **Formulário de configurações com navegação do template `settings-sidebar`.** No desktop, menu lateral fixo; no celular, menu em uma tela e seção em outra, com botão "Voltar". O erro de validação leva o produtor à seção do campo.

11. **Telefone** é gravado em E.164 e exibido no formato `(11) 99999-0001`.

12. **Banner de confirmação de e-mail sem recolhimento.** O botão "Reenviar e-mail" fica sempre visível no cabeçalho do banner. Antes, o banner começava recolhido e escondia a ação.

## Consequências

- Padrões de módulos, categorias e modelos de mensagem são copiados para o tenant no onboarding e no seed (`aplicarPadroesDoTenant`). Reexecutar é seguro (`skipDuplicates` e upsert).
- O endereço reservado `onboarding` entrou em `SLUGS_RESERVADOS` e em `PREFIXOS_PROTEGIDOS`.
- Para reverter o item 2, criar a coluna e migrar o AuditLog existente.
