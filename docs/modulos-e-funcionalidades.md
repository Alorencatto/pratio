# Pratio — Módulos e funcionalidades

Documento de produto para análise e apresentação ao Product Manager. O foco é **o que o produto entrega, para quem, como funciona e o que ainda falta** — sem códigos de requisitos, detalhes de API ou implementação.

- **Produto:** Pratio, SaaS para produtores independentes de alimentos.
- **Data de referência:** 4 de dezembro de 2026.
- **Como ler os status:**
  - ✅ **Disponível:** fluxo completo para o usuário.
  - 🟡 **Disponível com lacunas:** funciona, mas falta uma parte relevante do escopo.
  - 🟠 **Parcial:** entrega uma fatia útil, mas o módulo ainda não cobre a promessa completa.
  - ⚪ **Planejado:** está no roadmap e ainda não existe para o usuário.

> Os nomes dos módulos seguem o plano do produto. Os antigos códigos M0–M12 aparecem apenas na tabela de referência, para facilitar a conversa com o time de engenharia.

---

## 1. Resumo executivo

O Pratio organiza o ciclo completo de uma cozinha que vende por encomenda ou por cardápio:

```text
Insumos → Receitas → Produtos → Cardápio/Vitrine → Pedidos
        → Produção → Lista de compras → Estoque → Financeiro
```

O produtor usa o Pratio para:

1. **Saber quanto custa e quanto deve cobrar** por cada produto, com margem real.
2. **Publicar uma vitrine própria** e receber pedidos sem depender de marketplace.
3. **Organizar a operação do dia**: pedidos, produção, compras e entregas.
4. **Controlar estoque e compras** sem planilhas paralelas.
5. **Atender exigências de nutrição e rotulagem**, quando o posicionamento for fit ou saudável.
6. **Reduzir trabalho manual** com importações assistidas por IA.

### Status geral

| Módulo | Referência | Status | Em uma frase |
| --- | :---: | :---: | --- |
| Conta, negócio, equipe e assinatura | M0 | 🟡 | Base da operação pronta; faltam acabamentos de onboarding, planos e exportação de dados. |
| Insumos e fornecedores | M1 | 🟡 | Cadastro e custo completos; base nutricional ampla e OCR ainda dependem de validação. |
| Receitas e produtos | M2 | 🟡 | Ficha técnica, custo, preço, nutrição e rótulos prontos; faltam variações e adicionais. |
| Cardápio e vitrine | M3 | ✅ | Publicação, checkout, capacidade, Pix estático e acompanhamento funcionando. |
| Pedidos | M4 | 🟡 | Operação completa; aviso de novo pedido aguarda homologação e WhatsApp automático está no roadmap. |
| Produção e compras | M5 | ✅ | Hoje, produção, explosão de insumos, lista versionada e ordem diária funcionando. |
| Entregas | M6 | 🟠 | Taxa fixa e agenda prontas; zonas, rotas e comprovantes ainda não. |
| Clientes | M7 | 🟡 | Cadastro, histórico e LGPD prontos; segmentação e perfil nutricional faltam. |
| Estoque e compras registradas | M8 | ✅ | Saldos, movimentos, compras, produção e produtos prontos funcionando. |
| Financeiro | M9 | 🟠 | Painel e margens prontos; lançamentos, rankings e CSV faltam. |
| Nutrição e rotulagem | M10 | 🟠 | Macros, micronutrientes, alergênicos, fichas e etiquetas utilizáveis; metas por cliente faltam. |
| IA assistiva | M11 | 🟠 | Importação de insumos, nota e rótulo prontas; sugestões e resumo semanal faltam. |
| Fiscal | M12 | ⚪ | Emissão fiscal e limite do MEI estão no roadmap de escala. |

### Leitura rápida para o PM

- **O núcleo operacional está pronto:** catálogo, vitrine, pedidos, produção, compras e estoque cobrem o dia a dia.
- **O diferencial competitivo está em custo + nutrição + operação no mesmo lugar.** A maioria das ferramentas cobre só uma dessas partes.
- **As lacunas mais visíveis para o piloto** são: onboarding completo, cobrança homologada, zonas/rotas de entrega, financeiro complementar e base nutricional com licença comercial.
- **A decisão de produto mais urgente** é o posicionamento comercial: vender o núcleo operacional, o pacote fit com nutrição ou os dois em planos diferentes.

---

## 2. Para quem é

### 2.1 Perfis de operação

| Perfil | Como vende | Dor principal | O que mais usa |
| --- | --- | --- | --- |
| **Marmitaria fit** | Cardápio semanal, assinatura ou encomenda | Controlar macros, custo e recorrência | Nutrição, cardápio, pedidos recorrentes, produção |
| **Marmitaria tradicional** | Cardápio do dia e encomendas | Organizar pedidos, produção e compras | Cardápio, pedidos, produção, lista de compras |
| **Doceria** | Encomendas sob medida | Precificar corretamente e não perder pedidos | Receitas, produtos, pedidos, clientes |
| **Operação pequena/outro** | WhatsApp e indicação | Sair da planilha e do caderno | Insumos, produtos, pedidos, financeiro |

