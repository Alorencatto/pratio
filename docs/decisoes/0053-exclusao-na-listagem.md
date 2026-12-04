# ADR 0053 — Exclusão com confirmação na listagem

- Status: aceita
- Data: 2026-12-04
- Complementa: [ADR 0050](0050-receitas-como-padrao-do-backoffice.md)

## Contexto

A listagem inicial é o ponto de entrada para localizar e gerenciar cadastros do backoffice. A exclusão também precisa estar acessível por item nessa tela.

## Decisão

Quando o domínio permitir remoção, a listagem inicial oferece uma ação de excluir ou desativar por item, no desktop e no mobile, respeitando as permissões. A ação exige `ConfirmacaoDestrutiva` antes de executar o `DELETE` ou a operação definida pelo domínio. O diálogo explica a consequência, inclusive quando a exclusão é uma desativação. Após sucesso, a lista é atualizada; erros de negócio ficam visíveis.

A ação continua disponível na edição, conforme a ADR 0050. Exceções operacionais, como estoque sem cadastro próprio, seguem suas decisões de domínio.

## Consequências

Novos módulos e alinhamentos seguem o checklist de CRUD atualizado. A implementação nos módulos existentes ocorre conforme o escopo de cada entrega.
