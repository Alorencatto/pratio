import { NextResponse } from "next/server"
import { podeVerCusto } from "@/lib/domain/permissoes"
import { naoEncontrado, semPermissao } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"
import { calcularReceita } from "@/lib/services/receitas"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
interface Params extends Record<string, string> { id: string }
export const GET = rota<Params>(async ({ params }) => {
  const c = await exigirContextoDoTenantNaApi()
  if (!podeVerCusto(c.papel)) throw semPermissao()
  const calculo = await calcularReceita(c.tenantId, params.id)
  if (!calculo) throw naoEncontrado("Receita")
  return NextResponse.json(calculo)
})
