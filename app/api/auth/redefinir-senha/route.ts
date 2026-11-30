import { NextResponse } from "next/server"

import { LIMITES } from "@/lib/auth/rate-limit"
import { rota } from "@/lib/http/rota"
import { esquemaRedefinirSenha } from "@/lib/schemas/auth"
import { redefinirSenha } from "@/lib/services/plataforma/autenticacao"

export const POST = rota(
  async ({ corpo }) => {
    const { token, senha } = esquemaRedefinirSenha.parse(corpo)
    await redefinirSenha(token, senha)
    return NextResponse.json({ ok: true })
  },
  { limite: { nome: "redefinir-senha", regra: LIMITES.redefinirSenha } },
)