### 2.2 Papéis de usuário

| Papel | O que pode fazer |
| --- | --- |
| **Dono** | Tudo: configurações, equipe, plano, catálogo, pedidos, produção, estoque, financeiro e clientes. |
| **Gerente** | Catálogo, pedidos, produção, estoque, financeiro e clientes; não mexe em configurações nem equipe. |
| **Cozinha** | Vê catálogo, opera produção e lista de compras e estoque, sem ver custos ou margens. |
| **Atendente** | Opera pedidos, clientes e entregas; não vê custos nem produção. |
| **Entregador** | Vê apenas as entregas do dia e atualiza a situação. |

> A permissão é aplicada no sistema, não só escondida na tela. O Dono pode convidar a equipe por link.

---

## 3. Jornada principal do produtor

```text
1. Cria a conta e configura o negócio
2. Cadastra insumos e fornecedores
3. Monta receitas e produtos
4. Define preço e margem
5. Publica o cardápio e compartilha a vitrine
6. Recebe pedidos da vitrine ou cadastra pedidos manuais
7. Acompanha o dia em "Hoje"
8. Planeja a produção e gera a lista de compras
9. Registra compras e controla o estoque
10. Entrega, recebe e acompanha o financeiro
```

Cada etapa existe hoje no produto, com diferentes níveis de acabamento. O roteiro de demonstração no fim deste documento percorre essa jornada.

---

## 4. Módulos em detalhe

### 4.1 Conta, negócio, equipe e assinatura

**Objetivo:** colocar o negócio no ar com identidade própria, equipe e plano.

**Quem usa:** Dono no primeiro acesso; depois, Dono e equipe.

#### Funcionalidades

**Conta e acesso**
- Cadastro self-service com nome, e-mail e senha.
- Verificação de e-mail, com reenvio.
- Login, logout e recuperação de senha.
- Troca de senha.
- Sessão com renovação automática.
- Seleção do negócio ativo quando o usuário participa de mais de um.

**Configuração inicial**
- Onboarding guiado com nome do negócio, endereço público e tipo de operação.
- Checklist de ativação na tela inicial: primeiro insumo, primeiro produto, primeiro cardápio e primeiro pedido.
- Tipos de operação: marmitas fit, marmitas tradicionais, doceria e outro.
- Módulos ativados por padrão conforme o tipo de operação, com ajuste manual depois.

**Identidade e configurações do negócio**
- Nome, endereço público (slug) e descrição.
- Logo e cor principal da marca.
- CPF ou CNPJ do produtor.
- E-mail, telefone e WhatsApp.
- Termos e políticas comerciais exibidos na vitrine.
- Fuso horário.
- Retirada e/ou entrega.
- Taxa de entrega padrão e pedido mínimo.
- Antecedência mínima e horário de corte.
- Chave Pix, nome e cidade do recebedor.
- Percentual padrão de sinal para encomendas.

**Módulos opcionais**
- Nutrição.
- Entregas.
- Assinaturas/recorrências.
- Estoque.
- Financeiro.

**Equipe**
- Convite por link, válido por sete dias e de uso único.
- Aceite por login ou cadastro com o e-mail convidado.
- Papéis: Dono, Gerente, Cozinha, Atendente e Entregador.
- Alteração de papel e remoção de membro.
- Proteção para não deixar o negócio sem Dono.
- Convites pendentes contam no limite do plano.

**Assinatura do Pratio**
- Teste gratuito de 14 dias com recursos Pro.
- Planos Grátis, Essencial e Pro.
- Contratação, troca e cancelamento.
- Consulta de uso: pedidos no mês, produtos ativos, membros e convites.
- Aviso ao chegar perto do limite e bloqueio ao atingir.
- Período de carência em caso de inadimplência.
- Pagamento via Asaas, com webhook de confirmação.

**Backoffice interno da plataforma**
- Lista de negócios com busca e filtros.
- Métricas de ativação, retenção, publicação e cobertura de custo.
- Convite de negócio para o piloto.
- Alteração de status do negócio.
- Registro e consulta de Pix manual.
- Suporte somente leitura, com motivo e encerramento auditados.
- Consulta e reprocessamento de webhooks.

#### O que já funciona bem
- O produtor consegue criar a conta, configurar a marca e começar a operar sem ajuda técnica.
- A separação por papéis já protege custos e configurações.
- O backoffice permite operar o piloto.

#### Lacunas e próximos passos
- Onboarding ainda não cobre todos os passos da promessa original.
- Cobertura de limites por plano precisa ser completada.
- Exportação ampla dos dados e exclusão de conta ainda não existem.
- Cobrança Asaas precisa de homologação com credenciais reais e URL pública de webhook.

#### Valor para o produtor
- Sensação de produto profissional desde o primeiro acesso.
- Marca própria, não uma página genérica de marketplace.
- Base pronta para crescer de uma pessoa para uma equipe.

---

### 4.2 Insumos e fornecedores

**Objetivo:** saber o custo real de cada ingrediente e embalagem.

**Quem usa:** Dono e Gerente no cadastro; Cozinha apenas consulta.

#### Funcionalidades

