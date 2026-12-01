import { NextResponse } from "next/server"

import { PAPEIS_DE_PRODUCAO } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { esquemaGerarListaCompras } from "@/lib/schemas/lista-compras"
import { gerarOuAbrirLista } from "@/lib/services/listas-compras"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

/**
 * RF-504: abre a versão mais recente do período (200) ou gera a primeira (201). Com `novaVersao: true`
 * cria outra versão sem apagar a anterior. Custos só para Dono/Gerente (D50).
 */
export const POST = rota(async ({ corpo }) => {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_DE_PRODUCAO)
  const dados = esquemaGerarListaCompras.parse(corpo ?? {})
  const { criada, lista } = await gerarOuAbrirLista(contexto.tenantId, { userId: contexto.userId, papel: contexto.papel }, dados)
  return NextResponse.json({ criada, lista }, { status: criada ? 201 : 200 })
})
