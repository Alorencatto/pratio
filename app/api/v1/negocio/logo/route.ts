import * as Sentry from "@sentry/nextjs"
import { readFile } from "node:fs/promises"
import { NextResponse } from "next/server"

import { verificarOrigem } from "@/lib/auth/csrf"
import { LIMITES, limitar } from "@/lib/auth/rate-limit"
import { env } from "@/lib/config/env"
import { ipDaRequisicao, respostaDeErro } from "@/lib/http/rota"
import { ErroDeNegocio } from "@/lib/http/erros"
import { atualizarLogoDoNegocio } from "@/lib/services/configuracao-do-negocio"
import { obterNegocio } from "@/lib/services/negocio"
import { armazenarLogo, caminhoLocalDoLogo, removerLogo } from "@/lib/storage/logos"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

/** Em desenvolvimento, serve o logo local do tenant da sessão (substitui a antiga rota pública). */
export async function GET(): Promise<Response> {
  try {
    const contexto = await exigirContextoDoTenantNaApi()
    if (env().NODE_ENV === "production") return new Response(null, { status: 404 })
    const negocio = await prismaDoTenant(contexto.tenantId).tenant.findUnique({
      where: { id: contexto.tenantId },
      select: { logoChave: true },
    })
    if (!negocio?.logoChave) return new Response(null, { status: 404 })
    const caminho = caminhoLocalDoLogo(contexto.tenantId, negocio.logoChave.split("/").at(-1) ?? "")
    if (!caminho) return new Response(null, { status: 404 })
    const bytes = await readFile(caminho)
    return new Response(bytes, {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "private, max-age=300",
        "X-Content-Type-Options": "nosniff",
      },
    })
  } catch {
    return new Response(null, { status: 404 })
  }
}

/** RF-005: logo do negócio. O upload é multipart, por isso não usa o wrapper JSON `rota`. */
export async function POST(request: Request): Promise<Response> {
  try {
    verificarOrigem(request)
    const contexto = await exigirContextoDoTenantNaApi(["DONO"])
    const tamanho = Number(request.headers.get("content-length") ?? 0)
    if (tamanho > 2_200_000) throw new ErroDeNegocio(413, "LOGO_GRANDE", "O logo pode ter no máximo 2 MB.")
    const limite = limitar(`upload-logo:${contexto.tenantId}:${ipDaRequisicao(request)}`, LIMITES.uploadLogo)
    if (!limite.ok) {
      throw new ErroDeNegocio(429, "MUITAS_TENTATIVAS", "Muitas tentativas. Aguarde um pouco e tente de novo.", {
        headers: { "Retry-After": String(limite.retryAfterSegundos) },
      })
    }
    const dados = await request.formData()
    const arquivo = dados.get("logo")
    if (!(arquivo instanceof File)) throw new ErroDeNegocio(422, "LOGO_OBRIGATORIO", "Escolha uma imagem para o logo.")
    const negocio = await obterNegocio(contexto.tenantId)
    if (!negocio) throw new ErroDeNegocio(404, "NAO_ENCONTRADO", "Negócio não encontrado.")
    const logo = await armazenarLogo(contexto.tenantId, negocio.slug, arquivo)
    try {
      await atualizarLogoDoNegocio(contexto.tenantId, contexto.userId, logo)
    } catch (erro) {
      await removerLogo(contexto.tenantId, logo.chave).catch(Sentry.captureException)
      throw erro
    }
    return NextResponse.json({ logoUrl: logo.url }, { status: 201 })
  } catch (erro) {
    if (erro instanceof ErroDeNegocio) return respostaDeErro(erro)
    Sentry.captureException(erro)
    return NextResponse.json({ error: "Não foi possível atualizar o logo.", code: "ERRO_INTERNO" }, { status: 500 })
  }
}

export async function DELETE(request: Request): Promise<Response> {
  try {
    verificarOrigem(request)
    const contexto = await exigirContextoDoTenantNaApi(["DONO"])
    await atualizarLogoDoNegocio(contexto.tenantId, contexto.userId, null)
    return NextResponse.json({ ok: true })
  } catch (erro) {
    if (erro instanceof ErroDeNegocio) return respostaDeErro(erro)
    Sentry.captureException(erro)
    return NextResponse.json({ error: "Não foi possível remover o logo.", code: "ERRO_INTERNO" }, { status: 500 })
  }
}
