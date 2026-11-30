# pages.md

Projeto: Pratio (Next.js 16 App Router, React 19, TypeScript). UI: Astryx Design System 0.7.17 (`@astryxdesign/core`, tema `@astryxdesign/theme-neutral`), importado sempre por caminho (`@astryxdesign/core/Button`). CSS: Tailwind 4 apenas como ponte de camadas; sem shadcn/Radix/Sonner; sem `<div>/<button>/<a>` crus (ESLint). Idioma da UI: pt-BR.

Árvores de dependência locais (node_modules omitido). Para desenhar uma página, passe os arquivos de UI da árvore mais `theme.md` e `design-system.md`; services e domínio só se o desenho precisar dos dados.

## /hoje
Entry: app/(app)/hoje/page.tsx
Dependencies:
- lib/services/onboarding.ts
  - lib/config/categorias-padrao.ts
  - lib/config/tipos-operacao.ts
  - lib/config/modelos-mensagem.ts
  - lib/domain/modulos.ts
  - lib/domain/slug.ts
  - lib/schemas/negocio.ts
    - lib/domain/cor.ts
    - lib/domain/slug.ts (já listado)
    - lib/domain/telefone.ts
  - lib/http/erros.ts
  - lib/services/plataforma/slug.ts
    - lib/prisma.ts
  - lib/tenant/prisma-tenant.ts
    - lib/prisma.ts (já listado)
    - lib/tenant/regras-de-tenant.ts
  - lib/services/auditoria.ts
    - lib/tenant/prisma-tenant.ts (já listado)
- lib/tenant/guards.ts
  - lib/auth/contexto.ts
    - lib/prisma.ts (já listado)
    - lib/auth/cookies.ts
      - lib/config/env.ts
      - lib/auth/tokens.ts
        - lib/config/env.ts (já listado)
    - lib/auth/tokens.ts (já listado)
  - lib/http/erros.ts (já listado)

## /pedidos
Entry: app/(app)/pedidos/page.tsx
Dependencies:
- components/shell/carregando.tsx
- components/pedidos/lista-de-pedidos.tsx
  - lib/http/cliente.ts
- lib/schemas/pedido.ts
  - lib/domain/datas.ts
- lib/services/pedidos.ts
  - lib/domain/status-pedido.ts
  - lib/domain/pedido.ts
  - lib/domain/datas.ts (já listado)
  - lib/domain/cardapio.ts
    - lib/domain/datas.ts (já listado)
  - lib/http/erros.ts
  - lib/schemas/pedido.ts (já listado)
  - lib/schemas/cardapio.ts
    - lib/domain/datas.ts (já listado)
  - lib/services/auditoria.ts
    - lib/tenant/prisma-tenant.ts
      - lib/prisma.ts
      - lib/tenant/regras-de-tenant.ts
  - lib/services/contador-sequencial.ts
    - lib/tenant/prisma-tenant.ts (já listado)
  - lib/tenant/prisma-tenant.ts (já listado)
- lib/tenant/guards.ts
  - lib/auth/contexto.ts
    - lib/prisma.ts (já listado)
    - lib/auth/cookies.ts
      - lib/config/env.ts
      - lib/auth/tokens.ts
        - lib/config/env.ts (já listado)
    - lib/auth/tokens.ts (já listado)
  - lib/http/erros.ts (já listado)

## /pedidos/[id]
Entry: app/(app)/pedidos/[id]/page.tsx
Dependencies:
- components/shell/carregando.tsx
- components/pedidos/detalhe-do-pedido.tsx
  - lib/domain/status-pedido.ts
  - components/pedidos/acoes-do-pedido.tsx
    - components/comuns/campo-moeda.tsx
    - lib/http/cliente.ts
  - lib/services/pedidos.ts
    - lib/domain/status-pedido.ts (já listado)
    - lib/domain/pedido.ts
    - lib/domain/datas.ts
    - lib/domain/cardapio.ts
      - lib/domain/datas.ts (já listado)
    - lib/http/erros.ts
    - lib/schemas/pedido.ts
      - lib/domain/datas.ts (já listado)
    - lib/schemas/cardapio.ts
      - lib/domain/datas.ts (já listado)
    - lib/services/auditoria.ts
      - lib/tenant/prisma-tenant.ts
        - lib/prisma.ts
        - lib/tenant/regras-de-tenant.ts
    - lib/services/contador-sequencial.ts
      - lib/tenant/prisma-tenant.ts (já listado)
    - lib/tenant/prisma-tenant.ts (já listado)
