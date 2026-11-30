import { NextResponse } from "next/server"
import { z } from "zod"
import { ehDataValida } from "@/lib/domain/datas"
import { rota } from "@/lib/http/rota"
import { copiarCardapio } from "@/lib/services/cardapios"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

interface Params extends Record<string, string> { id: string }
const corpoCopia = z.object({ dataInicio: z.string().refine(ehDataValida).optional() }).default({})
export const POST = rota<Params>(async ({ corpo, params }) => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO", "GERENTE"])
  const copia = await copiarCardapio(contexto.tenantId, contexto.userId, params.id, corpoCopia.parse(corpo ?? {}).dataInicio)
  return NextResponse.json(copia, { status: 201 })
})
