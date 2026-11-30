import { NextResponse } from "next/server"

import { obterContexto } from "@/lib/auth/contexto"
import { naoAutenticado } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"
import { esquemaTrocarSenha } from "@/lib/schemas/auth"
import { trocarSenha } from "@/lib/services/plataforma/autenticacao"

export const POST = rota(async ({ corpo }) => {
  const contexto = await obterContexto()
  if (!contexto) throw naoAutenticado()
  const { senhaAtual, senhaNova } = esquemaTrocarSenha.parse(corpo)
  await trocarSenha(contexto.userId, contexto.sessaoId, senhaAtual, senhaNova)
  return NextResponse.json({ ok: true })
})
