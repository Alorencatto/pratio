# Recorrência de pedidos para clientes

- **RFs:** RF-411; dependências de fluxo: RF-401, RF-403, RF-404, RF-408 e RF-412.
- **Data:** 2026-12-04
- **Status:** implementada no workspace

## Problema e resultado

Produtores que atendem clientes recorrentes precisam repetir os mesmos produtos e quantidades em datas combinadas. Hoje precisam recriar cada pedido manualmente, com risco de esquecer uma entrega ou reutilizar preço e endereço desatualizados.

O produtor cria uma assinatura de cliente com frequência, dias e itens. O sistema gera pedidos normais nas próximas datas devidas, que a equipe confirma, prepara, entrega e cobra pelo fluxo existente de pedidos.

## Abordagens consideradas

1. **Somente semanal:** menor escopo inicial, mas deixa de atender frequências já previstas no produto.
2. **Semanal, quinzenal e mensal:** aproveita as três frequências previstas no domínio e atende os cenários de recorrência descritos no produto. **Abordagem recomendada e adotada nesta especificação.**
3. **Recorrência com cobrança automática:** adiciona cobrança e conciliação financeira, além da geração de pedidos. Fica fora do RF-411 atual e aumentaria o escopo para uma decisão de pagamentos.

## Escopo

### Inclui

- Criar, consultar, editar, pausar, retomar, encerrar e cancelar uma assinatura de cliente.
- Definir nome, cliente, frequência (semanal, quinzenal ou mensal), data de início, data final opcional, dias de entrega, itens e quantidades.
- Definir retirada ou entrega. Para entrega, selecionar endereço do cliente e, opcionalmente, janela de entrega.
- Gerar automaticamente pedidos recorrentes como `PENDENTE`, com vínculo à assinatura e ao cliente.
- Pular uma próxima ocorrência sem cancelar as seguintes.
- Mostrar a próxima data e o histórico de pedidos gerados, pulados e não gerados por erro de item.
- Avisar o produtor quando um produto da assinatura estiver inativo ou indisponível e não puder entrar no pedido gerado.

### Não inclui

- Portal para o cliente criar, editar ou pausar a própria assinatura.
- Cobrança automática, cartão recorrente, Pix automático ou garantia de pagamento.
- Alterar pedidos já gerados ao editar a assinatura.
- Desconto ou preço especial automático por recorrência.
- Gerar ocorrências retroativas em lote após indisponibilidade prolongada do sistema.
- Assinaturas de produtos do Pratio (plano SaaS), que são independentes desta funcionalidade.

## Cenários de uso

### Criar e acompanhar uma assinatura

O Dono, Gerente ou Atendente abre a área de assinaturas, escolhe um cliente, configura a frequência e a próxima data, adiciona produtos e quantidades, define retirada ou entrega e salva. A tela confirma os dados e mostra a próxima geração prevista. A assinatura aparece na lista com situação ativa ou pausada e pode ser filtrada pelo cliente e pela situação.

### Gerar pedido recorrente

Em cada execução diária, o sistema identifica a próxima ocorrência devida de cada assinatura ativa. Se ela estiver dentro do período da assinatura, gera um pedido `PENDENTE` no mesmo tenant, com canal de assinatura, cliente, itens, data, modalidade, endereço e janela previstos. O pedido usa preço e custo atuais e passa a seguir o ciclo normal de status, pagamentos, entrega e cancelamento.

### Editar uma assinatura

O Dono ou Gerente altera os dados da assinatura. A mudança vale para pedidos ainda não gerados. Pedidos já existentes mantêm seus itens, valores, endereço e demais snapshots. A confirmação informa essa regra antes de salvar.

### Pausar, retomar ou encerrar

Pausar impede novas gerações e preserva os pedidos existentes. Retomar agenda a próxima ocorrência futura, sem gerar pedidos durante o período pausado. Encerrar define que não haverá novas ocorrências; pedidos já gerados continuam normalmente. Uma assinatura cuja data final passou fica encerrada automaticamente.

### Pular uma ocorrência

O produtor escolhe pular a próxima data prevista. Essa data fica registrada como pulada, a assinatura permanece ativa e a próxima ocorrência segue a frequência e a âncora originais. Repetir a ação não cria uma segunda ocorrência nem altera pedidos anteriores.

### Produto indisponível

Se um item estiver inativo ou não puder ser vendido na data, o sistema o omite do pedido recorrente e informa o produtor com o nome do produto e a assinatura. Se nenhum item puder ser incluído, não cria pedido vazio; registra a ocorrência como não gerada e avisa o produtor para corrigir a assinatura.

## Critérios de aceite

- Dado que o módulo ASSINATURAS esteja ativo, quando Dono, Gerente ou Atendente criar uma assinatura válida, então ela fica vinculada a um cliente do mesmo tenant e apresenta a próxima data prevista.
- Dado que a assinatura esteja ativa e a data prevista tenha chegado, quando a rotina diária processar a assinatura, então um pedido pendente será criado com canal de assinatura e com os dados atuais da assinatura.
- Dado que a rotina processe novamente a mesma assinatura e data, então nenhum pedido duplicado será criado.
- Dado que um pedido recorrente seja gerado, quando a assinatura ou o produto mudar depois, então os dados e valores do pedido existente permanecerão iguais.
- Dado que o produtor pause a assinatura, quando a rotina diária rodar, então nenhuma nova ocorrência será gerada até a retomada.
- Dado que o produtor retome uma assinatura, quando ela for reativada, então a próxima geração será uma data futura válida e nenhuma ocorrência passada será criada retroativamente.
- Dado que o produtor pule a próxima ocorrência, quando a rotina diária rodar para aquela data, então ela não será gerada e a ocorrência seguinte continuará prevista conforme a frequência original.
- Dado que um item esteja inativo ou indisponível, quando a assinatura for processada, então esse item será omitido e o produtor receberá um aviso identificando-o.
- Dado que todos os itens estejam indisponíveis, quando a assinatura for processada, então não será criado pedido vazio; a ocorrência ficará registrada como não gerada e o produtor será avisado.
- Dado que a data final tenha passado, quando a rotina diária processar a assinatura, então a assinatura será encerrada e não terá novas ocorrências.
- Dado que a assinatura esteja em um tenant, quando qualquer leitura, alteração ou geração for executada, então só os dados desse tenant poderão ser consultados ou alterados.
- Dado que Dono, Gerente ou Atendente tente gerir uma assinatura, então a ação poderá ser concluída; Cozinha e Entregador não poderão criar, editar, pausar ou encerrar assinaturas.