**Cadastro de insumo**
- Nome, tipo (ingrediente, embalagem ou outro) e categoria.
- Unidade base: grama, mililitro ou unidade.
- Quantidade e preço da embalagem comprada.
- Cálculo automático do custo por unidade base.
- Fator de correção (perda/limpeza).
- Fator de cocção.
- Fornecedor padrão.
- Situação ativa/inativa.
- Desativação com confirmação e preservação do histórico.

**Preço e histórico**
- Edição rápida de preço em lote, com até 200 itens.
- Diálogo de impacto antes de aplicar os novos preços.
- Histórico de preço com gráfico e tabela.
- Alerta quando o custo sobe mais de 10% entre períodos comparáveis.
- Lista de produtos que perderam margem com a alta.

**Importações**
- Importação por CSV com modelo para download, até 500 linhas.
- Prévia antes de confirmar.
- Ações por linha: criar, atualizar ou ignorar.
- Correção de linhas inválidas.
- Importação por foto de rótulo: cadastra o insumo pelo nome e preenche nutrientes via OCR.
- Importação assistida por IA a partir de texto ou planilha.

**Fornecedores**
- Cadastro, edição e desativação.
- Busca e lista paginada.
- Vínculo com o insumo e definição do fornecedor padrão.

**Medidas caseiras**
- Equivalência de xícara e colher para a unidade base do insumo.
- Uso direto no editor de receitas.

**Referência nutricional**
- Busca em base de alimentos.
- Vínculo do insumo a uma referência.
- Macros por 100 g/ml editáveis.
- Valores ausentes tratados como desconhecidos, não como zero.

#### O que já funciona bem
- O custo por grama/ml/unidade é calculado automaticamente.
- A atualização de preço em lote evita dezenas de edições manuais.
- O histórico mostra o impacto da inflação e dos fornecedores.
- A importação por CSV e por foto reduz o tempo de cadastro inicial.

#### Lacunas e próximos passos
- A base nutricional ampla ainda depende de licença e cobertura comercial.
- A importação por foto precisa de validação com rótulos reais.
- A experiência de conciliação de fornecedores pode evoluir para compras recorrentes.

#### Valor para o produtor
- Para de precificar “no achismo”.
- Enxerga quando um fornecedor ou ingrediente está encarecendo.
- Cadastra dezenas de insumos em minutos.

---

### 4.3 Receitas e produtos

**Objetivo:** transformar insumos em produtos com ficha técnica, custo e preço confiáveis.

**Quem usa:** Dono e Gerente; Cozinha consulta.

#### Funcionalidades

**Receitas**
- Cadastro em etapas: identificação, itens, nutrição, custo e preparo.
- Rendimento com quantidade e unidade.
- Percentual de perda.
- Tempo de preparo.
- Modo de preparo.
- Validade.
- Itens com insumo ou sub-receita.
- Quantidade bruta ou líquida.
- Sub-receitas em um nível, com bloqueio de ciclos.
- Duplicação de receita.
- Desativação com confirmação.
- Lista com paginação e filtros.

**Produtos**
- Nome, tipo, categoria, foto e descrição.
- Composição com insumos, embalagens e receitas.
- Um preparo pode alimentar vários produtos.
- Validação de unidade compatível com a origem.
- Duplicação de produto.
- Desativação com confirmação.
- Lista com paginação e filtros.

**Custo**
- Custo de ingredientes.
- Custo de embalagem.
- Custo de mão de obra por tempo de preparo.
- Rateio de custos indiretos pelo volume mensal estimado.
- Custo total por unidade.
- Recálculo em cascata quando um insumo muda.
- Aviso dos produtos afetados antes de aplicar a mudança.

**Preço e margem**
- Configuração de margem padrão.
- Taxa de Pix e de cartão.
- Imposto.
- Custo/hora de mão de obra.
- Volume mensal estimado.
- Regra de arredondamento de preço.
- Limite de desconto.
- Calculadora com preço sugerido.
- Simulação de preço.
- Margem real e lucro unitário do preço praticado.
- Alerta de margem negativa ou abaixo da meta.
- Aplicação explícita do preço sugerido, sem sobrescrever preço manual.

**Custos indiretos**
- Cadastro de despesas mensais: aluguel, energia, gás, mão de obra e outros.
- Rateio por unidade vendida.
- Recálculo do custo e do preço sugerido dos produtos ativos.

**Nutrição e rotulagem**
- Macros por porção e por 100 g/ml.
- Vitaminas e minerais.
- Status de cálculo: completo, incompleto ou desatualizado.
- Indicação dos insumos que faltam para completar o cálculo.
- Alergênicos derivados dos insumos, com revisão manual.
- Ficha técnica em PDF.
- Etiqueta térmica e etiqueta colorida de 80 mm.
- Etiquetas em lote por cardápio.
- Ficha da semana.
- Selos comerciais e nutricionais na vitrine.

#### O que já funciona bem
- O produtor vê custo, preço, margem e lucro no mesmo lugar.
- A cascata mostra o impacto real de um aumento de insumo.
- A ficha técnica e as etiquetas saem prontas para a cozinha e para o cliente.
- O módulo de receitas é o padrão de usabilidade do restante do painel.

