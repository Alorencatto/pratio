# 0110 — Configuração e pesquisa de preços no painel de compras

- **Status:** aceita
- **Data:** 2026-12-21
- **Referência:** solicitação direta, desdobramento de #224/#225

## Decisão

Dono e Gerente podem salvar, por cozinha, os mercados ativos, o CEP, os alimentos padrão e a opção de IA. A pesquisa usa os alimentos informados na submissão ou, se o formulário estiver em branco, a lista salva. Para cozinhas sem configuração, os três mercados de Salto vêm ativos, com o CEP de referência do Tenda e IA desativada.

O painel consulta as vitrines dos mercados selecionados e apresenta as ofertas e a sugestão de menor preço por tipo e unidade. A integração pública do Tenda verifica a cobertura de loja pelo CEP. As páginas com preços disponíveis são públicas e a consulta de loja não confirma que o preço exibido vale para aquele CEP. As outras integrações usam suas vitrines públicas. A IA gratuita pode auxiliar a extração e filtrar ofertas. Se a filtragem por IA estiver indisponível, o painel usa as regras por nome e tipo.

Os resultados são devolvidos à tela ao término da pesquisa. A pesquisa não grava no catálogo global, no histórico de preços nem nos custos da cozinha. O cron continua responsável pela atualização do catálogo compartilhado.

## Consequências

A cobertura depende das páginas públicas, dos limites da busca e das integrações disponíveis. Cada mercado devolve suas próprias contagens e avisos. A configuração é persistida. O relatório fica na página durante a sessão de pesquisa.
