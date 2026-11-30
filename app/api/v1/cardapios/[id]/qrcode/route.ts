import QRCode from "qrcode"
import { env } from "@/lib/config/env"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"
import { obterCardapio } from "@/lib/services/cardapios"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

interface Params extends Record<string, string> { id: string }
export const GET = rota<Params>(async ({ params }) => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO", "GERENTE"])
  const menu = await obterCardapio(contexto.tenantId, params.id)
  if (!menu) throw naoEncontrado("Cardápio")
  if (!menu.publicado) throw new ErroDeNegocio(409, "CARDAPIO_NAO_PUBLICADO", "Publique o cardápio para gerar o QR code.")
  const negocio = await prismaDoTenant(contexto.tenantId).tenant.findUniqueOrThrow({ where: { id: contexto.tenantId }, select: { slug: true } })
  const url = new URL(`/${negocio.slug}`, env().APP_URL).toString()
  const png = await QRCode.toBuffer(url, { type: "png", width: 360, margin: 2, errorCorrectionLevel: "M" })
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png", "Cache-Control": "private, max-age=3600" } })
})
