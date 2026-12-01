import { NextResponse } from "next/server"

import { gravarCookiesDeSessao } from "@/lib/auth/cookies"
import { LIMITES } from "@/lib/auth/rate-limit"
import { rota } from "@/lib/http/rota"
import { esquemaAceitarConvite } from "@/lib/schemas/backoffice"
import { aceitarConvitePiloto } from "@/lib/services/plataforma/backoffice"

/** RF-010 (#27): aceita convite de piloto e inicia sessão do dono no negócio em cortesia. */
export const POST = rota(
  async ({ corpo, request, ip }) => {
    const dados = esquemaAceitarConvite.parse(corpo)
    const { tokens, tenant } = await aceitarConvitePiloto(dados, {
      userAgent: request.headers.get("user-agent"),
      ip,
    })
    await gravarCookiesDeSessao(tokens.acesso, tokens.refresh)
    return NextResponse.json({ ok: true, tenant: { id: tenant.id, nome: tenant.nome, slug: tenant.slug }, destino: "/onboarding" }, { status: 201 })
  },
  { limite: { nome: "aceitar-convite", regra: LIMITES.cadastro } },
)
