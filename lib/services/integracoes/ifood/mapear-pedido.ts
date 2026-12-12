import type { TipoTaxaCanal } from "@/lib/generated/prisma/enums"
import type { PedidoIfoodDetalhe } from "@/lib/integrations/ifood/cliente-ifood"
import { reaisParaCentavos } from "@/lib/integrations/ifood/valores"
import { hojeNoFuso, type ISODateString } from "@/lib/domain/datas"
import { normalizarTelefoneBR } from "@/lib/domain/telefone"

export type ItemExternoPendente = {
  idItemExterno: string
  nome: string
  quantidade: number
  precoUnitarioCentavos: number
  observacao?: string
}

export type TaxaCanalMapeada = {
  tipo: TipoTaxaCanal
  valorCentavos: number
  bancadoPor?: string
  descricao?: string
}

export type ItemMapeadoParaPedido = {
  produtoId: string
  quantidade: number
  observacao?: string
  precoUnitarioCentavos: number
}

function dataLocalDeIso(iso: string | undefined, timezone: string): ISODateString {
  if (!iso) return hojeNoFuso(timezone)
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return hojeNoFuso(timezone)
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(d)
  const y = partes.find((p) => p.type === "year")?.value
  const m = partes.find((p) => p.type === "month")?.value
  const day = partes.find((p) => p.type === "day")?.value
  if (!y || !m || !day) return hojeNoFuso(timezone)
  return `${y}-${m}-${day}` as ISODateString
}

function horaLocalDeIso(iso: string | undefined, timezone: string): string | undefined {
  if (!iso) return undefined
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return undefined
  const partes = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d)
  const hora = partes.find((p) => p.type === "hour")?.value?.padStart(2, "0")
  const minuto = partes.find((p) => p.type === "minute")?.value?.padStart(2, "0")
  if (!hora || !minuto) return undefined
  return `${hora}:${minuto}`
}

export function idItemDoCatalogo(item: { id: string; externalCode?: string }): string {
  return item.externalCode?.trim() || item.id
}

export function extrairTaxasDoPedidoIfood(detalhe: PedidoIfoodDetalhe): TaxaCanalMapeada[] {
  const taxas: TaxaCanalMapeada[] = []
  const benefits = detalhe.benefits ?? []
  for (const b of benefits) {
    const valor = reaisParaCentavos(b.value)
    if (!valor) continue
    const sponsor = b.sponsorshipValues?.[0]
    const bancadoPor = sponsor?.name?.toUpperCase().includes("IFOOD") || sponsor?.name?.toUpperCase().includes("CANAL")
      ? "CANAL"
      : "LOJA"
    taxas.push({
      tipo: bancadoPor === "CANAL" ? "CUPOM_CANAL" : "CUPOM_LOJA",
      valorCentavos: valor,
      bancadoPor,
      descricao: b.target ?? "Benefício",
    })
  }
  const fees = reaisParaCentavos(detalhe.total?.additionalFees)
  if (fees > 0) {
    taxas.push({ tipo: "COMISSAO", valorCentavos: fees, descricao: "Taxas adicionais do canal" })
  }
  return taxas
}

export function mapearItensDoPedidoIfood(
  detalhe: PedidoIfoodDetalhe,
  mapa: Map<string, string>,
): { mapeados: ItemMapeadoParaPedido[]; pendentes: ItemExternoPendente[]; precos: Record<string, number> } {
  const mapeados: ItemMapeadoParaPedido[] = []
  const pendentes: ItemExternoPendente[] = []
  const precos: Record<string, number> = {}
  for (const item of detalhe.items ?? []) {
    const idItemExterno = idItemDoCatalogo(item)
    const precoUnitarioCentavos = reaisParaCentavos(item.unitPrice)
    const produtoId = mapa.get(idItemExterno)
    if (produtoId) {
      mapeados.push({
        produtoId,
        quantidade: Math.max(1, Math.round(item.quantity || 1)),
        observacao: item.observations,
        precoUnitarioCentavos,
      })
      precos[produtoId] = precoUnitarioCentavos
    } else {
      pendentes.push({
        idItemExterno,
        nome: item.name,
        quantidade: Math.max(1, Math.round(item.quantity || 1)),
        precoUnitarioCentavos,
        observacao: item.observations,
      })
    }
  }
  return { mapeados, pendentes, precos }
}

export function mapearClienteDoPedidoIfood(detalhe: PedidoIfoodDetalhe): {
  telefone: string | null
  nome: string
  usarGenerico: boolean
} {
  const bruto = detalhe.customer?.phone?.number ?? detalhe.customer?.phone?.localizer ?? ""
  const telefone = bruto ? normalizarTelefoneBR(bruto) : null
  const nome = detalhe.customer?.name?.trim() || "Cliente iFood"
  return { telefone, nome, usarGenerico: !telefone }
}

export function mapearEntregaEDatas(detalhe: PedidoIfoodDetalhe, timezone: string) {
  const entregaPropria = detalhe.delivery?.mode === "DELIVERY" || Boolean(detalhe.delivery?.deliveryAddress)
  const tipoEntrega = entregaPropria ? ("ENTREGA" as const) : ("RETIRADA" as const)
  const isoAgendado =
    detalhe.schedule?.deliveryDateTimeStart ??
    detalhe.delivery?.deliveryDateTime ??
    detalhe.preparationStartDateTime ??
    detalhe.createdAt
  const dataEntrega = dataLocalDeIso(isoAgendado, timezone)
  const janelaInicio = horaLocalDeIso(isoAgendado, timezone)
  const janelaFim = horaLocalDeIso(detalhe.schedule?.deliveryDateTimeEnd, timezone)
  return {
    tipoEntrega,
    dataEntrega,
    janelaInicio,
    janelaFim,
    enderecoEntrega: detalhe.delivery?.deliveryAddress ?? null,
  }
}

export function totaisDoPedidoIfood(detalhe: PedidoIfoodDetalhe) {
  const subtotalCentavos = reaisParaCentavos(detalhe.total?.subTotal)
  const taxaEntregaCentavos = reaisParaCentavos(detalhe.total?.deliveryFee)
  const descontoCentavos = reaisParaCentavos(detalhe.total?.benefits)
  const totalCentavos = reaisParaCentavos(detalhe.total?.orderAmount)
  return { subtotalCentavos, taxaEntregaCentavos, descontoCentavos, totalCentavos }
}

export function pagamentoOnlineDoPedidoIfood(detalhe: PedidoIfoodDetalhe): boolean {
  const prepaid = reaisParaCentavos(detalhe.payments?.prepaid)
  if (prepaid > 0) return true
  return (detalhe.payments?.methods ?? []).some((m) => m.prepaid === true)
}
