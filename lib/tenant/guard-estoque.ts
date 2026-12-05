import { semPermissao } from "@/lib/http/erros"
import { exigirContextoDoTenantNaApi } from "./guards"

import { PAPEIS_DE_ESTOQUE, podeVerCusto } from "@/lib/domain/permissoes"

export async function exigirEstoqueNaApi() {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_DE_ESTOQUE)
  if (!contexto.modulos.includes("ESTOQUE")) throw semPermissao()
  return contexto
}

export async function exigirCompraNaApi() {
  const contexto = await exigirEstoqueNaApi()
  if (!podeVerCusto(contexto.papel)) throw semPermissao()
  return contexto
}
