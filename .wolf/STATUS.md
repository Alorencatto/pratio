# Session Status

**Updated:** 2026-12-26
**Focus:** correções do módulo MCP (#233).

## Done nesta sessão
- Revisão do MCP nativo e aplicação das correções da #233 neste workspace.
- Contrato `confirmarAoCriar`, `tools/list` por escopo, marca `via MCP`, `pratio_cardapio`, `pratio_comparativo`, `pratio_lista_gerar`, prompts e `/api/mcp` único.
- Cardápio publicado é buscado em todas as páginas de `listarCardapios`. A tela avisa para não conectar o protótipo n8n.
- ADR 0115 e D127. Testes unitários afetados, ESLint e typecheck passaram. Configurações → MCP conferida no navegador.

## Notes
- As mudanças estão sem commit, junto do trabalho local de mercados.
- O [PR #236](https://github.com/Alorencatto/pratio/pull/236) continua aberto e ainda não inclui o ADR nem a paginação do cardápio.
- Pedidos do seed local estavam vazios; a marca `via MCP` não apareceu na lista nesta sessão.
