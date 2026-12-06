# 0022 — Fornecedores, custos indiretos e medidas caseiras

- RF-109: Dono e Gerente cadastram fornecedores e escolhem o fornecedor padrão no detalhe do insumo. O vínculo exige fornecedor ativo do mesmo negócio.
- RF-207: Dono/Gerente mantêm os custos mensais em **Financeiro → Custos indiretos**, com categorias e histórico de valores por vigência mensal ([ADR 0075](0075-custos-indiretos-e-fechamento.md)). Somente custos ativos com valor vigente no mês entram no rateio por unidade, usando o volume mensal estimado. Alterações recalculam os produtos ativos, incluindo o preço sugerido, e preservam o preço praticado.
- D12: uma xícara e uma colher têm equivalências configuráveis por insumo em g, ml ou un. O editor de receita converte a quantidade para a unidade base com três casas decimais ao adicionar o item. A receita guarda o valor convertido. Alterar a unidade base do insumo limpa as equivalências.

O recorte D12 tem duas medidas fixas. As equivalências ficam no registro do insumo para manter a leitura e a atualização juntas. Uma tabela separada faz sentido quando o produto passar a aceitar medidas personalizadas.
