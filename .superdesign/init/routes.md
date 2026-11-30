# routes.md

Projeto: Pratio (Next.js 16 App Router, React 19, TypeScript). UI: Astryx Design System 0.7.17 (`@astryxdesign/core`, tema `@astryxdesign/theme-neutral`), importado sempre por caminho (`@astryxdesign/core/Button`). CSS: Tailwind 4 apenas como ponte de camadas; sem shadcn/Radix/Sonner; sem `<div>/<button>/<a>` crus (ESLint). Idioma da UI: pt-BR.

Roteamento por arquivos do Next.js App Router (`app/`). `proxy.ts` (substitui o middleware) redireciona rotas protegidas sem cookie de acesso para `/api/auth/renovar`. APIs em `app/api/v1/*` (produtor), `app/api/public/*` (vitrine), `app/api/auth/*`.

| URL | Arquivo | Grupo | Layout |
| --- | --- | --- | --- |
| `/cardapios/[id]` | `app/(app)/cardapios/[id]/page.tsx` | app | `app/(app)/layout.tsx` → ShellAutenticado/ShellDoApp |
| `/cardapios/novo` | `app/(app)/cardapios/novo/page.tsx` | app | `app/(app)/layout.tsx` → ShellAutenticado/ShellDoApp |
| `/cardapios` | `app/(app)/cardapios/page.tsx` | app | `app/(app)/layout.tsx` → ShellAutenticado/ShellDoApp |
| `/configuracoes` | `app/(app)/configuracoes/page.tsx` | app | `app/(app)/layout.tsx` → ShellAutenticado/ShellDoApp |
| `/hoje` | `app/(app)/hoje/page.tsx` | app | `app/(app)/layout.tsx` → ShellAutenticado/ShellDoApp |
| `/insumos/[id]` | `app/(app)/insumos/[id]/page.tsx` | app | `app/(app)/layout.tsx` → ShellAutenticado/ShellDoApp |
| `/insumos/novo` | `app/(app)/insumos/novo/page.tsx` | app | `app/(app)/layout.tsx` → ShellAutenticado/ShellDoApp |
| `/insumos` | `app/(app)/insumos/page.tsx` | app | `app/(app)/layout.tsx` → ShellAutenticado/ShellDoApp |
| `/insumos/precos` | `app/(app)/insumos/precos/page.tsx` | app | `app/(app)/layout.tsx` → ShellAutenticado/ShellDoApp |
| `/onboarding` | `app/(app)/onboarding/page.tsx` | app | `app/(app)/layout.tsx` → ShellAutenticado/ShellDoApp |
| `/pedidos/[id]/editar` | `app/(app)/pedidos/[id]/editar/page.tsx` | app | `app/(app)/layout.tsx` → ShellAutenticado/ShellDoApp |
| `/pedidos/[id]` | `app/(app)/pedidos/[id]/page.tsx` | app | `app/(app)/layout.tsx` → ShellAutenticado/ShellDoApp |
| `/pedidos/novo` | `app/(app)/pedidos/novo/page.tsx` | app | `app/(app)/layout.tsx` → ShellAutenticado/ShellDoApp |
| `/pedidos` | `app/(app)/pedidos/page.tsx` | app | `app/(app)/layout.tsx` → ShellAutenticado/ShellDoApp |
| `/produtos/[id]` | `app/(app)/produtos/[id]/page.tsx` | app | `app/(app)/layout.tsx` → ShellAutenticado/ShellDoApp |
| `/produtos/novo` | `app/(app)/produtos/novo/page.tsx` | app | `app/(app)/layout.tsx` → ShellAutenticado/ShellDoApp |
| `/produtos` | `app/(app)/produtos/page.tsx` | app | `app/(app)/layout.tsx` → ShellAutenticado/ShellDoApp |
| `/receitas/[id]` | `app/(app)/receitas/[id]/page.tsx` | app | `app/(app)/layout.tsx` → ShellAutenticado/ShellDoApp |
| `/receitas/nova` | `app/(app)/receitas/nova/page.tsx` | app | `app/(app)/layout.tsx` → ShellAutenticado/ShellDoApp |
| `/receitas` | `app/(app)/receitas/page.tsx` | app | `app/(app)/layout.tsx` → ShellAutenticado/ShellDoApp |
| `/cadastro` | `app/(autenticacao)/cadastro/page.tsx` | autenticacao | CascaAuth (no próprio componente) |
| `/esqueci-senha` | `app/(autenticacao)/esqueci-senha/page.tsx` | autenticacao | CascaAuth (no próprio componente) |
| `/login` | `app/(autenticacao)/login/page.tsx` | autenticacao | CascaAuth (no próprio componente) |
| `/redefinir-senha` | `app/(autenticacao)/redefinir-senha/page.tsx` | autenticacao | CascaAuth (no próprio componente) |
| `/verificar-email` | `app/(autenticacao)/verificar-email/page.tsx` | autenticacao | CascaAuth (no próprio componente) |
| `/admin` | `app/(plataforma)/admin/page.tsx` | plataforma | `app/(plataforma)/admin/layout.tsx` |
| `/[slug]/checkout` | `app/(vitrine)/[slug]/checkout/page.tsx` | vitrine | só o layout raiz |
| `/[slug]` | `app/(vitrine)/[slug]/page.tsx` | vitrine | só o layout raiz |
| `/[slug]/pedido/[token]` | `app/(vitrine)/[slug]/pedido/[token]/page.tsx` | vitrine | só o layout raiz |
| `/` | `app/page.tsx` | raiz | layout raiz |

## Resumo das páginas-chave

- `/hoje`: Home do produtor: título, botão Novo pedido, banner de onboarding e EmptyState fixo (S6 ainda não existe).
- `/pedidos`: Lista e kanban de pedidos com filtros (status, pagamento, datas, busca).
- `/pedidos/[id]`: Detalhe: stepper de status, ações, pagamento, desconto, cancelamento, duplicação, recibo, WhatsApp.
- `/cardapios`: Tabela de cardápios, publicar/despublicar/copiar, QR e link de compartilhamento.
- `/produtos/novo`: Formulário de produto com composição e calculadora de preço (duas colunas).
- `/[slug]`: Vitrine pública: nome, cardápio, data, quantidade por produto, resumo e botão de checkout.
- `/[slug]/checkout`: Checkout sem login: nome, telefone, recebimento, endereço, observações, consentimento LGPD.
- `/[slug]/pedido/[token]`: Acompanhamento público: status, pagamento, chave Pix, itens, total, eventos.
- `/onboarding`: Wizard em 2 passos: negócio/slug/tipo e próximos passos.

## proxy.ts

### `proxy.ts`

```ts
import { NextResponse, type NextRequest } from "next/server"

import { COOKIE_ACESSO } from "@/lib/auth/cookies"
import { ehRotaProtegida } from "@/lib/auth/rotas"

/**
 * Checagem LEVE de cookie (Next.js 16: `proxy.ts` substitui o `middleware.ts`). Não autoriza nada:
 * a autorização real acontece no layout/handler (`lib/tenant/guards.ts`). Sem access token, tenta a
 * renovação silenciosa pelo refresh; se também falhar, a rota de renovação manda para o login.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  if (ehRotaProtegida(pathname) && !request.cookies.has(COOKIE_ACESSO)) {
    const url = request.nextUrl.clone()
    url.pathname = "/api/auth/renovar"
    url.search = `?destino=${encodeURIComponent(pathname + search)}`
    return NextResponse.redirect(url)
  }
  return NextResponse.next()
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
}
```
