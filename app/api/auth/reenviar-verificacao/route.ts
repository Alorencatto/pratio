import { NextResponse } from "next/server"

import { obterContexto } from "@/lib/auth/contexto"
import { LIMITES } from "@/lib/auth/rate-limit"
import { naoAutenticado } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"
import { reenviarVerificacaoDeEmail } from "@/lib/services/plataforma/autenticacao"

export const POST = rota(
  async () => {
    const contexto = await obterContexto()
    if (!contexto) throw naoAutenticado()
    await reenviarVerificacaoDeEmail(contexto.userId)
    return NextResponse.json({ ok: true })
  },
  { limite: { nome: "reenviar-verificacao", regra: LIMITES.esqueciSenha } },
)
