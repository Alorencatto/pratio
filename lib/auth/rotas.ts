/** Prefixos que exigem sessão. São também slugs reservados (lib/domain/slug.ts). */
export const PREFIXOS_PROTEGIDOS = [
  "/hoje",
  "/admin",
  "/pedidos",
  "/cardapios",
  "/produtos",
  "/receitas",
  "/insumos",
  "/clientes",
  "/compras",
  "/entregas",
  "/estoque",
  "/financeiro",
  "/producao",
  "/configuracoes",
  "/equipe",
  "/onboarding",
] as const

export function ehRotaProtegida(pathname: string): boolean {
  return PREFIXOS_PROTEGIDOS.some((p) => pathname === p || pathname.startsWith(`${p}/`))
}
