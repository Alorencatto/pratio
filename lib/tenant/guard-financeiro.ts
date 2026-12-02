import { semPermissao } from "@/lib/http/erros"
import { exigirContextoDoTenantNaApi } from "./guards"

export async function exigirFinanceiroNaApi() {
  const contexto = await exigirContextoDoTenantNaApi(["DONO", "GERENTE"])
  if (!contexto.modulos.includes("FINANCEIRO")) throw semPermissao()
  return contexto
}
