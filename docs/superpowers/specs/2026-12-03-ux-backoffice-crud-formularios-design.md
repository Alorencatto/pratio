# UX transversal do backoffice: listas CRUD e formulários internos

**Data:** 2026-12-03  
**Status:** proposta para aprovação  
**RFs relacionados:** RF-101–RF-110, RF-201–RF-214, RF-301–RF-305, RF-307, RF-310, RF-401–RF-413, RF-501–RF-508, RF-601–RF-603, RF-701–RF-703, RF-801–RF-805, RF-901–RF-902, RF-010

## Intenção

Tornar o backoffice do Pratio previsível para quem trabalha repetidamente com seus dados: encontrar registros rapidamente, filtrar o que importa e preencher formulários sem percorrer páginas longas. A motivação é reduzir o esforço operacional e fazer com que insumos, receitas, produtos e os módulos de operação compartilhem os mesmos conceitos de navegação.

O trabalho parte do estado atual: alguns serviços já usam paginação por cursor, mas as telas aplicam esse recurso de forma desigual; produtos e receitas descartam o cursor depois da primeira busca, enquanto insumos e clientes exibem “Carregar mais”. O formulário de insumos ainda é vertical, e a edição distribui nutrição, ajustes, fornecedores e histórico fora do formulário principal. Produtos e receitas já têm o padrão `PainelDeFormulario` do ADR 0038, que será a referência visual e de interação.

## Objetivos

- Padronizar todas as tabelas/listas de CRUD do backoffice com paginação e filtros condizentes com os dados exibidos.
- Manter filtros no servidor, com isolamento por tenant e permissões preservados.
- Estabelecer um padrão de lista: busca, filtros de domínio, estado ativo/inativo quando aplicável, estado vazio contextual, erro recuperável e paginação consistente.
- Reorganizar formulários internos em abas por contexto quando isso reduzir rolagem e separar tarefas distintas.
- Alinhar o formulário de insumos ao padrão de receitas/produtos, incluindo suas áreas complementares de edição.
- Preservar regras de negócio, cálculos, APIs e modelos existentes, alterando a composição da interface apenas quando necessário para a nova navegação.
- Verificar as telas em desktop e celular com Astryx, sem introduzir uma segunda biblioteca visual.

## Fora do escopo

- Vitrine pública, checkout, acompanhamento público e qualquer fluxo visual específico de pagamento/Pix.
- Integração de gateway, confirmação automática, novas regras de cobrança ou alteração de valores.
- Novos campos, novos RFs, mudanças de modelo Prisma ou alteração das regras de custo, preço, estoque e estados de pedido, salvo se uma mudança técnica de paginação exigir um ajuste compatível e documentado.
- Redesenho de marca, troca do Astryx ou criação de uma nova linguagem visual.
- Antecipação de funcionalidades F2/F3 não existentes.

O recorte cobre todo o sistema interno, incluindo telas do produtor/tenant, backoffice da plataforma, financeiro, equipe, histórico de preços, estoque, compras, entregas, produção e cardápios de gestão. A vitrine pública, checkout, acompanhamento público e fluxos visuais de pagamento continuam fora do escopo.

## Anti-objetivos

- Não transformar toda tela em uma sequência obrigatória de etapas que esconda o contexto ou impeça revisão rápida.
- Não usar abas para dividir campos que precisam ser vistos simultaneamente para tomar uma decisão.
- Não substituir paginação por carregamento infinito sem um marco claro de posição.
- Não corrigir inconsistências de forma isolada em cada página, criando novos padrões concorrentes.
- Não levar campos de custo a papéis que hoje não podem vê-los.

## Abordagens consideradas

### A. Padrão transversal reutilizável — escolhida

Definir uma composição comum para listas CRUD e outra para formulários com abas, então migrar as telas internas por ondas. As telas continuam responsáveis por declarar seus filtros e colunas, mas compartilham comportamento, estados e linguagem.

