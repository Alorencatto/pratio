# Pratio — desenho da nutrição prioritária (#43)

**Data:** 2026-12-02  
**Épico:** #43  
**RFs:** RF-105, RF-209, RF-1001, RF-1005, RF-212, RF-210, RF-211, RF-1002

## Intenção

Entregar a primeira base nutricional operacional do Pratio para que o produtor possa vincular insumos a uma fonte de composição, calcular calorias, macros, vitaminas e minerais de receitas/produtos, revisar ingredientes e alergênicos e gerar ficha técnica/etiqueta com indicação explícita de estimativa e cobertura.

A ordem é deliberadamente sequencial:

```text
#67 TACO e vínculo
        ↓
#68 calorias e macros
        ↓
#72 vitaminas e minerais ─┐
        ↓                 ├─> #70 ficha PDF, etiqueta e vitrine
#69 ingredientes/alergênicos ┘
```

## Objetivos

- Tornar a composição nutricional rastreável por fonte, versão, unidade e data de importação.
- Calcular receitas, sub-receitas e produtos por porção/unidade vendida e por 100 g ou 100 ml, conforme a composição e o rendimento.
- Preservar a diferença entre valor zero conhecido, valor não informado e cálculo parcial.
- Permitir override explícito do produtor sem apagar a referência de origem.
- Garantir autorização do módulo `NUTRICAO`, permissões do catálogo e isolamento por tenant em todas as rotas novas.
- Gerar ficha técnica PDF e, somente quando os dados e requisitos estiverem completos, etiqueta nutricional pronta para impressão/vitrine.

## Não objetivos

- RF-705: perfil nutricional de cliente, metas, restrições e consentimento sensível.
- RF-108/RF-1101: OCR de rótulo.
- Alegações automáticas como “fit”, “light”, “diet”, “alto em” ou alegações de saúde.
- Substituição automática de ingredientes ou recomendação dietética.
- Prometer conformidade sanitária ou jurídica do produtor.
- Tratar informação ausente como zero, inclusive em importação, cálculo, API, UI ou PDF.

## Abordagens consideradas

### 1. Base nutricional normalizada e cálculo esparso — escolhida

Separar catálogo de nutrientes, composição de referências, composição/override de insumos e resultados calculados. Cada nutriente carrega valor opcional, unidade, origem e estado de cobertura. O domínio trabalha com mapas esparsos e retorna `conhecido`, `desconhecido` ou `parcial`, sem usar zero como sentinela.

É a escolha porque #72 exige unidades e cobertura por nutriente, #67 exige proveniência/versionamento e #70 precisa validar um conjunto regulatório maior que os seis campos existentes. Também permite trocar TACO por outra fonte aprovada sem reescrever o cálculo.

### 2. Campos existentes mais JSON de micronutrientes — não escolhida

Reutilizaria os seis campos atuais de `Insumo`/`Produto` e acrescentaria um JSON. Reduz a migração inicial, mas mistura cache, fonte, override e resultado calculado, dificulta índices/validação de unidades e torna perigoso distinguir ausência de zero.

### 3. Serviço externo de composição — não escolhida

Deslocaria a base para uma API/banco externo. Não se ajusta ao atual modelo de referência global somente leitura, adiciona disponibilidade e sincronização e aumenta a superfície de isolamento sem benefício para a primeira entrega.

## Decisões de desenho

### Modelo de dados

O plano de implementação deverá detalhar os nomes finais, mas a estrutura obrigatória é:

- catálogo de nutrientes: chave estável, nome pt-BR, unidade, ordem de exibição, grupo e indicação de participação na etiqueta;
- fonte/importação: fonte, edição/versão, URL/identificador, hash do arquivo, data de importação, licença/termo aceito e referência bibliográfica;
- composição da referência: alimento, nutriente, valor opcional, unidade e marcador de ausência/traço quando fornecido pela fonte;
- composição do insumo: referência vinculada + overrides por nutriente, com origem preservada e tenant obrigatório;
- resultado nutricional de receita/produto: valores calculados, cobertura/estado, versão das entradas e data/hash do cálculo;
- ingredientes/alergênicos: derivados da composição, com revisão explícita e auditável no produto; lista vazia não significa “sem alergênicos”.

`AlimentoReferencia` continua global e somente leitura para o client de tenant. Qualquer modelo de negócio novo com `tenantId` entra em `MODELOS_COM_TENANT` e em teste de isolamento.

