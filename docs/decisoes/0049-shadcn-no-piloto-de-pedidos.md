# ADR 0049 — shadcn/ui no piloto de pedidos (RF-402)

- **Status:** substituída pelo [ADR 0053](0053-pedidos-no-padrao-do-painel.md)
- **Data:** 2026-12-03

A direção do piloto passa a ser shadcn/ui, conforme solicitado pelo dono do produto. A decisão substitui a proposta de Jota no ADR 0048.

O conteúdo de `/pedidos` pode usar componentes do [registro oficial shadcn/ui](https://ui.shadcn.com/docs/installation/next) em `components/pedidos/ui`. A integração usa o Tailwind e as cores do tema do Pratio. Astryx permanece como padrão do produto, incluindo a navegação compartilhada e as demais rotas.
