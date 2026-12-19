# ADR 0100 — Busca global do painel (RF-512, #152)

**Status** — aceita  
**Requisito** — RF-512 (#152)  
**Data** — 2026-12-19

## Contexto

O topo do painel só tinha logo e menu do usuário. A seção 21.9 já previa `CommandPalette` na Fase 2 para achar pedido, cliente e produto. O shell autenticado ainda está em Astryx (`LEGADO_ASTRYX`).

## Decisões

| Tema | Escolha |
| --- | --- |
| UI | `CommandPalette` do Astryx no `TopNav`; Ctrl/Cmd+K abre, Esc fecha e devolve o foco |
| Celular | Botão só com ícone; a mesma paleta abre em largura total |
| Endpoint | `GET /api/v1/busca?q=` com tenant e papel só da sessão |
| Limite | Até 5 resultados por grupo; termo até 80 caracteres |
| Pedidos | Número (`12` ou `#12`) ou nome do cliente; Entregador só vê entregas elegíveis |
| Clientes | Nome ou telefone, só Dono, Gerente e Atendente |
| Produtos | Nome, qualquer papel autenticado do painel (a lista de produtos já é legível) |
| Projeção | Sem valores em dinheiro; telefone omitido para Cozinha e Entregador (D45, D50) |
| Fora | Insumo, receita, fornecedor, observações e histórico de buscas |

## Consequências

- Sem mudança de schema Prisma.
- Isolamento pelo `prismaDoTenant`; o teste de rota garante o tenant da sessão.
- Quando o shell migrar para o kit novo, a paleta troca de componente e o endpoint permanece.
