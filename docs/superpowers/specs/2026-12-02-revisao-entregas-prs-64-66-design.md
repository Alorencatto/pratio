# Desenho: revisão mínima das entregas #14, #38, #42 e #44

## Contexto

As entregas dos PRs #64, #65 e #66 já estão presentes no snapshot local da
branch `main`. A revisão encontrou implementação, migrações e testes de
domínio/integração para as quatro issues. Não foi comprovada lacuna nas regras
de negócio.

## Lacuna comprovada

O teste E2E mobile de RF-505/803 (`tests/e2e/producao.spec.ts`) falha na
verificação de `2 produzida(s)` porque o seletor global encontra dois elementos,
sendo um oculto. O snapshot da página mostra o valor correto no conteúdo visível;
portanto, a falha está no seletor do teste, não na baixa de estoque nem na ordem
de produção.

Uma falha de cadastro observada na suíte completa passou no rerun isolado. Ela
não é reproduzível o suficiente para justificar alteração.

## Desenho aprovado

1. Tornar a asserção de RF-505/803 específica para o conteúdo visível da área
   principal, evitando o elemento oculto.
2. Executar novamente o teste mobile afetado e a suíte E2E selecionada.
3. Não alterar serviços, schema, migrações ou regras das issues #14, #38, #42 e
   #44.
4. Manter como aceite externo a revisão dos PRs/issues, a matriz completa de
   papéis da #38, a validação com dados reais da #42 e os pontos de piloto da
   #44.

## Fora de escopo

- Reimplementação das funcionalidades já existentes.
- Correção especulativa de concorrência, cadastro ou limites de convite.
- Encerramento de issues ou alteração do estado dos PRs.
- Criação de novos fluxos E2E para cobrir aceite externo ainda não realizado.

## Critério de sucesso

- O teste RF-505/803 mobile deixa de falhar por ambiguidade de seletor.
- A suíte selecionada não apresenta nova falha atribuível a esta alteração.
- Nenhum arquivo de produção, migration ou regra de negócio é modificado.

