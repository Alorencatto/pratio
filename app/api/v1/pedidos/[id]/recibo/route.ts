import { rota } from "@/lib/http/rota"
import { gerarReciboDePedido } from "@/lib/services/recibo-de-pedido"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
interface Params extends Record<string, string> { id: string }
export const GET = rota<Params>(async ({ params }) => {
  const c = await exigirContextoDoTenantNaApi(["DONO", "GERENTE", "ATENDENTE"])
  const { numero, pdf } = await gerarReciboDePedido(c.tenantId, params.id)
  const conteudo = pdf.buffer.slice(pdf.byteOffset, pdf.byteOffset + pdf.byteLength) as ArrayBuffer
  return new Response(conteudo, { headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="pedido-${numero}.pdf"`, "Cache-Control": "private, no-store" } })
})
