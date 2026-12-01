import type { ISODateString } from "@/lib/domain/datas"
import type { StatusPedido } from "@/lib/generated/prisma/enums"

export const UFS_BR = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO",
  "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI",
  "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
] as const

export type UfBR = (typeof UFS_BR)[number]

const CONJUNTO_UFS: ReadonlySet<string> = new Set(UFS_BR)

export function ehUfValida(uf: string): uf is UfBR {
  return CONJUNTO_UFS.has(uf.trim().toUpperCase())
}

/** Normaliza CEP brasileiro (8 dígitos) para `00000-000`. Retorna `null` se inválido. */
export function normalizarCep(valor: string): string | null {
  const digitos = valor.replace(/\D/g, "")
  if (digitos.length !== 8) return null
  return `${digitos.slice(0, 5)}-${digitos.slice(5)}`
}

/** Normaliza CPF (11 dígitos) ou CNPJ (14 dígitos), retornando apenas dígitos ou `null` se inválido. */
export function normalizarDocumento(valor: string): string | null {
  const digitos = valor.replace(/\D/g, "")
  if (digitos.length !== 11 && digitos.length !== 14) return null
  if (/^(\d)\1+$/.test(digitos)) return null
  return digitos
}

export interface EnderecoFormatavel {
  logradouro?: string | null
  numero?: string | null
  complemento?: string | null
  bairro?: string | null
  cidade?: string | null
  uf?: string | null
  cep?: string | null
  referencia?: string | null
}

/** Converte um snapshot JSON (ou registro de endereço) em objeto tipado seguro. */
export function extrairEndereco(valor: unknown): EnderecoFormatavel | null {
  if (!valor || typeof valor !== "object") return null
  const r = valor as Record<string, unknown>
  const texto = (campo: string) => (typeof r[campo] === "string" && r[campo].trim() ? r[campo].trim() : null)
  const endereco: EnderecoFormatavel = {
    logradouro: texto("logradouro"),
    numero: texto("numero"),
    complemento: texto("complemento"),
    bairro: texto("bairro"),
    cidade: texto("cidade"),
    uf: texto("uf")?.toUpperCase() ?? null,
    cep: texto("cep"),
    referencia: texto("referencia"),
  }
  if (!endereco.logradouro && !endereco.bairro && !endereco.cidade) return null
  return endereco
}

/** Linha única legível para exibição operacional em pedidos, clientes e entregas. */
export function formatarEnderecoResumo(endereco: EnderecoFormatavel | null | undefined): string {
  if (!endereco) return ""
  const via = [endereco.logradouro?.trim(), endereco.numero?.trim()].filter(Boolean).join(", ")
  const complemento = endereco.complemento?.trim() ? ` (${endereco.complemento.trim()})` : ""
  const cidadeUf = [endereco.cidade?.trim(), endereco.uf?.trim()?.toUpperCase()].filter(Boolean).join("/")
  const partes = [via ? `${via}${complemento}` : "", endereco.bairro?.trim() ?? "", cidadeUf].filter(Boolean)
  if (endereco.cep?.trim()) partes.push(`CEP ${endereco.cep.trim()}`)
  return partes.join(" · ")
}

/** Monta link de mapa seguro (Google Maps) quando há logradouro e cidade suficientes. */
export function linkMapaEndereco(endereco: EnderecoFormatavel | null | undefined): string | null {
  if (!endereco?.logradouro?.trim() || !endereco?.cidade?.trim()) return null
  const consulta = [
    [endereco.logradouro.trim(), endereco.numero?.trim()].filter(Boolean).join(", "),
    endereco.bairro?.trim(),
    [endereco.cidade.trim(), endereco.uf?.trim()?.toUpperCase()].filter(Boolean).join(" - "),
    endereco.cep?.trim(),
    "Brasil",
  ]
    .filter(Boolean)
    .join(", ")
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(consulta)}`
}

export interface PedidoParaResumoCliente {
  status: StatusPedido
  totalCentavos: number
  dataEntrega: ISODateString
}

export interface ResumoHistoricoCliente {
  totalPedidosElegiveis: number
  totalPedidosCancelados: number
  totalGastoCentavos: number
  ultimoPedidoEm: ISODateString | null
  criterio: string
}

export const CRITERIO_TOTAL_GASTO_CLIENTE =
  "Soma o total em reais de todos os pedidos não cancelados deste cliente no negócio."

/**
 * Calcula o resumo do histórico de um cliente (RF-702).
 * Pedidos cancelados não entram no total gasto nem na contagem de pedidos elegíveis.
 */
export function resumoHistoricoPedidos(pedidos: PedidoParaResumoCliente[]): ResumoHistoricoCliente {
  let totalPedidosElegiveis = 0
  let totalPedidosCancelados = 0
  let totalGastoCentavos = 0
  let ultimoPedidoEm: ISODateString | null = null

  for (const pedido of pedidos) {
    if (pedido.status === "CANCELADO") {
      totalPedidosCancelados += 1
      continue
    }
    totalPedidosElegiveis += 1
    totalGastoCentavos += pedido.totalCentavos
    if (!ultimoPedidoEm || pedido.dataEntrega > ultimoPedidoEm) {
      ultimoPedidoEm = pedido.dataEntrega
    }
  }

  return {
    totalPedidosElegiveis,
    totalPedidosCancelados,
    totalGastoCentavos,
    ultimoPedidoEm,
    criterio: CRITERIO_TOTAL_GASTO_CLIENTE,
  }
}