- lib/services/pedidos.ts (já listado)
- lib/tenant/guards.ts
  - lib/auth/contexto.ts
    - lib/prisma.ts (já listado)
    - lib/auth/cookies.ts
      - lib/config/env.ts
      - lib/auth/tokens.ts
        - lib/config/env.ts (já listado)
    - lib/auth/tokens.ts (já listado)
  - lib/http/erros.ts (já listado)

## /pedidos/novo
Entry: app/(app)/pedidos/novo/page.tsx
Dependencies:
- components/pedidos/formulario-pedido.tsx
  - components/comuns/campo-moeda.tsx
  - lib/http/cliente.ts
- components/shell/carregando.tsx
- lib/schemas/produto.ts
- lib/services/produtos.ts
  - lib/domain/produto.ts
  - lib/domain/preco.ts
  - lib/domain/conversao-unidades.ts
  - lib/http/erros.ts
  - lib/schemas/produto.ts (já listado)
  - lib/services/config-financeira.ts
    - lib/http/erros.ts (já listado)
    - lib/schemas/config-financeira.ts
    - lib/services/auditoria.ts
      - lib/tenant/prisma-tenant.ts
        - lib/prisma.ts
        - lib/tenant/regras-de-tenant.ts
    - lib/tenant/prisma-tenant.ts (já listado)
  - lib/services/auditoria.ts (já listado)
  - lib/tenant/prisma-tenant.ts (já listado)
- lib/tenant/prisma-tenant.ts (já listado)
- lib/tenant/guards.ts
  - lib/auth/contexto.ts
    - lib/prisma.ts (já listado)
    - lib/auth/cookies.ts
      - lib/config/env.ts
      - lib/auth/tokens.ts
        - lib/config/env.ts (já listado)
    - lib/auth/tokens.ts (já listado)
  - lib/http/erros.ts (já listado)

## /cardapios
Entry: app/(app)/cardapios/page.tsx
Dependencies:
- components/cardapios/lista-de-cardapios.tsx
  - lib/http/cliente.ts
- components/shell/carregando.tsx
- lib/config/env.ts
- lib/services/cardapios.ts
  - lib/http/erros.ts
  - lib/schemas/cardapio.ts
    - lib/domain/datas.ts
  - lib/domain/cardapio.ts
    - lib/domain/datas.ts (já listado)
  - lib/domain/datas.ts (já listado)
  - lib/services/auditoria.ts
    - lib/tenant/prisma-tenant.ts
      - lib/prisma.ts
      - lib/tenant/regras-de-tenant.ts
  - lib/tenant/prisma-tenant.ts (já listado)
- lib/tenant/guards.ts
  - lib/auth/contexto.ts
    - lib/prisma.ts (já listado)
    - lib/auth/cookies.ts
      - lib/config/env.ts (já listado)
      - lib/auth/tokens.ts
        - lib/config/env.ts (já listado)
    - lib/auth/tokens.ts (já listado)
  - lib/http/erros.ts (já listado)

## /produtos/novo
Entry: app/(app)/produtos/novo/page.tsx
Dependencies:
- components/produtos/formulario-produto.tsx
  - components/comuns/campo-moeda.tsx
  - lib/http/cliente.ts
- components/shell/carregando.tsx
- lib/domain/permissoes.ts
- lib/schemas/receita.ts
- lib/services/receitas.ts
  - lib/domain/receita.ts
    - lib/domain/conversao-unidades.ts
  - lib/domain/conversao-unidades.ts (já listado)
  - lib/http/erros.ts
  - lib/schemas/receita.ts (já listado)
  - lib/services/auditoria.ts
    - lib/tenant/prisma-tenant.ts
      - lib/prisma.ts
      - lib/tenant/regras-de-tenant.ts
  - lib/tenant/prisma-tenant.ts (já listado)
- lib/services/categorias-de-insumo.ts
  - lib/http/erros.ts (já listado)
  - lib/tenant/prisma-tenant.ts (já listado)
- lib/services/insumos.ts
  - lib/domain/insumo.ts
  - lib/domain/conversao-unidades.ts (já listado)
  - lib/http/erros.ts (já listado)
  - lib/schemas/insumo.ts
    - lib/domain/conversao-unidades.ts (já listado)
  - lib/services/auditoria.ts (já listado)
  - lib/services/cascata.ts
    - lib/domain/receita.ts (já listado)
    - lib/domain/produto.ts
    - lib/domain/preco.ts
    - lib/domain/conversao-unidades.ts (já listado)
    - lib/http/erros.ts (já listado)
  - lib/tenant/prisma-tenant.ts (já listado)
