import type { PapelMembro } from "@/lib/generated/prisma/enums"
import { semPermissao } from "@/lib/http/erros"

import { exigirContextoDoTenantNaApi } from "./guards"

export async function exigirNutricaoNaApi(papeis?: readonly PapelMembro[]) {
  const contexto = await exigirContextoDoTenantNaApi(papeis)
  if (!contexto.modulos.includes("NUTRICAO")) throw semPermissao()
  return contexto
}
