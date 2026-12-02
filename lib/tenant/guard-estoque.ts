import { semPermissao } from "@/lib/http/erros"
import { exigirContextoDoTenantNaApi } from "./guards"

import { PAPEIS_DE_ESTOQUE } from "@/lib/domain/permissoes"

export async function exigirEstoqueNaApi() {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_DE_ESTOQUE)
  if (!contexto.modulos.includes("ESTOQUE")) throw semPermissao()
  return contexto
}
