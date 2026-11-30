import { NextResponse } from "next/server"
import { z } from "zod"

import { rota } from "@/lib/http/rota"
import { PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
import { esquemaCategoriaDeInsumo } from "@/lib/schemas/insumo"
import { criarCategoriaDeInsumo, listarCategoriasDeInsumo } from "@/lib/services/categorias-de-insumo"

/** RF-104: categorias de insumo. Endpoint fora da seção 11.2 (registrado na ADR 0007). */
export const GET = rota(async ({ request }) => {
  const contexto = await exigirContextoDoTenantNaApi()
  const tipo = z.enum(["INSUMO", "PRODUTO"]).default("INSUMO").parse(new URL(request.url).searchParams.get("tipo") ?? undefined)
  return NextResponse.json({ itens: await listarCategoriasDeInsumo(contexto.tenantId, tipo === "PRODUTO" ? "PRODUTO" : "INSUMO") })
})

export const POST = rota(async ({ corpo }) => {
  const contexto = await exigirContextoDoTenantNaApi([...PAPEIS_QUE_EDITAM_CATALOGO])
  const dados = esquemaCategoriaDeInsumo.extend({ tipo: z.enum(["INSUMO", "PRODUTO"]).default("INSUMO") }).parse(corpo)
  const categoria = await criarCategoriaDeInsumo(contexto.tenantId, dados.nome, dados.tipo)
  return NextResponse.json(categoria, { status: 201 })
})
