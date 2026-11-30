import { cssDaMarca } from "@/lib/domain/marca"
import { obterConfiguracaoDoNegocio } from "@/lib/services/configuracao-do-negocio"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export async function GET(): Promise<Response> {
  const contexto = await exigirContextoDoTenantNaApi()
  const negocio = await obterConfiguracaoDoNegocio(contexto.tenantId)
  return new Response(cssDaMarca(negocio?.corPrimaria, ".pratio-marca-autenticada"), {
    headers: {
      "Content-Type": "text/css; charset=utf-8",
      "Cache-Control": "no-store",
    },
  })
}