#### Lacunas e próximos passos
- Variações de tamanho (P/M/G) e adicionais ainda não existem.
- O conteúdo nutricional depende de dados completos e de revisão humana/legal do rótulo.
- A experiência de revisão de alergênicos pode ser mais guiada.

#### Valor para o produtor
- Precifica com segurança e enxerga a margem real.
- Padroniza a produção com ficha técnica.
- Consegue vender com apelo nutricional e rótulo profissional.

---

### 4.4 Cardápio e vitrine

**Objetivo:** publicar o cardápio e vender sem construir uma loja.

**Quem usa:** Dono e Gerente montam; o cliente final usa a vitrine.

#### Funcionalidades

**Cardápios**
- Cardápio por dia, semana ou encomenda aberta.
- Período de validade.
- Itens com preço específico.
- Limite por item e por dia.
- Horário de corte.
- Mensagem para o cliente.
- Antecedência mínima.
- Publicação e despublicação.
- Cópia de cardápio anterior em um clique.
- Revisão de datas, produtos, preços e disponibilidade antes de publicar.

**Divulgação**
- Link público `/{slug}`.
- QR code do cardápio.
- Compartilhamento no WhatsApp.
- Marca do negócio aplicada à vitrine.

**Vitrine pública**
- Experiência mobile-first.
- Lista de produtos com foto, descrição e preço.
- Carrinho.
- Checkout sem login.
- Nome e telefone do cliente.
- Retirada ou entrega.
- Data do pedido.
- Endereço quando for entrega.
- Consentimento LGPD.
- Resumo de valores antes de confirmar.

**Regras de venda**
- Item esgotado.
- Limite diário.
- Limite por item.
- Horário de corte.
- Antecedência mínima.
- Pedido mínimo.
- Retirada e entrega configuradas pelo negócio.

**Pagamento**
- Pagamento manual no MVP.
- Chave Pix exibida.
- QR code Pix estático com o valor exato do pedido.
- Código “copia e cola”.
- Nome e cidade do recebedor.
- Sinal e saldo para encomendas.
- Cobrança do sinal primeiro e do saldo depois.
- Estorno recompõe o valor devido.

**Acompanhamento**
- Link com token para o cliente acompanhar o pedido.
- Status e dados do pedido.
- Link compartilhável pelo produtor.

#### O que já funciona bem
- O produtor tem uma vitrine própria, com a sua marca, em poucos minutos.
- A capacidade e o corte são validados no servidor, não só na tela.
- O Pix estático evita erro de valor digitado pelo cliente.
- O acompanhamento reduz o “onde está meu pedido?” no WhatsApp.

#### Lacunas e próximos passos
- Pix dinâmico com confirmação automática.
- Cupons de desconto.
- Domínio próprio por negócio.
- Checkout com mais meios de pagamento.

#### Valor para o produtor
- Não paga comissão de marketplace.
- Controla a capacidade sem planilha.
- Passa imagem profissional e reduz trabalho manual no atendimento.

---

### 4.5 Pedidos

**Objetivo:** centralizar todos os pedidos e acompanhar cada um do recebimento à entrega.

**Quem usa:** Dono, Gerente e Atendente; Cozinha e Entregador veem as etapas da operação.

#### Funcionalidades

**Entrada de pedidos**
- Pedido manual com cliente, produtos, quantidades, data e modalidade.
- Busca de cliente e produto por autocomplete.
- Repetição do último pedido com preço vigente.
- Duplicação de pedido.
- Pedidos da vitrine entram na mesma fila.
- Aviso por e-mail para Dono e Gerente quando chega pedido da vitrine.
- Contador de pedidos novos no painel.

**Visualização e busca**
- Lista com filtros de data, status, pagamento e cliente.
- Kanban por status.
- Período padrão de sete dias e limite de 100 cards.
- Abas no celular.
- Detalhe com itens, entrega, valores, eventos e ações permitidas.

**Status do pedido**
- Pendente.
- Confirmado.
- Em produção.
- Pronto.
- Saiu para entrega.
- Entregue.
- Cancelado.
- Timeline com quem alterou e quando.
- Retrocessos permitidos conforme estado, modalidade e papel.
- Cancelamento com motivo nos estados permitidos.
- Reversão de estoque quando o módulo está ativo.

**Pagamentos**
- Registro de pagamento.
- Pagamento parcial.
- Métodos: Pix, dinheiro, cartão, transferência e outro.
- Confirmação de pagamento.
- Estorno.
- Estado financeiro independente do estado operacional.

**Preço, desconto e margem**
- Preço e custo gravados no momento do pedido.
- Alterações posteriores no produto não reescrevem o histórico.
- Desconto por valor ou percentual.
- Motivo e auditoria do desconto.
- Limite de desconto configurável.

**Comunicação e documentos**
- Recibo em PDF.
- Mensagem pronta para WhatsApp por evento.
- Botão que abre o WhatsApp com o texto preparado.
- O envio depende da ação do operador.

**Recorrências**
- Assinatura de cliente com frequência semanal, quinzenal ou mensal.
- Escolha de cliente, produtos, quantidades, período e modalidade.
- Geração diária de pedidos pendentes com preço vigente.
- Pausar, retomar, pular a próxima data e encerrar.
- Histórico de gerações e avisos de indisponibilidade.
- Cobrança segue o fluxo normal do pedido.

