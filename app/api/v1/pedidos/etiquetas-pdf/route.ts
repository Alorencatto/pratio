import { z } from "zod"

import { ehDataValida, type ISODateString } from "@/lib/domain/datas"
import { StatusPedido, TipoEntrega } from "@/lib/generated/prisma/enums"
import { esquemaFormatoEtiquetaPedido, respostaPdfDeEtiquetas } from "@/lib/http/etiquetas-de-pedido"
import { rota } from "@/lib/http/rota"
import { gerarEtiquetasDePedido, PAPEIS_DE_ETIQUETAS_DE_PEDIDO } from "@/lib/services/etiquetas-de-pedido"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

const esquema = z.object({
  formato: esquemaFormatoEtiquetaPedido,
  data: z.string().refine(ehDataValida, "Informe uma data válida.").transform((data) => data as ISODateString).optional(),
  tipoEntrega: z.enum(TipoEntrega, { error: "Escolha retirada ou entrega." }).optional(),
  status: z.enum(StatusPedido, { error: "Escolha um status de pedido válido." }).optional(),
})

export const GET = rota(async ({ request }) => {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_DE_ETIQUETAS_DE_PEDIDO)
  const { formato, ...filtros } = esquema.parse(Object.fromEntries(new URL(request.url).searchParams))
  const pdf = await gerarEtiquetasDePedido(contexto, formato, filtros)
  return respostaPdfDeEtiquetas(pdf, "etiquetas-do-dia")
})