- lib/tenant/guards.ts
  - lib/auth/contexto.ts
    - lib/prisma.ts (já listado)
    - lib/auth/cookies.ts
      - lib/config/env.ts
      - lib/auth/tokens.ts
        - lib/config/env.ts (já listado)
    - lib/auth/tokens.ts (já listado)
  - lib/http/erros.ts (já listado)

## /onboarding
Entry: app/(app)/onboarding/page.tsx
Dependencies:
- components/onboarding/formulario-onboarding.tsx
  - components/comuns/campo-texto.tsx
  - lib/config/tipos-operacao.ts
  - components/auth/erro-do-formulario.tsx
    - lib/http/cliente.ts
  - lib/http/cliente.ts (já listado)
  - lib/schemas/negocio.ts
    - lib/domain/cor.ts
    - lib/domain/slug.ts
    - lib/domain/telefone.ts
  - components/onboarding/checklist-de-ativacao.tsx
- components/shell/carregando.tsx
- lib/services/configuracao-do-negocio.ts
  - lib/domain/cor.ts (já listado)
  - lib/domain/modulos.ts
  - lib/domain/telefone.ts (já listado)
  - lib/schemas/negocio.ts (já listado)
  - lib/services/auditoria.ts
    - lib/tenant/prisma-tenant.ts
      - lib/prisma.ts
      - lib/tenant/regras-de-tenant.ts
  - lib/tenant/prisma-tenant.ts (já listado)
  - lib/services/onboarding.ts
    - lib/config/categorias-padrao.ts
    - lib/config/tipos-operacao.ts (já listado)
    - lib/config/modelos-mensagem.ts
    - lib/domain/modulos.ts (já listado)
    - lib/domain/slug.ts (já listado)
    - lib/schemas/negocio.ts (já listado)
    - lib/http/erros.ts
    - lib/services/plataforma/slug.ts
      - lib/prisma.ts (já listado)
    - lib/tenant/prisma-tenant.ts (já listado)
    - lib/services/auditoria.ts (já listado)
- lib/tenant/guards.ts
  - lib/auth/contexto.ts
    - lib/prisma.ts (já listado)
    - lib/auth/cookies.ts
      - lib/config/env.ts
      - lib/auth/tokens.ts
        - lib/config/env.ts (já listado)
    - lib/auth/tokens.ts (já listado)
  - lib/http/erros.ts (já listado)

## /[slug]
Entry: app/(vitrine)/[slug]/page.tsx
Dependencies:
- lib/services/vitrine-publica.ts
  - lib/domain/datas.ts
  - lib/domain/cardapio.ts
    - lib/domain/datas.ts (já listado)
  - lib/http/erros.ts
  - lib/tenant/prisma-tenant.ts
    - lib/prisma.ts
    - lib/tenant/regras-de-tenant.ts
  - lib/tenant/tenant-publico.ts
    - lib/prisma.ts (já listado)
- components/cardapios/vitrine-cardapio.tsx
- components/shell/carregando.tsx

## /[slug]/checkout
Entry: app/(vitrine)/[slug]/checkout/page.tsx
Dependencies:
- lib/services/vitrine-publica.ts
  - lib/domain/datas.ts
  - lib/domain/cardapio.ts
    - lib/domain/datas.ts (já listado)
  - lib/http/erros.ts
  - lib/tenant/prisma-tenant.ts
    - lib/prisma.ts
    - lib/tenant/regras-de-tenant.ts
  - lib/tenant/tenant-publico.ts
    - lib/prisma.ts (já listado)
- components/cardapios/checkout-publico.tsx
- components/shell/carregando.tsx

## /[slug]/pedido/[token]
Entry: app/(vitrine)/[slug]/pedido/[token]/page.tsx
Dependencies:
- lib/services/vitrine-publica.ts
  - lib/domain/datas.ts
  - lib/domain/cardapio.ts
    - lib/domain/datas.ts (já listado)
  - lib/http/erros.ts
  - lib/tenant/prisma-tenant.ts
    - lib/prisma.ts
    - lib/tenant/regras-de-tenant.ts
  - lib/tenant/tenant-publico.ts
    - lib/prisma.ts (já listado)
- components/shell/carregando.tsx

