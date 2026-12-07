import { esquemaFormatoEtiquetaPedido, respostaPdfDeEtiquetas } from "@/lib/http/etiquetas-de-pedido"
import { rota } from "@/lib/http/rota"
import { gerarEtiquetasDePedido, PAPEIS_DE_ETIQUETAS_DE_PEDIDO } from "@/lib/services/etiquetas-de-pedido"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const GET = rota<{ id: string }>(async ({ request, params }) => {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_DE_ETIQUETAS_DE_PEDIDO)
  const formato = esquemaFormatoEtiquetaPedido.parse(new URL(request.url).searchParams.get("formato") ?? undefined)
  const pdf = await gerarEtiquetasDePedido(contexto, formato, { id: params.id })
  return respostaPdfDeEtiquetas(pdf, "etiqueta-do-pedido")
})
