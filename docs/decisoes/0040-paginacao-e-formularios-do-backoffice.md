# ADR 0040 — Paginação e formulários do backoffice

## Status

Aceita para a evolução do backoffice; a migração visual completa do formulário de insumo permanece em andamento.

## Contexto

As listas CRUD do produto misturavam conjuntos sem limite, filtros apenas locais e ações de carregamento incompatíveis entre telas. Formulários longos também concentravam identificação, itens, custos e dados auxiliares em uma única rolagem.

Vitrine pública, checkout e novos fluxos de pagamento não fazem parte desta decisão. Os campos operacionais de pagamento que já existem continuam preservados quando necessários ao domínio.

## Decisão

- Listas potencialmente grandes usam paginação por cursor, filtros condizentes com o domínio e filtros serializados na URL. A interface compartilhada não inventa contagem total quando a API só informa o próximo cursor.
- A mesma consulta é usada na tabela desktop e na lista mobile; mudar filtro reinicia o histórico de cursores.
- Formulários internos com blocos independentes usam `AbasDeFormulario`, com uma única ação principal de salvar. A aba com erro é indicada e aberta após validação quando o mapeamento existir.
- Formulários curtos e fluxos guiados continuam sem abas artificiais: onboarding permanece um wizard e tabelas de detalhe com escopo naturalmente limitado não recebem paginação artificial.
- O formulário completo de insumo possui serviço transacional e contrato de API para cadastro, ajustes, fornecedor e nutrição. A tela só adotará esse endpoint quando todos os subformulários compartilharem o mesmo estado, para não sobrescrever edições legadas.

## Consequências

Filtros podem ser copiados, recarregados e recuperados pelo histórico do navegador. A navegação fica mais previsível em telas estreitas e a ação de salvar permanece fixa no fluxo do formulário. Consultas com conjuntos muito grandes exigem ordenação determinística e cursores válidos. A migração incremental de insumos mantém temporariamente alguns subformulários em rotas legadas até a elevação de estado ser concluída.

## Rastreabilidade

RF-101, RF-102, RF-103, RF-104, RF-109, RF-110, RF-201, RF-203, RF-301, RF-401, RF-601, RF-701, RF-702, RF-703, RF-004 e RF-005. Implementação e testes estão listados em `docs/rastreabilidade.md`.
