import { env } from "@/lib/config/env"
import { ErroDeNegocio } from "@/lib/http/erros"

/**
 * Proteção CSRF das mutações por cookie (seção 8.3): o `Origin` precisa ser o do próprio app.
 * Somados ao `SameSite=Lax`, bloqueiam POST entre sites.
 */
export function verificarOrigem(request: Request): void {
  const esperado = new URL(env().APP_URL).origin
  const origem = request.headers.get("origin")
  if (origem !== esperado) {
    throw new ErroDeNegocio(403, "ORIGEM_INVALIDA", "Requisição de origem não permitida.")
  }
}
