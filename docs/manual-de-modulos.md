# Pratio — Manual dos módulos

Guia para quem opera o Pratio e para quem precisa revisar uma entrega. O [plano do produto](produto-saas.md) define os requisitos, fases e regras. A [rastreabilidade](rastreabilidade.md) liga requisitos a código e testes. Os estados abaixo descrevem o produto e a situação das entregas identificadas no workspace, sem pressupor publicação em um ambiente de clientes.

> Para a visão completa e consolidada de todos os módulos, funcionalidades, regras de negócio e APIs, consulte a [documentação do sistema](documentacao-do-sistema.md). Este manual é o passo a passo operacional; em caso de divergência de situação, prevalece a documentação do sistema.

- **Disponível no código:** há fluxo de uso implementado. A disponibilidade em cada ambiente depende da versão instalada.
- **Em revisão:** há implementação em PR. Use uma versão que inclua o PR para experimentar a funcionalidade.
- **Planejado:** consta no plano. Uma opção de configuração ou uma tabela no banco, por si só, não torna o módulo utilizável.

## Índice

| Módulo | Situação |
| --- | --- |
| [M0 · Conta, negócio, equipe e assinatura](#m0--conta-negócio-equipe-e-assinatura) | Conta, configuração, equipe e assinatura disponíveis. RF-003/RF-007 parciais; RF-009 pendente. |
| [M1 · Insumos](#m1--insumos) | Cadastro, preço rápido, histórico, CSV, fornecedores, medidas e importação por foto disponíveis. |
| [M2 · Receitas e produtos](#m2--receitas-e-produtos) | Ficha técnica, precificação, custos indiretos, nutrição, alergênicos, fichas e etiquetas disponíveis. |
| [M3 · Cardápio e vitrine](#m3--cardápio-e-vitrine) | Publicação, checkout, acompanhamento e Pix estático disponíveis. |
| [M4 · Pedidos](#m4--pedidos) | Operação, sinal/saldo, recorrências e agenda mensal disponíveis. Aviso de novo pedido aguarda homologação. |
| [M5 · Produção e compras planejadas](#m5--produção-e-compras-planejadas) | Painel Hoje, necessidade de produção, lista versionada e ordem diária disponíveis. |
| [M6 · Entregas](#m6--entregas) | Taxa fixa e agenda disponíveis. Zonas e rotas planejadas. |
| [M7 · Clientes](#m7--clientes) | Cadastro, endereços, histórico, consentimento e anonimização disponíveis. |
| [M8 · Estoque e compras registradas](#m8--estoque-e-compras-registradas) | Estoque de insumos e produtos prontos, compras, ordem de produção e importação de nota disponíveis. |
| [M9 · Financeiro](#m9--financeiro) | Painel por período e margens por pedido e produto. Lançamentos, rankings e CSV planejados. |
| [M10 · Nutrição](#m10--nutrição) | Parcial e utilizável: macros, micronutrientes, alergênicos, rótulos e selos. Metas por cliente pendentes. |
| [M11 · IA assistiva](#m11--ia-assistiva) | Parcial: importação de insumos, nota e rótulo com revisão humana. Sugestões e resumo semanal pendentes. |
| [M12 · Fiscal](#m12--fiscal) | Planejado para Fase 3. |

## Comece pela operação principal

1. Em **Configuração inicial**, defina nome, endereço público e tipo de operação. Em **Configurações**, confira horários, retirada, entrega, valores e chave Pix.
2. Cadastre os **Insumos** com o preço e a quantidade da embalagem de compra. Cadastre **Receitas** para preparos reaproveitados.
3. Monte os **Produtos**, confira custo, preço sugerido e margem no preço que pretende praticar.
4. Publique um **Cardápio** e compartilhe o link da vitrine. Registre um pedido de teste e confira-o em **Pedidos**.
5. Acompanhe o dia em **Hoje**, planeje quantidades em **Produção** e gere a lista de compras. Use **Entregas** para acompanhar os pedidos que saem da cozinha.

## M0 · Conta, negócio, equipe e assinatura

**RF-001–010 · Entradas:** `/cadastro`, `/login`, `/onboarding`, `/configuracoes` e, com equipe, `/equipe`.

- Crie a conta, confirme o e-mail e entre com e-mail e senha. Use **Esqueci minha senha** para solicitar a recuperação.
- Em **Configuração inicial**, informe o tipo de operação e o endereço da vitrine. O checklist em **Hoje** acompanha os primeiros passos.
- O Dono configura identidade pública, contatos, condições comerciais, módulos e dados de pagamento. As opções de preço e margem incluem taxas, imposto, mão de obra, margem alvo e volume mensal estimado.
- O backoffice interno em `/admin` lista negócios, gera convites em cortesia, registra e consulta o histórico de Pix manual por negócio e mostra métricas. Operadores da plataforma podem iniciar suporte temporário de leitura com motivo e encerramento auditados.

**Equipe e convites — RF-008.** Em **Equipe**, escolha e-mail e papel e compartilhe o link gerado. Ele dura sete dias e funciona uma vez. O convidado usa o e-mail informado, com conta existente ou cadastro pelo convite. O Dono pode alterar papéis e remover membros, mantendo pelo menos um Dono ativo. Convites pendentes contam para o limite quando há plano configurado. A revisão em navegador cobriu o papel Cozinha. [PR #65](https://github.com/Alorencatto/pratio/pull/65) · [ADR 0019](decisoes/0019-rf-008-convites-equipe.md)

**Assinatura do Pratio — RF-006/007.** O cadastro começa com 14 dias de recursos Pro. Em **Assinatura**, o Dono pode contratar o Essencial por R$ 39,90/mês no Asaas sandbox, acompanhar uso e cancelar para voltar ao Grátis sem perder dados. Pagamentos e inadimplência chegam pelo webhook autenticado; após três dias de carência, somente novas criações ficam suspensas. O backoffice em `/admin` exibe plano/status e oferece operações auditadas; credenciais e URL do Asaas ficam apenas no ambiente. A exportação ampla dos dados e exclusão de conta do RF-009 seguem planejadas. [ADR 0034](decisoes/0034-cobranca-fase-1b-asaas.md)

## M1 · Insumos

**RF-101–110 · Entradas:** **Insumos**, **Novo insumo**, **Preço rápido** e detalhe do insumo.

| Campo | Como preencher |
| --- | --- |
| Tipo e categoria | Classifique como ingrediente, embalagem ou outro. Use a categoria para encontrar o item na lista. |
| Embalagem | Informe quantidade, unidade e preço da embalagem comprada. Exemplo: 1 kg a R$ 12,00 passa a custar R$ 0,012 por g. |
| Fator de correção | Indica quanto de produto bruto é necessário para obter a quantidade líquida. Use 1 quando não há perda nessa etapa. |
| Fator de cocção | Registra a relação entre peso cozido e cru. Use a relação medida para o insumo. |
| Situação | Desative o item que saiu de uso. O cadastro permanece vinculado às fichas que já o utilizam. |

Em **Preço rápido**, ajuste preços de várias embalagens e salve em lote. A alteração registra histórico e recalcula fichas afetadas. Confira o diálogo de impacto antes de decidir se aplica os preços sugeridos.

**Insumos avançados — RF-106, RF-107, RF-109 e D12.**

- **Histórico (RF-106):** gráfico e tabela de custo unitário, preço da embalagem, quantidade, data e origem. Uma alta de mais de 10% entre custos comparáveis gera alerta. O impacto mostra produtos que perderam margem. Registros legados sem unidade conhecida aparecem na tabela sem comparação percentual.
- **CSV (RF-107):** baixe o modelo em **Importar CSV**, preencha até 500 linhas e gere a prévia. Corrija as linhas inválidas antes de confirmar. Ações: `criar`, `atualizar` e `ignorar`. Para atualizar, use o ID do insumo do próprio negócio e preserve sua unidade base. A gravação é integral e registra origem de importação.
- **Fornecedores (RF-109):** no detalhe, cadastre ou edite um fornecedor e escolha o fornecedor padrão. Salve os ajustes para vincular.
- **Medidas caseiras (D12):** informe a equivalência de uma xícara e de uma colher na unidade base do insumo. O editor de receitas oferece as medidas cadastradas e salva a quantidade convertida.

A referência nutricional (RF-105) e a importação por foto do rótulo (RF-108) estão disponíveis, com revisão humana e dependência de chave de visão. [ADR 0020](decisoes/0020-historico-e-csv-de-insumos.md) · [ADR 0022](decisoes/0022-fornecedores-custos-e-medidas.md) · [ADR 0052](decisoes/0052-importacao-de-insumo-por-foto.md)

## M2 · Receitas e produtos

**RF-201–214 · Entradas:** **Receitas**, **Produtos** e **Configurações → Preços e margem**.

O módulo de **Receitas** é a referência de UX de lista e formulário multi-etapa do painel ([ADR 0050](decisoes/0050-receitas-como-padrao-do-backoffice.md), [guia](padroes/backoffice-crud.md)).

1. Em **Receitas**, avance pelas abas (identificação → itens → nutrição → custo → preparo). Salve os itens para criar a ficha e seguir. Informe rendimento, unidade, perdas e se a quantidade é bruta ou líquida. No seletor, escolha insumo ou sub-receita (um nível; ciclos rejeitados).
2. Em **Produtos**, componha o item vendável com insumos, embalagens e receitas. Um preparo pode alimentar vários produtos. A unidade de cada item precisa ser compatível com a sua origem.
3. Na calculadora, simule custo, preço sugerido, margem e lucro unitário. Confira as taxas, a margem alvo e o arredondamento. Defina o preço praticado e salve.
4. Quando o preço de um insumo muda, confira a cascata sobre receitas e produtos. O preço praticado só muda quando o produtor aplica a alteração.

O custo soma ingredientes, embalagem e mão de obra calculada pelo tempo de preparo. O **RF-207** acrescenta despesas mensais vigentes no mês divididas pelo volume mensal estimado. O Dono/Gerente edita esses valores em **Financeiro → Custos indiretos** (histórico por vigência; [ADR 0075](decisoes/0075-custos-indiretos-e-fechamento.md)). Alterar a despesa ou o volume atualiza custo e preço sugerido dos produtos ativos. O fechamento do período (**RF-906**) usa custo direto dos pedidos e indiretos por competência. [PR #64](https://github.com/Alorencatto/pratio/pull/64)

Fichas técnicas, cálculo de macros, alergênicos e etiquetas nutricionais estão disponíveis. Variações (P/M/G) e adicionais (RF-213) seguem no plano. Consulte os RF-209 a RF-213 no [plano do produto](produto-saas.md#53-m2--receitas-e-produtos-ficha-técnica-e-precificação).

## M3 · Cardápio e vitrine

**RF-301–311 · Entradas:** **Cardápios**, `/{slug}`, `/{slug}/checkout` e o link de acompanhamento.

- Monte um cardápio diário, semanal ou de encomenda. Defina período, itens, preço específico, limites de quantidade, corte e mensagem. Revise antes de publicar.
- Compartilhe a vitrine pelo link ou QR. Para um período novo, copie um cardápio e revise datas, produtos, preços e disponibilidade.
- O cliente abre a vitrine sem login, escolhe data e itens, informa contato e retirada ou entrega, registra consentimento e confirma. O servidor valida disponibilidade, capacidade, corte e regras comerciais.
- Após o checkout, o cliente recebe o link com token para acompanhar status e pagamento. Compartilhe esse link com o cliente correspondente.

**Pix:** o pagamento é registrado manualmente pelo produtor. O QR de pagamento e o código copia e cola do **RF-311** usam o valor devido quando chave, nome e cidade do recebedor estão configurados. O QR da vitrine abre o cardápio. O QR de pagamento abre o Pix no banco do cliente. [PR #63](https://github.com/Alorencatto/pratio/pull/63)

Pix dinâmico com confirmação automática, cupons e domínio próprio seguem o roadmap.

## M4 · Pedidos

**RF-401–413 · Entradas:** **Pedidos**, **Novo pedido**, detalhe e edição.

- Cadastre um pedido manual selecionando cliente, produtos, quantidades, data e entrega ou retirada. Pedidos da vitrine entram na mesma operação.
- Use lista, filtros e kanban para encontrar os pedidos e acompanhar o andamento. O detalhe mostra itens, entrega, valores, eventos e ações autorizadas.
- A sequência típica é **Pendente → Confirmado → Em produção → Pronto → Entregue**. Para entrega, há a etapa **Saiu para entrega**. Ações e retrocessos dependem do estado, do tipo de entrega e do papel. Cancelamento exige motivo nos estados permitidos.
- Registre pagamento, parcial ou integral, na aba de pagamento do pedido. Estorno altera os valores confirmados. O estado operacional e o financeiro são independentes.
- Preços e custos dos itens são registrados no pedido. Alterar a ficha atual do produto não reescreve os registros anteriores. Ao duplicar, revise data, itens e condições do novo pedido.
- Gere recibo ou abra o WhatsApp com a mensagem preparada. O envio depende da ação de quem opera.

**Sinal e saldo — RF-413.** Defina o sinal padrão em **Configurações → Pagamento**. No cardápio de encomenda, vazio herda o padrão e 0% dispensa sinal. O pedido nasce pendente e guarda o sinal combinado. Pagamentos confirmados abatem primeiro o sinal. O Pix cobra o restante dessa etapa e, depois, o saldo. Estornos voltam a compor o valor devido. [PR #66](https://github.com/Alorencatto/pratio/pull/66) · [ADR 0021](decisoes/0021-sinal-e-saldo.md)

**Recorrências de pedidos — RF-411.** Ative Assinaturas em Configurações e abra **Recorrências** para escolher cliente, produtos, quantidades, período e modalidade. A rotina diária gera pedidos pendentes com preço vigente. A tela permite pausar, retomar, pular a próxima data, encerrar e consultar avisos de indisponibilidade. A cobrança segue o fluxo normal do pedido. Dia fechado, bloqueado ou acima do teto do dia não gera pedido; o motivo aparece no histórico.

**Agenda de encomendas — RF-416.** Em **Agenda**, veja o mês com pedidos e unidades de cada dia e a situação (livre, quase cheio, lotado, bloqueado ou fechado). No celular a visão vira lista por semana. Em **Configurações → Funcionamento**, Dono e Gerente marcam os dias da semana, os tetos opcionais e os bloqueios (férias, feriados). No pedido manual, a data mostra a situação do dia; se houver aviso, o salvamento pede confirmação e registra o aceite. Cozinha vê a agenda sem valores. Entregador não acessa.

## M5 · Produção e compras planejadas

**RF-501–508 · Entradas:** **Hoje**, **Produção** e detalhe da lista de compras.

- Em **Hoje**, veja os pedidos que requerem ação, entregas e indicadores de pagamento conforme o seu papel. Use os atalhos para abrir a operação correspondente.
- Em **Produção**, selecione o período e confira o total por produto e as necessidades de insumos. A produção usa os estados definidos no plano, com opção explícita para incluir pendentes.
- Gere a lista de compras para o período. No topo da Produção, **Gerar lista da semana** usa o atalho da semana. O cálculo percorre receitas e sub-receitas, consolida quantidades e arredonda para embalagens inteiras. Dono e Gerente veem o custo estimado. Cozinha opera a lista sem custo.
- Abra a lista, alterne o agrupamento entre **Categoria** e **Fornecedor**, marque o que foi comprado e compartilhe por texto ou PDF. O agrupamento por fornecedor usa o retrato da versão e deixa **Sem fornecedor** ao final. Cada versão guarda um retrato da necessidade no momento da geração. Gere nova versão para refletir alterações posteriores dos pedidos.

A marcação de comprado ajuda a equipe a acompanhar a lista. Registro de compras, movimentação de estoque e ordens de produção com baixa automática estão disponíveis no módulo Estoque. Etiquetas por pedido e previsão de produção permanecem nas fases seguintes.

Em **Compras**, Dono e Gerente comparam preços públicos de Salto, ligam insumos às ofertas e disparam uma pesquisa pontual. A coleta e a análise por lista de alimentos saem pela CLI. O passo a passo está em [`busca-e-analise-de-mercados.md`](busca-e-analise-de-mercados.md). A consulta não altera o custo do insumo.

## M6 · Entregas

**RF-601–606 · Entradas:** **Configurações**, **Entregas** e detalhe do pedido.

1. Configure se o negócio aceita retirada e entrega e informe a taxa fixa.
2. No checkout, o cliente escolhe a modalidade e informa endereço quando necessário. A taxa é incluída no total antes da confirmação e fica registrada no pedido.
3. Em **Entregas**, filtre o dia e veja os pedidos agrupados por janela e bairro. Confira endereço e situação e registre a saída ou conclusão pelas ações disponíveis ao seu papel.

A agenda básica integra a operação atual. Zonas com políticas por bairro, atribuição e rota de entregador e comprovantes seguem o roadmap. [ADR 0016](decisoes/0016-s7-clientes-lgpd-entregas.md)

## M7 · Clientes

**RF-701–706 · Entradas:** **Clientes**, **Novo cliente** e detalhe do cliente.

- Use nome e telefone para localizar o cadastro. O telefone é normalizado e serve de referência para evitar duplicidades no mesmo negócio.
- Mantenha endereços, observações e dados de contato. No detalhe, consulte pedidos e total gasto, que exclui cancelados.
- Registre consentimento de uso dos dados de acordo com o fluxo. O opt-in de marketing é separado e pode ser revogado.
- No checkout, um telefone que já existe no negócio pode associar o pedido ao cliente. Os dados informados ficam no pedido, sem expor o cadastro existente ao visitante nem sobrescrevê-lo silenciosamente.

Dono ou Gerente pode usar **Anonimizar cliente** no detalhe depois de finalizar ou cancelar os pedidos em aberto. O histórico financeiro permanece disponível.

Segmentação, reativação em lote e perfil nutricional do cliente seguem planejados. [Rastreabilidade RF-701–703](rastreabilidade.md)

## M8 · Estoque e compras registradas

Em `/estoque`, siga as abas numeradas com **Continuar para…**. O histórico e as compras exibem até 15 registros por página. Perdas, saídas, ajustes e compras pedem confirmação antes de gravar. A busca por item continua no autocomplete. [ADR 0041](decisoes/0041-estoque-com-autocomplete.md) e [ADR 0050](decisoes/0050-receitas-como-padrao-do-backoffice.md)

**RF-801/802 · Estoque manual de insumos.** Em Configurações, o Dono ativa o módulo Estoque. Dono, Gerente e Cozinha podem abrir **Estoque**, buscar um insumo e gerenciar seu saldo:

1. Use **Ajuste** para informar a contagem física inicial ou corrigir o saldo.
2. Use **Entrada**, **Saída** ou **Perda** para informar quanto foi movimentado. Informe sempre o motivo e use a unidade exibida (g, ml ou un).
3. Defina o mínimo para sinalizar reposição. Consulte o histórico para ver saldo antes e depois, tipo e motivo.

O sistema bloqueia saldo negativo. Com Estoque ativo, a lista de compras desconta o saldo dos insumos antes de arredondar a falta em embalagens. O saldo fica registrado na versão gerada. Se a contagem mudar, use **Gerar nova lista** para atualizar a estimativa. [ADR 0023](decisoes/0023-estoque-manual-de-insumos.md)


### Lançar e conferir compras (RF-804 e RF-808)

1. Com Estoque ativo, abra **Estoque → Compras registradas** como Dono ou Gerente.
2. Informe a data, o fornecedor se houver e as observações. Use a busca da tela de estoque para localizar os insumos, depois adicione até 50 itens.
3. Lance uma linha por insumo com a quantidade esperada em g, ml ou un e o valor total esperado em reais. A revisão de nota e a lista de compras também permitem iniciar uma conferência.
4. Marque **Atualizar custo** apenas nas linhas que devem substituir a referência de compra atual. O sistema calcula o custo unitário pelo total conferido e mantém a quantidade da embalagem cadastrada. Por exemplo, uma compra de 10 kg a R$ 100 atualiza uma embalagem cadastrada de 1 kg para R$ 10. As próximas listas continuam calculando quantas embalagens de 1 kg são necessárias.
5. Escolha **Lançar compra**. Quando a mercadoria chegar, abra **Conferir** na lista de compras registradas. Informe quantidade e valor recebidos por item. Se um item faltar, informe zero nos dois campos. Descreva o motivo de cada divergência e preencha o lote quando aplicável.
6. Escolha **Confirmar recebimento** para dar entrada no estoque e encerrar a compra. Se o custo mudar, confira os produtos recalculados. Para desistir antes de receber, use **Cancelar compra**.

A confirmação registra apenas o que chegou. Em caso de entrega incompleta, o registro guarda a divergência e uma entrega posterior é lançada como outra compra. [ADR 0062](decisoes/0062-conferencia-no-recebimento-de-compras.md)

### Concluir a ordem de produção do dia (RF-505/803)

1. Com Estoque ativo, abra **Produção** e selecione um único dia. Confira se quer incluir pedidos pendentes e escolha **Gerar ordem de produção**.
2. Informe a quantidade produzida de cada produto. Use **Salvar produção** para retomar depois.
3. Selecione **Concluir produção** e depois **Confirmar baixa e concluir**. Se faltar saldo, registre a entrada em **Estoque** e tente novamente.
4. Confira a ordem concluída em **Produção** e os lançamentos do tipo **Produção** no histórico dos insumos.

A baixa considera a ficha técnica do momento da geração e a quantidade produzida na conclusão. Há uma ordem por dia. [ADR 0025](decisoes/0025-ordens-de-producao.md)

### Controlar produtos prontos (RF-805/408)

1. Abra **Estoque → Produtos prontos** e selecione **Gerenciar** no produto.
2. Registre um **Ajuste** para informar a contagem inicial ou salve o **Estoque mínimo** para começar com saldo zero. Use **Entrada**, **Saída** e **Perda** para os demais lançamentos.
3. Ao concluir uma ordem de produção, confira a entrada dos produtos controlados. Ao marcar um pedido como **Pronto**, o sistema baixa as unidades. Se faltar saldo, corrija a contagem ou registre a produção antes de tentar novamente.
4. Consulte o histórico para conferir as devoluções ao saldo quando um pedido com baixa é cancelado ou volta para **Em produção**.

[ADR 0026](decisoes/0026-estoque-de-produtos-prontos.md)

## M9 · Financeiro

**RF-901/902 · Painel e margens.** Ative **Financeiro** em Configurações e abra o painel como Dono ou Gerente. Selecione as datas para consultar os pedidos pela entrega. Os indicadores exibem faturamento, pedidos, ticket médio, recebido e a receber. Entram os pedidos confirmados em diante, com pagamentos confirmados na data da consulta.

As tabelas exibem receita líquida de produtos, custo registrado e margem por pedido e por produto. O número do pedido abre seu detalhe. A margem desconta descontos e taxas estimadas de pagamento, além do custo. Consulte a regra completa no [ADR 0028](decisoes/0028-painel-financeiro-e-margens.md).

Lançamentos avulsos, rankings, segmentos de clientes e CSV seguem na [issue #45](https://github.com/Alorencatto/pratio/issues/45).

## M10 · Nutrição

**RF-1001–1005, RF-209 e RF-212 · Parcial e utilizável.** O módulo liga cada insumo a uma referência nutricional e calcula macros do produto e da porção, além de micronutrientes. A tabela nutricional aparece na vitrine ou etiqueta quando liberada, com fichas técnicas, etiquetas térmica/colorida, lote e ficha da semana. Alergênicos são derivados e revisáveis. Metas por cliente (RF-1003) e sugestões de combinação (RF-1004) seguem planejadas. A cobertura nutricional ampla e a licença comercial da base ainda limitam a publicação segura. [Issue #43](https://github.com/Alorencatto/pratio/issues/43)

## M11 · IA assistiva

**RF-108, RF-806 e RF-1101–1104 · Parcial.** A fundação usa OpenRouter para texto e visão, com fallback TokenRouter em `429`, guardrails, limite mensal e revisão humana. Estão disponíveis a importação assistida de insumos, a leitura de nota de compra e o OCR de rótulo. Sugestão de preço/alerta de margem (RF-1102), substituição de insumo (RF-1103) e resumo semanal (RF-1104) seguem planejados. Os cálculos oficiais de preço, custo e nutrição permanecem no domínio do Pratio. [Épico #49](https://github.com/Alorencatto/pratio/issues/49)

## M12 · Fiscal

**RF-1201–1202 · Planejado para Fase 3.** Emissão de NFC-e/NFS-e via provedor e acompanhamento do limite anual de faturamento do MEI. O recibo atual documenta o pedido e o pagamento. Consulte o [plano fiscal](produto-saas.md#513-m12--fiscal-fora-do-mvp) para o escopo previsto.

## Acesso e dados

A [matriz de papéis](produto-saas.md#84-papéis-e-permissões-por-tenant) descreve as permissões de Dono, Gerente, Cozinha, Atendente e Entregador. O backend aplica os controles de acesso. A navegação pode ocultar ações que o papel não pode executar. Durante o piloto, revise cada papel que pretenda liberar. O E2E dos convites validou o papel Cozinha.

- Os dados do painel são vinculados ao negócio da sessão. O link da vitrine identifica o negócio pelo endereço público. O link do pedido identifica apenas o pedido que o cliente pode acompanhar.
- Dinheiro é registrado em centavos. Preços, custos previstos e pagamentos confirmados têm propósitos diferentes.
- Se o ambiente de desenvolvimento acusar campo desconhecido após migração, verifique o estado das migrações, gere novamente o Prisma Client e reinicie o servidor. Veja [instruções do repositório](../README.md).

## Referência para suporte e integração

As rotas do painel usam sessão por cookie. As operações que gravam dados também verificam a origem da requisição. O negócio ativo vem da sessão. No uso público, o endereço da vitrine ou o token do pedido define o recurso acessível.

| Área | Rotas principais |
| --- | --- |
| Conta e negócio | `/api/auth/*`, `/api/v1/negocio`, `/api/v1/negocio/config-financeira`, `/api/v1/negocio/modulos` |
| Equipe | `/api/v1/equipe`, `/api/v1/equipe/convites`, `/api/v1/equipe/:id`, `/api/auth/convites/:token` |
| Insumos e ficha técnica | `/api/v1/insumos`, `/api/v1/insumos/precos`, `/api/v1/insumos/importacao`, `/api/v1/fornecedores`, `/api/v1/receitas`, `/api/v1/produtos`, `/api/v1/custos-indiretos` |
| Vitrine e cardápio | `/api/v1/cardapios`, `/api/public/:slug`, `/api/public/:slug/disponibilidade`, `/api/public/:slug/pedidos`, `/api/public/pedidos/:token` |
| Operação | `/api/v1/pedidos`, `/api/v1/producao`, `/api/v1/producao/necessidades`, `/api/v1/listas-compras`, `/api/v1/estoque/insumos`, `/api/v1/estoque/movimentacoes`, `/api/v1/compras`, `/api/v1/entregas`, `/api/v1/clientes` |

Veja métodos, contratos e regras de erro na [seção de API](produto-saas.md#11-api). Compare com os handlers da versão instalada para confirmar quais rotas estão ativas. No checkout, preserve a mesma chave de idempotência ao repetir a mesma solicitação. Uma operação rejeitada por validação deve ser corrigida antes de ser reenviada.

## Problemas comuns

| Sintoma | O que conferir |
| --- | --- |
| A vitrine não mostra o cardápio | Confira se foi publicado, se a data está dentro do período e se os itens estão ativos para a data escolhida. |
| O cliente não vê o QR de pagamento | Confira a versão instalada, chave Pix, nome e cidade do recebedor, o estado do pedido e o valor ainda em aberto. |
| O QR ainda cobra o sinal | Confira se o pagamento foi registrado e quanto foi confirmado. O QR muda para o saldo após quitar a etapa do sinal. |
| O CSV não permite confirmar | Confira os erros da prévia, valores de embalagem e IDs de atualização do próprio negócio. Gere uma nova prévia após corrigir o arquivo. |
| A lista de compras parece desatualizada | Confira período, inclusão de pendentes e data da versão. Gere nova versão após alterar os pedidos relevantes. |
| Um convidado não vê uma ação | Confira o papel e o negócio ativo da sessão. Consulte a matriz antes de trocar o papel. |

## Histórico de entregas e validações

Registro das validações das entregas que entraram no piloto. Para a situação atual de cada módulo, consulte a [documentação do sistema](documentacao-do-sistema.md).

| Ordem | Entrega | Verificação registrada e ponto de atenção |
| --- | --- | --- |
| 1 | [#63 · Pix estático](https://github.com/Alorencatto/pratio/pull/63) | Fluxo focado passou em desktop e mobile. A revisão registrou falhas em outros cenários no job E2E da CI. |
| 2 | [#66 · Sinal e saldo](https://github.com/Alorencatto/pratio/pull/66) | Dependente do #63. Fluxo com sinal e saldo passou em desktop e mobile. |
| 3 | [#65 · Equipe no piloto](https://github.com/Alorencatto/pratio/pull/65) | Teste com conta convidada como Cozinha passou em desktop e mobile. A gestão completa dos limites continua na #24. |
| 4 | [#64 · Insumos avançados](https://github.com/Alorencatto/pratio/pull/64) | Testes focados de domínio, isolamento e recálculo passaram. Validar com uma planilha de operação real no piloto. |
| 5 | Fase 1b · #22–#26 | Trial, Essencial a R$ 39,90, Asaas sandbox, webhook idempotente, limites e backoffice passaram na suíte local. Falta homologar com credencial sandbox e URL pública de webhook. |

Para preparar a publicação, confira as migrações do Pix estático (RF-311), sinal (RF-413), unidade do histórico (RF-106) e medidas caseiras (D12) no ambiente escolhido. Veja a [definição de pronto](produto-saas.md#226-definição-de-pronto-por-requisito) e a [rastreabilidade](rastreabilidade.md).
