import { NextResponse } from "next/server"

import { LIMITES } from "@/lib/auth/rate-limit"
import { rota } from "@/lib/http/rota"
import { esquemaEsqueciSenha } from "@/lib/schemas/auth"
import { solicitarRedefinicaoDeSenha } from "@/lib/services/plataforma/autenticacao"

/** Resposta idêntica exista o e-mail ou não (sem enumeração de contas). */
export const POST = rota(
  async ({ corpo }) => {
    const { email } = esquemaEsqueciSenha.parse(corpo)
    await solicitarRedefinicaoDeSenha(email)
    return NextResponse.json({
      ok: true,
      mensagem: "Se o e-mail estiver cadastrado, enviamos um link para criar uma nova senha.",
    })
  },
  { limite: { nome: "esqueci-senha", regra: LIMITES.esqueciSenha } },
)