**Sinal e saldo**
- Percentual padrão do negócio.
- Ajuste por cardápio de encomenda.
- Sinal congelado no pedido.
- Pagamentos abatem primeiro o sinal.
- Pix cobra a etapa em aberto.
- Estornos recompõem o valor devido.

#### O que já funciona bem
- Todos os canais caem na mesma fila.
- O status e a timeline dão previsibilidade para a equipe e para o cliente.
- O pagamento parcial e o estorno cobrem a realidade de encomendas.
- A recorrência cria receita previsível para marmitarias.

#### Lacunas e próximos passos
- O aviso de novo pedido precisa de homologação ponta a ponta.
- O envio automático de WhatsApp via API ainda não existe.
- A experiência de recorrências pode evoluir para autoatendimento do cliente.

#### Valor para o produtor
- Menos pedido perdido no WhatsApp.
- Clareza do que está pendente, pago e produzido.
- Previsibilidade de receita com recorrências.

---

### 4.6 Produção e compras

**Objetivo:** saber o que produzir e o que comprar em cada dia, sem desperdício.

**Quem usa:** Dono, Gerente e Cozinha.

#### Funcionalidades

**Tela Hoje**
- Pedidos do dia por status.
- O que precisa ser produzido.
- O que precisa ser comprado.
- Pedidos que exigem ação.
- Entregas e retiradas.
- Indicadores de pagamento: recebido, a receber e parcial.
- Visão adaptada por papel: Cozinha sem valores, Entregador só entregas, Atendente sem produção.

**Produção**
- Planejamento por data.
- Total por produto.
- Opção de incluir pedidos pendentes.
- Período de até 31 dias.
- Necessidade de insumos por período.
- Explosão de receitas e sub-receitas.
- Custo visível apenas para Dono e Gerente.

**Lista de compras**
- Geração por período.
- Critério de inclusão de pedidos pendentes.
- Consolidação de quantidades.
- Arredondamento para embalagens inteiras.
- Custo estimado para Dono e Gerente.
- Desconto do saldo de estoque quando o módulo está ativo.
- Versão com retrato do momento da geração.
- Marcação de item comprado.
- Geração de nova versão quando os pedidos mudam.
- Compartilhamento em texto, PDF e WhatsApp.
- Cozinha opera a lista sem ver custos.

**Ordem de produção**
- Uma ordem por dia.
- Ficha técnica congelada no momento da geração.
- Registro da quantidade produzida.
- Salvamento parcial para retomar depois.
- Conclusão com baixa atômica de insumos.
- Bloqueio quando falta saldo.
- Histórico de ordens concluídas.

#### O que já funciona bem
- O “Hoje” resolve a pergunta “o que eu faço agora?”.
- A lista de compras já nasce com embalagens inteiras e saldo descontado.
- A ordem de produção conecta planejamento e estoque.
- A visão por papel evita expor custos para a cozinha.

