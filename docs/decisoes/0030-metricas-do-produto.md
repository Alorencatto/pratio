# 0030 · Métricas de produto (#37, seção 17)

A instrumentação reutiliza os registros de auditoria já produzidos pelos serviços. Os metadados de analytics são o evento e o canal. O negócio e o instante UTC vêm do registro e dados de contato ficam fora da projeção de métricas. A estratégia mantém o caminho de gravação já usado pela operação e dispensa uma tabela nova.

O painel da plataforma calcula ativação em sete dias, mediana de minutos até a primeira publicação, retenção na quarta semana e produtos ativos com custo positivo. Ativação e retenção usam apenas janelas de observação completas. A contagem começa no aceite do convite para negócios do piloto e na criação para os demais.
