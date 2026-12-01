# 0013 — Marca por tenant antes da S6

- Status: aceita.
- Data: 2026-11-30
- Contexto: o produto precisa encaixar-se na marca de cada produtor antes da S6. D17 aplicava a cor somente à vitrine e D22 postergava o logo; o dono do produto autorizou antecipar logo, termos e políticas comerciais.
- Decisão:
  - `Tenant` passa a guardar `logoUrl`, `logoChave`, `termosPersonalizados` e `politicasComerciais`.
  - O Dono envia PNG, JPEG ou WebP até 2 MB. O servidor valida conteúdo e dimensões, normaliza para WebP e grava chave imutável; produção requer S3 compatível configurado. Desenvolvimento usa `.data/uploads`, nunca uma pasta pública.
  - As folhas de marca são endpoints CSS escopados por classe do tenant e carregadas por `preinit` no servidor. Elas atualizam superfícies, bordas, seleção, acento, texto, ícone e foco do painel e da vitrine. A vitrine fixa modo claro; o shell autenticado preserva o tema claro/escuro. Nenhuma folha toca `:root`.
  - O vocabulário editável limita-se a cardápio, produto e pedido, exibido na vitrine; modelos internos, status e dados históricos não são renomeados.
- Consequências: a migração deve ser aplicada antes de habilitar upload; S3 precisa de credenciais e URL pública em produção. Foto de produto, domínio próprio e PWA offline continuam fora desta entrega.
