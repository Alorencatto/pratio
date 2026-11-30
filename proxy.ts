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