#### Lacunas e próximos passos
- Previsão de produção com base no histórico.
- Etiquetas por pedido.
- A lista agrupa por fornecedor a partir do retrato congelado (#199). Pedido de compra e filtro persistido por mercado seguem fora deste recorte.

#### Valor para o produtor
- Menos desperdício e menos falta de insumo.
- Compra mais rápida e organizada.
- Produção com ficha congelada, sem depender da memória.

---

### 4.7 Entregas

**Objetivo:** organizar as entregas do dia e cobrar a taxa correta.

**Quem usa:** Dono, Gerente, Atendente e Entregador.

#### Funcionalidades

- Retirada e/ou entrega configuradas pelo negócio.
- Taxa de entrega fixa.
- Taxa exibida antes da confirmação do pedido.
- Taxa gravada no pedido, sem mudar depois.
- Agenda de entregas por dia.
- Agrupamento por janela de horário e bairro.
- Endereço e situação da entrega.
- Status: aguardando, em rota, entregue e falhou.
- Ação de saída para entrega.
- Ação de conclusão.
- Visão do Entregador limitada às entregas elegíveis.

#### O que já funciona bem
- A agenda substitui a lista de WhatsApp.
- A taxa fica registrada no pedido.
- O Entregador vê só o que precisa.

#### Lacunas e próximos passos
- Zonas de entrega por bairro, com taxa, pedido mínimo e prazo.
- Atribuição de entregador.
- Rota simples por bairro e links de mapa.
- Comprovante de entrega com foto ou observação.

#### Valor para o produtor
- Menos erro de endereço e de taxa.
- Operação de entrega mais previsível.
- Base para escalar com entregadores.

---

### 4.8 Clientes

**Objetivo:** conhecer o cliente, o histórico e manter conformidade com a LGPD.

**Quem usa:** Dono, Gerente e Atendente.

#### Funcionalidades

- Cadastro com nome, telefone, e-mail, documento e observações.
- Telefone normalizado.
- Busca por nome ou telefone.
- Lista paginada.
- Múltiplos endereços por cliente.
- Endereço padrão.
- Histórico de pedidos.
- Total gasto, excluindo cancelados.
- Consentimento LGPD com versão e auditoria.
- Opt-in de marketing separado e revogável.
- Tratamento de cliente legado.
- Anonimização auditada.
- Preservação dos valores financeiros após anonimização.
- Associação automática por telefone no checkout, sem expor o cadastro existente.
- O checkout nunca sobrescreve o cadastro do cliente.

#### O que já funciona bem
- O produtor vê quem compra, quanto e com que frequência.
- A LGPD está tratada no fluxo, não como documento à parte.
- A anonimização preserva o histórico financeiro.

#### Lacunas e próximos passos
- Segmentação: recorrentes, inativos e maiores compradores.
- Perfil nutricional do cliente.
- Reativação em lote por WhatsApp.
- Programa de fidelidade.

#### Valor para o produtor
- Aumenta recompra com histórico e relacionamento.
- Reduz risco jurídico com consentimento e anonimização.
- Base para ações de marketing.

---

### 4.9 Estoque e compras registradas

**Objetivo:** controlar o que entra, sai e sobra, com custo confiável.

**Quem usa:** Dono, Gerente e Cozinha.

#### Funcionalidades

**Ativação**
- Módulo de estoque ligado pelo Dono.
- Navegação e permissões ajustadas quando ativo.

**Estoque de insumos**
- Saldo por insumo.
- Estoque mínimo.
- Alerta de reposição.
- Busca e filtro.
- Lista de saldos com paginação.
- Histórico de movimentações.

**Movimentações**
- Entrada.
- Saída.
- Ajuste.
- Perda.
- Produção.
- Saldo anterior e saldo atual.
- Motivo obrigatório.
- Bloqueio de saldo negativo.
- Confirmação para perdas, saídas e ajustes.

**Compras registradas**
- Data, fornecedor e observações.
- Até 50 itens por compra.
- Quantidade total em g, ml ou unidade.
- Valor total por linha.
- Total da compra.
- Entrada em estoque na confirmação.
- Atualização opcional do custo do insumo.
- Preservação do tamanho da embalagem.
- Proteção contra reenvio.

**Produção e produtos prontos**
- Baixa automática de insumos ao concluir a produção.
- Estoque de produtos prontos.
- Saldo, mínimo e histórico.
- Entrada pela produção.
- Baixa ao marcar pedido como pronto.
- Devolução ao cancelar ou voltar para produção.

**Importação de nota**
- Foto da nota de compra.
- Leitura dos itens por IA.
- Revisão humana antes de registrar.
- Cadastro opcional de insumo novo.

#### O que já funciona bem
- O estoque deixa de ser uma planilha paralela.
- A compra atualiza custo e saldo no mesmo lançamento.
- A produção baixa insumos de forma atômica.
- O produto pronto tem o mesmo controle do insumo.

#### Lacunas e próximos passos
- A importação de nota depende de chave de visão e de validação com notas reais.
- Inventário cíclico e contagem programada.
- Integração com fornecedores e pedidos de compra.

#### Valor para o produtor
- Sabe o que tem, o que falta e quanto custou.
- Evita compra duplicada e perda por validade.
- Fecha o ciclo entre compra, produção e venda.

---

### 4.10 Financeiro

**Objetivo:** entender faturamento, recebimentos e margem sem esperar o contador.

**Quem usa:** Dono e Gerente.

#### Funcionalidades

- Painel por período, com base na data de entrega.
- Faturamento.
- Número de pedidos.
- Ticket médio.
- Valor recebido.
- Valor a receber.
- Receita líquida de produtos.
- Custo registrado.
- Margem por pedido.
- Margem por produto.
- Uso do custo gravado no pedido.
- Desconto e taxas estimadas de pagamento considerados na margem.
- Acesso ao detalhe do pedido a partir do painel.

#### O que já funciona bem
- O produtor vê os produtos que dão lucro e os que dão prejuízo.
- O painel usa o custo do momento da venda, não o custo atual.
- A leitura é simples o suficiente para o dia a dia.

#### Lacunas e próximos passos
- Lançamentos avulsos de receita e despesa.
- Ranking de produtos e clientes.
- Exportação CSV.
- Conciliação com extratos e maquininha.
- DRE simplificada.

#### Valor para o produtor
- Decide preço e mix com base em margem, não em sensação.
- Entende quanto entra e quanto ainda vai entrar.
- Base para conversa com contador.

---

### 4.11 Nutrição e rotulagem

**Objetivo:** calcular nutrição, controlar alergênicos e emitir rótulos com segurança.

**Quem usa:** Dono e Gerente; Cozinha consulta.

#### Funcionalidades

- Base de referência nutricional.
- Vínculo do insumo a um alimento de referência.
- Macros por 100 g/ml.
- Calorias, proteínas, carboidratos, gorduras, fibras e sódio.
- Vitaminas e minerais.
- Cálculo por porção.
- Cálculo por 100 g/ml do produto pronto.
- Status de completude do cálculo.
- Indicação dos insumos que faltam.
- Recálculo em cascata quando um insumo muda.
- Alergênicos derivados dos insumos.
- Revisão manual de alergênicos.
- Tabela nutricional na etiqueta.
- Tabela nutricional na vitrine, opcional por produto.
- Ficha técnica em PDF.
- Etiqueta térmica.
- Etiqueta colorida de 80 mm.
- Etiquetas em lote por cardápio.
- Ficha da semana.
- Selos comerciais e nutricionais.
- Aviso de que o cálculo é estimado e o produtor é responsável pelo rótulo.

#### O que já funciona bem
- O cálculo usa a ficha técnica real, não uma tabela digitada à parte.
- A etiqueta sai com marca, ingredientes e alergênicos.
- O produtor consegue se posicionar no segmento fit com mais credibilidade.

#### Lacunas e próximos passos
- Metas por cliente.
- Sugestão de combinação de refeições para fechar macros.
- Cobertura nutricional ampla e licença comercial da base.
- Revisão legal do modelo de rótulo.
- Mais formatos de etiqueta.

#### Valor para o produtor
- Reduz risco de erro no rótulo.
- Aumenta percepção de valor no segmento saudável.
- Economiza tempo na montagem da tabela nutricional.

---

### 4.12 IA assistiva

**Objetivo:** reduzir digitação e acelerar o cadastro, sempre com revisão humana.

**Quem usa:** Dono e Gerente.

#### Funcionalidades

- Integração com provedor de IA para texto e visão.
- Fallback automático em caso de limite do provedor.
- Limite mensal de uso por negócio.
- Registro de uso.
- Guardrails para não deixar a IA inventar preço ou custo.
- Importação assistida de insumos.
- Leitura de nota de compra por foto.
- OCR de rótulo nutricional.
- Prévia e revisão antes de gravar.
- Cálculos oficiais permanecem no domínio do produto.

#### O que já funciona bem
- O cadastro inicial fica muito mais rápido.
- A IA propõe, o produtor confirma.
- O produto não depende da IA para funcionar.

#### Lacunas e próximos passos
- Sugestão de preço e alerta de margem em linguagem simples.
- Sugestão de substituição de insumo mais barato.
- Resumo semanal do negócio.
- Rascunho assistido de ficha técnica.

#### Valor para o produtor
- Menos tempo digitando.
- Menos erro de cadastro.
- Sensação de produto moderno e assistido.

---

### 4.13 Fiscal

**Objetivo:** apoiar a formalização e a emissão fiscal no futuro.

**Status:** planejado para a fase de escala.

#### Funcionalidades previstas
- Emissão de NFC-e/NFS-e via provedor.
- Acompanhamento do limite anual de faturamento do MEI.
- Integração com dados do pedido.

#### Valor para o produtor
- Menos retrabalho com o contador.
- Mais segurança para crescer formalmente.

> O recibo atual documenta o pedido e o pagamento, mas não substitui documento fiscal.

---

## 5. Funcionalidades transversais

Essas capacidades aparecem em vários módulos e são importantes para a percepção de produto:

| Capacidade | O que entrega |
| --- | --- |
| **Multiempresa** | Cada negócio vê apenas os seus dados; a vitrine identifica o negócio pelo endereço público. |
| **Papéis e permissões** | Dono, Gerente, Cozinha, Atendente e Entregador com acessos diferentes. |
| **Auditoria** | Registro de ações sensíveis: desconto, cancelamento, preço, pagamento, convite e suporte. |
| **LGPD** | Consentimento versionado, opt-in separado, anonimização e páginas de termos/privacidade. |
| **Notificações** | E-mail de confirmação e novo pedido; mensagens de WhatsApp assistidas. |
| **Importações** | CSV de insumos, foto de rótulo, foto de nota e importação assistida por IA. |
| **Documentos** | Recibo, ficha técnica, etiquetas, ficha da semana e lista de compras em PDF. |
| **Rotinas automáticas** | Expiração de trial, inadimplência e geração de pedidos recorrentes. |
| **Assinatura do SaaS** | Trial, planos, limites, cobrança, inadimplência e cancelamento. |
| **Backoffice interno** | Operação do piloto, métricas, suporte e webhooks. |
| **Saúde e observabilidade** | Monitoramento de erros, logs e verificação de saúde da aplicação. |
| **Dados de demonstração** | Ambientes prontos para apresentação e testes. |

---

## 6. Status consolidado e roadmap

### 6.1 O que está pronto para demonstrar hoje

- Cadastro, configuração do negócio e marca.
- Cadastro de insumos, fornecedores e preços.
- Receitas, produtos, custo e preço.
- Cardápio, vitrine, checkout e acompanhamento.
- Pedidos manuais e da vitrine.
- Pagamento, desconto, recibo e WhatsApp assistido.
- Hoje, produção e lista de compras.
- Estoque, compras e ordem de produção.
- Financeiro por período.
- Nutrição, ficha técnica e etiquetas.
- Importação por CSV, foto de rótulo e nota.

### 6.2 O que está parcial

| Tema | O que falta |
| --- | --- |
| Onboarding | Completar todos os passos da configuração inicial. |
| Planos | Fechar cobertura de limites e homologar cobrança. |
| Entregas | Zonas, atribuição, rota e comprovante. |
| Financeiro | Lançamentos, rankings, CSV e conciliação. |
| Nutrição | Metas por cliente, sugestões e base com licença comercial. |
| IA | Sugestões de preço, substituição e resumo semanal. |
| Clientes | Segmentação, perfil nutricional e reativação. |

### 6.3 Roadmap em linguagem de produto

**Agora — fechar o piloto**
- Onboarding completo.
- Cobrança homologada.
- Aviso de novo pedido validado.
- Exportação e exclusão de dados.
- Zonas de entrega.
- Financeiro complementar.
- Base nutricional com licença definida.

**Próximo — crescer com previsibilidade**
- Pix dinâmico.
- Cupons.
- Domínio próprio.
- WhatsApp automático.
- Rotas e comprovantes de entrega.
- Segmentação de clientes.
- Metas nutricionais por cliente.
- Sugestões com IA.

**Depois — escala**
- Fiscal.
- Variações e adicionais.
- Marketplaces e delivery.
- App instalável com notificações.
- Previsão de demanda.

### 6.4 Decisões que o PM precisa tomar

1. **Posicionamento comercial:** vender o núcleo operacional, o pacote fit com nutrição ou os dois em planos diferentes?
2. **Base nutricional:** qual fonte usar, com qual licença e qual nível de cobertura?
3. **Escopo fiscal:** entra na fase 2 ou fica para a fase 3?
4. **Prioridade do piloto:** fechar lacunas de operação ou avançar em diferenciais de nutrição/IA?
5. **Modelo de cobrança:** manter Essencial e Pro, ou simplificar em um plano único?
6. **Entrega:** terceirizar, integrar ou manter a agenda simples?

---

## 7. Roteiro de demonstração para o PM

Uma apresentação de 15 a 20 minutos pode seguir este roteiro:

| Tempo | O que mostrar | Mensagem |
| --- | --- | --- |
| 2 min | Criar conta, configurar negócio, marca e módulos | “O produtor está no ar em minutos, com a sua marca.” |
| 2 min | Cadastrar insumo, preço e fornecedor | “O custo real entra uma vez e alimenta tudo.” |
| 3 min | Montar receita, produto e preço | “A margem é calculada, não adivinhada.” |
| 2 min | Publicar cardápio e abrir a vitrine | “O produtor vende sem marketplace e sem construir loja.” |
| 2 min | Fazer um pedido e acompanhar o status | “Todos os canais caem na mesma fila.” |
| 2 min | Abrir Hoje, produção e lista de compras | “O sistema diz o que produzir e comprar.” |
| 2 min | Registrar compra e conferir estoque | “Compra, produção e venda conversam entre si.” |
| 2 min | Abrir financeiro e margem | “O produtor vê o lucro, não só o faturamento.” |
| 2 min | Mostrar ficha técnica, etiqueta e nutrição | “O produto consegue se posicionar no segmento fit.” |
| 1 min | Mostrar importação por foto e IA | “O cadastro fica mais rápido e menos manual.” |

### Perguntas que a demo deve responder

- O produtor consegue operar sem planilha?
- O produto resolve o dia a dia ou só uma parte?
- A proposta de valor é clara em cada tela?
- O que falta para o piloto virar caso de sucesso?
- Qual módulo gera mais retenção: vitrine, operação ou nutrição?

---

## 8. Glossário

| Termo | Significado |
| --- | --- |
| **Insumo** | Ingrediente, embalagem ou item usado na produção. |
| **Receita** | Preparo com itens, rendimento, perda e modo de preparo. |
| **Sub-receita** | Receita usada como item de outra receita. |
| **Produto** | Item vendável, composto por insumos, embalagens e receitas. |
| **Ficha técnica** | Documento com composição, custo, preparo e nutrição. |
| **Cardápio** | Conjunto de produtos publicado para um período. |
| **Vitrine** | Página pública do negócio, acessada pelo link. |
| **Pedido** | Compra de um cliente, manual ou pela vitrine. |
| **Sinal** | Percentual pago antecipadamente em encomendas. |
| **Saldo** | Valor restante após o sinal. |
| **Recorrência** | Pedido gerado automaticamente para um cliente. |
| **Produção** | Planejamento e execução do que será feito no dia. |
| **Lista de compras** | Necessidade de insumos calculada a partir dos pedidos. |
| **Estoque** | Saldo disponível de insumos e produtos prontos. |
| **Ordem de produção** | Registro diário do que foi produzido e baixado do estoque. |
| **Alergênico** | Substância que pode causar reação alérgica. |
| **Rótulo** | Etiqueta com ingredientes, alergênicos e tabela nutricional. |
| **Margem real** | Lucro após custo, taxas e impostos. |
| **Ticket médio** | Valor médio por pedido. |
| **LGPD** | Lei Geral de Proteção de Dados. |

---

## 9. Referências

- [Plano do produto](produto-saas.md) — requisitos, fases e regras.
- [Manual operacional](manual-de-modulos.md) — passo a passo de uso.
- [Documentação técnica](documentacao-do-sistema.md) — arquitetura, APIs e modelo de dados.
- [Rastreabilidade](rastreabilidade.md) — ligação entre requisitos, código e testes.
