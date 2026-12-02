import { after, NextResponse } from "next/server"

import { gravarCookiesDeSessao } from "@/lib/auth/cookies"
import { criarSessao } from "@/lib/auth/sessao"
import { rota } from "@/lib/http/rota"
import { verificarRateLimitOuLancar } from "@/lib/http/rate-limit-postgres-helper"
import { esquemaCadastro } from "@/lib/schemas/auth"
import { cadastrar } from "@/lib/services/plataforma/cadastro"
import { registrarEvento } from "@/lib/services/eventos"

/** RF-001: cadastro self-service. Cria usuário + tenant em trial e já abre a sessão. */
export const POST = rota(async ({ corpo, request, ip }) => {
  const dados = esquemaCadastro.parse(corpo)
  
  await verificarRateLimitOuLancar({ chave: `cadastro:${ip}`, limite: 10, janelaSegundos: 3600 })
  
  const { user, tenant } = await cadastrar(dados, { agendarEnvio: (tarefa) => after(tarefa) })
  const tokens = await criarSessao(user, { userAgent: request.headers.get("user-agent"), ip })
  await gravarCookiesDeSessao(tokens.acesso, tokens.refresh)
  
  after(() => registrarEvento(tenant.id, "cadastro"))
  
  return NextResponse.json({ ok: true, destino: "/hoje" }, { status: 201 })
})
