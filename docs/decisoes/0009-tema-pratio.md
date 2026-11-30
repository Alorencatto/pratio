# ADR 0009 — Tema visual do Pratio

O Astryx continua como base da interface. O tema Pratio estende o Neutral com verde para ações, cinzas com matiz verde para superfícies, cantos arredondados e contornos em cartões. A configuração vale para os modos claro e escuro e o tema compilado é aplicado na renderização inicial.

As fontes do tema estão em `themes/pratio`. Para ajustar a paleta ou os cantos, use `pnpm astryx experimental theme editor set pratio` com o parâmetro e o valor desejados. O editor atualiza a versão usada pelo site em `src/themes/pratio`. Rode `pnpm astryx experimental theme editor show pratio --png` para inspecionar os componentes.

A atualização inclui a moldura de autenticação (RF-001 e RF-002) e a apresentação do estado inicial da tela Hoje (RF-501, acompanhamento das atividades do dia).