Os caches legados de seis nutrientes só podem ser mantidos como projeção compatível; não serão a fonte de verdade para micronutrientes, cobertura ou prontidão de etiqueta.

### Semântica de dados ausentes

- `0` significa zero conhecido pela fonte ou por override explícito.
- `null`/ausente significa desconhecido.
- Um cálculo pode somar valores conhecidos, mas deve carregar os nutrientes faltantes e o estado `INCOMPLETO/PARCIAL`; não pode expor a soma parcial como valor completo.
- Uma etiqueta pronta não pode consumir resultado parcial. A UI e os PDFs devem dizer “estimativa” quando aplicável e indicar revisão pendente.
- Marcadores de traço/abaixo do limite da fonte devem ser preservados como metadado de origem; não podem ser convertidos silenciosamente em zero.

### Cálculo

O cálculo puro ficará em `lib/domain/` e receberá dados já normalizados, sem Prisma. Deve:

- expandir insumos, receitas e sub-receitas respeitando a profundidade atual e sem ciclos;
- converter g/ml/un apenas quando a unidade for compatível;
- aplicar fator de correção conforme a regra existente;
- quando a base for `COZIDO` ou `PRONTO`, não reaplicar fator de cocção;
- usar o peso final/rendimento para o resultado por 100 g ou 100 ml;
- produzir resultado determinístico com valores, unidades, fontes e faltantes;
- recalcular quando composição, referência, override, rendimento, perda ou fator nutricional mudar;
- não depender do cache de custo nem transformar `null` em zero.

### TACO e licenciamento

Antes da importação de dados:

1. solicitar ao NEPA/UNICAMP confirmação escrita de que a TACO pode ser incorporada e redistribuída como parte de um SaaS comercial, incluindo dados derivados/calculados;
2. guardar no repositório, em `docs/decisoes/`, o texto/URL da autorização, edição, data, contato e obrigação de atribuição;
3. só então importar o arquivo oficial versionado, com checksum e script idempotente;
4. se a autorização não cobrir redistribuição, bloquear a carga no produto e escolher fonte/licença alternativa com decisão explícita.

A publicação oficial consultada informa que é permitida reprodução total ou parcial com citação da fonte, mas isso não substitui a confirmação específica para redistribuição em SaaS comercial.

### API, autorização e UI

- Rotas autenticadas novas ficam em `app/api/v1/...`, usam Zod e o formato de erro existente.
- Toda rota de leitura/escrita nutricional exige sessão, `tenantId` da sessão e módulo `NUTRICAO` ativo.
- Operações de catálogo respeitam os papéis atuais: Dono/Gerente editam; os demais recebem somente a visão autorizada.
- Vínculo, override, revisão de ingredientes/alergênicos, cálculo aplicado e geração de etiqueta devem auditar o ator e o antes/depois quando alterarem estado.
- A UI será adicionada às telas existentes de insumo, receita e produto com Astryx; uma tela nova começa pelo fluxo `astryx build`/`template`.
- A vitrine só expõe nutrição se `exibirNutricional` estiver habilitado e o produto tiver resultado publicável; nunca expõe custo, margem ou dados incompletos como completos.

### Ficha, etiqueta e estado de prontidão

`#70` terá dois critérios distintos:

- **Ficha técnica:** ingredientes, modo de preparo, custo quando autorizado, composição calculada, fontes, cobertura e aviso de estimativa.
- **Etiqueta nutricional:** só é “pronta” se passar por um checklist versionado de dados e rotulagem. O checklist deve cobrir, no mínimo, ingredientes em ordem de proporção, alergênicos/contaminação cruzada revisados, validade, porção e medida caseira, valores por 100 g/ml e por porção, %VD, nutrientes exigidos pela regulamentação vigente, arredondamento, legibilidade, rotulagem frontal quando aplicável e aviso de responsabilidade do produtor.

Se qualquer item estiver ausente, o sistema deve bloquear a emissão identificada como etiqueta pronta e explicar o que falta. Uma ficha/preview de revisão não pode ser confundida com rótulo regulamentar.

## Entregas por issue e critérios verificáveis

### #67 — TACO e vínculo ao insumo (RF-105)

- Gate documental de uso/redistribuição aprovado e registrado antes de qualquer seed/carga.
- Importador versionado, idempotente, validando schema, unidades, duplicatas, checksum e valores ausentes.
- Busca global por nome/código/fonte e vínculo de um alimento ao insumo do próprio tenant.
- Override por 100 g/ml por nutriente, preservando referência, versão e auditoria.
- Conversão explícita de densidade/equivalência para ml/un; sem conversão silenciosa entre massa, volume e unidade.
- Testes de importação idempotente, ausência/traço, vínculo entre tenants, permissão e tentativa de escrever referência global.

