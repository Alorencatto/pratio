import { redirect } from "next/navigation"

import {
  obterContexto,
  temTenant,
  type ContextoSessao,
  type ContextoTenant,
} from "@/lib/auth/contexto"
import type { PapelMembro } from "@/lib/generated/prisma/enums"
import { naoAutenticado, semPermissao } from "@/lib/http/erros"

/** API: contexto do tenant ou erro 401/403 (formato `{ error, code }`). `tenantId` vem só da sessão. */
export async function exigirContextoDoTenantNaApi(papeis?: readonly PapelMembro[]): Promise<ContextoTenant> {
  const contexto = await obterContexto()
  if (!contexto) throw naoAutenticado()
  if (!temTenant(contexto)) throw semPermissao()
  if (papeis && !papeis.includes(contexto.papel)) throw semPermissao()
  return contexto
}

/** API da plataforma: apenas equipe interna (`superAdmin`). */
export async function exigirSuperAdminNaApi(): Promise<ContextoSessao> {
  const contexto = await obterContexto()
  if (!contexto) throw naoAutenticado()
  if (!contexto.superAdmin) throw semPermissao()
  return contexto
}

/** Página: contexto do tenant ou redireciona ao login. */
export async function exigirContextoDoTenantNaPagina(): Promise<ContextoTenant> {
  const contexto = await obterContexto()
  if (!contexto) redirect("/login")
  if (!temTenant(contexto)) redirect(contexto.superAdmin ? "/admin" : "/login")
  return contexto
}

/** Página do backoffice: apenas `superAdmin`. */
export async function exigirSuperAdminNaPagina(): Promise<ContextoSessao> {
  const contexto = await obterContexto()
  if (!contexto) redirect("/login")
  if (!contexto.superAdmin) redirect("/hoje")
  return contexto
}