**Trade-off:** exige investimento inicial em componentes e contratos, mas reduz duplicação e torna a experiência coerente para todos os módulos.

### B. Entrega por módulo, sem abstração transversal inicial

Começar por insumos, receitas e produtos e repetir o trabalho nos demais módulos apenas depois da validação do catálogo.

**Trade-off:** valida o fluxo principal mais cedo, mas mantém diferenças de paginação e filtros entre módulos por mais tempo e aumenta o risco de abstrações incompatíveis quando o segundo grupo for migrado.

### C. Ajustes isolados em cada tela

Aplicar paginação, filtros e abas diretamente em cada componente existente.

**Trade-off:** menor esforço imediato, porém preserva divergências de interação, aumenta manutenção e contraria a intenção de um padrão transversal.

A abordagem A foi escolhida por decisão do dono do produto.

## Desenho proposto

### Listas CRUD

Cada tela de listagem terá:

1. Cabeçalho com título e ação primária, respeitando permissão.
2. Faixa de filtros específica do domínio, com labels visíveis e busca quando houver um identificador textual relevante.
3. Tabela no desktop e composição equivalente de lista/cartão no celular, sem perder os mesmos filtros ou ações.
4. Estado de primeiro uso separado de lista vazia por filtro.
5. Erro recuperável e indicação de atualização sem apagar o contexto dos filtros.
6. Paginação consistente, com tamanho fixo inicialmente definido pelo builder a partir dos limites atuais e controles “Anterior”/“Próxima”. A API continuará usando keyset/cursor quando já usar esse mecanismo; o componente manterá o histórico de cursores necessário para voltar sem trocar para paginação por offset.

Os filtros serão definidos pelo significado dos dados, não por uma lista universal. Exemplos: situação e categoria em insumos, situação e composição relevante em receitas/produtos, status/data/pagamento/cliente em pedidos, período/estado em entregas e estoque, e filtros administrativos em equipe e backoffice. Filtros que não existirem no serviço/API serão adicionados com teste de isolamento e autorização, sem fazer filtragem apenas no navegador para dados potencialmente grandes.

O padrão será aplicado às telas internas com tabelas ou listas pagináveis: insumos, receitas, produtos, clientes, pedidos, cardápios de gestão, equipe, estoque, compras registradas, histórico de preços, entregas, financeiro e tabelas do backoffice da plataforma, conforme o dado real de cada tela. Tabelas que são apenas um detalhe de um registro (por exemplo, itens de uma receita aberta) não ganharão paginação artificial; nelas será aplicada organização local adequada.

### Formulários

Os formulários serão organizados por tarefa, usando `TabList` do Astryx sempre que a divisão deixar a tela mais limpa e fácil de entender. A proposta de composição é:

- **Principal/Identificação:** nome, tipo, categoria, unidade e estado.
- **Composição/Itens:** insumos, receitas, embalagens, quantidades e demais linhas de trabalho.
- **Custo e preço:** apenas quando o domínio já oferece esses dados e o papel pode vê-los; o resumo deve continuar acessível durante a edição.
- **Operação/Preparo:** rendimento, perdas, tempo, validade e modo de preparo.
- **Informações adicionais:** descrição, nutrição, alergênicos, ajustes e outros dados complementares existentes.

As abas exatas serão definidas por formulário. Formulários curtos não receberão abas apenas por uniformidade, e nenhuma informação essencial será escondida só para cumprir um padrão. A prioridade é uma tela limpa, com hierarquia clara e pouca rolagem; o painel denso do ADR 0038 será reaproveitado apenas onde melhorar a compreensão, não como obrigação visual. Campos que são necessários para salvar continuarão com validação global no envio, resumo de erros no topo e mensagens nos campos. A aba que contém erro será identificada e aberta/focada de modo acessível, preservando os valores digitados.

