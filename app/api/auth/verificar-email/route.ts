import { NextResponse } from "next/server"

import { LIMITES } from "@/lib/auth/rate-limit"
import { rota } from "@/lib/http/rota"
import { esquemaVerificarEmail } from "@/lib/schemas/auth"
import { verificarEmail } from "@/lib/services/plataforma/autenticacao"

export const POST = rota(
  async ({ corpo }) => {
    const { token } = esquemaVerificarEmail.parse(corpo)
    await verificarEmail(token)
    return NextResponse.json({ ok: true })
  },
  { limite: { nome: "verificar-email", regra: LIMITES.verificarEmail } },
)