### #68 — Calorias e macros (RF-209/RF-1001)

- Domínio calcula receitas, sub-receitas e produtos por porção/unidade e por 100 g/ml.
- Testes numéricos fixos para fator de correção, cocção, perda, rendimento, unidade incompatível e ciclo.
- Produto/receita com insumo sem dado retorna estado incompleto e lista de faltantes; não retorna zero.
- Edição de composição ou nutrientes recalcula resultados e invalida/atualiza caches; alteração de preço não altera nutrição.
- Endpoints e telas respeitam `NUTRICAO`, Dono/Gerente e isolamento de tenant.
- Vitrine só publica resultado explicitamente habilitado e completo para o escopo exibido.

### #72 — Vitaminas e minerais (RF-1005)

- Nutrientes suportados vêm da fonte aprovada com unidade, edição, código/origem e cobertura por alimento.
- Conversões de unidade são explícitas e testadas; valores ausentes permanecem desconhecidos.
- Receita/produto calcula micronutrientes por porção e por 100 g/ml, incluindo dependências de #68.
- UI/API exibem cobertura por nutriente e não geram alegações de saúde.
- Recálculo, permissão, auditoria necessária e isolamento são testados.

### #69 — Ingredientes e alergênicos (RF-212)

- Ingredientes são derivados da composição em ordem determinística de proporção, incluindo composição de receitas.
- Alergênicos são a união de informações conhecidas, com distinção entre contém, pode conter/contaminação cruzada e desconhecido.
- Produtor pode revisar explicitamente ingredientes e alergênicos; a revisão é auditada e não é sobrescrita silenciosamente pelo recálculo.
- Alterações de insumo/receita propagam impacto ao produto com sinalização de revisão pendente.
- Lista vazia nunca é apresentada como “não contém”.
- Casos de item faltante, ingrediente composto, contaminação cruzada, permissão e isolamento têm testes.

### #70 — Ficha PDF, etiqueta e vitrine (RF-210/RF-211/RF-1002)

- Ficha PDF monocromática e legível em A4, com fonte dos dados, versão do cálculo, cobertura, aviso de estimativa e projeção de custo apenas para papéis autorizados.
- Etiqueta térmica/PDF e vitrine usam o mesmo projetor de dados; não duplicam cálculo no client.
- Emissão de etiqueta pronta falha de modo explicável enquanto faltarem dados nutricionais, ingredientes/alergênicos revisados ou requisito regulatório.
- Checklist regulatório atualizado antes da implementação e registrado em decisão/documentação; não limitar a tabela aos seis campos legados.
- PDF em tamanho real, mobile/desktop, permissão, no-store e isolamento são verificados.

## PRs e sequência de integração

Serão cinco PRs separados, um por issue, nessa ordem: `#67 → #68 → #72 → #69 → #70`. Cada PR deve citar o RF correspondente, atualizar `docs/rastreabilidade.md`, incluir migrations/seed somente do seu escopo e deixar a branch compilável/testável.

PRs posteriores podem consumir contratos dos anteriores, mas não devem reabrir a base TACO ou duplicar o cálculo. O plano de implementação deverá explicitar os pontos de integração e os testes de regressão de cada PR.

## Restrições de execução

- Fase vigente: F2; não puxar RF-705, OCR ou itens F3.
- Português do Brasil em domínio, API, UI e documentação.
- Datas de calendário não usam `new Date("YYYY-MM-DD")`.
- Cálculos puros e testados em `lib/domain/`; acesso a banco por `prismaDoTenant(tenantId)`.
- Sem credenciais ou autorização TACO embutidas no código.
- Componentes Astryx e páginas finas; sem tags DOM cruas ou CSS local inventado.
- Rodar testes de cálculo, recálculo, permissão e isolamento para cada issue, além de lint, typecheck, build e doctor conforme o impacto.

## O que fica para o plano

O plano aprovado deverá dividir cada PR em tarefas pequenas de teste primeiro, migration, domínio, serviço/API, UI, documentação e verificação. Também deverá definir os nomes concretos dos modelos/tabelas, o contrato de estado de cobertura, a fonte/licença aprovada, o checklist regulatório versionado e os comandos de validação por tarefa.
