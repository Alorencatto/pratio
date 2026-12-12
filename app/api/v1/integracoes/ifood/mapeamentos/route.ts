import { NextResponse } from "next/server"
import { z } from "zod"

import { rota } from "@/lib/http/rota"
import { gravarMapeamentoIfood, listarMapeamentosIfood } from "@/lib/services/integracoes/ifood/mapeamentos"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

const esquema = z.object({
  idItemExterno: z.string().min(1),
  nomeExterno: z.string().trim().min(1).max(200).optional(),
  produtoId: z.string().min(1).nullable(),
})

export const GET = rota(async ({ request }) => {
  const c = await exigirContextoDoTenantNaApi(["DONO", "GERENTE"])
  const soSemProduto = new URL(request.url).searchParams.get("pendentes") === "1"
  const itens = await listarMapeamentosIfood(c.tenantId, soSemProduto)
  return NextResponse.json({
    itens: itens.map((i) => ({
      id: i.id,
      idItemExterno: i.idItemExterno,
      nomeExterno: i.nomeExterno,
      produtoId: i.produtoId,
      produtoNome: i.produto?.nome ?? null,
      atualizadoEm: i.atualizadoEm.toISOString(),
    })),
  })
})

export const PUT = rota(async ({ corpo }) => {
  const c = await exigirContextoDoTenantNaApi(["DONO", "GERENTE"])
  const dados = esquema.parse(corpo)
  const mapeamento = await gravarMapeamentoIfood(c.tenantId, c.userId, dados)
  return NextResponse.json({ ok: true, id: mapeamento.id })
})