O formulário de insumos será migrado para o mesmo esqueleto visual de receitas/produtos. A edição consolidará, de forma navegável, o cadastro principal, embalagem/preço, perdas/preparo, nutrição quando o módulo estiver ativo e ajustes de medidas/fornecedor. O histórico de preço continua sendo somente leitura, dentro da área de detalhes do insumo, e não vira um editor.

Cada formulário terá um único comando explícito de salvar. O estado editável de todas as abas será mantido pela mesma tela e enviado em uma operação de domínio; quando os endpoints atuais estiverem separados, será criado um serviço orquestrador/endpoint compatível que valide tudo e persista as alterações em transação atômica. Não haverá sucesso parcial: erros serão devolvidos por campo ou seção, os valores serão preservados e o usuário poderá corrigir sem perder o restante. Seções somente de leitura não participam do salvamento.

No desktop, o resumo de custo/preço pode permanecer visível conforme o ADR 0038. No celular, o conteúdo seguirá o fluxo normal, sem rodapé fixo cobrindo campos. A navegação por abas reduzirá rolagem, mas não esconderá mensagens de erro, ações de salvar ou o estado atual do formulário.

### Ordem de migração

1. Contratos e componentes compartilhados de lista, filtros e paginação; testes de comportamento e acessibilidade.
2. Catálogo: insumos, receitas e produtos; insumos recebem a primeira migração de formulário.
3. Operação: pedidos, clientes, cardápios de gestão, entregas, produção, estoque e compras.
4. Administração e análise: equipe, configurações, financeiro e backoffice da plataforma.
5. Revisão transversal em desktop e celular, atualização de rastreabilidade e documentação de decisões.

Essa ordem é de execução, não muda o escopo escolhido. A cada onda, a tela continua funcional e testada; não haverá uma troca final que deixe todos os módulos simultaneamente sem o padrão antigo.

## Restrições e critérios

- Fonte de verdade: `docs/produto-saas.md`; cada alteração deve citar os RFs correspondentes.
- Toda leitura e escrita de negócio continua usando `prismaDoTenant(tenantId)`, com `tenantId` obtido da sessão.
- UI exclusivamente com Astryx; componentes e props devem ser conferidos na CLI antes do uso.
- Português do Brasil na interface e nas mensagens.
- Componentes devem permanecer pequenos e páginas finas.
- Paginação, filtros, permissões, estados vazios e isolamento entre tenants terão testes de integração quando houver API/serviço envolvido.
- A experiência será verificada em viewport desktop e mobile, incluindo foco, teclado, leitura de abas e ausência de sobreposição.
- `docs/rastreabilidade.md` será atualizado por RF e `docs/decisoes/` receberá ADR se surgir uma decisão que altere o contrato existente.

## Decisões confirmadas pelo dono do produto

- O escopo inclui todo o sistema interno; ficam fora apenas vitrine pública, checkout, acompanhamento público e pagamento.
- A prioridade visual é uma experiência limpa e fácil de usar. Abas são o padrão quando reduzem a rolagem e melhoram a compreensão; o painel denso do ADR 0038 não é obrigatório quando produzir clutter.
- Cada formulário terá um único salvamento para todas as abas editáveis, com persistência atômica.

## Questões deixadas ao construtor

- Escolher nomes e localização dos componentes compartilhados.
- Escolher o tamanho inicial da página, mantendo limites seguros e coerência com os serviços atuais.
- Definir quais filtros são úteis em cada domínio a partir dos campos já disponíveis e das regras da seção 10.
- Definir a composição exata das abas por formulário, respeitando os agrupamentos acima.
- Selecionar os componentes Astryx adequados e seus exemplos de template.
- Detalhar testes unitários, de integração e E2E proporcionais a cada onda.

## Aprovação solicitada

Este é um projeto transversal de tamanho grande. A implementação só deve começar depois da aprovação deste desenho; a etapa seguinte será criar o plano de execução.