## Regras e decisões

- **Frequências:** semanal ocorre nos dias selecionados; quinzenal ocorre a cada duas semanas nos dias selecionados, ancorada na data de início; mensal ocorre uma vez por mês no dia do mês da data de início. Para meses sem esse dia, usa o último dia do mês. Esta interpretação mensal é uma premissa desta especificação, pois o RF-411 não define a âncora mensal.
- **Dias:** pelo menos um dia da semana é obrigatório para semanal e quinzenal. Para mensal, a data de início define o dia do mês e a seleção de dia da semana não altera a recorrência.
- **Geração:** no máximo uma ocorrência futura é criada por assinatura em cada execução. A data é avaliada no fuso horário do tenant. Execução repetida é idempotente por assinatura e data de entrega.
- **Preço e snapshot:** a geração usa o preço vigente do produto, cria snapshots de nome, preço e custo conforme o pedido comum e não copia o preço antigo do último pedido.
- **Disponibilidade:** pedido gerado não depende de um cardápio publicado. Produto inativo ou sem capacidade disponível para a data é omitido; nunca é criado pedido sem itens.
- **Entrega:** endereço e janela são copiados para o pedido no momento da geração. Alterar o cadastro de endereço depois não modifica pedido já criado.
- **Pagamento:** pedido começa `PENDENTE` e seu pagamento é tratado pelos mecanismos atuais; a assinatura não confirma nem cobra pagamentos.
- **Permissões:** Dono, Gerente e Atendente podem gerir assinaturas por já poderem operar clientes e pedidos. Cozinha e Entregador não podem gerir assinaturas. Todos os pedidos gerados respeitam as permissões normais de pedido.
- **Cancelamento:** cancelar uma assinatura impede novas gerações e mantém o histórico e os pedidos gerados. Cancelar um pedido segue as regras normais do RF-408 e não cancela a assinatura.
- **Limites:** cada pedido gerado conta nos limites de pedidos do plano (RF-007). Se a criação for bloqueada pelo plano, a ocorrência pode ser reprocessada após regularização somente enquanto ainda puder cumprir o prazo de corte e antecedência; depois disso é pulada com aviso, sem pedido atrasado.
- **Auditoria:** criar, editar, pausar, retomar, pular e encerrar registram autor e data. Geração registra a ocorrência e o pedido associado ou a razão de não geração.
- **Dados:** assinatura pertence a um tenant e cliente; todos os itens devem apontar para produtos ativos daquele mesmo tenant. Remoção/anonimização do cliente encerra ou anonimiza a assinatura sem expor dados pessoais em histórico preservado.

## Dependências e riscos

- O schema já prevê frequências semanal, quinzenal e mensal, dias da semana, data de início/fim, próxima geração, itens, vínculo do pedido à assinatura e canal `ASSINATURA`; ainda faltam telas e geração operacional.
- A rotina diária precisa de proteção contra concorrência e reprocessamento, inclusive quando uma execução falhar parcialmente.
- A rotina interna de geração deve exigir o segredo de cron definido pelo produto; uma chamada sem credencial válida não pode gerar pedidos.
- Preço vigente e indisponibilidade podem mudar entre a revisão do produtor e a geração; a tela deve deixar claro que cada pedido congela os valores no momento da criação.
- A disponibilidade de produto fora de cardápio publicado precisa reutilizar a regra de produto ativo e capacidade diária sem depender de um cardápio para compor o pedido.
- Os prazos de corte e antecedência do negócio devem ser considerados ao escolher a próxima data. Se a data já não puder ser atendida, ela é pulada com aviso, sem gerar um pedido atrasado.

## Pressupostos desta especificação

- Dono, Gerente e Atendente administram a assinatura no primeiro corte, seguindo as permissões existentes para clientes e pedidos; o cliente não recebe controles próprios.
- Mensal significa mesmo dia do mês, ancorado na data inicial e ajustado ao último dia quando necessário.
- Pausar e pular afetam apenas ocorrências futuras ainda não geradas.
- Indisponibilidade total dos itens não cria pedido vazio; essa regra está alinhada à seção 10.12 do produto.

## Validação

- Cobrir regras puras de cálculo das datas semanais, quinzenais e mensais, limites do período e fuso do tenant.
- Cobrir geração idempotente, pausa/retomada, pulo, fim da vigência, itens indisponíveis, limite do plano e isolamento entre tenants.
- Cobrir permissões de Dono/Gerente/Atendente para gestão e de Cozinha/Entregador para recusa de gestão, preservando as permissões já existentes para operar pedidos.
- Executar apenas os testes unitários dos arquivos afetados e atualizar `docs/rastreabilidade.md` para RF-411.
